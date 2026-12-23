import type { Catalog } from './types';

export const CATALOG: Catalog = {
  id: 'format-specifiers',
  title: 'Format specifiers',
  icon: 'Printer',
  color: '#e8590c',
  blurb: 'The `%` codes you will meet in real code, how `printf` and `scanf` differ, real outputs, common mistakes and runnable examples. The full list is in C17 7.21.6.',
  families: [
    // ───── INTEGERS ─────
    {
      title: 'Integers',
      blurb: 'Whole numbers: signed, unsigned, short, long, sizes and other bases.',
      items: [
        {
          slug: 'd-i',
          name: '%d / %i',
          summary: 'Prints or reads a signed `int` as an ordinary decimal number.',
          facts: [['Matches', 'int'], ['printf', '%d or %i'], ['scanf', '%d (needs &x)'], ['Example output', '-42']],
          body: [
            { t: 'p', text: '`%d` is the specifier you will use most. In memory an `int` is (on gcc / x86-64) 32 bits in [[twos-complement]]; on screen you want the characters `-`, `4`, `2`. Turning one into the other is the whole job of `%d`. In `printf`, `%i` is exactly the same as `%d`.' },
            { t: 'p', text: 'This page covers only the conversion. How printf walks the format string and fetches each argument is on [[fn:printf]] ([[format-string]], [[varargs]]); how scanf reads its input is on [[fn:scanf]].' },
            { t: 'sub', text: 'Inside printf: from bits to digits' },
            { t: 'list', items: [
              '**Fetch.** printf takes the next argument as an `int`: 4 bytes. On gcc / x86-64 Linux the first integer arguments travel in 64-bit registers, and `%d` uses only the low 32 bits of its register.',
              '**Sign.** If the value is negative, printf remembers a `-` and continues with the magnitude. glibc does this in an unsigned type, so `INT_MIN` (-2147483648, whose magnitude does not fit in an `int`) still prints correctly.',
              '**Digits.** Divide by 10 again and again. The remainder is the last digit, the quotient is what is left: 1234 gives remainder 4 and quotient 123, then 3 and 12, then 2 and 1, then 1 and 0, and 0 means stop. The digits come out backwards, so printf fills a small buffer from its end.',
              '**Characters.** Each digit 0 to 9 becomes the character `\'0\' + digit`, codes 48 to 57 ([[ascii]]).',
              '**Layout.** Precision adds leading zeros, then flags and width add a sign and padding ([[fmt:precision]], [[fmt:plus-sign]], [[fmt:width]], [[fmt:zero-pad]]). The finished bytes go into stdout\'s buffer.',
            ] },
            { t: 'sub', text: 'Inside scanf: from characters to an int' },
            { t: 'p', text: '`scanf("%d", &x)` runs the same idea backwards. It skips whitespace (spaces, tabs, newlines), accepts one optional `+` or `-`, then reads digits as long as they keep coming: value = value × 10 + (c − `\'0\'`). The first character that is not a digit is pushed back into the input buffer for the next read. If not a single digit was found, that is a *matching failure*: nothing is stored and scanf returns early. Otherwise the result is written as 4 bytes to the address `&x` ([[memory-addresses]]).' },
            { t: 'p', text: '`%i` differs only in the base. Like `strtol` with base 0, a leading `0x` means hex and a leading `0` means octal ([[fmt:o]]); `%d` is always decimal. If the typed number does not fit in an `int`, the C standard says the behaviour is undefined and glibc does not report it, so for untrusted input read into a `long long` with `%lld` and check the range yourself.' },
            { t: 'sub', text: 'Wrong type: printf reads the wrong bytes' },
            { t: 'p', text: 'printf cannot see the types of its arguments; it trusts the format. Give `%d` a `long long` and on gcc / x86-64 it prints only the low 32 bits of that register. Give it a `double` and it reads an integer register while the double sits in a floating-point register (`xmm0`), so it prints an unrelated number. Both are undefined behaviour, and gcc warns about them with `-Wall`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%d`', '`42`', '`42`'],
              ['`%d`', '`-7`', '`-7`'],
              ['`%i`', '`-15`', '`-15`'],
              ['`%5d`', '`42`', '`   42`'],
              ['`%-5d`', '`42`', '`42   `'],
              ['`%05d`', '`42`', '`00042`'],
              ['`%+d`', '`42`', '`+42`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Forgetting & in scanf', text: '`scanf("%d", x);` passes the *value* of `x`, so scanf writes to a random address and the program may crash. Always write `scanf("%d", &x);`.' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Scores and counts', text: 'Printing marks, totals and loop counters, e.g. `Score: %d/%d`.' },
              { icon: 'Thermometer', title: 'Sensor readings', text: 'Whole-number temperatures that can be negative, like `-12` degrees.' },
            ] },
            { t: 'example', id: 'format-specifiers/d-i-12', title: 'Read two numbers and add them', explain: 'scanf with `%d` fills each variable through its address. The return value tells you how many numbers were actually read.',
              code: `#include <stdio.h>

int main(void)
{
    int a, b;

    if (scanf("%d %d", &a, &b) != 2) {
        printf("Please type two whole numbers.\\n");
        return 0;
    }

    printf("%d + %d = %d\\n", a, b, a + b);
    printf("%d - %d = %d\\n", a, b, a - b);
    printf("Padded: [%5d] [%-5d] [%05d]\\n", a, a, a);
    return 0;
}
`, stdin: '17 -5', tryThis: ['Change the input to `abc 3` and see the error message.', 'Replace `%d` with `%i` in scanf and type `0x10 1`.'] },
            { t: 'example', id: 'format-specifiers/d-i-13', title: 'Doing %d by hand', explain: 'The loop is the core of `%d`: `% 10` gives the last digit, `/ 10` removes it, and each digit is turned into a character with `\'0\' + digit`. The digits appear last-first, so they are stored from the end of `buf` backwards. The value is copied into a `long long` first so that -2147483648 can be negated safely.',
              code: `#include <stdio.h>

int main(void)
{
    int x;

    if (scanf("%d", &x) != 1) {
        printf("Please type a whole number.\\n");
        return 0;
    }

    long long v = x;                 /* room for -INT_MIN */
    int negative = v < 0;
    if (negative)
        v = -v;

    char buf[16];
    int pos = 15;
    buf[pos] = '\\0';
    do {
        int digit = (int)(v % 10);
        printf("%11lld %% 10 = %d   / 10 = %lld\\n", v, digit, v / 10);
        buf[--pos] = (char)('0' + digit);
        v /= 10;
    } while (v != 0);
    if (negative)
        buf[--pos] = '-';

    printf("by hand: %s\\n", &buf[pos]);
    printf("printf:  %d\\n", x);
    return 0;
}
`, stdin: '-1234', tryThis: ['Type `0`: why does the loop still run once?', 'Type `-2147483648` (INT_MIN).', 'Change `% 10` and `/ 10` to `% 8` and `/ 8` and compare with `%o`.'] },
            { t: 'example', id: 'format-specifiers/d-i-14', edge: true, title: 'What does printf itself return?', explain: '`printf` returns the number of characters it wrote, including the `\\n`. `7\\n` is 2 characters, `-12345\\n` is 7 (the minus sign counts), and `%5d` always writes at least 5 plus the newline, so 6.',
              code: `#include <stdio.h>

int main(void)
{
    int n1 = printf("%d\\n", 7);
    int n2 = printf("%d\\n", -12345);
    int n3 = printf("%5d\\n", 42);

    printf("printf returned %d, %d and %d\\n", n1, n2, n3);
    return 0;
}
`, tryThis: ['Print a negative number with `%5d`: does the return value change?'] },
            { t: 'example', id: 'format-specifiers/d-i-15', edge: true, title: 'scanf("%d") meets 12abc', explain: '`%d` reads digits until the first non-digit, so `a` gets 12 and `abc` stays in the input buffer. The second `scanf` sees `a`, fails immediately and returns 0 without touching `b`, and the `a` is still there for `getchar`. A loop that retries `scanf` without discarding the bad text never ends.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 0, b = 0;
    int r1 = scanf("%d", &a);
    int r2 = scanf("%d", &b);
    int next = getchar();

    printf("r1 = %d, a = %d\\n", r1, a);
    printf("r2 = %d, b = %d\\n", r2, b);
    printf("next char in the buffer: '%c'\\n", next);
    return 0;
}
`, stdin: '12abc 7', tryThis: ['Add `scanf("%*s");` before the second read to throw away `abc`.'] },
          ],
        },
        {
          slug: 'u',
          name: '%u',
          summary: 'Prints or reads an `unsigned int`, which is never negative.',
          facts: [['Matches', 'unsigned int'], ['printf', '%u'], ['scanf', '%u (needs &x)'], ['Example output', '4000000000']],
          body: [
            { t: 'p', text: '`%u` prints an `unsigned int` in decimal. An unsigned int has no sign bit: all 32 bits count towards the value, so it runs from 0 to `4294967295` ([[unsigned-representation]]).' },
            { t: 'sub', text: 'Inside printf' },
            { t: 'p', text: 'printf fetches 4 bytes as an `unsigned int` and runs the same division by 10 as [[fmt:d-i|%d]], without the sign step: there is never a `-` to write. The bit pattern `ffffffff` therefore prints as `4294967295`, where `%d` would print the same bits as `-1`.' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: '`scanf("%u", &u)` skips whitespace and reads digits like `%d`, following the rules of `strtoul`. One surprise: a leading `-` is accepted, and the number is negated in unsigned arithmetic, so it wraps around ([[unsigned-wraparound]]). The result is stored as 4 bytes at `&u`. The edge example below shows it.' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: 'Pass a negative `int` to `%u` and printf reads its 32 bits as unsigned: `-1` (all bits 1 in [[twos-complement]]) prints as `4294967295`. The standard only allows this mix for values that fit both types, but on gcc / x86-64 the result is always this reinterpretation. gcc does **not** warn about it with `-Wall`; only `-Wformat-signedness` does.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%u`', '`42u`', '`42`'],
              ['`%u`', '`4000000000u`', '`4000000000`'],
              ['`%5u`', '`7u`', '`    7`'],
              ['`%u`', '`(unsigned)-1`', '`4294967295`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Using %u for a negative int', text: 'A negative `int` printed with `%u` shows up as a huge number, and `-Wall` stays silent. Use `%d` for signed values and `%u` only for `unsigned`.' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'IDs and counters', text: 'Packet counts, record numbers and other values that can never be negative.' },
              { icon: 'Cpu', title: 'Bit masks', text: 'Printing flag words and checksums in decimal when hex is not wanted.' },
            ] },
            { t: 'example', id: 'format-specifiers/u-10', title: 'Counting past the int limit', explain: 'An `unsigned int` can count to about 4 billion, twice as far as a signed `int`.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned int packets = 3000000000u;
    unsigned int dropped = 12u;

    printf("Largest unsigned int: %u\\n", UINT_MAX);
    printf("Packets received:     %u\\n", packets);
    printf("Packets dropped:      %u\\n", dropped);
    printf("Delivered:            %u\\n", packets - dropped);
    return 0;
}
`, tryThis: ['Compute `dropped - packets` and see the wrap-around.'] },
            { t: 'example', id: 'format-specifiers/u-11', edge: true, title: 'scanf("%u") is given -5', explain: 'You might expect `%u` to reject a minus sign, but it follows `strtoul` rules: the sign is accepted and the value is negated in unsigned arithmetic. scanf returns 1 (success) and `u` holds 4294967296 - 5 = 4294967291, so adding 5 wraps back to 0. To reject negatives, read into a signed type and check.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int u = 0;
    int r = scanf("%u", &u);

    printf("scanf returned %d\\n", r);
    printf("u     = %u\\n", u);
    printf("u + 5 = %u\\n", u + 5);
    return 0;
}
`, stdin: '-5', tryThis: ['Try the input `4294967297` (one more than 2^32).'] },
            { t: 'example', id: 'format-specifiers/u-12', edge: true, title: 'The average of two big unsigned values', explain: 'Each value fits in an `unsigned int`, but their sum 6000000000 does not, so it wraps modulo 2^32 to 1705032704 and the "average" is 852516352. Unsigned wrap-around is well defined, so no warning and no crash: just a wrong answer. `a + (b - a) / 2` never builds the big sum.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int a = 3000000000u, b = 3000000000u;
    unsigned int naive = (a + b) / 2;
    unsigned int safe = a + (b - a) / 2;    /* assumes b >= a */

    printf("a + b     = %u\\n", a + b);
    printf("naive avg = %u\\n", naive);
    printf("safe avg  = %u\\n", safe);
    return 0;
}
`, tryThis: ['Set `a` to `1u` and `b` to `3u` and check both formulas agree.'] },
          ],
        },
        {
          slug: 'ld-lld',
          name: '%ld / %lld',
          summary: 'The `l` and `ll` prefixes match `long` and `long long` integers.',
          facts: [['Matches', 'long / long long'], ['printf', '%ld, %lld, %lu, %llu'], ['scanf', '%ld, %lld (needs &x)'], ['Example output', '9000000000']],
          body: [
            { t: 'p', text: 'Put `l` before `d` for a `long`, and `ll` for a `long long`. The same prefixes work with `u`, `x` and `o`: `%lu`, `%llx` and so on.' },
            { t: 'p', text: '`long long` is at least 64 bits everywhere, so `%lld` is the safe choice for very large numbers like file sizes or timestamps in milliseconds.' },
            { t: 'sub', text: 'Inside printf: how many bytes to fetch' },
            { t: 'p', text: 'The length modifier tells printf how much to fetch. `%d` fetches an `int` (4 bytes on x86-64). `%ld` fetches a `long`, which is 8 bytes on 64-bit Linux and macOS but only 4 on 64-bit Windows ([[size-and-range]]). `%lld` always fetches at least 8. After that the digits come from the same division by 10 as [[fmt:d-i|%d]], just on a 64-bit number: up to 19 digits plus a sign.' },
            { t: 'sub', text: 'Inside scanf: how many bytes to store' },
            { t: 'p', text: 'In scanf the modifier decides how many bytes are **written** through the pointer: `%ld` and `%lld` store 8 bytes at the address, `%d` stores 4. The digit loop is the same as for `%d`. For exactly 64 bits on every system, use `int64_t` with the `PRId64` / `SCNd64` macros from `<inttypes.h>` ([[exact-width-types]]).' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: '`%d` given a `long long` reads half of it. On gcc / x86-64 the argument sits in a 64-bit register and printf keeps the low 32 bits, so 9000000000 would print as 410065408 (9000000000 − 2 × 2³²). On 32-bit x86, where arguments are on the stack, printf takes the first 4 bytes and every later specifier then reads 4 bytes too early. The reverse, `%lld` given an `int`, reads 4 bytes that were never set. gcc catches both with `-Wall`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%ld`', '`1234567890L`', '`1234567890`'],
              ['`%lld`', '`9000000000LL`', '`9000000000`'],
              ['`%lld`', '`LLONG_MIN`', '`-9223372036854775808`'],
              ['`%lu`', '`4000000000UL`', '`4000000000`'],
              ['`%llu`', '`ULLONG_MAX`', '`18446744073709551615`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Printing a long long with %d', text: '`printf("%d", 9000000000LL);` is undefined behaviour (see above). The size prefix must match the variable\'s type exactly.' },
            { t: 'uses', items: [
              { icon: 'Clock', title: 'Timestamps', text: 'Milliseconds since 1970 no longer fit in 32 bits, so they are printed with `%lld`.' },
              { icon: 'Database', title: 'File and disk sizes', text: 'Byte counts of large files and disks easily pass 4 GB.' },
            ] },
            { t: 'example', id: 'format-specifiers/ld-lld-11', title: 'Big byte counts', explain: 'A 64-bit `long long` holds sizes that would overflow a plain `int`.',
              code: `#include <stdio.h>

int main(void)
{
    long long gib = 1024LL * 1024 * 1024;
    long long disk = 512 * gib;
    long seconds_per_year = 365L * 24 * 60 * 60;

    printf("1 GiB   = %lld bytes\\n", gib);
    printf("Disk    = %lld bytes\\n", disk);
    printf("Year    = %ld seconds\\n", seconds_per_year);
    printf("Disk/yr = %lld bytes per second\\n", disk / seconds_per_year);
    return 0;
}
`, tryThis: ['Change `long long` to `int` and read the compiler warning.'] },
            { t: 'example', id: 'format-specifiers/ld-lld-12', edge: true, title: 'How big is a long?', explain: 'On gcc / x86-64 Linux `long` and `long long` are both 8 bytes, so `%ld` and `%lld` print the same maximum. On 64-bit Windows `long` is only 4 bytes and `LONG_MAX` is 2147483647, so code that stores file sizes in a `long` breaks there. Use `long long` (or `int64_t`) when you need 64 bits everywhere.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("sizeof(long)      = %zu\\n", sizeof(long));
    printf("sizeof(long long) = %zu\\n", sizeof(long long));
    printf("LONG_MAX          = %ld\\n", LONG_MAX);
    printf("LLONG_MAX         = %lld\\n", LLONG_MAX);
    return 0;
}
`, tryThis: ['Add a line printing `INT_MAX` with `%d` to compare.'] },
            { t: 'example', id: 'format-specifiers/ld-lld-13', edge: true, title: 'A long long result from int maths', explain: 'Storing into a `long long` does not help if the multiplication is done in `int` first: `days * 86400000` is computed as `int`, overflows (undefined behaviour, so we only detect it with `__builtin_mul_overflow`), and only then gets widened. Making one operand `long long` with the `LL` suffix moves the whole multiplication to 64 bits.',
              code: `#include <stdio.h>

int main(void)
{
    int days = 30;
    int as_int;

    /* long long bad = days * 86400000;  <- int overflow, undefined */
    if (__builtin_mul_overflow(days, 86400000, &as_int)) {
        printf("days * 86400000 overflows int\\n");
    }

    long long good = days * 86400000LL;
    printf("days * 86400000LL = %lld ms\\n", good);
    return 0;
}
`, tryThis: ['Change `days` to `20` and see whether it still overflows.'] },
          ],
        },
        {
          slug: 'hd-hhd',
          name: '%hd / %hhd',
          summary: 'The `h` and `hh` prefixes match `short` and `signed char`/`unsigned char` integers.',
          facts: [['Matches', 'short / char-sized int'], ['printf', '%hd, %hu, %hhd, %hhu'], ['scanf', '%hd, %hhu (needs &x)'], ['Example output', '200']],
          body: [
            { t: 'p', text: '`h` means `short` and `hh` means a char-sized integer. `%hhu` prints an `unsigned char` (0 to 255) as a number, not as a letter.' },
            { t: 'sub', text: 'Inside printf: fetch an int, then narrow' },
            { t: 'p', text: 'A `short` or `char` never reaches printf as itself: the caller promotes it to `int` before the call ([[integer-promotion]], [[varargs]]). So `%hd` fetches an `int` and converts it to `short`, keeping the low 16 bits; `%hhd` keeps the low 8 bits as a `signed char`, and `%hhu` as an `unsigned char` ([[narrowing]]). Then it prints with the usual division by 10. For a value that really came from a `short` the narrowing changes nothing. For an `int` that is out of range it does: 200 through `%hhd` prints -56 (see the edge example).' },
            { t: 'sub', text: 'Inside scanf: how many bytes to store' },
            { t: 'p', text: 'Here the prefix matters most. scanf receives only an address ([[memory-addresses]]) and cannot know how big the variable behind it is. `%hhu` converts the digits and stores **1** byte there, `%hd` stores 2, `%d` stores 4. A typed value too big for the type is undefined by the standard; glibc keeps the low bits, so `300` read with `%hhu` gives 300 − 256 = 44.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%hd`', '`(short)-300`', '`-300`'],
              ['`%hu`', '`(unsigned short)65535`', '`65535`'],
              ['`%hhd`', '`(signed char)-5`', '`-5`'],
              ['`%hhu`', '`(unsigned char)200`', '`200`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Wrong type: scanf("%d") into a small variable', text: 'If `b` is an `unsigned char`, `scanf("%d", &b)` writes 4 bytes into a 1-byte variable and overwrites the 3 bytes that sit next to it in memory, which may belong to another variable. Use `%hhu` for `unsigned char` and `%hd` for `short`. (In printf, `%hd` with an `int` is not a type error: it just narrows.)' },
            { t: 'uses', items: [
              { icon: 'Palette', title: 'RGB colours', text: 'Each colour channel is one byte, read and printed with `%hhu`.' },
              { icon: 'Network', title: 'IPv4 addresses', text: 'Parsing `192.168.1.10` into four bytes with `%hhu.%hhu.%hhu.%hhu`.' },
            ] },
            { t: 'example', id: 'format-specifiers/hd-hhd-8', title: 'Parse an IPv4 address', explain: 'Each part of an IPv4 address is one byte, so `%hhu` reads it straight into an `unsigned char`.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned char a, b, c, d;

    if (scanf("%hhu.%hhu.%hhu.%hhu", &a, &b, &c, &d) != 4) {
        printf("Not an IPv4 address\\n");
        return 0;
    }

    printf("Bytes: %hhu %hhu %hhu %hhu\\n", a, b, c, d);
    printf("Is private 192.168.x.x? %s\\n", (a == 192 && b == 168) ? "yes" : "no");
    return 0;
}
`, stdin: '192.168.1.10', tryThis: ['Try the input `10.0.0.1`.', 'Change the input to `300.1.1.1` and see how the value wraps.'] },
            { t: 'example', id: 'format-specifiers/hd-hhd-9', edge: true, title: '%hhd chops an int down', explain: 'printf receives a full `int`, but `hh` tells it to convert the value to `signed char` (or `unsigned char`) before printing. 200 does not fit in a signed byte and comes out as 200 - 256 = -56; 40000 through `%hd` becomes 40000 - 65536 = -25536 (gcc / x86-64 Linux). So `h` and `hh` are not just decoration in printf.',
              code: `#include <stdio.h>

int main(void)
{
    int big = 200, huge = 40000;

    printf("%%d   of 200:   %d\\n", big);
    printf("%%hhd of 200:   %hhd\\n", big);
    printf("%%hhu of 200:   %hhu\\n", big);
    printf("%%hd  of 40000: %hd\\n", huge);
    printf("%%hu  of 40000: %hu\\n", huge);
    return 0;
}
`, tryThis: ['Try `%hhu` with 256 and with 257.'] },
            { t: 'example', id: 'format-specifiers/hd-hhd-10', edge: true, title: 'One short, two answers', explain: 'A `short` holding -1 and an `unsigned short` holding 65535 contain exactly the same 16 bits (`ffff`). `%hd` reads those bits as signed, `%hu` as unsigned, so each variable can print either way. The number you see depends on the specifier, not only on the variable.',
              code: `#include <stdio.h>

int main(void)
{
    short s = -1;
    unsigned short us = 65535;

    printf("s : %%hd=%hd  %%hu=%hu  %%hx=%hx\\n", s, (unsigned short)s, (unsigned short)s);
    printf("us: %%hd=%hd  %%hu=%hu  %%hx=%hx\\n", (short)us, us, us);
    printf("same bits? %s\\n", (unsigned short)s == us ? "yes" : "no");
    return 0;
}
`, tryThis: ['Change `s` to `-2` and predict `%hu` and `%hx`.'] },
          ],
        },
        {
          slug: 'zu',
          name: '%zu',
          summary: 'Prints a `size_t`, the type returned by `sizeof` and `strlen`.',
          facts: [['Matches', 'size_t'], ['printf', '%zu'], ['scanf', '%zu (needs &n)'], ['Example output', '8']],
          body: [
            { t: 'p', text: '`size_t` is the unsigned type C uses for sizes and lengths ([[size-t]]). Its width follows the machine: 8 bytes on gcc / x86-64 Linux (where it is `unsigned long`), 4 bytes on 32-bit systems. So it gets its own prefix: `z`.' },
            { t: 'p', text: 'Use `%zu` whenever you print the result of `sizeof`, `strlen`, or an array index stored in a `size_t`.' },
            { t: 'sub', text: 'Inside printf and scanf' },
            { t: 'p', text: '`z` tells printf to fetch a `size_t`, whatever its size on this system (8 bytes here), and the digits come from the division by 10 used by [[fmt:u|%u]]. `%zd` fetches the signed counterpart. `%lu` happens to work on Linux because `size_t` is `unsigned long` there, but on 64-bit Windows `size_t` is `unsigned long long` and `%lu` fetches only 4 of its 8 bytes. `%zu` is right everywhere. In scanf, `%zu` reads digits like `%u` and stores a full `size_t` at the address.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%zu`', '`sizeof(int)`', '`4`'],
              ['`%zu`', '`sizeof(double)`', '`8`'],
              ['`%zu`', '`(size_t)1000000`', '`1000000`'],
              ['`%5zu`', '`(size_t)12`', '`   12`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Wrong type: printing sizeof with %d', text: '`printf("%d", sizeof(int));` gets a warning: `sizeof` gives a `size_t` (8 bytes here) but `%d` fetches an `int` (4 bytes). On x86-64 it reads the low half of the register, so small sizes print correctly by luck, and sizes above 2147483647 come out wrong. Use `%zu`. Outputs above are from a 64-bit Linux PC.' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Memory reports', text: 'Showing how many bytes a buffer or struct takes.' },
              { icon: 'FileText', title: 'String lengths', text: 'Printing the result of `strlen` when validating user input.' },
            ] },
            { t: 'example', id: 'format-specifiers/zu-7', title: 'Sizes and lengths', explain: '`sizeof` and `strlen` both return `size_t`, so both are printed with `%zu`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[32] = "Ada Lovelace";
    int scores[10];

    printf("sizeof(char)   = %zu\\n", sizeof(char));
    printf("sizeof(int)    = %zu\\n", sizeof(int));
    printf("sizeof(double) = %zu\\n", sizeof(double));
    printf("scores array   = %zu bytes, %zu items\\n",
           sizeof scores, sizeof scores / sizeof scores[0]);
    printf("name buffer    = %zu bytes, text length %zu\\n",
           sizeof name, strlen(name));
    return 0;
}
`, tryThis: ['Change the name and watch the length change while the buffer size stays 32.'] },
            { t: 'example', id: 'format-specifiers/zu-8', edge: true, title: 'sizeof an array inside a function', explain: 'In `main`, `arr` is a real array, so `sizeof` gives 10 x 4 = 40. Passed to a function it decays to a pointer, so `sizeof` gives 8 (pointer size on x86-64). Writing the parameter as `int a[10]` changes nothing: it still means `int *a`, and gcc warns `-Wsizeof-array-argument` if you take its `sizeof`. Pass the length as a separate `size_t`.',
              code: `#include <stdio.h>

static size_t size_in_function(int *a)   /* int a[10] means the same */
{
    return sizeof a;
}

int main(void)
{
    int arr[10];
    int *p = arr;

    printf("sizeof arr in main     = %zu\\n", sizeof arr);
    printf("sizeof p               = %zu\\n", sizeof p);
    printf("sizeof inside function = %zu\\n", size_in_function(arr));
    return 0;
}
`, tryThis: ['Change `arr` to `double arr[10]` (and the parameter type) and predict all three.'] },
            { t: 'example', id: 'format-specifiers/zu-9', edge: true, title: 'Subtracting two lengths', explain: '`strlen` returns `size_t`, which is unsigned, so 2 - 3 cannot be -1: it wraps to 2^64 - 1 = 18446744073709551615. That huge value is greater than 0, so the "is a longer?" test says yes. Compare the lengths directly (`strlen(a) > strlen(b)`) instead of subtracting.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *a = "ab", *b = "abc";
    size_t diff = strlen(a) - strlen(b);

    printf("strlen(a) - strlen(b) = %zu\\n", diff);
    printf("is a longer?  %s\\n", strlen(a) - strlen(b) > 0 ? "yes" : "no");
    printf("correct test: %s\\n", strlen(a) > strlen(b) ? "yes" : "no");
    return 0;
}
`, tryThis: ['Print `diff + 1` with `%zu`.'] },
          ],
        },
        {
          slug: 'td-jd',
          name: '%td / %jd / %zd',
          summary: 'The size modifiers for `ptrdiff_t`, `intmax_t` and signed `size_t`: `t`, `j` and `z`.',
          facts: [['Matches', '%td ptrdiff_t, %jd intmax_t, %zd the signed type of size_t'], ['printf', '%td, %jd, %zd (and %tu, %ju, %zu)'], ['scanf', 'the same letters, with a pointer'], ['Example output', '7']],
          body: [
            { t: 'p', text: 'Some integer types have no fixed size, so no fixed specifier would be right on every system. C17 gives them their own length modifiers, which go between `%` and the conversion letter like `l` does: `t` for `ptrdiff_t` (the type of `p - q` for two pointers), `j` for `intmax_t` / `uintmax_t` (the widest integer types), and `z` for `size_t` ([[fmt:zu]]).' },
            { t: 'table', head: ['Type', 'Header', 'Signed', 'Unsigned', 'Size on x86-64 Linux'], rows: [
              ['`ptrdiff_t`', '`<stddef.h>`', '`%td`', '`%tu` (rare)', '8 bytes'],
              ['`intmax_t` / `uintmax_t`', '`<stdint.h>`', '`%jd`', '`%ju`', '8 bytes'],
              ['`size_t`', '`<stddef.h>`', '`%zd` (its signed counterpart)', '`%zu`', '8 bytes'],
            ] },
            { t: 'p', text: 'The sizes in the last column are what gcc uses on x86-64 Linux; on a 32-bit system `ptrdiff_t` and `size_t` are 4 bytes. The modifier is what keeps the same source correct on both. For the exact-width types (`int32_t` and friends) use the `PRId32`-style macros instead ([[type:int32-t-uint32-t]]).' },
            { t: 'example', id: 'format-specifiers/td-jd-4', title: 'Printing a pointer difference and the widest integer', explain: '`last - first` counts elements, not bytes, and has type `ptrdiff_t`: 9 - 2 = **7**. `INTMAX_MAX` is the largest value of the widest signed type (2^63 - 1 here). `sizeof a` is 10 ints of 4 bytes.',
              code: `#include <stdio.h>
#include <stddef.h>
#include <stdint.h>

int main(void)
{
    int a[10];
    int *first = &a[2], *last = &a[9];
    ptrdiff_t gap = last - first;          /* pointer difference: ptrdiff_t */
    intmax_t big = INTMAX_MAX;             /* the widest signed integer type */
    size_t n = sizeof a;                   /* sizes: size_t */

    printf("gap  = %td elements\\n", gap);
    printf("big  = %jd\\n", big);
    printf("size = %zu bytes\\n", n);
    printf("-gap = %td\\n", -gap);
    return 0;
}
`, tryThis: ['Print `gap` with `%d` and read the -Wformat warning: `ptrdiff_t` is `long` here, not `int`.'] },
          ],
        },
        {
          slug: 'x',
          name: '%x / %X',
          summary: 'Prints an unsigned integer in hexadecimal, lowercase or uppercase.',
          facts: [['Matches', 'unsigned int'], ['printf', '%x, %X, %#x'], ['scanf', '%x (needs &x)'], ['Example output', 'ff']],
          body: [
            { t: 'p', text: '`%x` prints a number in base 16 with digits `0-9a-f`; `%X` uses `A-F`. Add `#` to get a `0x` prefix, and `02` or `08` to pad with zeros to a fixed number of digits.' },
            { t: 'p', text: 'It expects an `unsigned int`. For bigger types use `%lx` or `%llx`; for bytes, `%02x` with an `unsigned char` works fine.' },
            { t: 'sub', text: 'Inside printf: 4 bits per digit' },
            { t: 'p', text: 'Hex needs no division. Each hex digit stands for exactly 4 bits ([[hexadecimal]]), so printf fetches the `unsigned int` and peels off 4 bits at a time: `value & 0xF` (a number 0 to 15) picks a character from the table `"0123456789abcdef"` (`"0123456789ABCDEF"` for `%X`), then `value >> 4` moves the next 4 bits down. A 32-bit value never needs more than 8 digits. Here is 48879:' },
            { t: 'table', head: ['value', 'value & 0xF', 'digit', 'value >> 4'], rows: [
              ['48879', '15', '`f`', '3054'],
              ['3054', '14', '`e`', '190'],
              ['190', '14', '`e`', '11'],
              ['11', '11', '`b`', '0 (stop)'],
            ] },
            { t: 'p', text: 'Read from the bottom up, that is `beef`. Then the flags shape the text: `#` puts `0x` in front of a non-zero value, and `0` with a width pads to a fixed number of digits ([[fmt:zero-pad]]). `%lx` and `%llx` fetch 8 bytes instead of 4.' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: '`scanf("%x", &u)` skips whitespace, accepts an optional sign and an optional `0x` or `0X`, then reads hex digits in either case: value = value × 16 + digit. It stops at the first character that is not a hex digit and stores 4 bytes at the address of an `unsigned int`.' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: 'A negative `int` passed to `%x` is read as the same 32 bits taken as unsigned, so -1 prints `ffffffff` and -255 prints `ffffff01`, its [[twos-complement]] bits. That is handy for looking at bits, but write the cast to `unsigned` yourself, as the examples do.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%x`', '`255`', '`ff`'],
              ['`%X`', '`255`', '`FF`'],
              ['`%#x`', '`255`', '`0xff`'],
              ['`%#X`', '`3054`', '`0XBEE`'],
              ['`%02X`', '`10`', '`0A`'],
              ['`%08x`', '`48879`', '`0000beef`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Missing zero padding', text: 'Printing bytes with plain `%x` gives `a` for 10 instead of `0a`, so a hex dump of `0A 1B` becomes the ambiguous `a1b`. Use `%02x` or `%02X` for bytes.' },
            { t: 'uses', items: [
              { icon: 'Network', title: 'MAC addresses', text: '`%02X:%02X:...` prints addresses like `00:1A:2B:3C:4D:5E`.' },
              { icon: 'Palette', title: 'Web colours', text: '`#%02X%02X%02X` turns RGB bytes into `#FF8800`.' },
            ] },
            { t: 'example', id: 'format-specifiers/x-13', title: 'MAC address and colour code', explain: '`%02X` always prints two hex digits, which is exactly what byte-based formats need.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned char mac[6] = { 0x00, 0x1A, 0x2B, 0x3C, 0x4D, 0x5E };
    unsigned char r = 255, g = 136, b = 0;
    unsigned int flags = 48879;

    printf("MAC:    %02X:%02X:%02X:%02X:%02X:%02X\\n",
           mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
    printf("Colour: #%02X%02X%02X\\n", r, g, b);
    printf("Flags:  %u = %#x = %08X\\n", flags, flags, flags);
    return 0;
}
`, tryThis: ['Change `%02X` to `%x` in the MAC line and compare.', 'Make the colour lowercase with `%02x`.'] },
            { t: 'example', id: 'format-specifiers/x-14', title: 'Doing %x by hand', explain: 'Each round keeps the lowest 4 bits with `& 0xF`, looks up its digit in the table, and shifts the value right by 4. The digits come out last-first, exactly like the table above, and the result matches `%x`.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int v;

    if (scanf("%u", &v) != 1) {
        printf("Please type a number from 0 to 4294967295.\\n");
        return 0;
    }

    const char *table = "0123456789abcdef";
    char buf[9];
    int pos = 8;
    buf[pos] = '\\0';
    unsigned int w = v;
    do {
        unsigned int nibble = w & 0xF;
        printf("%10u & 0xF = %2u -> '%c'\\n", w, nibble, table[nibble]);
        buf[--pos] = table[nibble];
        w >>= 4;
    } while (w != 0);

    printf("by hand: %s\\n", &buf[pos]);
    printf("printf:  %x\\n", v);
    return 0;
}
`, stdin: '48879', tryThis: ['Type `255`, then `256`.', 'Type `4294967295` and count the rounds.', 'Make the table uppercase and compare with `%X`.'] },
            { t: 'example', id: 'format-specifiers/x-15', edge: true, title: 'Hex dump of a plain char', explain: 'On gcc / x86-64 Linux `char` is signed, so the byte `0xE9` is stored as -23. Converting -23 to `unsigned int` sign-extends it to `ffffffe9`, and `%02x` is only a minimum width. Casting to `unsigned char` first keeps the value 0..255 and gives the two digits you wanted.',
              code: `#include <stdio.h>

int main(void)
{
    char bytes[3] = { 'A', (char)0xE9, (char)0x80 };

    for (int i = 0; i < 3; i++) {
        printf("byte %d: as unsigned %02x   as unsigned char %02x\\n",
               i, (unsigned)bytes[i], (unsigned char)bytes[i]);
    }
    return 0;
}
`, tryThis: ['Change the array to `unsigned char` and remove the casts.'] },
            { t: 'example', id: 'format-specifiers/x-16', edge: true, title: '%#x of zero, and who counts the 0x', explain: 'The `#` flag adds `0x` only to non-zero values, so 0 prints as plain `0`. The width includes the `0x` prefix: `%#08x` makes 8 characters in total, leaving room for only 6 hex digits. A negative `int` must be cast to `unsigned` for `%x`, and shows its two\'s-complement bits.',
              code: `#include <stdio.h>

int main(void)
{
    int neg = -255;

    printf("[%#x] [%#x]\\n", 0u, 255u);
    printf("[%#08x] [%08x]\\n", 255u, 255u);
    printf("[%x] [%x]\\n", (unsigned)-1, (unsigned)neg);
    return 0;
}
`, tryThis: ['Write `0x%08x` instead of `%#08x` and compare.'] },
          ],
        },
        {
          slug: 'o',
          name: '%o',
          summary: 'Prints an unsigned integer in octal (base 8).',
          facts: [['Matches', 'unsigned int'], ['printf', '%o, %#o'], ['scanf', '%o (needs &x)'], ['Example output', '755']],
          body: [
            { t: 'p', text: '`%o` prints a number in base 8, using only the digits 0 to 7. Add `#` to get a leading `0`, which is how C writes octal literals.' },
            { t: 'p', text: 'You rarely need it, except for Unix file permissions, which are traditionally written in octal.' },
            { t: 'sub', text: 'Inside printf: 3 bits per digit' },
            { t: 'p', text: 'Like hex, octal needs no division: each octal digit is exactly 3 bits ([[binary]]). printf takes `value & 7` as the last digit and shifts right by 3 until nothing is left. 493 is `111 101 101` in binary, which reads `7 5 5`. Because 32 is not a multiple of 3, the largest `unsigned int` needs 11 digits: `37777777777` (the first digit holds only 2 bits). A negative `int` passed to `%o` is read as the same bits, unsigned, just as with [[fmt:x|%x]].' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: '`scanf("%o", &u)` reads digits 0 to 7 (value = value × 8 + digit) and stops at the first other character, including `8` and `9`. The result is stored in an `unsigned int`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%o`', '`8`', '`10`'],
              ['`%#o`', '`8`', '`010`'],
              ['`%o`', '`511`', '`777`'],
              ['`%o`', '`493`', '`755`'],
              ['`%03o`', '`7`', '`007`'],
            ] },
            { t: 'note', tone: 'warn', title: 'A leading zero changes the value', text: 'In C source code, `0755` is octal (493 in decimal) but `755` is decimal. `printf("%o", 755)` prints `1363`, not `755`. Write permission values with the leading `0`.' },
            { t: 'uses', items: [
              { icon: 'Lock', title: 'File permissions', text: 'Showing modes like `755` or `644` as `chmod` and `ls` do.' },
              { icon: 'Terminal', title: 'Escape codes', text: 'Octal escapes such as `\\033` appear in terminal colour codes.' },
            ] },
            { t: 'example', id: 'format-specifiers/o-9', title: 'File permission modes', explain: 'Each octal digit is 3 bits: read (4), write (2) and execute (1) for owner, group and others.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int modes[3] = { 0755, 0644, 0600 };

    for (int i = 0; i < 3; i++) {
        unsigned int m = modes[i];
        printf("mode %03o (decimal %3u): owner=%o group=%o other=%o\\n",
               m, m, (m >> 6) & 7, (m >> 3) & 7, m & 7);
    }
    return 0;
}
`, tryThis: ['Add `0777` to the list (and make the array size 4).'] },
            { t: 'example', id: 'format-specifiers/o-10', edge: true, title: '%#o on zero', explain: '`#` adds a leading `0` only when the result would not already start with one, so 0 stays `0` and never becomes `00`. `%03o` is different: it pads to 3 digits, so 8 prints as `010` with both, but 493 (`0755`) prints `755` with `%03o` and `0755` with `%#o`.',
              code: `#include <stdio.h>

int main(void)
{
    unsigned int v[4] = { 0, 7, 8, 0755 };

    for (int i = 0; i < 4; i++) {
        printf("%3u -> %%o [%o]  %%#o [%#o]  %%03o [%03o]\\n",
               v[i], v[i], v[i], v[i]);
    }
    return 0;
}
`, tryThis: ['Add `%#5o` and see where the padding goes.'] },
            { t: 'example', id: 'format-specifiers/o-11', edge: true, title: 'A user types 08', explain: '`%i` reads a leading `0` as "octal follows". `010` is therefore 8, not 10. For `08` it reads `0`, then finds `8`, which is not an octal digit, stops there and returns success with the value 0, leaving `8` in the buffer. Dates and zip codes with leading zeros must be read with `%d`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = -1, b = -1;
    int r1 = scanf("%i", &a);
    int r2 = scanf("%i", &b);
    int next = getchar();

    printf("r1 = %d, a = %d\\n", r1, a);
    printf("r2 = %d, b = %d\\n", r2, b);
    printf("left in buffer: '%c'\\n", next);
    return 0;
}
`, stdin: '010 08', tryThis: ['Replace both `%i` with `%d`.', 'Replace both `%i` with `%o`.'] },
          ],
        },
      ],
    },

    // ───── CHARACTERS AND STRINGS ─────
    {
      title: 'Characters and strings',
      blurb: 'Single characters and whole pieces of text.',
      items: [
        {
          slug: 'c',
          name: '%c',
          summary: 'Prints or reads a single character.',
          facts: [['Matches', 'char (int in printf)'], ['printf', '%c'], ['scanf', ' %c (note the space)'], ['Example output', 'A']],
          body: [
            { t: 'p', text: '`%c` is the simplest conversion: one byte in, one byte out. You give it the character\'s code, so `printf("%c", 65)` and `printf("%c", \'A\')` both write the byte 65, and the terminal draws `A` ([[ascii]], [[char-is-a-number]]).' },
            { t: 'sub', text: 'Inside printf' },
            { t: 'p', text: 'A `char` argument is promoted to `int` on the way in ([[integer-promotion]]), so printf fetches an `int`, converts it to `unsigned char` (keeping the low 8 bits) and writes that single byte to the output buffer. No digits are computed. A width adds spaces before the byte (after it with `-`); a precision means nothing for `%c`. What appears is up to the terminal: `%c` of 10 writes a newline ([[esc:newline]]), and `%c` of 7 rings the bell ([[esc:bell-backspace]]).' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: 'In `scanf`, `%c` is the one common conversion that does **not** skip whitespace. It takes the very next byte from the input buffer, whatever it is (a space, a `\\n`), and stores 1 byte at the address. A space in the format, `" %c"`, is a separate instruction that skips whitespace first, and most of the time that is what you want. `%3c` takes exactly 3 bytes and adds no `\\0`.' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: 'Give `%c` a string such as `"A"` and printf fetches an `int` from the register that holds the string\'s address; it prints the lowest byte of that address, a random-looking character (gcc warns). In scanf, `%c` with the address of an `int` stores 1 byte into a 4-byte variable and leaves the other 3 bytes unchanged.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%c`', '`\'A\'`', '`A`'],
              ['`%c`', '`65`', '`A`'],
              ['`%c`', '`\'0\' + 7`', '`7`'],
              ['`%3c`', '`\'x\'`', '`  x`'],
              ['`%-3c`', '`\'x\'`', '`x  `'],
            ] },
            { t: 'note', tone: 'warn', title: 'scanf("%c") reads the leftover Enter', text: 'After `scanf("%d", &n)`, the newline you typed is still waiting. A following `scanf("%c", &ch)` reads that `\\n` instead of your letter. Write `scanf(" %c", &ch)` with a space to skip it.' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Menu choices', text: 'Reading `y`/`n` answers or menu letters like `a`, `b`, `q`.' },
              { icon: 'Gamepad2', title: 'Text graphics', text: 'Drawing boards and borders one character at a time.' },
            ] },
            { t: 'example', id: 'format-specifiers/c-10', title: 'Number, then a letter', explain: 'The space in `" %c"` skips the newline left behind after the number.',
              code: `#include <stdio.h>

int main(void)
{
    int qty;
    char size;

    if (scanf("%d", &qty) != 1 || scanf(" %c", &size) != 1) {
        printf("Bad input\\n");
        return 0;
    }

    printf("You ordered %d coffee(s), size %c\\n", qty, size);
    printf("Code of '%c' is %d\\n", size, size);
    printf("Lowercase: %c\\n", size + ('a' - 'A'));
    return 0;
}
`, stdin: '2\nL', tryThis: ['Remove the space before `%c` and run again.'] },
            { t: 'example', id: 'format-specifiers/c-11', edge: true, title: '%3c is not %3s', explain: '`%3c` reads exactly 3 characters, spaces included, and does **not** add a `\\0`. So `buf` gets `a`, space, `b`, and the 4th star from the initial value is still there. With `%3s` scanf would stop at the space and add the terminator.',
              code: `#include <stdio.h>

int main(void)
{
    char buf[5] = "****";

    if (scanf("%3c", buf) != 1) {
        return 0;
    }
    printf("[%s]\\n", buf);
    printf("codes: %d %d %d %d\\n", buf[0], buf[1], buf[2], buf[3]);
    return 0;
}
`, stdin: 'a b c', tryThis: ['Change `%3c` to `%3s` and compare.'] },
            { t: 'example', id: 'format-specifiers/c-12', edge: true, title: '%c of a number bigger than 255', explain: '`%c` converts its `int` argument to `unsigned char`, which keeps only the low 8 bits (the value modulo 256). 321, -191 and 577 all leave 65 behind, so every line prints `A`.',
              code: `#include <stdio.h>

int main(void)
{
    int codes[4] = { 65, 321, -191, 'A' + 512 };

    for (int i = 0; i < 4; i++) {
        printf("%%c of %4d -> '%c'\\n", codes[i], codes[i]);
    }
    return 0;
}
`, tryThis: ['Add `97 + 256` and `48 + 1024` to the array (make it size 6).'] },
          ],
        },
        {
          slug: 's',
          name: '%s',
          summary: 'Prints a string, or reads one word into a `char` array.',
          facts: [['Matches', 'char * (string)'], ['printf', '%s, %10s, %.3s'], ['scanf', '%31s (no &, set a limit)'], ['Example output', 'hello']],
          body: [
            { t: 'p', text: '`%s` copies text. Its argument is not the text itself but the **address** of its first byte, a `char *` that is 8 bytes on x86-64 ([[memory-addresses]]). The text ends at the first byte with value 0 ([[esc:null-char]]).' },
            { t: 'sub', text: 'Inside printf' },
            { t: 'p', text: 'printf fetches the address, then reads memory one byte at a time and copies each byte to the output until it reaches a 0. That 0 is not printed. With a precision such as `%.3s` it stops after 3 bytes even if no 0 came yet, so a precision lets you print part of an array that is not terminated. A width is applied after counting the bytes to copy: `%8s` adds spaces up to 8 ([[fmt:width]]). Width and precision count **bytes**, not letters.' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: '`scanf("%31s", name)` skips whitespace, copies bytes into the array until it meets whitespace or has copied 31, and then writes a `\\0` after them. So it reads one **word**. An array name already stands for the address of its first element, so no `&` is needed. To read a whole line with its spaces, use [[fn:fgets]].' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: '`%s` treats whatever it gets as an address. Pass a `char` such as `\'A\'` and printf reads from address 65, which is not mapped, so the program dies with a segmentation fault. Pass a `char` array with no `\\0` and printf keeps reading past its end until it happens to find a zero byte. A null pointer is undefined too; glibc\'s printf prints `(null)`, but do not rely on it.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%s`', '`"hello"`', '`hello`'],
              ['`%8s`', '`"hi"`', '`      hi`'],
              ['`%-8s`', '`"hi"`', '`hi      `'],
              ['`%.3s`', '`"hello"`', '`hel`'],
              ['`%8.3s`', '`"hello"`', '`     hel`'],
            ] },
            { t: 'note', tone: 'warn', title: 'scanf("%s") with no limit', text: 'Plain `%s` keeps writing as long as the user keeps typing, overflowing your array. Always give a width one less than the array size, leaving room for the `\\0`: `char name[32]; scanf("%31s", name);`.' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Aligned tables', text: '`%-10s` left-aligns names so columns line up in reports.' },
              { icon: 'FileText', title: 'Log messages', text: 'Inserting user names, file names and error text into messages.' },
            ] },
            { t: 'example', id: 'format-specifiers/s-10', title: 'Read a name and print a table', explain: '`%31s` reads one word safely; `%-8s` and `%.3s` control how strings are laid out.',
              code: `#include <stdio.h>

int main(void)
{
    char name[32];

    if (scanf("%31s", name) != 1) {
        return 0;
    }

    printf("Hello, %s!\\n", name);
    printf("Initials: %.1s\\n", name);
    printf("Short:    %.3s\\n", name);
    printf("[%-8s|%8s]\\n", "left", "right");
    printf("[%-8s|%8s]\\n", name, name);
    return 0;
}
`, stdin: 'Grace Hopper', tryThis: ['Notice only `Grace` was read. Add a second `%31s` for the surname.'] },
            { t: 'example', id: 'format-specifiers/s-11', edge: true, title: 'A \\0 in the middle of a string', explain: '`%s` stops at the first `\\0`, so only `abc` is printed even though the array holds 8 bytes (`abc`, the inner `\\0`, `def` and the final terminator). `strlen` stops at the same place. The rest is still in memory: starting `%s` at `s + 4` prints `def`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char s[] = "abc\\0def";

    printf("printf:   [%s]\\n", s);
    printf("strlen:   %zu\\n", strlen(s));
    printf("sizeof:   %zu\\n", sizeof s);
    printf("from s+4: [%s]\\n", s + 4);
    return 0;
}
`, tryThis: ['Print `s` with `%.5s`: does precision get past the `\\0`?'] },
            { t: 'example', id: 'format-specifiers/s-12', edge: true, title: 'A long word through %5s', explain: 'The width `5` stops `%5s` after 5 characters even in the middle of a word. The rest of the word stays in the input, so the next `%5s` continues from `c` and gets `calif`. That makes it safe for the 6-byte arrays, but it silently splits long input.',
              code: `#include <stdio.h>

