/**
 * The loop lab's runner. It runs a for / while / do-while loop one full expression at a time, and every
 * condition, break/continue test, body and update is evaluated by the C expression engine (lib/cexpr.ts),
 * so the values, wrap-around and undefined behaviour are C's, not JavaScript's.
 *
 * Between two full expressions there is a sequence point, so the variables are carried from one evaluation to
 * the next by writing them back as declarations (`int i = 3, sum = 6;` style, one per variable).
 *
 * The loop the runner models, for each kind (the order inside the block is fixed):
 *   for (; cond; update) { if (breakIf) break; if (continueIf) continue; body; }
 *   while (cond)         { if (breakIf) break; if (continueIf) continue; body; update; }
 *   do                   { if (breakIf) break; if (continueIf) continue; body; update; } while (cond);
 */
import { evaluate, printfFormat, show, type CT, type Outcome, type Step, type Val } from './cexpr';

export type LoopKind = 'for' | 'while' | 'do-while';
export type LoopConfig = { kind: LoopKind; decls: string; cond: string; update: string; body: string; breakIf?: string; continueIf?: string };
export type Var = { name: string; t: CT; v: Val | null };
export type Phase = 'cond' | 'break' | 'continue' | 'body' | 'update';
/** One full expression evaluated by cexpr: its value, the stores it made and anything notable (wrap-around, implementation-defined). */
export type Eval = { phase: Phase; src: string; value: Val; truth: boolean; stores: string[]; notes: string[] };
/**
 * One row of the iteration table. `n` is the number of the iteration (entry into the loop's block); the final
 * failing condition check of a for/while loop has `n = 0` because the block is not entered.
 */
export type Pass = { n: number; before: Var[]; evals: Eval[]; cond?: boolean; entered: boolean; exit?: 'cond' | 'break' | 'cap'; continued: boolean; bodyRan: boolean; after: Var[] };
export type LoopRun = {
  ok: boolean;
  stop: 'cond' | 'break' | 'cap' | 'ub' | 'error';
  message: string;
  passes: Pass[];
  /** How many times the block was entered. */
  iterations: number;
  /** How many times the body expression itself ran (break and continue skip it). */
  bodyRuns: number;
  initial: Var[];
  vars: Var[];
  /** The loop as C code. */
  code: string;
  notes: string[];
};

export const LOOP_CAP = 200;

/** A C constant (or constant expression) that gives exactly this value, for writing a variable back as a declaration. */
export function literal(x: Val): string {
  if (x.t.kind === 'float') {
    const n = x.v as number;
    if (Number.isNaN(n)) return '(0.0 / 0.0)';
    if (!Number.isFinite(n)) return n > 0 ? '1e999' : '-1e999';
    if (n === 0) return Object.is(n, -0) ? '-0.0' : '0.0';
    const s = String(n);
    return /[.e]/.test(s) ? s : s + '.0';
  }
  const v = x.v as bigint;
  if (!x.t.signed || x.t.kind === 'bool') return `${v}u`;
  if (v === -(1n << 63n)) return '(-9223372036854775807L - 1)';
  return String(v);
}

/** The failure branch of an outcome (scripts/test.sh compiles without strictNullChecks, where `!r.ok` does not narrow). */
export const failed = (r: Outcome) => r as Extract<Outcome, { ok: false }>;

export const declsOf = (vars: Var[]) => vars.map(v => `${v.t.name} ${v.name}${v.v ? ` = ${literal(v.v)}` : ''};`).join(' ');

function notable(steps: Step[]): string[] {
  const out: string[] = [];
  for (const s of steps) {
    if (s.tag === 'impl' && s.note) out.push(s.note);
    else if (s.tag === 'convert' && /wraps/.test(s.text)) out.push(`${s.text}${s.note ? ` (${s.note})` : ''}`);
    else if (s.note && /negative signed value/.test(s.note)) out.push(`\`${s.src}\`: ${s.note}`);
  }
  return out;
}

type One = { ok: boolean; vars?: Var[]; ev?: Eval; ub?: boolean; message?: string };

function run1(vars: Var[], src: string, phase: Phase): One {
  const r = evaluate(declsOf(vars), src);
  if (!r.ok) return { ok: false, ub: failed(r).stage === 'ub', message: failed(r).message };
  const value = r.value;
  const truth = value.t.kind === 'float' ? (value.v as number) !== 0 : (value.v as bigint) !== 0n;
  const stores = r.steps.filter(s => s.tag === 'store').map(s => s.text);
  return { ok: true, vars: r.vars.map(v => ({ name: v.name, t: v.t, v: v.after })), ev: { phase, src: src.trim().replace(/;\s*$/, ''), value, truth, stores, notes: notable(r.steps) } };
}

const clean = (s: string | undefined) => (s ?? '').trim().replace(/;\s*$/, '');

/** The loop as C source, statement for statement what the runner does. */
export function loopCode(c: LoopConfig, indent = ''): string {
  const cond = clean(c.cond), update = clean(c.update), body = clean(c.body), b = clean(c.breakIf), k = clean(c.continueIf);
  const L: string[] = [];
  for (const d of c.decls.split(';').map(s => s.trim()).filter(Boolean)) L.push(`${d};`);
  const inner: string[] = [];
  if (b) inner.push(`if (${b})`, '    break;');
  if (k) inner.push(`if (${k})`, '    continue;');
  if (body) inner.push(`${body};`);
  if (c.kind !== 'for' && update) inner.push(`${update};`);
  const block = inner.map(s => `    ${s}`);
  if (c.kind === 'for') L.push(`for (; ${cond}; ${update}) {`, ...block, '}');
  else if (c.kind === 'while') L.push(`while (${cond}) {`, ...block, '}');
  else L.push('do {', ...block, `} while (${cond});`);
  return L.map(s => indent + s).join('\n');
}

