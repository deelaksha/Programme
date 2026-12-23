import { ADVANCED_HEADER_ITEMS, PROGRAM_SUPPORT_HEADER_ITEMS } from './headers-advanced';
import type { Catalog } from './types';

export const CATALOG: Catalog = {
  id: 'headers',
  title: 'Header files',
  icon: 'FileCode2',
  color: '#7048e8',
  blurb: 'The standard C headers: the ones you will meet most often first, then the optional and specialised ones. What each gives you and how to use it.',
  families: [
    // ───── INPUT AND OUTPUT ─────
    {
      title: 'Input and output',
      blurb: 'Printing to the screen, reading the keyboard and working with files.',
      items: [
        {
          slug: 'stdio-h',
          name: '<stdio.h>',
          summary: 'Printing, reading input and working with files: the header almost every C program starts with.',
          facts: [['Gives you', 'printf, scanf, fgets, fopen'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Key type', '`FILE *`']],
          body: [
            { t: 'p', text: '`<stdio.h>` is the **st**an**d**ard **i**nput/**o**utput header. It declares everything you need to talk to the outside world: print text with `printf`, read the keyboard with `scanf` or `fgets`, and open, read and write files with `fopen`, `fprintf` and `fclose`.' },
            { t: 'p', text: '**What it provides** (C17): about 40 functions, three types, a dozen macros and three ready-made streams. The types are `FILE` (everything the library knows about one open stream: its buffer, its position, its error and end-of-file flags), `fpos_t` (a position inside a file) and `size_t`. The macros include `EOF` (-1 on glibc), `BUFSIZ` (8192 on glibc), `SEEK_SET` / `SEEK_CUR` / `SEEK_END` and the buffering modes `_IOFBF` / `_IOLBF` / `_IONBF`. The streams are `stdin` (keyboard input), `stdout` (normal output) and `stderr` (error messages), each a `FILE *` that the C start-up code opens before `main` runs ([[main-function]]).' },
            { t: 'p', text: 'The most-used functions each have their own page with a step-by-step player of what happens inside: [[fn:printf]] (how the format string is read and each argument fetched), [[fn:scanf]] (how it takes characters from the input buffer and where it stops) and [[fn:fgets]] (reading one whole line safely).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['[[fn:printf]]', 'Prints formatted text to `stdout`', '`printf("%d\\n", x);`'],
              ['[[fn:fprintf]]', 'Like `printf`, but to any stream or file', '`fprintf(stderr, "oops\\n");`'],
              ['[[fn:snprintf]]', 'Formats text into a string, never overflowing it', '`snprintf(s, 20, "%d", n);`'],
              ['[[fn:puts]] / [[fn:putchar]]', 'Prints a string and a newline / one character', '`puts("Hi");`'],
              ['[[fn:scanf]] / [[fn:sscanf]]', 'Reads formatted input from `stdin` / from a string', '`scanf("%d", &x);`'],
              ['[[fn:fgets]]', 'Reads one whole line safely', '`fgets(buf, sizeof buf, stdin);`'],
              ['[[fn:getchar]]', 'Reads one character, or `EOF`', '`int c = getchar();`'],
              ['[[fn:fflush]]', 'Writes a stream\'s buffer out now', '`fflush(stdout);`'],
              ['`fopen` / `fclose`', 'Opens and closes a file', '`FILE *f = fopen("a.txt", "r");`'],
              ['`setvbuf`', 'Chooses a stream\'s buffering mode (before its first use)', '`setvbuf(stdout, NULL, _IONBF, 0);`'],
              ['`EOF`', 'Value returned when input runs out ([[eof]])', '`while (getchar() != EOF)`'],
            ] },
            { t: 'sub', text: 'How streams are buffered', id: 'streams-buffers' },
            { t: 'p', text: '**Why buffers exist.** Every time data really reaches the screen, a file or a pipe, the C library must ask the kernel with a **system call** (`write` on Linux). A system call costs as much as hundreds of ordinary instructions. Printing a 10-character line one character at a time would mean 10 system calls. So each `FILE` has a **buffer**, a block of memory (usually 4096 bytes on Linux), and `printf` only copies bytes into it. The bytes go to the kernel in one `write` when the buffer is **flushed**.' },
            { t: 'p', text: 'Input works the same way in reverse. The first `scanf` or `getchar` asks the kernel for a whole chunk (from a terminal: the whole line, once Enter is pressed) and keeps it in `stdin`\'s buffer with a read position. Later calls take bytes from the buffer without asking the kernel. Whatever a function does not use, such as the `\'\\n\'` after a number, stays there for the next call (see the edge case below).' },
            { t: 'table', head: ['Mode (setvbuf name)', 'Buffer is written out when…', 'Default for'], rows: [
              ['Fully buffered (`_IOFBF`)', 'it is full, `fflush` is called, or the program exits normally', '`stdout` when it goes to a file or a pipe (as in the output panel on this site); files from `fopen`'],
              ['Line buffered (`_IOLBF`)', 'all of the above, **and** at every `\'\\n\'`; glibc also flushes it when the program reads from `stdin`', '`stdout` when it is a terminal'],
              ['Unbuffered (`_IONBF`)', 'every call writes immediately', '`stderr`, always, so error messages are never stuck'],
            ] },
            { t: 'list', items: [
              '**Output lost in a crash.** If the program is killed (a crash with `SIGSEGV`, `abort`, a failed `assert`), the buffer is just memory of a dead process; the kernel throws it away and the text never appears. Only a normal end (`return` from `main` or `exit`) flushes everything.',
              '**Prompts without `\\n`.** `printf("Age? ")` has no newline, so in line-buffered mode it waits in the buffer. glibc writes it out when the program then reads `stdin`, but the C standard does not promise that, and in fully buffered mode it does not happen. Add `fflush(stdout);` after a prompt.',
              '**`stdout` and `stderr` out of order.** `stderr` is unbuffered and `stdout` may be fully buffered, so an error message can appear before normal output that was printed earlier.',
            ] },
            { t: 'example', id: 'headers/stdio-h-9', title: 'Three ways to end: return, _Exit and abort', stdin: '1\n', explain: 'The output here goes to a pipe, so `stdout` is **fully buffered**: the `printf` line only reaches the buffer. What happens next depends on how the program ends (glibc on Linux): **1** returns from `main`, which calls `exit`, which flushes every stream, so the line appears. **2** calls `_Exit`, which leaves at once without flushing: the output is empty and the exit code is still 0. **3** calls `abort`, which kills the program with SIGABRT, again without flushing. To save output before such an exit, see [[fn:fflush]].',
              code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int how;
    if (scanf("%d", &how) != 1)
        return 1;

    printf("written by printf, ending %d\\n", how);   /* waits in the stdout buffer */

    if (how == 1)
        return 0;        /* normal end: exit() flushes every stream */
    if (how == 2)
        _Exit(0);        /* leaves at once: no flush, no atexit handlers */
    abort();             /* crash with SIGABRT: no flush */
}
`, tryThis: ['Change the input to 2: the line is lost and the exit code is 0.', 'Change the input to 3: the line is lost and the program stops with SIGABRT.', 'Add `setvbuf(stdout, NULL, _IONBF, 0);` as the first line of `main` and try 2 again.'] },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Command-line tools', text: 'Unix tools like `cat`, `grep` and `sort` read `stdin` and write `stdout`, which is why you can chain them with pipes.' },
              { icon: 'FileText', title: 'Log files', text: 'Servers such as nginx write access and error logs with `fprintf`-style formatted output to files.' },
              { icon: 'Settings', title: 'Config parsers', text: 'Programs read settings files line by line with `fgets`, then pick each line apart.' },
            ] },
            { t: 'example', id: 'headers/stdio-h-11', title: 'Read scores and print a neat table', explain: 'The loop keeps calling `scanf` until it can no longer read a name and a number. `%-6s` left-aligns the name in 6 columns and `%3d` right-aligns the score in 3, so the table lines up: Ana 91, Ben 78, Cleo 85, then the average 84.7.',
              code: `#include <stdio.h>

int main(void)
{
    char name[32];
    int score;
    int count = 0, total = 0;

    printf("Name   Score\\n");
    printf("------ -----\\n");
    while (scanf("%31s %d", name, &score) == 2) {
        printf("%-6s %3d\\n", name, score);
        total += score;
        count++;
    }
    if (count > 0)
        printf("Average: %.1f\\n", (double)total / count);
    return 0;
}
`, stdin: 'Ana 91\nBen 78\nCleo 85\n', tryThis: ['Add another line of input, such as `Dev 100`.', 'Change `%-6s` to `%6s` and see the names move to the right.'] },
            { t: 'note', tone: 'warn', title: 'Forgetting the & in scanf', text: '`scanf` needs the **address** of each variable (`&x`, see [[memory-addresses]]), because it stores into it. Why, and what goes wrong without it, is on the [[fn:scanf]] page.' },
            { t: 'example', id: 'headers/stdio-h-13', edge: true, title: 'What number does printf give back?', explain: '`printf` returns how many characters it wrote (or a negative number on error). `"Hello\\n"` is 6 characters because the newline counts, `"-12345\\n"` is 7 because the minus sign counts, and printing an empty string writes 0. Most programs ignore this value, but it is handy for lining up columns.',
              code: `#include <stdio.h>

int main(void)
{
    int a = printf("Hello\\n");
    int b = printf("%d\\n", -12345);
    int c = printf("%s", "");
    printf("a=%d b=%d c=%d\\n", a, b, c);
    return 0;
}
`, tryThis: ['Print `printf("%5d\\n", 7)` and its return value.', 'Use the return value to print a line of dashes as long as the text.'] },
            { t: 'example', id: 'headers/stdio-h-14', edge: true, title: 'scanf, then getchar: who reads the y?', explain: 'The user typed `42`, Enter, `y`. `scanf("%d")` stops right after the digits and leaves the Enter key (`\'\\n\'`, code 10) waiting in the input buffer, so `getchar` returns that newline instead of `y`. Skip leftover whitespace first, for example with `scanf(" %c", &c)` (note the space).',
              code: `#include <stdio.h>

int main(void)
{
    int age;
    printf("Age? ");
    if (scanf("%d", &age) != 1)
        return 0;

    printf("Continue (y/n)? ");
    int answer = getchar();
    printf("\\nage=%d answer code=%d\\n", age, answer);
    if (answer == '\\n')
        printf("getchar got the leftover newline!\\n");
    return 0;
}
`, stdin: '42\ny\n', tryThis: ['Replace the `getchar()` line with `char c; scanf(" %c", &c);` and print `c`.', 'Change the input to `42y` with no newline in between.'] },
          ],
        },
      ],
    },

    // ───── TEXT AND CHARACTERS ─────
    {
      title: 'Text and characters',
      blurb: 'Measuring, copying, comparing and searching strings, and testing single characters.',
      items: [
        {
          slug: 'string-h',
          name: '<string.h>',
          summary: 'Functions to measure, copy, join, compare and search text strings and raw memory.',
          facts: [['Gives you', 'strlen, strcpy, strcmp, memcpy'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Works on', 'strings ending in `\\0`']],
          body: [
            { t: 'p', text: 'In C a string is just an array of `char` that ends with a zero byte, `\'\\0\'`. C has no built-in string operators, so you cannot write `a == b` or `a + b` for text. `<string.h>` gives you functions to do those jobs.' },
            { t: 'p', text: 'The `mem...` functions (`memcpy`, `memset`, `memcmp`) do the same kind of work on any block of bytes, not only text.' },
            { t: 'p', text: '**What it provides** (C17): 22 functions, the macro `NULL` and the type `size_t`. No string type: the header works on plain bytes in memory.' },
            { t: 'sub', text: 'How the str functions find the end' },
            { t: 'p', text: 'A C string does not store its length anywhere. `"cat"` is 4 bytes in memory: 99, 97, 116, 0. Every `str...` function starts at the first byte and walks forward until it meets the 0. So `strlen` on a 1,000,000-character string reads 1,000,001 bytes, and a string with its `\\0` missing makes the function run on into whatever memory follows. The functions also never know how big the *destination* is: `strcpy` keeps copying until the source\'s `\\0`, even past the end of a small buffer. That is why the `mem...` functions take an explicit byte count, and why the `n` versions exist (see [[fn:strcpy-strncpy]]).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['[[fn:strlen]]', 'Counts characters before the `\\0`', '`strlen("cat")` is 3'],
              ['[[fn:strcpy-strncpy]]', 'Copies one string into another', '`strcpy(dst, "hi");`'],
              ['`strcat`', 'Adds one string onto the end of another', '`strcat(s, "!");`'],
              ['[[fn:strcmp]]', 'Compares two strings (0 means equal)', '`if (strcmp(a, b) == 0)`'],
              ['[[fn:strchr]]', 'Finds the first copy of a character', '`strchr(s, \'@\')`'],
              ['[[fn:strcspn]]', 'Length of the part with none of the given characters', '`s[strcspn(s, "\\n")] = \'\\0\';`'],
              ['`strstr`', 'Finds one string inside another', '`strstr(s, "error")`'],
              ['[[fn:memcpy-memmove]]', 'Copies a block of bytes', '`memcpy(dst, src, 16);`'],
              ['`memset`', 'Fills a block of bytes with one value', '`memset(buf, 0, sizeof buf);`'],
            ] },
            { t: 'uses', items: [
              { icon: 'Globe', title: 'Web servers', text: 'HTTP servers compare request methods and header names with `strcmp`-style functions and search lines with `strchr`.' },
              { icon: 'Network', title: 'Network packets', text: 'Network software copies packet headers in and out of buffers with `memcpy` and clears them with `memset`.' },
              { icon: 'ShieldCheck', title: 'Input checking', text: 'Login forms and command shells check that typed text is not too long with `strlen` before using it.' },
            ] },
            { t: 'example', id: 'headers/string-h-7', title: 'Split an email address', explain: '`strchr` returns a pointer to the `@`, or `NULL` if there is none. Subtracting the start of the string gives the position, which is also the length of the user name (5). Everything after the `@` is the domain.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *email = "alice@example.com";
    char user[32];

    const char *at = strchr(email, '@');      /* find the @ */
    if (at == NULL) {
        printf("Not an email address\\n");
        return 0;
    }

    size_t len = (size_t)(at - email);         /* chars before @ */
    memcpy(user, email, len);
    user[len] = '\\0';                          /* end the string */

    printf("Full length: %zu\\n", strlen(email));
    printf("User:   %s (%zu chars)\\n", user, len);
    printf("Domain: %s\\n", at + 1);

    if (strcmp(at + 1, "example.com") == 0)
        printf("This is a test domain.\\n");
    return 0;
}
`, tryThis: ['Change the address to one without an @.', 'Use `strstr(email, ".com")` to check the ending.'] },
            { t: 'note', tone: 'warn', title: 'Comparing strings with ==', text: '`if (a == b)` compares the **addresses** of two strings, not their letters, so two equal words can still look different. Use `strcmp(a, b) == 0`. Also make sure the destination of `strcpy` or `strcat` is big enough, including room for the `\\0`.' },
            { t: 'example', id: 'headers/string-h-9', edge: true, title: 'strncpy into a buffer that is exactly full', explain: '`strncpy` copies at most n bytes and adds a `\\0` **only if there is room**. "Hello" is exactly 5 bytes, so `small` gets no terminator at all, and printing it with plain `%s` would run past the end. When the source is short, it does the opposite and pads every remaining byte with zeros: 72 105 0 0 0 0 0 0.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char small[5];
    char big[8];
    char word[] = "Hello";

    strncpy(small, word, sizeof small);
    strncpy(big, "Hi", sizeof big);

    printf("small has a \\\\0? %s\\n",
           memchr(small, '\\0', sizeof small) ? "yes" : "no");
    printf("small, safely: %.*s\\n", (int)sizeof small, small);

    printf("big bytes:");
    for (size_t i = 0; i < sizeof big; i++)
        printf(" %d", big[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Make `small` 6 bytes and check for the `\\0` again.', 'Copy with `snprintf(small, sizeof small, "%s", word)` instead: it always terminates.'] },
            { t: 'example', id: 'headers/string-h-10', edge: true, title: 'Which word comes first?', explain: '`strcmp` compares character **codes** one by one. `\'Z\'` is 90 and `\'a\'` is 97, so "Zebra" sorts before "apple"; `\'1\'` is less than `\'9\'`, so "10" comes before "9". A prefix comes first because its `\\0` (0) is smaller than any letter, and comparison stops at the first `\\0`, so the hidden "xyz" is never seen. Only the **sign** of the result is promised: test `< 0` or `> 0`, never `== -1` or `== 1`.',
              code: `#include <stdio.h>
#include <string.h>

static void compare(const char *a, const char *b)
{
    int r = strcmp(a, b);
    const char *how = r < 0 ? "comes before"
                    : r > 0 ? "comes after" : "equals";
    printf("\\"%s\\" %s \\"%s\\"\\n", a, how, b);
}

int main(void)
{
    compare("Zebra", "apple");
    compare("10", "9");
    compare("app", "apple");
    compare("abc", "abc\\0xyz");
    return 0;
}
`, tryThis: ['Compare `"zebra"` and `"apple"` (both lower case).', 'Compare `"10"` and `"09"`.'] },
          ],
        },
        {
          slug: 'ctype-h',
          name: '<ctype.h>',
          summary: 'Tests for single characters (is it a digit? a letter? a space?) and upper/lower case conversion.',
          facts: [['Gives you', 'isdigit, isalpha, toupper'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Takes', 'an `int` (one character)']],
          body: [
            { t: 'p', text: '`<ctype.h>` answers questions about **one character** at a time: is it a letter, a digit, a space, a capital? It also converts letters between upper and lower case.' },
            { t: 'p', text: 'The test functions return non-zero (true) or 0 (false). They are the clean way to check input instead of writing `c >= \'0\' && c <= \'9\'` by hand.' },
            { t: 'p', text: '**What it provides** (C17): 14 functions and nothing else: 12 tests (`isalnum`, `isalpha`, `isblank`, `iscntrl`, `isdigit`, `isgraph`, `islower`, `isprint`, `ispunct`, `isspace`, `isupper`, `isxdigit`) and 2 converters (`tolower`, `toupper`). Each takes an `int` holding one character code ([[char-is-a-number]]) and returns an `int`. The tests are explained on [[fn:ctype-tests]], the converters on [[fn:toupper-tolower]].' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`isalpha` ([[fn:ctype-tests]])', 'Is it a letter?', '`isalpha(\'g\')` is true'],
              ['`isdigit`', 'Is it a digit 0-9?', '`isdigit(\'7\')` is true'],
              ['`isalnum`', 'Is it a letter or digit?', '`isalnum(\'_\')` is false'],
              ['`isspace`', 'Is it a space, tab or newline?', '`isspace(\'\\n\')` is true'],
              ['`isupper` / `islower`', 'Is it a capital / small letter?', '`isupper(\'Q\')` is true'],
              ['`ispunct`', 'Is it punctuation?', '`ispunct(\'!\')` is true'],
              ['[[fn:toupper-tolower]]', 'Converts the case of a letter', '`toupper(\'a\')` is `\'A\'`'],
            ] },
            { t: 'sub', text: 'Inside: one table lookup' },
            { t: 'p', text: 'The tests do not compare ranges. glibc keeps a table of 384 entries, one 16-bit number per possible character value from -128 to 255. Each bit of an entry answers one question: bit "upper", bit "digit", bit "space" and so on. `isdigit(c)` just reads entry `c` and keeps the "digit" bit:' },
            { t: 'code', caption: 'From /usr/include/ctype.h (glibc 2.39), simplified', code: `extern const unsigned short int **__ctype_b_loc (void);  /* the table */
#define __isctype(c, type) \\
  ((*__ctype_b_loc ())[(int) (c)] & (unsigned short int) type)
/* _ISdigit is bit 3 of the high byte on little-endian x86-64: 2048 */` },
            { t: 'list', items: [
              'That is why `isdigit(\'7\')` returns **2048**, not 1: it is the value of that bit (edge case below).',
              'The table belongs to the current **locale** (language setting). In the default `"C"` locale only the 128 ASCII characters ([[ascii]]) count as letters; with another locale set, codes 128 to 255 may count too.',
              'The index must be a valid `unsigned char` value (0 to 255) or `EOF`. A plain `char` holding a byte above 127 is negative on x86-64 ([[char-signedness]]); the C standard makes that undefined behaviour, and in other libraries it reads outside the table. Cast first: `isalpha((unsigned char)c)`.',
            ] },
            { t: 'uses', items: [
              { icon: 'Lock', title: 'Password rules', text: 'Sign-up forms check that a password has at least one digit, one capital and one symbol with `isdigit`, `isupper` and `ispunct`.' },
              { icon: 'Terminal', title: 'Compilers and shells', text: 'Tokenizers in compilers and shells use `isspace`, `isalpha` and `isdigit` to split source code into words and numbers.' },
              { icon: 'Database', title: 'Data cleaning', text: 'Import tools uppercase country codes or strip spaces from CSV fields before saving them to a database.' },
            ] },
            { t: 'example', id: 'headers/ctype-h-9', title: 'Count kinds of characters, then shout', explain: 'The loop looks at each character of `Hello World 42!`. It finds 10 letters, 2 digits, 2 spaces and 1 punctuation mark, then prints the text again with every letter turned into a capital.',
              code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    const char *text = "Hello World 42!";
    int letters = 0, digits = 0, spaces = 0, punct = 0;

    for (int i = 0; text[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)text[i];
        if (isalpha(c))      letters++;
        else if (isdigit(c)) digits++;
        else if (isspace(c)) spaces++;
        else if (ispunct(c)) punct++;
    }
    printf("letters=%d digits=%d spaces=%d punct=%d\\n",
           letters, digits, spaces, punct);

    for (int i = 0; text[i] != '\\0'; i++)
        putchar(toupper((unsigned char)text[i]));
    putchar('\\n');
    return 0;
}
`, tryThis: ['Change `toupper` to `tolower`.', 'Count capital letters with `isupper`.'] },
            { t: 'note', tone: 'warn', title: 'Pass an unsigned char value', text: 'These functions only accept values that fit in `unsigned char` (or `EOF`). On x86-64 plain `char` is signed, so an accented letter like `é` can be negative and cause undefined behaviour. Cast first: `isalpha((unsigned char)c)`.' },
            { t: 'example', id: 'headers/ctype-h-11', edge: true, title: 'Is true equal to true?', explain: 'The `is...` functions promise only "non-zero for yes". On glibc `isdigit(\'7\')` returns **2048** (a bit from an internal table), so comparing it with `true` (which is 1) says "no". Write `if (isdigit(c))` or `!= 0`; `!!` squashes any non-zero value to 1.',
              code: `#include <stdio.h>
#include <stdbool.h>
#include <ctype.h>

int main(void)
{
    int r = isdigit('7');

    printf("isdigit('7') = %d\\n", r);
    printf("r == true ? %s\\n", r == true ? "yes" : "no");
    printf("r != 0    ? %s\\n", r != 0 ? "yes" : "no");
    printf("!!r = %d\\n", !!r);
    return 0;
}
`, tryThis: ['Print `isalpha(\'a\')` and `isupper(\'A\')` to see other non-1 values.', 'Print `isdigit(\'x\')`.'] },
            { t: 'example', id: 'headers/ctype-h-12', edge: true, title: 'The number 7 or the character 7?', explain: 'These functions take a character **code**. The `int` 7 is the code of an invisible control character (bell), so it is not a digit; the character `\'7\'` has code 55. `toupper` leaves anything that is not a lower-case letter unchanged, and `toupper(97)` gives `A` because 97 is the code of `\'a\'`.',
              code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int number = 7;
    char digit = '7';

    printf("isdigit(7)   -> %s\\n", isdigit(number) ? "digit" : "not a digit");
    printf("isdigit('7') -> %s\\n",
           isdigit((unsigned char)digit) ? "digit" : "not a digit");
    printf("'7' has code %d, '7' - '0' = %d\\n", digit, digit - '0');

    printf("toupper('5') = %c\\n", toupper('5'));
    printf("toupper('!') = %c\\n", toupper('!'));
    printf("toupper(97)  = %c\\n", toupper(97));
    return 0;
}
`, tryThis: ['Print `tolower(\'Z\')` and `tolower(\'z\')`.', 'Try `isdigit(\'0\' + 7)`.'] },
          ],
        },
      ],
    },

    // ───── NUMBERS AND MATHS ─────
    {
      title: 'Numbers and maths',
      blurb: 'Square roots, powers, trigonometry and complex numbers.',
      items: [
        {
          slug: 'math-h',
          name: '<math.h>',
          summary: 'Square roots, powers, rounding, trigonometry and logarithms for `double` values.',
          facts: [['Gives you', 'sqrt, pow, sin, round'], ['Since', 'C89'], ['Link with', '`-lm` on Linux'], ['Works with', '`double` (and `f`/`l` versions)']],
          body: [
            { t: 'p', text: '`<math.h>` is C\'s calculator. It gives you square roots, powers, rounding, trigonometry (in radians), logarithms and more. Most functions take and return `double`; add `f` for `float` (`sqrtf`) or `l` for `long double` (`sqrtl`).' },
            { t: 'p', text: '**What it provides** (C17): about 60 different operations, most in three versions (`sqrt`, `sqrtf`, `sqrtl`), so close to 190 function names. Also the types `float_t` and `double_t`, the macros `HUGE_VAL`, `INFINITY` and `NAN` ([[inf-nan]]), and classification macros that work on any floating type: `isnan`, `isinf`, `isfinite`, `signbit`, `fpclassify`. `M_PI` is **not** standard C: it comes from POSIX, and with `gcc -std=c17` it is not defined at all, which is why the examples write pi as `acos(-1.0)`.' },
            { t: 'sub', text: 'Why Linux needs -lm' },
            { t: 'p', text: 'The header only **declares** the functions. Their machine code is in a separate library file, `libm.so.6`, not in `libc.so.6` with `printf`. gcc gives the linker libc automatically but libm only when you add `-lm` after your source file: `gcc main.c -o main -lm`. Without it, any call that is still there at run time fails with `undefined reference to \'sqrt\'`. The full story of object files, missing symbols and libraries is on the [[linking]] page. (The editor on this site always adds `-lm`.)' },
            { t: 'p', text: 'When an input is outside a function\'s domain (`sqrt(-1.0)`) or the result is too big (`exp(1000.0)`), the function returns a special value (NaN or infinity) and on glibc also sets `errno` to `EDOM` or `ERANGE` ([[hdr:errno-h]]).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['[[fn:sqrt]]', 'Square root', '`sqrt(16.0)` is 4.0'],
              ['[[fn:pow]]', 'Raises to a power', '`pow(2.0, 10.0)` is 1024.0'],
              ['[[fn:fabs]]', 'Absolute value of a `double`', '`fabs(-3.5)` is 3.5'],
              ['[[fn:floor-ceil-round-trunc]]', 'Rounds down / up / to nearest / toward 0', '`ceil(2.1)` is 3.0, `round(2.5)` is 3.0'],
              ['`sin` / `cos` / `tan` ([[fn:math-misc]])', 'Trigonometry, angle in radians', '`sin(0.0)` is 0.0'],
              ['`log` / `log10` / `exp`', 'Natural log / base-10 log / e to a power', '`log10(1000.0)` is 3.0'],
              ['`hypot`', 'Length of a right-angle hypotenuse', '`hypot(3.0, 4.0)` is 5.0'],
              ['[[fn:fmod]]', 'Remainder for decimals', '`fmod(7.5, 2.0)` is 1.5'],
              ['[[fn:isnan]]', 'Is it NaN? (a macro)', '`isnan(NAN)` is true'],
            ] },
            { t: 'uses', items: [
              { icon: 'Gamepad2', title: 'Game engines', text: 'Games use `sqrt`, `sin` and `cos` every frame to move characters, rotate cameras and measure distances.' },
              { icon: 'Banknote', title: 'Finance', text: 'Loan and savings calculators use `pow` for compound interest and `round` to show amounts to the cent.' },
              { icon: 'FlaskConical', title: 'Science and engineering', text: 'Simulation code for weather, physics and signal processing is built on `exp`, `log` and trigonometry.' },
            ] },
            { t: 'example', id: 'headers/math-h-7', title: 'Distance and compound interest', explain: '`hypot(3, 4)` gives the straight-line distance 5.00. Then `pow(1.05, years)` grows 1000 by 5% a year: after 10 years it is about 1628.89. `ceil` and `floor` round the result up and down to whole units.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    /* Distance between points (1,2) and (4,6) */
    double dx = 4.0 - 1.0, dy = 6.0 - 2.0;
    printf("Distance: %.2f\\n", hypot(dx, dy));

    /* 1000 saved at 5% a year */
    double start = 1000.0, rate = 0.05;
    for (int years = 0; years <= 10; years += 5) {
        double value = start * pow(1.0 + rate, years);
        printf("Year %2d: %.2f\\n", years, value);
    }

    double x = 1628.89;
    printf("ceil=%.0f floor=%.0f sqrt(2)=%.4f\\n",
           ceil(x), floor(x), sqrt(2.0));
    return 0;
}
`, tryThis: ['Change the rate to 0.10.', 'Print `sin(acos(-1.0) / 2)`: `acos(-1.0)` is pi, so this is sin of 90 degrees.'] },
            { t: 'note', tone: 'warn', title: 'Angles are in radians', text: 'Trig functions take **radians**, not degrees: 90 degrees is `90 * acos(-1.0) / 180`, about 1.5708. `sin(90.0)` is about 0.894, not 1.' },
            { t: 'example', id: 'headers/math-h-9', edge: true, title: 'Is a number equal to itself?', explain: '`NAN` means "not a number". Every comparison with NaN is false, even `x == x`, and every calculation with it gives NaN again, so one bad value spreads silently. `isnan(x)` is the only reliable test (and `x != x` is true only for NaN).',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x = NAN;

    printf("x = %f\\n", x);
    printf("x == x ? %s\\n", x == x ? "yes" : "no");
    printf("x < 1 ? %s, x >= 1 ? %s\\n",
           x < 1 ? "yes" : "no", x >= 1 ? "yes" : "no");
    printf("isnan(x) = %d\\n", isnan(x) != 0);
    printf("x + 1 = %f, x * 0 = %f\\n", x + 1, x * 0);
    return 0;
}
`, tryThis: ['Use `x = 0.0 / zero` where `double zero = 0.0;`.', 'Print `fmax(x, 5.0)`: it ignores the NaN.'] },
            { t: 'example', id: 'headers/math-h-10', edge: true, title: 'Remainders of negative numbers', explain: 'The result of `fmod` takes the sign of the **first** number, so `fmod(-7, 3)` is -1.0, not 2.0. `fmod(-6, 3)` gives **negative zero**: it prints as `-0.0` and still compares equal to 0.0, but dividing by it gives `-inf` instead of `inf`.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    printf("fmod( 7,  3) = %.1f\\n", fmod(7.0, 3.0));
    printf("fmod(-7,  3) = %.1f\\n", fmod(-7.0, 3.0));
    printf("fmod( 7, -3) = %.1f\\n", fmod(7.0, -3.0));
    printf("fmod(-6,  3) = %.1f\\n", fmod(-6.0, 3.0));

    double z = fmod(-6.0, 3.0);
    printf("z == 0.0 ? %s\\n", z == 0.0 ? "yes" : "no");
    printf("1 / z = %f\\n", 1.0 / z);
    return 0;
}
`, tryThis: ['Print `signbit(z) != 0` to detect the minus sign.', 'Print `remainder(8.0, 3.0)`: it rounds the quotient to nearest, so it gives -1.0.'] },
          ],
        },
        {
          slug: 'complex-h',
          name: '<complex.h>',
          summary: 'Complex numbers like 3 + 4i, with `creal`, `cimag`, `cabs` and complex versions of the maths functions.',
          facts: [['Gives you', 'double complex, I, cabs, csqrt'], ['Since', 'C99 (optional from C11)'], ['Link with', '`-lm` on Linux'], ['Imaginary unit', '`I`']],
          body: [
            { t: 'p', text: 'A complex number has a real part and an imaginary part, written like `3 + 4i`. `<complex.h>` lets you write that directly in C as `3.0 + 4.0 * I` and do arithmetic with `+ - * /` as normal.' },
            { t: 'p', text: 'It also has complex versions of the maths functions, each starting with `c`: `csqrt`, `cexp`, `cpow` (see [[fn:complex-functions]]). Since C11 the header is optional; a compiler without it defines `__STDC_NO_COMPLEX__`. gcc supports it.' },
            { t: 'p', text: '**What it provides** (C17): the macros `complex` (spelled out as the keyword `_Complex`), `I` and `CMPLX`, and about 22 operations in three versions each (`csqrt`, `csqrtf`, `csqrtl`). Like `<math.h>`, the code is in libm, so Linux needs `-lm`.' },
            { t: 'sub', text: 'The I macro and how a complex number is stored' },
            { t: 'p', text: 'A `double complex` is simply **two `double`s side by side** in memory, real part first: 16 bytes. Arithmetic on it compiles to arithmetic on both halves (for `*`, the formula (a+bi)(c+di) = (ac-bd) + (ad+bc)i). `I` is a macro for a constant with real part 0 and imaginary part 1. On glibc it is spelled `(__extension__ 1.0iF)`, a gcc literal suffix. So `3.0 + 4.0 * I` is ordinary arithmetic: `4.0 * I` is 0 + 4i, and adding 3.0 gives 3 + 4i.' },
            { t: 'example', id: 'headers/complex-h-5', title: 'What I and complex really are', explain: 'The `#x` trick prints what the macros expand to on glibc: `complex` is `_Complex` and `I` is `(__extension__ 1.0iF)`. A `float complex` is 8 bytes (two 4-byte floats) and a `double complex` 16 bytes (two doubles). `I * I` is -1 + 0i.',
              code: `#include <stdio.h>
#include <complex.h>

#define STR(x)  #x
#define XSTR(x) STR(x)

int main(void)
{
    printf("complex -> %s\\n", XSTR(complex));
    printf("I       -> %s\\n", XSTR(I));
    printf("sizeof(float complex)  = %zu\\n", sizeof(float complex));
    printf("sizeof(double complex) = %zu\\n", sizeof(double complex));

    double complex sq = I * I;
    printf("I * I = %.1f %+.1fi\\n", creal(sq), cimag(sq));
    return 0;
}
`, tryThis: ['Print `XSTR(CMPLX(1.0, 2.0))`.', 'Print `sizeof(long double complex)`.'] },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`double complex`', 'A complex number made of two `double`s', '`double complex z = 3 + 4*I;`'],
              ['`I`', 'The imaginary unit, i', '`I * I` is -1'],
              ['`creal` / `cimag` ([[fn:complex-functions]])', 'Real part / imaginary part', '`cimag(3 + 4*I)` is 4.0'],
              ['`cabs`', 'Size (modulus) of the number', '`cabs(3 + 4*I)` is 5.0'],
              ['`carg`', 'Angle (argument) in radians', '`carg(I)` is about 1.5708'],
              ['`conj`', 'Flips the sign of the imaginary part', '`conj(3 + 4*I)` is 3 - 4i'],
              ['`csqrt`', 'Square root, works for negatives', '`csqrt(-4.0)` is 2i'],
              ['`cexp`', 'e raised to a complex power', '`cexp(I * pi)` is about -1'],
            ] },
            { t: 'uses', items: [
              { icon: 'Network', title: 'Wi-Fi and 5G', text: 'Radio signal processing represents waves as complex numbers; FFT libraries like FFTW use complex types for every sample.' },
              { icon: 'Music', title: 'Audio analysis', text: 'Equalizers and spectrum analyzers turn sound into complex frequency values and read their size with `cabs`.' },
              { icon: 'Cpu', title: 'Electrical engineering', text: 'Circuit simulators describe AC voltage and impedance as complex numbers.' },
            ] },
            { t: 'example', id: 'headers/complex-h-8', title: 'Solve x² + 2x + 5 = 0', explain: 'The discriminant `b*b - 4*a*c` is -16, so the roots are not real numbers. `csqrt(-16)` gives `4i`, and the two roots come out as -1 + 2i and -1 - 2i. `cabs` shows each root has size about 2.236 (the square root of 5).',
              code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double a = 1.0, b = 2.0, c = 5.0;
    double complex disc = b * b - 4.0 * a * c;   /* -16 */
    double complex root = csqrt(disc);           /* 4i  */

    double complex x1 = (-b + root) / (2.0 * a);
    double complex x2 = (-b - root) / (2.0 * a);

    printf("x1 = %.1f %+.1fi\\n", creal(x1), cimag(x1));
    printf("x2 = %.1f %+.1fi\\n", creal(x2), cimag(x2));
    printf("|x1| = %.3f\\n", cabs(x1));

    double complex z = (3.0 + 4.0 * I) * conj(3.0 + 4.0 * I);
    printf("(3+4i)(3-4i) = %.1f %+.1fi\\n", creal(z), cimag(z));
    return 0;
}
`, tryThis: ['Change `c` to 1.0 so the roots become real.', 'Print `carg(x1)` to see the angle.'] },
            { t: 'note', tone: 'warn', title: 'printf has no complex format', text: 'There is no `printf` format for a complex number. Print the two parts separately with `creal(z)` and `cimag(z)`, as in the example.' },
            { t: 'example', id: 'headers/complex-h-10', edge: true, title: 'Two square roots of -4', explain: 'Plain `sqrt` cannot handle a negative and returns NaN (glibc prints it as `-nan`). `csqrt` gives 2i, but the **sign of the zero** imaginary part decides which side of the cut you are on: -4 + 0i gives +2i, while -4 - 0i gives -2i, even though `==` says the two inputs are equal. `CMPLX` builds the number with exactly the zero you ask for.',
              code: `#include <stdio.h>
#include <math.h>
#include <complex.h>

int main(void)
{
    volatile double minus4 = -4.0;
    double complex above = CMPLX(-4.0, 0.0);
    double complex below = CMPLX(-4.0, -0.0);
    double complex r1 = csqrt(above);
    double complex r2 = csqrt(below);

    printf("sqrt(-4)       = %f\\n", sqrt(minus4));
    printf("csqrt(-4 + 0i) = %.1f %+.1fi\\n", creal(r1), cimag(r1));
    printf("csqrt(-4 - 0i) = %.1f %+.1fi\\n", creal(r2), cimag(r2));
    printf("inputs equal?  %s\\n", above == below ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try `clog` on the same two inputs and compare the imaginary parts.', 'Change -4.0 to 4.0.'] },
            { t: 'example', id: 'headers/complex-h-11', edge: true, title: 'Where did the i go?', explain: 'Assigning a complex number to a plain `double` keeps only the real part, silently: no error and no warning with `-Wall -Wextra`. So `d` is 3.0, and `z == 3.0` is false because the 4i part is still in `z`. Use `cabs(z)` if you wanted the size (5.0).',
              code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double complex z = 3.0 + 4.0 * I;
    double d = z;

    printf("d = %.1f\\n", d);
    printf("z == 3.0 ? %s\\n", z == 3.0 ? "yes" : "no");
    printf("d == 3.0 ? %s\\n", d == 3.0 ? "yes" : "no");
    printf("cabs(z) = %.1f\\n", cabs(z));
    return 0;
}
`, tryThis: ['Add `-Wconversion` to the gcc flags: it warns about this line.', 'Assign `I * I` to a `double` and print it.'] },
          ],
        },
      ],
    },

    // ───── TYPES AND LIMITS ─────
    {
      title: 'Types and limits',
      blurb: 'Extra types like bool and int32_t, and the smallest and largest values each type can hold.',
      items: [
        {
          slug: 'stdbool-h',
          name: '<stdbool.h>',
          summary: 'Lets you write `bool`, `true` and `false` instead of using plain 1 and 0.',
          facts: [['Gives you', 'bool, true, false'], ['Since', 'C99'], ['Link with', 'nothing extra'], ['Real type', '`_Bool` (1 byte on gcc)']],
          body: [
            { t: 'p', text: 'C99 added a true/false type called `_Bool`. The name is awkward, so `<stdbool.h>` defines the friendly names `bool`, `true` (1) and `false` (0). Your code then reads like plain English: `bool found = false;`.' },
            { t: 'p', text: 'A `bool` can only hold 0 or 1. Assigning any non-zero value stores 1 (how C decides what counts as true: [[truthiness]]; the type itself: [[type:bool]]). In C23 `bool`, `true` and `false` become keywords, so the header is no longer needed there, but it is still harmless to include.' },
            { t: 'p', text: '**What it provides**: four macros and nothing else: no functions, no new type. It is one of the smallest headers, and it comes with gcc itself, not with glibc. The whole working part fits in a few lines:' },
            { t: 'code', caption: 'From gcc 13\'s stdbool.h (comments and C++ part removed)', code: `#ifndef _STDBOOL_H
#define _STDBOOL_H
#if defined __STDC_VERSION__ && __STDC_VERSION__ > 201710L
/* C23: bool, true and false are keywords; nothing to define */
#else
#define bool    _Bool
#define true    1
#define false   0
#endif
#define __bool_true_false_are_defined   1
#endif` },
            { t: 'p', text: 'So `bool flag = true;` reaches the compiler as `_Bool flag = 1;`. `true` is the plain `int` 1, which is why `sizeof(true)` is 4 (edge case below).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`bool`', 'The true/false type (a macro for `_Bool`)', '`bool done = false;`'],
              ['`true`', 'The value 1', '`return true;`'],
              ['`false`', 'The value 0', '`while (!false)`'],
              ['`_Bool`', 'The underlying built-in type', '`_Bool b = 5;` stores 1'],
              ['`__bool_true_false_are_defined`', 'Set to 1 when the header is included', '`#if __bool_true_false_are_defined`'],
            ] },
            { t: 'uses', items: [
              { icon: 'ToggleRight', title: 'Feature flags', text: 'Programs keep settings such as `bool verbose` or `bool dark_mode` that are simply on or off.' },
              { icon: 'TrafficCone', title: 'Embedded controllers', text: 'Firmware for traffic lights and machines tracks states like `bool door_open` or `bool alarm_active`.' },
            ] },
            { t: 'example', id: 'headers/stdbool-h-7', title: 'A function that answers yes or no', explain: '`is_prime` returns a `bool`, which makes its purpose obvious. The loop prints the primes up to 20: 2 3 5 7 11 13 17 19. Printing a `bool` with `%d` shows 1 or 0, and `_Bool` stores 1 for any non-zero value such as 42.',
              code: `#include <stdio.h>
#include <stdbool.h>

bool is_prime(int n)
{
    if (n < 2)
        return false;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0)
            return false;
    return true;
}

int main(void)
{
    printf("Primes up to 20:");
    for (int i = 1; i <= 20; i++)
        if (is_prime(i))
            printf(" %d", i);
    printf("\\n");

    bool flag = 42;                  /* any non-zero becomes 1 */
    printf("flag = %d\\n", flag);
    printf("is 9 prime? %s\\n", is_prime(9) ? "yes" : "no");
    return 0;
}
`, tryThis: ['Change the limit to 50.', 'Write `bool is_even(int n)` and use it.'] },
            { t: 'note', tone: 'warn', title: 'No %b for bool', text: '`printf` has no format just for `bool` in C17. Use `%d` to print 1 or 0, or `b ? "true" : "false"` to print words.' },
            { t: 'example', id: 'headers/stdbool-h-9', edge: true, title: 'Half a truth', explain: 'Converting to `bool` asks only "is it non-zero?", so 0.5 and 256 both become 1. Converting to other types cuts the value instead: 0.5 becomes `int` 0, and 256 wraps to 0 in an `unsigned char`. A flag kept in a small integer type can quietly turn false.',
              code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    double half = 0.5;
    int big = 256;

    bool b1 = half;
    int  i1 = half;
    bool b2 = big;
    unsigned char c2 = big;

    printf("0.5 -> bool %d, int %d\\n", b1, i1);
    printf("256 -> bool %d, unsigned char %d\\n", b2, c2);
    return 0;
}
`, tryThis: ['Try `half = 0.0001`.', 'Try `big = -1`.'] },
            { t: 'example', id: 'headers/stdbool-h-10', edge: true, title: 'Doing sums with true', explain: '`true` is just the `int` 1, so `true + true` is 2 and `sizeof(true)` is 4 (an `int`), while a `bool` variable is 1 byte. A `bool` can never hold 2: after `b = b + 1` it is still 1. And `b - 1` on false is -1, which is non-zero, so storing it gives 1 (true). (gcc even warns if you write `b++` or `b--` on a `bool`.)',
              code: `#include <stdio.h>
#include <stdbool.h>

int main(void)
{
    bool b = true;

    printf("true + true  = %d\\n", true + true);
    printf("sizeof(true) = %zu, sizeof(bool) = %zu\\n",
           sizeof(true), sizeof(bool));

    b = b + 1;
    printf("true  + 1 -> %d\\n", b);
    b = false;
    b = b - 1;
    printf("false - 1 -> %d\\n", b);
    return 0;
}
`, tryThis: ['Do `b = b - 1;` once more and print `b`.', 'Print `(bool)2 == true`.'] },
          ],
        },
        {
          slug: 'stdint-h',
          name: '<stdint.h>',
          summary: 'Integer types with an exact, guaranteed size, such as `int32_t` and `uint8_t`.',
          facts: [['Gives you', 'int8_t … int64_t, uint8_t …'], ['Since', 'C99'], ['Link with', 'nothing extra'], ['Also', 'INT32_MAX, SIZE_MAX']],
          body: [
            { t: 'p', text: 'The size of `int` or `long` can differ between machines. `<stdint.h>` fixes that with types whose size is in the name: `int32_t` is always exactly 32 bits, `uint8_t` is always an unsigned 8-bit byte.' },
            { t: 'p', text: 'It also gives the limits of each type (`INT32_MAX`, `UINT8_MAX`) and "at least" / "fastest" variants such as `int_least16_t` and `int_fast32_t`. Why exact sizes matter is explained in [[exact-width-types]].' },
            { t: 'p', text: '**What it provides**: only typedefs and macros, no functions. About 30 type names (exact-width, least, fast, `intptr_t`, `intmax_t` and their unsigned partners), a `_MIN` / `_MAX` macro for each, `SIZE_MAX` and `PTRDIFF_MAX`, and constant macros such as `INT64_C(5)` that give a literal the right suffix.' },
            { t: 'sub', text: 'Just new names for existing types' },
            { t: 'p', text: '`int32_t` is not a new kind of integer. The header picks, for this platform, which built-in type has exactly that size and gives it a second name with `typedef`. The compiler treats both names as the same type.' },
            { t: 'code', caption: 'From glibc 2.39 on x86-64 (bits/types.h, bits/stdint-intn.h, stdint.h)', code: `typedef signed char       __int8_t;
typedef signed long int   __int64_t;    /* long is 8 bytes here */
typedef __int8_t  int8_t;
typedef __int64_t int64_t;
# define INT32_MAX   (2147483647)
# define UINT8_MAX   (255)
# define INT64_C(c)  c ## L             /* INT64_C(5) -> 5L */` },
            { t: 'p', text: 'On 64-bit Windows `long` is only 4 bytes, so there `int64_t` is `long long`. Same name, different underlying type: that is exactly why `printf` needs the portable format macros from [[hdr:inttypes-h]].' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`int8_t` / `uint8_t`', 'Exactly 8 bits, signed / unsigned', '`uint8_t red = 255;`'],
              ['`int16_t` / `uint16_t`', 'Exactly 16 bits', '`uint16_t port = 8080;`'],
              ['`int32_t` / `uint32_t`', 'Exactly 32 bits', '`int32_t temp = -40;`'],
              ['`int64_t` / `uint64_t`', 'Exactly 64 bits', '`int64_t ms = 1700000000000;`'],
              ['`INT32_MAX` / `UINT8_MAX`', 'Largest value of a type', '`UINT8_MAX` is 255'],
              ['`intptr_t` / `uintptr_t`', 'An integer big enough to hold a pointer', '`uintptr_t a = (uintptr_t)p;`'],
              ['`SIZE_MAX`', 'Largest value of `size_t`', '`if (n > SIZE_MAX / 4)`'],
              ['`intmax_t`', 'The widest integer type available', '`intmax_t big = 0;`'],
            ] },
            { t: 'uses', items: [
              { icon: 'FileImage', title: 'Image formats', text: 'PNG and BMP readers store each colour channel as a `uint8_t` (0-255) and read file headers as `uint32_t` fields.' },
              { icon: 'Network', title: 'Network protocols', text: 'IP and TCP headers have fields of exact sizes, like a 16-bit port number, so network code uses `uint16_t` and `uint32_t`.' },
              { icon: 'Cpu', title: 'Microcontrollers', text: 'Arduino and other embedded code uses `uint8_t` and `uint16_t` to match hardware registers exactly.' },
            ] },
            { t: 'example', id: 'headers/stdint-h-9', title: 'Exact sizes and wrap-around', explain: 'The sizes are the same on every machine: 1, 2, 4 and 8 bytes. A `uint8_t` holds 0 to 255, so adding 10 to 250 wraps around to 4. The colour `#FF8800` is split into three bytes: 255, 136 and 0.',
              code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    printf("int8_t=%zu int16_t=%zu int32_t=%zu int64_t=%zu bytes\\n",
           sizeof(int8_t), sizeof(int16_t),
           sizeof(int32_t), sizeof(int64_t));

    uint8_t level = 250;
    level += 10;                         /* 260 does not fit: wraps */
    printf("250 + 10 as uint8_t = %d\\n", level);
    printf("UINT8_MAX = %d, INT16_MAX = %d\\n", UINT8_MAX, INT16_MAX);

    uint32_t colour = 0xFF8800;          /* RGB packed in one value */
    uint8_t r = (colour >> 16) & 0xFF;
    uint8_t g = (colour >> 8) & 0xFF;
    uint8_t b = colour & 0xFF;
    printf("r=%d g=%d b=%d\\n", r, g, b);
    return 0;
}
`, tryThis: ['Change `level` to start at 255 and add 1.', 'Try another colour such as `0x3366CC`.'] },
            { t: 'note', tone: 'warn', title: 'Printing the big ones', text: 'Small types like `uint8_t` are promoted to `int`, so `%d` works. For `int64_t` or `uint32_t` the right `printf` format depends on the platform; use the `PRId64` / `PRIu32` macros from `<inttypes.h>`.' },
            { t: 'example', id: 'headers/stdint-h-11', edge: true, title: 'Adding two bytes', explain: 'Before arithmetic, any type smaller than `int` (like `uint8_t`) is **promoted** to `int`. So `a + b` is the `int` 300 (4 bytes), not a wrapped byte; it only becomes 44 when stored back in a `uint8_t`. For the same reason `zero - 1` is the `int` -1, which really is less than 0.',
              code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    uint8_t a = 200, b = 100;
    uint8_t zero = 0;

    printf("a + b = %d\\n", a + b);
    printf("sizeof(a + b) = %zu\\n", sizeof(a + b));

    uint8_t stored = a + b;
    printf("stored in uint8_t = %d\\n", stored);
    printf("zero - 1 < 0 ? %s\\n", zero - 1 < 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Change `uint8_t` to `uint32_t` everywhere and run again.', 'Print `sizeof(a)` next to `sizeof(a + b)`.'] },
            { t: 'example', id: 'headers/stdint-h-12', edge: true, title: 'Two unsigned numbers, one signed overflow', explain: '`uint16_t` is promoted to (signed) `int` before multiplying, as `sizeof(a * a)` = 4 shows. 65535 * 65535 = 4294836225, which is bigger than `INT32_MAX`, so plain `a * a` is a **signed overflow**: undefined behaviour, even though both operands are unsigned. Casting one operand to `uint32_t` keeps the maths unsigned and safe.',
              code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    uint16_t a = 65535;

    printf("sizeof(a)     = %zu\\n", sizeof a);
    printf("sizeof(a * a) = %zu\\n", sizeof(a * a));
    printf("INT32_MAX     = %d\\n", INT32_MAX);

    uint32_t safe = (uint32_t)a * a;
    printf("(uint32_t)a * a = %u\\n", safe);
    return 0;
}
`, tryThis: ['Change `a` to 1000: now `a * a` fits in an `int`.', 'Print `(uint32_t)a * a * 2` and see it wrap.'] },
          ],
        },
        {
          slug: 'inttypes-h',
          name: '<inttypes.h>',
          summary: 'Portable `printf` and `scanf` formats for the `<stdint.h>` types, like `PRId64` and `SCNu32`.',
          facts: [['Gives you', 'PRId64, PRIu32, SCNd32'], ['Since', 'C99'], ['Link with', 'nothing extra'], ['Includes', '`<stdint.h>` for you']],
          body: [
            { t: 'p', text: 'Which `printf` format prints an `int64_t`? On 64-bit Linux it is `%ld`, but on Windows it is `%lld`. `<inttypes.h>` solves this with macros that expand to the right letters for your platform: `PRId64` for printing, `SCNd64` for reading.' },
            { t: 'p', text: 'The macros are strings, so you glue them into the format: `printf("%" PRId64 "\\n", x)`. The header also includes `<stdint.h>`, so one include gives you both the types and the formats.' },
            { t: 'p', text: '**What it provides**: about 180 `PRI...` and `SCN...` string macros (one per type, conversion letter and direction), the type `imaxdiv_t`, and 6 functions for `intmax_t`: `imaxabs`, `imaxdiv`, `strtoimax`, `strtoumax`, `wcstoimax`, `wcstoumax`.' },
            { t: 'sub', text: 'How the format macros work' },
            { t: 'code', caption: 'From /usr/include/inttypes.h (glibc 2.39, x86-64)', code: `# define __PRI64_PREFIX  "l"             /* int64_t is long here */
# define PRId32          "d"
# define PRId64          __PRI64_PREFIX "d"
# define SCNu8           "hhu"` },
            { t: 'p', text: 'Two steps happen before the program ever runs. First the preprocessor replaces `PRId64` with `"l" "d"`. Then the compiler joins string literals that stand next to each other, so `"%" "l" "d" "\\n"` becomes the single string `"%ld\\n"`. By the time [[fn:printf]] reads the format ([[format-string]]), it is an ordinary `%ld` ([[fmt:d-i]] with the `l` length).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`PRId32` / `PRId64`', 'Print a signed `int32_t` / `int64_t`', '`printf("%" PRId64, n);`'],
              ['`PRIu8` … `PRIu64`', 'Print an unsigned fixed-size integer', '`printf("%" PRIu32, n);`'],
              ['`PRIx32` / `PRIX64`', 'Print in hex (small / capital letters)', '`printf("%08" PRIx32, n);`'],
              ['`SCNd32` / `SCNu64`', 'Read a fixed-size integer with `scanf`', '`scanf("%" SCNd32, &n);`'],
              ['`PRIdMAX`', 'Print an `intmax_t`', '`printf("%" PRIdMAX, m);`'],
              ['`strtoimax`', 'Converts a string to `intmax_t`', '`strtoimax("42", NULL, 10)`'],
              ['`imaxabs`', 'Absolute value of an `intmax_t`', '`imaxabs(-5)` is 5'],
            ] },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Databases', text: 'Database engines such as SQLite print 64-bit row IDs and file offsets, which must format correctly on every platform.' },
              { icon: 'Server', title: 'Cross-platform servers', text: 'Code that builds on Linux, macOS and Windows uses `PRIu64` for byte counters so logs never show garbage.' },
            ] },
            { t: 'example', id: 'headers/inttypes-h-8', title: 'Read and print 64-bit values portably', explain: 'The program reads a file size in bytes with `SCNu64`. It prints it back with `PRIu64`, works out the size in mebibytes, and shows a 32-bit value in hex with `PRIx32`. The same code would work unchanged on Windows.',
              code: `#include <stdio.h>
#include <inttypes.h>

int main(void)
{
    uint64_t bytes;
    if (scanf("%" SCNu64, &bytes) != 1) {
        printf("Please enter a number\\n");
        return 0;
    }
    printf("Size: %" PRIu64 " bytes\\n", bytes);
    printf("That is %" PRIu64 " MiB\\n", bytes / (1024 * 1024));

    int64_t change = -1500000000000;
    printf("Change: %" PRId64 "\\n", change);

    uint32_t magic = 0xCAFEBABE;
    printf("Magic: 0x%08" PRIX32 "\\n", magic);
    return 0;
}
`, stdin: '5368709120\n', tryThis: ['Change the input to `1048576`.', 'Swap `PRIX32` for `PRIx32` to get small hex letters.'] },
            { t: 'note', tone: 'warn', title: 'The % stays outside the macro', text: 'The macro holds only the letters, not the `%`. Write `"%" PRId64`, not `PRId64` on its own and not `"%PRId64"` (inside quotes the name is just text).' },
            { t: 'example', id: 'headers/inttypes-h-10', edge: true, title: 'What is inside PRId64?', explain: 'The macros are plain string pieces. On x86-64 Linux `PRId64` is `"ld"` and `PRIx8` is just `"x"`, because `printf` receives small types promoted to `int`. But `SCNu8` is `"hhu"`: `scanf` writes through a pointer, so it must know the target is 1 byte. Using `%u` to read a `uint8_t` would overwrite 3 bytes next to it.',
              code: `#include <stdio.h>
#include <inttypes.h>

int main(void)
{
    printf("PRId64 = \\"%s\\"\\n", PRId64);
    printf("PRIu32 = \\"%s\\"\\n", PRIu32);
    printf("PRIx8  = \\"%s\\"\\n", PRIx8);
    printf("SCNu8  = \\"%s\\"\\n", SCNu8);
    printf("glued  = \\"%s\\"\\n", "%08" PRIx32);
    return 0;
}
`, tryThis: ['Print `SCNd16` and `PRId16`.', 'Print `PRIdMAX` and `PRIuPTR`.'] },
            { t: 'example', id: 'headers/inttypes-h-11', edge: true, title: 'Reading -1 into an unsigned number', explain: 'Unsigned conversions (`%u`, `SCNu32`, `strtoumax`) happily accept a minus sign: they read 1, then negate it in unsigned arithmetic, which wraps to the largest value. So `-1` becomes 4294967295 and 18446744073709551615 with no error. If negatives are not allowed, check for a `-` yourself or read into a signed type first.',
              code: `#include <stdio.h>
#include <inttypes.h>

int main(void)
{
    uint32_t n;
    if (scanf("%" SCNu32, &n) != 1) {
        printf("not a number\\n");
        return 0;
    }
    printf("read: %" PRIu32 "\\n", n);

    uintmax_t m = strtoumax("-1", NULL, 10);
    printf("strtoumax(\\"-1\\") = %" PRIuMAX "\\n", m);
    return 0;
}
`, stdin: '-1\n', tryThis: ['Change the input to `-2`.', 'Read into an `int32_t` with `SCNd32` instead.'] },
          ],
        },
        {
          slug: 'limits-h',
          name: '<limits.h>',
          summary: 'The smallest and largest values that `char`, `int`, `long` and the other integer types can hold.',
          facts: [['Gives you', 'INT_MAX, INT_MIN, CHAR_BIT'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['On x86-64', '`INT_MAX` is 2147483647']],
          body: [
            { t: 'p', text: 'Every integer type has a fixed range. `<limits.h>` tells you that range as named constants, so you never have to remember that an `int` tops out at 2147483647. Use them to check for overflow **before** it happens. Where the ranges come from is explained in [[size-and-range]] and [[limits-h]].' },
            { t: 'p', text: '**What it provides**: 19 macros (C17) and nothing else: `CHAR_BIT`, `MB_LEN_MAX`, and a `_MIN` / `_MAX` for each integer type. No functions, no types.' },
            { t: 'sub', text: 'Fixed when the program is compiled' },
            { t: 'p', text: 'The values are not looked up while the program runs. The compiler already knows the target machine and predefines names such as `__INT_MAX__`; the header just gives them their standard names. The number is then written straight into your program as a constant, so you can even use it in `#if`.' },
            { t: 'code', caption: 'From gcc 13\'s own limits.h', code: `#define CHAR_BIT __CHAR_BIT__      /* 8 */
#define INT_MAX  __INT_MAX__       /* 0x7fffffff */
#define LONG_MAX __LONG_MAX__      /* 0x7fffffffffffffffL on x86-64 Linux */` },
            { t: 'p', text: 'So the values belong to the platform you compile for, not the machine you run on. `LONG_MAX` is 9223372036854775807 when compiling for 64-bit Linux, but 2147483647 when compiling for 64-bit Windows, where `long` is 4 bytes.' },
            { t: 'table', head: ['Name', 'What it does', 'Example (gcc, x86-64)'], rows: [
              ['`CHAR_BIT`', 'Bits in one byte', '8'],
              ['`CHAR_MIN` / `CHAR_MAX`', 'Range of plain `char`', '-128 / 127'],
              ['`UCHAR_MAX`', 'Largest `unsigned char`', '255'],
              ['`SHRT_MAX`', 'Largest `short`', '32767'],
              ['`INT_MIN` / `INT_MAX`', 'Range of `int`', '-2147483648 / 2147483647'],
              ['`UINT_MAX`', 'Largest `unsigned int`', '4294967295'],
              ['`LONG_MAX`', 'Largest `long`', '9223372036854775807'],
              ['`LLONG_MAX`', 'Largest `long long`', '9223372036854775807'],
            ] },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'Security checks', text: 'Browsers and operating systems check sizes against `INT_MAX` before adding them, because integer overflow is a classic source of security holes.' },
              { icon: 'ListOrdered', title: 'Finding a minimum', text: 'Code that searches for the smallest value often starts with `int best = INT_MAX;` so any real value is smaller.' },
            ] },
            { t: 'example', id: 'headers/limits-h-8', title: 'Ranges and a safe add', explain: 'The program prints the ranges of a few types on this machine. `safe_add` checks against `INT_MAX` and `INT_MIN` before adding, so `2000000000 + 2000000000` is refused instead of silently overflowing, while `100 + 23` works.',
              code: `#include <stdio.h>
#include <stdbool.h>
#include <limits.h>

bool safe_add(int a, int b, int *out)
{
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b))
        return false;                    /* would overflow */
    *out = a + b;
    return true;
}

int main(void)
{
    printf("bits per byte: %d\\n", CHAR_BIT);
    printf("int:   %d to %d\\n", INT_MIN, INT_MAX);
    printf("uint:  0 to %u\\n", UINT_MAX);
    printf("llong: up to %lld\\n", LLONG_MAX);

    int sum;
    if (safe_add(100, 23, &sum))
        printf("100 + 23 = %d\\n", sum);
    if (!safe_add(2000000000, 2000000000, &sum))
        printf("2000000000 + 2000000000 would overflow\\n");
    return 0;
}
`, tryThis: ['Print `SHRT_MIN` and `SHRT_MAX`.', 'Try `safe_add(-2000000000, -2000000000, &sum)`.'] },
            { t: 'note', tone: 'warn', title: 'INT_MAX + 1 is not INT_MIN', text: 'Overflowing a **signed** integer is undefined behaviour ([[signed-overflow]]). Test with the limits first, as `safe_add` does. Unsigned types wrap around instead ([[unsigned-wraparound]]).' },
            { t: 'example', id: 'headers/limits-h-10', edge: true, title: 'How big is the smallest int?', explain: 'C has no negative literals: `-2147483648` is the minus operator applied to `2147483648`, which is too big for `int` and so becomes a `long` (8 bytes on x86-64). That is why `<limits.h>` defines `INT_MIN` as `(-INT_MAX - 1)`, which stays a 4-byte `int`.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("sizeof(INT_MIN)     = %zu\\n", sizeof(INT_MIN));
    printf("sizeof(-2147483648) = %zu\\n", sizeof(-2147483648));
    printf("sizeof(2147483647)  = %zu\\n", sizeof(2147483647));
    printf("sizeof(2147483648)  = %zu\\n", sizeof(2147483648));
    printf("INT_MIN = %d\\n", INT_MIN);
    return 0;
}
`, tryThis: ['Print `sizeof(4294967295u)` and `sizeof(4294967296u)`.', 'Print `sizeof(-1)`.'] },
            { t: 'example', id: 'headers/limits-h-11', edge: true, title: 'Storing a big product in long long', explain: '100000 * 100000 is 10000000000, far above `INT_MAX`. Writing `long long area = width * height;` does not help: the multiplication happens in `int` **first**, which is a signed overflow (undefined behaviour), and only then is the result widened. Cast one operand, as in `(long long)width * height`, or check against `INT_MAX / height` before multiplying.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int width = 100000, height = 100000;

    printf("INT_MAX = %d\\n", INT_MAX);
    printf("needs   = %lld\\n", (long long)width * height);

    if (width > INT_MAX / height)
        printf("width * height does not fit in int\\n");
    else
        printf("area = %d\\n", width * height);
    return 0;
}
`, tryThis: ['Change both sizes to 40000.', 'Change both sizes to 46341, just above the square root of `INT_MAX`.'] },
          ],
        },
        {
          slug: 'float-h',
          name: '<float.h>',
          summary: 'The range and precision of `float`, `double` and `long double`, such as `DBL_MAX` and `DBL_EPSILON`.',
          facts: [['Gives you', 'DBL_EPSILON, FLT_MAX, DBL_DIG'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['double digits', 'about 15 (`DBL_DIG`)']],
          body: [
            { t: 'p', text: '`<float.h>` is the decimal-number partner of `<limits.h>`. It tells you how big a `float` or `double` can get, how small a positive value it can hold, and how many decimal digits it keeps accurately.' },
            { t: 'p', text: 'The most useful value is `DBL_EPSILON`: the gap between 1.0 and the next `double`. It shows how fine the "grid" of decimal numbers is, and why `0.1 + 0.2` is not exactly `0.3` ([[float-precision]]).' },
            { t: 'p', text: '**What it provides**: about 40 macros and nothing else. For each of `FLT_`, `DBL_` and `LDBL_`: `_MANT_DIG`, `_DIG`, `_MIN_EXP`, `_MAX_EXP`, `_MIN`, `_MAX`, `_EPSILON`, `_TRUE_MIN` and a few more, plus `FLT_RADIX`, `FLT_ROUNDS` and `FLT_EVAL_METHOD`.' },
            { t: 'sub', text: 'Fixed when the program is compiled' },
            { t: 'p', text: 'As with `<limits.h>`, the compiler predefines the values (`#define DBL_EPSILON __DBL_EPSILON__`) and they are compiled into your program as constants. On x86-64 they describe the IEEE 754 formats ([[ieee754]]): `float` has a 24-bit mantissa and `double` 53 bits, which is where `FLT_DIG` 6 and `DBL_DIG` 15 come from. `long double` differs by platform: 80-bit x87 format with 64 mantissa bits on x86-64 Linux, but the same as `double` with Microsoft\'s compiler.' },
            { t: 'table', head: ['Name', 'What it does', 'Example (gcc, x86-64)'], rows: [
              ['`FLT_MAX` / `DBL_MAX`', 'Largest finite value', 'about 3.4e38 / 1.8e308'],
              ['`FLT_MIN` / `DBL_MIN`', 'Smallest positive normal value', 'about 1.2e-38 / 2.2e-308'],
              ['`FLT_EPSILON`', 'Gap after 1.0 for `float`', 'about 1.19e-07'],
              ['`DBL_EPSILON`', 'Gap after 1.0 for `double`', 'about 2.22e-16'],
              ['`FLT_DIG` / `DBL_DIG`', 'Decimal digits kept accurately', '6 / 15'],
              ['`FLT_MANT_DIG` / `DBL_MANT_DIG`', 'Bits in the mantissa', '24 / 53'],
              ['`FLT_RADIX`', 'Number base used internally', '2'],
            ] },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Scientific code', text: 'Numerical libraries pick stopping tolerances from `DBL_EPSILON` so iterations stop when no more precision is possible.' },
              { icon: 'Gamepad2', title: 'Physics engines', text: 'Game physics compares positions with a small tolerance instead of `==`, because tiny rounding errors build up every frame.' },
            ] },
            { t: 'example', id: 'headers/float-h-7', title: 'Why 0.1 + 0.2 is not 0.3', explain: 'The ranges show `float` keeps 6 digits and `double` 15. Printed with 17 digits, `0.1 + 0.2` is 0.30000000000000004, so `==` says "not equal". Comparing the difference with a tolerance based on `DBL_EPSILON` says they are close enough.',
              code: `#include <stdio.h>
#include <float.h>
#include <math.h>

int main(void)
{
    printf("float:  max %g, %d digits\\n", FLT_MAX, FLT_DIG);
    printf("double: max %g, %d digits\\n", DBL_MAX, DBL_DIG);
    printf("DBL_EPSILON = %g\\n", DBL_EPSILON);

    double a = 0.1 + 0.2;
    double b = 0.3;
    printf("0.1 + 0.2 = %.17f\\n", a);

    printf("a == b ? %s\\n", a == b ? "equal" : "not equal");
    if (fabs(a - b) < 4 * DBL_EPSILON)
        printf("close enough: treat as equal\\n");
    return 0;
}
`, tryThis: ['Change `%.17f` to `%.2f` and see the error disappear from view.', 'Try the same with `float` and `FLT_EPSILON`.'] },
            { t: 'note', tone: 'warn', title: 'Never compare decimals with ==', text: 'Compare with a tolerance instead ([[float-comparison]]). For large numbers scale the tolerance by their size, because `DBL_EPSILON` only describes the gap near 1.0.' },
            { t: 'example', id: 'headers/float-h-9', edge: true, title: 'Adding 1 that does nothing', explain: 'A `float` has 24 bits of mantissa (`FLT_MANT_DIG`). At 16777216 (2 to the 24) the gap between neighbouring floats is already 2, so `big + 1` rounds straight back to `big`, and the `int` 16777217 cannot be stored exactly. `FLT_EPSILON` is the gap only near 1.0; the gap grows with the size of the number.',
              code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    float big = 16777216.0f;
    float next = big + 1.0f;
    int n = 16777217;
    float f = (float)n;

    printf("FLT_MANT_DIG = %d\\n", FLT_MANT_DIG);
    printf("big + 1 = %.1f\\n", next);
    printf("16777217 as float = %.1f\\n", f);
    printf("big + 1 == big ? %s\\n", next == big ? "yes" : "no");
    printf("gap near 1 = %g, gap near big = %g\\n",
           FLT_EPSILON, FLT_EPSILON * big);
    return 0;
}
`, tryThis: ['Change `float` to `double`: the gap at this size is tiny.', 'Add 2.0f instead of 1.0f.'] },
            { t: 'example', id: 'headers/float-h-10', edge: true, title: 'Starting a maximum search at DBL_MIN', explain: '`DBL_MIN` is the smallest **positive** normal double (about 2.2e-308), not the most negative one. Starting a "highest value" search there means all-negative data never wins, so the answer is 2.22507e-308 instead of -2. Start from `-DBL_MAX` (or the first element). Even smaller positives exist below `DBL_MIN`: they are called subnormals.',
              code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    double temps[] = {-5.0, -2.0, -9.0};
    double wrong = DBL_MIN, right = -DBL_MAX;

    for (int i = 0; i < 3; i++) {
        if (temps[i] > wrong) wrong = temps[i];
        if (temps[i] > right) right = temps[i];
    }
    printf("DBL_MIN = %g\\n", DBL_MIN);
    printf("start at DBL_MIN:  highest = %g\\n", wrong);
    printf("start at -DBL_MAX: highest = %g\\n", right);
    printf("DBL_MIN / 2 = %g\\n", DBL_MIN / 2);
    return 0;
}
`, tryThis: ['Print `DBL_TRUE_MIN`, the smallest subnormal.', 'Print `FLT_MIN` and compare.'] },
          ],
        },
        {
          slug: 'stddef-h',
          name: '<stddef.h>',
          summary: 'Small but basic definitions: `size_t`, `NULL`, `ptrdiff_t` and `offsetof`.',
          facts: [['Gives you', 'size_t, NULL, offsetof'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['size_t on x86-64', '8 bytes, unsigned']],
          body: [
            { t: 'p', text: '`<stddef.h>` holds a few definitions that the rest of the library is built on. The most common is `size_t`, the unsigned type used for sizes and counts: it is what `sizeof` and `strlen` give back.' },
            { t: 'p', text: 'Other headers like `<stdio.h>` and `<stdlib.h>` also define `size_t` and `NULL`, which is why you often use them without including `<stddef.h>` yourself. You need it directly for `offsetof` and `ptrdiff_t`. What `size_t` is and why it is unsigned: [[size-t]].' },
            { t: 'p', text: '**What it provides**: 4 types (`size_t`, `ptrdiff_t`, `wchar_t`, `max_align_t`) and 2 macros (`NULL`, `offsetof`). No functions. It is required even on *freestanding* systems without an operating system ([[standard-library]]).' },
            { t: 'sub', text: 'The compiler fills in the answers' },
            { t: 'p', text: 'Only the compiler knows how big a pointer is or where a struct member lands, so gcc ships this header itself and fills it with its own built-in names:' },
            { t: 'code', caption: 'From gcc 13\'s stddef.h (C part)', code: `typedef __SIZE_TYPE__ size_t;          /* unsigned long on x86-64 Linux */
typedef __PTRDIFF_TYPE__ ptrdiff_t;    /* long on x86-64 Linux */
#define NULL ((void *)0)
#define offsetof(TYPE, MEMBER) __builtin_offsetof (TYPE, MEMBER)` },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`size_t`', 'Unsigned type for sizes and indexes; print with `%zu`', '`size_t n = sizeof arr;`'],
              ['`NULL`', 'A pointer that points to nothing', '`int *p = NULL;`'],
              ['`ptrdiff_t`', 'Signed distance between two pointers; print with `%td`', '`ptrdiff_t d = end - start;`'],
              ['`offsetof`', 'Byte position of a member inside a struct', '`offsetof(struct pt, y)`'],
              ['`max_align_t`', 'Type with the strictest alignment', '`_Alignof(max_align_t)` is 16'],
              ['`wchar_t`', 'Wide character type', '`wchar_t w = L\'A\';`'],
            ] },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Memory allocators', text: 'Allocators like jemalloc take and return sizes as `size_t` and use `max_align_t` to align every block correctly.' },
              { icon: 'Boxes', title: 'Linux kernel lists', text: 'The Linux kernel `container_of` macro uses `offsetof` to get from a list node back to the struct that holds it.' },
              { icon: 'FileImage', title: 'Binary file formats', text: 'Code that reads file headers checks member positions with `offsetof` to be sure a struct matches the file layout.' },
            ] },
            { t: 'example', id: 'headers/stddef-h-8', title: 'Sizes, offsets and pointer distance', explain: 'The struct has a 1-byte `char`, then 3 bytes of padding so the `int` starts at offset 4, then a `double` at offset 8, giving 16 bytes total. Subtracting two pointers into the array gives a `ptrdiff_t` of 3 elements.',
              code: `#include <stdio.h>
#include <stddef.h>

struct record {
    char   tag;
    int    count;
    double price;
};

int main(void)
{
    printf("sizeof(struct record) = %zu\\n", sizeof(struct record));
    printf("tag   at offset %zu\\n", offsetof(struct record, tag));
    printf("count at offset %zu\\n", offsetof(struct record, count));
    printf("price at offset %zu\\n", offsetof(struct record, price));

    int nums[] = {10, 20, 30, 40, 50};
    size_t n = sizeof nums / sizeof nums[0];
    int *first = &nums[0];
    int *fourth = &nums[3];
    ptrdiff_t gap = fourth - first;
    printf("%zu elements, gap = %td\\n", n, gap);

    int *nothing = NULL;
    if (nothing == NULL)
        printf("pointer is NULL\\n");
    return 0;
}
`, tryThis: ['Move `char tag` to the end of the struct and compare the size.', 'Compute `first - fourth` and see a negative `ptrdiff_t`.'] },
            { t: 'note', tone: 'warn', title: 'size_t never goes below zero', text: '`size_t` is unsigned. A loop like `for (size_t i = n - 1; i >= 0; i--)` never ends, because `i >= 0` is always true; when `i` is 0, `i--` wraps to a huge number. Print `size_t` with `%zu`, not `%d`.' },
            { t: 'example', id: 'headers/stddef-h-10', edge: true, title: 'Is cat longer than giraffe?', explain: '`strlen` returns `size_t`, which is unsigned, so 3 - 7 cannot be -4: it wraps to 18446744073709551612. That huge number is greater than 0, so the "longer" test passes. Compare the lengths directly (`a > b`) or convert to the signed `ptrdiff_t` before subtracting.',
              code: `#include <stdio.h>
#include <stddef.h>
#include <string.h>

int main(void)
{
    const char *cat = "cat";
    const char *giraffe = "giraffe";

    size_t diff = strlen(cat) - strlen(giraffe);
    printf("3 - 7 as size_t = %zu\\n", diff);

    if (strlen(cat) - strlen(giraffe) > 0)
        printf("cat looks longer than giraffe!\\n");

    ptrdiff_t real = (ptrdiff_t)strlen(cat) - (ptrdiff_t)strlen(giraffe);
    printf("as ptrdiff_t = %td\\n", real);
    return 0;
}
`, tryThis: ['Change the test to `strlen(cat) > strlen(giraffe)`.', 'Print `diff + 5`.'] },
            { t: 'example', id: 'headers/stddef-h-11', edge: true, title: 'Distance in what units?', explain: 'Subtracting two pointers gives a `ptrdiff_t` counted in **elements**, not bytes: `&prices[4] - &prices[0]` is 4. Cast both to `char *` and the same distance is 32 bytes, because each `double` is 8 bytes. Likewise `first + 1` moves forward 8 bytes, one whole element.',
              code: `#include <stdio.h>
#include <stddef.h>

int main(void)
{
    double prices[5] = {0};
    double *first = &prices[0];
    double *last = &prices[4];

    ptrdiff_t elems = last - first;
    ptrdiff_t bytes = (char *)last - (char *)first;

    printf("last - first          = %td\\n", elems);
    printf("as char pointers      = %td\\n", bytes);
    printf("first + 1 moves bytes = %td\\n",
           (char *)(first + 1) - (char *)first);
    return 0;
}
`, tryThis: ['Change `double` to `short`.', 'Print `sizeof prices / sizeof prices[0]`.'] },
          ],
        },
      ],
    },

    // ───── PROGRAM SUPPORT ─────
    {
      title: 'Program support',
      blurb: 'Memory, conversions, sorting, time, error codes and self-checks.',
      items: [
        {
          slug: 'stdlib-h',
          name: '<stdlib.h>',
          summary: 'General tools: memory allocation, string-to-number conversion, sorting, random numbers and exiting.',
          facts: [['Gives you', 'malloc, free, strtol, qsort'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Also', 'EXIT_SUCCESS, rand, abs']],
          body: [
            { t: 'p', text: '`<stdlib.h>` is the "standard library" toolbox. It lets you ask for memory while the program runs (`malloc`, `free`), turn text into numbers (`strtol`, `atof`), sort arrays (`qsort`), make random numbers (`rand`) and stop the program (`exit`).' },
            { t: 'p', text: '**What it provides** (C17): about 50 functions; the macros `EXIT_SUCCESS` (0), `EXIT_FAILURE` (1 on Linux), `RAND_MAX` (2147483647 on glibc), `MB_CUR_MAX` and `NULL`; and the types `div_t`, `ldiv_t`, `lldiv_t`, `size_t` and `wchar_t`. Unlike `<math.h>`, all of it lives in libc, so no extra linker option is needed.' },
            { t: 'p', text: 'The functions have little in common, so each group\'s inside story is on its own page: memory from the heap on [[fn:malloc-free]], text to numbers on [[fn:strtol-strtod]] and [[fn:atoi-atof]], sorting on [[fn:qsort]], ending the program and what `exit` cleans up on [[fn:exit-atexit]]. One thing worth knowing here: `rand` is not random at all. It computes the next number from the previous one with a fixed formula, starting from a **seed**; the same seed (`srand(1)` is the default) always gives the same sequence.' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['[[fn:malloc-free]]', 'Gets memory from the heap / gives it back', '`int *a = malloc(10 * sizeof *a);`'],
              ['`calloc`', 'Gets memory already filled with zeros', '`calloc(10, sizeof(int))`'],
              ['`realloc`', 'Grows or shrinks a block of memory', '`a = realloc(a, 20 * sizeof *a);`'],
              ['[[fn:strtol-strtod]]', 'Text to `long` / `double`, with error checking', '`strtol("42", NULL, 10)`'],
              ['[[fn:atoi-atof]]', 'Quick text to `int` / `double` (no error check)', '`atoi("17")` is 17'],
              ['[[fn:qsort]]', 'Sorts any array with your compare function', '`qsort(a, n, sizeof *a, cmp);`'],
              ['`rand` / `srand`', 'Pseudo-random numbers / set the seed', '`rand() % 6 + 1`'],
              ['[[fn:abs-llabs]]', 'Absolute value of an `int` / `long long`', '`abs(-7)` is 7'],
              ['[[fn:exit-atexit]]', 'Ends the program with a status / registers clean-up', '`exit(EXIT_FAILURE);`'],
            ] },
            { t: 'uses', items: [
              { icon: 'Database', title: 'Databases and caches', text: 'Redis and SQLite allocate memory for every stored item at run time with `malloc`-family functions.' },
              { icon: 'ListOrdered', title: 'Sorting results', text: 'Tools such as `ls` and `sort` order file names and lines with `qsort`-style sorting.' },
              { icon: 'Terminal', title: 'Reading arguments', text: 'Command-line programs turn arguments like `-n 20` into numbers with `strtol` and signal failure with `exit(EXIT_FAILURE)`.' },
            ] },
            { t: 'example', id: 'headers/stdlib-h-5', title: 'Turn arguments into numbers and sort them', explain: 'The numbers come in as text in `argv`. `strtol` turns each one into a number, `malloc` makes an array just the right size, `qsort` sorts it, and `free` gives the memory back. The output is the sorted list: -3 4 8 15 42.',
              code: `#include <stdio.h>
#include <stdlib.h>

int compare_ints(const void *a, const void *b)
{
    int x = *(const int *)a;
    int y = *(const int *)b;
    return (x > y) - (x < y);          /* -1, 0 or 1 */
}

int main(int argc, char *argv[])
{
    int n = argc - 1;
    if (n == 0) {
        printf("Give me some numbers\\n");
        return EXIT_FAILURE;
    }

    int *nums = malloc((size_t)n * sizeof *nums);
    if (nums == NULL)
        return EXIT_FAILURE;

    for (int i = 0; i < n; i++)
        nums[i] = (int)strtol(argv[i + 1], NULL, 10);

    qsort(nums, (size_t)n, sizeof *nums, compare_ints);

    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", nums[i]);
    printf("\\n");

    free(nums);
    return EXIT_SUCCESS;
}
`, args: '42 8 -3 15 4', tryThis: ['Swap `x` and `y` in `compare_ints` to sort largest first.', 'Add more numbers to the arguments.'] },
            { t: 'note', tone: 'warn', title: 'Every malloc needs a free', text: 'Memory from `malloc` stays taken until you call `free`; check that `malloc` did not return `NULL`. Leaks, double frees and use-after-free are explained on [[fn:malloc-free]].' },
            { t: 'example', id: 'headers/stdlib-h-7', edge: true, title: 'atoi("abc") and atoi("0")', explain: '`atoi` returns 0 both for the real number "0" and for text with no number at all, and it ignores junk after the digits. `strtol` with an end pointer tells the cases apart: if `end` did not move there was no number, and if `*end` is not `\\0` there was extra text. Leading spaces are skipped by both.',
              code: `#include <stdio.h>
#include <stdlib.h>

static void show(const char *text)
{
    char *end;
    long v = strtol(text, &end, 10);
    const char *status = end == text   ? "no number"
                       : *end != '\\0' ? "extra text"
                                       : "ok";
    printf("\\"%s\\": atoi=%d strtol=%ld (%s)\\n",
           text, atoi(text), v, status);
}

int main(void)
{
    show("42");
    show("0");
    show("abc");
    show("12abc");
    show("  7");
    return 0;
}
`, tryThis: ['Add `show("0x1A")` and then change the base to 16.', 'Add `show("")`.'] },
            { t: 'example', id: 'headers/stdlib-h-8', edge: true, title: 'The number abs cannot make positive', explain: 'The positive version of `INT_MIN` (-2147483648) would be 2147483648, one more than `INT_MAX`, so it does not fit in an `int`: `abs(INT_MIN)` is undefined behaviour, and on gcc x86-64 it usually just returns -2147483648, still negative. Check for `INT_MIN` first, or widen to `long long` and use `llabs`.',
              code: `#include <stdio.h>
#include <stdlib.h>
#include <limits.h>

int main(void)
{
    int values[] = {-7, INT_MAX, INT_MIN};

    for (int i = 0; i < 3; i++) {
        int x = values[i];
        if (x == INT_MIN)
            printf("abs(%d) does not fit; as long long: %lld\\n",
                   x, llabs((long long)x));
        else
            printf("abs(%d) = %d\\n", x, abs(x));
    }
    return 0;
}
`, tryThis: ['Add `INT_MIN + 1` to the array.', 'Print `LLONG_MIN`: `llabs` has the same problem there.'] },
          ],
        },
        {
          slug: 'time-h',
          name: '<time.h>',
          summary: 'Read the clock, measure how long code takes, and convert and format dates.',
          facts: [['Gives you', 'time, clock, strftime, mktime'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Key types', '`time_t`, `struct tm`']],
          body: [
            { t: 'p', text: '`<time.h>` deals with dates and time. `time` gives the current calendar time as a `time_t` (on Linux, seconds since 1 January 1970). `struct tm` breaks a time into year, month, day, hour and so on, and `strftime` turns it into text like `2025-03-01`.' },
            { t: 'p', text: '`clock` measures processor time used by your program, which is handy for timing a piece of code.' },
            { t: 'p', text: '**What it provides** (C17): about 10 functions, the types `time_t`, `clock_t`, `struct tm` and `struct timespec` (C11), and the macros `CLOCKS_PER_SEC` (1000000 on Linux) and `TIME_UTC`. How each function works: [[fn:time-functions]].' },
            { t: 'sub', text: 'time_t: one number of seconds since 1970' },
            { t: 'p', text: 'The C standard only says `time_t` is "a real type able to hold times". Linux and every POSIX system make it concrete: a signed count of **seconds since 1 January 1970, 00:00:00 UTC**, a moment called the **Unix epoch**, ignoring leap seconds. On 64-bit Linux `time_t` is a `long`, 8 bytes. So 0 is the epoch itself, 86400 (24 × 60 × 60) is 2 January 1970, and 1700000000 is 14 November 2023, 22:13:20 UTC.' },
            { t: 'list', items: [
              '`time()` reads the kernel\'s clock. glibc answers it without a full system call, through a small piece of kernel code mapped into every process (the vDSO), so it is very cheap.',
              '`gmtime` turns the count into calendar fields in UTC with pure arithmetic (days, then years with leap-year rules, then months). `localtime` does the same but first applies the time zone, read from the `TZ` variable or `/etc/localtime`.',
              '`mktime` does the reverse, from fields to seconds, which is why it can repair out-of-range dates (edge case below).',
              '`clock()` is different: processor time used by *this* program, in units of `CLOCKS_PER_SEC`, not the time on the wall.',
            ] },
            { t: 'example', id: 'headers/time-h-6', title: 'Seconds since 1970', stdin: '1700000000\n', explain: 'Type any number of seconds. `gmtime` converts it to a UTC date with no time zone involved, so the output is the same on every machine: 1700000000 is Tuesday 14 November 2023, 22:13:20. Dividing by 86400 gives whole days since the epoch.',
              code: `#include <stdio.h>
#include <time.h>

int main(void)
{
    long long n;
    if (scanf("%lld", &n) != 1)
        return 1;

    time_t t = (time_t)n;
    char text[64];
    strftime(text, sizeof text, "%A %d %B %Y, %H:%M:%S", gmtime(&t));

    printf("sizeof(time_t) = %zu bytes\\n", sizeof(time_t));
    printf("%lld seconds after 1970-01-01 UTC is\\n%s UTC\\n", n, text);
    printf("that is %lld whole days\\n", n / 86400);
    return 0;
}
`, tryThis: ['Try 0, 86400 and -86400.', 'Try 2147483647, the last second a 32-bit `time_t` can hold.', 'Try 4102444800 (the start of 2100).'] },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`time` ([[fn:time-functions]])', 'Current calendar time', '`time_t now = time(NULL);`'],
              ['`struct tm`', 'A date split into fields (`tm_year` counts from 1900, `tm_mon` from 0)', '`t.tm_year = 2025 - 1900;`'],
              ['`localtime` / `gmtime`', '`time_t` to `struct tm` (local / UTC)', '`struct tm *t = localtime(&now);`'],
              ['`mktime`', '`struct tm` to `time_t`, fixing out-of-range fields', '`mktime(&t);`'],
              ['`strftime`', 'Formats a date as text', '`strftime(buf, 64, "%Y-%m-%d", &t);`'],
              ['`difftime`', 'Seconds between two `time_t` values', '`difftime(end, start)`'],
              ['`clock` / `CLOCKS_PER_SEC`', 'Processor time used, and its units per second', '`(double)clock() / CLOCKS_PER_SEC`'],
            ] },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Log timestamps', text: 'Servers like Apache stamp every log line with `strftime`-formatted dates and times.' },
              { icon: 'CalendarX', title: 'Expiry dates', text: 'Licence checks, TLS certificate tools and backups compute "30 days from now" by adjusting a `struct tm` and calling `mktime`.' },
              { icon: 'Clock', title: 'Benchmarks', text: 'Developers time how long a function takes with `clock()` before and after it runs.' },
            ] },
            { t: 'example', id: 'headers/time-h-9', title: 'The date 100 days later', explain: 'The date is fixed at 1 March 2025 so the output is always the same. Adding 100 to `tm_mday` gives a day number that is too big; `mktime` normalizes it into a real date, 9 June 2025, and fills in the weekday. `strftime` then formats both dates.',
              code: `#include <stdio.h>
#include <time.h>

int main(void)
{
    struct tm date = {0};
    date.tm_year = 2025 - 1900;   /* years since 1900 */
    date.tm_mon  = 3 - 1;         /* months count from 0 */
    date.tm_mday = 1;
    date.tm_hour = 12;            /* midday avoids DST edges */
    date.tm_isdst = -1;           /* let mktime decide */

    char text[64];
    mktime(&date);                /* fills in the weekday */
    strftime(text, sizeof text, "%A %d %B %Y", &date);
    printf("Start: %s\\n", text);

    date.tm_mday += 100;          /* day 101 of March?   */
    mktime(&date);                /* fixed to a real date */
    strftime(text, sizeof text, "%A %d %B %Y", &date);
    printf("+100 days: %s\\n", text);

    strftime(text, sizeof text, "%Y-%m-%d (day %j of the year)", &date);
    printf("ISO: %s\\n", text);
    return 0;
}
`, tryThis: ['Change 100 to 365.', 'Use the format `"%d/%m/%y"`.'] },
            { t: 'note', tone: 'warn', title: 'Year and month offsets', text: '`tm_year` counts from **1900** and `tm_mon` from **0** (January is 0). Forgetting this gives dates like the year 3925 or the wrong month. `tm_mday` is the exception: it starts at 1.' },
            { t: 'example', id: 'headers/time-h-11', edge: true, title: '30 February, day 0 and month 13', explain: '`mktime` never rejects a date: it **normalizes** out-of-range fields. 30 February 2025 rolls over to 2 March (2024 is a leap year, so there it is 1 March). Day 0 means "the day before the 1st", so 0 March 2024 is 29 February, and month 13 of 2025 is January 2026. To validate user input, compare the fields after `mktime` with what was typed.',
              code: `#include <stdio.h>
#include <time.h>

static void show(int year, int month, int day)
{
    struct tm t = {0};
    t.tm_year = year - 1900;
    t.tm_mon = month - 1;
    t.tm_mday = day;
    t.tm_hour = 12;
    t.tm_isdst = -1;
    mktime(&t);

    char text[32];
    strftime(text, sizeof text, "%Y-%m-%d", &t);
    printf("%d-%02d-%02d becomes %s\\n", year, month, day, text);
}

int main(void)
{
    show(2025, 2, 30);
    show(2024, 2, 30);
    show(2024, 3, 0);
    show(2025, 13, 1);
    return 0;
}
`, tryThis: ['Try `show(2025, 1, -1)`.', 'Try `show(2100, 2, 29)`: 2100 is not a leap year.'] },
            { t: 'example', id: 'headers/time-h-12', edge: true, title: 'The last second of 32-bit time', explain: 'A 32-bit signed seconds counter tops out at `INT32_MAX`, which is 19 January 2038 03:14:07 UTC. One second later it would wrap to `INT32_MIN`, which is back in December 1901. On 64-bit Linux `time_t` is 8 bytes, so `last + 1` simply moves on to 03:14:08; old 32-bit systems and file formats still face the "Year 2038 problem".',
              code: `#include <stdio.h>
#include <stdint.h>
#include <time.h>

static void show(const char *label, time_t t)
{
    char text[32];
    strftime(text, sizeof text, "%Y-%m-%d %H:%M:%S", gmtime(&t));
    printf("%-14s %s UTC\\n", label, text);
}

int main(void)
{
    time_t last = INT32_MAX;

    printf("sizeof(time_t) = %zu bytes\\n", sizeof(time_t));
    show("INT32_MAX:", last);
    show("32-bit wrap:", (time_t)INT32_MIN);
    show("64-bit +1:", last + 1);
    return 0;
}
`, tryThis: ['Show `(time_t)0` to see the start of Unix time.', 'Show `(time_t)UINT32_MAX` for an unsigned 32-bit counter.'] },
          ],
        },
        {
          slug: 'errno-h',
          name: '<errno.h>',
          summary: 'The `errno` variable that library functions set to say *why* something failed.',
          facts: [['Gives you', 'errno, ERANGE, EDOM, EINVAL'], ['Since', 'C89'], ['Link with', 'nothing extra'], ['Message with', '`strerror` or `perror`']],
          body: [
            { t: 'p', text: 'When a library function fails it usually returns a special value like `-1` or `NULL`. To tell you **why**, many functions also store an error code in `errno`, such as `ERANGE` ("result out of range") or `ENOENT` ("no such file").' },
            { t: 'p', text: 'Turn the code into a readable message with `strerror(errno)` from `<string.h>`, or print it straight to `stderr` with `perror("label")` from `<stdio.h>`.' },
            { t: 'p', text: '**What it provides**: the macro `errno` and error-code macros. C17 itself names only three codes, `EDOM`, `ERANGE` and `EILSEQ`; POSIX adds the rest, about 130 on Linux (`ENOENT`, `EINVAL`, `EAGAIN`, …). Each code is a small positive `int` (`EDOM` is 33, `ERANGE` 34 on Linux).' },
            { t: 'sub', text: 'What errno really is' },
            { t: 'p', text: '`errno` looks like a global variable but it is a macro. Each **thread** (an independent line of execution inside one program) gets its own copy, so two threads that fail at the same moment cannot overwrite each other\'s code. The macro calls a function that returns the address of the current thread\'s copy:' },
            { t: 'code', caption: 'From /usr/include/errno.h (glibc 2.39)', code: `extern int *__errno_location (void);
# define errno (*__errno_location ())` },
            { t: 'list', items: [
              '**Set only on failure.** A library function writes a code into `errno` when it fails. No library function ever sets it back to 0.',
              '**May change on success too.** A function that succeeds is allowed to change `errno` (it may have called something that failed internally), unless its description says otherwise.',
              '**So read it only right after a call that reported failure**, or set `errno = 0` yourself just before a call like `strtol` that has no other way to signal failure (edge cases below).',
            ] },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`errno`', 'Holds the last error code (0 means none)', '`errno = 0;`'],
              ['`ERANGE`', 'Result too big or too small', 'set by `strtol`, `pow`'],
              ['`EDOM`', 'Input outside the allowed domain', 'set by `sqrt(-1.0)`'],
              ['`EILSEQ`', 'Invalid multibyte character', 'set by `mbrtowc`'],
              ['`ENOENT`', 'No such file or directory (POSIX)', 'set by `fopen`'],
              ['`EINVAL`', 'Invalid argument (POSIX)', 'set by many system calls'],
              ['`strerror`', 'Error code to message (`<string.h>`)', '`strerror(ERANGE)`'],
              ['`perror`', 'Prints a label and the message (`<stdio.h>`)', '`perror("fopen");`'],
            ] },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Clear error messages', text: 'Tools like `cp` and `ls` print messages such as "No such file or directory" by passing `errno` to `strerror`.' },
              { icon: 'Server', title: 'Servers that retry', text: 'Network servers check `errno` for codes like `EAGAIN` or `EINTR` to decide whether to retry an operation or give up.' },
            ] },
            { t: 'example', id: 'headers/errno-h-9', title: 'Catch a number that is too big', explain: '`strtol` can only return values that fit in a `long`. For `"123"` it succeeds and `errno` stays 0. For the 30-digit number it returns `LONG_MAX` and sets `errno` to `ERANGE`, which `strerror` turns into "Numerical result out of range".',
              code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

void parse(const char *text)
{
    errno = 0;                         /* clear old errors first */
    long value = strtol(text, NULL, 10);

    if (errno == ERANGE)
        printf("%s -> error: %s\\n", text, strerror(errno));
    else
        printf("%s -> %ld\\n", text, value);
}

int main(void)
{
    parse("123");
    parse("-42");
    parse("999999999999999999999999999999");
    return 0;
}
`, tryThis: ['Try a big negative number.', 'Print `strerror(EDOM)` to see another message.'] },
            { t: 'note', tone: 'warn', title: 'Set errno to 0 first', text: 'Successful calls do not reset `errno`, so an old error can still be sitting there. Set `errno = 0` just before the call, and only look at `errno` when the function signals failure (or when, like `strtol`, it cannot signal it any other way).' },
            { t: 'example', id: 'headers/errno-h-11', edge: true, title: 'Does a successful call clear errno?', explain: 'No. The first `strtol` overflows and sets `errno` to `ERANGE`. The second call succeeds with 5, but `errno` still says "out of range", because successful calls never reset it. That is why you set `errno = 0` before each call. The values are copied straight away because even `printf` is allowed to change `errno`.',
              code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    errno = 0;
    long big = strtol("99999999999999999999", NULL, 10);
    int after_big = errno;

    long small = strtol("5", NULL, 10);
    int after_small = errno;

    printf("big   = %ld, errno: %s\\n", big, strerror(after_big));
    printf("small = %ld, errno: %s\\n", small, strerror(after_small));
    return 0;
}
`, tryThis: ['Add `errno = 0;` before the second `strtol`.', 'Print `strerror(0)`.'] },
            { t: 'example', id: 'headers/errno-h-12', edge: true, title: 'Maths errors with no error return', explain: '`sqrt(-1)` and `log(0)` cannot return -1 or NULL to signal failure, so they return special values (`-nan` and `-inf` on glibc) and set `errno`: `EDOM` (33) for an input outside the allowed domain, `ERANGE` (34) when the result is too big to represent. `volatile` stops the compiler from working the answers out at compile time, which would skip setting `errno`.',
              code: `#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <math.h>

int main(void)
{
    volatile double neg = -1.0, zero = 0.0;

    errno = 0;
    double r = sqrt(neg);
    int e1 = errno;

    errno = 0;
    double l = log(zero);
    int e2 = errno;

    printf("sqrt(-1) = %f, errno %d: %s\\n", r, e1, strerror(e1));
    printf("log(0)   = %f, errno %d: %s\\n", l, e2, strerror(e2));
    return 0;
}
`, tryThis: ['Try `exp(1000.0)` (too big).', 'Try `acos(2.0)`.'] },
          ],
        },
        {
          slug: 'assert-h',
          name: '<assert.h>',
          summary: 'The `assert` macro: stop the program with a clear message if something you believe is true turns out false.',
          facts: [['Gives you', 'assert, static_assert'], ['Since', 'C89 (static_assert C11)'], ['Link with', 'nothing extra'], ['Turn off with', '`-DNDEBUG`']],
          body: [
            { t: 'p', text: '`assert(condition)` is a self-check. If the condition is true, nothing happens. If it is false, the program prints the file, line and failed condition to `stderr`, then stops with `abort()`. It is for catching **bugs** during development, not for checking user input.' },
            { t: 'p', text: '`static_assert` (C11) checks a condition while **compiling**, so a wrong assumption stops the build instead of the running program. It is a macro for the keyword [[kw:static-assert]].' },
            { t: 'p', text: '**What it provides**: two macros, `assert` and `static_assert`, and one rule: the header looks at whether `NDEBUG` is defined **each time** it is included. The function behind a failure, `__assert_fail`, is glibc-internal. How `assert` is used, step by step: [[fn:assert]].' },
            { t: 'sub', text: 'assert is a macro that can disappear' },
            { t: 'p', text: 'Because `assert` is a macro, the preprocessor pastes its body in place of every use. That is how it knows the text, file and line of the failed check: `#expr` turns the condition into a string, and `__FILE__` / `__LINE__` are filled in where it is used. And when `NDEBUG` is defined, the body is empty, so the condition is **never evaluated**: no code is generated for it at all.' },
            { t: 'code', caption: 'From /usr/include/assert.h (glibc 2.39), simplified', code: `#ifdef NDEBUG
# define assert(expr)  ((void) 0)            /* nothing left */
#else
# define assert(expr)                                          \\
    ((expr) ? (void) 0                                         \\
            : __assert_fail (#expr, __FILE__, __LINE__, __func__))
#endif` },
            { t: 'p', text: '`__assert_fail` prints the message to `stderr` and calls `abort()`, which kills the program with the signal `SIGABRT` (the shell shows exit status 134). Output still in the `stdout` buffer is lost ([[streams-buffers]]).' },
            { t: 'table', head: ['Name', 'What it does', 'Example'], rows: [
              ['`assert`', 'Stops the program if the condition is false', '`assert(count >= 0);`'],
              ['`NDEBUG`', 'If defined before the include, `assert` does nothing', '`gcc -DNDEBUG main.c`'],
              ['`static_assert`', 'Compile-time check with a message (C11)', '`static_assert(sizeof(int) == 4, "need 32-bit int");`'],
              ['failure message', 'What a failed assert prints on gcc/glibc', '`main.c:9: main: Assertion ... failed.`'],
              ['exit status', 'A failed assert calls `abort()`', 'shell shows `Aborted`'],
            ] },
            { t: 'uses', items: [
              { icon: 'ShieldCheck', title: 'SQLite', text: 'SQLite contains thousands of `assert` checks that run in its test builds to prove internal rules always hold.' },
              { icon: 'GraduationCap', title: 'Quick tests', text: 'Small test programs check each function with lines like `assert(add(2, 2) == 4);` before any test framework is needed.' },
            ] },
            { t: 'example', id: 'headers/assert-h-9', title: 'Check your own assumptions', explain: '`static_assert` is checked by the compiler, so it costs nothing at run time. Each `assert` inside `average` and `main` is true, so the program runs normally and prints 4.0. Follow the first *Try this* to see a failing assert stop the program.',
              code: `#include <stdio.h>
#include <assert.h>

static_assert(sizeof(int) == 4, "this code expects a 32-bit int");

double average(const int *nums, int count)
{
    assert(nums != NULL);              /* caller must pass an array */
    assert(count > 0);                 /* avoid dividing by zero    */
    int total = 0;
    for (int i = 0; i < count; i++)
        total += nums[i];
    return (double)total / count;
}

int main(void)
{
    int marks[] = {3, 5, 4};
    double avg = average(marks, 3);
    assert(avg >= 0.0 && avg <= 5.0);  /* sanity check */
    printf("Average: %.1f\\n", avg);
    return 0;
}
`, tryThis: ['Call `average(marks, 0)` and run again: the assert stops the program.', 'Change the `static_assert` to `sizeof(int) == 8` and see the compile error.'] },
            { t: 'note', tone: 'warn', title: 'No real work inside assert', text: 'With `-DNDEBUG` the whole `assert(...)` line disappears, including anything inside it. Never write `assert(fgets(buf, 80, stdin) != NULL);`: in a release build the input would never be read. Do the work first, then assert on the result.' },
            { t: 'example', id: 'headers/assert-h-11', edge: true, title: 'NDEBUG defined too late', explain: '`NDEBUG` is checked **each time** `<assert.h>` is included, not when `assert` runs. Defined after the first include it has no effect, so `first()` still runs the check and its `++checks`. `<assert.h>` is the one header designed to be included again; after the second include, `assert` vanishes and `second()` never increments.',
              code: `#include <stdio.h>
#include <assert.h>
#define NDEBUG

static int first(void)
{
    int checks = 0;
    assert(++checks == 1);
    return checks;
}

#include <assert.h>

static int second(void)
{
    int checks = 0;
    assert(++checks == 1);
    return checks;
}

int main(void)
{
    printf("first()  = %d\\n", first());
    printf("second() = %d\\n", second());
    return 0;
}
`, tryThis: ['Move `#define NDEBUG` above the first include.', 'Add `#undef NDEBUG` before the second include.'] },
            { t: 'example', id: 'headers/assert-h-12', edge: true, title: 'An assert that explains itself', explain: 'This program **will crash** on purpose. A string literal is a non-NULL pointer, so `&& "message"` is always true and does not change the test, but the whole expression is printed in the failure message on `stderr`: `Assertion \'index < count && "index past the end"\' failed.` Then `abort()` stops the program with **SIGABRT**, after `pick 2: 30` was printed and flushed.',
              code: `#include <stdio.h>
#include <assert.h>

static int pick(const int *items, int count, int index)
{
    assert(index < count && "index past the end");
    return items[index];
}

int main(void)
{
    int items[] = {10, 20, 30};

    printf("pick 2: %d\\n", pick(items, 3, 2));
    fflush(stdout);
    printf("pick 3: %d\\n", pick(items, 3, 3));
    return 0;
}
`, tryThis: ['Change the second index to 1.', 'Remove the `fflush` line: the first line may be lost in the crash.'] },
          ],
        },
        ...PROGRAM_SUPPORT_HEADER_ITEMS,
      ],
    },
    // ───── OPTIONAL AND ADVANCED ─────
    {
      title: 'Optional and advanced headers',
      blurb: 'Specialised headers most programs never need: alignment, operator spellings, type-generic maths, non-local jumps, signals, locales, wide and Unicode characters, the floating-point environment, atomics and threads. Some are optional features an implementation may leave out.',
      items: ADVANCED_HEADER_ITEMS,
    },
  ],
};
