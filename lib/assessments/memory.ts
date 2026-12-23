import type { Block } from '../lessons';

export const memoryAssessment: Block[] = [
  { t: 'h', slug: 'memory-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'This page checks that you can move between decimal, binary, hex and octal, use the bitwise operators and masks, and put bytes together in the right order. Each exercise is graded by compiling your program with `gcc -std=c17 -Wall -Wextra`, running it on several inputs and comparing its output and exit status with the reference solution.' },

  { t: 'exercise', id: 'asm-memory-ex-hex-octal', kind: 'complete', level: 'easy', title: 'Print one number in hex and octal',
    task: 'The program reads a whole number and already prints it in decimal. Complete the TODO so that it also prints it in hex (upper-case digits, with `0x` in front) and in octal (with a leading `0`). For the input `493` it prints:\n\n```\ndecimal: 493\nhex    : 0x1ED\noctal  : 0755\n```',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned int n;
    if (scanf("%u", &n) != 1) {
        printf("enter a whole number\\n");
        return 1;
    }
    printf("decimal: %u\\n", n);
    /* TODO: print the hex line and the octal line */
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned int n;
    if (scanf("%u", &n) != 1) {
        printf("enter a whole number\\n");
        return 1;
    }
    printf("decimal: %u\\n", n);
    printf("hex    : 0x%X\\n", n);
    printf("octal  : 0%o\\n", n);
    return 0;
}
`,
    tests: [
      { stdin: '493\n', label: 'chmod 755' },
      { stdin: '255\n', label: 'one full byte' },
      { stdin: '4096\n', label: 'page size' },
      { stdin: '0\n', label: 'zero' },
      { stdin: 'ten\n', label: 'not a number' },
    ],
    hints: ['`%X` prints hex with upper-case digits; `%o` prints octal.', 'Neither specifier adds a prefix by itself, so write `0x` and `0` in the format string.'],
    explain: 'Inside the program there is one value; only the printed text changes base. 493 is `1 1110 1101` in binary: grouped in 4s that is `1ED`, grouped in 3s `755`. For 0 the octal line prints `00`.' },

  { t: 'exercise', id: 'asm-memory-ex-precedence', kind: 'fix', level: 'medium', title: 'Permission bits read with the wrong precedence',
    task: 'The program reads one octal permission digit (0 to 7) and reports its read (4), write (2) and execute (1) bits. For `6` it should print:\n\n```\nread   : yes\nwrite  : yes\nexecute: no\n```\n\nbut it prints the wrong answers, and gcc warns "suggest parentheses around comparison". Fix the three tests so that the program compiles without warnings and gives the right answers.',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned int perm;
    if (scanf("%u", &perm) != 1 || perm > 7) {
        printf("enter a digit from 0 to 7\\n");
        return 1;
    }
    printf("read   : %s\\n", perm & 4 == 4 ? "yes" : "no");
    printf("write  : %s\\n", perm & 2 == 2 ? "yes" : "no");
    printf("execute: %s\\n", perm & 1 == 1 ? "yes" : "no");
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned int perm;
    if (scanf("%u", &perm) != 1 || perm > 7) {
        printf("enter a digit from 0 to 7\\n");
        return 1;
    }
    printf("read   : %s\\n", (perm & 4) == 4 ? "yes" : "no");
    printf("write  : %s\\n", (perm & 2) == 2 ? "yes" : "no");
    printf("execute: %s\\n", (perm & 1) == 1 ? "yes" : "no");
    return 0;
}
`,
    tests: [
      { stdin: '6\n', label: 'rw-' },
      { stdin: '7\n', label: 'rwx' },
      { stdin: '5\n', label: 'r-x' },
      { stdin: '4\n', label: 'r--' },
      { stdin: '0\n', label: 'no permissions' },
      { stdin: '9\n', label: 'not an octal digit' },
    ],
    hints: ['`==` binds tighter than `&`. How does the compiler group `perm & 4 == 4`?', 'It means `perm & (4 == 4)`, which is `perm & 1`. Write `(perm & 4) == 4`.'],
    explain: 'Because `==` is applied first, every test became `perm & 1`, so all three lines only looked at the execute bit. Brackets make the AND happen before the comparison.' },

  { t: 'exercise', id: 'asm-memory-ex-nibbles', kind: 'modify', level: 'medium', title: 'Split a byte into nibbles and show its hex',
    task: 'The program prints the 8 bits of a byte value, e.g. `10110110` for 182. Change it so that it puts a space between the two 4-bit groups and then shows the same byte in hex: for 182 it must print `1011 0110 = 0xB6`. Use two hex digits (`0x0F` for 15). Keep the error message for bad input.',
    starter: `#include <stdio.h>

int main(void)
{
    unsigned int b;
    if (scanf("%u", &b) != 1 || b > 255) {
        printf("enter a byte value from 0 to 255\\n");
        return 1;
    }
    for (int i = 7; i >= 0; i--)
        putchar((b >> i) & 1 ? '1' : '0');
    putchar('\\n');
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned int b;
    if (scanf("%u", &b) != 1 || b > 255) {
        printf("enter a byte value from 0 to 255\\n");
        return 1;
    }
    for (int i = 7; i >= 0; i--) {
        putchar((b >> i) & 1 ? '1' : '0');
        if (i == 4)
            putchar(' ');
    }
    printf(" = 0x%02X\\n", b);
    return 0;
}
`,
    tests: [
      { stdin: '182\n', label: 'the worked example' },
      { stdin: '15\n', label: 'low nibble only' },
      { stdin: '240\n', label: 'high nibble only' },
      { stdin: '255\n', label: 'all ones' },
      { stdin: '0\n', label: 'zero' },
      { stdin: '256\n', label: 'too big for a byte' },
    ],
    hints: ['After printing bit 4 (the lowest bit of the high nibble), print a space.', 'Replace the final `putchar(\'\\n\')` with `printf(" = 0x%02X\\n", b);`: `%02X` pads to two digits.'],
    explain: 'Each group of 4 bits is exactly one hex digit, so `1011 0110` reads straight off as `B 6`. `%02X` keeps the leading zero so the byte always shows as two hex digits.' },

  { t: 'exercise', id: 'asm-memory-ex-ipv4-pack', kind: 'write', level: 'medium', title: 'Pack an IPv4 address into one 32-bit number',
    task: 'Write a program that reads an IPv4 address in dotted form, such as `192.168.1.10`, and packs its four bytes into one 32-bit value, the first byte at the top (bits 24 to 31). Print it in hex (8 upper-case digits) and in decimal:\n\n```\n192.168.1.10 = 0xC0A8010A = 3232235786\n```\n\nRead with `scanf("%u.%u.%u.%u", ...)`. If fewer than four numbers are read or any part is above 255, print `invalid address` and return 1.',
    starter: `#include <stdio.h>

int main(void)
{
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned int a, b, c, d;
    if (scanf("%u.%u.%u.%u", &a, &b, &c, &d) != 4 || a > 255 || b > 255 || c > 255 || d > 255) {
        printf("invalid address\\n");
        return 1;
    }
    unsigned int ip = a << 24 | b << 16 | c << 8 | d;
    printf("%u.%u.%u.%u = 0x%08X = %u\\n", a, b, c, d, ip, ip);
    return 0;
}
`,
    tests: [
      { stdin: '192.168.1.10\n', label: 'home network address' },
      { stdin: '10.0.0.1\n', label: 'leading zero bytes in hex' },
      { stdin: '255.255.255.255\n', label: 'broadcast: all ones' },
      { stdin: '0.0.0.0\n', label: 'all zeros' },
      { stdin: '192.168.300.1\n', label: 'part above 255' },
      { stdin: '192.168.1\n', label: 'only three parts' },
    ],
    hints: ['Each part is one byte. Shift the first one left by 24, the second by 16, the third by 8, and combine them with `|`.', 'Use `unsigned int` so that shifting 192 into the top byte is well defined, and `%08X` to always print 8 hex digits.'],
    explain: 'Shifting moves each byte to its place, and since the four bytes do not overlap, `|` joins them. This big-endian layout is the order the address travels in a packet ([[network-byte-order]]).' },

  { t: 'exercise', id: 'asm-memory-ex-bmp-size', kind: 'write', level: 'hard', title: 'Decode the little-endian size fields of a BMP header',
    task: 'In a BMP image file, the width and height are 4-byte numbers stored **little-endian** (least significant byte first). Write a program that reads those 8 bytes as hex pairs (the width bytes, then the height bytes) and prints the image size. For the input `80 07 00 00 38 04 00 00` it prints:\n\n```\nwidth : 1920\nheight: 1080\npixels: 2073600\n```\n\nRead each byte with `scanf("%x", ...)`. If fewer than 8 values can be read or any is above `0xFF`, print `need 8 hex bytes` and return 1. Combine the bytes with shifts and `|` (do not copy them into an `int` with `memcpy`: the program must work on a big-endian machine too). Print `pixels` as an `unsigned long long`, since width × height can exceed 32 bits.',
    starter: `#include <stdio.h>

int main(void)
{
    return 0;
}
`,
    solution: `#include <stdio.h>

int main(void)
{
    unsigned int f[8];
    for (int i = 0; i < 8; i++) {
        if (scanf("%x", &f[i]) != 1 || f[i] > 0xFF) {
            printf("need 8 hex bytes\\n");
            return 1;
        }
    }
    unsigned int width  = f[0] | f[1] << 8 | f[2] << 16 | f[3] << 24;
    unsigned int height = f[4] | f[5] << 8 | f[6] << 16 | f[7] << 24;

    printf("width : %u\\n", width);
    printf("height: %u\\n", height);
    printf("pixels: %llu\\n", (unsigned long long)width * height);
    return 0;
}
`,
    tests: [
      { stdin: '80 07 00 00 38 04 00 00\n', label: 'full HD 1920 x 1080' },
      { stdin: '20 03 00 00 58 02 00 00\n', label: '800 x 600' },
      { stdin: '01 00 00 00 01 00 00 00\n', label: 'one pixel' },
      { stdin: '00 00 01 00 00 00 01 00\n', label: '65536 x 65536: more than 32 bits of pixels' },
      { stdin: '80 07 00 00 38 04\n', label: 'only 6 bytes' },
      { stdin: '80 07 00 00 138 04 00 00\n', label: 'value above 0xFF' },
    ],
    hints: ['Little-endian: the byte at the lowest offset is worth 1, the next 256 (shift by 8), then shift by 16 and by 24.', 'Store the bytes in `unsigned int` values so that `f[3] << 24` stays well defined even for bytes of `0x80` or more; multiply as `(unsigned long long)width * height`.'],
    explain: 'Building the value from shifts describes the file\'s byte order, not the CPU\'s, so it gives the same result on any machine ([[endianness]]). The cast before the multiplication makes the product 64-bit; without it 65536 × 65536 would wrap to 0 in 32 bits.' },

  { t: 'quiz', id: 'asm-memory-quiz', title: 'Bits, bytes and memory: assessment', questions: [
    { q: 'What does this program print?',
      code: `#include <stdio.h>

int main(void)
{
    printf("%x %o %d\\n", 255, 8, 010);
    return 0;
}
`, output: true,
      options: ['ff 10 8', 'FF 10 10', 'ff 8 10', '255 10 8'],
      answer: 0,
      why: '`%x` prints hex with lower-case digits (255 = `ff`), `%o` prints octal (8 = `10`), and the literal `010` has a leading zero, so it is octal: the value 8.',
      wrong: ['', '`%x` uses lower-case letters, and `010` is 8, not 10.', '`%o` prints 8 as `10`, and `010` is octal 8.', '`%x` converts to hex; it does not print decimal.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int a = 12, b = 10;     /* 1100 and 1010 */
    printf("%u %u %u\\n", a & b, a | b, a ^ b);
    return 0;
}
`, output: true,
      options: ['8 14 6', '8 14 2', '1 1 0', '22 14 6'],
      answer: 0,
      why: '`1100 & 1010` = `1000` (8), `1100 | 1010` = `1110` (14), `1100 ^ 1010` = `0110` (6): XOR keeps the bits that differ ([[bit-operators]]).',
      wrong: ['', 'XOR is 1 in **both** places where the bits differ: bits 1 and 2, giving 6.', 'These would be the results of the logical `&&`, `||` and `!=`; the bitwise operators work on every bit.', '22 is `a + b`; AND keeps only the bits that are 1 in both.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int x = 200;
    printf("%u %u %u\\n", x >> 3, 1u << 4, x & 7);
    return 0;
}
`, output: true,
      options: ['25 16 0', '25 16 7', '1600 16 0', '25 8 0'],
      answer: 0,
      why: 'For unsigned values `x >> 3` is x / 8 = 25, `1u << 4` is 2⁴ = 16, and `x & 7` is the remainder x % 8 = 0 because 200 = 25 × 8.',
      wrong: ['', '`x & 7` keeps the low 3 bits, which is the remainder of dividing by 8, here 0.', '`>>` shifts right, dividing; 1600 would be `x << 3`.', '`1u << 4` is 16; 8 would be `1u << 3`.'] },
    { q: 'What does this program print?',
      code: `#include <stdio.h>

int main(void)
{
    unsigned int flags = 0x0F;
    flags &= ~0x04u;     /* clear bit 2 */
    flags |= 0x80u;      /* set bit 7   */
    flags ^= 0x01u;      /* toggle bit 0 */
    printf("0x%02X\\n", flags);
    return 0;
}
`, output: true,
      options: ['0x8A', '0x8B', '0x0A', '0x8E'],
      answer: 0,
      why: '`0000 1111` → clear bit 2 → `0000 1011` → set bit 7 → `1000 1011` → toggle bit 0 → `1000 1010` = 0x8A.',
      wrong: ['', 'Bit 0 was 1, so toggling it turns it off.', 'Bit 7 was set by `|= 0x80u`.', 'Bit 2 was cleared and bit 0 toggled; 0x8E has bit 2 on and bit 0 off.'] },
    { q: 'On x86-64 (little-endian), the `int` value `0x12345678` is stored at addresses 1000 to 1003. Which byte is at address 1000?',
      options: ['`0x78`', '`0x12`', '`0x56`', '`0x87`'],
      answer: 0,
      why: 'Little-endian stores the **least** significant byte at the lowest address, so memory holds `78 56 34 12` from 1000 upward ([[endianness]]).',
      wrong: ['', '`0x12` comes first on a big-endian machine, and in network byte order.', '`0x56` is the second byte from the low end; it sits at 1001.', 'Bytes are reordered as whole bytes; the hex digits inside a byte are not reversed.'] },
    { q: 'A test is written `if (flags & MASK == MASK)`. How does C parse it?',
      options: ['`flags & (MASK == MASK)`, which is `flags & 1`', '`(flags & MASK) == MASK`, as intended', '`(flags && MASK) == MASK`', 'It does not compile: `&` needs brackets'],
      answer: 0,
      why: '`==` binds tighter than `&`, so the comparison happens first and gives 1. gcc warns with `-Wall`: "suggest parentheses around comparison". Write `(flags & MASK) == MASK`.',
      wrong: ['', 'That is what the programmer meant, but not the precedence C uses.', 'There is no `&&` here; `&` stays bitwise.', 'It compiles; the bug is silent apart from the warning.'] },
    { q: 'How many different values can a 10-bit field hold?',
      options: ['1024', '10', '100', '1000'],
      answer: 0,
      why: 'Each extra bit doubles the number of patterns, so N bits give 2^N: 2^10 = 1024.',
      wrong: ['', '10 is the number of bits, not of patterns.', '100 would be 10²; the base of the power is 2, not 10.', '1000 is 10³ (a decimal kilo); 2^10 is 1024.'] },
    { q: 'Why is hexadecimal used to show raw bytes, rather than decimal?',
      options: ['One hex digit is exactly 4 bits, so every byte is exactly two hex digits and byte boundaries stay visible', 'The CPU stores numbers in hexadecimal', 'Hex numbers take less memory than decimal ones', 'C cannot print bytes in decimal'],
      answer: 0,
      why: '16 = 2⁴, so `0xDEADBEEF` shows the four bytes `DE AD BE EF` at a glance; the decimal 3735928559 hides them ([[hexadecimal]]).',
      wrong: ['', 'The CPU stores bits; hex is only a way of writing them.', 'The base is a property of the text; the stored value is the same.', '`printf("%u", ...)` prints any byte in decimal.'] },
    { q: 'A program on x86-64 sends the port number 8080 (0x1F90) in a TCP header. In which byte order must it go on the wire, and which function converts it?',
      options: ['Big-endian (`1F 90`), converted with `htons`', 'Little-endian (`90 1F`), the CPU\'s own order, so no conversion', 'Big-endian, converted with `ntohl`', 'Whatever order the receiver uses; it is agreed per connection'],
      answer: 0,
      why: 'Internet protocols fix big-endian, network byte order, for every multi-byte field. `htons` (host to network, short) swaps the two bytes on a little-endian host ([[network-byte-order]]).',
      wrong: ['', 'The wire order does not depend on the sender\'s CPU; it is always big-endian.', '`ntohl` is for 32-bit values received from the network; a port is 16 bits sent out, so `htons`.', 'The order is fixed by the protocol for everyone.'] },
  ] },
];
