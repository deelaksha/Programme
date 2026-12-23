import type { Block } from '../lessons';

export const boolAssessment: Block[] = [
  { t: 'h', slug: 'bool-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can build conditions, store them in `bool` variables and print them. Each exercise is graded by compiling and running your program and comparing its output with the expected output for every test.' },

  { t: 'exercise', id: 'asm-bool-freezing-hot', kind: 'complete', level: 'easy', title: 'Complete the freezing and hot flags',
    task: 'The program reads a temperature in whole degrees Celsius. Replace the two `false` placeholders so that `freezing` is true when the temperature is **below 0**, and `hot` is true when it is **above 30**. For `-5` the program prints:\n`freezing: true`\n`hot: false`\n`comfortable: false`',
    starter: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int temp;
    if (scanf("%d", &temp) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    bool freezing = false;   // TODO: true when temp is below 0
    bool hot      = false;   // TODO: true when temp is above 30
    bool comfortable = !freezing && !hot;

    printf("freezing: %s\\n", freezing ? "true" : "false");
    printf("hot: %s\\n", hot ? "true" : "false");
    printf("comfortable: %s\\n", comfortable ? "true" : "false");
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int temp;
    if (scanf("%d", &temp) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    bool freezing = temp < 0;
    bool hot      = temp > 30;
    bool comfortable = !freezing && !hot;

    printf("freezing: %s\\n", freezing ? "true" : "false");
    printf("hot: %s\\n", hot ? "true" : "false");
    printf("comfortable: %s\\n", comfortable ? "true" : "false");
    return 0;
}
`,
    tests: [
      { stdin: '-5\n', label: 'below zero' },
      { stdin: '20\n', label: 'mild' },
      { stdin: '35\n', label: 'hot' },
      { stdin: '0\n', label: 'exactly 0 is not freezing' },
      { stdin: '30\n', label: 'exactly 30 is not hot' },
      { stdin: 'warm\n', label: 'not a number' },
    ],
    hints: ['A comparison such as `temp < 0` already is 0 or 1, so it can be stored in a `bool` directly.', '"Below 0" means `< 0`, not `<= 0`; "above 30" means `> 30`.'],
    explain: 'A comparison produces the `int` 0 or 1, and assigning it to a `bool` stores that truth value. `comfortable` then combines the two flags with `!` and `&&`.' },

  { t: 'exercise', id: 'asm-bool-dice-range', kind: 'fix', level: 'easy', title: 'Fix the chained range check for a dice roll',
    task: 'The program reads a dice roll and should accept only 1 to 6. For `3` it prints `roll 3: valid`, and for `9` it prints `roll 9: invalid`. At the moment it accepts **every** number, and gcc warns about the condition. Fix the condition so it means what it says and compiles without warnings.',
    starter: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int roll;
    if (scanf("%d", &roll) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    bool valid = 1 <= roll <= 6;
    printf("roll %d: %s\\n", roll, valid ? "valid" : "invalid");
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int roll;
    if (scanf("%d", &roll) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    bool valid = 1 <= roll && roll <= 6;
    printf("roll %d: %s\\n", roll, valid ? "valid" : "invalid");
    return 0;
}
`,
    tests: [
      { stdin: '3\n', label: 'middle value' },
      { stdin: '1\n', label: 'lowest valid' },
      { stdin: '6\n', label: 'highest valid' },
      { stdin: '0\n', label: 'just below' },
      { stdin: '9\n', label: 'too high' },
      { stdin: '-2\n', label: 'negative' },
    ],
    hints: ['C reads `1 <= roll <= 6` as `(1 <= roll) <= 6`. What values can `(1 <= roll)` have?', 'Both 0 and 1 are `<= 6`, so the test is always true. Write the two comparisons separately and join them with `&&`.'],
    explain: '`(1 <= roll)` is 0 or 1, and both are `<= 6`, so the chained form is always true. `1 <= roll && roll <= 6` checks each side separately.' },

  { t: 'exercise', id: 'asm-bool-password-rules', kind: 'modify', level: 'medium', title: 'Count the password rules that pass',
    task: 'The program reads three numbers about a password: its length, how many digits it has and how many uppercase letters it has, then prints one `bool` per rule. Add two lines at the end:\n`rules passed: N of 3`, where N is how many of the three rules are true, and\n`strong: yes` if **all three** rules hold, otherwise `strong: no`.\nFor `12 2 0` the new lines are `rules passed: 2 of 3` and `strong: no`.',
    starter: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int length, digits, upper;
    if (scanf("%d %d %d", &length, &digits, &upper) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    bool long_enough = length >= 8;
    bool has_digit   = digits > 0;
    bool has_upper   = upper > 0;

    printf("long enough: %s\\n", long_enough ? "true" : "false");
    printf("has a digit: %s\\n", has_digit ? "true" : "false");
    printf("has uppercase: %s\\n", has_upper ? "true" : "false");
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int length, digits, upper;
    if (scanf("%d %d %d", &length, &digits, &upper) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    bool long_enough = length >= 8;
    bool has_digit   = digits > 0;
    bool has_upper   = upper > 0;

    printf("long enough: %s\\n", long_enough ? "true" : "false");
    printf("has a digit: %s\\n", has_digit ? "true" : "false");
    printf("has uppercase: %s\\n", has_upper ? "true" : "false");

    int passed = long_enough + has_digit + has_upper;   // each bool is 0 or 1
    bool strong = long_enough && has_digit && has_upper;
    printf("rules passed: %d of 3\\n", passed);
    printf("strong: %s\\n", strong ? "yes" : "no");
    return 0;
}
`,
    tests: [
      { stdin: '12 2 1\n', label: 'all rules pass' },
      { stdin: '12 2 0\n', label: 'no uppercase' },
      { stdin: '5 0 0\n', label: 'no rule passes' },
      { stdin: '8 0 3\n', label: 'length exactly 8' },
      { stdin: '7 3 2\n', label: 'one short' },
      { stdin: 'long\n', label: 'not a number' },
    ],
    hints: ['A `bool` is 0 or 1 and is promoted to `int` in arithmetic, so adding the three flags counts the true ones.', '"All three hold" is `long_enough && has_digit && has_upper`.'],
    explain: 'In arithmetic each `bool` is promoted to the `int` 0 or 1, so their sum is the number of rules that pass. `&&` of all three gives the overall verdict.' },

  { t: 'exercise', id: 'asm-bool-classify-char', kind: 'write', level: 'medium', title: 'Classify a character with bool flags',
    task: 'The starter reads one character `c` (or prints `invalid input` and exits with status 1 if there is none). Compute three `bool` flags and print them, one per line:\n`letter: true` if `c` is from `a` to `z` or from `A` to `Z`\n`digit: true` if `c` is from `0` to `9`\n`vowel: true` if `c` is one of `a e i o u` in lower or upper case\nEach line prints `true` or `false`. For `E` the output is:\n`letter: true`\n`digit: false`\n`vowel: true`',
    starter: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    char c;
    if (scanf(" %c", &c) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    char c;
    if (scanf(" %c", &c) != 1) {
        printf("invalid input\\n");
        return 1;
    }

    bool letter = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    bool digit  = c >= '0' && c <= '9';
    bool vowel  = c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u' ||
                  c == 'A' || c == 'E' || c == 'I' || c == 'O' || c == 'U';

    printf("letter: %s\\n", letter ? "true" : "false");
    printf("digit: %s\\n", digit ? "true" : "false");
    printf("vowel: %s\\n", vowel ? "true" : "false");
    return 0;
}
`,
    tests: [
      { stdin: 'E\n', label: 'uppercase vowel' },
      { stdin: 'q\n', label: 'lowercase consonant' },
      { stdin: '7\n', label: 'digit' },
      { stdin: 'u\n', label: 'lowercase vowel' },
      { stdin: '?\n', label: 'punctuation' },
      { stdin: '', label: 'no input' },
    ],
    hints: ['Character constants like `\'a\'` are numbers, so `c >= \'a\' && c <= \'z\'` is a range check.', 'Join the lowercase and uppercase ranges with `||`; put parentheses around each `&&` pair to make the grouping clear (gcc warns without them).'],
    explain: 'Each flag is built from comparisons joined with `&&` (both sides must hold) and `||` (either may hold). The results are 0 or 1 and are printed with the `?:` operator as words.' },

  { t: 'exercise', id: 'asm-bool-valid-date', kind: 'write', level: 'hard', title: 'Validate a calendar date with bool checks',
    task: 'Read three integers: a year, a month and a day. Decide whether they form a real date in the Gregorian calendar:\n- the year is at least 1 and the month is 1 to 12;\n- the day is at least 1 and at most the number of days in that month: 31 for months 1, 3, 5, 7, 8, 10, 12; 30 for months 4, 6, 9, 11; February has 29 days in a leap year and 28 otherwise;\n- a leap year is divisible by 4 but not by 100, or divisible by 400.\nPrint the date as `YYYY-MM-DD` (`%04d-%02d-%02d`) followed by `: valid` or `: invalid`. For `2024 2 29` print `2024-02-29: valid`; for `2023 2 29` print `2023-02-29: invalid`. If three integers cannot be read, print `invalid input` and return 1.',
    starter: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int year, month, day;
    if (scanf("%d %d %d", &year, &month, &day) != 3) {
        printf("invalid input\\n");
        return 1;
    }

    bool leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    bool short_month = month == 4 || month == 6 || month == 9 || month == 11;
    int days = month == 2 ? (leap ? 29 : 28) : short_month ? 30 : 31;

    bool valid = year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days;
    printf("%04d-%02d-%02d: %s\\n", year, month, day, valid ? "valid" : "invalid");
    return 0;
}
`,
    tests: [
      { stdin: '2024 2 29\n', label: 'leap day in a leap year' },
      { stdin: '2023 2 29\n', label: 'leap day in a normal year' },
      { stdin: '1900 2 29\n', label: 'century that is not a leap year' },
      { stdin: '2000 2 29\n', label: 'century divisible by 400' },
      { stdin: '2025 4 31\n', label: '31st of a 30-day month' },
      { stdin: '2025 12 31\n', label: 'last day of the year' },
      { stdin: '2025 13 1\n', label: 'month 13' },
      { stdin: '2025 1 0\n', label: 'day 0' },
      { stdin: 'today\n', label: 'not numbers' },
    ],
    hints: ['Start with `bool leap = ...;` using the rule from the task (the leap-year example in the lesson does the same).', 'Work out the number of days in the month with `?:`, then combine every condition into one `bool valid` with `&&`.'],
    explain: 'The leap-year rule and the "30-day month" test are each a `bool`. A nested `?:` picks the month length, and one `&&` chain checks every limit, so the result is a single true/false verdict.' },

  { t: 'quiz', id: 'asm-bool-quiz', title: 'bool: check your understanding', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int n = 256;
    bool flag = n;
    unsigned char byte = (unsigned char)n;
    printf("%d %d\\n", flag, byte);
    return 0;
}`, options: ['1 0', '1 1', '256 0', '0 0'], answer: 0,
      why: 'Converting to `bool` only asks "is it non-zero?", so 256 becomes 1. Converting to `unsigned char` keeps the low 8 bits of 0x100, which are 0.',
      wrong: ['', 'The `unsigned char` keeps only the low 8 bits of 256, and those are all zero.', 'A `bool` can only hold 0 or 1; any non-zero value is stored as 1.', '256 is not zero, so the `bool` is 1.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int  n = true + true;
    bool b = true + true;
    printf("%d %d\\n", n, b);
    return 0;
}`, options: ['2 1', '1 1', '2 2', '1 2'], answer: 0,
      why: 'In arithmetic `true` is the `int` 1, so `true + true` is 2. Stored in an `int` it stays 2; stored in a `bool` it becomes 1.',
      wrong: ['', 'The addition is done in `int`, so the `int` variable really holds 2.', 'A `bool` never holds 2: converting 2 to `bool` gives 1.', 'The `int` gets 2 and the `bool` gets 1, not the other way round.'] },
    { q: 'What does this print with gcc on x86-64 Linux, compiled as C17?', output: true, code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    printf("%zu %zu\\n", sizeof(bool), sizeof true);
    return 0;
}`, options: ['1 4', '1 1', '4 4', '1 8'], answer: 0,
      why: '`bool` (`_Bool`) is 1 byte on gcc / x86-64. Up to C17, `true` is a macro for the `int` 1, and an `int` is 4 bytes there.',
      wrong: ['', 'That is what C23 gives, where `true` has type `bool`. In C17 it is the `int` 1.', '`_Bool` takes one byte, not the size of an `int`.', '`true` is an `int` (4 bytes), not a `long`.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool b = 0.1;
    int  i = (int)0.1;
    printf("%d %d\\n", b, i);
    return 0;
}`, options: ['1 0', '0 0', '0 1', '1 1'], answer: 0,
      why: 'Converting 0.1 to `bool` compares it with zero: it is not zero, so the result is 1. Converting it to `int` truncates toward zero, giving 0.',
      wrong: ['', 'Converting to `bool` does not truncate first; any non-zero value, however small, becomes 1.', 'This swaps the two rules: `bool` tests for zero, `int` truncates.', 'The `int` conversion drops the fraction, and 0.1 truncates to 0.'] },
    { q: 'For `int x = 100;`, what is the value of `1 < x < 5`?', options: ['1, because it is read as `(1 < x) < 5`', '0, because 100 is not less than 5', 'It does not compile', 'Undefined behaviour'], answer: 0,
      why: 'C groups it left to right: `1 < x` is 1, and `1 < 5` is 1. The expression is 1 for every `x`, because both 0 and 1 are less than 5. Write `1 < x && x < 5`.',
      wrong: ['', 'That is the mathematical meaning, but C does not chain comparisons.', 'It compiles; gcc only warns with `-Wall`.', 'Every step is an ordinary comparison of `int` values, which is fully defined.'] },
    { q: 'What is the type of the expression `a < b` in C (for two `int` variables)?', options: ['`int`', '`bool`', '`_Bool` in C99 and `bool` in C23', '`unsigned char`'], answer: 0,
      why: 'Relational, equality and logical operators produce the `int` 0 or 1, in every C standard including C23.',
      wrong: ['', 'Even though the result is only 0 or 1, its type is `int`.', 'C23 made `bool` a keyword but did not change the type of comparisons.', 'The result is an `int`; nothing in the language makes it a byte.'] },
    { q: 'A flag is stored as `int flag = 2;` (any non-zero value means "on"). Why is `if (flag == true)` a bug?', options: ['`true` is 1, and 2 == 1 is false, so the "on" flag is treated as off', 'Comparing with `true` is undefined behaviour', 'It does not compile without `<stdbool.h>` in C23', 'There is no bug: `true` matches every non-zero value'], answer: 0,
      why: '`true` is just the number 1, so `== true` only matches 1. Test the flag itself: `if (flag)`.',
      wrong: ['', 'It is an ordinary integer comparison, fully defined; it just gives the wrong answer.', 'In C23 `true` is a keyword, so it compiles there too; the problem is the logic.', '`==` compares values exactly; only `if (flag)` treats every non-zero value as true.'] },
    { q: 'Why does the built-in type have the odd name `_Bool` rather than `bool`?', options: ['Names starting with an underscore and a capital letter are reserved, so it could not clash with programs that already defined their own `bool`', 'Because `bool` is a C++ keyword and C must not use C++ keywords', 'Because `_Bool` is a macro defined in `<stdbool.h>`', 'To show that it is 1 bit wide'], answer: 0,
      why: 'Many pre-C99 programs had `typedef int bool;`. A reserved name let C99 add the type without breaking them; `<stdbool.h>` then supplies `bool` as a macro for `_Bool`.',
      wrong: ['', 'C does not avoid C++ keywords, and C23 now has `bool` as a keyword too.', 'It is the other way round: `_Bool` is the keyword and `bool` is the macro in `<stdbool.h>`.', '`_Bool` takes a whole byte (1 on gcc / x86-64); the name says nothing about its width.'] },
    { q: 'Which line stores `true` in `same` exactly when the two strings are equal?', options: ['`bool same = strcmp(a, b) == 0;`', '`bool same = strcmp(a, b);`', '`bool same = !strcmp(a, b) == 1;` is the only correct form', '`bool same = (bool)strcmp(a, b);`'], answer: 0,
      why: '`strcmp` returns 0 for equal strings, so equality must be tested with `== 0`.',
      wrong: ['', 'This stores `true` when the strings are **different**, because any non-zero result becomes 1.', 'It happens to work (`!0` is 1), but it is not the only correct form, and it is harder to read than `== 0`.', 'The cast does the same as the implicit conversion: `true` for different strings.'] },
  ] },
];
