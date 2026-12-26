import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'dynamic-memory',
  group: 'User-defined types and dynamic memory',
  title: 'Dynamic memory',
  icon: 'Database',
  color: '#5c940d',
  tagline: 'The heap: malloc, calloc, realloc and free; growing arrays; ownership; and the leaks, double frees and use-after-free bugs to avoid.',
  minutes: 70,
  keyPoints: [
    'A program\'s memory has regions with different lifetimes: code and constants, static data (whole run), the stack (one function call) and the **heap** (from `malloc` until `free`).',
    '`malloc(n)` returns a pointer to `n` uninitialised bytes, or `NULL` if it fails; `calloc(count, size)` returns zeroed memory; `realloc(p, n)` resizes a block, possibly moving it.',
    'Always compute sizes from the pointer: `p = malloc(count * sizeof *p);` and check the result for `NULL`.',
    'Every block must be freed exactly once, with `free(p)`, when it is no longer needed. Afterwards `p` is dangling: set it to `NULL`.',
    'Bugs: **leak** (never freed), **double free**, **use after free**, out-of-bounds on a heap block, and `p = realloc(p, n)` losing the block on failure.',
    'Decide who **owns** each block (who must free it) and document it: in the function\'s comment, its name (`create_…` / `destroy_…`) or its interface.',
  ],
  blocks: [
    { t: 'p', text: 'All the variables so far had a size fixed when the program was written and a lifetime fixed by where they were declared: a local lives for one call, a global for the whole run. Many programs need memory whose **size is only known at run time** (how many lines does this file have?) or whose **lifetime does not match a function call** (a record created in one function and used long after it returns). For both, C provides **dynamic memory**, allocated on request from the **heap**.' },
    { t: 'p', text: 'The basic calls are summarised on the reference card [[fn:malloc-free]]. This lesson explains how to use them correctly, because the language gives no protection: it is entirely up to the program to free each block once, at the right time, and never to touch it afterwards.' },
    { t: 'note', tone: 'info', title: 'Watching the heap', text: 'In these traces a heap block appears under **Watched expressions**: gdb evaluates an expression such as `*nums@n` (the `n` elements starting where `nums` points) at each step. Heap addresses like `0x5555555592a0` come from the recorded run.' },

    /* ───────────────────────── regions ───────────────────────── */
    { t: 'h', slug: 'where-memory-comes-from', text: 'Where memory comes from: stack, heap and static data', id: 'memory-regions' },
    { t: 'table', head: ['Region', 'Holds', 'Created', 'Destroyed', 'Size limit'], rows: [
      ['text (code)', 'machine instructions, string literals and other constants', 'when the program loads', 'at exit', 'fixed'],
      ['static data (`.data`, `.bss`)', 'globals and `static` variables', 'before `main`', 'at exit', 'fixed at link time'],
      ['stack', 'parameters, local variables, return addresses ([[call-stack]])', 'on function call', 'on return, automatically', 'small: 8 MiB by default on Linux'],
      ['heap', 'blocks from `malloc`, `calloc`, `realloc`', 'when you call them', 'when you call `free`', 'large: limited by available memory'],
    ] },
    { t: 'example', id: 'dynmem-regions-1', title: 'One variable from each region', explain: 'The addresses show the regions far apart: code and static data low, the heap above them, the stack near the top of the address space. Exact values change from run to run (address space layout randomisation), the order usually does not.',
      code: `#include <stdio.h>
#include <stdlib.h>

int global_counter = 1;          /* static data */

int main(void)
{
    static int calls;             /* static data (.bss, zero) */
    int local = 2;                /* stack */
    int *heap = malloc(sizeof *heap);   /* heap */
    if (heap == NULL)
        return 1;
    *heap = 3;
    printf("code   main            %p\\n", (void *)main);
    printf("static global_counter  %p\\n", (void *)&global_counter);
    printf("static calls           %p\\n", (void *)&calls);
    printf("heap   *heap           %p\\n", (void *)heap);
    printf("stack  local           %p\\n", (void *)&local);
    free(heap);
    return 0;
}` },

    /* ───────────────────────── malloc / free ───────────────────────── */
    { t: 'h', slug: 'malloc-and-free', text: 'malloc and free', id: 'malloc-free-usage' },
    { t: 'code', code: `int *a = malloc(n * sizeof *a);   /* n ints */
if (a == NULL) {
    /* out of memory: report and recover or stop */
}
/* ... use a[0] .. a[n-1] ... */
free(a);
a = NULL;`, caption: 'The pattern' },
    { t: 'list', items: [
      '`malloc` takes a size in **bytes** and returns `void *`, which converts to any object pointer type without a cast in C ([[void-pointers]]).',
      'Write the size as `count * sizeof *p`: it stays correct if the type of `p` changes. For very large counts, check that the multiplication cannot overflow, or use `calloc`, which checks.',
      'The contents are **uninitialised**: like a local variable, the block holds whatever was there before.',
      '`malloc` can fail and return `NULL`. Check every time; dereferencing `NULL` crashes ([[null-pointer]]).',
      '`free(p)` gives the block back. `p` must be exactly a pointer that `malloc`, `calloc` or `realloc` returned, not freed already; `free(NULL)` does nothing.',
    ] },
    { t: 'trace', id: 'dynmem-trace-malloc', title: 'An array whose size comes from the input', stdin: '4\n7 3 9 5\n', watch: ['*nums@n'],
      explain: '`n` is read first, then exactly `n` ints are allocated. The watched expression `*nums@n` shows the heap block filling up, starting with garbage values. After `free`, `nums` is set to `NULL`.',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int n = 0;
    int *nums = NULL;
    if (scanf("%d", &n) != 1 || n <= 0)
        return 1;
    nums = malloc((size_t)n * sizeof *nums);
    if (nums == NULL)
        return 1;
    for (int i = 0; i < n; i++)
        scanf("%d", &nums[i]);
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += nums[i];
    printf("sum of %d numbers: %ld\\n", n, sum);
    free(nums);
    nums = NULL;
    return 0;
}` },

    /* ───────────────────────── calloc / realloc ───────────────────────── */
    { t: 'visual', name: 'heapLab', preset: 'basics' },
    { t: 'h', slug: 'calloc-and-realloc', text: 'calloc and realloc', id: 'calloc-realloc' },
    { t: 'table', head: ['Call', 'Does', 'Notes'], rows: [
      ['`calloc(count, size)`', 'allocates `count × size` bytes, all zero', 'checks the multiplication for overflow'],
      ['`realloc(p, n)`', 'resizes the block to `n` bytes, keeping the old contents up to the smaller size', 'may **move** the block: the old pointer becomes invalid'],
      ['`realloc(NULL, n)`', 'same as `malloc(n)`', 'convenient for "start empty, grow"'],
    ] },
    { t: 'p', text: 'If `realloc` fails it returns `NULL` and leaves the old block untouched. So `p = realloc(p, n);` is a bug: on failure, the only pointer to the old block is overwritten and the block leaks. Assign to a temporary first.' },
    { t: 'code', code: `int *tmp = realloc(p, new_count * sizeof *p);
if (tmp == NULL) {
    /* p is still valid; handle the error */
} else {
    p = tmp;
}` },
    { t: 'sub', text: 'A growing array' },
    { t: 'p', text: 'The most common use of `realloc` is an array that grows as data arrives: keep a count and a capacity, and when they meet, **double** the capacity. Doubling keeps the total copying proportional to the number of elements, so adding an element takes constant time on average.' },
    { t: 'trace', id: 'dynmem-trace-grow', title: 'A vector that doubles its capacity', stdin: '5 8 13 21 34 55\n', watch: ['*data@count', 'data'], max: 250,
      explain: 'Capacity goes 1 → 2 → 4 → 8. In this recorded run glibc had room to grow the small block in place, so `data` keeps the same address; when there is no room, `realloc` copies the contents to a new block and frees the old one, which is why only the pointer it returns may be used afterwards.',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int *data = NULL;
    size_t count = 0, capacity = 0;
    int x;
    while (scanf("%d", &x) == 1) {
        if (count == capacity) {
            size_t new_cap = capacity ? capacity * 2 : 1;
            int *tmp = realloc(data, new_cap * sizeof *data);
            if (tmp == NULL) {
                free(data);
                return 1;
            }
            data = tmp;
            capacity = new_cap;
        }
        data[count++] = x;
    }
    printf("%zu values, capacity %zu, last %d\\n", count, capacity, count ? data[count - 1] : 0);
    free(data);
    return 0;
}` },
    { t: 'exercise', id: 'dynmem-ex-reverse', kind: 'write', title: 'Reverse any number of lines',
      task: 'Read numbers until the input ends (there may be any number of them), store them in a dynamically grown array, then print them in reverse order, one per line. Free the memory before returning.',
      starter: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    long *v = NULL;
    size_t n = 0, cap = 0;
    long x;
    /* read with scanf("%ld", &x), growing v with realloc */
    /* print in reverse, then free */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    long *v = NULL;
    size_t n = 0, cap = 0;
    long x;
    while (scanf("%ld", &x) == 1) {
        if (n == cap) {
            size_t nc = cap ? cap * 2 : 4;
            long *t = realloc(v, nc * sizeof *v);
            if (t == NULL) {
                free(v);
                return 1;
            }
            v = t;
            cap = nc;
        }
        v[n++] = x;
    }
    for (size_t i = n; i > 0; i--)
        printf("%ld\\n", v[i - 1]);
    free(v);
    return 0;
}`,
      tests: [{ stdin: '1 2 3\n' }, { stdin: '10 20 30 40 50 60 70 80 90 100 110\n' }, { stdin: '' }, { stdin: '7\n' },
        { stdin: '-5 0 9223372036854775807 -9223372036854775808\n', label: 'negative and extreme long values' },
        { stdin: '1\n2\n\n3   4\n5', label: 'five numbers over several lines, no final newline' }],
      hints: ['Use the grow-by-doubling pattern from the trace above.', 'Count down with an unsigned index carefully: `for (size_t i = n; i > 0; i--)` and use `v[i - 1]`.'] },

    /* ───────────────────────── ownership ───────────────────────── */
    { t: 'visual', name: 'heapLab', preset: 'realloc' },
    { t: 'h', slug: 'ownership-and-lifetimes', text: 'Ownership: who frees what', id: 'ownership' },
    { t: 'p', text: 'C has no garbage collector. For every block, some part of the program is responsible for freeing it: its **owner**. Bugs appear when nobody frees a block (a leak), when two parts both free it (double free), or when one part frees it while another still uses it (use after free). Clear rules prevent all three:' },
    { t: 'list', items: [
      'A function that returns a newly allocated block passes ownership to the caller, and says so: `/* returns a new string; the caller must free it */`. A matching `destroy` or `free_…` function is a good idea for structures.',
      'A function that receives a pointer only **borrows** it unless its documentation says otherwise: it must not free it or keep it after returning.',
      'Free in the reverse order of allocation when one block points to another (free the members, then the structure).',
      'After `free(p)`, set `p = NULL`, so a later mistaken use fails loudly and a second `free(p)` is harmless.',
    ] },
    { t: 'example', id: 'dynmem-own-1', title: 'A function that returns allocated memory', stdin: 'Ada Lovelace\n',
      explain: '`make_initials` allocates the result and the caller owns it. `strdup`-style functions work this way (`strdup` is POSIX and new in C23, so this course writes its own copy).',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

/* Returns a new string with the initials of each word, e.g. "A.L.". The caller must free it. */
char *make_initials(const char *name)
{
    size_t words = 0;
    for (size_t i = 0; name[i]; i++)
        if (!isspace((unsigned char)name[i]) && (i == 0 || isspace((unsigned char)name[i - 1])))
            words++;
    char *out = malloc(words * 2 + 1);
    if (out == NULL)
        return NULL;
    char *o = out;
    for (size_t i = 0; name[i]; i++)
        if (!isspace((unsigned char)name[i]) && (i == 0 || isspace((unsigned char)name[i - 1]))) {
            *o++ = (char)toupper((unsigned char)name[i]);
            *o++ = '.';
        }
    *o = '\\0';
    return out;
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    char *ini = make_initials(line);
    if (ini == NULL)
        return 1;
    printf("%s -> %s (%zu bytes allocated)\\n", line, ini, strlen(ini) + 1);
    free(ini);
    return 0;
}` },

    /* ───────────────────────── bugs ───────────────────────── */
    { t: 'h', slug: 'memory-bugs', text: 'Leaks, double frees and use after free', id: 'memory-bugs' },
    { t: 'table', head: ['Bug', 'Example', 'Effect'], rows: [
      ['memory leak', 'losing the last pointer to a block: `p = malloc(…); p = NULL;`', 'memory use grows; long-running programs eventually fail'],
      ['use after free', '`free(p); printf("%d", *p);`', '**undefined**: reads reused memory, a classic security hole'],
      ['double free', '`free(p); free(p);`', '**undefined**: glibc usually aborts with "free(): double free detected"'],
      ['freeing a non-heap pointer', '`int x; free(&x);`', '**undefined**: crash'],
      ['heap overflow', '`char *s = malloc(5); strcpy(s, "hello");`', '**undefined**: corrupts the allocator\'s data'],
      ['wrong size', '`int *a = malloc(n);` (bytes, not ints)', 'out-of-bounds writes later'],
      ['`realloc` leak', '`p = realloc(p, n);` failing', 'old block leaked, `p` is `NULL`'],
    ] },
    { t: 'example', id: 'dynmem-bugs-1', edge: true, title: 'A double free', explain: 'gcc already warns at compile time here (`-Wuse-after-free`, enabled by `-Wall`). At run time glibc detects the second `free` of the same block, prints a message on stderr and aborts the program (SIGABRT). Not every such bug is detected; some silently corrupt the heap.',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int *p = malloc(4 * sizeof *p);
    if (p == NULL)
        return 1;
    p[0] = 1;
    printf("freeing once\\n");
    fflush(stdout);
    free(p);
    free(p);              /* bug: the block was already freed */
    printf("never printed\\n");
    return 0;
}` },
    { t: 'note', tone: 'tip', title: 'Finding memory bugs', text: 'Valgrind (`valgrind --leak-check=full ./prog`) reports leaks and invalid accesses without recompiling. AddressSanitizer (`gcc -fsanitize=address -g`) is faster and stops at the first invalid access with the exact line; with LeakSanitizer it also lists leaks at exit. The Debugging lesson shows both in use.' },
    { t: 'exercise', id: 'dynmem-ex-leak', kind: 'fix', title: 'A leak and a lost block',
      task: 'The program appends each input word to a growing string, separated by spaces. It has two memory bugs: `p = realloc(p, …)` loses the block if `realloc` fails, and the result is never freed. It also counts the space wrongly, so for `a bb ccc` it prints `[a bb cc]`. Fix all three. The output should be `[a bb ccc] 8`.',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char *text = NULL;
    size_t len = 0;
    char word[32];
    while (scanf("%31s", word) == 1) {
        size_t add = strlen(word) + (len ? 1 : 0);
        text = realloc(text, len + add);
        if (text == NULL)
            return 1;
        if (len)
            text[len++] = ' ';
        memcpy(text + len, word, strlen(word));
        len += strlen(word);
        text[len - 1 + (len > 0)] = '\\0';
    }
    if (text == NULL)
        return 1;
    text[len - 1] = '\\0';
    printf("[%s] %zu\\n", text, strlen(text));
    return 0;
}`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char *text = NULL;
    size_t len = 0;
    char word[32];
    while (scanf("%31s", word) == 1) {
        size_t add = strlen(word) + (len ? 1 : 0);
        char *tmp = realloc(text, len + add + 1);
        if (tmp == NULL) {
            free(text);
            return 1;
        }
        text = tmp;
        if (len)
            text[len++] = ' ';
        memcpy(text + len, word, strlen(word) + 1);
        len += strlen(word);
    }
    if (text == NULL)
        return 1;
    printf("[%s] %zu\\n", text, strlen(text));
    free(text);
    return 0;
}`,
      tests: [{ stdin: 'a bb ccc\n' }, { stdin: 'one\n' }, { stdin: 'x y\n' }, { stdin: 'hello world again and again\n' },
        { stdin: ' lead\n\n  trail  ', label: 'extra whitespace, no final newline' }, { stdin: 'abcdefghijklmnopqrstuvwxyz01234 z\n', label: 'a 31-character word' }],
      hints: ['Allocate room for the terminator: `len + add + 1`.', 'Copy the word with its terminator (`strlen(word) + 1` bytes) and remove the extra fix-ups at the end.', 'Use a temporary for `realloc`, and `free(text)` before returning.'] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'visual', name: 'heapLab', preset: 'leak' },
    { t: 'p', text: 'Going further: alignment and `aligned_alloc`, effective types and strict aliasing, overflow-safe size calculations, every outcome of `realloc`, and growing arrays, matrices and deep copies are covered in [[lesson:advanced-memory]].' },
    { t: 'h', slug: 'dynamic-memory-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'dynmem-ex-matrix', kind: 'write', title: 'A matrix sized at run time',
      task: 'Read `rows cols`, then allocate one block of `rows * cols` ints with `calloc`, read the values row by row, and print the sum of each column on one line separated by spaces. Access element (r, c) as `m[r * cols + c]`. Free the block.',
      starter: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int rows, cols;
    if (scanf("%d %d", &rows, &cols) != 2 || rows <= 0 || cols <= 0)
        return 1;
    /* allocate, read, sum columns, print, free */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int rows, cols;
    if (scanf("%d %d", &rows, &cols) != 2 || rows <= 0 || cols <= 0)
        return 1;
    int *m = calloc((size_t)rows * (size_t)cols, sizeof *m);
    if (m == NULL)
        return 1;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (scanf("%d", &m[r * cols + c]) != 1) {
                free(m);
                return 1;
            }
    for (int c = 0; c < cols; c++) {
        long sum = 0;
        for (int r = 0; r < rows; r++)
            sum += m[r * cols + c];
        printf(c ? " %ld" : "%ld", sum);
    }
    printf("\\n");
    free(m);
    return 0;
}`,
      tests: [{ stdin: '2 3\n1 2 3\n4 5 6\n' }, { stdin: '1 1\n42\n' }, { stdin: '3 2\n1 1\n2 2\n3 3\n' }, { stdin: '2 2\n-1 -2\n-3 4\n' },
        { stdin: '1 4\n1 2 3 4\n', label: 'one row' }, { stdin: '4 1\n1\n2\n3\n4\n', label: 'one column' },
        { stdin: '2 1\n2147483647\n2147483647\n', label: 'a column sum larger than INT_MAX' }],
      hints: ['`calloc((size_t)rows * cols, sizeof *m)` gives a zeroed block.', 'Element (r, c) of a row-major matrix is at index `r * cols + c`, exactly how a 2-D array is laid out ([[arrays-2d]]).'] },
    { t: 'exercise', id: 'dynmem-ex-strdup', kind: 'complete', level: 'easy', title: 'Write your own string duplicate function',
      task: 'Complete `dup_string`: allocate exactly enough memory for a copy of `s` (its characters plus the terminating `\\0`), copy the string into it and return it, or return `NULL` if `malloc` fails. `main` reads one word, upper-cases the copy and prints `original WORD, copy COPY`, so for `hello` it prints `original hello, copy HELLO`. With no word it prints `invalid input`.',
      starter: `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *dup_string(const char *s)
{
    (void)s;
    return NULL; /* TODO */
}

int main(void)
{
    char word[64];
    if (scanf("%63s", word) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    char *copy = dup_string(word);
    if (copy == NULL) {
        printf("out of memory\\n");
        return 1;
    }
    for (char *p = copy; *p != '\\0'; p++)
        *p = (char)toupper((unsigned char)*p);
    printf("original %s, copy %s\\n", word, copy);
    free(copy);
    return 0;
}`,
      solution: `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *dup_string(const char *s)
{
    size_t len = strlen(s);
    char *copy = malloc(len + 1);
    if (copy == NULL)
        return NULL;
    memcpy(copy, s, len + 1);
    return copy;
}

int main(void)
{
    char word[64];
    if (scanf("%63s", word) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    char *copy = dup_string(word);
    if (copy == NULL) {
        printf("out of memory\\n");
        return 1;
    }
    for (char *p = copy; *p != '\\0'; p++)
        *p = (char)toupper((unsigned char)*p);
    printf("original %s, copy %s\\n", word, copy);
    free(copy);
    return 0;
}`,
      tests: [{ stdin: 'hello\n', label: 'typical' }, { stdin: 'a\n', label: 'one character' }, { stdin: 'MiXed_42\n', label: 'mixed case and digits' }, { stdin: '', label: 'no word' },
        { stdin: '  two words', label: 'leading spaces, only the first word is read' },
        { stdin: 'hello\n\nA1 b2\n', fn: true, label: 'dup_string on a word, an empty string and a string with a space' }],
      harness: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *copy = dup_string(line);
        if (copy == NULL) {
            printf("dup_string(\\"%s\\") returned NULL\\n", line);
            continue;
        }
        int separate = copy != line;
        if (separate && copy[0] != '\\0')
            copy[0] = '*';
        printf("dup_string(\\"%s\\") -> \\"%s\\" (length %zu), separate block: %s\\n", line, copy, strlen(copy), separate ? "yes" : "no");
        if (separate)
            free(copy);
    }
    return 0;
}
`,
      hints: ['`strlen` does not count the terminator: allocate `strlen(s) + 1` bytes.', '`memcpy(copy, s, len + 1)` (or `strcpy`) copies the characters and the `\\0`.'],
      explain: 'The copy lives on the heap, independent of `word`, so changing it leaves the original alone. Ownership passes to the caller, which frees it.' },
    { t: 'exercise', id: 'dynmem-ex-grow', kind: 'modify', level: 'medium', title: 'Replace a fixed array with one that grows',
      task: 'The program reads whole numbers until the end of input (or the first thing that is not a number) and prints `count N, mean M` (2 decimals) and then `above mean:` followed by every number greater than the mean. It uses `int a[4]`, so it silently ignores everything after the fourth number. Change it to store the numbers in a `malloc`ed array that starts with room for 4 and doubles with `realloc` (through a temporary pointer) whenever it is full, so any count works. Free the array. With no numbers it still prints `no numbers` and exits with status 1.',
      starter: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int a[4];
    int n = 0, x;
    while (n < 4 && scanf("%d", &x) == 1)
        a[n++] = x;
    if (n == 0) {
        printf("no numbers\\n");
        return 1;
    }
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    double mean = (double)sum / n;
    printf("count %d, mean %.2f\\nabove mean:", n, mean);
    for (int i = 0; i < n; i++)
        if (a[i] > mean)
            printf(" %d", a[i]);
    printf("\\n");
    return 0;
}`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t cap = 4;
    int *a = malloc(cap * sizeof *a);
    if (a == NULL) {
        printf("out of memory\\n");
        return 1;
    }
    int n = 0, x;
    while (scanf("%d", &x) == 1) {
        if ((size_t)n == cap) {
            int *t = realloc(a, 2 * cap * sizeof *a);
            if (t == NULL) {
                free(a);
                printf("out of memory\\n");
                return 1;
            }
            a = t;
            cap *= 2;
        }
        a[n++] = x;
    }
    if (n == 0) {
        free(a);
        printf("no numbers\\n");
        return 1;
    }
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    double mean = (double)sum / n;
    printf("count %d, mean %.2f\\nabove mean:", n, mean);
    for (int i = 0; i < n; i++)
        if (a[i] > mean)
            printf(" %d", a[i]);
    printf("\\n");
    free(a);
    return 0;
}`,
      tests: [{ stdin: '3 8 1\n', label: 'fewer than 4' }, { stdin: '1 2 3 4\n', label: 'exactly 4' }, { stdin: '5 1 9 2 8 3 7 4 6 100\n', label: 'needs two doublings' }, { stdin: '', label: 'no numbers' }, { stdin: '10 20 x 30\n', label: 'stops at a non-number' }, { stdin: '-4 -2 -9 -1 -7\n', label: 'negative numbers' }],
      hints: ['Keep a capacity next to the count; when `n == cap`, grow before storing.', 'Write `int *t = realloc(a, ...)` and assign `a = t` only if `t` is not NULL, otherwise the old block is lost.', 'Every return after the `malloc` must free the block.'],
      explain: 'Doubling the capacity means only a handful of `realloc` calls even for large inputs. The temporary pointer keeps the old block reachable if `realloc` fails, so it can still be freed.' },
    { t: 'exercise', id: 'dynmem-ex-words', kind: 'write', level: 'hard', title: 'Count distinct words with a growing array',
      task: 'Read words (separated by whitespace, at most 63 characters each) until the end of input. Keep the distinct words in a dynamic array of `struct entry { char *word; int count; }` that grows with `realloc`; each word is stored in its own `malloc`ed copy, sized exactly. Then print each distinct word in the order it first appeared as `WORD COUNT`, then `N distinct words`. Words are case-sensitive. Free every copy and the array before returning.',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct entry {
    char *word;
    int count;
};

int main(void)
{
    /* read words, find or add each one, print, free everything */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct entry {
    char *word;
    int count;
};

static void free_all(struct entry *e, int n)
{
    for (int i = 0; i < n; i++)
        free(e[i].word);
    free(e);
}

int main(void)
{
    struct entry *e = NULL;
    int n = 0, cap = 0;
    char buf[64];
    while (scanf("%63s", buf) == 1) {
        int i = 0;
        while (i < n && strcmp(e[i].word, buf) != 0)
            i++;
        if (i < n) {
            e[i].count++;
            continue;
        }
        if (n == cap) {
            int newcap = cap ? 2 * cap : 4;
            struct entry *t = realloc(e, (size_t)newcap * sizeof *t);
            if (t == NULL) {
                free_all(e, n);
                printf("out of memory\\n");
                return 1;
            }
            e = t;
            cap = newcap;
        }
        size_t len = strlen(buf) + 1;
        e[n].word = malloc(len);
        if (e[n].word == NULL) {
            free_all(e, n);
            printf("out of memory\\n");
            return 1;
        }
        memcpy(e[n].word, buf, len);
        e[n].count = 1;
        n++;
    }
    for (int i = 0; i < n; i++)
        printf("%s %d\\n", e[i].word, e[i].count);
    printf("%d distinct words\\n", n);
    free_all(e, n);
    return 0;
}`,
      tests: [{ stdin: 'the cat saw the dog and the cat ran\n', label: 'repeated words' }, { stdin: '', label: 'no input' }, { stdin: 'echo echo echo\n', label: 'one word repeated' }, { stdin: 'a b c d e f g h i j a k\n', label: 'more distinct words than the first capacity' }, { stdin: 'Word word WORD\n\n  word\n', label: 'case-sensitive, extra whitespace' }],
      hints: ['`realloc(NULL, size)` behaves like `malloc`, so the array can start as `NULL` with capacity 0.', 'Search the existing entries with `strcmp` before adding a new one.', 'Free each `word` first, then the array that holds the pointers.'],
      explain: 'Two levels of ownership: the array owns the entries and each entry owns its word. The array grows by doubling, each word gets exactly `strlen + 1` bytes, and `free_all` releases everything in the reverse order of allocation.' },
    { t: 'quiz', id: 'dynmem-assessment', title: 'Dynamic memory: end-of-module assessment', questions: [
      { q: 'Which call allocates room for 10 `double`s?', options: ['`malloc(10 * sizeof(double))`', '`malloc(10)`', '`malloc(sizeof(double))`', '`malloc(10 * sizeof(double *))`'], answer: 0, why: '`malloc` counts bytes.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdlib.h>
int main(void)
{
    int *a = calloc(4, sizeof *a);
    if (!a) return 1;
    a[1] = 7;
    printf("%d %d %d\\n", a[0], a[1], a[3]);
    free(a);
    return 0;
}`, options: ['0 7 0', 'garbage 7 garbage', '7 7 7'], answer: 0, why: '`calloc` zeroes the block.' },
      { q: 'What is wrong with `p = realloc(p, n);`?', options: ['if realloc fails it returns NULL and the old block is leaked', 'realloc cannot grow blocks', 'it frees p twice', 'nothing'], answer: 0, why: 'Assign to a temporary and keep `p` until the call succeeds.' },
      { q: 'After `free(p);`, which statement is true?', options: ['`p` still holds the old address but must not be dereferenced', '`p` is automatically set to NULL', 'the memory is filled with zeros', '`*p` is still valid until the function returns'], answer: 0, why: '`free` cannot change your variable; `p` is now dangling. Set it to NULL yourself.' },
      { q: 'A function returns a pointer from `malloc`. Who must free it?', options: ['the caller (or whoever it hands the pointer on to), exactly once', 'the function itself, before returning', 'nobody: it is freed at the end of the function', 'the operating system, immediately'], answer: 0, why: 'Ownership passes to the caller. (The OS reclaims everything at exit, but long-running programs must free.)' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void)
{
    char *s = malloc(6);
    if (!s) return 1;
    strcpy(s, "heap!");
    char *t = realloc(s, 12);
    if (!t) { free(s); return 1; }
    strcat(t, " grows");
    printf("%s %zu\\n", t, strlen(t));
    free(t);
    return 0;
}`, options: ['heap! grows 11', 'heap! 5', 'heap! grows 12'], answer: 0, why: '`realloc` keeps the contents; the 12-byte block holds 11 characters plus `\\0`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdlib.h>
int main(void)
{
    int *a = malloc(2 * sizeof *a);
    if (!a) return 1;
    a[0] = 1;
    a[1] = 2;
    int *t = realloc(a, 4 * sizeof *a);
    if (!t) { free(a); return 1; }
    t[2] = t[0] + t[1];
    t[3] = t[2] * 2;
    printf("%d %d %d %d\\n", t[0], t[1], t[2], t[3]);
    free(t);
    return 0;
}`, options: ['1 2 3 6', '0 0 3 6', '1 2 0 0', '1 2 3 4'], answer: 0, why: '`realloc` keeps the old contents (1 and 2) in the larger block; the new elements are then computed from them.', wrong: ['', '`realloc` copies the old elements; it does not zero them.', 'The program writes `t[2]` and `t[3]` before printing.', '`t[3]` is `t[2] * 2`, which is 6.'] },
      { q: 'What is wrong with `char *copy = malloc(strlen(s)); strcpy(copy, s);`?', options: ['it allocates one byte too few: there is no room for the terminating `\\0`', '`strcpy` cannot copy into heap memory', '`malloc` needs `sizeof(char)` or it allocates nothing', 'nothing, as long as `s` is short'], answer: 0, why: '`strlen` does not count the terminator, but `strcpy` writes it, one byte past the block (a heap-buffer-overflow). Allocate `strlen(s) + 1`.', wrong: ['', 'Heap memory is ordinary writable memory.', '`sizeof(char)` is 1 by definition, so leaving it out changes nothing.', 'The overflow happens for every length, including the empty string.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'FileText', title: 'Reading files of any size', text: 'Editors, compilers and log tools grow a buffer with `realloc` as the file is read.' },
      { icon: 'Network', title: 'Network buffers', text: 'Servers allocate a buffer per connection and free it when the connection closes; a leak per connection eventually exhausts memory.' },
      { icon: 'Boxes', title: 'Data structures', text: 'Linked lists, trees and hash tables allocate one node at a time (Part 2 of the course).' },
      { icon: 'ShieldCheck', title: 'Security', text: 'Use-after-free and heap overflows are among the most exploited bug classes in browsers and operating systems.' },
      { icon: 'Cpu', title: 'Embedded systems', text: 'Small devices often forbid `malloc` after start-up and use fixed pools instead, to avoid fragmentation and failures at run time.' },
      { icon: 'Server', title: 'Long-running services', text: 'Daemons run for months; leak detectors (Valgrind, LeakSanitizer) are part of their test suites.' },
    ] },
  ],
};
