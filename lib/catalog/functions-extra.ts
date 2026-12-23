import type { CatalogItem } from './types';

/** Extra library-function cards, appended by the lead to existing families in lib/catalog/functions-more.ts. */

// ───── appended to 'Strings' ─────
export const EXTRA_STRING_ITEMS: CatalogItem[] = [
  {
    slug: 'strcat-strncat',
    name: 'strcat, strncat',
    summary: 'Append one string to the end of another. `strcat` never checks the size; `strncat` copies at most n characters and always adds a `\\0`.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strcat(char *dst, const char *src)`'], ['Returns', '`dst`'], ['Bounds check', 'strcat: none; strncat: n chars from src'], ['Cost', 'O(len(dst) + len(src)) per call']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Building text piece by piece is common: a path from a folder and a file name, a sentence from words, a line of output from fields. C has no `+` for strings, so appending means copying the new bytes after the last character of the old string. `strcat` ("string concatenate") does that copy.' },
      { t: 'sub', text: 'The prototypes' },
      { t: 'code', code: 'char *strcat(char *dst, const char *src);\nchar *strncat(char *dst, const char *src, size_t n);' },
      { t: 'list', items: [
        '`dst`: must already be a valid string (it may be `""`), stored in an array with room for the old text, the new text and one `\\0`.',
        '`src`: the text to append; it is only read.',
        '`n` (strncat only): the **maximum number of characters taken from `src`**, not the size of `dst`. A `\\0` is always written after them, so up to n + 1 bytes are added.',
        'Return value: `dst` itself, which is rarely useful.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: '`strcat(dst, src)` first walks along `dst` to find its `\\0` (exactly what [[fn:strlen|strlen]] does), then copies `src` from that position, including its `\\0`. With `char d[10] = "ab"` and `src = "cd"`:' },
      { t: 'table', head: ['Step', 'What happens', '`d` afterwards'], rows: [
        ['1', 'scan `d`: `a`, `b`, `\\0` found at index 2', '`a b \\0 ? ? ...`'],
        ['2', 'copy `c` to index 2, `d` to index 3', '`a b c d ? ...`'],
        ['3', 'copy the `\\0` of `src` to index 4', '`a b c d \\0 ...` = `"abcd"`'],
      ] },
      { t: 'p', text: 'Like [[fn:strcpy-strncpy|strcpy]], `strcat` is never told how big `dst` is. If the result does not fit it writes past the end of the array: a buffer overflow and undefined behaviour. Check the lengths first, or use `strncat` with the right bound.' },
      { t: 'example', id: 'functions/strcat-strncat-1', title: 'Build a line word by word', explain: '`line` holds 24 bytes, so at most 23 characters. Before each append the program checks that the current length, one space and the new word still fit. `the quick brown fox` is 19 characters; adding ` jumps` would make 25, so that word is refused instead of overflowing the array. `over` (19 + 1 + 4 = 24) is also refused: there would be no byte left for the `\\0`. The short word `a` still fits (21 characters).',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[24] = "";                 /* starts as the empty string */
    char word[50];

    while (scanf("%49s", word) == 1) {
        size_t need = strlen(line) + (line[0] != '\\0') + strlen(word);
        if (need < sizeof line) {
            if (line[0] != '\\0')
                strcat(line, " ");
            strcat(line, word);
            printf("added %-6s -> \\"%s\\" (%zu of %zu)\\n",
                   word, line, strlen(line), sizeof line - 1);
        } else {
            printf("no room for \\"%s\\" (would need %zu)\\n", word, need);
        }
    }
    return 0;
}
`, stdin: 'the quick brown fox jumps over a\n', tryThis: ['Make `line` 40 bytes and predict which words now fit.', 'Remove the length check (with a small array) and run it under `-fsanitize=address` to see the overflow reported.'] },
      { t: 'sub', text: 'Using strncat safely' },
      { t: 'p', text: 'Because `n` limits what is taken from `src`, the bound that protects `dst` must be computed from the space that is left: the array size, minus what is already used, minus 1 for the `\\0`.' },
      { t: 'code', code: 'strncat(dst, src, sizeof dst - strlen(dst) - 1);   /* never overflows dst (an array) */', caption: 'Works only when `dst` is an array in scope, so that `sizeof dst` is its size.' },
      { t: 'example', id: 'functions/strcat-strncat-2', edge: true, title: 'What n really limits', explain: 'With `n = 4`, `strncat` takes `d e f g` from the source and then writes a `\\0`, so `abc` grows to `abcdefg` (7 characters, 8 bytes). The second part uses the safe formula: `greet` holds `Hello` (5) in 10 bytes, so 10 - 5 - 1 = 4 characters fit: the result is `Hello,wor` (`scanf` read the second word as `,world!`), exactly 9 characters plus the terminator. Unlike `strncpy`, the result is always terminated.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char src1[20], src2[20];
    if (scanf("%19s %19s", src1, src2) != 2)
        return 1;

    char buf[20] = "abc";
    strncat(buf, src1, 4);                    /* at most 4 chars from src1 */
    printf("buf   = \\"%s\\" (strlen %zu)\\n", buf, strlen(buf));

    char greet[10] = "Hello";
    size_t room = sizeof greet - strlen(greet) - 1;
    strncat(greet, src2, room);
    printf("room  = %zu\\n", room);
    printf("greet = \\"%s\\" (strlen %zu of %zu)\\n", greet, strlen(greet), sizeof greet - 1);
    return 0;
}
`, stdin: 'defghijkl\n,world!\n', tryThis: ['Change the second input to `!` and see that a short source is copied whole.'] },
      { t: 'sub', text: 'Appending many times is slow' },
      { t: 'p', text: 'Every call scans `dst` from the start to find its end. Appending 1,000 words one at a time re-reads the growing string 1,000 times: the work grows with the square of the length. When you build long text, keep the current length in a variable and write at `dst + len` with [[fn:memcpy-memmove|memcpy]] or [[fn:snprintf|snprintf]], or build the whole line with one `snprintf` call.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Appending to an uninitialised array**: `char s[20]; strcat(s, "x");` scans garbage looking for a `\\0`. Start with `char s[20] = "";` or `s[0] = \'\\0\';`.',
        '**Passing the array size as n**: `strncat(d, s, sizeof d)` ignores what is already in `d` and forgets the `\\0`; it can overflow.',
        '**Appending to a string literal**: `char *p = "abc"; strcat(p, "d");` writes into read-only memory ([[string-literals]]).',
        '**Overlapping arguments**: `strcat(s, s)` is undefined behaviour.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strcpy-strncpy|strcpy, strncpy]] copy instead of append; [[fn:snprintf|snprintf]] can do both with a guaranteed size limit; [[fn:strlen|strlen]] is the scan that `strcat` does first. See also [[string-copy]] and [[string-bugs]].' },
    ],
  },
  {
    slug: 'strncmp',
    name: 'strncmp',
    summary: 'Compares at most the first n characters of two strings: 0 if they match that far, negative or positive otherwise.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`int strncmp(const char *a, const char *b, size_t n)`'], ['Returns', '< 0, 0 or > 0'], ['Stops at', 'n characters or a `\\0`'], ['Typical use', 'does a string start with a prefix?']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:strcmp|strcmp]] compares whole strings. Very often you only care about the beginning: does this request line start with `GET `? Is this option `--color=...`? Does this file name start with `tmp_`? `strncmp` does the same byte-by-byte comparison as `strcmp` but stops after at most n characters.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`a`, `b`: the two strings; neither is modified.',
        '`n`: the largest number of characters to compare, a [[size-t]]. With `n = 0` nothing is compared and the result is 0.',
        'Return value: only the **sign** is meaningful, exactly as for `strcmp`. Bytes are compared as `unsigned char`.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: 'It walks both strings together and stops at the first of three events: two bytes differ (return their sign), a `\\0` is reached in both (equal), or n characters have been compared (equal so far). Comparing `"GET /index"` with `"GET "` for n = 4:' },
      { t: 'table', head: ['i', '`a[i]`', '`b[i]`', 'Result'], rows: [
        ['0', '`G`', '`G`', 'same'],
        ['1', '`E`', '`E`', 'same'],
        ['2', '`T`', '`T`', 'same'],
        ['3', '` ` (space)', '` ` (space)', 'same: 4 compared, return **0**'],
      ] },
      { t: 'p', text: 'The characters after position 3 are never looked at. A `\\0` still ends the comparison early: with n = 10, `"ab"` against `"abc"` compares `\\0` (0) with `c` (99) at index 2 and returns a negative value, so a short string is never "equal" to a longer one just because n is large.' },
      { t: 'example', id: 'functions/strncmp-1', title: 'Recognise commands by their prefix', explain: 'Each line is checked against two prefixes with `n` equal to the prefix length. `GET /index.html` and `POST /form` match. `GETX /a` does not match `GET ` because the fourth character is `X`, not a space. `get /` does not match either: the comparison is case-sensitive (`g` is 103, `G` is 71).',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        if (strncmp(line, "GET ", 4) == 0)
            printf("%-16s -> read  %s\\n", line, line + 4);
        else if (strncmp(line, "POST ", 5) == 0)
            printf("%-16s -> write %s\\n", line, line + 5);
        else
            printf("%-16s -> unknown\\n", line);
    }
    return 0;
}
`, stdin: 'GET /index.html\nPOST /form\nGETX /a\nget /\n', tryThis: ['Add a `DELETE ` command.', 'Change the `4` to `3` and see that `GETX /a` is now accepted.'] },
      { t: 'p', text: 'Writing the length by hand is error-prone: `strncmp(s, "--verbose", 8)` silently accepts `--verbos`. A tiny helper that uses `strlen` of the prefix avoids that.' },
      { t: 'example', id: 'functions/strncmp-2', title: 'A starts_with helper', explain: '`starts_with` compares exactly `strlen(prefix)` characters. `--color=red` starts with `--color=`, so the value after it is printed. `--colour=blue` does not match, because the bytes differ at index 6 (`r` vs `u`). `--col` is shorter than the prefix: the comparison reaches its `\\0` and returns non-zero, so a short argument is never accepted by accident.',
        code: `#include <stdio.h>
#include <string.h>

static int starts_with(const char *s, const char *prefix)
{
    return strncmp(s, prefix, strlen(prefix)) == 0;
}

