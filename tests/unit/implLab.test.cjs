// Build-it-yourself lab model. Every case is also run through the REAL standard function (gcc + glibc) in a large
// buffer filled with a sentinel byte, so the test sees exactly which bytes were written and how far: the model's
// result must match, its indeterminate cells must be bytes the real call never touched, and the model must stop
// (undefined behaviour) exactly when the real call writes past the declared size.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const M = require(`${process.env.LIB}/implLab.js`);

const WORDS = ['', 'a', 'ab', 'cat', 'hello', 'apple', 'apply', 'app', 'banana', 'nan', 'ana', 'na', 'x y', 'Room 42b', 'abcdefgh', 'Zebra', 'zebra', 'abc', 'abd', 'abcdefghijklmnop'];
let seed = 99;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const word = () => WORDS[rnd(WORDS.length)];

const cases = [];
const add = (key, v) => cases.push({ key, v: { ...M.DEFAULTS, ...M.findPreset(key).defaults, ...v } });
for (const p of M.PRESETS) add(p.key, {});   // every preset's own defaults
for (let k = 0; k < 40; k++) {
  add('strlen', { s: word() });
  add('strcpy', { s: word(), cap: 1 + rnd(12) });
  add('strncpy', { s: word(), cap: 1 + rnd(10), n: rnd(12) });
  add('strcat', { t: word().slice(0, 6), s: word(), cap: 1 + rnd(16) });
  add('strcmp', { s: word(), t: word() });
  add('strchr', { s: word(), c: ['a', 'n', 'z', '\\0', ' ', 'b'][rnd(6)] });
  add('strstr', { s: word(), t: word().slice(0, 1 + rnd(4)) });
  add('memcpy', { s: word(), cap: 1 + rnd(10), n: rnd(10) });
  add('memmove', { s: word().slice(0, 8), cap: 10, srcOff: rnd(6), dstOff: rnd(6), n: rnd(6), naive: !!rnd(2) });
  add('memset', { s: word().slice(0, 7), cap: 8, c: ['*', '\\0', 'z'][rnd(3)], n: rnd(11) });
  add('memcmp', { s: word(), t: word(), n: rnd(8) });
  add('atoi', { s: ['42', '-42', '  +7x', '', '-', '2147483647', '2147483648', '-2147483648', '-2147483649', '99999999999', '\t\n 12', '0042', 'abc', '+-3', ' -0'][rnd(15)] });
  add('itoa', { num: [0, 7, -7, 407, -407, 2147483647, -2147483648, 1000000, -10][rnd(9)], cap: 1 + rnd(13) });
  add('reverse', { s: word() });
  const arr = Array.from({ length: 1 + rnd(12) }, () => rnd(40)).sort((a, b) => a - b);
  add('bsearch', { arr: arr.join(' '), num: rnd(42) });
  add('classify', { s: [word(), 'A1 b2\tC3!', '~{}[]', '09azAZ@`'][rnd(4)] });
}

const cstr = s => JSON.stringify(s);   // printable ASCII: a JSON string is a valid C literal
const chr = c => (c === '\\0' ? 0 : c.charCodeAt(0));
const BIG = 48, SENT = 0xAA;
const buf = (cells, cap) => '{' + cells.slice(0, cap).map(b => (b === null ? SENT : b)).join(',') + '}';