int main(void)
{
    char a[6], b[6];
    int r = scanf("%5s%5s", a, b);

    printf("r = %d\\n", r);
    printf("a = [%s]\\n", a);
    printf("b = [%s]\\n", b);
    return 0;
}
`, stdin: 'Supercalifragilistic', tryThis: ['Add a third `%5s` and predict what it reads.'] },
          ],
        },
      ],
    },

    // ───── FLOATING POINT ─────
    {
      title: 'Floating point',
      blurb: 'Numbers with a fractional part, in fixed, scientific and hex forms.',
      items: [
        {
          slug: 'f',
          name: '%f',
          summary: 'Prints a `double` in fixed-point form, 6 decimals by default.',
          facts: [['Matches', 'double (float in printf)'], ['printf', '%f, %.2f'], ['scanf', '%f float, %lf double'], ['Example output', '3.141590']],
          body: [
            { t: 'p', text: '`%f` prints a floating-point number with a decimal point and, unless you say otherwise, exactly 6 digits after it. Use a precision like `%.2f` to choose the number of decimals; the value is rounded.' },
            { t: 'p', text: 'In `printf`, a `float` is automatically converted to `double`, so `%f` works for both. In `scanf` it does **not**: `%f` reads a `float`, `%lf` reads a `double`.' },
            { t: 'sub', text: 'Inside printf: the exact value, then rounding' },
            { t: 'p', text: 'A `double` holds a binary number, m × 2^e ([[ieee754]]). Every such number has a **finite** decimal expansion, because 1/2, 1/4, 1/8 and so on all end in decimal (0.5, 0.25, 0.125). The double nearest to 0.1 is exactly 0.1000000000000000055511151231257827021181583404541015625. glibc\'s printf works out those exact digits with big-number arithmetic, then rounds at the requested decimal place: 6 places by default. So `%f` of 0.1 shows `0.100000`, and `%.20f` shows `0.10000000000000000555`.' },
            { t: 'p', text: 'The rounding uses the stored value, not the digits you typed ([[float-precision]]). When the stored value is exactly halfway, glibc rounds to the even digit: `%.0f` of 2.5 is `2` and of 3.5 is `4`. Infinity and NaN have no digits and print as `inf` and `nan` ([[inf-nan]]).' },
            { t: 'sub', text: 'Inside scanf: %f vs %lf' },
            { t: 'p', text: 'A `float` argument is promoted to `double` before printf sees it ([[varargs]]), so one specifier serves both. scanf gets only an address, so it must be told the size: `%f` converts the text to the nearest `float` and stores 4 bytes, `%lf` converts to the nearest `double` and stores 8. Both accept what `strtod` accepts: `3.5`, `-2`, `1e-3`, `inf`, `nan`, even hex floats.' },
            { t: 'sub', text: 'Wrong type' },
            { t: 'p', text: 'On gcc / x86-64 a `double` argument travels in a floating-point register (`xmm0`, `xmm1`, ...) and an `int` in an integer register. So `printf("%f", 5)` reads `xmm0`, which holds nothing related to 5, and prints `0.000000` or some leftover value; `printf("%d", 2.5)` prints an unrelated integer. gcc warns about both with `-Wall`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%f`', '`3.14159`', '`3.141590`'],
              ['`%.2f`', '`3.14159`', '`3.14`'],
              ['`%8.2f`', '`3.14159`', '`    3.14`'],
              ['`%f`', '`-0.5`', '`-0.500000`'],
              ['`%.0f`', '`2.5`', '`2`'],
              ['`%.0f`', '`3.5`', '`4`'],
              ['`%.1f`', '`1e6`', '`1000000.0`'],
            ] },
            { t: 'note', tone: 'warn', title: '%f vs %lf in scanf', text: '`double d; scanf("%f", &d);` writes the 4 bytes of a `float` into the low half of an 8-byte `double`; the high half, which holds the sign and exponent, keeps whatever was there. The result is nonsense. Use `%lf` for `double` in scanf. (In printf, `%f` and `%lf` both mean double.)' },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Prices', text: '`%.2f` prints money with exactly two decimals: `19.99`.' },
              { icon: 'FlaskConical', title: 'Measurements', text: 'Lab readings and averages shown to a fixed precision.' },
            ] },
            { t: 'example', id: 'format-specifiers/f-12', title: 'Shopping bill', explain: 'Read a `double` with `%lf`, print it with `%.2f` so it looks like money.',
              code: `#include <stdio.h>

int main(void)
{
    double price;
    int qty;

    if (scanf("%lf %d", &price, &qty) != 2) {
        return 0;
    }

    double subtotal = price * qty;
    double tax = subtotal * 0.08;

    printf("Item price: %8.2f\\n", price);
    printf("Quantity:   %8d\\n", qty);
    printf("Subtotal:   %8.2f\\n", subtotal);
    printf("Tax (8%%):   %8.2f\\n", tax);
    printf("Total:      %8.2f\\n", subtotal + tax);
    return 0;
}
`, stdin: '4.99 3', tryThis: ['Print the total with plain `%f` to see six decimals.'] },
            { t: 'example', id: 'format-specifiers/f-13', edge: true, title: 'Rounding 2.675 to two decimals', explain: 'You might expect `2.68`, but 2.675 cannot be stored exactly: the nearest `double` is 2.67499999999999982236431605997495353221893310546875, which rounds down. 1.005 is also just below its true value and prints `1.00`. `%.20f` shows what is really stored.',
              code: `#include <stdio.h>

int main(void)
{
    double x = 2.675, y = 1.005;

    printf("%%.2f of 2.675 -> %.2f\\n", x);
    printf("%%.2f of 1.005 -> %.2f\\n", y);
    printf("stored 2.675  = %.20f\\n", x);
    printf("stored 1.005  = %.20f\\n", y);
    return 0;
}
`, tryThis: ['Try `2.665` and `2.685`.'] },
            { t: 'example', id: 'format-specifiers/f-14', edge: true, title: 'Negative zero', explain: 'IEEE doubles have a separate `-0.0`, and `%f` prints its sign. A small negative number that rounds to zero keeps its sign too, so -0.001 with `%.2f` shows `-0.00`. Yet `-0.0 == 0.0` is true. Reports that print `-0.00` usually come from this.',
              code: `#include <stdio.h>

int main(void)
{
    double z = -0.0, tiny = -0.001;

    printf("%%f of -0.0:     %f\\n", z);
    printf("%%.2f of -0.001: %.2f\\n", tiny);
    printf("-0.0 == 0.0 ?   %s\\n", z == 0.0 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Add `0.0` to `tiny` before printing.'] },
          ],
        },
        {
          slug: 'lf-long-double',
          name: '%Lf',
          summary: 'Prints a `long double`; note the capital `L`.',
          facts: [['Matches', 'long double'], ['printf', '%Lf, %Le, %Lg'], ['scanf', '%Lf (needs &x)'], ['Example output', '0.667']],
          body: [
            { t: 'p', text: '`long double` is C\'s widest floating type. On x86-64 Linux it has more precision than `double`; on some other systems it is the same. Its prefix is a **capital** `L`: `%Lf`, `%Le`, `%Lg`.' },
            { t: 'p', text: 'Do not confuse it with lowercase `%lf`, which means plain `double`.' },
            { t: 'sub', text: 'Inside printf and scanf' },
            { t: 'p', text: 'On gcc / x86-64 Linux a `long double` is the x87 80-bit extended format: 1 sign bit, 15 exponent bits and a 64-bit mantissa, stored in 16 bytes (6 of them padding). It is passed to printf on the stack, not in a register. `%Lf` fetches those 16 bytes and runs the same exact-decimal-then-round algorithm as [[fmt:f|%f]], so it can show about 19 correct significant digits instead of about 16. `scanf("%Lf", &x)` rounds the text to the nearest long double and stores 16 bytes.' },
            { t: 'p', text: 'With the wrong letter printf looks in the wrong place: `%f` given a `long double` reads `xmm0` while the value sits on the stack, and `%Lf` given a `double` reads 16 bytes of stack that were never written for this call. Either way the number printed is unrelated.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%Lf`', '`3.14159L`', '`3.141590`'],
              ['`%.3Lf`', '`2.0L / 3`', '`0.667`'],
              ['`%Le`', '`12345.678L`', '`1.234568e+04`'],
              ['`%10.2Lf`', '`3.14159L`', '`      3.14`'],
            ] },
            { t: 'note', tone: 'warn', title: '%lf is not long double', text: '`printf("%lf", x)` with a `long double x` is a mismatch: lowercase `l` does nothing for `f`, so printf expects a `double`. Only capital `L` matches `long double`. Also remember the `L` suffix on literals: `0.1L` ([[esc:long-double-literal]]).' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Scientific code', text: 'Long sums where extra precision reduces rounding error.' },
              { icon: 'Banknote', title: 'Financial checks', text: 'Comparing a double result against a more precise reference value.' },
            ] },
            { t: 'example', id: 'format-specifiers/lf-long-double-8', title: 'Sum of a series', explain: 'Adding many small terms, once in `double` and once in `long double`, and printing each with the right specifier.',
              code: `#include <stdio.h>

int main(void)
{
    double sum_d = 0.0;
    long double sum_ld = 0.0L;

    for (int i = 1; i <= 1000; i++) {
        sum_d += 1.0 / i;
        sum_ld += 1.0L / i;
    }

    printf("double:      %.18f\\n", sum_d);
    printf("long double: %.18Lf\\n", sum_ld);
    printf("sizes: %zu and %zu bytes\\n", sizeof sum_d, sizeof sum_ld);
    return 0;
}
`, tryThis: ['Change both to 6 decimals: the difference disappears from view.'] },
            { t: 'example', id: 'format-specifiers/lf-long-double-9', edge: true, title: '0.1 vs 0.1L', explain: 'Without the `L` suffix, `0.1` is a `double` and is rounded to double precision *before* it is stored in the `long double`. The extra precision of `long double` cannot recover the lost digits, so the two values differ and the comparison says `no`.',
              code: `#include <stdio.h>

int main(void)
{
    long double a = 0.1;     /* double 0.1, then widened */
    long double b = 0.1L;    /* long double 0.1 */

    printf("0.1  -> %.20Lf\\n", a);
    printf("0.1L -> %.20Lf\\n", b);
    printf("equal? %s\\n", a == b ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try `0.5` and `0.5L`: why are they equal?'] },
            { t: 'example', id: 'format-specifiers/lf-long-double-10', edge: true, title: 'Counting past 2^53', explain: 'A `double` has 53 bits of mantissa, so above 2^53 = 9007199254740992 it can only hold even numbers and 2^53 + 1 is rounded down. On gcc / x86-64 Linux `long double` has 64 mantissa bits and keeps the exact value. (On other systems `long double` may be the same as `double`.)',
              code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    double d = 9007199254740993.0;          /* 2^53 + 1 */
    long double ld = 9007199254740993.0L;

    printf("double:      %.0f\\n", d);
    printf("long double: %.0Lf\\n", ld);
    printf("mantissa bits: %d vs %d\\n", DBL_MANT_DIG, LDBL_MANT_DIG);
    return 0;
}
`, tryThis: ['Use 2^53 + 2 (`9007199254740994`) in both.'] },
          ],
        },
        {
          slug: 'e',
          name: '%e / %E',
          summary: 'Prints a `double` in scientific notation, like `1.234568e+04`.',
          facts: [['Matches', 'double'], ['printf', '%e, %E, %.2e'], ['scanf', '%le for double'], ['Example output', '1.23e+04']],
          body: [
            { t: 'p', text: '`%e` writes a number as *one digit, a point, some decimals, then* `e` *and a power of ten*. `1.234568e+04` means 1.234568 × 10⁴. `%E` uses a capital `E`.' },
            { t: 'p', text: 'It is ideal for very large or very small values where `%f` would print a long row of zeros. Precision sets the digits after the point (6 by default).' },
            { t: 'sub', text: 'Inside printf: normalise, then round' },
            { t: 'list', items: [
              'Start from the exact decimal value of the stored double, as [[fmt:f|%f]] does ([[ieee754]]).',
              'Move the decimal point until exactly one non-zero digit is in front of it, and count the moves as a power of ten: 12345.678 becomes 1.2345678 with exponent 4; 0.000123 becomes 1.23 with exponent -4.',
              'Round to the precision, 6 digits after the point by default: `1.234568`. If rounding carries all the way up (9.96 with one decimal becomes 10.0), shift once more and add 1 to the exponent: `1.0e+01`.',
              'Write `e` (or `E`), the sign of the exponent, and the exponent with at least two digits.',
            ] },
            { t: 'p', text: 'In scanf, `%e`, `%f` and `%g` are the same: each accepts any floating form, with or without an exponent. `%e` stores a `float`, `%le` a `double`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%e`', '`12345.678`', '`1.234568e+04`'],
              ['`%.2e`', '`12345.678`', '`1.23e+04`'],
              ['`%E`', '`0.000123`', '`1.230000E-04`'],
              ['`%e`', '`0.0`', '`0.000000e+00`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Passing an int', text: '`printf("%e", 5);` is undefined: `5` is an `int`, not a `double`, and printf does not convert it. On x86-64 the int is in an integer register while `%e` reads a floating-point one, as explained under [[fmt:f|%f]]. Write `5.0` or cast with `(double)n`.' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Physics constants', text: 'Values like `6.022e+23` or `1.602e-19` are unreadable in `%f`.' },
              { icon: 'Server', title: 'Benchmark timings', text: 'Showing tiny durations such as `3.20e-07` seconds.' },
            ] },
            { t: 'example', id: 'format-specifiers/e-8', title: 'Very big and very small', explain: 'Compare `%f` and `%e` on values far from 1.',
              code: `#include <stdio.h>

int main(void)
{
    double avogadro = 6.02214076e23;
    double electron = 1.602176634e-19;
    double distance_m = 384400000.0;

    printf("%%f:  %f\\n", electron);
    printf("%%e:  %e\\n", electron);
    printf("%%.3e: %.3e\\n", avogadro);
    printf("%%E:  %E\\n", distance_m);
    return 0;
}
`, tryThis: ['Print `avogadro` with `%f` and count the digits.'] },
            { t: 'example', id: 'format-specifiers/e-9', edge: true, title: 'How many exponent digits?', explain: 'The exponent always has **at least** two digits, so it widens to three for 1e100 and for tiny values like 1e-310. Infinity and NaN have no exponent at all: `%e` prints `inf` and `nan`, and `%E` prints them in capitals.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    printf("%e\\n", 1e100);
    printf("%e\\n", 1e-5);
    printf("%e\\n", 1e-310);
    printf("%e %e\\n", INFINITY, NAN);
    printf("%E %E\\n", INFINITY, NAN);
    return 0;
}
`, tryThis: ['Print `1e308 * 10` with `%e`.'] },
            { t: 'example', id: 'format-specifiers/e-10', edge: true, title: 'Rounding that bumps the exponent', explain: 'Rounding 9.96 to one decimal gives 10.0, which no longer has one digit before the point, so printf shifts it to `1.0e+01`. 9.5 is exactly halfway and rounds to even (10), but 8.5 rounds to 8. `%#.0e` keeps the decimal point even with no digits after it.',
              code: `#include <stdio.h>

int main(void)
{
    printf("%%.1e  of 9.96 -> %.1e\\n", 9.96);
    printf("%%.0e  of 9.5  -> %.0e\\n", 9.5);
    printf("%%.0e  of 8.5  -> %.0e\\n", 8.5);
    printf("%%#.0e of 8.5  -> %#.0e\\n", 8.5);
    return 0;
}
`, tryThis: ['Try `%.2e` of `99.999`.'] },
          ],
        },
        {
          slug: 'g',
          name: '%g',
          summary: 'Picks `%f` or `%e` automatically and drops trailing zeros.',
          facts: [['Matches', 'double'], ['printf', '%g, %.3g'], ['scanf', '%lg for double'], ['Example output', '2.5']],
          body: [
            { t: 'p', text: '`%g` prints a number in whichever form is shorter: plain like `%f`, or scientific like `%e` when the exponent is very large or very small. It also removes trailing zeros, so `2.50` prints as `2.5`.' },
            { t: 'p', text: 'Here precision means **significant digits** (default 6), not digits after the point.' },
            { t: 'sub', text: 'Inside printf: choosing the style' },
            { t: 'list', items: [
              'Let P be the precision: 6 if none is given, 1 if it is 0.',
              'Find the exponent X that [[fmt:e|%e]] would print with P significant digits, after rounding.',
              'If X is at least -4 and less than P, use the `%f` style with P − 1 − X digits after the point. Otherwise use the `%e` style with P − 1 digits after the point.',
              'Remove trailing zeros, and the decimal point too if nothing follows it, unless the `#` flag is given.',
            ] },
            { t: 'p', text: 'Example: 1234567 with P = 6 rounds to 1.23457 × 10⁶, so X = 6. Since 6 is not less than 6, the `%e` style wins: `1.23457e+06`. 0.0001 has X = -4, still inside the range, so it prints `0.0001`; 0.00001 has X = -5 and becomes `1e-05`. In scanf, `%g` reads any floating form; use `%lg` for a `double`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%g`', '`2.50`', '`2.5`'],
              ['`%g`', '`3.14159265`', '`3.14159`'],
              ['`%.3g`', '`3.14159`', '`3.14`'],
              ['`%g`', '`100000.0`', '`100000`'],
              ['`%g`', '`1000000.0`', '`1e+06`'],
              ['`%g`', '`0.0001`', '`0.0001`'],
              ['`%g`', '`0.00001`', '`1e-05`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Not for prices', text: '`%g` drops zeros, so `19.90` prints as `19.9` and `5.00` as `5`. For money and tables that need fixed decimals, use `%.2f`.' },
            { t: 'uses', items: [
              { icon: 'Settings', title: 'Config values', text: 'Printing settings like `0.5` or `1e-06` in their shortest form.' },
              { icon: 'Monitor', title: 'Calculators', text: 'Showing results without a tail of useless zeros.' },
            ] },
            { t: 'example', id: 'format-specifiers/g-8', title: 'Shortest form', explain: 'The same values through `%f` and `%g`.',
              code: `#include <stdio.h>

int main(void)
{
    double values[5] = { 2.5, 0.1, 1000000.0, 0.00001, 3.14159265 };

    printf("%-16s %-14s %s\\n", "%f", "%e", "%g");
    for (int i = 0; i < 5; i++) {
        printf("%-16f %-14e %g\\n", values[i], values[i], values[i]);
    }
    return 0;
}
`, tryThis: ['Change `%g` to `%.3g`.'] },
            { t: 'example', id: 'format-specifiers/g-9', edge: true, title: '%g on a seven-digit number', explain: '`%g` keeps 6 **significant** digits by default. 123456 fits, but 1234567 needs 7, so `%g` switches to scientific form and rounds to `1.23457e+06`, losing a digit. Never use plain `%g` for IDs or big counts.',
              code: `#include <stdio.h>

int main(void)
{
    double v[3] = { 123456.0, 1234567.0, 123456789.0 };

    for (int i = 0; i < 3; i++) {
        printf("%%g: %-12g %%.0f: %.0f\\n", v[i], v[i]);
    }
    return 0;
}
`, tryThis: ['Use `%.10g` instead of `%g`.'] },
            { t: 'example', id: 'format-specifiers/g-10', edge: true, title: '%.2g of 100', explain: 'With precision 2, `%g` may show only 2 significant digits. `100` needs 3 digits in plain form, so `%g` switches to `1e+02`. With `%.3g` it fits and prints `100`. The `#` flag stops `%g` from removing trailing zeros, so 2.5 prints as `2.50000`.',
              code: `#include <stdio.h>

int main(void)
{
    printf("%%g   of 100: %g\\n", 100.0);
    printf("%%.2g of 100: %.2g\\n", 100.0);
    printf("%%.3g of 100: %.3g\\n", 100.0);
    printf("%%#g  of 2.5: %#g\\n", 2.5);
    return 0;
}
`, tryThis: ['Try `%.1g` of `0.15` and `0.25`.'] },
          ],
        },
        {
          slug: 'a',
          name: '%a',
          summary: 'Prints a `double` in exact hexadecimal floating-point form.',
          facts: [['Matches', 'double'], ['printf', '%a, %A'], ['scanf', '%la for double'], ['Example output', '0x1.4p+3']],
          body: [
            { t: 'p', text: '`%a` shows exactly how a `double` is stored: a hex fraction and a power of **two**. `0x1.4p+3` means 1.25 × 2³ = 10. It never rounds, so it is useful for seeing the true value of numbers like `0.1`.' },
            { t: 'sub', text: 'Inside printf: bits straight to hex' },
            { t: 'p', text: 'A double is a sign bit, an 11-bit exponent and a 52-bit fraction ([[ieee754]]). `%a` prints them almost directly: `0x1.` for the hidden leading 1 bit, then the 52 fraction bits as 13 hex digits, 4 bits each ([[hexadecimal]]), with trailing zeros dropped, then `p` and the exponent with its bias removed, in decimal. No decimal expansion and no rounding are needed, which is why it is exact. 10.0 is 1.25 × 2³, and the fraction 0.25 is the bits `0100 0000 ...`, so it prints `0x1.4p+3`. Only an explicit precision such as `%.2a` rounds.' },
            { t: 'p', text: 'In scanf, `%a` (`%la` for a `double`) accepts hex floats like `0x1.4p+3`, and so do `%f`, `%e` and `%g`.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%a`', '`1.0`', '`0x1p+0`'],
              ['`%a`', '`0.5`', '`0x1p-1`'],
              ['`%a`', '`10.0`', '`0x1.4p+3`'],
              ['`%A`', '`10.0`', '`0X1.4P+3`'],
            ] },
            { t: 'note', tone: 'warn', title: 'p means powers of 2', text: 'The exponent after `p` is a power of 2, not 10, and it is written in decimal. `0x1p+4` is 16, not 10000.' },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Exact test data', text: 'Saving doubles as text without losing a single bit.' },
              { icon: 'TriangleAlert', title: 'Debugging rounding', text: 'Seeing why `0.1 + 0.2 != 0.3`.' },
            ] },
            { t: 'example', id: 'format-specifiers/a-7', title: 'Why 0.1 + 0.2 is not 0.3', explain: '`%a` reveals the last bit that `%f` hides.',
              code: `#include <stdio.h>

int main(void)
{
    double a = 0.1 + 0.2;
    double b = 0.3;

    printf("%%f: %f vs %f\\n", a, b);
    printf("%%a: %a vs %a\\n", a, b);
    printf("equal? %s\\n", a == b ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try `0.5 + 0.25` against `0.75`.'] },
            { t: 'example', id: 'format-specifiers/a-8', edge: true, title: 'Saving a double as text', explain: '`%.15g` rounds 0.1 + 0.2 to `0.3`, which hides the error; `%.17g` shows enough digits to tell it apart. `%a` is exact by design: converting its text back with `strtod` gives the very same bits, so the round trip compares equal.',
              code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    double x = 0.1 + 0.2;
    char buf[64];

    snprintf(buf, sizeof buf, "%a", x);
    double back = strtod(buf, NULL);

    printf("%%.15g: %.15g\\n", x);
    printf("%%.17g: %.17g\\n", x);
    printf("%%a:    %s\\n", buf);
    printf("round trip exact? %s\\n", back == x ? "yes" : "no");
    return 0;
}
`, tryThis: ['Use `%.15g` in the `snprintf` instead and check the round trip.'] },
            { t: 'example', id: 'format-specifiers/a-9', edge: true, title: '0.1f vs 0.1 in hex', explain: 'A `float` is promoted to `double` when passed to printf, but the promotion keeps the float\'s value, so `%a` shows its shorter fraction `0x1.99999ap-4` (23 bits) against the double\'s `0x1.999999999999ap-4` (52 bits). Zero is `0x0p+0`, and negative zero keeps its sign.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 0.1f;
    double d = 0.1;

    printf("float  0.1f: %a\\n", f);
    printf("double 0.1 : %a\\n", d);
    printf("0.0        : %a\\n", 0.0);
    printf("-0.0       : %a\\n", -0.0);
    return 0;
}
`, tryThis: ['Compare `0.5f` with `0.5`.'] },
          ],
        },
      ],
    },

    // ───── OTHER ─────
    {
      title: 'Other',
      blurb: 'Pointers, the literal percent sign, and the conversions that work differently in scanf.',
      items: [
        {
          slug: 'scanf-only',
          name: 'scanf: %lf, %i, %*, %[ ] and %n',
          summary: 'Where `scanf` differs from `printf`: `%lf` for double, `%i` reads any base, `*` skips, scansets and `%n`.',
          facts: [['Matches', 'pointers: double * for %lf, int * for %i and %n, char array for %[...]'], ['printf', '%f prints a double; * means "width from an argument"'], ['scanf', '%lf reads a double; * means "read and discard"'], ['Example output', 'code 31']],
          body: [
            { t: 'p', text: 'printf and scanf share most of their letters, but not all meanings. printf receives *values*, and a `float` argument is promoted to `double`, so `%f` prints both. scanf receives *pointers*, and nothing is promoted through a pointer, so it must know the exact type it writes to.' },
            { t: 'table', head: ['Code', 'In printf', 'In scanf'], rows: [
              ['`%f`', 'prints a `double` (a `float` is promoted)', 'reads into a `float *`'],
              ['`%lf`', 'same as `%f` (C99 and later)', 'reads into a `double *`'],
              ['`%i`', 'same as `%d`', 'reads decimal, `0x1F` as hex or `017` as octal, from the prefix'],
              ['`*`', 'width or precision taken from an `int` argument ([[fmt:star]])', 'read the field and throw it away: nothing is stored or counted'],
              ['`%[a-z]`', 'not available', 'a *scanset*: reads only the listed characters; `%[^\\n]` reads up to the end of the line'],
              ['`%n`', 'stores how many characters were written so far', 'stores how many characters were read so far; not counted in the return value'],
            ] },
            { t: 'p', text: 'Give a scanset a width, as with `%s`, or a long input overflows the array: `%15[a-z]` for a 16-byte array leaves room for the `\\0`. The return value of scanf counts the successful assigning conversions, so `%*d` and `%n` add nothing to it ([[fn:scanf]]).' },
            { t: 'example', id: 'format-specifiers/scanf-only-4', title: 'Four scanf conversions that printf does differently', stdin: '9.5\n0x1F\n123\n  hello42\n', explain: '`%lf` fills the `double`. `%i` sees the `0x` prefix and reads 31. `%*d` consumes 123 and returns 0 because nothing was assigned. The space skips whitespace, the scanset takes `hello` and stops at `4`, and `%n` reports 8 characters consumed by that call (3 whitespace + 5 letters).',
              code: `#include <stdio.h>

