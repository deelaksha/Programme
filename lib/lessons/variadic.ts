import type { Lesson } from '../lessons';

const SUM = `#include <stdio.h>
#include <stdarg.h>

int sum(int count, ...)
{
    va_list args;
    va_start(args, count);

    int total = 0;

    for (int i = 0; i < count; i++)
        total += va_arg(args, int);

    va_end(args);
    return total;
}
`;

/** The educational printf: the same code the VarargLab model follows step by step. */
const MINI_PRINTF = `#include <stdio.h>
#include <stdarg.h>

static int print_int(int v)
{
    char digits[12];
    int len = 0, n = 0;
    /* negate in unsigned arithmetic: works for INT_MIN too */
    unsigned int u = v < 0 ? 0u - (unsigned int)v : (unsigned int)v;
    if (v < 0) {
        putchar('-');
        n++;
    }
    do {
        digits[len++] = (char)('0' + u % 10);
        u /= 10;
    } while (u != 0);
    while (len > 0) {
        putchar(digits[--len]);
        n++;
    }
    return n;
}

static int print_hex(unsigned int u)
{
    char digits[8];
    int len = 0, n = 0;
    do {
        digits[len++] = "0123456789abcdef"[u % 16];
        u /= 16;
    } while (u != 0);
    while (len > 0) {
        putchar(digits[--len]);
        n++;
    }
    return n;
}

static int print_str(const char *s)
{
    int n = 0;
    while (*s != '\\0') {
        putchar(*s++);
        n++;
    }
    return n;
}

/* Supports %d %c %s %x and %%. Returns the number of characters written. */
int mini_printf(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    int n = 0;
    for (const char *p = fmt; *p != '\\0'; p++) {
        if (*p != '%') {
            putchar(*p);
            n++;
            continue;
        }
        p++;                                  /* look at the conversion letter */
        switch (*p) {
        case 'd': n += print_int(va_arg(ap, int)); break;
        case 'c': putchar(va_arg(ap, int)); n++; break;
        case 's': n += print_str(va_arg(ap, char *)); break;
        case 'x': n += print_hex(va_arg(ap, unsigned int)); break;
        case '%': putchar('%'); n++; break;
        case '\\0': p--; break;                /* a lone % at the end: stop */
        default: putchar('%'); putchar(*p); n += 2; break;
        }
    }
    va_end(ap);
    return n;
}
`;

