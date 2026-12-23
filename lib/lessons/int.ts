import type { Lesson } from '../lessons';
import { intAssessment } from '../assessments/int';

export const lesson: Lesson = {
    id: 'int',
    group: 'Characters & integers',
    title: 'Integers: short, int, long, long long',
    icon: 'Hash',
    color: '#3b5bdb',
    tagline: 'Whole numbers in four sizes: how negatives are stored, what overflow does, and how division really works.',
    minutes: 22,
    keyPoints: ["`short`, `int`, `long` and `long long` differ only in size and range.", "Negative numbers use two's complement: the top bit is worth −2^(N−1); negate by inverting and adding 1.", "The CPU wraps on signed overflow, but in C it is undefined behaviour: check before you compute.", "`/` truncates toward zero; `%` takes the sign of the left operand; `(a/b)*b + a%b == a`.", "Integer division by zero (and `INT_MIN / -1`) traps on x86-64: the program dies with SIGFPE.", "Match the specifier: `%hd`, `%d`, `%ld`, `%lld`."],
    blocks: [
      { t: 'p', text: 'Integer types store **whole numbers**: no decimal point. In memory an integer is just a few bytes of bits ([[bits-bytes]], [[binary]]). The four signed integer types differ only in how many bytes they use, and the number of bytes decides the smallest and largest value ([[size-and-range]]).' },
      { t: 'table', head: ['Type', 'Also written', 'Bytes (x86-64 Linux)', 'printf', 'Literal suffix'], rows: [
        ['`short`', '`short int`', '2', '`%hd`', '(none)'],
        ['`int`', '`signed int`', '4', '`%d` or `%i`', '(none)'],
        ['`long`', '`long int`', '8 (4 on Windows)', '`%ld`', '`L` → `100L`'],
        ['`long long`', '`long long int`', '8', '`%lld`', '`LL` → `100LL`'],
      ] },
      { t: 'p', text: 'This lesson first explains how a negative number is stored in those bits, then what happens when a result does not fit, then how division works inside the processor. The pages for each type explain why that size exists.' },
      { t: 'h', slug: 'declaring-and-printing-integers', text: "Declaring and printing integers" },
      { t: 'p', text: 'Each type needs its matching format specifier, because `printf` reads exactly that many bytes for the argument ([[fmt:d-i]], [[fmt:hd-hhd]], [[fmt:ld-lld]]).' },
      { t: 'example', id: 'int-5', title: 'Declaring and printing integers', explain: 'Each type needs its matching format specifier. Using the wrong one gives garbage output and a compiler warning.',
        code: `#include <stdio.h>

int main(void)
{
    short     temperature = -15;
    int       students    = 1200;
    long      distance    = 384400000L;        // metres to the moon
    long long worldPop    = 8100000000LL;

    printf("short     : %hd\\n",  temperature);
    printf("int       : %d\\n",   students);
    printf("long      : %ld\\n",  distance);
    printf("long long : %lld\\n", worldPop);
    return 0;
}
`, tryThis: ['Change %lld to %d on the last printf. Read the warning gcc gives you.', 'Store 8100000000 in an int. What happens?'] },

      { t: 'h', slug: 'how-negative-numbers-are-stored', text: "How negative numbers are stored", id: 'twos-complement' },
      { t: 'p', text: "Memory holds only bits. Read as plain binary, the 8 bits of a byte give 0 to 255 ([[binary]]). There is no minus sign to store. To hold −5, the machine and the programmer must agree that some bit patterns **mean** negative numbers. That agreement is the *representation*. Three have been used in real hardware." },
      { t: 'sub', text: 'Attempt 1: sign-magnitude' },
      { t: 'p', text: "Use the top bit as a sign (1 = negative) and the other 7 bits as the size. +5 is `00000101`, −5 is `10000101`. Two problems. There are **two zeros** (`00000000` and `10000000`, \"minus zero\"). And ordinary binary addition gives wrong answers: 5 + (−3) is `00000101 + 10000011 = 10001000`, which means −8. The hardware needs separate logic to compare signs and subtract." },
      { t: 'sub', text: "Attempt 2: ones' complement" },
      { t: 'p', text: "Make −x by inverting every bit of x. −5 is `11111010`. Addition almost works, but a carry out of the top bit has to be added back in at the bottom (an \"end-around carry\"), and there are still two zeros: `00000000` and `11111111`. Some 1960s machines (CDC 6600, UNIVAC) used it." },
      { t: 'sub', text: "Two's complement: the top bit is negative" },
      { t: 'p', text: "Keep plain binary, but give the top bit a **negative weight**: −2^(N−1). For 8 bits the weights are −128, 64, 32, 16, 8, 4, 2, 1. So `11111011` = −128 + 64 + 32 + 16 + 8 + 2 + 1 = **−5**, `10000000` = **−128** and `01111111` = **127**. There is exactly one zero, and the range is −2^(N−1) to 2^(N−1)−1: −128 to 127 for 8 bits, −2,147,483,648 to 2,147,483,647 for a 32-bit `int`. A pattern whose top bit is 0 means the same as in unsigned; a pattern whose top bit is 1 means its unsigned value minus 2^N (251 − 256 = −5)." },
      { t: 'table', head: ['Bits', 'Unsigned', 'Sign-magnitude', "Ones' complement", "Two's complement"], rows: [
        ['`00000101`', '5', '5', '5', '5'],
        ['`10000101`', '133', '−5', '−122', '−123'],
        ['`11111011`', '251', '−123', '−4', '**−5**'],
        ['`11111111`', '255', '−127', '−0', '**−1**'],
        ['`10000000`', '128', '−0', '−127', '**−128**'],
      ] },
      { t: 'note', tone: 'info', title: 'What C guarantees', text: "C17 still allowed all three representations for signed integers. C23 requires two's complement. gcc uses two's complement on every processor it supports, and every processor you are likely to meet works this way." },
      { t: 'p', text: "Try it in the visual below. Pick 4 bits first: walk round the number wheel and see where the unsigned reading jumps from 15 to 0 and the signed reading jumps from 7 to −8. Then negate a value step by step, and switch between the three representations to see the two zeros appear." },
      { t: 'visual', name: 'twosComplement' },

      { t: 'h', slug: 'negation-and-the-shared-adder', text: "Negation and the shared adder" },
      { t: 'p', text: "In [[twos-complement]], negating a number is **invert every bit, then add 1**. Why it works: x plus its inverse `~x` is all ones, which is −1. So `~x` = −1 − x, and `~x + 1` = −x." },
      { t: 'code', code: `  5  = 00000101
 ~5  = 11111010      invert every bit
 +1  = 11111011      = -5

 -5  = 11111011
~-5  = 00000100
 +1  = 00000101      = 5 again`, caption: 'Negation works in both directions.' },
      { t: 'p', text: "The most negative value has no positive partner: −128 is `10000000`, inverted `01111111`, plus 1 gives `10000000` again. For `int` this means `-INT_MIN` does not fit, which is [[signed-overflow]]." },
      { t: 'sub', text: 'Why one adder serves signed and unsigned' },
      { t: 'p', text: "The CPU adds bit patterns column by column and drops any carry out of the top bit. That is arithmetic modulo 2^N. A negative −k is stored as the pattern 2^N − k, so adding it is the same as subtracting k: 5 + (−3) is `00000101 + 11111101 = 1 00000010`; the ninth bit falls off and `00000010` = 2 remains. The `add` instruction does not know whether you meant signed or unsigned. It produces the same bits and sets two flags: **CF** (carry: the unsigned reading went past the top) and **OF** (overflow: the signed reading went past the top). Later instructions pick the flag they care about. One adder, one zero, and the sign is one bit: that is why two's complement won." },
      { t: 'example', id: 'int-24', title: 'One adder, two meanings', explain: "With input `5 -3` the patterns are `00000101` and `11111101`. Adding them as plain bytes gives `00000010`: 2 whether you read it as unsigned or signed. Reading the pattern as `signed char` is implementation-defined; gcc uses two's complement.", stdin: '5 -3',
        code: `#include <stdio.h>

void bits8(unsigned char v)                  // print 8 bits, top bit first
{
    for (int i = 7; i >= 0; i--)
        putchar((v >> i) & 1 ? '1' : '0');
    putchar('\\n');
}

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)         // two numbers, -128..127
        return 1;

    unsigned char pa = (unsigned char)a;     // the 8-bit pattern of a
    unsigned char pb = (unsigned char)b;
    unsigned char ps = (unsigned char)(pa + pb);   // plain add, carry dropped

    printf("a   = %4d  bits ", a); bits8(pa);
    printf("b   = %4d  bits ", b); bits8(pb);
    printf("sum         bits "); bits8(ps);
    printf("sum read as unsigned: %d\\n", ps);
    printf("sum read as signed  : %d\\n", (signed char)ps);
    printf("real a + b          : %d\\n", a + b);
    return 0;
}
`, tryThis: ['Type `100 100`. The real sum is 200, but the signed 8-bit reading is −56: that is signed overflow in 8 bits.', 'Type `-1 -1`. Both patterns are all ones; what does the sum look like?', 'Type `-128 -128`.'] },
      { t: 'example', id: 'int-25', title: 'Inspect an int: bits, hex and negation', explain: "For −5 the 32 bits are all ones except `011` at the bottom: hex `0xFFFFFFFB`. Inverting gives `...00000100` (4) and adding 1 gives `...00000101` (5). The bit work is done on an `unsigned` copy, where every operation is defined. `-x` is skipped for `INT_MIN`, the one value with no positive partner.", stdin: '-5',
        code: `#include <stdio.h>
#include <limits.h>

void bits32(unsigned v)                      // print 32 bits in groups of 8
{
    for (int i = 31; i >= 0; i--) {
        putchar((v >> i) & 1u ? '1' : '0');
        if (i % 8 == 0 && i != 0)
            putchar(' ');
    }
    putchar('\\n');
}

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1) {
        printf("please type a whole number\\n");
        return 1;
    }

    unsigned u = (unsigned)x;                // same 32 bits, read as unsigned
    printf("x      = %d\\n", x);
    printf("hex    = 0x%08X\\n", u);
    printf("bits   = "); bits32(u);
    printf("~x     = "); bits32(~u);
    printf("~x + 1 = "); bits32(~u + 1u);

    if (x == INT_MIN)
        printf("-x does not fit in an int\\n");
    else
        printf("-x     = %d\\n", -x);
    return 0;
}
`, tryThis: ['Type `-1`: every bit is 1.', 'Type `2147483647` (INT_MAX) and then `-2147483648` (INT_MIN). Compare their bits.', 'Type `256` and find the single 1 bit.'] },

      { t: 'h', slug: 'short', text: "short" },
      { t: 'typecard', name: "short", kind: "int", bytes: 2, range: "-32,768 to 32,767", printf: "%hd", scanf: "%hd", literal: "(short)1000", header: "<limits.h>: SHRT_MIN, SHRT_MAX" },
      { t: 'p', text: "`short` (or `short int`) is a 2-byte integer: 16 bits, so −2^15 to 2^15−1 ([[size-and-range]]). The standard only says *at least* 16 bits." },
      { t: 'p', text: "**Why this size exists.** 16 bits was the natural word of the 1970s and 80s machines C grew up on (the PDP-11, the Intel 8086), where `int` was 16 bits too. When `int` grew to 32 bits, `short` stayed at 16 as the way to say \"2 bytes\". Today it is a **storage** type: an array of a million `short`s takes 2 MB instead of 4 MB, and many file formats and devices deliver 16-bit values." },
      { t: 'p', text: "**How it is used inside.** Reading or writing a `short` variable moves 2 bytes. But arithmetic never happens in `short`: both operands are first converted to `int` ([[integer-promotion]]), the CPU computes in a 32-bit register, and only when the result is stored back into a `short` are the low 16 bits kept ([[narrowing]])." },
      { t: 'code', code: `short mul(short a, short b)
{
    return a * b;
}
; gcc -O1 on x86-64:
;   mov  eax, esi
;   imul eax, edi      32-bit multiply: the shorts arrived as ints
;   ret                the caller keeps the low 16 bits (ax)`, caption: 'Arithmetic on shorts is int arithmetic.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "16-bit audio samples (CD audio), sensor readings, large arrays of small numbers." },
      { t: 'example', id: 'int-33', title: "Clipping an audio sample", explain: "Doubling a loud sample does not fit in a `short`, so audio code clips it to `SHRT_MAX`. The doubling itself is done in `int`, so 60000 is computed correctly before the check.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short sample  = 30000;                       // one 16-bit audio sample
    int   louder  = sample * 2;                  // calculated as int: 60000
    short clipped = louder > SHRT_MAX ? SHRT_MAX : (short)louder;

    printf("sample  = %hd\\n", sample);
    printf("x2      = %d (too big for short)\\n", louder);
    printf("clipped = %hd\\n", clipped);
    printf("sizeof(short) = %zu, range %d..%d\\n", sizeof(short), SHRT_MIN, SHRT_MAX);
    return 0;
}
` },
      { t: 'example', id: 'int-34', edge: true, title: "short at its maximum, plus one", explain: "`x++` computes 32768 as an `int` (no overflow there) and converts it back to `short`. That conversion is implementation-defined; gcc keeps the low 16 bits, giving **-32768**. With an `int` at `INT_MAX`, `x++` would be undefined behaviour instead ([[signed-overflow]]).",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    short x = SHRT_MAX;
    x++;                         // x = x + 1: done in int, then stored back

    printf("SHRT_MAX + 1 in a short = %hd\\n", x);
    printf("SHRT_MAX + 1 as an int  = %d\\n", SHRT_MAX + 1);
    return 0;
}
` },
      { t: 'example', id: 'int-35', edge: true, title: "300 times 300 in shorts", explain: "`a * b` is computed in `int` (that is what `sizeof(a * b)` = 4 shows), so the product **90000** is correct. Storing it in a `short` keeps the low 16 bits: 90000 - 65536 = **24464** on gcc.",
        code: `#include <stdio.h>

int main(void)
{
    short a = 300, b = 300;
    int   p = a * b;             // computed as int: fits
    short s = a * b;             // 90000 squeezed into 16 bits

    printf("a * b as int   = %d\\n", p);
    printf("a * b as short = %hd\\n", s);
    printf("sizeof(a * b)  = %zu\\n", sizeof(a * b));
    return 0;
}
`, tryThis: ["Try a = 200, b = 200. Does the short still lose the value?"] },

      { t: 'h', slug: 'int', text: "int" },
      { t: 'typecard', name: "int", kind: "int", bytes: 4, range: "-2,147,483,648 to 2,147,483,647", printf: "%d or %i", scanf: "%d", literal: "42", header: "<limits.h>: INT_MIN, INT_MAX" },
      { t: 'p', text: "`int` is the **default integer**. On x86-64 Linux, and every mainstream desktop or phone platform, it is 32 bits: they give −2^31 to 2^31−1, about ±2.1 billion ([[size-and-range]]). The standard only promises 16 bits." },
      { t: 'p', text: "**Why this size exists.** The C standard says a plain `int` \"has the natural size suggested by the architecture\": the size the processor handles best. That was 16 bits on the PDP-11 and in MS-DOS, and 32 bits from the Intel 386 (1985) on. On 64-bit x86 `int` stayed at 32 bits: 32-bit instructions are just as fast and shorter to encode, arrays of `int` stay half the size, and old code kept working. That arrangement (32-bit `int`, 64-bit `long` and addresses) is called **LP64**." },
      { t: 'p', text: "**How it is used inside.** On x86-64 an `int` variable is 4 consecutive bytes, lowest byte first ([[endianness]]). Reading it loads those 4 bytes into a 32-bit register; `x = x + 1` is load, add, store ([[read-modify-write]]), which gcc can do as a single `add DWORD PTR [x], 1`. Every arithmetic expression on smaller types is also computed in `int` ([[integer-promotion]]), and an integer literal without a suffix is an `int` if it fits." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Loop counters, array indexes, scores, ages, menu choices: almost every whole number in everyday code." },
      { t: 'example', id: 'int-42', title: "Summing with int", explain: "A classic loop ([[kw:for]] repeats the body). `INT_MAX` shows the ceiling you must stay under.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int sum = 0;
    for (int i = 1; i <= 100; i++)
        sum += i;

    printf("1 + 2 + ... + 100 = %d\\n", sum);
    printf("sizeof(int) = %zu, range %d..%d\\n", sizeof(int), INT_MIN, INT_MAX);
    printf("INT_MAX is about %.2f billion\\n", INT_MAX / 1e9);
    return 0;
}
`, tryThis: ["Sum up to 100000 instead. The true sum is 5,000,050,000, more than `INT_MAX`: that is [[signed-overflow]]. Make `sum` a `long long` and print it with %lld."] },

      { t: 'h', slug: 'long', text: "long" },
      { t: 'typecard', name: "long", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸ (64-bit Linux/macOS)", printf: "%ld", scanf: "%ld", literal: "42L", header: "<limits.h>: LONG_MIN, LONG_MAX", note: "Only 4 bytes on 64-bit Windows, so prefer long long or int64_t for portable code." },
      { t: 'p', text: "`long` (or `long int`) is at least 32 bits. On 64-bit Linux and macOS it is 64 bits: −2^63 to 2^63−1 ([[size-and-range]])." },
      { t: 'p', text: "**Why this size exists.** When `int` could be 16 bits, `long` was the standard way to get at least 32. On 32-bit machines both were 32 bits. When 64-bit Unix systems arrived in the early 1990s, vendors agreed to make `long` as wide as an address: 64 bits (LP64). Microsoft chose differently for 64-bit Windows (**LLP64**): `long` stayed 32 bits so that existing structures and files using it did not change size. So `long` is the integer type whose size really differs between major platforms." },
      { t: 'p', text: "**How it is used inside.** On x86-64 Linux a `long` lives in a full 64-bit register (`rax`, …) and 8 bytes of memory. Unix interfaces use it for values that grow with the machine, such as times and file offsets." },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Unix timestamps (`time_t` is a long on Linux), file offsets, sizes larger than 2 GB." },
      { t: 'example', id: 'int-49', title: "Big file sizes", explain: "5 GB does not fit in an `int`, but it fits easily in a 64-bit `long`. The `L` suffix makes the whole calculation happen in `long`.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long file_size = 5L * 1024 * 1024 * 1024;     // 5 GB
    long seconds_per_century = 100L * 365 * 24 * 60 * 60;

    printf("5 GB = %ld bytes\\n", file_size);
    printf("seconds in a century = %ld\\n", seconds_per_century);
    printf("sizeof(long) = %zu, LONG_MAX = %ld\\n", sizeof(long), LONG_MAX);
    return 0;
}
`, tryThis: ["Remove the L from 5L. Read the overflow warning."] },
      { t: 'example', id: 'int-50', edge: true, title: "How big is long, really?", explain: "On 64-bit Linux and macOS (the **LP64** model) `long` is 8 bytes. On 64-bit Windows (**LLP64**) it is only 4 bytes with `LONG_MAX` = 2,147,483,647, so 3 billion would not fit there. Portable code uses `long long` or `int64_t` for big values.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long big = 3000000000L;              // 3 billion

    printf("sizeof(long)      = %zu\\n", sizeof(long));
    printf("sizeof(long long) = %zu\\n", sizeof(long long));
    printf("LONG_MAX          = %ld\\n", LONG_MAX);
    printf("big               = %ld\\n", big);
    return 0;
}
` },
      { t: 'example', id: 'int-51', edge: true, title: "30 days in milliseconds", explain: "`long ms = days * 24 * 60 * 60 * 1000;` looks safe, but the right-hand side is computed entirely in `int`, and 2,592,000,000 overflows it (undefined behaviour) **before** it reaches the `long`. gcc's `__builtin_mul_overflow` confirms it. One `L` operand makes the whole product `long`.",
        code: `#include <stdio.h>

int main(void)
{
    int days = 30;
    int check;

    // days * 86400000 in int would overflow before reaching a long
    int overflow = __builtin_mul_overflow(days, 86400000, &check);
    printf("overflows int? %s\\n", overflow ? "yes" : "no");

    long ms = days * 86400000L;          // L makes the multiplication long
    printf("30 days = %ld ms\\n", ms);
    return 0;
}
`, tryThis: ["Try days = 24. Does it still overflow an int?"] },

      { t: 'h', slug: 'long-long', text: "long long" },
      { t: 'typecard', name: "long long", kind: "int", bytes: 8, range: "about ±9.22 × 10¹⁸", printf: "%lld", scanf: "%lld", literal: "42LL", header: "<limits.h>: LLONG_MIN, LLONG_MAX" },
      { t: 'p', text: "`long long` is guaranteed to be **at least 64 bits on every system**, including Windows: −2^63 to 2^63−1, about ±9.22 × 10¹⁸ ([[size-and-range]]). Use it whenever values can pass about 2 billion." },
      { t: 'p', text: "**Why this size exists.** On 32-bit machines `long` was 32 bits, so there was no standard 64-bit type. Compilers added `long long` as an extension, and C99 made it standard. It exists so that 64-bit arithmetic is available even on hardware whose registers are only 32 bits wide." },
      { t: 'p', text: "**How it is used inside.** On x86-64 a `long long` fits in one 64-bit register, and it is the same size as `long`. On a 32-bit processor the compiler splits it into two 32-bit halves and chains them with the carry flag:" },
      { t: 'code', code: `long long q;
void inc(void) { q = q + 1; }

; gcc -m32 -O2 (32-bit x86):
;   add DWORD PTR q,   1    low half; a carry out sets CF
;   adc DWORD PTR q+4, 0    high half: add 0 plus the carry
; gcc -O2 (x86-64):
;   add QWORD PTR q,   1    one 64-bit add`, caption: 'The same C line on a 32-bit and a 64-bit processor.' },
      { t: 'note', tone: 'tip', title: 'Where it is used', text: "Large counters, money in cents for big totals, factorials and combinatorics, database row ids." },
      { t: 'example', id: 'int-59', title: "Factorials", explain: "20! is about 2.4 × 10¹⁸, the largest factorial that fits in a `long long`.",
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    long long f = 1;
    for (int n = 1; n <= 20; n++) {
        f *= n;
        if (n >= 16)
            printf("%2d! = %lld\\n", n, f);
    }
    printf("LLONG_MAX = %lld\\n", LLONG_MAX);
    printf("21! would overflow\\n");
    return 0;
}
` },
      { t: 'example', id: 'int-60', edge: true, title: "What type is 2147483648?", explain: "A decimal literal without a suffix gets the first type that can hold it: `int`, then `long`, then `long long`. So 2147483647 is a 4-byte `int` but 2147483648 silently becomes 8 bytes. Shifts are different: `1 << 40` shifts an `int` (gcc warns; it is undefined), while `1LL << 40` is fine.",
        code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 2147483647 = %zu\\n", sizeof 2147483647);
    printf("sizeof 2147483648 = %zu\\n", sizeof 2147483648);
    printf("sizeof 1LL        = %zu\\n", sizeof 1LL);
    printf("1LL << 40         = %lld\\n", 1LL << 40);
    return 0;
}
` },
      { t: 'example', id: 'int-61', edge: true, title: "Can a double hold every long long?", explain: "A `double` has 53 bits of precision ([[float-precision]]), so above 2^53 (9,007,199,254,740,992) it cannot represent every integer. 2^53 + 1 rounds to 9,007,199,254,740,992 and the round trip loses 1. JavaScript numbers are doubles, which is why big ids are sent to web pages as strings.",
        code: `#include <stdio.h>

int main(void)
{
    long long big = 9007199254740993LL;      // 2^53 + 1
    double    d   = (double)big;

    printf("long long : %lld\\n", big);
    printf("as double : %.0f\\n", d);
    printf("back      : %lld\\n", (long long)d);
    return 0;
}
`, tryThis: ["Try 9007199254740994LL. Is that one exact?"] },

      { t: 'h', slug: 'writing-integer-literals', text: 'Writing integer literals' },
      { t: 'p', text: 'The same value can be written in several bases ([[number-systems]], [[hexadecimal]]). The prefix tells the compiler which base you used; the stored bits are identical. See [[esc:octal-literal]], [[esc:hex-literal]] and [[esc:binary-literal]] for the details.' },
      { t: 'code', code: `int dec = 255;      // decimal
int oct = 0377;     // octal: starts with 0      → 255
int hex = 0xFF;     // hexadecimal: starts with 0x → 255
int bin = 0b11111111; // binary (C23, supported by gcc) → 255` },
      { t: 'example', id: 'int-65', title: 'One number, many notations', explain: '`%o` prints octal, `%x` prints hex. All three variables hold the same value.',
        code: `#include <stdio.h>

int main(void)
{
    int dec = 255;
    int oct = 0377;
    int hex = 0xFF;

    printf("%d %d %d\\n", dec, oct, hex);
    printf("255 in octal = %o, in hex = %x / %X\\n", dec, dec, dec);
    return 0;
}
` },

      { t: 'h', slug: 'reading-integers-with-scanf', text: "Reading integers with scanf" },
      { t: 'p', text: "How `scanf` turns the characters you type into an `int` is shown step by step on [[fn:scanf]]. For integer types two things matter. The specifier must match the type (`%hd`, `%d`, `%ld`, `%lld`), because `scanf` writes exactly that many bytes at the address you pass with `&x` ([[memory-addresses]]). And a typed number too big for the type is undefined behaviour in `scanf`; for input you cannot trust, [[fn:strtol-strtod]] reports out-of-range values." },
      { t: 'example', id: 'int-68', title: 'Reading an integer', explain: 'Type two numbers separated by a space into stdin, then run. `scanf` returns how many values it stored, so 2 means both were read.', stdin: '40 2',
        code: `#include <stdio.h>

int main(void)
{
    int x, y;
    if (scanf("%d %d", &x, &y) != 2) {
        printf("please type two whole numbers\\n");
        return 1;
    }
    printf("%d + %d = %d\\n", x, y, x + y);
    printf("%d * %d = %d\\n", x, y, x * y);
    return 0;
}
`, tryThis: ['Type `40 abc`. What does the program print?', 'Type `50000 50000`. The product does not fit in an int: see [[signed-overflow]].'] },

      { t: 'h', slug: 'signed-overflow', text: 'Signed overflow', id: 'signed-overflow' },
      { t: 'p', text: "With a 32-bit `int`, as on x86-64 Linux and every mainstream desktop or phone platform, an `int` holds at most 2,147,483,647 (`INT_MAX`); C itself only guarantees at least 32,767, so portable code uses `INT_MAX` rather than the number. What is `INT_MAX + 1`? There are two answers: what the processor does, and what the C language promises. They are different." },
      { t: 'sub', text: 'What the CPU does' },
      { t: 'p', text: "On x86-64, for example, the `add` instruction always produces the low 32 bits of the true sum. `0x7FFFFFFF + 1` = `0x80000000`, which in [[twos-complement]] reads as **−2,147,483,648**. Two positive numbers gave a negative one, so the CPU sets the **OF** (overflow) flag. Nothing stops: no error, no signal. The program just carries on with the wrapped value." },
      { t: 'sub', text: 'What C says' },
      { t: 'p', text: "C says signed overflow is **undefined behaviour**: the standard places no requirement at all on what happens. Originally this was because machines used different representations and some trapped on overflow. Today the reason that matters is optimisation: the compiler may **assume signed overflow never happens** and simplify code on that basis." },
      { t: 'code', code: `int bigger(int x)           { return x + 1 > x; }
int bigger_u(unsigned x)    { return x + 1 > x; }

; gcc -O2 on x86-64:
; bigger:    mov eax, 1          always "true": overflow cannot happen
; bigger_u:  cmp edi, -1         unsigned wraps (defined), so it must
;            setne al            really check for UINT_MAX`, caption: 'The same test, compiled for int and for unsigned.' },
      { t: 'p', text: "For an `int`, `x + 1 > x` is true for every `x` where no overflow happens, so gcc replaces the whole test with 1. `bigger(INT_MAX)` therefore says 1 at `-O2`, while an unoptimised build that really adds may say 0. Code that relies on wrap-around for signed numbers can change behaviour when you turn on optimisation. Unsigned types are different: their wrap-around is defined ([[unsigned-wraparound]])." },
      { t: 'p', text: "Step through it in the machine below: set `a` near `INT_MAX`, watch the column addition carry into the sign bit, and see OF turn on while the C side reports undefined behaviour." },
      { t: 'visual', name: 'intMachine', preset: 'signedOverflow' },
      { t: 'note', tone: 'tip', title: 'Tools that catch it', text: "`gcc -fsanitize=undefined` reports each signed overflow at run time. `-ftrapv` makes it abort, and `-fwrapv` tells gcc to define it as wrap-around. These are gcc options, not standard C." },

      { t: 'h', slug: 'checking-for-overflow-safely', text: 'Checking for overflow safely' },
      { t: 'p', text: "Because the overflowing operation itself is undefined, you must check **before** computing. For `a + b`: if `b > 0`, it overflows exactly when `a > INT_MAX - b`; if `b < 0`, exactly when `a < INT_MIN - b`. Those subtractions cannot overflow themselves." },
      { t: 'list', items: [
        '**Subtraction** `a - b`: the same idea with the signs swapped.',
        '**Multiplication**: compute in a wider type (`(long long)a * b`) and check the range, or use `__builtin_mul_overflow`.',
        '**Negation and `abs`**: only `x == INT_MIN` fails.',
        '**Division**: only `INT_MIN / -1` overflows (see [[division-by-zero]]).',
        '**gcc and clang**: `__builtin_add_overflow(a, b, &r)` does the add, stores the wrapped bits in `r` and returns 1 if it overflowed. It compiles to an `add` followed by a jump on the OF flag.',
      ] },
      { t: 'example', id: 'int-83', title: 'Checked addition', explain: "2,147,483,600 + 100 = 2,147,483,700, which is 53 more than `INT_MAX`. The portable check catches it before adding. The builtin reports the overflow and the wrapped bits it produced (2,147,483,700 − 2^32 = −2,147,483,596). The `long long` sum is exact because 64 bits have room.", stdin: '2147483600 100',
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    // portable check, done BEFORE adding
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b))
        printf("%d + %d does not fit in an int\\n", a, b);
    else
        printf("%d + %d = %d\\n", a, b, a + b);

    // gcc/clang builtin: adds and reports overflow
    int sum;
    if (__builtin_add_overflow(a, b, &sum))
        printf("builtin: overflow, wrapped bits = %d\\n", sum);
    else
        printf("builtin: %d\\n", sum);

    long long wide = (long long)a + b;       // 64 bits: always fits
    printf("exact  : %lld\\n", wide);
    return 0;
}
`, tryThis: ['Type `2147483600 47`: exactly INT_MAX.', 'Type `-2147483600 -100` to overflow below INT_MIN.', 'Type `1000 -5000`. No overflow either way.'] },

      { t: 'h', slug: 'integer-division', text: 'Integer division', id: 'integer-division' },
      { t: 'p', text: "When both operands are integers, `/` gives an integer. The rule (since C99) is: take the exact quotient and **truncate toward zero**. 7 / 2 = 3.5 → **3**, and −7 / 2 = −3.5 → **−3** (not −4). C89 left the negative case up to the compiler." },
      { t: 'p', text: "`%` (remainder) is defined so that `(a / b) * b + a % b == a` always holds. The consequence: the remainder has the **sign of the left operand** `a`, or is 0." },
      { t: 'table', head: ['a', 'b', 'exact', 'a / b', 'a % b', 'check (a/b)*b + a%b'], rows: [
        ['7', '2', '3.5', '3', '1', '6 + 1 = 7'],
        ['−7', '2', '−3.5', '−3', '−1', '−6 − 1 = −7'],
        ['7', '−2', '−3.5', '−3', '1', '6 + 1 = 7'],
        ['−7', '−2', '3.5', '3', '−1', '−6 − 1 = −7'],
      ] },
      { t: 'sub', text: 'Inside the CPU' },
      { t: 'p', text: "On x86-64 one `idiv` instruction produces both results: it divides the 64-bit value in `edx:eax` by a 32-bit operand and leaves the quotient in `eax` and the remainder in `edx`. `cdq` first sign-extends `eax` into `edx`. Unsigned division uses `div`. Division is slow (tens of cycles, against one for `add`), so when the divisor is a constant gcc replaces it with a multiply and a shift." },
      { t: 'code', code: `int divi(int a, int b) { return a / b; }

