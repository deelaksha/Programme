export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'list'; items: string[] }
  | { t: 'note'; tone: 'tip' | 'warn' | 'info'; title: string; text: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'code'; code: string; caption?: string }
  /** edge: a lesser-known scenario, shown with an "Edge case" label; learners predict the output before running. */
  | { t: 'example'; title: string; explain: string; code: string; stdin?: string; args?: string; tryThis?: string[]; edge?: boolean }
  | { t: 'typecard'; name: string; kind: 'char' | 'int' | 'float' | 'bool'; bytes: number; range: string; printf: string; scanf?: string; literal: string; header?: string; note?: string }
  | { t: 'uses'; items: { icon: string; title: string; text: string }[] }
  | { t: 'visual'; name: 'pipeline' | 'mainAnatomy' | 'sizes' | 'bits' | 'float' | 'ascii' | 'family' };

export type Lesson = {
  id: string;
  group: string;
  title: string;
  icon: string;
  color: string;
  tagline: string;
  minutes: number;
  keyPoints: string[];
  blocks: Block[];
};

export const GROUPS: Record<string, string> = {
  'Program structure': 'How a C file is put together and where it starts.',
  'Data type foundations': 'What a type is, and how to name and fix values.',
  'Characters & integers': 'Whole-number types, from 1-byte chars to 64-bit integers.',
  'Real numbers, bool & void': 'Decimals, true/false and the empty type.',
  'Mixing types': 'What happens when different types meet.',
};