export const lesson: Lesson = {
  id: 'variadic',
  group: 'C in depth',
  title: 'Variadic functions and stdarg.h',
  icon: 'Ellipsis',
  color: '#e8590c',
  tagline: 'How printf takes any number of arguments: the ellipsis, va_list, va_start, va_arg, va_copy and va_end, the default argument promotions, and your own sum, max, average, logger and printf.',
  minutes: 60,
  keyPoints: [
    'A **variadic** function has at least one named parameter followed by `...`: `int sum(int count, ...)`. The caller may pass any number of extra arguments of any type.',
    'The callee reads them with `<stdarg.h>`: `va_list ap;` declares a cursor, `va_start(ap, last_named)` sets it after the last named parameter, each `va_arg(ap, T)` fetches the next argument **as type T**, and `va_end(ap)` finishes. Every `va_start` (and `va_copy`) needs its `va_end` in the same function.',
    'The function cannot ask how many arguments it got or of which types. It must be told: by a **count**, by a **sentinel** value such as a final `NULL`, or by a **format string** that describes them, as in `printf`.',
    'Extra arguments undergo the **default argument promotions**: `char`, `short` and `_Bool` arrive as `int`, `float` arrives as `double`. So `va_arg(ap, char)` and `va_arg(ap, float)` are always wrong.',
    'Fetching a type that does not match what was passed (an `int` read as `double`), or fetching more arguments than were passed, is **undefined behaviour**. The compiler cannot check it, except for `printf`-family format strings.',
    '`va_copy(dest, src)` makes a second cursor at the same position, so the arguments can be traversed twice.',
    'To pass the extra arguments on to another function, pass the `va_list` to a **v-function**: `vprintf`, `vfprintf`, `vsnprintf`. You cannot forward `...` itself.',
  ],
  blocks: [
    { t: 'p', text: '`printf("%d\\n", x)` has two arguments; `printf("%s is %d years and %.1f m\\n", name, age, height)` has four. Every function you have written so far takes a fixed number of parameters of fixed types, so how can one function accept both calls? The answer is a **variadic function**: its parameter list ends with `...` (an ellipsis), meaning "and any number of further arguments". `printf`, `scanf`, `fprintf` and `snprintf` are all variadic.' },
    { t: 'p', text: 'This lesson shows the mechanism behind them, the `<stdarg.h>` header ([[hdr:stdarg-h]]), and uses it to write five functions: a sum, a maximum, an average, a logging function and a small `printf`. The short version already on the `printf` card ([[varargs]]) is the motivation; here is the complete picture.' },

    /* ───────────────────────── fixed + variable ───────────────────────── */
    { t: 'h', slug: 'fixed-and-variable-arguments', text: 'Fixed arguments, the ellipsis and the promotions' },
    { t: 'code', code: `int printf(const char *format, ...);
int sum(int count, ...);
double average(int count, ...);` },
    { t: 'table', head: ['Part', 'Meaning'], rows: [
      ['**fixed (named) parameters**', 'Ordinary parameters with names and types, such as `format` or `count`. In C17 there must be at least one: `int f(...)` is not allowed.'],
      ['`...` (ellipsis)', 'Must be last. Any number of extra arguments may follow the named ones in a call, including none.'],
      ['**variable arguments**', 'The extra values in a call, such as `10, 20, 30` in `sum(3, 10, 20, 30)`. They have no names inside the function; they are reached in order through a `va_list`.'],
    ] },
    { t: 'p', text: 'For a named parameter the compiler knows the type, so it converts the argument to it. For an argument that falls into `...` there is no declared type, so the compiler applies a fixed set of conversions instead, the **default argument promotions** ([[default-argument-promotions]]):' },
    { t: 'table', head: ['Argument written as', 'Arrives in the function as', 'So read it with'], rows: [
      ['`char`, `signed char`, `unsigned char`, `short`, `unsigned short`, `_Bool`', '`int` ([[integer-promotion]])', '`va_arg(ap, int)`'],
      ['`float`', '`double`', '`va_arg(ap, double)`'],
      ['`int`, `long`, `long long`, their unsigned versions, `double`, `long double`, pointers', 'unchanged', 'the same type'],
    ] },
    { t: 'example', id: 'variadic-promotions', title: 'A char, a short, a _Bool and a float arrive promoted',
      explain: '`show` reads one extra argument per letter of `kinds`: `i` reads an `int`, `d` reads a `double`. The caller passes a `char` holding `A`, a `short`, a `_Bool` and a `float`, but they arrive as `int` 65, `int` -7, `int` 1 and `double` 0.5, so reading them as `int`, `int`, `int`, `double` is correct. Reading the `char` with `va_arg(ap, char)` would be wrong: no `char` was ever passed.',
      code: `#include <stdio.h>
#include <stdarg.h>

/* One letter per extra argument: 'i' = int, 'd' = double. */
void show(const char *kinds, ...)
{
    va_list ap;
    va_start(ap, kinds);
    for (const char *k = kinds; *k != '\\0'; k++) {
        if (*k == 'i')
            printf("int    %d\\n", va_arg(ap, int));
        else
            printf("double %g\\n", va_arg(ap, double));
    }
    va_end(ap);
}

int main(void)
{
    char c = 'A';
    short s = -7;
    _Bool flag = 1;
    float f = 0.5f;
    show("iiid", c, s, flag, f);   /* char, short, _Bool become int; float becomes double */
    return 0;
}
` },

    /* ───────────────────────── stdarg ───────────────────────── */
    { t: 'h', slug: 'va-list-va-start-va-arg-va-end', text: 'va_list, va_start, va_arg and va_end', id: 'stdarg-basics' },
    { t: 'p', text: 'Here is a complete variadic function. `sum(4, 10, 20, 30, 40)` has one named argument, the count 4, and four variable ones.' },
    { t: 'example', id: 'variadic-sum', title: 'A variable argument sum',
      explain: '`count` says how many extra arguments to read. `va_start` positions the cursor just after `count`. The loop runs 4 times; each `va_arg(args, int)` returns the next argument as an `int` and advances the cursor: 10, then 20, 30 and 40, so `total` becomes 100. `va_end` releases whatever `va_start` set up, and the function returns 100.',
      code: `${SUM}
int main(void)
{
    printf("%d\\n", sum(4, 10, 20, 30, 40));
    return 0;
}
`, tryThis: ['Call `sum(2, 10, 20, 30, 40)`: the last two arguments are passed but never read. That is allowed.', 'Call `sum(0)` and predict the result.'] },
    { t: 'table', head: ['Part', 'What it is', 'Rules'], rows: [
      ['`va_list args;`', 'A type from `<stdarg.h>` that holds the traversal state: where the next argument is. Its contents are implementation-specific.', 'Declare one per traversal. Do not look inside it.'],
      ['`va_start(args, count);`', 'Starts the traversal just after the named parameter given.', 'The second argument must be the **last** named parameter. Call it once before the first `va_arg`.'],
      ['`va_arg(args, int)`', 'Returns the next argument, interpreted as the type given, and advances the cursor.', 'The type must match the **promoted** type of the argument actually passed. Never ask for more arguments than were passed.'],
      ['`va_end(args);`', 'Ends the traversal and releases its resources.', 'Required before the function returns, for every `va_start` and `va_copy`.'],
      ['`va_copy(dst, src);`', 'Makes `dst` a copy of `src` at its current position.', 'Each copy needs its own `va_end`.'],
    ] },
    { t: 'p', text: '`va_start`, `va_arg`, `va_copy` and `va_end` are macros (or built into the compiler); that is why `va_arg` can take a **type** as its second argument, which no function could.' },
    { t: 'p', text: 'Step through the same loop, recorded with gdb. Watch `total` and `i`: the value added each time is the argument `va_arg` returned.' },
    { t: 'trace', id: 'variadic-trace-sum', title: 'sum(3, 10, 20, 30), step by step', max: 40,
      code: `${SUM}
int main(void)
{
    int result = sum(3, 10, 20, 30);
    printf("%d\\n", result);
    return 0;
}
`, explain: 'The debugger shows the named parameter `count` and the locals; the extra arguments have no names, so they appear only through what `va_arg` returns.' },
    { t: 'p', text: 'The lab below is a **conceptual** model: it draws the extra arguments as a list and the cursor moving along it. Where a real implementation keeps them (registers, the stack, a mixture) depends on the platform\'s calling convention, and portable C never depends on it. Change the count and the values. Try a count larger than the number of arguments, or an argument such as `2.5`.' },
    { t: 'visual', name: 'varargLab', preset: 'sum' },

    /* ───────────────────────── stopping ───────────────────────── */
    { t: 'h', slug: 'how-the-function-knows-when-to-stop', text: 'How the function knows when to stop' },
    { t: 'p', text: 'Nothing in `<stdarg.h>` tells the callee how many arguments there are. There is no "end of arguments" check, and reading past the last one is undefined behaviour. Every variadic function therefore uses one of three conventions:' },
    { t: 'table', head: ['Convention', 'How it works', 'Example', 'Risk'], rows: [
      ['**count**', 'a named parameter says how many follow', '`sum(4, 10, 20, 30, 40)`', 'a wrong count reads too few or too many'],
      ['**sentinel**', 'a special final value marks the end', '`join("a", "b", "c", (char *)NULL)`', 'forgetting the sentinel reads past the end'],
      ['**format string**', 'a string describes how many and which types', '`printf("%d %s", n, s)`', 'a mismatched format reads the wrong types'],
    ] },
    { t: 'example', id: 'variadic-max', title: 'Maximum of any number of integers (a count)',
      explain: '`max_of` starts with `INT_MIN`, the smallest `int`, so any value read replaces it. `max_of(3, 4, -9, 12)` reads 4, -9 and 12 and returns 12. With only negative values the answer is the largest of them, -3. The characters `\'z\'` and `\'a\'` are promoted to the `int`s 122 and 97, so the result is 122. `max_of(0)` reads nothing and returns `INT_MIN`; a real API would document that or require `count >= 1`.',
      code: `#include <stdio.h>
#include <stdarg.h>
#include <limits.h>

int max_of(int count, ...)
{
    va_list args;
    va_start(args, count);
    int best = INT_MIN;
    for (int i = 0; i < count; i++) {
        int v = va_arg(args, int);
        if (v > best)
            best = v;
    }
    va_end(args);
    return best;
}

int main(void)
{
    printf("max_of(3, 4, -9, 12)       = %d\\n", max_of(3, 4, -9, 12));
    printf("max_of(4, -5, -3, -8, -3)  = %d\\n", max_of(4, -5, -3, -8, -3));
    printf("max_of(2, 'z', 'a')        = %d\\n", max_of(2, 'z', 'a'));
    printf("max_of(0)                  = %d\\n", max_of(0));
    return 0;
}
`, tryThis: ['Write `min_of` the same way, starting from `INT_MAX`.'] },
    { t: 'p', text: 'With a **sentinel** the caller ends the list with a value that cannot be real data. For strings that is a null pointer. Write it as `(char *)NULL`: the macro `NULL` may be a plain `0` of type `int`, and an `int` passed where `va_arg` expects a `char *` does not match.' },
    { t: 'example', id: 'variadic-sentinel', title: 'Reading strings until a NULL sentinel',
      explain: 'The first string is the named parameter `first`; the loop then fetches `char *` arguments until it gets the null pointer. `"red"`, `"green"` and `"blue"` are printed in brackets and their lengths 3 + 5 + 4 = 12 are added. The second call has a single word. Without the final `(char *)NULL` the loop would keep calling `va_arg` past the last argument: undefined behaviour.',
      code: `#include <stdio.h>
#include <stdarg.h>
#include <string.h>

size_t total_length(const char *first, ...)
{
    va_list ap;
    va_start(ap, first);
    size_t total = 0;
    for (const char *s = first; s != NULL; s = va_arg(ap, char *)) {
        printf("[%s]", s);
        total += strlen(s);
    }
    va_end(ap);
    printf("\\n");
    return total;
}

int main(void)
{
    printf("total = %zu\\n", total_length("red", "green", "blue", (char *)NULL));
    printf("total = %zu\\n", total_length("C", (char *)NULL));
    return 0;
}
` },
    { t: 'visual', name: 'varargLab', preset: 'max' },

    /* ───────────────────────── average + mismatch ───────────────────────── */
    { t: 'h', slug: 'average-and-mismatched-types', text: 'Average: reading doubles, and why types must match' },
    { t: 'example', id: 'variadic-average', title: 'Average of several values',
      explain: '`average` reads `count` arguments as `double`. `1.0 + 2.5 + 4.0` = 7.5, divided by 3 gives 2.50. The `float` `85.5f` is promoted to `double` by the caller, so reading it as `double` is correct: (90 + 85.5 + 77.25 + 100) / 4 = 88.1875, printed as 88.19. With a count of 0 the function returns 0.0 instead of dividing by zero.',
      code: `#include <stdio.h>
#include <stdarg.h>

double average(int count, ...)
{
    va_list args;
    va_start(args, count);
    double total = 0.0;
    for (int i = 0; i < count; i++)
        total += va_arg(args, double);
    va_end(args);
    return count > 0 ? total / count : 0.0;
}

int main(void)
{
    printf("%.2f\\n", average(3, 1.0, 2.5, 4.0));
    printf("%.2f\\n", average(4, 90.0, 85.5f, 77.25, 100.0));
    printf("%.2f\\n", average(0));
    /* average(2, 1, 2) would be undefined behaviour: 1 and 2 are ints */
    return 0;
}
` },
    { t: 'note', tone: 'warn', title: 'average(2, 1, 2) is a bug the compiler cannot see', text: 'The arguments `1` and `2` are `int`s. Nothing converts them to `double`, because the prototype says only `...`. `va_arg(args, double)` then reads an `int` as if it were a `double`: **undefined behaviour**. On some platforms the result is garbage, on others the values are taken from a different place entirely. The program may "work" with one compiler and fail with another, so no output is shown here. Write `average(2, 1.0, 2.0)` or cast: `average(2, (double)a, (double)b)`.' },
    { t: 'p', text: 'The same applies to every mismatch: `%d` with a `double`, `%s` with an `int`, `%ld` with an `int`. For the standard `printf` and `scanf` families gcc checks the format string against the arguments (`-Wformat`, part of `-Wall`); for your own variadic functions it checks nothing. The precise rule (C17 7.16.1.1) allows only two loose matches: a signed and an unsigned type of the same size when the value fits both, and `void *` with a `char *`.' },
    { t: 'p', text: 'In the lab, give `average` the argument `1` instead of `1.0` and see where the traversal stops.' },
    { t: 'visual', name: 'varargLab', preset: 'average' },

    /* ───────────────────────── va_copy ───────────────────────── */
    { t: 'h', slug: 'va-copy-walking-the-arguments-twice', text: 'va_copy: walking the arguments twice', id: 'va-copy' },
    { t: 'p', text: 'A `va_list` moves forward only. Some functions need two passes: the first to compute something (a total, a length), the second to use it. `va_copy` saves a second cursor at the current position before the first pass starts. Simply assigning one `va_list` to another (`again = ap;`) is not portable: on some platforms `va_list` is an array type.' },
    { t: 'example', id: 'variadic-va-copy', title: 'Mean and deviations in two passes',
      explain: 'Right after `va_start`, `va_copy(again, ap)` makes a second cursor at the first extra argument. The first pass uses `ap` to sum the values (10 + 20 + 30 + 40 = 100, mean 25.00) and ends it with `va_end(ap)`. The second pass reads the same arguments again through `again` and prints each minus the mean: -15, -5, +5, +15. For 1, 2, 4 the mean is 7 / 3 = 2.33, and the deviations are -1.33, -0.33 and +1.67. Both cursors get their own `va_end`.',
      code: `#include <stdio.h>
#include <stdarg.h>

void print_deviations(int count, ...)
{
    va_list ap, again;
    va_start(ap, count);
    va_copy(again, ap);              /* a second cursor at the same position */

    int total = 0;
    for (int i = 0; i < count; i++)
        total += va_arg(ap, int);
    va_end(ap);

    double mean = count > 0 ? (double)total / count : 0.0;
    printf("mean %.2f:", mean);
    for (int i = 0; i < count; i++)
        printf(" %+.2f", va_arg(again, int) - mean);
    va_end(again);
    printf("\\n");
}

int main(void)
{
    print_deviations(4, 10, 20, 30, 40);
    print_deviations(3, 1, 2, 4);
    return 0;
}
` },

    /* ───────────────────────── logging, v-functions ───────────────────────── */
    { t: 'h', slug: 'forwarding-arguments-a-logging-function', text: 'Forwarding the arguments: a logging function' },
    { t: 'p', text: 'A logging function should accept a format and arguments just like `printf`, add something (a number, a level) and print. But it cannot call `printf(fmt, ...)`: there is no way to pass "my `...`" on. Instead, the standard library has a **v-version** of every printf-family function that takes a `va_list` in place of the `...`: `vprintf`, `vfprintf`, `vsprintf`, `vsnprintf` (and `vscanf`, `vfscanf`, `vsscanf` for input). See [[fn:vprintf-family]].' },
    { t: 'code', code: `int vprintf(const char *format, va_list ap);
int vfprintf(FILE *stream, const char *format, va_list ap);
int vsnprintf(char *buf, size_t size, const char *format, va_list ap);` },
    { t: 'example', id: 'variadic-log', title: 'A logger built on vfprintf and vsnprintf',
      explain: '`log_message` prints its own prefix (a running number and the level), then hands the format and its `va_list` to `vfprintf`, which does all the formatting: `%d`, `%s` and `%.1f%%` work exactly as in `printf`. `format_message` does the same with `vsnprintf` into a 16-byte buffer. Like `snprintf`, it writes at most 15 characters plus `\\0` and returns how many characters the **whole** text needs: 29. So the caller can see the message was cut to `user maria logg` and allocate more if needed ([[fn:snprintf]]).',
      code: `#include <stdio.h>
#include <stdarg.h>

static int line_no = 0;

void log_message(FILE *out, const char *level, const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    fprintf(out, "[%03d] %-5s ", ++line_no, level);
    vfprintf(out, fmt, ap);          /* fprintf, but taking our va_list */
    va_end(ap);
    fputc('\\n', out);
}

int format_message(char *buf, size_t size, const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    int needed = vsnprintf(buf, size, fmt, ap);
    va_end(ap);
    return needed;
}

int main(void)
{
    log_message(stdout, "INFO", "server started on port %d", 8080);
    log_message(stdout, "WARN", "disk %s is %.1f%% full", "data", 91.5);
    log_message(stdout, "ERROR", "%d of %d jobs failed", 2, 17);

    char small[16];
    int needed = format_message(small, sizeof small, "user %s logged in %d times", "maria", 12);
    printf("needed %d characters, buffer holds \\"%s\\"\\n", needed, small);
    return 0;
}
`, tryThis: ['Send the `ERROR` line to `stderr` instead of `stdout`.', 'Make `small` 32 bytes and check that the whole message fits.'] },
    { t: 'note', tone: 'info', title: 'A va_list can be used once', text: 'After `vfprintf(out, fmt, ap)` the state of `ap` is indeterminate: you may only `va_end` it. To format the same arguments twice (for example to a file and to the screen), `va_copy` first and pass each copy to one call.' },
    { t: 'p', text: 'gcc can check the format string of your own printf-like function if you declare it with `__attribute__((format(printf, 3, 4)))` (format is parameter 3, the arguments start at 4). This is a gcc and clang extension, not standard C, but it is widely used in real code.' },

    /* ───────────────────────── mini printf ───────────────────────── */
    { t: 'h', slug: 'a-simplified-printf', text: 'A simplified printf', id: 'mini-printf' },
    { t: 'p', text: 'Now everything comes together. `mini_printf` walks the format string ([[format-string]]): ordinary characters are copied, and each `%` conversion decides **which type to fetch next** with `va_arg`. That is the only place type information comes from, which is exactly why a wrong format is undefined behaviour in the real `printf` ([[fn:printf]]).' },
    { t: 'table', head: ['Conversion', '`va_arg` type', 'Why that type', 'Printed by'], rows: [
      ['`%d`', '`int`', 'the argument is an `int` (or a promoted `char`/`short`)', '`print_int`: digits by repeated `% 10`, most significant first'],
      ['`%c`', '`int`', 'a `char` argument was promoted to `int`', '`putchar`, which converts it back to `unsigned char`'],
      ['`%s`', '`char *`', 'a string argument is a pointer to its first character', '`print_str`: characters until `\\0`'],
      ['`%x`', '`unsigned int`', 'hexadecimal shows the bits of an unsigned value', '`print_hex`: digits by repeated `% 16`'],
      ['`%%`', 'none', 'prints a literal `%`', '`putchar(\'%\')`'],
    ] },
    { t: 'note', tone: 'info', title: 'What this printf leaves out', text: '`mini_printf` is a teaching model of the argument walk, not a replacement for `printf`. It handles only `%d`, `%c`, `%s`, `%x` and `%%`, with **no** flags, field width, precision or length modifiers (`%5d`, `%-8s`, `%.2f`, `%ld` and `%zu` are not understood), no floating-point conversions, no `%p`, `%u` or `%o`, and no output-error reporting. An unknown conversion is printed as text, where the real `printf` has undefined behaviour. Every piece of the full syntax is shown step by step in the format-string walkthrough on [[printf-output]].' },
    { t: 'example', id: 'variadic-mini-printf', title: 'mini_printf with %d %c %s %x and %%',
      explain: 'In the first call the format asks for `%s`, `%d`, `%x` and `%c`, so the arguments are fetched as `char *` ("Ann"), `int` (42), `unsigned int` (42, printed as `2a`) and `int` (`A`, promoted from `char`). `%%` prints `%` without using an argument. The call writes 31 characters including the newline, and returns 31. `INT_MIN` prints correctly because `print_int` negates in `unsigned` arithmetic, where -(-2147483648) does not overflow. `%f` is not supported, so it is printed as the two characters `%f`.',
      code: `${MINI_PRINTF}
#include <limits.h>

int main(void)
{
    int n = mini_printf("%s scored %d points (0x%x) %c%%\\n", "Ann", 42, 42, 'A');
    mini_printf("that line was %d characters\\n", n);
    mini_printf("negative: %d, smallest int: %d\\n", -305, INT_MIN);
    mini_printf("unsupported %f is printed as text\\n");
    return 0;
}
`, tryThis: ['Add `%u` for `unsigned int` in decimal.', 'Add `%b` for binary: a `print_base(unsigned int u, unsigned base)` helper can then replace `print_hex`.'] },
    { t: 'p', text: 'Edit the format and the arguments in the lab. The highlighted character in the format string is where `mini_printf` is; each conversion fetches the next argument with the type it names. Try `%s` with a number, or a format that asks for one more argument than you pass.' },
    { t: 'visual', name: 'varargLab', preset: 'printf' },
    { t: 'sub', text: 'Limitations of this educational version' },
    { t: 'list', items: [
      'No flags, width, precision or length modifiers: `%5d`, `%-10s`, `%.2f`, `%ld`, `%zu` are not understood.',
      'No floating point at all. Printing a `double` correctly (rounding to the right number of digits) is the hardest part of a real `printf`.',
      'It calls `putchar` once per character. The real `printf` formats into the stream buffer and handles write errors; this version ignores `EOF` from `putchar`.',
      'A `NULL` passed for `%s` crashes `print_str`; for the real `printf` it is undefined behaviour too (glibc happens to print `(null)`).',
      'Unknown conversions are printed as they are, which is a choice of this implementation; for the real `printf` an invalid conversion is undefined behaviour.',
      'Nothing checks the arguments against the format. gcc checks calls to the real `printf` for you; it cannot check `mini_printf` unless you add the `format` attribute shown above.',
    ] },

    /* ───────────────────────── mistakes ───────────────────────── */
    { t: 'h', slug: 'variadic-mistakes', text: 'Common mistakes with variadic functions' },
    { t: 'table', head: ['Mistake', 'Why it is wrong', 'Fix'], rows: [
      ['`va_arg(ap, char)`, `va_arg(ap, short)`, `va_arg(ap, float)`', 'those types are never passed: they were promoted. gcc warns and inserts a deliberate crash.', 'read `int` or `double`, then convert'],
      ['passing `1` where the function reads `double`', 'an `int` is not converted to `double` through `...`', 'write `1.0` or cast'],
      ['count larger than the arguments passed', 'reads past the last argument: undefined behaviour', 'keep count and arguments together; prefer a sentinel or a format'],
      ['`NULL` as a sentinel for pointers', '`NULL` may be the `int` 0', '`(char *)NULL`'],
      ['missing `va_end`', 'undefined behaviour; on some platforms resources leak', 'one `va_end` for each `va_start` and `va_copy`, in the same function'],
      ['using a `va_list` after passing it to `vprintf`', 'its state is indeterminate afterwards', '`va_copy` before the call'],
      ['`va_start(ap, first)` when `first` is not the last named parameter', 'undefined behaviour', 'name the parameter just before `...`'],
      ['calling a variadic function without a prototype in scope', 'the call may be set up wrongly', 'include the header or declare it with `...`'],
    ] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'variadic-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Most of these exercises are checked by a test program that calls **your function** with values read from the test input, so the function itself must be right, not just the output of your `main`.' },
    { t: 'exercise', id: 'variadic-ex-sum-squares', kind: 'complete', level: 'easy', title: 'Sum of squares',
      task: 'Complete `sum_squares(int count, ...)`: it must read `count` extra `int` arguments and return the sum of their squares. `sum_squares(3, 1, 2, 3)` returns 1 + 4 + 9 = 14. The test program calls it with counts from 0 to 5.',
      starter: `#include <stdio.h>
#include <stdarg.h>

int sum_squares(int count, ...)
{
    va_list args;
    va_start(args, count);
    int total = 0;
    /* TODO: read count ints and add the square of each to total */
    va_end(args);
    return total;
}

int main(void)
{
    printf("%d\\n", sum_squares(3, 1, 2, 3));
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdarg.h>

int sum_squares(int count, ...)
{
    va_list args;
    va_start(args, count);
    int total = 0;
    for (int i = 0; i < count; i++) {
        int v = va_arg(args, int);
        total += v * v;
    }
    va_end(args);
    return total;
}

int main(void)
{
    printf("%d\\n", sum_squares(3, 1, 2, 3));
    return 0;
}
`,
      harness: `#include <stdio.h>
int sum_squares(int count, ...);
int main(void)
{
    int n, v[5];
    while (scanf("%d %d %d %d %d %d", &n, &v[0], &v[1], &v[2], &v[3], &v[4]) == 6)
        printf("sum_squares(%d, ...) = %d\\n", n, sum_squares(n, v[0], v[1], v[2], v[3], v[4]));
    return 0;
}
`,
      tests: [
        { stdin: '3 1 2 3 0 0\n', fn: true, label: 'sum_squares(3, 1, 2, 3)' },
        { stdin: '5 1 2 3 4 5\n2 -3 4 9 9 9\n', fn: true, label: 'five values; extra arguments ignored' },
        { stdin: '0 7 7 7 7 7\n1 -10 0 0 0 0\n', fn: true, label: 'count 0 and 1' },
      ],
      hints: ['Read each value once into a variable: `int v = va_arg(args, int);` then add `v * v`. Calling `va_arg` twice would fetch two different arguments.'],
      explain: 'The test passes five values every time but sets `count` lower: the extra ones are never fetched, which is allowed.' },

    { t: 'exercise', id: 'variadic-ex-average-float', kind: 'fix', level: 'medium', title: 'An average that reads the wrong type',
      task: '`average_of(count, ...)` should return the average of `count` floating-point arguments (0.0 when count is 0). The program crashes. gcc even warns about the line. Fix it so the test program prints the right averages.',
      starter: `#include <stdio.h>
#include <stdarg.h>

double average_of(int count, ...)
{
    va_list ap;
    va_start(ap, count);
    double total = 0.0;
    for (int i = 0; i < count; i++)
        total += va_arg(ap, float);
    va_end(ap);
    return count > 0 ? total / count : 0.0;
}

int main(void)
{
    printf("%.2f\\n", average_of(2, 1.5f, 2.5f));
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdarg.h>

double average_of(int count, ...)
{
    va_list ap;
    va_start(ap, count);
    double total = 0.0;
    for (int i = 0; i < count; i++)
        total += va_arg(ap, double);
    va_end(ap);
    return count > 0 ? total / count : 0.0;
}

int main(void)
{
    printf("%.2f\\n", average_of(2, 1.5f, 2.5f));
    return 0;
}
`,
      harness: `#include <stdio.h>
double average_of(int count, ...);
int main(void)
{
    int n;
    float a, b, c, d;
    while (scanf("%d %f %f %f %f", &n, &a, &b, &c, &d) == 5)
        printf("average_of(%d, ...) = %.3f\\n", n, average_of(n, a, b, c, d));
    return 0;
}
`,
      tests: [
        { stdin: '2 1.5 2.5 0 0\n', fn: true, label: 'two floats' },
        { stdin: '4 1 2 3 4\n3 -1.25 0.75 3.5 0\n', fn: true, label: 'four and three values' },
        { stdin: '0 9 9 9 9\n', fn: true, label: 'count 0' },
      ],
      hints: ['Read the gcc warning: "float is promoted to double when passed through ...".', 'The caller passes `float` variables, but through `...` they arrive as `double`.'],
      explain: 'Because of the default argument promotions a `float` can never arrive as a `float`. gcc replaces `va_arg(ap, float)` with a deliberate trap, which is the crash you saw. Reading `double` matches what was passed.' },

    { t: 'exercise', id: 'variadic-ex-logger', kind: 'modify', level: 'medium', title: 'Number every log line',
      task: 'The program reads words and logs each one with `log_message`, which forwards its arguments to `vprintf`. Change `log_message` so that every line starts with a running number in brackets: `[1] `, `[2] `, … For the input `apple fig` the output becomes:\n\n```\n[1] word 1: apple (5 letters)\n[2] word 2: fig (3 letters)\n```',
      starter: `#include <stdio.h>
#include <stdarg.h>
#include <string.h>

void log_message(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    vprintf(fmt, ap);
    va_end(ap);
    putchar('\\n');
}

int main(void)
{
    char word[32];
    int i = 0;
    while (scanf("%31s", word) == 1) {
        i++;
        log_message("word %d: %s (%zu letters)", i, word, strlen(word));
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdarg.h>
#include <string.h>

void log_message(const char *fmt, ...)
{
    static int line = 0;
    va_list ap;
    va_start(ap, fmt);
    printf("[%d] ", ++line);
    vprintf(fmt, ap);
    va_end(ap);
    putchar('\\n');
}

int main(void)
{
    char word[32];
    int i = 0;
    while (scanf("%31s", word) == 1) {
        i++;
        log_message("word %d: %s (%zu letters)", i, word, strlen(word));
    }
    return 0;
}
`,
      tests: [
        { stdin: 'apple fig\n', label: 'two words' },
        { stdin: 'a\nbb\nccc\ndddd\n', label: 'four lines' },
        { stdin: 'supercalifragilistic\n', label: 'one long word' },
      ],
      requires: [{ pattern: 'vprintf|vfprintf', message: 'Keep forwarding the arguments with vprintf (or vfprintf).' }],
      hints: ['A `static int` inside the function keeps its value between calls ([[storage-duration]]).', 'Print the prefix with `printf` before calling `vprintf`.'],
      explain: 'The prefix is printed by an ordinary `printf`; the caller\'s format and arguments still go through `vprintf` untouched. A `static` local is counted across all calls.' },

    { t: 'exercise', id: 'variadic-ex-min-max', kind: 'write', level: 'medium', title: 'Minimum and maximum in one pass',
      task: 'Write `void min_max(int *min, int *max, int count, ...)` that reads `count` (at least 1) extra `int` arguments and stores the smallest in `*min` and the largest in `*max`. Note the order of the named parameters: `count` is the last one, so it is the one given to `va_start`.',
      starter: `#include <stdio.h>
#include <stdarg.h>

/* write min_max here */

int main(void)
{
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdarg.h>

void min_max(int *min, int *max, int count, ...)
{
    va_list ap;
    va_start(ap, count);
    int first = va_arg(ap, int);
    *min = *max = first;
    for (int i = 1; i < count; i++) {
        int v = va_arg(ap, int);
        if (v < *min)
            *min = v;
        if (v > *max)
            *max = v;
    }
    va_end(ap);
}

int main(void)
{
    int lo, hi;
    min_max(&lo, &hi, 4, 7, -2, 9, 3);
    printf("%d %d\\n", lo, hi);
    return 0;
}
`,
      harness: `#include <stdio.h>
void min_max(int *min, int *max, int count, ...);
int main(void)
{
    int n, v[5], lo, hi;
    while (scanf("%d %d %d %d %d %d", &n, &v[0], &v[1], &v[2], &v[3], &v[4]) == 6) {
        min_max(&lo, &hi, n, v[0], v[1], v[2], v[3], v[4]);
        printf("count %d: min %d, max %d\\n", n, lo, hi);
    }
    return 0;
}
`,
      tests: [
        { stdin: '4 7 -2 9 3 0\n', fn: true, label: 'four values' },
        { stdin: '1 5 100 -100 0 0\n', fn: true, label: 'count 1: the extra values are not read' },
        { stdin: '5 -3 -3 -3 -3 -3\n5 2147483647 -2147483648 0 1 -1\n', fn: true, label: 'equal values; INT_MIN and INT_MAX' },
      ],
      hints: ['Start both `*min` and `*max` from the first argument, not from 0.', 'The parameter just before `...` is `count`: `va_start(ap, count);`'],
      explain: 'Starting from the first argument avoids guessing a starting value. With count 1 only that one argument is read, so the larger values passed after it never count.' },

    { t: 'exercise', id: 'variadic-ex-printf-u-b', kind: 'write', level: 'hard', title: 'Your own printf with %u and %b',
      task: 'Write `int my_printf(const char *fmt, ...)` supporting `%d` (int), `%u` (unsigned int in decimal), `%b` (unsigned int in binary, without leading zeros), `%s` (string) and `%%`. Any other character after `%` is printed together with the `%`. It returns the number of characters written. Use only `putchar` for output. The test program calls `my_printf("%s: %d = %u = %b%%\\n", name, v, (unsigned)v, (unsigned)v)` and prints its return value.',
      starter: `#include <stdio.h>
#include <stdarg.h>

int my_printf(const char *fmt, ...)
{
    /* your code */
    (void)fmt;
    return 0;
}

int main(void)
{
    my_printf("%s %d %u %b%%\\n", "five", 5, 5u, 5u);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdarg.h>

static int put_unsigned(unsigned int u, unsigned int base)
{
    char digits[32];
    int len = 0, n = 0;
    do {
        digits[len++] = (char)('0' + u % base);
        u /= base;
    } while (u != 0);
    while (len > 0) {
        putchar(digits[--len]);
        n++;
    }
    return n;
}

static int put_int(int v)
{
    if (v < 0) {
        putchar('-');
        return 1 + put_unsigned(0u - (unsigned int)v, 10);
    }
    return put_unsigned((unsigned int)v, 10);
}

int my_printf(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    int n = 0;
    for (const char *p = fmt; *p != '\\0'; p++) {
        if (*p != '%') {
            putchar(*p);
            n++;
            continue;
        }
        p++;
        switch (*p) {
        case 'd': n += put_int(va_arg(ap, int)); break;
        case 'u': n += put_unsigned(va_arg(ap, unsigned int), 10); break;
        case 'b': n += put_unsigned(va_arg(ap, unsigned int), 2); break;
        case 's':
            for (const char *s = va_arg(ap, char *); *s != '\\0'; s++) {
                putchar(*s);
                n++;
            }
            break;
        case '%': putchar('%'); n++; break;
        case '\\0': p--; break;
        default: putchar('%'); putchar(*p); n += 2; break;
        }
    }
    va_end(ap);
    return n;
}

int main(void)
{
    my_printf("%s %d %u %b%%\\n", "five", 5, 5u, 5u);
    return 0;
}
`,
      harness: `#include <stdio.h>
int my_printf(const char *fmt, ...);
int main(void)
{
    char name[32];
    int v;
    while (scanf("%31s %d", name, &v) == 2) {
        int n = my_printf("%s: %d = %u = %b%%\\n", name, v, (unsigned)v, (unsigned)v);
        printf("(returned %d)\\n", n);
    }
    int n = my_printf("100%% %q done\\n");
    printf("(returned %d)\\n", n);
    return 0;
}
`,
      tests: [
        { stdin: 'five 5\nzero 0\n', fn: true, label: 'small values' },
        { stdin: 'minus -1\nmin -2147483648\n', fn: true, label: 'negative values: %u and %b show the unsigned bits' },
        { stdin: 'big 2147483647\nbyte 255\n', fn: true, label: 'INT_MAX and 255' },
      ],
      hints: ['One helper `put_unsigned(unsigned int u, unsigned int base)` prints in base 10 or 2: collect digits with `% base`, then print them in reverse.', 'For `%d`, print `-` and then `0u - (unsigned int)v`, which is correct even for INT_MIN.', 'Count every character you print; that count is the return value.'],
      explain: '`%u` and `%b` fetch an `unsigned int`; the test casts the value, so the types match. The same bits print as -1 with `%d` and 4294967295 with `%u`: the format decides how the argument is read.' },

    { t: 'quiz', id: 'variadic-quiz', title: 'Variadic functions: assessment', questions: [
      { q: 'What does this program print?', code: `${SUM}
int main(void)
{
    printf("%d\\n", sum(3, 1, 2, 3, 4));
    return 0;
}
`, output: true, options: ['6', '10', '3', '9'], answer: 0,
        why: 'The count is 3, so only 1, 2 and 3 are read. The fourth argument is passed but never fetched, which is allowed.' },
      { q: 'A function reads an argument with `va_arg(ap, float)`. What is wrong?',
        options: ['Nothing', 'A `float` argument is promoted to `double` before the call, so the type never matches: undefined behaviour', '`va_arg` only works with `int`', '`float` must be written `float *`'], answer: 1,
        why: 'Through `...` every `float` becomes a `double`. gcc warns and makes the line abort at run time. Read `double`.' },
      { q: 'How does `printf` know how many arguments it was given?',
        options: ['`va_start` counts them', 'The compiler passes a hidden count', 'It does not know: it trusts the format string to describe them', 'It reads until it finds a 0 argument'], answer: 2,
        why: 'Nothing in `<stdarg.h>` reports the number of arguments. Each conversion in the format string fetches one argument; a wrong format means wrong reads.' },
      { q: 'What does this program print?', code: `#include <stdio.h>
#include <stdarg.h>

int first_plus_last(int count, ...)
{
    va_list ap;
    va_start(ap, count);
    int first = va_arg(ap, int), last = first;
    for (int i = 1; i < count; i++)
        last = va_arg(ap, int);
    va_end(ap);
    return first + last;
}

int main(void)
{
    char c = 'B';
    printf("%d\\n", first_plus_last(3, c, 100, 1));
    return 0;
}
`, output: true, options: ['67', '101', 'B1', '166'], answer: 0,
        why: 'The `char` \'B\' is promoted to the `int` 66, which `va_arg(ap, int)` reads correctly. The last of the three arguments is 1, so 66 + 1 = 67.' },
      { q: 'In `void log_at(int level, const char *fmt, ...)`, what must the second argument of `va_start` be?',
        options: ['`level`', '`fmt`', 'the number of extra arguments', '`...`'], answer: 1,
        why: '`va_start` takes the **last** named parameter, the one immediately before `...`.' },
      { q: 'Why does `vprintf` exist when there is already `printf`?',
        options: ['It is faster', 'It prints to a file', 'It takes a `va_list`, so a variadic function can pass its own arguments on to it', 'It checks the types of the arguments'], answer: 2,
        why: 'A function cannot forward its `...` to another variadic function. It can start a `va_list` and hand that to a v-function.' },
      { q: 'What does this program print?', code: `#include <stdio.h>
#include <stdarg.h>

int twice_sum(int count, ...)
{
    va_list a, b;
    va_start(a, count);
    va_copy(b, a);
    int s = 0;
    for (int i = 0; i < count; i++)
        s += va_arg(a, int);
    for (int i = 0; i < count; i++)
        s += va_arg(b, int);
    va_end(b);
    va_end(a);
    return s;
}

int main(void)
{
    printf("%d\\n", twice_sum(3, 1, 2, 3));
    return 0;
}
`, output: true, options: ['12', '6', '9', '0'], answer: 0,
        why: '`va_copy` makes `b` start where `a` started, so the same three arguments are read twice: 6 + 6 = 12.' },
      { q: 'Why is a string sentinel written `(char *)NULL` rather than `NULL`?',
        options: ['`NULL` is not allowed in variadic calls', '`NULL` may be defined as the integer 0, which is not passed as a `char *`', 'It makes the call faster', 'Because `va_arg` cannot read pointers'], answer: 1,
        why: 'Through `...` nothing converts `0` to a pointer. The cast guarantees that a null `char *` is passed, matching `va_arg(ap, char *)`.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int main(void)
{
    int n = printf("%d%%\\n", 50);
    printf("%d\\n", n);
    return 0;
}
`, output: true, options: ['50%\n4', '50%\n3', '50%%\n5', '50\n3'], answer: 0,
        why: '`%%` prints one `%` and fetches no argument. The first line is `5`, `0`, `%` and a newline: 4 characters, which `printf` returns.' },
      { q: 'A caller writes `average(2, 3, 4)` for `double average(int count, ...)`, which reads `va_arg(args, double)`. What happens?',
        options: ['3 and 4 are converted to `double` automatically', 'The result is 3.5', 'Undefined behaviour: two `int`s are read as `double`s', 'A compile error'], answer: 2,
        why: 'The prototype says only `...` for them, so the `int`s stay `int`s. The compiler cannot see the mismatch; write `3.0, 4.0`.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'BookOpen', title: 'The printf and scanf families', text: '`printf`, `fprintf`, `snprintf`, `scanf` and `sscanf` are variadic; their v-versions exist so other functions can build on them.' },
      { icon: 'FileText', title: 'Logging', text: 'Almost every C program of any size has a `log_message(level, fmt, ...)` built on `vfprintf` or `vsnprintf`.' },
      { icon: 'TriangleAlert', title: 'Error reporting', text: 'Functions such as `die(fmt, ...)` print a formatted message and exit; compilers and command-line tools use them for diagnostics.' },
      { icon: 'Database', title: 'Building text safely', text: 'String builders call `vsnprintf` once to measure the needed size, allocate it, then call it again with a `va_copy`.' },
      { icon: 'Terminal', title: 'Command and query builders', text: 'Libraries build command lines, SQL statements or messages from a format and arguments, with the same format-string convention.' },
      { icon: 'Wrench', title: 'Test frameworks', text: 'Assertion helpers such as `check(cond, fmt, ...)` print a formatted explanation only when a check fails.' },
    ] },
  ],
};
