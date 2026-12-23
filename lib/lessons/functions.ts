import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'functions',
  group: 'Functions',
  title: 'Functions',
  icon: 'Layers',
  color: '#862e9c',
  tagline: 'Defining and calling functions, parameters and return values, prototypes, the call stack, and recursion.',
  minutes: 80,
  keyPoints: [
    'A function definition has a return type, a name, a parameter list and a body; a call evaluates the arguments, copies them into the parameters and runs the body.',
    'C passes arguments **by value**: the function gets copies, so assigning to a parameter never changes the caller\'s variable.',
    '`return expr;` ends the function and hands back a value converted to the return type. A non-void function must return a value on every path that the caller uses.',
    'A function must be declared before it is called: define it earlier in the file or write a **prototype** (`int max(int a, int b);`).',
    'Each call gets a fresh set of parameters and local variables, which disappear when the function returns; gcc keeps them in a **stack frame** (or in registers). C itself does not mention a stack. `static` locals are the exception: they live for the whole program.',
    'A recursive function calls itself. It needs a base case that stops the recursion and a recursive case that moves towards it; each pending call keeps its own locals (on gcc, its own stack frame).',
  ],
  blocks: [
    { t: 'p', text: 'A **function** is a named piece of code that performs one task. You have been using functions since your first program: `main` is a function, and `printf`, `scanf` and `sqrt` are functions from the standard library ([[standard-library]]). This lesson is about writing your own.' },
    { t: 'p', text: 'Functions let you **name** a computation (`is_prime(n)` says what it does), **reuse** it instead of copying code, **test** it on its own, and **split** a large program into parts small enough to understand. Every real C program, from a 100-line utility to the Linux kernel, is a collection of functions calling each other.' },
    { t: 'note', tone: 'info', title: 'Watching calls happen', text: 'The traces in this lesson show the **call stack**: every active call with its own parameters and variables. A new frame appears on top when a function is called and disappears when it returns.' },

    /* ───────────────────────── defining ───────────────────────── */
    { t: 'h', slug: 'defining-and-calling-a-function', text: 'Defining and calling a function', id: 'function-definition' },
    { t: 'code', code: `return_type name(parameter_list)
{
    declarations and statements
}`, caption: 'Syntax of a function definition' },
    { t: 'table', head: ['Part', 'Example', 'Meaning'], rows: [
      ['return type', '`int`, `double`, `void`', 'the type of the value the function returns; `void` means none ([[void-functions]])'],
      ['name', '`area`', 'an identifier, the same rules as variable names'],
      ['parameter list', '`(double w, double h)`', 'each parameter has a type and a name; `(void)` means no parameters ([[void-params]])'],
      ['body', '`{ return w * h; }`', 'the statements that run on each call'],
    ] },
    { t: 'p', text: 'A **call** is an expression: `area(3.0, 4.5)`. The arguments are evaluated (in an unspecified order, [[op-evaluation-order]]), converted to the parameter types, and copied into the parameters; then the body runs until a `return` or its closing brace. The call expression\'s value is the returned value.' },
    { t: 'trace', id: 'functions-trace-call', title: 'A call, step by step',
      explain: 'At line 11 `main` calls `area`: a new frame for `area` appears on the call stack with `w` and `h` set from the arguments. When `area` returns, its frame disappears and `main` continues with the result.',
      code: `#include <stdio.h>

double area(double w, double h)
{
    double a = w * h;
    return a;
}

int main(void)
{
    double room1 = area(3.0, 4.5);
    double room2 = area(2.0, 2.5);
    printf("total %.2f m2\\n", room1 + room2);
    return 0;
}` },
    { t: 'sub', text: 'What the compiler and the CPU do' },
    { t: 'p', text: 'On x86-64 Linux, gcc follows the System V calling convention: the first integer or pointer arguments go in the registers `rdi`, `rsi`, `rdx`, `rcx`, `r8`, `r9`, the first floating-point arguments in `xmm0` to `xmm7`, and the result comes back in `rax` or `xmm0`. The `call` instruction pushes the return address and jumps; `ret` pops it and jumps back. The function\'s locals live in its stack frame. None of this is part of C itself; it is how this platform implements it, and it is what the call-stack panel visualises.' },

    /* ───────────────────────── params ───────────────────────── */
    { t: 'h', slug: 'parameters-and-pass-by-value', text: 'Parameters, arguments and pass by value', id: 'pass-by-value' },
    { t: 'p', text: 'A **parameter** is the variable in the function definition (`w`); an **argument** is the value given in the call (`3.0`). C copies each argument into its parameter: the parameter is a new, separate variable that starts with the argument\'s value. So a function cannot change the caller\'s variables through its parameters.' },
    { t: 'trace', id: 'functions-trace-value', title: 'A copy, not the original',
      explain: '`try_to_double` doubles its own `n`, a copy. Back in `main`, `x` is still 5. Changing a caller\'s variable needs its address, which the Pointers lesson covers (this is why `scanf` needs `&x`).',
      code: `#include <stdio.h>

void try_to_double(int n)
{
    n = n * 2;
    printf("inside:  n = %d\\n", n);
}

int main(void)
{
    int x = 5;
    try_to_double(x);
    printf("outside: x = %d\\n", x);
    return 0;
}` },
    { t: 'p', text: 'Arguments are converted to the parameter types as if by assignment, which is why the prototype matters: with `double half(double)`, the call `half(7)` passes 7.0 ([[declaration-vs-definition]] shows what goes wrong without one).' },
    { t: 'exercise', id: 'functions-ex-max', kind: 'complete', title: 'Write the body',
      task: 'Complete `max3` so it returns the largest of its three arguments. `main` reads three numbers and prints `max = N`.',
      starter: `#include <stdio.h>

int max3(int a, int b, int c)
{
    /* TODO */
}

int main(void)
{
    int x, y, z;
    scanf("%d %d %d", &x, &y, &z);
    printf("max = %d\\n", max3(x, y, z));
    return 0;
}`,
      solution: `#include <stdio.h>

int max3(int a, int b, int c)
{
    int m = a;
    if (b > m)
        m = b;
    if (c > m)
        m = c;
    return m;
}

int main(void)
{
    int x, y, z;
    scanf("%d %d %d", &x, &y, &z);
    printf("max = %d\\n", max3(x, y, z));
    return 0;
}`,
      tests: [{ stdin: '1 2 3\n' }, { stdin: '3 2 1\n' }, { stdin: '2 3 1\n' }, { stdin: '-5 -9 -7\n' }, { stdin: '3 1 2\n' }, { stdin: '5 5 1\n', label: 'tie for the largest' },
        { stdin: '1 3 2\n2 1 3\n7 7 7\n', fn: true, label: 'max3 on other orders and equal values' },
        { stdin: '-2147483648 2147483647 0\n2147483647 -2147483648 2147483647\n', fn: true, label: 'max3 with INT_MIN and INT_MAX' }],
      harness: `#include <stdio.h>
int max3(int a, int b, int c);
int main(void)
{
    int a, b, c;
    while (scanf("%d %d %d", &a, &b, &c) == 3)
        printf("max3(%d, %d, %d) = %d\\n", a, b, c, max3(a, b, c));
    return 0;
}
`,
      hints: ['Keep the largest so far in a local variable and `return` it at the end.'] },

    /* ───────────────────────── return ───────────────────────── */
    { t: 'h', slug: 'return-values', text: 'Return values', id: 'return-values' },
    { t: 'list', items: [
      '`return expression;` evaluates the expression, converts it to the return type, and ends the function at once. Code after it in that path does not run.',
      'A function may have several `return` statements, one per path; often the clearest code returns early for special cases.',
      'A `void` function uses `return;` (or just reaches its closing brace) ([[void-functions]]).',
      'If a non-void function reaches its closing brace without `return` and the caller uses the value, the behaviour is undefined. gcc warns with `-Wall` ("control reaches end of non-void function"). `main` is the exception: reaching its end returns 0 ([[exit-status]]).',
      'A function returns **one** value. To return several, return a structure, or write through pointer parameters.',
    ] },
    { t: 'example', id: 'functions-return-1', title: 'Early returns', stdin: '91\n',
      explain: '`is_prime` returns as soon as the answer is known: immediately for values below 2 and for even numbers, and at the first divisor otherwise.',
      code: `#include <stdio.h>

int is_prime(int n)
{
    if (n < 2)
        return 0;
    if (n % 2 == 0)
        return n == 2;
    for (int d = 3; d * d <= n; d += 2)
        if (n % d == 0)
            return 0;
    return 1;
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    printf("%d is %sprime\\n", n, is_prime(n) ? "" : "not ");
    for (int k = n + 1; ; k++)
        if (is_prime(k)) {
            printf("the next prime is %d\\n", k);
            break;
        }
    return 0;
}` },
    { t: 'exercise', id: 'functions-ex-missing-return', kind: 'fix', title: 'Sometimes the grade is wrong',
      task: 'For 85 this program should print `B`, for 40 `F`, for 95 `A` and for 70 `C`. It compiles with a warning and gives wrong results for some marks. Fix the function so every path returns a value.',
      starter: `#include <stdio.h>

char grade(int mark)
{
    if (mark >= 90)
        return 'A';
    else if (mark >= 80)
        return 'B';
    else if (mark >= 60)
        return 'C';
}

int main(void)
{
    int m;
    scanf("%d", &m);
    char g = grade(m);
    printf("%c\\n", g == 'A' || g == 'B' || g == 'C' || g == 'F' ? g : '?');
    return 0;
}`,
      solution: `#include <stdio.h>

char grade(int mark)
{
    if (mark >= 90)
        return 'A';
    else if (mark >= 80)
        return 'B';
    else if (mark >= 60)
        return 'C';
    return 'F';
}

int main(void)
{
    int m;
    scanf("%d", &m);
    char g = grade(m);
    printf("%c\\n", g == 'A' || g == 'B' || g == 'C' || g == 'F' ? g : '?');
    return 0;
}`,
      tests: [{ stdin: '85\n' }, { stdin: '40\n' }, { stdin: '95\n' }, { stdin: '70\n' }, { stdin: '90\n', label: 'lowest A' }, { stdin: '80\n', label: 'lowest B' }, { stdin: '60\n', label: 'lowest C' }, { stdin: '59\n', label: 'highest F' }],
      hints: ['What does `grade` return for 40?', 'Add a final `return` for the remaining case.'],
      explain: 'Without the last `return`, the value for 40 is whatever happens to be in the return register: undefined behaviour. The `?` in `main` makes that visible instead of printing a random character.' },

    /* ───────────────────────── prototypes ───────────────────────── */
    { t: 'h', slug: 'prototypes-and-program-layout', text: 'Prototypes and program layout', id: 'prototypes' },
    { t: 'p', text: 'The compiler reads a file from top to bottom, and it must know a function\'s parameter and return types before a call ([[declaration-vs-definition]]). There are two layouts:' },
    { t: 'list', items: [
      '**Define helpers before `main`.** Simple, but forces bottom-up reading.',
      '**Declare prototypes at the top, define the functions anywhere.** A prototype is the first line of the definition followed by `;`: `double area(double w, double h);`. Parameter names are optional in a prototype but help the reader.',
    ] },
    { t: 'p', text: 'In a program split over several files, the prototypes go in a header file that every user `#include`s, and the definitions in one `.c` file; the linker connects calls to definitions ([[linking]]). The Preprocessor and multiple files lesson builds such a program.' },
    { t: 'example', id: 'functions-proto-1', title: 'Prototypes first, main next, details last', explain: 'Reading top-down: the prototypes summarise what is available, `main` shows the plan, and the details follow.',
      code: `#include <stdio.h>

double celsius_to_fahrenheit(double c);
void print_row(double c);

int main(void)
{
    printf("  C      F\\n");
    for (int c = -10; c <= 40; c += 10)
        print_row(c);
    return 0;
}

void print_row(double c)
{
    printf("%5.1f %6.1f\\n", c, celsius_to_fahrenheit(c));
}

double celsius_to_fahrenheit(double c)
{
    return c * 9.0 / 5.0 + 32.0;
}` },

    /* ───────────────────────── scope ───────────────────────── */
    { t: 'h', slug: 'local-variables-and-the-call-stack', text: 'Local variables, lifetime and the call stack', id: 'call-stack' },
    { t: 'p', text: 'Variables declared inside a function (and its parameters) are **local**: they can be used only inside that function ([[scope]]), and they exist only while the call is running (**automatic storage duration**). Each call creates a fresh set, which gcc keeps in a new **stack frame** (or in registers when optimising); when the call returns, the frame and its variables are gone.' },
    { t: 'p', text: 'So two functions can both have a variable `i` without interfering, and a local variable does not remember its value between calls. A local declared `static` is different: it is created once, before `main` starts, keeps its value between calls, and is initialised only once ([[kw:static]]).' },
    { t: 'trace', id: 'functions-trace-static', title: 'Automatic and static locals',
      explain: '`calls` is `static`: it starts at 0 once and keeps counting. `temp` is automatic: it is created anew, and set to 0, on every call. In the trace, `calls` is marked *static*: it is shown with `next_id` because only that function can use it, but it is stored outside the stack frame, which is why it survives the return.',
      code: `#include <stdio.h>

int next_id(void)
{
    static int calls = 0;
    int temp = 0;
    calls++;
    temp++;
    return calls * 100 + temp;
}

int main(void)
{
    for (int i = 0; i < 3; i++)
        printf("id %d\\n", next_id());
    return 0;
}` },
    { t: 'note', tone: 'warn', title: 'Never return the address of a local variable', text: 'After the function returns, its frame is reused by the next call, so a pointer to one of its locals points to dead storage. gcc warns: "function returns address of local variable". The Pointers lesson shows what to do instead.' },

    /* ───────────────────────── recursion ───────────────────────── */
    { t: 'h', slug: 'recursion', text: 'Recursion', id: 'recursion' },
    { t: 'p', text: 'A function that calls itself is **recursive**. It works because every call has its own frame: `fact(3)` calling `fact(2)` creates a second, independent `n`. A correct recursive function has:' },
    { t: 'list', items: [
      'a **base case** that returns without recursing (`n <= 1`), and',
      'a **recursive case** that calls itself on a smaller problem (`n - 1`), so every chain of calls reaches the base case.',
    ] },
    { t: 'trace', id: 'functions-trace-fact', title: 'fact(4): the stack grows, then unwinds',
      explain: 'Four frames of `fact` pile up, each waiting at line 7 for the result of the call above it. Once `fact(1)` returns 1, each waiting call multiplies and returns, and the stack shrinks back to `main`.',
      code: `#include <stdio.h>

long fact(int n)
{
    if (n <= 1)
        return 1;
    return n * fact(n - 1);
}

int main(void)
{
    long r = fact(4);
    printf("4! = %ld\\n", r);
    return 0;
}` },
    { t: 'sub', text: 'The cost, and stack overflow' },
    { t: 'p', text: 'Each pending call occupies stack space, and the stack is limited (8 MiB by default on Linux, much less on small embedded systems and in threads). A recursion that is too deep, or that never reaches its base case, runs out of stack: on Linux the program is killed with **SIGSEGV**, a stack overflow. With `-O2` gcc can turn some recursion, such as a call in tail position, into a loop that uses no extra stack, but C does not promise this, so do not rely on it.' },
    { t: 'p', text: 'Some recursive definitions also repeat work. The naive Fibonacci function calls itself twice per level, so computing `fib(40)` makes over 300 million calls, while a loop needs 40 additions. Use recursion where the problem is recursive by nature (trees, nested structures, divide-and-conquer sorting, the Towers of Hanoi) and a loop for simple counting.' },
    { t: 'example', id: 'functions-rec-1', title: 'Counting the calls', explain: 'A global counter records how many times `fib` is called. The number of calls grows almost as fast as the result itself.',
      code: `#include <stdio.h>

long calls = 0;

long fib(int n)
{
    calls++;
    if (n < 2)
        return n;
    return fib(n - 1) + fib(n - 2);
}

long fib_loop(int n)
{
    long a = 0, b = 1;
    for (int i = 0; i < n; i++) {
        long t = a + b;
        a = b;
        b = t;
    }
    return a;
}

int main(void)
{
    for (int n = 5; n <= 25; n += 5) {
        calls = 0;
        long r = fib(n);
        printf("fib(%2d) = %6ld: %7ld recursive calls, loop gives %ld\\n", n, r, calls, fib_loop(n));
    }
    return 0;
}` },
    { t: 'trace', id: 'functions-trace-hanoi', title: 'Towers of Hanoi with 2 discs',
      explain: 'Each call moves `n - 1` discs out of the way, moves the largest, then moves the `n - 1` discs back on top. Watch the stack depth go up to 3 and the moves appear in the output.',
      code: `#include <stdio.h>

void hanoi(int n, char from, char to, char via)
{
    if (n == 0)
        return;
    hanoi(n - 1, from, via, to);
    printf("move disc %d from %c to %c\\n", n, from, to);
    hanoi(n - 1, via, to, from);
}

int main(void)
{
    hanoi(2, 'A', 'C', 'B');
    return 0;
}` },
    { t: 'exercise', id: 'functions-ex-power', kind: 'write', title: 'A recursive power function',
      task: 'Write `long power(long base, int exp)` recursively: `power(b, 0)` is 1, and `power(b, e)` is `b * power(b, e - 1)`. `main` reads `b e` and prints `b^e = R`.',
      starter: `#include <stdio.h>

long power(long base, int exp)
{
    /* base case and recursive case */
    return 0;
}

int main(void)
{
    long b;
    int e;
    scanf("%ld %d", &b, &e);
    printf("%ld^%d = %ld\\n", b, e, power(b, e));
    return 0;
}`,
      solution: `#include <stdio.h>

long power(long base, int exp)
{
    if (exp == 0)
        return 1;
    return base * power(base, exp - 1);
}

int main(void)
{
    long b;
    int e;
    scanf("%ld %d", &b, &e);
    printf("%ld^%d = %ld\\n", b, e, power(b, e));
    return 0;
}`,
      tests: [{ stdin: '2 10\n' }, { stdin: '7 0\n' }, { stdin: '-3 3\n' }, { stdin: '10 5\n' }, { stdin: '0 0\n', label: '0^0 is 1 by the rule' }, { stdin: '0 5\n' }, { stdin: '-1 7\n' }, { stdin: '2 62\n', label: 'result needs a long' },
        { stdin: '3 4\n5 1\n-2 2\n', fn: true, label: 'power called directly' },
        { stdin: '-2 63\n1 1000\n', fn: true, label: 'LONG_MIN and a deep recursion' }],
      harness: `#include <stdio.h>
long power(long base, int exp);
int main(void)
{
    long b;
    int e;
    while (scanf("%ld %d", &b, &e) == 2)
        printf("power(%ld, %d) = %ld\\n", b, e, power(b, e));
    return 0;
}
`,
      hints: ['The base case is `exp == 0`.'] },

    /* ───────────────────────── design ───────────────────────── */
    { t: 'h', slug: 'designing-good-functions', text: 'Designing good functions', id: 'function-design' },
    { t: 'list', items: [
      '**One job per function**, and a name that says what it is: `average`, `is_valid_port`, `print_report`.',
      '**Return results rather than printing them**, so the caller decides what to do with them. Print in a separate function.',
      '**Avoid global variables** for passing data; use parameters and return values, which make the data flow visible.',
      '**Check inputs** that could be invalid and report failure through the return value (for example −1 or 0), as the standard library does.',
      '**Keep functions short.** If a function needs a comment for each block of it, each block probably wants to be a function.',
      '**`const` parameters** that are pointers tell the caller the function will not modify the data (covered with pointers).',
    ] },
    { t: 'p', text: 'Two later lessons extend what a function can be: a function can be passed to another function and called back through a pointer ([[callbacks]]), and a function can accept a variable number of arguments, like `printf` ([[stdarg-basics]]).' },
    { t: 'example', id: 'functions-design-1', title: 'Small functions, composed', stdin: '72 88 95 61 79\n',
      explain: 'Reading, computing and printing are separate. Each function can be tested and reused on its own.',
      code: `#include <stdio.h>

int read_marks(int marks[], int max)
{
    int n = 0;
    while (n < max && scanf("%d", &marks[n]) == 1)
        n++;
    return n;
}

double average(const int marks[], int n)
{
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += marks[i];
    return n > 0 ? (double)sum / n : 0.0;
}

int count_at_least(const int marks[], int n, int limit)
{
    int c = 0;
    for (int i = 0; i < n; i++)
        if (marks[i] >= limit)
            c++;
    return c;
}

int main(void)
{
    int marks[100];
    int n = read_marks(marks, 100);
    printf("%d marks, average %.1f, %d at 80 or above\\n", n, average(marks, n), count_at_least(marks, n, 80));
    return 0;
}` },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'functions-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'functions-ex-gcd', kind: 'write', title: 'Greatest common divisor',
      task: 'Write `int gcd(int a, int b)` using Euclid\'s rule: `gcd(a, 0)` is `a`, and `gcd(a, b)` is `gcd(b, a % b)`. Then write `int lcm(int a, int b)` that returns `a / gcd(a, b) * b`. `main` reads two positive numbers and prints `gcd = G, lcm = L`.',
      starter: `#include <stdio.h>

int gcd(int a, int b)
{
    /* Euclid's rule */
    return 0;
}

int lcm(int a, int b)
{
    /* use gcd */
    return 0;
}

int main(void)
{
    int a, b;
    scanf("%d %d", &a, &b);
    printf("gcd = %d, lcm = %d\\n", gcd(a, b), lcm(a, b));
    return 0;
}`,
      solution: `#include <stdio.h>

int gcd(int a, int b)
{
    if (b == 0)
        return a;
    return gcd(b, a % b);
}

int lcm(int a, int b)
{
    return a / gcd(a, b) * b;
}

int main(void)
{
    int a, b;
    scanf("%d %d", &a, &b);
    printf("gcd = %d, lcm = %d\\n", gcd(a, b), lcm(a, b));
    return 0;
}`,
      tests: [{ stdin: '12 18\n' }, { stdin: '7 13\n' }, { stdin: '100 10\n' }, { stdin: '1 1\n' }, { stdin: '18 12\n', label: 'larger number first' }, { stdin: '17 17\n', label: 'equal numbers' }, { stdin: '100000 200000\n', label: 'a * b would overflow an int' },
        { stdin: '9 0\n21 6\n', fn: true, label: 'gcd(a, 0) is a' },
        { stdin: '35 64\n48 180\n', fn: true, label: 'gcd and lcm called directly' }],
      harness: `#include <stdio.h>
int gcd(int a, int b);
int lcm(int a, int b);
int main(void)
{
    int a, b;
    while (scanf("%d %d", &a, &b) == 2)
        printf("gcd(%d, %d) = %d, lcm(%d, %d) = %d\\n", a, b, gcd(a, b), a, b, lcm(a, b));
    return 0;
}
`,
      hints: ['Both functions must be defined (or declared) before `main` calls them.', 'Dividing before multiplying in `lcm` keeps the intermediate value small.'] },
    { t: 'exercise', id: 'functions-ex-line', kind: 'modify', level: 'medium', title: 'Give the line-drawing function parameters',
      task: '`print_line` always prints 10 dashes. Change it to `void print_line(int n, char c)`, which prints `n` copies of `c` and a newline. `main` reads a width `w`: print `w` `=` signs, then `Report`, then `w` `-` signs. If `w` is less than 6 (or not a number), print `width too small` and return 1. For `8`: `========`, `Report`, `--------`.',
      starter: `#include <stdio.h>

void print_line(void)
{
    for (int i = 0; i < 10; i++)
        putchar('-');
    putchar('\\n');
}

int main(void)
{
    int w = 0;
    scanf("%d", &w);
    print_line();
    printf("Report\\n");
    print_line();
    return 0;
}`,
      solution: `#include <stdio.h>

void print_line(int n, char c)
{
    for (int i = 0; i < n; i++)
        putchar(c);
    putchar('\\n');
}

int main(void)
{
    int w = 0;
    scanf("%d", &w);
    if (w < 6) {
        printf("width too small\\n");
        return 1;
    }
    print_line(w, '=');
    printf("Report\\n");
    print_line(w, '-');
    return 0;
}`,
      tests: [{ stdin: '8\n', label: 'width 8' }, { stdin: '10\n', label: 'width 10' }, { stdin: '6\n', label: 'smallest allowed' }, { stdin: '5\n', label: 'too small' }, { stdin: 'abc\n', label: 'not a number' }],
      hints: ['Replace the `10` with the parameter `n`, and the `\'-\'` with `c`.', 'Each call passes the values for that line: `print_line(w, \'=\')`.'],
      explain: 'The parameters turn one fixed job into a reusable one: the caller decides the length and the character for each call. `w` starts at 0, so input that is not a number also counts as too small.' },
    { t: 'exercise', id: 'functions-ex-prime', kind: 'write', level: 'hard', title: 'Primes between two numbers, with helper functions',
      task: 'Write `int is_prime(int n)`, which returns 1 if `n` is prime and 0 otherwise (numbers below 2 are not prime), and `int print_primes(int lo, int hi)`, which prints every prime from `lo` to `hi` on one line separated by spaces, followed by a newline, and returns how many it printed. `main` reads `lo hi` and then prints `N primes`. If `lo > hi`, `main` prints `empty range` and returns 1 instead. For `10 30`: `11 13 17 19 23 29` and `6 primes`. When there are no primes the first line is empty.',
      starter: `#include <stdio.h>

int is_prime(int n)
{
    /* TODO */
    return 0;
}

int print_primes(int lo, int hi)
{
    /* TODO */
    return 0;
}

int main(void)
{
    int lo = 0, hi = 0;
    scanf("%d %d", &lo, &hi);
    /* TODO */
    return 0;
}`,
      solution: `#include <stdio.h>

int is_prime(int n)
{
    if (n < 2)
        return 0;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}

int print_primes(int lo, int hi)
{
    int count = 0;
    for (int n = lo; n <= hi; n++) {
        if (is_prime(n)) {
            if (count > 0)
                putchar(' ');
            printf("%d", n);
            count++;
        }
    }
    putchar('\\n');
    return count;
}

int main(void)
{
    int lo = 0, hi = 0;
    scanf("%d %d", &lo, &hi);
    if (lo > hi) {
        printf("empty range\\n");
        return 1;
    }
    int n = print_primes(lo, hi);
    printf("%d primes\\n", n);
    return 0;
}`,
      tests: [{ stdin: '10 30\n', label: 'a normal range' }, { stdin: '1 2\n', label: '1 is not prime' }, { stdin: '-10 10\n', label: 'negative start' }, { stdin: '24 28\n', label: 'no primes' }, { stdin: '97 97\n', label: 'one-number range' }, { stdin: '20 10\n', label: 'reversed range' }],
      hints: ['In `is_prime`, it is enough to try divisors `d` while `d * d <= n`.', 'Print a space before every prime except the first: a counter tells you whether one was already printed.'],
      explain: '`is_prime` answers one question and `print_primes` uses it, so each function has one job. Returning the count from `print_primes` lets `main` report it without counting again.' },
    { t: 'quiz', id: 'functions-assessment', title: 'Functions: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
void bump(int x) { x = x + 10; }
int main(void)
{
    int a = 1;
    bump(a);
    printf("%d\\n", a);
    return 0;
}`, options: ['1', '11', '10'], answer: 0, why: '`bump` changes its own copy; `a` is unchanged.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int f(int n) { return n <= 0 ? 0 : n + f(n - 1); }
int main(void) { printf("%d\\n", f(4)); return 0; }`, options: ['10', '4', '24', '0'], answer: 0, why: '4 + 3 + 2 + 1 + 0 = 10.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int counter(void) { static int n = 0; return ++n; }
int main(void)
{
    counter();
    counter();
    printf("%d\\n", counter());
    return 0;
}`, options: ['3', '1', '0'], answer: 0, why: 'A static local keeps its value between calls.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
double half(double x) { return x / 2; }
int main(void) { printf("%g\\n", half(7)); return 0; }`, options: ['3.5', '3', '0'], answer: 0, why: 'The prototype (the definition above main) converts the argument 7 to 7.0.' },
      { q: 'Which is a correct prototype for `double area(double w, double h) { … }`?', options: ['`double area(double w, double h);`', '`area(double, double);`', '`double area(w, h);`', '`double area();` followed by the body'], answer: 0, why: 'A prototype repeats the return type and the parameter types, ending with `;`.' },
      { q: 'A recursive function has no base case. What typically happens when it is called (gcc without optimisation, on Linux)?', options: ['it recurses until the stack runs out and the program crashes (stack overflow)', 'the compiler refuses it', 'it returns 0', 'it loops forever using no memory'], answer: 0, why: 'Each call adds a frame; the stack is finite, so the program is eventually killed (SIGSEGV on Linux). C itself sets no stack size; with `-O2`, gcc may turn a tail call into a loop that then runs forever instead.' },
      { q: 'Which statement about local variables is true?', options: ['each call of the function gets its own fresh copies', 'they keep their values between calls', 'other functions can read them by name', 'they are initialised to 0 automatically'], answer: 0, why: 'Automatic locals live in the call\'s frame; they start indeterminate unless initialised ([[initialization]]).' },
      { q: '`void swap(int a, int b)` exchanges `a` and `b` inside its body. After `swap(x, y);` in `main`, why are `x` and `y` unchanged?', options: ['the function received copies of the values; it swapped its own copies', 'a `void` function cannot change anything', '`swap` must return both values', 'the compiler removes the call because it has no effect'], answer: 0, why: 'C passes arguments **by value**: `a` and `b` are new local variables initialised from `x` and `y`. To change the caller\'s variables the function needs their addresses (Pointers lesson).', wrong: ['', 'A `void` function can print, change globals or change data through pointers; it just returns no value.', 'A C function returns at most one value, and the swap problem is about copies, not return values.', 'The call happens; it only changes the copies, which then disappear.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Boxes', title: 'Libraries', text: 'The C library, OpenSSL, SQLite and zlib are collections of functions with documented prototypes in header files.' },
      { icon: 'Cpu', title: 'Device drivers', text: 'A driver supplies functions such as `open`, `read`, `write` and `ioctl` that the operating system calls when a program uses the device.' },
      { icon: 'Network', title: 'Protocol stacks', text: 'Each layer is a set of functions: `ip_receive` checks a packet and calls `tcp_receive` or `udp_receive`.' },
      { icon: 'ListOrdered', title: 'Recursive algorithms', text: 'Quicksort, merge sort, parsing nested expressions and walking directory trees are naturally recursive.' },
      { icon: 'FlaskConical', title: 'Unit testing', text: 'Small functions with parameters and return values can be tested automatically, one input at a time.' },
      { icon: 'Settings', title: 'Callbacks', text: 'Libraries call functions you supply, such as the comparison function for `qsort` ([[fn:qsort]]).' },
    ] },
  ],
};
