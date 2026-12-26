import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'debugging',
  group: 'Advanced C',
  title: 'Debugging and GDB',
  icon: 'Bug',
  color: '#c92a2a',
  tagline: 'Reading compiler messages, stepping through a program with gdb, finding crashes from a backtrace, and catching memory and arithmetic bugs with sanitizers.',
  minutes: 70,
  keyPoints: [
    'Compile with `-Wall -Wextra` and read the **first** message first: later errors are often consequences of it. Treat warnings as bugs.',
    'Build with `-g` (debug information) and `-O0` for debugging, so gdb can show source lines and variables.',
    'gdb essentials: `break`, `run`, `next` (over calls), `step` (into calls), `print expr`, `display`, `info locals`, `backtrace`, `frame N`, `finish`, `continue`, `watch var`.',
    'After a crash, `backtrace` shows the chain of calls that led to it; the top frame in your code is where to look.',
    '`-fsanitize=address` reports out-of-bounds accesses, use-after-free, double free and leaks at the exact line; `-fsanitize=undefined` reports overflow, bad shifts and similar undefined behaviour.',
    'Debug systematically: reproduce, shrink the input, form a hypothesis, test it with one observation, fix the cause, add a test.',
  ],
  blocks: [
    { t: 'p', text: 'Every programmer writes bugs; good programmers find them quickly. This lesson collects the tools that the earlier lessons pointed to: the compiler\'s diagnostics, the gdb debugger, and the sanitizers built into gcc. The step-through views you have used throughout the course are recorded gdb sessions ([[kw:static]] and the pointer lessons used them); here you drive gdb yourself.' },
    { t: 'note', tone: 'info', title: 'Real sessions', text: 'Every terminal transcript in this lesson is recorded by `npm run gen`: gcc compiles the program, then gdb or the sanitized program runs it, and the output is stored exactly as printed. Only temporary directory names and process IDs are shortened.' },

    /* ───────────────────────── kinds of errors ───────────────────────── */
    { t: 'h', slug: 'kinds-of-errors', text: 'Kinds of errors', id: 'error-kinds' },
    { t: 'p', text: 'Where an error is detected decides which tool finds it. Each stage of the build ([[compilation-pipeline]]) catches its own kind:' },
    { t: 'table', head: ['Kind', 'Detected by', 'Example', 'Symptom'], rows: [
      ['syntax error', 'the compiler', 'a missing `;` or `}`', '`error: expected \';\' before …`; no program is produced'],
      ['compilation (semantic) error', 'the compiler', 'an undeclared variable, assigning a string to an `int`', '`error: \'cout\' undeclared`'],
      ['linking error', 'the linker', 'a function declared but never defined; `sqrt` without `-lm`', '`undefined reference to …` ([[linkage]])'],
      ['run-time error', 'the operating system or the C library', 'NULL dereference, division by zero, double free', 'the program is killed: `Segmentation fault`, `Floating point exception`, `Aborted`'],
      ['logical error', 'only you, through testing', '`<=` instead of `<`, a wrong formula', 'the program runs and exits normally, but the output is wrong'],
      ['undefined behaviour', 'sometimes a sanitizer', 'reading past an array, signed overflow', 'anything: correct output today, wrong tomorrow ([[signed-overflow]] is one case)'],
    ] },
    { t: 'p', text: 'These kinds describe *when* a mistake shows up. The C standard classifies the same mistakes differently, by what it promises: defined, implementation-defined, unspecified or undefined behavior, and constraint violations ([[behavior-categories]]).' },
    { t: 'p', text: 'Logical errors are the hardest because nothing complains. The defence is to know the expected output before running the program, and to test edge cases: zero, one element, negative numbers, the largest value, empty input.' },

    /* ───────────────────────── compiler messages ───────────────────────── */
    { t: 'h', slug: 'reading-compiler-messages', text: 'Reading compiler messages', id: 'compiler-messages' },
    { t: 'p', text: 'A gcc message has the form `file:line:column: kind: text`, followed by the source line with a caret under the problem, and often a `note:` with a suggestion. **Errors** stop compilation; **warnings** let it continue but almost always point at a real bug. The flags that matter ([[compilation-pipeline]]):' },
    { t: 'table', head: ['Flag', 'Effect'], rows: [
      ['`-std=c17`', 'compile as standard C17 (by default gcc uses C17 plus GNU extensions)'],
      ['`-Wall -Wextra`', 'the commonly useful warnings: uninitialised variables, format mismatches, missing returns, unused values, signed/unsigned comparisons…'],
      ['`-Wpedantic`', 'warn about everything the chosen standard does not allow, such as GNU extensions'],
      ['`-Wconversion`', 'warn about implicit conversions that may change a value: `int` to `char`, `double` to `int`, signed to unsigned ([[implicit-conversion]])'],
      ['`-Werror`', 'turn warnings into errors, so they cannot be ignored (common in CI)'],
      ['`-g`', 'include debug information: line numbers, variable names and types for gdb'],
      ['`-O0` / `-O2`', 'no optimisation (best for debugging) / optimised (some variables become "optimized out" in gdb)'],
      ['`-fsanitize=address,undefined`', 'add run-time checks (see the sanitizer page)'],
    ] },
    { t: 'tool', id: 'debug-tool-warnings', tool: 'warnings', title: 'Four bugs gcc finds before the program runs',
      explain: 'Each warning names a real bug: `%d` with a `double`, an `if (x = 0)` assignment, a variable used before it is set, and a function that can end without returning a value.',
      code: `#include <stdio.h>

static int sign(int x)
{
    if (x > 0)
        return 1;
    if (x < 0)
        return -1;
}

int main(void)
{
    double price = 9.99;
    int count;
    printf("price %d\\n", price);
    int x = 5;
    if (x = 0)
        printf("zero\\n");
    printf("%d %d\\n", count, sign(x));
    return 0;
}` },
    { t: 'p', text: 'Read the first message, fix it, recompile. A single missing `;` or `}` can produce a cascade of confusing errors further down, all of which disappear with the first fix.' },

    /* ───────────────────────── printf debugging ───────────────────────── */
    { t: 'h', slug: 'debugging-with-printf', text: 'Debugging with printf', id: 'printf-debugging' },
    { t: 'p', text: 'The simplest technique: print the values you believe in, and see which belief is wrong. It works everywhere, but three details matter:' },
    { t: 'list', items: [
      'Print to `stderr` (`fprintf(stderr, …)`): it is unbuffered, so the message appears even if the program crashes right after ([[standard-streams]]). A `printf` to `stdout` may still be sitting in the buffer when the crash happens.',
      'Print the **inputs** of the suspicious step, not just the result, and label every value.',
      'Use a macro you can switch off, such as `TRACE(x)` from the preprocessor lesson ([[conditional-compilation]]), so the prints do not have to be deleted by hand.',
    ] },
    { t: 'p', text: 'printf debugging needs a recompile for every new question. A debugger answers questions while the program is paused.' },

    /* ───────────────────────── errno / assert ───────────────────────── */
    { t: 'h', slug: 'errno-perror-and-assert', text: 'errno, perror, strerror and assert', id: 'errno-perror' },
    { t: 'p', text: 'Many library functions report failure in two parts: a return value that says **that** it failed (`NULL`, `EOF`, -1), and the global `errno` ([[hdr:errno-h]]) that says **why**, as a code such as `ENOENT` (no such file) or `EACCES` (permission denied). Two functions turn the code into text:' },
    { t: 'list', items: [
      '`perror("context")` prints `context: description` on `stderr`.',
      '`strerror(errno)` (in `<string.h>`) returns the description as a string, for your own message format.',
      'Read `errno` **immediately** after the failing call: any later library call may change it. A successful call does not reset it to 0, so check the return value first and `errno` only when the call failed ([[fn:strtol-strtod]] shows the exception: set `errno = 0` before the call).',
    ] },
    { t: 'example', id: 'debug-errno-1', title: 'Three ways to report a failure', explain: 'Opening a file that does not exist sets `errno` to `ENOENT` (2 on Linux). `perror` and `strerror` give the same text. The messages go to `stderr`, which the course runner shows after `stdout`.',
      code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    FILE *f = fopen("missing.cfg", "r");
    if (f == NULL) {
        int err = errno;               /* save it before calling anything else */
        printf("errno = %d (ENOENT is %d)\\n", err, ENOENT);
        perror("missing.cfg");
        fprintf(stderr, "cannot open %s: %s\\n", "missing.cfg", strerror(err));
        return 1;
    }
    fclose(f);
    return 0;
}` },
    { t: 'sub', text: 'Assertions' },
    { t: 'p', text: '`assert(condition)` from `<assert.h>` checks something that **must** be true if the program is correct, such as a function\'s precondition. If it is false, the program prints the condition, file, line and function, and aborts. Assertions catch programmer mistakes early, near their cause; they are not for user errors such as bad input or a missing file, because they are removed when compiling with `-DNDEBUG`. The full rules: [[fn:assert]].' },
    { t: 'example', id: 'debug-assert-1', edge: true, title: 'An assertion catching a bad call', explain: 'The second call breaks the precondition `n > 0`. The message names the expression, the file, the line and the function, then the program is killed by SIGABRT.',
      code: `#include <stdio.h>
#include <assert.h>

static double mean(const int *a, int n)
{
    assert(a != NULL && n > 0);
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    return (double)sum / n;
}

int main(void)
{
    int marks[3] = { 70, 80, 90 };
    printf("%.1f\\n", mean(marks, 3));
    fflush(stdout);
    printf("%.1f\\n", mean(marks, 0));
    return 0;
}` },

    /* ───────────────────────── gdb basics ───────────────────────── */
    { t: 'h', slug: 'stepping-through-with-gdb', text: 'Stepping through a program with gdb', id: 'gdb-basics' },
    { t: 'p', text: 'gdb runs your program under its control. Compile with `-g -O0`, start `gdb ./prog`, set a **breakpoint** where you want to stop, then `run`. While stopped you can inspect anything and move on one line at a time.' },
    { t: 'table', head: ['Command', 'Short', 'Does'], rows: [
      ['`break main` / `break file.c:12`', '`b`', 'stop when execution reaches the function or line'],
      ['`run` (with `< input.txt` to redirect stdin)', '`r`', 'start the program'],
      ['`next`', '`n`', 'run the current line, stepping **over** function calls'],
      ['`step`', '`s`', 'run the current line, stepping **into** a called function'],
      ['`finish`', '', 'run until the current function returns, and show its return value'],
      ['`continue`', '`c`', 'run until the next breakpoint'],
      ['`print expr`', '`p`', 'evaluate any C expression: `p a[i]`, `p *ptr`, `p arr`, `p/x n` (hex)'],
      ['`display expr`', '', 'print it automatically after every step'],
      ['`info locals` / `info args`', '', 'all local variables / the parameters'],
      ['`list`', '`l`', 'show source around the current line'],
      ['`quit`', '`q`', 'leave gdb'],
    ] },
    { t: 'tool', id: 'debug-tool-gdb-step', tool: 'gdb', title: 'A first gdb session',
      gdb: ['break average', 'run', 'info args', 'next', 'next', 'next', 'print i', 'print sum', 'print values[0]@n', 'finish', 'continue'],
      explain: 'The breakpoint stops at the first line of `average`. `next` runs one line at a time; `print values[0]@n` prints `n` elements starting at `values[0]`, which is how to see an array passed as a pointer ([[arrays-functions]]). `finish` runs to the end of the function and shows the value it returned.',
      code: `#include <stdio.h>

static double average(const int *values, int n)
{
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += values[i];
    return (double)sum / n;
}

int main(void)
{
    int marks[4] = { 72, 85, 90, 64 };
    double avg = average(marks, 4);
    printf("average %.2f\\n", avg);
    return 0;
}` },

    /* ───────────────────────── crashes ───────────────────────── */
    { t: 'h', slug: 'finding-a-crash', text: 'Finding a crash with backtrace', id: 'backtrace' },
    { t: 'p', text: 'When a program receives a signal such as SIGSEGV (segmentation fault: an access to memory it does not own, [[null-pointer]]), gdb stops it at the faulting instruction. `backtrace` (`bt`) then lists the **call stack**: the current function first, then the function that called it, and so on to `main` ([[call-stack]]). `frame N` selects a frame so that `print` and `info locals` show that function\'s variables.' },
    { t: 'tool', id: 'debug-tool-gdb-crash', tool: 'gdb',
      title: 'From segmentation fault to cause',
      gdb: ['run', 'backtrace', 'frame 1', 'print name', 'frame 2', 'print i', 'print users[i]'],
      explain: 'The crash is inside `strlen`, a library function (gdb has no source for it, hence the warning). Frame 1 is our `name_length`: `print name` shows `0x0`, a NULL pointer. Frame 2 is `main`, where `i` is 2 and `users[2]` is the missing name.',
      code: `#include <stdio.h>
#include <string.h>

static size_t name_length(const char *name)
{
    return strlen(name);
}

int main(void)
{
    const char *users[3] = { "ana", "bruno", NULL };
    size_t total = 0;
    for (int i = 0; i < 3; i++)
        total += name_length(users[i]);
    printf("total %zu\\n", total);
    return 0;
}` },
    { t: 'p', text: 'Because `strlen` comes from the C library, its frame shows an assembly-level location; look for the first frame in your own code. Variables can only be printed in the frame that owns them: `i` exists in `main` (frame 2), not in `name_length`. `up` and `down` move one frame at a time.' },
    { t: 'sub', text: 'Core dumps' },
    { t: 'p', text: 'A program that crashed outside gdb can still be examined: if core dumps are enabled (`ulimit -c unlimited`; on many Linux systems they are collected by `systemd-coredump`, see `coredumpctl`), the kernel saves the process\'s memory to a file, and `gdb ./prog core` opens it at the moment of the crash, ready for `bt`.' },

    /* ───────────────────────── watchpoints ───────────────────────── */
    { t: 'h', slug: 'watchpoints-and-conditional-breakpoints', text: 'Watchpoints and conditional breakpoints', id: 'watchpoints' },
    { t: 'p', text: 'Two features save a lot of stepping: a **conditional breakpoint** (`break 12 if i == 997`) stops only when the condition is true, and a **watchpoint** (`watch total`) stops whenever a variable\'s value changes, showing the old and new values. Watchpoints answer the question "who changed this?", the hardest one in a large program.' },
    { t: 'tool', id: 'debug-tool-gdb-watch', tool: 'gdb',
      gdb: ['break 9', 'run', 'print s.limit', 'watch s.limit', 'continue', 'print i', 'delete', 'continue'],
      title: 'Who overwrote limit?',
      explain: 'The loop writes `buf[8]`, one element past the end of `buf`. In this structure `limit` is stored right after `buf`, so the watchpoint stops on the out-of-bounds write and shows `s.limit` changing from 100 to 8, with `i` equal to 8 ([[array-indexing]]). gdb reports the line *after* the write has finished, so it shows the loop header. `delete` removes the watchpoint before the program runs to its end. Writing outside an array is undefined behaviour even when it lands inside the same structure.',
      code: `#include <stdio.h>

int main(void)
{
    struct {
        int buf[8];
        int limit;
    } s = { .limit = 100 };
    for (int i = 0; i <= 8; i++)   /* bug: <= */
        s.buf[i] = i;
    printf("limit = %d\\n", s.limit);
    return 0;
}` },

    /* ───────────────────────── sanitizers ───────────────────────── */
    { t: 'h', slug: 'sanitizers', text: 'Sanitizers: AddressSanitizer and UBSan', id: 'sanitizers' },
    { t: 'p', text: 'Many memory bugs do not crash: they silently read garbage or corrupt another variable, as in the watchpoint example. **Sanitizers** make gcc insert checks around every memory access or risky operation, so the program stops at the first bug with a precise report. They slow the program down (AddressSanitizer about 2×), so they are used in testing and CI, not in production builds.' },
    { t: 'table', head: ['Flag', 'Catches'], rows: [
      ['`-fsanitize=address` (ASan)', 'out-of-bounds reads and writes on heap, stack and globals; use after free; double free; memory leaks at exit ([[memory-bugs]])'],
      ['`-fsanitize=undefined` (UBSan)', 'signed overflow, shifts by too much, division by zero, misaligned pointers, invalid `bool`/`enum` values…'],
    ] },
    { t: 'tool', id: 'debug-tool-asan', tool: 'asan', title: 'AddressSanitizer: a heap buffer overflow',
      explain: 'The report names the bug (`heap-buffer-overflow`), the faulting line (`prog.c:11`, the write `copy[len] = \'\\0\'` one byte past an 8-byte block) and where the block was allocated (`prog.c:8`): `malloc(len)` forgot the byte for the terminator. The shadow-byte map at the end shows the block (`00`) surrounded by red zones (`fa`). Without the sanitizer this program usually prints the right answer.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char *duplicate(const char *s)
{
    size_t len = strlen(s);
    char *copy = malloc(len);      /* bug: no room for '\\0' */
    if (copy == NULL) return NULL;
    memcpy(copy, s, len);
    copy[len] = '\\0';
    return copy;
}

int main(void)
{
    char *d = duplicate("sanitize");
    if (d != NULL)
        printf("%s\\n", d);
    free(d);
    return 0;
}` },
    { t: 'tool', id: 'debug-tool-ubsan', tool: 'ubsan', title: 'UBSan: overflow and a bad shift',
      explain: 'Each runtime error names the line, the operation and the values. The program keeps running after a UBSan report (by default) and prints whatever the hardware produced: the results are meaningless ([[signed-overflow]]). Its own output comes last because stdout is buffered while the reports go straight to stderr.',
      code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int big = INT_MAX;
    int next = big + 1;
    int bits = 40;
    unsigned mask = 1u << bits;
    printf("%d %u\\n", next, mask);
    return 0;
}` },

    /* ───────────────────────── strategy ───────────────────────── */
    { t: 'h', slug: 'a-debugging-strategy', text: 'A debugging strategy', id: 'debugging-strategy' },
    { t: 'list', items: [
      '**Reproduce** the bug reliably: same input, same command. A bug you cannot reproduce cannot be confirmed fixed.',
      '**Shrink** the input or the program until the bug still happens with as little as possible. Often the cause becomes obvious.',
      '**Read** the warnings with `-Wall -Wextra`, and run once with `-fsanitize=address,undefined`: they find many bugs for free.',
      '**Hypothesise and test**: "I think `count` is wrong after the loop". Check exactly that, with `print` or a watchpoint. Bisect: is the value right halfway through?',
      '**Fix the cause**, not the symptom: adding `+ 1` where a value comes out one short hides an off-by-one somewhere else ([[loop-mistakes]]).',
      '**Keep a test** that failed before the fix, so the bug cannot return unnoticed.',
    ] },

    /* ───────────────────────── guided debugging ───────────────────────── */
    { t: 'h', slug: 'guided-debugging', text: 'Guided debugging: three bugs to find with gdb', id: 'guided-debugging' },
    { t: 'p', text: 'Each program below has one bug. Run it here first and see the wrong result. Then press **Open in the playground** (the arrow button on the editor), choose **Debugging**, paste the gdb commands into the gdb box and press **Run gdb**: you get a real gdb session on the code, the same as on your own machine ([[gdb-basics]]). Work out the cause from what gdb shows **before** reading the explanation.' },
    { t: 'example', id: 'debug-guided-average', title: 'Task 1: an average that comes out too low',
      explain: 'The marks are 7, 8 and 8, so the average should be 7.67, but the program prints 7.00. Debug it with: `break 10`, `run`, `print sum`, `print n`, `print sum / n`, `print (double)sum / n`. gdb shows `sum = 23` and `n = 3` (both right) but `sum / n` is `7`: the division is done in `int` before the result is stored in the `double`, so the fraction is already gone ([[integer-division]]). The last command shows the fix: `(double)sum / n` gives 7.666….',
      code: `#include <stdio.h>

int main(void)
{
    int marks[] = {7, 8, 8};
    int n = 3;
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += marks[i];
    double avg = sum / n;
    printf("average: %.2f\\n", avg);
    return 0;
}
` },
    { t: 'example', id: 'debug-guided-crash', edge: true, title: 'Task 2: a crash with no message',
      explain: 'The program is killed by SIGSEGV. Even the `7` from the first call is lost: `stdout` was a pipe, so it was still in the buffer when the program died ([[standard-streams]]). Debug it with: `run`, `backtrace`, `print p`, `print line`, `up`, `list`. gdb stops on line 8 inside `value_after`, called from line 14; `p` is `0x0` because `"speed 7"` has no `=`, and `strchr` returns `NULL` when it finds nothing ([[fn:strchr]]). The fix is to check: `if (p == NULL) return -1;`.',
      code: `#include <stdio.h>
#include <string.h>

/* the digit after the separator, e.g. 7 for "speed=7" */
int value_after(const char *line, char sep)
{
    const char *p = strchr(line, sep);
    return p[1] - '0';
}

int main(void)
{
    printf("%d\\n", value_after("speed=7", '='));
    printf("%d\\n", value_after("speed 7", '='));
    return 0;
}
` },
    { t: 'example', id: 'debug-guided-total', title: 'Task 3: a total that stays 0',
      explain: 'The prices add up to 20, but the program prints `total: 0`. Debug it with: `break 9`, `run`, `info locals`, `continue`, `info locals`. `info locals` lists **two** variables called `total`: the line `int total = 0;` inside the loop declares a new one that hides the outer one ([[scope]]), and it starts again from 0 on every pass. The fix is to delete the inner declaration. `gcc -Wshadow` warns about this mistake; it is not part of `-Wall`.',
      code: `#include <stdio.h>

int main(void)
{
    int prices[] = {4, 10, 6};
    int total = 0;
    for (int i = 0; i < 3; i++) {
        int total = 0;
        total += prices[i];
    }
    printf("total: %d\\n", total);
    return 0;
}
` },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'debugging-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'debug-ex-off-by-one', kind: 'fix', title: 'Find the bug a sanitizer would report',
      task: 'The program reads n (1 to 20) and then n integers, and prints `max M`, the largest value. `max_of` reads one element past the end of the array (AddressSanitizer reports it as a stack-buffer-overflow), so the answer depends on whatever lies after the array: here the program deliberately keeps a large value there. Fix the loop. Invalid input (n out of range, too few values) prints `invalid input`.',
      starter: `#include <stdio.h>

static int max_of(const int *a, int n)
{
    int best = a[0];
    for (int i = 1; i <= n; i++)
        if (a[i] > best)
            best = a[i];
    return best;
}

int main(void)
{
    struct { int a[20]; int after; } s = { { 0 }, 999 };
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &s.a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    if (n == 20)
        s.after = 999;           /* the value just past the array */
    else
        s.a[n] = 999;
    printf("max %d\\n", max_of(s.a, n));
    return 0;
}`,
      solution: `#include <stdio.h>

static int max_of(const int *a, int n)
{
    int best = a[0];
    for (int i = 1; i < n; i++)
        if (a[i] > best)
            best = a[i];
    return best;
}

int main(void)
{
    struct { int a[20]; int after; } s = { { 0 }, 999 };
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &s.a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    if (n == 20)
        s.after = 999;           /* the value just past the array */
    else
        s.a[n] = 999;
    printf("max %d\\n", max_of(s.a, n));
    return 0;
}`,
      tests: [{ stdin: '4\n12 91 40 7\n' }, { stdin: '3\n-8 -3 -20\n', label: 'all negative' }, { stdin: '1\n42\n', label: 'one element' }, { stdin: '5\n1 2 3 4 50\n', label: 'largest is last' }, { stdin: '0\n', label: 'n out of range' }, { stdin: '3\n1 2\n', label: 'too few values' }],
      hints: ['How many times does the loop run for n = 4? Which indices does it read?', 'Valid indices are 0 to n - 1.'] },
    { t: 'exercise', id: 'debug-ex-votes', kind: 'fix', level: 'medium', title: 'A vote counter with two bugs the warnings point at',
      task: 'The program reads votes until `0` or the end of input: `1` is yes, `2` is no, `3` is abstain, anything else is invalid. It prints `yes Y, no N, abstain A, invalid I`. For `1 2 2 3 7 0` it must print `yes 1, no 2, abstain 1, invalid 1`, but it reports every vote as invalid, and once that is fixed every `no` is counted as an abstention too. Compile with `-Wall -Wextra`: the two warnings point straight at the two bugs. Fix them.',
      starter: `#include <stdio.h>

int main(void)
{
    int v, yes = 0, no = 0, abstain = 0, invalid = 0;
    while (scanf("%d", &v) == 1) {
        if (v = 0)
            break;
        switch (v) {
        case 1:
            yes++;
            break;
        case 2:
            no++;
        case 3:
            abstain++;
            break;
        default:
            invalid++;
            break;
        }
    }
    printf("yes %d, no %d, abstain %d, invalid %d\\n", yes, no, abstain, invalid);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int v, yes = 0, no = 0, abstain = 0, invalid = 0;
    while (scanf("%d", &v) == 1) {
        if (v == 0)
            break;
        switch (v) {
        case 1:
            yes++;
            break;
        case 2:
            no++;
            break;
        case 3:
            abstain++;
            break;
        default:
            invalid++;
            break;
        }
    }
    printf("yes %d, no %d, abstain %d, invalid %d\\n", yes, no, abstain, invalid);
    return 0;
}`,
      tests: [{ stdin: '1 2 2 3 7 0\n', label: 'every kind of vote' }, { stdin: '2 2 2\n', label: 'only no votes, no terminating 0' }, { stdin: '0 1 1\n', label: 'stops at the first 0' }, { stdin: '', label: 'no votes' }, { stdin: '1 -3 x 2\n', label: 'stops at a non-number' }],
      hints: ['`warning: suggest parentheses around assignment used as truth value`: `v = 0` stores 0 in `v` and is always false.', '`warning: this statement may fall through`: without `break`, execution continues into the next `case`.'],
      explain: '`v == 0` compares instead of assigning, so `v` keeps the vote; the added `break` stops `case 2` from running into `case 3`. Both mistakes compile, which is why `-Wall -Wextra` is worth reading.' },
    { t: 'exercise', id: 'debug-ex-errno', kind: 'complete', level: 'easy', title: 'Report why fopen failed with strerror and errno',
      task: 'The program creates `present.txt`, reads a file name from the input line and prints the first line of that file. Complete the error branch: when `fopen` fails, print `error: NAME: MESSAGE (errno N)` using `strerror(errno)` and the value of `errno`, then exit with status 1 (the file `present.txt` must still be removed). On Linux, `missing.txt` gives `error: missing.txt: No such file or directory (errno 2)`.',
      starter: `#include <errno.h>
#include <stdio.h>
#include <string.h>

int main(void)
{
    FILE *f = fopen("present.txt", "w");
    if (f == NULL)
        return 1;
    fputs("hello from the file\\n", f);
    fclose(f);

    char name[100], line[100];
    if (fgets(name, sizeof name, stdin) == NULL)
        name[0] = '\\0';
    name[strcspn(name, "\\n")] = '\\0';

    f = fopen(name, "r");
    if (f == NULL) {
        /* TODO: print the error message described in the task */
        remove("present.txt");
        return 1;
    }
    if (fgets(line, sizeof line, f) != NULL)
        printf("%s", line);
    fclose(f);
    remove("present.txt");
    return 0;
}`,
      solution: `#include <errno.h>
#include <stdio.h>
#include <string.h>

int main(void)
{
    FILE *f = fopen("present.txt", "w");
    if (f == NULL)
        return 1;
    fputs("hello from the file\\n", f);
    fclose(f);

    char name[100], line[100];
    if (fgets(name, sizeof name, stdin) == NULL)
        name[0] = '\\0';
    name[strcspn(name, "\\n")] = '\\0';

    f = fopen(name, "r");
    if (f == NULL) {
        int err = errno;
        printf("error: %s: %s (errno %d)\\n", name, strerror(err), err);
        remove("present.txt");
        return 1;
    }
    if (fgets(line, sizeof line, f) != NULL)
        printf("%s", line);
    fclose(f);
    remove("present.txt");
    return 0;
}`,
      tests: [{ stdin: 'present.txt\n', label: 'the file exists' }, { stdin: 'missing.txt\n', label: 'no such file' }, { stdin: 'present.txt/inside\n', label: 'a file used as a directory' }, { stdin: '\n', label: 'empty name' },
        { stdin: '', label: 'no input at all' }, { stdin: 'present.txt', label: 'the file exists, no final newline' }, { stdin: 'no/such/dir/file.txt\n', label: 'a missing directory' }],
      hints: ['Copy `errno` into a variable straight after the failing call: any later library call may change it.', '`strerror(err)` returns the text for an error number, the same text `perror` prints.'],
      explain: 'Saving `errno` immediately keeps the reason for the `fopen` failure; `strerror` turns the number into a message. On Linux `ENOENT` is 2 and `ENOTDIR` (a path that goes through a regular file) is 20.' },
    { t: 'exercise', id: 'debug-ex-average', kind: 'modify', level: 'easy', title: 'Print an exact average instead of a truncated one',
      task: 'The program reads whole numbers until the end of input or a non-number and prints `average A` as a whole number (the division truncates). Change it to print the exact average with 2 decimals: for `1 2 4` it must print `average 2.33`. Beware of two classic bugs: `sum / n` is still integer division even if the result is stored in a `double`, and printing an `int` with `%f` is wrong (`-Wall` warns about the format). With no numbers it still prints `no numbers` and exits with status 1.',
      starter: `#include <stdio.h>

int main(void)
{
    int x, n = 0;
    long sum = 0;
    while (scanf("%d", &x) == 1) {
        sum += x;
        n++;
    }
    if (n == 0) {
        printf("no numbers\\n");
        return 1;
    }
    long avg = sum / n;
    printf("average %ld\\n", avg);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int x, n = 0;
    long sum = 0;
    while (scanf("%d", &x) == 1) {
        sum += x;
        n++;
    }
    if (n == 0) {
        printf("no numbers\\n");
        return 1;
    }
    double avg = (double)sum / n;
    printf("average %.2f\\n", avg);
    return 0;
}`,
      tests: [{ stdin: '1 2 4\n', label: 'not a whole number' }, { stdin: '5\n', label: 'one number' }, { stdin: '-1 -2\n', label: 'negative average' }, { stdin: '', label: 'no numbers' }, { stdin: '7 8 x 100\n', label: 'stops at a non-number' }],
      hints: ['Convert one operand before dividing: `(double)sum / n`.', 'A `double` is printed with `%f` (or `%.2f`); `%ld` is for `long`.'],
      explain: 'The cast makes the division happen in `double`, so the fraction is kept, and `%.2f` matches the `double` argument and rounds to 2 decimals.' },
    { t: 'exercise', id: 'debug-ex-strtol', kind: 'write', level: 'hard', title: 'Validate every input line with strtol and errno',
      task: 'Read lines (at most 99 characters) until the end of input. Each line should hold one whole number that fits in an `int`, optionally with spaces around it. Parse it with `strtol` (base 10), using `errno` and the end pointer, and print `line K: ok V`, or `line K: error: not a number` (no digits, including an empty line), `line K: error: out of range` (`ERANGE`, or outside `INT_MIN`..`INT_MAX`) or `line K: error: trailing characters` (anything but whitespace after the number). Finish with `sum S, errors E` (sum of the valid numbers) and exit with status 0 if every line was valid, 2 otherwise.',
      starter: `#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

int main(void)
{
    /* read lines with fgets, check each with strtol, print, set the exit status */
    return 0;
}`,
      solution: `#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

int main(void)
{
    char line[100];
    int k = 0, errors = 0;
    long long sum = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        k++;
        char *end;
        errno = 0;
        long v = strtol(line, &end, 10);
        const char *problem = NULL;
        if (end == line)
            problem = "not a number";
        else if (errno == ERANGE || v < INT_MIN || v > INT_MAX)
            problem = "out of range";
        else {
            while (isspace((unsigned char)*end))
                end++;
            if (*end != '\\0')
                problem = "trailing characters";
        }
        if (problem != NULL) {
            printf("line %d: error: %s\\n", k, problem);
            errors++;
        } else {
            printf("line %d: ok %ld\\n", k, v);
            sum += v;
        }
    }
    printf("sum %lld, errors %d\\n", sum, errors);
    return errors ? 2 : 0;
}`,
      tests: [{ stdin: '10\n-20\n  7  \n', label: 'all valid, extra spaces' }, { stdin: '12abc\nabc\n\n', label: 'trailing junk, no digits, empty line' }, { stdin: '99999999999999999999\n2147483648\n-2147483648\n', label: 'range limits' }, { stdin: '', label: 'no input' }, { stdin: '+5\n0x10\n', label: 'plus sign and hex' }],
      hints: ['Set `errno = 0` before calling `strtol`: it only sets `errno` on failure, it never clears it.', 'If `end == line`, no digits were read. After a good number, skip spaces from `end`: anything left (other than the newline) is trailing junk.', '`strtol` returns a `long`, which is 64-bit on x86-64 Linux: compare it with `INT_MIN`/`INT_MAX` as well.'],
      explain: '`strtol` reports three different failures in three places: the end pointer (no digits or junk after them), `errno` (`ERANGE`) and the value itself (too big for `int`). Checking all three, and returning a non-zero status, makes bad input visible to the user and to scripts.' },
    { t: 'quiz', id: 'debug-assessment', title: 'Debugging: end-of-module assessment', questions: [
      { q: 'In gdb, what is the difference between `next` and `step`?', options: ['`next` runs a function call as one line; `step` enters the called function', '`step` skips breakpoints', '`next` runs to the next breakpoint', 'none: they are synonyms'], answer: 0, why: '`step` goes into calls; `finish` comes back out.' },
      { q: 'A program crashes with a segmentation fault. Which gdb command shows how execution got there?', options: ['`backtrace`', '`list`', '`info breakpoints`', '`display`'], answer: 0, why: 'It lists the call stack, innermost frame first.' },
      { q: 'Which command stops the program whenever `total` changes value?', options: ['`watch total`', '`break total`', '`display total`', '`print total`'], answer: 0, why: '`display` prints it after each stop; `watch` stops when it changes.' },
      { q: 'Why compile with `-g -O0` for debugging?', options: ['so gdb has line and variable information and the code follows the source closely', 'because -O0 programs never crash', 'because gdb cannot open optimised programs', 'to enable the sanitizers'], answer: 0, why: 'Optimisation reorders code and removes variables ("optimized out").' },
      { q: 'Which tool reports a heap-buffer-overflow at the exact line?', options: ['`-fsanitize=address`', '`-Wall`', '`-O2`', '`-fsanitize=undefined`'], answer: 0, why: 'UBSan covers undefined arithmetic and similar; memory errors are ASan\'s job.' },
      { q: 'Why does a debug message printed with `printf` sometimes not appear before a crash?', options: ['stdout is buffered and the buffer was never flushed', 'printf ignores crashes', 'the compiler removes it', 'stderr is buffered'], answer: 0, why: 'Print debugging output to `stderr`, which is unbuffered, or call `fflush(stdout)`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a = 7, b = 2;
    double r = a / b;
    printf("%.1f\\n", r);
    return 0;
}`, options: ['3.0', '3.5', '3', '4.0'], answer: 0, why: 'Both operands are `int`, so `a / b` is integer division (3) before the result is converted to `double`. Write `(double)a / b` to get 3.5.', wrong: ['', 'The division is done in `int` first; storing the result in a `double` cannot bring the fraction back.', '`%.1f` always prints one decimal.', 'Integer division truncates toward zero; it does not round up.'] },
      { q: 'What does this print? (gcc warns about it with `-Wall`.)', output: true, code: `#include <stdio.h>
int main(void)
{
    int x = 5;
    if (x = 0)
        printf("zero\\n");
    else
        printf("x is %d\\n", x);
    return 0;
}`, options: ['x is 0', 'x is 5', 'zero'], answer: 0, why: '`x = 0` assigns 0 to `x`; the value of the assignment, 0, is false, so the `else` branch prints the now-changed `x`.', wrong: ['', 'The condition assigned 0 to `x` before the `else` branch ran.', 'The value of `x = 0` is 0, which is false.'] },
      { q: 'What does this print? (gcc warns about it with `-Wextra`.)', output: true, code: `#include <stdio.h>
int main(void)
{
    int n = 2;
    switch (n) {
    case 1:
        printf("one ");
    case 2:
        printf("two ");
    case 3:
        printf("three\\n");
        break;
    default:
        printf("other\\n");
    }
    return 0;
}`, options: ['two three', 'two', 'one two three', 'two three\\nother'], answer: 0, why: 'Execution jumps to `case 2` and falls through into `case 3` because there is no `break`; the `break` after `three` stops it.', wrong: ['', 'Without `break`, the following case runs too.', 'Execution starts at the matching label, `case 2`; earlier cases are skipped.', 'The `break` after `three` leaves the switch before `default`.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Server', title: 'Production crashes', text: 'Services on Linux are configured to keep core dumps; engineers open them with gdb and the exact binary that crashed to get a backtrace.' },
      { icon: 'ShieldCheck', title: 'Continuous integration', text: 'Large C projects run their test suites with ASan and UBSan on every change; Google\'s OSS-Fuzz runs sanitizer builds of open-source projects continuously.' },
      { icon: 'Cpu', title: 'Embedded systems', text: 'gdb talks to a microcontroller over a JTAG or SWD probe (via OpenOCD or gdbserver) to set breakpoints in firmware.' },
      { icon: 'Router', title: 'Network devices', text: 'Daemons on network operating systems are debugged by attaching gdb to the running process (`gdb -p PID`) without restarting it.' },
      { icon: 'Gauge', title: 'Performance', text: 'Related tools, such as Valgrind and perf, find leaks, cache misses and hot spots.' },
    ] },
  ],
};
