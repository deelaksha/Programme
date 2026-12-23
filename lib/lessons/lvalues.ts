import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'lvalues',
  group: 'C in depth',
  title: 'Lvalues and expression behavior',
  icon: 'Equal',
  color: '#c2255c',
  tagline: 'Which expressions name an object and which only compute a value; the conversions that turn objects into values; *p++ and its relatives; default argument promotions; side effects, sequencing and evaluation order.',
  minutes: 55,
  keyPoints: [
    'An **lvalue** is an expression that designates an object: `a`, `*p`, `arr[2]`, `s.x`, `p->x`, a compound literal. A **non-lvalue** only produces a value: `10`, `a + 1`, `a++`, `++a`, `a = 5`, `f()`.',
    'The left operand of `=`, the operand of `++`/`--` and of `&` must be lvalues; `=` and `++`/`--` need a **modifiable** lvalue: not an array, not `const`. Breaking this is a **constraint violation**: the program does not compile.',
    'Two lvalues can designate the **same object**: after `int *p = &a;`, `a` and `*p` are two names for one object.',
    '**Lvalue conversion** reads the object when an lvalue is used as a value. An array used as a value becomes a pointer to its first element; a function becomes a pointer to the function. `sizeof` and `&` are the main exceptions.',
    '`*p++` reads `*p` and moves `p`; `(*p)++` and `++*p` change the object `p` points to; `*++p` moves `p` first and then designates the next object.',
    'Arguments for `...` (and for a function without a prototype) undergo the **default argument promotions**: `char`, `short` and `_Bool` become `int`, `float` becomes `double`.',
    'Two modifications of one object, or a modification and an unrelated read, with no sequence point between them are **undefined behaviour**: `i = i++`, `i++ + i++`, `a[i] = i++`. The order in which operands are evaluated is **unspecified**.',
  ],
  blocks: [
    { t: 'p', text: 'In `a = a + 1;` the name `a` appears twice and means two different things. On the right it means "the value stored in `a`" (10, say). On the left it means "the object `a` itself", the place the result goes. C has a precise vocabulary for this difference, and it explains a family of compiler errors ("lvalue required as left operand of assignment"), the meaning of `*p++`, and why `i = i++` has no defined result.' },
    { t: 'p', text: 'This lesson assumes [[assignment]], [[inc-dec]] and [[pointer-basics]]. The **lvalue lab** on several pages lets you type an expression over `a`, `i`, `c`, `arr` and `p` and see whether it is valid, which object it designates or changes, and what value it produces.' },

    /* ───────────────────────── lvalues ───────────────────────── */
    { t: 'h', slug: 'lvalues-and-objects', text: 'Objects, lvalues and modifiable lvalues', id: 'lvalue-basics' },
    { t: 'p', text: 'An **object** is a region of memory that holds a value: a variable, an array element, a structure member, a block from `malloc`. An **lvalue** is an *expression* that designates an object (C17 6.3.2.1). The name comes from "left value": historically, what may stand on the left of `=`. Today the definition is about designating an object, and some lvalues may not be assigned to.' },
    { t: 'table', head: ['Expression', 'Lvalue?', 'Designates / produces'], rows: [
      ['`a`', 'yes', 'the object `a`'],
      ['`*p`', 'yes', 'the object `p` points to'],
      ['`arr[2]`, `*(arr + 2)`', 'yes', 'element 2 of `arr`'],
      ['`s.x`, `p->x`', 'yes', 'a member'],
      ['`(a)`', 'yes', 'parentheses do not change anything'],
      ['`(struct Point){1, 2}`', 'yes', 'an unnamed object ([[compound-literals]])'],
      ['`"text"`', 'yes', 'a `char` array, but modifying it is undefined behaviour ([[string-literals]])'],
      ['`10`, `\'A\'`', 'no', 'a value'],
      ['`a + 1`, `-a`, `a * 2`', 'no', 'a computed value; no object holds it'],
      ['`a++`, `++a`, `a--`, `--a`', 'no', 'a value (old or new); in C, unlike C++, not even `++a`'],
      ['`a = 5`, `a += 2`', 'no', 'the value stored'],
      ['`(int)a`, `a > 0`, `f()`, `x ? a : b`, `(x, a)`', 'no', 'values'],
      ['`&a`', 'no', 'a pointer value (the address)'],
    ] },
    { t: 'sub', text: 'Modifiable lvalues' },
    { t: 'p', text: 'An lvalue may designate an object that must not be changed through it. A **modifiable lvalue** is one that is not an array, not `const`-qualified, not of incomplete type, and (for structures and unions) has no `const` member. Only modifiable lvalues may appear on the left of `=`, `+=` and the other assignments, or as the operand of `++` and `--`.' },
    { t: 'table', head: ['Requirement', 'Operators', 'Breaking it'], rows: [
      ['an lvalue', '`&x`', '`&(a + 1)`: there is nothing to take the address of'],
      ['a modifiable lvalue', '`x = …`, `x += …`, `x++`, `++x`, `x--`, `--x`', '`10 = a`, `(a + 1) = 20`, `arr = p`, `c = 5` with `const int c`, `a++ = 3`'],
      ['any value', 'everything else: `+`, `*` (on a pointer), `==`, function arguments…', 'lvalues are converted to values first (next page)'],
    ] },
    { t: 'sub', text: 'Object identity: two names for one object' },
    { t: 'p', text: 'Different lvalues can designate the same object. After `int *p = &a;`, both `a` and `*p` designate the object `a`; after `int *q = arr + 1;`, `arr[1]`, `*q` and `q[0]` are three spellings of one element. A store through one is seen through all the others, because there is only one object. This is what makes passing pointers to functions work ([[pointer-params]]), and also what makes some expressions undefined, as the last page shows.' },
    { t: 'example', id: 'lvalues-identity-1', title: 'One object, several lvalues', explain: '`a` and `*p` designate the same `int`: storing 30 through `*p` changes `a`. `arr[1]`, `*q` and `q[0]` all designate element 1. `&a == p` compares addresses: equal, because `p` holds the address of `a`. The expression `a + 1` is not an lvalue: storing into it would be meaningless, because no object holds the value 31.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 10;
    int *p = &a;
    int arr[3] = {1, 2, 3};
    int *q = arr + 1;

    a = 20;                 /* a designates the object */
    *p = 30;                /* *p designates the same object */
    printf("a = %d, *p = %d, &a == p: %d\\n", a, *p, &a == p);

    *q = 50;                /* changes arr[1] */
    q[0] += 5;              /* the same element again */
    printf("arr[1] = %d, *q = %d\\n", arr[1], *q);

    int b = a + 1;          /* a + 1 is only a value: read here, never stored into */
    printf("b = %d\\n", b);
    return 0;
}
` },
    { t: 'visual', name: 'lvalueLab', preset: 'modifiable' },

    /* ───────────────────────── ten expressions ───────────────────────── */
    { t: 'h', slug: 'which-expressions-are-valid', text: 'Ten expressions, classified' },
    { t: 'p', text: 'With `int a = 10; int *p = &a;` here is each expression from the start of the lesson: whether it is allowed, which object it modifies, and the value the expression itself produces. "Value" is what you would get by using the expression inside a larger one, for example `printf("%d", expr)`.' },
    { t: 'table', head: ['Expression', 'Verdict', 'Object modified', 'Value of the expression'], rows: [
      ['`a = 20`', 'valid', '`a` becomes 20', '20 (not an lvalue)'],
      ['`*p = 30`', 'valid', '`a` (through `p`) becomes 30', '30'],
      ['`10 = a`', '**constraint violation**', '–', 'does not compile: `10` is not an lvalue'],
      ['`(a + 1) = 20`', '**constraint violation**', '–', 'does not compile: `a + 1` is a value, not an object'],
      ['`++a`', 'valid', '`a` grows by 1', 'the **new** value'],
      ['`a++`', 'valid', '`a` grows by 1', 'the **old** value'],
      ['`*p++`', 'valid', '`p` moves to the next `int`', '`*p` before the move: the object `p` pointed to (an lvalue)'],
      ['`(*p)++`', 'valid', 'the object `p` points to (`a`) grows by 1', 'its old value'],
      ['`++*p`', 'valid', 'the object `p` points to grows by 1', 'its new value'],
      ['`*++p`', '**undefined** here', '`p` moves past `a`', '`*` then designates no object: `a` is a single `int`, so `&a + 1` may be computed but never dereferenced. With `p` pointing into an array it is valid'],
    ] },
    { t: 'p', text: 'Three different outcomes appear in this table, and they must not be confused. A **valid** expression has a result defined by C. A **constraint violation** is a rule the compiler is required to diagnose: the program is rejected (gcc gives an error, or for a few rules only a warning; never ignore those). **Undefined behaviour** compiles, but C places no requirement on what happens when it runs; see [[lesson:behavior]].' },
    { t: 'example', id: 'lvalues-ten-1', title: 'The valid ones, one at a time', explain: 'Each line prints the value of the expression and then the state of the objects. `a++` yields 31, the old value, while `a` becomes 32. `*p++` yields the element `p` pointed to (`arr[0]`, 1) and leaves `p` at `arr[1]`. `(*p)++` and `++*p` both change `arr[1]` (from 2 to 3, then to 4) and leave `p` where it is; they differ only in the value they yield (old 2, new 4). `*++p` moves `p` to `arr[2]` first and then yields 3. For the pointer forms `p` points into `arr`, so every pointer stays inside the array.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 10;
    int *p = &a;

    int r = (a = 20);
    printf("a = 20    -> %d, a = %d\\n", r, a);
    r = (*p = 30);
    printf("*p = 30   -> %d, a = %d\\n", r, a);
    printf("++a       -> %d\\n", ++a);
    printf("a++       -> %d\\n", a++);
    printf("after: a = %d\\n\\n", a);

    int arr[3] = {1, 2, 3};
    p = arr;
    int v = *p++;
    printf("*p++      -> %d, p now at arr[%td]\\n", v, p - arr);
    v = (*p)++;
    printf("(*p)++    -> %d, arr[1] = %d\\n", v, arr[1]);
    v = ++*p;
    printf("++*p      -> %d, arr[1] = %d\\n", v, arr[1]);
    v = *++p;
    printf("*++p      -> %d, p now at arr[%td]\\n", v, p - arr);
    return 0;
}
`, tryThis: ['Why is each assignment stored in `r` first instead of being written as a `printf` argument next to `a`? (Writing `printf("%d %d", a = 20, a)` modifies `a` and reads it in unsequenced arguments: undefined behaviour, see the last page.)'] },
    { t: 'p', text: 'The two constraint violations, and three more, do not compile at all. This is gcc\'s real report:' },
    { t: 'tool', id: 'lvalues-tool-required', tool: 'warnings', title: 'lvalue required',
      explain: 'Every line breaks a rule about lvalues, and gcc rejects the program. `10` and `a + 1` are values with no object behind them; `a++` is a value too. `arr` is an lvalue but an array is not modifiable, and `c` is `const`. `&(a + 1)` asks for the address of something that has none.',
      code: `int main(void)
{
    int a = 10;
    const int c = 5;
    int arr[3] = {1, 2, 3};
    int *p = &a;

    10 = a;
    (a + 1) = 20;
    a++ = 3;
    arr = p;
    c = 6;
    p = &(a + 1);
    return 0;
}
` },
    { t: 'visual', name: 'lvalueLab', preset: 'list' },

    /* ───────────────────────── lvalue conversion ───────────────────────── */
    { t: 'h', slug: 'lvalue-conversion', text: 'Lvalue conversion and array-to-pointer conversion', id: 'lvalue-conversion' },
    { t: 'p', text: 'When an lvalue is used where a **value** is needed, the object is read: this is called **lvalue conversion** (C17 6.3.2.1p2). In `b = a + 1`, `a` is converted: its value is loaded and the result is no longer an lvalue. Lvalue conversion is what [[reading-a-variable]] called a load.' },
    { t: 'p', text: 'It happens everywhere **except** in these operand positions, where the object itself is what matters:' },
    { t: 'list', items: [
      'the operand of `sizeof` and `_Alignof` (nothing is read: `sizeof a` only needs the type),',
      'the operand of unary `&` (the address is taken, the value is not read),',
      'the operand of `++` and `--`, and the left operand of `=` and the compound assignments (they read and write the object themselves),',
      'the left operand of `.` (`s.x` selects a member of the object `s`).',
    ] },
    { t: 'p', text: 'Lvalue conversion also **drops qualifiers**: reading a `const int` gives a plain `int` value. The constness belongs to the object, not to the number read from it.' },
    { t: 'sub', text: 'Array-to-pointer conversion' },
    { t: 'p', text: 'An array cannot be loaded as a value. Instead, an expression of array type is converted to a **pointer to its first element** ([[pointers-arrays]]), except when it is the operand of `sizeof`, of `&`, or a string literal initializing a `char` array. That is why `arr + 1` is a pointer, why `arr` cannot be assigned to (the converted value is not an lvalue, and the array itself is not modifiable), and why an array parameter is really a pointer ([[arrays-functions]]).' },
    { t: 'example', id: 'lvalues-conversion-1', title: 'What type does an expression have after conversion?', explain: '`_Generic` chooses by the type of its controlling expression **after** lvalue conversion. `c` is a `const int` object, but its value is a plain `int`. `arr` becomes `int *` (decay), while `&arr` keeps the whole array: a pointer to `int[3]`. `add` (a function, next page) becomes a pointer to the function, the same type as `&add`. `sizeof arr` is 12 because `sizeof` is one of the exceptions; `sizeof (arr + 0)` measures a pointer: 8 bytes on x86-64.',
      code: `#include <stdio.h>

#define TYPE(x) _Generic((x),                  \\
    int: "int", const int: "const int",        \\
    int *: "int *", int (*)[3]: "int (*)[3]",  \\
    int (*)(int, int): "int (*)(int, int)",    \\
    default: "other")

static int add(int a, int b) { return a + b; }

int main(void)
{
    const int c = 5;
    int arr[3] = {1, 2, 3};

    printf("c    : %s\\n", TYPE(c));
    printf("arr  : %s\\n", TYPE(arr));
    printf("&arr : %s\\n", TYPE(&arr));
    printf("add  : %s\\n", TYPE(add));
    printf("&add : %s\\n", TYPE(&add));
    printf("sizeof arr = %zu, sizeof (arr + 0) = %zu\\n", sizeof arr, sizeof (arr + 0));
    return 0;
}
` },

    /* ───────────────────────── function to pointer ───────────────────────── */
    { t: 'h', slug: 'function-to-pointer-conversion', text: 'Function designators and function-to-pointer conversion', id: 'function-to-pointer' },
    { t: 'p', text: 'The name of a function, such as `add`, is a **function designator**: an expression of function type. A function is not an object, so it is not an lvalue and cannot be assigned or read. Like an array, it is converted in almost every expression, here to a **pointer to the function** (C17 6.3.2.1p4). The exceptions are `sizeof` (a constraint violation for a function) and `&` (which produces the same pointer explicitly).' },
    { t: 'p', text: 'The call operator `( )` actually takes a pointer to a function. `add(2, 3)` works because `add` is converted first. This gives some surprising but valid spellings:' },
    { t: 'table', head: ['Expression', 'What happens'], rows: [
      ['`add(2, 3)`', '`add` → pointer, then call'],
      ['`(&add)(2, 3)`', '`&add` is already the pointer'],
      ['`(*add)(2, 3)`', '`add` → pointer, `*` gives the function back, which converts to a pointer again'],
      ['`(**add)(2, 3)`', 'the same, twice: any number of `*` works'],
      ['`f(2, 3)`, `(*f)(2, 3)` with `int (*f)(int, int) = add;`', 'calls through a pointer variable: the two forms are equivalent'],
    ] },
    { t: 'example', id: 'lvalues-function-1', title: 'Every spelling calls the same function', explain: 'All six calls go through the same pointer value and print 5. `f` is a pointer object (an lvalue, so it can be reassigned), initialized from `add` by function-to-pointer conversion; `&add` would give the same value. Function pointers are the subject of their own lesson: [[function-pointer-basics]].',
      code: `#include <stdio.h>

static int add(int a, int b)
{
    return a + b;
}

int main(void)
{
    int (*f)(int, int) = add;      /* add converts to a pointer */

    printf("%d %d %d %d\\n", add(2, 3), (&add)(2, 3), (*add)(2, 3), (**add)(2, 3));
    printf("%d %d\\n", f(2, 3), (*f)(2, 3));
    printf("f == &add: %d\\n", f == &add);
    return 0;
}
` },

    /* ───────────────────────── *p++ family ───────────────────────── */
    { t: 'h', slug: 'pointer-increment-expressions', text: '*p++, (*p)++, ++*p and *++p' },
    { t: 'p', text: 'These four expressions appear in almost every loop that walks through an array or a string ([[pointer-arithmetic]]). They follow from two facts: postfix `++` binds tighter than unary `*`, and prefix operators apply right to left ([[precedence]]).' },
    { t: 'table', head: ['Expression', 'Grouping', 'Changes', 'Designates or yields'], rows: [
      ['`*p++`', '`*(p++)`', '`p` (moves to the next element)', 'the element `p` pointed to **before** the move (an lvalue)'],
      ['`(*p)++`', '`(*p)++`', 'the element `*p`', 'the element\'s old value'],
      ['`++*p`', '`++(*p)`', 'the element `*p`', 'the element\'s new value'],
      ['`*++p`', '`*(++p)`', '`p` (moves first)', 'the **next** element (an lvalue)'],
    ] },
    { t: 'p', text: 'Because `*p++` is an lvalue, it can be assigned to: `*dst++ = *src++;` copies one element and moves both pointers. This is the heart of the classic string copy loop `while ((*dst++ = *src++) != \'\\0\') ;`, which is valid because each statement modifies `dst` and `src` once and the elements they designate are different objects.' },
    { t: 'visual', name: 'lvalueLab', preset: 'pointer' },
    { t: 'example', id: 'lvalues-pointer-1', title: 'Walking an array with *p++', explain: '`sum += *p++` reads the current element and moves `p` in one expression; the loop stops when `p` reaches `end`, the address one past the last element (a valid pointer that is never dereferenced). The second loop uses `*dst++ = *src++` to copy: each assignment stores into the element `dst` pointed to and then both pointers move on.',
      code: `#include <stdio.h>

int main(void)
{
    int v[5] = {3, 1, 4, 1, 5};
    int copy[5];

    int sum = 0;
    const int *p = v, *end = v + 5;
    while (p != end)
        sum += *p++;
    printf("sum = %d\\n", sum);

    int *dst = copy;
    const int *src = v;
    while (src != end)
        *dst++ = *src++;
    for (int i = 0; i < 5; i++)
        printf("%d ", copy[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Replace `sum += *p++` with `sum += (*p)++` and predict what happens (hint: `p` never moves, and `p` is a pointer to `const`).'] },

    /* ───────────────────────── default argument promotions ───────────────────────── */
    { t: 'h', slug: 'default-argument-promotions', text: 'Default argument promotions', id: 'default-argument-promotions' },
    { t: 'p', text: 'When a function has a prototype, each argument is converted to its parameter\'s type, as if by assignment. But two kinds of argument have no parameter type to convert to: the arguments matched by `...` in a variadic function such as `printf` ([[lesson:variadic]]), and every argument of a function called without a prototype. For these, C applies the **default argument promotions** (C17 6.5.2.2p6):' },
    { t: 'table', head: ['Argument type', 'Is passed as'], rows: [
      ['`_Bool`, `char`, `signed char`, `unsigned char`, `short`, `unsigned short`', '`int` (or `unsigned int` if `int` cannot hold every value: the integer promotions, [[integer-promotion]])'],
      ['`float`', '`double`'],
      ['`int`, `long`, `double`, pointers, structures …', 'unchanged'],
    ] },
    { t: 'p', text: 'This explains several `printf` facts: `%d` prints a `char` or `short` (it receives an `int`), `%f` prints both `float` and `double` (a `float` arrives as a `double`), and `%c` takes an `int`. It also means a variadic function must read a promoted type: `va_arg(ap, char)` or `va_arg(ap, float)` is undefined behaviour, because no `char` or `float` was ever passed.' },
    { t: 'example', id: 'lvalues-promotion-1', title: 'What a variadic function really receives', explain: 'The caller passes a `char`, a `short`, a `_Bool` and a `float`. Because they match `...`, they are promoted: the first three arrive as `int`, the `float` as `double`. `show` therefore reads them with `va_arg(ap, int)` and `va_arg(ap, double)`. The kinds string tells it which to use, the same way the format string guides `printf`.',
      code: `#include <stdarg.h>
#include <stdio.h>

/* kinds: one letter per extra argument: i = int, d = double */
static void show(const char *kinds, ...)
{
    va_list ap;
    va_start(ap, kinds);
    for (const char *k = kinds; *k != '\\0'; k++) {
        if (*k == 'i')
            printf("int    %d\\n", va_arg(ap, int));
        else
            printf("double %g\\n", va_arg(ap, double));
    }
    va_end(ap);
}

int main(void)
{
    char c = 'A';
    short s = -3;
    _Bool b = 1;
    float f = 2.5f;
    show("iiid", c, s, b, f);      /* char, short, _Bool -> int; float -> double */
    printf("%c %d %f\\n", c, s, f);   /* the same promotions make these work */
    return 0;
}
` },
    { t: 'note', tone: 'warn', title: 'Functions without prototypes', text: 'In C17, `int f();` declares a function **without** a prototype: the empty parentheses mean "parameters not specified", not "no parameters". Calls to it get the default argument promotions and no checking at all; a wrong argument is undefined behaviour. Always write `int f(void);` for no parameters ([[void-params]]). C23 finally makes `()` mean `(void)`.' },

    /* ───────────────────────── side effects and sequencing ───────────────────────── */
    { t: 'h', slug: 'side-effects-and-sequencing', text: 'Side effects, sequencing and evaluation order', id: 'sequencing' },
    { t: 'p', text: 'Evaluating an expression can do two kinds of things. A **value computation** works out a value (`a + 1`, reading `a`). A **side effect** changes the state of the program: storing into an object (`=`, `++`, `--`, compound assignment), or calling a function that does so or performs input/output. [[expressions-evaluation]] introduced these; here are the exact rules.' },
    { t: 'table', head: ['Term', 'Meaning', 'Example'], rows: [
      ['**sequenced before**', 'A is complete before B starts', 'the left operand of `,`, `&&`, `\\|\\|` and `?` before the rest'],
      ['**unsequenced**', 'no order at all: A and B may even overlap', 'the two operands of `+`; the arguments of a call'],
      ['**indeterminately sequenced**', 'one before the other, but which is unspecified', 'two function calls in one expression: `f() + g()`'],
      ['**sequence point**', 'a point where everything before is complete', 'the end of a full expression (`;`), `,` `&&` `\\|\\|` `?`, just before a function is called (after its arguments)'],
    ] },
    { t: 'p', text: 'The central rule (C17 6.5p2) is about one scalar object: **if a side effect on it is unsequenced relative to another side effect on the same object, or to a value computation that uses its value, the behaviour is undefined.** The one exception is the read that computes the value being stored: `i = i + 1` reads `i` to compute what is written, which is fine.' },
    { t: 'table', head: ['Expression', 'Verdict', 'Why'], rows: [
      ['`i = i++;`', '**undefined**', '`i` is modified twice: by `++` and by `=`'],
      ['`n = i++ + i++;`', '**undefined**', 'two unsequenced modifications of `i`'],
      ['`a[i] = i++;`', '**undefined**', '`i` is read to choose the element and modified by `++`, unsequenced'],
      ['`x = ++i + i;`', '**undefined**', 'the second `i` is read, unsequenced with the increment'],
      ['`i = i + 1;`', 'defined', 'the read computes the value stored'],
      ['`i++; i++;`', 'defined', 'two full expressions: a sequence point between them'],
      ['`i++, i++`', 'defined', 'the comma operator is a sequence point'],
      ['`a[i] = i + 1; i++;`', 'defined', 'the intended meaning, written in two statements'],
      ['`*p++ = *q++;`', 'defined', 'different objects: `p`, `q` and the two elements'],
      ['`i++ && i++`', 'defined', '`&&` is a sequence point'],
    ] },
    { t: 'p', text: 'Undefined means exactly that: there is no "real" result hidden behind it. Different compilers, versions or optimisation levels give different answers, and the compiler may assume the situation never occurs. gcc warns about the cases it can see by name with `-Wall` (`-Wsequence-point`):' },
    { t: 'tool', id: 'lvalues-tool-sequence', tool: 'warnings', title: 'gcc flags unsequenced modifications',
      explain: 'Each warning points at one of the undefined expressions; the defined line `a[i] = i + 1;` gets no warning. The warning says "may be" because gcc cannot always know whether two lvalues designate the same object: through pointers (`*p = a++` with `p == &a`) it usually stays silent, so the rule matters even without a warning.',
      code: `int main(void)
{
    int i = 1, n, a[8] = {0};
    i = i++;
    n = i++ + i++;
    a[i] = i++;
    a[i] = i + 1;
    return n + a[0];
}
` },
    { t: 'visual', name: 'lvalueLab', preset: 'sequencing' },
    { t: 'sub', text: 'Unspecified order of evaluation' },
    { t: 'p', text: 'Even without undefined behaviour, C does not say in which order the operands of most operators, or the arguments of a call, are evaluated. When they have no side effects that matter, the order is invisible. When they do, the result is **unspecified**: one of the possible orders is used, but you cannot know which.' },
    { t: 'code', code: `int f(void) { printf("f "); return 1; }
int g(void) { printf("g "); return 2; }

int x = f() + g();                    /* prints "f g " or "g f ": unspecified; x is 3 either way */
printf("%d %d\\n", next(), next());   /* which call happens first is unspecified */` },
    { t: 'p', text: 'The fix is always the same: if order matters, put the steps in separate statements (`int a = f(); int b = g(); x = a + b;`). The ordered operators `&&`, `||`, `?:` and `,` are the only ones whose left operand is guaranteed to be evaluated first ([[logical-operators]]). More examples of each behaviour category, and how to tell them apart, are in [[unsequenced-modifications]].' },
    { t: 'note', tone: 'info', title: 'Integer constant expressions', text: 'Expressions the compiler must evaluate itself, such as array sizes and `case` labels, follow stricter rules: no side effects, no variables. They are covered with initializers in [[constant-expressions]].' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'lvalues-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is compiled with `gcc -std=c17 -Wall -Wextra`, run on several inputs and compared with a reference solution.' },
    { t: 'exercise', id: 'lvalues-ex-copy-loop', kind: 'complete', level: 'easy', title: 'Copy with *dst++ = *src++',
      task: 'The program reads up to 10 integers, ending with 0, into `in` (the 0 is stored too). Complete `copy_until_zero` so that it copies the elements from `src` to `dst` **up to and including the 0**, using one loop whose body is `*dst++ = *src++` (or a `while` condition built from it). `main` then prints the copy. For `4 8 15 0` it prints `4 8 15 0`.',
      starter: `#include <stdio.h>

static void copy_until_zero(int *dst, const int *src)
{
    /* TODO: copy elements, including the final 0 */
    (void)dst;
    (void)src;
}

int main(void)
{
    int in[11], out[11] = {0};
    int n = 0;
    while (n < 10 && scanf("%d", &in[n]) == 1 && in[n] != 0)
        n++;
    in[n] = 0;
    copy_until_zero(out, in);
    for (int i = 0; i <= n; i++)
        printf(i ? " %d" : "%d", out[i]);
    printf("\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>

static void copy_until_zero(int *dst, const int *src)
{
    while ((*dst++ = *src++) != 0)
        ;
}

int main(void)
{
    int in[11], out[11] = {0};
    int n = 0;
    while (n < 10 && scanf("%d", &in[n]) == 1 && in[n] != 0)
        n++;
    in[n] = 0;
    copy_until_zero(out, in);
    for (int i = 0; i <= n; i++)
        printf(i ? " %d" : "%d", out[i]);
    printf("\\n");
    return 0;
}
`,
      tests: [{ stdin: '4 8 15 0\n', label: 'three values' }, { stdin: '0\n', label: 'only the terminator' }, { stdin: '-1 -2 7 0\n', label: 'negative values' }, { stdin: '1 2 3 4 5 6 7 8 9 10 11\n', label: 'ten values' }],
      requires: [{ pattern: '\\*\\s*dst\\s*\\+\\+\\s*=\\s*\\*\\s*src\\s*\\+\\+', message: 'Use `*dst++ = *src++` to copy and move both pointers.' }],
      hints: ['`*dst++` is an lvalue: the element `dst` points to before it moves.', 'The value of an assignment is the value stored, so `(*dst++ = *src++) != 0` tests the element just copied.'],
      explain: 'Each assignment stores one element and moves both pointers; the loop ends right after the 0 has been copied. It is well defined because `dst`, `src` and the two elements are four different objects, each modified at most once per iteration.' },

    { t: 'exercise', id: 'lvalues-ex-increment-all', kind: 'fix', level: 'easy', title: 'The increment that moved the pointer',
      task: '`add_one` should add 1 to every element. The program reads up to 10 integers and prints them after the call, but the values come out unchanged (and gcc warns "value computed is not used"). Fix the loop body in `add_one`. For `1 2 3` it should print `2 3 4`.',
      starter: `#include <stdio.h>

static void add_one(int *p, int n)
{
    for (int k = 0; k < n; k++)
        *p++;
}

int main(void)
{
    int v[10], n = 0;
    while (n < 10 && scanf("%d", &v[n]) == 1)
        n++;
    add_one(v, n);
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", v[i]);
    printf("\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>

static void add_one(int *p, int n)
{
    for (int k = 0; k < n; k++) {
        (*p)++;                 /* change the element */
        p++;                    /* then move to the next one */
    }
}

int main(void)
{
    int v[10], n = 0;
    while (n < 10 && scanf("%d", &v[n]) == 1)
        n++;
    add_one(v, n);
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", v[i]);
    printf("\\n");
    return 0;
}
`,
      tests: [{ stdin: '1 2 3\n', label: 'three values' }, { stdin: '-1\n', label: 'one value' }, { stdin: '9 9 9 9\n', label: 'repeats' }, { stdin: '0 100 -50\n', label: 'mixed' }],
      noWarnings: true,
      hints: ['`*p++` groups as `*(p++)`: it moves the pointer and reads the element, and the read value is thrown away.', 'To change the element write `(*p)++` (or `++*p`), and move the pointer separately. `p[k]++` also works.'],
      explain: '`*p++` changes only `p`; its value (the element) is discarded, which is what the warning says. `(*p)++` increments the object `p` points to. Writing the two steps separately keeps the intent obvious.' },

    { t: 'exercise', id: 'lvalues-ex-unsequenced', kind: 'fix', level: 'medium', title: 'Remove the undefined expression',
      task: 'The program reads up to 8 integers and builds `prefix`, where `prefix[i]` is the sum of the first `i + 1` inputs, then prints it. `fill` uses `out[i] = total += in[i++];`, which modifies `i` and also reads it for `out[i]` with no sequence point in between: undefined behaviour (gcc warns "operation on \'i\' may be undefined"). Rewrite the loop body so that each statement modifies `i` at most once and never reads it elsewhere. For `1 2 3 4` the output is `1 3 6 10`. The program must compile without warnings.',
      starter: `#include <stdio.h>

static void fill(int *out, const int *in, int n)
{
    int total = 0;
    int i = 0;
    while (i < n)
        out[i] = total += in[i++];
}

int main(void)
{
    int in[8], prefix[8] = {0}, n = 0;
    while (n < 8 && scanf("%d", &in[n]) == 1)
        n++;
    fill(prefix, in, n);
    for (int k = 0; k < n; k++)
        printf(k ? " %d" : "%d", prefix[k]);
    printf("\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>

static void fill(int *out, const int *in, int n)
{
    int total = 0;
    int i = 0;
    while (i < n) {
        total += in[i];
        out[i] = total;
        i++;
    }
}

int main(void)
{
    int in[8], prefix[8] = {0}, n = 0;
    while (n < 8 && scanf("%d", &in[n]) == 1)
        n++;
    fill(prefix, in, n);
    for (int k = 0; k < n; k++)
        printf(k ? " %d" : "%d", prefix[k]);
    printf("\\n");
    return 0;
}
`,
      tests: [{ stdin: '1 2 3 4\n', label: 'running sum' }, { stdin: '5\n', label: 'one value' }, { stdin: '10 -10 10 -10 10\n', label: 'alternating' }, { stdin: '0 0 7\n', label: 'zeros first' }],
      noWarnings: true,
      hints: ['Ask for each statement: which objects does it modify, and does it read any of them for another purpose?', 'Put the increment of `i` in its own statement after the element has been stored (or use a `for` loop).'],
      explain: 'Splitting the work into `total += in[i]; out[i] = total; i++;` makes the order explicit: the sequence point at each `;` completes the side effect before the next statement reads `i`. With the original line, gcc may store into `out[0]` or `out[1]` for the first element: there is no correct answer to rely on.' },

    { t: 'exercise', id: 'lvalues-ex-incdec', kind: 'write', level: 'medium', title: 'Write ++x and x++ as functions',
      task: 'Write two functions that do what the operators do to an `int` object, given a pointer to it:\n\n- `int pre_increment(int *x)`: adds 1 to `*x` and returns the **new** value (like `++x`);\n- `int post_increment(int *x)`: adds 1 to `*x` and returns the **old** value (like `x++`).\n\n`main` reads an integer `n` and prints, on separate lines, the result of `post_increment(&n)` and then `n`, then the result of `pre_increment(&n)` and then `n`. For `5`:\n\n```\npost: 5, n = 6\npre: 7, n = 7\n```',
      starter: `#include <stdio.h>

int pre_increment(int *x)
{
    (void)x;
    return 0;       /* TODO */
}

int post_increment(int *x)
{
    (void)x;
    return 0;       /* TODO */
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    int r = post_increment(&n);
    printf("post: %d, n = %d\\n", r, n);
    r = pre_increment(&n);
    printf("pre: %d, n = %d\\n", r, n);
    return 0;
}
`,
      solution: `#include <stdio.h>

int pre_increment(int *x)
{
    *x = *x + 1;
    return *x;          /* the new value */
}

int post_increment(int *x)
{
    int old = *x;
    *x = old + 1;
    return old;         /* the value before the change */
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    int r = post_increment(&n);
    printf("post: %d, n = %d\\n", r, n);
    r = pre_increment(&n);
    printf("pre: %d, n = %d\\n", r, n);
    return 0;
}
`,
      tests: [{ stdin: '5\n', label: 'positive' }, { stdin: '-1\n', label: 'through zero' }, { stdin: '0\n', label: 'zero' }, { stdin: '41\n', label: 'larger' }],
      harness: `#include <stdio.h>
int pre_increment(int *x);
int post_increment(int *x);
int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) return 1;
    int a = n, b = n;
    int r1 = post_increment(&a);
    int r2 = pre_increment(&b);
    printf("%d %d %d %d\\n", r1, a, r2, b);
    return 0;
}
`,
      hints: ['The parameter is a pointer, so `*x` is an lvalue that designates the caller\'s `n`.', 'For the postfix version, save the old value in a local variable before changing `*x`.'],
      explain: 'Both functions change the caller\'s object through `*x`; they differ only in the value returned, exactly like the operators. Neither result is an lvalue: a function call returns a value. That is also why, in C, `++x = 5` is invalid.' },

    { t: 'quiz', id: 'lvalues-quiz', title: 'Lvalues and expressions: assessment', questions: [
      { q: 'Which expression is a modifiable lvalue, given `int a; const int c = 1; int arr[3]; int *p = arr;`?',
        options: ['`*(p + 1)`', '`arr`', '`c`', '`a + 0`'], answer: 0,
        why: '`*(p + 1)` designates `arr[1]`, an ordinary `int` object. `arr` is an lvalue of array type (not modifiable), `c` is `const`, and `a + 0` is only a value.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int v[3] = {10, 20, 30};
    int *p = v;
    int x = *p++;
    int y = (*p)++;
    int z = ++*p;
    printf("%d %d %d %d\\n", x, y, z, v[1]);
    return 0;
}
`,
        options: ['10 20 22 22', '10 21 22 22', '10 20 21 21', '11 20 22 22'], answer: 0,
        why: '`*p++` yields `v[0]` (10) and moves `p` to `v[1]`. `(*p)++` yields 20 and makes `v[1]` 21. `++*p` makes `v[1]` 22 and yields 22.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int a = 5;
    int *p = &a;
    int b = (*p)++ + 1;
    printf("%d %d\\n", a, b);
    return 0;
}
`,
        options: ['6 6', '6 7', '5 6', '5 7'], answer: 0,
        why: '`(*p)++` yields the old value 5 and increments the object `a` to 6; `b` is 5 + 1 = 6. Only one object (`a`) is modified, so it is well defined.' },
      { q: 'Why is `(a + 1) = 20;` rejected?',
        options: ['`a + 1` is not an lvalue: it designates no object, so there is nowhere to store 20', 'Assignment needs a variable name on the left, never an expression', 'Parentheses make any expression read-only', 'It is valid C but gcc refuses it'], answer: 0,
        why: 'The left operand of `=` must be a modifiable lvalue. `*p` and `arr[i]` are expressions too, but they designate objects; `a + 1` is just a computed value.' },
      { q: 'Which expression has undefined behaviour?',
        options: ['`a[i] = i++;`', '`a[i] = i + 1;`', '`i++, a[i] = 0;`', '`*p++ = *q++;`'], answer: 0,
        why: 'In `a[i] = i++` the `i` used for the subscript is read for a purpose other than computing the value stored into `i`, unsequenced with the increment. The comma is a sequence point, and in `*p++ = *q++` every modified object is different.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int arr[4] = {1, 2, 3, 4};
    printf("%zu %zu\\n", sizeof arr, sizeof (arr + 1));
    return 0;
}
`,
        options: ['16 8', '16 16', '8 8', '4 8'], answer: 0,
        why: '`sizeof` is an exception to array-to-pointer conversion, so `sizeof arr` is the whole array: 4 × 4 = 16 bytes. In `arr + 1` the array has already decayed to `int *`, 8 bytes on x86-64.' },
      { q: 'A variadic function receives a `float` argument through `...`. How must it read it?',
        options: ['`va_arg(ap, double)`: the float was promoted to double', '`va_arg(ap, float)`', '`va_arg(ap, int)`', 'It cannot receive floats at all'], answer: 0,
        why: 'The default argument promotions turn `float` into `double` (and `char`, `short`, `_Bool` into `int`) for arguments matched by `...`. Reading a type that was never passed is undefined behaviour.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int i = 1;
    int a = (i++, i++, i);
    printf("%d %d\\n", a, i);
    return 0;
}
`,
        options: ['3 3', '2 3', '1 3', '3 2'], answer: 0,
        why: 'Each comma is a sequence point, so the two increments happen one after the other: `i` becomes 2, then 3, and the last operand `i` gives 3. Well defined, unlike `i++ + i++`.' },
      { q: '`int x = f() + g();` where both functions print their name. What is guaranteed?',
        options: ['`x` is the sum, but whether `f` or `g` prints first is unspecified', '`f` always prints first: operands are evaluated left to right', '`g` always prints first: `+` is evaluated right to left', 'The program has undefined behaviour'], answer: 0,
        why: 'The two calls are indeterminately sequenced: one runs completely before the other, but C does not say which. The result is unspecified, not undefined, as long as the functions do not both modify the same object without sequencing.' },
      { q: 'With `int (*f)(int) = abs;`, which call is **not** valid?',
        options: ['`sizeof abs`', '`f(-2)`', '`(*f)(-2)`', '`(**f)(-2)`'], answer: 0,
        why: 'Calling through `f`, `*f` or `**f` all work: a function designator converts back to a pointer each time. `sizeof` cannot be applied to a function type (a constraint violation); `sizeof f` would measure the pointer.' },
    ] },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'TextCursorInput', title: 'Pointer loops in libraries', text: 'String and buffer routines are written with `*dst++ = *src++` and `while (*p++ != c)`. Reading them fluently means knowing exactly what each of the four `*`/`++` combinations designates.' },
      { icon: 'Bug', title: 'Reading compiler errors', text: '"lvalue required as left operand of assignment", "assignment to expression with array type" and "assignment of read-only location" are all about lvalues; knowing the rules turns them into one-line fixes.' },
      { icon: 'ShieldCheck', title: 'Code that survives optimisation', text: 'Code with unsequenced side effects often "works" at `-O0` and breaks at `-O2` or on another compiler. Keeping one modification per object per statement avoids the whole class of bug.' },
      { icon: 'Terminal', title: 'Variadic interfaces', text: 'Logging functions, `printf` wrappers and `ioctl`-style interfaces all depend on the default argument promotions: they read `int` for small integers and `double` for `float`.' },
    ] },
  ],
};
