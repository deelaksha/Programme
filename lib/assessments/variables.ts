import type { Block } from '../lessons';

export const variablesAssessment: Block[] = [
  { t: 'h', slug: 'variables-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can declare, initialise, copy and change variables, and that you know how literals and scope behave. Each exercise is graded by compiling and running your program and comparing what it prints with the expected output.' },

  { t: 'exercise', id: 'asm-variables-ex-basket', kind: 'complete', level: 'easy', title: 'Add items to a basket total with +=',
    task: 'A shop keeps the basket total in cents. The program already adds the first item (250 cents). Add the next two items, 120 and 75 cents, using `+=`, and count each item with `++`. The program must print:\n`items: 3`\n`total: 445 cents`',
    starter: `#include <stdio.h>

int main(void)
{
    int total = 0;
    int items = 0;

    total += 250;
    items++;
    // TODO: add 120 cents and 75 cents the same way, counting each item

    printf("items: %d\\n", items);
    printf("total: %d cents\\n", total);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int total = 0;
    int items = 0;

    total += 250;
    items++;
    total += 120;
    items++;
    total += 75;
    items++;

    printf("items: %d\\n", items);
    printf("total: %d cents\\n", total);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'total\\s*\\+=', message: 'Add each of the three prices to `total` with `+=`.', min: 3 },
      { pattern: 'items\\s*\\+\\+|\\+\\+\\s*items', message: 'Count each item with `++`.', min: 3 },
      { pattern: 'printf\\s*\\([^;]*\\bitems\\b', message: 'Print the variable `items`, not a typed number.' },
      { pattern: 'printf\\s*\\([^;]*\\btotal\\b', message: 'Print the variable `total`.' },
    ],
    hints: ['Copy the two lines after the `int` declarations for each new item.', '`total += 120;` means `total = total + 120;`: load, add, store.'],
    explain: 'Each `+=` and `++` is a read-modify-write: the current value is loaded, changed and stored back ([[read-modify-write]]). Both variables were initialised to 0, so the totals start from a known value.' },

  { t: 'exercise', id: 'asm-variables-ex-octal-rooms', kind: 'fix', level: 'easy', title: 'Fix the room number that prints as 34',
    task: 'This program should print the three room numbers `101 42 7`, but it prints `101 34 7`. Someone padded the numbers to three digits with leading zeros. Find the error and fix it so the program prints:\n`rooms: 101 42 7`',
    starter: `#include <stdio.h>

int main(void)
{
    int room_a = 101;
    int room_b = 042;
    int room_c = 7;

    printf("rooms: %d %d %d\\n", room_a, room_b, room_c);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int room_a = 101;
    int room_b = 42;
    int room_c = 7;

    printf("rooms: %d %d %d\\n", room_a, room_b, room_c);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'printf\\s*\\([^;]*room_a[^;]*room_b[^;]*room_c', message: 'Keep printing the three variables `room_a`, `room_b` and `room_c`.' },
      { pattern: 'room_b\\s*=\\s*42\\b', message: 'Store 42 in `room_b` (a literal starting with 0 is octal).' },
    ],
    hints: ['Literals have their own rules: see the table of literals and [[esc:octal-literal]].', 'A leading `0` makes a literal **octal**: `042` is 4 × 8 + 2 = 34. Write `42`.'],
    explain: 'In C an integer literal that starts with `0` is octal, so `042` is 34. Leading zeros are for display only; use `%03d` in `printf` if you want them printed.' },

  { t: 'exercise', id: 'asm-variables-ex-discount', kind: 'modify', level: 'medium', title: 'Turn a price rise into a 25 percent discount',
    task: 'The program reads a price in cents, keeps a copy of the old price and raises the price by 10%. Change it to give a **25% discount** instead (subtract `price / 4`, integer division), and add a third line with the amount saved. For input `2000` it must print:\n`old price: 2000`\n`new price: 1500`\n`saved    : 500`\nFor `999`: 999 / 4 is 249, so the new price is 750 and 249 is saved.',
    starter: `#include <stdio.h>

int main(void)
{
    int price;
    if (scanf("%d", &price) != 1)
        return 1;

    int old_price = price;          // a copy: later changes to price do not affect it
    price += price / 10;            // 10% price rise

    printf("old price: %d\\n", old_price);
    printf("new price: %d\\n", price);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int price;
    if (scanf("%d", &price) != 1)
        return 1;

    int old_price = price;          // a copy: later changes to price do not affect it
    price -= price / 4;             // 25% discount

    printf("old price: %d\\n", old_price);
    printf("new price: %d\\n", price);
    printf("saved    : %d\\n", old_price - price);
    return 0;
}
`,
    tests: [
      { stdin: '2000', label: 'round price' },
      { stdin: '999', label: 'price not divisible by 4' },
      { stdin: '3', label: 'tiny price' },
      { stdin: '0', label: 'free item' },
      { stdin: 'ten', label: 'invalid input' },
    ],
    hints: ['Change `+=` to `-=` and `/ 10` to `/ 4`.', 'The saving is the difference between the copy `old_price` and the new `price`.'],
    explain: '`old_price` received a copy of the value, so it still holds the original after `price -= price / 4;` changes `price` ([[reading-a-variable]]). Their difference is the saving.' },

  { t: 'exercise', id: 'asm-variables-ex-swap', kind: 'write', level: 'medium', title: 'Swap two variables using a temporary',
    task: 'The starter reads two integers into `a` and `b` (and exits with status 1 on invalid input). Swap their values using a third variable, then print them. For input `3 7` the output is:\n`a = 7, b = 3`',
    starter: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    // TODO: swap a and b, then print them as: a = 7, b = 3
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    int tmp = a;
    a = b;
    b = tmp;

    printf("a = %d, b = %d\\n", a, b);
    return 0;
}
`,
    tests: [
      { stdin: '3 7', label: 'two different numbers' },
      { stdin: '-1 5', label: 'a negative number' },
      { stdin: '4 4', label: 'equal numbers' },
      { stdin: '2147483647 -2147483648', label: 'INT_MAX and INT_MIN' },
      { stdin: 'x 1', label: 'invalid input' },
    ],
    hints: ['`a = b; b = a;` does not work: after the first line the old value of `a` is gone.', 'Save a copy first: `int tmp = a;`, then `a = b;`, then `b = tmp;`.'],
    explain: 'Assignment replaces the old bytes completely ([[assignment]]), so one value must be copied into `tmp` before it is overwritten. No arithmetic is used, so even `INT_MAX` and `INT_MIN` swap safely.' },

  { t: 'exercise', id: 'asm-variables-ex-ledger', kind: 'write', level: 'hard', title: 'Bank account ledger with a withdrawal fee',
    task: 'Write a small account ledger. The starter reads three non-negative amounts in cents: the opening balance, a deposit and a withdrawal (invalid input prints `invalid input` and exits with status 1). Declare `const int FEE = 25;` for the withdrawal fee. Using one `balance` variable changed with `+=` and `-=`, and a `count` of transactions increased with `++` for the deposit, the withdrawal and the fee, print exactly (for input `10000 2500 4000`):\n`opening    : 10000`\n`deposit    : +2500 -> 12500`\n`withdrawal : -4000 -> 8500`\n`fee        : -25 -> 8475`\n`transactions: 3`\nThe balance may become negative (an overdraft); print it as it is.',
    starter: `#include <stdio.h>

