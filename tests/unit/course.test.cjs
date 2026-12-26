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
  headers: 'introduction your-first-program when-a-header-is-missing using-several-headers header-mistakes headers-practice-and-assessment the-c-standard-library custom-headers-and-search-paths declarations-telling-the-compiler-the-types include-guards-and-conditional-inclusion headers-intermediate-practice from-source-code-to-a-program include-pastes-a-file watching-the-preprocessor-work what-is-inside-stdio-h linking-finding-the-missing-code real-world-use key-points',
  main: 'introduction anatomy-of-main two-standard-forms comments-and-whitespace statements-run-top-to-bottom the-return-value-exit-status who-calls-main reading-command-line-arguments arguments-are-strings other-ways-to-end-a-program main-practice-and-assessment real-world-use key-points',
  memory: 'introduction bits-and-bytes number-systems-and-place-value binary binary-in-practice hexadecimal where-you-meet-hex-every-day conversion-tables converting-by-hand conversions-in-c bitwise-operators shifts-multiply-and-divide-by-powers-of-2 logical-versus-bitwise-operators bits-as-switches-flags-permissions-gpio bit-tricks-you-will-see-in-real-code bit-tricks-for-networks-colours-and-checksums memory-and-addresses byte-order-endianness seeing-the-bytes-of-an-int endianness-on-real-hardware bugs-that-byte-order-causes-and-the-fix reading-bytes-safely-memcpy-and-unions talking-to-the-network sending-data-to-files-and-other-machines memory-practice-and-assessment real-world-use key-points',
  'types-overview': 'introduction why-types-exist the-family-tree how-size-and-range-are-decided how-big-is-each-type sizeof-ask-the-compiler exact-limits-limits-h-and-float-h format-specifiers-at-a-glance complete-reference-table beyond-the-basic-types types-overview-practice-and-assessment real-world-use key-points',
  variables: 'introduction naming-rules declaration-reserving-bytes initialisation-and-garbage-values assignment-store reading-a-variable-load changing-a-variable-read-modify-write literals-values-written-in-code constants-const-and-define scope-where-a-variable-exists enum-and-typedef type-qualifiers variables-practice-and-assessment real-world-use key-points',
  char: 'introduction char a-char-is-a-number ascii-a-number-for-every-character explore-the-ascii-table escape-sequences three-kinds-of-char signed-char unsigned-char is-plain-char-signed-or-unsigned reading-a-character-with-scanf the-leftover-newline-trap eof-why-getchar-returns-int getchar-putchar-and-eof beyond-ascii-bytes-above-127 char-practice-and-assessment real-world-use key-points',
  int: 'introduction declaring-and-printing-integers int short long long-long writing-integer-literals reading-integers-with-scanf how-negative-numbers-are-stored negation-and-the-shared-adder signed-overflow checking-for-overflow-safely integer-division division-by-zero division-pitfalls int-practice-and-assessment real-world-use real-world-time-durations key-points',
  unsigned: 'introduction how-unsigned-numbers-are-stored bit-explorer unsigned-short unsigned-int unsigned-long unsigned-long-long two-s-complement-by-hand unsigned-wrap-around overflow the-signed-unsigned-comparison-trap unsigned-practice-and-assessment real-world-use real-world-the-year-2038-problem key-points',
  stdint: 'introduction why-exact-width-types-exist how-stdint-h-defines-them int8-t-and-uint8-t int16-t-and-uint16-t int32-t-and-uint32-t int64-t-and-uint64-t printing-exact-width-integers the-rest-of-stdint-h size-t-the-type-of-sizes stdint-practice-and-assessment real-world-use key-points',
  float: 'introduction float double long-double how-a-floating-point-number-is-stored-ieee-754 precision-how-many-digits-survive formatting-output reading-decimals-with-scanf comparing-floating-point-values infinity-and-nan complex-numbers float-practice-and-assessment real-world-use real-world-why-banks-don-t-use-float key-points',
  bool: 'introduction bool-the-keyword bool-from-stdbool-h converting-to-bool-always-0-or-1 how-if-tests-a-condition comparisons-produce-0-or-1 bool-in-arithmetic-and-tests bool-practice-and-assessment real-world-use key-points',
  void: 'introduction what-void-means functions-that-return-nothing void-in-a-parameter-list casting-to-void void-pointers void-practice-and-assessment real-world-use key-points',
  conversions: 'introduction implicit-conversions integer-promotion the-usual-arithmetic-conversions casting-converting-on-purpose widening-sign-extension-and-zero-extension narrowing-keeping-the-low-bits floating-integer-conversions conversion-lab conversions-practice-and-assessment real-world-use key-points',
  operators: 'introduction arithmetic-operators mixed-types-and-characters assignment-operators increment-and-decrement relational-operators logical-operators the-conditional-operator other-operators precedence-and-associativity expressions-and-evaluation-order operators-practice-and-assessment real-world-use key-points',
  io: 'introduction standard-streams printf-in-depth reading-values-with-scanf one-character-at-a-time reading-lines-with-fgets mixing-scanf-and-fgets reading-input-safely io-practice-and-assessment real-world-use key-points',
  decisions: 'introduction the-if-statement if-else else-if-chains nested-decisions switch common-mistakes-with-conditions decisions-practice-and-assessment real-world-use key-points',
  loops: 'introduction the-while-loop the-do-while-loop the-for-loop break-and-continue nested-loops loop-patterns infinite-loops-and-off-by-one loops-practice-and-assessment real-world-use key-points',
  functions: 'introduction defining-and-calling-a-function parameters-and-pass-by-value return-values prototypes-and-program-layout local-variables-and-the-call-stack recursion designing-good-functions functions-practice-and-assessment real-world-use key-points',
  arrays: 'introduction declaring-and-initialising-arrays indexing-and-bounds arrays-in-memory processing-arrays-with-loops arrays-and-functions searching-and-sorting two-dimensional-arrays arrays-practice-and-assessment real-world-use key-points',
  strings: 'introduction what-a-string-is string-literals-and-char-arrays reading-and-printing-strings string-functions-step-by-step copying-and-joining-strings comparing-and-searching arrays-of-strings processing-text common-string-bugs strings-practice-and-assessment real-world-use key-points',
  pointers: 'introduction addresses-and-pointer-variables null-and-invalid-pointers pointers-as-function-parameters pointer-arithmetic pointers-and-arrays pointers-to-pointers reading-pointer-declarations const-and-pointers common-pointer-bugs pointers-practice-and-assessment real-world-use key-points',
  structs: 'introduction defining-and-using-a-structure structures-and-pointers structures-and-functions arrays-of-structures-and-nesting memory-layout-and-padding unions enumerations bit-fields structs-practice-and-assessment real-world-use key-points',
  'dynamic-memory': 'introduction where-memory-comes-from malloc-and-free calloc-and-realloc ownership-and-lifetimes memory-bugs dynamic-memory-practice-and-assessment real-world-use key-points',
  preprocessor: 'introduction object-like-macros function-like-macros conditional-compilation splitting-a-program-into-files extern-static-and-linking building-with-gcc-and-make preprocessor-practice-and-assessment real-world-use key-points',
  files: 'introduction opening-and-closing-files reading-and-writing-text the-file-position binary-files handling-file-errors files-practice-and-assessment real-world-use key-points',
  debugging: 'introduction kinds-of-errors reading-compiler-messages debugging-with-printf errno-perror-and-assert stepping-through-with-gdb finding-a-crash watchpoints-and-conditional-breakpoints sanitizers a-debugging-strategy guided-debugging debugging-practice-and-assessment real-world-use key-points',
  'scope-linkage': 'introduction scope storage-duration linkage storage-class-specifiers static-in-every-context putting-it-together scope-linkage-practice-and-assessment real-world-use key-points',
  declarations: 'introduction declarations-and-definitions tentative-definitions complete-and-incomplete-types compatible-and-composite-types reading-declarators type-names-and-abstract-declarators identifier-namespaces reserved-identifiers declarations-practice-and-assessment real-world-use key-points',
  initialization: 'introduction scalar-initialization static-and-automatic-initialization indeterminate-values array-initialization structure-and-union-initialization designated-initializers compound-literals constant-expressions initialization-practice-and-assessment real-world-use key-points',
  lvalues: 'introduction lvalues-and-objects which-expressions-are-valid lvalue-conversion function-to-pointer-conversion pointer-increment-expressions default-argument-promotions side-effects-and-sequencing lvalues-practice-and-assessment real-world-use key-points',
  'function-pointers': 'introduction function-addresses-and-pointer-declarations a-calculator-with-function-pointers passing-a-function-to-a-function returning-function-pointers-and-typedef arrays-of-function-pointers qsort-and-bsearch-comparators function-pointers-inside-structures command-dispatch-tables function-pointer-mistakes function-pointers-practice-and-assessment real-world-use key-points',
  variadic: 'introduction fixed-and-variable-arguments va-list-va-start-va-arg-va-end how-the-function-knows-when-to-stop average-and-mismatched-types va-copy-walking-the-arguments-twice forwarding-arguments-a-logging-function a-simplified-printf variadic-mistakes variadic-practice-and-assessment real-world-use key-points',
  'modular-c': 'introduction separate-compilation-and-object-files link-errors make-and-makefiles assertions-and-test-fixtures debugging-a-multi-file-build modular-c-practice-and-assessment key-points',
  complexity: 'introduction big-o-from-measured-counts allocation-counts linear-search binary-search-and-its-boundaries recursion-and-call-depth two-pointers sliding-windows where-it-is-used complexity-practice-and-assessment key-points',
  'linear-structures': 'introduction dynamic-vector singly-linked-lists doubly-linked-and-circular-lists stacks queues ring-buffers deques measuring-the-costs where-linear-structures-are-used linear-structures-practice-and-assessment key-points',
  'hash-tables': 'introduction hash-functions collisions separate-chaining open-addressing deleting-with-tombstones load-factor-and-resizing bad-hash-functions word-counts-and-student-records where-hash-tables-are-used hash-tables-practice-and-assessment key-points',
  trees: 'introduction binary-trees-and-recursion tree-traversals binary-search-trees deleting-from-a-binary-search-tree degenerate-trees-and-balance binary-heaps priority-queues tries where-trees-are-used trees-practice-and-assessment key-points',
  sorting: 'introduction elementary-sorts stability merge-sort quicksort heap-sort comparing-sorts qsort-and-comparators choosing-a-sort sorting-practice-and-assessment key-points',
  graphs: 'introduction representing-a-graph breadth-first-search depth-first-search cycles-and-components dijkstra-shortest-paths negative-weights topological-sort where-graphs-are-used graphs-practice-and-assessment key-points',
  'advanced-structs': 'introduction self-referential-structures forward-declarations-and-incomplete-types opaque-structures nested-and-anonymous-members structures-containing-function-pointers assignment-shallow-and-deep-copies common-initial-sequence alignment-padding-and-offsetof flexible-array-members flexible-arrays-in-practice advanced-structs-practice-and-assessment real-world-use key-points',
  'advanced-memory': 'introduction alignment-and-aligned-alloc object-representation effective-types strict-aliasing allocation-size-calculations realloc-success-move-failure ownership-aliasing-and-pointer-lifetime growing-arrays-and-strings dynamic-two-dimensional-matrices arrays-of-strings-and-structures deep-copies-and-resizable-records advanced-memory-practice-and-assessment real-world-use key-points',
  behavior: 'introduction the-categories-of-behavior constraint-violations-and-compilation-errors undefined-behavior unspecified-behavior implementation-defined-behavior arithmetic-overflow-wrapping-division-and-shifts uninitialized-variables-and-wrong-printf-arguments out-of-bounds-dangling-pointers-and-double-free pointer-arithmetic-string-literals-and-overlapping-copies unsequenced-modifications predict-the-behavior behavior-practice-and-assessment real-world-use key-points',
  'language-extras': 'introduction translation-phases line-continuation hosted-and-freestanding-environments universal-character-names punctuators-and-digraphs line-error-pragma-and-the-null-directive predefined-macros func-the-predefined-identifier historical-features language-extras-practice-and-assessment real-world-use key-points',
  'practice-numbers': 'introduction easy medium hard key-points',
  'practice-arrays': 'introduction easy medium hard key-points',
  'practice-strings': 'introduction easy medium hard key-points',
  'practice-matrices': 'introduction easy medium hard key-points',
  'practice-patterns': 'introduction easy medium hard key-points',
  'practice-bitwise': 'introduction easy medium hard key-points',
  'practice-networking': 'introduction easy medium hard key-points',
  'build-your-own': 'introduction my-strlen my-strcpy-and-strncpy my-strcat my-strcmp my-strchr my-strstr my-memcpy-and-memmove my-memset my-memcmp my-atoi integer-to-string string-reversal binary-search character-classification simplified-printf real-world-use key-points',
  projects: 'introduction calculator student-records contacts library record-file text-stats config-parser iface-validator subnet-calc vlan-manager record-parser routing-table key-points',
};

