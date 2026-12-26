import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'operators',
  group: 'Operators',
  title: 'Operators and expressions',
  icon: 'Calculator',
  color: '#5f3dc4',
  tagline: 'Arithmetic, assignment, ++ and --, comparisons, logic, ?:, precedence, and the exact order C evaluates things in.',
  minutes: 75,
  keyPoints: [
    'Before most operators run, small integer types are promoted to `int` and mixed operands are converted to one common type ([[usual-arithmetic-conversions]]). The result has that type.',
    '`/` on two integers truncates toward zero; `%` takes the sign of the left operand; dividing an integer by zero is undefined.',
    '`x op= y` evaluates `x` once. `++x` yields the new value, `x++` the old one; both store `x + 1`.',
    'Comparisons and `!`, `&&`, `||` yield the `int` 0 or 1. `&&` and `||` evaluate left to right and stop as soon as the answer is known.',
    '`c ? a : b` evaluates `c`, then exactly one of `a` and `b`; its type is the common type of both.',
    'Precedence and associativity decide grouping; they do not decide evaluation order. Apart from `&&` `||` `?:` and `,`, the order of operand evaluation is unspecified.',
    'Modifying a variable twice, or modifying and reading it, without a sequence point between is undefined: `i = i++`, `i++ + i`, `f(i, i++)`.',
  ],
  blocks: [
    { t: 'p', text: 'Every calculation in C is an **expression**: operands (constants, variables, results of other expressions) joined by **operators**. `price * qty`, `n % 2 == 0`, `count++` and `x = y = 0` are all expressions, and each one has a **value** and a **type**. Some also have a **side effect**: they change a variable.' },
    { t: 'p', text: 'You have already used a few operators: `=` to store a value ([[assignment]]), `+` and `*` in examples, `sizeof` to measure types ([[sizeof]]), and the bitwise operators in the memory lesson ([[bit-operators]]). This lesson covers all of them systematically: what each operator does, which types it accepts, the type of its result, and the precise rules that decide what a longer expression means.' },
    { t: 'note', tone: 'info', title: 'Before you start', text: 'This lesson relies on: [[integer-promotion]] and [[usual-arithmetic-conversions]] (how mixed types meet), [[signed-overflow]] and [[unsigned-wraparound]] (what happens when a result does not fit), and [[truthiness]] (zero is false, everything else is true). Each page reminds you of the part it needs, with a link.' },
    { t: 'table', head: ['Family', 'Operators', 'Reference cards'], rows: [
      ['Arithmetic', '`+` `-` `*` `/` `%`, unary `+` `-`', '[[op:add-sub]], [[op:mul-div]], [[op:remainder]]'],
      ['Assignment', '`=` `+=` `-=` `*=` `/=` `%=` `&=` `|=` `^=` `<<=` `>>=`', '[[op:assignment]], [[op:compound-assignment]]'],
      ['Increment and decrement', '`++` `--` (prefix and postfix)', '[[op:increment-decrement]]'],
      ['Relational and equality', '`<` `>` `<=` `>=` `==` `!=`', '[[op:relational]]'],
      ['Logical', '`&&` `||` `!`', '[[op:logical]]'],
      ['Conditional', '`?:`', '[[op:conditional]]'],
      ['Bitwise', '`&` `|` `^` `~` `<<` `>>`', '[[op:bitwise]], [[op:shift]]'],
      ['Other', '`sizeof`, `(type)`, `,`, `&` `*`, `[]`, `()`, `.` `->`', '[[op:sizeof-operator]], [[op:cast]], [[op:comma]], [[op:member]]'],
    ] },
    { t: 'p', text: 'The reference cards hold the exact rules for quick lookup; this lesson explains them with programs you can run and a lab that shows every evaluation step. The complete precedence table is on its own card: [[op:precedence-table]].' },

    /* ───────────────────────── arithmetic ───────────────────────── */
    { t: 'h', slug: 'arithmetic-operators', text: 'Arithmetic operators', id: 'arith-operators' },
    { t: 'p', text: 'The arithmetic operators compute a new value from their operands without changing them. The binary forms take two operands, `left op right`; the unary forms take one, `op operand`.' },
    { t: 'visual', name: 'syntaxExplorer', preset: 'expression' },
    { t: 'table', head: ['Expression', 'Value', 'Type', 'Why'], rows: [
      ['`5 + 2`', '7', '`int`', 'both operands are `int` constants'],
      ['`5 - 2`', '3', '`int`', ''],
      ['`5 * 2`', '10', '`int`', ''],
      ['`5 / 2`', '2', '`int`', 'integer division discards the fraction ([[integer-division]])'],
      ['`5 % 2`', '1', '`int`', 'remainder: 5 = 2 × 2 + **1**'],
      ['`5.0 / 2`', '2.5', '`double`', '`2` converts to `double`, so the division is floating'],
      ['`-5 / 2`', '-2', '`int`', 'truncation goes **toward zero**: −2.5 → −2, not −3'],
      ['`-5 % 2`', '-1', '`int`', 'the remainder takes the sign of the left operand'],
      ['`5 / -2`', '-2', '`int`', 'again toward zero'],
      ['`\'a\' + 1`', '98', '`int`', '`\'a\'` is the `int` 97 ([[char-is-a-number]])'],
    ] },
    { t: 'sub', text: 'What the compiler does with `a + b`' },
    { t: 'list', items: [
      '**Type check.** Both operands must be arithmetic types (for `%`, integers). `5 % 2.0` is rejected at compile time: "invalid operands to binary %".',
      '**Convert.** Operands narrower than `int` are promoted to `int` ([[integer-promotion]]); then, if the two types differ, both convert to a common type ([[usual-arithmetic-conversions]]). The result has that type.',
      '**Compute.** gcc emits instructions for that type. On x86-64, for example, an `int` addition is typically one `add` on 32-bit registers and a `double` one is `addsd` on SSE registers. C itself promises only the result, not the instructions: with optimisation, constant expressions such as `5 + 2` are computed by the compiler and never reach the CPU at all.',
      '**Check the range (your job).** If a signed result does not fit its type, the behaviour is undefined ([[signed-overflow]]); unsigned results wrap modulo 2ᴺ ([[unsigned-wraparound]]). The CPU may happen to wrap a signed `add`, but the optimiser assumes overflow never happens and may compile your code in surprising ways.',
    ] },
    { t: 'example', id: 'operators-arith-1', title: 'The ten basic cases', explain: 'Every line from the table, printed with its value. Note the two negative divisions and the character arithmetic.',
      code: `#include <stdio.h>

int main(void)
{
    printf("5 + 2    = %d\\n", 5 + 2);
    printf("5 - 2    = %d\\n", 5 - 2);
    printf("5 * 2    = %d\\n", 5 * 2);
    printf("5 / 2    = %d\\n", 5 / 2);
    printf("5 %% 2    = %d\\n", 5 % 2);
    printf("5.0 / 2  = %g\\n", 5.0 / 2);
    printf("-5 / 2   = %d\\n", -5 / 2);
    printf("-5 %% 2   = %d\\n", -5 % 2);
    printf("5 / -2   = %d\\n", 5 / -2);
    printf("'a' + 1  = %d, which is the character %c\\n", 'a' + 1, 'a' + 1);
    return 0;
}`,
      tryThis: ['Change `5 / 2` to `5 / 2.0` and the `%d` to `%g`: why must both change?', 'Print `7 % -3` and `-7 % -3` and check them against the rule (a / b) * b + a % b == a.'] },
    { t: 'p', text: 'Use the lab to watch each operand get its type, each conversion happen, and the final value appear. Try your own expressions too: the lab refuses, with a reason, any expression whose result C leaves undefined.' },
    { t: 'visual', name: 'exprLab', preset: 'arithmetic' },
    { t: 'sub', text: 'Division and remainder, the practical uses' },
    { t: 'p', text: 'Together, `/` and `%` split a quantity into units: `total / 60` is the number of whole minutes, `total % 60` the seconds left over. `n % 2` tests for odd numbers (use `!= 0`, so negative numbers work), `n % 10` is the last decimal digit, and `i % size` makes an index wrap around a circular buffer.' },
    { t: 'example', id: 'operators-arith-2', title: 'Splitting seconds into hours, minutes and seconds', stdin: '3725',
      explain: 'Integer division counts whole units and `%` keeps what is left. `%02d` pads with a zero to two digits ([[fmt:zero-pad]]).',
      code: `#include <stdio.h>

int main(void)
{
    int total;
    if (scanf("%d", &total) != 1 || total < 0) {
        printf("type a whole number of seconds\\n");
        return 1;
    }
    int hours   = total / 3600;
    int minutes = total % 3600 / 60;
    int seconds = total % 60;
    printf("%d seconds = %d:%02d:%02d\\n", total, hours, minutes, seconds);
    printf("last digit of %d is %d\\n", total, total % 10);
    return 0;
}`,
      tryThis: ['Try 59, 60, 3599 and 86400.', '`total % 3600 / 60` has no parentheses: which operator runs first, and why does that give the right answer? ([[precedence]])'] },
    { t: 'sub', text: 'Valid and invalid' },
    { t: 'table', head: ['Code', 'Result'], rows: [
      ['`7 / 2`', '3: defined (integer division)'],
      ['`7.0 / 0`', 'inf: defined by IEEE 754, which gcc follows ([[inf-nan]])'],
      ['`7 / 0`', '**undefined**: integer division by zero ([[division-by-zero]])'],
      ['`7 % 2.0`', '**compile error**: `%` needs integers; use [[fn:fmod]]'],
      ['`INT_MAX + 1`', '**undefined**: signed overflow'],
      ['`UINT_MAX + 1u`', '0: defined, unsigned wrap-around'],
      ['`-INT_MIN`', '**undefined**: the result does not fit'],
      ['`INT_MIN / -1`', '**undefined**: the quotient does not fit (x86-64 raises SIGFPE)'],
    ] },
    { t: 'exercise', id: 'operators-ex-time', kind: 'complete', title: 'Minutes and seconds',
      task: 'The program reads a number of seconds. Complete the two missing calculations so it prints the time as `M:SS`, for example `125` prints `2:05`. Use `/` and `%` only.',
      starter: `#include <stdio.h>

int main(void)
{
    int total;
    scanf("%d", &total);
    int minutes = 0; /* TODO: replace 0 */
    int seconds = 0; /* TODO: replace 0 */
    printf("%d:%02d\\n", minutes, seconds);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int total;
    scanf("%d", &total);
    int minutes = total / 60;
    int seconds = total % 60;
    printf("%d:%02d\\n", minutes, seconds);
    return 0;
}`,
      tests: [{ stdin: '125\n' }, { stdin: '59\n' }, { stdin: '60\n' }, { stdin: '3600\n' }, { stdin: '0\n', label: 'zero seconds' }, { stdin: '3599\n', label: 'one second below an hour' }],
      hints: ['A minute has 60 seconds. How many whole 60s fit into `total`?', 'The seconds are what is left over after taking out the whole minutes: that is exactly what `%` gives.'] },

    { t: 'h', slug: 'mixed-types-and-characters', text: 'Mixed types and characters in arithmetic', id: 'arith-mixed' },
    { t: 'p', text: 'When the operands of an arithmetic operator have different types, C converts them to one common type before computing. The full rules are on [[usual-arithmetic-conversions]]; in short:' },
    { t: 'list', items: [
      '`char`, `short` and `_Bool` operands become `int` first ([[integer-promotion]]): there is no "char addition" in C.',
      'If either operand is floating, the other converts to that floating type, and the wider floating type wins.',
      'Two integers of different types meet at the wider one; if one is unsigned and at least as wide, the **signed one converts to unsigned**, which turns -1 into 4294967295.',
    ] },
    { t: 'p', text: 'Conversion happens **operator by operator**, not for the whole expression at once. In `7 / 2 * 2.0` the division sees two `int`s and gives 3; only then does `3 * 2.0` become floating. That is why the position of a `.0` or a cast matters.' },
    { t: 'example', id: 'operators-mixed-1', title: 'Where the conversion happens', explain: 'The same numbers in different orders. Only an operator whose operands include a `double` computes in floating point.',
      code: `#include <stdio.h>

int main(void)
{
    int sum = 7, count = 2;
    printf("sum / count          = %d\\n", sum / count);
    printf("sum / count * 2.0    = %g\\n", sum / count * 2.0);
    printf("2.0 * sum / count    = %g\\n", 2.0 * sum / count);
    printf("(double)sum / count  = %g\\n", (double)sum / count);
    printf("sum / (double)count  = %g\\n", sum / (double)count);
    printf("(double)(sum / count) = %g\\n", (double)(sum / count));

    unsigned char a = 200, b = 100;
    int wide = a + b;               /* computed as int: no wrap at 255 */
    unsigned char narrow = a + b;   /* the int 300 is stored in 8 bits */
    printf("a + b as int = %d, stored in unsigned char = %d\\n", wide, narrow);
    return 0;
}` },
    { t: 'sub', text: 'Characters are small integers' },
    { t: 'p', text: 'A character constant such as `\'A\'` is an `int` holding the character\'s code (65 in ASCII), and a `char` variable is promoted to `int` in every expression ([[char-is-a-number]]). This gives the classic character tricks: `c - \'0\'` turns a digit character into its value, `\'a\' + i` gives the i-th letter, and `c - \'a\' + \'A\'` turns a lowercase letter into uppercase (the library\'s [[fn:toupper-tolower]] does this properly, for every locale).' },
    { t: 'example', id: 'operators-mixed-2', title: 'Arithmetic on characters', stdin: '7',
      explain: 'Reading a single digit as a character, then converting it to a number by subtracting `\'0\'`. The letters loop uses `\'a\' + i`.',
      code: `#include <stdio.h>

int main(void)
{
    int c = getchar();
    if (c >= '0' && c <= '9')
        printf("'%c' has code %d; as a number it is %d\\n", c, c, c - '0');

    for (int i = 0; i < 5; i++)
        putchar('a' + i);
    putchar('\\n');

    char lower = 'g';
    printf("%c in uppercase is %c\\n", lower, lower - 'a' + 'A');
    printf("'z' - 'a' = %d letters apart\\n", 'z' - 'a');
    return 0;
}` },
    { t: 'exercise', id: 'operators-ex-average', kind: 'fix', title: 'An average that loses its fraction',
      task: 'This program reads three whole numbers and should print their average with two decimals: for `1 2 4` it should print `average = 2.33`. It prints `2.00`. Find the one place where the fraction is lost and fix it.',
      starter: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    double average = (a + b + c) / 3;
    printf("average = %.2f\\n", average);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    double average = (a + b + c) / 3.0;
    printf("average = %.2f\\n", average);
    return 0;
}`,
      tests: [{ stdin: '1 2 4\n' }, { stdin: '10 20 30\n' }, { stdin: '-1 0 0\n' }, { stdin: '0 0 0\n' }, { stdin: '1 1 2\n' }, { stdin: '-1 -2 -2\n', label: 'negative fraction' }],
      hints: ['Storing into a `double` happens **after** the division. What types does `/` see?', 'Make one operand of `/` a `double`: `3.0`, or a cast `(double)(a + b + c)`.'],
      explain: 'Assigning to a `double` converts the result, but the division `(a + b + c) / 3` has two `int` operands, so it already threw the fraction away. One floating operand makes the division itself floating.' },

    /* ───────────────────────── assignment ───────────────────────── */
    { t: 'h', slug: 'assignment-operators', text: 'Assignment operators', id: 'assignment-operators' },
    { t: 'p', text: 'You met simple assignment in the variables lesson ([[assignment]]): evaluate the right side, convert it to the type of the left side, store it. Three properties matter for writing expressions:' },
    { t: 'list', items: [
      '**The left side must be a modifiable lvalue**: something with a storage location you are allowed to change. `x = 5` is fine; `5 = x`, `x + 1 = 5` and assigning to a `const` variable are compile errors.',
      '**An assignment is an expression whose value is the value stored**, with the type of the left side. So `a = b = c = 10` works: it groups right to left as `a = (b = (c = 10))`.',
      '**The value is converted** to the left side\'s type, possibly losing information: `int i = 3.99` stores 3 ([[float-to-int]]), an `int` 300 stored in an `unsigned char` becomes 44 ([[narrowing]]).',
    ] },
    { t: 'sub', text: 'Compound assignment' },
    { t: 'p', text: '`x op= y` combines an operator with assignment, for all ten binary arithmetic and bitwise operators: `+=` `-=` `*=` `/=` `%=` `&=` `|=` `^=` `<<=` `>>=`. It means `x = x op (y)`, with two differences that matter:' },
    { t: 'list', items: [
      '**The right side is one unit**: `x *= 2 + 3` multiplies by 5, because it is `x = x * (2 + 3)`, not `x = x * 2 + 3`.',
      '**The left side is evaluated once.** For a plain variable you cannot tell. For `a[next()] += 1` or `*p++ += 2` it matters: the function is called once, the pointer moves once. With `a[next()] = a[next()] + 1` it would be called twice.',
    ] },
    { t: 'p', text: 'The arithmetic happens in the common type of both sides, and the result is then converted back to the type of `x`. So with `unsigned char c = 200`, `c += c` computes `400` as an `int` and stores 400 − 256 = 144.' },
    { t: 'table', head: ['Start: `int x = 12;`', 'Means', 'x afterwards'], rows: [
      ['`x += 3;`', '`x = x + 3`', '15'],
      ['`x -= 3;`', '`x = x - 3`', '9'],
      ['`x *= 2 + 1;`', '`x = x * (2 + 1)`', '36'],
      ['`x /= 5;`', '`x = x / 5`', '2'],
      ['`x %= 5;`', '`x = x % 5`', '2'],
      ['`x <<= 2;`', '`x = x << 2`', '48'],
      ['`x >>= 2;`', '`x = x >> 2`', '3'],
      ['`x &= 10;`', '`x = x & 10`', '8'],
      ['`x |= 1;`', '`x = x | 1`', '13'],
      ['`x ^= 15;`', '`x = x ^ 15`', '3'],
    ] },
    { t: 'example', id: 'operators-assign-1', title: 'Compound assignment, step by step', explain: 'A running total, a scaled value, and flags set and cleared with `|=` and `&=`. The last block shows the conversion back to the left side\'s type.',
      code: `#include <stdio.h>

int main(void)
{
    int total = 0;
    for (int i = 1; i <= 4; i++) {
        total += i * 10;
        printf("after adding %d: total = %d\\n", i * 10, total);
    }

    double price = 80.0;
    price *= 1 + 0.25;             /* price = price * (1 + 0.25) */
    printf("price with 25%% tax = %.2f\\n", price);

    unsigned flags = 0;
    flags |= 1u << 3;              /* set bit 3 */
    flags |= 1u << 0;              /* set bit 0 */
    printf("flags = 0x%X\\n", flags);
    flags &= ~(1u << 3);           /* clear bit 3 */
    printf("flags = 0x%X\\n", flags);

    unsigned char c = 200;
    c += c;                        /* 400 computed as int, then stored in 8 bits */
    printf("c = %d\\n", c);
    return 0;
}` },
    { t: 'visual', name: 'exprLab', preset: 'assignment' },
    { t: 'note', tone: 'warn', title: '= is not ==', text: '`if (x = 5)` stores 5 in `x` and then tests 5, which is true, so the branch always runs. gcc warns with `-Wall`: "suggest parentheses around assignment used as truth value". If you really mean an assignment inside a condition, as in `while ((c = getchar()) != EOF)`, write the extra parentheses and the comparison explicitly.' },

    /* ───────────────────────── ++ and -- ───────────────────────── */
    { t: 'h', slug: 'increment-and-decrement', text: 'Increment and decrement', id: 'inc-dec' },
    { t: 'p', text: '`++` adds 1 to a variable and `--` subtracts 1. Each comes in two forms, and the difference is only in the **value of the expression**; the effect on the variable is the same:' },
    { t: 'table', head: ['Form', 'Stores', 'Value of the expression'], rows: [
      ['prefix `++i`', '`i + 1` into `i`', 'the **new** value'],
      ['postfix `i++`', '`i + 1` into `i`', 'the **old** value'],
      ['prefix `--i`', '`i - 1` into `i`', 'the new value'],
      ['postfix `i--`', '`i - 1` into `i`', 'the old value'],
    ] },
    { t: 'p', text: 'Used as a statement on its own, `i++;` and `++i;` do exactly the same thing, and so do the loop updates `for (...; ...; i++)` and `for (...; ...; ++i)`. The difference appears only when the value is used:' },
    { t: 'example', id: 'operators-incdec-1', title: 'int a = i++; int b = ++i;', explain: 'Each statement ends with `;`, a sequence point, so every value here is defined. Follow `i` through each line.',
      code: `#include <stdio.h>

int main(void)
{
    int i = 5;
    printf("start:        i = %d\\n", i);

    int a = i++;   /* a gets the old value 5, then i becomes 6 */
    printf("a = i++  ->   a = %d, i = %d\\n", a, i);

    int b = ++i;   /* i becomes 7, b gets the new value 7 */
    printf("b = ++i  ->   b = %d, i = %d\\n", b, i);

    i--;           /* used alone: same as --i; */
    printf("i--      ->   i = %d\\n", i);

    int arr[3] = {10, 20, 30};
    int k = 0;
    int first = arr[k++];          /* reads arr[0], then k becomes 1 */
    printf("arr[k++] read %d; k is now %d\\n", first, k);
    return 0;
}` },
    { t: 'visual', name: 'exprLab', preset: 'incdec' },
    { t: 'sub', text: 'When the old value is "kept"' },
    { t: 'p', text: 'The common explanation "`i++` uses `i`, then increments it later" is a model, not a timeline. C says only that the value of `i++` is the old value and that the store of `i + 1` happens at some point before the next **sequence point** (such as the `;`). The compiler may do the store first and keep the old value in a register, or the other way round; for well-defined code you cannot tell the difference.' },
    { t: 'sub', text: 'Two changes in one expression are undefined', id: 'incdec-ub' },
    { t: 'p', text: 'Because the moment of the store is not fixed, an expression that changes `i` twice, or changes `i` and also reads it separately, has **no defined result** ([[op-evaluation-order]]). These are all undefined behaviour, and there is no "correct output" to learn for them:' },
    { t: 'code', code: `i = i++;            /* two writes to i                           */
x = i++ + i++;      /* two writes to i                           */
x = i++ + i;        /* a write to i and an unrelated read of i   */
printf("%d %d", i, ++i);   /* argument evaluation is unsequenced  */
a[i] = i++;         /* index read and write of i                 */`, caption: 'Undefined: do not write these' },
    { t: 'p', text: 'gcc with `-Wall` warns about most of them ("operation on \'i\' may be undefined"). The fix is always to split the work into separate statements, so each one changes a variable at most once.' },
    { t: 'example', id: 'operators-incdec-2', title: 'A loop counter, counting down and up', explain: '`n--` in the condition tests the old value and then decrements, so the loop body sees 2, 1, 0. With prefix `--n` the body would see one fewer value. Both are defined: each full expression changes `n` once.',
      code: `#include <stdio.h>

int main(void)
{
    int n = 3;
    while (n--)                 /* tests 3, 2, 1, then 0 stops it */
        printf("body sees n = %d\\n", n);
    printf("after the loop n = %d\\n", n);

    n = 3;
    while (--n)                 /* tests 2, 1, then 0 stops it */
        printf("prefix: body sees n = %d\\n", n);
    return 0;
}`,
      tryThis: ['Predict the last line before you run: why is `n` -1 after the first loop?'] },
    { t: 'exercise', id: 'operators-ex-incdec', kind: 'fix', title: 'Remove the undefined behaviour',
      task: 'This program reads a number `i` and is meant to print `i`, then `i + 1`, on one line: for `5` it should print `5 6`. It uses `i` and `++i` in the same call, which is undefined. Rewrite it so every statement changes `i` at most once and the output is always correct.',
      starter: `#include <stdio.h>

int main(void)
{
    int i;
    scanf("%d", &i);
    printf("%d %d\\n", i, ++i);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int i;
    scanf("%d", &i);
    int before = i;
    ++i;
    printf("%d %d\\n", before, i);
    return 0;
}`,
      tests: [{ stdin: '5\n' }, { stdin: '-1\n' }, { stdin: '0\n' }, { stdin: '2147483646\n', label: 'largest value whose successor fits in an int' }, { stdin: '-2147483648\n', label: 'INT_MIN' }],
      hints: ['Save the value before changing it, in a second variable.', 'Do the increment in its own statement, then print both variables.'],
      explain: 'With gcc 13 on x86-64 the original happens to print `6 6`, because gcc evaluates the arguments right to left: the increment runs before `i` is read. Another compiler, or another optimisation level, may print `5 6`. Separate statements remove the question.' },

    { t: 'p', text: 'Why `a++ = 3` and `++a = 3` do not compile, and what `*p++`, `(*p)++`, `++*p` and `*++p` each change, is explained in [[lvalue-basics]].' },

    /* ───────────────────────── relational ───────────────────────── */
    { t: 'h', slug: 'relational-operators', text: 'Relational and equality operators', id: 'relational-operators' },
    { t: 'p', text: '`<` `>` `<=` `>=` compare order, `==` and `!=` compare equality. Each produces the `int` **1** if the comparison holds and **0** if not ([[comparison-results]]). As with arithmetic, both operands are converted to a common type first.' },
    { t: 'table', head: ['Comparison', 'Value', 'Note'], rows: [
      ['`5 > 3`', '1', ''],
      ['`5 == 5.0`', '1', 'the `int` converts to `double`'],
      ['`\'a\' < \'b\'`', '1', 'compares the codes 97 and 98'],
      ['`0.1 + 0.2 == 0.3`', '**0**', 'neither side is exact in binary ([[float-comparison]])'],
      ['`-1 < 1u`', '**0**', '-1 converts to `unsigned`: 4294967295 ([[signed-unsigned-compare]])'],
      ['`5 > 3 > 1`', '**0**', 'means `(5 > 3) > 1`, which is `1 > 1`'],
      ['`3 > 2 > 1` vs `3 > 2 && 2 > 1`', '0 and 1', 'write range checks with `&&`'],
    ] },
    { t: 'p', text: '`<`, `>`, `<=`, `>=` (level 6) bind tighter than `==` and `!=` (level 7), and all of them bind tighter than `&&` and `||`. So `x > 5 && y < 10` needs no parentheses, while `a < b == c < d` compares two 0-or-1 results.' },
    { t: 'example', id: 'operators-rel-1', title: 'Comparing different kinds of values', explain: 'Integers, characters, mixed `int` and `double`, a mathematical-style chain that does not work, and the signed/unsigned trap. gcc warns about the chain and about the signed/unsigned comparison: read the warnings.',
      code: `#include <stdio.h>

int main(void)
{
    int age = 17;
    printf("age >= 18           -> %d\\n", age >= 18);
    printf("age != 18           -> %d\\n", age != 18);
    printf("'Z' < 'a'           -> %d (uppercase codes are smaller)\\n", 'Z' < 'a');
    printf("7 == 7.0            -> %d\\n", 7 == 7.0);

    int x = 15;
    printf("10 < x < 12         -> %d (wrong way to test a range)\\n", 10 < x < 12);
    printf("10 < x && x < 12    -> %d\\n", 10 < x && x < 12);

    unsigned len = 3;
    int pos = -1;
    printf("pos < len           -> %d (pos became 4294967295)\\n", pos < len);
    printf("pos < (int)len      -> %d\\n", pos < (int)len);
    return 0;
}` },
    { t: 'visual', name: 'exprLab', preset: 'relational' },

    /* ───────────────────────── logical ───────────────────────── */
    { t: 'h', slug: 'logical-operators', text: 'Logical operators and short-circuit evaluation', id: 'logical-operators' },
    { t: 'p', text: 'The logical operators combine truth values. Any non-zero operand counts as true and zero as false ([[truthiness]]); the result is always the `int` 0 or 1.' },
    { t: 'table', head: ['a', 'b', '`a && b`', '`a || b`', '`!a`'], rows: [
      ['0', '0', '0', '0', '1'],
      ['0', 'non-zero', '0', '1', '1'],
      ['non-zero', '0', '0', '1', '0'],
      ['non-zero', 'non-zero', '1', '1', '0'],
    ] },
    { t: 'sub', text: 'Short circuit: the right side may never run' },
    { t: 'p', text: '`&&` and `||` always evaluate the **left** operand first, and there is a sequence point after it. If the left operand already decides the answer (false for `&&`, true for `||`), the right operand is **not evaluated at all**. This is guaranteed by C17 6.5.13 and 6.5.14, and correct programs depend on it:' },
    { t: 'code', code: `if (n != 0 && total / n > 3)     /* never divides by zero        */
if (i < len && a[i] == key)       /* never reads past the array   */
if (p != NULL && p->ready)        /* never dereferences NULL      */
if (argc < 2 || argv[1][0] == '-')` },
    { t: 'p', text: 'Order matters: swap the two sides of the first line and a zero `n` divides by zero before the test can stop it. The same guarantee means a side effect on the right, as in `x > 0 && y++`, happens only sometimes; that is legal but easy to misread.' },
    { t: 'example', id: 'operators-logic-1', title: 'Watching short-circuit evaluation', explain: '`test` prints its name whenever it is called, so you can see which operands were evaluated.',
      code: `#include <stdio.h>

int test(const char *name, int result)
{
    printf("  [%s evaluated]\\n", name);
    return result;
}

int main(void)
{
    printf("A && B with A false:\\n");
    if (test("A", 0) && test("B", 1)) printf("  both true\\n");

    printf("A || B with A true:\\n");
    if (test("A", 1) || test("B", 0)) printf("  at least one true\\n");

    printf("A && B with A true:\\n");
    if (test("A", 1) && test("B", 1)) printf("  both true\\n");

    int n = 0, total = 50;
    if (n != 0 && total / n > 3) printf("average above 3\\n");
    else printf("no division: n is 0\\n");
    return 0;
}` },
    { t: 'sub', text: 'Normalisation, and logical versus bitwise' },
    { t: 'p', text: 'Because the result is always 0 or 1, `!!x` turns any value into 0 or 1, which is handy for counting: `count += !!(flags & MASK)`. Do not confuse the logical operators with the bitwise ones ([[bit-operators]]): `&` and `|` work bit by bit and always evaluate both sides. `1 && 2` is 1, but `1 & 2` is 0, because 01 and 10 have no bit in common.' },
    { t: 'p', text: '`&&` binds tighter than `||`, so `a || b && c` is `a || (b && c)`. gcc suggests parentheses there with `-Wall`: add them, they make the intent obvious.' },
    { t: 'visual', name: 'exprLab', preset: 'logical' },
    { t: 'exercise', id: 'operators-ex-leap', kind: 'fix', title: 'A leap-year test with the wrong grouping',
      task: 'A year is a leap year if it is divisible by 4 but not by 100, **or** if it is divisible by 400. So 2024 and 2000 are leap years; 1900 and 2023 are not. The condition below gives the wrong answer for 1900. Fix the grouping.',
      starter: `#include <stdio.h>

int main(void)
{
    int year;
    scanf("%d", &year);
    if (year % 4 == 0 || year % 100 != 0 && year % 400 == 0)
        printf("%d is a leap year\\n", year);
    else
        printf("%d is not a leap year\\n", year);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int year;
    scanf("%d", &year);
    if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0)
        printf("%d is a leap year\\n", year);
    else
        printf("%d is not a leap year\\n", year);
    return 0;
}`,
      tests: [{ stdin: '2024\n' }, { stdin: '1900\n' }, { stdin: '2000\n' }, { stdin: '2023\n' }, { stdin: '2100\n', label: 'divisible by 100, not by 400' }, { stdin: '2400\n', label: 'divisible by 400' }],
      hints: ['`&&` binds tighter than `||`. Write out how the compiler groups the original condition.', 'The rule is "(divisible by 4 and not by 100) or (divisible by 400)": put parentheses exactly there.'] },

    /* ───────────────────────── ?: ───────────────────────── */
    { t: 'h', slug: 'the-conditional-operator', text: 'The conditional operator ?:', id: 'conditional-operator' },
    { t: 'p', text: '`condition ? expression1 : expression2` is C\'s only operator with three operands. It evaluates `condition`; if that is non-zero the result is `expression1`, otherwise `expression2`. Only the chosen expression is evaluated.' },
    { t: 'table', head: ['Part', 'Meaning'], rows: [
      ['`condition`', 'any scalar value; evaluated first, then a sequence point'],
      ['`?`', 'separates the condition from the "true" result'],
      ['`expression1`', 'evaluated only if the condition is non-zero'],
      ['`:`', 'separates the two results'],
      ['`expression2`', 'evaluated only if the condition is zero'],
    ] },
    { t: 'p', text: 'Unlike `if`, which is a statement, `?:` is an **expression**: it has a value, so it can sit inside an initialiser, a `return`, a function argument or another expression. That is its whole purpose; for choosing between two actions, `if` is clearer.' },
    { t: 'example', id: 'operators-cond-1', title: 'Choosing a value', explain: 'A maximum, an absolute value, a plural ending inside `printf`, and a nested chain (it groups to the right: `a ? b : (c ? d : e)`).',
      code: `#include <stdio.h>

int max(int a, int b)
{
    return a > b ? a : b;
}

int main(void)
{
    printf("max(4, 9) = %d\\n", max(4, 9));

    int t = -12;
    int magnitude = t < 0 ? -t : t;
    printf("|%d| = %d\\n", t, magnitude);

    for (int n = 0; n <= 2; n++)
        printf("%d item%s\\n", n, n == 1 ? "" : "s");

    int score = 72;
    char grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'F';
    printf("score %d -> grade %c\\n", score, grade);
    return 0;
}` },
    { t: 'sub', text: 'The type of the result' },
    { t: 'p', text: 'The result has **one** type, fixed at compile time: the common type of `expression1` and `expression2` after the usual arithmetic conversions. It does not depend on which branch runs. So `x ? 1 : 2.5` is always a `double`, and `x < 0 ? -1 : 0u` is always `unsigned`, which turns the -1 into 4294967295. Mixing a signed and an unsigned arm is a classic bug.' },
    { t: 'example', id: 'operators-cond-2', title: 'One type for both arms', explain: 'Both results print through the same type. The `sizeof` line shows the type without evaluating anything. gcc warns that the `-1 : 0u` operand changes signedness: exactly the bug this example demonstrates.',
      code: `#include <stdio.h>

int main(void)
{
    int x = -5;
    printf("sizeof(x ? 1 : 2.5) = %zu (double)\\n", sizeof(x ? 1 : 2.5));
    printf("x ? 1 : 2.5        = %g\\n", x ? 1 : 2.5);
    printf("x < 0 ? -1 : 0u    = %u\\n", x < 0 ? -1 : 0u);
    printf("x < 0 ? -1 : 0     = %d\\n", x < 0 ? -1 : 0);
    return 0;
}` },
    { t: 'visual', name: 'exprLab', preset: 'conditional' },
    { t: 'exercise', id: 'operators-ex-max3', kind: 'write', title: 'Largest of three, with ?:',
      task: 'Read three integers and print the largest as `max = N`. Use the conditional operator instead of `if`. For `3 9 4` the output is `max = 9`.',
      starter: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    /* compute the largest with ?: and print it */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    int ab = a > b ? a : b;
    int max = ab > c ? ab : c;
    printf("max = %d\\n", max);
    return 0;
}`,
      tests: [{ stdin: '3 9 4\n' }, { stdin: '9 3 4\n' }, { stdin: '3 4 9\n' }, { stdin: '-5 -2 -9\n' }, { stdin: '7 7 7\n' }],
      hints: ['First find the larger of `a` and `b` with `?:`.', 'Then compare that result with `c` in a second `?:`.'] },

    /* ───────────────────────── other ───────────────────────── */
    { t: 'h', slug: 'other-operators', text: 'sizeof, casts, the comma and the rest', id: 'other-operators' },
    { t: 'p', text: 'A handful of operators do not compute arithmetic at all. Most get a full lesson later; here is what each one does and the rules that affect expressions.' },
    { t: 'table', head: ['Operator', 'Example', 'Meaning', 'Explained in'], rows: [
      ['`sizeof`', '`sizeof x`, `sizeof(int)`', 'size in bytes, a `size_t`; the operand is **not evaluated**', '[[sizeof]]'],
      ['cast `(type)`', '`(double)n`', 'convert a value explicitly', '[[casting]]'],
      ['comma `,`', '`i++, j--`', 'evaluate left, discard it, then the right is the result', 'below'],
      ['address `&`', '`&x`', 'the address of `x`', 'Pointers lesson'],
      ['dereference `*`', '`*p`', 'the object `p` points to', 'Pointers lesson'],
      ['subscript `[]`', '`a[i]`', 'element `i`: exactly `*(a + i)`', 'Arrays lesson'],
      ['call `()`', '`f(x, y)`', 'call a function; argument order unspecified', 'Functions lesson'],
      ['member `.` `->`', '`s.x`, `p->x`', 'a member of a structure (directly / through a pointer)', 'Structures lesson'],
    ] },
    { t: 'sub', text: 'sizeof does not evaluate its operand' },
    { t: 'p', text: '`sizeof` needs only the **type** of its operand, which the compiler knows without running anything. So `sizeof(i++)` gives 4 and leaves `i` unchanged, and `sizeof(1 / 0)` is not a division by zero. (The one exception is a variable-length array, whose size is only known at run time.)' },
    { t: 'sub', text: 'The comma operator' },
    { t: 'p', text: '`a, b` evaluates `a` completely (with a sequence point after it), throws its value away, then evaluates `b`, which is the result. Its precedence is the lowest of all operators, so `x = 1, 2;` assigns 1, while `x = (1, 2);` assigns 2. In practice it appears in `for` loops that update two variables. The commas between function arguments and in declarations are separators, **not** this operator.' },
    { t: 'example', id: 'operators-other-1', title: 'sizeof, casts and the comma', explain: '`sizeof` leaves `i` alone; the cast decides where the division becomes floating; the comma runs two updates in one `for` header.',
      code: `#include <stdio.h>

