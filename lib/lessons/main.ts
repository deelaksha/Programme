import type { Lesson } from '../lessons';
import { mainAssessment } from '../assessments/main';

export const lesson: Lesson = {
    id: 'main',
    group: 'Program structure',
    title: 'The main() function',
    icon: 'Rocket',
    color: '#1c7ed6',
    tagline: 'Where every C program starts, who calls it, and how it reports success or failure.',
    minutes: 12,
    keyPoints: [
      "Every program has exactly one `main`. Your code never calls it: start-up code (`_start` on Linux) does, after the OS has loaded the program.",
      "Write `int main(void)`, or `int main(int argc, char *argv[])` for command-line arguments.",
      "`main`'s return value becomes the exit status: 0 means success. Linux keeps only the low 8 bits (0 to 255); see it with `echo $?`.",
      "After `main` returns, the C library runs `atexit` functions and flushes output before the process ends.",
      "Statements run top to bottom, one at a time; nothing after `return` runs.",
      "The shell splits the command line into words; `argc` counts them and `argv[0]` is the program name.",
      "Arguments always arrive as strings: convert them with `strtol` or `atoi`.",
    ],
    blocks: [
      { t: 'p', text: 'When you run a C program, execution of *your* code starts at the first `{` of a function called `main`, and the program ends when `main` returns. This lesson covers what `main` looks like, who calls it, what its return value is for, the order statements run in, and how it receives the words typed after the program name.' },
      { t: 'h', slug: 'anatomy-of-main', text: 'Anatomy of main' },
      { t: 'p', text: 'Hover or tap each part of the code to learn what it means.' },
      { t: 'visual', name: 'mainAnatomy' },

      // ───── main-function ─────
      { t: 'h', slug: 'who-calls-main', text: 'Who calls main?', id: 'main-function' },
      { t: 'p', text: '`main` is an ordinary function with a special name. Nothing in your code calls it. The C standard only says that "at program startup" the implementation calls `main`. On Linux with gcc and glibc, a chain of steps happens first. Here is what happens when you type `./hello` in a terminal:' },
      { t: 'table', head: ['Step', 'Who', 'What happens'], rows: [
        ['1', 'The shell', 'Splits the line into words and asks the kernel to run `./hello` with those words (the `execve` system call).'],
        ['2', 'The Linux kernel', 'Reads the executable file, maps its code and data into a fresh block of memory, and copies the argument words and environment variables onto the new program\'s stack.'],
        ['3', 'The dynamic loader `ld-linux-x86-64.so.2`', 'Maps `libc.so.6` into memory and fills in the addresses of `printf` and friends (see [[linking]]).'],
        ['4', '`_start`', 'The first instruction of your program. It is not your code: the linker added it from `Scrt1.o`. It finds `argc` and `argv` on the stack and calls `__libc_start_main`, passing it the address of `main`.'],
        ['5', '`__libc_start_main` (in libc)', 'Sets up the C library: the `stdin`/`stdout`/`stderr` streams, the `atexit` list, thread data. Then it calls `main(argc, argv, envp)`.'],
        ['6', 'Your `main`', 'Runs. Its `return n;` goes back to `__libc_start_main`.'],
        ['7', '`exit(n)` (in libc)', 'Calls the functions registered with `atexit` (newest first), flushes and closes every stream, then asks the kernel to end the process (`_exit`).'],
        ['8', 'The kernel', 'Frees the process\'s memory and keeps the 8-bit exit status until the shell collects it.'],
      ] },
      { t: 'code', caption: 'The real _start of a gcc 13 program (objdump -d hello), with comments added', code: `0000000000001060 <_start>:
    xor    %ebp,%ebp            # mark the outermost stack frame
    pop    %rsi                 # argc (top of the stack) -> 2nd argument
    mov    %rsp,%rdx            # argv (what is now on top) -> 3rd argument
    and    $0xfffffffffffffff0,%rsp   # align the stack to 16 bytes
    ...
    lea    0xca(%rip),%rdi      # 1st argument: the address of main
    call   *0x2f53(%rip)        # __libc_start_main(main, argc, argv, ...)
    hlt                         # never reached: exit() does not return` },
      { t: 'p', text: 'Steps 3 to 7 are glibc details; other systems use different names, but every hosted C implementation does the same three jobs: set up the library, call `main`, and clean up afterwards. That clean-up is why `printf` output that is still waiting in a buffer gets written even after `main` has finished (see [[streams-buffers]]).' },
      { t: 'example', id: 'main-9', title: 'Code that runs after main returns', explain: '`atexit` (see [[fn:exit-atexit]]) registers a function for step 7. `main` prints its two lines and returns; then `exit` calls the registered functions in **reverse** order: `goodbye` (registered last) first, then `cleanup`. The last `printf` in `main` has no `\\n`, so its text waits in the `stdout` buffer; the handlers\' text is added after it, and `exit` writes the whole buffer out only after the handlers have run.',
        code: `#include <stdio.h>
#include <stdlib.h>

static void cleanup(void) { printf("cleanup: runs after main\\n"); }
static void goodbye(void) { printf("goodbye: registered last, runs first\\n"); }

int main(void)
{
    atexit(cleanup);
    atexit(goodbye);
    printf("main: starting\\n");
    printf("main: returning 0 (no newline yet) ");
    return 0;                     /* -> exit(0) -> goodbye, cleanup */
}
`, tryThis: ['Swap the two `atexit` lines and predict the order.', 'Replace `return 0;` with `exit(0);`: the result is the same.'] },

      { t: 'h', slug: 'two-standard-forms', text: 'Two standard forms' },
      { t: 'table', head: ['Form', 'When to use'], rows: [
        ['`int main(void)`', 'Your program takes no command-line arguments. Use this by default.'],
        ['`int main(int argc, char *argv[])`', 'Your program reads arguments typed after its name, e.g. `./prog file.txt` (see [[command-line-args]]).'],
      ] },
      { t: 'p', text: 'Both forms work with the same start-up code: `__libc_start_main` always passes `argc` and `argv`, and with `(void)` `main` simply ignores them.' },
      { t: 'note', tone: 'warn', title: 'Avoid void main()', text: 'Some old books write `void main()`. It is not standard C. `main` must return an `int`, because the start-up code passes that number to the operating system.' },
      { t: 'p', text: 'These two forms are required of a **hosted** implementation, one that runs on an operating system. Firmware and kernels run **freestanding**, where the start-up function is implementation-defined ([[hosted-freestanding]]).' },

      // ───── exit-status ─────
      { t: 'h', slug: 'the-return-value-exit-status', text: 'The return value: exit status', id: 'exit-status' },
      { t: 'p', text: 'The `int` that `main` returns travels a long way: `__libc_start_main` passes it to `exit`, `exit` hands it to the kernel, and the kernel stores it until the **parent process** (usually the shell) asks how its child ended. The shell keeps it in the variable `$?`.' },
      { t: 'p', text: 'The meaning is a convention: **0 means success**, any other number means failure. `<stdlib.h>` names them `EXIT_SUCCESS` (0) and `EXIT_FAILURE` (1 on Linux); see [[fn:exit-atexit]]. Programs often use different non-zero codes for different problems: `grep` returns 1 for "no match" and 2 for "error".' },
      { t: 'p', text: '**Only 8 bits survive on Linux and macOS.** The kernel reports a child\'s end as one number that packs the exit code into 8 bits next to other information (such as which signal killed it). So the shell sees `status & 0xFF`, a value from 0 to 255: `return 256;` arrives as 0 and `return -1;` as 255. The shell itself uses 126 to 128 for "cannot run" and 128 + n for "killed by signal n" (134 = 128 + 6 for `abort`), so keep your own codes between 0 and 125.' },
      { t: 'code', caption: 'Reading and using the exit status in a Linux shell', code: `$ ./prog
$ echo $?                       # exit status of the last command
3
$ ./prog && echo "it worked"    # runs echo only if status is 0
$ ./prog || echo "it failed"    # runs echo only if status is not 0
$ if ./prog; then echo ok; else echo "failed with $?"; fi` },
      { t: 'p', text: 'The output panel under each editor on this site shows the same number as an **exit code** badge.' },
      { t: 'example', id: 'main-20', title: 'Return a different exit code', explain: 'Run this and look at the **exit code** badge in the output. Then change `return 3;` to `return 0;`.',
        code: `#include <stdio.h>

int main(void)
{
    printf("Something went wrong, reporting failure...\\n");
    return 3;
}
`, tryThis: ['Change the return value and watch the exit code badge change.', 'Use EXIT_SUCCESS / EXIT_FAILURE: add #include <stdlib.h> and return EXIT_FAILURE;'] },
      { t: 'example', id: 'main-21', title: 'Pick an exit code', stdin: '300\n', explain: 'Type any number into the input box. The program prints what the shell will see, `n & 0xFF` (the low 8 bits), and returns `n`. For 300 that is 300 - 256 = **44**; compare with the exit code badge.',
        code: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 2;                    /* bad input: a different code */

    printf("main returns %d\\n", n);
    printf("the shell will see %d\\n", n & 0xFF);
    return n;
}
`, tryThis: ['Try 0, 1, 255, 256 and 257.', 'Try -1 and -256.', 'Type a word instead of a number: the exit code is 2.'] },
      { t: 'example', id: 'main-22', edge: true, title: "What does return 256 report?", explain: "On Linux and macOS the exit status is only 8 bits (0 to 255): the shell sees `status & 0xFF`. So 256 becomes **0**, which means *success*, even though the program meant to fail. Likewise `return -1;` shows up as 255. Keep exit codes between 0 and 125.",
        code: `#include <stdio.h>

int main(void)
{
    int status = 256;

    printf("returning %d...\\n", status);
    return status;               // the OS keeps only the low 8 bits
}
`, tryThis: ["Return 257, then -1, and read the exit code badge each time."] },

      { t: 'h', slug: 'other-ways-to-end-a-program', text: "Other ways to end a program" },
      { t: 'table', head: ['Way to end', 'Needs', 'Meaning'], rows: [
        ['`return 0;` / `return EXIT_SUCCESS;`', '`<stdlib.h>` for the name', 'Success'],
        ['`return 1;` / `return EXIT_FAILURE;`', '`<stdlib.h>` for the name', 'Failure'],
        ['`exit(n);`', '`<stdlib.h>`', 'End the program from any function, with the same clean-up as returning from `main` ([[fn:exit-atexit]])'],
        ['Reaching the final `}` of main', '–', 'Same as `return 0;` (C99 and later)'],
      ] },
      { t: 'example', id: 'main-25', edge: true, title: "main with no return statement", explain: "Since C99, reaching the closing `}` of `main` is the same as `return 0;`, so the exit code is **0** and gcc does not warn. This rule is special to `main`: any other `int` function that falls off its end returns garbage (gcc warns with `-Wall`).",
        code: `#include <stdio.h>

