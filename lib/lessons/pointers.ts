import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'pointers',
  group: 'Pointers',
  title: 'Pointers',
  icon: 'Link2',
  color: '#1971c2',
  tagline: 'Addresses as values: & and *, NULL, pointers as function parameters, pointer arithmetic, arrays, const, and double pointers.',
  minutes: 95,
  keyPoints: [
    'A pointer is a variable whose value is the address of an object. `T *p` declares a pointer to `T`; `&x` is the address of `x`; `*p` is the object `p` points to.',
    'A pointer must point to a valid object before `*p` is used. Uninitialised pointers, `NULL`, and pointers to objects that no longer exist must never be dereferenced.',
    'Passing `&x` lets a function change the caller\'s `x`: this is how C returns several results and how `scanf` stores values.',
    '`p + n` moves by `n` **elements**, not bytes: the compiler multiplies by `sizeof *p`. `a[i]` is defined as `*(a + i)`.',
    'An array is not a pointer, but in most expressions it converts to a pointer to its first element.',
    '`const T *p` means "the data is read-only through p"; `T *const p` means "p itself cannot be changed".',
    'A pointer to a pointer (`T **pp`) lets a function change the caller\'s pointer, and represents arrays of strings such as `argv`.',
  ],
  blocks: [
    { t: 'p', text: 'Every object in a running program lives at some **address** in memory ([[memory-addresses]]). A **pointer** is a variable that stores such an address. Pointers are how C lets functions modify their caller\'s variables, pass large data without copying it, walk through arrays and strings, build dynamic data structures, and talk to hardware registers at fixed addresses.' },
    { t: 'p', text: 'They are also the source of C\'s most serious bugs, because the compiler trusts that every pointer you dereference really points to a valid object. This lesson builds the rules up one at a time, and every page shows a recorded run in which each pointer is labelled with the variable it points to.' },
    { t: 'note', tone: 'info', title: 'About the addresses shown', text: 'The traces record the program running in gdb, which turns address randomisation off, so addresses such as `0x7fffffffd41c` are real addresses **from that recorded run**. On your computer they will be different on every run. What matters is the relationship: the arrow **→ x** after a pointer\'s value means "this address is where `x` lives".' },

    /* ───────────────────────── basics ───────────────────────── */
    { t: 'h', slug: 'addresses-and-pointer-variables', text: 'Addresses and pointer variables', id: 'pointer-basics' },
    { t: 'table', head: ['Code', 'Meaning'], rows: [
      ['`int x = 5;`', 'an `int` object somewhere in memory holding 5'],
      ['`&x`', 'the address of `x`; its type is `int *` ("pointer to int")'],
      ['`int *p = &x;`', '`p` is a variable that holds the address of `x`: "p points to x"'],
      ['`*p`', 'the object `p` points to: here `x` itself. `*p` can be read and assigned'],
      ['`*p = 9;`', 'stores 9 into `x`'],
      ['`p = &y;`', '`p` now points to `y`; `x` is unaffected'],
    ] },
    { t: 'p', text: 'The `*` in a declaration belongs to the variable, not the type: `int *p, q;` declares a pointer `p` and an ordinary `int` `q`. Write one declaration per line to avoid surprises. `%p` prints a pointer, converted to `void *` ([[fmt:p]]).' },
    { t: 'trace', id: 'pointers-trace-basics', title: 'Pointing, reading and writing', addrs: true,
      explain: 'Each variable shows its recorded address after `@`. After line 7, `p` holds the address of `x`, shown as **→ x**. Assigning `*p` changes `x`; assigning `p` changes only where it points.',
      code: `#include <stdio.h>

int main(void)
{
    int x = 5, y = 20;
    int *p;
    p = &x;
    printf("*p = %d\\n", *p);
    *p = 9;
    printf("x = %d\\n", x);
    p = &y;
    *p += 1;
    printf("x = %d, y = %d\\n", x, y);
    return 0;
}` },
    { t: 'sub', text: 'What the compiler does' },
    { t: 'p', text: 'A pointer is just an integer-sized value (8 bytes on x86-64) that the hardware can use as an address. `*p` compiles to "load from the address in p" (`mov eax, [rax]` on x86-64), and `*p = 9` to "store to the address in p". The pointer\'s **type** tells the compiler how many bytes to load or store and how to interpret them: 4 bytes as an `int` for `int *`, 8 bytes as a `double` for `double *`.' },
    { t: 'example', id: 'pointers-basics-1', title: 'Sizes and addresses', explain: 'Every pointer is 8 bytes on x86-64, whatever it points to. The addresses differ on every run (the output panel marks this program as varying), but `p == &x` is always true.',
      code: `#include <stdio.h>

int main(void)
{
    int x = 42;
    double d = 1.5;
    int *p = &x;
    double *q = &d;
    printf("x at %p holds %d; p holds %p\\n", (void *)&x, x, (void *)p);
    printf("p == &x: %d, *p == x: %d\\n", p == &x, *p == x);
    printf("sizeof p = %zu, sizeof q = %zu, sizeof *p = %zu, sizeof *q = %zu\\n",
           sizeof p, sizeof q, sizeof *p, sizeof *q);
    printf("&p (where the pointer itself lives) = %p\\n", (void *)&p);
    return 0;
}` },

    /* ───────────────────────── NULL / validity ───────────────────────── */
    { t: 'h', slug: 'null-and-invalid-pointers', text: 'NULL and invalid pointers', id: 'null-pointer' },
    { t: 'p', text: 'A pointer that does not point to anything should hold the **null pointer**, written `NULL` (from `<stddef.h>`, `<stdio.h>` and others). Functions use it to say "no result": `strchr` returns `NULL` when the character is absent, `fopen` when the file cannot be opened, `malloc` when memory is exhausted. Test for it before dereferencing: `if (p != NULL)` or simply `if (p)`.' },
    { t: 'table', head: ['Pointer', 'Dereferencing it'], rows: [
      ['uninitialised local `int *p;`', '**undefined**: `p` holds garbage (a "wild" pointer)'],
      ['`NULL`', '**undefined**: on Linux, SIGSEGV (segmentation fault)'],
      ['to a local of a function that has returned', '**undefined**: a "dangling" pointer'],
      ['to memory that has been `free`d', '**undefined**: use after free (Dynamic memory lesson)'],
      ['one past the end of an array', 'may be computed and compared, **not** dereferenced'],
      ['to a live object of the right type', 'fine'],
    ] },
    { t: 'example', id: 'pointers-null-1', title: 'Checking for NULL', stdin: 'router\n',
      explain: '`strchr` returns `NULL` when the character is not found. The program checks before using the result. Try other words.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[32];
    if (scanf("%31s", word) != 1)
        return 1;
    const char *vowels = "aeiou";
    for (const char *v = vowels; *v != '\\0'; v++) {
        char *at = strchr(word, *v);
        if (at != NULL)
            printf("'%c' first appears at index %td\\n", *v, at - word);
        else
            printf("'%c' does not appear\\n", *v);
    }
    return 0;
}` },
    { t: 'example', id: 'pointers-null-2', edge: true, title: 'Dereferencing NULL', explain: 'Dereferencing the null pointer is undefined behaviour; on Linux the program is killed by the operating system with SIGSEGV when it reads through it; the output panel shows the signal. The first line was printed before the crash.',
      code: `#include <stdio.h>

int main(void)
{
    int *p = NULL;
    printf("about to read *p\\n");
    fflush(stdout);
    printf("%d\\n", *p);
    return 0;
}` },

    /* ───────────────────────── functions ───────────────────────── */
    { t: 'h', slug: 'pointers-as-function-parameters', text: 'Pointers as function parameters', id: 'pointer-params' },
    { t: 'p', text: 'C passes arguments by value ([[pass-by-value]]), so a function cannot change the caller\'s variables… unless the caller passes their **addresses**. The function receives copies of the addresses, and through them it reaches the original objects. That is why `scanf` needs `&x`, and it is how a function returns more than one result ("output parameters").' },
    { t: 'trace', id: 'pointers-trace-swap', title: 'swap needs addresses', addrs: true,
      explain: 'Inside `swap`, `a` and `b` are labelled **→ x** and **→ y**: they point into `main`\'s frame. Assigning `*a` and `*b` changes `x` and `y` there.',
      code: `#include <stdio.h>

void swap(int *a, int *b)
{
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void)
{
    int x = 3, y = 8;
    swap(&x, &y);
    printf("x = %d, y = %d\\n", x, y);
    return 0;
}` },
    { t: 'example', id: 'pointers-params-1', title: 'Several results from one function', stdin: '3725\n',
      explain: '`split_time` returns nothing but fills three variables of the caller through pointers. It also returns a status, the common C pattern: the return value says whether it worked, the pointers carry the results.',
      code: `#include <stdio.h>

int split_time(long total, int *h, int *m, int *s)
{
    if (total < 0 || h == NULL || m == NULL || s == NULL)
        return 0;
    *h = (int)(total / 3600);
    *m = (int)(total % 3600 / 60);
    *s = (int)(total % 60);
    return 1;
}

int main(void)
{
    long t;
    int h, m, s;
    if (scanf("%ld", &t) == 1 && split_time(t, &h, &m, &s))
        printf("%ld s = %d h %d min %d s\\n", t, h, m, s);
    else
        printf("invalid\\n");
    return 0;
}` },
    { t: 'exercise', id: 'pointers-ex-minmax', kind: 'complete', title: 'Minimum and maximum through pointers',
      task: 'Complete `min_max`, which stores the smallest and largest of the `n` elements of `a` into `*lo` and `*hi`. `main` prints `min 2 max 9` for `5 2 9 4`.',
      starter: `#include <stdio.h>

void min_max(const int a[], int n, int *lo, int *hi)
{
    /* TODO: assume n >= 1 */
}

int main(void)
{
    int a[20], n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    if (n == 0)
        return 1;
    int lo, hi;
    min_max(a, n, &lo, &hi);
    printf("min %d max %d\\n", lo, hi);
    return 0;
}`,
      solution: `#include <stdio.h>

void min_max(const int a[], int n, int *lo, int *hi)
{
    *lo = *hi = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] < *lo)
            *lo = a[i];
        if (a[i] > *hi)
            *hi = a[i];
    }
}

