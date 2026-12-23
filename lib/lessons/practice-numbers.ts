import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared conventions for this module: input is read with scanf; "invalid input" (not a number) and
   "out of range" (a number the program does not accept) are printed and main returns 1. */

export const lesson: Lesson = {
  id: 'practice-numbers',
  group: 'Practice',
  title: 'Practice: number programs',
  icon: 'Hash',
  color: '#5f3dc4',
  tagline: 'Twenty classic programs on integers: parity, sign, leap years, factorials, Fibonacci, primes, digit tricks, GCD and LCM, and base conversion.',
  minutes: 120,
  keyPoints: [
    '`n % 10` is the last decimal digit and `n / 10` drops it: most digit programs are a `while (n != 0)` loop built on these two operations.',
    'In C, `%` keeps the sign of the left operand: `-7 % 2` is `-1`, so test evenness with `n % 2 == 0`, not `n % 2 == 1`.',
    'Signed overflow is undefined behaviour. Pick a wider type (`long long`, `unsigned long long`) or check a limit before the result can grow too large.',
    'Always check the return value of `scanf`: it returns the number of values it stored, so `!= 1` means the input was not a number.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads its input from standard input and prints its result followed by a newline. Unless the task says otherwise, the rules are the same for all of them: if `scanf` cannot read a number, the program prints `invalid input` and returns 1; if it reads a number the task does not accept (for example a negative year), it prints `out of range` and returns 1. Numbers in the tests always fit in an `int`; a value outside that range is never tested, because `scanf("%d")` has undefined behaviour for it. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output (and exit status) must match those of a reference solution exactly. Input checking is explained in [[input-validation]]; digit loops in [[while-loop]] and [[integer-division]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'pn-even-odd', level: 'easy', title: 'Even or odd', uses: ['if-else', 'arith-operators', 'input-validation'],
      task: 'Read an integer `n` and print `n is even` or `n is odd` (with the number in place of `n`, for example `-7 is odd`).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n % 2 == 0)
        printf("%d is even\\n", n);
    else
        printf("%d is odd\\n", n);
    return 0;
}`,
      tests: [{ stdin: '4\n' }, { stdin: '-7\n', label: 'negative' }, { stdin: '0\n', label: 'zero' }, { stdin: 'abc\n', label: 'not a number' }, { stdin: '15\n', label: 'positive odd' }, { stdin: '-2147483648\n', label: 'INT_MIN (negative even)' }],
      hints: ['`-7 % 2` is `-1` in C, so compare the remainder with 0 rather than with 1.'] }),
    practice({ id: 'pn-sign', level: 'easy', title: 'Positive, negative or zero', uses: ['else-if', 'input-validation'],
      task: 'Read an integer and print `positive`, `negative` or `zero`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n > 0)
        printf("positive\\n");
    else if (n < 0)
        printf("negative\\n");
    else
        printf("zero\\n");
    return 0;
}`,
      tests: [{ stdin: '15\n' }, { stdin: '-3\n' }, { stdin: '0\n', label: 'zero' }, { stdin: 'x\n', label: 'not a number' }, { stdin: '2147483647\n', label: 'INT_MAX' }, { stdin: '-2147483648\n', label: 'INT_MIN' }],
      hints: ['Three outcomes need an `if`, an `else if` and a final `else`.'] }),
    practice({ id: 'pn-largest', level: 'easy', title: 'Largest of three numbers', uses: ['if-else', 'logical-operators', 'input-validation'],
      task: 'Read three integers and print `largest N`, where N is the largest of them. If any of the three is not a number, print `invalid input`.',
      solution: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    if (scanf("%d %d %d", &a, &b, &c) != 3) {
        printf("invalid input\\n");
        return 1;
    }
    int max = a;
    if (b > max)
        max = b;
    if (c > max)
        max = c;
    printf("largest %d\\n", max);
    return 0;
}`,
      tests: [{ stdin: '3 9 2\n' }, { stdin: '-5 -1 -9\n', label: 'all negative' }, { stdin: '7 7 7\n', label: 'all equal' }, { stdin: '1 two 3\n', label: 'not a number' }, { stdin: '1 2 9\n', label: 'largest last' }, { stdin: '5 3\n', label: 'only two numbers' }],
      hints: ['`scanf` returns how many values it stored: compare it with 3.', 'Start with `max = a`, then let `b` and `c` replace it if they are larger.'] }),
    practice({ id: 'pn-leap-year', level: 'easy', title: 'Leap year', uses: ['logical-operators', 'if-else', 'input-validation'],
      task: 'Read a year (1 or later; otherwise print `out of range`) and print `YEAR is a leap year` or `YEAR is not a leap year`. In the Gregorian calendar a year is a leap year if it is divisible by 4, except that years divisible by 100 are not, unless they are also divisible by 400.',
      solution: `#include <stdio.h>

int main(void)
{
    int y;
    if (scanf("%d", &y) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (y < 1) {
        printf("out of range\\n");
        return 1;
    }
    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)
        printf("%d is a leap year\\n", y);
    else
        printf("%d is not a leap year\\n", y);
    return 0;
}`,
      tests: [{ stdin: '2024\n' }, { stdin: '1900\n', label: 'divisible by 100' }, { stdin: '2000\n', label: 'divisible by 400' }, { stdin: '-5\n', label: 'out of range' }, { stdin: '2023\n', label: 'not divisible by 4' }, { stdin: '1\n', label: 'smallest year' }, { stdin: '0\n', label: 'year 0 is out of range' }],
      hints: ['The whole rule fits in one condition: `(y % 4 == 0 && y % 100 != 0) || y % 400 == 0`.'] }),
    practice({ id: 'pn-table', level: 'easy', title: 'Multiplication table', uses: ['for-loop', 'fn:printf', 'input-validation'],
      task: 'Read an integer `n` between -1000 and 1000 (otherwise print `out of range`) and print its multiplication table from 1 to 10, one line each in the form `n x i = product`, for example `7 x 3 = 21`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < -1000 || n > 1000) {
        printf("out of range\\n");
        return 1;
    }
    for (int i = 1; i <= 10; i++)
        printf("%d x %d = %d\\n", n, i, n * i);
    return 0;
}`,
      tests: [{ stdin: '7\n' }, { stdin: '-3\n', label: 'negative' }, { stdin: '0\n', label: 'zero' }, { stdin: '5000\n', label: 'out of range' }, { stdin: '1000\n', label: 'upper limit' }, { stdin: '-1000\n', label: 'lower limit' }, { stdin: '-1001\n', label: 'just below the range' }],
      hints: ['The range check keeps `n * 10` far away from `INT_MAX`, so the multiplication cannot overflow.'] }),
    practice({ id: 'pn-sum-digits', level: 'easy', title: 'Sum of digits', uses: ['while-loop', 'integer-division', 'input-validation'],
      task: 'Read an integer and print `sum N`, the sum of its decimal digits. The sign is ignored: the digit sum of `-907` is 16.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    int sum = 0;
    while (n != 0) {
        int d = n % 10;      /* negative when n is negative */
        sum += d < 0 ? -d : d;
        n /= 10;
    }
    printf("sum %d\\n", sum);
    return 0;
}`,
      tests: [{ stdin: '12345\n' }, { stdin: '-907\n', label: 'negative' }, { stdin: '0\n', label: 'zero' }, { stdin: '2147483647\n', label: 'INT_MAX' }, { stdin: '-2147483648\n', label: 'INT_MIN' }, { stdin: 'x\n', label: 'not a number' }],
      hints: ['`n % 10` is the last digit and `n /= 10` removes it.', 'Do not write `n = -n` for a negative number: `-INT_MIN` overflows. Make each digit positive instead.'] }),
    practice({ id: 'pn-reverse', level: 'easy', title: 'Reverse a number', uses: ['while-loop', 'integer-division', 'input-validation'],
      task: 'Read an integer and print its digits in reverse order as a number, keeping the sign: `1234` gives `4321`, `-560` gives `-65` (leading zeros disappear). The reverse of a large `int` may not fit in an `int` (2147483647 reversed is 7463847412), so build it in a `long long`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    long long rev = 0;   /* at most 10 digits: always fits */
    while (n != 0) {
        rev = rev * 10 + n % 10;   /* n % 10 carries the sign */
        n /= 10;
    }
    printf("%lld\\n", rev);
    return 0;
}`,
      tests: [{ stdin: '1234\n' }, { stdin: '-560\n', label: 'negative, trailing zero' }, { stdin: '0\n', label: 'zero' }, { stdin: '2147483647\n', label: 'reverse exceeds int' }, { stdin: '-2147483648\n', label: 'INT_MIN' }, { stdin: '1000\n', label: 'trailing zeros' }],
      hints: ['Each step: `rev = rev * 10 + last digit`, then drop the last digit.', 'For a negative `n`, `n % 10` is negative too, so the sign comes out right without any special case.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'pn-factorial', level: 'medium', title: 'Factorial', uses: ['for-loop', 'if-else', 'input-validation'],
      task: 'Read an integer `n` and print `n! = VALUE`, computed in an `unsigned long long`. The largest factorial that fits is 20! = 2432902008176640000, so for `n` greater than 20 print `n! is too large for unsigned long long` (for example `21! is too large for unsigned long long`). For a negative `n` print `out of range`. Both cases return 1. Remember that 0! = 1.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 0) {
        printf("out of range\\n");
        return 1;
    }
    if (n > 20) {
        printf("%d! is too large for unsigned long long\\n", n);
        return 1;
    }
    unsigned long long f = 1;
    for (int i = 2; i <= n; i++)
        f *= i;
    printf("%d! = %llu\\n", n, f);
    return 0;
}`,
      tests: [{ stdin: '0\n', label: '0! = 1' }, { stdin: '20\n', label: 'largest that fits' }, { stdin: '21\n', label: 'too large' }, { stdin: '-3\n', label: 'negative' }, { stdin: '5\n' }, { stdin: '1\n', label: '1! = 1' }],
      hints: ['Check the limit before the loop: once the product has wrapped around, the wrong answer cannot be detected.', 'Print an `unsigned long long` with `%llu`.'] }),
    practice({ id: 'pn-fibonacci', level: 'medium', title: 'Fibonacci series', uses: ['for-loop', 'loop-patterns', 'input-validation'],
      task: 'Read `n` and print the first `n` Fibonacci numbers on one line, separated by single spaces, starting `0 1 1 2 3 5`. Use `unsigned long long`: the 94th number (12200160415121876738) is the last one that fits, so `n` must be between 1 and 94, otherwise print `out of range`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 1 || n > 94) {
        printf("out of range\\n");
        return 1;
    }
    unsigned long long a = 0, b = 1;   /* the current number and the next */
    for (int i = 0; i < n; i++) {
        printf(i ? " %llu" : "%llu", a);
        unsigned long long next = a + b;   /* for n near 94 this wraps in the last steps (defined for unsigned); those values are never printed */
        a = b;
        b = next;
    }
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '10\n' }, { stdin: '1\n', label: 'one term' }, { stdin: '94\n', label: 'largest n' }, { stdin: '0\n', label: 'out of range' }, { stdin: '2\n', label: 'two terms' }, { stdin: '95\n', label: 'n = 95 is out of range' }],
      hints: ['Keep two variables, the current number and the next one, and shift them along each step.'] }),
    practice({ id: 'pn-prime', level: 'medium', title: 'Prime number', uses: ['for-loop', 'function-definition', 'return-values', 'input-validation'],
      task: 'Read an integer and print `N is prime` or `N is not prime`. Numbers below 2 (including 0, 1 and all negatives) are not prime.',
      solution: `#include <stdio.h>

