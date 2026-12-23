import type { Block } from '../lessons';

export const unsignedAssessment: Block[] = [
  { t: 'h', slug: 'unsigned-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'Check that you can use unsigned types, predict where they wrap and avoid the signed/unsigned traps. Each exercise is graded by compiling and running your program on several inputs and comparing its output with the reference solution.' },

  { t: 'exercise', id: 'asm-unsigned-max-values', kind: 'complete', level: 'easy', title: 'Print the maximum of each unsigned type',
    task: 'The program prints the largest value of four unsigned types. The first two lines are done. Complete the two TODO lines so that the output is exactly:\n`unsigned char      : 255`\n`unsigned short     : 65535`\n`unsigned int       : 4294967295`\n`unsigned long long : 18446744073709551615`',
    starter: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("unsigned char      : %d\\n", UCHAR_MAX);
    printf("unsigned short     : %d\\n", USHRT_MAX);
    // TODO: print UINT_MAX with the unsigned int specifier
    // TODO: print ULLONG_MAX with the unsigned long long specifier
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("unsigned char      : %d\\n", UCHAR_MAX);
    printf("unsigned short     : %d\\n", USHRT_MAX);
    printf("unsigned int       : %u\\n", UINT_MAX);
    printf("unsigned long long : %llu\\n", ULLONG_MAX);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: '\\bUINT_MAX\\b', message: 'Print `UINT_MAX` from `<limits.h>`.' },
      { pattern: '\\bULLONG_MAX\\b', message: 'Print `ULLONG_MAX` from `<limits.h>`.' },
    ],
    hints: ['The maxima are in `<limits.h>`: `UINT_MAX` and `ULLONG_MAX`.', '`unsigned int` is printed with `%u`, `unsigned long long` with `%llu`. With `%d` the value would be read as signed and print as -1.'],
    explain: 'Each maximum is 2^N − 1 for an N-bit type: all bits set. `%u` and `%llu` read those bits as unsigned values, so they print the full positive number.' },

  { t: 'exercise', id: 'asm-unsigned-deadline', kind: 'fix', level: 'easy', title: 'Days until a deadline with unsigned day numbers',
    task: 'The program reads two day numbers, `today` and `deadline`, and should print one line: `N days left` when the deadline is later than today, `due today` when they are equal, and `overdue by N days` when today is later. For `15 13` it prints `4294967294 days left` instead of `overdue by 2 days`. Find the error and fix it.',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned today, deadline;
    if (scanf("%u %u", &today, &deadline) != 2) {
        printf("please type two day numbers\\n");
        return 1;
    }

    if (deadline - today > 0)
        printf("%u days left\\n", deadline - today);
    else if (deadline == today)
        printf("due today\\n");
    else
        printf("overdue by %u days\\n", today - deadline);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned today, deadline;
    if (scanf("%u %u", &today, &deadline) != 2) {
        printf("please type two day numbers\\n");
        return 1;
    }

    if (deadline > today)
        printf("%u days left\\n", deadline - today);
    else if (deadline == today)
        printf("due today\\n");
    else
        printf("overdue by %u days\\n", today - deadline);
    return 0;
}
`,
    tests: [
      { stdin: '10 13\n', label: 'deadline later' },
      { stdin: '13 13\n', label: 'due today' },
      { stdin: '15 13\n', label: 'overdue' },
      { stdin: '0 4294967295\n', label: 'largest gap' },
      { stdin: 'soon\n', label: 'not a number' },
    ],
    hints: ['What is `13u - 15u`? Unsigned subtraction cannot go below 0.', 'Compare the two values directly instead of subtracting first, as in the "Is 3 - 5 greater than zero?" example.'],
    explain: 'With unsigned operands `deadline - today` wraps to a huge positive number whenever today is later, so `> 0` is true for every pair except equal days. Comparing `deadline > today` asks the real question, and each subtraction is only done when it cannot wrap.' },

  { t: 'exercise', id: 'asm-unsigned-flag-wrap', kind: 'modify', level: 'medium', title: 'Report when an unsigned sum wraps around',
    task: 'The program reads two unsigned numbers and prints their sum. Change it so that, when the true sum does not fit in an `unsigned int`, the line ends with `  (wrapped)` (two spaces first). For `4294967295 1` it must print `4294967295 + 1 = 0  (wrapped)`; for `1 2` it still prints `1 + 2 = 3`.',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned a, b;
    if (scanf("%u %u", &a, &b) != 2) {
        printf("please type two unsigned numbers\\n");
        return 1;
    }

    unsigned sum = a + b;
    printf("%u + %u = %u\\n", a, b, sum);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned a, b;
    if (scanf("%u %u", &a, &b) != 2) {
        printf("please type two unsigned numbers\\n");
        return 1;
    }

    unsigned sum = a + b;
    printf("%u + %u = %u%s\\n", a, b, sum, sum < a ? "  (wrapped)" : "");
    return 0;
}
`,
    tests: [
      { stdin: '1 2\n', label: 'small numbers' },
      { stdin: '4294967295 1\n', label: 'UINT_MAX + 1' },
      { stdin: '4000000000 500000000\n', label: 'large sum' },
      { stdin: '4294967295 0\n', label: 'largest without wrap' },
      { stdin: '0 0\n', label: 'zeros' },
      { stdin: 'x y\n', label: 'not numbers' },
    ],
    hints: ['A wrapped sum is always smaller than either operand.', 'Test `sum < a` and choose the extra text with `?:`, as in the "Detecting wrap-around" example.'],
    explain: 'Unsigned addition is reduced modulo 2^32. If the carry fell off the top, the stored sum is the true sum minus 2^32, which is less than `a`; otherwise it is at least `a`. So `sum < a` detects exactly the wrapped cases.' },

  { t: 'exercise', id: 'asm-unsigned-three-types', kind: 'write', level: 'medium', title: 'Store one int in three unsigned types',
    task: 'The starter reads an `int` `v`. Store `v` in an `unsigned char`, an `unsigned short` and an `unsigned int`, and print the three stored values, exactly like this for `300`:\n`unsigned char  : 44`\n`unsigned short : 300`\n`unsigned int   : 300`\nFor `-1` the lines show 255, 65535 and 4294967295.',
    starter: `#include <stdio.h>

int main(void)
{
    int v;
    if (scanf("%d", &v) != 1) {
        printf("not a number\\n");
        return 1;
    }

    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int v;
    if (scanf("%d", &v) != 1) {
        printf("not a number\\n");
        return 1;
    }

    unsigned char  c = (unsigned char)v;
    unsigned short s = (unsigned short)v;
    unsigned int   u = (unsigned int)v;

    printf("unsigned char  : %d\\n", c);
    printf("unsigned short : %hu\\n", s);
    printf("unsigned int   : %u\\n", u);
    return 0;
}
`,
    tests: [
      { stdin: '300\n', label: '300' },
      { stdin: '-1\n', label: '-1 becomes each maximum' },
      { stdin: '70000\n', label: 'too big for 16 bits' },
      { stdin: '255\n', label: 'largest unsigned char' },
      { stdin: '-256\n', label: 'negative multiple of 256' },
      { stdin: 'abc\n', label: 'not a number' },
    ],
    hints: ['Converting any integer to an unsigned type keeps the value modulo 2^N, where N is the number of bits: 256 for `unsigned char`, 65,536 for `unsigned short`.', 'Print the `unsigned char` with `%d` (it is promoted to `int`), the `unsigned short` with `%hu` and the `unsigned int` with `%u`.'],
    explain: 'Converting to an unsigned type is always well defined: the value is reduced modulo 2^N. 300 mod 256 is 44, 70000 mod 65,536 is 4464, and -1 becomes 2^N − 1 in each type, which is all bits set.' },

  { t: 'exercise', id: 'asm-unsigned-hex-checksum', kind: 'write', level: 'hard', title: 'Compute an Intel HEX record checksum',
    task: 'An Intel HEX file protects each record with a one-byte checksum: add all the bytes keeping only the low 8 bits, and the checksum is the byte that brings that sum to 0 (its two\'s complement). Read hexadecimal bytes such as `03 00 30 00 02 33 7A` until the input ends or something that is not hex appears, then print, for that input:\n`bytes    : 7`\n`sum      : 0xE2`\n`checksum : 0x1E`\nThe sum and checksum are printed as two upper-case hex digits. With no bytes at all, the count is 0 and both values are `0x00`.',
    starter: `#include <stdio.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned byte;
    unsigned char sum = 0;     // wraps modulo 256 by itself
    int count = 0;

    while (scanf("%x", &byte) == 1) {
        sum += byte;
        count++;
    }

    unsigned char check = (unsigned char)(0u - sum);   // two's complement of the sum

    printf("bytes    : %d\\n", count);
    printf("sum      : 0x%02X\\n", (unsigned)sum);
    printf("checksum : 0x%02X\\n", (unsigned)check);
    return 0;
}
`,
    tests: [
      { stdin: '03 00 30 00 02 33 7A\n', label: 'short record' },
      { stdin: '10 01 00 00 21 46 01 36 01 21 47 01 36 00 7E FE 09 D2 19 01\n', label: 'long record' },
      { stdin: 'FF 01\n', label: 'sum wraps to exactly 0' },
      { stdin: '80\n', label: 'single byte 0x80' },
      { stdin: '', label: 'no input' },
      { stdin: '02 zz 05\n', label: 'stops at the first non-hex value' },
    ],
    hints: ['Read with `while (scanf("%x", &byte) == 1)`; `%x` stores into an `unsigned int`.', 'Keep the sum in an `unsigned char` so that it wraps modulo 256 on its own, and compute the checksum as `(unsigned char)(0u - sum)`.'],
    explain: 'Storing the running total in an `unsigned char` reduces it modulo 256 after every addition, which is exactly the "low 8 bits" rule. `0u - sum` wraps around, and its low byte is 256 − sum (or 0 when the sum is 0), so sum + checksum is 0 modulo 256.' },

  { t: 'quiz', id: 'asm-unsigned-quiz', title: 'signed, unsigned and overflow: check yourself', questions: [
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    unsigned u = 0;
    u--;
    printf("%u\\n", u);
    return 0;
}
`,
      options: ['4294967295', '-1', '0', '65535'], answer: 0,
      why: 'Unsigned arithmetic wraps modulo 2^32: one below 0 is 2^32 − 1 = `UINT_MAX` ([[unsigned-wraparound]]).',
      wrong: ['', 'An `unsigned` cannot hold -1, and `%u` reads the bits as unsigned.', 'Decrementing does not stop at 0; it wraps to the maximum.', '65535 is the maximum of a 16-bit `unsigned short`, not of a 32-bit `unsigned int`.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    unsigned char c = 250;
    c += 10;
    printf("%d\\n", c);
    return 0;
}
`,
      options: ['4', '260', '255', '-6'], answer: 0,
      why: '`c + 10` is computed as `int` (260), then stored back into an 8-bit `unsigned char`, which keeps 260 mod 256 = 4.',
      wrong: ['', '260 does not fit in 8 bits; the value is reduced when it is stored back in `c`.', 'Unsigned types wrap; they do not stop (saturate) at the maximum.', 'An `unsigned char` is never negative.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int      i = -1;
    unsigned u = 1;
    if (i < u)
        printf("less\\n");
    else
        printf("not less\\n");
    return 0;
}
`,
      options: ['not less', 'less', 'It does not compile.'], answer: 0,
      why: 'In `i < u` the `int` is converted to `unsigned int`, so -1 becomes 4,294,967,295, which is not less than 1 ([[signed-unsigned-compare]]). gcc warns about this with `-Wextra`, but compiles it.',
      wrong: ['', 'That would be true for two `int`s, but here both operands are first brought to `unsigned int`.', 'Mixing signed and unsigned is legal C; gcc only warns.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    unsigned have = 3, need = 5;
    printf("%u\\n", have - need);
    return 0;
}
`,
      options: ['4294967294', '-2', '2', '0'], answer: 0,
      why: '3 − 5 is −2, which wraps to −2 + 2^32 = 4,294,967,294 in an `unsigned int`.',
      wrong: ['', 'The result type is `unsigned int`, which has no negative values.', 'Unsigned subtraction does not take the absolute difference.', 'Unsigned results wrap below 0; they are not clamped to 0.'] },
    { q: 'Which statement about overflow is correct?',
      options: ['Unsigned arithmetic wraps modulo 2^N; signed overflow is undefined behaviour.', 'Both signed and unsigned arithmetic wrap modulo 2^N.', 'Unsigned overflow is undefined behaviour; signed overflow wraps.', 'Both are undefined behaviour.'], answer: 0,
      why: 'The standard defines unsigned results modulo 2^N, while an `int` result that does not fit is undefined behaviour ([[signed-overflow]]).',
      wrong: ['', 'The hardware wraps both, but C only promises it for unsigned types; for signed types the compiler may assume overflow never happens.', 'It is the other way round.', 'Unsigned arithmetic is fully defined.'] },
    { q: 'Why does `for (unsigned i = n - 1; i >= 0; i--)` never end?',
      options: ['An unsigned value is always >= 0, so after 0 the counter wraps to 4,294,967,295 and continues.', 'Because `i--` is evaluated before the test.', 'Because `n - 1` is negative.', 'It does end, after n steps.'], answer: 0,
      why: 'The condition `i >= 0` is always true for an unsigned type (gcc warns). Write `for (unsigned i = n; i-- > 0; )` to visit n − 1 down to 0.',
      wrong: ['', 'In a `for` loop the test runs before the body and `i--` runs after it; the order is not the problem.', '`n - 1` is unsigned; it cannot be negative (with n = 0 it is `UINT_MAX`).', 'The test is never false, so the loop never stops.'] },
    { q: 'After `unsigned sum = a + b;` with `unsigned` a and b, which test is true exactly when the addition wrapped?',
      options: ['`sum < a`', '`sum > a + b`', '`sum < 0`', '`sum == 0`'], answer: 0,
      why: 'A wrapped sum is the true sum minus 2^32, which is always smaller than `a`. gcc compiles this test into a check of the carry flag.',
      wrong: ['', '`a + b` wraps in exactly the same way, so it equals `sum`.', 'An unsigned value is never below 0.', 'Only one case of wrapping gives exactly 0 (for example UINT_MAX + 1).'] },
    { q: 'With `unsigned int a = 4000000000u;`, why does `unsigned long long r = a * 2u;` store 3705032704 instead of 8000000000?',
      options: ['The multiplication is done in 32-bit `unsigned int` and wraps before the result is widened.', '`unsigned long long` is only 32 bits.', 'The `u` suffix makes 2 a signed number.', 'Assigning to `unsigned long long` always loses the top bit.'], answer: 0,
      why: 'The type of `a * 2u` depends only on its operands, both `unsigned int`. The wrap happens first; widening afterwards cannot bring the lost bit back. Write `a * 2ULL`.',
      wrong: ['', '`unsigned long long` is at least 64 bits.', 'The `u` suffix makes the literal unsigned.', 'Widening an unsigned value keeps it unchanged.'] },
    { q: 'What is the range of a 16-bit `unsigned short`?',
      options: ['0 to 65,535', '−32,768 to 32,767', '0 to 65,536', '1 to 65,536'], answer: 0,
      why: '16 bits give 2^16 = 65,536 patterns; all are non-negative values starting at 0, so the largest is 2^16 − 1 ([[unsigned-representation]]).',
      wrong: ['', 'That is the range of a signed 16-bit `short`.', 'Counting from 0, the 65,536th value is 65,535.', 'All zeros means 0, so the range starts at 0.'] },
  ] },
];