int main(void)
{
    int a[20], n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    if (n == 0)
        return 1;
    int lo, hi;
    min_max(a, n, &lo, &hi);
    printf("min %d max %d\\n", lo, hi);
    return 0;
}`,
      tests: [{ stdin: '5 2 9 4\n' }, { stdin: '7\n' }, { stdin: '-3 -8 -1\n' }, { stdin: '-2147483648 0 2147483647\n' }, { stdin: '4 4 4\n', label: 'all equal' },
        { stdin: '1 5\n2 9 1\n3 1 2 3\n', fn: true, label: 'min_max on 1, 2 and 3 elements (each line: n, then the elements)' },
        { stdin: '3 -5 -5 -5\n4 8 -2 7 -9\n', fn: true, label: 'min_max on repeated and mixed-sign elements' }],
      harness: `#include <stdio.h>
int main(void)
{
    int a[22], n;
    while (scanf("%d", &n) == 1 && n >= 1 && n <= 20) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 2;
        a[n] = 1000;      /* outside the n elements: must be ignored */
        a[n + 1] = -1000;
        int lo = 0, hi = 0;
        min_max(a, n, &lo, &hi);
        printf("min_max of %d element(s): lo %d hi %d\\n", n, lo, hi);
    }
    return 0;
}
`,
      hints: ['Start with `*lo = *hi = a[0];`', 'Compare each element with `*lo` and `*hi`, and store through the pointers.'] },

    /* ───────────────────────── arithmetic ───────────────────────── */
    { t: 'h', slug: 'pointer-arithmetic', text: 'Pointer arithmetic', id: 'pointer-arithmetic' },
    { t: 'p', text: 'When a pointer points into an array, you can move it along the array with `+`, `-`, `++` and `--`. The unit is **one element**: if `p` points to `a[i]`, then `p + n` points to `a[i + n]`. The compiler multiplies `n` by `sizeof *p`, so for an `int *` on x86-64, `p + 1` is 4 bytes further.' },
    { t: 'table', head: ['Expression', 'Meaning', 'Type'], rows: [
      ['`p + n`, `p - n`', 'pointer n elements later / earlier', 'pointer'],
      ['`p++`, `p--`', 'move p by one element', 'pointer'],
      ['`q - p`', 'number of elements between two pointers into the **same** array', '`ptrdiff_t` (`%td`, [[fmt:td-jd]])'],
      ['`p < q`, `p == q`', 'compare positions in the same array (or `==` with `NULL`)', '`int`'],
      ['`p + q`, `p * 2`', 'not allowed: compile error', ''],
    ] },
    { t: 'p', text: 'Arithmetic is defined only within one array (plus the position one past its end). Moving a pointer outside, or subtracting pointers into different arrays, is undefined even without dereferencing.' },
    { t: 'trace', id: 'pointers-trace-walk', title: 'Walking an array with a pointer', addrs: true,
      explain: 'The label after `p` moves from `a[0]` to `a[4]`. At the end, `p` points one past the last element (`end`): allowed to hold and compare, not to dereference. Notice that the address goes up by 4 each time.',
      code: `#include <stdio.h>

