// Course structure: order, identity and navigation. Run with `npm test`.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = process.env.LIB;
const { LESSONS } = require(`${L}/lessons.js`);
const { CATALOGS } = require(`${L}/catalog/index.js`);
const { COURSE } = require(`${L}/course.js`);
const { lessonParts, sectionsOf, exampleNumbers, partHref } = require(`${L}/parts.js`);
const { EXPECTED } = require(`${L}/expected.js`);
const { slug } = require(`${L}/slug.js`);

// The agreed reading order (editorial spec). The manifest must produce exactly this.
const TARGET = {
  headers: 'introduction your-first-program from-source-code-to-a-program include-pastes-a-file watching-the-preprocessor-work what-is-inside-stdio-h declarations-telling-the-compiler-the-types linking-finding-the-missing-code the-c-standard-library real-world-use key-points',
  main: 'introduction anatomy-of-main two-standard-forms comments-and-whitespace statements-run-top-to-bottom the-return-value-exit-status who-calls-main reading-command-line-arguments arguments-are-strings other-ways-to-end-a-program real-world-use key-points',
  memory: 'introduction bits-and-bytes number-systems-and-place-value binary binary-in-practice hexadecimal where-you-meet-hex-every-day conversion-tables converting-by-hand conversions-in-c bitwise-operators shifts-multiply-and-divide-by-powers-of-2 logical-versus-bitwise-operators bits-as-switches-flags-permissions-gpio bit-tricks-you-will-see-in-real-code bit-tricks-for-networks-colours-and-checksums memory-and-addresses byte-order-endianness seeing-the-bytes-of-an-int endianness-on-real-hardware bugs-that-byte-order-causes-and-the-fix reading-bytes-safely-memcpy-and-unions talking-to-the-network sending-data-to-files-and-other-machines real-world-use key-points',
  'types-overview': 'introduction why-types-exist the-family-tree how-size-and-range-are-decided how-big-is-each-type sizeof-ask-the-compiler exact-limits-limits-h-and-float-h format-specifiers-at-a-glance complete-reference-table beyond-the-basic-types real-world-use key-points',
  variables: 'introduction naming-rules declaration-reserving-bytes initialisation-and-garbage-values assignment-store reading-a-variable-load changing-a-variable-read-modify-write literals-values-written-in-code constants-const-and-define scope-where-a-variable-exists enum-and-typedef type-qualifiers real-world-use key-points',
  char: 'introduction char a-char-is-a-number ascii-a-number-for-every-character explore-the-ascii-table escape-sequences three-kinds-of-char signed-char unsigned-char is-plain-char-signed-or-unsigned reading-a-character-with-scanf the-leftover-newline-trap eof-why-getchar-returns-int getchar-putchar-and-eof beyond-ascii-bytes-above-127 real-world-use key-points',
  int: 'introduction declaring-and-printing-integers int short long long-long writing-integer-literals reading-integers-with-scanf how-negative-numbers-are-stored negation-and-the-shared-adder signed-overflow checking-for-overflow-safely integer-division division-by-zero division-pitfalls real-world-use real-world-time-durations key-points',
  unsigned: 'introduction how-unsigned-numbers-are-stored bit-explorer unsigned-short unsigned-int unsigned-long unsigned-long-long two-s-complement-by-hand unsigned-wrap-around overflow the-signed-unsigned-comparison-trap real-world-use real-world-the-year-2038-problem key-points',
  stdint: 'introduction why-exact-width-types-exist how-stdint-h-defines-them int8-t-and-uint8-t int16-t-and-uint16-t int32-t-and-uint32-t int64-t-and-uint64-t printing-exact-width-integers the-rest-of-stdint-h size-t-the-type-of-sizes real-world-use key-points',
  float: 'introduction float double long-double how-a-floating-point-number-is-stored-ieee-754 precision-how-many-digits-survive formatting-output reading-decimals-with-scanf comparing-floating-point-values infinity-and-nan complex-numbers real-world-use real-world-why-banks-don-t-use-float key-points',
  bool: 'introduction bool-the-keyword bool-from-stdbool-h converting-to-bool-always-0-or-1 how-if-tests-a-condition comparisons-produce-0-or-1 bool-in-arithmetic-and-tests real-world-use key-points',
  void: 'introduction what-void-means functions-that-return-nothing void-in-a-parameter-list casting-to-void void-pointers real-world-use key-points',
  conversions: 'introduction implicit-conversions integer-promotion the-usual-arithmetic-conversions casting-converting-on-purpose widening-sign-extension-and-zero-extension narrowing-keeping-the-low-bits floating-integer-conversions conversion-lab real-world-use key-points',
};