/**
 * A complete program that runs the same loop and prints the iteration count and every variable, for checking
 * with gcc. A counter and a safety stop at `cap` iterations are added as the first statement of the block, so an
 * endless loop ends the same way the lab does.
 */
export function loopProgram(c: LoopConfig, vars: Var[], cap = LOOP_CAP): string {
  const code = loopCode(c, '    ').split('\n');
  const open = code.findIndex(l => /\{$/.test(l));
  code.splice(open + 1, 0, `        if (lab_iterations == ${cap}) { lab_capped = 1; break; }  /* safety stop for the lab */`, '        lab_iterations++;');
  const out = ['#include <stdio.h>', '', 'int main(void)', '{', '    int lab_iterations = 0, lab_capped = 0;', ...code,
    '    printf("iterations = %d%s\\n", lab_iterations, lab_capped ? " (stopped by the safety limit)" : "");'];
  for (const v of vars) if (v.v) out.push(`    printf("${v.name} = ${printfFormat(v.t)}\\n", ${v.name});`);
  out.push('    return 0;', '}');
  return out.join('\n');
}

export function runLoop(c: LoopConfig, cap = LOOP_CAP): LoopRun {
  const code = loopCode(c);
  const fail = (stop: LoopRun['stop'], message: string, rest: Partial<LoopRun> = {}): LoopRun =>
    ({ ok: false, stop, message, passes: [], iterations: 0, bodyRuns: 0, initial: [], vars: [], code, notes: [], ...rest });
  const r0 = evaluate(c.decls, '0');
  if (!r0.ok) return fail(failed(r0).stage === 'ub' ? 'ub' : 'error', `In the declarations: ${failed(r0).message}`);
  const initial: Var[] = r0.vars.map(v => ({ name: v.name, t: v.t, v: v.after }));
  const cond = clean(c.cond) || (c.kind === 'for' ? '1' : '');
  if (!cond) return fail('error', `A ${c.kind} loop needs a condition.`, { initial, vars: initial });

  let vars = initial, iterations = 0, bodyRuns = 0;
  const passes: Pass[] = [], notes = new Set<string>();
  const done = (ok: boolean, stop: LoopRun['stop'], message: string): LoopRun =>
    ({ ok, stop, message, passes, iterations, bodyRuns, initial, vars, code, notes: [...notes] });

  for (;;) {
    const p: Pass = { n: iterations + 1, before: vars, evals: [], entered: false, continued: false, bodyRan: false, after: vars };
    passes.push(p);
    // run one expression; false means the run must stop (error or undefined behaviour)
    let stopped: LoopRun | null = null;
    const ex = (src: string, phase: Phase): Eval | null => {
      const r = run1(vars, src, phase);
      if (!r.ok) {
        p.after = vars;
        stopped = done(false, r.ub ? 'ub' : 'error', `${phase === 'cond' ? 'Condition' : phase === 'body' ? 'Body' : phase === 'update' ? 'Update' : `The ${phase} test`} \`${clean(src)}\`: ${r.message}`);
        return null;
      }
      vars = r.vars!; p.evals.push(r.ev!); r.ev!.notes.forEach(n => notes.add(n));
      return r.ev!;
    };
    const check = (): boolean | null => {
      const e = ex(cond, 'cond');
      if (!e) return null;
      p.cond = e.truth;
      return e.truth;
    };
    if (c.kind !== 'do-while') {
      const t = check();
      if (t === null) return stopped!;
      if (!t) { p.n = 0; p.exit = 'cond'; p.after = vars; return done(true, 'cond', `The condition \`${cond}\` became false (0) at check ${passes.length}, so the loop ended.`); }
    }
    if (iterations === cap) {
      if (c.kind === 'do-while') passes.pop(); else { p.n = 0; p.exit = 'cap'; p.after = vars; }
      return done(false, 'cap', `Stopped after ${cap} iterations: this loop may never end. The condition \`${cond}\` was true at every check.`);
    }
    iterations++;
    p.entered = true;
    // the block
    const b = clean(c.breakIf), k = clean(c.continueIf), body = clean(c.body), update = clean(c.update);
    let skip = false;
    if (b) {
      const e = ex(b, 'break');
      if (!e) return stopped!;
      if (e.truth) { p.exit = 'break'; p.after = vars; return done(true, 'break', `\`break\` left the loop in iteration ${iterations}: \`${b}\` was true.`); }
    }
    if (k) {
      const e = ex(k, 'continue');
      if (!e) return stopped!;
      if (e.truth) { skip = true; p.continued = true; }
    }
    if (!skip && body) {
      if (!ex(body, 'body')) return stopped!;
      p.bodyRan = true; bodyRuns++;
    }
    // for: continue jumps to the update; while/do-while: the update is in the block, so continue skips it
    if (update && (c.kind === 'for' || !skip)) { if (!ex(update, 'update')) return stopped!; }
    if (c.kind === 'do-while') {
      const t = check();
      if (t === null) return stopped!;
      if (!t) { p.exit = 'cond'; p.after = vars; return done(true, 'cond', `The condition \`${cond}\` became false (0) after iteration ${iterations}, so the loop ended.`); }
    }
    p.after = vars;
  }
}

/** Every variable as printf shows it, e.g. "i = 5". */
export const varLines = (vars: Var[]) => vars.filter(v => v.v).map(v => `${v.name} = ${show(v.v!).text}`);
