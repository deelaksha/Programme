import type { Block } from '../lessons';

export const charAssessment: Block[] = [
  { t: 'h', slug: 'char-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can treat a `char` both as a character and as a number, use the ASCII layout, read characters safely with `scanf` and handle signed and unsigned bytes. Each exercise is graded by compiling and running your program and comparing what it prints with the expected output.' },

  { t: 'exercise', id: 'asm-char-ex-code-and-next', kind: 'complete', level: 'easy', title: 'Print a letter, its ASCII code and the next letter',
    task: 'The program prints the letter stored in `letter`. Add two lines: one that prints its ASCII code with `%d`, and one that prints the next letter of the alphabet by adding 1. The output must be:\n`letter: G`\n`code  : 71`\n`next  : H`',
    starter: `#include <stdio.h>

int main(void)
{
    char letter = 'G';

    printf("letter: %c\\n", letter);
    // TODO: print the code, then the next letter
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    char letter = 'G';

    printf("letter: %c\\n", letter);
    printf("code  : %d\\n", letter);
    printf("next  : %c\\n", letter + 1);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'printf\\s*\\([^;]*%d[^;]*\\bletter\\b', message: 'Print the code of `letter` itself with `%d`.' },
      { pattern: '\\bletter\\s*\\+\\s*1\\b', message: 'Compute the next letter as `letter + 1`.' },
    ],
    hints: ['The same variable prints as a character with `%c` and as a number with `%d`.', '`letter + 1` is the int 72; `%c` shows it as `H`.'],
    explain: 'A `char` is a small number ([[char-is-a-number]]): `\'G\'` is stored as 71. `%c` and `%d` are two views of the same value, and `letter + 1` is computed as an `int` and shown as the next character.' },

  { t: 'exercise', id: 'asm-char-ex-leftover-newline', kind: 'fix', level: 'easy', title: 'Fix the T-shirt order that reads the newline as the size',
    task: 'This program reads a quantity and then a size letter, such as:\n`3`\n`L`\nIt should print `3 x size L`, but instead of `L` it prints a line break, because `%c` reads the newline left behind after the number. Fix the second `scanf` so it skips whitespace first. Invalid input prints `invalid order` and exits with status 1.',
    starter: `#include <stdio.h>

int main(void)
{
    int qty;
    char size;

    if (scanf("%d", &qty) != 1) {
        printf("invalid order\\n");
        return 1;
    }
    if (scanf("%c", &size) != 1) {
        printf("invalid order\\n");
        return 1;
    }
    printf("%d x size %c\\n", qty, size);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int qty;
    char size;

    if (scanf("%d", &qty) != 1) {
        printf("invalid order\\n");
        return 1;
    }
    if (scanf(" %c", &size) != 1) {
        printf("invalid order\\n");
        return 1;
    }
    printf("%d x size %c\\n", qty, size);
    return 0;
}
`,
    tests: [
      { stdin: '3\nL\n', label: 'size on the next line' },
      { stdin: '10 M', label: 'separated by a space' },
      { stdin: '1\n\n\n  S', label: 'blank lines before the size' },
      { stdin: '2', label: 'size missing' },
      { stdin: 'XL', label: 'no quantity' },
    ],
    hints: ['`%d` stops at the newline and leaves it in the input. `%c` takes the very next byte, whatever it is.', 'A space before `%c` in the format, `" %c"`, skips any spaces, tabs and newlines first ([[leftover-newline]]).'],
    explain: 'Unlike `%d`, `%c` does not skip whitespace. The space in `" %c"` tells `scanf` to skip all whitespace, so the size letter is read even after a newline or blank lines.' },

  { t: 'exercise', id: 'asm-char-ex-atbash', kind: 'modify', level: 'medium', title: 'Turn a letter-position program into an Atbash mirror',
    task: 'The program reads a lowercase letter and prints its position in the alphabet. Change it to print the letter\'s **mirror** instead (the Atbash cipher): `a` ↔ `z`, `b` ↔ `y`, `c` ↔ `x` and so on. For input `c` it must print:\n`\'c\' mirrors to \'x\'`\nThe input is always a lowercase letter; empty input exits with status 1.',
    starter: `#include <stdio.h>

int main(void)
{
    char c;
    if (scanf(" %c", &c) != 1)
        return 1;

    printf("'%c' is letter %d\\n", c, c - 'a' + 1);
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    char c;
    if (scanf(" %c", &c) != 1)
        return 1;

    printf("'%c' mirrors to '%c'\\n", c, 'z' - (c - 'a'));
    return 0;
}
`,
    tests: [
      { stdin: 'c', label: 'c' },
      { stdin: 'a', label: 'first letter' },
      { stdin: 'z', label: 'last letter' },
      { stdin: 'm', label: 'middle: m' },
      { stdin: 'n', label: 'middle: n' },
      { stdin: '', label: 'empty input' },
    ],
    hints: ['`c - \'a\'` is how far the letter is from the start of the alphabet (0 for `a`).', 'Go the same distance back from the end: `\'z\' - (c - \'a\')`, printed with `%c`.'],
    explain: 'Letters are consecutive in [[ascii]], so `c - \'a\'` is the distance from `a`. Subtracting that distance from `\'z\'` gives the letter the same distance from the end.' },

  { t: 'exercise', id: 'asm-char-ex-byte-views', kind: 'write', level: 'medium', title: 'Show one byte as unsigned char, signed char and hex',
    task: 'The starter reads a byte value from 0 to 255 into an `int`. Store it in an `unsigned char` and in a `signed char`, then print both and the byte in two-digit upper-case hex. On x86-64 Linux with gcc (which keeps the low 8 bits when a value is stored in a `signed char`), input `233` prints:\n`unsigned char: 233`\n`signed char  : -23`\n`hex          : E9`\nIf the input is not a number, the program exits with status 1.',
    starter: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;

    // TODO: store n in an unsigned char and a signed char, then print them
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;

    unsigned char u = n;
    signed char s = n;

    printf("unsigned char: %d\\n", u);
    printf("signed char  : %d\\n", s);
    printf("hex          : %02X\\n", u);
    return 0;
}
`,
    tests: [
      { stdin: '233', label: 'Latin-1 e acute' },
      { stdin: '65', label: 'ASCII letter A' },
      { stdin: '127', label: 'largest signed value' },
      { stdin: '128', label: 'top bit set' },
      { stdin: '255', label: 'all bits set' },
      { stdin: 'byte', label: 'invalid input' },
    ],
    hints: ['Both variables get the same 8 bits; only the meaning of the top bit differs.', 'A `signed char` or `unsigned char` passed to `printf` is promoted to `int`, so `%d` prints it. Use `%02X` with the `unsigned char` for the hex.'],
    explain: 'The same byte is read as 0..255 by `unsigned char` and as −128..127 by `signed char`: a pattern with the top bit set reads as its unsigned value minus 256 (233 − 256 = −23). This is the difference that makes plain `char` behave differently on x86 and ARM ([[char-signedness]]).' },

  { t: 'exercise', id: 'asm-char-ex-clock-digits', kind: 'write', level: 'hard', title: 'Convert a four-digit clock time to minutes',
    task: 'A door-lock keypad sends a time as four digit characters, such as `0930` for 9:30. The starter reads the four characters `h1`, `h2`, `m1`, `m2` (and prints `need 4 digits` and exits with status 1 if fewer arrive). Turn each digit character into its value with `- \'0\'`, then print the time, the minutes since midnight and the minutes left until midnight (1440 minutes in a day). For `0930` the output is:\n`time: 09:30`\n`minutes since midnight: 570`\n`minutes until midnight: 870`\nThe input is always a valid time from `0000` to `2359`.',
    starter: `#include <stdio.h>

int main(void)
{
    char h1, h2, m1, m2;
    if (scanf(" %c%c%c%c", &h1, &h2, &m1, &m2) != 4) {
        printf("need 4 digits\\n");
        return 1;
    }

    // TODO: convert the digits and print the three lines
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    char h1, h2, m1, m2;
    if (scanf(" %c%c%c%c", &h1, &h2, &m1, &m2) != 4) {
        printf("need 4 digits\\n");
        return 1;
    }

    int hours   = (h1 - '0') * 10 + (h2 - '0');
    int minutes = (m1 - '0') * 10 + (m2 - '0');
    int since   = hours * 60 + minutes;

    printf("time: %02d:%02d\\n", hours, minutes);
    printf("minutes since midnight: %d\\n", since);
    printf("minutes until midnight: %d\\n", 1440 - since);
    return 0;
}
`,
    tests: [
      { stdin: '0930', label: 'morning' },
      { stdin: '0000', label: 'midnight' },
      { stdin: '2359', label: 'one minute to midnight' },
      { stdin: '1200', label: 'noon' },
      { stdin: '  1745\n', label: 'leading spaces' },
      { stdin: '12', label: 'too short' },
    ],
    hints: ['The character `\'9\'` is 57, not 9; `\'9\' - \'0\'` is 9 because digits are consecutive.', 'Two digits make a number: tens digit × 10 + units digit. Then hours × 60 + minutes.'],
    explain: 'The C standard guarantees that `\'0\'`..`\'9\'` are consecutive, so `c - \'0\'` turns any digit character into its value on every system. Combining tens and units gives the hours and minutes, and the rest is integer arithmetic.' },

  { t: 'quiz', id: 'asm-char-quiz', title: 'char: assessment', questions: [
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    char c = 'A';
    printf("%c %d\\n", c + 2, c + 2);
    return 0;
}
`, options: ['C 67', 'A 65', 'C 66', 'B 67'], answer: 0,
      why: '`\'A\'` is 65, so `c + 2` is 67, which `%c` shows as `C` and `%d` as 67.',
      wrong: ['', 'The `+ 2` is applied before printing.', '`A` + 2 is 67; 66 is `B`.', '67 is `C`; `B` is 66.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    printf("%d %d\\n", '7', '7' - '0');
    return 0;
}
`, options: ['55 7', '7 7', '7 0', '55 48'], answer: 0,
      why: 'The character `\'7\'` has ASCII code 55. Subtracting `\'0\'` (48) gives its digit value, 7.',
      wrong: ['', '`%d` prints the character\'s code, not the digit it shows.', '`\'7\' - \'0\'` is 55 − 48 = 7.', '48 is the code of `\'0\'`; the subtraction gives 7.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    char c = 'a';
    printf("%zu %zu %zu\\n", sizeof c, sizeof 'a', sizeof "a");
    return 0;
}
`, options: ['1 4 2', '1 1 1', '1 1 2', '1 4 1'], answer: 0,
      why: '`c` is a `char` (1 byte). A character literal has type `int` in C (4 bytes). `"a"` is a string: `a` plus the hidden `\\0`, 2 bytes.',
      wrong: ['', 'In C `\'a\'` is an `int`, and the string has a terminating `\\0`.', 'In C (unlike C++) `\'a\'` has type `int`.', 'The string `"a"` also holds the `\\0` that ends it.'] },
    { q: 'What does this print?', output: true, code: `#include <stdio.h>

int main(void)
{
    unsigned char u = 250;
    u = u + 10;
    printf("%d\\n", u);
    return 0;
}
`, options: ['4', '260', '-6', '255'], answer: 0,
      why: '`u + 10` is computed as the `int` 260; storing it back into an `unsigned char` keeps the low 8 bits: 260 − 256 = 4.',
      wrong: ['', '260 does not fit in 8 bits; only 0..255 can be stored.', 'An `unsigned char` is never negative.', 'Unsigned values wrap around; they do not stop at the maximum.'] },
    { q: 'What does this print on x86-64 Linux with gcc?', output: true, code: `#include <stdio.h>

int main(void)
{
    signed char s = -1;
    unsigned char u = s;
    printf("%d %d\\n", s, u);
    return 0;
}
`, options: ['-1 255', '-1 -1', '255 255', '-1 1'], answer: 0,
      why: 'Both hold the bits `11111111`. As `signed char` that is −1, as `unsigned char` it is 255.',
      wrong: ['', 'An `unsigned char` cannot be negative: −1 converts to 255.', '`s` is signed, so it reads the pattern as −1.', 'Conversion keeps the value modulo 256: −1 becomes 255, not 1.'] },
    { q: 'Why does `getchar()` return an `int` instead of a `char`?', options: [
      'It must return every byte value 0..255 and also `EOF`, a 257th value that no byte can equal',
      'Because `int` is faster than `char`',
      'Because characters are stored as 4 bytes in memory',
      'So that it can return Unicode characters'], answer: 0,
      why: 'Storing the result in a `char` squeezes `EOF` and the byte 0xFF into the same 8 bits ([[eof]]).',
      wrong: ['', 'Speed is not the reason; a `char` cannot represent 257 different values.', 'A `char` is 1 byte; only the return value needs more room.', '`getchar` reads one byte at a time, not whole Unicode characters.'] },
    { q: 'What is the difference between `\'A\'` and `"A"`?', options: [
      '`\'A\'` is one character (the number 65); `"A"` is a string of 2 bytes: `A` and `\\0`',
      'There is none; both are the letter A',
      '`"A"` is one byte and `\'A\'` is two',
      '`\'A\'` is only allowed inside `printf`'], answer: 0,
      why: 'Single quotes make a character constant, double quotes a string with a terminating `\\0`.',
      wrong: ['', 'They have different types and sizes and are not interchangeable.', 'It is the other way round, and `\'A\'` itself has type `int` in C.', 'Character constants can be used anywhere a number can.'] },
    { q: 'Is plain `char` signed or unsigned?', options: [
      'The platform decides: signed with gcc on x86-64, unsigned on ARM Linux',
      'Always signed',
      'Always unsigned',
      'It has no sign; it can only hold letters'], answer: 0,
      why: 'The standard leaves it to each platform ([[char-signedness]]). `CHAR_MIN` tells you which: −128 or 0.',
      wrong: ['', 'On ARM Linux (Raspberry Pi, Android) it is unsigned.', 'On x86 it is signed.', 'A `char` is a 1-byte integer type; letters are just numbers.'] },
    { q: 'Why should a `char` be converted with `(unsigned char)c` before calling `isalpha(c)`?', options: [
      'The `<ctype.h>` functions accept only `EOF` or 0..255; a negative `char` (a byte above 127 on x86) is undefined behaviour',
      'Because `isalpha` only works on upper-case letters',
      'To make the call faster',
      'It is not needed; `isalpha` accepts any `char`'], answer: 0,
      why: 'On x86 a byte such as 0xE9 is −23 as a plain `char`, which is outside the allowed range.',
      wrong: ['', '`isalpha` works on both cases.', 'The cast changes the value range, not the speed.', 'Negative values other than `EOF` are not allowed.'] },
  ] },
];
