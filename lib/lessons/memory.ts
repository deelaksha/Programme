import type { Lesson } from '../lessons';
import { memoryAssessment } from '../assessments/memory';

export const lesson: Lesson = {
  id: 'memory',
  group: 'Data representation',
  title: 'Bits, bytes and memory',
  icon: 'MemoryStick',
  color: '#1098ad',
  tagline: 'How every value becomes bits in numbered bytes: converting between bases, bitwise operators and real bit tricks, and why byte order matters on real hardware, files and networks.',
  minutes: 50,
  keyPoints: [
    'A **bit** is one 0-or-1 switch. A **byte** is 8 bits. N bits give 2^N different patterns (8 bits: 256, 16 bits: 65,536, 32 bits: about 4.3 billion).',
    'A number system is a set of digits plus place values. Base 10 uses powers of 10; base 2 (binary) uses powers of 2; base 16 (hex) powers of 16.',
    'Converting: binary to decimal, add the place values of the 1s; decimal to binary or hex, divide by 2 or 16 and read the remainders bottom-up; binary to hex, group 4 bits from the right; binary to octal, group 3 bits (`chmod 755` = `111 101 101`).',
    'One hex digit is exactly 4 bits, so one byte is exactly 2 hex digits. Know the common values by sight: `0xFF` = 255, `0x7FFFFFFF` = `INT_MAX`, `0xFFFFFFFF` = `UINT_MAX`, 2^10 = 1 KiB, 2^32 = 4 GiB.',
    'In C the base is only a matter of text: literals `0x1F4`, `0764`, `0b111110100` are the same value; `%x`/`%o` print hex and octal; `%i` and `strtol(s, NULL, 0)` read any prefix.',
    'Bitwise operators `&` `|` `^` `~` `<<` `>>` work on every bit at once; on x86-64 gcc typically compiles each one to a single instruction. For unsigned values `x << n` is x × 2^n and `x >> n` is x / 2^n. Use unsigned types and `1u << n`; never shift by the width or more.',
    '`&&` `||` `!` give 0 or 1 and stop early; `&` `|` `~` work bit by bit. `==` binds tighter than `&`, so write `(flags & MASK) == MASK`.',
    'Bits as switches: test with `x & m`, set with `x |= m`, clear with `x &= ~m`, toggle with `x ^= m`. Used in GPIO registers, file permissions, TCP flags, subnet masks, RGB565 pixels, checksums and alignment `(x + 7) & ~7`.',
    'Memory is a long row of numbered bytes; a variable occupies consecutive bytes and `&x` is the address of the first one. **Little-endian** (x86-64, ARM, RISC-V, ESP32, AVR) stores the least significant byte first; **big-endian** (network protocols, PNG, IBM z) the most significant.',
    'Byte order only matters when bytes leave a variable: files, packets, hardware buffers. Decode them with shifts or `ntohl`/`ntohs`, copy with `memcpy`, and never read through `*(int *)bytes` or send raw structs.',
  ],
  blocks: [
    { t: 'p', text: 'Every value in a C program, whether a letter, a whole number or a decimal, ends up as a pattern of bits in memory. This lesson builds the vocabulary that C types rest on: bits and bytes, binary and hexadecimal, how memory is numbered, and in which order the bytes of a bigger value are laid out. Each idea is tied to where you meet it for real: permission bits, network packets, image files, debuggers, Intel and ARM processors and microcontroller boards.' },

    { t: 'h', slug: 'bits-and-bytes', text: 'Bits and bytes', id: 'bits-bytes' },
    { t: 'sub', text: 'Why two states?' },
    { t: 'p', text: 'A computer is built from billions of tiny electronic switches (transistors). Each one is either conducting or not, and a wire is either near 0 volts or near the supply voltage. Telling two states apart is easy and reliable even when the voltage is a little noisy. Telling ten levels apart (for decimal digits) would be slow and error-prone, so hardware stores everything with two states, written **0** and **1**.' },
    { t: 'sub', text: 'A bit and a byte' },
    { t: 'p', text: 'One 0-or-1 value is a **bit** (binary digit). A single bit can only answer a yes/no question, so bits are grouped. A group of **8 bits is a byte**. The byte is the smallest unit memory can hand out: every variable in C occupies a whole number of bytes. (C calls the number of bits in a byte `CHAR_BIT`; it is 8 on every machine you are likely to use, see [[limits-h]].)' },
    { t: 'sub', text: 'N bits give 2^N patterns' },
    { t: 'p', text: 'Each extra bit doubles the number of patterns: every old pattern can be followed by a 0 or by a 1. One bit gives 2 patterns, two bits give 4 (00, 01, 10, 11), three bits give 8. In general **N bits give 2^N patterns**. That number decides how many different values a type can hold, which is why sizes matter so much in [[size-and-range]].' },
    { t: 'table', head: ['Bits', 'Patterns (2^N)', 'Where you meet it'], rows: [
      ['1', '2', 'a yes/no flag'],
      ['4', '16', 'one hexadecimal digit'],
      ['8', '256', 'one byte, e.g. `char`'],
      ['16', '65,536', '`short` on most machines'],
      ['32', '4,294,967,296', '`int` on most machines'],
      ['64', '18,446,744,073,709,551,616', '`long long`'],
    ] },
    { t: 'example', id: 'memory-9', title: 'How many patterns do N bits give?', stdin: '3',
      explain: 'The program doubles a counter once per bit, so 3 bits give 2 × 2 × 2 = 8 patterns. For 4 bits or fewer it also lists every pattern, counting upwards: notice that the rightmost bit flips every step and each bit to its left flips half as often.',
      code: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 63) {
        printf("Enter a number of bits from 1 to 63.\\n");
        return 1;
    }

    unsigned long long patterns = 1;
    for (int i = 0; i < n; i++)
        patterns *= 2;                       // each extra bit doubles the count
    printf("%d bits give %llu different patterns\\n", n, patterns);

    if (n <= 4) {                            // small enough to list them all
        for (unsigned long long v = 0; v < patterns; v++) {
            for (unsigned long long p = patterns / 2; p > 0; p /= 2)
                putchar(v / p % 2 ? '1' : '0');
            putchar(' ');
        }
        putchar('\\n');
    }
    return 0;
}
`, tryThis: ['Change the input to 1, 2 and 4 and compare the lists.', 'Try 8 (one byte), 16, 32 and 63. Each extra bit doubles the result.', 'Try 64. Why does the program refuse? (2^64 does not fit in a 64-bit unsigned long long: its largest value is 2^64 − 1.)'] },

    { t: 'h', slug: 'number-systems-and-place-value', text: 'Number systems and place value', id: 'number-systems' },
    { t: 'p', text: 'To read bit patterns as numbers you need one idea you already use every day: **place value**. In the decimal (base 10) number 4096, each digit is multiplied by the value of its place, and the places are powers of 10:' },
    { t: 'table', head: ['Place', '1000 (10³)', '100 (10²)', '10 (10¹)', '1 (10⁰)'], rows: [
      ['Digit', '4', '0', '9', '6'],
      ['Worth', '4000', '0', '90', '6'],
    ] },
    { t: 'p', text: '4000 + 0 + 90 + 6 = 4096. Base 10 has ten digits (0–9) because each place is worth ten of the place to its right: when a place goes past 9, it rolls back to 0 and carries 1 to the left.' },
    { t: 'p', text: 'Nothing about this is special to ten. A **base-b** system has b digits (0 to b − 1) and place values 1, b, b², b³, … from the right. Programmers use three bases besides decimal: **base 2** (binary, the hardware\'s own), **base 16** (hexadecimal, a compact way to write binary) and occasionally **base 8** (octal).' },
    { t: 'example', id: 'memory-15', title: 'Place value in any base', stdin: '4096 10',
      explain: 'The program finds the biggest place value that fits, then reads off one digit per place with `n / place % base`. In base 10 it prints `4096 in base 10 is 4096` and then `4 x 1000 + 0 x 100 + 9 x 10 + 6 x 1 = 4096`: the breakdown you do in your head without noticing.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int n, base;
    if (scanf("%u %u", &n, &base) != 2 || base < 2 || base > 16) {
        printf("Enter a number and a base from 2 to 16.\\n");
        return 1;
    }
    const char *digits = "0123456789ABCDEF";   // digit for 0..15

    unsigned int place = 1;                    // biggest place value <= n
    while (place <= n / base)
        place *= base;

    printf("%u in base %u is ", n, base);
    for (unsigned int p = place; p > 0; p /= base)
        putchar(digits[n / p % base]);         // the digit in this place
    putchar('\\n');

    for (unsigned int p = place; p > 0; p /= base) {
        printf("%c x %u", digits[n / p % base], p);
        if (p > 1)
            printf(" + ");
    }
    printf(" = %u\\n", n);
    return 0;
}
`, tryThis: ['Change the input to 13 2 (13 in binary).', 'Try 255 16 and 255 2. Both describe the same 8 bits.', 'Try 2026 8 (octal).'] },

    { t: 'h', slug: 'binary', text: 'Binary', id: 'binary' },
    { t: 'p', text: 'In **binary** (base 2) there are only two digits, 0 and 1, which map directly onto the two hardware states. The place values double from right to left: 1, 2, 4, 8, 16, 32, 64, 128 for the 8 bits of a byte.' },
    { t: 'sub', text: 'Counting' },
    { t: 'p', text: 'Counting works exactly like decimal, except a place rolls over after 1 instead of after 9: 0, 1, then the ones place rolls over and carries, giving 10 (two), 11 (three), 100 (four).' },
    { t: 'table', head: ['Decimal', '0', '1', '2', '3', '4', '5', '6', '7', '8'], rows: [
      ['Binary', '0', '1', '10', '11', '100', '101', '110', '111', '1000'],
    ] },
    { t: 'sub', text: 'Binary to decimal: add the place values' },
    { t: 'p', text: 'Write the place values over the bits and add those that sit over a 1. For `00101101`: 32 + 8 + 4 + 1 = **45**.' },
    { t: 'table', head: ['Place', '128', '64', '32', '16', '8', '4', '2', '1'], rows: [
      ['Bit', '0', '0', '1', '0', '1', '1', '0', '1'],
    ] },
    { t: 'sub', text: 'Decimal to binary: divide by 2 repeatedly' },
    { t: 'p', text: 'Divide by 2 and write down the remainder (0 or 1). Repeat with the quotient until it reaches 0. The remainders, read **from the last to the first**, are the bits. For 13: 13/2 = 6 r **1**, 6/2 = 3 r **0**, 3/2 = 1 r **1**, 1/2 = 0 r **1** → `1101`. Each division strips off the ones place, just as dividing by 10 strips off the last decimal digit.' },
    { t: 'p', text: 'Use the converter below: type a number in any base, watch the place-value breakdown, then step through the repeated division and the 4-bit grouping that leads to hexadecimal ([[hexadecimal]]).' },
    { t: 'visual', name: 'numberBases' },

    { t: 'h', slug: 'binary-in-practice', text: 'Binary in practice' },
    { t: 'example', id: 'memory-29', title: 'Decimal to binary, step by step', stdin: '13',
      explain: 'Each line is one division. The remainders are 1, 0, 1, 1 from top to bottom; read bottom-up they give `1101`. The last line computes the same bits by place value (8, 4, 2, 1) as a check.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int n;
    if (scanf("%u", &n) != 1)
        return 1;

    unsigned int q = n;
    do {
        printf("%10u / 2 = %10u   remainder %u\\n", q, q / 2, q % 2);
        q /= 2;
    } while (q > 0);
    printf("Read the remainders from the bottom up.\\n");

    unsigned int place = 1;                 // biggest power of 2 <= n
    while (place <= n / 2)
        place *= 2;
    printf("%u in binary = ", n);
    for (unsigned int p = place; p > 0; p /= 2)
        putchar(n / p % 2 ? '1' : '0');
    putchar('\\n');
    return 0;
}
`, tryThis: ['Try 255 and 256. Why does 256 need one more bit?', 'Try a power of two such as 64 or 1024: one 1 followed by zeros.', 'Try 0.'] },
    { t: 'example', id: 'memory-30', title: 'Binary to decimal, bit by bit', stdin: '101101',
      explain: 'The program reads one character at a time. For each bit it doubles the value so far (every earlier bit moves up one place) and adds the new bit. `101101` builds up as 1, 2, 5, 11, 22, 45.',
      code: `#include <stdio.h>

