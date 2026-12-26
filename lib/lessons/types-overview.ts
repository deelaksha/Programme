import type { Lesson } from '../lessons';
import { typesOverviewAssessment } from '../assessments/types-overview';

export const lesson: Lesson = {
    id: 'types-overview',
    group: 'Data representation',
    title: 'Data types overview',
    icon: 'Boxes',
    color: '#0ca678',
    tagline: 'Why C needs types, how their sizes and ranges are decided, and how to check them.',
    minutes: 15,
    keyPoints: [
      "Memory is only bytes. A type tells the compiler **how many bytes** a value uses, **how to read its bits** and **which machine instructions** to use on it.",
      "The same 4 bytes read as `int` and as `float` give completely different numbers.",
      "The C standard sets only **minimum** sizes; the compiler and platform pick the real ones (LP64 on Linux/macOS, LLP64 on 64-bit Windows).",
      "N bits give 2^N values: unsigned 0 to 2^N − 1, signed −2^(N−1) to 2^(N−1) − 1.",
      "`sizeof` is a compile-time operator that gives a size in bytes as a `size_t`, printed with `%zu`.",
      "`<limits.h>` and `<float.h>` give the exact ranges your compiler uses, such as `INT_MAX`.",
    ],
    blocks: [
      { t: 'p', text: 'A **data type** is attached to every variable and every value in C. The previous lesson showed that memory holds nothing but bytes ([[bits-bytes]]). This lesson explains what a type adds to those bytes, how big each type is and why, and how to ask your compiler for the exact numbers.' },
      { t: 'code', caption: 'Declaring variables: type, then name', code: `int    age    = 21;
double price  = 9.99;
char   grade  = 'A';` },

      { t: 'h', slug: 'why-types-exist', text: 'Why types exist', id: 'why-types' },
      { t: 'p', text: 'Look at four bytes in memory: `40 49 0F DB` (in hex, [[hexadecimal]]). What number is that? There is no answer until you know the type. Memory does not record what a byte "means"; only the program knows. A type supplies three facts the compiler needs:' },
      { t: 'list', items: [
        '**How many bytes.** `char` is 1 byte, `int` 4, `double` 8 (on gcc / x86-64). The compiler reserves that many consecutive bytes and reads or writes exactly that many ([[memory-addresses]]).',
        '**How to interpret the bits.** Integer types read the bits as a binary number ([[unsigned-representation]], [[twos-complement]] for negatives). `float` and `double` split them into sign, exponent and fraction ([[ieee754]]).',
        '**Which operations and instructions.** `a + b` on two `int`s becomes an integer add in the CPU\'s general registers; on two `double`s it becomes `addsd` in the floating-point (XMM) registers. `7 / 2` is 3 for ints but 3.5 for doubles ([[integer-division]]).',
      ] },
      { t: 'p', text: 'The type is used only at **compile time**. The compiled program contains no type labels: just instructions that already "know" how many bytes to move and which unit of the CPU to use. That is why getting the type right matters: if you tell the compiler the wrong type, it will happily read the bytes the wrong way.' },
      { t: 'example', id: 'types-overview-6', title: 'Same bits, different types', stdin: '40490fdb',
        explain: 'The program reads one 32-bit pattern in hex and copies its 4 bytes, unchanged, into an `int` and a `float` (with `memcpy`, [[fn:memcpy-memmove]]). As an integer, `0x40490FDB` is 1078530011. As a float, the same bits are 3.14159274: the closest float to π.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    unsigned int bits;
    if (scanf("%x", &bits) != 1)            // a 32-bit pattern in hex
        return 1;

    int   i;
    float f;
    memcpy(&i, &bits, sizeof i);            // same 4 bytes, read as int
    memcpy(&f, &bits, sizeof f);            // same 4 bytes, read as float

    printf("bits          : 0x%08X\\n", bits);
    printf("as unsigned   : %u\\n", bits);
    printf("as int        : %d\\n", i);
    printf("as float      : %.9g\\n", f);
    return 0;
}
`, tryThis: ['Try 3f800000: as a float it is exactly 1, as an int over a billion.', 'Try c0490fdb: only the top bit changed. The int becomes negative and the float becomes -π.', 'Try ffffffff: unsigned 4294967295, int -1, and a float that is not a number at all (printed as -nan, see [[inf-nan]]).'] },
      { t: 'example', id: 'types-overview-7', title: 'Same operator, different instruction', stdin: '7 2',
        explain: 'The `/` in both lines is the same symbol, but the types make the compiler emit different instructions: integer division throws the fraction away (`7 / 2 = 3`), floating-point division keeps it (`7 / 2 = 3.5`).',
        code: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2 || b == 0) {
        printf("Enter two integers, the second not 0.\\n");
        return 1;
    }
    double x = a, y = b;                    // the same values, as doubles

    printf("int    : %d / %d = %d\\n", a, b, a / b);
    printf("double : %g / %g = %g\\n", x, y, x / y);
    return 0;
}
`, tryThis: ['Try 10 3 and 1 4.', 'Try -7 2. Where does the int result round to? (See [[integer-division]].)'] },

      { t: 'h', slug: 'the-family-tree', text: 'The family tree' },
      { t: 'p', text: 'C\'s basic types fall into a few families. Each card links to the lesson about that family.' },
      { t: 'visual', name: 'family' },

      { t: 'h', slug: 'how-size-and-range-are-decided', text: 'How size and range are decided', id: 'size-and-range' },
      { t: 'sub', text: 'The standard sets minimums' },
      { t: 'p', text: 'C runs on everything from 8-bit microcontrollers to 64-bit servers, so the standard does not fix most sizes. It only guarantees minimums and an order:' },
      { t: 'table', head: ['Type', 'Guaranteed by C', 'gcc / x86-64 Linux'], rows: [
        ['`char`', 'exactly 1 byte, at least 8 bits', '8 bits'],
        ['`short`', 'at least 16 bits', '16 bits'],
        ['`int`', 'at least 16 bits', '32 bits'],
        ['`long`', 'at least 32 bits', '64 bits'],
        ['`long long`', 'at least 64 bits', '64 bits'],
        ['order', '`short` ≤ `int` ≤ `long` ≤ `long long`', '–'],
      ] },
      { t: 'sub', text: 'The platform picks the real sizes' },
      { t: 'p', text: 'The real sizes are chosen by the compiler together with the operating system, written down in a document called the **ABI** so that all programs and libraries on that system agree. The common choices have names, called **data models**:' },
      { t: 'table', head: ['Data model', '`int`', '`long`', 'address', 'Used by'], rows: [
        ['ILP32', '32', '32', '32', '32-bit Linux and Windows'],
        ['**LP64**', '32', '**64**', '64', '64-bit Linux, macOS, BSD (this site)'],
        ['**LLP64**', '32', '**32**', '64', '64-bit Windows'],
      ] },
      { t: 'p', text: 'So `long` is 8 bytes on Linux but 4 bytes on Windows. Code that needs an exact size uses the [[exact-width-types]] instead.' },
      { t: 'sub', text: 'Range follows from size' },
      { t: 'p', text: 'Once the number of bits N is known, the range follows from counting patterns: N bits give 2^N patterns ([[bits-bytes]]). An **unsigned** type uses them for 0 to 2^N − 1 ([[unsigned-representation]]). A **signed** type gives half to negatives: −2^(N−1) to 2^(N−1) − 1 ([[twos-complement]]). For 8 bits: 0 to 255, or −128 to 127. Choose a bit count and signedness below to see the derivation and the matching C types and macros.' },
      { t: 'visual', name: 'rangeBuilder' },

      { t: 'h', slug: 'how-big-is-each-type', text: 'How big is each type?' },
      { t: 'p', text: 'Each square is one byte (8 bits). Sizes are for 64-bit Linux (LP64), which is what runs your code here.' },
      { t: 'visual', name: 'intInspector' },
      { t: 'visual', name: 'sizes' },

      { t: 'h', slug: 'complete-reference-table', text: 'Complete reference table' },
      { t: 'table', head: ['Type', 'Bytes*', 'Range (typical)', 'printf'], rows: [
        ['[[type:char|char]]', '1', '-128 to 127 (or 0 to 255)', '`%c` / `%d`'],
        ['[[type:signed-char|signed char]]', '1', '-128 to 127', '`%hhd`'],
        ['[[type:unsigned-char|unsigned char]]', '1', '0 to 255', '`%hhu`'],
        ['[[type:short|short]]', '2', '-32,768 to 32,767', '`%hd`'],
        ['[[type:unsigned-short|unsigned short]]', '2', '0 to 65,535', '`%hu`'],
        ['[[type:int|int]]', '4', '-2,147,483,648 to 2,147,483,647', '`%d`'],
        ['[[type:unsigned-int|unsigned int]]', '4', '0 to 4,294,967,295', '`%u`'],
        ['[[type:long|long]]', '8', 'about ±9.22 × 10¹⁸', '`%ld`'],
        ['[[type:unsigned-long|unsigned long]]', '8', '0 to about 1.84 × 10¹⁹', '`%lu`'],
        ['[[type:long-long|long long]]', '8', 'about ±9.22 × 10¹⁸', '`%lld`'],
        ['[[type:unsigned-long-long|unsigned long long]]', '8', '0 to about 1.84 × 10¹⁹', '`%llu`'],
        ['[[type:float|float]]', '4', '±3.4 × 10³⁸, ~7 digits', '`%f`'],
        ['[[type:double|double]]', '8', '±1.7 × 10³⁰⁸, ~15 digits', '`%f` / `%lf`'],
        ['[[type:long-double|long double]]', '16', '±1.1 × 10⁴⁹³², ~18 digits', '`%Lf`'],
        ['[[type:_bool|_Bool]] / [[type:bool|bool]]', '1', '0 or 1', '`%d`'],
        ['`float _Complex`', '8', 'two floats (real, imaginary)', 'via `crealf`/`cimagf`'],
        ['`double _Complex`', '16', 'two doubles', 'via `creal`/`cimag`'],
        ['[[void-type|void]]', '–', 'no value', '–'],
      ] },
      { t: 'note', tone: 'info', title: '*Sizes are for gcc on 64-bit Linux', text: 'Other platforms may differ, for example `long` is 4 bytes on 64-bit Windows. See [[size-and-range]] for why, and check with [[sizeof]].' },

      { t: 'h', slug: 'sizeof-ask-the-compiler', text: 'sizeof: ask the compiler', id: 'sizeof' },
      { t: 'p', text: '`sizeof` gives the number of bytes a type or a value occupies. It looks like a function but is an **operator**, built into the language, and it is worked out by the compiler: in the finished program `sizeof(int)` is simply the constant 4. It costs nothing at run time.' },
      { t: 'list', items: [
        '`sizeof(type)`: parentheses are required around a type name, e.g. `sizeof(long)`.',
        '`sizeof x` or `sizeof(x)`: for a variable or expression the parentheses are optional. It measures the **type** of the expression, so `sizeof(x + 1.0)` is 8 because `x + 1.0` is a `double`.',
        'The unit is bytes, and `sizeof(char)` is 1 by definition.',
        'The expression is **not evaluated**: only its type is used.',
        'The result has type `size_t`, an unsigned type big enough for any object size ([[size-t]]), printed with `%zu` ([[fmt:zu]]).',
      ] },
      { t: 'example', id: 'types-overview-31', title: 'Ask the machine: sizeof', explain: 'On gcc / x86-64 Linux this prints 1, 2, 4, 8, 8, 4, 8, 16 and 1.',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    printf("char        : %zu byte\\n",  sizeof(char));
    printf("short       : %zu bytes\\n", sizeof(short));
    printf("int         : %zu bytes\\n", sizeof(int));
    printf("long        : %zu bytes\\n", sizeof(long));
    printf("long long   : %zu bytes\\n", sizeof(long long));
    printf("float       : %zu bytes\\n", sizeof(float));
    printf("double      : %zu bytes\\n", sizeof(double));
    printf("long double : %zu bytes\\n", sizeof(long double));
    printf("bool        : %zu byte\\n",  sizeof(bool));
    return 0;
}
`, tryThis: ['Add a line for unsigned int. Is it different from int?', 'Declare int x; and print sizeof x (no parentheses needed for variables).'] },
      { t: 'example', id: 'types-overview-32', edge: true, title: 'sizeof does not run its operand', explain: 'Predict `x` first. `sizeof(x++)` only asks for the type of `x++` (int, 4 bytes); the increment is never executed, so `x` stays 5. `sizeof(x + 1.0)` is 8 because adding a `double` makes the whole expression a `double`.',
        code: `#include <stdio.h>

int main(void)
{
    int x = 5;
    size_t s = sizeof(x++);                 // x++ is NOT executed

    printf("s = %zu, x = %d\\n", s, x);
    printf("sizeof(x + 1.0) = %zu\\n", sizeof(x + 1.0));
    return 0;
}
`, tryThis: ['Change x + 1.0 to x + 1 and x + 1.0f.'] },

      { t: 'h', slug: 'exact-limits-limits-h-and-float-h', text: 'Exact limits: <limits.h> and <float.h>', id: 'limits-h' },
      { t: 'p', text: 'Because sizes vary, the exact ranges vary too. Instead of memorising them, include `<limits.h>` ([[hdr:limits-h]]) and use its **macros**: names that the preprocessor replaces with numbers before compilation ([[include-directive]]).' },
      { t: 'table', head: ['Macro', 'Meaning', 'gcc / x86-64 Linux'], rows: [
        ['`CHAR_BIT`', 'bits in a byte', '8'],
        ['`SCHAR_MIN` / `SCHAR_MAX`', '`signed char` range', '-128 / 127'],
        ['`UCHAR_MAX`', '`unsigned char` maximum', '255'],
        ['`CHAR_MIN` / `CHAR_MAX`', 'plain `char` range ([[char-signedness]])', '-128 / 127'],
        ['`SHRT_MIN` / `SHRT_MAX` / `USHRT_MAX`', '`short` ranges', '-32768 / 32767 / 65535'],
        ['`INT_MIN` / `INT_MAX` / `UINT_MAX`', '`int` ranges', '-2147483648 / 2147483647 / 4294967295'],
        ['`LONG_MIN` / `LONG_MAX` / `ULONG_MAX`', '`long` ranges', '±9.22 × 10¹⁸ / 1.84 × 10¹⁹'],
        ['`LLONG_MIN` / `LLONG_MAX` / `ULLONG_MAX`', '`long long` ranges', 'same as `long` here'],
      ] },
      { t: 'sub', text: 'Where the numbers come from' },
      { t: 'p', text: '`<limits.h>` is an ordinary text file shipped with the compiler. Whoever ports the compiler to a platform writes in the values that match its sizes. With gcc, `INT_MAX` is defined as `__INT_MAX__`, a name gcc itself predefines as `0x7fffffff`. You can see this with the preprocessor:' },
      { t: 'code', caption: 'Ask gcc for the macro definitions', code: `$ echo '#include <limits.h>' | gcc -dM -E - | grep -w INT_MAX
#define INT_MAX __INT_MAX__
$ gcc -dM -E - < /dev/null | grep -w __INT_MAX__
#define __INT_MAX__ 0x7fffffff` },
      { t: 'p', text: '`<float.h>` does the same for floating-point types: `FLT_MAX`, `DBL_MAX`, the smallest values, and how many decimal digits are reliable (`FLT_DIG`, `DBL_DIG`, see [[float-precision]]).' },
      { t: 'example', id: 'types-overview-40', title: 'Exact limits from <limits.h> and <float.h>', explain: 'Each macro is already a constant of the right type, so it is printed with the matching specifier (`%d`, `%u`, `%ld`, `%lld`, `%e`).',
        code: `#include <stdio.h>
#include <limits.h>
#include <float.h>

int main(void)
{
    printf("CHAR_BIT = %d\\n", CHAR_BIT);
    printf("CHAR  : %d to %d\\n", CHAR_MIN, CHAR_MAX);
    printf("SHORT : %d to %d\\n", SHRT_MIN, SHRT_MAX);
    printf("INT   : %d to %d\\n", INT_MIN, INT_MAX);
    printf("UINT  : 0 to %u\\n", UINT_MAX);
    printf("LONG  : %ld to %ld\\n", LONG_MIN, LONG_MAX);
    printf("LLONG : %lld to %lld\\n", LLONG_MIN, LLONG_MAX);
    printf("FLT_MAX = %e\\n", FLT_MAX);
    printf("DBL_MAX = %e\\n", DBL_MAX);
    return 0;
}
`, tryThis: ['Add lines for UCHAR_MAX and ULLONG_MAX (printed with %d and %llu).'] },

      { t: 'h', slug: 'format-specifiers-at-a-glance', text: 'Format specifiers at a glance' },
      { t: 'p', text: 'Every `%` code must match the type of the value passed. Each specifier has its own page; this table is only an index.' },
      { t: 'table', head: ['Type', 'printf', 'scanf', 'Details'], rows: [
        ['`int`', '`%d` `%i`', '`%d`', '[[fmt:d-i]]'],
        ['`unsigned int`', '`%u`', '`%u`', '[[fmt:u]]'],
        ['`long` / `long long`', '`%ld` / `%lld`', 'same', '[[fmt:ld-lld]]'],
        ['`short` / `signed char`', '`%hd` / `%hhd`', 'same', '[[fmt:hd-hhd]]'],
        ['`size_t`', '`%zu`', '`%zu`', '[[fmt:zu]]'],
        ['`char` as a character', '`%c`', '`%c`', '[[fmt:c]]'],
        ['string', '`%s`', '`%s`', '[[fmt:s]]'],
        ['`float` / `double`', '`%f`', '`%f` / `%lf`', '[[fmt:f]]'],
        ['`long double`', '`%Lf`', '`%Lf`', '[[fmt:lf-long-double]]'],
        ['scientific / shortest', '`%e` / `%g`', 'same', '[[fmt:e]], [[fmt:g]]'],
        ['hex / octal', '`%x` `%X` / `%o`', 'same', '[[fmt:x]], [[fmt:o]]'],
        ['address', '`%p`', '–', '[[fmt:p]]'],
        ['width, `-`, `0`, `+`, `.N`', '`%5d` `%-5d` `%05d` `%+d` `%.2f`', '–', '[[fmt:width]], [[fmt:left-align]], [[fmt:zero-pad]], [[fmt:plus-sign]], [[fmt:precision]]'],
      ] },
      { t: 'p', text: 'How `printf` reads the format string is explained in [[format-string]]; why `scanf` needs `&x` and `%lf` for a `double` is on [[fn:scanf]].' },

      { t: 'h', slug: 'beyond-the-basic-types', text: 'Beyond the basic types' },
      { t: 'p', text: 'Everything above is a **basic** (built-in) type. C also lets you build new types out of them. You will meet each of these later; for now it is enough to recognise them.' },
      { t: 'table', head: ['Kind', 'Example', 'What it is'], rows: [
        ['Array', '`int marks[5];`', 'Several values of one type, side by side in memory'],
        ['String', '`char name[] = "Ann";`', 'A `char` array that ends with `\'\\0\'`'],
        ['Pointer', '`int *p = &x;`', 'Holds the memory address of another value'],
        ['Structure', '`struct point { int x, y; };`', 'Groups values of different types under one name'],
        ['Union', '`union num { int i; float f; };`', 'Members share the same memory; one used at a time'],
        ['Enumeration', '`enum color { RED, GREEN };`', 'Named integer constants ([[kw:enum]])'],
        ['Function type', '`int (*op)(int, int);`', 'The type of a function, used through pointers'],
      ] },

      ...typesOverviewAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Cpu", "title": "Microcontrollers", "text": "An Arduino Uno has only 2 KB of RAM. Choosing `char` instead of `double` for 500 readings saves 3.5 KB, more than the chip has."}, {"icon": "Gamepad2", "title": "Games and graphics", "text": "Game engines store positions as `float` (4 bytes) rather than `double` so millions of vertices fit in GPU memory."}, {"icon": "FlaskConical", "title": "Science and engineering", "text": "Weather and physics simulations use `double` because small rounding errors grow over millions of steps."}, {"icon": "FileImage", "title": "File formats", "text": "A file written on Linux with a `long` field cannot be read back on Windows with a `long`: 8 bytes versus 4. Formats such as PNG define every field by exact size instead."}] },
      { t: 'example', id: 'types-overview-50', title: "Memory budget for a sensor log", stdin: '10000', explain: "The same 10,000 readings need very different amounts of memory depending on the type you pick: 80000, 40000, 20000 and 10000 bytes.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned long readings;                // e.g. one reading per second
    if (scanf("%lu", &readings) != 1)
        return 1;

    printf("Storing %lu temperature readings:\\n", readings);
    printf("  as double : %8zu bytes\\n", readings * sizeof(double));
    printf("  as float  : %8zu bytes\\n", readings * sizeof(float));
    printf("  as short  : %8zu bytes (tenths of a degree)\\n", readings * sizeof(short));
    printf("  as char   : %8zu bytes (whole degrees only)\\n", readings * sizeof(char));
    return 0;
}
`, tryThis: ['Try 86400 (one day of readings) and 2000 (the Arduino case).'] },
    ],
  };
