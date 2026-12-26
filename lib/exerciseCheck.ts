/*
 * How an exercise is checked. Pure functions shared by the exercise UI (components/Practice.tsx),
 * the generator (scripts/generate.sh records expected output with the same program variants) and the unit tests.
 *
 * Completion rule: an exercise is solved when the learner's program passes every test, whatever its text.
 * Matching the reference solution is not suspicious: short exercises often have one obvious answer.
 * What is tracked separately is the explicit "Load it into my editor" action (Progress.loaded): a pass while the
 * reference solution is loaded is recorded as `assisted`, not `solved`.
 */

export type ExerciseTest = { stdin?: string; args?: string; label?: string; /** run against the function-level harness */ fn?: boolean };
export type Expected = { stdout: string; status: number };

/**
 * A function-level check: the learner's own `main` is renamed and the harness's `main` calls their functions
 * with the test's input instead, so a program that only prints the expected text cannot pass.
 * `#line` keeps compiler messages pointing at the learner's own line numbers in main.c.
 */
export function withHarness(code: string, harness: string): string {
  return `#define main learner_main_\n#line 1 "main.c"\n${code}\n#undef main\n#line 1 "check.c"\n${harness}`;
}

/** The programs to build for a check: at most two (the program itself and the harness build), each compiled once. */
export function checkPlan(code: string, tests: ExerciseTest[], harness?: string): { code: string; indices: number[] }[] {
  const plain = tests.flatMap((t, i) => (t.fn && harness ? [] : [i]));
  const fn = harness ? tests.flatMap((t, i) => (t.fn ? [i] : [])) : [];
  return [...(plain.length ? [{ code, indices: plain }] : []), ...(fn.length ? [{ code: withHarness(code, harness!), indices: fn }] : [])];
}

export function testLabel(t: ExerciseTest, i: number): string {
  if (t.label) return t.label;
  if (t.stdin !== undefined) return `input: ${JSON.stringify(t.stdin.replace(/\n$/, ''))}`;
  if (t.args) return `arguments: ${t.args}`;
  return `test ${i + 1}`;
}

export const testInput = (t: ExerciseTest) => ({ stdin: t.stdin ?? '', args: (t.args ?? '').split(/\s+/).filter(Boolean) });

/** Output comparison: line endings and trailing spaces at line ends do not matter; everything else does. */
export const normOutput = (s: string) => s.replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/[ \t]+$/, '')).join('\n').replace(/\n+$/, '');

/** What happened to one test case. `infra` means the runner failed, which says nothing about the code. */
export type Verdict = 'pass' | 'wrong-output' | 'wrong-status' | 'crash' | 'timeout' | 'infra';
export type TestOutcome = { verdict: Verdict; why: string; expected: string; actual?: string; stderr?: string; diff?: { line: number; col: number } };

type Run =
  | { stage: 'run'; stdout: string; stderr: string; exitCode: number | null; signal: string | null; timedOut: boolean; truncated?: boolean }
  | { stage: 'error'; message: string }
  | { stage: 'compile'; diagnostics: string };

export function judge(r: Run, want: Expected): TestOutcome {
  if (r.stage === 'error') return { verdict: 'infra', why: r.message, expected: want.stdout };
  if (r.stage === 'compile') return { verdict: 'infra', why: 'compile error', expected: want.stdout };
  const base = { expected: want.stdout, actual: r.stdout, stderr: r.stderr || undefined };
  if (r.timedOut) return { ...base, verdict: 'timeout', why: 'the program did not finish in time (an endless loop, or waiting for input that never comes?)' };
  if (r.signal) return { ...base, verdict: 'crash', why: `the program crashed (${r.signal}${SIGNAL_HINT[r.signal] ? `: ${SIGNAL_HINT[r.signal]}` : ''})` };
  if (normOutput(r.stdout) !== normOutput(want.stdout)) {
    return { ...base, verdict: 'wrong-output', why: r.truncated ? 'the output is far too long (stopped at 64 KB)' : 'the output differs', diff: firstDiff(want.stdout, r.stdout) };
  }
  if (r.exitCode !== want.status) return { ...base, verdict: 'wrong-status', why: `the exit status is ${r.exitCode}, expected ${want.status}` };
  return { ...base, verdict: 'pass', why: 'passed' };
}

const SIGNAL_HINT: Record<string, string> = {
  SIGSEGV: 'an invalid memory access, e.g. a NULL or out-of-range pointer',
  SIGFPE: 'an arithmetic error, e.g. integer division by zero',
  SIGABRT: 'the program called abort(), e.g. a failed assert or a detected heap error',
  SIGBUS: 'a misaligned or invalid memory access',
};

