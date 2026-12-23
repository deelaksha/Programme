// Global search: the queries learners actually type, punctuation included.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSearchIndex } = require(`${process.env.LIB}/searchIndex.js`);
const { search, grouped } = require(`${process.env.LIB}/search.js`);
const index = buildSearchIndex();
const top = (q, n = 3) => search(index, q).slice(0, n).map(r => `${r.e.k}: ${r.e.t} ${r.e.h}`);

const EXPECT = {
  printf: /Library function: printf/,
  fgets: /Library function: fgets/,
  size_t: /size_t|%zu/,
  uint8_t: /int8_t/,
  '%zu': /Format specifier: %zu/,
  '%td': /Format specifier: %td/,
  '#include': /include/i,
  '0x8100': /vlan|0x81/i,
  '|': /bitwise|bit/i,
  '<<': /shift|bitwise/i,
  sizeof: /sizeof/,
  endian: /endian|byte order/i,
  scanset: /scanf/,
  'printf()': /Library function: printf/,
  'fgets()': /Library function: fgets/,
  int: /int/,
  'unsigned int': /unsigned/i,
  '%d': /Format specifier: %d/,
  '%lf': /Format specifier: %f/,
  '%Lf': /Format specifier: %Lf/,
  '++': /\+\+|increment/i,
  '--': /--|decrement/i,
  '->': /->|struct|member/i,
  '&&': /logical|&&/i,
  '||': /logical|\|\|/i,
  malloc: /malloc/,
  'double pointer': /pointers to pointers|double pointer/i,
  backtrace: /backtrace/i,
  '-Wall': /-Wall/,
  fopen: /fopen|opening and closing files/i,
  'binary search': /binary search/i,
  'subnet calculator': /subnet/i,
};

test('case-sensitive specifiers rank the exact one first', () => {
  assert.match(top('%lf', 1)[0], /Format specifier: (%f |scanf: %lf)/);
  assert.ok(!/%Lf/.test(top('%lf', 2).join()), 'long double card must not outrank %lf matches');
  assert.match(top('%Lf', 1)[0], /Format specifier: %Lf/);
  assert.match(top('printf()', 1)[0], /Library function: printf /);
});

for (const [q, re] of Object.entries(EXPECT)) test(`search "${q}" finds the right thing near the top`, () => {
  const t = top(q, 3);
  assert.ok(t.length > 0, `no results for ${q}`);
  assert.ok(t.some(x => re.test(x)), `${q}: ${JSON.stringify(t)}`);
});

test('punctuation is not treated as an empty query', () => {
  for (const q of ['|', '<<', '%', '#', '&', '~', '^']) assert.ok(search(index, q).length > 0, q);
  assert.deepEqual(search(index, '   '), []);
});

test('every term must match', () => {
  assert.ok(search(index, 'printf zzqqxx').length === 0);
});

test('results are grouped and every link points somewhere real', () => {
  const g = grouped(search(index, 'printf'));
  assert.ok(g.length > 1);
  for (const e of index) assert.match(e.h, /^\/(learn|ref)\//);
});
