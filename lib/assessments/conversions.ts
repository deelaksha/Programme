import type { Block } from '../lessons';

export const conversionsAssessment: Block[] = [
  { t: 'h', slug: 'conversions-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can predict and control conversions: casting before dividing, truncating versus rounding, narrowing into small types and avoiding signed/unsigned surprises. Each exercise is graded by compiling and running your program and comparing its output with the expected output for every test.' },

  { t: 'exercise', id: 'asm-conversions-pixel', kind: 'complete', level: 'easy', title: 'Complete the truncated and rounded pixel positions',
    task: 'The program reads a position `x` (between -10000 and 10000) as a `double`. Replace the two `0` placeholders: `pixel` is `x` converted to `int` with a cast (truncating toward zero), and `nearest` is `x` rounded to the nearest whole number with `lround` and then converted to `int`. For `3.7` the program prints:\n`x = 3.70`\n`pixel: 3`\n`nearest: 4`',
    starter: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    if (scanf("%lf", &x) != 1 || !(x > -10000.0 && x < 10000.0)) {
        printf("invalid input\\n");
        return 1;
    }

    int pixel   = 0;   // TODO: x truncated toward zero, with a cast
    int nearest = 0;   // TODO: x rounded with lround, then cast to int

    printf("x = %.2f\\n", x);
    printf("pixel: %d\\n", pixel);
    printf("nearest: %d\\n", nearest);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    if (scanf("%lf", &x) != 1 || !(x > -10000.0 && x < 10000.0)) {
        printf("invalid input\\n");
        return 1;
    }

    int pixel   = (int)x;
    int nearest = (int)lround(x);

    printf("x = %.2f\\n", x);
    printf("pixel: %d\\n", pixel);
    printf("nearest: %d\\n", nearest);
    return 0;
}
`,
    tests: [
      { stdin: '3.7\n', label: 'rounds up' },
      { stdin: '3.2\n', label: 'rounds down' },
      { stdin: '-2.5\n', label: 'negative half' },
      { stdin: '0.5\n', label: 'positive half' },
      { stdin: '12000\n', label: 'out of range' },
      { stdin: 'left\n', label: 'not a number' },
    ],
    hints: ['`(int)x` drops the fraction: 3.7 becomes 3 and -2.5 becomes -2.', '`lround(x)` returns a `long` rounded to the nearest whole number, halves away from zero; cast that to `int`.'],
    explain: 'A cast to `int` truncates toward zero, so it never rounds. Rounding first with `lround` and then converting gives the nearest whole number. The range check in the starter makes sure both conversions fit in an `int`.' },

  { t: 'exercise', id: 'asm-conversions-temp-alert', kind: 'fix', level: 'easy', title: 'Fix the alarm that fires on freezing temperatures',
    task: 'The program reads a temperature and should print `ALERT` only when it is above 40, for example `temperature 45: ALERT` and `temperature -5: ok`. It raises the alarm for every **negative** temperature, and gcc warns about the comparison. Fix it so that it works and compiles without warnings.',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned int limit = 40;
    int temp;
    if (scanf("%d", &temp) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    if (temp > limit)
        printf("temperature %d: ALERT\\n", temp);
    else
        printf("temperature %d: ok\\n", temp);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int limit = 40;
    int temp;
    if (scanf("%d", &temp) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    if (temp > limit)
        printf("temperature %d: ALERT\\n", temp);
    else
        printf("temperature %d: ok\\n", temp);
    return 0;
}
`,
    tests: [
      { stdin: '25\n', label: 'normal' },
      { stdin: '45\n', label: 'too hot' },
      { stdin: '40\n', label: 'exactly the limit' },
      { stdin: '-5\n', label: 'below zero' },
      { stdin: '-40\n', label: 'very cold' },
      { stdin: 'hot\n', label: 'not a number' },
    ],
    hints: ['`temp` is an `int` and `limit` is `unsigned int`. Which type do both become for the comparison?', 'The usual arithmetic conversions turn -5 into 4294967291, which is greater than 40. Make `limit` an `int` so both sides are signed.'],
    explain: 'Comparing an `int` with an `unsigned int` converts the `int` to unsigned, so every negative temperature becomes a huge number. With both operands `int`, -5 > 40 is false as intended, and the `-Wsign-compare` warning goes away.' },

  { t: 'exercise', id: 'asm-conversions-average-rounded', kind: 'modify', level: 'medium', title: 'Show the exact and rounded average of three marks',
    task: 'The program reads three marks from 0 to 100 and prints their average cut down with `(int)`, so `85 86 86` gives `average: 85` even though the real average is 85.67. Change the last line so that it prints the average with two decimals and the nearest whole number (use `lround`): for `85 86 86` it prints `average: 85.67 (rounded: 86)`. Keep the input checks.',
    starter: `#include <stdio.h>
#include <math.h>

int main(void)
{
    int a, b, c;
    if (scanf("%d %d %d", &a, &b, &c) != 3) {
        printf("invalid input\\n");
        return 1;
    }
    if (a < 0 || a > 100 || b < 0 || b > 100 || c < 0 || c > 100) {
        printf("marks must be 0 to 100\\n");
        return 1;
    }

    double average = (a + b + c) / 3.0;
    printf("average: %d\\n", (int)average);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <math.h>

int main(void)
{
    int a, b, c;
    if (scanf("%d %d %d", &a, &b, &c) != 3) {
        printf("invalid input\\n");
        return 1;
    }
    if (a < 0 || a > 100 || b < 0 || b > 100 || c < 0 || c > 100) {
        printf("marks must be 0 to 100\\n");
        return 1;
    }

    double average = (a + b + c) / 3.0;
    printf("average: %.2f (rounded: %d)\\n", average, (int)lround(average));
    return 0;
}
`,
    tests: [
      { stdin: '85 86 86\n', label: 'rounds up' },
      { stdin: '90 90 91\n', label: 'rounds down' },
      { stdin: '0 0 1\n', label: 'small average' },
      { stdin: '100 100 100\n', label: 'whole number' },
      { stdin: '50 50 101\n', label: 'mark too high' },
      { stdin: 'A B C\n', label: 'not numbers' },
    ],
    hints: ['`%.2f` prints a `double` with two decimals; the value `average` is already correct.', '`(int)average` truncates; `(int)lround(average)` rounds to the nearest whole number first.'],
    explain: 'Dividing by `3.0` makes the division floating, so `average` keeps its fraction. Converting with `(int)` throws that fraction away; `lround` rounds to the nearest whole number before the conversion to `int`.' },

  { t: 'exercise', id: 'asm-conversions-brightness', kind: 'write', level: 'medium', title: 'Convert a percentage to an 8-bit brightness level',
    task: 'An LED controller takes a brightness from 0 to 255 in a `uint8_t`. Read a percentage as a `double`. If it cannot be read, print `invalid input`; if it is not between 0 and 100 inclusive, print `out of range`; in both cases return 1. Otherwise compute `percent * 255 / 100`, round it to the nearest whole number with `lround`, store it in a `uint8_t` and print it in decimal and as two hex digits:\n`brightness: 128 (0x80)` for `50`.',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <math.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <math.h>

int main(void)
{
    double percent;
    if (scanf("%lf", &percent) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (!(percent >= 0.0 && percent <= 100.0)) {
        printf("out of range\\n");
        return 1;
    }

    uint8_t level = (uint8_t)lround(percent * 255 / 100);
    printf("brightness: %d (0x%02X)\\n", level, (unsigned)level);
    return 0;
}
`,
    tests: [
      { stdin: '50\n', label: 'half: 127.5 rounds to 128' },
      { stdin: '100\n', label: 'full' },
      { stdin: '0\n', label: 'off' },
      { stdin: '33.3\n', label: 'fraction' },
      { stdin: '100.5\n', label: 'just above 100' },
      { stdin: '-1\n', label: 'negative' },
      { stdin: 'bright\n', label: 'not a number' },
    ],
    hints: ['Check the range **before** converting: a value outside 0 to 100 would not fit in a `uint8_t`.', '`lround` gives a `long`; the cast `(uint8_t)` stores it in one byte. Pass `(unsigned)level` to `%02X`.'],
    explain: 'The multiplication and division happen in `double` because `percent` is a `double`. `lround` turns 127.5 into 128 (halves away from zero), and because the range was checked first the result always fits in a `uint8_t`.' },

  { t: 'exercise', id: 'asm-conversions-audio-samples', kind: 'write', level: 'hard', title: 'Convert audio samples to 16-bit integers',
    task: 'Sound is often processed as `double` values from -1.0 to 1.0, then stored as 16-bit integers. Read `double` values until the input ends or is not a number. For each value:\n- if it is NaN, print `nan -> skipped` and do not count it;\n- otherwise clamp it: above 1.0 becomes 1.0, below -1.0 becomes -1.0 (this counts as **clipped**);\n- convert the clamped value with `(int16_t)lround(v * 32767)` and print the original value with `%g`, ` -> `, the sample with `%d`, and ` (clipped)` if it was clipped.\nAt the end print `samples: N, clipped: M`. For the input `0.5 1.5` the output is:\n`0.5 -> 16384`\n`1.5 -> 32767 (clipped)`\n`samples: 2, clipped: 1`',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <math.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <math.h>

int main(void)
{
    double x;
    int samples = 0, clipped = 0;

    while (scanf("%lf", &x) == 1) {
        if (isnan(x)) {
            printf("nan -> skipped\\n");
        } else {
            double v = x;
            int was_clipped = 0;
            if (v > 1.0) {
                v = 1.0;
                was_clipped = 1;
            } else if (v < -1.0) {
                v = -1.0;
                was_clipped = 1;
            }

            int16_t sample = (int16_t)lround(v * 32767);
            printf("%g -> %d%s\\n", x, sample, was_clipped ? " (clipped)" : "");
            samples++;
            clipped += was_clipped;
        }
    }
    printf("samples: %d, clipped: %d\\n", samples, clipped);
    return 0;
}
`,
    tests: [
      { stdin: '0.5 1.5\n', label: 'example from the task' },
      { stdin: '0 0.25 -0.5 -1 1\n', label: 'values in range' },
      { stdin: '-3 2.5 1e9\n', label: 'all clipped' },
      { stdin: '0.1 nan -0.1\n', label: 'NaN in the middle' },
      { stdin: '', label: 'no input' },
      { stdin: '0.75 loud 0.2\n', label: 'stops at a non-number' },
    ],
    hints: ['Clamp **before** converting: `lround` of a value far outside the range would not fit in an `int16_t`, and NaN has no integer value at all, so check `isnan(x)` first.', '`lround(v * 32767)` rounds to the nearest whole number; 0.5 * 32767 = 16383.5 rounds to 16384.'],
    explain: 'After clamping, `v * 32767` is always between -32767 and 32767, so the conversion to `int16_t` is exact and defined. NaN is handled before any comparison, because every comparison with NaN is false and it would slip through the clamp.' },

  { t: 'quiz', id: 'asm-conversions-quiz', title: 'Conversions: check your understanding', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    printf("%d\\n", (uint8_t)300);
    return 0;
}`, options: ['44', '300', '255', '-212'], answer: 0,
      why: 'Converting to an unsigned type keeps the value modulo 2⁸ = 256: 300 − 256 = 44 (the low 8 bits of `0x12C` are `0x2C`).',
      wrong: ['', '300 does not fit in 8 bits, so it cannot survive unchanged.', 'C does not clamp to the maximum; it wraps modulo 256.', 'The target is unsigned, so the result is never negative.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int neg = -1;
    unsigned one = 1;
    printf("%d\\n", (unsigned)neg < one);
    return 0;
}`, options: ['0', '1', '-1'], answer: 0,
      why: 'This is what `-1 < 1u` does implicitly: the `int` -1 is converted to `unsigned int`, giving 4294967295, and 4294967295 < 1 is false.',
      wrong: ['', 'That would be true for two signed values, but here -1 has become 4294967295.', 'A comparison always gives 0 or 1.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%g\\n", 7 / 2 * 2.0);
    return 0;
}`, options: ['6', '7', '7.0', '6.0'], answer: 0,
      why: 'Conversions happen operator by operator: `7 / 2` sees two `int`s and gives 3; only then does `3 * 2.0` become a `double`, 6. `%g` prints it without a trailing `.0`.',
      wrong: ['', 'That would need the division to be floating, but both of its operands are `int`.', 'The integer division already lost the .5, and `%g` does not print `.0`.', '`%g` drops trailing zeros, so 6.0 prints as `6`.'] },
    { q: 'What does this print with gcc on x86-64 Linux?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%d %d\\n", (signed char)200, (int)-3.99);
    return 0;
}`, options: ['-56 -3', '-56 -4', '200 -3', '72 -4'], answer: 0,
      why: '200 does not fit in a `signed char`; the result is implementation-defined, and gcc keeps the low 8 bits (`0xC8`) and reads them as two\'s complement: -56. A `double` converted to `int` truncates toward zero, so -3.99 becomes -3.',
      wrong: ['', 'Conversion to `int` truncates toward zero; it does not round down to -4.', 'A `signed char` holds at most 127, so 200 cannot be kept.', '200 − 128 is not how the bits are read, and -3.99 is truncated, not floored.'] },
    { q: 'What does this print on x86-64 Linux?', output: true, code: `#include <stdio.h>

int main(void)
{
    char a = 100, b = 100;
    printf("%zu %d\\n", sizeof(a + b), a + b);
    return 0;
}`, options: ['4 200', '1 -56', '1 200', '4 -56'], answer: 0,
      why: 'Both `char` operands are promoted to `int` before the addition, so the result is an `int` (4 bytes) holding 200. Nothing is narrowed because the result is never stored back in a `char`.',
      wrong: ['', 'That would be the result stored back into a `char`; the expression itself is an `int`.', 'There is no `char` arithmetic in C: the result type is `int`, 4 bytes.', 'The `int` sum 200 is printed directly, so it does not wrap.'] },
    { q: '`sum` and `count` are `int`s. Which line computes the average with its fraction?', options: ['`double avg = (double)sum / count;`', '`double avg = (double)(sum / count);`', '`double avg = sum / count;`', '`double avg = (int)(sum / (double)count);`'], answer: 0,
      why: 'The cast applies to `sum` before the division, so the division sees a `double` and is done in floating point.',
      wrong: ['', 'The integer division has already thrown the fraction away before the cast.', 'Both operands are `int`, so the fraction is lost before the assignment converts to `double`.', 'The division is floating, but the `(int)` cast then truncates the result.'] },
    { q: 'For `float f = 3.75f;`, what is `(int)f`?', options: ['3: the value is converted, and the fraction is dropped', '4: the value is rounded', '1081081856: the bytes of `f` are read as an `int`', '3, and `f` itself becomes 3.0'], answer: 0,
      why: 'A cast converts the value; it never reinterprets the bytes, and it never changes the variable. Float to integer truncates toward zero.',
      wrong: ['', 'Conversion to an integer truncates; use `lround` to round.', 'That is what copying the raw bytes with `memcpy` gives, not what a cast does.', 'A cast produces a new value; `f` stays 3.75.'] },
    { q: 'What happens with `double big = 1e20; int n = (int)big;`?', options: ['Undefined behaviour: the truncated value does not fit in an `int`', '`n` is `INT_MAX`, because C clamps', '`n` is 1e20 modulo 2³²', 'A compile error'], answer: 0,
      why: 'Converting a floating value to an integer type whose range cannot hold it is undefined. Check the range first, as in `x > (double)INT_MIN - 1 && x < (double)INT_MAX + 1`.',
      wrong: ['', 'C does not clamp floating to integer conversions; the result is not defined at all.', 'The modulo rule is for conversions **from integers** to unsigned types, not from floating types.', 'It compiles: the value of `big` is only known at run time in general.'] },
    { q: 'Why does `float f = 16777217;` store 16777216?', options: ['A `float` has 24 bits of precision, and 16777217 needs 25, so it is rounded to the nearest representable value', 'Because `float` truncates the last digit of every integer', 'Because 16777217 overflows a `float`', 'Because the `int` is narrowed to 16 bits first'], answer: 0,
      why: 'Every integer up to 2²⁴ = 16,777,216 is exact in a `float`; beyond that only some are, and 16,777,217 rounds to 16,777,216. A `double` (53 bits) would keep it exactly.',
      wrong: ['', '`float` rounds in binary, not by dropping decimal digits; most small integers are exact.', 'A `float` reaches about 3.4e38; the problem is precision, not range.', 'There is no 16-bit step: the `int` is converted to `float` directly.'] },
    { q: 'Which gcc option makes the compiler warn about implicit conversions that may change a value, such as `int i = 3.7;`?', options: ['`-Wconversion`', '`-Wall`', '`-Wextra`', '`-std=c17`'], answer: 0,
      why: 'Lossy implicit conversions are silent under `-Wall -Wextra`; `-Wconversion` reports them. A cast marks the conversions you intend.',
      wrong: ['', '`-Wall` does not include `-Wconversion`.', '`-Wextra` does not include it either (it adds `-Wsign-compare`, but not the general conversion warnings).', 'This only selects the language standard; it enables no warnings.'] },
  ] },
];
