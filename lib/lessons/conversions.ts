import type { Lesson } from '../lessons';
import { conversionsAssessment } from '../assessments/conversions';

export const lesson: Lesson = {
    id: 'conversions',
    group: 'Data representation',
    title: 'Type conversion and casting',
    icon: 'ArrowLeftRight',
    color: '#e8590c',
    tagline: 'What happens when different types meet in one expression.',
    minutes: 14,
    keyPoints: ["The CPU only computes on operands of one type, so C converts values automatically: in assignments, arguments, arithmetic and returns.", "`char` and `short` are promoted to `int` before any arithmetic.", "Mixed operands follow the usual arithmetic conversions: floating beats integer, wider beats narrower, unsigned beats signed of the same size.", "Widening a signed value copies its sign bit (sign extension); widening an unsigned value adds zeros.", "Narrowing to an integer keeps only the low bits; floating → integer truncates toward zero, and out-of-range is undefined.", "A cast `(type)value` converts the value; it never reinterprets the bytes. Cast before dividing: `(double)sum / count`."],
    blocks: [
      { t: 'p', text: 'Every value in C has a type, and the type decides how its bits are read ([[why-types]]). When an expression mixes types, or a value is stored into a variable of another type, C must **convert** the value: build a new bit pattern, in the new type, that means the same number (or as close as it can get).' },
      { t: 'sub', text: 'Why conversions exist' },
      { t: 'p', text: 'The CPU has separate instructions for each kind of operand. On x86-64, `add eax, ebx` adds two 32-bit integers and `addsd xmm0, xmm1` adds two doubles. There is no instruction that adds an `int` to a `double`. So for `n + 0.5` the compiler first emits an instruction that converts `n` to a double (`cvtsi2sd`), then the double addition. Conversions are how C bridges the types you write and the instructions the CPU has.' },
      { t: 'list', items: [
        '[[implicit-conversion|Implicit conversion]]: where the compiler converts without being asked.',
        '[[integer-promotion|Integer promotion]]: why small integers become `int` before arithmetic.',
        '[[usual-arithmetic-conversions|The usual arithmetic conversions]]: which type wins when two operands differ.',
        '[[widening|Widening]] and [[narrowing|narrowing]]: what happens to the bits when the size changes.',
        '[[casting|Casting]]: converting on purpose, and [[float-to-int|floating ↔ integer]] conversions.',
      ] },

      { t: 'h', slug: 'implicit-conversions', text: 'Implicit conversions', id: 'implicit-conversion' },
      { t: 'p', text: 'An **implicit conversion** is one you did not write: the compiler inserts it because the types around a value demand it. There are four places where this happens.' },
      { t: 'table', head: ['Where', 'Example', 'What is converted'], rows: [
        ['Assignment and initialisation', '`double d = n;`', 'the right side, to the type of the variable on the left'],
        ['Function arguments', '`sqrt(n)`', 'each argument, to the type of the parameter in the prototype ([[declaration-vs-definition]])'],
        ['Arithmetic and comparison', '`n + 0.5`, `i < u`', 'both operands, to one common type ([[usual-arithmetic-conversions]])'],
        ['`return`', '`return x;` in an `int` function', 'the returned value, to the function\'s return type'],
      ] },
      { t: 'p', text: 'Implicit conversions are silent. gcc warns about most lossy ones only with `-Wconversion`, which is not part of `-Wall -Wextra`.' },
      { t: 'example', id: 'conversions-8', title: 'All four places', explain: 'Enter an integer. It is converted to `double` when assigned, when passed to `half` (whose parameter is a `double`) and when added to 0.5. In `chop`, the `double` 7.75 is converted to the `int` return type, dropping the fraction ([[float-to-int]]). `half` and `chop` are small functions defined above `main`.', stdin: '7',
        code: `#include <stdio.h>

double half(double x)              // parameter type: double
{
    return x / 2;
}

int chop(double x)                 // return type: int
{
    return x;                      // return: double -> int
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;

    double d = n;                  // assignment: int -> double
    printf("assignment : %f\\n", d);
    printf("argument   : %f\\n", half(n));       // n -> double
    printf("arithmetic : %f\\n", n + 0.5);       // n -> double
    printf("return     : %d\\n", chop(n + 0.75)); // 7.75 -> 7
    return 0;
}
`, tryThis: ['Enter -7. Which line shows that the int conversion truncates toward zero?', 'Compile in your head with -Wconversion: which line would gcc warn about?'] },

      { t: 'h', slug: 'integer-promotion', text: 'Integer promotion', id: 'integer-promotion' },
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'CPUs compute in registers, and on x86-64 the general registers are 32 or 64 bits wide. Adding two 8-bit values directly would need special 8-bit instructions and would overflow at 255. So C does not do arithmetic on anything smaller than `int`: before an operator is applied, every `char`, `signed char`, `unsigned char`, `short`, `unsigned short` and `_Bool` operand is converted to `int`. This is **integer promotion**.' },
      { t: 'p', text: 'The value never changes: an `int` can hold every value of these types. (Only if `int` could not, e.g. `unsigned short` on a machine where both are 16 bits, the promotion goes to `unsigned int`.) The result of `a + b` is therefore an `int`, and only if you store it back into a small variable is it cut down again ([[narrowing]]).' },
      { t: 'p', text: 'Step through `char a, b; a + b` in the machine below: each `char` is loaded from 1 byte of memory into a 32-bit register (widened), the add happens on 32 bits, and the store writes back only the low byte. Change the values to 100 and 100 and watch where 200 goes wrong.' },
      { t: 'visual', name: 'intMachine', preset: 'promotion' },
      { t: 'example', id: 'conversions-15', title: 'Integer promotion', explain: '`a + b` is calculated as `int`, so 200 does not overflow. Only when it is stored back into a `char` is it squeezed into 8 bits: on gcc / x86-64 Linux `char` is signed, so 200 becomes **-56** ([[narrowing]]). `sizeof(a + b)` is 4: the result is an `int`. Character literals like `\'A\'` are already `int` in C.',
        code: `#include <stdio.h>

int main(void)
{
    char a = 100, b = 100;
    int  sum = a + b;               // promoted to int: 200
    char c   = a + b;               // squeezed back into a char

    printf("a + b as int  = %d\\n", sum);
    printf("a + b as char = %d\\n", c);
    printf("sizeof a      = %zu\\n", sizeof a);
    printf("sizeof(a + b) = %zu (int!)\\n", sizeof(a + b));
    printf("sizeof('A')   = %zu (char literals are int)\\n", sizeof('A'));
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'Promotion can create signed overflow', text: 'Two `unsigned short` values of 65535 are promoted to (signed) `int`, and 65535 × 65535 does not fit in an `int`: that is [[signed-overflow]], undefined behaviour, even though both operands were unsigned. Write `(unsigned)a * b` to multiply in `unsigned int`.' },

      { t: 'h', slug: 'the-usual-arithmetic-conversions', text: 'The usual arithmetic conversions', id: 'usual-arithmetic-conversions' },
      { t: 'p', text: 'A binary operator (`+ - * / % < > == != & | ^`) needs both operands in one type. The rules that pick that type are called the **usual arithmetic conversions**. They are applied in this order, and the first rule that matches decides:' },
      { t: 'list', items: [
        '**1. Floating wins.** If either operand is `long double`, the other becomes `long double`. Otherwise if either is `double`, both become `double`. Otherwise if either is `float`, both become `float`.',
        '**2. Promote.** Both operands are integers. Apply [[integer-promotion]]: `char`, `short` and `_Bool` become `int`.',
        '**3. Same type?** Done.',
        '**4. Same signedness?** Both signed or both unsigned: the one with lower **rank** converts to the higher. Rank order: `int` < `long` < `long long`.',
        '**5. Unsigned has the higher or equal rank?** The signed operand becomes that unsigned type. `int` vs `unsigned int`: -1 becomes 4294967295.',
        '**6. Signed is wider and can hold every value of the unsigned type?** The unsigned operand becomes the signed type. `long` (64-bit) vs `unsigned int`: everything becomes `long`.',
        '**7. Otherwise** both become the unsigned version of the signed type (`long long` vs `unsigned long` both become `unsigned long long`).',
      ] },
      { t: 'p', text: 'Rule 5 is the dangerous one: comparing a negative `int` with an `unsigned int` converts the negative number to a huge positive one. This is explained with examples in [[signed-unsigned-compare]]. Rule 6 depends on the platform: `long` is 64 bits on Linux but 32 bits on Windows ([[size-and-range]]).' },
      { t: 'example', id: 'conversions-21', title: 'Which type wins?', explain: '`1u - 2` is computed in `unsigned int` (rule 5) and wraps to **4294967295**. `1L - 2u` is computed in `long` (rule 6), so it is **-1**. `\'a\' + 1.0f` is a `float` (rule 1, 4 bytes) and `\'a\' + 1` is an `int`.',
        code: `#include <stdio.h>

int main(void)
{
    printf("1u - 2      = %u (unsigned int)\\n", 1u - 2);
    printf("1L - 2u     = %ld (long)\\n", 1L - 2u);
    printf("sizeof('a' + 1.0f) = %zu (float)\\n", sizeof('a' + 1.0f));
    printf("sizeof('a' + 1)    = %zu (int)\\n", sizeof('a' + 1));
    printf("sizeof(1 + 1LL)    = %zu (long long)\\n", sizeof(1 + 1LL));
    printf("7 / 2 = %d, 7 / 2.0 = %.1f\\n", 7 / 2, 7 / 2.0);
    return 0;
}
` },
      { t: 'example', id: 'conversions-22', edge: true, title: '-1 < 1u, but what about -1L < 1u?', explain: 'The result depends on the **sizes**. A 64-bit `long` can hold every `unsigned int`, so `1u` is converted to `long` and -1 < 1 is **true** (rule 6). `int` and `unsigned int` have the same rank, so there -1 becomes 4294967295 and the test is **false** (rule 5). On 64-bit Windows `long` is 32-bit, so the first line would be false too.',
        code: `#include <stdio.h>

int main(void)
{
    long     neg_l = -1;
    int      neg_i = -1;
    unsigned one   = 1;

    // long is wider: one becomes long
    printf("-1L < 1u : %s\\n", neg_l < one ? "true" : "false");
    // same width: -1 becomes unsigned (written as an explicit cast)
    printf("-1  < 1u : %s\\n", (unsigned)neg_i < one ? "true" : "false");
    return 0;
}
` },

      { t: 'h', slug: 'widening-sign-extension-and-zero-extension', text: 'Widening: sign extension and zero extension', id: 'widening' },
      { t: 'p', text: '**Widening** converts to a type with more bits: `char` → `int`, `int` → `long long`, `float` → `double`. The new type can hold every old value, so the value never changes. But the new bytes must be filled with something, and that depends on the **source** type:' },
      { t: 'list', items: [
        '**Zero extension** (source is unsigned): the new high bits are all 0. `unsigned char` 200 = `11001000` becomes `00000000 00000000 00000000 11001000` = 200.',
        '**Sign extension** (source is signed): the new high bits are copies of the old sign bit. `signed char` -56 = `11001000` becomes `11111111 11111111 11111111 11001000` = -56. In [[twos-complement]] that is exactly the same number.',
      ] },
      { t: 'p', text: 'On x86-64 these are two different instructions: `movzx` (move with zero-extend) and `movsx` (move with sign-extend). The compiler picks one from the source type. `float` → `double` is also exact: the exponent is re-biased and the mantissa gets 29 extra zero bits.' },
      { t: 'p', text: 'In the machine below, pick a `signed char` and an `unsigned char` holding the same bits (try -1 and 255, then -56 and 200) and watch which bits fill the upper three bytes of the register.' },
      { t: 'visual', name: 'intMachine', preset: 'signExtend' },
      { t: 'example', id: 'conversions-29', title: 'Same 8 bits, two widenings', explain: 'Enter a value from -128 to 127. -56 is stored as the bit pattern **0xC8** in both 1-byte variables. Widened from `signed char` the upper bytes fill with ones (**0xFFFFFFC8** = -56); widened from `unsigned char` they fill with zeros (**0x000000C8** = 200).', stdin: '-56',
        code: `#include <stdio.h>

int main(void)
{
    signed char sc;
    if (scanf("%hhd", &sc) != 1)
        return 1;
    unsigned char uc = (unsigned char)sc;     // same 8 bits

    int from_signed   = sc;                   // sign extension
    int from_unsigned = uc;                   // zero extension

    printf("8-bit pattern       : 0x%02X\\n", uc);
    printf("signed char   -> int: %4d = 0x%08X\\n", from_signed, (unsigned)from_signed);
    printf("unsigned char -> int: %4d = 0x%08X\\n", from_unsigned, (unsigned)from_unsigned);
    return 0;
}
`, tryThis: ['Enter -1: 0xFF becomes either -1 or 255.', 'Enter 100: the sign bit is 0, so both widenings give the same result.'] },

      { t: 'h', slug: 'narrowing-keeping-the-low-bits', text: 'Narrowing: keeping the low bits', id: 'narrowing' },
      { t: 'p', text: '**Narrowing** converts to a type with fewer bits: `int` → `char`, `long long` → `int`, `double` → `float`. If the value fits in the new type, it is kept exactly. If it does not fit, an integer target simply **keeps the low bits** and throws the high bits away.' },
      { t: 'list', items: [
        '**Unsigned target**: the C standard defines the result as the value **modulo 2ᴺ** (N = bits of the target). Keeping the low 8 bits *is* "modulo 256": 300 = `1 00101100` → `00101100` = 44 = 300 − 256. Negative values work too: -1 → 255.',
        '**Signed target**: if the value does not fit, the result is **implementation-defined**. gcc documents that it also keeps the low bits and reads them as [[twos-complement]]: 200 → `(signed char)` gives -56.',
        '**`double` → `float`**: the value is rounded to the nearest `float` (24 bits of precision, [[float-precision]]); too large becomes infinity.',
      ] },
      { t: 'p', text: 'In the machine below, store an `int` into a `char` and a `short`. Try 300, 65535 and -1, and watch the store write only the low 1 or 2 bytes of the register.' },
      { t: 'visual', name: 'intMachine', preset: 'truncate' },
      { t: 'example', id: 'conversions-35', title: 'Cutting an int down', explain: 'Enter any `int`. 300 is `0x0000012C`. The 1-byte types keep **0x2C** = 44; the 2-byte types keep `0x012C` = 300, which still fits. The signed results are what gcc / x86-64 Linux gives.', stdin: '300',
        code: `#include <stdio.h>

int main(void)
{
    int v;
    if (scanf("%d", &v) != 1)
        return 1;

    printf("int            : %d = 0x%08X\\n", v, (unsigned)v);
    printf("unsigned char  : %d (v mod 256)\\n", (unsigned char)v);
    printf("signed char    : %d\\n", (signed char)v);
    printf("unsigned short : %d (v mod 65536)\\n", (unsigned short)v);
    printf("short          : %d\\n", (short)v);
    return 0;
}
`, tryThis: ['Enter 200: unsigned char keeps 200, signed char shows -56.', 'Enter 65536: all four results are 0.', 'Enter -1: every bit is 1.'] },
      { t: 'example', id: 'conversions-36', title: 'Narrowing loses information', explain: 'Converting to a smaller type cuts off what does not fit: decimals are truncated toward zero, not rounded ([[float-to-int]]), and large integers keep only their low bits.',
        code: `#include <stdio.h>

int main(void)
{
    double pi = 3.99;
    int    whole = (int)pi;              // truncates toward zero
    printf("(int)3.99   = %d\\n", whole);
    printf("(int)-3.99  = %d\\n", (int)-3.99);

    int  big   = 300;
    unsigned char small = (unsigned char)big;   // 300 - 256
    printf("(uchar)300  = %d\\n", small);

    char c = (char)('a' - 32);
    printf("(char)('a'-32) = %c\\n", c);
    return 0;
}
` },

      { t: 'h', slug: 'casting-converting-on-purpose', text: 'Casting: converting on purpose', id: 'casting' },
      { t: 'p', text: 'A **cast** is an explicit conversion: write the type in parentheses before a value, `(double)sum`. It performs exactly the same conversion the compiler would do implicitly. It also tells the reader (and `-Wconversion`) that the conversion is intended.' },
      { t: 'sub', text: 'What a cast does, and what it does not' },
      { t: 'p', text: 'A cast converts the **value**. `(int)3.75f` computes the number 3 and builds the bit pattern of the `int` 3. It does **not** take the 4 bytes of the float and read them as an int: those bytes (`0x40700000`) would mean 1081081856. A cast never changes the variable it is applied to either: `(int)f` produces a new value and `f` stays 3.75.' },
      { t: 'example', id: 'conversions-41', title: 'Converting vs reinterpreting', explain: 'The cast gives **3**, the value converted. Copying the raw bytes with [[fn:memcpy-memmove|memcpy]] gives **1081081856**: the float\'s bit pattern ([[ieee754]]) read as an integer. `f` itself is unchanged.', stdin: '3.75',
        code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    float f;
    if (scanf("%f", &f) != 1)
        return 1;

    int32_t converted = (int32_t)f;          // cast: convert the value
    int32_t raw;
    memcpy(&raw, &f, sizeof raw);            // copy the bytes unchanged

    printf("f          = %g\\n", f);
    printf("(int32_t)f = %d\\n", (int)converted);
    printf("raw bytes  = %d = 0x%08X\\n", (int)raw, (unsigned)raw);
    return 0;
}
`, tryThis: ['Enter 1: the cast gives 1, the bytes give 1065353216.', 'Enter -3.75: the cast gives -3.'] },
      { t: 'sub', text: 'The average bug: where the cast goes' },
      { t: 'p', text: 'A cast binds tighter than `*` and `/`, so `(double)sum / count` converts `sum` first, and then the division is done in `double` ([[usual-arithmetic-conversions]]). `(double)(sum / count)` is too late: the [[integer-division]] has already thrown the fraction away.' },
      { t: 'example', id: 'conversions-44', title: 'The classic average bug', explain: 'Enter a sum and a count. `sum / count` is integer division, so 7 / 2 gives 3 *before* it is stored in the double. Casting the whole result is too late. Casting one operand fixes it: **3.50**.', stdin: '7 2',
        code: `#include <stdio.h>

int main(void)
{
    int sum, count;
    if (scanf("%d %d", &sum, &count) != 2 || count == 0)
        return 1;

    double wrong = sum / count;              // int / int -> 3, then 3.0
    double late  = (double)(sum / count);    // cast after dividing: 3.0
    double right = (double)sum / count;      // double / int -> 3.5

    printf("wrong = %.2f\\n", wrong);
    printf("late  = %.2f\\n", late);
    printf("right = %.2f\\n", right);
    return 0;
}
`, tryThis: ['Enter 7 2 and replace the cast with sum / 2.0.', 'Enter -7 2: integer division truncates toward zero, giving -3.'] },

      { t: 'h', slug: 'floating-integer-conversions', text: 'Floating ↔ integer conversions', id: 'float-to-int' },
      { t: 'sub', text: 'Floating to integer: truncation toward zero' },
      { t: 'p', text: 'Converting a `float` or `double` to an integer type **discards the fraction**: 3.99 → 3 and -3.99 → -3. That is truncation toward zero, not rounding. On x86-64 gcc emits `cvttsd2si` (the extra `t` stands for truncate).' },
      { t: 'p', text: 'If the truncated value does not fit in the target type (e.g. `(int)1e20`, or a NaN), the behaviour is **undefined**. On x86-64 the instruction happens to return `0x80000000` (INT_MIN), but the optimiser may assume it never happens, so check the range first, as below.' },
      { t: 'example', id: 'conversions-49', title: 'A safe double → int conversion', explain: 'Enter a number. Values strictly between -2147483649 and 2147483648 truncate into an `int`; anything else (or `nan`) is rejected before the cast, so there is no undefined behaviour. 3.99 gives **3**; the rounding functions show the alternatives.', stdin: '3.99',
        code: `#include <stdio.h>
#include <math.h>
#include <limits.h>

int main(void)
{
    double x;
    if (scanf("%lf", &x) != 1)
        return 1;

    if (x > (double)INT_MIN - 1 && x < (double)INT_MAX + 1)   // false for nan too
        printf("(int)x    = %d\\n", (int)x);
    else
        printf("(int)x    : out of range, undefined, not done\\n");

    printf("trunc(x)  = %.1f\\n", trunc(x));
    printf("round(x)  = %.1f\\n", round(x));
    printf("floor(x)  = %.1f\\n", floor(x));
    printf("ceil(x)   = %.1f\\n", ceil(x));
    return 0;
}
`, tryThis: ['Enter -3.99: (int) and trunc give -3, floor gives -4.', 'Enter 1e20 or nan.', 'Enter 2147483647.9: it still fits after truncation.'] },
      { t: 'sub', text: 'Integer to floating: rounding big values' },
      { t: 'p', text: 'Every `int` fits in a `double` exactly (53 bits of precision). A `float` has only 24 bits ([[float-precision]]), so an integer above 2²⁴ = 16,777,216 may be **rounded** to the nearest representable float. A 64-bit `long long` above 2⁵³ can lose digits even in a `double`.' },
      { t: 'example', id: 'conversions-52', edge: true, title: 'An int that a float cannot hold', explain: 'Every `int` up to 2²⁴ fits exactly in a `float`, but 123456789 needs 27 bits, so it silently becomes **123456792** (no warning without `-Wconversion`). A `double` has 53 bits and keeps every `int` exactly.',
        code: `#include <stdio.h>

int main(void)
{
    int    id = 123456789;
    float  f  = id;              // implicit int -> float
    double d  = id;              // implicit int -> double

    printf("int    : %d\\n", id);
    printf("float  : %.0f\\n", f);
    printf("double : %.0f\\n", d);
    printf("back to int: %d\\n", (int)f);
    return 0;
}
` },
      { t: 'sub', text: 'Rounding instead of truncating' },
      { t: 'p', text: 'To round, call a rounding function first and convert after: `(int)lround(x)` or `(int)round(x)`. The four functions `floor`, `ceil`, `round` and `trunc` are compared in [[fn:floor-ceil-round-trunc]].' },
      { t: 'example', id: 'conversions-55', title: 'floor, ceil, round, trunc', explain: 'Four ways to turn a decimal into a whole number. Watch the negative values: `floor` goes down (-2.5 → -3), `trunc` goes toward zero (-2.5 → -2), and `round` sends halves away from zero.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double v[] = {2.5, 2.4, -2.5, -2.4};

    printf("%6s %6s %6s %6s %6s\\n", "x", "floor", "ceil", "round", "trunc");
    for (int i = 0; i < 4; i++)
        printf("%6.1f %6.1f %6.1f %6.1f %6.1f\\n",
               v[i], floor(v[i]), ceil(v[i]), round(v[i]), trunc(v[i]));
    return 0;
}
` },
      { t: 'example', id: 'conversions-56', edge: true, title: 'Does printf round 2.5 up?', explain: '`printf` rounds the exact stored value to the nearest digit, and exact ties go to the **even** neighbour: 0.5 and 2.5 print as 0 and 2, but 1.5 and 3.5 print as 2 and 4. `round()` always rounds halves away from zero. 2.675 is not exact in binary (it is really 2.67499999...), so it prints as 2.67.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double v[] = { 0.5, 1.5, 2.5, 3.5 };

    for (int i = 0; i < 4; i++)
        printf("%.1f -> printf %%.0f: %.0f, round(): %.0f\\n", v[i], v[i], round(v[i]));
    printf("2.675 with %%.2f: %.2f\\n", 2.675);
    return 0;
}
` },

      { t: 'h', slug: 'conversion-lab', text: 'Conversion lab' },
      { t: 'p', text: 'Experiment freely: choose a source type, a value and a destination type. The lab shows the source bits, the rule C applies (sign-extend, zero-extend, keep the low bits, round, or truncate a fraction), the destination bits and the resulting value. A label says whether the result is defined by C, implementation-defined (the gcc result is shown) or undefined behaviour (no result is shown). Try `int` -1 → `unsigned char`, `signed char` -128 → `unsigned int`, `double` 3.99 → `int` and `int` 16777217 → `float`.' },
      { t: 'visual', name: 'conversionLab' },
      { t: 'table', head: ['Conversion', 'Safe?', 'What happens', 'Details'], rows: [
        ['`int` → `double`', 'Yes', 'Exact value kept', '[[float-to-int]]'],
        ['`int` → `float`', 'Exact up to ±2²⁴', 'Every integer of magnitude up to 2²⁴ = 16,777,216 is exact. Beyond that only some are: 16,777,217 rounds to 16,777,216, while 16,777,218 is exact (32-bit IEEE `float`)', '[[float-precision]]'],
        ['`signed char` → `int`', 'Yes', 'Sign extension', '[[widening]]'],
        ['`int` → `unsigned char`', 'Lossy', 'Value modulo 256 (the lowest 8 bits), defined by C', '[[narrowing]]'],
        ['`int` → `signed char`', 'Lossy', 'Out-of-range result is implementation-defined; gcc keeps the lowest 8 bits', '[[narrowing]]'],
        ['`double` → `int`', 'Lossy', 'Fraction dropped; out of range is undefined', '[[float-to-int]]'],
        ['`double` → `float`', 'Lossy', 'Rounded to ~7 digits', '[[narrowing]]'],
        ['signed → unsigned', 'Careful', 'Negatives become value + 2ᴺ, a huge number (defined by C)', '[[signed-unsigned-compare]]'],
      ] },
      { t: 'note', tone: 'info', title: 'Let the compiler warn you', text: 'Compile with `-Wconversion` and gcc warns about every implicit conversion that may change a value. Add a cast where the conversion is intended, and the warning goes away.' },

      ...conversionsAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{ icon: 'GraduationCap', title: 'Grades and statistics', text: 'Averages and percentages need a cast to `double`, or the decimals silently disappear.' }, { icon: 'Monitor', title: 'Graphics', text: 'Positions are calculated as `float` but pixels are whole numbers, so code converts with `(int)` or `lround`.' }, { icon: 'Music', title: 'Audio', text: 'Sound is processed as `double` between -1 and 1, then converted to 16-bit integers (`int16_t`) to be played or saved.' }] },
      { t: 'example', id: 'conversions-64', title: 'Report card', explain: 'Integer marks, a `double` average, a rounded `int`, and a percentage. Total 320 over 4 marks gives an average of 80.00.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    int marks[] = { 78, 91, 66, 85 };
    int n = 4, max_mark = 100, total = 0;

    for (int i = 0; i < n; i++)
        total += marks[i];

    double average = (double)total / n;              // cast before dividing
    double percent = 100.0 * total / (n * max_mark); // 100.0 makes it double
    int    rounded = (int)lround(average);

    printf("total   = %d\\n", total);
    printf("average = %.2f (rounded: %d)\\n", average, rounded);
    printf("percent = %.1f%%\\n", percent);
    return 0;
}
`, tryThis: ['Remove the (double) cast. What happens to the average?'] },
    ],
  };
