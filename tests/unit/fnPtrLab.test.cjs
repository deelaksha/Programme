// Function pointer lab model. Every defined call is also made through a real function pointer in C (gcc) and the
// results must match; every call the model calls undefined is checked to really be undefined (overflow, /0, INT_MIN/-1).
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const F = require(`${process.env.LIB}/fnPtrLab.js`);

const VALUES = [0, 1, -1, 2, -2, 7, -7, 10, 20, 3, 46341, 65536, -65536, 1000000, 2147483647, -2147483648, 2147483646, -2147483647];
const CALLS = [];
for (const op of F.OPS.map(o => o.name)) for (const a of VALUES) for (const b of VALUES) CALLS.push([op, a, b]);

test('model: worked examples', () => {
  assert.deepEqual(F.apply('add', 10, 20), { ok: true, value: 30 });
  assert.deepEqual(F.apply('divide', -7, 2), { ok: true, value: -3 });
  assert.equal(F.apply('divide', 1, 0).ok, false);
  assert.equal(F.apply('divide', F.INT_MIN, -1).ok, false);
  assert.equal(F.apply('add', F.INT_MAX, 1).ok, false);
  assert.equal(F.apply('multiply', 46341, 46341).ok, false);
  assert.equal(F.menuCall(4, 1, 2).result.ok, false);
  assert.equal(F.menuCall(-1, 1, 2).result.ok, false);
  assert.equal(F.menuCall(2, 6, 7).op, 'multiply');
  assert.equal(F.parseInt32('2147483648'), null);
  assert.equal(F.parseInt32(' -5 '), -5);
  assert.deepEqual(F.parseList('3, -1 2'), [3, -1, 2]);
  assert.equal(F.parseList('3, x'), null);
  assert.deepEqual(F.sortWith('absolute', [3, -3, 1, -10, 0]), [0, 1, -3, 3, -10]);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test(`gcc agrees on ${CALLS.length} calls through a function pointer`, { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fnptr-'));
  try {
    const defined = CALLS.filter(([op, a, b]) => F.apply(op, a, b).ok);
    // the undefined ones are checked with wider arithmetic, independently of the model
    for (const [op, a, b] of CALLS) {
      const ok = F.apply(op, a, b).ok;
      const big = op === 'add' ? BigInt(a) + BigInt(b) : op === 'subtract' ? BigInt(a) - BigInt(b) : op === 'multiply' ? BigInt(a) * BigInt(b) : b === 0 ? null : BigInt(a) / BigInt(b);
      const fits = big !== null && big >= -2147483648n && big <= 2147483647n;
      assert.equal(ok, fits, `${op}(${a}, ${b})`);
    }
    const src = `#include <stdio.h>
${F.OPS.map(o => `int ${o.name}(int a, int b) { ${o.body} }`).join('\n')}
int main(void)
{
    int (*table[4])(int, int) = { add, subtract, multiply, divide };
    int op, a, b;
    while (scanf("%d %d %d", &op, &a, &b) == 3) {
        int (*operation)(int, int) = table[op];
        printf("%d\\n", operation(a, b));
    }
    return 0;
}
`;
    fs.writeFileSync(path.join(dir, 'p.c'), src);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-O0', 'p.c', '-o', 'p'], { cwd: dir });
    const input = defined.map(([op, a, b]) => `${F.OPS.findIndex(o => o.name === op)} ${a} ${b}`).join('\n') + '\n';
    const out = execFileSync(path.join(dir, 'p'), { input, encoding: 'utf8' }).trim().split('\n').map(Number);
    assert.deepEqual(out, defined.map(([op, a, b]) => F.apply(op, a, b).value));
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('gcc qsort agrees with the three comparators', { skip: !gcc && 'gcc not installed' }, () => {
  let seed = 99;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const lists = [[5, -2, 9, 0, -2, 3], [3, -3, 1, -1, 0], [F.INT_MIN, F.INT_MAX, -1, 1], [7], []];
  while (lists.length < 40) lists.push(Array.from({ length: 1 + rnd(10) }, () => rnd(41) - 20));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fnptr-q-'));
  try {
    const kinds = Object.keys(F.COMPARATORS);
    const src = `#include <stdio.h>
#include <stdlib.h>
${kinds.map(k => F.COMPARATORS[k].code).join('\n')}
int main(void)
{
    int (*cmps[3])(const void *, const void *) = { ${kinds.map(k => F.COMPARATORS[k].fn).join(', ')} };
    int k, n;
    while (scanf("%d %d", &k, &n) == 2) {
        int v[16];
        for (int i = 0; i < n; i++) scanf("%d", &v[i]);
        qsort(v, (size_t)n, sizeof v[0], cmps[k]);
        for (int i = 0; i < n; i++) printf("%d ", v[i]);
        printf("|\\n");
    }
    return 0;
}
`;
    fs.writeFileSync(path.join(dir, 'q.c'), src);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'q.c', '-o', 'q'], { cwd: dir });
    const cases = lists.flatMap(l => kinds.map((k, i) => [i, k, l]));
    const out = execFileSync(path.join(dir, 'q'), { input: cases.map(([i, , l]) => `${i} ${l.length} ${l.join(' ')}`).join('\n') + '\n', encoding: 'utf8' }).split('\n').slice(0, -1);
    assert.deepEqual(out, cases.map(([, k, l]) => F.sortWith(k, l).map(v => v + ' ').join('') + '|'));
  } finally { fs.rmSync(dir, { recursive: true }); }
});
