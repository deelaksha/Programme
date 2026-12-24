// Build-it-yourself lesson: every version of every hand-written standard-function replacement in the lesson's
// examples and exercise solutions is compiled next to the real glibc function and both are called on the boundary
// cases: overlapping moves, embedded zero bytes, empty strings, exact capacity, high bytes and failed parsing.
// Buffers are filled with a sentinel first, so a write one byte too far is caught as well as a wrong result.
// Exercise starters (deliberately incomplete) are not checked; their solutions are.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { LESSONS } = require(`${process.env.LIB}/lessons.js`);

const lesson = LESSONS.find(l => l.id === 'build-your-own');
const sources = [];
const walk = bs => { for (const b of bs) { if (b.t === 'example' && b.code) sources.push({ id: b.id, src: b.code }); if (b.t === 'exercise' && b.solution) sources.push({ id: b.id, src: b.solution }); if (b.blocks) walk(b.blocks); } };
walk(lesson.blocks);

/** name → harness body. Each prints "FAIL <what>" for a disagreement with glibc and nothing when all agree. */
const SENT = 'memset(buf_a, 0x5A, sizeof buf_a); memset(buf_b, 0x5A, sizeof buf_b);';
const H = {
  my_strlen: `const char *t[] = { "", "a", "hello", "abc\\0def", "\\xff\\x80" };
    for (int i = 0; i < 5; i++) if (my_strlen(t[i]) != strlen(t[i])) printf("FAIL strlen case %d\\n", i);`,
  str_copy: `const char *t[] = { "", "x", "network", "ab\\0cd" };
    for (int i = 0; i < 4; i++) { ${SENT} size_t n = strlen(t[i]) + 1;            /* exact capacity */
      char *r = str_copy(buf_a, t[i]); strcpy(buf_b, t[i]);
      if (r != buf_a) printf("FAIL str_copy return %d\\n", i);
      if (memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL str_copy bytes (n=%zu) %d\\n", n, i); }`,
  str_ncopy: `const char *t[] = { "", "abc", "abcdef" }; size_t ns[] = { 0, 1, 3, 4, 6, 7, 10 };
    for (int i = 0; i < 3; i++) for (int k = 0; k < 7; k++) { ${SENT}
      char *r = str_ncopy(buf_a, t[i], ns[k]); strncpy(buf_b, t[i], ns[k]);
      if (r != buf_a || memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL strncpy \\"%s\\" n=%zu\\n", t[i], ns[k]); }`,
  str_append: `const char *d[] = { "", "ab", "eth" }, *s[] = { "", "c", "0/12" };
    for (int i = 0; i < 3; i++) for (int k = 0; k < 3; k++) { ${SENT} strcpy(buf_a, d[i]); strcpy(buf_b, d[i]);
      char *r = str_append(buf_a, s[k]); strcat(buf_b, s[k]);
      if (r != buf_a || memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL strcat %d %d\\n", i, k); }`,
  str_append_safe: `/* reference: append as much as fits with snprintf, report whether all of src fitted */
    const char *d[] = { "", "ab", "abcd" }, *s[] = { "", "c", "xyz", "0123456789" }; size_t sz[] = { 1, 3, 4, 5, 6, 8, 16 };
    for (int i = 0; i < 3; i++) for (int k = 0; k < 4; k++) for (int z = 0; z < 7; z++) {
      if (strlen(d[i]) >= sz[z]) continue;
      ${SENT} strcpy(buf_a, d[i]); strcpy(buf_b, d[i]);
      int ok = str_append_safe(buf_a, sz[z], s[k]);
      size_t len = strlen(buf_b); int full = snprintf(buf_b + len, sz[z] - len, "%s", s[k]) < (int)(sz[z] - len);
      if (ok != full || memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL append_safe \\"%s\\"+\\"%s\\" size %zu\\n", d[i], s[k], sz[z]); }
    ${SENT} memset(buf_a, 'q', 4);                                   /* not terminated within size */
    if (str_append_safe(buf_a, 4, "z") != 0 || memcmp(buf_a, "qqqq\\x5a", 5)) printf("FAIL append_safe unterminated\\n");`,
  str_compare: `const char *t[] = { "", "a", "ab", "abc", "abd", "b", "\\xff", "A", "a\\0z" };
    for (int i = 0; i < 9; i++) for (int k = 0; k < 9; k++) { int m = str_compare(t[i], t[k]), r = strcmp(t[i], t[k]);
      if ((m > 0) != (r > 0) || (m < 0) != (r < 0)) printf("FAIL strcmp sign %d %d\\n", i, k); }`,
  str_compare_nocase: `const char *t[] = { "", "a", "AB", "ab", "abc", "ABD", "b", "[", "\\xff" };
    for (int i = 0; i < 9; i++) for (int k = 0; k < 9; k++) { int m = str_compare_nocase(t[i], t[k]), r = strcasecmp(t[i], t[k]);
      if ((m > 0) != (r > 0) || (m < 0) != (r < 0)) printf("FAIL strcasecmp sign %d %d\\n", i, k); }`,
  str_find_char: `const char *s = "banana\\xe9"; int c[] = { 'a', 'n', 'z', 0, 0xe9, 'b' };
    for (int i = 0; i < 6; i++) if (str_find_char(s, c[i]) != strchr(s, c[i])) printf("FAIL strchr %d\\n", c[i]);
    { const char *e = ""; if (str_find_char(e, 0) != strchr(e, 0) || str_find_char(e, 'a') != NULL) printf("FAIL strchr empty\\n"); }`,
  str_find_last: `const char *s = "banana\\xe9"; int c[] = { 'a', 'n', 'z', 0, 0xe9, 'b' };
    for (int i = 0; i < 6; i++) if (str_find_last(s, c[i]) != strrchr(s, c[i])) printf("FAIL strrchr %d\\n", c[i]);
    { const char *e = ""; if (str_find_last(e, 0) != strrchr(e, 0) || str_find_last(e, 'a') != NULL) printf("FAIL strrchr empty\\n"); }`,
  str_find: `const char *h[] = { "", "a", "aaab", "abcabd", "eth0/12" }, *n[] = { "", "a", "aab", "abd", "x", "0/12", "eth0/123" };
    for (int i = 0; i < 5; i++) for (int k = 0; k < 7; k++) if (str_find(h[i], n[k]) != strstr(h[i], n[k])) printf("FAIL strstr \\"%s\\" \\"%s\\"\\n", h[i], n[k]);`,
  mem_copy: `unsigned char src[8] = { 1, 0, 2, 0, 255, 128, 0, 7 }; size_t ns[] = { 0, 1, 7, 8 };
    for (int k = 0; k < 4; k++) { ${SENT} void *r = mem_copy(buf_a, src, ns[k]); memcpy(buf_b, src, ns[k]);
      if (r != buf_a || memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL memcpy n=%zu\\n", ns[k]); }`,
  mem_move: `for (int so = 0; so < 6; so++) for (int dof = 0; dof < 6; dof++) for (int n = 0; n <= 6; n++) {
      for (int i = 0; i < 16; i++) buf_a[i] = buf_b[i] = (char)(i % 3 == 0 ? 0 : 'a' + i);   /* embedded zeros */
      void *r = mem_move(buf_a + dof, buf_a + so, (size_t)n); memmove(buf_b + dof, buf_b + so, (size_t)n);
      if (r != buf_a + dof || memcmp(buf_a, buf_b, 16)) printf("FAIL memmove src+%d dst+%d n=%d\\n", so, dof, n); }`,
  mem_fill: `int c[] = { 0, 'x', 255, 256 + 'A', -1 }; size_t ns[] = { 0, 1, 5 };
    for (int i = 0; i < 5; i++) for (int k = 0; k < 3; k++) { ${SENT} void *r = mem_fill(buf_a, c[i], ns[k]); memset(buf_b, c[i], ns[k]);
      if (r != buf_a || memcmp(buf_a, buf_b, sizeof buf_a)) printf("FAIL memset c=%d n=%zu\\n", c[i], ns[k]); }`,
  mem_compare: `unsigned char a[6] = { 1, 0, 200, 4, 5, 6 }, b[6] = { 1, 0, 100, 4, 5, 6 }, z[6] = { 1, 0, 200, 4, 5, 9 };
    const void *p[] = { a, b, z }; size_t ns[] = { 0, 2, 3, 6 };
    for (int i = 0; i < 3; i++) for (int k = 0; k < 3; k++) for (int q = 0; q < 4; q++) { int m = mem_compare(p[i], p[k], ns[q]), r = memcmp(p[i], p[k], ns[q]);
      if ((m > 0) != (r > 0) || (m < 0) != (r < 0)) printf("FAIL memcmp sign %d %d n=%zu\\n", i, k, ns[q]); }`,
  str_to_int: `/* reference: strtol clamped to int; text that is not a number gives 0, as atoi would */
    const char *t[] = { "0", "42", "  -42abc", "+7", "-", "+", "abc", "", " \\t\\n12", "2147483647", "2147483648", "-2147483648", "-2147483649", "99999999999", "-0", "007", "12 34", "1e5" };
    for (int i = 0; i < 18; i++) { errno = 0; long v = strtol(t[i], NULL, 10); if (v > INT_MAX) v = INT_MAX; if (v < INT_MIN) v = INT_MIN;
      if (str_to_int(t[i]) != (int)v) printf("FAIL str_to_int \\"%s\\": got %d, strtol gives %ld\\n", t[i], str_to_int(t[i]), v); }`,
  int_to_str: `int v[] = { 0, 7, -7, 10, -407, INT_MAX, INT_MIN, INT_MIN + 1 };
    for (int i = 0; i < 8; i++) { ${SENT} snprintf(buf_b, sizeof buf_b, "%d", v[i]); char *r = int_to_str(v[i], buf_a);
      if (r != buf_a || strcmp(buf_a, buf_b) || buf_a[strlen(buf_b) + 1] != 0x5A) printf("FAIL int_to_str %d\\n", v[i]); }`,
  uint_to_base: `unsigned v[] = { 0, 1, 7, 8, 255, 4096, UINT_MAX }; unsigned base[] = { 8, 10, 16 }; const char *f[] = { "%o", "%u", "%x" };
    for (int i = 0; i < 7; i++) for (int k = 0; k < 3; k++) { snprintf(buf_b, sizeof buf_b, f[k], v[i]);
      if (strcmp(uint_to_base(v[i], base[k], buf_a), buf_b)) printf("FAIL uint_to_base %u base %u\\n", v[i], base[k]); }
    if (strcmp(uint_to_base(5, 2, buf_a), "101") || strcmp(uint_to_base(UINT_MAX, 2, buf_a), "11111111111111111111111111111111")) printf("FAIL uint_to_base base 2\\n");`,
};

