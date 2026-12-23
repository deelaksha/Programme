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
            { t: 'p', text: '`char` is the keyword for the smallest integer type: exactly one byte, and `sizeof(char)` is `1` by definition. How a `char` stores a letter as a number is explained on [[type:char]] and in [[char-is-a-number]]; this page is about the keyword itself.' },
            { t: 'code', code: 'char letter = \'A\';     /* single quotes for one character */\nchar text[] = "Hi";    /* an array of char is a string */' },
            { t: 'sub', text: 'What the keyword combines with' },
            { t: 'list', items: [
              '`char`, `signed char` and `unsigned char` are **three distinct types**. Plain `char` behaves like one of the other two; which one is up to the compiler ([[char-signedness]]).',
              '`short` and `long` cannot be added: `long char` is a compile error.',
              '`char` is the only type whose size the standard fixes: 1 byte, and a byte is at least 8 bits ([[bits-bytes]]).',
              'A character literal such as `\'A\'` is not a `char` at all: it has type `int` (see the edge case below).',
              'All integer spellings are listed in one table on [[kw:int]].',
            ] },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Text', text: 'Every string in C is an array of `char` ending in `\\0`.' },
              { icon: 'MemoryStick', title: 'Raw bytes', text: 'File and network data is read byte by byte into `char` or `unsigned char` buffers.' },
            ] },
            { t: 'example', id: 'keywords/char-5', title: 'Letters are numbers', explain: 'Prints `A = 65`, then `B` (65 + 1 is the code for B), then `a` (lower-case letters are 32 codes higher).',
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
            { t: 'example', id: 'keywords/char-7', edge: true, title: 'Is plain char signed?', explain: 'The same byte `200` prints as `-56` in a plain `char` but `200` in an `unsigned char`. On gcc / x86-64 Linux plain `char` is signed (`CHAR_MIN` is `-128`); on ARM Linux it is unsigned. Why: [[char-signedness]].',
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
            { t: 'example', id: 'keywords/char-8', edge: true, title: 'How big is a character literal?', explain: 'A `char` variable is `1` byte, but the literal `\'a\'` is `4` bytes: in C a character literal has type `int`, not `char` (C++ changed this).',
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
            { t: 'p', text: '`int` names the plain signed integer type, the default choice for whole numbers. On gcc / x86-64 Linux it is 4 bytes, stored in [[twos-complement]]. Its range, overflow rules and division rules are explained on [[type:int]]; this page covers the keyword and how it combines with the modifiers.' },
            { t: 'code', code: 'int count = 0;\nint year = 2024, month = 6;' },
            { t: 'sub', text: 'Every way to spell an integer type' },
            { t: 'p', text: 'The integer type keywords are building blocks. The compiler collects every type word in a declaration (in any order), then looks the combination up in a fixed list. `int` is optional whenever another word is present, and `signed` is the default except for `char`.' },
            { t: 'table', head: ['Type', 'Also written as', 'Bytes (x86-64 Linux)', 'Details'], rows: [
              ['`char`', '(no other spelling)', '1', '[[type:char]]'],
              ['`signed char`', '(no other spelling)', '1', '[[type:signed-char]]'],
              ['`unsigned char`', '(no other spelling)', '1', '[[type:unsigned-char]]'],
              ['`short`', '`short int`, `signed short`, `signed short int`', '2', '[[type:short]]'],
              ['`unsigned short`', '`unsigned short int`', '2', '[[type:unsigned-short]]'],
              ['`int`', '`signed`, `signed int`', '4', '[[type:int]]'],
              ['`unsigned int`', '`unsigned`', '4', '[[type:unsigned-int]]'],
              ['`long`', '`long int`, `signed long`, `signed long int`', '8', '[[type:long]]'],
              ['`unsigned long`', '`unsigned long int`', '8', '[[type:unsigned-long]]'],
              ['`long long`', '`long long int`, `signed long long`', '8', '[[type:long-long]]'],
              ['`unsigned long long`', '`unsigned long long int`', '8', '[[type:unsigned-long-long]]'],
            ] },
            { t: 'list', items: [
              'Order does not matter: `int long unsigned x;` is legal (and confusing). Write the usual order.',
              '`short` and `long` cannot be combined, nor can `signed` and `unsigned`. `long` may appear at most twice.',
              'Sizes are what gcc on x86-64 Linux uses; the standard only gives minimums ([[size-and-range]]).',
            ] },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Counters and indexes', text: 'Loop counters and array positions are almost always `int`.' },
              { icon: 'Terminal', title: 'Exit status', text: '`main` returns an `int` to tell the system whether the program succeeded.' },
            ] },
            { t: 'example', id: 'keywords/int-7', title: 'Integer arithmetic', explain: 'Prints `17 / 5 = 3` and `17 % 5 = 2`: integer division drops the fraction, and `%` gives the remainder. The last line shows `INT_MAX` is `2147483647`.',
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
            { t: 'note', tone: 'warn', title: 'Overflow', text: 'Going past `INT_MAX` is *undefined behaviour* for `int`: see [[signed-overflow]]. Use `long long` if numbers can grow that big.' },
            { t: 'example', id: 'keywords/int-9', edge: true, title: 'Dividing a negative number', explain: 'C division truncates toward zero, so `-7 / 2` is `-3` (not -4), and the remainder takes the sign of the left operand: `-7 % 2` is `-1`. The full rules: [[integer-division]].',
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
            { t: 'example', id: 'keywords/int-10', edge: true, title: 'The literal -2147483648 is not an int', explain: '`-2147483648` is the minus operator applied to `2147483648`, which is too big for `int`, so that literal is a `long` (`8` bytes here). `INT_MIN` is defined as `(-2147483647 - 1)` to stay an `int` (`4` bytes).',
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
            { t: 'p', text: '`short` is a *modifier*: on its own it means `short int`, and it combines with `unsigned` to make `unsigned short`. The standard promises at least 16 bits; gcc / x86-64 Linux uses exactly 2 bytes. The type itself is explained on [[type:short]] and [[type:unsigned-short]]; all spellings are in the table on [[kw:int]].' },
            { t: 'code', code: 'short temp = -40;\nshort int same_thing = 100;   /* "int" is optional */\nunsigned short port = 8080;' },
            { t: 'p', text: 'A `short` is a storage type: the CPU does arithmetic on it only after widening it to `int` ([[integer-promotion]]). Use it to save memory in large tables, not to make arithmetic faster.' },
            { t: 'uses', items: [
              { icon: 'Music', title: 'Audio samples', text: 'CD-quality sound stores each sample as a 16-bit `short`.' },
              { icon: 'Database', title: 'Compact tables', text: 'Large arrays of small values take half the memory of `int` arrays.' },
            ] },
            { t: 'example', id: 'keywords/short-4', title: 'Size and range of short', explain: 'Prints `2 bytes`, then `-32768 to 32767`: the range of a 16-bit signed integer.',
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
            { t: 'example', id: 'keywords/short-5', edge: true, title: 'short + short is not a short', explain: 'Before arithmetic, `short` values are promoted to `int` ([[integer-promotion]]), so `a + b` is an `int` (`4` bytes) and `60000` fits. Only storing the result back into a `short` squeezes it.',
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
            { t: 'example', id: 'keywords/short-6', edge: true, title: 'One more than SHRT_MAX', explain: '`s++` computes `32768` as an `int` (no overflow), then converts it back to `short`. That conversion is implementation-defined; gcc / x86-64 Linux keeps the low 16 bits and gets `-32768` ([[narrowing]]). Unlike `int` overflow, this is not undefined behaviour.',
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
            { t: 'p', text: '`long` is a *modifier* used in three ways: `long` (= `long int`, at least 32 bits), `long long` (written twice, at least 64 bits) and `long double` (the only time it touches a floating type). The types themselves are explained on [[type:long]], [[type:long-long]] and [[type:long-double]]; all integer spellings are in the table on [[kw:int]].' },
            { t: 'code', code: 'long distance = 384400L;           /* L suffix */\nlong long population = 8000000000LL; /* LL suffix */\nlong double precise = 3.14L;        /* also extends double */' },
            { t: 'table', head: ['Type', 'Linux / macOS (LP64)', 'Windows with MSVC (LLP64)'], rows: [
              ['`long`', '8 bytes', '4 bytes'],
              ['`long long`', '8 bytes', '8 bytes'],
              ['`long double`', '16 bytes (80-bit x87 format)', '8 bytes (same as `double`)'],
            ] },
            { t: 'p', text: 'So `long` is the one type whose size changes between the two big desktop platforms. When you need exactly 64 bits, write `long long` or `int64_t` ([[exact-width-types]]). Why the sizes differ: [[size-and-range]].' },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Money in cents', text: 'Bank balances in cents can exceed 2 billion, so they need 64 bits.' },
              { icon: 'Clock', title: 'Timestamps', text: 'Milliseconds since 1970 is far beyond `int` range.' },
            ] },
            { t: 'example', id: 'keywords/long-5', title: 'Bigger than int', explain: 'Prints `8000000000`, a number too big for `int`, then the sizes on this machine: `long: 8, long long: 8`.',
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
            { t: 'example', id: 'keywords/long-7', edge: true, title: 'A long long variable, an int multiplication', explain: 'The type of the variable you store into does not matter: `a * a` is computed in `int` and overflows (undefined behaviour), as `__builtin_mul_overflow` reports with `1`. Casting one operand first makes the multiply happen in `long long` ([[usual-arithmetic-conversions]]): `10000000000`.',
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
            { t: 'example', id: 'keywords/long-8', edge: true, title: 'long double: 16 bytes, 10 used', explain: 'On gcc / x86-64 Linux `long double` takes `16` bytes but is the 80-bit x87 format: a `64`-bit mantissa (vs `53` for `double`), about `18` decimal digits. The rest is padding for alignment.',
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
            { t: 'p', text: '`float` names the single-precision floating type: 4 bytes in the [[ieee754]] format, about 7 significant digits. How those bits encode a number, and why 0.1 is not exact, is explained on [[type:float]] and in [[float-precision]].' },
            { t: 'code', code: 'float speed = 12.5f;   /* f suffix makes it a float literal */\nfloat _Complex z;      /* the only other combination */' },
            { t: 'list', items: [
              '`float` takes no modifiers: `long float`, `short float` and `unsigned float` are errors.',
              'A literal like `12.5` is a `double`; add `f` to make it a `float`.',
              'Passed to `printf`, a `float` is converted to `double` first, which is why `%f` serves both ([[varargs]]).',
            ] },
            { t: 'uses', items: [
              { icon: 'Gamepad2', title: '3D graphics', text: 'Game engines and GPUs store positions and colours as `float`.' },
              { icon: 'Thermometer', title: 'Sensor readings', text: 'Small devices store temperatures and voltages as `float` to save memory.' },
            ] },
            { t: 'example', id: 'keywords/float-4', title: 'float is approximate', explain: 'Shows `0.1` as `0.1000000015`: a `float` cannot store 0.1 exactly, only the closest binary value.',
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
            { t: 'example', id: 'keywords/float-6', edge: true, title: 'Adding 1 changes nothing', explain: 'A `float` has 24 mantissa bits, so above `16777216` (2^24) it can only hold even numbers. `f + 1` rounds back to `16777216.0`, and `f == g` is `1`. More in [[float-precision]].',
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
            { t: 'example', id: 'keywords/float-7', edge: true, title: 'f == 0.1 is false', explain: '`0.1f` and `0.1` are different approximations. In `f == 0.1` the float is widened to `double`, keeping its float error, so it is not equal (`0`). Compare with `0.1f` and it is `1`. See [[float-comparison]].',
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
            { t: 'p', text: '`double` names the double-precision floating type: 8 bytes in the [[ieee754]] format, about 15 significant digits. It is C\'s default floating type: a literal like `3.14` is already a `double`. The type is explained on [[type:double]].' },
            { t: 'code', code: 'double pi = 3.141592653589793;\nlong double wide = 3.14L;     /* the only modifier: long */\ndouble _Complex z;            /* complex version */' },
            { t: 'p', text: 'On x86-64 the CPU computes with `double` in the SSE registers `xmm0` to `xmm15`, and a function returns a `double` in `xmm0` (see [[kw:return]]).' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Science', text: 'Physics and statistics code uses `double` for accuracy.' },
              { icon: 'Globe', title: 'Maps', text: 'GPS latitude and longitude need `double` precision.' },
            ] },
            { t: 'example', id: 'keywords/double-4', title: 'Circle area', explain: 'Computes the area of a circle with radius 2: prints `Area = 12.566371`.',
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
            { t: 'example', id: 'keywords/double-6', edge: true, title: 'Does 0.1 + 0.2 equal 0.3?', explain: 'No: prints `0`. Neither value is exact in binary, and the sum is `0.30000000000000004`. Compare floating results with a tolerance like `fabs(a - b) < 1e-9` ([[float-comparison]]).',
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
            { t: 'example', id: 'keywords/double-7', edge: true, title: 'Dividing a double by zero', explain: 'Unlike integers, double division by zero does not crash: it gives `inf` and `-inf`. `0.0 / 0.0` gives NaN ("not a number"), the only value not equal to itself, so `n == n` is `0`. See [[inf-nan]].',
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
            { t: 'p', text: '`signed` is a *modifier*: it says the integer type can hold negative values, stored in [[twos-complement]]. `short`, `int`, `long` and `long long` are signed already, so writing it changes nothing for them. `signed` alone means `int`.' },
            { t: 'code', code: 'signed char delta = -5;\nsigned int x = -1;   /* same as int x = -1; */\nsigned y = 2;        /* same as int y = 2;  */' },
            { t: 'p', text: 'The one place it matters is `char`: plain `char` may be signed or unsigned ([[char-signedness]]), so write `signed char` when you need small negatives (see [[type:signed-char]]). All spellings are listed on [[kw:int]].' },
            { t: 'example', id: 'keywords/signed-3', title: 'signed char range', explain: 'Prints `-128 to 127`, the range of a one-byte signed number, then `delta = -5`.',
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
            { t: 'example', id: 'keywords/signed-4', edge: true, title: 'Three kinds of char', explain: '`char`, `signed char` and `unsigned char` are three *distinct* types, even though plain `char` behaves like one of the other two. `_Generic` sees them as different and picks `char`.',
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
            { t: 'example', id: 'keywords/signed-5', edge: true, title: 'Shifting a negative number', explain: '`-7 / 2` is `-3` (rounds toward zero) but `-7 >> 1` is `-4` (rounds down). Right-shifting a negative value is implementation-defined; gcc / x86-64 Linux uses the `sar` instruction, which copies the sign bit in from the left.',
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
            { t: 'p', text: '`unsigned` is a *modifier*: the same number of bits, but every pattern means a value from 0 upward ([[unsigned-representation]]). It combines with `char`, `short`, `int`, `long` and `long long`; alone it means `unsigned int`. All spellings are listed on [[kw:int]].' },
            { t: 'code', code: 'unsigned int count = 10u;    /* u suffix */\nunsigned char byte = 255;\nunsigned n = 3;              /* = unsigned int */' },
            { t: 'p', text: 'The machine instructions for `+`, `-` and `*` are the same for signed and unsigned; the keyword changes how the compiler compares, divides, shifts and converts the bits. Arithmetic past the ends wraps around by rule ([[unsigned-wraparound]]). The types are explained on [[type:unsigned-int]] and its siblings.' },
            { t: 'uses', items: [
              { icon: 'Image', title: 'Pixel colours', text: 'Each red, green and blue value is an `unsigned char` from 0 to 255.' },
              { icon: 'Settings', title: 'Hardware flags', text: 'Bit masks and register values are unsigned so shifts behave predictably.' },
            ] },
            { t: 'example', id: 'keywords/unsigned-4', title: 'Wrap-around', explain: 'Subtracting 1 from an `unsigned int` holding 0 wraps to `4294967295`. Adding 1 to an `unsigned char` holding 255 wraps to `0`.',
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
            { t: 'note', tone: 'warn', title: 'Mixing signed and unsigned', text: '`-1 < 1u` is **false**: the `-1` is converted to a huge unsigned number first. See [[signed-unsigned-compare]].' },
            { t: 'example', id: 'keywords/unsigned-6', edge: true, title: '3 - 5 is greater than zero', explain: 'With `unsigned` operands the result is `unsigned` too: `3 - 5` wraps to `4294967294`, which *is* greater than 0, so the check says `yes`. Compare with `a > b` instead of `a - b > 0`.',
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
            { t: 'example', id: 'keywords/unsigned-7', edge: true, title: 'Flipping the bits of an unsigned char', explain: '`~x` promotes the `unsigned char` to `int` first ([[integer-promotion]]), so flipping all 32 bits of `0` gives `-1`, not `255`. Cast back to `unsigned char` to keep only the low 8 bits.',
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
            { t: 'p', text: '`void` names the empty type: a type with no values, so no variable can have it. The idea is explained in [[void-type]] and the [[lesson:void]] lesson. As a keyword it appears in four places:' },
            { t: 'code', code: 'void greet(void);     /* no arguments, no result */\nvoid *anything;       /* pointer to "some type" (later lesson) */' },
            { t: 'table', head: ['Where', 'Meaning'], rows: [
              ['return type: `void f(...)`', 'the function returns nothing; at run time no register is filled with a result'],
              ['parameter list: `f(void)`', 'the function takes no arguments; calling it with one is a compile error'],
              ['`void *`', 'a pointer to memory of unknown type (pointers come later)'],
              ['cast: `(void)x;`', 'evaluate and throw the value away, silencing an *unused* warning'],
            ] },
            { t: 'note', tone: 'warn', title: 'f() is not f(void) in C17', text: 'In C17, `int f();` with empty parentheses means "arguments not specified", so the compiler cannot check calls. Write `(void)`. C23 changed `()` to mean the same as `(void)`.' },
            { t: 'example', id: 'keywords/void-4', title: 'A function that returns nothing', explain: '`line` prints a row of dashes and returns nothing, so its return type is `void`. Output is a title framed by two lines.',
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
            { t: 'example', id: 'keywords/void-6', edge: true, title: 'How big is nothing?', explain: 'Standard C says `sizeof(void)` is invalid, but gcc accepts it as an extension and returns `1` (so `void *` arithmetic moves 1 byte). Compile with `-pedantic` and gcc warns; other compilers may reject it.',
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
            { t: 'p', text: '`_Bool` is the keyword for C\'s boolean type, which holds only `0` or `1`. The type and how C decides true and false are explained on [[type:_bool]] and in [[truthiness]]. This page covers the keyword and its friendly name.' },
            { t: 'code', code: '#include <stdbool.h>\n\n_Bool ready = 1;\nbool done = false;   /* same type, nicer names */' },
            { t: 'sub', text: 'Why the odd name' },
            { t: 'p', text: 'C99 added the type in 1999, when millions of programs already had their own `bool`. A new keyword `bool` would have broken them, so the committee picked `_Bool`: names starting with `_` and a capital letter were reserved and no program could use them. `<stdbool.h>` then adds the nice names with plain macros: `#define bool _Bool`, `#define true 1`, `#define false 0` (see [[type:bool]]).' },
            { t: 'sub', text: 'What the compiler does on conversion' },
            { t: 'p', text: 'Storing any scalar into a `_Bool` compiles to a compare with zero: for an `int`, gcc on x86-64 emits `test` then `setne`, which writes `1` if the value was non-zero and `0` otherwise (a `double` is compared with `0.0` the same way). That is why `5`, `-3` and `0.4` all become `1`. The value takes one byte on gcc / x86-64 Linux.' },
            { t: 'uses', items: [
              { icon: 'ToggleRight', title: 'On/off settings', text: 'Flags like `is_muted` or `dark_mode`.' },
              { icon: 'ShieldCheck', title: 'Check results', text: 'Store whether input was valid before acting on it.' },
            ] },
            { t: 'example', id: 'keywords/bool-keyword-7', title: 'Anything non-zero is true', explain: 'Storing `5` in a `_Bool` gives `1`. Storing `false` gives `0`. The type takes `1` byte.',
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
            { t: 'example', id: 'keywords/bool-keyword-9', edge: true, title: '_Bool does not round', explain: 'Converting to `_Bool` asks only "is it zero?", so `2.5` and even `0.4` become `1`. Converting `0.4` to `int` truncates to `0`, a different rule.',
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
            { t: 'example', id: 'keywords/bool-keyword-10', edge: true, title: 'Comparing with true', explain: '`true` is just `1`. An `int` flag holding `2` is truthy, so `if (flag)` passes, but `flag == true` compares `2 == 1` and gives `0`. Test flags with `if (flag)`, or store them in a real `bool`.',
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
            { t: 'p', text: '`_Complex` is a modifier for `float`, `double` or `long double` that makes a complex number like `3 + 4i`. Include `<complex.h>` to get the name `complex`, the constant `I`, and functions like `creal`, `cimag` and `cabs` ([[fn:complex-functions]]).' },
            { t: 'code', code: '#include <complex.h>\n\ndouble _Complex z = 3.0 + 4.0 * I;\ndouble complex w = 1.0 - 2.0 * I;   /* same type */' },
            { t: 'sub', text: 'How it is stored and computed' },
            { t: 'list', items: [
              'A complex value is two floating numbers side by side: the real part, then the imaginary part. `double _Complex` is `16` bytes, `float _Complex` `8`.',
              'Addition and subtraction compile to two ordinary floating additions.',
              'Multiplication and division are harder because of infinities and NaN ([[inf-nan]]). gcc calls helper functions such as `__muldc3` from its runtime library to get those cases right.',
              'Standard C allows `_Complex` only with `float`, `double` or `long double`. gcc also accepts `int _Complex` and a bare `_Complex` (meaning `double _Complex`) as extensions; `-pedantic` warns about both.',
            ] },
            { t: 'uses', items: [
              { icon: 'Network', title: 'Signal processing', text: 'Radio, Wi-Fi and audio code uses complex numbers for Fourier transforms.' },
              { icon: 'Cpu', title: 'Electrical engineering', text: 'AC circuit maths models impedance as complex values.' },
            ] },
            { t: 'example', id: 'keywords/complex-5', title: 'Complex arithmetic', explain: 'Multiplies `(3+4i)` by `(1-2i)` to get `11.0 + -2.0i`. The magnitude of `3+4i` is `5.0`.',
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
            { t: 'example', id: 'keywords/complex-6', edge: true, title: 'The square root of -4', explain: 'Real `sqrt(-4.0)` has no answer and returns NaN (`isnan` gives `1`). The complex version `csqrt` returns `0.0 + 2.0i`, because the result can have an imaginary part.',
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
            { t: 'p', text: 'The idea was to store only one floating number (the imaginary part) and to let the compiler skip work on a real part known to be zero. A program can test for support with `#ifdef _Imaginary_I`, a macro `<complex.h>` defines only when the type exists. On gcc / x86-64 Linux `_Imaginary_I` is not defined, as the edge case below shows. How complex values are stored instead: [[kw:complex]].' },
            { t: 'code', code: '/* What the standard describes (does NOT compile with gcc): */\ndouble _Imaginary y;' },
            { t: 'note', tone: 'warn', title: 'Not supported by gcc', text: 'Writing `_Imaginary` with gcc gives an error, because gcc never implemented it. Use a `_Complex` value with a zero real part instead, as in the example below.' },
            { t: 'example', id: 'keywords/imaginary-4', title: 'A pure imaginary number with _Complex', explain: 'Stores `2i` in a `_Complex` with real part `0.0`. Squaring it gives `-4.0 + 0.0i`, since i squared is -1.',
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
            { t: 'example', id: 'keywords/imaginary-5', edge: true, title: 'Is there an imaginary unit at all?', explain: 'Because gcc has no `_Imaginary` type, `<complex.h>` does not define `_Imaginary_I`, and `I` is the complex `_Complex_I`. It still behaves: `I * I` is `-1.0 + 0.0i`, and comparing it with `-1` gives `1`.',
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
            { t: 'sub', text: 'What the compiler does' },
            { t: 'p', text: '`const` is a promise checked at compile time. Every time you write to an object through a `const` name, the compiler stops with *assignment of read-only variable*. No check exists at run time: the generated machine code has no idea which variables were `const`.' },
            { t: 'p', text: 'Because the value is known not to change, the optimiser may also skip memory: `const int DAYS_IN_WEEK = 7;` usually turns into the number `7` written straight into the instructions that use it.' },
            { t: 'sub', text: 'Where a const variable lives' },
            { t: 'table', head: ['Declaration', 'Where gcc / x86-64 Linux puts it', 'Writing to it anyway'], rows: [
              ['`const int x = 7;` inside a function', 'the stack frame, like any local, or nowhere if folded into instructions', 'undefined behaviour; often "works"'],
              ['`static const int x = 7;` or a file-scope `const`', '`.rodata`, the read-only data section', 'the CPU raises a fault and the program dies with *Segmentation fault*'],
              ['string literal `"hi"`', '`.rodata`', 'same crash'],
            ] },
            { t: 'p', text: 'The operating system maps `.rodata` into memory with write permission switched off, so the hardware itself blocks writes. Sections are explained with storage durations on [[kw:auto]].' },
            { t: 'sub', text: 'const is not a constant expression' },
            { t: 'p', text: 'In C (unlike C++), a `const int` is still a variable, read from memory in principle. It cannot be used where the language needs a value known while compiling: a `case` label (gcc: *case label does not reduce to an integer constant*), the size of a file-scope array, a bit-field width or `_Static_assert`. For named compile-time constants use `enum` ([[kw:enum]]) or `#define`.' },
            { t: 'uses', items: [
              { icon: 'Lock', title: 'Configuration constants', text: 'Rates, limits and conversion factors that must never change.' },
              { icon: 'ShieldCheck', title: 'Safe function inputs', text: '`const char *` promises a function will not modify the text you pass in.' },
            ] },
            { t: 'example', id: 'keywords/const-11', title: 'A read-only rate', explain: 'Uses a `const` tax rate to compute `Tax on 50.00 = 10.00`.',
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
            { t: 'example', id: 'keywords/const-13', edge: true, title: 'Which part is const?', explain: '`const int *p` is a pointer *to* const: it can point elsewhere but cannot change the value. `int *const q` is a const pointer: stuck on `a` but may change it. Read right to left. Prints `p -> 20` and `a = 99`.',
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
            { t: 'example', id: 'keywords/const-14', edge: true, title: 'String literals are not const', explain: 'In C a string literal has type `char[N]`, which decays to `char *`, not `const char *` (C++ differs). The compiler lets you write `char *s = "hi";`, but modifying it is undefined behaviour, so always use `const char *`.',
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
            { t: 'sub', text: 'What optimisation it prevents' },
            { t: 'p', text: 'An optimiser assumes that only the code it can see changes a variable. Take `while (!flag) { }` where nothing in the loop writes `flag`. gcc `-O2` reads `flag` once, then turns the loop into a jump to itself. With `volatile`, the read is repeated on every pass:' },
            { t: 'code', code: '; int flag;   while (!flag) { }        ; volatile int flag;   while (!flag) { }\n    mov  eax, [flag]   ; read once           .L6: mov  eax, [flag]   ; read every pass\n    test eax, eax                                 test eax, eax\n    jne  .L1                                      je   .L6\n.L3: jmp  .L3          ; spins forever          ret\n.L1: ret', caption: 'Real gcc 13 -O2 output on x86-64 (Intel syntax), trimmed' },
            { t: 'list', items: [
              '**Reads** are never cached in a register: each one is a real memory load.',
              '**Writes** are never merged or dropped: `*reg = 1; *reg = 2;` performs both stores, which matters when each store tells hardware to do something.',
              'Volatile accesses stay in program order relative to each other.',
            ] },
            { t: 'p', text: 'What it does **not** do: it adds no lock, no CPU memory barrier and no atomicity. `x++` on a `volatile int` is still three separate steps, load, add, store ([[read-modify-write]]), and another thread can sneak in between. That is the job of `_Atomic` ([[kw:atomic]]).' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Embedded hardware', text: 'Microcontroller registers that change when a button is pressed or data arrives.' },
              { icon: 'TriangleAlert', title: 'Signal handlers', text: 'A flag set by a Ctrl+C handler and checked by the main loop.' },
            ] },
            { t: 'example', id: 'keywords/volatile-8', title: 'Every access really happens', explain: 'Works like a normal variable here, printing `ticks = 5`. The difference is invisible in output: the compiler is simply not allowed to optimise the reads and writes away.',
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
            { t: 'example', id: 'keywords/volatile-10', edge: true, title: 'Surviving a longjmp', explain: 'After `longjmp` returns to `setjmp`, ordinary locals changed since then have indeterminate values. `volatile` guarantees `tries` keeps its count: prints `back again` twice, then `done after 3 tries`. Remove `volatile` and gcc warns it *might be clobbered*.',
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
            { t: 'example', id: 'keywords/volatile-11', edge: true, title: 'A flag changed behind main\'s back', explain: '`raise` runs the signal handler, which sets `got` while `main` is not looking. The only type the standard guarantees a handler may safely write is `volatile sig_atomic_t`. Prints `before: 0`, `after: 1`.',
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
            { t: 'sub', text: 'What the promise lets the compiler do' },
            { t: 'p', text: 'Two pointers that may point at the same memory are said to *alias*. Without `restrict`, the compiler must assume any write through one pointer may have changed what the other one sees, so it re-reads memory. With `restrict`, it may keep values in registers. Real gcc 13 `-O2` output for `*a = 1; *b = 2; return *a;`:' },
            { t: 'code', code: '; int *a, int *b                    ; int *restrict a, int *restrict b\n    mov  DWORD PTR [rdi], 1            mov  DWORD PTR [rdi], 1\n    mov  DWORD PTR [rsi], 2            mov  eax, 1        ; knows *a is 1\n    mov  eax, DWORD PTR [rdi] ; re-read mov  DWORD PTR [rsi], 2\n    ret                                ret', caption: 'a arrives in rdi, b in rsi; the result goes back in eax' },
            { t: 'p', text: 'In loops the gain is bigger: knowing that `out` never overlaps `a` and `b`, the compiler can load and add 4 or 8 elements at once with vector (SIMD) instructions. The compiler never checks the promise. If you break it, the optimised code reads stale values, which is undefined behaviour.' },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Number crunching', text: 'Maths libraries mark array arguments `restrict` so loops can be vectorised.' },
              { icon: 'MemoryStick', title: 'Memory copy', text: '`memcpy` uses `restrict` because source and destination must not overlap.' },
            ] },
            { t: 'example', id: 'keywords/restrict-7', title: 'Adding two arrays', explain: 'Adds two arrays element by element into a third, separate array. Prints `11 22 33 44`.',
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
            { t: 'example', id: 'keywords/restrict-8', title: 'Why the compiler must re-read without restrict', explain: '`set_both` has no `restrict`, so the compiler re-reads `*a` before returning. With two different variables the result is `1`. When both pointers point at `x`, the write `*b = 2` changed `*a` too, and the result is `2`. That second call is exactly what `restrict` would forbid.',
              code: `#include <stdio.h>

int set_both(int *a, int *b)
{
    *a = 1;
    *b = 2;
    return *a;      /* b may point at the same int */
}

int main(void)
{
    int x = 0, y = 0;

    printf("different: %d\\n", set_both(&x, &y));
    printf("same:      %d\\n", set_both(&x, &x));
    return 0;
}
`, tryThis: ['Add `restrict` to both parameters and compile with `-O2` on your machine. The second line may now print `1`: the broken promise is undefined behaviour.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Pointers and functions get their own lessons later; this is just a preview.' },
            { t: 'example', id: 'keywords/restrict-10', edge: true, title: 'Overlapping copies', explain: '`memcpy` takes `restrict` pointers, so calling it on overlapping memory breaks the promise and is undefined. `memmove` has no `restrict` and handles overlap: shifting `abcdef` right by one gives `aabcde`.',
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
            { t: 'sub', text: 'Why a plain ++ loses updates' },
            { t: 'p', text: 'On a plain `int`, `hits++` is three machine steps: load the value into a register, add 1, store it back ([[read-modify-write]]). If two CPU cores both load `41` before either stores, both store `42`, and one increment is lost.' },
            { t: 'sub', text: 'What the compiler emits instead' },
            { t: 'p', text: 'For an `_Atomic int`, gcc on x86-64 compiles `hits++` to a single instruction, `lock add DWORD PTR hits[rip], 1`, and `atomic_fetch_add` to `lock xadd`. The `lock` prefix makes the core hold the cache line containing `hits` exclusively until the instruction finishes, so no other core can read or write it halfway. Such types are called *lock-free*: no software lock is involved.' },
            { t: 'list', items: [
              'Plain loads and stores of an aligned `int` are already indivisible on x86-64; `_Atomic` additionally stops the compiler and CPU from reordering them around other memory accesses (the default ordering is *sequentially consistent*).',
              'Types too big for one instruction, such as a 32-byte struct, fall back to a hidden lock inside the `libatomic` library (link with `-latomic`).',
              '`ATOMIC_INT_LOCK_FREE` and `atomic_is_lock_free` tell you which case you have (example below).',
            ] },
            { t: 'uses', items: [
              { icon: 'Server', title: 'Web server stats', text: 'Many worker threads count requests in one shared atomic counter.' },
              { icon: 'ToggleRight', title: 'Stop flags', text: 'One thread sets an atomic flag to tell others to finish.' },
            ] },
            { t: 'example', id: 'keywords/atomic-8', title: 'Atomic operations', explain: 'No threads here, just the operations: `++` makes it 1, `atomic_fetch_add` adds 5 and returns the old value `1`, so the final value is `6`.',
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
            { t: 'example', id: 'keywords/atomic-9', title: 'Is it lock-free?', explain: 'The macros give `2`, meaning "always lock-free", for `int` and `long long` on gcc / x86-64 Linux, and `atomic_is_lock_free` confirms it for both variables with `1`. A value of `0` would mean "never" and `1` "sometimes".',
              code: `#include <stdio.h>
#include <stdatomic.h>

int main(void)
{
    atomic_int n = 0;
    atomic_llong big = 0;

    printf("ATOMIC_INT_LOCK_FREE   = %d\\n", ATOMIC_INT_LOCK_FREE);
    printf("ATOMIC_LLONG_LOCK_FREE = %d\\n", ATOMIC_LLONG_LOCK_FREE);
    printf("n lock-free:   %d\\n", atomic_is_lock_free(&n));
    printf("big lock-free: %d\\n", atomic_is_lock_free(&big));
    return 0;
}
`, tryThis: ['Print `ATOMIC_CHAR_LOCK_FREE` and `ATOMIC_POINTER_LOCK_FREE`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Threads are an advanced topic covered much later. `_Atomic` only matters once you have them.' },
            { t: 'example', id: 'keywords/atomic-11', edge: true, title: 'compare-exchange overwrites your variable', explain: 'The first call expects `5` but finds `10`, so it fails (`ok = 0`) and *writes the real value into `expected`*. The second call now expects `10`, succeeds and stores `20`. Loops built on this rely on that update.',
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
            { t: 'sub', text: 'Where an automatic variable lives' },
            { t: 'p', text: 'The C standard does not mention a stack; this is how gcc and most compilers implement automatic variables. Each function call gets a *stack frame*: a block of memory on the stack, reserved when the function starts. gcc on x86-64 does it with one instruction such as `sub rsp, 32`, which moves the stack pointer register down 32 bytes to make room for all the locals at once. Each local is then just a fixed offset inside that block. When the function returns, the stack pointer moves back and the space is free for the next call.' },
            { t: 'list', items: [
              'Nothing is cleared, neither when the frame is reserved nor when it is released. That is why an uninitialised local holds whatever bytes the previous call left there ([[initialization]]).',
              'Each call gets its own frame, so a function that calls itself has a separate copy of every local per call.',
              'With optimisation, gcc often keeps a local only in a CPU register and never gives it a stack slot at all.',
              'Where the name can be *used* is a separate rule: [[scope]].',
            ] },
            { t: 'sub', text: 'The four storage durations' },
            { t: 'p', text: 'Every object in C has one of four *storage durations*, which decide when it is created and destroyed. The storage-class keywords choose between them.' },
            { t: 'table', head: ['Duration', 'Created', 'Destroyed', 'Where (gcc / x86-64 Linux)', 'Starts at zero?', 'Chosen by'], rows: [
              ['automatic', 'when its block is entered', 'when the block ends', 'stack frame or a register', 'no: indeterminate', 'locals by default, `auto`, `register`'],
              ['static', 'before `main` runs', 'when the program ends', '`.data` (has an initial value) or `.bss` (zero)', 'yes', 'file-scope variables, `static` ([[kw:static]]), `extern`'],
              ['thread', 'when its thread starts', 'when the thread ends', 'a per-thread block (`.tdata` / `.tbss` template)', 'yes', '`_Thread_local` ([[kw:thread-local]])'],
              ['allocated', 'when `malloc` returns', 'when `free` is called', 'the heap', 'no', 'no keyword: [[fn:malloc-free]]'],
            ] },
            { t: 'code', code: 'high addresses\n  stack     <- automatic variables (grows downward)\n   ...\n  heap      <- malloc (grows upward)\n  .bss      <- static, zero-initialised\n  .data     <- static, with an initial value\n  .rodata   <- string literals, static const data\n  .text     <- the machine code\nlow addresses', caption: 'Typical memory layout of a Linux process' },
            { t: 'example', id: 'keywords/auto-9', title: 'auto changes nothing', explain: 'Both variables behave the same: prints `a = 1, b = 2`.',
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
            { t: 'example', id: 'keywords/auto-11', edge: true, title: 'Half an initialiser', explain: 'An `auto` array with no initialiser holds garbage, but give it even one value and every remaining element is set to `0`: prints `7 0 0 0 0`. That is why `int a[100] = {0};` zeroes a whole array.',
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
            { t: 'p', text: 'These are two different jobs. Inside a function `static` changes the *storage duration*; outside it changes the *linkage*.' },
            { t: 'sub', text: 'Where a static variable lives' },
            { t: 'p', text: 'A static variable is not on the stack. The compiler gives it a fixed place in the program image (see the memory layout on [[kw:auto]]):' },
            { t: 'list', items: [
              '`static int calls = 5;` goes in `.data`. The value `5` is stored inside the executable file and copied into memory when the program is loaded, before `main` runs. No instruction ever "runs" the initialiser.',
              '`static int calls;` or `= 0` goes in `.bss`. The file only records its size; the operating system hands the program fresh pages that are already zero. That is why static variables start at `0` for free.',
              'Because the initial value is baked into the file, it must be a constant expression: `static int x = f();` is a compile error in C.',
              'A static local keeps its name local (only that function can use it), but in the object file it gets a hidden symbol such as `calls.0`.',
            ] },
            { t: 'sub', text: 'Linkage: which names the linker can see' },
            { t: 'p', text: 'Every `.c` file compiles to an object file with a *symbol table*: a list of the names it defines and uses. The linker ([[linking]]) matches names across object files. A file-scope variable or function without `static` is a **global** symbol, visible to every other file. With `static` it is a **local** symbol: the linker will not match it from other files.' },
            { t: 'table', head: ['Source line (file scope)', '`nm` shows', 'Other files can use it?'], rows: [
              ['`int count = 1;`', '`D count` (global, initialised data)', 'yes'],
              ['`static int count = 1;`', '`d count` (local)', 'no'],
              ['`int helper(void) { ... }`', '`T helper` (global, code)', 'yes'],
              ['`static int helper(void) { ... }`', '`t helper` (local)', 'no'],
            ] },
            { t: 'p', text: 'So two files may each have their own `static int count;` without clashing. Without `static` the linker reports *multiple definition of `count`*.' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Call counters', text: 'Count how often a function runs, or give out unique IDs.' },
              { icon: 'Lock', title: 'Private helpers', text: 'Hide internal functions and globals from the rest of a large program.' },
            ] },
            { t: 'example', id: 'keywords/static-11', title: 'A counter that remembers', explain: '`count` is initialised once and keeps its value, so the three calls print `1`, `2`, `3`.',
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
            { t: 'example', id: 'keywords/static-12', edge: true, title: 'Two calls, one buffer', explain: '`label` returns a pointer to its `static` buffer, so both pointers point to the same memory and the second call overwrites the first: prints `item-2 item-2`. Old library functions like `asctime` and `strtok` share this trap.',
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
            { t: 'example', id: 'keywords/static-13', edge: true, title: 'Zero without asking', explain: 'Variables with static storage are zero-initialised when you give no initialiser: arrays fill with `0`, doubles are `0.000000` and pointers are null. Local (`auto`) variables get no such guarantee.',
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
            { t: 'sub', text: 'What the compiler and linker do' },
            { t: 'p', text: 'The difference between a declaration and a definition is explained in [[declaration-vs-definition]]. Here is what `extern` causes, step by step:' },
            { t: 'table', head: ['Step', 'What happens'], rows: [
              ['compile `main.c`', '`extern int verbose;` reserves no memory. Each use becomes an instruction with a blank address and a note (*relocation*) saying "fill in the address of `verbose`". `nm main.o` lists `U verbose`: undefined.'],
              ['compile `config.c`', '`int verbose = 1;` puts 4 bytes in `.data`. `nm config.o` lists `D verbose`: defined here.'],
              ['link', 'The linker ([[linking]]) matches `U verbose` with `D verbose`, decides the final address and patches every blank.'],
              ['run', 'Both files read and write the same 4 bytes.'],
            ] },
            { t: 'list', items: [
              'No file defines it: the linker fails with *undefined reference to `verbose`*.',
              'Two files define it: *multiple definition of `verbose`*. Since gcc 10 this also happens for two uninitialised `int verbose;` in different files (the default is `-fno-common`).',
              'Functions are `extern` by default, so `extern int f(void);` and `int f(void);` mean the same.',
              'A `static` name cannot be reached with `extern` from another file ([[kw:static]]).',
            ] },
            { t: 'uses', items: [
              { icon: 'Settings', title: 'Shared settings', text: 'A global setting defined in one file and read by many.' },
              { icon: 'FileText', title: 'Header files', text: 'Headers declare library variables like `extern FILE *stdout;`.' },
            ] },
            { t: 'example', id: 'keywords/extern-7', title: 'Declare first, define later', explain: '`main` uses `limit` before its definition at the bottom of the file. The `extern` declaration makes that legal. Prints `limit = 42`.',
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
            { t: 'example', id: 'keywords/extern-9', edge: true, title: 'The same global, declared four times', explain: 'At file scope, `int count;` without an initialiser is a *tentative definition*. Repeating it is legal, and they all merge with the one real definition `int count = 3;`. Prints `count = 3`.',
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
            { t: 'example', id: 'keywords/extern-10', edge: true, title: 'Reaching a hidden global', explain: 'The local `total` hides the global one. Inside the inner block, `extern int total;` refers to the file-scope variable again: prints `global: 100` then `local: 5`.',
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
            { t: 'sub', text: 'History: why it existed' },
            { t: 'p', text: 'A CPU register is a tiny storage slot inside the processor; x86-64 has 16 general ones. Reading a register is far faster than reading memory. Compilers of the 1970s were simple and kept every variable in memory, so the programmer marked the busiest few with `register` to tell the compiler which ones deserved a register.' },
            { t: 'sub', text: 'What the compiler does today' },
            { t: 'p', text: 'Modern compilers run a *register allocator* that studies the whole function and decides, at every point, which values live in registers. It does this better than a hand-written hint. With optimisation on, gcc ignores `register` for placement. C++17 removed the keyword; C still accepts it.' },
            { t: 'p', text: 'One rule is still enforced at compile time: you may not take the address of a `register` variable with `&` (gcc: *address of register variable requested*). That holds even if the compiler actually keeps it in memory.' },
            { t: 'example', id: 'keywords/register-7', title: 'A register loop counter', explain: 'Adds 1 to 100 with a `register` counter. Prints `sum = 5050`, same as without the keyword.',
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
            { t: 'example', id: 'keywords/register-9', edge: true, title: 'The only storage class a parameter may have', explain: 'You cannot write `static` or `extern` on a parameter, but `register` is allowed. `sizeof` still works on a `register` variable; only `&` is forbidden. Prints `twice(21) = 42` and `4`.',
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
            { t: 'sub', text: 'Where each copy lives' },
            { t: 'p', text: 'A *thread* is a separate path of execution inside one program, with its own stack. On gcc / x86-64 Linux, thread-local variables are kept in a per-thread block:' },
            { t: 'list', items: [
              'The compiler puts the initial values in a template: `.tdata` for variables with an initial value, `.tbss` for zero ones (like `.data` and `.bss` for statics, see [[kw:auto]]).',
              'When a thread starts, the C library (glibc) allocates a block for it and copies the template in.',
              'The CPU register `fs` points at the current thread\'s block. An access compiles to one instruction such as `mov eax, DWORD PTR fs:calls@tpoff`: the same code reaches a different copy depending on which thread runs it.',
              'The block is freed when the thread ends. A pointer to another thread\'s copy is invalid after that.',
            ] },
            { t: 'p', text: 'Like a static variable, its initialiser must be a constant expression, and it starts at zero if none is given. Inside a function it must also be `static` or `extern`, since an automatic variable already belongs to one call of one thread.' },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Error codes', text: '`errno` is thread-local, so one thread\'s error never overwrites another\'s.' },
              { icon: 'Server', title: 'Per-thread caches', text: 'Each worker keeps its own scratch buffer without locking.' },
            ] },
            { t: 'example', id: 'keywords/thread-local-7', title: 'A per-thread counter', explain: 'With only the main thread, it acts like a static counter: prints `call 1`, `call 2`, `call 3`.',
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
            { t: 'example', id: 'keywords/thread-local-9', edge: true, title: 'Two threads, two copies', explain: 'Each thread increments `counter` three times, and each sees only its own copy, so both report `3`. The main thread\'s copy was never touched and is still `0`.',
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
            { t: 'sub', text: 'What the compiler does with it' },
            { t: 'list', items: [
              'It records `byte` in its table of names as "another name for `unsigned char`". No memory is reserved and no code is generated.',
              'From then on `byte` and `unsigned char` are the **same type**: no conversion, no warning when you mix them, identical machine code. Even `_Generic` cannot tell them apart (example below).',
              'Unlike `#define`, it is handled by the compiler, not the preprocessor, and it names a whole type. That is why `const` applies to the whole alias in the pointer edge case below.',
              'A typedef name follows the same [[scope]] rules as a variable: one declared inside a function is unknown outside it.',
            ] },
            { t: 'p', text: 'The standard library uses typedefs to hide platform differences: `size_t` ([[size-t]]) is `unsigned long` on x86-64 Linux, and `int32_t` ([[exact-width-types]]) is `int`. Your code uses the portable name; each platform\'s headers pick the real type.' },
            { t: 'uses', items: [
              { icon: 'Tags', title: 'Readable names', text: '`size_t`, `int32_t` and `FILE` are all typedefs from the standard library.' },
              { icon: 'Boxes', title: 'Struct shorthand', text: 'Write `Point p;` instead of `struct Point p;`.' },
            ] },
            { t: 'example', id: 'keywords/typedef-6', title: 'Naming a type', explain: '`byte` is just another name for `unsigned char`, so it is `1` byte and `200` fits.',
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
            { t: 'example', id: 'keywords/typedef-7', title: 'A new name, not a new type', explain: '`_Generic` picks a branch by type. A `byte` variable matches the `unsigned char` branch exactly like an `unsigned char` variable does: both lines print `unsigned char`.',
              code: `#include <stdio.h>

typedef unsigned char byte;

#define TYPE(x) _Generic((x),           \\
    unsigned char: "unsigned char",     \\
    default: "something else")

int main(void)
{
    byte b = 7;
    unsigned char u = 7;

    printf("byte b          -> %s\\n", TYPE(b));
    printf("unsigned char u -> %s\\n", TYPE(u));
    return 0;
}
`, tryThis: ['Add a line `byte: "byte",` to the macro and read the error: two branches for the same type.'] },
            { t: 'example', id: 'keywords/typedef-8', edge: true, title: 'A typedef for an array', explain: '`Vec3` names the type "array of 3 int", so `sizeof(Vec3)` is `12` and `v` is a real array. Passed to a function it still decays to a pointer like any array.',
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
            { t: 'example', id: 'keywords/typedef-9', edge: true, title: 'const and a pointer typedef', explain: 'With `typedef char *str;`, `const str s` means `char *const s` (a const *pointer*), not `const char *`. So changing `s[0]` is allowed and `cat` becomes `bat`; only `s = other;` is rejected.',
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
            { t: 'sub', text: 'What the compiler turns it into' },
            { t: 'p', text: 'The CPU has no `if` instruction. It has *compare* instructions, which set flag bits inside the CPU, and *conditional jumps*, which jump to another address only when a flag says so. Every `if` becomes a compare plus a conditional jump. Real gcc 13 `-O2` output for `if (t > 30) f();`:' },
            { t: 'code', code: 'g:\n    cmp  edi, 30      ; compare t with 30, set the flags\n    jg   .L16         ; greater? jump to the body\n    ret               ; not greater: skip it\n.L16:\n    jmp  f            ; the body: call f', caption: 't arrives in register edi; f is reached by a jump because it is the last thing g does' },
            { t: 'list', items: [
              'The condition may be any number or pointer; "true" means "not equal to 0" ([[truthiness]]). A comparison like `t > 30` gives `1` or `0` ([[comparison-results]]), but inside an `if` the compiler skips making that number and jumps on the flags directly.',
              '`&&` and `||` become one compare-and-jump per operand, which is why the right side may never run (edge case below).',
              'A modern CPU guesses which way each jump will go before the compare finishes (*branch prediction*). A wrong guess costs roughly 15 to 20 cycles, so for tiny bodies gcc sometimes avoids the jump with a *conditional move* (`cmov`).',
            ] },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'Input checks', text: 'Reject an age below 0 or a missing file name.' },
              { icon: 'Thermometer', title: 'Thresholds', text: 'Turn on a fan when the temperature goes above a limit.' },
            ] },
            { t: 'example', id: 'keywords/if-7', title: 'Checking a value', explain: 'Reads a temperature (default input `31`; `&temp` is the address of `temp`, see [[memory-addresses]]). Only the first condition is true, so only `It is hot` prints.', stdin: '31',
              code: `#include <stdio.h>

int main(void)
{
    int temp;

    if (scanf("%d", &temp) != 1)
        return 1;
    if (temp > 30)
        printf("It is hot\\n");
    if (temp < 0)
        printf("It is freezing\\n");
    return 0;
}
`, tryThis: ['Change the input to `-5`.', 'Try `15`: neither condition is true, so nothing prints.', 'Try `30`. Is 30 greater than 30?'] },
            { t: 'note', tone: 'warn', title: '= is not ==', text: '`if (x = 5)` assigns 5 and is always true. To compare, write `if (x == 5)`.' },
            { t: 'example', id: 'keywords/if-9', edge: true, title: 'Is an empty string true?', explain: '`if` tests for non-zero. `-1` is true. A pointer to `""` is true because the pointer is not null, even though the string is empty; its first character `\'\\0\'` is false, and so is `0.0`.',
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
            { t: 'example', id: 'keywords/if-10', edge: true, title: 'Does the right side even run?', explain: '`&&` stops at the first false operand and `||` at the first true one, so `check B` and `check D` never run. This is why `if (n != 0 && total / n > 5)` is safe.',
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
            { t: 'sub', text: 'What the compiler generates' },
            { t: 'p', text: 'An `if`/`else` needs two jumps ([[kw:if]] shows the first kind): a conditional jump over the `if` body to the `else` part, and an unconditional jump at the end of the `if` body over the `else` part. So exactly one of the two bodies runs.' },
            { t: 'code', code: '    cmp  score, 80\n    jl   .Lelse        ; less than 80: go to the else part\n    call puts("A")     ; the if body\n    jmp  .Lend         ; skip the else part\n.Lelse:\n    call puts("B")     ; the else body\n.Lend:', caption: 'if (score >= 80) puts("A"); else puts("B");  simplified x86-64' },
            { t: 'p', text: 'An `else if` chain is just an `else` whose body is another `if`. The tests run one after another, so the last branch pays for every compare before it. Put the most common case first, or use a `switch` for many values of one integer ([[kw:switch]]).' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Grading', text: 'Turn a score into a grade with an `else if` chain.' },
              { icon: 'Banknote', title: 'Pricing tiers', text: 'Pick a discount based on how much was spent.' },
            ] },
            { t: 'example', id: 'keywords/else-7', title: 'Grade from score', explain: '72 is not >= 80 but is >= 60, so it prints `Grade: B`.',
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
            { t: 'example', id: 'keywords/else-9', edge: true, title: 'The dangling else', explain: 'An `else` belongs to the *nearest* unmatched `if`. In the comment version the `else` looks like it belongs to `if (a)`, but it pairs with `if (b)` (gcc warns *suggest explicit braces*). Since `a` is 0, nothing prints except `end`; the braces in the code show how the compiler really reads it.',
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
            { t: 'example', id: 'keywords/else-10', edge: true, title: 'Order matters in else-if', explain: 'The tests run top to bottom and the first true one wins. `95 >= 60` is true, so it prints `Grade: B` and never reaches the `>= 80` test. Put the strictest test first.',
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
            { t: 'example', id: 'keywords/switch-3', title: 'Day name', explain: 'Reads a day number (default input `3`). Execution jumps to `case 3`, prints `Wednesday`, and `break` leaves the switch.', stdin: '3',
              code: `#include <stdio.h>

int main(void)
{
    int day;

    if (scanf("%d", &day) != 1)
        return 1;
    switch (day) {
    case 1: printf("Monday\\n"); break;
    case 2: printf("Tuesday\\n"); break;
    case 3: printf("Wednesday\\n"); break;
    default: printf("Another day\\n"); break;
    }
    return 0;
}
`, tryThis: ['Type `9` as the input.', 'Type `-1`. It is handled like 9: the bounds check below catches both.', 'Remove the `break` after Wednesday and see what happens.'] },
            { t: 'sub', text: 'What the compiler does' },
            { t: 'p', text: 'The value in parentheses is computed once and promoted like any arithmetic operand ([[integer-promotion]]); each `case` value is converted to that type. Then gcc chooses one of two strategies:' },
            { t: 'table', head: ['Strategy', 'When gcc uses it', 'Cost at run time'], rows: [
              ['**Jump table**: an array of code addresses, indexed by the value', 'several cases whose values are close together, like 1 to 5', 'one bounds check and one indirect jump, however many cases there are'],
              ['**Compare chain**: a series of compare-and-jump, sometimes arranged as a binary search', 'few cases, or values far apart, like 1, 1000 and 50000', 'grows with the number of cases'],
            ] },
            { t: 'code', code: '; switch (d) { case 1: f1(); break; ... case 5: f5(); break; }\n    cmp  edi, 5\n    ja   .Lend                ; above 5, or negative (seen as unsigned): no case\n    movsx rax, [table + rdi*4] ; fetch the entry for d\n    add  rax, table\n    jmp  rax                  ; jump straight to that case\ntable: .Lend, .Lcase1, .Lcase2, .Lcase3, .Lcase4, .Lcase5', caption: 'gcc 13 -O2, simplified. Entry 0 points at the end because there is no case 0.' },
            { t: 'p', text: 'This explains the rules: case values must be integer constants known while compiling ([[kw:case]]), and two equal case values are an error because one table slot cannot point to two places. `break` is a jump to the end ([[kw:break]]).' },
            { t: 'note', tone: 'info', title: 'More later', text: '`switch` gets its own lesson later in the course.' },
            { t: 'example', id: 'keywords/switch-10', edge: true, title: 'Fall-through on purpose', explain: 'There are no `break`s, so starting at `case 2` runs every case below it: prints `2 1 liftoff`. The `/* fall through */` comments tell gcc (`-Wimplicit-fallthrough`) the missing `break` is intended.',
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
            { t: 'example', id: 'keywords/switch-11', edge: true, title: 'case labels inside a loop', explain: 'This is *Duff\'s device*: the `switch` jumps into the middle of a `do-while`. `5 % 4` is 1, so the first pass prints one star from `case 1`, then the loop runs one more full pass of four: `*****`.',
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
            { t: 'sub', text: 'What a case label is' },
            { t: 'p', text: 'A `case` label generates no code. It only names an address inside the switch body: the jump table or compare chain ([[kw:switch]]) jumps there, and from that point the statements simply run in order. Nothing stops at the next label, so without `break` execution runs on into the next case (*fall-through*).' },
            { t: 'p', text: 'The value must be an *integer constant expression*: literals, character constants, `enum` constants, `sizeof`, and arithmetic on them. The compiler needs the number while it builds the table. A `const int` variable does not qualify in C ([[kw:const]]).' },
            { t: 'example', id: 'keywords/case-5', title: 'Grouping cases', explain: 'Vowels share one block. `\'e\'` matches `case \'e\'`, so it prints `e is a vowel`.',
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
            { t: 'example', id: 'keywords/case-7', edge: true, title: 'case 65 or case \'A\'?', explain: 'A character literal is just an `int` constant, so `case 65:` matches `\'A\'`: prints `matched 65`. Writing both `case 65:` and `case \'A\':` in one switch is a *duplicate case value* error.',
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
            { t: 'example', id: 'keywords/case-8', edge: true, title: 'A case label made of sizeof', explain: 'A case label can be any *integer constant expression*: literals, `sizeof`, arithmetic, enum constants. Here `n` is 4, which equals `sizeof(int)`, so it prints `int`. A `const int` variable is *not* allowed.',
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
            { t: 'p', text: 'In the generated code ([[kw:switch]]), `default` is the target used when the bounds check or the last compare fails. With no `default`, that target is the end of the switch, so nothing runs. When you switch on an `enum`, leaving out `default` lets gcc warn (`-Wswitch`, part of `-Wall`) about enum values that have no case.' },
            { t: 'example', id: 'keywords/default-3', title: 'Unknown command', explain: '`\'x\'` matches no case, so it prints `Unknown command: x`.',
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
            { t: 'example', id: 'keywords/default-5', edge: true, title: 'default written first', explain: 'Position does not matter: `default` runs only when no `case` matches. Here `case 2` matches even though `default` is first, so it prints `two`.',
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
            { t: 'example', id: 'keywords/default-6', edge: true, title: 'default can fall through too', explain: '`default` is a label like any other. With no `break`, `n = 9` jumps to `default`, prints `unknown`, then falls into `case 3` and also prints `three`.',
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
            { t: 'sub', text: 'What it becomes' },
            { t: 'p', text: 'A `for` loop is a `while` loop ([[kw:while]]) with its parts gathered on one line. The compiler treats `for (init; cond; step) body` as:' },
            { t: 'code', code: '{\n    init;\n    while (cond) {\n        body;\n        step;     /* continue jumps here */\n    }\n}' },
            { t: 'p', text: 'In machine code every loop is a conditional jump *backwards*. gcc typically emits: run `init`; test once and skip the loop if false; then body, step, and a compare that jumps back to the body while the condition holds. A variable declared in `init` exists only inside the loop ([[scope]]).' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Walking arrays', text: 'Visit every element of an array by index.' },
              { icon: 'FileImage', title: 'Image processing', text: 'Two nested `for` loops visit every pixel row by row.' },
            ] },
            { t: 'example', id: 'keywords/for-7', title: 'Times table', explain: 'Counts `i` from 1 to 5 and prints `7 x i`, ending with `7 x 5 = 35`.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 1; i <= 5; i++)
        printf("7 x %d = %d\\n", i, 7 * i);
    return 0;
}
`, tryThis: ['Count down from 5 to 1 with `i--`.'] },
            { t: 'note', tone: 'info', title: 'More later', text: 'Loops get their own lesson later in the course.' },
            { t: 'example', id: 'keywords/for-9', edge: true, title: 'Counting down with unsigned', explain: '`i <= 3` looks like it is always true while counting down, yet the loop stops after `0`: `i--` wraps to `4294967295`, which is greater than 3. The classic `i >= 0` with an unsigned `i` never stops (gcc warns).',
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
            { t: 'example', id: 'keywords/for-10', edge: true, title: 'A float counter that misses its target', explain: '`x` never equals exactly `1.0f`: after ten steps of `0.1f` it is about `1.0000001`, so the `!=` test never fails. Only the `steps < 20` guard stops it, at `steps = 20` with `x = 2.0000002`. Count with an `int` and compute the float from it.',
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
            { t: 'sub', text: 'What the compiler generates' },
            { t: 'p', text: 'The condition is tested like an `if` condition ([[truthiness]]). gcc places one test before the loop and a second at the bottom of the body, which jumps back while the condition is still true:' },
            { t: 'code', code: '    cmp  n, 1\n    jle  .Ldone       ; false from the start: skip the loop\n.Ltop:\n    ...body...\n    cmp  n, 1\n    jg   .Ltop        ; still true: jump back\n.Ldone:', caption: 'while (n > 1) { body }  simplified x86-64' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Reading input', text: 'Keep reading lines while there is more data.' },
              { icon: 'Gamepad2', title: 'Game loop', text: 'Keep drawing frames while the game is running.' },
            ] },
            { t: 'example', id: 'keywords/while-6', title: 'Halving', explain: 'Halves `n` while it is above 1: prints `100 50 25 12 6 3 1`.',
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
            { t: 'example', id: 'keywords/while-8', edge: true, title: 'What is i after the loop?', explain: 'The test `i++ < 3` runs one more time than the body: when it finally fails (3 < 3), the `++` still happens. The body runs 3 times but `i` ends at `4`.',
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
            { t: 'example', id: 'keywords/while-9', edge: true, title: 'Halving a double until it is zero', explain: 'Halving 1.0 does not stop at the smallest normal double (about 2^-1022): tiny *subnormal* numbers continue down to 2^-1074, and the next halving rounds to `0`. That takes `1075` iterations.',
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
            { t: 'p', text: 'For the CPU this is the simplest loop: the body, then one compare and a conditional jump back to the top. There is no test before the first pass, which is exactly why the body always runs once. Compare the two tests a `while` loop needs ([[kw:while]]).' },
            { t: 'code', code: '.Ltop:\n    ...body...\n    cmp  n, 3\n    jl   .Ltop        ; n < 3: go round again', caption: 'do { body } while (n < 3);  simplified x86-64' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Ask again', text: 'Show a prompt, then repeat it while the answer is invalid.' },
              { icon: 'Workflow', title: 'Retry', text: 'Try an operation, then retry while it keeps failing.' },
            ] },
            { t: 'example', id: 'keywords/do-5', title: 'Runs at least once', explain: 'The condition `n < 3` is false from the start, yet the body still runs once and prints `n = 10`.',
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
            { t: 'example', id: 'keywords/do-7', edge: true, title: 'Where does continue go in a do-while?', explain: '`continue` jumps to the *condition*, not back to the top of the body. The condition is `0` (false), so the loop ends after one pass: prints `n = 1`, and `never` is skipped.',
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
            { t: 'example', id: 'keywords/do-8', edge: true, title: 'Why macros use do { } while (0)', explain: 'The macro body runs exactly once and needs a `;` after it, so `SWAP(a, b);` works like a normal statement, even before an `else`. With plain `{ }` the extra `;` would end the `if` and the `else` would not compile.',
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
            { t: 'p', text: 'Inside, `break` is a single unconditional jump (`jmp`) to the first instruction after the loop or `switch`. Nothing else happens: the space for the loop\'s local variables was reserved in the stack frame when the function started ([[kw:auto]]), so there is nothing to clean up.' },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Searching', text: 'Stop scanning once the item you want is found.' },
              { icon: 'ToggleRight', title: 'switch cases', text: 'End each `case` so it does not fall into the next one.' },
            ] },
            { t: 'example', id: 'keywords/break-4', title: 'Stop at the first match', explain: 'Searches for the first number divisible by 7 from 20 upward. Prints `checking 20` and `checking 21`, then `found 21` and stops.',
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
            { t: 'example', id: 'keywords/break-6', edge: true, title: 'break leaves only one loop', explain: '`break` exits the *innermost* loop only. Each row stops at `j == 2`, but the outer loop keeps going: prints `0 1` three times.',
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
            { t: 'example', id: 'keywords/break-7', edge: true, title: 'break inside a switch inside a loop', explain: 'The `break` after `case \'q\'` only leaves the `switch`, not the `while`, so the loop keeps reading and every command is printed. Use a flag, `return` or `goto` to actually stop.',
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
            { t: 'p', text: 'Like `break`, it compiles to one unconditional `jmp`; only the target differs:' },
            { t: 'table', head: ['Loop', '`continue` jumps to'], rows: [
              ['`for`', 'the step (`i++`), then the test'],
              ['`while`', 'the test at the top'],
              ['`do ... while`', 'the test at the bottom (see the edge case on [[kw:do]])'],
            ] },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Skipping comments', text: 'Ignore lines that start with `#` while reading a config file.' },
              { icon: 'ShieldCheck', title: 'Filtering bad data', text: 'Skip invalid readings and process the rest.' },
            ] },
            { t: 'example', id: 'keywords/continue-5', title: 'Odd numbers only', explain: 'Even numbers hit `continue` and are skipped, so it prints `1 3 5 7 9`.',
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
            { t: 'example', id: 'keywords/continue-7', edge: true, title: 'continue inside a switch', explain: 'Unlike `break`, `continue` ignores the `switch` and applies to the enclosing loop. Pass 1 hits `continue` and skips its `end of pass` line; pass 2 hits `break`, which only leaves the switch.',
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
            { t: 'example', id: 'keywords/continue-8', edge: true, title: 'A while loop that is safe to continue', explain: 'Because `i` is updated in the condition `i++ < 5`, `continue` cannot skip the update and loop forever. Prints `1 2 4 5`: only `3` is skipped.',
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
            { t: 'sub', text: 'What it compiles to' },
            { t: 'p', text: '`goto label;` becomes exactly one unconditional `jmp` to the address of `label:`. The compiler builds `if`, loops, `break` and `continue` out of such jumps itself; `goto` lets you write one by hand.' },
            { t: 'list', items: [
              'Labels have *function scope*: you can jump forward or backward anywhere in the same function, never into another function.',
              'Labels have their own name space, separate from variables (edge case below).',
              'Jumping forward past a declaration skips its initialiser: the variable exists but its value is indeterminate ([[initialization]]).',
              'Jumping into the scope of a variable-length array is a compile error, because its size would never have been computed.',
            ] },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Error cleanup', text: 'The Linux kernel uses `goto` to undo setup steps in reverse when one fails.' },
              { icon: 'Workflow', title: 'Leaving nested loops', text: '`break` exits one loop; `goto` can leave several at once.' },
            ] },
            { t: 'example', id: 'keywords/goto-6', title: 'Leaving nested loops', explain: 'Searches a grid for a pair whose product is 12. The first match is `3 x 4`, then `goto` leaves both loops at once.',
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
            { t: 'example', id: 'keywords/goto-8', edge: true, title: 'Cleanup in reverse order', explain: 'The common real-world `goto`: when step C fails, jump to labels that undo only what succeeded, in reverse order. Prints `open A`, `open B`, `C failed`, `close B`, `close A`, and the exit status is `1`.',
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
            { t: 'example', id: 'keywords/goto-9', edge: true, title: 'A label and a variable with the same name', explain: 'Labels live in their own namespace, so the label `done` does not clash with the variable `done`. The backward `goto again` acts like a loop: prints `done = 3`.',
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
            { t: 'sub', text: 'What happens at run time' },
            { t: 'p', text: 'On x86-64 Linux the rules for calls come from the *System V ABI*, an agreement all compilers follow so their code can call each other. For `return x * x;`:' },
            { t: 'table', head: ['Step', 'What happens'], rows: [
              ['1', 'The expression is evaluated and converted to the function\'s return type (edge case below).'],
              ['2', 'The result is put in a register: `eax` / `rax` for integers and pointers, `xmm0` for `float` and `double`.'],
              ['3', 'The function\'s stack frame is released, so its local variables are gone ([[kw:auto]]).'],
              ['4', '`ret` pops the *return address*, which the caller\'s `call` instruction pushed, and jumps there.'],
              ['5', 'The caller reads the result from `eax` or `xmm0`.'],
            ] },
            { t: 'code', code: 'square:\n    imul edi, edi     ; x arrived in edi: x * x\n    mov  eax, edi     ; the result goes in eax\n    ret               ; back to the caller', caption: 'Real gcc 13 -O2 output' },
            { t: 'p', text: 'Returning from `main` hands the value to the C library\'s startup code, which passes it to `exit`: it becomes the [[exit-status]]. Reaching the closing `}` of `main` returns `0` automatically. Reaching the end of any other non-`void` function and then using its result is undefined behaviour.' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Exit codes', text: 'Scripts check a program\'s return value to see if it failed.' },
              { icon: 'ShieldCheck', title: 'Early exit', text: 'Return right away when input is invalid.' },
            ] },
            { t: 'example', id: 'keywords/return-8', title: 'Returning a value', explain: '`bigger` returns the larger argument. Prints `bigger(3, 8) = 8`.',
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
            { t: 'example', id: 'keywords/return-10', edge: true, title: 'main returns 300', explain: 'The value `main` returns becomes the exit status, but Linux keeps only the low 8 bits ([[exit-status]]). `300` is reported as `44` (300 - 256).',
              code: `#include <stdio.h>

int main(void)
{
    int status = 300;

    printf("returning %d\\n", status);
    return status;
}
`, tryThis: ['Return `-1`. What status does the shell see?'] },
            { t: 'example', id: 'keywords/return-11', edge: true, title: 'Returning the wrong type', explain: '`return` converts the value to the function\'s return type, silently: `7.9` becomes `7` (truncated, not rounded) and `-1` in an `unsigned` function becomes `4294967295`.',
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
            { t: 'sub', text: 'How the compiler lays it out' },
            { t: 'p', text: 'A struct is one block of bytes. The compiler gives every member a fixed *offset*, its distance in bytes from the start, in the order you wrote them. Each member must start at an address that is a multiple of its alignment ([[kw:alignof]]; addresses are explained in [[memory-addresses]]), so the compiler inserts unused *padding* bytes where needed. For `struct Loose { char a; int b; char c; }` on x86-64:' },
            { t: 'table', head: ['Offset', 'Contents'], rows: [
              ['0', '`a` (1 byte)'],
              ['1 to 3', 'padding, so that `b` starts at a multiple of 4'],
              ['4 to 7', '`b` (4 bytes)'],
              ['8', '`c` (1 byte)'],
              ['9 to 11', 'padding, so the size (12) is a multiple of 4 and each element of an array of `Loose` stays aligned'],
            ] },
            { t: 'p', text: 'Reaching a member costs nothing extra: `p.b` compiles to "the address of `p` plus 4", a number fixed at compile time. Assigning one struct to another copies all its bytes, padding included.' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Records', text: 'A student with a name, ID and grade kept together.' },
              { icon: 'Network', title: 'File and packet formats', text: 'Network headers and file headers are described as structs.' },
            ] },
            { t: 'example', id: 'keywords/struct-7', title: 'A point in 2D', explain: 'Creates a point, moves it right by 2, and prints `(5, 4)`.',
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
            { t: 'example', id: 'keywords/struct-9', edge: true, title: 'Bigger than the sum of its parts', explain: '`char + int + char` is 6 bytes of data, yet `sizeof` is `12`: the compiler pads after `a` so `b` starts at offset `4`, and pads the end. Grouping the small members together shrinks it to `8`.',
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
            { t: 'example', id: 'keywords/struct-10', edge: true, title: 'Copying an array with =', explain: 'Arrays cannot be assigned, but a struct holding an array can: `b = a` copies all members, including every element. Changing `a` afterwards leaves `b` as `Ann`. (`a == b` is still not allowed for structs.)',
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
            { t: 'sub', text: 'How the members share bytes' },
            { t: 'p', text: 'Every member of a union sits at offset `0`. The size is that of the largest member, rounded up to a multiple of the strictest member alignment (compare the struct layout on [[kw:struct]]). Writing a member stores its bytes; reading a *different* member reinterprets those same bytes as the other type. What you then see depends on how each type is encoded ([[ieee754]], [[twos-complement]]) and on the byte order ([[endianness]]).' },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Variant values', text: 'A spreadsheet cell that holds a number *or* text, not both.' },
              { icon: 'MemoryStick', title: 'Saving memory', text: 'Embedded code reuses one buffer for different message types.' },
            ] },
            { t: 'example', id: 'keywords/union-5', title: 'Shared memory', explain: 'The union is `8` bytes (the size of `double`), not 4 + 8. After storing `d`, it prints `d = 2.5`; `i` is no longer valid.',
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
            { t: 'example', id: 'keywords/union-7', edge: true, title: 'Looking at a float\'s bits', explain: 'Writing one member and reading another reinterprets the bytes, and C (unlike C++) defines this. `1.0f` is stored as `0x3F800000`; `-1.0f` only flips the top (sign) bit: `0xBF800000`.',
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
            { t: 'example', id: 'keywords/union-8', edge: true, title: 'Which byte comes first?', explain: 'Reading an integer as bytes reveals the machine\'s byte order ([[endianness]]). x86-64 is little-endian: the lowest byte `44` is stored first, so it prints `44 33 22 11`.',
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
            { t: 'sub', text: 'What the compiler does' },
            { t: 'list', items: [
              'Each enumerator (`RED`, `GREEN`, ...) is a named constant of type `int`, not a variable: it takes no memory, and the compiler writes its number wherever you use the name. Its value must fit in an `int`.',
              'Because enumerators are integer constant expressions, they work where variables cannot: `case` labels, array sizes, `_Static_assert`. That makes `enum` the usual way to name integer constants in C (compare [[kw:const]]).',
              'The enum *type* (`enum Light`) is an integer type chosen by the compiler. gcc uses `unsigned int` when no value is negative and `int` otherwise; both are 4 bytes.',
              'Nothing checks that a variable of the enum type holds one of the listed values (edge case below).',
            ] },
            { t: 'uses', items: [
              { icon: 'TrafficCone', title: 'States', text: 'Traffic light colours or game states like MENU, PLAYING, PAUSED.' },
              { icon: 'Globe', title: 'Status codes', text: 'Name HTTP or error codes instead of using magic numbers.' },
            ] },
            { t: 'example', id: 'keywords/enum-5', title: 'Named constants', explain: '`RED`, `YELLOW`, `GREEN` are 0, 1, 2. `NOT_FOUND` was set to 404.',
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
            { t: 'example', id: 'keywords/enum-7', edge: true, title: 'Counting resumes after an explicit value', explain: 'Each enumerator without a value is the previous one plus 1. After `B = 10`, `C` is `11`; after `D = 5`, `E` is `6`. Duplicates are allowed: `F` and `B` are both `10`.',
              code: `#include <stdio.h>

enum { A, B = 10, C, D = 5, E, F = 10 };

int main(void)
{
    printf("A=%d B=%d C=%d\\n", A, B, C);
    printf("D=%d E=%d F=%d\\n", D, E, F);
    return 0;
}
`, tryThis: ['Add `G = -1, H` and print `H`.'] },
            { t: 'example', id: 'keywords/enum-8', edge: true, title: 'An enum holding 42', explain: 'C does not check enum values: an `enum Color` is just an integer type, so storing `42` compiles and prints `42`. Here it is `4` bytes, like `int`.',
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
            { t: 'p', text: '`sizeof` looks like a function but is an operator. It tells you how many bytes a type or variable occupies. What sizes the types have, and why, is explained in [[sizeof]]; this page covers the rules of the keyword itself.' },
            { t: 'code', code: 'sizeof(int)        /* type: parentheses needed */\nsizeof x           /* variable: optional */\nsizeof arr / sizeof arr[0]   /* number of array elements */' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Allocating memory', text: '`malloc(n * sizeof(int))` asks for room for n ints.' },
              { icon: 'ListOrdered', title: 'Array length', text: 'Divide the array size by one element\'s size to count elements.' },
            ] },
            { t: 'example', id: 'keywords/sizeof-3', title: 'Sizes and array length', explain: 'On this machine `char` is 1, `int` 4, `double` 8. The array holds 5 ints (20 bytes), so its length is `5`.',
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
            { t: 'sub', text: 'Rules of the keyword' },
            { t: 'list', items: [
              '**Compile time.** The compiler replaces `sizeof(int)` with the number `4` before any code runs. The result is an integer constant expression, so it can be a `case` label, an array size or part of `_Static_assert`.',
              '**The operand is not evaluated.** Only its type matters, so `sizeof(i++)` does not change `i` and `sizeof(f())` does not call `f`. The one exception is a variable-length array, whose size exists only at run time (both edge cases below).',
              '**The result is a `size_t`**, an unsigned integer type ([[size-t]]). Print it with `%zu`, not `%d`.',
              '**Parentheses** are required around a type name, `sizeof(int)`, and optional around an expression, `sizeof x`. It binds tighter than `+`: `sizeof x + 1` means `(sizeof x) + 1`.',
              '**Not allowed on** a function, an incomplete type (a struct declared but not yet defined) or a bit-field. `sizeof(void)` is invalid too; gcc accepts it as an extension ([[kw:void]]).',
            ] },
            { t: 'example', id: 'keywords/sizeof-6', edge: true, title: 'Does sizeof(i++) increment i?', explain: 'No. `sizeof` only looks at the *type* of its operand, which is known at compile time, so `i++` is never run: `i` is still `5`, and the result is `4`.',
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
            { t: 'example', id: 'keywords/sizeof-7', edge: true, title: 'The one time sizeof does run', explain: 'For a variable-length array type the size is only known at run time, so the operand *is* evaluated: `sizeof(int[n++])` gives `12` and `n` becomes `4`. `sizeof v` is also computed at run time.',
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
            { t: 'sub', text: 'What the compiler does' },
            { t: 'p', text: 'A normal call costs several instructions: put the arguments in registers, `call` (push the return address and jump), run the body, `ret` ([[kw:return]]). *Inlining* copies the body into the caller instead, so none of that happens. Better still, the copy is optimised together with the caller: `square(7)` becomes the constant `49` at compile time.' },
            { t: 'list', items: [
              'The keyword is only a hint. At `-O0` gcc inlines nothing; at `-O2` it inlines small `static` functions with or without `inline`, and may refuse large ones even when marked.',
              'A plain `inline` definition (no `static`, no `extern`) is an *inline definition*: the compiler may use it for inlining but emits **no** symbol for the linker. If any call is not inlined, as at `-O0`, the linker finds no `square` and reports *undefined reference* ([[linking]]).',
              '`static inline` avoids this: each file that needs a real copy gets its own private one, which is why such functions are safe in headers.',
              'The other fix: keep the plain `inline` definition in the header and write `extern inline int square(int x);` in exactly one `.c` file, which then provides the single external copy.',
            ] },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Tiny hot helpers', text: 'Small functions like `min`, `max` or `clamp` called millions of times.' },
              { icon: 'FileText', title: 'Header utilities', text: '`static inline` functions can live in headers without linker clashes.' },
            ] },
            { t: 'example', id: 'keywords/inline-6', title: 'An inline helper', explain: 'Calls a small inline function: prints `square(7) = 49`.',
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
            { t: 'example', id: 'keywords/inline-8', edge: true, title: 'Macro vs inline on 3 + 1', explain: 'The macro pastes text, so `SQUARE(3 + 1)` becomes `3 + 1 * 3 + 1` = `7`. The inline function receives the value `4` and returns `16`. Same speed, no surprises.',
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
            { t: 'example', id: 'keywords/inline-9', edge: true, title: 'Can an inline function call itself?', explain: 'Yes. `inline` is only a hint, so a recursive inline function is legal; the compiler simply cannot paste it in forever. Prints `5! = 120`.',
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
            { t: 'sub', text: 'Compile time and run time' },
            { t: 'list', items: [
              'At compile time the compiler knows that code after a call to the function can never run. It may drop that code and skip preparing for a return, and it does not warn about a missing `return` after such a call.',
              'It checks the function body: if the end can be reached, gcc warns *\'noreturn\' function does return*.',
              'At run time nothing is checked. If such a function returns anyway, the behaviour is undefined: the caller has no code ready to continue.',
              'Standard functions declared this way: `exit`, `_Exit`, `quick_exit` and `abort` ([[fn:exit-atexit]]), `longjmp` and `thrd_exit`.',
            ] },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Fatal errors', text: 'A `die()` helper that prints a message and exits.' },
              { icon: 'Server', title: 'Main loops', text: 'A server or firmware loop that runs forever.' },
            ] },
            { t: 'example', id: 'keywords/noreturn-5', title: 'A function that ends the program', explain: 'Prints `Starting`, then `finish` prints `Done` and calls `exit`. The last `printf` in `main` never runs.',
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
            { t: 'example', id: 'keywords/noreturn-7', edge: true, title: 'exit still runs cleanup', explain: '`die` never returns, but `exit` still runs functions registered with `atexit` and flushes output: prints `working`, `giving up`, `cleanup`, and the exit status is `3`.',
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
            { t: 'sub', text: 'Why alignment matters' },
            { t: 'p', text: 'The CPU does not fetch memory byte by byte but in 64-byte *cache lines*. A 4-byte `int` at an address that is a multiple of 4 always lies inside one line; a misaligned one may straddle two and need two fetches. x86-64 tolerates misaligned data (a little slower), some other CPUs fault on it, and some x86-64 vector instructions such as `movaps` require 16-byte alignment. How addresses work: [[memory-addresses]].' },
            { t: 'sub', text: 'What the compiler does' },
            { t: 'list', items: [
              'For a static variable it emits an assembler directive such as `.align 16`, so the variable is placed at a multiple of 16 in `.data` or `.bss`.',
              'For a local, it relies on the x86-64 ABI rule that the stack pointer is 16-byte aligned at every call; for larger alignments it rounds the stack pointer down, e.g. `and rsp, -64`.',
              'In a struct it adds padding before the member, and the alignment of the whole struct grows (edge case below).',
              'All of this is decided at compile time; the program contains no alignment checks.',
            ] },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'SIMD maths', text: 'Vector instructions need data aligned to 16 or 32 bytes.' },
              { icon: 'MemoryStick', title: 'Cache lines', text: 'Aligning to 64 bytes keeps hot data in one cache line.' },
            ] },
            { t: 'example', id: 'keywords/alignas-7', title: 'Checking alignment', explain: 'The address of `buf` divided by 16 leaves remainder `0`, so it prints `aligned to 16: yes`.',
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
            { t: 'example', id: 'keywords/alignas-9', edge: true, title: 'One aligned member, a much bigger struct', explain: '`_Alignas(16)` on `x` pushes it to offset `16`, and the whole struct must then be a multiple of 16: `32` bytes for 5 bytes of data.',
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
            { t: 'p', text: 'Like `sizeof` ([[kw:sizeof]]), `_Alignof` is answered by the compiler: the result is a constant of type `size_t` and nothing runs at run time. The values come from the platform ABI. On gcc / x86-64 Linux every basic type is aligned to its size, except `long double` (16 bytes, alignment 16). `malloc` returns memory aligned for any basic type: `_Alignof(max_align_t)` from `<stddef.h>`, which is 16 here. What alignment is for: [[kw:alignas]].' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Custom allocators', text: 'Memory pools round addresses up to the alignment each type needs.' },
              { icon: 'Boxes', title: 'Struct layout', text: 'Explains the padding bytes inside structs.' },
            ] },
            { t: 'example', id: 'keywords/alignof-4', title: 'Alignment of basic types', explain: 'On this machine: `char` 1, `short` 2, `int` 4, `double` 8. Usually equal to the size for basic types.',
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
            { t: 'example', id: 'keywords/alignof-5', edge: true, title: 'A 100-byte array aligned to 1', explain: 'Alignment comes from the element type, not the size: `char[100]` only needs alignment `1`. A struct takes the alignment of its strictest member, so `{char; double;}` has alignment `8` and size `16`.',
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
            { t: 'sub', text: 'Everything happens at compile time' },
            { t: 'list', items: [
              'The compiler works out the type of the controlling expression after the usual adjustments: `const` and `volatile` are dropped and an array becomes a pointer.',
              'It picks the association with that exact type, or `default` if none matches. No match and no `default` is a compile error, and so are two associations for the same type (a typedef name counts as the same type, see [[kw:typedef]]).',
              'Only the chosen expression remains in the program. The controlling expression is never evaluated (edge case below).',
              'C keeps no type information at run time, so `_Generic` cannot inspect a value while the program runs. It is a compile-time choice, like `sizeof`.',
            ] },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Type-generic maths', text: '`<tgmath.h>` uses it so `sqrt` works on float, double and complex.' },
              { icon: 'Terminal', title: 'Auto print formats', text: 'Pick `%d` or `%f` automatically from the argument type.' },
            ] },
            { t: 'example', id: 'keywords/generic-5', title: 'Naming a type', explain: 'The macro picks a string by type: `42` is `int`, `3.5` is `double`, `\'A\'` is `int` in C, and `2.0f` matches `default` (`other`).',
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
            { t: 'note', tone: 'info', title: 'Character literals', text: 'In C, `\'A\'` has type `int`, not `char`, which is why it matches `int` ([[char-is-a-number]]).' },
            { t: 'example', id: 'keywords/generic-7', edge: true, title: 'A char that turns into an int', explain: 'A `char` *variable* does match `char`, but any arithmetic promotes it ([[integer-promotion]]): `c + 1` and even `+c` are `int`. Plain `\'x\'` is `int` from the start.',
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
            { t: 'example', id: 'keywords/generic-8', edge: true, title: 'The expression that is never run', explain: 'Like `sizeof`, `_Generic` only looks at the type of its controlling expression, so `i++` never runs and `i` stays `0`. Qualifiers are dropped too: a `const int` matches `int`.',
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
            { t: 'sub', text: 'Compile time versus assert' },
            { t: 'p', text: 'The compiler evaluates the condition, which must be an integer constant expression: literals, `sizeof`, `enum` constants, not variables. If it is `0`, compilation stops with your message; otherwise the declaration vanishes and leaves no code. Compare `assert` from `<assert.h>` ([[fn:assert]]):' },
            { t: 'table', head: ['', '`_Static_assert`', '`assert`'], rows: [
              ['checked', 'while compiling', 'while running, each time that line is reached'],
              ['condition', 'constant expressions only', 'any expression'],
              ['on failure', 'the build stops', 'prints a message and aborts the program'],
              ['cost in the program', 'none', 'one test per check (removed with `-DNDEBUG`)'],
            ] },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'Portability checks', text: 'Refuse to build on a platform where a type has the wrong size.' },
              { icon: 'Network', title: 'Binary formats', text: 'Ensure a packet struct is exactly the size the protocol expects.' },
            ] },
            { t: 'example', id: 'keywords/static-assert-6', title: 'Compile-time checks', explain: 'Both conditions are true on this machine, so the program compiles and prints `checks passed`.',
              code: `#include <stdio.h>

_Static_assert(sizeof(int) == 4, "int must be 4 bytes");
_Static_assert(sizeof(char) == 1, "char is always 1 byte");

int main(void)
{
    printf("checks passed\\n");
    return 0;
}
`, tryThis: ['Change `4` to `8` and read the compiler error.'] },
            { t: 'example', id: 'keywords/static-assert-7', edge: true, title: '_Static_assert in odd places', explain: '`_Static_assert` is a declaration, so it may appear inside a struct and inside a function body, not only at file scope. Everything is checked at compile time; the program just prints `ok`.',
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
            { t: 'example', id: 'keywords/static-assert-8', edge: true, title: 'Keeping a table in sync with an enum', explain: 'Adding a colour to the enum without adding its name would make `names[c]` read past the array. The assert compares the table length with `COLOR_COUNT` and stops the build if they ever differ.',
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
