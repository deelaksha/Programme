import type { Lesson } from '../lessons';
import { stdintAssessment } from '../assessments/stdint';

export const lesson: Lesson = {
    id: 'stdint',
    group: 'Characters & integers',
    title: 'Exact-width types and size_t',
    icon: 'Ruler',
    color: '#2f9e44',
    tagline: 'When you need an integer that is exactly 8, 16, 32 or 64 bits everywhere.',
    minutes: 12,
    keyPoints: ["`<stdint.h>` types like `int32_t` have the same size on every system.", "Use them where the layout is fixed by someone else: files, network data, hardware registers.", "They are typedefs: on 64-bit Linux `int64_t` is `long`, on Windows `long long`.", "Print and read them portably with `<inttypes.h>` macros such as `PRIu32` and `SCNu16`.", "`size_t` is the unsigned type of sizes; it is as wide as an address and printed with `%zu`."],
    blocks: [
      { t: 'p', text: 'The basic integer types have only **minimum** sizes: `int` is at least 16 bits, `long` at least 32 ([[size-and-range]]). On 64-bit Linux `long` is 8 bytes, on 64-bit Windows it is 4 ([[type:long]]). `<stdint.h>` adds types whose size is part of their name, for the places where the size must not change.' },
      { t: 'h', slug: 'why-exact-width-types-exist', text: 'Why exact-width types exist', id: 'exact-width-types' },
      { t: 'p', text: "Inside one program a varying `int` size rarely matters. It matters as soon as data **leaves** the program. A BMP file says \"bytes 2 to 5 hold the file size\". An IPv4 header says \"bytes 16 to 19 hold the destination address\". A microcontroller manual says \"the timer control register is 32 bits at address 0x40000000\". Those layouts are fixed by someone else. If you read 4 bytes into a type that is 8 bytes on one machine, you read the wrong bytes." },
      { t: 'p', text: "C99 added `<stdint.h>` ([[hdr:stdint-h]]) to solve this. `intN_t` is a signed type of **exactly** N bits, using [[twos-complement]] with no unused (padding) bits. `uintN_t` is the unsigned type of exactly N bits ([[unsigned-representation]]). Their ranges follow directly from N:" },
      { t: 'table', head: ['Signed', 'Unsigned', 'Bits', 'Signed range', 'Unsigned range'], rows: [
        ['`int8_t`', '`uint8_t`', '8', '−128 to 127', '0 to 255'],
        ['`int16_t`', '`uint16_t`', '16', '−32,768 to 32,767', '0 to 65,535'],
        ['`int32_t`', '`uint32_t`', '32', 'about ±2.1 × 10⁹', '0 to 4,294,967,295'],
        ['`int64_t`', '`uint64_t`', '64', 'about ±9.22 × 10¹⁸', '0 to 18,446,744,073,709,551,615'],
      ] },
      { t: 'p', text: "Strictly, the exact-width types are optional: a machine with, say, 9-bit bytes would not have `int8_t`. Two other families always exist: `int_leastN_t` (the smallest type with **at least** N bits) and `int_fastN_t` (the type with at least N bits that the system considers fastest). Every mainstream processor has 8-, 16-, 32- and 64-bit types, so in practice you use the exact ones for data layouts and plain `int` for everyday arithmetic." },
      { t: 'h', slug: 'how-stdint-h-defines-them', text: 'How <stdint.h> defines them' },
      { t: 'p', text: "The exact-width types are not new built-in types. They are **typedefs**: new names for existing types ([[kw:typedef]]). The C library picks, for each target, the built-in type that has the right size. This is what glibc on x86-64 Linux actually contains:" },
      { t: 'code', code: `/* /usr/include/x86_64-linux-gnu/bits/types.h */
typedef signed char        __int8_t;
typedef unsigned char      __uint8_t;
typedef signed short int   __int16_t;
typedef signed int         __int32_t;
#if __WORDSIZE == 64
typedef signed long int    __int64_t;     /* 64-bit Linux: long        */
#else
typedef signed long long int __int64_t;   /* 32-bit Linux: long long   */
#endif

/* /usr/include/x86_64-linux-gnu/bits/stdint-intn.h */
typedef __int8_t  int8_t;
typedef __int16_t int16_t;
typedef __int32_t int32_t;
typedef __int64_t int64_t;`, caption: 'Abridged from glibc 2.39. The unsigned ones follow the same pattern.' },
      { t: 'p', text: "Two consequences. First, an exact-width type behaves exactly like the type behind it: `uint8_t` **is** `unsigned char`, so it is promoted to `int` in arithmetic ([[integer-promotion]]). Second, `int64_t` is `long` on 64-bit Linux but `long long` on 32-bit Linux and on Windows, so no single `printf` specifier is right everywhere. The fix is the `PRId64`-style macros ([[printf-exact-width]]). The example below asks the compiler which type each name really is, using `_Generic` (a C11 feature that picks a value by type, [[kw:generic]])." },
      { t: 'example', id: 'stdint-10', title: 'What is int64_t really?', explain: "On gcc / x86-64 Linux: `int8_t` is `signed char`, `uint16_t` is `unsigned short`, `int32_t` is `int`, `int64_t` and `uint64_t` are `long` and `unsigned long`, and `size_t` is `unsigned long`. `int_fast16_t` is a full 8-byte `long`, because glibc chose 64-bit registers as the fast choice.",
        code: `#include <stdio.h>
#include <stdint.h>

#define TYPE_NAME(x) _Generic((x),                                  \\
    signed char: "signed char",   unsigned char: "unsigned char",   \\
    short: "short",               unsigned short: "unsigned short", \\
    int: "int",                   unsigned int: "unsigned int",     \\
    long: "long",                 unsigned long: "unsigned long",   \\
    long long: "long long",       unsigned long long: "unsigned long long", \\
    default: "something else")

int main(void)
{
    printf("int8_t       is %s\\n", TYPE_NAME((int8_t)0));
    printf("uint16_t     is %s\\n", TYPE_NAME((uint16_t)0));
    printf("int32_t      is %s\\n", TYPE_NAME((int32_t)0));
    printf("int64_t      is %s\\n", TYPE_NAME((int64_t)0));
    printf("uint64_t     is %s\\n", TYPE_NAME((uint64_t)0));
    printf("int_fast16_t is %s (%zu bytes)\\n", TYPE_NAME((int_fast16_t)0), sizeof(int_fast16_t));
    printf("size_t       is %s\\n", TYPE_NAME(sizeof(int)));
    return 0;
}
` },
      { t: 'h', slug: 'the-rest-of-stdint-h', text: 'The rest of <stdint.h>' },
      { t: 'table', head: ['Type', 'Meaning', 'gcc / x86-64 Linux', 'printf'], rows: [
        ['`int_leastN_t`', 'Smallest type with **at least** N bits', 'same as `intN_t`', '`PRIdLEASTN`'],
        ['`int_fastN_t`', 'Fastest type with at least N bits', '8: `signed char`; 16, 32, 64: `long`', '`PRIdFASTN`'],
        ['`intmax_t` / `uintmax_t`', 'Widest integer the system has', '`long`', '`%jd` / `%ju`'],
        ['`intptr_t` / `uintptr_t`', 'Integer big enough to hold an address', '`long`', '`PRIdPTR`'],
        ['`ptrdiff_t`', 'Difference between two addresses (`<stddef.h>`)', '`long`', '`%td`'],
      ] },
      { t: 'p', text: 'Each type has `_MIN` / `_MAX` macros (`INT8_MIN`, `UINT16_MAX`, `INTMAX_MAX`, …), defined in `<stdint.h>` alongside the types.' },
      { t: 'example', id: 'stdint-14', title: 'Limits of exact-width types', explain: 'Every type comes with `_MIN` / `_MAX` macros. On x86-64 Linux `int_least16_t` is 2 bytes but `int_fast16_t` is 8.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    printf("INT8   : %d .. %d\\n", INT8_MIN, INT8_MAX);
    printf("UINT16 : 0 .. %d\\n", UINT16_MAX);
    printf("INT32  : %" PRId32 " .. %" PRId32 "\\n", INT32_MIN, INT32_MAX);
    printf("UINT64 : 0 .. %" PRIu64 "\\n", UINT64_MAX);
    printf("sizeof(int_least16_t) = %zu\\n", sizeof(int_least16_t));
    printf("sizeof(int_fast16_t)  = %zu\\n", sizeof(int_fast16_t));
    printf("INTMAX_MAX = %jd\\n", INTMAX_MAX);
    return 0;
}
` },
      { t: 'h', slug: 'printing-exact-width-integers', text: "Printing exact-width integers", id: 'printf-exact-width' },
      { t: 'p', text: "Because `int64_t` is `long` here and `long long` elsewhere, `%ld` is wrong somewhere ([[fmt:ld-lld]]). `<inttypes.h>` ([[hdr:inttypes-h]]) solves it with **string macros**: `PRId64` expands to `\"ld\"` on 64-bit Linux and to `\"lld\"` on Windows. Two string literals written next to each other are joined by the compiler ([[esc:string-concat]]), so `\"%\" PRId64` becomes `\"%ld\"` before `printf` ever runs." },
      { t: 'list', items: [
        '`PRI` + conversion + size for `printf`: `PRId32`, `PRIu8`, `PRIx64` (hex), `PRIX16` (upper-case hex).',
        '`SCN` + conversion + size for `scanf`: `SCNu16` is `"hu"`, `SCNu8` is `"hhu"`, so `scanf` writes exactly 2 or 1 byte(s).',
        'For the small types `PRIu8` and `PRIu16` are just `"u"`: the value is promoted to `int` when passed to `printf` anyway.',
      ] },
      { t: 'example', id: 'stdint-18', title: 'Fixed-width integers', explain: '`"%" PRIu64` becomes the right specifier (`%lu` or `%llu`) for whatever system compiles it.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t  byte   = 200;
    int16_t  small  = -30000;
    uint32_t ip     = 3232235777u;   // 192.168.1.1
    int64_t  big    = INT64_MAX;

    printf("uint8_t  : %" PRIu8  " (%zu byte)\\n",  byte,  sizeof byte);
    printf("int16_t  : %" PRId16 " (%zu bytes)\\n", small, sizeof small);
    printf("uint32_t : %" PRIu32 " (%zu bytes)\\n", ip,    sizeof ip);
    printf("int64_t  : %" PRId64 " (%zu bytes)\\n", big,   sizeof big);

    printf("\\nIP bytes: %u.%u.%u.%u\\n",
           (ip >> 24) & 0xFF, (ip >> 16) & 0xFF, (ip >> 8) & 0xFF, ip & 0xFF);
    return 0;
}
`, tryThis: ['Change ip to 167772161u. Which address is that?'] },
      { t: 'example', id: 'stdint-19', title: 'Reading a port number with SCNu16', explain: "`\"%\" SCNu16` becomes `\"%hu\"`, so `scanf` stores exactly 2 bytes into the `uint16_t`. 8080 is `0x1F90`; a network packet sends the high byte first (big-endian, see [[endianness]]).", stdin: '8080',
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint16_t port;
    if (scanf("%" SCNu16, &port) != 1)
        return 1;

    printf("port %" PRIu16 " = 0x%04" PRIX16 "\\n", port, port);
    printf("bytes on the wire: %02X %02X\\n",
           (unsigned)(port >> 8), (unsigned)(port & 0xFF));
    return 0;
}
`, tryThis: ['Type `443` and `65535`.', 'Type `22` (ssh): which byte is zero?'] },
      { t: 'h', slug: 'int8-t-and-uint8-t', text: "int8_t and uint8_t" },
      { t: 'typecard', name: "int8_t / uint8_t", kind: "int", bytes: 1, range: "-128..127 / 0..255", printf: "\"%\" PRId8 / \"%\" PRIu8", literal: "(uint8_t)200", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 8 bits. `uint8_t` is the clearest way to say **byte** in modern C. On gcc it is a typedef for `unsigned char` (and `int8_t` for `signed char`), so all arithmetic on it happens in `int` ([[integer-promotion]])." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Image pixels, binary file contents, network bytes, microcontroller I/O." },
      { t: 'example', id: 'stdint-24', title: "Brightening pixels safely", explain: "Adding 50 to 250 would wrap to 44, so image code **saturates** at 255 instead.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t pixels[] = { 10, 120, 250 };

    for (int i = 0; i < 3; i++) {
        unsigned v   = pixels[i] + 50u;
        uint8_t  out = v > UINT8_MAX ? UINT8_MAX : (uint8_t)v;
        printf("%3" PRIu8 " -> %3" PRIu8 "\\n", pixels[i], out);
    }
    int8_t freezer = -18;
    printf("int8_t freezer temperature: %" PRId8 " C\\n", freezer);
    return 0;
}
` },
      { t: 'example', id: 'stdint-25', edge: true, title: "The average of two bytes", explain: "In `(a + b) / 2` both `uint8_t`s are promoted to `int`, so 300 / 2 = **150** is correct. Storing the sum in a `uint8_t` first wraps it to 44, and halving that gives **22**. Keep intermediate results in `int`.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t a = 200, b = 100;

    uint8_t avg_ok = (a + b) / 2;        // sum computed as int: 300
    uint8_t sum    = a + b;              // 300 wraps to 44
    uint8_t avg_bad = sum / 2;

    printf("(a + b) / 2  = %" PRIu8 "\\n", avg_ok);
    printf("sum stored   = %" PRIu8 "\\n", sum);
    printf("sum / 2      = %" PRIu8 "\\n", avg_bad);
    return 0;
}
` },
      { t: 'example', id: 'stdint-26', edge: true, title: "Negating -128", explain: "`-x` is computed as an `int`, so it really is **128**. But 128 does not fit in an `int8_t`, so storing it back gives **-128** again (gcc wraps the conversion). The most negative value has no positive partner in [[twos-complement]].",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int8_t x = INT8_MIN;                 // -128
    int    as_int = -x;                  // promoted: 128
    int8_t back   = (int8_t)-x;          // 128 does not fit in 8 bits

    printf("x      = %" PRId8 "\\n", x);
    printf("-x     = %d\\n", as_int);
    printf("stored = %" PRId8 "\\n", back);
    return 0;
}
` },
      { t: 'h', slug: 'int16-t-and-uint16-t', text: "int16_t and uint16_t" },
      { t: 'typecard', name: "int16_t / uint16_t", kind: "int", bytes: 2, range: "-32,768..32,767 / 0..65,535", printf: "\"%\" PRId16 / \"%\" PRIu16", literal: "(int16_t)-1024", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 16 bits, on every compiler and chip." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Sensor chips (accelerometers, analogue-to-digital converters), audio samples, many file and network fields." },
      { t: 'example', id: 'stdint-31', title: "Reading sensor values", explain: "A 12-bit converter gives 0 to 4095, stored in a `uint16_t`. An accelerometer gives signed readings in an `int16_t`.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint16_t adc   = 3071;       // 12-bit reading, 0..4095
    int16_t  accel = -1024;      // 2048 units = 1 g

    printf("ADC %" PRIu16 " -> %.2f V\\n", adc, adc * 3.3 / 4095);
    printf("accel %" PRId16 " -> %.2f g\\n", accel, accel / 2048.0);
    return 0;
}
` },
      { t: 'example', id: 'stdint-32', edge: true, title: "Port 8080 or 36895?", explain: "Network protocols send 16-bit values **big-endian**: high byte first. Rebuilding the value as `b[0] << 8 | b[1]` gives 8080. Reading the bytes in the wrong order (or copying them into a `uint16_t` on a little-endian x86 machine) gives **36895**. That is what `ntohs` fixes.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t b[2] = { 0x1F, 0x90 };       // port 8080 as sent on the wire

    uint16_t right = (uint16_t)(b[0] << 8 | b[1]);
    uint16_t wrong = (uint16_t)(b[1] << 8 | b[0]);

    printf("big-endian read    : %" PRIu16 "\\n", right);
    printf("bytes swapped read : %" PRIu16 "\\n", wrong);
    return 0;
}
` },
      { t: 'example', id: 'stdint-33', edge: true, title: "Widening -2", explain: "When a signed value widens it is **sign-extended**: -2 as an `int16_t` (0xFFFE) becomes 0xFFFFFFFE in 32 bits, which as `uint32_t` is **4294967294**, not 65534. To get 65534 you must go through `uint16_t` first.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int16_t  s = -2;
    uint32_t direct  = (uint32_t)s;              // sign-extended first
    uint32_t via_u16 = (uint16_t)s;              // 0xFFFE, then zero-extended

    printf("(uint32_t)s           = %" PRIu32 "\\n", direct);
    printf("(uint32_t)(uint16_t)s = %" PRIu32 "\\n", via_u16);
    return 0;
}
` },
      { t: 'h', slug: 'int32-t-and-uint32-t', text: "int32_t and uint32_t" },
      { t: 'typecard', name: "int32_t / uint32_t", kind: "int", bytes: 4, range: "about ±2.1 × 10⁹ / 0..4.29 × 10⁹", printf: "\"%\" PRId32 / \"%\" PRIu32", literal: "UINT32_C(42)", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 32 bits. Use these instead of `int`/`unsigned` when the size is part of a format or protocol." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "IPv4 addresses, colours with alpha (RGBA), checksums (CRC32), millisecond timers in embedded systems." },
      { t: 'example', id: 'stdint-38', title: "The 49.7-day bug", explain: "A `uint32_t` millisecond counter wraps after about 49.7 days. Windows 95 famously crashed after exactly that long.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t max_ms = UINT32_MAX;
    printf("uint32 ms timer wraps after %.1f days\\n", max_ms / 1000.0 / 60 / 60 / 24);

    int32_t balance = -2500;
    printf("int32_t account balance: %" PRId32 "\\n", balance);
    return 0;
}
` },
      { t: 'example', id: 'stdint-39', edge: true, title: "A timer that wraps around", explain: "The millisecond counter wrapped past `UINT32_MAX` between the two readings, so `now` is smaller than `start`. Unsigned subtraction wraps too ([[unsigned-wraparound]]), and the two wraps cancel: `now - start` is still the correct **16 ms**. Code that compares `now > start` instead breaks after 49.7 days.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t start = UINT32_MAX - 10;    // just before the counter wraps
    uint32_t now   = 5;                  // just after it wrapped

    printf("now > start ? %s\\n", now > start ? "yes" : "no");
    printf("elapsed = %" PRIu32 " ms\\n", now - start);
    return 0;
}
` },
      { t: 'example', id: 'stdint-40', edge: true, title: "abs() of the most negative int32_t", explain: "`INT32_MIN` is -2,147,483,648, but `INT32_MAX` is only 2,147,483,647, so `abs(INT32_MIN)` ([[fn:abs-llabs]]) has no `int32_t` answer: it is undefined behaviour. Safe code checks for that one value, or computes the magnitude as an unsigned number.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int32_t m = INT32_MIN;

    if (m == INT32_MIN)
        printf("abs(%" PRId32 ") does not fit in int32_t\\n", m);

    uint32_t magnitude = 0u - (uint32_t)m;   // unsigned maths is well defined
    printf("magnitude = %" PRIu32 "\\n", magnitude);
    return 0;
}
` },
      { t: 'h', slug: 'int64-t-and-uint64-t', text: "int64_t and uint64_t" },
      { t: 'typecard', name: "int64_t / uint64_t", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸ / 0..1.84 × 10¹⁹", printf: "\"%\" PRId64 / \"%\" PRIu64", literal: "INT64_C(42)", header: "<stdint.h>, <inttypes.h>" },
      { t: 'p', text: "Exactly 64 bits: the portable choice for very large integers, even on Windows where `long` is 32-bit." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Timestamps in milliseconds, file sizes, database ids, money totals in cents." },
      { t: 'example', id: 'stdint-45', title: "Millisecond timestamps", explain: "1 January 2026 in milliseconds since 1970 needs 64 bits.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t ms = 1767225600000;              // 1 Jan 2026, 00:00 UTC
    printf("%" PRId64 " ms = %" PRId64 " days since 1970\\n", ms, ms / 86400000);
    printf("UINT64_MAX = %" PRIu64 "\\n", UINT64_MAX);
    return 0;
}
` },
      { t: 'example', id: 'stdint-46', edge: true, title: "What does PRId64 contain?", explain: "`PRId64` is just a string literal that gets glued into your format. On 64-bit Linux `int64_t` is `long`, so it is `\"ld\"`; on Windows and 32-bit systems it is `\"lld\"`. Hard-coding `%ld` works here but breaks there, which is why the macro exists.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t big = INT64_MAX;

    printf("PRId64 = \\"%s\\"\\n", PRId64);
    printf("PRIu64 = \\"%s\\"\\n", PRIu64);
    printf("big    = %" PRId64 "\\n", big);
    return 0;
}
` },
      { t: 'example', id: 'stdint-47', edge: true, title: "Averaging two huge timestamps", explain: "`(a + b) / 2` adds first, and the sum is bigger than `INT64_MAX`: [[signed-overflow]], undefined behaviour. `a + (b - a) / 2` never leaves the range and gives the right midpoint. A famous binary-search bug in Java's library was exactly this.",
        code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int64_t a = 6000000000000000000;
    int64_t b = 8000000000000000000;
    int64_t sum;

    printf("a + b overflows? %s\\n", __builtin_add_overflow(a, b, &sum) ? "yes" : "no");
    printf("a + (b - a) / 2 = %" PRId64 "\\n", a + (b - a) / 2);
    return 0;
}
` },
      { t: 'h', slug: 'size-t-the-type-of-sizes', text: 'size_t: the type of sizes', id: 'size-t' },
      { t: 'p', text: "`size_t` is the unsigned integer type of the result of [[sizeof]]. It is defined in `<stddef.h>` ([[hdr:stddef-h]]) and also by `<stdio.h>`, `<string.h>` and `<stdlib.h>`, because so many library functions use it: `strlen` returns one, `malloc`, `memcpy` and `fgets`-style functions take one." },
      { t: 'p', text: "**Why its size matches the address size.** `size_t` must be able to hold the size of the largest object a program could have, and an object can, in principle, fill the whole address space ([[memory-addresses]]). On x86-64 addresses are 64 bits, so `size_t` is 64 bits: on gcc / x86-64 Linux it is `unsigned long` (the compiler predefines `__SIZE_TYPE__` as `long unsigned int`). On a 32-bit system it is a 32-bit `unsigned int`. An `unsigned int` used for sizes on a 64-bit machine would cap every object at 4 GB." },
      { t: 'p', text: "**Why unsigned.** A size is never negative, and dropping the sign bit doubles the range. That mattered on 16-bit machines: a signed 16-bit size would have capped objects at 32 KB instead of 64 KB. The price is every unsigned trap: `len - 1` with `len == 0` wraps to `SIZE_MAX` ([[unsigned-wraparound]]), and comparing a `size_t` with a negative `int` converts the `int` ([[signed-unsigned-compare]]). POSIX adds the signed `ssize_t` for functions that return either a size or −1." },
      { t: 'p', text: "Print and read it with `%zu` ([[fmt:zu]]); its largest value is `SIZE_MAX` from `<stdint.h>`." },
      { t: 'example', id: 'stdint-53', title: 'size_t in practice', explain: 'Use `size_t` for sizes, lengths and counts of elements.',
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int    scores[] = {90, 75, 88, 62, 99};
    size_t count    = sizeof scores / sizeof scores[0];
    size_t len      = strlen("data types");

    printf("array bytes   : %zu\\n", sizeof scores);
    printf("element count : %zu\\n", count);
    printf("string length : %zu\\n", len);
    printf("sizeof(size_t): %zu\\n", sizeof(size_t));
    return 0;
}
` },
      { t: 'example', id: 'stdint-54', title: 'How many bytes for n ints?', explain: "1,000,000 ints of 4 bytes need 4,000,000 bytes. Size calculations like `n * sizeof(int)` are done in `size_t` and wrap silently if `n` is huge, which is a classic source of too-small memory allocations. `__builtin_mul_overflow` (gcc/clang) does the multiplication and reports the wrap.", stdin: '1000000',
        code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    size_t n;
    if (scanf("%zu", &n) != 1)
        return 1;

    size_t bytes;
    if (__builtin_mul_overflow(n, sizeof(int), &bytes))
        printf("%zu ints would need more than SIZE_MAX bytes\\n", n);
    else
        printf("%zu ints need %zu bytes\\n", n, bytes);

    printf("SIZE_MAX       = %zu\\n", SIZE_MAX);
    printf("sizeof(size_t) = %zu\\n", sizeof(size_t));
    return 0;
}
`, tryThis: ['Type `4611686018427387903` (2^62 − 1): the result just fits.', 'Type `4611686018427387904` (2^62): times 4 is 2^64, which wraps to 0.'] },
      { t: 'example', id: 'stdint-55', edge: true, title: 'Which string is longer?', explain: "`strlen` returns `size_t`, so `strlen(a) - strlen(b)` is unsigned: 3 − 5 wraps to **18446744073709551614**, which is greater than 0. The first test wrongly says \"cat\" is longer. Compare the two lengths directly instead of subtracting.",
        code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *a = "cat";
    const char *b = "horse";

    printf("strlen(a) - strlen(b) = %zu\\n", strlen(a) - strlen(b));
    if (strlen(a) - strlen(b) > 0)
        printf("subtracting says: a is longer?!\\n");

    if (strlen(a) > strlen(b))
        printf("comparing says  : a is longer\\n");
    else
        printf("comparing says  : a is not longer\\n");
    return 0;
}
` },
      ...stdintAssessment,
      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'sub', text: 'One packet, byte by byte: 0x81 0x00 becomes 0x8100', id: 'vlan-packet' },
      { t: 'p', text: 'This puts the Memory lesson to work: hexadecimal, shifts, OR and byte order ([[endianness]]). A network sends the bytes of a 16-bit field **high byte first** (big-endian, *network byte order*). Your x86-64 machine stores a `uint16_t` **low byte first** (*host byte order*). So the field is rebuilt from its bytes with shifts and OR, which gives the same answer on every machine, instead of copying the bytes into a `uint16_t`.' },
      { t: 'example', id: 'stdint-vlan', title: 'Reading a VLAN tag from the bytes of an Ethernet frame', explain: 'The bytes `0x81 0x00` mean *a VLAN tag follows* (the TPID 0x8100). `frame[0] << 8` moves 0x81 into the high byte (it is promoted to `int` first, so nothing is lost), and `| frame[1]` fills the low byte. The VLAN id is the low 12 bits of the next field, 0x0064 = 100. The last line shows the trap: `memcpy` keeps the bytes in memory order, and a little-endian host reads them as **0x0081**.',
        code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    /* Bytes 12 to 17 of an Ethernet frame that carries a VLAN tag, exactly as they arrive */
    const uint8_t frame[] = { 0x81, 0x00, 0x00, 0x64, 0x08, 0x00 };

    /* Network byte order is big-endian: the FIRST byte is the HIGH byte. */
    uint16_t tpid = (uint16_t)((frame[0] << 8) | frame[1]);   /* 0x8100 means: a VLAN tag follows */
    uint16_t tci  = (uint16_t)((frame[2] << 8) | frame[3]);
    uint16_t vlan = tci & 0x0FFF;                               /* the low 12 bits are the VLAN id */
    uint16_t type = (uint16_t)((frame[4] << 8) | frame[5]);   /* 0x0800 is IPv4 */

    printf("bytes %02X %02X\\n", (unsigned)frame[0], (unsigned)frame[1]);
    printf("(0x%02X << 8) = 0x%04X\\n", (unsigned)frame[0], (unsigned)(frame[0] << 8));
    printf("0x%04X | 0x%02X  = 0x%04X\\n", (unsigned)(frame[0] << 8), (unsigned)frame[1], (unsigned)tpid);
    printf("VLAN id %u, then EtherType 0x%04X (IPv4)\\n", (unsigned)vlan, (unsigned)type);

    /* The wrong way: copying the two bytes into a uint16_t uses the HOST's byte order. */
    uint16_t raw;
    memcpy(&raw, frame, sizeof raw);
    printf("memcpy on this little-endian host gives 0x%04X, not 0x8100\\n", (unsigned)raw);
    return 0;
}
`, tryThis: ['Change the VLAN bytes to `0x0F, 0xFF`: the id is 4095, the largest a 12-bit field holds.', 'Use `ntohs(raw)` from `<arpa/inet.h>` on the memcpy result: it swaps the bytes on a little-endian host and gives 0x8100.'] },
      { t: 'uses', items: [{"icon": "FileImage", "title": "File formats", "text": "BMP, PNG and ZIP files have headers with fields of exact sizes, such as a 4-byte file size. `uint32_t` matches them exactly."}, {"icon": "Network", "title": "Network packets", "text": "An IPv4 header has 8-, 16- and 32-bit fields. Routers and operating systems read them with `uint8_t`, `uint16_t` and `uint32_t`."}, {"icon": "Cpu", "title": "Hardware registers", "text": "A microcontroller's 32-bit control register is accessed through a `volatile uint32_t`."}] },
      { t: 'example', id: 'stdint-58', title: "Reading a BMP image header", explain: "These are the first 14 bytes of a real 512×512 BMP file. The file stores numbers in little-endian order (lowest byte first), so we rebuild each `uint32_t` from its bytes.",
        code: `#include <stdio.h>
#include <stdint.h>

uint32_t read_u32(const uint8_t *p)        // little-endian: p[0] is the lowest byte
{
    return (uint32_t)p[0] | (uint32_t)p[1] << 8 | (uint32_t)p[2] << 16 | (uint32_t)p[3] << 24;
}

int main(void)
{
    const uint8_t header[14] = { 'B', 'M', 0x36, 0x00, 0x0C, 0x00, 0x00, 0x00,
                                 0x00, 0x00, 0x36, 0x00, 0x00, 0x00 };

    printf("signature   : %c%c\\n", header[0], header[1]);
    printf("file size   : %u bytes\\n", read_u32(&header[2]));
    printf("pixels from : byte %u\\n", read_u32(&header[10]));
    printf("check: 512 * 512 * 3 + 54 = %d\\n", 512 * 512 * 3 + 54);
    return 0;
}
` },
    ],
  };
