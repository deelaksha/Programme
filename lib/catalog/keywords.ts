import type { Catalog } from './types';

export const CATALOG: Catalog = {
  id: 'keywords',
  title: 'Keywords',
  icon: 'KeyRound',
  color: '#1c7ed6',
  blurb: 'All 44 reserved words of C17, each with a plain explanation and a runnable example.',
  families: [
    // ───── DATA TYPES ─────
    {
      title: 'Data types',
      blurb: 'Words that name a type: what kind of value a variable holds and how much memory it takes.',
      items: [
        {
          slug: 'char',
          name: 'char',
          summary: 'The smallest integer type, one byte, used to store a single character.',
          facts: [['Category', 'Data type'], ['Since', 'C89'], ['Size', '1 byte (always)'], ['printf', '`%c` or `%d`']],
          body: [
            { t: 'p', text: '`char` holds one byte. C stores characters as small numbers (their ASCII codes), so a `char` is really a tiny integer that `printf` can show as a letter with `%c` or as a number with `%d`.' },
            { t: 'code', code: 'char letter = \'A\';     /* single quotes for one character */\nchar text[] = "Hi";    /* an array of char is a string */' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Text', text: 'Every string in C is an array of `char` ending in `\\0`.' },
              { icon: 'MemoryStick', title: 'Raw bytes', text: 'File and network data is read byte by byte into `char` or `unsigned char` buffers.' },
            ] },
            { t: 'example', title: 'Letters are numbers', explain: 'Prints `A = 65`, then `B` (65 + 1 is the code for B), then `a` (lower-case letters are 32 codes higher).',
              code: `#include <stdio.h>

int main(void)
{
    char c = 'A';

    printf("%c = %d\\n", c, c);
    printf("%c\\n", c + 1);
    printf("%c\\n", c + 32);
    return 0;
}
`, tryThis: ['Change `\'A\'` to `\'z\'` and see its code.', 'Print `\'0\'` with `%d`. Is it 0?'] },
            { t: 'note', tone: 'warn', title: 'Single vs double quotes', text: '`\'A\'` is one `char`. `"A"` is a string of two bytes: `A` and `\\0`. Mixing them up is a classic beginner error.' },
            { t: 'example', edge: true, title: 'Is plain char signed?', explain: 'The same byte `200` prints as `-56` in a plain `char` but `200` in an `unsigned char`. Whether plain `char` is signed is implementation-defined: on gcc / x86-64 Linux it is signed (`CHAR_MIN` is `-128`), on ARM Linux it is unsigned.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    char c = (char)200;           /* the byte 0xC8 */
    unsigned char u = 200;

    printf("char:          %d\\n", c);
    printf("unsigned char: %d\\n", u);
    printf("CHAR_MIN = %d\\n", CHAR_MIN);
    return 0;
}
`, tryThis: ['Compile with `-funsigned-char` on your machine and compare.'] },
            { t: 'example', edge: true, title: 'How big is a character literal?', explain: 'A `char` variable is `1` byte, but the literal `\'a\'` is `4` bytes: in C a character literal has type `int`, not `char` (C++ changed this).',
              code: `#include <stdio.h>

int main(void)
{
    char c = 'a';

    printf("sizeof c    = %zu\\n", sizeof c);
    printf("sizeof \\'a\\' = %zu\\n", sizeof 'a');
    printf("sizeof(c+0) = %zu\\n", sizeof(c + 0));
    return 0;
}
`, tryThis: ['Print `sizeof(char)`. It is 1 by definition, on every machine.'] },
          ],
        },
        {
          slug: 'int',
          name: 'int',
          summary: 'The everyday whole-number type, sized to be fast on the machine.',
          facts: [['Category', 'Data type'], ['Since', 'C89'], ['Size', 'usually 4 bytes'], ['printf', '`%d`']],
          body: [
            { t: 'p', text: '`int` is the default choice for whole numbers: counts, indexes, scores, years. On today\'s computers it is 4 bytes and holds roughly -2.1 billion to +2.1 billion.' },
            { t: 'code', code: 'int count = 0;\nint year = 2024, month = 6;' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Counters and indexes', text: 'Loop counters and array positions are almost always `int`.' },
              { icon: 'Terminal', title: 'Exit status', text: '`main` returns an `int` to tell the system whether the program succeeded.' },
            ] },
            { t: 'example', title: 'Integer arithmetic', explain: 'Prints `17 / 5 = 3` and `17 % 5 = 2`: integer division drops the fraction, and `%` gives the remainder. The last line shows `INT_MAX` is `2147483647`.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int a = 17, b = 5;

    printf("%d / %d = %d\\n", a, b, a / b);
    printf("%d %% %d = %d\\n", a, b, a % b);
    printf("INT_MAX = %d\\n", INT_MAX);
    return 0;
}
`, tryThis: ['Change `b` to 0 and see what happens (do not do this in real code!).', 'Print `INT_MIN` too.'] },
            { t: 'note', tone: 'warn', title: 'Overflow', text: 'Going past `INT_MAX` is *undefined behaviour* for `int`. Use `long long` if numbers can grow that big.' },
            { t: 'example', edge: true, title: 'Dividing a negative number', explain: 'C division truncates toward zero, so `-7 / 2` is `-3` (not -4), and the remainder takes the sign of the left operand: `-7 % 2` is `-1`. Always `(a / b) * b + a % b == a`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = -7, b = 2;

    printf("%d / %d = %d\\n", a, b, a / b);
    printf("%d %% %d = %d\\n", a, b, a % b);
    printf("7 %% -2 = %d\\n", 7 % -b);
    return 0;
}
`, tryThis: ['Test `n % 2 == 1` as an "is odd" check with `n = -3`. Why does it fail?'] },
            { t: 'example', edge: true, title: 'The literal -2147483648 is not an int', explain: '`-2147483648` is the minus operator applied to `2147483648`, which is too big for `int`, so that literal is a `long` (`8` bytes here). `INT_MIN` is defined as `(-2147483647 - 1)` to stay an `int` (`4` bytes).',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("sizeof(-2147483648) = %zu\\n", sizeof(-2147483648));
    printf("sizeof(INT_MIN)     = %zu\\n", sizeof(INT_MIN));
    printf("sizeof(2147483647)  = %zu\\n", sizeof(2147483647));
    return 0;
}
`, tryThis: ['Try `sizeof(4294967295)` and `sizeof(0xFFFFFFFF)`. Hex literals may become `unsigned int` first.'] },
          ],
        },
        {
          slug: 'short',
          name: 'short',
          summary: 'A whole-number type that is at least 16 bits, often smaller than `int`.',
          facts: [['Category', 'Data type (modifier)'], ['Since', 'C89'], ['Size', 'usually 2 bytes'], ['printf', '`%hd`']],
          body: [
            { t: 'p', text: '`short` (full name `short int`) is a smaller integer, usually 2 bytes, range -32768 to 32767. Use it when you store huge numbers of small values and memory matters.' },
            { t: 'code', code: 'short temp = -40;\nshort int same_thing = 100;   /* "int" is optional */' },
            { t: 'uses', items: [
              { icon: 'Music', title: 'Audio samples', text: 'CD-quality sound stores each sample as a 16-bit `short`.' },
              { icon: 'Database', title: 'Compact tables', text: 'Large arrays of small values take half the memory of `int` arrays.' },
            ] },
            { t: 'example', title: 'Size and range of short', explain: 'Prints `2 bytes`, then `-32768 to 32767`: the range of a 16-bit signed integer.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short s = 1234;

    printf("%zu bytes\\n", sizeof s);
    printf("%d to %d\\n", SHRT_MIN, SHRT_MAX);
    printf("s = %hd\\n", s);
    return 0;
}
`, tryThis: ['Print `USHRT_MAX` (the `unsigned short` maximum).'] },
            { t: 'example', edge: true, title: 'short + short is not a short', explain: 'Before arithmetic, `short` values are *promoted* to `int`, so `a + b` is an `int` (`4` bytes) and `60000` fits. Only storing the result back into a `short` squeezes it.',
              code: `#include <stdio.h>

int main(void)
{
    short a = 30000, b = 30000;
    int sum = a + b;

    printf("sizeof a       = %zu\\n", sizeof a);
    printf("sizeof(a + b)  = %zu\\n", sizeof(a + b));
    printf("a + b          = %d\\n", sum);
    return 0;
}
`, tryThis: ['Store `a + b` in a `short` and print it.'] },
            { t: 'example', edge: true, title: 'One more than SHRT_MAX', explain: '`s++` computes `32768` as an `int` (no overflow), then converts it back to `short`. That conversion is implementation-defined; gcc / x86-64 Linux wraps it to `-32768`. Unlike `int` overflow, this is not undefined behaviour.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short s = SHRT_MAX;

    printf("before: %hd\\n", s);
    s++;
    printf("after:  %hd\\n", s);
    return 0;
}
`, tryThis: ['Do the same with `unsigned short` starting at `USHRT_MAX`.'] },
          ],
        },
        {
          slug: 'long',
          name: 'long',
          summary: 'A whole-number type at least 32 bits; `long long` is at least 64 bits.',
          facts: [['Category', 'Data type (modifier)'], ['Since', 'C89 (`long long` C99)'], ['Size', '8 bytes on 64-bit Linux'], ['printf', '`%ld`, `%lld`']],
          body: [
            { t: 'p', text: '`long` asks for a bigger integer. `long` is at least 32 bits and `long long` at least 64 bits. On 64-bit Linux both are 8 bytes; on Windows `long` is only 4, so use `long long` when you truly need 64 bits.' },
            { t: 'code', code: 'long distance = 384400L;           /* L suffix */\nlong long population = 8000000000LL; /* LL suffix */\nlong double precise = 3.14L;        /* also extends double */' },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Money in cents', text: 'Bank balances in cents can exceed 2 billion, so they need 64 bits.' },
              { icon: 'Clock', title: 'Timestamps', text: 'Milliseconds since 1970 is far beyond `int` range.' },
            ] },
            { t: 'example', title: 'Bigger than int', explain: 'Prints `8000000000`, a number too big for `int`, then the sizes on this machine: `long: 8, long long: 8`.',
              code: `#include <stdio.h>

int main(void)
{
    long long people = 8000000000LL;

    printf("%lld\\n", people);
    printf("long: %zu, long long: %zu\\n", sizeof(long), sizeof(long long));
    return 0;
}
`, tryThis: ['Print `LLONG_MAX` from `<limits.h>`.'] },
            { t: 'note', tone: 'warn', title: 'Match the format', text: 'Printing a `long long` with `%d` gives garbage. Use `%ld` for `long` and `%lld` for `long long`.' },
            { t: 'example', edge: true, title: 'A long long variable, an int multiplication', explain: 'The type of the variable you store into does not matter: `a * a` is computed in `int` and overflows (undefined behaviour), as `__builtin_mul_overflow` reports with `1`. Casting one operand first makes the multiply happen in `long long`: `10000000000`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 100000;
    int tmp;

    int overflows = __builtin_mul_overflow(a, a, &tmp);
    long long good = (long long)a * a;

    printf("a * a overflows int: %d\\n", overflows);
    printf("(long long)a * a  = %lld\\n", good);
    return 0;
}
`, tryThis: ['Write `long long ms = 30LL * 24 * 3600 * 1000;` and print it.'] },
            { t: 'example', edge: true, title: 'long double: 16 bytes, 10 used', explain: 'On gcc / x86-64 Linux `long double` takes `16` bytes but is the 80-bit x87 format: a `64`-bit mantissa (vs `53` for `double`), about `18` decimal digits. The rest is padding for alignment.',
              code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    printf("sizeof(long double) = %zu\\n", sizeof(long double));
    printf("mantissa bits: double %d, long double %d\\n",
           DBL_MANT_DIG, LDBL_MANT_DIG);
    printf("digits:        double %d, long double %d\\n",
           DBL_DIG, LDBL_DIG);
    return 0;
}
`, tryThis: ['Print `1.0L / 3` with `%.20Lf` and `1.0 / 3` with `%.20f`.'] },
          ],
        },
        {
          slug: 'float',
          name: 'float',
          summary: 'A single-precision decimal number with about 7 significant digits.',
          facts: [['Category', 'Data type'], ['Since', 'C89'], ['Size', '4 bytes'], ['printf', '`%f`']],
          body: [
            { t: 'p', text: '`float` stores numbers with a fractional part, like `3.5` or `-0.25`, in 4 bytes. It is precise to about 7 digits, which is fine for graphics and sensors but not for money.' },
            { t: 'code', code: 'float speed = 12.5f;   /* f suffix makes it a float literal */' },
            { t: 'uses', items: [
              { icon: 'Gamepad2', title: '3D graphics', text: 'Game engines and GPUs store positions and colours as `float`.' },
              { icon: 'Thermometer', title: 'Sensor readings', text: 'Small devices store temperatures and voltages as `float` to save memory.' },
            ] },
            { t: 'example', title: 'float is approximate', explain: 'Shows `0.1` as `0.1000000015`: a `float` cannot store 0.1 exactly, only the closest binary value.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 0.1f;

    printf("%.1f\\n", f);
    printf("%.10f\\n", f);
    printf("%zu bytes\\n", sizeof f);
    return 0;
}
`, tryThis: ['Change the type to `double` and compare the 10-digit output.'] },
            { t: 'note', tone: 'tip', title: 'Prefer double', text: 'Unless memory is tight, use `double`. It is just as fast on modern CPUs and twice as precise.' },
            { t: 'example', edge: true, title: 'Adding 1 changes nothing', explain: 'A `float` has 24 mantissa bits, so above `16777216` (2^24) it can only hold even numbers. `f + 1` rounds back to `16777216.0`, and `f == g` is `1`.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 16777216.0f;
    float g = f + 1.0f;

    printf("f = %.1f\\n", f);
    printf("g = %.1f\\n", g);
    printf("f == g: %d\\n", f == g);
    return 0;
}
`, tryThis: ['Use `double` instead. At which power of two does the same thing happen?'] },
            { t: 'example', edge: true, title: 'f == 0.1 is false', explain: '`0.1f` and `0.1` are different approximations. In `f == 0.1` the float is widened to `double`, keeping its float error, so it is not equal (`0`). Compare with `0.1f` and it is `1`.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 0.1f;

    printf("f == 0.1  : %d\\n", f == 0.1);
    printf("f == 0.1f : %d\\n", f == 0.1f);
    printf("as double : %.17f\\n", (double)f);
    return 0;
}
`, tryThis: ['Try `0.5f == 0.5`. Why is that one true?'] },
          ],
        },
        {
          slug: 'double',
          name: 'double',
          summary: 'A double-precision decimal number with about 15 significant digits.',
          facts: [['Category', 'Data type'], ['Since', 'C89'], ['Size', '8 bytes'], ['printf', '`%f` (scanf `%lf`)']],
          body: [
            { t: 'p', text: '`double` is C\'s default decimal type. A literal like `3.14` is already a `double`. It holds about 15 digits, enough for science, maths and most calculations.' },
            { t: 'code', code: 'double pi = 3.141592653589793;\ndouble avg = total / 3.0;' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Science', text: 'Physics and statistics code uses `double` for accuracy.' },
              { icon: 'Globe', title: 'Maps', text: 'GPS latitude and longitude need `double` precision.' },
            ] },
            { t: 'example', title: 'Circle area', explain: 'Computes the area of a circle with radius 2: prints `Area = 12.566371`.',
              code: `#include <stdio.h>

int main(void)
{
    double pi = 3.141592653589793;
    double r = 2.0;
    double area = pi * r * r;

    printf("Area = %f\\n", area);
    printf("%zu bytes\\n", sizeof area);
    return 0;
}
`, tryThis: ['Print with `%.2f` to show 2 decimals.'] },
            { t: 'note', tone: 'warn', title: 'scanf needs %lf', text: '`printf` uses `%f` for `double`, but `scanf` needs `%lf`. Using `%f` in `scanf` reads the value wrongly.' },
            { t: 'example', edge: true, title: 'Does 0.1 + 0.2 equal 0.3?', explain: 'No: prints `0`. Neither value is exact in binary, and the sum is `0.30000000000000004`. Compare floating results with a tolerance like `fabs(a - b) < 1e-9`.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double sum = 0.1 + 0.2;

    printf("sum == 0.3: %d\\n", sum == 0.3);
    printf("sum = %.17g\\n", sum);
    printf("close enough: %d\\n", fabs(sum - 0.3) < 1e-9);
    return 0;
}
`, tryThis: ['Try `0.5 + 0.25 == 0.75`. Exact powers of two add exactly.'] },
            { t: 'example', edge: true, title: 'Dividing a double by zero', explain: 'Unlike integers, double division by zero does not crash: it gives `inf` and `-inf`. `0.0 / 0.0` gives NaN ("not a number"), the only value not equal to itself, so `n == n` is `0`.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double zero = 0.0;
    double n = zero / zero;

    printf("1/0  = %f\\n", 1.0 / zero);
    printf("-1/0 = %f\\n", -1.0 / zero);
    printf("n == n: %d\\n", n == n);
    printf("isnan(n): %d\\n", isnan(n) != 0);
    return 0;
}
`, tryThis: ['Print `-0.0 == 0.0` and `1.0 / -0.0`.'] },
          ],
        },
        {
          slug: 'signed',
          name: 'signed',
          summary: 'Makes an integer type able to hold negative numbers (the default for `int`).',
          facts: [['Category', 'Type modifier'], ['Since', 'C89'], ['Typical use', '`signed char` for small negatives'], ['Opposite', '`unsigned`']],
          body: [
            { t: 'p', text: '`signed` says the type can be negative. `int`, `short` and `long` are already signed, so you rarely write it. It matters for `char`, which may be signed or unsigned depending on the compiler: `signed char` is always -128 to 127.' },
            { t: 'code', code: 'signed char delta = -5;\nsigned int x = -1;   /* same as int x = -1; */' },
            { t: 'example', title: 'signed char range', explain: 'Prints `-128 to 127`, the range of a one-byte signed number, then `delta = -5`.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    signed char delta = -5;

    printf("%d to %d\\n", SCHAR_MIN, SCHAR_MAX);
    printf("delta = %d\\n", delta);
    return 0;
}
`, tryThis: ['Change `delta` to `unsigned char` and see what -5 becomes.'] },
            { t: 'example', edge: true, title: 'Three kinds of char', explain: '`char`, `signed char` and `unsigned char` are three *distinct* types, even though plain `char` behaves like one of the other two. `_Generic` sees them as different and picks `char`.',
              code: `#include <stdio.h>

#define KIND(x) _Generic((x),           \\
    char: "char",                       \\
    signed char: "signed char",         \\
    unsigned char: "unsigned char")

int main(void)
{
    char c = 'a';
    signed char s = 'a';
    unsigned char u = 'a';

    printf("%s, %s, %s\\n", KIND(c), KIND(s), KIND(u));
    return 0;
}
`, tryThis: ['Make a similar macro for `int` and `signed int`. Are those distinct?'] },
            { t: 'example', edge: true, title: 'Shifting a negative number', explain: '`-7 / 2` is `-3` (rounds toward zero) but `-7 >> 1` is `-4` (rounds down). Right-shifting a negative value is implementation-defined; gcc / x86-64 Linux copies the sign bit in.',
              code: `#include <stdio.h>

int main(void)
{
    int n = -7;

    printf("-7 / 2  = %d\\n", n / 2);
    printf("-7 >> 1 = %d\\n", n >> 1);
    printf("-1 >> 5 = %d\\n", -1 >> 5);
    return 0;
}
`, tryThis: ['Cast to `unsigned` before shifting and compare.'] },
          ],
        },
        {
          slug: 'unsigned',
          name: 'unsigned',
          summary: 'Makes an integer type hold only zero and positives, doubling the top of its range.',
          facts: [['Category', 'Type modifier'], ['Since', 'C89'], ['Typical use', 'sizes, bit masks, bytes'], ['printf', '`%u`']],
          body: [
            { t: 'p', text: '`unsigned` removes negative numbers and uses that space for bigger positives. An `unsigned int` goes from 0 to 4294967295. Going below 0 *wraps around* to the maximum instead of being an error.' },
            { t: 'code', code: 'unsigned int count = 10u;    /* u suffix */\nunsigned char byte = 255;' },
            { t: 'uses', items: [
              { icon: 'Image', title: 'Pixel colours', text: 'Each red, green and blue value is an `unsigned char` from 0 to 255.' },
              { icon: 'Settings', title: 'Hardware flags', text: 'Bit masks and register values are unsigned so shifts behave predictably.' },
            ] },
            { t: 'example', title: 'Wrap-around', explain: 'Subtracting 1 from an `unsigned int` holding 0 wraps to `4294967295`. Adding 1 to an `unsigned char` holding 255 wraps to `0`.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int u = 0;
    unsigned char b = 255;

    u = u - 1;
    b = b + 1;
    printf("u = %u\\n", u);
    printf("b = %u\\n", b);
    return 0;
}
`, tryThis: ['Print `UINT_MAX` from `<limits.h>` and compare.'] },
            { t: 'note', tone: 'warn', title: 'Mixing signed and unsigned', text: 'In `-1 < 1u` the `-1` is converted to unsigned (a huge number), so the comparison is **false**. Avoid mixing the two in comparisons.' },
            { t: 'example', edge: true, title: '3 - 5 is greater than zero', explain: 'With `unsigned` operands the result is `unsigned` too: `3 - 5` wraps to `4294967294`, which *is* greater than 0, so the check says `yes`. Compare with `a > b` instead of `a - b > 0`.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int a = 3, b = 5;

    printf("a - b = %u\\n", a - b);
    printf("a - b > 0 ? %s\\n", a - b > 0 ? "yes" : "no");
    printf("a > b     ? %s\\n", a > b ? "yes" : "no");
    return 0;
}
`, tryThis: ['Change the type to `int`.'] },
            { t: 'example', edge: true, title: 'Flipping the bits of an unsigned char', explain: '`~x` promotes the `unsigned char` to `int` first, so flipping all 32 bits of `0` gives `-1`, not `255`. Cast back to `unsigned char` to keep only the low 8 bits.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned char x = 0;

    printf("~x                = %d\\n", ~x);
    printf("(unsigned char)~x = %d\\n", (unsigned char)~x);
    return 0;
}
`, tryThis: ['Try `x = 0xF0` and print both again.'] },
          ],
        },
        {
          slug: 'void',
          name: 'void',
          summary: 'Means "no value": a function that returns nothing, or takes no arguments.',
          facts: [['Category', 'Data type (empty)'], ['Since', 'C89'], ['Typical use', 'functions with no result'], ['Also', '`void *` generic pointer']],
          body: [
            { t: 'p', text: '`void` is the empty type. A function declared `void` does its job and returns nothing. Writing `(void)` in the parameter list says the function takes no arguments, which is why we write `int main(void)`.' },
            { t: 'code', code: 'void greet(void);     /* no arguments, no result */\nvoid *anything;       /* pointer to "some type" (later lesson) */' },
            { t: 'example', title: 'A function that returns nothing', explain: '`line` prints a row of dashes and returns nothing, so its return type is `void`. Output is a title framed by two lines.',
              code: `#include <stdio.h>

void line(void)
{
    printf("----------\\n");
}

int main(void)
{
    line();
    printf("  Report\\n");
    line();
    return 0;
}
`, tryThis: ['Try `int x = line();` and read the error.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Functions and `void *` pointers each get their own lesson later in the course.' },
            { t: 'example', edge: true, title: 'How big is nothing?', explain: 'Standard C says `sizeof(void)` is invalid, but gcc accepts it as an extension and returns `1` (so `void *` arithmetic moves 1 byte). Compile with `-pedantic` and gcc warns; other compilers may reject it.',
              code: `#include <stdio.h>

int main(void)
{
    printf("sizeof(void)   = %zu\\n", sizeof(void));
    printf("sizeof(void *) = %zu\\n", sizeof(void *));
    return 0;
}
`, tryThis: ['Add `-pedantic` to the gcc flags on your machine and read the warning.'] },
          ],
        },
        {
          slug: 'bool-keyword',
          name: '_Bool',
          summary: 'The built-in true/false type; `<stdbool.h>` gives it the friendly name `bool`.',
          facts: [['Category', 'Data type'], ['Since', 'C99'], ['Values', '0 or 1'], ['Header', '`<stdbool.h>` for `bool`']],
          body: [
            { t: 'p', text: '`_Bool` holds only 0 (false) or 1 (true). Any non-zero value stored in it becomes 1. Most code includes `<stdbool.h>` and writes `bool`, `true` and `false` instead.' },
            { t: 'code', code: '#include <stdbool.h>\n\n_Bool ready = 1;\nbool done = false;   /* same type, nicer names */' },
            { t: 'uses', items: [
              { icon: 'ToggleRight', title: 'On/off settings', text: 'Flags like `is_muted` or `dark_mode`.' },
              { icon: 'ShieldCheck', title: 'Check results', text: 'Store whether input was valid before acting on it.' },
            ] },
            { t: 'example', title: 'Anything non-zero is true', explain: 'Storing `5` in a `_Bool` gives `1`. Storing `0` gives `0`. The type takes `1` byte.',
              code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    _Bool a = 5;
    bool b = false;

    printf("a = %d\\n", a);
    printf("b = %d\\n", b);
    printf("%zu byte\\n", sizeof(_Bool));
    return 0;
}
`, tryThis: ['Store `-3` or `0.5` in `a`. What prints?'] },
            { t: 'note', tone: 'info', title: 'C23', text: 'From C23, `bool`, `true` and `false` are real keywords and no header is needed.' },
            { t: 'example', edge: true, title: '_Bool does not round', explain: 'Converting to `_Bool` asks only "is it zero?", so `2.5` and even `0.4` become `1`. Converting `0.4` to `int` truncates to `0`, a different rule.',
              code: `#include <stdio.h>

int main(void)
{
    _Bool a = 2.5;
    _Bool b = 0.4;
    int   i = 0.4;

    printf("_Bool(2.5) = %d\\n", a);
    printf("_Bool(0.4) = %d\\n", b);
    printf("int(0.4)   = %d\\n", i);
    return 0;
}
`, tryThis: ['Try `_Bool c = 256;`. A `unsigned char` would give 0 here.'] },
            { t: 'example', edge: true, title: 'Comparing with true', explain: '`true` is just `1`. An `int` flag holding `2` is truthy, so `if (flag)` passes, but `flag == true` compares `2 == 1` and gives `0`. Test flags with `if (flag)`, or store them in a real `bool`.',
              code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int flag = 2;          /* e.g. the result of a & 2 bit test */
    bool b = flag;

    printf("flag is truthy: %d\\n", flag ? 1 : 0);
    printf("flag == true:   %d\\n", flag == true);
    printf("b == true:      %d\\n", b == true);
    return 0;
}
`, tryThis: ['Print `true + true`. What type and value is it?'] },
          ],
        },
        {
          slug: 'complex',
          name: '_Complex',
          summary: 'Makes a floating type complex, with a real and an imaginary part.',
          facts: [['Category', 'Data type (modifier)'], ['Since', 'C99'], ['Header', '`<complex.h>`'], ['Friendly name', '`complex`']],
          body: [
            { t: 'p', text: '`_Complex` turns `float`, `double` or `long double` into a complex number like `3 + 4i`. Include `<complex.h>` to get the name `complex`, the constant `I`, and functions like `creal`, `cimag` and `cabs`.' },
            { t: 'code', code: '#include <complex.h>\n\ndouble _Complex z = 3.0 + 4.0 * I;\ndouble complex w = 1.0 - 2.0 * I;   /* same type */' },
            { t: 'uses', items: [
              { icon: 'Network', title: 'Signal processing', text: 'Radio, Wi-Fi and audio code uses complex numbers for Fourier transforms.' },
              { icon: 'Cpu', title: 'Electrical engineering', text: 'AC circuit maths models impedance as complex values.' },
            ] },
            { t: 'example', title: 'Complex arithmetic', explain: 'Multiplies `(3+4i)` by `(1-2i)` to get `11.0 + -2.0i`. The magnitude of `3+4i` is `5.0`.',
              code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double _Complex z = 3.0 + 4.0 * I;
    double _Complex w = 1.0 - 2.0 * I;
    double _Complex p = z * w;

    printf("%.1f + %.1fi\\n", creal(p), cimag(p));
    printf("|z| = %.1f\\n", cabs(z));
    return 0;
}
`, tryThis: ['Add `z + w` and print it.'] },
            { t: 'example', edge: true, title: 'The square root of -4', explain: 'Real `sqrt(-4.0)` has no answer and returns NaN (`isnan` gives `1`). The complex version `csqrt` returns `0.0 + 2.0i`, because the result can have an imaginary part.',
              code: `#include <stdio.h>
#include <math.h>
#include <complex.h>

int main(void)
{
    double x = -4.0;
    double _Complex r = csqrt(x);

    printf("isnan(sqrt(-4)) = %d\\n", isnan(sqrt(x)) != 0);
    printf("csqrt(-4) = %.1f + %.1fi\\n", creal(r), cimag(r));
    return 0;
}
`, tryThis: ['Compute `cpow(r, 2)` and check you get -4 back.'] },
          ],
        },
        {
          slug: 'imaginary',
          name: '_Imaginary',
          summary: 'An optional type for purely imaginary numbers; GCC does not implement it.',
          facts: [['Category', 'Data type (modifier)'], ['Since', 'C99 (optional from C11)'], ['GCC support', 'none'], ['Use instead', '`_Complex`']],
          body: [
            { t: 'p', text: '`_Imaginary` was meant for numbers with only an imaginary part, like `2i`. C11 made it optional, and GCC and Clang never implemented it. It is a reserved word you will almost never see in real code.' },
            { t: 'code', code: '/* What the standard describes (does NOT compile with gcc): */\ndouble _Imaginary y;' },
            { t: 'note', tone: 'warn', title: 'Not supported by gcc', text: 'Writing `_Imaginary` with gcc gives an error, because gcc never implemented it. Use a `_Complex` value with a zero real part instead, as in the example below.' },
            { t: 'example', title: 'A pure imaginary number with _Complex', explain: 'Stores `2i` in a `_Complex` with real part `0.0`. Squaring it gives `-4.0 + 0.0i`, since i squared is -1.',
              code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double _Complex y = 2.0 * I;
    double _Complex sq = y * y;

    printf("y  = %.1f + %.1fi\\n", creal(y), cimag(y));
    printf("y2 = %.1f + %.1fi\\n", creal(sq), cimag(sq));
    return 0;
}
`, tryThis: ['Try declaring `double _Imaginary t;` and read the compiler error.'] },
            { t: 'example', edge: true, title: 'Is there an imaginary unit at all?', explain: 'Because gcc has no `_Imaginary` type, `<complex.h>` does not define `_Imaginary_I`, and `I` is the complex `_Complex_I`. It still behaves: `I * I` is `-1.0 + 0.0i`, and comparing it with `-1` gives `1`.',
              code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double _Complex sq = I * I;

#ifdef _Imaginary_I
    printf("_Imaginary_I: defined\\n");
#else
    printf("_Imaginary_I: not defined\\n");
#endif
    printf("I * I = %.1f + %.1fi\\n", creal(sq), cimag(sq));
    printf("I * I == -1: %d\\n", sq == -1);
    return 0;
}
`, tryThis: ['Print `sizeof(I)`. It is a `float _Complex`, two floats.'] },
          ],
        },
      ],
    },
    // ───── TYPE QUALIFIERS ─────
    {
      title: 'Type qualifiers',
      blurb: 'Words added to a type to promise or warn something about how a value is used.',
      items: [
        {
          slug: 'const',
          name: 'const',
          summary: 'Makes a variable read-only after it is initialised.',
          facts: [['Category', 'Type qualifier'], ['Since', 'C89'], ['Typical use', 'fixed values, read-only inputs'], ['Checked by', 'the compiler']],
          body: [
            { t: 'p', text: '`const` tells the compiler a value must not change. Assigning to it later is a compile error, which catches mistakes early and documents your intent.' },
            { t: 'code', code: 'const double TAX_RATE = 0.2;\nconst int DAYS_IN_WEEK = 7;' },
            { t: 'uses', items: [
              { icon: 'Lock', title: 'Configuration constants', text: 'Rates, limits and conversion factors that must never change.' },
              { icon: 'ShieldCheck', title: 'Safe function inputs', text: '`const char *` promises a function will not modify the text you pass in.' },
            ] },
            { t: 'example', title: 'A read-only rate', explain: 'Uses a `const` tax rate to compute `Tax on 50.00 = 10.00`.',
              code: `#include <stdio.h>

int main(void)
{
    const double TAX_RATE = 0.20;
    double price = 50.0;

    printf("Tax on %.2f = %.2f\\n", price, price * TAX_RATE);
    return 0;
}
`, tryThis: ['Add `TAX_RATE = 0.25;` and read the compiler error.'] },
            { t: 'note', tone: 'warn', title: 'Must initialise', text: 'Give a `const` its value in the declaration. You cannot assign it afterwards.' },
            { t: 'example', edge: true, title: 'Which part is const?', explain: '`const int *p` is a pointer *to* const: it can point elsewhere but cannot change the value. `int *const q` is a const pointer: stuck on `a` but may change it. Read right to left. Prints `p -> 20` and `a = 99`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 10, b = 20;
    const int *p = &a;    /* *p = 5;  would not compile */
    int *const q = &a;    /* q = &b;  would not compile */

    p = &b;               /* fine: p itself is not const */
    *q = 99;              /* fine: *q is not const */

    printf("p -> %d\\n", *p);
    printf("a = %d\\n", a);
    return 0;
}
`, tryThis: ['Declare `const int *const r = &a;` and try to change either part.'] },
            { t: 'example', edge: true, title: 'String literals are not const', explain: 'In C a string literal has type `char[N]`, which decays to `char *`, not `const char *` (C++ differs). The compiler lets you write `char *s = "hi";`, but modifying it is undefined behaviour, so always use `const char *`.',
              code: `#include <stdio.h>

#define TYPE(x) _Generic((x),          \\
    char *: "char *",                  \\
    const char *: "const char *",      \\
    default: "other")

int main(void)
{
    printf("\\"hi\\" is %s\\n", TYPE("hi"));
    printf("sizeof \\"hi\\" = %zu\\n", sizeof "hi");
    return 0;
}
`, tryThis: ['Add `-Wwrite-strings` on your machine to make gcc treat them as const.'] },
          ],
        },
        {
          slug: 'volatile',
          name: 'volatile',
          summary: 'Tells the compiler a value may change behind its back, so it must always re-read it.',
          facts: [['Category', 'Type qualifier'], ['Since', 'C89'], ['Typical use', 'hardware registers, signal flags'], ['Not for', 'thread syncing']],
          body: [
            { t: 'p', text: 'Normally the compiler may keep a variable in a CPU register and skip reading memory again. `volatile` forbids that: every read and write really happens, because something outside the program (hardware, a signal handler) may change the value.' },
            { t: 'code', code: 'volatile int flag = 0;\nvolatile unsigned int *const STATUS = (unsigned int *)0x40021000; /* hardware */' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Embedded hardware', text: 'Microcontroller registers that change when a button is pressed or data arrives.' },
              { icon: 'TriangleAlert', title: 'Signal handlers', text: 'A flag set by a Ctrl+C handler and checked by the main loop.' },
            ] },
            { t: 'example', title: 'Every access really happens', explain: 'Works like a normal variable here, printing `ticks = 5`. The difference is invisible in output: the compiler is simply not allowed to optimise the reads and writes away.',
              code: `#include <stdio.h>

int main(void)
{
    volatile int ticks = 0;

    for (int i = 0; i < 5; i++)
        ticks++;

    printf("ticks = %d\\n", ticks);
    return 0;
}
`, tryThis: ['Compile with `-O2 -S` on your machine with and without `volatile` and compare the assembly.'] },
            { t: 'note', tone: 'warn', title: 'Not a thread lock', text: '`volatile` does not make code thread-safe. Use `_Atomic` for values shared between threads.' },
            { t: 'example', edge: true, title: 'Surviving a longjmp', explain: 'After `longjmp` returns to `setjmp`, ordinary locals changed since then have indeterminate values. `volatile` guarantees `tries` keeps its count: prints `back again` twice, then `done after 3 tries`. Remove `volatile` and gcc warns it *might be clobbered*.',
              code: `#include <stdio.h>
#include <setjmp.h>

static jmp_buf env;

int main(void)
{
    volatile int tries = 0;

    if (setjmp(env) != 0)
        printf("back again, tries = %d\\n", tries);
    tries++;
    if (tries < 3)
        longjmp(env, 1);
    printf("done after %d tries\\n", tries);
    return 0;
}
`, tryThis: ['Compile with `-O2` on your machine with and without `volatile`.'] },
            { t: 'example', edge: true, title: 'A flag changed behind main\'s back', explain: '`raise` runs the signal handler, which sets `got` while `main` is not looking. The only type the standard guarantees a handler may safely write is `volatile sig_atomic_t`. Prints `before: 0`, `after: 1`.',
              code: `#include <stdio.h>
#include <signal.h>

static volatile sig_atomic_t got = 0;

static void on_signal(int sig)
{
    (void)sig;
    got = 1;
}

int main(void)
{
    signal(SIGINT, on_signal);
    printf("before: %d\\n", (int)got);
    raise(SIGINT);
    printf("after:  %d\\n", (int)got);
    return 0;
}
`, tryThis: ['Raise `SIGTERM` instead, with no handler installed for it.'] },
          ],
        },
        {
          slug: 'restrict',
          name: 'restrict',
          summary: 'A pointer promise: no other pointer touches this memory, so the compiler can optimise.',
          facts: [['Category', 'Type qualifier (pointers only)'], ['Since', 'C99'], ['Typical use', 'fast array functions'], ['Seen in', '`memcpy`, `printf`']],
          body: [
            { t: 'p', text: '`restrict` goes on a pointer and promises that, while it is in use, the memory it points to is reached only through it. The compiler can then generate faster code. If you break the promise, the result is undefined.' },
            { t: 'code', code: 'void add(int n, int *restrict out,\n         const int *restrict a, const int *restrict b);' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Number crunching', text: 'Maths libraries mark array arguments `restrict` so loops can be vectorised.' },
              { icon: 'MemoryStick', title: 'Memory copy', text: '`memcpy` uses `restrict` because source and destination must not overlap.' },
            ] },
            { t: 'example', title: 'Adding two arrays', explain: 'Adds two arrays element by element into a third, separate array. Prints `11 22 33 44`.',
              code: `#include <stdio.h>

void add(int n, int *restrict out,
         const int *restrict a, const int *restrict b)
{
    for (int i = 0; i < n; i++)
        out[i] = a[i] + b[i];
}

int main(void)
{
    int a[4] = {1, 2, 3, 4};
    int b[4] = {10, 20, 30, 40};
    int sum[4];

    add(4, sum, a, b);
    printf("%d %d %d %d\\n", sum[0], sum[1], sum[2], sum[3]);
    return 0;
}
`, tryThis: ['Remove every `restrict`. The output is the same: it only affects optimisation.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Pointers and functions get their own lessons later; this is just a preview.' },
            { t: 'example', edge: true, title: 'Overlapping copies', explain: '`memcpy` takes `restrict` pointers, so calling it on overlapping memory breaks the promise and is undefined. `memmove` has no `restrict` and handles overlap: shifting `abcdef` right by one gives `aabcde`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[] = "abcdef";

    memmove(buf + 1, buf, 5);   /* source and destination overlap */
    printf("%s\\n", buf);
    return 0;
}
`, tryThis: ['Shift left instead: `memmove(buf, buf + 1, 5);`.'] },
          ],
        },
        {
          slug: 'atomic',
          name: '_Atomic',
          summary: 'Makes a variable safe to read and change from several threads at once.',
          facts: [['Category', 'Type qualifier'], ['Since', 'C11'], ['Header', '`<stdatomic.h>`'], ['Typical use', 'shared counters']],
          body: [
            { t: 'p', text: 'With threads, two CPUs can update the same variable at the same moment and lose one update. An `_Atomic` variable makes each operation, like `++`, happen as one indivisible step.' },
            { t: 'code', code: '#include <stdatomic.h>\n\n_Atomic int hits = 0;\natomic_int same = 0;          /* friendly typedef */\natomic_fetch_add(&hits, 1);' },
            { t: 'uses', items: [
              { icon: 'Server', title: 'Web server stats', text: 'Many worker threads count requests in one shared atomic counter.' },
              { icon: 'ToggleRight', title: 'Stop flags', text: 'One thread sets an atomic flag to tell others to finish.' },
            ] },
            { t: 'example', title: 'Atomic operations', explain: 'No threads here, just the operations: `++` makes it 1, `atomic_fetch_add` adds 5 and returns the old value `1`, so the final value is `6`.',
              code: `#include <stdio.h>
#include <stdatomic.h>

int main(void)
{
    _Atomic int counter = 0;

    counter++;
    int old = atomic_fetch_add(&counter, 5);

    printf("old = %d\\n", old);
    printf("now = %d\\n", atomic_load(&counter));
    return 0;
}
`, tryThis: ['Use `atomic_fetch_sub` to subtract 2.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Threads are an advanced topic covered much later. `_Atomic` only matters once you have them.' },
            { t: 'example', edge: true, title: 'compare-exchange overwrites your variable', explain: 'The first call expects `5` but finds `10`, so it fails (`ok = 0`) and *writes the real value into `expected`*. The second call now expects `10`, succeeds and stores `20`. Loops built on this rely on that update.',
              code: `#include <stdio.h>
#include <stdatomic.h>

int main(void)
{
    atomic_int v = 10;
    int expected = 5;

    _Bool ok = atomic_compare_exchange_strong(&v, &expected, 20);
    printf("ok=%d expected=%d v=%d\\n", ok, expected, atomic_load(&v));

    ok = atomic_compare_exchange_strong(&v, &expected, 20);
    printf("ok=%d expected=%d v=%d\\n", ok, expected, atomic_load(&v));
    return 0;
}
`, tryThis: ['Use `atomic_exchange(&v, 7)` and print what it returns.'] },
          ],
        },
      ],
    },
    // ───── STORAGE CLASSES ─────
    {
      title: 'Storage classes',
      blurb: 'Words that control where a variable lives, how long it lasts, and who can see it.',
      items: [
        {
          slug: 'auto',
          name: 'auto',
          summary: 'Marks a local variable with automatic lifetime, which is already the default.',
          facts: [['Category', 'Storage class'], ['Since', 'C89'], ['Typical use', 'none (it is the default)'], ['C23', 'means type inference']],
          body: [
            { t: 'p', text: 'Every variable declared inside a function is *automatic*: created when the block starts and destroyed when it ends. `auto` just says this out loud, so nobody writes it in practice.' },
            { t: 'code', code: 'auto int x = 5;   /* exactly the same as: int x = 5; */' },
            { t: 'example', title: 'auto changes nothing', explain: 'Both variables behave the same: prints `a = 1, b = 2`.',
              code: `#include <stdio.h>

int main(void)
{
    auto int a = 1;
    int b = 2;

    printf("a = %d, b = %d\\n", a, b);
    return 0;
}
`, tryThis: ['Try `auto` outside `main` on a global variable and read the error.'] },
            { t: 'note', tone: 'warn', title: 'Different in C23 and C++', text: 'In C23 and C++, `auto x = 5;` means "work out the type for me". Do not rely on the old meaning in new code.' },
            { t: 'example', edge: true, title: 'Half an initialiser', explain: 'An `auto` array with no initialiser holds garbage, but give it even one value and every remaining element is set to `0`: prints `7 0 0 0 0`. That is why `int a[100] = {0};` zeroes a whole array.',
              code: `#include <stdio.h>

int main(void)
{
    auto int a[5] = {7};

    for (int i = 0; i < 5; i++)
        printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Use a designated initialiser: `{[3] = 9}`.'] },
          ],
        },
        {
          slug: 'static',
          name: 'static',
          summary: 'Keeps a local variable alive between calls, or hides a global inside its file.',
          facts: [['Category', 'Storage class'], ['Since', 'C89'], ['Typical use', 'counters that keep their value'], ['Default value', '0']],
          body: [
            { t: 'p', text: 'Inside a function, `static` makes a variable live for the whole program: it is set once and remembers its value between calls. Outside functions, `static` makes a name private to its `.c` file.' },
            { t: 'code', code: 'void f(void) { static int calls = 0; calls++; }\nstatic int helper_count;   /* visible only in this file */' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Call counters', text: 'Count how often a function runs, or give out unique IDs.' },
              { icon: 'Lock', title: 'Private helpers', text: 'Hide internal functions and globals from the rest of a large program.' },
            ] },
            { t: 'example', title: 'A counter that remembers', explain: '`count` is initialised once and keeps its value, so the three calls print `1`, `2`, `3`.',
              code: `#include <stdio.h>

void visit(void)
{
    static int count = 0;
    count++;
    printf("visit %d\\n", count);
}

int main(void)
{
    visit();
    visit();
    visit();
    return 0;
}
`, tryThis: ['Remove `static`. Now every call prints `visit 1`.'] },
            { t: 'example', edge: true, title: 'Two calls, one buffer', explain: '`label` returns a pointer to its `static` buffer, so both pointers point to the same memory and the second call overwrites the first: prints `item-2 item-2`. Old library functions like `asctime` and `strtok` share this trap.',
              code: `#include <stdio.h>

const char *label(int n)
{
    static char buf[32];
    snprintf(buf, sizeof buf, "item-%d", n);
    return buf;
}

int main(void)
{
    const char *a = label(1);
    const char *b = label(2);

    printf("%s %s\\n", a, b);
    return 0;
}
`, tryThis: ['Print `a` right after the first call, before calling `label(2)`.'] },
            { t: 'example', edge: true, title: 'Zero without asking', explain: 'Variables with static storage are zero-initialised when you give no initialiser: arrays fill with `0`, doubles are `0.000000` and pointers are null. Local (`auto`) variables get no such guarantee.',
              code: `#include <stdio.h>

static int counts[3];
static double total;
static char *name;

int main(void)
{
    static int calls;

    printf("%d %d %d\\n", counts[0], counts[1], counts[2]);
    printf("total = %f\\n", total);
    printf("name is NULL: %d\\n", name == NULL);
    printf("calls = %d\\n", calls);
    return 0;
}
`, tryThis: ['Remove `static` from `calls`. gcc now warns it is used uninitialised.'] },
          ],
        },
        {
          slug: 'extern',
          name: 'extern',
          summary: 'Declares a variable or function that is defined somewhere else.',
          facts: [['Category', 'Storage class'], ['Since', 'C89'], ['Typical use', 'sharing globals across files'], ['Allocates memory', 'no']],
          body: [
            { t: 'p', text: '`extern` says "this exists, but its definition is elsewhere", usually in another `.c` file. It lets several files share one global variable. The declaration creates no storage; exactly one file must define it.' },
            { t: 'code', code: '/* config.h */  extern int verbose;   /* declaration */\n/* config.c */  int verbose = 1;      /* definition  */' },
            { t: 'uses', items: [
              { icon: 'Settings', title: 'Shared settings', text: 'A global setting defined in one file and read by many.' },
              { icon: 'FileText', title: 'Header files', text: 'Headers declare library variables like `extern FILE *stdout;`.' },
            ] },
            { t: 'example', title: 'Declare first, define later', explain: '`main` uses `limit` before its definition at the bottom of the file. The `extern` declaration makes that legal. Prints `limit = 42`.',
              code: `#include <stdio.h>

extern int limit;

int main(void)
{
    printf("limit = %d\\n", limit);
    return 0;
}

int limit = 42;
`, tryThis: ['Delete the last line. The linker reports `undefined reference to limit`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Programs split across several files get their own lesson later.' },
            { t: 'example', edge: true, title: 'The same global, declared four times', explain: 'At file scope, `int count;` without an initialiser is a *tentative definition*. Repeating it is legal, and they all merge with the one real definition `int count = 3;`. Prints `count = 3`.',
              code: `#include <stdio.h>

int count;
int count;
extern int count;
int count = 3;

int main(void)
{
    printf("count = %d\\n", count);
    return 0;
}
`, tryThis: ['Add a second `int count = 4;`. Now it is a real redefinition error.'] },
            { t: 'example', edge: true, title: 'Reaching a hidden global', explain: 'The local `total` hides the global one. Inside the inner block, `extern int total;` refers to the file-scope variable again: prints `global: 100` then `local: 5`.',
              code: `#include <stdio.h>

int total = 100;

int main(void)
{
    int total = 5;

    {
        extern int total;
        printf("global: %d\\n", total);
    }
    printf("local:  %d\\n", total);
    return 0;
}
`, tryThis: ['Rename the global and see the link error.'] },
          ],
        },
        {
          slug: 'register',
          name: 'register',
          summary: 'An old hint to keep a variable in a CPU register; modern compilers ignore it.',
          facts: [['Category', 'Storage class'], ['Since', 'C89'], ['Typical use', 'none today'], ['Restriction', 'cannot take its address']],
          body: [
            { t: 'p', text: '`register` once asked the compiler to keep a busy variable in a fast CPU register. Today\'s optimisers do this better on their own, so the hint is ignored. The one effect left: you cannot take its address with `&`.' },
            { t: 'code', code: 'register int i;' },
            { t: 'example', title: 'A register loop counter', explain: 'Adds 1 to 100 with a `register` counter. Prints `sum = 5050`, same as without the keyword.',
              code: `#include <stdio.h>

int main(void)
{
    register int i;
    int sum = 0;

    for (i = 1; i <= 100; i++)
        sum += i;

    printf("sum = %d\\n", sum);
    return 0;
}
`, tryThis: ['Add `printf("%p\\n", (void *)&i);` and read the error.'] },
            { t: 'note', tone: 'tip', title: 'Skip it', text: 'There is no reason to use `register` in new code. You will only meet it in old programs.' },
            { t: 'example', edge: true, title: 'The only storage class a parameter may have', explain: 'You cannot write `static` or `extern` on a parameter, but `register` is allowed. `sizeof` still works on a `register` variable; only `&` is forbidden. Prints `twice(21) = 42` and `4`.',
              code: `#include <stdio.h>

int twice(register int x)
{
    return x * 2;
}

int main(void)
{
    register int r = 21;

    printf("twice(21) = %d\\n", twice(r));
    printf("sizeof r  = %zu\\n", sizeof r);
    return 0;
}
`, tryThis: ['Try `static int x` as the parameter and read the error.'] },
          ],
        },
        {
          slug: 'thread-local',
          name: '_Thread_local',
          summary: 'Gives each thread its own separate copy of a variable.',
          facts: [['Category', 'Storage class'], ['Since', 'C11'], ['Friendly name', '`thread_local` (`<threads.h>`)'], ['Lifetime', 'the whole thread']],
          body: [
            { t: 'p', text: 'A `_Thread_local` variable lives as long as its thread, and every thread gets its own copy. One thread changing it does not affect the others. With a single thread it behaves like a `static` variable.' },
            { t: 'code', code: '_Thread_local int calls = 0;            /* file scope */\nstatic _Thread_local int depth = 0;    /* inside a function */' },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Error codes', text: '`errno` is thread-local, so one thread\'s error never overwrites another\'s.' },
              { icon: 'Server', title: 'Per-thread caches', text: 'Each worker keeps its own scratch buffer without locking.' },
            ] },
            { t: 'example', title: 'A per-thread counter', explain: 'With only the main thread, it acts like a static counter: prints `call 1`, `call 2`, `call 3`.',
              code: `#include <stdio.h>

_Thread_local int calls = 0;

void work(void)
{
    calls++;
    printf("call %d\\n", calls);
}

int main(void)
{
    work();
    work();
    work();
    return 0;
}
`, tryThis: ['Use it inside a function: it must then also be `static`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Threads are an advanced topic covered much later in the course.' },
            { t: 'example', edge: true, title: 'Two threads, two copies', explain: 'Each thread increments `counter` three times, and each sees only its own copy, so both report `3`. The main thread\'s copy was never touched and is still `0`.',
              code: `#include <stdio.h>
#include <threads.h>

_Thread_local int counter = 0;

int worker(void *name)
{
    for (int i = 0; i < 3; i++)
        counter++;
    printf("%s: %d\\n", (const char *)name, counter);
    return 0;
}

int main(void)
{
    thrd_t t;

    thrd_create(&t, worker, "thread A");
    thrd_join(t, NULL);
    thrd_create(&t, worker, "thread B");
    thrd_join(t, NULL);
    printf("main: %d\\n", counter);
    return 0;
}
`, tryThis: ['Remove `_Thread_local`. Now B prints 6 and main prints 6.'] },
          ],
        },
        {
          slug: 'typedef',
          name: 'typedef',
          summary: 'Creates a new name (alias) for an existing type.',
          facts: [['Category', 'Storage class (by grammar)'], ['Since', 'C89'], ['Typical use', 'short names for structs'], ['Creates new type', 'no, just a name']],
          body: [
            { t: 'p', text: '`typedef` gives a type another name. It does not create a new type, it just makes code shorter and clearer. Grammatically it sits with the storage classes, though it stores nothing.' },
            { t: 'code', code: 'typedef unsigned char byte;\ntypedef struct { int x, y; } Point;' },
            { t: 'uses', items: [
              { icon: 'Tags', title: 'Readable names', text: '`size_t`, `int32_t` and `FILE` are all typedefs from the standard library.' },
              { icon: 'Boxes', title: 'Struct shorthand', text: 'Write `Point p;` instead of `struct Point p;`.' },
            ] },
            { t: 'example', title: 'Naming a type', explain: '`byte` is just another name for `unsigned char`, so it is `1` byte and `200` fits.',
              code: `#include <stdio.h>

typedef unsigned char byte;
typedef double meters;

int main(void)
{
    byte level = 200;
    meters height = 1.75;

    printf("level = %d (%zu byte)\\n", level, sizeof(byte));
    printf("height = %.2f m\\n", height);
    return 0;
}
`, tryThis: ['Add `typedef int score;` and declare a `score` variable.'] },
            { t: 'example', edge: true, title: 'A typedef for an array', explain: '`Vec3` names the type "array of 3 int", so `sizeof(Vec3)` is `12` and `v` is a real array. Passed to a function it still decays to a pointer like any array.',
              code: `#include <stdio.h>

typedef int Vec3[3];

int sum(const int *p)
{
    return p[0] + p[1] + p[2];
}

int main(void)
{
    Vec3 v = {1, 2, 3};

    printf("sizeof(Vec3) = %zu\\n", sizeof(Vec3));
    printf("sum = %d\\n", sum(v));
    return 0;
}
`, tryThis: ['Declare `Vec3 grid[2];`. How big is it?'] },
            { t: 'example', edge: true, title: 'const and a pointer typedef', explain: 'With `typedef char *str;`, `const str s` means `char *const s` (a const *pointer*), not `const char *`. So changing `s[0]` is allowed and `cat` becomes `bat`; only `s = other;` is rejected.',
              code: `#include <stdio.h>

typedef char *str;

int main(void)
{
    char buf[] = "cat";
    const str s = buf;     /* char *const s */

    s[0] = 'b';            /* allowed! */
    printf("%s\\n", buf);
    return 0;
}
`, tryThis: ['Add `s = buf;` and read the error.'] },
          ],
        },
      ],
    },
    // ───── CONTROL FLOW ─────
    {
      title: 'Control flow',
      blurb: 'Words that decide which statements run, how often, and when to stop.',
      items: [
        {
          slug: 'if',
          name: 'if',
          summary: 'Runs a statement only when a condition is true (non-zero).',
          facts: [['Category', 'Selection'], ['Since', 'C89'], ['Typical use', 'decisions'], ['True means', 'any non-zero value']],
          body: [
            { t: 'p', text: '`if` checks a condition in parentheses. If it is non-zero (true), the following statement or `{ }` block runs; otherwise it is skipped.' },
            { t: 'code', code: 'if (condition) {\n    /* runs only when condition is true */\n}' },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'Input checks', text: 'Reject an age below 0 or a missing file name.' },
              { icon: 'Thermometer', title: 'Thresholds', text: 'Turn on a fan when the temperature goes above a limit.' },
            ] },
            { t: 'example', title: 'Checking a value', explain: 'Only the first condition is true, so only `It is hot` prints.',
              code: `#include <stdio.h>

int main(void)
{
    int temp = 31;

    if (temp > 30)
        printf("It is hot\\n");
    if (temp < 0)
        printf("It is freezing\\n");
    return 0;
}
`, tryThis: ['Change `temp` to -5.'] },
            { t: 'note', tone: 'warn', title: '= is not ==', text: '`if (x = 5)` assigns 5 and is always true. To compare, write `if (x == 5)`.' },
            { t: 'example', edge: true, title: 'Is an empty string true?', explain: '`if` tests for non-zero. `-1` is true. A pointer to `""` is true because the pointer is not null, even though the string is empty; its first character `\'\\0\'` is false, and so is `0.0`.',
              code: `#include <stdio.h>

int main(void)
{
    const char *empty = "";
    double zero = 0.0;

    if (-1)     printf("-1 is true\\n");
    if (empty)  printf("empty pointer is true\\n");
    if (*empty) printf("first char is true\\n");
    if (zero)   printf("0.0 is true\\n");
    return 0;
}
`, tryThis: ['Set `zero` to `-0.0`. Is it true?'] },
            { t: 'example', edge: true, title: 'Does the right side even run?', explain: '`&&` stops at the first false operand and `||` at the first true one, so `check B` and `check D` never run. This is why `if (n != 0 && total / n > 5)` is safe.',
              code: `#include <stdio.h>

int check(const char *name, int value)
{
    printf("check %s\\n", name);
    return value;
}

int main(void)
{
    if (check("A", 0) && check("B", 1))
        printf("first if taken\\n");
    if (check("C", 1) || check("D", 1))
        printf("second if taken\\n");
    return 0;
}
`, tryThis: ['Replace `&&` with `&`. Now both sides run.'] },
          ],
        },
        {
          slug: 'else',
          name: 'else',
          summary: 'Gives an `if` an alternative to run when its condition is false.',
          facts: [['Category', 'Selection'], ['Since', 'C89'], ['Typical use', 'either/or choices'], ['Pairs with', 'nearest `if`']],
          body: [
            { t: 'p', text: '`else` follows an `if` and runs when the condition is false. Chain `else if` to test several conditions in order; the first true one wins.' },
            { t: 'code', code: 'if (score >= 50) {\n    /* pass */\n} else if (score >= 40) {\n    /* resit */\n} else {\n    /* fail */\n}' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Grading', text: 'Turn a score into a grade with an `else if` chain.' },
              { icon: 'Banknote', title: 'Pricing tiers', text: 'Pick a discount based on how much was spent.' },
            ] },
            { t: 'example', title: 'Grade from score', explain: '72 is not >= 80 but is >= 60, so it prints `Grade: B`.',
              code: `#include <stdio.h>

int main(void)
{
    int score = 72;

    if (score >= 80)
        printf("Grade: A\\n");
    else if (score >= 60)
        printf("Grade: B\\n");
    else
        printf("Grade: C\\n");
    return 0;
}
`, tryThis: ['Try 85 and 30.'] },
            { t: 'note', tone: 'tip', title: 'Use braces', text: 'An `else` attaches to the nearest unmatched `if`. Braces `{ }` make nested cases clear.' },
            { t: 'example', edge: true, title: 'The dangling else', explain: 'An `else` belongs to the *nearest* unmatched `if`. In the comment version the `else` looks like it belongs to `if (a)`, but it pairs with `if (b)` (gcc warns *suggest explicit braces*). Since `a` is 0, nothing prints except `end`; the braces in the code show how the compiler really reads it.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 0, b = 1;

    /* if (a)
           if (b) printf("both\\n");
       else
           printf("not a\\n");      <- this else belongs to if (b) */

    if (a) {
        if (b)
            printf("both\\n");
        else
            printf("not a\\n");
    }
    printf("end\\n");
    return 0;
}
`, tryThis: ['Move the closing brace so that `else` really belongs to `if (a)`.'] },
            { t: 'example', edge: true, title: 'Order matters in else-if', explain: 'The tests run top to bottom and the first true one wins. `95 >= 60` is true, so it prints `Grade: B` and never reaches the `>= 80` test. Put the strictest test first.',
              code: `#include <stdio.h>

int main(void)
{
    int score = 95;

    if (score >= 60)
        printf("Grade: B\\n");
    else if (score >= 80)
        printf("Grade: A\\n");
    else
        printf("Grade: C\\n");
    return 0;
}
`, tryThis: ['Reorder the tests so 95 gets an A.'] },
          ],
        },
        {
          slug: 'switch',
          name: 'switch',
          summary: 'Jumps to one of several `case` labels based on an integer value.',
          facts: [['Category', 'Selection'], ['Since', 'C89'], ['Typical use', 'menus, commands'], ['Works on', 'integers and chars']],
          body: [
            { t: 'p', text: '`switch` evaluates an integer expression once and jumps to the `case` with the matching value, or to `default` if none match. It is a tidy replacement for a long `else if` chain on one variable.' },
            { t: 'code', code: 'switch (choice) {\ncase 1:  /* ... */ break;\ncase 2:  /* ... */ break;\ndefault: /* ... */ break;\n}' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Menus', text: 'Run the action matching a menu number the user typed.' },
              { icon: 'TrafficCone', title: 'State machines', text: 'A traffic light switches on its current state to pick the next one.' },
            ] },
            { t: 'example', title: 'Day name', explain: '`day` is 3, so execution jumps to `case 3`, prints `Wednesday`, and `break` leaves the switch.',
              code: `#include <stdio.h>

int main(void)
{
    int day = 3;

    switch (day) {
    case 1: printf("Monday\\n"); break;
    case 2: printf("Tuesday\\n"); break;
    case 3: printf("Wednesday\\n"); break;
    default: printf("Another day\\n"); break;
    }
    return 0;
}
`, tryThis: ['Set `day` to 9.', 'Remove the `break` after Wednesday and see what happens.'] },
            { t: 'note', tone: 'info', title: 'More later', text: '`switch` gets its own lesson later in the course.' },
            { t: 'example', edge: true, title: 'Fall-through on purpose', explain: 'There are no `break`s, so starting at `case 2` runs every case below it: prints `2 1 liftoff`. The `/* fall through */` comments tell gcc (`-Wimplicit-fallthrough`) the missing `break` is intended.',
              code: `#include <stdio.h>

int main(void)
{
    int start = 2;

    switch (start) {
    case 3: printf("3 ");
        /* fall through */
    case 2: printf("2 ");
        /* fall through */
    case 1: printf("1 ");
        /* fall through */
    default: printf("liftoff\\n");
    }
    return 0;
}
`, tryThis: ['Set `start` to 3, then to 7.'] },
            { t: 'example', edge: true, title: 'case labels inside a loop', explain: 'This is *Duff\'s device*: the `switch` jumps into the middle of a `do-while`. `5 % 4` is 1, so the first pass prints one star from `case 1`, then the loop runs one more full pass of four: `*****`.',
              code: `#include <stdio.h>

int main(void)
{
    int count = 5;
    int passes = (count + 3) / 4;

    switch (count % 4) {
    case 0: do { putchar('*');
        /* fall through */
    case 3:      putchar('*');
        /* fall through */
    case 2:      putchar('*');
        /* fall through */
    case 1:      putchar('*');
            } while (--passes > 0);
    }
    putchar('\\n');
    return 0;
}
`, tryThis: ['Try `count` values 4, 7 and 8 and count the stars.'] },
          ],
        },
        {
          slug: 'case',
          name: 'case',
          summary: 'Labels one branch inside a `switch` with a constant value.',
          facts: [['Category', 'Label (switch)'], ['Since', 'C89'], ['Value must be', 'an integer constant'], ['Ends with', 'a colon']],
          body: [
            { t: 'p', text: 'Each `case` marks a place in a `switch` to jump to when the value matches. The value must be a constant known at compile time, like `3` or `\'q\'`. Several cases can share one block of code.' },
            { t: 'code', code: 'case \'y\':\ncase \'Y\':\n    /* both letters land here */\n    break;' },
            { t: 'example', title: 'Grouping cases', explain: 'Vowels share one block. `\'e\'` matches `case \'e\'`, so it prints `e is a vowel`.',
              code: `#include <stdio.h>

int main(void)
{
    char c = 'e';

    switch (c) {
    case 'a':
    case 'e':
    case 'i':
    case 'o':
    case 'u':
        printf("%c is a vowel\\n", c);
        break;
    default:
        printf("%c is a consonant\\n", c);
        break;
    }
    return 0;
}
`, tryThis: ['Change `c` to `\'k\'`.'] },
            { t: 'note', tone: 'warn', title: 'Forgetting break', text: 'Without `break`, execution *falls through* into the next case\'s code. Sometimes useful, usually a bug.' },
            { t: 'example', edge: true, title: 'case 65 or case \'A\'?', explain: 'A character literal is just an `int` constant, so `case 65:` matches `\'A\'`: prints `matched 65`. Writing both `case 65:` and `case \'A\':` in one switch is a *duplicate case value* error.',
              code: `#include <stdio.h>

int main(void)
{
    char c = 'A';

    switch (c) {
    case 65:  printf("matched 65\\n"); break;
    case 'B': printf("matched B\\n"); break;
    default:  printf("no match\\n"); break;
    }
    return 0;
}
`, tryThis: ['Add `case \'A\':` and read the compiler error.'] },
            { t: 'example', edge: true, title: 'A case label made of sizeof', explain: 'A case label can be any *integer constant expression*: literals, `sizeof`, arithmetic, enum constants. Here `n` is 4, which equals `sizeof(int)`, so it prints `int`. A `const int` variable is *not* allowed.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 4;

    switch (n) {
    case sizeof(char):      printf("char\\n"); break;
    case sizeof(short):     printf("short\\n"); break;
    case sizeof(int):       printf("int\\n"); break;
    case sizeof(long long): printf("long long\\n"); break;
    default:                printf("?\\n"); break;
    }
    return 0;
}
`, tryThis: ['Add `case sizeof(long):`. On this machine it clashes with `long long`.'] },
          ],
        },
        {
          slug: 'default',
          name: 'default',
          summary: 'The `switch` branch taken when no `case` matches.',
          facts: [['Category', 'Label (switch)'], ['Since', 'C89'], ['Required', 'no, but recommended'], ['Position', 'anywhere, usually last']],
          body: [
            { t: 'p', text: '`default:` catches every value that has no matching `case`. It is optional, but adding one is a good habit for handling unexpected input.' },
            { t: 'code', code: 'switch (cmd) {\ncase \'q\': /* quit */ break;\ndefault:  /* unknown command */ break;\n}' },
            { t: 'example', title: 'Unknown command', explain: '`\'x\'` matches no case, so it prints `Unknown command: x`.',
              code: `#include <stdio.h>

int main(void)
{
    char cmd = 'x';

    switch (cmd) {
    case 'n': printf("New file\\n"); break;
    case 'q': printf("Quit\\n"); break;
    default: printf("Unknown command: %c\\n", cmd); break;
    }
    return 0;
}
`, tryThis: ['Change `cmd` to `\'q\'`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: '`switch`, `case` and `default` are covered together in a later lesson.' },
            { t: 'example', edge: true, title: 'default written first', explain: 'Position does not matter: `default` runs only when no `case` matches. Here `case 2` matches even though `default` is first, so it prints `two`.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 2;

    switch (n) {
    default: printf("something else\\n"); break;
    case 1:  printf("one\\n"); break;
    case 2:  printf("two\\n"); break;
    }
    return 0;
}
`, tryThis: ['Set `n` to 9.'] },
            { t: 'example', edge: true, title: 'default can fall through too', explain: '`default` is a label like any other. With no `break`, `n = 9` jumps to `default`, prints `unknown`, then falls into `case 3` and also prints `three`.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 9;

    switch (n) {
    case 1: printf("one\\n"); break;
    default: printf("unknown\\n");
        /* fall through */
    case 3: printf("three\\n"); break;
    }
    return 0;
}
`, tryThis: ['Set `n` to 3. Is `unknown` printed?'] },
          ],
        },
        {
          slug: 'for',
          name: 'for',
          summary: 'A loop with start, condition and step written on one line.',
          facts: [['Category', 'Loop'], ['Since', 'C89'], ['Typical use', 'counting a known number of times'], ['Form', '`for (init; cond; step)`']],
          body: [
            { t: 'p', text: '`for` repeats a block. Its header has three parts: what to do once at the start, the condition checked before each pass, and what to do after each pass.' },
            { t: 'code', code: 'for (int i = 0; i < 10; i++) {\n    /* runs 10 times, i = 0..9 */\n}' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Walking arrays', text: 'Visit every element of an array by index.' },
              { icon: 'FileImage', title: 'Image processing', text: 'Two nested `for` loops visit every pixel row by row.' },
            ] },
            { t: 'example', title: 'Times table', explain: 'Counts `i` from 1 to 5 and prints `7 x i`, ending with `7 x 5 = 35`.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 1; i <= 5; i++)
        printf("7 x %d = %d\\n", i, 7 * i);
    return 0;
}
`, tryThis: ['Count down from 5 to 1 with `i--`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Loops get their own lesson later in the course.' },
            { t: 'example', edge: true, title: 'Counting down with unsigned', explain: '`i <= 3` looks like it is always true while counting down, yet the loop stops after `0`: `i--` wraps to `4294967295`, which is greater than 3. The classic `i >= 0` with an unsigned `i` never stops (gcc warns).',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int i;

    for (i = 3; i <= 3; i--)
        printf("%u ", i);
    printf("\\nafter: %u\\n", i);
    return 0;
}
`, tryThis: ['Rewrite it as `for (unsigned i = 4; i-- > 0; )`.'] },
            { t: 'example', edge: true, title: 'A float counter that misses its target', explain: '`x` never equals exactly `1.0f`: after ten steps of `0.1f` it is about `1.0000001`, so the `!=` test never fails. Only the `steps < 20` guard stops it, at `steps = 20` with `x = 2.0000002`. Count with an `int` and compute the float from it.',
              code: `#include <stdio.h>

int main(void)
{
    int steps = 0;
    float x;

    for (x = 0.0f; x != 1.0f && steps < 20; x += 0.1f)
        steps++;

    printf("steps = %d\\n", steps);
    printf("x = %.7f\\n", x);
    return 0;
}
`, tryThis: ['Change the test to `x < 1.0f`. How many steps now?'] },
          ],
        },
        {
          slug: 'while',
          name: 'while',
          summary: 'Repeats a block as long as its condition stays true.',
          facts: [['Category', 'Loop'], ['Since', 'C89'], ['Typical use', 'repeat until something happens'], ['Checks', 'before each pass']],
          body: [
            { t: 'p', text: '`while` checks its condition first; if true, it runs the body and checks again. If the condition starts false, the body never runs.' },
            { t: 'code', code: 'while (condition) {\n    /* body */\n}' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Reading input', text: 'Keep reading lines while there is more data.' },
              { icon: 'Gamepad2', title: 'Game loop', text: 'Keep drawing frames while the game is running.' },
            ] },
            { t: 'example', title: 'Halving', explain: 'Halves `n` while it is above 1: prints `100 50 25 12 6 3 1`.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 100;

    while (n > 1) {
        printf("%d ", n);
        n = n / 2;
    }
    printf("%d\\n", n);
    return 0;
}
`, tryThis: ['Start `n` at 1. Does the loop body run?'] },
            { t: 'note', tone: 'warn', title: 'Infinite loops', text: 'If nothing in the body changes the condition, the loop never ends.' },
            { t: 'example', edge: true, title: 'What is i after the loop?', explain: 'The test `i++ < 3` runs one more time than the body: when it finally fails (3 < 3), the `++` still happens. The body runs 3 times but `i` ends at `4`.',
              code: `#include <stdio.h>

int main(void)
{
    int i = 0, runs = 0;

    while (i++ < 3)
        runs++;

    printf("runs = %d\\n", runs);
    printf("i    = %d\\n", i);
    return 0;
}
`, tryThis: ['Use `++i < 3` instead.'] },
            { t: 'example', edge: true, title: 'Halving a double until it is zero', explain: 'Halving 1.0 does not stop at the smallest normal double (about 2^-1022): tiny *subnormal* numbers continue down to 2^-1074, and the next halving rounds to `0`. That takes `1075` iterations.',
              code: `#include <stdio.h>

int main(void)
{
    double x = 1.0;
    int count = 0;

    while (x) {
        x /= 2;
        count++;
    }
    printf("count = %d\\n", count);
    return 0;
}
`, tryThis: ['Use `float` instead. The answer is 150.'] },
          ],
        },
        {
          slug: 'do',
          name: 'do',
          summary: 'Starts a `do ... while` loop, which always runs its body at least once.',
          facts: [['Category', 'Loop'], ['Since', 'C89'], ['Typical use', 'menus, retry prompts'], ['Checks', 'after each pass']],
          body: [
            { t: 'p', text: '`do` runs the body first and checks the `while` condition afterwards. So the body runs at least once, even if the condition is false from the start.' },
            { t: 'code', code: 'do {\n    /* body */\n} while (condition);   /* note the semicolon */' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Ask again', text: 'Show a prompt, then repeat it while the answer is invalid.' },
              { icon: 'Workflow', title: 'Retry', text: 'Try an operation, then retry while it keeps failing.' },
            ] },
            { t: 'example', title: 'Runs at least once', explain: 'The condition `n < 3` is false from the start, yet the body still runs once and prints `n = 10`.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 10;

    do {
        printf("n = %d\\n", n);
        n++;
    } while (n < 3);
    return 0;
}
`, tryThis: ['Start `n` at 0 to get three passes.'] },
            { t: 'note', tone: 'warn', title: 'The semicolon', text: 'A `do ... while` must end with `;` after the condition.' },
            { t: 'example', edge: true, title: 'Where does continue go in a do-while?', explain: '`continue` jumps to the *condition*, not back to the top of the body. The condition is `0` (false), so the loop ends after one pass: prints `n = 1`, and `never` is skipped.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 0;

    do {
        n++;
        if (n < 100)
            continue;      /* goes to while (0) */
        printf("never\\n");
    } while (0);

    printf("n = %d\\n", n);
    return 0;
}
`, tryThis: ['Change `while (0)` to `while (n < 5)`.'] },
            { t: 'example', edge: true, title: 'Why macros use do { } while (0)', explain: 'The macro body runs exactly once and needs a `;` after it, so `SWAP(a, b);` works like a normal statement, even before an `else`. With plain `{ }` the extra `;` would end the `if` and the `else` would not compile.',
              code: `#include <stdio.h>