int main(void)
{
    printf("no return statement below\\n");
}
`, tryThis: ["Add return 4; before the closing brace and compare the exit code."] },

      // ───── statement-order ─────
      { t: 'h', slug: 'statements-run-top-to-bottom', text: 'Statements run top to bottom', id: 'statement-order' },
      { t: 'p', text: 'Inside `main`, statements run **in the order they are written**, one at a time. Each one finishes completely before the next starts, and each runs exactly once unless a loop or a function call sends execution back (later lessons, such as [[kw:for]]).' },
      { t: 'p', text: 'Inside the machine, the compiler turned each statement into a few CPU instructions, stored one after another in memory. The CPU has a register called the **instruction pointer** (`rip` on x86-64) that holds the address of the next instruction. After each instruction it moves on to the following one, which is why the order of your statements becomes the order of execution. Only jump instructions change it: `call` to enter a function, `ret` to go back. `return 0;` in `main` compiles to `ret`, which sends `rip` back into `__libc_start_main`, so the instructions after it are never reached.' },
      { t: 'example', id: 'main-29', title: 'Order of execution', explain: 'Statements inside `main` run in order. Nothing after `return` runs.',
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
      { t: 'example', id: 'main-30', title: 'An assignment is not a formula', stdin: '4 25\n', explain: '`total = qty * price;` runs **once**, at the moment execution reaches it, using the values at that moment: 4 × 25 = 100. Changing `qty` to 10 afterwards does not update `total`; only running the multiplication again does (250).',
        code: `#include <stdio.h>

