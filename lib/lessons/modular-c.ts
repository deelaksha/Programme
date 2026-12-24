import type { Lesson } from '../lessons';

/*
 * One small program, reused on every page: the grading logic of the student-records project split into a module.
 * Each `files` block with `commands` is a terminal session recorded by the generator in a fresh folder that holds
 * exactly the listed files. Makefile recipe lines start with a real tab (written \t below).
 */

const GRADES_H = `#ifndef GRADES_H
#define GRADES_H

#define PASS_MARK 60    /* scores below this get an F */

/* 90-100: 'A', 80-89: 'B', 70-79: 'C', PASS_MARK-69: 'D', below PASS_MARK: 'F' */
char grade_letter(int score);

/* The highest of the first n scores; n must be at least 1. */
int best_score(const int *scores, int n);

#endif
`;

/* grades.h with a compile-time check on PASS_MARK (from the assertions page on). */
const GRADES_H_SA = `#ifndef GRADES_H
#define GRADES_H

#define PASS_MARK 60    /* scores below this get an F */
_Static_assert(PASS_MARK > 0 && PASS_MARK < 70, "PASS_MARK must lie below the C band");

/* 90-100: 'A', 80-89: 'B', 70-79: 'C', PASS_MARK-69: 'D', below PASS_MARK: 'F' */
char grade_letter(int score);

/* The highest of the first n scores; n must be at least 1. */
int best_score(const int *scores, int n);

#endif
`;

const GRADE_LETTER = `char grade_letter(int score)
{
    if (score >= 90)
        return 'A';
    if (score >= 80)
        return 'B';
    if (score >= 70)
        return 'C';
    if (score >= PASS_MARK)
        return 'D';
    return 'F';
}
`;

const BEST_SCORE = `int best_score(const int *scores, int n)
{
    int best = scores[0];
    for (int i = 1; i < n; i++)
        if (scores[i] > best)
            best = scores[i];
    return best;
}
`;

const GRADES_C = `#include "grades.h"

${GRADE_LETTER}
${BEST_SCORE}`;

/* The boundary bug the tests catch: 90 gets a B. */
const GRADES_C_BOUNDARY_BUG = `#include "grades.h"

${GRADE_LETTER.replace('score >= 90', 'score > 90')}
${BEST_SCORE}`;

/* The off-by-one AddressSanitizer catches: the loop reads scores[n]. */
const GRADES_C_OFF_BY_ONE = `#include "grades.h"

${GRADE_LETTER}
${BEST_SCORE.replace('i < n', 'i <= n')}`;

const MAIN_C = `#include <stdio.h>
#include "grades.h"

int main(void)
{
    const int scores[] = { 72, 95, 58, 81 };
    const int n = (int)(sizeof scores / sizeof scores[0]);

    for (int i = 0; i < n; i++)
        printf("%d -> %c\\n", scores[i], grade_letter(scores[i]));
    printf("best: %d\\n", best_score(scores, n));
    return 0;
}
`;

const MAKEFILE = `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -g

prog: main.o grades.o
\t$(CC) $(CFLAGS) main.o grades.o -o prog

main.o: main.c grades.h
\t$(CC) $(CFLAGS) -c main.c

grades.o: grades.c grades.h
\t$(CC) $(CFLAGS) -c grades.c

.PHONY: clean
clean:
\trm -f prog *.o
`;

/* The same Makefile with the header missing from both prerequisite lists. */
const MAKEFILE_NO_DEPS = MAKEFILE.replace('main.o: main.c grades.h', 'main.o: main.c').replace('grades.o: grades.c grades.h', 'grades.o: grades.c');

/* The same Makefile indented with spaces instead of tabs. */
const MAKEFILE_SPACES = MAKEFILE.replace(/\t/g, '    ');

const MAKEFILE_TEST = `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -g

prog: main.o grades.o
\t$(CC) $(CFLAGS) main.o grades.o -o prog

test_grades: test_grades.o grades.o
\t$(CC) $(CFLAGS) test_grades.o grades.o -o test_grades

main.o: main.c grades.h
\t$(CC) $(CFLAGS) -c main.c

grades.o: grades.c grades.h
\t$(CC) $(CFLAGS) -c grades.c

test_grades.o: test_grades.c grades.h
\t$(CC) $(CFLAGS) -c test_grades.c

.PHONY: test clean
test: test_grades
\t./test_grades

clean:
\trm -f prog test_grades *.o
`;

const MAKEFILE_ASAN = MAKEFILE_TEST
  .replace('.PHONY: test clean', '.PHONY: test asan clean')
  .replace('\nclean:', `
# A separate binary built from the sources with both sanitizers, then run.
asan:
\t$(CC) $(CFLAGS) -fsanitize=address,undefined main.c grades.c -o prog-asan
\t./prog-asan

clean:`)
  .replace('rm -f prog test_grades *.o', 'rm -f prog prog-asan test_grades *.o');

const TEST_GRADES_C = `#include <stdio.h>
#include "grades.h"

static int checks, failures;

/* Counts one check and reports where it failed. Its value says whether it passed. */
#define CHECK(cond) check_((cond), #cond, __FILE__, __LINE__)

static int check_(int ok, const char *text, const char *file, int line)
{
    checks++;
    if (!ok) {
        failures++;
        printf("%s:%d: CHECK failed: %s\\n", file, line, text);
    }
    return ok;
}

/* The fixture: inputs with answers worked out by hand, both sides of every boundary. */
static const struct { int score; char expected; } letter_rows[] = {
    { 100, 'A' }, { 90, 'A' }, { 89, 'B' }, { 80, 'B' }, { 79, 'C' },
    { 70, 'C' }, { 69, 'D' }, { PASS_MARK, 'D' }, { PASS_MARK - 1, 'F' }, { 0, 'F' },
};

int main(void)
{
    for (size_t i = 0; i < sizeof letter_rows / sizeof letter_rows[0]; i++) {
        char got = grade_letter(letter_rows[i].score);
        if (!CHECK(got == letter_rows[i].expected))
            printf("    grade_letter(%d): expected '%c', got '%c'\\n",
                   letter_rows[i].score, letter_rows[i].expected, got);
    }

    const int one[] = { 42 };
    const int best_last[] = { 10, 20, 30 };
    CHECK(best_score(one, 1) == 42);
    CHECK(best_score(best_last, 3) == 30);

    printf("%d checks, %d failed\\n", checks, failures);
    return failures != 0;
}
`;

const CC = 'gcc -std=c17 -Wall -Wextra';