int main(void)
{
    char arg[100];
    const char *opt = "--color=";
    while (scanf("%99s", arg) == 1) {
        if (starts_with(arg, opt))
            printf("%-14s color is \\"%s\\"\\n", arg, arg + strlen(opt));
        else
            printf("%-14s not a --color= option\\n", arg);
    }
    return 0;
}
`, stdin: '--color=red\n--colour=blue\n--col\n--color=\n', tryThis: ['Add `--color=` with nothing after it: it matches, with an empty value.'] },
      { t: 'example', id: 'functions/strncmp-3', edge: true, title: 'n larger than the strings, and n = 0', explain: 'Only the sign is printed. `abc` and `abd` agree on the first 2 characters (0) but differ at the third (negative). `ab` vs `abc` with n = 10 is negative because the comparison stops at the `\\0` of `ab`. Equal strings with a big n give 0 without reading past their end. With n = 0 nothing is compared, so even `x` and `y` give 0.',
        code: `#include <stdio.h>
#include <string.h>

static int sign(int r) { return (r > 0) - (r < 0); }

int main(void)
{
    char a[20], b[20];
    size_t n;
    while (scanf("%19s %19s %zu", a, b, &n) == 3)
        printf("strncmp(\\"%s\\", \\"%s\\", %2zu): sign %+d\\n", a, b, n, sign(strncmp(a, b, n)));
    return 0;
}
`, stdin: 'abc abd 2\nabc abd 3\nab abc 10\nsame same 50\nx y 0\n', tryThis: ['Try `Apple apple 1`: upper case sorts first.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Hard-coding the wrong length**: count the characters of the prefix, or use `strlen(prefix)` / `sizeof "prefix" - 1`.',
        '**Treating it as "equal"**: `strncmp(a, b, n) == 0` only means the first n characters match. `strncmp("cat", "category", 3)` is 0.',
        '**Testing for -1 or 1**: only the sign is promised.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strcmp|strcmp]] compares whole strings; `memcmp` compares a fixed number of bytes and does not stop at `\\0`; `strstr` finds a substring anywhere, not just at the start. See also [[string-compare]].' },
    ],
  },
  {
    slug: 'strrchr',
    name: 'strrchr',
    summary: 'Finds the **last** occurrence of a character in a string and returns its address, or `NULL` if the character does not occur.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strrchr(const char *s, int c)`'], ['Returns', 'address of the last match, or `NULL`'], ['Reads', 'the whole string, always'], ['Sibling', '[[fn:strchr|strchr]]: the first occurrence']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Some questions are about the end of a string: the file extension after the last `.`, the file name after the last `/` of a path, the last field after the last `,`. [[fn:strchr|strchr]] finds the first match; `strrchr` ("string reverse char") finds the last one.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`const char *s`: the string to search.',
        '`int c`: the character, converted to `char` before comparing.',
        'Return value: the address of the last byte equal to `c` ([[memory-addresses]]), or `NULL` ([[null-pointer]]). `p - s` is its index, and `p + 1` is the text after it.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: 'A C string does not know where it ends, so `strrchr` cannot start from the back. It walks forward over the whole string, remembering the position of every match, and returns the last one remembered when it reaches the `\\0`. For `"a/b/c.txt"` and `\'/\'`:' },
      { t: 'table', head: ['Index', 'Byte', 'Remembered'], rows: [
        ['0', '`a`', 'none'],
        ['1', '`/`', 'index 1'],
        ['2', '`b`', 'index 1'],
        ['3', '`/`', 'index 3'],
        ['4–8', '`c.txt`', 'index 3'],
        ['9', '`\\0`', 'stop: return the address of index **3**'],
      ] },
      { t: 'p', text: 'The terminating `\\0` counts as part of the string, so `strrchr(s, \'\\0\')` returns the address of the terminator, not `NULL`.' },
      { t: 'example', id: 'functions/strrchr-1', title: 'File name and extension from a path', explain: 'The file name starts after the last `/` (or at the start if there is none). The extension starts after the last `.` of the file name. `report.final.pdf` has two dots and `strrchr` picks the last one, giving `pdf`. `Makefile` has no dot. `.bashrc` starts with its only dot: by convention that is a hidden file, not an extension, so the program treats it as having none.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char path[200];
    while (scanf("%199s", path) == 1) {
        const char *slash = strrchr(path, '/');
        const char *name  = slash != NULL ? slash + 1 : path;
        const char *dot   = strrchr(name, '.');
        const char *ext   = (dot != NULL && dot != name) ? dot + 1 : "(none)";
        printf("%-28s name=%-18s ext=%s\\n", path, name, ext);
    }
    return 0;
}
`, stdin: '/home/ann/report.final.pdf\nnotes.txt\nsrc/Makefile\n/etc/.bashrc\n', tryThis: ['Add `archive.tar.gz`: which extension do you get?', 'Add `dir/` with a trailing slash: the name is empty.'] },
      { t: 'example', id: 'functions/strrchr-2', edge: true, title: 'First match, last match, no match, the terminator', explain: 'In `banana`, `a` occurs at indexes 1, 3 and 5: `strchr` returns 1 and `strrchr` returns 5. For `n` they give 2 and 4. `z` does not occur, so both return `NULL`. Searching for `\\0` returns the terminator at index 6, the same as `strlen`.',
        code: `#include <stdio.h>
#include <string.h>

static void show(const char *s, int c, const char *label)
{
    const char *first = strchr(s, c);
    const char *last  = strrchr(s, c);
    if (first == NULL)
        printf("%-4s not found by either\\n", label);
    else
        printf("%-4s strchr index %td, strrchr index %td\\n", label, first - s, last - s);
}

int main(void)
{
    char s[50];
    if (scanf("%49s", s) != 1)
        return 1;
    show(s, 'a', "'a'");
    show(s, 'n', "'n'");
    show(s, 'z', "'z'");
    show(s, '\\0', "\\\\0");
    printf("strlen %zu\\n", strlen(s));
    return 0;
}
`, stdin: 'banana\n', tryThis: ['Try `abc`: every letter occurs once, so both functions agree.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Not checking for `NULL`**: `strrchr(name, \'.\') + 1` on `"Makefile"` computes `NULL + 1` and crashes when used.',
        '**Expecting it to be faster than strchr**: it always reads the whole string, even when the match is near the end.',
        '**Searching for a substring**: `strrchr` finds one character. For a word, use `strstr`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strchr|strchr]] finds the first occurrence; [[fn:strcspn|strcspn]] finds the first of several characters. See also [[text-processing]].' },
    ],
  },
  {
    slug: 'strstr',
    name: 'strstr',
    summary: 'Finds the first place where one string occurs inside another and returns its address, or `NULL` if it does not occur.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strstr(const char *hay, const char *needle)`'], ['Returns', 'address of the first match, or `NULL`'], ['Empty needle', 'returns `hay`'], ['Case', 'sensitive']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Searching for a word in text is one of the most common text jobs: find `ERROR` in a log line, `Content-Length:` in an HTTP header, a name in a list. [[fn:strchr|strchr]] finds one character; `strstr` ("string in string") finds a whole sequence of characters, called the **needle**, inside a longer string, the **haystack**.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`hay`: the string to search in.',
        '`needle`: the string to look for. Its `\\0` is not part of the match.',
        'Return value: the address of the first character of the first match, or `NULL` ([[null-pointer]]). `p - hay` is the index of the match; `p + strlen(needle)` is just after it.',
        'If `needle` is the empty string, the standard says the result is `hay` itself (an empty string occurs at index 0).',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: 'The simple idea: try every starting position in `hay`, and at each one compare the next characters with `needle` until they differ or the needle ends. Searching `"ana"` in `"banana"`:' },
      { t: 'table', head: ['Start', 'Compared', 'Result'], rows: [
        ['0', '`b` vs `a`', 'differ at once'],
        ['1', '`a n a` vs `a n a`', 'whole needle matched: return index **1**'],
      ] },
      { t: 'p', text: 'That simple method can take (length of hay) × (length of needle) steps in the worst case. glibc uses the "two-way" algorithm for longer needles, which never needs more than a small multiple of the haystack length, and vector instructions for short ones. The result is the same.' },
      { t: 'example', id: 'functions/strstr-1', title: 'Search a log for a word', explain: 'Each line is searched for `ERROR`. On line 2 it starts at column 9 (counting from 0), and the text from there on is printed. Line 4 contains `error` in lower case, which does not match: `strstr` compares bytes exactly. Line 3 contains no match at all.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[200];
    int n = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        n++;
        line[strcspn(line, "\\n")] = '\\0';
        const char *p = strstr(line, "ERROR");
        if (p != NULL)
            printf("line %d, column %td: %s\\n", n, p - line, p);
        else
            printf("line %d: no ERROR\\n", n);
    }
    return 0;
}
`, stdin: '10:00:01 INFO start\n10:00:02 ERROR disk full\n10:00:03 INFO retry\n10:00:04 an error, lower case\n', tryThis: ['Search for `INFO` instead.', 'Add a line with two `ERROR`s: only the first is reported.'] },
      { t: 'p', text: 'To find **every** match, search again starting after the previous one. Where you continue decides whether overlapping matches count.' },
      { t: 'example', id: 'functions/strstr-2', edge: true, title: 'Counting matches: overlapping or not', explain: 'In `banana`, `ana` occurs at 1 and at 3; those two overlap (they share the `a` at index 3). Continuing at `p + strlen(needle)` skips the overlap and counts 1; continuing at `p + 1` counts 2. In `aaaa`, `aa` gives 2 and 3. The empty needle is found at index 0, as the standard requires, so a counting loop must not use it (it would never move forward).',
        code: `#include <stdio.h>
#include <string.h>

static int count(const char *hay, const char *needle, int overlap)
{
    int n = 0;
    size_t step = overlap ? 1 : strlen(needle);
    for (const char *p = strstr(hay, needle); p != NULL; p = strstr(p + step, needle))
        n++;
    return n;
}