int main(void)
{
    int a[4] = {10, 20, 30, 40};
    int sum = 0;
    int *end = a + 4;
    for (int *p = a; p < end; p++)
        sum += *p;
    printf("sum %d, end - a = %td elements\\n", sum, end - a);
    return 0;
}` },

    /* ───────────────────────── arrays ───────────────────────── */
    { t: 'h', slug: 'pointers-and-arrays', text: 'Pointers and arrays', id: 'pointers-arrays' },
    { t: 'p', text: 'The subscript operator is **defined** in terms of pointers: `a[i]` means `*(a + i)`. In that expression the array `a` converts to a pointer to its first element (*decay*, [[arrays-functions]]). That is why array indexing and pointer arithmetic are interchangeable, and why a function that receives an array really receives a pointer.' },
    { t: 'table', head: ['Expression', 'With `int a[5]; int *p = a;`'], rows: [
      ['`a[2]`, `*(a + 2)`, `p[2]`, `*(p + 2)`', 'all the same element'],
      ['`&a[2]`, `a + 2`, `p + 2`', 'all the same address'],
      ['`sizeof a`', '20: the whole array'],
      ['`sizeof p`', '8: a pointer'],
      ['`a = p;`', 'compile error: an array cannot be assigned'],
      ['`p = a + 1;`', 'fine: p now points to `a[1]`, so `p[0]` is `a[1]`'],
    ] },
    { t: 'p', text: 'So an array is **not** a pointer: it is a block of elements, with a fixed address, whose name usually turns into a pointer when used. The exceptions where no conversion happens are `sizeof a`, `&a` (a pointer to the whole array) and a string literal initialising a `char` array.' },
    { t: 'example', id: 'pointers-arrays-1', title: 'Two ways to write the same loop', explain: 'Index form and pointer form compile to essentially the same code with optimisation. Use the one that reads better; most C code walks strings with pointers and arrays with indexes.',
      code: `#include <stdio.h>

size_t length_index(const char s[])
{
    size_t n = 0;
    while (s[n] != '\\0')
        n++;
    return n;
}

size_t length_pointer(const char *s)
{
    const char *p = s;
    while (*p != '\\0')
        p++;
    return (size_t)(p - s);
}

int main(void)
{
    const char *word = "pointer";
    int a[5] = {1, 2, 3, 4, 5};
    int *p = a + 1;
    printf("%zu %zu\\n", length_index(word), length_pointer(word));
    printf("a[2] = %d, *(a + 2) = %d, p[1] = %d, 2[a] = %d\\n", a[2], *(a + 2), p[1], 2[a]);
    printf("sizeof a = %zu, sizeof p = %zu\\n", sizeof a, sizeof p);
    return 0;
}` },
    { t: 'exercise', id: 'pointers-ex-reverse', kind: 'write', title: 'Reverse a string with two pointers',
      task: 'Complete `reverse`, which reverses a string in place using two pointers: one at the first character, one at the last, swapping and moving them towards each other. `main` reads a line and prints it reversed.',
      starter: `#include <stdio.h>
#include <string.h>

