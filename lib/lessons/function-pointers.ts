import type { Lesson } from '../lessons';

const FOUR_OPS = `int add(int a, int b)      { return a + b; }
int subtract(int a, int b) { return a - b; }
int multiply(int a, int b) { return a * b; }
int divide(int a, int b)   { return a / b; }`;

export const lesson: Lesson = {
  id: 'function-pointers',
  group: 'C in depth',
  title: 'Function pointers and callbacks',
  icon: 'Workflow',
  color: '#2b8a3e',
  tagline: 'Store a function in a variable, pass it to another function and pick it at run time: calculators, menus, qsort and bsearch comparators, structures with behaviour and command dispatchers.',
  minutes: 75,
  keyPoints: [
    'A function has an address. A **function pointer** stores that address, and calling through it runs the function: `int (*operation)(int, int) = add; operation(10, 20)` calls `add(10, 20)`.',
    'Read the declaration from the name outwards: `(*operation)` is a pointer, `(int, int)` to a function taking two ints, `int` returning int. Without the parentheses, `int *operation(int, int)` declares a function returning `int *`.',
    'A function name used as a value converts to a pointer to the function, so `add` and `&add` mean the same pointer, and `operation(a, b)` and `(*operation)(a, b)` are the same call.',
    'The pointer type must match the function exactly (return type and parameter types). Calling a function through a pointer of a different type is undefined behaviour; never silence the warning with a cast.',
    'A **callback** is a function passed as an argument so that general code (sorting, searching, walking an array, handling an event) can call your specific code. `qsort` and `bsearch` are the standard examples.',
    'Comparators receive `const void *` to the elements, return negative, zero or positive, and must describe one consistent order. Use `(a > b) - (a < b)`, not `a - b`, which can overflow.',
    '`typedef int (*binary_op)(int, int);` names the pointer type and makes arrays of pointers, structure members and functions that return function pointers readable.',
    'A table of `{ name, function }` entries (a **dispatch table**) replaces a long `if`/`switch`: adding a command means adding one function and one row.',
  ],
  blocks: [
    { t: 'p', text: 'So far every call in your programs named its function directly: `add(10, 20)`. The function to run was fixed when the program was written. Many programs need to decide **at run time** which function to call: a calculator applies the operation the user typed, a sort routine compares elements in whatever way the caller wants, a command interpreter runs the handler for the command it just read.' },
    { t: 'p', text: 'C solves this with **function pointers**. A function\'s machine code lives somewhere in memory, so it has an address, just as a variable does ([[memory-addresses]]). A function pointer is a variable that holds such an address. You can assign it, pass it to another function, store it in an array or a structure, and call the function it points to. This lesson builds that up from one pointer to complete programs.' },
    { t: 'p', text: 'You should be comfortable with ordinary pointers ([[pointer-basics]]), reading declarations ([[pointer-declarations]]) and structures ([[struct-basics]]). The rules that turn a function name into a pointer are explained in [[function-to-pointer]].' },

    /* ───────────────────────── basics ───────────────────────── */
    { t: 'h', slug: 'function-addresses-and-pointer-declarations', text: 'Function addresses and function pointer declarations', id: 'function-pointer-basics' },
    { t: 'p', text: 'Start with an ordinary function and one pointer to it:' },
    { t: 'code', code: `int add(int a, int b)
{
    return a + b;
}

int (*operation)(int, int) = add;

int result = operation(10, 20);     /* result is 30 */` },
    { t: 'sub', text: 'The declaration, symbol by symbol' },
    { t: 'p', text: 'Read `int (*operation)(int, int)` from the name outwards, inside the parentheses first ([[declarator-reading]]):' },
    { t: 'table', head: ['Part', 'Meaning'], rows: [
      ['`operation`', 'The name being declared: a variable.'],
      ['`*` inside `( )`', '`operation` is a **pointer**. The parentheses are essential: they bind `*` to the name before the parameter list is applied.'],
      ['`(int, int)`', '...to a **function** that takes two `int` parameters. Parameter names are optional here; `(int a, int b)` would mean the same.'],
      ['`int` at the front', '...and **returns** an `int`.'],
      ['`= add`', 'Initialise it with `add`. A function name used as a value is converted to a pointer to that function, so this stores the address of `add`.'],
      ['`operation(10, 20)`', 'Call the function the pointer points to, with 10 and 20 copied into its parameters `a` and `b`. The value of the call is what `add` returns: 30.'],
    ] },
    { t: 'p', text: 'Together: **"operation is a pointer to a function taking (int, int) and returning int, and it points to add"**. The type of `operation` is written `int (*)(int, int)`; the type of `add` itself is `int (int, int)`, a function type.' },
    { t: 'note', tone: 'warn', title: 'Without the parentheses it is a different declaration', text: '`int *operation(int, int);` declares a **function** named `operation` that returns `int *`. Because `( )` binds more tightly than `*`, the parentheses around `*operation` are what make it a pointer. See the table in [[pointer-declarations]].' },
    { t: 'example', id: 'function-pointers-first', title: 'One pointer, two functions',
      explain: '`operation` first holds the address of `add`, so `operation(10, 20)` runs `add` and gives 30. After `operation = subtract;` the **same call expression** runs `subtract` and gives -10. Function pointers can be compared with `==`: after the second assignment `operation` equals `subtract` and not `add`. The program never prints the addresses themselves; they differ between builds and runs and mean nothing on their own.',
      code: `#include <stdio.h>

int add(int a, int b)
{
    return a + b;
}

int subtract(int a, int b)
{
    return a - b;
}

int main(void)
{
    int (*operation)(int, int) = add;     /* operation points to add */
    int result = operation(10, 20);       /* calls add(10, 20) */
    printf("operation(10, 20) = %d\\n", result);

    operation = subtract;                 /* the same pointer, another function */
    printf("operation(10, 20) = %d\\n", operation(10, 20));

    printf("points to add?      %s\\n", operation == add ? "yes" : "no");
    printf("points to subtract? %s\\n", operation == subtract ? "yes" : "no");
    return 0;
}
`, tryThis: ['Add a `multiply` function and point `operation` at it.', 'Write `int *operation(int, int) = add;` and read the compiler error.'] },
    { t: 'sub', text: 'add, &add and *add: three spellings of one pointer' },
    { t: 'p', text: 'In almost every expression a function designator such as `add` is converted to a pointer to the function ([[function-to-pointer]]). So `add` and `&add` give the same pointer; `&add` just skips the conversion. Calling works the same way: the call operator `( )` really takes a **pointer** to a function, so `operation(10, 20)` and `(*operation)(10, 20)` are the same call. `*operation` is the function again, which immediately converts back to a pointer.' },
    { t: 'example', id: 'function-pointers-spellings', edge: true, title: 'Every spelling gives the same pointer',
      explain: '`p1 == p2` and `p2 == p3` are both 1: `add`, `&add` and `*add` all produce the same pointer value. The three calls `p1(2, 3)`, `(*p2)(2, 3)` and `(**p3)(2, 3)` each call `add(2, 3)` = 5, so their sum is 15. The extra `*` operators do nothing useful; real code writes `f(x)`, or `(*f)(x)` to remind the reader that `f` is a pointer.',
      code: `#include <stdio.h>

int add(int a, int b)
{
    return a + b;
}

int main(void)
{
    int (*p1)(int, int) = add;
    int (*p2)(int, int) = &add;
    int (*p3)(int, int) = *add;    /* *add is the function, converted straight back */

    printf("p1 == p2: %d, p2 == p3: %d\\n", p1 == p2, p2 == p3);
    printf("sum of three calls: %d\\n", p1(2, 3) + (*p2)(2, 3) + (**p3)(2, 3));
    return 0;
}
` },
    { t: 'sub', text: 'Rules of the type' },
    { t: 'list', items: [
      '**The types must match.** A pointer of type `int (*)(int, int)` may only hold functions of type `int (int, int)`. `double half(double)` cannot be stored there; gcc warns ("incompatible pointer type"), and calling through a pointer of the wrong type is undefined behaviour ([[compatible-types]]).',
      '**No arithmetic.** `operation + 1` is meaningless: a function is not an array of objects.',
      '**A null value is allowed.** `int (*f)(int, int) = NULL;` means "no function yet". Calling a null function pointer is undefined behaviour (on Linux usually a crash), so test `if (f != NULL)` first when it may be null.',
      '**Not an object pointer.** ISO C does not allow converting a function pointer to `void *` or to `char *`; `void *` is only for pointers to objects ([[void-pointers]]). To store "any function", use one common function pointer type.',
      '**sizeof works on the pointer** (8 bytes on x86-64 Linux) but not on the function: `sizeof add` is a constraint violation.',
    ] },
    { t: 'p', text: 'Try it: pick the function, type the arguments and follow the call. Division by zero and `INT_MIN / -1` are flagged instead of computed, because C does not define them ([[division-by-zero]]).' },
    { t: 'visual', name: 'fnPtrLab', preset: 'calculator' },

    /* ───────────────────────── calculator ───────────────────────── */
    { t: 'h', slug: 'a-calculator-with-function-pointers', text: 'A calculator: choosing the function at run time' },
    { t: 'p', text: 'A calculator reads two numbers and an operator. Without function pointers each operator needs its own call in a `switch`. With one, the `switch` only **selects** the function; the call, the checks around it and the printing are written once.' },
    { t: 'example', id: 'function-pointers-calculator', title: 'Calculator with one call site',
      explain: 'For each line `scanf("%d %c %d")` reads a number, an operator character and a number. The `switch` stores the matching function in `operation`, or leaves it `NULL` for an unknown operator such as `^`. Before calling, the program rejects the two divisions C does not define: `4 / 0` and `INT_MIN / -1`. All other lines reach the single call `operation(a, b)`. `17 / 5` is 3 and `-17 / 5` is -3 because integer division truncates toward zero ([[integer-division]]).',
      code: `#include <stdio.h>
#include <limits.h>

${FOUR_OPS}

int main(void)
{
    int a, b;
    char symbol;

    while (scanf("%d %c %d", &a, &symbol, &b) == 3) {
        int (*operation)(int, int) = NULL;
        switch (symbol) {
        case '+': operation = add;      break;
        case '-': operation = subtract; break;
        case '*': operation = multiply; break;
        case '/': operation = divide;   break;
        }
        if (operation == NULL) {
            printf("%d %c %d: unknown operator\\n", a, symbol, b);
            continue;
        }
        if (operation == divide && (b == 0 || (a == INT_MIN && b == -1))) {
            printf("%d / %d: not defined\\n", a, b);
            continue;
        }
        printf("%d %c %d = %d\\n", a, symbol, b, operation(a, b));
    }
    return 0;
}
`, stdin: '10 + 20\n10 - 20\n6 * 7\n17 / 5\n-17 / 5\n4 / 0\n2 ^ 8\n', tryThis: ['Add a `%` operator with its own function (and the same checks as `/`).', 'Type `2147483647 + 1`: the program does not check for overflow, which is undefined behaviour ([[signed-overflow]]). Add the check.'] },
    { t: 'p', text: 'This version still has a `switch`. Two later sections remove it: an **array** of function pointers indexed by a number, and a **table** of `{ symbol, function }` pairs searched in a loop.' },

    /* ───────────────────────── callbacks ───────────────────────── */
    { t: 'h', slug: 'passing-a-function-to-a-function', text: 'Callbacks: passing a function to a function', id: 'callbacks' },
    { t: 'p', text: 'A parameter can have a function pointer type. The caller passes a function, and the called function **calls it back**. That splits a job into two parts: the general part that is the same every time (walking an array, sorting, retrying, reading events) and the specific part supplied by the caller (what to do with each element, how to compare, what to do with each event).' },
    { t: 'code', code: `void apply_to_array(int *v, size_t n, int (*f)(int));
/*                                   ^^^^^^^^^^^^^ parameter f: pointer to a function int -> int */` },
    { t: 'example', id: 'function-pointers-apply', title: 'One loop, many transformations',
      explain: '`apply_to_array` contains the only loop. Each call passes a different function: `twice` doubles 1 2 3 4 5 to 2 4 6 8 10, `square` turns those into 4 16 36 64 100, and `negate` flips the signs. `apply_to_array` does not know or care what `f` does; it only knows its type, `int (*)(int)`.',
      code: `#include <stdio.h>
#include <stddef.h>

int twice(int x)  { return 2 * x; }
int square(int x) { return x * x; }
int negate(int x) { return -x; }

/* Calls f on every element and stores the result back. */
void apply_to_array(int *v, size_t n, int (*f)(int))
{
    for (size_t i = 0; i < n; i++)
        v[i] = f(v[i]);
}

void print_array(const char *label, const int *v, size_t n)
{
    printf("%-13s", label);
    for (size_t i = 0; i < n; i++)
        printf(" %4d", v[i]);
    printf("\\n");
}

int main(void)
{
    int v[5] = { 1, 2, 3, 4, 5 };
    size_t n = sizeof v / sizeof v[0];

    print_array("start", v, n);
    apply_to_array(v, n, twice);
    print_array("after twice", v, n);
    apply_to_array(v, n, square);
    print_array("after square", v, n);
    apply_to_array(v, n, negate);
    print_array("after negate", v, n);
    return 0;
}
`, tryThis: ['Write `int add_one(int x)` and apply it.', 'Write `int count_if(const int *v, size_t n, int (*pred)(int))` that counts the elements for which `pred` returns non-zero.'] },
    { t: 'p', text: 'Step through a smaller version recorded with gdb. Watch the call stack: `main` calls `apply_to_array`, which calls `twice` once per element. `twice` never appears by name in `apply_to_array`; it is reached through the parameter `f`.' },
    { t: 'trace', id: 'function-pointers-trace-callback', title: 'A callback being called back', max: 40,
      code: `#include <stdio.h>

int twice(int x)
{
    return 2 * x;
}

void apply_to_array(int *v, int n, int (*f)(int))
{
    for (int i = 0; i < n; i++)
        v[i] = f(v[i]);
}

int main(void)
{
    int v[3] = { 5, 6, 7 };
    apply_to_array(v, 3, twice);
    printf("%d %d %d\\n", v[0], v[1], v[2]);
    return 0;
}
`, explain: 'Each time line 11 runs, a new frame for `twice` appears with its own `x` (5, then 6, then 7) and disappears when it returns 10, 12 or 14.' },
    { t: 'sub', text: 'Why callbacks are useful in real C programs' },
    { t: 'list', items: [
      '**Reusable algorithms.** One sorting function sorts integers, strings or structures, in any order, because the comparison is a callback ([[fn:qsort]]). The algorithm is written and tested once.',
      '**Separation of concerns.** A library that reads a configuration file can call your `on_setting(name, value)` for every line instead of knowing what your program does with settings.',
      '**Events.** A program waiting for input, timers or key presses keeps a table of "when X happens, call this function". GUI toolkits and network libraries written in C work this way.',
      '**Customisation without editing.** A logging function can take an output callback; tests pass one that records messages, the real program one that writes to a file.',
      '**Clean-up hooks.** `atexit` registers callbacks that run when the program ends ([[fn:exit-atexit]]).',
    ] },
    { t: 'p', text: 'Callbacks often need extra data (a threshold, an output file). C has no closures, so the convention is an extra `void *context` parameter that the general code passes through untouched to the callback: `void walk(int *v, size_t n, void (*f)(int *item, void *context), void *context)`.' },

    /* ───────────────────────── returning + typedef ───────────────────────── */
    { t: 'h', slug: 'returning-function-pointers-and-typedef', text: 'Returning function pointers, and typedef', id: 'function-pointer-typedef' },
    { t: 'p', text: 'A function can also **return** a function pointer, for example to look up the function for an operator. Written out in full, the declaration is hard to read, because the return type wraps around the function\'s own name and parameters:' },
    { t: 'code', code: `int (*pick(char symbol))(int, int);
/* pick(char symbol)          pick is a function taking a char,
   (*pick(char symbol))       returning a pointer
   (*...)(int, int)           to a function taking (int, int)
   int (*...)(int, int)       returning int.                   */` },
    { t: 'p', text: 'A `typedef` gives the pointer type a name, and the same declaration becomes ordinary ([[kw:typedef]]):' },
    { t: 'code', code: `typedef int (*binary_op)(int, int);   /* binary_op IS the pointer type int (*)(int, int) */

binary_op pick(char symbol);          /* pick returns a binary_op */
binary_op table[4];                   /* an array of 4 of them */
struct entry { char symbol; binary_op fn; };` },
    { t: 'p', text: 'There are two styles. `typedef int (*binary_op)(int, int);` names the **pointer** type, so you write `binary_op f`. `typedef int binary_fn(int, int);` names the **function** type, so you write `binary_fn *f`, which keeps the `*` visible. Both give exactly the same pointer type; pick one style per project.' },
    { t: 'example', id: 'function-pointers-return', title: 'A function that returns the function to call',
      explain: '`pick` maps an operator character to a function, or returns `NULL` when there is none. Both declarations of `pick` are shown: the long form in the comment and the `typedef` form actually used. In `main`, `f` receives the pointer and is called once per symbol: 7 + 3 = 10, 7 - 3 = 4, 7 * 3 = 21, and `/` is not in this table, so the null check reports it.',
      code: `#include <stdio.h>

typedef int (*binary_op)(int, int);

int add(int a, int b)      { return a + b; }
int subtract(int a, int b) { return a - b; }
int multiply(int a, int b) { return a * b; }

/* Without the typedef: int (*pick(char symbol))(int, int) */
binary_op pick(char symbol)
{
    switch (symbol) {
    case '+': return add;
    case '-': return subtract;
    case '*': return multiply;
    default:  return NULL;
    }
}

int main(void)
{
    const char symbols[] = "+-*/";
    for (int i = 0; symbols[i] != '\\0'; i++) {
        binary_op f = pick(symbols[i]);
        if (f == NULL)
            printf("7 %c 3: not supported\\n", symbols[i]);
        else
            printf("7 %c 3 = %d\\n", symbols[i], f(7, 3));
    }
    return 0;
}
`, tryThis: ['Rewrite `pick` without the typedef, using the long declaration from the comment.', 'Change the typedef to the function-type style `typedef int binary_fn(int, int);` and adjust the declarations.'] },

    /* ───────────────────────── arrays ───────────────────────── */
    { t: 'h', slug: 'arrays-of-function-pointers', text: 'Arrays of function pointers and menus' },
    { t: 'p', text: '`int (*ops[4])(int, int)` reads "ops is an array of 4 pointers to functions (int, int) returning int". An index then selects the function, which is exactly what a numbered menu needs: the choice becomes an index, and no `switch` is required.' },
    { t: 'example', id: 'function-pointers-table', title: 'Calling every function in a table',
      explain: '`ops` holds four pointers and `names` the matching labels, in the same order. `sizeof ops / sizeof ops[0]` counts the entries (4), so the loop keeps working when a row is added. `ops[i](17, 5)` first indexes the array, giving a pointer, then calls through it: 22, 12, 85 and 3.',
      code: `#include <stdio.h>
#include <stddef.h>

${FOUR_OPS}

int main(void)
{
    int (*ops[])(int, int) = { add, subtract, multiply, divide };
    const char *names[]    = { "add", "subtract", "multiply", "divide" };
    size_t count = sizeof ops / sizeof ops[0];

    for (size_t i = 0; i < count; i++)
        printf("%-8s(17, 5) = %d\\n", names[i], ops[i](17, 5));
    return 0;
}
` },
    { t: 'example', id: 'function-pointers-menu', title: 'A menu-driven program',
      explain: 'The menu is printed once. Each input line starts with a choice. Choice 1 runs `menu[0]`, `add(7, 5)` = 12; choice 3 runs `multiply(6, 7)` = 42. Choice 9 is outside 1 to 4, so it is rejected **before** indexing: `menu[8]` would read past the array, which is undefined behaviour. `4 8 0` is refused because dividing by zero is undefined; `4 9 2` gives 4. Choice 0 ends the loop.',
      code: `#include <stdio.h>
#include <limits.h>

${FOUR_OPS}

int main(void)
{
    int (*const menu[])(int, int) = { add, subtract, multiply, divide };
    const char *labels[] = { "add", "subtract", "multiply", "divide" };
    const int items = (int)(sizeof menu / sizeof menu[0]);
    int choice, a, b;

    printf("menu:");
    for (int i = 0; i < items; i++)
        printf(" %d=%s", i + 1, labels[i]);
    printf(" 0=quit\\n");

    while (scanf("%d", &choice) == 1 && choice != 0) {
        if (choice < 1 || choice > items) {
            printf("no such item: %d\\n", choice);
            continue;
        }
        if (scanf("%d %d", &a, &b) != 2)
            break;
        if (menu[choice - 1] == divide && (b == 0 || (a == INT_MIN && b == -1))) {
            printf("divide(%d, %d) is not defined\\n", a, b);
            continue;
        }
        printf("%s(%d, %d) = %d\\n", labels[choice - 1], a, b, menu[choice - 1](a, b));
    }
    printf("bye\\n");
    return 0;
}
`, stdin: '1 7 5\n3 6 7\n9\n4 8 0\n4 9 2\n0\n', tryThis: ['Add a fifth item, `remainder`, by adding one function and one entry to each array. Nothing else needs to change.'] },
    { t: 'p', text: 'The `const` in `int (*const menu[])(int, int)` makes the **pointers** read-only: the table cannot be changed by accident at run time. In the lab, try an index outside the table.' },
    { t: 'visual', name: 'fnPtrLab', preset: 'menu' },

    /* ───────────────────────── qsort / bsearch ───────────────────────── */
    { t: 'h', slug: 'qsort-and-bsearch-comparators', text: 'qsort and bsearch with custom comparators', id: 'qsort-bsearch-comparators' },
    { t: 'p', text: 'The standard library\'s `qsort` sorts an array of **any** element type, and `bsearch` searches a sorted one ([[fn:qsort]], [[fn:bsearch]]). They cannot know how to compare your elements, so you pass a comparator:' },
    { t: 'code', code: `void qsort(void *base, size_t count, size_t size,
           int (*compare)(const void *, const void *));
void *bsearch(const void *key, const void *base, size_t count, size_t size,
              int (*compare)(const void *, const void *));` },
    { t: 'list', items: [
      'The comparator receives **pointers to two elements** as `const void *` (the library only knows their size), converts them back to the real element type and returns a negative number, 0 or a positive number for "first goes before", "equal", "first goes after".',
      'It must describe one consistent order: if `a < b` and `b < c` then `a < c`, and swapping the arguments flips the sign. A comparator that breaks this makes the result unspecified, and some implementations can even misbehave.',
      'Write `return (a > b) - (a < b);` rather than `return a - b;`. With `a = 2147483647` and `b = -1` the subtraction overflows, which is undefined behaviour and in practice gives the wrong sign.',
      '`qsort` is **not stable**: elements the comparator calls equal may end up in any order. To make the order unique, compare a second field when the first is equal.',
      'For `bsearch`, the first argument is always a pointer to the **key** and the second a pointer to an array element, and the array must already be sorted in the order the comparator describes.',
    ] },
    { t: 'example', id: 'function-pointers-qsort', title: 'Sorting structures two ways',
      explain: 'The same array is sorted twice by passing different comparators. `by_name` returns the result of `strcmp`, giving Ada, Lin, Maya, Omar, Zoe. `by_score_desc` compares scores first, reversed with `(a < b) - (a > b)` so that higher scores come first; for the equal scores 95 and 82 it falls back to the names, so Omar comes before Zoe and Lin before Maya every time, whatever order `qsort` happens to visit them in.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct student {
    char name[16];
    int score;
};

int by_name(const void *pa, const void *pb)
{
    const struct student *a = pa, *b = pb;
    return strcmp(a->name, b->name);
}

int by_score_desc(const void *pa, const void *pb)
{
    const struct student *a = pa, *b = pb;
    if (a->score != b->score)
        return (a->score < b->score) - (a->score > b->score);
    return strcmp(a->name, b->name);          /* tie: alphabetical */
}

void show(const char *title, const struct student *s, size_t n)
{
    printf("%s:\\n", title);
    for (size_t i = 0; i < n; i++)
        printf("  %-5s %3d\\n", s[i].name, s[i].score);
}

int main(void)
{
    struct student s[] = { {"Maya", 82}, {"Omar", 95}, {"Lin", 82}, {"Ada", 70}, {"Zoe", 95} };
    size_t n = sizeof s / sizeof s[0];

    qsort(s, n, sizeof s[0], by_name);
    show("by name", s, n);
    qsort(s, n, sizeof s[0], by_score_desc);
    show("by score, then name", s, n);
    return 0;
}
`, tryThis: ['Write `by_score_asc` and sort with it.', 'Remove the tie-break line from `by_score_desc`: the order of equal scores is then unspecified, even if it looks the same on your machine.'] },
    { t: 'example', id: 'function-pointers-bsearch', title: 'Looking up codes with bsearch',
      explain: '`table` is sorted by `code`. For each number read, `bsearch` calls `cmp_code(&code, element)` about log₂(5) ≈ 3 times, each time halving the range, and returns a pointer to the matching element or `NULL`. Note the asymmetry: the first argument is the **key** (an `int`), the second an **element** (a `struct entry`), so the comparator converts them to different types. 404 and 200 are found; 418 is not in the table.',
      code: `#include <stdio.h>
#include <stdlib.h>

struct entry {
    int code;
    const char *text;
};

/* sorted by code: bsearch requires it */
static const struct entry table[] = {
    { 200, "OK" }, { 201, "Created" }, { 301, "Moved permanently" },
    { 404, "Not found" }, { 500, "Internal error" },
};

int cmp_code(const void *key, const void *element)
{
    int k = *(const int *)key;
    const struct entry *e = element;
    return (k > e->code) - (k < e->code);
}

int main(void)
{
    size_t n = sizeof table / sizeof table[0];
    int code;
    while (scanf("%d", &code) == 1) {
        const struct entry *e = bsearch(&code, table, n, sizeof table[0], cmp_code);
        if (e != NULL)
            printf("%d: %s\\n", code, e->text);
        else
            printf("%d: unknown code\\n", code);
    }
    return 0;
}
`, stdin: '404\n200\n418\n500\n' },
    { t: 'p', text: 'In the lab, switch between three comparators and edit the array. The table shows the kind of question `qsort` asks the callback, and the answer it gets.' },
    { t: 'visual', name: 'fnPtrLab', preset: 'qsort' },

    /* ───────────────────────── structs ───────────────────────── */
    { t: 'h', slug: 'function-pointers-inside-structures', text: 'Function pointers inside structures' },
    { t: 'p', text: 'A structure member can be a function pointer. The structure then carries both **data** and the **functions that work on that data**. Code that receives the structure calls the member without knowing which concrete function is behind it. This is how C programs build "interfaces": the standard `FILE` type, device tables and plug-ins all use this pattern.' },
    { t: 'example', id: 'function-pointers-struct', title: 'Shapes that know how to measure themselves',
      explain: 'Each `struct shape` holds its sizes and two function pointers. The rectangle and the square share `rect_area` and `rect_perimeter`; the circle has its own functions that read `w` as the radius. `describe` contains no `if` on the kind: `s->area(s)` calls whatever function that shape was built with, passing the shape itself so the function can read its sizes. 3 × 4 = 12 and 2 × (3 + 4) = 14; the circle of radius 1.5 has area π × 2.25 ≈ 7.07 and circumference 2π × 1.5 ≈ 9.42.',
      code: `#include <stdio.h>

struct shape {
    const char *kind;
    double w, h;
    double (*area)(const struct shape *self);
    double (*perimeter)(const struct shape *self);
};

static const double PI = 3.14159265358979;

double rect_area(const struct shape *s)        { return s->w * s->h; }
double rect_perimeter(const struct shape *s)   { return 2 * (s->w + s->h); }
double circle_area(const struct shape *s)      { return PI * s->w * s->w; }
double circle_perimeter(const struct shape *s) { return 2 * PI * s->w; }

void describe(const struct shape *s)
{
    printf("%-9s area %6.2f  perimeter %6.2f\\n", s->kind, s->area(s), s->perimeter(s));
}

int main(void)
{
    struct shape shapes[] = {
        { "rectangle", 3, 4, rect_area, rect_perimeter },
        { "square", 2, 2, rect_area, rect_perimeter },
        { "circle", 1.5, 0, circle_area, circle_perimeter },
    };
    for (size_t i = 0; i < sizeof shapes / sizeof shapes[0]; i++)
        describe(&shapes[i]);
    return 0;
}
`, tryThis: ['Add a right triangle with legs `w` and `h` (area `w * h / 2`). Its perimeter needs `sqrt` from `<math.h>`.'] },
    { t: 'p', text: 'When many objects share the same set of functions, programs often keep the pointers in one shared `const` structure and give each object a pointer to it, so the functions are stored once. That shared table is usually called an **operations table** (`ops`).' },

    /* ───────────────────────── dispatch ───────────────────────── */
    { t: 'h', slug: 'command-dispatch-tables', text: 'Dispatch tables: a command interpreter', id: 'dispatch-tables' },
    { t: 'p', text: 'A **dispatch table** maps names (or numbers) to handler functions. The main loop reads a command, finds its row and calls the handler. Adding a command means writing one function and adding one row; the loop never changes. Interpreters, protocol handlers and command-line tools with subcommands are built this way.' },
    { t: 'example', id: 'function-pointers-dispatcher', title: 'A small stack machine driven by commands',
      explain: 'Each row of `commands` holds a name, whether the command takes a number, and its handler. `find` searches the table with `strcmp`. The input pushes 4 and 5, `add` replaces them with 9, `push 10` and `mul` leave 90, and `show` prints it. Two `pop`s follow: the first empties the stack, the second fails because the handler returns 1 for an empty stack. `jump` is not in the table, so it is reported. All handlers share one type, `handler`, so they fit in one table even though some ignore `arg` (the `(void)arg;` line silences the "unused parameter" warning).',
      code: `#include <stdio.h>
#include <string.h>

#define MAX 8

struct stack {
    int v[MAX];
    int n;
};

/* Every handler has this type; it returns 0 on success. */
typedef int (*handler)(struct stack *s, int arg);

static int cmd_push(struct stack *s, int arg)
{
    if (s->n == MAX) return 1;
    s->v[s->n++] = arg;
    return 0;
}
static int cmd_pop(struct stack *s, int arg)
{
    (void)arg;
    if (s->n == 0) return 1;
    s->n--;
    return 0;
}
static int cmd_add(struct stack *s, int arg)
{
    (void)arg;
    if (s->n < 2) return 1;
    s->v[s->n - 2] += s->v[s->n - 1];
    s->n--;
    return 0;
}
static int cmd_mul(struct stack *s, int arg)
{
    (void)arg;
    if (s->n < 2) return 1;
    s->v[s->n - 2] *= s->v[s->n - 1];
    s->n--;
    return 0;
}
static int cmd_show(struct stack *s, int arg)
{
    (void)arg;
    printf("stack:");
    for (int i = 0; i < s->n; i++)
        printf(" %d", s->v[i]);
    printf("\\n");
    return 0;
}

struct command {
    const char *name;
    int takes_arg;
    handler run;
};

static const struct command commands[] = {
    { "push", 1, cmd_push }, { "pop", 0, cmd_pop }, { "add", 0, cmd_add },
    { "mul", 0, cmd_mul },   { "show", 0, cmd_show },
};

static const struct command *find(const char *name)
{
    for (size_t i = 0; i < sizeof commands / sizeof commands[0]; i++)
        if (strcmp(commands[i].name, name) == 0)
            return &commands[i];
    return NULL;
}

int main(void)
{
    struct stack s = { .n = 0 };
    char name[16];

    while (scanf("%15s", name) == 1) {
        const struct command *c = find(name);
        int arg = 0;
        if (c == NULL) {
            printf("unknown command: %s\\n", name);
            continue;
        }
        if (c->takes_arg && scanf("%d", &arg) != 1) {
            printf("%s needs a number\\n", name);
            break;
        }
        if (c->run(&s, arg) != 0)
            printf("%s failed\\n", name);
    }
    return 0;
}
`, stdin: 'push 4\npush 5\nadd\npush 10\nmul\nshow\npop\npop\nshow\njump\n', tryThis: ['Add a `dup` command that pushes a copy of the top value.', 'Make the table `const` sorted by name and replace `find` with `bsearch`.'] },

    /* ───────────────────────── mistakes ───────────────────────── */
    { t: 'h', slug: 'function-pointer-mistakes', text: 'Common mistakes with function pointers' },
    { t: 'table', head: ['Mistake', 'What happens', 'Fix'], rows: [
      ['`int *f(int);` meant as a pointer', 'declares a function returning `int *`', 'parenthesise: `int (*f)(int);`'],
      ['assigning a function of another type', 'gcc warns "incompatible pointer type"; calling through it is undefined behaviour', 'make the function match the pointer type exactly, or write an adapter function'],
      ['silencing that warning with a cast', 'the warning goes away, the undefined behaviour stays', 'no cast: fix the types'],
      ['calling a `NULL` or uninitialised pointer', 'undefined behaviour; usually a crash', 'initialise to `NULL` and test before calling'],
      ['indexing a table with an unchecked number', 'reading past the array and jumping to garbage', 'check `0 <= i && i < count` first'],
      ['comparator `return a - b;`', 'overflow for large values: wrong order, undefined behaviour', '`return (a > b) - (a < b);`'],
      ['`bsearch` on an unsorted array, or sorted in another order', 'wrong results', 'sort with the same ordering the search comparator uses'],
      ['storing a function pointer in a `void *`', 'not allowed in ISO C', 'use a common function pointer type'],
    ] },
    { t: 'p', text: 'The compiler catches the type mistakes if you read its warnings. Here is what gcc says when a function of the wrong type is assigned to a function pointer:' },
    { t: 'tool', id: 'function-pointers-warn-mismatch', title: 'gcc reporting function pointer type errors', tool: 'warnings',
      code: `#include <stdio.h>

double half(double x)
{
    return x / 2;
}

int add(int a, int b)
{
    return a + b;
}

int main(void)
{
    int (*operation)(int, int) = half;   /* wrong type: double (double) */
    printf("%d\\n", operation(10, 20));    /* undefined behaviour if it ran */
    (void)add;
    return 0;
}
`, explain: 'gcc 13 reports the initialisation as a warning (`-Wincompatible-pointer-types`); newer gcc versions make it an error. Either way, the call through `operation` would pass two `int`s to a function that expects one `double`: undefined behaviour. The program is shown here only for its compiler messages.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'function-pointers-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra` and run on several inputs; the output must match the reference solution exactly.' },
    { t: 'exercise', id: 'function-pointers-ex-select', kind: 'complete', level: 'easy', title: 'Pick the function from a table',
      task: 'Each input line is `choice a b`, where choice 0 to 3 means add, subtract, multiply, divide. Complete the TODO: build an array of the four function pointers and set `operation` from it, so that the single call below prints the result. A choice outside 0 to 3 must print `no such operation: N`. For the input `2 6 7` the program prints `result = 42`.',
      starter: `#include <stdio.h>

${FOUR_OPS}

int main(void)
{
    int choice, a, b;
    while (scanf("%d %d %d", &choice, &a, &b) == 3) {
        int (*operation)(int, int) = NULL;
        /* TODO: declare a table of the four functions and,
           for a choice from 0 to 3, set operation from it */
        if (operation == NULL) {
            printf("no such operation: %d\\n", choice);
            continue;
        }
        if (operation == divide && b == 0) {
            printf("cannot divide by zero\\n");
            continue;
        }
        printf("result = %d\\n", operation(a, b));
    }
    return 0;
}
`,
      solution: `#include <stdio.h>

${FOUR_OPS}

int main(void)
{
    int (*table[4])(int, int) = { add, subtract, multiply, divide };
    int choice, a, b;
    while (scanf("%d %d %d", &choice, &a, &b) == 3) {
        int (*operation)(int, int) = NULL;
        if (choice >= 0 && choice < 4)
            operation = table[choice];
        if (operation == NULL) {
            printf("no such operation: %d\\n", choice);
            continue;
        }
        if (operation == divide && b == 0) {
            printf("cannot divide by zero\\n");
            continue;
        }
        printf("result = %d\\n", operation(a, b));
    }
    return 0;
}
`,
      tests: [
        { stdin: '0 7 5\n1 7 5\n2 7 5\n3 7 5\n', label: 'all four operations' },
        { stdin: '2 6 7\n', label: 'multiply' },
        { stdin: '3 -17 5\n3 9 0\n', label: 'division, including by zero' },
        { stdin: '4 1 2\n-1 1 2\n0 1 1\n', label: 'choices outside the table' },
      ],
      requires: [{ pattern: '\\(\\s*\\*\\s*\\w+\\s*\\[\\s*\\d*\\s*\\]\\s*\\)\\s*\\(', message: 'Declare an array of function pointers, such as `int (*table[4])(int, int)`.' }],
      hints: ['`int (*table[4])(int, int) = { add, subtract, multiply, divide };`', 'Check the range before indexing: `if (choice >= 0 && choice < 4) operation = table[choice];`'],
      explain: 'The table turns the number into a function without a `switch`. The range check must come before `table[choice]`: an index outside the array is undefined behaviour.' },

    { t: 'exercise', id: 'function-pointers-ex-comparator', kind: 'fix', level: 'medium', title: 'A comparator that overflows',
      task: 'The program reads a count and that many integers, sorts them from largest to smallest with `qsort` and prints them. It works for small numbers, but with very large or very small values the order is wrong, because the comparator subtracts. Fix the comparator so that every `int` value is ordered correctly. For `3  5 -2 9` it prints `9 5 -2`.',
      starter: `#include <stdio.h>
#include <stdlib.h>

int descending(const void *pa, const void *pb)
{
    int a = *(const int *)pa, b = *(const int *)pb;
    return b - a;
}

int main(void)
{
    int n, v[20];
    if (scanf("%d", &n) != 1 || n < 0 || n > 20)
        return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &v[i]) != 1)
            return 1;
    qsort(v, (size_t)n, sizeof v[0], descending);
    for (int i = 0; i < n; i++)
        printf("%d%c", v[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int descending(const void *pa, const void *pb)
{
    int a = *(const int *)pa, b = *(const int *)pb;
    return (a < b) - (a > b);
}

int main(void)
{
    int n, v[20];
    if (scanf("%d", &n) != 1 || n < 0 || n > 20)
        return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &v[i]) != 1)
            return 1;
    qsort(v, (size_t)n, sizeof v[0], descending);
    for (int i = 0; i < n; i++)
        printf("%d%c", v[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      tests: [
        { stdin: '3\n5 -2 9\n', label: 'small numbers' },
        { stdin: '4\n2147483647 -10 0 -2147483648\n', label: 'INT_MAX and INT_MIN' },
        { stdin: '5\n-2000000000 2000000000 1 -1 0\n', label: 'large values of both signs' },
        { stdin: '1\n42\n', label: 'one value' },
      ],
      hints: ['`b - a` can be larger than `INT_MAX`: signed overflow is undefined behaviour and in practice flips the sign.', 'Compare instead of subtracting: `(a < b) - (a > b)` is -1, 0 or 1 and never overflows.'],
      explain: 'Each comparison yields 0 or 1, so the difference of two of them is always -1, 0 or 1. For descending order the two comparisons are swapped compared with the usual ascending `(a > b) - (a < b)`.' },

    { t: 'exercise', id: 'function-pointers-ex-table-mod', kind: 'modify', level: 'medium', title: 'Add an operator to a dispatch table',
      task: 'This calculator finds the function for an operator in a table of `{ symbol, function }` rows. Add a remainder operator `%`: write a function `int remainder_of(int a, int b)` and add one row. `%` must be refused like `/` when the second number is 0. For `17 % 5` the program prints `17 % 5 = 2`.',
      starter: `#include <stdio.h>
#include <stddef.h>

${FOUR_OPS}

struct op {
    char symbol;
    int (*fn)(int, int);
};

static const struct op ops[] = {
    { '+', add }, { '-', subtract }, { '*', multiply }, { '/', divide },
};

int main(void)
{
    int a, b;
    char c;
    while (scanf("%d %c %d", &a, &c, &b) == 3) {
        const struct op *found = NULL;
        for (size_t i = 0; i < sizeof ops / sizeof ops[0]; i++)
            if (ops[i].symbol == c)
                found = &ops[i];
        if (found == NULL)
            printf("%d %c %d: unknown operator\\n", a, c, b);
        else if (found->fn == divide && b == 0)
            printf("%d %c %d: division by zero\\n", a, c, b);
        else
            printf("%d %c %d = %d\\n", a, c, b, found->fn(a, b));
    }
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stddef.h>

${FOUR_OPS}
int remainder_of(int a, int b) { return a % b; }

struct op {
    char symbol;
    int (*fn)(int, int);
};

static const struct op ops[] = {
    { '+', add }, { '-', subtract }, { '*', multiply }, { '/', divide }, { '%', remainder_of },
};

int main(void)
{
    int a, b;
    char c;
    while (scanf("%d %c %d", &a, &c, &b) == 3) {
        const struct op *found = NULL;
        for (size_t i = 0; i < sizeof ops / sizeof ops[0]; i++)
            if (ops[i].symbol == c)
                found = &ops[i];
        if (found == NULL)
            printf("%d %c %d: unknown operator\\n", a, c, b);
        else if ((found->fn == divide || found->fn == remainder_of) && b == 0)
            printf("%d %c %d: division by zero\\n", a, c, b);
        else
            printf("%d %c %d = %d\\n", a, c, b, found->fn(a, b));
    }
    return 0;
}
`,
      tests: [
        { stdin: '17 % 5\n', label: 'remainder' },
        { stdin: '-17 % 5\n17 % -5\n', label: 'negative operands' },
        { stdin: '9 % 0\n9 / 0\n', label: 'zero divisor' },
        { stdin: '6 * 7\n8 ^ 2\n', label: 'the old operators still work' },
      ],
      hints: ['`int remainder_of(int a, int b) { return a % b; }`', 'Add `{ \'%\', remainder_of }` to the table, and extend the zero check to `found->fn == remainder_of`.'],
      explain: 'Nothing in the loop changes except the zero check: the table does the dispatching. `-17 % 5` is -2 and `17 % -5` is 2, because the sign of `%` follows the first operand ([[integer-division]]).' },

    { t: 'exercise', id: 'function-pointers-ex-count-if', kind: 'write', level: 'medium', title: 'Counting with a predicate callback',
      task: 'Write `size_t count_if(const int *v, size_t n, int (*pred)(int))` that returns how many elements make `pred` return non-zero, and three predicates `is_even`, `is_negative`, `is_positive`. `main` reads a word (`even`, `negative` or `positive`), then a count n (up to 50) and n integers, and prints `N of M are WORD`. An unknown word prints `unknown test: WORD`. For `even 5 1 2 3 4 6` it prints `3 of 5 are even`.',
      starter: `#include <stdio.h>
#include <stddef.h>

/* write is_even, is_negative, is_positive and count_if here */

int main(void)
{
    /* read the word, the count and the numbers, choose the predicate, print the result */
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stddef.h>
#include <string.h>

int is_even(int x)     { return x % 2 == 0; }
int is_negative(int x) { return x < 0; }
int is_positive(int x) { return x > 0; }

size_t count_if(const int *v, size_t n, int (*pred)(int))
{
    size_t count = 0;
    for (size_t i = 0; i < n; i++)
        if (pred(v[i]))
            count++;
    return count;
}

int main(void)
{
    char word[16];
    size_t n;
    int v[50];
    if (scanf("%15s %zu", word, &n) != 2 || n > 50)
        return 1;
    for (size_t i = 0; i < n; i++)
        if (scanf("%d", &v[i]) != 1)
            return 1;

    int (*pred)(int) = NULL;
    if (strcmp(word, "even") == 0)
        pred = is_even;
    else if (strcmp(word, "negative") == 0)
        pred = is_negative;
    else if (strcmp(word, "positive") == 0)
        pred = is_positive;

    if (pred == NULL)
        printf("unknown test: %s\\n", word);
    else
        printf("%zu of %zu are %s\\n", count_if(v, n, pred), n, word);
    return 0;
}
`,
      tests: [
        { stdin: 'even 5\n1 2 3 4 6\n', label: 'even' },
        { stdin: 'negative 6\n-1 0 -5 3 -2147483648 7\n', label: 'negative' },
        { stdin: 'positive 4\n0 0 9 -9\n', label: 'positive' },
        { stdin: 'even 3\n-4 -3 0\n', label: 'negative even numbers and zero' },
        { stdin: 'odd 2\n1 2\n', label: 'unknown word' },
        { stdin: 'positive 0\n', label: 'no numbers' },
      ],
      requires: [{ pattern: '\\(\\s*\\*\\s*\\w+\\s*\\)\\s*\\(\\s*int', message: 'count_if must take the predicate as a function pointer parameter, such as `int (*pred)(int)`.' }],
      hints: ['`is_even` must also work for negative numbers: `x % 2 == 0` does, `x % 2 == 1` would not.', 'Choose the predicate once with `strcmp`, then call `count_if(v, n, pred)`.'],
      explain: '`count_if` is general: it knows how to walk the array and count, but the question asked about each element is the caller\'s callback.' },

    { t: 'exercise', id: 'function-pointers-ex-dispatch', kind: 'write', level: 'hard', title: 'A command dispatcher for a counter',
      task: 'Write a program that keeps an `int` counter, starting at 0, and reads commands until the input ends:\n\n- `inc N` adds N, `dec N` subtracts N,\n- `reset` sets it to 0, `print` prints `counter = V`,\n- any other word prints `unknown: WORD`.\n\nUse a dispatch table: an array of structures holding the command name, whether it takes a number, and a pointer to its handler, searched with `strcmp`. Every handler has the same type, for example `void handler(int *counter, int arg)`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    /* your dispatch table and loop */
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <string.h>

typedef void (*handler)(int *counter, int arg);

static void do_inc(int *c, int arg)   { *c += arg; }
static void do_dec(int *c, int arg)   { *c -= arg; }
static void do_reset(int *c, int arg) { (void)arg; *c = 0; }
static void do_print(int *c, int arg) { (void)arg; printf("counter = %d\\n", *c); }

struct command {
    const char *name;
    int takes_arg;
    handler run;
};

static const struct command commands[] = {
    { "inc", 1, do_inc }, { "dec", 1, do_dec }, { "reset", 0, do_reset }, { "print", 0, do_print },
};

int main(void)
{
    int counter = 0;
    char word[32];
    while (scanf("%31s", word) == 1) {
        const struct command *c = NULL;
        for (size_t i = 0; i < sizeof commands / sizeof commands[0]; i++)
            if (strcmp(commands[i].name, word) == 0)
                c = &commands[i];
        if (c == NULL) {
            printf("unknown: %s\\n", word);
            continue;
        }
        int arg = 0;
        if (c->takes_arg && scanf("%d", &arg) != 1)
            return 1;
        c->run(&counter, arg);
    }
    return 0;
}
`,
      tests: [
        { stdin: 'inc 5\nprint\ndec 2\nprint\n', label: 'inc, dec and print' },
        { stdin: 'inc 10\nreset\nprint\ninc 3\nprint\n', label: 'reset' },
        { stdin: 'print\njump\ndec 7\nprint\n', label: 'unknown command and a negative result' },
        { stdin: 'inc 1\ninc 1\ninc 1\nPRINT\nprint\n', label: 'commands are case-sensitive' },
      ],
      requires: [
        { pattern: '\\(\\s*\\*\\s*\\w*\\s*\\)\\s*\\(', message: 'Use function pointers for the handlers.' },
        { pattern: 'strcmp', message: 'Find the command by comparing names with strcmp.' },
      ],
      hints: ['Write the four handlers first, all with the same parameter list.', 'Store `{ "inc", 1, do_inc }`-style rows in an array and search it in a loop.'],
      explain: 'The main loop never mentions a specific command: adding `double` or `square` would be one function and one row.' },

    { t: 'quiz', id: 'function-pointers-quiz', title: 'Function pointers and callbacks: assessment', questions: [
      { q: 'What does this program print?', code: `#include <stdio.h>

int add(int a, int b) { return a + b; }
int mul(int a, int b) { return a * b; }

int main(void)
{
    int (*f)(int, int) = add;
    int x = f(2, 3);
    f = mul;
    printf("%d %d\\n", x, f(x, 2));
    return 0;
}
`, output: true, options: ['5 10', '5 5', '6 12', '5 7'], answer: 0,
        why: '`f` first points to `add`, so `x` = 5. After `f = mul`, `f(x, 2)` is `mul(5, 2)` = 10.' },
      { q: 'Which declaration makes `f` a pointer to a function that takes an `int` and returns an `int`?',
        options: ['`int *f(int);`', '`int (*f)(int);`', '`int (*f(int));`', '`int *(f)(int);`'], answer: 1,
        why: 'The parentheses bind `*` to `f` first, making it a pointer; `(int)` then applies to what it points to.',
        wrong: ['This is a function returning `int *`.', '', 'The parentheses here change nothing: `f` is still a function returning `int *`.', 'Parentheses around the name alone change nothing: a function returning `int *`.'] },
      { q: 'What does this program print?', code: `#include <stdio.h>

int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }
int mul(int a, int b) { return a * b; }

int main(void)
{
    int (*ops[3])(int, int) = { add, sub, mul };
    int r = 1;
    for (int i = 0; i < 3; i++)
        r = ops[i](r, 3);
    printf("%d\\n", r);
    return 0;
}
`, output: true, options: ['3', '1', '12', '9'], answer: 0,
        why: 'r = add(1, 3) = 4, then sub(4, 3) = 1, then mul(1, 3) = 3.' },
      { q: 'A comparator for `qsort` is written `return *(const int *)a - *(const int *)b;`. What is wrong with it?',
        options: ['Nothing; it is the standard idiom', 'It must return only -1, 0 or 1', 'The subtraction can overflow for large values, which is undefined behaviour and gives the wrong sign', 'It must not convert from `const void *`'], answer: 2,
        why: '2147483647 - (-1) does not fit in an `int`. `(a > b) - (a < b)` gives the same sign without any risk.',
        wrong: ['It works only while the difference fits in an `int`.', 'Any negative, zero or positive value is allowed; only the sign matters.', '', 'Converting back to the element type is exactly what a comparator must do.'] },
      { q: 'What must be true before calling `bsearch` on an array?',
        options: ['The array must be sorted in the order the comparator describes', 'The array must contain the key', 'The array must have a power-of-two length', 'Nothing: bsearch sorts it first'], answer: 0,
        why: 'Binary search halves the range by comparing with the middle element; that only works if the array is sorted by the same ordering.' },
      { q: 'What does this program print?', code: `#include <stdio.h>

int twice(int x) { return 2 * x; }
int plus1(int x) { return x + 1; }

int apply(int (*f)(int), int (*g)(int), int x)
{
    return f(g(x));
}

int main(void)
{
    printf("%d %d\\n", apply(twice, plus1, 5), apply(plus1, twice, 5));
    return 0;
}
`, output: true, options: ['12 11', '11 12', '12 12', '10 6'], answer: 0,
        why: '`apply(twice, plus1, 5)` is twice(plus1(5)) = twice(6) = 12; `apply(plus1, twice, 5)` is plus1(twice(5)) = 11.' },
      { q: 'After `typedef void (*handler)(int);`, what is `handler`?',
        options: ['A function returning void', 'The type "pointer to a function taking int and returning void"', 'A variable', 'A macro'], answer: 1,
        why: 'A `typedef` names a type. Here the declared name is in the position of the pointer, so `handler h;` declares a function pointer.' },
      { q: 'What happens when a program calls a function pointer that is `NULL`?',
        options: ['Nothing; the call is skipped', 'It returns 0', 'Undefined behaviour (usually a crash)', 'A compile-time error'], answer: 2,
        why: 'There is no function at a null pointer. The compiler cannot know the value at compile time, so check `if (f != NULL)` before calling.' },
      { q: 'Given `int (*f)(int, int) = add;`, which calls are equivalent to `add(1, 2)`?',
        options: ['Only `f(1, 2)`', 'Only `(*f)(1, 2)`', '`f(1, 2)`, `(*f)(1, 2)` and `(**f)(1, 2)`', 'None: a pointer must be cast first'], answer: 2,
        why: '`*f` gives the function, which converts straight back to a pointer; the call operator takes a pointer either way.' },
      { q: 'Why do comparators take `const void *` parameters?',
        options: ['Because `qsort` works for any element type and only knows each element\'s size', 'To make them faster', 'Because elements are always strings', 'So they can modify the elements'], answer: 0,
        why: '`qsort` passes the addresses of two elements without knowing their type; the comparator converts them back. `const` promises not to change them.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'ArrowDownUp', title: 'Sorting and searching', text: '`qsort` and `bsearch` take comparators; so do sorting routines in databases, file managers and spreadsheets written in C.' },
      { icon: 'Terminal', title: 'Command-line tools', text: 'Tools with subcommands (`tool add`, `tool list`) look the word up in a table of `{ name, handler }` rows.' },
      { icon: 'Workflow', title: 'Event-driven programs', text: 'GUI toolkits, game loops and network libraries register callbacks: "when this button is clicked / this data arrives, call this function".' },
      { icon: 'Layers', title: 'Interfaces in plain C', text: 'Structures of function pointers let one piece of code work with many implementations: different storage back ends, image formats or compression methods.' },
      { icon: 'Cpu', title: 'Interpreters and state machines', text: 'Byte-code interpreters and protocol parsers index an array of handlers by an instruction number or the current state.' },
      { icon: 'Settings', title: 'Plug-ins and hooks', text: 'A program loads extra modules and calls their functions through pointers it receives at run time; `atexit` hooks run at program exit.' },
    ] },
  ],
};
