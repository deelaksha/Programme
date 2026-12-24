// Search lab: the model's results and counters must equal those of the real C functions it shows (compiled with
// gcc -std=c17 and both sanitizers) on many inputs: random arrays from fixed seeds plus the boundary cases (empty,
// one element, keys below, above and between the elements, duplicates, k = 1 and k = n). Deliberately broken C
// variants must be caught by the same comparison, so a test that compares nothing cannot pass.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require(`${process.env.LIB}/searchLab.js`);
const { LESSONS } = require(`${process.env.LIB}/lessons.js`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'searchlab-'));
const FLAGS = ['-std=c17', '-Wall', '-Wextra', '-Werror', '-fsanitize=address,undefined', '-fno-sanitize-recover=all'];

function build(name, src) {
  fs.writeFileSync(path.join(dir, `${name}.c`), src);
  execFileSync('gcc', [...FLAGS, `${name}.c`, '-o', name], { cwd: dir, stdio: 'pipe' });
  return (args = []) => execFileSync(`./${name}`, args, { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 });
}

/* A small deterministic generator (mulberry32), so every run checks the same cases. */
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function cases() {
  const out = [];
  const add = (kind, a, p) => out.push({ kind, a, p });
  const hand = [[], [5], [5, 5], [1, 2], [3, 3, 3, 3], [10, 20, 30, 40, 50], [-7, -3, 0, 0, 4, 9, 9, 9, 12]];
  for (const a of hand) {
    const keys = [-100, 100, ...a, ...a.map(x => x + 1), ...a.map(x => x - 1)];
    for (const k of keys) { add('linear', a, k); add('binary', a, k); }
    for (let i = 0; i < a.length; i++) for (let j = 0; j < a.length; j++) add('two-pointers', a, a[i] + a[j]);
    add('two-pointers', a, 999);
    for (let k = 1; k <= a.length; k++) add('sliding-window', a, k);
  }
  for (const p of S.PRESETS) if (p.id !== 'growth') { const a = S.parseList(p.arr); add(p.id, a, p.param); }
  const r = rng(20240611);
  for (let t = 0; t < 200; t++) {
    const n = Math.floor(r() * (S.MAX_LEN + 1));
    const a = Array.from({ length: n }, () => Math.floor(r() * 61) - 30);
    const sorted = [...a].sort((x, y) => x - y);
    const key = Math.floor(r() * 71) - 35;
    add('linear', a, key);
    add('binary', sorted, key);
    add('two-pointers', sorted, Math.floor(r() * 121) - 60);
    if (n) add('sliding-window', a, 1 + Math.floor(r() * n));
  }
  return out;
}

/** What the model says, in the driver's output format. */
function modelLine(c) {
  const steps = S.run(c.kind, c.a, c.p), last = steps[steps.length - 1];
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i].count >= steps[i - 1].count, 'counters never go down');
  const v = last.vars;
  switch (c.kind) {
    case 'linear': return `${Number(last.output.split(' ').pop())} ${last.count}`;
    case 'binary': return `${v.lo} ${last.count}`;
    case 'two-pointers': return last.output.includes('returns 1') ? `1 ${v.i} ${v.j} ${last.count}` : `0 ${last.count}`;
    case 'sliding-window': return `${v.best} ${last.count}`;
  }
}

function driver(code, cs) {
  const arr = a => (a.length ? `(const int[]){ ${a.join(', ')} }` : 'NULL');
  const call = c => {
    const a = arr(c.a), n = c.a.length;
    switch (c.kind) {
      case 'linear': return `comparisons = 0; r = linear_search(${a}, ${n}, ${c.p}); printf("%d %ld\\n", r, comparisons);`;
      case 'binary': return `comparisons = 0; r = lower_bound(${a}, ${n}, ${c.p}); printf("%d %ld\\n", r, comparisons);`;
      case 'two-pointers': return `comparisons = 0; if (pair_with_sum(${a}, ${n}, ${c.p}, &i, &j)) printf("1 %d %d %ld\\n", i, j, comparisons); else printf("0 %ld\\n", comparisons);`;
      case 'sliding-window': return `reads = 0; best = max_window_sum(${a}, ${n}, ${c.p}); printf("%ld %ld\\n", best, reads);`;
    }
  };
  return `#include <stdio.h>
long comparisons, reads;
${code.linear}
${code.binary}
${code['two-pointers']}
${code['sliding-window']}
int main(void)
{
    int r, i, j;
    long best;
    (void)r; (void)i; (void)j; (void)best;
${cs.map(c => '    { ' + call(c) + ' }').join('\n')}
    return 0;
}
`;
}