int main(void)
{
    int c;
    unsigned long long value = 0;

    while ((c = getchar()) == '0' || c == '1') {
        value = value * 2 + (c - '0');      // shift left one place, add the new bit
        printf("read %c -> value so far %llu\\n", c, value);
    }
    printf("result: %llu\\n", value);
    return 0;
}
`, tryThis: ['Type 11111111 (eight ones). You get 255, the largest byte value.', 'Type 100000000 (one followed by eight zeros) to get 256.', 'Add a 0 to the end of any input: the result doubles.'] },
    { t: 'note', tone: 'info', title: 'Why computers use binary', text: 'Besides matching the two-state hardware, binary makes arithmetic circuits tiny: adding two bits needs only a handful of transistors, and a 64-bit adder is 64 of those in a row passing carries along. C17 has no binary literal and no binary `printf` specifier; gcc accepts `0b1101` as an extension (standard since C23, see [[esc:binary-literal]]). Programmers write hexadecimal instead.' },

    { t: 'h', slug: 'hexadecimal', text: 'Hexadecimal', id: 'hexadecimal' },
    { t: 'p', text: 'Binary is exact but long: the number 2026 is `11111101010`, and a 32-bit value is 32 digits that are easy to miscount. **Hexadecimal** (base 16, "hex") fixes that. It needs 16 digits, so after 0–9 it uses the letters A–F for 10–15.' },
    { t: 'sub', text: 'One hex digit = 4 bits' },
    { t: 'p', text: '16 = 2⁴, so every hex digit stands for exactly one group of 4 bits, and **two hex digits are exactly one byte**. That makes conversion a lookup instead of arithmetic:' },
    { t: 'table', head: ['Hex', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'], rows: [
      ['Bits', '0000', '0001', '0010', '0011', '0100', '0101', '0110', '0111', '1000', '1001', '1010', '1011', '1100', '1101', '1110', '1111'],
      ['Decimal', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'],
    ] },
    { t: 'sub', text: 'Converting' },
    { t: 'list', items: [
      '**Binary → hex:** group the bits in fours from the right and replace each group: `0111 1110 1010` → `7EA`.',
      '**Hex → binary:** replace each hex digit by its 4 bits: `2F` → `0010 1111`.',
      '**Hex → decimal:** place values are 1, 16, 256, 4096…: `7EA` = 7 × 256 + 14 × 16 + 10 × 1 = 2026.',
      '**Decimal → hex:** divide by 16 repeatedly, exactly like dividing by 2 for binary, or go through binary.',
    ] },
    { t: 'p', text: 'Each method is worked through step by step, with reference tables, on the pages after the next one.' },
    { t: 'sub', text: 'Hex in C' },
    { t: 'p', text: 'In source code a `0x` prefix marks a hex number: `0x7EA` is the same int as `2026` ([[esc:hex-literal]]). `printf` prints hex with `%x` or `%X` ([[fmt:x]]) and octal with `%o` ([[fmt:o]]). **Octal** (base 8) groups bits in threes; in C it is written with a leading 0 ([[esc:octal-literal]]), which is why `010` means 8. You will mostly meet it in Unix file permissions such as `0755`.' },
    { t: 'example', id: 'memory-42', title: 'One number, four ways', stdin: '2026',
      explain: 'The same 32 bits printed in decimal, hex, octal and binary. The binary is grouped in fours, and each group matches one hex digit: `0111 1110 1010` is `7 E A`. The input is read with `%i`, which also accepts `0x` (hex) and leading-0 (octal) input.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int n;
    if (scanf("%i", &n) != 1)               // %i accepts 2026, 0x7ea or 03752
        return 1;

    printf("decimal : %u\\n", n);
    printf("hex     : 0x%X\\n", n);
    printf("octal   : 0%o\\n", n);
    printf("binary  : ");

    unsigned int p = 2147483648u;           // place value of the top bit, 2^31
    for (int i = 31; i >= 0; i--) {
        putchar(n / p % 2 ? '1' : '0');
        if (i % 4 == 0 && i > 0)
            putchar(' ');                   // a space every 4 bits = 1 hex digit
        p /= 2;
    }
    putchar('\\n');
    return 0;
}
`, tryThis: ['Type 0xFF, then 0x100. One byte full of ones, then the first value that needs a second byte.', 'Type 0xDEADBEEF and check that each hex digit matches its 4-bit group.', 'Type 0755 (octal) and look at the bits in groups of three.'] },

    { t: 'h', slug: 'where-you-meet-hex-every-day', text: 'Where you meet hex every day' },
    { t: 'p', text: 'Hex exists because engineers need to read raw bytes, and decimal hides the byte boundaries: 3,735,928,559 tells you nothing, but `0xDEADBEEF` shows four bytes `DE AD BE EF` at a glance. Wherever bytes are shown to a human, they are shown in hex.' },
    { t: 'table', head: ['Where', 'What it looks like', 'What the hex tells you'], rows: [
      ['Debugger, crash dump', '`segfault at 0000000000000000`, `rip 0x401136`', 'an address; on x86-64 Linux user-space addresses go up to `0x00007fffffffffff` (47 bits)'],
      ['MAC address', '`3c:22:fb:12:a4:07`', '6 bytes; the first 3 identify the network-card maker'],
      ['IPv6 address', '`2001:0db8:0000:0000:0000:0000:0000:0001`', '16 bytes in 8 groups of 2 bytes (`2001:db8::1` for short)'],
      ['Web colour', '`#FF8800`', '3 bytes: red FF, green 88, blue 00'],
      ['Datasheet register map', '`GPIO_ODR offset 0x14`, bit 5 = pin 5', 'register addresses and which bit does what'],
      ['`xxd` / `hexdump`', '`00000000: 4869 210a  Hi!.`', 'offset, the bytes in hex, then the bytes as text'],
      ['UTF-8 text', '`é` = `C3 A9`, `€` = `E2 82 AC`', 'characters outside ASCII take 2 to 4 bytes ([[ascii]])'],
    ] },
    { t: 'example', id: 'memory-46', title: 'A tiny hexdump', stdin: 'Hi! café costs 3€\n',
      explain: 'This is what `xxd` does: 16 bytes per line, the offset in hex, each byte as two hex digits, then the printable characters (others shown as `.`). Notice `é` takes two bytes `C3 A9` and `€` three bytes `E2 82 AC` in UTF-8, and the final newline is `0A`.',
      code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    char text[16];                          // the same bytes as printable text
    unsigned long offset = 0;
    int c, n = 0;

    while ((c = getchar()) != EOF) {
        if (n == 0)
            printf("%08lX: ", offset);      // start of a 16-byte line
        printf("%02X ", c);
        text[n++] = isprint(c) ? c : '.';
        offset++;
        if (n == 16) {                      // line full: show the text part
            printf(" %.16s\\n", text);
            n = 0;
        }
    }
    if (n > 0) {                            // short last line: pad the hex part
        for (int i = n; i < 16; i++)
            printf("   ");
        printf(" %.*s\\n", n, text);
    }
    return 0;
}
`, tryThis: ['Type your name and find each letter\'s ASCII code in hex.', 'Add an emoji: it takes 4 bytes starting with `F0`.', 'Type exactly 16 characters and see where the line breaks.'] },
    { t: 'example', id: 'memory-47', title: 'Split a web colour into bytes', stdin: '#FF8800',
      explain: 'The colour is read as one hex number. Dividing by 65536 (16⁴) drops the 4 low hex digits, `% 256` keeps the lowest byte, so each line picks out one pair of hex digits: red 255, green 136, blue 0.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int colour;
    if (scanf("#%x", &colour) != 1)         // e.g. #FF8800
        return 1;

    unsigned int red   = colour / 65536 % 256;  // top byte (hex digits 1-2)
    unsigned int green = colour / 256 % 256;    // middle byte (digits 3-4)
    unsigned int blue  = colour % 256;          // low byte (digits 5-6)

    printf("#%06X -> red %u, green %u, blue %u\\n", colour, red, green, blue);
    return 0;
}
`, tryThis: ['Try #FFFFFF (white) and #000000 (black).', 'Try #1098AD, the colour of this lesson.'] },

    { t: 'h', slug: 'conversion-tables', text: 'Conversion tables' },
    { t: 'p', text: 'Programmers do not convert most numbers by hand: they know the common ones by sight. These three tables are the ones worth keeping open until they stick.' },
    { t: 'sub', text: 'The first 16 numbers in four bases' },
    { t: 'p', text: 'Every hex digit and every octal digit is in here. Learn the binary column for 0–15 and you can convert any hex number to binary on sight, one digit at a time.' },
    { t: 'table', head: ['Decimal', 'Binary (4 bits)', 'Hex', 'Octal'], rows: [
      ['0', '`0000`', '`0`', '`0`'],
      ['1', '`0001`', '`1`', '`1`'],
      ['2', '`0010`', '`2`', '`2`'],
      ['3', '`0011`', '`3`', '`3`'],
      ['4', '`0100`', '`4`', '`4`'],
      ['5', '`0101`', '`5`', '`5`'],
      ['6', '`0110`', '`6`', '`6`'],
      ['7', '`0111`', '`7`', '`7`'],
      ['8', '`1000`', '`8`', '`10`'],
      ['9', '`1001`', '`9`', '`11`'],
      ['10', '`1010`', '`A`', '`12`'],
      ['11', '`1011`', '`B`', '`13`'],
      ['12', '`1100`', '`C`', '`14`'],
      ['13', '`1101`', '`D`', '`15`'],
      ['14', '`1110`', '`E`', '`16`'],
      ['15', '`1111`', '`F`', '`17`'],
    ] },
    { t: 'sub', text: 'Values you will meet again and again' },
    { t: 'table', head: ['Hex', 'Binary', 'Decimal', 'What it means in practice'], rows: [
      ['`0x0F`', '`0000 1111`', '15', 'mask for the low 4 bits (low nibble) of a byte'],
      ['`0xF0`', '`1111 0000`', '240', 'mask for the high nibble; `h[0] >> 4` in the IPv4 header reads it'],
      ['`0xFF`', '`1111 1111`', '255', 'largest byte value (`UCHAR_MAX`), a full-byte mask, `255` in a subnet mask or a colour channel'],
      ['`0x7F`', '`0111 1111`', '127', 'largest `signed char` (`SCHAR_MAX`); the last ASCII code (DEL)'],
      ['`0x80`', '`1000 0000`', '128', 'the top bit of a byte: the sign bit of a `signed char` (the pattern means -128 there); in UTF-8 it marks a non-ASCII byte'],
      ['`0x100`', '`1 0000 0000`', '256', 'the first value that needs 9 bits; the number of different byte values'],
      ['`0xFFFF`', '16 ones', '65,535', 'largest 16-bit value (`USHRT_MAX`); the highest TCP/UDP port number'],
      ['`0x7FFFFFFF`', '0 then 31 ones', '2,147,483,647', '`INT_MAX` for a 32-bit `int`'],
      ['`0x80000000`', '1 then 31 zeros', '2,147,483,648', 'the sign bit of a 32-bit `int`; as an `int` this pattern is `INT_MIN` ([[twos-complement]])'],
      ['`0xFFFFFFFF`', '32 ones', '4,294,967,295', '`UINT_MAX`; the pattern of -1 in an `int`; the address 255.255.255.255'],
    ] },
    { t: 'sub', text: 'Powers of 2' },
    { t: 'p', text: '2^n is a 1 followed by n zeros in binary, so in hex it is 1, 2, 4 or 8 followed by zeros. Size names use the binary prefixes: 1 KiB (kibibyte) = 2^10 = 1024 bytes, 1 MiB = 2^20, 1 GiB = 2^30. (Disk makers use kB = 1000, MB = 10^6, which is why a "1 TB" disk shows as about 931 GiB.)' },
    { t: 'table', head: ['n', '2^n', 'Hex', 'Name / where it shows up'], rows: [
      ['0', '1', '`0x1`', 'bit 0 alone'],
      ['1', '2', '`0x2`', 'values of one bit'],
      ['2', '4', '`0x4`', ''],
      ['3', '8', '`0x8`', 'bits in a byte'],
      ['4', '16', '`0x10`', 'values of one hex digit (a nibble)'],
      ['5', '32', '`0x20`', 'the gap between `\'A\'` (65) and `\'a\'` (97) in ASCII'],
      ['6', '64', '`0x40`', 'cache line size on x86-64 and most ARM cores, in bytes'],
      ['7', '128', '`0x80`', 'number of ASCII codes (0–127)'],
      ['8', '256', '`0x100`', 'values in a byte'],
      ['9', '512', '`0x200`', 'classic disk sector size, in bytes'],
      ['10', '1,024', '`0x400`', '1 KiB'],
      ['11', '2,048', '`0x800`', ''],
      ['12', '4,096', '`0x1000`', '4 KiB: memory page size on x86-64 and most ARM Linux systems'],
      ['13', '8,192', '`0x2000`', ''],
      ['14', '16,384', '`0x4000`', '16 KiB pages on Apple M-series'],
      ['15', '32,768', '`0x8000`', '`SHRT_MAX` + 1'],
      ['16', '65,536', '`0x10000`', '64 KiB; number of TCP/UDP ports (0–65535); values of a 16-bit `short`'],
      ['17', '131,072', '`0x20000`', ''],
      ['18', '262,144', '`0x40000`', ''],
      ['19', '524,288', '`0x80000`', ''],
      ['20', '1,048,576', '`0x100000`', '1 MiB'],
      ['21', '2,097,152', '`0x200000`', '2 MiB: a "huge page" on x86-64'],
      ['22', '4,194,304', '`0x400000`', ''],
      ['23', '8,388,608', '`0x800000`', ''],
      ['24', '16,777,216', '`0x1000000`', '16 MiB; colours in 24-bit RGB (`#RRGGBB`)'],
      ['25', '33,554,432', '`0x2000000`', ''],
      ['26', '67,108,864', '`0x4000000`', ''],
      ['27', '134,217,728', '`0x8000000`', ''],
      ['28', '268,435,456', '`0x10000000`', ''],
      ['29', '536,870,912', '`0x20000000`', ''],
      ['30', '1,073,741,824', '`0x40000000`', '1 GiB'],
      ['31', '2,147,483,648', '`0x80000000`', '`INT_MAX` + 1: where a 32-bit `int` overflows'],
      ['32', '4,294,967,296', '`0x100000000`', '4 GiB; number of IPv4 addresses; the most a 32-bit address can reach'],
      ['64', '18,446,744,073,709,551,616', '`0x10000000000000000`', '`ULLONG_MAX` + 1; 16 EiB, the 64-bit address space'],
    ] },

    { t: 'h', slug: 'converting-by-hand', text: 'Converting by hand', id: 'converting-by-hand' },
    { t: 'p', text: 'Each method below is one rule plus one worked number. All of them rest on place value ([[number-systems]]).' },
    { t: 'sub', text: 'Decimal to binary' },
    { t: 'p', text: 'Divide by 2 and read the remainders bottom-up, as shown on [[binary]] with 13 → `1101`. The example "Decimal to binary, step by step" prints the divisions for any number.' },
    { t: 'sub', text: 'Binary to decimal: 10110110' },
    { t: 'table', head: ['Bit', '1', '0', '1', '1', '0', '1', '1', '0'], rows: [
      ['Place value', '128', '64', '32', '16', '8', '4', '2', '1'],
      ['Worth', '128', '0', '32', '16', '0', '4', '2', '0'],
    ] },
    { t: 'p', text: 'Add the worth row: 128 + 32 + 16 + 4 + 2 = **182**.' },
    { t: 'sub', text: 'Binary to hex and back: 101101110 and 0x3C' },
    { t: 'table', head: ['Step', 'Binary to hex: 101101110', 'Hex to binary: 0x3C'], rows: [
      ['1', 'group in 4s **from the right**: `1 0110 1110`', 'take each hex digit: `3`, `C`'],
      ['2', 'pad the leftmost group with zeros: `0001 0110 1110`', 'write each as 4 bits: `0011`, `1100`'],
      ['3', 'replace each group: `1`, `6`, `E`', 'join them: `0011 1100`'],
      ['Result', '`0x16E` (366)', '`00111100` (60)'],
    ] },
    { t: 'p', text: 'Grouping from the left instead would give `1011 0111 0` and a wrong answer: the groups must line up with the place values 1, 16, 256 that start at the right.' },
    { t: 'sub', text: 'Decimal to hex and back: 500 and 0x1F4' },
    { t: 'table', head: ['Step', 'Decimal to hex: divide by 16', 'Remainder', 'Hex digit'], rows: [
      ['1', '500 / 16 = 31', '4', '`4`'],
      ['2', '31 / 16 = 1', '15', '`F`'],
      ['3', '1 / 16 = 0 (stop)', '1', '`1`'],
      ['Result', 'read bottom-up', '', '`0x1F4`'],
    ] },
    { t: 'table', head: ['Hex digit', '1', 'F', '4'], rows: [
      ['Place value', '256 (16²)', '16 (16¹)', '1 (16⁰)'],
      ['Worth', '1 × 256 = 256', '15 × 16 = 240', '4 × 1 = 4'],
    ] },
    { t: 'p', text: 'Hex to decimal: 256 + 240 + 4 = **500**. You can also go through binary: `0x1F4` → `0001 1111 0100` → add the place values.' },
    { t: 'sub', text: 'Octal and binary: chmod 755' },
    { t: 'table', head: ['Step', 'Octal to binary: 755', 'Binary to octal: 110100100'], rows: [
      ['1', 'take each octal digit: `7`, `5`, `5`', 'group in 3s from the right: `110 100 100`'],
      ['2', 'write each as 3 bits: `111`, `101`, `101`', 'replace each group: `6`, `4`, `4`'],
      ['Result', '`111 101 101` = rwx r-x r-x', '`644` = rw- r-- r--'],
    ] },
    { t: 'p', text: '8 = 2³, so one octal digit is exactly 3 bits, just as one hex digit is exactly 4. That is why Unix permissions, which come in groups of 3 bits, are written in octal.' },

    { t: 'h', slug: 'conversions-in-c', text: 'Conversions in C' },
    { t: 'p', text: 'C does the conversions for you as soon as text goes in or out. Inside the program there is only one value, stored in binary; the base is a property of the text you write, read or print.' },
    { t: 'table', head: ['Direction', 'C tool', 'Example', 'Result'], rows: [
      ['source code → value', 'decimal, `0x` prefix ([[esc:hex-literal]]), leading `0` ([[esc:octal-literal]]), `0b` prefix ([[esc:binary-literal]], gcc extension, standard in C23)', '`500`, `0x1F4`, `0764`, `0b111110100`', 'all four are the same `int`'],
      ['value → text, decimal', '`printf` `%d` / `%u` ([[fmt:d-i]])', '`printf("%d", 500)`', '`500`'],
      ['value → text, hex', '`%x`, `%X` ([[fmt:x]]); `#` adds the prefix', '`printf("%x %X %#x", 500, 500, 500)`', '`1f4 1F4 0x1f4`'],
      ['value → text, octal', '`%o` ([[fmt:o]]); `%#o` adds the leading 0', '`printf("%o %#o", 493, 493)`', '`755 0755`'],
      ['value → text, binary', 'no specifier in C17; print the bits with a loop', 'see the example below', '`1 1111 0100`'],
      ['text → value, any prefix', '`scanf("%i")` ([[fmt:d-i]])', 'input `0x1F4`', '500'],
      ['text → value, checked', '`strtol(s, &end, 0)` ([[fn:strtol-strtod]]): base 0 means "look at the prefix"; or a fixed base 2–36', '`strtol("1F4", NULL, 16)`, `strtol("111110100", NULL, 2)`', '500, 500'],
    ] },
    { t: 'note', tone: 'warn', title: 'A leading zero changes the base', text: '`int perms = 0755;` is 493, which is what `chmod` expects. `int code = 010;` is 8, not 10. The same happens with `%i` and `strtol(s, NULL, 0)` on input: typing `010` gives 8. Read with `%d` or base 10 when a user types numbers with leading zeros, such as dates or postcodes.' },
    { t: 'example', id: 'memory-79', title: 'Base converter with the working shown', stdin: '2026',
      explain: '`strtoul` with base 0 accepts `2026`, `0x7EA` or `03752` and gives the same value. Then the program shows each method from [[converting-by-hand]] on that value: dividing by 16 gives the remainders 10 (A), 14 (E), 7, read bottom-up as `0x7EA`; the bits grouped in 4s read `0111 1110 1010` → `7 E A`; grouped in 3s `011 111 101 010` → `3 7 5 2` = `03752`; and the hex digits times their place values add back up to 2026.',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    char text[32];
    if (scanf("%31s", text) != 1)
        return 1;
    char *end;
    unsigned long n = strtoul(text, &end, 0);  // base 0: 2026, 0x7EA or 03752
    if (*end != '\\0' || n > 0xFFFFFFFFul) {
        printf("Enter a 32-bit number: 2026, 0x7EA or 03752.\\n");
        return 1;
    }
    const char *digits = "0123456789ABCDEF";
    printf("%s = %lu in decimal\\n\\n", text, n);

    printf("decimal -> hex: divide by 16\\n");
    unsigned long q = n;
    do {
        printf("  %10lu / 16 = %10lu  remainder %2lu = %c\\n", q, q / 16, q % 16, digits[q % 16]);
        q /= 16;
    } while (q > 0);
    printf("  read the remainders bottom-up: 0x%lX\\n\\n", n);

    int bits = 1;                              // how many bits n needs
    while (bits < 32 && (n >> bits) != 0)
        bits++;

    int w4 = (bits + 3) / 4 * 4;               // pad to whole groups of 4
    printf("binary in groups of 4 -> hex:\\n  ");
    for (int i = w4 - 1; i >= 0; i--) {
        putchar((n >> i) & 1 ? '1' : '0');
        if (i % 4 == 0) putchar(' ');
    }
    printf("\\n  ");
    for (int i = w4 - 4; i >= 0; i -= 4)
        printf("%c    ", digits[(n >> i) & 0xF]);
    printf("= 0x%lX\\n\\n", n);

    int w3 = (bits + 2) / 3 * 3;               // pad to whole groups of 3
    printf("binary in groups of 3 -> octal:\\n  ");
    for (int i = w3 - 1; i >= 0; i--) {
        putchar((n >> i) & 1 ? '1' : '0');
        if (i % 3 == 0) putchar(' ');
    }
    printf("\\n  ");
    for (int i = w3 - 3; i >= 0; i -= 3)
        printf("%lu   ", (n >> i) & 7);
    printf("= %#lo\\n\\n", n);

    printf("hex -> decimal check:\\n  ");
    unsigned long place = 1, sum = 0;
    while (place <= n / 16)
        place *= 16;
    for (unsigned long p = place; p > 0; p /= 16) {
        printf("%lu x %lu%s", n / p % 16, p, p > 1 ? " + " : "");
        sum += n / p % 16 * p;
    }
    printf(" = %lu\\n", sum);
    return 0;
}
`, tryThis: ['Type 0x7EA and then 03752: every line stays the same, because it is the same number.', 'Try 255, 256 and 0xFFFFFFFF.', 'Try 0b101 or 12abc: `end` does not reach the end of the text, so the input is rejected.'] },

    { t: 'h', slug: 'bitwise-operators', text: 'Bitwise operators', id: 'bit-operators' },
    { t: 'p', text: 'The arithmetic operators treat a value as one number. The **bitwise operators** treat it as a row of separate bits: bit 0 of the result depends only on bit 0 of the inputs, bit 1 only on bit 1, and so on. That is what lets one byte hold 8 independent switches.' },
    { t: 'sub', text: 'Truth tables' },
    { t: 'p', text: 'A truth table lists every combination of input bits and the result. AND is 1 only if **both** bits are 1. OR is 1 if **at least one** is 1. XOR (exclusive or) is 1 if the bits are **different**. NOT flips a single bit.' },
    { t: 'table', head: ['a', 'b', 'a AND b (`&`)', 'a OR b (`|`)', 'a XOR b (`^`)'], rows: [
      ['0', '0', '0', '0', '0'],
      ['0', '1', '0', '1', '1'],
      ['1', '0', '0', '1', '1'],
      ['1', '1', '1', '1', '0'],
    ] },
    { t: 'table', head: ['a', 'NOT a (`~`)'], rows: [['0', '1'], ['1', '0']] },
    { t: 'sub', text: 'The six operators in C' },
    { t: 'p', text: 'Each operator applies its rule to every bit position at once. The examples use 8 bits, a = `1100 1010` (0xCA) and b = `0000 1111` (0x0F).' },
    { t: 'table', head: ['Operator', 'Name', 'Rule per bit', '8-bit example', 'Typical use'], rows: [
      ['`a & b`', 'AND', '1 if both are 1', '`1100 1010 & 0000 1111` = `0000 1010`', 'keep or test some bits (a mask)'],
      ['`a | b`', 'OR', '1 if either is 1', '`1100 1010 | 0000 1111` = `1100 1111`', 'set bits; combine flags'],
      ['`a ^ b`', 'XOR', '1 if they differ', '`1100 1010 ^ 0000 1111` = `1100 0101`', 'toggle bits; find what changed; checksums'],
      ['`~a`', 'NOT', 'flip every bit', '`~1100 1010` = `0011 0101`', 'make the inverse mask for clearing: `x & ~m`'],
      ['`a << n`', 'shift left', 'move bits n places up, fill with 0', '`0000 0101 << 3` = `0010 1000`', 'build a mask `1u << n`; multiply by 2^n'],
      ['`a >> n`', 'shift right', 'move bits n places down, drop the low n bits', '`1100 1010 >> 4` = `0000 1100`', 'extract a field; divide unsigned values by 2^n'],
    ] },
    { t: 'p', text: 'The operands are promoted to `int` first ([[integer-promotion]]), so with an `unsigned char` of 0xCA, `~c` is really the 32-bit `0xFFFFFF35`. Storing it back into an `unsigned char` keeps the low byte `0x35`, the 8-bit answer in the table.' },
    { t: 'sub', text: 'How the CPU does it' },
    { t: 'p', text: 'On x86-64, gcc usually turns each of these operators into a single instruction that works on all 64 bits of a register at the same time, in parallel; modern CPUs finish such simple instructions in about one clock cycle. C itself promises none of this: the compiler may combine, reorder or remove operations. In hardware an AND instruction is 64 AND gates side by side, each made of a few transistors: the truth table above, built in silicon.' },
    { t: 'table', head: ['C', 'x86-64 (Intel, AMD)', 'ARM (Raspberry Pi, Apple M, STM32)'], rows: [
      ['`&`', '`and` (and `test`, which only sets the flags: how `if (x & m)` compiles)', '`AND` (`TST` to only test)'],
      ['`|`', '`or`', '`ORR`'],
      ['`^`', '`xor` (`xor eax, eax` is the usual way to set a register to 0)', '`EOR`'],
      ['`~`', '`not`', '`MVN` (move NOT)'],
      ['`<<`', '`shl`', '`LSL`'],
      ['`>>`', '`shr` for unsigned, `sar` for signed', '`LSR` for unsigned, `ASR` for signed'],
    ] },
    { t: 'p', text: 'Try it in the lab: type two bytes, press AND, OR, XOR, NOT or a shift and watch every bit column, or pick a preset such as "Is bit 3 on?", "Subnet: network part" or "\'A\' → \'a\'" to see a real use.' },
    { t: 'visual', name: 'bitwiseLab' },

    { t: 'h', slug: 'shifts-multiply-and-divide-by-powers-of-2', text: 'Shifts: multiply and divide by powers of 2' },
    { t: 'p', text: 'Shifting left by one place moves every bit to the next place value up, which doubles the number, exactly like appending a 0 in decimal multiplies by 10. So for unsigned values `x << n` is x × 2ⁿ and `x >> n` is x ÷ 2ⁿ with the remainder dropped. `x & (2ⁿ − 1)` is the remainder: `x & 7` is `x % 8`.' },
    { t: 'table', head: ['Expression', 'Bits (8 shown)', 'Value', 'Same as'], rows: [
      ['`13`', '`0000 1101`', '13', ''],
      ['`13 << 1`', '`0001 1010`', '26', '13 × 2'],
      ['`13 << 3`', '`0110 1000`', '104', '13 × 8'],
      ['`13 >> 2`', '`0000 0011`', '3', '13 / 4 (the 2 low bits `01` fall off)'],
      ['`13 & 3`', '`0000 0001`', '1', '13 % 4'],
    ] },
    { t: 'p', text: 'You do not need to write `x << 3` for speed: gcc already turns `x * 8` and unsigned `x / 8` into shifts. Write the shift when you mean bit positions, and the multiplication when you mean arithmetic.' },
    { t: 'sub', text: 'Where shifts go wrong' },
    { t: 'list', items: [
      '**Shifting a negative value right** is implementation-defined. gcc on x86-64 does an *arithmetic* shift (`sar`): it copies the sign bit into the new top bits, so -16 >> 2 is -4. But it rounds down, while `/` truncates toward zero: -7 >> 1 is -4, -7 / 2 is -3.',
      '**Shifting a 1 into or past the sign bit** of a signed `int`, as in `1 << 31`, is undefined behaviour in C17, like any other [[signed-overflow]]. Shifting a negative value left is undefined too.',
      '**Shifting by the width or more** (`x << 32` for a 32-bit `int`, or by a negative count) is undefined. On x86-64 the hardware uses only the low 5 bits of the count, so `1u << 32` at run time often gives 1, not 0, while gcc may fold it to something else.',
      '**The fix:** do bit work on unsigned types and write masks as `1u << n` (or `1ull << n` for bits 32–63), with n checked to be below the width.',
    ] },
    { t: 'example', id: 'memory-101', edge: true, title: 'Shifts versus multiply and divide', stdin: '200 -7 1',
      explain: 'For the unsigned 200, `<< 1` and `× 2` both give 400, `>> 1` and `/ 2` both give 100. For the signed -7, gcc on x86-64 shifts arithmetically: -7 is `...1111 1001`, shifting right copies the sign bit in and gives `...1111 1100` = -4 (rounded down), while `-7 / 2` truncates toward zero to -3. The two only agree for negative numbers that divide exactly.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int u;
    int s, n;
    if (scanf("%u %d %d", &u, &s, &n) != 3 || n < 0 || n > 30)
        return 1;

    printf("unsigned %u << %d = %u   (x 2^%d = %u)\\n", u, n, u << n, n, u * (1u << n));
    printf("unsigned %u >> %d = %u   (/ 2^%d = %u)\\n", u, n, u >> n, n, u / (1u << n));
    printf("signed  %d >> %d = %d   (gcc: arithmetic shift, copies the sign bit)\\n", s, n, s >> n);
    printf("signed  %d / %d = %d   (division truncates toward zero)\\n", s, 1 << n, s / (1 << n));
    return 0;
}
`, tryThis: ['Try `200 -16 2`: -16 >> 2 and -16 / 4 are both -4.', 'Try `1 -1 5`: -1 >> n stays -1 forever, because the sign bit is copied in.', 'Try `3000000000 7 1`: 3000000000 << 1 does not fit in 32 bits, so the unsigned result wraps ([[unsigned-wraparound]]).'] },

    { t: 'h', slug: 'logical-versus-bitwise-operators', text: 'Logical versus bitwise operators' },
    { t: 'p', text: 'C has two families that look alike: the **logical** operators `&&`, `||`, `!` from conditions ([[truthiness]], [[comparison-results]]) and the **bitwise** `&`, `|`, `~`. Mixing them up compiles fine and gives wrong answers.' },
    { t: 'table', head: ['', 'Logical `&&` `||` `!`', 'Bitwise `&` `|` `~`'], rows: [
      ['Works on', 'the whole value as true (non-zero) or false (0)', 'each bit separately'],
      ['Result', 'always 0 or 1, type `int`', 'any value: every bit of the result'],
      ['`4 ? 2` (`100` and `010`)', '`4 && 2` = 1 (both are non-zero)', '`4 & 2` = 0 (no bit in common)'],
      ['NOT of 5', '`!5` = 0', '`~5` = -6 (`...1111 1010`)'],
      ['Evaluation', 'stops early: in `a && b`, b is skipped when a is 0', 'always evaluates both sides'],
      ['Use for', 'combining conditions in `if`, `while`', 'masks, flags, registers'],
    ] },
    { t: 'sub', text: 'The precedence trap' },
    { t: 'p', text: '`==` and `!=` bind tighter than `&`, `^` and `|`. So a test that looks right is parsed differently:' },
    { t: 'code', caption: 'Always put the bitwise part in parentheses', code: `if (flags & MASK == MASK)      // parsed as flags & (MASK == MASK), i.e. flags & 1
if ((flags & MASK) == MASK)    // what you meant: are all MASK bits set?` },
    { t: 'p', text: 'gcc warns about the first line with `-Wall` ("suggest parentheses around comparison"). Shifts have a similar trap: `+` binds tighter than `<<`, so `1 << n + 1` is `1 << (n + 1)`.' },
    { t: 'example', id: 'memory-109', edge: true, title: 'The & versus && and precedence traps', stdin: '05 5',
      explain: 'The flags `0x05` are `0000 0101`: bits 0 and 2. READY (bit 2) is set but DONE (bit 3) is not, so the correct test prints 0. The mis-parsed version computes `0x05 & 1` = 1, because bit 0 happens to be on: the bug only shows for some inputs. Then `READY && DONE` is 1 (both constants are non-zero) while `READY & DONE` is 0 (`0100` and `1000` share no bit). Last, `!5` is 0 but `~5` is -6, because flipping all 32 bits of 5 gives the two\'s complement pattern of -6.',
      code: `#include <stdio.h>

#define READY 0x04                          // bit 2
#define DONE  0x08                          // bit 3
#define BOTH  (READY | DONE)                // 0x0C

int main(void)
{
    unsigned int flags;
    int x;
    if (scanf("%x %d", &flags, &x) != 2)
        return 1;

    // what you meant: are both bits set?
    printf("(flags & BOTH) == BOTH   -> %d\\n", (flags & BOTH) == BOTH);
    // what flags & BOTH == BOTH means: == binds tighter than &
    printf("flags & (BOTH == BOTH)   -> %u\\n", flags & (BOTH == BOTH));

    printf("READY && DONE = %d   READY & DONE = %d\\n", READY && DONE, READY & DONE);
    printf("!%d = %d   ~%d = %d\\n", x, !x, x, ~x);
    return 0;
}
`, tryThis: ['Try flags `0C`: both bits are set, the correct test prints 1 and the buggy one prints 0.', 'Try flags `04`: the buggy test prints 0, so it looks correct here. Testing with one input is not enough.', 'Try x = 0: `!0` is 1 and `~0` is -1 (all bits set).'] },

    { t: 'h', slug: 'bits-as-switches-flags-permissions-gpio', text: 'Bits as switches: flags, permissions, GPIO' },
    { t: 'p', text: 'Often a number is not used as a quantity at all. Each bit is a separate yes/no switch, so one byte holds 8 answers and one 32-bit word holds 32. Hardware and operating systems do this everywhere because it is compact and a typical CPU can test or change one bit with one or two instructions.' },
    { t: 'list', items: [
      '**File permissions (Linux, macOS):** 9 bits, read/write/execute for owner, group and others. `chmod 755` is octal: 7 = `111` (rwx), 5 = `101` (r-x).',
      '**TCP flags:** one byte in every TCP header. SYN = `0x02`, ACK = `0x10`, FIN = `0x01`, RST = `0x04`. A connection starts with SYN, then SYN+ACK (`0x12`), then ACK.',
      '**GPIO on a microcontroller:** each bit of an output register drives one pin. On an Arduino Uno (ATmega328P, 8-bit AVR) the on-board LED on pin 13 is bit 5 of register `PORTB`. STM32 (ARM Cortex-M) boards have the same idea with 16 pins per 32-bit port register.',
      '**CPU flag registers:** x86-64 keeps carry, zero, sign and overflow results as single bits in `RFLAGS`; ARM keeps N, Z, C, V bits in its status register.',
    ] },
    { t: 'sub', text: 'The five bit patterns you will copy' },
    { t: 'p', text: 'The operators themselves are explained in [[bit-operators]]. A **mask** is a number with 1s only in the bits you care about, and these five patterns combine the two.' },
    { t: 'table', head: ['Pattern', 'Meaning', 'Example (8 bits)'], rows: [
      ['`1u << n`', 'a 1 moved n places left: bit n alone, worth 2^n', '`1u << 5` = `0010 0000` = 32'],
      ['`x | mask`', 'OR: **set** the mask bits, keep the rest', '`0000 0001 | 0010 0000` = `0010 0001`'],
      ['`x & mask`', 'AND: **test/keep** only the mask bits', '`0010 0001 & 0010 0000` = `0010 0000` (non-zero: bit is on)'],
      ['`x & ~mask`', '`~` flips every bit, so this **clears** the mask bits', '`0010 0001 & ~0010 0000` = `0000 0001`'],
      ['`x >> n`', 'shift right: drop the n low bits (for unsigned: divide by 2^n)', '`1101 0000 >> 4` = `0000 1101`'],
    ] },
    { t: 'code', caption: 'Arduino Uno (AVR): turn the pin-13 LED on and off by changing one bit of PORTB', code: `PORTB |= (1 << 5);    // set bit 5: LED on, other pins unchanged
PORTB &= ~(1 << 5);   // clear bit 5: LED off` },
    { t: 'example', id: 'memory-117', title: 'Decode chmod permission bits', stdin: '755',
      explain: 'The input is read as octal with `%o`, so `755` becomes the bits `111 101 101`. Each permission is tested with `&` against a one-bit mask, from bit 8 (owner read) down to bit 0 (others execute). The output is `rwxr-xr-x`, exactly what `ls -l` shows for a 755 file.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int mode;
    if (scanf("%o", &mode) != 1 || mode > 0777) {   // octal, like chmod
        printf("Enter three octal digits, e.g. 644.\\n");
        return 1;
    }

    const char *letters = "rwxrwxrwx";
    printf("%03o = ", mode);
    for (int bit = 8; bit >= 0; bit--)
        putchar(mode & (1u << bit) ? letters[8 - bit] : '-');
    putchar('\\n');
    return 0;
}
`, tryThis: ['Try 644 (a normal file), 600 (private file) and 700 (private program).', 'Try 777. Why is that a bad idea for a web server\'s files?', 'Try 7: only the three "others" bits are set.'] },
    { t: 'example', id: 'memory-118', title: 'Which TCP flags are set?', stdin: '0x12',
      explain: 'Wireshark shows the TCP flags byte in hex. `0x12` is `0001 0010`: bit 4 (ACK, `0x10`) and bit 1 (SYN, `0x02`), so the program prints `0x12 = SYN ACK`, the second packet of every TCP connection.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int flags;
    if (scanf("%x", &flags) != 1)           // e.g. 0x12 from Wireshark
        return 1;

    printf("0x%02X =", flags);
    if (flags & 0x01) printf(" FIN");       // sender is finished
    if (flags & 0x02) printf(" SYN");       // start a connection
    if (flags & 0x04) printf(" RST");       // abort the connection
    if (flags & 0x08) printf(" PSH");       // deliver data now
    if (flags & 0x10) printf(" ACK");       // acknowledgement number valid
    if (flags & 0x20) printf(" URG");       // urgent pointer valid
    printf("\\n");
    return 0;
}
`, tryThis: ['Try 0x02 (the first packet, SYN) and 0x10 (plain ACK).', 'Try 0x11 (FIN+ACK, closing) and 0x04 (connection reset).', 'Try 0x18: PSH+ACK, the usual flags on a packet carrying data.'] },

    { t: 'h', slug: 'bit-tricks-you-will-see-in-real-code', text: 'Bit tricks you will see in real code' },
    { t: 'p', text: 'These one-line expressions turn up in drivers, network stacks, graphics code and operating systems. Each is built from the operators in [[bit-operators]]; `n` is a bit number, `x` an unsigned value.' },
    { t: 'table', head: ['Task', 'Expression', 'Where it is used'], rows: [
      ['test bit n', '`x & (1u << n)`', 'read a GPIO input pin; check a "ready" bit in a status register'],
      ['set bit n', '`x |= 1u << n`', 'turn an LED pin on; enable an interrupt'],
      ['clear bit n', '`x &= ~(1u << n)`', 'turn the pin off; acknowledge an interrupt'],
      ['toggle bit n', '`x ^= 1u << n`', 'blink an LED; flip a mode'],
      ['odd or even', '`x & 1`', '1 for odd: the lowest bit is the ones place'],
      ['remainder by 2ⁿ', '`x & 7` (= `x % 8`)', 'index into a ring buffer of 8 slots'],
      ['extract a field', '`(x >> shift) & mask`', 'green from `0xRRGGBB`: `(c >> 8) & 0xFF`; IPv4 version: `h[0] >> 4`'],
      ['pack fields', '`r << 11 | g << 5 | b`', 'RGB565 pixels for small SPI LCDs (ST7735, ILI9341): 5 bits red, 6 green, 5 blue in 16 bits'],
      ['network address', '`ip & mask`, mask = `0xFFFFFFFFu << (32 - prefix)`', 'routers and `ip route`: is the destination on my subnet?'],
      ['broadcast address', '`(ip & mask) | ~mask`', 'the last address of a subnet'],
      ['permission bits', '`mode & 0002`; `0666 & ~umask`', 'is a file world-writable? `umask 022` turns 0666 into 0644 for new files'],
      ['option flags', '`open(path, O_WRONLY | O_CREAT | O_TRUNC, 0644)`', 'each `O_` option is one bit; the function tests them with `&`. (`O_RDONLY` is 0, so the access mode is checked as a 2-bit field, not a flag.)'],
      ['ASCII case', '`c | 0x20` lower, `c & ~0x20` upper, `c ^ 0x20` swap', 'letters only: `\'A\'` is `0100 0001`, `\'a\'` is `0110 0001`, they differ in bit 5'],
      ['parity / XOR checksum', '`sum ^= byte` for every byte', 'NMEA GPS sentences, UART parity bit, RAID 5 parity disks'],
      ['power of two?', '`x && !(x & (x - 1))`', 'hash tables and ring buffers whose size must be 2ⁿ'],
      ['round up to a multiple of 8 or 4096', '`(x + 7) & ~7u`, `(x + 4095) & ~4095u`', '`malloc` alignment; memory pages of 4 KiB'],
      ['multiply / divide by 2ⁿ', '`x << n`, `x >> n` (unsigned)', 'fixed-point maths on microcontrollers without a divide instruction'],
    ] },
    { t: 'example', id: 'memory-122', title: 'Bit-flag toolkit: set, clear, toggle, test', stdin: '00\nset 3\nset 5\ntoggle 0\ntest 5\nclear 3\ntest 3\ntoggle 0',
      explain: 'The first number is the starting register in hex, then one command per line. `set 3` ORs in `0000 1000`, `set 5` adds `0010 0000` (0x28), `toggle 0` flips bit 0 on (0x29). `test 5` reports ON. `clear 3` ANDs with `1111 0111`, leaving 0x21, so `test 3` reports off. The last `toggle 0` flips bit 0 back: 0x20. Every other bit is untouched at each step, which is the whole point of masks.',
      code: `#include <stdio.h>
#include <string.h>

static void show(const char *what, unsigned int r)
{
    printf("%-10s ", what);
    for (int i = 7; i >= 0; i--)            // bit 7 on the left, bit 0 on the right
        putchar(r >> i & 1 ? '1' : '0');
    printf("  0x%02X\\n", r);
}

int main(void)
{
    unsigned int reg;                       // an 8-bit status register
    char op[8];
    int n;

    if (scanf("%x", &reg) != 1 || reg > 0xFF)
        return 1;
    show("start", reg);

    while (scanf("%7s %d", op, &n) == 2 && n >= 0 && n <= 7) {
        unsigned int mask = 1u << n;        // bit n alone
        char label[16];
        snprintf(label, sizeof label, "%s %d", op, n);

        if (strcmp(op, "set") == 0)
            reg |= mask;                    // OR: force the bit to 1
        else if (strcmp(op, "clear") == 0)
            reg &= ~mask & 0xFF;            // AND with inverted mask: force to 0
        else if (strcmp(op, "toggle") == 0)
            reg ^= mask;                    // XOR: flip the bit
        else if (strcmp(op, "test") == 0) {
            printf("%-10s bit %d is %s\\n", label, n, reg & mask ? "ON" : "off");
            continue;
        } else {
            printf("unknown operation %s\\n", op);
            continue;
        }
        show(label, reg);
    }
    return 0;
}
`, tryThis: ['Start from FF and clear bits 7 down to 0 one by one.', 'Toggle the same bit twice: XOR twice gives the original back.', 'Set a bit that is already set: OR changes nothing.'] },
    { t: 'p', text: '`x & (x - 1)` clears the lowest 1 bit: subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1, and the AND removes them all. A power of two has only one 1 bit, so the result is 0. Rounding up works because `~7` is `...1111 1000`: adding 7 pushes any value that is not already a multiple of 8 past the next multiple, and the AND then clears the 3 low bits.' },
    { t: 'example', id: 'memory-124', title: 'Power of two check and align-up', stdin: '1 64 100 4096 4097 0',
      explain: '64 and 4096 have one bit set, so they are powers of two; 100 (`110 0100`) is not. Rounding up: 100 becomes 104, the next multiple of 8, and 4097 becomes 4104 and 8192: one byte over a page needs a whole second page. Values already aligned (64, 4096) stay as they are. 0 is not a power of two, which is why the test starts with `x &&`; without it `0 & (0 - 1)` is 0 and 0 would pass.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned long x;
    printf("%10s  %-6s  %10s  %10s\\n", "x", "pow2?", "align 8", "align 4096");
    while (scanf("%lu", &x) == 1) {
        int pow2 = x && !(x & (x - 1));            // exactly one bit set
        unsigned long up8   = (x + 7) & ~7ul;       // round up to a multiple of 8
        unsigned long up4k  = (x + 4095) & ~4095ul; // ... of 4096 (one page)
        printf("%10lu  %-6s  %10lu  %10lu\\n", x, pow2 ? "yes" : "no", up8, up4k);
    }
    return 0;
}
`, tryThis: ['Try 1023, 1024 and 1025.', 'Try 4095 and 8191: both round up to the next page.', 'Change `~7ul` to `~15ul` and `+ 7` to `+ 15` to align to 16, as glibc `malloc` does on x86-64.'] },

    { t: 'h', slug: 'bit-tricks-for-networks-colours-and-checksums', text: 'Bit tricks for networks, colours and checksums' },
    { t: 'sub', text: 'IPv4 subnets' },
    { t: 'p', text: 'An address like `192.168.1.130/26` means: the first 26 bits name the network, the other 6 bits name a machine in it. The **subnet mask** is 26 ones followed by 6 zeros. AND with the mask keeps the network part; OR with the inverted mask sets all host bits and gives the broadcast address. Your router does this AND for every packet to decide where it goes.' },
    { t: 'example', id: 'memory-128', title: 'Subnet calculator', stdin: '192.168.1.130/26',
      explain: 'The prefix 26 gives the mask `255.255.255.192` (`11000000` in the last byte). `192.168.1.130` AND the mask is the network `192.168.1.128`; setting the 6 host bits gives the broadcast `192.168.1.191`. 6 host bits give 2⁶ = 64 addresses, 62 usable once the network and broadcast addresses are taken off. The mask is built with `0xFFFFFFFFu << (32 - prefix)`, with prefix 0 handled separately because shifting a 32-bit value by 32 is undefined.',
      code: `#include <stdio.h>