int main(void)
{
    char hay[50], needle[50];
    while (scanf("%49s %49s", hay, needle) == 2)
        printf("%-7s in %-7s: %d without overlap, %d with overlap\\n",
               needle, hay, count(hay, needle, 0), count(hay, needle, 1));

    char text[] = "abc";
    printf("empty needle found at index %td\\n", strstr(text, "") - text);
    return 0;
}
`, stdin: 'banana ana\naaaa aa\nhello xyz\n', tryThis: ['Try `mississippi issi`.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Forgetting the `NULL` check** before using the result.',
        '**Swapping the arguments**: the haystack comes first. `strstr("ERROR", line)` asks whether the whole line occurs inside the word.',
        '**Searching a line read by [[fn:fgets|fgets]] for a needle that ends in `\\n`**: the last line of a file may have none.',
        '**Expecting a case-insensitive search**: convert both strings with [[fn:toupper-tolower|tolower]] first (POSIX also has `strcasestr` as a GNU extension, not standard C).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strchr|strchr]] finds a single character; `strncmp` checks for a match at one fixed position; `memchr` searches raw bytes. See also [[text-processing]].' },
    ],
  },
  {
    slug: 'strtok',
    name: 'strtok',
    summary: 'Splits a string into tokens separated by delimiter characters. It **modifies** the string and keeps hidden state between calls.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strtok(char *s, const char *delims)`'], ['Returns', 'the next token, or `NULL` when there are none left'], ['Modifies input', 'yes: writes `\\0` over delimiters'], ['Reentrant', 'no (one hidden position for the whole program)']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Many inputs are lists of words separated by spaces, commas or colons: a command line, a CSV row, the `PATH` variable. `strtok` ("string tokenize") hands you those pieces, the **tokens**, one by one, without copying them.' },
      { t: 'sub', text: 'The prototype and the calling pattern' },
      { t: 'list', items: [
        '`char *s`: on the **first** call, the string to split. It is not `const`: `strtok` writes into it. On every later call, pass `NULL` to mean "continue where you stopped".',
        '`const char *delims`: the set of separator characters, for example `" ,\\t\\n"`. Any one of them separates tokens; it is a set, not a word. It may differ from call to call.',
        'Return value: the address of the next token (a proper string), or `NULL` when no token is left.',
      ] },
      { t: 'code', code: 'for (char *tok = strtok(line, " ,"); tok != NULL; tok = strtok(NULL, " ,"))\n    printf("[%s]\\n", tok);', caption: 'The usual loop: the first call gets the string, every later call gets NULL.' },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: '`strtok` keeps one hidden `static` pointer ([[kw:static]]): the place where the next search starts. Each call:' },
      { t: 'list', items: [
        '1. Skips any delimiters at the current position (`strspn`). If it reaches `\\0`, returns `NULL`.',
        '2. Marks that position as the start of the token.',
        '3. Moves forward to the next delimiter (`strcspn`) and **overwrites it with `\\0`**, which ends the token.',
        '4. Saves the position after that `\\0` in the hidden pointer and returns the token start.',
      ] },
      { t: 'p', text: 'Two consequences follow. The original string is cut into pieces, so it can no longer be printed as a whole, and it must be writable: calling `strtok` on a string literal is undefined behaviour ([[string-literals]]). And because step 1 skips **runs** of delimiters, an empty field such as the middle of `a,,b` is silently dropped.' },
      { t: 'example', id: 'functions/strtok-1', title: 'Split lines into words', explain: 'The delimiter set is space, comma and newline, so `red, green  blue` gives three words: the comma followed by a space, and the double space, each count as one separator. The newline kept by `fgets` is a delimiter too, so it never ends up in a token. The line `,, ,` contains only delimiters and gives no tokens.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        int n = 0;
        printf("tokens:");
        for (char *tok = strtok(line, " ,\\n"); tok != NULL; tok = strtok(NULL, " ,\\n")) {
            printf(" [%s]", tok);
            n++;
        }
        printf("  (%d)\\n", n);
    }
    return 0;
}
`, stdin: 'red, green  blue\none\n,, ,\n', tryThis: ['Add `\\t` to the delimiter set and a line with tabs.', 'Remove `\\n` from the set and see where the newline goes.'] },
      { t: 'example', id: 'functions/strtok-2', edge: true, title: 'What strtok does to your string', explain: 'The buffer starts as `a,b,,c` (6 characters). After splitting there are only **3** tokens: the empty field between the two commas is lost. Printing the buffer byte by byte shows why: the first and second commas were replaced by `0`, the third comma was skipped as a delimiter and kept, and `printf("%s")` on the buffer now stops after `a`. Copy the string first if you still need it.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[20];
    if (scanf("%19s", buf) != 1)
        return 1;
    size_t len = strlen(buf);

    int n = 0;
    for (char *t = strtok(buf, ","); t != NULL; t = strtok(NULL, ","))
        printf("token %d: \\"%s\\"\\n", ++n, t);

    printf("bytes now:");
    for (size_t i = 0; i < len; i++) {
        if (buf[i] == '\\0')
            printf(" 0");
        else
            printf(" %c", buf[i]);
    }
    printf("\\nbuf as a string: \\"%s\\"\\n", buf);
    return 0;
}
`, stdin: 'a,b,,c\n', tryThis: ['Try `,a,b,` with commas at both ends.'] },
      { t: 'sub', text: 'Not reentrant: one hidden position for everybody' },
      { t: 'p', text: 'Because there is only one saved position, you cannot split two strings at once. A loop that calls `strtok` inside another `strtok` loop (or calls a function that does) overwrites the outer position. The same applies to threads. POSIX offers `strtok_r`, which keeps the position in a variable you pass; C11\'s optional Annex K has `strtok_s`, which glibc does not provide. For simple cases, [[fn:strchr|strchr]] and [[fn:strcspn|strcspn]] avoid the problem.' },
      { t: 'example', id: 'functions/strtok-3', edge: true, title: 'Nested strtok breaks the outer loop', explain: 'The input is `a=1;b=2;c=3`. The broken version splits at `;` and then uses `strtok` again to split `a=1` at `=`. The inner calls replace the hidden position, so when the outer loop calls `strtok(NULL, ";")` it continues from the end of `a=1` and finds nothing: only the first pair is printed. The fixed version splits each pair with `strchr`, leaving `strtok`\'s state alone, and prints all three.',
        code: `#include <stdio.h>
#include <string.h>

static void broken(char *s)
{
    for (char *pair = strtok(s, ";"); pair != NULL; pair = strtok(NULL, ";")) {
        char *key = strtok(pair, "=");       /* resets the hidden position! */
        char *val = strtok(NULL, "=");
        printf("  broken: %s -> %s\\n", key, val != NULL ? val : "?");
    }
}

static void fixed(char *s)
{
    for (char *pair = strtok(s, ";"); pair != NULL; pair = strtok(NULL, ";")) {
        char *eq = strchr(pair, '=');
        if (eq == NULL)
            continue;
        *eq = '\\0';                           /* cut the pair in two */
        printf("  fixed:  %s -> %s\\n", pair, eq + 1);
    }
}

int main(void)
{
    char a[100], b[100];
    if (scanf("%99s", a) != 1)
        return 1;
    strcpy(b, a);                            /* strtok destroys its input */
    broken(a);
    fixed(b);
    return 0;
}
`, stdin: 'a=1;b=2;c=3\n', tryThis: ['Add a pair without `=`, such as `a=1;x;c=3`, and see what each version does.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Passing a string literal**: `strtok("a b", " ")` tries to write into read-only memory and usually crashes.',
        '**Passing the string again on the second call** instead of `NULL`: you get the first token over and over (an endless loop).',
        '**Expecting empty fields**: `strtok` cannot parse CSV with empty columns. Use `strcspn` or `strchr` to find each separator yourself.',
        '**Using the original string afterwards**: it now ends at the first token.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '`strspn` and [[fn:strcspn|strcspn]] are the two scans `strtok` is built from; [[fn:sscanf|sscanf]] can split a line with a known format; [[fn:strchr|strchr]] finds one separator. See also [[text-processing]].' },
    ],
  },
  {
    slug: 'strspn-strpbrk',
    name: 'strspn, strpbrk',
    summary: '`strspn` counts how many leading characters all belong to a set; `strpbrk` finds the first character that belongs to a set.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signatures', '`size_t strspn(const char *s, const char *set)`, `char *strpbrk(const char *s, const char *set)`'], ['Returns', 'strspn: a length; strpbrk: an address or `NULL`'], ['The set', 'a string of characters, order does not matter'], ['Sibling', '[[fn:strcspn|strcspn]]: leading characters NOT in the set']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Many checks are about **kinds** of characters rather than one particular character: "is this all digits?", "skip the leading spaces", "where is the first punctuation mark?". These functions take a **set** of characters written as a string, `"0123456789"` or `" \\t"`, and scan `s` against it.' },
      { t: 'table', head: ['Function', 'Question it answers', 'Result for `s = "2024-05"`, `set = "0123456789"`'], rows: [
        ['`strspn(s, set)`', 'How many characters at the start are **in** the set?', '`4` (`2024`, then `-` is not a digit)'],
        ['[[fn:strcspn|strcspn]]`(s, set)`', 'How many characters at the start are **not** in the set?', '`0` (the first character is a digit)'],
        ['`strpbrk(s, set)`', 'Where is the first character that **is** in the set?', 'the address of `2`, index 0'],
      ] },
      { t: 'sub', text: 'How they work inside' },
      { t: 'p', text: 'For every character of `s`, the function asks "is it in the set?". A simple version loops over the set each time; glibc first builds a 256-entry table, one entry per byte value, marking the characters of the set, so each test is a single table lookup. `strspn` stops at the first character **not** in the table and returns the count; `strpbrk` stops at the first character that **is** in the table and returns its address, or `NULL` at the `\\0`. The `\\0` that ends `set` is never part of the set.' },
      { t: 'p', text: 'The name `strpbrk` means "string pointer break": a pointer to the place where the text breaks at one of the given characters. It is equivalent to `s + strcspn(s, set)`, except that it returns `NULL` instead of pointing at the `\\0`.' },
      { t: 'example', id: 'functions/strspn-strpbrk-1', title: 'Check that a field is all digits', explain: 'Leading spaces and tabs are skipped with `s + strspn(s, " \\t")`. A field is a number if the digits span its whole length **and** it is not empty: `strspn("", digits)` is 0, which equals `strlen("")`, so the length check alone would accept an empty line. `2024` passes; `20x4` stops after 2 digits; `-5` stops at once because `-` is not in the set; the blank line is rejected.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *digits = "0123456789";
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        const char *s = line + strspn(line, " \\t");    /* skip blanks */
        size_t ok = strspn(s, digits);
        size_t len = strlen(s);
        printf("%-8s %zu of %zu digits: %s\\n", s, ok, len,
               len > 0 && ok == len ? "a number" : "rejected");
    }
    return 0;
}
`, stdin: '2024\n   42\n20x4\n-5\n\n', tryThis: ['Allow an optional leading `-` by skipping it before the `strspn`.', 'Change the set to `"0123456789abcdef"` to accept hex digits.'] },
      { t: 'example', id: 'functions/strspn-strpbrk-2', title: 'Find every punctuation mark', explain: '`strpbrk` returns the first character of `s` that is in `".,;!?"`. After printing it, the search continues at `p + 1`, so each mark is found once: the comma at index 5, `!` at 12, `.` at 23 and `?` at 41. When no mark is left, `strpbrk` returns `NULL` and the loop ends.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[200];
    if (fgets(s, sizeof s, stdin) == NULL)
        return 1;
    s[strcspn(s, "\\n")] = '\\0';

    int n = 0;
    for (const char *p = strpbrk(s, ".,;!?"); p != NULL; p = strpbrk(p + 1, ".,;!?")) {
        printf("'%c' at index %td\\n", *p, p - s);
        n++;
    }
    printf("%d marks\\n", n);
    return 0;
}
`, stdin: 'Hello, world! This is C. Is it fun or not?\n', tryThis: ['Use the set `"aeiou"` to find the vowels.'] },
      { t: 'example', id: 'functions/strspn-strpbrk-3', edge: true, title: 'Empty sets and empty strings', explain: 'With an empty set no character can match: `strspn` returns 0 and `strpbrk` returns `NULL`. On an empty string both stop at once: 0 and `NULL`. The last line shows that `strspn` + `strcspn` together walk a string: `abc` is 3 letters, then `123` is 3 non-letters.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[50];
    if (scanf("%49s", word) != 1)
        return 1;
    const char *letters = "abcdefghijklmnopqrstuvwxyz";

    printf("strspn(\\"%s\\", \\"\\")  = %zu\\n", word, strspn(word, ""));
    printf("strpbrk(\\"%s\\", \\"\\") is %s\\n", word, strpbrk(word, "") == NULL ? "NULL" : "not NULL");
    printf("strspn(\\"\\", letters) = %zu\\n", strspn("", letters));
    printf("strpbrk(\\"\\", letters) is %s\\n", strpbrk("", letters) == NULL ? "NULL" : "not NULL");

    size_t a = strspn(word, letters);
    size_t b = strcspn(word + a, letters);
    printf("\\"%s\\": %zu letters, then %zu non-letters\\n", word, a, b);
    return 0;
}
`, stdin: 'abc123def\n', tryThis: ['Try `123abc`: the first count is 0.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Thinking the set is a word**: `strpbrk(s, "ab")` finds `a` or `b`, not the text `ab`. For that, use `strstr`.',
        '**Accepting the empty string** as "all digits" (see the first example).',
        '**Mixing up strspn and strcspn**: `strspn` counts characters **in** the set, `strcspn` counts characters **not** in it ("c" for complement).',
        '**Not checking `strpbrk` for `NULL`** before using the result.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strcspn|strcspn]] is the complement of `strspn`; [[fn:strchr|strchr]] searches for a single character; [[fn:ctype-tests|isdigit and friends]] test one character at a time. `strtok` is built from `strspn` and `strcspn`.' },
    ],
  },
];

// ───── appended to 'Program control' (next to malloc-free) ─────
export const EXTRA_MEMORY_ITEMS: CatalogItem[] = [
  {
    slug: 'calloc',
    name: 'calloc',
    summary: 'Allocates memory for an array of n elements of a given size, with every byte set to zero, and checks the multiplication for overflow.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void *calloc(size_t n, size_t size)`'], ['Returns', 'address of a zeroed block, or `NULL`'], ['Overflow check', '`n * size` too big: `NULL`'], ['Give back with', '`free`']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:malloc-free|malloc]] returns a block full of leftover bytes. Very often you want an array that starts at zero: counters, flags, a table that is filled in later. `calloc` ("clear allocate") gives you exactly that in one call, and takes the element count and size separately so it can check that their product fits in a [[size-t]].' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`size_t n`: how many elements.',
        '`size_t size`: the size of one element, usually `sizeof *p` or `sizeof(int)` ([[sizeof]]).',
        'Return value: the address of a block of `n * size` bytes, all zero, or `NULL` if the memory is not available or `n * size` would not fit in a `size_t`. Free it with `free` like any `malloc` block.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'list', items: [
        '1. Compute `n * size` and check for overflow. If it wraps around, return `NULL` (a hand-written `malloc(n * size)` would silently ask for a tiny block instead).',
        '2. Get a block exactly as `malloc` would.',
        '3. Make every byte 0. glibc skips this step when the memory comes fresh from the operating system (Linux gives new pages already zeroed), which is why `calloc` of a large block can be as fast as `malloc`.',
      ] },
      { t: 'p', text: '"Zero" means **all bits zero**. For integer types that is the value 0. For `double` and pointers it is `0.0` and `NULL` on every common platform (IEEE 754 floats, flat addresses), although the C standard does not promise it.' },
      { t: 'example', id: 'functions/calloc-1', title: 'Counters that start at zero', explain: 'The program counts how often each letter occurs. `calloc(26, sizeof *count)` gives 26 `int` counters that are already 0, so the loop can do `count[i]++` straight away. With `malloc` the counters would start with garbage. In `hello world` the letters `l` (3 times) and `o` (2 times) are the most frequent.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

int main(void)
{
    int *count = calloc(26, sizeof *count);       /* 26 ints, all 0 */
    if (count == NULL) {
        printf("out of memory\\n");
        return 1;
    }

    int c;
    while ((c = getchar()) != EOF)
        if (isalpha(c))
            count[tolower(c) - 'a']++;

    for (int i = 0; i < 26; i++)
        if (count[i] > 0)
            printf("%c: %d\\n", 'a' + i, count[i]);

    free(count);
    return 0;
}
`, stdin: 'Hello World\n', tryThis: ['Replace `calloc(26, sizeof *count)` with `malloc(26 * sizeof *count)` and run it under valgrind: it reports use of uninitialised values, and the counts are no longer trustworthy.'] },
      { t: 'example', id: 'functions/calloc-2', edge: true, title: 'The overflow check that malloc does not have', explain: 'The program reads an element count of 2305843009213693953 (2^61 + 1) for 8-byte elements. The true size is 2^64 + 8 bytes, which does not fit in a 64-bit `size_t`: `n * 8` wraps around to just **8**. `malloc(n * 8)` therefore succeeds with an 8-byte block that the program would treat as a huge array, a classic security bug. `calloc(n, 8)` sees the overflow and returns `NULL`. (64-bit `size_t`, as on x86-64 Linux.)',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t n;
    if (scanf("%zu", &n) != 1)
        return 1;
    size_t size = 8;

    size_t wrapped = n * size;                 /* unsigned: wraps around */
    printf("n * size computed as %zu bytes\\n", wrapped);

    void *a = malloc(wrapped);
    printf("malloc(n * size): %s\\n", a != NULL ? "a block (far too small!)" : "NULL");

    void *b = calloc(n, size);
    printf("calloc(n, size):  %s\\n", b != NULL ? "a block" : "NULL (overflow detected)");

    free(a);
    free(b);
    return 0;
}
`, stdin: '2305843009213693953\n', tryThis: ['Try `1000`: both calls succeed with 8000 bytes.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Not checking for `NULL`**, exactly as with `malloc`.',
        '**Swapping the arguments** is harmless (the product is the same), but writing `calloc(n * size, 1)` throws away the overflow check.',
        '**Using it "just in case"**: zeroing a big block you are about to overwrite anyway costs time when the memory is reused rather than fresh.',
        '**Assuming `realloc` keeps the new part zeroed**: it does not. Only the original `calloc` bytes are zero.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:malloc-free|malloc, free]] for the basic recipe; `realloc` to resize the block; `memset` to zero memory you already have. See also [[calloc-realloc]] and [[memory-bugs]].' },
    ],
  },
  {
    slug: 'realloc',
    name: 'realloc',
    summary: 'Changes the size of a block from `malloc`/`calloc`, moving it if needed. On failure it returns `NULL` and the **old block is still valid**.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void *realloc(void *p, size_t size)`'], ['Returns', 'address of the resized block (maybe new), or `NULL`'], ['On failure', 'old block untouched; you must still free it'], ['`realloc(NULL, n)`', 'same as `malloc(n)`']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'A program often does not know in advance how much data will arrive: lines of a file, numbers typed by the user. The usual answer is a growing array: start small, and when it is full, make it bigger. `realloc` does the "make it bigger" step and keeps the data you already stored.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`void *p`: a block from `malloc`, `calloc` or `realloc`, or `NULL`.',
        '`size_t size`: the new size **in bytes** (not elements).',
        'Return value: the address of the block with the new size, which may be the same as `p` or a different one; or `NULL` if the memory is not available.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'list', items: [
        '1. If the block can grow (or shrink) where it is, because the memory right after it is free, glibc just changes the size recorded in its header and returns the same address.',
        '2. Otherwise it allocates a new block of the new size, copies the old contents into it (as [[fn:memcpy-memmove|memcpy]] would, up to the smaller of the two sizes), frees the old block and returns the new address.',
        '3. If no memory can be found, it returns `NULL` and **does not touch the old block**: its address and contents are still valid.',
      ] },
      { t: 'p', text: 'Bytes added by growing are **not** initialised, even if the block came from [[fn:malloc-free|calloc]]. And because the block may move, every other pointer into the old block is invalid after a successful `realloc`; only the returned address may be used ([[ownership]]).' },
      { t: 'code', code: 'int *tmp = realloc(arr, new_cap * sizeof *arr);\nif (tmp == NULL) {\n    /* arr is still valid here: use it, or free it */\n} else {\n    arr = tmp;\n    cap = new_cap;\n}', caption: 'Always receive the result in a temporary pointer. `arr = realloc(arr, ...)` loses the only address of the old block when it fails: a leak.' },
      { t: 'example', id: 'functions/realloc-1', title: 'A growing array', explain: 'The array starts with room for 2 numbers. Each time it is full, its capacity doubles: 2, 4, 8. Doubling keeps the number of `realloc` calls small: 10 numbers need only 3 resizes, and a million would need about 20. The data already stored survives every resize, as the final sum (55) and list show.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t cap = 2, len = 0;
    int *arr = malloc(cap * sizeof *arr);
    if (arr == NULL)
        return 1;

    int x;
    while (scanf("%d", &x) == 1) {
        if (len == cap) {
            size_t new_cap = cap * 2;
            int *tmp = realloc(arr, new_cap * sizeof *arr);
            if (tmp == NULL) {                       /* arr is still valid */
                printf("out of memory, keeping %zu values\\n", len);
                break;
            }
            printf("grow: %zu -> %zu\\n", cap, new_cap);
            arr = tmp;
            cap = new_cap;
        }
        arr[len++] = x;
    }

    long sum = 0;
    printf("values:");
    for (size_t i = 0; i < len; i++) {
        printf(" %d", arr[i]);
        sum += arr[i];
    }
    printf("\\n%zu values, sum %ld, capacity %zu\\n", len, sum, cap);
    free(arr);
    return 0;
}
`, stdin: '1 2 3 4 5 6 7 8 9 10\n', tryThis: ['Grow by `cap + 1` instead of `cap * 2` and count the resizes.', 'Start with `cap = 0` and `arr = NULL` (no `malloc`), and grow to `cap ? cap * 2 : 2`: the first `realloc(NULL, ...)` acts like `malloc`.'] },
      { t: 'example', id: 'functions/realloc-2', edge: true, title: 'When realloc fails, the old block survives', explain: 'The block holds 10, 20, 30, 40. The program then asks to grow it to the number of bytes read from the input, 10^18, which no x86-64 process can have. `realloc` returns `NULL`, `tmp` stays `NULL`, and `arr` still points to the unchanged data, which is printed and then freed. Shrinking to 2 elements succeeds and keeps the first two values. Had the code written `arr = realloc(arr, ...)`, the failure would have overwritten `arr` with `NULL` and leaked the block.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t huge;
    if (scanf("%zu", &huge) != 1)
        return 1;

    int *arr = malloc(4 * sizeof *arr);
    if (arr == NULL)
        return 1;
    for (int i = 0; i < 4; i++)
        arr[i] = (i + 1) * 10;

    int *tmp = realloc(arr, huge);
    if (tmp == NULL)
        printf("grow to %zu bytes: NULL, old block kept\\n", huge);
    else
        arr = tmp;
    printf("still: %d %d %d %d\\n", arr[0], arr[1], arr[2], arr[3]);

    tmp = realloc(arr, 2 * sizeof *arr);       /* shrink */
    if (tmp != NULL)
        arr = tmp;
    printf("after shrinking to 2: %d %d\\n", arr[0], arr[1]);

    free(arr);
    return 0;
}
`, stdin: '1000000000000000000\n', tryThis: ['Use `64` as the size: the grow succeeds and the four values are still there.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**`p = realloc(p, n)`**: on failure the old address is lost and the block leaks.',
        '**Keeping old pointers**: after a successful `realloc`, any saved `&arr[3]` may point into freed memory.',
        '**Forgetting `* sizeof`**: `realloc(arr, new_cap)` asks for `new_cap` **bytes**, not elements.',
        '**`realloc(p, 0)`**: in C17 it is implementation-defined whether it frees `p` and returns `NULL` or returns a small block (C23 makes it undefined). Call `free` instead.',
        '**Passing an address that did not come from malloc**, such as an array: undefined behaviour.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:malloc-free|malloc, free]] create and release the block; `calloc` creates a zeroed one; [[fn:memcpy-memmove|memcpy]] is the copy `realloc` does when the block moves. See also [[calloc-realloc]], [[ownership]] and [[memory-bugs]].' },
    ],
  },
  {
    slug: 'memset',
    name: 'memset',
    summary: 'Sets n bytes of memory to one byte value. Ideal for zeroing, but it works on **bytes**, not on ints or other larger types.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`void *memset(void *p, int c, size_t n)`'], ['Returns', '`p`'], ['Value written', '`(unsigned char)c` into every byte'], ['Counts', 'bytes, not elements']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Resetting a buffer, clearing a struct before filling it in, or drawing a line of `-` characters all mean writing the same byte many times. `memset` ("memory set") does that, much faster than a hand-written loop.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`void *p`: where to start writing; any kind of object ([[void-pointers]]).',
        '`int c`: the value. It is converted to `unsigned char`, so only the low 8 bits are used: 0–255, `\'-\'`, or `-1` (which becomes 255, all bits set).',
        '`size_t n`: how many **bytes** to write. For an array in scope, `sizeof arr` is its size in bytes.',
        'Return value: `p`.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: '`memset` stores the same byte n times. glibc first copies the byte into every position of a 16- or 32-byte vector register, then writes 16 or 32 bytes per instruction; very large blocks use special store instructions that bypass the cache. The meaning is the same as this loop:' },
      { t: 'code', code: 'unsigned char *b = p;\nfor (size_t i = 0; i < n; i++)\n    b[i] = (unsigned char)c;' },
      { t: 'p', text: 'Because it fills **bytes**, the result for larger types is the byte pattern repeated. An `int` is 4 bytes on x86-64, so:' },
      { t: 'table', head: ['Call', 'Each byte', 'Each `int`'], rows: [
        ['`memset(a, 0, sizeof a)`', '`0x00`', '`0x00000000` = **0**'],
        ['`memset(a, -1, sizeof a)`', '`0xFF`', '`0xFFFFFFFF` = **-1** ([[twos-complement]])'],
        ['`memset(a, 1, sizeof a)`', '`0x01`', '`0x01010101` = **16843009**, not 1'],
      ] },
      { t: 'example', id: 'functions/memset-1', title: 'Bars and a reset', explain: 'For each number, `memset` fills that many bytes of `bar` with `#`, and the next line adds the `\\0` that `memset` does not write. Values above 30 are capped so they fit the 31-byte array. At the end, `memset(bar, 0, sizeof bar)` clears the whole array in one call, so its length is 0.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char bar[31];
    int n;
    while (scanf("%d", &n) == 1) {
        if (n < 0) n = 0;
        if (n > 30) n = 30;
        memset(bar, '#', (size_t)n);     /* n bytes of '#' */
        bar[n] = '\\0';                   /* memset does not terminate */
        printf("%3d |%s\\n", n, bar);
    }
    memset(bar, 0, sizeof bar);           /* whole array to zero */
    printf("after reset: strlen = %zu\\n", strlen(bar));
    return 0;
}
`, stdin: '5\n12\n3\n40\n', tryThis: ['Fill with `\'=\'` instead of `\'#\'`.'] },
      { t: 'example', id: 'functions/memset-2', edge: true, title: 'memset works on bytes, not ints', explain: 'Each call fills all 16 bytes of a 4-`int` array with one byte. With 0 every int is 0, and with -1 (byte `0xFF`) every int is -1. With 1, every **byte** is 1, so each int is `0x01010101` = 16843009. To set ints to 1, use a loop. (4-byte `int`, as on x86-64.)',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int a[4];
    int c;
    while (scanf("%d", &c) == 1) {
        memset(a, c, sizeof a);
        printf("memset(a, %2d, %zu): a[0] = %d (0x%08X)\\n",
               c, sizeof a, a[0], (unsigned)a[0]);
    }
    return 0;
}
`, stdin: '0\n-1\n1\n', tryThis: ['Try `255` and `256`: only the low 8 bits count, so 256 behaves like 0.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Expecting element values**: `memset(arr, 1, ...)` does not give ints equal to 1 (see above). Only 0 and -1 work that way for ints.',
        '**`sizeof` of a pointer**: inside a function that received `int *a`, `sizeof a` is 8 (the pointer), not the array size. Pass the element count and use `n * sizeof *a`.',
        '**Swapping the last two arguments**: `memset(p, sizeof buf, 0)` writes nothing. gcc warns about this with `-Wall`.',
        '**Clearing secrets before `free`**: the compiler may remove a `memset` whose result is never read. C23 adds `memset_explicit`; on glibc, `explicit_bzero` exists for this.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '`calloc` allocates memory that is already zero; [[fn:memcpy-memmove|memcpy]] copies bytes instead of repeating one; `= {0}` zeroes an array or struct when it is defined ([[initialization]]).' },
    ],
  },
  {
    slug: 'memcmp',
    name: 'memcmp',
    summary: 'Compares the first n bytes of two memory areas: 0 if they are identical, otherwise the sign of the first differing byte. Does not stop at `\\0`.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`int memcmp(const void *a, const void *b, size_t n)`'], ['Returns', '< 0, 0 or > 0'], ['Compares', 'bytes as `unsigned char`'], ['Stops at `\\0`', 'no: always n bytes (unless a difference is found)']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:strcmp|strcmp]] works on strings and stops at the first `\\0`. A lot of data is not text: a network address, the first bytes of a file (its "magic number"), an array of `int`s, a hash. `memcmp` ("memory compare") compares exactly n bytes, whatever they contain.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`a`, `b`: the two areas; any object types ([[void-pointers]]). Both must have at least n readable bytes.',
        '`size_t n`: the number of bytes to compare.',
        'Return value: 0 if all n bytes are equal. Otherwise the sign tells which area has the smaller byte at the first difference, comparing bytes as `unsigned char` (0–255). Only the sign is promised.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: 'Byte by byte in principle; glibc compares 16 or 32 bytes at once with vector instructions, then finds the first differing byte inside the chunk. Compared with `strcmp`, the one rule that changes is the stop condition:' },
      { t: 'table', head: ['Bytes of a', 'Bytes of b', '`strcmp`', '`memcmp(a, b, 4)`'], rows: [
        ['`a b \\0 x`', '`a b \\0 y`', '0: stops at the `\\0`', 'negative: `x` (120) < `y` (121)'],
        ['`0x80 ...`', '`0x01 ...`', '', 'positive: 128 > 1 as unsigned'],
      ] },
      { t: 'example', id: 'functions/memcmp-1', title: 'Recognise a file type by its first bytes', explain: 'Many file formats start with fixed "magic" bytes: PDF files with `%PDF`, GIF images with `GIF8`, scripts with `#!`. The program compares only that many bytes with `memcmp`, after checking that the line is long enough so it never reads past the text. `hello` matches nothing.',
        code: `#include <stdio.h>
#include <string.h>

struct magic { const char *bytes; size_t n; const char *type; };

int main(void)
{
    const struct magic known[] = {
        { "%PDF", 4, "PDF document" },
        { "GIF8", 4, "GIF image" },
        { "#!",   2, "script" },
    };
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        size_t len = strlen(line);
        const char *type = "unknown";
        for (size_t i = 0; i < sizeof known / sizeof known[0]; i++)
            if (len >= known[i].n && memcmp(line, known[i].bytes, known[i].n) == 0) {
                type = known[i].type;
                break;
            }
        printf("%-14s -> %s\\n", line, type);
    }
    return 0;
}
`, stdin: '%PDF-1.7\nGIF89a\n#!/bin/sh\nhello\n', tryThis: ['Add `{ "PK", 2, "zip archive" }`.'] },
      { t: 'example', id: 'functions/memcmp-2', edge: true, title: 'Zero bytes, high bytes and struct padding', explain: 'Only signs are printed. `strcmp` says the two buffers are equal because it stops at the `\\0`; `memcmp` compares all 4 bytes and finds `x` < `y`. The byte 0x80 is larger than 0x01 because bytes are compared as unsigned. Last, two structs with the **same member values** compare unequal: on x86-64 a `struct { char c; int i; }` has 3 padding bytes after `c` ([[struct-padding]]), and here they were filled differently. Compare structs member by member, not with `memcmp`.',
        code: `#include <stdio.h>
#include <string.h>

struct rec { char c; int i; };

static int sign(int r) { return (r > 0) - (r < 0); }

int main(void)
{
    char a[4] = { 'a', 'b', '\\0', 'x' };
    char b[4] = { 'a', 'b', '\\0', 'y' };
    printf("strcmp(a, b)    : %+d\\n", sign(strcmp(a, b)));
    printf("memcmp(a, b, 4) : %+d\\n", sign(memcmp(a, b, 4)));

    unsigned char hi[1] = { 0x80 }, lo[1] = { 0x01 };
    printf("memcmp(0x80, 0x01): %+d\\n", sign(memcmp(hi, lo, 1)));

    struct rec r1, r2;
    memset(&r1, 0x00, sizeof r1);             /* padding = 0x00 */
    memset(&r2, 0xFF, sizeof r2);             /* padding = 0xFF */
    r1.c = r2.c = 'k';
    r1.i = r2.i = 7;
    printf("sizeof(struct rec) = %zu\\n", sizeof r1);
    printf("members equal: %s, memcmp: %+d\\n",
           r1.c == r2.c && r1.i == r2.i ? "yes" : "no", sign(memcmp(&r1, &r2, sizeof r1)));
    return 0;
}
`, tryThis: ['Fill both structs with `0x00`: `memcmp` now says 0, but only because of the `memset`.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Comparing structs** with `memcmp`: padding bytes can differ even when every member is equal.',
        '**Comparing strings** with `memcmp(a, b, sizeof a)`: bytes after the `\\0` are leftovers and may differ.',
        '**Reading past the end**: both areas must really have n bytes.',
        '**Testing for -1 or 1**: only the sign is promised.',
        '**Comparing secrets** (passwords, tokens): `memcmp` stops at the first difference, so its running time leaks how many bytes matched. Security code uses a constant-time comparison.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strcmp|strcmp]] and `strncmp` compare strings and stop at `\\0`; [[fn:memcpy-memmove|memcpy]] copies raw bytes; `memchr` searches them. See also [[struct-padding]].' },
    ],
  },
  {
    slug: 'memchr',
    name: 'memchr',
    summary: 'Searches the first n bytes of a memory area for a byte value and returns its address, or `NULL`. Does not stop at `\\0`.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`void *memchr(const void *p, int c, size_t n)`'], ['Returns', 'address of the first match, or `NULL`'], ['Value searched', '`(unsigned char)c`'], ['Stops at `\\0`', 'no: only at the match or after n bytes']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:strchr|strchr]] needs a string: it stops at the first `\\0`. Data read with `fread` or received from a network is not a string: it has a length, may contain zero bytes, and usually has no terminator. `memchr` ("memory character") searches exactly n bytes, so it works on any buffer.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`const void *p`: start of the area ([[void-pointers]]).',
        '`int c`: the byte value to find, converted to `unsigned char`.',
        '`size_t n`: how many bytes to search. `memchr` never reads beyond them.',
        'Return value: a `void *` to the first matching byte, or `NULL`. Assign it to a `char *` or `unsigned char *` to do arithmetic: `(char *)hit - buf` is the index.',
      ] },
      { t: 'sub', text: 'How it works inside' },
      { t: 'p', text: 'Byte by byte in principle: compare `p[i]` with `c` for i = 0 to n - 1. glibc compares 16 or 32 bytes at once with vector instructions. Because it knows the length in advance, `memchr` never has to look for a terminator, so it is often faster than `strchr` on the same data.' },
      { t: 'table', head: ['Data (5 bytes)', 'Search for', '`strchr`', '`memchr(data, c, 5)`'], rows: [
        ['`a b \\0 c d`', '`c`', '`NULL` (stops at index 2)', 'index **3**'],
        ['`a b \\0 c d`', '`\\0`', 'index 2', 'index 2'],
        ['`a b \\0 c d`', '`z`', '`NULL`', '`NULL`'],
      ] },
      { t: 'example', id: 'functions/memchr-1', title: 'Find lines in a block read with fread', explain: '`fread` fills the buffer with raw bytes and returns how many it read (18 here); there is no `\\0`. `memchr` finds each `\\n` within the bytes that remain, and `%.*s` prints exactly the bytes of that line. Two newlines in a row give an empty line 3. The last line, `three`, has no newline: `memchr` returns `NULL` and the rest of the buffer is printed as the final line.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[256];
    size_t len = fread(buf, 1, sizeof buf, stdin);    /* raw bytes, no '\\0' */
    printf("read %zu bytes\\n", len);

    const char *p = buf, *end = buf + len;
    int n = 0;
    while (p < end) {
        const char *nl = memchr(p, '\\n', (size_t)(end - p));
        size_t line_len = nl != NULL ? (size_t)(nl - p) : (size_t)(end - p);
        printf("line %d (%zu bytes): %.*s\\n", ++n, line_len, (int)line_len, p);
        p += line_len + (nl != NULL);
    }
    return 0;
}
`, stdin: 'one\ntwo two\n\nthree', tryThis: ['Add a newline after `three`: the count stays at 4 lines.'] },
      { t: 'example', id: 'functions/memchr-2', edge: true, title: 'Past the zero byte', explain: 'The 5-byte array contains a zero at index 2. `strchr` treats that zero as the end of the string and cannot see `c` at index 3; `memchr` searches all 5 bytes and finds it. Searching for 0 finds index 2 with both. Because `c` is converted to `unsigned char`, searching for `\'c\' + 256` (355) looks for the byte 99 and finds the same `c`.',
        code: `#include <stdio.h>
#include <string.h>

static void report(const char *what, const char *data, const void *hit)
{
    if (hit == NULL)
        printf("%-22s NULL\\n", what);
    else
        printf("%-22s index %td\\n", what, (const char *)hit - data);
}

int main(void)
{
    char data[5] = { 'a', 'b', '\\0', 'c', 'd' };
    report("strchr(data, 'c')", data, strchr(data, 'c'));
    report("memchr(data, 'c', 5)", data, memchr(data, 'c', sizeof data));
    report("memchr(data, 0, 5)", data, memchr(data, 0, sizeof data));
    report("memchr(data, 'c', 3)", data, memchr(data, 'c', 3));
    report("memchr(data, 355, 5)", data, memchr(data, 'c' + 256, sizeof data));
    return 0;
}
`, tryThis: ['Search for `\'d\'` with n = 4: the `d` at index 4 is outside the range.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using `strchr` on binary data**: it stops at the first zero byte and misses everything after it.',
        '**Passing too large an n**, such as the buffer size instead of the number of bytes actually read: the leftover bytes after the data may contain a false match.',
        '**Pointer arithmetic on the `void *` result**: convert it to `char *` first; arithmetic on `void *` is a GNU extension, not standard C.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strchr|strchr]] is the string version; `memcmp` compares raw bytes; [[fn:memcpy-memmove|memcpy]] copies them. See also [[binary-files]].' },
    ],
  },
];