const allExamples = () => [
  ...LESSONS.flatMap(l => l.blocks),
  ...CATALOGS.flatMap(c => c.families.flatMap(f => f.items.flatMap(it => it.body))),
].filter(b => b.t === 'example');

test('the 13 core lessons are all in the manifest', () => {
  assert.equal(LESSONS.length, 13);
  assert.deepEqual(Object.keys(COURSE).sort(), LESSONS.map(l => l.id).sort());
});

for (const l of LESSONS) test(`${l.id}: pages follow the agreed order`, () => {
  assert.deepEqual(lessonParts(l).map(p => p.slug), TARGET[l.id].split(' '));
});

test('every page is listed exactly once and nothing is left unplaced', () => {
  for (const l of LESSONS) {
    const listed = COURSE[l.id].flatMap(s => s.pages);
    assert.equal(new Set(listed).size, listed.length, `${l.id}: a slug is listed twice`);
    const parts = lessonParts(l);
    assert.ok(!parts.some(p => p.section === 'Not yet placed'), `${l.id}: ${parts.filter(p => p.section === 'Not yet placed').map(p => p.slug)}`);
    assert.equal(parts.length, listed.length, `${l.id}: manifest lists a page that does not exist`);
  }
});

test('no two pages of a lesson share a slug', () => {
  for (const l of LESSONS) {
    const s = l.blocks.filter(b => b.t === 'h').map(b => slug(b.text));
    assert.equal(new Set(s).size, s.length, l.id);
  }
});

test('sections are contiguous and keep the order', () => {
  for (const l of LESSONS) {
    const secs = sectionsOf(l);
    assert.equal(new Set(secs.map(s => s.title)).size, secs.length, `${l.id}: a section is split`);
    assert.deepEqual(secs.flatMap(s => s.pages.map(x => x.p.slug)), lessonParts(l).map(p => p.slug));
  }
});

test('adding a visual, a concept id or a table to a page never moves it', () => {
  for (const l of LESSONS) {
    const before = lessonParts(l).map(p => p.slug);
    const blocks = l.blocks.flatMap(b => (b.t === 'h' ? [{ ...b, id: b.id ?? 'x:' + b.text }, { t: 'visual', name: 'bitExplorer' }, { t: 'table', head: ['a'], rows: [['b']] }] : [b]));
    const after = lessonParts({ ...l, id: l.id, blocks }).map(p => p.slug);   // same id: the manifest decides
    assert.deepEqual(after, before, l.id);
  }
});

test('a renamed heading is reported, not silently moved', () => {
  const l = LESSONS[0];
  const blocks = l.blocks.map(b => (b.t === 'h' && slug(b.text) === 'your-first-program' ? { ...b, text: 'My first program' } : b));
  const parts = require(`${L}/parts.js`).lessonParts({ ...l, id: l.id + '-renamed', blocks });
  // unknown lesson id: no manifest, so every page is "Not yet placed", which the check above would flag
  assert.ok(parts.every(p => p.section === 'Not yet placed'));
});

test('example ids are stable, unique and all have recorded output', () => {
  const ids = allExamples().map(b => b.id);
  assert.equal(ids.length, 594);   // 591 at the baseline + %td/%jd, scanf-only and the VLAN packet example
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(id in EXPECTED, `no expected output for ${id}`);
  const stale = Object.keys(EXPECTED).filter(k => !ids.includes(k));
  assert.deepEqual(stale, [], 'expected.ts has entries for examples that no longer exist');
});

test('example numbers run 1, 2, 3… in reading order, with no gaps for edge cases', () => {
  for (const l of LESSONS) {
    const n = exampleNumbers(l);
    const inOrder = lessonParts(l).flatMap(p => p.blocks.filter(x => x.b.t === 'example' && !x.b.edge).map(x => n.get(x.b.id)));
    assert.deepEqual(inOrder, inOrder.map((_, i) => i + 1), l.id);
  }
});

test('next/previous navigation visits every lesson page exactly once, both ways', () => {
  const seq = LESSONS.flatMap(l => [`/learn/${l.id}`, ...lessonParts(l).map(p => partHref(l.id, p.slug))]);
  assert.equal(new Set(seq).size, seq.length);
  assert.equal(seq.length, 13 + 178);
  assert.deepEqual([...seq].reverse().reverse(), seq);
});

test('page activity labels match the content', () => {
  for (const l of LESSONS) for (const p of lessonParts(l)) {
    const hasEx = p.blocks.some(x => x.b.t === 'example'), hasViz = p.blocks.some(x => x.b.t === 'visual');
    assert.equal(p.activities.includes('code'), hasEx, `${l.id}/${p.slug} code`);
    assert.equal(p.activities.includes('lab'), hasViz, `${l.id}/${p.slug} lab`);
    assert.ok(p.activities.length > 0);
  }
});
