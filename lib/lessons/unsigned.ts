import type { Lesson } from '../lessons';
import { unsignedAssessment } from '../assessments/unsigned';

export const lesson: Lesson = {
    id: 'unsigned',
    group: 'Characters & integers',
    title: 'signed, unsigned and overflow',
    icon: 'Binary',
    color: '#d6336c',
    tagline: 'See the bits: why 255 + 1 can become 0 and why -1 can become 4 billion.',
    minutes: 16,
    keyPoints: ["In an unsigned type every bit is a value bit: the range is 0 to 2^N − 1.", "The same bits mean different numbers as signed and as unsigned; the CPU only stores bits.", "Unsigned arithmetic is defined to wrap modulo 2^N: 0 − 1 is the maximum, maximum + 1 is 0.", "Signed overflow, by contrast, is undefined behaviour.", "Comparing `int` with `unsigned int` converts the `int` to unsigned: -1 becomes 4,294,967,295."],
    blocks: [
      { t: 'p', text: 'Every integer type comes in two flavours. **signed** (the default) can hold negative numbers ([[twos-complement]]). **unsigned** gives up negatives and uses the same bits to reach twice as high. The size of each type is the same in both flavours; only the meaning of the bits changes.' },
      { t: 'code', code: `int          a = -5;          // signed by default
unsigned int b = 4000000000u; // u suffix: unsigned literal
unsigned     c = 10;          // "unsigned" alone means unsigned int` },
      { t: 'h', slug: 'how-unsigned-numbers-are-stored', text: 'How unsigned numbers are stored', id: 'unsigned-representation' },
      { t: 'p', text: "An unsigned integer is **plain binary** ([[binary]]). Every bit is a value bit with a positive weight: 1, 2, 4, … up to 2^(N−1). There is no sign bit. All zeros is 0 and all ones is the largest value, so the range is **0 to 2^N − 1**: 0 to 255 for 8 bits, 0 to 65,535 for 16, 0 to 4,294,967,295 for 32 ([[size-and-range]] shows how the count of patterns gives the range)." },
      { t: 'p', text: "A signed type of the same size uses the same bit patterns, but gives the top bit the weight −2^(N−1) instead of +2^(N−1) ([[twos-complement]]). So when the top bit is 0 both readings agree, and when it is 1 the unsigned reading is exactly **2^N larger** than the signed one." },
      { t: 'table', head: ['8 bits', 'as unsigned char', 'as signed char'], rows: [
        ['`00000000`', '0', '0'],
        ['`01111111`', '127', '127'],
        ['`10000000`', '128', '−128'],
        ['`11111011`', '251', '−5'],
        ['`11111111`', '255', '−1'],
      ] },
      { t: 'p', text: "The processor does not remember which reading you meant: a register or a memory byte holds only bits. The compiler picks the instruction from the **type** in your code. Addition, subtraction and the low bits of a multiplication are the same instruction for both. Comparisons (`jb`/`ja` for unsigned, `jl`/`jg` for signed), division (`div` / `idiv`), right shifts (`shr` / `sar`) and widening (`movzx` fills with zeros, `movsx` copies the sign bit) come in two versions." },
      { t: 'example', id: 'unsigned-7', title: 'One value, both readings', explain: "4,294,967,291 is 2^32 − 5. Its bits are `0xFFFFFFFB`, the same pattern that `int` reads as −5. Converting an unsigned value above `INT_MAX` to `int` is implementation-defined; gcc keeps the bits.", stdin: '4294967291',
        code: `#include <stdio.h>

int main(void)
{
    unsigned u;
    if (scanf("%u", &u) != 1)
        return 1;

    printf("unsigned : %u\\n", u);
    printf("hex      : 0x%08X\\n", u);
    printf("bits     : ");
    for (int i = 31; i >= 0; i--)
        putchar((u >> i) & 1u ? '1' : '0');
    putchar('\\n');
    printf("as int   : %d\\n", (int)u);      // same bits, signed reading
    return 0;
}
`, tryThis: ['Type `2147483647`, then `2147483648`: the top bit switches on.', 'Type `-1`. `%u` accepts a minus sign and converts it to unsigned, so you get 4294967295.', 'Type `4294967168` (2^32 − 128) and compare the int reading with −128.'] },
      { t: 'h', slug: 'bit-explorer', text: 'Bit explorer' },
      { t: 'p', text: 'Pick a type and type a number, or click bits to flip them. Watch the same bits give one value as signed and another as unsigned. Try the largest value of each type and press +1 to see where it wraps.' },
      { t: 'visual', name: 'bits', preset: 'unsigned' },
      { t: 'h', slug: 'two-s-complement-by-hand', text: "Two's complement by hand" },
      { t: 'p', text: 'The rule (invert every bit, add 1) and why it works are explained in [[twos-complement]]. Here you check it with `~`, the bit-inverting operator, on an 8-bit `signed char`.' },
      { t: 'example', id: 'unsigned-13', title: 'Two\'s complement by hand', explain: '`show` prints the 8 bits of a `signed char`. `~5 + 1` and `-5` give the same bits, -1 is all ones, and -128 is a lone top bit.',
        code: `#include <stdio.h>

void show(signed char v)
{
    printf("%4d = ", v);
    for (int i = 7; i >= 0; i--)
        putchar((v >> i) & 1 ? '1' : '0');
    putchar('\\n');
}

int main(void)
{
    show(5);
    show(~5);         // flip every bit
    show(~5 + 1);     // ...and add 1: this is -5
    show(-5);
    show(-1);
    show(127);
    show(-128);
    return 0;
}
` },
      { t: 'h', slug: 'unsigned-wrap-around', text: 'Unsigned wrap-around', id: 'unsigned-wraparound' },
      { t: 'p', text: "C defines unsigned arithmetic exactly: a result that does not fit is **reduced modulo 2^N**, the number of bit patterns. The standard even says an unsigned computation \"can never overflow\". It behaves like a car odometer with N binary digits: after the largest value comes 0, and below 0 comes the largest value." },
      { t: 'p', text: "C can promise this cheaply because it is what the hardware adder does anyway: it adds column by column and drops the carry out of the top bit. Signed types use the same adder, but there C leaves the result undefined ([[signed-overflow]])." },
      { t: 'sub', text: 'The carry flag' },
      { t: 'p', text: "When a carry falls off the top, `add` sets the **CF** (carry) flag: the unsigned result wrapped. `sub` sets CF when it had to borrow, which means the left operand was smaller. C cannot read CF directly, but `sum < a` after `sum = a + b` asks the same question, and gcc compiles it to `add` followed by `setc` (copy CF into a register)." },
      { t: 'table', head: ['Expression (unsigned int)', 'Exact result', 'Stored result', 'Why'], rows: [
        ['`0u - 1`', '−1', '4,294,967,295 (`UINT_MAX`)', 'borrow: −1 + 2^32'],
        ['`UINT_MAX + 1`', '4,294,967,296', '0', 'carry out: 2^32 − 2^32'],
        ['`UINT_MAX + UINT_MAX`', '8,589,934,590', '4,294,967,294', 'minus 2^32'],
        ['`2147483648u * 2`', '4,294,967,296', '0', 'the only 1 bit falls off'],
        ['`3u - 5u`', '−2', '4,294,967,294', '−2 + 2^32'],
      ] },
      { t: 'p', text: "Step through the machine below: an `unsigned char` (8 bits, modulo 256) gets `u = u + b`. Make the sum pass 255 and watch the ninth bit fall off and CF switch on; then try a subtraction below 0." },
      { t: 'visual', name: 'intMachine', preset: 'unsignedWrap' },
      { t: 'h', slug: 'overflow', text: 'Overflow' },
      { t: 'list', items: [
        '**Unsigned**: wraps modulo 2^N, well defined ([[unsigned-wraparound]]).',
        '**Signed**: undefined behaviour; check before you compute ([[signed-overflow]]).',
        '**Small types** such as `unsigned char` and `unsigned short` are first promoted to `int` ([[integer-promotion]]); the wrap happens when the `int` result is stored back.',
      ] },
      { t: 'example', id: 'unsigned-24', title: 'Odometer wrap-around', explain: 'An `unsigned char` has 8 bits. After 255 it rolls back to 0, and below 0 it rolls to 255.',
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned char odo = 253;
    for (int i = 0; i < 5; i++) {
        printf("%d ", odo);
        odo++;
    }
    printf("\\n");

    unsigned int u = 0;
    u = u - 1;
    printf("0u - 1 = %u (UINT_MAX = %u)\\n", u, UINT_MAX);
    return 0;
}
`, tryThis: ['Start odo at 0 and count down with odo-- instead.'] },
      { t: 'example', id: 'unsigned-25', title: 'Detecting wrap-around', explain: "4,000,000,000 + 500,000,000 = 4,500,000,000, which is 205,032,704 more than 2^32, so the sum wraps to **205032704**. `sum < a` detects the lost carry. `a - b` does not wrap because a ≥ b. For the product, dividing back by `b` does not give `a`, so it wrapped too.", stdin: '4000000000 500000000',
        code: `#include <stdio.h>

int main(void)
{
    unsigned a, b;
    if (scanf("%u %u", &a, &b) != 2)
        return 1;

    unsigned sum  = a + b;           // all three are well defined
    unsigned diff = a - b;
    unsigned prod = a * b;

    printf("a + b = %u%s\\n", sum,  sum < a ? "  (wrapped: carry)" : "");
    printf("a - b = %u%s\\n", diff, a < b ? "  (wrapped: borrow)" : "");
    printf("a * b = %u%s\\n", prod,
           b != 0 && prod / b != a ? "  (wrapped)" : "");
    return 0;
}
`, tryThis: ['Type `0 1`: 0 − 1 borrows.', 'Type `4294967295 1`: UINT_MAX + 1.', 'Type `65536 65536`: the product is exactly 2^32.'] },
      { t: 'h', slug: 'the-signed-unsigned-comparison-trap', text: "The signed/unsigned comparison trap", id: 'signed-unsigned-compare' },
      { t: 'p', text: "The CPU compares by subtracting (`cmp`) and then choosing a signed jump (`jl`) or an unsigned one (`jb`). It cannot do both at once, so C first brings both operands to **one type** ([[usual-arithmetic-conversions]]). Small types become `int` first ([[integer-promotion]]). Then, if one operand is `int` and the other `unsigned int`, the `int` is converted to `unsigned int`: a negative value gets 2^32 added. So in `-1 < 1u`, −1 becomes 4,294,967,295 and the answer is **false**. When the signed type is wider and can hold every value of the unsigned one (`long` against `unsigned int` on 64-bit Linux), the unsigned value is converted instead and the comparison works." },
      { t: 'p', text: "Step through `int i = -1; unsigned u = 1; i < u` in the machine below and watch the conversion happen before the compare." },
      { t: 'visual', name: 'intMachine', preset: 'compare' },
      { t: 'example', id: 'unsigned-30', title: 'Surprising comparison', explain: 'gcc warns about this with `-Wextra`. Read the warning in the output.',
        code: `#include <stdio.h>

int main(void)
{
    int      neg = -1;
    unsigned one = 1;

    if (neg < one)
        printf("-1 is less than 1 (expected)\\n");
    else
        printf("-1 is NOT less than 1u ?!  -1 became %u\\n", (unsigned)neg);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-31', title: 'A safe comparison', explain: "Check the sign first: a negative `int` is smaller than every unsigned value. Only a non-negative `i` is converted to unsigned, and that conversion keeps its value. Converting both to `long long`, which can hold every `int` and every `unsigned int`, also works.", stdin: '-1',
        code: `#include <stdio.h>

int main(void)
{
    int      i;
    unsigned u = 1;
    if (scanf("%d", &i) != 1)
        return 1;

    if (i < 0 || (unsigned)i < u)            // sign first, then compare
        printf("%d < %u\\n", i, u);
    else
        printf("%d >= %u\\n", i, u);

    printf("as long long: %s\\n",
           (long long)i < (long long)u ? "less" : "not less");
    return 0;
}
`, tryThis: ['Type `0`, `1` and `2`.', 'Type `-2147483648`.'] },
      { t: 'note', tone: 'tip', title: 'Rule of thumb', text: 'Use plain `int` for everyday counting and maths. Use `unsigned` types for raw bits, bytes and sizes. Do not mix them in comparisons.' },
      { t: 'h', slug: 'unsigned-short', text: "unsigned short" },
      { t: 'typecard', name: "unsigned short", kind: "int", bytes: 2, range: "0 to 65,535", printf: "%hu", scanf: "%hu", literal: "(unsigned short)8080", header: "<limits.h>: USHRT_MAX" },
      { t: 'p', text: "`unsigned short` gives you 16 bits with no sign: exactly the range 0 to 65,535 (2^16 − 1). It exists for the same reason as [[type:short]]: many hardware registers, file fields and protocol fields are 16 bits wide. Like `short`, it is promoted to `int` before any arithmetic ([[integer-promotion]]), which the two edge cases below show." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Network port numbers (0–65535 is exactly this range), 16-bit colour values, Unicode code units." },
      { t: 'example', id: 'unsigned-37', title: "Network ports", explain: "Port numbers fit perfectly. One more than the maximum wraps back to 0.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned short http = 80, https = 443, dev = 8080;
    printf("ports: http %hu, https %hu, dev %hu\\n", http, https, dev);
    printf("highest port: %hu\\n", (unsigned short)USHRT_MAX);

    unsigned short p = USHRT_MAX;
    p++;
    printf("65535 + 1 = %hu\\n", p);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-38', edge: true, title: "65535 times 65535", explain: "Surprise: `unsigned short` maths is not unsigned. Both operands are promoted to **signed `int`**, and 4,294,836,225 is bigger than `INT_MAX`, so `a * a` is signed overflow (undefined behaviour). Casting one side to `unsigned` makes the multiplication well defined.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned short a = 65535;
    int check;

    // a is promoted to (signed) int before multiplying
    printf("a * a overflows int? %s\\n",
           __builtin_mul_overflow((int)a, (int)a, &check) ? "yes" : "no");

    unsigned int right = (unsigned)a * a;
    printf("(unsigned)a * a = %u\\n", right);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-39', edge: true, title: "x = -1, so is x == -1?", explain: "Storing -1 gives 65535. In `x == minus_one`, `x` is promoted to `int` (65535, see [[integer-promotion]]) and compared with the `int` -1, so the answer is **no**. With an `unsigned int x` the -1 would instead be converted to `UINT_MAX` and the test would be true: small unsigned types and `unsigned int` behave differently.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned short x = (unsigned short)-1;   // wraps to 65535
    int minus_one = -1;

    printf("x = %hu\\n", x);
    printf("x == -1 ? %s\\n", x == minus_one ? "yes" : "no");
    return 0;
}
` },
      { t: 'h', slug: 'unsigned-int', text: "unsigned int" },
      { t: 'typecard', name: "unsigned int", kind: "int", bytes: 4, range: "0 to 4,294,967,295", printf: "%u, %x (hex)", scanf: "%u", literal: "42u", header: "<limits.h>: UINT_MAX" },
      { t: 'p', text: "`unsigned int` (or just `unsigned`) is the unsigned partner of [[type:int]]: the processor's natural size, 32 bits on x86-64, range 0 to 2^32 − 1. It is the smallest type whose arithmetic is really done unsigned (smaller ones become `int`), so its wrap-around modulo 2^32 is what hashes and checksums rely on ([[unsigned-wraparound]])." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Hash functions, checksums, bit flags and masks, counts that can never be negative." },
      { t: 'example', id: 'unsigned-44', title: "A string hash", explain: "The djb2 hash multiplies by 33 and lets the value wrap past `UINT_MAX` on purpose. Hash tables use numbers like this to place items.",
        code: `#include <stdio.h>
#include <limits.h>

unsigned int hash(const char *s)
{
    unsigned int h = 5381;
    for (; *s; s++)
        h = h * 33 + (unsigned char)*s;          // wrap-around is intended
    return h;
}

int main(void)
{
    printf("hash(\\"apple\\")  = %u\\n", hash("apple"));
    printf("hash(\\"apples\\") = %u\\n", hash("apples"));
    printf("UINT_MAX = %u\\n", UINT_MAX);
    return 0;
}
`, tryThis: ["Hash your own name."] },
      { t: 'example', id: 'unsigned-45', edge: true, title: "Is 3 - 5 greater than zero?", explain: "With `unsigned` values, 3 - 5 wraps to **4294967294**, which is greater than 0, so the first check wrongly says there is enough stock. Compare the two values directly (`have >= need`) instead of subtracting first.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned have = 3, need = 5;

    printf("have - need = %u\\n", have - need);
    if (have - need > 0)
        printf("enough stock?!\\n");

    if (have >= need)
        printf("enough stock\\n");
    else
        printf("short by %u\\n", need - have);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-46', edge: true, title: "Counting down to 0 with unsigned", explain: "`i >= 0` is always true for an unsigned value (gcc warns with `-Wextra`): after 0 comes 4,294,967,295, so the commented-out loop never ends. The `i-- > 0` pattern tests *before* decrementing and stops cleanly, visiting 2, 1, 0: the indexes of a 3-element array.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned n = 3;

    // for (unsigned i = n - 1; i >= 0; i--)   never ends!
    for (unsigned i = n; i-- > 0; )            // test first, then decrement
        printf("i = %u\\n", i);

    unsigned u = 0;
    u--;
    printf("0 - 1 = %u\\n", u);
    return 0;
}
`, tryThis: ["Set n = 0. How many times does the safe loop run?"] },
      { t: 'h', slug: 'unsigned-long', text: "unsigned long" },
      { t: 'typecard', name: "unsigned long", kind: "int", bytes: 8, range: "0 to about 1.84 × 10¹⁹ (64-bit Linux/macOS)", printf: "%lu", scanf: "%lu", literal: "42UL", header: "<limits.h>: ULONG_MAX", note: "4 bytes on 64-bit Windows." },
      { t: 'p', text: "`unsigned long` is the unsigned partner of [[type:long]]: at least 32 bits, 64 bits on Linux and macOS, 32 on Windows. On 64-bit Linux it is exactly as wide as a memory address, so the Linux kernel uses it for addresses and sizes, and `size_t` is an `unsigned long` there ([[size-t]])." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Memory sizes and addresses on Linux, the Linux kernel's `jiffies` tick counter." },
      { t: 'example', id: 'unsigned-51', title: "Memory sizes", explain: "16 GB of RAM in bytes needs more than 32 bits.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long ram  = 16UL * 1024 * 1024 * 1024;     // 16 GB
    unsigned long page = 4096;                          // typical memory page

    printf("16 GB = %lu bytes = %lu pages\\n", ram, ram / page);
    printf("sizeof(unsigned long) = %zu\\n", sizeof(unsigned long));
    printf("ULONG_MAX = %lu\\n", ULONG_MAX);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-52', edge: true, title: "unsigned long x = -1", explain: "Converting -1 to any unsigned type is well defined: it becomes that type's maximum, here 18446744073709551615 (all 64 bits set, `FFFFFFFFFFFFFFFF`). That is why `-1` is a common way to write 'all ones'. Adding 1 wraps back to 0.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long x = -1;        // becomes the largest unsigned long

    printf("x         = %lu\\n", x);
    printf("in hex    = %lX\\n", x);
    printf("x == ULONG_MAX ? %s\\n", x == ULONG_MAX ? "yes" : "no");
    printf("x + 1     = %lu\\n", x + 1);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-53', edge: true, title: "Averaging with an unsigned count", explain: "`count` is `unsigned long` (like `size_t`), so in `total / count` the signed `total` is converted to unsigned ([[usual-arithmetic-conversions]]): -10 becomes 18446744073709551606, and the quotient is **4611686018427387901**. gcc gives no warning here. Convert the count to a signed type first to get -2.",
        code: `#include <stdio.h>

int main(void)
{
    long          total = -10;    // e.g. a sum of temperature changes
    unsigned long count = 4;

    printf("total / count       = %lu\\n", total / count);
    printf("total / (long)count = %ld\\n", total / (long)count);
    return 0;
}
` },
      { t: 'h', slug: 'unsigned-long-long', text: "unsigned long long" },
      { t: 'typecard', name: "unsigned long long", kind: "int", bytes: 8, range: "0 to 18,446,744,073,709,551,615", printf: "%llu", scanf: "%llu", literal: "42ULL", header: "<limits.h>: ULLONG_MAX" },
      { t: 'p', text: "`unsigned long long` is at least 64 bits everywhere (0 to 2^64 − 1) and is the largest standard unsigned type. Like [[type:long-long]] it was added in C99 so that a 64-bit type exists even on 32-bit machines." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Nanosecond timers, 64-bit ids (e.g. social-media post ids), file sizes, random-number generators." },
      { t: 'example', id: 'unsigned-58', title: "A nanosecond clock", explain: "Even counting nanoseconds, a 64-bit counter lasts for centuries.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    unsigned long long ns_per_year = 1000000000ULL * 60 * 60 * 24 * 365;

    printf("2^63      = %llu\\n", 1ULL << 63);
    printf("2^64 - 1  = %llu\\n", ULLONG_MAX);
    printf("ns per year = %llu\\n", ns_per_year);
    printf("a nanosecond counter overflows after %llu years\\n", ULLONG_MAX / ns_per_year);
    return 0;
}
` },
      { t: 'example', id: 'unsigned-59', edge: true, title: "How many doublings until zero?", explain: "Each doubling shifts the single 1 bit left. After 64 doublings it falls off the top of the 64-bit value and only zeros remain, so the loop stops at **64**. This is well defined for unsigned types; doing the same with a signed `long long` would be undefined behaviour.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned long long v = 1;
    int doublings = 0;

    while (v != 0) {
        v *= 2;                  // wraps to 0 after 2^63 * 2
        doublings++;
    }
    printf("doublings until 0: %d\\n", doublings);
    return 0;
}
`, tryThis: ["Start at v = 3. Does it still reach 0?"] },
      { t: 'example', id: 'unsigned-60', edge: true, title: "Widening too late", explain: "`a * 2u` is calculated as `unsigned int` (32 bits) and wraps to **3705032704** *before* it is stored in the 64-bit variable. Making one operand `unsigned long long` (`2ULL`) gives the real answer, 8000000000.",
        code: `#include <stdio.h>

int main(void)
{
    unsigned int a = 4000000000u;

    unsigned long long wrong = a * 2u;     // 32-bit multiply, then widen
    unsigned long long right = a * 2ULL;   // 64-bit multiply

    printf("wrong = %llu\\n", wrong);
    printf("right = %llu\\n", right);
    return 0;
}
` },
      ...unsignedAssessment,
      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Palette", "title": "Colours", "text": "Web and image colours like `#FF8800` are 24-bit unsigned numbers: 8 bits each of red, green and blue."}, {"icon": "CalendarX", "title": "The Year 2038 problem", "text": "Older systems store time as a **signed 32-bit** count of seconds. It overflows on 19 January 2038, jumping back to 1901."}, {"icon": "Tv", "title": "A famous overflow", "text": "In 2014 a video passed 2,147,483,647 views, the largest signed 32-bit number, and YouTube had to switch to 64-bit counters."}] },
      { t: 'example', id: 'unsigned-63', title: "Unpacking a colour", explain: "Shifts (`>>`) and masks (`& 0xFF`) pull the red, green and blue bytes out of one unsigned number.",
        code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    uint32_t color = 0xFF8800;                // orange, as written in HTML: #FF8800

    unsigned red   = (color >> 16) & 0xFF;
    unsigned green = (color >> 8)  & 0xFF;
    unsigned blue  =  color        & 0xFF;

    printf("#%06X -> R=%u G=%u B=%u\\n", color, red, green, blue);

    uint32_t gray   = (red + green + blue) / 3;
    uint32_t packed = (gray << 16) | (gray << 8) | gray;
    printf("as grayscale -> #%06X\\n", packed);
    return 0;
}
`, tryThis: ["Try 0x1E90FF (dodger blue)."] },
      { t: 'h', slug: 'real-world-the-year-2038-problem', text: "Real-world: the Year 2038 problem" },
      { t: 'example', id: 'unsigned-65', title: "The Year 2038 problem", explain: "What happens one second after the largest time a signed 32-bit counter can hold. Adding 1 to an `int32_t` at its maximum would be [[signed-overflow]], so the code adds in `uint32_t` (defined, see [[unsigned-wraparound]]) and reads the bits back as signed, which gcc does by keeping the bits: the top bit turns on and the count becomes −2^31.",
        code: `#include <stdio.h>
#include <stdint.h>

int main(void)
{
    int32_t t = INT32_MAX;             // seconds since 1 Jan 1970 on old 32-bit systems
    printf("last second : %d  (19 Jan 2038, 03:14:07 UTC)\\n", t);

    uint32_t bits = (uint32_t)t + 1;   // the hardware adds 1 and the bits wrap
    printf("one later   : %d  (13 Dec 1901, 20:45:52 UTC!)\\n", (int32_t)bits);
    return 0;
}
` },
    ],
  };