int main(void)
{
    int i = 1;
    size_t s = sizeof(i++);
    printf("sizeof(i++) = %zu, and i is still %d\\n", s, i);
    printf("sizeof(char) = %zu, sizeof(double) = %zu\\n", sizeof(char), sizeof(double));

    int a = 7, b = 2;
    printf("(double)a / b   = %g\\n", (double)a / b);
    printf("(double)(a / b) = %g\\n", (double)(a / b));

    for (int lo = 0, hi = 5; lo < hi; lo++, hi--)
        printf("lo = %d, hi = %d\\n", lo, hi);

    int x;
    x = (a++, a * 10);              /* a becomes 8, then x = 80 */
    printf("x = %d, a = %d\\n", x, a);
    return 0;
}` },
    { t: 'visual', name: 'exprLab', preset: 'other' },
    { t: 'p', text: 'A first look at `&`, `*`, `.` and `->` in action is on their reference cards: [[op:address-dereference]] and [[op:member]]. They are taught properly in the pointers and structures lessons.' },

    /* ───────────────────────── precedence ───────────────────────── */
    { t: 'h', slug: 'precedence-and-associativity', text: 'Precedence and associativity', id: 'precedence' },
    { t: 'p', text: 'An expression with several operators has to be grouped before it can be evaluated: is `2 + 3 * 4` the same as `(2 + 3) * 4` or `2 + (3 * 4)`? C decides with two rules, taken from its grammar:' },
    { t: 'list', items: [
      '**Precedence**: an operator with higher precedence takes its operands first. `*` is above `+`, so `2 + 3 * 4` is `2 + (3 * 4)` = 14.',
      '**Associativity**: among operators of the same precedence, the grouping goes left to right for most operators (`10 - 5 - 2` is `(10 - 5) - 2` = 3) and right to left for unary operators, `?:` and assignment (`a = b = c` is `a = (b = c)`).',
      '**Parentheses** override both: `(2 + 3) * 4` is 20.',
    ] },
    { t: 'visual', name: 'syntaxExplorer', preset: 'expression-precedence' },
    { t: 'table', head: ['Level', 'Operators', 'Associativity'], rows: [
      ['1', '`()` `[]` `.` `->` postfix `++` `--`', 'left to right'],
      ['2', 'prefix `++` `--`, unary `+` `-` `!` `~`, `(type)`, `*` `&`, `sizeof`', 'right to left'],
      ['3', '`*` `/` `%`', 'left to right'],
      ['4', '`+` `-`', 'left to right'],
      ['5', '`<<` `>>`', 'left to right'],
      ['6', '`<` `<=` `>` `>=`', 'left to right'],
      ['7', '`==` `!=`', 'left to right'],
      ['8–10', '`&`, then `^`, then `|`', 'left to right'],
      ['11–12', '`&&`, then `||`', 'left to right'],
      ['13', '`?:`', 'right to left'],
      ['14', '`=` and compound assignments', 'right to left'],
      ['15', '`,`', 'left to right'],
    ] },
    { t: 'p', text: 'The lab below draws the **expression tree** the compiler builds: each operator is a node whose children are its operands. Evaluation works from the leaves up. Try the examples, then add parentheses and watch the tree change.' },
    { t: 'visual', name: 'exprLab', preset: 'precedence' },
    { t: 'sub', text: 'The groupings that surprise people' },
    { t: 'table', head: ['You write', 'C reads', 'Fix'], rows: [
      ['`x & MASK == 0`', '`x & (MASK == 0)`', '`(x & MASK) == 0`'],
      ['`a + b << 2`', '`(a + b) << 2`', 'fine if intended; parenthesise to show it'],
      ['`1 | 2 & 4`', '`1 | (2 & 4)`', '`(1 | 2) & 4` if that was meant'],
      ['`*p++`', '`*(p++)`: read, then move the pointer', '`(*p)++` to increment the value'],
      ['`-x++`', '`-(x++)`', ''],
      ['`a < b < c`', '`(a < b) < c`', '`a < b && b < c`'],
      ['`x = y == z`', '`x = (y == z)`', ''],
    ] },
    { t: 'example', id: 'operators-prec-1', title: 'The examples, with and without parentheses', explain: 'Each line prints an expression next to the fully parenthesised version the compiler uses. gcc\'s `-Wall` suggests parentheses on several of these lines: that warning (`-Wparentheses`) exists because these groupings cause real bugs.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 6, b = 3, c, x = 7, y = 3;
    printf("2 + 3 * 4       = %2d   2 + (3 * 4)       = %2d\\n", 2 + 3 * 4, 2 + (3 * 4));
    printf("(2 + 3) * 4     = %2d\\n", (2 + 3) * 4);
    printf("10 - 5 - 2      = %2d   (10 - 5) - 2      = %2d\\n", 10 - 5 - 2, (10 - 5) - 2);
    a = b = c = 10;
    printf("a = b = c = 10  -> a = %d, b = %d, c = %d\\n", a, b, c);
    printf("1 | 2 & 4       = %2d   1 | (2 & 4)       = %2d\\n", 1 | 2 & 4, 1 | (2 & 4));
    a = 6; b = 3;
    printf("a + b << 2      = %2d   (a + b) << 2      = %2d\\n", a + b << 2, (a + b) << 2);
    printf("x > 5 && y < 10 = %2d   (x > 5) && (y < 10) = %d\\n", x > 5 && y < 10, (x > 5) && (y < 10));
    return 0;
}` },
    { t: 'note', tone: 'tip', title: 'Precedence is not evaluation order', text: 'Precedence says `f() + g() * h()` multiplies the results of `g` and `h` and adds the result of `f`. It does **not** say that `g` and `h` are called before `f`: the compiler may call the three functions in any order. That is the subject of the next page.' },
    { t: 'exercise', id: 'operators-ex-mask', kind: 'fix', title: 'A bit test that never works',
      task: 'The program reads a number and should report whether bit 2 (value 4) is set: `4` and `5` print `bit 2 is set`, `3` and `1` print `bit 2 is clear`. It gives wrong answers because of precedence. Fix it without changing the numbers.',
      starter: `#include <stdio.h>

int main(void)
{
    unsigned flags;
    scanf("%u", &flags);
    if (flags & 4 == 4)
        printf("bit 2 is set\\n");
    else
        printf("bit 2 is clear\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    unsigned flags;
    scanf("%u", &flags);
    if ((flags & 4) == 4)
        printf("bit 2 is set\\n");
    else
        printf("bit 2 is clear\\n");
    return 0;
}`,
      tests: [{ stdin: '4\n' }, { stdin: '5\n' }, { stdin: '3\n' }, { stdin: '1\n' }, { stdin: '12\n' }],
      hints: ['Which binds tighter, `&` or `==`? Check the table above.', 'The original is `flags & (4 == 4)`, which is `flags & 1`.'] },

    /* ───────────────────────── evaluation ───────────────────────── */
    { t: 'h', slug: 'expressions-and-evaluation-order', text: 'Expressions, side effects and evaluation order', id: 'expressions-evaluation' },
    { t: 'p', text: 'To reason about any expression you need a few precise terms from the C standard:' },
    { t: 'table', head: ['Term', 'Meaning', 'Examples'], rows: [
      ['**Expression**', 'operators and operands that compute a value (or designate an object)', '`3`, `x`, `a + b * 2`, `i++`'],
      ['**Statement**', 'a complete instruction; an expression followed by `;` is an expression statement', '`x = 5;`, `printf("hi");`, `i++;`'],
      ['**lvalue**', 'an expression that designates an object, so it has a location', '`x`, `a[2]`, `*p`, `s.field`'],
      ['**Modifiable lvalue**', 'an lvalue you may assign to: not `const`, not an array name', '`x` but not `const int k`'],
      ['**Value** (rvalue)', 'just a value, with no location', '`x + 1`, `5`, `i++`, `(x = 3)`'],
      ['**Side effect**', 'a change to an object (or a file, or I/O) caused by evaluating an expression', 'the store in `x = 3`, `i++`, `printf(...)`'],
      ['**Sequence point**', 'a point where all earlier side effects are complete', '`;`, after the left of `&&` `||` `?:` `,`, before a function call'],
    ] },
    { t: 'sub', text: 'What is fixed and what is not' },
    { t: 'list', items: [
      '**Grouping** is fixed by precedence and associativity.',
      '**The order of evaluating operands** is fixed only for `&&`, `||`, `?:` and `,` (left first). For `+`, `*`, `==`, the arguments of a function call and nearly everything else it is **unspecified**: the compiler may choose, and may choose differently in different places.',
      '**Unspecified is not undefined.** In `f() + g()` both calls happen completely, and the sum is defined; only the order of any output they print may differ.',
      '**Unsequenced modifications are undefined** (C17 6.5p2): changing one object twice, or changing it and reading it for another purpose, with no sequence point between.',
    ] },
    { t: 'table', head: ['Code', 'Category'], rows: [
      ['`x = a + b * c;`', 'defined: grouping is fixed, no side effect conflicts'],
      ['`x = f() + g();`', 'defined result; the **order of the calls is unspecified**'],
      ['`printf("%d %d", f(), g());`', 'same: the two calls may run in either order'],
      ['`i = i + 1;`', 'defined: the read of `i` feeds the value being stored'],
      ['`y = i++ * 2;`', 'defined: `i` and `y` each changed once'],
      ['`i = i++;`', '**undefined**'],
      ['`y = i++ + i;`', '**undefined**'],
      ['`printf("%d %d", i, i++);`', '**undefined**'],
      ['`n++ && n > 3`', 'defined: `&&` puts a sequence point after `n++`'],
      ['`-16 >> 2`', '**implementation-defined**: gcc gives -4'],
      ['`(char)200`', '**implementation-defined**: gcc gives -56'],
    ] },
    { t: 'example', id: 'operators-eval-1', title: 'Unspecified order, made visible', explain: 'Each function prints its name. C allows the calls in `left() + right()` and in the `printf` arguments to happen in either order; what you see is gcc\'s choice for this program, not a rule. The `&&` and comma lines are guaranteed left to right.',
      code: `#include <stdio.h>

int left(void)  { printf("left ");  return 1; }
int right(void) { printf("right "); return 2; }

int main(void)
{
    int sum = left() + right();
    printf("-> sum %d (order unspecified)\\n", sum);

    printf("-> %d %d (argument order unspecified)\\n", left(), right());

    int both = left() && right();
    printf("-> && gives %d (left always first)\\n", both);

    int last = (left(), right());
    printf("-> comma gives %d (left always first)\\n", last);
    return 0;
}` },
    { t: 'p', text: 'Use the playground to experiment with any mixture of arithmetic, comparison, logical, bitwise, assignment and conditional operators. It shows the tokens, the grouping, the tree, every promotion and conversion, and the variables before and after. For anything it does not model (function calls, arrays, pointers), or to confirm a result, press **Check with the real compiler**: it builds an equivalent C program for gcc.' },
    { t: 'visual', name: 'exprLab', preset: 'playground' },

    { t: 'p', text: 'The exact sequencing rule (which reads and writes may meet in one expression) and the default argument promotions are covered in [[sequencing]] and [[default-argument-promotions]].' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'operators-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'One more exercise that combines several operators, then the end-of-module check. Every "what does it print" answer below was produced by compiling the program with gcc, so the answers are real output, not guesses.' },
    { t: 'exercise', id: 'operators-ex-digits', kind: 'write', title: 'Sum and count of digits',
      task: 'Read a non-negative integer and print how many digits it has and their sum, in the form `digits = 4, sum = 10` (for 1234). Use `%` to take the last digit and `/` to remove it. The number 0 has one digit.',
      starter: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    int digits = 0, sum = 0;
    /* your loop here */
    printf("digits = %d, sum = %d\\n", digits, sum);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    int digits = 0, sum = 0;
    do {
        sum += n % 10;
        n /= 10;
        digits++;
    } while (n != 0);
    printf("digits = %d, sum = %d\\n", digits, sum);
    return 0;
}`,
      tests: [{ stdin: '1234\n' }, { stdin: '0\n' }, { stdin: '7\n' }, { stdin: '1000000\n' }, { stdin: '99999\n' }],
      hints: ['`n % 10` is the last digit, and `n /= 10` removes it.', 'Repeat until `n` is 0. To count 0 as one digit, test the condition after the first round: a `do … while` loop.'] },
    { t: 'quiz', id: 'operators-assessment', title: 'Operators: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void) { printf("%d %d\\n", 7 / 2, -7 / 2); return 0; }`,
        options: ['3 -3', '3 -4', '4 -4', '3 -3.5'], answer: 0, why: 'Integer division truncates toward zero, so −3.5 becomes −3.', wrong: ['', 'Rounding down (floor) would give −4, but C truncates toward zero.', 'Neither result is rounded to the nearest.', '`%d` prints an `int`; integer division has no fraction.'] },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int i = 5;
    int a = i++;
    int b = ++i;
    printf("%d %d %d\\n", a, b, i);
    return 0;
}`, options: ['5 7 7', '6 7 7', '5 6 7', '6 6 6'], answer: 0, why: '`a` gets the old value 5 (i becomes 6), then `++i` makes `i` 7 and `b` gets the new value 7.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void) { printf("%d\\n", 1 + 2 * 3 << 1); return 0; }`, options: ['14', '18', '7', '13'], answer: 0, why: '`*` first (6), then `+` (7), then `<<` has lower precedence than `+`: 7 << 1 = 14.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void) { printf("%d\\n", -1 < 1u); return 0; }`, options: ['0', '1'], answer: 0, why: 'The `int` -1 converts to `unsigned` (4294967295) to meet `1u`, and 4294967295 < 1 is false.' },
      { q: 'Which statement has **undefined** behaviour?', options: ['`i = i + 1;`', '`i = i++;`', '`x = i++;`', '`i++; i++;`'], answer: 1, why: '`i = i++` modifies `i` twice with no sequence point between. The others change each variable at most once per full expression.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int n = 0, total = 10;
    if (n != 0 && total / n > 1)
        printf("big\\n");
    else
        printf("safe\\n");
    return 0;
}`, options: ['safe', 'big', 'nothing: it crashes with a division by zero'], answer: 0, why: '`n != 0` is false, so `&&` never evaluates `total / n`: short-circuit evaluation is guaranteed.' },
      { q: 'What does this print on x86-64 Linux?', output: true, code: `#include <stdio.h>