int main(void)
{
    int qty, price;
    if (scanf("%d %d", &qty, &price) != 2)
        return 1;

    int total = qty * price;          /* computed now, once */
    printf("total = %d\\n", total);

    qty = 10;                         /* total is NOT recomputed */
    printf("after qty = 10: total = %d\\n", total);

    total = qty * price;              /* runs the multiplication again */
    printf("recomputed:     total = %d\\n", total);
    return 0;
}
`, tryThis: ['Change the input to `3 7`.', 'Move the first `int total = ...` line above the `scanf`: what goes wrong, and what does gcc say?'] },

      { t: 'h', slug: 'comments-and-whitespace', text: 'Comments and whitespace' },
      { t: 'p', text: '**Comments** are notes for humans. The preprocessor removes them, so they never affect the program. **Whitespace** (spaces, tabs, blank lines) is ignored too, which is why you are free to indent code to make it readable.' },
      { t: 'code', code: `// a single-line comment: runs to the end of the line (C99 and later)

/* a block comment
   can span several lines */

int x = 5;   /* comments can also sit at the end of a line */` },
      { t: 'note', tone: 'warn', title: 'Block comments do not nest', text: 'In `/* outer /* inner */ still outer? */` the first `*/` ends the comment, so `still outer? */` becomes a syntax error.' },
      { t: 'example', id: 'main-35', title: 'Comments change nothing', explain: 'Both `printf` calls are identical to the compiler. The commented-out line does not run at all.',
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

      // ───── command-line-args ─────
      { t: 'h', slug: 'reading-command-line-arguments', text: 'Reading command-line arguments', id: 'command-line-args' },
      { t: 'p', text: 'When you type `./prog apple 42`, the program never sees that line as one piece of text. The **shell** first splits it into words, handles quotes and wildcards, and passes the finished list of words to the kernel (step 1 on the [[main-function]] page). The kernel copies each word, as a string ending in a zero byte, onto the new program\'s stack.' },
      { t: 'table', head: ['You type (bash)', 'argc', 'argv[0]', 'argv[1]', 'argv[2]'], rows: [
        ['`./prog apple 42`', '3', '`"./prog"`', '`"apple"`', '`"42"`'],
        ['`./prog   apple    42`', '3', '`"./prog"`', '`"apple"`', '`"42"`  (extra spaces vanish)'],
        ['`./prog "New York" 5`', '3', '`"./prog"`', '`"New York"`', '`"5"`  (quotes keep the space, then disappear)'],
        ['`./prog *.c`', 'depends', '`"./prog"`', '`"a.c"`', '`"b.c"`  (the shell expands `*.c` to matching file names)'],
        ['`./prog $HOME`', '2', '`"./prog"`', '`"/home/ana"`', '(the shell replaces variables)'],
        ['`./prog`', '1', '`"./prog"`', '`NULL`', '–'],
      ] },
      { t: 'list', items: [
        '`argc` (argument count) is the number of words, **including** the program name, so it is always at least 1.',
        '`argv` (argument vector) is a list of the [[memory-addresses|addresses]] of those strings. `argv[0]` is the program name *as it was typed* (`./prog`, or `/usr/bin/prog` with a full path).',
        '`argv[argc]` is always `NULL`, a marker for the end of the list.',
      ] },
      { t: 'p', text: 'In the examples below, type arguments into the **arguments** box (click **Args** in the toolbar to show it on any editor). The box splits on spaces like a very simple shell: it does not handle quotes or wildcards.' },
      { t: 'example', id: 'main-41', title: 'argc and argv', explain: '`argv[0]` is always the program name. The **arguments** box above the output holds the words typed after it: change them and run again. The loop (see [[kw:for]]) visits each index from 0 to `argc - 1`.', args: 'apple banana 42',
        code: `#include <stdio.h>

