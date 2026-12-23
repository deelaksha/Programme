import type { Block } from '../../lessons';

/* Pages of the build-your-own lesson: conversions, reversal, searching, classification and printing. */
export const numberPages: Block[] = [
  /* ───────────────────────── atoi ───────────────────────── */
  { t: 'h', slug: 'my-atoi', text: 'atoi: text to an int, without overflow', id: 'build-atoi' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Convert the beginning of a string such as `"  -42abc"` to the `int` -42: skip white space, accept one optional sign, then read decimal digits until the first non-digit. The standard `atoi` has **undefined behaviour** when the value does not fit in an `int`; our version clamps to `INT_MIN` / `INT_MAX` instead, like `strtol` does.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Skip characters for which `isspace` is true.',
    'If the next character is `-` or `+`, remember the sign and skip it.',
    'For each digit: `value = value * 10 + digit`. The digit is `*s - \'0\'`, because the codes of `\'0\'` to `\'9\'` are consecutive ([[char-is-a-number]]).',
    'Overflow: before multiplying, check that the result will still fit. The trick used here builds the number as a **negative** value, because `int` has one more negative value than positive: −2147483648 fits, +2147483648 does not ([[twos-complement]]).',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6', '7', '8'], rows: [['`s` = "  -42abc"', '␣', '␣', '-', '4', '2', 'a', 'b', 'c', '\\0'], ['Variables', 'neg = 0', 'value = 0', '', '', '', '', '', '', '']] },
  { t: 'example', id: 'build-atoi-1', title: 'str_to_int', explain: 'Spaces are skipped and the minus sign is remembered; reading stops at `a`, so `"  -42abc"` gives -42. `"2147483647"` is INT_MAX exactly. `"-2147483648"` works because the value is built as a negative number: its last step is -214748364 × 10 − 8. `"99999999999"` would overflow: the check `value < (INT_MIN + digit) / 10` sees it coming before the multiplication and the function returns INT_MAX. `"abc"` has no digits and gives 0, which looks exactly like the text `"0"`: atoi cannot report errors.',
    code: `#include <ctype.h>
#include <limits.h>
#include <stdio.h>

int str_to_int(const char *s)
{
    int neg = 0, value = 0;            /* value is built as a negative number */
    while (isspace((unsigned char)*s))
        s++;
    if (*s == '-' || *s == '+')
        neg = (*s++ == '-');
    while (*s >= '0' && *s <= '9') {
        int digit = *s - '0';
        if (value < (INT_MIN + digit) / 10)
            return neg ? INT_MIN : INT_MAX;   /* clamp instead of overflowing */
        value = value * 10 - digit;
        s++;
    }
    if (!neg && value == INT_MIN)
        return INT_MAX;
    return neg ? value : -value;
}

int main(void)
{
    const char *tests[] = { "  -42abc", "+7", "2147483647", "-2147483648", "99999999999", "abc", "" };
    for (int i = 0; i < 7; i++)
        printf("%-14s -> %d\\n", tests[i], str_to_int(tests[i]));
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Type your own text. Watch `value` grow as a negative number, and try `2147483648`, `-2147483648` and `99999999999`.' },
  { t: 'visual', name: 'implLab', preset: 'atoi' },
  { t: 'sub', text: 'Why the overflow check works' },
  { t: 'p', text: 'We need `value * 10 - digit >= INT_MIN`, without computing it (that computation is what overflows). Rearranged: `value >= (INT_MIN + digit) / 10`. `INT_MIN + digit` cannot overflow, and C\'s division of a negative number rounds toward zero, which rounds this bound in the right direction. So the code tests the opposite, `value < (INT_MIN + digit) / 10`, and stops before anything overflows.' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**No digits** (`""`, `"abc"`, `"-"`): 0.',
    '**Leading zeros**: `"0042"` is 42 (no octal here; `strtol(s, NULL, 0)` would treat it as octal).',
    '**Two signs** (`"+-3"`): the second sign is not a digit, so the result is 0.',
    '**Out of range**: clamped here; undefined behaviour in the standard atoi.',
  ] },
  { t: 'sub', text: 'Compared with the standard functions' },
  { t: 'table', head: ['', '`str_to_int`', '[[fn:atoi-atof|atoi]]', '[[fn:strtol-strtod|strtol]]'], rows: [
    ['Out of range', 'clamps', 'undefined behaviour', 'clamps to LONG_MIN / LONG_MAX and sets `errno = ERANGE`'],
    ['Where it stopped', 'not reported', 'not reported', 'through `char **end`'],
    ['Bases', '10', '10', '2 to 36, or 0 for C-style prefixes'],
  ] },
  { t: 'exercise', id: 'build-ex-atoi', kind: 'fix', level: 'medium', title: 'A converter that ignores signs and spaces',
    task: '`str_to_int` only handles plain digits: it returns 0 for `"  12"` and for `"-5"`. Fix it so that it skips leading white space (`isspace`), accepts one optional `+` or `-`, stops at the first non-digit, and clamps values outside the `int` range to `INT_MIN` / `INT_MAX` without ever overflowing. `main` prints each line\'s value: `-5` → `-5`, `  12xyz` → `12`.',
    starter: `#include <ctype.h>
#include <limits.h>
#include <stdio.h>
#include <string.h>

int str_to_int(const char *s)
{
    int value = 0;
    while (*s >= '0' && *s <= '9') {
        value = value * 10 + (*s - '0');
        s++;
    }
    return value;
}

int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("\\"%s\\" -> %d\\n", line, str_to_int(line));
    }
    return 0;
}
`,
    solution: `#include <ctype.h>
#include <limits.h>
#include <stdio.h>
#include <string.h>

int str_to_int(const char *s)
{
    int neg = 0, value = 0;
    while (isspace((unsigned char)*s))
        s++;
    if (*s == '-' || *s == '+')
        neg = (*s++ == '-');
    while (*s >= '0' && *s <= '9') {
        int digit = *s - '0';
        if (value < (INT_MIN + digit) / 10)
            return neg ? INT_MIN : INT_MAX;
        value = value * 10 - digit;
        s++;
    }
    if (!neg && value == INT_MIN)
        return INT_MAX;
    return neg ? value : -value;
}

int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("\\"%s\\" -> %d\\n", line, str_to_int(line));
    }
    return 0;
}
`,
    tests: [{ stdin: '-5\n' }, { stdin: '  12xyz\n' }, { stdin: '+8\n\t-0\n', label: 'plus sign, tab, minus zero' }, { stdin: '2147483647\n-2147483648\n', label: 'INT_MAX and INT_MIN' },
      { stdin: '99999999999\n-99999999999\nabc\n', fn: true, label: 'str_to_int called directly: overflow both ways and no digits' },
      { stdin: '  -0042!\n+-3\n2147483648\n', fn: true, label: 'leading zeros, two signs, INT_MAX + 1' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("str_to_int = %d\\n", str_to_int(line));
    }
    return 0;
}
`,
    hints: ['Skip white space with a `while (isspace((unsigned char)*s)) s++;` loop.', 'Check for overflow **before** multiplying. Building a negative number makes INT_MIN reachable.', 'Compile with `-fsanitize=undefined`: an overflowing version is reported.'],
    explain: 'The tests include INT_MIN and values far outside the range. A version that computes `value * 10 + digit` and checks afterwards has already overflowed, which is undefined behaviour.' },

  /* ───────────────────────── itoa ───────────────────────── */
  { t: 'h', slug: 'integer-to-string', text: 'Integer to string: digits from the right', id: 'build-itoa' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Write the decimal text of an `int` into a character array: -407 becomes `"-407"`. C has no standard `itoa`; programs use `snprintf(buf, size, "%d", value)` ([[fn:snprintf]]). Writing it yourself shows how `printf` produces digits.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Work with the **magnitude** in an `unsigned int`: `0u - (unsigned)value` for negative values. Writing `-value` would overflow for INT_MIN.',
    '`u % 10` is the last digit and `u / 10` removes it. Repeat until `u` is 0 (use `do … while` so that 0 still produces one digit).',
    'The digits come out **backwards**, so store them in a temporary array, add the `-`, then copy them to `buf` in reverse and terminate.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['', 'Value'], rows: [['`value`', '-407'], ['`u`', '407'], ['`char tmp[12]`', '12 indeterminate bytes: enough for 10 digits and a sign'], ['`char buf[8]`', 'indeterminate']] },
  { t: 'example', id: 'build-itoa-1', title: 'int_to_str', explain: 'For -407: 407 % 10 = 7, 40 % 10 = 0, 4 % 10 = 4, giving `7`, `0`, `4`, then `-` in `tmp`; reversed into `buf` that is "-407". 0 produces "0" thanks to the `do … while`. INT_MIN works because its magnitude 2147483648 fits in `unsigned int`. Each line also prints `snprintf`\'s result: they are always equal.',
    code: `#include <limits.h>
#include <stdio.h>

char *int_to_str(int value, char *buf)
{
    char tmp[12];
    int i = 0;
    unsigned int u = value < 0 ? 0u - (unsigned int)value : (unsigned int)value;
    do {
        tmp[i++] = (char)('0' + u % 10);
        u /= 10;
    } while (u > 0);
    if (value < 0)
        tmp[i++] = '-';
    int j = 0;
    while (i > 0)
        buf[j++] = tmp[--i];
    buf[j] = '\\0';
    return buf;
}

int main(void)
{
    int values[] = { -407, 0, 7, INT_MAX, INT_MIN };
    char mine[12], ref[12];
    for (int k = 0; k < 5; k++) {
        snprintf(ref, sizeof ref, "%d", values[k]);
        printf("%-12s %-12s\\n", int_to_str(values[k], mine), ref);
    }
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'Set the value and the size of `buf`. -2147483648 needs 12 bytes; with 11 the lab stops before writing the terminator out of bounds.' },
  { t: 'visual', name: 'implLab', preset: 'itoa' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**0**: must print "0", not "" (hence `do … while`).',
    '**INT_MIN**: `-value` overflows; the unsigned magnitude does not.',
    '**Buffer size**: an `int` needs at most 12 bytes (`-2147483648` plus `\'\\0\'`). The function is not told the size, so the caller must provide enough; `snprintf` takes the size and never overflows.',
  ] },
  { t: 'sub', text: 'Compared with snprintf' },
  { t: 'p', text: '`snprintf(buf, size, "%d", v)` gives the same text, never writes more than `size` bytes, and returns the length it needed. It also handles widths, padding and other bases. See [[mini-printf]] for how a printf-like function chooses a conversion from the format string.' },
  { t: 'exercise', id: 'build-ex-itoa', kind: 'write', level: 'hard', title: 'Convert to any base from 2 to 16',
    task: 'Write `char *uint_to_base(unsigned int value, unsigned int base, char *buf)` that writes `value` in the given base (2 to 16, digits `0`–`9` then lower-case `a`–`f`) into `buf` and returns `buf`. `main` reads pairs `value base` and prints the text; for `255 16` it prints `255 in base 16 = ff`, for `5 2` it prints `5 in base 2 = 101`. Do not use `printf` conversions to produce the digits.',
    starter: `#include <stdio.h>

/* TODO: write uint_to_base */

int main(void)
{
    unsigned int value, base;
    char buf[40];
    while (scanf("%u %u", &value, &base) == 2 && base >= 2 && base <= 16) {
        (void)buf;
        /* TODO: print "<value> in base <base> = <text>" */
    }
    return 0;
}
`,
    solution: `#include <stdio.h>

char *uint_to_base(unsigned int value, unsigned int base, char *buf)
{
    const char *digits = "0123456789abcdef";
    char tmp[40];
    int i = 0;
    do {
        tmp[i++] = digits[value % base];
        value /= base;
    } while (value > 0);
    int j = 0;
    while (i > 0)
        buf[j++] = tmp[--i];
    buf[j] = '\\0';
    return buf;
}

int main(void)
{
    unsigned int value, base;
    char buf[40];
    while (scanf("%u %u", &value, &base) == 2 && base >= 2 && base <= 16) {
        printf("%u in base %u = %s\\n", value, base, uint_to_base(value, base, buf));
    }
    return 0;
}
`,
    tests: [{ stdin: '255 16\n' }, { stdin: '5 2\n' }, { stdin: '0 10\n', label: 'zero' }, { stdin: '4294967295 2\n4294967295 16\n', label: 'UINT_MAX' }, { stdin: '100 8\n100 7\n' },
      { stdin: '48879 16\n1 2\n35 3\n', fn: true, label: 'uint_to_base called directly' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    unsigned int v, b;
    while (scanf("%u %u", &v, &b) == 2) {
        char buf[40];
        memset(buf, '#', sizeof buf);
        char *r = uint_to_base(v, b, buf);
        printf("%u base %u: %s (length %zu, returns buf: %s)\\n", v, b, buf, strlen(buf), r == buf ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['The digit for remainder r is `"0123456789abcdef"[r]`.', 'Collect the digits in a temporary array, then copy them backwards; use `do … while` so 0 gives "0".', '32 binary digits plus the terminator need 33 bytes.'],
    explain: 'The same loop with base 10 is `int_to_str`; base 16 is what `%x` prints and base 8 is `%o`.' },

  /* ───────────────────────── reverse ───────────────────────── */
  { t: 'h', slug: 'string-reversal', text: 'Reversing a string in place', id: 'build-reverse' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Reverse the characters of a modifiable string, in the same array, without a second buffer. The terminator stays at the end.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'One index `i` at the first character, one index `j` at the last one (`strlen(s) - 1`).',
    'Swap `s[i]` and `s[j]` through a temporary, then move `i` right and `j` left.',
    'Stop when they meet or cross. With an odd length, the middle character stays put.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6', '7', '8'], rows: [['`s` = "stressed"', 's', 't', 'r', 'e', 's', 's', 'e', 'd', '\\0'], ['', 'i ▲', '', '', '', '', '', '', 'j ▲', '']] },
  { t: 'example', id: 'build-reverse-1', title: 'str_reverse', explain: '"stressed" reversed is "desserts" after 4 swaps. "level" is a palindrome, so it does not change (2 swaps, the middle `v` untouched). The empty string returns immediately: without the check, `j - 1` on a `size_t` 0 would wrap around to a huge number ([[unsigned-wraparound]]). A string literal cannot be reversed: it is read-only, which is why the program reverses `char` arrays.',
    code: `#include <stdio.h>
#include <string.h>

void str_reverse(char *s)
{
    size_t i = 0, j = strlen(s);
    if (j == 0)
        return;
    j--;
    while (i < j) {
        char t = s[i];
        s[i] = s[j];
        s[j] = t;
        i++;
        j--;
    }
}

int main(void)
{
    char a[] = "stressed", b[] = "level", c[] = "", d[] = "ab";
    str_reverse(a);
    str_reverse(b);
    str_reverse(c);
    str_reverse(d);
    printf("[%s] [%s] [%s] [%s]\\n", a, b, c, d);
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'visual', name: 'implLab', preset: 'reverse' },
  { t: 'trace', id: 'build-trace-reverse', title: 'Swapping from both ends, recorded with gdb', watch: ['s'],
    explain: 'Each pass of the loop swaps one pair; gdb shows `i`, `j` and `t` and the array after every line. The loop ends when `i` is no longer smaller than `j`.',
    code: `#include <stdio.h>
#include <string.h>

void str_reverse(char *s)
{
    size_t i = 0, j = strlen(s);
    if (j == 0)
        return;
    j--;
    while (i < j) {
        char t = s[i];
        s[i] = s[j];
        s[j] = t;
        i++;
        j--;
    }
}

int main(void)
{
    char word[] = "drawer";
    str_reverse(word);
    printf("%s\\n", word);
    return 0;
}
` },
  { t: 'sub', text: 'Edge cases and comparison' },
  { t: 'list', items: [
    '**Empty and one-character strings**: nothing to swap.',
    '**String literals**: `str_reverse("abc")` writes to read-only memory, undefined behaviour ([[string-literals]]).',
    '**Multi-byte text** such as UTF-8 `é` (2 bytes) is reversed byte by byte, which breaks the character. Real text processing works on characters, not bytes.',
    'There is no standard reverse function; some libraries have a non-standard `strrev`.',
  ] },
  { t: 'exercise', id: 'build-ex-reverse', kind: 'complete', level: 'medium', title: 'Reverse the order of the words',
    task: '`reverse_range(s, i, j)` reverses the characters from index `i` to index `j` inclusive and is given. Complete `reverse_words` using it: first reverse the whole line, then reverse each word back. Words are separated by single spaces. `hello big world` becomes `world big hello`.',
    starter: `#include <stdio.h>
#include <string.h>

void reverse_range(char *s, size_t i, size_t j)
{
    while (i < j) {
        char t = s[i];
        s[i++] = s[j];
        s[j--] = t;
    }
}

void reverse_words(char *s)
{
    /* TODO: reverse all of s, then each word */
    (void)s;
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        reverse_words(line);
        printf("[%s]\\n", line);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <string.h>

void reverse_range(char *s, size_t i, size_t j)
{
    while (i < j) {
        char t = s[i];
        s[i++] = s[j];
        s[j--] = t;
    }
}

void reverse_words(char *s)
{
    size_t n = strlen(s);
    if (n == 0)
        return;
    reverse_range(s, 0, n - 1);
    size_t start = 0;
    for (size_t k = 0; k <= n; k++) {
        if (s[k] == ' ' || s[k] == '\\0') {
            if (k > start)
                reverse_range(s, start, k - 1);
            start = k + 1;
        }
    }
}

int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        reverse_words(line);
        printf("[%s]\\n", line);
    }
    return 0;
}
`,
    tests: [{ stdin: 'hello big world\n' }, { stdin: 'single\n', label: 'one word' }, { stdin: '\n', label: 'empty line' }, { stdin: 'a b c d\nC is fun\n' },
      { stdin: 'one two\nx\nthe quick brown fox\n', fn: true, label: 'reverse_words called directly' }],
    harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    char line[200];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        size_t n = strlen(line);
        reverse_words(line);
        printf("reverse_words: [%s], length kept: %s\\n", line, strlen(line) == n ? "yes" : "no");
    }
    return 0;
}
`,
    hints: ['After reversing the whole string, each word is spelled backwards but in the right place.', 'Scan for spaces (and the final `\'\\0\'`); each time one ends a word, reverse that word from its start to the character before.', 'Guard the empty string: `n - 1` would wrap around.'],
    explain: 'Reversing twice is a classic in-place trick: it needs no second buffer.' },

  /* ───────────────────────── binary search ───────────────────────── */
  { t: 'h', slug: 'binary-search', text: 'Binary search: halving the window', id: 'build-binary-search' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Find the index of `key` in an array of `n` ints **sorted in ascending order**, or return -1. A linear search may need `n` comparisons; binary search needs about log₂ n: 20 comparisons for a million elements ([[search-sort]]).' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    'Keep a window `[lo, hi)`: the key, if present, is in `a[lo]` to `a[hi - 1]`. Start with `lo = 0`, `hi = n`.',
    'Look at the middle, `mid = lo + (hi - lo) / 2`. Writing `(lo + hi) / 2` can overflow for very large arrays.',
    'If `a[mid] < key` the key is right of `mid`: `lo = mid + 1`. If `a[mid] > key` it is left: `hi = mid`. Otherwise it is found.',
    'When the window is empty (`lo == hi`), the key is not there; `lo` is where it would be inserted.',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'table', head: ['Index', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], rows: [['`a`', '2', '5', '8', '12', '16', '23', '38', '56', '72', '91'], ['window', 'lo ▲', '', '', '', '', '', '', '', '', '(hi = 10)']] },
  { t: 'example', id: 'build-bsearch-1', title: 'find_index, and the same search with bsearch', explain: '23 is found at index 5 after 1 comparison: `a[5]` is the very first middle. 4 is missing: the window shrinks to empty between 2 and 5, and the function returns -1. The standard [[fn:bsearch]] does the same with any element type: it takes the array as `void *`, the element size, and a **comparison function** that returns negative, zero or positive ([[qsort-bsearch-comparators]]). It returns a pointer to the element or `NULL`.',
    code: `#include <stdio.h>
#include <stdlib.h>

int find_index(const int *a, size_t n, int key)
{
    size_t lo = 0, hi = n;          /* search a[lo] .. a[hi - 1] */
    while (lo < hi) {
        size_t mid = lo + (hi - lo) / 2;
        if (a[mid] < key)
            lo = mid + 1;
        else if (a[mid] > key)
            hi = mid;
        else
            return (int)mid;
    }
    return -1;
}

static int cmp_int(const void *x, const void *y)
{
    int a = *(const int *)x, b = *(const int *)y;
    return (a > b) - (a < b);
}

int main(void)
{
    int a[] = { 2, 5, 8, 12, 16, 23, 38, 56, 72, 91 };
    size_t n = sizeof a / sizeof a[0];
    printf("find_index(23) = %d\\n", find_index(a, n, 23));
    printf("find_index(4)  = %d\\n", find_index(a, n, 4));

    int key = 23;
    int *p = bsearch(&key, a, n, sizeof a[0], cmp_int);
    printf("bsearch(23): %s, index %td\\n", p ? "found" : "not found", p ? p - a : -1);
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'The faded cells are outside the window. Type your own sorted list and key, then try an unsorted list to see the search miss.' },
  { t: 'visual', name: 'implLab', preset: 'bsearch' },
  { t: 'sub', text: 'Edge cases' },
  { t: 'list', items: [
    '**Empty array** (`n == 0`): the loop does not run; -1.',
    '**Key smaller than all / larger than all**: the window shrinks to the start / the end; -1.',
    '**Duplicates**: any matching index may be returned, not necessarily the first. The standard bsearch makes the same (lack of) promise.',
    '**Unsorted input**: no crash, just wrong answers. Sort first with `qsort`.',
    '**Off-by-one bugs**: mixing a closed window (`hi = n - 1`) with `while (lo < hi)` misses the last candidate; the exercise has exactly that bug.',
  ] },
  { t: 'sub', text: 'Compared with bsearch' },
  { t: 'table', head: ['', '`find_index`', '`bsearch`'], rows: [['Element type', '`int` only', 'any: `void *` + size + comparator'], ['Result', 'index or -1', 'pointer or `NULL`'], ['Speed', 'same O(log n)', 'one function call per comparison']] },
  { t: 'exercise', id: 'build-ex-bsearch', kind: 'fix', level: 'medium', title: 'The search that never finds the last element',
    task: '`find_index` sometimes reports a key as missing although it is in the array, for example the last element. Fix it. The first input line is the count n, the second the n sorted numbers, then each further number is a key to look up. For keys `91` and `4` in the array `2 5 8 12 16 23 38 56 72 91`, the program prints `91 at 9` and `4 not found`.',
    starter: `#include <stdio.h>

int find_index(const int *a, size_t n, int key)
{
    if (n == 0)
        return -1;
    size_t lo = 0, hi = n - 1;
    while (lo < hi) {
        size_t mid = lo + (hi - lo) / 2;
        if (a[mid] < key)
            lo = mid + 1;
        else if (a[mid] > key)
            hi = mid;
        else
            return (int)mid;
    }
    return -1;
}

int main(void)
{
    int a[100], key;
    size_t n;
    if (scanf("%zu", &n) != 1 || n > 100)
        return 1;
    for (size_t i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return 1;
    while (scanf("%d", &key) == 1) {
        int i = find_index(a, n, key);
        if (i >= 0)
            printf("%d at %d\\n", key, i);
        else
            printf("%d not found\\n", key);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>

int find_index(const int *a, size_t n, int key)
{
    size_t lo = 0, hi = n;
    while (lo < hi) {
        size_t mid = lo + (hi - lo) / 2;
        if (a[mid] < key)
            lo = mid + 1;
        else if (a[mid] > key)
            hi = mid;
        else
            return (int)mid;
    }
    return -1;
}

int main(void)
{
    int a[100], key;
    size_t n;
    if (scanf("%zu", &n) != 1 || n > 100)
        return 1;
    for (size_t i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return 1;
    while (scanf("%d", &key) == 1) {
        int i = find_index(a, n, key);
        if (i >= 0)
            printf("%d at %d\\n", key, i);
        else
            printf("%d not found\\n", key);
    }
    return 0;
}
`,
    tests: [{ stdin: '10\n2 5 8 12 16 23 38 56 72 91\n91 4\n' }, { stdin: '1\n7\n7 8\n', label: 'one element' }, { stdin: '0\n\n5\n', label: 'empty array' }, { stdin: '5\n-9 -3 0 4 10\n-9 10 0 1\n' },
      { stdin: '6 1 3 5 7 9 11\n11 1 6 12 0\n', fn: true, label: 'find_index called directly on every key' }],
    harness: `#include <stdio.h>
int main(void)
{
    int a[100], key;
    size_t n;
    if (scanf("%zu", &n) != 1 || n > 100)
        return 2;
    for (size_t i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return 2;
    while (scanf("%d", &key) == 1)
        printf("find_index(%d) = %d\\n", key, find_index(a, n, key));
    return 0;
}
`,
    hints: ['With `hi = n - 1` the window `[lo, hi]` is closed, but `while (lo < hi)` stops when one candidate is left without looking at it.', 'Either use a half-open window (`hi = n`, `while (lo < hi)`, `hi = mid`), or a closed one with `while (lo <= hi)` and `hi = mid - 1` (careful: `mid - 1` wraps when mid is 0).'],
    explain: 'The half-open window `[lo, hi)` is the easiest to get right: it starts as `[0, n)`, an empty window means `lo == hi`, and `n == 0` needs no special case.' },

  /* ───────────────────────── classification ───────────────────────── */
  { t: 'h', slug: 'character-classification', text: 'Character classification: isdigit, isalpha, toupper', id: 'build-ctype' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Decide whether a character is a digit, a letter, white space, upper or lower case, and convert letters between cases. In ASCII each group has consecutive codes, so a range test is enough ([[ascii]]).' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'table', head: ['Test', 'Range', 'Codes'], rows: [
    ['digit', "`'0'` to `'9'`", '48–57'],
    ['upper-case letter', "`'A'` to `'Z'`", '65–90'],
    ['lower-case letter', "`'a'` to `'z'`", '97–122'],
    ['white space', "`' '`, and `'\\t'` to `'\\r'`", '32, 9–13'],
    ['to upper case', "lower-case: `c - 'a' + 'A'` (subtract 32)", ''],
  ] },
  { t: 'example', id: 'build-ctype-1', title: 'Hand-written tests compared with <ctype.h>', explain: 'Every character of "Room 42b!" is classified both ways; the columns agree. In the "C" locale used by every program until it calls `setlocale`, the standard functions give the same answers for ASCII. The program passes `(unsigned char)` values: the `<ctype.h>` functions require a value that is `EOF` or fits in `unsigned char`, and a negative `char` (bytes above 127 on x86-64) is undefined behaviour for them.',
    code: `#include <ctype.h>
#include <stdio.h>

int is_digit_c(int c) { return c >= '0' && c <= '9'; }
int is_upper_c(int c) { return c >= 'A' && c <= 'Z'; }
int is_lower_c(int c) { return c >= 'a' && c <= 'z'; }
int is_alpha_c(int c) { return is_upper_c(c) || is_lower_c(c); }
int is_space_c(int c) { return c == ' ' || (c >= '\\t' && c <= '\\r'); }
int to_upper_c(int c) { return is_lower_c(c) ? c - 'a' + 'A' : c; }

int main(void)
{
    const char *s = "Room 42b!";
    printf("char  digit alpha space upper | ctype: digit alpha space upper\\n");
    for (const char *p = s; *p != '\\0'; p++) {
        unsigned char c = (unsigned char)*p;
        printf("'%c'   %d     %d     %d     %c     |        %d     %d     %d     %c\\n",
               c, is_digit_c(c), is_alpha_c(c), is_space_c(c), to_upper_c(c),
               !!isdigit(c), !!isalpha(c), !!isspace(c), toupper(c));
    }
    return 0;
}
` },
  { t: 'sub', text: 'Step by step: pointer movement and variable changes' },
  { t: 'p', text: 'The lab classifies each character of your text, counts digits, letters and spaces, and writes the upper-case version into a second array.' },
  { t: 'visual', name: 'implLab', preset: 'classify' },
  { t: 'sub', text: 'Edge cases and comparison' },
  { t: 'list', items: [
    '**Return values**: the standard `isdigit` returns *non-zero* for true, not necessarily 1 (glibc returns values like 2048). Test it with `if (isdigit(c))`, never `== 1`; `!!` turns it into 0 or 1.',
    '**Locales**: after `setlocale(LC_ALL, "")`, `isalpha` may accept letters such as `é` in a single-byte locale. The hand-written versions are ASCII only ([[fn:setlocale-localeconv]]).',
    '**Speed**: glibc looks the answer up in a table instead of comparing ranges.',
    '**Negative `char`**: `isdigit(s[i])` with a byte above 127 is undefined; always cast to `unsigned char`. Full reference: [[fn:ctype-tests]], [[fn:toupper-tolower]].',
  ] },
  { t: 'exercise', id: 'build-ex-ctype', kind: 'write', level: 'medium', title: 'Hexadecimal digits by hand',
    task: 'Write `int hex_value(int c)` that returns the value of a hexadecimal digit (`0`–`9` → 0–9, `a`–`f` and `A`–`F` → 10–15) or -1 for any other character, using range tests only (no `<ctype.h>`, no `strtol`). Then use it in `main` to convert each word of the input: `1F` → `1F = 31`, `ff` → `ff = 255`, and a word with a non-hex character prints `xyz is not hex`. Words have at most 7 digits.',
    starter: `#include <stdio.h>

/* TODO: write hex_value */

int main(void)
{
    char word[16];
    while (scanf("%7s", word) == 1) {
        /* TODO: convert word, or report that it is not hex */
    }
    return 0;
}
`,
    solution: `#include <stdio.h>

int hex_value(int c)
{
    if (c >= '0' && c <= '9')
        return c - '0';
    if (c >= 'a' && c <= 'f')
        return c - 'a' + 10;
    if (c >= 'A' && c <= 'F')
        return c - 'A' + 10;
    return -1;
}

int main(void)
{
    char word[16];
    while (scanf("%7s", word) == 1) {
        long value = 0;
        int ok = 1;
        for (const char *p = word; *p != '\\0'; p++) {
            int d = hex_value((unsigned char)*p);
            if (d < 0) {
                ok = 0;
                break;
            }
            value = value * 16 + d;
        }
        if (ok)
            printf("%s = %ld\\n", word, value);
        else
            printf("%s is not hex\\n", word);
    }
    return 0;
}
`,
    tests: [{ stdin: '1F ff\n' }, { stdin: 'xyz 10\n' }, { stdin: '0 FFFFFFF 7a\n' }, { stdin: 'g G 9\n', label: 'just past the hex letters' },
      { stdin: '0123456789abcdefABCDEFgG/:@`\n', fn: true, label: 'hex_value of every character in the line' }],
    harness: `#include <stdio.h>
int main(void)
{
    int c;
    while ((c = getchar()) != EOF && c != '\\n')
        printf("hex_value('%c') = %d\\n", c, hex_value(c));
    printf("hex_value(-1) = %d, hex_value(200) = %d\\n", hex_value(-1), hex_value(200));
    return 0;
}
`,
    hints: ['Three ranges: digits, lower-case a–f, upper-case A–F.', 'For a letter, the value is `c - \'a\' + 10` (or with `\'A\'`).', 'The characters just outside the ranges (`/`, `:`, `@`, `` ` ``, `g`, `G`) are the classic off-by-one tests.'],
    explain: 'The harness tests the neighbours of every range: `/` is just before `0`, `:` just after `9`, `@` before `A`, `` ` `` before `a`, `g` after `f`.' },

  /* ───────────────────────── simplified printf ───────────────────────── */
  { t: 'h', slug: 'simplified-printf', text: 'Printing numbers and strings with putchar only', id: 'build-printf' },
  { t: 'sub', text: 'Problem' },
  { t: 'p', text: 'Write the output helpers a printf-like function is built from: print a string, an `int` and an `unsigned int` in hex, using nothing but `putchar`. The variadic lesson then combines them with a format string and `va_arg` into a small printf: see [[mini-printf]]. This page builds the pieces.' },
  { t: 'sub', text: 'Algorithm' },
  { t: 'list', items: [
    '`put_str`: `putchar` each byte until `\'\\0\'`.',
    '`put_uint_base`: print the digits of `u / base` first (recursively), then the last digit `u % base`. Recursion reverses the order for free ([[recursion]]); the depth is at most 32.',
    '`put_int`: print `-` for negative values, then the magnitude as an `unsigned int` (so INT_MIN works, as in `int_to_str`).',
  ] },
  { t: 'sub', text: 'Initial memory state' },
  { t: 'p', text: 'There is no buffer of our own: each character goes straight to `putchar`, which puts it in the `stdout` buffer ([[streams-buffers]]). The only state is the call stack of `put_uint_base`: printing 407 makes three nested calls, for 407, 40 and 4.' },
  { t: 'example', id: 'build-printf-1', title: 'put_str, put_int and put_hex', explain: 'Each line is printed twice: by the helpers and by `printf`, and they agree. 407 is printed as: the call for 407 first calls itself for 40, which calls itself for 4; the innermost call prints `4`, then each call returns and prints its own last digit, `0` then `7`. INT_MIN is printed correctly through the unsigned magnitude. 48879 in hex is `beef`.',
    code: `#include <limits.h>
#include <stdio.h>

void put_str(const char *s)
{
    while (*s != '\\0')
        putchar(*s++);
}

void put_uint_base(unsigned int u, unsigned int base)
{
    if (u >= base)
        put_uint_base(u / base, base);
    putchar("0123456789abcdef"[u % base]);
}

void put_int(int v)
{
    unsigned int u = (unsigned int)v;
    if (v < 0) {
        putchar('-');
        u = 0u - u;
    }
    put_uint_base(u, 10);
}

int main(void)
{
    put_str("407 -> "); put_int(407); put_str("\\n");
    printf("407 -> %d\\n", 407);
    put_str("min -> "); put_int(INT_MIN); put_str("\\n");
    printf("min -> %d\\n", INT_MIN);
    put_str("hex -> "); put_uint_base(48879u, 16); put_str("\\n");
    printf("hex -> %x\\n", 48879u);
    return 0;
}
` },
  { t: 'sub', text: 'Step by step' },
  { t: 'p', text: 'The digit loop of `put_int` is the same as in `int_to_str` (only the order trick differs), so the integer-to-string preset of the lab shows its steps; for the format-string walk, see the variable argument lab in [[mini-printf]].' },
  { t: 'visual', name: 'implLab', preset: 'itoa' },
  { t: 'sub', text: 'Edge cases and comparison' },
  { t: 'list', items: [
    '**0** prints `0`: the recursion stops immediately and prints `"0123456789abcdef"[0]`.',
    '**INT_MIN**: handled through the unsigned magnitude.',
    '**Speed**: one `putchar` per character is fine because `stdout` is buffered; the real printf formats into a buffer and copies it in one go.',
    'The real [[fn:printf]] also handles widths, precision, flags, `long`, floating point and returns the count of characters; [[format-string]] explains how it reads the format.',
  ] },
  { t: 'exercise', id: 'build-ex-printf', kind: 'complete', level: 'hard', title: 'put_int without printf',
    task: 'Complete `put_int` so that it prints any `int` in decimal using only `putchar` (no `printf`, no arrays of digits needed: recursion is enough). `main` reads integers and prints each one between brackets through `put_int`. INT_MIN (-2147483648) must work.',
    starter: `#include <limits.h>
#include <stdio.h>

void put_int(int v)
{
    /* TODO: print v with putchar only */
    (void)v;
}

int main(void)
{
    int v;
    while (scanf("%d", &v) == 1) {
        putchar('[');
        put_int(v);
        putchar(']');
        putchar('\\n');
    }
    return 0;
}
`,
    solution: `#include <limits.h>
#include <stdio.h>

static void put_uint(unsigned int u)
{
    if (u >= 10)
        put_uint(u / 10);
    putchar('0' + (int)(u % 10));
}

void put_int(int v)
{
    unsigned int u = (unsigned int)v;
    if (v < 0) {
        putchar('-');
        u = 0u - u;
    }
    put_uint(u);
}

int main(void)
{
    int v;
    while (scanf("%d", &v) == 1) {
        putchar('[');
        put_int(v);
        putchar(']');
        putchar('\\n');
    }
    return 0;
}
`,
    tests: [{ stdin: '407\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '-58 10 -1\n' }, { stdin: '2147483647 -2147483648\n', label: 'INT_MAX and INT_MIN' },
      { stdin: '9 -10 100000 -2147483648\n', fn: true, label: 'put_int called directly, output compared with printf' }],
    harness: `#include <stdio.h>
int main(void)
{
    int v;
    while (scanf("%d", &v) == 1) {
        printf("printf: %d  put_int: ", v);
        fflush(stdout);
        put_int(v);
        printf("\\n");
    }
    return 0;
}
`,
    hints: ['Print the sign, then the magnitude as an `unsigned int`: `0u - (unsigned int)v` is the magnitude even for INT_MIN.', 'For the digits: if the number has more than one digit, first print `u / 10` (a recursive call), then the digit `u % 10`.'],
    explain: 'Recursion prints the most significant digit first without any array. `-v` would overflow for INT_MIN, so the magnitude is computed in unsigned arithmetic, which wraps around by definition.' },
];
