import type { Lesson } from '../lessons';
import { floatAssessment } from '../assessments/float';

export const lesson: Lesson = {
    id: 'float',
    group: 'Real numbers, bool & void',
    title: 'float, double, long double',
    icon: 'Pi',
    color: '#0c8599',
    tagline: 'Numbers with a decimal point, and why 0.1 + 0.2 is not exactly 0.3.',
    minutes: 14,
    keyPoints: ["A floating-point value is stored as sign, exponent and mantissa: scientific notation in base 2 (IEEE 754).", "`float` keeps about 7 significant digits, `double` about 15–16, `long double` about 18–19 on x86-64.", "The gap between neighbouring values grows with the size of the number.", "Most decimals (like 0.1) cannot be stored exactly, so compare with a relative tolerance, never `==`.", "Overflow gives `inf`, invalid operations give `nan`, and `nan` is not equal to anything, not even itself.", "Default to `double`; `3.14` is already a double literal. `scanf` needs `%lf` for double."],
    blocks: [
      { t: 'p', text: 'Floating-point types store real numbers like `3.14`, `-0.001` or `6.02e23`. C has three of them. They differ in how many bytes they use, and so in how many digits they keep.' },
      { t: 'table', head: ['Type', 'Bytes', 'Precise digits', 'printf', 'scanf', 'Literal'], rows: [
        ['[[type:float|float]]', '4', 'about 7', '`%f`', '`%f`', '`3.14f`'],
        ['[[type:double|double]]', '8', 'about 15–16', '`%f`', '`%lf`', '`3.14`'],
        ['[[type:long-double|long double]]', '16 (x86-64)', 'about 18–19', '`%Lf`', '`%Lf`', '`3.14L`'],
      ] },
      { t: 'p', text: 'The first four pages explain how these numbers work inside: how the bits are laid out, how precise they are, how to compare them, and the special values infinity and NaN. Then come one page per type and the practical pages.' },
      { t: 'note', tone: 'tip', title: 'Default to double', text: 'A literal like `3.14` is already a `double`. Use `double` unless you have a reason (huge arrays, graphics hardware) to save memory with `float`.' },

      { t: 'h', slug: 'how-a-floating-point-number-is-stored-ieee-754', text: 'How a floating-point number is stored (IEEE 754)', id: 'ieee754' },
      { t: 'sub', text: 'Why integers are not enough' },
      { t: 'p', text: 'An `int` stores whole numbers only: 7 / 2 gives 3 ([[integer-division]]). You could store money as whole cents, but that fixes the point in one place. A 32-bit integer of hundredths reaches only about 21 million, and cannot hold 0.000001 at all.' },
      { t: 'p', text: 'Science needs both tiny and huge numbers: an electron weighs 9.1 × 10⁻³¹ kg, the Sun 2 × 10³⁰ kg. Floating point solves this by letting the point **float**: it stores the significant digits and, separately, where the point goes. In 4 bytes a `float` covers about 10⁻³⁸ to 10³⁸. The price is that only about 7 digits are kept.' },
      { t: 'sub', text: 'Scientific notation in base 2' },
      { t: 'p', text: 'In decimal, 6500 = 6.5 × 10³. In [[binary]] the same idea uses powers of two. 6.5 is `110.1` in binary (4 + 2 + ½). Move the point two places left and it becomes `1.101 × 2²`. This is called **normalising**: there is always exactly one `1` before the point.' },
      { t: 'p', text: 'Every normalised binary number starts with `1.`, so the hardware does not store that 1. It is the **hidden bit**. Only the digits after the point (the **mantissa**, also called significand or fraction) and the power of two (the **exponent**) are stored, plus a **sign** bit.' },
      { t: 'sub', text: 'The three fields and the bias' },
      { t: 'table', head: ['Type', 'Sign', 'Exponent', 'Mantissa', 'Bias', 'Precision (with hidden bit)'], rows: [
        ['`float` (32 bits)', '1 bit', '8 bits', '23 bits', '127', '24 bits'],
        ['`double` (64 bits)', '1 bit', '11 bits', '52 bits', '1023', '53 bits'],
      ] },
      { t: 'p', text: 'The exponent can be negative (0.25 = 1.0 × 2⁻²), but the field is stored as an unsigned number. So a fixed **bias** is added: a `float` stores exponent + 127. For 6.5 the exponent 2 is stored as 129 = `10000001`. The full pattern is `0 10000001 10100000000000000000000` = `0x40D00000`. Stored exponents 1 to 254 give real exponents −126 to +127; these are the **normal numbers**. The values 0 and 255 are reserved for zero, very tiny numbers and [[inf-nan]].' },
      { t: 'example', id: 'float-14', title: 'Take a float apart', explain: 'The program reads a `float`, copies its 4 bytes into a 32-bit unsigned integer with [[fn:memcpy-memmove|memcpy]] (no conversion, just the raw bits), and cuts out the three fields with shifts (`>>`) and masks (`&`). For 0.1 the stored exponent is 123, so the real exponent is 123 − 127 = **−4**. The mantissa field makes **1.600000024**, and 1.600000024 × 2⁻⁴ is 0.100000001, not 0.1.', stdin: '0.1',
        code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    float f;
    if (scanf("%f", &f) != 1)
        return 1;

    uint32_t bits;
    memcpy(&bits, &f, sizeof bits);              // the same 4 bytes, read as an integer

    unsigned sign     = bits >> 31;              // top bit
    unsigned exponent = (bits >> 23) & 0xFF;     // next 8 bits
    unsigned mantissa = bits & 0x7FFFFF;         // low 23 bits

    printf("bits     = 0x%08X\\n", (unsigned)bits);
    printf("sign     = %u\\n", sign);
    printf("exponent = %u - 127 = %d\\n", exponent, (int)exponent - 127);
    printf("mantissa = 0x%06X -> 1 + %u / 2^23 = %.9f\\n",
           mantissa, mantissa, 1 + mantissa / 8388608.0);
    printf("stored   = %.12f\\n", f);
    return 0;
}
`, tryThis: ['Enter 6.5 and check the fields against the walk-through above.', 'Enter -6.5. Only the sign bit changes.', 'Enter 1, 2 and 4. Only the exponent changes and the mantissa stays 0.'] },
      { t: 'sub', text: 'Why 0.1 is inexact' },
      { t: 'p', text: 'In decimal, 1/3 = 0.3333… never ends. In binary, 1/10 never ends: 0.1 = `0.000110011001100110011…` with `1100` repeating forever. Only 23 mantissa bits fit, so the pattern is cut and **rounded to the nearest** representable value. A `float` really holds 0.100000001490116…, a `double` 0.1000000000000000055511…. Numbers that are sums of powers of two (0.5, 0.25, 0.375, 6.5) are stored exactly.' },
      { t: 'p', text: 'Step through the encoding yourself. Enter 0.1, then 6.5, then 0.2, and watch each stage: decimal → binary fraction → normalise → fields → rounding → the value actually stored and its error. Switch between float and double to see the error shrink.' },
      { t: 'visual', name: 'floatEncode' },
      { t: 'note', tone: 'info', title: 'What C guarantees', text: 'The C standard only requires a floating-point model with a sign, exponent and mantissa. Practically every current machine, including x86-64 and ARM, uses IEEE 754: `float` is binary32 and `double` is binary64. If `__STDC_IEC_559__` is defined, the compiler promises IEEE 754 behaviour.' },

      { t: 'h', slug: 'precision-how-many-digits-survive', text: 'Precision: how many digits survive', id: 'float-precision' },
      { t: 'p', text: 'A `float` has 24 bits of precision (23 stored + the hidden bit). Between 1 and 2 there are 2²³ = 8,388,608 floats, evenly spaced, so the gap is 2⁻²³ ≈ 0.00000012 (`FLT_EPSILON`). Between 2 and 4 there are again 8,388,608 floats, spread over twice the distance, so the gap **doubles**. Each time the exponent goes up by one, the spacing doubles.' },
      { t: 'table', head: ['Range', 'Gap between neighbouring floats', 'Gap between neighbouring doubles'], rows: [
        ['1 to 2', '0.00000012', '0.00000000000000022'],
        ['1024 to 2048', '0.000122', '0.00000000000023'],
        ['16,777,216 (2²⁴) to 2²⁵', '2', '0.0000000037'],
        ['10¹⁶', '1,073,741,824', '2'],
      ] },
      { t: 'p', text: 'So precision is **relative**, not absolute: a `float` always keeps about 24 binary digits, which is 24 × log₁₀2 ≈ **7.2 decimal digits**. A `double` keeps 53 bits ≈ **15.9 digits**. `<float.h>` gives the guaranteed counts: `FLT_DIG` = 6 and `DBL_DIG` = 15 decimal digits always survive a round trip.' },
      { t: 'example', id: 'float-24', title: 'Measure the gap', explain: 'For each input, `nextafter` gives the next representable value above it (see [[fn:math-misc]]); the difference is the gap. Both gaps grow with the number, and the `float` gap is 2²⁹ times larger than the `double` one. At 16777216 the float gap is already **2**.', stdin: '1 1000 1000000 16777216 1e10 1e16',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;

    printf("%10s %14s %14s\\n", "x", "float gap", "double gap");
    while (scanf("%lf", &x) == 1) {              // one line per number read
        float f = (float)x;
        printf("%10g %14g %14g\\n", x,
               nextafterf(f, INFINITY) - f, nextafter(x, INFINITY) - x);
    }
    return 0;
}
`, tryThis: ['Add 0.001 and 1e-30 to the input. The gap shrinks with the number.', 'Add 3e38 and 1e300. What does the float gap say for 1e300 (too big for a float)?'] },
      { t: 'p', text: 'Type any decimal number into the visualiser below to see the nearest `float` and `double` and the error. Try 16777217 (the float rounds to an even number) and 0.1 (the float error is about 1.5 × 10⁻⁹).' },
      { t: 'visual', name: 'float' },
      { t: 'example', id: 'float-27', edge: true, title: 'Adding 1 to 16777216', explain: 'Above 2²⁴ = 16,777,216 the gap between floats is 2, so only even numbers exist. 16777217 rounds to **16777216**, and adding 1 changes nothing: a `float` loop counter stops counting there.',
        code: `#include <stdio.h>

int main(void)
{
    int   n = 16777217;          // 2^24 + 1
    float f = n;

    printf("int   : %d\\n", n);
    printf("float : %.1f\\n", f);
    printf("f + 1 == f ? %s\\n", f + 1.0f == f ? "yes" : "no");
    return 0;
}
` },
      { t: 'example', id: 'float-28', edge: true, title: '1e16 + 1', explain: 'At 10¹⁶ the gap between neighbouring doubles is 2. The exact sum 10¹⁶ + 1 lies halfway between two doubles and rounds back to 10¹⁶, so the 1 is **absorbed** and `big + 1 == big`. Adding 2 lands exactly on the next double. This is why adding many tiny values to one huge total can lose them all; adding the small values together first keeps them.',
        code: `#include <stdio.h>

int main(void)
{
    double big = 1e16;

    printf("big     = %.1f\\n", big);
    printf("big + 1 = %.1f\\n", big + 1);
    printf("big + 1 == big ? %s\\n", big + 1 == big ? "yes" : "no");
    printf("big + 2 = %.1f\\n", big + 2);
    return 0;
}
` },

      { t: 'h', slug: 'comparing-floating-point-values', text: 'Comparing floating-point values', id: 'float-comparison' },
      { t: 'sub', text: 'Why == fails' },
      { t: 'p', text: '`==` compares the stored bits exactly. 0.1, 0.2 and 0.3 are each rounded when stored ([[ieee754]]), and the addition rounds once more. The rounding errors do not cancel out: `0.1 + 0.2` is 0.30000000000000004, and `0.3` is 0.29999999999999999. They are neighbouring doubles, so `==` says **different**.' },
      { t: 'sub', text: 'Compare with a relative tolerance' },
      { t: 'p', text: 'Ask "are they close enough?" instead. Because the gap between floats grows with the size of the number ([[float-precision]]), "close" must grow too: allow a difference of, say, 10⁻⁹ **times the larger value**. That is a **relative** tolerance: `fabs(a - b) <= 1e-9 * fmax(fabs(a), fabs(b))`. A fixed (absolute) tolerance like `1e-9` only suits numbers near 1.' },
      { t: 'example', id: 'float-34', title: 'Comparing with a tolerance', explain: 'Enter three numbers; the program compares `a + b` with `c`. For 0.1 + 0.2 vs 0.3, `==` says **different** but the relative test says **equal**. [[fn:fabs]] is the absolute value for doubles.', stdin: '0.1 0.2 0.3',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b, c;
    if (scanf("%lf %lf %lf", &a, &b, &c) != 3)
        return 1;

    double sum = a + b;
    int same = fabs(sum - c) <= 1e-9 * fmax(fabs(sum), fabs(c));

    printf("a + b = %.17g\\n", sum);
    printf("c     = %.17g\\n", c);
    printf("==       : %s\\n", sum == c ? "equal" : "different");
    printf("relative : %s\\n", same ? "equal" : "different");
    return 0;
}
`, tryThis: ['Try 0.5 0.25 0.75: all exact, so == works.', 'Try 1e20 1 1e20: the 1 is absorbed and both say equal.'] },
      { t: 'example', id: 'float-35', edge: true, title: 'When a fixed epsilon lies', explain: '`fabs(a - b) < 1e-9` only works for numbers near 1. For tiny values it calls 1e-12 and 5e-12 **equal** (five times apart!), and for huge ones it calls two neighbouring doubles **different**. The relative test gets both right.',
        code: `#include <stdio.h>
#include <math.h>

int close_abs(double a, double b) { return fabs(a - b) < 1e-9; }
int close_rel(double a, double b) { return fabs(a - b) <= 1e-9 * fmax(fabs(a), fabs(b)); }

int main(void)
{
    double tiny1 = 1e-12, tiny2 = 5e-12;
    double huge1 = 1e20,  huge2 = nextafter(1e20, 2e20);   // the next double

    printf("tiny: abs %d, rel %d\\n", close_abs(tiny1, tiny2), close_rel(tiny1, tiny2));
    printf("huge: abs %d, rel %d\\n", close_abs(huge1, huge2), close_rel(huge1, huge2));
    return 0;
}
` },
      { t: 'example', id: 'float-36', edge: true, title: 'Ten times 0.1f', explain: 'Multiplying once rounds once, and the result happens to land exactly on **1.0**. Adding 0.1f ten times rounds ten times, and the errors pile up to **1.0000001**. Same maths, different answers, so `==` cannot be trusted after a calculation.',
        code: `#include <stdio.h>

int main(void)
{
    float product = 0.1f * 10;
    float sum = 0.0f;
    for (int i = 0; i < 10; i++)
        sum += 0.1f;

    printf("0.1f * 10      = %.7f -> %s\\n", product, product == 1.0f ? "equal" : "not equal");
    printf("0.1f added 10x = %.7f -> %s\\n", sum, sum == 1.0f ? "equal" : "not equal");
    return 0;
}
` },
      { t: 'sub', text: 'When exact comparison is fine' },
      { t: 'list', items: [
        'Whole numbers up to 2²⁴ in a `float` and 2⁵³ in a `double` are exact, and so are sums and products that stay within that range.',
        'Sums of powers of two (0.5, 0.25, 0.125) are exact, so `x == 0.5` after `x = 1.0 / 2` is true.',
        'Comparing a variable with a value that was copied into it unchanged, e.g. a sentinel `-1.0` meaning "not set".',
        'Ordering tests (`<`, `>`) are fine; only expect surprises when the two values are very close.',
      ] },

      { t: 'h', slug: 'infinity-and-nan', text: 'Infinity and NaN', id: 'inf-nan' },
      { t: 'p', text: 'An integer has no bit pattern for "too big" or "undefined", so integer [[division-by-zero]] crashes. Floating point reserves the largest exponent (all ones: 255 for `float`, 2047 for `double`) for special values, so every operation has an answer and the program keeps running.' },
      { t: 'table', head: ['Exponent field', 'Mantissa field', 'Meaning', 'float bits'], rows: [
        ['all ones', 'zero', '+infinity or −infinity (by the sign bit)', '`0x7F800000` / `0xFF800000`'],
        ['all ones', 'not zero', 'NaN, "not a number"', 'e.g. `0x7FC00000`'],
        ['all zeros', 'zero', '+0.0 or −0.0', '`0x00000000` / `0x80000000`'],
        ['all zeros', 'not zero', 'subnormal: tiny numbers without the hidden 1', '`0x00000001` ≈ 1.4 × 10⁻⁴⁵'],
      ] },
      { t: 'sub', text: 'What produces them' },
      { t: 'list', items: [
        '**Infinity**: a result too large for the type (`1e308 * 10`, `FLT_MAX * 2`), or a non-zero number divided by zero (`1.0 / 0.0`, sign included).',
        '**NaN**: a question with no answer: `0.0 / 0.0`, `inf - inf`, `0 * inf`, `sqrt(-1.0)`, `log(-1.0)`.',
        'Once a NaN appears it spreads: any arithmetic with a NaN gives NaN.',
      ] },
      { t: 'sub', text: 'NaN is not equal to anything' },
      { t: 'p', text: 'IEEE 754 says every comparison with a NaN is false, except `!=`, which is true. So `x == x` is false when `x` is NaN. To test for it use [[fn:isnan|isnan(x)]] (and `isinf(x)`, `isfinite(x)`) from `<math.h>`. glibc\'s `printf` prints these values as `inf`, `-inf`, `nan` or `-nan`.' },
      { t: 'example', id: 'float-46', title: 'Special values', explain: 'Dividing by zero in floating point does not crash. On gcc / x86-64 Linux, the default NaN that the CPU creates for `0.0 / 0.0` and `sqrt(-1)` has its sign bit set, so glibc prints **-nan**. `nan == nan` is **false**, while `isnan` finds it. The integer `0x7f800000` (`%x` prints hex) is the bit pattern of `+inf`.',
        code: `#include <stdio.h>
#include <math.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    double zero = 0.0;
    double pinf = 1.0 / zero;
    double nan_ = zero / zero;

    printf("1.0 / 0.0   = %f\\n", pinf);
    printf("-1.0 / 0.0  = %f\\n", -1.0 / zero);
    printf("1e308 * 10  = %f\\n", 1e308 * 10);
    printf("0.0 / 0.0   = %f\\n", nan_);
    printf("inf - inf   = %f\\n", pinf - pinf);
    printf("sqrt(-1)    = %f\\n", sqrt(-1.0));
    printf("nan + 1     = %f\\n", nan_ + 1);

    printf("nan == nan  : %s\\n", nan_ == nan_ ? "true" : "false");
    printf("isnan(nan)  : %s\\n", isnan(nan_) ? "true" : "false");

    float finf = (float)pinf;
    uint32_t bits;
    memcpy(&bits, &finf, sizeof bits);
    printf("float +inf bits = 0x%08x\\n", (unsigned)bits);
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'NaN breaks sorting and searching', text: 'Because every `<` with a NaN is false, a NaN in your data can make "find the maximum" or a sort give wrong answers. Check input with `isnan` first.' },

      { t: 'h', slug: 'float', text: 'float' },
      { t: 'typecard', name: 'float', kind: 'float', bytes: 4, range: '±1.2 × 10⁻³⁸ to ±3.4 × 10³⁸, ~7 digits', printf: '%f, %e, %g', scanf: '%f', literal: '3.14f', header: '<float.h>: FLT_MAX, FLT_EPSILON' },
      { t: 'p', text: 'On gcc / x86-64, as on almost every modern platform, `float` is IEEE 754 single precision: 4 bytes and about 7 significant digits ([[float-precision]]).' },
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Half the size of a `double` means half the memory and half the memory traffic. A million 3-D points take 12 MB as `float` and 24 MB as `double`. The CPU\'s vector (SIMD) registers also fit twice as many: a 256-bit AVX register holds 8 floats but only 4 doubles, so one instruction does twice the work. GPUs are built around 32-bit (and smaller) floats. When 7 digits are enough, `float` can be faster for large arrays; for a single value on x86-64, `float` and `double` arithmetic cost about the same.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: 'Games and 3-D graphics, GPU and machine-learning maths, audio effects, sensor data on small chips.' },
      { t: 'example', id: 'float-54', title: 'Moving a game object', explain: 'Each frame adds `speed × dt`. After 10 seconds (600 frames) the object should be at exactly 25.0, but 1/60 is not exact in binary and 600 roundings add up to **24.999910**.',
        code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    float x = 0.0f, speed = 2.5f, dt = 1.0f / 60.0f;   // 60 frames per second

    for (int frame = 1; frame <= 600; frame++)       // 10 seconds
        x += speed * dt;

    printf("after 10 seconds: x = %.6f (expected 25.0)\\n", x);
    printf("FLT_DIG = %d, FLT_MAX = %e\\n", FLT_DIG, FLT_MAX);
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'float f = 3.14 is really a double', text: '`3.14` is a `double` literal; storing it in a `float` rounds it again to 24 bits. Write `3.14f` to make your intent clear.' },

      { t: 'h', slug: 'double', text: 'double' },
      { t: 'typecard', name: 'double', kind: 'float', bytes: 8, range: '±2.2 × 10⁻³⁰⁸ to ±1.8 × 10³⁰⁸, ~15 digits', printf: '%f, %e, %g', scanf: '%lf', literal: '3.14', header: '<float.h>: DBL_MAX, DBL_EPSILON' },
      { t: 'p', text: 'On the same platforms `double` is IEEE 754 double precision: 8 bytes, 53 bits of precision, about 15–16 digits.' },
      { t: 'sub', text: 'Why it is the default' },
      { t: 'p', text: 'Every unsuffixed literal like `3.14` is a `double`, and every `<math.h>` function (`sqrt`, `sin`, `pow`) takes and returns `double`. On x86-64 a single `double` addition or multiplication (SSE2 instructions such as `addsd`) is as fast as a `float` one. You only pay for `double` in memory and in vectorised loops, and in return rounding errors are about 500 million times smaller.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: 'Science and engineering, GPS and maps, statistics, finance calculations (before rounding to cents).' },
      { t: 'example', id: 'float-62', title: 'Distance between two cities', explain: 'The haversine formula on GPS coordinates. `double` keeps the result accurate to metres.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double R = 6371.0, RAD = 3.14159265358979 / 180;   // Earth radius in km
    double lat1 = 12.9716, lon1 = 77.5946;                    // Bengaluru
    double lat2 = 13.0827, lon2 = 80.2707;                    // Chennai

    double dlat = (lat2 - lat1) * RAD, dlon = (lon2 - lon1) * RAD;
    double a = sin(dlat / 2) * sin(dlat / 2) +
               cos(lat1 * RAD) * cos(lat2 * RAD) * sin(dlon / 2) * sin(dlon / 2);
    double km = 2 * R * asin(sqrt(a));

    printf("Bengaluru -> Chennai: %.1f km\\n", km);
    return 0;
}
`, tryThis: ['Use the coordinates of two cities you know.'] },

      { t: 'h', slug: 'long-double', text: 'long double' },
      { t: 'typecard', name: 'long double', kind: 'float', bytes: 16, range: '±3.4 × 10⁻⁴⁹³² to ±1.1 × 10⁴⁹³², ~18 digits', printf: '%Lf, %Le', scanf: '%Lf', literal: '3.14L', header: '<float.h>: LDBL_MAX, LDBL_DIG', note: 'On x86-64 Linux it is 80-bit extended precision stored in 16 bytes; on Windows (MSVC) it is the same as double.' },
      { t: 'p', text: 'C only promises that `long double` is **at least** as precise as `double`. What you get depends on the platform. Remember the `L`: `%Lf` and `3.14L`.' },
      { t: 'sub', text: 'Why it exists: the x87 80-bit format' },
      { t: 'p', text: 'Before SSE, x86 CPUs did floating point on the **x87** unit, whose registers are 80 bits wide: 1 sign bit, 15 exponent bits and a 64-bit mantissa (here the leading 1 is stored, not hidden). Computing in extra precision made long chains of calculations more accurate. On x86-64 Linux, gcc maps `long double` to this format. It uses 10 bytes, padded to **16 bytes** so that values stay aligned in memory; `sizeof(long double)` is 16.' },
      { t: 'table', head: ['Platform', '`long double` is', 'Mantissa bits'], rows: [
        ['x86-64 Linux (gcc)', 'x87 80-bit extended, in 16 bytes', '64'],
        ['Windows (MSVC)', 'same as `double`', '53'],
        ['64-bit ARM Linux', 'IEEE 128-bit quad, done in software', '113'],
      ] },
      { t: 'p', text: 'The cost: on x86-64 ordinary `double` maths runs on the SSE unit, but `long double` still runs on the old x87 unit, cannot be vectorised, and is noticeably slower.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: 'High-precision accumulations, scientific code where rounding errors build up over many steps.' },
      { t: 'example', id: 'float-71', title: 'One third in three precisions', explain: 'Each type stores 1/3 with a different number of correct digits: 7 for `float`, 16 for `double` and 19 for `long double` on x86-64 Linux.',
        code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    float       f  = 1.0f / 3;
    double      d  = 1.0  / 3;
    long double ld = 1.0L / 3;

    printf("float      : %.20f\\n",  f);
    printf("double     : %.20f\\n",  d);
    printf("long double: %.20Lf\\n", ld);
    printf("digits: FLT %d, DBL %d, LDBL %d\\n", FLT_DIG, DBL_DIG, LDBL_DIG);
    return 0;
}
` },
      { t: 'example', id: 'float-72', edge: true, title: 'long double x = 0.1', explain: '`0.1` without a suffix is a `double`, rounded to 53 bits *before* it is stored in the `long double`, so the extra precision is wasted. Only `0.1L` is rounded to the full 64-bit long double precision. (On x86-64 Linux; with MSVC both are the same.)',
        code: `#include <stdio.h>

int main(void)
{
    long double from_double = 0.1;       // double literal, then widened
    long double real_long   = 0.1L;      // long double literal

    printf("0.1  -> %.25Lf\\n", from_double);
    printf("0.1L -> %.25Lf\\n", real_long);
    printf("equal? %s\\n", from_double == real_long ? "yes" : "no");
    return 0;
}
` },
      { t: 'example', id: 'float-73', edge: true, title: '16 bytes, but how many bits of precision?', explain: 'On x86-64 Linux a `long double` is the 80-bit x87 format padded to 16 bytes: 64 bits of mantissa versus 53 for `double`. So 1 + 2⁻⁶⁰ is still distinguishable from 1 in a `long double`, but not in a `double`.',
        code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    double      d  = 1.0  + 0x1p-60;     // 0x1p-60 is 2 to the power -60
    long double ld = 1.0L + 0x1p-60L;

    printf("sizeof: double %zu, long double %zu\\n", sizeof(double), sizeof(long double));
    printf("mantissa bits: double %d, long double %d\\n", DBL_MANT_DIG, LDBL_MANT_DIG);
    printf("double      1 + 2^-60 == 1 ? %s\\n", d == 1.0 ? "yes" : "no");
    printf("long double 1 + 2^-60 == 1 ? %s\\n", ld == 1.0L ? "yes" : "no");
    return 0;
}
` },

      { t: 'h', slug: 'formatting-output', text: 'Formatting output' },
      { t: 'p', text: 'How [[fn:printf]] turns the stored bits into digits is explained on its own page. The specifiers you need most for decimals:' },
      { t: 'table', head: ['Specifier', 'Output for 1234.5678', 'Details'], rows: [
        ['`%f`', '1234.567800 (6 decimals by default)', '[[fmt:f]]'],
        ['`%.2f`', '1234.57 (rounded)', '[[fmt:precision]]'],
        ['`%10.1f`', '`    1234.6` (width 10)', '[[fmt:width]]'],
        ['`%e`', '1.234568e+03 (scientific)', '[[fmt:e]]'],
        ['`%g`', '1234.57 (shortest form, 6 significant digits)', '[[fmt:g]]'],
        ['`%Lf`', 'for a `long double`', '[[fmt:lf-long-double]]'],
      ] },
      { t: 'note', tone: 'tip', title: 'Seeing the real stored value', text: 'Print with many digits (`%.17g` for a double, `%.9g` for a float) to see exactly what was stored. Those digit counts are enough to tell any two values apart.' },

      { t: 'h', slug: 'reading-decimals-with-scanf', text: 'Reading decimals with scanf' },
      { t: 'p', text: '[[fn:scanf]] stores into the variable whose address you pass, so it must know that variable\'s size: `%f` writes a 4-byte `float`, `%lf` writes an 8-byte `double`. `printf` uses `%f` for both because a `float` argument is converted to `double` when it is passed (see [[fmt:f]]).' },
      { t: 'example', id: 'float-80', title: 'Area of a circle', explain: 'Enter a radius in stdin. Note `%lf` in `scanf` for a `double`, but plain `%f` in `printf`.', stdin: '2.5',
        code: `#include <stdio.h>