/* Practice: the checking helpers shared by the starter and the solution of the fixture exercise. */
const FIXTURE_TOP = `#include <stdio.h>

static int checks, failures;

#define CHECK(cond) check_((cond), #cond, __LINE__)

/* Failure messages go to stderr; the summary goes to stdout. */
static int check_(int ok, const char *text, int line)
{
    checks++;
    if (!ok) {
        failures++;
        fprintf(stderr, "line %d: CHECK failed: %s\\n", line, text);
    }
    return ok;
}

/* The function under test: 90-100 'A', 80-89 'B', 70-79 'C', 60-69 'D', 0-59 'F'. */
static char grade_letter(int score)
{
    if (score >= 90)
        return 'A';
    if (score >= 80)
        return 'B';
    if (score >= 70)
        return 'C';
    if (score >= 60)
        return 'D';
    return 'F';
}
`;

const FIXTURE_BOTTOM = `
int main(void)
{
    int failed = run_tests(grade_letter);
    printf("%d checks, %d failed\\n", checks, failed);
    return failed != 0;
}
`;

const COUNT_RANGE = (cmp: string) => `#include <stdio.h>

static int checks, failures;

#define CHECK(cond) check_((cond), #cond, __LINE__)

static int check_(int ok, const char *text, int line)
{
    checks++;
    if (!ok) {
        failures++;
        printf("line %d: CHECK failed: %s\\n", line, text);
    }
    return ok;
}

/* How many of the n values lie in the closed range lo..hi (both ends included). */
int count_in_range(const int *a, int n, int lo, int hi)
{
    int count = 0;
    for (int i = 0; i < n; i++)
        if (${cmp})
            count++;
    return count;
}

int main(void)
{
    static const int data[] = { 3, 7, 10, 10, 15, 20 };
    static const struct { int lo, hi, expected; } rows[] = {
        { 0, 100, 6 },     /* everything */
        { 10, 10, 2 },     /* a range of one value */
        { 7, 15, 4 },      /* both ends are values in the data */
        { 20, 20, 1 },     /* only the last element */
        { 21, 30, 0 },     /* nothing */
        { 15, 7, 0 },      /* lo > hi: an empty range */
    };

    for (size_t i = 0; i < sizeof rows / sizeof rows[0]; i++)
        CHECK(count_in_range(data, 6, rows[i].lo, rows[i].hi) == rows[i].expected);
    CHECK(count_in_range(data, 0, 0, 100) == 0);    /* no values at all */

    printf("%d checks, %d failed\\n", checks, failures);
    return failures != 0;
}
`;

