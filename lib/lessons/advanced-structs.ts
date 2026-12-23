import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'advanced-structs',
  group: 'C in depth',
  title: 'Advanced structures and flexible arrays',
  icon: 'Package',
  color: '#862e9c',
  tagline: 'Structures that point to themselves, hidden (opaque) types, anonymous members, shallow and deep copies, offsetof, and the flexible array member that puts a header and its data in one allocation.',
  minutes: 75,
  keyPoints: [
    'A structure cannot contain itself, but it can contain a **pointer** to its own type: `struct Node { int value; struct Node *next; };`. That is how linked lists and trees are built.',
    '`struct Name;` declares an **incomplete** type. You can declare pointers to it, but not objects, `sizeof` or member access until the full definition is seen. An **opaque** type keeps the definition inside one `.c` file so users can only go through its functions.',
    'C11 **anonymous** structures and unions let you write `s.x` instead of `s.inner.x`; the members belong to the enclosing structure.',
    'Structure assignment copies every member, arrays included, but a pointer member is copied as an address: a **shallow** copy shares what it points to. A **deep** copy allocates and copies the pointed-to data too.',
    'Structures in a union that start with the same member types share a **common initial sequence**: that common part can be read through any of them.',
    '`offsetof(type, member)` from `<stddef.h>` gives a member\'s byte offset, padding included.',
    'A **flexible array member** `T data[];` is the last member, has no size, adds nothing to `sizeof` except possible padding, and is allocated with the struct: `malloc(sizeof *p + n * sizeof p->data[0])`, released with one `free(p)`.',
  ],
  blocks: [
    { t: 'p', text: 'The [[lesson:structs]] lesson showed how to define a structure, pass it to functions, put it in arrays and see its padding. Real programs need a few more techniques: a record that links to the next record, a type whose inside is hidden from its users, a member that is "just a union" without an extra name, copies that do not share memory by accident, and a record whose last part is as long as the data it carries.' },
    { t: 'p', text: 'Each page answers what the feature is, which problem it solves, how it is laid out in memory and which mistakes it invites. They build on [[struct-basics]], [[arrow-operator]], [[struct-padding]], [[unions]] and [[malloc-free-usage]].' },

    /* ───────────────────────── self-referential ───────────────────────── */
    { t: 'h', slug: 'self-referential-structures', text: 'Self-referential structures', id: 'self-referential-structs' },
    { t: 'p', text: 'A **self-referential structure** has a member that points to another object of the same structure type. It solves a problem arrays cannot: storing a collection whose size changes all the time, where inserting in the middle should not move every other element.' },
    { t: 'code', code: `struct Node {
    int value;
    struct Node *next;     /* a pointer to the next node, or NULL at the end */
};` },
    { t: 'list', items: [
      '**Why a pointer, not a `struct Node`?** A structure that contained itself would be infinitely large: the compiler could never compute its `sizeof`. Inside its own definition `struct Node` is still an **incomplete type** ([[complete-incomplete-types]]); a pointer to it is fine because every such pointer has the same size (8 bytes on x86-64) whatever it points to.',
      '**The tag is required.** `typedef struct { int value; Node *next; } Node;` does not compile: the name `Node` does not exist yet inside the braces. Write the tag: `typedef struct Node { int value; struct Node *next; } Node;`.',
      '**The end is marked with `NULL`.** A loop follows `next` until it finds a null pointer ([[null-pointer]]).',
    ] },
    { t: 'example', id: 'advanced-structs-list-1', title: 'A linked list built from the input', explain: 'Each number becomes a node allocated with `malloc`. Pushing at the front is constant time: the new node points to the old first node and becomes the new `head`, so the list comes out in reverse order: 30, 20, 10. Printing follows `next` until `NULL`. Freeing must save `next` **before** `free(n)`, because after `free` the node may not be read ([[memory-bugs]]).',
      code: `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

/* Puts a new node in front of *head. Returns 0 on success, -1 if out of memory. */
static int push_front(struct Node **head, int value)
{
    struct Node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    n->value = value;
    n->next = *head;          /* the old first node (or NULL) */
    *head = n;                /* the new node is now first     */
    return 0;
}

int main(void)
{
    struct Node *head = NULL;          /* the empty list */
    int x;
    while (scanf("%d", &x) == 1)
        if (push_front(&head, x) != 0)
            return 1;

    for (const struct Node *n = head; n != NULL; n = n->next)
        printf("%d -> ", n->value);
    printf("NULL\\n");

    while (head != NULL) {             /* free every node */
        struct Node *next = head->next;
        free(head);
        head = next;
    }
    return 0;
}
`, stdin: '10 20 30\n', tryThis: ['Add a function `append` that walks to the last node and links the new one there, so the list keeps the input order.', 'Count the nodes in a loop and print the count.'] },
    { t: 'trace', id: 'advanced-structs-trace-list', title: 'Watching three nodes being linked', watch: ['*head', '*head->next'], max: 60,
      explain: 'Step through and watch `head` change after each `push_front`. In `main` the watched `*head` is the first node, and its `next` holds the address of the node created before it; inside `push_front`, `head` is the parameter, so the watch shows the old first node. Heap addresses come from the recorded run.',
      code: `#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

static struct Node *push_front(struct Node *head, int value)
{
    struct Node *n = malloc(sizeof *n);
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = head;
    return n;
}

int main(void)
{
    struct Node *head = NULL;
    head = push_front(head, 10);
    head = push_front(head, 20);
    head = push_front(head, 30);
    while (head != NULL) {
        struct Node *next = head->next;
        free(head);
        head = next;
    }
    return 0;
}
` },
    { t: 'p', text: 'Freeing only `head` releases one node and loses the address of all the others: a leak. AddressSanitizer\'s leak checker reports every node that is still allocated at exit:' },
    { t: 'tool', id: 'advanced-structs-tool-leak', tool: 'asan', title: 'free(head) is not enough',
      explain: 'Three nodes were allocated, one was freed. LeakSanitizer reports the two nodes that are still allocated (16 bytes each: an `int`, 4 bytes of padding and an 8-byte pointer). The node created second is a **direct** leak: once the first node is freed, no pointer leads to it. The oldest node is an **indirect** leak: it is only reachable through that leaked node. Freeing the direct leak properly would have reached it too.',
      code: `#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

int main(void)
{
    struct Node *head = NULL;
    for (int i = 0; i < 3; i++) {
        struct Node *n = malloc(sizeof *n);
        if (n == NULL)
            return 1;
        n->value = i;
        n->next = head;
        head = n;
    }
    free(head);          /* frees the first node only */
    return 0;
}
` },
    { t: 'p', text: 'The same idea gives trees (`struct Tree { int key; struct Tree *left, *right; };`) and doubly linked lists (`prev` and `next`). Two types can also refer to each other; see the next page.' },

    /* ───────────────────────── forward declarations ───────────────────────── */
    { t: 'h', slug: 'forward-declarations-and-incomplete-types', text: 'Forward-declared and incomplete structure types' },
    { t: 'p', text: 'A **forward declaration** names a structure type before its members are known:' },
    { t: 'code', code: 'struct Employee;          /* "struct Employee exists"; members come later */' },
    { t: 'p', text: 'Until the full definition appears, `struct Employee` is an **incomplete type**: the compiler knows the name but not the size or the members ([[complete-incomplete-types]]). What you may and may not do with it:' },
    { t: 'table', head: ['With an incomplete `struct T`', 'Allowed?', 'Why'], rows: [
      ['`struct T *p;`', 'yes', 'every pointer to a structure has the same size and representation'],
      ['`void f(struct T *p);`', 'yes', 'a parameter of pointer type'],
      ['`p = q;`, `p == NULL`, pass `p` around', 'yes', 'only the address is used'],
      ['`struct T x;`', 'no', 'the compiler cannot reserve bytes for an object of unknown size'],
      ['`sizeof(struct T)`, `malloc(sizeof *p)`', 'no', 'the size is unknown'],
      ['`p->member`, `*p`', 'no', 'the members are unknown'],
    ] },
    { t: 'p', text: 'Forward declarations solve two practical problems. **Mutual references**: a department has a manager, and every employee belongs to a department. Whichever structure is defined first needs a pointer to the other, which is not defined yet.' },
    { t: 'example', id: 'advanced-structs-forward-1', title: 'Two structures that point to each other', explain: '`struct Department;` lets `struct Employee` hold a `struct Department *` before the department\'s members are known. Then `struct Department` is defined with a pointer back to its manager. Both are complete by the time `main` creates objects and follows the pointers in both directions.',
      code: `#include <stdio.h>

struct Department;                 /* forward declaration: incomplete for now */

struct Employee {
    const char *name;
    struct Department *dept;       /* OK: only a pointer */
};

struct Department {                /* now complete */
    const char *title;
    struct Employee *manager;
};

int main(void)
{
    struct Department sales = { "Sales", NULL };
    struct Employee ana = { "Ana", &sales };
    struct Employee raj = { "Raj", &sales };
    sales.manager = &ana;

    printf("%s works in %s\\n", raj.name, raj.dept->title);
    printf("%s's manager is %s\\n", raj.name, raj.dept->manager->name);
    return 0;
}
` },
    { t: 'p', text: '**Hiding a definition**: a header can declare `struct Stack;` and functions that take `struct Stack *` without ever showing the members. That is the opaque type of the next page.' },
    { t: 'note', tone: 'warn', title: 'A tag first seen inside a parameter list', text: 'Writing `void f(struct Point *p);` when no `struct Point` was declared before declares a **new** type whose scope is only that prototype. A later `struct Point` at file scope is a different type, and gcc warns "declared inside parameter list will not be visible outside of this definition or declaration". Declare the structure (or forward-declare it) before the prototype.' },

    /* ───────────────────────── opaque ───────────────────────── */
    { t: 'h', slug: 'opaque-structures', text: 'Opaque structures: hiding the members', id: 'opaque-types' },
    { t: 'p', text: 'An **opaque type** is a structure whose definition only one source file sees. Everyone else gets a forward declaration and a set of functions. Users hold a `struct Stack *` but cannot read or change its members, so they cannot break its rules (such as "`count` never exceeds `capacity`"), and the author can change the members later without changing any other file. The standard library\'s `FILE` works the same way: you only ever use a `FILE *` and the [[hdr:stdio-h]] functions.' },
    { t: 'list', items: [
      '**The header** (`stack.h`) declares `struct Stack;` and the functions: create, push, pop, size, destroy.',
      '**The implementation** (`stack.c`) defines `struct Stack` with its members and the functions. It is the only file that knows the size, so it must do the allocation: users cannot write `malloc(sizeof(struct Stack))`.',
      '**The user** (`main.c`) includes the header and only passes pointers around. `s->count` there is a compile error: "invalid use of incomplete type".',
    ] },
    { t: 'files', id: 'advanced-structs-files-opaque', title: 'An opaque stack in three files',
      explain: '`main.c` never sees the members. It creates the stack, pushes three values, reads the size and pops them in reverse order. `stack_create` returns `NULL` if memory runs out, and `stack_destroy` releases both blocks it owns. Try adding `printf("%zu", s->count);` to `main.c`: it does not compile.',
      files: [
        { name: 'main.c', code: `#include <stdio.h>
#include "stack.h"

int main(void)
{
    struct Stack *s = stack_create(2);
    if (s == NULL)
        return 1;
    for (int i = 1; i <= 3; i++)
        if (!stack_push(s, i * 10))
            return 1;
    printf("size %zu\\n", stack_size(s));

    int v;
    while (stack_pop(s, &v))
        printf("popped %d\\n", v);
    stack_destroy(s);
    return 0;
}
` },
        { name: 'stack.h', code: `#ifndef STACK_H
#define STACK_H

#include <stdbool.h>
#include <stddef.h>

struct Stack;                     /* opaque: the members are in stack.c */

struct Stack *stack_create(size_t capacity);
bool stack_push(struct Stack *s, int value);
bool stack_pop(struct Stack *s, int *out);
size_t stack_size(const struct Stack *s);
void stack_destroy(struct Stack *s);

#endif
` },
        { name: 'stack.c', code: `#include <stdlib.h>
#include "stack.h"

struct Stack {                    /* only this file knows the layout */
    int *items;
    size_t count;
    size_t capacity;
};

struct Stack *stack_create(size_t capacity)
{
    struct Stack *s = malloc(sizeof *s);
    if (s == NULL)
        return NULL;
    s->items = malloc(capacity * sizeof *s->items);
    if (s->items == NULL) {
        free(s);
        return NULL;
    }
    s->count = 0;
    s->capacity = capacity;
    return s;
}

bool stack_push(struct Stack *s, int value)
{
    if (s->count == s->capacity) {               /* full: double the array */
        size_t cap = s->capacity * 2;
        int *bigger = realloc(s->items, cap * sizeof *bigger);
        if (bigger == NULL)
            return false;
        s->items = bigger;
        s->capacity = cap;
    }
    s->items[s->count++] = value;
    return true;
}

bool stack_pop(struct Stack *s, int *out)
{
    if (s->count == 0)
        return false;
    *out = s->items[--s->count];
    return true;
}

size_t stack_size(const struct Stack *s) { return s->count; }

void stack_destroy(struct Stack *s)
{
    if (s != NULL) {
        free(s->items);
        free(s);
    }
}
` },
      ] },
    { t: 'p', text: 'The price of opacity: every object lives on the heap (the user cannot declare one), every access is a function call, and the user cannot copy one with `=`. For small value types such as a `struct Point` that is too much; for resources with rules, such as a stack, a file or a connection, it is the usual design. See also [[multiple-files]] and [[ownership]]: the create/destroy pair tells the user exactly who frees what.' },

    /* ───────────────────────── nested & anonymous ───────────────────────── */
    { t: 'h', slug: 'nested-and-anonymous-members', text: 'Nested structures and anonymous members', id: 'anonymous-members' },
    { t: 'p', text: 'A member can itself be a structure ([[struct-arrays]] showed `struct Student` with a `struct Date birthday`). Access then chains the dot: `s.birthday.year`. Sometimes the inner name adds nothing. C11 allows an **anonymous structure** or **anonymous union**: a member with no name whose own members are accessed as if they belonged to the outer structure.' },
    { t: 'code', code: `struct Shape {
    enum { CIRCLE, RECT } kind;
    union {                       /* anonymous union: no member name */
        struct { double r; };              /* anonymous struct: CIRCLE */
        struct { double w, h; };           /* anonymous struct: RECT   */
    };
};

struct Shape s = { .kind = RECT, .w = 3, .h = 2 };
s.w;            /* not s.u.rect.w */` },
    { t: 'list', items: [
      '**What problem it solves.** A "tagged union" (a kind field plus a union of alternatives, [[unions]]) normally forces long names such as `s.u.rect.w`. Anonymous members flatten them to `s.w`.',
      '**The layout does not change.** The union still overlaps `r` with `w`; `h` follows `w`. Only the naming is shorter.',
      '**Rules.** The anonymous member must be a `struct` or `union` with **no tag** and no declarator name. Names inside must not clash with the outer names. It is C11; gcc accepts it with `-std=c17`.',
    ] },
    { t: 'example', id: 'advanced-structs-anon-1', title: 'A tagged shape with anonymous members', explain: 'The anonymous union holds either a radius or a width and height; `kind` says which. `area` uses `s->r` or `s->w * s->h` directly. `sizeof(struct Shape)` is 24: the 4-byte enum, 4 bytes of padding, then the union, which is as big as its larger alternative (two doubles, 16 bytes). Reading `r` of a rectangle would read the bytes of `w`: always check `kind` first.',
      code: `#include <stdio.h>

struct Shape {
    enum { CIRCLE, RECT } kind;
    union {
        struct { double r; };
        struct { double w, h; };
    };
};

static double area(const struct Shape *s)
{
    switch (s->kind) {
    case CIRCLE: return 3.14159265 * s->r * s->r;
    case RECT:   return s->w * s->h;
    }
    return 0.0;
}

int main(void)
{
    struct Shape shapes[] = {
        { .kind = CIRCLE, .r = 1.0 },
        { .kind = RECT, .w = 3.0, .h = 2.0 },
    };
    for (size_t i = 0; i < sizeof shapes / sizeof shapes[0]; i++)
        printf("shape %zu: area %.2f\\n", i, area(&shapes[i]));
    printf("sizeof(struct Shape) = %zu\\n", sizeof(struct Shape));
    return 0;
}
` },

    /* ───────────────────────── function pointers in structs ───────────────────────── */
    { t: 'h', slug: 'structures-containing-function-pointers', text: 'Structures containing function pointers' },
    { t: 'p', text: 'A member can be a pointer to a function ([[function-pointer-basics]]). Data plus the functions that act on it then travel together: each object carries "how to do X for me". This is how C programs write a driver table, a plug-in interface or a set of callbacks. The full treatment, including dispatch tables, is in the [[lesson:function-pointers]] lesson; here is the structural side.' },
    { t: 'example', id: 'advanced-structs-fnptr-1', title: 'Each object knows how to describe itself', explain: '`struct Animal` stores a name and a pointer to a function taking a `const struct Animal *`. The member\'s type is read like any declarator: `speak` is a pointer to a function returning `void`. `a->speak(a)` calls whichever function that object holds. The struct itself is 16 bytes: two 8-byte pointers. The functions are not copied into it, only their addresses.',
      code: `#include <stdio.h>

struct Animal {
    const char *name;
    void (*speak)(const struct Animal *self);   /* a function pointer member */
};

static void bark(const struct Animal *a) { printf("%s says woof\\n", a->name); }
static void meow(const struct Animal *a) { printf("%s says meow\\n", a->name); }

int main(void)
{
    struct Animal pets[] = { { "Rex", bark }, { "Tom", meow }, { "Fido", bark } };
    for (size_t i = 0; i < sizeof pets / sizeof pets[0]; i++)
        pets[i].speak(&pets[i]);
    printf("sizeof(struct Animal) = %zu\\n", sizeof(struct Animal));
    return 0;
}
` },

    /* ───────────────────────── copying ───────────────────────── */
    { t: 'h', slug: 'assignment-shallow-and-deep-copies', text: 'Structure assignment, shallow and deep copies', id: 'deep-copy' },
    { t: 'p', text: '**Structure assignment** `b = a;` copies every member of `a` into `b`, in one statement. Passing a structure to a function and returning one do the same copy ([[structs-functions]]). Unlike a whole array, an array **inside** a structure is copied too. Comparison is different: `a == b` does not compile for structures; compare member by member.' },
    { t: 'p', text: 'The trap is a **pointer** member. Assignment copies the pointer\'s value, the address, not the bytes it points to. Afterwards both structures point to the same text: a **shallow copy**. Changing the text through one changes it for both, and if both are freed the block is freed twice ([[memory-bugs]]).' },
    { t: 'table', head: ['Member kind', 'What `b = a` copies', 'Independent afterwards?'], rows: [
      ['`int`, `double`, an `enum`', 'the value', 'yes'],
      ['`char name[20]` (array inside)', 'all 20 bytes', 'yes'],
      ['nested `struct Date`', 'all its members', 'yes (unless it holds pointers)'],
      ['`char *name` (pointer)', 'the address only', '**no**: both share the pointed-to text'],
    ] },
    { t: 'example', id: 'advanced-structs-copy-1', title: 'A shallow copy shares, a deep copy does not', explain: '`shallow = original` copies `name`\'s address and the `scores` array. Changing `shallow.scores[0]` affects only the copy, because the array is inside the struct. But writing into `shallow.name` changes the one text both point to, so the original\'s name becomes `Bob` too. `deep_copy` allocates new memory for the text and copies the bytes: changing it leaves the original alone. Only the original\'s and the deep copy\'s blocks are freed: freeing `shallow.name` as well would free the original\'s block a second time.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Student {
    char *name;          /* points to a heap block */
    int scores[3];       /* stored inside the struct */
};

/* Returns 0 on success; dst gets its own copy of every byte. */
static int deep_copy(struct Student *dst, const struct Student *src)
{
    *dst = *src;                                  /* copies scores (and the pointer) */
    dst->name = malloc(strlen(src->name) + 1);    /* ... then replace the pointer */
    if (dst->name == NULL)
        return -1;
    strcpy(dst->name, src->name);
    return 0;
}

int main(void)
{
    struct Student original = { malloc(6), { 70, 80, 90 } };
    if (original.name == NULL)
        return 1;
    strcpy(original.name, "Alice");

    struct Student shallow = original;           /* shallow copy */
    shallow.scores[0] = 0;
    strcpy(shallow.name, "Bob");
    printf("after changing the shallow copy: original = %s %d\\n", original.name, original.scores[0]);

    struct Student deep;
    if (deep_copy(&deep, &original) != 0)
        return 1;
    strcpy(deep.name, "Eve");
    printf("after changing the deep copy:    original = %s, copy = %s\\n", original.name, deep.name);

    free(original.name);     /* also the block shallow.name points to */
    free(deep.name);
    return 0;
}
`, tryThis: ['Add `free(shallow.name);` and run under `-fsanitize=address`: it reports a double free.'] },
    { t: 'p', text: 'A deep copy follows the same plan whatever the structure holds: copy the structure, then for every pointer member that **owns** data, allocate a new block of the right size and copy into it; if any allocation fails, free what was already allocated and report failure. A pointer that only **refers** to something shared (a `const char *` to a string literal, a pointer back to a parent) is copied as it is. Deciding which is which is the ownership question from [[ownership]].' },

    /* ───────────────────────── common initial sequence ───────────────────────── */
    { t: 'h', slug: 'common-initial-sequence', text: 'The common initial sequence rule', id: 'common-initial-sequence' },
    { t: 'p', text: 'Normally only the union member that was last stored may be read meaningfully ([[unions]]). C makes one useful exception. If a union contains several structures that **begin with members of compatible types**, in the same order, those leading members form a **common initial sequence**, and that part may be inspected through **any** of the structures, whichever one was stored. This is what lets a message or event type say "read the `type` first, then decide".' },
    { t: 'code', code: `struct KeyEvent   { int type; int key; };
struct MouseEvent { int type; int x, y; };     /* both start with int type */

union Event {
    int type;                  /* also allowed: a member of the common type */
    struct KeyEvent key;
    struct MouseEvent mouse;
};` },
    { t: 'example', id: 'advanced-structs-cis-1', title: 'Reading the type through any member', explain: 'Each event is stored through one member (`key` or `mouse`). `describe` reads `e->key.type` for every event, even mouse events: this is allowed because `type` is in the common initial sequence of both structures, and the union definition is visible here. Only after checking the type does it read members outside the common part (`key` or `x`, `y`).',
      code: `#include <stdio.h>

enum { KEY = 1, MOUSE = 2 };

struct KeyEvent   { int type; int key; };
struct MouseEvent { int type; int x, y; };

union Event {
    struct KeyEvent key;
    struct MouseEvent mouse;
};

static void describe(const union Event *e)
{
    switch (e->key.type) {          /* common part: valid for every event */
    case KEY:   printf("key %d\\n", e->key.key); break;
    case MOUSE: printf("mouse at (%d, %d)\\n", e->mouse.x, e->mouse.y); break;
    default:    printf("unknown event\\n");
    }
}

int main(void)
{
    union Event events[3];
    events[0].key = (struct KeyEvent){ KEY, 'q' };
    events[1].mouse = (struct MouseEvent){ MOUSE, 120, 45 };
    events[2].key = (struct KeyEvent){ KEY, 27 };
    for (int i = 0; i < 3; i++)
        describe(&events[i]);
    return 0;
}
` },
    { t: 'list', items: [
      '**Only the leading members, in the same order, with compatible types** ([[compatible-types]]). `struct A { int t; double d; }` and `struct B { int t; float f; }` share only `t`.',
      '**The union type must be visible** where the common part is read. Two unrelated structures that merely look alike, read through a pointer cast, are not covered by this rule (see [[strict-aliasing]]).',
      '**Bit-fields** in the common part must have the same width.',
    ] },

    /* ───────────────────────── alignment & offsetof ───────────────────────── */
    { t: 'h', slug: 'alignment-padding-and-offsetof', text: 'Alignment, padding and offsetof', id: 'offsetof' },
    { t: 'p', text: '[[struct-padding]] explained why the compiler inserts padding so that each member starts at a multiple of its alignment, and the layout lab there shows every byte. Two standard tools let a program ask instead of guessing:' },
    { t: 'table', head: ['Tool', 'Header', 'Result'], rows: [
      ['`offsetof(type, member)`', '[[hdr:stddef-h]]', 'the byte offset of `member` from the start of the structure, a `size_t` constant'],
      ['`_Alignof(type)` / `alignof`', 'keyword / `<stdalign.h>`', 'the alignment requirement of the type ([[kw:alignof]])'],
      ['`sizeof(type)`', 'keyword', 'the total size, tail padding included'],
    ] },
    { t: 'example', id: 'advanced-structs-offsetof-1', title: 'Asking where every member is', explain: 'On x86-64 gcc: `id` (char) at 0, then 7 bytes of padding so that the `double` starts at 8; `count` (int) at 16; `tag` (char) at 20; the struct\'s alignment is 8 (from the double), so `sizeof` rounds 21 up to 24. The gaps printed are computed from `offsetof` and `sizeof`, never assumed. Reordering the members largest first would give 16 bytes.',
      code: `#include <stdio.h>
#include <stddef.h>

struct Record {
    char id;
    double value;
    int count;
    char tag;
};

#define SHOW(m) printf("%-6s offset %2zu  size %zu\\n", #m, offsetof(struct Record, m), sizeof(((struct Record *)0)->m))

int main(void)
{
    SHOW(id);
    SHOW(value);
    SHOW(count);
    SHOW(tag);
    printf("sizeof %zu, alignment %zu\\n", sizeof(struct Record), _Alignof(struct Record));
    printf("padding after id: %zu bytes\\n", offsetof(struct Record, value) - sizeof(char));
    printf("tail padding:     %zu bytes\\n", sizeof(struct Record) - (offsetof(struct Record, tag) + 1));
    return 0;
}
` },
    { t: 'p', text: 'Uses of `offsetof`: computing the exact size of a structure with a flexible array member (next page), writing a structure field by field into a byte buffer, and checking a layout at compile time: `_Static_assert(offsetof(struct Header, length) == 2, "wire format");` ([[kw:static-assert]]). `sizeof(((struct Record *)0)->m)` in the macro above is fine: `sizeof` does not evaluate its operand, so nothing is dereferenced.' },

    /* ───────────────────────── flexible array members ───────────────────────── */
    { t: 'h', slug: 'flexible-array-members', text: 'Flexible array members', id: 'flexible-array-members' },
    { t: 'p', text: 'Many records are a small fixed header followed by data whose length varies: a network packet (length, then bytes), a string with its length, a student with a varying number of scores. With a pointer member that needs **two** allocations (the struct and the data), two `free` calls, and the data lives somewhere else in memory. C99 added the **flexible array member**: the last member is an array with no size, and the header and the data are allocated as **one** block.' },
    { t: 'code', code: `struct Packet {
    unsigned int length;     /* how many bytes follow */
    unsigned char data[];    /* flexible array member: no size */
};` },
    { t: 'sub', text: 'Why data has no size' },
    { t: 'p', text: 'The number of bytes differs for every packet and is only known at run time. `data[]` says "an array of `unsigned char` starts here; its length is whatever room was allocated after the header". It is an **incomplete array type**. The structure itself is complete, so `sizeof` and `->` work.' },
    { t: 'sub', text: 'Why it must be the last member' },
    { t: 'p', text: 'Every member\'s offset is fixed at compile time. A member after an array of unknown length could not have a fixed offset. So the standard requires the flexible member to be the **last** member, and the structure must have **at least one other named member**. Such a structure also may not be a member of another structure or an element of an array: the elements would overlap each other\'s payload.' },
    { t: 'sub', text: 'How sizeof behaves' },
    { t: 'p', text: '`sizeof(struct Packet)` counts the fixed part only, as if `data` were not there, except that the structure may get **extra tail padding** because of the flexible member\'s alignment. For `struct Packet` it is 4: just `length`. `data` starts at offset 4 (`offsetof(struct Packet, data)`). `sizeof p->data` is an error: the array has no size.' },
    { t: 'sub', text: 'How much memory to allocate' },
    { t: 'table', head: ['Formula', 'Bytes for n = 5', 'Notes'], rows: [
      ['`sizeof(struct Packet) + n * sizeof p->data[0]`', '4 + 5 = 9', 'the usual form; always enough; may be a few bytes more than needed when there is tail padding'],
      ['`offsetof(struct Packet, data) + n * sizeof p->data[0]`', '4 + 5 = 9', 'the exact minimum; equal here, smaller when `sizeof` includes tail padding'],
    ] },
    { t: 'p', text: 'Both are correct. Use the `sizeof` form unless every byte counts. Before adding, check that `n` is not so large that the sum wraps around: `if (n > (SIZE_MAX - sizeof *p) / sizeof p->data[0]) fail;` ([[allocation-overflow]]).' },
    { t: 'sub', text: 'How the payload is stored and released' },
    { t: 'p', text: 'The payload bytes come straight after the header in the same block: `p->data[0]` is at byte 4 of the block, `p->data[i]` at byte 4 + i. They are indeterminate until written ([[indeterminate-values]]). Since header and payload are one allocation, one `free(p)` releases both. Never `free(p->data)`: it is not the start of a block.' },
    { t: 'p', text: 'Try it: change the fixed members, the element type and n, and compare the two formulas. With `size_t len; char tag;` and `char` data, `sizeof` is 16 but `data` starts at 9: the usual formula then asks for 7 bytes that are never used.' },
    { t: 'visual', name: 'famLab' },
    { t: 'example', id: 'advanced-structs-fam-1', title: 'A packet with its bytes in one allocation', explain: 'For the line `hello`, n = 5: `malloc(4 + 5)` returns one 9-byte block. `length` is set, the 5 bytes are copied into `data`, and the program prints the header, the payload in hex and the sizes. `sizeof(struct Packet)` is 4 because `data` adds nothing; `offsetof` gives the same 4 here. One `free(p)` releases it all.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stddef.h>
#include <stdint.h>

struct Packet {
    unsigned int length;
    unsigned char data[];
};

static struct Packet *packet_new(const void *bytes, size_t n)
{
    struct Packet *p;
    if (n > UINT32_MAX || n > (SIZE_MAX - sizeof *p) / sizeof p->data[0])
        return NULL;                                   /* too big */
    p = malloc(sizeof *p + n * sizeof p->data[0]);
    if (p == NULL)
        return NULL;
    p->length = (unsigned int)n;
    memcpy(p->data, bytes, n);
    return p;
}

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';

    struct Packet *p = packet_new(line, strlen(line));
    if (p == NULL)
        return 1;
    printf("sizeof(struct Packet) = %zu, offsetof(data) = %zu\\n", sizeof(struct Packet), offsetof(struct Packet, data));
    printf("allocated %zu bytes, length = %u\\n", sizeof *p + p->length, p->length);
    printf("payload:");
    for (unsigned int i = 0; i < p->length; i++)
        printf(" %02x", p->data[i]);
    printf("\\n");
    free(p);                   /* header and payload together */
    return 0;
}
`, stdin: 'hello\n', tryThis: ['Type a longer line and check the allocation size.', 'Change `unsigned int length` to `size_t length` and predict `sizeof` and `offsetof`.'] },
    { t: 'example', id: 'advanced-structs-fam-2', edge: true, title: 'Assignment copies only the header', explain: 'Structure assignment copies `sizeof(struct Packet)` bytes, which does not include the payload. `copy = *p` gets `length` (3) but its `data` would be whatever follows `copy` in memory, so the program does not read it. To copy a packet, allocate a new block of the full size and `memcpy` header and payload together, as `packet_dup` does.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Packet {
    unsigned int length;
    unsigned char data[];
};

