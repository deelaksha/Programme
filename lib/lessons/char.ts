import type { Lesson } from '../lessons';
import { charAssessment } from '../assessments/char';

export const lesson: Lesson = {
    id: 'char',
    group: 'Characters & integers',
    title: 'char: characters',
    icon: 'CaseSensitive',
    color: '#f08c00',
    tagline: 'A char is a tiny 1-byte integer that we usually show as a letter.',
    minutes: 12,
    keyPoints: ["A `char` is a 1-byte number shown as a character through the ASCII table.", "`'A'` (single quotes) is one char; `\"A\"` (double quotes) is a string.", "`%c` prints the character, `%d` prints its code.", "`unsigned char` holds 0 to 255 and `signed char` holds -128 to 127; plain `char` is signed on x86 and unsigned on ARM.", "Escape sequences like `\\n` and `\\0` are single characters.", "Use `\" %c\"` in scanf to skip the leftover newline; `getchar` returns an `int` so it can return `EOF`."],
    blocks: [
      { t: 'p', text: 'A `char` holds a single character such as `\'A\'`, `\'z\'`, `\'7\'` or `\'\\n\'`. Under the hood it is just a **number**: the character\'s code in the **ASCII** table. `\'A\'` is stored as 65.' },
      { t: 'code', code: `char letter = 'A';     // single quotes for one character
char digit  = '7';     // the character 7, stored as 55
char newline = '\\n';   // an escape sequence, stored as 10` },
      { t: 'note', tone: 'warn', title: 'Single vs double quotes', text: '`\'A\'` is one character (a `char`). `"A"` is a **string**: the character A followed by a hidden `\\0`, so 2 bytes. They are not interchangeable. See [[esc:char-literal]] and [[esc:string-literal]].' },

      { t: 'h', slug: 'ascii-a-number-for-every-character', text: 'ASCII: a number for every character', id: 'ascii' },
      { t: 'p', text: 'Memory stores only bits (see [[bits-bytes]]). A byte can hold a number from 0 to 255, but it has no idea what a "letter" is. To store text, everyone has to agree on a **table**: this number means `A`, that number means `B`. Without a shared table, a file written on one computer would turn into garbage on another.' },
      { t: 'p', text: '**ASCII** (American Standard Code for Information Interchange, 1963) is that table. It uses 7 bits, so it has 128 codes, 0 to 127. Every C compiler you will meet uses ASCII for the basic characters.' },
      { t: 'table', head: ['Codes', 'Hex', 'What is there'], rows: [
        ['0 – 31', '0x00 – 0x1F', 'Control codes, not printable: `\\0` (0), tab (9), newline (10), carriage return (13)'],
        ['32', '0x20', 'Space'],
        ['33 – 47', '0x21 – 0x2F', 'Punctuation: `! " # $ % & \' ( ) * + , - . /`'],
        ['48 – 57', '0x30 – 0x39', 'Digits `\'0\'` to `\'9\'`'],
        ['65 – 90', '0x41 – 0x5A', 'Upper case `\'A\'` to `\'Z\'`'],
        ['97 – 122', '0x61 – 0x7A', 'Lower case `\'a\'` to `\'z\'`'],
        ['127', '0x7F', 'DEL (a control code)'],
      ] },
      { t: 'sub', text: 'The layout was designed for tricks' },
      { t: 'list', items: [
        '**Letters are consecutive.** `\'z\' - \'a\'` is 25, and `c - \'a\'` tells you a letter\'s position in the alphabet (0 for `a`).',
        '**Upper and lower case differ by exactly 32.** `\'a\' - \'A\'` is 32 = 0x20, a single bit (bit 5). `A` is `0100 0001`, `a` is `0110 0001`. Adding or removing 32 changes case.',
        '**Digits are consecutive and start at 48.** The character `\'7\'` is 55, not 7. `c - \'0\'` turns a digit character into its value: 55 - 48 = 7. The C standard guarantees this for digits on every system.',
        '**Comparing letters sorts them.** `\'B\' < \'C\'` is true because 66 < 67. But every upper-case letter comes before every lower-case one: `\'Z\' < \'a\'`.',
      ] },
      { t: 'note', tone: 'warn', title: 'What is guaranteed', text: 'The C standard only promises that `\'0\'`..`\'9\'` are consecutive. Consecutive letters and the 32 gap are ASCII facts, true on every system you are likely to use (Linux, Windows, macOS). The portable way to change case is [[fn:toupper-tolower]].' },

      { t: 'h', slug: 'explore-the-ascii-table', text: 'Explore the ASCII table' },
      { t: 'p', text: 'Click any character to see the number C actually stores. Try `A` and `a` and compare their binary: only one bit differs. Then look at `0` to `9`.' },
      { t: 'visual', name: 'ascii' },
      { t: 'example', id: 'char-13', title: 'ASCII tricks on your input', explain: 'For every character typed, the program prints its code and uses the table layout: `c - \'0\'` for digits, `c - \'a\'` for the alphabet position, and `c ^ 32` (flip bit 5) to swap the case of a letter. With the default input `aZ7` it prints:\n`\'a\' = 97, letter 0 of the alphabet, other case \'A\'`\n`\'Z\' = 90, letter 25 of the alphabet, other case \'z\'`\n`\'7\' = 55, digit value 7`', stdin: 'aZ7',
        code: `#include <stdio.h>

int main(void)
{
    int c;
    while ((c = getchar()) != EOF && c != '\\n') {
        printf("'%c' = %d", c, c);
        if (c >= '0' && c <= '9')
            printf(", digit value %d", c - '0');
        else if (c >= 'a' && c <= 'z')
            printf(", letter %d of the alphabet, other case '%c'", c - 'a', c ^ 32);
        else if (c >= 'A' && c <= 'Z')
            printf(", letter %d of the alphabet, other case '%c'", c - 'A', c ^ 32);
        printf("\\n");
    }
    return 0;
}
`, tryThis: ['Type your name in the stdin box.', 'Add a space and a `!`: what codes do they have?', 'Type `9` and check that 57 - 48 = 9.'] },

      { t: 'h', slug: 'beyond-ascii-bytes-above-127', text: 'Beyond ASCII: bytes above 127' },
      { t: 'p', text: 'ASCII uses only 0 to 127, but a byte can hold up to 255. In the 1980s and 1990s each country filled 128..255 with its own letters (Latin-1 put `é` at 233), so the same byte meant different things on different computers.' },
      { t: 'p', text: 'Today almost all text is **UTF-8**: ASCII characters stay one byte with the same codes, and every other character is stored as a sequence of 2 to 4 bytes, each of them above 127. So a `char` is one byte, not always one letter, and `strlen` counts bytes (see [[fn:strlen]]).' },
      { t: 'example', id: 'char-17', title: 'How many bytes is "é"?', explain: 'The source file is UTF-8, so `é` is stored as two bytes, 0xC3 0xA9. `strlen` counts 2, and the array has 3 bytes including the `\\0`. The output is:\n`strlen("é") = 2`\n`sizeof s    = 3`\n`bytes: C3 A9`',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[] = "é";

    printf("strlen(\\"é\\") = %zu\\n", strlen(s));
    printf("sizeof s    = %zu\\n", sizeof s);
    printf("bytes: %02X %02X\\n", (unsigned char)s[0], (unsigned char)s[1]);
    return 0;
}
`, tryThis: ['Replace é with A: one byte.', 'Try € (3 bytes) and print a third byte with s[2].'] },
      { t: 'note', tone: 'info', title: 'Wide characters', text: 'For handling one *character* (not byte) at a time, C has `wchar_t` (from `<wchar.h>`) and `char16_t` / `char32_t` (from `<uchar.h>`). They are not needed in this course.' },

      { t: 'h', slug: 'a-char-is-a-number', text: 'A char is a number', id: 'char-is-a-number' },
      { t: 'p', text: 'A `char` is an **integer type** exactly 1 byte wide (`sizeof(char)` is 1 by definition, and on every common system that byte has 8 bits). `char c = \'A\';` puts the number 65 into that byte, bit pattern `0100 0001`. Nothing in memory says "this is a letter".' },
      { t: 'p', text: 'Whether you see a letter or a number is decided only when you **print**: `%c` tells `printf` to look the value up in the character table and output that one byte; `%d` tells it to write the value in decimal digits. Same byte, two views.' },
      { t: 'p', text: 'When you do arithmetic, the CPU does not work on 1-byte values. C first widens every `char` to `int` (this is [[integer-promotion]]), computes in 32 bits, and only squeezes the result back into 1 byte if you store it in a `char`.' },
      { t: 'table', head: ['Step', 'What happens for `char next = ch + 1;` with ch = \'A\''], rows: [
        ['1. Load', 'Read the byte 0x41 from `ch` and widen it to the int 65'],
        ['2. Add', '65 + 1 = 66, computed as an `int`'],
        ['3. Store', 'Keep the low 8 bits of 66 (0x42) and write them into `next`'],
        ['4. Print', '`%c` shows `B`, `%d` shows 66'],
      ] },
      { t: 'example', id: 'char-24', title: 'Same bits, two views', explain: '`%c` prints the variable as a character, `%d` prints the very same value as a number. `ch + 1` is 66 = `B`, and `ch + 32` is 97 = `a`.',
        code: `#include <stdio.h>

int main(void)
{
    char ch = 'A';

    printf("As a character: %c\\n", ch);
    printf("As a number   : %d\\n", ch);

    char next = ch + 1;          // arithmetic works: chars are numbers
    printf("ch + 1        : %c (%d)\\n", next, next);

    char lower = ch + 32;        // 'a' is 32 places after 'A'
    printf("Lowercase     : %c\\n", lower);
    return 0;
}
`, tryThis: ['Set ch = 97 (no quotes). What letter prints?', 'Print \'0\' with %d. Why is it 48, not 0?'] },
      { t: 'example', id: 'char-25', edge: true, title: "What type is c + 1?", explain: "Arithmetic on a `char` is done in `int`: `c + 1` is the int 98, which `%c` shows as `b` and `%d` shows as `98`. That is why `sizeof(c + 1)` is 4, not 1. Even a character literal like `'z'` has type `int` in C, so `'z' - 'a'` is the int 25.",
        code: `#include <stdio.h>

int main(void)
{
    char c = 'a';

    printf("c + 1 as %%c : %c\\n", c + 1);
    printf("c + 1 as %%d : %d\\n", c + 1);
    printf("sizeof c      = %zu\\n", sizeof c);
    printf("sizeof(c + 1) = %zu\\n", sizeof(c + 1));
    printf("sizeof 'a'    = %zu\\n", sizeof 'a');
    printf("'z' - 'a'     = %d\\n", 'z' - 'a');
    return 0;
}
`, tryThis: ["Print c - 32 with %c. Why does it give an uppercase letter?"] },

      { t: 'h', slug: 'three-kinds-of-char', text: 'Three kinds of char' },
      { t: 'p', text: 'C has three distinct 1-byte character types. All three have the same size and store the same 8 bits; they differ only in how the top bit is read (see [[twos-complement]] and [[unsigned-representation]]).' },
      { t: 'table', head: ['Type', 'Range', 'Use it for'], rows: [
        ['`char`', '-128..127 or 0..255 (compiler decides)', 'Text characters'],
        ['`signed char`', '-128 to 127', 'Small signed numbers'],
        ['`unsigned char`', '0 to 255', 'Raw bytes (files, network, images)'],
      ] },
      { t: 'p', text: 'In the bit explorer, pick `signed char` and `unsigned char`, set the pattern `1111 1111`, and compare: -1 versus 255. Then add 1 to 127 and to 255 to see where each wraps.' },
      { t: 'visual', name: 'bits', preset: 'char' },
      { t: 'example', id: 'char-31', title: 'signed vs unsigned char', explain: 'Both store the same 8 bits `11111111`. A `signed char` reads them as -1, an `unsigned char` reads them as 255. 255 + 1 = 256 needs 9 bits, so storing it back into an `unsigned char` keeps only the low 8 bits: 0 (see [[unsigned-wraparound]]).',
        code: `#include <stdio.h>

int main(void)
{
    signed char   s = -1;
    unsigned char u = 255;

    printf("signed char   s = %d\\n", s);
    printf("unsigned char u = %d\\n", u);

    unsigned char wrap = 255;
    wrap = wrap + 1;             // only 8 bits: 256 does not fit
    printf("255 + 1 in unsigned char = %d\\n", wrap);
    return 0;
}
`, tryThis: ['Try signed char s = 127; s = s + 1; and print it.'] },

      { t: 'h', slug: 'is-plain-char-signed-or-unsigned', text: 'Is plain char signed or unsigned?', id: 'char-signedness' },
      { t: 'p', text: 'The C standard lets each platform choose whether plain `char` behaves like `signed char` or `unsigned char`. It is still a separate third type, but its range matches one of the other two.' },
      { t: 'table', head: ['Platform', 'Plain char', 'Range'], rows: [
        ['gcc / clang on x86 and x86-64 (Linux, Windows, macOS)', 'signed', '-128 to 127'],
        ['ARM Linux (Raspberry Pi, Android), PowerPC, IBM mainframes', 'unsigned', '0 to 255'],
      ] },
      { t: 'sub', text: 'Why platforms differ' },
      { t: 'p', text: 'When a byte is loaded into a 32- or 64-bit register, the CPU must fill the upper bits. **Sign-extending** copies the top bit of the byte into them (so `1111 1111` becomes -1); **zero-extending** fills them with 0 (so it becomes 255). Early ARM CPUs only had a cheap zero-extending byte load, so ARM made `char` unsigned; x86 followed the PDP-11 tradition of signed `char`. Each platform picked what its hardware did fastest.' },
      { t: 'sub', text: 'When it matters' },
      { t: 'list', items: [
        '**Pure ASCII text (0..127):** never. Those values fit both ranges.',
        '**Bytes above 127** (UTF-8, binary files): on x86 they become negative numbers, on ARM they stay 128..255. `c == 233` or `c > 127` give different answers.',
        '**`<ctype.h>` functions** such as `isalpha` and `toupper` accept only `EOF` or a value in 0..255. Passing a negative `char` is undefined behaviour, so convert first: `isalpha((unsigned char)c)`. See [[fn:ctype-tests]].',
        '**Storing `getchar()` in a `char`** breaks end-of-input detection in a different way on each platform. See [[eof]].',
      ] },
      { t: 'p', text: '`CHAR_MIN` from `<limits.h>` tells you which choice your compiler made: it is -128 when `char` is signed and 0 when it is unsigned (see [[limits-h]]). gcc can also be forced with `-fsigned-char` or `-funsigned-char`.' },
      { t: 'example', id: 'char-40', edge: true, title: "Is the byte 0xE9 negative?", explain: "On x86-64 Linux plain `char` is signed, so the byte 0xE9 reads as **-23** and `c == 233` is false. On ARM Linux (Raspberry Pi, Android phones) plain `char` is unsigned and the same code prints 233 and yes. Convert to `unsigned char` whenever you treat a `char` as a byte value.",
        code: `#include <stdio.h>

int main(void)
{
    char c     = (char)0xE9;     // the byte for 'e acute' in Latin-1
    int  latin = 0xE9;           // 233

    printf("c as a number    = %d\\n", c);
    printf("c == 233 ?         %s\\n", c == latin ? "yes" : "no");
    printf("(unsigned char)c = %d\\n", (unsigned char)c);
    return 0;
}
`, tryThis: ["Change char c to unsigned char c and run again."] },
      { t: 'example', id: 'char-41', title: 'Calling ctype safely', explain: 'The text holds a UTF-8 `é` (bytes 0xC3 0xA9). On x86-64 each of those bytes is a negative `char`, so they are converted to `unsigned char` (195, 169) before calling `isalpha`. In the default "C" locale neither byte counts as a letter, so only `c`, `a` and `f` are counted:\n`letters: 3, other bytes: 2`',
        code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char text[] = "café";
    int letters = 0, other = 0;

    for (int i = 0; text[i] != '\\0'; i++) {
        unsigned char b = (unsigned char)text[i];   // 0..255, safe for ctype
        if (isalpha(b))
            letters++;
        else
            other++;
    }
    printf("letters: %d, other bytes: %d\\n", letters, other);
    return 0;
}
`, tryThis: ['Change the text to "cafe" (plain e): now 4 letters.'] },

      { t: 'h', slug: 'char', text: "char" },
      { t: 'typecard', name: "char", kind: "char", bytes: 1, range: "-128 to 127 or 0 to 255", printf: "%c (as a letter), %d (as a number)", scanf: "%c", literal: "'A'", note: "Signed on x86 Linux and Windows, unsigned on most ARM systems." },
      { t: 'p', text: "Plain `char` is the type for **text**. Every string in C is a sequence of `char` ending with `'\\0'`, and every library text function (`printf`, `strlen`, `fgets`) works with plain `char`." },
      { t: 'sub', text: 'How it is stored' },
      { t: 'p', text: "One byte, 8 bits. `'C'` is 67 = `0100 0011`. A string of 4 letters takes 5 consecutive bytes: the letters, then a byte of all zeros. Because its signedness depends on the platform ([[char-signedness]]), the same top-bit-set byte can mean -23 on one machine and 233 on another." },
      { t: 'sub', text: 'When to choose it' },
      { t: 'list', items: [
        'Choose `char` for letters, words and strings: anything a human reads.',
        'Do **not** use plain `char` for small numbers or raw bytes: use `signed char`, `unsigned char` or [[exact-width-types|int8_t / uint8_t]] so the range is the same everywhere.',
        'To hold the result of `getchar()`, use `int`, not `char` ([[eof]]).',
      ] },
      { t: 'example', id: 'char-49', title: "Text is just chars", explain: "A string literal is stored as `char`s plus a terminating `'\\0'`. `CHAR_MIN` tells you whether plain `char` is signed here: on gcc / x86-64 Linux it is -128.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    char word[] = { 'C', 'o', 'd', 'e', '\\0' };   // same as "Code"

    printf("word = %s\\n", word);
    printf("letters = %zu, bytes = %zu (incl. '\\\\0')\\n", sizeof word - 1, sizeof word);
    printf("plain char range here: %d to %d\\n", CHAR_MIN, CHAR_MAX);
    printf("char is %s on this machine\\n", CHAR_MIN < 0 ? "signed" : "unsigned");
    return 0;
}
`, tryThis: ["Change 'C' to 'K' and run.", "Remove the '\\0' and see why sizeof changes."] },

      { t: 'h', slug: 'signed-char', text: "signed char" },
      { t: 'typecard', name: "signed char", kind: "char", bytes: 1, range: "-128 to 127", printf: "%hhd", scanf: "%hhd", literal: "(signed char)-5", header: "<limits.h>: SCHAR_MIN, SCHAR_MAX" },
      { t: 'p', text: "`signed char` is the smallest **signed integer** in C: one byte that can hold negative numbers. Write `signed` explicitly when you want tiny numbers rather than letters." },
      { t: 'sub', text: 'How it is stored' },
      { t: 'p', text: "8 bits in [[twos-complement]]: the top bit is worth -128 instead of +128. So `0111 1111` is 127, `1000 0000` is -128 and `1111 1111` is -1. When it is loaded for arithmetic, the CPU sign-extends it to an `int` (x86 uses the `movsx` instruction), so -1 stays -1." },
      { t: 'sub', text: 'When to choose it' },
      { t: 'list', items: [
        'Large arrays of small signed values where memory matters: a million `signed char` take 1 MB, a million `int` take 4 MB.',
        'For a single variable, plain `int` is usually better: it is not smaller in practice (registers are 32/64 bits) and it cannot overflow at 127.',
        '`int8_t` from `<stdint.h>` is the same type on Linux and says "exactly 8 bits" more clearly.',
      ] },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Small signed values in memory-tight code: temperature changes, sensor offsets, game tile movements (-1, 0, +1)." },
      { t: 'example', id: 'char-58', title: "Tiny signed numbers", explain: "`%hhd` prints a `signed char` as a number, `%+hhd` adds the sign.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    signed char moves[] = { -1, 0, 1, -3, 5 };     // steps in a grid game
    int position = 10;

    for (int i = 0; i < 5; i++) {
        position += moves[i];
        printf("move %+hhd -> position %d\\n", moves[i], position);
    }
    printf("range: %d to %d\\n", SCHAR_MIN, SCHAR_MAX);
    return 0;
}
` },
      { t: 'example', id: 'char-59', edge: true, title: "127 + 1: printed vs stored", explain: "`s + 1` is computed as an `int`, so printing it directly gives **128**. Storing 128 back into a `signed char` cannot work: gcc keeps the low 8 bits and you get **-128**. That conversion is implementation-defined (this is gcc on x86-64 Linux, see [[narrowing]]), not undefined behaviour like overflowing an `int`.",
        code: `#include <stdio.h>

