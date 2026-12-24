import type { CatalogItem } from './types';

/**
 * Grouped reference cards that complete <math.h> (C17 7.12) next to the single-function cards in
 * lib/catalog/functions-more.ts (fabs, sqrt, pow, floor/ceil/round/trunc/lround, fmod, isnan, sin/cos/log/hypot/fmax).
 * Measured on x86-64 Linux, gcc 13, glibc 2.39, IEEE 754 binary64 `double`, compiled with `-std=c17 ... -lm`.
 */
export const MATH_GROUP_ITEMS: CatalogItem[] = [
  {
    slug: 'fp-classify',
    name: 'fpclassify, isfinite, isinf, isnormal, signbit, HUGE_VAL, INFINITY, NAN',
    summary: 'Ask what kind of value a floating number holds (zero, subnormal, normal, infinite or NaN) and which sign it has, plus the special-value macros that math functions return.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`int fpclassify(real-floating x)` (macro)'], ['Returns', '`FP_ZERO`, `FP_SUBNORMAL`, `FP_NORMAL`, `FP_INFINITE` or `FP_NAN`; the `is*` macros return non-zero for "yes"'], ['Errors', 'none: these macros never set `errno` or raise flags for ordinary values'], ['Clause', 'C17 7.12 p3 to p9, 7.12.3'], ['Since', 'C99 (`HUGE_VAL`: C89)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A function returned a `double` and you want to know whether it is safe to print or keep computing with it. Was there an overflow (infinity)? An invalid operation (NaN)? Did the value become so small that it lost precision (subnormal)? Ordinary comparisons cannot answer this: `x == NAN` is **always** false, and `0.0 == -0.0` is true. The classification macros look at the stored bits instead ([[ieee754]], [[inf-nan]]). They are macros, so the same name works for `float`, `double` and `long double`.' },
      { t: 'code', code: 'int fpclassify(real-floating x);   /* FP_ZERO, FP_SUBNORMAL, FP_NORMAL, FP_INFINITE, FP_NAN */\nint isfinite(real-floating x);     /* zero, subnormal or normal */\nint isinf(real-floating x);        /* +inf or -inf */\nint isnan(real-floating x);        /* see the isnan card */\nint isnormal(real-floating x);     /* normal only: not zero, subnormal, inf or NaN */\nint signbit(real-floating x);      /* sign bit set, also for -0.0 and negative NaNs */\n\nHUGE_VAL, HUGE_VALF, HUGE_VALL     /* returned on overflow; +inf on IEEE systems */\nINFINITY                           /* float constant +inf */\nNAN                                /* float constant quiet NaN, defined only if supported */\nmath_errhandling                   /* MATH_ERRNO, MATH_ERREXCEPT or both */' },
      { t: 'table', head: ['Value', '`fpclassify`', '`isfinite`', '`isinf`', '`isnormal`', '`signbit`'], rows: [
        ['`0.0` / `-0.0`', '`FP_ZERO`', 'yes', 'no', 'no', 'no / **yes**'],
        ['`DBL_MIN / 4`', '`FP_SUBNORMAL`', 'yes', 'no', 'no', 'no'],
        ['`1.5`, `DBL_MAX`', '`FP_NORMAL`', 'yes', 'no', 'yes', 'no'],
        ['`INFINITY` / `-INFINITY`', '`FP_INFINITE`', 'no', 'yes', 'no', 'no / yes'],
        ['`NAN`', '`FP_NAN`', 'no', 'no', 'no', 'not meaningful'],
      ] },
      { t: 'example', id: 'functions/fp-classify-1', title: 'Classify nine special and ordinary values', explain: 'Each row prints the `fpclassify` category and the four yes/no macros (normalized to 0 or 1 with `!= 0`). `DBL_MIN` is the smallest **normal** double; a quarter of it is still representable, but only as a subnormal with fewer significant bits, so `isnormal` says 0 while `isfinite` says 1. `-0.0` is `FP_ZERO` like `0.0`, and only `signbit` tells them apart. The last line confirms that on this IEEE system `HUGE_VAL` is exactly `INFINITY`.',
        code: `#include <stdio.h>
#include <math.h>
#include <float.h>

static const char *kind(double x)
{
    switch (fpclassify(x)) {
    case FP_ZERO:      return "FP_ZERO";
    case FP_SUBNORMAL: return "FP_SUBNORMAL";
    case FP_NORMAL:    return "FP_NORMAL";
    case FP_INFINITE:  return "FP_INFINITE";
    case FP_NAN:       return "FP_NAN";
    default:           return "other";
    }
}

int main(void)
{
    const double v[] = { 0.0, -0.0, 1.5, DBL_MIN, DBL_MIN / 4, DBL_MAX, INFINITY, -INFINITY, NAN };
    const char *s[] = { "0.0", "-0.0", "1.5", "DBL_MIN", "DBL_MIN/4", "DBL_MAX", "INFINITY", "-INFINITY", "NAN" };
    printf("%-10s %-13s %-8s %-5s %-8s %s\\n", "value", "fpclassify", "isfinite", "isinf", "isnormal", "signbit");
    for (int i = 0; i < 9; i++)
        printf("%-10s %-13s %-8d %-5d %-8d %d\\n", s[i], kind(v[i]),
               isfinite(v[i]) != 0, isinf(v[i]) != 0, isnormal(v[i]) != 0, signbit(v[i]) != 0);
    printf("HUGE_VAL == INFINITY: %d\\n", HUGE_VAL == INFINITY);
    return 0;
}
` },
      { t: 'sub', text: 'How errors are reported: math_errhandling', id: 'math-errhandling' },
      { t: 'p', text: 'C17 7.12.1 defines three kinds of error for every `<math.h>` function. A **domain error** means the input is outside the domain (`acos(2)`): the result is NaN, `errno` becomes `EDOM`, `FE_INVALID` is raised. A **pole error** means an exact infinite result from a finite input (`log(0)`, `atanh(1)`): ±`HUGE_VAL`, `errno` becomes `ERANGE`, `FE_DIVBYZERO` is raised. A **range error** means the true result is too large (overflow: ±`HUGE_VAL`, `ERANGE`, `FE_OVERFLOW`) or too small (underflow: `ERANGE` is allowed but not required, `FE_UNDERFLOW`). Which of the two channels (`errno` or the [[fn:fenv-functions|floating-point flags]]) the library uses is told by `math_errhandling`: bit `MATH_ERRNO` (1) and/or bit `MATH_ERREXCEPT` (2). glibc on x86-64 uses both, so it is 3.' },
      { t: 'example', id: 'functions/fp-classify-2', edge: true, title: 'Overflow returns HUGE_VAL; NaN never equals anything', explain: 'The program prints `math_errhandling = 3`. `exp(1000)` overflows: the result is `inf`, equal to `HUGE_VAL`, `errno` is `ERANGE` and `FE_OVERFLOW` is set (the argument is `volatile` so the call happens at run time). `n == NAN` prints 0 even though `n` was just set to `NAN`, while `n != n` prints 1: that is the old NaN test, and `isnan` is the readable one. Finally, glibc\'s `isinf(-INFINITY)` returns **-1**, not 1: the standard only promises "non-zero".',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>
#include <fenv.h>

int main(void)
{
    printf("math_errhandling = %d (MATH_ERRNO %d, MATH_ERREXCEPT %d)\\n",
           math_errhandling, MATH_ERRNO, MATH_ERREXCEPT);

    volatile double big = 1000.0;
    errno = 0;
    feclearexcept(FE_ALL_EXCEPT);
    double r = exp(big);
    printf("exp(1000) = %g, == HUGE_VAL: %d, errno == ERANGE: %d, FE_OVERFLOW: %d\\n",
           r, r == HUGE_VAL, errno == ERANGE, fetestexcept(FE_OVERFLOW) != 0);

    double n = NAN;
    printf("n == NAN: %d, n != n: %d, isnan(n): %d\\n", n == NAN, n != n, isnan(n) != 0);
    printf("isinf(-INFINITY) returns %d\\n", isinf(-INFINITY));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`if (isinf(x) == 1)`**: misses `-inf` on glibc, where the macro returns -1. Test for non-zero: `if (isinf(x))`.',
        '**`if (x == NAN)`** or **`if (x == HUGE_VAL)` to detect overflow of a function that can also return `-HUGE_VAL`**: use `isnan`, `isinf` or check `errno`.',
        '**`isnormal(x)` as "is an ordinary number"**: it is false for `0.0`. Use `isfinite` for "not inf and not NaN".',
        '**`x < 0` to detect a negative sign**: false for `-0.0`. Use `signbit` (see [[fn:copysign-nextafter]]).',
        '**Compiling with `-ffast-math`**: it tells gcc that NaN and infinity never occur, and these tests may then be optimized away. Keep it out of code that must detect them.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds the classification macros `iszero`, `issubnormal`, `issignaling` and `iscanonical`, and also defines `INFINITY` and `NAN` in `<float.h>`. None of these exist in C17.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:isnan|isnan]]; [[inf-nan]]; [[fn:fenv-functions|fetestexcept]]; [[hdr:float-h]] for `DBL_MIN`, `DBL_MAX` and `DBL_TRUE_MIN`.' },
    ],
  },
  {
    slug: 'inverse-trig',
    name: 'tan, asin, acos, atan, atan2',
    summary: 'The tangent and the inverse trigonometric functions: turn a ratio back into an angle. `atan2(y, x)` uses both signs and returns the angle in the correct quadrant.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double atan2(double y, double x)`'], ['Returns', 'radians: `asin`, `atan` in [-π/2, π/2]; `acos` in [0, π]; `atan2` in [-π, π]'], ['Errors', 'domain error (NaN, `EDOM`) for `asin`/`acos` outside [-1, 1]; `atan2(0, 0)` may give one'], ['Clause', 'C17 7.12.4.1 to 7.12.4.4, 7.12.4.7'], ['Since', 'C89 (`f`/`l` variants: C99)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A game character stands at the origin and the mouse is at (-1, 1). Which way should it face? The slope y/x is -1, and `atan(-1)` says -45°, which points down and to the right: the wrong quadrant. Dividing threw away the signs of x and y separately. `atan2(y, x)` takes them as two arguments and returns 135°. `sin`, `cos` and the radian convention are covered in [[fn:math-misc]]; this card adds `tan` and the inverses.' },
      { t: 'code', code: 'double tan(double x);              /* x in radians */\ndouble asin(double x);             /* x in [-1, 1], result in [-pi/2, pi/2] */\ndouble acos(double x);             /* x in [-1, 1], result in [0, pi] */\ndouble atan(double x);             /* result in [-pi/2, pi/2] */\ndouble atan2(double y, double x);  /* note the order: y first; result in [-pi, pi] */\n/* each also as tanf/tanl, asinf/asinl, ..., atan2f/atan2l */' },
      { t: 'table', head: ['Point (x, y)', '`atan(y/x)`', '`atan2(y, x)`'], rows: [
        ['(1, 1)', '45°', '45°'],
        ['(-1, 1)', '-45° (wrong)', '135°'],
        ['(-1, -1)', '45° (wrong)', '-135°'],
        ['(1, -1)', '-45°', '-45°'],
        ['(-1, 0)', '-0°', '180°'],
      ] },
      { t: 'example', id: 'functions/inverse-trig-1', title: 'The quadrant problem that atan2 solves', explain: 'π is computed as `acos(-1.0)` because `M_PI` is not standard C. For the points in the right half (x > 0) both columns agree. For x < 0, `atan(y/x)` is off by exactly 180°: (-1, 1) gives -45 instead of 135, and (-1, -1) gives 45 instead of -135. For (0, 1) the division gives `1/0 = inf` and `atan(inf)` is 90, so it happens to work; for (-1, 0) `atan` gives -0 (the quotient is `-0.0`) while `atan2` correctly says 180.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double PI = acos(-1.0);
    const double pts[][2] = { { 1, 1 }, { -1, 1 }, { -1, -1 }, { 1, -1 }, { 0, 1 }, { -1, 0 } };
    printf("%6s %6s %14s %14s\\n", "x", "y", "atan(y/x) deg", "atan2(y,x) deg");
    for (int i = 0; i < 6; i++) {
        double x = pts[i][0], y = pts[i][1];
        printf("%6g %6g %14g %14g\\n", x, y, atan(y / x) * 180 / PI, atan2(y, x) * 180 / PI);
    }
    return 0;
}
`, tryThis: ['Convert the `atan2` result to a compass bearing in [0, 360) by adding 360 to negative values.'] },
      { t: 'example', id: 'functions/inverse-trig-2', edge: true, title: 'Domain errors, a finite tan(π/2), and signed zeros in atan2', explain: '`asin(0.5)` is π/6 = 0.523599 and `atan(1)` is π/4 = 0.785398. `acos(1.0000001)` is outside [-1, 1]: NaN and `errno == EDOM`. Such inputs appear in practice when a cosine computed from a dot product rounds to slightly more than 1; clamp it first. `tan(PI/2)` is 1.63312e+16, a large **finite** number, because `PI/2` is only the nearest double to π/2. `atan2` looks at the sign of zero: `atan2(+0, -0)` is π, `atan2(-0, -0)` is -π. With an infinite x, `atan2(1, INFINITY)` is 0.',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>

int main(void)
{
    const double PI = acos(-1.0);
    printf("asin(0.5) = %.6f (pi/6 = %.6f)\\n", asin(0.5), PI / 6);
    printf("acos(0.5) = %.6f, atan(1) = %.6f\\n", acos(0.5), atan(1.0));

    volatile double slightly_more = 1.0000001;
    errno = 0;
    double r = acos(slightly_more);
    printf("acos(1.0000001) = %f, errno == EDOM: %d\\n", r, errno == EDOM);

    printf("tan(PI/2) = %g (finite, because PI/2 is not exactly pi/2)\\n", tan(PI / 2));
    printf("atan2(+0, +0) = %g, atan2(+0, -0) = %g, atan2(-0, -0) = %g\\n",
           atan2(0.0, 0.0), atan2(0.0, -0.0), atan2(-0.0, -0.0));
    printf("atan2(1, INFINITY) = %g, atan(INFINITY) = %g\\n", atan2(1.0, INFINITY), atan(INFINITY));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Swapping the arguments**: it is `atan2(y, x)`, the reverse of the usual (x, y) order. `atan2(x, y)` gives the angle measured from the y axis.',
        '**Passing degrees**: `tan(45)` is the tangent of 45 radians. Multiply by π/180 first.',
        '**Feeding `acos` a value like `1.0000000000000002`** from rounding: clamp with `fmin(1.0, fmax(-1.0, c))`.',
        '**Expecting `tan(PI/2)` to be infinite**: no double equals π/2, so the result is just a large number.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds `sinpi`, `cospi`, `tanpi`, `asinpi`, `acospi`, `atanpi` and `atan2pi`, which work in half-revolutions (x·π) so that `sinpi(1)` is exactly 0. They are not in C17.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:math-misc|sin, cos]]; [[fn:hyperbolic]]; [[fn:remainder-remquo]] for reducing an angle to [-π, π].' },
    ],
  },
  {
    slug: 'hyperbolic',
    name: 'sinh, cosh, tanh, asinh, acosh, atanh',
    summary: 'Hyperbolic functions and their inverses: the shapes of hanging cables, the logistic curve and relativistic velocity addition.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double tanh(double x)`'], ['Returns', '`cosh` ≥ 1, `tanh` in [-1, 1], `acosh` ≥ 0'], ['Errors', 'range (±inf, `ERANGE`) for `sinh`/`cosh` of large x; domain (NaN, `EDOM`) for `acosh(x < 1)` and `atanh(|x| > 1)`; pole (±inf, `ERANGE`) for `atanh(±1)`'], ['Clause', 'C17 7.12.5'], ['Since', 'C89 (`sinh`, `cosh`, `tanh`); C99 (`asinh`, `acosh`, `atanh`, `f`/`l` variants)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'You could write `(exp(x) - exp(-x)) / 2` yourself, so why `sinh`? Because the hand-written version loses all precision for small x (the two exponentials are nearly equal, see [[fn:exp-log-family]]) and overflows earlier than necessary. A neural network that needs a smooth "squash to [-1, 1]" uses `tanh`; a cable hanging between two posts follows `cosh`; `atanh` adds velocities in special relativity. The library versions are accurate everywhere.' },
      { t: 'code', code: 'double sinh(double x);    /* (e^x - e^-x) / 2 */\ndouble cosh(double x);    /* (e^x + e^-x) / 2, always >= 1 */\ndouble tanh(double x);    /* sinh / cosh, in [-1, 1] */\ndouble asinh(double x);   /* any x */\ndouble acosh(double x);   /* x >= 1, result >= 0 */\ndouble atanh(double x);   /* -1 < x < 1 */\n/* each also with f and l suffixes: tanhf, tanhl, ... */' },
      { t: 'table', head: ['Function', 'Domain', 'Range', 'Error'], rows: [
        ['`sinh`', 'all x', 'all', 'range error when |x| too large'],
        ['`cosh`', 'all x', '[1, inf)', 'range error when |x| too large'],
        ['`tanh`', 'all x', '[-1, 1]', 'none'],
        ['`asinh`', 'all x', 'all', 'none'],
        ['`acosh`', 'x ≥ 1', '[0, inf)', 'domain error for x < 1'],
        ['`atanh`', '-1 < x < 1', 'all', 'domain error for |x| > 1, pole error at ±1'],
      ] },
      { t: 'example', id: 'functions/hyperbolic-1', title: 'Values, the identity cosh² − sinh² = 1, and round trips', explain: '`tanh` approaches 1 quickly: 0.76 at 1, 0.9999 at 5, and at 20 it is 1 within double precision. The identity column shows 1 up to x = 5 and then **0** at x = 20: there `cosh² ≈ sinh² ≈ 5.9e16`, the gap between neighbouring doubles at that size is 8, and the true difference 1 is lost in rounding ([[float-precision]]). The inverses undo the forward functions, but `acosh` always returns the non-negative answer, so `acosh(cosh(-2))` is 2, not -2.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double xs[] = { 0.0, 0.5, 1.0, 2.0, 5.0, 20.0 };
    printf("%5s %12s %12s %20s %12s\\n", "x", "sinh", "cosh", "tanh", "cosh^2-sinh^2");
    for (int i = 0; i < 6; i++) {
        double x = xs[i], s = sinh(x), c = cosh(x);
        printf("%5g %12.6g %12.6g %20.17f %12.6g\\n", x, s, c, tanh(x), c * c - s * s);
    }
    printf("asinh(sinh(2)) = %g, acosh(cosh(2)) = %g, atanh(tanh(0.5)) = %g\\n",
           asinh(sinh(2.0)), acosh(cosh(2.0)), atanh(tanh(0.5)));
    printf("acosh(cosh(-2)) = %g\\n", acosh(cosh(-2.0)));
    return 0;
}
` },
      { t: 'example', id: 'functions/hyperbolic-2', edge: true, title: 'Overflow, domain and pole errors', explain: '`cosh(710)` is still finite (1.117e+308, close to `DBL_MAX`); `cosh(711)` overflows to `inf` with `ERANGE`, and `sinh(-711)` to `-inf`. `tanh(711)` is simply 1: no error, because the result is bounded. `acosh(0.5)` and `atanh(2)` are domain errors (NaN, `EDOM`); glibc prints the NaN as `-nan` because the NaN produced by the x86 hardware has its sign bit set, which means nothing. `atanh(±1)` is a pole error: an exact infinity, `ERANGE`.',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>

static void show(const char *what, double r)
{
    printf("%-12s = %-6g errno: %s\\n", what, r,
           errno == EDOM ? "EDOM" : errno == ERANGE ? "ERANGE" : "0");
    errno = 0;
}

int main(void)
{
    volatile double big = 711.0, half = 0.5, one = 1.0;
    errno = 0;
    show("cosh(710)", cosh(big - 1));
    show("cosh(711)", cosh(big));
    show("sinh(-711)", sinh(-big));
    show("tanh(711)", tanh(big));
    show("acosh(0.5)", acosh(half));
    show("atanh(1)", atanh(one));
    show("atanh(-1)", atanh(-one));
    show("atanh(2)", atanh(2 * one));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Writing `(exp(x) - exp(-x)) / 2`** instead of `sinh(x)`: inaccurate for small x.',
        '**Computing `tanh` as `sinh(x) / cosh(x)`**: at x = 711 both overflow and the quotient is `inf / inf`, a NaN, while `tanh` returns 1.',
        '**Forgetting that `acosh` has two mathematical answers**: it returns the non-negative one.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:exp-log-family|exp, expm1]]; [[fn:inverse-trig]]; [[fn:fp-classify]] for the error model.' },
    ],
  },
  {
    slug: 'exp-log-family',
    name: 'exp, exp2, expm1, log10, log2, log1p, logb, ilogb',
    summary: 'Exponentials and logarithms in base e, 2 and 10, the precise `expm1`/`log1p` for arguments near 0, and `logb`/`ilogb` to read a number\'s binary exponent.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double expm1(double x)`'], ['Returns', 'eˣ, 2ˣ, eˣ−1; log₁₀, log₂, ln(1+x); exponent as `double` (`logb`) or `int` (`ilogb`)'], ['Errors', 'range (`ERANGE`) on exp overflow/underflow; domain (NaN, `EDOM`) for log of a negative; pole (-inf, `ERANGE`) for log of 0, `log1p(-1)`, `logb(0)`'], ['Clause', 'C17 7.12.6.1 to 7.12.6.3, 7.12.6.5, 7.12.6.8 to 7.12.6.11'], ['Since', 'C89 (`exp`, `log10`); C99 (the rest)']],
    body: [
      { t: 'sub', text: 'Why expm1 and log1p exist', id: 'math-expm1-log1p' },
      { t: 'p', text: 'A bank pays 0.00001 % interest per second and you want the growth factor minus one: `exp(r) - 1`. For a tiny r, `exp(r)` is 1.00000000001…, and storing that as a double keeps only about 16 significant digits, most of them spent on the leading "1.0000000000". Subtracting 1 leaves only the few digits that survived. `expm1(r)` computes eˣ−1 directly and keeps full precision. `log1p(x)` is the same idea for ln(1+x): `1 + x` is rounded before `log` ever sees it.' },
      { t: 'code', code: 'double exp(double x);     /* e^x */\ndouble exp2(double x);    /* 2^x */\ndouble expm1(double x);   /* e^x - 1, accurate near 0 */\ndouble log10(double x);   /* base 10 */\ndouble log2(double x);    /* base 2 */\ndouble log1p(double x);   /* ln(1 + x), accurate near 0, x > -1 */\ndouble logb(double x);    /* binary exponent of x as a double */\nint    ilogb(double x);   /* the same as an int; FP_ILOGB0 / FP_ILOGBNAN / INT_MAX for 0, NaN, inf */\n/* all with f and l suffixes: expm1f, log1pl, ... (log, the natural log, is on the math-misc card) */' },
      { t: 'example', id: 'functions/exp-log-family-1', title: 'Measured: exp(x) − 1 against expm1(x), log(1 + x) against log1p(x)', explain: 'The exact answers are just above (or below) x. At x = 1e-5 the naive version already differs from the 11th significant digit (…069649 against …166668). At 1e-10 it gives 1.000000082740371e-10, wrong from the 9th digit, while `expm1` gives 1.00000000005e-10 (= x + x²/2). At 1e-15 the naive result is 1.11e-15, 11 % too large, because the nearest double to 1 + 1e-15 is 1 + 5·2⁻⁵². At 1e-17, `1 + x` rounds to exactly 1 and both naive columns print **0**, while `expm1` and `log1p` still return about 1e-17.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double xs[] = { 1e-5, 1e-10, 1e-15, 1e-17 };
    printf("%7s %24s %24s\\n", "x", "exp(x) - 1", "expm1(x)");
    for (int i = 0; i < 4; i++)
        printf("%7g %24.17g %24.17g\\n", xs[i], exp(xs[i]) - 1, expm1(xs[i]));
    printf("\\n%7s %24s %24s\\n", "x", "log(1 + x)", "log1p(x)");
    for (int i = 0; i < 4; i++)
        printf("%7g %24.17g %24.17g\\n", xs[i], log(1 + xs[i]), log1p(xs[i]));
    return 0;
}
` },
      { t: 'table', head: ['x', '`exp(x) - 1`', '`expm1(x)`'], rows: [
        ['1e-10', '1.000000082740371e-10', '1.00000000005e-10'],
        ['1e-15', '1.1102230246251565e-15', '1.0000000000000007e-15'],
        ['1e-17', '0', '1.0000000000000001e-17'],
      ] },
      { t: 'sub', text: 'logb and ilogb: the binary exponent' },
      { t: 'p', text: '`logb(x)` returns e such that |x| = m·2ᵉ with 1 ≤ m < 2, that is `floor(log2(|x|))`, but exactly and without rounding trouble. `ilogb` returns the same as an `int`. For subnormals they still return the true exponent (below -1022). Compare [[fn:frexp-ldexp-modf|frexp]], which uses a mantissa in [0.5, 1) and so reports one more.' },
      { t: 'example', id: 'functions/exp-log-family-2', edge: true, title: 'Bases 2 and 10, logb, and the error cases', explain: '`exp2(10)` is 1024, `log10(0.001)` is -3. For 1000, `log2` is 9.96578 and `logb`/`ilogb` give 9 (2⁹ = 512 ≤ 1000 < 1024); for 0.1 they give -4; for the subnormal 1e-310 they give -1030. `log(0)` is a pole error (-inf, `ERANGE`); `log(-1)` is a domain error (NaN, `EDOM`); `exp(-800)` underflows to 0 and glibc sets `ERANGE`. `logb(0)` is -inf and `ilogb(0)` returns `FP_ILOGB0`, which glibc defines as `INT_MIN`.',
        code: `#include <stdio.h>
#include <math.h>
#include <limits.h>
#include <errno.h>

int main(void)
{
    printf("exp(1) = %.15f, exp2(10) = %g, log2(1024) = %g, log10(0.001) = %g\\n",
           exp(1.0), exp2(10.0), log2(1024.0), log10(0.001));

    const double xs[] = { 1.0, 1000.0, 0.1, 1e-310 };
    for (int i = 0; i < 4; i++)
        printf("x = %-6g log2 %-10.6g logb %-6g ilogb %d\\n", xs[i], log2(xs[i]), logb(xs[i]), ilogb(xs[i]));

    volatile double zero = 0.0;
    errno = 0;
    double r = log(zero);
    printf("log(0) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    errno = 0;
    r = log(-1 + zero);
    printf("log(-1) is NaN: %d, errno == EDOM: %d\\n", isnan(r) != 0, errno == EDOM);
    errno = 0;
    r = exp(-800 + zero);
    printf("exp(-800) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    printf("logb(0) = %g, ilogb(0) == FP_ILOGB0: %d, FP_ILOGB0 == INT_MIN: %d\\n",
           logb(zero), ilogb(zero) == FP_ILOGB0, FP_ILOGB0 == INT_MIN);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`exp(x) - 1` and `log(1 + x)` for small x**: use `expm1` and `log1p`.',
        '**`pow(2, n)` or `pow(10, n)` where `exp2(n)` reads better**; for an integer power of two, `ldexp(1.0, n)` is exact.',
               '**`ilogb(0)` used as a number**: it is `FP_ILOGB0` (`INT_MIN` on glibc), a marker, not an exponent.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds `exp10`, `exp10m1`, `exp2m1`, `log10p1`, `log2p1`, `logp1` (another name for `log1p`) and `llogb`. glibc already has `exp10` as a GNU extension, but with `-std=c17` it is not declared.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:math-misc|log]] (natural log); [[fn:pow|pow]]; [[fn:frexp-ldexp-modf]]; [[float-precision]].' },
    ],
  },
  {
    slug: 'frexp-ldexp-modf',
    name: 'frexp, ldexp, scalbn, scalbln, modf',
    summary: 'Take a double apart into mantissa and power of two (`frexp`), put it back together (`ldexp`, `scalbn`), or split it into whole and fractional parts (`modf`). All exact.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double frexp(double x, int *exp)`'], ['Returns', '`frexp`: m with 0.5 ≤ |m| < 1 and x = m·2^*exp; `ldexp`: x·2ⁿ; `modf`: fractional part, whole part via pointer'], ['Errors', '`ldexp`/`scalbn`: range error (±inf or 0, `ERANGE`); `frexp`, `modf`: none'], ['Clause', 'C17 7.12.6.4, 7.12.6.6, 7.12.6.12, 7.12.6.13'], ['Since', 'C89 (`frexp`, `ldexp`, `modf`); C99 (`scalbn`, `scalbln`)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'You are writing your own `sqrt` or `log`, or you need to normalize a value into [0.5, 1) before feeding it to a polynomial. Multiplying or dividing by 2 in a loop is slow and can lose subnormal bits. `frexp` reads the exponent straight out of the representation ([[ieee754]]) and `ldexp` writes it back. Both are **exact**: no rounding happens unless the result overflows or becomes subnormal.' },
      { t: 'code', code: 'double frexp(double x, int *exp);     /* x = m * 2^*exp, 0.5 <= |m| < 1 (or m = 0) */\ndouble ldexp(double x, int n);        /* x * 2^n */\ndouble scalbn(double x, int n);       /* x * FLT_RADIX^n; FLT_RADIX is 2, so the same as ldexp */\ndouble scalbln(double x, long n);     /* the same with a long exponent */\ndouble modf(double x, double *iptr);  /* returns the fraction, stores the whole part; both keep the sign of x */\n/* float versions: frexpf, ldexpf, scalbnf, modff(float, float *); long double: ...l */' },
      { t: 'table', head: ['x', '`frexp`: m, exp', '`ilogb`', '`modf`: whole, frac'], rows: [
        ['48', '0.75, 6', '5', '48, 0'],
        ['1', '0.5, 1', '0', '1, 0'],
        ['-3.75', '-0.9375, 2', '1', '-3, -0.75'],
        ['0', '0, 0', '`FP_ILOGB0`', '0, 0'],
      ] },
      { t: 'example', id: 'functions/frexp-ldexp-modf-1', title: 'Split and rebuild', explain: '48 is 0.75·2⁶, so `frexp` gives 0.75 and 6; `ilogb` says 5 because it uses a mantissa in [1, 2) (48 = 1.5·2⁵). 0.1 becomes 0.80000000000000004·2⁻³: the mantissa shows the representation error of 0.1. `ldexp(m, e)` gives back every input exactly. `modf(-3.75)` returns -0.75 and stores -3: both parts keep the sign. `scalbn(3, 4)` and `ldexp(3, 4)` are both 48 because `FLT_RADIX` is 2.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double xs[] = { 48.0, 1.0, 0.1, -3.75, 0.0 };
    printf("%6s %20s %4s %10s %6s\\n", "x", "frexp mantissa", "exp", "ldexp back", "ilogb");
    for (int i = 0; i < 5; i++) {
        int e;
        double m = frexp(xs[i], &e);
        printf("%6g %20.17g %4d %10g %6d\\n", xs[i], m, e, ldexp(m, e), xs[i] != 0 ? ilogb(xs[i]) : 0);
    }

    double whole;
    double frac = modf(-3.75, &whole);
    printf("modf(-3.75): whole %g, frac %g\\n", whole, frac);
    printf("scalbn(3, 4) = %g, ldexp(3, 4) = %g, scalbn(3, -1) = %g\\n",
           scalbn(3.0, 4), ldexp(3.0, 4), scalbn(3.0, -1));
    return 0;
}
` },
      { t: 'example', id: 'functions/frexp-ldexp-modf-2', edge: true, title: 'Zero, extremes, overflow, and infinity', explain: '`frexp(0)` returns 0 and stores exponent 0. `DBL_MAX` is 0.99999999999999989·2¹⁰²⁴, and the smallest subnormal `DBL_TRUE_MIN` is 0.5·2⁻¹⁰⁷³. `ldexp(1, 1024)` is just past `DBL_MAX`: `inf` and `ERANGE`. `ldexp(1, -1075)` is exactly half of `DBL_TRUE_MIN`, which rounds (ties to even) to 0, again with `ERANGE`. `modf(INFINITY)` returns a fraction of 0 and stores `inf` as the whole part. (`frexp` of an infinity or NaN returns it unchanged and leaves the stored exponent unspecified.)',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>
#include <float.h>

int main(void)
{
    int e = 12345;
    double m = frexp(0.0, &e);
    printf("frexp(0): %g, exponent %d\\n", m, e);
    m = frexp(DBL_MAX, &e);
    printf("frexp(DBL_MAX): %.17g, exponent %d\\n", m, e);
    m = frexp(DBL_TRUE_MIN, &e);
    printf("frexp(DBL_TRUE_MIN): %g, exponent %d\\n", m, e);

    errno = 0;
    double r = ldexp(1.0, 1024);
    printf("ldexp(1, 1024) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    errno = 0;
    r = ldexp(1.0, -1075);
    printf("ldexp(1, -1075) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);

    double whole;
    printf("modf(INFINITY) frac = %g", modf(INFINITY, &whole));
    printf(", whole = %g\\n", whole);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Passing a `float *` or `int *` to `modf`**: it needs a `double *`. For `float` use `modff`.',
        '**Assuming `frexp` and `ilogb` agree**: `frexp` uses [0.5, 1), `ilogb`/`logb` use [1, 2), so the exponents differ by one.',
        '**Using `modf` to round**: the whole part is truncated toward zero, like [[fn:floor-ceil-round-trunc|trunc]].',
        '**`x * pow(2, n)` instead of `ldexp(x, n)`**: correct, but slower and less clear.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:exp-log-family|logb, ilogb]]; [[fn:copysign-nextafter|nextafter]]; [[fmt:a|%a]] prints the same mantissa and exponent in hexadecimal.' },
    ],
  },
  {
    slug: 'rint-nearbyint',
    name: 'nearbyint, rint, lrint, llrint, llround',
    summary: 'Round to an integer **in the current rounding mode** (ties to even by default), as a `double` (`rint`, `nearbyint`) or as a `long`/`long long`; `llround` is the `long long` version of `lround`.',
    facts: [['Header', '[[hdr:math-h]] (rounding modes: [[hdr:fenv-h]])'], ['Signature', '`long lrint(double x)`'], ['Returns', 'the rounded value; `lrint`/`llrint`/`llround`: unspecified if it does not fit'], ['Errors', '`rint` may raise `FE_INEXACT`, `nearbyint` never does; `lrint`/`llround` out of range: domain or range error, glibc raises `FE_INVALID`'], ['Clause', 'C17 7.12.9.3 to 7.12.9.5, 7.12.9.7'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:floor-ceil-round-trunc|round]] always rounds halves away from zero, so averaging many rounded values drifts upward. Statistics and financial code often want **ties to even** ("banker\'s rounding"): 0.5 → 0, 1.5 → 2, 2.5 → 2. That is the default IEEE rounding mode, and `rint` and `nearbyint` round in whatever mode is current ([[fn:fenv-functions|fesetround]]). The `l` versions return an integer type directly, which avoids a separate cast ([[float-to-int]]).' },
      { t: 'code', code: 'double    nearbyint(double x);  /* current mode, never raises FE_INEXACT */\ndouble    rint(double x);       /* current mode, may raise FE_INEXACT */\nlong      lrint(double x);      /* current mode, as long */\nlong long llrint(double x);     /* current mode, as long long */\nlong long llround(double x);    /* halves away from zero (like round), as long long */\n/* f and l variants: nearbyintf, rintl, lrintf, llroundl, ... */' },
      { t: 'table', head: ['Function', 'Halves', 'Follows `fesetround`', 'Result type', '`FE_INEXACT`'], rows: [
        ['`round`, `lround`, `llround`', 'away from zero', 'no', '`double` / `long` / `long long`', 'allowed by C17; glibc did not raise it for 2.5'],
        ['`trunc`', 'toward zero (no halves)', 'no', '`double`', 'glibc did not raise it for 2.5'],
        ['`rint`', 'to even (default mode)', 'yes', '`double`', 'raised if the value changed'],
        ['`nearbyint`', 'to even (default mode)', 'yes', '`double`', 'never'],
        ['`lrint`, `llrint`', 'to even (default mode)', 'yes', '`long` / `long long`', 'raised if the value changed'],
      ] },
      { t: 'example', id: 'functions/rint-nearbyint-1', title: 'round against rint in every rounding mode', explain: 'In the default mode `rint` and `nearbyint` send 0.5 to 0, 1.5 to 2, 2.5 to 2 and -2.5 to -2 (ties to even), while `round` gives 1, 2, 3 and -3. 2.7 is not a tie, so all give 3 except `trunc`. After `fesetround`, `rint(2.5)` becomes 3 upward, 2 downward and 2 toward zero, and `rint(-2.5)` becomes -2, -3 and -2. `round(2.5)` stays 3 in every mode. The inputs are `volatile` so that gcc cannot compute the results at compile time in the default mode.',
        code: `#include <stdio.h>
#include <math.h>
#include <fenv.h>

int main(void)
{
    volatile double xs[] = { 0.5, 1.5, 2.5, -2.5, 2.7 };
    printf("%5s %6s %6s %6s %10s %6s\\n", "x", "round", "trunc", "rint", "nearbyint", "lrint");
    for (int i = 0; i < 5; i++)
        printf("%5g %6g %6g %6g %10g %6ld\\n", xs[i], round(xs[i]), trunc(xs[i]),
               rint(xs[i]), nearbyint(xs[i]), lrint(xs[i]));

    const int modes[] = { FE_TONEAREST, FE_UPWARD, FE_DOWNWARD, FE_TOWARDZERO };
    const char *names[] = { "FE_TONEAREST", "FE_UPWARD", "FE_DOWNWARD", "FE_TOWARDZERO" };
    printf("\\nrint(2.5) and rint(-2.5) in each rounding mode:\\n");
    for (int i = 0; i < 4; i++) {
        fesetround(modes[i]);
        printf("%-14s %3g %3g   round(2.5) still %g\\n", names[i], rint(xs[2]), rint(xs[3]), round(xs[2]));
    }
    fesetround(FE_TONEAREST);
    return 0;
}
` },
      { t: 'example', id: 'functions/rint-nearbyint-2', edge: true, title: 'FE_INEXACT, and integers that do not fit', explain: '`rint(2.5)` changes the value, so it raises `FE_INEXACT`; `nearbyint(2.5)` gives the same 2 with the flag clear. `rint(3.0)` changes nothing and raises nothing. `lrint(1e20)` cannot fit in a 64-bit `long`: C17 leaves the value unspecified; glibc returns `LONG_MIN` (-9223372036854775808) and raises `FE_INVALID`. `llround(-1e20)` behaves the same way. `llround` rounds halves away from zero: 3 and -3.',
        code: `#include <stdio.h>
#include <math.h>
#include <fenv.h>
#include <limits.h>

int main(void)
{
    volatile double x = 2.5, whole = 3.0, huge = 1e20;

    feclearexcept(FE_ALL_EXCEPT);
    double a = rint(x);
    printf("rint(2.5)      = %g, FE_INEXACT %s\\n", a, fetestexcept(FE_INEXACT) ? "set" : "clear");
    feclearexcept(FE_ALL_EXCEPT);
    double b = nearbyint(x);
    printf("nearbyint(2.5) = %g, FE_INEXACT %s\\n", b, fetestexcept(FE_INEXACT) ? "set" : "clear");
    feclearexcept(FE_ALL_EXCEPT);
    a = rint(whole);
    printf("rint(3.0)      = %g, FE_INEXACT %s\\n", a, fetestexcept(FE_INEXACT) ? "set" : "clear");

    feclearexcept(FE_ALL_EXCEPT);
    long n = lrint(huge);
    printf("lrint(1e20) = %ld (LONG_MIN: %d), FE_INVALID %s\\n", n, n == LONG_MIN,
           fetestexcept(FE_INVALID) ? "set" : "clear");
    feclearexcept(FE_ALL_EXCEPT);
    long long m = llround(-huge);
    printf("llround(-1e20) = %lld, FE_INVALID %s\\n", m, fetestexcept(FE_INVALID) ? "set" : "clear");
    printf("llround(2.5) = %lld, llround(-2.5) = %lld\\n", llround(x), llround(-x));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Expecting `rint(2.5)` to be 3**: in the default mode it is 2. Use `round` for "school" rounding.',
        '**Converting with `(long)x` when you wanted rounding**: the cast truncates. `lrint(x)` or `lround(x)` round.',
        '**Not checking the range before `lrint`**: a value outside `LONG_MIN..LONG_MAX` gives garbage. Compare with the limits first, or check `FE_INVALID`.',
        '**Changing the rounding mode and forgetting to restore it**: every later `rint` and arithmetic operation is affected.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds `roundeven` (ties to even regardless of the current mode) and `fromfp`, `ufromfp`, `fromfpx`, `ufromfpx` (round to an integer of a given bit width in a given direction).' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:floor-ceil-round-trunc|floor, ceil, round, trunc, lround]]; [[fn:fenv-functions]]; [[float-to-int]].' },
    ],
  },
  {
    slug: 'remainder-remquo',
    name: 'remainder, remquo',
    summary: 'The IEEE remainder: x minus the **nearest** multiple of y, so the result lies in [-|y|/2, |y|/2]. `remquo` also returns the low bits of the quotient.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double remquo(double x, double y, int *quo)`'], ['Returns', '`x - n*y` with n = x/y rounded to nearest, ties to even; exact'], ['Errors', 'y = 0: domain error or a zero result, implementation-defined (glibc: NaN, `EDOM`); x infinite: NaN (Annex F), glibc also sets `EDOM`'], ['Clause', 'C17 7.12.10.2, 7.12.10.3'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A robot\'s heading has accumulated to 190°, and the steering code needs it in [-180°, 180°]: -170°. [[fn:fmod|fmod]] cannot do that in one step, because it truncates the quotient and keeps the sign of x, giving 190 again. `remainder` rounds the quotient to the nearest integer instead, so the result is centred around 0. `remquo` additionally tells you which multiple was removed (at least its low 3 bits and its sign), which is exactly what a sine implementation needs to know which octant the angle was in.' },
      { t: 'code', code: 'double remainder(double x, double y);         /* x - n*y, n = nearest integer to x/y (ties to even) */\ndouble remquo(double x, double y, int *quo);  /* same, and *quo gets sign of x/y and at least the low 3 bits of n */\n/* remainderf, remainderl, remquof, remquol */' },
      { t: 'table', head: ['x, y', 'x/y', '`fmod` (n = trunc)', '`remainder` (n = nearest)'], rows: [
        ['7, 5', '1.4', '2', '2'],
        ['-7, 5', '-1.4', '-2', '-2'],
        ['5, 2', '2.5 (tie, n = 2)', '1', '1'],
        ['7, 2', '3.5 (tie, n = 4)', '1', '**-1**'],
        ['7.5, 2', '3.75', '1.5', '**-0.5**'],
        ['-4, 2', '-2', '-0', '-0'],
      ] },
      { t: 'example', id: 'functions/remainder-remquo-1', title: 'fmod, remainder and remquo side by side', explain: 'When x/y is less than half-way to the next integer the two agree (7, 5 gives 2 for both). For 7, 2 the quotient 3.5 is a tie and rounds to the even 4, so `remainder` is 7 − 8 = -1, while `fmod` gives 1. For 7.5, 2 the nearest multiple is 8: -0.5. The sign rules differ: `fmod` always has the sign of x, `remainder` can have either sign, and an exact zero result keeps the sign of x (-4, 2 gives -0). The `q` column is `remquo`\'s quotient: 1, -1, -1, 2, 4, 4, -2: its sign is the sign of x/y.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double p[][2] = { { 7, 5 }, { -7, 5 }, { 7, -5 }, { 5, 2 }, { 7, 2 }, { 7.5, 2 }, { -4, 2 } };
    printf("%5s %4s %6s %10s %7s\\n", "x", "y", "fmod", "remainder", "remquo q");
    for (int i = 0; i < 7; i++) {
        double x = p[i][0], y = p[i][1];
        int q;
        double r = remquo(x, y, &q);
        printf("%5g %4g %6g %10g %7d   (remquo r = %g)\\n", x, y, fmod(x, y), remainder(x, y), q, r);
    }
    return 0;
}
` },
      { t: 'example', id: 'functions/remainder-remquo-2', edge: true, title: 'Wrapping an angle, and the error cases', explain: '`remainder(a, 2π)` maps 190° to -170°, 350° to -10°, -190° to 170° and 720° to 0, while `fmod` keeps 190, 350 and -190. 540° is 3π: a tie between the multiples 2π and 4π, and here it lands on -180. `remainder(1, 0)` and `remainder(inf, 2)` are NaN with `EDOM` on glibc; `remainder(5, INFINITY)` is 5.',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>

int main(void)
{
    const double PI = acos(-1.0);
    const double deg[] = { 190, 350, -190, 720, 540 };
    for (int i = 0; i < 5; i++) {
        double a = deg[i] * PI / 180;
        printf("%5g deg -> wrapped %5g deg (fmod gives %5g)\\n", deg[i],
               remainder(a, 2 * PI) * 180 / PI, fmod(a, 2 * PI) * 180 / PI);
    }

    volatile double zero = 0.0;
    errno = 0;
    double r = remainder(1.0, zero);
    printf("remainder(1, 0): NaN %d, errno == EDOM %d\\n", isnan(r) != 0, errno == EDOM);
    errno = 0;
    r = remainder(INFINITY, 2.0 + zero);
    printf("remainder(inf, 2): NaN %d, errno == EDOM %d\\n", isnan(r) != 0, errno == EDOM);
    printf("remainder(5, INFINITY) = %g\\n", remainder(5.0, INFINITY));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Expecting a non-negative result like a "mod"**: `remainder` is centred on zero. For [0, y) use `fmod` and add y when the result is negative.',
        '**Using all bits of `*quo` as the full quotient**: C17 only guarantees the sign and the low 3 bits (`n mod 8`).',
        '**Confusing it with the C `%` operator**: `%` on integers truncates, like `fmod`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fmod|fmod]]; [[fn:rint-nearbyint|rint]] (the same ties-to-even rounding); [[fn:inverse-trig|atan2]].' },
    ],
  },
  {
    slug: 'copysign-nextafter',
    name: 'copysign, nan, nextafter, nexttoward',
    summary: 'Work with the sign bit (including `-0.0`), build a NaN from a string, and step to the neighbouring representable `double`.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double nextafter(double x, double y)`'], ['Returns', '`copysign`: |x| with the sign of y; `nan`: a quiet NaN; `nextafter`: next double after x toward y'], ['Errors', '`copysign`, `nan`: none; `nextafter`: range error (`ERANGE`) when stepping past `DBL_MAX`; `FE_UNDERFLOW` for a subnormal result'], ['Clause', 'C17 7.12.11'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Negative zero', id: 'math-negative-zero' },
      { t: 'p', text: 'IEEE 754 has two zeros, `+0.0` and `-0.0`, that compare equal but behave differently: `1 / -0.0` is `-inf`, and `atan2` returns different angles for them. A temperature that "rounds to -0" may print as `-0`. Since `x < 0` is false for `-0.0`, the only portable ways to see the sign are `signbit(x)` and `copysign(1.0, x)`.' },
      { t: 'code', code: 'double copysign(double x, double y);      /* magnitude of x, sign of y (works for zeros, infinities, NaNs) */\ndouble nan(const char *tagp);             /* quiet NaN; tagp selects an implementation-defined payload */\ndouble nextafter(double x, double y);     /* next representable double after x in the direction of y */\ndouble nexttoward(double x, long double y);\n/* copysignf, nanf, nextafterf, nexttowardf; ...l */' },
      { t: 'table', head: ['Call', 'Result'], rows: [
        ['`copysign(3, -0.0)`', '-3'],
        ['`copysign(INFINITY, -1)`', '-inf'],
        ['`nextafter(1, 2) - 1`', '`DBL_EPSILON` = 2.22045e-16'],
        ['`1 - nextafter(1, 0)`', '1.11022e-16 (half: the spacing below 1 is finer)'],
        ['`nextafter(0, 1)`', '`DBL_TRUE_MIN` = 4.94066e-324'],
        ['`nextafter(DBL_MAX, INFINITY)`', 'inf'],
      ] },
      { t: 'example', id: 'functions/copysign-nextafter-1', title: 'Signed zeros, copysign, the next double, and nan()', explain: '`0.0 == -0.0` prints 1, yet `signbit(-0.0)` is 1 and the reciprocals are `inf` and `-inf`. `copysign` transfers only the sign: `copysign(3, -0.0)` is -3. `nextafter(1, 2)`, printed with [[fmt:a|%a]], is `0x1.0000000000001p+0`: one unit in the last of the 52 fraction bits, so subtracting 1 gives exactly `DBL_EPSILON`. Going down from 1 the step is half as large, because below 1 the exponent is one smaller. From 0 the next double up is the smallest subnormal, and from `DBL_MAX` it is `inf`. Any NaN compares unequal to itself.',
        code: `#include <stdio.h>
#include <math.h>
#include <float.h>

int main(void)
{
    double pz = 0.0, nz = -0.0;
    printf("0.0 == -0.0: %d, signbit(-0.0): %d\\n", pz == nz, signbit(nz) != 0);
    printf("1/0.0 = %g, 1/-0.0 = %g\\n", 1 / pz, 1 / nz);
    printf("copysign(3, -0.0) = %g, copysign(-3, 0.0) = %g, copysign(INFINITY, -1) = %g\\n",
           copysign(3.0, nz), copysign(-3.0, pz), copysign(INFINITY, -1.0));

    double up = nextafter(1.0, 2.0), down = nextafter(1.0, 0.0);
    printf("nextafter(1, 2) = %a, minus 1 = %g, DBL_EPSILON = %g\\n", up, up - 1.0, DBL_EPSILON);
    printf("nextafter(1, 0) = %a, 1 minus it = %g\\n", down, 1.0 - down);
    printf("nextafter(0, 1) = %g (== DBL_TRUE_MIN: %d)\\n", nextafter(0.0, 1.0), nextafter(0.0, 1.0) == DBL_TRUE_MIN);
    printf("nextafter(DBL_MAX, INFINITY) = %g\\n", nextafter(DBL_MAX, INFINITY));

    double a = nan(""), b = nan("42");
    printf("nan(\\"\\") is NaN: %d, nan(\\"42\\") is NaN: %d, a == a: %d\\n", isnan(a) != 0, isnan(b) != 0, a == a);
    return 0;
}
` },
      { t: 'example', id: 'functions/copysign-nextafter-2', edge: true, title: 'Where -0 comes from, NaN payloads, and nextafter errors', explain: '`round(-0.4)` and `-1 * 0.0` both give `-0`, but `-0.0 + 0.0` is `+0` (in the default rounding mode). For `t = -0.0`, `t == 0` is 1 and `t < 0` is 0, so only `signbit` reports the sign. glibc\'s `nan("")` has the bits 0x7ff8000000000000 (a quiet NaN), and `nan("42")` stores 42 (0x2a) in the low payload bits; C17 leaves the meaning of the string implementation-defined. Stepping past `DBL_MAX` gives `inf` with `ERANGE`. `nextafter(0, 1)` returns a subnormal; C17 allows a range error there, but glibc left `errno` at 0 in this run (it does raise `FE_UNDERFLOW`, which Annex F asks for). A NaN argument gives NaN.',
        code: `#include <stdio.h>
#include <math.h>
#include <float.h>
#include <errno.h>
#include <string.h>
#include <stdint.h>
#include <inttypes.h>

static uint64_t bits(double d)
{
    uint64_t u;
    memcpy(&u, &d, sizeof u);
    return u;
}

int main(void)
{
    volatile double small = -0.4, zero = 0.0;
    printf("round(-0.4) = %g, -1 * 0.0 = %g, -0.0 + 0.0 = %g\\n", round(small), -1 * zero, -0.0 + zero);
    double t = -0.0;
    printf("t == 0: %d, so a test 't < 0' says %d, but signbit(t) says %d\\n", t == 0, t < 0, signbit(t) != 0);

    printf("bits of nan(\\"\\")   = 0x%016" PRIx64 "\\n", bits(nan("")));
    printf("bits of nan(\\"42\\") = 0x%016" PRIx64 "\\n", bits(nan("42")));

    errno = 0;
    double r = nextafter(DBL_MAX, INFINITY);
    printf("nextafter(DBL_MAX, inf) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    errno = 0;
    r = nextafter(zero, 1.0);
    printf("nextafter(0, 1) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    printf("nextafter(1, NAN) is NaN: %d\\n", isnan(nextafter(1.0, NAN)) != 0);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`if (x == -0.0)`** to detect negative zero: also true for `+0.0`. Use `signbit`.',
        '**`-fabs(y) ...` tricks with an `if` to transfer a sign**: `copysign(x, y)` does it without branches and handles -0 and NaN correctly.',
        '**Using `nextafter` to compare floats "within one step"**: fine for tests, but tolerance depends on the magnitude; see [[float-comparison]].',
        '**Relying on the NaN payload**: payloads may be lost or changed by arithmetic; they are not a portable channel.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds `nextup` and `nextdown` (step toward ±inf without a second argument) and `canonicalize`. In C17 write `nextafter(x, INFINITY)`.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fp-classify|signbit, fpclassify]]; [[fn:fabs|fabs]]; [[hdr:float-h|DBL_EPSILON]]; [[ieee754]].' },
    ],
  },
  {
    slug: 'fdim-fmin-fma',
    name: 'fdim, fmin, fma',
    summary: 'Positive difference, the minimum that ignores a NaN, and fused multiply-add: `x*y + z` with **one** rounding instead of two.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double fma(double x, double y, double z)`'], ['Returns', '`fdim`: x − y if x > y, else +0; `fmin`: the smaller, a NaN argument is ignored; `fma`: (x·y)+z rounded once'], ['Errors', '`fdim`, `fma`: range error (`ERANGE`) on overflow; `fma(inf, 0, z)` is NaN and raises `FE_INVALID`; `fmin`: none'], ['Clause', 'C17 7.12.12.1, 7.12.12.3, 7.12.13.1'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why fma exists', id: 'math-fma-single-rounding' },
      { t: 'p', text: 'In `a*b + c` the product is rounded to a double, and then the sum is rounded again. When `c` nearly cancels `a*b`, the first rounding error is all that is left. `fma(a, b, c)` computes the exact product, adds `c`, and rounds once. It makes dot products and polynomial evaluation more accurate, and `fma(a, b, -a*b)` recovers the **exact** rounding error of a product, the basis of double-double arithmetic.' },
      { t: 'code', code: 'double fdim(double x, double y);           /* x > y ? x - y : +0; NaN if either is NaN */\ndouble fmin(double x, double y);           /* smaller value; a single NaN argument is ignored */\ndouble fma(double x, double y, double z);  /* (x * y) + z, rounded once */\n/* fdimf, fminl, fmaf, fmal ...; FP_FAST_FMA is defined when fma is about as fast as a*b+c */' },
      { t: 'example', id: 'functions/fdim-fmin-fma-1', title: 'fma(a, b, c) against a*b + c, printed with %a', explain: 'a = 1 + 2⁻²⁸, so the exact a² is 1 + 2⁻²⁷ + 2⁻⁵⁶. A double has 52 fraction bits, so `a*a` is rounded to 1 + 2⁻²⁷ and the 2⁻⁵⁶ is lost; adding c = -(1 + 2⁻²⁷) then gives `0x0p+0`. `fma` keeps the exact product and prints `0x1p-56`. In the second part 0.1 · 10 rounds to exactly 1 (`0x1p+0`), and `fma(0.1, 10, -p)` reveals the error of that rounding: `0x1p-54` = 5.55112e-17, because the stored 0.1 is slightly more than 1/10. [[fmt:a|%a]] shows the bits without decimal rounding.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    volatile double a = 0x1.0000001p+0;          /* 1 + 2^-28 */
    volatile double c = -0x1.0000002p+0;         /* -(1 + 2^-27) */
    double separate = a * a + c;                 /* a*a is rounded first */
    double fused = fma(a, a, c);                 /* rounded once, at the end */
    printf("a*a + c    = %a\\n", separate);
    printf("fma(a,a,c) = %a\\n", fused);

    volatile double x = 0.1, y = 10.0;
    double p = x * y;
    printf("\\n0.1 * 10 = %a (rounded)\\n", p);
    printf("rounding error of that product: fma(0.1, 10, -p) = %a = %g\\n", fma(x, y, -p), fma(x, y, -p));
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'The compiler may fuse for you', text: 'C17 6.5 p8 lets a compiler **contract** `a*b + c` into one fused operation (controlled by `#pragma STDC FP_CONTRACT`, which gcc ignores). gcc does this only in GNU mode: compiled with `-std=gnu17 -O2 -march=haswell` on an FMA-capable CPU, the `a*a + c` line above printed `0x1p-56` too, while with `-std=c17` (which implies `-ffp-contract=off`) it printed `0x0p+0`. On the plain x86-64 baseline there is no FMA instruction, `FP_FAST_FMA` is not defined, and glibc computes `fma` in software, so it is correct but slower than `a*b + c`.' },
      { t: 'example', id: 'functions/fdim-fmin-fma-2', edge: true, title: 'fdim, fmin and NaN, signed zeros, and the error cases', explain: '`fdim(5, 3)` is 2 and `fdim(3, 5)` is 0: a difference that never goes negative. `fmin` ignores a single NaN in either position and returns 2, while the hand-written `a < b ? a : b` returns 2 or `nan` depending on the order, because every comparison with NaN is false. Two NaNs give NaN. For zeros glibc returns `-0` from both `fmin(0.0, -0.0)` and `fmin(-0.0, 0.0)`; C17 does not require that. `fdim(DBL_MAX, -DBL_MAX)` overflows to `inf` with `ERANGE`, `fdim(inf, inf)` is 0, and `fma(inf, 0, 1)` is NaN with `FE_INVALID`.',
        code: `#include <stdio.h>
#include <math.h>
#include <float.h>
#include <errno.h>
#include <fenv.h>

int main(void)
{
    const double p[][2] = { { 5, 3 }, { 3, 5 }, { -2, -7 } };
    for (int i = 0; i < 3; i++)
        printf("fdim(%g, %g) = %g, fmin = %g, fmax = %g\\n", p[i][0], p[i][1],
               fdim(p[i][0], p[i][1]), fmin(p[i][0], p[i][1]), fmax(p[i][0], p[i][1]));

    volatile double n = NAN, two = 2.0;
    printf("fmin(NAN, 2) = %g, fmin(2, NAN) = %g\\n", fmin(n, two), fmin(two, n));
    printf("(NAN < 2 ? NAN : 2) = %g, (2 < NAN ? 2 : NAN) = %g\\n", n < two ? n : two, two < n ? two : n);
    printf("fmin(NAN, NAN) is NaN: %d\\n", isnan(fmin(n, n)) != 0);
    printf("fmin(0.0, -0.0) = %g, fmin(-0.0, 0.0) = %g\\n", fmin(0.0, -0.0), fmin(-0.0, 0.0));

    volatile double big = DBL_MAX;
    errno = 0;
    double r = fdim(big, -big);
    printf("fdim(DBL_MAX, -DBL_MAX) = %g, errno == ERANGE: %d\\n", r, errno == ERANGE);
    printf("fdim(INFINITY, INFINITY) = %g\\n", fdim(INFINITY, INFINITY));
    feclearexcept(FE_ALL_EXCEPT);
    r = fma(INFINITY, 0.0 * two, 1.0);
    printf("fma(inf, 0, 1) is NaN: %d, FE_INVALID %s\\n", isnan(r) != 0, fetestexcept(FE_INVALID) ? "set" : "clear");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Assuming `a*b + c` and `fma(a, b, c)` always agree**: they differ whenever the product is inexact and the sum cancels.',
        '**Assuming `a*b + c` is never fused**: in GNU mode with FMA hardware gcc may fuse it. Write `fma` when you need fusion, and use `-std=c17` or `-ffp-contract=off` when you need it not to happen.',
        '**Using `fmin` to propagate errors**: it hides NaN. Check with `isnan` if a NaN must not be lost.',
        '**`fdim` for the absolute difference**: `fdim(3, 5)` is 0, not 2. Use `fabs(x - y)`.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23 adds `fmaximum`, `fminimum`, `fmaximum_num`, `fminimum_num`, `fmaximum_mag` and `fminimum_mag` with precisely defined NaN and signed-zero behaviour, and narrowing operations such as `ffma` and `fadd`.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:math-misc|fmax]]; [[fn:fabs|fabs]]; [[float-precision]]; [[fn:fp-classify]].' },
    ],
  },
  {
    slug: 'gamma-erf-cbrt',
    name: 'cbrt, erf, erfc, lgamma, tgamma',
    summary: 'Cube root (also of negatives), the error function used for normal-distribution probabilities, and the gamma function that extends n! to real numbers.',
    facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double tgamma(double x)`'], ['Returns', '`cbrt`: ∛x; `erf` in [-1, 1], `erfc` = 1 − erf; `tgamma`: Γ(x); `lgamma`: ln|Γ(x)|'], ['Errors', '`tgamma`: pole at 0 (±inf, `ERANGE`), domain at negative integers and -inf (NaN, `EDOM`), overflow (`ERANGE`); `lgamma`: pole at non-positive integers; `erfc`: underflow for large x (`ERANGE`); `erf`: may underflow for tiny x; `cbrt`: none'], ['Clause', 'C17 7.12.7.1, 7.12.8'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'How likely is a measurement more than 2 standard deviations from the mean? That probability is `erfc(2 / sqrt(2))`, and no combination of `exp` and `log` gives it. How many ways can 200 items be arranged? 200! overflows a double, but its logarithm `lgamma(201)` does not. And the cube root of -27 is -3, yet `pow(-27, 1.0/3)` is NaN because `1.0/3` is not exactly a third and a negative base needs an integer exponent ([[fn:pow]]). These functions cover such cases accurately.' },
      { t: 'code', code: 'double cbrt(double x);     /* cube root, defined for negative x */\ndouble erf(double x);      /* (2/sqrt(pi)) * integral of e^(-t^2) from 0 to x */\ndouble erfc(double x);     /* 1 - erf(x), accurate when erf(x) is close to 1 */\ndouble tgamma(double x);   /* gamma function: tgamma(n) = (n-1)! */\ndouble lgamma(double x);   /* ln(|gamma(x)|) */\n/* cbrtf, erff, erfcl, tgammaf, lgammal, ... */' },
      { t: 'table', head: ['Call', 'Value', 'Meaning'], rows: [
        ['`cbrt(-27)`', '-3', '`pow(-27, 1.0/3)` is NaN'],
        ['`tgamma(5)`', '24', '4!'],
        ['`tgamma(0.5)`', '1.772453850905516', '√π'],
        ['`tgamma(171)`, `tgamma(172)`', '7.25742e+306, inf', '170! is the largest factorial in a double'],
        ['`lgamma(1000)`', '5905.220423', 'ln(999!)'],
        ['`erfc(10)`', '2.08849e-45', '`1 - erf(10)` is 0'],
      ] },
      { t: 'example', id: 'functions/gamma-erf-cbrt-1', title: 'cbrt, gamma as factorial, and erf against erfc', explain: '`cbrt(-27)` is -3 while `pow(-27, 1.0/3)` is NaN (printed `-nan`). `tgamma(n)` reproduces (n−1)! for 1 to 6, and `tgamma(0.5)` equals √π to all 16 printed digits. `tgamma(171)` = 170! is 7.25742e+306; `tgamma(172)` overflows to `inf`, while `lgamma` keeps going: ln(999!) = 5905.220423. In the erf table `erfc(x)` and `1 - erf(x)` agree for small x, but at x = 2 they differ from the 15th digit and at x = 5 already from the 6th (1.5374597944280351e-12 against 1.5374368445009168e-12). `erfc(10)` is 2.08849e-45 where `1 - erf(10)` is exactly 0.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double PI = acos(-1.0);
    printf("cbrt(27) = %g, cbrt(-27) = %g, pow(-27, 1.0/3) = %g\\n", cbrt(27.0), cbrt(-27.0), pow(-27.0, 1.0 / 3));
    for (int n = 1; n <= 6; n++)
        printf("tgamma(%d) = %-5g = %d!\\n", n, tgamma(n), n - 1);
    printf("tgamma(0.5) = %.15f, sqrt(pi) = %.15f\\n", tgamma(0.5), sqrt(PI));
    printf("lgamma(171) = %.6f, tgamma(171) = %g, tgamma(172) = %g\\n", lgamma(171.0), tgamma(171.0), tgamma(172.0));
    printf("lgamma(1000) = %.6f (log of 999!)\\n", lgamma(1000.0));

    const double xs[] = { 0.0, 0.5, 1.0, 2.0, 5.0 };
    printf("\\n%4s %20s %22s %22s\\n", "x", "erf(x)", "erfc(x)", "1 - erf(x)");
    for (int i = 0; i < 5; i++)
        printf("%4g %20.17f %22.17g %22.17g\\n", xs[i], erf(xs[i]), erfc(xs[i]), 1 - erf(xs[i]));
    printf("erfc(10) = %g, 1 - erf(10) = %g\\n", erfc(10.0), 1 - erf(10.0));
    return 0;
}
` },
      { t: 'example', id: 'functions/gamma-erf-cbrt-2', edge: true, title: 'Poles, domain errors and overflow in tgamma, lgamma and erfc', explain: '`tgamma(172)` overflows (`inf`, `ERANGE`). At zero Γ has a pole, and the sign of zero picks the sign of the infinity: `tgamma(+0)` is `inf`, `tgamma(-0)` is `-inf`, both `ERANGE`. At -1 (and every negative integer) glibc reports a domain error: NaN, `EDOM`. Between the poles Γ is finite again: `tgamma(-1.5)` is 2.36327. `lgamma` returns `inf` with `ERANGE` at 0 and -1, and ln|Γ(-1.5)| = 0.860047. `tgamma(-INFINITY)` is a domain error, `erf(INFINITY)` is 1, and `erfc(30)` underflows to 0 with `ERANGE`.',
        code: `#include <stdio.h>
#include <math.h>
#include <errno.h>

static void show(const char *what, double r)
{
    printf("%-14s = %-8g errno: %s\\n", what, r,
           errno == EDOM ? "EDOM" : errno == ERANGE ? "ERANGE" : "0");
    errno = 0;
}

int main(void)
{
    volatile double z = 0.0;
    errno = 0;
    show("tgamma(172)", tgamma(172 + z));
    show("tgamma(+0)", tgamma(z));
    show("tgamma(-0)", tgamma(-z));
    show("tgamma(-1)", tgamma(-1 + z));
    show("tgamma(-1.5)", tgamma(-1.5 + z));
    show("lgamma(0)", lgamma(z));
    show("lgamma(-1)", lgamma(-1 + z));
    show("lgamma(-1.5)", lgamma(-1.5 + z));
    show("tgamma(-INF)", tgamma(-INFINITY + z));
    show("erf(INF)", erf(INFINITY + z));
    show("erfc(30)", erfc(30 + z));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`pow(x, 1.0/3)` for a cube root**: NaN for negative x and not correctly rounded. Use `cbrt`.',
        '**`tgamma(n)` for n!**: it is (n−1)!. n! is `tgamma(n + 1)`.',
        '**Computing binomial coefficients with `tgamma`**: it overflows above 171. Use `exp(lgamma(n+1) - lgamma(k+1) - lgamma(n-k+1))` and round.',
        '**`1 - erf(x)` for tail probabilities**: use `erfc(x)`.',
        '**Using `signgam`** to get the sign of Γ after `lgamma`: it is POSIX, not C17, and not thread-safe.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:sqrt|sqrt]]; [[fn:pow|pow]]; [[fn:exp-log-family|exp, log1p]]; [[fn:fp-classify]] for the error model.' },
    ],
  },
];