export const LESSONS: Lesson[] = [
  // ───── HEADERS ─────
  {
    id: 'headers',
    group: 'Program structure',
    title: 'Header files',
    icon: 'FileCode2',
    color: '#7048e8',
    tagline: 'How #include gives your program ready-made tools like printf.',
    minutes: 6,
    keyPoints: ["`#include` copies a header file into your code before compilation.", "Headers **declare** functions; the C library **defines** them and the linker joins them in.", "Use `<...>` for standard headers and `\"...\"` for your own.", "`<stdio.h>` gives you `printf` and `scanf`; other headers add maths, strings and more.", "No semicolon after `#include`, one directive per line.", "Headers hold declarations, macros and typedefs, protected by an include guard."],
    blocks: [
      { t: 'p', text: 'C itself is a small language. It does not know how to print text, read the keyboard, or compute a square root. Those abilities live in the **standard library**, and you tell the compiler about them by including a **header file**.' },
      { t: 'code', caption: 'The first line of almost every C program', code: '#include <stdio.h>' },
      { t: 'list', items: [
        '`#` marks a **preprocessor directive**: an instruction handled *before* real compilation starts.',
        '`include` means "copy the contents of this file here".',
        '`<stdio.h>` is the file: **st**an**d**ard **i**nput/**o**utput **h**eader. It declares `printf`, `scanf`, `puts`, `getchar` and more.',
      ] },
      { t: 'h', text: 'What actually happens' },
      { t: 'p', text: 'Your source file goes through four stages before it becomes a program. Click each stage to see what it does.' },
      { t: 'visual', name: 'pipeline' },
      { t: 'note', tone: 'info', title: 'Headers declare, libraries define', text: 'A header only *announces* that `printf` exists and what arguments it takes (a **declaration**). The real machine code for `printf` lives in the C library, which the **linker** attaches at the end.' },
      { t: 'h', text: "Your first program" },
      { t: 'example', title: 'Your first program', explain: 'Without `#include <stdio.h>` the compiler would not know what `printf` is. Run it, then delete the first line and run again to see the error.',
        code: `#include <stdio.h>

int main(void)
{
    printf("Hello, C!\\n");
    return 0;
}
`, tryThis: ['Delete the #include line and press Run. Read the warning/error.', 'Change the message and add a second printf.'] },
      { t: 'h', text: '<angle brackets> vs "quotes"' },
      { t: 'table', head: ['Form', 'Where the compiler looks', 'Used for'], rows: [
        ['`#include <stdio.h>`', 'System include folders only', 'Standard library and installed libraries'],
        ['`#include "myutils.h"`', 'Your project folder first, then system folders', 'Headers you write yourself'],
      ] },
      { t: 'h', text: 'Headers you will use most' },
      { t: 'table', head: ['Header', 'Gives you', 'Example'], rows: [
        ['`<stdio.h>`', 'Input and output', '`printf`, `scanf`, `puts`, `fgets`'],
        ['`<stdlib.h>`', 'General utilities', '`malloc`, `free`, `atoi`, `rand`, `exit`'],
        ['`<string.h>`', 'String functions', '`strlen`, `strcpy`, `strcmp`'],
        ['`<math.h>`', 'Maths', '`sqrt`, `pow`, `sin`, `fabs`'],
        ['`<ctype.h>`', 'Character tests', '`isdigit`, `isalpha`, `toupper`'],
        ['`<stdbool.h>`', 'Boolean type', '`bool`, `true`, `false`'],
        ['`<stdint.h>`', 'Exact-size integers', '`int32_t`, `uint8_t`'],
        ['`<limits.h>`', 'Integer limits', '`INT_MAX`, `CHAR_MIN`'],
        ['`<float.h>`', 'Floating limits', '`FLT_MAX`, `DBL_EPSILON`'],
        ['`<stddef.h>`', 'Common definitions', '`size_t`, `NULL`, `ptrdiff_t`'],
        ['`<inttypes.h>`', 'Printing exact-size integers', '`PRId32`, `PRIu64`'],
        ['`<time.h>`', 'Date and time', '`time`, `clock`, `difftime`'],
        ['`<assert.h>`', 'Sanity checks', '`assert(x > 0)`'],
        ['`<errno.h>`', 'Error codes', '`errno`, `EDOM`, `ERANGE`'],
        ['`<complex.h>`', 'Complex numbers', '`I`, `creal`, `cabs`'],
      ] },
      { t: 'h', text: "Using several headers" },
      { t: 'example', title: 'Using several headers', explain: 'Each header unlocks a different set of tools. `sqrt` needs `<math.h>`, `toupper` needs `<ctype.h>`, `strlen` needs `<string.h>`.',
        code: `#include <stdio.h>
#include <math.h>
#include <ctype.h>
#include <string.h>

int main(void)
{
    double root = sqrt(144.0);
    char letter = toupper('c');
    size_t len = strlen("hello");

    printf("sqrt(144) = %.1f\\n", root);
    printf("toupper('c') = %c\\n", letter);
    printf("strlen(\\"hello\\") = %zu\\n", len);
    return 0;
}
`, tryThis: ['Try pow(2, 10) from <math.h>.', 'Use isdigit(\'7\') from <ctype.h> and print the result.'] },
      { t: 'h', text: 'What is inside a header?' },
      { t: 'p', text: 'A header mostly holds three kinds of things: **function declarations** (prototypes), **macros** made with `#define`, and **type names** made with `typedef`. Here is a tiny header you might write yourself:' },
      { t: 'code', caption: 'mathutils.h: a header you write yourself', code: `#ifndef MATHUTILS_H      // include guard: skip if already included
#define MATHUTILS_H

#define PI 3.14159        // a macro
int square(int x);        // a declaration (prototype)

#endif` },
      { t: 'p', text: 'The **include guard** (`#ifndef` … `#define` … `#endif`) stops the same header from being pasted twice when several files include it. Most compilers also accept the shorter `#pragma once`.' },
      { t: 'h', text: "Declaration vs definition" },
      { t: 'example', title: 'Declaration vs definition', explain: 'This one file plays both roles. The top part is what a header contains (a promise that `square` exists); the bottom part is what a `.c` file or library contains (the real code).',
        code: `#include <stdio.h>

/* ---- this part would normally live in mathutils.h ---- */
#define PI 3.14159
int square(int x);              /* declaration: name, parameter, return type */

int main(void)
{
    printf("square(7) = %d\\n", square(7));
    printf("PI = %.5f\\n", PI);
    return 0;
}

/* ---- this part would normally live in mathutils.c ---- */
int square(int x)               /* definition: the actual code */
{
    return x * x;
}
`, tryThis: ['Delete the line int square(int x); and run. gcc now meets square() before it has been declared: read the warning.', 'Change PI to 3.0 and run again: the preprocessor replaces every PI before compiling.'] },
      { t: 'note', tone: 'info', title: 'See the preprocessor at work', text: 'Run `gcc -E hello.c` on your own machine to print the file after every `#include` has been pasted in. On Linux, programs that use `<math.h>` may also need `-lm` at the end of the gcc command to link the maths library.' },
      { t: 'note', tone: 'warn', title: 'Common mistakes', text: 'No semicolon after `#include`. Spelling counts: `<stdio.h>` not `<studio.h>`. Each directive goes on its own line.' },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Cpu", "title": "Device drivers & firmware", "text": "Chip makers ship headers such as `stm32f4xx.h` that declare every register and function of a microcontroller."}, {"icon": "Database", "title": "Libraries you can reuse", "text": "SQLite, OpenSSL and zlib are used through one header each (`sqlite3.h`, `zlib.h`); you never read their source."}, {"icon": "Boxes", "title": "Large projects", "text": "The Linux kernel splits millions of lines into `.c` files that share declarations through thousands of headers."}] },
      { t: 'example', title: "Savings calculator", explain: "A practical program that only works because `<math.h>` gives us `pow`. Change the rate or years.",
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double principal = 10000.0;   // amount deposited
    double rate      = 0.07;      // 7% interest per year
    int    years     = 5;

    double amount = principal * pow(1 + rate, years);   // compound interest

    printf("Deposit         : %10.2f\\n", principal);
    printf("After %d years   : %10.2f\\n", years, amount);
    printf("Interest earned : %10.2f\\n", amount - principal);
    return 0;
}
`, tryThis: ["Set years to 30. How much does compounding add?"] },
    ],
  },

  // ───── MAIN ─────
  {
    id: 'main',
    group: 'Program structure',
    title: 'The main() function',
    icon: 'Rocket',
    color: '#1c7ed6',
    tagline: 'Where every C program starts, and how it reports success or failure.',
    minutes: 7,
    keyPoints: ["Every program has exactly one `main`; execution starts there.", "Write `int main(void)`, or `int main(int argc, char *argv[])` for command-line arguments.", "`return 0;` means success; any non-zero value means failure.", "Statements run top to bottom, and nothing after `return` runs.", "`argc` counts the arguments and `argv[0]` is the program name.", "Comments (`//`, `/* */`) and whitespace are ignored by the compiler.", "Arguments arrive as strings: convert with `atoi` / `atof`."],
    blocks: [
      { t: 'p', text: 'When you run a C program, the operating system calls one specific function: `main`. Execution starts at its first `{` and the program ends when `main` returns.' },
      { t: 'h', text: 'Anatomy of main' },
      { t: 'p', text: 'Hover or tap each part of the code to learn what it means.' },
      { t: 'visual', name: 'mainAnatomy' },
      { t: 'h', text: 'Two standard forms' },
      { t: 'table', head: ['Form', 'When to use'], rows: [
        ['`int main(void)`', 'Your program takes no command-line arguments. Use this by default.'],
        ['`int main(int argc, char *argv[])`', 'Your program reads arguments typed after its name, e.g. `./prog file.txt`.'],
      ] },
      { t: 'note', tone: 'warn', title: 'Avoid void main()', text: 'Some old books write `void main()`. It is not standard C. `main` must return an `int`, because the operating system expects a number back.' },
      { t: 'h', text: 'The return value: exit status' },
      { t: 'p', text: '`return 0;` tells the operating system "everything went fine". Any non-zero number means "something went wrong". Shell scripts and other programs check this number. The output panel below each editor shows the exit code your program returned.' },
      { t: 'example', title: 'Return a different exit code', explain: 'Run this and look at the **exit code** badge in the output. Then change `return 3;` to `return 0;`.',
        code: `#include <stdio.h>

int main(void)
{
    printf("Something went wrong, reporting failure...\\n");
    return 3;
}
`, tryThis: ['Change the return value and watch the exit code badge change.', 'Use EXIT_SUCCESS / EXIT_FAILURE: add #include <stdlib.h> and return EXIT_FAILURE;'] },
      { t: 'example', edge: true, title: "What does return 256 report?", explain: "On Linux and macOS the exit status is only 8 bits (0 to 255): the shell sees `status & 0xFF`. So 256 becomes **0**, which means *success*, even though the program meant to fail. Likewise `return -1;` shows up as 255. Keep exit codes between 0 and 125.",
        code: `#include <stdio.h>

int main(void)
{
    int status = 256;

    printf("returning %d...\\n", status);
    return status;               // the OS keeps only the low 8 bits
}
`, tryThis: ["Return 257, then -1, and read the exit code badge each time."] },
      { t: 'h', text: "Other ways to end a program" },
      { t: 'table', head: ['Way to end', 'Needs', 'Meaning'], rows: [
        ['`return 0;` / `return EXIT_SUCCESS;`', '`<stdlib.h>` for the name', 'Success'],
        ['`return 1;` / `return EXIT_FAILURE;`', '`<stdlib.h>` for the name', 'Failure'],
        ['`exit(n);`', '`<stdlib.h>`', 'End the program immediately, from any function'],
        ['Reaching the final `}` of main', '–', 'Same as `return 0;` (C99 and later)'],
      ] },
      { t: 'note', tone: 'tip', title: 'Check the exit code yourself', text: 'In a Linux or macOS terminal, run your program and then type `echo $?` to print the exit code it returned.' },
      { t: 'example', edge: true, title: "main with no return statement", explain: "Since C99, reaching the closing `}` of `main` is the same as `return 0;`, so the exit code is **0** and gcc does not warn. This rule is special to `main`: any other `int` function that falls off its end returns garbage (gcc warns with `-Wall`).",
        code: `#include <stdio.h>

int main(void)
{
    printf("no return statement below\\n");
}
`, tryThis: ["Add return 4; before the closing brace and compare the exit code."] },
      { t: 'h', text: 'Statements run top to bottom' },
      { t: 'example', title: 'Order of execution', explain: 'Statements inside `main` run in order. Nothing after `return` runs.',
        code: `#include <stdio.h>

int main(void)
{
    printf("1. main starts\\n");
    printf("2. doing some work\\n");
    printf("3. about to return\\n");
    return 0;
    printf("4. you will never see this\\n");
}
`, tryThis: ['Move the return statement above line 2 and predict the output before running.'] },
      { t: 'h', text: 'Comments and whitespace' },
      { t: 'p', text: '**Comments** are notes for humans. The preprocessor removes them, so they never affect the program. **Whitespace** (spaces, tabs, blank lines) is ignored too, which is why you are free to indent code to make it readable.' },
      { t: 'code', code: `// a single-line comment: runs to the end of the line (C99 and later)

/* a block comment
   can span several lines */

int x = 5;   /* comments can also sit at the end of a line */` },
      { t: 'note', tone: 'warn', title: 'Block comments do not nest', text: 'In `/* outer /* inner */ still outer? */` the first `*/` ends the comment, so `still outer? */` becomes a syntax error.' },
      { t: 'example', title: 'Comments change nothing', explain: 'Both `printf` calls are identical to the compiler. The commented-out line does not run at all.',
        code: `#include <stdio.h>

int main(void)
{
    // print a greeting
    printf("Hello\\n");

    /* printf("this line is switched off\\n"); */

    printf(   "Spacing"    " does not matter\\n"   );   // strings next to each other are joined
    return 0;
}
`, tryThis: ['Remove the /* */ around the switched-off line and run again.'] },
      { t: 'h', text: 'Reading command-line arguments' },
      { t: 'p', text: '`argc` (argument count) is how many words were typed, including the program name. `argv` (argument vector) holds those words as strings. In the examples below, type arguments into the **arguments** box (click **Args** in the toolbar to show it on any editor).' },
      { t: 'example', title: 'argc and argv', explain: '`argv[0]` is always the program name. The **arguments** box above the output holds the words typed after it: change them and run again.', args: 'apple banana 42',
        code: `#include <stdio.h>

int main(int argc, char *argv[])
{
    printf("argc = %d\\n", argc);
    for (int i = 0; i < argc; i++)
        printf("argv[%d] = %s\\n", i, argv[i]);
    return 0;
}
` },
      { t: 'h', text: "Arguments are strings" },
      { t: 'p', text: 'Every argument arrives as a **string**, even if it looks like a number. Convert it with `atoi` (to `int`) or `atof` (to `double`) from `<stdlib.h>`. `argv[argc]` is always `NULL`, marking the end of the list.' },
      { t: 'example', title: 'Turning arguments into numbers', explain: 'With fewer than two arguments the program prints how to use it and returns `EXIT_FAILURE`. Try deleting the arguments.', args: '12 30',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc < 3) {
        printf("usage: %s <a> <b>\\n", argv[0]);
        return EXIT_FAILURE;
    }
    int a = atoi(argv[1]);      // "12" -> 12
    int b = atoi(argv[2]);      // "30" -> 30
    printf("%d + %d = %d\\n", a, b, a + b);
    return EXIT_SUCCESS;
}
`, tryThis: ['Change the arguments to 7 abc. What does atoi("abc") give?'] },
      { t: 'note', tone: 'tip', title: 'Remember', text: 'Exactly one `main` per program. Curly braces `{ }` mark its body. Every statement ends with `;`.' },
      { t: 'example', edge: true, title: "Is 10 less than 9?", args: "10 9", explain: "Compared as **strings** with `strcmp`, \"10\" comes before \"9\" because the first characters `'1'` and `'9'` decide it, exactly like dictionary order. Compared as **numbers** after `atoi`, 10 is bigger. Sorting file names like `img10.png` / `img9.png` runs into the same thing.",
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[])
{
    if (argc < 3) {
        printf("give two numbers\\n");
        return 1;
    }
    int a = atoi(argv[1]), b = atoi(argv[2]);

    printf("as strings: %s %s %s\\n", argv[1],
           strcmp(argv[1], argv[2]) < 0 ? "<" : ">=", argv[2]);
    printf("as numbers: %d %s %d\\n", a, a < b ? "<" : ">=", b);
    return 0;
}
`, tryThis: ["Change the arguments to 100 20. Which comparison is right?"] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Terminal", "title": "Every command-line tool", "text": "`ls -l`, `grep error log.txt` and `git commit` are C-style programs: `main` reads `argv` to know what you asked for."}, {"icon": "Workflow", "title": "Scripts and CI pipelines", "text": "`make` and CI systems stop the build when a program returns non-zero. That is how a failing test fails the whole build."}, {"icon": "Server", "title": "Servers and daemons", "text": "Web servers such as nginx start in `main`, read their options, then run until stopped."}] },
      { t: 'example', title: "A tiny command-line calculator", explain: "Works like a real Unix tool: reads `argv`, prints errors to `stderr`, and returns different exit codes for different problems. Edit the **arguments** box.", args: "12 x 4",
        code: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 4) {
        fprintf(stderr, "usage: %s <num> <+|-|x|/> <num>\\n", argv[0]);
        return 2;                         // 2 = used wrongly, like many Unix tools
    }
    double a  = atof(argv[1]);
    double b  = atof(argv[3]);
    char   op = argv[2][0];

    switch (op) {
    case '+': printf("%g\\n", a + b); break;
    case '-': printf("%g\\n", a - b); break;
    case 'x': printf("%g\\n", a * b); break;
    case '/':
        if (b == 0) { fprintf(stderr, "error: divide by zero\\n"); return 1; }
        printf("%g\\n", a / b);
        break;
    default:
        fprintf(stderr, "error: unknown operator '%c'\\n", op);
        return 1;
    }
    return 0;
}
`, tryThis: ["Try 7 / 0, then just 7, and watch the exit code change."] },
    ],
  },

  // ───── TYPES-OVERVIEW ─────
  {
    id: 'types-overview',
    group: 'Data type foundations',
    title: 'Data types overview',
    icon: 'Boxes',
    color: '#0ca678',
    tagline: 'Every basic type in C, its size, its range and how to print it.',
    minutes: 8,
    keyPoints: ["A type decides **how many bytes** a variable uses and **how its bits are read**.", "Families: character, integer, floating point, boolean, `void` and exact-width types.", "Sizes vary by system: check with `sizeof`, printed with `%zu`.", "`<limits.h>` and `<float.h>` give exact ranges such as `INT_MAX`.", "Each type has its own `printf` specifier: `%d`, `%ld`, `%f`, `%c`…", "Arrays, pointers, structs, unions and enums are built from the basic types."],
    blocks: [
      { t: 'p', text: 'A **data type** tells the compiler two things about a variable: **how many bytes** of memory to reserve, and **how to interpret** the bits stored there. The same 8 bits can mean the letter `A`, the number 65, or part of a decimal number, depending on the type.' },
      { t: 'code', caption: 'Declaring variables: type, then name', code: `int    age    = 21;
double price  = 9.99;
char   grade  = 'A';` },
      { t: 'h', text: 'The family tree' },
      { t: 'visual', name: 'family' },
      { t: 'h', text: 'How big is each type?' },
      { t: 'p', text: 'Each square is one byte (8 bits). Sizes below are for a typical 64-bit Linux or macOS machine, which is what runs your code here.' },
      { t: 'visual', name: 'sizes' },
      { t: 'h', text: 'Complete reference table' },
      { t: 'table', head: ['Type', 'Bytes*', 'Range (typical)', 'printf'], rows: [
        ['`char`', '1', '-128 to 127 (or 0 to 255)', '`%c` / `%d`'],
        ['`signed char`', '1', '-128 to 127', '`%hhd`'],
        ['`unsigned char`', '1', '0 to 255', '`%hhu`'],
        ['`short`', '2', '-32,768 to 32,767', '`%hd`'],
        ['`unsigned short`', '2', '0 to 65,535', '`%hu`'],
        ['`int`', '4', '-2,147,483,648 to 2,147,483,647', '`%d`'],
        ['`unsigned int`', '4', '0 to 4,294,967,295', '`%u`'],
        ['`long`', '8', 'about ±9.22 × 10¹⁸', '`%ld`'],
        ['`unsigned long`', '8', '0 to about 1.84 × 10¹⁹', '`%lu`'],
        ['`long long`', '8', 'about ±9.22 × 10¹⁸', '`%lld`'],
        ['`unsigned long long`', '8', '0 to about 1.84 × 10¹⁹', '`%llu`'],
        ['`float`', '4', '±3.4 × 10³⁸, ~7 digits', '`%f`'],
        ['`double`', '8', '±1.7 × 10³⁰⁸, ~15 digits', '`%f` / `%lf`'],
        ['`long double`', '16', '±1.1 × 10⁴⁹³², ~18 digits', '`%Lf`'],
        ['`_Bool` / `bool`', '1', '0 or 1', '`%d`'],
        ['`float _Complex`', '8', 'two floats (real, imaginary)', 'via `crealf`/`cimagf`'],
        ['`double _Complex`', '16', 'two doubles', 'via `creal`/`cimag`'],
        ['`void`', '–', 'no value', '–'],
      ] },
      { t: 'note', tone: 'info', title: '*Sizes are not fixed by the standard', text: 'C only guarantees minimums: `char` is 1 byte, `short` and `int` at least 16 bits, `long` at least 32 bits, `long long` at least 64 bits. On 64-bit Windows `long` is 4 bytes. Use `sizeof` to check, or `<stdint.h>` types when you need an exact size.' },
      { t: 'h', text: 'Format specifiers cheat sheet' },
      { t: 'p', text: 'Every `%` code in `printf` must match the type of the value you pass. A mismatch prints garbage, and gcc warns about it.' },
      { t: 'table', head: ['Specifier', 'Prints', 'Example output'], rows: [
        ['`%d` or `%i`', '`int` as decimal', '-42'],
        ['`%u`', '`unsigned int`', '42'],
        ['`%hd` `%ld` `%lld`', '`short`, `long`, `long long`', '42'],
        ['`%hhd` `%hhu`', '`signed char` / `unsigned char` as a number', '65'],
        ['`%zu`', '`size_t` (results of sizeof, strlen)', '8'],
        ['`%c`', 'a single character', 'A'],
        ['`%s`', 'a string', 'hello'],
        ['`%f`', '`double` (and `float`) with 6 decimals', '3.140000'],
        ['`%Lf`', '`long double`', '3.140000'],
        ['`%e` / `%g`', 'scientific / shortest form', '3.14e+00 / 3.14'],
        ['`%x` `%X` `%o`', 'hex (lower/upper case), octal', '2a 2A 52'],
        ['`%p`', 'a pointer (memory address)', '0x7ffd5c3a'],
        ['`%%`', 'a literal percent sign', '%'],
      ] },
      { t: 'h', text: "Width, padding and precision" },
      { t: 'table', head: ['Modifier', 'Effect', 'Example', 'Output'], rows: [
        ['width', 'minimum characters, right-aligned', '`%5d`', '`   42`'],
        ['`-`', 'left-align inside the width', '`%-5d|`', '`42   |`'],
        ['`0`', 'pad with zeros', '`%05d`', '`00042`'],
        ['`+`', 'always show the sign', '`%+d`', '`+42`'],
        ['`.N`', 'N decimals (floating point)', '`%.2f`', '`3.14`'],
      ] },
      { t: 'example', title: 'Formatting playground', explain: 'Square brackets make the width and padding visible.',
        code: `#include <stdio.h>

int main(void)
{
    int    n = 42;
    double x = 3.14159;

    printf("[%d]\\n", n);          // plain
    printf("[%5d]\\n", n);         // width 5, right-aligned
    printf("[%-5d]\\n", n);        // left-aligned
    printf("[%05d]\\n", n);        // zero-padded
    printf("[%+d]\\n", n);         // always show the sign
    printf("[%x] [%X] [%o]\\n", n, n, n);
    printf("[%.2f] [%8.3f] [%e]\\n", x, x, x);
    printf("[%c] [%s] [%%]\\n", 'Z', "text");
    return 0;
}
`, tryThis: ['Print x with %10.1f and %-10.1f| to compare alignment.'] },
      { t: 'note', tone: 'warn', title: 'scanf is stricter than printf', text: '`scanf` needs the **address** of the variable (`&x`), and it needs `%lf` for a `double` (`%f` is for `float`). `printf` uses `%f` for both because a `float` is converted to `double` when passed to it.' },
      { t: 'h', text: "Check sizes on your machine: sizeof" },
      { t: 'example', title: 'Ask the machine: sizeof', explain: '`sizeof(type)` gives the size in bytes. Its result has type `size_t`, printed with `%zu`.',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    printf("char        : %zu byte\\n",  sizeof(char));
    printf("short       : %zu bytes\\n", sizeof(short));
    printf("int         : %zu bytes\\n", sizeof(int));
    printf("long        : %zu bytes\\n", sizeof(long));
    printf("long long   : %zu bytes\\n", sizeof(long long));
    printf("float       : %zu bytes\\n", sizeof(float));
    printf("double      : %zu bytes\\n", sizeof(double));
    printf("long double : %zu bytes\\n", sizeof(long double));
    printf("bool        : %zu byte\\n",  sizeof(bool));
    return 0;
}
`, tryThis: ['Add a line for unsigned int. Is it different from int?', 'Declare int x; and print sizeof x (no parentheses needed for variables).'] },
      { t: 'h', text: "Exact limits: <limits.h> and <float.h>" },
      { t: 'example', title: 'Exact limits from <limits.h> and <float.h>', explain: 'Instead of memorising ranges, use the constants the library provides.',
        code: `#include <stdio.h>
#include <limits.h>
#include <float.h>

int main(void)
{
    printf("CHAR  : %d to %d\\n", CHAR_MIN, CHAR_MAX);
    printf("SHORT : %d to %d\\n", SHRT_MIN, SHRT_MAX);
    printf("INT   : %d to %d\\n", INT_MIN, INT_MAX);
    printf("UINT  : 0 to %u\\n", UINT_MAX);
    printf("LONG  : %ld to %ld\\n", LONG_MIN, LONG_MAX);
    printf("LLONG : %lld to %lld\\n", LLONG_MIN, LLONG_MAX);
    printf("FLT_MAX = %e\\n", FLT_MAX);
    printf("DBL_MAX = %e\\n", DBL_MAX);
    return 0;
}
` },
      { t: 'h', text: 'Beyond the basic types' },
      { t: 'p', text: 'Everything above is a **basic** (built-in) type. C also lets you build new types out of them. You will meet each of these in later lessons; for now it is enough to recognise them.' },
      { t: 'table', head: ['Kind', 'Example', 'What it is'], rows: [
        ['Array', '`int marks[5];`', 'Several values of one type, side by side in memory'],
        ['String', '`char name[] = "Ann";`', 'A `char` array that ends with `\'\\0\'`'],
        ['Pointer', '`int *p = &x;`', 'Holds the memory address of another value'],
        ['Structure', '`struct point { int x, y; };`', 'Groups values of different types under one name'],
        ['Union', '`union num { int i; float f; };`', 'Members share the same memory; one used at a time'],
        ['Enumeration', '`enum color { RED, GREEN };`', 'Named integer constants (see the next lesson)'],
        ['Function type', '`int (*op)(int, int);`', 'The type of a function, used through pointers'],
      ] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Cpu", "title": "Microcontrollers", "text": "An Arduino Uno has only 2 KB of RAM. Choosing `char` instead of `double` for 500 readings saves 3.5 KB, more than the chip has."}, {"icon": "Gamepad2", "title": "Games and graphics", "text": "Game engines store positions as `float` (4 bytes) rather than `double` so millions of vertices fit in GPU memory."}, {"icon": "FlaskConical", "title": "Science and engineering", "text": "Weather and physics simulations use `double` because small rounding errors grow over millions of steps."}] },
      { t: 'example', title: "Memory budget for a sensor log", explain: "The same 10,000 readings need very different amounts of memory depending on the type you pick.",
        code: `#include <stdio.h>

int main(void)
{
    const int readings = 10000;        // one reading per second, about 2.8 hours

    printf("Storing %d temperature readings:\\n", readings);
    printf("  as double : %6zu bytes\\n", readings * sizeof(double));
    printf("  as float  : %6zu bytes\\n", readings * sizeof(float));
    printf("  as short  : %6zu bytes (tenths of a degree)\\n", readings * sizeof(short));
    printf("  as char   : %6zu bytes (whole degrees only)\\n", readings * sizeof(char));
    return 0;
}
` },
    ],
  },

  // ───── VARIABLES ─────
  {
    id: 'variables',
    group: 'Data type foundations',
    title: 'Variables, literals and constants',
    icon: 'Variable',
    color: '#5c940d',
    tagline: 'Naming, creating and protecting the values your types describe.',
    minutes: 10,
    keyPoints: ["Declare before use: `type name = value;`.", "Names start with a letter or `_`, use only letters, digits and `_`, and cannot be keywords.", "Always initialise local variables; otherwise they hold garbage.", "A variable lives inside the `{ }` block where it is declared.", "Literals have types: `42` is int, `3.14` is double, `3.14f` is float, `'A'` is int.", "`const` makes a typed read-only variable; `#define` is text replacement.", "`enum` names integer constants; `typedef` gives a type a new name."],
    blocks: [
      { t: 'p', text: 'A **variable** is a named box in memory. Its **type** fixes the size of the box and how the bits inside are read; its **name** lets you use it. You must declare a variable before you use it.' },
      { t: 'code', caption: 'Declare, initialise, assign', code: `int count;            // declaration: reserves memory (value unknown!)
int total = 0;        // declaration + initialisation
total = 15;           // assignment: change the value later
int a = 1, b = 2, c;  // several variables of one type on one line` },
      { t: 'h', text: 'Naming rules' },
      { t: 'table', head: ['Rule', 'Valid', 'Invalid'], rows: [
        ['Start with a letter or `_`', '`count`, `_tmp`', '`2count`'],
        ['Only letters, digits and `_`', '`max_value`, `x2`', '`max-value`, `my var`, `price$`'],
        ['Case-sensitive', '`total` and `Total` are different', '–'],
        ['Not a keyword', '`integer`, `returnValue`', '`int`, `return`, `float`'],
      ] },
      { t: 'code', caption: 'All C17 keywords (you cannot use these as names)', code: `auto      break     case      char      const     continue  default
do        double    else      enum      extern    float     for
goto      if        inline    int       long      register  restrict
return    short     signed    sizeof    static    struct    switch
typedef   union     unsigned  void      volatile  while
_Alignas  _Alignof  _Atomic   _Bool     _Complex  _Generic  _Imaginary
_Noreturn _Static_assert      _Thread_local` },
      { t: 'note', tone: 'warn', title: 'Always initialise', text: 'A local variable that is declared but not given a value holds **garbage**: whatever bits were left in that memory. Reading it is undefined behaviour. gcc warns with `-Wall` ("may be used uninitialized").' },
      { t: 'example', edge: true, title: "Which variables start at zero?", explain: "Variables with **static storage** (file scope, or marked `static`) are set to 0 automatically. Ordinary locals are not: without `= 0`, `local` would hold leftover garbage, reading it is undefined behaviour, and gcc `-Wall` warns that it *is used uninitialized*. That is why this program initialises it.",
        code: `#include <stdio.h>

int global_count;                // file scope: always starts at 0

int main(void)
{
    static int calls;            // static: also starts at 0
    int local = 0;               // local: garbage unless you set it

    printf("global_count = %d\\n", global_count);
    printf("calls        = %d\\n", calls);
    printf("local        = %d\\n", local);
    return 0;
}
`, tryThis: ["Remove = 0 from local and read gcc's warning (the value printed may be anything)."] },
      { t: 'h', text: 'Scope: where a variable exists' },
      { t: 'p', text: 'A variable declared inside `{ }` exists only inside those braces (**block scope**). One declared outside every function exists for the whole file (**file scope**, often called a global). An inner variable with the same name hides the outer one.' },
      { t: 'example', title: 'Block scope and shadowing', explain: 'The inner `x` is a brand-new variable. When its block ends, the outer `x` is visible again.',
        code: `#include <stdio.h>

int global = 100;               // file scope: visible in every function below

int main(void)
{
    int x = 1;                  // block scope: lives inside main
    {
        int x = 2;              // a NEW x that hides the outer one
        printf("inner x = %d\\n", x);
    }
    printf("outer x = %d\\n", x);
    printf("global  = %d\\n", global);
    return 0;
}
`, tryThis: ['Try to print the inner x after its closing brace. Read the error.'] },
      { t: 'example', edge: true, title: "Which total does the loop change?", explain: "The `int total = 0;` inside the loop body is a **new** variable that hides the outer one and is re-created (at 0) on every pass. All the additions go into it and vanish at the closing brace, so the outer `total` stays **0**. Likewise the loop's own `int i` leaves the outer `i` at 100. gcc's `-Wshadow` (not part of `-Wall`) warns about both.",
        code: `#include <stdio.h>

int main(void)
{
    int i = 100;
    for (int i = 0; i < 3; i++)         // a new i, local to the loop
        printf("loop i = %d\\n", i);
    printf("after loop, i = %d\\n", i);

    int total = 0;
    for (int k = 1; k <= 3; k++) {
        int total = 0;                  // shadows the outer total!
        total += k;
    }
    printf("total = %d (expected 6)\\n", total);
    return 0;
}
`, tryThis: ["Delete the word int inside the second loop and run again."] },
      { t: 'h', text: 'Literals: values written in code' },
      { t: 'p', text: 'A **literal** is a value typed directly into the source. Literals have types too, and a suffix or prefix changes that type.' },
      { t: 'table', head: ['Literal', 'Type', 'Note'], rows: [
        ['`42`', '`int`', 'plain whole number'],
        ['`42u`', '`unsigned int`', '`u` suffix'],
        ['`42L` / `42LL`', '`long` / `long long`', '`L`, `LL` suffixes'],
        ['`42ULL`', '`unsigned long long`', 'suffixes combine'],
        ['`0x2A`', '`int`', 'hexadecimal (42)'],
        ['`052`', '`int`', 'octal, because of the leading 0 (42)'],
        ['`3.14`', '`double`', 'default for decimals'],
        ['`3.14f`', '`float`', '`f` suffix'],
        ['`3.14L`', '`long double`', '`L` suffix'],
        ['`1e6`', '`double`', 'scientific: 1 × 10⁶'],
        ['`\'A\'`', '`int`', 'yes, in C a character literal is an int'],
        ['`"hi"`', '`char[3]`', 'string: h, i and the hidden `\\0`'],
      ] },
      { t: 'example', title: 'Literal types revealed by sizeof', explain: '`sizeof` tells you the size of the type each literal has.',
        code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 42     = %zu\\n", sizeof 42);
    printf("sizeof 42LL   = %zu\\n", sizeof 42LL);
    printf("sizeof 3.14f  = %zu\\n", sizeof 3.14f);
    printf("sizeof 3.14   = %zu\\n", sizeof 3.14);
    printf("sizeof 3.14L  = %zu\\n", sizeof 3.14L);
    printf("sizeof 'A'    = %zu\\n", sizeof 'A');
    printf("sizeof \\"hi\\"   = %zu\\n", sizeof "hi");
    printf("010 = %d (octal!)\\n", 010);
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'A leading zero means octal', text: '`int code = 010;` stores **8**, not 10. Never pad decimal numbers with zeros in C source.' },
      { t: 'h', text: 'Constants: const and #define' },
      { t: 'p', text: 'Use a constant for a value that must not change, such as a tax rate or a limit. C gives you two ways.' },
      { t: 'example', title: 'const and #define', explain: '`MAX_STUDENTS` is replaced by `40` before compilation. `TAX_RATE` and `year` are real variables that the compiler refuses to let you change.',
        code: `#include <stdio.h>

#define MAX_STUDENTS 40          // macro: plain text replacement
const double TAX_RATE = 0.18;    // typed, read-only variable

int main(void)
{
    const int year = 2026;
    printf("max students: %d\\n", MAX_STUDENTS);
    printf("tax rate    : %.2f\\n", TAX_RATE);
    printf("year        : %d\\n", year);
    // year = 2027;              // remove the // to see the error
    return 0;
}
`, tryThis: ['Uncomment year = 2027; and run. Read the error message.'] },
      { t: 'table', head: ['', '`#define`', '`const`'], rows: [
        ['Has a type', 'No, just text', 'Yes'],
        ['Checked by the compiler', 'Only after replacement', 'Yes'],
        ['Follows `{ }` scope', 'No, valid to end of file', 'Yes'],
        ['Typical naming', '`ALL_CAPS`', 'any'],
      ] },
      { t: 'h', text: 'enum: named integer constants' },
      { t: 'p', text: 'An **enumeration** gives names to a set of related integer values. Unless you say otherwise they count up from 0.' },
      { t: 'example', title: 'Days and levels', explain: '`WED` is just the int 2, and `HIGH` is 10 because we set it.',
        code: `#include <stdio.h>

enum Weekday { MON, TUE, WED, THU, FRI, SAT, SUN };   // 0, 1, 2, ...
enum Level   { LOW = 1, MEDIUM = 5, HIGH = 10 };

int main(void)
{
    enum Weekday today = WED;
    enum Level   l     = HIGH;

    printf("WED = %d, SUN = %d\\n", today, SUN);
    printf("HIGH = %d\\n", l);
    printf("sizeof(enum Weekday) = %zu\\n", sizeof(enum Weekday));
    return 0;
}
` },
      { t: 'h', text: 'typedef: new names for types' },
      { t: 'p', text: '`typedef` does not create a new type; it gives an existing type a second, more meaningful name. `size_t` and `uint8_t` are themselves typedefs from the standard headers.' },
      { t: 'example', title: 'Giving types meaningful names', explain: '`byte` is now another name for `unsigned char`, and `meters` for `double`.',
        code: `#include <stdio.h>

typedef unsigned char byte;
typedef double        meters;

int main(void)
{
    byte   b      = 200;
    meters height = 1.75;

    printf("b = %d (%zu byte)\\n", b, sizeof(byte));
    printf("height = %.2f m\\n", height);
    return 0;
}
` },
      { t: 'h', text: 'Type qualifiers' },
      { t: 'table', head: ['Qualifier', 'Meaning', 'Typical use'], rows: [
        ['`const`', 'Read-only after initialisation', 'Fixed values, read-only function parameters'],
        ['`volatile`', 'May change outside the program\'s control; always re-read it', 'Hardware registers, signal flags'],
        ['`restrict`', 'Promise: this pointer is the only way to reach that memory', 'Fast library functions like `memcpy`'],
        ['`_Atomic`', 'Safe to share between threads', 'Counters in multi-threaded code'],
      ] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Settings", "title": "Configuration limits", "text": "Servers define limits like `#define MAX_CLIENTS 1024` or `const int TIMEOUT_MS = 3000` in one place instead of scattering numbers."}, {"icon": "TrafficCone", "title": "State machines", "text": "Traffic lights, vending machines and network connections track their state with an `enum` such as `CONNECTING`, `OPEN`, `CLOSED`."}, {"icon": "Tags", "title": "Readable APIs", "text": "POSIX uses typedefs like `pid_t` (process id) and `time_t` (timestamp) so the purpose of a value is clear from its type."}] },
      { t: 'example', title: "Traffic-light controller", explain: "An `enum` names the states, `const` arrays hold fixed timings, and `#define` sets how many cycles to run.",
        code: `#include <stdio.h>

#define CYCLES 2

enum Light { RED, GREEN, YELLOW };
const char *const NAMES[]   = { "RED", "GREEN", "YELLOW" };
const int         SECONDS[] = { 30, 25, 5 };      // how long each light stays on

int main(void)
{
    enum Light light = RED;
    int clock = 0;

    for (int step = 0; step < 3 * CYCLES; step++) {
        printf("t=%3d s  %-6s for %2d s\\n", clock, NAMES[light], SECONDS[light]);
        clock += SECONDS[light];
        light = (light + 1) % 3;                  // RED -> GREEN -> YELLOW -> RED
    }
    return 0;
}
`, tryThis: ["Add a fourth state, RED_AMBER, between RED and GREEN (update NAMES, SECONDS and the % 3)."] },
    ],
  },

  // ───── CHAR ─────
  {
    id: 'char',
    group: 'Characters & integers',
    title: 'char: characters',
    icon: 'CaseSensitive',
    color: '#f08c00',
    tagline: 'A char is a tiny 1-byte integer that we usually show as a letter.',
    minutes: 7,
    keyPoints: ["A `char` is a 1-byte number shown as a character through the ASCII table.", "`'A'` (single quotes) is one char; `\"A\"` (double quotes) is a string.", "`%c` prints the character, `%d` prints its code.", "`unsigned char` holds 0 to 255 and `signed char` holds -128 to 127.", "Escape sequences like `\\n` and `\\0` are single characters.", "Use `\" %c\"` in scanf to skip the leftover newline; `getchar` returns an `int` so it can return `EOF`."],
    blocks: [
      { t: 'p', text: 'A `char` holds a single character such as `\'A\'`, `\'z\'`, `\'7\'` or `\'\\n\'`. Under the hood it is just a **number**: the character\'s code in the **ASCII** table. `\'A\'` is stored as 65.' },
      { t: 'code', code: `char letter = 'A';     // single quotes for one character
char digit  = '7';     // the character 7, stored as 55
char newline = '\\n';   // an escape sequence, stored as 10` },
      { t: 'note', tone: 'warn', title: 'Single vs double quotes', text: '`\'A\'` is one character (a `char`). `"A"` is a **string**: the character A followed by a hidden `\\0`, so 2 bytes. They are not interchangeable.' },
      { t: 'h', text: 'Explore the ASCII table' },
      { t: 'p', text: 'Click any character to see the number C actually stores.' },
      { t: 'visual', name: 'ascii' },
      { t: 'h', text: "Same bits, two views" },
      { t: 'example', title: 'Same bits, two views', explain: '`%c` prints the variable as a character, `%d` prints the very same value as a number.',
        code: `#include <stdio.h>

int main(void)
{
    char ch = 'A';

    printf("As a character: %c\\n", ch);
    printf("As a number   : %d\\n", ch);

    char next = ch + 1;          // arithmetic works: chars are numbers
    printf("ch + 1        : %c (%d)\\n", next, next);

    char lower = ch + 32;        // 'a' is 32 places after 'A'
    printf("Lowercase     : %c\\n", lower);
    return 0;
}
`, tryThis: ['Set ch = 97 (no quotes). What letter prints?', 'Print \'0\' with %d. Why is it 48, not 0?'] },
      { t: 'h', text: 'Three kinds of char' },
      { t: 'table', head: ['Type', 'Range', 'Use it for'], rows: [
        ['`char`', '-128..127 or 0..255 (compiler decides)', 'Text characters'],
        ['`signed char`', '-128 to 127', 'Small signed numbers'],
        ['`unsigned char`', '0 to 255', 'Raw bytes (files, network, images)'],
      ] },
      { t: 'example', title: 'signed vs unsigned char', explain: 'Both store the same 8 bits `11111111`. A `signed char` reads them as -1, an `unsigned char` reads them as 255.',
        code: `#include <stdio.h>

int main(void)
{
    signed char   s = -1;
    unsigned char u = 255;

    printf("signed char   s = %d\\n", s);
    printf("unsigned char u = %d\\n", u);

    unsigned char wrap = 255;
    wrap = wrap + 1;             // only 8 bits: 256 does not fit
    printf("255 + 1 in unsigned char = %d\\n", wrap);
    return 0;
}
`, tryThis: ['Try signed char s = 127; s = s + 1; and print it.'] },
      { t: 'h', text: "char" },
      { t: 'typecard', name: "char", kind: "char", bytes: 1, range: "-128 to 127 or 0 to 255", printf: "%c (as a letter), %d (as a number)", scanf: "%c", literal: "'A'", note: "Signed on x86 Linux and Windows, unsigned on most ARM systems." },
      { t: 'p', text: "Plain `char` is the type for **text**. Every string in C is an array of `char` ending with `'\\0'`. Whether a plain `char` can be negative is left to the compiler, so use it for characters, not for arithmetic." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Letters, words, file names, user input, any text." },
      { t: 'example', title: "Text is just chars", explain: "A string literal is stored as `char`s plus a terminating `'\\0'`. `CHAR_MIN` tells you whether plain `char` is signed here.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    char word[] = { 'C', 'o', 'd', 'e', '\\0' };   // same as "Code"

    printf("word = %s\\n", word);
    printf("letters = %zu, bytes = %zu (incl. '\\\\0')\\n", sizeof word - 1, sizeof word);
    printf("plain char range here: %d to %d\\n", CHAR_MIN, CHAR_MAX);
    printf("char is %s on this machine\\n", CHAR_MIN < 0 ? "signed" : "unsigned");
    return 0;
}
`, tryThis: ["Change 'C' to 'K' and run."] },
      { t: 'example', edge: true, title: "What type is c + 1?", explain: "Arithmetic on a `char` is done in `int`: `c + 1` is the int 98, which `%c` shows as `b` and `%d` shows as `98`. That is why `sizeof(c + 1)` is 4, not 1. Letters are consecutive in ASCII, so `'z' - 'a'` is 25.",
        code: `#include <stdio.h>

int main(void)
{
    char c = 'a';

    printf("c + 1 as %%c : %c\\n", c + 1);
    printf("c + 1 as %%d : %d\\n", c + 1);
    printf("sizeof c      = %zu\\n", sizeof c);
    printf("sizeof(c + 1) = %zu\\n", sizeof(c + 1));
    printf("'z' - 'a'     = %d\\n", 'z' - 'a');
    return 0;
}
`, tryThis: ["Print c - 32 with %c. Why does it give an uppercase letter?"] },
      { t: 'example', edge: true, title: "Is the byte 0xE9 negative?", explain: "On x86-64 Linux plain `char` is signed, so the byte 0xE9 reads as **-23** and `c == 233` is false. On ARM Linux (Raspberry Pi, Android phones) plain `char` is unsigned and the same code prints 233 and yes. Convert to `unsigned char` whenever you treat a `char` as a byte value.",
        code: `#include <stdio.h>

int main(void)
{
    char c     = (char)0xE9;     // the byte for 'e acute' in Latin-1
    int  latin = 0xE9;           // 233

    printf("c as a number    = %d\\n", c);
    printf("c == 233 ?         %s\\n", c == latin ? "yes" : "no");
    printf("(unsigned char)c = %d\\n", (unsigned char)c);
    return 0;
}
`, tryThis: ["Change char c to unsigned char c and run again."] },
      { t: 'h', text: "signed char" },
      { t: 'typecard', name: "signed char", kind: "char", bytes: 1, range: "-128 to 127", printf: "%hhd", scanf: "%hhd", literal: "(signed char)-5", header: "<limits.h>: SCHAR_MIN, SCHAR_MAX" },
      { t: 'p', text: "`signed char` is the smallest **signed integer** in C: one byte that can hold negative numbers. Write `signed` explicitly when you want tiny numbers rather than letters." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Small signed values in memory-tight code: temperature changes, sensor offsets, game tile movements (-1, 0, +1)." },
      { t: 'example', title: "Tiny signed numbers", explain: "`%hhd` prints a `signed char` as a number.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    signed char moves[] = { -1, 0, 1, -3, 5 };     // steps in a grid game
    int position = 10;

    for (int i = 0; i < 5; i++) {
        position += moves[i];
        printf("move %+hhd -> position %d\\n", moves[i], position);
    }
    printf("range: %d to %d\\n", SCHAR_MIN, SCHAR_MAX);
    return 0;
}
` },
      { t: 'example', edge: true, title: "127 + 1: printed vs stored", explain: "`s + 1` is computed as an `int`, so printing it directly gives **128**. Storing 128 back into a `signed char` cannot work: gcc keeps the low 8 bits and you get **-128**. That conversion is implementation-defined (this is gcc on x86-64 Linux), not undefined behaviour like overflowing an `int`.",
        code: `#include <stdio.h>

int main(void)
{
    signed char s = 127;
    signed char t = s + 1;       // 128 does not fit back into a signed char

    printf("s + 1       = %d\\n", s + 1);
    printf("stored in t = %d\\n", t);
    return 0;
}
`, tryThis: ["Start with s = -128 and compute s - 1 instead."] },
      { t: 'example', edge: true, title: "What does %hhd do to 300?", explain: "The `hh` length modifier tells `printf` to convert the value to `signed char` (`%hhu`: `unsigned char`) before printing, so only the low 8 bits survive: 300 - 256 = **44**. With 200, `%hhd` would print -56 while `%hhu` prints 200.",
        code: `#include <stdio.h>

int main(void)
{
    int n = 300;

    printf("%%d   : %d\\n", n);
    printf("%%hhd : %hhd\\n", n);    // printf converts to signed char first
    printf("%%hhu : %hhu\\n", n);
    return 0;
}
`, tryThis: ["Set n = 200 and compare %hhd with %hhu."] },
      { t: 'h', text: "unsigned char" },
      { t: 'typecard', name: "unsigned char", kind: "char", bytes: 1, range: "0 to 255", printf: "%hhu, %02X (hex byte)", scanf: "%hhu", literal: "(unsigned char)200", header: "<limits.h>: UCHAR_MAX" },
      { t: 'p', text: "`unsigned char` is C's **byte**: 8 bits, values 0 to 255, never negative. Any object in memory can be viewed as a sequence of `unsigned char`." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Raw bytes: files, network packets, image pixels (one byte per colour channel), encryption." },
      { t: 'example', title: "Looking at the bytes of an int", explain: "Viewing an `int` through an `unsigned char *` shows its 4 bytes. x86 stores the lowest byte first (little-endian).",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int n = 0x12345678;
    unsigned char *bytes = (unsigned char *)&n;

    for (size_t i = 0; i < sizeof n; i++)
        printf("byte %zu: 0x%02X\\n", i, bytes[i]);
    printf("range: 0 to %d\\n", UCHAR_MAX);
    return 0;
}
`, tryThis: ["Change n to 1 and see where the 01 byte ends up."] },
      { t: 'example', edge: true, title: "Flipping the bits of 0x0F", explain: "`~` works on the promoted `int`, so all 32 bits flip, not just 8: the result is **-16** (0xFFFFFFF0). Cast back to `unsigned char` to get the byte you wanted, 0xF0 = 240. For the same reason `~b == 0xF0` is false, and gcc warns about such comparisons.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned char b = 0x0F;
    int flipped = ~b;                        // b is promoted to int first
    unsigned char byte = (unsigned char)~b;  // keep only the low 8 bits

    printf("~b as int  = %d (0x%X)\\n", flipped, (unsigned)flipped);
    printf("~b as byte = %d (0x%02X)\\n", byte, byte);
    return 0;
}
`, tryThis: ["Try b = 0 instead."] },
      { t: 'example', edge: true, title: "3 - 5 with unsigned chars", explain: "Both bytes are promoted to `int` before subtracting, so `a - b` is **-2** and the test `a - b < 0` really is true. Only when the result is stored back into an `unsigned char` does it wrap, to 254. With `unsigned int` the subtraction itself would wrap.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned char a = 3, b = 5;
    unsigned char stored = a - b;        // squeezed back into 8 bits

    printf("a - b      = %d\\n", a - b);
    printf("stored     = %d\\n", stored);
    printf("a - b < 0 ?  %s\\n", a - b < 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ["Change both variables to unsigned int and print a - b with %u."] },
      { t: 'h', text: 'Escape sequences' },
      { t: 'table', head: ['Write', 'Meaning', 'ASCII'], rows: [
        ['`\\n`', 'New line', '10'], ['`\\t`', 'Tab', '9'], ['`\\\\`', 'Backslash', '92'],
        ['`\\\'`', 'Single quote', '39'], ['`\\"`', 'Double quote', '34'], ['`\\0`', 'Null character (ends strings)', '0'],
      ] },
      { t: 'h', text: "Reading a character with scanf" },
      { t: 'example', title: 'Read a character from input', explain: 'Type a character in the **stdin** box below the editor, then run. `scanf` with `%c` reads one character.',
        stdin: 'k',
        code: `#include <stdio.h>

int main(void)
{
    char c;
    printf("Enter a character: ");
    scanf("%c", &c);
    printf("\\nYou typed '%c', ASCII code %d\\n", c, c);
    return 0;
}
` },
      { t: 'h', text: 'The leftover newline trap' },
      { t: 'p', text: 'When you type a number and press Enter, `scanf("%d")` takes the number but leaves the Enter key (`\'\\n\'`) waiting. A following `scanf("%c")` grabs that newline instead of your next character. A **space before `%c`** tells scanf to skip whitespace first.' },
      { t: 'example', title: 'Why " %c" needs a space', explain: 'The stdin box contains `5`, a newline, then `x`.', stdin: '5\nx',
        code: `#include <stdio.h>

int main(void)
{
    int  n;
    char c1, c2;

    scanf("%d", &n);     // reads 5, leaves '\\n' behind
    scanf("%c", &c1);    // reads that leftover '\\n'!
    scanf(" %c", &c2);   // space skips whitespace, then reads 'x'

    printf("n  = %d\\n", n);
    printf("c1 = %d (10 means newline)\\n", c1);
    printf("c2 = '%c'\\n", c2);
    return 0;
}
` },
      { t: 'h', text: 'getchar, putchar and EOF' },
      { t: 'p', text: '`getchar()` reads one character and `putchar(c)` prints one. `getchar` returns an **`int`**, not a `char`, because it must also be able to return `EOF` (end of input, usually -1), which is not a valid character.' },
      { t: 'example', title: 'Classify every character', explain: 'Reads until the input ends. `ch - \'0\'` turns a digit character into its number value.', stdin: 'a7Z!',
        code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int ch;                              // int, so it can also hold EOF
    while ((ch = getchar()) != EOF) {
        if (isdigit(ch))
            printf("'%c' is the digit %d\\n", ch, ch - '0');
        else if (isalpha(ch))
            printf("'%c' swaps case to '%c'\\n", ch, isupper(ch) ? tolower(ch) : toupper(ch));
        else {
            putchar(ch);
            printf(" is a symbol\\n");
        }
    }
    return 0;
}
`, tryThis: ['Change the stdin text to your name.'] },
      { t: 'note', tone: 'info', title: 'Beyond ASCII', text: 'A `char` is one byte, so letters such as é or 😀 (stored as UTF-8) take several `char`s. For wide characters C has `wchar_t` (from `<wchar.h>`) and `char16_t` / `char32_t` (from `<uchar.h>`).' },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Lock", "title": "Password and input checks", "text": "Sign-up forms count upper-case letters, digits and symbols character by character, exactly as below."}, {"icon": "Globe", "title": "Network protocols", "text": "HTTP, SMTP and FTP messages are plain ASCII text; a web server reads them one `char` at a time."}, {"icon": "Image", "title": "Raw bytes", "text": "Image, audio and zip files are handled as arrays of `unsigned char`, the C name for a byte."}] },
      { t: 'example', title: "Password strength checker", explain: "Reads a password from stdin and checks each character with `<ctype.h>`. Change the password and run again.", stdin: "Hello2026!",
        code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int ch, len = 0, upper = 0, lower = 0, digit = 0, symbol = 0;

    while ((ch = getchar()) != EOF && ch != '\\n') {
        len++;
        if (isupper(ch))      upper++;
        else if (islower(ch)) lower++;
        else if (isdigit(ch)) digit++;
        else                  symbol++;
    }
    printf("length %d: %d upper, %d lower, %d digits, %d symbols\\n",
           len, upper, lower, digit, symbol);

    int score = (len >= 8) + (upper > 0) + (lower > 0) + (digit > 0) + (symbol > 0);
    printf("strength: %s (%d/5)\\n", score == 5 ? "strong" : score >= 3 ? "medium" : "weak", score);
    return 0;
}
`, tryThis: ["Try password, then P@ssw0rd123."] },
    ],
  },

  // ───── INT ─────
  {
    id: 'int',
    group: 'Characters & integers',
    title: 'Integers: short, int, long, long long',
    icon: 'Hash',
    color: '#3b5bdb',
    tagline: 'Whole numbers in four sizes. Pick the one big enough for your data.',
    minutes: 8,
    keyPoints: ["`short`, `int`, `long` and `long long` differ only in size and range.", "`int` is the default; use `long long` beyond about 2.1 billion.", "Match the specifier: `%hd`, `%d`, `%ld`, `%lld`.", "Literals can be decimal, octal (`0377`) or hex (`0xFF`).", "`int / int` drops the fraction; `%` gives the remainder.", "Integer division by zero crashes the program (SIGFPE)."],
    blocks: [
      { t: 'p', text: 'Integer types store **whole numbers**: no decimal point. They differ only in how many bytes they use, which decides the biggest and smallest value they can hold.' },
      { t: 'table', head: ['Type', 'Also written', 'Bytes', 'printf', 'Literal suffix'], rows: [
        ['`short`', '`short int`', '2', '`%hd`', '(none)'],
        ['`int`', '`signed int`', '4', '`%d` or `%i`', '(none)'],
        ['`long`', '`long int`', '8*', '`%ld`', '`L` → `100L`'],
        ['`long long`', '`long long int`', '8', '`%lld`', '`LL` → `100LL`'],
      ] },
      { t: 'p', text: '`int` is the default choice: the machine handles it fastest. Reach for `long long` when numbers can exceed about 2.1 billion (population counts, file sizes, milliseconds since 1970).' },
      { t: 'h', text: "Declaring and printing integers" },
      { t: 'example', title: 'Declaring and printing integers', explain: 'Each type needs its matching format specifier. Using the wrong one gives garbage output and a compiler warning.',
        code: `#include <stdio.h>

int main(void)
{
    short     temperature = -15;
    int       students    = 1200;
    long      distance    = 384400000L;        // metres to the moon
    long long worldPop    = 8100000000LL;

    printf("short     : %hd\\n",  temperature);
    printf("int       : %d\\n",   students);
    printf("long      : %ld\\n",  distance);
    printf("long long : %lld\\n", worldPop);
    return 0;
}
`, tryThis: ['Change %lld to %d on the last printf. Read the warning gcc gives you.', 'Store 8100000000 in an int. What happens?'] },
      { t: 'h', text: "short" },
      { t: 'typecard', name: "short", kind: "int", bytes: 2, range: "-32,768 to 32,767", printf: "%hd", scanf: "%hd", literal: "(short)1000", header: "<limits.h>: SHRT_MIN, SHRT_MAX" },
      { t: 'p', text: "`short` (or `short int`) is a 2-byte integer. It saves memory when you store many values that stay small; in calculations it is promoted to `int` anyway." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "16-bit audio samples (CD audio), sensor readings, large arrays of small numbers." },
      { t: 'example', title: "Clipping an audio sample", explain: "Doubling a loud sample does not fit in a `short`, so audio code clips it to `SHRT_MAX`.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short sample  = 30000;                       // one 16-bit audio sample
    int   louder  = sample * 2;                  // calculated as int: 60000
    short clipped = louder > SHRT_MAX ? SHRT_MAX : (short)louder;

    printf("sample  = %hd\\n", sample);
    printf("x2      = %d (too big for short)\\n", louder);
    printf("clipped = %hd\\n", clipped);
    printf("sizeof(short) = %zu, range %d..%d\\n", sizeof(short), SHRT_MIN, SHRT_MAX);
    return 0;
}
` },
      { t: 'example', edge: true, title: "short at its maximum, plus one", explain: "`x++` computes 32768 as an `int` (no overflow there) and converts it back to `short`. That conversion is implementation-defined; gcc keeps the low 16 bits, giving **-32768**. With an `int` at `INT_MAX`, `x++` would be undefined behaviour instead.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short x = SHRT_MAX;
    x++;                         // x = x + 1: done in int, then stored back

    printf("SHRT_MAX + 1 in a short = %hd\\n", x);
    printf("SHRT_MAX + 1 as an int  = %d\\n", SHRT_MAX + 1);
    return 0;
}
` },
      { t: 'example', edge: true, title: "300 times 300 in shorts", explain: "`a * b` is computed in `int` (that is what `sizeof(a * b)` = 4 shows), so the product **90000** is correct. Storing it in a `short` keeps the low 16 bits: 90000 - 65536 = **24464** on gcc.",
        code: `#include <stdio.h>

int main(void)
{
    short a = 300, b = 300;
    int   p = a * b;             // computed as int: fits
    short s = a * b;             // 90000 squeezed into 16 bits

    printf("a * b as int   = %d\\n", p);
    printf("a * b as short = %hd\\n", s);
    printf("sizeof(a * b)  = %zu\\n", sizeof(a * b));
    return 0;
}
`, tryThis: ["Try a = 200, b = 200. Does the short still lose the value?"] },
      { t: 'h', text: "int" },
      { t: 'typecard', name: "int", kind: "int", bytes: 4, range: "-2,147,483,648 to 2,147,483,647", printf: "%d or %i", scanf: "%d", literal: "42", header: "<limits.h>: INT_MIN, INT_MAX" },
      { t: 'p', text: "`int` is the **default integer**: the size the processor handles most naturally. The standard only promises 16 bits, but every modern desktop and phone uses 32." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Loop counters, array indexes, scores, ages, menu choices: almost every whole number in everyday code." },
      { t: 'example', title: "Summing with int", explain: "A classic loop. `INT_MAX` shows the ceiling you must stay under.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int sum = 0;
    for (int i = 1; i <= 100; i++)
        sum += i;

    printf("1 + 2 + ... + 100 = %d\\n", sum);
    printf("sizeof(int) = %zu, range %d..%d\\n", sizeof(int), INT_MIN, INT_MAX);
    printf("INT_MAX is about %.2f billion\\n", INT_MAX / 1e9);
    return 0;
}
`, tryThis: ["Sum up to 100000 instead. Does it still fit?"] },
      { t: 'example', edge: true, title: "Is -7 odd?", explain: "Since C99 `/` rounds toward zero, so `%` takes the sign of the **left** operand: `-7 % 2` is **-1**. The common test `n % 2 == 1` therefore calls -7 even. Test `n % 2 != 0` instead. `7 % -2` is 1.",
        code: `#include <stdio.h>

int main(void)
{
    int n = -7;

    printf("-7 %% 2 = %d\\n", n % 2);
    printf("n %% 2 == 1 -> %s\\n", n % 2 == 1 ? "odd" : "even?!");
    printf("n %% 2 != 0 -> %s\\n", n % 2 != 0 ? "odd" : "even");
    printf("7 %% -2 = %d\\n", 7 % -2);
    return 0;
}
`, tryThis: ["Print -7 / 2 and check that (-7 / 2) * 2 + (-7 % 2) gives back -7."] },
      { t: 'example', edge: true, title: "3 out of 4 as a percentage", explain: "Both lines use the same numbers, but `*` and `/` run left to right. `3 / 4` is 0 in integer maths, so the first line gives **0**. Multiplying first keeps the information: **75**. (Just make sure `done * 100` cannot overflow.)",
        code: `#include <stdio.h>

int main(void)
{
    int done = 3, total = 4;

    printf("done / total * 100 = %d%%\\n", done / total * 100);
    printf("done * 100 / total = %d%%\\n", done * 100 / total);
    return 0;
}
`, tryThis: ["Try done = 2, total = 3. Which line is closer to 66.7?"] },
      { t: 'h', text: "long" },
      { t: 'typecard', name: "long", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸ (64-bit Linux/macOS)", printf: "%ld", scanf: "%ld", literal: "42L", header: "<limits.h>: LONG_MIN, LONG_MAX", note: "Only 4 bytes on 64-bit Windows, so prefer long long or int64_t for portable code." },
      { t: 'p', text: "`long` (or `long int`) is at least 32 bits. On 64-bit Linux and macOS it is 64 bits, which is why many Unix APIs use it." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Unix timestamps (`time_t` is a long on Linux), file offsets, sizes larger than 2 GB." },
      { t: 'example', title: "Big file sizes", explain: "5 GB does not fit in an `int`, but it fits easily in a 64-bit `long`. The `L` suffix makes the whole calculation happen in `long`.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long file_size = 5L * 1024 * 1024 * 1024;     // 5 GB
    long seconds_per_century = 100L * 365 * 24 * 60 * 60;

    printf("5 GB = %ld bytes\\n", file_size);
    printf("seconds in a century = %ld\\n", seconds_per_century);
    printf("sizeof(long) = %zu, LONG_MAX = %ld\\n", sizeof(long), LONG_MAX);
    return 0;
}
`, tryThis: ["Remove the L from 5L. Read the overflow warning."] },
      { t: 'example', edge: true, title: "How big is long, really?", explain: "On 64-bit Linux and macOS (the **LP64** model) `long` is 8 bytes. On 64-bit Windows (**LLP64**) it is only 4 bytes with `LONG_MAX` = 2,147,483,647, so 3 billion would not fit there. Portable code uses `long long` or `int64_t` for big values.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long big = 3000000000L;              // 3 billion

    printf("sizeof(long)      = %zu\\n", sizeof(long));
    printf("sizeof(long long) = %zu\\n", sizeof(long long));
    printf("LONG_MAX          = %ld\\n", LONG_MAX);
    printf("big               = %ld\\n", big);
    return 0;
}
` },
      { t: 'example', edge: true, title: "30 days in milliseconds", explain: "`long ms = days * 24 * 60 * 60 * 1000;` looks safe, but the right-hand side is computed entirely in `int`, and 2,592,000,000 overflows it (undefined behaviour) **before** it reaches the `long`. gcc's `__builtin_mul_overflow` confirms it. One `L` operand makes the whole product `long`.",
        code: `#include <stdio.h>

int main(void)
{
    int days = 30;
    int check;

    // days * 86400000 in int would overflow before reaching a long
    int overflow = __builtin_mul_overflow(days, 86400000, &check);
    printf("overflows int? %s\\n", overflow ? "yes" : "no");

    long ms = days * 86400000L;          // L makes the multiplication long
    printf("30 days = %ld ms\\n", ms);
    return 0;
}
`, tryThis: ["Try days = 24. Does it still overflow an int?"] },
      { t: 'h', text: "long long" },
      { t: 'typecard', name: "long long", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸", printf: "%lld", scanf: "%lld", literal: "42LL", header: "<limits.h>: LLONG_MIN, LLONG_MAX" },
      { t: 'p', text: "`long long` (C99) is guaranteed to be **at least 64 bits on every system**, including Windows. Use it whenever values can pass about 2 billion." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Large counters, money in cents for big totals, factorials and combinatorics, database row ids." },
      { t: 'example', title: "Factorials", explain: "20! is about 2.4 × 10¹⁸, the largest factorial that fits in a `long long`.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long long f = 1;
    for (int n = 1; n <= 20; n++) {
        f *= n;
        if (n >= 16)
            printf("%2d! = %lld\\n", n, f);
    }
    printf("LLONG_MAX = %lld\\n", LLONG_MAX);
    printf("21! would overflow\\n");
    return 0;
}
` },
      { t: 'example', edge: true, title: "What type is 2147483648?", explain: "A decimal literal without a suffix gets the first type that can hold it: `int`, then `long`, then `long long`. So 2147483647 is a 4-byte `int` but 2147483648 silently becomes 8 bytes. Shifts are different: `1 << 40` shifts an `int` (gcc warns; it is undefined), while `1LL << 40` is fine.",
        code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 2147483647 = %zu\\n", sizeof 2147483647);
    printf("sizeof 2147483648 = %zu\\n", sizeof 2147483648);
    printf("sizeof 1LL        = %zu\\n", sizeof 1LL);
    printf("1LL << 40         = %lld\\n", 1LL << 40);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Can a double hold every long long?", explain: "A `double` has 53 bits of precision, so above 2^53 (9,007,199,254,740,992) it cannot represent every integer. 2^53 + 1 rounds to 9,007,199,254,740,992 and the round trip loses 1. JavaScript numbers are doubles, which is why big ids are sent to web pages as strings.",
        code: `#include <stdio.h>

int main(void)
{
    long long big = 9007199254740993LL;      // 2^53 + 1
    double    d   = (double)big;

    printf("long long : %lld\\n", big);
    printf("as double : %.0f\\n", d);
    printf("back      : %lld\\n", (long long)d);
    return 0;
}
`, tryThis: ["Try 9007199254740994LL. Is that one exact?"] },
      { t: 'h', text: 'Writing integer literals' },
      { t: 'code', code: `int dec = 255;      // decimal
int oct = 0377;     // octal: starts with 0      → 255
int hex = 0xFF;     // hexadecimal: starts with 0x → 255
int bin = 0b11111111; // binary (C23, supported by gcc) → 255` },
      { t: 'example', title: 'One number, many notations', explain: '`%o` prints octal, `%x` prints hex. All three variables hold the same value.',
        code: `#include <stdio.h>

int main(void)
{
    int dec = 255;
    int oct = 0377;
    int hex = 0xFF;

    printf("%d %d %d\\n", dec, oct, hex);
    printf("255 in octal = %o, in hex = %x / %X\\n", dec, dec, dec);
    return 0;
}
` },
      { t: 'h', text: 'Integer division drops the fraction' },
      { t: 'p', text: 'When both sides are integers, `/` gives a whole-number result and simply throws away the remainder. Use `%` (modulo) to get the remainder.' },
      { t: 'example', title: 'Division and remainder', explain: '7 / 2 is 3, not 3.5. 7 % 2 is the remainder, 1.',
        code: `#include <stdio.h>

int main(void)
{
    int a = 7, b = 2;
    printf("%d / %d = %d\\n", a, b, a / b);
    printf("%d %% %d = %d\\n", a, b, a % b);
    printf("-7 / 2 = %d (rounds toward zero)\\n", -7 / 2);
    return 0;
}
`, tryThis: ['Use the remainder to check if a number is even: n % 2 == 0.'] },
      { t: 'h', text: "Reading integers with scanf" },
      { t: 'example', title: 'Reading an integer', explain: 'Type two numbers separated by a space into stdin, then run.', stdin: '40 2',
        code: `#include <stdio.h>

int main(void)
{
    int x, y;
    scanf("%d %d", &x, &y);
    printf("%d + %d = %d\\n", x, y, x + y);
    printf("%d * %d = %d\\n", x, y, x * y);
    return 0;
}
` },
      { t: 'h', text: 'Division by zero crashes' },
      { t: 'p', text: 'Dividing an integer by zero has no answer. It is undefined behaviour, and on most machines the processor stops the program with a **SIGFPE** signal. (Floating-point division by zero is different: it gives `inf`.)' },
      { t: 'example', title: 'A real crash', explain: 'Run it: the output panel reports **crashed: SIGFPE**. `fflush` makes sure the first line is printed before the crash.',
        code: `#include <stdio.h>

int main(void)
{
    int a = 10, b = 0;
    printf("about to divide...\\n");
    fflush(stdout);
    printf("%d\\n", a / b);      // integer division by zero
    printf("never printed\\n");
    return 0;
}
`, tryThis: ['Guard it: if (b != 0) ... else printf("cannot divide by zero\\n");'] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Banknote", "title": "Money", "text": "Banks and payment systems store amounts as whole **cents** in integers, because floating point cannot represent 0.10 exactly."}, {"icon": "Clock", "title": "Time", "text": "Operating systems count time as an integer number of seconds (or nanoseconds) since 1 January 1970."}, {"icon": "ListOrdered", "title": "Counting and IDs", "text": "Order numbers, array indexes, scores and page views are all integers."}] },
      { t: 'example', title: "Splitting a bill in cents", explain: "Integer division gives each share; `%` tells you how many cents are left over.",
        code: `#include <stdio.h>

int main(void)
{
    long long bill_cents = 125075;     // $1250.75 kept as whole cents
    int       people     = 4;

    long long share = bill_cents / people;
    long long left  = bill_cents % people;

    printf("Total     : $%lld.%02lld\\n", bill_cents / 100, bill_cents % 100);
    printf("Each pays : $%lld.%02lld\\n", share / 100, share % 100);
    printf("Left over : %lld cent(s), so someone pays a little more\\n", left);
    return 0;
}
`, tryThis: ["Split the bill between 7 people."] },
      { t: 'h', text: "Real-world: time durations" },
      { t: 'example', title: "Seconds to hh:mm:ss", explain: "The same `/` and `%` trick turns a duration into hours, minutes and seconds. Enter any number of seconds in stdin.", stdin: "98765",
        code: `#include <stdio.h>

int main(void)
{
    int total;
    scanf("%d", &total);

    int hours   = total / 3600;
    int minutes = total % 3600 / 60;
    int seconds = total % 60;

    printf("%d s = %02d:%02d:%02d\\n", total, hours, minutes, seconds);
    return 0;
}
` },
    ],
  },

  // ───── UNSIGNED ─────
  {
    id: 'unsigned',
    group: 'Characters & integers',
    title: 'signed, unsigned and overflow',
    icon: 'Binary',
    color: '#d6336c',
    tagline: 'See the bits: why 255 + 1 can become 0 and why -1 can become 4 billion.',
    minutes: 8,
    keyPoints: ["`signed` types hold negatives; `unsigned` types reach twice as high.", "Negative numbers use two's complement: the top bit is the sign.", "Unsigned overflow wraps around like an odometer.", "Signed overflow is undefined behaviour, so avoid it.", "Don't compare signed and unsigned values: -1 becomes a huge number."],
    blocks: [
      { t: 'p', text: 'Every integer type comes in two flavours. **signed** (the default) can hold negative numbers. **unsigned** gives up negatives and uses that space to reach twice as high.' },
      { t: 'code', code: `int          a = -5;          // signed by default
unsigned int b = 4000000000u; // u suffix: unsigned literal
unsigned     c = 10;          // "unsigned" alone means unsigned int` },
      { t: 'h', text: 'Bit explorer' },
      { t: 'p', text: 'Pick a type and type a number, or click bits to flip them. Watch how the same bits mean different values in signed and unsigned types. Negative numbers use **two\'s complement**: the leftmost bit counts as a large negative value.' },
      { t: 'visual', name: 'bits' },
      { t: 'h', text: "Two's complement by hand" },
      { t: 'p', text: 'To make a number negative in two\'s complement, **flip every bit** (the `~` operator) **and add 1**. That is why -1 is all ones.' },
      { t: 'example', title: 'Two\'s complement by hand', explain: '`show` prints the 8 bits of a `signed char`.',
        code: `#include <stdio.h>

void show(signed char v)
{
    printf("%4d = ", v);
    for (int i = 7; i >= 0; i--)
        putchar((v >> i) & 1 ? '1' : '0');
    putchar('\\n');
}

int main(void)
{
    show(5);
    show(~5);         // flip every bit
    show(~5 + 1);     // ...and add 1: this is -5
    show(-5);
    show(-1);
    show(127);
    show(-128);
    return 0;
}
` },
      { t: 'h', text: "unsigned short" },
      { t: 'typecard', name: "unsigned short", kind: "int", bytes: 2, range: "0 to 65,535", printf: "%hu", scanf: "%hu", literal: "(unsigned short)8080", header: "<limits.h>: USHRT_MAX" },
      { t: 'p', text: "`unsigned short` gives you 16 bits with no sign: exactly the range 0 to 65,535." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Network port numbers (0–65535 is exactly this range), 16-bit colour values, Unicode code units." },
      { t: 'example', title: "Network ports", explain: "Port numbers fit perfectly. One more than the maximum wraps back to 0.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned short http = 80, https = 443, dev = 8080;
    printf("ports: http %hu, https %hu, dev %hu\\n", http, https, dev);
    printf("highest port: %hu\\n", (unsigned short)USHRT_MAX);

    unsigned short p = USHRT_MAX;
    p++;
    printf("65535 + 1 = %hu\\n", p);
    return 0;
}
` },
      { t: 'example', edge: true, title: "65535 times 65535", explain: "Surprise: `unsigned short` maths is not unsigned. Both operands are promoted to **signed `int`**, and 4,294,836,225 is bigger than `INT_MAX`, so `a * a` is signed overflow (undefined behaviour). Casting one side to `unsigned` makes the multiplication well defined.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned short a = 65535;
    int check;

    // a is promoted to (signed) int before multiplying
    printf("a * a overflows int? %s\\n",
           __builtin_mul_overflow((int)a, (int)a, &check) ? "yes" : "no");

    unsigned int right = (unsigned)a * a;
    printf("(unsigned)a * a = %u\\n", right);
    return 0;
}
` },
      { t: 'example', edge: true, title: "x = -1, so is x == -1?", explain: "Storing -1 gives 65535. In `x == minus_one`, `x` is promoted to `int` (65535) and compared with the `int` -1, so the answer is **no**. With an `unsigned int x` the -1 would instead be converted to `UINT_MAX` and the test would be true: small unsigned types and `unsigned int` behave differently.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned short x = (unsigned short)-1;   // wraps to 65535
    int minus_one = -1;

    printf("x = %hu\\n", x);
    printf("x == -1 ? %s\\n", x == minus_one ? "yes" : "no");
    return 0;
}
` },
      { t: 'h', text: "unsigned int" },
      { t: 'typecard', name: "unsigned int", kind: "int", bytes: 4, range: "0 to 4,294,967,295", printf: "%u, %x (hex)", scanf: "%u", literal: "42u", header: "<limits.h>: UINT_MAX" },
      { t: 'p', text: "`unsigned int` (or just `unsigned`) is a 32-bit value that cannot be negative. Its arithmetic is defined to **wrap around**, which some algorithms rely on." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Hash functions, checksums, bit flags and masks, counts that can never be negative." },
      { t: 'example', title: "A string hash", explain: "The djb2 hash multiplies by 33 and lets the value wrap past `UINT_MAX` on purpose. Hash tables use numbers like this to place items.",
        code: `#include <stdio.h>
#include <limits.h>

unsigned int hash(const char *s)
{
    unsigned int h = 5381;
    for (; *s; s++)
        h = h * 33 + (unsigned char)*s;          // wrap-around is intended
    return h;
}

int main(void)
{
    printf("hash(\\"apple\\")  = %u\\n", hash("apple"));
    printf("hash(\\"apples\\") = %u\\n", hash("apples"));
    printf("UINT_MAX = %u\\n", UINT_MAX);
    return 0;
}
`, tryThis: ["Hash your own name."] },
      { t: 'example', edge: true, title: "Is 3 - 5 greater than zero?", explain: "With `unsigned` values, 3 - 5 wraps to **4294967294**, which is greater than 0, so the first check wrongly says there is enough stock. Compare the two values directly (`have >= need`) instead of subtracting first.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned have = 3, need = 5;

    printf("have - need = %u\\n", have - need);
    if (have - need > 0)
        printf("enough stock?!\\n");

    if (have >= need)
        printf("enough stock\\n");
    else
        printf("short by %u\\n", need - have);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Counting down to 0 with unsigned", explain: "`i >= 0` is always true for an unsigned value (gcc warns with `-Wextra`): after 0 comes 4,294,967,295, so the commented-out loop never ends. The `i-- > 0` pattern tests *before* decrementing and stops cleanly, visiting 2, 1, 0: the indexes of a 3-element array.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned n = 3;

    // for (unsigned i = n - 1; i >= 0; i--)   never ends!
    for (unsigned i = n; i-- > 0; )            // test first, then decrement
        printf("i = %u\\n", i);

    unsigned u = 0;
    u--;
    printf("0 - 1 = %u\\n", u);
    return 0;
}
`, tryThis: ["Set n = 0. How many times does the safe loop run?"] },
      { t: 'h', text: "unsigned long" },
      { t: 'typecard', name: "unsigned long", kind: "int", bytes: 8, range: "0 to about 1.84 × 10¹⁹ (64-bit Linux/macOS)", printf: "%lu", scanf: "%lu", literal: "42UL", header: "<limits.h>: ULONG_MAX", note: "4 bytes on 64-bit Windows." },
      { t: 'p', text: "`unsigned long` is the unsigned partner of `long`: at least 32 bits, 64 bits on Linux and macOS." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Memory sizes and addresses on Linux, the Linux kernel's `jiffies` tick counter." },
      { t: 'example', title: "Memory sizes", explain: "16 GB of RAM in bytes needs more than 32 bits.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long ram  = 16UL * 1024 * 1024 * 1024;     // 16 GB
    unsigned long page = 4096;                          // typical memory page

    printf("16 GB = %lu bytes = %lu pages\\n", ram, ram / page);
    printf("sizeof(unsigned long) = %zu\\n", sizeof(unsigned long));
    printf("ULONG_MAX = %lu\\n", ULONG_MAX);
    return 0;
}
` },
      { t: 'example', edge: true, title: "unsigned long x = -1", explain: "Converting -1 to any unsigned type is well defined: it becomes that type's maximum, here 18446744073709551615 (all 64 bits set, `FFFFFFFFFFFFFFFF`). That is why `-1` is a common way to write 'all ones'. Adding 1 wraps back to 0.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long x = -1;        // becomes the largest unsigned long

    printf("x         = %lu\\n", x);
    printf("in hex    = %lX\\n", x);
    printf("x == ULONG_MAX ? %s\\n", x == ULONG_MAX ? "yes" : "no");
    printf("x + 1     = %lu\\n", x + 1);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Averaging with an unsigned count", explain: "`count` is `unsigned long` (like `size_t`), so in `total / count` the signed `total` is converted to unsigned: -10 becomes 18446744073709551606, and the quotient is **4611686018427387901**. gcc gives no warning here. Convert the count to a signed type first to get -2.",
        code: `#include <stdio.h>

int main(void)
{
    long          total = -10;    // e.g. a sum of temperature changes
    unsigned long count = 4;

    printf("total / count       = %lu\\n", total / count);
    printf("total / (long)count = %ld\\n", total / (long)count);
    return 0;
}
` },
      { t: 'h', text: "unsigned long long" },
      { t: 'typecard', name: "unsigned long long", kind: "int", bytes: 8, range: "0 to 18,446,744,073,709,551,615", printf: "%llu", scanf: "%llu", literal: "42ULL", header: "<limits.h>: ULLONG_MAX" },
      { t: 'p', text: "`unsigned long long` is at least 64 bits everywhere and is the largest standard unsigned type." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Nanosecond timers, 64-bit ids (e.g. social-media post ids), file sizes, random-number generators." },
      { t: 'example', title: "A nanosecond clock", explain: "Even counting nanoseconds, a 64-bit counter lasts for centuries.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long long ns_per_year = 1000000000ULL * 60 * 60 * 24 * 365;

    printf("2^63      = %llu\\n", 1ULL << 63);
    printf("2^64 - 1  = %llu\\n", ULLONG_MAX);
    printf("ns per year = %llu\\n", ns_per_year);
    printf("a nanosecond counter overflows after %llu years\\n", ULLONG_MAX / ns_per_year);
    return 0;
}
` },
      { t: 'example', edge: true, title: "How many doublings until zero?", explain: "Each doubling shifts the single 1 bit left. After 64 doublings it falls off the top of the 64-bit value and only zeros remain, so the loop stops at **64**. This is well defined for unsigned types; doing the same with a signed `long long` would be undefined behaviour.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned long long v = 1;
    int doublings = 0;

    while (v != 0) {
        v *= 2;                  // wraps to 0 after 2^63 * 2
        doublings++;
    }
    printf("doublings until 0: %d\\n", doublings);
    return 0;
}
`, tryThis: ["Start at v = 3. Does it still reach 0?"] },
      { t: 'example', edge: true, title: "Widening too late", explain: "`a * 2u` is calculated as `unsigned int` (32 bits) and wraps to **3705032704** *before* it is stored in the 64-bit variable. Making one operand `unsigned long long` (`2ULL`) gives the real answer, 8000000000.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned int a = 4000000000u;

    unsigned long long wrong = a * 2u;     // 32-bit multiply, then widen
    unsigned long long right = a * 2ULL;   // 64-bit multiply

    printf("wrong = %llu\\n", wrong);
    printf("right = %llu\\n", right);
    return 0;
}
` },
      { t: 'h', text: 'Overflow' },
      { t: 'list', items: [
        '**Unsigned overflow wraps around**, like a car odometer: `UINT_MAX + 1` becomes `0`. This is well defined.',
        '**Signed overflow is undefined behaviour**: the C standard makes no promise. In practice you often see wrap-around, but the compiler may also assume it never happens and produce surprising code. Avoid it.',
      ] },
      { t: 'example', title: 'Odometer wrap-around', explain: 'An `unsigned char` has 8 bits. After 255 it rolls back to 0, and below 0 it rolls to 255.',
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned char odo = 253;
    for (int i = 0; i < 5; i++) {
        printf("%d ", odo);
        odo++;
    }
    printf("\\n");

    unsigned int u = 0;
    u = u - 1;
    printf("0u - 1 = %u (UINT_MAX = %u)\\n", u, UINT_MAX);
    return 0;
}
`, tryThis: ['Start odo at 0 and count down with odo-- instead.'] },
      { t: 'h', text: "The signed/unsigned comparison trap" },
      { t: 'note', tone: 'warn', title: 'The signed/unsigned comparison trap', text: 'When you compare a signed and an unsigned value, C converts the signed one to unsigned. So `-1 < 1u` is **false**, because -1 becomes 4,294,967,295. Run the next example.' },
      { t: 'example', title: 'Surprising comparison', explain: 'gcc warns about this with `-Wextra`. Read the warning in the output.',
        code: `#include <stdio.h>