#define SWAP(x, y) do { int t = (x); (x) = (y); (y) = t; } while (0)

int main(void)
{
    int a = 9, b = 4;

    if (a > b)
        SWAP(a, b);
    else
        printf("already sorted\\n");

    printf("a = %d, b = %d\\n", a, b);
    return 0;
}
`, tryThis: ['Change the macro to `{ ... }` without `do`/`while (0)` and read the error.'] },
          ],
        },
        {
          slug: 'break',
          name: 'break',
          summary: 'Leaves the nearest loop or `switch` immediately.',
          facts: [['Category', 'Jump'], ['Since', 'C89'], ['Typical use', 'stop early, end a case'], ['Exits', 'one level only']],
          body: [
            { t: 'p', text: '`break` jumps out of the innermost `for`, `while`, `do` or `switch`. Execution continues right after it.' },
            { t: 'code', code: 'for (...) {\n    if (found) break;\n}' },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Searching', text: 'Stop scanning once the item you want is found.' },
              { icon: 'ToggleRight', title: 'switch cases', text: 'End each `case` so it does not fall into the next one.' },
            ] },
            { t: 'example', title: 'Stop at the first match', explain: 'Searches for the first number divisible by 7 from 20 upward. Prints `checking 20` and `checking 21`, then `found 21` and stops.',
              code: `#include <stdio.h>