int main(void)
{
    double price;
    int code, used, skipped_ok;
    char word[16];

    /* %lf: scanf needs the type of the pointer; double * means %lf */
    if (scanf("%lf", &price) != 1) return 1;

    /* %i reads the base from the prefix: 0x1F is hex, 017 is octal */
    if (scanf("%i", &code) != 1) return 1;

    /* %*d reads a number and throws it away: nothing is stored, nothing is counted */
    skipped_ok = scanf("%*d");

    /* %15[a-z] is a scanset: only lowercase letters, at most 15 of them; %n stores how many characters were read so far */
    if (scanf(" %15[a-z]%n", word, &used) != 1) return 1;

    printf("price %.2f (printf uses %%f for double too)\\n", price);
    printf("code  %d\\n", code);
    printf("%%*d returned %d: suppressed conversions are not counted\\n", skipped_ok);
    printf("word  \\"%s\\", %d characters consumed in that call\\n", word, used);
    return 0;
}
`, tryThis: ['Change the input `0x1F` to `017`: `%i` reads octal, 15.', 'Change `%lf` to `%f` and read the -Wformat warning: a `float *` is expected.'] },
          ],
        },
        {
          slug: 'p',
          name: '%p',
          summary: 'Prints a pointer (a memory address), usually in hex.',
          facts: [['Matches', 'void *'], ['printf', '%p'], ['scanf', 'rarely used'], ['Example output', '0x7ffc...']],
          body: [
            { t: 'p', text: '`%p` prints the address a pointer holds. On Linux it looks like `0x7ffd5e8c1a2c`. The exact format is up to the system, and the value changes **every run** because of address randomisation, so never rely on it in output you compare.' },
            { t: 'p', text: 'The matching type is `void *`, so cast other pointers: `printf("%p", (void *)&x);`.' },
            { t: 'sub', text: 'Inside printf' },
            { t: 'p', text: 'An address is just a number: on x86-64 a 64-bit one ([[memory-addresses]]). `%p` fetches a `void *` (8 bytes), and glibc prints it the way `%#lx` would: `0x` and lowercase hex digits, 4 bits per digit ([[hexadecimal]]), with leading zeros dropped. A null pointer prints as `(nil)`. All of this is chosen by the C library, so other systems print differently. `scanf("%p", &ptr)` can read back what printf wrote, within the same run; it is rarely useful.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%p`', '`(void *)&x`', '`0x7ffd5e8c1a2c` (varies)'],
              ['`%p`', '`(void *)0`', '`(nil)` on glibc'],
              ['`%p`', '`(void *)p` after `p = &x`', 'same as `&x`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Printing a pointer with %d or %x', text: 'Pointers are 8 bytes on 64-bit systems, `int` is 4. `printf("%x", &x)` makes printf keep only the low 32 bits of the address: undefined behaviour, and gcc warns. Use `%p` with a `(void *)` cast.' },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Debugging memory', text: 'Checking whether two pointers point to the same object.' },
              { icon: 'Boxes', title: 'Tracking allocations', text: 'Logging the address returned by `malloc` and freed later.' },
            ] },
            { t: 'example', id: 'format-specifiers/p-7', title: 'Pointers and NULL', explain: 'Real addresses change on every run, so this prints comparisons instead. Uncomment the last printf to see a real address.',
              code: `#include <stdio.h>

int main(void)
{
    int x = 10;
    int *p = &x;
    int *q = NULL;

    printf("p == &x ?    %s\\n", p == &x ? "yes" : "no");
    printf("*p =         %d\\n", *p);
    printf("NULL as %%p:  %p\\n", (void *)q);
    printf("q is NULL ?  %s\\n", q == NULL ? "yes" : "no");
    /* printf("address of x: %p\\n", (void *)&x); */
    return 0;
}
`, tryThis: ['Uncomment the last printf and run twice: the address changes.'] },
            { t: 'example', id: 'format-specifiers/p-8', edge: true, title: '%p of a made-up address', explain: 'Converting an integer to a pointer is implementation-defined, but on gcc / glibc it keeps the number, so the output is deterministic. glibc prints `%p` as lowercase hex with `0x` and no zero padding, and a null pointer as `(nil)`. Width still works like for any other specifier.',
              code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    void *a = (void *)(uintptr_t)0x10;
    void *b = (void *)(uintptr_t)0xBEEF;

    printf("[%p]\\n", a);
    printf("[%p]\\n", b);
    printf("[%p]\\n", (void *)0);
    printf("[%20p]\\n", b);
    return 0;
}
`, tryThis: ['Add `[%-20p]` for `b`.'] },
            { t: 'example', id: 'format-specifiers/p-9', edge: true, title: 'How far does p + 1 move?', explain: 'Adding 1 to a pointer moves it by one *element*, not one byte. Converting both pointers to `char *` and subtracting gives the real distance in bytes: 4 for `int`, 8 for `double`, 1 for `char`. That is why consecutive `%p` values of an `int` array step by 4. A pointer difference is a `ptrdiff_t`, printed with `%td`.',
              code: `#include <stdio.h>