static struct Packet *packet_dup(const struct Packet *p)
{
    size_t bytes = sizeof *p + p->length;
    struct Packet *q = malloc(bytes);
    if (q != NULL)
        memcpy(q, p, bytes);            /* header and payload */
    return q;
}

int main(void)
{
    struct Packet *p = malloc(sizeof *p + 3);
    if (p == NULL)
        return 1;
    p->length = 3;
    memcpy(p->data, "abc", 3);

    struct Packet copy = *p;            /* copies 4 bytes: only length */
    printf("copy.length = %u, sizeof copy = %zu (no payload)\\n", copy.length, sizeof copy);

    struct Packet *q = packet_dup(p);
    if (q == NULL)
        return 1;
    printf("packet_dup: length %u, data %.3s\\n", q->length, (const char *)q->data);
    free(p);
    free(q);
    return 0;
}
` },
    { t: 'note', tone: 'info', title: 'Before C99: the "struct hack"', text: 'Older code writes `unsigned char data[1];` (or `data[0]`, a GCC extension) and allocates extra bytes after it. Indexing past the declared size is undefined behaviour in standard C, and sanitizers and optimizers may treat it as such. Use `data[]` in new code.' },

    /* ───────────────────────── practice programs ───────────────────────── */
    { t: 'h', slug: 'flexible-arrays-in-practice', text: 'Flexible arrays in practice' },
    { t: 'p', text: 'Three programs that use the same pattern for different data: a student record with a varying number of scores, a string that knows its own length, and a byte buffer with a checksum. In each, the creating function computes the size, checks it, allocates once and fills the header; the caller frees once.' },
    { t: 'sub', text: 'Variable-length student records' },
    { t: 'example', id: 'advanced-structs-student-1', title: 'Each student has as many scores as the input gives', explain: 'Each input line is a name, a count and that many scores. `student_new` allocates `sizeof(struct Student) + count * sizeof(int)`; the scores live right after the header. Records are kept in an array of pointers (each record has a different size, so they cannot be elements of one array). The average uses the record\'s own `count`. Each record is freed once.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

struct Student {
    char name[16];
    size_t count;
    int scores[];          /* count ints */
};

static struct Student *student_new(size_t count)
{
    struct Student *s;
    if (count > (SIZE_MAX - sizeof *s) / sizeof s->scores[0])
        return NULL;
    s = malloc(sizeof *s + count * sizeof s->scores[0]);
    if (s != NULL)
        s->count = count;
    return s;
}

int main(void)
{
    struct Student *all[10];
    size_t n = 0, count;
    char name[16];

    while (n < 10 && scanf("%15s %zu", name, &count) == 2 && count <= 100) {
        struct Student *s = student_new(count);
        if (s == NULL)
            break;
        snprintf(s->name, sizeof s->name, "%s", name);
        for (size_t i = 0; i < count; i++)
            if (scanf("%d", &s->scores[i]) != 1)
                s->scores[i] = 0;
        all[n++] = s;
    }

    for (size_t k = 0; k < n; k++) {
        long sum = 0;
        for (size_t i = 0; i < all[k]->count; i++)
            sum += all[k]->scores[i];
        printf("%-6s %zu score(s), average %.1f\\n", all[k]->name, all[k]->count,
               all[k]->count ? (double)sum / all[k]->count : 0.0);
        free(all[k]);
    }
    return 0;
}
`, stdin: 'Ana 3 90 85 77\nRaj 1 60\nMei 4 70 80 90 100\n' },
    { t: 'sub', text: 'A dynamic string that stores its length' },
    { t: 'example', id: 'advanced-structs-string-1', title: 'struct String: length, capacity and the characters together', explain: '`str_new` allocates room for `cap` characters plus the `\\0`. `str_append` grows the whole block with `realloc` when the text no longer fits (doubling the capacity), and returns the possibly moved pointer, which the caller must store: the old one may be invalid ([[calloc-realloc]]). Because the length is stored, appending never rescans the text the way `strcat` does.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct String {
    size_t len, cap;       /* cap: characters that fit, not counting the \\0 */
    char data[];
};