int main(void) { printf("%zu\\n", sizeof(1 ? 1 : 2.0)); return 0; }`, options: ['8', '4', '1'], answer: 0, why: 'The result of `?:` has the common type of both arms, `double`, whichever arm is chosen; a `double` is 8 bytes on gcc / x86-64.' },
      { q: 'Debugging: the user typed 0. What does this print?', output: true, stdin: '0', code: `#include <stdio.h>
int main(void)
{
    int x;
    scanf("%d", &x);
    if (x = 0)
        printf("zero\\n");
    else
        printf("not zero\\n");
    return 0;
}`, options: ['not zero', 'zero'], answer: 0, why: '`x = 0` is an assignment whose value is 0 (false), so the `else` branch runs whatever was typed. The test should be `x == 0`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    unsigned char c = 255;
    c++;
    printf("%d\\n", c);
    return 0;
}`, options: ['0', '256', '-1', '255'], answer: 0, why: '`c + 1` is computed as the `int` 256, then stored back into 8 bits: 256 modulo 256 is 0.' },
      { q: 'Fill in the blank so `x` becomes `x * (a + b)`: `x ___ a + b;`', options: ['`*=`', '`=*`', '`* =`', '`**=`'], answer: 0, why: 'Compound assignment treats the whole right side as one operand: `x *= a + b` is `x = x * (a + b)`. `=*` would parse as `= *`, a dereference.' },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Timer', title: 'Time and units', text: '`/` and `%` split totals into hours, minutes and seconds, bytes into KiB and remainder, pixels into rows and columns.' },
      { icon: 'RotateCw', title: 'Ring buffers', text: '`head = (head + 1) % SIZE` makes an index wrap around a fixed-size queue, as in serial-port and network receive buffers.' },
      { icon: 'ShieldCheck', title: 'Safe conditions', text: '`p != NULL && p->len > 0` and `n != 0 && sum / n` rely on short-circuit evaluation to avoid crashes.' },
      { icon: 'SlidersHorizontal', title: 'Clamping', text: '`v = v < lo ? lo : v > hi ? hi : v;` keeps a sensor reading or a volume level within its limits.' },
      { icon: 'Flag', title: 'Flags', text: '`flags |= BIT`, `flags &= ~BIT`, `(flags & BIT) != 0`: configuration bits in drivers and network protocols.' },
      { icon: 'Hash', title: 'Checksums', text: '`sum += byte; sum %= 255;` and similar running sums detect corrupted data in files and packets.' },
    ] },
    { t: 'example', id: 'operators-real-1', title: 'A ring buffer index and a clamp', explain: 'The index wraps with `%`, so it never leaves the array. The clamp keeps a value inside a range with nested `?:`.',
      code: `#include <stdio.h>

#define SIZE 4

int main(void)
{
    int buffer[SIZE] = {0};
    int head = 0;
    for (int value = 1; value <= 6; value++) {
        buffer[head] = value;
        head = (head + 1) % SIZE;   /* 0 1 2 3 0 1 ... */
    }
    printf("buffer: %d %d %d %d, next write at %d\\n", buffer[0], buffer[1], buffer[2], buffer[3], head);

    int readings[] = { -20, 15, 140 };
    for (int i = 0; i < 3; i++) {
        int v = readings[i];
        int clamped = v < 0 ? 0 : v > 100 ? 100 : v;
        printf("reading %4d -> %3d\\n", v, clamped);
    }
    return 0;
}` },
  ],
};