#include <stdint.h>

static void dotted(const char *label, uint32_t v)
{
    char text[16];
    snprintf(text, sizeof text, "%u.%u.%u.%u", v >> 24, v >> 16 & 0xFF, v >> 8 & 0xFF, v & 0xFF);
    printf("%-10s %-16s ", label, text);
    for (int i = 31; i >= 0; i--) {
        putchar(v >> i & 1 ? '1' : '0');
        if (i % 8 == 0 && i > 0)
            putchar('.');
    }
    putchar('\\n');
}

int main(void)
{
    unsigned int a, b, c, d, prefix;
    if (scanf("%u.%u.%u.%u/%u", &a, &b, &c, &d, &prefix) != 5 ||
        a > 255 || b > 255 || c > 255 || d > 255 || prefix > 32) {
        printf("Enter an address like 192.168.1.130/26\\n");
        return 1;
    }

    uint32_t ip   = (uint32_t)a << 24 | b << 16 | c << 8 | d;
    uint32_t mask = prefix == 0 ? 0 : 0xFFFFFFFFu << (32 - prefix);  // shifting by 32 is undefined
    uint32_t net  = ip & mask;              // keep the network bits
    uint32_t bcast = net | ~mask;           // set all host bits

    dotted("address", ip);
    dotted("mask", mask);
    dotted("network", net);
    dotted("broadcast", bcast);

    unsigned long long size = 1ull << (32 - prefix);   // 2^(host bits) addresses
    printf("/%u leaves %u host bits: %llu addresses", prefix, 32 - prefix, size);
    if (prefix <= 30)
        printf(", %llu usable hosts", size - 2);        // minus network and broadcast
    printf("\\n");
    return 0;
}
`, tryThis: ['Try a home network: 192.168.0.42/24.', 'Try 10.0.0.1/8: 16,777,214 usable hosts.', 'Try 203.0.113.9/30 (a link between two routers: 2 hosts) and /32 (a single host).'] },
    { t: 'sub', text: 'Colours: 0xRRGGBB and RGB565' },
    { t: 'p', text: 'A web colour packs three bytes into one number. Small LCDs on Arduino and ESP32 boards use **RGB565** instead: 16 bits per pixel, 5 for red, 6 for green (the eye is most sensitive to green), 5 for blue. It halves the memory and the SPI traffic compared with 24-bit colour, at the cost of fewer shades.' },
    { t: 'example', id: 'memory-131', title: 'RGB565 pack and unpack', stdin: '#FF8800',
      explain: 'Shifts and masks extract r 255, g 136, b 0. Packing keeps the top bits of each: red `11111`, green `100010`, blue `00000`, giving the 16-bit pixel `0xFC40`. Unpacking stretches the fields back to 8 bits by repeating their top bits in the gap, which gives `#FF8A00`: green came back as 138, not 136, because its 2 lowest bits were thrown away. That small loss is the price of 16-bit colour.',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int colour;
    if (scanf("#%x", &colour) != 1 || colour > 0xFFFFFF)
        return 1;

    unsigned int r = colour >> 16 & 0xFF;   // 0xRRGGBB: extract each byte
    unsigned int g = colour >> 8 & 0xFF;
    unsigned int b = colour & 0xFF;
    printf("#%06X -> r %3u  g %3u  b %3u\\n", colour, r, g, b);

    // pack: keep the top 5, 6 and 5 bits and put them side by side
    unsigned int px = (r >> 3) << 11 | (g >> 2) << 5 | (b >> 3);
    printf("RGB565 pixel: 0x%04X = ", px);
    for (int i = 15; i >= 0; i--) {
        putchar(px >> i & 1 ? '1' : '0');
        if (i == 11 || i == 5)
            putchar(' ');                   // rrrrr gggggg bbbbb
    }
    putchar('\\n');

    // unpack: take the fields out again and stretch them back to 8 bits
    unsigned int r5 = px >> 11 & 0x1F, g6 = px >> 5 & 0x3F, b5 = px & 0x1F;
    unsigned int r8 = r5 << 3 | r5 >> 2;    // copy the top bits into the gap
    unsigned int g8 = g6 << 2 | g6 >> 4;
    unsigned int b8 = b5 << 3 | b5 >> 2;
    printf("back to 8 bits: r %3u  g %3u  b %3u  = #%02X%02X%02X\\n", r8, g8, b8, r8, g8, b8);
    return 0;
}
`, tryThis: ['Try #FFFFFF and #000000: both survive exactly.', 'Try #1098AD, the colour of this lesson, and see how far each channel moves.', 'Try #070307: values below 8 (4 for green) all become 0.'] },
    { t: 'sub', text: 'XOR checksums and parity' },
    { t: 'p', text: 'XOR has two useful properties: `a ^ a` is 0, and XOR-ing in a byte twice undoes it. XOR-ing all bytes of a message gives a one-byte checksum; if any single bit changes in transit, the checksum changes. GPS receivers send **NMEA** sentences like `$PMTK220,1000*1F`: the two hex digits after `*` are the XOR of every character between `$` and `*`. A **parity bit** is the same idea for one byte: it makes the number of 1 bits even, so a single flipped bit on a serial line is detected.' },
    { t: 'example', id: 'memory-134', title: 'NMEA checksum and parity bits', stdin: '$PMTK220,1000*1F',
      explain: 'For each character the program prints its hex code, its bits, the even-parity bit (1 when the byte has an odd number of 1s) and the running XOR. `P` (0x50) starts the sum at 50, `M` (0x4D) gives `50 ^ 4D` = 1D, and so on until the last `0` leaves `1F`. That matches the `1F` in the sentence, so it prints `OK`. Notice the three `0` characters at the end: each one flips the sum between 2F and 1F.',
      code: `#include <stdio.h>

