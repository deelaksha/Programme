import type { CatalogFamily } from './types';

/** Non-stdio library function families. Merged into lib/catalog/functions.ts by the lead. */
export const MORE_FAMILIES: CatalogFamily[] = [
  // ───── STRINGS ─────
  {
    title: 'Strings',
    blurb: 'Measuring, comparing, copying and searching text, and copying raw bytes (from <string.h>).',
    items: [
      {
        slug: 'strlen',
        name: 'strlen',
        summary: 'Counts the characters of a string, up to but not including the terminating `\\0` byte.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`size_t strlen(const char *s)`'], ['Returns', 'bytes before the first `\\0`'], ['Cost', 'O(n): reads every byte'], ['Errors', 'none; no `\\0` = undefined behaviour']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'A C string does not store its length anywhere. It is just a row of `char` bytes that ends with a zero byte, the null character [[esc:null-char|`\\0`]]. The only way to know how long it is, is to walk along it and count until you hit that zero. `strlen` does exactly that.' },
          { t: 'sub', text: 'The prototype' },
          { t: 'list', items: [
            '`const char *s`: the **address** of the first character ([[memory-addresses]]). When you pass a char array, C passes its address automatically. Pointers are a later topic; for now read it as "where the string starts". `const` promises that `strlen` only reads.',
            '`size_t`: the unsigned type used for sizes and counts ([[size-t]]), 8 bytes on 64-bit Linux. Print it with [[fmt:zu|%zu]].',
          ] },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'For `"cat"` the bytes in memory are `99 97 116 0` ([[ascii]]). `strlen` starts at offset 0 and asks "is this byte 0?" each time:' },
          { t: 'table', head: ['Offset', 'Byte', 'Is it 0?', 'Count so far'], rows: [
            ['0', '`99` (`c`)', 'no', '1'],
            ['1', '`97` (`a`)', 'no', '2'],
            ['2', '`116` (`t`)', 'no', '3'],
            ['3', '`0` (`\\0`)', 'yes: stop', 'returns **3**'],
          ] },
          { t: 'p', text: 'glibc on x86-64 does not really test one byte at a time: it loads 16 or 32 bytes into a vector register (SSE2/AVX2) and checks them all for a zero in a few instructions. That makes it fast, but the work still grows with the length: a 1 MB string means reading 1 MB. The result is identical to the simple loop.' },
          { t: 'example', id: 'functions/strlen-8', title: 'Measure the words you type', explain: 'Each word is read into a 100-byte array and measured. `strlen` counts only the letters: `cat` is 3, `x` is 1, `supercalifragilistic` is 20. The array is 100 bytes, but that is its capacity, not the string\'s length.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[100];
    while (scanf("%99s", word) == 1)
        printf("%-22s strlen = %zu\\n", word, strlen(word));
    return 0;
}
`, stdin: 'cat\nhello\nx\nsupercalifragilistic\n', tryThis: ['Add a word of your own to the input.', 'Print `sizeof word` next to `strlen(word)` and compare: one is the array, one is the text.'] },
          { t: 'sub', text: 'Calling it in a loop costs more than you think' },
          { t: 'p', text: 'Because every call walks the whole string, `for (i = 0; i < strlen(s); i++)` re-counts the string on every turn of the loop ([[kw:for]]). For a 10,000-character string that is 10,000 calls of up to 10,000 byte reads each: about 50 million reads instead of 10,000. Call `strlen` once and keep the answer in a variable. (gcc can sometimes move the call out of the loop when optimising, but only if it can prove the string does not change; do not rely on it.)' },
          { t: 'sub', text: 'Inputs that change the result' },
          { t: 'list', items: [
            'Empty string `""`: the first byte is already `\\0`, so the result is **0**.',
            'A `\\0` in the middle: counting stops there. `"hi\\0there"` has length 2.',
            'Non-ASCII text: `strlen` counts **bytes**, not letters. In UTF-8, `é` takes 2 bytes, so `"café"` has length 5.',
            'No `\\0` at all: `strlen` keeps reading past the end of the array into whatever memory follows. That is undefined behaviour: a wrong number or a crash.',
          ] },
          { t: 'example', id: 'functions/strlen-13', edge: true, title: 'Length, capacity and hidden zeros', explain: '`a` holds `"hi"`, a zero byte, then `there`: `strlen` stops at the first zero and says 2, while `sizeof a` is the whole 20-byte array. The empty string has length 0. `"café"` is 5 because gcc stores source text as UTF-8 and `é` is the two bytes 195 169.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[20] = "hi\\0there";
    char empty[] = "";
    char cafe[] = "café";

    printf("strlen(a) = %zu, sizeof a = %zu\\n", strlen(a), sizeof a);
    printf("strlen(empty) = %zu\\n", strlen(empty));
    printf("strlen(cafe) = %zu\\n", strlen(cafe));
    return 0;
}
`, tryThis: ['Change `a` to `"hello"` and predict both numbers.', 'Replace `é` with `e` and run again.'] },
          { t: 'note', tone: 'warn', title: 'strlen(s) - 1 on an empty string', text: '`strlen` returns an unsigned `size_t`. For `""` it returns 0, and `0 - 1` wraps around to 18446744073709551615 instead of -1 ([[unsigned-wraparound]]). Check for an empty string before subtracting.' },
          { t: 'note', tone: 'tip', title: 'Room for the terminator', text: 'A string of length n needs **n + 1** bytes of storage. `"cat"` fits in `char s[4]`, not `char s[3]`.' },
          { t: 'uses', items: [
            { icon: 'ShieldCheck', title: 'Input limits', text: 'Login forms check `strlen(password) >= 8` before accepting a password.' },
            { icon: 'Monitor', title: 'Text layout', text: 'Terminal programs use the length to pad columns or centre a title.' },
            { icon: 'Network', title: 'Protocols', text: 'Before sending a string over a socket, the program needs its length in bytes.' },
          ] },
        ],
      },
      {
        slug: 'strcmp',
        name: 'strcmp',
        summary: 'Compares two strings byte by byte: 0 if equal, negative if the first sorts earlier, positive if it sorts later.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`int strcmp(const char *a, const char *b)`'], ['Returns', '< 0, 0 or > 0'], ['Compares', 'bytes as `unsigned char`'], ['Sibling', '`strncmp`: at most n bytes']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'You cannot compare text with `==`. Two char arrays are two different places in memory, and `a == b` compares those **addresses** ([[memory-addresses]]), not the letters stored there. To compare the letters you must look at them one by one. `strcmp` does that and also tells you which string would come first in a sorted list.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: '`strcmp` walks both strings together. At the first position where the bytes differ, it stops and returns a number whose **sign** says which byte is smaller. If both strings reach `\\0` at the same time with no difference, it returns 0.' },
          { t: 'table', head: ['Position', '`"apple"`', '`"apply"`', 'Result'], rows: [
            ['0', '`a` 97', '`a` 97', 'same, go on'],
            ['1–3', '`p p l`', '`p p l`', 'same, go on'],
            ['4', '`e` 101', '`y` 121', '101 < 121: return **negative**'],
          ] },
          { t: 'list', items: [
            'A prefix sorts first: comparing `"app"` with `"apple"`, position 3 is `\\0` (0) against `l` (108), so `"app"` is smaller.',
            'Upper case sorts before lower case: `Z` is 90 and `a` is 97 in [[ascii]], so `"Zebra"` comes before `"apple"`.',
            'Bytes are compared as `unsigned char` (0–255), even though plain `char` is signed on x86-64 ([[char-signedness]]). A UTF-8 byte like 195 therefore sorts after every ASCII letter.',
          ] },
          { t: 'example', id: 'functions/strcmp-6', title: 'Which word comes first?', explain: 'Each line holds two words. Only the sign of the result is used. `apple`/`apply` differ at `e` vs `y`; `app` is a prefix of `apple`; `Zebra` sorts before `apple` because capital letters have smaller codes; `cat`/`cat` are equal.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[50], b[50];
    while (scanf("%49s %49s", a, b) == 2) {
        int r = strcmp(a, b);
        const char *verdict = r < 0 ? "comes first" : r > 0 ? "comes second" : "is equal";
        printf("%-8s vs %-8s: first word %s\\n", a, b, verdict);
    }
    return 0;
}
`, stdin: 'apple apply\napp apple\nZebra apple\ncat cat\n', tryThis: ['Add the line `10 9`: text comparison puts `10` before `9` because `1` < `9`.', 'Compare `Cat` with `cat`.'] },
          { t: 'sub', text: 'Return value: only the sign is promised' },
          { t: 'p', text: 'The C standard only says "negative, zero or positive". glibc\'s x86-64 version happens to return the difference of the first differing bytes, but other libraries return -1 and 1, and gcc itself may replace a call on two literals with a constant. Always test `< 0`, `== 0` or `> 0`, never `== -1`.' },
          { t: 'example', id: 'functions/strcmp-9', edge: true, title: 'What number does strcmp really return?', explain: 'On glibc / x86-64 the result is the difference of the first differing bytes: `a` (97) minus `c` (99) is -2, `z` (122) minus `a` (97) is 25, and `ab` vs `a` is `b` (98) minus `\\0` (0) = 98. Another C library could print -1, 1 and 1 here and still be correct.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[50], b[50];
    while (scanf("%49s %49s", a, b) == 2)
        printf("strcmp(\\"%s\\", \\"%s\\") = %d\\n", a, b, strcmp(a, b));
    return 0;
}
`, stdin: 'a c\nz a\nab a\nsame same\n', tryThis: ['Try `A a`: the difference is 32, the gap between upper and lower case in ASCII.'] },
          { t: 'note', tone: 'tip', title: 'Comparing only the start', text: '`strncmp(a, b, n)` stops after n bytes. `strncmp(line, "GET ", 4) == 0` checks whether a line starts with `GET `, as a web server does with each request.' },
          { t: 'uses', items: [
            { icon: 'Terminal', title: 'Command parsing', text: 'Shells and tools compare each argument with `strcmp(argv[i], "--help") == 0`.' },
            { icon: 'ListOrdered', title: 'Sorting names', text: '`strcmp` is the comparison behind sorting words with [[fn:qsort|qsort]].' },
            { icon: 'Settings', title: 'Config keys', text: 'A config reader compares each key it reads with the names it knows.' },
          ] },
        ],
      },
      {
        slug: 'strcpy-strncpy',
        name: 'strcpy, strncpy',
        summary: 'Copy a string into a char array. `strcpy` never checks the size; `strncpy` stops at n bytes but may leave no `\\0`.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strcpy(char *dst, const char *src)`'], ['Returns', '`dst`'], ['Bounds check', 'strcpy: none; strncpy: n bytes'], ['Safer choice', '[[fn:snprintf|snprintf]]']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'An array cannot be assigned: `dst = src;` is a compile error when both are char arrays. To put text into an array after it is declared, the bytes have to be copied across one at a time. `strcpy` does that copy.' },
          { t: 'sub', text: 'How strcpy works inside' },
          { t: 'p', text: '`strcpy(dst, src)` copies byte after byte from `src` to `dst`, **including** the final `\\0`, and stops right after copying it. It is told where `dst` starts but never how big it is. If `src` has 12 characters and `dst` has room for 8, it writes 13 bytes anyway: the last 5 land on whatever memory follows `dst`, often other variables or the function\'s return address. This is a **buffer overflow**, undefined behaviour, and for decades one of the most common security holes in C programs.' },
          { t: 'sub', text: 'How strncpy works inside' },
          { t: 'p', text: '`strncpy(dst, src, n)` writes **exactly n bytes** to `dst`:' },
          { t: 'list', items: [
            'If `src` is shorter than n, it copies `src` and its `\\0`, then fills the rest with more zeros: `strncpy(d, "hi", 6)` writes `104 105 0 0 0 0`.',
            'If `src` has n or more characters, it copies the first n and writes **no `\\0` at all**. `dst` is then not a valid string, and the next `strlen` or `printf("%s")` reads past its end.',
          ] },
          { t: 'p', text: '`strncpy` was designed for fixed-width record fields in early Unix (14-byte file names), not as a "safe strcpy". If you use it, terminate the array yourself afterwards.' },
          { t: 'code', code: `strncpy(dst, src, sizeof dst - 1);   /* copy at most size-1 bytes      */
dst[sizeof dst - 1] = '\\0';           /* guarantee the terminator       */

snprintf(dst, sizeof dst, "%s", src); /* simpler: always terminated     */`, caption: 'Two safe ways to copy into a fixed-size array (works when `dst` is an array, so `sizeof dst` is its size).' },
          { t: 'example', id: 'functions/strcpy-strncpy-9', title: 'Copy only when it fits', explain: '`box` holds 8 bytes, so it fits at most 7 characters plus `\\0`. `Ann` (3) is copied with `strcpy`. `Bartholomew` (11) would overflow, so the program refuses it. `Charlotte` (9) is too long as well. In both cases the program shows the safe fallback: `strncpy` copies the first 7 characters and the next line puts the `\\0` in the last byte, giving `Barthol` and `Charlot`.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char input[100];
    char box[8];

    while (scanf("%99s", input) == 1) {
        size_t len = strlen(input);
        if (len < sizeof box) {
            strcpy(box, input);                        /* safe: we checked */
            printf("copied:    %s\\n", box);
        } else {
            printf("too long:  %s (%zu chars, room for %zu)\\n",
                   input, len, sizeof box - 1);
            strncpy(box, input, sizeof box - 1);       /* truncating copy  */
            box[sizeof box - 1] = '\\0';
            printf("truncated: %s\\n", box);
        }
    }
    return 0;
}
`, stdin: 'Ann\nBartholomew\nCharlotte\n', tryThis: ['Add `Charlotte` to the input.', 'Change `box` to 4 bytes and predict which names still fit.'] },
          { t: 'example', id: 'functions/strcpy-strncpy-10', edge: true, title: 'strncpy: padding, and the missing terminator', explain: 'The source is `hi`. With n = 6, `strncpy` copies `h` `i` and pads with four zeros. With the 4-byte array and the source `abcdef` (read on the second line), it copies `a b c d` and writes **no** zero byte, so `small` is not a string. The program prints the bytes one by one instead of using `%s`, which would read past the end.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char src1[20], src2[20];
    if (scanf("%19s %19s", src1, src2) != 2)
        return 1;

    char big[6];
    strncpy(big, src1, sizeof big);
    printf("big:  ");
    for (size_t i = 0; i < sizeof big; i++)
        printf("%d ", big[i]);
    printf("\\n");

    char small[4];
    strncpy(small, src2, sizeof small);
    printf("small:");
    for (size_t i = 0; i < sizeof small; i++)
        printf(" %d", small[i]);
    printf("  <- no 0 byte, not a string\\n");
    return 0;
}
`, stdin: 'hi\nabcdef\n', tryThis: ['Change the second input to `abc` and see the zero appear.'] },
          { t: 'uses', items: [
            { icon: 'Database', title: 'Fixed-size records', text: 'File formats and network packets have fixed-width name fields, filled with `strncpy`-style padding.' },
            { icon: 'Lock', title: 'Security audits', text: 'Code reviewers search for `strcpy` calls without a length check, a classic source of exploits.' },
          ] },
        ],
      },
      {
        slug: 'strcspn',
        name: 'strcspn',
        summary: 'Counts how many leading characters of a string are NOT in a given set; the standard way to cut the newline `fgets` keeps.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`size_t strcspn(const char *s, const char *reject)`'], ['Returns', 'index of the first char from `reject` (or `strlen(s)`)'], ['Sibling', '`strspn`: chars that ARE in the set']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Many text jobs are "find where the first separator is": the end of a word, the comma in `name,age`, or the newline at the end of a line read by [[fn:fgets|fgets]]. `strcspn(s, reject)` scans `s` and returns the position of the first character that appears in `reject`. If none appears, it returns the length of `s`. ("cspn" means *complement span*: the span of characters not in the set.)' },
          { t: 'table', head: ['Call', 'Result', 'Why'], rows: [
            ['`strcspn("hello\\n", "\\n")`', '5', '`\\n` is at index 5'],
            ['`strcspn("name,age", ",")`', '4', 'the comma is at index 4'],
            ['`strcspn("abc", "xyz")`', '3', 'no match: the length'],
            ['`strcspn("abc", "")`', '3', 'empty set: nothing can match'],
            ['`strspn("   x", " ")`', '3', 'three leading spaces'],
          ] },
          { t: 'sub', text: 'The newline-removal idiom' },
          { t: 'code', code: `line[strcspn(line, "\\n")] = '\\0';`, caption: 'Cuts the line at the first newline. If there is no newline, it overwrites the existing `\\0` with `\\0`: harmless.' },
          { t: 'p', text: 'This one line is safe in every case: a normal line, an empty line (`"\\n"` becomes `""`), and a last line with no newline. That is why it is preferred over `line[strlen(line) - 1] = \'\\0\'`, which breaks on the last two cases.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'A naive version would compare every character of `s` with every character of `reject`. glibc first builds a 256-entry table, one slot per possible byte value, marking the bytes in `reject`. Then each byte of `s` costs a single table lookup. The total work is the length of `reject` plus the length of `s`.' },
          { t: 'example', id: 'functions/strcspn-8', title: 'Strip the newline that fgets keeps', explain: '`fgets` stores the Enter key as `\\n`, so `hello` measures 6. After the cut it is 5. The empty line goes from 1 to 0. The last input line has no newline at all: `strcspn` returns its length, and the cut changes nothing.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        size_t before = strlen(line);
        line[strcspn(line, "\\n")] = '\\0';
        printf("[%s] length %zu -> %zu\\n", line, before, strlen(line));
    }
    return 0;
}
`, stdin: 'hello\n\nlast line', tryThis: ['Add a line with spaces at the end and see that they stay.', 'Change the set to `"\\n "` so the line is cut at the first space too.'] },
          { t: 'example', id: 'functions/strcspn-9', title: 'Split a line into fields', explain: '`strspn` skips the leading spaces (2 of them), then `strcspn` measures the field up to the next comma or space. `%.*s` prints exactly that many characters ([[fmt:precision]]). The loop moves past each field and its separator.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[100];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    line[strcspn(line, "\\n")] = '\\0';

    size_t pos = 0;
    int field = 1;
    while (line[pos] != '\\0') {
        pos += strspn(line + pos, " ,");            /* skip separators */
        if (line[pos] == '\\0')
            break;
        size_t len = strcspn(line + pos, " ,");     /* field length    */
        printf("field %d: %.*s (%zu chars)\\n", field++, (int)len, line + pos, len);
        pos += len;
    }
    return 0;
}
`, stdin: '  Ada,1815, London\n', tryThis: ['Use `;` as the separator in both the input and the two sets.'] },
          { t: 'example', id: 'functions/strcspn-10', edge: true, title: 'Windows line endings', explain: 'A file written on Windows ends each line with `\\r\\n` (carriage return, code 13, then newline). Cutting only at `\\n` leaves an invisible `\\r` in the string: `abc` measures 4, not 3. Putting both characters in the set fixes it.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        size_t only_n = strcspn(line, "\\n");
        size_t both   = strcspn(line, "\\r\\n");
        printf("cut at \\\\n: %zu chars, cut at \\\\r or \\\\n: %zu chars\\n", only_n, both);
    }
    return 0;
}
`, stdin: 'abc\r\nxy\n', tryThis: ['Remove the `\\r` from the first input line.'] },
          { t: 'uses', items: [
            { icon: 'FileText', title: 'Line-based input', text: 'Every program that reads lines with `fgets` uses the `strcspn` idiom to drop the newline.' },
            { icon: 'Database', title: 'CSV parsing', text: 'Splitting `name,age,city` into fields is a loop of `strcspn(s, ",")` calls.' },
          ] },
        ],
      },
      {
        slug: 'strchr',
        name: 'strchr',
        summary: 'Finds the first occurrence of a character in a string and gives its address, or `NULL` if it is not there.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`char *strchr(const char *s, int c)`'], ['Returns', 'address of the match, or `NULL`'], ['Sibling', '`strrchr`: the last occurrence']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Finding one character in text is everywhere: the `@` in an email address, the `=` in `key=value`, the `.` before a file extension. `strchr` scans from the start and stops at the first match.' },
          { t: 'sub', text: 'What it returns' },
          { t: 'p', text: '`strchr` returns the **address** of the matching byte ([[memory-addresses]]), or the special value `NULL` (an address that points nowhere) if the character does not occur. Pointers are a later topic; two simple recipes are enough for now:' },
          { t: 'list', items: [
            '`if (strchr(s, \'@\') != NULL)` asks "does `s` contain `@`?".',
            '`p - s`, where `p` is the result, is the **index** of the match: the distance in bytes from the start of the string.',
          ] },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'It compares each byte with `(char)c` until it finds a match or the terminating `\\0`. The terminator counts as part of the string, so `strchr(s, \'\\0\')` finds the end instead of returning `NULL`. The character is passed as an `int` (an old C habit, as with [[fn:getchar|getchar]]) and converted to `char` before comparing. Like [[fn:strlen|strlen]], glibc checks 16 or 32 bytes per step with vector instructions.' },
          { t: 'example', id: 'functions/strchr-7', title: 'Split email addresses at the @', explain: 'For `ana@example.com`, `@` is at index 3, so the user part is the first 3 characters and the domain starts just after the `@`. `bob` contains no `@`, so `strchr` returns `NULL`. `%.*s` prints only the first `pos` characters ([[fmt:precision]]).',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (scanf("%99s", line) == 1) {
        char *at = strchr(line, '@');
        if (at == NULL) {
            printf("%-16s no @ found\\n", line);
            continue;
        }
        int pos = (int)(at - line);                  /* index of the @ */
        printf("%-16s @ at %d, user=%.*s domain=%s\\n", line, pos, pos, line, at + 1);
    }
    return 0;
}
`, stdin: 'ana@example.com\nbob\nx@y\n', tryThis: ['Add `a@b@c` and see that only the first `@` is used.', 'Add `@start` and look at the empty user part.'] },
          { t: 'example', id: 'functions/strchr-8', edge: true, title: 'First dot, last dot, and the terminator', explain: '`strchr` finds the first `.` (index 7) and `strrchr` the last (index 11), so the "extension" is `.tar.gz` or `.gz` depending on which you ask for. Searching for `\\0` does not fail: it finds the terminator at index 14, the same as `strlen`.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[100];
    if (scanf("%99s", name) != 1)
        return 1;

    char *first = strchr(name, '.');
    char *last  = strrchr(name, '.');
    char *end   = strchr(name, '\\0');

    if (first != NULL && last != NULL) {
        printf("strchr  '.': index %d, rest \\"%s\\"\\n", (int)(first - name), first);
        printf("strrchr '.': index %d, rest \\"%s\\"\\n", (int)(last - name), last);
    }
    printf("strchr '\\\\0': index %d, strlen %zu\\n", (int)(end - name), strlen(name));
    return 0;
}
`, stdin: 'archive.tar.gz\n', tryThis: ['Try `notes` with no dot at all: the `if` skips the first two lines.', 'Try `.bashrc`.'] },
          { t: 'uses', items: [
            { icon: 'Settings', title: 'key=value files', text: 'Config readers split each line at the `=` found with `strchr`.' },
            { icon: 'FileImage', title: 'File types', text: 'Image viewers use `strrchr(name, \'.\')` to find the extension and pick a decoder.' },
          ] },
        ],
      },
      {
        slug: 'memcpy-memmove',
        name: 'memcpy, memmove',
        summary: 'Copy n raw bytes from one place to another. `memmove` is correct even when the two areas overlap; `memcpy` is not.',
        facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`void *memcpy(void *dst, const void *src, size_t n)`'], ['Returns', '`dst`'], ['Overlap', 'memcpy: undefined; memmove: handled'], ['Counts', 'bytes, not elements']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'The `str...` functions stop at a `\\0` byte, which only makes sense for text. To copy an `int`, a `double`, part of an array or any other block of bytes, you need a copy that is told **how many bytes** and ignores their meaning. That is `memcpy`.' },
          { t: 'sub', text: 'The prototype' },
          { t: 'list', items: [
            '`void *`: "an address of bytes of any type" ([[void-type]]). You can pass the address of an `int`, a `double` or a char array without a cast.',
            '`size_t n`: the number of **bytes**. To copy 10 ints you pass `10 * sizeof(int)`, i.e. 40 ([[sizeof]]). Passing 10 copies only 2½ ints.',
            'Returns `dst`, so calls can be chained. Most code ignores it.',
          ] },
          { t: 'sub', text: 'Why overlap matters' },
          { t: 'p', text: 'Suppose a buffer holds `abcde` and you want to shift it right by one place, copying 4 bytes from offset 0 to offset 1. A plain front-to-back copy destroys its own source:' },
          { t: 'table', head: ['Step', 'Copy', 'Buffer after the step'], rows: [
            ['start', '', '`a b c d e`'],
            ['1', 'offset 0 → 1', '`a a c d e`'],
            ['2', 'offset 1 → 2 (already overwritten!)', '`a a a d e`'],
            ['3', 'offset 2 → 3', '`a a a a e`'],
            ['4', 'offset 3 → 4', '`a a a a a`'],
          ] },
          { t: 'p', text: '`memmove` checks where the destination is. If it lies **after** the source, it copies **back to front** (offset 3 → 4 first, then 2 → 3, …), so each source byte is read before anything overwrites it, giving `a a b c d`. If the destination lies before the source, front to back is safe. `memcpy` is allowed to assume the areas do not overlap: glibc copies 16 or 32 bytes per instruction in whatever order is fastest, so with overlap the result is undefined behaviour. Use `memmove` whenever source and destination are in the same array.' },
          { t: 'example', id: 'functions/memcpy-memmove-8', title: 'Look at the bytes of a double', explain: '`memcpy` copies the 8 bytes of the `double` into a byte array without changing them. In [[ieee754]] format 1.0 is the 64-bit value `3FF0000000000000` (hex). x86-64 is little-endian ([[endianness]]): the lowest byte is stored first, so memory holds `00 00 00 00 00 00 F0 3F`, the value read backwards. -2.5 ends in `C0`: its top bit, the sign, is set. 0.1 shows the repeating `99` pattern of a fraction that binary cannot store exactly.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    double d;
    while (scanf("%lf", &d) == 1) {
        unsigned char bytes[sizeof d];
        memcpy(bytes, &d, sizeof d);             /* copy 8 raw bytes */
        printf("%-6g:", d);
        for (size_t i = 0; i < sizeof d; i++)
            printf(" %02X", bytes[i]);
        printf("\\n");
    }
    return 0;
}
`, stdin: '1\n-2.5\n0.1\n', tryThis: ['Try `0` and `-0`: they differ in one bit.', 'Change `double` to `float` and see 4 bytes.'] },
          { t: 'example', id: 'functions/memcpy-memmove-9', title: 'Insert a character with memmove', explain: 'To insert `l` at index 3 of `helo`, everything from index 3 (the `o` and the `\\0`, 2 bytes) moves one place right. Source and destination overlap, so this must be `memmove`. Then the new letter goes into the gap: `hello`.',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[100];
    int pos;
    char c;
    if (scanf("%98s %d %c", word, &pos, &c) != 3)
        return 1;
    size_t len = strlen(word);
    if (pos < 0 || (size_t)pos > len)
        return 1;

    memmove(word + pos + 1, word + pos, len - pos + 1);   /* +1: the \\0 */
    word[pos] = c;
    printf("%s\\n", word);
    return 0;
}
`, stdin: 'helo 3 l\n', tryThis: ['Insert at position 0 or at the end (position 4).', 'Try `wrd 1 o`.'] },
          { t: 'example', id: 'functions/memcpy-memmove-10', edge: true, title: 'A front-to-back copy over itself', explain: 'The hand-written loop copies forward from offset 0 to offset 1 and smears the first letter across the buffer, exactly as in the table above. `memmove` with the same arguments shifts correctly and gives `aabcd`. (Calling `memcpy` here would be undefined behaviour, which is why the demo uses a visible loop instead.)',
            code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[] = "abcde";
    char b[] = "abcde";

    for (int i = 0; i < 4; i++)        /* naive forward copy */
        a[i + 1] = a[i];

    memmove(b + 1, b, 4);              /* overlap-safe copy  */

    printf("forward loop: %s\\n", a);
    printf("memmove:      %s\\n", b);
    return 0;
}
`, tryThis: ['Copy backwards in the loop (`for (int i = 3; i >= 0; i--)`) and compare with memmove.'] },
          { t: 'uses', items: [
            { icon: 'Network', title: 'Packets and files', text: 'Network code `memcpy`s numbers into and out of byte buffers to build and read packets and binary file headers.' },
            { icon: 'FileImage', title: 'Graphics', text: 'Copying rows of pixels between images is a `memcpy` per row.' },
            { icon: 'FileText', title: 'Text editors', text: 'Inserting or deleting characters in a buffer shifts the rest with `memmove`.' },
          ] },
        ],
      },
    ],
  },

  // ───── CHARACTERS ─────
  {
    title: 'Characters',
    blurb: 'Classify a single character and change its case (from <ctype.h>).',
    items: [
      {
        slug: 'ctype-tests',
        name: 'isdigit, isalpha, isupper, islower, isspace, ispunct, iscntrl',
        summary: 'Ask what kind of character a byte is: digit, letter, upper or lower case, whitespace, punctuation or control.',
        facts: [['Header', '[[hdr:ctype-h]]'], ['Signature', '`int isdigit(int c)`'], ['Returns', 'non-zero (true) or 0'], ['Argument', 'an `unsigned char` value or `EOF`'], ['Cost', 'one table lookup']],
        body: [
          { t: 'sub', text: 'Why they exist' },
          { t: 'p', text: 'Input checking constantly asks "is this a digit?", "is this a letter?", "is this a space?". For digits you could write `c >= \'0\' && c <= \'9\'`: C guarantees the digit codes are consecutive. For letters there is no such guarantee in the standard (old IBM EBCDIC machines have gaps between `i` and `j`), and "whitespace" is six different characters. The `is...` functions give each question one clear name.' },
          { t: 'table', head: ['Function', 'True for (in the default "C" locale)', 'Count'], rows: [
            ['`isdigit`', '`0`–`9`', '10'],
            ['`isalpha`', '`A`–`Z`, `a`–`z`', '52'],
            ['`isupper` / `islower`', '`A`–`Z` / `a`–`z`', '26 each'],
            ['`isalnum`', 'letters and digits', '62'],
            ['`isspace`', 'space, `\\t`, `\\n`, `\\v`, `\\f`, `\\r`', '6'],
            ['`ispunct`', 'printable, not a letter, digit or space: `! " # , . ? @ …`', '32'],
            ['`iscntrl`', 'control codes 0–31 and 127 (DEL)', '33'],
          ] },
          { t: 'sub', text: 'How they work inside' },
          { t: 'p', text: 'There is no chain of comparisons. glibc keeps a table with one 16-bit entry per possible character, and each entry has one bit per class ("digit", "alpha", "space", …). `isdigit(c)` is a macro that reads entry `c` and tests the digit bit: one memory load and one AND instruction. The table belongs to the current **locale**; a program that calls `setlocale` can switch to a table where, for example, `é` counts as a letter.' },
          { t: 'p', text: 'Because the answer is "the bit, if set", the result is **some non-zero value**, not necessarily 1. glibc returns the bit\'s value, such as 2048 for `isdigit`. Use the result as a condition ([[truthiness]]); never compare it with `== 1`.' },
          { t: 'example', id: 'functions/ctype-tests-6', title: 'Count the kinds of characters in the input', explain: 'The program reads every character with `getchar` until [[eof]]. `Hello, World! 42` plus a tab, `ok` and the newline contains 12 letters (2 upper, 10 lower), 2 digits, 4 whitespace characters (2 spaces, the tab, the newline), 2 punctuation marks (`,` and `!`), and 2 control characters (the tab and the newline count as control too).',
            code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    int alpha = 0, upper = 0, lower = 0, digit = 0, space = 0, punct = 0, cntrl = 0;

    while ((c = getchar()) != EOF) {     /* c is 0..255 or EOF: safe to pass */
        if (isalpha(c)) alpha++;
        if (isupper(c)) upper++;
        if (islower(c)) lower++;
        if (isdigit(c)) digit++;
        if (isspace(c)) space++;
        if (ispunct(c)) punct++;
        if (iscntrl(c)) cntrl++;
    }
    printf("letters %d (upper %d, lower %d)\\n", alpha, upper, lower);
    printf("digits %d, whitespace %d, punctuation %d, control %d\\n", digit, space, punct, cntrl);
    return 0;
}
`, stdin: 'Hello, World! 42\tok\n', tryThis: ['Add `#$%` to the input and watch the punctuation count.', 'Remove the tab and see two counters drop.'] },
          { t: 'example', id: 'functions/ctype-tests-7', title: 'Is this a valid whole number?', explain: 'Each line is accepted only if it is non-empty and every character is a digit. `2024` passes; `12a` fails at `a`; `-5` fails at `-` (a sign is not a digit); the empty line fails the length check. For real number parsing with signs and range checks, use [[fn:strtol-strtod|strtol]].',
            code: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        int ok = line[0] != '\\0';
        for (size_t i = 0; line[i] != '\\0'; i++)
            if (!isdigit((unsigned char)line[i]))
                ok = 0;
        printf("%-6s -> %s\\n", line, ok ? "valid" : "not a whole number");
    }
    return 0;
}
`, stdin: '2024\n12a\n-5\n\n', tryThis: ['Allow an optional leading `-` by starting the loop at index 1 when `line[0] == \'-\'`.'] },
          { t: 'sub', text: 'The unsigned char rule' },
          { t: 'p', text: 'The argument must be `EOF` (a negative value, -1 on glibc) or a value 0–255, because it is used as an index into the table. Plain `char` is signed on x86-64 ([[char-signedness]]), so a byte like 233 (`é` in Latin-1) or the first byte of a UTF-8 letter (195) arrives as a **negative** number, and passing that is undefined behaviour. Values from [[fn:getchar|getchar]] are already in range. Characters taken from a `char` array need a cast: `isalpha((unsigned char)s[i])`, as in the example above.' },
          { t: 'example', id: 'functions/ctype-tests-10', edge: true, title: 'True is not always 1', explain: 'These are glibc\'s raw answers on x86-64 Linux: each is the value of one bit in the class table, so `isdigit` gives 2048, `isalpha` 1024, `isupper` 256 and `isspace` 8192. For a false answer every function gives 0. A test like `if (isdigit(c) == 1)` would therefore never be true.',
            code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    while ((c = getchar()) != EOF && c != '\\n')
        printf("'%c' (%3d): isdigit %4d, isalpha %4d, isupper %3d, isspace %4d\\n",
               c, c, isdigit(c), isalpha(c), isupper(c), isspace(c));
    return 0;
}
`, stdin: '7A x\n', tryThis: ['Add `!` and a tab to the input.'] },
          { t: 'uses', items: [
            { icon: 'ShieldCheck', title: 'Password rules', text: '"At least one digit, one capital and one symbol" is three loops with `isdigit`, `isupper` and `ispunct`.' },
            { icon: 'FileText', title: 'Tokenisers', text: 'Compilers and interpreters split source code into words and numbers with `isalpha`, `isdigit` and `isspace`.' },
          ] },
        ],
      },
      {
        slug: 'toupper-tolower',
        name: 'toupper, tolower',
        summary: 'Convert one letter to upper or lower case; every other character comes back unchanged.',
        facts: [['Header', '[[hdr:ctype-h]]'], ['Signature', '`int toupper(int c)`'], ['Returns', 'the converted character as an `int`'], ['Non-letters', 'returned unchanged']],
        body: [
          { t: 'sub', text: 'Why they exist' },
          { t: 'p', text: 'Users type `Yes`, `YES` and `yes` and mean the same thing. Converting text to one case before comparing or storing it is the usual fix. `toupper` and `tolower` convert a single character; to convert a string, loop over it.' },
          { t: 'sub', text: 'The ASCII pattern behind case' },
          { t: 'p', text: 'In [[ascii]], each lower-case letter is exactly 32 more than its capital. 32 is a single bit (bit 5, `0x20`), so the two cases differ in one bit:' },
          { t: 'table', head: ['Char', 'Decimal', 'Binary'], rows: [
            ['`A`', '65', '`0100 0001`'],
            ['`a`', '97', '`0110 0001`'],
            ['`Z`', '90', '`0101 1010`'],
            ['`z`', '122', '`0111 1010`'],
          ] },
          { t: 'p', text: 'That is why the hand-written trick `c - 32` works for letters. But it also changes everything else: `\'1\' - 32` is 17, an invisible control code. `toupper` first checks that `c` is a lower-case letter and only then converts; anything else is returned as it was. glibc does this with a lookup table indexed by `c` (like the [[fn:ctype-tests|classification functions]]), so it also respects the locale. The same rule applies to the argument: pass an `unsigned char` value or `EOF`.' },
          { t: 'example', id: 'functions/toupper-tolower-6', title: 'Shout the input', explain: 'Every character from the input goes through `toupper` and straight to [[fn:putchar|putchar]]. Letters change; digits, spaces, punctuation and the newline pass through untouched.',
            code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    while ((c = getchar()) != EOF)
        putchar(toupper(c));
    return 0;
}
`, stdin: 'hello, world 42!\nMixed Case\n', tryThis: ['Change `toupper` to `tolower`.', 'Capitalise only the first letter of each word: remember whether the previous char was a space.'] },
          { t: 'example', id: 'functions/toupper-tolower-7', title: 'Compare two words ignoring case', explain: 'Both words are walked together and each pair of characters is compared after `tolower`. `Yes`/`YES` match, `Hello`/`help` differ at the fourth letter, and `abc`/`abcd` differ in length (the loop stops when one word ends, then checks that both ended).',
            code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char a[50], b[50];
    while (scanf("%49s %49s", a, b) == 2) {
        size_t i = 0;
        while (a[i] != '\\0' && b[i] != '\\0'
               && tolower((unsigned char)a[i]) == tolower((unsigned char)b[i]))
            i++;
        int same = a[i] == '\\0' && b[i] == '\\0';
        printf("%-6s %-6s -> %s\\n", a, b, same ? "same" : "different");
    }
    return 0;
}
`, stdin: 'Yes YES\nHello help\nabc abcd\n', tryThis: ['Add `QUIT quit`.'] },
          { t: 'example', id: 'functions/toupper-tolower-8', edge: true, title: 'toupper vs subtracting 32', explain: 'For `a`, both give 65 (`A`). For `1` (49), `c - 32` gives 17, an invisible control code, while `toupper` returns 49 unchanged. For `A` (65), `c - 32` gives 33, which is `!`. `toupper` only touches lower-case letters.',
            code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    while ((c = getchar()) != EOF) {
        if (c == '\\n')
            continue;
        printf("'%c' (%d): c - 32 = %d, toupper = %d\\n", c, c, c - 32, toupper(c));
    }
    return 0;
}
`, stdin: 'a1A\n', tryThis: ['Add `z` and `{` (the character right after `z`).'] },
          { t: 'uses', items: [
            { icon: 'Terminal', title: 'Yes/no prompts', text: '`if (tolower(answer) == \'y\')` accepts both `y` and `Y`.' },
            { icon: 'Globe', title: 'Domain names', text: 'Host names are case-insensitive, so `Example.COM` is lowered before it is looked up.' },
          ] },
        ],
      },
    ],
  },

  // ───── TEXT TO NUMBERS ─────
  {
    title: 'Text to numbers',
    blurb: 'Turn digits typed as text into `int`, `long` and `double` values (from <stdlib.h>).',
    items: [
      {
        slug: 'atoi-atof',
        name: 'atoi, atof',
        summary: 'Quickly convert text such as `"42"` or `"3.5"` to a number, with no way to tell bad input from a real 0.',
        facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`int atoi(const char *s)`'], ['Returns', 'the number; 0 if there are no digits'], ['Errors', 'none reported; out of range = undefined'], ['atof', 'same idea, returns `double`']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Text and numbers are stored differently. The text `"427"` is the bytes `52 50 55 0`, the [[ascii]] codes of the digit characters ([[char-is-a-number]]). The number 427 is a single `int` with the bit pattern of 427. Arguments on the command line ([[command-line-args]]) and lines from files always arrive as text, so something has to turn the digits into a value before you can do arithmetic.' },
          { t: 'sub', text: 'How the digits become a number' },
          { t: 'p', text: 'Each digit character minus `\'0\'` gives its value (`\'7\' - \'0\'` is 7). Reading left to right, the value so far is multiplied by 10 and the new digit is added:' },
          { t: 'table', head: ['Char', 'Digit value', 'value = value × 10 + digit'], rows: [
            ['`4` (52)', '4', '0 × 10 + 4 = **4**'],
            ['`2` (50)', '2', '4 × 10 + 2 = **42**'],
            ['`7` (55)', '7', '42 × 10 + 7 = **427**'],
            ['`\\0`', '', 'stop'],
          ] },
          { t: 'p', text: 'Before the digits, `atoi` skips leading whitespace and accepts one `+` or `-`. It stops at the first character that is not a digit and ignores the rest. The standard defines `atoi(s)` as `(int)strtol(s, NULL, 10)`, but without any error reporting: if the value does not fit in an `int` the behaviour is undefined.' },
          { t: 'example', id: 'functions/atoi-atof-6', title: 'Convert command-line arguments', explain: 'Each argument is converted twice. `42` and `-7` are clean. `12abc` gives 12: parsing stops at `a` and nobody tells you. `abc` gives 0, exactly like a real `0`. `3.75` gives 3 with `atoi` (stops at the dot) and 3.75 with `atof`. `1e3` is 1 with `atoi` but 1000 with `atof`, which understands exponents.',
            code: `#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    for (int i = 1; i < argc; i++)
        printf("%-6s atoi = %-4d atof = %g\\n", argv[i], atoi(argv[i]), atof(argv[i]));
    return 0;
}
`, args: '42 -7 12abc abc 0 3.75 1e3', tryThis: ['Add `0x1A`: `atof` reads hexadecimal, `atoi` does not.', 'Add `inf` and `nan`.'] },
          { t: 'sub', text: 'The problem: no error reporting' },
          { t: 'p', text: '`atoi("0")` and `atoi("hello")` both return 0, and `atoi("12abc")` returns 12 as if the input were fine. There is no way to find out afterwards. Use `atoi` only for text you already know is a valid number (for example, digits you checked with [[fn:ctype-tests|isdigit]]). For anything typed by a person, use [[fn:strtol-strtod|strtol and strtod]], which report where parsing stopped and whether the value overflowed.' },
          { t: 'example', id: 'functions/atoi-atof-9', edge: true, title: 'Spaces, signs and where it stops', explain: '`atoi` skips the leading spaces and reads `+15` as 15. `- 5` gives 0: the sign must be directly followed by a digit. `007` is 7 (leading zeros are just zeros in base 10). `12 34` stops at the space and gives 12. `--3` gives 0. Lines are read with `fgets`, so the spaces stay in the text.',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("\\"%s\\" -> %d\\n", line, atoi(line));
    }
    return 0;
}
`, stdin: '   +15\n- 5\n007\n12 34\n--3\n', tryThis: ['Add a tab before a number: `isspace` counts it as whitespace.'] },
          { t: 'uses', items: [
            { icon: 'Terminal', title: 'Quick scripts', text: 'Small tools read a count from `argv[1]` with `atoi` when the input is trusted.' },
            { icon: 'Settings', title: 'Environment variables', text: 'Settings such as a port number come from `getenv` as text and are converted to numbers.' },
          ] },
        ],
      },
      {
        slug: 'strtol-strtod',
        name: 'strtol, strtod',
        summary: 'Convert text to `long` or `double` and find out where parsing stopped and whether the value was out of range.',
        facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`long strtol(const char *s, char **end, int base)`'], ['Returns', 'the value; on overflow `LONG_MAX`/`LONG_MIN` and `errno = ERANGE`'], ['Base', '2–36, or 0 = from the prefix'], ['Family', 'strtoul, strtoll, strtod, strtof']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: '[[fn:atoi-atof|atoi]] gives a number but cannot say whether the text was a number at all. `strtol` ("string to long") and `strtod` ("string to double") do the same conversion and report two extra things: **how far** they read, and whether the value was **too big** for the type.' },
          { t: 'sub', text: 'The prototype' },
          { t: 'list', items: [
            '`const char *s`: the text to convert.',
            '`char **end`: the address of a variable where `strtol` stores the position where it stopped. Pointers are a later topic; use the recipe `char *end; long v = strtol(s, &end, 10);`. Afterwards, `end == s` means no digits were read, and `*end` is the first character that was not used (`\'\\0\'` if the whole string was used). Pass `NULL` if you do not care.',
            '`int base`: 10 for decimal, 16 for hex, 2 for binary, anything from 2 to 36 (digits above 9 are the letters `a`–`z`). Base 0 means "decide from the prefix": `0x1F` is hex, `017` is octal, otherwise decimal.',
          ] },
          { t: 'sub', text: 'How it parses, step by step' },
          { t: 'list', items: [
            '1. Skip leading whitespace (anything [[fn:ctype-tests|isspace]] accepts).',
            '2. Read an optional `+` or `-`.',
            '3. In base 16 (or base 0), skip a `0x` / `0X` prefix.',
            '4. Read digits valid in the base: value = value × base + digit, as in the [[fn:atoi-atof|atoi]] table.',
            '5. Stop at the first character that is not a valid digit and store its position in `*end`.',
            '6. If the value would exceed `LONG_MAX` (9223372036854775807 on 64-bit Linux), keep consuming digits but return `LONG_MAX` (or `LONG_MIN` for a negative number) and set `errno` to `ERANGE`.',
          ] },
          { t: 'sub', text: 'errno: the error flag' },
          { t: 'p', text: '`errno` is a global `int` declared in [[hdr:errno-h]]. Library functions set it to an error code when something fails, but **never reset it to 0** on success. So the rule is: set `errno = 0` just before the call, then check it just after. A result of `LONG_MAX` alone is not proof of an error: the text may really have been `9223372036854775807`.' },
          { t: 'example', id: 'functions/strtol-strtod-8', title: 'Validate a number completely', explain: 'Each line goes through all three checks. `42` and `  -17` are fine (leading spaces are skipped). `12abc` reads 12 but stops at `a`: trailing junk. `abc` has no digits, so `end` stays at the start. The 20-digit number is bigger than `LONG_MAX`: `strtol` returns 9223372036854775807 and sets `ERANGE`. `0x1F` in base 10 reads only the `0`, then stops at `x`.',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';

        char *end;
        errno = 0;
        long v = strtol(line, &end, 10);

        printf("%-22s ", line);
        if (end == line)
            printf("no digits\\n");
        else if (errno == ERANGE)
            printf("out of range (got %ld)\\n", v);
        else if (*end != '\\0')
            printf("%ld, then junk \\"%s\\"\\n", v, end);
        else
            printf("ok: %ld\\n", v);
    }
    return 0;
}
`, stdin: '42\n  -17\n12abc\nabc\n99999999999999999999\n0x1F\n', tryThis: ['Change the base to 0: `0x1F` becomes 31 and `017` becomes 15.', 'Add `-99999999999999999999` and see `LONG_MIN`.'] },
          { t: 'example', id: 'functions/strtol-strtod-9', title: 'The same digits in different bases', explain: 'Each line gives text and a base. `ff` in base 16 is 255, `777` in base 8 is 511, `101` in base 2 is 5, `0x1F` with base 0 is detected as hex, 31. In base 36, `z` is the last digit, 35. `9` is not a digit in base 8, so nothing is read and the result is 0.',
            code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    char text[50];
    int base;
    while (scanf("%49s %d", text, &base) == 2) {
        char *end;
        long v = strtol(text, &end, base);
        printf("%-5s base %-2d -> %ld%s\\n", text, base, v, end == text ? " (no digits)" : "");
    }
    return 0;
}
`, stdin: 'ff 16\n777 8\n101 2\n0x1F 0\nz 36\n9 8\n', tryThis: ['Try `hello 36`.', 'Try `11111111 2` and `FF 16`.'] },
          { t: 'sub', text: 'strtod and doubles' },
          { t: 'p', text: '`strtod` follows the same pattern for floating-point text: decimals (`3.25`), exponents (`1e-3`), `inf`, `nan` and hex floats (`0x1p4` = 16). The text is rounded to the nearest `double` ([[float-precision]]), so `"0.1"` becomes 0.1000000000000000055…. If the value is too large it returns `HUGE_VAL` (infinity, [[inf-nan]]) with `ERANGE`; if it is too small to represent it returns 0 (or a tiny value) and glibc also sets `ERANGE`.' },
          { t: 'example', id: 'functions/strtol-strtod-12', edge: true, title: 'strtod at the edges', explain: '`0.1` is stored as the nearest double, which `%.17g` reveals as 0.10000000000000001. `1e400` is beyond the largest double (about 1.8e308): the result is `inf` with `ERANGE`. `1e-400` is below the smallest double: the result is 0 with `ERANGE` (glibc). `nan` and `0x1p4` are valid input with no error.',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

int main(void)
{
    char text[50];
    while (scanf("%49s", text) == 1) {
        errno = 0;
        double d = strtod(text, NULL);
        printf("%-7s -> %.17g%s\\n", text, d, errno == ERANGE ? "  (ERANGE)" : "");
    }
    return 0;
}
`, stdin: '0.1\n1e400\n1e-400\nnan\n0x1p4\n', tryThis: ['Try `1e308` and `2e308`.', 'Try `4.9e-324`, the smallest positive double.'] },
          { t: 'note', tone: 'warn', title: 'Storing the result in an int', text: '`strtol` returns a `long`, 8 bytes on Linux. A value like 3000000000 fits in `long` but not in `int`. Check `v >= INT_MIN && v <= INT_MAX` ([[limits-h]]) before assigning it to an `int`, or the value is cut down ([[narrowing]]).' },
          { t: 'uses', items: [
            { icon: 'Terminal', title: 'Command-line options', text: 'Tools like `head -n 20` parse the number with `strtol` and reject `-n abc` with an error message.' },
            { icon: 'Network', title: 'Protocols and files', text: 'HTTP `Content-Length` headers and CSV numbers are parsed with `strtol`/`strtod` so bad data is caught.' },
            { icon: 'Palette', title: 'Colour codes', text: '`strtol("ff8800", NULL, 16)` turns a hex colour into the number 16746496.' },
          ] },
        ],
      },
    ],
  },

  // ───── MATHS ─────
  {
    title: 'Maths',
    blurb: 'Absolute values, roots, powers, rounding, remainders and more (from <math.h> and <stdlib.h>). <math.h> functions need `-lm`.',
    items: [
      {
        slug: 'abs-llabs',
        name: 'abs, llabs',
        summary: 'Absolute value of an integer: `abs` for `int`, `labs` for `long`, `llabs` for `long long`.',
        facts: [['Header', '[[hdr:stdlib-h]] (not math.h)'], ['Signature', '`int abs(int n)`'], ['Returns', '|n|; undefined for the most negative value'], ['Variants', '`labs` (long), `llabs` (long long)'], ['Link with', 'nothing extra']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'The absolute value is the distance from zero: |-7| = 7 and |7| = 7. It answers questions like "how far apart are these two numbers?" without caring which is larger. There is one function per integer type because C has no overloading: each function takes and returns exactly one type.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'The meaning is simply `n < 0 ? -n : n`. gcc treats `abs` as a built-in and usually emits no call at all: on x86-64 it is three instructions, `mov` (copy n), `neg` (negate the copy) and `cmovs` (if the negated value came out negative, keep the original instead). There is no branch, so it is equally fast for any input.' },
          { t: 'example', id: 'functions/abs-llabs-4', title: 'Distance between two numbers', explain: 'The distance is `abs(a - b)`, which is the same whichever number is larger: 3 and 10 are 7 apart in both orders, and -4 and 4 are 8 apart. For values this small, `a - b` cannot overflow.',
            code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int a, b;
    while (scanf("%d %d", &a, &b) == 2)
        printf("a=%-4d b=%-4d distance=%d\\n", a, b, abs(a - b));
    return 0;
}
`, stdin: '3 10\n10 3\n-4 4\n0 0\n', tryThis: ['Add `-100 -1`.'] },
          { t: 'sub', text: 'The one input that breaks it' },
          { t: 'p', text: 'In [[twos-complement]], `int` runs from -2147483648 to 2147483647: there is one more negative value than positive. So `abs(INT_MIN)` would be 2147483648, which does not fit in an `int`. The C standard says that is undefined behaviour ([[signed-overflow]]). In practice, x86-64 `neg` of -2147483648 gives back -2147483648, so the "absolute value" comes out **negative**. The same applies to `llabs(LLONG_MIN)`.' },
          { t: 'example', id: 'functions/abs-llabs-7', edge: true, title: 'Absolute value of INT_MIN, done safely', explain: '`abs` is only called when the value is not `INT_MIN`. For `INT_MIN` the program converts to `long long` first, where 2147483648 fits easily, and uses `llabs`. The naive `abs(INT_MIN)` is undefined, which is why the program never calls it.',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <limits.h>

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1) {
        if (n == INT_MIN)
            printf("%d: too big for abs, as long long %lld\\n", n, llabs((long long)n));
        else
            printf("%d: abs = %d\\n", n, abs(n));
    }
    return 0;
}
`, stdin: '-5\n2147483647\n-2147483647\n-2147483648\n', tryThis: ['Add `0`.'] },
          { t: 'note', tone: 'warn', title: 'abs on a double', text: '`abs(-2.7)` converts -2.7 to the `int` -2 first ([[float-to-int]]) and returns 2. gcc warns about it with `-Wextra` (`-Wabsolute-value`). For floating-point values use [[fn:fabs|fabs]].' },
          { t: 'uses', items: [
            { icon: 'Gamepad2', title: 'Games', text: 'Grid games measure distance between tiles as `abs(x1 - x2) + abs(y1 - y2)`.' },
            { icon: 'Thermometer', title: 'Sensors', text: '`abs(reading - target) > tolerance` decides whether a heater should switch on.' },
          ] },
        ],
      },
      {
        slug: 'fabs',
        name: 'fabs',
        summary: 'Absolute value of a floating-point number. Inside, it just clears the sign bit.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double fabs(double x)`'], ['Returns', '|x|, exact, never fails'], ['Variants', '`fabsf` (float), `fabsl` (long double)']],
        body: [
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'A `double` stores its sign in one bit, the top bit of its 64 ([[ieee754]]). Positive and negative versions of the same number differ only in that bit. So `fabs` does no arithmetic: it clears bit 63. gcc emits a single `andpd` instruction with the mask `0x7FFFFFFFFFFFFFFF` and no function call. Because nothing is computed, the result is always exact.' },
          { t: 'list', items: [
            '`fabs(-3.5)` is 3.5; `fabs(-0.0)` is `+0.0`.',
            '`fabs(-INFINITY)` is `INFINITY`; `fabs(NAN)` is still NaN, with the sign bit cleared ([[inf-nan]]).',
          ] },
          { t: 'sub', text: 'Main use: "close enough" comparisons' },
          { t: 'p', text: 'Floating-point results carry tiny rounding errors, so `a == b` is often false when you expect true ([[float-comparison]]). The usual test is `fabs(a - b) < tolerance`.' },
          { t: 'example', id: 'functions/fabs-5', title: 'Compare sums with a tolerance', explain: '0.1 + 0.2 is stored as 0.30000000000000004, so `==` says no while the tolerance test says yes. 1 + 2 is exactly 3, so both say yes. 0.5 + 0.25 is exact in binary too.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double a, b, c;
    while (scanf("%lf %lf %lf", &a, &b, &c) == 3) {
        double diff = fabs((a + b) - c);
        printf("%g + %g vs %g: == says %s, diff %.3g, tolerance says %s\\n",
               a, b, c, a + b == c ? "yes" : "no", diff, diff < 1e-9 ? "yes" : "no");
    }
    return 0;
}
`, stdin: '0.1 0.2 0.3\n1 2 3\n0.5 0.25 0.75\n', tryThis: ['Try `0.1 0.7 0.8`.', 'For very large numbers a fixed tolerance is too small: try `1e20 1 1e20`.'] },
          { t: 'example', id: 'functions/fabs-6', edge: true, title: 'Negative zero', explain: '-0.0 is a real value in IEEE 754: all bits zero except the sign. `printf` shows it as `-0`, and `-0.0 == 0.0` is true. `fabs` clears the sign bit and gives `0`. `signbit` reads the sign bit directly.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1)
        printf("x = %g, fabs = %g, signbit(x) = %d, x == 0: %d\\n",
               x, fabs(x), signbit(x) != 0, x == 0.0);
    return 0;
}
`, stdin: '-0\n0\n-2.5\n', tryThis: ['Compute `-1e-320 * 1e-10` (underflows to -0).'] },
          { t: 'uses', items: [
            { icon: 'FlaskConical', title: 'Numerical code', text: 'Iterative solvers stop when `fabs(new - old) < 1e-12`.' },
            { icon: 'Gamepad2', title: 'Physics engines', text: 'Collision tests compare `fabs(dx)` with the sum of half-widths.' },
          ] },
        ],
      },
      {
        slug: 'sqrt',
        name: 'sqrt',
        summary: 'Square root of a `double`. On x86-64 gcc usually compiles it to one `sqrtsd` instruction; a negative input gives NaN.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double sqrt(double x)`'], ['Returns', '√x, correctly rounded; NaN if x < 0'], ['Link with', '`-lm`'], ['Variants', '`sqrtf`, `sqrtl`, `cbrt` (cube root)']],
        body: [
          { t: 'sub', text: 'Why -lm?' },
          { t: 'p', text: 'The maths functions are not in the main C library file (libc) but in a separate one, **libm**. gcc always links libc but only links libm when you add `-lm` at the end of the command. Without it you get `undefined reference to \'sqrt\'` from the linker, not the compiler ([[linking]]). The split is historical: early machines had no floating-point hardware and the maths code was big, so it lived in its own library. This applies to every function on the Maths pages here except [[fn:abs-llabs|abs]].' },
          { t: 'p', text: 'A confusing detail: `sqrt(2.0)` with a constant may work without `-lm`, because gcc computes it at compile time and never calls the library. With a variable it needs the library.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'x86-64 has a square-root instruction, `sqrtsd`, part of SSE2. IEEE 754 requires square root to be **correctly rounded**: the result is the double nearest to the true root. The hardware does this in about 15–20 clock cycles. With optimisation on (`-O1` and up), gcc emits `sqrtsd` directly instead of a call, plus a check: if the input was negative it also calls the library `sqrt`, only so that `errno` is set to `EDOM` (a domain error) as the standard asks.' },
          { t: 'table', head: ['Input', 'Result', 'Why'], rows: [
            ['`16`', '`4`', 'exact'],
            ['`2`', '`1.4142135623730951`', 'nearest double to √2'],
            ['`0` / `-0.0`', '`0` / `-0`', 'the sign of zero is kept'],
            ['`-4`', 'NaN, `errno = EDOM`', 'no real root ([[inf-nan]])'],
            ['`INFINITY`', '`inf`', ''],
          ] },
          { t: 'example', id: 'functions/sqrt-6', title: 'Square roots of your numbers', explain: '16 gives exactly 4. 2 gives 1.4142135623730951, the double closest to √2. 0 gives 0. -4 has no real square root: the result is NaN, which glibc prints as `-nan` (the hardware\'s default NaN has its sign bit set). 1e100 gives 1.0000000000000001e+50: 1e100 itself is not stored exactly, so neither is its root.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1)
        printf("sqrt(%g) = %.17g\\n", x, sqrt(x));
    return 0;
}
`, stdin: '16\n2\n0\n-4\n1e100\n', tryThis: ['Add `0.25` and `1e-100`.', 'Check the input with `if (x < 0)` and print a message instead.'] },
          { t: 'example', id: 'functions/sqrt-7', title: 'Distance between two points', explain: 'By Pythagoras the distance from (0,0) to (3,4) is √(3² + 4²) = √25 = 5. From (1,1) to (4,5) the differences are again 3 and 4. From (0,0) to (1,1) it is √2. [[fn:math-misc|hypot]] does the same job and avoids overflow for huge values.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x1, y1, x2, y2;
    while (scanf("%lf %lf %lf %lf", &x1, &y1, &x2, &y2) == 4) {
        double dx = x2 - x1, dy = y2 - y1;
        printf("(%g,%g) to (%g,%g): %.4f\\n", x1, y1, x2, y2, sqrt(dx * dx + dy * dy));
    }
    return 0;
}
`, stdin: '0 0 3 4\n1 1 4 5\n0 0 1 1\n', tryThis: ['Add `0 0 -6 -8`.'] },
          { t: 'example', id: 'functions/sqrt-8', edge: true, title: 'sqrt(2) squared is not 2', explain: 'The double nearest to √2 is very slightly larger than √2. Squaring it gives 2.0000000000000004, so the `==` test fails ([[float-comparison]]). For a perfect square such as 49, `sqrt` returns exactly 7 and squaring gives 49 again.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1) {
        double r = sqrt(x);
        printf("sqrt(%g)^2 = %.17g, equal: %s\\n", x, r * r, r * r == x ? "yes" : "no");
    }
    return 0;
}
`, stdin: '2\n49\n', tryThis: ['Try `3`, `10`, `0.01`.'] },
          { t: 'uses', items: [
            { icon: 'Gamepad2', title: 'Games', text: 'Distances between objects and the length of velocity vectors.' },
            { icon: 'FlaskConical', title: 'Statistics', text: 'Standard deviation is the square root of the average squared difference.' },
            { icon: 'Image', title: 'Graphics', text: 'Normalising vectors for lighting divides by `sqrt(x*x + y*y + z*z)`.' },
          ] },
        ],
      },
      {
        slug: 'pow',
        name: 'pow',
        summary: '`pow(x, y)` raises x to the power y. The result is a rounded `double`, even for whole numbers.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double pow(double x, double y)`'], ['Returns', 'x^y; NaN for a negative x with a fractional y; `inf` on overflow'], ['Link with', '`-lm` ([[fn:sqrt|why]])']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'C has no power operator. `2 ^ 3` compiles, but `^` is bitwise XOR: `0010 XOR 0011 = 0001`, so it gives 1, not 8. For powers you call `pow`, which also handles fractional and negative exponents: `pow(9, 0.5)` is 3 and `pow(10, -2)` is 0.01.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'There is no power instruction. For general x and y, glibc uses the identity x^y = 2^(y · log₂x): it computes the logarithm with extra internal precision, multiplies, then computes the exponential, and rounds to a `double` at the end. glibc\'s `pow` is accurate to within a hair of the true value (well under one unit in the last place), and exact whenever the true result is a representable double, such as `pow(2, 10)` = 1024. But the result is always a `double`, with all the limits of [[float-precision]].' },
          { t: 'table', head: ['Call', 'Result', 'Rule'], rows: [
            ['`pow(2, 10)`', '1024', 'exact'],
            ['`pow(x, 0)`', '1', 'for every x, even 0 and NaN'],
            ['`pow(10, -2)`', '0.01 (nearest double)', 'negative exponent = 1 / 10²'],
            ['`pow(-8, 1.0/3)`', 'NaN', 'negative base needs a whole exponent; use `cbrt(-8)` = -2'],
            ['`pow(-2, 3)`', '-8', 'whole exponent: allowed'],
            ['`pow(10, 400)`', '`inf`, `errno = ERANGE`', 'too big for a double'],
          ] },
          { t: 'example', id: 'functions/pow-5', title: 'Powers of your choice', explain: 'Each line is a base and an exponent. `2 10` is exactly 1024. `2 0.5` is √2. `10 -2` is 0.01. `-8 0.333…` is NaN because a negative base with a fractional exponent has no real answer. `0 0` is defined as 1. `10 400` overflows to `inf`.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x, y;
    while (scanf("%lf %lf", &x, &y) == 2)
        printf("pow(%g, %g) = %.17g\\n", x, y, pow(x, y));
    return 0;
}
`, stdin: '2 10\n2 0.5\n10 -2\n-8 0.3333333333333333\n0 0\n10 400\n', tryThis: ['Add `-2 3` and `-2 0.5`.', 'Add `1.0001 10000`.'] },
          { t: 'example', id: 'functions/pow-6', title: 'Compound interest', explain: 'Money grows by a factor (1 + rate) each year, so after n years it is `amount × (1 + rate)^n`. 1000 at 5% for 10 years becomes 1628.89; at 7% for 30 years it becomes 7612.26. The result is rounded to cents only when printed.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double amount, rate;
    int years;
    while (scanf("%lf %lf %d", &amount, &rate, &years) == 3) {
        double total = amount * pow(1 + rate / 100, years);
        printf("%.2f at %g%% for %d years -> %.2f\\n", amount, rate, years, total);
    }
    return 0;
}
`, stdin: '1000 5 10\n1000 7 30\n', tryThis: ['Try 1% for 70 years and 7% for 10 years: both roughly double the money.'] },
          { t: 'example', id: 'functions/pow-7', edge: true, title: 'XOR is not power, and big powers lose digits', explain: '`a ^ b` with 2 and 3 is XOR: binary 10 XOR 11 = 01, so 1. `pow` gives 8. For 3^39 the exact answer 4052555153018976267 needs 62 bits, but a double keeps only 53 bits of precision, so `pow` returns the nearest double, 4052555153018976256 (off by 11). The integer loop is exact.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;
    printf("%d ^ %d = %d (XOR), pow = %g\\n", a, b, a ^ b, pow(a, b));

    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    long long exact = 1;
    for (int i = 0; i < n; i++)
        exact *= 3;
    printf("3^%d: loop %lld, pow %.0f\\n", n, exact, pow(3, n));
    return 0;
}
`, stdin: '2 3\n39\n', tryThis: ['Change 39 to 33: 3^33 still fits in 53 bits, so both agree.'] },
          { t: 'uses', items: [
            { icon: 'Banknote', title: 'Finance', text: 'Loan payments and compound interest are built on `pow(1 + r, n)`.' },
            { icon: 'Music', title: 'Audio', text: 'Each musical semitone multiplies the frequency by `pow(2, 1.0/12)`.' },
            { icon: 'Monitor', title: 'Displays', text: 'Gamma correction raises each pixel value to a power such as 2.2.' },
          ] },
        ],
      },
      {
        slug: 'floor-ceil-round-trunc',
        name: 'floor, ceil, round, trunc, lround',
        summary: 'Four ways to turn a decimal into a whole number: down, up, to the nearest (halves away from zero), or toward zero.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double floor(double x)`'], ['Returns', 'a whole-number `double` (`lround`: a `long`)'], ['Link with', '`-lm` ([[fn:sqrt|why]])']],
        body: [
          { t: 'sub', text: 'Why there are four' },
          { t: 'p', text: 'A cast `(int)x` always chops the fractional part off ([[float-to-int]]). That is right for some jobs and wrong for others: you round a price to the nearest cent, you round the number of buses needed **up**, and you put a coordinate into the grid cell **below** it. Each function picks a direction:' },
          { t: 'table', head: ['x', '`floor` (down)', '`ceil` (up)', '`round` (nearest)', '`trunc` (toward 0)'], rows: [
            ['2.3', '2', '3', '2', '2'],
            ['2.5', '2', '3', '3', '2'],
            ['2.7', '2', '3', '3', '2'],
            ['-2.3', '**-3**', '-2', '-2', '-2'],
            ['-2.5', '-3', '-2', '**-3**', '-2'],
            ['-2.7', '-3', '-2', '-3', '-2'],
          ] },
          { t: 'list', items: [
            'For negative numbers "down" means more negative: `floor(-2.3)` is -3, while `trunc(-2.3)` is -2.',
            '`round` sends halves **away from zero**: 2.5 → 3 and -2.5 → -3. This differs from `printf("%.0f")`, which rounds halves to the even neighbour (2.5 prints as `2`).',
            'They return a `double` (2.0, not 2), because the whole number may be far too big for an `int`. Print with `%g` or `%.0f`. `lround` and `llround` round like `round` but return a `long` / `long long` directly; if the result does not fit, the value is unspecified.',
          ] },
          { t: 'sub', text: 'How they work inside' },
          { t: 'p', text: 'x86-64 CPUs since 2008 have `roundsd` (SSE4.1), which rounds a double with a mode in its instruction: down, up or toward zero. gcc uses it for `floor`, `ceil` and `trunc` when told the CPU has it (`-msse4.1` or `-march=native`); the default x86-64 target only assumes SSE2, so by default they are calls into libm. `round` (halves away from zero) has no matching hardware mode; glibc does it with bit operations on the exponent and mantissa ([[ieee754]]). Any double ≥ 2^52 (4503599627370496) is already whole, so all four return it unchanged.' },
          { t: 'example', id: 'functions/floor-ceil-round-trunc-6', title: 'All four directions, plus lround', explain: 'This prints the table above. Compare the positive and negative rows: `floor` and `ceil` swap roles, `trunc` always moves toward zero, and `round` takes 2.5 to 3 and -2.5 to -3. `lround` gives the same answers as a `long`, printed with `%ld`.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    printf("    x  floor  ceil round trunc lround\\n");
    while (scanf("%lf", &x) == 1)
        printf("%5.1f %6g %5g %5g %5g %6ld\\n",
               x, floor(x), ceil(x), round(x), trunc(x), lround(x));
    return 0;
}
`, stdin: '2.3\n2.5\n2.7\n-2.3\n-2.5\n-2.7\n', tryThis: ['Add `0.5`, `-0.5` and `0.49999999999999994`.', 'Add `1e20`: lround cannot represent it.'] },
          { t: 'example', id: 'functions/floor-ceil-round-trunc-7', title: 'How many buses?', explain: '`ceil` rounds up: 45 people need 1 bus of 50 seats, 101 people need 3 buses (101 / 50 = 2.02). `floor` tells how many full buses there are. The division is done in `double`, because `101 / 50` in integers would already chop to 2 ([[integer-division]]).',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    int people, seats;
    while (scanf("%d %d", &people, &seats) == 2) {
        double ratio = (double)people / seats;
        printf("%d people, %d seats: %.0f buses (%.0f full)\\n",
               people, seats, ceil(ratio), floor(ratio));
    }
    return 0;
}
`, stdin: '45 50\n101 50\n100 50\n', tryThis: ['Add `0 50`.', 'Integer-only alternative: `(people + seats - 1) / seats`.'] },
          { t: 'example', id: 'functions/floor-ceil-round-trunc-8', edge: true, title: 'Rounding money to cents', explain: 'The usual recipe is `round(x * 100) / 100`, and whether it works depends on how the multiplication rounds. 2.675 is stored as 2.67499999999999982…, but × 100 happens to round to exactly 267.5, so the result is 2.68. 1.005 is stored as 1.00499999999999989…, × 100 gives 100.49999999999999, and it rounds **down** to 1.00. 0.125 is exact in binary and gives 0.13. Real money code avoids this by storing whole cents in an integer.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1)
        printf("%g -> x*100 = %.17g -> %.2f\\n", x, x * 100, round(x * 100) / 100);
    return 0;
}
`, stdin: '2.675\n1.005\n0.125\n', tryThis: ['Try `2.665` and `1.115`.'] },
          { t: 'uses', items: [
            { icon: 'Banknote', title: 'Billing', text: 'Phone and cloud providers bill each started minute or hour with `ceil`.' },
            { icon: 'Image', title: 'Pixels', text: 'Graphics code maps a coordinate to a pixel with `floor`, so -0.5 lands in pixel -1, not 0.' },
          ] },
        ],
      },
      {
        slug: 'fmod',
        name: 'fmod',
        summary: 'Floating-point remainder: what is left of x after removing whole multiples of y. The sign follows x.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double fmod(double x, double y)`'], ['Returns', '`x - n*y` with `n = trunc(x/y)`; NaN if y is 0'], ['Link with', '`-lm` ([[fn:sqrt|why]])']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'The `%` operator only works on integers ([[integer-division]]); `5.5 % 2` is a compile error. `fmod` is the floating-point version: `fmod(5.5, 2)` is 1.5, because 2 fits twice into 5.5 and 1.5 is left over.' },
          { t: 'sub', text: 'The rule, and the sign' },
          { t: 'p', text: '`fmod(x, y)` takes n = x / y with the fraction chopped off (toward zero), then returns x − n·y. Because n is chopped toward zero, the result always has the **sign of x**, just like integer `%`:' },
          { t: 'table', head: ['Call', 'n', 'Result'], rows: [
            ['`fmod(7, 3)`', '2', '7 − 6 = **1**'],
            ['`fmod(-7, 3)`', '-2', '-7 + 6 = **-1**'],
            ['`fmod(7, -3)`', '-2', '7 − 6 = **1**'],
            ['`fmod(370, 360)`', '1', '**10**'],
            ['`fmod(1, 0)`', '', 'NaN (domain error)'],
          ] },
          { t: 'p', text: 'Unlike integer `% 0`, which crashes the program ([[division-by-zero]]), `fmod(x, 0)` returns NaN and the program carries on.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: '`fmod` is one of the few maths functions whose result is always **exact**: the remainder of two doubles is always a representable double. glibc computes it like long division in binary: it repeatedly subtracts y, shifted to line up with x\'s exponent, from the mantissa of x ([[ieee754]]). It never forms x / y as a rounded double, so no rounding error creeps in.' },
          { t: 'example', id: 'functions/fmod-8', title: 'Remainders and wrapping angles', explain: '`fmod` follows the sign of x: 7, 3 → 1 but -7, 3 → -1. For angles you want a result in 0–360, so the program adds y when the remainder is negative: -30° wraps to 330°. 370° wraps to 10°. With y = 0 the result is NaN (printed by glibc as `-nan`).',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x, y;
    while (scanf("%lf %lf", &x, &y) == 2) {
        double r = fmod(x, y);
        double wrapped = r < 0 ? r + y : r;      /* always 0..y for y > 0 */
        printf("fmod(%g, %g) = %g, wrapped = %g\\n", x, y, r, wrapped);
    }
    return 0;
}
`, stdin: '7 3\n-7 3\n7 -3\n5.5 2\n370 360\n-30 360\n1 0\n', tryThis: ['Add `725 360` and `-725 360`.', 'Add `10 2.5` (no remainder).'] },
          { t: 'example', id: 'functions/fmod-9', edge: true, title: 'fmod(1, 0.1) is not 0', explain: 'The double nearest 0.1 is a tiny bit **more** than 0.1 ([[float-precision]]). So 0.1 fits into 1.0 only 9 whole times, and the exact remainder is just under 0.1: 0.09999999999999995. `fmod` reports that exactly. 0.5 and 0.25 are exact in binary, so `fmod(1, 0.25)` is 0.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x, y;
    while (scanf("%lf %lf", &x, &y) == 2)
        printf("fmod(%g, %g) = %.17g\\n", x, y, fmod(x, y));
    return 0;
}
`, stdin: '1 0.1\n1 0.25\n0.3 0.1\n', tryThis: ['Use `remainder(x, y)` instead: it rounds n to the nearest, so the result lies between -y/2 and y/2.'] },
          { t: 'uses', items: [
            { icon: 'Gamepad2', title: 'Rotation', text: 'Games keep a heading between 0 and 360 degrees by wrapping with `fmod`.' },
            { icon: 'Clock', title: 'Time of day', text: '`fmod(seconds, 86400)` gives the seconds since midnight from a fractional timestamp.' },
            { icon: 'Music', title: 'Oscillators', text: 'Audio synthesisers keep a wave\'s phase in 0–1 with `fmod(phase + step, 1.0)`.' },
          ] },
        ],
      },
      {
        slug: 'isnan',
        name: 'isnan',
        summary: 'Tests whether a floating value is NaN ("not a number"), the only value that is not equal to itself.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`int isnan(x)` (macro, any floating type)'], ['Returns', 'non-zero if x is NaN, else 0'], ['Siblings', '`isinf`, `isfinite`, `signbit`'], ['Link with', 'nothing extra (inlined)']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'NaN is the result of an operation with no sensible answer: `0.0 / 0.0`, `sqrt(-1)`, `inf - inf`, or reading the text `nan`. How it is stored is explained in [[inf-nan]]. The trouble is that **every comparison with NaN is false**, including `x == x`. So `if (x == NAN)` can never be true; you need a dedicated test.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: '`isnan` is a **macro**, not a single function: it looks at the type of its argument (float, double or long double) and picks the matching check. gcc turns it into `__builtin_isnan`, which compiles to one instruction, `ucomisd x, x`: comparing x with itself. For NaN the CPU reports "unordered" (it sets the parity flag), and the next instruction tests that flag. No library call, so it works without `-lm`.' },
          { t: 'p', text: 'The old trick `x != x` relies on the same rule and also works, but `-ffast-math` tells gcc to assume NaN never occurs and then it may optimise the test away. `isnan` states what you mean.' },
          { t: 'example', id: 'functions/isnan-5', title: 'Classify special values', explain: '`scanf("%lf")` accepts `nan` and `inf` as input. For 1.5 and 0 all three tests are ordinary. For `nan`, `isnan` is 1 and `x == x` is **0**. Infinities are not NaN: `isinf` is 1 and they equal themselves. glibc\'s `isinf` returns -1 for minus infinity, so test it as true/false, not `== 1`.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1)
        printf("%-5g isnan %d, isinf %2d, x == x: %d\\n", x, isnan(x) != 0, isinf(x), x == x);
    return 0;
}
`, stdin: '1.5\nnan\ninf\n-inf\n0\n', tryThis: ['Add `isfinite(x)` to the output.'] },
          { t: 'example', id: 'functions/isnan-6', title: 'One NaN poisons a whole average', explain: 'Every arithmetic operation with NaN gives NaN, so the plain sum of `3 nan 5 4` is NaN and so is its average. The second loop skips values for which `isnan` is true and averages the remaining three: 4. `x > max` is false for NaN, so code that tracks a maximum silently ignores it instead of noticing.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double v[100];
    int n = 0;
    while (n < 100 && scanf("%lf", &v[n]) == 1)
        n++;

    double sum = 0, clean = 0;
    int good = 0;
    for (int i = 0; i < n; i++) {
        sum += v[i];
        if (!isnan(v[i])) {
            clean += v[i];
            good++;
        }
    }
    printf("plain average: %g\\n", sum / n);
    printf("without NaN:   %g (%d of %d values)\\n", clean / good, good, n);
    return 0;
}
`, stdin: '3 nan 5 4\n', tryThis: ['Remove `nan` from the input.', 'Put `inf` in instead: `isnan` does not catch it.'] },
          { t: 'example', id: 'functions/isnan-7', edge: true, title: 'Making NaN at run time', explain: 'The inputs are read so that gcc cannot compute the answers at compile time. 0/0 and inf − inf are NaN; 1/0 is `inf`, not NaN. `sqrt(-1)` is NaN too. glibc prints a NaN with its sign bit set as `-nan`, which is how x86-64 creates them.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double zero, one, inf;
    if (scanf("%lf %lf %lf", &zero, &one, &inf) != 3)
        return 1;
    double r[4] = { zero / zero, one / zero, inf - inf, sqrt(-one) };
    const char *what[4] = { "0/0", "1/0", "inf-inf", "sqrt(-1)" };
    for (int i = 0; i < 4; i++)
        printf("%-9s = %-5g isnan: %d\\n", what[i], r[i], isnan(r[i]) != 0);
    return 0;
}
`, stdin: '0 1 inf\n', tryThis: ['Add `inf * 0` to the list.'] },
          { t: 'uses', items: [
            { icon: 'Thermometer', title: 'Sensor data', text: 'Missing readings are often stored as NaN and filtered with `isnan` before averaging.' },
            { icon: 'FlaskConical', title: 'Scientific code', text: 'Simulations check `isnan` after each step to stop early when a calculation blows up.' },
          ] },
        ],
      },
      {
        slug: 'math-misc',
        name: 'sin, cos, log, hypot, fmax',
        summary: 'More of <math.h>: trigonometry in radians, logarithms, a hypotenuse that does not overflow, and the larger of two doubles.',
        facts: [['Header', '[[hdr:math-h]]'], ['Signature', '`double sin(double radians)`'], ['Returns', 'a `double`; NaN or ±inf for bad input'], ['Link with', '`-lm` ([[fn:sqrt|why]])']],
        body: [
          { t: 'table', head: ['Function', 'Computes', 'Watch out for'], rows: [
            ['`sin`, `cos`, `tan`', 'trigonometry', 'the angle is in **radians**'],
            ['`asin`, `acos`, `atan2(y, x)`', 'angle from a ratio', '`atan2` gets the quadrant right'],
            ['`exp`, `log`', 'eˣ and natural log (base e)', '`log(0)` = -inf, `log(-1)` = NaN'],
            ['`log10`, `log2`', 'logs in base 10 and 2', ''],
            ['`hypot(x, y)`', '√(x² + y²)', 'no overflow in between'],
            ['`fmax`, `fmin`', 'larger / smaller', 'ignore a NaN argument'],
            ['`cbrt`', 'cube root', 'works for negatives, unlike `pow`'],
          ] },
          { t: 'sub', text: 'Radians, and where π comes from' },
          { t: 'p', text: 'All trig functions use radians: a full circle is 2π, so degrees × π / 180 gives radians. Many tutorials use `M_PI`, but it is a POSIX extra, not standard C: with `gcc -std=c17` it is **not defined** (it only appears with `-std=gnu17`, the default, or `_DEFAULT_SOURCE`). Portable code defines its own: `const double PI = acos(-1.0);`.' },
          { t: 'sub', text: 'How sin and cos work inside' },
          { t: 'p', text: 'SSE2 has no sine instruction. (The old x87 `fsin` exists but is inaccurate for large angles.) glibc first reduces the angle to a small range: it subtracts the right multiple of π/2, using π stored to far more than double precision so that even `sin(1e22)` comes out correct. Then it evaluates a short polynomial that approximates sine on that small range. The result is accurate to within one unit in the last place.' },
          { t: 'example', id: 'functions/math-misc-5', title: 'Sine and cosine of degrees', explain: 'sin 30° is 0.5 and cos 60° is 0.5 up to rounding. sin 180° is not 0 but 1.2246e-16: π itself cannot be stored exactly, so the angle is a tiny bit off and its sine is that tiny difference ([[float-precision]]). `%.4f` hides such noise, `%g` shows it.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    const double PI = acos(-1.0);
    double deg;
    while (scanf("%lf", &deg) == 1) {
        double rad = deg * PI / 180;
        printf("%5g deg = %.6f rad: sin %.4f  cos %.4f  (sin %%g: %g)\\n",
               deg, rad, sin(rad), cos(rad), sin(rad));
    }
    return 0;
}
`, stdin: '0\n30\n60\n90\n180\n', tryThis: ['Add `45` and `270`.', 'Print `atan2(1, -1) * 180 / PI`: 135, an angle in the correct quadrant.'] },
          { t: 'example', id: 'functions/math-misc-6', title: 'Logarithms', explain: '`log` is the natural log: log(e) would be 1, log(1000) is 6.9. `log10(1000)` is 3 (the number of zeros), `log2(1024)` is 10 (the number of bits). `log(0)` is `-inf` and log of a negative number is NaN.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x;
    while (scanf("%lf", &x) == 1)
        printf("x = %-5g log %-9.4g log10 %-6g log2 %g\\n", x, log(x), log10(x), log2(x));
    return 0;
}
`, stdin: '1\n1000\n1024\n0\n-1\n', tryThis: ['Use `log2(n)` to estimate how many bits a number needs.'] },
          { t: 'example', id: 'functions/math-misc-7', edge: true, title: 'hypot survives where sqrt(x*x + y*y) overflows', explain: 'For 3 and 4 both give 5. For 1e200, `x * x` is 1e400, beyond the largest double, so it becomes `inf` before `sqrt` ever runs. `hypot` scales the values internally and returns the right answer, 1.4142e200. `fmax(1, NaN)` returns 1, ignoring the NaN, while the plain `a > b ? a : b` test returns the NaN.',
            code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double x, y;
    while (scanf("%lf %lf", &x, &y) == 2) {
        printf("x=%g y=%g: sqrt(x*x+y*y) = %g, hypot = %g\\n", x, y, sqrt(x * x + y * y), hypot(x, y));
        printf("    fmax = %g, (x > y ? x : y) = %g\\n", fmax(x, y), x > y ? x : y);
    }
    return 0;
}
`, stdin: '3 4\n1e200 1e200\n1 nan\n', tryThis: ['Try `1e-200 1e-200`: there x*x underflows to 0.'] },
          { t: 'uses', items: [
            { icon: 'Gamepad2', title: 'Games and animation', text: 'Rotating sprites and moving along circles use `sin` and `cos`; aiming uses `atan2`.' },
            { icon: 'Music', title: 'Audio', text: 'A pure tone is `sin(2 * PI * freq * t)`; decibels are `20 * log10(ratio)`.' },
            { icon: 'Globe', title: 'Maps', text: 'GPS distance on Earth (the haversine formula) is built from `sin`, `cos` and `atan2`.' },
          ] },
        ],
      },
      {
        slug: 'complex-functions',
        name: 'creal, cimag, cabs, csqrt',
        summary: 'Work with complex numbers (`double complex` from <complex.h>): their real and imaginary parts, magnitude, and square roots of negatives.',
        facts: [['Header', '[[hdr:complex-h]]'], ['Signature', '`double cabs(double complex z)`'], ['Returns', '`creal`/`cimag`/`cabs`: double; `csqrt`: double complex'], ['Since', 'C99 (optional from C11; gcc has it)'], ['Link with', '`-lm`']],
        body: [
          { t: 'sub', text: 'What a complex number is in C' },
          { t: 'p', text: 'A complex number a + bi has a real part a and an imaginary part b, where i² = -1. `double complex` ([[kw:complex|_Complex]]) is stored as **two doubles side by side**, real first: 16 bytes. The macro `I` is the imaginary unit, and `CMPLX(a, b)` (C11) builds a + bi. The normal operators `+ - * /` work on complex values.' },
          { t: 'table', head: ['Function', 'Gives', 'For 3 + 4i'], rows: [
            ['`creal(z)`', 'the real part (first double)', '3'],
            ['`cimag(z)`', 'the imaginary part (second double)', '4'],
            ['`cabs(z)`', 'magnitude √(a² + b²), via `hypot`', '5'],
            ['`carg(z)`', 'angle in radians, via `atan2(b, a)`', '0.9273'],
            ['`csqrt(z)`', 'the principal square root', '2 + 1i'],
            ['`conj(z)`', 'a − bi', '3 − 4i'],
          ] },
          { t: 'p', text: '`creal` and `cimag` do no maths: they just read one of the two stored doubles. `printf` has no complex format, so you print the two parts separately with `%g`.' },
          { t: 'sub', text: 'Why csqrt is useful' },
          { t: 'p', text: '`sqrt(-4)` is NaN because no real number squares to -4 ([[fn:sqrt]]). `csqrt(-4)` is `2i`. This is what lets a quadratic equation with a negative discriminant still have two answers.' },
          { t: 'example', id: 'functions/complex-functions-6', title: 'Solve any quadratic equation', explain: 'For ax² + bx + c = 0 the roots are (-b ± √(b² − 4ac)) / 2a. With `1 2 5` the discriminant is 4 − 20 = -16; `csqrt` gives 4i, so the roots are -1 + 2i and -1 − 2i. With `1 -3 2` the discriminant is 1 and the roots are the real numbers 2 and 1 (imaginary part 0; `-0i` is a negative zero, [[fn:fabs|see fabs]]). With `1 0 1` the roots are ±i.',
            code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double a, b, c;
    while (scanf("%lf %lf %lf", &a, &b, &c) == 3) {
        double complex d  = csqrt(CMPLX(b * b - 4 * a * c, 0.0));
        double complex r1 = (-b + d) / (2 * a);
        double complex r2 = (-b - d) / (2 * a);
        printf("%gx^2 + %gx + %g: x1 = %g%+gi, x2 = %g%+gi\\n",
               a, b, c, creal(r1), cimag(r1), creal(r2), cimag(r2));
    }
    return 0;
}
`, stdin: '1 2 5\n1 -3 2\n1 0 1\n', tryThis: ['Add `1 -2 1` (one double root).', 'Print `cabs(r1)`.'] },
          { t: 'example', id: 'functions/complex-functions-7', title: 'Magnitude and angle', explain: '3 + 4i has magnitude 5 and angle 0.9273 radians (53.13°). -1 + 0i has magnitude 1 and angle π. Multiplying by `I` rotates a point by 90°: 3 + 4i becomes -4 + 3i. `sizeof` confirms the two doubles: 16 bytes.',
            code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double re, im;
    while (scanf("%lf %lf", &re, &im) == 2) {
        double complex z = CMPLX(re, im);
        double complex r = z * I;
        printf("z = %g%+gi: cabs %g, carg %.4f, z*I = %g%+gi\\n",
               creal(z), cimag(z), cabs(z), carg(z), creal(r), cimag(r));
    }
    printf("sizeof(double complex) = %zu\\n", sizeof(double complex));
    return 0;
}
`, stdin: '3 4\n-1 0\n0 1\n', tryThis: ['Add `1 1`: magnitude √2, angle π/4.'] },
          { t: 'example', id: 'functions/complex-functions-8', edge: true, title: 'The sign of a zero picks the root', explain: '-4 + 0i and -4 − 0i are equal as numbers, but `csqrt` uses the sign of the zero imaginary part to decide which side of the "branch cut" you are on: +0 gives +2i, -0 gives -2i. Both are valid square roots of -4; C picks one by this rule ([[ieee754]] keeps the sign of zero).',
            code: `#include <stdio.h>
#include <complex.h>

int main(void)
{
    double x;
    if (scanf("%lf", &x) != 1)
        return 1;
    double complex up   = csqrt(CMPLX(x, 0.0));
    double complex down = csqrt(CMPLX(x, -0.0));
    printf("csqrt(%g + 0i) = %g%+gi\\n", x, creal(up), cimag(up));
    printf("csqrt(%g - 0i) = %g%+gi\\n", x, creal(down), cimag(down));
    return 0;
}
`, stdin: '-4\n', tryThis: ['Try a positive number such as `9`: the zero sign then only affects the imaginary part\'s sign.'] },
          { t: 'uses', items: [
            { icon: 'Music', title: 'Signal processing', text: 'The Fast Fourier Transform behind audio spectrum displays works on arrays of complex numbers; `cabs` gives each frequency\'s strength.' },
            { icon: 'Cpu', title: 'Electronics', text: 'AC circuit analysis treats impedance as a complex number.' },
            { icon: 'Image', title: 'Fractals', text: 'The Mandelbrot set repeats z = z² + c and checks whether `cabs(z)` exceeds 2.' },
          ] },
        ],
      },
    ],
  },

  // ───── PROGRAM CONTROL ─────
  {
    title: 'Program control',
    blurb: 'Ending the program, checking assumptions, sorting, and asking for memory (from <stdlib.h> and <assert.h>).',
    items: [
      {
        slug: 'exit-atexit',
        name: 'exit, atexit',
        summary: '`exit(status)` ends the program from anywhere, after running the functions registered with `atexit` and flushing all output.',
        facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void exit(int status)`'], ['Returns', 'never returns'], ['Status values', '`EXIT_SUCCESS` (0), `EXIT_FAILURE` (1)'], ['Related', '`atexit`, `_Exit`, `abort`']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: '`return` from `main` ends the program, but only from `main`. When a helper function deep inside the program finds a fatal problem (a missing file, impossible input), it needs a way to stop everything right there. `exit(status)` does that from any function. The status number reaches the shell or parent program exactly as a return value from main would ([[exit-status]]).' },
          { t: 'sub', text: 'What exit does, in order' },
          { t: 'list', items: [
            '1. Calls every function registered with `atexit`, in **reverse** order of registration (last registered runs first).',
            '2. Flushes every output stream, so text still waiting in a buffer is written ([[streams-buffers]]), then closes all open files.',
            '3. Hands the status to the operating system (on Linux, the `exit_group` system call). The process is gone; the OS frees its memory.',
          ] },
          { t: 'p', text: 'The standard says that returning a value from `main` has the same effect as calling `exit` with it, so both run steps 1–3.' },
          { t: 'table', head: ['How the program ends', 'atexit handlers', 'Buffers flushed', 'Status'], rows: [
            ['`return n;` from main', 'yes', 'yes', 'n'],
            ['`exit(n)` anywhere', 'yes', 'yes', 'n'],
            ['`_Exit(n)` (C99)', 'no', 'no (glibc)', 'n'],
            ['`abort()` / failed [[fn:assert|assert]]', 'no', 'no', 'killed by SIGABRT'],
          ] },
          { t: 'sub', text: 'atexit' },
          { t: 'p', text: '`int atexit(void (*f)(void))` takes the **name of a function** that has no parameters and returns nothing, and remembers it for later. (The `(*f)` syntax is a function pointer, a later topic: you just write the function\'s name.) At least 32 functions can be registered. It returns 0 on success. Typical handlers save state, delete temporary files or print a summary.' },
          { t: 'example', id: 'functions/exit-atexit-8', title: 'Stop from a helper function', explain: 'The helper reads 5 and returns it. Then it reads -1, prints its message and calls `exit(EXIT_FAILURE)`: the loop in `main` never continues and `main finished normally` is never printed. Before the program ends, the two handlers run, `say_bye` first because it was registered last. The exit status is 1.',
            code: `#include <stdio.h>
#include <stdlib.h>

static void close_log(void) { printf("handler: log closed\\n"); }
static void say_bye(void)   { printf("handler: bye\\n"); }

static int read_positive(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n <= 0) {
        printf("bad input, stopping\\n");
        exit(EXIT_FAILURE);              /* ends the whole program here */
    }
    return n;
}

int main(void)
{
    atexit(close_log);
    atexit(say_bye);                     /* registered last, runs first */

    int total = 0;
    for (int i = 0; i < 3; i++) {
        int n = read_positive();
        total += n;
        printf("read %d, total %d\\n", n, total);
    }
    printf("main finished normally\\n");
    return 0;                            /* handlers run here too */
}
`, stdin: '5\n-1\n7\n', tryThis: ['Change the input to `5 2 7`: main finishes, the handlers still run and the status is 0.', 'Swap the two `atexit` lines.'] },
          { t: 'example', id: 'functions/exit-atexit-9', edge: true, title: '_Exit throws away buffered output', explain: 'The first line is pushed out with `fflush`. The second line is only in the stdout buffer when `_Exit` ends the process, and `_Exit` skips flushing, so it is never written. The handler does not run either. (When output goes to a pipe or file, as here, stdout is fully buffered, so even a `\\n` does not save the line.)',
            code: `#include <stdio.h>
#include <stdlib.h>

static void handler(void) { printf("handler ran\\n"); }

int main(void)
{
    int code;
    if (scanf("%d", &code) != 1)
        return 1;
    atexit(handler);

    printf("first line, flushed\\n");
    fflush(stdout);
    printf("second line, still in the buffer\\n");
    _Exit(code);
}
`, stdin: '3\n', tryThis: ['Replace `_Exit` with `exit` and see both the second line and the handler.'] },
          { t: 'uses', items: [
            { icon: 'Terminal', title: 'Command-line tools', text: 'Tools call `exit(1)` on bad arguments; shell scripts check the status with `if` or `&&`.' },
            { icon: 'Database', title: 'Clean shutdown', text: 'Programs register `atexit` handlers that remove lock files and flush logs, whatever path leads to the exit.' },
          ] },
        ],
      },
      {
        slug: 'assert',
        name: 'assert',
        summary: 'A debugging check: `assert(cond)` does nothing when cond is true; otherwise it prints the file, line and condition and aborts the program.',
        facts: [['Header', '[[hdr:assert-h]]'], ['Signature', '`void assert(scalar expression)` (macro)'], ['Returns', 'nothing; aborts when false'], ['Turn off', 'compile with `-DNDEBUG`'], ['Compile-time version', '[[kw:static-assert|_Static_assert]]']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Some things should be impossible if your code is correct: a count that can never be zero, an index that is always in range. `assert` writes that belief into the code and checks it every time the program runs. If it is ever false, you have found a **bug**, and the program stops immediately at the line that noticed, instead of carrying on with bad data and failing somewhere far away.' },
          { t: 'p', text: '`assert` is for programmer mistakes, not for bad user input. A user typing `abc` is not a bug; handle that with a normal `if` and a message.' },
          { t: 'sub', text: 'What it expands to' },
          { t: 'p', text: '`assert` is a macro, so the preprocessor ([[compilation-pipeline]]) rewrites it before compiling. In glibc, `assert(count > 0)` on line 12 of `main.c` becomes roughly:' },
          { t: 'code', code: `((count > 0) ? (void)0
             : __assert_fail("count > 0", "main.c", 12, __func__))`, caption: 'The condition is turned into a string with the # operator; __FILE__ and __LINE__ supply the location.' },
          { t: 'p', text: 'When the condition is false, `__assert_fail` writes `prog: main.c:12: average: Assertion \'count > 0\' failed.` to stderr and calls `abort()`. `abort` raises the signal SIGABRT, which kills the process at once: no [[fn:exit-atexit|atexit]] handlers, no flushing of stdout. A shell shows the exit status as 134 (128 + signal number 6).' },
          { t: 'sub', text: 'NDEBUG switches every assert off' },
          { t: 'p', text: 'If the macro `NDEBUG` is defined before `<assert.h>` is included (for example with `gcc -DNDEBUG`, common in release builds), `assert(anything)` expands to `((void)0)`. The condition is **not evaluated at all**. So never put work that must happen inside an assert: `assert(scanf("%d", &n) == 1)` stops reading input in a release build.' },
          { t: 'example', id: 'functions/assert-9', title: 'Guard a function\'s assumption', explain: 'The function `average` assumes it is never called with `count` 0, because dividing by 0 would be meaningless. With the input `3` and three numbers the check passes and the average is 20. With `0` the assertion fails: the program is killed by SIGABRT and the message (on stderr) names the file, line, function and condition.',
            code: `#include <stdio.h>
#include <assert.h>

static double average(int sum, int count)
{
    assert(count > 0);                   /* a bug if this is ever false */
    return (double)sum / count;
}

int main(void)
{
    int count, sum = 0, x;
    if (scanf("%d", &count) != 1 || count < 0)
        return 1;
    for (int i = 0; i < count && scanf("%d", &x) == 1; i++)
        sum += x;
    printf("average = %g\\n", average(sum, count));
    return 0;
}
`, stdin: '3\n10 20 30\n', tryThis: ['Change the first input to `0` and look at the error message.', 'A real program would check `count == 0` in main and print a message; add that check.'] },
          { t: 'example', id: 'functions/assert-10', edge: true, title: 'Side effects vanish with NDEBUG', explain: '`NDEBUG` is defined before the include, so both asserts expand to nothing. The `++calls > 0` inside the first assert never runs: `calls` stays 0. The second assert is false but nothing happens, and the program prints its last line. Delete the `#define` and the first assert increments `calls`, then the second aborts the program.',
            code: `#define NDEBUG
#include <stdio.h>
#include <assert.h>

int main(void)
{
    int calls = 0;
    int x;
    if (scanf("%d", &x) != 1)
        return 1;
    assert(++calls > 0);                 /* never evaluated with NDEBUG */
    assert(x > 100);                     /* false, but ignored          */
    printf("calls = %d, x = %d, still running\\n", calls, x);
    return 0;
}
`, stdin: '5\n', tryThis: ['Remove the `#define NDEBUG` line.'] },
          { t: 'note', tone: 'info', title: 'Lost output on abort', text: 'Because `abort` skips flushing, anything your program printed with `printf` that is still in the stdout buffer is lost when an assertion fails while output goes to a file or pipe. The assertion message itself goes to unbuffered stderr, so you always see it ([[streams-buffers]]).' },
          { t: 'uses', items: [
            { icon: 'ShieldCheck', title: 'Internal consistency', text: 'Databases such as SQLite are full of asserts that check their own data structures in debug builds.' },
            { icon: 'FlaskConical', title: 'Tests', text: 'Simple test programs call `assert(add(2, 2) == 4)` for each expected result.' },
          ] },
        ],
      },
      {
        slug: 'qsort',
        name: 'qsort',
        summary: 'Sorts an array of any type in place, using a comparison function you write.',
        facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`qsort(base, count, size, compare)`'], ['Returns', 'nothing: the array itself is reordered'], ['Comparator', 'returns < 0, 0 or > 0'], ['Stable?', 'no: equal items may change order']],
        body: [
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Sorting is needed everywhere, and writing a correct, fast sort is hard. C has one generic sort that works for ints, doubles, words or records. Since C has no templates, `qsort` cannot know the element type. Instead it works with raw bytes and asks you four things:' },
          { t: 'list', items: [
            '`base`: where the array starts (for an array `a`, just write `a`). Arrays are a later topic; here an array is simply `count` values stored side by side.',
            '`count`: how many elements.',
            '`size`: how many bytes one element takes: `sizeof a[0]` ([[sizeof]]).',
            '`compare`: the name of a function that says which of two elements comes first.',
          ] },
          { t: 'p', text: 'With `size`, qsort can find element k at byte offset k × size, and it can swap two elements by copying `size` bytes, like [[fn:memcpy-memmove|memcpy]]. It never needs to understand what the bytes mean. Only your comparator does.' },
          { t: 'sub', text: 'The comparator contract' },
          { t: 'p', text: 'qsort calls your function with the **addresses** of two elements, as `const void *` ("address of something", [[void-type]]). Your function converts each to the right type, reads the values and returns:' },
          { t: 'list', items: [
            'a **negative** number if the first should come before the second,',
            '**0** if they are equal for sorting purposes,',
            'a **positive** number if the first should come after.',
            'The answers must be consistent: same pair, same answer; if a < b and b < c then a < c. A comparator that breaks this (for example, one that returns a random number) gives undefined behaviour, not just a strange order.',
          ] },
          { t: 'code', code: `static int cmp_int(const void *pa, const void *pb)
{
    int a = *(const int *)pa;      /* read the int stored at address pa */
    int b = *(const int *)pb;
    return (a > b) - (a < b);      /* 1, 0 or -1, never overflows */
}`, caption: 'The standard recipe for ints. `*(const int *)pa` means "treat pa as the address of an int and read that int". Pointers are a later topic; copy the pattern.' },
          { t: 'sub', text: 'How it works inside' },
          { t: 'p', text: 'The standard does not say which algorithm qsort uses or guarantee its speed, despite the name ("quicksort"). glibc used a merge sort for many years and has switched to introsort (quicksort that falls back to heapsort) in recent versions; both need about n·log₂n comparisons, about 20,000 for 1,000 elements. Neither is **stable**: two elements that compare equal may end up in either order.' },
          { t: 'example', id: 'functions/qsort-10', title: 'Sort the numbers you type', explain: 'Up to 100 numbers are read into an array, then sorted with the comparator above. `-3` comes first and `42` last; the two `7`s end up next to each other. To sort from largest to smallest, swap `a` and `b` in the comparator\'s return line.',
            code: `#include <stdio.h>
#include <stdlib.h>

static int cmp_int(const void *pa, const void *pb)
{
    int a = *(const int *)pa;
    int b = *(const int *)pb;
    return (a > b) - (a < b);
}

int main(void)
{
    int a[100];
    int n = 0;
    while (n < 100 && scanf("%d", &a[n]) == 1)
        n++;

    qsort(a, n, sizeof a[0], cmp_int);

    for (int i = 0; i < n; i++)
        printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`, stdin: '42 7 -3 19 7 0 8\n', tryThis: ['Sort in descending order.', 'Sort by distance from 10: compare `abs(a - 10)` with `abs(b - 10)`.'] },
          { t: 'example', id: 'functions/qsort-11', title: 'Sort words alphabetically', explain: 'Each word occupies a fixed 16-byte row, so `size` is 16 and qsort moves whole rows. The comparator hands both rows to [[fn:strcmp|strcmp]], which already returns negative/0/positive. Capital letters sort before lower case, so `Zoe` comes before `adam`.',
            code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int cmp_word(const void *pa, const void *pb)
{
    return strcmp((const char *)pa, (const char *)pb);
}

int main(void)
{
    char words[50][16];
    int n = 0;
    while (n < 50 && scanf("%15s", words[n]) == 1)
        n++;

    qsort(words, n, sizeof words[0], cmp_word);   /* sizeof words[0] is 16 */

    for (int i = 0; i < n; i++)
        printf("%s\\n", words[i]);
    return 0;
}
`, stdin: 'pear apple Zoe banana adam cherry\n', tryThis: ['Make the sort ignore case by comparing with [[fn:toupper-tolower|tolower]] first.'] },
          { t: 'example', id: 'functions/qsort-12', edge: true, title: 'Why "return a - b" is a broken comparator', explain: 'Many tutorials write `return a - b;`. For 2147483647 and -1 the true difference is 2147483648, which does not fit in an `int`: in the comparator that is undefined behaviour ([[signed-overflow]]). This program computes the difference safely in `long long` and shows what a 32-bit result wraps to on gcc / x86-64: -2147483648, a **negative** answer claiming the large number is smaller. The `(a > b) - (a < b)` form returns 1, correctly.',
            code: `#include <stdio.h>

int main(void)
{
    int a, b;
    while (scanf("%d %d", &a, &b) == 2) {
        long long true_diff = (long long)a - b;
        int wrapped = (int)(unsigned)true_diff;       /* what 32 bits keep (gcc) */
        int safe = (a > b) - (a < b);
        printf("a=%d b=%d: true a-b = %lld, as int = %d, safe = %d\\n",
               a, b, true_diff, wrapped, safe);
    }
    return 0;
}
`, stdin: '5 3\n2147483647 -1\n-2147483648 1\n', tryThis: ['Try `-5 3` (no overflow, both agree).'] },
          { t: 'uses', items: [
            { icon: 'ListOrdered', title: 'Leaderboards', text: 'Games sort score records by points with a comparator that looks at one field.' },
            { icon: 'Database', title: 'Before searching', text: 'Sorted data can be searched in log₂n steps with `bsearch`, which takes the same comparator.' },
            { icon: 'Terminal', title: 'Unix sort', text: 'Command-line tools sort lines of text by comparing them with `strcmp` or a numeric comparator.' },
          ] },
        ],
      },
      {
        slug: 'malloc-free',
        name: 'malloc, free',
        summary: 'Ask for a block of memory while the program runs (`malloc`), and give it back when you are finished (`free`).',
        facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`void *malloc(size_t bytes)`'], ['Returns', 'the address of the block, or `NULL` if there is none'], ['Give back with', '`free(address)`'], ['Related', '`calloc` (zeroed), `realloc` (resize)']],
        body: [
          { t: 'note', tone: 'info', title: 'A first look only', text: 'Pointers and dynamic memory are a later topic. This page shows the basic recipe: ask, check, use, give back. Treat the `*` and `p[i]` syntax as a pattern to copy for now.' },
          { t: 'sub', text: 'Why it exists' },
          { t: 'p', text: 'Every variable you declare has a size fixed when you write the program: `int scores[100]` is 400 bytes (with a 4-byte `int`). But often the size is only known while the program runs: how many numbers will the user type? How big is this file? `malloc` asks for exactly the number of bytes you need at that moment.' },
          { t: 'sub', text: 'Where the memory comes from' },
          { t: 'p', text: 'Ordinary local variables usually live in the **stack** (or only in registers), a region that grows and shrinks automatically as functions are called and return. `malloc` hands out memory from the **heap**, a large region managed by the C library. The heap keeps a list of free blocks. `malloc(n)`:' },
          { t: 'list', items: [
            '1. looks for a free block of at least n bytes (glibc rounds up to a multiple of 16 and keeps a small header just before the block that records its size),',
            '2. if none is free, asks the operating system for more memory (on Linux with the `brk` or `mmap` system calls; glibc uses `mmap` for blocks of 128 KiB or more),',
            '3. returns the **address** of the block ([[memory-addresses]]), or `NULL` if no memory could be found.',
          ] },
          { t: 'p', text: '`free(p)` gives the block back to the heap\'s free list so a later `malloc` can reuse it. glibc usually keeps it rather than returning it to the operating system straight away. The block is no longer yours: reading or writing it after `free` is undefined behaviour.' },
          { t: 'sub', text: 'The rules' },
          { t: 'list', items: [
            'Ask in **bytes**: for n ints, `malloc(n * sizeof(int))` ([[sizeof]]).',
            '**Check for NULL** before using the block.',
            'The new block contains leftover garbage, like an uninitialised local ([[initialization]]). `calloc(n, size)` returns a block filled with zeros instead.',
            '**One `free` for every `malloc`**, exactly once. Forgetting is a *memory leak*: long-running programs slowly grow. Freeing twice can corrupt the heap. `free(NULL)` is allowed and does nothing.',
            'When the program ends the operating system takes back all its memory anyway; leaks matter for programs that run for a long time.',
          ] },
          { t: 'example', id: 'functions/malloc-free-9', title: 'Store as many numbers as the user says', explain: 'The first number says how many values follow (5). `malloc` reserves exactly 5 × 4 = 20 bytes, the program checks for `NULL`, fills the block, uses it twice (average 6.4, then the values in reverse) and gives it back with `free`.',
            code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n <= 0)
        return 1;

    int *values = malloc(n * sizeof(int));      /* ask for n ints */
    if (values == NULL) {                        /* always check   */
        printf("out of memory\\n");
        return 1;
    }

    int count = 0, sum = 0;
    while (count < n && scanf("%d", &values[count]) == 1) {
        sum += values[count];
        count++;
    }
    printf("got %d values (%zu bytes), average %g\\n",
           count, n * sizeof(int), count ? (double)sum / count : 0.0);

    printf("reversed:");
    for (int i = count - 1; i >= 0; i--)
        printf(" %d", values[i]);
    printf("\\n");

    free(values);                                /* give it back   */
    return 0;
}
`, stdin: '5\n4 8 15 2 3\n', tryThis: ['Change the count to 3: only 12 bytes are requested and only 3 numbers read.', 'Use `calloc(n, sizeof(int))` and print the values before filling them.'] },
          { t: 'example', id: 'functions/malloc-free-10', edge: true, title: 'When malloc says no', explain: 'The program asks for the given number of gigabytes. 1 GB succeeds: Linux hands out address space lazily and only finds real memory when the bytes are first touched. A billion gigabytes (10^18 bytes) is far beyond the 128 TiB address space a process has on x86-64, so `malloc` returns `NULL`. Code that skipped the check would crash on first use.',
            code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    double gb;
    while (scanf("%lf", &gb) == 1) {
        size_t bytes = (size_t)(gb * 1e9);
        char *p = malloc(bytes);
        printf("%g GB: %s\\n", gb, p == NULL ? "NULL (refused)" : "ok");
        free(p);                                 /* free(NULL) is harmless */
    }
    return 0;
}
`, stdin: '1\n1e9\n', tryThis: ['Try `100000` (100 TB).'] },
          { t: 'uses', items: [
            { icon: 'FileImage', title: 'Image loading', text: 'An image viewer reads width and height from the file, then `malloc`s width × height × 4 bytes for the pixels.' },
            { icon: 'Server', title: 'Servers', text: 'Web servers allocate a buffer per connection and free it when the client disconnects; a missed `free` is a leak that grows for days.' },
          ] },
        ],
      },
    ],
  },

  // ───── TIME ─────
  {
    title: 'Time',
    blurb: 'Seconds since 1970, calendar dates, and formatting them as text (from <time.h>).',
    items: [
      {
        slug: 'time-functions',
        name: 'mktime, gmtime, strftime',
        summary: 'Convert between `time_t` (seconds since 1970) and calendar dates, do date arithmetic, and format dates as text.',
        facts: [['Header', '[[hdr:time-h]]'], ['Signature', '`time_t mktime(struct tm *t)`'], ['Returns', 'mktime: seconds or -1; gmtime: date fields; strftime: chars written'], ['Also', '`time`, `localtime`, `difftime`']],
        body: [
          { t: 'sub', text: 'Two ways to store a moment' },
          { t: 'p', text: '**`time_t`** is a single integer: the number of seconds since **1 January 1970, 00:00:00 UTC**, the "Unix epoch". On 64-bit Linux it is an 8-byte signed integer. 0 is the epoch, 1000000000 was 9 September 2001, and negative values are before 1970. A single number is easy to store, compare and subtract.' },
          { t: 'p', text: '**`struct tm`** holds the same moment split into calendar fields. A `struct` is a group of named variables kept together (a later topic); you read a field with a dot, as in `t.tm_year`:' },
          { t: 'table', head: ['Field', 'Meaning', 'Range', 'Watch out'], rows: [
            ['`tm_year`', 'years since **1900**', '2024 → 124', 'add 1900 to print'],
            ['`tm_mon`', 'month', '**0–11**', 'January is 0'],
            ['`tm_mday`', 'day of the month', '1–31', 'starts at 1'],
            ['`tm_hour`, `tm_min`, `tm_sec`', 'time of day', '0–23, 0–59, 0–60', '60 allows a leap second'],
            ['`tm_wday`', 'day of the week', '0–6', 'Sunday is 0'],
            ['`tm_yday`', 'day of the year', '0–365', ''],
            ['`tm_isdst`', 'daylight saving?', '>0, 0, <0 = unknown', 'set -1 before `mktime`'],
          ] },
          { t: 'sub', text: 'The three converters' },
          { t: 'list', items: [
            '`gmtime(&secs)`: seconds → fields, in UTC. It returns the address of a single internal `struct tm` that the next call overwrites. `localtime` does the same in the computer\'s time zone.',
            '`mktime(&t)`: fields → seconds, reading them as **local** time. It also **normalises** the fields: out-of-range values are carried over, so 32 January becomes 1 February and month 12 becomes January of the next year. It fills in `tm_wday` and `tm_yday` too. Returns -1 if the date cannot be represented.',
            '`strftime(buf, size, format, &t)`: fields → text, using format codes. Returns the number of characters written, or 0 if `buf` was too small.',
          ] },
          { t: 'table', head: ['Code', 'Meaning', 'Example'], rows: [
            ['`%Y` / `%m` / `%d`', 'year / month 01–12 / day 01–31', '`2024` / `03` / `09`'],
            ['`%H:%M:%S`', 'hours, minutes, seconds', '`14:05:00`'],
            ['`%F` / `%T`', 'same as `%Y-%m-%d` / `%H:%M:%S`', '`2024-03-09`'],
            ['`%A` / `%a`', 'weekday name / short', '`Saturday` / `Sat`'],
            ['`%B` / `%b`', 'month name / short', '`March` / `Mar`'],
            ['`%j`', 'day of the year 001–366', '`069`'],
            ['`%%`', 'a literal `%`', ''],
          ] },
          { t: 'p', text: 'The current time comes from `time(NULL)`. The examples below avoid it so their output is always the same.' },
          { t: 'example', id: 'functions/time-functions-8', title: 'Seconds since 1970 as a date', explain: '0 is the epoch itself, a Thursday. 1000000000 seconds fell on 9 September 2001. 1700000000 was 14 November 2023. 2147483647 is the largest value of a 32-bit signed integer: 19 January 2038, 03:14:07, the "year 2038 problem" for systems that still store `time_t` in 32 bits ([[size-and-range]]). -86400 is one day before the epoch.',
            code: `#include <stdio.h>
#include <time.h>

int main(void)
{
    long long input;
    while (scanf("%lld", &input) == 1) {
        time_t secs = (time_t)input;
        const struct tm *t = gmtime(&secs);      /* fields in UTC */
        char text[64];
        strftime(text, sizeof text, "%A %d %B %Y, %H:%M:%S UTC", t);
        printf("%11lld -> %s\\n", input, text);
    }
    return 0;
}
`, stdin: '0\n1000000000\n1700000000\n2147483647\n-86400\n', tryThis: ['Add `2147483648`, one second past the 32-bit limit.', 'Change the format to `"%F %T"`.'] },
          { t: 'example', id: 'functions/time-functions-9', title: 'Add days to a date', explain: 'The day of the month is simply increased by n, even past the end of the month, and `mktime` normalises it. 28 Feb 2024 + 1 is 29 Feb (a leap year). 31 Dec 2024 + 1 rolls into the next year. 31 Jan 2023 + 30 is 2 March (February 2023 has 28 days). Going back 1 day from 1 March 2024 lands on 29 February. The time is set to noon so a daylight-saving shift in your time zone can never change the date.',
            code: `#include <stdio.h>
#include <time.h>

int main(void)
{
    int y, m, d, add;
    while (scanf("%d %d %d %d", &y, &m, &d, &add) == 4) {
        struct tm t = {0};
        t.tm_year = y - 1900;                /* years since 1900 */
        t.tm_mon  = m - 1;                   /* 0 = January      */
        t.tm_mday = d + add;                 /* may be out of range */
        t.tm_hour = 12;
        t.tm_isdst = -1;                     /* let mktime decide */
        if (mktime(&t) == (time_t)-1) {
            printf("cannot represent that date\\n");
            continue;
        }
        char text[40];
        strftime(text, sizeof text, "%a %F", &t);
        printf("%04d-%02d-%02d %+d days -> %s\\n", y, m, d, add, text);
    }
    return 0;
}
`, stdin: '2024 2 28 1\n2024 12 31 1\n2023 1 31 30\n2024 3 1 -1\n', tryThis: ['Add 365 days to 2024-01-01: 2024 is a leap year.', 'Add 10000 days to your birthday.'] },
          { t: 'example', id: 'functions/time-functions-10', edge: true, title: 'Day 0 is the last day of the previous month', explain: 'Normalisation also works backwards. Asking `mktime` for day **0** of a month gives the last day of the month before, which is a neat way to find how long a month is: day 0 of March 2024 is 29 February, of March 2023 it is 28 February, day 0 of month 13 of 2024 (January 2025) is 31 December 2024, and 1900 was not a leap year (divisible by 100 but not by 400), so its February has 28 days.',
            code: `#include <stdio.h>
#include <time.h>

int main(void)
{
    int y, m;
    while (scanf("%d %d", &y, &m) == 2) {
        struct tm t = {0};
        t.tm_year = y - 1900;
        t.tm_mon  = m;                       /* the month AFTER m (0-based) */
        t.tm_mday = 0;                       /* day 0 = last day of month m */
        t.tm_hour = 12;
        t.tm_isdst = -1;
        mktime(&t);                          /* normalises the fields */
        char day[16];
        strftime(day, sizeof day, "%A", &t);
        printf("%d-%02d has %d days, the last is a %s\\n", y, m, t.tm_mday, day);
    }
    return 0;
}
`, stdin: '2024 2\n2023 2\n2024 12\n1900 2\n', tryThis: ['Try `2000 2`: 2000 is a leap year, 1900 is not.'] },
          { t: 'uses', items: [
            { icon: 'FileText', title: 'Log timestamps', text: 'Servers stamp each log line with `strftime(buf, n, "%F %T", ...)`.' },
            { icon: 'CalendarX', title: 'Expiry dates', text: 'Licences and certificates store an expiry as `time_t` and compare it with `time(NULL)`.' },
            { icon: 'Database', title: 'Databases', text: 'Timestamps are stored as seconds since 1970 and converted to dates only for display.' },
          ] },
        ],
      },
    ],
  },
];
