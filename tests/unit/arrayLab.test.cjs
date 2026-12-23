// Array lab model. Sizes, offsets, array types and decayed pointer types are compared with real gcc output.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = require(`${process.env.LIB}/arrayLab.js`);

const T = n => A.ELEM_TYPES.find(t => t.name === n);

test('the formula is written out the way the lesson shows it', () => {
  const r = A.address(T('int'), [2, 3, 4], [1, 2, 3], 0x1000);
  assert.equal(r.symbolic, '&a[i][j][k] = base + ((i*3 + j)*4 + k) * sizeof(int)');
  assert.equal(r.flat, 23);
  assert.equal(r.offset, 92);
  assert.equal(r.numeric, '0x1000 + ((1*3 + 2)*4 + 3) * 4 = 0x1000 + 23 * 4 = 0x1000 + 92 = 0x105c');
  assert.equal(A.address(T('int'), [5], [2], 0).symbolic, '&a[i] = base + i * sizeof(int)');
  assert.equal(A.address(T('char'), [3, 4], [1, 1], 0).symbolic, '&a[i][j] = base + (i*4 + j) * sizeof(char)');
  assert.equal(A.declaration(T('int'), [2, 3, 4]), 'int a[2][3][4];');
});

test('types and decay of each level', () => {
  const l = A.levels(T('int'), [2, 3, 4]);
  assert.deepEqual(l.map(x => [x.expr, x.type, x.decaysTo, x.size, x.sizeofExpr]), [
    ['a', 'int [2][3][4]', 'int (*)[3][4]', 96, 'sizeof a'],
    ['a[i]', 'int [3][4]', 'int (*)[4]', 48, 'sizeof a[0]'],
    ['a[i][j]', 'int [4]', 'int *', 16, 'sizeof a[0][0]'],
    ['a[i][j][k]', 'int', null, 4, 'sizeof a[0][0][0]'],
  ]);
  assert.equal(A.pointerTo('int', [2, 3, 4]), 'int (*)[2][3][4]');
});

test('out of bounds: flagged, and where the flat position lands', () => {
  const r = A.address(T('int'), [3, 4], [0, 5], 0);
  assert.deepEqual(r.outOfBounds, [{ dim: 1, index: 5, size: 4 }]);
  assert.deepEqual(r.landsOn, [1, 1]);
  const far = A.address(T('int'), [3, 4], [3, 0], 0);
  assert.equal(far.inArray, false);
  assert.equal(far.landsOn, null);
  assert.deepEqual(A.address(T('int'), [3, 4], [2, 3], 0).outOfBounds, []);
  assert.equal(A.parseAddress('0x7ffd1000'), 0x7ffd1000);
  assert.equal(A.parseAddress('zz'), null);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

// Deterministic pseudo-random shapes so the test is repeatable.
let seed = 12345;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const SHAPES = [];
for (const t of A.ELEM_TYPES) for (const rank of [1, 2, 3]) SHAPES.push({ t, dims: Array.from({ length: rank }, () => 1 + rnd(8)) });
while (SHAPES.length < 60) SHAPES.push({ t: A.ELEM_TYPES[rnd(6)], dims: Array.from({ length: 1 + rnd(3) }, () => 1 + rnd(8)) });
SHAPES.push({ t: T('int'), dims: [8, 8, 8] }, { t: T('struct rec'), dims: [1, 1, 1] }, { t: T('double'), dims: [8] });

test(`gcc agrees on sizeof, offsets, types and decay for ${SHAPES.length} shapes`, { skip: !gcc && 'gcc not installed' }, () => {
  const fns = [], expect = [];
  SHAPES.forEach(({ t, dims }, s) => {
    const lv = A.levels(t, dims);
    const idxs = [dims.map(() => 0), dims.map(d => d - 1), dims.map(d => rnd(d)), dims.map(d => rnd(d))];
    const body = [`    static ${A.declaration(t, dims)}`];
    lv.forEach((l, d) => {
      const sub = '[0]'.repeat(d);
      body.push(`    printf("%zu\\n", ${l.sizeofExpr});`);
      expect.push(String(l.size));
      body.push(`    printf("%d\\n", __builtin_types_compatible_p(__typeof__(a${sub}), ${l.type}));`);
      expect.push('1');
      if (l.decaysTo) {
        body.push(`    printf("%d\\n", _Generic((a${sub}), ${l.decaysTo}: 1, default: 0));`);
        expect.push('1');
      }
    });
    body.push(`    printf("%d\\n", __builtin_types_compatible_p(__typeof__(&a), ${A.pointerTo(t.name, dims)}));`);
    expect.push('1');
    body.push('    printf("%zu\\n", sizeof &a);');
    expect.push('8');
    for (const ix of idxs) {
      body.push(`    printf("%td\\n", (char *)&a${ix.map(i => `[${i}]`).join('')} - (char *)a);`);
      expect.push(String(A.address(t, dims, ix, 0).offset));
    }
    fns.push(`static void shape_${s}(void)\n{\n${body.join('\n')}\n}`);
  });
  const prog = `#include <stdio.h>\nstruct rec { int a, b, c; };\n${fns.join('\n')}\nint main(void)\n{\n${SHAPES.map((_, s) => `    shape_${s}();`).join('\n')}\n    return 0;\n}\n`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arraylab-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.c'), prog);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-o', path.join(dir, 'a'), path.join(dir, 'a.c')]);
    const out = execFileSync(path.join(dir, 'a')).toString().trimEnd().split('\n');
    assert.equal(out.length, expect.length);
    const bad = out.map((l, i) => (l === expect[i] ? null : `line ${i}: gcc ${l}, model ${expect[i]}`)).filter(Boolean);
    assert.deepEqual(bad, []);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('sanity: _Generic really distinguishes a wrong decayed type', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arraylab-'));
  try {
    fs.writeFileSync(path.join(dir, 'b.c'), '#include <stdio.h>\nint main(void)\n{\n    int a[2][3];\n    printf("%d %d\\n", _Generic((a), int (*)[2]: 1, default: 0), _Generic((a), int *: 1, default: 0));\n    return 0;\n}\n');
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-o', path.join(dir, 'b'), path.join(dir, 'b.c')]);
    assert.equal(execFileSync(path.join(dir, 'b')).toString().trim(), '0 0');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