static int is_prime(int n)
{
    if (n < 2)
        return 0;
    for (int i = 2; i <= n / i; i++)   /* i <= n / i means i * i <= n, without overflow */
        if (n % i == 0)
            return 0;
    return 1;
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    printf(is_prime(n) ? "%d is prime\\n" : "%d is not prime\\n", n);
    return 0;
}`,
      tests: [{ stdin: '2\n', label: 'smallest prime' }, { stdin: '91\n', label: '7 x 13' }, { stdin: '1\n', label: 'one' }, { stdin: '2147483647\n', label: 'INT_MAX is prime' }, { stdin: '49\n', label: 'square of a prime' }, { stdin: '-7\n', label: 'negative' }],
      hints: ['A divisor larger than the square root comes paired with one smaller than it, so testing up to the square root is enough.', 'Write the loop condition as `i <= n / i`: `i * i <= n` overflows when n is close to `INT_MAX`.'] }),
    practice({ id: 'pn-palindrome', level: 'medium', title: 'Palindrome number', uses: ['while-loop', 'integer-division', 'input-validation'],
      task: 'Read an integer and print `N is a palindrome` if its digits read the same backwards, otherwise `N is not a palindrome`. A negative number is not a palindrome (the minus sign has no partner).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    long long rev = 0;   /* the reverse may not fit in an int */
    for (int m = n; m > 0; m /= 10)
        rev = rev * 10 + m % 10;
    if (n >= 0 && rev == n)
        printf("%d is a palindrome\\n", n);
    else
        printf("%d is not a palindrome\\n", n);
    return 0;
}`,
      tests: [{ stdin: '12321\n' }, { stdin: '10\n', label: 'trailing zero' }, { stdin: '-121\n', label: 'negative' }, { stdin: '0\n', label: 'zero' }, { stdin: '1231\n', label: 'same first and last digit' }, { stdin: '7\n', label: 'one digit' }],
      hints: ['Reverse a copy of the number and compare the reverse with the original.'] }),
    practice({ id: 'pn-gcd', level: 'medium', title: 'GCD (greatest common divisor)', uses: ['while-loop', 'arith-operators', 'input-validation'],
      task: 'Read two integers and print `gcd G`, their greatest common divisor, which is never negative. Use Euclid\'s algorithm: replace `(a, b)` with `(b, a % b)` until `b` is 0; then `a` is the answer. By convention gcd(0, 0) is 0. Work in `long long`: the gcd of -2147483648 and 0 is 2147483648, which does not fit in an `int`.',
      solution: `#include <stdio.h>

int main(void)
{
    int x, y;
    if (scanf("%d %d", &x, &y) != 2) {
        printf("invalid input\\n");
        return 1;
    }
    long long a = x < 0 ? -(long long)x : x;   /* negate as long long: -INT_MIN does not fit in an int */
    long long b = y < 0 ? -(long long)y : y;
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    printf("gcd %lld\\n", a);
    return 0;
}`,
      tests: [{ stdin: '48 18\n' }, { stdin: '-12 18\n', label: 'negative' }, { stdin: '0 0\n', label: 'both zero' }, { stdin: '-2147483648 0\n', label: 'INT_MIN' }, { stdin: '0 7\n', label: 'one zero' }, { stdin: '17 5\n', label: 'coprime' }, { stdin: '12\n', label: 'second number missing' }],
      hints: ['Take absolute values first, but convert to `long long` before negating.', 'If `a < b`, the first step simply swaps them, so no special case is needed.'] }),
    practice({ id: 'pn-lcm', level: 'medium', title: 'LCM (least common multiple)', uses: ['while-loop', 'function-definition', 'input-validation'],
      task: 'Read two integers and print `lcm L`, their least common multiple, which is never negative; if either number is 0, the LCM is 0. Use `lcm = |a| / gcd(a, b) * |b|` in `long long`. Dividing first keeps the intermediate value small; even for the largest inputs the result is below 2^62 and fits.',
      solution: `#include <stdio.h>

static long long gcd(long long a, long long b)
{
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int main(void)
{
    int x, y;
    if (scanf("%d %d", &x, &y) != 2) {
        printf("invalid input\\n");
        return 1;
    }
    long long a = x < 0 ? -(long long)x : x;
    long long b = y < 0 ? -(long long)y : y;
    long long l = (a == 0 || b == 0) ? 0 : a / gcd(a, b) * b;
    printf("lcm %lld\\n", l);
    return 0;
}`,
      tests: [{ stdin: '4 6\n' }, { stdin: '-4 6\n', label: 'negative' }, { stdin: '0 5\n', label: 'zero' }, { stdin: '2147483647 2147483646\n', label: 'large' }, { stdin: '0 0\n', label: 'both zero' }, { stdin: '3 5\n', label: 'coprime' }, { stdin: '-4 -6\n', label: 'both negative' }],
      hints: ['Handle 0 separately: gcd(0, 0) is 0 and you must not divide by it.', 'Divide before multiplying: `a / g * b`, not `a * b / g`.'] }),
    practice({ id: 'pn-dec-to-bin', level: 'medium', title: 'Decimal to binary', uses: ['while-loop', 'integer-division', 'input-validation'],
      task: 'Read a non-negative integer (a negative one prints `out of range`) and print it in binary, without leading zeros: `10` gives `1010`, `0` gives `0`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 0) {
        printf("out of range\\n");
        return 1;
    }
    char bits[32];
    int len = 0;
    do {
        bits[len++] = (char)('0' + n % 2);   /* lowest bit first */
        n /= 2;
    } while (n > 0);
    while (len > 0)
        putchar(bits[--len]);                /* print in reverse */
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '10\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '1\n', label: 'one' }, { stdin: '2147483647\n', label: 'INT_MAX' }, { stdin: '256\n', label: 'power of two' }, { stdin: '-1\n', label: 'negative' }],
      hints: ['`n % 2` gives the bits from the lowest up; store them and print them backwards.', 'A `do`/`while` loop runs at least once, so 0 prints as `0`.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'pn-primes-range', level: 'hard', title: 'Primes in a range', uses: ['nested-loops', 'function-definition', 'input-validation'],
      task: 'Read two integers `a` and `b` and print every prime `p` with `a <= p <= b` on one line, separated by single spaces. If there are none (including when `a > b`), print `none`.',
      solution: `#include <stdio.h>

static int is_prime(long long n)
{
    if (n < 2)
        return 0;
    for (long long i = 2; i <= n / i; i++)
        if (n % i == 0)
            return 0;
    return 1;
}

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) {
        printf("invalid input\\n");
        return 1;
    }
    int found = 0;
    for (long long p = a; p <= b; p++)   /* long long: with an int, p++ would overflow when b is INT_MAX */
        if (is_prime(p)) {
            printf(found ? " %lld" : "%lld", p);
            found = 1;
        }
    printf(found ? "\\n" : "none\\n");
    return 0;
}`,
      tests: [{ stdin: '10 30\n' }, { stdin: '-10 1\n', label: 'no primes' }, { stdin: '20 10\n', label: 'a > b' }, { stdin: '2147483600 2147483647\n', label: 'up to INT_MAX' }, { stdin: '2 2\n', label: 'a = b = 2' }, { stdin: '24 28\n', label: 'gap without primes (25 = 5 x 5)' }],
      hints: ['Reuse an `is_prime` function and call it for every number in the range.', 'If `b` is `INT_MAX`, an `int` counter can never become larger than `b`: `p++` would overflow. Use a wider counter.'] }),
    practice({ id: 'pn-armstrong', level: 'hard', title: 'Armstrong number', uses: ['nested-loops', 'integer-division', 'input-validation'],
      task: 'A number with k digits is an Armstrong number if the sum of its digits, each raised to the power k, equals the number: 153 = 1³ + 5³ + 3³. Read a non-negative integer (a negative one prints `out of range`) and print `N is an Armstrong number` or `N is not an Armstrong number`. Compute the powers with integer multiplication, not `pow`, and the sum in `long long` (for 10-digit numbers it can exceed `INT_MAX`).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 0) {
        printf("out of range\\n");
        return 1;
    }
    int k = 0;
    int m = n;
    do {                 /* count the digits; 0 has one */
        k++;
        m /= 10;
    } while (m > 0);
    long long sum = 0;
    for (m = n; m > 0; m /= 10) {
        long long p = 1;
        for (int i = 0; i < k; i++)
            p *= m % 10;
        sum += p;
    }
    if (sum == n)
        printf("%d is an Armstrong number\\n", n);
    else
        printf("%d is not an Armstrong number\\n", n);
    return 0;
}`,
      tests: [{ stdin: '153\n' }, { stdin: '9474\n', label: 'four digits' }, { stdin: '100\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '9\n', label: 'one digit' }, { stdin: '-153\n', label: 'negative' }, { stdin: '2147483647\n', label: 'INT_MAX: sum exceeds int' }],
      hints: ['Two passes: first count the digits, then add up the powers.', 'A power is a small inner loop: start at 1 and multiply by the digit k times.'] }),
    practice({ id: 'pn-perfect', level: 'hard', title: 'Perfect number', uses: ['for-loop', 'integer-division', 'input-validation'],
      task: 'A perfect number equals the sum of its proper divisors (all divisors except itself): 28 = 1 + 2 + 4 + 7 + 14. Read an integer of at least 1 (otherwise print `out of range`) and print `N is perfect` or `N is not perfect`. 1 is not perfect: it has no proper divisors.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 1) {
        printf("out of range\\n");
        return 1;
    }
    long long sum = n > 1 ? 1 : 0;      /* 1 divides every n > 1 */
    for (int i = 2; i <= n / i; i++)    /* divisors come in pairs i and n / i */
        if (n % i == 0) {
            sum += i;
            if (i != n / i)
                sum += n / i;
        }
    printf(sum == n ? "%d is perfect\\n" : "%d is not perfect\\n", n);
    return 0;
}`,
      tests: [{ stdin: '6\n' }, { stdin: '8128\n', label: 'fourth perfect number' }, { stdin: '12\n', label: 'divisor sum too large' }, { stdin: '1\n', label: 'one' }, { stdin: '33550336\n', label: 'fifth perfect number' }, { stdin: '0\n', label: 'zero is out of range' }],
      hints: ['Looping only up to the square root and adding both `i` and `n / i` is much faster than testing every number below n.', 'For a square such as 36, do not add the root 6 twice.'] }),
    practice({ id: 'pn-strong', level: 'hard', title: 'Strong number', uses: ['while-loop', 'for-loop', 'input-validation'],
      task: 'A strong number equals the sum of the factorials of its digits: 145 = 1! + 4! + 5!. Read a non-negative integer (a negative one prints `out of range`) and print `N is a strong number` or `N is not a strong number`. Note that 0 is not strong: its digit 0 gives 0! = 1.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 0) {
        printf("out of range\\n");
        return 1;
    }
    long fact[10];                /* fact[d] = d! for every digit d */
    fact[0] = 1;
    for (int d = 1; d < 10; d++)
        fact[d] = fact[d - 1] * d;
    long sum = 0;
    int m = n;
    do {
        sum += fact[m % 10];
        m /= 10;
    } while (m > 0);
    if (sum == n)
        printf("%d is a strong number\\n", n);
    else
        printf("%d is not a strong number\\n", n);
    return 0;
}`,
      tests: [{ stdin: '145\n' }, { stdin: '40585\n', label: 'largest strong number' }, { stdin: '123\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '1\n', label: 'one' }, { stdin: '2\n', label: 'two' }, { stdin: '-1\n', label: 'negative' }],
      hints: ['Compute the ten factorials 0! to 9! once, into an array, instead of recomputing them for every digit.', 'Use a `do`/`while` loop so that the digit of 0 is counted.'] }),
    practice({ id: 'pn-bin-to-dec', level: 'hard', title: 'Binary to decimal', uses: ['for-loop', 'input-validation', 'scanf-input'],
      task: 'Read a binary number as a string of `0` and `1` characters (at most 64 digits) and print its value in decimal, using `unsigned long long`. If the string contains any other character, print `invalid input`; if it is longer than 64 digits, print `out of range`.',
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[101];
    if (scanf("%100s", s) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    size_t len = strlen(s);
    for (size_t i = 0; i < len; i++)
        if (s[i] != '0' && s[i] != '1') {
            printf("invalid input\\n");
            return 1;
        }
    if (len > 64) {
        printf("out of range\\n");
        return 1;
    }
    unsigned long long v = 0;
    for (size_t i = 0; i < len; i++)
        v = v * 2 + (unsigned long long)(s[i] - '0');   /* shift left, add the next bit */
    printf("%llu\\n", v);
    return 0;
}`,
      tests: [{ stdin: '1010\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '1111111111111111111111111111111111111111111111111111111111111111\n', label: '64 ones' }, { stdin: '102\n', label: 'not binary' }, { stdin: '0011\n', label: 'leading zeros' }, { stdin: '10000000000000000000000000000000000000000000000000000000000000000\n', label: '65 digits' }],
      hints: ['Read the digits as text with `%100s` (a width stops `scanf` from overflowing the array).', 'Go left to right: `v = v * 2 + bit`.'] }),
    practice({ id: 'pn-dec-to-hex', level: 'hard', title: 'Decimal to hexadecimal', uses: ['hexadecimal', 'while-loop', 'input-validation'],
      task: 'Read a non-negative integer (a negative one prints `out of range`) and print it in hexadecimal with upper-case digits and no `0x` prefix: `255` gives `FF`. Do the conversion yourself with `% 16` and `/ 16`, not with `printf("%X")`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    if (n < 0) {
        printf("out of range\\n");
        return 1;
    }
    const char *digits = "0123456789ABCDEF";
    char hex[16];
    int len = 0;
    do {
        hex[len++] = digits[n % 16];   /* lowest digit first */
        n /= 16;
    } while (n > 0);
    while (len > 0)
        putchar(hex[--len]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '255\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '2147483647\n', label: 'INT_MAX' }, { stdin: '-1\n', label: 'negative' }, { stdin: '10\n', label: 'first letter digit' }, { stdin: '16\n', label: 'two digits' }],
      hints: ['The string `"0123456789ABCDEF"` turns a remainder 0–15 into its digit: `digits[n % 16]`.', 'Same method as decimal to binary, with 16 instead of 2.'] }),
  ],
};
