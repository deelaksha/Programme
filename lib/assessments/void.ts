import type { Block } from '../lessons';

export const voidAssessment: Block[] = [
  { t: 'h', slug: 'void-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can write functions that return nothing, declare empty parameter lists with `(void)`, and leave a `void` function early with `return;`. Each exercise is graded by compiling and running your program and comparing its output with the expected output for every test.' },

  { t: 'exercise', id: 'asm-void-banner', kind: 'complete', level: 'easy', title: 'Complete a void function that draws a banner line',
    task: 'The function `rule` takes no arguments and returns nothing. Fill in its body so that it prints a line of exactly ten `=` characters followed by a newline. The whole program then prints:\n`==========`\n`Welcome!`\n`==========`',
    starter: `#include <stdio.h>

void rule(void)
{
    // TODO: print ==========  and a newline
}

int main(void)
{
    rule();
    printf("Welcome!\\n");
    rule();
    return 0;
}
`,
    solution: `#include <stdio.h>

void rule(void)
{
    printf("==========\\n");
}

int main(void)
{
    rule();
    printf("Welcome!\\n");
    rule();
    return 0;
}
`,
    tests: [{}, { stdin: '1', fn: true, label: 'rule() once' }, { stdin: '3', fn: true, label: 'rule() three times' }, { stdin: '0', fn: true, label: 'rule() not called' }],
    harness: `#include <stdio.h>
void rule(void);
int main(void)
{
    int n;
    if (scanf("%d", &n) != 1) return 2;
    for (int i = 0; i < n; i++)
        rule();
    printf("[%d]\\n", n);
    return 0;
}
`,
    hints: ['The body of a `void` function just does its job; it needs no `return` statement.', 'One `printf` with ten `=` and `\\n` is enough.'],
    explain: '`rule` does its work (printing) and hands nothing back, so `main` calls it as a statement. Writing the body once and calling it twice avoids repeating the line.' },

  { t: 'exercise', id: 'asm-void-area-value', kind: 'fix', level: 'easy', title: 'Fix a void function whose result is used',
    task: 'The program reads a width and a height and should print:\n`area = 12`\n`double area = 24`\nfor the input `3 4`. It does not compile: `area` is declared `void`, but `main` uses its result. Change `area` so it still prints the first line **and** returns the area, so that `main` can use it.',
    starter: `#include <stdio.h>

void area(int w, int h)
{
    printf("area = %d\\n", w * h);
}

int main(void)
{
    int w, h;
    if (scanf("%d %d", &w, &h) != 2) {
        printf("invalid input\\n");
        return 1;
    }

    int a = area(w, h);
    printf("double area = %d\\n", 2 * a);
    return 0;
}
`,
    solution: `#include <stdio.h>

int area(int w, int h)
{
    printf("area = %d\\n", w * h);
    return w * h;
}

int main(void)
{
    int w, h;
    if (scanf("%d %d", &w, &h) != 2) {
        printf("invalid input\\n");
        return 1;
    }

    int a = area(w, h);
    printf("double area = %d\\n", 2 * a);
    return 0;
}
`,
    tests: [
      { stdin: '3 4\n', label: '3 by 4' },
      { stdin: '5 5\n', label: 'square' },
      { stdin: '0 7\n', label: 'zero width' },
      { stdin: '3\n', label: 'missing height' },
      { stdin: '1 1\n', label: 'smallest non-zero' },
      { stdin: 'x 4\n', label: 'not a number' },
      { stdin: '6 2\n7 9\n', fn: true, label: 'area() return values' },
    ],
    harness: `#include <stdio.h>
int area(int w, int h);
int main(void)
{
    int w, h;
    while (scanf("%d %d", &w, &h) == 2)
        printf("returned %d\\n", area(w, h));
    return 0;
}
`,
    hints: ['Read the compiler error: a `void` function has no value to store in `int a`.', 'Change the return type to `int` and add `return w * h;` at the end of the function.'],
    explain: 'A `void` function returns no value, so `int a = area(w, h);` cannot compile. Declaring it `int` and returning `w * h` gives the caller a value to use.' },

  { t: 'exercise', id: 'asm-void-bar-limit', kind: 'modify', level: 'medium', title: 'Add a length limit to the star-bar function',
    task: 'The program reads numbers and draws a bar of `n` stars for each one, using the `void` function `bar`. Change `bar` so that a value **greater than 10** prints `(too long)` after the label and leaves the function early with `return;`, like the existing check for 0 or less. For the input `3 12` the output is:\n`3: ***`\n`12: (too long)`',
    starter: `#include <stdio.h>

void bar(int n)
{
    printf("%d: ", n);
    if (n <= 0) {
        printf("(nothing to draw)\\n");
        return;
    }
    for (int i = 0; i < n; i++)
        putchar('*');
    putchar('\\n');
}

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1)
        bar(n);
    return 0;
}
`,
    solution: `#include <stdio.h>

void bar(int n)
{
    printf("%d: ", n);
    if (n <= 0) {
        printf("(nothing to draw)\\n");
        return;
    }
    if (n > 10) {
        printf("(too long)\\n");
        return;
    }
    for (int i = 0; i < n; i++)
        putchar('*');
    putchar('\\n');
}

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1)
        bar(n);
    return 0;
}
`,
    tests: [
      { stdin: '3 12\n', label: 'one normal, one too long' },
      { stdin: '10 11\n', label: 'limit and just above' },
      { stdin: '0 -4 1\n', label: 'zero and negative' },
      { stdin: '1000000\n', label: 'huge value' },
      { stdin: '5 x 2\n', label: 'stops at invalid input' },
    ],
    hints: ['Copy the shape of the `n <= 0` check: print a message, then `return;`.', 'A bare `return;` in a `void` function leaves at once without a value; the loop below never runs.'],
    explain: 'The new check sits before the loop and leaves with a bare `return;`, so the stars are never drawn for values above 10. A `void` function needs no value after `return`.' },

  { t: 'exercise', id: 'asm-void-price-list', kind: 'write', level: 'medium', title: 'Print a price list with void helper functions',
    task: 'Write two `void` functions and use them:\n`void print_rule(void)` prints 14 `-` characters and a newline;\n`void print_price(int cents)` prints an amount in cents as dollars, like `$3.50` (use `%d.%02d` with `cents / 100` and `cents % 100`), followed by a newline.\nThe program reads three non-negative prices in cents and prints, for `350 99 1200`:\n`--------------`\n`item 1: $3.50`\n`item 2: $0.99`\n`item 3: $12.00`\n`--------------`\n`total : $16.49`\nIf three integers cannot be read, print `invalid input` and return 1.',
    starter: `#include <stdio.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>

void print_rule(void)
{
    printf("--------------\\n");
}

void print_price(int cents)
{
    printf("$%d.%02d\\n", cents / 100, cents % 100);
}

int main(void)
{
    int a, b, c;
    if (scanf("%d %d %d", &a, &b, &c) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    print_rule();
    printf("item 1: ");
    print_price(a);
    printf("item 2: ");
    print_price(b);
    printf("item 3: ");
    print_price(c);
    print_rule();
    printf("total : ");
    print_price(a + b + c);
    return 0;
}
`,
    tests: [
      { stdin: '350 99 1200\n', label: 'example from the task' },
      { stdin: '5 50 500\n', label: 'single and double digit cents' },
      { stdin: '0 0 0\n', label: 'all free' },
      { stdin: '100 200\n', label: 'only two prices' },
      { stdin: 'cheap\n', label: 'not a number' },
    ],
    hints: ['`print_rule` takes no arguments, so declare it with `(void)`. Neither function needs a `return` statement.', '`%02d` pads the cents with a leading zero: 5 cents prints as `05`.'],
    explain: 'Both helpers only print, so they return `void`; `main` calls them as statements. Splitting the formatting into `print_price` means the dollars-and-cents rule is written once and used four times.' },

  { t: 'exercise', id: 'asm-void-progress-bar', kind: 'write', level: 'hard', title: 'Draw progress bars with a void function',
    task: 'Write `void progress(int done, int total)` that prints one progress report line, and a `main` that reads pairs of integers `done total` until the input ends or is not a number, calls `progress` for each pair, and finally prints `reports: N` (the number of pairs read).\n`progress` prints `D of T: ` and then:\n- if `total` is 0 or less: `(no work)` and leaves with `return;`\n- else if `done` is below 0 or above `total`: `(bad progress)` and leaves with `return;`\n- otherwise a bar of 10 characters in brackets, `#` for the finished part and `-` for the rest, then a space and the percentage. The number of `#` is `done * 10 / total` and the percentage is `done * 100 / total`, both with integer division. Compute them in `long long` (`done * 10LL`, `done * 100LL`) so large inputs cannot overflow.\nFor the input `3 4 5 0` the output is:\n`3 of 4: [#######---] 75%`\n`5 of 0: (no work)`\n`reports: 2`',
    starter: `#include <stdio.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>

void progress(int done, int total)
{
    printf("%d of %d: ", done, total);
    if (total <= 0) {
        printf("(no work)\\n");
        return;
    }
    if (done < 0 || done > total) {
        printf("(bad progress)\\n");
        return;
    }

    long long filled  = done * 10LL / total;
    long long percent = done * 100LL / total;
    putchar('[');
    for (long long i = 0; i < 10; i++)
        putchar(i < filled ? '#' : '-');
    printf("] %lld%%\\n", percent);
}

int main(void)
{
    int done, total, count = 0;
    while (scanf("%d %d", &done, &total) == 2) {
        progress(done, total);
        count++;
    }
    printf("reports: %d\\n", count);
    return 0;
}
`,
    tests: [
      { stdin: '3 4 5 0\n', label: 'example from the task' },
      { stdin: '0 10 10 10 1 3\n', label: 'empty, full and a third' },
      { stdin: '-1 5 6 5 2 -3\n', label: 'bad values' },
      { stdin: '2147483647 2147483647 1 2147483647\n', label: 'very large numbers' },
      { stdin: '', label: 'no input' },
      { stdin: '1 2 x 4\n', label: 'stops at a non-number' },
    ],
    hints: ['Put the two checks at the top of `progress`, each ending with a bare `return;`, so the bar code below only runs for valid values.', 'Print the bar with one loop over 10 positions: `#` while the position is below the number of filled cells, `-` after that. `%%` prints a percent sign.'],
    explain: '`progress` only prints, so it is `void`; the early `return;` statements handle bad input before any bar is drawn. Multiplying by `10LL` and `100LL` makes the arithmetic `long long`, so even `2147483647 * 100` cannot overflow.' },

  { t: 'quiz', id: 'asm-void-quiz', title: 'void: check your understanding', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

void show(int n)
{
    if (n < 0) {
        printf("neg");
        return;
    }
    printf("%d", n);
}

int main(void)
{
    show(3);
    printf(" ");
    show(-1);
    printf(" ");
    show(0);
    printf("\\n");
    return 0;
}`, options: ['3 neg 0', '3 neg -1 0', '3 neg', '3 -1 0'], answer: 0,
      why: 'For -1 the function prints `neg` and `return;` leaves at once, so `%d` is skipped. Then `main` carries on with the next call.',
      wrong: ['', 'After `return;` nothing else in `show` runs, so -1 is never printed.', '`return;` leaves only `show`, not the whole program; `main` still calls `show(0)`.', 'The `if` catches -1 and prints `neg` instead of the number.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int n = printf("abc");
    printf(" %d\\n", n);
    return 0;
}`, options: ['abc 3', 'abc 4', 'abc 0', 'abc 1'], answer: 0,
      why: '`printf` returns the number of characters it wrote: `abc` is 3 characters. The value is usually ignored, but it is there.',
      wrong: ['', 'There is no newline in `"abc"`, and `printf` counts characters, not a terminating zero.', '`printf` is not `void`; it returns the count of characters written.', '`printf` returns a character count, not 1 for success.'] },
    { q: 'With gcc in C17 mode, what does this print?', output: true, code: `#include <stdio.h>

int f()
{
    return 7;
}

int main(void)
{
    printf("%d\\n", f(1, 2));
    return 0;
}`, options: ['7', 'It does not compile: too many arguments', '10', '1'], answer: 0,
      why: 'Before C23, an empty `()` in a definition means "parameters not specified", so the call is not checked. The arguments are passed and ignored, and `f` returns 7. With `int f(void)` the call would be a compile error.',
      wrong: ['', 'That is what happens with `int f(void)`, or in C23. In C17, `()` turns argument checking off.', 'The arguments are never used by `f`; it always returns 7.', '`f` does not return its first argument; it returns the constant 7.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int n = 42;
    void *p = &n;
    printf("%d\\n", *(int *)p + 1);
    return 0;
}`, options: ['43', '42', 'It does not compile: a void pointer cannot be used', '1'], answer: 0,
      why: 'The `void *` holds the address of `n`. Converting it to `int *` and reading through it gives 42, plus 1 is 43.',
      wrong: ['', 'The `+ 1` is applied to the value read, 42, giving 43.', 'A `void *` cannot be read directly, but after the cast to `int *` it can.', 'The value read through the pointer is 42, not 0.'] },
    { q: 'Given `void log_line(const char *s);`, what happens with `int x = log_line("hi");`?', options: ['A compile error: a void function has no value to store', '`x` gets 0', '`x` gets whatever is left in a register', '`x` gets the number of characters printed'], answer: 0,
      why: 'A `void` function produces no value, so using its result in an expression or initialiser is rejected by the compiler.',
      wrong: ['', 'There is no default value; the code does not compile at all.', 'That was the danger in pre-standard C, which is exactly why `void` was introduced.', 'Only functions declared to return the count, like `printf`, give one back.'] },
    { q: 'In C17, what is the difference between `int f(void);` and `int f();`?', options: ['`(void)` means exactly zero arguments and calls are checked; `()` means the parameters are not specified and calls are not checked', 'There is no difference in C17', '`()` means zero arguments; `(void)` means any number of arguments', '`(void)` means the function returns nothing'], answer: 0,
      why: 'In C89 to C17, `()` keeps its old meaning "not specified". Only `(void)` says "no parameters" in a way the compiler checks. C23 makes both forms mean the same.',
      wrong: ['', 'They are the same in C23 and C++, but not in C17.', 'It is the other way round.', 'The return type is the `int` before the name; `void` inside the parentheses is about parameters.'] },
    { q: 'Why can you not declare a variable `void v;`?', options: ['`void` is an incomplete type with no size and no values, so there is nothing to store', 'Because `void` is reserved for functions only', 'You can; it takes 0 bytes', 'You can, but only inside a function'], answer: 0,
      why: 'The standard calls `void` an incomplete type that can never be completed: the compiler does not know a size for it, so it cannot reserve memory for an object.',
      wrong: ['', '`void` also appears in `void *` and in casts like `(void)x`, not only in function declarations.', 'Standard C rejects it; there is no zero-sized `void` object.', 'It is rejected everywhere, inside or outside a function.'] },
    { q: 'What does the statement `(void)level;` do inside a function where `level` is an unused parameter?', options: ['It evaluates `level` and throws the value away, which silences the "unused parameter" warning', 'It sets `level` to 0', 'It removes the parameter from the function', 'It turns `level` into a void pointer'], answer: 0,
      why: 'Casting to `void` means "evaluate, then discard". It generates no code, but it counts as a use, so `-Wextra` stops warning.',
      wrong: ['', 'A cast never changes the variable; it only produces a value, here immediately discarded.', 'The function signature is unchanged; callers still pass the argument.', 'That would be `(void *)`, a pointer type; `(void)` is "no value".'] },
  ] },
];
