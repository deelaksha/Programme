// Initializer lab model. Every value it predicts is compared with what gcc really stores, and every case it calls a
// constraint violation must be rejected by gcc -std=c17 -pedantic-errors.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const I = require(`${process.env.LIB}/initLab.js`);

const text = r => r.leaves.map(l => `${l.path}=${I.leafText(l)}/${l.state}`).join(' ');

test('partial, designated and size-from-initializer arrays', () => {
  const r = I.initialize('int-array', 5, '{1, 2}', 'automatic');
  assert.equal(text(r), 'a[0]=1/explicit a[1]=2/explicit a[2]=0/zero a[3]=0/zero a[4]=0/zero');
  const d = I.initialize('int-array', null, '{1, [5] = 3, 4}', 'automatic');
  assert.equal(d.leaves.length, 7);
  assert.equal(d.size, 28);
  assert.deepEqual(d.leaves.map(l => l.value), [1, 0, 0, 0, 0, 3, 4]);
});

test('no initializer: indeterminate when automatic, zero when static', () => {
  assert.ok(I.initialize('point', null, null, 'automatic').leaves.every(l => l.state === 'indeterminate'));
  assert.ok(I.initialize('point', null, null, 'static').leaves.every(l => l.state === 'zero' && l.value === 0));
  assert.equal(I.initialize('int-array', 3, null, 'automatic').program, null);
});

test('designators continue in order, nest, and override', () => {
  assert.equal(text(I.initialize('rect', null, '{.tl.y = 5, 6, 7}', 'automatic')), 'r.tl.x=0/zero r.tl.y=5/explicit r.br.x=6/explicit r.br.y=7/explicit');
  const o = I.initialize('int-array', 5, '{1, 2, 3, [1] = 9}', 'automatic');
  assert.equal(o.leaves[1].value, 9);
  assert.equal(o.leaves[1].overridden, 1);
  assert.ok(o.notes.length === 1);
});

test('union: one member is initialized', () => {
  const u = I.initialize('union', null, '{.c = 65}', 'automatic');
  assert.deepEqual(u.leaves.map(l => l.state), ['inactive', 'explicit']);
  assert.deepEqual(I.initialize('union', null, '{5}', 'automatic').leaves.map(l => l.state), ['explicit', 'inactive']);
});

const ERRORS = [
  ['int-array', 5, '{1, 2, 3, 4, 5, 6}', 'automatic'],
  ['int-array', 5, '{[5] = 1}', 'automatic'],
  ['int-array', 5, '{[-1] = 1}', 'automatic'],
  ['int-array', 5, '{}', 'automatic'],
  ['int-array', null, null, 'automatic'],
  ['int-array', 0, '{1}', 'automatic'],
  ['int-array', 5, '{n, 2}', 'static'],
  ['point', null, '{.z = 1}', 'automatic'],
  ['point', null, '{1, 2, 3}', 'automatic'],
  ['point', null, '{[0] = 1}', 'automatic'],
  ['char-array', 1, '"hi"', 'automatic'],
  ['int-array', 3, '"hi"', 'automatic'],
  ['union', null, '{1, 2}', 'automatic'],
  ['int-array', 3, '{[n] = 1}', 'automatic'],
];

test('constraint violations are reported, not simulated', () => {
  for (const c of ERRORS) {
    const r = I.initialize(...c);
    assert.equal(r.ok, false, JSON.stringify(c));
    assert.equal(r.kind, 'constraint', `${JSON.stringify(c)}: ${r.message}`);
  }
  assert.equal(I.initialize('int-array', 3, '{1, 2', 'automatic').kind, 'syntax');
});

