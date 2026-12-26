// Exercise grading: the completion rule, verdicts, harness builds and source requirements.
// Regression for the production bug where a correct answer identical to the reference solution was refused.
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = process.env.LIB;
const X = require(`${L}/exerciseCheck.js`);
const { LESSONS } = require(`${L}/lessons.js`);

const exercises = LESSONS.flatMap(l => l.blocks.filter(b => b.t === 'exercise'));
const byId = id => exercises.find(e => e.id === id);
const ok = (stdout, exitCode = 0) => ({ stage: 'run', stdout, stderr: '', exitCode, signal: null, timedOut: false });

test('a correct answer identical to the reference solution is solved (asm-headers-ex-missing-prototype)', () => {
  const outcomes = [X.judge(ok('average = 3.5\n'), { stdout: 'average = 3.5\n', status: 0 })];
  assert.deepEqual(X.summarize(outcomes, { loaded: false, compileError: false, warnings: '' }), { kind: 'solved' });
});

test('only an explicit "Load it into my editor" makes a pass assisted', () => {
  const outcomes = [X.judge(ok('x\n'), { stdout: 'x\n', status: 0 })];
  assert.equal(X.summarize(outcomes, { loaded: true, compileError: false, warnings: '' }).kind, 'assisted');
});

test('runner failures are not attempts; wrong answers, compile errors and warnings are', () => {
  const infra = X.judge({ stage: 'error', message: 'unreachable' }, { stdout: '', status: 0 });
  assert.equal(infra.verdict, 'infra');
  const s = X.summarize([infra], { loaded: false, compileError: false, warnings: '' });
  assert.equal(s.kind, 'unavailable');
  assert.equal(X.countsAsAttempt(s), false);
  assert.equal(X.countsAsAttempt({ kind: 'cancelled', done: 1, total: 3 }), false);
  for (const k of [{ kind: 'failed', passed: 0, total: 1 }, { kind: 'compile' }, { kind: 'warnings' }, { kind: 'requirement', unmet: ['x'] }]) assert.equal(X.countsAsAttempt(k), true);
  assert.equal(X.summarize([null, null], { loaded: false, compileError: false, warnings: '', cancelled: true }).kind, 'cancelled');
  assert.equal(X.summarize([], { loaded: false, compileError: true, warnings: '' }).kind, 'compile');
});

test('verdicts: crash, timeout, wrong output with the first difference, wrong exit status', () => {
  const want = { stdout: 'a\nb\nc\n', status: 0 };
  assert.equal(X.judge({ ...ok(''), signal: 'SIGSEGV', exitCode: 139 }, want).verdict, 'crash');
  assert.match(X.judge({ ...ok(''), signal: 'SIGSEGV', exitCode: 139 }, want).why, /invalid memory access/);
  assert.equal(X.judge({ ...ok(''), timedOut: true, exitCode: null }, want).verdict, 'timeout');
  const w = X.judge(ok('a\nbx\nc\n'), want);
  assert.equal(w.verdict, 'wrong-output');
  assert.deepEqual(w.diff, { line: 2, col: 2 });
  assert.deepEqual(X.firstDiff('a\nb\n', 'a\n'), { line: 2, col: 1 });
  assert.equal(X.judge(ok('a\nb\nc\n', 1), want).verdict, 'wrong-status');
  // trailing spaces and a missing final newline do not matter; CRLF does not either
  assert.equal(X.judge(ok('a  \r\nb\nc'), want).verdict, 'pass');
});

test('warnings fail only exercises that require a warning-free build, and only after every test passes', () => {
  const pass = [X.judge(ok('x'), { stdout: 'x', status: 0 })];
  assert.equal(X.summarize(pass, { loaded: false, compileError: false, warnings: 'warning: x', noWarnings: true }).kind, 'warnings');
  assert.equal(X.summarize(pass, { loaded: false, compileError: false, warnings: 'warning: x' }).kind, 'solved');
  const fail = [X.judge(ok('y'), { stdout: 'x', status: 0 })];
  assert.equal(X.summarize(fail, { loaded: false, compileError: false, warnings: 'warning: x', noWarnings: true }).kind, 'failed');
});

