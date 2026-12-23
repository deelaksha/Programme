import type { Block } from '../lessons';

export const stdintAssessment: Block[] = [
  { t: 'h', slug: 'stdint-practice-and-assessment', text: 'Practice and assessment' },
  { t: 'p', text: 'Check that you can choose, print, read and combine exact-width integers and `size_t`. Each exercise is graded by compiling and running your program on several inputs and comparing its output with the reference solution.' },

  { t: 'exercise', id: 'asm-stdint-pri-macros', kind: 'complete', level: 'easy', title: 'Print exact-width variables with PRI macros',
    task: 'Four exact-width variables are declared and the first two are printed. Complete the two TODO lines with the right `<inttypes.h>` macros so that the output is exactly:\n`level = 200`\n`depth = -1200`\n`hits  = 4000000000`\n`bytes = -9000000000000`',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t  level = 200;
    int16_t  depth = -1200;
    uint32_t hits  = 4000000000u;
    int64_t  bytes = -9000000000000;

    printf("level = %" PRIu8 "\\n", level);
    printf("depth = %" PRId16 "\\n", depth);
    // TODO: print hits with the PRI macro for a uint32_t
    // TODO: print bytes with the PRI macro for an int64_t
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t  level = 200;
    int16_t  depth = -1200;
    uint32_t hits  = 4000000000u;
    int64_t  bytes = -9000000000000;

    printf("level = %" PRIu8 "\\n", level);
    printf("depth = %" PRId16 "\\n", depth);
    printf("hits  = %" PRIu32 "\\n", hits);
    printf("bytes = %" PRId64 "\\n", bytes);
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'PRIu32\\b', message: 'Print `hits` with `PRIu32`.' },
      { pattern: 'PRId64\\b', message: 'Print `bytes` with `PRId64`.' },
      { pattern: 'printf\\s*\\([^;]*\\bhits\\b', message: 'Print the variable `hits`.' },
      { pattern: 'printf\\s*\\([^;]*\\bbytes\\b', message: 'Print the variable `bytes`.' },
    ],
    hints: ['The macro name is `PRI`, then `d` (signed) or `u` (unsigned), then the number of bits.', 'Close the string before the macro and open a new one after it: `"hits  = %" PRIu32 "\\n"`.'],
    explain: '`PRIu32` and `PRId64` are string literals (`"u"` and `"ld"` on 64-bit Linux) that the compiler joins with the text around them, so each `printf` gets the specifier that matches the real type behind the typedef ([[printf-exact-width]]).' },

  { t: 'exercise', id: 'asm-stdint-file-size', kind: 'fix', level: 'easy', title: 'A 64-bit file size printed with the wrong macro',
    task: 'The program reads a file size in bytes into a `uint64_t` and prints it, then prints it in whole MiB. For `5000000000` it should print `size: 5000000000 bytes` and `      4768 MiB`, but the first line shows a much smaller number and gcc warns. Find the error and fix it so that the program compiles without warnings.',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint64_t size;
    if (scanf("%" SCNu64, &size) != 1) {
        printf("not a size\\n");
        return 1;
    }

    printf("size: %" PRIu32 " bytes\\n", size);
    printf("      %" PRIu64 " MiB\\n", size / (1024 * 1024));
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint64_t size;
    if (scanf("%" SCNu64, &size) != 1) {
        printf("not a size\\n");
        return 1;
    }

    printf("size: %" PRIu64 " bytes\\n", size);
    printf("      %" PRIu64 " MiB\\n", size / (1024 * 1024));
    return 0;
}
`,
    tests: [
      { stdin: '5000000000\n', label: '5 GB' },
      { stdin: '1048576\n', label: 'exactly 1 MiB' },
      { stdin: '0\n', label: 'empty file' },
      { stdin: '18446744073709551615\n', label: 'UINT64_MAX' },
      { stdin: 'big\n', label: 'not a number' },
    ],
    hints: ['Read the warning: which type does the first format expect, and which type is `size`?', 'The macro must match the variable: a `uint64_t` needs `PRIu64`.'],
    explain: '`PRIu32` expands to `"u"`, which tells `printf` to read a 32-bit `unsigned int`, but a 64-bit value was passed. That mismatch is undefined behaviour; on x86-64 it shows the low 32 bits (705032704 for 5000000000). `PRIu64` expands to `"lu"` here and matches.' },

  { t: 'exercise', id: 'asm-stdint-darken', kind: 'modify', level: 'medium', title: 'Darken uint8_t pixels without wrapping below zero',
    task: 'This program brightens four `uint8_t` pixels by 50 and stops at 255. Change it to **darken** them by 50 instead, stopping at 0: a pixel below 50 must become 0, not wrap around to a value near 255. The output must be `  10 ->   0`, ` 120 ->  70`, ` 250 -> 200` and `  40 ->   0`, one per line, in the same format.',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t pixels[] = { 10, 120, 250, 40 };

    for (int i = 0; i < 4; i++) {
        unsigned v   = pixels[i] + 50u;
        uint8_t  out = v > UINT8_MAX ? UINT8_MAX : (uint8_t)v;
        printf("%3" PRIu8 " -> %3" PRIu8 "\\n", pixels[i], out);
    }
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t pixels[] = { 10, 120, 250, 40 };

    for (int i = 0; i < 4; i++) {
        uint8_t out = pixels[i] < 50 ? 0 : (uint8_t)(pixels[i] - 50);
        printf("%3" PRIu8 " -> %3" PRIu8 "\\n", pixels[i], out);
    }
    return 0;
}
`,
    tests: [{}],
    requires: [
      { pattern: 'pixels\\s*\\[', message: 'Compute each output from the `pixels` array.' },
      { pattern: '50', message: 'Darken by 50 in the code.' },
    ],
    hints: ['Decide before you subtract: is the pixel smaller than 50?', 'Use `?:` to choose 0 for small pixels and `pixels[i] - 50` for the others, then convert to `uint8_t`.'],
    explain: 'Storing 10 − 50 straight into a `uint8_t` would wrap to 216. Testing `pixels[i] < 50` first means the subtraction is only done when the result fits, which is how image code clamps (saturates) at 0.' },

  { t: 'exercise', id: 'asm-stdint-ipv4', kind: 'write', level: 'medium', title: 'Convert a uint32_t to dotted IPv4 notation',
    task: 'Read an IPv4 address as one unsigned 32-bit number into a `uint32_t` (use `SCNu32`). Print it in dotted form, highest byte first, then as 8 upper-case hex digits. For `3232235777` print `192.168.1.1` on the first line and `0xC0A80101` on the second. If the input is not a number, print `not an address` and return 1.',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t ip;
    if (scanf("%" SCNu32, &ip) != 1) {
        printf("not an address\\n");
        return 1;
    }

    printf("%" PRIu32 ".%" PRIu32 ".%" PRIu32 ".%" PRIu32 "\\n",
           (ip >> 24) & 0xFF, (ip >> 16) & 0xFF, (ip >> 8) & 0xFF, ip & 0xFF);
    printf("0x%08" PRIX32 "\\n", ip);
    return 0;
}
`,
    tests: [
      { stdin: '3232235777\n', label: '192.168.1.1' },
      { stdin: '167772161\n', label: '10.0.0.1' },
      { stdin: '0\n', label: 'all zeros' },
      { stdin: '4294967295\n', label: 'broadcast' },
      { stdin: '2130706433\n', label: 'localhost' },
      { stdin: 'home\n', label: 'not a number' },
    ],
    hints: ['Read with `scanf("%" SCNu32, &ip)`.', 'The first byte is `(ip >> 24) & 0xFF`, the last is `ip & 0xFF`. Print the hex form with `"0x%08" PRIX32`.'],
    explain: 'Shifting right by 24, 16, 8 and 0 bits moves each byte to the bottom, and `& 0xFF` keeps only those 8 bits. The results are still `uint32_t`, so `PRIu32` prints them; `%08` pads the hex form to all 8 digits.' },

  { t: 'exercise', id: 'asm-stdint-rgba', kind: 'write', level: 'hard', title: 'Pack RGBA channels into one uint32_t',
    task: 'A graphics library stores a colour as one `uint32_t` laid out `0xRRGGBBAA`: red in the top byte, alpha in the lowest. Read four whole numbers red, green, blue and alpha. If fewer than four numbers are read or any is above 255, print `invalid colour` and return 1. Otherwise pack them and print three lines: the packed value as `0x` plus 8 upper-case hex digits, the packed value in decimal, and the green channel taken back out of the packed value. For `255 136 0 128` print `packed  : 0xFF880080`, `decimal : 4287103104` and `green   : 136`.',
    starter: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    // your code here
    return 0;
}
`,
    solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    unsigned r, g, b, a;
    if (scanf("%u %u %u %u", &r, &g, &b, &a) != 4 || r > 255 || g > 255 || b > 255 || a > 255) {
        printf("invalid colour\\n");
        return 1;
    }

    uint32_t rgba = (uint32_t)r << 24 | (uint32_t)g << 16 | (uint32_t)b << 8 | (uint32_t)a;
    uint8_t  green = (uint8_t)(rgba >> 16 & 0xFF);

    printf("packed  : 0x%08" PRIX32 "\\n", rgba);
    printf("decimal : %" PRIu32 "\\n", rgba);
    printf("green   : %" PRIu8 "\\n", green);
    return 0;
}
`,
    tests: [
      { stdin: '255 136 0 128\n', label: 'orange, half transparent' },
      { stdin: '0 0 0 0\n', label: 'all zero' },
      { stdin: '255 255 255 255\n', label: 'all channels full' },
      { stdin: '30 144 255 255\n', label: 'dodger blue' },
      { stdin: '256 0 0 0\n', label: 'channel too large' },
      { stdin: '10 20 30\n', label: 'only three numbers' },
    ],
    hints: ['Check the input first: `scanf` must return 4 and every channel must be at most 255.', 'Convert each channel to `uint32_t` before shifting it into place, combine with `|`, and get green back with `>> 16` and `& 0xFF`. Print with `PRIX32`, `PRIu32` and `PRIu8`.'],
    explain: 'Each channel fills one byte, so shifting by 24, 16, 8 and 0 puts them side by side without overlap, and `|` merges them. Converting to `uint32_t` before shifting keeps every shift unsigned and 32 bits wide; if the channels were `int`, shifting 255 left by 24 would overflow. Unpacking is the reverse: shift the byte down and mask it.' },

  { t: 'quiz', id: 'asm-stdint-quiz', title: 'Exact-width types and size_t: check yourself', questions: [
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint8_t a = 200, b = 100;
    uint8_t sum = a + b;
    printf("%" PRIu8 "\\n", sum);
    return 0;
}
`,
      options: ['44', '300', '255', '144'], answer: 0,
      why: '`a + b` is computed as an `int` (300), but storing it in an 8-bit `uint8_t` keeps 300 mod 256 = 44.',
      wrong: ['', '300 does not fit in 8 bits.', 'Unsigned conversion wraps; it does not stop at the maximum.', '144 would be 400 mod 256.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t start = UINT32_MAX - 2;
    uint32_t now   = 3;
    printf("%" PRIu32 "\\n", now - start);
    return 0;
}
`,
      options: ['6', '4294967290', '5', '-4294967290'], answer: 0,
      why: 'The counter wrapped between the two readings. `now - start` wraps as well, and the two wraps cancel: 3 − (2^32 − 3) mod 2^32 = 6 ([[unsigned-wraparound]]).',
      wrong: ['', 'That would be `start - now`.', 'Count the steps: UINT32_MAX − 2, UINT32_MAX − 1, UINT32_MAX, 0, 1, 2, 3 is six steps.', 'A `uint32_t` result cannot be negative.'] },
    { q: 'What does this program print on x86-64 Linux?', output: true, code: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int16_t s = -2;
    printf("%" PRIu32 "\\n", (uint32_t)s);
    return 0;
}
`,
      options: ['4294967294', '65534', '-2', '2'], answer: 0,
      why: 'Converting −2 to `uint32_t` adds 2^32, giving 4,294,967,294. In bits: the value is sign-extended to 32 bits first. Going through `uint16_t` first would give 65534.',
      wrong: ['', 'That is −2 converted to a 16-bit unsigned type, not to a 32-bit one.', 'A `uint32_t` has no negative values.', 'Conversion to unsigned does not take the absolute value.'] },
    { q: 'What does this program print?', output: true, code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    printf("%zu\\n", sizeof(uint64_t) + sizeof(int16_t) + sizeof(uint8_t));
    return 0;
}
`,
      options: ['11', '88', '14', '7'], answer: 0,
      why: 'The size is part of the name: 64, 16 and 8 bits are 8, 2 and 1 bytes on every system that has these types, so the sum is 11.',
      wrong: ['', '`sizeof` counts bytes, not bits.', 'That would need a 4-byte `int16_t`; the 16 means exactly 16 bits.', '`uint64_t` is 8 bytes, not 4.'] },
    { q: 'Why should a file-format header field described as "4 bytes" be read into a `uint32_t` rather than an `unsigned long`?',
      options: ['`uint32_t` is exactly 32 bits everywhere, while `unsigned long` is 8 bytes on 64-bit Linux and 4 on Windows.', '`unsigned long` cannot hold numbers above 65,535.', '`uint32_t` is faster than every other type.', '`unsigned long` is signed.'], answer: 0,
      why: 'Layouts fixed by someone else need a type whose size never changes; that is what the exact-width types are for ([[exact-width-types]]).',
      wrong: ['', '`unsigned long` is at least 32 bits, so it holds much more than 65,535.', 'Speed is not the reason; the size guarantee is.', '`unsigned long` is unsigned.'] },
    { q: 'On 64-bit Linux, what does the macro `PRId64` expand to?',
      options: ['The string literal `"ld"`', 'The string literal `"lld"`', 'The string literal `"%d"`', 'A function that prints an `int64_t`'], answer: 0,
      why: '`int64_t` is `long` on 64-bit Linux, so `PRId64` is `"ld"`. Written after `"%"`, the two literals are joined into `"%ld"`.',
      wrong: ['', 'That is its value on Windows and 32-bit Linux, where `int64_t` is `long long`.', 'The macro does not contain the `%`; you write that yourself.', 'It is only text that becomes part of the format string.'] },
    { q: 'Which format specifier prints a `size_t` portably?',
      options: ['`%zu`', '`%u`', '`%lu`', '`%d`'], answer: 0,
      why: 'The `z` length modifier means "the size of `size_t`" on every platform ([[fmt:zu]]).',
      wrong: ['', '`%u` is for `unsigned int`, which is narrower than `size_t` on 64-bit systems.', '`%lu` happens to match on 64-bit Linux but not on 64-bit Windows, where `size_t` is `unsigned long long`.', '`%d` is for a signed `int`.'] },
    { q: 'With `const char *a = "cat", *b = "horse";`, why is `strlen(a) - strlen(b) > 0` true?',
      options: ['`strlen` returns the unsigned `size_t`, so 3 − 5 wraps to a huge positive number.', 'Because "cat" comes after "horse" in the alphabet.', 'Because `strlen` counts the terminating zero byte.', 'It is false: 3 − 5 is −2.'], answer: 0,
      why: 'An unsigned subtraction can never be negative ([[size-t]]). Compare `strlen(a) > strlen(b)` instead of subtracting.',
      wrong: ['', '`strlen` compares nothing; it only counts characters.', '`strlen` does not count the terminating zero, and that would not change the sign anyway.', 'The result type is `size_t`, which has no negative values.'] },
  ] },
];