int main(void)
{
    int c;
    unsigned int sum = 0;
    while ((c = getchar()) != EOF && c != '$')     // skip to the start marker
        ;
    printf("char hex  bits      parity  running XOR\\n");
    while ((c = getchar()) != EOF && c != '*' && c != '\\n') {
        int ones = 0;
        for (int i = 0; i < 8; i++)
            ones += c >> i & 1;                     // count the 1 bits
        sum ^= (unsigned int)c;                     // XOR it into the checksum
        printf("  %c  %02X   ", c, c);
        for (int i = 7; i >= 0; i--)
            putchar(c >> i & 1 ? '1' : '0');
        printf("  %d       %02X\\n", ones % 2, sum);
    }
    unsigned int given;
    printf("checksum: %02X\\n", sum);
    if (c == '*' && scanf("%2x", &given) == 1)
        printf("sentence says %02X: %s\\n", given, given == sum ? "OK" : "CORRUPTED");
    return 0;
}
`, tryThis: ['Change `1000` to `1001`: the computed checksum changes and the program says CORRUPTED.', 'Swap two characters, e.g. `PMTK202`: XOR does not notice reordering. Stronger checks such as CRC do.', 'Try `$PMTK605*31`, the GPS "query firmware version" command.'] },

    { t: 'h', slug: 'memory-and-addresses', text: 'Memory and addresses', id: 'memory-addresses' },
    { t: 'p', text: 'While a program runs, its variables live in **memory** (RAM). Think of memory as one very long row of bytes. Each byte has a number, its **address**, counting up from 0. The CPU reads or writes memory by sending an address: "give me the byte at 1000", "store this at 1001".' },
    { t: 'p', text: 'A value bigger than one byte occupies several **consecutive** bytes. If a 4-byte `int x` is placed at address 1000, it uses bytes 1000, 1001, 1002 and 1003, and the next free byte is 1004. The **address of a variable** is the address of its first (lowest) byte; the type tells the compiler how many bytes follow ([[why-types]]).' },
    { t: 'table', head: ['Address', '1000', '1001', '1002', '1003', '1004'], rows: [
      ['Belongs to', '`int x`', '`int x`', '`int x`', '`int x`', '`char c`'],
    ] },
    { t: 'sub', text: '&x: the address of x' },
    { t: 'p', text: 'In C, `&x` means "the address of x". You have already seen it in `scanf("%d", &x)`: `scanf` cannot return the value into `x` by itself, so you give it the address and it writes the bytes there. `printf` can print an address with `%p` ([[fmt:p]]):' },
    { t: 'code', caption: 'Possible output: x lives at 0x7ffd4b2c1a3c (different on every run)', code: `int x = 2026;
