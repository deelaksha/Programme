// The generated coverage reports (review of 2026-12-23): they once called <stdarg.h> "no card" and variadic
// functions "mentioned only", and counted a concept as assessed because its page had an unrelated quiz.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const c17 = fs.readFileSync(path.join(root, 'docs/C17-COVERAGE.md'), 'utf8');
const lib = fs.readFileSync(path.join(root, 'docs/STANDARD-LIBRARY-COVERAGE.md'), 'utf8');
const row = (md, start) => md.split('\n').find(l => l.startsWith(`| ${start}`)) ?? '';
const status = r => r.split('|').map(c => c.trim()).filter(Boolean).at(-1);

test('<stdarg.h> has a header card and its five identifiers are used in course code', () => {
  assert.match(row(lib, '`<stdarg.h>`'), /^\| `<stdarg\.h>` \| yes \|\s*\| 5 \| 0 \| 5 \| 0 \| 0 \|$/);
});

test('variadic functions are assessed by exercises and questions about them', () => {
  const r = row(c17, 'Variadic functions');
  assert.equal(status(r), 'Assessed');
  assert.match(r, /\/learn\/variadic\//);
  assert.match(r, /\d+ related exercises/);
});

test('a concept is not "Assessed" just because its page has exercises on something else', () => {
  // The string-concatenation card's lesson pages have strcat exercises, which are not about "a" "b".
  assert.equal(status(row(c17, 'Adjacent string literal concatenation')), 'Practically demonstrated');
  // Every "Assessed" row names related items, never a bare page-level count.
  for (const r of c17.split('\n').filter(l => l.startsWith('| ') && status(l) === 'Assessed'))
    assert.match(r, /related (exercises|quiz questions)/, r.slice(0, 80));
});
