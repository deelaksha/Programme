import type { Catalog } from './types';

/**
 * Operator reference: the exact rules for each C17 operator (precedence, operands, result, pitfalls).
 * Teaching happens in the Operators lesson; each card links to its page there instead of repeating it.
 */
export const CATALOG: Catalog = {
  id: 'operators',
  title: 'Operators',
  icon: 'Calculator',
  color: '#5f3dc4',
  blurb: 'Every C operator: what it does, which operand types it accepts, the type of its result, its precedence and its traps. Precedence level 1 binds tightest (C17 6.5).',
  families: [
    {
      title: 'Overview',
      blurb: 'How operators group and in what order their operands are evaluated.',
      items: [
        {
          slug: 'precedence-table',
          name: 'Precedence table',
          summary: 'All C operators from tightest-binding to loosest, with their associativity.',
          facts: [['Levels', '15'], ['Right-to-left', 'unary, ?:, assignment'], ['Standard', 'C17 6.5 (the grammar)'], ['Lesson', 'Operators › Precedence']],
          body: [
            { t: 'p', text: 'Precedence decides **which operands belong to which operator**; associativity breaks ties between operators of the same level. Neither says which operand is *evaluated* first: that is a separate rule ([[op-evaluation-order]]). The C standard does not contain a table at all: the table is read off the grammar in C17 6.5, and every compiler agrees with it.' },
            { t: 'table', head: ['Level', 'Operators', 'Associativity'], rows: [
              ['1', '`()` call, `[]`, `.`, `->`, postfix `x++` `x--`, compound literal', 'left to right'],
              ['2', 'prefix `++x` `--x`, unary `+` `-`, `!`, `~`, cast `(type)`, `*` dereference, `&` address, `sizeof`, `_Alignof`', 'right to left'],
              ['3', '`*` `/` `%`', 'left to right'],
              ['4', '`+` `-`', 'left to right'],
              ['5', '`<<` `>>`', 'left to right'],
              ['6', '`<` `<=` `>` `>=`', 'left to right'],
              ['7', '`==` `!=`', 'left to right'],
              ['8', '`&` (bitwise AND)', 'left to right'],
              ['9', '`^`', 'left to right'],
              ['10', '`|`', 'left to right'],
              ['11', '`&&`', 'left to right'],
              ['12', '`||`', 'left to right'],
              ['13', '`?:`', 'right to left'],
              ['14', '`=` `+=` `-=` `*=` `/=` `%=` `<<=` `>>=` `&=` `^=` `|=`', 'right to left'],
              ['15', '`,`', 'left to right'],
            ] },
            { t: 'note', tone: 'warn', title: 'The three surprises', text: '`a & b == c` is `a & (b == c)`, because `==` (7) binds tighter than `&` (8). `a + b << 2` is `(a + b) << 2`. `*p++` is `*(p++)`. When in doubt, add parentheses: they cost nothing at run time.' },
            { t: 'example', id: 'operators/precedence-table-1', title: 'Precedence in action', explain: 'Each line prints an expression and the same expression with the grouping the compiler chose written out. The results match because the parentheses only show what precedence already did.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 6, b = 3, c = 2;
    printf("2 + 3 * 4      = %d, (2 + 3) * 4 = %d\\n", 2 + 3 * 4, (2 + 3) * 4);
    printf("10 - 5 - 2     = %d (left to right: (10 - 5) - 2)\\n", 10 - 5 - 2);
    printf("1 | 2 & 4      = %d (& first: 1 | (2 & 4))\\n", 1 | 2 & 4);
    printf("a + b << 2     = %d ((6 + 3) << 2)\\n", a + b << 2);
    printf("a & 2 == 2     = %d (a & (2 == 2) = 6 & 1)\\n", a & 2 == 2);
    printf("(a & 2) == 2   = %d\\n", (a & 2) == 2);
    printf("a > 5 && c < 9 = %d\\n", a > 5 && c < 9);
    return 0;
}`,
              tryThis: ['Remove the parentheses from `(a & 2) == 2` and predict the new result before running.', 'gcc warns about `1 | 2 & 4` and `a + b << 2` with `-Wall` (`-Wparentheses`): read the warning text.'] },
          ],
        },
        {
          slug: 'evaluation-order',
          name: 'Order of evaluation',
          summary: 'Which operand is computed first is mostly unspecified; only && || ?: and , have a fixed order.',
          facts: [['Fixed order', '`&&` `||` `?:` `,` and function calls (args before the call)'], ['Unspecified', 'operands of + * == …, function arguments'], ['Undefined', 'two unsequenced writes, or a write and a read, to one object'], ['Standard', 'C17 6.5p2, 5.1.2.3']],
          body: [
            { t: 'p', text: 'In `f() + g()` the compiler may call `g` first. Precedence groups the operands; it does **not** order their evaluation. C17 fixes the order only at a **sequence point**: after the left operand of `&&`, `||`, `?:` and `,`, at the end of a full expression (the `;`), and before a function is entered (after all its arguments are evaluated).', },
            { t: 'sub', text: 'Unsequenced modifications are undefined', id: 'op-evaluation-order' },
            { t: 'p', text: 'If one object is modified twice without a sequence point between, or modified and also read for another purpose, the behaviour is **undefined** (C17 6.5p2). There is no "right answer" for `i = i++ + 1;` or `a[i] = i++;` or `printf("%d %d", i, i++);`: different compilers, and the same compiler at different optimisation levels, give different results. gcc warns with `-Wall` (`-Wsequence-point`, "operation on \'i\' may be undefined").' },
            { t: 'table', head: ['Code', 'Status'], rows: [
              ['`i++; i++;`', 'fine: two full expressions'],
              ['`x = i++ * 2;`', 'fine: `i` is written once, `x` once'],
              ['`i = i + 1;`', 'fine: the read of `i` computes the value written'],
              ['`i = i++;`', '**undefined**: two writes to `i`'],
              ['`a[i] = i++;`', '**undefined**: `i` read for the index and written'],
              ['`f(i, i++)`', '**undefined**: argument evaluations are unsequenced'],
              ['`f() + g()`', 'unspecified order, but each call runs completely; not undefined'],
            ] },
            { t: 'example', id: 'operators/evaluation-order-1', title: 'Unspecified order, made visible', explain: 'Both functions print when called. C allows either order for `left() + right()`; gcc on x86-64 happens to call them in the order you see here, but you must not rely on it. The `&&` line is different: C guarantees left first.',
              code: `#include <stdio.h>

int left(void)  { printf("left ");  return 1; }
int right(void) { printf("right "); return 2; }

int main(void)
{
    int sum = left() + right();      /* order unspecified */
    printf("-> sum = %d\\n", sum);

    int both = left() && right();    /* && always evaluates left first */
    printf("-> both = %d\\n", both);
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Arithmetic',
      blurb: 'Addition, subtraction, multiplication, division and remainder.',
      items: [
        {
          slug: 'add-sub',
          name: '+ -',
          summary: 'Add or subtract two numbers (or move a pointer); unary forms give the value or its negation.',
          facts: [['Level', '4 (binary), 2 (unary)'], ['Operands', 'arithmetic types; pointer ± integer'], ['Result', 'common type after the usual arithmetic conversions'], ['Traps', 'signed overflow is undefined']],
          body: [
            { t: 'p', text: 'Both operands go through the [[usual-arithmetic-conversions]] first: `char` and `short` become `int` ([[integer-promotion]]), then the narrower type converts to the wider one. The result has that common type. Lesson page: [[arith-operators]].' },
            { t: 'list', items: [
              '**Signed overflow is undefined** ([[signed-overflow]]): `INT_MAX + 1` has no defined value.',
              '**Unsigned arithmetic wraps** modulo 2ᴺ ([[unsigned-wraparound]]): `0u - 1` is `UINT_MAX`.',
              '**Unary minus on the most negative value** overflows: `-INT_MIN` is undefined.',
              '**Unary plus** does nothing but promote: `+c` for a `char c` has type `int`.',
              'With a pointer, `p + n` moves by `n` *elements*, not bytes: see the pointers lesson.',
            ] },
            { t: 'example', id: 'operators/add-sub-1', title: 'Types decide the result', explain: '`c + 1` is an `int` because `c` is promoted. Mixing `int` with `double` gives `double`. Mixing `int` with `unsigned` converts the `int` to `unsigned`, so `-1 + 0u` is a huge number.',
              code: `#include <stdio.h>

int main(void)
{
    char c = 'a';
    printf("'a' + 1     = %d, as a char: %c\\n", c + 1, c + 1);
    printf("sizeof(c)   = %zu, sizeof(+c) = %zu\\n", sizeof c, sizeof(+c));
    printf("5 + 2.5     = %g\\n", 5 + 2.5);
    printf("-1 + 0u     = %u\\n", -1 + 0u);
    printf("10 - 15     = %d\\n", 10 - 15);
    printf("10u - 15u   = %u\\n", 10u - 15u);
    return 0;
}` },
          ],
        },
        {
          slug: 'mul-div',
          name: '* /',
          summary: 'Multiply or divide. Integer division truncates toward zero; dividing by zero is undefined.',
          facts: [['Level', '3'], ['Operands', 'arithmetic types'], ['Integer /', 'truncates toward zero (C99 and later)'], ['Traps', 'x / 0, INT_MIN / -1: undefined']],
          body: [
            { t: 'p', text: 'If both operands are integers, `/` gives an integer: the exact quotient with the fraction **discarded** (truncated toward zero), so `7 / 2` is 3 and `-7 / 2` is -3. If either operand is floating, the other converts and the division is floating: `7.0 / 2` is 3.5. Lesson page: [[integer-division]].' },
            { t: 'list', items: [
              'Integer division by zero is **undefined** ([[division-by-zero]]); on x86-64 Linux it usually kills the program with `SIGFPE`.',
              '`INT_MIN / -1` overflows (the answer 2³¹ does not fit) and is undefined too.',
              'Floating division by zero is not undefined under IEEE 754 (Annex F): it gives `inf` or `nan` ([[inf-nan]]).',
              'Write `x / 2.0` or `(double)x / 2`, not `(double)(x / 2)`: the cast after the division is too late.',
            ] },
            { t: 'example', id: 'operators/mul-div-1', title: 'Integer versus floating division', explain: 'The same numbers divided as integers and as doubles. The last line shows that the cast must come before the division.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 7, b = 2;
    printf("7 / 2           = %d\\n", a / b);
    printf("-7 / 2          = %d\\n", -a / b);
    printf("7 / -2          = %d\\n", a / -b);
    printf("7.0 / 2         = %g\\n", 7.0 / b);
    printf("(double)a / b   = %g\\n", (double)a / b);
    printf("(double)(a / b) = %g\\n", (double)(a / b));
    printf("1.0 / 0.0       = %g\\n", 1.0 / 0.0);
    return 0;
}` },
          ],
        },
        {
          slug: 'remainder',
          name: '%',
          summary: 'The remainder of integer division; its sign follows the left operand.',
          facts: [['Level', '3'], ['Operands', 'integer types only'], ['Rule', '(a / b) * b + a % b == a'], ['Floating', 'use fmod() from <math.h>']],
          body: [
            { t: 'p', text: 'Because `/` truncates toward zero, `%` is defined by `(a / b) * b + a % b == a`. That makes the remainder take the **sign of the left operand**: `-7 % 2` is `-1`, `7 % -2` is `1`. So `n % 2 == 1` is **false** for negative odd numbers; test `n % 2 != 0` instead. Lesson page: [[arith-operators]].' },
            { t: 'list', items: [
              '`%` on `float` or `double` is a compile error; use [[fn:fmod]].',
              '`x % 0` is undefined, like division by zero.',
              '`INT_MIN % -1` is undefined in C17 (the matching division overflows).',
              'For a power of two and an unsigned `x`, `x % 8` equals `x & 7`; compilers make that change themselves.',
            ] },
            { t: 'example', id: 'operators/remainder-1', title: 'Remainders with negative numbers', explain: 'Every line satisfies `(a / b) * b + a % b == a`. The odd test on `-7` shows why `!= 0` is the safe check.',
              code: `#include <stdio.h>

int main(void)
{
    int pairs[][2] = { {7, 2}, {-7, 2}, {7, -2}, {-7, -2} };
    for (int i = 0; i < 4; i++) {
        int a = pairs[i][0], b = pairs[i][1];
        printf("%3d / %2d = %2d   %3d %% %2d = %2d   check: %d\\n",
               a, b, a / b, a, b, a % b, (a / b) * b + a % b);
    }
    int n = -7;
    printf("n %% 2 == 1 ? %d   n %% 2 != 0 ? %d\\n", n % 2 == 1, n % 2 != 0);
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Increment and decrement',
      blurb: 'Add or subtract 1 and store the result back.',
      items: [
        {
          slug: 'increment-decrement',
          name: '++ --',
          summary: 'Prefix ++x yields the new value; postfix x++ yields the old value. Both store x + 1.',
          facts: [['Level', '1 (postfix), 2 (prefix)'], ['Operand', 'modifiable lvalue: arithmetic or pointer'], ['Result', 'a value, not an lvalue'], ['Traps', 'two in one expression on one variable: undefined']],
          body: [
            { t: 'p', text: '`++x` means `x += 1` and its value is the **new** `x`. `x++` also adds 1, but its value is the **old** `x`. Exactly when the store happens inside the expression is not specified; it is only guaranteed to be done by the next sequence point. Lesson page: [[inc-dec]].' },
            { t: 'table', head: ['Start with `i = 5`', '`a` gets', '`i` afterwards'], rows: [
              ['`a = i++;`', '5', '6'],
              ['`a = ++i;`', '6', '6'],
              ['`a = i--;`', '5', '4'],
              ['`a = --i;`', '4', '4'],
            ] },
            { t: 'p', text: 'The operand must be something you can store into: `5++` and `(a + b)++` are compile errors ("lvalue required as increment operand"). Using two of them on the same variable in one expression, as in `i++ + i++`, is undefined ([[op-evaluation-order]]).' },
            { t: 'example', id: 'operators/increment-decrement-1', title: 'Old value versus new value', explain: 'Each statement is on its own line, so every result is well defined.',
              code: `#include <stdio.h>

int main(void)
{
    int i = 5;
    int a = i++;
    printf("a = i++ -> a = %d, i = %d\\n", a, i);
    int b = ++i;
    printf("b = ++i -> b = %d, i = %d\\n", b, i);
    int c = i--;
    printf("c = i-- -> c = %d, i = %d\\n", c, i);
    int d = --i;
    printf("d = --i -> d = %d, i = %d\\n", d, i);
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Comparison and logic',
      blurb: 'Operators that produce 0 or 1.',
      items: [
        {
          slug: 'relational',
          name: '< > <= >= == !=',
          summary: 'Compare two values and give the int 1 (true) or 0 (false).',
          facts: [['Level', '6 (< > <= >=), 7 (== !=)'], ['Result', 'int, 0 or 1'], ['Conversions', 'usual arithmetic conversions first'], ['Traps', 'signed vs unsigned; == on floats; a < b < c']],
          body: [
            { t: 'p', text: 'The result is always the `int` 0 or 1 ([[comparison-results]]). The operands are converted to a common type first, which causes the classic trap: `-1 < 1u` is **0**, because `-1` converts to `unsigned` ([[signed-unsigned-compare]]). Lesson page: [[relational-operators]].' },
            { t: 'list', items: [
              '`a < b < c` is legal but means `(a < b) < c`: a 0 or 1 compared with `c`. Write `a < b && b < c`.',
              '`=` is assignment, `==` is comparison: `if (x = 5)` stores 5 and is always true. gcc warns ("suggest parentheses around assignment used as truth value").',
              'Comparing floating results with `==` fails for values like `0.1 + 0.2` ([[float-comparison]]). Any comparison with NaN is false, except `!=`.',
              'Comparing pointers with `<` is only defined inside one array (or one past its end).',
            ] },
            { t: 'example', id: 'operators/relational-1', title: 'Comparisons that surprise', explain: 'The mathematical chain, the signed/unsigned mix and the floating sum all give an answer that differs from school arithmetic. gcc warns about two of these lines with `-Wall -Wextra`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 5, b = 3, c = 1;
    printf("5 > 3         = %d\\n", a > b);
    printf("5 > 3 > 1     = %d  (is (5 > 3) > 1, so 1 > 1)\\n", a > b > c);
    printf("5 > 3 && 3 > 1 = %d\\n", a > b && b > c);
    printf("-1 < 1u       = %d\\n", -1 < 1u);
    printf("0.1 + 0.2 == 0.3 ? %d\\n", 0.1 + 0.2 == 0.3);
    printf("'a' < 'b'     = %d\\n", 'a' < 'b');
    return 0;
}` },
          ],
        },
        {
          slug: 'logical',
          name: '&& || !',
          summary: 'Logical AND, OR and NOT on truth values; && and || stop as soon as the answer is known.',
          facts: [['Level', '2 (!), 11 (&&), 12 (||)'], ['Operands', 'any scalar: 0 is false, anything else true'], ['Result', 'int, 0 or 1'], ['Order', 'left operand first, always; right one maybe never']],
          body: [
            { t: 'p', text: 'Any non-zero value counts as true ([[truthiness]]); the result is normalised to 0 or 1, so `!!x` turns any value into 0 or 1. **Short-circuit evaluation**: `a && b` does not evaluate `b` when `a` is false, and `a || b` does not evaluate `b` when `a` is true. That is guaranteed, and code relies on it: `p != NULL && p->ready`, `n != 0 && total / n > 3`. Lesson page: [[logical-operators]].' },
            { t: 'list', items: [
              '`&&` binds tighter than `||`: `a || b && c` is `a || (b && c)`.',
              '`&` and `|` are **bitwise** and always evaluate both sides: `1 & 2` is 0 while `1 && 2` is 1 ([[bit-operators]]).',
              'A side effect on the right, as in `x > 0 && y++`, happens only sometimes. That is legal but easy to misread.',
            ] },
            { t: 'example', id: 'operators/logical-1', title: 'Short-circuit and normalisation', explain: '`check` prints when it runs. The first two calls show the right side being skipped. The last lines show the difference between `&&` and bitwise `&`.',
              code: `#include <stdio.h>

int check(const char *name, int value)
{
    printf("  evaluated %s\\n", name);
    return value;
}

int main(void)
{
    printf("0 && check:\\n");
    int r1 = 0 && check("right", 1);
    printf("result %d\\n", r1);

    printf("1 || check:\\n");
    int r2 = 1 || check("right", 0);
    printf("result %d\\n", r2);

    int n = 0, total = 50;
    if (n != 0 && total / n > 3) printf("big average\\n");
    else printf("no division happened\\n");

    printf("!!42 = %d, !0 = %d, 1 && 2 = %d, 1 & 2 = %d\\n", !!42, !0, 1 && 2, 1 & 2);
    return 0;
}` },
          ],
        },
        {
          slug: 'conditional',
          name: '?:',
          summary: 'cond ? a : b evaluates cond, then exactly one of a and b.',
          facts: [['Level', '13, right to left'], ['Evaluated', 'the condition, then only the chosen operand'], ['Result type', 'common type of a and b'], ['Nesting', 'a ? b : c ? d : e is a ? b : (c ? d : e)']],
          body: [
            { t: 'p', text: 'The condition is evaluated first, and there is a sequence point after it. Then **only** the selected operand is evaluated, so `n ? total / n : 0` never divides by zero. Unlike `if`, `?:` is an expression: it has a value and can appear inside other expressions, in a `return`, or in an initialiser. Lesson page: [[conditional-operator]].' },
            { t: 'p', text: 'The result has the common type of the two arms, after the usual arithmetic conversions, **whichever arm is chosen**: `1 ? 1 : 2.0` is the `double` 1.0, and `x < 0 ? -1 : 0u` gives an `unsigned`, so the "-1" arrives as 4294967295.' },
            { t: 'example', id: 'operators/conditional-1', title: 'An expression, not a statement', explain: 'The maximum, a plural ending inside `printf`, and a nested chain. The last line shows the result type following both arms.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 7, b = 12;
    int max = a > b ? a : b;
    printf("max = %d\\n", max);

    for (int n = 0; n <= 2; n++)
        printf("%d file%s\\n", n, n == 1 ? "" : "s");

    int t = 25;
    const char *feel = t < 10 ? "cold" : t < 25 ? "mild" : "warm";
    printf("%d degrees is %s\\n", t, feel);

    printf("sizeof(1 ? 1 : 2.0) = %zu (a double)\\n", sizeof(1 ? 1 : 2.0));
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Bitwise',
      blurb: 'Operators that work on the individual bits of integers. Taught in the memory lesson.',
      items: [
        {
          slug: 'bitwise',
          name: '& | ^ ~',
          summary: 'AND, OR, XOR and NOT applied to each bit of an integer.',
          facts: [['Level', '2 (~), 8 (&), 9 (^), 10 (|)'], ['Operands', 'integer types only'], ['Conversions', 'promotion, then usual arithmetic conversions'], ['Lesson', 'Bits, bytes and memory › Bitwise operators']],
          body: [
            { t: 'p', text: 'Each result bit depends only on the bits in the same position. The full explanation, truth tables and the interactive Bitwise lab are in [[bit-operators]]. Two rules matter in expressions: operands are promoted first, so `~` on an `unsigned char` 0 gives the `int` -1, not 255; and `&`, `^`, `|` bind **looser** than `==`, so `x & MASK == 0` is `x & (MASK == 0)`.' },
            { t: 'example', id: 'operators/bitwise-1', title: 'Promotion changes ~', explain: '`b` is an `unsigned char`, but `~b` is computed as an `int`. Storing it back into an `unsigned char` keeps the low 8 bits. gcc suggests parentheses around `x & 4 == 4` with `-Wall`, because that grouping is almost always a bug.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned char b = 0;
    printf("~b as int       = %d\\n", ~b);
    unsigned char back = ~b;
    printf("stored in uchar = %d\\n", back);
    printf("1 | 2 = %d, 5 & 3 = %d, 5 ^ 3 = %d, ~5 = %d\\n", 1 | 2, 5 & 3, 5 ^ 3, ~5);
    int x = 4;
    printf("x & 4 == 4  -> %d   (x & 4) == 4 -> %d\\n", x & 4 == 4, (x & 4) == 4);
    return 0;
}` },
          ],
        },
        {
          slug: 'shift',
          name: '<< >>',
          summary: 'Shift the bits of an integer left or right; the count must be less than the width.',
          facts: [['Level', '5'], ['Result type', 'the promoted left operand'], ['Undefined', 'count < 0 or ≥ width; left-shifting a negative value; overflow of a signed result'], ['Impl.-defined', '>> of a negative value (gcc: arithmetic shift)']],
          body: [
            { t: 'p', text: '`x << n` multiplies by 2ⁿ and `x >> n` divides by 2ⁿ (rounding down) for non-negative values. Only the **left** operand decides the result type, after promotion: `1 << 40` is undefined because `1` is a 32-bit `int`; write `1ULL << 40`. Full explanation: [[bit-operators]].' },
            { t: 'example', id: 'operators/shift-1', title: 'Shift counts and types', explain: 'Small shifts multiply and divide. A 64-bit shift needs a 64-bit left operand. Right-shifting a negative number is implementation-defined; gcc copies the sign bit.',
              code: `#include <stdio.h>

int main(void)
{
    printf("1 << 4   = %d\\n", 1 << 4);
    printf("16 >> 2  = %d\\n", 16 >> 2);
    printf("5 << 1   = %d\\n", 5 << 1);
    printf("1ULL << 40 = %llu\\n", 1ULL << 40);
    printf("-16 >> 2 = %d (implementation-defined; gcc shifts in sign bits)\\n", -16 >> 2);
    unsigned u = 0x80000000u;
    printf("0x80000000u >> 31 = %u\\n", u >> 31);
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Assignment',
      blurb: 'Store a value into an object.',
      items: [
        {
          slug: 'assignment',
          name: '=',
          summary: 'Converts the right side to the left side\'s type, stores it, and yields the stored value.',
          facts: [['Level', '14, right to left'], ['Left side', 'modifiable lvalue'], ['Value', 'the value stored (not an lvalue)'], ['Chaining', 'a = b = 0 is a = (b = 0)']],
          body: [
            { t: 'p', text: 'Assignment is an **expression**: `x = 5` has the value 5, which is why `a = b = c = 10` works (it groups right to left) and why `if (x = 0)` compiles (and is always false). The right operand is converted to the type of the left one, which may lose information: `int i = 3.9;` stores 3 ([[float-to-int]]), `unsigned char c = 300;` stores 44 ([[narrowing]]). Lesson page: [[assignment-operators]].' },
            { t: 'example', id: 'operators/assignment-1', title: 'Assignment has a value', explain: 'Chained assignment, the value of an assignment used in `printf`, and the conversion to the left operand\'s type. gcc warns that storing 300 in an `unsigned char` changes the value, which is the point of the last line.',
              code: `#include <stdio.h>

int main(void)
{
    int a, b, c;
    a = b = c = 10;
    printf("a = %d, b = %d, c = %d\\n", a, b, c);

    int x;
    printf("value of (x = 5) is %d\\n", x = 5);

    int i = 3.9;
    unsigned char u = 300;
    double d = 7 / 2;
    printf("i = %d, u = %d, d = %g\\n", i, u, d);
    return 0;
}` },
          ],
        },
        {
          slug: 'compound-assignment',
          name: '+= -= *= /= %= <<= >>= &= ^= |=',
          summary: 'x op= y is like x = x op y, but x is evaluated only once.',
          facts: [['Level', '14, right to left'], ['Equivalent', 'x = x op (y), evaluating x once'], ['Conversion', 'the result converts back to x\'s type'], ['Note', 'the right side is a whole expression: x *= a + b is x = x * (a + b)']],
          body: [
            { t: 'p', text: '`x += y` computes `x + y` with the usual conversions and stores the result back, converted to the type of `x`. The left operand is evaluated **once**: `a[next()] += 1` calls `next()` once, while `a[next()] = a[next()] + 1` would call it twice. The right side is evaluated as a whole first: `x *= 2 + 3` multiplies by 5. Lesson page: [[assignment-operators]].' },
            { t: 'example', id: 'operators/compound-assignment-1', title: 'Every compound operator', explain: 'Each line changes `x` and prints the new value. The last part shows the left side being evaluated only once.',
              code: `#include <stdio.h>

int calls = 0;
int next(void) { return calls++; }

int main(void)
{
    int x = 10;
    x += 5;  printf("x += 5  -> %d\\n", x);
    x -= 3;  printf("x -= 3  -> %d\\n", x);
    x *= 2 + 3; printf("x *= 2 + 3 -> %d\\n", x);
    x /= 4;  printf("x /= 4  -> %d\\n", x);
    x %= 4;  printf("x %%= 4  -> %d\\n", x);
    x <<= 3; printf("x <<= 3 -> %d\\n", x);
    x >>= 1; printf("x >>= 1 -> %d\\n", x);
    x |= 1;  printf("x |= 1  -> %d\\n", x);
    x &= 6;  printf("x &= 6  -> %d\\n", x);
    x ^= 7;  printf("x ^= 7  -> %d\\n", x);

    int a[3] = {0, 0, 0};
    a[next()] += 1;
    printf("a = {%d, %d, %d}, next() called %d time(s)\\n", a[0], a[1], a[2], calls);
    return 0;
}` },
          ],
        },
      ],
    },
    {
      title: 'Other operators',
      blurb: 'sizeof, casts, the comma, and the operators for addresses, arrays, calls and members.',
      items: [
        {
          slug: 'comma',
          name: ',',
          summary: 'Evaluates the left operand, discards it, then evaluates the right one, which is the result.',
          facts: [['Level', '15 (lowest)'], ['Order', 'left fully first (sequence point)'], ['Result', 'the right operand'], ['Not the operator', 'the commas between function arguments or in declarations']],
          body: [
            { t: 'p', text: 'The comma operator is mostly seen in `for` loops with two counters: `for (i = 0, j = n - 1; i < j; i++, j--)`. Its precedence is the lowest of all, so `x = 1, 2;` assigns 1 (it is `(x = 1), 2`), while `x = (1, 2);` assigns 2. The commas that separate function arguments and declarators are **not** this operator, and they do not order evaluation. Lesson page: [[other-operators]].' },
            { t: 'example', id: 'operators/comma-1', title: 'The comma operator', explain: 'Two counters in one `for`, and the difference the parentheses make. gcc warns that the left operands of the commas in `x = (1, 2)` have no effect, which is the point of the demonstration.',
              code: `#include <stdio.h>

int main(void)
{
    char s[] = "stressed";
    for (int i = 0, j = 7; i < j; i++, j--) {
        char t = s[i]; s[i] = s[j]; s[j] = t;
    }
    printf("%s\\n", s);

    int x;
    x = (printf("first, "), 2);
    printf("x = %d\\n", x);
    return 0;
}` },
          ],
        },
        {
          slug: 'cast',
          name: '(type)',
          summary: 'Converts a value to another type explicitly.',
          facts: [['Level', '2, right to left'], ['Result', 'a value of the named type (not an lvalue)'], ['Rules', 'the same as implicit conversion'], ['Lesson', 'Type conversion › Casting']],
          body: [
            { t: 'p', text: 'A cast performs the same conversion that assignment would, but on purpose and in the middle of an expression. It binds tightly: `(double)a / b` converts `a` and then divides, while `(double)(a / b)` divides integers first. The full explanation is in [[casting]].' },
          ],
        },
        {
          slug: 'address-dereference',
          name: '& *',
          summary: 'Unary & gives an object\'s address; unary * follows a pointer to the object it points to.',
          facts: [['Level', '2, right to left'], ['&x', 'pointer to x; x must be an lvalue (not a register variable or bit-field)'], ['*p', 'the object p points to (an lvalue)'], ['Lesson', 'Pointers']],
          body: [
            { t: 'p', text: '`&x` asks for the address where `x` lives ([[memory-addresses]]); `*p` reads or writes the object at the address stored in `p`. They undo each other: `*&x` is `x`. The same symbols also mean bitwise AND and multiplication when they have two operands; the compiler tells them apart by position. Pointers have their own lesson; this is only the operator summary.' },
            { t: 'example', id: 'operators/address-dereference-1', title: 'Reading and writing through a pointer', explain: '`p` holds the address of `n`. Writing through `*p` changes `n` itself. The address itself is not printed: it differs between runs because Linux randomises where the stack is placed.',
              code: `#include <stdio.h>

int main(void)
{
    int n = 10;
    int *p = &n;
    printf("n = %d, *p = %d\\n", n, *p);
    *p = 25;
    printf("after *p = 25: n = %d\\n", n);
    printf("p == &n ? %d, *&n = %d\\n", p == &n, *&n);
    return 0;
}` },
          ],
        },
        {
          slug: 'subscript-call',
          name: '[] ()',
          summary: 'a[i] selects an array element (it means *(a + i)); f(args) calls a function.',
          facts: [['Level', '1, left to right'], ['a[i]', 'exactly *((a) + (i))'], ['f(x, y)', 'arguments evaluated in unspecified order, then the call'], ['Bounds', 'never checked: out of range is undefined']],
          body: [
            { t: 'p', text: '`a[i]` is defined as `*(a + i)`: the array converts to a pointer to its first element, `i` elements are added, and the result is dereferenced. C does not check bounds, so `a[10]` on a 10-element array is undefined, not an error. The function-call operator evaluates the arguments, in an unspecified order, converts each one to its parameter type, then jumps to the function. Both have lessons of their own (arrays and functions).' },
          ],
        },
        {
          slug: 'member',
          name: '. ->',
          summary: 's.m picks a member of a structure or union; p->m is (*p).m through a pointer.',
          facts: [['Level', '1, left to right'], ['s.m', 's is a struct or union'], ['p->m', 'p points to one; same as (*p).m'], ['Lesson', 'Structures']],
          body: [
            { t: 'p', text: 'The dot selects a member of a structure value; the arrow does the same through a pointer, so `p->x` is shorthand for `(*p).x`. The parentheses matter: `*p.x` means `*(p.x)` because `.` binds tighter than `*`. Structures are taught in their own lesson.' },
            { t: 'example', id: 'operators/member-1', title: 'Dot and arrow', explain: 'The same member read three ways.',
              code: `#include <stdio.h>

struct point { int x, y; };

int main(void)
{
    struct point pt = { 3, 4 };
    struct point *p = &pt;
    printf("pt.x = %d, (*p).x = %d, p->x = %d\\n", pt.x, (*p).x, p->x);
    p->y = 10;
    printf("after p->y = 10: pt.y = %d\\n", pt.y);
    return 0;
}` },
          ],
        },
        {
          slug: 'sizeof-operator',
          name: 'sizeof',
          summary: 'The size in bytes of a type or an expression\'s type, as a size_t, usually computed at compile time.',
          facts: [['Level', '2'], ['Forms', 'sizeof(type), sizeof expr'], ['Result', 'size_t, printed with %zu'], ['Evaluates', 'nothing (except variable-length arrays)']],
          body: [
            { t: 'p', text: '`sizeof` is an operator, not a function: `sizeof x` works without parentheses, and only a type name needs them. The operand is **not evaluated**, so `sizeof(i++)` leaves `i` unchanged. Full explanation: [[sizeof]], and the keyword card [[kw:sizeof]].' },
          ],
        },
      ],
    },
  ],
};
