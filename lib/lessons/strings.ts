import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'strings',
  group: 'Arrays and strings',
  title: 'Strings',
  icon: 'TextCursorInput',
  color: '#a61e4d',
  tagline: 'Text in C: char arrays ending in \\0, string literals, the <string.h> functions, and how to avoid buffer overflows.',
  minutes: 85,
  keyPoints: [
    'A C string is a sequence of `char` ending with the null character `\'\\0\'` (value 0). The array must have room for it: `"hello"` needs 6 bytes.',
    '`strlen(s)` counts the characters before the `\'\\0\'`; `sizeof` gives the size of the array. They are different numbers.',
    'A string literal such as `"hi"` is stored in read-only memory; modifying it is undefined. `char s[] = "hi";` makes a modifiable copy.',
    'Strings cannot be assigned with `=` or compared with `==`: use `strcpy`/`snprintf` and `strcmp`.',
    'Every function that writes a string must know the size of the destination. Prefer `snprintf(dst, sizeof dst, …)` and `fgets` over `strcpy`, `strcat`, `gets` and `%s` without a width.',
    'Many string functions are short loops over the characters until `\'\\0\'`; writing them yourself is the best way to understand them.',
  ],
  blocks: [
    { t: 'p', text: 'C has no string type. Text is stored as an **array of `char`** holding the character codes ([[ascii]], [[char-is-a-number]]), and the end of the text is marked by a byte with value 0, the **null character** `\'\\0\'`. Everything about strings in C follows from this convention: how long a string is, how it is copied, and why string bugs are so common.' },
    { t: 'p', text: 'The standard library\'s `<string.h>` provides the basic operations ([[fn:strlen]], [[fn:strcpy-strncpy]], [[fn:strcmp]], [[fn:strchr]], [[fn:strcspn]], [[fn:memcpy-memmove]]); `<ctype.h>` classifies single characters ([[fn:ctype-tests]]); and `<stdlib.h>` converts text to numbers ([[fn:strtol-strtod]]). This lesson shows how they work and how to use them safely.' },
    { t: 'note', tone: 'info', title: 'Seeing every byte', text: 'In the traces, each `char` array is drawn byte by byte: index, character and code. Grey cells are `\'\\0\'`. You can see the terminator, and the leftover bytes after it that a string function never looks at.' },

    /* ───────────────────────── what ───────────────────────── */
    { t: 'h', slug: 'what-a-string-is', text: 'What a string is: characters and a terminator', id: 'c-string' },
    { t: 'table', head: ['Declaration', 'Bytes', 'Size'], rows: [
      ['`char s[] = "cat";`', '`c` `a` `t` `\\0`', '4: the compiler adds the terminator'],
      ['`char s[8] = "cat";`', '`c` `a` `t` `\\0` `\\0` `\\0` `\\0` `\\0`', '8: the rest is zero-filled'],
      ['`char s[3] = "cat";`', '`c` `a` `t`', '3: legal in C, but **not a string** (no terminator)'],
      ['`char s[] = {\'c\', \'a\', \'t\'};`', '`c` `a` `t`', '3: also not a string'],
      ['`char s[] = "";`', '`\\0`', '1: the empty string'],
    ] },
    { t: 'trace', id: 'strings-trace-bytes', title: 'A string, byte by byte', addrs: true,
      explain: 'Changing `word[1]` changes one byte. Writing `\'\\0\'` into `word[3]` ends the string there: `printf` stops at the first zero, although "ing" is still in memory after it.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[8] = "sing";
    printf("%s, length %zu\\n", word, strlen(word));
    word[1] = 'o';
    printf("%s\\n", word);
    strcpy(word, "singing");
    word[3] = '\\0';
    printf("%s, length %zu, sizeof %zu\\n", word, strlen(word), sizeof word);
    return 0;
}` },
    { t: 'p', text: '`strlen` walks from the start until it finds `\'\\0\'` and returns the number of characters before it ([[fn:strlen]]). If the terminator is missing, it keeps reading past the end of the array: undefined behaviour, typically printing garbage or crashing. Every function that receives "a string" relies on the terminator being there.' },

    /* ───────────────────────── literals ───────────────────────── */
    { t: 'visual', name: 'stringLab', preset: 'literal' },
    { t: 'h', slug: 'string-literals-and-char-arrays', text: 'String literals and char arrays', id: 'string-literals' },
    { t: 'p', text: 'A string literal (`"hello"`, [[esc:string-literal]]) is an array of `char` that exists for the whole program, typically in a read-only section of the executable. How you use it decides what you get:' },
    { t: 'table', head: ['Code', 'What it creates', 'Can you change the characters?'], rows: [
      ['`char a[] = "hello";`', 'an array of 6 bytes, initialised with a copy of the literal', 'yes'],
      ['`const char *p = "hello";`', 'a pointer to the literal itself', 'no: the `const` makes the compiler enforce it'],
      ['`char *p = "hello";`', 'the same pointer, without `const`', '**no**: compiles, but writing is undefined (usually SIGSEGV)'],
    ] },
    { t: 'example', id: 'strings-literal-1', title: 'A copy versus the literal itself', explain: 'The array is a modifiable copy. The pointer refers to the literal: the commented-out line would compile and then crash on Linux with "Segmentation fault", because the literal is in read-only memory. Pointers themselves are covered in the Pointers lesson.',
      code: `#include <stdio.h>

int main(void)
{
    char copy[] = "hello";
    const char *lit = "hello";
    copy[0] = 'j';
    /* ((char *)lit)[0] = 'j';      undefined: crashes on Linux */
    printf("%s %s\\n", copy, lit);
    printf("sizeof copy = %zu (the array), sizeof lit = %zu (a pointer)\\n", sizeof copy, sizeof lit);
    printf("adjacent literals join: %s\\n", "con" "cat" "enated");
    return 0;
}` },

    /* ───────────────────────── io ───────────────────────── */
    { t: 'h', slug: 'reading-and-printing-strings', text: 'Reading and printing strings', id: 'string-io' },
    { t: 'p', text: '`printf("%s", s)` prints characters until `\'\\0\'` ([[fmt:s]]); `%.3s` prints at most 3; `puts(s)` adds a newline. For input, the rules from the input lesson apply ([[line-input]], [[input-buffer]]):' },
    { t: 'list', items: [
      '`fgets(buf, sizeof buf, stdin)` reads a whole line, spaces included, never overflows, and keeps the `\\n` (remove it with `buf[strcspn(buf, "\\n")] = \'\\0\'`).',
      '`scanf("%19s", buf)` reads one word (up to whitespace) into a 20-byte buffer. Without the width it can overflow.',
      '`gets` was removed from C in C11 because it cannot be used safely. Never use it.',
    ] },
    { t: 'example', id: 'strings-io-1', title: 'A line, a word, and a limited print', stdin: 'Ada Lovelace\nprogrammer extraordinaire\n',
      explain: 'fgets keeps the space in the name; `%19s` stops at the first space; `%.4s` prints only the first 4 characters.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[32], word[20];
    if (fgets(name, sizeof name, stdin) == NULL)
        return 1;
    name[strcspn(name, "\\n")] = '\\0';
    if (scanf("%19s", word) != 1)
        return 1;
    printf("name [%s], %zu characters\\n", name, strlen(name));
    printf("first word [%s], first 4 letters [%.4s]\\n", word, word);
    printf("right-aligned: [%15s]\\n", word);
    return 0;
}` },

    /* ───────────────────────── write your own ───────────────────────── */
    { t: 'visual', name: 'stringLab', preset: 'fgets' },
    { t: 'h', slug: 'string-functions-step-by-step', text: 'String functions, step by step', id: 'string-loops' },
    { t: 'p', text: 'Almost every string function is a loop that walks the characters until it reaches `\'\\0\'`. Writing a few yourself makes the library functions predictable:' },
    { t: 'trace', id: 'strings-trace-len', title: 'Writing strlen and strcpy',
      explain: '`my_len` counts until it reads a zero byte. `my_copy` copies each character **including** the terminator; that final `\'\\0\'` is what makes `dst` a string.',
      code: `#include <stdio.h>

int my_len(const char s[])
{
    int n = 0;
    while (s[n] != '\\0')
        n++;
    return n;
}

void my_copy(char dst[], const char src[])
{
    int i = 0;
    while ((dst[i] = src[i]) != '\\0')
        i++;
}

int main(void)
{
    char a[] = "dog";
    char b[6] = "xxxxx";
    printf("%d\\n", my_len(a));
    my_copy(b, a);
    printf("%s\\n", b);
    return 0;
}` },
    { t: 'exercise', id: 'strings-ex-upper', kind: 'complete', title: 'Uppercase in place',
      task: 'Complete `to_upper`, which changes every lowercase letter of the string to uppercase in place. `main` reads a line and prints the result. Use a loop until `\'\\0\'` and `toupper` from `<ctype.h>`.',
      starter: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

void to_upper(char s[])
{
    /* TODO */
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    to_upper(line);
    printf("%s\\n", line);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

void to_upper(char s[])
{
    for (int i = 0; s[i] != '\\0'; i++)
        s[i] = (char)toupper((unsigned char)s[i]);
}

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    to_upper(line);
    printf("%s\\n", line);
    return 0;
}`,
      tests: [{ stdin: 'hello, world\n' }, { stdin: 'MiXeD 123\n' }, { stdin: '\n' }, { stdin: 'tab\there  x', label: 'a tab, two spaces, no final newline' },
        { stdin: 'abcxyz\n@[`{ AZ az 09\n\n', fn: true, label: 'to_upper on the letters at both ends of the alphabet, neighbouring symbols, and an empty string' },
        { stdin: 'ALREADY UPPER!\nq\n', fn: true, label: 'to_upper on uppercase text and a one-letter string' }],
      harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[100], buf[110];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        size_t n = strlen(line);
        memcpy(buf, line, n + 1);
        buf[n + 1] = 'z';
        to_upper(buf);
        printf("to_upper(\\"%s\\") -> \\"%s\\", byte after the terminator: %c\\n", line, buf, buf[n + 1]);
    }
    return 0;
}
`,
      hints: ['`for (int i = 0; s[i] != \'\\0\'; i++)` visits every character.', 'Pass `(unsigned char)s[i]` to `toupper`: its argument must be EOF or an unsigned char value ([[fn:toupper-tolower]]).'] },

    /* ───────────────────────── copy / concat ───────────────────────── */
    { t: 'h', slug: 'copying-and-joining-strings', text: 'Copying and joining strings safely', id: 'string-copy' },
    { t: 'p', text: '`=` cannot copy a string: `dst = src;` does not compile for arrays, and for pointers it copies the address, not the characters. Copying and joining must be done character by character, and the destination must be large enough, **including the terminator**. That is the whole difficulty.' },
    { t: 'table', head: ['Function', 'Does', 'Danger'], rows: [
      ['`strcpy(dst, src)`', 'copies src including `\\0`', 'no size: overflows if dst is too small'],
      ['`strcat(dst, src)`', 'appends src at dst\'s `\\0`', 'no size: overflows'],
      ['`strncpy(dst, src, n)`', 'copies at most n bytes, pads with `\\0`', '**does not terminate** if src has n or more characters ([[fn:strcpy-strncpy]])'],
      ['`strncat(dst, src, n)`', 'appends at most n characters, then `\\0`', 'n is the space left, not the buffer size: easy to get wrong'],
      ['`snprintf(dst, size, "%s", src)`', 'formats at most size−1 characters, always terminates', 'safe; returns the length it **wanted**, so truncation can be detected ([[fn:snprintf]])'],
    ] },
    { t: 'example', id: 'strings-copy-1', title: 'Building a string safely with snprintf', explain: 'Each `snprintf` writes at most `sizeof buf - used` bytes after what is already there. When the result is cut short, the return value is larger than the space, which the program reports.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[24];
    const char *parts[] = { "alpha", "beta", "gamma", "delta", "epsilon" };
    size_t used = 0;
    for (int i = 0; i < 5; i++) {
        int n = snprintf(buf + used, sizeof buf - used, "%s%s", i ? "," : "", parts[i]);
        if (n < 0 || (size_t)n >= sizeof buf - used) {
            printf("stopped: \\"%s\\" did not fit\\n", parts[i]);
            buf[used] = '\\0';          /* keep only the parts that fitted whole */
            break;
        }
        used += (size_t)n;
    }
    printf("[%s] %zu of %zu bytes used\\n", buf, strlen(buf) + 1, sizeof buf);
    return 0;
}` },
    { t: 'exercise', id: 'strings-ex-overflow', kind: 'modify', title: 'A greeting that cannot overflow',
      task: 'The program builds `Hello, NAME!` with `strcpy` and `strcat` in a 16-byte buffer, so a long name writes past the end of `msg` (undefined behaviour, even when the output looks right). Replace the three copy lines with one `snprintf` call, print the message, and if it was cut short also print `(shortened from N characters)`, where N is the length `snprintf` wanted to write. For `Ada` print `Hello, Ada!`; for `Bartholomew` print `Hello, Bartholo` and `(shortened from 19 characters)`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[64], msg[16];
    if (scanf("%63s", name) != 1)
        return 1;
    strcpy(msg, "Hello, ");
    strcat(msg, name);
    strcat(msg, "!");
    printf("%.15s\\n", msg);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[64], msg[16];
    if (scanf("%63s", name) != 1)
        return 1;
    int n = snprintf(msg, sizeof msg, "Hello, %s!", name);
    printf("%s\\n", msg);
    if (n >= (int)sizeof msg)
        printf("(shortened from %d characters)\\n", n);
    return 0;
}`,
      tests: [{ stdin: 'Ada\n' }, { stdin: 'Bartholomew\n' }, { stdin: 'Max\n' }, { stdin: 'Maximilian\n' },
        { stdin: 'Charles\n', label: 'the message is exactly 15 characters' }, { stdin: 'Kimberly\n', label: 'the message is 16 characters: one too many' },
        { stdin: 'Wolfeschlegelsteinhausenbergerdorff\n', label: 'a very long name' }],
      hints: ['`snprintf(msg, sizeof msg, "Hello, %s!", name)` writes at most 15 characters and the terminator.', 'It returns the length of the full message; if that is at least `sizeof msg`, the message was cut.'],
      explain: 'Using the return value is also what tells gcc the truncation is handled: without it, `-Wformat-truncation` warns that the output may be cut.' },

    /* ───────────────────────── compare / search ───────────────────────── */
    { t: 'visual', name: 'stringLab', preset: 'overflow' },
    { t: 'h', slug: 'comparing-and-searching', text: 'Comparing and searching', id: 'string-compare' },
    { t: 'p', text: '`a == b` on two strings compares **addresses**, so two equal strings in different arrays are "not equal". Use `strcmp(a, b)` ([[fn:strcmp]]), which compares character codes one by one and returns 0 if the strings are equal, a negative value if `a` comes first, and a positive value if `b` comes first. Test the sign, not a particular value: `if (strcmp(a, b) == 0)`.' },
    { t: 'table', head: ['Call', 'Result', 'Why'], rows: [
      ['`strcmp("apple", "apple")`', '0', 'equal'],
      ['`strcmp("apple", "apply")`', '< 0', '`e` (101) < `y` (121)'],
      ['`strcmp("app", "apple")`', '< 0', 'the shorter string ends first: `\\0` < `l`'],
      ['`strcmp("Zebra", "apple")`', '< 0', 'uppercase codes are smaller than lowercase'],
      ['`strncmp(a, b, 3)`', 'compares at most 3 characters', 'prefix tests: `strncmp(line, "GET ", 4) == 0`'],
    ] },
    { t: 'p', text: '`strchr(s, c)` finds the first occurrence of a character, `strrchr` the last, `strstr(s, sub)` a substring; each returns a pointer to it or `NULL` ([[fn:strchr]]). `strcspn(s, set)` returns the length of the prefix containing none of the characters in `set` ([[fn:strcspn]]).' },
    { t: 'example', id: 'strings-compare-1', title: 'Comparison, search and a pitfall', explain: '`a == b` is false although the text is the same, and gcc warns about it (`-Warray-compare`); `strcmp` gives 0. `strstr` returns a pointer into the original string; subtracting the start gives the position.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[] = "router", b[] = "router";
    printf("a == b: %d, strcmp(a, b): %d\\n", a == b, strcmp(a, b));
    printf("strcmp(\\"app\\", \\"apple\\") < 0: %d\\n", strcmp("app", "apple") < 0);

    const char *line = "GET /index.html HTTP/1.1";
    if (strncmp(line, "GET ", 4) == 0)
        printf("a GET request\\n");
    const char *path = strchr(line, '/');
    const char *ver = strstr(line, "HTTP/");
    if (path && ver)
        printf("path starts at %td, version at %td: %s\\n", path - line, ver - line, ver);
    return 0;
}` },

    /* ───────────────────────── arrays of strings ───────────────────────── */
    { t: 'h', slug: 'arrays-of-strings', text: 'Arrays of strings', id: 'string-arrays' },
    { t: 'p', text: 'There are two ways to store several strings:' },
    { t: 'list', items: [
      '**A 2-D char array**, `char names[4][10]`: 4 rows of 10 bytes each, every row a separate modifiable string. Simple, but each row uses the full width.',
      '**An array of pointers**, `const char *names[] = {"Ada", "Linus", …}`: each element points to a literal. Compact and common for fixed tables of text.',
    ] },
    { t: 'example', id: 'strings-arrays-1', title: 'Sorting names', stdin: 'Linus\nAda\nGrace\nDennis\nKen\n',
      explain: 'Names are read into rows of a 2-D array, then sorted with insertion sort using `strcmp` to compare and `strcpy` to move (the rows are all large enough, so `strcpy` is safe here).',
      code: `#include <stdio.h>
