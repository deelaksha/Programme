import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'io',
  group: 'Input and output',
  title: 'Input and output',
  icon: 'Keyboard',
  color: '#0b7285',
  tagline: 'printf, scanf, getchar and fgets: what each one reads, what it leaves behind, and how to read input safely.',
  minutes: 70,
  keyPoints: [
    'Every program starts with three streams: `stdin` (input), `stdout` (normal output) and `stderr` (error messages). The shell can redirect each one to a file or another program.',
    '`printf` returns the number of characters it wrote; the format string decides how each argument is converted, and a specifier that does not match its argument\'s type is undefined.',
    '`scanf` needs the **address** of each variable (`&x`), returns how many values it stored (or `EOF`), and stops at the first character that does not fit, leaving it in the input.',
    'Numeric conversions and `%s` skip leading whitespace; `%c` and `%[` do not. A space in the format skips any amount of whitespace, including newlines.',
    '`fgets(buf, size, stdin)` reads at most `size - 1` characters and keeps the `\\n` if the line fitted; remove it with `buf[strcspn(buf, "\\n")] = \'\\0\'`.',
    'After `scanf("%d")`, the Enter key is still in the input: the next `fgets` or `%c` reads it. Skip it explicitly, or read every line with `fgets` and convert with `sscanf` or `strtol`.',
    'Always check the return value of an input function before you use what it stored.',
  ],
  blocks: [
    { t: 'p', text: 'Almost every program you have run so far printed something with `printf`, and some read a number with `scanf`. This lesson looks at both properly, together with the character and line functions, so that you can predict exactly what your program reads and prints, including when the user types something unexpected.' },
    { t: 'p', text: 'The detailed rules of each function live on its reference card ([[fn:printf]], [[fn:scanf]], [[fn:getchar]], [[fn:fgets]]) and every conversion specifier has its own card ([[fmt:d-i]], [[fmt:f]], [[fmt:s]]…). Here you learn how they work together, with an **input-buffer lab** that shows which characters each call consumes and which it leaves for the next one.' },
    { t: 'note', tone: 'info', title: 'Before you start', text: 'You should know how `printf` and `scanf` look ([[main-function]], [[fn:printf]]), what `EOF` is and why `getchar` returns `int` ([[eof]]), and that characters are small numbers ([[char-is-a-number]]).' },
    { t: 'table', head: ['Task', 'Function', 'Reference'], rows: [
      ['print formatted text', '`printf`, `fprintf(stderr, …)`', '[[fn:printf]], [[fn:fprintf]]'],
      ['print a string or a character', '`puts`, `putchar`', '[[fn:puts]], [[fn:putchar]]'],
      ['read formatted values', '`scanf`', '[[fn:scanf]], [[fmt:scanf-only]]'],
      ['read one character', '`getchar`', '[[fn:getchar]]'],
      ['read a whole line', '`fgets`', '[[fn:fgets]]'],
      ['convert text you already read', '`sscanf`, `strtol`, `strtod`', '[[fn:sscanf]], [[fn:strtol-strtod]]'],
      ['format into a string', '`snprintf`', '[[fn:snprintf]]'],
    ] },

    /* ───────────────────────── streams ───────────────────────── */
    { t: 'h', slug: 'standard-streams', text: 'stdin, stdout and stderr', id: 'standard-streams' },
    { t: 'p', text: 'A C program does not talk to the keyboard or the screen directly. When it starts, the C library gives it three **streams**, declared in `<stdio.h>`:' },
    { t: 'table', head: ['Stream', 'Used by', 'Normally connected to', 'Buffering (glibc)'], rows: [
      ['`stdin`', '`scanf`, `getchar`, `fgets(…, stdin)`', 'the keyboard', 'line by line from a terminal'],
      ['`stdout`', '`printf`, `puts`, `putchar`', 'the terminal', 'line-buffered to a terminal, fully buffered to a file or pipe'],
      ['`stderr`', '`fprintf(stderr, …)`, `perror`', 'the terminal', 'unbuffered: written immediately'],
    ] },
    { t: 'p', text: 'Because the program only sees streams, the shell can connect them elsewhere without any change to the program: `./prog < numbers.txt` makes `stdin` read the file, `./prog > out.txt` sends `stdout` to a file, `./prog 2> errors.txt` sends `stderr` to a file, and `./a | ./b` connects the `stdout` of `a` to the `stdin` of `b`. In this course the **stdin** box under each editor plays the part of the keyboard: whatever it contains is what the program reads, and the end of the box is the end of input.' },
    { t: 'sub', text: 'Why error messages go to stderr' },
    { t: 'p', text: 'If a program writes its results to `stdout` and its complaints to `stderr`, a user who redirects the results into a file still sees the complaints on the screen, and the file contains only valid data. Combine that with a non-zero exit status ([[exit-status]]) and scripts can tell success from failure.' },
    { t: 'p', text: 'Output to `stdout` is **buffered**: `printf` puts characters into a block of memory, and the C library writes the block out when it fills up, when a `\\n` is printed to a terminal, when the program reads from `stdin`, when you call `fflush(stdout)`, or when the program exits normally. The full rules are on [[streams-buffers]]. The consequence you will meet: if a program crashes, text that was still in the `stdout` buffer is lost, while `stderr` text was already written.' },
    { t: 'example', id: 'io-streams-1', title: 'Results to stdout, problems to stderr', stdin: '12 0\n',
      explain: 'The quotient goes to `stdout`; the error goes to `stderr` and the program returns 1. The output panel shows both streams. Try `12 4` in the stdin box.',
      code: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) {
        fprintf(stderr, "error: expected two whole numbers\\n");
        return 1;
    }
    if (b == 0) {
        fprintf(stderr, "error: cannot divide %d by zero\\n", a);
        return 1;
    }
    printf("%d / %d = %d remainder %d\\n", a, b, a / b, a % b);
    return 0;
}` },

    /* ───────────────────────── printf ───────────────────────── */
    { t: 'h', slug: 'printf-in-depth', text: 'printf in depth', id: 'printf-output' },
    { t: 'p', text: '`printf(format, args…)` copies the **format string** to `stdout`, replacing each conversion specification (starting with `%`) by the next argument, converted to text. How printf walks the string and fetches arguments is explained once, on [[format-string]] and [[varargs]]; this page is about using it well.' },
    { t: 'sub', text: 'Anatomy of a conversion specification' },
    { t: 'p', text: '`%[flags][width][.precision][length]conversion`: only the `%` and the conversion letter are required.' },
    { t: 'table', head: ['Part', 'Examples', 'Effect', 'Card'], rows: [
      ['flags', '`-` `+` `0` space `#`', 'left-align, always show a sign, pad with zeros, …', '[[fmt:left-align]], [[fmt:plus-sign]], [[fmt:zero-pad]]'],
      ['width', '`%8d`, `%*d`', 'minimum number of characters; padded with spaces', '[[fmt:width]], [[fmt:star]]'],
      ['precision', '`%.2f`, `%.3s`', 'digits after the point; maximum characters of a string', '[[fmt:precision]]'],
      ['length', '`hh` `h` `l` `ll` `z` `t` `j` `L`', 'the argument\'s exact type', '[[fmt:ld-lld]], [[fmt:zu]], [[fmt:hd-hhd]]'],
      ['conversion', '`d` `u` `x` `o` `c` `s` `f` `e` `g` `p` `%`', 'how to print it', '[[fmt:d-i]], [[fmt:x]], [[fmt:f]], [[fmt:s]], [[fmt:p]], [[fmt:percent]]'],
    ] },
    { t: 'p', text: 'Step through a format below: each specification is split into its parts, matched with its argument and turned into text. Edit the format and the arguments; the last examples show `snprintf` truncation and what happens when an argument does not match its specification.' },
    { t: 'visual', name: 'formatLab', preset: 'basic' },
    { t: 'example', id: 'io-printf-1', title: 'A formatted table', explain: '`%-10s` left-aligns the name in 10 columns, `%5d` right-aligns the quantity in 5, `%8.2f` gives 8 columns with 2 decimals. The `|` characters make the widths visible.',
      code: `#include <stdio.h>

int main(void)
{
    const char *item[] = { "pen", "notebook", "backpack" };
    int qty[] = { 12, 3, 1 };
    double price[] = { 0.5, 2.75, 34.9 };

    printf("|%-10s|%5s|%8s|\\n", "item", "qty", "total");
    for (int i = 0; i < 3; i++)
        printf("|%-10s|%5d|%8.2f|\\n", item[i], qty[i], qty[i] * price[i]);

    printf("\\n%+d %+d   %05d   %x %X %#x   %o   %e   %g\\n", 7, -7, 42, 255, 255, 255, 8, 1234.5, 0.0001);
    printf("%.3s|%c|%%|%zu\\n", "abcdef", 'A', sizeof(int));
    return 0;
}` },
    { t: 'sub', text: 'printf returns a count' },
    { t: 'p', text: 'printf returns the number of characters it wrote, or a negative value on an output error. You can use it to underline a title or to line up columns:' },
    { t: 'example', id: 'io-printf-2', title: 'Using the return value', explain: '`printf` wrote 15 characters (the `\\n` counts), so the loop prints 14 dashes under the title.',
      code: `#include <stdio.h>

int main(void)
{
    int n = printf("Monthly report\\n");
    for (int i = 0; i < n - 1; i++)
        putchar('-');
    putchar('\\n');
    printf("printf returned %d\\n", n);
    return 0;
}` },
    { t: 'sub', text: 'Rules that prevent wrong output' },
    { t: 'list', items: [
      '**Match every specifier to its argument\'s type.** `printf("%d", 3.5)` and `printf("%f", 3)` are undefined: printf reads the argument from the place where a value of the stated type would be ([[varargs]]). gcc\'s `-Wall` (`-Wformat`) catches these; do not ignore the warning.',
      '**Give as many arguments as specifiers.** A missing argument is undefined; extra arguments are evaluated and ignored.',
      '**`%f` prints both `float` and `double`**: a `float` argument is promoted to `double` ([[fmt:f]]). `%lf` means the same in printf; `%Lf` is for `long double` ([[fmt:lf-long-double]]).',
      '**Never pass user text as the format**: `printf(name)` treats any `%` in the name as a specifier. Write `printf("%s", name)` or `fputs(name, stdout)`.',
      '**To print a `%`, write `%%`.**',
    ] },
    { t: 'p', text: '`puts(s)` prints a string and adds a `\\n`; `putchar(c)` prints one character. Both are simpler and faster than printf when there is nothing to format ([[fn:puts]], [[fn:putchar]]).' },

    /* ───────────────────────── scanf ───────────────────────── */
    { t: 'h', slug: 'reading-values-with-scanf', text: 'Reading values with scanf', id: 'scanf-input' },
    { t: 'p', text: '`scanf(format, &a, &b, …)` reads characters from `stdin`, converts them according to the format, and stores each result through the **address** you pass. It needs addresses because a function receives copies of its arguments: to change your variable it must know where the variable lives. `&x` is the address of `x` ([[op:address-dereference]]); for an array of `char`, the array name already is an address, so `%s` takes `name`, not `&name`.' },
    { t: 'sub', text: 'What scanf does, character by character' },
    { t: 'list', items: [
      '**Whitespace in the format** (a space, `\\n` or tab) skips any amount of whitespace in the input, including none and including newlines.',
      '**An ordinary character in the format** (such as `-` or `,`) must match the next input character exactly; otherwise scanf stops.',
      '**A conversion** first skips leading whitespace (except `%c`, `%[` and `%n`), then reads the longest sequence of characters that can form the value, converts it and stores it.',
      'It **stops at the first character that does not fit** and leaves that character in the input for the next read.',
      'It **returns the number of values stored**: 0 if the first conversion failed, or `EOF` (a negative value, -1 with glibc) if the input ended before anything was converted.',
    ] },
    { t: 'p', text: 'The lab simulates exactly these rules on a stdin buffer. Pick a scenario, then step through the calls: coloured cells are consumed by that call (pale ones are whitespace it skipped), grey cells are still waiting. Edit the input or the format to try your own. **Check with the real compiler** builds the same calls as a C program and runs it with gcc.' },
    { t: 'visual', name: 'inputLab', preset: 'scanf' },
    { t: 'sub', text: 'The specifiers scanf needs' },
    { t: 'table', head: ['Variable', 'scanf', 'printf', 'Why they differ'], rows: [
      ['`int x`', '`%d`', '`%d`', ''],
      ['`unsigned u`', '`%u`', '`%u`', ''],
      ['`long l`', '`%ld`', '`%ld`', ''],
      ['`float f`', '`%f`', '`%f`', ''],
      ['`double d`', '**`%lf`**', '`%f` (or `%lf`)', 'scanf gets an address, so it must know whether to write 4 or 8 bytes ([[fmt:scanf-only]])'],
      ['`char c`', '`" %c"`', '`%c`', 'the space skips the leftover Enter'],
      ['`char s[20]`', '`%19s`', '`%s`', 'the width stops a long word overflowing the array'],
    ] },
    { t: 'example', id: 'io-scanf-1', title: 'Checking what scanf returns', stdin: '3 4.5 kg\n',
      explain: 'scanf returns 3 when all three values were stored. Try `3 abc`: it returns 1, because `%lf` fails at `a` and stops. Try an empty stdin box: it returns -1 (EOF).',
      code: `#include <stdio.h>

int main(void)
{
    int count;
    double weight;
    char unit[8];
    int got = scanf("%d %lf %7s", &count, &weight, unit);
    printf("scanf returned %d\\n", got);
    if (got == 3)
        printf("%d items of %.2f %s = %.2f %s\\n", count, weight, unit, count * weight, unit);
    else
        printf("could not read all three values\\n");
    return 0;
}` },
    { t: 'note', tone: 'warn', title: '%s without a width is gets() all over again', text: '`scanf("%s", name)` writes as many characters as the user types, past the end of `name` if the word is long enough: a buffer overflow. Always give a width one less than the array size (`%19s` for `char name[20]`), leaving room for the `\'\\0\'`.' },
    { t: 'exercise', id: 'io-ex-sum', kind: 'complete', title: 'Refuse bad input',
      task: 'The program should print `sum = 7` for the input `3 4`. If the input does not start with two whole numbers it must print `please type two whole numbers` and return 1. Complete the condition.',
      starter: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (0 /* TODO: replace 0 with a test: did scanf store both numbers? */) {
        printf("please type two whole numbers\\n");
        return 1;
    }
    printf("sum = %d\\n", a + b);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) {
        printf("please type two whole numbers\\n");
        return 1;
    }
    printf("sum = %d\\n", a + b);
    return 0;
}`,
      tests: [{ stdin: '3 4\n' }, { stdin: '-10\n25\n' }, { stdin: '3 x\n' }, { stdin: '' }, { stdin: 'x 3\n', label: 'starts with a non-number' }, { stdin: '5\n', label: 'only one number' }, { stdin: '0 0\n' }],
      hints: ['Call `scanf` inside the condition.', 'scanf returns how many values it stored; you need exactly 2.'] },
    { t: 'exercise', id: 'io-ex-lf', kind: 'fix', title: 'A double read with the wrong specifier',
      task: 'For the input `2.5` this program should print `area = 19.63`, the area of a circle with radius 2.5. It prints 0.00. Fix the scanf call.',
      starter: `#include <stdio.h>