int main(void)
{
    int ia[2];
    double da[2];
    char ca[2];

    printf("int:    %td bytes\\n", (char *)(ia + 1) - (char *)ia);
    printf("double: %td bytes\\n", (char *)(da + 1) - (char *)da);
    printf("char:   %td bytes\\n", (char *)(ca + 1) - (char *)ca);
    printf("elements between: %td\\n", (ia + 1) - ia);
    return 0;
}
`, tryThis: ['Add a `long long` array and predict its step.'] },
          ],
        },
        {
          slug: 'percent',
          name: '%%',
          summary: 'Prints a single literal `%` sign.',
          facts: [['Matches', 'no argument'], ['printf', '%%'], ['scanf', '%% matches a % in input'], ['Example output', '50%']],
          body: [
            { t: 'p', text: 'Because `%` starts every specifier, you cannot print it by typing it alone. Write `%%` and printf outputs one `%`. It uses no argument.' },
            { t: 'p', text: 'Inside printf: when the format scanner ([[format-string]]) meets `%`, it reads the characters after it to find the conversion. If the very next one is another `%`, it writes a single `%` byte (code 37) and moves on. No argument is fetched, so the argument list is untouched. In scanf, `%%` matches one `%` in the input; anything else there stops scanf with a matching failure.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`50%%`', '(none)', '`50%`'],
              ['`%d%%`', '`75`', '`75%`'],
              ['`%.1f%%`', '`12.345`', '`12.3%`'],
              ['`100%% done`', '(none)', '`100% done`'],
            ] },
            { t: 'note', tone: 'warn', title: 'A single % starts a specifier', text: '`printf("50% done")` is read as `% d` followed by `one`: printf tries to read an int argument that does not exist. The compiler warns. Always double it: `50%% done`.' },
            { t: 'uses', items: [
              { icon: 'Workflow', title: 'Progress bars', text: '`[%3d%%]` prints download or build progress.' },
              { icon: 'Banknote', title: 'Discounts and rates', text: 'Interest rates and sale tags like `20% off`.' },
            ] },
            { t: 'example', id: 'format-specifiers/percent-5', title: 'Progress and percentages', explain: 'Each `%%` becomes one `%` in the output.',
              code: `#include <stdio.h>