static struct String *str_new(size_t cap)
{
    struct String *s = malloc(sizeof *s + cap + 1);
    if (s != NULL) {
        s->len = 0;
        s->cap = cap;
        s->data[0] = '\\0';
    }
    return s;
}

/* Returns the (possibly moved) string, or NULL with s unchanged if out of memory. */
static struct String *str_append(struct String *s, const char *text)
{
    size_t add = strlen(text);
    if (s->len + add > s->cap) {
        size_t cap = s->cap * 2 > s->len + add ? s->cap * 2 : s->len + add;
        struct String *bigger = realloc(s, sizeof *s + cap + 1);
        if (bigger == NULL)
            return NULL;
        s = bigger;
        s->cap = cap;
        printf("  (grew to capacity %zu)\\n", cap);
    }
    memcpy(s->data + s->len, text, add + 1);
    s->len += add;
    return s;
}

int main(void)
{
    struct String *s = str_new(4);
    if (s == NULL)
        return 1;
    char word[32], piece[34];
    while (scanf("%31s", word) == 1) {
        snprintf(piece, sizeof piece, "%s%s", s->len ? " " : "", word);   /* a space between words */
        struct String *t = str_append(s, piece);
        if (t == NULL) { free(s); return 1; }
        s = t;
        printf("\\"%s\\" len %zu cap %zu\\n", s->data, s->len, s->cap);
    }
    free(s);
    return 0;
}
`, stdin: 'C is a small language\n' },
    { t: 'sub', text: 'Packet-like byte buffers' },
    { t: 'example', id: 'advanced-structs-buffer-1', title: 'Building and checking a framed message', explain: 'A frame is a 2-byte type, a 2-byte payload length, a 1-byte checksum and the payload. The header members are ordered so that no padding is needed (`offsetof(struct Frame, payload)` is 5). The checksum is the sum of the payload bytes modulo 256. `frame_ok` recomputes it, so flipping a single byte (the corrupted copy) is detected.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <stddef.h>

struct Frame {
    uint16_t type;
    uint16_t length;
    uint8_t checksum;
    uint8_t payload[];
};

static uint8_t sum8(const uint8_t *b, size_t n)
{
    unsigned s = 0;
    for (size_t i = 0; i < n; i++)
        s += b[i];
    return (uint8_t)s;
}

static struct Frame *frame_new(uint16_t type, const char *text)
{
    size_t n = strlen(text);
    if (n > UINT16_MAX)
        return NULL;
    struct Frame *f = malloc(offsetof(struct Frame, payload) + n);   /* exact size */
    if (f == NULL)
        return NULL;
    f->type = type;
    f->length = (uint16_t)n;
    memcpy(f->payload, text, n);
    f->checksum = sum8(f->payload, n);
    return f;
}

static int frame_ok(const struct Frame *f) { return sum8(f->payload, f->length) == f->checksum; }

int main(void)
{
    char text[100];
    if (scanf("%99s", text) != 1)
        return 1;
    struct Frame *f = frame_new(7, text);
    if (f == NULL)
        return 1;
    printf("type %u, length %u, checksum %u, header %zu bytes\\n",
           (unsigned)f->type, (unsigned)f->length, (unsigned)f->checksum, offsetof(struct Frame, payload));
    printf("valid: %s\\n", frame_ok(f) ? "yes" : "no");
    f->payload[0] ^= 0x01;                 /* corrupt one bit */
    printf("after corrupting one bit, valid: %s\\n", frame_ok(f) ? "yes" : "no");
    free(f);
    return 0;
}
`, stdin: 'STATUS\n' },
    { t: 'p', text: 'Note: real protocols also fix the **byte order** of multi-byte fields and never send a structure\'s raw bytes, because padding and endianness differ between machines ([[network-byte-order]]). The structure here is the in-memory form; a separate function would serialise it byte by byte.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'advanced-structs-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with the reference solution.' },
    { t: 'exercise', id: 'advanced-structs-ex-append', kind: 'complete', level: 'easy', title: 'Keep the input order in a linked list',
      task: 'The program reads integers until the input ends and stores them in a linked list. Complete `append` so that each new node is linked at the **end** (keep a `tail` pointer so appending does not walk the list). The program then prints the list and the number of nodes. For `4 8 15` it prints:\n\n```\n4 -> 8 -> 15 -> NULL\nnodes: 3\n```',
      starter: `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

/* Links a new node after *tail (or makes it the head). Returns 0, or -1 if out of memory. */
static int append(struct Node **head, struct Node **tail, int value)
{
    /* TODO: allocate a node, fill it, link it at the end, update *head and/or *tail */
    (void)head; (void)tail; (void)value;
    return 0;
}

int main(void)
{
    struct Node *head = NULL, *tail = NULL;
    int x, count = 0;
    while (scanf("%d", &x) == 1)
        if (append(&head, &tail, x) != 0)
            return 1;
    for (struct Node *n = head; n != NULL; n = n->next, count++)
        printf("%d -> ", n->value);
    printf("NULL\\nnodes: %d\\n", count);
    while (head != NULL) {
        struct Node *next = head->next;
        free(head);
        head = next;
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

/* Links a new node after *tail (or makes it the head). Returns 0, or -1 if out of memory. */
static int append(struct Node **head, struct Node **tail, int value)
{
    struct Node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    n->value = value;
    n->next = NULL;
    if (*tail == NULL)
        *head = n;            /* first node */
    else
        (*tail)->next = n;
    *tail = n;
    return 0;
}

int main(void)
{
    struct Node *head = NULL, *tail = NULL;
    int x, count = 0;
    while (scanf("%d", &x) == 1)
        if (append(&head, &tail, x) != 0)
            return 1;
    for (struct Node *n = head; n != NULL; n = n->next, count++)
        printf("%d -> ", n->value);
    printf("NULL\\nnodes: %d\\n", count);
    while (head != NULL) {
        struct Node *next = head->next;
        free(head);
        head = next;
    }
    return 0;
}
`,
      tests: [{ stdin: '4 8 15\n', label: 'three numbers' }, { stdin: '42\n', label: 'one node' }, { stdin: '', label: 'empty input' }, { stdin: '-1 0 1 2 3 5 8\n', label: 'seven nodes' }],
      hints: ['A new node always has `next = NULL`: it is the last one.', 'If `*tail` is `NULL` the list is empty, so the node is also the head.'],
      explain: 'Keeping a tail pointer makes appending constant time. The first node is a special case: it becomes both `head` and `tail`. For later nodes the old tail\'s `next` is set to the new node.' },
    { t: 'exercise', id: 'advanced-structs-ex-deep', kind: 'fix', level: 'medium', title: 'The copy changes the original',
      task: 'The program reads a name and a nickname, makes a copy of a `struct Person`, and replaces the copy\'s name with the nickname. The original must keep its name. For `Alexander Alex` it should print:\n\n```\noriginal: Alexander\ncopy:     Alex\n```\n\nbut the original changes too (and the program may write past the end of the block). Fix `person_copy` so that it makes a **deep** copy, and make sure each block is freed exactly once.',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Person {
    char *name;
    int age;
};

static int person_copy(struct Person *dst, const struct Person *src)
{
    *dst = *src;
    return 0;
}

static int set_name(struct Person *p, const char *name)
{
    char *s = realloc(p->name, strlen(name) + 1);
    if (s == NULL)
        return -1;
    strcpy(s, name);
    p->name = s;
    return 0;
}

int main(void)
{
    char name[50], nick[50];
    if (scanf("%49s %49s", name, nick) != 2)
        return 1;
    struct Person a = { NULL, 30 }, b;
    if (set_name(&a, name) != 0 || person_copy(&b, &a) != 0 || set_name(&b, nick) != 0)
        return 1;
    printf("original: %s\\ncopy:     %s\\n", a.name, b.name);
    free(a.name);
    if (b.name != a.name)
        free(b.name);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Person {
    char *name;
    int age;
};

static int person_copy(struct Person *dst, const struct Person *src)
{
    *dst = *src;
    dst->name = malloc(strlen(src->name) + 1);
    if (dst->name == NULL)
        return -1;
    strcpy(dst->name, src->name);
    return 0;
}

static int set_name(struct Person *p, const char *name)
{
    char *s = realloc(p->name, strlen(name) + 1);
    if (s == NULL)
        return -1;
    strcpy(s, name);
    p->name = s;
    return 0;
}

int main(void)
{
    char name[50], nick[50];
    if (scanf("%49s %49s", name, nick) != 2)
        return 1;
    struct Person a = { NULL, 30 }, b;
    if (set_name(&a, name) != 0 || person_copy(&b, &a) != 0 || set_name(&b, nick) != 0)
        return 1;
    printf("original: %s\\ncopy:     %s\\n", a.name, b.name);
    free(a.name);
    free(b.name);
    return 0;
}
`,
      tests: [{ stdin: 'Alexander Alex\n', label: 'shorter nickname' }, { stdin: 'Bo Bobby\n', label: 'longer nickname' }, { stdin: 'Ann Ann\n', label: 'same text' }, { stdin: 'Christopher Chris\n' }],
      hints: ['`*dst = *src` copies the pointer: both structs then share one block.', 'Give `dst->name` its own block of `strlen(src->name) + 1` bytes and copy the text into it.'],
      explain: 'After the shallow copy `a.name` and `b.name` held the same address, so `set_name(&b, ...)` reallocated the original\'s block: `a.name` could even be left dangling if `realloc` moved it. With a deep copy each struct owns its own block, so both are freed.' },
    { t: 'exercise', id: 'advanced-structs-ex-checksum', kind: 'modify', level: 'medium', title: 'Add a checksum to the packet',
      task: 'The program reads one word, stores it in a `struct Packet` with a flexible array member and prints the length and the bytes in hex. Change it so that it also prints a line `checksum: N`, where N is the sum of all payload bytes modulo 256 (as a decimal number), after the hex line. For `AB` (bytes 65 and 66) the output is:\n\n```\nlength: 2\nbytes: 41 42\nchecksum: 131\n```',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Packet {
    size_t length;
    unsigned char data[];
};

int main(void)
{
    char word[100];
    if (scanf("%99s", word) != 1)
        return 1;
    size_t n = strlen(word);
    struct Packet *p = malloc(sizeof *p + n);
    if (p == NULL)
        return 1;
    p->length = n;
    memcpy(p->data, word, n);

    printf("length: %zu\\nbytes:", p->length);
    for (size_t i = 0; i < p->length; i++)
        printf(" %02x", p->data[i]);
    printf("\\n");
    free(p);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Packet {
    size_t length;
    unsigned char data[];
};

int main(void)
{
    char word[100];
    if (scanf("%99s", word) != 1)
        return 1;
    size_t n = strlen(word);
    struct Packet *p = malloc(sizeof *p + n);
    if (p == NULL)
        return 1;
    p->length = n;
    memcpy(p->data, word, n);

    unsigned sum = 0;
    printf("length: %zu\\nbytes:", p->length);
    for (size_t i = 0; i < p->length; i++) {
        printf(" %02x", p->data[i]);
        sum += p->data[i];
    }
    printf("\\nchecksum: %u\\n", sum % 256);
    free(p);
    return 0;
}
`,
      tests: [{ stdin: 'AB\n', label: 'two bytes' }, { stdin: 'hello\n' }, { stdin: 'zzzz\n', label: 'sum wraps past 255' }, { stdin: 'x\n', label: 'one byte' }],
      hints: ['Add the bytes in the same loop that prints them, into an `unsigned` variable.', 'Print `sum % 256` after the loop.'],
      explain: '`data[i]` is an `unsigned char`, so each byte is 0 to 255. The sum of 4 `z` bytes (122 each) is 488, and 488 % 256 = 232.' },
    { t: 'exercise', id: 'advanced-structs-ex-lines', kind: 'write', level: 'hard', title: 'Lines stored as length-prefixed records',
      task: 'Read up to 50 lines (each at most 199 characters). Store each line in its own `struct Line { size_t len; char text[]; }` allocated with exactly enough room for the characters and a `\\0` (do not store the newline). Then print the lines in **reverse** order, each as `[len] text`, and finally `longest: N` with the greatest length (0 if there were no lines). Free every record. For the input\n\n```\nfirst\nsecond line\nx\n```\n\nthe output is\n\n```\n[1] x\n[11] second line\n[5] first\nlongest: 11\n```',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Line {
    size_t len;
    char text[];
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

struct Line {
    size_t len;
    char text[];
};

int main(void)
{
    struct Line *lines[50];
    size_t n = 0, longest = 0;
    char buf[201];

    while (n < 50 && fgets(buf, sizeof buf, stdin) != NULL) {
        size_t len = strcspn(buf, "\\n");
        struct Line *l = malloc(sizeof *l + len + 1);
        if (l == NULL)
            break;
        l->len = len;
        memcpy(l->text, buf, len);
        l->text[len] = '\\0';
        lines[n++] = l;
        if (len > longest)
            longest = len;
    }
    for (size_t i = n; i-- > 0; ) {
        printf("[%zu] %s\\n", lines[i]->len, lines[i]->text);
        free(lines[i]);
    }
    printf("longest: %zu\\n", longest);
    return 0;
}
`,
      tests: [{ stdin: 'first\nsecond line\nx\n', label: 'three lines' }, { stdin: '', label: 'no lines' }, { stdin: 'only\n', label: 'one line' }, { stdin: 'a\n\nabc\n', label: 'an empty line' }, { stdin: 'no newline at end', label: 'last line without newline' }],
      hints: ['`strcspn(buf, "\\n")` is the length without the newline.', 'Allocate `sizeof *l + len + 1` bytes; copy `len` characters and add the `\\0` yourself.', 'Loop `for (size_t i = n; i-- > 0; )` visits n-1 down to 0 without an unsigned wrap problem.'],
      explain: 'Each record is one allocation: the length and the text together, so each is freed with one `free`. Records of different sizes cannot be stored in one array of `struct Line`, so the program keeps an array of pointers.' },
    { t: 'quiz', id: 'advanced-structs-assessment', title: 'Advanced structures: assessment', questions: [
      { q: 'Why can `struct Node` contain `struct Node *next` but not `struct Node next`?', options: ['A pointer has a known size; a struct containing itself would be infinitely large', 'Pointers are allowed to be incomplete, structs must be typedef\'d first', 'It can contain both; gcc only warns', 'Because `next` must be on the heap'], answer: 0, why: 'Inside its own definition `struct Node` is incomplete, and its size would have to include itself. A pointer is 8 bytes whatever it points to.' },
      { q: 'What does this print on x86-64 gcc?', code: `#include <stdio.h>

struct P { int n; char d[]; };

int main(void)
{
    printf("%zu\\n", sizeof(struct P));
    return 0;
}
`, output: true, options: ['4', '5', '8', '0'], answer: 0, why: 'The flexible member adds nothing to `sizeof`; `char` needs no alignment beyond 1, so there is no tail padding. Only `n` counts.' },
      { q: 'What does this print on x86-64 gcc?', code: `#include <stdio.h>
#include <stddef.h>

struct S { double x; char c; char d[]; };

int main(void)
{
    printf("%zu %zu\\n", sizeof(struct S), offsetof(struct S, d));
    return 0;
}
`, output: true, options: ['16 9', '9 9', '16 16', '17 9'], answer: 0, why: '`d` starts right after `c`, at 9. The struct is aligned to 8 (the double), so `sizeof` rounds 9 up to 16; the 7 tail bytes overlap the start of the payload.' },
      { q: 'What does this print?', code: `#include <stdio.h>
#include <string.h>

struct T { char name[8]; int n; };

int main(void)
{
    struct T a = { "cat", 1 };
    struct T b = a;
    strcpy(b.name, "dog");
    b.n = 2;
    printf("%s %d\\n", a.name, a.n);
    return 0;
}
`, output: true, options: ['cat 1', 'dog 2', 'dog 1', 'cat 2'], answer: 0, why: 'The array is inside the struct, so `b = a` copied all 8 bytes. `b` is independent: changing it leaves `a` alone.' },
      { q: 'What does this print?', code: `#include <stdio.h>

struct T { char *name; };

int main(void)
{
    char text[] = "cat";
    struct T a = { text };
    struct T b = a;
    b.name[0] = 'b';
    printf("%s\\n", a.name);
    return 0;
}
`, output: true, options: ['bat', 'cat', 'b', 'it does not compile'], answer: 0, why: 'A shallow copy: `b.name` holds the same address as `a.name`, so changing the text through `b` changes what `a` sees.' },
      { q: 'With `struct Stack;` declared in a header and defined only in `stack.c`, which line in `main.c` compiles?', options: ['`struct Stack *s = stack_create(4);`', '`struct Stack s;`', '`s->count = 0;`', '`malloc(sizeof(struct Stack));`'], answer: 0, why: 'Outside `stack.c` the type is incomplete: only pointers to it can be declared and passed. Objects, `sizeof` and member access need the definition.' },
      { q: 'How should a `struct Packet *p` with a flexible array member be released?', options: ['`free(p);` once', '`free(p->data); free(p);`', '`free(p->data);` only', 'It is freed automatically when `length` is 0'], answer: 0, why: 'Header and payload are one allocation. `p->data` is not the start of a block, so passing it to `free` is undefined behaviour.' },
      { q: 'Which statement about the common initial sequence is true?', options: ['Leading members of compatible types, in the same order, may be read through any structure in the union', 'Any member of any structure in a union may always be read', 'It only applies when the structures have the same tag', 'It allows reading a `float` through an `int` member'], answer: 0, why: 'The guarantee covers only the shared leading members (such as `int type`), and the union type must be visible where they are read.' },
      { q: 'What does this print?', code: `#include <stdio.h>

struct V {
    int kind;
    union { int i; double d; };
};

int main(void)
{
    struct V v = { .kind = 1, .i = 7 };
    printf("%d %d\\n", v.kind, v.i);
    return 0;
}
`, output: true, options: ['1 7', '7 1', '1 0', 'it does not compile'], answer: 0, why: 'The anonymous union\'s members belong to `struct V`: `v.i` and the designator `.i` reach them directly.' },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Network', title: 'Network and file formats', text: 'A message header followed by a variable payload is the natural shape of packets, records in binary files and IPC messages; a flexible array member keeps them in one block.' },
      { icon: 'Boxes', title: 'Library interfaces', text: '`FILE`, database handles, image decoders and compression streams are opaque types: users get a pointer and functions, the library keeps the freedom to change the inside.' },
      { icon: 'GitBranch', title: 'Linked data structures', text: 'Lists, queues, trees, hash-table chains and graphs are all built from self-referential structures.' },
      { icon: 'Layers', title: 'Tagged unions', text: 'Interpreters, JSON values and event systems store "one of several kinds" as a kind field plus an (often anonymous) union, read through the common initial sequence.' },
      { icon: 'SquareFunction', title: 'Operation tables', text: 'Structures of function pointers describe what a device, a file system or a plug-in can do, one table per implementation.' },
    ] },
  ],
};
