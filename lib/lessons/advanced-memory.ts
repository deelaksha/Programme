import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'advanced-memory',
  group: 'C in depth',
  title: 'Advanced memory management',
  icon: 'Cpu',
  color: '#5c940d',
  tagline: 'Alignment and aligned_alloc, object representation, effective types and strict aliasing, size calculations that cannot overflow, realloc that moves or fails, several pointers to one block, and the dynamic data structures built from them.',
  minutes: 85,
  keyPoints: [
    'Every type has an **alignment**: its objects must start at a multiple of it. `malloc` returns memory aligned for any standard type (`_Alignof(max_align_t)`, 16 on x86-64); `aligned_alloc(a, size)` asks for a stronger alignment and is released with `free`.',
    'Every object is a sequence of bytes, its **object representation**. Reading those bytes through `unsigned char *` is always allowed; equal values can have different bytes (`0.0` and `-0.0`, padding).',
    'An object may be accessed only through an lvalue of its **effective type** (or a compatible, signed/unsigned, qualified or character type). Breaking this **strict aliasing** rule is undefined behaviour; use `memcpy`, a union or `unsigned char` to reinterpret bytes.',
    'Compute sizes as `count * sizeof *p`, and check `count > SIZE_MAX / sizeof *p` **before** multiplying: an overflowing size wraps around to a small number and `malloc` happily returns a small block.',
    '`malloc(0)` may return `NULL` or a unique pointer that must not be dereferenced: implementation-defined. Do not rely on either.',
    '`realloc` either grows in place, moves the data to a new block (freeing the old one), or fails and returns `NULL` leaving the old block untouched. Always assign the result to a temporary first.',
    'Copying a pointer never copies the block. Exactly one owner frees it; after `free` every copy of the address is dangling, and any pointer into a block that `realloc` moved is invalid.',
  ],
  blocks: [
    { t: 'p', text: 'The [[lesson:dynamic-memory]] lesson covered `malloc`, `calloc`, `realloc`, `free`, ownership and the classic bugs. This lesson goes one level deeper: what the bytes of an object are and which pointers may read them, how to ask for specially aligned memory, how to compute a size that cannot silently wrap, what exactly happens when `realloc` moves or fails, and how to build the dynamic structures that real programs use: growing arrays and strings, matrices, arrays of strings, arrays of structures and deep copies.' },
    { t: 'p', text: 'Background used throughout: [[memory-regions]], [[malloc-free-usage]], [[calloc-realloc]], [[ownership]], [[memory-bugs]], [[endianness]] and [[struct-padding]].' },

    /* ───────────────────────── alignment ───────────────────────── */
    { t: 'h', slug: 'alignment-and-aligned-alloc', text: 'Alignment requirements and aligned_alloc', id: 'aligned-allocation' },
    { t: 'p', text: 'The **alignment** of a type is a power of two: objects of that type must start at an address that is a multiple of it. The hardware loads an aligned `double` (alignment 8) in one access; on some CPUs a misaligned load is slow, and on others it faults. C exposes the value as `_Alignof(type)` (`alignof` with [[hdr:stdalign-h]], [[kw:alignof]]), and the compiler pads structures to respect it ([[struct-padding]]).' },
    { t: 'table', head: ['Type (x86-64 gcc)', 'sizeof', '_Alignof'], rows: [
      ['`char`', '1', '1'], ['`short`', '2', '2'], ['`int`, `float`', '4', '4'], ['`long`, `double`, any pointer', '8', '8'],
      ['`long double`', '16', '16'], ['`max_align_t`', '32', '16: the strictest standard alignment'],
    ] },
    { t: 'p', text: '**What malloc guarantees.** `malloc`, `calloc` and `realloc` return memory suitably aligned for **any** object type whose alignment is at most `_Alignof(max_align_t)` (16 with gcc on x86-64). That is why `malloc(n * sizeof(double))` can be used as a `double` array without thinking about alignment.' },
    { t: 'p', text: '**When that is not enough.** Some uses want more: a structure declared with `_Alignas(64)` ([[kw:alignas]]) so that it occupies its own cache line, buffers for SIMD instructions that require 32- or 64-byte alignment, or data handed to hardware with its own rules. C11 added `aligned_alloc` to [[hdr:stdlib-h]] for this ([[fn:aligned-alloc]]):' },
    { t: 'code', code: `void *aligned_alloc(size_t alignment, size_t size);

/* 64-byte aligned room for 128 doubles (1024 bytes, a multiple of 64) */
double *v = aligned_alloc(64, 128 * sizeof *v);
if (v == NULL) { /* unsupported alignment or out of memory */ }
...
free(v);                      /* released with plain free */` },
    { t: 'list', items: [
      '`alignment` must be a valid alignment supported by the implementation (a power of two such as 16, 32, 64, 4096). An unsupported value makes it return `NULL`.',
      '`size`: C11 required it to be a multiple of `alignment`; C17 relaxed that, but some C libraries still reject other sizes. Round the size up to a multiple of the alignment and the call is portable.',
      'The memory is uninitialised, like `malloc`, and is released with `free` (there is no `aligned_free` in standard C). `realloc` on it is allowed but does **not** keep the stronger alignment.',
    ] },
    { t: 'example', id: 'advanced-memory-align-1', title: 'Checking alignment with uintptr_t', explain: 'The alignments printed are fixed by the x86-64 ABI. Converting a pointer to `uintptr_t` gives an integer whose remainder by the alignment says whether the address is a multiple of it (the mapping from pointers to integers is implementation-defined, but on flat-memory systems it is the address). The `aligned_alloc` block is a multiple of 64; `malloc` only promises 16. `struct Line` asks for 64 with `_Alignas`, so `sizeof` becomes 64 as well.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <stddef.h>
#include <stdint.h>
#include <stdalign.h>

struct Line {
    alignas(64) int counter;      /* wants its own 64-byte cache line */
};

int main(void)
{
    printf("alignof: char %zu, int %zu, double %zu, long double %zu, max_align_t %zu\\n",
           alignof(char), alignof(int), alignof(double), alignof(long double), alignof(max_align_t));
    printf("struct Line: sizeof %zu, alignof %zu\\n", sizeof(struct Line), alignof(struct Line));

    double *v = aligned_alloc(64, 128 * sizeof *v);
    char *m = malloc(100);
    if (v == NULL || m == NULL)
        return 1;
    printf("aligned_alloc(64, ...) is a multiple of 64: %s\\n", (uintptr_t)v % 64 == 0 ? "yes" : "no");
    printf("malloc(100) is a multiple of %zu: %s\\n", alignof(max_align_t),
           (uintptr_t)m % alignof(max_align_t) == 0 ? "yes" : "no");
    free(v);
    free(m);
    return 0;
}
` },
    { t: 'p', text: 'A misaligned access through a pointer is undefined behaviour even on x86-64, where the hardware would tolerate it: `int *p = (int *)(bytes + 1); *p = 5;` may be compiled into instructions that require alignment. To read an `int` from an arbitrary byte position, `memcpy` it out ([[fn:memcpy-memmove]]), as the next pages do.' },

    /* ───────────────────────── object representation ───────────────────────── */
    { t: 'h', slug: 'object-representation', text: 'Object representation: the bytes of an object', id: 'object-representation' },
    { t: 'p', text: 'Every object is stored as `sizeof` bytes. The standard calls those bytes the **object representation**, and the meaning they have for the object\'s type its **value**. [[memory-addresses]] and [[endianness]] showed the bytes of an `int`. Three facts matter for advanced code:' },
    { t: 'list', items: [
      '**Character types may read anything.** Any object may be inspected byte by byte through an `unsigned char *`. This is how `memcpy`, `memcmp`, hashing and serialisation work.',
      '**Equal values need not have equal bytes.** `0.0 == -0.0` is true but the sign bit differs; two structures with equal members can differ in their padding bytes, whose values are unspecified.',
      '**Equal bytes need not be equal values.** A `double` NaN compares unequal to itself even when both bytes are identical ([[inf-nan]]).',
    ] },
    { t: 'example', id: 'advanced-memory-repr-1', title: 'Looking at the bytes', explain: 'The `int` 0x11223344 is stored least significant byte first on x86-64 (little-endian). `-1` is all ones in two\'s complement. `1.0` as a `double` is `3ff0000000000000`, printed backwards because of byte order. `0.0` and `-0.0` compare **equal** as values but `memcmp` finds different bytes: the sign bit. The `show` function receives a `const void *` and reads through `const unsigned char *`, which is always allowed.',
      code: `#include <stdio.h>
#include <string.h>

static void show(const char *label, const void *obj, size_t n)
{
    const unsigned char *b = obj;          /* character access: always allowed */
    printf("%-8s", label);
    for (size_t i = 0; i < n; i++)
        printf(" %02x", b[i]);
    printf("\\n");
}

int main(void)
{
    int i = 0x11223344, m = -1;
    double one = 1.0, z = 0.0, nz = -0.0;
    show("int", &i, sizeof i);
    show("-1", &m, sizeof m);
    show("1.0", &one, sizeof one);
    show("0.0", &z, sizeof z);
    show("-0.0", &nz, sizeof nz);
    printf("0.0 == -0.0: %d, same bytes: %d\\n", z == nz, memcmp(&z, &nz, sizeof z) == 0);
    return 0;
}
` },
    { t: 'note', tone: 'warn', title: 'Do not compare structures with memcmp', text: 'Padding bytes hold unspecified values, so two structures with equal members can have different bytes, and `memcmp` reports them as different. Compare member by member. (If both objects were cleared with `memset` or created with `calloc` and only members were assigned since, the padding is usually still zero, but the standard does not promise that it stays so.)' },

    /* ───────────────────────── effective type ───────────────────────── */
    { t: 'h', slug: 'effective-types', text: 'Effective types', id: 'effective-type' },
    { t: 'p', text: 'The compiler needs to know which type the bytes at an address "are" so that it may assume, for example, that writing through a `float *` cannot change an `int`. C calls this the **effective type** of the object being accessed:' },
    { t: 'table', head: ['Object', 'Its effective type'], rows: [
      ['A declared variable (`int n;`, `struct P p;`)', 'its declared type, forever'],
      ['Allocated memory (`malloc`, `calloc`, `realloc`), first written through an lvalue of type T', 'T, for that write and every later read, until it is written again with another type'],
      ['Allocated memory filled with `memcpy`/`memmove` or as an array of characters', 'the effective type of the source object (if it had one)'],
      ['Allocated memory never written', 'none yet: the next write gives it one'],
    ] },
    { t: 'p', text: 'So a declared object keeps its type, but a heap block can be **reused** for another type: store doubles into it after you are done with the ints, and from then on it holds doubles. What you may not do is write it as one type and read it as an unrelated one.' },
    { t: 'example', id: 'advanced-memory-effective-1', title: 'Reusing one heap block for another type', explain: 'The block is first written through `int *`: its effective type is `int` and it is read as `int`. Then the same bytes are written through `double *`: that store changes the effective type to `double`, and reading as `double` is valid. Reading the old ints after that (through `ints`) would be undefined: they no longer exist. 16 bytes hold either 4 ints or 2 doubles, and `malloc`\'s alignment suits both.',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    void *block = malloc(16);
    if (block == NULL)
        return 1;

    int *ints = block;                  /* phase 1: four ints */
    for (int i = 0; i < 4; i++)
        ints[i] = (i + 1) * 100;
    printf("as ints:    %d %d %d %d\\n", ints[0], ints[1], ints[2], ints[3]);

    double *ds = block;                 /* phase 2: reuse for two doubles */
    ds[0] = 2.5;
    ds[1] = -1.25;                      /* the bytes now hold doubles */
    printf("as doubles: %.2f %.2f\\n", ds[0], ds[1]);

    free(block);
    return 0;
}
` },

    /* ───────────────────────── strict aliasing ───────────────────────── */
    { t: 'h', slug: 'strict-aliasing', text: 'Strict aliasing: which pointers may read an object', id: 'strict-aliasing' },
    { t: 'p', text: 'Two lvalues **alias** when they refer to the same bytes. C17 6.5p7 lists the only lvalue types through which an object may be accessed. Anything else is undefined behaviour; this is the **strict aliasing rule**:' },
    { t: 'list', items: [
      'a type **compatible** with the effective type ([[compatible-types]]), possibly with `const`/`volatile` added;',
      'the **signed or unsigned** version of it (`unsigned int` for an `int`);',
      'a struct or union type that contains such a member;',
      'a **character type** (`char`, `signed char`, `unsigned char`).',
    ] },
    { t: 'p', text: 'The rule exists for speed. Because a `float *` may not point to an `int`, the compiler can keep an `int` in a register across a store through a `float *`. That is exactly what makes "type punning" through a pointer cast break:' },
    { t: 'code', code: `int f(int *i, float *x)
{
    *i = 1;
    *x = 0.0f;       /* the compiler may assume this cannot change *i ... */
    return *i;       /* ... so with -O2 gcc returns the constant 1 */
}

int n;
f(&n, (float *)&n);  /* UNDEFINED: n is read and written as a float */`, caption: 'Undefined behaviour: the result depends on the optimisation level. Do not rely on any output.' },
    { t: 'code', code: `float  f = 1.0f;
uint32_t bits = *(uint32_t *)&f;   /* UNDEFINED: reads a float through uint32_t */

char buf[8];
int v = *(int *)(buf + 1);         /* UNDEFINED twice: wrong effective type and misaligned */`, caption: 'Two more forms of the same mistake. Both often "work" at -O0, which is what makes them dangerous.' },
    { t: 'p', text: 'There are three correct ways to reinterpret bytes. All are well defined, and compilers turn the `memcpy` into a single register move:' },
    { t: 'example', id: 'advanced-memory-alias-1', title: 'Reinterpreting a float three correct ways', explain: '`memcpy` copies the 4 bytes of `f` into a `uint32_t`: the result is IEEE 754 single precision `1.0`, `0x3f800000` ([[ieee754]]). A union stores through `f` and reads through `u`: C (unlike C++) defines this as reinterpreting the bytes. The third way reads the bytes as `unsigned char`, which is always allowed, and rebuilds the value; it shows the little-endian order. Finally, an `int` is read from an odd offset of a byte buffer with `memcpy`, avoiding the misaligned, wrongly typed read.',
      code: `#include <stdio.h>
#include <string.h>
#include <stdint.h>

int main(void)
{
    float f = 1.0f;

    uint32_t a;
    memcpy(&a, &f, sizeof a);                       /* 1: memcpy */
    printf("memcpy : 0x%08x\\n", (unsigned)a);

    union { float f; uint32_t u; } pun = { .f = f };  /* 2: union */
    printf("union  : 0x%08x\\n", (unsigned)pun.u);

    const unsigned char *b = (const unsigned char *)&f; /* 3: bytes */
    uint32_t c = (uint32_t)b[0] | (uint32_t)b[1] << 8 | (uint32_t)b[2] << 16 | (uint32_t)b[3] << 24;
    printf("bytes  : %02x %02x %02x %02x -> 0x%08x\\n", b[0], b[1], b[2], b[3], (unsigned)c);

    unsigned char buf[8] = { 0xAA, 0x2A, 0x00, 0x00, 0x00, 0xBB };
    int v;
    memcpy(&v, buf + 1, sizeof v);                  /* unaligned read, done right */
    printf("int at offset 1: %d\\n", v);
    return 0;
}
` },
    { t: 'p', text: 'gcc\'s `-fno-strict-aliasing` turns the optimisation off (the Linux kernel builds with it), and `-Wstrict-aliasing` warns about some violations. Neither makes such code portable; the three forms above are.' },

    /* ───────────────────────── size calculations ───────────────────────── */
    { t: 'h', slug: 'allocation-size-calculations', text: 'Allocation size calculations and overflow', id: 'allocation-overflow' },
    { t: 'p', text: 'Every allocation size is a calculation, and `size_t` arithmetic is unsigned: when a product exceeds `SIZE_MAX` it does not fail, it **wraps around** modulo 2⁶⁴ ([[unsigned-wraparound]]). If `count` comes from input or a file, an attacker can choose it so that `count * sizeof(struct Item)` wraps to a small number. `malloc` then succeeds with a tiny block, and the loop that fills `count` items writes far past its end: a classic security hole.' },
    { t: 'table', head: ['Write', 'Not', 'Why'], rows: [
      ['`malloc(count * sizeof *p)`', '`malloc(count * sizeof(struct Item))`', 'follows `p`\'s type automatically if it changes'],
      ['`if (count > SIZE_MAX / sizeof *p) fail;` first', 'checking the product afterwards', 'once it has wrapped, the product looks valid'],
      ['`calloc(count, sizeof *p)`', '`malloc` + `memset` when you want zeros', '`calloc` performs the overflow check itself and returns `NULL`'],
      ['`sizeof *p + n * sizeof p->data[0]` with `n > (SIZE_MAX - sizeof *p) / sizeof p->data[0]` checked', 'an unchecked sum', 'sums overflow too ([[flexible-array-members]])'],
      ['`strlen(s) + 1`', '`strlen(s)`', 'room for the `\\0`'],
    ] },
    { t: 'example', id: 'advanced-memory-overflow-1', title: 'Which requests would wrap around?', explain: 'For each pair `count size`, `alloc_size` refuses the request if `count > SIZE_MAX / size`, which is exactly when the product would not fit. Otherwise it returns the product. The program also prints what an unchecked multiplication would produce: for 2305843009213693953 × 8 the true result is 2⁶⁴ + 8, which wraps to **8**: `malloc(8)` would succeed and the program would believe it has room for two quintillion items. Nothing is actually allocated here.',
      code: `#include <stdio.h>
#include <stdint.h>

/* Stores count * size in *out and returns 1, or returns 0 if it would overflow. */
static int alloc_size(size_t count, size_t size, size_t *out)
{
    if (size != 0 && count > SIZE_MAX / size)
        return 0;
    *out = count * size;
    return 1;
}

int main(void)
{
    size_t count, size, bytes;
    while (scanf("%zu %zu", &count, &size) == 2) {
        size_t wrapped = count * size;              /* unsigned: wraps, never UB */
        if (alloc_size(count, size, &bytes))
            printf("%zu x %zu = %zu bytes: ok\\n", count, size, bytes);
        else
            printf("%zu x %zu: refused (unchecked product would be %zu)\\n", count, size, wrapped);
    }
    return 0;
}
`, stdin: '1000 4\n2305843009213693953 8\n4611686018427387904 4\n18446744073709551615 1\n', tryThis: ['Try `3 6148914691236517206`.', 'Replace the check with `if (count * size / size != count)` and think about why it also works, and why it fails when `size` is 0.'] },
    { t: 'sub', text: 'Zero-size allocation' },
    { t: 'p', text: '`malloc(0)` is **implementation-defined**: it returns either `NULL` or a unique non-null pointer that must not be dereferenced but must be passed to `free`. glibc returns a non-null pointer; other libraries return `NULL`. Code that treats `NULL` from `malloc(0)` as "out of memory" therefore reports false failures on some systems. `realloc(p, 0)` is worse: in C17 whether it frees `p` and what it returns are implementation-defined, and C23 makes it undefined. Handle zero explicitly instead:' },
    { t: 'example', id: 'advanced-memory-zero-1', title: 'Handling n == 0 yourself', explain: 'The first line shows what this C library does for `malloc(0)`: with glibc the pointer is non-null (another library may print the other answer). `make_array` does not depend on it: for `n == 0` it returns `NULL` and the caller knows from `n` that the array is empty, so `NULL` only means "out of memory" when `n > 0`. `free(NULL)` is always a harmless no-op.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

static int *make_array(size_t n)
{
    if (n == 0 || n > SIZE_MAX / sizeof(int))
        return NULL;              /* nothing to allocate, or too big */
    return calloc(n, sizeof(int));
}

int main(void)
{
    void *z = malloc(0);
    printf("this library's malloc(0): %s\\n", z == NULL ? "NULL" : "a non-null pointer (do not dereference it)");
    free(z);

    size_t n;
    while (scanf("%zu", &n) == 1) {
        int *a = make_array(n);
        if (a == NULL && n > 0) {
            printf("n = %zu: out of memory\\n", n);
            continue;
        }
        printf("n = %zu: %s\\n", n, n == 0 ? "empty array, nothing allocated" : "allocated and zeroed");
        free(a);                  /* free(NULL) is fine */
    }
    return 0;
}
`, stdin: '3\n0\n' },

    /* ───────────────────────── realloc ───────────────────────── */
    { t: 'h', slug: 'realloc-success-move-failure', text: 'realloc: growing in place, moving, failing', id: 'realloc-failure' },
    { t: 'p', text: '[[calloc-realloc]] introduced `realloc(p, n)`. It has exactly three outcomes, and correct code must handle all of them:' },
    { t: 'table', head: ['Outcome', 'Returns', 'The old block', 'Pointers into the old block'], rows: [
      ['**Grows (or shrinks) in place**: the space after the block is free', 'the same address as `p`', 'is the new block', 'still valid in practice, but the standard only blesses the returned pointer: use it'],
      ['**Moves**: no room after the block', 'a new address', 'copied (the first min(old, new) bytes) and **freed**', '**all dangling**: `p` and every pointer into the block'],
      ['**Fails**: no memory', '`NULL`', '**untouched**, still allocated, still owned by you', 'still valid'],
    ] },
    { t: 'p', text: 'The failure row is why `p = realloc(p, n);` is a bug: on failure it overwrites the only pointer to a still-allocated block with `NULL`, which leaks the block and loses the data. Always use a temporary:' },
    { t: 'code', code: `int *tmp = realloc(p, new_count * sizeof *p);
if (tmp == NULL) {
    /* p is still valid and still holds the old data: report, keep using it, or free it */
    return -1;
}
p = tmp;          /* only now: the old value of p may be dangling */` },
    { t: 'p', text: 'Step through all three outcomes in the simulator. Pick **realloc grows in place**, **realloc moves the block** and **realloc fails: the tmp pattern**, and watch which addresses change, which block is freed and which pointers become dangling. **Growing array** shows the usual doubling.' },
    { t: 'visual', name: 'heapLab', preset: 'grow-moves' },
    { t: 'example', id: 'advanced-memory-realloc-1', title: 'A failed realloc leaves the data intact', explain: 'The buffer starts with 8 bytes holding `"data"`. Each input line is a new size. 64 succeeds: the text is still there (copied if the block moved). The second size is `SIZE_MAX`, which no allocator can satisfy: `realloc` returns `NULL`, the program reports it and keeps using `buf`, whose contents are unchanged. Because the result went into `tmp`, nothing leaked. The last request, 16, succeeds again (a shrink).',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    size_t size = 8, want;
    char *buf = malloc(size);
    if (buf == NULL)
        return 1;
    strcpy(buf, "data");

    while (scanf("%zu", &want) == 1) {
        char *tmp = realloc(buf, want);
        if (tmp == NULL) {
            printf("realloc to %zu failed: buf still holds \\"%s\\" in %zu bytes\\n", want, buf, size);
            continue;                     /* buf is untouched and still ours */
        }
        buf = tmp;
        size = want;
        printf("resized to %zu bytes: \\"%s\\"\\n", size, buf);
    }
    free(buf);
    return 0;
}
`, stdin: '64\n18446744073709551615\n16\n' },

    /* ───────────────────────── aliasing & ownership ───────────────────────── */
    { t: 'h', slug: 'ownership-aliasing-and-pointer-lifetime', text: 'Several pointers to one allocation', id: 'pointer-aliasing-ownership' },
    { t: 'p', text: '`q = p;` copies an address, never a block. Afterwards `p` and `q` are two names for the same bytes: a write through one is seen through the other. Programs do this constantly (a cursor walking an array, a "current item" pointer, a list node shared by two lists), and it raises two questions that C leaves entirely to you:' },
    { t: 'list', items: [
      '**Who owns the block?** Exactly one pointer (or one data structure) is responsible for freeing it; the others only **borrow** it. Document it in the names and comments: `create`/`destroy`, "the caller must free the result", "the returned pointer is valid until the next call" ([[ownership]]).',
      '**How long is each pointer valid?** A pointer\'s value becomes **indeterminate** when the lifetime of the object it points to ends: after `free`, after `realloc` moved the block, when a function returns a pointer to its local variable. Not only dereferencing it, even reading or comparing such a pointer value is undefined in standard C, so set it to `NULL` or let it go out of scope.',
    ] },
    { t: 'visual', name: 'heapLab', preset: 'aliases' },
    { t: 'p', text: 'The common accident: one alias frees the block and another keeps using it. AddressSanitizer reports the read through the second pointer, with the stack where the block was freed:' },
    { t: 'tool', id: 'advanced-memory-tool-uaf', tool: 'asan', title: 'Using a block through an alias after free',
      explain: '`current` borrows the first element of `scores`. `reset_scores` frees the array and allocates a new one, which is the right thing for its owner, but `current` still holds the old address. Reading `*current` is a heap-use-after-free. The fix is to re-derive borrowed pointers after any call that may free or move the block (`current = scores;`), or not to keep them across such calls.',
      code: `#include <stdio.h>
#include <stdlib.h>

static int *reset_scores(int *old, size_t n)
{
    free(old);                         /* the owner replaces the block */
    return calloc(n, sizeof(int));
}

int main(void)
{
    int *scores = malloc(3 * sizeof *scores);
    if (scores == NULL)
        return 1;
    scores[0] = 90;
    int *current = scores;             /* an alias: borrows, does not own */

    scores = reset_scores(scores, 3);
    if (scores == NULL)
        return 1;
    printf("%d\\n", *current);         /* use after free */
    free(scores);
    return 0;
}
` },
    { t: 'p', text: 'The same applies to `realloc`: after `p = tmp`, any pointer such as `int *last = &p[n - 1];` taken before the call must be recomputed. Keeping **indices** instead of pointers into a growable array avoids the problem: `n - 1` is still right after the array moved.' },

    /* ───────────────────────── growing arrays & strings ───────────────────────── */
    { t: 'h', slug: 'growing-arrays-and-strings', text: 'Dynamically growing arrays and strings' },
    { t: 'p', text: 'A growing array keeps three things: the pointer, how many elements are used (`count`) and how many fit (`capacity`). When `count == capacity` it grows, by **doubling** the capacity, so that n appends cost O(n) copies in total instead of O(n²) for growing by one. [[calloc-realloc]] traced this with gdb; here it is packaged as a small reusable type, followed by a string that grows one character at a time to read lines of any length.' },
    { t: 'example', id: 'advanced-memory-vec-1', title: 'A growing array of ints', explain: '`vec_push` doubles the capacity when the array is full (starting at 4), using the `tmp` pattern so a failure leaves the vector intact and reports -1. `count` and `capacity` show the growth 4 → 8 → 16 as 10 numbers are pushed. The vector owns its block; `vec_free` releases it and resets the fields so a second call is harmless.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

struct IntVec {
    int *data;
    size_t count, capacity;
};

static int vec_push(struct IntVec *v, int x)
{
    if (v->count == v->capacity) {
        size_t cap = v->capacity ? v->capacity * 2 : 4;
        if (cap > SIZE_MAX / sizeof *v->data)
            return -1;
        int *tmp = realloc(v->data, cap * sizeof *tmp);
        if (tmp == NULL)
            return -1;
        v->data = tmp;
        v->capacity = cap;
        printf("  capacity -> %zu\\n", cap);
    }
    v->data[v->count++] = x;
    return 0;
}

static void vec_free(struct IntVec *v)
{
    free(v->data);
    *v = (struct IntVec){ NULL, 0, 0 };
}

int main(void)
{
    struct IntVec v = { NULL, 0, 0 };
    int x;
    long sum = 0;
    while (scanf("%d", &x) == 1)
        if (vec_push(&v, x) != 0)
            break;
    for (size_t i = 0; i < v.count; i++)
        sum += v.data[i];
    printf("%zu numbers, capacity %zu, sum %ld\\n", v.count, v.capacity, sum);
    vec_free(&v);
    return 0;
}
`, stdin: '1 2 3 4 5 6 7 8 9 10\n' },
    { t: 'example', id: 'advanced-memory-line-1', title: 'Reading a line of any length', explain: '`read_line` starts with a 16-byte buffer and doubles it whenever the next character (plus the `\\0`) would not fit, so the 68-character line needs 16 → 32 → 64 → 128 bytes, while the short and the empty line fit in the first 16. It returns a heap string the **caller owns** and must free, or `NULL` at end of input. Unlike `fgets` with a fixed array, no line is ever cut in two.',
      code: `#include <stdio.h>
#include <stdlib.h>

/* Returns the next line without its newline (caller frees), or NULL at end of input or out of memory. */
static char *read_line(FILE *in, size_t *cap_out)
{
    size_t cap = 16, len = 0;
    char *s = malloc(cap);
    if (s == NULL)
        return NULL;
    int c;
    while ((c = getc(in)) != EOF && c != '\\n') {
        if (len + 1 == cap) {                    /* room for c and the \\0? */
            char *tmp = realloc(s, cap * 2);
            if (tmp == NULL) { free(s); return NULL; }
            s = tmp;
            cap *= 2;
        }
        s[len++] = (char)c;
    }
    if (c == EOF && len == 0) { free(s); return NULL; }
    s[len] = '\\0';
    *cap_out = cap;
    return s;
}

int main(void)
{
    char *line;
    size_t cap;
    while ((line = read_line(stdin, &cap)) != NULL) {
        size_t n = 0;
        while (line[n] != '\\0')
            n++;
        printf("%zu characters (buffer %zu bytes): %.20s%s\\n", n, cap, line, n > 20 ? "..." : "");
        free(line);
    }
    return 0;
}
`, stdin: 'short\nthis line is a good deal longer than sixteen characters, about sixty\n\n' },

    /* ───────────────────────── 2-D ───────────────────────── */
    { t: 'h', slug: 'dynamic-two-dimensional-matrices', text: 'Dynamic two-dimensional matrices' },
    { t: 'p', text: 'A matrix whose size is read at run time cannot be a plain `int m[rows][cols]` with constant sizes. There are two common layouts, and they differ in allocation count, memory layout and how they are freed:' },
    { t: 'table', head: ['', 'Array of row pointers', 'One contiguous block'], rows: [
      ['Declaration', '`int **m`', '`int *m` (index `m[i * cols + j]`)'],
      ['Allocations', '1 + rows (the pointer array, then each row)', '1'],
      ['Freeing', 'each row, then the pointer array', 'one `free`'],
      ['Memory', 'rows may be anywhere; rows can have different lengths ("jagged")', 'row-major, like a real 2-D array ([[arrays-2d]]); cache-friendly'],
      ['Cost of failure handling', 'free the rows already allocated', 'nothing to undo'],
    ] },
    { t: 'trace', id: 'advanced-memory-trace-rows', title: 'Building a 2 × 3 matrix of row pointers', watch: ['*m@2', '*m[0]@3', '*m[1]@3'], max: 80,
      explain: '`m` points to an array of 2 pointers; each of those points to its own row of 3 ints. Watch `*m@2` (the two row addresses) and each row filling up. Freeing goes in the opposite order: the rows first, then the array that held their addresses.',
      code: `#include <stdlib.h>

int main(void)
{
    size_t rows = 2, cols = 3;
    int **m = malloc(rows * sizeof *m);
    if (m == NULL)
        return 1;
    for (size_t i = 0; i < rows; i++) {
        m[i] = malloc(cols * sizeof *m[i]);
        if (m[i] == NULL)
            return 1;
        for (size_t j = 0; j < cols; j++)
            m[i][j] = (int)(i * 10 + j);
    }
    for (size_t i = 0; i < rows; i++)
        free(m[i]);
    free(m);
    return 0;
}
` },
    { t: 'example', id: 'advanced-memory-matrix-1', title: 'The same matrix both ways', explain: '`rows_new` allocates the pointer array and each row; if a row fails it frees the ones already made before returning `NULL`. `flat` is one block of `rows * cols` ints indexed `i * cols + j`, the same arithmetic the compiler uses for a real 2-D array. Both print the same matrix; the allocation counts are 1 + 3 = 4 and 1. A third form, `int (*v)[cols] = malloc(rows * sizeof *v);`, uses a pointer to a variable-length array to keep `v[i][j]` syntax with one block; VLAs are optional since C11, but gcc supports them.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

static void rows_free(int **m, size_t rows)
{
    if (m == NULL)
        return;
    for (size_t i = 0; i < rows; i++)
        free(m[i]);
    free(m);
}

static int **rows_new(size_t rows, size_t cols)
{
    int **m = calloc(rows, sizeof *m);          /* all row pointers start NULL */
    if (m == NULL)
        return NULL;
    for (size_t i = 0; i < rows; i++) {
        m[i] = malloc(cols * sizeof *m[i]);
        if (m[i] == NULL) {
            rows_free(m, rows);                 /* free(NULL) for rows not made */
            return NULL;
        }
    }
    return m;
}

int main(void)
{
    size_t rows, cols;
    if (scanf("%zu %zu", &rows, &cols) != 2 || rows == 0 || cols == 0 || rows > 100 || cols > 100)
        return 1;

    int **m = rows_new(rows, cols);
    int *flat = malloc(rows * cols * sizeof *flat);   /* rows, cols <= 100: no overflow */
    if (m == NULL || flat == NULL) {
        rows_free(m, rows);
        free(flat);
        return 1;
    }
    for (size_t i = 0; i < rows; i++)
        for (size_t j = 0; j < cols; j++) {
            m[i][j] = (int)(i * 10 + j);
            flat[i * cols + j] = (int)(i * 10 + j);
        }

    for (size_t i = 0; i < rows; i++) {
        for (size_t j = 0; j < cols; j++)
            printf("%3d", m[i][j]);
        printf("   |");
        for (size_t j = 0; j < cols; j++)
            printf("%3d", flat[i * cols + j]);
        printf("\\n");
    }
    printf("allocations: row pointers %zu, contiguous 1\\n", rows + 1);
    rows_free(m, rows);
    free(flat);
    return 0;
}
`, stdin: '3 4\n' },

    /* ───────────────────────── strings & structs ───────────────────────── */
    { t: 'h', slug: 'arrays-of-strings-and-structures', text: 'Arrays of dynamic strings and of structures' },
    { t: 'p', text: 'An array of dynamically allocated strings is a `char **`: a growing array of pointers, each pointing to its own exactly-sized string. Freeing it is two levels: every string, then the array. An array of structures is simpler: one block of structures, grown with `realloc` like any other array. If the structures themselves own memory, the two patterns combine.' },
    { t: 'example', id: 'advanced-memory-words-1', title: 'Collecting words, then sorting them', explain: 'Each word gets a block of exactly `strlen + 1` bytes; the array of pointers grows by doubling. `qsort` sorts the **pointers**, not the text: the comparator receives pointers to elements, i.e. `char **`, and compares the strings they point to ([[fn:qsort]]). Moving 8-byte pointers is cheap whatever the word lengths. Freeing visits every word, then the array.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int by_text(const void *a, const void *b)
{
    const char *const *x = a, *const *y = b;    /* elements are char * */
    return strcmp(*x, *y);
}

int main(void)
{
    char **words = NULL, buf[64];
    size_t count = 0, cap = 0;

    while (scanf("%63s", buf) == 1) {
        if (count == cap) {
            size_t ncap = cap ? cap * 2 : 2;
            char **tmp = realloc(words, ncap * sizeof *tmp);
            if (tmp == NULL)
                break;
            words = tmp;
            cap = ncap;
        }
        size_t len = strlen(buf);
        char *w = malloc(len + 1);
        if (w == NULL)
            break;
        memcpy(w, buf, len + 1);
        words[count++] = w;
    }

    qsort(words, count, sizeof *words, by_text);
    for (size_t i = 0; i < count; i++)
        printf("%zu: %s (%zu bytes)\\n", i, words[i], strlen(words[i]) + 1);

    for (size_t i = 0; i < count; i++)
        free(words[i]);                 /* every string ... */
    free(words);                        /* ... then the array */
    return 0;
}
`, stdin: 'pear apple fig banana cherry\n' },
    { t: 'example', id: 'advanced-memory-items-1', title: 'A growing array of structures', explain: 'Each line is a name and a quantity. Items are stored by value in one block of `struct Item`, grown with the `tmp` pattern. Adding an item whose name already exists updates its quantity instead, so the search uses indices; a pointer to an element taken before a `realloc` could be left dangling, an index cannot.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Item {
    char name[24];
    int qty;
};

int main(void)
{
    struct Item *items = NULL;
    size_t n = 0, cap = 0;
    char name[24];
    int qty;

    while (scanf("%23s %d", name, &qty) == 2) {
        size_t i = 0;
        while (i < n && strcmp(items[i].name, name) != 0)
            i++;
        if (i < n) {                         /* already there: update */
            items[i].qty += qty;
            continue;
        }
        if (n == cap) {
            size_t ncap = cap ? cap * 2 : 2;
            struct Item *tmp = realloc(items, ncap * sizeof *tmp);
            if (tmp == NULL)
                break;
            items = tmp;
            cap = ncap;
        }
        items[n] = (struct Item){ .qty = qty };
        snprintf(items[n].name, sizeof items[n].name, "%s", name);
        n++;
    }

    int total = 0;
    for (size_t i = 0; i < n; i++) {
        printf("%-8s %3d\\n", items[i].name, items[i].qty);
        total += items[i].qty;
    }
    printf("%zu distinct items, %d in total, %zu bytes allocated\\n", n, total, cap * sizeof *items);
    free(items);
    return 0;
}
`, stdin: 'bolt 10\nnut 25\nbolt 5\nwasher 40\nnut 5\n' },

    /* ───────────────────────── deep copy & resizing ───────────────────────── */
    { t: 'h', slug: 'deep-copies-and-resizable-records', text: 'Deep-copying dynamic data and resizing records' },
    { t: 'p', text: '[[deep-copy]] showed the idea for one pointer member. With several levels (a structure that owns an array of strings) the deep copy must copy every level and, if any allocation fails half-way, free exactly what it had allocated so far. Writing one `free` function that accepts partially built objects makes that easy.' },
    { t: 'example', id: 'advanced-memory-deep-1', title: 'Deep-copying a playlist', explain: '`struct Playlist` owns its title and an array of owned song strings. `playlist_copy` allocates the new title, the new pointer array (with `calloc`, so unfilled entries are `NULL`) and a new string for every song. On any failure it calls `playlist_free` on the half-built copy, which frees whatever is non-null. Afterwards renaming a song in the copy leaves the original alone, and each playlist is freed independently.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Playlist {
    char *title;
    size_t count;
    char **songs;          /* count owned strings */
};

static char *dup_str(const char *s)
{
    char *d = malloc(strlen(s) + 1);
    if (d != NULL)
        strcpy(d, s);
    return d;
}

static void playlist_free(struct Playlist *p)
{
    if (p->songs != NULL)
        for (size_t i = 0; i < p->count; i++)
            free(p->songs[i]);           /* NULL entries are fine */
    free(p->songs);
    free(p->title);
    *p = (struct Playlist){ 0 };
}

static int playlist_copy(struct Playlist *dst, const struct Playlist *src)
{
    *dst = (struct Playlist){ .count = src->count };
    dst->title = dup_str(src->title);
    dst->songs = calloc(src->count, sizeof *dst->songs);
    if (dst->title == NULL || (src->count > 0 && dst->songs == NULL))
        goto fail;
    for (size_t i = 0; i < src->count; i++)
        if ((dst->songs[i] = dup_str(src->songs[i])) == NULL)
            goto fail;
    return 0;
fail:
    playlist_free(dst);
    return -1;
}

int main(void)
{
    char *songs[] = { dup_str("Intro"), dup_str("Blue"), dup_str("Finale") };
    struct Playlist a = { dup_str("Mix"), 3, malloc(sizeof songs) }, b;
    if (a.title == NULL || a.songs == NULL || !songs[0] || !songs[1] || !songs[2])
        return 1;
    memcpy(a.songs, songs, sizeof songs);

    if (playlist_copy(&b, &a) != 0)
        return 1;
    free(b.songs[1]);
    b.songs[1] = dup_str("Red");          /* change only the copy */
    if (b.songs[1] == NULL)
        return 1;

    for (size_t i = 0; i < a.count; i++)
        printf("%-7s | %s\\n", a.songs[i], b.songs[i]);
    playlist_free(&a);
    playlist_free(&b);
    return 0;
}
` },
    { t: 'p', text: 'A **variable-length record** with a flexible array member ([[flexible-array-members]]) is resized by reallocating the whole record: header and data move together. The function must return the new pointer, and the caller must replace its old pointer with it; every other pointer to the old record must be updated too.' },
    { t: 'example', id: 'advanced-memory-record-1', title: 'Resizing a record with a flexible array member', explain: '`record_add` grows the record by one score with `realloc(r, sizeof *r + (n + 1) * sizeof r->scores[0])`. The returned pointer may differ from `r`, so `main` assigns it back (via `tmp`), keeping the old record if growth fails. One `free` releases the final record, however many times it moved.',
      code: `#include <stdio.h>
#include <stdlib.h>

struct Record {
    char name[16];
    size_t n;
    int scores[];
};

/* Returns the grown record (maybe moved), or NULL with r unchanged. */
static struct Record *record_add(struct Record *r, int score)
{
    struct Record *t = realloc(r, sizeof *r + (r->n + 1) * sizeof r->scores[0]);
    if (t == NULL)
        return NULL;
    t->scores[t->n++] = score;
    return t;
}

int main(void)
{
    struct Record *r = malloc(sizeof *r);          /* no scores yet */
    if (r == NULL)
        return 1;
    r->n = 0;
    snprintf(r->name, sizeof r->name, "%s", "Mei");

    int s;
    while (scanf("%d", &s) == 1) {
        struct Record *tmp = record_add(r, s);
        if (tmp == NULL)
            break;
        r = tmp;
        printf("%s now has %zu score(s), record is %zu bytes\\n", r->name, r->n, sizeof *r + r->n * sizeof r->scores[0]);
    }
    free(r);
    return 0;
}
`, stdin: '81 77 93\n' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'advanced-memory-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with the reference solution.' },
    { t: 'exercise', id: 'advanced-memory-ex-mulsize', kind: 'complete', level: 'easy', title: 'Refuse sizes that would overflow',
      task: 'Complete `mul_size` so that it stores `a * b` in `*out` and returns 1, or returns 0 **without multiplying** when the product would not fit in a `size_t`. The program reads pairs and prints `ok N` or `overflow`. For `1000 8` it prints `ok 8000`; for `9223372036854775808 2` (2⁶³ × 2) it prints `overflow`.',
      starter: `#include <stdio.h>
#include <stdint.h>

static int mul_size(size_t a, size_t b, size_t *out)
{
    /* TODO */
    (void)a; (void)b; (void)out;
    return 0;
}

int main(void)
{
    size_t a, b, r;
    while (scanf("%zu %zu", &a, &b) == 2) {
        if (mul_size(a, b, &r))
            printf("ok %zu\\n", r);
        else
            printf("overflow\\n");
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdint.h>

static int mul_size(size_t a, size_t b, size_t *out)
{
    if (b != 0 && a > SIZE_MAX / b)
        return 0;
    *out = a * b;
    return 1;
}

int main(void)
{
    size_t a, b, r;
    while (scanf("%zu %zu", &a, &b) == 2) {
        if (mul_size(a, b, &r))
            printf("ok %zu\\n", r);
        else
            printf("overflow\\n");
    }
    return 0;
}
`,
      tests: [{ stdin: '1000 8\n', label: 'small' }, { stdin: '9223372036854775808 2\n', label: '2^63 x 2' }, { stdin: '0 18446744073709551615\n5 0\n', label: 'zeros' }, { stdin: '4294967296 4294967295\n4294967296 4294967296\n', label: 'just fits, just does not' }],
      hints: ['`a * b` fits exactly when `a <= SIZE_MAX / b` (for b > 0).', 'Handle `b == 0` first: the product is 0 and dividing by it is not allowed.'],
      explain: '2³² × (2³² − 1) = 2⁶⁴ − 2³², which fits; 2³² × 2³² = 2⁶⁴ does not. The division test decides that before any wrap-around can happen.' },
    { t: 'exercise', id: 'advanced-memory-ex-flat', kind: 'fix', level: 'medium', title: 'The contiguous matrix prints the wrong numbers',
      task: 'The program reads `rows cols`, allocates one contiguous block for the matrix, stores `i * 10 + j` in element (i, j) and prints it. For `2 3` it should print\n\n```\n  0  1  2\n 10 11 12\n```\n\nbut some elements are overwritten. Fix the index calculation. (Every test has `rows <= cols`.)',
      starter: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t rows, cols;
    if (scanf("%zu %zu", &rows, &cols) != 2 || rows == 0 || cols == 0 || rows > 50 || cols > 50)
        return 1;
    int *m = malloc(rows * cols * sizeof *m);
    if (m == NULL)
        return 1;
    for (size_t i = 0; i < rows; i++)
        for (size_t j = 0; j < cols; j++)
            m[i * rows + j] = (int)(i * 10 + j);
    for (size_t i = 0; i < rows; i++) {
        for (size_t j = 0; j < cols; j++)
            printf("%3d", m[i * rows + j]);
        printf("\\n");
    }
    free(m);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t rows, cols;
    if (scanf("%zu %zu", &rows, &cols) != 2 || rows == 0 || cols == 0 || rows > 50 || cols > 50)
        return 1;
    int *m = malloc(rows * cols * sizeof *m);
    if (m == NULL)
        return 1;
    for (size_t i = 0; i < rows; i++)
        for (size_t j = 0; j < cols; j++)
            m[i * cols + j] = (int)(i * 10 + j);
    for (size_t i = 0; i < rows; i++) {
        for (size_t j = 0; j < cols; j++)
            printf("%3d", m[i * cols + j]);
        printf("\\n");
    }
    free(m);
    return 0;
}
`,
      tests: [{ stdin: '2 3\n', label: '2 x 3' }, { stdin: '3 5\n', label: '3 x 5' }, { stdin: '1 4\n', label: 'one row' }, { stdin: '2 2\n', label: 'square' }],
      hints: ['How many elements does each row hold? Row i starts after i complete rows.', 'Row-major index: `i * cols + j`.'],
      explain: 'Each row has `cols` elements, so row i starts at element `i * cols`. With `i * rows` the rows overlapped whenever `rows < cols`; the square case happened to work, which is why the bug was easy to miss.' },
    { t: 'exercise', id: 'advanced-memory-ex-unique', kind: 'modify', level: 'medium', title: 'Store each distinct word once',
      task: 'The program stores every input word in a growing array of heap strings and prints them in order, one per line, followed by `words: N`. Change it so that a word already stored is **not** stored again: the output lists each distinct word once, in the order first seen, and N counts distinct words. For `a b a c b` it prints\n\n```\na\nb\nc\nwords: 3\n```\n\nNo memory may leak.',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char **words = NULL, buf[64];
    size_t n = 0, cap = 0;
    while (scanf("%63s", buf) == 1) {
        if (n == cap) {
            size_t ncap = cap ? cap * 2 : 4;
            char **tmp = realloc(words, ncap * sizeof *tmp);
            if (tmp == NULL)
                break;
            words = tmp;
            cap = ncap;
        }
        words[n] = malloc(strlen(buf) + 1);
        if (words[n] == NULL)
            break;
        strcpy(words[n], buf);
        n++;
    }
    for (size_t i = 0; i < n; i++)
        printf("%s\\n", words[i]);
    printf("words: %zu\\n", n);
    for (size_t i = 0; i < n; i++)
        free(words[i]);
    free(words);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char **words = NULL, buf[64];
    size_t n = 0, cap = 0;
    while (scanf("%63s", buf) == 1) {
        size_t k = 0;
        while (k < n && strcmp(words[k], buf) != 0)
            k++;
        if (k < n)
            continue;                    /* already stored */
        if (n == cap) {
            size_t ncap = cap ? cap * 2 : 4;
            char **tmp = realloc(words, ncap * sizeof *tmp);
            if (tmp == NULL)
                break;
            words = tmp;
            cap = ncap;
        }
        words[n] = malloc(strlen(buf) + 1);
        if (words[n] == NULL)
            break;
        strcpy(words[n], buf);
        n++;
    }
    for (size_t i = 0; i < n; i++)
        printf("%s\\n", words[i]);
    printf("words: %zu\\n", n);
    for (size_t i = 0; i < n; i++)
        free(words[i]);
    free(words);
    return 0;
}
`,
      tests: [{ stdin: 'a b a c b\n', label: 'repeats' }, { stdin: 'one two three\n', label: 'all distinct' }, { stdin: 'x x x x x x x x\n', label: 'one word repeated' }, { stdin: '', label: 'no words' }, { stdin: 'Cat cat CAT cat\n', label: 'case matters' }],
      hints: ['Before storing, search the words already stored with `strcmp`.', 'If it is found, `continue` without allocating anything, so nothing can leak.'],
      explain: 'Searching before allocating keeps the ownership simple: a duplicate never gets a block, so there is nothing to free for it. The search is O(n) per word; a hash table would make it constant time for large inputs.' },
    { t: 'exercise', id: 'advanced-memory-ex-deepcopy', kind: 'write', level: 'hard', title: 'Deep-copy a list of numbers',
      task: 'Define `struct IntList { size_t n; int *v; };`. Read a count n (0 to 1000) and then n integers into a list whose `v` is allocated with exactly n elements. Write `int list_copy(struct IntList *dst, const struct IntList *src)` that makes a **deep** copy (its own array) and returns 0, or -1 if allocation fails. Double every element of the **copy**, then print the original and the copy on two lines in the form `original: 1 2 3` and `copy: 2 4 6` (for n = 0 the lines are `original:` and `copy:`). Free both arrays. If the input is invalid print `invalid input` and return 1.',
      starter: `#include <stdio.h>
#include <stdlib.h>

struct IntList {
    size_t n;
    int *v;
};

int main(void)
{
    /* your code */
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct IntList {
    size_t n;
    int *v;
};

static int list_copy(struct IntList *dst, const struct IntList *src)
{
    dst->n = src->n;
    dst->v = NULL;
    if (src->n == 0)
        return 0;
    dst->v = malloc(src->n * sizeof *dst->v);
    if (dst->v == NULL)
        return -1;
    memcpy(dst->v, src->v, src->n * sizeof *dst->v);
    return 0;
}

static void print(const char *label, const struct IntList *l)
{
    printf("%s:", label);
    for (size_t i = 0; i < l->n; i++)
        printf(" %d", l->v[i]);
    printf("\\n");
}

int main(void)
{
    struct IntList a = { 0, NULL }, b;
    if (scanf("%zu", &a.n) != 1 || a.n > 1000) {
        printf("invalid input\\n");
        return 1;
    }
    if (a.n > 0 && (a.v = malloc(a.n * sizeof *a.v)) == NULL)
        return 1;
    for (size_t i = 0; i < a.n; i++)
        if (scanf("%d", &a.v[i]) != 1) {
            printf("invalid input\\n");
            free(a.v);
            return 1;
        }
    if (list_copy(&b, &a) != 0) {
        free(a.v);
        return 1;
    }
    for (size_t i = 0; i < b.n; i++)
        b.v[i] *= 2;
    print("original", &a);
    print("copy", &b);
    free(a.v);
    free(b.v);
    return 0;
}
`,
      tests: [{ stdin: '3\n1 2 3\n', label: 'three numbers' }, { stdin: '0\n', label: 'empty list' }, { stdin: '5\n-4 0 7 100 -1\n', label: 'mixed signs' }, { stdin: '2\n5\n', label: 'too few numbers' }, { stdin: 'x\n', label: 'not a count' }],
      hints: ['A deep copy needs its own `malloc` of `n * sizeof *v` bytes and a `memcpy` of the elements.', 'With n = 0 there is nothing to allocate: leave `v` as `NULL` (and remember `malloc(0)` is implementation-defined).', 'Doubling the copy must not change the original: that is the proof that the copy is deep.'],
      explain: 'A shallow `b = a` would have shared `a.v`, so doubling the copy would double the original too, and freeing both would be a double free. The deep copy owns its own block.' },
    { t: 'quiz', id: 'advanced-memory-assessment', title: 'Advanced memory: assessment', questions: [
      { q: 'What does this print on x86-64 (little-endian)?', code: `#include <stdio.h>

int main(void)
{
    int x = 0x01020304;
    const unsigned char *b = (const unsigned char *)&x;
    printf("%02x %02x %02x %02x\\n", b[0], b[1], b[2], b[3]);
    return 0;
}
`, output: true, options: ['04 03 02 01', '01 02 03 04', '00 00 00 04', 'undefined: reading an int through a char pointer'], answer: 0, why: 'Reading any object through `unsigned char` is allowed. x86-64 stores the least significant byte first.', wrong: ['', 'That is big-endian order.', '', 'Character types are the one access that is always allowed.'] },
      { q: 'What does this print?', code: `#include <stdio.h>
#include <string.h>
#include <stdint.h>

int main(void)
{
    float f = 1.0f;
    uint32_t u;
    memcpy(&u, &f, sizeof u);
    printf("%08x\\n", (unsigned)u);
    return 0;
}
`, output: true, options: ['3f800000', '00000001', '00803f00', '1'], answer: 0, why: '`memcpy` copies the IEEE 754 bit pattern of 1.0f: sign 0, exponent 127 (0x7f), mantissa 0.' },
      { q: 'What does this print?', code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    size_t count = SIZE_MAX / 2 + 1;
    size_t bytes = count * 2;
    printf("%zu\\n", bytes);
    return 0;
}
`, output: true, options: ['0', '18446744073709551616', '18446744073709551615', 'undefined behaviour'], answer: 0, why: '`count` is 2⁶³; times 2 is 2⁶⁴, which wraps to 0 in `size_t`. Unsigned wrap-around is defined, which is exactly why it goes unnoticed: check before multiplying.' },
      { q: 'What does this print?', code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    double a = 0.0, b = -0.0;
    printf("%d %d\\n", a == b, memcmp(&a, &b, sizeof a) == 0);
    return 0;
}
`, output: true, options: ['1 0', '1 1', '0 0', '0 1'], answer: 0, why: 'The values compare equal, but the object representations differ in the sign bit.' },
      { q: 'What does this print with gcc on x86-64?', code: `#include <stdio.h>
#include <stddef.h>

int main(void)
{
    printf("%zu\\n", _Alignof(max_align_t));
    return 0;
}
`, output: true, options: ['16', '8', '32', '64'], answer: 0, why: 'The strictest standard alignment is that of `long double`, 16 bytes; `malloc` guarantees it.' },
      { q: 'Why is `p = realloc(p, n);` wrong?', options: ['If realloc fails it returns NULL and the only pointer to the still-allocated block is lost', 'realloc never returns the same address', 'realloc frees p even when it fails', 'It is fine as long as n is larger than the old size'], answer: 0, why: 'On failure the old block is untouched and still yours, but `p` now holds `NULL`: a leak and lost data. Use a temporary.' },
      { q: '`int *last = &v[n - 1];` is taken, then `tmp = realloc(v, ...)` moves the block and `v = tmp`. What about `last`?', options: ['It is dangling: it points into the freed old block', 'It is automatically updated', 'It is still valid because realloc copied the data', 'It now points to the new block\'s last element'], answer: 0, why: 'When the block moves the old one is freed; every pointer into it is invalid. Keep the index `n - 1` instead.' },
      { q: 'Which access is allowed by the strict aliasing rule?', options: ['Reading a `double` object through an `unsigned char *`', 'Reading an `int` object through a `float *`', 'Reading a `float` object through a `uint32_t *`', 'Reading a `long` object through a `double *`'], answer: 0, why: 'Character types may read any object. The others access an object through an unrelated type: undefined behaviour.' },
      { q: 'What is guaranteed about `malloc(0)`?', options: ['It returns NULL or a unique pointer that must not be dereferenced; which one is implementation-defined', 'It always returns NULL', 'It always returns a valid 1-byte block', 'It is undefined behaviour'], answer: 0, why: 'Both outcomes are allowed; glibc returns a non-null pointer. Handle zero sizes explicitly.' },
      { q: 'How should memory from `aligned_alloc(64, 256)` be released?', options: ['`free(p)`', '`aligned_free(p)`', 'It does not need to be freed', '`realloc(p, 0)`'], answer: 0, why: 'Standard C has only `free` for all of malloc, calloc, realloc and aligned_alloc.' },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'MemoryStick', title: 'Containers', text: 'Every growable buffer, vector, string builder and hash table in C libraries uses the count/capacity/doubling pattern with the `tmp` realloc idiom.' },
      { icon: 'Network', title: 'Parsing untrusted input', text: 'File and network parsers check every size calculation before allocating; unchecked `count * size` has caused many real security vulnerabilities.' },
      { icon: 'Cpu', title: 'Performance code', text: 'SIMD buffers, lock-free counters and page-sized blocks are allocated with `aligned_alloc` so they start on the boundary the hardware wants.' },
      { icon: 'Binary', title: 'Serialisation', text: 'Reading integers and floats out of byte buffers is done with `memcpy` or byte-by-byte assembly, never with pointer casts that break alignment and aliasing.' },
      { icon: 'Grid3x3', title: 'Images and matrices', text: 'Pixel buffers and numeric matrices are one contiguous block indexed `y * width + x`: one allocation, cache-friendly, easy to pass to other libraries.' },
    ] },
  ],
};