int main(void)
{
    int done = 0, total = 8;

    while (done <= total) {
        int pct = done * 100 / total;
        printf("[%3d%%] %d of %d files\\n", pct, done, total);
        done += 2;
    }

    double rate = 4.25;
    printf("Interest: %.2f%% per year\\n", rate);
    return 0;
}
`, tryThis: ['Remove one `%` from `%%` and read the warning.'] },
            { t: 'example', id: 'format-specifiers/percent-6', edge: true, title: 'Does %% count as one character or two?', explain: 'The return value counts characters *written*, and `%%` writes just one. `100%%\\n` therefore returns 5, `%d%%\\n` with 42 returns 4, and `snprintf` with `%%%%` produces the 2-character string `%%`.',
              code: `#include <stdio.h>

int main(void)
{
    char buf[16];
    int n1 = printf("100%%\\n");
    int n2 = printf("%d%%\\n", 42);
    int n3 = snprintf(buf, sizeof buf, "%%%%");

    printf("returned %d, %d, %d; buf = [%s]\\n", n1, n2, n3, buf);
    return 0;
}
`, tryThis: ['Print `buf` with `printf(buf)`... then think about why that is risky.'] },
            { t: 'example', id: 'format-specifiers/percent-7', edge: true, title: 'Building a format string at run time', explain: 'To create the format `[%5d%%]` with `snprintf`, every `%` must be doubled once more: `%%` becomes `%`, and `%%%%` becomes `%%`. Then that string, used as a format, turns its own `%%` into the single `%` you finally see.',
              code: `#include <stdio.h>