int main(void)
{
    double r = 0;
    scanf("%f", &r);
    printf("area = %.2f\\n", 3.14159265 * r * r);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    double r = 0;
    scanf("%lf", &r);
    printf("area = %.2f\\n", 3.14159265 * r * r);
    return 0;
}`,
      tests: [{ stdin: '2.5\n' }, { stdin: '1\n' }, { stdin: '10\n' }, { stdin: '0\n' }, { stdin: '0.5\n' }],
      hints: ['Read the compiler warning: what type does `%f` expect in scanf?', 'In scanf, `%f` stores a `float` (4 bytes); a `double` needs `%lf`.'],
      explain: 'With `%f`, scanf writes a 4-byte `float` into the first 4 bytes of the 8-byte `double`. On x86-64 those are the low bits of the mantissa, so the double stays almost exactly 0. Strictly, the mismatch is undefined behaviour.' },

    /* ───────────────────────── characters ───────────────────────── */
    { t: 'h', slug: 'one-character-at-a-time', text: 'One character at a time: getchar and putchar', id: 'char-io' },
    { t: 'p', text: '`getchar()` returns the next character of the input as an `unsigned char` value converted to `int` (0 to 255), or `EOF` when there is nothing left. Why the result must be stored in an `int`, not a `char`, is explained on [[eof]]. `putchar(c)` writes one character.' },
    { t: 'p', text: 'Together they give the standard pattern for processing any input, whatever its length:' },
    { t: 'code', code: `int c;