const VALID = [
  ['int-array', 5, '{1, 2}', 'automatic'], ['int-array', 10, '{[2] = 100, [7] = 200}', 'automatic'],
  ['int-array', null, '{1, [5] = 3, 4}', 'automatic'], ['int-array', 5, '{0}', 'automatic'], ['int-array', 4, '{[3] = 1, [0] = 2, 7}', 'static'],
  ['int-array', 5, '{1, 2, 3, [1] = 9}', 'automatic'], ['int-array', 3, '{2 * 3, 10 / 3, -4 % 3}', 'static'], ['int-array', 3, '{0x10, 010, \'A\'}', 'automatic'],
  ['int-array', 6, '{[4] = 1, 2, [1] = 3}', 'automatic'], ['int-array', 3, null, 'static'],
  ['char-array', 6, '"hi"', 'automatic'], ['char-array', null, '"hey"', 'static'], ['char-array', 2, '"hi"', 'automatic'], ['char-array', 4, '{\'a\', 98, 200}', 'automatic'],
  ['char-array', 5, '{"ab"}', 'automatic'],
  ['int-2d', null, '{1, 2, 3, 4}', 'automatic'], ['int-2d', null, '{{1}, {4, 5}}', 'automatic'], ['int-2d', null, '{[1] = {7}, [0][2] = 3}', 'static'],
  ['int-2d', null, '{[1][1] = 5, 6}', 'automatic'],
  ['point', null, '{.y = 20, .x = 10}', 'automatic'], ['point', null, '{10}', 'static'], ['point', null, '{.y = 2}', 'automatic'], ['point', null, null, 'static'],
  ['rect', null, '{.tl.y = 5, 6, 7}', 'automatic'], ['rect', null, '{1, 2, 3}', 'automatic'], ['rect', null, '{{1, 2}, {3, 4}}', 'automatic'],
  ['rect', null, '{.br = {9}, .tl.x = 1}', 'automatic'], ['rect', null, '{{1}, 5}', 'automatic'], ['rect', null, '{.tl = 5, 6}', 'automatic'],
  ['student', null, '{7, {90, 80}, \'A\'}', 'automatic'], ['student', null, '{7, 90, 80, 70, \'B\'}', 'static'], ['student', null, '{.marks[2] = 5, \'C\'}', 'automatic'],
  ['student', null, '{.grade = \'D\', .id = 3}', 'automatic'],
  ['points', null, '{[1].y = 5, {8, 9}}', 'automatic'], ['points', null, '{1, 2, 3, 4, 5}', 'automatic'], ['points', null, '{{1, 2}, [2].x = 7}', 'static'],
  ['union', null, '{.c = 65}', 'automatic'], ['union', null, '{5}', 'static'], ['union', null, null, 'static'],
];

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test(`gcc stores exactly what the model predicts (${VALID.length} initializers)`, { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'initlab-'));
  try {
    for (const c of VALID) {
      const r = I.initialize(...c);
      assert.equal(r.ok, true, `${JSON.stringify(c)}: ${r.message}`);
      assert.ok(r.program, JSON.stringify(c));
      fs.writeFileSync(path.join(dir, 'p.c'), r.program);
      const cc = spawnSync('gcc', ['-std=c17', '-pedantic-errors', '-Wall', '-Wno-override-init', 'p.c', '-o', 'p'], { cwd: dir, encoding: 'utf8' });
      assert.equal(cc.status, 0, `${r.decl}\n${cc.stderr}`);
      const out = execFileSync(path.join(dir, 'p'), { encoding: 'utf8' });
      const want = r.leaves.filter(l => l.state !== 'inactive').map(l => `${l.path} = ${l.value}\n`).join('');
      assert.equal(out, want, r.decl);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('gcc -pedantic-errors rejects every constraint violation the model reports', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'initlab-'));
  try {
    for (const c of ERRORS) {
      const r = I.initialize(...c);
      const defs = I.shapeType(c[0], c[1]).defs.map(d => I.TYPE_DEFS[d]).join('\n');
      fs.writeFileSync(path.join(dir, 'e.c'), `${defs}\nint main(void)\n{\n    int n = 1;\n    (void)n;\n    ${r.decl}\n    return 0;\n}\n`);
      const cc = spawnSync('gcc', ['-std=c17', '-pedantic-errors', '-c', 'e.c', '-o', 'e.o'], { cwd: dir, encoding: 'utf8' });
      assert.notEqual(cc.status, 0, `gcc accepted ${r.decl}`);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('compound literal timelines end with a dangling pointer only inside a block', () => {
  assert.equal(I.compoundTimeline('block').steps.at(-1).p, 'dangling');
  assert.ok(I.compoundTimeline('file').steps.every(s => s.alive));
});
