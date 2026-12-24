// The C17 curriculum inventory used by scripts/coverage.mjs to build docs/C17-COVERAGE.md.
//
// Each concept names where the course teaches it:
//   pages: 'lesson/page-slug' (a lesson page); refs: 'kw:static', 'fn:printf', 'op:shift', 'hdr:stdio-h', ... (reference cards)
//   terms: regular expressions (case-insensitive) used to find mentions anywhere in the course when no page is given
//   clause: the C17 clause (ISO/IEC 9899:2018; numbering as in the N2176 draft)
//   status: only to state what evidence cannot show: 'Optional or implementation-dependent' or
//           'Unsupported by current execution environment'. Otherwise the status is computed from the evidence.
//   assess: regular expressions that identify exercises and quiz questions about the concept (default: terms);
//           only matching items count towards Assessed.
//   note: what remains to be done, written by hand after reading the pages.
// The script fails when a listed page or card no longer exists, so a concept cannot silently lose its home.

export const AREAS = [
  {
    area: 'Translation environment', concepts: [
      { name: 'Translation phases (source → tokens → preprocessing → translation)', clause: '5.1.1.2', pages: ['language-extras/translation-phases', 'headers/from-source-code-to-a-program', 'headers/watching-the-preprocessor-work'], terms: ['translation phase'] },
      { name: 'Translation units and separate compilation', clause: '5.1.1.1', pages: ['preprocessor/splitting-a-program-into-files', 'preprocessor/building-with-gcc-and-make'], terms: ['translation unit'] },
      { name: 'Line continuation (backslash-newline)', pages: ['language-extras/line-continuation'], clause: '5.1.1.2', terms: ['line continuation', 'backslash-newline', 'backslash at the end of'] },
      { name: 'Adjacent string literal concatenation', clause: '5.1.1.2, 6.4.5', refs: ['esc:string-concat'], terms: ['adjacent string literals', 'concatenat'], assess: ['adjacent string literal'] },
      { name: 'Linking: object files, external references, undefined reference', clause: '5.1.1.2 (phase 8)', pages: ['headers/linking-finding-the-missing-code', 'preprocessor/extern-static-and-linking', 'modular-c/separate-compilation-and-object-files', 'modular-c/link-errors'], assess: ['undefined reference', 'static declaration of', 'multiple definition'] },
      { name: 'Diagnostics (constraint violations must be diagnosed)', clause: '5.1.1.3', pages: ['debugging/reading-compiler-messages', 'debugging/kinds-of-errors'], terms: ['constraint violation'] },
    ],
  },
  {
    area: 'Execution environment', concepts: [
      { name: 'Hosted and freestanding environments', pages: ['language-extras/hosted-and-freestanding-environments'], clause: '5.1.2', terms: ['freestanding', 'hosted environment', 'hosted implementation'] },
      { name: 'Program startup: main and its two forms', clause: '5.1.2.2.1', pages: ['main/anatomy-of-main', 'main/two-standard-forms', 'main/who-calls-main'] },
      { name: 'Command-line arguments (argc, argv)', clause: '5.1.2.2.1', pages: ['main/reading-command-line-arguments', 'main/arguments-are-strings'] },
      { name: 'Program termination: return from main, exit status', clause: '5.1.2.2.3', pages: ['main/the-return-value-exit-status', 'main/other-ways-to-end-a-program'], refs: ['fn:exit-atexit', 'fn:abort'] },
      { name: 'Program execution: side effects, sequence points, as-if rule', clause: '5.1.2.3', pages: ['operators/expressions-and-evaluation-order'], refs: ['op:evaluation-order'], terms: ['sequence point', 'sequenced', 'as-if'] },
      { name: 'Environmental limits (minimum translation limits, <limits.h> values)', clause: '5.2.4', pages: ['types-overview/exact-limits-limits-h-and-float-h'], refs: ['hdr:limits-h', 'hdr:float-h'] },
      { name: 'Character sets, execution character set, escape sequences', clause: '5.2.1, 5.2.2', pages: ['char/escape-sequences', 'char/ascii-a-number-for-every-character', 'char/beyond-ascii-bytes-above-127'] },
    ],
  },
  {
    area: 'Language concepts', concepts: [
      { name: 'Scope: block, file, function, function prototype', clause: '6.2.1', pages: ['scope-linkage/scope', 'variables/scope-where-a-variable-exists', 'functions/local-variables-and-the-call-stack'], terms: ['block scope', 'file scope', 'prototype scope', 'function scope'] },
      { name: 'Linkage: none, internal, external', clause: '6.2.2', pages: ['scope-linkage/linkage', 'scope-linkage/static-in-every-context', 'preprocessor/extern-static-and-linking'], refs: ['kw:static', 'kw:extern'], terms: ['internal linkage', 'external linkage'] },
      { name: 'Name spaces of identifiers (tags, members, labels, ordinary)', pages: ['declarations/identifier-namespaces'], clause: '6.2.3', terms: ['name space'] },
      { name: 'Storage duration: automatic, static, allocated, thread', clause: '6.2.4', pages: ['scope-linkage/storage-duration', 'dynamic-memory/where-memory-comes-from', 'dynamic-memory/ownership-and-lifetimes', 'functions/local-variables-and-the-call-stack'], terms: ['storage duration', 'lifetime'] },
      { name: 'Object lifetime and dangling pointers', clause: '6.2.4', pages: ['dynamic-memory/ownership-and-lifetimes', 'pointers/common-pointer-bugs'], assess: ['dangling', 'use after free', 'after (?:it is )?freed', 'lifetime'] },
      { name: 'Types: object, function, incomplete; basic and derived types', clause: '6.2.5', pages: ['types-overview/the-family-tree', 'types-overview/beyond-the-basic-types'], terms: ['incomplete type'] },
      { name: 'Representations of types (object vs value representation, padding bits)', clause: '6.2.6', pages: ['memory/seeing-the-bytes-of-an-int', 'unsigned/how-unsigned-numbers-are-stored', 'int/how-negative-numbers-are-stored'], terms: ['object representation', 'value representation'] },
      { name: 'Compatible and composite types', pages: ['declarations/compatible-and-composite-types'], clause: '6.2.7', terms: ['compatible type', 'composite type'] },
      { name: 'Alignment of objects', clause: '6.2.8', pages: ['structs/memory-layout-and-padding'], refs: ['kw:alignas', 'kw:alignof'] },
    ],
  },
  {
    area: 'Conversions', concepts: [
      { name: 'Integer conversion rank and integer promotions', clause: '6.3.1.1', pages: ['conversions/integer-promotion'] },
      { name: 'Boolean conversion', clause: '6.3.1.2', pages: ['bool/converting-to-bool-always-0-or-1'] },
      { name: 'Signed and unsigned integer conversions', clause: '6.3.1.3', pages: ['conversions/narrowing-keeping-the-low-bits', 'conversions/widening-sign-extension-and-zero-extension', 'unsigned/the-signed-unsigned-comparison-trap'] },
      { name: 'Real floating and integer conversions', clause: '6.3.1.4, 6.3.1.5', pages: ['conversions/floating-integer-conversions'] },
      { name: 'Usual arithmetic conversions', clause: '6.3.1.8', pages: ['conversions/the-usual-arithmetic-conversions'] },
      { name: 'Lvalues, array-to-pointer and function-to-pointer conversion', clause: '6.3.2.1', pages: ['lvalues/lvalues-and-objects', 'lvalues/lvalue-conversion', 'lvalues/function-to-pointer-conversion', 'pointers/pointers-and-arrays', 'arrays/arrays-and-functions'], terms: ['lvalue', 'decays', 'array-to-pointer'] },
      { name: 'void and pointer conversions, null pointer constants', clause: '6.3.2.2, 6.3.2.3', pages: ['void/void-pointers', 'pointers/null-and-invalid-pointers'] },
    ],
  },
  {
    area: 'Lexical elements', concepts: [
      { name: 'Keywords (all 44 of C17)', clause: '6.4.1', refs: ['kw:int', 'kw:static', 'kw:generic', 'kw:static-assert', 'kw:thread-local', 'kw:atomic'] },
      { name: 'Identifiers and naming rules', clause: '6.4.2', pages: ['variables/naming-rules'] },
      { name: 'Reserved identifiers', pages: ['declarations/reserved-identifiers'], clause: '7.1.3', terms: ['reserved identifier', 'reserved for the implementation', 'begin with an underscore'] },
      { name: 'Universal character names (\\u, \\U)', pages: ['language-extras/universal-character-names'], clause: '6.4.3', terms: ['universal character name', '\\\\u[0-9a-f]{4}'] },
      { name: 'Integer constants: decimal, octal, hexadecimal, suffixes, type of a constant', clause: '6.4.4.1', pages: ['int/writing-integer-literals', 'variables/literals-values-written-in-code'], refs: ['esc:decimal-int', 'esc:unsigned-suffix', 'esc:long-suffix', 'esc:hex-literal', 'esc:octal-literal'] },
      { name: 'Floating constants (decimal and hexadecimal, suffixes)', clause: '6.4.4.2', pages: ['float/float', 'float/double'], refs: ['esc:double-literal', 'esc:float-literal', 'esc:long-double-literal', 'esc:scientific'] },
      { name: 'Character constants (type int, multi-character constants)', clause: '6.4.4.4', pages: ['char/a-char-is-a-number'], refs: ['esc:char-literal'] },
      { name: 'Enumeration constants', clause: '6.4.4.3', pages: ['structs/enumerations', 'variables/enum-and-typedef'] },
      { name: 'String literals (static storage, not modifiable)', clause: '6.4.5', pages: ['strings/string-literals-and-char-arrays'] },
      { name: 'Escape sequences (simple, octal, hexadecimal)', clause: '6.4.4.4', pages: ['char/escape-sequences'], refs: ['esc:newline', 'esc:hex-escape', 'esc:octal-escape', 'esc:null-char'] },
      { name: 'Punctuators and digraphs', pages: ['language-extras/punctuators-and-digraphs'], clause: '6.4.6', terms: ['digraph', '<:', '%:'] },
      { name: 'Trigraphs (historical; removed in C23)', pages: ['language-extras/historical-features'], clause: '5.2.1.1', terms: ['trigraph'] },
      { name: 'Comments', clause: '6.4.9', pages: ['main/comments-and-whitespace'] },
    ],
  },
  {
    area: 'Expressions', concepts: [
      { name: 'Precedence and associativity', clause: '6.5', pages: ['operators/precedence-and-associativity'], refs: ['op:precedence-table'], assess: ['precedence', 'associativ'] },
      { name: 'Evaluation order, unsequenced side effects (i = i++)', clause: '6.5p2', pages: ['operators/expressions-and-evaluation-order'], refs: ['op:evaluation-order'] },
      { name: 'Generic selection (_Generic)', clause: '6.5.1.1', refs: ['kw:generic'] },
      { name: 'Postfix: subscripts, calls, members, ++/--', clause: '6.5.2', refs: ['op:subscript-call', 'op:member', 'op:increment-decrement'] },
      { name: 'Compound literals', pages: ['initialization/compound-literals'], clause: '6.5.2.5', terms: ['compound literal'] },
      { name: 'Unary operators: & * + - ~ ! sizeof _Alignof', clause: '6.5.3', refs: ['op:address-dereference', 'op:sizeof-operator', 'op:bitwise'] },
      { name: 'Cast operators', clause: '6.5.4', pages: ['conversions/casting-converting-on-purpose'], refs: ['op:cast'] },
      { name: 'Multiplicative and additive (incl. pointer arithmetic)', clause: '6.5.5, 6.5.6', pages: ['operators/arithmetic-operators', 'pointers/pointer-arithmetic', 'int/integer-division'], assess: ['integer division', 'remainder', 'pointer arithmetic'] },
      { name: 'Shift operators and their undefined cases', clause: '6.5.7', pages: ['memory/shifts-multiply-and-divide-by-powers-of-2'], refs: ['op:shift'] },
      { name: 'Relational and equality operators', clause: '6.5.8, 6.5.9', pages: ['operators/relational-operators'] },
      { name: 'Bitwise AND, XOR, OR', clause: '6.5.10–6.5.12', pages: ['memory/bitwise-operators'] },
      { name: 'Logical AND/OR and short-circuit evaluation', clause: '6.5.13, 6.5.14', pages: ['operators/logical-operators'], assess: ['short-circuit', '&&', '\\|\\|'] },
      { name: 'Conditional operator', clause: '6.5.15', pages: ['operators/the-conditional-operator'], assess: ['conditional operator', 'ternary', '\\?:'] },
      { name: 'Assignment and compound assignment', clause: '6.5.16', pages: ['operators/assignment-operators'] },
      { name: 'Comma operator', clause: '6.5.17', pages: ['operators/other-operators'], refs: ['op:comma'] },
      { name: 'Constant expressions, integer constant expressions', pages: ['initialization/constant-expressions'], clause: '6.6', terms: ['constant expression'] },
    ],
  },
  {
    area: 'Declarations', concepts: [
      { name: 'Declaration vs definition; tentative definitions', clause: '6.7, 6.9.2', pages: ['declarations/declarations-and-definitions', 'declarations/tentative-definitions', 'headers/declarations-telling-the-compiler-the-types', 'preprocessor/extern-static-and-linking'], terms: ['tentative definition'] },
      { name: 'Storage-class specifiers (typedef extern static _Thread_local auto register)', pages: ['scope-linkage/storage-class-specifiers'], clause: '6.7.1', refs: ['kw:static', 'kw:extern', 'kw:auto', 'kw:register', 'kw:thread-local', 'kw:typedef'] },
      { name: 'Type specifiers and the basic types', clause: '6.7.2', pages: ['types-overview/complete-reference-table'] },
      { name: 'Structure and union specifiers, flexible array members, bit-fields', clause: '6.7.2.1', pages: ['advanced-structs/flexible-array-members', 'advanced-structs/nested-and-anonymous-members', 'structs/defining-and-using-a-structure', 'structs/unions', 'structs/bit-fields'], terms: ['flexible array member'] },
      { name: 'Enumeration specifiers', clause: '6.7.2.2', pages: ['structs/enumerations'] },
      { name: 'Atomic type specifier', clause: '6.7.2.4', refs: ['kw:atomic'], status: 'Optional or implementation-dependent' },
      { name: 'Type qualifiers: const, volatile, restrict, _Atomic', clause: '6.7.3', pages: ['variables/type-qualifiers', 'pointers/const-and-pointers'], refs: ['kw:const', 'kw:volatile', 'kw:restrict'] },
      { name: 'Function specifiers: inline, _Noreturn', clause: '6.7.4', refs: ['kw:inline', 'kw:noreturn'] },
      { name: 'Alignment specifier _Alignas', clause: '6.7.5', refs: ['kw:alignas'] },
      { name: 'Declarators: pointers, arrays, functions; reading complex declarations', clause: '6.7.6', pages: ['pointers/reading-pointer-declarations'] },
      { name: 'Variable length arrays', clause: '6.7.6.2', terms: ['variable length array', 'variable-length array', '\\bVLA'], status: 'Optional or implementation-dependent', note: 'Optional since C11 (__STDC_NO_VLA__).' },
      { name: 'Function declarators and prototypes, parameter adjustment', clause: '6.7.6.3', pages: ['functions/prototypes-and-program-layout', 'void/void-in-a-parameter-list', 'arrays/arrays-and-functions'], assess: ['prototype'] },
      { name: 'Type names and abstract declarators', pages: ['declarations/type-names-and-abstract-declarators'], clause: '6.7.7', terms: ['abstract declarator', 'type name'] },
      { name: 'typedef', clause: '6.7.8', pages: ['variables/enum-and-typedef'], refs: ['kw:typedef'] },
      { name: 'Initialization: aggregates, partial, designated, zero, indeterminate', clause: '6.7.9', pages: ['initialization/array-initialization', 'initialization/designated-initializers', 'initialization/indeterminate-values', 'arrays/declaring-and-initialising-arrays', 'variables/initialisation-and-garbage-values'], terms: ['designated initiali'] },
      { name: 'Static assertions', clause: '6.7.10', refs: ['kw:static-assert'] },
    ],
  },
  {
    area: 'Functions in depth', concepts: [
      { name: 'Recursion', clause: '6.5.2.2p11', pages: ['functions/recursion'], assess: ['recurs'] },
      { name: 'Function pointers, arrays of function pointers, callbacks', pages: ['function-pointers/function-addresses-and-pointer-declarations', 'function-pointers/arrays-of-function-pointers', 'function-pointers/qsort-and-bsearch-comparators'], clause: '6.3.2.1p4, 6.5.2.2, 6.7.6.3', terms: ['function pointer', 'pointer to a function', 'callback'] },
      { name: 'Variadic functions (stdarg.h: va_list, va_start, va_arg, va_copy, va_end)', pages: ['variadic/va-list-va-start-va-arg-va-end', 'variadic/va-copy-walking-the-arguments-twice'], clause: '6.7.6.3, 7.16', terms: ['va_list', 'va_start', 'variadic'] },
      { name: 'Default argument promotions', pages: ['lvalues/default-argument-promotions'], clause: '6.5.2.2p6', terms: ['default argument promotion'] },
      { name: 'inline and _Noreturn functions', clause: '6.7.4', refs: ['kw:inline', 'kw:noreturn'] },
    ],
  },
  {
    area: 'Statements', concepts: [
      { name: 'Labeled statements and goto', clause: '6.8.1, 6.8.6.1', refs: ['kw:goto'] },
      { name: 'Compound statements (blocks)', clause: '6.8.2', pages: ['variables/scope-where-a-variable-exists'] },
      { name: 'Expression and null statements', clause: '6.8.3', pages: ['main/statements-run-top-to-bottom'] },
      { name: 'if / else', clause: '6.8.4.1', pages: ['decisions/the-if-statement', 'decisions/if-else', 'decisions/else-if-chains', 'decisions/nested-decisions'], assess: ['\\belse\\b'] },
      { name: 'switch, case, default, fall-through', clause: '6.8.4.2', pages: ['decisions/switch'], assess: ['\\bswitch\\s*\\('] },
      { name: 'while, do-while, for', clause: '6.8.5', pages: ['loops/the-while-loop', 'loops/the-do-while-loop', 'loops/the-for-loop'], assess: ['\\bwhile\\s*\\(', '\\bfor\\s*\\('] },
      { name: 'break, continue, return', clause: '6.8.6', pages: ['loops/break-and-continue', 'functions/return-values'], assess: ['\\bbreak;', '\\bcontinue;'] },
    ],
  },
  {
    area: 'External definitions', concepts: [
      { name: 'Function definitions', clause: '6.9.1', pages: ['functions/defining-and-calling-a-function'] },
      { name: 'External object definitions', clause: '6.9.2', pages: ['preprocessor/extern-static-and-linking', 'modular-c/link-errors'], assess: ['-fno-common', 'tentative definition', 'multiple definition'] },
    ],
  },
  {
    area: 'Preprocessing directives', concepts: [
      { name: '#include (system and user headers, search paths)', clause: '6.10.2', pages: ['headers/include-pastes-a-file'] },
      { name: 'Object-like macros', clause: '6.10.3', pages: ['preprocessor/object-like-macros'] },
      { name: 'Function-like macros, # and ##, variadic macros', clause: '6.10.3.2–6.10.3.5', pages: ['preprocessor/function-like-macros'] },
      { name: 'Conditional inclusion, include guards', clause: '6.10.1', pages: ['preprocessor/conditional-compilation'] },
      { name: '#line, #error, #pragma, _Pragma, null directive', pages: ['language-extras/line-error-pragma-and-the-null-directive'], clause: '6.10.4–6.10.7, 6.10.9', terms: ['#error', '#line', '_pragma', '#pragma'] },
      { name: 'Predefined macro names (__FILE__, __LINE__, __STDC_VERSION__, …)', pages: ['language-extras/predefined-macros', 'language-extras/func-the-predefined-identifier'], clause: '6.10.8', terms: ['__line__', '__stdc_version__', '__file__'] },
    ],
  },
  {
    area: 'Portability (Annex J)', concepts: [
      { name: 'Undefined behavior', clause: '3.4.3, J.2', pages: ['behavior/undefined-behavior', 'behavior/unsequenced-modifications', 'int/signed-overflow', 'operators/expressions-and-evaluation-order', 'dynamic-memory/memory-bugs'], terms: ['undefined behaviou?r'] },
      { name: 'Unspecified behavior (e.g. evaluation order of operands)', pages: ['behavior/unspecified-behavior'], clause: '3.4.4, J.1', terms: ['unspecified'] },
      { name: 'Implementation-defined behavior (char signedness, sizes, right shift of negatives)', clause: '3.4.1, J.3', pages: ['behavior/implementation-defined-behavior', 'char/is-plain-char-signed-or-unsigned', 'types-overview/how-size-and-range-are-decided'], terms: ['implementation-defined'] },
      { name: 'Data models (ILP32, LP64, LLP64) and byte order', clause: '— (not in the standard)', pages: ['memory/byte-order-endianness'], terms: ['lp64', 'llp64', 'ilp32'] },
    ],
  },
];
