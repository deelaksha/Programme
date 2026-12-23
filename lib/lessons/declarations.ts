import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'declarations',
  group: 'C in depth',
  title: 'Declarations and definitions',
  icon: 'ScrollText',
  color: '#5f3dc4',
  tagline: 'Declaration, definition, initialisation and assignment; tentative definitions; complete, incomplete and compatible types; reading any declarator; type names; name spaces and reserved names.',
  minutes: 80,
  keyPoints: [
    'A **declaration** tells the compiler a name and its type. A **definition** is a declaration that also creates the object (reserves storage) or supplies the function body. Every object and function used must be defined exactly once in the program.',
    '**Initialisation** gives a value as part of a definition; **assignment** stores a new value into an existing object later. `const` objects can be initialised but never assigned.',
    'A file-scope `int x;` without an initialiser is a **tentative definition**: several are allowed in one file and merge into one definition, initialised to 0 if no real definition appears.',
    'An **incomplete type** (`void`, a declared-but-not-defined `struct`, an array of unknown size) has no known size: you can declare pointers to it, but not objects of it or `sizeof` it.',
    'Two declarations of the same object or function must have **compatible types**; their information is merged into a **composite type** (`int a[]` + `int a[10]` → `int a[10]`).',
    'Read a declarator from the name outwards: **right** through `[]` and `()`, then **left** through `*`, finishing what is inside parentheses first.',
    'A **type name** is a declaration with the identifier removed (an abstract declarator): it is what you write in casts, `sizeof`, compound literals and prototypes.',
    'C has four **name spaces**: labels; tags; members of each struct or union; and ordinary identifiers. Names beginning with `__` or `_` plus a capital letter are **reserved** everywhere.',
  ],
  blocks: [
    { t: 'p', text: 'Every name in a C program is introduced by a **declaration**. The Headers lesson showed why the compiler needs them ([[declaration-vs-definition]]): it compiles one file at a time, so it must be told the type of every function and variable before it meets a use. This lesson goes through the exact vocabulary (declaration, definition, initialisation, assignment, tentative definition), the type rules that decide whether two declarations agree, and how to read any declaration, however many `*`, `[]` and `()` it contains.' },
    { t: 'p', text: 'It builds on [[pointer-declarations]] and on the previous lesson ([[lesson:scope-linkage]]), which explained the scope, storage duration and linkage that every declaration also decides.' },

    /* ───────────────────────── declarations vs definitions ───────────────────────── */
    { t: 'h', slug: 'declarations-and-definitions', text: 'Declaration, definition, initialisation and assignment', id: 'declarations-definitions' },
    { t: 'p', text: '**Why the distinction exists.** A program\'s functions and global objects are spread over many files, but each must exist exactly once. So C separates *saying that something exists* (a declaration, which can be repeated in every file that needs it, usually through a header) from *making it exist* (the definition, written once).' },
    { t: 'table', head: ['Term', 'What it does', 'Example', 'How many times'], rows: [
      ['**declaration**', 'introduces a name with its type; may or may not create anything', '`extern int limit;` · `int square(int);`', 'as often as needed, if consistent'],
      ['**definition**', 'a declaration that creates the object (reserves storage) or gives a function its body', '`int limit = 3;` · `int square(int n) { return n * n; }`', 'exactly once in the whole program (for anything used)'],
      ['**initialisation**', 'the value given in a definition, written with `=`', '`int x = 5;` · `int a[3] = { 1, 2, 3 };`', 'once, when the object\'s lifetime begins'],
      ['**assignment**', 'an expression that stores a new value into an existing object', '`x = 7;`', 'any number of times (not for `const` objects or arrays)'],
      ['**forward declaration**', 'a declaration that comes before the definition so earlier code can use the name', '`struct node;` · `void helper(void);`', 'any number'],
      ['**function prototype**', 'a function declaration that lists the parameter types', '`double area(double w, double h);`', 'any number; ideally one, in a header'],
      ['**external definition**', 'a definition at file scope (outside every function): a function definition or a file-scope object definition', '`int total = 0;` at the top of a file', 'once'],
    ] },
    { t: 'p', text: '**Initialisation is not assignment.** They look alike (`=`) but are different operations. Initialisation is part of the definition and happens when the object comes to life; assignment is a separate expression later. The difference shows up in three places: a `const` object can only be initialised; an array can be initialised with a list but never assigned; and a static object\'s initialiser must be a constant expression ([[constant-expressions]]), because it is applied before `main` runs.' },
    { t: 'example', id: 'declarations-every-kind', title: 'Every kind of declaration in one program', explain: 'Read the comments from top to bottom. `square` and `limit` are used in `main` before their definitions appear, which is allowed because their declarations came first. `counter` has no initialiser: it is a tentative definition and becomes a definition with the value 0. `struct point;` is a forward declaration of a tag; the type becomes complete when its member list appears. `y` is defined without a value and then **assigned** `square(x)` = 25; `p` is initialised with a brace-enclosed list.',
      code: `#include <stdio.h>

struct point;                      /* forward declaration: the tag exists, its members are unknown */
int square(int n);                 /* function prototype: a declaration, no body */
extern int limit;                  /* declaration: an int defined elsewhere (below) */
int counter;                       /* tentative definition: becomes a definition, value 0 */

struct point { int x, y; };        /* the type is now complete */

int main(void)
{
    int x = 5;                     /* definition with initialisation */
    int y;                         /* definition, no initialisation */
    y = square(x);                 /* assignment */
    const int max = 100;           /* const: initialised, never assigned */
    struct point p = { 1, 2 };     /* initialisation of an aggregate */
    counter++;
    printf("y = %d, max = %d, limit = %d, counter = %d\\n", y, max, limit, counter);
    printf("p = (%d, %d)\\n", p.x, p.y);
    return 0;
}

int limit = 3;                     /* external definition of limit */

int square(int n)                  /* function definition */
{
    return n * n;
}
`, tryThis: ['Add `max = 50;` inside `main` and read the error: assignment of read-only variable.', 'Delete the definition `int limit = 3;` and read the linker error.'] },
    { t: 'sub', text: 'Mistakes' },
    { t: 'list', items: [
      '**A definition in a header**: `int total = 0;` in `util.h`, included by two `.c` files, defines `total` twice: "multiple definition". Put `extern int total;` in the header and the definition in one `.c` file ([[linkage-kinds]]).',
      '**A declaration with no definition anywhere**: everything compiles, and the linker reports "undefined reference".',
      '**Declarations that disagree**: `extern long total;` in one file and `int total;` in another link without a message, but the behaviour is undefined. Including the same header in the defining file lets the compiler catch it ([[compatible-types]]).',
      '**Assigning to an array**: `int a[3]; a = (int[]){1, 2, 3};` is an error. Arrays are initialised, or copied element by element (or with `memcpy`).',
    ] },

    /* ───────────────────────── tentative ───────────────────────── */
    { t: 'h', slug: 'tentative-definitions', text: 'Tentative definitions', id: 'tentative-definitions' },
    { t: 'p', text: '**What it is.** At file scope, a declaration of an object **without an initialiser** and without `extern` (or with `static`) is a **tentative definition**: `int count;`. Several of them in one file are allowed and all refer to the same object. At the end of the file, if no declaration with an initialiser (a real definition) appeared, the compiler behaves as if `int count = 0;` had been written.' },
    { t: 'p', text: '**Why it exists.** Before function prototypes and headers were common, programs declared their globals in several places of one file without saying which one was "the" definition. The rule keeps such code valid, and it is why an uninitialised global is zero.' },
    { t: 'table', head: ['In one file', 'Result'], rows: [
      ['`int n;`', 'tentative; at the end of the file it becomes `int n = 0;`'],
      ['`int n; int n;`', 'both tentative, same object; still one `n` = 0'],
      ['`int n; int n = 5;`', 'the second is the definition; the first is just a declaration of it: `n` = 5'],
      ['`int n = 1; int n = 2;`', 'error: two definitions (redefinition of `n`)'],
      ['`static int s; static int s;`', 'two tentative definitions with internal linkage: fine'],
      ['`int arr[];`', 'tentative with an incomplete type; at the end of the file it becomes `int arr[1] = { 0 };` (gcc warns "array \'arr\' assumed to have one element")'],
      ['`void f(void) { int n; int n; }`', 'error: tentative definitions exist only at file scope; this is a redeclaration of a local'],
    ] },
    { t: 'example', id: 'declarations-tentative', title: 'Three declarations, one object', explain: 'The three lines all declare the same file-scope `int hits`. The first and third are tentative; the second has an initialiser, so it is the definition, and `hits` starts at 10. `misses` has only tentative definitions, so at the end of the file it is defined with the value 0. Exactly one object of each exists, as the addresses compared in the last line confirm.',
      code: `#include <stdio.h>

int hits;          /* tentative */
int hits = 10;     /* the definition */
int hits;          /* tentative again: the same object */

int misses;        /* only tentative: becomes int misses = 0; */
int misses;

int *first_hits = &hits;

int main(void)
{
    hits++;
    printf("hits = %d, misses = %d\\n", hits, misses);
    printf("same object: %s\\n", first_hits == &hits ? "yes" : "no");
    return 0;
}
` },
    { t: 'note', tone: 'warn', title: 'Across files, tentative definitions collide', text: 'The merging applies **inside one file** only. If `a.c` and `b.c` both contain `int count;`, the program has two definitions of `count`. Since gcc 10 the default is `-fno-common` and the link fails with "multiple definition of `count`". Older gcc (and `-fcommon`) silently merged them, which hid real bugs. Define each global in one file; declare it `extern` everywhere else.' },

    /* ───────────────────────── complete / incomplete ───────────────────────── */
    { t: 'h', slug: 'complete-and-incomplete-types', text: 'Complete and incomplete types', id: 'complete-incomplete-types' },
    { t: 'p', text: '**What it is.** A type is **complete** when the compiler knows its size. It is **incomplete** when it does not, yet. There are three kinds of incomplete type:' },
    { t: 'table', head: ['Incomplete type', 'Example', 'Becomes complete when', 'Allowed while incomplete', 'Not allowed'], rows: [
      ['`void`', '`void`', 'never', 'pointers `void *` ([[void-pointers]]), function return type', 'objects of type `void`, `sizeof(void)`'],
      ['a structure or union declared but not defined', '`struct node;`', 'its member list `{ … }` appears in the same scope', 'pointers `struct node *`, function declarations that take or return it', 'objects, `sizeof`, accessing members, pointer arithmetic'],
      ['an array of unknown size', '`extern int table[];`', 'a later declaration gives the size, or an initialiser does (`int t[] = {1, 2, 3};`)', '`extern` declarations, using elements `table[i]`', '`sizeof table`'],
    ] },
    { t: 'p', text: '**Why it is useful.** Incomplete types let two structures point at each other, let a header mention a type without revealing its members (an *opaque* type, used by `FILE`), and let a header declare an array whose size only one `.c` file knows. A pointer to an incomplete type is itself a complete type: every `struct x *` is 8 bytes on x86-64, whatever `struct x` turns out to contain.' },
    { t: 'example', id: 'declarations-incomplete', title: 'Two structures that refer to each other', explain: '`struct department;` declares the tag only. While it is incomplete, `struct employee` can still hold a **pointer** to it, because the size of a pointer does not depend on what it points to. After the definition of `struct department` the type is complete, and the program can create objects and use `sizeof`. `extern const char *const names[];` is an array of unknown size until its definition supplies three initialisers.',
      code: `#include <stdio.h>

struct department;                     /* incomplete: members unknown */

struct employee {
    const char *name;
    struct department *dept;           /* OK: a pointer to an incomplete type */
};

struct department {                    /* now complete */
    const char *title;
    struct employee *head;
    int size;
};

extern const char *const names[];      /* incomplete array type */

int main(void)
{
    struct department d = { "Research", NULL, 2 };
    struct employee e = { "Ada", &d };
    d.head = &e;
    printf("%s works in %s, headed by %s\\n", e.name, e.dept->title, d.head->name);
    printf("sizeof(struct employee) = %zu, sizeof(struct department) = %zu\\n",
           sizeof(struct employee), sizeof(struct department));
    printf("first name in the table: %s\\n", names[0]);
    return 0;
}

const char *const names[] = { "Ada", "Brian", "Dennis" };   /* completes the array: 3 elements */
`, tryThis: ['Move `sizeof(struct department)` before the structure\'s definition (for example into a global initialiser) and read the error "invalid application of sizeof to incomplete type".'] },
    { t: 'p', text: 'The Advanced structures lesson uses this to build opaque types, where a header declares `struct stack;` and only one `.c` file defines it ([[opaque-types]]).' },

    /* ───────────────────────── compatible / composite ───────────────────────── */
    { t: 'h', slug: 'compatible-and-composite-types', text: 'Compatible and composite types', id: 'compatible-types' },
    { t: 'p', text: '**What it is.** Two types are **compatible** when C considers them the same for the purposes of declarations, assignment of pointers and calling functions. All declarations that refer to the same object or function must have compatible types, otherwise the behaviour is undefined. When they are compatible but one says more than the other, the compiler combines them into a **composite type** that carries all the information.' },
    { t: 'table', head: ['Types', 'Compatible?', 'Why'], rows: [
      ['`int` and `signed int`', 'yes', 'two spellings of one type'],
      ['`int` and `long` (both 8 bytes on some systems)', 'no', 'different types even when the same size'],
      ['`int *` and `const int *`', 'no', 'pointers are compatible only if the pointed-to types are compatible **and** equally qualified; the conversion from `int *` to `const int *` is allowed implicitly, but they are different types'],
      ['`int [5]` and `int []`', 'yes', 'arrays: same element type; a missing size is compatible with any size'],
      ['`int [5]` and `int [6]`', 'no', 'both sizes known and different'],
      ['`int (int a[])` and `int (int *p)`', 'yes', 'parameter types are compared **after adjustment**: an array parameter is a pointer'],
      ['`int f()` and `int f(int, char *)`', 'yes in C17 (old-style)', 'empty parentheses in a declaration say nothing about parameters; avoid them, write `(void)`'],
      ['`struct a { int x; }` in two files', 'yes', 'structures with the same tag and the same members in the same order, in different translation units'],
      ['`enum e { A }` and its underlying integer type', 'yes', 'an `enum` is compatible with an implementation-defined integer type (`unsigned int` with gcc when no value is negative)'],
    ] },
    { t: 'p', text: '**Composite types in practice.** When an array is first declared without a size and later with one, or a function is declared once with an array parameter and once with a sized one, the composite type has the size. That is why `sizeof` of an `extern` array works once a declaration with a size has been seen.' },
    { t: 'example', id: 'declarations-composite', title: 'A composite type collects what each declaration knows', explain: 'The first declaration of `scores` has no size, so `sizeof scores` would be an error at that point. The second declaration (the definition) gives 5 elements; the composite type is `int [5]`, so afterwards `sizeof scores` is 20. The declarations of `total` are compatible because an array parameter is adjusted to a pointer: all three mean `int total(const int *, int)`. (Had the definition been written `const int s[10]`, the 10 would also be ignored, and gcc 13 adds a `-Warray-parameter` warning because the bounds look different.) The pointer assignment `int (*row)[] = &scores;` works because `int []` is compatible with `int [5]`.',
      code: `#include <stdio.h>

extern int scores[];                    /* incomplete: int [] */
int total(const int s[], int n);        /* parameter adjusted to const int * */
int total(const int *s, int n);         /* compatible redeclaration */

int scores[5] = { 7, 9, 4, 10, 6 };     /* composite type: int [5] */

int total(const int *s, int n)          /* the definition: the same type again */
{
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += s[i];
    return sum;
}

int main(void)
{
    int (*row)[] = &scores;             /* pointer to array of unknown size */
    size_t n = sizeof scores / sizeof scores[0];
    printf("%zu scores, total %d, first %d\\n", n, total(scores, (int)n), (*row)[0]);
    return 0;
}
` },
    { t: 'sub', text: 'Mistakes' },
    { t: 'list', items: [
      '**Mismatched declarations across files**: `extern double rate;` in `main.c` and `float rate = 0.5f;` in `rate.c`. Each file compiles; the linker matches names, not types; `main.c` reads 8 bytes where 4 were defined. Always include the header with the declaration in the file that defines the object, so the compiler sees both.',
      '**Assuming same size means same type**: on x86-64 Linux `long` and `long long` are both 8 bytes, but `long *` and `long long *` are incompatible: assigning one to the other needs a cast and gcc warns.',
      '**Calling through an incompatible function pointer type**: undefined behaviour even if it seems to work ([[function-pointer-basics]]).',
    ] },

    /* ───────────────────────── reading declarators ───────────────────────── */
    { t: 'h', slug: 'reading-declarators', text: 'Reading declarators, one declaration at a time', id: 'declarator-reading' },
    { t: 'p', text: 'A declaration has two parts: the **declaration specifiers** at the front (storage class, qualifiers, base type: `static const int`) and one or more **declarators**, each containing a name and the operators `*`, `[]` and `()` that build the full type around the base type. The rule for reading a declarator is in [[pointer-declarations]]: start at the name, go **right** through `[ ]` and `( )`, then **left** through `*`; parentheses group, so finish inside them first. Here are the ten declarations of this lesson, each on its own.' },
    { t: 'table', head: ['Declaration', 'Read as', 'Kind of entity', 'Storage created here?', '`sizeof a` (x86-64)'], rows: [
      ['`int a;`', 'a is an int', 'object', 'yes (a definition; at file scope a tentative one)', '4'],
      ['`extern int a;`', 'a is an int, defined elsewhere', 'object', '**no**: a declaration only', '4'],
      ['`static int a;`', 'a is an int with static storage (and internal linkage at file scope)', 'object', 'yes', '4'],
      ['`int *a;`', 'a is a pointer to int', 'object (a pointer)', 'yes: room for an address, not for an int', '8'],
      ['`int **a;`', 'a is a pointer to pointer to int', 'object', 'yes: one address', '8'],
      ['`int *a[5];`', 'a is an array of 5 pointers to int', 'object (an array)', 'yes: 5 addresses', '40'],
      ['`int (*a)[5];`', 'a is a pointer to an array of 5 ints', 'object (a pointer)', 'yes: one address', '8'],
      ['`int (*a)(int);`', 'a is a pointer to a function taking int, returning int', 'object (a pointer)', 'yes: one address', '8'],
      ['`int *a(void);`', 'a is a function taking no arguments, returning a pointer to int', '**function**', 'no: a prototype', 'not allowed'],
      ['`int (*a[5])(int);`', 'a is an array of 5 pointers to functions taking int, returning int', 'object (an array)', 'yes: 5 addresses', '40'],
    ] },
    { t: 'sub', text: 'Each declaration explained' },
    { t: 'list', items: [
      '`int a;` The simplest declarator: just a name. Inside a function it defines an automatic `int` (indeterminate until assigned); at file scope a zero-initialised global ([[tentative-definitions]]).',
      '`extern int a;` Same type, but `extern` without an initialiser makes it a pure declaration: it promises that some file defines `int a`. No memory is reserved by this line ([[linkage-kinds]]).',
      '`static int a;` Same type again; `static` changes storage duration (in a block) or linkage (at file scope), never the type ([[static-contexts]]).',
      '`int *a;` The `*` in the declarator makes `a` a pointer. Read it as "`*a` is an int": that is exactly how it is used ([[pointer-basics]]).',
      '`int **a;` Two levels: `a` points to an `int *`, which points to an int. Used to change a caller\'s pointer or to walk an array of pointers ([[double-pointers]]).',
      '`int *a[5];` `[]` binds tighter than `*`, so `a` is first an **array**; its elements are `int *`. Like `argv`, a table of addresses, each of which may point to a different place.',
      '`int (*a)[5];` The parentheses make `a` first a **pointer**, to a whole `int[5]`. `a + 1` moves 20 bytes; it is the type of the rows of `int m[][5]` ([[arrays-2d]]).',
      '`int (*a)(int);` A pointer to a function. Without the parentheses (`int *a(int);`) it would declare a function returning `int *`. Assign it a function name and call it as `a(3)` ([[function-pointer-basics]]).',
      '`int *a(void);` No parentheses around `*a`, so `a(void)` is read first: `a` is a **function**, returning `int *`. This is a prototype; it creates nothing.',
      '`int (*a[5])(int);` Name → right `[5]`: array of 5 → left `*`: pointers → right `(int)`: to functions taking int → left `int`: returning int. A dispatch table of 5 functions ([[dispatch-tables]]).',
    ] },
    { t: 'p', text: 'Type or pick any declaration in the visualiser. It splits the declaration into its parts and replays the right-left reading one step at a time. Try the error examples too: an array of functions or a function returning an array is not a valid type, and the visualiser says what to write instead.' },
    { t: 'visual', name: 'declLab', preset: 'basics' },
    { t: 'example', id: 'declarations-ten-in-use', title: 'The ten declarations, used', explain: 'Each object is used in the way its declaration reads. `ptrs[1]` holds the address of `shared` (`extern` here, defined at the bottom as 7). `*row` is the whole array `five`, so `(*row)[4]` is its last element, 50, and `row + 1` would move 20 bytes. `op` points to `twice`, so `op(21)` is 42. `make_counter` is a function returning a pointer to its own static counter. `table[2]` is the third function pointer in the array, `cube`, so `table[2](3)` is 27.',
      code: `#include <stdio.h>

int plain;                         /* int a;            */
extern int shared;                 /* extern int a;     */
static int hidden = 3;             /* static int a;     */

int twice(int x) { return 2 * x; }
int square(int x) { return x * x; }
int cube(int x) { return x * x * x; }

int *make_counter(void);           /* int *a(void);     */

int main(void)
{
    int *p = &plain;               /* int *a;           */
    int **pp = &p;                 /* int **a;          */
    int *ptrs[5] = { &plain, &shared, &hidden };   /* int *a[5]; rest NULL */
    int five[5] = { 10, 20, 30, 40, 50 };
    int (*row)[5] = &five;         /* int (*a)[5];      */
    int (*op)(int) = twice;        /* int (*a)(int);    */
    int (*table[5])(int) = { twice, square, cube };  /* int (*a[5])(int); */

    **pp = 4;                      /* changes plain through two pointers */
    printf("plain = %d, *ptrs[1] = %d, *ptrs[2] = %d\\n", plain, *ptrs[1], *ptrs[2]);
    printf("(*row)[4] = %d, sizeof *row = %zu\\n", (*row)[4], sizeof *row);
    printf("op(21) = %d, table[2](3) = %d\\n", op(21), table[2](3));
    int *c = make_counter();
    (*c)++;
    printf("counter after one increment: %d\\n", *make_counter());
    return 0;
}

int shared = 7;

int *make_counter(void)
{
    static int count = 100;
    return &count;                 /* safe: count has static storage duration */
}
` },
    { t: 'sub', text: 'Declarations that look alike' },
    { t: 'table', head: ['Pair', 'First', 'Second', 'How to tell'], rows: [
      ['`int *a[5]` vs `int (*a)[5]`', 'array of 5 pointers (40 bytes)', 'one pointer to an array of 5 ints (8 bytes)', 'parentheses around `*a` mean "pointer first"'],
      ['`int *a(int)` vs `int (*a)(int)`', 'a **function** returning `int *`', 'a **pointer** to a function returning `int`', 'same rule: without parentheses, `()` wins'],
      ['`const int *p` vs `int *const p`', 'pointer to const int: `*p = 1` is an error, `p++` is fine', 'const pointer to int: `p++` is an error, `*p = 1` is fine', '`const` applies to what is on its left (or right if nothing is left) ([[const-pointers]])'],
      ['`int a[3][4]` vs `int *a[3]`', '12 ints in one block, 48 bytes', '3 pointers, 24 bytes, rows elsewhere', 'only the first has the rows inside it'],
      ['`int f();` vs `int f(void);`', 'parameters not specified (old style)', 'no parameters', 'always write `(void)`; C23 makes `()` mean `(void)`'],
      ['`int *a, b;` vs `int *a, *b;`', '`a` is `int *`, `b` is **`int`**', 'both are `int *`', 'the `*` belongs to each declarator, not to the type'],
    ] },
    { t: 'p', text: 'The same visualiser with qualifiers: compare `const int *p`, `int const *p` (the same type) and `int *const p`.' },
    { t: 'visual', name: 'declLab', preset: 'qualifiers' },

    /* ───────────────────────── type names ───────────────────────── */
    { t: 'h', slug: 'type-names-and-abstract-declarators', text: 'Type names and abstract declarators', id: 'type-names' },
    { t: 'p', text: '**What it is.** Sometimes you need to write a type without declaring anything: in a cast, in `sizeof`, in a compound literal, in `_Generic`, or for an unnamed parameter in a prototype. C\'s answer is the **type name**: take a declaration and delete the identifier. What remains of the declarator is an **abstract declarator**. The parentheses and the position where the name was stay.' },
    { t: 'table', head: ['Declaration', 'Type name (name removed)', 'Used for example in'], rows: [
      ['`int x`', '`int`', '`(int)3.9`'],
      ['`int *p`', '`int *`', '`(int *)malloc(…)` (the cast is optional in C)'],
      ['`int *a[5]`', '`int *[5]`', '`sizeof(int *[5])` = 40'],
      ['`int (*p)[5]`', '`int (*)[5]`', '`sizeof(int (*)[5])` = 8'],
      ['`int (*f)(int)`', '`int (*)(int)`', 'a parameter: `void apply(int (*)(int));`'],
      ['`int (*t[5])(int)`', '`int (*[5])(int)`', '`sizeof(int (*[5])(int))` = 40'],
      ['`const char *const s`', '`const char *const`', '`(const char *const)s`'],
      ['`struct point p`', '`struct point`', 'a compound literal `(struct point){ 1, 2 }` ([[compound-literals]])'],
    ] },
    { t: 'p', text: '**How to find where the name was.** In a type name, the identifier would go at the one position where a name could legally stand: after all the `*`s and before the `[` or `(` that follow them. In `int (*[5])(int)` that is right after `*`: `int (*t[5])(int)`.' },
    { t: 'example', id: 'declarations-type-names', title: 'sizeof and _Generic with type names', explain: '`sizeof` of a type name needs parentheses: `sizeof(int *[5])` is an array of 5 pointers (40 bytes), `sizeof(int (*)[5])` a single pointer (8). `_Generic` chooses a branch by comparing the type of its controlling expression with type names: `fp` has the type `int (*)(int)`, and `&row` has the type `int (*)[3]`, so each finds its branch. Both are exact type matches; `int *` would not match `int (*)[3]`.',
      code: `#include <stdio.h>

#define KIND(x) _Generic((x),                  \\
    int (*)(int): "pointer to function (int) returning int", \\
    int (*)[3]:   "pointer to array of 3 int",  \\
    int *:        "pointer to int",             \\
    default:      "something else")

int inc(int v) { return v + 1; }

int main(void)
{
    int row[3] = { 1, 2, 3 };
    int (*fp)(int) = inc;
    printf("sizeof(int *[5])        = %zu\\n", sizeof(int *[5]));
    printf("sizeof(int (*)[5])      = %zu\\n", sizeof(int (*)[5]));
    printf("sizeof(int (*[5])(int)) = %zu\\n", sizeof(int (*[5])(int)));
    printf("fp:   %s\\n", KIND(fp));
    printf("&row: %s\\n", KIND(&row));
    printf("row:  %s\\n", KIND(row));
    return 0;
}
`, tryThis: ['Add a branch for `int (*)[5]` and pass a pointer to a 5-element array.'] },
    { t: 'p', text: 'Note `KIND(row)`: the array `row` is converted to a pointer to its first element before `_Generic` looks at it, so it matches `int *`, not `int [3]` ([[pointers-arrays]]).' },

    /* ───────────────────────── namespaces ───────────────────────── */
    { t: 'h', slug: 'identifier-namespaces', text: 'Name spaces of identifiers', id: 'identifier-namespaces' },
    { t: 'p', text: '**What it is.** The same spelling can be used for unrelated things at the same time, as long as they are in different **name spaces**. The compiler knows which name space is meant from the syntax around the name. C has four kinds:' },
    { t: 'table', head: ['Name space', 'Contains', 'Recognised by'], rows: [
      ['**labels**', 'statement labels', 'followed by `:` as a statement, or after `goto`'],
      ['**tags**', 'the names after `struct`, `union` and `enum` (all three share **one** tag name space)', 'preceded by `struct`, `union` or `enum`'],
      ['**members**', 'the members of a structure or union: a separate name space **for each** struct or union type', 'after `.` or `->`, or inside the member list'],
      ['**ordinary identifiers**', 'variables, functions, typedef names and enumeration constants', 'everything else'],
    ] },
    { t: 'p', text: '**Why it exists.** It lets C code use natural names: a `struct point` with members `x` and `y`, a variable `point` of that type, and another structure that also has an `x`. It is also the reason `typedef struct point point;` is legal: the tag `point` and the typedef name `point` live in different name spaces.' },
    { t: 'example', id: 'declarations-namespaces', title: 'One spelling, four meanings', explain: '`node` is a tag (`struct node`), a member (`n.node`), an ordinary variable, and a label, all at once, and the program is valid. Each use is unambiguous from the syntax. The typedef `pair` and the tag `pair` coexist for the same reason. What is **not** allowed is two ordinary identifiers with the same name in the same scope: a variable `pair` next to the typedef `pair` would be an error.',
      code: `#include <stdio.h>

struct node { int node; };              /* tag node, member node */
typedef struct pair { int a, b; } pair; /* tag pair and typedef name pair */

int main(void)
{
    struct node node = { 42 };          /* ordinary identifier node */
    pair p = { 1, 2 };
    int count = 0;
node:                                   /* label node */
    count++;
    if (count < 3)
        goto node;
    printf("node.node = %d, count = %d, p = %d %d\\n", node.node, count, p.a, p.b);
    return 0;
}
` },
    { t: 'sub', text: 'Clashes that do happen' },
    { t: 'list', items: [
      'A typedef name and a variable in the same scope: `typedef int size; int size;` is an error: both are ordinary identifiers.',
      'An enumeration constant and a variable: `enum { RED, GREEN }; int RED;` is an error for the same reason. Enum constants are not scoped to their enum.',
      '`struct color` and `enum color` in the same scope: an error, because structs, unions and enums share the tag name space.',
      'A function and a global variable with the same name: an error.',
    ] },

    /* ───────────────────────── reserved ───────────────────────── */
    { t: 'h', slug: 'reserved-identifiers', text: 'Reserved identifiers', id: 'reserved-identifiers' },
    { t: 'p', text: '**What it is.** Some names belong to the implementation: the compiler and the standard library use them for their own macros, built-ins and internal functions. If a program declares or defines one of them, the behaviour is undefined: it may clash with a hidden name in a header, today or after a compiler upgrade.' },
    { t: 'table', head: ['Names', 'Reserved for', 'Examples'], rows: [
      ['the 44 keywords', 'the language; never usable as names', '`int`, `static`, `_Bool`, `_Generic`'],
      ['beginning with `__` (two underscores)', 'any use, in every scope', '`__count`, `__builtin_expect`, `__STDC_VERSION__`'],
      ['beginning with `_` and a capital letter', 'any use, in every scope (future keywords use this form)', '`_Count`, `_Bool`, `_Atomic`'],
      ['beginning with `_` and anything else', 'use at **file scope** (in ordinary and tag name spaces)', '`_count` as a global or a struct tag'],
      ['standard library names with external linkage', 'always, even if you do not include the header', '`printf`, `exit`, `strlen`, `errno`, `malloc`'],
      ['macro names and file-scope names of an included header', 'while that header is included', '`EOF`, `NULL`, `FILE`, `SIZE_MAX`'],
      ['future library directions (C17 7.31)', 'may be added to the library later', '`str…`, `mem…`, `wcs…` followed by a lower-case letter; `is…`, `to…`; `E` + digit or capital (errno macros); `SIG…`, `LC_…`, `int…_t`/`uint…_t`'],
    ] },
    { t: 'code', code: `int __total;               /* reserved: two underscores */
static int _Buffer[10];     /* reserved: _ + capital */
int _counter;               /* reserved at file scope (fine as a local or member) */
int strlength(const char *s);  /* str + lower-case letter: reserved for future <string.h> names */
void exit_program(void);    /* fine: "exit" alone is reserved, exit_program is not */
int total_count;            /* fine */`, caption: 'Which names to avoid in your own code' },
    { t: 'p', text: '**In practice.** Do not start any of your own names with an underscore, never define a function with the name of a library function (a `int index;` global is fine in ISO C but clashes with the POSIX function `index` on many systems), and give your module a prefix (`stack_push`, `stack_pop`) to stay out of everyone\'s way. Header include guards like `__MYLIB_H__` are a common but wrong habit: write `MYLIB_H`.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'declarations-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with the reference solution.' },

    { t: 'exercise', id: 'declarations-ex-row-sums', kind: 'complete', level: 'easy', title: 'Sum each row of a matrix through a row parameter',
      task: 'The program reads a number of rows `n` (1 to 5) and then `n` rows of 4 integers into `int m[5][4]`. It passes `m` to `row_sums`, whose parameter `int (*rows)[4]` is a pointer to an array of 4 ints. Complete `row_sums` so that it prints one line per row, `row R: S` (R from 0). For\n\n```\n2\n1 2 3 4\n10 20 30 40\n```\n\nit prints `row 0: 10` and `row 1: 100`.',
      starter: `#include <stdio.h>

void row_sums(int (*rows)[4], int n)
{
    /* TODO: rows[r] is one int[4]; add its 4 elements and print the line */
    (void)rows;
    (void)n;
}

int main(void)
{
    int m[5][4], n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 5)
        return 1;
    for (int r = 0; r < n; r++)
        for (int c = 0; c < 4; c++)
            if (scanf("%d", &m[r][c]) != 1)
                return 1;
    row_sums(m, n);
    return 0;
}
`,
      solution: `#include <stdio.h>

void row_sums(int (*rows)[4], int n)
{
    for (int r = 0; r < n; r++) {
        int sum = 0;
        for (int c = 0; c < 4; c++)
            sum += rows[r][c];
        printf("row %d: %d\\n", r, sum);
    }
}

int main(void)
{
    int m[5][4], n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 5)
        return 1;
    for (int r = 0; r < n; r++)
        for (int c = 0; c < 4; c++)
            if (scanf("%d", &m[r][c]) != 1)
                return 1;
    row_sums(m, n);
    return 0;
}
`,
      tests: [{ stdin: '2\n1 2 3 4\n10 20 30 40\n', label: 'two rows' }, { stdin: '1\n-1 -2 -3 -4\n', label: 'one row' }, { stdin: '3\n0 0 0 0\n5 5 5 5\n1 0 0 9\n', label: 'three rows' }, { stdin: '5\n1 1 1 1\n2 2 2 2\n3 3 3 3\n4 4 4 4\n5 5 5 5\n', label: 'five rows' }],
      hints: ['`m` decays to `int (*)[4]`: a pointer to its first row.', '`rows[r]` is row `r` (an `int[4]`), and `rows[r][c]` is one element.'],
      explain: 'With `int (*rows)[4]`, `rows + 1` moves a whole row (16 bytes), so `rows[r][c]` addresses the same element as `m[r][c]` in `main` ([[declarator-reading]]).' },

    { t: 'exercise', id: 'declarations-ex-array-param', kind: 'fix', level: 'medium', title: 'sizeof of an array parameter',
      task: 'The program reads a count `n` (1 to 10) and then `n` integers, and prints their average with one decimal, as `average: A`. For `4` and `2 4 6 9` it should print `average: 5.2`. `average` computes the count with `sizeof a / sizeof a[0]`, which is wrong (gcc warns about it). Fix the program: pass the count as a second parameter. It must compile without warnings.',
      starter: `#include <stdio.h>

double average(const int a[10])
{
    size_t n = sizeof a / sizeof a[0];
    double sum = 0;
    for (size_t i = 0; i < n; i++)
        sum += a[i];
    return sum / n;
}

int main(void)
{
    int v[10], n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 10)
        return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &v[i]) != 1)
            return 1;
    printf("average: %.1f\\n", average(v));
    return 0;
}
`,
      solution: `#include <stdio.h>

double average(const int a[], int n)
{
    double sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    return sum / n;
}

int main(void)
{
    int v[10], n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 10)
        return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &v[i]) != 1)
            return 1;
    printf("average: %.1f\\n", average(v, n));
    return 0;
}
`,
      tests: [{ stdin: '4\n2 4 6 9\n', label: 'four values' }, { stdin: '1\n7\n', label: 'one value' }, { stdin: '10\n1 2 3 4 5 6 7 8 9 10\n', label: 'ten values' }, { stdin: '3\n-1 -2 -4\n', label: 'negatives' }],
      noWarnings: true,
      hints: ['A parameter declared `const int a[10]` is adjusted to `const int *a`: `sizeof a` is the size of a pointer (8).', 'The function cannot find out the length; the caller must pass it.'],
      explain: 'Parameter adjustment turns an array parameter into a pointer, and the `10` is ignored ([[compatible-types]]). `sizeof a / sizeof a[0]` was 8 / 4 = 2 whatever the input. Passing the count is the standard C idiom.' },

    { t: 'exercise', id: 'declarations-ex-pointer-sort', kind: 'modify', level: 'medium', title: 'Sort words through an array of pointers',
      task: 'The program reads up to 6 words (each at most 15 characters) into `char words[6][16]` and prints them as `input: w1 w2 …`. Modify it so that it also prints a second line `sorted: …` with the words in alphabetical order (by `strcmp`), **without moving the words themselves**: declare an array of pointers `char *order[6]`, point each element at a word, and sort the pointers (a simple insertion or bubble sort). The `input:` line must still show the original order. For `pear apple fig`:\n\n```\ninput: pear apple fig\nsorted: apple fig pear\n```',
      starter: `#include <stdio.h>

int main(void)
{
    char words[6][16];
    int n = 0;
    while (n < 6 && scanf("%15s", words[n]) == 1)
        n++;
    printf("input:");
    for (int i = 0; i < n; i++)
        printf(" %s", words[i]);
    printf("\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char words[6][16];
    char *order[6];
    int n = 0;
    while (n < 6 && scanf("%15s", words[n]) == 1) {
        order[n] = words[n];
        n++;
    }
    for (int i = 1; i < n; i++) {
        char *key = order[i];
        int j = i - 1;
        while (j >= 0 && strcmp(order[j], key) > 0) {
            order[j + 1] = order[j];
            j--;
        }
        order[j + 1] = key;
    }
    printf("input:");
    for (int i = 0; i < n; i++)
        printf(" %s", words[i]);
    printf("\\nsorted:");
    for (int i = 0; i < n; i++)
        printf(" %s", order[i]);
    printf("\\n");
    return 0;
}
`,
      tests: [{ stdin: 'pear apple fig\n', label: 'three words' }, { stdin: 'delta charlie bravo alpha echo foxtrot\n', label: 'six words' }, { stdin: 'only\n', label: 'one word' }, { stdin: 'b a b a\n', label: 'duplicates' }],
      requires: [{ pattern: 'char\\s*\\*\\s*\\w+\\s*\\[', message: 'Declare an array of pointers such as `char *order[6]` and sort the pointers.' }],
      hints: ['`char *order[6]` is an array of 6 pointers; `order[i] = words[i];` makes element i point at word i.', 'Swap pointers, not characters: moving an 8-byte address is cheaper than copying a string.'],
      explain: '`char words[6][16]` is 96 bytes of characters; `char *order[6]` is 48 bytes of addresses. Sorting `order` changes only which word each pointer refers to, so `words` keeps the input order ([[declarator-reading]] compares the two declarations).' },

    { t: 'exercise', id: 'declarations-ex-reserved', kind: 'write', level: 'hard', title: 'Is this name safe to use?',
      task: 'Write a program that reads names, one per line, until the end of input, and classifies each one with these rules, checked in this order:\n\n1. `invalid` if it is empty, starts with a digit, or contains a character other than a letter, a digit or `_`;\n2. `keyword` if it is one of the 44 C17 keywords (`auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Alignas _Alignof _Atomic _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local`);\n3. `reserved everywhere` if it starts with `__` or with `_` followed by a capital letter;\n4. `reserved at file scope` if it starts with `_`;\n5. `ok` otherwise.\n\nPrint `NAME: CLASS` for each line. Lines are at most 63 characters. For\n\n```\ncount\n_Count\n2fast\nwhile\n_tmp\n```\n\nprint\n\n```\ncount: ok\n_Count: reserved everywhere\n2fast: invalid\nwhile: keyword\n_tmp: reserved at file scope\n```',
      starter: `#include <stdio.h>

int main(void)
{
    /* read lines and classify them */
    return 0;
}
`,
      solution: `#include <ctype.h>
#include <stdio.h>
#include <string.h>

static const char *const keywords[] = {
    "auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum",
    "extern", "float", "for", "goto", "if", "inline", "int", "long", "register", "restrict", "return",
    "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void",
    "volatile", "while", "_Alignas", "_Alignof", "_Atomic", "_Bool", "_Complex", "_Generic",
    "_Imaginary", "_Noreturn", "_Static_assert", "_Thread_local",
};

static const char *classify(const char *s)
{
    if (s[0] == '\\0' || isdigit((unsigned char)s[0]))
        return "invalid";
    for (const char *p = s; *p; p++)
        if (!isalnum((unsigned char)*p) && *p != '_')
            return "invalid";
    for (size_t i = 0; i < sizeof keywords / sizeof keywords[0]; i++)
        if (strcmp(s, keywords[i]) == 0)
            return "keyword";
    if (s[0] == '_' && (s[1] == '_' || isupper((unsigned char)s[1])))
        return "reserved everywhere";
    if (s[0] == '_')
        return "reserved at file scope";
    return "ok";
}

int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("%s: %s\\n", line, classify(line));
    }
    return 0;
}
`,
      tests: [{ stdin: 'count\n_Count\n2fast\nwhile\n_tmp\n', label: 'example' }, { stdin: '__init\n_Bool\nmy-name\n_\nx1\n', label: 'underscores and dashes' }, { stdin: 'static_assert\n_Static_assert\nInt\n\n', label: 'near-keywords and an empty line' }, { stdin: 'a_b_c\n__\n_9lives\nsizeof\n', label: 'mixed' }],
      hints: ['Remove the newline that `fgets` keeps before classifying.', 'An empty line is `invalid`; `_` alone is `reserved at file scope`.', '`static_assert` is a macro from `<assert.h>`, not a keyword: it is `ok` by these rules.'],
      explain: 'The checks follow the order of C17 6.4.1 (keywords), 6.4.2 (identifier syntax) and 7.1.3 (reserved identifiers). `_Static_assert` is a keyword, so rule 2 catches it before the underscore rules ([[reserved-identifiers]]).' },

    { t: 'quiz', id: 'declarations-quiz', title: 'Declarations and definitions: assessment', questions: [
      { q: 'What does this program print?', code: `#include <stdio.h>

int n;
int n = 3;
int n;

int main(void)
{
    printf("%d\\n", n);
    return 0;
}
`, output: true, options: ['3', '0', 'nothing: it does not compile', '6'], answer: 0,
        why: 'Two tentative definitions and one real definition in one file all refer to the same object, defined by `int n = 3;`.' },
      { q: 'Which of these lines is a declaration but **not** a definition?', options: ['`extern int total;`', '`int total;` at file scope', '`static int total;`', '`int total = 0;`'], answer: 0,
        why: '`extern` without an initialiser only declares. The other three all create the object (the file-scope `int total;` is a tentative definition).' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int main(void)
{
    int x = 1;
    int *a[5] = { &x };
    int (*b)[5] = NULL;
    printf("%zu %zu\\n", sizeof a, sizeof b);
    return 0;
}
`, output: true, options: ['40 8', '8 40', '40 40', '8 8'], answer: 0,
        why: '`a` is an array of 5 pointers (5 × 8 bytes). `b` is a single pointer to an array of 5 ints: 8 bytes.' },
      { q: 'How is `int (*a[5])(int);` read?', options: ['a is an array of 5 pointers to functions taking int and returning int', 'a is a pointer to an array of 5 functions', 'a is a function returning an array of 5 pointers', 'a is a pointer to a function returning an array of 5 ints'], answer: 0,
        why: 'Name, then right `[5]` (array of 5), left `*` (pointers), right `(int)` (to functions taking int), left `int` (returning int). An array of functions would not even be a valid type.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

extern int arr[];
int arr[] = { 4, 5, 6 };

int main(void)
{
    printf("%zu\\n", sizeof arr / sizeof arr[0]);
    return 0;
}
`, output: true, options: ['3', '2', '1', 'nothing: sizeof of an incomplete type'], answer: 0,
        why: 'The definition completes the type from its initialiser: `int [3]`. After it, `sizeof arr` is 12 and the division gives 3.' },
      { q: 'Is `struct x { int x; } x;` valid C, and why?', options: ['yes: the tag, the member and the variable are in three different name spaces', 'no: `x` is declared three times in one scope', 'no: a member cannot have the name of its structure', 'only in C++'], answer: 0,
        why: 'Tags, members of each structure, and ordinary identifiers are separate name spaces, so the three `x`s do not collide.' },
      { q: 'With only `struct node;` declared (no member list yet), which of these is allowed?', options: ['`struct node *head = NULL;`', '`struct node n;`', '`sizeof(struct node)`', '`head->next` where `head` is a `struct node *`'], answer: 0,
        why: 'A pointer to an incomplete type is fine; its size is known. Objects, `sizeof` and member access all need the complete type.' },
      { q: 'Which name is safe to use for a global variable in your program?', options: ['`total_count`', '`_count`', '`__count`', '`_Count`'], answer: 0,
        why: 'Names starting with `__` or `_` + capital are reserved everywhere; `_` + lower-case is reserved at file scope, which is where globals live.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int main(void)
{
    printf("%zu %zu\\n", sizeof(char [10]), sizeof(char (*)[10]));
    return 0;
}
`, output: true, options: ['10 8', '8 10', '10 10', '8 8'], answer: 0,
        why: '`char [10]` is the type name of an array of 10 chars (10 bytes). `char (*)[10]` is a pointer to such an array: 8 bytes on x86-64.' },
      { q: 'In C17, what does the declaration `int f();` say about `f`\'s parameters?', options: ['nothing: the parameters are not specified', 'that `f` takes no parameters', 'that `f` takes one int', 'that `f` is variadic'], answer: 0,
        why: 'Empty parentheses in a declaration are an old-style declarator: no information. Write `int f(void);` to declare that there are none. (C23 changed `()` to mean `(void)`.)' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'FileText', title: 'Headers declare, sources define', text: 'Every library ships headers of `extern` declarations and prototypes, and one definition of each in its `.c` files or compiled library.' },
      { icon: 'Lock', title: 'Opaque handles', text: '`FILE`, `DIR`, `sqlite3` and most C library handles are pointers to incomplete struct types: users can pass them around but never see inside.' },
      { icon: 'Workflow', title: 'Callback and table declarations', text: '`void (*signal(int, void (*)(int)))(int)` and `int (*cmp)(const void *, const void *)` appear in real APIs; reading them is a daily skill.' },
      { icon: 'Terminal', title: 'cdecl', text: 'The `cdecl` tool turns "declare x as array 5 of pointer to function (int) returning int" into C and back: the same rule as the visualiser.' },
      { icon: 'Bug', title: 'Link-time type mismatches', text: 'A global declared with different types in two files is a bug no compiler sees. Including the declaring header in the defining file, and `-flto` link-time checks, catch it.' },
      { icon: 'ShieldCheck', title: 'Coding standards', text: 'MISRA C and CERT C forbid reserved identifiers, tentative definitions spread across files, and declarations with `()` instead of `(void)`.' },
    ] },
  ],
};
