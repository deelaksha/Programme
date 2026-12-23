import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'scope-linkage',
  group: 'C in depth',
  title: 'Scope, lifetime and linkage',
  icon: 'Eye',
  color: '#1c7ed6',
  tagline: 'Three separate questions about every name: where can it be used (scope), how long does its object live (storage duration), and can another file refer to it (linkage). Plus every meaning of static.',
  minutes: 75,
  keyPoints: [
    '**Scope** is about the *name*: the part of the source where the identifier can be used. C has block, file, function (labels only) and function prototype scope.',
    '**Storage duration** is about the *object*: automatic (one block execution), static (the whole run), allocated (`malloc` until `free`) and thread (one thread\'s run).',
    '**Linkage** decides whether the same name in different scopes or files means the same object or function: external, internal (`static` at file scope) or none.',
    'An inner declaration with the same name **shadows** the outer one until the end of its block.',
    'Static and thread objects without an initialiser start at zero; automatic objects without one hold an indeterminate value.',
    '`static` means two different things: inside a block it gives **static storage duration**; at file scope it gives **internal linkage**. (Inside `[ ]` of a parameter it is a third, unrelated promise.)',
    '`extern` declares without defining: it refers to an object or function defined elsewhere, usually in another file.',
    'Scope and lifetime are independent: a `static` local lives for the whole run but its name is visible only inside its block.',
  ],
  blocks: [
    { t: 'p', text: 'Every variable you have written so far answered three questions without you noticing. *Where in the source can I write its name?* *When does its memory exist?* *If another `.c` file uses the same name, is it the same variable?* C has a precise answer to each, and the three answers are independent: **scope**, **storage duration** (lifetime) and **linkage**.' },
    { t: 'table', head: ['Question', 'Property', 'Decided at', 'Possible answers'], rows: [
      ['Where can the name be used?', '**scope**', 'compile time, from the position of the declaration', 'block, file, function, function prototype'],
      ['How long does the object exist?', '**storage duration**', 'run time, from the storage class and position', 'automatic, static, allocated, thread'],
      ['Do two declarations name the same thing?', '**linkage**', 'link time (across files) and compile time', 'external, internal, none'],
    ] },
    { t: 'p', text: 'The earlier pages [[scope]] and [[linkage]] introduced block scope, globals and `static`/`extern` across files. This lesson separates the three ideas cleanly, fills in the cases those pages left out (function scope, prototype scope, thread storage, the exact linkage rules), explains every meaning of `static`, and ends with a lab where you change the storage class of each variable and watch which values survive.' },

    /* ───────────────────────── scope ───────────────────────── */
    { t: 'h', slug: 'scope', text: 'Scope: where a name can be used', id: 'scope-kinds' },
    { t: 'p', text: '**What it is.** The scope of an identifier is the region of the program text in which that name refers to that declaration. It is purely a compile-time idea: the compiler uses it to decide which declaration a name means. Nothing in the running program "has" a scope.' },
    { t: 'p', text: '**Why it exists.** Without scope every name in a program would have to be unique. Scope lets each function have its own `i`, `count` and `result`, keeps helper names out of the way of other code, and lets the compiler catch a name used where it does not belong.' },
    { t: 'table', head: ['Kind of scope', 'Created by', 'Starts', 'Ends', 'Example'], rows: [
      ['**block scope**', 'a declaration inside `{ }`, in a `for (…)` header, or a function parameter', 'just after the declarator is complete', 'at the `}` that closes the block', '`int i;` inside a function'],
      ['**file scope**', 'a declaration outside every function', 'just after the declarator', 'at the end of the translation unit (the `.c` file plus its headers)', '`int total;` at the top of a file'],
      ['**function scope**', 'a **label** (`found:`), and nothing else', 'at the opening `{` of the function', 'at the closing `}` of the function', '`goto found;` … `found:`'],
      ['**function prototype scope**', 'a parameter name in a declaration that is not a definition', 'at the name', 'at the `)` that ends the parameter list', '`int area(int width, int height);`'],
    ] },
    { t: 'sub', text: 'Block scope, nested blocks and shadowing' },
    { t: 'p', text: 'Blocks nest. A name declared in an outer block is visible in every inner block, **unless** an inner block declares the same name again. The inner declaration then **shadows** (hides) the outer one from its own declaration point to the end of the inner block. The outer variable still exists and keeps its value; it simply cannot be named there.' },
    { t: 'example', id: 'scope-linkage-nested', title: 'Three levels and a shadowed name', explain: 'There are three different objects called `x`: the file-scope one (1), the one in `main` (2) and the one in the inner block (3). Each `printf` uses the innermost `x` visible at that point. After the inner block ends, `main`\'s `x` is visible again with its value unchanged (2), and `show_global` sees only the file-scope `x`, because the other two are local to `main`. `y` is declared in the inner block only, so it cannot be used after the block.',
      code: `#include <stdio.h>

int x = 1;                      /* file scope */

void show_global(void)
{
    printf("show_global: x = %d\\n", x);   /* only the file-scope x is visible here */
}

int main(void)
{
    printf("start of main: x = %d\\n", x); /* file-scope x: no local x yet */
    int x = 2;                            /* block scope: hides the file-scope x */
    printf("in main:       x = %d\\n", x);
    {
        int x = 3;                        /* hides main's x */
        int y = x * 10;
        printf("inner block:   x = %d, y = %d\\n", x, y);
    }                                     /* inner x and y end here */
    printf("after block:   x = %d\\n", x);
    show_global();
    return 0;
}
`, tryThis: ['Print `y` after the inner block and read the compiler error.', 'Compile with `-Wshadow`: gcc then warns about every declaration that hides another.'] },
    { t: 'p', text: '**Where scope starts matters.** The scope of a name begins right after its declarator, *before* its initialiser. So in `int x = x + 1;` inside a block, the `x` on the right is already the new, uninitialised `x`, not an outer one: reading it is a bug (its value is indeterminate). gcc warns with `-Wall` ("is used uninitialized").' },
    { t: 'code', code: `int x = 10;
void f(void)
{
    int x = x + 1;   /* BUG: the x on the right is this new x, not the global x */
}`, caption: 'The new name is visible in its own initialiser.' },
    { t: 'sub', text: 'Function scope: labels' },
    { t: 'p', text: 'Labels are the only names with **function scope**: a label can be used anywhere in its function, even *before* the line that defines it, and it ignores blocks completely. This is what lets `goto` jump forward out of deeply nested loops ([[kw:goto]]). Labels also live in their own name space ([[identifier-namespaces]]), so a label `done` never clashes with a variable `done`.' },
    { t: 'example', id: 'scope-linkage-label', title: 'A label used before its definition', explain: '`goto found;` appears inside two nested loops, several lines before `found:` is written, and still compiles: the label is visible in the whole function. The search stops at the first match, row 1, column 2 (the value 7). Note the variable `found_value`: a label and a variable can share a prefix, or even the same name, because they live in different name spaces.',
      code: `#include <stdio.h>

int main(void)
{
    int grid[3][4] = { { 1, 2, 3, 4 }, { 5, 6, 7, 8 }, { 9, 7, 0, 1 } };
    int target, r, c;
    if (scanf("%d", &target) != 1)
        return 1;
    for (r = 0; r < 3; r++)
        for (c = 0; c < 4; c++)
            if (grid[r][c] == target)
                goto found;           /* the label is defined further down */
    printf("%d not found\\n", target);
    return 0;
found:
    {
        int found_value = grid[r][c];
        printf("%d found at row %d, column %d\\n", found_value, r, c);
    }
    return 0;
}
`, stdin: '7\n', tryThis: ['Enter `42`.', 'Add a variable `int found = 0;` at the top of `main`: it does not clash with the label.'] },
    { t: 'sub', text: 'Function prototype scope' },
    { t: 'p', text: 'In a function **declaration** that is not a definition, the parameter names exist only until the closing `)`. They are documentation for the reader; the compiler forgets them immediately. That is why `int area(int, int);` and `int area(int width, int height);` declare exactly the same function, and why the names in the prototype need not match those in the definition ([[prototypes]]).' },
    { t: 'code', code: `int area(int width, int height);       /* width and height end at the ) */
int width = 5;                         /* no clash: a different scope */

void draw(struct shape *s);            /* WARNING: 'struct shape' declared inside parameter list
                                          will not be visible outside of this definition or declaration */`, caption: 'A tag first mentioned inside a prototype also has prototype scope: declare `struct shape;` before it.' },
    { t: 'sub', text: 'Visibility in one table' },
    { t: 'table', head: ['Name declared…', 'Visible in', 'Not visible in'], rows: [
      ['at file scope, line 10', 'every function from line 10 to the end of the file', 'lines 1 to 9; other files (unless they declare it, see [[linkage-kinds]])'],
      ['as a parameter of `f`', 'the whole body of `f`', 'any other function'],
      ['in a block of `f`', 'from its declaration to the block\'s `}`, including inner blocks', 'before its declaration; after the `}`; inner blocks that shadow it'],
      ['in `for (int i = 0; …)`', 'the loop header and body', 'after the loop'],
      ['as a label', 'the whole function, before and after it', 'other functions'],
    ] },

    /* ───────────────────────── storage duration ───────────────────────── */
    { t: 'h', slug: 'storage-duration', text: 'Storage duration: how long an object lives', id: 'storage-duration' },
    { t: 'p', text: '**What it is.** An **object** is a region of memory that holds a value. Its **lifetime** is the part of the run during which that memory is reserved for it and keeps its value. C has four **storage durations** that decide the lifetime. Using an object outside its lifetime (through a pointer that outlived it) is undefined behaviour ([[pointer-bugs]]).' },
    { t: 'table', head: ['Storage duration', 'Objects', 'Lifetime begins', 'Lifetime ends', 'Starting value if not initialised'], rows: [
      ['**automatic**', 'variables declared in a block without `static`, `extern` or `_Thread_local`; parameters', 'when the block is entered (a fresh object each time)', 'when the block is left, by any route', '**indeterminate**'],
      ['**static**', 'file-scope variables; locals declared `static`; string literals', 'before `main` starts', 'when the program ends', '**zero** (0, 0.0, null pointer)'],
      ['**allocated**', 'blocks from `malloc`, `calloc`, `realloc`, `aligned_alloc`', 'when the allocation succeeds', 'when it is passed to `free` (or `realloc` replaces it)', '`malloc`: indeterminate; `calloc`: all bytes zero'],
      ['**thread**', 'variables declared `_Thread_local`', 'when its thread starts (one object **per thread**)', 'when that thread ends', '**zero**'],
    ] },
    { t: 'p', text: '**Why four kinds?** Each one fits a different need. Automatic objects are free to create (gcc just moves the stack pointer, see [[call-stack]]) and clean themselves up, which suits temporary values. Static objects remember things for the whole run. Allocated objects have a size and a lifetime chosen at run time ([[memory-regions]]). Thread objects give every thread its own private copy without locking.' },
    { t: 'example', id: 'scope-linkage-four-durations', title: 'One object of each storage duration', explain: '`calls` (static) is created once, before `main`, and keeps counting: 1, 2, 3. `temp` (automatic) is a new object in every call, initialised to 10 each time, so it always prints 11. The block from `malloc` (allocated) outlives the call that created it: `make_buffer` returns, and `main` still uses the block until it calls `free`. `tls` is `_Thread_local`: this program has one thread, so there is one `tls` object and it behaves like a static one.',
      code: `#include <stdio.h>
#include <stdlib.h>

_Thread_local int tls;          /* thread storage duration: starts at 0 */

int *make_buffer(int n)
{
    int *p = malloc(n * sizeof *p);   /* allocated: lives until free */
    if (p != NULL)
        for (int i = 0; i < n; i++)
            p[i] = i * i;
    return p;                         /* p itself (automatic) ends here, the block does not */
}

void tick(void)
{
    static int calls;                 /* static: created once, starts at 0 */
    int temp = 10;                    /* automatic: created anew each call */
    calls++;
    temp++;
    tls += 5;
    printf("calls = %d, temp = %d, tls = %d\\n", calls, temp, tls);
}

int main(void)
{
    for (int i = 0; i < 3; i++)
        tick();
    int *squares = make_buffer(4);
    if (squares == NULL)
        return 1;
    printf("squares from the heap: %d %d %d %d\\n", squares[0], squares[1], squares[2], squares[3]);
    free(squares);                    /* the allocated object's lifetime ends */
    return 0;
}
`, tryThis: ['Remove `static` from `calls` and predict the new output.', 'Initialise `calls` to 100.'] },
    { t: 'sub', text: 'Thread storage duration' },
    { t: 'p', text: 'A `_Thread_local` variable has one separate object for **each thread** ([[kw:thread-local]]). Two threads that increment "the same" `_Thread_local` counter are really incrementing two different counters, so no locking is needed and no thread sees the other\'s value. `<threads.h>` is an optional part of C11 (`__STDC_NO_THREADS__`); glibc 2.28 and later provide it.' },
    { t: 'example', id: 'scope-linkage-thread-local', title: 'Each thread gets its own counter', explain: 'Both threads run `work`, which adds to `counter` a number of times given by its argument. Because `counter` is `_Thread_local`, thread 1 ends with 3 and thread 2 with 5: each started from its own zero. Each thread stores its final value in `results` (a normal static array; each thread writes a different element, so there is no data race), and `main` prints after `thrd_join` has waited for both. `main`\'s own `counter` was never touched: 0. The two threads may run in either order, but the printed results do not depend on it.',
      code: `#include <stdio.h>
#include <threads.h>

_Thread_local int counter;          /* one object per thread, each starting at 0 */
int results[2];

int work(void *arg)
{
    int id = *(int *)arg;
    int times = id == 0 ? 3 : 5;
    for (int i = 0; i < times; i++)
        counter++;                  /* this thread's own counter */
    results[id] = counter;
    return 0;
}

int main(void)
{
    thrd_t t[2];
    int ids[2] = { 0, 1 };
    for (int i = 0; i < 2; i++)
        if (thrd_create(&t[i], work, &ids[i]) != thrd_success)
            return 1;
    for (int i = 0; i < 2; i++)
        thrd_join(t[i], NULL);
    printf("thread 1 counted %d\\n", results[0]);
    printf("thread 2 counted %d\\n", results[1]);
    printf("main's own counter is %d\\n", counter);
    return 0;
}
`, tryThis: ['Remove `_Thread_local`. The counter becomes shared by both threads, and the unsynchronised `counter++` is now a data race: undefined behaviour. (To share safely you would need `_Atomic` or a mutex.)'] },
    { t: 'p', text: 'Try the lab: give `a`, `b` and `c` different storage classes, change the number of calls, and look at which values restart and which keep counting. The timeline at the bottom separates **lifetime** (coloured: the object exists) from **visibility** (👁: the name can be written in the code running at that moment).' },
    { t: 'visual', name: 'storageLab', preset: 'auto-static' },
    { t: 'sub', text: 'Mistakes with lifetime' },
    { t: 'list', items: [
      '**Returning the address of an automatic variable**: `int *f(void) { int x = 5; return &x; }` gives the caller a dangling pointer. Return the value, use a `static` object, allocate it, or let the caller pass a buffer.',
      '**Expecting an automatic variable to remember**: a counter declared `int n = 0;` inside a function is reset on every call. Make it `static` if it must persist.',
      '**Reading an uninitialised automatic variable**: its value is indeterminate. Static ones start at zero, automatic ones do not.',
      '**Assuming a `static` local is re-initialised**: `static int n = 0;` is initialised once, before `main`, not each time the line is reached.',
      '**Using memory after `free`**: the allocated object\'s lifetime has ended ([[memory-bugs]]).',
    ] },

    /* ───────────────────────── linkage ───────────────────────── */
    { t: 'h', slug: 'linkage', text: 'Linkage: one name, one object across files', id: 'linkage-kinds' },
    { t: 'p', text: '**What it is.** A program is usually made of several translation units (`.c` files compiled separately, [[multiple-files]]). **Linkage** decides whether an identifier declared in two places, in two files or twice in one file, refers to the **same** object or function. It is what lets `main.c` call a function defined in `util.c`.' },
    { t: 'table', head: ['Linkage', 'Meaning', 'Who has it'], rows: [
      ['**external**', 'every declaration of this name in the **whole program** with external linkage means the same object or function; the linker connects them', 'file-scope variables and functions declared without `static`; names declared `extern` (unless an earlier visible declaration says internal)'],
      ['**internal**', 'every declaration of this name **within one file** means the same thing, but other files cannot refer to it; another file may use the same name for something else', 'file-scope variables and functions declared `static`'],
      ['**none**', 'each declaration is a distinct entity; the name cannot be referred to from anywhere else', 'block-scope variables without `extern`, parameters, labels, typedef names, tags, enum constants, struct members'],
    ] },
    { t: 'p', text: '**Why it matters.** External linkage is how modules share code and data. Internal linkage is how a module keeps helpers private: two files can each have a `static int count;` or a `static void log_line(void)` without colliding. Ask "should anything outside this file use this?" If not, make it `static`.' },
    { t: 'files', id: 'scope-linkage-files-counter', title: 'External, internal and no linkage in a two-file program',
      explain: '`counter.c` defines `total_calls` (external linkage: `main.c` uses it through the `extern` declaration in `counter.h`) and `counter_add` (an external function). Its `count` and `log_call` are `static`: internal linkage, invisible to `main.c`. `main.c` has its own `static int count = 100;`: a **different** object with the same name, and no clash at link time because neither has external linkage. The local `step` in `main` has no linkage at all.',
      files: [
        { name: 'counter.h', code: `#ifndef COUNTER_H
#define COUNTER_H

extern int total_calls;        /* declaration: defined in counter.c */
void counter_add(int amount);  /* functions are extern by default */
int counter_value(void);

#endif
` },
        { name: 'counter.c', code: `#include <stdio.h>
#include "counter.h"

int total_calls = 0;           /* definition, external linkage */
static int count;              /* internal linkage: private to this file */

static void log_call(int amount)   /* internal linkage: a private helper */
{
    printf("  counter.c: adding %d\\n", amount);
}

void counter_add(int amount)
{
    log_call(amount);
    count += amount;
    total_calls++;
}

int counter_value(void)
{
    return count;
}
` },
        { name: 'main.c', code: `#include <stdio.h>
#include "counter.h"

static int count = 100;        /* a different count: internal linkage in main.c */

int main(void)
{
    for (int step = 1; step <= 3; step++)   /* step: no linkage */
        counter_add(step * 10);
    printf("counter.c's count = %d\\n", counter_value());
    printf("main.c's count    = %d\\n", count);
    printf("total_calls       = %d\\n", total_calls);
    return 0;
}
` },
      ] },
    { t: 'sub', text: 'The exact rules' },
    { t: 'table', head: ['Declaration', 'Where', 'Linkage', 'Storage duration', 'Defines storage?'], rows: [
      ['`int x;`', 'file scope', 'external', 'static', 'a tentative definition ([[tentative-definitions]])'],
      ['`int x = 10;`', 'file scope', 'external', 'static', 'yes'],
      ['`static int x = 10;`', 'file scope', '**internal**', 'static', 'yes'],
      ['`extern int x;`', 'file scope', 'external (or internal, if a `static int x` is already visible)', 'static', 'no: declaration only'],
      ['`extern int x = 10;`', 'file scope', 'external', 'static', 'yes (legal, but write it without `extern`)'],
      ['`int x;`', 'block scope', 'none', 'automatic', 'yes'],
      ['`static int x;`', 'block scope', 'none', '**static**', 'yes'],
      ['`extern int x;`', 'block scope', 'external (refers to a file-scope `x`)', 'static', 'no; an initialiser here is an error'],
      ['`void f(void);`', 'anywhere', 'external', '–', 'no: a declaration'],
      ['`static void f(void);`', 'file scope', 'internal', '–', 'no: a declaration; the definition must be in the same file'],
    ] },
    { t: 'p', text: 'If the same identifier ends up with both internal and external linkage in one file (`int x;` then `static int x;`), the behaviour is undefined; gcc reports an error ("static declaration of \'x\' follows non-static declaration").' },
    { t: 'sub', text: 'What the linker says when linkage goes wrong' },
    { t: 'table', head: ['Situation', 'Typical message (gcc / GNU ld)'], rows: [
      ['`extern int total;` used, but no file defines `total`', '`undefined reference to \'total\'`'],
      ['`int total = 0;` defined in a header included by two `.c` files', '`multiple definition of \'total\'`'],
      ['`int total;` (no initialiser) in two `.c` files', 'gcc 10 and later: `multiple definition` (the default is `-fno-common`); older gcc merged them silently'],
      ['`main.c` calls `helper()` that is `static` in `util.c`', '`undefined reference to \'helper\'`: it is private to `util.c`'],
    ] },

    /* ───────────────────────── storage classes ───────────────────────── */
    { t: 'h', slug: 'storage-class-specifiers', text: 'The storage-class specifiers', id: 'storage-classes' },
    { t: 'p', text: 'C has six keywords grammatically called **storage-class specifiers**. They are written first in a declaration, and at most one may appear (except that `_Thread_local` may be combined with `static` or `extern`). Each one changes storage duration, linkage, or both; `typedef` is in the list only for grammatical convenience.' },
    { t: 'table', head: ['Specifier', 'Allowed at', 'Storage duration', 'Linkage', 'Use it for'], rows: [
      ['`auto`', 'block scope only', 'automatic', 'none', 'nothing: it is the default for locals and almost never written ([[kw:auto]]); C23 reuses it for type inference'],
      ['`register`', 'block scope, parameters', 'automatic', 'none', 'a hint for speed that compilers ignore today; its one real effect is that `&x` becomes a compile error ([[kw:register]])'],
      ['`static`', 'block or file scope', 'static', 'none (block) / **internal** (file)', 'locals that keep their value; private globals and functions ([[kw:static]])'],
      ['`extern`', 'block or file scope', 'static', 'external (normally)', 'declaring something defined elsewhere ([[kw:extern]])'],
      ['`typedef`', 'anywhere', '–', '–', 'naming a type; no object is created ([[kw:typedef]])'],
      ['`_Thread_local`', 'file scope, or block scope with `static`/`extern`', 'thread', 'as the other specifier says', 'per-thread state such as `errno` ([[kw:thread-local]])'],
    ] },
    { t: 'example', id: 'scope-linkage-specifiers', title: 'All six specifiers in one program', explain: '`auto int a` and `register int r` are ordinary automatic locals; the program never takes `&r`, which would be an error. `static int calls` keeps counting across the three calls. `extern int limit;` inside `use_limit` refers to the file-scope `limit` defined further down (25). `typedef unsigned long id_t;` creates the type name `id_t`; no object. `_Thread_local int per_thread` behaves like a static variable in this one-thread program.',
      code: `#include <stdio.h>

typedef unsigned long id_t;            /* typedef: a type name, no object */
_Thread_local int per_thread = 7;      /* thread storage duration */

void use_limit(void)
{
    extern int limit;                  /* refers to the definition below */
    printf("limit = %d\\n", limit);
}

id_t next(void)
{
    static int calls;                  /* static storage, no linkage */
    auto int a = 1;                    /* same as: int a = 1; */
    register int r = 2;                /* &r would be a compile error */
    calls++;
    per_thread++;
    return (id_t)(calls * 100 + a + r);
}

int limit = 25;                        /* the definition, external linkage */

int main(void)
{
    for (int i = 0; i < 3; i++)
        printf("id %lu\\n", next());
    printf("per_thread = %d\\n", per_thread);
    use_limit();
    return 0;
}
` },
    { t: 'sub', text: 'Combinations that are errors' },
    { t: 'table', head: ['Code', 'Why the compiler rejects it'], rows: [
      ['`static extern int x;`', 'two storage-class specifiers'],
      ['`register int r; int *p = &r;`', 'the address of a `register` object may not be taken'],
      ['`void f(void) { extern int x = 1; }`', 'a block-scope `extern` declaration cannot have an initialiser'],
      ['`auto int g;` at file scope', '`auto` (and `register`) are allowed only inside blocks'],
      ['`void f(static int n);`', 'the only storage class allowed for a parameter is `register`'],
      ['`void f(void) { _Thread_local int t; }`', 'at block scope `_Thread_local` needs `static` or `extern` as well'],
    ] },

    /* ───────────────────────── static ───────────────────────── */
    { t: 'h', slug: 'static-in-every-context', text: 'static in every context', id: 'static-contexts' },
    { t: 'p', text: 'The word `static` is overloaded. Where it appears decides what it means, and none of its meanings has anything to do with "cannot change" (that is `const`).' },
    { t: 'table', head: ['Where `static` appears', 'Example', 'What it changes', 'Effect'], rows: [
      ['a variable inside a block', '`static int calls = 0;`', '**storage duration** → static', 'created once before `main`, keeps its value between calls; still visible only in its block'],
      ['a variable at file scope', '`static int count;`', '**linkage** → internal', 'private to this file; it already had static duration'],
      ['a function', '`static void display(void);`', '**linkage** → internal', 'callable only from this file'],
      ['inside `[ ]` of an array parameter', '`void f(int a[static 5]);`', 'a promise to the compiler', 'every call passes a pointer to at least 5 elements (never NULL); the compiler may optimise and warn on violations'],
      ['(not C) a member of a struct', '`struct s { static int x; };`', '–', 'an error in C: members have no storage class'],
    ] },
    { t: 'sub', text: 'The five example declarations, one at a time' },
    { t: 'table', head: ['Declaration (file scope)', 'Scope', 'Storage duration', 'Linkage', 'Definition?', 'In words'], rows: [
      ['`int x = 10;`', 'file', 'static', 'external', 'yes', 'a global `int` other files may use with `extern int x;`'],
      ['`static int x = 10;`', 'file', 'static', 'internal', 'yes', 'a global `int` private to this file'],
      ['`extern int x;`', 'file', 'static', 'external', 'no', '"an `int` called `x` exists somewhere": no memory reserved here'],
      ['`static void display(void);`', 'file', '–', 'internal', 'no (a prototype)', 'a function only this file can call; its body must be in this file'],
      ['`static const int values[5];`', 'file', 'static', 'internal', 'yes (tentative, zero-filled)', 'a private array of 5 read-only `int`s, all 0 because there is no initialiser, and it can never be changed afterwards: usually you would write an initialiser'],
    ] },
    { t: 'example', id: 'scope-linkage-static-param', edge: true, title: 'static inside an array parameter', explain: '`int a[static 3]` still declares a pointer parameter ([[arrays-functions]]); `static 3` is a promise that the caller passes at least 3 valid elements. Both calls keep the promise, so the program prints 6 and 60. Passing `NULL` or a 2-element array would break the promise: gcc warns at the call when it can see it ("argument 1 to \'int[static 3]\' is null where non-null expected"), and the behaviour is undefined.',
      code: `#include <stdio.h>

int sum3(const int a[static 3])
{
    return a[0] + a[1] + a[2];
}

int main(void)
{
    int small[3] = { 1, 2, 3 };
    int big[5] = { 10, 20, 30, 40, 50 };
    printf("%d\\n", sum3(small));
    printf("%d\\n", sum3(big));      /* at least 3: fine */
    return 0;
}
`, tryThis: ['Call `sum3(NULL)` and read the warning.'] },
    { t: 'sub', text: 'Mistakes with static' },
    { t: 'list', items: [
      '**Defining a `static` variable in a header**: every `.c` file that includes it gets its own private copy. Changes made in one file are invisible in the others. Declare the variable `extern` in the header and define it once in one `.c` file.',
      '**Thinking `static` means constant**: a `static` variable can change freely. Use `const` for read-only.',
      '**Making a library function `static` by accident**: other files then get "undefined reference". Only helpers should be `static`.',
      '**Using a `static` local in code that must be re-entrant**: a recursive or multi-threaded function that keeps state in a `static` local shares it between all calls and threads.',
    ] },

    /* ───────────────────────── together ───────────────────────── */
    { t: 'h', slug: 'putting-it-together', text: 'Putting it together: locals, globals, static and extern' },
    { t: 'p', text: 'The three properties combine independently. The table lists the seven kinds of declaration you meet in practice; the program after it uses all seven, and the trace shows a function called three times so you can watch which objects are re-created.' },
    { t: 'table', head: ['Kind', 'Written as', 'Scope', 'Storage duration', 'Linkage', 'Value between calls'], rows: [
      ['local variable', '`int n = 0;` in a function', 'block', 'automatic', 'none', 'lost; re-initialised on every call'],
      ['global variable', '`int total = 0;` at file scope', 'file', 'static', 'external', 'kept'],
      ['static local variable', '`static int calls;` in a function', 'block', 'static', 'none', 'kept'],
      ['static global variable', '`static int hidden;` at file scope', 'file', 'static', 'internal', 'kept'],
      ['static function', '`static int helper(int);`', 'file', '–', 'internal', '–'],
      ['external variable', '`extern int total;`', 'file or block', 'static (the object\'s)', 'external', 'kept (it is the global)'],
      ['external function', '`int helper(int);` or `extern int helper(int);`', 'file or block', '–', 'external', '–'],
    ] },
    { t: 'trace', id: 'scope-linkage-trace-calls', title: 'One function, three calls',
      explain: 'Step through the three calls of `visit`. In every call `local` appears in a new stack frame with the value 0 and dies at the return. `visits` (static local), `total` (global) and `hidden` (static global) are created before `main` and keep their values from one call to the next. The `extern` declaration in `report` creates nothing: it lets `report` see the same `total`.',
      code: `#include <stdio.h>

int total = 0;              /* global: external linkage */
static int hidden = 100;    /* static global: internal linkage */

static int twice(int v)     /* static function: private to this file */
{
    return 2 * v;
}

void visit(void)
{
    static int visits = 0;  /* static local */
    int local = 0;          /* automatic local */
    visits++;
    local++;
    total += twice(visits);
    hidden--;
    printf("visit: visits=%d local=%d total=%d hidden=%d\\n", visits, local, total, hidden);
}

void report(void)
{
    extern int total;       /* external variable: the global above */
    printf("report: total=%d\\n", total);
}

int main(void)
{
    visit();
    visit();
    visit();
    report();
    return 0;
}
` },
    { t: 'p', text: 'Now change the storage class of each variable yourself. Start from "who can see the name?": `main` tries to print a static local of `counter`, which exists for the whole run but whose name is out of scope in `main`.' },
    { t: 'visual', name: 'storageLab', preset: 'visibility' },
    { t: 'note', tone: 'tip', title: 'Choosing a storage class', text: 'Default to a local variable. Use a `static` local when one function must remember something between calls. Use a file-scope `static` variable when several functions in one file share state. Use a global with `extern` declarations in a header only when other files genuinely need the object; prefer functions (`counter_value()`) that give controlled access.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'scope-linkage-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with the reference solution.' },

    { t: 'exercise', id: 'scope-linkage-ex-ticket', kind: 'complete', level: 'easy', title: 'A ticket machine that remembers',
      task: 'The program reads how many tickets to print and calls `next_ticket()` once for each. `next_ticket` must return 1 on its first call, 2 on its second, and so on, **without using a global variable**. Complete it with a `static` local. For the input `3`:\n\n```\nticket 1\nticket 2\nticket 3\n```',
      starter: `#include <stdio.h>

int next_ticket(void)
{
    /* TODO: keep a counter that survives between calls, add 1, return it */
    return 0;
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0) {
        printf("enter a count\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        printf("ticket %d\\n", next_ticket());
    return 0;
}
`,
      solution: `#include <stdio.h>

int next_ticket(void)
{
    static int last = 0;
    last++;
    return last;
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0) {
        printf("enter a count\\n");
        return 1;
    }
    for (int i = 0; i < n; i++)
        printf("ticket %d\\n", next_ticket());
    return 0;
}
`,
      tests: [{ stdin: '3\n', label: 'three tickets' }, { stdin: '1\n', label: 'one' }, { stdin: '6\n', label: 'six' }, { stdin: '0\n', label: 'none' }, { stdin: 'x\n', label: 'not a number' }],
      requires: [{ pattern: 'static\\s+int', message: 'Keep the counter in a `static` local variable inside `next_ticket`.' }],
      hints: ['A local declared `static` is initialised once and keeps its value between calls.', '`static int last = 0; last++; return last;`'],
      explain: 'The `static` local has static storage duration: it is created before `main`, set to 0 once, and every call increments the same object. Its name has block scope, so no other function can change it by accident ([[static-contexts]]).' },

    { t: 'exercise', id: 'scope-linkage-ex-running-total', kind: 'fix', level: 'easy', title: 'The running total that keeps resetting',
      task: 'The program reads whole numbers until the end of input and, after each one, prints the running total. For `5 10 -3` it should print:\n\n```\n+5 -> 5\n+10 -> 15\n+-3 -> 12\n```\n\nbut every line shows only the last number. Fix `add` so the total survives between calls. Keep the total inside `add`.',
      starter: `#include <stdio.h>

int add(int amount)
{
    int total = 0;
    total += amount;
    return total;
}

int main(void)
{
    int x;
    while (scanf("%d", &x) == 1)
        printf("+%d -> %d\\n", x, add(x));
    return 0;
}
`,
      solution: `#include <stdio.h>

int add(int amount)
{
    static int total = 0;
    total += amount;
    return total;
}

int main(void)
{
    int x;
    while (scanf("%d", &x) == 1)
        printf("+%d -> %d\\n", x, add(x));
    return 0;
}
`,
      tests: [{ stdin: '5 10 -3\n', label: 'three numbers' }, { stdin: '1 1 1 1\n', label: 'four ones' }, { stdin: '100\n', label: 'one number' }, { stdin: '\n', label: 'no input' }],
      hints: ['`int total = 0;` creates a new `total` with the value 0 on every call: automatic storage duration.'],
      explain: 'Adding `static` changes only the storage duration: the single `total` object now lives for the whole run and is initialised once ([[storage-duration]]).' },

    { t: 'exercise', id: 'scope-linkage-ex-shadow', kind: 'fix', level: 'medium', title: 'The count that a block hides',
      task: 'The program reads numbers until the end of input and should print how many are negative and their sum, as `negatives: N, sum: S`. For `4 -2 7 -5` it should print `negatives: 2, sum: -7`, but it always prints `negatives: 0, sum: 0`. Find the declarations that hide the outer variables and fix them. The program must compile without warnings.',
      starter: `#include <stdio.h>

int main(void)
{
    int count = 0, sum = 0, x;
    while (scanf("%d", &x) == 1) {
        if (x < 0) {
            int count = 0, sum = 0;
            count++;
            sum += x;
            (void)count;
            (void)sum;
        }
    }
    printf("negatives: %d, sum: %d\\n", count, sum);
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int count = 0, sum = 0, x;
    while (scanf("%d", &x) == 1) {
        if (x < 0) {
            count++;
            sum += x;
        }
    }
    printf("negatives: %d, sum: %d\\n", count, sum);
    return 0;
}
`,
      tests: [{ stdin: '4 -2 7 -5\n', label: 'two negatives' }, { stdin: '-1 -1 -1\n', label: 'all negative' }, { stdin: '3 8\n', label: 'none' }, { stdin: '-100\n', label: 'one' }],
      noWarnings: true,
      hints: ['`int count = 0, sum = 0;` inside the `if` block declares two **new** variables that shadow the outer ones.', 'Delete that declaration (and the `(void)` lines that only silenced warnings about it).'],
      explain: 'The inner declarations shadowed the outer `count` and `sum` for the rest of the block ([[scope-kinds]]). The increments went into short-lived automatic objects that vanished at each `}`. `gcc -Wshadow` reports this kind of bug.' },

    { t: 'exercise', id: 'scope-linkage-ex-stats', kind: 'modify', level: 'medium', title: 'Hide the statistics inside the function',
      task: 'Right now `record` keeps its count and maximum in global variables, which any function in the program could change, and `main` prints one summary at the end. Modify the program so that `record` keeps both as **static locals** (no globals left) and prints a line itself after each value: `value V: count C, max M`. `main` no longer prints anything; it cannot see the statics. For `3 9 4`:\n\n```\nvalue 3: count 1, max 3\nvalue 9: count 2, max 9\nvalue 4: count 3, max 9\n```',
      starter: `#include <stdio.h>

int count;
int max;

void record(int v)
{
    if (count == 0 || v > max)
        max = v;
    count++;
}

int main(void)
{
    int x;
    while (scanf("%d", &x) == 1)
        record(x);
    printf("count %d, max %d\\n", count, max);
    return 0;
}
`,
      solution: `#include <stdio.h>

void record(int v)
{
    static int count;
    static int max;
    if (count == 0 || v > max)
        max = v;
    count++;
    printf("value %d: count %d, max %d\\n", v, count, max);
}

int main(void)
{
    int x;
    while (scanf("%d", &x) == 1)
        record(x);
    return 0;
}
`,
      tests: [{ stdin: '3 9 4\n', label: 'three values' }, { stdin: '-5 -9 -2\n', label: 'all negative' }, { stdin: '7\n', label: 'one value' }, { stdin: '1 2 3 4 5\n', label: 'increasing' }],
      requires: [{ pattern: 'static\\s+int\\s+(count|max)', message: 'Declare `count` and `max` as `static` locals inside `record`.' }],
      hints: ['Move the two declarations inside `record` and add `static`. Static objects start at zero, like the globals did.', 'With `count == 0` as the first test, a negative first value still becomes the maximum.'],
      explain: 'The objects still have static storage duration, so they keep their values, but their names now have block scope: nothing outside `record` can change them (the *Putting it together* page of this lesson compares the seven kinds of declaration).' },

    { t: 'exercise', id: 'scope-linkage-ex-memo', kind: 'write', level: 'hard', title: 'A Fibonacci function with a memory',
      task: 'Write `long long fib(int n)` (0 ≤ n ≤ 90) that remembers every value it has already computed in a `static` array, so asking again costs nothing. It must also count how many **new** values it has computed in total, in a `static` counter, and the program prints that count after each query. Fill the table bottom-up: to answer `n`, compute every missing value from the largest known index up to `n`. `fib(0) = 0`, `fib(1) = 1` are known from the start and do not count.\n\nThe program reads queries until the end of input and prints `fib(N) = V (computed so far: C)`. Ignore queries outside 0 to 90 by printing `out of range`. For `10 5 12`:\n\n```\nfib(10) = 55 (computed so far: 9)\nfib(5) = 5 (computed so far: 9)\nfib(12) = 144 (computed so far: 11)\n```',
      starter: `#include <stdio.h>

int main(void)
{
    /* read queries and print the results */
    return 0;
}
`,
      solution: `#include <stdio.h>

static int computed;

long long fib(int n)
{
    static long long table[91] = { 0, 1 };
    static int known = 1;               /* highest index already in the table */
    while (known < n) {
        known++;
        table[known] = table[known - 1] + table[known - 2];
        computed++;
    }
    return table[n];
}

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1) {
        if (n < 0 || n > 90) {
            printf("out of range\\n");
            continue;
        }
        long long v = fib(n);
        printf("fib(%d) = %lld (computed so far: %d)\\n", n, v, computed);
    }
    return 0;
}
`,
      tests: [{ stdin: '10 5 12\n', label: 'example' }, { stdin: '0 1 2\n', label: 'smallest' }, { stdin: '90\n', label: 'largest' }, { stdin: '50 -1 91 50\n', label: 'out of range and repeat' }, { stdin: '3 3 3 4\n', label: 'repeats' }],
      requires: [{ pattern: 'static', message: 'Keep the table in `static` storage so it survives between calls.' }],
      hints: ['`static long long table[91] = { 0, 1 };` is initialised once; the other elements are zero.', 'Keep the highest known index in another `static` variable and extend the table only when `n` is larger.', 'The counter is needed by `main` too: a file-scope `static int` (internal linkage) works.'],
      explain: 'Static storage duration is what makes the cache work: the table outlives every call. The counter is a file-scope `static` so both `fib` and `main` can see it while other files cannot ([[linkage-kinds]]). `fib(90)` = 2880067194370816120 fits in a `long long`; `fib(93)` would not.' },

    { t: 'quiz', id: 'scope-linkage-quiz', title: 'Scope, lifetime and linkage: assessment', questions: [
      { q: 'What does this program print?', code: `#include <stdio.h>

int f(void)
{
    static int n = 5;
    int m = 5;
    n++;
    m++;
    return n * 10 + m;
}

int main(void)
{
    f();
    f();
    printf("%d\\n", f());
    return 0;
}
`, output: true, options: ['86', '66', '88', '76'], answer: 0,
        why: '`n` is static: 6, 7, 8 over the three calls. `m` is automatic: 6 every time. The last call returns 8 * 10 + 6 = 86.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int x = 1;

int main(void)
{
    int x = 2;
    {
        x++;
        int x = 10;
        x++;
    }
    printf("%d\\n", x);
    return 0;
}
`, output: true, options: ['3', '2', '11', '1'], answer: 0,
        why: 'The first `x++` in the inner block runs **before** the inner declaration, so it still refers to `main`\'s `x` (2 → 3). From `int x = 10;` on, the name means the new inner variable, which dies at `}`. `main`\'s `x` is 3.' },
      { q: 'Which declaration gives a variable **internal linkage**?', options: ['`static int count;` at file scope', '`static int count;` inside a function', '`extern int count;` inside a function', '`int count;` inside a function'], answer: 0,
        why: 'Only at file scope does `static` change linkage (to internal). Inside a function it changes storage duration, and the name has no linkage.',
        wrong: ['', 'A block-scope `static` has no linkage; it changes the storage duration.', 'A block-scope `extern` has external linkage: it refers to a global.', 'An ordinary local has no linkage.'] },
      { q: 'A `static` local variable has…', options: ['block scope and static storage duration', 'file scope and static storage duration', 'block scope and automatic storage duration', 'file scope and internal linkage'], answer: 0,
        why: 'Scope comes from where it is declared (inside a block); `static` gives it static storage duration. That is why it remembers values but cannot be named outside its function.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int total;

void add(int v)
{
    static int calls;
    calls++;
    total += v * calls;
}

int main(void)
{
    add(1);
    add(1);
    add(1);
    printf("%d\\n", total);
    return 0;
}
`, output: true, options: ['6', '3', '1', '0'], answer: 0,
        why: '`total` and `calls` both start at 0 (static storage, no initialiser). The calls add 1×1, 1×2 and 1×3: total 6.' },
      { q: 'Which names have **function scope** in C?', options: ['labels only', 'parameters', 'local variables declared at the top of the function', 'static locals'], answer: 0,
        why: 'Only labels have function scope: they can be used anywhere in the function, even before their definition. Parameters and locals have block scope.' },
      { q: 'What is the value of an automatic `int` declared without an initialiser, before anything is stored in it?', options: ['indeterminate: reading it is a bug', 'always 0', 'always the value from the previous call', '-1'], answer: 0,
        why: 'Only objects with static or thread storage duration are zero-initialised. An automatic object holds an indeterminate value; the bytes left in that stack slot may differ between runs and compilers.' },
      { q: 'File `a.c` contains `static int limit = 5;` and file `b.c` contains `int limit = 9;`. Both are linked into one program. What happens?', options: ['It links: they are two different objects; code in `a.c` sees 5, code in `b.c` sees 9', 'Link error: multiple definition of `limit`', 'Both files share one `limit`, whose value is unspecified', 'Compile error in `a.c`'], answer: 0,
        why: 'The `static` one has internal linkage, so it never reaches the linker as a shared name. Only `b.c`\'s `limit` has external linkage.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int g = 1;

void show(void)
{
    extern int g;
    printf("%d ", g);
}

int main(void)
{
    int g = 50;
    g++;
    show();
    printf("%d\\n", g);
    return 0;
}
`, output: true, options: ['1 51', '51 51', '50 51', '1 50'], answer: 0,
        why: '`main`\'s local `g` shadows the global only inside `main`. `show` declares `extern int g`, which refers to the file-scope `g` (1). Then `main` prints its own `g`, 51.' },
      { q: 'Why does `register int r; int *p = &r;` fail to compile?', options: ['taking the address of a `register` object is a constraint violation', 'registers have no address on any machine', '`register` variables are read-only', '`register` is not a C keyword'], answer: 0,
        why: 'Whether the compiler keeps `r` in a register is up to it; the language simply forbids `&` on a `register` object, so the compiler must diagnose it.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Layers', title: 'Modules with a private inside', text: 'Library source files make every helper and internal table `static`, and expose only the functions declared in the header. This is C\'s form of encapsulation.' },
      { icon: 'Hash', title: 'ID generators and caches', text: 'A `static` local counter hands out unique IDs; a `static` table caches results (like the Fibonacci exercise) for the life of the program.' },
      { icon: 'Settings', title: 'Configuration shared across files', text: 'A program defines `int verbose = 0;` once and declares `extern int verbose;` in a header so every file can check it.' },
      { icon: 'Workflow', title: 'Per-thread state', text: '`errno` is thread-local in every modern C library, so one thread\'s failing call never changes another thread\'s `errno`.' },
      { icon: 'Bug', title: 'Bugs from lifetime mistakes', text: 'Returning the address of a local, or keeping state in a `static` local of a function that becomes recursive or multi-threaded, are classic defects found in code review.' },
      { icon: 'Cpu', title: 'Embedded firmware', text: 'Microcontroller code keeps device state in file-scope `static` variables, initialised to zero before `main` by the start-up code.' },
    ] },
  ],
};