void reverse(char *s)
{
    /* TODO */
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    reverse(line);
    printf("%s\\n", line);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

void reverse(char *s)
{
    if (*s == '\\0')
        return;
    char *l = s, *r = s + strlen(s) - 1;
    while (l < r) {
        char t = *l;
        *l = *r;
        *r = t;
        l++;
        r--;
    }
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    reverse(line);
    printf("%s\\n", line);
    return 0;
}`,
      tests: [{ stdin: 'pointer\n' }, { stdin: 'ab\n' }, { stdin: 'x\n' }, { stdin: '\n' }, { stdin: 'abc', label: 'odd length, no final newline' },
        { stdin: 'hello world 123\n' },
        { stdin: 'abcd\nabcde\n\n', fn: true, label: 'reverse on an even-length, an odd-length and an empty string' }],
      harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[100], buf[110];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        size_t n = strlen(line);
        memcpy(buf, line, n + 1);
        buf[n + 1] = '#';
        reverse(buf);
        printf("reverse(\\"%s\\") -> \\"%s\\", byte after the terminator: %c\\n", line, buf, buf[n + 1]);
    }
    return 0;
}
`,
      hints: ['`r` starts at `s + strlen(s) - 1`: careful with the empty string, where that would point before the array.', 'Loop while `l < r`.'] },

    /* ───────────────────────── double ───────────────────────── */
    { t: 'h', slug: 'pointers-to-pointers', text: 'Pointers to pointers (double pointers)', id: 'double-pointers' },
    { t: 'p', text: 'A pointer is a variable, so it has an address too, and that address can be stored in a **pointer to a pointer**: `int **pp = &p;`. `*pp` is `p`, and `**pp` is what `p` points to. Two uses are common:' },
    { t: 'list', items: [
      '**A function that must change the caller\'s pointer.** Passing `p` gives the function a copy of the pointer; passing `&p` (type `T **`) lets it make `p` point somewhere else, or set it to `NULL` after freeing.',
      '**Arrays of pointers.** `char *argv[]` is an array of `char *`; as a parameter it is `char **argv` ([[command-line-args]]). `argv[1][0]` is the first character of the first argument.',
    ] },
    { t: 'trace', id: 'pointers-trace-double', title: 'Changing the caller\'s pointer', addrs: true,
      explain: '`find_first_negative` receives `&cur`, a pointer to `main`\'s pointer. Assigning `*where` changes `cur` itself, which then points to `data[2]`.',
      code: `#include <stdio.h>

int find_first_negative(int *a, int n, int **where)
{
    for (int i = 0; i < n; i++)
        if (a[i] < 0) {
            *where = &a[i];
            return 1;
        }
    *where = NULL;
    return 0;
}

int main(void)
{
    int data[4] = {7, 3, -5, 2};
    int *cur = data;
    if (find_first_negative(data, 4, &cur))
        printf("found %d at index %td\\n", *cur, cur - data);
    return 0;
}` },
    { t: 'example', id: 'pointers-double-1', title: 'argv: an array of strings', args: 'eth0 up mtu 1500',
      explain: '`argv` is a `char **`: `argv[i]` is a `char *` to one argument, and `argv[i][j]` is one character. The arguments box holds the words after the program name.',
      code: `#include <stdio.h>

int main(int argc, char **argv)
{
    for (int i = 1; i < argc; i++)
        printf("argv[%d] = \\"%s\\", first char '%c'\\n", i, argv[i], argv[i][0]);
    char **p = argv + 1;
    printf("**p = '%c', *(p + 1) = \\"%s\\"\\n", **p, *(p + 1));
    return 0;
}` },

    /* ───────────────────────── declarations ───────────────────────── */
    { t: 'h', slug: 'reading-pointer-declarations', text: 'Reading pointer declarations', id: 'pointer-declarations' },
    { t: 'p', text: 'C declarations are written the way the variable is **used**: `int *p` says "`*p` is an `int`", and `int (*p)[5]` says "`(*p)[i]` is an `int`". Once you have more than one `*`, `[]` or `()` in a declaration, read it with the **right-left rule** (also called the spiral rule):' },
    { t: 'list', items: [
      'Start at the **name** of the variable.',
      'Look **right**: `[N]` reads "array of N", `(…)` reads "function taking … returning". Keep going right until you reach a `)` or the end.',
      'Then look **left**: `*` reads "pointer to", `const` reads "const", and finally the base type.',
      'When you hit a parenthesis, finish everything inside it first, then step outside and continue: right first, then left.',
    ] },
    { t: 'p', text: 'The key fact is that `[]` and `()` bind tighter than `*`. So `int *p[5]` is read "p is an **array of 5** pointers to int" (right first), while the parentheses in `int (*p)[5]` force "p is a **pointer to** an array of 5 ints". The same goes for functions: `int *f(void)` is a function returning `int *`, and `int (*f)(void)` is a pointer to a function returning `int`.' },
    { t: 'table', head: ['Declaration', 'Read as', '`sizeof p` (x86-64)', 'What `p + 1` moves by', 'Typical use'], rows: [
      ['`int *p`', 'p is a pointer to int', '8', '4 bytes (one `int`)', 'point at one `int`, walk an `int` array'],
      ['`int **p`', 'p is a pointer to a pointer to int', '8', '8 bytes (one `int *`)', 'change the caller\'s pointer; walk an array of pointers ([[double-pointers]])'],
      ['`int *p[5]`', 'p is an array of 5 pointers to int', '40', '8 bytes (`p` decays to `int **`)', 'a table of strings of different lengths, like `argv`'],
      ['`int (*p)[5]`', 'p is a pointer to an array of 5 ints', '8', '20 bytes (one whole row)', 'the rows of a 2-D array `int m[][5]` ([[arrays-2d]])'],
      ['`int *f(void)`', 'f is a function returning a pointer to int', 'not an object: `sizeof` is invalid', 'not allowed', 'a function that hands back an address'],
      ['`int (*f)(void)`', 'f is a pointer to a function returning int', '8', 'not allowed in standard C', 'callbacks, such as the comparison function of `qsort`'],
    ] },
    { t: 'p', text: 'Pointers to functions get a lesson of their own, with calculators, menus, `qsort` and `bsearch` comparators and dispatch tables: [[function-pointer-basics]] and [[callbacks]].' },
    { t: 'p', text: 'The sizes and steps above were measured with gcc on x86-64 Linux. Every object pointer is 8 bytes there; what differs is the **pointed-to type**, and that decides how far `p + 1` moves ([[pointer-arithmetic]]). The example below prints the step in bytes by converting both pointers to `char *` and subtracting them.' },
    { t: 'example', id: 'pointers-decl-sizes', title: 'Sizes and step sizes of four declarations',
      explain: 'All the pointers are 8 bytes, but the array of 5 pointers is 40. The step of `p + 1` is the size of what `p` points to: an `int` (4), an `int *` (8), an `int *` again for the decayed array (8), and a whole `int[5]` (20) for the pointer to an array.',
      code: `#include <stdio.h>

int main(void)
{
    int x = 0, *ip = &x, **ipp = &ip;
    int *arr_of_ptrs[5] = {0};
    int five[5] = {0};
    int (*ptr_to_arr)[5] = &five;

    printf("sizeof(int *)       = %zu, p + 1 moves %td bytes\\n",
           sizeof ip, (char *)(ip + 1) - (char *)ip);
    printf("sizeof(int **)      = %zu, p + 1 moves %td bytes\\n",
           sizeof ipp, (char *)(ipp + 1) - (char *)ipp);
    printf("sizeof(int *[5])    = %zu, p + 1 moves %td bytes\\n",
           sizeof arr_of_ptrs, (char *)(arr_of_ptrs + 1) - (char *)arr_of_ptrs);
    printf("sizeof(int (*)[5])  = %zu, p + 1 moves %td bytes\\n",
           sizeof ptr_to_arr, (char *)(ptr_to_arr + 1) - (char *)ptr_to_arr);
    printf("sizeof *ptr_to_arr  = %zu (the whole array it points to)\\n", sizeof *ptr_to_arr);
    return 0;
}` },
    { t: 'sub', text: 'An array of pointers: ragged strings' },
    { t: 'p', text: 'An array of `char *` stores only the **addresses** of the strings, so every string can have its own length ("ragged"). A 2-D `char` array instead stores the characters themselves, and every row must be as long as the longest string. String literals are read-only, so the pointers are declared `const char *` ([[string-literals]]).' },
    { t: 'example', id: 'pointers-decl-ragged', title: 'An array of pointers to strings',
      explain: '`names` is 4 pointers (32 bytes); the characters live in the string literals elsewhere. `grid` holds the characters in 4 rows of 13, the size the longest name needs. `names[3][1]` first picks the pointer `names[3]`, then the character at index 1 of that string.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *names[4] = { "lo", "eth0", "wlan0", "bridge-mgmt0" };  /* 4 pointers */
    char grid[4][13] = { "lo", "eth0", "wlan0", "bridge-mgmt0" };  /* 4 rows of 13 chars */

    for (int i = 0; i < 4; i++)
        printf("names[%d] = %-13s strlen %zu\\n", i, names[i], strlen(names[i]));
    printf("sizeof names = %zu (4 pointers), sizeof grid = %zu (4 x 13 chars)\\n",
           sizeof names, sizeof grid);
    printf("names[3][1] = '%c', *names[2] = '%c'\\n", names[3][1], *names[2]);
    return 0;
}` },
    { t: 'sub', text: 'A pointer to an array: walking the rows of a 2-D array' },
    { t: 'p', text: 'A 2-D array `int m[3][5]` is an array of 3 rows, each an `int[5]`. In an expression `m` decays to a pointer to its first **row**, whose type is `int (*)[5]`. Incrementing such a pointer moves a whole row (20 bytes). This is also what a function parameter written `int m[][5]` really is.' },
    { t: 'example', id: 'pointers-decl-rows', title: 'Walking a 2-D array row by row',
      explain: '`row` starts at `m[0]`; `*row` is the whole current row, so `(*row)[c]` is one element. `row++` moves to the next row, 20 bytes further. `row[2][4]` works too, because `row[2]` is `*(row + 2)`, the third row.',
      code: `#include <stdio.h>