export const modularC: Lesson = {
  id: 'modular-c',
  group: 'C in depth',
  title: 'Modular C: building and testing a real program',
  icon: 'Package',
  color: '#2b8a3e',
  tagline: 'A program in several files, built with separate compilation and make: reading link errors, declaring header dependencies, testing a module with fixtures and assertions, and catching a bug with sanitizers.',
  minutes: 75,
  keyPoints: [
    'A **module** is a header (`grades.h`: declarations, the interface) plus a source file (`grades.c`: the definitions). Other files include the header and never see the rest.',
    '`gcc -c file.c` compiles one file into an **object file**. `nm` lists its symbols: `T` for a function it defines, `U` for one it uses but does not define. The **link** step matches every `U` with exactly one `T`.',
    '`undefined reference` means no object file on the link line defines the name. `multiple definition` means two do: usually a non-`static` function defined in a header, or a global defined (not declared `extern`) in two files. Include guards do not help across files.',
    'Since GCC 10 the default is `-fno-common`, so `int count;` written in two `.c` files is a link error. Declare it `extern` in the header and define it in one `.c` file.',
    'A `Makefile` rule is `target: prerequisites`, followed by recipe lines that **must start with a tab**. `make` rebuilds a target only when a prerequisite is newer. List every header a file includes, or a header change leaves stale object files.',
    '`assert(cond)` checks a programmer\'s assumption at run time and aborts if it is false; `-DNDEBUG` removes it, so never put needed work inside it. `_Static_assert` checks a constant expression at compile time.',
    'A test program is just another `main` linked against the same object file: a `CHECK(cond)` macro counts failures, a **fixture** table lists inputs with expected results on both sides of every boundary, and `make test` fails when the test program exits non-zero.',
    'A `make asan` target that builds with `-fsanitize=address,undefined` turns a silent out-of-bounds read in one module into a report naming the file and line.',
  ],
  blocks: [
    { t: 'p', text: 'Your program has grown to 2,000 lines in one `main.c`. It works, but each change recompiles all of it, every global variable and helper function is visible to every other function, two people editing it collide in the same file, and the only way to test the grading code is to run the whole program and look at the output. What breaks, exactly, and what does splitting it into files buy you?' },
    { t: 'table', head: ['In one big file', 'Split into modules'], rows: [
      ['Every edit recompiles everything.', 'Only the changed file is recompiled, then everything is linked again. `make` decides which.'],
      ['Every helper can call every other helper; names collide.', 'Each `.c` file keeps its helpers `static` (private) and exports only what its header declares.'],
      ['Testing a function means running the whole program.', 'A separate test program links the same object file and checks the function directly.'],
      ['A memory bug anywhere is found by luck.', 'A sanitizer build of the same files reports the module and line.'],
    ] },
    { t: 'p', text: 'The language rules are covered elsewhere: why headers hold declarations ([[lesson:headers]], [[linking]]), how a program is split into files ([[multiple-files]]), what `extern` and `static` do across files ([[linkage-kinds]], [[linkage]]), and how to use gdb and the sanitizers ([[lesson:debugging]]). This lesson is the practical side: building, breaking and repairing a real multi-file program. Every terminal session on these pages was recorded by running the commands shown on the files shown.' },
    { t: 'p', text: 'The running example is the grading logic of the student records project ([[project-student-records]]) moved into its own module: `grades.h` declares `grade_letter` and `best_score`, `grades.c` defines them, and `main.c` uses them.' },
    { t: 'code', code: GRADES_H, caption: 'grades.h: the interface' },
    { t: 'code', code: GRADES_C, caption: 'grades.c: the implementation' },

    /* ───────────────────────── separate compilation ───────────────────────── */
    { t: 'h', slug: 'separate-compilation-and-object-files', text: 'Separate compilation and object files', id: 'modular-c-separate-compilation' },
    { t: 'p', text: 'Building a multi-file program has two steps. First each `.c` file is **compiled on its own** with `-c` into an object file (`.o`): machine code with holes where it calls functions defined elsewhere. Then the **linker** puts the object files together and fills every hole. `nm` lists the symbols in an object file, so you can see both sides of each hole.' },
    { t: 'table', head: ['nm letter', 'Meaning'], rows: [
      ['`T`', 'a function defined in this file, with external linkage (other files may call it)'],
      ['`t`', 'a function defined in this file with internal linkage (`static`): invisible to the linker\'s matching'],
      ['`U`', 'undefined: used here, must be defined in some other object file or library'],
      ['`B` / `D`', 'a global variable defined here: zero-initialised (`B`, the bss section) or with an initial value (`D`, data)'],
    ] },
    { t: 'files', id: 'modular-c-files-separate', title: 'Compiling each file, reading the symbols, linking',
      files: [{ name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: [`${CC} -c grades.c`, `${CC} -c main.c`, 'ls *.o', 'nm grades.o', 'nm main.o', 'gcc main.o grades.o -o prog', './prog'],
      explain: 'Each `gcc -c` produces one object file and prints nothing when there is nothing to warn about. `nm grades.o` shows `T best_score` and `T grade_letter`: the two functions this file provides. `nm main.o` shows `T main` and a `U` for each function it calls but does not contain: `best_score`, `grade_letter` and `printf` (from the C library, which `gcc` links automatically). With this Ubuntu build of gcc there is also `U __stack_chk_fail`, a helper of the stack protector that Ubuntu enables by default. The last `gcc` command compiles nothing: given only `.o` files, it links them, matching each `U` with a `T`.' },
    { t: 'p', text: 'The header is not compiled on its own: it is pasted into each `.c` file that includes it. `main.c` compiled without `grades.c` being anywhere near, because the prototypes told the compiler the types. Only the link step needs both object files. In a 2,000-line program split into twenty files, a change to one file costs one `gcc -c` plus a link instead of compiling all twenty.' },

    /* ───────────────────────── link errors ───────────────────────── */
    { t: 'h', slug: 'link-errors', text: 'Link errors: undefined reference and multiple definition', id: 'modular-c-link-errors' },
    { t: 'p', text: 'Link errors come from the linker (`ld`), not the compiler, so they give no line number: they name a **symbol** and the object file that needs it. They come in two kinds. Reading them with `nm` in mind makes them easy: the linker needs exactly one `T` (or `D`/`B`) for every `U`.' },
    { t: 'sub', text: 'undefined reference: nobody defines it', id: 'modular-c-undefined-reference' },
    { t: 'files', id: 'modular-c-files-undefined', title: 'Linking without grades.o, then with it',
      files: [{ name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: [`${CC} -c main.c`, 'gcc main.o -o prog', `${CC} -c grades.c`, 'gcc main.o grades.o -o prog', './prog'],
      explain: '`main.o` compiles fine: the prototypes in `grades.h` are enough for the compiler. Linking it alone fails with `undefined reference to \'grade_letter\'` and `undefined reference to \'best_score\'`, one per call, each tagged with `main.o` and a section offset instead of a line number, and `ld returned 1 exit status`. These are exactly the two `U` symbols of `main.o` that no object file on the command line defines. Adding `grades.o` to the link line fixes it without recompiling `main.c`.' },
    { t: 'p', text: 'The same message appears when the object file is present but the definition is spelled differently (`grade_leter`), is `static` in its file, or lives in a library missing from the link line (`-lm` for `sqrt` on some systems).' },

    { t: 'sub', text: 'multiple definition: a function defined in a header', id: 'modular-c-multiple-definition' },
    { t: 'p', text: 'Someone adds a small helper to the header so that every file can use it, and writes its whole body there:' },
    { t: 'files', id: 'modular-c-files-multiple-fn', title: 'A non-static function defined in a header included by two files',
      files: [
        { name: 'main.c', code: MAIN_C },
        { name: 'grades.h', code: GRADES_H.replace('char grade_letter(int score);', `char grade_letter(int score);

/* Limits a score to 0..100. */
int clamp_score(int score)
{
    return score < 0 ? 0 : score > 100 ? 100 : score;
}`) },
        { name: 'grades.c', code: GRADES_C.replace('{\n    if (score >= 90)', '{\n    score = clamp_score(score);\n    if (score >= 90)') },
      ],
      commands: [`${CC} -c main.c grades.c`, 'nm main.o grades.o', 'gcc main.o grades.o -o prog'],
      explain: 'Both files compile without a warning. `nm` shows the cause: `main.o` and `grades.o` each have `T clamp_score`, because each pasted the body from the header. `main.o` has it even though `main.c` never calls it. The linker reports `multiple definition of \'clamp_score\'` in `grades.o`, `first defined here` in `main.o`, and fails.' },
    { t: 'p', text: 'The include guard does not help: it stops the header being pasted **twice into one file**, but `main.c` and `grades.c` are compiled separately and each gets one copy. Two fixes, both common:' },
    { t: 'list', items: [
      'Keep only the declaration `int clamp_score(int score);` in the header and move the body into `grades.c`: one definition in the whole program.',
      'Make it `static inline int clamp_score(int score) { ... }` in the header: each file gets its own private copy with internal linkage, so the linker never sees two definitions of one name. Suitable for very small functions.',
    ] },
    { t: 'files', id: 'modular-c-files-multiple-fn-fixed', title: 'The fix: static inline in the header',
      files: [
        { name: 'main.c', code: MAIN_C },
        { name: 'grades.h', code: GRADES_H.replace('char grade_letter(int score);', `char grade_letter(int score);

/* Limits a score to 0..100. Each file that includes this gets its own copy. */
static inline int clamp_score(int score)
{
    return score < 0 ? 0 : score > 100 ? 100 : score;
}`) },
        { name: 'grades.c', code: GRADES_C.replace('{\n    if (score >= 90)', '{\n    score = clamp_score(score);\n    if (score >= 90)') },
      ],
      commands: [`${CC} -c main.c grades.c`, 'nm main.o grades.o', 'gcc main.o grades.o -o prog', './prog'],
      explain: 'Now `grades.o` has a lowercase `t clamp_score`: a local symbol the linker does not match across files. `main.o` has no `clamp_score` at all, because a `static inline` function that a file does not use is not emitted (and, unlike a plain unused `static` function, does not trigger an unused-function warning). The link succeeds and the program prints the same results as before.' },

    { t: 'sub', text: 'multiple definition: a global in two files, and -fno-common', id: 'modular-c-fno-common' },
    { t: 'p', text: 'The second classic: both files want a shared `verbose` flag, and each writes `int verbose;` at file scope. Each line is a **tentative definition** ([[tentative-definitions]]), so the program has two definitions of one object with external linkage, which C17 does not allow (C17 6.9p5). For decades Unix compilers quietly merged such "common" symbols anyway. Since **GCC 10** the default is `-fno-common`, and the link fails; old code that relied on the merging stops building with a new compiler. `-fcommon` restores the old behaviour, but the real fix is in the code.' },
    { t: 'files', id: 'modular-c-files-multiple-var', title: 'int verbose; in two files: an error by default, merged with -fcommon',
      files: [
        { name: 'main.c', code: MAIN_C.replace('#include "grades.h"\n', '#include "grades.h"\n\nint verbose;    /* meant to be the shared flag */\n').replace('    const int scores', '    verbose = 1;\n    const int scores') },
        { name: 'grades.h', code: GRADES_H },
        { name: 'grades.c', code: GRADES_C.replace('#include "grades.h"\n', '#include <stdio.h>\n#include "grades.h"\n\nint verbose;    /* also meant to be the shared flag */\n').replace('    int best = scores[0];', '    if (verbose)\n        printf("best_score: checking %d scores\\n", n);\n    int best = scores[0];') },
      ],
      commands: [`${CC} -c main.c grades.c`, 'gcc main.o grades.o -o prog', `${CC} -fcommon -c main.c grades.c`, 'gcc main.o grades.o -o prog', './prog'],
      explain: 'With the default options the link fails with `multiple definition of \'verbose\'`: both objects define it in the `.bss` section (zero-initialised data). Recompiled with `-fcommon`, the two tentative definitions are merged into one object: the link succeeds, and setting `verbose = 1` in `main.c` makes `best_score` in `grades.c` print `best_score: checking 4 scores`. The code is still wrong; it only builds because of a compiler option.' },
    { t: 'p', text: 'The fix: the header **declares** the variable with `extern`, and exactly one `.c` file **defines** it. Every file now refers to the same object, with or without `-fcommon`.' },
    { t: 'files', id: 'modular-c-files-multiple-var-fixed', title: 'The fix: extern in the header, one definition in grades.c',
      files: [
        { name: 'main.c', code: MAIN_C.replace('    const int scores', '    verbose = 1;\n    const int scores') },
        { name: 'grades.h', code: GRADES_H.replace('#define PASS_MARK 60    /* scores below this get an F */\n', '#define PASS_MARK 60    /* scores below this get an F */\n\nextern int verbose;     /* declared here, defined in grades.c */\n') },
        { name: 'grades.c', code: GRADES_C.replace('#include "grades.h"\n', '#include <stdio.h>\n#include "grades.h"\n\nint verbose = 0;    /* the one definition */\n').replace('    int best = scores[0];', '    if (verbose)\n        printf("best_score: checking %d scores\\n", n);\n    int best = scores[0];') },
      ],
      commands: [`${CC} -c main.c grades.c`, 'nm main.o grades.o | grep verbose', 'gcc main.o grades.o -o prog', './prog'],
      explain: '`nm` now shows `U verbose` in `main.o` (used, defined elsewhere) and `B verbose` in `grades.o` (the single definition). It links with the default options, and the flag set in `main.c` is seen in `grades.c`: the output includes `best_score: checking 4 scores`.' },
    { t: 'table', head: ['Linker message', 'Usual cause', 'Fix'], rows: [
      ['`undefined reference to \'f\'`', 'the file defining `f` is not linked; a typo; `f` is `static` in its file; a missing `-l` library', 'add the object file or library; make the names match; remove `static` if other files need it'],
      ['`multiple definition of \'f\'` (a function)', 'a non-`static` function body in a header included by several `.c` files', 'declaration in the header, body in one `.c` file; or `static inline` in the header'],
      ['`multiple definition of \'x\'` (a variable)', '`int x;` or `int x = 0;` at file scope in two `.c` files (or in a header)', '`extern int x;` in the header, `int x;` in exactly one `.c` file'],
    ] },

    /* ───────────────────────── make ───────────────────────── */
    { t: 'h', slug: 'make-and-makefiles', text: 'make and Makefiles', id: 'modular-c-makefiles' },
    { t: 'p', text: 'Typing `gcc -c` for each changed file is exactly the bookkeeping a tool should do. The preprocessor lesson introduced `make` ([[make]]); here is a Makefile for the grades program, and what `make` does with it.' },
    { t: 'code', code: MAKEFILE, caption: 'Makefile' },
    { t: 'table', head: ['Part', 'Meaning'], rows: [
      ['`CC = gcc`, `CFLAGS = ...`', 'Variables, used as `$(CC)` and `$(CFLAGS)`. Change the flags in one place for every command.'],
      ['`prog: main.o grades.o`', 'A **rule**: the **target** `prog` depends on the **prerequisites** `main.o` and `grades.o`.'],
      ['the indented line below a rule', 'The **recipe**: the shell command that builds the target. It must start with a **tab** character, not spaces.'],
      ['`main.o: main.c grades.h`', 'An object rule. The header is listed because `main.c` includes it: if it changes, `main.o` is out of date.'],
      ['`.PHONY: clean`', '`clean` is a name for a command, not a file to build, so `make clean` always runs it.'],
    ] },
    { t: 'p', text: '`make` with no argument builds the first target (`prog`). For each target it first brings the prerequisites up to date, then compares modification times: the recipe runs only if the target does not exist or a prerequisite is newer than it. `touch file` sets a file\'s time to now, as an edit would.' },
    { t: 'files', id: 'modular-c-files-make', title: 'make twice, then after touching one file, then clean',
      files: [{ name: 'Makefile', code: MAKEFILE }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: ['make', 'make', 'touch grades.c', 'make', './prog', 'touch clean', 'make clean', 'ls'],
      explain: 'The first `make` runs three commands: compile `main.c`, compile `grades.c`, link. The second prints `make: \'prog\' is up to date.` and runs nothing. After `touch grades.c`, only `grades.c` is recompiled, then `prog` is relinked; `main.o` is left alone. The last three commands show why `.PHONY` matters: a file named `clean` now exists, yet `make clean` still runs its recipe because the target is declared phony. Without the `.PHONY` line, make would treat the file as the target and report it up to date. `ls` shows the objects and `prog` removed.' },

    { t: 'sub', text: 'Tabs are required: "missing separator"', id: 'modular-c-make-tabs' },
    { t: 'p', text: 'Recipe lines must start with a tab character. An editor that turns tabs into spaces produces a Makefile that looks identical and does not work:' },
    { t: 'files', id: 'modular-c-files-make-spaces', title: 'The same Makefile indented with four spaces',
      files: [{ name: 'Makefile', code: MAKEFILE_SPACES }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: ['make'],
      explain: 'The files are identical to the previous session except that each recipe line starts with four spaces. `make` stops at line 5, the first recipe line, with `missing separator`, and builds nothing (exit status 2).' },

    { t: 'sub', text: 'A dependency bug: the header is missing', id: 'modular-c-make-dependencies' },
    { t: 'p', text: 'Many first Makefiles list only the `.c` file in each object rule. Everything seems fine until someone edits a header. Here the pass mark in `grades.h` is lowered from 60 to 50 (with `sed`, standing in for an editor), so a score of 58 should become a D:' },
    { t: 'code', code: 'main.o: main.c\n\t$(CC) $(CFLAGS) -c main.c\n\ngrades.o: grades.c\n\t$(CC) $(CFLAGS) -c grades.c', caption: 'Before: the object rules do not mention grades.h' },
    { t: 'files', id: 'modular-c-files-make-missing-dep', title: 'Before: editing the header rebuilds nothing',
      files: [{ name: 'Makefile', code: MAKEFILE_NO_DEPS }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: ['make', "sed -i 's/PASS_MARK 60/PASS_MARK 50/' grades.h", 'make', './prog'],
      explain: 'After the edit, `make` says `\'prog\' is up to date.`: no rule lists `grades.h`, so no target is older than any of its prerequisites. The program still prints `58 -> F`, because `grades.o` was compiled with the old `PASS_MARK` of 60. Source and program now disagree, and nothing reports it.' },
    { t: 'files', id: 'modular-c-files-make-deps-fixed', title: 'After: grades.h listed as a prerequisite of both object files',
      files: [{ name: 'Makefile', code: MAKEFILE }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H }, { name: 'grades.c', code: GRADES_C }],
      commands: ['make', "sed -i 's/PASS_MARK 60/PASS_MARK 50/' grades.h", 'make', './prog'],
      explain: 'The same steps with the correct Makefile: after the edit, `make` recompiles both `main.c` and `grades.c` (both include the header) and relinks. Now `58 -> D`, as the new pass mark says.' },
    { t: 'p', text: 'A stale build is worse than a failed one: nothing reports an error, and when only some object files are rebuilt, different files can be compiled against different versions of the same header (a structure with a new member, for example) and disagree about its layout at run time. If a build ever behaves impossibly, `make clean && make` is the first thing to try. In larger projects the lists are generated rather than typed: `gcc -MMD` writes a `.d` file per object listing every header it included, and the Makefile includes those files.' },

    /* ───────────────────────── assertions and tests ───────────────────────── */
    { t: 'h', slug: 'assertions-and-test-fixtures', text: 'Assertions and test fixtures', id: 'modular-c-tests' },
    { t: 'sub', text: 'assert is for bugs, not for bad input', id: 'modular-c-assert' },
    { t: 'p', text: '`assert(cond)` from `<assert.h>` ([[fn:assert]]) states something the programmer believes is always true at that point. If it is false the program prints the expression, file, line and function, and calls `abort`. That is the right reaction to a **bug** in the caller. It is the wrong reaction to bad input from a user or a file, which a correct program must expect: that needs ordinary error handling, an `if` that reports the problem and returns an error ([[errno-perror]]).' },
    { t: 'table', head: ['Situation', 'Use'], rows: [
      ['`best_score(scores, 0)`: the documented rule "n must be at least 1" is broken by the calling code', '`assert(n >= 1);`: a bug to fix in the caller'],
      ['the user typed `abc` where a score was expected', 'check the `scanf` result and print a message'],
      ['`fopen` returned `NULL`', 'check it and report with `perror`'],
      ['`PASS_MARK` must stay below 70 for the bands to make sense', '`_Static_assert`: checked at compile time'],
    ] },
    { t: 'p', text: 'Defining the macro `NDEBUG` before `<assert.h>` is included (usually with `-DNDEBUG` on the command line, common in release builds) turns every `assert` into nothing: the condition is **not even evaluated** (C17 7.2p1). So the condition must never do necessary work: `assert(fclose(f) == 0)` closes the file only in debug builds.' },
    { t: 'files', id: 'modular-c-files-assert', title: 'The same program built without and with -DNDEBUG',
      files: [{ name: 'demo.c', code: `#include <assert.h>
#include <stdio.h>

/* The highest of the first n scores; n must be at least 1. */
static int best_score(const int *scores, int n)
{
    assert(n >= 1);
    int best = scores[0];
    for (int i = 1; i < n; i++)
        if (scores[i] > best)
            best = scores[i];
    return best;
}

int main(void)
{
    const int scores[] = { 72, 95 };
    printf("best of 2: %d\\n", best_score(scores, 2));
    printf("best of 0: %d\\n", best_score(scores, 0));     /* a bug in the caller */
    return 0;
}
` }],
      commands: [`${CC} -g demo.c -o demo`, './demo', `${CC} -DNDEBUG demo.c -o demo`, './demo'],
      explain: 'Built normally, the second call stops the program: glibc prints the program name, `demo.c:7`, the function `best_score` and the failed expression `n >= 1`, then `abort` ends the process with `SIGABRT`, which the shell reports as `Aborted` and exit status 134 (128 + 6). Note that `best of 2: 95` from the first call does not appear: stdout was going to a pipe, so it was fully buffered and lost when `abort` ended the process. Built with `-DNDEBUG`, the check is gone and the same bug produces a silent wrong answer, `best of 0: 72`: the loop runs zero times and the function returns `scores[0]`.' },
    { t: 'p', text: '`_Static_assert(constant-expression, "message")` (C11 and C17, [[kw:static-assert]]) is checked by the compiler, costs nothing at run time and is not affected by `NDEBUG`. In a header it guards assumptions every including file relies on. Added to `grades.h` after the `#define`:' },
    { t: 'code', code: '#define PASS_MARK 60    /* scores below this get an F */\n_Static_assert(PASS_MARK > 0 && PASS_MARK < 70, "PASS_MARK must lie below the C band");' },
    { t: 'files', id: 'modular-c-files-static-assert', title: 'Someone sets PASS_MARK to 75',
      files: [{ name: 'grades.h', code: GRADES_H_SA }, { name: 'grades.c', code: GRADES_C }],
      commands: [`${CC} -c grades.c`, "sed -i 's/PASS_MARK 60/PASS_MARK 75/' grades.h", `${CC} -c grades.c`],
      explain: 'The first compile succeeds. After `PASS_MARK` is changed to 75, compiling `grades.c` fails with `static assertion failed: "PASS_MARK must lie below the C band"`, pointing at line 5 of `grades.h`, which `grades.c` included. Every file that includes the header would fail the same way, before any program is built.' },
    { t: 'note', tone: 'info', title: 'C23', text: 'C23 makes `static_assert` a keyword and allows the message to be left out. In C17, `static_assert` is a macro from `<assert.h>` that expands to `_Static_assert`, and the message is required.' },

    { t: 'sub', text: 'A test program with CHECK and a fixture', id: 'modular-c-test-runner' },
    { t: 'p', text: 'Running `./prog` and reading the output tests only the four scores in `main.c`. A **test program** checks the module directly: it is a second `main`, in `test_grades.c`, linked against the **same** `grades.o`. It needs no framework, only three pieces:' },
    { t: 'list', items: [
      'a `CHECK(cond)` macro that counts each check and, when the condition is false, prints the condition text (`#cond` turns the argument into a string) with `__FILE__` and `__LINE__`, and **keeps going** so one run reports every failure;',
      'a **fixture**: a table of `{ input, expected }` rows worked out by hand, with rows on **both sides of every boundary** (90 and 89, 80 and 79, ...), since that is where off-by-one mistakes live;',
      'an exit status of 0 only when nothing failed, so that `make`, scripts and CI systems can tell.',
    ] },
    { t: 'code', code: TEST_GRADES_C, caption: 'test_grades.c' },
    { t: 'p', text: '`CHECK` calls a function instead of expanding to an `if` so that its value can be used (`if (!CHECK(...))` prints the details of a failing row), and so that the condition is evaluated exactly once. Two new rules in the Makefile build and run it; `test` is phony because it names an action, not a file:' },
    { t: 'code', code: 'test_grades: test_grades.o grades.o\n\t$(CC) $(CFLAGS) test_grades.o grades.o -o test_grades\n\ntest_grades.o: test_grades.c grades.h\n\t$(CC) $(CFLAGS) -c test_grades.c\n\n.PHONY: test clean\ntest: test_grades\n\t./test_grades', caption: 'Added to the Makefile' },
    { t: 'p', text: 'Now someone "tidies" `grade_letter` and writes `score > 90` instead of `score >= 90`. The program still looks right, because none of its four scores is exactly 90:' },
    { t: 'files', id: 'modular-c-files-test-fail', title: 'A boundary bug: the program looks fine, make test fails',
      files: [{ name: 'Makefile', code: MAKEFILE_TEST }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H_SA }, { name: 'grades.c', code: GRADES_C_BOUNDARY_BUG }, { name: 'test_grades.c', code: TEST_GRADES_C }],
      commands: ['make', './prog', 'make test'],
      explain: '`make` builds the program and `./prog` prints four plausible lines: none of 72, 95, 58 or 81 is on the broken boundary. `make test` compiles `test_grades.c`, reuses the `grades.o` that `make` just built, links and runs the tests. One row fails: `test_grades.c:29: CHECK failed: ...` followed by `grade_letter(90): expected \'A\', got \'B\'`, then `12 checks, 1 failed`. `test_grades` exits with 1, so make reports `Error 1` for the `test` target and itself exits with status 2.' },
    { t: 'p', text: 'The failing row names the input (90), the expected letter and the actual one, which points straight at the first comparison in `grade_letter`. The fix is one character, `score >= 90`, and the test is the proof:' },
    { t: 'files', id: 'modular-c-files-test-pass', title: 'After the fix: make test passes',
      files: [{ name: 'Makefile', code: MAKEFILE_TEST }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H_SA }, { name: 'grades.c', code: GRADES_C }, { name: 'test_grades.c', code: TEST_GRADES_C }],
      commands: ['make test && echo "all tests passed"'],
      explain: 'With `score >= 90` restored, `make test` builds and runs the test program, which prints `12 checks, 0 failed` and exits with 0, so the `echo` after `&&` runs. A failing run would have skipped it, which is how scripts and CI pipelines use a test target.' },
    { t: 'note', tone: 'tip', title: 'Keep the failing row', text: 'When a bug is found, add the input that exposed it to the fixture before fixing it. The test fails, the fix makes it pass, and the same mistake can never come back unnoticed.' },

    /* ───────────────────────── sanitizers ───────────────────────── */
    { t: 'h', slug: 'debugging-a-multi-file-build', text: 'Debugging a multi-file build', id: 'modular-c-debugging' },
    { t: 'p', text: 'Some bugs do not change the output of the tests at all. A loop that reads one element past the end of an array reads whatever happens to lie there; the result may even be right. AddressSanitizer and UBSan ([[sanitizers]]) make such accesses fail loudly. In a multi-file project the convenient place for them is a Makefile target that builds a separate binary, so the normal objects are not mixed with instrumented ones:' },
    { t: 'code', code: '# A separate binary built from the sources with both sanitizers, then run.\nasan:\n\t$(CC) $(CFLAGS) -fsanitize=address,undefined main.c grades.c -o prog-asan\n\t./prog-asan', caption: 'Added to the Makefile (and to .PHONY)' },
    { t: 'p', text: 'Every object must be compiled with the sanitizer for full coverage, which is why the rule compiles from the `.c` files instead of reusing `main.o` and `grades.o`. Here `best_score` has been changed to loop with `i <= n`:' },
    { t: 'code', code: BEST_SCORE.replace('i < n', 'i <= n'), caption: 'grades.c: the off-by-one' },
    { t: 'files', id: 'modular-c-files-asan', title: 'make asan finds the off-by-one in grades.c',
      files: [{ name: 'Makefile', code: MAKEFILE_ASAN }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H_SA }, { name: 'grades.c', code: GRADES_C_OFF_BY_ONE }, { name: 'test_grades.c', code: TEST_GRADES_C }],
      commands: ['ASAN_OPTIONS=print_legend=0 make asan'],
      explain: '`ASAN_OPTIONS=print_legend=0` only shortens the report by leaving out the legend of shadow-byte codes. The report names a `stack-buffer-overflow`, a `READ of size 4` (one `int`), frame `#0` in `best_score` at `grades.c:20`, the line `if (scores[i] > best)`, and frame `#1` in `main` at `main.c:11`. It then says the address is just past the 16-byte object `\'scores\'` declared at `main.c` line 6 (`[32, 48)`, accessed at offset 48): one element past the four `int`s. The program is stopped at the bad read, so make reports `Error 1` for the `asan` target. Without the sanitizer the same read is undefined behaviour that usually goes unnoticed.' },
    { t: 'p', text: 'Read the report from the top: the kind of error, the call stack with the deepest call first (here the line in `grades.c`, then the caller in `main.c`), and which object the address belongs to. The stack shows the module boundary the bad value crossed: `main` passed a correct `n`, and `best_score` used it wrongly. The fix is in `grades.c` alone, `i < n`, and only `grades.o` needs rebuilding:' },
    { t: 'files', id: 'modular-c-files-asan-fixed', title: 'After the fix: tests and sanitizer build both clean',
      files: [{ name: 'Makefile', code: MAKEFILE_ASAN }, { name: 'main.c', code: MAIN_C }, { name: 'grades.h', code: GRADES_H_SA }, { name: 'grades.c', code: GRADES_C }, { name: 'test_grades.c', code: TEST_GRADES_C }],
      commands: ['make test', 'make asan'],
      explain: 'With `i < n` back, the tests still pass (`12 checks, 0 failed`) and the sanitizer build runs to the end with the normal output and no report.' },
    { t: 'p', text: 'When a sanitizer report or a crash needs a closer look, gdb works on a multi-file program exactly as on one file: build with `-g` (already in `CFLAGS`), then `break grades.c:20` or `break best_score` selects the file or function. See [[gdb-basics]] and [[backtrace]]; the compiler diagnostics that catch many of these bugs before they run are in [[compiler-messages]].' },
    { t: 'list', items: [
      '**Build fails at link time**: read the symbol name, run `nm` on the object files, find the missing or doubled definition.',
      '**Behaviour does not match the code**: `make clean && make`, then check that every object rule lists the headers its file includes.',
      '**A wrong result**: write a failing fixture row first, then find the boundary.',
      '**A crash or a value that changes between runs**: `make asan`, then gdb on the `-g` build.',
    ] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'modular-c-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'The exercises run as one file each, so the "files" are marked with comments; the rules are the same as for a real multi-file build.' },
    { t: 'exercise', id: 'modular-c-ex-fixture', kind: 'write', level: 'medium', title: 'A fixture that catches every boundary bug',
      task: 'Complete the fixture table in `run_tests` so that it checks `grade` on both sides of every boundary. The checker calls your `run_tests` with the correct `grade_letter` (it must report 0 failures) and with six broken versions, each wrong at exactly one boundary: an A only from 91, a B only from 81, a B already at 79, a D only from 61, a D already at 59, and an F for 100. Each broken version must make at least one of your checks fail. Do not change `CHECK`, `check_` or `main`; `run_tests` must not print anything to stdout.',
      starter: `${FIXTURE_TOP}
/* Runs every check against grade, a function with the same job as grade_letter.
   Returns the number of failed checks: 0 means grade passed all of them. */
int run_tests(char (*grade)(int))
{
    static const struct { int score; char expected; } rows[] = {
        { 95, 'A' },
        /* TODO: add the rows that pin down every boundary */
    };
    checks = failures = 0;
    for (size_t i = 0; i < sizeof rows / sizeof rows[0]; i++)
        CHECK(grade(rows[i].score) == rows[i].expected);
    return failures;
}
${FIXTURE_BOTTOM}`,
      solution: `${FIXTURE_TOP}
/* Runs every check against grade, a function with the same job as grade_letter.
   Returns the number of failed checks: 0 means grade passed all of them. */
int run_tests(char (*grade)(int))
{
    static const struct { int score; char expected; } rows[] = {
        { 100, 'A' }, { 90, 'A' },
        { 89, 'B' }, { 80, 'B' },
        { 79, 'C' }, { 70, 'C' },
        { 69, 'D' }, { 60, 'D' },
        { 59, 'F' }, { 0, 'F' },
    };
    checks = failures = 0;
    for (size_t i = 0; i < sizeof rows / sizeof rows[0]; i++)
        CHECK(grade(rows[i].score) == rows[i].expected);
    return failures;
}
${FIXTURE_BOTTOM}`,
      harness: `#include <stdio.h>
int run_tests(char (*grade)(int));

static char good_(int s) { return s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F'; }
static char a_from_91_(int s) { return s > 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F'; }
static char b_from_81_(int s) { return s >= 90 ? 'A' : s > 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F'; }
static char b_at_79_(int s) { return s >= 90 ? 'A' : s >= 79 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F'; }
static char d_from_61_(int s) { return s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s > 60 ? 'D' : 'F'; }
static char d_at_59_(int s) { return s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 59 ? 'D' : 'F'; }
static char f_for_100_(int s) { return s >= 100 ? 'F' : good_(s); }

int main(void)
{
    char (*const fns[])(int) = { good_, a_from_91_, b_from_81_, b_at_79_, d_from_61_, d_at_59_, f_for_100_ };
    const char *const names[] = { "correct version", "A only from 91", "B only from 81", "B already at 79",
                                  "D only from 61", "D already at 59", "F for 100" };
    int v;
    while (scanf("%d", &v) == 1 && v >= 0 && v < 7) {
        int failed = run_tests(fns[v]);
        if (v == 0)
            printf("%s: %s\\n", names[v], failed == 0 ? "passes" : "reported as failing");
        else
            printf("%s: %s\\n", names[v], failed > 0 ? "caught" : "missed");
    }
    return 0;
}
`,
      tests: [
        { stdin: '0\n', fn: true, label: 'the correct grade_letter passes' },
        { stdin: '1\n2\n', fn: true, label: 'A and B bands start one too late' },
        { stdin: '3\n4\n', fn: true, label: 'C band ends early; D band starts late' },
        { stdin: '5\n6\n', fn: true, label: 'D at 59; F for 100' },
      ],
      hints: ['Each band has two ends. A bug at a boundary changes the answer for exactly one score: the score on the boundary, or the one just next to it.', 'For every boundary b between two letters, test b (the higher letter) and b - 1 (the lower letter). Do not forget the top end, 100.'],
      explain: 'Ten rows, two per boundary plus the extremes, catch every one-off mistake in the comparisons. Rows in the middle of a band, such as 95, pass for every broken version, which is why the starter misses them all.' },

    { t: 'exercise', id: 'modular-c-ex-linkage', kind: 'fix', level: 'easy', title: 'A static that contradicts the header',
      task: 'This file simulates three files: the header `ids.h`, the module `ids.c` and `main.c`. It reads a starting number and prints the next three ids, so for `100` it prints `id 101`, `id 102`, `id 103` on separate lines (and `invalid input` with exit status 1 if no number is given). It does not compile: the module defines one of its functions with a different linkage from the one its header promises. Fix the definition, not the header, and keep `last_id` private to the module.',
      starter: `#include <stdio.h>

/* ===== ids.h: the interface main.c includes ===== */
void ids_reset(int start);
int ids_next(void);

/* ===== ids.c: the module ===== */
static int last_id;             /* private to ids.c */

void ids_reset(int start)
{
    last_id = start;
}

static int ids_next(void)
{
    return ++last_id;
}

/* ===== main.c ===== */
int main(void)
{
    int start;
    if (scanf("%d", &start) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    ids_reset(start);
    for (int i = 0; i < 3; i++)
        printf("id %d\\n", ids_next());
    return 0;
}
`,
      solution: `#include <stdio.h>

/* ===== ids.h: the interface main.c includes ===== */
void ids_reset(int start);
int ids_next(void);

/* ===== ids.c: the module ===== */
static int last_id;             /* private to ids.c */

void ids_reset(int start)
{
    last_id = start;
}

int ids_next(void)
{
    return ++last_id;
}

/* ===== main.c ===== */
int main(void)
{
    int start;
    if (scanf("%d", &start) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    ids_reset(start);
    for (int i = 0; i < 3; i++)
        printf("id %d\\n", ids_next());
    return 0;
}
`,
      tests: [{ stdin: '100\n' }, { stdin: '0\n', label: 'start at 0' }, { stdin: '-2\n', label: 'negative start' }, { stdin: 'x\n', label: 'not a number' }],
      hints: ['Read the compiler message: which declaration does it say comes first, and which follows it?', 'The header declares `ids_next` without `static`, so it has external linkage: `main.c` calls it from another file. The definition must not be `static`. `last_id` is not in the header, so it can stay `static`.'],
      explain: 'The first declaration, `int ids_next(void);`, gives `ids_next` external linkage; the later `static` definition gives it internal linkage. An identifier with both linkages in one file is undefined behaviour (C17 6.2.2p7), and gcc rejects it as an error. In a real split where `ids.c` does not include its own header, the mismatch shows up later: `ids.c` compiles (with only a warning that `ids_next` is defined but not used), `ids_next` is a local `t` symbol in `ids.o`, and linking fails with `undefined reference to \'ids_next\'`. Including a module\'s own header in its `.c` file turns that link error into this compile error, which points at the line.' },

    { t: 'exercise', id: 'modular-c-ex-boundary', kind: 'fix', level: 'medium', title: 'Make the failing fixture pass',
      task: '`count_in_range(a, n, lo, hi)` must return how many of the `n` values lie in the closed range `lo`..`hi`, **both ends included**. The test program in `main` runs a fixture against it and exits with status 1 because some rows fail. Fix the function (not the fixture) so that all 7 checks pass and the program prints `7 checks, 0 failed`. A test program also calls your function directly with other inputs.',
      starter: COUNT_RANGE('a[i] >= lo && a[i] < hi'),
      solution: COUNT_RANGE('a[i] >= lo && a[i] <= hi'),
      harness: `#include <stdio.h>
int count_in_range(const int *a, int n, int lo, int hi);
int main(void)
{
    int n, lo, hi, a[10];
    while (scanf("%d %d %d", &n, &lo, &hi) == 3 && n >= 0 && n <= 10) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        printf("count_in_range(n=%d, %d..%d) = %d\\n", n, lo, hi, count_in_range(a, n, lo, hi));
    }
    return 0;
}
`,
      tests: [
        { label: 'the fixture in main' },
        { stdin: '5 1 5 1 2 3 4 5\n3 -5 -1 -5 -1 0\n', fn: true, label: 'both ends present' },
        { stdin: '4 2 2 2 2 3 1\n1 0 0 1\n', fn: true, label: 'one-value range' },
        { stdin: '0 0 9\n3 9 1 5 5 5\n', fn: true, label: 'no values; lo > hi' },
      ],
      hints: ['Which rows fail? All of them have a value in the data that equals `hi`.', '"Both ends included" means `lo <= a[i] && a[i] <= hi`.'],
      explain: 'Every failing row has a value exactly equal to `hi`, which `a[i] < hi` leaves out. The rows that pass (everything, nothing, an empty range) never test the upper end, which is why a fixture needs rows on each boundary.' },

    { t: 'quiz', id: 'modular-c-quiz', title: 'Modular C: assessment', questions: [
      { q: '`gcc main.o -o prog` fails with `undefined reference to \'best_score\'`. `main.c` includes `grades.h`, which declares `best_score`. What is the most likely cause?',
        options: ['`grades.h` lacks an include guard', '`grades.o` (which defines `best_score`) is not on the link line', '`main.c` needs `extern` before the call', 'The prototype in `grades.h` has the wrong return type'], answer: 1,
        why: 'The declaration let `main.c` compile, leaving a `U best_score` in `main.o`. The linker needs an object file with a `T best_score`; it was not given one.',
        wrong: ['Include guards matter for compiling one file, not for linking.', 'Function declarations have external linkage already; `extern` changes nothing.', '', 'A wrong prototype causes a compile error or wrong behaviour, not a missing symbol.'] },
      { q: '`util.h` has an include guard and contains `int twice(int x) { return 2 * x; }`. Both `a.c` and `b.c` include it. What happens when `a.o` and `b.o` are linked?',
        options: ['It links: the include guard prevents a second copy', '`multiple definition of \'twice\'`', '`undefined reference to \'twice\'`', 'It links, and `b.c` uses the copy from `a.c`'], answer: 1,
        why: 'The guard works within one translation unit. `a.c` and `b.c` are compiled separately, each gets one copy of the body, and each object file defines `twice` with external linkage. Fix: declaration in the header and body in one `.c` file, or `static inline` in the header.' },
      { q: '`int count;` appears at file scope in both `a.c` and `b.c` (no `extern`, no initialiser). With gcc 13 and default options, linking `a.o b.o`:',
        options: ['links, with one shared `count`', 'links, with two separate `count` objects', 'fails with `multiple definition of \'count\'`', 'fails to compile `b.c`'], answer: 2,
        why: 'Since GCC 10 the default is `-fno-common`, so each tentative definition becomes a real definition and the linker rejects the pair. Older gcc versions, or `-fcommon`, merged them. The portable fix is `extern int count;` in a header and one definition.' },
      { q: 'With the rules `prog: main.o grades.o`, `main.o: main.c grades.h` and `grades.o: grades.c grades.h`, everything is built and you edit only `grades.c`. What does `make` run?',
        options: ['Nothing', 'Compile `grades.c`, then link `prog`', 'Compile `main.c` and `grades.c`, then link', 'Only link `prog`'], answer: 1,
        why: '`grades.o` is older than `grades.c`, so it is rebuilt; then `prog` is older than the new `grades.o`, so it is relinked. `main.o` depends on neither changed file.' },
      { q: 'The rule is `main.o: main.c` (the header is not listed). You change a `#define` in `grades.h`, which `main.c` includes, and run `make`. What happens?',
        options: ['`main.o` is rebuilt because `make` reads `#include` lines', '`make` reports that the target is up to date, and `prog` still uses the old value', '`make` fails with an error about a missing dependency', 'Every file is rebuilt'], answer: 1,
        why: '`make` knows only what the rules say. No rule mentions `grades.h`, so no target is older than a prerequisite. List the header (or generate the lists with `gcc -MMD`).' },
      { q: 'A release build uses `-DNDEBUG`. Which line then changes what the program does, not just whether it checks?',
        options: ['`assert(n >= 1);`', '`assert(p != NULL);`', '`assert(fclose(f) == 0);`', '`_Static_assert(sizeof(int) >= 4, "int too small");`'], answer: 2,
        why: 'With `NDEBUG` defined, `assert(expr)` expands to `((void)0)` and `expr` is never evaluated, so the file is never closed. Assertion conditions must not have needed side effects. `_Static_assert` is unaffected by `NDEBUG`.' },
      { q: 'When is `_Static_assert(PASS_MARK < 70, "PASS_MARK too high");` checked?',
        options: ['Every time the program starts', 'When the line is reached at run time', 'At compile time, in every file that includes the header containing it', 'Only when compiled without `NDEBUG`'], answer: 2,
        why: 'The condition must be an integer constant expression, and a false one makes compilation fail with the message. Nothing remains in the program.' },
      { q: '`make` stops with `Makefile:5: *** missing separator.  Stop.` Line 5 is `    $(CC) $(CFLAGS) main.o grades.o -o prog`. What is wrong?',
        options: ['`$(CC)` must be written `${CC}`', 'The recipe line starts with spaces instead of a tab', 'A semicolon is missing at the end of the line', 'The rule needs `.PHONY`'], answer: 1,
        why: 'Recipe lines must begin with a tab character. Configure the editor to keep tabs in Makefiles.' },
    ] },
  ],
};
