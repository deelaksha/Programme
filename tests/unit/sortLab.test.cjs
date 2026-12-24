// Sorting lab: the model (lib/sortLab.ts) against the real C it shows. The C of all six sorts is compiled with
// -fsanitize=address,undefined after a purely textual instrumentation: every comparison prints its two values and
// every move or swap prints the whole array (and the merge buffer), so each intermediate state is compared, not only
// the result. Large inputs (n = 1000) compare the counters and the sorted output.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require(`${process.env.LIB}/sortLab.js`);

const ORDER = S.ALGOS.map(a => a.id);

/** The lesson's C with a print after each counted event. Only counter statements and malloc/free are touched. */
function instrument(src) {
  const out = src
    .replace(/cmps\+\+;/g, 'cmps++; ev_cmp(x, y);')
    .replace(/moves \+= 3;/g, 'moves += 3; ev_move();')
    .replace(/moves\+\+;/g, 'moves++; ev_move();')
    .replace(/allocs\+\+;/g, "allocs++; ev('A');")
    .replace(/frees\+\+;/g, "frees++; ev('F');")
    .replace(/\bmalloc\(/g, 't_malloc(')
    .replace(/\bfree\(/g, 't_free(');
  return out;
}

const PRELUDE = `#include <stdio.h>
#include <stdlib.h>
#include <limits.h>
static int *g_a, g_n, *g_buf, g_quiet;
static void ev_cmp(int x, int y) { if (!g_quiet) printf("C %d %d\\n", x, y); }
static void ev_move(void)
{
    if (g_quiet) return;
    printf("M");
    for (int i = 0; i < g_n; i++) printf(" %d", g_a[i]);
    if (g_buf) { printf(" |"); for (int i = 0; i < g_n; i++) { if (g_buf[i] == INT_MIN) printf(" _"); else printf(" %d", g_buf[i]); } }
    printf("\\n");
}
static void ev(char c) { if (!g_quiet) printf("%c\\n", c); }
static void *t_malloc(size_t s) { g_buf = malloc(s); for (int i = 0; i < g_n; i++) g_buf[i] = INT_MIN; return g_buf; }
static void t_free(void *p) { free(p); g_buf = NULL; }
`;

const DRIVER = `
int main(void)
{
    int algo, n, quiet;
    while (scanf("%d %d %d", &algo, &quiet, &n) == 3) {
        int *a = malloc(((size_t)n + 1) * sizeof *a);
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) return 2;
        g_a = a; g_n = n; g_quiet = quiet; g_buf = NULL;
        cmps = moves = allocs = frees = 0; depth_max = 0;
        switch (algo) {
        case 0: bubble_sort(a, n); break;
        case 1: selection_sort(a, n); break;
        case 2: insertion_sort(a, n); break;
        case 3: if (merge_sort(a, n) != 0) return 3; break;
        case 4: quick_sort(a, n); break;
        case 5: heap_sort(a, n); break;
        }
        printf("END %ld %ld %ld %ld %d\\nOUT", cmps, moves, allocs, frees, depth_max);
        for (int i = 0; i < n; i++) printf(" %d", a[i]);
        printf("\\n");
        free(a);
    }
    return 0;
}
`;

const fullSource = (mutate = s => s) => PRELUDE + instrument(mutate([S.COUNTERS_C, S.LESS_C, S.SWAP_C, ...ORDER.map(a => S.ALGO_C[a])].join('\n'))) + DRIVER;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sortlab-'));
function build(name, src) {
  fs.writeFileSync(path.join(dir, name + '.c'), src);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', name + '.c', '-o', name], { cwd: dir });
  return input => execFileSync('./' + name, { cwd: dir, input, encoding: 'utf8', maxBuffer: 1 << 28 });
}

/** The model's run as the instrumented program prints it. */
function modelLog(algo, values, quiet) {
  const r = S.run(algo, values, !quiet);
  const lines = [];
  if (!quiet) for (const s of r.steps) {
    if (s.kind === 'cmp') lines.push(`C ${s.cmp.x} ${s.cmp.y}`);
    else if (s.kind === 'swap' || s.kind === 'move') lines.push('M' + s.a.map(v => ' ' + v).join('') + (s.buf ? ' |' + s.buf.map(v => (v === null ? ' _' : ' ' + v)).join('') : ''));
    else if (s.kind === 'alloc') lines.push('A');
    else if (s.kind === 'free') lines.push('F');
  }
  lines.push(`END ${r.c.cmps} ${r.c.moves} ${r.c.allocs} ${r.c.frees} ${r.c.depth}`);
  lines.push('OUT' + r.out.map(v => ' ' + v).join(''));
  return lines.join('\n') + '\n';
}

// A fixed PRNG for the test inputs (not the lesson's LCG): mulberry32.
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function smallCases() {
  const cs = [[], [7], [2, 1], [1, 2], [3, 3], [5, 5, 5, 5, 5], [1, 2, 3, 4, 5, 6, 7, 8], [8, 7, 6, 5, 4, 3, 2, 1], [-3, 0, -3, 999, -999, 0],
    ...S.PRESETS.map(p => p.values)];
  const r = rng(42);
  for (let k = 0; k < 60; k++) {
    const n = Math.floor(r() * 17), span = [3, 10, 50, 1999][k % 4];
    cs.push(Array.from({ length: n }, () => Math.floor(r() * span) - (span === 1999 ? 999 : 0)));
  }
  return cs;
}
function bigCases() {
  const r = rng(7), n = 1000;
  return [
    Array.from({ length: n }, () => Math.floor(r() * 32768)),
    Array.from({ length: n }, (_, i) => i),
    Array.from({ length: n }, (_, i) => n - i),
    Array.from({ length: n }, () => Math.floor(r() * 4)),
    Array.from({ length: n }, () => 42),
    Array.from({ length: 100 }, () => Math.floor(r() * 101)),
  ];
}
const inputOf = (cases, quiet) => cases.flatMap(v => ORDER.map((_, ai) => `${ai} ${quiet ? 1 : 0} ${v.length} ${v.join(' ')}\n`)).join('');
const modelOf = (cases, quiet) => cases.flatMap(v => ORDER.map(a => modelLog(a, v, quiet))).join('');

let real;
test.before(() => { real = build('sorts', fullSource()); });

test('every comparison, every intermediate array and every counter equal the real C (n <= 16)', () => {
  const cases = smallCases();
  const got = real(inputOf(cases, false)).split(/(?<=\nOUT[^\n]*\n)/);
  const want = modelOf(cases, false).split(/(?<=\nOUT[^\n]*\n)/);
  assert.equal(got.length, want.length);
  let k = 0;
  for (const v of cases) for (const a of ORDER) {
    assert.equal(want[k], got[k], `${a} on [${v.join(' ')}]`);
    k++;
  }
});

test('counters and results equal the real C for n = 1000 (random, sorted, reversed, duplicates, all equal)', () => {
  const cases = bigCases();
  assert.equal(real(inputOf(cases, true)), modelOf(cases, true));
  // the measurements the lesson states
  const sorted = cases[1];
  assert.equal(S.run('quick', sorted, false).c.cmps, 499500);
  assert.equal(S.run('quick', sorted, false).c.depth, 999);
  assert.equal(S.run('bubble', sorted, false).c.cmps, 999);
  assert.equal(S.run('insertion', sorted, false).c.cmps, 999);
});

test('the model is checked for real: deliberately wrong C does not match', () => {
  const cases = smallCases();
  const unstableMerge = build('m1', fullSource(s => s.replace('less(buf[j], buf[i])', '!less(buf[i], buf[j])')));
  assert.notEqual(unstableMerge(inputOf(cases, false)), modelOf(cases, false));
  const extraCompare = build('m2', fullSource(s => s.replace('for (int j = lo; j < hi; j++)', 'for (int j = lo; j <= hi; j++)')));
  assert.notEqual(extraCompare(inputOf(cases, false)), modelOf(cases, false));
});

test('steps are well formed: code lines exist, counters never go back, the last step is sorted', () => {
  for (const a of ORDER) for (const v of smallCases()) {
    const r = S.run(a, v);
    const lines = S.sortCode(a).split('\n');
    let prev = { cmps: 0, moves: 0 };
    for (const s of r.steps) {
      assert.ok(s.line >= 0 && s.line < lines.length);
      assert.ok(s.c.cmps >= prev.cmps && s.c.moves >= prev.moves);
      assert.equal(s.a.length, v.length);
      prev = s.c;
    }
    assert.deepEqual(r.out, v.slice().sort((x, y) => x - y));
    assert.deepEqual(r.steps.at(-1).a, r.out);
  }
  assert.deepEqual(S.parseList('5, -3 7'), [5, -3, 7]);
  assert.ok('error' in S.parseList('1 2 x'));
  assert.ok('error' in S.parseList('1000'));
  assert.ok('error' in S.parseList(Array(17).fill('1').join(' ')));
  for (const p of S.PRESETS) assert.ok(p.values.length <= S.MAX_VALUES, p.id);
});

test('the lesson runs the same C the lab shows', () => {
  const { LESSONS } = require(`${process.env.LIB}/lessons.js`);
  const lesson = LESSONS.find(l => l.id === 'sorting');
  assert.ok(lesson, 'the sorting lesson is in LESSONS');
  const code = lesson.blocks.filter(b => b.t === 'example').map(b => b.code).join('\n');
  for (const a of ORDER) assert.ok(code.includes(S.ALGO_C[a]), `an example contains ${a}'s functions exactly`);
  assert.ok(code.includes(S.LESS_C) && code.includes(S.SWAP_C));
  const presets = new Set(lesson.blocks.filter(b => b.t === 'visual' && b.name === 'sortLab').map(b => b.preset));
  for (const p of S.PRESETS) assert.ok(presets.has(p.id), `preset ${p.id} is used`);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
