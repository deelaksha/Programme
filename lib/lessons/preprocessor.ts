import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'preprocessor',
  group: 'Building programs',
  title: 'Preprocessor and multiple files',
  icon: 'FileCog',
  color: '#495057',
  tagline: 'Macros, conditional compilation and include guards; then splitting a program into headers and source files, linking them, and building with make.',
  minutes: 75,
  keyPoints: [
    'The preprocessor runs before the compiler and works on text: it pastes `#include`d files, replaces macros and removes code excluded by `#if`. `gcc -E` shows the result.',
    'Object-like macros (`#define MAX 100`) name constants; function-like macros (`#define SQ(x) ((x) * (x))`) are text substitutions, not functions.',
    'Parenthesise every macro parameter and the whole body, and never pass arguments with side effects: `SQ(i++)` increments `i` twice.',
    '`#if`, `#ifdef`, `#ifndef` and `-DNAME` select code at build time: debug output, platform differences, optional features. Include guards use `#ifndef` so a header is processed once per file.',
    'A multi-file program puts declarations (prototypes, types, `extern` variables, macros) in a `.h` header and definitions in exactly one `.c` file.',
    'Each `.c` file is compiled separately to an object file; the linker joins them. `static` at file scope keeps a name private to its file.',
  ],
  blocks: [
    { t: 'p', text: 'You met the preprocessor in the first lesson: `#include` pastes a header into your file before the compiler sees it ([[include-directive]], [[compilation-pipeline]]), and `#define` can name a constant (the variables lesson compares it with `const`). This lesson covers the preprocessor properly, then uses it for what every real C project needs: splitting a program into several files.' },
    { t: 'note', tone: 'info', title: 'Real preprocessor output', text: 'The before-and-after views on these pages are not hand-written: `npm run gen` passes each snippet to `gcc -E -P` and records exactly what the compiler receives. The multi-file programs are compiled and linked with gcc, and their real output is shown.' },

    /* ───────────────────────── macros ───────────────────────── */
    { t: 'h', slug: 'object-like-macros', text: 'Object-like macros', id: 'object-macros' },
    { t: 'p', text: '`#define NAME replacement` tells the preprocessor: from here to the end of the file, replace every occurrence of the identifier `NAME` with the replacement text. It does not look inside string literals, comments or longer identifiers (`MAXIMUM` is not touched by `#define MAX`). The replacement is plain text with no type; the compiler only sees the result.' },
    { t: 'expand', id: 'pp-expand-object', title: 'Constants by text replacement',
      explain: 'Every `BUF_SIZE` and `PORT` is replaced. `PORT_TEXT` inside the string is not, and `#undef` ends a macro\'s scope.',
      code: `#define BUF_SIZE 256
#define PORT 8080
#define GREETING "hello"

char buffer[BUF_SIZE];
int port = PORT;
const char *text = "PORT_TEXT is not replaced inside a string";
const char *msg = GREETING;
#undef PORT
int other = PORT;` },
    { t: 'p', text: 'Conventions: macro names are written in CAPITALS so that readers know text substitution is happening. For typed constants, `enum` constants and `const` variables are usually better ([[enums]]): they obey scope and the debugger knows their names. Macros remain the right tool for array sizes in headers, for values used in `#if`, and for strings that must be joined at compile time.' },

    /* ───────────────────────── function-like ───────────────────────── */
    { t: 'h', slug: 'function-like-macros', text: 'Function-like macros and their traps', id: 'function-macros' },
    { t: 'p', text: '`#define SQ(x) ((x) * (x))` defines a macro with a parameter. There must be no space between the name and `(`. Each use `SQ(arg)` is replaced by the body with `x` replaced by the argument **text**. Nothing is evaluated: the compiler later sees whatever text resulted.' },
    { t: 'expand', id: 'pp-expand-traps', title: 'Why the parentheses matter',
      explain: '`BAD_SQ(a + 1)` becomes `a + 1 * a + 1`, which is `2a + 1`, not `(a + 1)²`. `BAD_DOUBLE` without outer parentheses breaks inside a larger expression. `SQ(i++)` pastes `i++` twice: two modifications without a sequence point, undefined behaviour ([[incdec-ub]]).',
      code: `#define BAD_SQ(x) x * x
#define SQ(x) ((x) * (x))
#define BAD_DOUBLE(x) (x) + (x)
#define DOUBLE(x) ((x) + (x))

int a = BAD_SQ(a + 1);
int b = SQ(a + 1);
int c = 10 * BAD_DOUBLE(3);
int d = 10 * DOUBLE(3);
int e = SQ(i++);` },
    { t: 'list', items: [
      '**Parenthesise each parameter** in the body and **the whole body**.',
      '**Never pass arguments with side effects** (`i++`, function calls that print or change state): the argument may be evaluated zero, one or several times.',
      'A macro does no type checking, cannot be stepped into in a debugger, and its errors are reported in the expanded text. For computations, prefer a `static inline` function ([[kw:inline]]), which is just as fast with optimisation.',
      'Multi-statement macros are wrapped in `do { … } while (0)` so that they behave like one statement after an `if`.',
    ] },
    { t: 'example', id: 'pp-macros-1', title: 'Macro versus inline function', explain: 'The macro evaluates its argument twice, so `next()` is called twice and the result is wrong; the inline function evaluates it once. gcc gives no warning for the macro case.',
      code: `#include <stdio.h>

#define SQ(x) ((x) * (x))
static inline int sq(int x) { return x * x; }

static int counter = 0;
static int next(void) { return ++counter; }

int main(void)
{
    counter = 0;
    int m = SQ(next());           /* next() called twice: 1 * 2 */
    printf("macro:  %d, next() called %d times\\n", m, counter);
    counter = 0;
    int f = sq(next());           /* called once: 1 * 1 */
    printf("inline: %d, next() called %d times\\n", f, counter);
    printf("SQ(2.5) = %g (the macro works for any type)\\n", SQ(2.5));
    return 0;
}` },
    { t: 'sub', text: 'Stringising and pasting: # and ##' },
    { t: 'p', text: 'Inside a function-like macro, `#param` turns the argument into a string literal, and `a ## b` joins two tokens into one. Their main use is debugging and generating repetitive code.' },
    { t: 'example', id: 'pp-macros-2', title: 'A self-describing print macro', explain: '`#expr` turns the expression text into a string, so `SHOW(a * b + 1)` prints the expression and its value. `__LINE__` and `__func__` (and `__FILE__`, the source file name) give the current position, which is how logging and `assert` report where they were called ([[fn:assert]]).',
      code: `#include <stdio.h>

#define SHOW(expr) printf("line %d: %s = %d\\n", __LINE__, #expr, (expr))
#define MAKE_GETTER(field) static int get_##field(void) { return field; }

static int width = 640, height = 480;
MAKE_GETTER(width)
MAKE_GETTER(height)

int main(void)
{
    int a = 6, b = 7;
    SHOW(a * b + 1);
    SHOW(get_width() / get_height());
    printf("in function %s\\n", __func__);
    return 0;
}` },

    { t: 'sub', text: 'Variadic macros' },
    { t: 'p', text: 'A macro can take a variable number of arguments: `...` in the parameter list, and `__VA_ARGS__` in the body for whatever was passed there. The usual use is a logging wrapper around `printf` ([[varargs]] explains how functions such as `printf` accept any number of arguments).' },
    { t: 'example', id: 'pp-macros-3', title: 'A logging macro with any number of arguments', explain: '`__VA_ARGS__` is replaced by every argument after the format, commas included. `__func__` is not a macro but a variable the compiler provides in every function.',
      code: `#include <stdio.h>

#define LOG(fmt, ...) fprintf(stdout, "[%s:%d] " fmt "\\n", __func__, __LINE__, __VA_ARGS__)

static int area(int w, int h)
{
    LOG("w=%d h=%d", w, h);
    return w * h;
}

int main(void)
{
    LOG("start, %d arguments", 1);
    int a = area(4, 5);
    LOG("area=%d, %s", a, a > 10 ? "large" : "small");
    return 0;
}` },
    { t: 'sub', text: 'Predefined macros, #error and #line' },
    { t: 'table', head: ['Name', 'Expands to'], rows: [
      ['`__FILE__`, `__LINE__`', 'the current source file name (a string) and line number'],
      ['`__DATE__`, `__TIME__`', 'when the file was compiled, as strings: `"Dec 23 2026"`, `"14:05:09"`'],
      ['`__STDC_VERSION__`', '`201710L` when compiling as C17 (`201112L` for C11)'],
      ['`__STDC__`', '1 on a conforming compiler'],
      ['`__GNUC__`, `__linux__`, `__x86_64__`', 'compiler- and platform-specific: gcc version, operating system, processor'],
    ] },
    { t: 'p', text: '`#error "message"` stops compilation with the message: useful to reject an unsupported configuration (`#if INT_MAX < 2147483647` … `#error "needs 32-bit int"`). `#line 100 "parser.y"` changes what `__LINE__` and `__FILE__` report from the next line on; code generators such as yacc use it so that errors point at the original grammar file rather than the generated C.' },

    /* ───────────────────────── conditional ───────────────────────── */
    { t: 'h', slug: 'conditional-compilation', text: 'Conditional compilation', id: 'conditional-compilation' },
    { t: 'table', head: ['Directive', 'Keeps the following lines if'], rows: [
      ['`#if expr`', 'the integer constant expression is non-zero (macros are expanded; unknown names count as 0)'],
      ['`#ifdef NAME` / `#if defined(NAME)`', 'NAME is defined as a macro'],
      ['`#ifndef NAME`', 'NAME is not defined'],
      ['`#elif expr`, `#else`, `#endif`', 'the usual chain; every `#if` needs an `#endif`'],
      ['`#error "text"`', 'stops compilation with the message'],
    ] },
    { t: 'p', text: 'Excluded lines are deleted before compilation: they cost nothing at run time and need not even compile. Macros can be defined on the command line with `-DNAME` or `-DNAME=value`, so the same source builds a debug and a release version. Compilers predefine macros describing the platform, for example `__linux__`, `__x86_64__`, `__GNUC__` and `__STDC_VERSION__` (201710L for C17).' },
    { t: 'expand', id: 'pp-expand-cond', title: 'Debug code that disappears', flags: '-DLEVEL=2',
      explain: 'Built with `-DLEVEL=2` and without `DEBUG`: the `#ifdef DEBUG` block is removed entirely, and the `#if LEVEL` chain keeps only one line.',
      code: `#ifdef DEBUG
#define LOG(msg) fprintf(stderr, "debug: %s\\n", msg)
#else
#define LOG(msg) ((void)0)
#endif

#if LEVEL >= 3
const char *mode = "verbose";
#elif LEVEL == 2
const char *mode = "normal";
#else
const char *mode = "quiet";
#endif

void start(void) { LOG("starting"); }` },
    { t: 'sub', text: 'Include guards', id: 'include-guards' },
    { t: 'p', text: 'A header can end up included twice in one file, directly or through other headers. Most declarations may be repeated, but a structure or enum definition may not. **Include guards** make the second inclusion empty:' },
    { t: 'code', code: `#ifndef GEOMETRY_H
#define GEOMETRY_H

struct point { double x, y; };
double distance(struct point a, struct point b);

#endif /* GEOMETRY_H */`, caption: 'geometry.h' },
    { t: 'p', text: 'The first time, `GEOMETRY_H` is undefined, so the contents are kept and the macro gets defined; every later inclusion finds it defined and skips everything up to `#endif`. Many compilers also accept the non-standard but widespread `#pragma once` for the same effect.' },

    /* ───────────────────────── multiple files ───────────────────────── */
    { t: 'h', slug: 'splitting-a-program-into-files', text: 'Splitting a program into files', id: 'multiple-files' },
    { t: 'p', text: 'A program of a few thousand lines in one file is hard to navigate, slow to rebuild and impossible to share between programs. C programs are therefore split into **modules**, each made of two files:' },
    { t: 'table', head: ['File', 'Contains', 'Included by'], rows: [
      ['`module.h` (the interface)', 'include guard; `#include`s it needs; macros; type definitions; function prototypes; `extern` declarations of shared variables', 'every file that uses the module, and `module.c` itself'],
      ['`module.c` (the implementation)', 'the function definitions; the definitions of shared variables; `static` helpers and data private to the module', 'nobody: it is compiled, not included'],
    ] },
    { t: 'p', text: 'Rule of thumb: **declarations in headers, definitions in exactly one `.c` file.** A definition in a header (a function body, or `int count = 0;`) would be compiled into every file that includes it, and the linker would report "multiple definition".' },
    { t: 'files', id: 'pp-files-geometry', title: 'A program in three files',
      explain: '`main.c` knows only what `geometry.h` declares. `geometry.c` includes its own header so the compiler checks that the definitions match the prototypes. `square` is `static`: private to `geometry.c`.',
      files: [
        { name: 'main.c', code: `#include <stdio.h>
#include "geometry.h"

int main(void)
{
    struct point a = { 0, 0 }, b = { 3, 4 };
    printf("distance %.1f\\n", distance(a, b));
    printf("%d points measured\\n", points_measured);
    return 0;
}` },
        { name: 'geometry.h', code: `#ifndef GEOMETRY_H
#define GEOMETRY_H

struct point {
    double x, y;
};

double distance(struct point a, struct point b);

extern int points_measured;    /* declared here, defined in geometry.c */

#endif` },
        { name: 'geometry.c', code: `#include <math.h>
#include "geometry.h"

int points_measured = 0;       /* the one definition */

static double square(double v) /* private helper */
{
    return v * v;
}

double distance(struct point a, struct point b)
{
    points_measured += 2;
    return sqrt(square(b.x - a.x) + square(b.y - a.y));
}` },
      ] },
    { t: 'sub', text: '#include "…" versus #include <…>, and include paths' },
    { t: 'p', text: '`#include "geometry.h"` searches the directory of the including file first, then the system directories; `#include <stdio.h>` searches only the system directories. `-I dir` adds a directory to both searches: a project with headers in `include/` is built with `gcc -I include src/*.c`. Use quotes for your own headers and angle brackets for the library\'s. `gcc -v` lists the directories it searches.' },
    { t: 'sub', text: 'The whole build, file by file' },
    { t: 'p', text: 'Each stage was explained in the first lesson ([[compilation-pipeline]]); with several files it runs once per `.c` file up to the object file, and once for the whole program at the link step:' },
    { t: 'table', head: ['Stage', 'Command', 'Input → output'], rows: [
      ['preprocess', '`gcc -E main.c -o main.i`', '`main.c` + `geometry.h` + `stdio.h` → one expanded file'],
      ['compile', '`gcc -S main.i -o main.s`', 'C → assembly for the processor'],
      ['assemble', '`gcc -c main.s -o main.o`', 'assembly → object file (machine code with unresolved names)'],
      ['(same for geometry.c)', '`gcc -c geometry.c`', '→ `geometry.o`'],
      ['link', '`gcc main.o geometry.o -o prog -lm`', 'object files + C library + maths library → executable ([[linking]])'],
      ['execute', '`./prog`', 'the loader maps the executable into memory and calls `main` via the startup code'],
    ] },

    /* ───────────────────────── linkage ───────────────────────── */
    { t: 'h', slug: 'extern-static-and-linking', text: 'extern, static and linking', id: 'linkage' },
    { t: 'p', text: 'When files are compiled separately, each one is a **translation unit**: the compiler sees one `.c` file plus everything it includes, and nothing else. Names that must be shared across files have **external linkage**; the linker matches each use with exactly one definition ([[linking]]).' },
    { t: 'table', head: ['At file scope', 'Linkage', 'Meaning'], rows: [
      ['`int count = 0;`', 'external', 'defines a variable other files may use'],
      ['`extern int count;`', 'external', 'declares it; the definition is elsewhere ([[kw:extern]])'],
      ['`static int count = 0;`', 'internal', 'private to this file; another file may have its own `count` ([[kw:static]])'],
      ['`double area(double);`', 'external', 'functions are external unless marked `static`'],
      ['`static double helper(double);`', 'internal', 'a private helper'],
    ] },
    { t: 'p', text: 'Make everything `static` that does not need to be visible outside its file. It prevents name clashes between modules, documents the module\'s interface, and lets the compiler optimise more aggressively.' },
    { t: 'p', text: 'The exact linkage rules, every meaning of `static`, and how linkage differs from scope and storage duration are in [[linkage-kinds]] and [[static-contexts]]. Tentative definitions, which explain why `int count;` in two files fails to link, are in [[tentative-definitions]].' },
    { t: 'table', head: ['Linker error', 'Usual cause'], rows: [
      ['`undefined reference to \'distance\'`', 'the `.c` file defining it was not compiled into the program, or the name or parameters differ'],
      ['`undefined reference to \'sqrt\'`', 'a library was not linked: add `-lm`'],
      ['`multiple definition of \'count\'`', 'a variable or function was defined in a header, or in two `.c` files'],
    ] },

    /* ───────────────────────── building ───────────────────────── */
    { t: 'h', slug: 'building-with-gcc-and-make', text: 'Building with gcc and make', id: 'make' },
    { t: 'code', code: `gcc -std=c17 -Wall -Wextra -c main.c          # -> main.o
gcc -std=c17 -Wall -Wextra -c geometry.c      # -> geometry.o
gcc main.o geometry.o -o prog -lm             # link`, caption: 'Separate compilation by hand' },
    { t: 'p', text: '`-c` compiles one file into an **object file** without linking. After a change to `geometry.c`, only that file needs recompiling, then relinking; in a project with hundreds of files this saves minutes. Doing that bookkeeping by hand is error-prone, so projects use a build tool. The classic is **make**, which reads rules from a file called `Makefile`:' },
    { t: 'code', code: `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -g

prog: main.o geometry.o
	$(CC) main.o geometry.o -o prog -lm

main.o: main.c geometry.h
	$(CC) $(CFLAGS) -c main.c

geometry.o: geometry.c geometry.h
	$(CC) $(CFLAGS) -c geometry.c

clean:
	rm -f prog *.o`, caption: 'Makefile (each command line starts with a tab)' },
    { t: 'p', text: 'Each rule says: to make the **target** (left of `:`), these **prerequisites** must exist, and if any of them is newer than the target, run the command. `make` rebuilds exactly what is out of date: edit `geometry.h` and both object files are recompiled; edit `main.c` and only `main.o` is. Larger projects generate Makefiles with CMake, Meson or autotools, but the idea is the same.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'preprocessor-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'pp-ex-macro', kind: 'fix', title: 'A macro that computes the wrong thing',
      task: 'The program reads a width, a height and a length in centimetres, and prints the rectangle\'s area and perimeter and the length in inches, as `area A, perimeter P, C cm = I in` (inches with 2 decimals). For `10 5 3` it must print `area 50, perimeter 30, 3 cm = 1.18 in`. The macros are missing parentheses, so the arguments `w + 0`, `h` and `cm + 0` combine wrongly. Fix the macro definitions only, not `main`. If the input is not three numbers, the program prints `invalid input`.',
      starter: `#include <stdio.h>

#define AREA(w, h) w * h
#define PERIMETER(w, h) 2 * w + h
#define CM_TO_IN(cm) cm / 2.54

int main(void)
{
    int w, h, cm;
    if (scanf("%d %d %d", &w, &h, &cm) != 3) {
        printf("invalid input\\n");
        return 1;
    }
    printf("area %d, perimeter %d, %d cm = %.2f in\\n", AREA(w + 0, h), PERIMETER(w, h), cm, CM_TO_IN(cm + 0));
    return 0;
}`,
      solution: `#include <stdio.h>

#define AREA(w, h) ((w) * (h))
#define PERIMETER(w, h) (2 * ((w) + (h)))
#define CM_TO_IN(cm) ((cm) / 2.54)

int main(void)
{
    int w, h, cm;
    if (scanf("%d %d %d", &w, &h, &cm) != 3) {
        printf("invalid input\\n");
        return 1;
    }
    printf("area %d, perimeter %d, %d cm = %.2f in\\n", AREA(w + 0, h), PERIMETER(w, h), cm, CM_TO_IN(cm + 0));
    return 0;
}`,
      tests: [{ stdin: '10 5 3\n' }, { stdin: '1 1 0\n', label: 'smallest rectangle, zero length' }, { stdin: '7 0 254\n', label: 'zero height' }, { stdin: '-2 3 -5\n', label: 'negative values' }, { stdin: 'ten 5 3\n', label: 'not a number' }],
      hints: ['Write out what `AREA(w + 0, h)` and `CM_TO_IN(cm + 0)` become after replacement.', 'Parenthesise each parameter and the whole body.'] },
    { t: 'exercise', id: 'pp-ex-debug', kind: 'complete', title: 'A debug macro you can switch off',
      task: 'The program reads a whole number n (0 to 1000) and prints the sum 1 + 2 + … + n. Complete the `#ifdef VERBOSE` block so that `TRACE(x)` prints `trace: x = VALUE` (using `#x` and `%ld`) when `VERBOSE` is defined, and does nothing otherwise. `VERBOSE` is defined at the top, so for input `5` the output is `trace: n = 5`, `trace: total = 15` and then `sum 15`. Invalid or out-of-range input prints `invalid input`.',
      starter: `#include <stdio.h>

#define VERBOSE

#ifdef VERBOSE
#define TRACE(x) /* TODO */
#else
#define TRACE(x) ((void)0)
#endif

int main(void)
{
    long n;
    if (scanf("%ld", &n) != 1 || n < 0 || n > 1000) {
        printf("invalid input\\n");
        return 1;
    }
    TRACE(n);
    long total = 0;
    for (long i = 1; i <= n; i++)
        total += i;
    TRACE(total);
    printf("sum %ld\\n", total);
    return 0;
}`,
      solution: `#include <stdio.h>

#define VERBOSE

#ifdef VERBOSE
#define TRACE(x) printf("trace: %s = %ld\\n", #x, (long)(x))
#else
#define TRACE(x) ((void)0)
#endif

int main(void)
{
    long n;
    if (scanf("%ld", &n) != 1 || n < 0 || n > 1000) {
        printf("invalid input\\n");
        return 1;
    }
    TRACE(n);
    long total = 0;
    for (long i = 1; i <= n; i++)
        total += i;
    TRACE(total);
    printf("sum %ld\\n", total);
    return 0;
}`,
      tests: [{ stdin: '5\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '1000\n', label: 'largest allowed' }, { stdin: '1001\n', label: 'out of range' }, { stdin: '\n', label: 'empty input' }],
      hints: ['`#x` turns the argument text into a string literal.', 'Cast the value to `long` so `%ld` is right for any integer argument.'] },
    { t: 'exercise', id: 'pp-ex-inline', kind: 'modify', level: 'medium', title: 'Turn a MAX macro into an inline function',
      task: 'The program clamps six values from `next_value()` to at least 0 and should print `clamped: 4 0 7 0 3 0` and then `next_value called 6 times`. Because `MAX` is a macro, its argument `next_value()` appears twice in the expansion and is called twice whenever it wins the comparison, so values are skipped and the count is wrong. Replace the macro with a `static inline int max_int(int a, int b)` function and use it in `main`.',
      starter: `#include <stdio.h>

#define MAX(a, b) ((a) > (b) ? (a) : (b))

static const int data[] = { 4, -2, 7, -5, 3, -1 };
static int pos = 0, calls = 0;

static int next_value(void)
{
    calls++;
    return data[pos++ % 6];
}

int main(void)
{
    printf("clamped:");
    for (int i = 0; i < 6; i++)
        printf(" %d", MAX(next_value(), 0));
    printf("\\nnext_value called %d times\\n", calls);
    return 0;
}`,
      solution: `#include <stdio.h>

static inline int max_int(int a, int b)
{
    return a > b ? a : b;
}

static const int data[] = { 4, -2, 7, -5, 3, -1 };
static int pos = 0, calls = 0;

static int next_value(void)
{
    calls++;
    return data[pos++ % 6];
}

int main(void)
{
    printf("clamped:");
    for (int i = 0; i < 6; i++)
        printf(" %d", max_int(next_value(), 0));
    printf("\\nnext_value called %d times\\n", calls);
    return 0;
}`,
      tests: [{}, { stdin: '3 0', fn: true, label: 'max_int(3, 0)' }, { stdin: '-5 0', fn: true, label: 'max_int(-5, 0)' }, { stdin: '-2 -7', fn: true, label: 'max_int(-2, -7)' }, { stdin: '4 4', fn: true, label: 'max_int(4, 4)' }, { stdin: '-2147483648 2147483647', fn: true, label: 'max_int(INT_MIN, INT_MAX)' }],
      harness: `#include <stdio.h>
int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) return 2;
    printf("max_int(%d, %d) = %d\\n", a, b, max_int(a, b));
    return 0;
}
`,
      hints: ['Expand `MAX(next_value(), 0)` by hand: how many times does `next_value()` appear?', 'A function evaluates each argument exactly once before the call; `static inline` lets the compiler substitute the body just as cheaply.'],
      explain: 'Function arguments are evaluated once, so each call of `next_value()` produces one value. The macro pasted the call text twice, which doubled the side effect when the value was positive.' },
    { t: 'exercise', id: 'pp-ex-xmacro', kind: 'write', level: 'medium', title: 'Generate an enum and its name table from one X-macro list',
      task: '`STATUS_LIST(X)` calls `X(name, code)` once per status. Use it (do not repeat the names) to generate `enum status { ST_OK, ST_NOT_FOUND, …, ST_COUNT }`, a table of the names as strings (with `#name`) and a table of the codes. The program prints `4 statuses`, then reads whole numbers until the end of input or a non-number, and for each prints `CODE NAME` if a status has that code, otherwise `CODE unknown`. For `404` it prints `404 NOT_FOUND`.',
      starter: `#include <stdio.h>

#define STATUS_LIST(X) \\
    X(OK, 200)         \\
    X(NOT_FOUND, 404)  \\
    X(FORBIDDEN, 403)  \\
    X(SERVER_ERROR, 500)

/* TODO: the enum, the name table and the code table, all built from STATUS_LIST */

int main(void)
{
    /* TODO */
    return 0;
}`,
      solution: `#include <stdio.h>

#define STATUS_LIST(X) \\
    X(OK, 200)         \\
    X(NOT_FOUND, 404)  \\
    X(FORBIDDEN, 403)  \\
    X(SERVER_ERROR, 500)

#define AS_ENUM(name, code) ST_##name,
#define AS_NAME(name, code) #name,
#define AS_CODE(name, code) code,

enum status { STATUS_LIST(AS_ENUM) ST_COUNT };

static const char *status_name[ST_COUNT] = { STATUS_LIST(AS_NAME) };
static const int status_code[ST_COUNT] = { STATUS_LIST(AS_CODE) };

int main(void)
{
    printf("%d statuses\\n", ST_COUNT);
    int c;
    while (scanf("%d", &c) == 1) {
        int i = 0;
        while (i < ST_COUNT && status_code[i] != c)
            i++;
        if (i < ST_COUNT)
            printf("%d %s\\n", c, status_name[i]);
        else
            printf("%d unknown\\n", c);
    }
    return 0;
}`,
      tests: [{ stdin: '404\n200\n', label: 'known codes' }, { stdin: '418\n', label: 'unknown code' }, { stdin: '', label: 'no input' }, { stdin: '500 403 x 200\n', label: 'stops at a non-number' },
        { stdin: '0 -404 201 404 404', label: 'zero, negative, near miss, a repeated code, no final newline' }],
      requires: [
        { pattern: 'STATUS_LIST\\s*\\(\\s*\\w+\\s*\\)', min: 3, message: 'Expand `STATUS_LIST` with your own X macros to generate the enum and the tables, instead of repeating the names.' },
        { pattern: '[^#]#\\s*[A-Za-z_]\\w*\\s*[,}]', message: 'Build the name table with the `#` operator (`#name`), not by typing the strings.' },
      ],
      hints: ['Define a small macro such as `#define AS_NAME(name, code) #name,` and write `STATUS_LIST(AS_NAME)` inside the braces of an array.', '`ST_##name` pastes `ST_` and the name into one identifier; putting `ST_COUNT` last gives the number of statuses.'],
      explain: 'Each table is the same list expanded with a different `X`, so adding a status to `STATUS_LIST` updates the enum, the names and the codes together and they can never get out of step.' },
    { t: 'exercise', id: 'pp-ex-config', kind: 'write', level: 'hard', title: 'Compile-time configuration with #if and #ifdef',
      task: 'Two build switches are defined at the top, as `-DMODE=2 -DVERBOSE` would on the command line: `MODE` (1: count and sum, 2: also the mean, 3: also the largest value) and `VERBOSE`. Use `#if`/`#ifdef`, not run-time `if`, so that code for disabled features is not compiled, and stop the build with `#error` if `MODE` is not 1, 2 or 3. The program prints `config: mode MODE, verbose` (or `quiet` when `VERBOSE` is not defined), then reads whole numbers until the end of input or a non-number. With `VERBOSE` it prints `read X` for each one. Then it prints `count N, sum S`; from mode 2 on, `mean M` (2 decimals, or `mean -` when there are no numbers); in mode 3, `max X` (or `max -`). Keep `MODE 2` and `VERBOSE` as given when you submit.',
      starter: `#include <stdio.h>

#define MODE 2      /* 1: count and sum, 2: also the mean, 3: also the largest */
#define VERBOSE     /* remove this line for quiet output */

int main(void)
{
    /* TODO */
    return 0;
}`,
      solution: `#include <stdio.h>

#define MODE 2      /* 1: count and sum, 2: also the mean, 3: also the largest */
#define VERBOSE     /* remove this line for quiet output */

#if MODE < 1 || MODE > 3
#error "MODE must be 1, 2 or 3"
#endif

#ifdef VERBOSE
#define OUTPUT_NAME "verbose"
#else
#define OUTPUT_NAME "quiet"
#endif

int main(void)
{
    printf("config: mode %d, %s\\n", MODE, OUTPUT_NAME);
    long sum = 0;
    int count = 0, x;
#if MODE >= 3
    int max = 0;
#endif
    while (scanf("%d", &x) == 1) {
#ifdef VERBOSE
        printf("read %d\\n", x);
#endif
#if MODE >= 3
        if (count == 0 || x > max)
            max = x;
#endif
        sum += x;
        count++;
    }
    printf("count %d, sum %ld\\n", count, sum);
#if MODE >= 2
    if (count > 0)
        printf("mean %.2f\\n", (double)sum / count);
    else
        printf("mean -\\n");
#endif
#if MODE >= 3
    if (count > 0)
        printf("max %d\\n", max);
    else
        printf("max -\\n");
#endif
    return 0;
}`,
      tests: [{ stdin: '4 9 2\n', label: 'three numbers' }, { stdin: '', label: 'no numbers' }, { stdin: '7\n', label: 'one number' }, { stdin: '-3 -6\n', label: 'negative mean' }, { stdin: '5 x 6\n', label: 'stops at a non-number' }],
      hints: ['`#if MODE >= 2` … `#endif` around the mean code removes it entirely in mode 1; `#ifdef VERBOSE` does the same for the `read` lines.', 'Choose the word `verbose`/`quiet` with `#ifdef VERBOSE` / `#else` defining a string macro.', 'Try changing `MODE` to 3 or 4 and deleting the `VERBOSE` line to check every branch before you submit.'],
      explain: 'The preprocessor removes the disabled branches before compilation, so a mode-1 build contains no mean or max code at all, and an impossible `MODE` stops the build with a clear `#error` message.' },
    { t: 'quiz', id: 'pp-assessment', title: 'Preprocessor and multiple files: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#define TWICE(x) x + x
int main(void) { printf("%d\\n", 3 * TWICE(2)); return 0; }`, options: ['8', '12', '10'], answer: 0, why: 'It expands to `3 * 2 + 2`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#define MAX(a, b) ((a) > (b) ? (a) : (b))
int main(void)
{
    int i = 5, j = 3;
    int m = MAX(i++, j);
    printf("%d %d\\n", m, i);
    return 0;
}`, options: ['6 7', '5 6', '6 6', '5 7'], answer: 0, why: '`i++` appears twice in the expansion: once in the test (5 > 3, i becomes 6) and once in the chosen arm (value 6, i becomes 7).' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#define LEVEL 2
int main(void)
{
#if LEVEL > 1
    printf("high\\n");
#else
    printf("low\\n");
#endif
    return 0;
}`, options: ['high', 'low', 'high and low'], answer: 0, why: '`#if` is evaluated by the preprocessor; only one branch reaches the compiler.' },
      { q: 'Where does `int counter = 0;` (shared by several files) belong?', options: ['in exactly one .c file, with `extern int counter;` in the header', 'in the header, so every file sees it', 'in every .c file that uses it', 'in a #define'], answer: 0, why: 'A definition in a header is repeated in every file that includes it, giving "multiple definition" at link time.' },
      { q: 'The linker reports `undefined reference to \'parse_line\'`. Most likely?', options: ['the .c file that defines parse_line was not compiled into the program', 'the header has no include guard', 'parse_line is not declared', 'a missing semicolon'], answer: 0, why: 'A missing declaration is a compiler error; an undefined reference means the linker found no definition.' },
      { q: 'What does `static` mean on a function defined at file scope?', options: ['it is visible only inside its own .c file', 'it keeps its local variables between calls', 'it is inlined', 'it can be called before main'], answer: 0, why: '`static` at file scope gives internal linkage.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#define SHOW(x) printf(#x " = %d\\n", (x))
int main(void)
{
    SHOW(2 + 3 * 4);
    return 0;
}`, options: ['2 + 3 * 4 = 14', 'x = 14', '2 + 3 * 4 = 20', '14 = 14'], answer: 0, why: '`#x` turns the argument text into the string `"2 + 3 * 4"`, which is joined with the adjacent literal; `(x)` is the value, 14.', wrong: ['', '`#x` is replaced by the argument, not by the parameter name.', 'The expression is evaluated with normal precedence: multiplication first.', '`#x` gives the text of the argument, not its value.'] },
      { q: 'A file contains `#define DEBUG 0` and later `#ifdef DEBUG` … `#endif`. Is the code between them compiled?', options: ['yes: `#ifdef` only asks whether DEBUG is defined, not what its value is', 'no: DEBUG is 0, so the test is false', 'only when compiled with `-O0`', 'it is a compile error to test a macro defined as 0'], answer: 0, why: 'To switch on the value, write `#if DEBUG`; to switch on existence, use `#ifdef` and remove the `#define` (or use `-DDEBUG`).', wrong: ['', 'That is what `#if DEBUG` would do; `#ifdef` ignores the value.', 'Optimisation flags do not affect preprocessing.', 'Testing any defined macro with `#ifdef` is valid.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Cpu', title: 'Portability', text: '`#ifdef _WIN32` / `__linux__` selects platform code; the Linux kernel builds for over twenty architectures from one tree.' },
      { icon: 'Settings', title: 'Build configuration', text: 'Feature switches such as `CONFIG_IPV6` decide at build time which parts of a program are compiled in.' },
      { icon: 'Bug', title: 'Logging and assertions', text: '`assert` and logging macros record `__FILE__` and `__LINE__` and vanish in release builds with `-DNDEBUG`.' },
      { icon: 'Boxes', title: 'Libraries', text: 'Every library is a header (the interface) plus compiled code (the implementation), exactly the module pattern.' },
      { icon: 'Hammer', title: 'Build systems', text: 'make, CMake and Ninja rebuild only what changed in projects with thousands of files.' },
      { icon: 'Router', title: 'Network operating systems', text: 'Large C code bases such as the FRRouting routing daemons and the Linux kernel are split into hundreds of modules, each with its own header.' },
    ] },
  ],
};