int main(void)
{
    signed char s = 127;
    signed char t = s + 1;       // 128 does not fit back into a signed char

    printf("s + 1       = %d\\n", s + 1);
    printf("stored in t = %d\\n", t);
    return 0;
}
`, tryThis: ["Start with s = -128 and compute s - 1 instead."] },
      { t: 'example', id: 'char-60', edge: true, title: "What does %hhd do to 300?", explain: "The `hh` length modifier tells `printf` to convert the value to `signed char` (`%hhu`: `unsigned char`) before printing, so only the low 8 bits survive: 300 - 256 = **44**. With 200, `%hhd` would print -56 while `%hhu` prints 200.",
        code: `#include <stdio.h>

int main(void)
{
    int n = 300;

    printf("%%d   : %d\\n", n);
    printf("%%hhd : %hhd\\n", n);    // printf converts to signed char first
    printf("%%hhu : %hhu\\n", n);
    return 0;
}
`, tryThis: ["Set n = 200 and compare %hhd with %hhu."] },

      { t: 'h', slug: 'unsigned-char', text: "unsigned char" },
      { t: 'typecard', name: "unsigned char", kind: "char", bytes: 1, range: "0 to 255", printf: "%hhu, %02X (hex byte)", scanf: "%hhu", literal: "(unsigned char)200", header: "<limits.h>: UCHAR_MAX" },
      { t: 'p', text: "`unsigned char` is C's **byte**: 8 bits, values 0 to 255, never negative. Any object in memory can be viewed as a sequence of `unsigned char`." },
      { t: 'sub', text: 'How it is stored' },
      { t: 'p', text: "8 plain binary bits, each worth its place value: `1111 1111` = 128+64+…+1 = 255 (see [[unsigned-representation]]). When loaded for arithmetic it is zero-extended to `int` (x86 `movzx`), so it can never turn negative. It is also the one type the standard guarantees has no padding bits and no invalid patterns: every byte of every object is a valid `unsigned char`." },
      { t: 'sub', text: 'When to choose it' },
      { t: 'list', items: [
        'Raw bytes: file contents, network packets, pixel colour channels, hashes and encryption.',
        'Any time you look at a `char` as a number in 0..255, for example before calling `<ctype.h>` functions.',
        '`uint8_t` is the same type on Linux; `unsigned char` is what the standard uses for "byte".',
      ] },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Raw bytes: files, network packets, image pixels (one byte per colour channel), encryption." },
      { t: 'example', id: 'char-69', title: "Looking at the bytes of an int", explain: "Viewing an `int` through an `unsigned char *` shows its 4 bytes. x86 stores the lowest byte first (little-endian, see [[endianness]]), so the output is 78, 56, 34, 12.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int n = 0x12345678;
    unsigned char *bytes = (unsigned char *)&n;

    for (size_t i = 0; i < sizeof n; i++)
        printf("byte %zu: 0x%02X\\n", i, bytes[i]);
    printf("range: 0 to %d\\n", UCHAR_MAX);
    return 0;
}
`, tryThis: ["Change n to 1 and see where the 01 byte ends up."] },
      { t: 'example', id: 'char-70', edge: true, title: "Flipping the bits of 0x0F", explain: "`~` works on the promoted `int` ([[integer-promotion]]), so all 32 bits flip, not just 8: the result is **-16** (0xFFFFFFF0). Cast back to `unsigned char` to get the byte you wanted, 0xF0 = 240. For the same reason `~b == 0xF0` is false, and gcc warns about such comparisons.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned char b = 0x0F;
    int flipped = ~b;                        // b is promoted to int first
    unsigned char byte = (unsigned char)~b;  // keep only the low 8 bits

    printf("~b as int  = %d (0x%X)\\n", flipped, (unsigned)flipped);
    printf("~b as byte = %d (0x%02X)\\n", byte, byte);
    return 0;
}
`, tryThis: ["Try b = 0 instead."] },
      { t: 'example', id: 'char-71', edge: true, title: "3 - 5 with unsigned chars", explain: "Both bytes are promoted to `int` before subtracting, so `a - b` is **-2** and the test `a - b < 0` really is true. Only when the result is stored back into an `unsigned char` does it wrap, to 254. With `unsigned int` the subtraction itself would wrap.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned char a = 3, b = 5;
    unsigned char stored = a - b;        // squeezed back into 8 bits

    printf("a - b      = %d\\n", a - b);
    printf("stored     = %d\\n", stored);
    printf("a - b < 0 ?  %s\\n", a - b < 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ["Change both variables to unsigned int and print a - b with %u."] },

      { t: 'h', slug: 'escape-sequences', text: 'Escape sequences' },
      { t: 'p', text: 'Some characters cannot be typed between quotes, so C writes them with a backslash. Each escape is **one** `char`: `\'\\n\'` is the single byte 10. Each one has its own reference page.' },
      { t: 'table', head: ['Write', 'Meaning', 'ASCII', 'Details'], rows: [
        ['`\\n`', 'New line', '10', '[[esc:newline]]'], ['`\\t`', 'Tab', '9', '[[esc:tab]]'], ['`\\\\`', 'Backslash', '92', '[[esc:backslash]]'],
        ['`\\\'`', 'Single quote', '39', '[[esc:single-quote]]'], ['`\\"`', 'Double quote', '34', '[[esc:double-quote]]'], ['`\\0`', 'Null character (ends strings)', '0', '[[esc:null-char]]'],
        ['`\\x41`', 'Any byte by hex code', '65 here', '[[esc:hex-escape]]'],
      ] },

      { t: 'h', slug: 'reading-a-character-with-scanf', text: "Reading a character with scanf" },
      { t: 'p', text: '`scanf("%c", &c)` takes the **next byte** from the input, whatever it is: a letter, a space or a newline. Unlike `%d`, `%c` does not skip spaces first. The `&c` means "the address of c", so scanf knows where to store the byte ([[memory-addresses]]). How scanf walks through the input step by step is shown on [[fn:scanf]]; where the typed bytes wait before scanf reads them is [[streams-buffers]].' },
      { t: 'example', id: 'char-77', title: 'Read a character from input', explain: 'Type a character in the **stdin** box below the editor, then run. `scanf` with `%c` reads one byte and stores it in `c`; `%d` then shows its ASCII code. The return value is 1 when a character was read and `EOF` if the input was empty.',
        stdin: 'k',
        code: `#include <stdio.h>

int main(void)
{
    char c;
    printf("Enter a character: ");
    if (scanf("%c", &c) != 1) {
        printf("\\nno input\\n");
        return 1;
    }
    printf("\\nYou typed '%c', ASCII code %d\\n", c, c);
    return 0;
}
`, tryThis: ['Type a space as the input: code 32.', 'Type `kx`: only `k` is read.', 'Empty the stdin box.'] },

      { t: 'h', slug: 'the-leftover-newline-trap', text: 'The leftover newline trap', id: 'leftover-newline' },
      { t: 'p', text: 'When you type a number and press Enter, the input holds `5` and `\'\\n\'`. `scanf("%d")` takes the `5` and stops at the newline, leaving it unread. A following `scanf("%c")` grabs that newline instead of your next character. A **space before `%c`** tells scanf to skip any whitespace (spaces, tabs, newlines) first. The full rules are on [[fn:scanf]].' },
      { t: 'example', id: 'char-80', title: 'Why " %c" needs a space', explain: 'The stdin box contains `5`, a newline, then `x`. `c1` gets the newline (code 10), `c2` gets `x`.', stdin: '5\nx',
        code: `#include <stdio.h>

int main(void)
{
    int  n;
    char c1, c2;

    scanf("%d", &n);     // reads 5, leaves '\\n' behind
    scanf("%c", &c1);    // reads that leftover '\\n'!
    scanf(" %c", &c2);   // space skips whitespace, then reads 'x'

    printf("n  = %d\\n", n);
    printf("c1 = %d (10 means newline)\\n", c1);
    printf("c2 = '%c'\\n", c2);
    return 0;
}
`, tryThis: ['Put several blank lines before x: " %c" still finds it.'] },

      { t: 'h', slug: 'eof-why-getchar-returns-int', text: 'EOF: why getchar returns int', id: 'eof' },
      { t: 'p', text: '`getchar()` reads one byte of input (see [[fn:getchar]]). A byte can be any of 256 values, 0 to 255, and all of them are real data: a binary file can contain every one. So how can `getchar` say "there is no more input"? It needs a **257th** value that can never be a byte.' },
      { t: 'p', text: 'The answer: `getchar` returns an `int`. A real byte is returned as 0..255 (as an `unsigned char` converted to `int`), and end of input is the macro `EOF`, a negative number (-1 with glibc). No byte can ever equal -1 in that range, so the two cannot be confused.' },
      { t: 'sub', text: 'Where end of input comes from' },
      { t: 'list', items: [
        '**A file or pipe:** when `getchar` asks the operating system for more bytes and there are none left, the `read` system call returns 0. The C library marks the stream "at end of file" and returns `EOF`.',
        '**A terminal:** there is no "end" by itself. Pressing **Ctrl+D** at the start of a line (Linux, macOS) makes the terminal hand over zero bytes, which the library reads as end of input. On Windows it is Ctrl+Z then Enter.',
        '**This website:** the end of the stdin box is end of input.',
      ] },
      { t: 'p', text: 'Once `EOF` is returned, every later call returns `EOF` again. That makes the standard loop safe: `while ((c = getchar()) != EOF)`.' },
      { t: 'example', id: 'char-87', edge: true, title: 'Storing getchar() in a char', explain: 'If you write `char c = getchar();`, `EOF` (-1) and the real byte 0xFF (255, `ÿ` in Latin-1) are squeezed into the same 8 bits `1111 1111`. On gcc / x86-64 (signed char) both become -1, so a 0xFF byte in a file would be taken for end of input and the rest of the file skipped. With an unsigned char, EOF becomes 255 and never equals -1, so a loop would never stop. The output is:\n`EOF stored in char      = -1, equals EOF? yes`\n`byte 255 stored in char = -1, equals EOF? yes`\n`EOF in unsigned char    = 255, equals EOF? no`',
        code: `#include <stdio.h>

int main(void)
{
    int from_eof  = EOF;         // what getchar returns at the end
    int from_byte = 255;         // what getchar returns for the byte 0xFF

    char          a = (char)from_eof;
    char          b = (char)from_byte;
    unsigned char u = (unsigned char)from_eof;

    printf("EOF stored in char      = %d, equals EOF? %s\\n", a, a == EOF ? "yes" : "no");
    printf("byte 255 stored in char = %d, equals EOF? %s\\n", b, b == EOF ? "yes" : "no");
    printf("EOF in unsigned char    = %d, equals EOF? %s\\n", u, u == from_eof ? "yes" : "no");
    return 0;
}
`, tryThis: ['Print the value of EOF itself with %d.'] },

      { t: 'h', slug: 'getchar-putchar-and-eof', text: 'getchar, putchar and EOF' },
      { t: 'p', text: 'Now put the EOF rule to work ([[eof]]): `getchar()` reads one character into an `int`, the loop stops at `EOF`, and `putchar(c)` writes one character back ([[fn:putchar]]). Because the value is 0..255 or `EOF`, it can go straight into the `<ctype.h>` tests without a cast.' },
      { t: 'example', id: 'char-90', title: 'Classify every character', explain: 'Reads until the input ends. `ch - \'0\'` turns a digit character into its number value, and `toupper`/`tolower` swap case ([[fn:toupper-tolower]]). With the default input `a7Z!` the last line is `! is a symbol`.', stdin: 'a7Z!',
        code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int ch;                              // int, so it can also hold EOF
    while ((ch = getchar()) != EOF) {
        if (isdigit(ch))
            printf("'%c' is the digit %d\\n", ch, ch - '0');
        else if (isalpha(ch))
            printf("'%c' swaps case to '%c'\\n", ch, isupper(ch) ? tolower(ch) : toupper(ch));
        else {
            putchar(ch);
            printf(" is a symbol\\n");
        }
    }
    return 0;
}
`, tryThis: ['Change the stdin text to your name.', 'Add a second line: the newline itself is printed as a "symbol".'] },

      ...charAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Lock", "title": "Password and input checks", "text": "Sign-up forms count upper-case letters, digits and symbols character by character, exactly as below."}, {"icon": "Globe", "title": "Network protocols", "text": "HTTP, SMTP and FTP messages are plain ASCII text; a web server reads them one `char` at a time."}, {"icon": "Image", "title": "Raw bytes", "text": "Image, audio and zip files are handled as arrays of `unsigned char`, the C name for a byte."}] },
      { t: 'example', id: 'char-93', title: "Password strength checker", explain: "Reads a password from stdin and checks each character with `<ctype.h>`. Change the password and run again.", stdin: "Hello2026!",
        code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int ch, len = 0, upper = 0, lower = 0, digit = 0, symbol = 0;

    while ((ch = getchar()) != EOF && ch != '\\n') {
        len++;
        if (isupper(ch))      upper++;
        else if (islower(ch)) lower++;
        else if (isdigit(ch)) digit++;
        else                  symbol++;
    }
    printf("length %d: %d upper, %d lower, %d digits, %d symbols\\n",
           len, upper, lower, digit, symbol);

    int score = (len >= 8) + (upper > 0) + (lower > 0) + (digit > 0) + (symbol > 0);
    printf("strength: %s (%d/5)\\n", score == 5 ? "strong" : score >= 3 ? "medium" : "weak", score);
    return 0;
}
`, tryThis: ["Try password, then P@ssw0rd123."] },
    ],
  };