while ((c = getchar()) != EOF) {
    /* use c */
}`, caption: 'Read until the input ends' },
    { t: 'p', text: 'The inner parentheses matter: `!=` has higher precedence than `=` ([[precedence]]), so without them `c` would get the result of the comparison, 0 or 1.' },
    { t: 'visual', name: 'inputLab', preset: 'chars' },
    { t: 'example', id: 'io-char-1', title: 'Counting characters, words and lines', stdin: 'the quick brown fox\njumps over\n\nthe lazy dog\n',
      explain: 'A word starts wherever a non-space character follows a space (or the start). This is the core of the Unix `wc` command.',
      code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c, chars = 0, words = 0, lines = 0, inWord = 0;
    while ((c = getchar()) != EOF) {
        chars++;
        if (c == '\\n')
            lines++;
        if (isspace(c))
            inWord = 0;
        else if (!inWord) {
            inWord = 1;
            words++;
        }
    }
    printf("%d lines, %d words, %d characters\\n", lines, words, chars);
    return 0;
}`,
      tryThis: ['Add two spaces between words: does the word count change?', 'Remove the final newline from the stdin box: which count changes?'] },
    { t: 'example', id: 'io-char-2', title: 'A filter: copy input to output, changed', stdin: 'Hello, World! 2025\n',
      explain: 'A **filter** reads stdin and writes a transformed copy to stdout. This one swaps the case of letters and replaces digits with `#`.',
      code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    while ((c = getchar()) != EOF) {
        if (isupper(c))
            putchar(tolower(c));
        else if (islower(c))
            putchar(toupper(c));
        else if (isdigit(c))
            putchar('#');
        else
            putchar(c);
    }
    return 0;
}` },
    { t: 'exercise', id: 'io-ex-vowels', kind: 'write', title: 'Count the vowels',
      task: 'Read the whole input with `getchar` and print how many vowels it contains (a, e, i, o, u, upper or lower case) as `vowels = N`. For `Programming in C` the answer is `vowels = 4`.',
      starter: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int vowels = 0;
    /* read every character until EOF */
    printf("vowels = %d\\n", vowels);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int vowels = 0;
    int c;
    while ((c = getchar()) != EOF) {
        int l = tolower(c);
        if (l == 'a' || l == 'e' || l == 'i' || l == 'o' || l == 'u')
            vowels++;
    }
    printf("vowels = %d\\n", vowels);
    return 0;
}`,
      tests: [{ stdin: 'Programming in C\n' }, { stdin: 'AEIOU aeiou\n' }, { stdin: 'rhythm\n' }, { stdin: '' }, { stdin: 'one\ntwo\nthree\n', label: 'several lines' }, { stdin: 'Queue', label: 'no newline at the end' }],
      hints: ['Use the `while ((c = getchar()) != EOF)` pattern.', '`tolower(c)` lets you compare against lowercase letters only.'] },

    /* ───────────────────────── fgets ───────────────────────── */
    { t: 'h', slug: 'reading-lines-with-fgets', text: 'Reading whole lines with fgets', id: 'line-input' },
    { t: 'p', text: '`fgets(buf, size, stdin)` reads characters into `buf` until it has read a newline, or `size - 1` characters, or the input ends, whichever comes first. It then adds `\'\\0\'`. It returns `buf`, or `NULL` if the input ended before it read anything.' },
    { t: 'table', head: ['Input', '`char buf[8]; fgets(buf, sizeof buf, stdin)`', 'Notes'], rows: [
      ['`hi\\n`', '`"hi\\n"`', 'the newline is **kept**'],
      ['`abcdefghij\\n`', '`"abcdefg"`', '7 characters + `\\0`; `hij\\n` stays in the input'],
      ['`last` (no newline, then end)', '`"last"`', 'no newline because there was none'],
      ['(nothing)', 'returns `NULL`; `buf` unchanged', ''],
    ] },
    { t: 'p', text: 'Unlike `scanf("%s")`, fgets never writes past the array, and it reads spaces. That makes it the safe default for reading text typed by a user.' },
    { t: 'visual', name: 'inputLab', preset: 'fgets' },
    { t: 'sub', text: 'Removing the newline' },
    { t: 'p', text: 'You usually want the line without its `\\n`. `strcspn(buf, "\\n")` returns the index of the first `\\n`, or the length of the string if there is none ([[fn:strcspn]]), so this one line works in every case:' },
    { t: 'code', code: `buf[strcspn(buf, "\\n")] = '\\0';` },
    { t: 'example', id: 'io-fgets-1', title: 'Reading names line by line', stdin: 'Ana Silva\nBo\nA name that is much too long for the buffer\n',
      explain: 'The buffer holds 16 bytes. The third line does not fit: the first fgets gets 15 characters and no newline, so the program detects the long line and skips the rest of it.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[16];
    int n = 0;
    while (fgets(name, sizeof name, stdin) != NULL) {
        size_t len = strcspn(name, "\\n");
        int complete = name[len] == '\\n';
        name[len] = '\\0';
        printf("line %d: [%s] (%zu characters)\\n", ++n, name, len);
        if (!complete) {
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;                       /* discard the rest of the long line */
            printf("        (line was too long: the rest was skipped)\\n");
        }
    }
    return 0;
}` },
    { t: 'exercise', id: 'io-ex-newline', kind: 'modify', title: 'Remove the newline',
      task: 'This program reads a line and prints it in brackets with its length. For `hello` it prints `[hello` on one line and `] 6` on the next, because the `\\n` is still in the string. Change it so it prints `[hello] 5`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    printf("[%s] %zu\\n", line, strlen(line));
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    printf("[%s] %zu\\n", line, strlen(line));
    return 0;
}`,
      tests: [{ stdin: 'hello\n' }, { stdin: 'two words\n' }, { stdin: 'no newline' }, { stdin: '\n' }, { stdin: '  spaced out  \n', label: 'leading and trailing spaces are kept' }, { stdin: 'first\nsecond\n', label: 'only the first line is read' }],
      hints: ['`strcspn(line, "\\n")` is the position of the newline, or the length if there is none.', 'Overwrite that position with `\'\\0\'` before printing.'] },

    /* ───────────────────────── mixing ───────────────────────── */
    { t: 'h', slug: 'mixing-scanf-and-fgets', text: 'Mixing scanf and fgets: the leftover newline', id: 'input-buffer' },
    { t: 'p', text: 'This is the input bug every C programmer meets. The user types `42`, presses Enter, then types a name. The program reads the number with `scanf("%d")` and the name with `fgets`, and the name comes out empty.' },
    { t: 'p', text: 'The reason: `%d` stops right after the last digit. The Enter key, `\\n`, is still the next character in the input. `fgets` reads up to and including the first newline, which is that one, and returns immediately with the string `"\\n"`. The same thing happens with `scanf("%c")` and `getchar()` after a number; the `%c` case and its `" %c"` fix are on [[leftover-newline]].' },
    { t: 'visual', name: 'inputLab', preset: 'mix' },
    { t: 'table', head: ['Fix', 'How', 'When it fails'], rows: [
      ['skip whitespace after the number', '`scanf("%d ", &n)`', 'the trailing space waits for a non-space character, so in an interactive program it appears to hang until the next line is typed; also skips leading spaces of the name'],
      ['skip whitespace before `%c`', '`scanf(" %c", &c)`', 'fine for single characters'],
      ['discard the rest of the line', '`while ((c = getchar()) != \'\\n\' && c != EOF);`', 'nothing: the standard fix, also removes junk after the number'],
      ['read every line with fgets, then convert', '`fgets(line, …); sscanf(line, "%d", &n)`', 'nothing; the most robust approach'],
    ] },
    { t: 'note', tone: 'warn', title: 'fflush(stdin) is not a fix', text: 'C defines `fflush` only for output streams; `fflush(stdin)` is undefined behaviour ([[fn:fflush]]). Some libraries discard the input, glibc does nothing useful. Use one of the fixes above.' },
    { t: 'example', id: 'io-mix-1', title: 'The bug and the fix', stdin: '42\nAna Silva\n',
      explain: 'The first block shows the bug on its own input. The second discards the rest of the number\'s line, so fgets gets the name.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int age;
    char name[32];

    scanf("%d", &age);
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;                                   /* the fix: discard the rest of the line */
    fgets(name, sizeof name, stdin);
    name[strcspn(name, "\\n")] = '\\0';
    printf("age %d, name [%s]\\n", age, name);
    return 0;
}`,
      tryThis: ['Delete the `while` loop and run again: the name is now empty.', 'Type `42 years` on the first line: the loop throws away ` years` too.'] },
    { t: 'exercise', id: 'io-ex-leftover', kind: 'fix', title: 'An empty city',
      task: 'The program reads a year and then a city name on the next line, and should print `2024: Porto Alegre`. It prints `2024: ` with no city. Fix it without changing the `fgets` call.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int year;
    char city[40];
    scanf("%d", &year);
    fgets(city, sizeof city, stdin);
    city[strcspn(city, "\\n")] = '\\0';
    printf("%d: %s\\n", year, city);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int year;
    char city[40];
    scanf("%d", &year);
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;
    fgets(city, sizeof city, stdin);
    city[strcspn(city, "\\n")] = '\\0';
    printf("%d: %s\\n", year, city);
    return 0;
}`,
      tests: [{ stdin: '2024\nPorto Alegre\n' }, { stdin: '1999\nOslo\n' }, { stdin: '2000   \n  New York\n' }, { stdin: '1535\nLima', label: 'no newline after the city' }, { stdin: '-44\nRome\n', label: 'negative year' }],
      hints: ['After `%d`, what is the next character in the input?', 'Read and discard characters up to and including the `\\n` before calling fgets.'],
      explain: 'Discarding the rest of the line also removes the trailing spaces in the third test, while leading spaces of the city are kept, exactly as typed.' },

    /* ───────────────────────── validation ───────────────────────── */
    { t: 'h', slug: 'reading-input-safely', text: 'Reading input safely', id: 'input-validation' },
    { t: 'p', text: 'Input comes from people and other programs, so a correct program assumes it may be wrong: letters where a number belongs, numbers out of range, lines that are too long, or no input at all. The robust pattern is:' },
    { t: 'list', items: [
      '**Read a whole line** with `fgets` into a buffer large enough for any sensible answer.',
      '**Convert it** with `sscanf` or `strtol`, and check that the conversion used the whole line.',
      '**Check the range** of the value.',
      '**On failure, say why and ask again** (interactive) or report to `stderr` and stop with a non-zero status (batch).',
    ] },
    { t: 'p', text: '`sscanf(line, "%d %c", &n, &extra)` returning 1 means one number and **nothing else** on the line (the `%c` found no non-space character). `strtol` gives even finer control: it reports where the number ended and detects overflow ([[fn:strtol-strtod]]).' },
    { t: 'example', id: 'io-valid-1', title: 'Ask until the answer is valid', stdin: 'abc\n150\n12x\n  42  \n',
      explain: 'Each line is read whole, so a bad line never leaves junk behind. `abc` is not a number, 150 is out of range, `12x` has extra characters, and `  42  ` is accepted.',
      code: `#include <stdio.h>

int read_int(const char *prompt, int lo, int hi, int *out)
{
    char line[64];
    for (;;) {
        printf("%s (%d-%d): ", prompt, lo, hi);
        if (fgets(line, sizeof line, stdin) == NULL)
            return 0;                        /* input ended */
        int value;
        char extra;
        if (sscanf(line, "%d %c", &value, &extra) != 1)
            printf("\\n  not a whole number, try again\\n");
        else if (value < lo || value > hi)
            printf("\\n  %d is out of range, try again\\n", value);
        else {
            printf("\\n");
            *out = value;
            return 1;
        }
    }
}

int main(void)
{
    int age;
    if (!read_int("age", 0, 120, &age)) {
        fprintf(stderr, "no valid age before the end of input\\n");
        return 1;
    }
    printf("accepted: %d\\n", age);
    return 0;
}`,
      tryThis: ['Remove the last line from the stdin box: the program reports the end of input on stderr and returns 1.'] },
    { t: 'p', text: 'In an interactive terminal you would not print the `\\n` after the prompt, because the user\'s Enter key provides it. Here the stdin box is not echoed, so the example adds it to keep the output readable.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'io-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'One exercise that combines line input, conversion and formatted output, then the end-of-module check. Every "what does it print" answer was produced by running the program with gcc.' },
    { t: 'exercise', id: 'io-ex-receipt', kind: 'write', title: 'A small receipt',
      task: 'Each input line has a quantity and a unit price, like `3 1.25`. Read lines until the input ends, ignore lines that do not contain exactly those two numbers, and print each valid line as `  3 x 1.25 =     3.75` (`%3d x %.2f = %8.2f`). Finish with `total: N.NN` (two decimals) and `skipped: N` for the ignored lines.',
      starter: `#include <stdio.h>

int main(void)
{
    char line[100];
    double total = 0;
    int skipped = 0;
    /* read each line with fgets and convert it with sscanf */
    printf("total: %.2f\\n", total);
    printf("skipped: %d\\n", skipped);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    char line[100];
    double total = 0;
    int skipped = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        int qty;
        double price;
        char extra;
        if (sscanf(line, "%d %lf %c", &qty, &price, &extra) != 2) {
            skipped++;
            continue;
        }
        double cost = qty * price;
        printf("%3d x %.2f = %8.2f\\n", qty, price, cost);
        total += cost;
    }
    printf("total: %.2f\\n", total);
    printf("skipped: %d\\n", skipped);
    return 0;
}`,
      tests: [{ stdin: '3 1.25\n2 10\n' }, { stdin: '1 2.5\nbanana\n4 0.5 extra\n10 0.1\n' }, { stdin: '' }, { stdin: '0 9.99\n', label: 'zero quantity' }, { stdin: '2 3.5\n\n   \n', label: 'blank lines are skipped' }, { stdin: '7\n7 x\n', label: 'missing or non-numeric price' }, { stdin: '1 1\n2 2', label: 'no newline after the last line' }],
      hints: ['`while (fgets(line, sizeof line, stdin) != NULL)` reads until the input ends.', '`sscanf(line, "%d %lf %c", …)` returns 2 exactly when the line has the two numbers and nothing else.'] },
    { t: 'quiz', id: 'io-assessment', title: 'Input and output: end-of-module assessment', questions: [
      { q: 'The input is `12 abc`. What does this print?', output: true, stdin: '12 abc\n', code: `#include <stdio.h>
int main(void)
{
    int a = 0, b = 0;
    int r = scanf("%d %d", &a, &b);
    printf("%d %d %d\\n", r, a, b);
    return 0;
}`, options: ['1 12 0', '2 12 0', '0 0 0', '-1 12 0'], answer: 0, why: 'The first `%d` stores 12; the second fails at `a`, so scanf returns 1 and `b` keeps its value 0.' },
      { q: 'The input is `7` and Enter. What does this print?', output: true, stdin: '7\n', code: `#include <stdio.h>
int main(void)
{
    int n;
    scanf("%d", &n);
    int c = getchar();
    printf("%d %d\\n", n, c);
    return 0;
}`, options: ['7 10', '7 -1', '7 55', '7 0'], answer: 0, why: '`%d` leaves the newline in the input, so `getchar` returns it: code 10.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int n = printf("hi!");
    printf(" %d\\n", n);
    return 0;
}`, options: ['hi! 3', 'hi! 4', 'hi! 0', '3'], answer: 0, why: 'printf returns the number of characters written: `h`, `i`, `!`.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void) { printf("[%6.2f][%-4d][%03d]\\n", 3.14159, 7, 7); return 0; }`, options: ['[  3.14][7   ][007]', '[3.14  ][   7][007]', '[3.14][7][7]', '[  3.14][   7][  7]'], answer: 0, why: 'Width 6 right-aligns 3.14 with two spaces; `-` left-aligns 7 in 4 columns; `0` pads with zeros.' },
      { q: 'The input is `abcdefgh`. What does this print?', output: true, stdin: 'abcdefgh\n', code: `#include <stdio.h>
int main(void)
{
    char buf[5];
    fgets(buf, sizeof buf, stdin);
    printf("[%s]\\n", buf);
    return 0;
}`, options: ['[abcd]', '[abcde]', '[abcdefgh]', '[abcdefgh\\n]'], answer: 0, why: 'fgets reads at most `size - 1` = 4 characters and adds `\'\\0\'`.' },
      { q: 'The input is empty. What does this print?', output: true, stdin: '', code: `#include <stdio.h>
int main(void)
{
    int x;
    printf("%d\\n", scanf("%d", &x));
    return 0;
}`, options: ['-1', '0', '1'], answer: 0, why: 'The input ended before any conversion, so scanf returns `EOF`, which is -1 with glibc.' },
      { q: 'Which call reads a `double d` correctly?', options: ['`scanf("%lf", &d)`', '`scanf("%f", &d)`', '`scanf("%lf", d)`', '`scanf("%d", &d)`'], answer: 0, why: 'scanf needs the address and must know the size: `%lf` stores a `double`. In printf, `%f` is fine for a double.' },
      { q: 'Where should a program write the message "file not found"?', options: ['`stderr`', '`stdout`', '`stdin`'], answer: 0, why: '`stderr` stays visible when `stdout` is redirected to a file, and keeps error text out of the program\'s data.' },
      { q: 'After `scanf("%d", &n)`, which is a correct way to make the next `fgets` read the following line?', options: ['discard characters up to and including `\'\\n\'` with a getchar loop', '`fflush(stdin)`', 'call `fgets` twice and hope', 'use `%s` instead of `%d`'], answer: 0, why: 'The getchar loop removes the rest of the line, including the newline. `fflush(stdin)` is undefined in standard C.' },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Terminal', title: 'Unix filters', text: '`grep`, `sort`, `wc` and `tr` read stdin and write stdout, so they combine with pipes: `cat log | grep ERROR | wc -l`.' },
      { icon: 'TriangleAlert', title: 'Error reporting', text: 'Compilers and servers write diagnostics to stderr and results to stdout, so logs and output can be redirected separately.' },
      { icon: 'Settings', title: 'Configuration files', text: 'Programs read settings line by line with fgets, skip comments, and parse each `key = value` with sscanf.' },
      { icon: 'Network', title: 'Network devices', text: 'Router and switch command-line interfaces read a whole command line, split it into words and validate every argument before acting.' },
      { icon: 'ShieldCheck', title: 'Security', text: 'Bounded reads (`fgets`, `%19s`) and checked conversions stop malformed input from overflowing buffers.' },
      { icon: 'FileText', title: 'Reports', text: 'Width and precision in printf line up tables in invoices, logs and measurement reports.' },
    ] },
    { t: 'example', id: 'io-real-1', title: 'Parsing key = value settings', stdin: '# server settings\nport = 8080\nname = edge-router\n\ntimeout=30\nbroken line\n',
      explain: 'Comment and blank lines are skipped; `%31[^ =]` reads a key up to a space or `=`, and `%63[^\\n]` reads the rest of the line as the value.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[128], key[32], value[64];
    int n = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        n++;
        line[strcspn(line, "\\n")] = '\\0';
        if (line[0] == '#' || line[0] == '\\0')
            continue;
        if (sscanf(line, " %31[^ =] = %63[^\\n]", key, value) == 2)
            printf("setting %-8s -> %s\\n", key, value);
        else
            fprintf(stderr, "line %d: cannot parse \\"%s\\"\\n", n, line);
    }
    return 0;
}` },
  ],
};
