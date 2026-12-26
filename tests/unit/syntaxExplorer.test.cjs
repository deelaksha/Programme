// Syntax explorer: every template builds a real program; what the page predicts is what gcc says, and the
// step-by-step value is what the compiled program prints.
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = process.env.LIB;
const S = require(`${L}/syntaxExplorer.js`);
const { evaluate, show } = require(`${L}/cexpr.js`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sx-'));
function gcc(code) {
  fs.writeFileSync(path.join(dir, 'main.c'), code);
  const c = cp.spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'main.c', '-o', 'prog', '-lm'], { cwd: dir, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
  if (c.status) return { ok: false, diag: c.stderr };
  const r = cp.spawnSync('./prog', [], { cwd: dir, encoding: 'utf8', timeout: 5000 });
  return { ok: true, diag: c.stderr, out: r.stdout };
}

test('#include template: predictions match gcc for every header, bracket style and semicolon', () => {
  for (const header of S.SX_HEADERS) for (const quotes of [false, true]) for (const semicolon of [false, true]) {
    const b = S.build({ kind: 'include', p: { header, quotes, semicolon } });
    const r = gcc(b.program);
    const said = b.expect.join(' ');
    assert.equal(r.ok, header !== 'studio.h', `${header} ${quotes} ${semicolon}: ${r.diag}`);
    if (header === 'studio.h') assert.match(r.diag, /studio\.h: No such file/);
    else {
      assert.equal(/extra tokens/.test(r.diag), semicolon, r.diag);
      if (/without warnings/.test(said)) assert.equal(r.diag, '');
    }
  }
});

test('declaration template: the stored value is what gcc prints; warning predictions hold', () => {
  const cases = [['int', 'score', '10'], ['int', 'x', '3.99'], ['char', 'c', '300'], ['unsigned char', 'u', '300'], ['unsigned char', 'u', '-1'],
    ['double', 'd', '7'], ['_Bool', 'flag', '42'], ['short', 's', '0x7fff'], ['int', 'oct', '010'], ['float', 'f', '0.1'], ['long', 'big', '2147483648']];
  for (const [type, name, value] of cases) {
    const b = S.build({ kind: 'declaration', p: { type, name, value } });
    const r = gcc(b.program);
    assert.ok(r.ok, r.diag);
    const o = evaluate(b.eval.decls, b.eval.expr);
    assert.ok(o.ok, `${type} ${name} = ${value}: ${o.message}`);
    assert.equal(r.out, `${name} = ${show(o.value).text}\n`, `${type} ${name} = ${value}`);
    const saysWarn = b.expect.some(e => /gcc warns/.test(e)), saysSilent = b.expect.some(e => /gcc does not warn|gcc says nothing/.test(e));
    if (saysWarn) assert.match(r.diag, /warning/, `${type} = ${value} should warn`);
    if (saysSilent) assert.equal(r.diag, '', `${type} = ${value} should be silent`);
  }
});

test('declaration template: invalid names are predicted as compile errors', () => {
  for (const name of ['2nd', 'my-var', 'int', 'return']) {
    const b = S.build({ kind: 'declaration', p: { type: 'int', name, value: '1' } });
    assert.ok(S.identifierProblem(name));
    assert.equal(b.eval, undefined);
    assert.equal(gcc(b.program).ok, false, name);
  }
  assert.equal(S.identifierProblem('_count2'), null);
});

test('expression template: the engine and gcc agree on every operator, shape and type tried', () => {
  let n = 0;
  for (const type of ['int', 'unsigned int', 'char', 'double']) for (const op of S.SX_OPS) for (const shape of S.SX_SHAPES) {
    const p = { type, a: '7', b: '2', c: '3', op, op2: '-', shape, resultType: type === 'double' ? 'double' : 'int' };
    const b = S.build({ kind: 'expression', p });
    const o = evaluate(b.eval.decls, b.eval.expr);
    const r = gcc(b.program);
    if (!o.ok) { // a type error in the engine is a compile error in gcc (e.g. % on double, << on double)
      if (o.stage === 'type') assert.equal(r.ok, false, `${type} ${op} ${shape}: engine says ${o.message}, gcc compiled it`);
      continue;
    }
    assert.ok(r.ok, `${type} ${op} ${shape}: ${r.diag}`);
    assert.equal(r.out, `result = ${show(o.value).text}\n`, `${type} a ${op} b, ${shape}`);
    n++;
  }
  assert.ok(n > 150, `only ${n} combinations compared`);
});

test('condition template: the branch the engine picks is the branch the program takes; = is flagged and warned', () => {
  for (const op of S.SX_COND_OPS) for (const [a, bv] of [['7', '5'], ['0', '5'], ['5', '5'], ['3', '0']]) {
    const b = S.build({ kind: 'condition', p: { a, b: bv, op, withElse: true } });
    const o = evaluate(b.eval.decls, b.eval.expr);
    assert.ok(o.ok, o.message);
    const truthy = o.value.v !== 0n && o.value.v !== 0;
    const r = gcc(b.program);
    assert.ok(r.ok, r.diag);
    assert.equal(r.out.split('\n')[0], truthy ? 'true branch' : 'false branch', `a=${a} ${op} b=${bv}`);
    assert.equal(/suggest parentheses around assignment/.test(r.diag), op === '=', r.diag);
    if (op === '=') assert.match(r.out, new RegExp(`a = ${bv},`), 'the assignment changes a');
  }
});

test('every token that is not a space explains itself', () => {
  for (const key of Object.keys(S.SX_PRESETS)) {
    const b = S.build(S.SX_PRESETS[key]);
    for (const l of b.lines) for (const t of l.toks) if (t.role !== 'space') assert.ok(t.explain.length > 10, `${key}: "${t.text}"`);
  }
});
