import type { CatalogItem } from './types';

/**
 * Header cards for the remaining standard headers (Module 12). PROGRAM_SUPPORT_HEADER_ITEMS (`<stdarg.h>`) joins
 * "Program support"; ADVANCED_HEADER_ITEMS forms the "Optional and advanced headers" family (lib/catalog/headers.ts).
 * Individual functions are explained on their own cards (`[[fn:…]]`); these cards say what each header is for and
 * what it contains.
 */

// ───── joins 'Program support' ─────
export const PROGRAM_SUPPORT_HEADER_ITEMS: CatalogItem[] = [{
  slug: 'stdarg-h',
  name: '<stdarg.h>',
  summary: 'The tools for writing functions like `printf` that take a variable number of arguments: `va_list`, `va_start`, `va_arg`, `va_copy`, `va_end`.',
  facts: [['Header', '`<stdarg.h>`'], ['Gives you', 'va_list, va_start, va_arg, va_end, va_copy'], ['Since', 'C89 (`va_copy`: C99)'], ['Link with', 'nothing extra'], ['Functions', 'none: everything is a type or a macro']],
  body: [
    { t: 'sub', text: 'Why it exists' },
    { t: 'p', text: 'A prototype such as `int printf(const char *fmt, ...);` ends in an **ellipsis**: after the named parameters, a caller may pass any number of extra arguments of (almost) any type. The function body needs a way to reach those unnamed arguments one by one. C has no syntax for that, so C89 standardised a small set of macros, taken from the older `<varargs.h>` of Unix C, that do it portably. Every variadic function in C, including `printf` itself, is built on them.' },
    { t: 'p', text: 'The full explanation, with a step-by-step visual of how the arguments are walked, is the lesson [[stdarg-basics]]; copying a list is [[va-copy]]; a small `printf` written with these macros is [[mini-printf]]. This card is the quick reference.' },
    { t: 'sub', text: 'What it contains' },
    { t: 'table', head: ['Name', 'Kind', 'What it does'], rows: [
      ['`va_list`', 'type', 'An object that remembers which unnamed argument comes next. Its contents are implementation-specific: never look inside it.'],
      ['`va_start(ap, last)`', 'macro', 'Starts the walk. `last` must be the **last named parameter**, the one just before `...`.'],
      ['`va_arg(ap, type)`', 'macro', 'Returns the next argument, read as `type`, and moves on. The function must already know the type: nothing checks it.'],
      ['`va_copy(dst, src)`', 'macro (C99)', 'Makes `dst` a copy of `src` at its current position, so the rest of the arguments can be walked twice.'],
      ['`va_end(ap)`', 'macro', 'Ends the walk. Every `va_start` and every `va_copy` needs a matching `va_end` in the same function.'],
    ] },
    { t: 'p', text: 'The header declares no functions. The `v…` versions of the formatted I/O functions, which take a `va_list` instead of `...`, are declared in `<stdio.h>`: [[fn:vprintf-family]] and [[fn:vscanf-family]]. They are how your own variadic function hands its arguments on to `printf`.' },
    { t: 'example', id: 'headers/stdarg-h-1', title: 'A logging function that forwards to vprintf', explain: '`log_msg` takes a level, a format and any number of extra arguments. It cannot pass its `...` on to `printf` directly (there is no syntax for that), so it collects them into a `va_list` with `va_start(ap, fmt)` (`fmt` is the last named parameter) and hands the list to `vprintf`, which reads the arguments exactly as `printf` would. The second call has no extra arguments at all; the third has three of different types. `va_end` closes the list before returning.',
      code: `#include <stdio.h>
#include <stdarg.h>

static int line_no = 0;

static void log_msg(const char *level, const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);                 /* fmt: the last named parameter */
    printf("%03d [%-5s] ", ++line_no, level);
    vprintf(fmt, ap);                  /* printf's twin that takes a va_list */
    va_end(ap);
    putchar('\\n');
}

int main(void)
{
    log_msg("INFO", "started with %d workers", 4);
    log_msg("WARN", "disk almost full");
    log_msg("ERROR", "cannot open %s (attempt %d of %.1f)", "data.txt", 2, 3.0);
    return 0;
}
`, tryThis: ['Add a call with a `%c` conversion and a character argument.', 'Pass `2.5` where the format says `%d` and compile with `-Wall`: gcc warns only for `printf` itself, not for `log_msg` (see the rules below).'] },
    { t: 'sub', text: 'Rules and limitations' },
    { t: 'list', items: [
      '**The callee must be told how many arguments there are and of which types**: a count (`sum(4, …)`), a sentinel value at the end (`NULL`), or a format string. Reading past the last argument, or reading one with the wrong type, is undefined behaviour.',
      '**Default argument promotions** apply to the extra arguments: `char` and `short` arrive as `int`, `float` arrives as `double`. So write `va_arg(ap, int)` for a `char` and `va_arg(ap, double)` for a `float`; `va_arg(ap, char)` and `va_arg(ap, float)` are undefined. See [[default-argument-promotions]].',
      'A function needs at least one named parameter before `...` in C17 (C23 lifts this).',
      'gcc checks the arguments of `printf` against its format string. For your own function, add `__attribute__((format(printf, 2, 3)))` (a gcc extension) to get the same warnings.',
    ] },
    { t: 'uses', items: [
      { icon: 'FileText', title: 'Logging', text: 'Almost every program has a `log(level, fmt, ...)` wrapper that adds a time or a prefix and forwards to `vfprintf`.' },
      { icon: 'Printer', title: 'Formatting libraries', text: '`printf`, `snprintf` and `scanf` themselves are variadic functions implemented with these macros.' },
      { icon: 'Calculator', title: 'Utility functions', text: 'Functions such as `max_of(count, ...)` or `concat(first, ..., NULL)` work on any number of values.' },
    ] },
  ],
}];