; gcc -O1 on x86-64:
;   mov  eax, edi      a into eax
;   cdq                copy the sign bit of eax into every bit of edx
;   idiv esi           eax = quotient, edx = remainder
;   ret` },
      { t: 'p', text: "Try it in the machine: divide negative numbers, watch the quotient truncate toward zero and the remainder take the dividend's sign, then set the divisor to 0." },
      { t: 'visual', name: 'intMachine', preset: 'divide' },
      { t: 'example', id: 'int-93', title: 'Quotient and remainder', explain: "For `-7 2`: −7 / 2 = −3 (truncated toward zero), −7 % 2 = −1 (sign of −7), and −3 × 2 + (−1) gives back −7. The program refuses the two inputs that have no `int` answer.", stdin: '-7 2',
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    if (b == 0) {
        printf("b is 0: integer division by zero is undefined\\n");
        return 1;
    }
    if (a == INT_MIN && b == -1) {
        printf("INT_MIN / -1 does not fit in an int\\n");
        return 1;
    }

    int q = a / b;
    int r = a % b;
    printf("%d / %d = %d\\n", a, b, q);
    printf("%d %% %d = %d\\n", a, b, r);
    printf("q * b + r = %d\\n", q * b + r);
    printf("exact     = %.3f\\n", (double)a / b);
    return 0;
}
`, tryThis: ['Try `7 -2` and `-7 -2` and compare with the table.', 'Try `5 0` and `-2147483648 -1`.', 'Try `1 3`: the quotient is 0.'] },

      { t: 'h', slug: 'division-pitfalls', text: 'Division pitfalls' },
      { t: 'p', text: "Two everyday consequences of [[integer-division]]: an odd-number test that fails for negatives, and percentages that come out as 0." },
      { t: 'example', id: 'int-96', edge: true, title: "Is -7 odd?", explain: "Since C99 `/` rounds toward zero, so `%` takes the sign of the **left** operand: `-7 % 2` is **-1**. The common test `n % 2 == 1` therefore calls -7 even. Test `n % 2 != 0` instead. `7 % -2` is 1.",
        code: `#include <stdio.h>

int main(void)
{
    int n = -7;

    printf("-7 %% 2 = %d\\n", n % 2);
    printf("n %% 2 == 1 -> %s\\n", n % 2 == 1 ? "odd" : "even?!");
    printf("n %% 2 != 0 -> %s\\n", n % 2 != 0 ? "odd" : "even");
    printf("7 %% -2 = %d\\n", 7 % -2);
    return 0;
}
`, tryThis: ["Print -7 / 2 and check that (-7 / 2) * 2 + (-7 % 2) gives back -7."] },
      { t: 'example', id: 'int-97', edge: true, title: "3 out of 4 as a percentage", explain: "Both lines use the same numbers, but `*` and `/` run left to right. `3 / 4` is 0 in integer maths, so the first line gives **0**. Multiplying first keeps the information: **75**. (Just make sure `done * 100` cannot overflow.)",
        code: `#include <stdio.h>

int main(void)
{
    int done = 3, total = 4;

    printf("done / total * 100 = %d%%\\n", done / total * 100);
    printf("done * 100 / total = %d%%\\n", done * 100 / total);
    return 0;
}
`, tryThis: ["Try done = 2, total = 3. Which line is closer to 66.7?"] },
      { t: 'note', tone: 'info', title: 'Other languages differ', text: "Python's `//` rounds toward minus infinity, so in Python `-7 // 2` is −4 and `-7 % 2` is 1. Code translated between C and Python can change results for negative numbers." },

      { t: 'h', slug: 'division-by-zero', text: 'Division by zero', id: 'division-by-zero' },
      { t: 'p', text: "Dividing an integer by zero has no answer: integers have no value for infinity (that exists only in floating point, see [[inf-nan]]). In C, `a / 0` and `a % 0` are **undefined behaviour**." },
      { t: 'sub', text: 'What happens on x86-64 Linux' },
      { t: 'list', items: [
        'The CPU runs `idiv` with a divisor of 0 and raises a **divide-error exception** (#DE, the very first entry in its exception table).',
        'The processor jumps into the Linux kernel, whose handler sees that your program caused it.',
        'The kernel sends your process the signal **SIGFPE** ("floating-point exception": a historical name, it is used for integer errors too).',
        'Unless the program handles that signal, it is terminated. The shell prints `Floating point exception (core dumped)` and the exit status is 136 (128 + signal number 8, see [[exit-status]]).',
        'Output still waiting in the stdout buffer is lost, because the program never reaches a normal exit ([[streams-buffers]]).',
      ] },
      { t: 'sub', text: 'INT_MIN / -1' },
      { t: 'p', text: "The exact answer of −2,147,483,648 / −1 is 2,147,483,648, one more than `INT_MAX`. It is overflow, so undefined in C, and on x86-64 `idiv` raises the **same divide error**: this division crashes with SIGFPE too. `INT_MIN % -1` does as well, even though the remainder 0 would fit." },
      { t: 'example', id: 'int-105', title: 'A real crash', explain: 'With input `10 0` the output panel reports **crashed: SIGFPE**. `fflush` makes sure the first line is printed before the crash; without it the line could be lost in the buffer.', stdin: '10 0',
        code: `#include <stdio.h>

int main(void)
{
    int a, b;
    if (scanf("%d %d", &a, &b) != 2)
        return 1;

    printf("about to divide %d by %d...\\n", a, b);
    fflush(stdout);
    printf("%d\\n", a / b);      // no check: b = 0 traps
    printf("survived\\n");
    return 0;
}
`, tryThis: ['Type `10 3`: the program survives.', 'Type `-2147483648 -1`: the divisor is not zero, but it still crashes. Why?', 'Guard it: if (b == 0 || (a == INT_MIN && b == -1)) print a message instead (needs <limits.h>).'] },
      { t: 'note', tone: 'warn', title: 'Do not rely on the crash', text: "The trap is what x86 does, not what C promises. On 64-bit ARM, for example, the divide instruction simply returns 0 for a zero divisor and the program carries on with a wrong value. The only portable protection is to check the divisor first, as the example on [[integer-division]] does." },

      ...intAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Banknote", "title": "Money", "text": "Banks and payment systems store amounts as whole **cents** in integers, because floating point cannot represent 0.10 exactly."}, {"icon": "Clock", "title": "Time", "text": "Operating systems count time as an integer number of seconds (or nanoseconds) since 1 January 1970."}, {"icon": "ListOrdered", "title": "Counting and IDs", "text": "Order numbers, array indexes, scores and page views are all integers."}] },
      { t: 'example', id: 'int-109', title: "Splitting a bill in cents", explain: "Integer division gives each share; `%` tells you how many cents are left over. Type the bill in cents and the number of people.", stdin: '125075 4',
        code: `#include <stdio.h>

int main(void)
{
    long long bill_cents;
    int       people;
    if (scanf("%lld %d", &bill_cents, &people) != 2 || people <= 0)
        return 1;

    long long share = bill_cents / people;
    long long left  = bill_cents % people;

    printf("Total     : $%lld.%02lld\\n", bill_cents / 100, bill_cents % 100);
    printf("Each pays : $%lld.%02lld\\n", share / 100, share % 100);
    printf("Left over : %lld cent(s), so someone pays a little more\\n", left);
    return 0;
}
`, tryThis: ["Split the bill between 7 people: type `125075 7`."] },
      { t: 'h', slug: 'real-world-time-durations', text: "Real-world: time durations" },
      { t: 'example', id: 'int-111', title: "Seconds to hh:mm:ss", explain: "The same `/` and `%` trick turns a duration into hours, minutes and seconds. Enter any number of seconds in stdin.", stdin: "98765",
        code: `#include <stdio.h>

int main(void)
{
    int total;
    if (scanf("%d", &total) != 1)
        return 1;

    int hours   = total / 3600;
    int minutes = total % 3600 / 60;
    int seconds = total % 60;

    printf("%d s = %02d:%02d:%02d\\n", total, hours, minutes, seconds);
    return 0;
}
`, tryThis: ['Type `86399`: one second before midnight.', 'Type a negative number. Why do the minutes come out negative? (See [[integer-division]].)'] },
    ],
  };