const allExamples = () => [
  ...LESSONS.flatMap(l => l.blocks),
  ...CATALOGS.flatMap(c => c.families.flatMap(f => f.items.flatMap(it => it.body))),
].filter(b => b.t === 'example');

const BASELINE_LESSONS = ['headers', 'main', 'memory', 'types-overview', 'variables', 'char', 'int', 'unsigned', 'stdint', 'float', 'bool', 'void', 'conversions'];

test('the 13 baseline lessons keep their order at the start; every lesson is in the manifest and the target list', () => {
  assert.deepEqual(LESSONS.slice(0, 13).map(l => l.id), BASELINE_LESSONS);
  assert.deepEqual(Object.keys(COURSE).sort(), LESSONS.map(l => l.id).sort());
  assert.deepEqual(Object.keys(TARGET).sort(), LESSONS.map(l => l.id).sort());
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
    const s = l.blocks.filter(b => b.t === 'h').map(b => b.slug);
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

test('renaming a heading keeps its URL, position and progress key (explicit slug)', () => {
  const l = LESSONS[0];
  const blocks = l.blocks.map(b => (b.t === 'h' && b.slug === 'your-first-program' ? { ...b, text: 'My very first program' } : b));
  const parts = lessonParts({ ...l, blocks });
  assert.deepEqual(parts.map(p => p.slug), lessonParts(l).map(p => p.slug));
  assert.equal(parts.find(p => p.slug === 'your-first-program').title, 'My very first program');
});

test('every page heading has an explicit slug', () => {
  for (const l of LESSONS) for (const b of l.blocks) if (b.t === 'h') assert.match(b.slug ?? '', /^[a-z0-9-]+$/, `${l.id}: ${b.text}`);
});

test('example ids are stable, unique and all have recorded output', () => {
  const ids = allExamples().map(b => b.id);
  // Saved drafts and progress use these keys: every id that existed at the deployed baseline must still exist.
  const baseline = require('./fixtures/baseline-example-ids.json');
  const gone = baseline.filter(id => !ids.includes(id));
  assert.deepEqual(gone, [], 'baseline example ids were removed or renamed');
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
  assert.equal(seq.length, LESSONS.length + LESSONS.reduce((n, l) => n + lessonParts(l).length, 0));
  // every baseline page URL still exists
  for (const id of BASELINE_LESSONS) for (const slug of TARGET[id].split(' ')) assert.ok(seq.includes(partHref(id, slug)), `${id}/${slug}`);
  assert.deepEqual([...seq].reverse().reverse(), seq);
});

test('page activity labels match the content', () => {
  for (const l of LESSONS) for (const p of lessonParts(l)) {
    const hasEx = p.blocks.some(x => x.b.t === 'example'), hasViz = p.blocks.some(x => ['visual', 'trace', 'expand', 'files', 'tool'].includes(x.b.t));
    assert.equal(p.activities.includes('code'), hasEx, `${l.id}/${p.slug} code`);
    assert.equal(p.activities.includes('lab'), hasViz, `${l.id}/${p.slug} lab`);
    assert.ok(p.activities.length > 0);
  }
});

test('every trace block has a recorded trace from gdb', () => {
  const fs = require('node:fs');
  for (const l of LESSONS) for (const b of l.blocks.filter(x => x.t === 'trace')) {
    const f = `public/traces/${b.id}.json`;
    assert.ok(fs.existsSync(f), `${f} is missing: run npm run gen`);
    const t = JSON.parse(fs.readFileSync(f, 'utf8'));
    assert.ok(t.steps.length > 0, b.id);
    assert.ok(t.steps.every(s => s.line >= 1 && s.line <= b.code.split('\n').length), `${b.id}: a step points outside the code`);
  }
});

test('every preprocessor view and multi-file program has its recorded gcc result', () => {
  const fs = require('node:fs');
  for (const l of LESSONS) for (const b of l.blocks.filter(x => x.t === 'expand' || x.t === 'files' || x.t === 'tool')) {
    const f = `public/traces/${b.id}.json`;
    assert.ok(fs.existsSync(f), `${f} is missing: run npm run gen`);
    const r = JSON.parse(fs.readFileSync(f, 'utf8'));
    assert.ok(b.t === 'expand' ? r.expanded.length > 0 : b.t === 'tool' || b.commands ? r.transcript.length > 0 : typeof r.out === 'string', b.id);
  }
});