int main(void)
{
    int m[3][5] = {
        { 1,  2,  3,  4,  5},
        { 6,  7,  8,  9, 10},
        {11, 12, 13, 14, 15},
    };
    int (*row)[5] = m;          /* m decays to &m[0]: a pointer to the first row */

    for (int r = 0; r < 3; r++, row++) {
        int sum = 0;
        for (int c = 0; c < 5; c++)
            sum += (*row)[c];   /* or row[0][c] */
        printf("row %d: first %2d, sum %d\\n", r, (*row)[0], sum);
    }
    row = m;
    printf("row + 1 is %td bytes further; row[2][4] = %d\\n",
           (char *)(row + 1) - (char *)row, row[2][4]);
    return 0;
}` },
    { t: 'sub', text: 'A pointer to a pointer: changing the caller\'s pointer' },
    { t: 'example', id: 'pointers-decl-caller', title: 'Moving the caller\'s cursor',
      explain: '`skip_spaces_copy` moves its own copy of the pointer, so `p` in `main` does not move. `skip_spaces` receives `&p`, a `const char **`: `*cursor` is `main`\'s `p`, and `(*cursor)++` moves it. `**cursor` is the character it points to.',
      code: `#include <stdio.h>

/* Moves the caller's pointer past leading spaces. */
void skip_spaces(const char **cursor)
{
    while (**cursor == ' ')
        (*cursor)++;
}

/* Only gets a copy of the pointer: the caller's pointer does not move. */
void skip_spaces_copy(const char *cursor)
{
    while (*cursor == ' ')
        cursor++;
}