function extract(src, name) {
  const m = new RegExp(`^[A-Za-z_][\\w \\t*]*\\b${name}\\([^)]*\\)\\n\\{[\\s\\S]*?\\n\\}\\n`, 'm').exec(src + '\n');
  return m ? m[0] : null;
}
/** Helpers a version calls (my_strlen, reverse_range, …) are taken from the same source. */
function helpers(src, fn) {
  const out = [];
  for (const h of Object.keys(H).concat(['reverse_range'])) if (h !== fn && new RegExp(`\\b${h}\\(`).test(extract(src, fn) ?? '')) { const t = extract(src, h); if (t) out.push(t); }
  return out;
}

/** File-scope variables some examples use to count work (static long scanned = 0;). */
const globals = src => (src.match(/^(?:static )?(?:unsigned )?(?:long|int|size_t) [a-z_]+(?: = [^;]+)?;$/gm) ?? []).join('\n');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'byo-'));
const versions = [];
for (const name of Object.keys(H)) {
  const seen = new Map();
  for (const s of sources) { const f = extract(s.src, name); if (f && !seen.has(f)) seen.set(f, s.id); }
  for (const [code, from] of seen) versions.push({ name, code, from, src: sources.find(s => s.id === from).src });
}

test('the lesson still defines the functions this harness checks', () => {
  const names = new Set(versions.map(v => v.name));
  for (const n of Object.keys(H)) assert.ok(names.has(n), `${n} is no longer in the build-your-own lesson`);
});

