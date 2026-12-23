import type { Block } from '../../lessons';

/* Pages of the build-your-own lesson: the string functions. */
export const stringPages: Block[] = [
  /* ───────────────────────── strlen ───────────────────────── */
  { t: 'h', slug: 'my-strlen', text: 'strlen: counting up to the terminator', id: 'build-strlen' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Given the address of the first character of a string, return how many characters come before its `\'\\0\'`. The caller promises that `s` points to a real, terminated string: the function has no other way to know where the text ends, because an array passed to a function arrives as a pointer ([[arrays-functions]]).' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Start a pointer `p` at `s`.',
    'While the byte at `p` is not `\'\\0\'`, move `p` one byte on.',
    'Return `p - s`: subtracting two pointers into the same array gives the number of elements between them ([[pointer-arithmetic]]).',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3'], rows: [['`s[i]`', "`'c'`", "`'a'`", "`'t'`", "`'\\0'`"], ['Value', '99', '97', '116', '0']] },
  { t: 'example', id: 'build-strlen-1', title: 'my_strlen', explain: '`"cat"` stops at index 3, so its length is 3. The empty string `""` is a single `\'\\0\'` byte: the loop body never runs and the result is 0. `sizeof word` is 9 because the array has room for 8 characters and the terminator, but `my_strlen(word)` counts only the 5 characters in use: the size of the array and the length of the string are different things.',
    code: `#include <stdio.h>

size_t my_strlen(const char *s)
{
    const char *p = s;
    while (*p != '\\0')
        p++;
    return (size_t)(p - s);
}

int main(void)
{
    char word[9] = "hello";
    printf("my_strlen(\\"cat\\")  = %zu\\n", my_strlen("cat"));
    printf("my_strlen(\\"\\")     = %zu\\n", my_strlen(""));
    printf("my_strlen(word)    = %zu\\n", my_strlen(word));
    printf("sizeof word        = %zu\\n", sizeof word);
    return 0;
}
`, tryThis: ['Write the loop with an index instead: `size_t n = 0; while (s[n] != \'\\0\') n++; return n;`. It does exactly the same work.', 'Print `my_strlen(word + 2)`: a pointer into the middle of a string is also a string.'] },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Change `s` and step through. `p` moves one byte per iteration; each step shows the byte that is compared with `\'\\0\'` (marked **r**). The final step computes `p - s`.' },
  { t: 'visual', name: 'implLab', preset: 'strlen' },
  { t: 'sub', text: 'Final result and edge cases' },
  { t: 'list', items: [
    '**Empty string**: returns 0, without moving `p`.',
    '**No terminator** (for example a `char a[3] = "abc"` array, which has no room for one): the loop runs past the end of the array, undefined behaviour. The function cannot detect it.',
    '**`NULL`**: dereferencing it is undefined behaviour; the standard `strlen` does not check either.',
    '**Return type**: `size_t`, because a length can never be negative and may be larger than `INT_MAX` ([[size-t]]). Print it with `%zu`.',
  ] },
  { t: 'sub', text: 'Compared with the standard strlen' },
  { t: 'table', head: ['', '`my_strlen`', '[[fn:strlen]]'], rows: [
    ['Result', 'same', 'same'],
    ['Speed', 'one byte per iteration', 'glibc reads 8 to 32 bytes at a time and finds a zero byte with bit tricks or vector instructions'],
    ['Cost', 'O(length): it must walk the whole string', 'O(length) too: call it once and keep the result, never in a loop condition'],
  ] },
  { t: 'exercise', id: 'build-ex-strlen', kind: 'complete', level: 'easy', title: 'Count characters without strlen',
    task: 'Complete `my_strlen` so that it returns the number of characters before the `\'\\0\'`. Do not call `strlen`. `main` reads lines and prints each length, for example `"hello world" has 11 characters`.',
    starter: `#include <stdio.h>
#include <string.h>

size_t my_strlen(const char *s)
{
    /* TODO: walk to the '\\0' and return the count */
    (void)s;
    return 0;
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("\\"%s\\" has %zu characters\\n", line, my_strlen(line));
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

size_t my_strlen(const char *s)
{
    const char *p = s;
    while (*p != '\\0')
        p++;
    return (size_t)(p - s);
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("\\"%s\\" has %zu characters\\n", line, my_strlen(line));
    }
    return 0;
}
`,
    tests: [{ stdin: 'hello world\n' }, { stdin: '\n', label: 'empty line' }, { stdin: 'a\nab\nabc\n' },
      { stdin: 'tab\there\n', fn: true, label: 'my_strlen called directly on each line' },
      { stdin: 'x\n\nlonger line of text\n', fn: true, label: 'my_strlen on short, empty and long strings' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("my_strlen = %zu (strlen = %zu)\\n", my_strlen(line), strlen(line));
        printf("my_strlen(line + 1) = %zu\\n", line[0] ? my_strlen(line + 1) : (size_t)0);
    }
    return 0;
}
`,
    hints: ['Keep a counter (or a second pointer) and stop when the current byte is `\'\\0\'`.', 'The terminator itself is not counted.'],
    explain: 'The loop reads every character once and stops at the zero byte. The harness also calls your function on `line + 1`, a pointer into the middle of the string, which must work the same way.' },

  /* ───────────────────────── strcpy / strncpy ───────────────────────── */
  { t: 'h', slug: 'my-strcpy-and-strncpy', text: 'strcpy and strncpy: copying, terminator included', id: 'build-strcpy' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Copy the string at `src`, **including its `\'\\0\'`**, into the array at `dst`, and return `dst`. The caller promises that `dst` has room for `strlen(src) + 1` bytes and that the two do not overlap. A bounded variant, `strncpy`, writes exactly `n` bytes. See [[string-copy]] for when to use which.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Keep a moving pointer `d` and leave `dst` unchanged, so it can be returned.',
    'Copy one byte, then move both pointers. Stop **after** copying the zero byte.',
    'strncpy: copy at most `n` characters; if the source ended earlier, fill the rest of the `n` bytes with `\'\\0\'`.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Array', '[0]', '[1]', '[2]', '[3]', '[4]', '[5]'], rows: [['`src` = "cat"', "`'c'`", "`'a'`", "`'t'`", "`'\\0'`", '', ''], ['`char dst[6];`', '?', '?', '?', '?', '?', '?']] },
  { t: 'p', text: '`?` is an **indeterminate** byte: the local array was never given a value ([[initialization]]).' },
  { t: 'example', id: 'build-strcpy-1', title: 'str_copy and str_ncopy', explain: '`str_copy` uses the classic one-line loop: `*d++ = *src++` copies a byte and moves both pointers, and the value of the assignment (the byte just copied) is compared with `\'\\0\'`, so the terminator is copied before the loop stops. `str_ncopy(b, "abcdefgh", 4)` copies exactly 4 bytes and **no terminator**; the program adds one itself before printing. With a short source, `str_ncopy(c, "hi", 6)` copies `h`, `i` and pads the remaining 4 bytes with `\'\\0\'`, which the loop at the end shows as `0`.',
    code: `#include <stdio.h>

char *str_copy(char *dst, const char *src)
{
    char *d = dst;
    while ((*d++ = *src++) != '\\0')
        ;
    return dst;
}

char *str_ncopy(char *dst, const char *src, size_t n)
{
    size_t i = 0;
    for (; i < n && src[i] != '\\0'; i++)
        dst[i] = src[i];
    for (; i < n; i++)
        dst[i] = '\\0';
    return dst;
}

int main(void)
{
    char a[6];
    printf("%s\\n", str_copy(a, "cat"));

    char b[8];
    str_ncopy(b, "abcdefgh", 4);
    b[4] = '\\0';                   /* str_ncopy did not terminate it */
    printf("%s\\n", b);

    char c[6] = "xxxxx";
    str_ncopy(c, "hi", 6);
    for (int i = 0; i < 6; i++)
        printf("%d ", c[i]);
    printf("\\n");
    return 0;
}
`, tryThis: ['Make `a` only 3 bytes long and compile with `-fsanitize=address`: copying "cat" needs 4.'] },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Try a source longer than the destination: the lab stops before the first byte that would land outside `dst`, which is exactly the point where a real program would start corrupting memory. In the strncpy preset, make the source longer than `n` and look for the missing terminator.' },
  { t: 'visual', name: 'implLab', preset: 'strcpy' },
  { t: 'visual', name: 'implLab', preset: 'strncpy' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**Empty source**: only the `\'\\0\'` is copied; `dst` becomes `""`.',
    '**Destination too small**: buffer overflow, undefined behaviour. Neither function can check, because it never receives the size of `dst`.',
    '**Overlap**, such as `str_copy(s + 1, s)`: each copied byte overwrites a byte not yet read; the result is undefined for the standard functions.',
    '**strncpy with a long source**: no terminator. With `n` larger than the source: padding writes all `n` bytes, which is wasted work for a large buffer.',
  ] },
  { t: 'sub', text: 'Compared with the standard functions' },
  { t: 'table', head: ['', 'This page', '[[fn:strcpy-strncpy|strcpy, strncpy]]'], rows: [
    ['Behaviour', 'identical', 'identical; overlap is undefined'],
    ['Returns', '`dst`', '`dst` (rarely useful: you already have it)'],
    ['Safer alternative', '–', '`snprintf(dst, sizeof dst, "%s", src)` always terminates and never overflows'],
  ] },
  { t: 'exercise', id: 'build-ex-strcpy', kind: 'fix', level: 'easy', title: 'The copy that forgets the terminator',
    task: '`str_copy` should copy a string, including its `\'\\0\'`, and return `dst`. `main` fills the destination with `X` characters first (so that a missing terminator becomes visible) and prints the copy between brackets. For `cat` it should print `[cat]`, but it prints `[catXXXX...]`. Fix `str_copy`.',
    starter: `#include <stdio.h>
#include <string.h>

char *str_copy(char *dst, const char *src)
{
    char *d = dst;
    while (*src != '\\0')
        *d++ = *src++;
    return dst;
}

int main(void)
{
    char line[40], dst[48];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        memset(dst, 'X', sizeof dst - 1);
        dst[sizeof dst - 1] = '\\0';
        printf("[%s]\\n", str_copy(dst, line));
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

char *str_copy(char *dst, const char *src)
{
    char *d = dst;
    while ((*d++ = *src++) != '\\0')
        ;
    return dst;
}

int main(void)
{
    char line[40], dst[48];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        memset(dst, 'X', sizeof dst - 1);
        dst[sizeof dst - 1] = '\\0';
        printf("[%s]\\n", str_copy(dst, line));
    }
    return 0;
}
`,
    tests: [{ stdin: 'cat\n' }, { stdin: '\n', label: 'empty string' }, { stdin: 'hello world\nab\n' },
      { stdin: 'copy me\n\nz\n', fn: true, label: 'str_copy called directly: bytes after the copy and the return value' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[40], dst[48];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        memset(dst, '#', sizeof dst);
        char *r = str_copy(dst, line);
        size_t n = strlen(line);
        printf("returns dst: %s, terminator at %zu: %s, byte after it untouched: %s\\n",
               r == dst ? "yes" : "no", n, dst[n] == '\\0' ? "yes" : "no", dst[n + 1] == '#' ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['The loop stops as soon as it sees the terminator in `src`, before copying it.', 'Either copy the terminator after the loop (`*d = \'\\0\';`) or use the loop that tests the copied byte: `while ((*d++ = *src++) != \'\\0\');`.'],
    explain: 'A string is only a string because of its last byte. The harness checks that the zero is written at index `strlen(src)` and that nothing after it is touched.' },

  /* ───────────────────────── strcat ───────────────────────── */
  { t: 'h', slug: 'my-strcat', text: 'strcat: find the end, then copy', id: 'build-strcat' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Append the string `src` to the end of the string already in `dst`. The caller promises that `dst` holds a terminated string **and** has room for both texts plus one terminator.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Walk `d` along `dst` to its `\'\\0\'` (exactly what `my_strlen` does).',
    'From there, copy `src` including its terminator (exactly what `str_copy` does). The first copied byte overwrites the old terminator.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Array', '[0]', '[1]', '[2]', '[3]', '[4]', '[5]', '…', '[9]'], rows: [['`char dst[10] = "snow"`', "`'s'`", "`'n'`", "`'o'`", "`'w'`", "`'\\0'`", "`'\\0'`", '…', "`'\\0'`"]] },
  { t: 'p', text: 'An initialised array is zero-filled after its initialiser ([[zero-initialization]]), so the spare bytes are `\'\\0\'`, not `?`.' },
  { t: 'example', id: 'build-strcat-1', title: 'str_append, and why repeated appends are slow', explain: 'Each call scans from the start of `dst`. Building "snow" + "ball" + "s" scans 4, then 8 characters before copying. The second part keeps the current end in a pointer, `end`, and appends there directly, so each word costs only its own length. The counters show the difference: 12 bytes scanned the slow way for three short words, 0 the fast way.',
    code: `#include <stdio.h>

static size_t scanned = 0;

char *str_append(char *dst, const char *src)
{
    char *d = dst;
    while (*d != '\\0') {
        d++;
        scanned++;
    }
    while ((*d++ = *src++) != '\\0')
        ;
    return dst;
}

/* appends at a known end and returns the new end */
char *append_at(char *end, const char *src)
{
    while ((*end = *src++) != '\\0')
        end++;
    return end;
}

int main(void)
{
    char a[20] = "snow";
    str_append(a, "ball");
    str_append(a, "s");
    printf("%s (bytes scanned: %zu)\\n", a, scanned);

    char b[20] = "";
    char *end = b;
    end = append_at(end, "snow");
    end = append_at(end, "ball");
    end = append_at(end, "s");
    printf("%s (length %td, no rescanning)\\n", b, end - b);
    return 0;
}
`, tryThis: ['Append a fourth word and see how the scan count grows.'] },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'The first phase only reads (marked **r**) until it reaches the terminator; the second phase writes (marked **w**). Make `dst size` smaller than the total to see where the overflow would start.' },
  { t: 'visual', name: 'implLab', preset: 'strcat' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**`dst` not initialised**: `char d[20]; str_append(d, "x");` scans indeterminate bytes looking for a zero. Start with `char d[20] = "";`.',
    '**Appending to itself**: `str_append(s, s)` overlaps: the terminator it is looking for is overwritten while it copies. Undefined for the standard `strcat`.',
    '**Not enough room**: the total needed is `strlen(dst) + strlen(src) + 1` bytes.',
  ] },
  { t: 'sub', text: 'Compared with the standard strcat' },
  { t: 'p', text: 'Same behaviour, same lack of a size check, same quadratic cost when used in a loop. [[fn:strcat-strncat|strncat]] limits the characters taken from `src`, which is not the same as the size of `dst`. The exercise below writes the bounded version that most programs actually want.' },
  { t: 'exercise', id: 'build-ex-strcat', kind: 'complete', level: 'medium', title: 'A bounded append that reports truncation',
    task: 'Complete `str_append_safe(dst, size, src)`. `dst` is an array of `size` bytes that already holds a string. Append as many characters of `src` as fit, **always** leave `dst` terminated, and return 1 if all of `src` fitted or 0 if it was cut short. `main` builds a 12-byte line from the words it reads. For `one two three`, it prints:\n\n```\nadded "one" -> [one] ok\nadded "two" -> [onetwo] ok\nadded "three" -> [onetwothree] ok\n```',
    starter: `#include <stdio.h>
#include <string.h>

int str_append_safe(char *dst, size_t size, const char *src)
{
    /* TODO: find the end of dst, copy while there is room for the '\\0', terminate,
       and return 1 only if the whole of src was copied */
    (void)dst; (void)size; (void)src;
    return 0;
}

int main(void)
{
    char line[12] = "";
    char word[40];
    while (scanf("%39s", word) == 1) {
        int ok = str_append_safe(line, sizeof line, word);
        printf("added \\"%s\\" -> [%s] %s\\n", word, line, ok ? "ok" : "truncated");
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

int str_append_safe(char *dst, size_t size, const char *src)
{
    size_t i = 0;
    while (i < size && dst[i] != '\\0')
        i++;
    if (i == size)                     /* dst was not terminated: refuse */
        return 0;
    while (*src != '\\0' && i + 1 < size)
        dst[i++] = *src++;
    dst[i] = '\\0';
    return *src == '\\0';
}

int main(void)
{
    char line[12] = "";
    char word[40];
    while (scanf("%39s", word) == 1) {
        int ok = str_append_safe(line, sizeof line, word);
        printf("added \\"%s\\" -> [%s] %s\\n", word, line, ok ? "ok" : "truncated");
    }
    return 0;
}
`,
    tests: [{ stdin: 'one two three\n' }, { stdin: 'hello world\n', label: 'the second word does not fit' }, { stdin: 'abcdefghijklmnop\n', label: 'one long word' }, { stdin: 'a b c d e f g h i j k l\n', label: 'single letters until full' },
      { stdin: '5 abc\n4 abcdef\n1 xyz\n8 1234567\n', fn: true, label: 'str_append_safe with each buffer size: size, then the text to append to "ab"' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    size_t size;
    char src[40];
    while (scanf("%zu %39s", &size, src) == 2) {
        char buf[16];
        memset(buf, '#', sizeof buf);
        if (size >= 3)
            strcpy(buf, "ab");
        else
            buf[0] = '\\0';
        int ok = str_append_safe(buf, size, src);
        printf("size %zu: [%s] ok=%d, byte at size untouched: %s\\n", size, buf, ok, buf[size] == '#' ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['First find the index of the terminator, like `my_strlen`.', 'You may copy a character only while `i + 1 < size`: one byte must stay free for the `\'\\0\'`.', 'After the loop, everything fitted exactly when `*src` is now the terminator.'],
    explain: 'This is the behaviour of the BSD `strlcat` function and of `snprintf` with `%s`: never write past `size`, always terminate, and tell the caller when text was lost.' },

  /* ───────────────────────── strcmp ───────────────────────── */
  { t: 'h', slug: 'my-strcmp', text: 'strcmp: the first difference decides', id: 'build-strcmp' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Compare two strings in dictionary order, byte by byte. Return a negative number if `a` comes first, 0 if they are equal, a positive number if `a` comes after `b`. `==` on two `char *` compares addresses, not text ([[string-compare]]), which is why this function is needed.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Walk both strings together while the bytes are equal and `a` has not ended.',
    'Stop at the first difference or at the end of `a`. (If `b` ended first, its `\'\\0\'` differs from `a`\'s byte, so that case is covered.)',
    'Return the difference of the two stopping bytes, compared as `unsigned char`.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5'], rows: [['`a` = "apple"', 'a', 'p', 'p', 'l', 'e', '\\0'], ['`b` = "apply"', 'a', 'p', 'p', 'l', 'y', '\\0']] },
  { t: 'example', id: 'build-strcmp-1', title: 'str_compare', explain: '"apple" and "apply" first differ at index 4: `e` (101) minus `y` (121) is -20. "app" is a prefix of "apple": at index 3 the `\'\\0\'` (0) meets `l` (108), so the shorter string sorts first. Upper-case letters have smaller codes than lower-case ones, so "Zebra" (`Z` = 90) sorts before "apple" (`a` = 97). The last line shows why the bytes are converted to `unsigned char`: byte 0xE9 (233, `é` in Latin-1) must sort after `z` (122); as a plain signed `char` on x86-64 it would be -23 and sort first.',
    code: `#include <stdio.h>

int str_compare(const char *a, const char *b)
{
    while (*a != '\\0' && *a == *b) {
        a++;
        b++;
    }
    return (unsigned char)*a - (unsigned char)*b;
}

int main(void)
{
    printf("apple vs apply : %d\\n", str_compare("apple", "apply"));
    printf("app   vs apple : %d\\n", str_compare("app", "apple"));
    printf("same  vs same  : %d\\n", str_compare("same", "same"));
    printf("Zebra vs apple : %d\\n", str_compare("Zebra", "apple"));
    printf("\\\\xE9  vs z     : %d\\n", str_compare("\\xE9", "z"));
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'visual', name: 'implLab', preset: 'strcmp' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**Equal strings**: both reach `\'\\0\'` together; the result is 0 - 0 = 0.',
    '**Prefix**: the shorter string is smaller, because `\'\\0\'` is the smallest byte.',
    '**Empty strings**: `""` is smaller than every non-empty string.',
    '**Only the sign matters**: never write `if (strcmp(a, b) == -1)`. The standard only promises negative, zero or positive; glibc often returns other values.',
  ] },
  { t: 'sub', text: 'Compared with the standard strcmp' },
  { t: 'p', text: '[[fn:strcmp]] gives results with the same sign. It is byte order, not language order: for sorting human text according to a locale, the library has `strcoll` ([[fn:strcoll-strxfrm]]). For a prefix test use [[fn:strncmp]].' },
  { t: 'exercise', id: 'build-ex-strcmp', kind: 'write', level: 'medium', title: 'Case-insensitive comparison',
    task: 'Write `int str_compare_nocase(const char *a, const char *b)`: like `str_compare`, but `A`–`Z` count as equal to `a`–`z` (compare the lower-case forms, using `tolower` from `<ctype.h>` with an `unsigned char` argument). `main` reads pairs of words and prints `before`, `same` or `after`. For `Apple apple` it prints `Apple same apple`; for `zoo Apple` it prints `zoo after Apple`.',
    starter: `#include <stdio.h>
#include <ctype.h>

/* TODO: write str_compare_nocase */

int main(void)
{
    char a[40], b[40];
    while (scanf("%39s %39s", a, b) == 2) {
        (void)a; (void)b;
        /* TODO: call str_compare_nocase and print the result */
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <ctype.h>

int str_compare_nocase(const char *a, const char *b)
{
    int ca, cb;
    do {
        ca = tolower((unsigned char)*a++);
        cb = tolower((unsigned char)*b++);
    } while (ca != '\\0' && ca == cb);
    return ca - cb;
}

int main(void)
{
    char a[40], b[40];
    while (scanf("%39s %39s", a, b) == 2) {
        int r = str_compare_nocase(a, b);
        printf("%s %s %s\\n", a, r < 0 ? "before" : r > 0 ? "after" : "same", b);
    }
    return 0;
}
`,
    tests: [{ stdin: 'Apple apple\n' }, { stdin: 'zoo Apple\n' }, { stdin: 'abc ABCD\nABCD abc\n', label: 'prefixes' }, { stdin: 'Hello hellO\nb A\n' },
      { stdin: 'MiXeD mixed\nx Y\nabc abd\nQ q\n', fn: true, label: 'the sign of str_compare_nocase itself' }],
    harness: `#include <stdio.h>
int main(void)
{
    char a[40], b[40];
    while (scanf("%39s %39s", a, b) == 2) {
        int r = str_compare_nocase(a, b), s = str_compare_nocase(b, a);
        printf("%s %s: sign %d, reversed sign %d\\n", a, b, (r > 0) - (r < 0), (s > 0) - (s < 0));
    }
    return 0;
}
`,
    hints: ['Convert both current characters with `tolower` before comparing them.', 'Stop when the converted characters differ or the first one is `\'\\0\'`; return their difference.'],
    explain: 'POSIX has a function like this, `strcasecmp`, but it is not part of ISO C, so portable programs write their own.' },

  /* ───────────────────────── strchr ───────────────────────── */
  { t: 'h', slug: 'my-strchr', text: 'strchr: finding a character', id: 'build-strchr' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Return a pointer to the first occurrence of character `c` in string `s`, or `NULL` if it does not occur. The terminator counts as part of the string: searching for `\'\\0\'` returns a pointer to it.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Look at each byte in turn.',
    'If it equals `c`, return its address. Test this **before** testing for the end, so that `c == \'\\0\'` finds the terminator.',
    'If it is `\'\\0\'`, stop and return `NULL`.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5'], rows: [['`s` = "hello"', 'h', 'e', 'l', 'l', 'o', '\\0']] },
  { t: 'example', id: 'build-strchr-1', title: 'str_find_char, and using the pointer it returns', explain: 'The first `l` of "hello" is at index 2: subtracting the start pointer turns the returned pointer into an index. `z` does not occur, so the result is `NULL` and the program checks for it before using it. Searching for `\'\\0\'` finds the terminator at index 5. The last part splits `key=value` by finding `=` and replacing it with `\'\\0\'`: the text before it becomes its own string, and `eq + 1` is the value.',
    code: `#include <stdio.h>

char *str_find_char(const char *s, int c)
{
    for (;; s++) {
        if (*s == (char)c)
            return (char *)s;
        if (*s == '\\0')
            return NULL;
    }
}

int main(void)
{
    const char *s = "hello";
    char *p = str_find_char(s, 'l');
    printf("'l' at index %td\\n", p - s);

    p = str_find_char(s, 'z');
    printf("'z': %s\\n", p == NULL ? "not found" : p);

    p = str_find_char(s, '\\0');
    printf("'\\\\0' at index %td\\n", p - s);

    char setting[] = "port=8080";
    char *eq = str_find_char(setting, '=');
    if (eq != NULL) {
        *eq = '\\0';
        printf("key [%s] value [%s]\\n", setting, eq + 1);
    }
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'visual', name: 'implLab', preset: 'strchr' },
  { t: 'sub', text: 'Edge cases and the cast' },
  { t: 'list', items: [
    '**Not found**: `NULL`. Using it without a check crashes or worse ([[null-pointer]]).',
    '**`c` is an `int`**, like the result of `getchar`; it is converted to `char` before the comparison, as the standard says.',
    '**`const` is dropped**: the function takes `const char *` and returns `char *`, so it works for both kinds of string. That cast means a caller *could* write through the result into a string literal; do not ([[string-literals]]).',
  ] },
  { t: 'sub', text: 'Compared with the standard strchr' },
  { t: 'p', text: 'Same contract as [[fn:strchr]]. Its sibling [[fn:strrchr]] finds the **last** occurrence, which is the exercise below.' },
  { t: 'exercise', id: 'build-ex-strchr', kind: 'modify', level: 'easy', title: 'Find the last occurrence instead',
    task: 'The program prints the index of the **first** occurrence of a character in each line. Change it to report the **last** occurrence by writing `char *str_find_last(const char *s, int c)` (like `strrchr`: `NULL` if not found; searching for `\'\\0\'` is not tested) and using it in `main`. Input lines look like `l hello` (the character, a space, then the text); for that line the program must print `last \'l\' in "hello": index 3`.',
    starter: `#include <stdio.h>
#include <string.h>

char *str_find_char(const char *s, int c)
{
    for (;; s++) {
        if (*s == (char)c)
            return (char *)s;
        if (*s == '\\0')
            return NULL;
    }
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        if (strlen(line) < 2)
            continue;
        const char *text = line + 2;
        char *p = str_find_char(text, line[0]);
        if (p)
            printf("first '%c' in \\"%s\\": index %td\\n", line[0], text, p - text);
        else
            printf("no '%c' in \\"%s\\"\\n", line[0], text);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

char *str_find_last(const char *s, int c)
{
    const char *last = NULL;
    for (;; s++) {
        if (*s == (char)c)
            last = s;
        if (*s == '\\0')
            return (char *)last;
    }
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        if (strlen(line) < 2)
            continue;
        const char *text = line + 2;
        char *p = str_find_last(text, line[0]);
        if (p)
            printf("last '%c' in \\"%s\\": index %td\\n", line[0], text, p - text);
        else
            printf("no '%c' in \\"%s\\"\\n", line[0], text);
    }
    return 0;
}
`,
    tests: [{ stdin: 'l hello\n' }, { stdin: '/ /usr/local/bin\n', label: 'the last slash of a path' }, { stdin: 'z abc\n', label: 'not found' }, { stdin: 'a a\nb bbb\n' },
      { stdin: '. archive.tar.gz\nx xx-x\nq none\n', fn: true, label: 'str_find_last called directly' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        const char *text = line + 2;
        char *p = str_find_last(text, line[0]);
        if (p)
            printf("'%c': index %td\\n", line[0], p - text);
        else
            printf("'%c': NULL\\n", line[0]);
    }
    return 0;
}
`,
    hints: ['Remember the most recent match in a pointer and keep going until the terminator.', 'Return that pointer at the end: it is still `NULL` if nothing matched.'],
    explain: 'Finding the last `/` in a path gives the file name; the last `.` gives the extension.' },

  /* ───────────────────────── strstr ───────────────────────── */
  { t: 'h', slug: 'my-strstr', text: 'strstr: finding a substring', id: 'build-strstr' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Return a pointer to the first place where the string `needle` occurs inside `hay`, or `NULL`. An empty needle occurs at the very start.' },
  { t: 'sub', text: 'Algorithm (the simple one)' },
  { t: 'list', items: [
    'Try every start position in `hay`.',
    'At each one, compare `needle[i]` with `hay[i]` for i = 0, 1, 2… while they match.',
    'If the comparison reached the end of `needle`, the whole needle matched: return the start position. Otherwise move the start one byte on.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6'], rows: [['`hay` = "banana"', 'b', 'a', 'n', 'a', 'n', 'a', '\\0'], ['`needle` = "nan"', 'n', 'a', 'n', '\\0', '', '', '']] },
  { t: 'example', id: 'build-strstr-1', title: 'str_find', explain: '"nan" is tried at 0 (`b` ≠ `n`), 1 (`a` ≠ `n`) and matches at index 2. "ana" occurs at 1 and again at 3, overlapping: the loop at the end counts both because it restarts one byte after each match. "xyz" is not found. The empty needle matches at index 0.',
    code: `#include <stdio.h>

char *str_find(const char *hay, const char *needle)
{
    if (*needle == '\\0')
        return (char *)hay;
    for (; *hay != '\\0'; hay++) {
        size_t i = 0;
        while (needle[i] != '\\0' && hay[i] == needle[i])
            i++;
        if (needle[i] == '\\0')
            return (char *)hay;
    }
    return NULL;
}

int main(void)
{
    const char *s = "banana";
    printf("nan at %td\\n", str_find(s, "nan") - s);
    printf("xyz %s\\n", str_find(s, "xyz") ? "found" : "not found");
    printf("\\"\\" at %td\\n", str_find(s, "") - s);

    int count = 0;
    for (const char *p = str_find(s, "ana"); p != NULL; p = str_find(p + 1, "ana")) {
        printf("ana at %td\\n", p - s);
        count++;
    }
    printf("%d matches\\n", count);
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Watch `hay` (the start position) and `hay+i` (the byte being compared). After a partial match the start moves only one byte, so no occurrence is skipped.' },
  { t: 'visual', name: 'implLab', preset: 'strstr' },
  { t: 'sub', text: 'Edge cases and cost' },
  { t: 'list', items: [
    '**Empty needle**: returns `hay`.',
    '**Needle longer than hay**: the comparison fails when `hay[i]` reaches `\'\\0\'` (it differs from `needle[i]`), so it never reads past the end of `hay`.',
    '**Cost**: in the worst case (`"aaaa…ab"` in `"aaaa…a"`) every start compares almost the whole needle: O(n × m). glibc uses the "two-way" algorithm, which is O(n + m).',
  ] },
  { t: 'sub', text: 'Compared with the standard strstr' },
  { t: 'p', text: 'Same results as [[fn:strstr]], slower in bad cases.' },
  { t: 'exercise', id: 'build-ex-strstr', kind: 'complete', level: 'medium', title: 'Count non-overlapping occurrences',
    task: '`str_find` is given. Complete `count_occurrences(hay, needle)` so that it counts **non-overlapping** occurrences: after a match, continue searching after the end of that match. An empty needle counts as 0. Input lines look like `ana|banana` (needle, `|`, text). For that line the program prints `"ana" occurs 1 time(s) in "banana"`.',
    starter: `#include <stdio.h>
#include <string.h>

char *str_find(const char *hay, const char *needle)
{
    if (*needle == '\\0')
        return (char *)hay;
    for (; *hay != '\\0'; hay++) {
        size_t i = 0;
        while (needle[i] != '\\0' && hay[i] == needle[i])
            i++;
        if (needle[i] == '\\0')
            return (char *)hay;
    }
    return NULL;
}

int count_occurrences(const char *hay, const char *needle)
{
    /* TODO */
    (void)hay; (void)needle;
    return 0;
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *bar = strchr(line, '|');
        if (bar == NULL)
            continue;
        *bar = '\\0';
        printf("\\"%s\\" occurs %d time(s) in \\"%s\\"\\n", line, count_occurrences(bar + 1, line), bar + 1);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

char *str_find(const char *hay, const char *needle)
{
    if (*needle == '\\0')
        return (char *)hay;
    for (; *hay != '\\0'; hay++) {
        size_t i = 0;
        while (needle[i] != '\\0' && hay[i] == needle[i])
            i++;
        if (needle[i] == '\\0')
            return (char *)hay;
    }
    return NULL;
}

int count_occurrences(const char *hay, const char *needle)
{
    size_t len = strlen(needle);
    if (len == 0)
        return 0;
    int n = 0;
    for (const char *p = str_find(hay, needle); p != NULL; p = str_find(p + len, needle))
        n++;
    return n;
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *bar = strchr(line, '|');
        if (bar == NULL)
            continue;
        *bar = '\\0';
        printf("\\"%s\\" occurs %d time(s) in \\"%s\\"\\n", line, count_occurrences(bar + 1, line), bar + 1);
    }
    return 0;
}
`,
    tests: [{ stdin: 'ana|banana\n' }, { stdin: 'the|the cat and the hat\n' }, { stdin: 'aa|aaaaa\n', label: 'overlapping candidates' }, { stdin: '|abc\nzz|abc\n', label: 'empty needle and no match' },
      { stdin: 'ab|ababab\nx|xxx\nlong needle|short\n', fn: true, label: 'count_occurrences called directly' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        char *bar = strchr(line, '|');
        if (bar == NULL)
            continue;
        *bar = '\\0';
        printf("count(%s in %s) = %d\\n", line, bar + 1, count_occurrences(bar + 1, line));
    }
    return 0;
}
`,
    hints: ['Search again starting at `p + strlen(needle)`, not `p + 1`.', 'Handle the empty needle first: otherwise the loop would never advance.'],
    explain: 'In `aaaaa`, `aa` occurs at 0, 1, 2 and 3 if overlaps are allowed, but only twice (0 and 2) without overlap.' },
];