// ───── appended to 'Text to numbers' ─────
export const EXTRA_CONVERSION_ITEMS: CatalogItem[] = [
  {
    slug: 'strtoul-strtoll-strtoull',
    name: 'strtoul, strtoll, strtoull',
    summary: 'The `strtol` family for other integer types: `unsigned long`, `long long` and `unsigned long long`, with the same end pointer and `ERANGE` reporting.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`unsigned long strtoul(const char *s, char **end, int base)`'], ['Returns', 'the value; on overflow the type\'s maximum and `errno = ERANGE`'], ['Base', '2–36, or 0 = from the prefix'], ['Surprise', '`strtoul("-1")` = `ULONG_MAX`, no error']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:strtol-strtod|strtol]] returns a `long`. Some values need a different type: sizes, counts, IDs and bit masks are naturally unsigned, and 64-bit values must be `long long` on systems where `long` is only 32 bits (64-bit Windows). The family covers every combination:' },
      { t: 'table', head: ['Function', 'Returns', 'Overflow value', 'Max on x86-64 Linux'], rows: [
        ['`strtol`', '`long`', '`LONG_MAX` / `LONG_MIN`', '9223372036854775807'],
        ['`strtoul`', '`unsigned long`', '`ULONG_MAX`', '18446744073709551615'],
        ['`strtoll` (C99)', '`long long`', '`LLONG_MAX` / `LLONG_MIN`', '9223372036854775807'],
        ['`strtoull` (C99)', '`unsigned long long`', '`ULLONG_MAX`', '18446744073709551615'],
      ] },
      { t: 'p', text: 'On 64-bit Linux `long` and `long long` are both 8 bytes, so `strtoul` and `strtoull` give the same results there. Use the `ll` versions when you need 64 bits on every platform. The limits are in [[hdr:limits-h]].' },
      { t: 'sub', text: 'The prototypes' },
      { t: 'code', code: 'unsigned long      strtoul (const char *s, char **end, int base);\nlong long          strtoll (const char *s, char **end, int base);\nunsigned long long strtoull(const char *s, char **end, int base);' },
      { t: 'p', text: 'The parameters mean exactly what they mean for [[fn:strtol-strtod|strtol]]: `end` receives the position where parsing stopped (`end == s` means no digits), and `base` is 2 to 36, or 0 to decide from a `0x` (hex) or `0` (octal) prefix.' },
      { t: 'sub', text: 'How they parse' },
      { t: 'list', items: [
        '1. Skip leading whitespace, read an optional `+` or `-`, and in base 16 or 0 skip a `0x` prefix.',
        '2. Read digits: value = value × base + digit.',
        '3. If the value does not fit, keep reading digits, return the overflow value from the table and set `errno` to `ERANGE` ([[hdr:errno-h]]).',
        '4. **Unsigned versions only**: if there was a `-`, the result is the value negated **in the unsigned type**. So `"-1"` gives `ULONG_MAX`, and `"-5"` gives `ULONG_MAX - 4`, with no error ([[unsigned-wraparound]]). To reject negative input, check for a `-` yourself.',
      ] },
      { t: 'example', id: 'functions/strtoul-strtoll-strtoull-1', title: 'Parse an unsigned 64-bit value safely', explain: 'Base 0 accepts decimal, `0x` hex and `0` octal, so `0x1F` is 31 and `010` is **8**. `18446744073709551615` is the largest value that fits; one more gives `ERANGE`. `-1` would be silently accepted as 18446744073709551615, so the program rejects any `-` before calling. `12abc` has trailing junk and `abc` has no digits at all.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    char s[100];
    while (scanf("%99s", s) == 1) {
        if (strchr(s, '-') != NULL) {
            printf("%-22s rejected: negative\\n", s);
            continue;
        }
        char *end;
        errno = 0;
        unsigned long long v = strtoull(s, &end, 0);
        if (end == s)
            printf("%-22s rejected: no digits\\n", s);
        else if (errno == ERANGE)
            printf("%-22s rejected: out of range\\n", s);
        else if (*end != '\\0')
            printf("%-22s rejected: junk \\"%s\\"\\n", s, end);
        else
            printf("%-22s ok: %llu\\n", s, v);
    }
    return 0;
}
`, stdin: '42\n0x1F\n010\n18446744073709551615\n18446744073709551616\n-1\n12abc\nabc\n', tryThis: ['Change the base from 0 to 10: `010` becomes 10 and `0x1F` stops at `x`.'] },
      { t: 'example', id: 'functions/strtoul-strtoll-strtoull-2', edge: true, title: 'Negative numbers and the edges of long long', explain: '`strtoul("-1")` returns 18446744073709551615 and leaves `errno` at 0: it is not an error to the function. `strtoll` handles the sign properly. Its range ends at 9223372036854775807; one more returns `LLONG_MAX` with `ERANGE`, and one below `LLONG_MIN` returns `LLONG_MIN` with `ERANGE`. `strtoul` reports no error for `-9223372036854775809` either: it negates 9223372036854775809 in the unsigned type and gets 9223372036854775807. (64-bit `long` and `long long`, as on x86-64 Linux.)',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

int main(void)
{
    char s[100];
    while (scanf("%99s", s) == 1) {
        errno = 0;
        unsigned long u = strtoul(s, NULL, 10);
        int e1 = errno;
        errno = 0;
        long long ll = strtoll(s, NULL, 10);
        int e2 = errno;
        printf("%-21s strtoul %20lu%s\\n", s, u, e1 == ERANGE ? " ERANGE" : "");
        printf("%-21s strtoll %20lld%s\\n", "", ll, e2 == ERANGE ? " ERANGE" : "");
    }
    return 0;
}
`, stdin: '-1\n9223372036854775807\n9223372036854775808\n-9223372036854775809\n', tryThis: ['Try `-0`: both give 0.'] },
      { t: 'example', id: 'functions/strtoul-strtoll-strtoull-3', title: 'Different bases', explain: 'The same function reads binary, octal, hex and even base 36 (digits `0`–`9` then `a`–`z`). `ff` in base 16 is 255; `0xff` is also accepted in base 16 because the prefix is optional there. `1011` in base 2 is 11. In base 8, `19` stops at the `9`, which is not an octal digit: the value is 1 and `end` points at `9`. `zz` in base 36 is 35 × 36 + 35 = 1295.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    char s[100];
    int base;
    while (scanf("%99s %d", s, &base) == 2) {
        char *end;
        unsigned long v = strtoul(s, &end, base);
        printf("\\"%s\\" in base %2d = %lu, stopped at \\"%s\\"\\n", s, base, v, end);
    }
    return 0;
}
`, stdin: 'ff 16\n0xff 16\n1011 2\n19 8\nzz 36\n', tryThis: ['Try `777 8` (Unix file permissions).'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Assuming the unsigned versions reject `-`**: they wrap it around instead.',
        '**Not setting `errno = 0` before the call**: an old `ERANGE` from somewhere else looks like a new error.',
        '**Storing the result in a smaller type**: `unsigned int x = strtoul(...)` silently cuts a 64-bit value to 32 bits. Check against `UINT_MAX` first.',
        '**Base 0 with leading zeros**: `"08"` reads only `0` because 8 is not an octal digit.',
        '**Printing with the wrong specifier**: `%lu` for `unsigned long`, `%lld` / `%llu` for the long long types ([[fmt:ld-lld]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strtol-strtod|strtol, strtod]] for the signed `long` and `double` versions; [[fn:atoi-atof|atoi]] for the no-checks shortcut; `strtof` for `float`. See also [[input-validation]].' },
    ],
  },
  {
    slug: 'strtof',
    name: 'strtof',
    summary: 'Converts text to a `float`, reporting where parsing stopped and whether the value was too large or too small for a `float`.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`float strtof(const char *s, char **end)`'], ['Returns', 'the value, rounded to `float`'], ['Errors', 'overflow: `±HUGE_VALF` + `ERANGE`; underflow: tiny or 0 + `ERANGE`'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:strtol-strtod|strtod]] returns a `double`. When the result is stored in a `float`, as in graphics, audio or sensor data where memory matters, `strtof` parses directly to `float`. It rounds the decimal text once, straight to the nearest `float`, and reports overflow against the much smaller `float` range (about 3.4 × 10^38 instead of 1.8 × 10^308). Long double has `strtold`.' },
      { t: 'sub', text: 'The prototype' },
      { t: 'list', items: [
        '`const char *s`: the text.',
        '`char **end`: receives the position after the last character used, as for `strtod`; pass `NULL` if you do not need it. There is no base: decimal and hex floats are both recognised automatically.',
        'Return value: the nearest `float` to the number written ([[ieee754]]).',
      ] },
      { t: 'sub', text: 'What it accepts' },
      { t: 'table', head: ['Text', 'Result', 'Note'], rows: [
        ['`  -2.5e-3`', '-0.0025', 'leading spaces, sign, exponent'],
        ['`.5`', '0.5', 'no digit before the point is fine'],
        ['`0x1.8p1`', '3', 'hex float: 1.5 × 2^1'],
        ['`inf`, `INFINITY`, `nan`', 'infinity, NaN', 'case does not matter ([[inf-nan]])'],
        ['`1,5`', '1', 'stops at `,`: the decimal point is `.` in the default "C" locale'],
        ['`abc`', '0', '`end == s`: nothing converted'],
      ] },
      { t: 'sub', text: 'Range errors' },
      { t: 'list', items: [
        '**Overflow**: the value is larger than `FLT_MAX` (about 3.4e38, from [[hdr:float-h]]): returns `HUGE_VALF` (infinity) with the right sign and sets `errno = ERANGE`.',
        '**Underflow**: the value is smaller than the smallest normal `float` (about 1.2e-38): returns a tiny or zero value; glibc sets `ERANGE` (the standard allows it to).',
        'As with all `strto` functions, set `errno = 0` before the call.',
      ] },
      { t: 'example', id: 'functions/strtof-1', title: 'Parse floats and see their precision', explain: 'Each value is printed with 9 significant digits, enough to show the exact `float`. `0.1` cannot be stored exactly and becomes 0.100000001 ([[float-precision]]); the long π becomes 3.14159274, because a `float` has only about 7 correct digits. `16777217` becomes 16777216: above 2^24 not every integer fits. `1e39` is too big for a `float` and gives `inf` with `ERANGE`, although it would fit in a `double`. `1e-50` underflows to 0, also with `ERANGE` on glibc. `12.5kg` reads 12.5 and stops at `k`.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

int main(void)
{
    char s[100];
    while (scanf("%99s", s) == 1) {
        char *end;
        errno = 0;
        float f = strtof(s, &end);
        if (end == s) {
            printf("%-18s not a number\\n", s);
            continue;
        }
        printf("%-18s %.9g%s%s%s\\n", s, f,
               errno == ERANGE ? "  ERANGE" : "",
               *end != '\\0' ? "  stopped at " : "", end);
    }
    return 0;
}
`, stdin: '0.1\n3.14159265358979\n16777217\n1e39\n1e-50\n12.5kg\nabc\n', tryThis: ['Change `strtof` to `strtod` and `float` to `double`: `1e39` is fine now.'] },
      { t: 'example', id: 'functions/strtof-2', edge: true, title: 'Unusual inputs', explain: 'Leading blanks are skipped, so `  -2.5e-3` works. `.5` needs no leading digit. `0x1.8p1` is a hex float: 1.8 in hex is 1.5, times 2^1 = 3. `INF` and `nan` give the special values (`%g` prints them in lower case). `1,5` stops at the comma and gives 1. `-0` gives negative zero, which `%g` prints as `-0`.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *end;
        float f = strtof(line, &end);
        printf("[%s] -> %g, used %td chars, rest \\"%s\\"\\n", line, f, end - line, end);
    }
    return 0;
}
`, stdin: '  -2.5e-3\n.5\n0x1.8p1\nINF\nnan\n1,5\n-0\n', tryThis: ['Try `1e`: the `e` without digits is not used, so the value is 1 and the rest is `e`.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Expecting more precision than a `float` has**: about 7 significant decimal digits. Use `strtod` and `double` unless memory really matters.',
        '**Comparing parsed floats with `==`**: `strtof("0.1") == 0.1` is false, because `0.1` is a `double` constant ([[float-comparison]]).',
        '**Forgetting the range is smaller**: values that are fine as `double` (1e39, 1e-50) are range errors for `float`.',
        '**Using `%f` to print tiny values**: `%f` shows `0.000000` for 1e-10; use `%g` or `%e`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strtol-strtod|strtol, strtod]] for the `long` and `double` versions; [[fn:atoi-atof|atof]] for the version without error reporting; [[fn:isnan|isnan]] to test for NaN; [[fmt:g|%g]] to print the result.' },
    ],
  },
];

// ───── appended to 'Program control' ─────
export const EXTRA_ERROR_ITEMS: CatalogItem[] = [
  {
    slug: 'perror-strerror',
    name: 'perror, strerror',
    summary: 'Turn the error code in `errno` into a readable message: `perror` prints it to `stderr`, `strerror` returns it as a string.',
    facts: [['Headers', '`perror`: [[hdr:stdio-h]], `strerror`: [[hdr:string-h]]'], ['Signatures', '`void perror(const char *s)`, `char *strerror(int err)`'], ['perror prints', '`s: message\\n` to `stderr`'], ['strerror returns', 'a string you must not modify'], ['Messages', 'implementation-defined (shown: glibc, English)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'When a library function fails, it stores a number in `errno` ([[hdr:errno-h]]) saying why: the file does not exist, permission was denied, a value was out of range. `2` means nothing to a user; "No such file or directory" does. These two functions translate the number into text ([[errno-perror]]).' },
      { t: 'sub', text: 'The prototypes' },
      { t: 'list', items: [
        '`void perror(const char *s)`: prints `s`, a colon, a space, the message for the **current** `errno` and a newline, all to `stderr` ([[standard-streams]]). If `s` is `NULL` or `""`, only the message is printed.',
        '`char *strerror(int err)`: returns the message for any error number you pass. The string belongs to the library: do not modify it, and do not expect it to stay the same after the next `strerror` call (it may reuse a buffer, and it is not guaranteed thread-safe).',
      ] },
      { t: 'sub', text: 'How they work inside' },
      { t: 'p', text: 'glibc keeps a table indexed by error number. `strerror(2)` looks up entry 2, `"No such file or directory"`, translated if a locale is active. For a number with no entry it builds `"Unknown error N"` in a buffer. `perror` simply does the equivalent of:' },
      { t: 'code', code: 'fprintf(stderr, "%s: %s\\n", s, strerror(errno));', caption: 'perror(s) for a non-empty s.' },
      { t: 'p', text: 'The C standard defines only three error macros, `EDOM`, `ERANGE` and `EILSEQ`; POSIX adds many more, such as `ENOENT` and `EACCES`. The numbers and texts below are those of glibc on Linux.' },
      { t: 'table', head: ['Macro', 'Linux value', 'glibc message', 'Typical cause'], rows: [
        ['`ENOENT`', '2', 'No such file or directory', '`fopen` of a missing file'],
        ['`EACCES`', '13', 'Permission denied', 'no read/write permission'],
        ['`EISDIR`', '21', 'Is a directory', 'opening a folder for writing'],
        ['`EDOM`', '33', 'Numerical argument out of domain', '`sqrt(-1)`'],
        ['`ERANGE`', '34', 'Numerical result out of range', '`strtol` overflow'],
        ['`EILSEQ`', '84', 'Invalid or incomplete multibyte or wide character', 'bad UTF-8 in conversions'],
      ] },
      { t: 'sub', text: 'Read errno right away' },
      { t: 'p', text: '`errno` is only meaningful **immediately after a call that reported failure** (for example `fopen` returned `NULL`). Any later library call, even a `printf`, may change it, and successful calls never reset it to 0. Copy it into a variable before doing anything else.' },
      { t: 'example', id: 'functions/perror-strerror-1', title: 'Why did fopen fail?', explain: 'The program tries three opens that fail on Linux: reading a file that does not exist, writing into a folder that does not exist, and opening the current directory `.` for writing. Each time it saves `errno` at once, then prints the number and `strerror`\'s message. The `perror` line goes to **stderr**, so it is not part of the captured output here; in a terminal you would see `open for reading: No such file or directory` and so on. Numbers and messages are those of glibc/Linux.',
        code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

static void try_open(const char *path, const char *mode, const char *what)
{
    FILE *f = fopen(path, mode);
    if (f == NULL) {
        int err = errno;                    /* save it before anything else */
        perror(what);                       /* goes to stderr */
        printf("%-20s errno %2d: %s\\n", what, err, strerror(err));
        return;
    }
    printf("%-20s ok\\n", what);
    fclose(f);
}

int main(void)
{
    try_open("no-such-file-7f3a.txt", "r", "open for reading");
    try_open("no-such-dir-7f3a/out.txt", "w", "create in a folder");
    try_open(".", "w", "write a directory");
    return 0;
}
`, tryThis: ['Run it in a terminal to see the `perror` lines on stderr.', 'Add `try_open("/etc/shadow", "r", ...)`: as a normal user it fails with `Permission denied` (13).'] },
      { t: 'example', id: 'functions/perror-strerror-2', title: 'The standard C error codes', explain: '`sqrt` of a negative number from the input returns NaN (glibc prints it as `-nan`) and sets `errno` to `EDOM` (33 on Linux), and `strtol` of a 25-digit number sets `ERANGE` (34). The loop then prints glibc\'s messages for the three codes that standard C itself defines, plus 0 (`Success`) and an unused number, for which glibc builds `Unknown error 9999`.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <math.h>

int main(void)
{
    double x;
    char big[64];
    if (scanf("%lf %63s", &x, big) != 2)
        return 1;

    errno = 0;
    double r = sqrt(x);
    printf("sqrt(%g) = %g, errno %d: %s\\n", x, r, errno, strerror(errno));

    errno = 0;
    long v = strtol(big, NULL, 10);
    printf("strtol -> %ld, errno %d: %s\\n", v, errno, strerror(errno));

    const int codes[] = { 0, EDOM, ERANGE, EILSEQ, 9999 };
    for (size_t i = 0; i < sizeof codes / sizeof codes[0]; i++)
        printf("%5d: %s\\n", codes[i], strerror(codes[i]));
    return 0;
}
`, stdin: '-1\n1234567890123456789012345\n', tryThis: ['Use `4` and `42` as input: no error, and `errno` stays 0 (`Success`).'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Calling `perror` when nothing failed**: `errno` may hold an old, unrelated value. Only use it after a function reported failure.',
        '**Calling another function first**: `printf("failed\\n"); perror("x");` may report the wrong error, because `printf` can change `errno`.',
        '**Checking `errno` instead of the return value**: test `f == NULL` (or the documented error return) first; `errno` only says **why**.',
        '**Modifying or keeping the `strerror` string**: copy it if you need it later.',
        '**Writing `perror("Error: ")`**: `perror` adds the colon and space itself, giving `Error: : ...`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fprintf|fprintf]] to `stderr` for messages of your own; [[fn:exit-atexit|exit]] to stop with a failure status after reporting. See also [[errno-perror]], [[file-errors]] and [[fopen-fclose]].' },
    ],
  },
  {
    slug: 'abort',
    name: 'abort',
    summary: 'Ends the program at once, abnormally, by raising `SIGABRT`. No `atexit` handlers run, and on glibc buffered output is not flushed.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`_Noreturn void abort(void)`'], ['Returns', 'never'], ['Raises', '`SIGABRT`'], ['Skips', '`atexit` handlers; flushing is implementation-defined (glibc: no)']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:exit-atexit|exit]] is for a program that has decided to stop: it runs clean-up handlers and saves buffered output. `abort` is for a program that has discovered it is **broken**: an "impossible" state, a corrupted data structure, a failed [[fn:assert|assert]]. Running more code might make things worse, so `abort` stops right there and lets the system record what happened: on Linux the shell prints `Aborted` and, if enabled, a core dump is written for the debugger ([[gdb-basics]]).' },
      { t: 'sub', text: 'What abort does' },
      { t: 'list', items: [
        '1. Raises the signal `SIGABRT` (as `raise(SIGABRT)` from `<signal.h>` would).',
        '2. If no handler catches it, or the handler returns, the process is terminated by the signal. glibc makes sure of this even if a handler returns.',
        '3. **Not done**: functions registered with `atexit` are not called. Whether stdio buffers are flushed and open files closed is implementation-defined; glibc (since 2.27) does **not** flush them, so text still waiting in a buffer is lost.',
      ] },
      { t: 'p', text: 'The parent process sees "killed by signal 6" rather than an exit status; a shell reports this as status 134 (128 + 6) ([[exit-status]]).' },
      { t: 'table', head: ['', '`exit(n)`', '`_Exit(n)`', '`abort()`'], rows: [
        ['`atexit` handlers', 'run', 'not run', 'not run'],
        ['stdio buffers flushed', 'yes', 'implementation-defined (glibc: no)', 'implementation-defined (glibc: no)'],
        ['How it ends', 'normal, status n', 'normal, status n', 'killed by `SIGABRT`'],
        ['Core dump possible', 'no', 'no', 'yes'],
      ] },
      { t: 'example', id: 'functions/abort-1', title: 'abort for "this cannot happen"', explain: 'The `switch` handles every value the program is designed for. The `default` branch should be unreachable; if it is ever reached, the program has a bug, and `abort` stops it instead of printing a made-up answer. With this input the branch is never reached, so the program ends normally.',
        code: `#include <stdio.h>
#include <stdlib.h>

enum light { RED, YELLOW, GREEN };

static const char *next_action(enum light l)
{
    switch (l) {
    case RED:    return "stop";
    case YELLOW: return "slow down";
    case GREEN:  return "go";
    default:
        fprintf(stderr, "impossible light %d\\n", (int)l);
        abort();                           /* a bug: stop right here */
    }
}

int main(void)
{
    int v;
    while (scanf("%d", &v) == 1 && v >= RED && v <= GREEN)
        printf("light %d: %s\\n", v, next_action((enum light)v));
    return 0;
}
`, stdin: '0\n2\n1\n', tryThis: ['Remove `&& v >= RED && v <= GREEN` and enter 7: the program aborts on purpose (the shell shows `Aborted`).'] },
      { t: 'p', text: 'The next example **aborts on purpose** to show what is skipped. So that it ends cleanly here, it installs a handler for `SIGABRT` (from `<signal.h>`) that ends the process with `_Exit(3)`; calling `_Exit` is allowed inside a signal handler.' },
      { t: 'example', id: 'functions/abort-2', edge: true, title: 'What abort skips', explain: 'Both lines are written with `printf` and still sit in the stdout buffer (output to a pipe is fully buffered) when `abort` is called. `abort` raises `SIGABRT`; the handler ends the process with `_Exit(3)`, so the exit status is 3. The output is **empty**: glibc\'s `abort` does not flush the buffer, the `atexit` handler that would have printed `handler ran` is not called, and `after abort` is never reached. Without the handler the process would be killed by the signal.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <signal.h>

static void on_exit_handler(void) { printf("handler ran\\n"); }

static void on_abort(int sig)
{
    (void)sig;
    _Exit(3);                              /* end without the default crash */
}

int main(void)
{
    atexit(on_exit_handler);
    signal(SIGABRT, on_abort);

    printf("this line is buffered\\n");
    printf("so is this one\\n");
    abort();                               /* on purpose */
    printf("after abort\\n");              /* never reached */
    return 0;
}
`, tryThis: ['Add `fflush(stdout);` before `abort()`: the two lines appear.', 'Replace `abort()` with `exit(0)`: both lines and `handler ran` appear.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Using `abort` for ordinary errors** such as a missing file or bad input: those deserve a message and `exit(EXIT_FAILURE)`.',
        '**Expecting a last message on stdout to appear**: it may be lost in the buffer. Write diagnostics to `stderr`, which is unbuffered, as the first example does.',
        '**Expecting clean-up**: temporary files are not removed and `atexit` handlers do not run.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:assert|assert]] calls `abort` when its condition is false; [[fn:exit-atexit|exit, atexit]] for a normal shutdown. See also [[exit-status]] and [[backtrace]] (finding where an abort came from in gdb).' },
    ],
  },
];