int main(void)
{
    char fmt[32];
    int width = 5;

    snprintf(fmt, sizeof fmt, "[%%%dd%%%%]\\n", width);
    printf("format built: %s", fmt);
    printf(fmt, 42);
    return 0;
}
`, tryThis: ['Set `width` to `-5` and predict the result.'] },
          ],
        },
      ],
    },

    // ───── FLAGS, WIDTH AND PRECISION ─────
    {
      title: 'Flags, width and precision',
      blurb: 'Modifiers between `%` and the letter that control padding, alignment, sign and decimals.',
      items: [
        {
          slug: 'width',
          name: '%5d',
          summary: 'A number after `%` sets the minimum width, padding with spaces on the left.',
          facts: [['Works with', 'every specifier'], ['printf', '%5d, %10s, %8.2f'], ['scanf', 'max chars to read'], ['Example output', '   42']],
          body: [
            { t: 'p', text: 'The **width** is the minimum number of characters printed. Shorter values are padded with spaces on the left (right-aligned). Longer values are never cut; they just take more room.' },
            { t: 'sub', text: 'Inside printf' },
            { t: 'p', text: 'printf first converts the value into its characters: digits, sign, prefix. Then it compares that length with the width. If the text is shorter, it writes width − length padding characters: spaces **before** the text by default, spaces after it with `-` ([[fmt:left-align]]), zeros after the sign with `0` ([[fmt:zero-pad]]). A longer text is written in full. The width counts bytes.' },
            { t: 'sub', text: 'Inside scanf' },
            { t: 'p', text: 'In `scanf` the number means something else: the *maximum* number of characters one conversion may consume (after skipping leading whitespace), as in `%31s`. Reading stops there even in the middle of a number or word, and the rest stays in the input buffer for the next conversion.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%5d`', '`42`', '`   42`'],
              ['`%5d`', '`123456`', '`123456`'],
              ['`%5s`', '`"abc"`', '`  abc`'],
              ['`%10s`', '`"printf"`', '`    printf`'],
              ['`%8.2f`', '`3.14159`', '`    3.14`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Width is a minimum, not a limit', text: 'A too-big value overflows the column: `%5d` with `123456` prints all 6 digits and pushes the rest of the line over. Pick widths for your largest expected value. To cut strings, use precision (`%.5s`).' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Number columns', text: 'Right-aligned numbers so the digits line up in a table.' },
              { icon: 'Terminal', title: 'CLI output', text: 'Tools like `ls -l` and `df` pad columns with widths.' },
            ] },
            { t: 'example', id: 'format-specifiers/width-8', title: 'Right-aligned table', explain: 'The same width on every line keeps the columns straight.',
              code: `#include <stdio.h>

int main(void)
{
    int n[4] = { 1, 22, 333, 4444 };

    printf("%6s %8s\\n", "n", "n*n");
    for (int i = 0; i < 4; i++) {
        printf("%6d %8d\\n", n[i], n[i] * n[i]);
    }
    return 0;
}
`, tryThis: ['Change `%6d` to `%d` and see the columns break.'] },
            { t: 'example', id: 'format-specifiers/width-9', edge: true, title: 'Width counts bytes, not letters', explain: 'printf measures width in **bytes**. In UTF-8 `é` takes 2 bytes, so `café` is 5 bytes and gets only one space of padding instead of two. Columns with accented or non-Latin text drift out of line.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("[%6s]\\n", "cafe");
    printf("[%6s]\\n", "café");
    printf("bytes: %zu vs %zu\\n", strlen("cafe"), strlen("café"));
    return 0;
}
`, tryThis: ['Try `%6s` with `"日本"` (2 characters).'] },
            { t: 'example', id: 'format-specifiers/width-10', edge: true, title: 'Width in scanf splits digits', explain: 'In `scanf` the width is the *maximum* number of characters, so `%2d%2d%4d` cuts the digits `25122024` into 25, 12 and 2024 with no separators. Handy for fixed-format data such as dates, but a short input shifts every field.',
              code: `#include <stdio.h>

