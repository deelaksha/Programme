/**
 * The course manifest: the one place that decides the order of pages inside every lesson and how they are grouped.
 * Pages are named by slug (the URL segment). Sections are contiguous: grouping never changes the order.
 * Every page of a lesson must be listed exactly once; `npm run check` fails otherwise, so renaming a heading,
 * adding a visual or a concept link can never silently move a page.
 */
export type CourseSection = {
  title: string;
  pages: string[];
  /** Optional material: applications that build on later lessons. Shown with an "Advanced" label. */
  advanced?: boolean;
  /** Shown under the section title on the lesson page. */
  note?: string;
};

const WRAP = (...pages: string[]): CourseSection => ({ title: 'Wrap up', pages: [...pages, 'key-points'] });

export const COURSE: Record<string, CourseSection[]> = {
  headers: [
    { title: 'Start here', pages: ['introduction', 'your-first-program'] },
    { title: 'From source code to a program', pages: ['from-source-code-to-a-program', 'include-pastes-a-file', 'watching-the-preprocessor-work', 'what-is-inside-stdio-h'] },
    { title: 'Declarations and linking', pages: ['declarations-telling-the-compiler-the-types', 'linking-finding-the-missing-code', 'the-c-standard-library'] },
    WRAP('real-world-use'),
  ],
  main: [
    { title: 'Start here', pages: ['introduction', 'anatomy-of-main', 'two-standard-forms', 'comments-and-whitespace'] },
    { title: 'Running and returning', pages: ['statements-run-top-to-bottom', 'the-return-value-exit-status', 'who-calls-main'] },
    { title: 'Command-line arguments', pages: ['reading-command-line-arguments', 'arguments-are-strings'] },
    { title: 'Ending a program', pages: ['other-ways-to-end-a-program'] },
    WRAP('real-world-use'),
  ],
  memory: [
    { title: 'Start here', pages: ['introduction', 'bits-and-bytes'] },
    { title: 'Number systems', pages: ['number-systems-and-place-value', 'binary', 'binary-in-practice', 'hexadecimal', 'where-you-meet-hex-every-day', 'conversion-tables', 'converting-by-hand', 'conversions-in-c'] },
    { title: 'Bit operations', pages: ['bitwise-operators', 'shifts-multiply-and-divide-by-powers-of-2', 'logical-versus-bitwise-operators', 'bits-as-switches-flags-permissions-gpio', 'bit-tricks-you-will-see-in-real-code'] },
    { title: 'Applied lab: networks, colours and checksums', advanced: true, pages: ['bit-tricks-for-networks-colours-and-checksums'],
      note: 'Optional. Uses `uint8_t` and `uint32_t` from the Exact-width types lesson; skip it now and come back after that lesson if you prefer.' },
    { title: 'Memory and byte order', pages: ['memory-and-addresses', 'byte-order-endianness', 'seeing-the-bytes-of-an-int', 'endianness-on-real-hardware', 'bugs-that-byte-order-causes-and-the-fix', 'reading-bytes-safely-memcpy-and-unions'] },
    { title: 'Applied labs: networks and files', advanced: true, pages: ['talking-to-the-network', 'sending-data-to-files-and-other-machines'],
      note: 'Optional. Real protocols and file formats; they use exact-width types, which the Exact-width types lesson explains in full.' },
    WRAP('real-world-use'),
  ],
  'types-overview': [
    { title: 'Start here', pages: ['introduction', 'why-types-exist', 'the-family-tree'] },
    { title: 'Size and range', pages: ['how-size-and-range-are-decided', 'how-big-is-each-type', 'sizeof-ask-the-compiler', 'exact-limits-limits-h-and-float-h'] },
    { title: 'Quick reference', pages: ['format-specifiers-at-a-glance', 'complete-reference-table', 'beyond-the-basic-types'] },
    WRAP('real-world-use'),
  ],
  variables: [
    { title: 'Start here', pages: ['introduction', 'naming-rules'] },
    { title: 'Storing and reading values', pages: ['declaration-reserving-bytes', 'initialisation-and-garbage-values', 'assignment-store', 'reading-a-variable-load', 'changing-a-variable-read-modify-write'] },
    { title: 'Values that do not change', pages: ['literals-values-written-in-code', 'constants-const-and-define'] },
    { title: 'Scope and naming types', pages: ['scope-where-a-variable-exists', 'enum-and-typedef', 'type-qualifiers'] },
    WRAP('real-world-use'),
  ],
  char: [
    { title: 'Start here', pages: ['introduction', 'char', 'a-char-is-a-number'] },
    { title: 'Character codes', pages: ['ascii-a-number-for-every-character', 'explore-the-ascii-table', 'escape-sequences'] },
    { title: 'Signed and unsigned char', pages: ['three-kinds-of-char', 'signed-char', 'unsigned-char', 'is-plain-char-signed-or-unsigned'] },
    { title: 'Reading characters', pages: ['reading-a-character-with-scanf', 'the-leftover-newline-trap', 'eof-why-getchar-returns-int', 'getchar-putchar-and-eof'] },
    { title: 'Beyond ASCII', pages: ['beyond-ascii-bytes-above-127'] },
    WRAP('real-world-use'),
  ],
  int: [
    { title: 'Start here', pages: ['introduction', 'declaring-and-printing-integers'] },
    { title: 'The integer types', pages: ['int', 'short', 'long', 'long-long', 'writing-integer-literals', 'reading-integers-with-scanf'] },
    { title: 'Negative numbers and overflow', pages: ['how-negative-numbers-are-stored', 'negation-and-the-shared-adder', 'signed-overflow', 'checking-for-overflow-safely'] },
    { title: 'Division', pages: ['integer-division', 'division-by-zero', 'division-pitfalls'] },
    { title: 'Applications', pages: ['real-world-use', 'real-world-time-durations'] },
    WRAP(),
  ],
  unsigned: [
    { title: 'Start here', pages: ['introduction', 'how-unsigned-numbers-are-stored', 'bit-explorer'] },
    { title: 'The unsigned types', pages: ['unsigned-short', 'unsigned-int', 'unsigned-long', 'unsigned-long-long'] },
    { title: 'Wrap-around and its traps', pages: ['two-s-complement-by-hand', 'unsigned-wrap-around', 'overflow', 'the-signed-unsigned-comparison-trap'] },
    { title: 'Applications', pages: ['real-world-use', 'real-world-the-year-2038-problem'] },
    WRAP(),
  ],
  stdint: [
    { title: 'Start here', pages: ['introduction', 'why-exact-width-types-exist'] },
    { title: 'The exact-width types', pages: ['how-stdint-h-defines-them', 'int8-t-and-uint8-t', 'int16-t-and-uint16-t', 'int32-t-and-uint32-t', 'int64-t-and-uint64-t'] },
    { title: 'Using them', pages: ['printing-exact-width-integers', 'the-rest-of-stdint-h', 'size-t-the-type-of-sizes'] },
    WRAP('real-world-use'),
  ],
  float: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'The floating types', pages: ['float', 'double', 'long-double'] },
    { title: 'Inside a floating-point number', pages: ['how-a-floating-point-number-is-stored-ieee-754', 'precision-how-many-digits-survive'] },
    { title: 'Input and output', pages: ['formatting-output', 'reading-decimals-with-scanf'] },
    { title: 'Pitfalls and extras', pages: ['comparing-floating-point-values', 'infinity-and-nan', 'complex-numbers'] },
    { title: 'Applications', pages: ['real-world-use', 'real-world-why-banks-don-t-use-float'] },
    WRAP(),
  ],
  bool: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'The boolean types', pages: ['bool-the-keyword', 'bool-from-stdbool-h', 'converting-to-bool-always-0-or-1'] },
    { title: 'Truth in conditions', pages: ['how-if-tests-a-condition', 'comparisons-produce-0-or-1', 'bool-in-arithmetic-and-tests'] },
    WRAP('real-world-use'),
  ],
  void: [
    { title: 'Start here', pages: ['introduction', 'what-void-means'] },
    { title: 'Uses of void', pages: ['functions-that-return-nothing', 'void-in-a-parameter-list', 'casting-to-void', 'void-pointers'] },
    WRAP('real-world-use'),
  ],
  conversions: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Automatic conversions', pages: ['implicit-conversions', 'integer-promotion', 'the-usual-arithmetic-conversions'] },
    { title: 'Conversions you ask for', pages: ['casting-converting-on-purpose', 'widening-sign-extension-and-zero-extension', 'narrowing-keeping-the-low-bits', 'floating-integer-conversions'] },
    { title: 'Lab', pages: ['conversion-lab'] },
    WRAP('real-world-use'),
  ],
  operators: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Arithmetic', pages: ['arithmetic-operators', 'mixed-types-and-characters'] },
    { title: 'Changing variables', pages: ['assignment-operators', 'increment-and-decrement'] },
    { title: 'Comparing and deciding', pages: ['relational-operators', 'logical-operators', 'the-conditional-operator'] },
    { title: 'More operators', pages: ['other-operators'] },
    { title: 'How expressions are evaluated', pages: ['precedence-and-associativity', 'expressions-and-evaluation-order'] },
    { title: 'Practice', pages: ['operators-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  io: [
    { title: 'Start here', pages: ['introduction', 'standard-streams'] },
    { title: 'Output', pages: ['printf-in-depth'] },
    { title: 'Input', pages: ['reading-values-with-scanf', 'one-character-at-a-time', 'reading-lines-with-fgets'] },
    { title: 'Getting input right', pages: ['mixing-scanf-and-fgets', 'reading-input-safely'] },
    { title: 'Practice', pages: ['io-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  decisions: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'if and else', pages: ['the-if-statement', 'if-else', 'else-if-chains', 'nested-decisions'] },
    { title: 'switch', pages: ['switch'] },
    { title: 'Getting it right', pages: ['common-mistakes-with-conditions'] },
    { title: 'Practice', pages: ['decisions-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  loops: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'The three loops', pages: ['the-while-loop', 'the-do-while-loop', 'the-for-loop'] },
    { title: 'Controlling loops', pages: ['break-and-continue', 'nested-loops'] },
    { title: 'Writing loops well', pages: ['loop-patterns', 'infinite-loops-and-off-by-one'] },
    { title: 'Practice', pages: ['loops-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  functions: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Writing functions', pages: ['defining-and-calling-a-function', 'parameters-and-pass-by-value', 'return-values', 'prototypes-and-program-layout'] },
    { title: 'How calls work', pages: ['local-variables-and-the-call-stack', 'recursion'] },
    { title: 'Good practice', pages: ['designing-good-functions'] },
    { title: 'Practice', pages: ['functions-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  arrays: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Array basics', pages: ['declaring-and-initialising-arrays', 'indexing-and-bounds', 'arrays-in-memory'] },
    { title: 'Working with arrays', pages: ['processing-arrays-with-loops', 'arrays-and-functions', 'searching-and-sorting'] },
    { title: 'More dimensions', pages: ['two-dimensional-arrays'] },
    { title: 'Practice', pages: ['arrays-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  strings: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'What strings are', pages: ['what-a-string-is', 'string-literals-and-char-arrays', 'reading-and-printing-strings'] },
    { title: 'Working with strings', pages: ['string-functions-step-by-step', 'copying-and-joining-strings', 'comparing-and-searching', 'arrays-of-strings', 'processing-text'] },
    { title: 'Getting it right', pages: ['common-string-bugs'] },
    { title: 'Practice', pages: ['strings-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  pointers: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Pointer basics', pages: ['addresses-and-pointer-variables', 'null-and-invalid-pointers', 'pointers-as-function-parameters'] },
    { title: 'Pointers and arrays', pages: ['pointer-arithmetic', 'pointers-and-arrays'] },
    { title: 'More pointer types', pages: ['const-and-pointers', 'pointers-to-pointers'] },
    { title: 'Getting it right', pages: ['common-pointer-bugs'] },
    { title: 'Practice', pages: ['pointers-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  structs: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Structures', pages: ['defining-and-using-a-structure', 'structures-and-pointers', 'structures-and-functions', 'arrays-of-structures-and-nesting'] },
    { title: 'Inside the memory', pages: ['memory-layout-and-padding'] },
    { title: 'Unions, enums and bit-fields', pages: ['unions', 'enumerations', 'bit-fields'] },
    { title: 'Practice', pages: ['structs-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  'dynamic-memory': [
    { title: 'Start here', pages: ['introduction', 'where-memory-comes-from'] },
    { title: 'Allocating', pages: ['malloc-and-free', 'calloc-and-realloc'] },
    { title: 'Getting it right', pages: ['ownership-and-lifetimes', 'memory-bugs'] },
    { title: 'Practice', pages: ['dynamic-memory-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  preprocessor: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Macros', pages: ['object-like-macros', 'function-like-macros', 'conditional-compilation'] },
    { title: 'Multiple files', pages: ['splitting-a-program-into-files', 'extern-static-and-linking', 'building-with-gcc-and-make'] },
    { title: 'Practice', pages: ['preprocessor-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  files: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Files and streams', pages: ['opening-and-closing-files', 'reading-and-writing-text', 'the-file-position', 'binary-files'] },
    { title: 'Getting it right', pages: ['handling-file-errors'] },
    { title: 'Practice', pages: ['files-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  debugging: [
    { title: 'Start here', pages: ['introduction', 'kinds-of-errors', 'reading-compiler-messages', 'debugging-with-printf', 'errno-perror-and-assert'] },
    { title: 'Using gdb', pages: ['stepping-through-with-gdb', 'finding-a-crash', 'watchpoints-and-conditional-breakpoints'] },
    { title: 'Automatic checks', pages: ['sanitizers', 'a-debugging-strategy'] },
    { title: 'Practice', pages: ['debugging-practice-and-assessment'] },
    WRAP('real-world-use'),
  ],
  'practice-matrices': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  'practice-numbers': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  'practice-arrays': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  'practice-strings': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  'practice-bitwise': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  'practice-networking': [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Programs', pages: ['easy', 'medium', 'hard'] },
    WRAP(),
  ],
  projects: [
    { title: 'Start here', pages: ['introduction'] },
    { title: 'Records and files', pages: ['calculator', 'student-records', 'contacts', 'library', 'record-file'] },
    { title: 'Text and configuration', pages: ['text-stats', 'config-parser'] },
    { title: 'Networking', pages: ['iface-validator', 'subnet-calc', 'vlan-manager'] },
    WRAP(),
  ],
};
