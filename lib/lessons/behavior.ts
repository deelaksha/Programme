import type { Lesson } from '../lessons';

const CATEGORIES = ['Defined behavior', 'Undefined behavior', 'Unspecified behavior', 'Implementation-defined behavior', 'Constraint violation'];

export const lesson: Lesson = {
  id: 'behavior',
  group: 'C in depth',
  title: 'Defined, undefined and unspecified behavior',
  icon: 'TriangleAlert',
  color: '#c92a2a',
  tagline: 'What the C standard promises, what it leaves to the compiler, and what it does not define at all: the categories, the classic mistakes in each, and the tools that catch them.',
  minutes: 60,
  keyPoints: [
    'The standard sorts every construct into a category: **defined** (one result), **implementation-defined** (one result, chosen and documented by the compiler), **unspecified** (one of several allowed results, not documented), **undefined** (no requirements at all) and **constraint violations** (the compiler must issue a diagnostic).',
    'Undefined behavior is not "some random value": the whole program has no meaning. The compiler may assume it never happens and optimise on that assumption, so an observed result today proves nothing.',
    'Common undefined behavior: signed overflow, division by zero, shifting by a negative count or by the width or more, reading an uninitialised local, out-of-bounds access, using a pointer after `free` or after its object ended, freeing twice, modifying a string literal, overlapping `memcpy`, a wrong `printf` conversion, and two unsequenced changes to one object (`i = i++`).',
    'Unsigned arithmetic wraps modulo 2ⁿ: that is defined. Converting an out-of-range value to a **signed** type is implementation-defined.',
    'Compilation errors, runtime errors and logical errors describe *when* a mistake shows up; the categories describe *what the standard says*. A program can compile cleanly, run without crashing and still contain undefined behavior.',
    'Use `-Wall -Wextra`, `-fsanitize=undefined` and `-fsanitize=address` while developing: they find many cases, but not all of them, so write code whose every operation is defined.',
  ],
  blocks: [
    { t: 'p', text: 'Most of the time a C program does exactly what its source says. But the C standard deliberately leaves some situations open: it tells the compiler "here you may choose", "here you must choose and tell the user", or "here anything at all may happen". Knowing which is which is what separates a program that happens to work on your machine from one that is correct.' },
    { t: 'p', text: 'This lesson collects the rules in one place. Several of the individual mistakes already have a home elsewhere in the course: [[signed-overflow]], [[unsigned-wraparound]], [[division-by-zero]], [[incdec-ub]], [[memory-bugs]] and [[pointer-bugs]]. Here they are put side by side, classified, and contrasted with a version that is well defined.' },
    { t: 'note', tone: 'warn', title: 'No "observed result" in this lesson is a promise', text: 'When a program has undefined behavior, whatever it printed on one run, with one compiler and one set of flags, is not the answer. This lesson therefore never shows such output as a result. It shows the diagnosis of a tool (a warning, an UndefinedBehaviorSanitizer or AddressSanitizer report) and then a corrected program whose output is guaranteed.' },

    /* ───────────────────────── categories ───────────────────────── */
    { t: 'h', slug: 'the-categories-of-behavior', text: 'The categories of behavior', id: 'behavior-categories' },
    { t: 'p', text: 'The C standard (C17, clause 3.4 and Annex J) uses precise words. Each answers one question: **does the standard fix the result, and who decides it if not?**' },
    { t: 'table', head: ['Category', 'What the standard says', 'Who decides', 'Documented?', 'Example'], rows: [
      ['Defined', 'exactly one result', 'the standard', 'yes, in the standard', '`7 / 2` is 3; `UINT_MAX + 1u` is 0'],
      ['Implementation-defined', 'one result, chosen by the implementation', 'the compiler and library', '**yes**, the implementation must document it', '`sizeof(int)`, `-8 >> 1`, whether plain `char` is signed'],
      ['Unspecified', 'one of several allowed results', 'the compiler, possibly differently each time', 'no', 'which of `f()` and `g()` runs first in `f() + g()`'],
      ['Undefined', '**no requirements** at all', 'nobody', 'no', '`INT_MAX + 1`, `a[10]` on `int a[10]`, `i = i++`'],
      ['Constraint violation', 'the code breaks a rule in a *Constraints* paragraph', 'the compiler must issue a **diagnostic**', 'yes', '`10 = a;`, assigning to a `const` object'],
      ['Locale-specific', 'depends on the current locale', 'the locale', 'yes', 'whether `isalpha(\'é\')` is true (see [[hdr:locale-h]])'],
    ] },
    { t: 'sub', text: 'Three more words you will hear' },
    { t: 'p', text: 'The standard\'s categories describe *what the language promises*. Programmers also sort mistakes by *when they show up*. The two classifications are independent: the same undefined behavior may show up at compile time (a warning), at run time (a crash) or never (a silently wrong answer).' },
    { t: 'table', head: ['Kind of error', 'When you notice it', 'Example', 'Standard category'], rows: [
      ['Compilation error', 'the compiler refuses to build the program', 'missing `;`, `10 = a;`, an undeclared name', 'syntax rule or constraint violation'],
      ['Runtime error', 'while the program runs', 'a file that does not exist, bad user input, `malloc` returning `NULL`', 'usually **defined**: the program must check and handle it'],
      ['Crash', 'while the program runs, and it stops', 'segmentation fault on a NULL dereference', 'usually the *visible effect* of undefined behavior'],
      ['Logical error', 'only when you check the result', '`sum / n` with integers when you wanted 2.5', '**defined**: the program does exactly what you wrote'],
    ] },
    { t: 'p', text: 'The debugging lesson explains how to find each kind ([[error-kinds]]). The rest of this page shows the two kinds that are *defined* behavior: a runtime error that the program handles, and a logical error.' },
    { t: 'example', id: 'behavior-runtime-vs-logic', title: 'A runtime error handled, and a logical error fixed', explain: 'The first input line is `7 0`. Dividing by zero would be undefined, so the program checks first: that is a **runtime error** detected and reported, and the behavior stays defined. The second line is `5 2` and the program prints the average two ways. `(a + b) / 2` uses integer division and prints 3: no rule is broken, the program does exactly what it says, but if you wanted 3.5 this is a **logical error**. Converting one operand to `double` gives 3.5 ([[integer-division]]).',
      code: `#include <stdio.h>

int main(void)
{
    int a, b;

    if (scanf("%d %d", &a, &b) != 2)
        return 1;
    if (b == 0)
        printf("cannot divide %d by zero\\n", a);     /* runtime error, handled */
    else
        printf("%d / %d = %d\\n", a, b, a / b);

    if (scanf("%d %d", &a, &b) != 2)
        return 1;
    printf("integer average: %d\\n", (a + b) / 2);          /* logical error? */
    printf("real average:    %.1f\\n", (a + b) / 2.0);
    return 0;
}
`, stdin: '7 0\n5 2\n', tryThis: ['Change the first line to `7 2`.', 'Change `2.0` back to `2` and see the "real" average lose its fraction.'] },

    /* ───────────────────────── constraint violations ───────────────────────── */
    { t: 'h', slug: 'constraint-violations-and-compilation-errors', text: 'Constraint violations and compilation errors', id: 'constraint-violations' },
    { t: 'p', text: 'Many sections of the standard have a paragraph headed **Constraints**: rules that a program must follow, and that the compiler can check by reading the source. Assigning to something that is not a modifiable object ([[lvalue-basics]]), assigning to a `const` object, or initialising a pointer with an integer are constraint violations. So is any syntax error.' },
    { t: 'p', text: 'For a constraint violation the standard requires only one thing: **at least one diagnostic message**. It does not say whether that message is an error or a warning, or whether a program is still produced. gcc turns most of them into errors, but a few, for historical reasons, into warnings only. Never ignore those warnings: the program that gcc then builds has no meaning under the standard.' },
    { t: 'tool', id: 'behavior-tool-constraints', tool: 'warnings', title: 'Three constraint violations, as gcc reports them',
      explain: 'Line 8 assigns to the constant `10`, which is not an object: an **error**. Line 9 assigns to a `const` variable: an **error**. Line 7 initialises an `int *` with the integer 5: also a constraint violation, but gcc 13 reports it only as a **warning** (`-Wint-conversion`; gcc 14 made it an error). Because there were errors, no program was produced.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 1;
    const int limit = 10;
    int *p = 5;          /* an int is not a pointer */
    10 = a;              /* 10 is not an object */
    limit = 20;          /* limit is const */
    printf("%d %d\\n", a, *p);
    return 0;
}
` },
    { t: 'p', text: 'Contrast this with undefined behavior: the compiler is **not** required to say anything about it. `int x = INT_MAX; x++;` compiles without a single warning, because whether it overflows depends on values known only at run time.' },

    /* ───────────────────────── undefined ───────────────────────── */
    { t: 'h', slug: 'undefined-behavior', text: 'Undefined behavior', id: 'undefined-behavior' },
    { t: 'p', text: '**Undefined behavior** (UB) is "behavior, upon use of a nonportable or erroneous program construct or of erroneous data, for which this International Standard imposes no requirements" (C17 3.4.3). *No requirements* means exactly that: the program may crash, print a plausible value, print nonsense, skip code, or behave differently tomorrow.' },
    { t: 'sub', text: 'Why C has undefined behavior at all' },
    { t: 'list', items: [
      '**Speed on every machine.** Checking every array index, every addition and every pointer would cost time on every operation. C leaves the checks to the programmer.',
      '**Different hardware.** On one CPU, dividing by zero traps; on another it returns 0. On some, signed overflow saturates. Leaving it undefined lets each compiler use the machine\'s own instruction.',
      '**Optimisation.** Because UB "cannot happen" in a correct program, the compiler may assume it does not. Knowing that `i + 1 > i` for a signed `i`, it can simplify loops.',
    ] },
    { t: 'sub', text: 'Why "it worked when I tried it" means nothing' },
    { t: 'p', text: 'The optimiser reasons from the assumption that your program has no UB. A check written *after* the UB has happened can be removed entirely, because in a program without UB the check is always false:' },
    { t: 'code', code: `int add_checked(int a, int b)
{
    int sum = a + b;          /* UB if the true sum does not fit in an int */
    if (b > 0 && sum < a)     /* "cannot happen" without UB: may be deleted */
        return -1;
    return sum;
}`, caption: 'This check may vanish when optimising (-O2). The correct check is made before the addition: see the next page.' },
    { t: 'p', text: 'So the right question is never "what does it print?" but "is every operation defined for every input?". The pages that follow go through the most common sources of UB. Each one shows how a tool diagnoses it and how to write the defined version.' },
    { t: 'note', tone: 'info', title: 'Tools that find undefined behavior', text: '`-Wall -Wextra` find some cases while compiling. `-fsanitize=undefined` (UBSan) adds run-time checks for arithmetic, shifts and some pointer errors; `-fsanitize=address` (ASan) checks memory accesses. See [[sanitizers]]. They only check the paths the program actually runs, and they do not catch every kind: a clean run is evidence, not proof.' },

    /* ───────────────────────── unspecified ───────────────────────── */
    { t: 'h', slug: 'unspecified-behavior', text: 'Unspecified behavior', id: 'unspecified-behavior' },
    { t: 'p', text: '**Unspecified behavior** gives the compiler a choice between results the standard lists, and does not require it to document or even repeat the choice. Every allowed result is a valid program; your program is only correct if it gives the right answer for **all** of them.' },
    { t: 'table', head: ['Situation', 'Allowed results'], rows: [
      ['`f() + g()`: which function is called first', '`f` then `g`, or `g` then `f`'],
      ['`printf("%d %d", f(), g())`: order in which arguments are evaluated', 'any order'],
      ['Whether two identical string literals `"abc"` share storage', 'one array or two'],
      ['The value of padding bytes in a structure', 'any bytes'],
      ['The order in which the operands of most binary operators are evaluated', 'any order (see [[expressions-evaluation]])'],
    ] },
    { t: 'code', code: `int f(void) { printf("f "); return 1; }
int g(void) { printf("g "); return 2; }

int sum = f() + g();     /* prints "f g " or "g f ": unspecified */`, caption: 'The value of sum is always 3. Only the order of the side effects (the printing) is unspecified.' },
    { t: 'p', text: 'Unspecified is not undefined: `sum` is always 3 and nothing else may happen. But if the order matters to you, you must impose it, by splitting the expression into separate statements. A semicolon ends a full expression; everything before it is complete before anything after it starts ([[sequencing]]).' },
    { t: 'example', id: 'behavior-unspecified-fixed', title: 'Imposing an order with separate statements', explain: 'Each call is now its own statement, so `f` always runs before `g` and the output is always `f g` followed by the sum 3. The same rule applies to arguments: if two arguments have side effects that must happen in order, compute them into variables first.',
      code: `#include <stdio.h>

static int f(void) { printf("f "); return 1; }
static int g(void) { printf("g "); return 2; }

int main(void)
{
    int first = f();         /* complete before the next statement */
    int second = g();
    printf("\\nsum = %d\\n", first + second);
    return 0;
}
` },

    /* ───────────────────────── implementation-defined ───────────────────────── */
    { t: 'h', slug: 'implementation-defined-behavior', text: 'Implementation-defined behavior', id: 'implementation-defined' },
    { t: 'p', text: '**Implementation-defined behavior** is unspecified behavior where the implementation (the compiler plus its library, on a given platform) must **document** its choice. The result is predictable on that platform, so a program may rely on it, but it is not portable. Annex J.3 of the standard lists them all; gcc documents its choices in the chapter "C Implementation-Defined Behavior" of its manual.' },
    { t: 'table', head: ['What', 'gcc on x86-64 Linux chooses', 'Where it is taught'], rows: [
      ['size and range of `int`, `long`, pointers', '4, 8, 8 bytes', '[[size-and-range]]'],
      ['whether plain `char` is signed', 'signed (on ARM Linux: unsigned)', '[[char-signedness]]'],
      ['right shift of a negative value', 'arithmetic shift: the sign bit is copied', '[[bit-operators]]'],
      ['converting an out-of-range value to a signed type', 'keeps the low bits (two\'s complement)', '[[narrowing]]'],
      ['the result of `sizeof` on a structure (padding)', 'see the layout rules', '[[struct-padding]]'],
    ] },
    { t: 'example', id: 'behavior-impl-defined', title: 'Asking the implementation', explain: 'Every line here is implementation-defined, so the program is correct, but its output may differ on another platform. The values shown are those of gcc on x86-64 Linux, which documents them. The last line is a contrast: since C99, integer division truncates toward zero *by definition*, so `-7 / 2` is -3 everywhere. In C89 it was implementation-defined.',
      code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("sizeof(int)    = %zu\\n", sizeof(int));
    printf("sizeof(long)   = %zu\\n", sizeof(long));
    printf("sizeof(void *) = %zu\\n", sizeof(void *));
    printf("CHAR_MIN       = %d (plain char is %s)\\n", CHAR_MIN, CHAR_MIN < 0 ? "signed" : "unsigned");
    printf("-8 >> 1        = %d\\n", -8 >> 1);
    signed char c = (signed char)200;
    printf("(signed char)200 = %d\\n", c);
    printf("-7 / 2 = %d, -7 %% 2 = %d (defined since C99)\\n", -7 / 2, -7 % 2);
    return 0;
}
`, tryThis: ['Write the same program for another type, such as `long long`.', 'Use `>> 1` on an `unsigned` value: unsigned right shifts are fully defined.'] },

    /* ───────────────────────── arithmetic ───────────────────────── */
    { t: 'h', slug: 'arithmetic-overflow-wrapping-division-and-shifts', text: 'Arithmetic: overflow, wrapping, division and shifts' },
    { t: 'table', head: ['Operation', 'Category', 'Why'], rows: [
      ['`INT_MAX + 1` (signed overflow)', '**undefined**', 'the true result does not fit in `int` ([[signed-overflow]])'],
      ['`UINT_MAX + 1u` (unsigned)', '**defined**: 0', 'unsigned arithmetic is modulo 2ⁿ ([[unsigned-wraparound]])'],
      ['`x / 0`, `x % 0`', '**undefined**', 'for integers ([[division-by-zero]]); `1.0 / 0.0` is +∞ under IEEE 754'],
      ['`INT_MIN / -1`, `INT_MIN % -1`', '**undefined**', 'the quotient 2³¹ does not fit'],
      ['`1 << 32` for a 32-bit type, `1 << -1`', '**undefined**', 'the shift count must be 0 to width − 1'],
      ['`1 << 31` for a 32-bit `int`', '**undefined**', 'the result 2³¹ is not representable in `int`'],
      ['`-1 << 1`', '**undefined**', 'left shift of a negative value'],
      ['`-8 >> 1`', 'implementation-defined', 'right shift of a negative value'],
      ['`(unsigned char)300`', '**defined**: 44', 'conversion to unsigned is modulo 2ⁿ'],
      ['`(signed char)300`', 'implementation-defined', 'conversion to a signed type that cannot hold the value'],
    ] },
    { t: 'tool', id: 'behavior-tool-ubsan-arith', tool: 'ubsan', title: 'UBSan reports overflow, a bad shift and division by zero', stdin: '2147483647 32 0\n',
      explain: 'The input makes all three operations undefined: `big` is `INT_MAX`, the shift count is 32 and the divisor is 0. Built with `-fsanitize=undefined`, the program checks each operation and reports file, line, column and the values involved. The report is the diagnosis; what the operations "produced" is irrelevant, because there is no correct result. (After the division the program is stopped by the processor\'s divide trap on x86-64, so nothing more appears.)',
      code: `#include <stdio.h>

int main(void)
{
    int big, shift, zero;
    if (scanf("%d %d %d", &big, &shift, &zero) != 3)
        return 1;

    int sum = big + 1;           /* signed overflow when big is INT_MAX */
    int bits = 1 << shift;       /* shift count >= 32 */
    int q = 100 / zero;          /* division by zero */
    (void)sum;
    (void)bits;
    (void)q;
    return 0;
}
` },
    { t: 'p', text: 'The defined version checks **before** each operation, using the limits from `<limits.h>`. Each check is itself defined for every input: `INT_MAX - b` cannot overflow when `b > 0`.' },
    { t: 'example', id: 'behavior-arith-checked', title: 'The same operations, checked first', explain: 'For `2147483647 32 0`: `a + 1` would exceed `INT_MAX`, the shift count is outside 0 to 31, and the divisor is 0, so all three are refused with a message. For `40 4 8` all three are safe: 41, `1u << 4` = 16 and 100 / 8 = 12. Notice the shift uses `1u`, an `unsigned` one, so even a count of 31 is defined (2147483648). The unsigned line shows that wrapping *is* defined: `UINT_MAX + 1u` is 0.',
      code: `#include <stdio.h>
#include <limits.h>

static void try_all(int a, int shift, int d)
{
    if (a > INT_MAX - 1)
        printf("%d + 1: would overflow\\n", a);
    else
        printf("%d + 1 = %d\\n", a, a + 1);

    if (shift < 0 || shift >= 32)
        printf("1u << %d: shift count out of range\\n", shift);
    else
        printf("1u << %d = %u\\n", shift, 1u << shift);

    if (d == 0 || (a == INT_MIN && d == -1))
        printf("100 / %d: not allowed\\n", d);
    else
        printf("100 / %d = %d\\n", d, 100 / d);
}

int main(void)
{
    int a, s, d;
    while (scanf("%d %d %d", &a, &s, &d) == 3)
        try_all(a, s, d);
    printf("UINT_MAX + 1u = %u (unsigned wraps: defined)\\n", UINT_MAX + 1u);
    return 0;
}
`, stdin: '2147483647 32 0\n40 4 8\n', tryThis: ['Add a line `-2147483648 31 -1`.', 'Write the matching check for `a - 1`.'] },

    /* ───────────────────────── uninitialized / printf ───────────────────────── */
    { t: 'h', slug: 'uninitialized-variables-and-wrong-printf-arguments', text: 'Uninitialized variables and wrong printf arguments' },
    { t: 'p', text: 'An automatic (local) variable without an initialiser has an **indeterminate** value ([[indeterminate-values]]). Reading it before storing a value is undefined behavior for a variable whose address is never taken, and gives a meaningless value in any case. Static and global variables are different: they start at zero ([[zero-initialization]]).' },
    { t: 'p', text: '`printf` cannot check its arguments: it trusts the format string to say what was passed ([[format-string]], [[varargs]]). Passing a `double` for `%d`, a `long` for `%d` or an `int` for `%s` is undefined behavior (C17 7.21.6.1p9). With `%s` and an integer it will usually crash, because the integer is used as an address.' },
    { t: 'tool', id: 'behavior-tool-uninit-format', tool: 'warnings', flags: '-O1', title: 'gcc warns about both mistakes',
      explain: 'Three `-Wformat` warnings say which argument does not match and even suggest the right conversion (`%f`, `%ld`, `%d`). The uninitialised `total` is reported by `-Wuninitialized` too, but notice the `-O1` in the command: gcc only tracks uninitialised values when it optimises, so at `-O0` the same code compiles silently. That is one reason to also build with optimisation while developing.',
      code: `#include <stdio.h>

int main(void)
{
    int total;                      /* never initialised */
    for (int i = 1; i <= 3; i++)
        total += i;
    printf("total = %d\\n", total);

    double average = 2.5;
    long count = 5;
    printf("average = %d\\n", average);   /* %d needs an int */
    printf("count = %d\\n", count);       /* %d needs an int, not a long */
    printf("name = %s\\n", 42);           /* %s needs a char * */
    return 0;
}
` },
    { t: 'example', id: 'behavior-uninit-format-fixed', title: 'Initialised, with matching conversions', explain: '`total` now starts at 0, so 1 + 2 + 3 = 6. Each conversion matches its argument: `%f` (with precision `.1`) for the `double`, `%ld` for the `long`, `%s` for a `char *` string. See [[fn:printf]] for every conversion and the types it expects.',
      code: `#include <stdio.h>

int main(void)
{
    int total = 0;
    for (int i = 1; i <= 3; i++)
        total += i;
    printf("total = %d\\n", total);

    double average = 2.5;
    long count = 5;
    printf("average = %.1f\\n", average);
    printf("count = %ld\\n", count);
    printf("name = %s\\n", "42");
    return 0;
}
` },

    /* ───────────────────────── memory ───────────────────────── */
    { t: 'h', slug: 'out-of-bounds-dangling-pointers-and-double-free', text: 'Out of bounds, dangling pointers and double free' },
    { t: 'p', text: 'Every object has a size and a lifetime. Accessing memory outside an object\'s bytes (**out of bounds**), or after its lifetime has ended (**dangling pointer**), is undefined behavior. So is passing `free` a pointer it did not hand out or has already taken back (**double free**). The dynamic-memory lesson shows these bugs on the heap with AddressSanitizer ([[memory-bugs]]); here they are classified side by side.' },
    { t: 'table', head: ['Mistake', 'Example', 'Defined alternative'], rows: [
      ['out of bounds', '`for (i = 0; i <= 5; i++) sum += a[i];` on `int a[5]`', 'loop while `i < 5`, or `i < sizeof a / sizeof a[0]`'],
      ['invalid access', '`int *p = NULL; *p = 1;`', 'check for `NULL` before dereferencing ([[null-pointer]])'],
      ['dangling: returning a local\'s address', '`return &count;`', 'return the value, use `static`, or let the caller pass a buffer'],
      ['dangling: use after free', '`free(p); p[0] = 1;`', 'set `p = NULL` after `free` and check before use'],
      ['double free', '`free(p); free(p);`', 'free once; `free(NULL)` is harmless, so `free(p); p = NULL;`'],
    ] },
    { t: 'tool', id: 'behavior-tool-asan-bounds', tool: 'asan', title: 'AddressSanitizer catches a read one past the end',
      explain: 'The loop condition `i <= 5` makes the last pass read `scores[5]`, the four bytes just after the array. ASan reports a **stack-buffer-overflow**: a READ of size 4 at line 8, and it names the variable that was overrun (`scores`, occupying bytes 32 to 52 of the frame; the access at offset 52 is just past it). The program is stopped at the first error.',
      code: `#include <stdio.h>

int main(void)
{
    int scores[5] = {70, 85, 90, 65, 80};
    int sum = 0;
    for (int i = 0; i <= 5; i++)     /* <= : one step too far */
        sum += scores[i];
    printf("sum = %d\\n", sum);
    return 0;
}
` },
    { t: 'tool', id: 'behavior-tool-dangling', tool: 'warnings', title: 'gcc spots a dangling pointer and a double free',
      explain: '`count` is an automatic variable: its lifetime ends when `make_counter` returns, so the returned address points at nothing (`-Wreturn-local-addr`). In `main`, the second `free(q)` passes a pointer whose block was already released (`-Wuse-after-free`). Here the compiler could see both mistakes in the source; when the pointer travels through other functions it usually cannot, and only ASan finds them at run time.',
      code: `#include <stdio.h>
#include <stdlib.h>

static int *make_counter(void)
{
    int count = 0;
    return &count;            /* count ends when the function returns */
}

int main(void)
{
    int *p = make_counter();
    (void)p;

    int *q = malloc(sizeof *q);
    if (q == NULL)
        return 1;
    free(q);
    free(q);                  /* the same block freed twice */
    return 0;
}
` },
    { t: 'example', id: 'behavior-memory-fixed', title: 'The defined versions', explain: 'The loop stops at `i < n`, where `n` is computed from the array, so it can never run past the end: 70 + 85 + 90 + 65 + 80 = 390. `next_id` keeps its counter in a `static` local, which lives for the whole program ([[storage-duration]]), so returning its value is safe and each call continues counting: 1, then 2. The heap block is freed once and the pointer is then set to `NULL`; the second `free` receives `NULL`, which the standard defines as doing nothing.',
      code: `#include <stdio.h>
#include <stdlib.h>

static int next_id(void)
{
    static int count = 0;      /* lives for the whole program */
    return ++count;            /* return the value, not an address */
}

int main(void)
{
    int scores[5] = {70, 85, 90, 65, 80};
    size_t n = sizeof scores / sizeof scores[0];
    int sum = 0;
    for (size_t i = 0; i < n; i++)
        sum += scores[i];
    printf("sum = %d\\n", sum);

    int a = next_id();
    int b = next_id();
    printf("ids: %d %d\\n", a, b);

    int *q = malloc(sizeof *q);
    if (q == NULL)
        return 1;
    *q = 7;
    printf("*q = %d\\n", *q);
    free(q);
    q = NULL;                  /* no dangling pointer left behind */
    free(q);                   /* free(NULL) does nothing: defined */
    return 0;
}
` },

    /* ───────────────────────── pointers, literals, memcpy ───────────────────────── */
    { t: 'h', slug: 'pointer-arithmetic-string-literals-and-overlapping-copies', text: 'Pointer arithmetic, string literals and overlapping copies' },
    { t: 'sub', text: 'Incorrect pointer arithmetic' },
    { t: 'p', text: 'Pointer arithmetic is defined only inside one array object, plus **one position past its end** ([[pointer-arithmetic]]). Forming `a + 5` for `int a[4]`, or `a - 1`, is undefined even if you never dereference it. Dereferencing the one-past-the-end pointer is also undefined. Subtracting or comparing (`<`, `>`) pointers into two different arrays is undefined too.' },
    { t: 'code', code: `int a[4] = {1, 2, 3, 4};
int *end = a + 4;     /* defined: one past the end may be formed and compared */
int x = *end;         /* undefined: nothing lives there */
int *bad = a + 5;     /* undefined: two past the end */
int *before = a - 1;  /* undefined: before the first element */`, caption: 'No warning and, with default sanitizer options, no run-time report: tools do not catch every kind of undefined behavior.' },
    { t: 'sub', text: 'Modifying a string literal' },
    { t: 'p', text: 'A string literal is an array with static storage duration, but the standard says that attempting to modify it is undefined (C17 6.4.5p7). gcc places literals in read-only memory, so on Linux the write usually ends the program with a segmentation fault; on other systems it may silently "work". Initialising a `char` **array** copies the literal into your own modifiable bytes ([[string-literals]]).' },
    { t: 'code', code: `char *p = "hello";    /* p points INTO the literal */
p[0] = 'H';           /* undefined behavior */

char s[] = "hello";   /* s is a copy: 6 bytes of your own */
s[0] = 'H';           /* defined */`, caption: 'Declaring the pointer as `const char *p` turns the mistake into a compilation error.' },
    { t: 'sub', text: 'Overlapping memcpy' },
    { t: 'p', text: '`memcpy` may copy in any order and any chunk size, so the standard makes it undefined when the source and destination overlap. `memmove` is specified to work "as if" the bytes were first copied to a temporary array, so it handles overlap correctly ([[fn:memcpy-memmove]]).' },
    { t: 'tool', id: 'behavior-tool-asan-overlap', tool: 'asan', title: 'AddressSanitizer reports memcpy-param-overlap',
      explain: 'The destination `text + 2` (bytes 2 to 6) and the source `text` (bytes 0 to 4) share bytes 2, 3 and 4. ASan intercepts `memcpy`, compares the two ranges and stops with **memcpy-param-overlap**, printing both ranges.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char text[16] = "abcdef";
    memcpy(text + 2, text, 5);    /* source and destination overlap */
    printf("%s\\n", text);
    return 0;
}
` },
    { t: 'example', id: 'behavior-pointer-literal-memmove', title: 'Staying inside the rules', explain: 'The loop walks `p` from `a` up to, but not including, `end = a + 4`: comparing with the one-past-the-end pointer is defined, dereferencing it never happens. `word` is an array, so changing its first byte is fine: `Hello`. `memmove(text + 2, text, 5)` copies `abcde` over positions 2 to 6 as if through a temporary buffer, giving `ababcde` (the `\\0` at index 7 was already there).',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int a[4] = {1, 2, 3, 4};
    int sum = 0;
    for (const int *p = a, *end = a + 4; p < end; p++)
        sum += *p;
    printf("sum = %d\\n", sum);

    char word[] = "hello";
    word[0] = 'H';
    printf("%s\\n", word);

    char text[16] = "abcdef";
    memmove(text + 2, text, 5);
    printf("%s\\n", text);
    return 0;
}
` },

    /* ───────────────────────── unsequenced ───────────────────────── */
    { t: 'h', slug: 'unsequenced-modifications', text: 'Unsequenced modifications: i = i++ and friends', id: 'unsequenced-modifications' },
    { t: 'p', text: 'Within one expression, C does not say in which order most subexpressions are evaluated or when their side effects (stores) happen; they are **unsequenced** relative to each other ([[sequencing]]). The rule that follows (C17 6.5p2) is: if a side effect on an object is unsequenced relative to **another side effect on the same object**, or to **a read of that object that is not used to compute its new value**, the behavior is undefined.' },
    { t: 'table', head: ['Expression', 'Category', 'Why'], rows: [
      ['`i = i++;`', '**undefined**', 'the `=` stores into `i`, and `i++` also stores into `i`: two unsequenced writes'],
      ['`n = i++ + i++;`', '**undefined**', 'two `i++` write `i`, with no sequence point between them'],
      ['`a[i] = i++;`', '**undefined**', 'the read of `i` in `a[i]` is not used to compute `i`\'s new value, and it is unsequenced with the write by `i++`'],
      ['`printf("%d %d", i, i++);`', '**undefined**', 'the argument evaluations are unsequenced: one reads `i`, one writes it'],
      ['`i = i + 1;`', 'defined', 'one write; the read of `i` is used to compute the value written'],
      ['`a[i] = i; i++;`', 'defined', 'two statements: the `;` sequences them'],
      ['`i++, i++;`', 'defined', 'the comma operator has a sequence point ([[op:comma]])'],
      ['`x = i++ && i++;`', 'defined', '`&&` and `||` evaluate the left operand completely first ([[logical-operators]])'],
      ['`f(i++);`', 'defined', 'there is a sequence point before the call'],
    ] },
    { t: 'tool', id: 'behavior-tool-sequence', tool: 'warnings', title: '-Wall warns about all three',
      explain: '`-Wsequence-point` (part of `-Wall`) recognises each pattern and says "operation on \'i\' may be undefined". It only spots simple cases written in one expression; if the second access happens through a pointer or inside a called function, no warning appears.',
      code: `#include <stdio.h>

int main(void)
{
    int i = 1;
    int a[4] = {0};

    i = i++;            /* two unsequenced writes to i */
    int n = i++ + i++;  /* two unsequenced writes to i */
    a[i] = i++;         /* a read of i not used to compute its new value */

    printf("%d %d %d\\n", i, n, a[0]);
    return 0;
}
` },
    { t: 'p', text: 'Asking "what is the value of `i` after `i = i++`?" has no answer in C. Different compilers, and the same compiler with different options, give different results, and none of them is wrong. Decide what you meant and write it with one change per object per full expression:' },
    { t: 'example', id: 'behavior-sequenced', title: 'Writing what you meant', explain: 'If `i = i++` was meant to increment `i`, write `i++;`. If `i++ + i++` was meant to add the current value and the next one, read them into named variables in separate statements: 2 + 3 = 5. If `a[i] = i++` was meant to store `i` at index `i` and then move on, use two statements: `a[4] = 4`. The comma operator and `&&` are sequence points, so the last two lines are defined: `i` is incremented twice in each, and the `&&` result is 1 because both old values (7 and 8) are non-zero; `i` ends at 9.',
      code: `#include <stdio.h>

int main(void)
{
    int i = 1;
    int a[8] = {0};

    i++;                    /* instead of i = i++ */
    int first = i++;        /* instead of i++ + i++ */
    int second = i++;
    int n = first + second;
    a[i] = i;               /* instead of a[i] = i++ */
    i++;
    printf("i = %d, n = %d, a[4] = %d\\n", i, n, a[4]);

    i++, i++;               /* comma: sequenced, i becomes 7 */
    int both = i++ && i++;  /* &&: sequenced, uses 7 then 8 */
    printf("i = %d, both = %d\\n", i, both);
    return 0;
}
`, tryThis: ['Change `a[8]` to `a[4]`: is `a[i] = i;` still defined?'] },

    /* ───────────────────────── prediction ───────────────────────── */
    { t: 'h', slug: 'predict-the-behavior', text: 'Predict the behavior' },
    { t: 'p', text: 'For each fragment, decide which category it belongs to **before** you open the explanation. Assume gcc on x86-64 Linux: `int` and `unsigned` are 32 bits, `long` is 64 bits. All the variables are automatic (local) unless stated otherwise, and the headers they need are included.' },
    { t: 'quiz', id: 'behavior-predict-arith', title: 'Arithmetic and conversions', questions: [
      { q: 'Which category?', code: 'int x = INT_MAX;\nx = x + 1;', options: CATEGORIES, answer: 1, why: '`INT_MAX + 1` does not fit in an `int`: **signed overflow is undefined**. It is not "wraps to INT_MIN"; there is no result at all.', wrong: ['There is no defined result: the true sum does not fit.', '', 'Unspecified would mean a choice between allowed results; here there are none.', 'Only *conversion* to a signed type is implementation-defined; overflow in arithmetic is not.', 'No constraint is broken; the compiler need not say anything.'] },
      { q: 'Which category?', code: 'unsigned u = UINT_MAX;\nu = u + 1;', options: CATEGORIES, answer: 0, why: 'Unsigned arithmetic is performed modulo 2ⁿ, so `UINT_MAX + 1` is **0, by definition** ([[unsigned-wraparound]]).' },
      { q: 'Which category?', code: 'int r = -7 / 2;', options: CATEGORIES, answer: 0, why: 'Since C99, integer division truncates toward zero: the result is **-3** everywhere. (In C89 the direction was implementation-defined.)' },
      { q: 'Which category?', code: 'int s = -8 >> 1;', options: CATEGORIES, answer: 3, why: 'Right-shifting a **negative** value is implementation-defined. gcc documents an arithmetic shift (the result is -4); another compiler may document something else.' },
      { q: 'Which category?', code: 'int t = 1 << 31;', options: CATEGORIES, answer: 1, why: 'The mathematical result 2³¹ is not representable in a 32-bit `int`, so the left shift is **undefined**. `1u << 31` is defined: 2147483648.' },
      { q: 'Which category?', code: 'unsigned v = 1u << 32;', options: CATEGORIES, answer: 1, why: 'A shift count must be smaller than the width of the (promoted) left operand. 32 is not, so this is **undefined**, even for an unsigned type. gcc also warns: "left shift count >= width of type".' },
      { q: 'Which category?', code: 'char c = 200;', options: CATEGORIES, answer: 3, why: 'If plain `char` is signed (as on x86-64 Linux), 200 does not fit and the conversion is **implementation-defined** (gcc keeps the low 8 bits: -56). If `char` is unsigned, the value is 200. Conversion is not arithmetic, so it is not undefined.' },
    ] },
    { t: 'quiz', id: 'behavior-predict-memory', title: 'Memory, pointers and constants', questions: [
      { q: 'Which category?', code: 'int a[3] = {1, 2, 3};\nint *p = a + 3;', options: CATEGORIES, answer: 0, why: 'Forming a pointer **one past the end** of an array is explicitly allowed, and you may compare with it. Only dereferencing it is undefined.' },
      { q: 'Which category?', code: 'int a[3] = {1, 2, 3};\nint *p = a + 3;\nint x = *p;', options: CATEGORIES, answer: 1, why: 'Dereferencing the one-past-the-end pointer reads memory that belongs to no element: **undefined**.' },
      { q: 'Which category?', code: 'char *s = "abc";\ns[0] = \'x\';', options: CATEGORIES, answer: 1, why: 'Modifying a string literal is **undefined** (C17 6.4.5p7). It compiles without a warning, which is why `const char *s` is the better declaration.' },
      { q: 'Which category?', code: 'char s[] = "abc";\ns[0] = \'x\';', options: CATEGORIES, answer: 0, why: '`s` is an array initialised with a copy of the literal; its bytes are yours to change: **defined**.' },
      { q: 'Which category?', code: 'int x;\nprintf("%d\\n", x);', options: CATEGORIES, answer: 1, why: '`x` is automatic and was never given a value, and its address is never taken: reading it is **undefined** (C17 6.3.2.1p2). Had `x` been a global or `static`, it would be 0.' },
      { q: 'Which category?', code: 'const int c = 1;\nc = 2;', options: CATEGORIES, answer: 4, why: 'The left operand of `=` must be a **modifiable** lvalue. That is a constraint, so the compiler must diagnose it; gcc stops with "assignment of read-only variable".' },
      { q: 'Which category?', code: 'int *p = malloc(sizeof *p);\nfree(p);\nfree(p);', options: CATEGORIES, answer: 1, why: 'The second `free` receives a pointer that no longer refers to a live allocation: **undefined** (double free). `free(NULL)`, by contrast, is defined and does nothing.' },
    ] },
    { t: 'quiz', id: 'behavior-predict-expr', title: 'Expressions and sequencing', questions: [
      { q: 'Which category?', code: 'int f(void) { puts("f"); return 1; }\nint g(void) { puts("g"); return 2; }\nint s = f() + g();', options: CATEGORIES, answer: 2, why: 'The order in which the operands of `+` are evaluated is **unspecified**: `f` may print first or `g` may. The value of `s` is 3 either way.' },
      { q: 'Which category?', code: 'int i = 0;\ni = i++;', options: CATEGORIES, answer: 1, why: 'The assignment and the `++` both store into `i`, and the two stores are unsequenced: **undefined**.' },
      { q: 'Which category?', code: 'int i = 0;\ni = i + 1;', options: CATEGORIES, answer: 0, why: 'One store into `i`, and the read of `i` is used to compute the value stored: **defined**, `i` becomes 1.' },
      { q: 'Which category?', code: 'int i = 1, a[4] = {0};\na[i] = i++;', options: CATEGORIES, answer: 1, why: 'The read of `i` in `a[i]` is not used to compute the new value of `i`, and it is unsequenced with the store done by `i++`: **undefined**.' },
      { q: 'Which category?', code: 'int i = 1;\nint x = i++ && i++;', options: CATEGORIES, answer: 0, why: '`&&` has a sequence point after its left operand, so the first `i++` is complete before the second starts: **defined**. `x` is 1 and `i` ends at 3.' },
      { q: 'Which category?', code: 'int a = 5;\n10 = a;', options: CATEGORIES, answer: 4, why: '`10` is not an lvalue: it designates no object. Assignment requires a modifiable lvalue on the left, a **constraint**: gcc stops with "lvalue required as left operand of assignment".' },
      { q: 'Which category?', code: 'printf("%d\\n", 2.5);', options: CATEGORIES, answer: 1, why: '`%d` requires an `int` but a `double` is passed. A conversion that does not match its argument is **undefined** (C17 7.21.6.1p9). gcc warns with `-Wformat`.' },
    ] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'behavior-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise below contains undefined behavior or a related mistake. Make every operation defined for every input. They are graded by compiling with `gcc -std=c17 -Wall -Wextra` and comparing the output for several inputs with the reference solution. A starter may *appear* to work on some inputs: that is exactly what undefined behavior does.' },
    { t: 'exercise', id: 'behavior-ex-checked-add', kind: 'fix', level: 'medium', title: 'Add without overflowing',
      task: 'The program reads two `int` values and prints their sum. When the sum does not fit in an `int`, it must print `overflow` instead, without ever computing an overflowing addition. For `2 3` it prints `5`; for `2147483647 1` it prints `overflow`.',
      starter: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;
    int sum = a + b;
    printf("%d\\n", sum);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) {
        printf("overflow\\n");
        return 0;
    }
    printf("%d\\n", a + b);
    return 0;
}
`,
      tests: [
        { stdin: '2 3\n', label: 'small' },
        { stdin: '2147483647 1\n', label: 'INT_MAX + 1' },
        { stdin: '-2147483648 -1\n', label: 'INT_MIN - 1' },
        { stdin: '-5 7\n', label: 'mixed signs' },
        { stdin: '2147483647 -2147483648\n', label: 'extremes, fits' },
        { stdin: '1073741824 1073741824\n', label: '2^30 + 2^30' },
      ],
      hints: ['Compare before adding: when `b > 0`, the sum overflows exactly when `a > INT_MAX - b`.', 'When `b < 0`, it overflows when `a < INT_MIN - b`. Neither subtraction can overflow itself.'],
      explain: 'Checking `sum < a` after the addition is too late: the addition itself was undefined, and the optimiser may delete such a check. `INT_MAX - b` (for positive `b`) and `INT_MIN - b` (for negative `b`) are always representable, so the test is defined for every input.' },
    { t: 'exercise', id: 'behavior-ex-shift', kind: 'fix', level: 'easy', title: 'A shift with a valid count',
      task: 'The program reads a shift count `n` and prints the value of `1u << n`. A count outside 0 to 31 is undefined behavior for a 32-bit `unsigned`, so for such counts the program must print `cannot shift by N` (with the number) instead. For `5` it prints `32`; for `32` it prints `cannot shift by 32`.',
      starter: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    printf("%u\\n", 1u << n);
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    if (n < 0 || n >= 32) {
        printf("cannot shift by %d\\n", n);
        return 0;
    }
    printf("%u\\n", 1u << n);
    return 0;
}
`,
      tests: [
        { stdin: '5\n', label: '5' },
        { stdin: '0\n', label: 'zero' },
        { stdin: '31\n', label: 'highest bit' },
        { stdin: '32\n', label: 'width' },
        { stdin: '40\n', label: 'too large' },
        { stdin: '-1\n', label: 'negative' },
      ],
      hints: ['The valid counts are 0 to width − 1. For `unsigned` here the width is 32; `sizeof(unsigned) * CHAR_BIT` computes it portably.'],
      explain: 'On x86-64 the shift instruction happens to use only the low 5 bits of the count, so the starter prints 1 for `32`; another machine gives 0, and the compiler may assume it never happens. Checking the count first makes every input defined.' },
    { t: 'exercise', id: 'behavior-ex-sequence', kind: 'fix', level: 'medium', noWarnings: true, title: 'Squares without unsequenced changes',
      task: 'The program reads a count `n` (0 to 10) and prints `k squared is K` for k = 0 to n − 1. The loop modifies `i` and reads it again in the same call, which is undefined; gcc warns "operation on \'i\' may be undefined". Rewrite the loop so that it is defined and compiles without warnings. For `3` the output is:\n\n```\n0 squared is 0\n1 squared is 1\n2 squared is 4\n```',
      starter: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10) {
        printf("enter a count from 0 to 10\\n");
        return 1;
    }
    int i = 0;
    while (i < n)
        printf("%d squared is %d\\n", i, i++ * i);
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10) {
        printf("enter a count from 0 to 10\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        printf("%d squared is %d\\n", i, i * i);
    return 0;
}
`,
      tests: [
        { stdin: '3\n', label: 'three' },
        { stdin: '1\n', label: 'one' },
        { stdin: '0\n', label: 'none' },
        { stdin: '10\n', label: 'ten' },
        { stdin: '11\n', label: 'too many' },
      ],
      hints: ['Compute the square from `i` without changing `i` in the same expression.', 'Increment `i` in its own statement, or in the third part of a `for` loop.'],
      explain: 'The arguments of a call are unsequenced relative to each other, and `i++ * i` itself both writes and reads `i` without a sequence point. Moving the increment to the `for` header separates it from the call by a sequence point.' },
    { t: 'exercise', id: 'behavior-ex-reverse', kind: 'fix', level: 'easy', title: 'Print in reverse without leaving the data',
      task: 'The program reads `n` (1 to 10) and then `n` integers, and prints them in reverse order on one line. The loop starts one position too far: it reads `a[n]`, which holds no input value (and would be outside the array when `n` is 10). Fix it. For `3` and `1 2 3` it prints `3 2 1`.',
      starter: `#include <stdio.h>

int main(void)
{
    int a[10] = {0};
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 10) {
        printf("enter a count from 1 to 10\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return 1;
    for (int i = n; i >= 0; i--)
        printf("%d%s", a[i], i > 0 ? " " : "\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int a[10] = {0};
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 10) {
        printf("enter a count from 1 to 10\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return 1;
    for (int i = n - 1; i >= 0; i--)
        printf("%d%s", a[i], i > 0 ? " " : "\\n");
    return 0;
}
`,
      tests: [
        { stdin: '3\n1 2 3\n', label: 'three' },
        { stdin: '1\n42\n', label: 'one value' },
        { stdin: '5\n-1 0 7 8 9\n', label: 'five' },
        { stdin: '0\n', label: 'invalid count' },
      ],
      hints: ['With `n` values, the valid indices are 0 to n − 1.'],
      explain: 'The last value read is at index `n - 1`. The starter printed the spare zero at `a[n]` first. That was only "harmless" because the array had room; with ten values it would read `a[10]`, which is out of bounds and undefined.' },
    { t: 'exercise', id: 'behavior-ex-dangling', kind: 'fix', level: 'hard', title: 'Return a label without a dangling pointer',
      task: '`make_label` builds the text `item-N` in a local array and returns its address. The array ends when the function returns, so the caller receives a dangling pointer (gcc warns `-Wreturn-local-addr`). Change the function so that the **caller** provides the buffer and its size: `void make_label(char *buf, size_t size, int n)`. For `4` the program prints `item-4`.',
      starter: `#include <stdio.h>

static char *make_label(int n)
{
    char buf[32];
    snprintf(buf, sizeof buf, "item-%d", n);
    return buf;
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    printf("%s\\n", make_label(n));
    return 0;
}
`,
      solution: `#include <stdio.h>

static void make_label(char *buf, size_t size, int n)
{
    snprintf(buf, size, "item-%d", n);
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    char label[32];
    make_label(label, sizeof label, n);
    printf("%s\\n", label);
    return 0;
}
`,
      tests: [
        { stdin: '4\n', label: 'four' },
        { stdin: '17\n', label: 'two digits' },
        { stdin: '-3\n', label: 'negative' },
      ],
      hints: ['Declare the array in `main`, where it lives long enough, and pass its address and `sizeof` to the function.'],
      explain: 'An automatic array lives only until its function returns. When the caller owns the buffer, its lifetime covers every use. (A `static` local array would also work, but every call would then overwrite the same buffer.) gcc even replaces the returned local address with a null pointer, which is why the starter may crash.' },
    { t: 'quiz', id: 'behavior-assessment', title: 'Behavior: assessment', questions: [
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    unsigned char c = 250;\n    c += 10;\n    printf("%d\\n", c);\n    return 0;\n}\n', output: true, options: ['260', '4', '-2', 'undefined'], answer: 1, why: '`c + 10` is computed as `int` (260) and converted back to `unsigned char`: conversion to an unsigned type is modulo 256, so 260 − 256 = 4. Fully defined.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("%d %d\\n", -7 / 2, -7 % 2);\n    return 0;\n}\n', output: true, options: ['-3 -1', '-4 1', '-3 1', '-4 -1'], answer: 0, why: 'Division truncates toward zero, so -7 / 2 is -3, and `(a / b) * b + a % b == a` gives -7 % 2 = -1. Both have been defined since C99.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    int i = 0;\n    int x = i++ || i++;\n    printf("%d %d\\n", x, i);\n    return 0;\n}\n', output: true, options: ['1 2', '0 1', '1 1', 'undefined'], answer: 0, why: '`||` is a sequence point. The left `i++` yields 0 (false) and makes `i` 1, so the right operand runs: it yields 1 (true) and makes `i` 2. The result is 1.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    unsigned x = 0;\n    x--;\n    printf("%u\\n", x);\n    return 0;\n}\n', output: true, options: ['4294967295', '-1', '0', 'undefined'], answer: 0, why: 'Unsigned arithmetic wraps: 0 − 1 is 2³² − 1 = 4294967295 for a 32-bit `unsigned`. Defined.' },
      { q: 'What does this print?', code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 5, b;\n    b = (a++, a * 2);\n    printf("%d %d\\n", a, b);\n    return 0;\n}\n', output: true, options: ['6 12', '6 10', '5 10', 'undefined'], answer: 0, why: 'The comma operator evaluates `a++` completely (a becomes 6) before `a * 2`, which is 12.' },
      { q: 'A program with undefined behavior printed the expected answer in every test. What can you conclude?', options: ['It is correct for those inputs', 'Nothing: another compiler, option or input may give a different result', 'It is correct on this machine', 'The compiler fixed the problem'], answer: 1, why: 'Undefined behavior imposes no requirements, including no requirement to misbehave. The next build may differ, especially with optimisation.' },
      { q: 'Which statement about implementation-defined behavior is true?', options: ['The compiler may choose differently on each run', 'The implementation must document its choice', 'It is the same as undefined behavior', 'Programs must never depend on it'], answer: 1, why: 'Implementation-defined behavior must be documented, so a program may depend on it, at the price of portability. Unspecified behavior need not be documented.' },
      { q: 'What must a compiler do with a constraint violation such as `10 = a;`?', options: ['Nothing', 'Produce at least one diagnostic message', 'Always stop with an error', 'Insert a run-time check'], answer: 1, why: 'The standard requires a diagnostic. Whether it is an error or a warning is up to the compiler; gcc makes this one an error.' },
      { q: 'Which line is defined?', options: ['`i = i++;`', '`a[i] = i++;`', '`i = i + 1;`', '`n = i++ + i++;`'], answer: 2, why: 'Only `i = i + 1;` has a single store into `i`, with the read used to compute it.' },
      { q: 'You run a program under `-fsanitize=address,undefined` and nothing is reported. Is it free of undefined behavior?', options: ['Yes', 'Not necessarily: the tools only check the paths that ran, and not every kind of UB', 'Yes, if it was also built with -Wall', 'Only if it ran for more than a second'], answer: 1, why: 'Sanitizers find errors on the executed paths only, and some kinds (such as forming an out-of-range pointer, or many strict-aliasing violations) are not checked at all.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'ShieldCheck', title: 'Security vulnerabilities', text: 'Most memory-safety vulnerabilities in C programs are undefined behavior: buffer overflows, use after free and integer overflow in a size calculation. Removing the UB removes the vulnerability.' },
      { icon: 'Gauge', title: 'Optimising compilers', text: 'Code that relies on signed overflow wrapping, or that checks for overflow after the fact, often breaks only when built with `-O2`. Teams that upgrade their compiler find these bugs first.' },
      { icon: 'Bug', title: 'Continuous testing with sanitizers', text: 'Many projects run their test suite under `-fsanitize=address,undefined` on every change, so new UB is caught before it ships.' },
      { icon: 'Globe', title: 'Portable code', text: 'Code that must run on several CPUs and compilers avoids implementation-defined choices (signedness of `char`, size of `long`, shifts of negative values) or checks them with `_Static_assert`.' },
    ] },
    { t: 'p', text: 'A few practical rules sum up this lesson: check values **before** arithmetic that could overflow or divide by zero; use unsigned types for bit manipulation; keep one change per object per expression; give every variable a value before reading it; keep pointers inside their array; know who owns each heap block; and build with warnings and sanitizers turned on.' },
  ],
};
