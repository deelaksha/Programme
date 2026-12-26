import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'decisions',
  group: 'Control flow',
  title: 'Making decisions',
  icon: 'GitBranch',
  color: '#2f6f3e',
  tagline: 'if, else, else-if chains, nested decisions and switch: choosing which statements run.',
  minutes: 60,
  keyPoints: [
    '`if (condition)` runs the next statement only when the condition is non-zero; `else` runs when it is zero ([[truthiness]]).',
    'Without braces, `if` controls exactly **one** statement. Use braces for every branch, even a one-line one.',
    'An `else if` chain tests conditions from top to bottom and runs only the first branch whose condition holds; order the tests accordingly.',
    'An `else` belongs to the nearest unmatched `if` in the same block, whatever the indentation says.',
    '`switch` compares one integer value against constant `case` labels and jumps to the match; without `break`, execution falls through into the next case.',
    'Classic mistakes: `=` instead of `==`, a `;` right after `if (…)`, comparing floating-point values with `==`, and chained comparisons like `a < b < c`.',
  ],
  blocks: [
    { t: 'p', text: 'So far every program ran its statements from top to bottom, each exactly once. Real programs must react: print an error if the input is invalid, charge a different price for children, stop a motor when a sensor reports overheating. **Selection statements** choose which statements run, based on a value computed at run time.' },
    { t: 'p', text: 'C has two: `if` (with optional `else`) and `switch`. The conditions they test are ordinary expressions built with the relational and logical operators you already know ([[relational-operators]], [[logical-operators]]); the conditional operator `?:` chooses between two **values** rather than two statements ([[conditional-operator]]).' },
    { t: 'note', tone: 'info', title: 'Watching control flow', text: 'This lesson uses recorded traces: each program was compiled and stepped through line by line in gdb, and every step was saved. Use **Next** and **Previous** to move through the run and watch which lines execute and which are skipped. Press **Edit and run this program** to change the input and run it yourself.' },

    /* ───────────────────────── if ───────────────────────── */
    { t: 'h', slug: 'the-if-statement', text: 'The if statement', id: 'if-statement' },
    { t: 'code', code: `if (condition)
    statement`, caption: 'Syntax' },
    { t: 'list', items: [
      'The `condition` is evaluated. It can be any scalar expression: a comparison, a variable, a function call.',
      'If its value is **non-zero**, `statement` runs. If it is **zero**, `statement` is skipped and execution continues after it ([[truthiness]]).',
      '`statement` is one statement. To run several, group them in a **compound statement** (a block): `{ … }`.',
    ] },
    { t: 'visual', name: 'syntaxExplorer', preset: 'condition' },
    { t: 'trace', id: 'decisions-trace-if', title: 'An if with a block', stdin: '-4\n',
      explain: 'The input is -4, so the condition `n < 0` is true and both statements in the block run. Edit the program, change the input to 7, and the block is skipped.',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    if (n < 0) {
        printf("%d is negative; using its absolute value\\n", n);
        n = -n;
    }
    printf("n = %d\\n", n);
    return 0;
}` },
    { t: 'sub', text: 'What the compiler does' },
    { t: 'p', text: 'The compiler translates an `if` into a **conditional jump**: compute the condition, compare it with zero, and if it is zero, jump past the statement. On x86-64, gcc typically emits a `cmp` followed by a `jge`/`jle`/`je`-style instruction for this. The processor never "sees" the if; it only sees an instruction that may or may not change where execution continues. That is what the trace shows as a skipped line.' },
    { t: 'example', id: 'decisions-if-1', title: 'Several independent ifs', stdin: '15\n',
      explain: 'Each `if` is tested separately, so a number can trigger several messages. Try 30, 7 and 0.',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    if (n % 3 == 0)
        printf("%d is divisible by 3\\n", n);
    if (n % 5 == 0)
        printf("%d is divisible by 5\\n", n);
    if (n % 2 != 0)
        printf("%d is odd\\n", n);
    if (n)
        printf("%d is not zero\\n", n);
    return 0;
}` },

    /* ───────────────────────── if-else ───────────────────────── */
    { t: 'h', slug: 'if-else', text: 'if … else: two branches', id: 'if-else' },
    { t: 'p', text: '`if (condition) statement1 else statement2` runs **exactly one** of the two statements: `statement1` when the condition is non-zero, `statement2` when it is zero.' },
    { t: 'trace', id: 'decisions-trace-else', title: 'Exactly one branch runs', stdin: '17\n',
      explain: 'With 17 the condition `n % 2 == 0` is false: the trace jumps over the first branch straight into the `else` block.',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    scanf("%d", &n);
    if (n % 2 == 0) {
        printf("%d is even\\n", n);
    } else {
        printf("%d is odd\\n", n);
    }
    printf("done\\n");
    return 0;
}` },
    { t: 'p', text: 'When both branches only compute a value for the same variable, `?:` can express it in one expression: `const char *kind = n % 2 == 0 ? "even" : "odd";` ([[conditional-operator]]). When the branches **do** different things, use `if`/`else`.' },
    { t: 'exercise', id: 'decisions-ex-pass', kind: 'complete', title: 'Pass or fail',
      task: 'Read a mark from 0 to 100. Print `pass` if it is 50 or more and `fail` otherwise. Complete the condition.',
      starter: `#include <stdio.h>

