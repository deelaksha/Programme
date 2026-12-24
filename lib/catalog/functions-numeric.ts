import type { CatalogItem } from './types';

/**
 * Grouped reference cards that complete the numeric headers of the C17 library inventory:
 * <complex.h>, <fenv.h>, <float.h>, <inttypes.h>, <errno.h>, <limits.h> and <stdatomic.h>.
 * Cards that already exist (complex-functions, fenv-functions, atomic-operations, strtol-strtod, sqrt)
 * are linked, not repeated. Platform for every observed value: x86-64 Linux, gcc 13.3, glibc 2.39, LP64, IEEE 754.
 */
export const NUMERIC_GROUP_ITEMS: CatalogItem[] = [
  // ───── <complex.h> ─────
  {
    slug: 'complex-construction',
    name: 'complex, I, CMPLX, carg, conj, cproj',
    summary: 'Build a complex value, take its angle, mirror it and map infinities onto one point: the basic tools of `<complex.h>`.',
    facts: [['Header', '[[hdr:complex-h]] (conditional: `__STDC_NO_COMPLEX__`)'], ['Signature', '`double complex CMPLX(double x, double y)`'], ['Returns', '`carg`: double in [-π, +π]; `conj`, `cproj`: double complex'], ['Since', 'C99 (`CMPLX`: C11)'], ['Standard', 'C17 7.3.1, 7.3.9.1, 7.3.9.3 to 7.3.9.5'], ['Link with', '`-lm`']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'You want the number 1 + ∞i, say as the result of a limit. The obvious spelling `1.0 + INFINITY * I` does not give it: the real part comes out as NaN. Why, and what should you write instead? This card covers how a complex value is made and the small functions that look at its shape. Reading the parts (`creal`, `cimag`) and the magnitude (`cabs`) is on [[fn:complex-functions|creal, cimag, cabs, csqrt]].' },
      { t: 'sub', text: 'The names' },
      { t: 'code', code: '#include <complex.h>\ndouble complex z;                 /* complex expands to _Complex */\nz = 3.0 + 4.0 * I;                /* I expands to _Complex_I: the value 0 + 1i */\nz = CMPLX(3.0, 4.0);              /* C11: real part 3, imaginary part 4, exactly */\ndouble carg(double complex z);    /* angle, in radians */\ndouble complex conj(double complex z);   /* a - bi */\ndouble complex cproj(double complex z);  /* projection onto the Riemann sphere */' },
      { t: 'table', head: ['Name', 'Kind', 'What it gives for 3 + 4i', 'Clause'], rows: [
        ['`complex`', 'macro for the keyword [[kw:complex|_Complex]]', '`double complex` is the type', 'C17 7.3.1'],
        ['`I`', 'macro, a constant of type `const float _Complex`', 'the imaginary unit, so `4.0 * I` is 4i', 'C17 7.3.1'],
        ['`CMPLX(x, y)`', 'macro (also `CMPLXF`, `CMPLXL`)', 'x + yi with `x` and `y` stored unchanged', 'C17 7.3.9.3'],
        ['`carg(z)`', 'function', '0.9273 (the angle `atan2(4, 3)`)', 'C17 7.3.9.1'],
        ['`conj(z)`', 'function', '3 - 4i', 'C17 7.3.9.4'],
        ['`cproj(z)`', 'function', '3 + 4i (finite values are unchanged)', 'C17 7.3.9.5'],
      ] },
      { t: 'p', text: 'Every function also exists with an `f` suffix for `float complex` and an `l` suffix for `long double complex` (`cargf`, `conjl`, ...). `<complex.h>` is optional since C11: an implementation that defines `__STDC_NO_COMPLEX__` need not provide it. gcc with glibc provides it.' },
      { t: 'sub', text: 'Why CMPLX exists' },
      { t: 'p', text: '`x + y * I` is ordinary arithmetic. `y * I` multiplies a real by the complex value 0 + 1i, which needs the product `y * 0` for the real part. When `y` is infinite, ∞ × 0 is NaN, and that NaN then poisons the sum. The same happens if `y` is a NaN or if `x` is `-0.0` (`-0.0 + 0.0` is `+0.0`). `CMPLX(x, y)` does no arithmetic at all: it places `x` and `y` in the two halves of the value, so infinities, NaNs and signed zeros arrive intact.' },
      { t: 'example', id: 'numeric/complex-construction-1', title: 'Building values, angles, conjugates and projections', explain: '`3.0 + 4.0 * I` is fine for finite parts: `conj` flips the sign of the imaginary part to give 3 - 4i, and `carg` is 0.9273 rad. For -1 the angle is π, but with the imaginary part `-0.0` it is -π: the sign of zero picks the side of the cut along the negative real axis. `1.0 + INFINITY * I` comes out with a NaN real part (glibc prints it as `-nan`; the sign of a NaN carries no meaning), while `CMPLX(1.0, INFINITY)` keeps 1. `cproj` maps every value with an infinite part to the single point ∞ + 0i, and leaves 3 + 4i alone.',
        code: `#include <stdio.h>
#include <complex.h>
#include <math.h>

static void show(const char *label, double complex z)
{
    printf("%-22s %g %+gi\\n", label, creal(z), cimag(z));
}

int main(void)
{
    double complex z = 3.0 + 4.0 * I;
    show("z = 3 + 4*I", z);
    show("conj(z)", conj(z));
    printf("%-22s %.4f rad\\n", "carg(z)", carg(z));
    printf("%-22s %.4f rad\\n", "carg(-1 + 0i)", carg(CMPLX(-1.0, 0.0)));
    printf("%-22s %.4f rad\\n", "carg(-1 - 0i)", carg(CMPLX(-1.0, -0.0)));

    /* building a value whose imaginary part is infinite */
    double complex a = 1.0 + INFINITY * I;
    double complex b = CMPLX(1.0, INFINITY);
    show("1.0 + INFINITY*I", a);
    show("CMPLX(1.0, INFINITY)", b);

    show("cproj(CMPLX(1, INF))", cproj(b));
    show("cproj(z)", cproj(z));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case: which side of the cut' },
      { t: 'p', text: '`carg` returns values in [-π, +π]. On the negative real axis both ends are possible, and C17 Annex G (in effect when `__STDC_IEC_559_COMPLEX__` is defined, as with glibc) chooses by the sign of the imaginary zero: `carg(CMPLX(-1.0, 0.0))` is +π and `carg(CMPLX(-1.0, -0.0))` is -π. Writing `-1.0 - 0.0 * I` does not give the second value reliably, which is another reason to use `CMPLX`.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`x + y * I` with a non-finite `y`**: produces a NaN real part. Use `CMPLX(x, y)`.',
        '**Computing the angle by hand with `atan(cimag(z) / creal(z))`**: that loses the quadrant and divides by zero on the imaginary axis. `carg(z)` (or `atan2(cimag(z), creal(z))`) gets every quadrant right.',
        '**Expecting `cproj` to normalise or shrink a value**: it changes only values with an infinite part; everything else is returned as is.',
        '**Naming a variable `I`**: `I` is a macro once `<complex.h>` is included, so `int I = 0;` no longer compiles.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The exponential and power functions are on [[fn:complex-exp-log|cexp, clog, cpow]], the trigonometric families on [[fn:complex-trig|csin, ccos, ...]]. Infinity and NaN in real arithmetic: [[inf-nan]].' },
    ],
  },
  {
    slug: 'complex-exp-log',
    name: 'cexp, clog, cpow',
    summary: 'Complex exponential, natural logarithm and power: where `log(-1)` has an answer, and why that answer depends on a branch cut.',
    facts: [['Header', '[[hdr:complex-h]] (conditional: `__STDC_NO_COMPLEX__`)'], ['Signature', '`double complex cpow(double complex x, double complex y)`'], ['Returns', 'double complex; `clog` has imaginary part in [-π, +π]'], ['Since', 'C99'], ['Standard', 'C17 7.3.7.1, 7.3.7.2, 7.3.8.2; branch cuts 7.3.3'], ['Link with', '`-lm`']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: '`log(-1.0)` from `<math.h>` is a domain error and returns NaN. In the complex numbers it has an answer, πi, because e^(πi) = -1. But e^(-πi) is also -1, and so is e^(3πi). Which one does `clog` return, and how do you get the other side? The answer is the **principal value** and its **branch cut**.' },
      { t: 'code', code: 'double complex cexp(double complex z);                    /* e^z */\ndouble complex clog(double complex z);                    /* natural log, principal value */\ndouble complex cpow(double complex x, double complex y);  /* x^y, computed like cexp(y * clog(x)) */' },
      { t: 'table', head: ['Function', 'Formula for z = a + bi', 'Branch cut', 'Range of the result'], rows: [
        ['`cexp(z)`', 'e^a × (cos b + i sin b)', 'none', 'any complex value except 0'],
        ['`clog(z)`', 'ln|z| + i × carg(z)', 'negative real axis', 'imaginary part in [-π, +π]'],
        ['`cpow(x, y)`', 'e^(y × clog(x))', 'negative real axis, for `x`', 'principal value'],
      ] },
      { t: 'p', text: 'A **branch cut** is a line where a function jumps: just above the negative real axis `clog` has imaginary part close to +π, just below it close to -π. C17 7.3.3 fixes where the cuts are. On the cut itself, Annex G uses the sign of the zero imaginary part to decide, exactly like [[fn:complex-construction|carg]].' },
      { t: 'example', id: 'numeric/complex-exp-log-1', title: 'Euler, a logarithm of -1, and powers', explain: '`cexp(i*pi)` gives -1 (its tiny imaginary part, about 1.2e-16, prints as `+0.000000` at 6 decimals) because `pi` is only the nearest double to π. `clog(-1)` is +πi from above the cut and -πi from below it. `cexp(clog(z))` gives `z` back. `cpow(I, I)` is the real number e^(-π/2) = 0.207880. `cpow(-8, 1/3)` is **not** -2: the principal cube root of -8 is 1 + 1.732051i, while the real function `cbrt(-8.0)` gives -2.',
        code: `#include <stdio.h>
#include <complex.h>
#include <math.h>

static void show(const char *label, double complex z)
{
    printf("%-26s %9.6f %+9.6fi\\n", label, creal(z), cimag(z));
}

int main(void)
{
    const double pi = acos(-1.0);

    show("cexp(i*pi)", cexp(CMPLX(0.0, pi)));
    show("clog(-1 + 0i)", clog(CMPLX(-1.0, 0.0)));
    show("clog(-1 - 0i)", clog(CMPLX(-1.0, -0.0)));
    show("cexp(clog(2 + 3i))", cexp(clog(CMPLX(2.0, 3.0))));
    show("cpow(i, i)", cpow(I, I));
    show("cpow(-8, 1.0/3)", cpow(CMPLX(-8.0, 0.0), 1.0 / 3.0));
    printf("%-26s %9.6f\\n", "cbrt(-8) (real)", cbrt(-8.0));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`clog(0)` is a pole: with glibc it returns -∞ + 0i and raises the divide-by-zero floating-point exception (Annex G.6.3.2). `cpow(0, y)` has no single value for every `y`; C17 sets no accuracy requirement for `cpow`, even for integer powers, so `cpow(z, 2)` is not required to equal `z * z` bit for bit.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using `cpow` to take real roots of negative numbers**: it returns the principal complex root. For a real cube root use `cbrt` ([[fn:pow]] covers the real functions).',
        '**Comparing `cexp(I * pi)` with -1 using `==`**: the imaginary part is about 1e-16, not 0 ([[float-comparison]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'Real `exp`, `log` and `pow`: [[fn:pow]] and [[fn:math-misc]]. `csqrt` is on [[fn:complex-functions]]. The trigonometric functions are built from these: [[fn:complex-trig]].' },
    ],
  },
  {
    slug: 'complex-trig',
    name: 'csin, ccos, ctan, casin, cacos, catan, csinh, ccosh, ctanh, casinh, cacosh, catanh',
    summary: 'The twelve complex trigonometric and hyperbolic functions: they agree with `<math.h>` on the real line and give answers where the real versions return NaN.',
    facts: [['Header', '[[hdr:complex-h]] (conditional: `__STDC_NO_COMPLEX__`)'], ['Signature', '`double complex casin(double complex z)`'], ['Returns', 'double complex, principal value'], ['Since', 'C99'], ['Standard', 'C17 7.3.5 (trigonometric), 7.3.6 (hyperbolic)'], ['Link with', '`-lm`']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'What angle has a sine of 2? With real numbers none, so `asin(2.0)` is NaN. With complex numbers there is one: `casin(2)` is about π/2 + 1.317i, and `csin` of that is 2 again. The complex versions are needed in signal processing, conformal maps and any formula whose intermediate values leave the real domain.' },
      { t: 'code', code: 'double complex csin(double complex z);   double complex casin(double complex z);\ndouble complex ccos(double complex z);   double complex cacos(double complex z);\ndouble complex ctan(double complex z);   double complex catan(double complex z);\ndouble complex csinh(double complex z);  double complex casinh(double complex z);\ndouble complex ccosh(double complex z);  double complex cacosh(double complex z);\ndouble complex ctanh(double complex z);  double complex catanh(double complex z);' },
      { t: 'p', text: 'The direct functions (`csin`, `ccos`, `ctan`, `csinh`, `ccosh`, `ctanh`) are defined everywhere and have no cuts. The inverses are multi-valued, so each returns a principal value and has branch cuts (C17 7.3.5, 7.3.6):' },
      { t: 'table', head: ['Inverse', 'Branch cuts', 'Range of the principal value'], rows: [
        ['`casin`', 'real axis outside [-1, +1]', 'real part in [-π/2, +π/2]'],
        ['`cacos`', 'real axis outside [-1, +1]', 'real part in [0, π]'],
        ['`catan`', 'imaginary axis outside [-i, +i]', 'real part in [-π/2, +π/2]'],
        ['`casinh`', 'imaginary axis outside [-i, +i]', 'imaginary part in [-iπ/2, +iπ/2]'],
        ['`cacosh`', 'real axis below +1', 'real part ≥ 0, imaginary part in [-iπ, +iπ]'],
        ['`catanh`', 'real axis outside [-1, +1]', 'imaginary part in [-iπ/2, +iπ/2]'],
      ] },
      { t: 'p', text: 'Trigonometric and hyperbolic functions are the same functions turned by 90 degrees: `ccos(i*y)` equals `cosh(y)`, and `csin(i*y)` equals `i*sinh(y)`.' },
      { t: 'example', id: 'numeric/complex-trig-1', title: 'Real agreement, the sine of 2, and the hyperbolic link', explain: 'On the real axis `csin(0.5)` matches `sin(0.5)` = 0.479426. `asin(2.0)` is NaN, but `casin(2 + 0i)` is 1.570796 + 1.316958i, and with `-0.0` as imaginary part the other side of the cut gives the conjugate. `csin(casin(2))` returns 2. `ccos(1.5i)` equals `cosh(1.5)` = 2.352410; its imaginary part is a negative zero, printed `-0.000000`. `cacosh(0.5)` (below the cut start at 1) is π/3 i, and `catanh(2)` is 0.549306 + π/2 i; applying `ctanh` gives 2 back.',
        code: `#include <stdio.h>
#include <complex.h>
#include <math.h>

static void show(const char *label, double complex z)
{
    printf("%-18s %9.6f %+9.6fi\\n", label, creal(z), cimag(z));
}

int main(void)
{
    /* on the real axis they agree with <math.h> */
    show("csin(0.5)", csin(CMPLX(0.5, 0.0)));
    printf("%-18s %9.6f\\n", "sin(0.5)", sin(0.5));

    /* outside the real domain the real function gives NaN, the complex one an answer */
    printf("%-18s %9.6f\\n", "asin(2.0)", asin(2.0));
    show("casin(2 + 0i)", casin(CMPLX(2.0, 0.0)));
    show("casin(2 - 0i)", casin(CMPLX(2.0, -0.0)));
    show("csin(casin(2))", csin(casin(CMPLX(2.0, 0.0))));

    /* trig of an imaginary argument is hyperbolic */
    show("ccos(1.5i)", ccos(CMPLX(0.0, 1.5)));
    printf("%-18s %9.6f\\n", "cosh(1.5)", cosh(1.5));

    show("cacosh(0.5)", cacosh(CMPLX(0.5, 0.0)));
    show("catanh(2)", catanh(CMPLX(2.0, 0.0)));
    show("ctanh(catanh(2))", ctanh(catanh(CMPLX(2.0, 0.0))));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`catanh(1)` is a pole: the result is +∞ + 0i with a divide-by-zero exception (C17 G.6.2.3). Values exactly on a cut, like `casin(2 + 0i)` and `casin(2 - 0i)` above, are where the sign of zero matters; a computed imaginary part that happens to be `-0.0` silently selects the other branch.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Expecting `cacos(ccos(z)) == z`**: true only when `z` is in the principal range; otherwise you get an equivalent angle.',
        '**Passing a `double` and expecting a `double` back**: the argument converts to complex and the result is complex; take `creal` if you need the real part.',
        '**Forgetting `-lm`**: the complex functions live in the maths library.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The real versions: [[fn:math-misc|sin, cos, log]]. Building complex arguments safely: [[fn:complex-construction]]. The exponential they are made of: [[fn:complex-exp-log]].' },
    ],
  },

  // ───── <fenv.h> ─────
  {
    slug: 'fenv-environment',
    name: 'fenv_t, fexcept_t, feraiseexcept, fegetexceptflag, fesetexceptflag, fegetenv, feholdexcept, fesetenv, feupdateenv, FE_DIVBYZERO, FE_OVERFLOW, FE_TONEAREST',
    summary: 'Save, hide and restore the floating-point status flags and modes, so a function can do risky arithmetic without leaving traces for its caller.',
    facts: [['Header', '[[hdr:fenv-h]]'], ['Type', '`fenv_t` (whole environment), `fexcept_t` (flag state)'], ['Signature', '`int feholdexcept(fenv_t *envp)`'], ['Returns', '0 on success, nonzero on failure (all functions)'], ['Since', 'C99'], ['Standard', 'C17 7.6.1 (pragma), 7.6.2, 7.6.4']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'Your function computes `1 / x` and handles `x == 0` itself. The caller later checks `fetestexcept(FE_DIVBYZERO)` to see whether **its** code divided by zero, and finds the flag set by your helper. How does a function do floating-point work without changing the flags its caller can see? [[fn:fenv-functions|feclearexcept, fetestexcept, fegetround, fesetround]] read and clear flags; this card covers saving and restoring them.' },
      { t: 'code', code: 'int feraiseexcept(int excepts);                           /* raise, as an operation would */\nint fegetexceptflag(fexcept_t *flagp, int excepts);       /* save some flags */\nint fesetexceptflag(const fexcept_t *flagp, int excepts); /* restore them, without trapping */\nint fegetenv(fenv_t *envp);                               /* save flags and modes */\nint fesetenv(const fenv_t *envp);                         /* install a saved environment */\nint feholdexcept(fenv_t *envp);                           /* save, clear flags, non-stop mode */\nint feupdateenv(const fenv_t *envp);                      /* install, then re-raise current flags */' },
      { t: 'table', head: ['Name', 'Kind', 'Meaning'], rows: [
        ['`fenv_t`', 'type', 'the entire floating-point environment: status flags plus control modes (rounding, traps)'],
        ['`fexcept_t`', 'type', 'the state of the status flags only'],
        ['`FE_DIVBYZERO`, `FE_OVERFLOW`', 'macros, `int` bit values', 'one per exception, defined only if supported (also `FE_INEXACT`, `FE_INVALID`, `FE_UNDERFLOW`)'],
        ['`FE_TONEAREST`', 'macro', 'the default rounding mode, defined only if supported (also `FE_UPWARD`, `FE_DOWNWARD`, `FE_TOWARDZERO`)'],
        ['`FE_DFL_ENV`', 'macro', 'pointer to the environment at program start, usable with `fesetenv`'],
        ['`feholdexcept` + `feupdateenv`', 'pair', 'the standard way to hide spurious exceptions: hold, compute, clear what you handled, update'],
      ] },
      { t: 'sub', text: '#pragma STDC FENV_ACCESS ON' },
      { t: 'p', text: 'C17 7.6.1 says a program that tests flags or changes modes must have `#pragma STDC FENV_ACCESS ON` in effect; otherwise the compiler may assume the default environment, move operations around, or compute them at compile time. **gcc does not implement this pragma.** With gcc 13.3 here, `-Wall` reports `warning: ignoring \'#pragma STDC FENV_ACCESS\' [-Wunknown-pragmas]`, and without `-Wall` it is ignored silently. The examples therefore leave it out and use `volatile` operands **and** results so that each operation happens at run time, in program order.' },
      { t: 'example', id: 'numeric/fenv-environment-1', title: 'Saving flags and hiding a handled division by zero', explain: '`DBL_MAX * 2` raises overflow and inexact. `fegetexceptflag` saves the overflow flag, then all flags are cleared. `safe_recip(0.0)` divides by zero inside `feholdexcept`/`feupdateenv`, clears the flag it handled, and returns 0: afterwards no flag is set. `safe_recip(3.0)` raises inexact (1/3 is not exact), which `feupdateenv` passes on to the caller. `fesetexceptflag` puts the saved overflow flag back, `feraiseexcept` sets divbyzero, and the `fegetenv`/`fesetenv` round trip restores all three after they were cleared. The rounding mode is `FE_TONEAREST`. The output was the same at `-O0` and `-O2`.',
        code: `#include <stdio.h>
#include <fenv.h>
#include <float.h>

/* gcc ignores #pragma STDC FENV_ACCESS ON; volatile keeps the operations at run time */

static void flags(const char *when)
{
    printf("%-34s divbyzero=%d overflow=%d inexact=%d\\n", when,
           fetestexcept(FE_DIVBYZERO) != 0, fetestexcept(FE_OVERFLOW) != 0,
           fetestexcept(FE_INEXACT) != 0);
}

/* computes 1/x but hides a division by zero from its caller */
static double safe_recip(double x)
{
    fenv_t saved;
    feholdexcept(&saved);              /* save everything, clear the flags */
    volatile double one = 1.0, vx = x;
    volatile double r = one / vx;
    if (fetestexcept(FE_DIVBYZERO))
        r = 0.0;                       /* our own convention */
    feclearexcept(FE_DIVBYZERO);       /* do not report it */
    feupdateenv(&saved);               /* restore, then re-raise what is still set */
    return r;
}

int main(void)
{
    feclearexcept(FE_ALL_EXCEPT);

    volatile double big = DBL_MAX;
    volatile double r = big * 2.0;     /* overflow (and inexact) */
    (void)r;
    flags("after DBL_MAX * 2");

    fexcept_t ov;
    fegetexceptflag(&ov, FE_OVERFLOW); /* remember just the overflow flag */
    feclearexcept(FE_ALL_EXCEPT);
    flags("after feclearexcept");

    printf("safe_recip(0.0) = %g\\n", safe_recip(0.0));
    flags("after safe_recip(0.0)");
    printf("safe_recip(3.0) = %g\\n", safe_recip(3.0));
    flags("after safe_recip(3.0)");

    fesetexceptflag(&ov, FE_OVERFLOW); /* put the saved overflow flag back */
    flags("after fesetexceptflag");

    feraiseexcept(FE_DIVBYZERO);
    flags("after feraiseexcept(FE_DIVBYZERO)");

    fenv_t env;
    fegetenv(&env);
    feclearexcept(FE_ALL_EXCEPT);
    fesetenv(&env);
    flags("after fegetenv/clear/fesetenv");
    printf("rounding is to nearest: %s\\n", fegetround() == FE_TONEAREST ? "yes" : "no");
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case: what gcc may move without the pragma' },
      { t: 'p', text: 'In `safe_recip`, the quotient is stored in a `volatile double r`. With a plain `double r`, the program printed `safe_recip(0.0) = 0` at `-O0` but `inf` at `-O2`: gcc computed the division after `fetestexcept`, so the test saw no flag. Adding `-frounding-math` did not change that result. Making the result `volatile` gave the same output at both levels. This is the practical meaning of "gcc ignores FENV_ACCESS": keep every operation whose flags you test in `volatile` objects.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using `fesetenv` where you meant `feupdateenv`**: `fesetenv` discards the flags your code raised, including real problems; `feupdateenv` keeps them.',
        '**Treating `fexcept_t` as a bit mask**: its contents are unspecified. Only `fegetexceptflag` may fill it and only `fesetexceptflag` may use it, with a subset of the same `excepts`.',
        '**Using `FE_DIVBYZERO` and friends in `#if` without checking**: each is defined only if the implementation supports it; test with `#ifdef FE_DIVBYZERO`.',
        '**Assuming `feraiseexcept(FE_OVERFLOW)` raises only overflow**: C17 7.6.2.3 lets it raise inexact too (implementation-defined).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'Testing and clearing single flags, and the rounding mode: [[fn:fenv-functions]]. How results get rounded: [[ieee754]]. The limits that cause overflow: [[fn:float-limits]].' },
    ],
  },

  // ───── <float.h> ─────
  {
    slug: 'float-limits',
    name: 'FLT_RADIX, FLT_MANT_DIG, DBL_MANT_DIG, FLT_DIG, DBL_DIG, FLT_EPSILON, DBL_EPSILON, FLT_MAX, DBL_MAX, FLT_MIN, DBL_MIN, LDBL_MAX, FLT_EVAL_METHOD, DECIMAL_DIG',
    summary: 'The characteristics of `float`, `double` and `long double`: precision, the gap at 1.0, the largest value and the smallest normal one.',
    facts: [['Header', '[[hdr:float-h]]'], ['Type', 'macros; `*_EPSILON`, `*_MAX`, `*_MIN` have the floating type they describe'], ['Value', 'implementation-defined, with minimums in C17 5.2.4.2.2'], ['Since', 'C89 (`FLT_EVAL_METHOD`, `DECIMAL_DIG`: C99)'], ['Standard', 'C17 7.7, 5.2.4.2.2']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'How many decimal digits can a `double` hold? What is the smallest `double` greater than 1? Is `DBL_MIN` the smallest positive `double`? `<float.h>` answers these for the machine you compile on, instead of numbers remembered from somewhere else.' },
      { t: 'table', head: ['Macro', 'Meaning', 'C17 minimum', 'x86-64 gcc (observed)'], rows: [
        ['`FLT_RADIX`', 'base of the exponent', '2', '2'],
        ['`FLT_MANT_DIG`, `DBL_MANT_DIG`', 'digits (in base `FLT_RADIX`) in the significand', 'none given', '24, 53'],
        ['`FLT_DIG`, `DBL_DIG`', 'decimal digits that survive text → float → text', '6, 10', '6, 15'],
        ['`DECIMAL_DIG`', 'decimal digits needed to write any value of the widest type and read it back exactly', '10', '21'],
        ['`FLT_EPSILON`, `DBL_EPSILON`', 'gap between 1.0 and the next larger value', 'at most 1E-5, 1E-9', '`0x1p-23`, `0x1p-52`'],
        ['`FLT_MIN`, `DBL_MIN`', 'smallest positive **normal** value', 'at most 1E-37', '`0x1p-126`, `0x1p-1022`'],
        ['`FLT_MAX`, `DBL_MAX`, `LDBL_MAX`', 'largest finite value', 'at least 1E+37', '3.40282e+38, 1.79769e+308, 1.18973e+4932'],
        ['`FLT_EVAL_METHOD`', 'precision used for intermediate results', '-1, 0, 1, 2 or other', '0'],
      ] },
      { t: 'p', text: '`FLT_EVAL_METHOD` 0 means each operation is done in its own type; 1 means `float` and `double` are evaluated as `double`; 2 means everything is evaluated as `long double`; -1 means indeterminable. x86-64 uses SSE and gives 0; the same program compiled here with `-mfpmath=387` (the old x87 unit) prints 2. `LDBL_MAX` is so large because `long double` on x86-64 is the 80-bit x87 format (64-bit significand), which is also why `DECIMAL_DIG` is 21.' },
      { t: 'example', id: 'numeric/float-limits-1', title: 'Print the limits, then test what they mean', explain: 'On x86-64 with IEEE 754 `float` and `double`, `%a` shows the exact binary values: `DBL_EPSILON` is `0x1p-52` and `DBL_MIN` is `0x1p-1022`. `nextafter(1, 2) - 1` equals `DBL_EPSILON`, and adding half of it to 1.0 rounds back to 1.0. Near one million the gap is already about 1.16e-10. The smallest positive `double` is 4.94066e-324 (`0x0.0000000000001p-1022`), far below `DBL_MIN`, and `DBL_MIN / 2` is classified as subnormal.',
        code: `#include <stdio.h>
#include <float.h>
#include <math.h>

int main(void)
{
    printf("FLT_RADIX       %d\\n", FLT_RADIX);
    printf("FLT_MANT_DIG    %d   DBL_MANT_DIG %d\\n", FLT_MANT_DIG, DBL_MANT_DIG);
    printf("FLT_DIG         %d    DBL_DIG      %d   DECIMAL_DIG %d\\n", FLT_DIG, DBL_DIG, DECIMAL_DIG);
    printf("FLT_EVAL_METHOD %d\\n", FLT_EVAL_METHOD);
    printf("FLT_EPSILON     %g  = %a\\n", FLT_EPSILON, FLT_EPSILON);
    printf("DBL_EPSILON     %g  = %a\\n", DBL_EPSILON, DBL_EPSILON);
    printf("FLT_MIN         %g  = %a\\n", FLT_MIN, FLT_MIN);
    printf("DBL_MIN         %g  = %a\\n", DBL_MIN, DBL_MIN);
    printf("FLT_MAX         %g  = %a\\n", FLT_MAX, FLT_MAX);
    printf("DBL_MAX         %g  = %a\\n", DBL_MAX, DBL_MAX);
    printf("LDBL_MAX        %Lg\\n", LDBL_MAX);

    /* epsilon is the gap between 1.0 and the next double */
    printf("nextafter(1,2) - 1 == DBL_EPSILON: %d\\n", nextafter(1.0, 2.0) - 1.0 == DBL_EPSILON);
    printf("1.0 + DBL_EPSILON/2 == 1.0:        %d\\n", 1.0 + DBL_EPSILON / 2 == 1.0);
    /* the gap grows with the size of the number */
    printf("gap at 1e6:  %g\\n", nextafter(1e6, 2e6) - 1e6);

    /* DBL_MIN is the smallest NORMAL double; subnormals go below it */
    double tiny = nextafter(0.0, 1.0);
    printf("smallest positive double %g = %a\\n", tiny, tiny);
    printf("DBL_MIN / 2 is %s\\n", fpclassify(DBL_MIN / 2) == FP_SUBNORMAL ? "subnormal" : "something else");
    return 0;
}
` },
      { t: 'sub', text: 'Printing them' },
      { t: 'p', text: 'Use `%a` ([[fmt:a]]) to see a floating value exactly: `0x1p-52` is 2^-52 with no rounding. `%g` rounds to 6 significant digits, so `DBL_MAX` printed with `%g` and read back is **not** `DBL_MAX` (it overflows to infinity). To print a `double` so that reading it back gives the same value, use `%.17g` (17 is `DBL_DECIMAL_DIG`, C11).' },
      { t: 'sub', text: 'Boundary case: epsilon is not a tolerance' },
      { t: 'p', text: '`DBL_EPSILON` is the gap **at 1.0** only. The gap doubles at each power of two: at 1e6 it is about 1.16e-10, at 1e-6 about 2.1e-22. A test like `fabs(a - b) < DBL_EPSILON` is therefore far too strict for large numbers and meaningless for tiny ones; scale it, as in `fabs(a - b) <= DBL_EPSILON * fmax(fabs(a), fabs(b))` ([[float-comparison]]).' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using `DBL_MIN` as "most negative double"**: it is the smallest positive normal value. The most negative finite value is `-DBL_MAX`. (`INT_MIN` in [[fn:integer-limits|<limits.h>]] does mean most negative: the naming differs.)',
        '**Thinking nothing positive is smaller than `DBL_MIN`**: subnormals go down to about 4.9e-324, with fewer significant bits.',
        '**Reading `DBL_DIG` as "a double has 15 digits"**: 15 digits survive text → double → text; to round-trip a double through text you need 17.',
      ] },
      { t: 'p', text: 'C23: `DECIMAL_DIG` becomes obsolescent in favour of the per-type `FLT_DECIMAL_DIG`, `DBL_DECIMAL_DIG`, `LDBL_DECIMAL_DIG` (all available since C11), and new macros such as `DBL_NORM_MAX` and `DBL_TRUE_MIN` are added (`DBL_TRUE_MIN` is already in C11).' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'How the bits are laid out: [[ieee754]]. Why 0.1 + 0.2 is not 0.3: [[float-precision]]. Overflow and other exceptions: [[fn:fenv-environment]].' },
    ],
  },

  // ───── <inttypes.h> ─────
  {
    slug: 'inttypes-format-macros',
    name: 'PRId32, PRIu64, PRIx32, SCNd32',
    summary: 'Macros that hold the right `printf`/`scanf` conversion letters for the fixed-width types of `<stdint.h>`, so `int64_t` prints correctly on every platform.',
    facts: [['Header', '[[hdr:inttypes-h]] (includes [[hdr:stdint-h]])'], ['Type', 'macros expanding to string literals'], ['Value', 'glibc x86-64: `PRId32` is `"d"`, `PRIu64` is `"lu"`'], ['Since', 'C99'], ['Standard', 'C17 7.8.1']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'How do you print a `uint64_t`? On x86-64 Linux it is `unsigned long`, so `%lu`; on 64-bit Windows it is `unsigned long long`, so `%llu`. A wrong length modifier is undefined behaviour and gcc warns about it. `<inttypes.h>` defines a macro holding the correct letters for each fixed-width type, so one format string is right everywhere.' },
      { t: 'sub', text: 'How the macro fits into a format' },
      { t: 'p', text: '`PRId32` is a string literal such as `"d"`. Adjacent string literals are joined into one by the compiler ([[esc:string-concat]]), so `"t = %" PRId32 "\\n"` becomes `"t = %d\\n"` before the program runs. The `%` and any flags, width or precision stay **outside** the macro: `"%08" PRIx32`.' },
      { t: 'table', head: ['Pattern', 'Meaning', 'Example'], rows: [
        ['`PRI` + conversion + size', 'for printf', '`PRId32`, `PRIu64`, `PRIx32` (also `o`, `i`, `X`; sizes 8, 16, 32, 64)'],
        ['`SCN` + conversion + size', 'for scanf', '`SCNd32`, `SCNu64`, `SCNx16`'],
        ['`LEAST` / `FAST` in the middle', 'for `int_least32_t`, `int_fast32_t`', '`PRIdLEAST32`, `PRIuFAST64`'],
        ['`MAX` / `PTR` as size', 'for `intmax_t`, `intptr_t`', '`PRIdMAX`, `PRIxPTR`'],
      ] },
      { t: 'example', id: 'numeric/inttypes-format-macros-1', title: 'Printing and reading fixed-width integers', explain: 'Each format string is assembled from pieces at compile time. On this glibc x86-64 system `PRId32` is `"d"` and `PRIu64` is `"lu"`, which the program prints. `UINT64_MAX` prints as 18446744073709551615, `0x%08" PRIx32` gives `0xdeadbeef`, and `sscanf` with `SCNd32` reads 17 and -5 straight into `int32_t` objects.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int32_t  t = -40;
    uint64_t big = UINT64_MAX;
    uint32_t mask = 0xDEADBEEF;

    /* "%" PRId32 "\\n" is three string literals glued into one by the compiler */
    printf("t    = %" PRId32 "\\n", t);
    printf("big  = %" PRIu64 "\\n", big);
    printf("mask = 0x%08" PRIx32 "\\n", mask);
    printf("PRId32 expands to \\"%s\\", PRIu64 to \\"%s\\"\\n", PRId32, PRIu64);

    int32_t a, b;
    if (sscanf("17 -5", "%" SCNd32 " %" SCNd32, &a, &b) == 2)
        printf("read %" PRId32 " and %" PRId32 ", sum %" PRId32 "\\n", a, b, a + b);
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: 'For 8- and 16-bit types the `PRI` macros may be plain `"d"` because the argument is promoted to `int` anyway ([[default-argument-promotions]]), but the `SCN` macros must carry `hh` or `h`: `scanf` writes through the pointer and must know the exact size. That is why `SCNd8` is `"hhd"` while `PRId8` can be `"d"`.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Putting the macro inside the quotes**: `"%PRId32"` prints the letters `PRId32`. The macro must stand outside the literal.',
        '**Forgetting the `%`**: `"value " PRId32` has no conversion at all; write `"value %" PRId32`.',
        '**Using `%d` for `int32_t` "because it is int"**: true here, not guaranteed; the macro costs nothing.',
        '**Using the `PRI` macro with `scanf`**: use the `SCN` one; for small types they differ.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The types themselves: [[hdr:stdint-h]] and [[lesson:stdint]]. `%zu`, `%jd` and `%td` cover `size_t`, `intmax_t` and `ptrdiff_t` without macros: [[fmt:zu]], [[fmt:td-jd]]. Conversions with `intmax_t`: [[fn:intmax-functions]].' },
    ],
  },
  {
    slug: 'intmax-functions',
    name: 'imaxdiv_t, imaxabs, imaxdiv, strtoimax, strtoumax, wcstoimax, wcstoumax',
    summary: 'Absolute value, division and text conversion for `intmax_t` and `uintmax_t`, the widest integer types: the `strtol` family scaled up to the largest type.',
    facts: [['Header', '[[hdr:inttypes-h]]'], ['Signature', '`intmax_t strtoimax(const char *restrict nptr, char **restrict endptr, int base)`'], ['Returns', 'the value; on overflow `INTMAX_MAX`/`INTMAX_MIN` (or `UINTMAX_MAX`) and `errno = ERANGE`'], ['Since', 'C99'], ['Standard', 'C17 7.8.2.1 to 7.8.2.4']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'You read numbers that may be larger than `long` on some platform, or you write code generic over the widest integer. `intmax_t` is that widest signed type (64 bits here), and these functions are the `intmax_t` versions of [[fn:abs-llabs|llabs]], [[fn:div-ldiv-lldiv|lldiv]] and [[fn:strtoul-strtoll-strtoull|strtoll]].' },
      { t: 'code', code: 'intmax_t   imaxabs(intmax_t j);\nimaxdiv_t  imaxdiv(intmax_t numer, intmax_t denom);   /* struct { intmax_t quot, rem; } */\nintmax_t   strtoimax(const char *restrict nptr, char **restrict endptr, int base);\nuintmax_t  strtoumax(const char *restrict nptr, char **restrict endptr, int base);\nintmax_t   wcstoimax(const wchar_t *restrict nptr, wchar_t **restrict endptr, int base);\nuintmax_t  wcstoumax(const wchar_t *restrict nptr, wchar_t **restrict endptr, int base);' },
      { t: 'table', head: ['Function', 'Like', 'Notes'], rows: [
        ['`imaxabs(j)`', '`llabs`', 'undefined if `j == INTMAX_MIN` (the result does not fit)'],
        ['`imaxdiv(n, d)`', '`lldiv`', 'returns `imaxdiv_t` with `quot` truncated toward zero and `rem` with the sign of `n`'],
        ['`strtoimax(s, &end, base)`', '`strtoll`', 'skips leading space, optional sign, base 2..36 or 0 (auto: `0x`, `0`)'],
        ['`strtoumax(s, &end, base)`', '`strtoull`', 'accepts a `-` sign and negates in `uintmax_t`'],
        ['`wcstoimax`, `wcstoumax`', '`wcstoll`, `wcstoull`', 'same, for `wchar_t` strings'],
      ] },
      { t: 'sub', text: 'Checking a conversion properly' },
      { t: 'p', text: 'The return value alone cannot tell you whether the text was valid: 0 is both "the number zero" and "no digits", and `INTMAX_MAX` is both a real value and the clamped result of an overflow. Three checks together do it:' },
      { t: 'list', items: [
        '**No digits**: `endptr` is set to `nptr` itself, and the result is 0.',
        '**Out of range**: the result is clamped and `errno` is `ERANGE`. Set `errno = 0` before the call, because a success does not clear it ([[fn:errno-macros]]).',
        '**Trailing text**: `*endptr` points at the first character not used; for "whole string is a number" it must be `\\0`.',
      ] },
      { t: 'example', id: 'numeric/intmax-functions-1', title: 'A strict parser, division, and the wide versions', explain: '`parse_intmax` accepts "-1234" and "  42" (leading space is skipped), rejects "12abc" for trailing text, "abc" for having no digits, and the 20-digit number as out of range, where the clamped value is 9223372036854775807 (`INTMAX_MAX`, 64-bit here). `imaxdiv(-17, 5)` gives quotient -3 and remainder -2. `strtoumax("-1", 10)` returns 18446744073709551615 **without** `ERANGE`: the minus sign is legal and the value wraps. `wcstoimax` with base 0 reads `0x7f` as 127 and stops at `!`; `wcstoumax` reads `0777` as octal 511.',
        code: `#include <stdio.h>
#include <errno.h>
#include <inttypes.h>
#include <wchar.h>

/* returns 1 and stores the value only if the whole of s is one in-range number */
static int parse_intmax(const char *s, intmax_t *out)
{
    char *end;
    errno = 0;
    intmax_t v = strtoimax(s, &end, 10);
    if (end == s) {
        printf("%-24s no digits\\n", s);
        return 0;
    }
    if (errno == ERANGE) {
        printf("%-24s out of range, clamped to %" PRIdMAX "\\n", s, v);
        return 0;
    }
    if (*end != '\\0') {
        printf("%-24s trailing text \\"%s\\"\\n", s, end);
        return 0;
    }
    printf("%-24s ok: %" PRIdMAX "\\n", s, v);
    *out = v;
    return 1;
}

int main(void)
{
    intmax_t v;
    parse_intmax("-1234", &v);
    parse_intmax("  42", &v);
    parse_intmax("12abc", &v);
    parse_intmax("abc", &v);
    parse_intmax("99999999999999999999", &v);

    imaxdiv_t q = imaxdiv(-17, 5);
    printf("imaxdiv(-17, 5): quot %" PRIdMAX ", rem %" PRIdMAX "\\n", q.quot, q.rem);
    printf("imaxabs(-9) = %" PRIdMAX "\\n", imaxabs(-9));

    errno = 0;
    uintmax_t u = strtoumax("ff", NULL, 16);
    printf("strtoumax(\\"ff\\", 16) = %" PRIuMAX "\\n", u);
    u = strtoumax("-1", NULL, 10);
    printf("strtoumax(\\"-1\\", 10) = %" PRIuMAX " (errno %s)\\n", u, errno == ERANGE ? "ERANGE" : "0");

    wchar_t *wend;
    intmax_t w = wcstoimax(L"0x7f!", &wend, 0);
    printf("wcstoimax(L\\"0x7f!\\", base 0) = %" PRIdMAX ", stopped at '%lc'\\n", w, (wint_t)*wend);
    printf("wcstoumax(L\\"0777\\", base 0) = %" PRIuMAX "\\n", wcstoumax(L"0777", NULL, 0));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`"-9223372036854775808"` (`INTMAX_MIN` on this platform) converts without error, but passing that value to `imaxabs` is undefined because +9223372036854775808 does not fit in `intmax_t`. Likewise `imaxdiv(INTMAX_MIN, -1)` is undefined ([[signed-overflow]]).' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Checking `errno` without setting it to 0 first**: a value left over from an earlier failure looks like a new error.',
        '**Using `strtoumax` to reject negative input**: it accepts `-1` and returns `UINTMAX_MAX`. Check for a `-` yourself.',
        '**Passing `NULL` as `endptr` and then trusting the result**: you lose the only way to detect "no digits" and trailing garbage.',
        '**Printing `intmax_t` with `%ld`**: use `%jd` or `PRIdMAX` ([[fn:inttypes-format-macros]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The same checks for `long` and `double`: [[fn:strtol-strtod]]. Wide strings: [[fn:wide-strings]].' },
    ],
  },

  // ───── <errno.h> ─────
  {
    slug: 'errno-macros',
    name: 'errno, EDOM, EILSEQ, ERANGE',
    summary: 'The per-thread error number set by library functions, and the three error codes C itself defines: domain error, illegal byte sequence and range error.',
    facts: [['Header', '[[hdr:errno-h]]'], ['Type', '`errno`: modifiable lvalue of type `int`, thread-local'], ['Value', '`EDOM`, `EILSEQ`, `ERANGE`: distinct positive `int` constants (glibc: 33, 84, 34)'], ['Since', 'C89 (`EILSEQ`: C95; thread-local: C11)'], ['Standard', 'C17 7.5']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: '`strtol("99999999999999999999", ...)` returns `LONG_MAX`, a perfectly valid number. How do you know the text was out of range? Functions that cannot report failure in their return value store an error code in `errno`. C17 defines only three codes; POSIX adds many more (`ENOENT`, `EINVAL`, ...), which glibc provides in the same header.' },
      { t: 'table', head: ['Name', 'Meaning', 'Typical sources'], rows: [
        ['`errno`', 'a macro that expands to a modifiable `int` lvalue with thread storage duration; 0 at program start', 'any library function that documents it'],
        ['`EDOM`', 'domain error: the argument is outside where the maths is defined', '`sqrt(-1)`, `log(-1)`, `acos(2)` when `math_errhandling & MATH_ERRNO`'],
        ['`ERANGE`', 'range error: the result is too large (or too small) for the type', '`strtol`, `strtod`, `strtoimax`, `exp(1000)`'],
        ['`EILSEQ`', 'illegal byte sequence in a multibyte conversion', '`mbrtowc`, `wcrtomb`, `fgetwc`, `mbrtoc32`'],
      ] },
      { t: 'sub', text: 'The rules' },
      { t: 'list', items: [
        '**Set it to 0 before the call.** No library function ever sets `errno` to 0 (C17 7.5p3).',
        '**Check it only when the function reports failure** (or, for functions like `strtol` that have no failure value, right after the call). A function may set `errno` to a nonzero value even when it succeeds, unless its description forbids it.',
        '**It is per thread.** Since C11 each thread has its own `errno`, so one thread\'s failures never appear in another.',
        '**Maths functions use it only if `math_errhandling & MATH_ERRNO`** (C17 7.12p9). The alternative, `MATH_ERREXCEPT`, reports through floating-point flags ([[fn:fenv-functions]]). glibc sets both.',
        '`EDOM`, `EILSEQ` and `ERANGE` are macros usable in `#if`; `errno` itself may not be declared by you (`extern int errno;` is wrong).',
      ] },
      { t: 'example', id: 'numeric/errno-macros-1', title: 'One of each: ERANGE, EDOM and EILSEQ', explain: '`strtol` clamps the 20-digit value to 9223372036854775807 and sets `ERANGE`. glibc reports `MATH_ERRNO` in `math_errhandling`, so `sqrt(-1)` (operand `volatile` so that it is computed at run time) returns a NaN, printed as `-nan`, and sets `EDOM`. In the `C.UTF-8` locale the byte 0xFF can never start a character, so `mbrtowc` returns `(size_t)-1` and sets `EILSEQ`; `strerror` gives glibc\'s text for it. Each check is preceded by `errno = 0`.',
        code: `#include <stdio.h>
#include <errno.h>
#include <locale.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

int main(void)
{
    /* 1. ERANGE: strtol cannot represent the value */
    errno = 0;
    long n = strtol("99999999999999999999", NULL, 10);
    printf("strtol:  %ld, errno %s\\n", n, errno == ERANGE ? "ERANGE" : "not ERANGE");

    /* 2. EDOM: sqrt of a negative, reported in errno only if MATH_ERRNO is set */
    printf("math_errhandling has MATH_ERRNO: %s\\n", (math_errhandling & MATH_ERRNO) ? "yes" : "no");
    volatile double minus_one = -1.0;
    errno = 0;
    double r = sqrt(minus_one);
    printf("sqrt:    %f, errno %s\\n", r, errno == EDOM ? "EDOM" : "not EDOM");

    /* 3. EILSEQ: the byte 0xFF is never valid UTF-8 */
    if (setlocale(LC_CTYPE, "C.UTF-8") == NULL) {
        printf("no C.UTF-8 locale\\n");
        return 0;
    }
    mbstate_t st;
    memset(&st, 0, sizeof st);
    wchar_t wc;
    errno = 0;
    size_t used = mbrtowc(&wc, "\\xff", 1, &st);
    printf("mbrtowc: returned (size_t)-1: %s, errno %s\\n",
           used == (size_t)-1 ? "yes" : "no", errno == EILSEQ ? "EILSEQ" : "not EILSEQ");
    printf("strerror(EILSEQ): %s\\n", strerror(EILSEQ));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`strtod("1e-400", NULL)` underflows. C17 7.22.1.3 says whether `errno` gets `ERANGE` on underflow is implementation-defined, and `errno` on underflow from maths functions is likewise implementation-defined (7.12.1p6). Do not rely on `ERANGE` alone to detect tiny results; check the value too.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Testing `errno` after a successful call**: `printf` or `malloc` may leave a nonzero value behind; only the documented failure indicator says that something went wrong.',
        '**Calling another function before reading `errno`**: `printf("error\\n")` can overwrite it. Copy it (`int e = errno;`) first, or use [[fn:perror-strerror|perror]] immediately.',
        '**Relying on `errno` from `sqrt` with `-fno-math-errno`** or on a system whose `math_errhandling` lacks `MATH_ERRNO`: then only the NaN result and the `FE_INVALID` flag report the problem.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'Turning codes into messages: [[errno-perror]]. Conversions that set `ERANGE`: [[fn:strtol-strtod]], [[fn:intmax-functions]]. `sqrt` itself: [[fn:sqrt]]. Multibyte conversion: [[fn:multibyte-conversions]].' },
    ],
  },

  // ───── <limits.h> ─────
  {
    slug: 'integer-limits',
    name: 'CHAR_BIT, CHAR_MIN, CHAR_MAX, SCHAR_MIN, SCHAR_MAX, UCHAR_MAX, SHRT_MIN, SHRT_MAX, USHRT_MAX, INT_MIN, INT_MAX, UINT_MAX, LONG_MIN, LONG_MAX, ULONG_MAX, LLONG_MIN, LLONG_MAX, ULLONG_MAX, MB_LEN_MAX',
    summary: 'The ranges of the integer types on the compiling machine, the minimums C guarantees everywhere, and the idiom for adding without overflowing.',
    facts: [['Header', '[[hdr:limits-h]]'], ['Type', 'macros; constant expressions usable in `#if`'], ['Value', 'implementation-defined, at least the magnitudes of C17 5.2.4.2.1'], ['Since', 'C89 (`LLONG_*`, `ULLONG_MAX`: C99)'], ['Standard', 'C17 7.10, 5.2.4.2.1']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'Can an `int` hold 100000? On every machine you are likely to use, yes; but C only promises 32767. `<limits.h>` tells you the real range of each type at compile time, and the guaranteed minimums tell you what portable code may assume. Background: [[limits-h]].' },
      { t: 'table', head: ['Macro', 'C17 guaranteed magnitude', 'x86-64 Linux (observed)'], rows: [
        ['`CHAR_BIT`', '≥ 8', '8'],
        ['`SCHAR_MIN`, `SCHAR_MAX`', '≤ -127, ≥ +127', '-128, 127'],
        ['`UCHAR_MAX`', '≥ 255', '255'],
        ['`CHAR_MIN`, `CHAR_MAX`', 'same as `signed char` or as `unsigned char` (0, `UCHAR_MAX`)', '-128, 127 (`char` is signed)'],
        ['`SHRT_MIN`, `SHRT_MAX`, `USHRT_MAX`', '≤ -32767, ≥ +32767, ≥ 65535', '-32768, 32767, 65535'],
        ['`INT_MIN`, `INT_MAX`, `UINT_MAX`', '≤ -32767, ≥ +32767, ≥ 65535', '-2147483648, 2147483647, 4294967295'],
        ['`LONG_MIN`, `LONG_MAX`, `ULONG_MAX`', '≤ -(2^31 - 1), ≥ 2^31 - 1, ≥ 2^32 - 1', '±9223372036854775807 (min ends in 808), 18446744073709551615'],
        ['`LLONG_MIN`, `LLONG_MAX`, `ULLONG_MAX`', '≤ -(2^63 - 1), ≥ 2^63 - 1, ≥ 2^64 - 1', 'same as `long` (LP64)'],
        ['`MB_LEN_MAX`', '≥ 1', '16 (glibc)'],
      ] },
      { t: 'p', text: 'The minimums are symmetric (-32767, not -32768) because C17 still allows ones\' complement and sign-and-magnitude. C23: two\'s complement is required, so the minimums become `-2^(N-1)` (for example `INT_MIN` ≤ -32768), and width macros such as `INT_WIDTH` are added ([[twos-complement]]).' },
      { t: 'example', id: 'numeric/integer-limits-1', title: 'Print the ranges and add only when it fits', explain: 'On x86-64 Linux (LP64) `char` is signed, `int` is 32 bits and `long` and `long long` are both 64 bits; `MB_LEN_MAX` is 16 in glibc. `add_checked` tests before adding: 2000000000 + 147483647 is exactly `INT_MAX` and fits; adding one more would overflow and is refused, as is `INT_MIN + -1`; -5 + 3 is -2.',
        code: `#include <stdio.h>
#include <limits.h>

/* adds only when the result fits; never evaluates an overflowing a + b */
static int add_checked(int a, int b, int *sum)
{
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b))
        return 0;
    *sum = a + b;
    return 1;
}

int main(void)
{
    printf("CHAR_BIT %d, MB_LEN_MAX %d\\n", CHAR_BIT, MB_LEN_MAX);
    printf("char        %d .. %d\\n", CHAR_MIN, CHAR_MAX);
    printf("signed char %d .. %d,  unsigned char 0 .. %d\\n", SCHAR_MIN, SCHAR_MAX, UCHAR_MAX);
    printf("short       %d .. %d,  unsigned short 0 .. %d\\n", SHRT_MIN, SHRT_MAX, USHRT_MAX);
    printf("int         %d .. %d,  unsigned 0 .. %u\\n", INT_MIN, INT_MAX, UINT_MAX);
    printf("long        %ld .. %ld\\n", LONG_MIN, LONG_MAX);
    printf("unsigned long 0 .. %lu\\n", ULONG_MAX);
    printf("long long   %lld .. %lld\\n", LLONG_MIN, LLONG_MAX);
    printf("unsigned long long 0 .. %llu\\n", ULLONG_MAX);

    const int tests[][2] = { {2000000000, 147483647}, {2000000000, 147483648}, {INT_MIN, -1}, {-5, 3} };
    for (int i = 0; i < 4; i++) {
        int s;
        if (add_checked(tests[i][0], tests[i][1], &s))
            printf("%d + %d = %d\\n", tests[i][0], tests[i][1], s);
        else
            printf("%d + %d would overflow\\n", tests[i][0], tests[i][1]);
    }
    return 0;
}
` },
      { t: 'sub', text: 'The overflow-check idiom' },
      { t: 'p', text: 'Signed overflow is undefined behaviour ([[signed-overflow]]), so `if (a + b > INT_MAX)` is useless: the sum can never exceed `INT_MAX` in a correct program, and the compiler may delete the test. Move `b` to the other side, where nothing can overflow: for `b > 0`, `a + b` overflows exactly when `a > INT_MAX - b`; for `b < 0`, exactly when `a < INT_MIN - b`. Both subtractions are safe because of the sign test that guards them.' },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`-INT_MIN` and `INT_MIN / -1` overflow, because the range is not symmetric: there is one more negative value than positive. `abs(INT_MIN)` is undefined for the same reason. Unsigned types never overflow; they wrap modulo `UINT_MAX + 1` ([[unsigned-wraparound]]).' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Writing `-2147483648` for `INT_MIN`**: that is unary minus applied to 2147483648, which does not fit in `int` and so has type `long`. Use `INT_MIN`.',
        '**Assuming `char` is signed**: on ARM Linux it is unsigned; check `CHAR_MIN` or use `signed char`/`unsigned char` explicitly.',
        '**Assuming `long` is 64 bits**: on 64-bit Windows (LLP64) `LONG_MAX` is 2147483647. Use `int64_t` ([[hdr:stdint-h]]) when the width matters.',
        '**Printing `UINT_MAX` with `%d`**: the conversion must match the type (`%u`, `%lu`, `%llu`).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The floating-point counterpart: [[fn:float-limits]]. Exact-width types and their limits (`INT32_MAX`, `SIZE_MAX`): [[hdr:stdint-h]]. Promotions that change the type of an expression: [[integer-promotion]].' },
    ],
  },

  // ───── <stdatomic.h> ─────
  {
    slug: 'atomic-exchange-cas',
    name: 'atomic_int, atomic_bool, ATOMIC_VAR_INIT, atomic_init, atomic_exchange, atomic_compare_exchange_weak',
    summary: 'Initialise an atomic object, swap in a new value and get the old one back, and write read-modify-write loops with the weak compare-exchange.',
    facts: [['Header', '[[hdr:stdatomic-h]] (conditional: `__STDC_NO_ATOMICS__`)'], ['Signature', '`_Bool atomic_compare_exchange_weak(volatile A *obj, C *expected, C desired)`'], ['Returns', '`atomic_exchange`: the old value; CAS: whether the store happened'], ['Since', 'C11 (`ATOMIC_VAR_INIT`: obsolescent in C17, removed in C23)'], ['Standard', 'C17 7.17.2, 7.17.6, 7.17.7.3, 7.17.7.4, 7.31.8']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'Two threads take tickets from a counter that must stop at 150000. `atomic_fetch_add` cannot do it: it always adds. You need "add 1, but only if the value is still below the cap". The compare-exchange loop does any such update atomically. [[fn:atomic-operations|atomic_load, atomic_store, atomic_fetch_add, atomic_compare_exchange_strong]] introduces atomics; this card adds initialisation, exchange and the weak CAS.' },
      { t: 'code', code: 'typedef _Atomic int  atomic_int;       /* one typedef per integer type: atomic_long, atomic_uint, ... */\ntypedef _Atomic _Bool atomic_bool;\n\nvoid atomic_init(volatile A *obj, C value);                       /* not atomic itself */\n#define ATOMIC_VAR_INIT(value) /* ... */                          /* obsolescent */\nC    atomic_exchange(volatile A *obj, C desired);\n_Bool atomic_compare_exchange_weak(volatile A *obj, C *expected, C desired);' },
      { t: 'table', head: ['Name', 'What it does', 'Note'], rows: [
        ['`atomic_int`, `atomic_bool`', '`_Atomic int`, `_Atomic _Bool` ([[kw:atomic]])', 'C17 7.17.6'],
        ['`atomic_init(&a, v)`', 'gives an automatic or allocated atomic its first value', 'not atomic: do it before other threads can see `a`'],
        ['`ATOMIC_VAR_INIT(v)`', 'initialiser: `atomic_int a = ATOMIC_VAR_INIT(5);`', 'obsolescent (C17 7.31.8); write `atomic_int a = 5;`'],
        ['`atomic_exchange(&a, v)`', 'stores `v`, returns what was there, in one step', 'C17 7.17.7.3'],
        ['`atomic_compare_exchange_weak(&a, &exp, des)`', 'if `a == exp` store `des`, return true; else copy `a` into `exp`, return false', 'may fail **spuriously** (C17 7.17.7.4)'],
      ] },
      { t: 'sub', text: 'Weak versus strong' },
      { t: 'p', text: 'The weak form may return false even when `a` equals `expected`: a **spurious failure**. On machines whose CAS is built from load-linked/store-conditional (ARM, POWER), any interruption makes the store fail, and the weak form just reports it instead of retrying internally. Because a failure also reloads `expected` with the current value, the natural loop is: compute the new value from `expected`, try, repeat. Inside such a loop the weak form is the right choice and can be faster; for a single attempt use the strong form.' },
      { t: 'example', id: 'numeric/atomic-exchange-cas-1', title: 'A capped ticket counter and a one-time claim', explain: 'Two threads each try 100000 times to take a ticket. `take_ticket` loads the value once, and on every failed `atomic_compare_exchange_weak` (real or spurious) `old` is refreshed, so the cap test is repeated on the newest value. The final count is exactly 150000 and the per-thread counts add up to 150000 (how they split between threads varies and is not printed). Both threads also call `atomic_exchange(&claimed, true)`: exactly one sees the old value `false`, so the winner count is 1. The atomics are set with `atomic_init` before any thread starts. Compiled with `-std=c17`; with glibc 2.28 or later `<threads.h>` needs no extra library, and `-pthread` is harmless.',
        code: `#include <stdio.h>
#include <stdbool.h>
#include <stdatomic.h>
#include <threads.h>

#define CAP 150000

static atomic_int tickets;      /* initialised with atomic_init in main */
static atomic_bool claimed;
static atomic_int winners;

/* add 1 unless the value has reached CAP; returns whether it added */
static bool take_ticket(void)
{
    int old = atomic_load(&tickets);
    do {
        if (old >= CAP)
            return false;
        /* on failure (real or spurious) old is reloaded with the current value */
    } while (!atomic_compare_exchange_weak(&tickets, &old, old + 1));
    return true;
}

static int worker(void *arg)
{
    int *mine = arg;
    for (int i = 0; i < 100000; i++)
        if (take_ticket())
            ++*mine;
    if (atomic_exchange(&claimed, true) == false)   /* only one thread sees false */
        atomic_fetch_add(&winners, 1);
    return 0;
}

int main(void)
{
    atomic_init(&tickets, 0);
    atomic_init(&claimed, false);
    atomic_init(&winners, 0);

    int got[2] = {0, 0};
    thrd_t t[2];
    for (int i = 0; i < 2; i++)
        if (thrd_create(&t[i], worker, &got[i]) != thrd_success)
            return 1;
    for (int i = 0; i < 2; i++)
        thrd_join(t[i], NULL);

    printf("tickets handed out: %d\\n", atomic_load(&tickets));
    printf("sum of per-thread counts: %d\\n", got[0] + got[1]);
    printf("threads that won the claim: %d\\n", atomic_load(&winners));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: 'Objects with static or thread storage duration that you do not initialise start with a valid zero value (C17 7.17.2.1), so `static atomic_int n;` is ready to use. An **automatic** `atomic_int n;` without an initialiser is indeterminate until `atomic_init` or an initialiser gives it a value; calling `atomic_load` on it first is undefined.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Writing new code with `ATOMIC_VAR_INIT`**: obsolescent in C17 and removed in C23. gcc 13.3 here accepts it with `-std=c17` without a warning, but with `-std=c2x` the macro no longer exists and the same line fails to compile.',
        '**Calling `atomic_init` on an object other threads already use**: it is a plain store and races with them.',
        '**Not reusing `expected` after a failed CAS**: it already holds the current value; reloading it separately adds a window in which the value can change again.',
        '**Using the weak form without a loop**: a spurious failure then looks like a real conflict.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'Arithmetic and bit operations in one step: [[fn:atomic-fetch-ops]]. Flags, fences and memory orders: [[fn:atomic-flags-fences]]. Creating threads: [[fn:thread-functions]].' },
    ],
  },
  {
    slug: 'atomic-fetch-ops',
    name: 'atomic_fetch_sub, atomic_fetch_or, atomic_fetch_and',
    summary: 'Subtract, set bits or clear bits in an atomic integer as one indivisible step, and get the value from just before the change.',
    facts: [['Header', '[[hdr:stdatomic-h]] (conditional: `__STDC_NO_ATOMICS__`)'], ['Signature', '`C atomic_fetch_sub(volatile A *obj, M operand)`'], ['Returns', 'the value of `*obj` immediately **before** the operation'], ['Since', 'C11'], ['Standard', 'C17 7.17.7.5']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'Two threads share an object and each drops its reference when done. Whoever drops the **last** reference must free it, exactly once. `refs -= 1; if (refs == 0) free(...)` is broken twice over: the decrement can be lost, and both threads can see 0. `atomic_fetch_sub` does the decrement and tells you the value you replaced, which no other thread can also see.' },
      { t: 'code', code: 'C atomic_fetch_add(volatile A *obj, M operand);   /* += (see atomic-operations) */\nC atomic_fetch_sub(volatile A *obj, M operand);   /* -= */\nC atomic_fetch_or (volatile A *obj, M operand);   /* |= */\nC atomic_fetch_xor(volatile A *obj, M operand);   /* ^= */\nC atomic_fetch_and(volatile A *obj, M operand);   /* &= */\n/* each has an _explicit form with a memory_order argument */' },
      { t: 'table', head: ['Call', 'Effect on `x`', 'Returns', 'Typical use'], rows: [
        ['`atomic_fetch_sub(&x, 1)`', '`x - 1`', 'old `x`', 'reference counts: old 1 means "I was last"'],
        ['`atomic_fetch_or(&x, BIT)`', '`x | BIT`', 'old `x`', 'set a flag bit; `old & BIT` says whether it was already set'],
        ['`atomic_fetch_and(&x, ~BIT)`', '`x & ~BIT`', 'old `x`', 'clear a flag bit'],
      ] },
      { t: 'p', text: 'For signed types the arithmetic wraps like two\'s complement, with no undefined behaviour (C17 7.17.7.5p3). The bit operations are not defined for `atomic_bool`. Pointer atomics accept only `add` and `sub`, scaled like pointer arithmetic.' },
      { t: 'example', id: 'numeric/atomic-fetch-ops-1', title: 'A balance, state bits and a last-reference cleanup', explain: 'Two threads each subtract 5 from `balance` 100000 times: 1000000 - 2 × 500000 = 0 exactly, no update lost. Each thread sets its own bit with `fetch_or` and both clear `DIRTY` with `fetch_and`, so in the end `LOADED` and `PARSED` are set and `DIRTY` is clear, whichever thread ran first. Each thread drops one reference; only the thread whose `fetch_sub` returned 1 counts a cleanup, so `refs` ends at 0 and exactly one cleanup is done. The last lines show that `fetch_or` returns the value before the change: 0x0F, while `x` becomes 0xFF.',
        code: `#include <stdio.h>
#include <stdatomic.h>
#include <threads.h>

enum { LOADED = 1u << 0, PARSED = 1u << 1, DIRTY = 1u << 2 };

static atomic_int refs = 2;         /* two threads hold a reference */
static atomic_int freed_by = 0;     /* how many threads did the cleanup */
static atomic_uint state = DIRTY;
static atomic_int balance = 1000000;

static int worker(void *arg)
{
    unsigned bit = *(unsigned *)arg;
    for (int i = 0; i < 100000; i++)
        atomic_fetch_sub(&balance, 5);
    atomic_fetch_or(&state, bit);                 /* set my bit */
    atomic_fetch_and(&state, ~(unsigned)DIRTY);   /* clear DIRTY */
    if (atomic_fetch_sub(&refs, 1) == 1)          /* old value 1: I was the last */
        atomic_fetch_add(&freed_by, 1);
    return 0;
}

int main(void)
{
    unsigned bits[2] = { LOADED, PARSED };
    thrd_t t[2];
    for (int i = 0; i < 2; i++)
        if (thrd_create(&t[i], worker, &bits[i]) != thrd_success)
            return 1;
    for (int i = 0; i < 2; i++)
        thrd_join(t[i], NULL);

    unsigned s = atomic_load(&state);
    printf("balance: %d\\n", atomic_load(&balance));
    printf("state: LOADED %d, PARSED %d, DIRTY %d\\n", !!(s & LOADED), !!(s & PARSED), !!(s & DIRTY));
    printf("refs left: %d, cleanups done: %d\\n", atomic_load(&refs), atomic_load(&freed_by));

    atomic_uint x = 0x0F;   /* fetch_* return the value from BEFORE the change */
    unsigned before = atomic_fetch_or(&x, 0xF0);
    printf("fetch_or returned 0x%02X, x is now 0x%02X\\n", before, atomic_load(&x));
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: '`atomic_fetch_sub` on an `atomic_int` holding `INT_MIN` gives `INT_MAX` (wrap-around, defined for atomics); the same subtraction on a plain `int` is undefined ([[signed-overflow]]). There is no atomic multiply or minimum: build those with the [[fn:atomic-exchange-cas|compare-exchange loop]].' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Reading the variable again instead of using the return value**: `atomic_fetch_sub(&refs, 1); if (atomic_load(&refs) == 0)` lets both threads see 0. Decide from the returned old value.',
        '**Expecting the new value**: C returns the old one. The new one is `old - operand` (or `old | operand`, ...).',
        '**Writing `x = x | BIT` on an atomic**: that is an atomic load and an atomic store, two steps; another thread can change `x` in between. `x |= BIT` on an `_Atomic` object is atomic, but cannot give you the old value.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '`atomic_fetch_add` and the overview: [[fn:atomic-operations]]. Choosing a memory order for these operations: [[fn:atomic-flags-fences]].' },
    ],
  },
  {
    slug: 'atomic-flags-fences',
    name: 'atomic_flag_test_and_set, atomic_flag_clear, atomic_thread_fence, memory_order_relaxed, memory_order_seq_cst',
    summary: 'The always-lock-free flag that spin locks are built from, standalone fences, and the two ends of the memory-order scale: relaxed and sequentially consistent.',
    facts: [['Header', '[[hdr:stdatomic-h]] (conditional: `__STDC_NO_ATOMICS__`)'], ['Signature', '`_Bool atomic_flag_test_and_set(volatile atomic_flag *object)`'], ['Returns', '`test_and_set`: the previous state; `clear`, `atomic_thread_fence`: nothing'], ['Since', 'C11'], ['Standard', 'C17 7.17.3, 7.17.4.1, 7.17.8']],
    body: [
      { t: 'sub', text: 'The question' },
      { t: 'p', text: 'Thread A writes `payload = 42`, then sets `ready = 1`. Thread B waits for `ready` and reads `payload`. Is B sure to see 42? Atomicity of `ready` alone is not enough: the compiler or CPU may make the write to `payload` visible later. The **memory order** of an atomic operation, or a **fence**, is what orders the surrounding ordinary accesses.' },
      { t: 'code', code: '_Bool atomic_flag_test_and_set(volatile atomic_flag *object);  /* set; return old state */\nvoid  atomic_flag_clear(volatile atomic_flag *object);         /* clear */\nvoid  atomic_thread_fence(memory_order order);\n\ntypedef enum {\n    memory_order_relaxed, memory_order_consume, memory_order_acquire,\n    memory_order_release, memory_order_acq_rel, memory_order_seq_cst\n} memory_order;' },
      { t: 'table', head: ['Name', 'Guarantees'], rows: [
        ['`atomic_flag`', 'a two-state flag, the only atomic type guaranteed lock-free; initialise with `ATOMIC_FLAG_INIT`'],
        ['`atomic_flag_test_and_set(&f)`', 'sets the flag and returns whether it was already set, in one step'],
        ['`atomic_flag_clear(&f)`', 'clears it; with the default order this also releases everything written before'],
        ['`memory_order_relaxed`', 'the operation itself is atomic; nothing about other memory. Enough for pure counters'],
        ['`memory_order_seq_cst`', 'default for every non-`_explicit` function: all seq_cst operations appear in one order agreed by every thread'],
        ['`atomic_thread_fence(order)`', 'orders ordinary and relaxed accesses around it: a release fence before a relaxed store pairs with an acquire fence after the relaxed load that reads it (C17 7.17.4p2)'],
      ] },
      { t: 'example', id: 'numeric/atomic-flags-fences-1', title: 'A spin lock, a relaxed counter and fence-based publishing', explain: 'Two `adder` threads each add 1 to the plain `long total` 100000 times, inside a spin lock made from `atomic_flag_test_and_set` and `atomic_flag_clear`: `total` is exactly 200000. The `events` counter uses `memory_order_relaxed`, which still never loses an increment, so it is also 200000. The producer writes `payload`, issues a release fence and sets `ready` with a relaxed store; the consumer spins on a relaxed load, issues an acquire fence and reads `payload`. The fence pair guarantees 42. The same output was seen at `-O0` and `-O2`; the order in which the threads run is not printed and does not affect it.',
        code: `#include <stdio.h>
#include <stdatomic.h>
#include <threads.h>

static atomic_flag lock = ATOMIC_FLAG_INIT;
static long total = 0;                 /* plain variable, protected by lock */
static atomic_long events = 0;         /* only counted: relaxed is enough */

static int payload = 0;                /* plain data published with fences */
static atomic_int ready = 0;

static int adder(void *arg)
{
    (void)arg;
    for (int i = 0; i < 100000; i++) {
        while (atomic_flag_test_and_set(&lock))
            ;                          /* spin until we set it ourselves */
        total += 1;
        atomic_flag_clear(&lock);
        atomic_fetch_add_explicit(&events, 1, memory_order_relaxed);
    }
    return 0;
}

static int producer(void *arg)
{
    (void)arg;
    payload = 42;                                     /* 1. write the data */
    atomic_thread_fence(memory_order_release);        /* 2. nothing above moves below */
    atomic_store_explicit(&ready, 1, memory_order_relaxed);
    return 0;
}

static int consumer(void *arg)
{
    int *seen = arg;
    while (atomic_load_explicit(&ready, memory_order_relaxed) == 0)
        thrd_yield();
    atomic_thread_fence(memory_order_acquire);        /* pairs with the release fence */
    *seen = payload;                                  /* guaranteed to see 42 */
    return 0;
}

int main(void)
{
    thrd_t a, b, p, c;
    int seen = 0;
    if (thrd_create(&a, adder, NULL) != thrd_success || thrd_create(&b, adder, NULL) != thrd_success)
        return 1;
    if (thrd_create(&c, consumer, &seen) != thrd_success || thrd_create(&p, producer, NULL) != thrd_success)
        return 1;
    thrd_join(a, NULL);
    thrd_join(b, NULL);
    thrd_join(p, NULL);
    thrd_join(c, NULL);

    printf("total %ld, events %ld\\n", total, atomic_load(&events));
    printf("consumer saw payload %d\\n", seen);
    return 0;
}
` },
      { t: 'sub', text: 'Boundary case' },
      { t: 'p', text: 'Remove the two fences and the program is still free of data races on `ready`, but **not** on `payload`: nothing then orders the write of `payload` before the read, so the access is a data race and the behaviour is undefined (C17 5.1.2.4p35), even if x86-64 happens to print 42. `memory_order_relaxed` on `ready` is only correct because of the fences.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using relaxed order to publish data**: correct for counters whose value is read after `thrd_join`, wrong for "data is ready" flags without fences or acquire/release.',
        '**Reading an `atomic_flag` with `atomic_load`**: C17 has no function that reads the flag without setting it. Use `atomic_bool` if you need to look at it.',
        '**Spinning without end on a single core**: a spin lock suits very short critical sections; for anything longer use a mutex ([[fn:mutex-functions]]).',
        '**Thinking `volatile` gives atomicity or ordering between threads**: it does neither ([[kw:volatile]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The other atomic operations: [[fn:atomic-operations]], [[fn:atomic-exchange-cas]], [[fn:atomic-fetch-ops]]. Threads: [[fn:thread-functions]].' },
    ],
  },
];
