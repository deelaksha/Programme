import type { Block } from '../lessons';

export const floatAssessment: Block[] = [
  { t: 'h', slug: 'float-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'Check that you can read, compute with, compare and print floating-point values, and that you know where their precision runs out. Each exercise is graded by compiling and running your program on several inputs and comparing its output with the reference solution.' },

  { t: 'exercise', id: 'asm-float-fahrenheit', kind: 'complete', level: 'easy', title: 'Convert Celsius to Fahrenheit with a double',
    task: 'The program already reads a temperature in degrees Celsius into a `double`. Complete the TODO: convert it with F = C × 9 / 5 + 32 and print both values with one decimal, like `37.0 C = 98.6 F` for the input `37`.',
    starter: `#include <stdio.h>

int main(void)
{
    double c;
    if (scanf("%lf", &c) != 1) {
        printf("not a temperature\\n");
        return 1;
    }

    // TODO: compute the temperature in Fahrenheit and print "<C> C = <F> F" with one decimal each
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    double c;
    if (scanf("%lf", &c) != 1) {
        printf("not a temperature\\n");
        return 1;
    }

    double f = c * 9 / 5 + 32;
    printf("%.1f C = %.1f F\\n", c, f);
    return 0;
}
`,
    tests: [
      { stdin: '37\n', label: 'body temperature' },
      { stdin: '100\n', label: 'boiling water' },
      { stdin: '-40\n', label: 'where the scales meet' },
      { stdin: '36.6\n', label: 'a decimal input' },
      { stdin: 'warm\n', label: 'not a number' },
    ],
    hints: ['Store the result in a `double` and print both values with `%.1f`.', 'Write `c * 9 / 5`, not `9 / 5 * c`: `9 / 5` on its own is integer division and gives 1.'],
    explain: 'Because `c` is a `double`, `c * 9` is a `double` and the division by 5 keeps the fraction. `%.1f` rounds to one decimal when printing, so 36.6 °C (97.88 °F) prints as 97.9.' },

  { t: 'exercise', id: 'asm-float-sum-equals', kind: 'fix', level: 'medium', title: 'Check whether a + b equals c without ==',
    task: 'The program reads three decimal numbers and says whether the first two add up to the third. For `0.1 0.2 0.3` it prints `0.10 + 0.20 does not equal 0.30`, which is wrong. Find the error and fix it: treat the sum and `c` as equal when they differ by at most 10⁻⁹ times the larger of their absolute values. For `1 2 4` it must still print `1.00 + 2.00 does not equal 4.00`.',
    starter: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b, c;
    if (scanf("%lf %lf %lf", &a, &b, &c) != 3) {
        printf("please type three numbers\\n");
        return 1;
    }

    double sum = a + b;
    if (sum == c)
        printf("%.2f + %.2f equals %.2f\\n", a, b, c);
    else
        printf("%.2f + %.2f does not equal %.2f\\n", a, b, c);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b, c;
    if (scanf("%lf %lf %lf", &a, &b, &c) != 3) {
        printf("please type three numbers\\n");
        return 1;
    }

    double sum = a + b;
    if (fabs(sum - c) <= 1e-9 * fmax(fabs(sum), fabs(c)))
        printf("%.2f + %.2f equals %.2f\\n", a, b, c);
    else
        printf("%.2f + %.2f does not equal %.2f\\n", a, b, c);
    return 0;
}
`,
    tests: [
      { stdin: '0.1 0.2 0.3\n', label: '0.1 + 0.2' },
      { stdin: '0.7 0.1 0.8\n', label: '0.7 + 0.1' },
      { stdin: '0.5 0.25 0.75\n', label: 'exact values' },
      { stdin: '1 2 4\n', label: 'really different' },
      { stdin: '0 0 0\n', label: 'all zero' },
      { stdin: '1 two 3\n', label: 'not a number' },
    ],
    hints: ['`==` compares the stored bits exactly, and `0.1 + 0.2` is stored as 0.30000000000000004.', 'Use `fabs(sum - c) <= 1e-9 * fmax(fabs(sum), fabs(c))` from `<math.h>`.'],
    explain: '0.1, 0.2 and 0.3 are each rounded when stored, and the addition rounds once more, so the sum and 0.3 are neighbouring doubles rather than the same one. The relative test accepts a difference that is tiny compared with the numbers themselves ([[float-comparison]]). With `<=`, two zeros still compare equal.' },

  { t: 'exercise', id: 'asm-float-frames-double', kind: 'modify', level: 'medium', title: 'Move a game object for any number of seconds in double',
    task: 'This program moves a game object at 2.5 units per second for 10 seconds (60 frames per second) using `float`, and ends up at 24.999910 instead of 25. Change it so that it reads the number of seconds (a whole number) from the input and uses `double` for `x`, `speed` and `dt`. Print one line with `x` and the exact expected value 2.5 × seconds, for example `after 10 seconds: x = 25.000000 (expected 25.0)`. If the input is not a number, print `not a number` and return 1.',
    starter: `#include <stdio.h>

int main(void)
{
    float x = 0.0f, speed = 2.5f, dt = 1.0f / 60.0f;   // 60 frames per second

    for (int frame = 1; frame <= 600; frame++)       // 10 seconds
        x += speed * dt;

    printf("after 10 seconds: x = %.6f (expected 25.0)\\n", x);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int seconds;
    if (scanf("%d", &seconds) != 1) {
        printf("not a number\\n");
        return 1;
    }

    double x = 0.0, speed = 2.5, dt = 1.0 / 60.0;     // 60 frames per second

    for (int frame = 1; frame <= seconds * 60; frame++)
        x += speed * dt;

    printf("after %d seconds: x = %.6f (expected %.1f)\\n", seconds, x, speed * seconds);
    return 0;
}
`,
    tests: [
      { stdin: '10\n', label: '10 seconds' },
      { stdin: '100\n', label: '100 seconds' },
      { stdin: '3600\n', label: 'one hour' },
      { stdin: '1\n', label: 'one second' },
      { stdin: '0\n', label: 'no time at all' },
      { stdin: 'soon\n', label: 'not a number' },
    ],
    hints: ['Read the seconds with `scanf("%d", &seconds)` and loop `seconds * 60` times.', 'Drop the `f` suffixes and use `double`; the expected value is `2.5 * seconds`, printed with `%.1f`.'],
    explain: 'A `double` keeps about 16 significant digits instead of 7, so the rounding error of each `x += speed * dt` is about 500 million times smaller. After an hour of frames the `float` version is off by more than 6 units (8993.34 instead of 9000); the `double` one still prints 9000.000000 ([[float-precision]]).' },

  { t: 'exercise', id: 'asm-float-stored-value', kind: 'write', level: 'medium', title: 'Show how a decimal is stored in float and double',
    task: 'Read a number into a `double` `d` with `%lf` and convert it to a `float` `f`. Print three lines: `f` with `%.9g`, `d` with `%.17g`, and the difference `f - d` with `%.3e`. For `0.1` the output is `float  : 0.100000001`, then `double : 0.10000000000000001`, then `error  : 1.490e-09`. If the input is not a number, print `not a number` and return 1.',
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
    double d;
    if (scanf("%lf", &d) != 1) {
        printf("not a number\\n");
        return 1;
    }

    float f = (float)d;
    printf("float  : %.9g\\n", f);
    printf("double : %.17g\\n", d);
    printf("error  : %.3e\\n", f - d);
    return 0;
}
`,
    tests: [
      { stdin: '0.1\n', label: '0.1 is inexact' },
      { stdin: '6.5\n', label: 'a sum of powers of two' },
      { stdin: '16777217\n', label: '2^24 + 1' },
      { stdin: '3.14159\n', label: 'pi to 6 digits' },
      { stdin: '1e10\n', label: 'a large whole number' },
      { stdin: 'pi\n', label: 'not a number' },
    ],
    hints: ['`scanf` needs `%lf` for a `double`; `printf` uses the same `%g`/`%e` for `float` and `double`.', 'Convert with `float f = (float)d;`. In `f - d` the `float` is converted back to `double`, so the difference is exact.'],
    explain: '`%.9g` and `%.17g` print enough digits to show exactly which value was stored. 6.5 and 10¹⁰ fit in a float\'s 24-bit mantissa, so the error is 0; 0.1 and 3.14159 are rounded, and 16777217 needs 25 bits, so the float rounds it to 16777216 ([[ieee754]]).' },

  { t: 'exercise', id: 'asm-float-savings-plan', kind: 'write', level: 'hard', title: 'Year-by-year compound interest table',
    task: 'Read a starting amount, an annual interest rate in percent and a number of years (a whole number). If fewer than three values are read, the amount is not above 0, the rate is negative, or the years are not between 1 and 50, print `invalid input` and return 1. Otherwise, starting from the amount, multiply the balance by (1 + rate / 100) once per year and print `year N: B` for every year, with B to 2 decimals. Finish with `interest: I`, the final balance minus the starting amount, also to 2 decimals. For `2500 3.7 2` print `year 1: 2592.50`, `year 2: 2688.42` and `interest: 188.42`.',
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
    double amount, rate;
    int years;
    if (scanf("%lf %lf %d", &amount, &rate, &years) != 3 ||
        amount <= 0 || rate < 0 || years < 1 || years > 50) {
        printf("invalid input\\n");
        return 1;
    }

    double balance = amount;
    for (int y = 1; y <= years; y++) {
        balance *= 1 + rate / 100;
        printf("year %d: %.2f\\n", y, balance);
    }
    printf("interest: %.2f\\n", balance - amount);
    return 0;
}
`,
    tests: [
      { stdin: '2500 3.7 4\n', label: 'four years' },
      { stdin: '10000 7 5\n', label: 'five years at 7%' },
      { stdin: '1500 0 3\n', label: 'zero interest' },
      { stdin: '1000 5 0\n', label: 'zero years' },
      { stdin: '-100 5 2\n', label: 'negative amount' },
      { stdin: 'lots 5 2\n', label: 'not a number' },
    ],
    hints: ['Read with `scanf("%lf %lf %d", ...)` and check the return value and all three ranges in one condition.', 'Keep the balance in a `double` and round only when printing with `%.2f`; multiply by `1 + rate / 100` inside a loop that runs `years` times.'],
    explain: 'Each year the balance grows by the same factor, so multiplying once per year gives amount × (1 + r)^years. The value is kept at full `double` precision and rounded to cents only by `%.2f`. A real banking system would go one step further and keep the money in whole cents in an integer.' },

  { t: 'quiz', id: 'asm-float-quiz', title: 'float, double, long double: check yourself', questions: [
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    double a = 0.1 + 0.2;
    printf("%s\\n", a == 0.3 ? "equal" : "different");
    return 0;
}
`,
      options: ['different', 'equal'], answer: 0,
      why: '0.1 + 0.2 is stored as 0.30000000000000004 and 0.3 as 0.29999999999999999: neighbouring doubles, so `==` says different ([[float-comparison]]).',
      wrong: ['', 'Each of the three decimals is rounded when stored, and the rounding errors do not cancel.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    float f = 16777217;
    printf("%.1f\\n", f);
    return 0;
}
`,
      options: ['16777216.0', '16777217.0', '16777218.0', '1.7e+07'], answer: 0,
      why: 'Above 2^24 the gap between neighbouring floats is 2, so 16777217 is halfway between two floats and rounds to the even one, 16777216 ([[float-precision]]).',
      wrong: ['', 'A `float` has only 24 bits of precision; 16777217 needs 25.', 'At an exact tie, rounding goes to the value whose last mantissa bit is 0, which here is 16777216.', '`%.1f` always prints in fixed-point notation.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>

int main(void)
{
    double zero = 0.0;
    double n = zero / zero;
    printf("%s\\n", n == n ? "same" : "not same");
    return 0;
}
`,
      options: ['not same', 'same', 'The program crashes with a division by zero.'], answer: 0,
      why: '0.0 / 0.0 is NaN, and every comparison with a NaN is false except `!=`, so even `n == n` is false. Use `isnan(n)` to test for it ([[inf-nan]]).',
      wrong: ['', 'For NaN, a value does not compare equal to itself.', 'Floating-point division by zero does not crash; it gives inf or NaN.'] },
    { q: 'What does this program print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%zu %zu %zu\\n", sizeof(float), sizeof(double), sizeof(long double));
    return 0;
}
`,
      options: ['4 8 16', '4 8 10', '4 8 8', '2 4 8'], answer: 0,
      why: '`float` and `double` are IEEE 754 binary32 and binary64. `long double` is the 80-bit x87 format, padded to 16 bytes for alignment.',
      wrong: ['', 'The 80-bit value uses 10 bytes, but it is stored in 16.', 'That is `long double` with MSVC on Windows, not gcc on Linux.', 'A `float` is 4 bytes, not 2.'] },
    { q: 'Which `scanf` call correctly reads into `double d;`?',
      options: ['`scanf("%lf", &d);`', '`scanf("%f", &d);`', '`scanf("%d", &d);`', '`scanf("%lf", d);`'], answer: 0,
      why: '`scanf` writes through the pointer, so it must know the size: `%lf` stores an 8-byte `double`.',
      wrong: ['', '`%f` in `scanf` stores a 4-byte `float`, which fills only part of the `double`.', '`%d` reads an `int`.', '`scanf` needs the address `&d`, not the value.'] },
    { q: 'Why is a relative tolerance such as `fabs(a - b) <= 1e-9 * fmax(fabs(a), fabs(b))` better than a fixed `fabs(a - b) < 1e-9`?',
      options: ['The gap between neighbouring doubles grows with their size, so "close" must grow with the numbers too.', 'Because `fabs` only works on small numbers.', 'Because a fixed tolerance is always too large.', 'It is not better; both work for every number.'], answer: 0,
      why: 'A fixed tolerance only suits numbers near 1: it calls 1e-12 and 5e-12 equal, and calls two neighbouring doubles near 1e20 different.',
      wrong: ['', '`fabs` works on any double.', 'For huge numbers a fixed 1e-9 is far smaller than the gap between neighbouring values.', 'A fixed tolerance gives wrong answers for very small and very large numbers.'] },
    { q: 'Which of these values is stored **exactly** in a `double`?',
      options: ['0.375', '0.1', '0.3', '1.1'], answer: 0,
      why: '0.375 = 1/4 + 1/8 is a sum of powers of two, so its binary fraction ends. 0.1, 0.3 and 1.1 repeat forever in binary and are rounded ([[ieee754]]).',
      wrong: ['', '1/10 is an endless binary fraction.', '0.3 is an endless binary fraction too.', 'The 0.1 part repeats forever in binary.'] },
    { q: 'About how many significant decimal digits does a `float` keep?',
      options: ['About 7', 'About 15 to 16', 'About 3', 'Exactly 23'], answer: 0,
      why: 'A `float` has 24 bits of precision (23 stored plus the hidden bit), and 24 × log₁₀2 ≈ 7.2 decimal digits.',
      wrong: ['', 'That is a `double`, with 53 bits of precision.', 'Even the 23 stored mantissa bits give far more than 3 digits.', '23 is the number of stored mantissa bits, not decimal digits.'] },
    { q: 'Why should money not be added up in a `float`?',
      options: ['Amounts like 0.10 are not exact in binary, and the rounding errors add up as the total grows.', 'Because a `float` cannot hold negative numbers.', 'Because `printf` cannot print a `float` with two decimals.', 'Because a `float` cannot hold more than 100.'], answer: 0,
      why: 'Adding 0.10f a thousand times gives 99.999046 instead of 100. Keeping whole cents in an integer is exact.',
      wrong: ['', 'Floating-point types have a sign bit.', '`%.2f` prints a `float` with two decimals.', 'A `float` reaches about 3.4 × 10³⁸.'] },
  ] },
];