test('every hand-written version agrees with glibc on the boundary cases', () => {
  const report = [];
  for (const v of versions) {
    const prog = `#define _GNU_SOURCE
#include <ctype.h>
#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
static char buf_a[64], buf_b[64];
${globals(v.src)}
${helpers(v.src, v.name).join('\n')}
${v.code}
int main(void) {
    ${H[v.name]}
    return 0;
}
`;
    fs.writeFileSync(path.join(dir, 't.c'), prog);
    try { execFileSync('gcc', ['-std=c17', '-O1', '-w', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', 't.c', '-o', 't'], { cwd: dir, stdio: 'pipe' }); }
    catch (e) { report.push(`${v.name} (from ${v.from}) does not compile in the harness: ${String(e.stderr).slice(0, 300)}`); continue; }
    const r = spawnSync('./t', { cwd: dir, encoding: 'utf8', env: { ...process.env, ASAN_OPTIONS: 'detect_leaks=0' } });
    const out = (r.stdout + r.stderr).trim();
    if (out || r.status !== 0) report.push(`${v.name} (from ${v.from}), exit ${r.status}:\n${out.split('\n').slice(0, 8).join('\n')}`);
  }
  assert.ok(versions.length >= 16, `only ${versions.length} versions found`);
  assert.equal(report.length, 0, report.join('\n\n'));
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
