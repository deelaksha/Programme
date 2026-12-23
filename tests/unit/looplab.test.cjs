// The loop lab and the control-flow lab. Every loop and every flowchart path is also compiled with gcc and the
// iteration count, final variables and printed output must agree exactly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = require(`${process.env.LIB}/loopLab.js`);
const F = require(`${process.env.LIB}/flowLab.js`);

const cfg = (kind, decls, cond, update, body = '', breakIf = '', continueIf = '') => ({ kind, decls, cond, update, body, breakIf, continueIf });
// [config, expected stop reason]
const LOOPS = [
  [cfg('for', 'int i = 0;', 'i < 5', 'i++'), 'cond'],
  [cfg('while', 'int i = 0;', 'i < 5', 'i++'), 'cond'],
  [cfg('do-while', 'int i = 0;', 'i < 5', 'i++'), 'cond'],
  [cfg('for', 'int i = 0, sum = 0;', 'i < 5', 'i++', 'sum += i'), 'cond'],
  [cfg('for', 'int i = 1, sum = 0;', 'i <= 10', 'i++', 'sum += i'), 'cond'],
  [cfg('for', 'int i = 0;', 'i < 10', 'i += 2'), 'cond'],
  [cfg('for', 'int i = 5;', 'i > 0', 'i--'), 'cond'],
  [cfg('for', 'int i = 0, n = 0;', 'i <= 5', 'i++', 'n++'), 'cond'],
  [cfg('for', 'int i = 0, n = 0;', 'i < 5', 'i++', 'n++'), 'cond'],
  [cfg('do-while', 'int i = 10, n = 0;', 'i < 5', 'i++', 'n++'), 'cond'],
  [cfg('while', 'int i = 10, n = 0;', 'i < 5', 'i++', 'n++'), 'cond'],
  [cfg('for', 'int i = 0;', 'i != 5', 'i += 2'), 'cap'],
  [cfg('for', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', 'i == 5'), 'break'],
  [cfg('for', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', '', 'i % 2 == 0'), 'cond'],
  [cfg('while', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', '', 'i % 2 == 0'), 'cap'],
  [cfg('do-while', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', '', 'i == 3'), 'cap'],
  [cfg('while', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', 'sum > 20', ''), 'break'],
  [cfg('for', 'unsigned i = 3, n = 0;', 'i >= 0', 'i--', 'n++'), 'cap'],
  [cfg('for', 'unsigned char c = 250;', 'c != 4', 'c++'), 'cond'],
  [cfg('for', 'char c = 120; int n = 0;', 'c > 0', 'c++', 'n++'), 'cond'],
  [cfg('for', 'double x = 0.0; int n = 0;', 'x < 1.0', 'x += 0.1', 'n++'), 'cond'],
  [cfg('for', 'float f = 0.0f; int n = 0;', 'f != 1.0f', 'f += 0.1f', 'n++'), 'cap'],
  [cfg('while', 'int n = 27, steps = 0;', 'n != 1', 'steps++', 'n = n % 2 ? 3 * n + 1 : n / 2'), 'cond'],
  [cfg('while', 'unsigned x = 0x80000000u; int bits = 0;', 'x', 'x >>= 1', 'bits++'), 'cond'],
  [cfg('for', 'int i = 1; long p = 1;', 'i <= 20', 'i++', 'p *= i'), 'cond'],
  [cfg('for', 'int a = 48, b = 18, t = 0;', 'b != 0', '', 't = b, b = a % b, a = t'), 'cond'],
  [cfg('for', 'int i = 0, j = 10;', 'i < j', 'i++, j--'), 'cond'],
  [cfg('do-while', 'int n = 12345, digits = 0;', 'n != 0', 'n /= 10', 'digits++'), 'cond'],
  [cfg('do-while', 'int n = 0, digits = 0;', 'n != 0', 'n /= 10', 'digits++'), 'cond'],
  [cfg('for', 'int i = 0, odd = 0;', 'i < 20', 'i++', 'odd += i & 1', 'i * i > 150', ''), 'break'],
  [cfg('for', 'unsigned i = 5; int n = 0;', 'i-- > 0', '', 'n++'), 'cond'],
  [cfg('while', 'int i = 0;', 'i++ < 5', ''), 'cond'],
  [cfg('while', 'int i = 0;', '++i < 5', ''), 'cond'],
  [cfg('for', 'int i = 0, s = 0;', '', 'i++', 's += i', 'i == 7'), 'break'],
  [cfg('for', 'short s = 1; int n = 0;', 's > 0', 's *= 2', 'n++'), 'cond'],
  [cfg('for', 'long i = 0, sum = 0;', 'i < 1000', 'i += 7', 'sum += i * i', '', 'i % 3 == 0'), 'cond'],
  [cfg('do-while', 'int i = 0, sum = 0;', 'i < 10', '', 'sum += ++i'), 'cond'],
  [cfg('for', '_Bool done = 0; int n = 0;', '!done', 'n++', 'done = n == 3'), 'cond'],
];

test('the runner stops for the expected reason', () => {
  for (const [c, stop] of LOOPS) assert.equal(L.runLoop(c).stop, stop, L.loopCode(c));
});

test('undefined behaviour stops the loop with an explanation', () => {
  const r = L.runLoop(cfg('for', 'int i = 1, p = 1;', 'i <= 20', 'i++', 'p *= i'));
  assert.equal(r.stop, 'ub');
  assert.match(r.message, /signed overflow/);
  assert.equal(r.iterations, 13, 'p *= 13 overflows int on the 13th iteration');
  const d = L.runLoop(cfg('for', 'int i = 3, x = 0;', 'i >= 0', 'i--', 'x = 12 / i'));
  assert.equal(d.stop, 'ub');
  assert.match(d.message, /division by zero/);
});

test('do-while runs the body once even when the condition starts false', () => {
  const r = L.runLoop(cfg('do-while', 'int i = 10;', 'i < 5', 'i++'));
  assert.equal(r.iterations, 1);
  assert.equal(L.runLoop(cfg('while', 'int i = 10;', 'i < 5', 'i++')).iterations, 0);
});

test('unsigned countdown with i >= 0 reports the wrap-around', () => {
  const r = L.runLoop(cfg('for', 'unsigned i = 3;', 'i >= 0', 'i--'));
  assert.equal(r.stop, 'cap');
  assert.match(r.message, /stopped after 200 iterations: this loop may never end/i);
  assert.ok(r.notes.some(n => /wraps modulo 2\^32/.test(n)));
});

test('literal() writes back every value exactly', () => {
  for (const [d] of [['long x = -9223372036854775807L - 1;'], ['unsigned long u = 18446744073709551615u;'], ['float f = 0.1f;'], ['double d = -0.0;'], ['char c = -128;'], ['_Bool b = 1;']]) {
    const r = L.runLoop(cfg('while', d, '0', ''));
    const back = L.runLoop(cfg('while', r.vars.map(v => `${v.t.name} ${v.name} = ${L.literal(v.v)};`).join(' '), '0', ''));
    assert.deepEqual(L.varLines(back.vars), L.varLines(r.vars), d);
  }
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

// All programs become functions of one file (one gcc run); each prints a separator line first.
function compileAll(programs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'looplab-'));
  try {
    const fns = programs.map((src, i) => `static int case_${i}(void)\n` + src.split('\n').slice(3).join('\n'));
    const c = path.join(dir, 'all.c'), exe = path.join(dir, 'all');
    fs.writeFileSync(c, `#include <stdio.h>\n${fns.join('\n')}\nint main(void)\n{\n${programs.map((_, i) => `    printf("@@\\n");\n    case_${i}();`).join('\n')}\n    return 0;\n}\n`);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-O0', '-o', exe, c], { stdio: 'pipe' });
    return execFileSync(exe).toString().split('@@\n').slice(1);
  } finally { fs.rmSync(dir, { recursive: true }); }
}

test(`gcc agrees with the loop runner on ${LOOPS.length} loops`, { skip: !gcc && 'gcc not installed' }, () => {
  const runs = LOOPS.map(([c]) => L.runLoop(c));
  const outs = compileAll(LOOPS.map(([c], i) => L.loopProgram(c, runs[i].initial)));
  LOOPS.forEach(([c], i) => {
    const r = runs[i];
    const want = [`iterations = ${r.iterations}${r.stop === 'cap' ? ' (stopped by the safety limit)' : ''}`, ...L.varLines(r.vars)];
    assert.deepEqual(outs[i].trimEnd().split('\n'), want, L.loopCode(c));
  });
});

test('every flowchart node points at a source line that holds its code', () => {
  for (const p of Object.values(F.FLOW_PROGRAMS)) {
    for (const n of p.nodes) {
      if (n.code === undefined) continue;
      assert.ok(n.line >= 0 && n.line < p.body.length, `${p.id} ${n.id}`);
      assert.ok(p.body[n.line].includes(n.code), `${p.id} ${n.id}: "${n.code}" not on line "${p.body[n.line]}"`);
    }
    for (const e of p.edges) assert.ok(p.nodes.some(n => n.id === e.from) && p.nodes.some(n => n.id === e.to), `${p.id} edge ${e.from}->${e.to}`);
  }
});

test('gcc prints exactly what the flowchart path prints', { skip: !gcc && 'gcc not installed' }, () => {
  const cases = Object.values(F.FLOW_PROGRAMS).flatMap(p => F.sampleInputs(p).map(inputs => ({ p, inputs, r: F.runFlow(p, inputs) })));
  for (const { p, inputs, r } of cases) assert.ok(r.ok, `${p.id} ${JSON.stringify(inputs)}: ${r.message}`);
  const outs = compileAll(cases.map(({ p, inputs }) => F.flowSource(p, inputs).join('\n')));
  cases.forEach(({ p, inputs, r }, i) => assert.equal(outs[i], r.output, `${p.id} ${JSON.stringify(inputs)}`));
  assert.ok(cases.length >= 40);
});

test('short circuit: the right operand is skipped when the left decides', () => {
  const p = F.FLOW_PROGRAMS['short-circuit-and'];
  const r = F.runFlow(p, { n: 0, total: 50 });
  assert.ok(r.ok);
  const ops = F.operands(p, r.path);
  assert.deepEqual(ops.map(o => o.evaluated), [true, false]);
  const r2 = F.runFlow(p, { n: 2, total: 50 });
  assert.deepEqual(F.operands(p, r2.path).map(o => o.evaluated), [true, true]);
});
