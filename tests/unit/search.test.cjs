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
  for (const e of index) assert.match(e.h, /^\/(learn|ref|practice)\//);
});

test('every exercise title finds that exercise among the first results', () => {
  const { LESSONS } = require(`${process.env.LIB}/lessons.js`);
  const missing = [];
  for (const l of LESSONS) for (const b of l.blocks) if (b.t === 'exercise') {
    const hit = search(index, b.title).slice(0, 5).find(r => r.e.k === 'Exercise' && r.e.h === `/practice/${l.id}/${b.id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
    if (!hit) missing.push(`${b.id} "${b.title}"`);
  }
  assert.deepEqual(missing, []);
});

test('projects, quizzes, labs and every data-type card are searchable', () => {
  assert.match(top('Build the VLAN manager', 5).join('\n'), /Exercise: Build the VLAN manager/);
  assert.match(top('VLAN configuration manager', 5).join('\n'), /Project: VLAN configuration manager/);
  assert.match(top('Pointers: end-of-module assessment', 5).join('\n'), /Quiz: /);
  assert.match(top('Bitwise operator lab', 5).join('\n'), /Lab: Bitwise operator lab/);
  for (const t of ['void', 'size_t', 'double _Complex']) assert.ok(search(index, t).slice(0, 5).some(r => r.e.k === 'Data type' && r.e.t === t), `${t} type card`);
  for (const q of ['Validate IPv4 addresses', 'Leading-zero rules for an octet', 'Read the TPID from two bytes', 'VLAN ID from the TCI', 'Parse an Ethernet header'])
    assert.match(top(q, 3).join('\n'), new RegExp(`Exercise: ${q}`), q);
  assert.match(top('1 | 2', 5).join('\n'), /bitwise|\|/i);
});

test('every library function the course names has a reference card', () => {
  const want = 'strcat strncat strstr strtok strspn strrchr strncmp strpbrk calloc realloc memset memcmp memchr fopen fclose fread fwrite fseek ftell rewind feof ferror clearerr remove rename tmpfile fgetc fputc fputs ungetc perror strerror abort strtoul strtoll strtoull strtof'.split(' ');
  const missing = want.filter(f => !search(index, f).slice(0, 3).some(r => r.e.k === 'Library function' && r.e.n.split(' ').includes(f)));
  assert.deepEqual(missing, []);
});

// The exact queries from the production review, with where the first result must lead.
test('review queries: the first result is the intended destination', () => {
  const { buildSearchIndex } = require(`${process.env.LIB}/searchIndex.js`);
  const { search: find } = require(`${process.env.LIB}/search.js`);
  const idx = buildSearchIndex();
  const first = q => find(idx, q, 1)[0]?.e.h ?? '';
  const want = {
    'printf': '/ref/functions/printf', 'printf()': '/ref/functions/printf', 'scanf': '/ref/functions/scanf', 'fgets': '/ref/functions/fgets',
    'uint8_t': '/learn/stdint/int8-t-and-uint8-t', 'uint16_t': '/learn/stdint/int16-t-and-uint16-t', 'size_t': '/learn/stdint/size-t-the-type-of-sizes',
    '%zu': '/ref/format-specifiers/zu', '%Lf': '/ref/format-specifiers/lf-long-double', '<<': '/ref/operators/shift', '>>': '/ref/operators/shift',
    '&&': '/ref/operators/logical', '||': '/ref/operators/logical', '->': '/ref/operators/member', 'sizeof': '/ref/keywords/sizeof',
    'malloc': '/ref/functions/malloc-free', 'realloc': '/ref/functions/realloc',
    'signed overflow': '/learn/int/signed-overflow', 'leading zero': '/practice/practice-networking/pnet-leading-zero',
  };
  for (const [q, h] of Object.entries(want)) assert.equal(first(q), h, q);
  assert.match(first('VLAN manager'), /^\/(learn\/projects\/vlan-manager|practice\/projects\/project-vlan-manager)/);
  assert.match(first('pointer to array'), /#a-pointer-to-an-array/);
  assert.match(first('array of pointers'), /#an-array-of-pointers/);
  assert.match(first("two's complement"), /two-s-complement/);
  assert.match(find(idx, 'IPv4 validation', 1)[0].e.t, /Validate IPv4/);
  assert.ok(['/ref/format-specifiers/scanf-only', '/ref/format-specifiers/f'].includes(first('%lf')), '%lf');
});
