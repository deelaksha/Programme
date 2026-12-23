import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared input convention for this module: values are hexadecimal (read with %x, a 0x prefix is optional),
   bit positions and widths are decimal. Every value is a uint32_t; positions run from 0 (least significant) to 31. */

export const lesson: Lesson = {
  id: 'practice-bitwise',
  group: 'Practice',
  title: 'Practice: bit manipulation',
  icon: 'Binary',
  color: '#1864ab',
  tagline: 'Eleven programs on single bits, bit fields, masks, byte order and packing, written with fixed-width unsigned types.',
  minutes: 75,
  keyPoints: [
    'Work on unsigned fixed-width types such as `uint32_t`: shifting a 1 into the sign bit of an `int` is undefined behaviour.',
    'Set a bit with `|= 1 << p`, clear it with `&= ~(1 << p)`, toggle it with `^= 1 << p` and test it with `(v >> p) & 1`.',
    'Shifting by the width of the type or more is undefined, so a mask of all 32 bits must be handled as a special case.',
    'A field of width w at position p is `(v >> p) & mask`, where mask has w ones; packing puts fields back with `<<` and `|`.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads its input from standard input. Values are written in hexadecimal and read with `%x` (through the `SCNx32` macro, so a `0x` prefix is allowed but not required); bit positions and widths are decimal, and bit 0 is the least significant bit. Results are printed in upper-case hexadecimal with `PRIX32`. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output must match the output of a reference solution exactly. The operators are explained in [[bit-operators]], hexadecimal in [[hexadecimal]] and the fixed-width types in [[type:int32-t-uint32-t]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'pb-set', level: 'easy', title: 'Set a bit', uses: ['bit-operators', 'op:shift', 'type:int32-t-uint32-t'],
      task: 'Read a value (hexadecimal) and a bit position (decimal), for example `0x0F 4`. Set that bit to 1 and print the result as `0x` followed by eight upper-case hex digits, for example `0x0000001F`. If the position is outside 0–31, print `position out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    int pos;
    if (scanf("%" SCNx32 " %d", &value, &pos) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (pos < 0 || pos > 31) {
        printf("position out of range\\n");
        return 0;
    }
    value |= (uint32_t)1 << pos;
    printf("0x%08" PRIX32 "\\n", value);
    return 0;
}`,
      tests: [{ stdin: '0x0F 4\n' }, { stdin: '0 31\n', label: 'highest bit' }, { stdin: '0xFF 3\n', label: 'bit already set' }, { stdin: '0x1 32\n', label: 'invalid position' }, { stdin: '0 0\n', label: 'bit 0' }, { stdin: '0x0F -1\n', label: 'negative position' }, { stdin: 'g 1\n', label: 'not a hex value' }],
      hints: ['Build a mask with a single 1: `(uint32_t)1 << pos`, then OR it in.', 'Use an unsigned 1: `1 << 31` on a plain `int` shifts into the sign bit, which is undefined.'] }),
    practice({ id: 'pb-clear', level: 'easy', title: 'Clear a bit', uses: ['bit-operators', 'op:bitwise'],
      task: 'Read a value (hexadecimal) and a bit position (decimal). Clear that bit to 0 and print the result as `0x` followed by eight upper-case hex digits. If the position is outside 0–31, print `position out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    int pos;
    if (scanf("%" SCNx32 " %d", &value, &pos) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (pos < 0 || pos > 31) {
        printf("position out of range\\n");
        return 0;
    }
    value &= ~((uint32_t)1 << pos);
    printf("0x%08" PRIX32 "\\n", value);
    return 0;
}`,
      tests: [{ stdin: '0xFF 0\n' }, { stdin: '0xFFFFFFFF 31\n', label: 'highest bit' }, { stdin: '0x10 3\n', label: 'bit already clear' }, { stdin: '0xFF -1\n', label: 'invalid position' }, { stdin: '0x80000001 0\n', label: 'bit 0, top bit kept' }, { stdin: '0xFFFFFFFF 32\n', label: 'position 32' }, { stdin: 'xyz 0\n', label: 'not a hex value' }],
      hints: ['`~(1 << p)` has every bit set except bit p; AND keeps all the other bits unchanged.'] }),
    practice({ id: 'pb-toggle', level: 'easy', title: 'Toggle a bit', uses: ['bit-operators', 'op:bitwise'],
      task: 'Read a value (hexadecimal) and a bit position (decimal). Flip that bit (0 becomes 1, 1 becomes 0) and print the result as `0x` followed by eight upper-case hex digits. If the position is outside 0–31, print `position out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    int pos;
    if (scanf("%" SCNx32 " %d", &value, &pos) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (pos < 0 || pos > 31) {
        printf("position out of range\\n");
        return 0;
    }
    value ^= (uint32_t)1 << pos;
    printf("0x%08" PRIX32 "\\n", value);
    return 0;
}`,
      tests: [{ stdin: '0xA 1\n', label: '1 becomes 0' }, { stdin: '0xA 0\n', label: '0 becomes 1' }, { stdin: '0x80000000 31\n' }, { stdin: 'zz 1\n', label: 'not a hex value' }, { stdin: '0 31\n', label: 'highest bit, 0 becomes 1' }, { stdin: '0xA 32\n', label: 'position 32' }, { stdin: '0xA -5\n', label: 'negative position' }],
      hints: ['XOR with 1 flips a bit; XOR with 0 leaves it alone.'] }),
    practice({ id: 'pb-check', level: 'easy', title: 'Check a bit', uses: ['bit-operators', 'op:shift'],
      task: 'Read a value (hexadecimal) and a bit position (decimal) and print `bit P is 1` or `bit P is 0`. If the position is outside 0–31, print `position out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    int pos;
    if (scanf("%" SCNx32 " %d", &value, &pos) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (pos < 0 || pos > 31) {
        printf("position out of range\\n");
        return 0;
    }
    printf("bit %d is %" PRIu32 "\\n", pos, (value >> pos) & 1u);
    return 0;
}`,
      tests: [{ stdin: '0x8 3\n' }, { stdin: '0x8 2\n' }, { stdin: '0x80000000 31\n', label: 'highest bit' }, { stdin: '0x8 40\n', label: 'invalid position' }, { stdin: '0x1 0\n', label: 'bit 0' }, { stdin: '0x7FFFFFFF 31\n', label: 'highest bit is 0, all others 1' }, { stdin: '0x8 -1\n', label: 'negative position' }, { stdin: 'zz 3\n', label: 'not a hex value' }],
      hints: ['Shift the bit you want down to position 0, then mask with `& 1`.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'pb-popcount', level: 'medium', title: 'Count set bits', uses: ['bit-operators', 'while-loop'],
      task: 'Read one value (hexadecimal) and print `set bits: N`, the number of bits that are 1. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    if (scanf("%" SCNx32, &value) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    int count = 0;
    while (value != 0) {
        value &= value - 1; /* clears the lowest set bit */
        count++;
    }
    printf("set bits: %d\\n", count);
    return 0;
}`,
      tests: [{ stdin: '0xA5\n' }, { stdin: '0\n', label: 'no bits' }, { stdin: '0xFFFFFFFF\n', label: 'all 32 bits' }, { stdin: 'hello\n', label: 'not a hex value' }, { stdin: '0x80000001\n', label: 'lowest and highest bit' }, { stdin: '0x7FFFFFFF\n', label: 'all but the highest bit' }],
      hints: ['Either test each of the 32 bits in turn, or use `v &= v - 1`, which clears the lowest 1 bit each time.'] }),
    practice({ id: 'pb-extract', level: 'medium', title: 'Extract a bit field', uses: ['bit-operators', 'bit-fields', 'hexadecimal'],
      task: 'Read a value (hexadecimal), a position p and a width w (both decimal), for example `0xABCD1234 8 8`. Print the w-bit field whose lowest bit is bit p as `field = N (0xH)`, in decimal and in upper-case hex without leading zeros. The field must fit: p from 0 to 31, w from 1 to 32 and p + w at most 32; otherwise print `field out of range`. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t value;
    int p, w;
    if (scanf("%" SCNx32 " %d %d", &value, &p, &w) != 3) {
        printf("invalid input\\n");
        return 0;
    }
    if (p < 0 || p > 31 || w < 1 || w > 32 || p + w > 32) {
        printf("field out of range\\n");
        return 0;
    }
    /* shifting a 32-bit value by 32 is undefined, so a full-width mask is a special case */
    uint32_t mask = (w == 32) ? UINT32_MAX : (((uint32_t)1 << w) - 1);
    uint32_t field = (value >> p) & mask;
    printf("field = %" PRIu32 " (0x%" PRIX32 ")\\n", field, field);
    return 0;
}`,
      tests: [{ stdin: '0xABCD1234 8 8\n' }, { stdin: '0x12345678 28 4\n', label: 'top four bits' }, { stdin: '0xDEADBEEF 0 32\n', label: 'whole value, w = 32' }, { stdin: '0xFF 30 4\n', label: 'does not fit' }, { stdin: '0x80000000 31 1\n', label: 'highest bit alone' }, { stdin: '0xFFFFFFFF 1 32\n', label: 'p + w = 33' }, { stdin: '0xFF 4 0\n', label: 'width 0' }, { stdin: '0xFF -1 4\n', label: 'negative position' }, { stdin: 'xyz 1 1\n', label: 'not a hex value' }],
      hints: ['Shift the field down to bit 0 first, then keep its w low bits with a mask of w ones.', 'A mask of w ones is `(1 << w) - 1`, but only for w < 32.'] }),
    practice({ id: 'pb-mask', level: 'medium', title: 'Create a bit mask', uses: ['bit-operators', 'op:shift', 'hexadecimal'],
      task: 'Read a position p and a width w (both decimal) and build a 32-bit mask with w consecutive ones whose lowest one is bit p. Print it on two lines: `hex 0xHHHHHHHH` (eight upper-case digits) and `bin` followed by the 32 bits from bit 31 down to bit 0 in four groups of eight, for example `bin 00000000 00000000 11111111 00000000`. The mask must fit: p from 0 to 31, w from 1 to 32 and p + w at most 32; otherwise print `mask does not fit in 32 bits`. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    int p, w;
    if (scanf("%d %d", &p, &w) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (p < 0 || p > 31 || w < 1 || w > 32 || p + w > 32) {
        printf("mask does not fit in 32 bits\\n");
        return 0;
    }
    uint32_t ones = (w == 32) ? UINT32_MAX : (((uint32_t)1 << w) - 1);
    uint32_t mask = ones << p; /* p + w <= 32, so no bits are pushed out */
    printf("hex 0x%08" PRIX32 "\\n", mask);
    printf("bin");
    for (int i = 31; i >= 0; i--) {
        if (i % 8 == 7)
            printf(" ");
        printf("%" PRIu32, (mask >> i) & 1u);
    }
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '8 8\n' }, { stdin: '0 32\n', label: 'w = 32' }, { stdin: '31 1\n', label: 'only the top bit' }, { stdin: '4 30\n', label: 'does not fit' }, { stdin: '0 1\n', label: 'only bit 0' }, { stdin: '1 31\n', label: 'p + w = 32' }, { stdin: '3 0\n', label: 'width 0' }, { stdin: '-1 4\n', label: 'negative position' }, { stdin: 'a b\n', label: 'not numbers' }],
      hints: ['Make w ones at the bottom first, then shift them left by p.', 'When w is 32, `1 << 32` is undefined: use `UINT32_MAX` instead.'] }),
    practice({ id: 'pb-pow2', level: 'medium', title: 'Is it a power of two?', uses: ['bit-operators', 'type:int32-t-uint32-t'],
      task: 'Read one unsigned 32-bit number in **decimal** (read with `SCNu32`) and print `N is a power of two (2^K)` or `N is not a power of two`. Zero is not a power of two. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t n;
    if (scanf("%" SCNu32, &n) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    /* a power of two has exactly one bit set, and n - 1 then has only lower bits set */
    if (n != 0 && (n & (n - 1)) == 0) {
        int k = 0;
        while ((n >> k) != 1)
            k++;
        printf("%" PRIu32 " is a power of two (2^%d)\\n", n, k);
    } else {
        printf("%" PRIu32 " is not a power of two\\n", n);
    }
    return 0;
}`,
      tests: [{ stdin: '96\n' }, { stdin: '0\n', label: 'zero' }, { stdin: '2147483648\n', label: '2^31' }, { stdin: 'abc\n', label: 'not a number' }, { stdin: '1\n', label: '2^0' }, { stdin: '4294967295\n', label: 'all 32 bits set' }, { stdin: '2147483647\n', label: 'all bits below the top' }],
      hints: ['A power of two has exactly one bit set; `n & (n - 1)` clears the lowest set bit, so it is 0 exactly then.', 'Check `n != 0` first: `0 & (0 - 1)` is also 0.'] }),
    practice({ id: 'pb-endian', level: 'medium', title: 'Detect endianness', uses: ['endianness', 'bits-bytes', 'hdr:string-h'],
      task: 'Read one value (hexadecimal), copy its four bytes into an `unsigned char` array with `memcpy`, and print two lines: `value 0xHHHHHHHH` and `memory: B0 B1 B2 B3`, the bytes in order of increasing address as two upper-case hex digits each. Then decide the byte order of the machine from the fixed value `0x01020304` (not from the input, which could be symmetrical such as `0x11111111`) and print `little-endian` if its first byte in memory is `04`, `big-endian` if it is `01`. The answer depends on the machine: x86-64 is little-endian, so the least significant byte comes first, and the expected outputs here were recorded on x86-64. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>
#include <string.h>

int main(void)
{
    uint32_t value;
    if (scanf("%" SCNx32, &value) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    unsigned char b[4];
    memcpy(b, &value, sizeof b);
    printf("value 0x%08" PRIX32 "\\n", value);
    printf("memory: %02X %02X %02X %02X\\n", (unsigned)b[0], (unsigned)b[1], (unsigned)b[2], (unsigned)b[3]);

    uint32_t probe = 0x01020304;
    unsigned char p[4];
    memcpy(p, &probe, sizeof p);
    if (p[0] == 0x04)
        printf("little-endian\\n");
    else if (p[0] == 0x01)
        printf("big-endian\\n");
    else
        printf("unusual byte order\\n");
    return 0;
}`,
      tests: [{ stdin: '0x12345678\n' }, { stdin: '0x000000FF\n' }, { stdin: 'xyz\n', label: 'not a hex value' }, { stdin: '0x11111111\n', label: 'symmetrical value' }, { stdin: '0\n', label: 'zero' }, { stdin: 'DEADBEEF\n', label: 'no 0x prefix' }],
      hints: ['Copying the bytes with `memcpy` (or reading them through an `unsigned char *`) is well defined; the order you see is the order in memory.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'pb-swap', level: 'hard', title: 'Swap bytes (16 and 32 bits)', uses: ['bit-operators', 'endianness', 'type:int16-t-uint16-t'],
      task: 'Read a width (`16` or `32`, decimal) and a value (hexadecimal), for example `16 0x1234`. Reverse the order of the bytes and print the result as `0x` followed by four (width 16) or eight (width 32) upper-case hex digits: `0x3412`. If the width is not 16 or 32, print `width must be 16 or 32`; if a width-16 value is larger than `0xFFFF`, print `value does not fit in 16 bits`. If the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

static uint16_t swap16(uint16_t x)
{
    return (uint16_t)(((uint32_t)x >> 8) | (((uint32_t)x & 0xFFu) << 8));
}

static uint32_t swap32(uint32_t x)
{
    return ((x >> 24) & 0x000000FFu) |
           ((x >> 8)  & 0x0000FF00u) |
           ((x << 8)  & 0x00FF0000u) |
           ((x << 24) & 0xFF000000u);
}

int main(void)
{
    int width;
    uint32_t value;
    if (scanf("%d %" SCNx32, &width, &value) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (width == 16) {
        if (value > 0xFFFF) {
            printf("value does not fit in 16 bits\\n");
            return 0;
        }
        printf("0x%04" PRIX16 "\\n", swap16((uint16_t)value));
    } else if (width == 32) {
        printf("0x%08" PRIX32 "\\n", swap32(value));
    } else {
        printf("width must be 16 or 32\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '16 0x1234\n' }, { stdin: '32 0x12345678\n' }, { stdin: '16 0x12345\n', label: 'too big for 16 bits' }, { stdin: '8 0x12\n', label: 'invalid width' }, { stdin: '16 0xFFFF\n', label: 'largest 16-bit value' }, { stdin: '16 0x10000\n', label: 'just too big for 16 bits' }, { stdin: '32 0xFF000000\n', label: 'top byte set' }, { stdin: 'x 0x12\n', label: 'width not a number' }],
      hints: ['Move each byte with a shift, keep only its new position with a mask, and combine the pieces with `|`.', 'Do the shifts on an unsigned 32-bit value so that nothing is promoted to a signed `int`.'] }),
    practice({ id: 'pb-pack', level: 'hard', title: 'Pack and unpack RGB colours', uses: ['bit-operators', 'op:shift', 'input-validation'],
      task: 'Read a command. `pack R G B` (three decimal numbers 0–255) prints the colour packed as `0xRRGGBB` (six upper-case hex digits), with red in bits 23–16, green in bits 15–8 and blue in bits 7–0. `unpack V` (V in hexadecimal) prints `r R g G b B` in decimal. Print `component out of range` if R, G or B is outside 0–255, `value out of range` if V is larger than `0xFFFFFF`, `unknown command` for any other command, and `invalid input` if the numbers cannot be read.',
      solution: `#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    char cmd[8];
    if (scanf("%7s", cmd) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    if (strcmp(cmd, "pack") == 0) {
        int r, g, b;
        if (scanf("%d %d %d", &r, &g, &b) != 3) {
            printf("invalid input\\n");
            return 0;
        }
        if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
            printf("component out of range\\n");
            return 0;
        }
        uint32_t v = ((uint32_t)r << 16) | ((uint32_t)g << 8) | (uint32_t)b;
        printf("0x%06" PRIX32 "\\n", v);
    } else if (strcmp(cmd, "unpack") == 0) {
        uint32_t v;
        if (scanf("%" SCNx32, &v) != 1) {
            printf("invalid input\\n");
            return 0;
        }
        if (v > 0xFFFFFF) {
            printf("value out of range\\n");
            return 0;
        }
        printf("r %" PRIu32 " g %" PRIu32 " b %" PRIu32 "\\n", (v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF);
    } else {
        printf("unknown command\\n");
    }
    return 0;
}`,
      tests: [{ stdin: 'pack 30 144 255\n' }, { stdin: 'unpack 0xFF8000\n' }, { stdin: 'pack 256 0 0\n', label: 'component too big' }, { stdin: 'unpack 0x1000000\n', label: 'more than 24 bits' }, { stdin: 'pack 0 0 0\n', label: 'black: six digits' }, { stdin: 'pack 0 -1 0\n', label: 'negative component' }, { stdin: 'unpack 0xFFFFFF\n', label: 'largest 24-bit value' }, { stdin: 'repack 1 2 3\n', label: 'unknown command' }, { stdin: 'pack 1 2 x\n', label: 'missing component' }],
      hints: ['Packing: convert each component to `uint32_t`, shift it to its place and OR the three together.', 'Unpacking: shift the field down, then mask with `0xFF`.'] }),
  ],
};
