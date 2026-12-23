import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'initialization',
  group: 'C in depth',
  title: 'Initialization in depth',
  icon: 'ListOrdered',
  color: '#0b7285',
  tagline: 'Every way to give an object its first value: scalars, arrays, structures and unions, partial and designated initializers, zero and indeterminate values, compound literals and constant expressions.',
  minutes: 60,
  keyPoints: [
    'An **initializer** gives an object its first value as part of its declaration. It is not an assignment: `const` objects, arrays and structures can be initialized but not assigned as a whole.',
    'An object with an initializer is never left partly uninitialized: every element or member the initializer does not name is set to **zero** (`0`, `0.0` or a null pointer).',
    'An object with **static storage duration** (file scope or `static`) and no initializer is zero. An **automatic** object with no initializer is **indeterminate**: reading it before storing a value is a bug.',
    'Positional values fill elements or members in order; `int a[] = {...}` takes its size from the initializer. Too many values, or a designator outside the object, is a constraint violation.',
    '**Designators** `[i] =` and `.member =` choose where the next value goes; values after a designator continue from that position. They nest: `.tl.x =`, `[1].y =`.',
    'A **compound literal** `(type){...}` creates an unnamed object. Inside a function it lives until the end of the enclosing block; at file scope it lives for the whole run. A pointer to it dangles after its block ends.',
    'Static objects need **constant expressions** as initializers. Array sizes, `case` labels, bit-field widths, enumeration values and `_Static_assert` need **integer constant expressions**; in C a `const int` variable is not one.',
  ],
  blocks: [
    { t: 'p', text: 'Declaring an object reserves its bytes ([[declaration]]); an **initializer** decides what those bytes hold when the object starts to exist. You met the simple form in [[initialization]] and arrays in [[array-declaration]]. This lesson collects every variation C17 allows, explains what happens to the parts you do not mention, and shows the rules the compiler checks.' },
    { t: 'p', text: 'One question runs through the whole lesson: **for each element or member, which value does it get?** There are only three answers: the value you wrote (explicit), zero (implicit), or none at all (indeterminate). The initializer visualiser on several pages shows the answer for any initializer you type.' },
    { t: 'table', head: ['Form', 'Example', 'Page'], rows: [
      ['scalar', '`int n = 5;`', 'Scalar initialization'],
      ['array', '`int a[5] = {1, 2};`', 'Arrays: full, partial and sized by the initializer'],
      ['structure, union', '`struct Point p = {10, 20};`', 'Structures, nested aggregates and unions'],
      ['designated', '`int b[10] = {[2] = 100};`, `{.y = 20, .x = 10}`', 'Designated initializers'],
      ['none', '`int x;`, `static int y;`', 'Static and automatic objects; Indeterminate values'],
      ['compound literal', '`(struct Point){10, 20}`', 'Compound literals'],
    ] },

    /* ───────────────────────── scalar ───────────────────────── */
    { t: 'h', slug: 'scalar-initialization', text: 'Scalar initialization' },
    { t: 'p', text: 'A **scalar** is a single value: an arithmetic type (`int`, `char`, `double`, ...) or a pointer. Its initializer is one expression, optionally inside braces. The value is converted to the object\'s type exactly as in an assignment ([[implicit-conversion]]): `int x = 3.9;` stores 3 ([[float-to-int]]).' },
    { t: 'code', code: `int count = 0;              /* the usual form */
int limit = {100};          /* braces around a scalar: allowed, one value only */
double ratio = 1;           /* int 1 converted to 1.0 */
int truncated = 3.9;        /* double 3.9 converted to int: 3 */
char letter = 'A';          /* the int 65 converted to char */
int *p = &count;            /* a pointer: the address of count */
int *none = NULL;           /* a null pointer */
const int max = 10;         /* const must get its value here: it cannot be assigned later */` },
    { t: 'sub', text: 'Initialization is not assignment' },
    { t: 'p', text: 'Both use `=`, but they are different operations. **Assignment** ([[assignment]]) stores into an object that already exists and is an expression you can write anywhere. **Initialization** is part of the declaration and happens as the object starts to exist. The difference is visible in four places:' },
    { t: 'table', head: ['Case', 'Initialization', 'Assignment'], rows: [
      ['`const int max`', '`const int max = 10;` allowed', '`max = 10;` error: read-only object'],
      ['array', '`int a[3] = {1, 2, 3};` allowed', '`a = ...;` error: an array is not assignable'],
      ['brace list', '`struct Point p = {1, 2};` allowed', '`p = {1, 2};` syntax error (use a compound literal: `p = (struct Point){1, 2};`)'],
      ['`static` local', 'runs **once**, before `main` starts', 'runs every time the statement is reached'],
    ] },
    { t: 'example', id: 'initialization-scalar-1', title: 'Initializers convert, like assignment', explain: 'Each initializer is converted to the type of the object it initializes. `3.9` becomes the `int` 3 (the fraction is discarded, not rounded), `1` becomes the `double` 1.0, and `\'A\'` (an `int` constant with value 65) becomes a `char`. The braces around `100` are allowed for a scalar and change nothing.',
      code: `#include <stdio.h>

int main(void)
{
    int count = 0;
    int limit = {100};
    double ratio = 1;
    int truncated = 3.9;
    char letter = 'A';
    int *p = &count;
    const int max = 10;

    *p = 7;                      /* count is changed through p */
    printf("count=%d limit=%d ratio=%.1f truncated=%d\\n", count, limit, ratio, truncated);
    printf("letter=%c (%d) max=%d\\n", letter, letter, max);
    return 0;
}
`, tryThis: ['Add the line `max = 11;` and read the compiler error.', 'Change `3.9` to `-3.9` and predict the result.'] },

    /* ───────────────────────── static vs automatic ───────────────────────── */
    { t: 'h', slug: 'static-and-automatic-initialization', text: 'Static and automatic objects: when the initializer runs', id: 'zero-initialization' },
    { t: 'p', text: 'When an initializer runs, and what an object holds without one, depends on its **storage duration** ([[storage-duration]]):' },
    { t: 'table', head: ['', 'Static storage duration', 'Automatic storage duration'], rows: [
      ['Which objects', 'file-scope variables, `static` locals, string literals, file-scope compound literals', 'locals without `static`, parameters, block-scope compound literals'],
      ['Initializer runs', '**once**, before `main` starts (the value is usually stored in the program file itself)', '**every time** execution reaches the declaration'],
      ['Initializer may contain', 'constant expressions only ([[constant-expressions]])', 'any expression, including function calls and other variables'],
      ['Without an initializer', '**zero**: every scalar inside becomes `0`, `0.0` or a null pointer', '**indeterminate**: no defined value ([[indeterminate-values]])'],
    ] },
    { t: 'p', text: '"Zero" is defined per type, not as "all bytes zero": an arithmetic member becomes 0 (positive zero for floating types), a pointer becomes a null pointer, an array or structure has every member zeroed recursively, a union has its **first** member zeroed, and padding bits become zero. On the machines you will meet these happen to be all-zero bytes too.' },
    { t: 'example', id: 'initialization-static-auto-1', title: 'Once versus every call', explain: '`calls` is `static`: its initializer `= 0` ran once before `main`, so each call sees the value left by the previous one: 1, 2, 3. `local` is automatic: `= 0` runs again on every call, so it always starts at 0 and prints 1. `table` is a static array with no initializer: all its elements are 0, and so is `origin` (a static structure). The pointer `last` is a null pointer, printed by the test `last == NULL`.',
      code: `#include <stdio.h>

struct Point { int x; int y; };

static int table[4];             /* file scope, no initializer: all zero */
static struct Point origin;      /* {0, 0} */
static int *last;                /* null pointer */

void tick(void)
{
    static int calls = 0;        /* initialized once, before main */
    int local = 0;               /* initialized on every call */
    calls++;
    local++;
    printf("calls=%d local=%d\\n", calls, local);
}

int main(void)
{
    tick();
    tick();
    tick();
    printf("table = {%d, %d, %d, %d}\\n", table[0], table[1], table[2], table[3]);
    printf("origin = {%d, %d}, last is %s\\n", origin.x, origin.y, last == NULL ? "NULL" : "not NULL");
    return 0;
}
`, tryThis: ['Remove `static` from `calls` and predict the three lines.', 'Give `table` the initializer `= {5}` and print it again.'] },
    { t: 'p', text: 'The scope, lifetime and linkage of these objects are the subject of [[lesson:scope-linkage]]; here only the initialization matters. Compare the cases in the visualiser: switch between **automatic** and **static** with and without an initializer.' },
    { t: 'visual', name: 'initLab', preset: 'zero' },

    /* ───────────────────────── indeterminate ───────────────────────── */
    { t: 'h', slug: 'indeterminate-values', text: 'Indeterminate values', id: 'indeterminate-values' },
    { t: 'p', text: 'An automatic object without an initializer has an **indeterminate value** until something is stored in it. The same is true of the bytes returned by `malloc` ([[malloc-free-usage]]). The bytes are whatever happened to be in that memory before; C gives them no meaning.' },
    { t: 'list', items: [
      '**Using the value is a bug.** If the object\'s address is never taken (it could have been declared `register`), reading it is undefined behaviour (C17 6.3.2.1p2). Otherwise the value may be a "trap representation" for its type, which is undefined behaviour too. Only `unsigned char` is guaranteed to give *some* unspecified value.',
        '**It is not "random"**: a program cannot use it as a source of randomness. The compiler may assume the read never happens and remove or change code around it, so the same program can print different results at different optimisation levels.',
      '**It is not reliably zero.** In a small test, a fresh stack area often holds 0, which hides the bug until the function is called after another one.',
    ] },
    { t: 'p', text: 'gcc reports many of these with `-Wall` (`-Wuninitialized` and `-Wmaybe-uninitialized`), but not all, and some only when optimising. This is the real report for a function that forgets to initialize its sum:' },
    { t: 'tool', id: 'initialization-tool-uninit', tool: 'warnings', title: 'gcc finds the missing initializer', flags: '-O2',
      explain: 'The warnings name the variable and the line where it is read. They need optimisation: gcc finds uninitialized reads with the same data-flow analysis it uses to optimise, so at `-O0` it stays silent about this function. Compile with `-O2` (or use `-fsanitize=memory` with clang) when hunting such bugs. The fix is `int sum = 0;`. The program is not run here, because its output would mean nothing: whatever it printed would not be "the" result.',
      code: `#include <stdio.h>

int total(const int *a, int n)
{
    int sum;                     /* no initializer: indeterminate */
    for (int i = 0; i < n; i++)
        sum += a[i];             /* reads sum before any value was stored */
    return sum;
}

int main(void)
{
    int marks[3] = {70, 80, 90};
    printf("%d\\n", total(marks, 3));
    return 0;
}
` },
    { t: 'note', tone: 'tip', title: 'Rule of thumb', text: 'Initialize every local variable where you declare it, even if only with `0` or `NULL`, unless the very next statement stores a value. For arrays and structures `= {0}` zeroes everything.' },

    /* ───────────────────────── arrays ───────────────────────── */
    { t: 'h', slug: 'array-initialization', text: 'Arrays: full, partial and sized by the initializer', id: 'aggregate-initialization' },
    { t: 'p', text: 'Arrays and structures are **aggregates**: objects made of several elements or members. Their initializer is a brace-enclosed list. The list is applied to the elements in order, starting at element 0. The [[array-declaration]] page introduced the basic forms; here are all the rules.' },
    { t: 'table', head: ['Declaration', 'Result', 'Rule'], rows: [
      ['`int a[5] = {1, 2, 3, 4, 5};`', '`1 2 3 4 5`', 'one value per element'],
      ['`int a[5] = {1, 2};`', '`1 2 0 0 0`', '**partial**: the rest is zero'],
      ['`int a[5] = {0};`', '`0 0 0 0 0`', 'the idiom for "all zero"'],
      ['`int a[] = {4, 5, 6};`', '3 elements: `4 5 6`', 'size from the initializer'],
      ['`int a[5];` (local)', '`? ? ? ? ?`', 'no initializer: indeterminate'],
      ['`int a[3] = {1, 2, 3, 4};`', 'constraint violation', 'too many initializers'],
      ['`int a[3] = {};`', 'not C17', 'empty braces are C23 (gcc accepts them as an extension)'],
      ['`char s[6] = "hi";`', '`h i \\0 \\0 \\0 \\0`', 'string literal; the rest is zero ([[string-literals]])'],
      ['`char s[2] = "hi";`', '`h i` (no `\\0`)', 'allowed in C: the array is then not a string'],
    ] },
    { t: 'p', text: 'Why is the rest zero? The rule is simple: **an object that has an initializer is never left partly indeterminate.** Every element the list does not reach is initialized as if it were a static object: to zero. That is why `= {0}` works for any array or structure: the 0 initializes the first scalar, and the rule zeroes the rest.' },
    { t: 'visual', name: 'initLab', preset: 'array' },
    { t: 'example', id: 'initialization-array-1', title: 'Partial, zero and size from the initializer', explain: '`a` has room for 5 but only 2 values: elements 2 to 4 are zero. `b` has no size: the initializer has 4 values, so `b` has 4 elements (`sizeof b` is 16 on a 4-byte `int`). `sizeof b / sizeof b[0]` is the usual way to count elements of a real array. `s` gets the 2 characters of `"hi"`, the terminating `\\0`, and zeros for the rest.',
      code: `#include <stdio.h>

int main(void)
{
    int a[5] = {1, 2};
    int b[] = {7, 8, 9, 10};
    char s[6] = "hi";

    for (int i = 0; i < 5; i++)
        printf("%d ", a[i]);
    printf("\\n");

    size_t n = sizeof b / sizeof b[0];
    printf("b has %zu elements (%zu bytes)\\n", n, sizeof b);

    for (int i = 0; i < 6; i++)
        printf("%d ", s[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Add a fifth value to `b` and check that the count follows.', 'Change `s` to `char s[2] = "hi";` and think about why `printf("%s", s)` would now be wrong.'] },
    { t: 'sub', text: 'Multidimensional arrays: nested braces and brace elision' },
    { t: 'p', text: 'A two-dimensional array is an array of arrays ([[arrays-2d]]). Inner braces initialize one row each. If you leave the inner braces out, the values fill the elements in memory order, row after row: this is called **brace elision**.' },
    { t: 'code', code: `int m[2][3] = {{1}, {4, 5}};    /* row 0: 1 0 0   row 1: 4 5 0 */
int k[2][3] = {1, 2, 3, 4};       /* row 0: 1 2 3   row 1: 4 0 0 */
int z[][3]  = {{1}, {2}, {3}};    /* 3 rows: the first size comes from the initializer */` },
    { t: 'p', text: 'The braces change the result: in `m` the `{1}` closes row 0 early, so `4` starts row 1; in `k` the values simply run on. Only the first dimension can be left empty, because the compiler must know the size of each row.' },

    /* ───────────────────────── structs and unions ───────────────────────── */
    { t: 'h', slug: 'structure-and-union-initialization', text: 'Structures, nested aggregates and unions' },
    { t: 'p', text: 'A structure initializer works like an array initializer, with members instead of elements: values go to the members **in declaration order**, and members not reached are zero ([[struct-basics]]). Nested structures and array members take their own inner braces, or the values flow into them by brace elision.' },
    { t: 'code', code: `struct Point   { int x; int y; };
struct Rect    { struct Point tl; struct Point br; };
struct Student { int id; int marks[3]; char grade; };

struct Point   p = {10, 20};                 /* x = 10, y = 20 */
struct Point   q = {10};                     /* x = 10, y = 0 */
struct Rect    r = {{0, 0}, {640, 480}};     /* nested braces */
struct Rect    s = {0, 0, 640, 480};         /* the same, by brace elision */
struct Student t = {7, {90, 80}, 'A'};       /* marks = {90, 80, 0} */` },
    { t: 'p', text: 'A **union** holds one member at a time ([[unions]]), so its initializer gives a value to one member only: the **first** member, unless a designator names another one. The other members share the same bytes and get no value of their own.' },
    { t: 'code', code: `union Number { int i; char c; };
union Number u = {65};          /* initializes u.i (the first member) */
union Number v = {.c = 'A'};    /* initializes v.c instead */` },
    { t: 'visual', name: 'initLab', preset: 'struct' },
    { t: 'example', id: 'initialization-struct-1', title: 'Nested and partial structure initializers', explain: '`r1` uses inner braces for each `struct Point`; `r2` lists the same four values without them, and brace elision fills `tl.x`, `tl.y`, `br.x`, `br.y` in order. `t` gives two of the three marks: `marks[2]` is zero, and `grade` gets `\'A\'` because the inner braces close the array first. Without the inner braces, `\'A\'` would land in `marks[2]` instead. gcc compiles `r2` but warns "missing braces around initializer" (`-Wmissing-braces`, part of `-Wall`): brace elision is legal, the warning only suggests writing the braces so the structure is visible.',
      code: `#include <stdio.h>

struct Point   { int x; int y; };
struct Rect    { struct Point tl; struct Point br; };
struct Student { int id; int marks[3]; char grade; };

int main(void)
{
    struct Rect r1 = {{0, 0}, {640, 480}};
    struct Rect r2 = {0, 0, 640, 480};
    struct Student t = {7, {90, 80}, 'A'};

    printf("r1: (%d,%d)-(%d,%d)\\n", r1.tl.x, r1.tl.y, r1.br.x, r1.br.y);
    printf("r2: (%d,%d)-(%d,%d)\\n", r2.tl.x, r2.tl.y, r2.br.x, r2.br.y);
    printf("t: id=%d marks=%d,%d,%d grade=%c\\n", t.id, t.marks[0], t.marks[1], t.marks[2], t.grade);
    return 0;
}
`, tryThis: ['Remove the inner braces in `t`: `{7, 90, 80, \'A\'}`. Predict `marks[2]` and `grade`, then run it.'] },

    /* ───────────────────────── designated ───────────────────────── */
    { t: 'h', slug: 'designated-initializers', text: 'Designated initializers', id: 'designated-initializers' },
    { t: 'p', text: 'Positional initializers depend on order: to set element 7 you must write the seven before it, and adding a member to a structure silently shifts every later value. **Designators** (C99) name the element or member a value is for:' },
    { t: 'code', code: `int b[10] = {
    [2] = 100,
    [7] = 200
};                                  /* 0 0 100 0 0 0 0 200 0 0 */

struct Point {
    int x;
    int y;
};

struct Point p = {
    .y = 20,
    .x = 10
};                                  /* any order: x = 10, y = 20 */` },
    { t: 'table', head: ['Designator', 'Means', 'Example'], rows: [
      ['`[i] =`', 'element `i` of an array; `i` must be an integer constant expression inside the array', '`[2] = 100`'],
      ['`.m =`', 'member `m` of a structure or union', '`.y = 20`'],
      ['nested', 'a designator list walks down: member, then element, ...', '`.tl.x = 1`, `[1].y = 5`, `.marks[2] = 5`'],
      ['mixed', 'designated and positional values in one list', '`{1, [5] = 3, 4}`'],
    ] },
    { t: 'p', text: 'Four rules explain every result:' },
    { t: 'list', items: [
      '**A designator moves the current position.** The value after it goes there.',
      '**Positional values continue from there.** In `{1, [5] = 3, 4}` the `4` goes to element 6, right after the designated one. With an unknown size (`int a[] = ...`) the array gets 7 elements.',
      '**A later value overrides an earlier one.** `{1, 2, 3, [1] = 9}` ends with `a[1] == 9`. This is allowed; gcc warns with `-Woverride-init` (part of `-Wextra`) because it is usually a mistake.',
      '**Everything not named is zero**, exactly as for positional lists.',
    ] },
    { t: 'p', text: 'A designator that names something that does not exist is a **constraint violation**: `[10] =` for a 10-element array (indices 0 to 9), `[-1] =`, `.z =` for `struct Point`, or `[n] =` where `n` is a variable.' },
    { t: 'visual', name: 'initLab', preset: 'designated' },
    { t: 'example', id: 'initialization-designated-1', title: 'A lookup table that reads like documentation', explain: 'The table is indexed by an enumeration ([[enums]]), and each designator says which entry it fills. The order of the lines no longer matters, and a new error code only needs one more line. `ERR_BUSY` was deliberately left out: it gets a null pointer, which the program checks for instead of printing garbage.',
      code: `#include <stdio.h>

enum status { OK, ERR_NOT_FOUND, ERR_DENIED, ERR_BUSY, ERR_FULL, STATUS_COUNT };

static const char *const message[STATUS_COUNT] = {
    [OK]            = "success",
    [ERR_DENIED]    = "permission denied",
    [ERR_NOT_FOUND] = "no such item",
    [ERR_FULL]      = "storage full",
};

int main(void)
{
    for (int s = 0; s < STATUS_COUNT; s++)
        printf("%d: %s\\n", s, message[s] != NULL ? message[s] : "(no message)");
    return 0;
}
`, tryThis: ['Add the missing `[ERR_BUSY]` line anywhere in the list.', 'Write `[STATUS_COUNT] = "x"` and read the error.'] },
    { t: 'example', id: 'initialization-designated-2', edge: true, title: 'Designators in nested aggregates', explain: '`.tl.y = 5` moves to `r.tl.y`; the next two positional values continue in memory order: `r.br.x` and `r.br.y`. `r.tl.x` was never named, so it is 0. In `pts`, `[1].y = 5` sets one member of element 1; then `{8, 9}` is a braced value for the next element, `pts[2]`. Everything else is zero. gcc warns "missing braces around initializer" for `r` because `6, 7` fill `r.br` without its own braces; the code is legal, and `{.tl.y = 5, .br = {6, 7}}` says the same thing more clearly.',
      code: `#include <stdio.h>

struct Point { int x; int y; };
struct Rect  { struct Point tl; struct Point br; };

int main(void)
{
    struct Rect r = {.tl.y = 5, 6, 7};
    struct Point pts[3] = {[1].y = 5, {8, 9}};

    printf("r = {{%d, %d}, {%d, %d}}\\n", r.tl.x, r.tl.y, r.br.x, r.br.y);
    for (int i = 0; i < 3; i++)
        printf("pts[%d] = {%d, %d}\\n", i, pts[i].x, pts[i].y);
    return 0;
}
` },
    { t: 'note', tone: 'info', title: 'Not standard C', text: 'gcc also accepts ranges such as `[0 ... 9] = 1`. That is a GNU extension, not C17; `-pedantic` reports it. In standard C, use a loop or list the elements.' },

    /* ───────────────────────── compound literals ───────────────────────── */
    { t: 'h', slug: 'compound-literals', text: 'Compound literals', id: 'compound-literals' },
    { t: 'p', text: 'Sometimes you need a structure or an array **for one use only**: to pass to a function, to assign to a variable, or to point at. Declaring a named variable for it adds noise. A **compound literal** (C99) creates an unnamed object right inside an expression:' },
    { t: 'code', code: `(type-name){ initializer-list }

struct Point q = (struct Point){10, 20};           /* copy it into q */
q = (struct Point){.y = 5};                        /* assignment: q = {0, 5} */
draw((struct Point){3, 4});                        /* pass it by value */
int total = sum((int[]){1, 2, 3, 4}, 4);           /* an array argument */
const char *names = (const char *[]){"a", "b"}[1]; /* even subscript it */` },
    { t: 'p', text: 'The part in parentheses looks like a cast, but it is not one: the type is followed by a brace list, and the whole thing **creates an object**, initialized by the same rules as a declaration (partial lists, designators, zeros). Three consequences:' },
    { t: 'list', items: [
      'It is an **lvalue** ([[lvalue-basics]]): you can take its address, `&(struct Point){1, 2}`, and assign to its members.',
      'Its **storage duration** depends on where it is written: at file scope it is static (and its initializer must be constant); inside a function it is automatic and belongs to the **enclosing block**.',
      'It is **not** `const` and not shared unless you say so. Two identical compound literals are two different objects. (String literals differ: they are read-only and may share storage.)',
    ] },
    { t: 'example', id: 'initialization-compound-1', title: 'Compound literals as arguments and assignments', explain: '`(struct Point){10, 20}` creates a `struct Point` and copies it into `q`. The assignment `q = (struct Point){.y = 5}` replaces all of `q`: the members not named are zero, so `q.x` becomes 0, not 10. `sum` receives a pointer to the first element of an unnamed `int[4]`, exactly as if a named array had been passed. `&(struct Point){3, 4}` points at an unnamed object that lives until `main`\'s block ends, so using it inside `main` is fine.',
      code: `#include <stdio.h>

struct Point { int x; int y; };

static int sum(const int *a, int n)
{
    int s = 0;
    for (int i = 0; i < n; i++)
        s += a[i];
    return s;
}

static void show(const char *name, struct Point p)
{
    printf("%s = (%d, %d)\\n", name, p.x, p.y);
}

int main(void)
{
    struct Point q = (struct Point){10, 20};
    show("q", q);

    q = (struct Point){.y = 5};
    show("q", q);

    show("literal", (struct Point){7, 8});
    printf("sum = %d\\n", sum((int[]){1, 2, 3, 4}, 4));

    struct Point *pp = &(struct Point){3, 4};
    pp->x = 30;                          /* it is a modifiable lvalue */
    show("*pp", *pp);
    return 0;
}
`, tryThis: ['Change the assignment to `q = (struct Point){.y = 5, .x = q.x};` so that `x` is kept.'] },
    { t: 'sub', text: 'Lifetime: where a pointer to a compound literal dangles' },
    { t: 'p', text: 'The lifetime rule is the one that bites. A compound literal inside a function lives until the end of the **block that contains it**, just like a local variable declared there. A pointer that escapes the block dangles ([[pointer-bugs]]):' },
    { t: 'code', code: `struct Point *p;
if (flag) {
    p = &(struct Point){1, 2};    /* object lives until this } */
}
printf("%d\\n", p->x);           /* UNDEFINED: the object no longer exists */

struct Point *make(void)
{
    return &(struct Point){1, 2}; /* UNDEFINED as soon as it is used: */
}                                 /* the object dies when make returns */` },
    { t: 'p', text: 'Step through the three situations: inside a block, in a loop body (a new lifetime and new values on every iteration), and at file scope (alive for the whole run).' },
    { t: 'visual', name: 'initLab', preset: 'compound' },
    { t: 'note', tone: 'warn', title: 'Returning one from a function', text: 'Return the structure **by value** (`return (struct Point){1, 2};` with return type `struct Point`): the caller gets a copy. Never return the address of a block-scope compound literal, exactly as you never return the address of a local variable ([[call-stack]]).' },

    /* ───────────────────────── constant expressions ───────────────────────── */
    { t: 'h', slug: 'constant-expressions', text: 'Constant expressions and integer constant expressions', id: 'constant-expressions' },
    { t: 'p', text: 'Some values must be known **while the program is being compiled**, not when it runs: the size of a static array, a `case` label, the initial value of a global. C calls an expression that the compiler can evaluate this way a **constant expression** (C17 6.6). The most demanding kind is the **integer constant expression**.' },
    { t: 'table', head: ['Kind', 'May contain', 'Required for'], rows: [
      ['**integer constant expression**', 'integer constants, character constants, enumeration constants, `sizeof` (of a non-VLA type), `_Alignof`, casts to integer types; floating constants only as the direct operand of such a cast', 'array sizes (otherwise the array is a VLA), `case` labels, bit-field widths, enumeration values, `_Static_assert`, `[i] =` designators, `_Alignas`'],
      ['arithmetic constant expression', 'as above, plus floating constants', 'initializers of static objects of arithmetic type'],
      ['address constant', 'a null pointer, `&` of a static object, an array or function name, plus or minus an integer constant', 'initializers of static pointers: `static int *p = &table[2];`'],
    ] },
    { t: 'p', text: 'Not allowed in any of them: variables (even `const` ones), function calls, assignments, `++`, `--` and the comma operator (except inside an unevaluated `sizeof`).' },
    { t: 'sub', text: 'In C, a const variable is not a constant' },
    { t: 'p', text: '`const int size = 4;` creates an **object** that the program promises not to change; it is not a compile-time constant in C. (C++ treats it differently, which is a common source of confusion.) For a named compile-time integer use an enumeration constant or a macro ([[object-macros]]).' },
    { t: 'tool', id: 'initialization-tool-ice', tool: 'warnings', title: 'Where a const int is not enough', flags: '-pedantic',
      explain: 'The real gcc report. A file-scope array needs a constant size, a static object needs a constant initializer, and a `case` label needs an integer constant expression: `size` and `n` are none of these. (gcc 13 silently accepts `static int start = size;` as an extension; other compilers reject it, so do not rely on it.) Replacing `const int size = 4;` with `enum { SIZE = 4 };` fixes every line that uses it.',
      code: `#include <stdio.h>

const int size = 4;              /* a const object, not a constant */
int counts[size];                /* array size at file scope */
static int start = size;         /* static initializer */

int main(void)
{
    int n = 3;
    static int copy = n;         /* static: needs a constant */
    switch (n) {
    case size:                   /* case label */
        break;
    }
    printf("%d %d\\n", start, copy);
    return 0;
}
` },
    { t: 'example', id: 'initialization-ice-1', title: 'Integer constant expressions that work', explain: 'Every highlighted use needs an integer constant expression, and every one gets one: `SIZE` is an enumeration constant, `sizeof grid / sizeof grid[0]` is evaluated by the compiler, `\'z\' - \'a\' + 1` uses character constants, and `(int)2.5` is a cast of a floating constant. `_Static_assert` checks a condition at compile time and stops the build if it is false. `p` is a static pointer initialized with an address constant.',
      code: `#include <stdio.h>

enum { SIZE = 4 };                               /* a named integer constant */
#define LETTERS ('z' - 'a' + 1)                  /* also one */

static int counts[SIZE];                         /* array size */
static int grid[SIZE][2];
static int letters[LETTERS];
static int *p = &counts[SIZE - 1];               /* address constant */

_Static_assert(sizeof grid / sizeof grid[0] == SIZE, "one row per item");

int main(void)
{
    struct { unsigned flag : (int)2.5; } bits = {3};   /* bit-field width 2 */
    int n = 3;
    switch (n) {
    case SIZE - 1:                               /* case label */
        printf("n is SIZE - 1\\n");
        break;
    }
    *p = 9;
    printf("counts[3]=%d letters=%zu bits.flag=%u\\n", counts[3], sizeof letters / sizeof letters[0], (unsigned)bits.flag);
    return 0;
}
` },
    { t: 'p', text: 'Inside a function, an array whose size is not an integer constant expression (`int a[n];`) is a **variable length array** (VLA). VLAs are optional since C11 (a compiler may define `__STDC_NO_VLA__`) and cannot have an initializer in C17: `int a[n] = {0};` is an error. Use `memset` or a loop to clear one.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'initialization-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with a reference solution.' },
    { t: 'exercise', id: 'initialization-ex-segments', kind: 'complete', level: 'easy', title: 'A seven-segment table',
      task: 'A seven-segment display lights a different number of segments for each digit: 0 → 6, 1 → 2, 2 → 5, 3 → 5, 4 → 4, 5 → 5, 6 → 6, 7 → 3, 8 → 7, 9 → 6. The program reads a string of digits and prints how many segments are lit in total. Complete the table with **designated initializers** for the digits 2 to 9. For `2024` it prints:\n\n```\n2024 lights 20 segments\n```',
      starter: `#include <stdio.h>

static const int segments[10] = {
    [0] = 6,
    [1] = 2,
    /* TODO: [2] to [9] */
};

int main(void)
{
    char digits[64];
    if (scanf("%63s", digits) != 1)
        return 1;
    int total = 0;
    for (int i = 0; digits[i] != '\\0'; i++)
        if (digits[i] >= '0' && digits[i] <= '9')
            total += segments[digits[i] - '0'];
    printf("%s lights %d segments\\n", digits, total);
    return 0;
}
`,
      solution: `#include <stdio.h>

static const int segments[10] = {
    [0] = 6,
    [1] = 2,
    [2] = 5,
    [3] = 5,
    [4] = 4,
    [5] = 5,
    [6] = 6,
    [7] = 3,
    [8] = 7,
    [9] = 6,
};

int main(void)
{
    char digits[64];
    if (scanf("%63s", digits) != 1)
        return 1;
    int total = 0;
    for (int i = 0; digits[i] != '\\0'; i++)
        if (digits[i] >= '0' && digits[i] <= '9')
            total += segments[digits[i] - '0'];
    printf("%s lights %d segments\\n", digits, total);
    return 0;
}
`,
      tests: [{ stdin: '2024\n', label: 'a year' }, { stdin: '8\n', label: 'all segments' }, { stdin: '0123456789\n', label: 'every digit' }, { stdin: '11\n', label: 'only ones' }, { stdin: '7a9\n', label: 'a letter is skipped' }],
      requires: [{ pattern: '\\[\\s*9\\s*\\]\\s*=', message: 'Give digit 9 its value with a designator such as `[9] = 6`.' }],
      hints: ['Without the TODO lines, elements 2 to 9 are implicitly zero: that is why the starter prints too small totals.', 'The order of the designated lines does not matter.'],
      explain: '`2024` = 5 + 6 + 5 + 4 = 20. The table is `static const`: it is initialized once, before `main`, and never changes. Any digit you forget to list would silently count as 0, which is why tests that use every digit matter.' },

    { t: 'exercise', id: 'initialization-ex-static-reset', kind: 'fix', level: 'medium', title: 'Counts that leak between calls',
      task: 'For each line of input, `distinct_digits` should return how many **different** digits the line contains. For the lines `112` and `33` the program should print:\n\n```\n112: 2 distinct digits\n33: 1 distinct digits\n```\n\nThe first line is right but later lines are wrong: the function remembers digits from earlier lines. Fix the declaration of `seen` so that it starts from zero on **every** call.',
      starter: `#include <stdio.h>
#include <string.h>

static int distinct_digits(const char *s)
{
    static int seen[10] = {0};
    int count = 0;
    for (; *s != '\\0'; s++) {
        if (*s >= '0' && *s <= '9' && !seen[*s - '0']) {
            seen[*s - '0'] = 1;
            count++;
        }
    }
    return count;
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("%s: %d distinct digits\\n", line, distinct_digits(line));
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

static int distinct_digits(const char *s)
{
    int seen[10] = {0};          /* automatic: initialized on every call */
    int count = 0;
    for (; *s != '\\0'; s++) {
        if (*s >= '0' && *s <= '9' && !seen[*s - '0']) {
            seen[*s - '0'] = 1;
            count++;
        }
    }
    return count;
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("%s: %d distinct digits\\n", line, distinct_digits(line));
    }
    return 0;
}
`,
      tests: [{ stdin: '112\n33\n', label: 'two lines' }, { stdin: '12345\n54321\n0\n', label: 'the same digits again' }, { stdin: 'abc\n9\n99\n', label: 'no digits, then repeats' }, { stdin: '7\n', label: 'one line' }],
      hints: ['A `static` local is initialized **once**, before `main` starts. Its `= {0}` does not run again on the second call.', 'An automatic array with an initializer is initialized every time its declaration is reached.'],
      explain: 'With `static`, the second call starts with the marks left by the first one, so digits already seen are not counted again. Removing `static` makes `seen` automatic: `= {0}` then runs on every call, and every element the list does not name is zero.' },

    { t: 'exercise', id: 'initialization-ex-settings', kind: 'modify', level: 'medium', title: 'Add a setting with a default',
      task: 'The program starts from default settings written with designated initializers, applies `name value` lines from the input, and prints the result. Add a new member `margin` with the default **2**: put it in the structure, give it its default in `defaults`, accept the name `margin` in the input, and print it as the last line (`margin = 2`). For the input `tabs 4` the output becomes:\n\n```\nwidth = 80\nheight = 24\ntabs = 4\nmargin = 2\n```',
      starter: `#include <stdio.h>
#include <string.h>

struct settings {
    int width;
    int height;
    int tabs;
};

static const struct settings defaults = {
    .width = 80,
    .height = 24,
    .tabs = 8,
};

int main(void)
{
    struct settings s = defaults;
    char name[20];
    int value;
    while (scanf("%19s %d", name, &value) == 2) {
        if (strcmp(name, "width") == 0) s.width = value;
        else if (strcmp(name, "height") == 0) s.height = value;
        else if (strcmp(name, "tabs") == 0) s.tabs = value;
        else printf("unknown setting %s\\n", name);
    }
    printf("width = %d\\nheight = %d\\ntabs = %d\\n", s.width, s.height, s.tabs);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

struct settings {
    int width;
    int height;
    int tabs;
    int margin;
};

static const struct settings defaults = {
    .width = 80,
    .height = 24,
    .tabs = 8,
    .margin = 2,
};

int main(void)
{
    struct settings s = defaults;
    char name[20];
    int value;
    while (scanf("%19s %d", name, &value) == 2) {
        if (strcmp(name, "width") == 0) s.width = value;
        else if (strcmp(name, "height") == 0) s.height = value;
        else if (strcmp(name, "tabs") == 0) s.tabs = value;
        else if (strcmp(name, "margin") == 0) s.margin = value;
        else printf("unknown setting %s\\n", name);
    }
    printf("width = %d\\nheight = %d\\ntabs = %d\\nmargin = %d\\n", s.width, s.height, s.tabs, s.margin);
    return 0;
}
`,
      tests: [{ stdin: 'tabs 4\n', label: 'one change' }, { stdin: '', label: 'defaults only' }, { stdin: 'margin 0\nwidth 120\n', label: 'margin changed' }, { stdin: 'colour 3\nheight 50\n', label: 'unknown name' }],
      hints: ['Add `int margin;` at the end of the structure and `.margin = 2,` to `defaults`.', 'If you forgot the default, `margin` would silently be 0: members not named in an initializer are zero.'],
      explain: 'Because `defaults` uses designators, adding a member does not shift any other value. A positional list `{80, 24, 8}` would also still compile, and the new member would quietly be 0 there. `struct settings s = defaults;` initializes `s` by copying the whole structure.' },

    { t: 'exercise', id: 'initialization-ex-designators', kind: 'write', level: 'hard', title: 'Simulate designated initialization',
      task: 'Write a program that shows what `int a[N] = { [i] = v, ... };` produces. It reads `N` (1 to 20), then pairs `i v` until the end of input. Each pair sets element `i` to `v`; a later pair for the same index overrides the earlier one. An index outside 0 to N-1 is rejected with the line `index i is outside 0..N-1` (with the numbers), and the pair is ignored. Finally print the array on one line: the values separated by single spaces. Elements never named are 0. For\n\n```\n5\n2 100\n4 7\n2 9\n6 1\n```\nthe output is\n\n```\nindex 6 is outside 0..4\n0 0 9 0 7\n```',
      starter: `#include <stdio.h>

int main(void)
{
    /* read N, then pairs "index value"; print the resulting array */
    return 0;
}
`,
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("N must be 1 to 20\\n");
        return 1;
    }
    int a[20] = {0};                       /* not named: zero */
    int i, v;
    while (scanf("%d %d", &i, &v) == 2) {
        if (i < 0 || i >= n) {
            printf("index %d is outside 0..%d\\n", i, n - 1);
            continue;
        }
        a[i] = v;                          /* a later value overrides */
    }
    for (int k = 0; k < n; k++)
        printf(k ? " %d" : "%d", a[k]);
    printf("\\n");
    return 0;
}
`,
      tests: [{ stdin: '5\n2 100\n4 7\n2 9\n6 1\n', label: 'the example' }, { stdin: '3\n', label: 'nothing named' }, { stdin: '1\n0 -5\n', label: 'one element' }, { stdin: '4\n-1 3\n3 3\n', label: 'negative index' }, { stdin: '0\n', label: 'bad size' }],
      hints: ['Start from `int a[20] = {0};`: every element the input never names stays zero.', 'Check the index before storing; print the message and `continue`.'],
      explain: 'The program mirrors the initializer rules: unnamed elements are zero, the last value for an index wins, and an index outside the array is refused (in a real initializer that is a constraint violation the compiler reports).' },

    { t: 'exercise', id: 'initialization-ex-compound', kind: 'complete', level: 'easy', title: 'Pass an array without naming it',
      task: 'The program reads three integers and prints the largest with `largest(const int *a, int n)`. Complete `main` so that it calls `largest` with a **compound literal** holding the three values, for example `(int[]){x, y, z}`, instead of declaring a named array. For `4 9 2` it prints `largest = 9`.',
      starter: `#include <stdio.h>

static int largest(const int *a, int n)
{
    int best = a[0];
    for (int i = 1; i < n; i++)
        if (a[i] > best)
            best = a[i];
    return best;
}

int main(void)
{
    int x, y, z;
    if (scanf("%d %d %d", &x, &y, &z) != 3)
        return 1;
    int best = 0;   /* TODO: best = largest(<compound literal>, 3); */
    printf("largest = %d\\n", best);
    return 0;
}
`,
      solution: `#include <stdio.h>

static int largest(const int *a, int n)
{
    int best = a[0];
    for (int i = 1; i < n; i++)
        if (a[i] > best)
            best = a[i];
    return best;
}

int main(void)
{
    int x, y, z;
    if (scanf("%d %d %d", &x, &y, &z) != 3)
        return 1;
    int best = largest((int[]){x, y, z}, 3);
    printf("largest = %d\\n", best);
    return 0;
}
`,
      tests: [{ stdin: '4 9 2\n', label: 'middle' }, { stdin: '-3 -8 -1\n', label: 'all negative' }, { stdin: '7 7 7\n', label: 'equal' }, { stdin: '10 2 3\n', label: 'first' }],
      requires: [{ pattern: '\\(\\s*int\\s*\\[\\s*3?\\s*\\]\\s*\\)\\s*\\{', message: 'Pass the three values as a compound literal such as `(int[]){x, y, z}`.' }],
      hints: ['`(int[]){x, y, z}` is an unnamed `int[3]`; like any array it becomes a pointer to its first element when passed.', 'The values can be variables: this compound literal is inside a function, so it is automatic.'],
      explain: 'The compound literal is an array object that lives until the end of `main`\'s block, which is longer than the call needs. Its initializer may use `x`, `y` and `z` because it has automatic storage duration.' },

    { t: 'quiz', id: 'initialization-quiz', title: 'Initialization: assessment', questions: [
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int a[6] = {1, [3] = 5, 6};
    for (int i = 0; i < 6; i++)
        printf("%d", a[i]);
    printf("\\n");
    return 0;
}
`,
        options: ['100560', '105600', '156000', '150600'], answer: 0,
        why: '`1` goes to `a[0]`, the designator moves to `a[3]` (5), and the positional `6` continues at `a[4]`, the element right after the designated one. Elements 1, 2 and 5 are not named, so they are zero.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

struct Point { int x; int y; };

int main(void)
{
    struct Point p = {.y = 7};
    p = (struct Point){.x = 3};
    printf("%d %d\\n", p.x, p.y);
    return 0;
}
`,
        options: ['3 0', '3 7', '0 7', '3 3'], answer: 0,
        why: 'The compound literal is a whole new `struct Point` with `x = 3` and `y` implicitly zero. Assigning it replaces both members, so the earlier 7 is gone.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

void f(void)
{
    static int s = 10;
    int a = 10;
    s++;
    a++;
    printf("%d %d ", s, a);
}

int main(void)
{
    f();
    f();
    printf("\\n");
    return 0;
}
`,
        options: ['11 11 12 11 ', '11 11 11 11 ', '11 11 12 12 ', '10 10 11 11 '], answer: 0,
        why: 'The static `s` is initialized once and keeps its value between calls: 11, then 12. The automatic `a` is initialized to 10 on every call, so it prints 11 both times.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int m[2][3] = {{1}, 2, 3};
    printf("%d %d %d %d\\n", m[0][1], m[1][0], m[1][1], m[1][2]);
    return 0;
}
`,
        options: ['0 2 3 0', '2 3 0 0', '0 0 2 3', '1 2 3 0'], answer: 0,
        why: '`{1}` initializes row 0 completely (1 0 0). The following values have no braces, so they fill row 1 from its start: `m[1][0] = 2`, `m[1][1] = 3`, and `m[1][2]` is zero.' },
      { q: 'A function declares `int total;` and then runs `total += x;` in a loop. What is `total` before the loop?',
        options: ['Indeterminate: it has no defined value, and using it is a bug', 'Always 0, like a global', '0 in debug builds and garbage in optimised builds, always', 'The value it had at the end of the previous call'], answer: 0,
        why: 'An automatic object without an initializer is indeterminate. It may happen to be 0 in a test run, which hides the bug. Only static objects are zero without an initializer.',
        wrong: ['', 'Only objects with static storage duration are zero-initialized.', 'Nothing is guaranteed, in either kind of build.', 'That would be a `static` local; an automatic one is created anew on each call.'] },
      { q: 'Which declaration is a constraint violation that the compiler must diagnose?',
        options: ['`int a[3] = {[3] = 1};`', '`int a[3] = {1, 2};`', '`int a[] = {[4] = 1};`', '`int a[3] = {1, [0] = 2};`'], answer: 0,
        why: 'An array of 3 has indices 0 to 2: the designator `[3]` is outside the object. A partial list is fine, `int a[] = {[4] = 1}` creates 5 elements, and overriding `a[0]` is allowed (gcc warns with `-Wextra`).' },
      { q: 'Why does `static int copy = n;` fail inside a function when `n` is an `int` variable?',
        options: ['A static object is initialized before the program runs, so its initializer must be a constant expression', 'static variables cannot be initialized at all', '`n` is out of scope for static variables', 'The initializer must be a literal, so even `2 + 3` would fail'], answer: 0,
        why: 'Static objects get their initial value before `main` starts, when `n` has no value yet. A constant expression such as `2 + 3` is fine.' },
      { q: 'What is wrong with this function?\n\n```c\nint *make(void)\n{\n    return (int[]){1, 2, 3};\n}\n```',
        options: ['The compound literal lives only until the function\'s block ends, so the returned pointer dangles', 'Nothing: compound literals are static', 'A compound literal cannot be an array', 'It returns a copy of the array, which is slow'], answer: 0,
        why: 'Inside a function a compound literal has automatic storage duration tied to the enclosing block. The caller receives a pointer to an object that no longer exists; using it is undefined behaviour. Only file-scope compound literals are static.' },
      { q: 'Which of these is an integer constant expression in C?',
        options: ['`sizeof(int) * 4`', '`n * 4` where `const int n = 2;`', '`strlen("abc")`', '`(i = 3)`'], answer: 0,
        why: '`sizeof` of a complete non-VLA type is evaluated by the compiler. A `const int` variable is an object, not a constant, in C; function calls and assignments are never allowed in constant expressions.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    char s[8] = "abc";
    int zeros = 0;
    for (int i = 0; i < 8; i++)
        if (s[i] == '\\0')
            zeros++;
    printf("%zu %d\\n", sizeof s, zeros);
    return 0;
}
`,
        options: ['8 5', '4 1', '8 1', '3 5'], answer: 0,
        why: 'The array has the 8 bytes its declaration asks for. The literal provides `a b c` and its `\\0`; the remaining 4 bytes are zero too because the object has an initializer: 5 zero bytes in total.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'ListOrdered', title: 'Lookup tables', text: 'Error messages, opcode handlers and character classes are written as `static const` arrays with `[CODE] =` designators, so the table stays correct when the enumeration changes order.' },
      { icon: 'Settings', title: 'Configuration with defaults', text: 'A `static const struct config defaults = { .port = 8080, .timeout = 30 };` names every default; unlisted options are safely zero, and copying `defaults` starts a fresh configuration.' },
      { icon: 'ShieldCheck', title: 'Clearing local state', text: '`struct state st = {0};` and `char buf[256] = "";` make sure no member or byte is indeterminate before the first use, which prevents a whole class of bugs that only appear later.' },
      { icon: 'Boxes', title: 'One-off arguments', text: 'Compound literals pass small structures to functions without a temporary variable: `draw_line((struct Point){0, 0}, (struct Point){w, h});`, and reset a structure in one assignment.' },
    ] },
    { t: 'p', text: 'Next: [[lesson:lvalues]] explains why a compound literal can appear on the left of `=` while `a + 1` cannot, and what happens when an expression both reads and changes an object.' },
  ],
};
