import type { CatalogItem } from './types';

/** Library cards for searching, allocation, termination, environment, signals and non-local jumps. Wired in lib/catalog/functions.ts. */

// ───── appended to 'Program control' ─────
export const ADV_CONTROL_ITEMS: CatalogItem[] = [
  {
    slug: 'bsearch',
    name: 'bsearch',
    summary: 'Binary search in a **sorted** array of any type, using a comparison function you supply: about log₂ n comparisons instead of n.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void *bsearch(const void *key, const void *base, size_t n, size_t size, int (*cmp)(const void *, const void *))`'], ['Returns', 'a pointer to a matching element, or `NULL`'], ['Requires', 'the array sorted by the same comparison'], ['Cost', 'O(log n) comparisons']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Looking for a value by checking every element takes n steps. If the array is sorted, you can look at the middle element, decide which half must contain the key, and throw the other half away: 1,000,000 elements need at most 20 comparisons. The C library does not know your element type, so, like [[fn:qsort|qsort]], `bsearch` works on raw memory and calls **your** comparison function through a pointer ([[function-pointer-basics]], [[qsort-bsearch-comparators]]).' },
      { t: 'sub', text: 'The prototype, part by part' },
      { t: 'code', code: 'void *bsearch(const void *key, const void *base, size_t nmemb, size_t size,\n              int (*compar)(const void *, const void *));' },
      { t: 'table', head: ['Parameter', 'Meaning'], rows: [
        ['`key`', 'the address of the value to find (an object of the element type, or anything your comparator understands)'],
        ['`base`', 'the address of the first element of the sorted array'],
        ['`nmemb`', 'how many elements'],
        ['`size`', 'the size of one element: `sizeof base[0]`'],
        ['`compar`', 'called as `compar(key, element)`: return < 0 if the key comes before the element, 0 if it matches, > 0 if it comes after'],
        ['return', 'the address of **a** matching element (if several match, any of them), or `NULL`'],
      ] },
      { t: 'sub', text: 'How it searches' },
      { t: 'p', text: 'For the sorted array `{3, 8, 15, 23, 42, 57, 91}` and key 42:' },
      { t: 'table', head: ['Step', 'Range', 'Middle', 'compar(42, middle)', 'Decision'], rows: [
        ['1', '[0, 7)', 'index 3: 23', '> 0', 'key is to the right: range [4, 7)'],
        ['2', '[4, 7)', 'index 5: 57', '< 0', 'key is to the left: range [4, 5)'],
        ['3', '[4, 5)', 'index 4: 42', '0', 'found: return `&a[4]`'],
      ] },
      { t: 'p', text: 'The way the middle is chosen is up to the library; only the result is specified. The array element is found by address arithmetic: element i is at `(char *)base + i * size`, which is why `size` is needed.' },
      { t: 'example', id: 'functions/bsearch-1', title: 'Find numbers in a sorted array', explain: 'The comparator converts both `void *` arguments back to `const int *` and returns -1, 0 or 1 (it avoids `a - b`, which can overflow). For each number read, `bsearch` returns a pointer into `a`; subtracting `a` gives the index. 42 is at index 4, 3 at index 0, 91 at index 6, and 10 is not in the array, so `NULL` is returned.',
        code: `#include <stdio.h>
#include <stdlib.h>

static int cmp_int(const void *pa, const void *pb)
{
    int a = *(const int *)pa, b = *(const int *)pb;
    return (a > b) - (a < b);
}

int main(void)
{
    int a[] = { 3, 8, 15, 23, 42, 57, 91 };      /* must be sorted */
    size_t n = sizeof a / sizeof a[0];
    int key;
    while (scanf("%d", &key) == 1) {
        int *hit = bsearch(&key, a, n, sizeof a[0], cmp_int);
        if (hit != NULL)
            printf("%d found at index %td\\n", key, hit - a);
        else
            printf("%d not found\\n", key);
    }
    return 0;
}
`, stdin: '42 3 91 10\n', tryThis: ['Remove the sort order (swap 8 and 57) and search for 8: the result is no longer reliable.'] },
      { t: 'sub', text: 'Searching an array of structures by one field' },
      { t: 'p', text: 'The key does not have to be the same type as an element: the comparator decides how to compare them. Here the key is a plain `int` id and the elements are structures, sorted by `id` with `qsort` first, using a comparator that orders the same way.' },
      { t: 'example', id: 'functions/bsearch-2', title: 'qsort, then bsearch by id', explain: '`qsort` sorts the records by `id` (11, 23, 42, 57). `by_id_key` receives the key (an `int *`) as its first argument and an element (a `struct item *`) as its second, which is how `bsearch` calls it. 42 is `bolt`, 11 is `gear`, and 99 is absent.',
        code: `#include <stdio.h>
#include <stdlib.h>

struct item { int id; const char *name; };

static int by_id(const void *a, const void *b)            /* element vs element, for qsort */
{
    int x = ((const struct item *)a)->id, y = ((const struct item *)b)->id;
    return (x > y) - (x < y);
}

static int by_id_key(const void *key, const void *elem)   /* key vs element, for bsearch */
{
    int x = *(const int *)key, y = ((const struct item *)elem)->id;
    return (x > y) - (x < y);
}

int main(void)
{
    struct item stock[] = { {57, "nut"}, {11, "gear"}, {42, "bolt"}, {23, "washer"} };
    size_t n = sizeof stock / sizeof stock[0];
    qsort(stock, n, sizeof stock[0], by_id);

    int wanted[] = { 42, 11, 99 };
    for (int i = 0; i < 3; i++) {
        struct item *it = bsearch(&wanted[i], stock, n, sizeof stock[0], by_id_key);
        printf("id %d: %s\\n", wanted[i], it ? it->name : "(none)");
    }
    return 0;
}
` },
      { t: 'sub', text: 'qsort versus bsearch' },
      { t: 'table', head: ['', '[[fn:qsort|qsort]]', '`bsearch`'], rows: [
        ['Job', 'put the array in order', 'find one value in an ordered array'],
        ['Comparator receives', 'two elements', 'the key, then an element'],
        ['Changes the array', 'yes', 'no'],
        ['Returns', 'nothing', 'pointer to a match or `NULL`'],
        ['Cost', 'about n·log n comparisons (typical)', 'at most about log₂ n + 1 comparisons'],
      ] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Unsorted array**, or sorted by a different rule than the comparator: the result is wrong without any warning.',
        '**Passing the value instead of its address**: `bsearch(42, ...)` does not compile cleanly; use `int key = 42; bsearch(&key, ...)`.',
        '**Swapping the comparator arguments**: the key is always the first argument.',
        '**`return a - b;`** in a comparator: overflows for large values of opposite sign.',
      ] },
      { t: 'uses', items: [
        { icon: 'BookOpen', title: 'Lookup tables', text: 'Keyword tables, error-code names and unit conversions kept in a sorted constant array.' },
        { icon: 'Database', title: 'Sorted records', text: 'Load records once, `qsort` them by key, then answer many queries with `bsearch`.' },
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'Write the algorithm yourself in [[lesson:build-your-own]]; linear and binary search are compared in [[search-sort]].' },
    ],
  },
  {
    slug: 'aligned-alloc',
    name: 'aligned_alloc',
    summary: 'Allocates memory whose address is a multiple of a chosen alignment, for data that needs stricter alignment than `malloc` guarantees.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void *aligned_alloc(size_t alignment, size_t size)`'], ['Returns', 'the address, or `NULL`'], ['Free with', '`free`'], ['Since', 'C11']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:malloc-free|malloc]] returns memory suitably aligned for **any basic type**: on x86-64 that is 16 bytes (`_Alignof(max_align_t)`). Some data must start on a larger boundary: a structure declared with `_Alignas(64)` ([[kw:alignas]]), a buffer that a vector instruction loads in 32-byte pieces, or data placed so that each item starts its own cache line. `aligned_alloc` lets you ask for that alignment. See [[aligned-allocation]] for alignment in depth.' },
      { t: 'code', code: 'void *aligned_alloc(size_t alignment, size_t size);' },
      { t: 'list', items: [
        '`alignment`: a power of two that the implementation supports (for example 16, 32, 64, 4096).',
        '`size`: number of bytes. Since C17 (DR 460) any size is accepted; C11 required it to be a multiple of `alignment`, so writing it that way is the portable choice.',
        'Return value: an address that is a multiple of `alignment`, or `NULL` if the request cannot be met. The bytes are not initialised.',
        'Release the memory with `free`, like any other allocation. `realloc` does not preserve the stronger alignment.',
      ] },
      { t: 'example', id: 'functions/aligned-alloc-1', title: 'Ask for a 64-byte boundary', explain: '`aligned_alloc(64, 256)` returns an address that is a multiple of 64, so `address % 64` is 0. The `uintptr_t` conversion is only used to inspect the address. The size, 256, is a multiple of the alignment, which is the portable form. `_Alignof(max_align_t)` shows what plain `malloc` guarantees on this platform.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <stddef.h>
#include <stdint.h>

int main(void)
{
    double *v = aligned_alloc(64, 256);        /* 32 doubles on a 64-byte boundary */
    if (v == NULL)
        return 1;
    for (int i = 0; i < 32; i++)
        v[i] = i * 0.5;
    printf("address %% 64 = %ju\\n", (uintmax_t)((uintptr_t)v % 64));
    printf("v[31] = %.1f\\n", v[31]);
    printf("malloc guarantees %zu-byte alignment here\\n", _Alignof(max_align_t));
    free(v);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'An alignment that is not a power of two: the call fails and returns `NULL` (or, in C11, was undefined).',
        'A size that is not a multiple of the alignment on C11 libraries.',
        'Assuming `realloc` keeps the alignment.',
        'Overflow in the size calculation: `aligned_alloc(64, n * sizeof *v)` needs the same check as `malloc` ([[allocation-overflow]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:malloc-free|malloc, free]]; [[kw:alignas]]; [[kw:alignof]]; [[struct-padding]].' },
    ],
  },
  {
    slug: 'getenv',
    name: 'getenv',
    summary: 'Looks up a variable in the environment the program was started with and returns its text, or `NULL` if it is not set.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`char *getenv(const char *name)`'], ['Returns', 'pointer to the value, or `NULL`'], ['Do not', 'modify or free the result']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'A program often needs a setting that should not be hard-coded and is not worth a command-line option: a home directory, a preferred language, a debug switch. The environment that starts a C program can provide named strings. `getenv` is the standard way to read them. Standard C defines only reading; setting variables is not part of ISO C.' },
      { t: 'code', code: 'char *getenv(const char *name);' },
      { t: 'list', items: [
        '`name`: the variable name, e.g. `"HOME"`.',
        'Return value: a pointer to the value string, or `NULL` if there is no such variable. The string belongs to the implementation: do not change it or `free` it, and a later `getenv` call may overwrite it, so copy it if you need it later.',
      ] },
      { t: 'example', id: 'functions/getenv-1', title: 'Read a setting with a default', explain: '`APP_GREETING` is not set when this example runs, so `getenv` returns `NULL` and the program uses its default instead of dereferencing a null pointer. `PATH` is normally set, so its pointer is not `NULL`; the program prints only whether it exists, because the value differs from machine to machine.',
        code: `#include <stdio.h>
#include <stdlib.h>

static const char *setting(const char *name, const char *fallback)
{
    const char *v = getenv(name);
    return v != NULL ? v : fallback;
}

int main(void)
{
    printf("greeting: %s\\n", setting("APP_GREETING", "hello"));
    printf("PATH is %s\\n", getenv("PATH") != NULL ? "set" : "not set");
    return 0;
}
`, tryThis: ['In a terminal run `APP_GREETING=hi ./prog`.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Not checking for `NULL`: `strlen(getenv("X"))` crashes when `X` is unset.',
        'Keeping the pointer across other `getenv` calls, or writing into it.',
        'Trusting the value: environment variables come from outside the program and must be validated like user input.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[command-line-args]] are the other standard way to pass settings to a program.' },
    ],
  },
  {
    slug: 'system',
    name: 'system',
    summary: 'Passes a command string to the host environment\'s command processor, if there is one. What the string means is entirely implementation-defined.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`int system(const char *command)`'], ['`system(NULL)`', 'non-zero if a command processor exists'], ['Portability', 'low: the commands differ between systems']],
    body: [
      { t: 'sub', text: 'What standard C promises' },
      { t: 'p', text: 'Very little, deliberately. `system(NULL)` tells you whether a command processor is available (non-zero) or not (zero). `system(cmd)` hands `cmd` to that processor; what the command does, and what the return value means, is **implementation-defined**. A freestanding or embedded environment may have no command processor at all ([[hosted-freestanding]]).' },
      { t: 'code', code: 'int system(const char *string);' },
      { t: 'example', id: 'functions/system-1', title: 'Is there a command processor?', explain: 'Only the portable question is asked: `system(NULL)` returns non-zero on a normal hosted system, so the program prints `available`. It runs no command, so it behaves the same everywhere that has a command processor.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    if (system(NULL) != 0)
        printf("command processor: available\\n");
    else
        printf("command processor: not available\\n");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Building the command from user input: text such as `; rm` changes the meaning of the command. Never pass untrusted text.',
        'Using `system` to do something the C library can do directly (copy a file, list a directory you could read with your own code): the result is slower and not portable.',
        'Treating the return value as the command\'s exit status everywhere: its meaning is implementation-defined.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:getenv|getenv]]; [[fn:exit-atexit|exit]].' },
    ],
  },
  {
    slug: 'quick-exit',
    name: 'quick_exit, at_quick_exit',
    summary: 'End the program after running only the handlers registered with `at_quick_exit`; streams are not flushed and `atexit` handlers do not run.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`_Noreturn void quick_exit(int status)`'], ['Handlers', '`int at_quick_exit(void (*f)(void))`, at least 32'], ['Since', 'C11']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:exit-atexit|exit]] does a full, orderly shutdown: it calls every `atexit` handler, flushes and closes every stream, removes `tmpfile` files. Sometimes that is too much or unsafe, for example when part of the program is in an inconsistent state and a cleanup handler would touch it. `quick_exit` runs a **separate**, smaller list of handlers, registered with `at_quick_exit`, and then ends the program as `_Exit` does ([[fn:underscore-exit]]).' },
      { t: 'code', code: 'int at_quick_exit(void (*func)(void));\n_Noreturn void quick_exit(int status);' },
      { t: 'list', items: [
        '`func`: a function with no parameters and no result. Handlers run in **reverse** order of registration. The return value of `at_quick_exit` is 0 on success.',
        '`status`: the exit status, as for `exit`.',
        '`quick_exit` never returns ([[kw:noreturn]]). It does **not** flush streams: output still in a buffer may be lost.',
      ] },
      { t: 'example', id: 'functions/quick-exit-1', title: 'Which handlers run?', explain: 'Two handlers are registered for `quick_exit` and one for `exit`. `quick_exit(0)` runs the quick handlers in reverse order (`second`, then `first`) and never calls `atexit_handler`. Each handler calls `fflush(stdout)` itself, because `quick_exit` does not flush streams; without that, the text could be lost in the buffer. The last `printf` in `main` is never reached.',
        code: `#include <stdio.h>
#include <stdlib.h>

static void first(void)          { printf("quick handler: first\\n");  fflush(stdout); }
static void second(void)         { printf("quick handler: second\\n"); fflush(stdout); }
static void atexit_handler(void) { printf("atexit handler\\n");        fflush(stdout); }

int main(void)
{
    at_quick_exit(first);
    at_quick_exit(second);
    atexit(atexit_handler);
    printf("calling quick_exit\\n");
    fflush(stdout);
    quick_exit(0);
    printf("never printed\\n");
}
` },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: 'The full comparison of the ways to end a program is on the [[fn:underscore-exit|_Exit]] card.' },
    ],
  },
  {
    slug: 'underscore-exit',
    name: '_Exit',
    summary: 'Ends the program immediately with a status: no handlers, and whether streams are flushed is implementation-defined.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`_Noreturn void _Exit(int status)`'], ['Runs handlers', 'none'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'When the program must stop **now**, without running any more of its own code: after a fatal error detected in a cleanup handler, or in a signal handler, where calling `exit` is not allowed ([[fn:signal-raise]]). `_Exit` reports the status to the environment and ends the program without calling `atexit` or `at_quick_exit` handlers. Whether open streams are flushed is implementation-defined, so unflushed output may be lost.' },
      { t: 'code', code: '_Noreturn void _Exit(int status);' },
      { t: 'example', id: 'functions/underscore-exit-1', title: 'Buffered output can be lost', explain: '`stdout` is given a full buffer, so the second `printf` stays in it. `_Exit(3)` ends the program without flushing on glibc, so only the line that was flushed explicitly appears, and the `atexit` handler does not run. The exit status is 3: the run is recorded as ending with status 3.',
        code: `#include <stdio.h>
#include <stdlib.h>

static void bye(void) { printf("atexit handler\\n"); }

int main(void)
{
    static char buf[256];
    setvbuf(stdout, buf, _IOFBF, sizeof buf);
    atexit(bye);
    printf("flushed line\\n");
    fflush(stdout);
    printf("this line is still in the buffer\\n");
    _Exit(3);
}
` },
      { t: 'sub', text: 'exit versus quick_exit versus _Exit versus abort' },
      { t: 'table', head: ['', '`return` from `main` / `exit`', '`quick_exit`', '`_Exit`', '`abort`'], rows: [
        ['Handlers run', '`atexit`, reverse order', '`at_quick_exit`, reverse order', 'none', 'none'],
        ['Streams flushed and closed', 'yes', 'no', 'implementation-defined', 'implementation-defined'],
        ['`tmpfile` files removed', 'yes', 'no', 'implementation-defined', 'implementation-defined'],
        ['Exit status', 'the argument', 'the argument', 'the argument', '"unsuccessful termination", via `SIGABRT`'],
        ['Use for', 'normal endings', 'fast shutdown with chosen cleanup', 'stop immediately (e.g. in a signal handler)', 'a detected bug or corruption'],
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:exit-atexit|exit, atexit]]; [[fn:quick-exit|quick_exit]]; [[fn:abort|abort]]; [[exit-status]].' },
    ],
  },
  {
    slug: 'signal-raise',
    name: 'signal, raise',
    summary: 'Install a function to be called when a signal (an asynchronous event such as an interrupt) is delivered, and send a signal to the program yourself.',
    facts: [['Header', '[[hdr:signal-h]]'], ['Signature', '`void (*signal(int sig, void (*handler)(int)))(int)`'], ['Returns', 'the previous handler, or `SIG_ERR`'], ['Handler may', 'set a `volatile sig_atomic_t` flag, call `_Exit`, `abort`, `quick_exit`, `signal`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Some events do not arrive as the result of a function call: the user presses Ctrl+C, or an arithmetic error occurs. Standard C models them as **signals**, identified by numbers with macro names. A program can choose what happens when each arrives: the default action (usually ending the program), ignoring it, or calling a function of its own, the **handler**.' },
      { t: 'table', head: ['Signal', 'Meaning in the C standard'], rows: [
        ['`SIGABRT`', 'abnormal termination, e.g. from [[fn:abort|abort]]'],
        ['`SIGFPE`', 'an erroneous arithmetic operation, such as integer division by zero'],
        ['`SIGILL`', 'an invalid instruction'],
        ['`SIGINT`', 'an interactive attention request (often Ctrl+C)'],
        ['`SIGSEGV`', 'an invalid access to storage'],
        ['`SIGTERM`', 'a termination request sent to the program'],
      ] },
      { t: 'sub', text: 'The prototypes' },
      { t: 'p', text: 'The declaration of `signal` is the classic hard one to read ([[declarator-reading]]): `signal` is a function taking an `int` and a pointer to a function `void (int)`, returning a pointer to a function `void (int)`. With a typedef it becomes clear:' },
      { t: 'code', code: 'typedef void (*handler_t)(int);\nhandler_t signal(int sig, handler_t handler);   /* same as the real declaration */\nint raise(int sig);' },
      { t: 'list', items: [
        '`sig`: the signal number (`SIGINT`, ...).',
        '`handler`: your function, or `SIG_DFL` (default action) or `SIG_IGN` (ignore).',
        'Return value of `signal`: the previous handler, or `SIG_ERR` on failure.',
        '`raise(sig)` delivers `sig` to the program itself and returns 0 on success.',
      ] },
      { t: 'sub', text: 'What a handler may do' },
      { t: 'p', text: 'A handler can run between any two operations of the main program, even in the middle of `printf` updating a buffer. So the standard restricts it severely: for a signal that did not come from `raise` or `abort`, the handler may only assign to an object of type `volatile sig_atomic_t` (or a lock-free atomic), and call `abort`, `_Exit`, `quick_exit` or `signal` for the same signal. Calling `printf` or `malloc` from such a handler is undefined behaviour. The usual design is: set a flag, return, and let the main loop act on the flag.' },
      { t: 'example', id: 'functions/signal-raise-1', title: 'A handler that only sets a flag', explain: 'The handler stores the signal number in a `volatile sig_atomic_t` and returns; the main code prints. `raise(SIGINT)` delivers the signal synchronously, so after it returns the flag is set and the program reports it. Signal numbers are implementation-defined, so the output compares with `SIGINT` instead of printing the number. The second part sets `SIG_IGN`: raising `SIGINT` again is ignored and the program continues.',
        code: `#include <stdio.h>
#include <signal.h>

static volatile sig_atomic_t got_signal = 0;

static void on_signal(int sig)
{
    got_signal = sig;          /* the only kind of work allowed here */
}

int main(void)
{
    if (signal(SIGINT, on_signal) == SIG_ERR)
        return 1;
    printf("raising SIGINT\\n");
    raise(SIGINT);
    if (got_signal == SIGINT)
        printf("the handler ran for SIGINT\\n");

    signal(SIGINT, SIG_IGN);
    raise(SIGINT);
    printf("SIGINT ignored, still running\\n");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Calling `printf`, `malloc` or `exit` in a handler for an asynchronous signal.',
        'A plain `int` flag: without `volatile sig_atomic_t` the compiler may keep it in a register and never see the change.',
        'Returning from a handler for `SIGFPE`, `SIGILL` or `SIGSEGV` caused by a computation: the behaviour is undefined.',
        'Assuming a handler stays installed: on some implementations it is reset to `SIG_DFL` when the signal arrives.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:abort|abort]]; [[fn:underscore-exit|_Exit]]; [[kw:volatile]]; [[function-pointer-basics]].' },
    ],
  },
  {
    slug: 'setjmp-longjmp',
    name: 'setjmp, longjmp',
    summary: 'Save the calling environment with `setjmp`, and later jump back to it from a deeper function with `longjmp`: a non-local `goto` used for error recovery.',
    facts: [['Header', '[[hdr:setjmp-h]]'], ['Signature', '`int setjmp(jmp_buf env)`, `_Noreturn void longjmp(jmp_buf env, int val)`'], ['setjmp returns', '0 directly; `val` (never 0) after a `longjmp`'], ['Since', 'C89']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'An error found five calls deep normally has to be passed back through every caller by return values. `setjmp` and `longjmp` let a program jump from the deep function straight back to a chosen point higher up, abandoning the calls in between. C has no exceptions; this is the closest standard mechanism. It is also easy to misuse, so it is kept for specific cases such as a parser abandoning malformed input.' },
      { t: 'code', code: 'int setjmp(jmp_buf env);                    /* a macro */\n_Noreturn void longjmp(jmp_buf env, int val);' },
      { t: 'table', head: ['Step', 'What happens'], rows: [
        ['1', '`if (setjmp(env) == 0)`: `setjmp` saves the environment in `env` and returns **0**: the normal path runs.'],
        ['2', 'Deep inside, `longjmp(env, 2)` is called.'],
        ['3', 'Execution continues as if that same `setjmp` had just returned **2**: the error path runs. The functions between are abandoned; their local variables are gone.'],
      ] },
      { t: 'example', id: 'functions/setjmp-longjmp-1', title: 'Abandon a computation on bad input', explain: 'For `8 4 2` every division works: `setjmp` returned 0 and the result 1 is printed. For `8 0 2` the second division finds a zero divisor and calls `longjmp(on_error, 1)`; control reappears at `setjmp`, which now returns 1, and the error message is printed. `count` is `volatile` because it is changed between `setjmp` and `longjmp` in the function that called `setjmp`: without `volatile` its value after the jump would be indeterminate.',
        code: `#include <stdio.h>
#include <setjmp.h>

static jmp_buf on_error;

static int checked_div(int a, int b)
{
    if (b == 0)
        longjmp(on_error, 1);           /* jump back to setjmp, which returns 1 */
    return a / b;
}

static int chain(const int *v, int n)
{
    int r = v[0];
    for (int i = 1; i < n; i++)
        r = checked_div(r, v[i]);
    return r;
}

int main(void)
{
    int tests[2][3] = { {8, 4, 2}, {8, 0, 2} };
    for (int t = 0; t < 2; t++) {
        volatile int count = t + 1;
        if (setjmp(on_error) == 0)
            printf("test %d: result %d\\n", count, chain(tests[t], 3));
        else
            printf("test %d: division by zero, computation abandoned\\n", count);
    }
    return 0;
}
` },
      { t: 'sub', text: 'Rules that matter' },
      { t: 'list', items: [
        '`setjmp` may appear only in simple contexts: the whole condition of an `if`, `switch` or loop, compared with an integer constant, or a statement on its own.',
        'The function that called `setjmp` must still be running when `longjmp` is called: jumping into a function that has returned is undefined behaviour.',
        'Non-`volatile` local variables of that function that were changed after `setjmp` have indeterminate values after the jump.',
        '`longjmp(env, 0)` makes `setjmp` return 1, because 0 means "first return".',
        'Resources are not released: memory allocated or files opened in the abandoned calls leak unless you track them.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[kw:goto]] jumps only inside one function; [[kw:volatile]]; [[call-stack]].' },
    ],
  },
];

// ───── appended to 'Maths' ─────
export const ADV_MATH_ITEMS: CatalogItem[] = [
  {
    slug: 'div-ldiv-lldiv',
    name: 'div, ldiv, lldiv, labs',
    summary: 'Compute quotient and remainder of an integer division in one call, returned together in a structure; `labs` is `abs` for `long`.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`div_t div(int numer, int denom)`'], ['Returns', '`div_t { int quot; int rem; }`'], ['Rounding', 'towards zero, like `/` and `%`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Converting seconds to minutes and seconds needs both `n / 60` and `n % 60`. Before C99 the rounding of `/` for negative operands was implementation-defined, and `div` was the one way to get a guaranteed result. Since C99 `/` always truncates towards zero ([[integer-division]]), so `div` mainly documents intent and returns both parts at once.' },
      { t: 'code', code: 'div_t   div(int numer, int denom);\nldiv_t  ldiv(long numer, long denom);\nlldiv_t lldiv(long long numer, long long denom);\nlong    labs(long j);' },
      { t: 'list', items: [
        'The result structure has members `quot` and `rem` (their order inside the structure is not specified, so always use the names).',
        '`quot * denom + rem == numer` always holds when the result is representable.',
        'Division by zero, or a quotient that does not fit (`INT_MIN / -1`), is undefined behaviour, exactly as with `/` ([[division-by-zero]]).',
        '`labs` and `llabs` ([[fn:abs-llabs]]) return the absolute value; `labs(LONG_MIN)` is undefined.',
      ] },
      { t: 'example', id: 'functions/div-ldiv-lldiv-1', title: 'Quotient and remainder together', explain: '`div(7384, 60)` gives quot 123 and rem 4: 123 minutes 4 seconds. For `-7 / 2` the quotient is truncated towards zero to -3, so the remainder is -1 (because -3 × 2 + -1 = -7). `lldiv` works the same for `long long`: 10¹² bytes are 976,562,500 KiB exactly. `labs(-5L)` is 5.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    div_t t = div(7384, 60);
    printf("7384 s = %d min %d s\\n", t.quot, t.rem);

    div_t n = div(-7, 2);
    printf("-7 / 2: quot %d, rem %d\\n", n.quot, n.rem);

    lldiv_t b = lldiv(1000000000000LL, 1024);
    printf("1e12 bytes = %lld KiB + %lld bytes\\n", b.quot, b.rem);
    printf("labs(-5L) = %ld\\n", labs(-5L));
    return 0;
}
` },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[op:mul-div]], [[op:remainder]], [[fn:abs-llabs|abs, llabs]].' },
    ],
  },
  {
    slug: 'rand-srand',
    name: 'rand, srand',
    summary: 'A simple pseudo-random number generator: `rand()` returns numbers from 0 to `RAND_MAX`; `srand(seed)` chooses where the sequence starts.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`int rand(void)`, `void srand(unsigned seed)`'], ['Range', '0 to `RAND_MAX` (at least 32767)'], ['Not for', 'passwords, keys or anything security-related']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Games, simulations and tests need numbers that look random. A computer program is deterministic, so `rand` produces a **pseudo-random** sequence: each number is computed from an internal state, and the state is updated. `srand(seed)` sets the starting state. The same seed always gives the same sequence on the same implementation, which is useful for repeatable tests. Without any `srand` call, the program behaves as if `srand(1)` had been called.' },
      { t: 'code', code: 'int  rand(void);\nvoid srand(unsigned int seed);' },
      { t: 'list', items: [
        '`rand()`: returns an `int` in the range 0 to `RAND_MAX`. `RAND_MAX` is at least 32767; on glibc it is 2147483647.',
        '`srand(seed)`: restarts the sequence. A common choice is `srand((unsigned)time(NULL))`, so each run is different.',
        'The algorithm is not specified, so the same seed gives **different** sequences on different libraries.',
      ] },
      { t: 'sub', text: 'Getting a number in a range' },
      { t: 'p', text: '`rand() % 6 + 1` is the classic dice roll. It is slightly biased whenever `RAND_MAX + 1` is not a multiple of 6: the smallest values appear a little more often. Rejecting the incomplete last block of values removes the bias.' },
      { t: 'example', id: 'functions/rand-srand-1', title: 'Same seed, same sequence; a fair range', explain: 'Seeding twice with 42 reproduces the same three numbers, so `same sequence: yes` (the values themselves depend on the C library and are not printed). `roll` throws away values at or above `limit`, the largest multiple of 6 not exceeding `RAND_MAX + 1`, so each face is equally likely. After 60000 rolls every face appears about 10000 times; the check prints only whether each count is within 5% of that, which holds for any reasonable generator.',
        code: `#include <stdio.h>
#include <stdlib.h>

static int roll(void)                     /* 1..6 without modulo bias */
{
    unsigned long limit = ((unsigned long)RAND_MAX + 1) / 6 * 6;
    unsigned long r;
    do
        r = (unsigned long)rand();
    while (r >= limit);
    return (int)(r % 6) + 1;
}

int main(void)
{
    int a[3], b[3];
    srand(42);
    for (int i = 0; i < 3; i++) a[i] = rand();
    srand(42);
    for (int i = 0; i < 3; i++) b[i] = rand();
    printf("same sequence: %s\\n", a[0] == b[0] && a[1] == b[1] && a[2] == b[2] ? "yes" : "no");
    printf("RAND_MAX >= 32767: %s\\n", RAND_MAX >= 32767 ? "yes" : "no");

    int count[7] = {0};
    for (int i = 0; i < 60000; i++)
        count[roll()]++;
    for (int f = 1; f <= 6; f++)
        printf("face %d: within 5%% of 10000: %s\\n", f, count[f] > 9500 && count[f] < 10500 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Print the counts themselves, then change the seed and see them change.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Calling `srand(time(NULL))` before **every** `rand()`: within the same second the seed is the same, so the "random" number repeats.',
        'Using `rand` for security: its sequence can be predicted from a few outputs.',
        '`rand() / RAND_MAX` in integer arithmetic: almost always 0. Use `rand() / (RAND_MAX + 1.0)` for a `double` in [0, 1).',
        'Expecting the same numbers on another compiler or operating system from the same seed.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:time-functions|time]] for a seed; [[fn:qsort|qsort]] if you want to shuffle by sorting on random keys (a Fisher-Yates shuffle is better).' },
    ],
  },
  {
    slug: 'fenv-functions',
    name: 'feclearexcept, fetestexcept, fegetround, fesetround',
    summary: 'Inspect and control the floating-point environment: the exception flags raised by operations (division by zero, overflow, inexact…) and the rounding direction.',
    facts: [['Header', '[[hdr:fenv-h]]'], ['Signature', '`int fetestexcept(int excepts)`'], ['Flags', '`FE_DIVBYZERO`, `FE_INEXACT`, `FE_INVALID`, `FE_OVERFLOW`, `FE_UNDERFLOW`'], ['Rounding', '`FE_TONEAREST`, `FE_UPWARD`, `FE_DOWNWARD`, `FE_TOWARDZERO`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Floating-point operations do not stop the program on errors: `1.0 / 0.0` gives infinity and `sqrt(-1.0)` gives NaN ([[inf-nan]]). The hardware records what happened in **status flags** that stay set until cleared. `<fenv.h>` gives standard access to those flags and to the **rounding mode** used when a result is not exactly representable ([[ieee754]]). Each `FE_` macro is defined only if the implementation supports it.' },
      { t: 'code', code: 'int feclearexcept(int excepts);\nint fetestexcept(int excepts);\nint feraiseexcept(int excepts);\nint fegetround(void);\nint fesetround(int round);' },
      { t: 'list', items: [
        '`excepts`: a bitwise OR of `FE_` flags, or `FE_ALL_EXCEPT`.',
        '`feclearexcept` clears the flags and returns 0 on success; `fetestexcept` returns the subset that is currently set; `feraiseexcept` sets them as if an operation had raised them.',
        '`fesetround(mode)` returns 0 on success; `fegetround()` returns the current mode.',
        'Code that tests flags or changes the rounding mode should be compiled with `#pragma STDC FENV_ACCESS ON`; gcc does not implement this pragma and ignores it (with a warning under `-Wall`), so on gcc keep the operations in variables marked `volatile` so they are not computed at compile time.',
      ] },
      { t: 'example', id: 'functions/fenv-functions-1', title: 'Which flags did an operation raise?', explain: 'The operands are `volatile`, so the divisions happen at run time. `1.0 / 0.0` raises `FE_DIVBYZERO`; `1.0 / 3.0` is not exactly representable and raises `FE_INEXACT`. Rounding the same quotient upward and downward gives two neighbouring `double` values, so the last digits printed with `%.20f` differ: 0.33333333333333337035 and 0.33333333333333331482.',
        code: `#include <stdio.h>
#include <fenv.h>

int main(void)
{
    volatile double one = 1.0, zero = 0.0, three = 3.0;
    volatile double r;

    feclearexcept(FE_ALL_EXCEPT);
    r = one / zero;
    printf("1/0  -> divbyzero %s, inexact %s\\n",
           fetestexcept(FE_DIVBYZERO) ? "set" : "clear", fetestexcept(FE_INEXACT) ? "set" : "clear");

    feclearexcept(FE_ALL_EXCEPT);
    r = one / three;
    printf("1/3  -> divbyzero %s, inexact %s\\n",
           fetestexcept(FE_DIVBYZERO) ? "set" : "clear", fetestexcept(FE_INEXACT) ? "set" : "clear");

    int old = fegetround();
    fesetround(FE_UPWARD);
    r = one / three;
    printf("upward  : %.20f\\n", r);
    fesetround(FE_DOWNWARD);
    r = one / three;
    printf("downward: %.20f\\n", r);
    fesetround(old);
    printf("restored to nearest: %s\\n", fegetround() == FE_TONEAREST ? "yes" : "no");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Testing flags without clearing them first: they are "sticky" and remember earlier operations.',
        'Leaving a changed rounding mode in place for library functions that expect round-to-nearest.',
        'Expecting compile-time constants to raise flags: `1.0 / 0.0` written with literals is folded by the compiler.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:isnan|isnan]]; [[float-precision]]; [[hdr:fenv-h]].' },
    ],
  },
];