int main(void)
{
    const char *line = "   show ip route";
    const char *p = line;
    skip_spaces_copy(p);
    printf("after copy version:  p is %td chars in\\n", p - line);
    skip_spaces(&p);
    printf("after &p version:    p is %td chars in, rest \\"%s\\"\\n", p - line, p);
    return 0;
}` },
    { t: 'trace', id: 'pointers-trace-lab', title: 'Pointer lab: two levels of indirection', addrs: true,
      explain: '`p` points to `a` (**→ a**) and `q` points to `p` (**→ p**). `**q = 10` follows both arrows and writes `a`. `*q = &b` follows one arrow and changes `p` itself, which now shows **→ b**. The second `**q = 20` therefore writes `b`, and `a` keeps 10.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 1, b = 2, *p = &a, **q = &p;
    **q = 10;
    *q = &b;
    **q = 20;
    printf("a = %d, b = %d, *p = %d\\n", a, b, *p);
    return 0;
}` },
    { t: 'sub', text: 'Function declarations' },
    { t: 'p', text: '`int *f(void)` declares a function; `int (*fp)(void)` declares a variable that can hold the address of such a function. A function\'s name decays to a pointer to it, so `fp = answer;` needs no `&`, and `fp()` calls it.' },
    { t: 'example', id: 'pointers-decl-functions', title: 'A function returning a pointer, and a pointer to a function',
      explain: '`next_slot` returns the address of a `static` variable, which lives for the whole program, so the pointer stays valid after the return. `fp` is an ordinary 8-byte variable holding the address of `answer`.',
      code: `#include <stdio.h>

static int counter = 41;

int *next_slot(void)            /* function returning int *            */
{
    return &counter;
}

int answer(void)
{
    return 42;
}

int main(void)
{
    int (*fp)(void) = answer;   /* pointer to a function returning int  */
    int *ip = next_slot();
    *ip += 1;
    printf("counter = %d, fp() = %d, sizeof fp = %zu\\n", counter, fp(), sizeof fp);
    return 0;
}` },
    { t: 'sub', text: 'Common mistakes' },
    { t: 'list', items: [
      '`int* a, b;` declares **one** pointer: the `*` belongs to `a` only, and `b` is a plain `int`. Write `int *a, *b;` or, better, one declaration per line.',
      'Confusing `int *p[5]` (5 pointers, 40 bytes) with `int (*p)[5]` (one pointer to a row). Read from the name: right before left, unless parentheses say otherwise.',
      'Passing a 2-D array `int m[3][5]` to a parameter `int **p`: the types are incompatible (gcc warns), because `m` decays to `int (*)[5]`, not `int **`. There are no pointers stored in `m`.',
      'Writing `*p++` when you mean `(*p)++`, and `*q = …` when you mean `**q = …`: count the stars to know which object you change.',
    ] },
    { t: 'example', id: 'pointers-decl-mistake', title: 'int* a, b declares one pointer',
      explain: '`sizeof b` is 4: `b` is an `int`, although the declaration reads as if `int*` were its type. `c` and `d` are both pointers because each has its own `*`.',
      code: `#include <stdio.h>

int main(void)
{
    int* a, b;        /* a is int *, b is plain int */
    int *c, *d;       /* both pointers */
    int x = 7;
    a = &x;
    b = x;
    c = d = &x;
    printf("sizeof a = %zu, sizeof b = %zu, sizeof c = %zu, sizeof d = %zu\\n",
           sizeof a, sizeof b, sizeof c, sizeof d);
    printf("*a = %d, b = %d, *c + *d = %d\\n", *a, b, *c + *d);
    return 0;
}` },

    /* ───────────────────────── const ───────────────────────── */
    { t: 'h', slug: 'const-and-pointers', text: 'const and pointers', id: 'const-pointers' },
    { t: 'p', text: 'A pointer declaration involves two objects, the pointer and the thing it points to, and `const` can apply to either. Read the declaration from the name outwards: `const` applies to what is immediately to its left, or to its right if nothing is on the left ([[kw:const]]).' },
    { t: 'p', text: 'The right-left rule from [[pointer-declarations]] gives the same answer. Start at `p` and read leftwards:' },
    { t: 'list', items: [
      '`const int *p` and `int const *p`: "p is a pointer to an int that is const". The two spellings mean exactly the same; `const` is on the **data** side of the `*`.',
      '`int *const p`: "p is a const pointer to int". The `const` is right next to the name, on the **pointer** side of the `*`.',
      '`const int *const p`: "p is a const pointer to a const int". Neither may change.',
    ] },
    { t: 'table', head: ['Declaration', '`*p = …` (change the data)', '`p = …` / `p++` (move the pointer)', 'Use'], rows: [
      ['`int *p`', 'yes', 'yes', 'ordinary pointer'],
      ['`const int *p` (= `int const *p`)', '**no**', 'yes', 'read-only access to the data: function parameters such as `strlen(const char *s)`'],
      ['`int *const p`', 'yes', '**no**', 'a pointer fixed to one object: hardware registers'],
      ['`const int *const p`', '**no**', '**no**', 'both fixed: a fixed pointer to read-only data'],
    ] },
    { t: 'p', text: 'A pointer to const only restricts access **through that pointer**. If the object itself is not const, it can still be changed by other means, and the pointer then sees the new value (the second example below shows this).' },
    { t: 'p', text: 'A `T *` converts to `const T *` automatically (adding a promise is safe), but not the other way round without a cast. Mark pointer parameters `const` whenever the function only reads through them: the compiler catches accidental writes and callers can pass read-only data.' },
    { t: 'example', id: 'pointers-const-1', title: 'What const forbids', explain: 'The commented-out lines are compile errors; uncomment one to see the message: "assignment of read-only location" for a write through a pointer to const, "assignment of read-only variable" for moving a const pointer.',
      code: `#include <stdio.h>

int count_char(const char *s, char c)
{
    int n = 0;
    for (; *s != '\\0'; s++)        /* moving s is fine */
        if (*s == c)
            n++;
    /* *s = 'x';                       error: the data is const */
    return n;
}

int main(void)
{
    int x = 1, y = 2;
    const int *read_only = &x;
    int *const fixed = &x;
    read_only = &y;                 /* fine: the pointer can move */
    /* *read_only = 5;                 error */
    *fixed = 7;                     /* fine: the data can change */
    /* fixed = &y;                     error */
    printf("x = %d, *read_only = %d, l's in \\"hello world\\" = %d\\n", x, *read_only, count_char("hello world", 'l'));
    return 0;
}` },
    { t: 'sub', text: 'The forbidden operations' },
    { t: 'p', text: 'This file tries all four forbidden operations at once. It does not compile, so it is shown here as plain code:' },
    { t: 'code', caption: 'err.c', code: `#include <stdio.h>

int main(void)
{
    int x = 1, y = 2;
    const int *pc = &x;        /* pointer to const int */
    int *const cp = &x;        /* const pointer to int */
    const int *const cc = &x;  /* const pointer to const int */
    *pc = 5;
    cp = &y;
    *cc = 5;
    cc = &y;
    printf("%d %d %d\\n", *pc, *cp, *cc);
    return 0;
}` },
    { t: 'p', text: 'gcc reports (gcc 13, `gcc -std=c17 -Wall -Wextra -c err.c`):' },
    { t: 'code', code: `err.c: In function 'main':
err.c:9:9: error: assignment of read-only location '*pc'
    9 |     *pc = 5;
      |         ^
err.c:10:8: error: assignment of read-only variable 'cp'
   10 |     cp = &y;
      |        ^
err.c:11:9: error: assignment of read-only location '*(const int *)cc'
   11 |     *cc = 5;
      |         ^
err.c:12:8: error: assignment of read-only variable 'cc'
   12 |     cc = &y;
      |        ^` },
    { t: 'p', text: '"read-only **location**" means a write through a pointer to const data; "read-only **variable**" means an assignment to a pointer that is itself const. These are errors, not warnings: the program is not built.' },
    { t: 'sub', text: 'Why string functions take const char *' },
    { t: 'p', text: 'The standard library declares every parameter it only reads as a pointer to const: `size_t strlen(const char *s)`, `int strcmp(const char *s1, const char *s2)`, and the source of `char *strcpy(char *dest, const char *src)`. That is a promise in the type: the function will not change your string. It also means you can pass **anything**: a `char` array, a `const char` array, or a string literal. A function that takes plain `char *` cannot be given read-only data without a warning.' },
    { t: 'example', id: 'pointers-const-2', title: 'A const char * parameter accepts every kind of string',
      explain: '`count_vowels` takes `const char *`, so it accepts the modifiable `name`, the read-only `motd` and the string behind `banner`. `view` is a pointer to const, but `name` itself is not const: after `name[0] = \'I\'`, `view` sees the capital I. Moving `view` is allowed because the pointer itself is not const.',
      code: `#include <stdio.h>
#include <string.h>

size_t count_vowels(const char *s)       /* promises not to write through s */
{
    size_t n = 0;
    for (; *s != '\\0'; s++)              /* s itself may move */
        if (strchr("aeiou", *s) != NULL)
            n++;
    return n;
}

int main(void)
{
    char name[] = "interface";           /* modifiable array */
    const char motd[] = "welcome";       /* read-only array */
    const char *const banner = "router"; /* neither the pointer nor the text may change */

    printf("vowels: %zu %zu %zu\\n", count_vowels(name), count_vowels(motd), count_vowels(banner));
    const char *view = name;             /* char * -> const char *: automatic */
    name[0] = 'I';                       /* name is not const: still allowed */
    printf("view sees \\"%s\\"\\n", view);
    view += 2;                           /* moving a pointer to const: fine */
    printf("after view += 2: \\"%s\\", strlen(banner) = %zu\\n", view, strlen(banner));
    return 0;
}` },
    { t: 'p', text: 'The other direction is the dangerous one. If `upcase(char *s)` writes to its argument and you pass the `const char motd[]`, gcc reports:' },
    { t: 'code', code: `up.c:12:12: warning: passing argument 1 of 'upcase' discards 'const' qualifier from pointer target type [-Wdiscarded-qualifiers]
   12 |     upcase(motd);
      |            ^~~~
up.c:3:19: note: expected 'char *' but argument is of type 'const char *'
    3 | void upcase(char *s)
      |             ~~~~~~^` },
    { t: 'sub', text: 'char * to const char * is fine; char ** to const char ** is not' },
    { t: 'p', text: 'Converting `char *` to `const char *` only adds a promise, so it happens automatically. You might expect `char **` to convert to `const char **` in the same way, but C does not allow it implicitly, because it would open a hole in `const`:' },
    { t: 'code', caption: 'hole.c', code: `#include <stdio.h>

int main(void)
{
    const char greeting[] = "hi";
    char *s;
    const char **pp = &s;      /* suppose this were allowed...      */
    *pp = greeting;            /* ...then s points to const data    */
    s[0] = 'H';                /* ...and this writes to it          */
    printf("%s\\n", greeting);
    return 0;
}` },
    { t: 'p', text: 'Through `pp`, the assignment `*pp = greeting` stores the address of read-only data into `s`, a plain `char *`, with no cast anywhere; `s[0] = \'H\'` would then modify a const array. gcc reports:' },
    { t: 'code', code: `hole.c: In function 'main':
hole.c:7:23: warning: initialization of 'const char **' from incompatible pointer type 'char **' [-Wincompatible-pointer-types]
    7 |     const char **pp = &s;      /* suppose this were allowed...      */
      |                       ^` },
    { t: 'p', text: 'gcc 13 reports this as a warning and still builds the program; treat it as an error. C adds `const` implicitly only at the **first** level of pointing; even `char **` to `const char *const *`, which would be safe, gets the same warning from gcc in C (C++ allows it). Where a function needs a `const char **` parameter, pass the address of a `const char *` variable, as `skip_spaces(&p)` does in [[pointer-declarations]].' },

    /* ───────────────────────── bugs ───────────────────────── */
    { t: 'h', slug: 'common-pointer-bugs', text: 'Common pointer bugs', id: 'pointer-bugs' },
    { t: 'table', head: ['Bug', 'Example', 'Prevention'], rows: [
      ['uninitialised pointer', '`int *p; *p = 1;`', 'initialise every pointer: to an object or to `NULL`'],
      ['NULL dereference', '`char *s = strchr(t, \'x\'); *s = \'y\';`', 'check results that may be `NULL`'],
      ['dangling pointer to a local', '`int *f(void) { int x = 1; return &x; }`', 'never return the address of an automatic variable; gcc warns'],
      ['out-of-bounds arithmetic', '`p = a + 10` for `int a[5]`', 'keep pointers within the array or one past the end'],
      ['wrong type', '`double *q = (double *)&i;` then `*q`', 'avoid casts between unrelated pointer types (strict aliasing)'],
      ['`*p++` vs `(*p)++`', '`*p++` moves the pointer', 'parenthesise when you mean the value ([[precedence]])'],
      ['forgetting `&`', '`scanf("%d", n)`', 'gcc `-Wformat` warns'],
    ] },
    { t: 'note', tone: 'tip', title: 'Tools that catch pointer bugs', text: 'Compile with `-Wall -Wextra` and read every warning. While testing, add `-fsanitize=address,undefined -g`: AddressSanitizer reports invalid accesses with the exact line, and UndefinedBehaviorSanitizer reports misaligned and null accesses. The Debugging lesson shows both.' },
    { t: 'exercise', id: 'pointers-ex-dangling', kind: 'fix', title: 'A function that returns a dead address',
      task: '`make_greeting` returns the address of its local array, which no longer exists after the return (gcc warns). Change the function so the **caller** provides the buffer: `void make_greeting(char *out, size_t size, const char *name)`, and update `main`. For `Ada` print `Hi, Ada!`.',
      starter: `#include <stdio.h>

char *make_greeting(const char *name)
{
    char buf[32];
    snprintf(buf, sizeof buf, "Hi, %s!", name);
    return buf;
}

int main(void)
{
    char name[16];
    if (scanf("%15s", name) != 1)
        return 1;
    char *g = make_greeting(name);
    printf("%s\\n", g ? g : "(null)");
    return 0;
}`,
      solution: `#include <stdio.h>

void make_greeting(char *out, size_t size, const char *name)
{
    snprintf(out, size, "Hi, %s!", name);
}

int main(void)
{
    char name[16];
    if (scanf("%15s", name) != 1)
        return 1;
    char g[32];
    make_greeting(g, sizeof g, name);
    printf("%s\\n", g);
    return 0;
}`,
      tests: [{ stdin: 'Ada\n' }, { stdin: 'Linus\n' }, { stdin: 'X\n' }, { stdin: 'Maximilianusxyz\n', label: 'the longest name main accepts (15 characters)' },
        { stdin: '32 Ada\n9 Ada\n8 Ada\n1 Ada\n', fn: true, label: 'make_greeting with a buffer of 32, 9, 8 and 1 bytes: it must respect size' }],
      harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char name[16], out[64];
    int size;
    while (scanf("%d %15s", &size, name) == 2 && size >= 1 && size < 64) {
        memset(out, '#', sizeof out);
        out[63] = '\\0';
        make_greeting(out, (size_t)size, name);
        printf("size %d: \\"%s\\", byte after the buffer: %c\\n", size, out, out[size]);
    }
    return 0;
}
`,
      hints: ['Declare the buffer in `main`, where it lives long enough, and pass it with its size.'],
      explain: 'gcc 13 actually compiles `return buf;` to return a null pointer when it detects this bug, which is why the original prints `(null)`. Other compilers may return the dead address and print garbage. Either way the behaviour is undefined.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'pointers-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'pointers-ex-trim', kind: 'write', title: 'Trim spaces with pointers',
      task: 'Write `char *trim(char *s)`: it removes trailing spaces by writing `\'\\0\'` after the last non-space character, and returns a pointer to the first non-space character (no copying). `main` prints the result in brackets: `   two words  ` becomes `[two words]`.',
      starter: `#include <stdio.h>
#include <string.h>

char *trim(char *s)
{
    /* TODO */
    return s;
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    printf("[%s]\\n", trim(line));
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

char *trim(char *s)
{
    while (*s == ' ')
        s++;
    char *end = s + strlen(s);
    while (end > s && end[-1] == ' ')
        end--;
    *end = '\\0';
    return s;
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    printf("[%s]\\n", trim(line));
    return 0;
}`,
      tests: [{ stdin: '   two words  \n' }, { stdin: 'none\n' }, { stdin: '     \n' }, { stdin: '\n' }, { stdin: 'trail   ', label: 'trailing spaces, no final newline' },
        { stdin: 'a   b\n', label: 'spaces inside are kept' },
        { stdin: '  ab  \n x\n\n', fn: true, label: 'trim must return a pointer into the same buffer' }],
      harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *r = trim(line);
        printf("[%s] starts at offset %d of the buffer\\n", r, (int)(r - line));
    }
    return 0;
}
`,
      hints: ['Advance `s` past leading spaces first.', 'Then move an `end` pointer back from the terminator while the previous character is a space.'] },
    { t: 'exercise', id: 'pointers-ex-sort3', kind: 'modify', level: 'medium', title: 'Extend two-value ordering to three',
      task: '`order2` swaps two `int`s through pointers so that the first is not larger than the second; `main` reads two numbers and prints them in order. Change the program to read **three** numbers and print them in ascending order separated by spaces. Write `void sort3(int *a, int *b, int *c)` that only calls `order2`. For `3 1 2` it prints `1 2 3`.',
      starter: `#include <stdio.h>