int main(void)
{
    int mark;
    scanf("%d", &mark);
    if (0 /* TODO: replace 0 with the condition */)
        printf("pass\\n");
    else
        printf("fail\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int mark;
    scanf("%d", &mark);
    if (mark >= 50)
        printf("pass\\n");
    else
        printf("fail\\n");
    return 0;
}`,
      tests: [{ stdin: '50\n' }, { stdin: '49\n' }, { stdin: '100\n' }, { stdin: '0\n' }, { stdin: '51\n' }, { stdin: '1\n' }],
      hints: ['50 itself is a pass: which operator includes it?'] },

    /* ───────────────────────── else-if ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'if-else' },
    { t: 'h', slug: 'else-if-chains', text: 'else if chains', id: 'else-if' },
    { t: 'p', text: 'C has no `elseif` keyword. An "else-if chain" is simply an `else` whose statement is another `if`:' },
    { t: 'code', code: `if (score >= 90)       grade = 'A';
else if (score >= 75)  grade = 'B';
else if (score >= 60)  grade = 'C';
else                   grade = 'F';` },
    { t: 'list', items: [
      'The conditions are tested **in order, from the top**. The first one that is true has its branch run, and the rest of the chain is skipped.',
      'So each later test can rely on the earlier ones having failed: the `score >= 75` test runs only for scores below 90, so it does not need `&& score < 90`.',
      'The final `else` catches everything else. Without it, possibly no branch runs.',
      '**Order matters.** Put `score >= 60` first and every passing score gets a C.',
    ] },
    { t: 'trace', id: 'decisions-trace-chain', title: 'Testing from the top', stdin: '68\n',
      explain: 'With 68 the first two tests fail, the third succeeds, and the final `else` is never examined.',
      code: `#include <stdio.h>

int main(void)
{
    int score;
    scanf("%d", &score);
    char grade;
    if (score >= 90)
        grade = 'A';
    else if (score >= 75)
        grade = 'B';
    else if (score >= 60)
        grade = 'C';
    else
        grade = 'F';
    printf("score %d -> grade %c\\n", score, grade);
    return 0;
}` },
    { t: 'example', id: 'decisions-chain-1', title: 'Body-mass index categories', stdin: '72 1.80\n',
      explain: 'A chain over ranges of a `double`. Each test only needs the upper limit, because the lower limit is implied by the tests above it.',
      code: `#include <stdio.h>

int main(void)
{
    double kg, m;
    if (scanf("%lf %lf", &kg, &m) != 2 || kg <= 0 || m <= 0) {
        printf("type weight in kg and height in m\\n");
        return 1;
    }
    double bmi = kg / (m * m);
    printf("BMI %.1f: ", bmi);
    if (bmi < 18.5)
        printf("underweight\\n");
    else if (bmi < 25.0)
        printf("normal\\n");
    else if (bmi < 30.0)
        printf("overweight\\n");
    else
        printf("obese\\n");
    return 0;
}` },
    { t: 'exercise', id: 'decisions-ex-order', kind: 'fix', title: 'Every ticket costs the same',
      task: 'Ticket prices: children under 12 pay 5, people under 65 pay 12, everyone else pays 7. The program prints `price: 12` for an 8-year-old. Fix the chain so ages 8, 30, 70, 11, 12, 64 and 65 get 5, 12, 7, 5, 12, 12 and 7.',
      starter: `#include <stdio.h>

int main(void)
{
    int age, price;
    scanf("%d", &age);
    if (age < 65)
        price = 12;
    else if (age < 12)
        price = 5;
    else
        price = 7;
    printf("price: %d\\n", price);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int age, price;
    scanf("%d", &age);
    if (age < 12)
        price = 5;
    else if (age < 65)
        price = 12;
    else
        price = 7;
    printf("price: %d\\n", price);
    return 0;
}`,
      tests: [{ stdin: '8\n' }, { stdin: '30\n' }, { stdin: '70\n' }, { stdin: '11\n' }, { stdin: '12\n' }, { stdin: '64\n' }, { stdin: '65\n' }],
      hints: ['An 8-year-old is also under 65. Which test does the chain try first?', 'Test the narrowest range first.'] },

    /* ───────────────────────── nested ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'else-if' },
    { t: 'h', slug: 'nested-decisions', text: 'Nested decisions and the dangling else', id: 'nested-if' },
    { t: 'p', text: 'Any branch can contain another `if`. Nesting expresses "only consider this question if the first answer was yes":' },
    { t: 'trace', id: 'decisions-trace-nested', title: 'A decision inside a decision', stdin: '2024 2\n',
      explain: 'The leap-year question is only asked for February. Step through with 2024 2, then edit the input to 2023 2 and 2024 4.',
      code: `#include <stdio.h>

int main(void)
{
    int year, month, days;
    scanf("%d %d", &year, &month);
    if (month == 2) {
        if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0)
            days = 29;
        else
            days = 28;
    } else if (month == 4 || month == 6 || month == 9 || month == 11) {
        days = 30;
    } else {
        days = 31;
    }
    printf("%d-%02d has %d days\\n", year, month, days);
    return 0;
}` },
    { t: 'sub', text: 'The dangling else', id: 'dangling-else' },
    { t: 'p', text: 'Without braces, an `else` belongs to the **nearest preceding `if` that does not already have an else**, regardless of indentation. The indentation below suggests the opposite:' },
    { t: 'example', id: 'decisions-dangling-1', title: 'Indentation does not decide', explain: 'The `else` belongs to `if (b > 0)`, so with `a = -1` nothing is printed at all. gcc warns: "suggest explicit braces to avoid ambiguous else" (`-Wdangling-else`, part of `-Wall` via `-Wparentheses`).',
      code: `#include <stdio.h>

