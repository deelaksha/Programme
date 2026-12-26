import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'structs',
  group: 'User-defined types and dynamic memory',
  title: 'Structures, unions and enums',
  icon: 'Boxes',
  color: '#e8590c',
  tagline: 'Grouping related data: struct definitions, member access, structs and functions, memory layout and padding, unions, enums and bit-fields.',
  minutes: 85,
  keyPoints: [
    '`struct point { int x; int y; };` defines a new type; `struct point p = {1, 2};` creates a variable of it. Members are accessed with `p.x`, or `q->x` through a pointer (`q->x` means `(*q).x`).',
    'Structures can be assigned, passed to and returned from functions; each of these copies every member. Pass a pointer (`const struct T *`) to avoid copying large structures.',
    'Structures cannot be compared with `==`; compare member by member.',
    'The compiler may insert **padding** between members and at the end so each member is correctly aligned. `sizeof` includes it; member order changes it; `offsetof` reports offsets.',
    'A **union** stores all its members at the same address: only one is meaningful at a time. A tag field next to it records which one.',
    'An **enum** defines named integer constants; the enumeration type is an integer type, so a `switch` on it is common.',
  ],
  blocks: [
    { t: 'p', text: 'A student has a name, an ID and a grade average; a network packet has a source, a destination, a length and a payload; a point has an x and a y. A **structure** groups such related values, possibly of different types, into one object that can be stored, copied, passed to functions and kept in arrays.' },
    { t: 'p', text: 'This lesson covers structures, the closely related **unions** and **enumerations**, and the memory layout the compiler chooses for them. The keyword reference has a card for each: [[kw:struct]], [[kw:union]], [[kw:enum]], [[kw:typedef]].' },
    { t: 'note', tone: 'info', title: 'Seeing the layout', text: 'In the traces, a structure is shown member by member with its **offset** (distance in bytes from the start of the structure) and size, plus a byte map: one cell per byte, coloured by member, with **padding** hatched. Offsets and sizes are recorded from the compiled program, x86-64 Linux with gcc.' },

    /* ───────────────────────── defining ───────────────────────── */
    { t: 'h', slug: 'defining-and-using-a-structure', text: 'Defining and using a structure', id: 'struct-basics' },
    { t: 'code', code: `struct student {          /* the structure tag */
    char name[20];        /* members */
    int id;
    double average;
};                        /* note the semicolon */

struct student s = { "Ada", 1001, 91.5 };
s.average = 93.0;         /* the . operator selects a member */`, caption: 'Defining a type, then a variable of it' },
    { t: 'list', items: [
      'The definition creates a **type** named `struct student`; it reserves no memory. Variables of the type are declared like any other.',
      'Members are initialised in order from a brace list; omitted members become 0. **Designated initialisers** name the members: `{ .id = 1001, .name = "Ada" }`, in any order (C99).',
      '`s.member` selects a member. Members are ordinary lvalues: they can be read, assigned, have their address taken, and be passed to `scanf`.',
      '`typedef struct student Student;` gives the type a one-word name ([[kw:typedef]]). Many code bases do this; the Linux kernel prefers to keep `struct` visible.',
    ] },
    { t: 'trace', id: 'structs-trace-basics', title: 'A structure, member by member', addrs: true,
      explain: 'The byte map shows `name` (20 bytes), then `id` at offset 20, then 4 hatched bytes of padding so that `average`, a `double`, starts at offset 24, a multiple of 8. `sizeof` is 32.',
      code: `#include <stdio.h>

struct student {
    char name[20];
    int id;
    double average;
};

int main(void)
{
    struct student s = { "Ada", 1001, 91.5 };
    s.average = 93.0;
    s.id++;
    printf("%s (%d): %.1f, sizeof %zu\\n", s.name, s.id, s.average, sizeof s);
    return 0;
}` },

    /* ───────────────────────── pointers ───────────────────────── */
    { t: 'h', slug: 'structures-and-pointers', text: 'Structures and pointers: the -> operator', id: 'arrow-operator' },
    { t: 'p', text: 'With a pointer to a structure, `(*p).x` selects a member of the pointed-to structure. The parentheses are needed because `.` binds tighter than `*`, so C provides a shorthand: **`p->x`** means exactly `(*p).x` ([[op:member]]).' },
    { t: 'table', head: ['Expression', 'With `struct point pt; struct point *pp = &pt;`'], rows: [
      ['`pt.x`', 'member x of the structure'],
      ['`pp->x`', 'member x of the structure pp points to: the same object'],
      ['`(*pp).x`', 'the same, written out'],
      ['`*pp.x`', 'error: parsed as `*(pp.x)`, and a pointer has no members'],
      ['`&pt.x`', 'the address of the member (`&` applies to `pt.x`)'],
    ] },
    { t: 'trace', id: 'structs-trace-arrow', title: 'Changing a structure through a pointer', addrs: true,
      explain: '`move` receives `&p`; inside it, `pt` is labelled **→ p**. `pt->x += dx` changes `main`\'s structure directly.',
      code: `#include <stdio.h>

struct point {
    int x, y;
};

void move(struct point *pt, int dx, int dy)
{
    pt->x += dx;
    pt->y += dy;
}

int main(void)
{
    struct point p = { .x = 1, .y = 2 };
    move(&p, 10, 20);
    printf("(%d, %d)\\n", p.x, p.y);
    return 0;
}` },

    /* ───────────────────────── functions ───────────────────────── */
    { t: 'h', slug: 'structures-and-functions', text: 'Structures and functions: copies and pointers', id: 'structs-functions' },
    { t: 'p', text: 'Unlike arrays, structures behave like ordinary values: `b = a;` copies every member (including arrays inside), a structure argument is copied into the parameter, and a function can return a structure. This is convenient for small structures such as points, colours and complex numbers.' },
    { t: 'p', text: 'For large structures, copying costs time and stack space, so functions usually take a pointer: `const struct T *` when they only read, `struct T *` when they modify. One thing structures cannot do is compare: `a == b` is a compile error. Compare the members you care about, because `memcmp` would also compare the padding bytes, whose contents are unspecified.' },
    { t: 'example', id: 'structs-functions-1', title: 'Returning a structure, and comparing two', explain: '`midpoint` returns a new structure by value. `same_point` compares member by member. The commented-out line does not compile.',
      code: `#include <stdio.h>

struct point { double x, y; };

struct point midpoint(struct point a, struct point b)
{
    struct point m = { (a.x + b.x) / 2, (a.y + b.y) / 2 };
    return m;
}

int same_point(const struct point *a, const struct point *b)
{
    return a->x == b->x && a->y == b->y;
}

int main(void)
{
    struct point a = {0, 0}, b = {4, 6};
    struct point m = midpoint(a, b);
    struct point c = m;              /* copies both members */
    c.x = 99;
    printf("m = (%g, %g), c = (%g, %g)\\n", m.x, m.y, c.x, c.y);
    /* if (m == c) ...                  error: invalid operands to binary == */
    printf("same: %d\\n", same_point(&m, &c));
    return 0;
}` },
    { t: 'exercise', id: 'structs-ex-rect', kind: 'complete', title: 'Area and containment',
      task: 'Complete `area` (width times height) and `contains` (1 if the point is inside the rectangle or on its edge, else 0). The rectangle is given by its bottom-left corner and its size. For the input `0 0 4 3  2 1` the program prints `area 12, contains 1`.',
      starter: `#include <stdio.h>

struct rect { int x, y, w, h; };
struct point { int x, y; };

int area(const struct rect *r)
{
    return 0; /* TODO */
}

int contains(const struct rect *r, struct point p)
{
    return 0; /* TODO */
}

int main(void)
{
    struct rect r;
    struct point p;
    if (scanf("%d %d %d %d %d %d", &r.x, &r.y, &r.w, &r.h, &p.x, &p.y) != 6)
        return 1;
    printf("area %d, contains %d\\n", area(&r), contains(&r, p));
    return 0;
}`,
      solution: `#include <stdio.h>

struct rect { int x, y, w, h; };
struct point { int x, y; };

int area(const struct rect *r)
{
    return r->w * r->h;
}

int contains(const struct rect *r, struct point p)
{
    return p.x >= r->x && p.x <= r->x + r->w && p.y >= r->y && p.y <= r->y + r->h;
}

int main(void)
{
    struct rect r;
    struct point p;
    if (scanf("%d %d %d %d %d %d", &r.x, &r.y, &r.w, &r.h, &p.x, &p.y) != 6)
        return 1;
    printf("area %d, contains %d\\n", area(&r), contains(&r, p));
    return 0;
}`,
      tests: [{ stdin: '0 0 4 3 2 1\n' }, { stdin: '0 0 4 3 5 1\n' }, { stdin: '1 1 2 2 3 3\n' }, { stdin: '-2 -2 1 1 0 0\n' },
        { stdin: '0 0 4 3 4 3\n', label: 'the top-right corner is on the edge' }, { stdin: '0 0 4 3 -1 1\n', label: 'left of the rectangle' },
        { stdin: '0 0 4 3 2 4\n', label: 'just above the rectangle' }, { stdin: '5 5 0 0 5 5\n', label: 'a rectangle of size zero' },
        { stdin: '0 0 4 3 0 0\n0 0 4 3 4 0\n0 0 4 3 0 -1\n0 0 4 3 5 3\n10 20 7 6 13 26\n', fn: true, label: 'area and contains on several rectangles and points (one per line)' }],
      harness: `#include <stdio.h>
int main(void)
{
    struct rect r;
    struct point p;
    while (scanf("%d %d %d %d %d %d", &r.x, &r.y, &r.w, &r.h, &p.x, &p.y) == 6)
        printf("rect (%d,%d) %dx%d, point (%d,%d): area %d, contains %d\\n", r.x, r.y, r.w, r.h, p.x, p.y, area(&r), contains(&r, p));
    return 0;
}
`,
      hints: ['`r` is a pointer, so use `r->w`; `p` is a structure, so use `p.x`.'] },

    /* ───────────────────────── arrays & nesting ───────────────────────── */
    { t: 'h', slug: 'arrays-of-structures-and-nesting', text: 'Arrays of structures and nested structures', id: 'struct-arrays' },
    { t: 'p', text: 'An array of structures is the C version of a table: each element is a row, each member a column. `items[i].price` is the price in row `i`. A member can itself be a structure (`order.ship_to.city`) or an array.' },
    { t: 'example', id: 'structs-arrays-1', title: 'An inventory table', explain: 'The array is initialised with one brace list per element. The loop finds the most valuable line and the total value; the report uses field widths to line up columns.',
      code: `#include <stdio.h>

struct item {
    char name[16];
    int qty;
    double price;
};

int main(void)
{
    struct item stock[] = {
        { "cable", 40, 2.50 },
        { "switch", 3, 89.00 },
        { "router", 2, 149.90 },
        { "sfp", 12, 18.75 },
    };
    int n = sizeof stock / sizeof stock[0];
    double total = 0;
    int best = 0;
    for (int i = 0; i < n; i++) {
        double value = stock[i].qty * stock[i].price;
        total += value;
        if (value > stock[best].qty * stock[best].price)
            best = i;
        printf("%-8s %4d x %7.2f = %8.2f\\n", stock[i].name, stock[i].qty, stock[i].price, value);
    }
    printf("total %.2f; largest value: %s\\n", total, stock[best].name);
    return 0;
}` },
    { t: 'exercise', id: 'structs-ex-best', kind: 'write', title: 'Best student',
      task: 'Each input line has a name (one word) and three marks. Read up to 10 students into an array of `struct student { char name[20]; int marks[3]; }`, then print the name and average (one decimal) of the student with the highest average, as `best: NAME (AVG)`. If there is a tie, print the first.',
      starter: `#include <stdio.h>

struct student {
    char name[20];
    int marks[3];
};

int main(void)
{
    struct student s[10];
    int n = 0;
    /* read, then find the best average */
    return 0;
}`,
      solution: `#include <stdio.h>

struct student {
    char name[20];
    int marks[3];
};

double average(const struct student *st)
{
    return (st->marks[0] + st->marks[1] + st->marks[2]) / 3.0;
}

int main(void)
{
    struct student s[10];
    int n = 0;
    while (n < 10 && scanf("%19s %d %d %d", s[n].name, &s[n].marks[0], &s[n].marks[1], &s[n].marks[2]) == 4)
        n++;
    if (n == 0)
        return 1;
    int best = 0;
    for (int i = 1; i < n; i++)
        if (average(&s[i]) > average(&s[best]))
            best = i;
    printf("best: %s (%.1f)\\n", s[best].name, average(&s[best]));
    return 0;
}`,
      tests: [{ stdin: 'Ada 90 85 99\nLinus 70 95 80\nGrace 99 99 98\n' }, { stdin: 'Solo 50 60 70\n' }, { stdin: 'A 80 80 80\nB 90 70 80\n' },
        { stdin: 'Low 10 20 30\nMid 50 50 51\nTop 100 100 99\n', label: 'best last, average not a whole number' }, { stdin: 'Zed 0 0 0\nOne 0 0 1\n', label: 'marks of zero' },
        { stdin: 'S1 50 50 50\nS2 51 51 51\nS3 52 52 52\nS4 53 53 53\nS5 54 54 54\nS6 55 55 55\nS7 56 56 56\nS8 57 57 57\nS9 58 58 58\nS10 59 59 59\nS11 99 99 99\n', label: 'an 11th student is not read' }],
      hints: ['`scanf("%19s %d %d %d", s[n].name, &s[n].marks[0], …)`: `name` is an array, so no `&`.', 'A helper `double average(const struct student *st)` keeps the loop readable.'] },

    /* ───────────────────────── layout ───────────────────────── */
    { t: 'h', slug: 'memory-layout-and-padding', text: 'Memory layout, alignment and padding', id: 'struct-padding' },
    { t: 'p', text: 'Members are stored in the order they are declared, the first at offset 0. But most processors read a value fastest (and some only) when its address is a multiple of its size: its **alignment**. On x86-64, `char` has alignment 1, `short` 2, `int` and `float` 4, `double`, `long` and pointers 8. To keep every member aligned, the compiler inserts unused **padding** bytes between members, and at the end so that in an array every element is aligned too.' },
    { t: 'trace', id: 'structs-trace-padding', title: 'The same members, two orders', addrs: true,
      explain: 'Both structures hold a `char`, a `double` and a `short`. Declared in that order the compiler needs 7 bytes of padding before `value` and 6 at the end (24 bytes in total); ordered largest first it needs only 5 at the end (16 bytes). Compare the hatched cells.',
      code: `#include <stdio.h>
#include <stddef.h>

struct loose {
    char flag;
    double value;
    short code;
};

struct tight {
    double value;
    short code;
    char flag;
};

int main(void)
{
    struct loose a = { 'y', 2.5, 7 };
    struct tight b = { 2.5, 7, 'y' };
    printf("sizeof loose %zu, tight %zu\\n", sizeof a, sizeof b);
    printf("offsetof(struct loose, value) = %zu\\n", offsetof(struct loose, value));
    return 0;
}` },
    { t: 'list', items: [
      '`sizeof` a structure is at least the sum of its members, often more. Never compute it by adding member sizes.',
      '`offsetof(type, member)` from `<stddef.h>` gives a member\'s offset.',
      'Ordering members from largest to smallest alignment usually minimises padding, which matters for large arrays of structures.',
      'The layout is decided by the platform\'s ABI, not by C. A structure written to a file or sent over a network as raw bytes may not be readable on another platform; serialise member by member instead ([[network-byte-order]]).',
      'gcc\'s `__attribute__((packed))` removes padding for hardware or protocol layouts, at the cost of slower or, on some processors, faulting unaligned access.',
    ] },

    /* ───────────────────────── unions ───────────────────────── */
    { t: 'visual', name: 'layoutLab', preset: 'padding' },
    { t: 'h', slug: 'unions', text: 'Unions', id: 'unions' },
    { t: 'p', text: 'A **union** looks like a structure, but all its members start at offset 0 and share the same bytes: its size is that of its largest member (plus padding). It holds **one** of its members at a time. Writing one member and reading another reinterprets the bytes; C allows this for unions (C17 6.5.2.3), which is one of the safe ways to view an object\'s representation ([[endianness]] uses it to look at bytes).' },
    { t: 'p', text: 'The common use is a **tagged union**: a structure with an `enum` tag that records which union member is valid, so one type can hold different kinds of value: a number or a string, an IPv4 or an IPv6 address, the payload of different message types.' },
    { t: 'trace', id: 'structs-trace-union', title: 'A tagged union', addrs: true,
      explain: 'Writing `v.as.i` and then `v.as.d` reuses the same 8 bytes. After the second write, `as.i` reads 0: on x86-64 it overlaps the low 4 bytes of the `double` 3.75, whose bit pattern is 0x400E000000000000. Only the `kind` tag tells the program which member is meaningful.',
      code: `#include <stdio.h>

enum kind { INT, DOUBLE };

struct value {
    enum kind kind;
    union {
        int i;
        double d;
    } as;
};

void print(const struct value *v)
{
    if (v->kind == INT)
        printf("int %d\\n", v->as.i);
    else
        printf("double %g\\n", v->as.d);
}

int main(void)
{
    struct value v;
    v.kind = INT;
    v.as.i = 42;
    print(&v);
    v.kind = DOUBLE;
    v.as.d = 3.75;
    print(&v);
    return 0;
}` },

    /* ───────────────────────── enums ───────────────────────── */
    { t: 'visual', name: 'layoutLab', preset: 'union' },
    { t: 'h', slug: 'enumerations', text: 'Enumerations', id: 'enums' },
    { t: 'p', text: '`enum color { RED, GREEN, BLUE };` defines three named **constants** of type `int` with values 0, 1 and 2, and a type `enum color`. Values can be set explicitly (`enum { HTTP = 80, HTTPS = 443 };`); unset ones continue from the previous value plus 1. The enum type is an integer type, compatible with some integer type the compiler chooses ([[kw:enum]]).' },
    { t: 'list', items: [
      'Enums replace "magic numbers" with names, and they are real constants, usable in `case` labels and array sizes.',
      'C does not restrict an enum variable to the listed values: `enum color c = 7;` compiles. A `switch` with a `default` handles unexpected values.',
      'gcc\'s `-Wswitch` (in `-Wall`) warns when a `switch` on an enum misses one of its values and has no `default`, which catches forgotten cases when a value is added.',
    ] },
    { t: 'example', id: 'structs-enum-1', title: 'Names for states and codes', explain: 'A `const char *` array indexed by the enum gives each value a printable name. `COUNT` at the end is a common trick: it equals the number of values.',
      code: `#include <stdio.h>

enum state { IDLE, CONNECTING, CONNECTED, CLOSED, STATE_COUNT };
enum port { FTP = 21, SSH = 22, HTTP = 80, HTTPS = 443 };

static const char *state_name[STATE_COUNT] = { "idle", "connecting", "connected", "closed" };

int main(void)
{
    for (enum state s = IDLE; s < STATE_COUNT; s++)
        printf("%d = %s\\n", s, state_name[s]);
    enum port p = HTTPS;
    switch (p) {
    case FTP: case SSH: printf("legacy or admin port\\n"); break;
    case HTTP:          printf("plain web\\n"); break;
    case HTTPS:         printf("secure web on %d\\n", p); break;
    }
    printf("sizeof(enum port) = %zu\\n", sizeof(enum port));
    return 0;
}` },

    /* ───────────────────────── bit-fields ───────────────────────── */
    { t: 'h', slug: 'bit-fields', text: 'Bit-fields', id: 'bit-fields' },
    { t: 'p', text: 'A member declared with a width, `unsigned ready : 1;`, is a **bit-field**: it occupies only that many bits, and several can share one storage unit. Bit-fields save memory for flags and small counters and read naturally (`status.ready = 1`). Two cautions: the order of bits within the unit and the unit size are implementation-defined, so bit-fields must not be used to match a hardware register or protocol layout portably (use masks and shifts, [[bit-operators]]); and you cannot take the address of a bit-field.' },
    { t: 'example', id: 'structs-bits-1', title: 'Flags packed into one int', explain: 'Five fields use 14 bits, so the whole structure fits in one 4-byte unit. Values that do not fit are cut to the field width: 9 in a 3-bit field becomes 1.',
      code: `#include <stdio.h>

struct port_status {
    unsigned link_up : 1;
    unsigned full_duplex : 1;
    unsigned speed_code : 3;     /* 0-7 */
    unsigned vlan_mode : 2;
    unsigned errors : 7;          /* 0-127 */
};

int main(void)
{
    struct port_status st = {0};
    st.link_up = 1;
    st.full_duplex = 1;
    st.speed_code = 5;
    st.errors = 100;
    printf("link %u, duplex %u, speed code %u, errors %u, sizeof %zu\\n",
           st.link_up, st.full_duplex, st.speed_code, st.errors, sizeof st);
    unsigned nine = 9;
    st.speed_code = nine;         /* only the low 3 bits are kept */
    printf("speed_code after storing 9: %u\\n", st.speed_code);
    return 0;
}` },

    { t: 'p', text: 'Going further: self-referential and opaque structures, anonymous members, shallow and deep copies, `offsetof` and flexible array members are covered in [[lesson:advanced-structs]].' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'structs-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'structs-ex-sort', kind: 'write', title: 'Sort records by a member',
      task: 'Read up to 10 lines of `name age` into an array of `struct person { char name[20]; int age; }`. Print them ordered by age, youngest first (keep input order for equal ages), one per line as `age name`.',
      starter: `#include <stdio.h>

struct person {
    char name[20];
    int age;
};

int main(void)
{
    struct person p[10];
    int n = 0;
    /* read, sort by age (insertion sort keeps equal ages in order), print */
    return 0;
}`,
      solution: `#include <stdio.h>

struct person {
    char name[20];
    int age;
};

int main(void)
{
    struct person p[10];
    int n = 0;
    while (n < 10 && scanf("%19s %d", p[n].name, &p[n].age) == 2)
        n++;
    for (int i = 1; i < n; i++) {
        struct person x = p[i];
        int j = i - 1;
        while (j >= 0 && p[j].age > x.age) {
            p[j + 1] = p[j];
            j--;
        }
        p[j + 1] = x;
    }
    for (int i = 0; i < n; i++)
        printf("%d %s\\n", p[i].age, p[i].name);
    return 0;
}`,
      tests: [{ stdin: 'Ada 36\nLinus 21\nGrace 85\nKen 21\n' }, { stdin: 'One 5\n' }, { stdin: '' },
        { stdin: 'E 50\nD 40\nC 30\nB 20\nA 10\n', label: 'reverse order' }, { stdin: 'Ann 7\nBob 7\nCid 7\nDee 3\n', label: 'equal ages keep their input order' },
        { stdin: 'P1 10\nP2 9\nP3 8\nP4 7\nP5 6\nP6 5\nP7 4\nP8 3\nP9 2\nP10 1\nP11 0\n', label: 'an 11th line is not read' }],
      hints: ['Structures can be assigned with `=`, which copies all members: that makes moving records easy.', 'Use `>` (not `>=`) in the inner loop so equal ages keep their order.'] },
    { t: 'exercise', id: 'structs-ex-birthday', kind: 'fix', level: 'easy', title: 'A birthday that only changes a copy',
      task: 'The program reads `name age` into a `struct person`, calls `birthday` to add one year, and prints `NAME is now AGE`. For `Ada 36` it must print `Ada is now 37`, but it prints `Ada is now 36`: `birthday` receives a copy of the structure. Fix `birthday` and its call so the caller\'s structure changes. Invalid input prints `invalid input`.',
      starter: `#include <stdio.h>

struct person {
    char name[20];
    int age;
};

void birthday(struct person p)
{
    p.age++;
}

int main(void)
{
    struct person p;
    if (scanf("%19s %d", p.name, &p.age) != 2) {
        printf("invalid input\\n");
        return 1;
    }
    birthday(p);
    printf("%s is now %d\\n", p.name, p.age);
    return 0;
}`,
      solution: `#include <stdio.h>

struct person {
    char name[20];
    int age;
};

void birthday(struct person *p)
{
    p->age++;
}

int main(void)
{
    struct person p;
    if (scanf("%19s %d", p.name, &p.age) != 2) {
        printf("invalid input\\n");
        return 1;
    }
    birthday(&p);
    printf("%s is now %d\\n", p.name, p.age);
    return 0;
}`,
      tests: [{ stdin: 'Ada 36\n', label: 'typical' }, { stdin: 'Baby 0\n', label: 'age zero' }, { stdin: 'Grace -1\n', label: 'negative age' }, { stdin: 'Ken\n', label: 'age missing' },
        { stdin: '', label: 'empty input' }, { stdin: 'Ada x\n', label: 'age not a number' }, { stdin: '  Linus\n\n 54', label: 'extra whitespace, no final newline' }],
      hints: ['A structure passed by value is copied, exactly like an `int`.', 'Take a `struct person *` and use `p->age`; call it with `&p`.'],
      explain: '`birthday` now receives the address of the caller\'s structure, so `p->age++` changes the original instead of a local copy.' },
    { t: 'exercise', id: 'structs-ex-lights', kind: 'modify', level: 'easy', title: 'Add a state to an enum-driven traffic light',
      task: 'The program reads a number of steps (1 to 20) and prints the traffic-light sequence starting at red, separated by spaces: for `4` it prints `red green yellow red`. Add a fourth state `RED_YELLOW` (printed `red+yellow`) between `RED` and `GREEN`, as in the UK, so that `4` prints `red red+yellow green yellow`. Change only the enum and the name table: `next_light` and `main` already work for any number of states. Invalid input prints `invalid input`.',
      starter: `#include <stdio.h>

enum light { RED, GREEN, YELLOW, LIGHT_COUNT };

static const char *light_name[LIGHT_COUNT] = { "red", "green", "yellow" };

static enum light next_light(enum light l)
{
    return (enum light)((l + 1) % LIGHT_COUNT);
}

int main(void)
{
    int steps;
    if (scanf("%d", &steps) != 1 || steps < 1 || steps > 20) {
        printf("invalid input\\n");
        return 1;
    }
    enum light l = RED;
    for (int i = 0; i < steps; i++) {
        printf(i ? " %s" : "%s", light_name[l]);
        l = next_light(l);
    }
    printf("\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

enum light { RED, RED_YELLOW, GREEN, YELLOW, LIGHT_COUNT };

static const char *light_name[LIGHT_COUNT] = { "red", "red+yellow", "green", "yellow" };

static enum light next_light(enum light l)
{
    return (enum light)((l + 1) % LIGHT_COUNT);
}

int main(void)
{
    int steps;
    if (scanf("%d", &steps) != 1 || steps < 1 || steps > 20) {
        printf("invalid input\\n");
        return 1;
    }
    enum light l = RED;
    for (int i = 0; i < steps; i++) {
        printf(i ? " %s" : "%s", light_name[l]);
        l = next_light(l);
    }
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '4\n', label: 'one full cycle' }, { stdin: '1\n', label: 'one step' }, { stdin: '9\n', label: 'more than two cycles' }, { stdin: '0\n', label: 'out of range' }, { stdin: 'go\n', label: 'not a number' }],
      hints: ['Enumerators are numbered in order, so inserting `RED_YELLOW` after `RED` shifts the later values and `LIGHT_COUNT` becomes 4.', 'The name table is indexed by the enum: its strings must be in the same order.'],
      explain: 'Because `LIGHT_COUNT` is the last enumerator it always equals the number of states, so `% LIGHT_COUNT` and the array size follow the enum automatically.' },
    { t: 'exercise', id: 'structs-ex-shapes', kind: 'write', level: 'hard', title: 'Total area of shapes stored in a tagged union',
      task: 'Read lines of the form `circle R`, `rect W H` or `tri B H` (non-negative numbers, nothing else on the line). Store each valid shape in an array of at most 10 `struct shape`, a tagged union: an `enum` member says which kind it is and a union holds the radius, or the width and height, or the base and height. A line that does not match prints `line N: invalid` (N counts every line read) and is skipped; reading stops at end of input or when 10 shapes are stored. Then print every stored shape as `KIND AREA` and finally `total T`, areas with 2 decimals (use 3.14159265358979 for pi, a triangle is base times height divided by 2).',
      starter: `#include <stdio.h>
#include <string.h>

/* enum kind, struct shape with a union, an area function */

int main(void)
{
    /* read lines with fgets, classify with sscanf, store, then print */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

enum kind { CIRCLE, RECT, TRI };

static const char *kind_name[] = { "circle", "rect", "tri" };

struct shape {
    enum kind kind;
    union {
        double r;
        struct { double w, h; } rect;
        struct { double b, h; } tri;
    } u;
};

static double area(const struct shape *s)
{
    switch (s->kind) {
    case CIRCLE: return 3.14159265358979 * s->u.r * s->u.r;
    case RECT:   return s->u.rect.w * s->u.rect.h;
    case TRI:    return s->u.tri.b * s->u.tri.h / 2;
    }
    return 0;
}

int main(void)
{
    struct shape s[10];
    int n = 0, lineno = 0;
    char line[100], word[16], extra;
    double a, b;
    while (n < 10 && fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        int ok = 0;
        if (sscanf(line, "%15s", word) == 1) {
            if (strcmp(word, "circle") == 0 && sscanf(line, "%*s %lf %c", &a, &extra) == 1 && a >= 0) {
                s[n].kind = CIRCLE;
                s[n].u.r = a;
                ok = 1;
            } else if (strcmp(word, "rect") == 0 && sscanf(line, "%*s %lf %lf %c", &a, &b, &extra) == 2 && a >= 0 && b >= 0) {
                s[n].kind = RECT;
                s[n].u.rect.w = a;
                s[n].u.rect.h = b;
                ok = 1;
            } else if (strcmp(word, "tri") == 0 && sscanf(line, "%*s %lf %lf %c", &a, &b, &extra) == 2 && a >= 0 && b >= 0) {
                s[n].kind = TRI;
                s[n].u.tri.b = a;
                s[n].u.tri.h = b;
                ok = 1;
            }
        }
        if (ok)
            n++;
        else
            printf("line %d: invalid\\n", lineno);
    }
    double total = 0;
    for (int i = 0; i < n; i++) {
        double x = area(&s[i]);
        printf("%s %.2f\\n", kind_name[s[i].kind], x);
        total += x;
    }
    printf("total %.2f\\n", total);
    return 0;
}`,
      tests: [{ stdin: 'circle 1\nrect 3 4\ntri 3 4\n', label: 'one of each' }, { stdin: 'square 2\ncircle\nrect 2 -1\ntri 1 2 3\ncircle 2\n', label: 'invalid lines are reported' }, { stdin: '', label: 'no input' }, { stdin: '\ncircle 0.5\n', label: 'blank line' }, { stdin: 'rect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 1 1\nrect 9 9\n', label: 'more than 10 shapes' }],
      hints: ['`sscanf(line, "%*s %lf %c", &a, &extra) == 1` reads the number after the word and fails the test if anything else follows (`%*s` skips the word without storing it).', 'Switch on the tag to know which union member is valid; reading another member is a bug.', 'A table of names indexed by the enum prints the kind.'],
      explain: 'Each `struct shape` stores its kind next to a union, so only the member matching the tag is ever read. Validation happens before a shape is stored, and the loop condition `n < 10` keeps the array in bounds.' },
    { t: 'quiz', id: 'structs-assessment', title: 'Structures: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
struct p { int x, y; };
int main(void)
{
    struct p a = {1, 2};
    struct p b = a;
    b.x = 10;
    printf("%d %d\\n", a.x, b.x);
    return 0;
}`, options: ['1 10', '10 10', '1 1'], answer: 0, why: 'Assignment copies the structure; changing `b` does not affect `a`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
struct p { int x, y; };
void f(struct p *q) { q->y = q->x * 3; }
int main(void)
{
    struct p a = {4, 0};
    f(&a);
    printf("%d\\n", a.y);
    return 0;
}`, options: ['12', '0', '4'], answer: 0, why: '`f` changes the caller\'s structure through the pointer.' },
      { q: 'What does this print on x86-64 Linux?', output: true, code: `#include <stdio.h>
struct s { char c; int i; char d; };
int main(void) { printf("%zu\\n", sizeof(struct s)); return 0; }`, options: ['12', '6', '9', '8'], answer: 0, why: '`c` at 0, 3 bytes padding, `i` at 4, `d` at 8, 3 bytes of tail padding: 12.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
enum level { LOW = 1, MID, HIGH = 10, MAX };
int main(void) { printf("%d %d\\n", MID, MAX); return 0; }`, options: ['2 11', '1 3', '2 4', '1 10'], answer: 0, why: 'Unset values continue from the previous one plus 1.' },
      { q: 'What does this print on x86-64 Linux?', output: true, code: `#include <stdio.h>
union u { char c; int i; double d; };
int main(void) { printf("%zu\\n", sizeof(union u)); return 0; }`, options: ['8', '13', '16', '4'], answer: 0, why: 'A union is as large as its largest member, here a `double`.' },
      { q: 'With `struct node *p`, which expression is the same as `p->next`?', options: ['`(*p).next`', '`*p.next`', '`&p.next`', '`p.next`'], answer: 0, why: '`->` dereferences the pointer and selects the member; `*p.next` parses as `*(p.next)`.' },
      { q: 'Why should two structures not be compared with `memcmp`?', options: ['padding bytes have unspecified contents and may differ', 'memcmp only works on strings', 'structures cannot be passed by address', 'it always returns 0'], answer: 0, why: 'Equal members can still have different padding bytes.' },
      { q: 'Why should a function that only reads a large structure take `const struct big *` rather than `struct big`?', options: ['passing by value copies every member on each call; a const pointer passes one address and the compiler rejects accidental writes', 'structures cannot be passed by value in C', 'a `const` pointer makes the function run in parallel', 'passing by value changes the caller\'s copy'], answer: 0, why: 'A structure argument is copied like any other value. A pointer avoids the copy, and `const` documents and enforces that the function only reads it.', wrong: ['', 'C has always allowed passing and returning structures by value.', '`const` only forbids modification through the pointer.', 'By value, the function works on its own copy; the caller never sees changes.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Network', title: 'Protocol headers', text: 'Network stacks describe headers (Ethernet, IP, TCP) as structures and parse fields by name, converting byte order.' },
      { icon: 'FileText', title: 'Files and records', text: '`FILE`, `struct stat` and `struct tm` are structures returned or filled by the library.' },
      { icon: 'Workflow', title: 'State machines', text: 'An enum names the states; a structure holds the current state and its data.' },
      { icon: 'Cpu', title: 'Device registers', text: 'Drivers describe a block of hardware registers as a structure of `volatile` members at a fixed address.' },
      { icon: 'Database', title: 'Tables in memory', text: 'An array of structures is the simplest in-memory database: one element per row.' },
      { icon: 'Layers', title: 'Variants', text: 'Tagged unions represent values of several kinds: JSON values, interpreter objects, message payloads.' },
    ] },
    { t: 'example', id: 'structs-real-1', title: 'Parsing a log line into a structure', stdin: '2025-03-14 12:00:07 WARN eth1 link flap\n2025-03-14 12:00:09 INFO eth1 link up\n',
      explain: 'Each line is parsed with `sscanf` into a structure with an enum level. The program then works with fields by name instead of re-parsing text.',
      code: `#include <stdio.h>
#include <string.h>

enum level { INFO, WARN, ERROR };

struct log_entry {
    int year, month, day, h, m, s;
    enum level level;
    char iface[8];
    char text[40];
};

int parse(const char *line, struct log_entry *e)
{
    char lvl[8];
    if (sscanf(line, "%d-%d-%d %d:%d:%d %7s %7s %39[^\\n]", &e->year, &e->month, &e->day,
               &e->h, &e->m, &e->s, lvl, e->iface, e->text) != 9)
        return 0;
    e->level = strcmp(lvl, "ERROR") == 0 ? ERROR : strcmp(lvl, "WARN") == 0 ? WARN : INFO;
    return 1;
}

int main(void)
{
    static const char *names[] = { "info", "warning", "error" };
    char line[128];
    struct log_entry e;
    while (fgets(line, sizeof line, stdin))
        if (parse(line, &e))
            printf("[%s] %02d:%02d:%02d %s: %s\\n", names[e.level], e.h, e.m, e.s, e.iface, e.text);
    return 0;
}` },
  ],
};