int main(void)
{
    int      neg = -1;
    unsigned one = 1;

    if (neg < one)
        printf("-1 is less than 1 (expected)\\n");
    else
        printf("-1 is NOT less than 1u ?!  -1 became %u\\n", (unsigned)neg);
    return 0;
}
` },
      { t: 'note', tone: 'tip', title: 'Rule of thumb', text: 'Use plain `int` for everyday counting and maths. Use `unsigned` types for raw bits, bytes and sizes. Do not mix them in comparisons.' },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Palette", "title": "Colours", "text": "Web and image colours like `#FF8800` are 24-bit unsigned numbers: 8 bits each of red, green and blue."}, {"icon": "CalendarX", "title": "The Year 2038 problem", "text": "Older systems store time as a **signed 32-bit** count of seconds. It overflows on 19 January 2038, jumping back to 1901."}, {"icon": "Tv", "title": "A famous overflow", "text": "In 2014 a video passed 2,147,483,647 views, the largest signed 32-bit number, and YouTube had to switch to 64-bit counters."}] },
      { t: 'example', title: "Unpacking a colour", explain: "Shifts (`>>`) and masks (`& 0xFF`) pull the red, green and blue bytes out of one unsigned number.",
        code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    uint32_t color = 0xFF8800;                // orange, as written in HTML: #FF8800

    unsigned red   = (color >> 16) & 0xFF;
    unsigned green = (color >> 8)  & 0xFF;
    unsigned blue  =  color        & 0xFF;

    printf("#%06X -> R=%u G=%u B=%u\\n", color, red, green, blue);

    uint32_t gray   = (red + green + blue) / 3;
    uint32_t packed = (gray << 16) | (gray << 8) | gray;
    printf("as grayscale -> #%06X\\n", packed);
    return 0;
}
`, tryThis: ["Try 0x1E90FF (dodger blue)."] },
      { t: 'h', text: "Real-world: the Year 2038 problem" },
      { t: 'example', title: "The Year 2038 problem", explain: "What happens one second after the largest time a signed 32-bit counter can hold.",
        code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    int32_t t = INT32_MAX;             // seconds since 1 Jan 1970 on old 32-bit systems
    printf("last second : %d  (19 Jan 2038, 03:14:07 UTC)\\n", t);

    uint32_t bits = (uint32_t)t + 1;   // the hardware adds 1 and the bits wrap
    printf("one later   : %d  (13 Dec 1901, 20:45:52 UTC!)\\n", (int32_t)bits);
    return 0;
}
` },
    ],
  },

  // ───── STDINT ─────
  {
    id: 'stdint',
    group: 'Characters & integers',
    title: 'Exact-width types and size_t',
    icon: 'Ruler',
    color: '#2f9e44',
    tagline: 'When you need an integer that is exactly 8, 16, 32 or 64 bits everywhere.',
    minutes: 6,
    keyPoints: ["`<stdint.h>` types like `int32_t` have the same size on every system.", "Use them for files, network data and hardware.", "Print them portably with `<inttypes.h>` macros such as `PRIu32`.", "`size_t` is the unsigned type for sizes and lengths, printed with `%zu`."],
    blocks: [
      { t: 'p', text: 'Because `int` and `long` can change size between systems, `<stdint.h>` provides types whose size is part of their name. They are essential for file formats, network packets and hardware registers.' },
      { t: 'table', head: ['Signed', 'Unsigned', 'Bits', 'Unsigned range'], rows: [
        ['`int8_t`', '`uint8_t`', '8', '0 to 255'],
        ['`int16_t`', '`uint16_t`', '16', '0 to 65,535'],
        ['`int32_t`', '`uint32_t`', '32', '0 to 4,294,967,295'],
        ['`int64_t`', '`uint64_t`', '64', '0 to 18,446,744,073,709,551,615'],
      ] },
      { t: 'p', text: 'To print them portably, `<inttypes.h>` provides format macros such as `PRId32` and `PRIu64`. They are glued into the format string.' },
      { t: 'h', text: "Printing exact-width integers" },
      { t: 'example', title: 'Fixed-width integers', explain: '`"%" PRIu64` becomes the right specifier (`%lu` or `%llu`) for whatever system compiles it.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t  byte   = 200;
    int16_t  small  = -30000;
    uint32_t ip     = 3232235777u;   // 192.168.1.1
    int64_t  big    = INT64_MAX;

    printf("uint8_t  : %" PRIu8  " (%zu byte)\\n",  byte,  sizeof byte);
    printf("int16_t  : %" PRId16 " (%zu bytes)\\n", small, sizeof small);
    printf("uint32_t : %" PRIu32 " (%zu bytes)\\n", ip,    sizeof ip);
    printf("int64_t  : %" PRId64 " (%zu bytes)\\n", big,   sizeof big);

    printf("\\nIP bytes: %u.%u.%u.%u\\n",
           (ip >> 24) & 0xFF, (ip >> 16) & 0xFF, (ip >> 8) & 0xFF, ip & 0xFF);
    return 0;
}
`, tryThis: ['Change ip to 167772161u. Which address is that?'] },
      { t: 'h', text: "int8_t and uint8_t" },
      { t: 'typecard', name: "int8_t / uint8_t", kind: "int", bytes: 1, range: "-128..127 / 0..255", printf: "\"%\" PRId8 / \"%\" PRIu8", literal: "(uint8_t)200", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 8 bits. `uint8_t` is the clearest way to say **byte** in modern C." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Image pixels, binary file contents, network bytes, microcontroller I/O." },
      { t: 'example', title: "Brightening pixels safely", explain: "Adding 50 to 250 would wrap to 44, so image code **saturates** at 255 instead.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t pixels[] = { 10, 120, 250 };

    for (int i = 0; i < 3; i++) {
        unsigned v   = pixels[i] + 50u;
        uint8_t  out = v > UINT8_MAX ? UINT8_MAX : (uint8_t)v;
        printf("%3" PRIu8 " -> %3" PRIu8 "\\n", pixels[i], out);
    }
    int8_t freezer = -18;
    printf("int8_t freezer temperature: %" PRId8 " C\\n", freezer);
    return 0;
}
` },
      { t: 'example', edge: true, title: "The average of two bytes", explain: "In `(a + b) / 2` both `uint8_t`s are promoted to `int`, so 300 / 2 = **150** is correct. Storing the sum in a `uint8_t` first wraps it to 44, and halving that gives **22**. Keep intermediate results in `int`.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t a = 200, b = 100;

    uint8_t avg_ok = (a + b) / 2;        // sum computed as int: 300
    uint8_t sum    = a + b;              // 300 wraps to 44
    uint8_t avg_bad = sum / 2;

    printf("(a + b) / 2  = %" PRIu8 "\\n", avg_ok);
    printf("sum stored   = %" PRIu8 "\\n", sum);
    printf("sum / 2      = %" PRIu8 "\\n", avg_bad);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Negating -128", explain: "`-x` is computed as an `int`, so it really is **128**. But 128 does not fit in an `int8_t`, so storing it back gives **-128** again (gcc wraps the conversion). The most negative value has no positive partner in two's complement.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int8_t x = INT8_MIN;                 // -128
    int    as_int = -x;                  // promoted: 128
    int8_t back   = (int8_t)-x;          // 128 does not fit in 8 bits

    printf("x      = %" PRId8 "\\n", x);
    printf("-x     = %d\\n", as_int);
    printf("stored = %" PRId8 "\\n", back);
    return 0;
}
` },
      { t: 'h', text: "int16_t and uint16_t" },
      { t: 'typecard', name: "int16_t / uint16_t", kind: "int", bytes: 2, range: "-32,768..32,767 / 0..65,535", printf: "\"%\" PRId16 / \"%\" PRIu16", literal: "(int16_t)-1024", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 16 bits, on every compiler and chip." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Sensor chips (accelerometers, analogue-to-digital converters), audio samples, many file and network fields." },
      { t: 'example', title: "Reading sensor values", explain: "A 12-bit converter gives 0 to 4095, stored in a `uint16_t`. An accelerometer gives signed readings in an `int16_t`.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint16_t adc   = 3071;       // 12-bit reading, 0..4095
    int16_t  accel = -1024;      // 2048 units = 1 g

    printf("ADC %" PRIu16 " -> %.2f V\\n", adc, adc * 3.3 / 4095);
    printf("accel %" PRId16 " -> %.2f g\\n", accel, accel / 2048.0);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Port 8080 or 36895?", explain: "Network protocols send 16-bit values **big-endian**: high byte first. Rebuilding the value as `b[0] << 8 | b[1]` gives 8080. Reading the bytes in the wrong order (or copying them into a `uint16_t` on a little-endian x86 machine) gives **36895**. That is what `ntohs` fixes.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t b[2] = { 0x1F, 0x90 };       // port 8080 as sent on the wire

    uint16_t right = (uint16_t)(b[0] << 8 | b[1]);
    uint16_t wrong = (uint16_t)(b[1] << 8 | b[0]);

    printf("big-endian read    : %" PRIu16 "\\n", right);
    printf("bytes swapped read : %" PRIu16 "\\n", wrong);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Widening -2", explain: "When a signed value widens it is **sign-extended**: -2 as an `int16_t` (0xFFFE) becomes 0xFFFFFFFE in 32 bits, which as `uint32_t` is **4294967294**, not 65534. To get 65534 you must go through `uint16_t` first.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int16_t  s = -2;
    uint32_t direct  = (uint32_t)s;              // sign-extended first
    uint32_t via_u16 = (uint16_t)s;              // 0xFFFE, then zero-extended

    printf("(uint32_t)s           = %" PRIu32 "\\n", direct);
    printf("(uint32_t)(uint16_t)s = %" PRIu32 "\\n", via_u16);
    return 0;
}
` },
      { t: 'h', text: "int32_t and uint32_t" },
      { t: 'typecard', name: "int32_t / uint32_t", kind: "int", bytes: 4, range: "about ±2.1 × 10⁹ / 0..4.29 × 10⁹", printf: "\"%\" PRId32 / \"%\" PRIu32", literal: "UINT32_C(42)", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 32 bits. Use these instead of `int`/`unsigned` when the size is part of a format or protocol." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "IPv4 addresses, colours with alpha (RGBA), checksums (CRC32), millisecond timers in embedded systems." },
      { t: 'example', title: "The 49.7-day bug", explain: "A `uint32_t` millisecond counter wraps after about 49.7 days. Windows 95 famously crashed after exactly that long.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t max_ms = UINT32_MAX;
    printf("uint32 ms timer wraps after %.1f days\\n", max_ms / 1000.0 / 60 / 60 / 24);

    int32_t balance = -2500;
    printf("int32_t account balance: %" PRId32 "\\n", balance);
    return 0;
}
` },
      { t: 'example', edge: true, title: "A timer that wraps around", explain: "The millisecond counter wrapped past `UINT32_MAX` between the two readings, so `now` is smaller than `start`. Unsigned subtraction wraps too, and the two wraps cancel: `now - start` is still the correct **16 ms**. Code that compares `now > start` instead breaks after 49.7 days.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t start = UINT32_MAX - 10;    // just before the counter wraps
    uint32_t now   = 5;                  // just after it wrapped

    printf("now > start ? %s\\n", now > start ? "yes" : "no");
    printf("elapsed = %" PRIu32 " ms\\n", now - start);
    return 0;
}
` },
      { t: 'example', edge: true, title: "abs() of the most negative int32_t", explain: "`INT32_MIN` is -2,147,483,648, but `INT32_MAX` is only 2,147,483,647, so `abs(INT32_MIN)` has no `int32_t` answer: it is undefined behaviour. Safe code checks for that one value, or computes the magnitude as an unsigned number.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int32_t m = INT32_MIN;

    if (m == INT32_MIN)
        printf("abs(%" PRId32 ") does not fit in int32_t\\n", m);

    uint32_t magnitude = 0u - (uint32_t)m;   // unsigned maths is well defined
    printf("magnitude = %" PRIu32 "\\n", magnitude);
    return 0;
}
` },
      { t: 'h', text: "int64_t and uint64_t" },
      { t: 'typecard', name: "int64_t / uint64_t", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸ / 0..1.84 × 10¹⁹", printf: "\"%\" PRId64 / \"%\" PRIu64", literal: "INT64_C(42)", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 64 bits: the portable choice for very large integers, even on Windows where `long` is 32-bit." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Timestamps in milliseconds, file sizes, database ids, money totals in cents." },
      { t: 'example', title: "Millisecond timestamps", explain: "1 January 2026 in milliseconds since 1970 needs 64 bits.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t ms = 1767225600000;              // 1 Jan 2026, 00:00 UTC
    printf("%" PRId64 " ms = %" PRId64 " days since 1970\\n", ms, ms / 86400000);
    printf("UINT64_MAX = %" PRIu64 "\\n", UINT64_MAX);
    return 0;
}
` },
      { t: 'example', edge: true, title: "What does PRId64 contain?", explain: "`PRId64` is just a string literal that gets glued into your format. On 64-bit Linux `int64_t` is `long`, so it is `\"ld\"`; on Windows and 32-bit systems it is `\"lld\"`. Hard-coding `%ld` works here but breaks there, which is why the macro exists.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t big = INT64_MAX;

    printf("PRId64 = \\"%s\\"\\n", PRId64);
    printf("PRIu64 = \\"%s\\"\\n", PRIu64);
    printf("big    = %" PRId64 "\\n", big);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Averaging two huge timestamps", explain: "`(a + b) / 2` adds first, and the sum is bigger than `INT64_MAX`: signed overflow, undefined behaviour. `a + (b - a) / 2` never leaves the range and gives the right midpoint. A famous binary-search bug in Java's library was exactly this.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t a = 6000000000000000000;
    int64_t b = 8000000000000000000;
    int64_t sum;

    printf("a + b overflows? %s\\n", __builtin_add_overflow(a, b, &sum) ? "yes" : "no");
    printf("a + (b - a) / 2 = %" PRId64 "\\n", a + (b - a) / 2);
    return 0;
}
` },
      { t: 'h', text: 'The rest of <stdint.h>' },
      { t: 'table', head: ['Type', 'Meaning', 'printf'], rows: [
        ['`int_leastN_t`', 'Smallest type with **at least** N bits', '`PRIdLEASTN`'],
        ['`int_fastN_t`', 'Fastest type with at least N bits', '`PRIdFASTN`'],
        ['`intmax_t` / `uintmax_t`', 'Widest integer the system has', '`%jd` / `%ju`'],
        ['`intptr_t` / `uintptr_t`', 'Integer big enough to hold a pointer', '`PRIdPTR`'],
        ['`ptrdiff_t`', 'Difference between two pointers (`<stddef.h>`)', '`%td`'],
      ] },
      { t: 'example', title: 'Limits of exact-width types', explain: 'Every type comes with `_MIN` / `_MAX` macros.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    printf("INT8   : %d .. %d\\n", INT8_MIN, INT8_MAX);
    printf("UINT16 : 0 .. %d\\n", UINT16_MAX);
    printf("INT32  : %" PRId32 " .. %" PRId32 "\\n", INT32_MIN, INT32_MAX);
    printf("UINT64 : 0 .. %" PRIu64 "\\n", UINT64_MAX);
    printf("sizeof(int_least16_t) = %zu\\n", sizeof(int_least16_t));
    printf("sizeof(int_fast16_t)  = %zu\\n", sizeof(int_fast16_t));
    printf("INTMAX_MAX = %jd\\n", INTMAX_MAX);
    return 0;
}
` },
      { t: 'h', text: 'size_t: the type of sizes' },
      { t: 'p', text: '`size_t` is an unsigned integer big enough to hold the size of any object in memory. `sizeof` and `strlen` return it. Print it with `%zu`.' },
      { t: 'example', title: 'size_t in practice', explain: 'Use `size_t` for sizes, lengths and array indexes.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int    scores[] = {90, 75, 88, 62, 99};
    size_t count    = sizeof scores / sizeof scores[0];
    size_t len      = strlen("data types");

    printf("array bytes   : %zu\\n", sizeof scores);
    printf("element count : %zu\\n", count);
    printf("string length : %zu\\n", len);
    printf("sizeof(size_t): %zu\\n", sizeof(size_t));
    return 0;
}
` },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "FileImage", "title": "File formats", "text": "BMP, PNG and ZIP files have headers with fields of exact sizes, such as a 4-byte file size. `uint32_t` matches them exactly."}, {"icon": "Network", "title": "Network packets", "text": "An IPv4 header has 8-, 16- and 32-bit fields. Routers and operating systems read them with `uint8_t`, `uint16_t` and `uint32_t`."}, {"icon": "Cpu", "title": "Hardware registers", "text": "A microcontroller's 32-bit control register is accessed through a `volatile uint32_t`."}] },
      { t: 'example', title: "Reading a BMP image header", explain: "These are the first 14 bytes of a real 512×512 BMP file. The file stores numbers in little-endian order (lowest byte first), so we rebuild each `uint32_t` from its bytes.",
        code: `#include <stdio.h>
