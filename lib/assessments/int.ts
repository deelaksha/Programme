import type { Block } from '../lessons';

export const intAssessment: Block[] = [
  { t: 'h', slug: 'int-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can pick the right integer type and specifier, use integer division and remainder, and avoid overflow. Each exercise is graded by compiling and running your program and comparing what it prints with the expected output.' },

  { t: 'exercise', id: 'asm-int-ex-egg-cartons', kind: 'complete', level: 'easy', title: 'Pack eggs into cartons of 12',
    task: 'The program reads a number of eggs (invalid input exits with status 1). Replace the two `0` placeholders so that `cartons` is the number of full cartons of 12 and `left` is the number of eggs left over. For `125` it prints:\n`125 eggs: 10 cartons of 12, 5 left over`',
    starter: `#include <stdio.h>

int main(void)
{
    int eggs;
    if (scanf("%d", &eggs) != 1)
        return 1;

    int cartons = 0;    // TODO: full cartons of 12
    int left    = 0;    // TODO: eggs left over

    printf("%d eggs: %d cartons of 12, %d left over\\n", eggs, cartons, left);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int eggs;
    if (scanf("%d", &eggs) != 1)
        return 1;

    int cartons = eggs / 12;
    int left    = eggs % 12;

    printf("%d eggs: %d cartons of 12, %d left over\\n", eggs, cartons, left);
    return 0;
}
`,
    tests: [
      { stdin: '125', label: 'some left over' },
      { stdin: '12', label: 'exactly one carton' },
      { stdin: '11', label: 'not even one carton' },
      { stdin: '0', label: 'no eggs' },
      { stdin: 'dozen', label: 'invalid input' },
    ],
    hints: ['Integer `/` throws the fraction away: 125 / 12 is 10.', '`%` gives what is left after taking out the whole cartons: 125 % 12 is 5.'],
    explain: 'For non-negative numbers `/` gives the whole number of 12s and `%` the remainder, and `cartons * 12 + left` always equals `eggs` ([[integer-division]]).' },

  { t: 'exercise', id: 'asm-int-ex-five-gib', kind: 'fix', level: 'medium', title: 'Fix the 5 GiB calculation that overflows int',
    task: 'This program should print the size of a 5 GiB disk image in bytes:\n`5 GiB = 5368709120 bytes`\nbut gcc warns about an integer overflow and the program prints a wrong number, even though the result is stored in a `long long`. Find the error and fix it so the calculation is done in `long long`, with no warnings.',
    starter: `#include <stdio.h>

int main(void)
{
    long long bytes = 5 * 1024 * 1024 * 1024;
    printf("5 GiB = %lld bytes\\n", bytes);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    long long bytes = 5LL * 1024 * 1024 * 1024;
    printf("5 GiB = %lld bytes\\n", bytes);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: '1024', message: 'Keep computing the size from `1024` (do not type the result).' },
    ],
    noWarnings: true,
    hints: ['The right-hand side is computed first, entirely in `int`, and only then stored in the `long long`.', 'Make the first operand a `long long` with the `LL` suffix: `5LL * 1024 * 1024 * 1024`.'],
    explain: 'All four literals are `int`, so the product is computed in 32 bits and overflows (signed overflow is undefined behaviour, [[signed-overflow]]). With `5LL` every multiplication is done in `long long`, which holds 5,368,709,120 easily.' },

  { t: 'exercise', id: 'asm-int-ex-days-hms', kind: 'modify', level: 'medium', title: 'Extend a seconds-to-hh:mm:ss converter with days',
    task: 'The program converts a number of seconds into `hh:mm:ss`. Change it so that whole **days** are split off first and the hours stay below 24. For `98765` it must print:\n`98765 s = 1 d 03:26:05`\nFor `59` it prints `59 s = 0 d 00:00:59`. The input is never negative; invalid input exits with status 1.',
    starter: `#include <stdio.h>

int main(void)
{
    int total;
    if (scanf("%d", &total) != 1)
        return 1;

    int hours   = total / 3600;
    int minutes = total % 3600 / 60;
    int seconds = total % 60;

    printf("%d s = %02d:%02d:%02d\\n", total, hours, minutes, seconds);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int total;
    if (scanf("%d", &total) != 1)
        return 1;

    int days    = total / 86400;
    int hours   = total % 86400 / 3600;
    int minutes = total % 3600 / 60;
    int seconds = total % 60;

    printf("%d s = %d d %02d:%02d:%02d\\n", total, days, hours, minutes, seconds);
    return 0;
}
`,
    tests: [
      { stdin: '98765', label: 'just over a day' },
      { stdin: '59', label: 'under a minute' },
      { stdin: '86400', label: 'exactly one day' },
      { stdin: '0', label: 'zero' },
      { stdin: '2147483647', label: 'INT_MAX seconds' },
      { stdin: 'now', label: 'invalid input' },
    ],
    hints: ['A day has 24 × 3600 = 86400 seconds; `total / 86400` gives the whole days.', 'The hours are what is left after the days, divided by 3600: `total % 86400 / 3600`.'],
    explain: '`/` takes out the whole units and `%` keeps what is left for the next smaller unit. None of the operations can overflow, so even `INT_MAX` seconds (24855 days) works.' },

  { t: 'exercise', id: 'asm-int-ex-pagination', kind: 'write', level: 'medium', title: 'Count the pages of search results',
    task: 'A search page shows a fixed number of results per page. The starter reads the number of results and the page size (both at least 1; otherwise it prints `invalid input` and exits with status 1). Using only integer arithmetic, print how many pages are needed and how many results are on the last page. For `37 10` the output is:\n`37 results, 10 per page: 4 pages, last page has 7`\nFor `40 10` it is `4 pages, last page has 10`.',
    starter: `#include <stdio.h>

int main(void)
{
    int total, per_page;
    if (scanf("%d %d", &total, &per_page) != 2 || total < 1 || per_page < 1) {
        printf("invalid input\\n");
        return 1;
    }

    // TODO: compute and print the number of pages and the size of the last page
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int total, per_page;
    if (scanf("%d %d", &total, &per_page) != 2 || total < 1 || per_page < 1) {
        printf("invalid input\\n");
        return 1;
    }

    int pages = (total - 1) / per_page + 1;
    int last  = (total - 1) % per_page + 1;

    printf("%d results, %d per page: %d pages, last page has %d\\n",
           total, per_page, pages, last);
    return 0;
}
`,
    tests: [
      { stdin: '37 10', label: 'partial last page' },
      { stdin: '40 10', label: 'full last page' },
      { stdin: '1 25', label: 'one result' },
      { stdin: '7 1', label: 'one result per page' },
      { stdin: '2147483647 1000', label: 'INT_MAX results' },
      { stdin: '0 10', label: 'no results' },
    ],
    hints: ['`total / per_page` rounds down, but a partly filled page still counts. Shifting by one fixes that: `(total - 1) / per_page + 1`.', 'The last page has `(total - 1) % per_page + 1` results: between 1 and `per_page`. Avoid `total + per_page - 1`: it can overflow for large inputs.'],
    explain: 'Numbering the results 0 to total − 1, the last one is on page `(total - 1) / per_page` (counting from 0) at position `(total - 1) % per_page`; adding 1 to each gives the page count and the last page\'s size. Because `total` is at least 1, `total - 1` cannot overflow.' },

  { t: 'exercise', id: 'asm-int-ex-bill-tax', kind: 'write', level: 'hard', title: 'Split a bill with tax in whole cents',
    task: 'Write the money part of a bill-splitting app using only integers (cents). The starter reads the bill in cents (`long long`), a tax percentage and the number of people, and rejects bad input. Compute the tax rounded down to whole cents (multiply **before** dividing), the total, each person\'s share and the cents left over, and print them as dollars with two-digit cents. For `125075 8 4` the output is:\n`bill      : $1250.75`\n`tax 8%    : $100.06`\n`total     : $1350.81`\n`each of 4 : $337.70`\n`left over : 1 cent(s)`\nBills can be larger than an `int` can hold.',
    starter: `#include <stdio.h>

int main(void)
{
    long long bill;
    int percent, people;
    if (scanf("%lld %d %d", &bill, &percent, &people) != 3
        || bill < 0 || percent < 0 || percent > 100 || people < 1) {
        printf("invalid input\\n");
        return 1;
    }

    // TODO: compute tax, total, share and leftover; print them
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    long long bill;
    int percent, people;
    if (scanf("%lld %d %d", &bill, &percent, &people) != 3
        || bill < 0 || percent < 0 || percent > 100 || people < 1) {
        printf("invalid input\\n");
        return 1;
    }

    long long tax   = bill * percent / 100;
    long long total = bill + tax;
    long long share = total / people;
    long long left  = total % people;

    printf("bill      : $%lld.%02lld\\n", bill / 100, bill % 100);
    printf("tax %d%%    : $%lld.%02lld\\n", percent, tax / 100, tax % 100);
    printf("total     : $%lld.%02lld\\n", total / 100, total % 100);
    printf("each of %d : $%lld.%02lld\\n", people, share / 100, share % 100);
    printf("left over : %lld cent(s)\\n", left);
    return 0;
}
`,
    tests: [
      { stdin: '125075 8 4', label: 'restaurant bill' },
      { stdin: '1000 0 3', label: 'no tax, uneven split' },
      { stdin: '5 10 1', label: 'tiny bill: tax rounds down to 0' },
      { stdin: '999999999999 15 7', label: 'bill larger than INT_MAX' },
      { stdin: '5000 20 0', label: 'zero people' },
      { stdin: 'lots 5 2', label: 'invalid input' },
    ],
    hints: ['`bill * percent / 100` multiplies first, in `long long` because `bill` is one; `percent / 100` first would be 0.', 'Dollars are `x / 100` and cents `x % 100`, printed with `%lld.%02lld`. A literal `%` in `printf` is written `%%`.'],
    explain: 'Money is kept in whole cents so nothing is lost to rounding. Multiplying before dividing keeps the percentage exact up to the final truncation, `long long` holds bills far beyond `INT_MAX`, and `/` and `%` split both the total between people and cents into dollars.' },

  { t: 'quiz', id: 'asm-int-quiz', title: 'Integers: assessment', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%d %d\\n", -7 / 2, -7 % 2);
    return 0;
}
`, options: ['-3 -1', '-4 1', '-3 1', '-4 -1'], answer: 0,
      why: '`/` truncates toward zero (−3.5 becomes −3), and `%` takes the sign of the left operand so that (−3) × 2 + (−1) = −7 ([[integer-division]]).',
      wrong: ['', 'That is Python\'s rounding toward minus infinity, not C\'s.', 'With a quotient of −3, the remainder must be −1 for the identity to give −7.', 'C truncates toward zero, so the quotient is −3.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int done = 3, total = 4;
    printf("%d %d\\n", done / total * 100, done * 100 / total);
    return 0;
}
`, options: ['0 75', '75 75', '0 0', '0.75 75'], answer: 0,
      why: '`3 / 4` is 0 in integer arithmetic, so the first expression is 0 × 100. Multiplying first gives 300 / 4 = 75.',
      wrong: ['', 'Operators run left to right: `done / total` happens first and is 0.', 'The second expression multiplies before dividing, so it keeps the information.', '`%d` prints an `int`; integer division has no fraction.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    short a = 300, b = 300;
    int   p = a * b;
    short s = a * b;
    printf("%d %hd\\n", p, s);
    return 0;
}
`, options: ['90000 24464', '90000 90000', '24464 24464', '-90000 24464'], answer: 0,
      why: '`a * b` is computed in `int` (the shorts are promoted), so `p` is 90000. Storing 90000 in a 16-bit `short` keeps the low 16 bits with gcc: 90000 − 65536 = 24464.',
      wrong: ['', 'A `short` holds at most 32767, so 90000 cannot be stored in `s`.', 'The multiplication itself is done in `int`, so `p` gets the full 90000.', 'The product of two positive numbers is positive, and it fits in an `int`.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%zu %zu\\n", sizeof 2147483647, sizeof 2147483648);
    return 0;
}
`, options: ['4 8', '4 4', '8 8', '4 16'], answer: 0,
      why: 'A decimal literal gets the first of `int`, `long`, `long long` that can hold it. 2147483647 fits in an `int` (4 bytes); 2147483648 does not, so it becomes a `long` (8 bytes).',
      wrong: ['', '2147483648 is larger than `INT_MAX`, so it cannot be an `int`.', '2147483647 is exactly `INT_MAX`, which fits in an `int`.', '`long` is 8 bytes on x86-64 Linux, not 16.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int n = 255;
    printf("%d %o %x\\n", n, n, n);
    return 0;
}
`, options: ['255 377 ff', '255 255 255', '255 377 FF', '255 0377 0xff'], answer: 0,
      why: '`%o` prints octal (255 = 3 × 64 + 7 × 8 + 7) and `%x` lower-case hex, without prefixes.',
      wrong: ['', 'The specifier changes the base the value is written in.', '`%x` uses lower-case letters; `%X` would print `FF`.', 'Prefixes appear only with the `#` flag (`%#o`, `%#x`).'] },
    { q: 'What does C say about `INT_MAX + 1`?', options: [
      'It is undefined behaviour: the compiler may assume it never happens',
      'It is always `INT_MIN`, because the CPU wraps around',
      'It is always 0',
      'It is converted to a `long` automatically'], answer: 0,
      why: 'Signed overflow is undefined ([[signed-overflow]]). x86-64 wraps, but gcc optimises as if overflow cannot happen, so code relying on the wrap can break with `-O2`.',
      wrong: ['', 'The CPU wraps, but C promises nothing, and the optimiser relies on that.', 'Neither the CPU nor C gives 0.', 'C never widens a result automatically because it does not fit.'] },
    { q: 'For `int a, b` with `b > 0`, which test detects that `a + b` would overflow **without** causing the overflow?', options: [
      '`a > INT_MAX - b`',
      '`a + b > INT_MAX`',
      '`a + b < 0`',
      '`(long)(a + b) > INT_MAX`'], answer: 0,
      why: 'With `b > 0`, `INT_MAX - b` cannot overflow, and `a > INT_MAX - b` is exactly the case where the sum does not fit.',
      wrong: ['', 'An `int` can never be greater than `INT_MAX`; and `a + b` already overflowed, which is undefined.', 'This tests the result of an overflow that has already happened: undefined behaviour, and the compiler may remove the test.', 'The cast is applied after the `int` addition has already overflowed.'] },
    { q: 'What happens on x86-64 Linux when a program computes `10 / b` with the `int` `b` equal to 0?', options: [
      'The CPU raises a divide error and the kernel kills the program with SIGFPE',
      'The result is 0 and the program continues',
      'The result is infinity',
      'The compiler always refuses to compile it'], answer: 0,
      why: 'Integer division by zero is undefined in C; on x86-64 `idiv` traps and Linux sends SIGFPE ([[division-by-zero]]). On 64-bit ARM it returns 0 instead, so always check the divisor.',
      wrong: ['', 'That is what 64-bit ARM does, not x86-64.', 'Integers have no infinity; that exists only in floating point.', 'The divisor is only known at run time, so the compiler cannot reject it.'] },
    { q: 'How is −5 stored in an 8-bit two\'s complement byte?', options: ['`11111011`', '`10000101`', '`11111010`', '`00000101`'], answer: 0,
      why: 'Invert 5 (`00000101` → `11111010`) and add 1: `11111011` ([[twos-complement]]).',
      wrong: ['', 'That is sign-magnitude: sign bit plus 5.', 'That is ones\' complement: inverted without adding 1.', 'That is +5.'] },
  ] },
];