const CS = cases();
const mismatches = (code, name) => {
  const real = build(name, driver(code, CS))().trim().split('\n');
  return CS.filter((c, i) => modelLine(c) !== real[i]);
};

test('every model result and counter equals the real C functions', () => {
  assert.ok(CS.length > 900, `only ${CS.length} cases`);
  const bad = mismatches(S.C_CODE, 'fns');
  assert.equal(bad.length, 0, bad.slice(0, 5).map(c => `${c.kind} [${c.a}] ${c.p}: model ${modelLine(c)}`).join('\n'));
});

test('broken C variants are caught by the same comparison', () => {
  const variants = {
    'hi = mid - 1': { ...S.C_CODE, binary: S.C_CODE.binary.replace('hi = mid;', 'hi = mid - 1;') },
    'linear counts only misses': { ...S.C_CODE, linear: S.C_CODE.linear.replace('comparisons++;\n        if (a[i] == key)\n            return i;', 'if (a[i] == key)\n            return i;\n        comparisons++;') },
    'i <= j pairs an element with itself': { ...S.C_CODE, 'two-pointers': S.C_CODE['two-pointers'].replace('while (i < j)', 'while (i <= j)') },
    'the window starts one short': { ...S.C_CODE, 'sliding-window': S.C_CODE['sliding-window'].replace('for (int i = 0; i < k; i++)', 'for (int i = 1; i < k; i++)') },
  };
  let v = 0;
  for (const [name, code] of Object.entries(variants)) {
    assert.notEqual(JSON.stringify(code), JSON.stringify(S.C_CODE), `${name}: the replacement did not apply`);
    assert.ok(mismatches(code, `mut${v++}`).length > 0, `${name}: not caught`);
  }
});

test('growth: worst-case counts equal the real program for many n', () => {
  const ns = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 15, 16, 17, 31, 32, 33, 100, 127, 128, 129, 1000, 1023, 1024, 1025, 4096, 5000, 65535, 65536, 100000, 1000000];
  const src = S.GROWTH_PROGRAM.slice(0, S.GROWTH_PROGRAM.indexOf('int main(void)')) + `#include <stdlib.h>
int main(int argc, char **argv)
{
    for (int k = 1; k < argc; k++) {
        int n = atoi(argv[k]);
        int *a = malloc(((size_t)n + 1) * sizeof *a);
        long binary = worst_binary(a, n);
        comparisons = 0;
        linear_search(a, n, -1);
        printf("%d %ld %ld\\n", n, comparisons, binary);
        free(a);
    }
    return 0;
}
`;
  const real = build('growth', src)(ns.map(String)).trim().split('\n');
  ns.forEach((n, i) => { const g = S.growth(n); assert.equal(`${n} ${g.linear} ${g.binary}`, real[i]); });
  // The lesson's program itself prints the first three rows of the lab's table.
  const table = build('table', S.GROWTH_PROGRAM)().trim().split('\n').slice(1).map(l => l.trim().split(/\s+/).map(Number));
  assert.deepEqual(table, [10, 100, 1000].map(n => [n, S.growth(n).linear, S.growth(n).binary]));
  // A model that is off by one must fail the same check.
  assert.notEqual(`${S.growth(1000).binary + 1}`, real[ns.indexOf(1000)].split(' ')[2]);
});

test('inputs are validated', () => {
  assert.ok('error' in S.parseList('1, x'));
  assert.ok('error' in S.parseList(Array(S.MAX_LEN + 1).fill('1').join(' ')));
  assert.deepEqual(S.parseList(' 3,8  15 '), [3, 8, 15]);
  assert.match(S.invalid('binary', [3, 1], 2), /sorted/);
  assert.match(S.invalid('sliding-window', [1, 2], 3), /window size/);
  assert.equal(S.invalid('linear', [3, 1], 2), null);
  for (const p of S.PRESETS) if (p.id !== 'growth') assert.equal(S.invalid(p.id, S.parseList(p.arr), p.param), null, p.id);
});

test('the lesson runs the same C as the lab', () => {
  const lesson = LESSONS.find(l => l.id === 'complexity');
  assert.ok(lesson, 'the complexity lesson is in LESSONS');
  const codes = lesson.blocks.filter(b => b.t === 'example').map(b => b.code);
  for (const [kind, fn] of Object.entries(S.C_CODE)) assert.ok(codes.some(c => c.includes(fn)), `no example contains the lab's ${kind} function`);
  assert.ok(codes.includes(S.GROWTH_PROGRAM), 'no example is the growth program');
  const presets = new Set(lesson.blocks.filter(b => b.t === 'visual' && b.name === 'searchLab').map(b => b.preset));
  for (const p of S.PRESETS) assert.ok(presets.has(p.id), `preset ${p.id} is not used in the lesson`);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
