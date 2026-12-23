import type { Block } from '../../lessons';

/* Pages of the build-your-own lesson: the byte-block functions of <string.h>. */
export const memoryPages: Block[] = [
  /* ───────────────────────── memcpy / memmove ───────────────────────── */
  { t: 'h', slug: 'my-memcpy-and-memmove', text: 'memcpy and memmove: copying bytes, with and without overlap', id: 'build-memmove' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Copy exactly `n` bytes from `src` to `dst`, whatever they contain: an `int`, a structure, part of a string, zero bytes included. The parameters are `void *`, so any object pointer can be passed ([[void-pointers]]). `memcpy` may assume the two ranges do not overlap; `memmove` must give the right result even when they do.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Convert both pointers to `unsigned char *`: a `void *` cannot be dereferenced or moved, and `unsigned char` is the type for looking at raw bytes ([[object-representation]]).',
    'memcpy: copy `n` bytes from the first to the last.',
    'memmove: if `dst` is **before** `src`, copying forwards is safe. If `dst` is **after** `src`, start at the end and copy **backwards**, so that no source byte is overwritten before it has been read.',
  ] },
  { t: 'sub', text: 'Initial memory state: an overlapping move' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6'], rows: [['`char buf[10] = "abcdef"`', 'a', 'b', 'c', 'd', 'e', 'f', '\\0'], ['source: `buf + 0`, 4 bytes', '▲', '▲', '▲', '▲', '', '', ''], ['destination: `buf + 2`', '', '', '▲', '▲', '▲', '▲', '']] },
  { t: 'p', text: 'Bytes 2 and 3 belong to both ranges. A forward copy writes `buf[2]` (overwriting `c`) before it reads `buf[2]` as a source byte.' },
  { t: 'example', id: 'build-memmove-1', title: 'mem_copy and mem_move', explain: 'Moving `abcd` two places to the right with `mem_move` gives `ababcd`: the backward copy writes `d`, `c`, `b`, `a` in that order, so each source byte is read before it is overwritten. The same call with `mem_copy`, which copies forwards, gives `ababab`: when it reaches `buf[2]` and `buf[3]` as source bytes, they already hold the copied `a` and `b`. (This is our own byte loop, so the result is defined; calling the standard `memcpy` with overlapping ranges would be undefined behaviour and could give anything.) Moving to the left, `mem_move(buf, buf + 2, 4)`, copies forwards and is correct. The last part copies a whole `struct` and an `int` array: memcpy does not care about types or zero bytes.',
    code: `#include <stdio.h>
#include <string.h>

void *mem_copy(void *dst, const void *src, size_t n)
{
    unsigned char *d = dst;
    const unsigned char *s = src;
    while (n-- > 0)
        *d++ = *s++;
    return dst;
}

void *mem_move(void *dst, const void *src, size_t n)
{
    unsigned char *d = dst;
    const unsigned char *s = src;
    if (d < s) {
        while (n-- > 0)
            *d++ = *s++;
    } else if (d > s) {
        d += n;
        s += n;
        while (n-- > 0)
            *--d = *--s;
    }
    return dst;
}

struct point { int x, y; };

int main(void)
{
    char a[10] = "abcdef";
    mem_move(a + 2, a, 4);
    printf("mem_move right: %s\\n", a);

    char b[10] = "abcdef";
    mem_copy(b + 2, b, 4);
    printf("mem_copy right: %s\\n", b);

    char c[10] = "abcdef";
    mem_move(c, c + 2, 4);
    printf("mem_move left : %s\\n", c);

    struct point p = { 3, 4 }, q;
    mem_copy(&q, &p, sizeof p);
    int x[3] = { 10, 0, 30 }, y[3];
    mem_copy(y, x, sizeof x);
    printf("q = (%d, %d), y = %d %d %d\\n", q.x, q.y, y[0], y[1], y[2]);
    return 0;
}
`, tryThis: ['Move 4 bytes from `a + 1` to `a + 3` and predict both results first.'] },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Set `src`, `dst` and `n` in the memmove preset. Tick *copy forwards anyway* to see the corruption a forward copy causes when the destination is after the source. The memcpy preset copies between two separate arrays; make `n` larger than either to see where it stops.' },
  { t: 'visual', name: 'implLab', preset: 'memmove' },
  { t: 'visual', name: 'implLab', preset: 'memcpy' },
  { t: 'trace', id: 'build-trace-memmove', title: 'The backward copy, recorded with gdb', watch: ['buf'],
    explain: 'gdb shows `buf` after every line. During the backward loop, `d` and `s` start one past the end of their ranges and are decremented before each copy: watch `buf[5]`, `buf[4]`, `buf[3]` and `buf[2]` change in that order.',
    code: `#include <stdio.h>

void *mem_move(void *dst, const void *src, size_t n)
{
    unsigned char *d = dst;
    const unsigned char *s = src;
    if (d < s) {
        while (n-- > 0)
            *d++ = *s++;
    } else if (d > s) {
        d += n;
        s += n;
        while (n-- > 0)
            *--d = *--s;
    }
    return dst;
}

char buf[8] = "abcdef";

int main(void)
{
    mem_move(buf + 2, buf, 4);
    printf("%s\\n", buf);
    return 0;
}
` },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**`n == 0`**: nothing is read or written (the pointers must still be valid).',
    '**`dst == src`**: memmove does nothing; memcpy with identical pointers is formally undefined (they overlap).',
    '**Comparing pointers with `<`** is only defined within one array. The standard `memmove` is written by the library authors, who know how addresses work on their platform; our version uses `<` and is correct when both pointers are into the same array, which is the only case where overlap can happen.',
    '**Sizes**: copy `sizeof x` bytes, not the number of elements: `mem_copy(y, x, 3)` copies only 3 bytes of a 12-byte `int` array.',
  ] },
  { t: 'sub', text: 'Compared with the standard functions' },
  { t: 'table', head: ['', '`mem_copy` / `mem_move`', '[[fn:memcpy-memmove|memcpy / memmove]]'], rows: [
    ['Overlap', '`mem_copy` corrupts, `mem_move` is correct', '`memcpy`: undefined behaviour; `memmove`: correct'],
    ['Speed', 'one byte per iteration', 'aligned 8 to 64-byte chunks; compilers often replace small fixed-size calls by a few move instructions'],
    ['Why memcpy exists', '–', 'it may assume no overlap, and the compiler may use that, so it can be faster'],
  ] },
  { t: 'exercise', id: 'build-ex-memmove', kind: 'fix', level: 'hard', title: 'Make mem_move survive overlap',
    task: '`mem_move` always copies forwards, so moving bytes to the **right** inside one buffer corrupts them. `main` reads a word and a shift `k`, moves the word `k` places to the right inside a 32-byte buffer (filling the gap with `-`), and prints the buffer. For `abcdef 2` it should print `[--abcdef]`. Fix `mem_move` so that it is correct for any overlap.',
    starter: `#include <stdio.h>
#include <string.h>

void *mem_move(void *dst, const void *src, size_t n)
{
    unsigned char *d = dst;
    const unsigned char *s = src;
    while (n-- > 0)
        *d++ = *s++;
    return dst;
}

int main(void)
{
    char buf[32];
    unsigned k;
    while (scanf("%20s %u", buf, &k) == 2 && k <= 10) {
        size_t len = strlen(buf);
        mem_move(buf + k, buf, len + 1);       /* move the text and its '\\0' */
        memset(buf, '-', k);
        printf("[%s]\\n", buf);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

void *mem_move(void *dst, const void *src, size_t n)
{
    unsigned char *d = dst;
    const unsigned char *s = src;
    if (d < s) {
        while (n-- > 0)
            *d++ = *s++;
    } else if (d > s) {
        d += n;
        s += n;
        while (n-- > 0)
            *--d = *--s;
    }
    return dst;
}

int main(void)
{
    char buf[32];
    unsigned k;
    while (scanf("%20s %u", buf, &k) == 2 && k <= 10) {
        size_t len = strlen(buf);
        mem_move(buf + k, buf, len + 1);       /* move the text and its '\\0' */
        memset(buf, '-', k);
        printf("[%s]\\n", buf);
    }
    return 0;
}
`,
    tests: [{ stdin: 'abcdef 2\n' }, { stdin: 'hello 1\n' }, { stdin: 'xy 5\nlonger 0\n', label: 'no overlap, and a shift of 0' },
      { stdin: 'abcdefgh 3 0\nabcdefgh 0 3\nabcdefgh 1 1\n', fn: true, label: 'mem_move called directly: right, left and in place' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char text[24];
    unsigned to, from;
    while (scanf("%20s %u %u", text, &to, &from) == 3) {
        char buf[32];
        memset(buf, '.', sizeof buf);
        memcpy(buf, text, strlen(text));
        void *r = mem_move(buf + to, buf + from, 5);
        printf("move 5 bytes from %u to %u: %.12s, returns dst: %s\\n", from, to, buf, r == buf + to ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['Copying forwards is only safe when the destination starts before the source.', 'Otherwise point both pointers one past the end of their ranges and copy with `*--d = *--s`.'],
    explain: 'The fix decides the direction from the order of the two addresses, which is exactly what library `memmove` implementations do.' },

  /* ───────────────────────── memset ───────────────────────── */
  { t: 'h', slug: 'my-memset', text: 'memset: filling bytes', id: 'build-memset' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Set each of the first `n` bytes at `dst` to the value `c` converted to `unsigned char`, and return `dst`. It works on **bytes**, not on elements: that is both its use and its trap.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: ['Convert `dst` to `unsigned char *`.', 'Store `(unsigned char)c` `n` times, moving the pointer each time.'] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6', '7'], rows: [['`char buf[8] = "hello"`', 'h', 'e', 'l', 'l', 'o', '\\0', '\\0', '\\0']] },
  { t: 'example', id: 'build-memset-1', title: 'mem_fill, and the int trap', explain: 'Filling 3 bytes of "hello" with `*` gives `***lo`. Filling an `int` array with 0 gives zeros, because every byte of 0 is 0. Filling it with 1 does **not** give 1s: each 4-byte `int` becomes `0x01010101`, which is 16843009. -1 works by accident: every byte becomes `0xFF`, and an `int` with all bits set is -1 in two\'s complement ([[twos-complement]]).',
    code: `#include <stdio.h>

void *mem_fill(void *dst, int c, size_t n)
{
    unsigned char *d = dst;
    while (n-- > 0)
        *d++ = (unsigned char)c;
    return dst;
}

int main(void)
{
    char s[8] = "hello";
    mem_fill(s, '*', 3);
    printf("%s\\n", s);

    int a[3];
    mem_fill(a, 0, sizeof a);
    printf("fill 0 : %d %d %d\\n", a[0], a[1], a[2]);
    mem_fill(a, 1, sizeof a);
    printf("fill 1 : %d %d %d (0x%x)\\n", a[0], a[1], a[2], (unsigned)a[0]);
    mem_fill(a, -1, sizeof a);
    printf("fill -1: %d %d %d\\n", a[0], a[1], a[2]);
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'visual', name: 'implLab', preset: 'memset' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**`n` is in bytes**: pass `sizeof a`, or `count * sizeof *p` for a heap block; never the element count.',
    '**`c` greater than 255**: only the low 8 bits are used (`0x141` stores `0x41`, `A`).',
    '**Zeroing a `double` or a pointer** with memset gives 0.0 and a null pointer on every common platform, but the C standard does not promise it. `= {0}` initialisation is the portable way ([[zero-initialization]]).',
    '**Clearing a password**: a compiler may remove a memset of memory that is never read again. Security code uses special functions for that.',
  ] },
  { t: 'sub', text: 'Compared with the standard memset' },
  { t: 'p', text: 'Same behaviour as [[fn:memset]]. Compilers recognise loops like `mem_fill` and may even replace them with a call to the real `memset`.' },
  { t: 'exercise', id: 'build-ex-memset', kind: 'complete', level: 'easy', title: 'Mask all but the last four characters',
    task: 'Complete `mem_fill` (do not call `memset`). `main` masks a card or account number so that only its last 4 characters stay visible: for `1234567812345678` it prints `************5678`. Strings of 4 characters or fewer are printed unchanged.',
    starter: `#include <stdio.h>
#include <string.h>

void *mem_fill(void *dst, int c, size_t n)
{
    /* TODO */
    (void)c; (void)n;
    return dst;
}

int main(void)
{
    char s[64];
    while (scanf("%63s", s) == 1) {
        size_t len = strlen(s);
        if (len > 4)
            mem_fill(s, '*', len - 4);
        printf("%s\\n", s);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

void *mem_fill(void *dst, int c, size_t n)
{
    unsigned char *d = dst;
    while (n-- > 0)
        *d++ = (unsigned char)c;
    return dst;
}

int main(void)
{
    char s[64];
    while (scanf("%63s", s) == 1) {
        size_t len = strlen(s);
        if (len > 4)
            mem_fill(s, '*', len - 4);
        printf("%s\\n", s);
    }
    return 0;
}
`,
    tests: [{ stdin: '1234567812345678\n' }, { stdin: 'abc\n', label: 'too short to mask' }, { stdin: 'ACCOUNT-0042 12345\n' },
      { stdin: '5 65\n0 66\n3 321\n', fn: true, label: 'mem_fill called directly: count, value' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    size_t n;
    int c;
    while (scanf("%zu %d", &n, &c) == 2) {
        char buf[12];
        memset(buf, '.', sizeof buf - 1);
        buf[sizeof buf - 1] = '\\0';
        void *r = mem_fill(buf, c, n);
        printf("fill %zu with %d: [%s] returns dst: %s\\n", n, c, buf, r == buf ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['Use an `unsigned char *` to walk the bytes.', 'Store `(unsigned char)c`, so that 321 stores 65 (`A`).'],
    explain: 'The harness checks the count, the conversion to `unsigned char` (321 is stored as 65) and the return value.' },

  /* ───────────────────────── memcmp ───────────────────────── */
  { t: 'h', slug: 'my-memcmp', text: 'memcmp: comparing bytes', id: 'build-memcmp' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Compare the first `n` bytes of two objects as `unsigned char` values: negative, zero or positive, like `strcmp`, but `\'\\0\'` is an ordinary byte, and both objects must really have `n` bytes.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: ['For i from 0 to n - 1: if the bytes differ, return their difference.', 'If all n bytes are equal, return 0.'] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3'], rows: [['`a` = "abc"', 'a', 'b', 'c', '\\0'], ['`b` = "abd"', 'a', 'b', 'd', '\\0']] },
  { t: 'example', id: 'build-memcmp-1', title: 'mem_compare versus str_compare', explain: '`"ab\\0x"` and `"ab\\0y"` are equal as **strings** (both are "ab"), but `mem_compare` over 4 bytes looks past the zero and finds `x` < `y`. Comparing two `int` arrays byte by byte only says whether they are equal: on a little-endian machine the first byte of 256 is 0 and of 1 is 1, so 256 "sorts" before 1. Use memcmp for equality of raw data, not for ordering numbers.',
    code: `#include <stdio.h>

int mem_compare(const void *a, const void *b, size_t n)
{
    const unsigned char *p = a, *q = b;
    for (size_t i = 0; i < n; i++)
        if (p[i] != q[i])
            return p[i] - q[i];
    return 0;
}

int main(void)
{
    char s[] = "ab\\0x", t[] = "ab\\0y";
    printf("as 4 bytes: %d\\n", mem_compare(s, t, 4));
    printf("first 3   : %d\\n", mem_compare(s, t, 3));

    int x[2] = { 256, 7 }, y[2] = { 1, 7 };
    printf("ints equal? %s\\n", mem_compare(x, y, sizeof x) == 0 ? "yes" : "no");
    printf("byte order says 256 %s 1\\n", mem_compare(x, y, sizeof x) < 0 ? "<" : ">");
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Set `n` larger than one of the arrays: the lab refuses before starting, because the standard memcmp may read all `n` bytes even when an early byte already differs.' },
  { t: 'visual', name: 'implLab', preset: 'memcmp' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**`n == 0`**: returns 0.',
    '**Structures**: two structs with equal members can compare unequal, because their padding bytes may differ ([[struct-padding]]). Compare member by member.',
    '**Floating point**: `0.0` and `-0.0` are equal numbers with different bytes; two NaNs may have equal bytes but are never equal numbers.',
  ] },
  { t: 'sub', text: 'Compared with the standard memcmp' },
  { t: 'p', text: '[[fn:memcmp]] returns results with the same sign. Neither version is constant-time: it returns at the first difference, so code comparing secrets (passwords, keys) must use a comparison that always looks at every byte.' },
  { t: 'exercise', id: 'build-ex-memcmp', kind: 'complete', level: 'medium', title: 'Compare n bytes',
    task: 'Complete `mem_compare` without calling the library. Each input line holds `n`, then two words; `main` copies each word into a 16-byte zero-filled buffer and prints whether the first `n` bytes are `less`, `equal` or `greater`. For `3 abc abd` it prints `3 bytes: less`.',
    starter: `#include <stdio.h>
#include <string.h>

int mem_compare(const void *a, const void *b, size_t n)
{
    /* TODO */
    (void)a; (void)b; (void)n;
    return 0;
}

int main(void)
{
    size_t n;
    char w1[16], w2[16];
    while (scanf("%zu %15s %15s", &n, w1, w2) == 3 && n <= 16) {
        char a[16] = { 0 }, b[16] = { 0 };
        memcpy(a, w1, strlen(w1));
        memcpy(b, w2, strlen(w2));
        int r = mem_compare(a, b, n);
        printf("%zu bytes: %s\\n", n, r < 0 ? "less" : r > 0 ? "greater" : "equal");
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

int mem_compare(const void *a, const void *b, size_t n)
{
    const unsigned char *p = a, *q = b;
    for (size_t i = 0; i < n; i++)
        if (p[i] != q[i])
            return p[i] - q[i];
    return 0;
}

int main(void)
{
    size_t n;
    char w1[16], w2[16];
    while (scanf("%zu %15s %15s", &n, w1, w2) == 3 && n <= 16) {
        char a[16] = { 0 }, b[16] = { 0 };
        memcpy(a, w1, strlen(w1));
        memcpy(b, w2, strlen(w2));
        int r = mem_compare(a, b, n);
        printf("%zu bytes: %s\\n", n, r < 0 ? "less" : r > 0 ? "greater" : "equal");
    }
    return 0;
}
`,
    tests: [{ stdin: '3 abc abd\n' }, { stdin: '2 abc abd\n', label: 'difference beyond n' }, { stdin: '5 abc abcd\n', label: 'past the end of a word' }, { stdin: '4 zeta Alpha\n0 x y\n' },
      { stdin: '3 abc abd\n3 abd abc\n6 same same\n1 Q q\n5 ab abcde\n', fn: true, label: 'the sign of mem_compare itself' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    size_t n;
    char w1[16], w2[16];
    while (scanf("%zu %15s %15s", &n, w1, w2) == 3) {
        unsigned char a[16], b[16];
        memset(a, 0xF0, sizeof a);       /* bytes above 127: the comparison must be unsigned */
        memset(b, 0xF0, sizeof b);
        memcpy(a, w1, strlen(w1));
        memcpy(b, w2, strlen(w2));
        a[strlen(w1)] = 0x90;
        int r = mem_compare(a, b, n);
        printf("%zu: sign %d\\n", n, (r > 0) - (r < 0));
    }
    return 0;
}
`,
    hints: ['Walk with `const unsigned char *` pointers: bytes above 127 must compare as large values.', 'Return at the first difference; after the loop return 0.'],
    explain: 'The harness puts bytes above 127 into the buffers: a version that compares plain (signed) `char` gets the sign wrong for them.' },
];