int main(void)
{
    const double PI = 3.14159265358979;
    double r;

    scanf("%lf", &r);
    double area = PI * r * r;

    printf("radius = %.2f\\n", r);
    printf("area   = %.4f\\n", area);
    printf("area   = %e (scientific)\\n", area);
    return 0;
}
`, tryThis: ['Enter 1e3 or 2.5e-2. scanf accepts scientific notation.'] },

      { t: 'h', slug: 'complex-numbers', text: 'Complex numbers' },
      { t: 'p', text: 'C99 added complex numbers as built-in types: `float _Complex`, `double _Complex` and `long double _Complex`. In memory a `double complex` is simply two `double`s side by side, real part first. With `<complex.h>` you can write `double complex` and use `I` for the imaginary unit. The functions are listed in [[fn:complex-functions]].' },
      { t: 'example', id: 'float-83', title: 'Arithmetic with complex numbers', explain: '`creal` and `cimag` give the two parts; `cabs` gives the length. The size is 16: two 8-byte doubles.',
        code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double complex z = 3.0 + 4.0 * I;
    double complex w = z * z;

    printf("z     = %.1f + %.1fi\\n", creal(z), cimag(z));
    printf("|z|   = %.1f\\n", cabs(z));
    printf("z * z = %.1f + %.1fi\\n", creal(w), cimag(w));
    printf("sizeof(double complex) = %zu\\n", sizeof(double complex));
    return 0;
}
` },

      ...floatAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{ icon: 'Gamepad2', title: 'Games and physics', text: 'Every frame, a game updates positions with `float` maths: `position += velocity * dt`.' }, { icon: 'Thermometer', title: 'Sensors and measurements', text: 'Temperatures, GPS coordinates and heart-rate readings are real numbers, stored as `float` or `double`.' }, { icon: 'TriangleAlert', title: 'Where NOT to use it', text: 'Never store money in `float`: tiny rounding errors add up. Use whole cents in an integer.' }] },
      { t: 'example', id: 'float-86', title: 'Body-mass index', explain: 'Enter weight (kg) and height (m) in stdin. `%lf` reads doubles; `%.1f` prints one decimal.', stdin: '70 1.75',
        code: `#include <stdio.h>

int main(void)
{
    double weight, height;
    scanf("%lf %lf", &weight, &height);

    double bmi = weight / (height * height);
    printf("BMI = %.1f -> %s\\n", bmi,
           bmi < 18.5 ? "underweight" : bmi < 25 ? "normal" : bmi < 30 ? "overweight" : "obese");
    return 0;
}
` },
      { t: 'h', slug: 'real-world-why-banks-don-t-use-float', text: "Real-world: why banks don't use float" },
      { t: 'example', id: 'float-88', title: "Why banks don't use float", explain: 'Adding 10 cents a thousand times should give exactly $100.00. 0.10 is not exact in binary ([[ieee754]]), and as the total grows each addition rounds to a coarser grid ([[float-precision]]), so the float total drifts to **99.999046**. Whole cents in an integer are exact.',
        code: `#include <stdio.h>

int main(void)
{
    float     as_float = 0.0f;
    long long cents    = 0;

    for (int i = 0; i < 1000; i++) {
        as_float += 0.10f;             // 10 cents as a float
        cents    += 10;                // 10 cents as an integer
    }
    printf("float total : %.6f\\n", as_float);
    printf("cents total : $%lld.%02lld\\n", cents / 100, cents % 100);
    return 0;
}
`, tryThis: ['Change the float to a double. Is it exact now?'] },
    ],
  };
