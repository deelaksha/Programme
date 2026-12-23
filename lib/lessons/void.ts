import type { Lesson } from '../lessons';
import { voidAssessment } from '../assessments/void';

export const lesson: Lesson = {
    id: 'void',
    group: 'Real numbers, bool & void',
    title: 'void: the empty type',
    icon: 'CircleOff',
    color: '#495057',
    tagline: '"Nothing here": no return value, no parameters, or an untyped pointer.',
    minutes: 7,
    keyPoints: ["`void` is a type with no values and no size; you cannot declare a `void` variable.", "A `void` function returns nothing: the caller gets no value back.", "`(void)` in a parameter list means \"takes no arguments\"; before C23, `()` means \"not specified\".", "`void *` can point to anything, but must be converted before use.", "`(void)expr;` says \"I am ignoring this value on purpose\"."],
    blocks: [
      { t: 'p', text: '`void` is a type with **no values**. You cannot make a `void` variable. It appears in three places:' },
      { t: 'table', head: ['Where', 'Example', 'Meaning'], rows: [
        ['Return type', '`void greet(void)`', 'The function returns nothing'],
        ['Parameter list', '`int main(void)`', 'The function takes no arguments'],
        ['Pointer', '`void *p`', 'A pointer to memory of unknown type'],
      ] },

      { t: 'h', slug: 'what-void-means', text: 'What void means', id: 'void-type' },
      { t: 'p', text: 'Every other type answers two questions: how many bytes does a value take ([[size-and-range]]), and what do those bits mean? `void` answers both with "nothing". The standard calls it an **incomplete type that can never be completed**: the compiler knows no size for it, so it cannot reserve memory for a `void` object, and there is no `void` value to store, print or compare.' },
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Early C (before the 1989 standard) had no `void`. A function that returned nothing was still declared as returning `int` by default, and the caller could read that "result", which was just whatever happened to be left in a register. Programmers also could not say "this function takes no arguments". `void` was added so the type system could say **"there is nothing here"**, and the compiler could reject code that tries to use a value that does not exist.' },
      { t: 'sub', text: 'The three uses' },
      { t: 'list', items: [
        '**No return value:** `void log_line(const char *s)`. Calling it is a statement; `int x = log_line("hi");` is a compile error.',
        '**No parameters:** `int main(void)`. Calling it with arguments is a compile error.',
        '**Generic pointer:** `void *` means "an address, type unknown". `malloc` and `qsort` use it. Pointers are not taught in this course yet; the [[void-pointers|void pointer page]] only gives a first look.',
      ] },
      { t: 'p', text: 'A fourth, smaller use is the cast `(void)expr`, which turns a value into "nothing" on purpose (see the page on casting to void below).' },

      { t: 'h', slug: 'functions-that-return-nothing', text: "Functions that return nothing", id: 'void-functions' },
      { t: 'p', text: 'When an `int` function returns, the x86-64 Linux calling convention puts the result in the `eax` register and the caller reads it from there. A `void` function simply **does not** put anything there, and the compiler never generates code in the caller to read it. Nothing is copied, nothing is lost: there was no value in the first place.' },
      { t: 'table', head: ['Step', '`int square(int n)`', '`void greet(const char *name)`'], rows: [
        ['Caller passes arguments', '`n` goes into register `edi`', '`name` goes into register `rdi`'],
        ['Function body runs', 'computes `n * n`', 'calls `printf`'],
        ['On `return`', 'puts the result in `eax`', 'puts nothing anywhere'],
        ['Back in the caller', 'reads `eax` into a variable', 'reads nothing; moves on'],
      ] },
      { t: 'p', text: 'A `void` function ends when it reaches its closing `}`, or earlier with a bare `return;`. Writing `return 5;` in a `void` function breaks a rule of the standard (gcc reports it), and using its "result" in an expression is a compile error.' },
      { t: 'example', id: 'void-13', title: 'A function that returns nothing', explain: '`greet` does its job (printing) and hands nothing back. `line` takes no arguments, so it is declared `(void)`.',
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
`, tryThis: ['Try int x = line(); and read the compiler error.', 'Add return 1; inside greet and read the warning.'] },
      { t: 'example', id: 'void-14', title: 'Leaving early with return;', explain: '`bar` draws `n` stars. For a value of 0 or less it prints a message and uses `return;` to leave before the loop. With the default input the output is:\n`3: ***`\n`0: (nothing to draw)`\n`5: *****`', stdin: '3 0 5',
        code: `#include <stdio.h>

void bar(int n)
{
    printf("%d: ", n);
    if (n <= 0) {
        printf("(nothing to draw)\\n");
        return;                     // leave now; no value
    }
    for (int i = 0; i < n; i++)
        putchar('*');
    putchar('\\n');
}

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1)
        bar(n);
    return 0;
}
`, tryThis: ['Add -2 and 10 to the stdin box.'] },

      { t: 'h', slug: 'void-in-a-parameter-list', text: "(void) in a parameter list", id: 'void-params' },
      { t: 'p', text: 'In the original C, a declaration listed no parameter types at all: `int max();` said only "max returns an int". The arguments were passed however the caller wrote them, and nothing was checked. The 1989 standard added **prototypes**, `int max(int a, int b);`, so the compiler could check every call.' },
      { t: 'p', text: 'To keep millions of lines of old code compiling, `()` kept its old meaning, "parameters not specified". That left no way to say "takes no parameters", so the committee borrowed `void`: `int f(void)` means **exactly zero arguments**, and the compiler checks it.' },
      { t: 'table', head: ['Declaration', 'C89 – C17', 'C23', 'C++'], rows: [
        ['`int f(void)`', 'no arguments, checked', 'no arguments, checked', 'no arguments, checked'],
        ['`int f()`', 'arguments **not specified**, not checked', 'no arguments, checked', 'no arguments, checked'],
      ] },
      { t: 'p', text: 'So in C++ and in C23 the two forms are the same, but this course compiles as C17, where only `(void)` protects you. That is why every example here writes `int main(void)`.' },
      { t: 'example', id: 'void-20', edge: true, title: "Calling f() with three arguments", explain: "Before C23, empty parentheses in a definition mean 'parameters not specified', so `old_style(1, 2, 3)` compiles without even a warning under `-Wall -Wextra`. On x86-64 the caller still loads 1, 2 and 3 into registers `edi`, `esi` and `edx`; the function never looks at them. With `(void)` the same mistake is a compile error. (In C23, `()` finally means the same as `(void)`.)",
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

      { t: 'h', slug: 'void-pointers', text: "void pointers", id: 'void-pointers' },
      { t: 'p', text: 'A `void *` holds an address ([[memory-addresses]]) without saying what type lives there. Because `void` has no size, you cannot read through a `void *` directly: you first convert it to a pointer to a real type. Pointers get their own lesson later; this page is only a first look.' },
      { t: 'example', id: 'void-23', title: 'void * points to anything', explain: 'A `void *` can hold the address of any variable. It is converted back to `int *` or `double *` before the value is read. `malloc` returns `void *` for this reason ([[fn:malloc-free]]).',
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

      { t: 'h', slug: 'casting-to-void', text: 'Casting to void' },
      { t: 'p', text: 'Writing `(void)x;` or `(void)printf(...)` converts a value to `void`, which means "evaluate it, then throw the result away". It generates no extra machine code. It tells the compiler and the reader "I know I am ignoring this value", which silences "unused" warnings.' },
      { t: 'example', id: 'void-26', edge: true, title: "Silencing warnings with (void)", explain: "`-Wextra` warns when a parameter is never used; `(void)level;` uses it without doing anything. `printf` returns the number of characters written (6 for `hello` plus the newline), a value almost everyone ignores; `(void)printf(...)` says that is deliberate.",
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

      ...voidAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "FileText", "title": "Logging", "text": "Functions like `void log_error(const char *msg)` do a job and return nothing."}, {"icon": "MemoryStick", "title": "Memory management", "text": "`malloc` returns `void *` and `memcpy` takes `void *`, so they work with memory of any type."}, {"icon": "ArrowDownUp", "title": "Generic algorithms", "text": "The standard `qsort` sorts any array because it passes elements to your compare function as `void *`."}] },
      { t: 'example', id: 'void-29', title: "Sorting scores with qsort", explain: "`qsort` knows nothing about `int` ([[fn:qsort]]). It hands your function two `void *` pointers, and you convert them back. `print_scores` is a `void` function: it only prints.",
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
  };