printf("x lives at %p\\n", (void *)&x);    // %p wants a void * address
printf("x uses %zu bytes\\n", sizeof x);   // 4 on gcc / x86-64` },
    { t: 'p', text: 'The examples on this site never print addresses, because they change from run to run. Two reasons: the operating system gives each program its own private numbering (**virtual addresses**), and Linux deliberately places the stack at a random position on each start (**address space layout randomisation**, a security measure). What stays the same is the layout *relative* to the variable: its bytes are consecutive and the variable uses `sizeof x` of them ([[sizeof]]).' },
    { t: 'note', tone: 'info', title: 'How big is an address?', text: 'On a 64-bit system an address is itself a 64-bit (8-byte) number, which is why `%p` prints up to 16 hex digits. Values that store addresses are called pointers; they come later in the course.' },
    { t: 'sub', text: 'Addresses on real machines' },
    { t: 'table', head: ['Machine', 'Address size', 'What the addresses point at'], rows: [
      ['PC or server, Intel/AMD x86-64', '64-bit registers; Linux uses 48 bits of virtual address', 'virtual memory: the OS maps each program\'s addresses to real RAM'],
      ['Raspberry Pi 4/5, Apple M-series, phones (64-bit ARM)', '64-bit', 'virtual memory, as on a PC'],
      ['STM32 board (ARM Cortex-M, 32-bit)', '32-bit, no virtual memory', 'one fixed map: flash, RAM, and hardware registers at fixed addresses (memory-mapped I/O)'],
      ['Arduino Uno (AVR ATmega328P, 8-bit)', '16-bit data addresses', '2 KB of RAM; the I/O registers such as `PORTB` also have data addresses'],
    ] },
    { t: 'p', text: 'On every one of these, memory is **byte-addressable**: each address names one byte, even if the CPU loads 4 or 8 bytes at once. That is why the next question matters: in which order do those bytes sit?' },

    { t: 'h', slug: 'byte-order-endianness', text: 'Byte order: endianness', id: 'endianness' },
    { t: 'p', text: 'A 4-byte value such as `0x12345678` consists of the bytes `12`, `34`, `56` and `78` (two hex digits per byte). `12` is the **most significant** byte (it holds the biggest place values) and `78` the **least significant**. When the value is stored at addresses 1000–1003, which byte goes first? Machines disagree:' },
    { t: 'visual', name: 'intInspector', preset: 'unsigned int' },
    { t: 'table', head: ['Address', '1000', '1001', '1002', '1003'], rows: [
      ['**Little-endian** (x86-64, ARM in practice, RISC-V)', '`78`', '`56`', '`34`', '`12`'],
      ['**Big-endian** (network protocols, IBM z, older PowerPC)', '`12`', '`34`', '`56`', '`78`'],
    ] },
    { t: 'p', text: 'Little-endian stores the least significant byte at the lowest address, so the bytes look reversed when you read memory left to right. Big-endian stores them in the order you write the number. The C standard does not choose an order; your gcc on x86-64 Linux is little-endian.' },
    { t: 'sub', text: 'Why two orders exist' },
    { t: 'list', items: [
      '**Little-endian** suits the hardware: addition starts at the low byte and carries upwards, and the low byte sits at the same address whatever the width, so reading a 4-byte value as 1 or 2 bytes gives its low part. Intel\'s early 8-bit and 16-bit chips chose it, and x86 has kept it ever since.',
      '**Big-endian** suits people and protocols: a hex dump reads like the number, and the most significant byte arrives first, so a router can compare or sort values byte by byte as they come in. Motorola 68000, IBM mainframes and the Internet protocols chose it.',
      'Neither is faster today. The order only becomes **your** problem when bytes leave a variable: written to a file, sent over a network, or received from a sensor. Inside one program, `x + 1` works the same either way.',
    ] },
    { t: 'p', text: 'Pick a type and a value below, see its bytes at consecutive addresses, and flip between little- and big-endian to watch the order change.' },
    { t: 'visual', name: 'memoryBytes' },

    { t: 'h', slug: 'seeing-the-bytes-of-an-int', text: 'Seeing the bytes of an int' },
    { t: 'p', text: 'To look at the bytes, the next example copies the int into `unsigned char bytes[4]`: an **array**, a row of 4 one-byte boxes numbered 0 to 3 (arrays get their own lesson later). `memcpy` ([[fn:memcpy-memmove]]) copies the bytes exactly as they lie in memory, so `bytes[0]` is the byte at the lowest address.' },
    { t: 'example', id: 'memory-157', title: 'Which byte comes first?', stdin: '12345678',
      explain: 'The input is read as hex. On gcc / x86-64 Linux the lowest address holds `78`, the least significant byte: `+0: 78`, `+1: 56`, `+2: 34`, `+3: 12`, followed by `little-endian`.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    unsigned int n;
    if (scanf("%x", &n) != 1)               // read the value in hex
        return 1;

    unsigned char bytes[sizeof n];          // one box per byte of n
    memcpy(bytes, &n, sizeof n);            // copy n's bytes in memory order

    printf("0x%08X is stored as:\\n", n);
    for (size_t i = 0; i < sizeof n; i++)
        printf("  address +%zu: %02X\\n", i, bytes[i]);

    if (bytes[0] == n % 256)                // lowest byte first?
        printf("little-endian\\n");
    else
        printf("big-endian\\n");
    return 0;
}
`, tryThis: ['Type FF: only the byte at +0 is non-zero.', 'Type 100 (hex for 256): the 1 moves to address +1.', 'Type DEADBEEF and predict the order before running.'] },
    { t: 'example', id: 'memory-158', edge: true, title: 'The bytes of 256 and of -1', stdin: '256 -1',
      explain: 'Predict first. 256 is `0x00000100`, so on little-endian x86-64 its bytes are `00 01 00 00`: the 1 sits in the second byte, not the last. -1 is all bits set (`FF FF FF FF`) because of how negative numbers are stored ([[twos-complement]]), so its byte order is invisible.',
      code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    unsigned char bytes[sizeof a];

    memcpy(bytes, &a, sizeof a);
    printf("%4d -> %02X %02X %02X %02X\\n", a, bytes[0], bytes[1], bytes[2], bytes[3]);

    memcpy(bytes, &b, sizeof b);
    printf("%4d -> %02X %02X %02X %02X\\n", b, bytes[0], bytes[1], bytes[2], bytes[3]);
    return 0;
}
`, tryThis: ['Try 65535 and 65536.', 'Try -2 and -256.'] },

    { t: 'h', slug: 'endianness-on-real-hardware', text: 'Endianness on real hardware' },
    { t: 'p', text: 'Almost every CPU you will program today is little-endian. Big-endian lives on in network protocols, file formats and some servers and routers. Here is where common hardware stands:' },
    { t: 'table', head: ['Hardware', 'Byte order', 'Notes'], rows: [
      ['Intel / AMD x86-64 (PCs, laptops, most servers)', 'little', 'byte-addressable, 64-bit registers; reads unaligned data in hardware'],
      ['ARM: Raspberry Pi, Apple M-series Macs, Android and iPhone, STM32 (Cortex-M)', 'little in practice', 'the architecture is bi-endian (can be switched), but these systems all run little-endian'],
      ['RISC-V boards (and ESP32-C3/C6)', 'little', 'the RISC-V standard is little-endian'],
      ['ESP32 (Xtensa cores)', 'little', 'Wi-Fi microcontroller used in many IoT devices'],
      ['AVR: Arduino Uno (ATmega328P, 8-bit)', 'little in practice', 'registers are 8-bit; avr-gcc stores `int` (2 bytes) and `long` (4 bytes) low byte first'],
      ['IBM z mainframes', 'big', 'banks and airlines still run them'],
      ['PowerPC Macs (G3/G4/G5), many MIPS-based home routers', 'big', 'why old Mac files and router firmware tools have byte-order code'],
    ] },
    { t: 'sub', text: 'Swapping bytes: one instruction on x86-64' },
    { t: 'p', text: 'Because converting between the two orders is so common, CPUs have instructions for it. x86-64 has `bswap` (reverse the 4 or 8 bytes of a register) and, on newer Intel and AMD chips, `movbe` (load or store with the bytes reversed). ARM has `REV` (reverse 4 bytes) and `REV16` (swap the bytes inside each 16-bit half). In C you write either the shift version or gcc\'s `__builtin_bswap32`; with `-O2`, gcc turns both into a single `bswap` on x86-64.' },
    { t: 'example', id: 'memory-164', title: 'Check the byte order and swap it', stdin: 'DEADBEEF',
      explain: 'On x86-64 (little-endian) the first line is `compiled for a little-endian CPU` (gcc defines `__BYTE_ORDER__` for the target), and the bytes in memory are `EF BE AD DE`: reversed. Both swaps give `0xEFBEADDE`. The shift version moves each byte to its mirror position: the top byte `>> 24` to the bottom, the bottom byte `<< 24` to the top, and the two middle bytes by 8 places, with `&` masks keeping only the byte that belongs there.',
      code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    uint32_t n;
    if (scanf("%x", &n) != 1)
        return 1;

#if __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__     // gcc's own macros
    printf("compiled for a little-endian CPU\\n");
#else
    printf("compiled for a big-endian CPU\\n");
#endif

    unsigned char b[4];
    memcpy(b, &n, 4);                              // bytes in memory order
    printf("0x%08X in memory: %02X %02X %02X %02X\\n", n, b[0], b[1], b[2], b[3]);

    uint32_t by_hand = (n >> 24)                   // byte 3 -> byte 0
                     | ((n >> 8) & 0x0000FF00u)    // byte 2 -> byte 1
                     | ((n << 8) & 0x00FF0000u)    // byte 1 -> byte 2
                     | (n << 24);                  // byte 0 -> byte 3
    printf("swapped by shifts : 0x%08X\\n", by_hand);
    printf("__builtin_bswap32 : 0x%08X\\n", __builtin_bswap32(n));
    return 0;
}
`, tryThis: ['Try 12345678 and 000000FF.', 'Swap twice in your head: swapping 0xEFBEADDE gives back 0xDEADBEEF.', 'Try 11111111. Why does swapping change nothing?'] },

    { t: 'h', slug: 'bugs-that-byte-order-causes-and-the-fix', text: 'Bugs that byte order causes, and the fix' },
    { t: 'p', text: '**Scenario:** you write a tool that prints the size of a PNG image. The PNG format stores every number big-endian. Your laptop is little-endian x86-64. The first 24 bytes of a 1920 × 1080 PNG are:' },
    { t: 'table', head: ['Offset', 'Bytes (hex)', 'Meaning'], rows: [
      ['0–7', '`89 50 4E 47 0D 0A 1A 0A`', 'signature (`50 4E 47` is "PNG" in ASCII)'],
      ['8–11', '`00 00 00 0D`', 'length of the first chunk: 13'],
      ['12–15', '`49 48 44 52`', 'chunk type "IHDR"'],
      ['16–19', '`00 00 07 80`', 'width: 0x780 = 1920, big-endian'],
      ['20–23', '`00 00 04 38`', 'height: 0x438 = 1080, big-endian'],
    ] },
    { t: 'example', id: 'memory-168', title: 'Reading a PNG header: the bug and the fix', stdin: '89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52 00 00 07 80 00 00 04 38',
      explain: 'The bytes are read from the input as hex text, as if they came from a file. On x86-64 (little-endian) the naive `memcpy` puts `00` in the lowest byte and `80` in the highest, giving `width 2147942400, height 939786240`: garbage that would make the program try to allocate gigabytes. The shift version builds the number from the most significant byte down and prints `width 1920, height 1080`. It would print the same on a big-endian machine, because it never depends on how the host stores a `uint32_t`.',
      code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void)
{
    unsigned char f[24];                    // the first 24 bytes of the file
    for (int i = 0; i < 24; i++)
        if (scanf("%hhx", &f[i]) != 1)
            return 1;

    if (memcmp(f, "\\x89PNG", 4) != 0) {
        printf("not a PNG file\\n");
        return 1;
    }

    uint32_t w, h;                          // BUG: copies bytes in file order
    memcpy(&w, &f[16], 4);                  // and lets the host interpret them
    memcpy(&h, &f[20], 4);
    printf("naive  : width %u, height %u\\n", w, h);

    w = (uint32_t)f[16] << 24 | (uint32_t)f[17] << 16 |   // FIX: say which
        (uint32_t)f[18] << 8  | f[19];                     // byte is which
    h = (uint32_t)f[20] << 24 | (uint32_t)f[21] << 16 |
        (uint32_t)f[22] << 8  | f[23];
    printf("correct: width %u, height %u\\n", w, h);
    return 0;
}
`, tryThis: ['Change the width bytes to `00 00 0F 00` (3840, a 4K image).', 'Change the first byte from 89 to 88: the signature check fails.', 'Change the height bytes to `00 00 00 01`. Naive reading gives 16777216: a 1-pixel image looks 16 million pixels tall.'] },
    { t: 'note', tone: 'warn', title: 'Cast before shifting by 24', text: 'In `f[16] << 24` the byte is first promoted to `int` ([[integer-promotion]]). For a byte of `0x80` or more, the result does not fit in a signed `int`, which is undefined behaviour ([[signed-overflow]]). Casting each byte to `uint32_t` first makes the shift unsigned and always defined.' },
    { t: 'p', text: '**Little-endian formats** need the mirror image: `f[0] | f[1] << 8 | f[2] << 16 | (uint32_t)f[3] << 24`. You need it for BMP image headers, WAV audio headers and x86 machine code, where `mov eax, 0x12345678` is encoded as `B8 78 56 34 12`. TIFF files even say which order they use: they start with `II` (Intel, little-endian) or `MM` (Motorola, big-endian).' },

    { t: 'h', slug: 'reading-bytes-safely-memcpy-and-unions', text: 'Reading bytes safely: memcpy and unions' },
    { t: 'p', text: 'A common shortcut in older C code is to treat the address of some bytes as the address of an int and read through it. It uses pointers (they come later in the course), but you will see it in real code, so learn to recognise it:' },
    { t: 'code', caption: 'Bad and good ways to get a 4-byte number out of a byte buffer', code: `uint32_t v1 = *(uint32_t *)&f[17];    // BAD: may be misaligned, undefined behaviour

uint32_t v2;
memcpy(&v2, &f[17], 4);               // OK: copies the bytes, any address
                                      // (still host byte order: see the byte-order bugs page)` },
    { t: 'list', items: [
      '**Alignment.** A 4-byte value is *aligned* when its address is a multiple of 4. `&f[17]` usually is not. x86-64 handles unaligned loads in hardware, so the bug hides on your PC. A Cortex-M0/M0+ (ARMv6-M, used in many cheap boards) raises a HardFault and the board stops; older ARM cores and SPARC fault or load wrong data. Code that worked on the laptop crashes on the device.',
      '**The C standard says undefined.** Reading through a misaligned pointer, or reading bytes as a different type this way (the *strict aliasing* rule), is undefined behaviour. gcc\'s optimiser may assume it never happens, so it can break even on x86-64.',
      '**`memcpy` costs nothing.** For a fixed 4-byte copy, gcc emits one ordinary load instruction where the CPU allows it. It is the portable way to say "these bytes are a `uint32_t`".',
      '**Byte order is still the host\'s.** Neither version fixes endianness; for file and network data use the shifts or `ntohl` ([[network-byte-order]]).',
    ] },
    { t: 'example', id: 'memory-175', edge: true, title: 'A union: two views of the same bytes', stdin: '0A0B0C0D',
      explain: 'A `union` ([[kw:union]]) stores all its members in the same bytes, so `u.word` and `u.byte` are two views of one 4-byte box. Copy the pattern for now; unions are covered with structs later. On x86-64 (little-endian) `0x0A0B0C0D` shows bytes `0D 0C 0B 0A`. Then the program writes the bytes `01 00 00 00` and reads the word: `1`, because the first byte is the least significant one. A big-endian machine would print `16777216` (0x01000000). Reading a union member other than the one last written is allowed in C (not in C++).',
      code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    union {
        uint32_t      word;                 // view 1: one 32-bit number
        unsigned char byte[4];              // view 2: its 4 bytes
    } u;

    if (scanf("%x", &u.word) != 1)
        return 1;
    printf("word 0x%08X -> bytes %02X %02X %02X %02X\\n",
           u.word, u.byte[0], u.byte[1], u.byte[2], u.byte[3]);

    u.byte[0] = 1;                          // write the bytes 01 00 00 00
    u.byte[1] = 0;
    u.byte[2] = 0;
    u.byte[3] = 0;
    printf("bytes 01 00 00 00 -> word %u\\n", u.word);
    return 0;
}
`, tryThis: ['Predict the bytes of 0x00000100 before running.', 'Change the second part to write `00 00 00 01`. What word do you get on x86-64?'] },

    { t: 'h', slug: 'talking-to-the-network', text: 'Talking to the network', id: 'network-byte-order' },
    { t: 'p', text: 'One complete packet field is worked through byte by byte in the Exact-width types lesson: the bytes `0x81 0x00` becoming the VLAN marker 0x8100 ([[vlan-packet]]). This page covers the conversions you need for any field.' },
    { t: 'p', text: 'The Internet protocols were defined in the late 1970s and early 1980s, when many of the machines on the network were big-endian, and they fixed one order for every multi-byte field: big-endian, called **network byte order**. Every IPv4, TCP and UDP header uses it, whatever CPU sent the packet.' },
    { t: 'p', text: 'POSIX systems (Linux, macOS) give you four converters in `<arpa/inet.h>`: `htons` and `htonl` (**h**ost **to** **n**etwork, **s**hort = 16-bit, **l**ong = 32-bit) before sending, `ntohs` and `ntohl` after receiving. On a big-endian host they do nothing; on x86-64 and ARM they swap the bytes. Write them every time and the same code is correct on both.' },
    { t: 'example', id: 'memory-179', title: 'What htons and htonl do to the bytes', stdin: '8080 192.168.1.10',
      explain: 'Port 8080 is `0x1F90`. On x86-64 (little-endian) it sits in memory as `90 1F`; after `htons` the bytes are `1F 90`, the order the TCP header needs. The address 192.168.1.10 is `0xC0A8010A`: in host memory `0A 01 A8 C0`, after `htonl` `C0 A8 01 0A`, which is exactly the dotted order you typed. (`inet_pton` converts the text to network order for you in real code.)',
      code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <arpa/inet.h>

int main(void)
{
    unsigned int port, a, b, c, d;
    if (scanf("%u %u.%u.%u.%u", &port, &a, &b, &c, &d) != 5 ||
        port > 65535 || a > 255 || b > 255 || c > 255 || d > 255)
        return 1;

    uint16_t p  = (uint16_t)port;
    uint32_t ip = (uint32_t)a << 24 | b << 16 | c << 8 | d;
    uint16_t np = htons(p);                 // host to network, 16 bits
    uint32_t nip = htonl(ip);               // host to network, 32 bits
    unsigned char m[4];

    printf("port %u = 0x%04X\\n", port, port);
    memcpy(m, &p, 2);
    printf("  host memory : %02X %02X\\n", m[0], m[1]);
    memcpy(m, &np, 2);
    printf("  after htons : %02X %02X\\n", m[0], m[1]);

    printf("address %u.%u.%u.%u = 0x%08X\\n", a, b, c, d, ip);
    memcpy(m, &ip, 4);
    printf("  host memory : %02X %02X %02X %02X\\n", m[0], m[1], m[2], m[3]);
    memcpy(m, &nip, 4);
    printf("  after htonl : %02X %02X %02X %02X\\n", m[0], m[1], m[2], m[3]);
    return 0;
}
`, tryThis: ['Try port 80 (HTTP) and 443 (HTTPS).', 'Try the address 10.0.0.1.', 'Try port 257 (0x0101): why do both lines look the same?'] },
    { t: 'example', id: 'memory-180', title: 'Decode a captured IPv4 header', stdin: '45 00 00 73 00 00 40 00 40 11 B8 61 C0 A8 00 01 C0 A8 00 C7',
      explain: 'These 20 bytes are an IPv4 header as Wireshark shows it. Byte 0 packs two 4-bit fields: `0x45` is version 4 and header length 5 words (20 bytes), split with `>> 4` and `& 0x0F`. Bytes 2–3 are the total length `00 73`: `ntohs` gives 115, while using the raw value on x86-64 gives 29440 (`0x7300`). TTL is 64, protocol 17 is UDP, and the addresses are 192.168.0.1 → 192.168.0.199. Single bytes need no conversion: byte order only affects multi-byte fields.',
      code: `#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <arpa/inet.h>

int main(void)
{
    unsigned char h[20];                    // one IPv4 header, as captured
    for (int i = 0; i < 20; i++)
        if (scanf("%hhx", &h[i]) != 1)
            return 1;

    uint16_t raw;
    memcpy(&raw, &h[2], 2);                 // bytes 2-3: total length

    printf("version     : %u\\n", h[0] >> 4);              // high 4 bits
    printf("header      : %u bytes\\n", (h[0] & 0x0F) * 4); // low 4 bits, in words
    printf("total length: %u bytes (raw, unconverted: %u)\\n", ntohs(raw), raw);
    printf("TTL         : %u\\n", h[8]);
    printf("protocol    : %u (%s)\\n", h[9],
           h[9] == 6 ? "TCP" : h[9] == 17 ? "UDP" : h[9] == 1 ? "ICMP" : "other");
    printf("source      : %u.%u.%u.%u\\n", h[12], h[13], h[14], h[15]);
    printf("destination : %u.%u.%u.%u\\n", h[16], h[17], h[18], h[19]);
    return 0;
}
`, tryThis: ['Change byte 9 from 11 to 06: the packet becomes TCP.', 'Change bytes 2-3 to `05 DC` (1500, the usual Ethernet maximum).', 'Change byte 8 (TTL) to 01: a router that receives it must drop it and reply with an ICMP "time exceeded" (this is how `traceroute` works).'] },

    { t: 'h', slug: 'sending-data-to-files-and-other-machines', text: 'Sending data to files and other machines' },
    { t: 'p', text: '**Scenario:** an STM32 sensor board sends a reading (sensor id, temperature, time) to a Raspberry Pi or a PC server, or your program saves it to a file that another program reads later. The tempting code sends the variable\'s bytes as they are:' },
    { t: 'code', caption: 'The classic mistake (structs come later in the course; just recognise the pattern)', code: `struct reading {
    uint16_t sensor_id;      // 2 bytes, then 2 invisible padding bytes
    int32_t  temp_centi;     // 4 bytes in the HOST's byte order
    uint32_t time;           // 4 bytes in the HOST's byte order
};
struct reading r = { 7, -1250, 1700000000 };
send(sock, &r, sizeof r, 0);   // 12 bytes, layout chosen by this compiler
fwrite(&r, sizeof r, 1, f);    // same problem in a file` },
    { t: 'list', items: [
      '**Byte order:** the bytes are in the sender\'s order. It happens to work between two little-endian machines, then breaks against a big-endian router, mainframe or protocol.',
      '**Padding:** the compiler inserts gap bytes so `temp_centi` is aligned. Another compiler or CPU may pad differently, so the receiver reads fields at the wrong offsets.',
      '**Type sizes:** a field declared `long` is 8 bytes on Linux x86-64 but 4 bytes on Windows and on 32-bit ARM. Use exact-width types ([[exact-width-types]]).',
    ] },
    { t: 'p', text: 'The fix is to **serialise**: decide the format once (which field at which offset, how many bytes, which order), and write each field byte by byte with shifts. The receiver decodes with the mirror shifts. Protocols, file formats and databases (SQLite stores its integers big-endian) all work this way.' },
    { t: 'example', id: 'memory-186', title: 'Serialise a sensor reading into 8 big-endian bytes', stdin: '7 -1250 1700000000',
      explain: 'The message format is fixed: 2 bytes id, 2 bytes temperature in hundredths of a degree, 4 bytes time, all big-endian, no padding. -1250 becomes the 16-bit pattern `0xFB1E` (the same bits, read as unsigned: 64286), and 1700000000 is `0x6553F100`. The bytes are `00 07 FB 1E 65 53 F1 00` on every machine that runs this code. The receiver part rebuilds the values with the mirror shifts and gets id 7, temperature -1250 and time 1700000000 back.',
      code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    unsigned int id;
    int temp;                               // hundredths of a degree: -1250 = -12.50 C
    unsigned long time;
    if (scanf("%u %d %lu", &id, &temp, &time) != 3 ||
        id > 65535 || temp < -32768 || temp > 32767 || time > 4294967295ul)
        return 1;

    uint16_t t16 = (uint16_t)temp;          // same 16 bits, as unsigned
    unsigned char msg[8];                   // the wire format

    msg[0] = id >> 8;          msg[1] = id & 0xFF;
    msg[2] = t16 >> 8;         msg[3] = t16 & 0xFF;
    msg[4] = time >> 24 & 0xFF;
    msg[5] = time >> 16 & 0xFF;
    msg[6] = time >> 8 & 0xFF;
    msg[7] = time & 0xFF;

    printf("message bytes:");
    for (int i = 0; i < 8; i++)
        printf(" %02X", msg[i]);
    printf("\\n");

    // --- receiver side: rebuild each field from the bytes ---
    unsigned int r_id = (unsigned int)msg[0] << 8 | msg[1];
    unsigned int r_t  = (unsigned int)msg[2] << 8 | msg[3];
    int r_temp = r_t > 32767 ? (int)r_t - 65536 : (int)r_t;   // back to signed
    unsigned long r_time = (unsigned long)msg[4] << 24 | (unsigned long)msg[5] << 16 |
                           (unsigned long)msg[6] << 8  | msg[7];
    printf("receiver: id %u, temperature %d, time %lu\\n", r_id, r_temp, r_time);
    return 0;
}
`, tryThis: ['Try a positive temperature such as 2350 (23.50 C).', 'Try id 258: the first two bytes become `01 02`.', 'Try time 0 and time 4294967295 (the largest 32-bit value; it runs out in the year 2106).'] },

    ...memoryAssessment,

    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Network', title: 'Packets and Wireshark', text: 'Every IPv4, TCP and UDP header is big-endian. Network code calls `htons`/`htonl` before sending and `ntohs`/`ntohl` after receiving; Wireshark shows the raw bytes in hex.' },
      { icon: 'FileImage', title: 'File formats', text: 'PNG, JPEG and Java `.class` files (which start with `CA FE BA BE`) are big-endian; BMP and WAV headers are little-endian; TIFF says which with `II` or `MM`. A file parser must know the order of every field.' },
      { icon: 'Cpu', title: 'Microcontroller registers', text: 'On Arduino, STM32 and ESP32 boards each bit of a hardware register controls a pin, a clock or an interrupt. Datasheets list registers at hex addresses and you change them with `|`, `&` and `~`.' },
      { icon: 'Lock', title: 'File permissions', text: 'Unix permissions are three 3-bit groups (owner, group, others), which is why they are written in octal: `chmod 755` means rwx r-x r-x.' },
      { icon: 'Terminal', title: 'Debuggers and crash dumps', text: '`gdb`, `xxd` and kernel crash logs show addresses and memory as hex bytes. On x86-64 and ARM a number in a memory dump reads backwards, because they are little-endian.' },
      { icon: 'Database', title: 'Portable data', text: 'Save files, databases (SQLite stores integers big-endian) and messages between an embedded board and a server use a fixed byte format written with shifts, never raw structs.' },
    ] },
  ],
};