/** C statements for one case; they print one line that the matching check below parses. */
function cCase({ key, v }) {
  const init = (s, cap) => { const c = [...Buffer.from(s, 'latin1'), 0]; while (c.length < cap) c.push(0); return c.slice(0, cap); };
  switch (key) {
    case 'strlen': return `printf("%zu\\n", strlen(${cstr(v.s)}));`;
    case 'strcpy': return `fill(b); strcpy(b, ${cstr(v.s)}); dump(b);`;
    case 'strncpy': return `fill(b); strncpy(b, ${cstr(v.s)}, ${v.n}); dump(b);`;
    case 'strcat': return v.t.length + 1 > v.cap ? 'puts("skip");' : `fill(b); { unsigned char i0[] = ${buf(init(v.t, v.cap), v.cap)}; memcpy(b, i0, sizeof i0); } strcat(b, ${cstr(v.s)}); dump(b);`;
    case 'strcmp': return `printf("%d\\n", sgn(strcmp(${cstr(v.s)}, ${cstr(v.t)})));`;
    case 'strchr': return `{ const char *s = ${cstr(v.s)}; const char *p = strchr(s, ${chr(v.c)}); printf("%td\\n", p ? p - s : (ptrdiff_t)-1); }`;
    case 'strstr': return `{ const char *s = ${cstr(v.s)}; const char *p = strstr(s, ${cstr(v.t)}); printf("%td\\n", p ? p - s : (ptrdiff_t)-1); }`;
    case 'memcpy': return v.n > v.s.length + 1 ? 'puts("skip");' : `fill(b); { const char src[] = ${cstr(v.s)}; memcpy(b, src, ${v.n}); } dump(b);`;
    case 'memmove': {
      if (v.srcOff + v.n > v.cap) return 'puts("skip");';
      const set = `fill(b); { unsigned char i0[] = ${buf(init(v.s, v.cap), v.cap)}; memcpy(b, i0, sizeof i0); }`;
      if (v.naive) return `${set} { unsigned char *d = (unsigned char *)b + ${v.dstOff}; const unsigned char *s = (unsigned char *)b + ${v.srcOff}; for (int i = 0; i < ${v.n}; i++) *d++ = *s++; } dump(b);`;
      return `${set} memmove(b + ${v.dstOff}, b + ${v.srcOff}, ${v.n}); dump(b);`;
    }
    case 'memset': return v.s.length + 1 > v.cap ? 'puts("skip");' : `fill(b); { unsigned char i0[] = ${buf(init(v.s, v.cap), v.cap)}; memcpy(b, i0, sizeof i0); } memset(b, ${chr(v.c)}, ${v.n}); dump(b);`;
    case 'memcmp': return (v.n > v.s.length + 1 || v.n > v.t.length + 1) ? 'puts("skip");' : `{ const char a[] = ${cstr(v.s)}, c[] = ${cstr(v.t)}; printf("%d\\n", sgn(memcmp(a, c, ${v.n}))); }`;
    case 'atoi': return `{ long x = strtol(${cstr(v.s)}, NULL, 10); if (x > INT_MAX) x = INT_MAX; if (x < INT_MIN) x = INT_MIN; printf("%ld\\n", x); }`;
    case 'itoa': return `fill(b); sprintf(b, "%d", ${v.num === -2147483648 ? 'INT_MIN' : v.num}); dump(b);`;
    case 'reverse': return `{ char s[] = ${cstr(v.s)}; size_t n = strlen(s); for (size_t i = 0; i < n / 2; i++) { char t = s[i]; s[i] = s[n - 1 - i]; s[n - 1 - i] = t; } printf("%s|\\n", s); }`;
    case 'bsearch': {
      const a = M.parseInts(v.arr);
      return `{ int a[] = {${a.join(',')}}, key = ${v.num}; int *p = bsearch(&key, a, ${a.length}, sizeof a[0], cmp); printf("%d\\n", p ? *p : -999999); }`;
    }
    case 'classify': return `{ const char *s = ${cstr(v.s)}; int d = 0, l = 0, sp = 0; char out[64]; size_t i = 0; for (; s[i]; i++) { unsigned char c = (unsigned char)s[i]; d += !!isdigit(c); l += !!isalpha(c); sp += !!isspace(c); out[i] = (char)toupper(c); } out[i] = 0; printf("%d %d %d %s|\\n", d, l, sp, out); }`;
  }
  throw new Error(key);
}

/** Compares the model with one line of real output. */
function check(c, line) {
  const { key, v } = c, r = M.runPreset(key, v);
  const label = `${key} ${JSON.stringify(v)}`;
  if (line === 'skip') { assert.ok(r.stopped, `${label}: should stop (undefined or invalid input)`); return; }
  if (line.startsWith('B:')) {           // a dumped buffer
    const real = line.slice(2).split(' ').map(h => parseInt(h, 16));
    const cap = key === 'itoa' || key === 'strcpy' || key === 'strncpy' || key === 'strcat' || key === 'memcpy' || key === 'memset' || key === 'memmove' ? v.cap : 0;
    const past = real.slice(cap).some(b => b !== SENT);
    if (r.stopped) { assert.ok(past, `${label}: model stopped but the real call stays inside ${cap} bytes`); return; }
    assert.ok(!past, `${label}: real call writes past ${cap} bytes but the model did not stop`);
    assert.deepEqual(r.out.map(b => (b === null ? SENT : b)), real.slice(0, cap), `${label}: bytes differ`);
    return;
  }
  assert.ok(!r.stopped, `${label}: model stopped`);
  switch (key) {
    case 'strlen': return assert.equal(r.retNum, +line, label);
    case 'strcmp': case 'memcmp': return assert.equal(Math.sign(r.retNum), +line, label);
    case 'strchr': case 'strstr': return assert.equal(r.retNum, +line, label);
    case 'atoi': return assert.equal(r.retNum, +line, label);
    case 'reverse': return assert.equal(String.fromCharCode(...r.out.slice(0, -1)) + '|', line, label);
    case 'bsearch': {
      const a = M.parseInts(v.arr);
      if (+line === -999999) assert.equal(r.retNum, -1, label);
      else assert.equal(a[r.retNum], v.num, label);
      return;
    }
    case 'classify': {
      const [d, l, sp] = r.ret.split(' ');
      return assert.equal(`${d} ${l} ${sp} ${String.fromCharCode(...r.out.slice(0, -1))}|`, line, label);
    }
  }
  assert.fail(`${label}: unexpected output ${line}`);
}