/** 1-based line and column of the first difference between two outputs (after normalisation). */
export function firstDiff(expected: string, actual: string): { line: number; col: number } {
  const a = normOutput(expected).split('\n'), b = normOutput(actual).split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? '', y = b[i] ?? '';
    if (x !== y || a[i] === undefined || b[i] === undefined) {
      let c = 0;
      while (c < x.length && x[c] === y[c]) c++;
      return { line: i + 1, col: c + 1 };
    }
  }
  return { line: 0, col: 0 };
}

/**
 * A source requirement: what the task explicitly asks the code to use (e.g. `sizeof`, a `<limits.h>` macro), for
 * exercises whose output cannot vary with input. Matched against the code with comments removed.
 */
export type Requirement = { pattern: string; flags?: string; min?: number; message: string };

export const stripComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

/** The messages of the requirements the code does not meet. */
export function unmetRequirements(code: string, reqs: Requirement[] = []): string[] {
  const src = stripComments(code);
  return reqs.filter(r => (src.match(new RegExp(r.pattern, (r.flags ?? '').replace('g', '') + 'g'))?.length ?? 0) < (r.min ?? 1)).map(r => r.message);
}

/**
 * Warnings that mean the program is wrong even when its output happens to be right: a function used without its
 * header (C99 removed implicit declarations; gcc 14 rejects them), an implicit int, a printf/scanf argument of the
 * wrong type, a non-void function that can end without returning. A graded exercise is never solved with these.
 */
const SERIOUS = [
  { re: /implicit declaration of function ['‘]([^'’]+)['’]|implicitly declaring library function ['‘]([^'’]+)['’]/, why: (m: RegExpExecArray) => `\`${m[1] ?? m[2]}\` is used without its declaration: include the header that declares it` },
  { re: /type defaults to ['‘]int['’]|\[-Wimplicit-int\]/, why: () => 'a declaration has no type (implicit int is not C99)' },
  { re: /\[-Wformat(=|-extra-args)\]/, why: () => 'a printf or scanf argument does not match its format specifier' },
  { re: /\[-Wreturn-type\]/, why: () => 'a function that returns a value can end without returning one' },
];
export function seriousWarnings(warnings: string): string[] {
  const out: string[] = [];
  for (const line of warnings.split('\n')) {
    if (!/\bwarning:/.test(line)) continue;
    for (const s of SERIOUS) { const m = s.re.exec(line); if (m) { const w = s.why(m); if (!out.includes(w)) out.push(w); break; } }
  }
  return out;
}

/** The summary of a whole check. */
export type CheckSummary =
  | { kind: 'solved' }               // every test passed, own code
  | { kind: 'assisted' }             // every test passed, but with the reference solution loaded
  | { kind: 'failed'; passed: number; total: number }
  | { kind: 'compile' }              // does not compile
  | { kind: 'warnings'; serious?: string[] } // compiles, but with warnings this exercise (or any exercise, for serious ones) does not accept
  | { kind: 'requirement'; unmet: string[] } // every test passes, but the code does not do what the task asks
  | { kind: 'unavailable'; message: string } // the runner failed: not an attempt
  | { kind: 'cancelled'; done: number; total: number };

/** Should this check count as an attempt? Only when the learner's code was actually judged. */
export const countsAsAttempt = (s: CheckSummary) => s.kind === 'failed' || s.kind === 'compile' || s.kind === 'warnings' || s.kind === 'requirement';

export function summarize(outcomes: (TestOutcome | null)[], opts: { loaded: boolean; compileError: boolean; warnings: string; noWarnings?: boolean; cancelled?: boolean; infra?: string; unmet?: string[] }): CheckSummary {
  const total = outcomes.length;
  if (opts.compileError) return { kind: 'compile' };
  const done = outcomes.filter(o => o !== null).length;
  const infra = opts.infra ?? outcomes.find(o => o?.verdict === 'infra')?.why;
  if (opts.cancelled) return { kind: 'cancelled', done, total };
  if (infra !== undefined) return { kind: 'unavailable', message: infra };
  if (done < total) return { kind: 'unavailable', message: 'Not every test ran.' };
  const passed = outcomes.filter(o => o?.verdict === 'pass').length;
  if (passed < total) return { kind: 'failed', passed, total };
  const serious = seriousWarnings(opts.warnings);
  if (serious.length) return { kind: 'warnings', serious };
  if (opts.noWarnings && opts.warnings.trim()) return { kind: 'warnings' };
  if (opts.unmet?.length) return { kind: 'requirement', unmet: opts.unmet };
  return opts.loaded ? { kind: 'assisted' } : { kind: 'solved' };
}
