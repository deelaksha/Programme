import type { Block } from '../lessons';

export const typesOverviewAssessment: Block[] = [
  { t: 'h', slug: 'types-overview-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can ask the compiler for sizes with `sizeof`, read exact ranges from `<limits.h>` and print both with the right specifier. Each exercise is graded by compiling and running your program and comparing what it prints with the expected output.' },

  { t: 'exercise', id: 'asm-types-overview-ex-sizeof-table', kind: 'complete', level: 'easy', title: 'Complete a sizeof table for the integer types',
    task: 'The program prints the size of `char` and `short`. Add the three missing lines so that, on x86-64 Linux with gcc, it prints exactly:\n`char      : 1`\n`short     : 2`\n`int       : 4`\n`long      : 8`\n`long long : 8`\nUse `sizeof` and `%zu`; do not type the numbers yourself.',
    starter: `#include <stdio.h>

int main(void)
{
    printf("char      : %zu\\n", sizeof(char));
    printf("short     : %zu\\n", sizeof(short));
    // TODO: the same for int, long and long long
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    printf("char      : %zu\\n", sizeof(char));
    printf("short     : %zu\\n", sizeof(short));
    printf("int       : %zu\\n", sizeof(int));
    printf("long      : %zu\\n", sizeof(long));
    printf("long long : %zu\\n", sizeof(long long));
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'sizeof\\s*\\(\\s*int\\s*\\)', message: 'Print the size of `int` with `sizeof(int)`, not a typed number.' },
      { pattern: 'sizeof\\s*\\(\\s*long\\s*\\)', message: 'Print the size of `long` with `sizeof(long)`.' },
      { pattern: 'sizeof\\s*\\(\\s*long\\s+long\\s*\\)', message: 'Print the size of `long long` with `sizeof(long long)`.' },
      { pattern: '%zu', message: 'Print `sizeof` results with `%zu` (they have type `size_t`).', min: 5 },
    ],
    hints: ['Copy the `short` line and change the type name inside `sizeof( )`.', 'A type name needs parentheses: `sizeof(long long)`. Keep the labels padded exactly as shown.'],
    explain: '`sizeof(type)` is replaced by the compiler with the size in bytes, a `size_t`, which `%zu` prints. On LP64 Linux `long` and `long long` are both 8 bytes.' },

  { t: 'exercise', id: 'asm-types-overview-ex-fix-specifiers', kind: 'fix', level: 'easy', title: 'Fix the printf specifiers for sizeof and LONG_MAX',
    task: 'This program should print, on x86-64 Linux with gcc:\n`int  : 4 bytes, max 2147483647`\n`long : 8 bytes, max 9223372036854775807`\nbut the second maximum comes out as `-1`, and gcc prints several `-Wformat` warnings. Fix the format specifiers so the program prints the right values with no warnings.',
    starter: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("int  : %d bytes, max %d\\n", sizeof(int), INT_MAX);
    printf("long : %d bytes, max %d\\n", sizeof(long), LONG_MAX);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("int  : %zu bytes, max %d\\n", sizeof(int), INT_MAX);
    printf("long : %zu bytes, max %ld\\n", sizeof(long), LONG_MAX);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: '\\bINT_MAX\\b', message: 'Keep printing `INT_MAX` itself.' },
      { pattern: '\\bLONG_MAX\\b', message: 'Keep printing `LONG_MAX` itself.' },
      { pattern: 'sizeof\\s*\\(\\s*long\\s*\\)', message: 'Keep `sizeof(long)`.' },
    ],
    noWarnings: true,
    hints: ['Read gcc\'s warnings: each one names the specifier and the type of the argument it got.', '`sizeof` gives a `size_t` (`%zu`), and `LONG_MAX` is a `long` (`%ld`). `INT_MAX` is an `int`, so its `%d` is already right.'],
    explain: '`printf` reads each argument according to its specifier. `%d` reads only an `int`, so the 8-byte `LONG_MAX` was printed from the wrong bits; `%ld` and `%zu` match the real types, and the warnings go away.' },

  { t: 'exercise', id: 'asm-types-overview-ex-bits', kind: 'modify', level: 'medium', title: 'Report type sizes in bits instead of bytes',
    task: 'The program reports sizes in bytes. Change it to report them in **bits**, using `CHAR_BIT` from `<limits.h>` (the number of bits in a byte) instead of the number 8. On x86-64 Linux with gcc it must print:\n`char   : 8 bits`\n`int    : 32 bits`\n`long   : 64 bits`\n`double : 64 bits`',
    starter: `#include <stdio.h>

int main(void)
{
    printf("char   : %zu bytes\\n", sizeof(char));
    printf("int    : %zu bytes\\n", sizeof(int));
    printf("long   : %zu bytes\\n", sizeof(long));
    printf("double : %zu bytes\\n", sizeof(double));
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("char   : %zu bits\\n", sizeof(char) * CHAR_BIT);
    printf("int    : %zu bits\\n", sizeof(int) * CHAR_BIT);
    printf("long   : %zu bits\\n", sizeof(long) * CHAR_BIT);
    printf("double : %zu bits\\n", sizeof(double) * CHAR_BIT);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: '\\bCHAR_BIT\\b', message: 'Multiply by `CHAR_BIT`, not the number 8.', min: 4 },
      { pattern: '\\bsizeof\\b', message: 'Keep using `sizeof` for each type.', min: 4 },
    ],
    hints: ['Include `<limits.h>` to get `CHAR_BIT`.', 'Multiply each `sizeof` by `CHAR_BIT`. A `size_t` times an `int` is still a `size_t` here, so `%zu` stays correct.'],
    explain: 'Bits = bytes × bits per byte. `CHAR_BIT` is 8 on every system you are likely to use, but writing the macro says what the number means and stays correct everywhere.' },

  { t: 'exercise', id: 'asm-types-overview-ex-ranges', kind: 'write', level: 'medium', title: 'Print the integer ranges from limits.h',
    task: 'Write a program that prints these four ranges using the macros from `<limits.h>` (`SHRT_MIN`, `SHRT_MAX`, `INT_MIN`, `INT_MAX`, `LLONG_MIN`, `LLONG_MAX`, `UINT_MAX`) with the matching specifiers. On x86-64 Linux with gcc the output is:\n`short        : -32768 to 32767`\n`int          : -2147483648 to 2147483647`\n`long long    : -9223372036854775808 to 9223372036854775807`\n`unsigned int : 0 to 4294967295`',
    starter: `#include <stdio.h>

int main(void)
{
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("short        : %d to %d\\n", SHRT_MIN, SHRT_MAX);
    printf("int          : %d to %d\\n", INT_MIN, INT_MAX);
    printf("long long    : %lld to %lld\\n", LLONG_MIN, LLONG_MAX);
    printf("unsigned int : 0 to %u\\n", UINT_MAX);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: '\\bSHRT_MIN\\b', message: 'Print `SHRT_MIN` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bSHRT_MAX\\b', message: 'Print `SHRT_MAX` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bINT_MIN\\b', message: 'Print `INT_MIN` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bINT_MAX\\b', message: 'Print `INT_MAX` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bLLONG_MIN\\b', message: 'Print `LLONG_MIN` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bLLONG_MAX\\b', message: 'Print `LLONG_MAX` from `<limits.h>` instead of typing the number.' },
      { pattern: '\\bUINT_MAX\\b', message: 'Print `UINT_MAX` from `<limits.h>` instead of typing the number.' },
    ],
    hints: ['`SHRT_MIN` and `SHRT_MAX` are `int` constants, so `%d` prints them.', 'Use `%lld` for the `long long` limits and `%u` for `UINT_MAX`. gcc warns if a specifier does not match.'],
    explain: 'The macros are constants with the right type already, so each is printed with its own specifier. Using the macros instead of typed-in numbers keeps the program correct on any platform.' },

  { t: 'exercise', id: 'asm-types-overview-ex-image-memory', kind: 'write', level: 'hard', title: 'Memory needed for an image in different pixel types',
    task: 'A camera program must decide how to store an image. The starter reads the width and height in pixels (and exits with status 1 on invalid input). Add code that prints the number of pixels and how many bytes the image needs as grayscale (1 `unsigned char` per pixel), RGB (3 `unsigned char`), a `float` depth map and a `double` depth map. Use `sizeof`, not typed-in sizes. For `640 480` the output on x86-64 Linux with gcc is:\n`640 x 480 = 307200 pixels`\n`grayscale : 307200 bytes`\n`RGB       : 921600 bytes`\n`float map : 1228800 bytes`\n`double map: 2457600 bytes`',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned long width, height;
    if (scanf("%lu %lu", &width, &height) != 2)
        return 1;

    // TODO: print the pixel count and the four memory sizes
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned long width, height;
    if (scanf("%lu %lu", &width, &height) != 2)
        return 1;

    unsigned long pixels = width * height;
    printf("%lu x %lu = %lu pixels\\n", width, height, pixels);
    printf("grayscale : %zu bytes\\n", pixels * sizeof(unsigned char));
    printf("RGB       : %zu bytes\\n", pixels * 3 * sizeof(unsigned char));
    printf("float map : %zu bytes\\n", pixels * sizeof(float));
    printf("double map: %zu bytes\\n", pixels * sizeof(double));
    return 0;
}
`,
    tests: [
      { stdin: '640 480', label: 'VGA image' },
      { stdin: '1920 1080', label: 'full HD' },
      { stdin: '1 1', label: 'a single pixel' },
      { stdin: '0 100', label: 'zero width' },
      { stdin: '4000 3000', label: '12 megapixel photo' },
      { stdin: 'big', label: 'invalid input' },
    ],
    hints: ['Compute `width * height` once into an `unsigned long` and print it with `%lu`.', 'Multiplying an `unsigned long` by a `sizeof` gives a `size_t` on Linux, printed with `%zu`. RGB is `pixels * 3 * sizeof(unsigned char)`.'],
    explain: 'The type decides the bytes per pixel, so the total is pixels × `sizeof(type)`. The same 12-megapixel photo needs 12 MB as grayscale but 96 MB as a `double` map, which is why image code stores channels as `unsigned char`.' },

  { t: 'quiz', id: 'asm-types-overview-quiz', title: 'Data types overview: assessment', questions: [
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%zu %zu %zu\\n", sizeof(char), sizeof(short), sizeof(long));
    return 0;
}
`, options: ['1 2 8', '1 2 4', '8 16 64', '1 4 8'], answer: 0,
      why: '`sizeof` counts bytes. On LP64 Linux `char` is 1, `short` 2 and `long` 8 bytes.',
      wrong: ['', '`long` is 4 bytes on 64-bit Windows (LLP64), but 8 on Linux (LP64).', 'Those are the sizes in bits; `sizeof` gives bytes.', '`short` is 2 bytes, not 4.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int x = 3;
    size_t s = sizeof(x = 10);
    printf("%zu %d\\n", s, x);
    return 0;
}
`, options: ['4 3', '4 10', '10 3', '8 10'], answer: 0,
      why: 'The operand of `sizeof` is not evaluated: only its type (`int`, 4 bytes on x86-64 Linux) is used, so the assignment never happens and `x` stays 3.',
      wrong: ['', 'The assignment inside `sizeof` is never executed.', '`sizeof` gives a size in bytes, not the value of the expression.', 'An assignment to an `int` has type `int`: 4 bytes, and it does not run.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    char c = 'A';
    printf("%zu %zu\\n", sizeof c, sizeof(c + 1.0f));
    return 0;
}
`, options: ['1 4', '1 1', '1 8', '4 4'], answer: 0,
      why: '`c` is a `char` (1 byte). `c + 1.0f` has type `float`, because adding a `float` makes the whole expression a `float` (4 bytes).',
      wrong: ['', '`sizeof` measures the type of the whole expression, and `c + 1.0f` is a `float`.', '`1.0f` is a `float`, not a `double`.', '`sizeof c` is the size of the `char` variable: 1.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("%d %d %d\\n", CHAR_BIT, SCHAR_MIN, UCHAR_MAX);
    return 0;
}
`, options: ['8 -128 255', '8 -127 255', '1 -128 255', '8 -128 256'], answer: 0,
      why: 'A byte has 8 bits; 8 bits give 256 patterns: −128..127 signed and 0..255 unsigned.',
      wrong: ['', 'Two\'s complement gives one more negative value than positive: the minimum is −128.', '`CHAR_BIT` is the number of bits in a byte, not bytes in a char.', 'The largest 8-bit unsigned value is 2^8 − 1 = 255.'] },
    { q: 'Which three facts does a type give the compiler?', options: [
      'How many bytes the value uses, how to interpret its bits, and which instructions to use on it',
      'The variable\'s address, its name and its value',
      'A label stored in memory next to the value so the CPU knows what it is',
      'Only how many bytes to reserve'], answer: 0,
      why: 'See [[why-types]]: size, interpretation and operations. The type is used only at compile time.',
      wrong: ['', 'The address is chosen when memory is reserved; the type is about size and meaning.', 'Compiled programs contain no type labels: the instructions already "know" the type.', 'The type also decides how bits are read (`int` versus `float`) and which instructions run.'] },
    { q: 'A program stores a file size in a `long`. It works on 64-bit Linux but fails for 3 GB files on 64-bit Windows. Why?', options: [
      'On 64-bit Windows (LLP64) `long` is only 32 bits, so its maximum is about 2.1 billion',
      'Windows does not support `long`',
      '`long` is always 32 bits; Linux silently uses `long long` instead',
      'File sizes must be stored in `double`'], answer: 0,
      why: 'The standard only requires `long` to be at least 32 bits. Linux (LP64) chose 64, Windows (LLP64) kept 32 ([[size-and-range]]). Use `long long` for values that may pass 2 billion.',
      wrong: ['', 'Windows supports `long`; it is just 4 bytes there.', 'On Linux `long` really is 64 bits: `sizeof(long)` is 8.', 'An integer type of 64 bits holds every file size exactly; a `double` is not needed.'] },
    { q: 'What is the range of a 16-bit **signed** integer in two\'s complement?', options: ['−32768 to 32767', '−32767 to 32767', '0 to 65535', '−65536 to 65535'], answer: 0,
      why: 'N bits give −2^(N−1) to 2^(N−1) − 1. For 16 bits: −32768 to 32767.',
      wrong: ['', 'Two\'s complement has one extra negative value, so the minimum is −32768.', 'That is the unsigned range.', '16 bits give only 65536 patterns in total, not 131072.'] },
    { q: 'Which `printf` specifier matches the result of `sizeof`?', options: ['`%zu`', '`%d`', '`%lu`', '`%u`'], answer: 0,
      why: '`sizeof` gives a `size_t`, and `%zu` is its specifier on every platform ([[fmt:zu]]).',
      wrong: ['', '`%d` is for `int`; gcc warns that the argument is `long unsigned int`.', '`size_t` happens to be `unsigned long` on Linux, but not everywhere; `%zu` is always right.', '`%u` is for `unsigned int`, which is 4 bytes; `size_t` is 8 on x86-64.'] },
    { q: 'Why does `sizeof(int)` cost nothing when the program runs?', options: [
      'The compiler works it out and puts the constant 4 into the program',
      'The CPU has a special fast instruction for it',
      'It is cached after the first call',
      'It does cost time: it measures the variable in memory'], answer: 0,
      why: '`sizeof` is an operator evaluated at compile time ([[sizeof]]), so the finished program just contains the number.',
      wrong: ['', 'No instruction runs: the value is already known when compiling.', '`sizeof` is not a function and is never called.', 'Nothing is measured at run time; only the type matters.'] },
  ] },
];