int main(void)
{
    int d, m, y;

    if (scanf("%2d%2d%4d", &d, &m, &y) != 3) {
        printf("bad date\\n");
        return 0;
    }
    printf("day %d, month %d, year %d\\n", d, m, y);
    return 0;
}
`, stdin: '25122024', tryThis: ['Change the input to `5122024` (a forgotten zero).'] },
          ],
        },
        {
          slug: 'left-align',
          name: '%-5d',
          summary: 'The `-` flag left-aligns inside the width, padding on the right.',
          facts: [['Works with', 'any width'], ['printf', '%-5d, %-10s'], ['scanf', 'not used'], ['Example output', '42   ']],
          body: [
            { t: 'p', text: 'A `-` right after `%` moves the value to the left of its field and fills the rest with spaces. Text columns usually look best left-aligned, numbers right-aligned.' },
            { t: 'p', text: 'Inside printf only the position of the padding changes: the converted text is written first, then width − length spaces ([[fmt:width]]). Because the padding comes after the digits, padding with zeros would change the number, so the `0` flag is ignored.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%-5d|`', '`42`', '`42   |`'],
              ['`%-10s|`', '`"name"`', '`name      |`'],
              ['`%-8s|`', '`"hi"`', '`hi      |`'],
              ['`%-6.2f|`', '`3.14159`', '`3.14  |`'],
              ['`%-3c|`', '`\'x\'`', '`x  |`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Invisible trailing spaces', text: 'Left-aligned output ends with spaces you cannot see, which can break exact-match tests. Also, `-` and `0` together make no sense: `%-05d` ignores the `0` and the compiler warns.' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Log files', text: '`%-5s` aligns levels like `INFO` and `ERROR` so messages start in the same column.' },
              { icon: 'Tags', title: 'Receipts', text: 'Item names on the left, prices right-aligned.' },
            ] },
            { t: 'example', id: 'format-specifiers/left-align-5', title: 'A receipt', explain: 'Names use `%-12s` (left), prices use `%7.2f` (right).',
              code: `#include <stdio.h>

int main(void)
{
    const char *items[3] = { "Bread", "Milk", "Chocolate" };
    double prices[3] = { 2.5, 1.19, 3.75 };
    double total = 0.0;

    for (int i = 0; i < 3; i++) {
        printf("%-12s %7.2f\\n", items[i], prices[i]);
        total += prices[i];
    }
    printf("%-12s %7.2f\\n", "TOTAL", total);
    return 0;
}
`, tryThis: ['Remove the `-` from `%-12s`.'] },
            { t: 'example', id: 'format-specifiers/left-align-6', edge: true, title: 'A name longer than the column', explain: '`%-6s` pads short names but never cuts long ones, so `Maximilian` pushes its line out of the column. Adding a precision of the same size, `%-6.6s`, both pads and truncates, giving a truly fixed-width column.',
              code: `#include <stdio.h>

int main(void)
{
    const char *names[3] = { "Li", "Maximilian", "Eve" };

    for (int i = 0; i < 3; i++) {
        printf("[%-6s] [%-6.6s]\\n", names[i], names[i]);
    }
    return 0;
}
`, tryThis: ['Change to `%-4.4s`.'] },
            { t: 'example', id: 'format-specifiers/left-align-7', edge: true, title: 'Where did the padding go?', explain: 'Left alignment fills with spaces *after* the text, and those spaces are part of the string. `buf` is 8 characters long, so it is no longer equal to `"OK"`: a test that compares formatted output fails for reasons you cannot see on screen.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[16];

    snprintf(buf, sizeof buf, "%-8s", "OK");
    printf("[%s]\\n", buf);
    printf("length: %zu\\n", strlen(buf));
    printf("same as OK? %s\\n", strcmp(buf, "OK") == 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Remove the `-` and check the length again.'] },
          ],
        },
        {
          slug: 'zero-pad',
          name: '%05d',
          summary: 'The `0` flag pads numbers with leading zeros instead of spaces.',
          facts: [['Works with', 'numbers only'], ['printf', '%05d, %02X, %08.2f'], ['scanf', 'not used'], ['Example output', '00042']],
          body: [
            { t: 'p', text: 'Put `0` before the width to fill with zeros. The sign stays in front: `-42` with `%05d` becomes `-0042`. It works for integers and floating point, not for strings.' },
            { t: 'p', text: 'Inside printf the field is built in parts: sign (`-`, `+` or a space), prefix (`0x` for `%#x`), padding, digits. With the `0` flag the padding is zeros and goes **between** the prefix and the digits, so `%#06x` of 255 is `0x00ff`. The flag is ignored when `-` is also given, for `inf` and `nan`, and for integer conversions that have a precision.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%05d`', '`42`', '`00042`'],
              ['`%05d`', '`-42`', '`-0042`'],
              ['`%02d`', '`7`', '`07`'],
              ['`%02X`', '`10`', '`0A`'],
              ['`%08.2f`', '`3.14159`', '`00003.14`'],
            ] },
            { t: 'note', tone: 'warn', title: '0 does nothing for %s', text: '`%05s` is undefined for strings; glibc just pads with spaces and gcc warns. And remember the width counts the minus sign: `%02d` with `-5` prints `-5`, not `-05`.' },
            { t: 'uses', items: [
              { icon: 'Clock', title: 'Clocks and dates', text: '`%02d:%02d:%02d` gives `09:05:03`, and `%04d-%02d-%02d` gives ISO dates.' },
              { icon: 'FileImage', title: 'Numbered files', text: '`frame_%04d.png` keeps files sorted: `frame_0001.png`, `frame_0002.png`.' },
            ] },
            { t: 'example', id: 'format-specifiers/zero-pad-5', title: 'Times, dates and file names', explain: 'Zero padding keeps every field the same width.',
              code: `#include <stdio.h>

int main(void)
{
    int total = 3725;
    int h = total / 3600, m = total / 60 % 60, s = total % 60;

    printf("Elapsed: %02d:%02d:%02d\\n", h, m, s);
    printf("Date:    %04d-%02d-%02d\\n", 2024, 3, 9);

    for (int i = 1; i <= 3; i++) {
        printf("frame_%04d.png\\n", i);
    }
    return 0;
}
`, tryThis: ['Change `%02d` to `%2d` in the time line.'] },
            { t: 'example', id: 'format-specifiers/zero-pad-6', edge: true, title: 'Zero padding plus a precision', explain: 'For integers, giving a precision switches the `0` flag off. `%08.3d` first makes `007` (precision 3), then pads to width 8 with **spaces**. Use either `%08d` or `%.8d` for 8 zero-padded digits, not both. gcc warns about the combination, which is why the format is kept in an array here.',
              code: `#include <stdio.h>

int main(void)
{
    int v = 7;
    char fmt[] = "[%08.3d]\\n";   /* built as data: gcc warns on the literal */

    printf("[%08d]\\n", v);
    printf(fmt, v);
    printf("[%.8d]\\n", v);
    return 0;
}
`, tryThis: ['Try a precision with a floating value: `%08.3f` of `7.0`.'] },
            { t: 'example', id: 'format-specifiers/zero-pad-7', edge: true, title: 'Zeros around a minus sign and infinity', explain: 'The zeros go *after* the sign, so -3.14159 becomes `-0003.14`. For infinity there are no digits to pad, so the `0` flag is ignored and spaces are used: `     inf`.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    printf("[%08.2f]\\n", -3.14159);
    printf("[%08.2f]\\n", INFINITY);
    printf("[%08.2f]\\n", -INFINITY);
    return 0;
}
`, tryThis: ['Add `NAN` with the same format.'] },
          ],
        },
        {
          slug: 'plus-sign',
          name: '%+d',
          summary: 'The `+` flag always shows a sign, even for positive numbers.',
          facts: [['Works with', 'signed numbers'], ['printf', '%+d, %+.1f'], ['scanf', 'not used'], ['Example output', '+42']],
          body: [
            { t: 'p', text: 'Normally only negative numbers get a sign. With `+`, positives get a `+` too, and zero prints as `+0`. A space flag (`% d`) is the gentler cousin: it puts a space where the `+` would be.' },
            { t: 'p', text: 'Inside printf the sign character is chosen before any padding: a negative value gets `-`; otherwise `+` with the `+` flag, a space with the space flag (`+` wins if both are given), and nothing by default. For floating values the decision uses the sign bit of the stored value ([[ieee754]]), so `-0.0` and small negatives that round to zero keep their `-`. The sign counts towards the width.' },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%+d`', '`42`', '`+42`'],
              ['`%+d`', '`-42`', '`-42`'],
              ['`%+d`', '`0`', '`+0`'],
              ['`%+.1f`', '`2.5`', '`+2.5`'],
              ['`% d`', '`42`', '` 42`'],
              ['`% d`', '`-42`', '`-42`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Useless with unsigned', text: '`%+u` has no effect (gcc warns about it), because unsigned values have no sign. Use `%+d` with a signed type.' },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Price changes', text: 'Stock tickers show `+1.25` and `-0.80`.' },
              { icon: 'Thermometer', title: 'Temperature deltas', text: '`%+.1f C` makes rises and falls equally clear.' },
            ] },
            { t: 'example', id: 'format-specifiers/plus-sign-5', title: 'Daily temperature changes', explain: 'The `+` makes increases stand out just like decreases.',
              code: `#include <stdio.h>

int main(void)
{
    double temps[5] = { 18.0, 20.5, 19.0, 19.0, 22.3 };

    for (int i = 1; i < 5; i++) {
        double change = temps[i] - temps[i - 1];
        printf("Day %d: %5.1f C (%+.1f)\\n", i + 1, temps[i], change);
    }
    return 0;
}
`, tryThis: ['Replace `%+.1f` with `% .1f`.'] },
            { t: 'example', id: 'format-specifiers/plus-sign-6', edge: true, title: 'The sign of a rounded-away value', explain: 'The sign belongs to the original value, not the rounded digits. -0.04 rounded to one decimal shows `-0.0`, and `%+.0f` of -0.4 shows `-0`, while 0.04 shows `+0.0`. A change column can therefore show both `-0.0` and `+0.0`.',
              code: `#include <stdio.h>

int main(void)
{
    printf("[%+.1f]\\n", -0.04);
    printf("[%+.0f]\\n", -0.4);
    printf("[%+.1f]\\n", 0.04);
    printf("[%+.1f]\\n", 0.0);
    return 0;
}
`, tryThis: ['Try `%+.1f` of `-0.05`.'] },
            { t: 'example', id: 'format-specifiers/plus-sign-7', edge: true, title: 'Does the + count in the width?', explain: 'The sign is part of the field, so `%+5d` of 42 is `+42` padded to 5. With `0` the zeros go between sign and digits (`+0042`), with `-` the padding moves to the right, and the space flag reserves a blank where the `+` would be.',
              code: `#include <stdio.h>

int main(void)
{
    int v = 42;

    printf("[%+5d]\\n", v);
    printf("[%+05d]\\n", v);
    printf("[%-+5d]\\n", v);
    printf("[% 05d]\\n", v);
    return 0;
}
`, tryThis: ['Use `-42` and predict all four lines.'] },
          ],
        },
        {
          slug: 'precision',
          name: '%.2f',
          summary: 'A dot and a number set decimals for floats, max length for strings, min digits for ints.',
          facts: [['Works with', 'f, e, g, s, d, x...'], ['printf', '%.2f, %.3s, %.3d'], ['scanf', 'not used'], ['Example output', '3.14']],
          body: [
            { t: 'p', text: 'The **precision** is written as `.` plus a number. Its meaning depends on the letter: digits after the point for `%f` and `%e`, significant digits for `%g`, maximum characters for `%s`, and minimum digits for integers.' },
            { t: 'sub', text: 'Inside printf: one number, four jobs' },
            { t: 'list', items: [
              '**`%d`, `%u`, `%x`, `%o`**: after the digits are produced, zeros are added in front until there are at least that many. Precision 0 with the value 0 produces no digits at all.',
              '**`%f`, `%e`**: the position where the exact decimal value of the stored number is rounded ([[fmt:f|%f]]). Since most decimals cannot be stored exactly, `9.995` is really `9.99499...` and rounds down ([[float-precision]]).',
              '**`%g`**: the number of significant digits, which also decides between the two styles ([[fmt:g|%g]]).',
              '**`%s`**: the maximum number of bytes copied. printf stops there even if no `\\0` has come yet.',
            ] },
            { t: 'table', head: ['Format', 'Value', 'Output'], rows: [
              ['`%.2f`', '`3.14159`', '`3.14`'],
              ['`%.2f`', '`19.999`', '`20.00`'],
              ['`%.2f`', '`9.995`', '`9.99`'],
              ['`%.0f`', '`3.5`', '`4`'],
              ['`%.3s`', '`"hello"`', '`hel`'],
              ['`%.3d`', '`7`', '`007`'],
              ['`%8.2f`', '`3.14159`', '`    3.14`'],
            ] },
            { t: 'note', tone: 'warn', title: 'Printing rounds, the value does not change', text: '`%.2f` only changes what you *see*. The variable still holds all its digits, so adding up rounded-looking prices can be off by a cent. For money, many programs store whole cents in an integer.' },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Money', text: '`%.2f` for prices and totals.' },
              { icon: 'Thermometer', title: 'Readable readings', text: '`%.1f` for temperatures, percentages and averages.' },
            ] },
            { t: 'example', id: 'format-specifiers/precision-6', title: 'Average marks', explain: 'Different precisions on the same result.',
              code: `#include <stdio.h>

int main(void)
{
    int marks[4] = { 78, 91, 66, 86 };
    int sum = 0;

    for (int i = 0; i < 4; i++) {
        sum += marks[i];
    }
    double avg = sum / 4.0;

    printf("Average: %f\\n", avg);
    printf("Average: %.2f\\n", avg);
    printf("Average: %.1f\\n", avg);
    printf("Average: %.0f\\n", avg);
    printf("Grade code: %.3s\\n", "PASSED");
    return 0;
}
`, tryThis: ['Change the last mark to `87` and see how each line rounds.'] },
            { t: 'example', id: 'format-specifiers/precision-7', edge: true, title: '%.0d of zero prints nothing', explain: 'For integers precision is the *minimum* number of digits, and the rule says that zero with precision 0 produces **no characters at all**. So `[%.0d]` with 0 prints `[]`. `%#.0o` is the exception: `#` forces a leading `0`.',
              code: `#include <stdio.h>

int main(void)
{
    int zero = 0, one = 1;

    printf("[%.0d] [%.0d]\\n", zero, one);
    printf("[%d] [%.0d]\\n", zero, zero);
    printf("[%.0x] [%#.0o]\\n", 0u, 0u);
    return 0;
}
`, tryThis: ['Try `[%5.0d]` with zero.'] },
            { t: 'example', id: 'format-specifiers/precision-8', edge: true, title: '%.5d vs %05d on a negative', explain: 'Precision counts **digits only**, so `%.5d` of -42 gives five digits plus the sign: `-00042` (6 characters). Width counts everything, so `%05d` gives 5 characters in total: `-0042`. Combining them, `%7.5d` pads the 6-character result with one space.',
              code: `#include <stdio.h>

int main(void)
{
    int n = -42;

    printf("%%.5d  -> [%.5d]\\n", n);
    printf("%%05d  -> [%05d]\\n", n);
    printf("%%7.5d -> [%7.5d]\\n", n);
    return 0;
}
`, tryThis: ['Repeat with `42` instead of `-42`.'] },
          ],
        },
        {
          slug: 'star',
          name: '%*d / %.*f',
          summary: 'A `*` takes the width or precision from an extra `int` argument.',
          facts: [['Works with', 'width and precision'], ['printf', '%*d, %.*f, %*.*f'], ['scanf', '%*d skips a value'], ['Example output', '    42']],
          body: [
            { t: 'p', text: 'Writing `*` instead of a number means "take it from the argument list". The `int` for the width (or precision) comes **before** the value itself. A negative width acts like the `-` flag.' },
            { t: 'p', text: 'Inside printf: when the format scanner meets `*`, it fetches the next argument as an `int` right then, before the value it belongs to ([[varargs]]). That is why the order is width, precision, value. A negative width becomes the `-` flag plus the positive width; a negative precision counts as no precision.' },
            { t: 'p', text: 'In `scanf`, `*` means something different: read the value but throw it away, as in `scanf("%*d %d", &b)`. The input is consumed and converted as usual, but no pointer is taken from the arguments, nothing is stored, and the conversion is not counted in the return value.' },
            { t: 'table', head: ['Format', 'Arguments', 'Output'], rows: [
              ['`%*d`', '`6, 42`', '`    42`'],
              ['`%-*d`', '`6, 42`', '`42    `'],
              ['`%*d`', '`-6, 42`', '`42    `'],
              ['`%.*f`', '`3, 3.14159`', '`3.142`'],
              ['`%*.*f`', '`8, 2, 3.14159`', '`    3.14`'],
              ['`%.*s`', '`4, "abcdefgh"`', '`abcd`'],
            ] },
            { t: 'note', tone: 'warn', title: 'The star wants an int', text: 'The width argument must be an `int`. Passing `strlen(s)` (a `size_t`) gives a warning; cast it: `printf("%*s", (int)strlen(s), s)`. And keep the order: width first, then the value.' },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Auto-sized columns', text: 'Measure the longest name first, then pad every row to that width.' },
              { icon: 'Settings', title: 'User-chosen decimals', text: 'A `--precision` option that feeds `%.*f`.' },
            ] },
            { t: 'example', id: 'format-specifiers/star-6', title: 'Column width chosen at run time', explain: 'The width is computed from the data and passed with `*`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *names[3] = { "Al", "Bernadette", "Chen" };
    int scores[3] = { 88, 92, 75 };
    int w = 0;

    for (int i = 0; i < 3; i++) {
        int len = (int)strlen(names[i]);
        if (len > w) w = len;
    }

    for (int i = 0; i < 3; i++) {
        printf("%-*s | %3d\\n", w, names[i], scores[i]);
    }
    for (int digits = 0; digits <= 3; digits++) {
        printf("pi to %d places: %.*f\\n", digits, digits, 3.14159265);
    }
    return 0;
}
`, tryThis: ['Add a longer name and watch the column grow.'] },
            { t: 'example', id: 'format-specifiers/star-7', edge: true, title: 'A negative star', explain: 'A negative `*` width works like the `-` flag. A negative `*` precision has another meaning: it counts as **no precision given**. So `%.*f` with -1 falls back to the default 6 decimals, and `%.*s` with -1 prints the whole string.',
              code: `#include <stdio.h>

int main(void)
{
    double pi = 3.14159265;
    const char *s = "abcdef";
    int good = 2, bad = -1;

    printf("[%.*f] [%.*f]\\n", good, pi, bad, pi);
    printf("[%.*s] [%.*s]\\n", good, s, bad, s);
    printf("[%*d] [%*d]\\n", 5, 42, -5, 42);
    return 0;
}
`, tryThis: ['Set `good` to `0` and predict both lines.'] },
            { t: 'example', id: 'format-specifiers/star-8', edge: true, title: 'Skipping a CSV field with %*', explain: 'In `scanf`, `*` means "read but do not store". `%*[^,]` swallows the name up to the comma, then `%d` and `%15s` fill the two variables. The return value counts only **stored** values, so it is 2, not 3.',
              code: `#include <stdio.h>

int main(void)
{
    int age = 0;
    char city[16] = "";
    int r = scanf("%*[^,],%d,%15s", &age, city);

    printf("scanf returned %d\\n", r);
    printf("age = %d, city = %s\\n", age, city);
    return 0;
}
`, stdin: 'Ada,36,London', tryThis: ['Change the input to `Ada,,London` and predict `r`.'] },
          ],
        },
      ],
    },
  ],
};