#include <stdint.h>

uint32_t read_u32(const uint8_t *p)        // little-endian: p[0] is the lowest byte
{
    return (uint32_t)p[0] | (uint32_t)p[1] << 8 | (uint32_t)p[2] << 16 | (uint32_t)p[3] << 24;
}

int main(void)
{
    const uint8_t header[14] = { 'B', 'M', 0x36, 0x00, 0x0C, 0x00, 0x00, 0x00,
                                 0x00, 0x00, 0x36, 0x00, 0x00, 0x00 };

    printf("signature   : %c%c\\n", header[0], header[1]);
    printf("file size   : %u bytes\\n", read_u32(&header[2]));
    printf("pixels from : byte %u\\n", read_u32(&header[10]));
    printf("check: 512 * 512 * 3 + 54 = %d\\n", 512 * 512 * 3 + 54);
    return 0;
}
` },
    ],
  },

  // ───── FLOAT ─────
  {
    id: 'float',
    group: 'Real numbers, bool & void',
    title: 'float, double, long double',
    icon: 'Pi',
    color: '#0c8599',
    tagline: 'Numbers with a decimal point, and why 0.1 + 0.2 is not exactly 0.3.',
    minutes: 9,
    keyPoints: ["`float` (~7 digits), `double` (~15) and `long double` (~18) store decimals approximately.", "Default to `double`; `3.14` is already a double literal.", "`printf` uses `%f` for both float and double, but `scanf` needs `%lf` for double.", "`0.1 + 0.2 != 0.3`, so compare with a tolerance, never `==`.", "Division by zero gives `inf` or `nan`, not a crash.", "C also has `_Complex` types for complex numbers (`<complex.h>`)."],
    blocks: [
      { t: 'p', text: 'Floating-point types store real numbers like `3.14`, `-0.001` or `6.02e23`. They work like scientific notation in binary: a **sign**, an **exponent** (how far to shift the point) and a **mantissa** (the significant digits).' },
      { t: 'table', head: ['Type', 'Bytes', 'Precise digits', 'printf', 'scanf', 'Literal'], rows: [
        ['`float`', '4', 'about 7', '`%f`', '`%f`', '`3.14f`'],
        ['`double`', '8', 'about 15–16', '`%f`', '`%lf`', '`3.14`'],
        ['`long double`', '16 (x86-64)', 'about 18–19', '`%Lf`', '`%Lf`', '`3.14L`'],
      ] },
      { t: 'note', tone: 'tip', title: 'Default to double', text: 'A literal like `3.14` is already a `double`. Use `double` unless you have a reason (huge arrays, graphics hardware) to save memory with `float`.' },
      { t: 'h', text: "float" },
      { t: 'typecard', name: "float", kind: "float", bytes: 4, range: "±1.2 × 10⁻³⁸ to ±3.4 × 10³⁸, ~7 digits", printf: "%f, %e, %g", scanf: "%f", literal: "3.14f", header: "<float.h>: FLT_MAX, FLT_EPSILON" },
      { t: 'p', text: "`float` is single precision: 4 bytes and about 7 significant digits. It is half the size of a `double` and fast on graphics hardware." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Games and 3-D graphics, GPU and machine-learning maths, audio effects, sensor data on small chips." },
      { t: 'example', title: "Moving a game object", explain: "Each frame adds `speed × dt`. After 10 seconds (600 frames) the object should be at exactly 25.0, but float rounding errors have added up.",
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
      { t: 'example', edge: true, title: "Adding 1 to 16777216", explain: "A `float` has 24 bits of precision, so above 2^24 = 16,777,216 it can only store even numbers. 16777217 rounds to **16777216**, and adding 1 changes nothing: a `float` loop counter stops counting there.",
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
      { t: 'example', edge: true, title: "Ten times 0.1f", explain: "Multiplying once rounds once, and the result happens to land exactly on **1.0**. Adding 0.1f ten times rounds ten times, and the errors pile up to **1.0000001**. Same maths, different answers.",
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
      { t: 'h', text: "double" },
      { t: 'typecard', name: "double", kind: "float", bytes: 8, range: "±2.2 × 10⁻³⁰⁸ to ±1.8 × 10³⁰⁸, ~15 digits", printf: "%f, %e, %g", scanf: "%lf", literal: "3.14", header: "<float.h>: DBL_MAX, DBL_EPSILON" },
      { t: 'p', text: "`double` is double precision and the **default** for decimals in C: every literal like `3.14` and every `<math.h>` function uses it." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Science and engineering, GPS and maps, statistics, finance calculations (before rounding to cents)." },
      { t: 'example', title: "Distance between two cities", explain: "The haversine formula on GPS coordinates. `double` keeps the result accurate to metres.",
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
`, tryThis: ["Use the coordinates of two cities you know."] },
      { t: 'example', edge: true, title: "1e16 + 1", explain: "A `double` keeps about 15-16 significant digits. At 10^16 the gap between neighbouring doubles is 2, so the added 1 is **absorbed** and `big + 1 == big`. This is why summing many tiny values into one huge total loses them.",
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
      { t: 'example', edge: true, title: "When a fixed epsilon lies", explain: "`fabs(a - b) < 1e-9` only works for numbers near 1. For tiny values it calls 1e-12 and 5e-12 **equal** (five times apart!), and for huge ones it calls two neighbouring doubles **different**. A relative test scales the tolerance with the numbers.",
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
      { t: 'h', text: "long double" },
      { t: 'typecard', name: "long double", kind: "float", bytes: 16, range: "±3.4 × 10⁻⁴⁹³² to ±1.1 × 10⁴⁹³², ~18 digits", printf: "%Lf, %Le", scanf: "%Lf", literal: "3.14L", header: "<float.h>: LDBL_MAX, LDBL_DIG", note: "On x86-64 Linux it is 80-bit extended precision stored in 16 bytes; on Windows (MSVC) it is the same as double." },
      { t: 'p', text: "`long double` offers **at least** the precision of `double`, and more on x86 Linux. Remember the `L`: `%Lf` and `3.14L`." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "High-precision accumulations, scientific code where rounding errors build up over many steps." },
      { t: 'example', title: "One third in three precisions", explain: "Each type stores 1/3 with a different number of correct digits.",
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
      { t: 'example', edge: true, title: "long double x = 0.1", explain: "`0.1` without a suffix is a `double`, rounded to 53 bits *before* it is stored in the `long double`, so the extra precision is wasted. Only `0.1L` is rounded to the full 64-bit long double precision. (On x86-64 Linux; with MSVC both are the same.)",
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
      { t: 'example', edge: true, title: "16 bytes, but how many bits of precision?", explain: "On x86-64 Linux a `long double` is the 80-bit x87 format padded to 16 bytes: 64 bits of mantissa versus 53 for `double`. So 1 + 2^-60 is still distinguishable from 1 in a `long double`, but not in a `double`.",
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
      { t: 'h', text: 'Precision visualiser' },
      { t: 'p', text: 'Type any decimal number. See what a `float` and a `double` actually store, and how the 32 bits of a float are split up.' },
      { t: 'visual', name: 'float' },
      { t: 'h', text: "Seeing the rounding error" },
      { t: 'example', title: 'Precision in action', explain: '`%.20f` asks for 20 digits after the point, which exposes the tiny rounding errors.',
        code: `#include <stdio.h>

int main(void)
{
    float       f  = 0.1f;
    double      d  = 0.1;
    long double ld = 0.1L;

    printf("float       0.1 = %.20f\\n",  f);
    printf("double      0.1 = %.20f\\n",  d);
    printf("long double 0.1 = %.20Lf\\n", ld);

    double sum = 0.1 + 0.2;
    printf("\\n0.1 + 0.2 = %.17f\\n", sum);
    printf("0.1 + 0.2 == 0.3 ? %s\\n", sum == 0.3 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try 0.5 or 0.25 instead of 0.1. Why are those exact? (Hint: they are powers of two.)'] },
      { t: 'h', text: "Comparing floating-point values" },
      { t: 'note', tone: 'warn', title: 'Never compare floats with ==', text: 'Check whether two values are *close enough* instead: `fabs(a - b) < 1e-9` (needs `<math.h>`).' },
      { t: 'example', title: 'Comparing with a tolerance', explain: '`fabs(a - b) < 1e-9` asks "are they close enough?". `<float.h>` tells you how many digits each type keeps.',
        code: `#include <stdio.h>
#include <math.h>
#include <float.h>

int main(void)
{
    double a = 0.1 + 0.2, b = 0.3;

    printf("a == b             : %s\\n", a == b ? "equal" : "different");
    printf("fabs(a - b) < 1e-9 : %s\\n", fabs(a - b) < 1e-9 ? "equal" : "different");
    printf("FLT_DIG = %d, DBL_DIG = %d\\n", FLT_DIG, DBL_DIG);
    printf("DBL_EPSILON = %g\\n", DBL_EPSILON);
    return 0;
}
` },
      { t: 'note', tone: 'warn', title: 'float f = 3.14 is really a double', text: '`3.14` is a `double` literal; storing it in a `float` quietly drops precision. Write `3.14f` to make your intent clear.' },
      { t: 'h', text: 'Formatting output' },
      { t: 'table', head: ['Specifier', 'Output for 1234.5678'], rows: [
        ['`%f`', '1234.567800 (6 decimals by default)'],
        ['`%.2f`', '1234.57 (rounded)'],
        ['`%10.1f`', '`    1234.6` (width 10)'],
        ['`%e`', '1.234568e+03 (scientific)'],
        ['`%g`', '1234.57 (shortest form)'],
      ] },
      { t: 'h', text: "Reading decimals with scanf" },
      { t: 'example', title: 'Area of a circle', explain: 'Enter a radius in stdin. Note `%lf` in `scanf` for a `double`, but plain `%f` in `printf`.', stdin: '2.5',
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
` },
      { t: 'h', text: "Infinity and NaN" },
      { t: 'example', title: 'Special values', explain: 'Floating point has infinity and NaN ("not a number") for results that have no normal answer.',
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double zero = 0.0;
    printf("1.0 / 0.0  = %f\\n", 1.0 / zero);
    printf("-1.0 / 0.0 = %f\\n", -1.0 / zero);
    printf("0.0 / 0.0  = %f\\n", zero / zero);
    printf("sqrt(-1)   = %f\\n", sqrt(-1.0));
    return 0;
}
` },
      { t: 'h', text: 'Complex numbers' },
      { t: 'p', text: 'C99 added complex numbers as built-in types: `float _Complex`, `double _Complex` and `long double _Complex`. With `<complex.h>` you can write `double complex` and use `I` for the imaginary unit.' },
      { t: 'example', title: 'Arithmetic with complex numbers', explain: '`creal` and `cimag` give the two parts; `cabs` gives the length.',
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
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Gamepad2", "title": "Games and physics", "text": "Every frame, a game updates positions with `float` maths: `position += velocity * dt`."}, {"icon": "Thermometer", "title": "Sensors and measurements", "text": "Temperatures, GPS coordinates and heart-rate readings are real numbers, stored as `float` or `double`."}, {"icon": "TriangleAlert", "title": "Where NOT to use it", "text": "Never store money in `float`: tiny rounding errors add up. Use whole cents in an integer."}] },
      { t: 'example', title: "Body-mass index", explain: "Enter weight (kg) and height (m) in stdin. `%lf` reads doubles; `%.1f` prints one decimal.", stdin: "70 1.75",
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
      { t: 'h', text: "Real-world: why banks don't use float" },
      { t: 'example', title: "Why banks don't use float", explain: "Adding 10 cents a thousand times should give exactly $100.00.",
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
`, tryThis: ["Change the float to a double. Is it exact now?"] },
    ],
  },

  // ───── BOOL ─────
  {
    id: 'bool',
    group: 'Real numbers, bool & void',
    title: '_Bool and bool',
    icon: 'ToggleRight',
    color: '#ae3ec9',
    tagline: 'True or false, and how C treats any number as a condition.',
    minutes: 5,
    keyPoints: ["`bool`, `true` and `false` come from `<stdbool.h>` (built in from C23).", "Any value converted to `bool` becomes exactly 0 or 1.", "In conditions, 0 is false and everything else is true.", "Comparisons and `&&`, `||`, `!` produce 0 or 1.", "Print with `%d` or `b ? \"true\" : \"false\"`."],
    blocks: [
      { t: 'p', text: 'For a long time C had no boolean type: programmers used `int`, with 0 for false and anything else for true. C99 added `_Bool`, and the header `<stdbool.h>` gives it friendly names.' },
      { t: 'code', code: `#include <stdbool.h>

bool isReady = true;   // bool  = _Bool
bool isEmpty = false;  // true  = 1, false = 0` },
      { t: 'note', tone: 'info', title: 'C23 update', text: 'In the newest standard (C23) `bool`, `true` and `false` are built-in keywords, so the header is no longer needed. Including it is still harmless and keeps code portable.' },
      { t: 'h', text: "_Bool: the keyword" },
      { t: 'typecard', name: "_Bool", kind: "bool", bytes: 1, range: "0 or 1", printf: "%d", literal: "0, 1", header: "none: built in since C99" },
      { t: 'p', text: "`_Bool` is the real built-in type, added in C99. Its odd name (underscore + capital) was chosen so it would not clash with programs that had already defined their own `bool`." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Low-level and older code that avoids `<stdbool.h>`; it is what `bool` really means." },
      { t: 'example', title: "Using _Bool directly", explain: "No header needed. Any non-zero value becomes 1.",
        code: `#include <stdio.h>

int main(void)
{
    _Bool on = 1, off = 0, from_number = 255;

    printf("on = %d, off = %d, from 255 = %d\\n", on, off, from_number);
    printf("sizeof(_Bool) = %zu\\n", sizeof(_Bool));
    return 0;
}
` },
      { t: 'example', edge: true, title: "256: true for _Bool, 0 for a byte", explain: "Converting to `_Bool` asks only 'is it non-zero?', so 256 becomes **1**. Converting to `unsigned char` keeps the low 8 bits, and 256 is 0x100, so it becomes **0**. Using a byte as a flag silently turns 256 into false.",
        code: `#include <stdio.h>

int main(void)
{
    int n = 256;
    _Bool         flag = n;                  // non-zero -> 1
    unsigned char byte = (unsigned char)n;   // low 8 bits -> 0

    printf("_Bool         = %d\\n", flag);
    printf("unsigned char = %d\\n", byte);
    return 0;
}
` },
      { t: 'example', edge: true, title: "_Bool from 0.5", explain: "Converting a floating value to `_Bool` compares it with zero, so 0.5 gives **1**. Converting to `int` truncates toward zero instead, so 0.5 gives **0**. Even a tiny value like 1e-300 is true.",
        code: `#include <stdio.h>

int main(void)
{
    double half = 0.5;
    _Bool  b = half;             // non-zero -> 1
    int    i = (int)half;        // truncated -> 0

    printf("_Bool from 0.5 = %d\\n", b);
    printf("int   from 0.5 = %d\\n", i);
    printf("_Bool from 1e-300 = %d\\n", (_Bool)1e-300);
    return 0;
}
` },
      { t: 'h', text: "bool: from <stdbool.h>" },
      { t: 'typecard', name: "bool", kind: "bool", bytes: 1, range: "false (0) or true (1)", printf: "%d, or b ? \"true\" : \"false\"", literal: "true, false", header: "<stdbool.h> (built in from C23)" },
      { t: 'p', text: "`<stdbool.h>` defines `bool` as `_Bool`, plus `true` (1) and `false` (0). This is the readable form to use in everyday code." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Flags and settings, results of checks (`is_valid`), loop conditions (`while (running)`)." },
      { t: 'example', title: "A login flag", explain: "`!` flips a `bool`.",
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool logged_in = false;
    printf("true = %d, false = %d\\n", true, false);

    printf("logged in? %s\\n", logged_in ? "yes" : "no");
    logged_in = !logged_in;                       // user signs in
    printf("logged in? %s\\n", logged_in ? "yes" : "no");
    return 0;
}
` },
      { t: 'example', edge: true, title: "true + true", explain: "In arithmetic, `bool` values are promoted to `int` like any small type, so `true + true` is **2**. Storing that back in a `bool` turns it into 1 again. Adding up bools is a handy way to count how many conditions hold.",
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int  n = true + true;
    bool b = true + true;

    printf("int  = true + true -> %d\\n", n);
    printf("bool = true + true -> %d\\n", b);

    int x = 7;
    int checks = (x > 0) + (x % 2 == 1) + (x > 10);
    printf("conditions true for 7: %d of 3\\n", checks);
    return 0;
}
` },
      { t: 'example', edge: true, title: "Are the passwords the same?", explain: "`strcmp` returns **0** when the strings are equal, so storing its result in a `bool` gives `false` for a match and `true` for a mismatch, the exact opposite of what the name suggests. Write `strcmp(a, b) == 0`. A pointer also converts to `bool`: `NULL` is false, anything else true.",
        code: `#include <stdio.h>
#include <stdbool.h>
#include <string.h>

int main(void)
{
    const char *typed = "secret", *stored = "secret";

    bool wrong = strcmp(typed, stored);          // 0 when equal!
    bool right = strcmp(typed, stored) == 0;
    printf("bool same = strcmp(...)      -> %d\\n", wrong);
    printf("bool same = strcmp(...) == 0 -> %d\\n", right);

    const char *missing = NULL;
    bool has_name = missing;                     // NULL -> false
    printf("pointer NULL as bool -> %d\\n", has_name);
    return 0;
}
` },
      { t: 'h', text: 'Any value can be a condition' },
      { t: 'table', head: ['Value', 'Treated as'], rows: [
        ['`0`, `0.0`, `\'\\0\'`, `NULL`', 'false'],
        ['Anything else: `1`, `-7`, `3.5`, `\'A\'`', 'true'],
      ] },
      { t: 'example', title: 'bool converts everything to 0 or 1', explain: 'Assigning any non-zero value to a `bool` stores exactly 1. An `int` would keep the original number.',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool a = 42;
    bool b = 0;
    bool c = -3.7;

    printf("bool a = 42   -> %d\\n", a);
    printf("bool b = 0    -> %d\\n", b);
    printf("bool c = -3.7 -> %d\\n", c);
    printf("sizeof(bool)  =  %zu byte\\n", sizeof(bool));
    return 0;
}
` },
      { t: 'h', text: "Booleans from comparisons" },
      { t: 'example', title: 'Booleans from comparisons', explain: 'Comparison operators (`==`, `<`, `>=`, …) and logical operators (`&&`, `||`, `!`) all produce 0 or 1.', stdin: '17',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int age;
    scanf("%d", &age);

    bool isAdult    = age >= 18;
    bool isTeen     = age >= 13 && age <= 19;
    bool canVote    = isAdult;

    printf("age = %d\\n", age);
    printf("isAdult : %s\\n", isAdult ? "true" : "false");
    printf("isTeen  : %s\\n", isTeen  ? "true" : "false");
    printf("canVote : %d\\n", canVote);
    printf("!canVote: %d\\n", !canVote);
    return 0;
}
`, tryThis: ['Change the stdin value to 25, then 9, and re-run.'] },
      { t: 'note', tone: 'warn', title: '= is not ==', text: '`if (x = 5)` **assigns** 5 to x, and since 5 is non-zero the condition is always true. Compare with `==`. gcc warns about this with `-Wall`.' },
      { t: 'note', tone: 'tip', title: 'Printing a bool', text: 'There is no `%b` for bools in `printf`. Print with `%d` (gives 0/1) or use `b ? "true" : "false"` with `%s`.' },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "ToggleRight", "title": "Settings and feature flags", "text": "Apps store choices like `dark_mode`, `notifications_on` and `is_admin` as booleans."}, {"icon": "ShieldCheck", "title": "Validation", "text": "Functions such as `is_valid_email()` or `is_leap_year()` answer yes/no questions with a `bool`."}, {"icon": "Gamepad2", "title": "Game state", "text": "`is_game_over`, `is_paused` and `has_key` drive what a game does next."}] },
      { t: 'example', title: "Leap-year checker", explain: "A function that returns `bool` reads like a question. The stdin box holds several years; the loop checks each one.", stdin: "2024 1900 2000 2026",
        code: `#include <stdio.h>
#include <stdbool.h>

bool is_leap(int year)
{
    return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
}

int main(void)
{
    int year;
    while (scanf("%d", &year) == 1)
        printf("%d: %s\\n", year, is_leap(year) ? "leap year" : "not a leap year");
    return 0;
}
`, tryThis: ["Add your birth year to the stdin box."] },
    ],
  },

  // ───── VOID ─────
  {
    id: 'void',
    group: 'Real numbers, bool & void',
    title: 'void: the empty type',
    icon: 'CircleOff',
    color: '#495057',
    tagline: '"Nothing here": no return value, no parameters, or an untyped pointer.',
    minutes: 5,
    keyPoints: ["`void` means \"no value\"; you cannot declare a `void` variable.", "A `void` function returns nothing.", "`(void)` in a parameter list means \"takes no arguments\".", "`void *` can point to anything, but must be cast before use."],
    blocks: [
      { t: 'p', text: '`void` is a type with **no values**. You cannot make a `void` variable. It appears in three places:' },
      { t: 'table', head: ['Where', 'Example', 'Meaning'], rows: [
        ['Return type', '`void greet(void)`', 'The function returns nothing'],
        ['Parameter list', '`int main(void)`', 'The function takes no arguments'],
        ['Pointer', '`void *p`', 'A pointer to memory of unknown type'],
      ] },
      { t: 'h', text: "Functions that return nothing" },
      { t: 'example', title: 'A function that returns nothing', explain: '`greet` does its job (printing) and hands nothing back. A `void` function can use a bare `return;` to exit early.',
        code: `#include <stdio.h>

void greet(const char *name)
{
    printf("Hello, %s!\\n", name);
}

void line(void)
{
    printf("----------------\\n");
}

int main(void)
{
    line();
    greet("Asha");
    greet("Ravi");
    line();
    return 0;
}
`, tryThis: ['Try int x = line(); and read the compiler error.'] },
      { t: 'h', text: "(void) in a parameter list" },
      { t: 'note', tone: 'info', title: 'Why write (void) instead of ()?', text: 'In C (before C23), `int f()` means "takes an unspecified number of arguments", so the compiler cannot check calls. `int f(void)` clearly means "takes none".' },
      { t: 'example', edge: true, title: "Calling f() with three arguments", explain: "Before C23, empty parentheses in a definition mean 'parameters not specified', so `old_style(1, 2, 3)` compiles without even a warning under `-Wall -Wextra`, and the arguments are silently ignored. With `(void)` the same mistake is a compile error. (In C23, `()` finally means the same as `(void)`.)",
        code: `#include <stdio.h>

int old_style()                  // () : parameters not specified
{
    return 1;
}

int modern(void)                 // (void): takes no arguments
{
    return 2;
}

int main(void)
{
    printf("old_style(1, 2, 3) = %d\\n", old_style(1, 2, 3));   // compiles!
    printf("modern()           = %d\\n", modern());
    // modern(1);                // remove // : error, too many arguments
    return 0;
}
`, tryThis: ["Remove the // before modern(1); and read the error."] },
      { t: 'h', text: "void pointers" },
      { t: 'example', title: 'void * points to anything', explain: 'A `void *` can hold the address of any variable. You must convert it back to a real type before reading the value. `malloc` returns `void *` for this reason.',
        code: `#include <stdio.h>

int main(void)
{
    int    n = 42;
    double d = 3.5;
    void  *p;

    p = &n;
    printf("as int    : %d\\n", *(int *)p);

    p = &d;
    printf("as double : %.1f\\n", *(double *)p);
    return 0;
}
` },
      { t: 'note', tone: 'tip', title: 'Casting to void', text: 'Writing `(void)x;` or `(void)printf(...)` tells the compiler and the reader "I know I am ignoring this value", which silences "unused" warnings.' },
      { t: 'example', edge: true, title: "Silencing warnings with (void)", explain: "`-Wextra` warns when a parameter is never used; `(void)level;` uses it without doing anything. `printf` returns the number of characters written (6 for `hello` plus the newline), a value almost everyone ignores; `(void)printf(...)` says that is deliberate.",
        code: `#include <stdio.h>

void log_msg(const char *msg, int level)
{
    (void)level;                 // not used yet: silences -Wunused-parameter
    printf("log: %s\\n", msg);
}

int main(void)
{
    log_msg("started", 2);

    int written = printf("hello\\n");
    printf("printf wrote %d characters\\n", written);
    (void)printf("result ignored on purpose\\n");
    return 0;
}
`, tryThis: ["Delete the line (void)level; and read the warning."] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "FileText", "title": "Logging", "text": "Functions like `void log_error(const char *msg)` do a job and return nothing."}, {"icon": "MemoryStick", "title": "Memory management", "text": "`malloc` returns `void *` and `memcpy` takes `void *`, so they work with memory of any type."}, {"icon": "ArrowDownUp", "title": "Generic algorithms", "text": "The standard `qsort` sorts any array because it passes elements to your compare function as `void *`."}] },
      { t: 'example', title: "Sorting scores with qsort", explain: "`qsort` knows nothing about `int`. It hands your function two `void *` pointers, and you cast them back.",
        code: `#include <stdio.h>
#include <stdlib.h>

int by_value(const void *a, const void *b)      // generic: works through void *
{
    int x = *(const int *)a;
    int y = *(const int *)b;
    return (x > y) - (x < y);                   // negative, zero or positive
}

void print_scores(const int *s, int n)          // void: just prints, returns nothing
{
    for (int i = 0; i < n; i++)
        printf("%d ", s[i]);
    printf("\\n");
}

int main(void)
{
    int scores[] = { 72, 95, 38, 88, 61 };
    int n = sizeof scores / sizeof scores[0];

    print_scores(scores, n);
    qsort(scores, n, sizeof scores[0], by_value);
    print_scores(scores, n);
    return 0;
}
`, tryThis: ["Sort from highest to lowest by swapping x and y in by_value."] },
    ],
  },

  // ───── CONVERSIONS ─────
  {
    id: 'conversions',
    group: 'Mixing types',
    title: 'Type conversion and casting',
    icon: 'ArrowLeftRight',
    color: '#e8590c',
    tagline: 'What happens when different types meet in one expression.',
    minutes: 7,
    keyPoints: ["Mixed expressions convert the smaller type to the bigger one.", "A cast `(type)value` forces a conversion.", "Cast before dividing: `(double)sum / count`.", "Narrowing loses data: fractions are truncated and high bits are dropped.", "Use `round()` from `<math.h>` to round instead of truncate.", "`char` and `short` are promoted to `int` in every calculation."],
    blocks: [
      { t: 'p', text: 'When an expression mixes types, C converts the "smaller" one to the "bigger" one before calculating. This is **implicit conversion** (or promotion). You can force a conversion yourself with a **cast**: `(type) value`.' },
      { t: 'code', caption: 'Promotion order (roughly, lowest to highest)', code: 'char, short → int → unsigned int → long → long long → float → double → long double' },
      { t: 'h', text: "The usual arithmetic conversions" },
      { t: 'p', text: 'The exact rules (the **usual arithmetic conversions**), applied to the two sides of an operator:' },
      { t: 'list', items: [
        'If either side is `long double`, the other becomes `long double`. Otherwise, if either is `double`, both become `double`. Otherwise, if either is `float`, both become `float`.',
        'Otherwise both are integers: first every `char`, `short` and `bool` is **promoted to `int`** (integer promotion).',
        'Then the smaller-ranked integer is converted to the larger one (`int` → `long` → `long long`).',
        'If one is unsigned and at least as large, the signed one becomes unsigned, which is the source of the -1 > 1u surprise.',
      ] },
      { t: 'example', edge: true, title: "-1 < 1u, but what about -1L < 1u?", explain: "The result depends on the **sizes**. A 64-bit `long` can hold every `unsigned int`, so `1u` is converted to `long` and -1 < 1 is **true**. `int` and `unsigned int` have the same rank, so there -1 becomes 4294967295 and the test is **false**. On 64-bit Windows `long` is 32-bit, so the first line would be false too.",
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
      { t: 'h', text: "Integer promotion" },
      { t: 'example', title: 'Integer promotion', explain: '`a + b` is calculated as `int`, so 200 does not overflow. Only when it is stored back into a `char` is it squeezed into 8 bits.',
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
      { t: 'h', text: "Casting: the classic average bug" },
      { t: 'example', title: 'The classic average bug', explain: '`sum / count` is integer division, so the fraction is lost *before* it is stored in the double. Casting one side to `double` fixes it.',
        code: `#include <stdio.h>

int main(void)
{
    int sum = 7, count = 2;

    double wrong = sum / count;            // int / int → 3, then 3.0
    double right = (double)sum / count;    // double / int → 3.5

    printf("wrong = %.2f\\n", wrong);
    printf("right = %.2f\\n", right);
    return 0;
}
`, tryThis: ['Try sum / 2.0 without any cast.'] },
      { t: 'h', text: "Narrowing loses information" },
      { t: 'example', title: 'Narrowing loses information', explain: 'Converting to a smaller type cuts off what does not fit: decimals are truncated (not rounded), and large integers keep only their low bits.',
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
      { t: 'example', edge: true, title: "An int that a float cannot hold", explain: "Every `int` up to 2^24 fits exactly in a `float`, but 123456789 needs 27 bits, so it silently becomes **123456792** (no warning without `-Wconversion`). A `double` has 53 bits and keeps every `int` exactly.",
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
      { t: 'h', text: "Rounding: floor, ceil, round, trunc" },
      { t: 'note', tone: 'tip', title: 'Rounding instead of truncating', text: 'To round to the nearest integer use `round()` or `lround()` from `<math.h>`, e.g. `lround(3.99)` gives 4.' },
      { t: 'example', title: 'floor, ceil, round, trunc', explain: 'Four ways to turn a decimal into a whole number. Watch the negative values.',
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
      { t: 'note', tone: 'info', title: 'Let the compiler warn you', text: 'Compile with `-Wconversion` and gcc warns about every implicit conversion that may lose information. Converting a floating value that is too large for the target integer type (e.g. `(int)1e20`) is undefined behaviour.' },
      { t: 'example', edge: true, title: "Does printf round 2.5 up?", explain: "`printf` rounds the exact stored value to the nearest digit, and exact ties go to the **even** neighbour: 0.5 and 2.5 print as 0 and 2, but 1.5 and 3.5 print as 2 and 4. `round()` always rounds halves away from zero. 2.675 is not exact in binary (it is really 2.67499999...), so it prints as 2.67.",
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
      { t: 'h', text: 'Quick summary' },
      { t: 'table', head: ['Conversion', 'Safe?', 'What happens'], rows: [
        ['`int` → `double`', 'Yes', 'Exact value kept'],
        ['`double` → `int`', 'Lossy', 'Fraction dropped'],
        ['`int` → `char`', 'Lossy', 'Only lowest 8 bits kept'],
        ['`double` → `float`', 'Lossy', 'Precision drops to ~7 digits'],
        ['signed → unsigned', 'Careful', 'Negatives wrap to huge numbers'],
      ] },
      { t: 'h', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "GraduationCap", "title": "Grades and statistics", "text": "Averages and percentages need a cast to `double`, or the decimals silently disappear."}, {"icon": "Monitor", "title": "Graphics", "text": "Positions are calculated as `float` but pixels are whole numbers, so code converts with `(int)` or `lround`."}, {"icon": "Music", "title": "Audio", "text": "Sound is processed as `double` between -1 and 1, then converted to 16-bit integers (`int16_t`) to be played or saved."}] },
      { t: 'example', title: "Report card", explain: "Integer marks, a `double` average, a rounded `int`, and a percentage.",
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
`, tryThis: ["Remove the (double) cast. What happens to the average?"] },
    ],
  },
];
