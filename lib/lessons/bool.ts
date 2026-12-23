import type { Lesson } from '../lessons';
import { boolAssessment } from '../assessments/bool';

export const lesson: Lesson = {
    id: 'bool',
    group: 'Real numbers, bool & void',
    title: '_Bool and bool',
    icon: 'ToggleRight',
    color: '#ae3ec9',
    tagline: 'True or false, and how C treats any number as a condition.',
    minutes: 10,
    keyPoints: ["`if` really asks \"is this value zero?\": 0 is false, everything else is true.", "Comparisons and `&&`, `||`, `!` produce the `int` 0 or 1, not a `bool`.", "`1 < x < 5` does not mean what it says: write `1 < x && x < 5`.", "`bool`, `true` and `false` come from `<stdbool.h>` (built in from C23).", "Any value converted to `bool` becomes exactly 0 or 1.", "Print with `%d` or `b ? \"true\" : \"false\"`."],
    blocks: [
      { t: 'p', text: 'For a long time C had no boolean type: programmers used `int`, with 0 for false and anything else for true. C99 added `_Bool`, and the header `<stdbool.h>` gives it friendly names.' },
      { t: 'code', code: `#include <stdbool.h>

bool isReady = true;   // bool  = _Bool
bool isEmpty = false;  // true  = 1, false = 0` },
      { t: 'p', text: 'This lesson starts with how C decides "true" or "false" at all, because that rule is older than the `bool` type and still drives every `if` and `while`.' },

      { t: 'h', slug: 'how-if-tests-a-condition', text: 'How if tests a condition', id: 'truthiness' },
      { t: 'p', text: 'A CPU has no idea what "true" is. What it can do cheaply is **compare a number with 0** and then **jump** to another instruction depending on the result. C was designed to map directly onto that, so a condition in C is simply a value, and the rule is: **0 means false, any other value means true.**' },
      { t: 'p', text: 'For `if (n) puts("yes");` with `n` an `int`, gcc on x86-64 produces roughly:' },
      { t: 'code', code: `    cmpl  $0, n        # compare n with 0, set the zero flag ZF if equal
    je    .skip        # "jump if equal": n was 0, skip the body
    ...call puts...    # n was not 0: run the body
.skip:`, caption: 'An if is a compare with 0 plus a conditional jump.' },
      { t: 'table', head: ['Step', 'n = 0', 'n = -7'], rows: [
        ['1. Compare n with 0', 'equal: ZF = 1', 'not equal: ZF = 0'],
        ['2. `je` checks ZF', 'jumps past the body', 'does not jump'],
        ['3. Result', 'body skipped (false)', 'body runs (true)'],
      ] },
      { t: 'p', text: 'So `-7`, `1` and `256` are all equally "true": the CPU only checks *zero or not zero*. Any **scalar** value can be a condition: integers and `char`s are compared with 0, `float`/`double` with 0.0, and a pointer is false only when it is the null pointer.' },
      { t: 'table', head: ['Value', 'Treated as'], rows: [
        ['`0`, `0.0`, `-0.0`, `\'\\0\'`, `NULL`', 'false'],
        ['Anything else: `1`, `-7`, `3.5`, `1e-300`, `\'A\'`, `\'0\'` (48)', 'true'],
      ] },
      { t: 'example', id: 'bool-10', title: 'Which values are true?', explain: 'Each number from the stdin box is used directly as a condition. Only 0 is false. With the default input the output is:\n`0 -> false`\n`1 -> true`\n`-7 -> true`\n`256 -> true`\n`0.001 -> true`', stdin: '0 1 -7 256 0.001',
        code: `#include <stdio.h>

int main(void)
{
    double v;
    while (scanf("%lf", &v) == 1) {
        if (v)                                  // compared with 0.0
            printf("%g -> true\\n", v);
        else
            printf("%g -> false\\n", v);
    }
    return 0;
}
`, tryThis: ['Add -0 to the input: negative zero is still zero.', 'Add 1e-300: tiny, but not zero.'] },
      { t: 'note', tone: 'warn', title: '= is not ==', text: '`if (x = 5)` **assigns** 5 to x, and the condition is the assigned value 5, which is non-zero, so it is always true. Compare with `==`. gcc warns about this with `-Wall`.' },

      { t: 'h', slug: 'comparisons-produce-0-or-1', text: 'Comparisons produce 0 or 1', id: 'comparison-results' },
      { t: 'p', text: 'The relational operators `<`, `<=`, `>`, `>=` and the equality operators `==`, `!=` produce a value: **the `int` 1** if the comparison holds and **the `int` 0** if not. Not a `bool`: the result type is `int`, even in C23. The logical operators `!`, `&&` and `||` also produce the `int` 0 or 1.' },
      { t: 'p', text: 'Inside the CPU, `int r = a < b;` is a compare followed by an instruction that turns a flag into a number. On x86-64 that is `cmp a, b` then `setl al` ("set the byte to 1 if less, else 0"), then `movzbl` to widen that byte to a full `int`.' },
      { t: 'p', text: 'Because the result is an ordinary number, you can store it, print it with `%d`, or add results up. `&&` and `||` also **stop early**: in `a && b`, if `a` is 0, `b` is not evaluated at all.' },
      { t: 'example', id: 'bool-16', title: 'Booleans from comparisons', explain: 'Each comparison gives 0 or 1, and `sizeof(age >= 18)` is 4: the result is an `int`. With the default input 17 the output starts `age = 17`, `isAdult : false`, `isTeen  : true`.', stdin: '17',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int age;
    if (scanf("%d", &age) != 1)
        return 1;

    bool isAdult    = age >= 18;
    bool isTeen     = age >= 13 && age <= 19;
    bool canVote    = isAdult;

    printf("age = %d\\n", age);
    printf("isAdult : %s\\n", isAdult ? "true" : "false");
    printf("isTeen  : %s\\n", isTeen  ? "true" : "false");
    printf("canVote : %d\\n", canVote);
    printf("!canVote: %d\\n", !canVote);
    printf("sizeof(age >= 18) = %zu\\n", sizeof(age >= 18));
    return 0;
}
`, tryThis: ['Change the stdin value to 25, then 9, and re-run.'] },
      { t: 'sub', text: 'The chained comparison pitfall' },
      { t: 'p', text: 'In maths `1 < x < 5` means "x is between 1 and 5". In C it is read left to right as `(1 < x) < 5`. The first part is 0 or 1, and both 0 and 1 are less than 5, so the whole thing is **always 1**, whatever `x` is. gcc warns about the unparenthesised form with `-Wall`.' },
      { t: 'code', code: `if (1 < x < 5)          // WRONG: (1 < x) < 5, always true
if (1 < x && x < 5)     // right: both tests must hold` },
      { t: 'example', id: 'bool-20', edge: true, title: 'Is 100 between 1 and 5?', explain: 'The program does the chained form in its two real steps. For x = 100, `1 < x` is 1, and `1 < 5` is 1, so the chained form says "yes". The `&&` form tests both sides and says "no". The output is:\n`x = 100`\n`(1 < x) < 5   -> 1`\n`1 < x && x < 5 -> 0`', stdin: '100',
        code: `#include <stdio.h>

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1)
        return 1;

    int first = 1 < x;                       // step 1 of 1 < x < 5: 0 or 1
    printf("x = %d\\n", x);
    printf("(1 < x) < 5   -> %d\\n", first < 5);   // step 2: 0 or 1 is always < 5
    printf("1 < x && x < 5 -> %d\\n", 1 < x && x < 5);
    return 0;
}
`, tryThis: ['Try x = 3 (both 1) and x = -10 (still 1 for the chained form).', 'What does 5 > x > 1 give for x = 3?'] },

      { t: 'h', slug: 'bool-the-keyword', text: "_Bool: the keyword" },
      { t: 'typecard', name: "_Bool", kind: "bool", bytes: 1, range: "0 or 1", printf: "%d", literal: "0, 1", header: "none: built in since C99" },
      { t: 'p', text: "`_Bool` is the real built-in type, added in C99 (keyword page: [[kw:bool-keyword]]). Its odd name (underscore + capital) was chosen because names of that form are reserved for the language, so it could not clash with programs that had already defined their own `bool`." },
      { t: 'sub', text: 'Why C99 added it' },
      { t: 'p', text: 'Before C99 every project made its own: `typedef int bool;`, `#define TRUE 1`, or a `char` flag. These had real bugs. A flag stored in a `char` keeps only the low 8 bits, so the "true" value 256 becomes 0. And a test like `if (flag == TRUE)` fails when `flag` is 2, even though 2 is true in an `if`. A dedicated type that always holds exactly 0 or 1 removes both problems.' },
      { t: 'sub', text: 'How it is stored' },
      { t: 'p', text: '`sizeof(_Bool)` is 1 on gcc / x86-64: one byte (an address can only point at whole bytes, so a single bit is not possible). Only the patterns `0000 0000` and `0000 0001` are ever stored; the compiler relies on that and can use the byte directly as 0 or 1 without testing it again.' },
      { t: 'example', id: 'bool-28', title: "Using _Bool directly", explain: "No header needed. Any non-zero value becomes 1, so 255 is stored as 1.",
        code: `#include <stdio.h>

int main(void)
{
    _Bool on = 1, off = 0, from_number = 255;

    printf("on = %d, off = %d, from 255 = %d\\n", on, off, from_number);
    printf("sizeof(_Bool) = %zu\\n", sizeof(_Bool));
    return 0;
}
` },

      { t: 'h', slug: 'converting-to-bool-always-0-or-1', text: 'Converting to bool: always 0 or 1' },
      { t: 'p', text: 'Converting any scalar to `_Bool` follows the same rule as `if`: it asks "is this value zero?". 0 (or 0.0, or a null pointer) becomes 0; **everything else becomes 1**. On x86-64, `_Bool b = n;` compiles to `cmp n, 0` then `setne` ("set the byte to 1 if not equal").' },
      { t: 'p', text: 'This is different from every other integer conversion. Converting to `unsigned char` or `int` keeps bits ([[narrowing]]) or truncates a decimal fraction ([[float-to-int]]); converting to `_Bool` throws away everything except "zero or not".' },
      { t: 'table', head: ['Value', 'to `_Bool`', 'to `unsigned char`', 'to `int`'], rows: [
        ['42', '1', '42', '42'],
        ['256', '1', '0 (low 8 bits)', '256'],
        ['-3.7', '1', 'undefined (out of range)', '-3'],
        ['0.5', '1', '0', '0'],
        ['0', '0', '0', '0'],
      ] },
      { t: 'example', id: 'bool-33', title: 'bool converts everything to 0 or 1', explain: 'Assigning any non-zero value to a `bool` stores exactly 1. An `int` would keep the original number.',
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool a = 42;
    bool b = 0;
    bool c = -3.7;

    printf("bool a = 42   -> %d\\n", a);
    printf("bool b = 0    -> %d\\n", b);
    printf("bool c = -3.7 -> %d\\n", c);
    printf("sizeof(bool)  =  %zu byte\\n", sizeof(bool));
    return 0;
}
` },
      { t: 'example', id: 'bool-34', edge: true, title: "256: true for _Bool, 0 for a byte", explain: "Converting to `_Bool` asks only 'is it non-zero?', so 256 becomes **1**. Converting to `unsigned char` keeps the low 8 bits, and 256 is 0x100, so it becomes **0**. Using a byte as a flag silently turns 256 into false.",
        code: `#include <stdio.h>

int main(void)
{
    int n = 256;
    _Bool         flag = n;                  // non-zero -> 1
    unsigned char byte = (unsigned char)n;   // low 8 bits -> 0

    printf("_Bool         = %d\\n", flag);
    printf("unsigned char = %d\\n", byte);
    return 0;
}
`, tryThis: ['Try n = 512 and n = 257.'] },
      { t: 'example', id: 'bool-35', edge: true, title: "_Bool from 0.5", explain: "Converting a floating value to `_Bool` compares it with zero, so 0.5 gives **1**. Converting to `int` truncates toward zero instead, so 0.5 gives **0**. Even a tiny value like 1e-300 is true.",
        code: `#include <stdio.h>

int main(void)
{
    double half = 0.5;
    _Bool  b = half;             // non-zero -> 1
    int    i = (int)half;        // truncated -> 0

    printf("_Bool from 0.5 = %d\\n", b);
    printf("int   from 0.5 = %d\\n", i);
    printf("_Bool from 1e-300 = %d\\n", (_Bool)1e-300);
    return 0;
}
` },

      { t: 'h', slug: 'bool-from-stdbool-h', text: "bool: from <stdbool.h>" },
      { t: 'typecard', name: "bool", kind: "bool", bytes: 1, range: "false (0) or true (1)", printf: "%d, or b ? \"true\" : \"false\"", literal: "true, false", header: "<stdbool.h> (built in from C23)" },
      { t: 'p', text: "`bool` is the readable name to use in everyday code. Up to C17 it is not a keyword: `<stdbool.h>` is a tiny header that contains just a few macros." },
      { t: 'code', code: `#define bool  _Bool
#define true  1
#define false 0
#define __bool_true_false_are_defined 1`, caption: 'Essentially the whole of <stdbool.h> in C99–C17.' },
      { t: 'p', text: 'So after preprocessing, `bool ok = true;` is literally `_Bool ok = 1;`. Note that `true` is just the `int` 1, not a `bool`.' },
      { t: 'note', tone: 'info', title: 'C23 update', text: 'In C23, `bool`, `true` and `false` are real keywords, so the header is no longer needed, and `true`/`false` have type `bool`. Including `<stdbool.h>` is still harmless and keeps code portable to older compilers.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Flags and settings, results of checks (`is_valid`), loop conditions (`while (running)`)." },
      { t: 'example', id: 'bool-43', title: "A login flag", explain: "`!` flips a `bool`: `!0` is 1 and `!1` is 0.",
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool logged_in = false;
    printf("true = %d, false = %d\\n", true, false);

    printf("logged in? %s\\n", logged_in ? "yes" : "no");
    logged_in = !logged_in;                       // user signs in
    printf("logged in? %s\\n", logged_in ? "yes" : "no");
    return 0;
}
` },
      { t: 'example', id: 'bool-44', edge: true, title: "sizeof true is not sizeof(bool)", explain: "Up to C17, `true` is the macro for the `int` 1, so `sizeof true` is **4** while `sizeof(bool)` is **1**. In C23 `true` has type `bool` and both are 1.",
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    printf("sizeof(bool) = %zu\\n", sizeof(bool));
    printf("sizeof true  = %zu\\n", sizeof true);
    return 0;
}
` },

      { t: 'h', slug: 'bool-in-arithmetic-and-tests', text: 'bool in arithmetic and tests' },
      { t: 'p', text: 'A `bool` is a small integer type, so in arithmetic it is promoted to `int` like a `char` ([[integer-promotion]]). And because many functions return "0 means success" or "0 means equal", storing their result in a `bool` can read backwards.' },
      { t: 'example', id: 'bool-47', edge: true, title: "true + true", explain: "In arithmetic, `bool` values are promoted to `int`, so `true + true` is **2**. Storing that back in a `bool` turns it into 1 again. Adding up comparison results is a handy way to count how many conditions hold.",
        code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    int  n = true + true;
    bool b = true + true;

    printf("int  = true + true -> %d\\n", n);
    printf("bool = true + true -> %d\\n", b);

    int x = 7;
    int checks = (x > 0) + (x % 2 == 1) + (x > 10);
    printf("conditions true for 7: %d of 3\\n", checks);
    return 0;
}
` },
      { t: 'example', id: 'bool-48', edge: true, title: "Are the passwords the same?", explain: "`strcmp` returns **0** when the strings are equal ([[fn:strcmp]]), so storing its result in a `bool` gives `false` for a match and `true` for a mismatch, the exact opposite of what the name suggests. Write `strcmp(a, b) == 0`. A pointer also converts to `bool`: `NULL` is false, anything else true.",
        code: `#include <stdio.h>
#include <stdbool.h>
#include <string.h>

int main(void)
{
    const char *typed = "secret", *stored = "secret";

    bool wrong = strcmp(typed, stored);          // 0 when equal!
    bool right = strcmp(typed, stored) == 0;
    printf("bool same = strcmp(...)      -> %d\\n", wrong);
    printf("bool same = strcmp(...) == 0 -> %d\\n", right);

    const char *missing = NULL;
    bool has_name = missing;                     // NULL -> false
    printf("pointer NULL as bool -> %d\\n", has_name);
    return 0;
}
` },
      { t: 'note', tone: 'tip', title: 'Printing a bool', text: 'There is no `%b` for bools in `printf` (C23 added `%b`, but for *binary* integers). Print with `%d` (gives 0/1) or use `b ? "true" : "false"` with `%s`.' },

      ...boolAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "ToggleRight", "title": "Settings and feature flags", "text": "Apps store choices like `dark_mode`, `notifications_on` and `is_admin` as booleans."}, {"icon": "ShieldCheck", "title": "Validation", "text": "Functions such as `is_valid_email()` or `is_leap_year()` answer yes/no questions with a `bool`."}, {"icon": "Gamepad2", "title": "Game state", "text": "`is_game_over`, `is_paused` and `has_key` drive what a game does next."}] },
      { t: 'example', id: 'bool-52', title: "Leap-year checker", explain: "A function that returns `bool` reads like a question. The stdin box holds several years; the loop checks each one.", stdin: "2024 1900 2000 2026",
        code: `#include <stdio.h>
#include <stdbool.h>

bool is_leap(int year)
{
    return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
}

int main(void)
{
    int year;
    while (scanf("%d", &year) == 1)
        printf("%d: %s\\n", year, is_leap(year) ? "leap year" : "not a leap year");
    return 0;
}
`, tryThis: ["Add your birth year to the stdin box."] },
    ],
  };
