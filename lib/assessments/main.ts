import type { Block } from '../lessons';

export const mainAssessment: Block[] = [
  { t: 'h', slug: 'main-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can write `main` in both standard forms, report success or failure with the exit status, and read command-line arguments through `argc` and `argv`. Each exercise is graded by compiling and running your program with the test arguments, and comparing both its output and its **exit status** with the reference solution.' },

  { t: 'exercise', id: 'asm-main-ex-greet', kind: 'complete', level: 'easy', title: 'Greet the name given on the command line',
    task: 'The program already checks that a name was given and returns 2 if not. Complete the TODO so that `./greet Ana` prints `Hello, Ana!` and returns 0. Extra arguments are ignored.',
    starter: `#include <stdio.h>

int main(int argc, char *argv[])
{
    if (argc < 2) {
        printf("usage: greet <name>\\n");
        return 2;
    }
    /* TODO: print Hello, <name>! using the first argument */
    (void)argv;
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(int argc, char *argv[])
{
    if (argc < 2) {
        printf("usage: greet <name>\\n");
        return 2;
    }
    printf("Hello, %s!\\n", argv[1]);
    return 0;
}
`,
    tests: [
      { args: 'Ana', label: 'one name' },
      { args: 'Bob extra words', label: 'extra arguments are ignored' },
      { label: 'no arguments' },
      { args: 'Zoe Ana', label: 'only the first argument is used' },
      { args: '42', label: 'a name made of digits is printed as text' },
    ],
    hints: ['`argv[0]` is the program name; the first word typed after it is `argv[1]`.', '`printf("Hello, %s!\\n", argv[1]);`'],
    explain: 'The shell splits the command line into words; `argv[1]` is the first one after the program name. With no arguments `argc` is 1, so the check returns 2 before `argv[1]` (which is `NULL`) is used.' },

  { t: 'exercise', id: 'asm-main-ex-argv-index', kind: 'fix', level: 'easy', title: 'Off by one in the argv index',
    task: '`./add 12 30` should print `12 + 30 = 42` and return 0. It prints the wrong numbers. Find and fix the mistake in the argument indexes.',
    starter: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 3) {
        printf("usage: add <a> <b>\\n");
        return EXIT_FAILURE;
    }
    int a = atoi(argv[0]);
    int b = atoi(argv[1]);
    printf("%d + %d = %d\\n", a, b, a + b);
    return EXIT_SUCCESS;
}
`,
    solution: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 3) {
        printf("usage: add <a> <b>\\n");
        return EXIT_FAILURE;
    }
    int a = atoi(argv[1]);
    int b = atoi(argv[2]);
    printf("%d + %d = %d\\n", a, b, a + b);
    return EXIT_SUCCESS;
}
`,
    tests: [
      { args: '12 30', label: 'two numbers' },
      { args: '-5 5', label: 'negative number' },
      { args: '7', label: 'only one argument' },
      { label: 'no arguments' },
      { args: '0 0', label: 'zeros' },
      { args: '-7 -8', label: 'both negative' },
      { args: '1 2 3', label: 'three arguments' },
    ],
    hints: ['What does `argv[0]` hold?', 'The numbers are `argv[1]` and `argv[2]`; `argc` is 3 because it counts the program name too.'],
    explain: '`argv[0]` is the program name, so `atoi(argv[0])` gives 0 and the first number was read as the second. The typed words start at `argv[1]`.' },

  { t: 'exercise', id: 'asm-main-ex-sum-all', kind: 'modify', level: 'medium', title: 'Add up any number of arguments',
    task: 'This program adds exactly two arguments. Change it so that it adds **all** the arguments, however many there are, and prints `sum of N numbers = S`. With no arguments it prints `sum of 0 numbers = 0`. It always returns 0. For example, `./sum 4 5 6` prints `sum of 3 numbers = 15`.',
    starter: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 3) {
        printf("usage: sum <a> <b>\\n");
        return 1;
    }
    int sum = atoi(argv[1]) + atoi(argv[2]);
    printf("sum of 2 numbers = %d\\n", sum);
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    int sum = 0;
    for (int i = 1; i < argc; i++)
        sum += atoi(argv[i]);
    printf("sum of %d numbers = %d\\n", argc - 1, sum);
    return 0;
}
`,
    tests: [
      { args: '4 5 6', label: 'three numbers' },
      { args: '10 20', label: 'two numbers' },
      { args: '-3', label: 'one negative number' },
      { args: '1 2 3 4 5 6 7 8', label: 'eight numbers' },
      { label: 'no arguments' },
    ],
    hints: ['The number of typed arguments is `argc - 1`.', 'Use the loop from the argc/argv example, but start at index 1 to skip the program name: `for (int i = 1; i < argc; i++)`.'],
    explain: 'The loop visits `argv[1]` to `argv[argc - 1]`, converting each word with `atoi` and adding it. With no arguments the loop body never runs and the sum stays 0.' },

  { t: 'exercise', id: 'asm-main-ex-pin', kind: 'write', level: 'medium', title: 'Check a PIN and report it in the exit status',
    task: 'Write a program that takes a PIN as its only argument. If it is `1234`, print `access granted` and return 0. Any other number: print `access denied` and return 1. If the number of arguments is not exactly one, print `usage: pin <code>` and return 2. Compare the numbers after converting with `atoi`.',
    starter: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    (void)argc;
    (void)argv;
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 2) {
        printf("usage: pin <code>\\n");
        return 2;
    }
    if (atoi(argv[1]) == 1234) {
        printf("access granted\\n");
        return 0;
    }
    printf("access denied\\n");
    return 1;
}
`,
    tests: [
      { args: '1234', label: 'correct PIN' },
      { args: '4321', label: 'wrong PIN' },
      { args: '0', label: 'zero' },
      { args: '1234 5678', label: 'two arguments' },
      { label: 'no arguments' },
    ],
    hints: ['Check `argc` first: one argument means `argc == 2`.', 'Each `return` ends `main` at once, so code after it does not run; use three different return values.'],
    explain: 'The exit status tells a script what happened without reading the text: `./pin 1234 && echo open` runs `echo` only on success. Using 2 for "used wrongly" follows the Unix convention.' },

  { t: 'exercise', id: 'asm-main-ex-temp-tool', kind: 'write', level: 'hard', title: 'A temperature converter command with exit codes',
    task: 'Write a command-line tool `conv <degrees> <c|f>`:\n\n- `./conv 100 c` prints `100.0 C = 212.0 F`\n- `./conv 212 f` prints `212.0 F = 100.0 C`\n\nUse F = C × 9 / 5 + 32 and C = (F − 32) × 5 / 9, printed with one decimal. Errors (print the message, then return the code):\n\n- not exactly two arguments: `usage: conv <degrees> <c|f>`, return 2\n- the degrees are not a complete number (check with `strtod` and its end pointer, so `12abc` is refused): `not a number: <text>`, return 1\n- the unit is not exactly `c` or `f`: `unknown unit: <text>`, return 1\n\nOn success return 0.',
    starter: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    (void)argc;
    (void)argv;
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[])
{
    if (argc != 3) {
        printf("usage: conv <degrees> <c|f>\\n");
        return 2;
    }
    char *end;
    double t = strtod(argv[1], &end);
    if (end == argv[1] || *end != '\\0') {
        printf("not a number: %s\\n", argv[1]);
        return 1;
    }
    if (strcmp(argv[2], "c") == 0) {
        printf("%.1f C = %.1f F\\n", t, t * 9 / 5 + 32);
    } else if (strcmp(argv[2], "f") == 0) {
        printf("%.1f F = %.1f C\\n", t, (t - 32) * 5 / 9);
    } else {
        printf("unknown unit: %s\\n", argv[2]);
        return 1;
    }
    return 0;
}
`,
    tests: [
      { args: '100 c', label: 'boiling point in Celsius' },
      { args: '212 f', label: 'boiling point in Fahrenheit' },
      { args: '-40 c', label: 'where both scales meet' },
      { args: '36.6 c', label: 'decimal input' },
      { args: '12abc c', label: 'number with junk after it' },
      { args: '20 k', label: 'unknown unit' },
      { args: '20', label: 'missing unit' },
    ],
    hints: ['`strtod(text, &end)` sets `end` to the first character it could not use: the number is complete only if `end` moved and `*end` is the end-of-string byte `\'\\0\'`.', 'Compare the unit with `strcmp(argv[2], "c") == 0`, as in the "Is 10 less than 9?" example.'],
    explain: 'Arguments are strings, so the degrees go through `strtod`, whose end pointer catches junk that `atof` would silently ignore. The three different exit codes let a script tell "used wrongly" (2) from "bad value" (1) and success (0).' },

  { t: 'quiz', id: 'asm-main-quiz', title: 'The main() function: assessment', questions: [
    { q: 'What does this program print?',
      code: `#include <stdio.h>

int main(void)
{
    printf("A\\n");
    return 0;
    printf("B\\n");
}
`, output: true,
      options: ['A', 'A\nB', 'B', 'Nothing: it does not compile'],
      answer: 0,
      why: 'Statements run top to bottom and `return` ends `main` at once, so the second `printf` is never reached ([[statement-order]]).',
      wrong: ['', 'Nothing after `return` runs.', 'The first `printf` runs before the `return`.', 'Unreachable code is allowed in C; gcc does not even warn with `-Wall -Wextra`.'] },
    { q: 'What does this program print when it is run with no arguments?',
      code: `#include <stdio.h>

int main(int argc, char *argv[])
{
    printf("argc = %d, argv[argc] is %s\\n", argc, argv[argc] == NULL ? "NULL" : "a string");
    return 0;
}
`, output: true,
      options: ['argc = 1, argv[argc] is NULL', 'argc = 0, argv[argc] is NULL', 'argc = 1, argv[argc] is a string', 'argc = 0, argv[argc] is a string'],
      answer: 0,
      why: '`argc` counts the program name, so it is at least 1. `argv[argc]` is always `NULL`, the marker at the end of the list.',
      wrong: ['', '`argc` includes `argv[0]`, the program name.', '`argv[argc]` is always the `NULL` end marker.', 'Both parts are wrong: `argc` is 1 and `argv[1]` is `NULL`.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>
#include <stdlib.h>

static void first(void)  { printf("first\\n"); }
static void second(void) { printf("second\\n"); }

int main(void)
{
    atexit(first);
    atexit(second);
    printf("main\\n");
    return 0;
}
`, output: true,
      options: ['main\nsecond\nfirst', 'main\nfirst\nsecond', 'first\nsecond\nmain', 'main'],
      answer: 0,
      why: 'After `main` returns, `exit` calls the registered functions in **reverse** order of registration ([[fn:exit-atexit]]).',
      wrong: ['', 'The newest registration runs first, not the oldest.', '`atexit` only registers; the functions run after `main` returns.', 'Returning from `main` calls `exit`, which runs the handlers.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    printf("%d %d %d\\n", atoi("12abc") + 1, atoi("abc"), atoi("  7"));
    return 0;
}
`, output: true,
      options: ['13 0 7', '1 0 7', '13 -1 7', '13 0 0'],
      answer: 0,
      why: '`atoi` skips leading spaces, converts digits until the first non-digit and returns 0 when there are none, without reporting any error ([[fn:atoi-atof]]).',
      wrong: ['', '`atoi("12abc")` stops at `a` and gives 12, not 0.', '`atoi` has no error value; it returns 0.', 'Leading whitespace is skipped, so `"  7"` gives 7.'] },
    { q: 'A program ends with `return 300;`. What does `echo $?` show on Linux?',
      options: ['44', '300', '255', '0'],
      answer: 0,
      why: 'Only the low 8 bits of the status survive: 300 & 0xFF = 300 − 256 = 44 ([[exit-status]]).',
      wrong: ['', 'The kernel keeps only 8 bits, so values above 255 cannot arrive unchanged.', 'The value is not clamped to the maximum; the high bits are dropped.', 'That is what `return 256;` would report.'] },
    { q: 'In bash you type `./prog "New York" 5`. What are `argc` and `argv[1]`?',
      options: ['3 and `"New York"`', '4 and `"New"`', '3 and `"\\"New York\\""` with the quotes', '2 and `"New York"`'],
      answer: 0,
      why: 'The shell splits words at spaces, but quotes keep `New York` together and are then removed. With the program name that makes 3 words ([[command-line-args]]).',
      wrong: ['', 'The quotes stop the shell from splitting `New York`.', 'The shell removes the quotes before the program starts.', '`argc` also counts `argv[0]`, the program name.'] },
    { q: 'Who calls `main` in a program built with gcc on Linux?',
      options: ['Start-up code from the C library: `_start` calls `__libc_start_main`, which calls `main`', 'The shell, directly', 'The kernel, directly, as the first instruction of the program', 'Nobody: `main` is not a function, just a label where the program starts'],
      answer: 0,
      why: 'The linker adds `_start` from `Scrt1.o`; it passes `main`\'s address to `__libc_start_main`, which sets up the library and then calls `main` ([[main-function]]).',
      wrong: ['', 'The shell only asks the kernel to run the program (`execve`).', 'The kernel starts the program at `_start`, which is not your code.', '`main` is an ordinary function; its return value goes back to `__libc_start_main`.'] },
    { q: 'Why is `void main()` wrong?',
      options: ['`main` must return an `int`: the start-up code passes that value to the operating system as the exit status', 'Because `main` must always take `argc` and `argv`', 'Because `void` functions cannot call `printf`', 'It is not wrong; it is the standard form for programs with no arguments'],
      answer: 0,
      why: 'The two standard forms are `int main(void)` and `int main(int argc, char *argv[])`; both return `int`.',
      wrong: ['', '`int main(void)` is standard and takes no parameters.', 'A `void` function can call any function; it just returns no value.', 'The standard form with no arguments is `int main(void)`.'] },
    { q: 'Which shell command runs `./backup` and then prints `done` **only if** it returned 0?',
      options: ['`./backup && echo done`', '`./backup || echo done`', '`./backup ; echo done`', '`echo done && ./backup`'],
      answer: 0,
      why: '`&&` runs the second command only when the first exits with status 0, which is how build scripts stop at the first failure.',
      wrong: ['', '`||` runs `echo` only when `./backup` fails.', '`;` runs `echo` whatever the status.', 'This prints `done` first, before the backup has even run.'] },
  ] },
];