#include <string.h>

#define MAXN 10
#define LEN 20

int main(void)
{
    char names[MAXN][LEN];
    int n = 0;
    while (n < MAXN && fgets(names[n], LEN, stdin) != NULL) {
        names[n][strcspn(names[n], "\\n")] = '\\0';
        if (names[n][0] != '\\0')
            n++;
    }
    for (int i = 1; i < n; i++) {
        char x[LEN];
        strcpy(x, names[i]);
        int j = i - 1;
        while (j >= 0 && strcmp(names[j], x) > 0) {
            strcpy(names[j + 1], names[j]);
            j--;
        }
        strcpy(names[j + 1], x);
    }
    for (int i = 0; i < n; i++)
        printf("%d. %s\\n", i + 1, names[i]);
    return 0;
}` },

    /* ───────────────────────── processing ───────────────────────── */
    { t: 'h', slug: 'processing-text', text: 'Processing text: words, numbers and tokens', id: 'text-processing' },
    { t: 'p', text: 'Combining the character classification functions ([[fn:ctype-tests]]) with a loop gives most text processing: counting words, trimming spaces, checking that input is a valid identifier. To turn text into numbers, use `strtol` and `strtod`, which report where the number ended and whether it overflowed ([[fn:strtol-strtod]]); `atoi` cannot report errors ([[fn:atoi-atof]]).' },
    { t: 'p', text: '`strtok(s, delims)` splits a string into tokens: the first call passes the string, later calls pass `NULL`, and each returns the next token or `NULL`. It **modifies** the string (it writes `\'\\0\'` over each delimiter) and keeps hidden state, so it cannot be used on a literal or on two strings at once; POSIX `strtok_r` fixes the second problem.' },
    { t: 'trace', id: 'strings-trace-tok', title: 'strtok writes terminators into the string',
      explain: 'Watch the bytes of `csv`: each call replaces the next comma with `\'\\0\'`, so every token becomes a separate string inside the same array.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char csv[] = "10,20,,30";
    int sum = 0;
    char *tok = strtok(csv, ",");
    while (tok != NULL) {
        sum += atoi(tok);
        tok = strtok(NULL, ",");
    }
    printf("sum %d\\n", sum);
    return 0;
}` },
    { t: 'exercise', id: 'strings-ex-palindrome', kind: 'write', title: 'Palindrome check',
      task: 'Read a line and print `palindrome` if it reads the same forwards and backwards when only letters are considered and case is ignored, otherwise `not a palindrome`. `Never odd or even` is a palindrome; `C language` is not.',
      starter: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char s[200];
    if (fgets(s, sizeof s, stdin) == NULL)
        return 1;
    /* compare letters from both ends */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char s[200];
    if (fgets(s, sizeof s, stdin) == NULL)
        return 1;
    int i = 0, j = (int)strlen(s) - 1, ok = 1;
    while (i < j) {
        if (!isalpha((unsigned char)s[i])) { i++; continue; }
        if (!isalpha((unsigned char)s[j])) { j--; continue; }
        if (tolower((unsigned char)s[i]) != tolower((unsigned char)s[j])) { ok = 0; break; }
        i++;
        j--;
    }
    printf(ok ? "palindrome\\n" : "not a palindrome\\n");
    return 0;
}`,
      tests: [{ stdin: 'Never odd or even\n' }, { stdin: 'C language\n' }, { stdin: 'A man, a plan, a canal: Panama!\n' }, { stdin: 'x\n' },
        { stdin: 'Abba\n' }, { stdin: 'abca\n' }, { stdin: '123 Aa 456', label: 'digits around the letters, no final newline' }],
      hints: ['Use two indexes, one from each end, and skip characters that are not letters.'] },

    /* ───────────────────────── mistakes ───────────────────────── */
    { t: 'h', slug: 'common-string-bugs', text: 'Common string bugs', id: 'string-bugs' },
    { t: 'table', head: ['Bug', 'Example', 'Fix'], rows: [
      ['no room for `\\0`', '`char s[5] = "hello";` then `printf("%s", s)`', 'size = length + 1'],
      ['buffer overflow', '`strcpy(small, long_text)`, `scanf("%s", buf)`', '`snprintf`, `fgets`, `%19s`'],
      ['comparing with `==`', '`if (cmd == "quit")`', '`strcmp(cmd, "quit") == 0`'],
      ['modifying a literal', '`char *p = "hi"; p[0] = \'H\';`', '`char p[] = "hi";`'],
      ['`strncpy` without terminator', '`strncpy(d, s, sizeof d)` with a long `s`', 'set `d[sizeof d - 1] = \'\\0\'` or use `snprintf`'],
      ['`sizeof` instead of `strlen`', '`sizeof s` on a pointer parameter', '`strlen(s)` for the length'],
      ['newline left by `fgets`', '`strcmp(line, "yes")` is never 0', 'strip it with `strcspn`'],
      ['returning a local array', '`char buf[20]; … return buf;`', 'let the caller pass the buffer'],
    ] },
    { t: 'exercise', id: 'strings-ex-compare', kind: 'fix', title: 'The password is never accepted',
      task: 'The program reads a line and should print `access granted` for exactly `open sesame`, otherwise `access denied`. It always denies. There are two bugs. Fix them.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    if (line == "open sesame")
        printf("access granted\\n");
    else
        printf("access denied\\n");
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
    if (strcmp(line, "open sesame") == 0)
        printf("access granted\\n");
    else
        printf("access denied\\n");
    return 0;
}`,
      tests: [{ stdin: 'open sesame\n' }, { stdin: 'open sesame!\n' }, { stdin: 'Open sesame\n' }, { stdin: 'open sesame' },
        { stdin: 'open sesam\n', label: 'a prefix of the password' }, { stdin: '\n', label: 'an empty line' }, { stdin: ' open sesame\n' }],
      hints: ['How should strings be compared?', 'What does `fgets` keep at the end of the line?'] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'strings-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'strings-ex-wordcount', kind: 'write', title: 'Longest word',
      task: 'Read one line and print its longest word and its length as `longest: WORD (N)`. Words are separated by spaces; if several words have the maximum length, print the first. For `the quick brown fox` print `longest: quick (5)`. For an empty line print `longest:  (0)`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[200];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    /* find the start and length of the longest word */
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[200];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    int best_start = 0, best_len = 0;
    int i = 0;
    while (line[i] != '\\0') {
        while (line[i] == ' ')
            i++;
        int start = i;
        while (line[i] != ' ' && line[i] != '\\0')
            i++;
        if (i - start > best_len) {
            best_len = i - start;
            best_start = start;
        }
    }
    printf("longest: %.*s (%d)\\n", best_len, line + best_start, best_len);
    return 0;
}`,
      tests: [{ stdin: 'the quick brown fox\n' }, { stdin: 'a bb cc\n' }, { stdin: '  spaced   out  \n' }, { stdin: '\n' },
        { stdin: 'a bc defg', label: 'longest word last, no final newline' }, { stdin: 'supercalifragilistic\n' }, { stdin: 'one two six\n', label: 'all words equally long' }],
      hints: ['Skip spaces, remember where a word starts, walk to its end, compare its length.', '`%.*s` prints a given number of characters: `printf("%.*s", len, start)` ([[fmt:star]]).'] },
    { t: 'quiz', id: 'strings-assessment', title: 'Strings: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char s[10] = "hello";
    printf("%zu %zu\\n", strlen(s), sizeof s);
    return 0;
}`, options: ['5 10', '6 10', '5 6', '10 10'], answer: 0, why: '`strlen` counts the characters before `\\0`; `sizeof` is the array size.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    char s[] = "network";
    s[3] = '\\0';
    printf("%s\\n", s);
    return 0;
}`, options: ['net', 'network', 'netw', 'ne'], answer: 0, why: 'printf stops at the first `\\0`, now at index 3.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char a[] = "abc", b[] = "abc";
    printf("%d %d\\n", a == b, strcmp(a, b) == 0);
    return 0;
}`, options: ['0 1', '1 1', '1 0', '0 0'], answer: 0, why: '`==` compares the addresses of two different arrays; `strcmp` compares the characters.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char d[8];
    int n = snprintf(d, sizeof d, "%s", "overflowing");
    printf("%s %d\\n", d, n);
    return 0;
}`, options: ['overflo 11', 'overflowing 11', 'overflo 7', 'overflow 8'], answer: 0, why: 'snprintf writes 7 characters plus `\\0` and returns the length it would have written, 11.' },
      { q: 'How many bytes does `char s[] = "C17";` occupy?', options: ['4', '3', '8', '17'], answer: 0, why: 'Three characters plus the terminator.' },
      { q: 'Which call is safe for any input length, with `char buf[32]`?', options: ['`fgets(buf, sizeof buf, stdin)`', '`scanf("%s", buf)`', '`gets(buf)`', '`strcpy(buf, input)`'], answer: 0, why: 'Only fgets is told the buffer size.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char s[] = "a-b-c";
    int n = 0;
    for (char *t = strtok(s, "-"); t; t = strtok(NULL, "-"))
        n++;
    printf("%d %s\\n", n, s);
    return 0;
}`, options: ['3 a', '3 a-b-c', '2 a', '5 a-b-c'], answer: 0, why: 'strtok replaced each `-` with `\\0`, so `s` now ends after `a`.' },
      { q: 'Which line has undefined behaviour?', options: ['`char *p = "hi"; p[0] = \'H\';`', '`char s[] = "hi"; s[0] = \'H\';`', '`char s[3] = "hi"; s[1] = \'o\';`', '`const char *p = "hi"; char c = p[0];`'], answer: 0, why: '`p` points to the string literal itself, which is typically in read-only memory; writing to it is undefined (on Linux it usually crashes with a segmentation fault). `char s[] = "hi"` makes a modifiable copy.', wrong: ['', 'The array is a copy of the literal, so changing it is fine.', 'Three bytes hold `h`, `i` and `\\0`; changing index 1 is in bounds.', 'Reading a literal through a pointer is allowed; only writing is not.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Network', title: 'Protocol parsing', text: 'HTTP, SMTP and router CLIs are text: requests are split into words with `strncmp`, `strchr` and `strtok_r`.' },
      { icon: 'Settings', title: 'Configuration files', text: '`key = value` lines are trimmed, split at `=`, and converted with `strtol`.' },
      { icon: 'ShieldCheck', title: 'Security', text: 'Buffer overflows in string handling have caused countless vulnerabilities; bounded functions and length checks prevent them.' },
      { icon: 'Terminal', title: 'Command lines', text: '`argv` is an array of strings; programs compare each with `strcmp` to find options ([[command-line-args]]).' },
      { icon: 'FileText', title: 'Logs and reports', text: '`snprintf` builds log lines and file names with known maximum lengths.' },
      { icon: 'Globe', title: 'Text encodings', text: 'UTF-8 text is still a C string, but one character can be several bytes, so `strlen` counts bytes, not letters.' },
    ] },
    { t: 'example', id: 'strings-real-1', title: 'Parsing an IPv4 address', stdin: '192.168.1.254\n',
      explain: 'The address is split at dots and each part is checked with `strtol`: digits only, value 0 to 255, exactly four parts. Network software validates every address this way before using it.',
      code: `#include <stdio.h>
#include <string.h>
#include <stdlib.h>

int parse_ipv4(const char *text, int out[4])
{
    char buf[16];
    if (strlen(text) > 15)
        return 0;
    strcpy(buf, text);
    int n = 0;
    for (char *part = strtok(buf, "."); part; part = strtok(NULL, ".")) {
        char *end;
        long v = strtol(part, &end, 10);
        if (n == 4 || *end != '\\0' || end == part || v < 0 || v > 255)
            return 0;
        out[n++] = (int)v;
    }
    return n == 4;
}

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';
    int ip[4];
    if (parse_ipv4(line, ip))
        printf("valid: %d.%d.%d.%d, as a 32-bit number %u\\n", ip[0], ip[1], ip[2], ip[3],
               (unsigned)ip[0] << 24 | (unsigned)ip[1] << 16 | (unsigned)ip[2] << 8 | (unsigned)ip[3]);
    else
        printf("invalid address: %s\\n", line);
    return 0;
}` },
  ],
};
