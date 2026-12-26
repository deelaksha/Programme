import type { Block } from '../lessons';

export const headersAssessment: Block[] = [
  { t: 'h', slug: 'headers-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'These exercises are about headers only: which one to include, and how to write the line. Each is graded by compiling your program with `gcc -std=c17 -Wall -Wextra` and running it. A program that only works because of an implicit declaration is never accepted, even when its output matches.' },

  { t: 'exercise', id: 'asm-headers-ex-add-stdio', kind: 'fix', level: 'easy', title: 'Add the missing header',
    task: 'This program prints two lines, but its first line is missing. gcc 13 still builds it, with an "implicit declaration of function" warning, so the output even looks right. Add the header that declares `printf` so the program compiles **without any warning**.',
    starter: `int main(void)
{
    printf("Headers declare tools.\\n");
    printf("This one is printf.\\n");
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    printf("Headers declare tools.\\n");
    printf("This one is printf.\\n");
    return 0;
}
`,
    tests: [{ label: 'prints both lines' }], noWarnings: true,
    requires: [{ pattern: '#\\s*include\\s*<stdio\\.h>', message: 'Include `<stdio.h>`, the header that declares `printf`.' }, { pattern: '\\bprintf\\s*\\(', min: 2, message: 'Keep both `printf` calls: the exercise is about the header, not the output.' }],
    hints: ['Read the `note:` line under the warning: gcc names the header.', 'Write `#include <stdio.h>` on the very first line.'],
    explain: 'Without the header the compiler guesses what `printf` is. The guess happens to work for `printf` on this platform, which is why output alone cannot tell a correct program from a lucky one.' },

  { t: 'exercise', id: 'asm-headers-ex-limits', kind: 'complete', level: 'easy', title: 'Which header declares INT_MAX?',
    task: 'The program prints the largest and the smallest `int`, but it does not compile: `INT_MAX` and `INT_MIN` are undeclared. Add the one header that defines them. On the reference platform (32-bit `int`) it prints:\n\n```\nlargest int : 2147483647\nsmallest int: -2147483648\n```',
    starter: `#include <stdio.h>
/* TODO: add the header that defines INT_MAX and INT_MIN */

int main(void)
{
    printf("largest int : %d\\n", INT_MAX);
    printf("smallest int: %d\\n", INT_MIN);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("largest int : %d\\n", INT_MAX);
    printf("smallest int: %d\\n", INT_MIN);
    return 0;
}
`,
    tests: [{ label: 'prints both limits' }],
    requires: [{ pattern: '#\\s*include\\s*<limits\\.h>', message: 'Include `<limits.h>`.' }, { pattern: '\\bINT_MAX\\b', message: 'Print `INT_MAX` itself, not its value typed by hand.' }, { pattern: '\\bINT_MIN\\b', message: 'Print `INT_MIN` itself, not its value typed by hand.' }],
    hints: ['The names end in `_MAX` and `_MIN`: they describe the *limits* of a type.', '`#include <limits.h>`'],
    explain: '`<limits.h>` defines a macro for the range of every integer type. Using the macro instead of typing 2147483647 keeps the program right on a machine where `int` has a different size.' },

  { t: 'exercise', id: 'asm-headers-ex-two-mistakes', kind: 'fix', level: 'medium', title: 'Two mistakes in two #include lines',
    task: 'The program should print `bits in a byte: 8` and `largest char: 127`, but both `#include` lines are wrong. Fix them so the program compiles without any warning. Change only the `#include` lines.',
    starter: `#include <studio.h>
#include <limits.h>;

int main(void)
{
    printf("bits in a byte: %d\\n", CHAR_BIT);
    printf("largest char: %d\\n", CHAR_MAX);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("bits in a byte: %d\\n", CHAR_BIT);
    printf("largest char: %d\\n", CHAR_MAX);
    return 0;
}
`,
    tests: [{ label: 'prints both values' }], noWarnings: true,
    requires: [{ pattern: '#\\s*include\\s*<stdio\\.h>', message: 'Include `<stdio.h>` (check the spelling).' }, { pattern: '\\bCHAR_BIT\\b', message: 'Keep `CHAR_BIT`.' }, { pattern: '\\bCHAR_MAX\\b', message: 'Keep `CHAR_MAX`.' }],
    hints: ['The first error stops everything: read the file name in it letter by letter.', 'A directive never ends with a semicolon.'],
    explain: '`studio.h` does not exist, so preprocessing stops. The semicolon after `<limits.h>` is an extra token: gcc warns and ignores it, but it is still wrong. (`CHAR_MAX` is 127 here because plain `char` is signed on x86-64 Linux; on ARM Linux it is 255.)' },

  { t: 'exercise', id: 'asm-headers-ex-three-headers', kind: 'write', level: 'medium', title: 'Three headers, three lines',
    task: 'Write a program that prints exactly:\n\n```\nCHAR_BIT = 8\nsqrt(81) = 9.0\nlength of "header" = 6\n```\n\nUse `CHAR_BIT` from `<limits.h>`, `sqrt(81.0)` from `<math.h>` printed with `%.1f`, and `strlen("header")` from `<string.h>` printed with `%zu`. Include every header you use, and nothing should be typed as a number by hand.',
    starter: `#include <stdio.h>

int main(void)
{
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <limits.h>
#include <math.h>
#include <string.h>

int main(void)
{
    printf("CHAR_BIT = %d\\n", CHAR_BIT);
    printf("sqrt(81) = %.1f\\n", sqrt(81.0));
    printf("length of \\"header\\" = %zu\\n", strlen("header"));
    return 0;
}
`,
    tests: [{ label: 'prints all three lines' }], noWarnings: true,
    requires: [
      { pattern: '#\\s*include\\s*<limits\\.h>', message: 'Include `<limits.h>` for `CHAR_BIT`.' },
      { pattern: '#\\s*include\\s*<math\\.h>', message: 'Include `<math.h>` for `sqrt`.' },
      { pattern: '#\\s*include\\s*<string\\.h>', message: 'Include `<string.h>` for `strlen`.' },
      { pattern: '\\bCHAR_BIT\\b', message: 'Print `CHAR_BIT`.' }, { pattern: '\\bsqrt\\s*\\(', message: 'Call `sqrt`.' }, { pattern: '\\bstrlen\\s*\\(', message: 'Call `strlen`.' }],
    hints: ['Three tools, three headers: one `#include` line each, under `<stdio.h>`.', 'Copy the format of each line from the task and put the call where the number goes.'],
    explain: 'Each standard header declares its own group of tools. The order of the `#include` lines does not matter for standard headers.' },

  { t: 'quiz', id: 'asm-headers-quiz', title: 'Header files: beginner check', questions: [
    { q: 'What does the preprocessor do with the line `#include <stdio.h>`?',
      options: ['It replaces the line with the entire text of the file `stdio.h`', 'It links the compiled code of `printf` into the program', 'It tells the compiler to load the functions only when they are called', 'It checks that every function you call exists'],
      answer: 0,
      why: 'The preprocessor is a text tool: it pastes the header in place of the directive ([[include-directive]]). For an 8-line hello.c that makes about 820 lines.',
      wrong: ['', 'Linking is stage 4, done by `ld`; a header contains declarations, not the compiled code.', 'Nothing is loaded on demand by `#include`; the text is pasted before compilation.', 'The preprocessor does not understand C at all; checking calls is the compiler\'s job.'] },
    { q: 'Which of these is written correctly?',
      options: ['`#include <stdio.h>` on its own line, with no semicolon', '`#include <stdio.h>;`', '`#include <stdio.h> #include <math.h>` on one line', '`#include <studio.h>`'],
      answer: 0,
      why: 'A directive is not a C statement: no semicolon, one directive per line, and the file name must be spelt exactly.',
      wrong: ['', 'The semicolon is not part of the directive; gcc warns about extra tokens.', 'Each directive must be on its own line.', 'There is no `studio.h`; preprocessing stops with "No such file or directory".'] },
    { q: 'You delete `#include <stdio.h>` and gcc 13 prints `warning: implicit declaration of function ‘printf’`. The program still runs and prints the right text. What should you do?',
      options: ['Put `#include <stdio.h>` back: the program is wrong even though the output is right', 'Nothing: a warning is harmless when the output is right', 'Add `-w` to hide the warning', 'Rename `printf` to `puts`'],
      answer: 0,
      why: 'C99 and later require a declaration before a call. gcc 13 guesses the types and is lucky with `printf`; gcc 14 and clang 16 reject the program outright.',
      wrong: ['', 'The output is right by luck; a function taking a `double` would print garbage with the same mistake.', 'Hiding a warning does not fix the program.', '`puts` is declared in the same header; it would have the same problem.'] },
    { q: 'Which statement about standard headers is true?',
      options: ['They can be included in any order, and more than once, with the same effect', '`<stdio.h>` must always be the last `#include`', 'Including a standard header twice is a compile error', 'A header must be included inside `main`'],
      answer: 0,
      why: 'C17 7.1.2 guarantees it for the standard headers. Your own headers get the same property from an include guard.',
      wrong: ['', 'The order of standard headers does not matter.', 'Each standard header protects itself against a second inclusion.', 'Headers are included at the top of the file, outside any function.'] },
  ] },
];

/** Optional practice for the intermediate and advanced pages: it uses functions you write yourself. */
export const headersIntermediatePractice: Block[] = [
  { t: 'h', slug: 'headers-intermediate-practice', text: 'Practice: prototypes, macros and linking' },
  { t: 'p', text: 'These exercises use functions you write yourself and `scanf`, so they belong after the Functions and Input lessons. Each is graded by compiling your program with `gcc -std=c17 -Wall -Wextra`, running it and comparing its output and exit status with the reference solution.' },

  { t: 'exercise', id: 'asm-headers-ex-cube', kind: 'complete', level: 'easy', title: 'Write the definition behind a prototype',
    task: 'The prototype `int cube(int x);` is already declared above `main`, and `main` already calls it. Complete the **definition** at the bottom so that the program prints:\n\n```\ncube(2) = 8\ncube(-3) = -27\ncube(10) = 1000\n```',
    starter: `#include <stdio.h>

int cube(int x);                /* declaration (prototype) */

int main(void)
{
    printf("cube(2) = %d\\n", cube(2));
    printf("cube(-3) = %d\\n", cube(-3));
    printf("cube(10) = %d\\n", cube(10));
    return 0;
}

int cube(int x)                 /* definition */
{
    /* TODO: return x multiplied by itself three times */
    (void)x;
    return 0;
}
`,
    solution: `#include <stdio.h>

int cube(int x);                /* declaration (prototype) */

int main(void)
{
    printf("cube(2) = %d\\n", cube(2));
    printf("cube(-3) = %d\\n", cube(-3));
    printf("cube(10) = %d\\n", cube(10));
    return 0;
}

int cube(int x)                 /* definition */
{
    return x * x * x;
}
`,
    tests: [{}, { stdin: '0', fn: true, label: 'cube(0)' }, { stdin: '-1', fn: true, label: 'cube(-1)' }, { stdin: '7', fn: true, label: 'cube(7)' }, { stdin: '-12', fn: true, label: 'cube(-12)' }, { stdin: '1290', fn: true, label: 'cube(1290), near the int limit' }],
    harness: `#include <stdio.h>
int cube(int x);
int main(void)
{
    int x;
    if (scanf("%d", &x) != 1) return 2;
    printf("cube(%d) = %d\\n", x, cube(x));
    return 0;
}
`,
    hints: ['The declaration only promises that `cube` exists; the definition holds the actual code.', 'Replace `return 0;` with `return x * x * x;` (and delete the `(void)x;` line, which only silenced the unused-parameter warning).'],
    explain: 'The prototype lets `main` call `cube` before the compiler reaches its definition. The definition supplies the machine code: `x * x * x`, so `cube(-3)` is -27.' },

  { t: 'exercise', id: 'asm-headers-ex-missing-prototype', kind: 'fix', level: 'easy', title: 'A function called before the compiler has seen it',
    task: 'This program should print `average = 3.5`, but gcc refuses to compile it. Read the messages (an implicit-declaration warning, then "conflicting types for \'average\'"), find the missing line and add it. Your fixed program must compile without any warning.',
    starter: `#include <stdio.h>

int main(void)
{
    printf("average = %.1f\\n", average(3, 4));
    return 0;
}

double average(double a, double b)
{
    return (a + b) / 2;
}
`,
    solution: `#include <stdio.h>

double average(double a, double b);

int main(void)
{
    printf("average = %.1f\\n", average(3, 4));
    return 0;
}

double average(double a, double b)
{
    return (a + b) / 2;
}
`,
    tests: [{}, { stdin: '3 4', fn: true, label: 'average(3, 4)' }, { stdin: '-1 1', fn: true, label: 'average(-1, 1)' }, { stdin: '0.5 0.25', fn: true, label: 'average(0.5, 0.25)' }, { stdin: '1e10 3e10', fn: true, label: 'average(1e10, 3e10)' }],
    noWarnings: true,
    harness: `#include <stdio.h>
double average(double a, double b);
int main(void)
{
    double a, b;
    if (scanf("%lf %lf", &a, &b) != 2) return 2;
    printf("average(%g, %g) = %.4f\\n", a, b, average(a, b));
    return 0;
}
`,
    hints: ['The compiler reads the file top to bottom. When it reaches the call in `main`, what does it know about `average`?', 'Add the prototype `double average(double a, double b);` above `main`.'],
    explain: 'Without a declaration gcc 13 guesses that `average` returns `int`, then meets a definition that returns `double` and stops with "conflicting types". The prototype tells it the real types first, so it also converts the `int` arguments 3 and 4 to `double`.' },

  { t: 'exercise', id: 'asm-headers-ex-circumference', kind: 'modify', level: 'medium', title: 'Add a circumference function with its own prototype',
    task: 'The program prints the area of three circles using the macro `PI` and the function `area`. Change it so that each line also shows the circumference (2 × PI × r). Declare a new function `double circumference(double r);` above `main` and define it below. The output must be exactly:\n\n```\nr = 1.0  area = 3.14  circumference = 6.28\nr = 2.5  area = 19.63  circumference = 15.71\nr = 10.0  area = 314.16  circumference = 62.83\n```',
    starter: `#include <stdio.h>

#define PI 3.14159265

double area(double r);

int main(void)
{
    printf("r = %.1f  area = %.2f\\n", 1.0, area(1.0));
    printf("r = %.1f  area = %.2f\\n", 2.5, area(2.5));
    printf("r = %.1f  area = %.2f\\n", 10.0, area(10.0));
    return 0;
}

double area(double r)
{
    return PI * r * r;
}
`,
    solution: `#include <stdio.h>

#define PI 3.14159265

double area(double r);
double circumference(double r);

int main(void)
{
    printf("r = %.1f  area = %.2f  circumference = %.2f\\n", 1.0, area(1.0), circumference(1.0));
    printf("r = %.1f  area = %.2f  circumference = %.2f\\n", 2.5, area(2.5), circumference(2.5));
    printf("r = %.1f  area = %.2f  circumference = %.2f\\n", 10.0, area(10.0), circumference(10.0));
    return 0;
}

double area(double r)
{
    return PI * r * r;
}

double circumference(double r)
{
    return 2 * PI * r;
}
`,
    tests: [{}, { stdin: '0', fn: true, label: 'r = 0' }, { stdin: '1', fn: true, label: 'r = 1' }, { stdin: '0.5', fn: true, label: 'r = 0.5' }, { stdin: '42', fn: true, label: 'r = 42' }],
    harness: `#include <stdio.h>
double area(double r);
double circumference(double r);
int main(void)
{
    double r;
    if (scanf("%lf", &r) != 1) return 2;
    printf("r = %g  area = %.4f  circumference = %.4f\\n", r, area(r), circumference(r));
    return 0;
}
`,
    hints: ['Follow the pattern of `area`: one prototype line above `main`, one definition below it.', 'Add `  circumference = %.2f` to each format string and pass `circumference(r)` as the extra argument.'],
    explain: 'The new prototype lets `main` call `circumference` before its definition. The preprocessor replaces `PI` with `3.14159265` in both functions before the compiler runs.' },

  { t: 'exercise', id: 'asm-headers-ex-hypotenuse', kind: 'write', level: 'medium', title: 'Hypotenuse with sqrt from math.h',
    task: 'Write a program that reads two side lengths `a` and `b` (decimal numbers) and prints the hypotenuse of the right triangle, `sqrt(a*a + b*b)`, with 3 decimals. For `3 4` it prints `hypotenuse = 5.000`. If the input does not start with two numbers, print `enter two numbers` and return 1. Include the header that declares `sqrt`.',
    starter: `#include <stdio.h>

int main(void)
{
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b;
    if (scanf("%lf %lf", &a, &b) != 2) {
        printf("enter two numbers\\n");
        return 1;
    }
    printf("hypotenuse = %.3f\\n", sqrt(a * a + b * b));
    return 0;
}
`,
    tests: [
      { stdin: '3 4\n', label: '3-4-5 triangle' },
      { stdin: '1 1\n', label: 'square root of 2' },
      { stdin: '2.5 6\n', label: 'decimal side' },
      { stdin: '0 0\n', label: 'zero sides' },
      { stdin: '5 x\n', label: 'second value is not a number' },
      { stdin: '', label: 'no input' },
    ],
    hints: ['`sqrt` is declared in `<math.h>`; the code comes from libm (the editor links it with `-lm`).', 'Read with `scanf("%lf %lf", &a, &b)` and check that it returns 2.'],
    explain: '`<math.h>` gives the prototype `double sqrt(double)`, so the compiler passes and receives a `double`. The linker finds the code in libm.' },

  { t: 'quiz', id: 'asm-headers-quiz-2', title: 'Header files: prototypes, macros and linking', questions: [
    { q: 'What does this program print?',
      code: `#include <stdio.h>

#define DOUBLE(x) x + x

int main(void)
{
    printf("%d\\n", DOUBLE(3) * 2);
    return 0;
}
`, output: true,
      options: ['9', '12', '8', '6'],
      answer: 0,
      why: 'The macro pastes text: `DOUBLE(3) * 2` becomes `3 + 3 * 2`, which is 3 + 6 = 9. Writing `#define DOUBLE(x) ((x) + (x))` would give 12.',
      wrong: ['', '12 is what a function would return; the macro has no brackets around its body.', 'That would be `3 + 3 + 2`; multiplication binds tighter than addition.', 'That is `DOUBLE(3)` alone, ignoring `* 2`.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>

double half(double x);

int main(void)
{
    int n = 9;
    printf("%.1f %d\\n", half(n), n / 2);
    return 0;
}

double half(double x)
{
    return x / 2;
}
`, output: true,
      options: ['4.5 4', '4.0 4', '4.5 4.5', '4 4'],
      answer: 0,
      why: 'The prototype says `half` takes a `double`, so the `int` 9 is converted to 9.0 at the call and `half` returns 4.5. In `main`, `n / 2` divides two `int`s and gives 4.',
      wrong: ['', 'That would happen if the argument were divided as an `int` first; the prototype converts it to `double` before the call.', '`n / 2` is integer division and `%d` prints an `int`.', '`%.1f` always prints one decimal.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>

#define STR(x)  #x
#define XSTR(x) STR(x)
#define SIZE 64

int main(void)
{
    printf("%s %s %d\\n", STR(SIZE), XSTR(SIZE), SIZE * 2);
    return 0;
}
`, output: true,
      options: ['SIZE 64 128', '64 64 128', 'SIZE SIZE 128', 'SIZE 64 SIZE * 2'],
      answer: 0,
      why: '`#x` turns the argument into a string without expanding it, so `STR(SIZE)` is `"SIZE"`. `XSTR` expands `SIZE` to `64` first, then stringifies it. `SIZE * 2` becomes `64 * 2`, which is 128.',
      wrong: ['', '`STR` stringifies its argument as written, before `SIZE` is replaced.', '`XSTR` passes its argument through one more macro, so `SIZE` is expanded first.', 'The `%d` argument is ordinary code: the preprocessor replaces `SIZE` and the compiler computes 128.'] },
    { q: 'You compile `gcc calc.c -o calc` and get `undefined reference to \'sqrt\'`. `calc.c` includes `<math.h>`. Which stage failed, and what is the fix?',
      options: ['The link stage: add `-lm` after the file name', 'The preprocessor: `<math.h>` was not found', 'The compiler: `sqrt` was not declared', 'The assembler: `sqrt` is not a CPU instruction'],
      answer: 0,
      why: 'The compiler was happy because the header declared `sqrt`. The linker could not find its definition: on Linux it lives in libm, which gcc only searches with `-lm` ([[linking]]).',
      wrong: ['', 'A missing header gives "No such file or directory" and stops before anything is compiled.', 'A missing declaration gives an implicit-declaration warning that mentions a line of your code, not `undefined reference`.', 'The assembler only turns `.s` into `.o`; unresolved names are left as holes for the linker.'] },
    { q: 'Which line is a **declaration** but not a **definition**?',
      options: ['`int square(int x);`', '`int square(int x) { return x * x; }`', '`#define SQUARE(x) ((x) * (x))`', '`#include "mathutils.h"`'],
      answer: 0,
      why: 'A prototype ending in `;` states the name and types and produces no machine code ([[declaration-vs-definition]]).',
      wrong: ['', 'The body in braces makes this a definition: it produces the function\'s instructions.', 'This is a macro: the preprocessor replaces text, the compiler never sees a function.', 'This is a preprocessor directive that pastes a file; it is neither.'] },
    { q: 'With gcc, what is the difference between `#include <util.h>` and `#include "util.h"`?',
      options: ['`"util.h"` first searches the folder of the file that contains the `#include`, then everything `<util.h>` searches; `<util.h>` searches `-I` folders, then the system folders', '`<util.h>` is for C files and `"util.h"` is for C++ files', '`"util.h"` copies the file only once; `<util.h>` can copy it many times', '`<util.h>` can only ever find files in the system folders'],
      answer: 0,
      why: 'The quoted form adds the including file\'s own folder at the front of the search, which is why it is used for your own headers ([[custom-headers]]). ISO C leaves the exact places to the implementation; this is gcc\'s (and clang\'s) order.',
      wrong: ['', 'Both forms are plain C; the language is not involved.', 'Neither form prevents repeated inclusion; that is what include guards are for.', 'Folders added with `-I` are searched for `<…>` too, before the system folders.'] },
    { q: 'Why does every header start with an include guard such as `#ifndef MATHUTILS_H` / `#define MATHUTILS_H`?',
      options: ['So that a header included twice in one file is pasted only once, avoiding duplicate definitions such as a repeated `struct`', 'So that the linker can find the header\'s functions', 'So that the header compiles faster on the first include', 'So that the macros in the header become local to one function'],
      answer: 0,
      why: 'The first time, the marker macro is defined; the next time it already exists and the preprocessor skips the whole file.',
      wrong: ['', 'The linker never sees headers; it works on object files and libraries.', 'The first inclusion is processed in full either way; the guard only skips later ones.', 'Macros are never local to a function; they apply from their `#define` to the end of the file.'] },
  ] },
];
