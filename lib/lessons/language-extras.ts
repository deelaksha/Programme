import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'language-extras',
  group: 'C in depth',
  title: 'Translation phases, predefined macros and other details',
  icon: 'Settings2',
  color: '#495057',
  tagline: 'The eight translation phases, line continuation, hosted and freestanding programs, universal character names, digraphs, #line, #error, #pragma, the predefined macros and __func__.',
  minutes: 40,
  keyPoints: [
    'The standard describes translation in **eight phases**: character mapping, line splicing, tokenising (comments become spaces), preprocessing, escape conversion, string literal concatenation, compilation, and linking. gcc\'s stages (`-E`, `-S`, `-c`, link) group these phases.',
    'A backslash immediately before a newline joins two lines (phase 2). That is how long macros are written, and why a `//` comment ending in `\\` swallows the next line.',
    'A **hosted** program has `main` and the whole library; a **freestanding** one (firmware, kernels) may start anywhere and gets only a few headers. `__STDC_HOSTED__` says which.',
    '`\\u00e9` and `\\U0001F600` are **universal character names**: they name a character by its code point in literals and identifiers.',
    'Digraphs `<: :> <% %> %: %:%:` are alternative spellings of `[ ] { } # ##`. Trigraphs (`??=` etc.) are historical and were removed in C23.',
    '`#line` changes `__LINE__` and `__FILE__`; `#error` stops compilation with a message; `#pragma` and `_Pragma("...")` give implementation-specific instructions; a line containing only `#` does nothing.',
    '`__FILE__`, `__LINE__`, `__DATE__`, `__TIME__`, `__STDC__`, `__STDC_VERSION__` and `__STDC_HOSTED__` are **predefined macros**. `__func__` is **not** a macro: it is a predefined identifier, a `static const char` array declared in every function.',
  ],
  blocks: [
    { t: 'p', text: 'The headers lesson showed the practical path from a `.c` file to a running program ([[compilation-pipeline]]), and the preprocessor lesson taught macros and conditional compilation ([[object-macros]], [[function-macros]], [[conditional-compilation]]). This lesson fills in the remaining details that the C standard defines: the exact order in which source text is processed, the small directives and predefined names you meet in real code, and a few spellings you will rarely write but should recognise.' },
    { t: 'p', text: 'Each page is short. The rare historical features are collected on one optional reference page at the end.' },

    /* ───────────────────────── phases ───────────────────────── */
    { t: 'h', slug: 'translation-phases', text: 'The eight translation phases', id: 'translation-phases' },
    { t: 'p', text: 'C17 clause 5.1.1.2 describes translation as eight phases, applied in order. Real compilers do not run eight separate passes; they only have to behave **as if** they did. Knowing the order answers questions such as "is a comment removed before or after macros are expanded?" (before: phase 3 comes before phase 4).' },
    { t: 'table', head: ['Phase', 'What happens', 'Example', 'gcc stage'], rows: [
      ['1. Character mapping', 'source file bytes are mapped to the source character set', 'UTF-8 bytes of `é` become one character', 'preprocessor (`-E`)'],
      ['2. Line splicing', 'each backslash immediately followed by a newline is deleted, joining two lines', '`#define A 1 \\` + next line = one line', 'preprocessor (`-E`)'],
      ['3. Tokenising', 'the text is split into preprocessing tokens; **each comment is replaced by one space**', '`a/**/b` becomes `a b`', 'preprocessor (`-E`)'],
      ['4. Preprocessing', 'directives run, macros are expanded, `#include` files go through phases 1 to 4; `_Pragma` is executed', '`SQUARE(x + 1)` becomes `((x + 1) * (x + 1))`', 'preprocessor (`-E`)'],
      ['5. Escape conversion', 'escape sequences in character constants and string literals become the execution character set', '`\'\\x41\'` becomes the value 65', 'compiler proper'],
      ['6. String concatenation', 'adjacent string literals are joined into one', '`"Hello, " "world"` becomes `"Hello, world"`', 'compiler proper'],
      ['7. Translation', 'tokens are parsed and analysed as C, producing a translation unit', 'type checking, code generation', 'compiler (`-S`, `-c`)'],
      ['8. Linking', 'references to external objects and functions are resolved, and library code is added', '`printf` is found in the C library', 'linker ([[linking]])'],
    ] },
    { t: 'expand', id: 'language-extras-expand-phases', title: 'Phases 1 to 4 at work (gcc -E)', explain: 'The output of `gcc -E -P` is what phases 1 to 4 produce. The backslash-newline in `GREETING` was spliced (phase 2), both comments disappeared (phase 3), and `SQUARE` and `GREETING` were expanded (phase 4). Notice what has **not** happened yet: the two string literals are still separate (they are joined in phase 6) and `\'\\x41\'` is still written as an escape (converted in phase 5).',
      code: `#define GREETING "Hello, " \\
                 "world"
#define SQUARE(x) ((x) * (x))

/* phase 3: every comment becomes one space */
int x = 1;   // so does this one
int y = SQUARE(x + 1);
const char *s = GREETING;   /* two literals: joined later, in phase 6 */
char c = '\\x41';            /* escape: converted in phase 5 */
` },
    { t: 'p', text: 'Two consequences of the order are worth remembering. Because comments are removed in phase 3, a comment can never hide a `#` directive inside a macro body, and you cannot build a comment out of macros. Because string concatenation is phase 6, after preprocessing, a macro may expand to a string literal that is then joined with its neighbours: `printf("Version " VERSION "\\n")` works ([[esc:string-concat]]).' },

    /* ───────────────────────── line continuation ───────────────────────── */
    { t: 'h', slug: 'line-continuation', text: 'Line continuation', id: 'line-continuation' },
    { t: 'p', text: 'A preprocessing directive ends at the end of its line. To write a long macro over several lines, end each line except the last with a backslash `\\`. In phase 2 every backslash that is **immediately** followed by a newline is deleted together with the newline, so the preprocessor sees one long line.' },
    { t: 'example', id: 'language-extras-continuation', title: 'A multi-line macro', explain: '`PRINT_RANGE` is one logical line: each `\\` at the end of a physical line joins it to the next. The `do { ... } while (0)` wrapper makes the macro behave like a single statement, so it is safe after `if` without braces ([[function-macros]]). The macro prints the numbers from 2 to 5, then from 7 to 9.',
      code: `#include <stdio.h>

#define PRINT_RANGE(lo, hi)              \\
    do {                                 \\
        for (int i_ = (lo); i_ <= (hi); i_++) \\
            printf("%d ", i_);           \\
        printf("\\n");                    \\
    } while (0)

int main(void)
{
    PRINT_RANGE(2, 5);
    if (1)
        PRINT_RANGE(7, 9);
    return 0;
}
`, tryThis: ['Delete one of the backslashes and read the error.', 'Put a space after a backslash: gcc warns "backslash and newline separated by space" but still joins the lines (an extension).'] },
    { t: 'p', text: 'Line splicing happens everywhere, not only in directives. That makes one mistake possible: a `//` comment that ends with a backslash continues onto the next line, which then becomes part of the comment.' },
    { t: 'tool', id: 'language-extras-tool-comment', tool: 'warnings', title: 'A // comment that swallows the next line',
      explain: 'The comment on line 6 ends in `\\`, so phase 2 joins line 7 to it and `x += 10;` becomes part of the comment. The program compiles and prints `x = 5`, a silent logical error. Only `-Wcomment` (part of `-Wall`) points at it: "multi-line comment". The fix is to remove the backslash.',
      code: `#include <stdio.h>

int main(void)
{
    int x = 5;
    // add ten to x before printing \\
    x += 10;
    printf("x = %d\\n", x);
    return 0;
}
` },

    /* ───────────────────────── hosted / freestanding ───────────────────────── */
    { t: 'h', slug: 'hosted-and-freestanding-environments', text: 'Hosted and freestanding environments', id: 'hosted-freestanding' },
    { t: 'p', text: 'The standard defines two kinds of execution environment (C17 5.1.2). Every program in this course runs in a **hosted** environment: an operating system starts it by calling `main` ([[main-function]]), and the complete standard library is available. A **freestanding** environment has no operating system underneath: a microcontroller\'s firmware or an operating-system kernel. There, the program\'s start-up function is chosen by the implementation, and only a small set of headers must exist.' },
    { t: 'table', head: ['', 'Hosted', 'Freestanding'], rows: [
      ['Program start', '`int main(void)` or `int main(int argc, char *argv[])`', 'implementation-defined (for example a reset handler)'],
      ['Program end', 'return from `main` or `exit`', 'implementation-defined'],
      ['Headers that must exist', 'all 29 of C17', 'only `<float.h>`, `<iso646.h>`, `<limits.h>`, `<stdalign.h>`, `<stdarg.h>`, `<stdbool.h>`, `<stddef.h>`, `<stdint.h>`, `<stdnoreturn.h>`'],
      ['`printf`, `malloc`, files', 'available', 'not required (the system may provide its own)'],
      ['`__STDC_HOSTED__`', '1', '0'],
    ] },
    { t: 'p', text: 'The freestanding headers are exactly those that only define types, constants and macros, and need no run-time support. gcc compiles for a freestanding environment with `-ffreestanding`, which also stops it from assuming that functions such as `memcpy` behave like the library ones.' },
    { t: 'example', id: 'language-extras-hosted', title: 'Which environment am I in?', explain: '`__STDC_HOSTED__` is a predefined macro: 1 in a hosted implementation, 0 in a freestanding one. Here it is 1. Compiled with `gcc -ffreestanding` the same test would take the other branch (though such a program could then not rely on `printf` being present).',
      code: `#include <stdio.h>

int main(void)
{
#if __STDC_HOSTED__
    printf("hosted: main is called for us, the whole library is here\\n");
#else
    printf("freestanding: only the freestanding headers are guaranteed\\n");
#endif
    return 0;
}
` },

    /* ───────────────────────── UCNs ───────────────────────── */
    { t: 'h', slug: 'universal-character-names', text: 'Universal character names', id: 'universal-character-names' },
    { t: 'p', text: 'C source was designed around a small basic character set: letters, digits and some punctuation. To write any other character portably, even in a file that can only hold ASCII, C99 added **universal character names** (UCNs): `\\u` followed by 4 hex digits, or `\\U` followed by 8, giving the character\'s Unicode code point.' },
    { t: 'table', head: ['Form', 'Example', 'Character'], rows: [
      ['`\\uXXXX`', '`\\u00e9`', 'é (U+00E9)'],
      ['`\\uXXXX`', '`\\u03c0`', 'π (U+03C0)'],
      ['`\\UXXXXXXXX`', '`\\U0001F600`', '😀 (U+1F600, outside the first 65 536 code points)'],
    ] },
    { t: 'list', items: [
      'A UCN may appear in **character constants, string literals and identifiers**. In an identifier, the character must be one the standard allows (letters of other scripts, for example).',
      'A UCN may not name a character of the basic character set (`\\u0041` for `A` is invalid), nor a code point below U+00A0 other than `$`, `@` and `` ` ``.',
      'In a string literal, the UCN is converted to the **execution character set** in phase 5. With gcc that is UTF-8 by default, so `\\u00e9` becomes the two bytes `C3 A9`. Which encoding is used is implementation-defined.',
      'gcc (since version 10) also accepts the characters themselves, written in UTF-8, in identifiers: `int café;` and `int caf\\u00e9;` declare **the same** identifier.',
    ] },
    { t: 'example', id: 'language-extras-ucn', title: 'One character, several bytes', explain: '`"caf\\u00e9"` has four characters but `strlen` counts **bytes**: 5, because `é` is stored as the two UTF-8 bytes `C3 A9` ([[lesson:char|the char lesson]] explains why). The variable is declared with a UCN in its name and then used with the character itself: both spellings name the same identifier. The output contains `café` because the terminal decodes the UTF-8 bytes.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *word = "caf\\u00e9";
    int caf\\u00e9 = 3;              /* a UCN inside an identifier */
    printf("%s has %zu bytes:", word, strlen(word));
    for (const unsigned char *p = (const unsigned char *)word; *p; p++)
        printf(" %02X", *p);
    printf("\\ncafé = %d\\n", café);
    return 0;
}
`, tryThis: ['Print `"\\u03c0"` and count its bytes.', 'Try `\\u0041`: gcc rejects a UCN for a basic character.'] },

    /* ───────────────────────── punctuators / digraphs ───────────────────────── */
    { t: 'h', slug: 'punctuators-and-digraphs', text: 'Punctuators and digraphs', id: 'digraphs-trigraphs' },
    { t: 'p', text: 'A **punctuator** is a symbol with meaning of its own: it is an operator, separates parts of the program, or both (C17 6.4.6). The compiler always takes the **longest** punctuator it can at each position, which is why `a+++b` means `a++ + b` and why `x = y/*p;` starts a comment.' },
    { t: 'table', head: ['Group', 'Punctuators'], rows: [
      ['brackets and separators', '`[ ] ( ) { } . -> , ; : ...`'],
      ['arithmetic and bits', '`+ - * / % ++ -- & | ^ ~ << >>`'],
      ['comparison and logic', '`< > <= >= == != && || ! ?`'],
      ['assignment', '`= *= /= %= += -= <<= >>= &= ^= |=`'],
      ['preprocessor', '`# ##`'],
      ['digraphs', '`<: :> <% %> %: %:%:`'],
    ] },
    { t: 'p', text: 'Some old keyboards and character sets had no `[`, `{` or `#`. **Digraphs** (C95) are two-character spellings that the compiler treats exactly like the symbol they replace. They are tokens, so unlike trigraphs they are not replaced inside string literals.' },
    { t: 'table', head: ['Digraph', 'Means'], rows: [['`<:`', '`[`'], ['`:>`', '`]`'], ['`<%`', '`{`'], ['`%>`', '`}`'], ['`%:`', '`#`'], ['`%:%:`', '`##`']] },
    { t: 'example', id: 'language-extras-digraphs', title: 'A program written with digraphs', explain: 'Every bracket, brace and `#` here is a digraph, and the program is ordinary C: `values` is an array of 3 ints, `PAIR(to, tal)` pastes two tokens into `total` with `%:%:` (that is, `##`), and the loop adds 10 + 20 + 30 = 60. You will almost never write this, but you may meet it, and `<:` can surprise you in a template-like expression.',
      code: `%:include <stdio.h>

%:define PAIR(a, b) a %:%: b

int main(void)
<%
    int values<:3:> = <% 10, 20, 30 %>;
    int PAIR(to, tal) = 0;
    for (int i = 0; i < 3; i++)
        total += values<:i:>;
    printf("total = %d\\n", total);
    return 0;
%>
` },
    { t: 'p', text: '**Trigraphs** were an older, three-character mechanism (`??=` for `#`, `??/` for `\\`, …) replaced in phase 1, even inside strings. They were removed in C23; gcc ignores them unless you pass `-trigraphs`. See [[historical-features|the optional reference page]].' },

    /* ───────────────────────── #line #error #pragma ───────────────────────── */
    { t: 'h', slug: 'line-error-pragma-and-the-null-directive', text: '#line, #error, #pragma and the null directive', id: 'line-error-pragma' },
    { t: 'sub', text: '#line: renumbering the source' },
    { t: 'p', text: '`#line 100` makes the **next** line number 100; `#line 100 "name.c"` also changes the file name. It changes what `__LINE__` and `__FILE__` expand to, and what the compiler shows in its messages. You rarely write it by hand: programs that **generate** C code (parser generators such as yacc and bison, for example) emit `#line` so that error messages point at the original input file rather than at the generated C.' },
    { t: 'example', id: 'language-extras-line', title: '#line changes __LINE__ and __FILE__', explain: 'After `#line 100 "generated.c"` the following line is line 100 of `generated.c`, the next one 101. Numbering then simply continues. The single `#` on its own line is the **null directive**: it does nothing at all, but it is still a line, so the last `printf` is on line 103.',
      code: `#include <stdio.h>

int main(void)
{
#line 100 "generated.c"
    printf("%s:%d\\n", __FILE__, __LINE__);
    printf("%s:%d\\n", __FILE__, __LINE__);
    #
    printf("%s:%d\\n", __FILE__, __LINE__);
    return 0;
}
` },
    { t: 'sub', text: '#error: stopping the build on purpose' },
    { t: 'p', text: '`#error message` makes compilation fail with that message. It is used inside conditional compilation to reject a configuration that cannot work, long before the program could run with it.' },
    { t: 'tool', id: 'language-extras-tool-error', tool: 'warnings', title: '#error rejects a bad configuration',
      explain: '`BUFFER_SIZE` is 0, so `#if BUFFER_SIZE <= 0` is true and the `#error` line is processed: gcc prints the message as an error and builds nothing. Without this check, the program would have declared a zero-length array, which is a constraint violation that the compiler might report far less clearly. `_Static_assert` does similar checks later, at compile time, with access to `sizeof` and types ([[kw:static-assert]]).',
      code: `#include <stdio.h>

#define BUFFER_SIZE 0

#if BUFFER_SIZE <= 0
#error "BUFFER_SIZE must be positive"
#endif

int main(void)
{
    char buffer[BUFFER_SIZE];
    printf("%zu\\n", sizeof buffer);
    return 0;
}
` },
    { t: 'sub', text: '#pragma and _Pragma' },
    { t: 'p', text: '`#pragma` gives the compiler an implementation-specific instruction. A pragma that the compiler does not recognise is **ignored** (gcc warns with `-Wunknown-pragmas`, part of `-Wall`), so pragmas can be used without breaking other compilers. The standard defines only three, all beginning with `STDC`: `FP_CONTRACT`, `FENV_ACCESS` and `CX_LIMITED_RANGE` (see [[hdr:fenv-h]]). Common gcc ones are `#pragma GCC diagnostic` (turn a warning on or off in a region) and `#pragma GCC unroll n`. `#pragma once` is a widespread extension, not standard C.' },
    { t: 'p', text: 'A `#pragma` cannot be produced by a macro, because a macro expansion is never treated as a directive. C99 added the operator `_Pragma("text")`, which has the same effect as `#pragma text` but is an expression-like token sequence, so it can appear in a macro.' },
    { t: 'expand', id: 'language-extras-expand-pragma', title: '_Pragma inside a macro becomes a #pragma line', explain: '`DO_PRAGMA` stringizes its argument with `#` and passes it to `_Pragma`. In phase 4 the preprocessor executes `_Pragma("GCC unroll 4")` exactly as if `#pragma GCC unroll 4` had been written there, which is what the `-E` output shows. The line with a single `#` (the null directive) produced nothing.',
      code: `#define DO_PRAGMA(text) _Pragma(#text)
#define LOOP_HINT(n) DO_PRAGMA(GCC unroll n)

#
void clear(int *a, int n)
{
    LOOP_HINT(4)
    for (int i = 0; i < n; i++)
        a[i] = 0;
}
` },
    { t: 'sub', text: 'The null directive' },
    { t: 'p', text: 'A line that contains only `#` (and optional spaces) is the **null directive** and has no effect. It exists so that generated code and editors can leave an empty directive line behind without causing an error.' },

    /* ───────────────────────── predefined macros ───────────────────────── */
    { t: 'h', slug: 'predefined-macros', text: 'Predefined macros', id: 'predefined-macros' },
    { t: 'p', text: 'Every implementation defines some macros before your file starts. They cannot be `#undef`ined or redefined. Their names begin with two underscores, which is why such names are reserved for the implementation ([[reserved-identifiers]]).' },
    { t: 'table', head: ['Macro', 'Expands to', 'Example', 'Typical use'], rows: [
      ['`__FILE__`', 'the current source file name, as a string literal', '`"main.c"`', 'error and log messages'],
      ['`__LINE__`', 'the current line number, as an integer constant', '`42`', 'error and log messages'],
      ['`__DATE__`', 'the date of translation, `"Mmm dd yyyy"`', '`"Dec 23 2026"`', 'version strings'],
      ['`__TIME__`', 'the time of translation, `"hh:mm:ss"`', '`"14:05:09"`', 'version strings'],
      ['`__STDC__`', '1 in a conforming implementation', '`1`', 'rarely tested today'],
      ['`__STDC_VERSION__`', 'the version of the standard, a `long` constant', '`201710L` for C17, `201112L` for C11, `199901L` for C99', 'enable newer features with `#if`'],
      ['`__STDC_HOSTED__`', '1 hosted, 0 freestanding', '`1`', '[[hosted-freestanding]]'],
    ] },
    { t: 'p', text: '`__DATE__` and `__TIME__` record the moment the file was **compiled**, not when the program runs, so their output changes with every build. That makes a build non-reproducible: two builds of the same source give different binaries, which is why some projects forbid them (gcc warns with `-Wdate-time`). The example below therefore only prints their length.' },
    { t: 'sub', text: 'Conditional feature macros' },
    { t: 'p', text: 'C11 made some features optional. An implementation that does **not** provide one defines a macro to say so. When the macro is absent, the feature is there.' },
    { t: 'table', head: ['Macro', 'If defined, it means'], rows: [
      ['`__STDC_NO_VLA__`', 'variable length arrays are not supported'],
      ['`__STDC_NO_ATOMICS__`', 'no `_Atomic` and no `<stdatomic.h>` ([[hdr:stdatomic-h]])'],
      ['`__STDC_NO_THREADS__`', 'no `<threads.h>` ([[hdr:threads-h]])'],
      ['`__STDC_NO_COMPLEX__`', 'no complex types and no `<complex.h>`'],
      ['`__STDC_IEC_559__`', '(the other way round) `float` and `double` follow IEEE 754 ([[ieee754]])'],
      ['`__STDC_UTF_16__`, `__STDC_UTF_32__`', '`char16_t` and `char32_t` values are UTF-16 and UTF-32 ([[hdr:uchar-h]])'],
    ] },
    { t: 'example', id: 'language-extras-predefined', title: 'Asking the implementation what it supports', explain: '`__LINE__` is 6 because the `printf` is on line 6 of the file. `__STDC_VERSION__` is `201710L` because the course compiles with `-std=c17`; with `-std=c11` it would be `201112L`. The date and time strings always have 11 and 8 characters, whatever their values. Then each optional feature is tested with `#ifdef`: gcc with glibc on Linux provides all of them, and `double` is IEEE 754.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("__LINE__         = %d\\n", __LINE__);
    printf("__STDC__         = %d\\n", __STDC__);
    printf("__STDC_VERSION__ = %ldL\\n", __STDC_VERSION__);
    printf("__STDC_HOSTED__  = %d\\n", __STDC_HOSTED__);
    printf("__DATE__ has %zu characters, __TIME__ has %zu\\n", strlen(__DATE__), strlen(__TIME__));

#ifdef __STDC_IEC_559__
    puts("__STDC_IEC_559__ : double is IEEE 754");
#endif
#ifdef __STDC_NO_VLA__
    puts("__STDC_NO_VLA__  : no variable length arrays");
#else
    puts("__STDC_NO_VLA__  : not defined, VLAs are supported");
#endif
#ifdef __STDC_NO_THREADS__
    puts("__STDC_NO_THREADS__ : no <threads.h>");
#else
    puts("__STDC_NO_THREADS__ : not defined, <threads.h> is available");
#endif
#ifdef __STDC_NO_ATOMICS__
    puts("__STDC_NO_ATOMICS__ : no _Atomic");
#else
    puts("__STDC_NO_ATOMICS__ : not defined, _Atomic is available");
#endif
    return 0;
}
`, tryThis: ['Print `__DATE__` and `__TIME__` themselves, run twice a minute apart, and compare.', 'Add a test for `__STDC_NO_COMPLEX__`.'] },
    { t: 'code', code: `#if !defined(__STDC_VERSION__) || __STDC_VERSION__ < 201112L
#error "this program needs C11 or later"
#endif

printf("built %s at %s from %s\\n", __DATE__, __TIME__, __FILE__);`, caption: 'Two common uses: refusing to build with an old standard, and a version banner (whose output changes with every build).' },

    /* ───────────────────────── __func__ ───────────────────────── */
    { t: 'h', slug: 'func-the-predefined-identifier', text: '__func__: a predefined identifier, not a macro', id: 'func-identifier' },
    { t: 'p', text: 'C99 added `__func__`, the name of the current function. It looks like one of the macros above, but it is something else: the standard says that every function body behaves **as if** it began with' },
    { t: 'code', code: 'static const char __func__[] = "function-name";', caption: 'C17 6.4.2.2: an implicit declaration at the start of each function body.' },
    { t: 'table', head: ['', '`__LINE__`, `__FILE__`', '`__func__`'], rows: [
      ['What it is', 'a predefined **macro**', 'a predefined **identifier** (an array)'],
      ['Handled in', 'phase 4, by the preprocessor', 'phase 7, by the compiler'],
      ['Visible to `#ifdef`', 'yes', '**no**: the preprocessor does not know functions'],
      ['Type', 'string literal / integer constant', '`const char[N]`, including the `\\0`'],
      ['Joins adjacent literals (`"in " __FILE__`)', 'yes, it *is* a literal', '**no**: it is an array, not a literal'],
      ['Outside a function', 'works', 'not allowed'],
    ] },
    { t: 'example', id: 'language-extras-func', title: 'What __func__ is and is not', explain: '`#ifdef __func__` is false: the preprocessor has never heard of it, because functions do not exist until phase 7. In `load_config`, `__func__` is the array `"load_config"`, and `sizeof` gives 12: 11 characters plus the `\\0`, which proves it is an array and not a pointer. Stringizing `#x` happens in phase 4, so `STR(__func__)` produces the literal text `"__func__"`, not the function name.',
      code: `#include <stdio.h>

#define STR(x) #x

static void load_config(void)
{
    printf("in %s (sizeof __func__ = %zu)\\n", __func__, sizeof __func__);
}

int main(void)
{
#ifdef __func__
    puts("__func__ is a macro");
#else
    puts("__func__ is not a macro");
#endif
    load_config();
    printf("%s\\n", __func__);
    printf("stringized: %s\\n", STR(__func__));
    return 0;
}
` },
    { t: 'p', text: 'The usual use combines both kinds: a logging macro takes `__FILE__` and `__LINE__` from the preprocessor at the place where the macro is **used**, and `__func__` from the function it ends up in. Because `__func__` is not a literal, it is passed with `%s`, not glued to the format string.' },
    { t: 'example', id: 'language-extras-log', title: 'A logging macro', explain: '`LOG` is expanded where it is written, so `__LINE__` is the line of each use (14, 21 and 22) and `__func__` names the function that contains it. `##__VA_ARGS__` (a gcc extension) is not needed here because every use passes at least the message. A real program would print to `stderr`; the example uses `stdout` so the output can be recorded.',
      code: `#include <stdio.h>

#define LOG(msg) printf("[%s:%d] %s\\n", __func__, __LINE__, (msg))

static int parse(const char *text)
{
    int value = 0;
    for (const char *p = text; *p; p++) {
        if (*p < '0' || *p > '9') {
            break;
        }
        value = value * 10 + (*p - '0');
    }
    LOG("parsed");
    return value;
}

int main(void)
{
    int v = parse("42x");
    LOG("starting");
    LOG(v == 42 ? "value ok" : "value wrong");
    return 0;
}
` },

    /* ───────────────────────── historical ───────────────────────── */
    { t: 'h', slug: 'historical-features', text: 'Reference: historical features you may meet', id: 'historical-features' },
    { t: 'p', text: 'These features exist (or existed) in C and appear in old code, but you should not use them in new programs. One short entry each.' },
    { t: 'sub', text: 'Trigraphs' },
    { t: 'p', text: 'Nine three-character sequences replaced in **phase 1**, everywhere, including inside string literals. Removed in C23; gcc ignores them by default and warns (`-Wtrigraphs`) when it sees one, and only replaces them with `-trigraphs` or `-std=c89`-style strict modes.' },
    { t: 'table', head: ['Trigraph', '`??=`', '`??/`', '`??\'`', '`??(`', '`??)`', '`??!`', '`??<`', '`??>`', '`??-`'], rows: [['Means', '`#`', '`\\`', '`^`', '`[`', '`]`', '`|`', '`{`', '`}`', '`~`']] },
    { t: 'code', code: 'printf("What??!\\n");   /* with trigraphs on: prints "What|" */', caption: 'The classic surprise. Writing "What?\\?!" avoided it.' },
    { t: 'sub', text: 'Old-style (K&R) function definitions' },
    { t: 'code', code: `int add(a, b)       /* identifier list */
int a, b;           /* parameter types declared afterwards */
{
    return a + b;
}`, caption: 'Still valid in C17 but obsolescent, and removed in C23. The compiler does not check the arguments of calls against it. Write `int add(int a, int b)`.' },
    { t: 'sub', text: 'Implicit int and implicit function declarations' },
    { t: 'p', text: 'In C89, `static x;` meant `static int x;`, and calling an undeclared function implicitly declared it as returning `int`. Both were removed in C99. gcc still accepts them with a warning in some modes; modern gcc (14) rejects implicit function declarations by default. Always include the header or write a prototype ([[prototypes]]).' },
    { t: 'sub', text: 'gets' },
    { t: 'p', text: '`gets` read a line with no way to limit its length, so every use was a potential buffer overflow. It was removed in C11. Use `fgets` ([[fn:fgets]]).' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'language-extras-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'The exercises use line continuation, `__func__` and character encodings. They are graded by compiling with `gcc -std=c17 -Wall -Wextra` and comparing the output for several inputs with the reference solution.' },
    { t: 'exercise', id: 'language-extras-ex-comment', kind: 'fix', level: 'easy', noWarnings: true, title: 'The comment that ate a line',
      task: 'The program reads a whole number and should print it plus ten. A backslash at the end of a `//` comment makes the next line part of the comment, so the addition never happens (gcc warns "multi-line comment"). Fix it so that the program compiles without warnings. For `5` it prints `x = 15`.',
      starter: `#include <stdio.h>

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1)
        return 1;
    // add ten to x before printing \\
    x += 10;
    printf("x = %d\\n", x);
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1)
        return 1;
    // add ten to x before printing
    x += 10;
    printf("x = %d\\n", x);
    return 0;
}
`,
      tests: [{ stdin: '5\n', label: 'five' }, { stdin: '-3\n', label: 'negative' }, { stdin: '0\n', label: 'zero' }],
      hints: ['Look at the last character of the comment line.'],
      explain: 'In translation phase 2 a backslash immediately followed by a newline joins the two lines, even inside a comment. Removing the backslash ends the comment at the end of its own line.' },
    { t: 'exercise', id: 'language-extras-ex-macro', kind: 'complete', level: 'medium', title: 'A multi-line ORDER macro',
      task: 'Complete the macro `ORDER(a, b)` so that, after it runs, `a` holds the smaller value and `b` the larger. Write it over **several lines** with backslashes, wrapped in `do { ... } while (0)`. The program reads two integers and prints them in order: for `9 4` it prints `4 9`.',
      starter: `#include <stdio.h>

/* TODO: #define ORDER(a, b) over several lines:
   if a > b, swap them using a temporary int. */

int main(void)
{
    int x, y;
    if (scanf("%d %d", &x, &y) != 2)
        return 1;
    /* ORDER(x, y); */
    printf("%d %d\\n", x, y);
    return 0;
}
`,
      solution: `#include <stdio.h>

#define ORDER(a, b)          \\
    do {                     \\
        if ((a) > (b)) {     \\
            int tmp_ = (a);  \\
            (a) = (b);       \\
            (b) = tmp_;      \\
        }                    \\
    } while (0)

int main(void)
{
    int x, y;
    if (scanf("%d %d", &x, &y) != 2)
        return 1;
    ORDER(x, y);
    printf("%d %d\\n", x, y);
    return 0;
}
`,
      tests: [{ stdin: '9 4\n', label: 'swap' }, { stdin: '1 2\n', label: 'already ordered' }, { stdin: '-5 -8\n', label: 'negatives' }, { stdin: '7 7\n', label: 'equal' }],
      requires: [
        { pattern: '#\\s*define\\s+ORDER\\s*\\(', message: 'Define the macro ORDER(a, b).' },
        { pattern: '\\\\\\n', message: 'Write the macro over several lines, ending each line except the last with a backslash.' },
      ],
      hints: ['End every line of the macro except the last with `\\`, with nothing after it.', 'Name the temporary something unlikely to clash, such as `tmp_`.'],
      explain: 'The backslashes are removed in phase 2, so the preprocessor sees one directive. `do { } while (0)` turns the body into one statement that needs the `;` after `ORDER(x, y)`.' },
    { t: 'exercise', id: 'language-extras-ex-func', kind: 'write', level: 'medium', title: 'Trace every call with __func__',
      task: 'Write three functions, `load`, `save` and `quit`. Each prints `-> ` followed by its own name, taken from `__func__` (not typed by hand). `main` reads words until the end of input and calls the matching function; for any other word it prints `unknown: WORD`. For the input `load save oops quit` the output is:\n\n```\n-> load\n-> save\nunknown: oops\n-> quit\n```',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[32];
    while (scanf("%31s", word) == 1) {
        /* TODO */
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

#define TRACE() printf("-> %s\\n", __func__)

static void load(void) { TRACE(); }
static void save(void) { TRACE(); }
static void quit(void) { TRACE(); }

int main(void)
{
    char word[32];
    while (scanf("%31s", word) == 1) {
        if (strcmp(word, "load") == 0)
            load();
        else if (strcmp(word, "save") == 0)
            save();
        else if (strcmp(word, "quit") == 0)
            quit();
        else
            printf("unknown: %s\\n", word);
    }
    return 0;
}
`,
      tests: [{ stdin: 'load save oops quit\n', label: 'mixed' }, { stdin: 'quit\n', label: 'one' }, { stdin: 'save save load\n', label: 'repeats' }, { stdin: '\n', label: 'nothing' }],
      requires: [{ pattern: '__func__', message: 'Print the function names with __func__.' }],
      hints: ['A macro such as `#define TRACE() printf("-> %s\\n", __func__)` takes `__func__` from whichever function it is expanded in.'],
      explain: 'A macro is expanded where it is used, and `__func__` then refers to the array declared in that function, so one `TRACE()` macro serves all three.' },
    { t: 'exercise', id: 'language-extras-ex-utf8', kind: 'write', level: 'hard', title: 'Bytes and characters in UTF-8',
      task: 'Read one line (at most 200 bytes) and print how many **bytes** and how many **characters** it contains, not counting the newline: `N bytes, M characters`. The text is UTF-8: every character starts with a byte that is **not** of the form `10xxxxxx` (binary), and continuation bytes are. For `café` (written with `\\u00e9` in a C literal) the answer is `5 bytes, 4 characters`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[202];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    /* TODO */
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[202];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    size_t bytes = 0, chars = 0;
    for (const unsigned char *p = (const unsigned char *)line; *p; p++) {
        bytes++;
        if ((*p & 0xC0) != 0x80)
            chars++;
    }
    printf("%zu bytes, %zu characters\\n", bytes, chars);
    return 0;
}
`,
      tests: [{ stdin: 'caf\u00e9\n', label: 'café' }, { stdin: 'hello\n', label: 'ASCII' }, { stdin: '\u03c0 = 3.14\n', label: 'π' }, { stdin: '\u00fcber na\u00efve\n', label: 'two accents' }, { stdin: '\n', label: 'empty' }],
      hints: ['Read the bytes as `unsigned char` so that values above 127 are not negative.', '`(byte & 0xC0) == 0x80` is true exactly for continuation bytes `10xxxxxx`.'],
      explain: 'UTF-8 stores code points U+0080 and above as 2 to 4 bytes; only the first byte of each starts a character. `strlen` counts bytes, which is why a "4-letter" word can have length 5.' },
    { t: 'quiz', id: 'language-extras-assessment', title: 'Translation phases and predefined names: assessment', questions: [
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n#line 50\n    printf("%d\\n", __LINE__);\n    return 0;\n}\n', output: true, options: ['50', '51', '6', '5'], answer: 0, why: '`#line 50` sets the number of the **next** source line to 50, and the `printf` is on that line.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("%s %zu\\n", __func__, sizeof __func__);\n    return 0;\n}\n', output: true, options: ['main 5', 'main 4', 'main 8', '__func__ 9'], answer: 0, why: '`__func__` is the array `"main"`: 4 characters plus the terminating `\\0`, so `sizeof` is 5.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n<%\n    int a<:2:> = <% 1, 2 %>;\n    printf("%d\\n", a<:1:>);\n    return 0;\n%>\n', output: true, options: ['2', '1', 'it does not compile', '12'], answer: 0, why: '`<: :>` are `[ ]` and `<% %>` are `{ }`, so this is `int a[2] = {1, 2};` and `a[1]` is 2.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("%zu\\n", sizeof "ab" "cd");\n    return 0;\n}\n', output: true, options: ['5', '6', '3', '8'], answer: 0, why: 'In phase 6 the two literals become `"abcd"`: 4 characters and one `\\0`, 5 bytes. The two separate terminators are not kept.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\n#define SUM(a, b) \\\n    (a) + (b)\n\nint main(void)\n{\n    printf("%d\\n", 2 * SUM(3, 4));\n    return 0;\n}\n', output: true, options: ['10', '14', '7', 'it does not compile'], answer: 0, why: 'The backslash joins the lines, so the macro is `(a) + (b)` without outer parentheses: `2 * (3) + (4)` is 10. The continuation is fine; the missing parentheses are the bug.' },
      { q: 'What does this print with `-std=c17`?', code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("%ld\\n", __STDC_VERSION__);\n    return 0;\n}\n', output: true, options: ['201710', '201112', '199901', '17'], answer: 0, why: 'C17 defines `__STDC_VERSION__` as `201710L`.' },
      { q: 'In which translation phase are comments removed?', options: ['Phase 3, before preprocessing directives run', 'Phase 4, with macro expansion', 'Phase 7, by the compiler', 'Phase 1'], answer: 0, why: 'Each comment is replaced by one space while the text is split into preprocessing tokens (phase 3). Directives and macros (phase 4) therefore never see comments.' },
      { q: 'Which of these is not a macro?', options: ['`__func__`', '`__LINE__`', '`__FILE__`', '`__STDC_VERSION__`'], answer: 0, why: '`__func__` is a predefined identifier, an implicitly declared `static const char` array; the preprocessor does not know it.' },
      { q: 'What is true in a freestanding environment?', options: ['`__STDC_HOSTED__` is 0 and only a few type-and-macro headers must exist', '`main` must take argc and argv', 'All headers exist but `printf` prints nothing', 'It means the program runs without an operating system, so C is not used'], answer: 0, why: 'Freestanding implementations need only `<float.h>`, `<iso646.h>`, `<limits.h>`, `<stdalign.h>`, `<stdarg.h>`, `<stdbool.h>`, `<stddef.h>`, `<stdint.h>` and `<stdnoreturn.h>`; the start-up function is implementation-defined.' },
      { q: 'Why can `_Pragma` appear in a macro when `#pragma` cannot?', options: ['A macro expansion is never processed as a directive, but `_Pragma` is an operator that the preprocessor executes wherever it appears', '`#pragma` is removed in phase 3', '`_Pragma` is a function call', 'It cannot: both are forbidden in macros'], answer: 0, why: 'Directives are recognised only at the start of a source line, not in macro results. `_Pragma("text")` is destringized and executed in phase 4, so it works inside macros.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'FileText', title: 'Logging and assertions', text: '`assert` itself is a macro that prints `__FILE__`, `__LINE__` and `__func__` when it fails ([[fn:assert]]). Most logging libraries do the same.' },
      { icon: 'Wrench', title: 'Code generators', text: 'Parser and protocol generators write C files full of `#line` directives, so the compiler\'s errors and the debugger point at the grammar or schema the programmer actually wrote.' },
      { icon: 'Settings', title: 'Portable configuration', text: 'Headers test `__STDC_VERSION__` and `__STDC_NO_THREADS__` to choose an implementation, and stop with `#error` when nothing suitable exists.' },
      { icon: 'Cpu', title: 'Firmware', text: 'Microcontroller code is compiled freestanding (`-ffreestanding`), starts from a reset handler instead of `main`, and uses only the freestanding headers plus the vendor\'s own library.' },
      { icon: 'Globe', title: 'International text', text: 'Programs that handle names and messages in many languages store them as UTF-8; UCNs let the source stay ASCII while the strings contain any character.' },
    ] },
  ],
};