// ───── Optional and advanced headers ─────
export const ADVANCED_HEADER_ITEMS: CatalogItem[] = [
  /* ─────────────── stdalign.h ─────────────── */
  {
    slug: 'stdalign-h',
    name: '<stdalign.h>',
    summary: 'Friendly names `alignas` and `alignof` for the C11 keywords `_Alignas` and `_Alignof`, which request and query memory alignment.',
    facts: [['Header', '`<stdalign.h>`'], ['Gives you', 'alignas, alignof (macros)'], ['Since', 'C11'], ['Link with', 'nothing extra'], ['C23', 'they become keywords; the header is then empty']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Many types must start at an address that is a multiple of some number, their **alignment** ([[struct-padding]]). C11 added the keywords `_Alignof(type)`, which asks for that number, and `_Alignas(n)`, which requests a stricter alignment for a variable or member. The underscore-capital spelling was chosen because such names are reserved ([[reserved-identifiers]]) and so cannot break existing programs. `<stdalign.h>` maps the readable names onto them, exactly as `<stdbool.h>` does for `bool`.' },
      { t: 'table', head: ['Name', 'Expands to', 'Example'], rows: [
        ['`alignof`', '`_Alignof` ([[kw:alignof]])', '`alignof(double)` is 8 on x86-64'],
        ['`alignas`', '`_Alignas` ([[kw:alignas]])', '`alignas(16) unsigned char buf[64];`'],
        ['`__alignof_is_defined`', '`1`', 'tests that the header was included'],
        ['`__alignas_is_defined`', '`1`', 'tests that the header was included'],
      ] },
      { t: 'p', text: 'The related type `max_align_t` (the most strictly aligned ordinary type) is in [[hdr:stddef-h]]; allocating memory with a chosen alignment is [[fn:aligned-alloc]], explained in [[aligned-allocation]].' },
      { t: 'example', id: 'headers/stdalign-h-1', title: 'Asking for and requesting alignment', explain: '`alignof` reports gcc\'s alignments on x86-64: 1 for `char`, 4 for `int`, 8 for `double`, and 16 for `max_align_t`. A plain `char` array may start at any address, but `alignas(16)` forces `buf` onto a multiple of 16, so the remainder of its address divided by 16 is always 0, whatever address the run gives it. The struct `vec4` gets alignment 16 from its first member, so its size is rounded up to a multiple of 16 as well.',
        code: `#include <stdio.h>
#include <stdalign.h>
#include <stddef.h>
#include <stdint.h>

struct vec4 {
    alignas(16) float x;     /* the whole struct becomes 16-aligned */
    float y, z, w;
};

int main(void)
{
    alignas(16) unsigned char buf[40];

    printf("alignof(char)        = %zu\\n", alignof(char));
    printf("alignof(int)         = %zu\\n", alignof(int));
    printf("alignof(double)      = %zu\\n", alignof(double));
    printf("alignof(max_align_t) = %zu\\n", alignof(max_align_t));
    printf("buf address %% 16     = %u\\n", (unsigned)((uintptr_t)buf % 16));
    printf("alignof(struct vec4) = %zu, sizeof = %zu\\n", alignof(struct vec4), sizeof(struct vec4));
    return 0;
}
`, tryThis: ['Add `alignas(64)` to `buf` and print `% 64`.', 'Try `alignas(2) double d;`: a weaker alignment than the type needs is a constraint violation, so gcc rejects it.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'Only powers of two are valid alignments, and an implementation may refuse values larger than it supports ("extended alignments" are implementation-defined).',
        '`alignas` cannot make alignment weaker than the type requires, and it cannot be used on a function, a parameter, a bit-field or a `register` variable.',
      ] },
    ],
  },

  /* ─────────────── stdnoreturn.h ─────────────── */
  {
    slug: 'stdnoreturn-h',
    name: '<stdnoreturn.h>',
    summary: 'Defines `noreturn` as `_Noreturn`: marks a function that never returns to its caller, such as one that always calls `exit`.',
    facts: [['Header', '`<stdnoreturn.h>`'], ['Gives you', 'noreturn (macro)'], ['Since', 'C11'], ['Link with', 'nothing extra'], ['C23', 'replaced by the attribute `[[noreturn]]`']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Some functions never come back: `exit`, `abort`, `longjmp`, or your own `die("message")` that prints and exits. Telling the compiler so lets it stop warning about "control reaches end of non-void function" after a call to them, and lets it skip generating code for a return that cannot happen. C11 added the function specifier `_Noreturn` ([[kw:noreturn]]); this header spells it `noreturn`. It contains exactly one macro.' },
      { t: 'example', id: 'headers/stdnoreturn-h-1', title: 'A die() helper', explain: '`parse_positive` returns an `int`, but its last branch calls `die` and has no `return`. Without `noreturn` on `die`, gcc would warn that control can reach the end of a non-void function. The input `5 -1` makes the first call succeed; the second value is negative, so `die` prints its message to `stderr` (not part of the recorded standard output) and calls `exit(EXIT_FAILURE)`: the program ends with exit status 1 and `"done"` is never printed.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <stdnoreturn.h>

noreturn static void die(const char *msg)
{
    fprintf(stderr, "fatal: %s\\n", msg);
    exit(EXIT_FAILURE);
}

static int parse_positive(int v)
{
    if (v > 0)
        return v;
    die("value must be positive");   /* no return needed after this */
}

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        die("expected two numbers");
    printf("a = %d\\n", parse_positive(a));
    printf("b = %d\\n", parse_positive(b));
    printf("done\\n");
    return 0;
}
`, stdin: '5 -1\n', tryThis: ['Change the input to `5 7`.', 'Remove `noreturn` and compile with `-Wall`: read the new warning.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'If a `noreturn` function does return, the behaviour is undefined. gcc warns when it can see a path that returns.',
        'It is a promise about control flow only; it does not change how the function is called or linked.',
      ] },
    ],
  },

  /* ─────────────── iso646.h ─────────────── */
  {
    slug: 'iso646-h',
    name: '<iso646.h>',
    summary: 'Word spellings for operators: `and` for `&&`, `or` for `||`, `not` for `!`, `bitand` for `&`, `xor` for `^`, and six more.',
    facts: [['Header', '`<iso646.h>`'], ['Gives you', '11 operator macros'], ['Since', 'C95 (Amendment 1)'], ['Link with', 'nothing extra'], ['Used for', 'keyboards without `& | ^ ~ !`']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Some national variants of the ISO 646 character set (the 7-bit ancestor of ASCII) used the code positions of `|`, `^`, `~` or `!` for national letters, so programmers there could not type those operators. Amendment 1 to C90 (1995) added this header with word spellings, alongside digraphs such as `<:` for `[` ([[digraphs-trigraphs]]). Today it is mainly a style choice; in C++ these words are keywords.' },
      { t: 'table', head: ['Macro', 'Means', 'Macro', 'Means'], rows: [
        ['`and`', '`&&`', '`and_eq`', '`&=`'],
        ['`or`', '`||`', '`or_eq`', '`|=`'],
        ['`not`', '`!`', '`xor_eq`', '`^=`'],
        ['`bitand`', '`&`', '`not_eq`', '`!=`'],
        ['`bitor`', '`|`', '`compl`', '`~`'],
        ['`xor`', '`^`', '', ''],
      ] },
      { t: 'example', id: 'headers/iso646-h-1', title: 'Operators written as words', explain: 'Each word is a plain macro, so after preprocessing this is ordinary C: `n > 0 and n % 2 == 0` is `n > 0 && n % 2 == 0`. For 12 the even test is true; `flags bitor 4` sets bit 2 (1 | 4 = 5); `flags xor_eq 1` flips bit 0 (5 ^ 1 = 4); `compl 0u` is all 32 bits set.',
        code: `#include <stdio.h>
#include <iso646.h>

int main(void)
{
    int n = 12;
    unsigned flags = 1;

    if (n > 0 and n % 2 == 0)
        printf("%d is positive and even\\n", n);
    if (not (n == 7))
        printf("%d is not 7\\n", n);

    flags = flags bitor 4;
    printf("after bitor 4 : %u\\n", flags);
    flags xor_eq 1;
    printf("after xor_eq 1: %u\\n", flags);
    printf("compl 0u      : %#x\\n", compl 0u);
    return 0;
}
`, tryThis: ['Rewrite the conditions with the usual symbols and check the output is identical.'] },
      { t: 'note', tone: 'warn', title: 'The words are now taken', text: 'Once the header is included, `and`, `or`, `not`, `xor`, `compl` and the others are macros. A variable or function called `not` or `xor` in the same file then stops compiling.' },
    ],
  },

  /* ─────────────── tgmath.h ─────────────── */
  {
    slug: 'tgmath-h',
    name: '<tgmath.h>',
    summary: 'Type-generic maths: one name such as `sqrt` or `pow` that picks the `float`, `double`, `long double` or complex version from the argument type.',
    facts: [['Header', '`<tgmath.h>`'], ['Gives you', 'type-generic macros for `<math.h>` and `<complex.h>`'], ['Since', 'C99'], ['Link with', '`-lm`'], ['Includes', '`<math.h>` and `<complex.h>`']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '`<math.h>` has three versions of most functions: `sqrtf` for `float`, `sqrt` for `double`, `sqrtl` for `long double`, and [[hdr:complex-h]] adds `csqrtf`, `csqrt`, `csqrtl`. Calling `sqrt` on a `float` converts it to `double` and back, which is slower and easy to get wrong in the other direction (calling `sqrt` on a `long double` loses precision). C99 added `<tgmath.h>`: after including it, `sqrt(x)` is a macro that looks at the type of `x` and calls the right one. In C11 such macros can be written with [[kw:generic]], which is how glibc implements many of them.' },
      { t: 'table', head: ['Argument type', '`sqrt(x)` calls', '`fabs(x)` calls'], rows: [
        ['`float`', '`sqrtf`', '`fabsf`'],
        ['`double`, or any integer type', '`sqrt`', '`fabs`'],
        ['`long double`', '`sqrtl`', '`fabsl`'],
        ['`double complex`', '`csqrt`', '`cabs`'],
      ] },
      { t: 'p', text: 'With two or more arguments (`pow(x, y)`, `fmax(a, b)`) the usual arithmetic conversions decide the type ([[usual-arithmetic-conversions]]). Functions with no complex version (`floor`, `fmod`, `cbrt`…) only choose between the three real types.' },
      { t: 'example', id: 'headers/tgmath-h-1', title: 'One name, four functions', explain: '`sizeof` shows the type of the result without calling anything: 4 bytes means `sqrtf` was chosen, 8 means `sqrt`, 16 means `sqrtl` (gcc\'s `long double` on x86-64), and 16 for the complex argument means `csqrt` returned a `double complex`. An `int` argument counts as `double`. For -4 + 0i the complex square root is 0 + 2i, a result plain `sqrt` of a negative number cannot give.',
        code: `#include <stdio.h>
#include <tgmath.h>

int main(void)
{
    float f = 2.0f;
    double d = 2.0;
    long double ld = 2.0L;
    double complex z = -4.0 + 0.0 * I;

    printf("sizeof sqrt(float)       = %zu\\n", sizeof sqrt(f));
    printf("sizeof sqrt(int)         = %zu\\n", sizeof sqrt(2));
    printf("sizeof sqrt(double)      = %zu\\n", sizeof sqrt(d));
    printf("sizeof sqrt(long double) = %zu\\n", sizeof sqrt(ld));
    printf("sizeof sqrt(complex)     = %zu\\n", sizeof sqrt(z));

    double complex r = sqrt(z);              /* calls csqrt */
    printf("sqrt(-4+0i) = %.1f%+.1fi\\n", creal(r), cimag(r));
    printf("pow(2.0f, 10) = %.1f\\n", (double)pow(f, 10));
    return 0;
}
`, tryThis: ['Print `sizeof fabs(z)`: `cabs` returns a real `double`, so it is 8.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'The macros hide which function runs. A `float` mixed with a `double` silently uses the `double` version.',
        'You cannot take the address of the generic name to get a function pointer; `&sqrt` after `<tgmath.h>` still means the `double` function.',
        'Complex support is conditional: an implementation that defines `__STDC_NO_COMPLEX__` has no complex versions.',
      ] },
    ],
  },

  /* ─────────────── setjmp.h ─────────────── */
  {
    slug: 'setjmp-h',
    name: '<setjmp.h>',
    summary: 'Non-local jumps: `setjmp` marks a point in a function, `longjmp` jumps back to it from any function called later, skipping every return in between.',
    facts: [['Header', '`<setjmp.h>`'], ['Gives you', 'jmp_buf, setjmp, longjmp'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Typical use', 'escape from deep error paths']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Normally a function returns only to the function that called it. When an error is discovered ten calls deep (a parser reading nested brackets, an interpreter running nested expressions), passing an error code back through every level is long and easy to forget. `<setjmp.h>` lets the outer code save its position once and lets the inner code jump straight back there. It is C\'s low-level relative of exceptions; it has no automatic cleanup.' },
      { t: 'table', head: ['Name', 'Kind', 'What it does', 'Card'], rows: [
        ['`jmp_buf`', 'array type', 'Holds the saved position (registers and the stack position) of one `setjmp` call.', ''],
        ['`setjmp(env)`', 'macro', 'Saves the position in `env` and returns 0. When a later `longjmp(env, v)` jumps back, `setjmp` "returns again", this time with `v`.', '[[fn:setjmp-longjmp]]'],
        ['`longjmp(env, v)`', 'function', 'Jumps back to the `setjmp` that filled `env`; never returns. A `v` of 0 is turned into 1.', '[[fn:setjmp-longjmp]]'],
      ] },
      { t: 'example', id: 'headers/setjmp-h-1', title: 'Leaving a recursive parser on the first error', explain: '`sum_digits` walks the text recursively. For `"1234"` it reaches the end and the totals return normally: 10. For `"12x4"` the call that sees `x` calls `longjmp(on_error, 2)`: all the pending recursive calls are abandoned at once and control reappears at the `setjmp` in `try_parse`, which now returns 2 instead of 0, so the `switch` takes `case 2`. (`setjmp` is used directly as the `switch` expression because the standard allows it only in such simple contexts.) `error_pos` was written before the jump, so it is still valid; it is a file-scope variable, not a local of the function that called `setjmp`.',
        code: `#include <stdio.h>
#include <setjmp.h>

static jmp_buf on_error;
static int error_pos;

static int sum_digits(const char *s, int pos)
{
    if (s[pos] == '\\0')
        return 0;
    if (s[pos] < '0' || s[pos] > '9') {
        error_pos = pos;
        longjmp(on_error, 2);            /* never returns */
    }
    return (s[pos] - '0') + sum_digits(s, pos + 1);
}

static void try_parse(const char *s)
{
    switch (setjmp(on_error)) {          /* 0 now; 2 after a longjmp */
    case 0:
        printf("%-5s -> sum %d\\n", s, sum_digits(s, 0));
        break;
    case 2:
        printf("%-5s -> error 2 at position %d\\n", s, error_pos);
        break;
    default:
        printf("%-5s -> unexpected error\\n", s);
    }
}

int main(void)
{
    try_parse("1234");
    try_parse("12x4");
    try_parse("7");
    return 0;
}
`, tryThis: ['Try the text `"x"`, where the error is at position 0.', 'Pass 0 to `longjmp`: `setjmp` then returns 1, so the `default` branch runs.'] },
      { t: 'sub', text: 'Rules and limitations' },
      { t: 'list', items: [
        'Jumping into a function that has already returned is undefined behaviour: the saved position is only valid while the function that called `setjmp` is still running.',
        'Local variables of that function that were changed after `setjmp` have indeterminate values after the jump unless they are `volatile` ([[kw:volatile]]).',
        '`setjmp` may only appear in a few simple contexts: an `if`, `switch` or loop condition (alone, negated or compared with a constant), or as a whole expression statement. `int x = setjmp(env);` is not one of them in C17, though it works with gcc.',
        'Nothing is cleaned up on the way: memory allocated, files opened or locks taken in the skipped functions stay as they were. Code that uses `longjmp` must release them itself.',
      ] },
    ],
  },

  /* ─────────────── signal.h ─────────────── */
  {
    slug: 'signal-h',
    name: '<signal.h>',
    summary: 'Signals: asynchronous events such as an interrupt request or an arithmetic error. `signal` chooses what happens when one arrives; `raise` sends one to the program itself.',
    facts: [['Header', '`<signal.h>`'], ['Gives you', 'signal, raise, sig_atomic_t, SIGINT…'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Scope here', 'ISO C only; operating systems add much more']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Some events do not happen at a point the program chose: the user presses Ctrl+C, the program divides by zero, the program calls `abort`. The C standard calls them **signals** and gives the program one portable way to react: install a **handler** function that runs when a given signal arrives, or ignore it, or keep the default (usually: end the program). Operating systems define many more signals and functions; the ISO C part is small and is all this card covers.' },
      { t: 'table', head: ['Name', 'Kind', 'Meaning'], rows: [
        ['`signal(sig, handler)`', 'function', 'Installs `handler` for `sig`; returns the previous handler, or `SIG_ERR` on failure. [[fn:signal-raise]]'],
        ['`raise(sig)`', 'function', 'Sends `sig` to the program itself; returns 0 on success. [[fn:signal-raise]]'],
        ['`sig_atomic_t`', 'type', 'An integer type a handler can write in one indivisible step. Use it as `volatile sig_atomic_t`.'],
        ['`SIG_DFL`, `SIG_IGN`', 'handler macros', 'The default action; ignore the signal.'],
        ['`SIG_ERR`', 'macro', 'What `signal` returns when it fails.'],
        ['`SIGABRT`', 'signal', 'Abnormal termination, for example from `abort` ([[fn:abort]]).'],
        ['`SIGFPE`', 'signal', 'An arithmetic error such as integer division by zero.'],
        ['`SIGILL`', 'signal', 'An invalid instruction.'],
        ['`SIGINT`', 'signal', 'An interactive attention request, typically Ctrl+C.'],
        ['`SIGSEGV`', 'signal', 'An invalid memory access.'],
        ['`SIGTERM`', 'signal', 'A request to terminate.'],
      ] },
      { t: 'example', id: 'headers/signal-h-1', title: 'A handler that only sets a flag', explain: 'The first `raise(SIGINT)` runs `on_interrupt`, which does the one thing a portable handler may safely do: store into a `volatile sig_atomic_t` variable. Back in `main`, the loop sees the flag and stops cleanly. `signal` returns the previous handler, and here that is **`SIG_DFL`**, not `on_interrupt`: in strict ISO mode (`-std=c17`) glibc uses the original System V rule and resets a handler to the default as it runs it, so a second Ctrl+C would end the program. Whether the handler stays installed is implementation-defined; a handler that must keep working reinstalls itself with `signal`. After `signal(SIGINT, SIG_IGN)`, the last `raise` is simply ignored.',
        code: `#include <stdio.h>
#include <signal.h>

static volatile sig_atomic_t stop_requested = 0;

static void on_interrupt(int sig)
{
    (void)sig;
    stop_requested = 1;          /* the only thing a handler should do */
}

int main(void)
{
    if (signal(SIGINT, on_interrupt) == SIG_ERR) {
        printf("cannot install handler\\n");
        return 1;
    }

    for (int step = 1; step <= 5; step++) {
        printf("working: step %d\\n", step);
        if (step == 3)
            raise(SIGINT);       /* as if the user pressed Ctrl+C */
        if (stop_requested) {
            printf("stop requested: saving and leaving cleanly\\n");
            break;
        }
    }

    void (*old)(int) = signal(SIGINT, SIG_IGN);
    printf("handler before SIG_IGN: %s\\n",
           old == on_interrupt ? "still on_interrupt" : old == SIG_DFL ? "SIG_DFL (reset when it ran)" : "other");
    raise(SIGINT);               /* ignored now */
    printf("still running after an ignored SIGINT\\n");
    return 0;
}
`, tryThis: ['Replace `SIG_IGN` by `SIG_DFL` and run again: the default action for SIGINT ends the program, so the last line is not printed.'] },
      { t: 'sub', text: 'Rules and limitations' },
      { t: 'list', items: [
        'A handler for a signal that arrives asynchronously may only assign to `volatile sig_atomic_t` (or lock-free atomic) objects and call a very short list of functions (`abort`, `_Exit`, `quick_exit`, `signal` for the same signal). Calling `printf` or `malloc` from it is undefined behaviour, because the signal may arrive in the middle of another `printf` or `malloc`.',
        'Returning from a handler for `SIGFPE`, `SIGILL` or `SIGSEGV` caused by a real computational error is undefined behaviour.',
        'Whether a handler stays installed after it runs, and which signals the system actually generates, are implementation-defined. Programs written for one operating system use that system\'s richer interface instead; it is outside this course.',
      ] },
    ],
  },

  /* ─────────────── locale.h ─────────────── */
  {
    slug: 'locale-h',
    name: '<locale.h>',
    summary: 'Locales: the cultural conventions (decimal point, character set, sort order, money format) the library follows. `setlocale` chooses them; `localeconv` describes the number formats.',
    facts: [['Header', '`<locale.h>`'], ['Gives you', 'setlocale, localeconv, struct lconv, LC_*'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['At startup', 'every program is in the `"C"` locale']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'In much of Europe 3.5 is written 3,5; letters such as é count as alphabetic in French but not in plain ASCII; Swedish sorts å after z. C89 made these conventions a run-time setting called the **locale** instead of hard-coding the American ones. Several library functions consult it: `printf` and `strtod` (decimal point), `isalpha` and friends ([[hdr:ctype-h]]), `strcoll` ([[fn:strcoll-strxfrm]]), `strftime` ([[hdr:time-h]]) and the multibyte functions ([[fn:multibyte-conversions]]).' },
      { t: 'table', head: ['Name', 'Kind', 'What it does'], rows: [
        ['`setlocale(category, name)`', 'function', 'Sets the locale for one category; `name` `"C"` is the minimal default, `""` means "what the environment asks for", `NULL` only queries. Returns the locale name, or `NULL` if it is not available. [[fn:setlocale-localeconv]]'],
        ['`localeconv()`', 'function', 'Returns a pointer to a `struct lconv` describing numbers and money in the current locale. [[fn:setlocale-localeconv]]'],
        ['`struct lconv`', 'type', 'Members such as `decimal_point`, `thousands_sep`, `currency_symbol`.'],
        ['`LC_ALL`', 'category', 'All categories at once.'],
        ['`LC_NUMERIC`', 'category', 'Decimal point for `printf`, `scanf`, `strtod`.'],
        ['`LC_CTYPE`', 'category', 'Character classification and multibyte encoding.'],
        ['`LC_COLLATE`', 'category', '`strcoll`, `strxfrm`.'],
        ['`LC_TIME`', 'category', '`strftime`.'],
        ['`LC_MONETARY`', 'category', 'Money fields of `struct lconv`.'],
      ] },
      { t: 'example', id: 'headers/locale-h-1', title: 'The C locale, and a locale that does not exist', explain: 'Every C program starts in the `"C"` locale, so querying with `NULL` returns `"C"`, the decimal point is `"."` and there is no thousands separator (an empty string). Asking for a locale that is not installed fails: `setlocale` returns `NULL` and nothing changes, so `printf` still writes `3.5`. A real program would call `setlocale(LC_ALL, "")` to follow the user\'s settings; that result depends on the machine, which is why it is not printed here.',
        code: `#include <stdio.h>
#include <locale.h>

int main(void)
{
    printf("current locale : %s\\n", setlocale(LC_ALL, NULL));

    struct lconv *lc = localeconv();
    printf("decimal point  : \\"%s\\"\\n", lc->decimal_point);
    printf("thousands sep  : \\"%s\\"\\n", lc->thousands_sep);

    const char *r = setlocale(LC_NUMERIC, "xx_NOWHERE.UTF-8");
    printf("set xx_NOWHERE : %s\\n", r ? r : "(null): not available");
    printf("printf 3.5     : %.1f\\n", 3.5);
    return 0;
}
`, tryThis: ['On your own computer, try `setlocale(LC_NUMERIC, "de_DE.UTF-8")` and print `3.5` again: if that locale is installed, it prints `3,5`.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'Only `"C"` (and `""`) are guaranteed to be accepted; every other name and its meaning are implementation-defined. The course runner has only the `"C"` locale, so examples here never depend on another one.',
        'The locale is global to the program: changing it in one place changes how every later `printf` writes numbers, which can break file formats that need `.`. Libraries should not change it.',
        'The string `setlocale` returns may be overwritten by the next call; copy it if you need to keep it.',
      ] },
    ],
  },

  /* ─────────────── wchar.h ─────────────── */
  {
    slug: 'wchar-h',
    name: '<wchar.h>',
    summary: 'Wide characters and strings: `wchar_t` text with one element per character, and wide versions of the string, I/O and conversion functions (`wcslen`, `wprintf`, `mbrtowc`…).',
    facts: [['Header', '`<wchar.h>`'], ['Gives you', 'wchar_t, wint_t, mbstate_t, WEOF, wcs…/wmem…/w…printf'], ['Since', 'C95 (Amendment 1)'], ['Link with', 'nothing extra'], ['wchar_t on gcc/Linux', '4 bytes, one Unicode code point']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'A `char` string stores text as bytes. In UTF-8, `é` takes two bytes and `€` three, so `strlen` counts bytes, not characters, and `s[1]` may be half a character ([[lesson:char]]). A **wide character** (`wchar_t`) is big enough for any character of the system\'s character set, so a wide string has one element per character. C95 added `<wchar.h>`: wide versions of almost everything in `<string.h>` and `<stdio.h>`, plus functions that convert between multibyte (`char`) text and wide text.' },
      { t: 'table', head: ['Group', 'Names', 'Card'], rows: [
        ['Types and macros', '`wchar_t`, `wint_t` (holds any `wchar_t` or `WEOF`), `mbstate_t` (conversion state), `WEOF`, `WCHAR_MIN`, `WCHAR_MAX`', ''],
        ['Strings', '`wcslen`, `wcscpy`, `wcsncpy`, `wcscat`, `wcscmp`, `wcschr`, `wcsstr`, `wcstok`, `wmemcpy`, `wmemset`…', '[[fn:wide-strings]]'],
        ['Numbers', '`wcstol`, `wcstod` and the other `wcsto…`', '[[fn:wide-strings]]'],
        ['I/O', '`wprintf`, `fwprintf`, `swprintf`, `wscanf`, `fgetwc`, `fputwc`, `fgetws`, `fputws`, `fwide`…', '[[fn:wide-strings]]'],
        ['Conversion', '`mbrtowc`, `wcrtomb`, `mbsrtowcs`, `wcsrtombs`, `mbrlen`, `mbsinit`, `btowc`, `wctob`', '[[fn:multibyte-conversions]]'],
        ['Time', '`wcsftime`', ''],
      ] },
      { t: 'p', text: 'A wide string literal is written with `L`: `L"héllo"` is an array of `wchar_t`. The compiler converts the source text when it builds the program, so this needs no locale. Printing it is different: converting wide characters back to bytes at run time follows the current locale ([[hdr:locale-h]]).' },
      { t: 'example', id: 'headers/wchar-h-1', title: 'Bytes versus wide characters', explain: 'The source file is UTF-8, so `"héllo"` is 6 bytes (é is the two bytes `C3 A9`) and `strlen` says 6, while `L"héllo"` is 5 `wchar_t` elements and `wcslen` says 5. Each `wchar_t` is 4 bytes with gcc on Linux, and `w[1]` holds the Unicode code point of é, U+00E9. The ASCII-only wide strings can be printed with `%ls` in the `"C"` locale; `wcscmp` compares element by element like `strcmp`.',
        code: `#include <stdio.h>
#include <string.h>
#include <wchar.h>

int main(void)
{
    const char    *s = "héllo";
    const wchar_t *w = L"héllo";

    printf("strlen  = %zu bytes\\n", strlen(s));
    printf("wcslen  = %zu wide characters\\n", wcslen(w));
    printf("sizeof(wchar_t) = %zu\\n", sizeof(wchar_t));
    printf("w[1]    = U+%04lX\\n", (unsigned long)w[1]);

    const wchar_t *a = L"apple", *b = L"apply";
    printf("%ls vs %ls: wcscmp %s 0\\n", a, b, wcscmp(a, b) < 0 ? "<" : ">=");
    return 0;
}
`, tryThis: ['Add `€` to both strings and predict the two lengths (UTF-8 uses 3 bytes for it).'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'The size and encoding of `wchar_t` are implementation-defined: 4 bytes (UTF-32) on Linux, 2 bytes (UTF-16) on Windows, where some characters need two elements. Portable code that needs a fixed encoding uses [[hdr:uchar-h]].',
        'Run-time conversion to and from bytes depends on the locale. In glibc\'s `"C"` locale only ASCII converts, so printing `L"é"` there fails; a program calls `setlocale(LC_ALL, "")` first.',
        'A stream is either byte-oriented or wide-oriented, decided by the first operation on it. Mixing `printf` and `wprintf` on `stdout` is not allowed; pick one ([[fn:wide-strings]] explains `fwide`).',
      ] },
    ],
  },

  /* ─────────────── wctype.h ─────────────── */
  {
    slug: 'wctype-h',
    name: '<wctype.h>',
    summary: 'The wide-character versions of `<ctype.h>`: `iswalpha`, `iswdigit`, `towupper`… plus `wctype`/`iswctype` and `wctrans`/`towctrans` to choose a test or mapping by name.',
    facts: [['Header', '`<wctype.h>`'], ['Gives you', 'isw… tests, towlower, towupper, wctype_t, wctrans_t'], ['Since', 'C95 (Amendment 1); `iswblank` C99'], ['Link with', 'nothing extra'], ['Depends on', 'the `LC_CTYPE` locale']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'The [[hdr:ctype-h]] functions take one byte. When text is held as `wchar_t` ([[hdr:wchar-h]]), each element may be any character, so C95 added the same tests and conversions for wide characters. It also added a way to pick a classification at run time from its name, which is useful for things like regular-expression classes `[:alpha:]`.' },
      { t: 'table', head: ['Names', 'What they do', 'Card'], rows: [
        ['`iswalnum`, `iswalpha`, `iswblank`, `iswcntrl`, `iswdigit`, `iswgraph`, `iswlower`, `iswprint`, `iswpunct`, `iswspace`, `iswupper`, `iswxdigit`', 'Test one `wint_t`: non-zero means yes. Same meaning as the `ctype.h` test without the `w`.', '[[fn:wide-classification]]'],
        ['`towlower`, `towupper`', 'Convert case.', '[[fn:wide-classification]]'],
        ['`wctype_t`, `wctype(name)`, `iswctype(c, t)`', 'Look up a classification by name (`"alpha"`, `"digit"`…) and apply it.', '[[fn:wide-classification]]'],
        ['`wctrans_t`, `wctrans(name)`, `towctrans(c, t)`', 'Look up a mapping by name (`"tolower"`, `"toupper"`) and apply it.', '[[fn:wide-classification]]'],
        ['`wint_t`, `WEOF`', 'Also defined here: the argument type and the end-of-file value.', ''],
      ] },
      { t: 'example', id: 'headers/wctype-h-1', title: 'Tests chosen by name, and what the C locale knows', explain: '`wctype("digit")` returns a handle for the digit test, and `iswctype` applies it: 1 of the characters in `L"a1!"` is a digit. `towctrans(L\'q\', wctrans("toupper"))` is the same as `towupper(L\'q\')`: `Q`. The last line shows the locale limit: in glibc\'s `"C"` locale only ASCII letters are classified, so `iswalpha` of é (U+00E9) is 0 even though é is a letter. After `setlocale(LC_ALL, "")` in a UTF-8 locale it would be non-zero.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <wctype.h>

int main(void)
{
    const wchar_t *text = L"a1!";
    wctype_t digit = wctype("digit");
    int digits = 0;
    for (const wchar_t *p = text; *p; p++)
        if (iswctype((wint_t)*p, digit))
            digits++;
    printf("digits in a1!     : %d\\n", digits);

    wctrans_t up = wctrans("toupper");
    printf("toupper(q)        : %lc\\n", (wint_t)towctrans(L'q', up));
    printf("iswalpha(A)       : %s\\n", iswalpha(L'A') ? "yes" : "no");
    printf("iswalpha(U+00E9)  : %s (in the \\"C\\" locale)\\n", iswalpha(L'\\u00e9') ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try `wctype("punct")` and count the punctuation instead.', 'Ask for `wctype("vowel")`: an unknown name returns 0.'] },
      { t: 'note', tone: 'info', title: 'Results depend on LC_CTYPE', text: 'Which characters count as letters, digits or spaces beyond ASCII is decided by the current locale, and is implementation-defined. Only the basic C characters are guaranteed in the `"C"` locale.' },
    ],
  },

  /* ─────────────── uchar.h ─────────────── */
  {
    slug: 'uchar-h',
    name: '<uchar.h>',
    summary: 'Fixed-encoding character types `char16_t` and `char32_t` (used for UTF-16 and UTF-32 with `u"…"` and `U"…"` literals) and functions converting them to and from multibyte text.',
    facts: [['Header', '`<uchar.h>`'], ['Gives you', 'char16_t, char32_t, mbrtoc16, c16rtomb, mbrtoc32, c32rtomb'], ['Since', 'C11'], ['Link with', 'nothing extra'], ['Encoding', 'UTF-16/UTF-32 when `__STDC_UTF_16__`/`__STDC_UTF_32__` are 1']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '`wchar_t` has a different size and encoding on different systems ([[hdr:wchar-h]]), which makes it awkward for files and network data that must be the same everywhere. C11 added two types with fixed purposes: `char16_t` for UTF-16 code units and `char32_t` for UTF-32 code units (Unicode code points), together with the literal prefixes `u"…"`, `U"…"` and `u8"…"` (UTF-8) and four conversion functions.' },
      { t: 'table', head: ['Name', 'Kind', 'What it does'], rows: [
        ['`char16_t`', 'type', 'An unsigned type for 16-bit code units (same as `uint_least16_t`).'],
        ['`char32_t`', 'type', 'An unsigned type for 32-bit code units (same as `uint_least32_t`).'],
        ['`mbrtoc16`, `mbrtoc32`', 'functions', 'Convert the next multibyte character to `char16_t`/`char32_t`. [[fn:uchar-conversions]]'],
        ['`c16rtomb`, `c32rtomb`', 'functions', 'Convert one code unit back to multibyte bytes. [[fn:uchar-conversions]]'],
        ['`__STDC_UTF_16__`, `__STDC_UTF_32__`', 'predefined macros', 'Defined as 1 when the types use UTF-16 and UTF-32 (gcc defines both).'],
      ] },
      { t: 'example', id: 'headers/uchar-h-1', title: 'One character, three encodings', explain: 'The grinning face U+1F600 lies outside the 16-bit range. In UTF-8 (`u8"…"`, a plain `char` array in C17) it takes 4 bytes; in UTF-16 (`u"…"`) it takes 2 code units, a **surrogate pair** D83D DE00; in UTF-32 (`U"…"`) exactly one code unit holding the code point. `sizeof` of each literal includes its terminating zero element, which is why the program subtracts 1.',
        code: `#include <stdio.h>
#include <uchar.h>

int main(void)
{
    const char     s8[]  = u8"\\U0001F600";
    const char16_t s16[] = u"\\U0001F600";
    const char32_t s32[] = U"\\U0001F600";

    printf("UTF-8 : %zu bytes      :", sizeof s8 - 1);
    for (size_t i = 0; i + 1 < sizeof s8; i++)
        printf(" %02X", (unsigned char)s8[i]);
    printf("\\nUTF-16: %zu code units :", sizeof s16 / sizeof s16[0] - 1);
    for (size_t i = 0; s16[i]; i++)
        printf(" %04X", (unsigned)s16[i]);
    printf("\\nUTF-32: %zu code unit  : %08lX\\n", sizeof s32 / sizeof s32[0] - 1, (unsigned long)s32[0]);
    printf("__STDC_UTF_16__ = %d, __STDC_UTF_32__ = %d\\n", __STDC_UTF_16__, __STDC_UTF_32__);
    return 0;
}
`, tryThis: ['Replace the character with `\\u00E9` (é) and predict the three lengths.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'The literals are converted by the compiler and are always reliable. The four conversion functions convert from and to the **locale\'s** multibyte encoding, so in the `"C"` locale (the only one on the course runner) they handle ASCII only.',
        'C17 has no `printf` conversion for `char16_t` or `char32_t` strings; print code units as numbers, or convert first.',
        'In C23 `u8"…"` literals change type to `char8_t`, so code that stores them in `char` arrays needs a cast there.',
      ] },
    ],
  },

  /* ─────────────── fenv.h ─────────────── */
  {
    slug: 'fenv-h',
    name: '<fenv.h>',
    summary: 'The floating-point environment: test the exception flags (division by zero, overflow, inexact…) and read or change the rounding mode.',
    facts: [['Header', '`<fenv.h>`'], ['Gives you', 'fenv_t, fexcept_t, FE_* macros, fe… functions'], ['Since', 'C99'], ['Link with', '`-lm` (glibc)'], ['Conditional', 'each `FE_` macro exists only if supported; full IEEE 754 when `__STDC_IEC_559__` is defined']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'IEEE 754 floating-point arithmetic ([[ieee754]]) does not stop on an error: `1.0 / 0.0` gives infinity, `sqrt(-1.0)` gives NaN ([[inf-nan]]). Instead the hardware raises **sticky flags** that stay set until cleared, and every operation rounds according to a **rounding mode**. C99 added `<fenv.h>` so that numerical code can check those flags after a computation and choose the rounding direction, for example to compute an interval guaranteed to contain the exact result.' },
      { t: 'table', head: ['Name', 'What it does', 'Card'], rows: [
        ['`FE_DIVBYZERO`, `FE_INEXACT`, `FE_INVALID`, `FE_OVERFLOW`, `FE_UNDERFLOW`, `FE_ALL_EXCEPT`', 'Exception flag bits (each defined only if supported).', ''],
        ['`feclearexcept`, `fetestexcept`, `feraiseexcept`, `fegetexceptflag`, `fesetexceptflag`', 'Clear, test, raise, save and restore flags.', '[[fn:fenv-functions]]'],
        ['`FE_TONEAREST`, `FE_UPWARD`, `FE_DOWNWARD`, `FE_TOWARDZERO`', 'Rounding modes (each defined only if supported).', ''],
        ['`fegetround`, `fesetround`', 'Read and change the rounding mode.', '[[fn:fenv-functions]]'],
        ['`fenv_t`, `fegetenv`, `fesetenv`, `feholdexcept`, `feupdateenv`, `FE_DFL_ENV`', 'Save and restore the whole environment.', '[[fn:fenv-functions]]'],
      ] },
      { t: 'example', id: 'headers/fenv-h-1', title: 'Flags after a division, and rounding 2.5 four ways', explain: 'Dividing 1.0 by a zero held in a `volatile` variable happens at run time and sets `FE_DIVBYZERO`; it is not `FE_INVALID`. 1.0/3.0 cannot be represented exactly, so only `FE_INEXACT` is set. `rint` rounds with the current mode: to nearest (ties to even) gives 2, upward 3, downward 2, toward zero 2; for -2.5, upward gives -2 and downward -3. The mode is put back to `FE_TONEAREST` at the end, because every later calculation would use it.',
        code: `#include <stdio.h>
#include <fenv.h>
#include <math.h>

static void report(const char *what)
{
    printf("%-10s divbyzero=%d invalid=%d inexact=%d\\n", what,
           fetestexcept(FE_DIVBYZERO) != 0, fetestexcept(FE_INVALID) != 0,
           fetestexcept(FE_INEXACT) != 0);
}

int main(void)
{
    volatile double zero = 0.0, one = 1.0, three = 3.0, x = 2.5;

    feclearexcept(FE_ALL_EXCEPT);
    volatile double r = one / zero;
    report("1.0/0.0");
    printf("result %f\\n", r);

    feclearexcept(FE_ALL_EXCEPT);
    r = one / three;
    report("1.0/3.0");

    const int modes[] = {FE_TONEAREST, FE_UPWARD, FE_DOWNWARD, FE_TOWARDZERO};
    const char *names[] = {"to nearest", "upward", "downward", "toward 0"};
    for (int i = 0; i < 4; i++) {
        fesetround(modes[i]);
        printf("%-10s rint(2.5) = %.0f, rint(-2.5) = %.0f\\n", names[i], rint(x), rint(-x));
    }
    fesetround(FE_TONEAREST);
    return 0;
}
`, tryThis: ['Compute `sqrt(-one)` after clearing the flags and check which flag is set.'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'The standard says code that tests flags or changes the rounding mode should use `#pragma STDC FENV_ACCESS ON`. gcc does not implement that pragma (with `-Wall` it warns that it ignores it) and may move or fold calculations; using `volatile`, as above, keeps the operations at run time.',
        'Each `FE_` macro is defined only if the implementation supports it; test with `#ifdef FE_UPWARD`. When `__STDC_IEC_559__` is defined the implementation claims full IEEE 754 support (gcc on x86-64 defines it).',
        'Integer division by zero is not a floating-point exception: it is undefined behaviour ([[division-by-zero]]).',
      ] },
    ],
  },

  /* ─────────────── stdatomic.h ─────────────── */
  {
    slug: 'stdatomic-h',
    name: '<stdatomic.h>',
    summary: 'Atomic types and operations: values that several threads can read and change without data races, such as `atomic_int` with `atomic_fetch_add`.',
    facts: [['Header', '`<stdatomic.h>`'], ['Gives you', 'atomic_int…, atomic_flag, atomic_load/store/fetch_…, memory_order'], ['Since', 'C11'], ['Link with', 'nothing extra for `int`-sized types on gcc'], ['Conditional', 'absent if `__STDC_NO_ATOMICS__` is defined']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'When two threads ([[hdr:threads-h]]) do `count++` on the same `int`, each one loads, adds and stores, and the two sequences can interleave so an increment is lost. Worse, the standard calls such unsynchronised access a **data race**: undefined behaviour. C11 added atomic objects: every operation on them happens as one indivisible step, and the compiler and processor may not reorder memory accesses across them in ways that break the chosen **memory order**. The type qualifier `_Atomic` itself is a keyword ([[kw:atomic]]); this header adds the named types, the operations and the ordering constants.' },
      { t: 'table', head: ['Group', 'Names', 'Card'], rows: [
        ['Types', '`atomic_bool`, `atomic_int`, `atomic_uint`, `atomic_long`, `atomic_size_t`… (each is `_Atomic T`), `atomic_flag`', ''],
        ['Basic operations', '`atomic_init`, `atomic_load`, `atomic_store`, `atomic_exchange`', '[[fn:atomic-operations]]'],
        ['Read-modify-write', '`atomic_fetch_add`, `_sub`, `_or`, `_xor`, `_and` (return the old value)', '[[fn:atomic-operations]]'],
        ['Compare and swap', '`atomic_compare_exchange_strong`, `atomic_compare_exchange_weak`', '[[fn:atomic-operations]]'],
        ['Flags', '`ATOMIC_FLAG_INIT`, `atomic_flag_test_and_set`, `atomic_flag_clear`', '[[fn:atomic-operations]]'],
        ['Ordering', '`memory_order_relaxed`, `_acquire`, `_release`, `_acq_rel`, `_seq_cst`; the `…_explicit` forms; `atomic_thread_fence`', '[[fn:atomic-operations]]'],
        ['Queries', '`ATOMIC_INT_LOCK_FREE` and friends, `atomic_is_lock_free`', ''],
      ] },
      { t: 'example', id: 'headers/stdatomic-h-1', title: 'Atomic operations, one at a time', explain: 'This single-threaded program shows what each operation returns. `atomic_fetch_add` adds 5 and returns the **old** value, 10. `atomic_compare_exchange_strong` changes the value only if it still equals the expected one: the first call expects 15, finds 15 and stores 100; the second expects 15, finds 100, fails and writes the value it found into `expected`. `atomic_flag_test_and_set` returns the previous state, so the first call sees "clear" and the second "set": the basis of a simple lock. `ATOMIC_INT_LOCK_FREE` is 2 on x86-64: `int` atomics never need a hidden lock.',
        code: `#include <stdio.h>
#include <stdbool.h>
#include <stdatomic.h>

int main(void)
{
#ifdef __STDC_NO_ATOMICS__
    printf("this implementation has no atomics\\n");
#else
    atomic_int counter = 10;

    int old = atomic_fetch_add(&counter, 5);
    printf("fetch_add 5: old %d, now %d\\n", old, atomic_load(&counter));

    int expected = 15;
    bool ok = atomic_compare_exchange_strong(&counter, &expected, 100);
    printf("CAS 15->100: %s, now %d\\n", ok ? "done" : "failed", atomic_load(&counter));

    ok = atomic_compare_exchange_strong(&counter, &expected, 200);
    printf("CAS 15->200: %s, expected became %d\\n", ok ? "done" : "failed", expected);

    atomic_flag busy = ATOMIC_FLAG_INIT;
    printf("test_and_set: was %s\\n", atomic_flag_test_and_set(&busy) ? "set" : "clear");
    printf("test_and_set: was %s\\n", atomic_flag_test_and_set(&busy) ? "set" : "clear");
    printf("ATOMIC_INT_LOCK_FREE = %d\\n", ATOMIC_INT_LOCK_FREE);
#endif
    return 0;
}
`, tryThis: ['Use `atomic_exchange(&counter, 7)` and print what it returns.'] },
      { t: 'p', text: 'The real purpose, several threads updating one counter, is shown on [[hdr:threads-h]] (with a mutex) and on [[fn:atomic-operations]].' },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'Atomics are an optional feature: an implementation that defines `__STDC_NO_ATOMICS__` need not provide the header. gcc and clang provide it.',
        'Large or unusual types may not be lock-free; gcc then calls helper functions in `libatomic` and the program must be linked with `-latomic`.',
        'Atomicity covers one operation on one object. Keeping two variables consistent with each other still needs a mutex ([[fn:mutex-functions]]).',
        'The weaker memory orders (`relaxed`, `acquire`, `release`) are easy to get wrong; the default, `seq_cst`, is the safe choice.',
      ] },
    ],
  },

  /* ─────────────── threads.h ─────────────── */
  {
    slug: 'threads-h',
    name: '<threads.h>',
    summary: 'Standard C threads: start functions that run at the same time (`thrd_create`, `thrd_join`) and synchronise them with mutexes, condition variables and thread-specific storage.',
    facts: [['Header', '`<threads.h>`'], ['Gives you', 'thrd_t, mtx_t, cnd_t, tss_t, once_flag and their functions'], ['Since', 'C11'], ['Link with', 'nothing extra on glibc 2.34+ (`-pthread` on older systems)'], ['Conditional', 'absent if `__STDC_NO_THREADS__` is defined']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Before C11 the language itself knew nothing about threads: every program used an operating-system library. C11 defined a **memory model** (what one thread is guaranteed to see of another\'s writes), the `_Thread_local` storage class ([[kw:thread-local]], [[storage-duration]]) and this small portable threading library. Each function returns a status: `thrd_success`, `thrd_error`, `thrd_nomem`, `thrd_busy` or `thrd_timedout`.' },
      { t: 'table', head: ['Group', 'Names', 'Card'], rows: [
        ['Threads', '`thrd_t`, `thrd_start_t`, `thrd_create`, `thrd_join`, `thrd_detach`, `thrd_exit`, `thrd_current`, `thrd_equal`, `thrd_sleep`, `thrd_yield`', '[[fn:thread-functions]]'],
        ['Mutexes', '`mtx_t`, `mtx_init` (`mtx_plain`, `mtx_timed`, `mtx_recursive`), `mtx_lock`, `mtx_trylock`, `mtx_timedlock`, `mtx_unlock`, `mtx_destroy`', '[[fn:mutex-functions]]'],
        ['Condition variables', '`cnd_t`, `cnd_init`, `cnd_wait`, `cnd_timedwait`, `cnd_signal`, `cnd_broadcast`, `cnd_destroy`', '[[fn:condition-variables]]'],
        ['Thread-specific storage', '`tss_t`, `tss_create`, `tss_get`, `tss_set`, `tss_delete`, `TSS_DTOR_ITERATIONS`', '[[fn:thread-functions]]'],
        ['Run once', '`once_flag`, `ONCE_FLAG_INIT`, `call_once`', '[[fn:thread-functions]]'],
        ['Macro', '`thread_local` (spelling of `_Thread_local`)', '[[kw:thread-local]]'],
      ] },
      { t: 'example', id: 'headers/threads-h-1', title: 'Two threads, one counter, one mutex', explain: 'Two threads run `worker` at the same time, each adding 1 to `total` 100000 times. Because every increment happens between `mtx_lock` and `mtx_unlock`, the two threads never interleave inside the read-add-write, so the final total is exactly 200000 on every run. Each thread also counts in its own local variable and returns it; `thrd_join` waits for the thread to finish and collects that return value. The order in which the threads run is not fixed, which is why the program prints nothing from inside them.',
        code: `#include <stdio.h>
#include <threads.h>

static long total = 0;
static mtx_t lock;

static int worker(void *arg)
{
    int times = *(int *)arg, mine = 0;
    for (int i = 0; i < times; i++) {
        mtx_lock(&lock);
        total++;                  /* only one thread at a time is here */
        mtx_unlock(&lock);
        mine++;
    }
    return mine;                  /* collected by thrd_join */
}

int main(void)
{
    int times = 100000;
    thrd_t a, b;
    if (mtx_init(&lock, mtx_plain) != thrd_success)
        return 1;
    if (thrd_create(&a, worker, &times) != thrd_success ||
        thrd_create(&b, worker, &times) != thrd_success)
        return 1;

    int ra, rb;
    thrd_join(a, &ra);
    thrd_join(b, &rb);
    mtx_destroy(&lock);
    printf("thread a counted %d, thread b counted %d\\n", ra, rb);
    printf("total = %ld (expected %d)\\n", total, 2 * times);
    return 0;
}
`, tryThis: ['Remove the lock and unlock lines and run it several times: the total is now usually less than 200000, and the program has a data race (undefined behaviour).'] },
      { t: 'sub', text: 'Limitations' },
      { t: 'list', items: [
        'Threads are an optional feature: `__STDC_NO_THREADS__` is defined where the header is missing. glibc has provided it since 2.28 and, since 2.34, in the main C library; some other C libraries still lack it.',
        'The library is deliberately small: no thread priorities, no read-write locks, no thread pools. Real systems often use their operating system\'s richer threading interface, which is outside this course.',
        'Programs that use threads may print in a different order on each run. This example only prints after `thrd_join`, so its output is the same every time; the online compiler may not support threads.',
      ] },
    ],
  },
];