void order2(int *p, int *q)
{
    if (*p > *q) {
        int t = *p;
        *p = *q;
        *q = t;
    }
}

int main(void)
{
    int x = 0, y = 0;
    scanf("%d %d", &x, &y);
    order2(&x, &y);
    printf("%d %d\\n", x, y);
    return 0;
}`,
      solution: `#include <stdio.h>

void order2(int *p, int *q)
{
    if (*p > *q) {
        int t = *p;
        *p = *q;
        *q = t;
    }
}

void sort3(int *a, int *b, int *c)
{
    order2(a, b);
    order2(b, c);
    order2(a, b);
}

int main(void)
{
    int x = 0, y = 0, z = 0;
    scanf("%d %d %d", &x, &y, &z);
    sort3(&x, &y, &z);
    printf("%d %d %d\\n", x, y, z);
    return 0;
}`,
      tests: [{ stdin: '3 1 2\n', label: 'mixed' }, { stdin: '1 2 3\n', label: 'already sorted' }, { stdin: '3 2 1\n', label: 'reversed' }, { stdin: '5 5 1\n', label: 'duplicates' }, { stdin: '-1 0 -2\n', label: 'negative numbers' }],
      hints: ['`sort3` already has pointers, so it passes `a`, `b` and `c` to `order2` directly, without `&`.', 'Three calls are enough: order the first pair, then the second pair (the largest is now last), then the first pair again.'],
      explain: 'After `order2(a, b)` and `order2(b, c)` the largest value is in `*c`; one more `order2(a, b)` orders the other two. `sort3` passes on the pointers it received, so `order2` changes `main`\'s variables.' },
    { t: 'quiz', id: 'pointers-assessment', title: 'Pointers: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int x = 4;
    int *p = &x;
    *p = *p * 3;
    printf("%d\\n", x);
    return 0;
}`, options: ['12', '4', '7'], answer: 0, why: '`*p` is `x`, so `*p = *p * 3` triples `x`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a[] = {5, 10, 15, 20};
    int *p = a + 1;
    printf("%d %d %d\\n", *p, p[1], *(p + 2));
    return 0;
}`, options: ['10 15 20', '5 10 15', '10 11 12', '6 7 8'], answer: 0, why: '`p` points to `a[1]`; `p[1]` is `a[2]`; `*(p + 2)` is `a[3]`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
void f(int *p) { p = NULL; }
void g(int **pp) { *pp = NULL; }
int main(void)
{
    int x = 1;
    int *a = &x, *b = &x;
    f(a);
    g(&b);
    printf("%d %d\\n", a != NULL, b != NULL);
    return 0;
}`, options: ['1 0', '0 0', '1 1', '0 1'], answer: 0, why: '`f` changes its own copy of the pointer; `g` changes the caller\'s pointer through its address.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a[] = {1, 2, 3};
    int *p = a;
    int v = *p++;
    printf("%d %d\\n", v, *p);
    return 0;
}`, options: ['1 2', '2 2', '1 1', '2 3'], answer: 0, why: '`*p++` reads `*p` (1), then moves `p` to `a[1]`.' },
      { q: 'What does this print on x86-64?', output: true, code: `#include <stdio.h>
