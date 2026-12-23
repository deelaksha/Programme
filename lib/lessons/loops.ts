import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'loops',
  group: 'Control flow',
  title: 'Loops',
  icon: 'Repeat',
  color: '#1864ab',
  tagline: 'while, do-while and for; break and continue; nested loops; and the patterns that most loops follow.',
  minutes: 75,
  keyPoints: [
    '`while (c) body` tests first, so the body may run zero times; `do body while (c);` tests after, so it runs at least once.',
    '`for (init; condition; update) body` is a `while` loop with its three control parts in one place; a variable declared in `init` exists only inside the loop.',
    'Every loop needs something in the body or the update that eventually makes the condition false; otherwise it never ends.',
    '`break` leaves the innermost loop (or switch) at once; `continue` skips the rest of this iteration and goes to the next test (in a `for`, to the update first).',
    'Count iterations carefully: `for (i = 0; i < n; i++)` runs `n` times with `i` from 0 to `n - 1`. `<=` there is the classic off-by-one error.',
    'Most loops follow a few patterns: count, sum, find the largest, search, read until the end of input, validate until correct.',
  ],
  blocks: [
    { t: 'p', text: 'A **loop** (an iteration statement) runs a statement repeatedly while a condition holds. Loops are how a program handles any amount of data: every line of a file, every element of an array, every packet that arrives, every digit of a number.' },
    { t: 'p', text: 'C has three loop statements: `while`, `do … while` and `for`. All three can do everything the others can; each fits a different situation. Two jump statements, `break` and `continue`, adjust a loop from inside.' },
    { t: 'note', tone: 'info', title: 'The loop simulator', text: 'The traces on these pages are real runs recorded with gdb. **Play** runs the loop at the chosen speed; **Next** and **Previous** move one line at a time; the note "stop N on this line" counts iterations. Long loops are recorded up to a step limit, the iteration cap, so even an endless loop can be shown safely.' },

    /* ───────────────────────── while ───────────────────────── */
    { t: 'h', slug: 'the-while-loop', text: 'The while loop', id: 'while-loop' },
    { t: 'code', code: `while (condition)
    statement`, caption: 'Syntax' },
    { t: 'list', items: [
      '**1.** Evaluate `condition`. If it is zero, the loop ends: continue after it.',
      '**2.** Otherwise run `statement` (usually a block), then go back to step 1.',
      'Because the test comes first, the body may run **zero times**.',
    ] },
    { t: 'trace', id: 'loops-trace-while', title: 'Counting down', explain: 'Watch the condition line run before every iteration, including the last one that ends the loop. After the loop, `n` is 0: the value that made the condition false.',
      code: `#include <stdio.h>

int main(void)
{
    int n = 3;
    while (n > 0) {
        printf("%d... ", n);
        n--;
    }
    printf("lift-off! n is now %d\\n", n);
    return 0;
}` },
    { t: 'p', text: 'Use `while` when you do not know in advance how many times the loop will run: until the input ends, until a value converges, until the user types `quit`.' },
    { t: 'example', id: 'loops-while-1', title: 'Digits of a number', stdin: '90210\n',
      explain: '`n % 10` is the last digit and `n /= 10` removes it, so the loop runs once per digit. The number of iterations depends on the input.',
      code: `#include <stdio.h>

int main(void)
{
    long n;
    if (scanf("%ld", &n) != 1 || n < 0)
        return 1;
    long reversed = 0;
    int digits = 0;
    while (n > 0) {
        reversed = reversed * 10 + n % 10;
        n /= 10;
        digits++;
    }
    printf("%d digits, reversed: %ld\\n", digits, reversed);
    return 0;
}`,
      tryThis: ['Try 0: how many digits does the program report, and why? (The `do … while` page fixes this.)'] },

    /* ───────────────────────── do-while ───────────────────────── */
    { t: 'visual', name: 'loopLab', preset: 'count' },
    { t: 'h', slug: 'the-do-while-loop', text: 'The do … while loop', id: 'do-while-loop' },
    { t: 'code', code: `do
    statement
while (condition);`, caption: 'Syntax: note the semicolon' },
    { t: 'p', text: 'The body runs first and the condition is tested **after** each iteration, so the body always runs **at least once**. That fits "do something, then decide whether to repeat": a menu shown at least once, input read until it is valid, a number with at least one digit.' },
    { t: 'trace', id: 'loops-trace-do', title: 'Asking until the answer is valid', stdin: '0\n15\n7\n',
      explain: 'The first two answers are out of range, so the condition at the bottom sends execution back to the top twice.',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    do {
        printf("pick 1-10: ");
        if (scanf("%d", &n) != 1)
            return 1;
        printf("%d\\n", n);
    } while (n < 1 || n > 10);
    printf("you picked %d\\n", n);
    return 0;
}` },
    { t: 'exercise', id: 'loops-ex-digits', kind: 'fix', title: 'Zero has one digit',
      task: 'This program counts the digits of a non-negative number, but reports `0 digits` for 0. Change the loop so 0 has 1 digit while every other number still works.',
      starter: `#include <stdio.h>

int main(void)
{
    int n, digits = 0;
    scanf("%d", &n);
    while (n > 0) {
        n /= 10;
        digits++;
    }
    printf("%d digits\\n", digits);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int n, digits = 0;
    scanf("%d", &n);
    do {
        n /= 10;
        digits++;
    } while (n > 0);
    printf("%d digits\\n", digits);
    return 0;
}`,
      tests: [{ stdin: '0\n' }, { stdin: '7\n' }, { stdin: '12345\n' }, { stdin: '100\n' }, { stdin: '9\n' }, { stdin: '10\n' }, { stdin: '2147483647\n', label: 'INT_MAX' }],
      hints: ['Which loop always runs its body at least once?'] },

    /* ───────────────────────── for ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'do-while' },
    { t: 'h', slug: 'the-for-loop', text: 'The for loop', id: 'for-loop' },
    { t: 'code', code: `for (init; condition; update)
    statement`, caption: 'Syntax' },
    { t: 'list', items: [
      '**1.** `init` runs once. It may declare variables (`int i = 0`); those exist only inside the loop.',
      '**2.** `condition` is tested; if it is zero, the loop ends.',
      '**3.** `statement` runs.',
      '**4.** `update` runs (usually `i++`), then back to step 2.',
      'Any of the three parts may be empty; an empty condition counts as true, so `for (;;)` loops forever.',
    ] },
    { t: 'p', text: 'It is exactly equivalent to `{ init; while (condition) { statement update; } }`, except that `continue` in the body still runs the `update`. The advantage is readability: everything that controls the loop is on one line.' },
    { t: 'trace', id: 'loops-trace-for', title: 'A for loop, step by step', explain: 'Notice the order on line 6: test, body, update, test, body, update… gdb stops on line 6 for the test and the update. `i` disappears from the variables when the loop ends: its scope was the loop.',
      code: `#include <stdio.h>

int main(void)
{
    int sum = 0;
    for (int i = 1; i <= 4; i++) {
        sum += i;
        printf("i = %d, sum = %d\\n", i, sum);
    }
    printf("total %d\\n", sum);
    return 0;
}` },
    { t: 'table', head: ['Loop header', 'Values of i', 'Iterations'], rows: [
      ['`for (i = 0; i < n; i++)`', '0, 1, …, n−1', 'n: **the standard form**'],
      ['`for (i = 1; i <= n; i++)`', '1, 2, …, n', 'n'],
      ['`for (i = n - 1; i >= 0; i--)`', 'n−1, …, 0', 'n (backwards; needs a **signed** i)'],
      ['`for (i = 0; i < n; i += 2)`', '0, 2, 4, …', '⌈n/2⌉'],
      ['`for (i = 1; i < n; i *= 2)`', '1, 2, 4, 8, …', 'about log₂ n'],
      ['`for (i = 0; i <= n; i++)`', '0, …, n', '**n + 1**: the off-by-one bug when n is a size'],
    ] },
    { t: 'example', id: 'loops-for-1', title: 'A multiplication table', stdin: '7\n',
      explain: '`%2d` and `%3d` keep the columns aligned ([[fmt:width]]).',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    for (int i = 1; i <= 10; i++)
        printf("%2d x %d = %3d\\n", i, n, i * n);
    return 0;
}` },
    { t: 'exercise', id: 'loops-ex-sum', kind: 'write', title: 'Sum of the odd numbers',
      task: 'Read `n` and print the sum of all odd numbers from 1 to `n` inclusive, as `sum = S`. For 10 the answer is `sum = 25` (1 + 3 + 5 + 7 + 9). For 0 it is 0.',
      starter: `#include <stdio.h>

int main(void)
{
    int n, sum = 0;
    scanf("%d", &n);
    /* your loop here */
    printf("sum = %d\\n", sum);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int n, sum = 0;
    scanf("%d", &n);
    for (int i = 1; i <= n; i += 2)
        sum += i;
    printf("sum = %d\\n", sum);
    return 0;
}`,
      tests: [{ stdin: '10\n' }, { stdin: '1\n' }, { stdin: '0\n' }, { stdin: '9\n' }, { stdin: '100\n' }],
      hints: ['Start at 1 and step by 2.'] },

    /* ───────────────────────── break / continue ───────────────────────── */
    { t: 'visual', name: 'loopLab', preset: 'sum' },
    { t: 'h', slug: 'break-and-continue', text: 'break and continue', id: 'break-continue' },
    { t: 'table', head: ['Statement', 'Effect', 'Typical use'], rows: [
      ['`break;`', 'leaves the innermost enclosing loop (or `switch`) immediately', 'stop searching once found; leave on a sentinel value'],
      ['`continue;`', 'ends this iteration: a `while`/`do` goes to its test, a `for` to its update', 'skip invalid or uninteresting items'],
    ] },
    { t: 'trace', id: 'loops-trace-break', title: 'Searching with break', explain: 'The loop stops as soon as the value is found: elements after index 2 are never examined. `continue` skips the negative entry without the rest of the body.',
      code: `#include <stdio.h>

int main(void)
{
    int data[] = { 4, -1, 9, 7, 9 };
    int n = 5, wanted = 9, found = -1;
    for (int i = 0; i < n; i++) {
        if (data[i] < 0)
            continue;
        printf("checking data[%d] = %d\\n", i, data[i]);
        if (data[i] == wanted) {
            found = i;
            break;
        }
    }
    printf("found at index %d\\n", found);
    return 0;
}` },
    { t: 'p', text: '`break` leaves only **one** level: in nested loops it ends the inner loop and the outer one carries on. To leave several levels, use a flag variable, move the loops into a function and `return`, or (the one accepted use of `goto` in C) jump to a label after the loops ([[kw:goto]]).' },
    { t: 'p', text: 'Inside a `switch` that is inside a loop, `break` leaves the **switch**, not the loop. `continue` has no meaning for `switch`, so it applies to the loop.' },

    /* ───────────────────────── nested ───────────────────────── */
    { t: 'visual', name: 'loopLab', preset: 'continue' },
    { t: 'h', slug: 'nested-loops', text: 'Nested loops', id: 'nested-loops' },
    { t: 'p', text: 'A loop body can contain another loop. The inner loop runs **completely** for every iteration of the outer loop, so the inner body runs outer × inner times. Nested loops handle anything two-dimensional: rows and columns, every pair of items, a table, an image, a matrix.' },
    { t: 'trace', id: 'loops-trace-nested', title: 'A triangle of stars', explain: 'For row `r`, the inner loop prints `r` stars. Count how often line 8 runs: 1 + 2 + 3 = 6 times.',
      code: `#include <stdio.h>

int main(void)
{
    int rows = 3;
    for (int r = 1; r <= rows; r++) {
        for (int c = 1; c <= r; c++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}` },
    { t: 'example', id: 'loops-nested-1', title: 'Prime numbers by trial division', stdin: '50\n',
      explain: 'For each candidate `n`, the inner loop tries divisors up to √n (`d * d <= n`) and stops at the first one that divides. `break` leaves only the inner loop.',
      code: `#include <stdio.h>

int main(void)
{
    int limit, count = 0;
    if (scanf("%d", &limit) != 1)
        return 1;
    for (int n = 2; n <= limit; n++) {
        int prime = 1;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) {
                prime = 0;
                break;
            }
        }
        if (prime) {
            printf("%d ", n);
            count++;
        }
    }
    printf("\\n%d primes up to %d\\n", count, limit);
    return 0;
}` },
    { t: 'exercise', id: 'loops-ex-rect', kind: 'write', title: 'A hollow rectangle',
      task: 'Read a width and a height (both at least 2) and print a rectangle of `#` whose inside is spaces. For `5 3`:\n`#####`\n`#   #`\n`#####`',
      starter: `#include <stdio.h>

int main(void)
{
    int w, h;
    scanf("%d %d", &w, &h);
    /* two nested loops */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int w, h;
    scanf("%d %d", &w, &h);
    for (int r = 0; r < h; r++) {
        for (int c = 0; c < w; c++) {
            if (r == 0 || r == h - 1 || c == 0 || c == w - 1)
                putchar('#');
            else
                putchar(' ');
        }
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '5 3\n' }, { stdin: '2 2\n' }, { stdin: '4 5\n' }, { stdin: '2 4\n', label: 'width 2: no inside' }, { stdin: '6 2\n', label: 'height 2: no inside' }, { stdin: '3 3\n', label: 'one-space inside' }],
      hints: ['A cell is on the border if it is in the first or last row, or the first or last column.'] },

    /* ───────────────────────── patterns ───────────────────────── */
    { t: 'h', slug: 'loop-patterns', text: 'Loop patterns: count, sum, largest, until the end', id: 'loop-patterns' },
    { t: 'p', text: 'Most loops you will write follow one of a handful of patterns. Recognising them makes loops quick to write and easy to check.' },
    { t: 'table', head: ['Pattern', 'Before the loop', 'In the body', 'After'], rows: [
      ['Count', '`count = 0`', '`if (matches) count++;`', 'count'],
      ['Sum / average', '`sum = 0; n = 0`', '`sum += x; n++;`', '`n ? sum / n : 0`'],
      ['Largest / smallest', 'first value, or a flag', '`if (x > best) best = x;`', 'best'],
      ['Search', '`found = -1`', '`if (x == key) { found = i; break; }`', 'found'],
      ['Read until end', '—', '`while (scanf(...) == 1)` or `while ((c = getchar()) != EOF)`', '—'],
      ['Sentinel', '—', '`if (x == STOP) break;`', '—'],
    ] },
    { t: 'example', id: 'loops-patterns-1', title: 'Statistics of the input', stdin: '12 7 31 -4 18 9\n',
      explain: 'One pass reads every number until the input ends and keeps the count, sum, largest and smallest. Initialising `min` and `max` from the first value avoids guessing a starting value.',
      code: `#include <stdio.h>

int main(void)
{
    int x, n = 0, min = 0, max = 0;
    long sum = 0;
    while (scanf("%d", &x) == 1) {
        if (n == 0 || x < min) min = x;
        if (n == 0 || x > max) max = x;
        sum += x;
        n++;
    }
    if (n == 0) {
        printf("no numbers\\n");
        return 1;
    }
    printf("count %d, sum %ld, average %.2f, min %d, max %d\\n", n, sum, (double)sum / n, min, max);
    return 0;
}` },

    /* ───────────────────────── mistakes ───────────────────────── */
    { t: 'h', slug: 'infinite-loops-and-off-by-one', text: 'Infinite loops and off-by-one errors', id: 'loop-mistakes' },
    { t: 'p', text: 'Two kinds of mistake account for most loop bugs.' },
    { t: 'sub', text: 'Loops that never end' },
    { t: 'list', items: [
      'The body never changes what the condition tests: `while (i < 10) printf("%d", i);` without `i++`.',
      'The update goes the wrong way: `for (i = 10; i > 0; i++)`.',
      'A stray semicolon makes the body empty: `while (i < 10); { i++; }`.',
      'An unsigned counter can never be negative: `for (unsigned u = 5; u >= 0; u--)` wraps from 0 to 4294967295 ([[unsigned-wraparound]]). gcc warns: "comparison is always true".',
      'A floating-point counter may never hit an exact value: `for (double x = 0; x != 1.0; x += 0.1)` skips over 1.0 ([[float-comparison]]).',
    ] },
    { t: 'trace', id: 'loops-trace-endless', title: 'A loop that never ends', max: 30,
      explain: 'The body never changes `i`, so `i < 3` stays true forever. The recording stops at its step limit of 30; the real program would print `i = 0` until you stopped it (Ctrl+C in a terminal; the course runner stops it when its time limit is reached).',
      code: `#include <stdio.h>

int main(void)
{
    int i = 0;
    while (i < 3) {
        printf("i = %d\\n", i);
    }                               /* bug: i++ is missing */
    printf("done\\n");
    return 0;
}` },
    { t: 'sub', text: 'Off by one' },
    { t: 'p', text: 'Running a loop one time too many or too few. Check the first and the last iteration explicitly: what is the first value of the counter, what is the last one, and how many iterations is that? For an array of `n` elements the valid indexes are 0 to `n − 1`, so `i <= n` reads one element past the end, which is undefined behaviour.' },
    { t: 'exercise', id: 'loops-ex-offbyone', kind: 'fix', title: 'One star too many',
      task: 'The program should print exactly `n` stars on one line (for 4: `****`). It prints one too many. Fix the loop header.',
      starter: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    for (int i = 0; i <= n; i++)
        putchar('*');
    putchar('\\n');
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        putchar('*');
    putchar('\\n');
    return 0;
}`,
      tests: [{ stdin: '4\n' }, { stdin: '1\n' }, { stdin: '0\n' }, { stdin: '2\n' }, { stdin: '12\n' }],
      hints: ['List the values `i` takes for n = 1. How many are there?'] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'visual', name: 'loopLab', preset: 'off-by-one' },
    { t: 'h', slug: 'loops-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'loops-ex-collatz', kind: 'write', title: 'The Collatz sequence',
      task: 'Read a positive integer `n`. While `n` is not 1: if it is even, halve it; if it is odd, set it to `3n + 1`. Print every value on one line separated by spaces (starting with the input, ending with 1), then `steps: S` on the next line, where S is the number of changes. For 6: `6 3 10 5 16 8 4 2 1` and `steps: 8`.',
      starter: `#include <stdio.h>

int main(void)
{
    long n;
    scanf("%ld", &n);
    int steps = 0;
    /* your loop here */
    printf("steps: %d\\n", steps);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    long n;
    scanf("%ld", &n);
    int steps = 0;
    printf("%ld", n);
    while (n != 1) {
        if (n % 2 == 0)
            n /= 2;
        else
            n = 3 * n + 1;
        printf(" %ld", n);
        steps++;
    }
    printf("\\n");
    printf("steps: %d\\n", steps);
    return 0;
}`,
      tests: [{ stdin: '6\n' }, { stdin: '1\n' }, { stdin: '7\n' }, { stdin: '27\n' }, { stdin: '2\n' }, { stdin: '3\n' }, { stdin: '16\n', label: 'power of two: only halving' }],
      hints: ['Print the first value before the loop, then print each new value inside it.', 'The loop condition is `n != 1`.'] },
    { t: 'exercise', id: 'loops-ex-largest', kind: 'complete', level: 'easy', title: 'Count the numbers and find the largest',
      task: 'The program reads whole numbers until the input ends (or until something that is not a number). Complete the loop body so it counts the numbers and keeps the largest. It then prints `count = N, largest = L`, or `no numbers` if there were none. For `3 9 4` it prints `count = 3, largest = 9`; for `-5 -2 -9` it prints `count = 3, largest = -2`.',
      starter: `#include <stdio.h>

int main(void)
{
    int x, count = 0, largest = 0;
    while (scanf("%d", &x) == 1) {
        /* TODO: count x, and keep the largest value seen so far */
    }
    if (count == 0)
        printf("no numbers\\n");
    else
        printf("count = %d, largest = %d\\n", count, largest);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int x, count = 0, largest = 0;
    while (scanf("%d", &x) == 1) {
        if (count == 0 || x > largest)
            largest = x;
        count++;
    }
    if (count == 0)
        printf("no numbers\\n");
    else
        printf("count = %d, largest = %d\\n", count, largest);
    return 0;
}`,
      tests: [{ stdin: '3 9 4\n', label: 'largest in the middle' }, { stdin: '-5 -2 -9\n', label: 'all negative' }, { stdin: '7\n', label: 'one number' }, { stdin: '', label: 'empty input' }, { stdin: '1 2 x 9\n', label: 'stops at a non-number' }],
      hints: ['`count++` counts each number that was read.', 'Starting `largest` at 0 is wrong when every number is negative: let the first number become the largest (`count == 0`).'],
      explain: 'The first number always becomes `largest`; after that a number replaces it only if it is bigger. scanf returns 0 at `x` and EOF at the end, and both stop the loop.' },
    { t: 'exercise', id: 'loops-ex-stop', kind: 'modify', level: 'medium', title: 'Stop the sum at a negative and skip the outliers',
      task: 'The program adds up every number it reads and prints `sum = S from N numbers`. Change the loop: stop reading at the first negative number (it is not added), and skip numbers greater than 100 (not added and not counted) with `continue`. For `200 10 -3 4` it prints `sum = 10 from 1 numbers`.',
      starter: `#include <stdio.h>

int main(void)
{
    int x, sum = 0, used = 0;
    while (scanf("%d", &x) == 1) {
        sum += x;
        used++;
    }
    printf("sum = %d from %d numbers\\n", sum, used);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int x, sum = 0, used = 0;
    while (scanf("%d", &x) == 1) {
        if (x < 0)
            break;
        if (x > 100)
            continue;
        sum += x;
        used++;
    }
    printf("sum = %d from %d numbers\\n", sum, used);
    return 0;
}`,
      tests: [{ stdin: '1 2 3\n', label: 'no special values' }, { stdin: '5 -1 7\n', label: 'stops at -1' }, { stdin: '200 10 -3 4\n', label: 'skip, then stop' }, { stdin: '100 101\n', label: '100 is kept, 101 skipped' }, { stdin: '-1\n', label: 'negative first' }, { stdin: '', label: 'empty input' }],
      hints: ['`break` leaves the loop; `continue` jumps to the next test of the condition.', 'Put both tests **before** the lines that add and count.'],
      explain: '`break` ends the loop at the first negative number, so nothing after it is read. `continue` skips the rest of the body for numbers above 100, so they are neither added nor counted.' },
    { t: 'quiz', id: 'loops-assessment', title: 'Loops: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int i = 10;
    while (i < 5)
        i++;
    printf("%d\\n", i);
    return 0;
}`, options: ['10', '5', '11', '4'], answer: 0, why: 'The condition is false the first time, so the body never runs.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int i = 10;
    do
        i++;
    while (i < 5);
    printf("%d\\n", i);
    return 0;
}`, options: ['11', '10', '5'], answer: 0, why: 'A do-while body always runs once before the test.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int count = 0;
    for (int i = 0; i < 3; i++)
        for (int j = 0; j < 4; j++)
            count++;
    printf("%d\\n", count);
    return 0;
}`, options: ['12', '7', '3', '4'], answer: 0, why: 'The inner loop runs 4 times for each of the 3 outer iterations.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    for (int i = 0; i < 6; i++) {
        if (i == 2)
            continue;
        if (i == 4)
            break;
        printf("%d ", i);
    }
    printf("\\n");
    return 0;
}`, options: ['0 1 3 ', '0 1 2 3 ', '0 1 3 5 ', '0 1 '], answer: 0, why: '`continue` skips printing 2; `break` stops the loop before 4 is printed.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int i;
    for (i = 0; i < 5; i++)
        ;
    printf("%d\\n", i);
    return 0;
}`, options: ['5', '4', '0', '6'], answer: 0, why: 'The `;` is the empty body. The loop counts to 5, the value that makes `i < 5` false.' },
      { q: 'An array has `n` elements. Which loop visits each element exactly once?', options: ['`for (i = 0; i < n; i++)`', '`for (i = 0; i <= n; i++)`', '`for (i = 1; i <= n; i++)`', '`for (i = 1; i < n; i++)`'], answer: 0, why: 'Valid indexes are 0 to n−1.' },
      { q: 'Why does `for (unsigned u = 3; u >= 0; u--)` never end?', options: ['an unsigned value is always ≥ 0: after 0, `u--` wraps to 4294967295', 'the update runs before the test', '`>=` does not work with unsigned', 'it ends after 4 iterations'], answer: 0, why: 'Unsigned arithmetic wraps around modulo 2³², so the condition can never be false.' },
      { q: 'A menu must be shown at least once and shown again until the user chooses 0. Which loop fits best?', options: ['`do { … } while (choice != 0);`', '`while (choice != 0) { … }` with `choice` uninitialised', '`for (int i = 0; i < 1; i++) { … }`', '`if (choice != 0) { … }`'], answer: 0, why: 'A do-while tests its condition **after** the body, so the menu always appears once, and the loop repeats until the choice read inside the body is 0.', wrong: ['', 'Reading an uninitialised `choice` is undefined; it may skip the menu entirely.', 'This runs exactly once and never repeats.', 'An `if` runs at most once; it is not a loop.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Server', title: 'Server main loops', text: 'A server runs `for (;;) { wait for a request; handle it; }` for as long as it is up.' },
      { icon: 'Gamepad2', title: 'Game loops', text: 'Read input, update the world, draw a frame: sixty times a second, until the player quits.' },
      { icon: 'Cpu', title: 'Embedded firmware', text: 'A microcontroller\'s `main` typically ends in `while (1)`, polling sensors and driving outputs forever.' },
      { icon: 'FileText', title: 'Processing files', text: 'Read a line, process it, repeat until the end of the file: log analysers, compilers, CSV importers.' },
      { icon: 'Network', title: 'Retries with back-off', text: 'Network clients retry a failed connection a limited number of times, doubling the wait each time.' },
      { icon: 'Hash', title: 'Checksums', text: 'A loop over every byte of a packet or file computes the checksum or CRC that detects corruption.' },
    ] },
    { t: 'example', id: 'loops-real-1', title: 'Retry with exponential back-off', explain: 'A simulated connection succeeds on the fourth attempt. The wait doubles after each failure, up to a limit, and the loop gives up after a maximum number of attempts.',
      code: `#include <stdio.h>

int try_connect(int attempt)
{
    return attempt == 4;          /* pretend the server answers on the 4th try */
}

int main(void)
{
    int wait_ms = 100, max_attempts = 6, ok = 0;
    for (int attempt = 1; attempt <= max_attempts; attempt++) {
        printf("attempt %d... ", attempt);
        if (try_connect(attempt)) {
            printf("connected\\n");
            ok = 1;
            break;
        }
        printf("failed, waiting %d ms\\n", wait_ms);
        wait_ms = wait_ms * 2 > 1000 ? 1000 : wait_ms * 2;
    }
    if (!ok)
        printf("giving up\\n");
    return ok ? 0 : 1;
}` },
  ],
};