test('check plan: at most one build for plain tests and one for harness tests', () => {
  const tests = [{}, { stdin: '1', fn: true }, { stdin: '2' }, { stdin: '3', fn: true }];
  const plan = X.checkPlan('CODE', tests, 'HARNESS');
  assert.equal(plan.length, 2);
  assert.deepEqual(plan[0], { code: 'CODE', indices: [0, 2] });
  assert.deepEqual(plan[1].indices, [1, 3]);
  assert.match(plan[1].code, /#define main learner_main_[\s\S]*CODE[\s\S]*#undef main[\s\S]*HARNESS/);
  assert.equal(X.checkPlan('CODE', [{}, {}]).length, 1);
});

test('requirements ignore comments and count occurrences', () => {
  const reqs = [{ pattern: 'sizeof\\s*\\(\\s*int\\s*\\)', message: 'use sizeof(int)' }, { pattern: '\\+=', min: 2, message: 'two +=' }];
  assert.deepEqual(X.unmetRequirements('/* sizeof(int) */ x += 1; // += \n', reqs), ['use sizeof(int)', 'two +=']);
  assert.deepEqual(X.unmetRequirements('sizeof(int); a += 1; b += 2;', reqs), []);
});

// Real builds with gcc: the reference solution passes its harness; a learner who only prints the text does not.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'excheck-'));
const buildRun = (code, stdin = '') => {
  fs.writeFileSync(path.join(tmp, 'm.c'), code);
  const c = cp.spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'm.c', '-o', 'p', '-lm'], { cwd: tmp, encoding: 'utf8' });
  if (c.status) return { compiled: false, stderr: c.stderr };
  const r = cp.spawnSync('./p', [], { cwd: tmp, input: stdin, encoding: 'utf8', timeout: 5000 });
  return { compiled: true, warnings: c.stderr, stdout: r.stdout, status: r.status };
};

test('harness: the reference solution of missing-prototype passes, the starter and a print-only program do not', () => {
  const ex = byId('asm-headers-ex-missing-prototype');
  assert.ok(ex.harness && ex.noWarnings);
  const sol = buildRun(X.withHarness(ex.solution, ex.harness), '3 4');
  assert.ok(sol.compiled, sol.stderr);
  assert.equal(sol.warnings, '');
  assert.equal(sol.stdout, 'average(3, 4) = 3.5000\n');
  // an independently written answer: different spacing, parameter names and a comment
  const mine = ex.solution.replace('double average(double a, double b);', '/* my prototype */\ndouble  average( double x , double y );');
  assert.equal(buildRun(X.withHarness(mine, ex.harness), '-1 1').stdout, 'average(-1, 1) = 0.0000\n');
  assert.equal(buildRun(X.withHarness(ex.starter, ex.harness), '3 4').compiled, false);
  assert.equal(buildRun(X.withHarness('#include <stdio.h>\nint main(void) { puts("average = 3.5"); return 0; }\n', ex.harness), '3 4').compiled, false);
});

test('diagnostics inside harness builds keep the learner\'s own line numbers', () => {
  const r = buildRun(X.withHarness('int main(void)\n{\n    return x;\n}\n', 'int f(void) { return 0; }\n'));
  assert.equal(r.compiled, false);
  assert.match(r.stderr, /main\.c:3:/);
});

test('every exercise has at least one test that a hard-coded print cannot pass, or a harness or requirements', () => {
  // gen enforces this with real builds; here: the static shape of the protection
  for (const e of exercises) {
    const varies = e.tests.length > 1 || e.harness || e.requires;
    assert.ok(varies, `${e.id} has a single fixed-output test and no harness or requirements`);
  }
});

test('serious warnings: a missing header or a wrong printf argument fails a check even when the output matches', () => {
  // real gcc 13 text, in both the ASCII and the UTF-8 quote styles gcc uses
  const missing = "main.c:3:5: warning: implicit declaration of function ‘printf’ [-Wimplicit-function-declaration]";
  const ascii = "main.c:3:5: warning: implicit declaration of function 'puts' [-Wimplicit-function-declaration]";
  const fmt = "main.c:4:14: warning: format ‘%d’ expects argument of type ‘int’, but argument 2 has type ‘double’ [-Wformat=]";
  const harmless = "main.c:2:9: warning: unused variable ‘x’ [-Wunused-variable]";
  assert.match(X.seriousWarnings(missing)[0], /`printf`.*header/);
  assert.match(X.seriousWarnings(ascii)[0], /`puts`/);
  assert.equal(X.seriousWarnings(fmt).length, 1);
  assert.deepEqual(X.seriousWarnings(harmless), []);
  assert.deepEqual(X.seriousWarnings('main.c:1:1: note: include ‘<stdio.h>’ or provide a declaration of ‘printf’'), []);
  const pass = { verdict: 'pass', why: 'passed', expected: 'x' };
  const s = X.summarize([pass], { loaded: false, compileError: false, warnings: missing });
  assert.equal(s.kind, 'warnings');
  assert.equal(s.serious.length, 1);
  // ordinary warnings still only fail exercises that ask for a warning-free build
  assert.equal(X.summarize([pass], { loaded: false, compileError: false, warnings: harmless }).kind, 'solved');
  assert.equal(X.summarize([pass], { loaded: false, compileError: false, warnings: harmless, noWarnings: true }).kind, 'warnings');
});

test('the real compiler: deleting #include <stdio.h> produces a serious warning', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-'));
  fs.writeFileSync(path.join(d, 'main.c'), 'int main(void)\n{\n    printf("Hello\\n");\n    return 0;\n}\n');
  const r = cp.spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-fsyntax-only', 'main.c'], { cwd: d, encoding: 'utf8' });
  assert.equal(X.seriousWarnings(r.stderr).length >= 1, true, r.stderr);
});