int main(void)
{
    int n;

    for (n = 20; n < 100; n++) {
        printf("checking %d\\n", n);
        if (n % 7 == 0)
            break;
    }
    printf("found %d\\n", n);
    return 0;
}
`, tryThis: ['Look for a multiple of 13 instead.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Loops and `switch` each get their own lesson later.' },
            { t: 'example', edge: true, title: 'break leaves only one loop', explain: '`break` exits the *innermost* loop only. Each row stops at `j == 2`, but the outer loop keeps going: prints `0 1` three times.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 5; j++) {
            if (j == 2)
                break;
            printf("%d ", j);
        }
        printf("(row %d done)\\n", i);
    }
    return 0;
}
`, tryThis: ['Use a flag variable to leave both loops.'] },
            { t: 'example', edge: true, title: 'break inside a switch inside a loop', explain: 'The `break` after `case \'q\'` only leaves the `switch`, not the `while`, so the loop keeps reading and every command is printed. Use a flag, `return` or `goto` to actually stop.',
              code: `#include <stdio.h>

int main(void)
{
    const char *cmds = "aqb";
    int i = 0;

    while (cmds[i] != '\\0') {
        switch (cmds[i]) {
        case 'q': printf("quit?\\n"); break;
        default:  printf("cmd %c\\n", cmds[i]); break;
        }
        i++;
    }
    printf("loop ended at i = %d\\n", i);
    return 0;
}
`, tryThis: ['Add an `int done` flag so `q` really stops the loop.'] },
          ],
        },
        {
          slug: 'continue',
          name: 'continue',
          summary: 'Skips the rest of the current loop pass and starts the next one.',
          facts: [['Category', 'Jump'], ['Since', 'C89'], ['Typical use', 'skip unwanted items'], ['Works in', 'loops only']],
          body: [
            { t: 'p', text: '`continue` stops the current pass of a loop and goes straight to the next one. In a `for` loop, the step part (like `i++`) still runs.' },
            { t: 'code', code: 'for (...) {\n    if (skip_this) continue;\n    /* normal work */\n}' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Skipping comments', text: 'Ignore lines that start with `#` while reading a config file.' },
              { icon: 'ShieldCheck', title: 'Filtering bad data', text: 'Skip invalid readings and process the rest.' },
            ] },
            { t: 'example', title: 'Odd numbers only', explain: 'Even numbers hit `continue` and are skipped, so it prints `1 3 5 7 9`.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 1; i <= 10; i++) {
        if (i % 2 == 0)
            continue;
        printf("%d ", i);
    }
    printf("\\n");
    return 0;
}
`, tryThis: ['Skip multiples of 3 instead.'] },
            { t: 'note', tone: 'warn', title: 'In while loops', text: 'In a `while` loop, make sure the counter is updated *before* `continue`, or the loop may never end.' },
            { t: 'example', edge: true, title: 'continue inside a switch', explain: 'Unlike `break`, `continue` ignores the `switch` and applies to the enclosing loop. Pass 1 hits `continue` and skips its `end of pass` line; pass 2 hits `break`, which only leaves the switch.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 0; i < 4; i++) {
        switch (i) {
        case 1: continue;   /* next loop pass */
        case 2: break;      /* leave the switch only */
        }
        printf("end of pass %d\\n", i);
    }
    return 0;
}
`, tryThis: ['Swap `continue` and `break`.'] },
            { t: 'example', edge: true, title: 'A while loop that is safe to continue', explain: 'Because `i` is updated in the condition `i++ < 5`, `continue` cannot skip the update and loop forever. Prints `1 2 4 5`: only `3` is skipped.',
              code: `#include <stdio.h>

int main(void)
{
    int i = 0;

    while (i++ < 5) {
        if (i == 3)
            continue;
        printf("%d ", i);
    }
    printf("\\n");
    return 0;
}
`, tryThis: ['Move `i++` to the end of the body and set the condition to `i < 5`. What happens?'] },
          ],
        },
        {
          slug: 'goto',
          name: 'goto',
          summary: 'Jumps directly to a labelled statement in the same function.',
          facts: [['Category', 'Jump'], ['Since', 'C89'], ['Typical use', 'cleanup on error'], ['Reputation', 'use sparingly']],
          body: [
            { t: 'p', text: '`goto label;` jumps to the line marked `label:` in the same function. Overuse makes code hard to follow, but one accepted use remains: jumping to a single cleanup section when an error happens.' },
            { t: 'code', code: '    if (error) goto cleanup;\n    /* ... */\ncleanup:\n    /* free resources */' },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Error cleanup', text: 'The Linux kernel uses `goto` to undo setup steps in reverse when one fails.' },
              { icon: 'Workflow', title: 'Leaving nested loops', text: '`break` exits one loop; `goto` can leave several at once.' },
            ] },
            { t: 'example', title: 'Leaving nested loops', explain: 'Searches a grid for a pair whose product is 12. The first match is `3 x 4`, then `goto` leaves both loops at once.',
              code: `#include <stdio.h>

int main(void)
{
    int a, b;

    for (a = 1; a <= 5; a++)
        for (b = 1; b <= 5; b++)
            if (a * b == 12)
                goto found;

    printf("no pair\\n");
    return 0;

found:
    printf("%d x %d = 12\\n", a, b);
    return 0;
}
`, tryThis: ['Search for 7 instead (no pair exists in the grid).'] },
            { t: 'note', tone: 'tip', title: 'Prefer structured code', text: 'Reach for `if`, loops, `break` and functions first. Use `goto` only when it clearly makes the code simpler.' },
            { t: 'example', edge: true, title: 'Cleanup in reverse order', explain: 'The common real-world `goto`: when step C fails, jump to labels that undo only what succeeded, in reverse order. Prints `open A`, `open B`, `C failed`, `close B`, `close A`, and the exit status is `1`.',
              code: `#include <stdio.h>

int main(void)
{
    int ok_c = 0;           /* pretend step C fails */

    printf("open A\\n");
    printf("open B\\n");
    if (!ok_c) {
        printf("C failed\\n");
        goto close_b;
    }
    printf("all done\\n");

close_b:
    printf("close B\\n");
    printf("close A\\n");
    return ok_c ? 0 : 1;
}
`, tryThis: ['Set `ok_c` to 1.'] },
            { t: 'example', edge: true, title: 'A label and a variable with the same name', explain: 'Labels live in their own namespace, so the label `done` does not clash with the variable `done`. The backward `goto again` acts like a loop: prints `done = 3`.',
              code: `#include <stdio.h>

int main(void)
{
    int done = 0;

again:
    done++;
    if (done < 3)
        goto again;
    goto done;

done:
    printf("done = %d\\n", done);
    return 0;
}
`, tryThis: ['Try `goto` to a label in another function. Labels have function scope.'] },
          ],
        },
        {
          slug: 'return',
          name: 'return',
          summary: 'Ends a function and optionally hands a value back to the caller.',
          facts: [['Category', 'Jump'], ['Since', 'C89'], ['Typical use', 'give back a result'], ['In main', 'exit status']],
          body: [
            { t: 'p', text: '`return` finishes the current function immediately. In a non-`void` function, it also sends a value back. `return 0;` from `main` tells the operating system the program succeeded.' },
            { t: 'code', code: 'int square(int x)\n{\n    return x * x;\n}' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Exit codes', text: 'Scripts check a program\'s return value to see if it failed.' },
              { icon: 'ShieldCheck', title: 'Early exit', text: 'Return right away when input is invalid.' },
            ] },
            { t: 'example', title: 'Returning a value', explain: '`bigger` returns the larger argument. Prints `bigger(3, 8) = 8`.',
              code: `#include <stdio.h>

int bigger(int a, int b)
{
    if (a > b)
        return a;
    return b;
}

int main(void)
{
    printf("bigger(3, 8) = %d\\n", bigger(3, 8));
    return 0;
}
`, tryThis: ['Make `main` return 1 and check the exit status.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Functions get their own lesson later in the course.' },
            { t: 'example', edge: true, title: 'main returns 300', explain: 'The value `main` returns becomes the exit status, but the operating system keeps only the low 8 bits. `300` is reported as `44` (300 - 256).',
              code: `#include <stdio.h>

int main(void)
{
    int status = 300;

    printf("returning %d\\n", status);
    return status;
}
`, tryThis: ['Return `-1`. What status does the shell see?'] },
            { t: 'example', edge: true, title: 'Returning the wrong type', explain: '`return` converts the value to the function\'s return type, silently: `7.9` becomes `7` (truncated, not rounded) and `-1` in an `unsigned` function becomes `4294967295`.',
              code: `#include <stdio.h>

int almost_eight(void)
{
    return 7.9;
}

unsigned int minus_one(void)
{
    return -1;
}

int main(void)
{
    printf("%d\\n", almost_eight());
    printf("%u\\n", minus_one());
    return 0;
}
`, tryThis: ['Compile with `-Wconversion` on your machine.'] },
          ],
        },
      ],
    },
    // ───── USER-DEFINED TYPES ─────
    {
      title: 'User-defined types',
      blurb: 'Words for building your own types out of the basic ones.',
      items: [
        {
          slug: 'struct',
          name: 'struct',
          summary: 'Groups several named values of different types into one record.',
          facts: [['Category', 'User-defined type'], ['Since', 'C89'], ['Typical use', 'records: a student, a point'], ['Access', '`.` and `->`']],
          body: [
            { t: 'p', text: 'A `struct` bundles related variables, called *members*, into one type. Each member has its own name and type, and you reach it with a dot: `p.x`.' },
            { t: 'code', code: 'struct Point {\n    int x;\n    int y;\n};\n\nstruct Point p = {3, 4};' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Records', text: 'A student with a name, ID and grade kept together.' },
              { icon: 'Network', title: 'File and packet formats', text: 'Network headers and file headers are described as structs.' },
            ] },
            { t: 'example', title: 'A point in 2D', explain: 'Creates a point, moves it right by 2, and prints `(5, 4)`.',
              code: `#include <stdio.h>

struct Point {
    int x;
    int y;
};

int main(void)
{
    struct Point p = {3, 4};

    p.x += 2;
    printf("(%d, %d)\\n", p.x, p.y);
    return 0;
}
`, tryThis: ['Add a `z` member and print it.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Structs get their own lesson later in the course.' },
            { t: 'example', edge: true, title: 'Bigger than the sum of its parts', explain: '`char + int + char` is 6 bytes of data, yet `sizeof` is `12`: the compiler pads after `a` so `b` starts at offset `4`, and pads the end. Grouping the small members together shrinks it to `8`.',
              code: `#include <stdio.h>
#include <stddef.h>

struct Loose { char a; int b; char c; };
struct Tight { int b; char a; char c; };

int main(void)
{
    printf("Loose: %zu bytes, b at %zu\\n",
           sizeof(struct Loose), offsetof(struct Loose, b));
    printf("Tight: %zu bytes\\n", sizeof(struct Tight));
    return 0;
}
`, tryThis: ['Add a `double` member and see where it lands.'] },
            { t: 'example', edge: true, title: 'Copying an array with =', explain: 'Arrays cannot be assigned, but a struct holding an array can: `b = a` copies all members, including every element. Changing `a` afterwards leaves `b` as `Ann`. (`a == b` is still not allowed for structs.)',
              code: `#include <stdio.h>
#include <string.h>

struct Name { char text[8]; };

int main(void)
{
    struct Name a, b;

    strcpy(a.text, "Ann");
    b = a;                  /* copies the whole array */
    strcpy(a.text, "Bob");

    printf("a = %s, b = %s\\n", a.text, b.text);
    return 0;
}
`, tryThis: ['Try `if (a == b)` and read the error.'] },
          ],
        },
        {
          slug: 'union',
          name: 'union',
          summary: 'Like a struct, but all members share the same memory, so only one is used at a time.',
          facts: [['Category', 'User-defined type'], ['Since', 'C89'], ['Size', 'its largest member'], ['Typical use', 'one of several kinds']],
          body: [
            { t: 'p', text: 'A `union` lists several members, but they all start at the same address. Its size is that of the largest member. Writing one member overwrites the others, so you keep track of which one is valid.' },
            { t: 'code', code: 'union Value {\n    int i;\n    double d;\n};' },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Variant values', text: 'A spreadsheet cell that holds a number *or* text, not both.' },
              { icon: 'MemoryStick', title: 'Saving memory', text: 'Embedded code reuses one buffer for different message types.' },
            ] },
            { t: 'example', title: 'Shared memory', explain: 'The union is `8` bytes (the size of `double`), not 4 + 8. After storing `d`, it prints `d = 2.5`; `i` is no longer valid.',
              code: `#include <stdio.h>

union Value {
    int i;
    double d;
};

int main(void)
{
    union Value v;

    printf("size = %zu\\n", sizeof v);
    v.i = 42;
    printf("i = %d\\n", v.i);
    v.d = 2.5;
    printf("d = %.1f\\n", v.d);
    return 0;
}
`, tryThis: ['Make it a `struct` and compare the size.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Unions are covered with structs in a later lesson.' },
            { t: 'example', edge: true, title: 'Looking at a float\'s bits', explain: 'Writing one member and reading another reinterprets the bytes, and C (unlike C++) defines this. `1.0f` is stored as `0x3F800000`; `-1.0f` only flips the top (sign) bit: `0xBF800000`.',
              code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

union Bits {
    float f;
    uint32_t u;
};

int main(void)
{
    union Bits x;

    x.f = 1.0f;
    printf("1.0f  -> 0x%08" PRIX32 "\\n", x.u);
    x.f = -1.0f;
    printf("-1.0f -> 0x%08" PRIX32 "\\n", x.u);
    return 0;
}
`, tryThis: ['Try `2.0f` and `0.5f`. Which bits change?'] },
            { t: 'example', edge: true, title: 'Which byte comes first?', explain: 'Reading an integer as bytes reveals the machine\'s byte order. x86-64 is *little-endian*: the lowest byte `44` is stored first, so it prints `44 33 22 11`.',
              code: `#include <stdio.h>
#include <stdint.h>

union Word {
    uint32_t value;
    unsigned char bytes[4];
};

int main(void)
{
    union Word w;

    w.value = 0x11223344;
    for (int i = 0; i < 4; i++)
        printf("%02x ", w.bytes[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Set `w.bytes[0] = 0xFF` and print `w.value` in hex.'] },
          ],
        },
        {
          slug: 'enum',
          name: 'enum',
          summary: 'Defines a set of named integer constants.',
          facts: [['Category', 'User-defined type'], ['Since', 'C89'], ['Values', '0, 1, 2... unless set'], ['Typical use', 'states, options']],
          body: [
            { t: 'p', text: '`enum` lets you give names to a list of related integer values. Unless you say otherwise, the first is 0 and each next one is 1 more.' },
            { t: 'code', code: 'enum Light { RED, YELLOW, GREEN };   /* 0, 1, 2 */\nenum Http { OK = 200, NOT_FOUND = 404 };' },
            { t: 'uses', items: [
              { icon: 'TrafficCone', title: 'States', text: 'Traffic light colours or game states like MENU, PLAYING, PAUSED.' },
              { icon: 'Globe', title: 'Status codes', text: 'Name HTTP or error codes instead of using magic numbers.' },
            ] },
            { t: 'example', title: 'Named constants', explain: '`RED`, `YELLOW`, `GREEN` are 0, 1, 2. `NOT_FOUND` was set to 404.',
              code: `#include <stdio.h>

enum Light { RED, YELLOW, GREEN };
enum Http { OK = 200, NOT_FOUND = 404 };

int main(void)
{
    enum Light now = GREEN;

    printf("RED=%d YELLOW=%d GREEN=%d\\n", RED, YELLOW, GREEN);
    printf("now = %d\\n", now);
    printf("NOT_FOUND = %d\\n", NOT_FOUND);
    return 0;
}
`, tryThis: ['Write `enum Light { RED = 1, YELLOW, GREEN };` and rerun.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Enums are covered with structs in a later lesson.' },
            { t: 'example', edge: true, title: 'Counting resumes after an explicit value', explain: 'Each enumerator without a value is the previous one plus 1. After `B = 10`, `C` is `11`; after `D = 5`, `E` is `6`. Duplicates are allowed: `F` and `B` are both `10`.',
              code: `#include <stdio.h>

enum { A, B = 10, C, D = 5, E, F = 10 };

int main(void)
{
    printf("A=%d B=%d C=%d\\n", A, B, C);
    printf("D=%d E=%d F=%d\\n", D, E, F);
    return 0;
}
`, tryThis: ['Add `G = -1, H` and print `H`.'] },
            { t: 'example', edge: true, title: 'An enum holding 42', explain: 'C does not check enum values: an `enum Color` is just an integer type, so storing `42` compiles and prints `42`. Here it is `4` bytes, like `int`.',
              code: `#include <stdio.h>

enum Color { RED, GREEN, BLUE };

int main(void)
{
    enum Color c = 42;

    printf("c = %d\\n", c);
    printf("sizeof c = %zu\\n", sizeof c);
    return 0;
}
`, tryThis: ['Add a `switch (c)` with cases for all three colours and a `default`.'] },
          ],
        },
      ],
    },
    // ───── OPERATORS AND FUNCTIONS ─────
    {
      title: 'Operators and functions',
      blurb: 'Keywords that act like operators or that describe functions and compile-time checks.',
      items: [
        {
          slug: 'sizeof',
          name: 'sizeof',
          summary: 'Gives the size in bytes of a type or a value, worked out at compile time.',
          facts: [['Category', 'Operator'], ['Since', 'C89'], ['Result type', '`size_t`'], ['printf', '`%zu`']],
          body: [
            { t: 'p', text: '`sizeof` looks like a function but is an operator. It tells you how many bytes a type or variable occupies. Parentheses are required around a type name and optional around a variable.' },
            { t: 'code', code: 'sizeof(int)        /* type: parentheses needed */\nsizeof x           /* variable: optional */\nsizeof arr / sizeof arr[0]   /* number of array elements */' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Allocating memory', text: '`malloc(n * sizeof(int))` asks for room for n ints.' },
              { icon: 'ListOrdered', title: 'Array length', text: 'Divide the array size by one element\'s size to count elements.' },
            ] },
            { t: 'example', title: 'Sizes and array length', explain: 'On this machine `char` is 1, `int` 4, `double` 8. The array holds 5 ints (20 bytes), so its length is `5`.',
              code: `#include <stdio.h>

int main(void)
{
    int arr[5] = {1, 2, 3, 4, 5};

    printf("char=%zu int=%zu double=%zu\\n",
           sizeof(char), sizeof(int), sizeof(double));
    printf("arr: %zu bytes\\n", sizeof arr);
    printf("length = %zu\\n", sizeof arr / sizeof arr[0]);
    return 0;
}
`, tryThis: ['Print `sizeof(long double)`.'] },
            { t: 'note', tone: 'warn', title: 'Use %zu', text: '`sizeof` gives a `size_t`. Print it with `%zu`, not `%d`.' },
            { t: 'example', edge: true, title: 'Does sizeof(i++) increment i?', explain: 'No. `sizeof` only looks at the *type* of its operand, which is known at compile time, so `i++` is never run: `i` is still `5`, and the result is `4`.',
              code: `#include <stdio.h>

int main(void)
{
    int i = 5;
    size_t s = sizeof(i++);

    printf("s = %zu\\n", s);
    printf("i = %d\\n", i);
    return 0;
}
`, tryThis: ['Try `sizeof(printf("hi\\n"))`. Is anything printed?'] },
            { t: 'example', edge: true, title: 'The one time sizeof does run', explain: 'For a variable-length array type the size is only known at run time, so the operand *is* evaluated: `sizeof(int[n++])` gives `12` and `n` becomes `4`. `sizeof v` is also computed at run time.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 3;
    int v[n];

    v[0] = 1;
    size_t s = sizeof(int[n++]);

    printf("sizeof v = %zu\\n", sizeof v);
    printf("s = %zu, n = %d, v[0] = %d\\n", s, n, v[0]);
    return 0;
}
`, tryThis: ['Replace `int[n++]` with a fixed `int[3]` and check `n` again.'] },
          ],
        },
        {
          slug: 'inline',
          name: 'inline',
          summary: 'Suggests the compiler paste a small function\'s body where it is called.',
          facts: [['Category', 'Function specifier'], ['Since', 'C99'], ['Typical use', '`static inline` helpers'], ['Guaranteed', 'no, just a hint']],
          body: [
            { t: 'p', text: '`inline` hints that calls to a short function could be replaced by its body, saving the cost of a call. The compiler decides. In practice, write `static inline` for small helpers, often in header files.' },
            { t: 'code', code: 'static inline int square(int x)\n{\n    return x * x;\n}' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Tiny hot helpers', text: 'Small functions like `min`, `max` or `clamp` called millions of times.' },
              { icon: 'FileText', title: 'Header utilities', text: '`static inline` functions can live in headers without linker clashes.' },
            ] },
            { t: 'example', title: 'An inline helper', explain: 'Calls a small inline function: prints `square(7) = 49`.',
              code: `#include <stdio.h>

static inline int square(int x)
{
    return x * x;
}

int main(void)
{
    printf("square(7) = %d\\n", square(7));
    return 0;
}
`, tryThis: ['Remove `static` and see whether it still links.'] },
            { t: 'note', tone: 'warn', title: 'Plain inline can fail to link', text: 'In C, a lone `inline` function without `static` may give an *undefined reference* error. `static inline` avoids that.' },
            { t: 'example', edge: true, title: 'Macro vs inline on 3 + 1', explain: 'The macro pastes text, so `SQUARE(3 + 1)` becomes `3 + 1 * 3 + 1` = `7`. The inline function receives the value `4` and returns `16`. Same speed, no surprises.',
              code: `#include <stdio.h>

#define SQUARE(x) x * x

static inline int square(int x)
{
    return x * x;
}

int main(void)
{
    printf("macro:  %d\\n", SQUARE(3 + 1));
    printf("inline: %d\\n", square(3 + 1));
    return 0;
}
`, tryThis: ['Fix the macro with parentheses: `((x) * (x))`.'] },
            { t: 'example', edge: true, title: 'Can an inline function call itself?', explain: 'Yes. `inline` is only a hint, so a recursive inline function is legal; the compiler simply cannot paste it in forever. Prints `5! = 120`.',
              code: `#include <stdio.h>

static inline int fact(int n)
{
    return n <= 1 ? 1 : n * fact(n - 1);
}

int main(void)
{
    printf("5! = %d\\n", fact(5));
    return 0;
}
`, tryThis: ['Take its address: `int (*f)(int) = fact;` and call `f(6)`.'] },
          ],
        },
        {
          slug: 'noreturn',
          name: '_Noreturn',
          summary: 'Marks a function that never returns to its caller, such as one that exits the program.',
          facts: [['Category', 'Function specifier'], ['Since', 'C11'], ['Friendly name', '`noreturn` (`<stdnoreturn.h>`)'], ['Example', '`exit`, `abort`']],
          body: [
            { t: 'p', text: '`_Noreturn` promises that a function never comes back: it ends the program or loops forever. The compiler uses this to optimise and to warn about unreachable code.' },
            { t: 'code', code: '_Noreturn void fail(const char *msg);' },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Fatal errors', text: 'A `die()` helper that prints a message and exits.' },
              { icon: 'Server', title: 'Main loops', text: 'A server or firmware loop that runs forever.' },
            ] },
            { t: 'example', title: 'A function that ends the program', explain: 'Prints `Starting`, then `finish` prints `Done` and calls `exit`. The last `printf` in `main` never runs.',
              code: `#include <stdio.h>
#include <stdlib.h>

_Noreturn void finish(void)
{
    printf("Done\\n");
    exit(0);
}

int main(void)
{
    printf("Starting\\n");
    finish();
    printf("Never printed\\n");
    return 0;
}
`, tryThis: ['Remove the `exit(0);` line and read the warning.'] },
            { t: 'note', tone: 'info', title: 'C23', text: 'C23 replaces `_Noreturn` with the attribute `[[noreturn]]`.' },
            { t: 'example', edge: true, title: 'exit still runs cleanup', explain: '`die` never returns, but `exit` still runs functions registered with `atexit` and flushes output: prints `working`, `giving up`, `cleanup`, and the exit status is `3`.',
              code: `#include <stdio.h>
#include <stdlib.h>

static void cleanup(void)
{
    printf("cleanup\\n");
}

_Noreturn void die(int code)
{
    printf("giving up\\n");
    exit(code);
}

int main(void)
{
    atexit(cleanup);
    printf("working\\n");
    die(3);
    return 0;
}
`, tryThis: ['Replace `exit` with `_Exit`. Does `cleanup` run?'] },
          ],
        },
        {
          slug: 'alignas',
          name: '_Alignas',
          summary: 'Forces a variable to start at an address that is a multiple of a given number.',
          facts: [['Category', 'Alignment specifier'], ['Since', 'C11'], ['Friendly name', '`alignas` (`<stdalign.h>`)'], ['Typical use', 'SIMD, hardware buffers']],
          body: [
            { t: 'p', text: 'CPUs read data fastest when it sits at addresses that are multiples of its size. `_Alignas(16)` makes the compiler place a variable at an address divisible by 16.' },
            { t: 'code', code: '_Alignas(16) float vec[4];\n_Alignas(double) char buf[8];   /* align like a double */' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'SIMD maths', text: 'Vector instructions need data aligned to 16 or 32 bytes.' },
              { icon: 'MemoryStick', title: 'Cache lines', text: 'Aligning to 64 bytes keeps hot data in one cache line.' },
            ] },
            { t: 'example', title: 'Checking alignment', explain: 'The address of `buf` divided by 16 leaves remainder `0`, so it prints `aligned to 16: yes`.',
              code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    _Alignas(16) char buf[32];

    buf[0] = 'x';
    uintptr_t addr = (uintptr_t)buf;
    printf("aligned to 16: %s\\n", addr % 16 == 0 ? "yes" : "no");
    printf("buf[0] = %c\\n", buf[0]);
    return 0;
}
`, tryThis: ['Change 16 to 64 in both places.'] },
            { t: 'note', tone: 'warn', title: 'Powers of two only', text: 'The alignment must be a power of two (1, 2, 4, 8, 16...) and not smaller than the type needs.' },
            { t: 'example', edge: true, title: 'One aligned member, a much bigger struct', explain: '`_Alignas(16)` on `x` pushes it to offset `16`, and the whole struct must then be a multiple of 16: `32` bytes for 5 bytes of data.',
              code: `#include <stdio.h>
#include <stddef.h>

struct S {
    char c;
    _Alignas(16) int x;
};

int main(void)
{
    printf("offset of x = %zu\\n", offsetof(struct S, x));
    printf("sizeof(S)   = %zu\\n", sizeof(struct S));
    return 0;
}
`, tryThis: ['Remove `_Alignas(16)` and compare.'] },
          ],
        },
        {
          slug: 'alignof',
          name: '_Alignof',
          summary: 'Gives the alignment a type requires, in bytes.',
          facts: [['Category', 'Operator'], ['Since', 'C11'], ['Friendly name', '`alignof` (`<stdalign.h>`)'], ['Result type', '`size_t`']],
          body: [
            { t: 'p', text: '`_Alignof(type)` tells you which address multiple a type needs. It is like `sizeof`, but for alignment instead of size.' },
            { t: 'code', code: 'size_t a = _Alignof(double);' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Custom allocators', text: 'Memory pools round addresses up to the alignment each type needs.' },
              { icon: 'Boxes', title: 'Struct layout', text: 'Explains the padding bytes inside structs.' },
            ] },
            { t: 'example', title: 'Alignment of basic types', explain: 'On this machine: `char` 1, `short` 2, `int` 4, `double` 8. Usually equal to the size for basic types.',
              code: `#include <stdio.h>

int main(void)
{
    printf("char:   %zu\\n", _Alignof(char));
    printf("short:  %zu\\n", _Alignof(short));
    printf("int:    %zu\\n", _Alignof(int));
    printf("double: %zu\\n", _Alignof(double));
    return 0;
}
`, tryThis: ['Try `_Alignof(long double)`.'] },
            { t: 'example', edge: true, title: 'A 100-byte array aligned to 1', explain: 'Alignment comes from the element type, not the size: `char[100]` only needs alignment `1`. A struct takes the alignment of its strictest member, so `{char; double;}` has alignment `8` and size `16`.',
              code: `#include <stdio.h>

struct Mix { char c; double d; };

int main(void)
{
    printf("char[100]: size %zu, align %zu\\n",
           sizeof(char[100]), _Alignof(char[100]));
    printf("Mix:       size %zu, align %zu\\n",
           sizeof(struct Mix), _Alignof(struct Mix));
    return 0;
}
`, tryThis: ['Try `_Alignof(int[3])`.'] },
          ],
        },
        {
          slug: 'generic',
          name: '_Generic',
          summary: 'Picks an expression at compile time based on the type of its argument.',
          facts: [['Category', 'Generic selection'], ['Since', 'C11'], ['Typical use', 'type-aware macros'], ['Seen in', '`<tgmath.h>`']],
          body: [
            { t: 'p', text: '`_Generic` looks at the type of an expression and chooses one of several results, like a `switch` on types done by the compiler. It is almost always wrapped in a macro.' },
            { t: 'code', code: '#define TYPE_NAME(x) _Generic((x), \\\n    int: "int", double: "double", default: "other")' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Type-generic maths', text: '`<tgmath.h>` uses it so `sqrt` works on float, double and complex.' },
              { icon: 'Terminal', title: 'Auto print formats', text: 'Pick `%d` or `%f` automatically from the argument type.' },
            ] },
            { t: 'example', title: 'Naming a type', explain: 'The macro picks a string by type: `42` is `int`, `3.5` is `double`, `\'A\'` is `int` in C, and `2.0f` matches `default` (`other`).',
              code: `#include <stdio.h>

#define TYPE_NAME(x) _Generic((x), \\
    int: "int",                    \\
    double: "double",              \\
    default: "other")

int main(void)
{
    printf("42   -> %s\\n", TYPE_NAME(42));
    printf("3.5  -> %s\\n", TYPE_NAME(3.5));
    printf("'A'  -> %s\\n", TYPE_NAME('A'));
    printf("2.0f -> %s\\n", TYPE_NAME(2.0f));
    return 0;
}
`, tryThis: ['Add a `float: "float"` line.'] },
            { t: 'note', tone: 'info', title: 'Character literals', text: 'In C, `\'A\'` has type `int`, not `char`, which is why it matches `int`.' },
            { t: 'example', edge: true, title: 'A char that turns into an int', explain: 'A `char` *variable* does match `char`, but any arithmetic promotes it: `c + 1` and even `+c` are `int`. Plain `\'x\'` is `int` from the start.',
              code: `#include <stdio.h>

#define TYPE(x) _Generic((x),  \\
    char: "char",              \\
    int: "int",                \\
    default: "other")

int main(void)
{
    char c = 'x';

    printf("c     -> %s\\n", TYPE(c));
    printf("c + 1 -> %s\\n", TYPE(c + 1));
    printf("+c    -> %s\\n", TYPE(+c));
    return 0;
}
`, tryThis: ['Try `TYPE((char)(c + 1))`.'] },
            { t: 'example', edge: true, title: 'The expression that is never run', explain: 'Like `sizeof`, `_Generic` only looks at the type of its controlling expression, so `i++` never runs and `i` stays `0`. Qualifiers are dropped too: a `const int` matches `int`.',
              code: `#include <stdio.h>

int main(void)
{
    int i = 0;
    const int k = 5;

    int r = _Generic(i++, int: 1, default: 2);
    const char *t = _Generic(k, int: "int", default: "other");

    printf("r = %d, i = %d\\n", r, i);
    printf("const int matches %s\\n", t);
    return 0;
}
`, tryThis: ['Add a `const int:` branch. Is it ever chosen?'] },
          ],
        },
        {
          slug: 'static-assert',
          name: '_Static_assert',
          summary: 'Checks a condition at compile time and stops the build with a message if it is false.',
          facts: [['Category', 'Declaration'], ['Since', 'C11'], ['Friendly name', '`static_assert` (`<assert.h>`)'], ['Runtime cost', 'none']],
          body: [
            { t: 'p', text: '`_Static_assert(condition, "message")` is checked by the compiler. If the condition is false, compilation fails with your message. Nothing is left in the final program.' },
            { t: 'code', code: '_Static_assert(sizeof(int) == 4, "int must be 4 bytes");' },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'Portability checks', text: 'Refuse to build on a platform where a type has the wrong size.' },
              { icon: 'Network', title: 'Binary formats', text: 'Ensure a packet struct is exactly the size the protocol expects.' },
            ] },
            { t: 'example', title: 'Compile-time checks', explain: 'Both conditions are true on this machine, so the program compiles and prints `checks passed`.',
              code: `#include <stdio.h>

_Static_assert(sizeof(int) == 4, "int must be 4 bytes");
_Static_assert(sizeof(char) == 1, "char is always 1 byte");

int main(void)
{
    printf("checks passed\\n");
    return 0;
}
`, tryThis: ['Change `4` to `8` and read the compiler error.'] },
            { t: 'example', edge: true, title: '_Static_assert in odd places', explain: '`_Static_assert` is a declaration, so it may appear inside a struct and inside a function body, not only at file scope. Everything is checked at compile time; the program just prints `ok`.',
              code: `#include <stdio.h>

struct Header {
    unsigned char kind;
    unsigned char len;
    _Static_assert(sizeof(int) >= 4, "int too small");
};

int main(void)
{
    _Static_assert(sizeof(struct Header) == 2, "Header has padding");
    printf("ok\\n");
    return 0;
}
`, tryThis: ['Add an `int` member to `Header` and read the error.'] },
            { t: 'example', edge: true, title: 'Keeping a table in sync with an enum', explain: 'Adding a colour to the enum without adding its name would make `names[c]` read past the array. The assert compares the table length with `COLOR_COUNT` and stops the build if they ever differ.',
              code: `#include <stdio.h>

enum Color { RED, GREEN, BLUE, COLOR_COUNT };

static const char *names[] = { "red", "green", "blue" };

_Static_assert(sizeof names / sizeof names[0] == COLOR_COUNT,
               "names[] does not match enum Color");

int main(void)
{
    for (int c = 0; c < COLOR_COUNT; c++)
        printf("%d = %s\\n", c, names[c]);
    return 0;
}
`, tryThis: ['Add `YELLOW` before `COLOR_COUNT` and compile.'] },
          ],
        },
      ],
    },
  ],
};