test('model: worked examples', () => {
  assert.equal(M.runPreset('strlen', { s: 'cat' }).retNum, 3);
  const cp = M.runPreset('strcpy', { s: 'hello', cap: 5 });
  assert.ok(cp.stopped && cp.steps.at(-1).flag.includes('dst[5]'));
  const nc = M.runPreset('strncpy', { s: 'abcdefgh', cap: 6, n: 6 });
  assert.ok(!nc.stopped && /No `'\\0'`/.test(nc.steps.at(-1).note));
  assert.equal(Math.sign(M.runPreset('strcmp', { s: 'apple', t: 'apply' }).retNum), -1);
  assert.equal(M.runPreset('strchr', { s: 'hello', c: '\\0' }).retNum, 5);
  assert.equal(M.runPreset('strstr', { s: 'banana', t: 'nan' }).retNum, 2);
  assert.equal(M.runPreset('atoi', { s: '-2147483648' }).retNum, -2147483648);
  assert.equal(M.runPreset('atoi', { s: '2147483648' }).retNum, 2147483647);
  const mv = M.runPreset('memmove', { s: 'abcdef', cap: 10, srcOff: 0, dstOff: 2, n: 4 });
  assert.equal(String.fromCharCode(...mv.out.slice(0, 6)), 'ababcd');
  const naive = M.runPreset('memmove', { s: 'abcdef', cap: 10, srcOff: 0, dstOff: 2, n: 4, naive: true });
  assert.equal(String.fromCharCode(...naive.out.slice(0, 6)), 'ababab');
  assert.match(naive.steps.at(-1).text, /wrong/);
  assert.ok(M.runPreset('itoa', { num: -2147483648, cap: 11 }).stopped);
  assert.ok(!M.runPreset('itoa', { num: -2147483648, cap: 12 }).stopped);
  assert.equal(M.runPreset('bsearch', { arr: '2 5 8', num: 4 }).retNum, -1);
  for (const p of M.PRESETS) {
    const r = M.runPreset(p.key);
    assert.ok(r.steps.length > 0, p.key);
    for (const s of r.steps) assert.ok(s.line >= 0 && s.line < p.code.length, `${p.key}: line ${s.line}`);
  }
  assert.equal(M.invalid(M.findPreset('strchr'), { ...M.DEFAULTS, c: 'ab' }) !== null, true);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test(`gcc/glibc agree on ${cases.length} cases`, { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'impllab-'));
  try {
    const src = `#include <ctype.h>
#include <limits.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static char b[${BIG}];
static void fill(char *p) { memset(p, ${SENT}, ${BIG}); }
static void dump(const char *p) { printf("B:"); for (int i = 0; i < ${BIG}; i++) printf(i ? " %02x" : "%02x", (unsigned char)p[i]); printf("\\n"); }
static int sgn(int x) { return (x > 0) - (x < 0); }
static int cmp(const void *x, const void *y) { int a = *(const int *)x, c = *(const int *)y; return (a > c) - (a < c); }
int main(void)
{
${cases.map(c => '    ' + cCase(c)).join('\n')}
    return 0;
}
`;
    fs.writeFileSync(path.join(dir, 'm.c'), src);
    execFileSync('gcc', ['-std=c17', '-O0', '-w', '-o', path.join(dir, 'm'), path.join(dir, 'm.c')]);
    const lines = execFileSync(path.join(dir, 'm'), { encoding: 'utf8' }).split('\n');
    cases.forEach((c, i) => check(c, lines[i]));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