int main(void)
{
    double d[4];
    double *p = &d[0], *q = &d[3];
    printf("%td %td\\n", q - p, (char *)q - (char *)p);
    return 0;
}`, options: ['3 24', '24 24', '3 3', '4 32'], answer: 0, why: 'Pointer difference counts elements (3); as bytes that is 3 × 8 = 24.' },
      { q: 'Which declaration lets you move the pointer but not change the data through it?', options: ['`const char *p`', '`char *const p`', '`char *p`', '`char const *const p`'], answer: 0, why: '`const` before the `*` makes the pointed-to data read-only.' },
      { q: 'Which line has undefined behaviour?', options: ['`int *p; *p = 3;`', '`int x; int *p = &x; *p = 3;`', '`int *p = NULL; if (p) *p = 3;`', '`int a[2]; int *p = a + 2;`'], answer: 0, why: '`p` is uninitialised. (Pointing one past the end, without dereferencing, is allowed.)' },
      { q: '`int a[5]; int *p = a;` Which expression is **not** the same element as `a[2]`?', options: ['`*p + 2`', '`*(p + 2)`', '`p[2]`', '`*(a + 2)`'], answer: 0, why: '`*` binds tighter than `+`, so `*p + 2` is the value of `a[0]` plus 2. The subscript `x[i]` is defined as `*(x + i)`, so the other three all name `a[2]`.', wrong: ['', 'This is exactly the definition of `p[2]`.', '`p[2]` means `*(p + 2)`, and `p` points to `a[0]`.', 'In an expression `a` converts to `&a[0]`, so this is `a[2]`.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Cpu', title: 'Hardware registers', text: 'Firmware writes to devices through pointers to fixed addresses: `*(volatile uint32_t *)0x40021000 = 1;`.' },
      { icon: 'Network', title: 'Packet parsing', text: 'A network stack keeps a pointer into the received buffer and advances it past each header.' },
      { icon: 'Layers', title: 'Large data without copying', text: 'Functions take `const struct big *` instead of a copy of the structure.' },
      { icon: 'Boxes', title: 'Data structures', text: 'Linked lists, trees and hash tables are built from structures that point to each other (Part 2 of the course).' },
      { icon: 'Settings', title: 'Library interfaces', text: 'Output parameters (`int *err`), callbacks (`qsort`) and handles (`FILE *`) are all pointers.' },
      { icon: 'TextCursorInput', title: 'Text processing', text: 'Parsers walk strings with a `const char *` cursor, comparing and advancing it.' },
    ] },
    { t: 'example', id: 'pointers-real-1', title: 'Parsing a packet header with a cursor', explain: 'A pointer `p` walks through a byte buffer; each field is read from the current position and the pointer advances by the field size. Multi-byte fields are in network byte order, so they are assembled from bytes ([[network-byte-order]]).',
      code: `#include <stdio.h>
#include <stdint.h>

static uint16_t read16(const uint8_t **p)
{
    uint16_t v = (uint16_t)((*p)[0] << 8 | (*p)[1]);
    *p += 2;
    return v;
}

int main(void)
{
    /* a UDP header: source port, destination port, length, checksum */
    const uint8_t packet[] = { 0xC0, 0x35, 0x00, 0x35, 0x00, 0x1C, 0xAB, 0xCD };
    const uint8_t *p = packet;
    uint16_t src = read16(&p), dst = read16(&p), len = read16(&p), sum = read16(&p);
    printf("src %u, dst %u (DNS), length %u, checksum 0x%04X, read %td bytes\\n", src, dst, len, sum, p - packet);
    return 0;
}` },
  ],
};