int main(void)
{
    int a = -1, b = 5;
    if (a > 0)
        if (b > 0)
            printf("both positive\\n");
    else
        printf("a is not positive\\n");     /* never printed: this else belongs to if (b > 0) */

    if (a > 0) {
        if (b > 0)
            printf("both positive\\n");
    } else {
        printf("a is not positive (with braces)\\n");
    }
    return 0;
}` },
    { t: 'note', tone: 'tip', title: 'Always use braces', text: 'Braces around every branch remove the dangling-else problem and the "added a second line, forgot the braces" bug in one go. Many coding standards (MISRA C, CERT C, the Linux kernel for multi-line bodies) require them.' },

    /* ───────────────────────── switch ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'nested-if' },
    { t: 'h', slug: 'switch', text: 'switch: choosing by value', id: 'switch-statement' },
    { t: 'code', code: `switch (expression) {
case constant1:
    statements
    break;
case constant2:
case constant3:          /* two labels, one branch */
    statements
    break;
default:
    statements
}`, caption: 'Syntax' },
    { t: 'list', items: [
      'The `expression` must have an **integer type** (including `char` and `enum`). It is evaluated once.',
      'Each `case` label must be an **integer constant expression** (`3`, `\'q\'`, `MAX + 1`), and no two labels may be equal. Ranges, strings and variables are not allowed.',
      'Execution **jumps** to the matching label, or to `default` if there is no match, or past the whole switch if there is no `default`.',
      'From there it runs **straight down** through the following statements, ignoring further labels, until a `break` (which leaves the switch) or the end. This is **fall-through**.',
    ] },
    { t: 'trace', id: 'decisions-trace-switch', title: 'Jumping to a label', stdin: '*\n',
      explain: 'The switch jumps directly to `case \'*\'`; the other cases are never examined. `break` then leaves the switch.',
      code: `#include <stdio.h>

int main(void)
{
    double a = 6, b = 4, r = 0;
    char op;
    scanf(" %c", &op);
    switch (op) {
    case '+':
        r = a + b;
        break;
    case '-':
        r = a - b;
        break;
    case '*':
    case 'x':
        r = a * b;
        break;
    case '/':
        r = a / b;
        break;
    default:
        printf("unknown operator %c\\n", op);
        return 1;
    }
    printf("%g %c %g = %g\\n", a, op, b, r);
    return 0;
}` },
    { t: 'sub', text: 'Fall-through, accidental and deliberate' },
    { t: 'p', text: 'Forgetting a `break` is a classic bug: the next case\'s statements run too. Occasionally fall-through is intended, for example to accumulate effects; then say so with a comment, or with `__attribute__((fallthrough));` in gcc (C23 adds `[[fallthrough]]`). gcc\'s `-Wimplicit-fallthrough` (in `-Wextra`) warns about unmarked fall-through.' },
    { t: 'trace', id: 'decisions-trace-fall', title: 'Missing break statements', stdin: '2\n',
      explain: 'Starting at `case 2`, execution falls through `case 3` and `default` because there is no `break`. The comments mark the fall-through as intended, which also silences gcc\'s warning.',
      code: `#include <stdio.h>

int main(void)
{
    int level;
    scanf("%d", &level);
    printf("access for level %d:", level);
    switch (level) {
    case 1:
        printf(" admin");
        /* fall through */
    case 2:
        printf(" write");
        /* fall through */
    case 3:
        printf(" read");
        /* fall through */
    default:
        printf(" login");
    }
    printf("\\n");
    return 0;
}` },
    { t: 'table', head: ['Use', 'When'], rows: [
      ['`switch`', 'one integer value compared with several fixed constants: menu choices, commands, states, message types'],
      ['`if` / `else if`', 'ranges (`x < 10`), non-integer values (doubles, strings), conditions on different variables, complex tests'],
    ] },
    { t: 'exercise', id: 'decisions-ex-switch', kind: 'fix', title: 'A menu that does too much',
      task: 'Choice 1 should print only `starting`, choice 2 only `stopping`, choice 3 only `status`, anything else `unknown choice`. Fix the switch.',
      starter: `#include <stdio.h>

int main(void)
{
    int choice;
    scanf("%d", &choice);
    switch (choice) {
    case 1:
        printf("starting\\n");
    case 2:
        printf("stopping\\n");
    case 3:
        printf("status\\n");
    default:
        printf("unknown choice\\n");
    }
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int choice;
    scanf("%d", &choice);
    switch (choice) {
    case 1:
        printf("starting\\n");
        break;
    case 2:
        printf("stopping\\n");
        break;
    case 3:
        printf("status\\n");
        break;
    default:
        printf("unknown choice\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '1\n' }, { stdin: '2\n' }, { stdin: '3\n' }, { stdin: '9\n' }, { stdin: '0\n' }, { stdin: '4\n' }, { stdin: '-1\n' }],
      hints: ['What stops execution from running into the next case?'] },

    /* ───────────────────────── mistakes ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'switch-fallthrough' },
    { t: 'h', slug: 'common-mistakes-with-conditions', text: 'Common mistakes with conditions', id: 'condition-mistakes' },
    { t: 'table', head: ['Mistake', 'What happens', 'Fix'], rows: [
      ['`if (x = 5)`', 'assigns 5, then tests 5: always true', '`if (x == 5)`; gcc warns with `-Wall`'],
      ['`if (x > 0);` then a block', 'the `;` is the (empty) statement; the block always runs', 'remove the `;`; gcc warns with `-Wextra` (`-Wempty-body`)'],
      ['`if (0 < x < 10)`', '`(0 < x) < 10` is always true', '`if (0 < x && x < 10)`'],
      ['`if (d == 0.3)` for a `double`', 'usually false for computed values ([[float-comparison]])', 'compare with a tolerance'],
      ['`if (i < len)` with `int i`, `unsigned len`', 'a negative `i` becomes huge ([[signed-unsigned-compare]])', 'use the same signedness'],
      ['two `if`s instead of `else if`', 'both may run; or the second undoes the first', '`else if` when the cases exclude each other'],
      ['missing braces with two statements', 'only the first is controlled', 'braces on every branch'],
    ] },
    { t: 'visual', name: 'syntaxExplorer', preset: 'condition-assign' },
    { t: 'example', id: 'decisions-mistakes-1', title: 'Three bugs, side by side', explain: 'Each line has the bug and its fix. gcc warns about the first two with `-Wall -Wextra`: read the warnings in the output panel.',
      code: `#include <stdio.h>

int main(void)
{
    int x = 0;
    if ((x = 5))                       /* bug: assignment (extra parentheses silence the warning) */
        printf("assignment: x is now %d, and the test was true\\n", x);
    x = 0;
    if (x == 5)
        printf("never printed\\n");
    else
        printf("comparison: x == 5 is false\\n");

    if (x > 3);                          /* bug: empty statement */
    {
        printf("this block runs whatever x is\\n");
    }

    int t = 50;
    printf("0 < t < 10 gives %d, 0 < t && t < 10 gives %d\\n", 0 < t < 10, 0 < t && t < 10);
    return 0;
}` },
    { t: 'exercise', id: 'decisions-ex-range', kind: 'fix', title: 'A range check that accepts everything',
      task: 'The program should print `in range` only for temperatures from 18 to 26 inclusive, and `out of range` otherwise. Fix the condition.',
      starter: `#include <stdio.h>

int main(void)
{
    int t;
    scanf("%d", &t);
    if (18 <= t <= 26)
        printf("in range\\n");
    else
        printf("out of range\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int t;
    scanf("%d", &t);
    if (18 <= t && t <= 26)
        printf("in range\\n");
    else
        printf("out of range\\n");
    return 0;
}`,
      tests: [{ stdin: '20\n' }, { stdin: '18\n' }, { stdin: '26\n' }, { stdin: '30\n' }, { stdin: '-5\n' }],
      hints: ['`18 <= t <= 26` is `(18 <= t) <= 26`. What are the possible values of `(18 <= t)`?'] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'visual', name: 'flowLab', preset: 'short-circuit-and' },
    { t: 'h', slug: 'decisions-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'decisions-ex-triangle', kind: 'write', title: 'Classify a triangle',
      task: 'Read three side lengths (whole numbers). Print `not a triangle` if any side is not positive or if one side is at least the sum of the other two. Otherwise print `equilateral` (all equal), `isosceles` (exactly two equal) or `scalene` (all different).',
      starter: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    /* your decisions here */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    if (a <= 0 || b <= 0 || c <= 0 || a >= b + c || b >= a + c || c >= a + b)
        printf("not a triangle\\n");
    else if (a == b && b == c)
        printf("equilateral\\n");
    else if (a == b || b == c || a == c)
        printf("isosceles\\n");
    else
        printf("scalene\\n");
    return 0;
}`,
      tests: [{ stdin: '3 3 3\n' }, { stdin: '3 3 5\n' }, { stdin: '5 3 3\n' }, { stdin: '3 4 5\n' }, { stdin: '1 2 3\n' }, { stdin: '0 4 4\n' }],
      hints: ['Check "not a triangle" first, so the later tests only see valid triangles.', 'Equilateral must be tested before isosceles: an equilateral triangle also has two equal sides.'] },
    { t: 'exercise', id: 'decisions-ex-shipping', kind: 'modify', level: 'medium', title: 'Add a middle band to the shipping rule',
      task: 'The program reads an order total in whole euros and prints `shipping: 5` below 50 and `shipping: 0` otherwise. Change it to these rules: a negative total prints `invalid total`; below 50 prints `shipping: 5`; 50 to 99 prints `shipping: 2`; 100 or more prints `shipping: 0`.',
      starter: `#include <stdio.h>

int main(void)
{
    int total;
    scanf("%d", &total);
    if (total < 50)
        printf("shipping: 5\\n");
    else
        printf("shipping: 0\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int total;
    scanf("%d", &total);
    if (total < 0)
        printf("invalid total\\n");
    else if (total < 50)
        printf("shipping: 5\\n");
    else if (total < 100)
        printf("shipping: 2\\n");
    else
        printf("shipping: 0\\n");
    return 0;
}`,
      tests: [{ stdin: '20\n', label: 'small order' }, { stdin: '49\n', label: 'just below 50' }, { stdin: '50\n', label: 'exactly 50' }, { stdin: '99\n', label: 'just below 100' }, { stdin: '100\n', label: 'exactly 100' }, { stdin: '-1\n', label: 'negative total' }],
      hints: ['Turn the `if … else` into an `else if` chain with four branches.', 'Test the invalid case first; then each later test only needs the upper limit of its band.'],
      explain: 'The chain tests the bands in increasing order, so when `total < 100` is reached the value is already known to be at least 50. Only the first true branch runs.' },
    { t: 'quiz', id: 'decisions-assessment', title: 'Decisions: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int x = 7;
    if (x > 5)
        printf("A");
    if (x > 3)
        printf("B");
    else
        printf("C");
    printf("\\n");
    return 0;
}`, options: ['AB', 'A', 'B', 'ABC'], answer: 0, why: 'The two `if` statements are independent: both conditions are true.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int x = 7;
    if (x > 5)
        printf("A");
    else if (x > 3)
        printf("B");
    else
        printf("C");
    printf("\\n");
    return 0;
}`, options: ['A', 'AB', 'B', 'C'], answer: 0, why: 'In an else-if chain only the first true branch runs.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int n = 2;
    switch (n) {
    case 1: printf("one ");
    case 2: printf("two ");
    case 3: printf("three ");
    default: printf("many");
    }
    printf("\\n");
    return 0;
}`, options: ['two three many', 'two', 'two many', 'one two three many'], answer: 0, why: 'Execution jumps to `case 2` and falls through every following label because there is no `break`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int x = 0;
    if (x = 0)
        printf("zero\\n");
    else
        printf("nonzero %d\\n", x);
    return 0;
}`, options: ['nonzero 0', 'zero', 'nonzero 1'], answer: 0, why: '`x = 0` assigns 0 and its value, 0, is false.' },
      { q: 'Which of these is **not** allowed as a `case` label?', options: ['`case n:` where `n` is an `int` variable', '`case \'q\':`', '`case 3 + 4:`', '`case MAX:` with `#define MAX 10`'], answer: 0, why: 'A case label must be an integer constant expression; a variable is not constant.' },
      { q: 'Debugging: this prints `checking` and `x is big` even when x is 1. Why?', code: `if (x > 100);
{
    printf("x is big\\n");
}`, options: ['the `;` after the condition is an empty statement, so the block is not part of the if', 'blocks always run in C', '`>` compares addresses', 'printf ignores conditions'], answer: 0, why: '`if (x > 100);` controls the empty statement. The block that follows is an ordinary statement that always runs.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a = 5, b = -3;
    if (a > 0)
        if (b > 0)
            printf("both\\n");
        else
            printf("only a\\n");
    return 0;
}`, options: ['only a', 'both', '(nothing)'], answer: 0, why: 'The `else` belongs to the nearest `if`, `if (b > 0)`; here the indentation happens to agree.' },
      { q: 'A grading chain is written `if (mark >= 50) … else if (mark >= 80) … else if (mark >= 90) …`. What is wrong with it?', options: ['every mark of 50 or more takes the first branch, so the 80 and 90 branches can never run', 'an `else if` chain may contain at most two conditions', 'the conditions must use `==` to compare marks', 'nothing: C checks all the conditions and picks the best one'], answer: 0, why: 'An else-if chain runs the **first** true branch and skips the rest. With overlapping ranges, put the most restrictive test first: `>= 90`, then `>= 80`, then `>= 50`.', wrong: ['', 'A chain can have any number of `else if` branches.', '`>=` is the right operator for a range; `==` would only match one exact mark.', 'C stops at the first condition that is true; it does not compare branches.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Thermometer', title: 'Thermostats and controllers', text: 'Compare a sensor reading with thresholds and switch heating, cooling or an alarm on or off.' },
      { icon: 'Terminal', title: 'Command interpreters', text: 'A `switch` on the first character or a command code selects what to do: menus, CLIs, network protocol handlers.' },
      { icon: 'ShieldCheck', title: 'Input validation', text: 'Reject impossible values before using them: negative quantities, out-of-range ports, empty names.' },
      { icon: 'Workflow', title: 'State machines', text: 'Traffic lights, vending machines and TCP connections switch on their current state to decide the next one.' },
      { icon: 'Banknote', title: 'Pricing rules', text: 'Discounts, tax bands and shipping costs are else-if chains over ranges.' },
      { icon: 'Router', title: 'Packet handling', text: 'A router inspects a packet\'s type field and `switch`es to the handler for IPv4, IPv6, ARP or VLAN-tagged frames.' },
    ] },
    { t: 'example', id: 'decisions-real-1', title: 'A traffic-light state machine', explain: 'The `switch` chooses the next state from the current one: the core of every state machine. `enum` (covered in its own lesson) gives the states names.',
      code: `#include <stdio.h>

enum light { RED, GREEN, YELLOW };

int main(void)
{
    enum light state = RED;
    const char *name[] = { "red", "green", "yellow" };
    for (int tick = 0; tick < 6; tick++) {
        printf("tick %d: %s\\n", tick, name[state]);
        switch (state) {
        case RED:    state = GREEN;  break;
        case GREEN:  state = YELLOW; break;
        case YELLOW: state = RED;    break;
        }
    }
    return 0;
}` },
  ],
};