int main(int argc, char *argv[])
{
    printf("argc = %d\\n", argc);
    for (int i = 0; i < argc; i++)
        printf("argv[%d] = %s\\n", i, argv[i]);
    return 0;
}
` },
      { t: 'h', slug: 'arguments-are-strings', text: "Arguments are strings" },
      { t: 'p', text: 'Every argument arrives as a **string** of characters, even if it looks like a number: `"42"` is the bytes `\'4\'`, `\'2\'` and a zero byte, not the number 42. To compute with it, convert it: [[fn:strtol-strtod]] (with error checking) or the quick [[fn:atoi-atof]] (no error checking: `atoi("abc")` is just 0).' },
      { t: 'example', id: 'main-44', title: 'Turning arguments into numbers', explain: 'With fewer than two arguments the program prints how to use it and returns `EXIT_FAILURE`. Try deleting the arguments.', args: '12 30',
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
      { t: 'example', id: 'main-45', edge: true, title: "Is 10 less than 9?", args: "10 9", explain: "Compared as **strings** with `strcmp`, \"10\" comes before \"9\" because the first characters `'1'` and `'9'` decide it, exactly like dictionary order. Compared as **numbers** after `atoi`, 10 is bigger. Sorting file names like `img10.png` / `img9.png` runs into the same thing.",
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
      { t: 'note', tone: 'tip', title: 'Remember', text: 'Exactly one `main` per program. Curly braces `{ }` mark its body. Every statement ends with `;`.' },

      ...mainAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Terminal", "title": "Every command-line tool", "text": "`ls -l`, `grep error log.txt` and `git commit` are C-style programs: `main` reads `argv` to know what you asked for."}, {"icon": "Workflow", "title": "Scripts and CI pipelines", "text": "`make` and CI systems stop the build when a program returns non-zero. That is how a failing test fails the whole build."}, {"icon": "Server", "title": "Servers and daemons", "text": "Web servers such as nginx start in `main`, read their options, then run until stopped."}] },
      { t: 'example', id: 'main-49', title: "A tiny command-line calculator", explain: "Works like a real Unix tool: reads `argv`, prints errors to `stderr`, and returns different exit codes for different problems. Edit the **arguments** box.", args: "12 x 4",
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
  };
