import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared input convention for this module: whole lines read with fgets (at most 200 characters are used),
   newline stripped with strcspn. A missing line (end of input) is treated as an empty string. */

export const lesson: Lesson = {
  id: 'practice-strings',
  group: 'Practice',
  title: 'Practice: string programs',
  icon: 'TextCursorInput',
  color: '#a61e4d',
  tagline: 'Thirteen programs on C strings: length, reversing, counting, comparing, joining, searching and validating, most with your own versions of the library functions.',
  minutes: 120,
  keyPoints: [
    'A C string is a `char` array ending in `\'\\0\'`; every loop over it stops at that byte, never at a guessed length.',
    'Read lines with `fgets` and remove the newline with `line[strcspn(line, "\\n")] = \'\\0\';`.',
    'Writing into a buffer needs its size: copy at most size - 1 characters and always add the terminator.',
    'Pass `(unsigned char)c` to the `<ctype.h>` functions; a negative `char` is undefined behaviour for them.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads whole lines from standard input with `fgets` into a buffer of 202 bytes, so at most 200 characters of a line are used, and strips the newline with `line[strcspn(line, "\\n")] = \'\\0\';`. If a line is missing (the input ends early), it is treated as an empty string. Programs that read two lines discard the rest of an over-long first line so that it does not spill into the second. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output must match the output of a reference solution exactly. Strings are explained in [[c-string]] and [[string-loops]]; reading lines in [[line-input]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'ps-length', level: 'easy', title: 'Manual string length', uses: ['c-string', 'string-loops'],
      task: 'Read one line and print `length N`, where N is the number of characters before the terminating `\'\\0\'` (spaces count). Count them with your own loop: do not call `strlen`.',
      solution: `#include <stdio.h>
#include <string.h>

static size_t my_strlen(const char *s)
{
    size_t n = 0;
    while (s[n] != '\\0')
        n++;
    return n;
}

int main(void)
{
    char line[202];
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    printf("length %zu\\n", my_strlen(line));
    return 0;
}`,
      tests: [{ stdin: 'hello world\n' }, { stdin: '  a  \n', label: 'spaces count' }, { stdin: '\n', label: 'empty line' }, { stdin: '', label: 'no input' }, { stdin: 'a\tb, c!\n', label: 'tabs and punctuation count' }, { stdin: 'x'.repeat(200) + '\n', label: '200 characters' }],
      hints: ['Walk an index forward until `s[n]` is `\'\\0\'`.', 'Use `size_t` for lengths and print it with `%zu`.'] }),
    practice({ id: 'ps-reverse', level: 'easy', title: 'Reverse a string', uses: ['string-loops', 'array-indexing'],
      task: 'Read one line, reverse it in place and print it. An empty line prints an empty line.',
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[202];
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    size_t len = strlen(line);
    for (size_t i = 0, j = len; i + 1 < j; i++, j--) {
        char t = line[i];
        line[i] = line[j - 1];
        line[j - 1] = t;
    }
    printf("%s\\n", line);
    return 0;
}`,
      tests: [{ stdin: 'stressed\n' }, { stdin: 'C is fun!\n' }, { stdin: 'x\n', label: 'one character' }, { stdin: '\n', label: 'empty line' }, { stdin: 'ab\n', label: 'two characters' }, { stdin: 'end  \n', label: 'trailing spaces move to the front' }],
      hints: ['Swap from both ends towards the middle.', 'With `size_t`, `len - 1` wraps round for an empty string; keep j one past the right-hand index instead.'] }),
    practice({ id: 'ps-vowels', level: 'easy', title: 'Count vowels and consonants', uses: ['string-loops', 'text-processing'],
      task: 'Read one line and print `vowels V` and `consonants C` on two lines. Only letters are counted, upper and lower case alike; a, e, i, o and u are vowels and every other letter is a consonant. Digits, spaces and punctuation are ignored.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[202];
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    int vowels = 0, consonants = 0;
    for (size_t i = 0; line[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)line[i];
        if (!isalpha(c))
            continue;
        if (strchr("aeiou", tolower(c)))
            vowels++;
        else
            consonants++;
    }
    printf("vowels %d\\nconsonants %d\\n", vowels, consonants);
    return 0;
}`,
      tests: [{ stdin: 'Hello, World!\n' }, { stdin: 'AEIOU xyz 123\n' }, { stdin: '\n', label: 'empty line' }, { stdin: 'Rhythm & Blues: Y2K\n', label: 'y is a consonant' }, { stdin: '', label: 'no input' }],
      hints: ['Skip anything for which `isalpha` is false.', '`tolower` lets one test cover both cases.'] }),
    practice({ id: 'ps-words', level: 'easy', title: 'Count words', uses: ['string-loops', 'text-processing'],
      task: 'Read one line and print `words N`. A word is a run of characters that are not white space, so several spaces in a row, or spaces at the start or end, do not create extra words.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[202];
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    int words = 0, in_word = 0;
    for (size_t i = 0; line[i] != '\\0'; i++) {
        if (isspace((unsigned char)line[i])) {
            in_word = 0;
        } else if (!in_word) {
            in_word = 1;
            words++;
        }
    }
    printf("words %d\\n", words);
    return 0;
}`,
      tests: [{ stdin: 'the quick brown fox\n' }, { stdin: '   lots   of\tspace   \n', label: 'extra white space' }, { stdin: '    \n', label: 'only spaces' }, { stdin: '', label: 'no input' }, { stdin: 'word\n', label: 'one word' }, { stdin: 'x,y z!\n', label: 'punctuation is part of a word' }],
      hints: ['Count a word when a non-space character follows a space (or the start of the line).', 'Keep an `in_word` flag rather than counting spaces.'] }),
    practice({ id: 'ps-case', level: 'easy', title: 'Convert uppercase and lowercase', uses: ['string-loops', 'text-processing'],
      task: 'Read one line and print three lines: `upper: ` followed by the line in upper case, `lower: ` followed by it in lower case, and `swapped: ` followed by it with the case of every letter swapped. Characters that are not letters are unchanged. Use `toupper` and `tolower` from `<ctype.h>`, passing each character as `unsigned char`.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[202];
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    printf("upper: ");
    for (size_t i = 0; line[i] != '\\0'; i++)
        putchar(toupper((unsigned char)line[i]));
    printf("\\nlower: ");
    for (size_t i = 0; line[i] != '\\0'; i++)
        putchar(tolower((unsigned char)line[i]));
    printf("\\nswapped: ");
    for (size_t i = 0; line[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)line[i];
        putchar(isupper(c) ? tolower(c) : toupper(c));
    }
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: 'Hello, World 42!\n' }, { stdin: 'already lower\n' }, { stdin: '\n', label: 'empty line' }, { stdin: 'SHOUT IT\n', label: 'all upper case' }, { stdin: '@AZ[ `az{\n', label: 'characters next to the letters' }],
      hints: ['A plain `char` can be negative, and passing a negative value (other than EOF) to `toupper` is undefined behaviour: cast to `unsigned char` first.', '`toupper` returns non-letters unchanged, so no extra test is needed.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'ps-palindrome', level: 'medium', title: 'Palindrome', uses: ['string-loops', 'text-processing'],
      task: 'Read lines until the end of input. For each line print `palindrome` or `not palindrome`. Case does not matter and only letters and digits are compared: spaces and punctuation are skipped. A line with no letters or digits (including an empty line) counts as a palindrome.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

static int is_palindrome(const char *s)
{
    size_t i = 0, j = strlen(s);
    while (1) {
        while (i < j && !isalnum((unsigned char)s[i]))
            i++;
        while (j > i && !isalnum((unsigned char)s[j - 1]))
            j--;
        if (j - i < 2)
            return 1;
        if (tolower((unsigned char)s[i]) != tolower((unsigned char)s[j - 1]))
            return 0;
        i++;
        j--;
    }
}

int main(void)
{
    char line[202];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\\n")] = '\\0';
        printf(is_palindrome(line) ? "palindrome\\n" : "not palindrome\\n");
    }
    return 0;
}`,
      tests: [{ stdin: 'racecar\nA man, a plan, a canal: Panama\nhello\n' }, { stdin: 'No lemon, no melon\nab\n12321\n' }, { stdin: '\n...\n', label: 'empty and punctuation only' }, { stdin: 'Aa\nx\nabca\n', label: 'case, one character, near miss' }, { stdin: 'Was it a car or a cat I saw?\n1a2\na1a\n', label: 'digits are compared' }],
      hints: ['Use two indices that move inwards, each skipping characters for which `isalnum` is false.', 'Compare `tolower` of both characters.'] }),
    practice({ id: 'ps-frequency', level: 'medium', title: 'Character frequency', uses: ['string-loops', 'array-indexing'],
      task: 'Read one line and count each letter, ignoring case (so `A` and `a` are the same letter). Print one line `letter count` for each letter that occurs, in alphabetical order, with the letter in lower case. If the line has no letters, print `no letters`.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[202];
    int count[26] = {0};
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    for (size_t i = 0; line[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)line[i];
        if (c >= 'a' && c <= 'z')
            count[c - 'a']++;
        else if (c >= 'A' && c <= 'Z')
            count[c - 'A']++;
    }
    int any = 0;
    for (int k = 0; k < 26; k++) {
        if (count[k]) {
            printf("%c %d\\n", 'a' + k, count[k]);
            any = 1;
        }
    }
    if (!any)
        printf("no letters\\n");
    return 0;
}`,
      tests: [{ stdin: 'Hello World\n' }, { stdin: 'AaBbAa!!\n', label: 'mixed case' }, { stdin: '123 ?\n', label: 'no letters' }, { stdin: 'Zz za\n', label: 'first and last letters' }, { stdin: '', label: 'no input' }],
      hints: ['An array of 26 counters indexed by `c - \'a\'` is enough.', 'Check the range before indexing, so that other characters never produce an index outside 0..25.'] }),
    practice({ id: 'ps-dedup', level: 'medium', title: 'Remove duplicate characters', uses: ['string-loops', 'string-copy'],
      task: 'Read one line and remove every repeated character in place, keeping only its first occurrence and the original order. Case matters (`a` and `A` are different) and spaces are characters too. Print the result.',
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[202];
    unsigned char seen[256] = {0};
    if (!fgets(line, sizeof line, stdin))
        line[0] = '\\0';
    line[strcspn(line, "\\n")] = '\\0';
    size_t k = 0;
    for (size_t i = 0; line[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)line[i];
        if (!seen[c]) {
            seen[c] = 1;
            line[k++] = line[i];
        }
    }
    line[k] = '\\0';
    printf("%s\\n", line);
    return 0;
}`,
      tests: [{ stdin: 'programming\n' }, { stdin: 'Aa aA bb\n', label: 'case and spaces' }, { stdin: '\n', label: 'empty line' }, { stdin: 'aaaa\n', label: 'all the same' }, { stdin: 'abcabc\n', label: 'repeats far apart' }],
      hints: ['Keep a table of 256 flags indexed by `(unsigned char)c`.', 'Use a write index k and put `\'\\0\'` at `line[k]` at the end.'] }),
    practice({ id: 'ps-compare', level: 'medium', title: 'String comparison', uses: ['string-compare', 'string-loops'],
      task: 'Write `int my_strcmp(const char *a, const char *b)` that works like `strcmp`: it returns a negative value, 0 or a positive value, comparing characters as `unsigned char` until they differ or a string ends. Read two lines and print `first < second`, `equal` or `first > second`.',
      solution: `#include <stdio.h>
#include <string.h>

static void read_line(char *buf, int size)
{
    if (!fgets(buf, size, stdin)) {
        buf[0] = '\\0';
        return;
    }
    if (strchr(buf, '\\n') == NULL) {
        int c;
        while ((c = getchar()) != '\\n' && c != EOF)
            ;
    }
    buf[strcspn(buf, "\\n")] = '\\0';
}

static int my_strcmp(const char *a, const char *b)
{
    const unsigned char *p = (const unsigned char *)a;
    const unsigned char *q = (const unsigned char *)b;
    while (*p != '\\0' && *p == *q) {
        p++;
        q++;
    }
    return *p - *q;
}

int main(void)
{
    char a[202], b[202];
    read_line(a, sizeof a);
    read_line(b, sizeof b);
    int r = my_strcmp(a, b);
    if (r < 0)
        printf("first < second\\n");
    else if (r > 0)
        printf("first > second\\n");
    else
        printf("equal\\n");
    return 0;
}`,
      tests: [{ stdin: 'apple\napples\n', label: 'prefix' }, { stdin: 'Zebra\napple\n', label: 'upper case sorts first' }, { stdin: 'same text\nsame text\n' }, { stdin: '\nx\n', label: 'empty first line' }, { stdin: 'apples\napple\n', label: 'longer first' }, { stdin: '\n\n', label: 'both empty' }, { stdin: 'é\nz\n', label: 'bytes above 127 compare as unsigned' }],
      hints: ['Advance while the characters are equal and the first string has not ended.', 'The result is the difference of the first pair that differs, read as `unsigned char`; the terminator counts as 0.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'ps-anagram', level: 'hard', title: 'Anagram', uses: ['string-loops', 'text-processing'],
      task: 'Read two lines and print `anagrams` if they contain the same letters the same number of times, otherwise `not anagrams`. Case does not matter and everything that is not a letter is ignored, so two lines with no letters are anagrams.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

static void read_line(char *buf, int size)
{
    if (!fgets(buf, size, stdin)) {
        buf[0] = '\\0';
        return;
    }
    if (strchr(buf, '\\n') == NULL) {
        int c;
        while ((c = getchar()) != '\\n' && c != EOF)
            ;
    }
    buf[strcspn(buf, "\\n")] = '\\0';
}

static void count_letters(const char *s, int count[26])
{
    for (size_t i = 0; s[i] != '\\0'; i++) {
        unsigned char c = (unsigned char)s[i];
        if (c >= 'a' && c <= 'z')
            count[c - 'a']++;
        else if (c >= 'A' && c <= 'Z')
            count[c - 'A']++;
    }
}

int main(void)
{
    char a[202], b[202];
    int ca[26] = {0}, cb[26] = {0};
    read_line(a, sizeof a);
    read_line(b, sizeof b);
    count_letters(a, ca);
    count_letters(b, cb);
    printf(memcmp(ca, cb, sizeof ca) == 0 ? "anagrams\\n" : "not anagrams\\n");
    return 0;
}`,
      tests: [{ stdin: 'Listen\nSilent\n' }, { stdin: 'Dormitory\ndirty room!\n', label: 'spaces and punctuation' }, { stdin: 'aab\nabb\n', label: 'same letters, different counts' }, { stdin: '\n\n', label: 'two empty lines' }, { stdin: 'abc\nab\n', label: 'one letter missing' }, { stdin: 'zz\nZZz\n', label: 'letter z, different counts' }],
      hints: ['Count the letters of each line into an array of 26 and compare the two arrays.', 'Sorting the letters also works but counting is simpler and faster.'] }),
    practice({ id: 'ps-concat', level: 'hard', title: 'String concatenation', uses: ['string-copy', 'string-bugs'],
      task: 'Write `int my_strcat(char *dest, size_t size, const char *src)` that appends `src` to the string already in `dest`, where `size` is the total size of the `dest` buffer. It copies only what fits, always leaves `dest` terminated, and returns 1 if anything was cut off, otherwise 0. Read two lines; start with an empty buffer `char out[16]` and append the first line, then the second. Print `result: ` followed by the buffer, and then `truncated` on a second line if either call cut anything off.',
      solution: `#include <stdio.h>
#include <string.h>

static void read_line(char *buf, int size)
{
    if (!fgets(buf, size, stdin)) {
        buf[0] = '\\0';
        return;
    }
    if (strchr(buf, '\\n') == NULL) {
        int c;
        while ((c = getchar()) != '\\n' && c != EOF)
            ;
    }
    buf[strcspn(buf, "\\n")] = '\\0';
}

static int my_strcat(char *dest, size_t size, const char *src)
{
    size_t d = 0;
    while (d < size && dest[d] != '\\0')
        d++;
    if (d == size)
        return 1; /* dest was not terminated within size: append nothing */
    size_t i = 0;
    while (src[i] != '\\0' && d + 1 < size)
        dest[d++] = src[i++];
    dest[d] = '\\0';
    return src[i] != '\\0';
}

int main(void)
{
    char a[202], b[202];
    char out[16] = "";
    read_line(a, sizeof a);
    read_line(b, sizeof b);
    int cut = my_strcat(out, sizeof out, a);
    cut |= my_strcat(out, sizeof out, b);
    printf("result: %s\\n", out);
    if (cut)
        printf("truncated\\n");
    return 0;
}`,
      tests: [{ stdin: 'Hello, \nworld\n' }, { stdin: 'concatenation\nis easy\n', label: 'too long' }, { stdin: '0123456789abcde\n\n', label: 'exactly fills the buffer' }, { stdin: '\n\n', label: 'both empty' },
        { stdin: 'Hello, \nworld!!!\n', label: 'second line fills exactly' }, { stdin: 'Hello, \nworld!!!!\n', label: 'one character too many' },
        { fn: true, stdin: '4 ab cdef\n', label: 'my_strcat: cut off, nothing written past size' }, { fn: true, stdin: '4 abc x\n', label: 'my_strcat: buffer already full' },
        { fn: true, stdin: '1 - x\n', label: 'my_strcat: size 1' }, { fn: true, stdin: '8 abc -\n', label: 'my_strcat: empty src' }],
      harness: `#include <stdio.h>
#include <string.h>
int my_strcat(char *dest, size_t size, const char *src);
int main(void)
{
    /* input: size, the starting contents of dest and src ("-" means an empty string) */
    size_t size;
    char start[16], src[16], buf[32];
    if (scanf("%zu %15s %15s", &size, start, src) != 3) return 2;
    if (strcmp(start, "-") == 0) start[0] = '\\0';
    if (strcmp(src, "-") == 0) src[0] = '\\0';
    memset(buf, '#', sizeof buf - 1);
    buf[sizeof buf - 1] = '\\0';
    strcpy(buf, start);
    int r = my_strcat(buf, size, src);
    int clean = 1;
    for (size_t i = size; i < sizeof buf - 1; i++)
        if (buf[i] != '#') clean = 0;
    printf("my_strcat(\\"%s\\", %zu, \\"%s\\") returned %d, dest \\"%s\\"%s\\n", start, size, src, r, buf,
           clean ? "" : ", wrote past the end of the buffer");
    return 0;
}
`,
      hints: ['Find the end of `dest` first, then copy while there is still room for the terminator (`d + 1 < size`).', 'Something was cut off exactly when `src[i]` is not `\'\\0\'` after the copy loop.'] }),
    practice({ id: 'ps-substring', level: 'hard', title: 'Substring search', uses: ['string-loops', 'nested-loops'],
      task: 'Write `long find(const char *text, const char *pat)` that returns the index of the first occurrence of `pat` in `text`, or -1, without calling `strstr`. Read the text from the first line and the pattern from the second. Print `found at index i` or `not found`, and on a second line `occurrences N` with the number of (possibly overlapping) occurrences. An empty pattern is found at index 0 and is reported as `occurrences 0`.',
      solution: `#include <stdio.h>
#include <string.h>

static void read_line(char *buf, int size)
{
    if (!fgets(buf, size, stdin)) {
        buf[0] = '\\0';
        return;
    }
    if (strchr(buf, '\\n') == NULL) {
        int c;
        while ((c = getchar()) != '\\n' && c != EOF)
            ;
    }
    buf[strcspn(buf, "\\n")] = '\\0';
}

/* Does pat occur at the very start of s? */
static int starts_with(const char *s, const char *pat)
{
    size_t j = 0;
    while (pat[j] != '\\0' && s[j] == pat[j])
        j++;
    return pat[j] == '\\0';
}

static long find(const char *text, const char *pat)
{
    for (size_t i = 0; ; i++) {
        if (starts_with(text + i, pat))
            return (long)i;
        if (text[i] == '\\0')
            return -1;
    }
}

int main(void)
{
    char text[202], pat[202];
    read_line(text, sizeof text);
    read_line(pat, sizeof pat);
    long at = find(text, pat);
    if (at >= 0)
        printf("found at index %ld\\n", at);
    else
        printf("not found\\n");
    int count = 0;
    if (pat[0] != '\\0')
        for (size_t i = 0; text[i] != '\\0'; i++)
            if (starts_with(text + i, pat))
                count++;
    printf("occurrences %d\\n", count);
    return 0;
}`,
      tests: [{ stdin: 'the cat sat on the mat\nat\n' }, { stdin: 'aaaa\naa\n', label: 'overlapping' }, { stdin: 'short\nshorter\n', label: 'pattern longer than text' }, { stdin: 'abc\n\n', label: 'empty pattern' }, { stdin: 'hello world\nworld\n', label: 'match at the end' }, { stdin: 'aab\nab\n', label: 'partial match first' }],
      hints: ['`starts_with` stops at the first mismatch; if `s` ends first, `s[j]` is `\'\\0\'` and cannot equal a non-empty `pat[j]`, so it never reads past the end.', 'Check position i before testing for the end of the text, so that an empty pattern is found at the end of an empty text.'] }),
    practice({ id: 'ps-numeric', level: 'hard', title: 'Validate numeric strings', uses: ['input-validation', 'string-loops'],
      task: 'Read lines until the end of input. A line is a valid integer if it is an optional `+` or `-` followed by one or more digits and nothing else (no spaces). For each line print `valid`, or one of: `invalid: empty`, `invalid: sign without digits`, or `invalid: unexpected \'c\' at position i` for the first bad character c (positions start at 0). The size of the number is not checked.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[202];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\\n")] = '\\0';
        size_t i = 0;
        if (line[0] == '\\0') {
            printf("invalid: empty\\n");
            continue;
        }
        if (line[0] == '+' || line[0] == '-')
            i = 1;
        if (line[i] == '\\0') {
            printf("invalid: sign without digits\\n");
            continue;
        }
        while (isdigit((unsigned char)line[i]))
            i++;
        if (line[i] != '\\0')
            printf("invalid: unexpected '%c' at position %zu\\n", line[i], i);
        else
            printf("valid\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '42\n-17\n+0\n007\n', label: 'valid forms' }, { stdin: '\n-\n+\n', label: 'empty and lone signs' }, { stdin: '12a3\n 5\n3.14\n--2\n', label: 'bad characters' }, { stdin: '123456789012345678901234567890\n-0\n', label: 'size not checked' }, { stdin: '12 \n1+2\n+-1\nx\n', label: 'trailing space and misplaced signs' }],
      hints: ['Skip one optional sign, then require at least one digit, then require the end of the string.', 'Pass `(unsigned char)line[i]` to `isdigit`.'] }),
  ],
};