int main(void)
{
    int opening, deposit, withdrawal;
    if (scanf("%d %d %d", &opening, &deposit, &withdrawal) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    // TODO: write the ledger
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int opening, deposit, withdrawal;
    if (scanf("%d %d %d", &opening, &deposit, &withdrawal) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    const int FEE = 25;
    int balance = opening;
    int count = 0;

    printf("opening    : %d\\n", balance);

    balance += deposit;
    count++;
    printf("deposit    : +%d -> %d\\n", deposit, balance);

    balance -= withdrawal;
    count++;
    printf("withdrawal : -%d -> %d\\n", withdrawal, balance);

    balance -= FEE;
    count++;
    printf("fee        : -%d -> %d\\n", FEE, balance);

    printf("transactions: %d\\n", count);
    return 0;
}
`,
    tests: [
      { stdin: '10000 2500 4000', label: 'normal day' },
      { stdin: '0 0 0', label: 'all zero: only the fee' },
      { stdin: '500 0 1000', label: 'overdraft' },
      { stdin: '123456 654 99999', label: 'odd amounts' },
      { stdin: '100 50', label: 'missing amount' },
      { stdin: 'abc', label: 'invalid input' },
    ],
    hints: ['Initialise `balance` from `opening` and `count` to 0: a local without an initialiser has an indeterminate value.', 'After each change, print the amount and the new balance. The `+` and `-` signs are plain text in the format string.'],
    explain: 'One variable is updated step by step with `+=` and `-=`, so each printed balance is the result of all earlier changes. `FEE` is `const`, so the compiler refuses any attempt to change it, and both `balance` and `count` start from known values ([[initialization]]).' },

  { t: 'quiz', id: 'asm-variables-quiz', title: 'Variables, literals and constants: assessment', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int a = 5;
    int b = a;
    a = 10;
    printf("%d %d\\n", a, b);
    return 0;
}
`, options: ['10 5', '10 10', '5 5', '5 10'], answer: 0,
      why: '`int b = a;` copies the value 5. Changing `a` afterwards rewrites only a\'s bytes, so `b` keeps 5.',
      wrong: ['', '`b` is an independent copy, not a link to `a`.', '`a = 10;` stores 10 in `a`.', 'The order is `a` then `b`, and `b` got the old value.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int x = 10;
    x += 5;
    x *= 2;
    x--;
    printf("%d\\n", x);
    return 0;
}
`, options: ['29', '30', '21', '19'], answer: 0,
      why: '10 + 5 = 15, 15 × 2 = 30, then `x--` subtracts 1: 29.',
      wrong: ['', '`x--` still subtracts 1, even as a statement on its own.', 'The steps run in order: add first, then multiply.', '`x *= 2` doubles 15, it does not add 2.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int i = 5;
    int r = i++;
    printf("%d %d\\n", r, i);
    return 0;
}
`, options: ['5 6', '6 6', '5 5', '6 5'], answer: 0,
      why: '`i++` gives the value **before** the increment (5) and then adds 1 to `i`.',
      wrong: ['', 'That would be `++i`, which gives the new value.', '`i++` does change `i`.', '`r` gets the old value and `i` the new one, not the other way round.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    int x = 1;
    {
        int x = 2;
        x++;
    }
    printf("%d %d\\n", x, 010);
    return 0;
}
`, options: ['1 8', '3 8', '1 10', '3 10'], answer: 0,
      why: 'The inner `x` is a new variable that hides the outer one and disappears at its `}` ([[scope]]), so the outer `x` is still 1. `010` is octal: 8.',
      wrong: ['', 'The `x++` changed only the inner `x`.', 'A leading 0 makes `010` octal: 8.', 'Both mistakes: the outer `x` is unchanged and `010` is 8.'] },
    { q: 'A local `int count;` is declared without an initialiser and then printed. What does C say about its value?', options: [
      'It is indeterminate (in practice, leftover bytes in its stack slot or register); reading it is undefined behaviour and gcc -Wall warns',
      'It is always 0',
      'It is always -1',
      'The program does not compile'], answer: 0,
      why: 'Nothing clears the memory or register a local is given ([[initialization]]). Only globals and `static` variables are guaranteed to start at 0.',
      wrong: ['', 'Only file-scope and `static` variables start at 0.', 'There is no fixed value; whatever was left in those bytes is read.', 'It compiles; gcc only warns that it *is used uninitialized*.'] },
    { q: 'What is the value of `i` after `int i = 3.99;`?', options: ['3', '4', '3.99', 'It does not compile'], answer: 0,
      why: 'Assignment converts the value to the variable\'s type first; `double` to `int` drops the fraction ([[float-to-int]]).',
      wrong: ['', 'The conversion truncates toward zero; it does not round.', 'An `int` cannot hold a fraction.', 'The conversion is implicit; it compiles.'] },
    { q: 'Which of these is a valid variable name?', options: ['`_count2`', '`2count`', '`max-value`', '`int`'], answer: 0,
      why: 'A name starts with a letter or `_` and contains only letters, digits and `_`.',
      wrong: ['', 'A name cannot start with a digit.', '`-` is the minus operator, not allowed in names.', '`int` is a keyword.'] },
    { q: 'What is the type of the literal `\'A\'` in C?', options: ['`int`', '`char`', '`char[2]`', '`unsigned char`'], answer: 0,
      why: 'In C a character literal has type `int`, which is why `sizeof \'A\'` is 4 on x86-64 Linux.',
      wrong: ['', 'That is true in C++, but in C it is `int`.', '`"A"` (double quotes) is the string of type `char[2]`.', 'Character literals are plain `int`.'] },
    { q: 'What is the main difference between `#define LIMIT 40` and `const int LIMIT = 40;`?', options: [
      '`#define` is text replaced by the preprocessor and has no type; `const` makes a typed read-only variable',
      'They are exactly the same',
      '`const` values can be changed with `=`, `#define` values cannot',
      '`#define` makes a variable stored in memory'], answer: 0,
      why: 'The macro is replaced by `40` before compilation and ignores scope; the `const` variable has a type and the compiler refuses assignments to it.',
      wrong: ['', 'One is preprocessor text, the other a typed object.', 'Assigning to a `const` variable is a compile error.', 'A macro reserves no memory: it is just replaced by its text.'] },
  ] },
];
