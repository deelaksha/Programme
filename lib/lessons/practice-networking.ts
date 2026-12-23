import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared conventions for this module: only standard C17 headers (no sockets, no <arpa/inet.h>).
   Addresses are held in a uint32_t with the first octet in bits 31-24. Text inputs are read a line at a time. */

export const lesson: Lesson = {
  id: 'practice-networking',
  group: 'Practice',
  title: 'Practice: networking programs',
  icon: 'Network',
  color: '#0b7285',
  tagline: 'Thirteen programs on IPv4 and MAC addresses, subnet masks, VLAN tags and Ethernet headers, written in plain C without the socket library.',
  minutes: 100,
  keyPoints: [
    'An IPv4 address is four octets of 0–255; stored in a `uint32_t` with the first octet in the top byte, `a.b.c.d` is `(a << 24) | (b << 16) | (c << 8) | d`.',
    'Fields on the wire are big-endian (network byte order): the first byte is the most significant, so two bytes `hi lo` form `(hi << 8) | lo`.',
    'With a subnet mask, the network address is `ip & mask` and the broadcast address is `ip | ~mask`; a valid mask is a run of ones followed only by zeros.',
    'An 802.1Q tag is the TPID `0x8100` followed by a 16-bit TCI: PCP in bits 15–13, DEI in bit 12 and the VLAN ID in bits 11–0.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads its input from standard input and uses only the standard C library: no sockets and no `<arpa/inet.h>`, so every conversion is done by hand with string handling and bit operators. Addresses are read one per line; bytes and 16-bit fields are written in hexadecimal and read with `%x`. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output must match the output of a reference solution exactly. Byte order on the wire is explained in [[network-byte-order]] and the bit operators in [[bit-operators]]; [[vlan-packet]] walks through a VLAN-tagged frame byte by byte.' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'pnet-ipv4-valid', level: 'easy', title: 'Validate IPv4 addresses', uses: ['input-validation', 'line-input', 'fn:ctype-tests'],
      task: 'Read lines until end of input. For each line print `LINE: valid` or `LINE: invalid`. A valid address is exactly four parts separated by exactly three dots; every part is one to three decimal digits with a value from 0 to 255 and no leading zero (`0` is allowed, `01` is not). Nothing else is allowed: no empty parts, no sign, no spaces. A line longer than 99 characters is invalid.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

/* Reads one line without its newline. Returns 0 at end of input, -1 if the line was too long. */
static int read_line(char *buf, int size)
{
    if (!fgets(buf, size, stdin))
        return 0;
    size_t len = strlen(buf);
    if (len > 0 && buf[len - 1] == '\\n') {
        buf[len - 1] = '\\0';
        return 1;
    }
    if (feof(stdin))
        return 1; /* last line had no newline */
    int c;
    while ((c = getchar()) != EOF && c != '\\n')
        ;
    return -1;
}

static int valid_ipv4(const char *s)
{
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return 0;
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return 0; /* empty part, sign, space or other character */
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return 0; /* leading zero */
        int value = 0, digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return 0;
            value = value * 10 + (*s - '0');
            s++;
        }
        if (value > 255)
            return 0;
    }
    return *s == '\\0';
}

int main(void)
{
    char line[100];
    int r;
    while ((r = read_line(line, (int)sizeof line)) != 0) {
        if (r < 0)
            printf("(line too long): invalid\\n");
        else
            printf("%s: %s\\n", line, valid_ipv4(line) ? "valid" : "invalid");
    }
    return 0;
}`,
      tests: [{ stdin: '192.168.1.1\n0.0.0.0\n255.255.255.255\n' }, { stdin: '256.1.1.1\n1.2.3\n1.2.3.4.5\n1..2.3\n', label: 'invalid addresses' }, { stdin: '+1.2.3.4\n1.2.3.4 \n01.2.3.4\n10.0.0.1\n', label: 'sign, space, leading zero' },
        { stdin: '255.255.255.256\n0.0.0.00\n1.2.3.010\n1000.1.1.1\n249.250.199.100\n', label: 'just out of range, leading zeros in later parts' },
        { stdin: '.1.2.3\n1.2.3.\n1.2.3.4.\n...\n', label: 'empty parts and extra dots' },
        { stdin: '1.2.3.4x\na.b.c.d\n\n 1.2.3.4\n1,2,3,4\n1.2.3.-4\n', label: 'other characters and an empty line' }],
      hints: ['Walk the string with a pointer: a part, then a dot, three times, then a last part, then the end of the string.', 'Count the digits of each part so the value cannot grow without limit.'] }),
    practice({ id: 'pnet-leading-zero', level: 'easy', title: 'Leading-zero rules for an octet', uses: ['input-validation', 'c-string', 'fn:ctype-tests'],
      task: 'Read one octet per line until end of input and print `"TEXT": accepted (N)` or `"TEXT": rejected (REASON)`. Check in this order: an empty line is `empty`; any character that is not a decimal digit gives `not a decimal number`; more than one digit starting with `0` gives `leading zero` (so `0` is accepted, but `00` and `01` are not; some programs would read `010` as octal 8, which is why it is refused); more than three digits or a value above 255 gives `out of range`. Lines are at most 99 characters.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

static const char *check_octet(const char *s, int *value)
{
    size_t len = strlen(s);
    if (len == 0)
        return "empty";
    for (size_t i = 0; i < len; i++)
        if (!isdigit((unsigned char)s[i]))
            return "not a decimal number";
    if (len > 1 && s[0] == '0')
        return "leading zero";
    if (len > 3)
        return "out of range";
    *value = 0;
    for (size_t i = 0; i < len; i++)
        *value = *value * 10 + (s[i] - '0');
    if (*value > 255)
        return "out of range";
    return NULL;
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\\n")] = '\\0';
        int value = 0;
        const char *reason = check_octet(line, &value);
        if (reason)
            printf("\\"%s\\": rejected (%s)\\n", line, reason);
        else
            printf("\\"%s\\": accepted (%d)\\n", line, value);
    }
    return 0;
}`,
      tests: [{ stdin: '0\n7\n255\n' }, { stdin: '01\n00\n010\n', label: 'leading zeros' }, { stdin: '256\n1000\n\n-1\n1a\n', label: 'other invalid octets' }, { stdin: '0a\n0256\n0000\n', label: 'order of the checks' }, { stdin: '254\n100\n999\n 1\n+5\n', label: 'more values and stray characters' }],
      hints: ['Test the leading zero before converting: `len > 1 && s[0] == \'0\'`.'] }),
    practice({ id: 'pnet-combine', level: 'easy', title: 'Combine 0x81 and 0x00 into 0x8100', uses: ['vlan-packet', 'network-byte-order', 'integer-promotion'],
      task: 'Read two bytes in hexadecimal, `HI LO`, as they arrive on the wire (first byte first), for example `81 00`. Print `big-endian (network order): 0xHHHH`, the 16-bit value `(HI << 8) | LO`, and on the next line `bytes swapped: 0xHHHH`, the value `(LO << 8) | HI` that you would get by reading the two bytes as a little-endian number on x86-64. Network byte order is big-endian: the first byte on the wire is the most significant, so `81 00` is the TPID `0x8100`, not `0x0081`. If a byte is above `0xFF`, print `byte out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    unsigned hi, lo;
    if (scanf("%x %x", &hi, &lo) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (hi > 0xFF || lo > 0xFF) {
        printf("byte out of range\\n");
        return 0;
    }
    uint16_t network = (uint16_t)((hi << 8) | lo);
    uint16_t swapped = (uint16_t)((lo << 8) | hi);
    printf("big-endian (network order): 0x%04" PRIX16 "\\n", network);
    printf("bytes swapped: 0x%04" PRIX16 "\\n", swapped);
    return 0;
}`,
      tests: [{ stdin: '81 00\n' }, { stdin: '08 00\n', label: 'IPv4 EtherType' }, { stdin: '81 100\n', label: 'not a byte' }, { stdin: 'ff 01\n', label: 'both bytes non-zero' }, { stdin: '100 00\n', label: 'first byte not a byte' }, { stdin: 'ff ff\n', label: 'largest value' }, { stdin: 'zz 00\n', label: 'not hexadecimal' }],
      hints: ['Shift the first byte up by 8 to make room, then OR the second byte into the low 8 bits.'] }),
    practice({ id: 'pnet-tpid', level: 'easy', title: 'Read the TPID from two bytes', uses: ['vlan-packet', 'network-byte-order', 'hexadecimal'],
      task: 'Read the two bytes that follow the source MAC address in an Ethernet frame, in hexadecimal, first byte first (for example `81 00`). Combine them in network byte order (`(b0 << 8) | b1`) and print `0xHHHH: ` followed by `802.1Q VLAN tag` for `0x8100`, `802.1ad service tag` for `0x88A8`, and `no VLAN tag (this is the EtherType)` for anything else. If a byte is above `0xFF`, print `byte out of range`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    unsigned b0, b1;
    if (scanf("%x %x", &b0, &b1) != 2) {
        printf("invalid input\\n");
        return 0;
    }
    if (b0 > 0xFF || b1 > 0xFF) {
        printf("byte out of range\\n");
        return 0;
    }
    uint16_t tpid = (uint16_t)((b0 << 8) | b1);
    printf("0x%04" PRIX16 ": ", tpid);
    if (tpid == 0x8100)
        printf("802.1Q VLAN tag\\n");
    else if (tpid == 0x88A8)
        printf("802.1ad service tag\\n");
    else
        printf("no VLAN tag (this is the EtherType)\\n");
    return 0;
}`,
      tests: [{ stdin: '81 00\n' }, { stdin: '88 a8\n', label: 'service tag' }, { stdin: '08 00\n', label: 'untagged IPv4 frame' }, { stdin: '81 zz\n', label: 'invalid byte' }, { stdin: '81 01\n', label: 'near miss' }, { stdin: '100 00\n', label: 'first byte out of range' }],
      hints: ['The first byte read is the high byte.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'pnet-ip-to-int', level: 'medium', title: 'IPv4 string to a 32-bit integer', uses: ['type:int32-t-uint32-t', 'bit-operators', 'input-validation'],
      task: 'Read one IPv4 address on a line (the rules of the first program: four parts 0–255, three dots, no leading zeros, nothing else). Print its value as a 32-bit unsigned integer with the first octet in the top byte, on two lines: `decimal N` and `hex 0xHHHHHHHH` (eight upper-case digits). If the address is not valid, print `invalid address`.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <stdint.h>
#include <inttypes.h>

static int parse_ipv4(const char *s, uint32_t *out)
{
    uint32_t addr = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return 0;
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return 0;
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return 0;
        uint32_t value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return 0;
            value = value * 10 + (uint32_t)(*s - '0');
            s++;
        }
        if (value > 255)
            return 0;
        addr = (addr << 8) | value;
    }
    if (*s != '\\0')
        return 0;
    *out = addr;
    return 1;
}

int main(void)
{
    char line[100];
    uint32_t addr;
    if (!fgets(line, sizeof line, stdin)) {
        printf("invalid address\\n");
        return 0;
    }
    line[strcspn(line, "\\n")] = '\\0';
    if (!parse_ipv4(line, &addr)) {
        printf("invalid address\\n");
        return 0;
    }
    printf("decimal %" PRIu32 "\\nhex 0x%08" PRIX32 "\\n", addr, addr);
    return 0;
}`,
      tests: [{ stdin: '192.168.1.10\n' }, { stdin: '0.0.0.0\n', label: 'smallest' }, { stdin: '255.255.255.255\n', label: 'largest' }, { stdin: '10.0.0.256\n', label: 'invalid' }, { stdin: '128.0.0.1\n', label: 'top bit set' }, { stdin: '10.0.0.01\n', label: 'leading zero' }, { stdin: '1.2.3.4.5\n', label: 'too many parts' }, { stdin: '1..3.4\n', label: 'empty part' }, { stdin: '1.2.3.4 \n', label: 'trailing space' }, { stdin: '\n', label: 'empty line' }],
      hints: ['Shift the result left by 8 before adding each new octet: after four octets the first one is in bits 31–24.', 'Keep the result in a `uint32_t`; in an `int`, an address starting with 128 or more would overflow.'] }),
    practice({ id: 'pnet-int-to-ip', level: 'medium', title: '32-bit integer to an IPv4 string', uses: ['fn:strtol-strtod', 'fn:snprintf', 'bit-operators'],
      task: 'Read one number: decimal, or hexadecimal if it starts with `0x` or `0X`. Print `N -> a.b.c.d`, where N is the number in decimal and a is bits 31–24. The number must be an unsigned value that fits in 32 bits (0 to 4294967295) written with digits only (no sign); otherwise print `not a 32-bit number`. Build the address text with `snprintf`.',
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>
#include <errno.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    char tok[40];
    if (scanf("%39s", tok) != 1 || !isdigit((unsigned char)tok[0])) {
        printf("not a 32-bit number\\n");
        return 0;
    }
    int base = (tok[0] == '0' && (tok[1] == 'x' || tok[1] == 'X')) ? 16 : 10;
    char *end;
    errno = 0;
    unsigned long long v = strtoull(tok, &end, base);
    if (errno == ERANGE || *end != '\\0' || end == tok || v > UINT32_MAX) {
        printf("not a 32-bit number\\n");
        return 0;
    }
    uint32_t addr = (uint32_t)v;
    char text[16]; /* "255.255.255.255" is 15 characters plus the terminator */
    snprintf(text, sizeof text, "%" PRIu32 ".%" PRIu32 ".%" PRIu32 ".%" PRIu32,
             (addr >> 24) & 0xFF, (addr >> 16) & 0xFF, (addr >> 8) & 0xFF, addr & 0xFF);
    printf("%" PRIu32 " -> %s\\n", addr, text);
    return 0;
}`,
      tests: [{ stdin: '3232235786\n' }, { stdin: '0xFFFFFFFF\n', label: 'hexadecimal, largest' }, { stdin: '4294967296\n', label: 'too large' }, { stdin: '-1\n', label: 'sign' }, { stdin: '0\n', label: 'zero' }, { stdin: '4294967295\n', label: 'decimal, largest' }, { stdin: '0x100000000\n', label: 'hexadecimal, too large' }, { stdin: '0X0A000001\n', label: 'upper-case X' }, { stdin: '12abc\n', label: 'trailing garbage' }, { stdin: '+5\n', label: 'plus sign' }],
      hints: ['Each octet is `(addr >> shift) & 0xFF` with shifts 24, 16, 8 and 0.', '`strtoull` accepts a minus sign and quietly negates the value, so check the first character yourself.'] }),
    practice({ id: 'pnet-mac-valid', level: 'medium', title: 'Validate MAC addresses', uses: ['input-validation', 'text-processing', 'fn:ctype-tests'],
      task: 'Read lines until end of input and print `LINE: valid` or `LINE: invalid`. A valid MAC address is six groups of exactly two hexadecimal digits (upper or lower case) separated by `:` or by `-`, the same separator all the way through, with nothing before or after: `00:1A:2b:3C:4d:5E` or `00-1A-2B-3C-4D-5E`, but not `00:1A-2B:3C:4D:5E`. Lines are at most 99 characters.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

static int valid_mac(const char *s)
{
    if (strlen(s) != 17)
        return 0;
    char sep = s[2];
    if (sep != ':' && sep != '-')
        return 0;
    for (int i = 0; i < 17; i++) {
        if (i % 3 == 2) {
            if (s[i] != sep)
                return 0;
        } else if (!isxdigit((unsigned char)s[i])) {
            return 0;
        }
    }
    return 1;
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\\n")] = '\\0';
        printf("%s: %s\\n", line, valid_mac(line) ? "valid" : "invalid");
    }
    return 0;
}`,
      tests: [{ stdin: '00:1A:2b:3C:4d:5E\n00-1A-2B-3C-4D-5E\nff:ff:ff:ff:ff:ff\n' }, { stdin: '00:1A-2B:3C:4D:5E\n00:1A:2B:3C:4D\n00:1A:2B:3C:4D:5G\n', label: 'mixed separators, too short, bad digit' }, { stdin: '0:1A:2B:3C:4D:5E:6\n001A.2B3C.4D5E\n', label: 'wrong grouping' },
        { stdin: 'FF-FF-FF-FF-FF-FF\n00:00:00:00:00:00\naA:bB:cC:dD:eE:fF\n', label: 'boundary digits and mixed case' },
        { stdin: '00:1A:2B:3C:4D:5E:\n 00:1A:2B:3C:4D:5E\n00:1A:2B:3C:4D:5E \n\n001A2B3C4D5E\n', label: 'extra characters, empty line, no separators' },
        { stdin: '00-1A-2B-3C-4D:5E\n00.1A.2B.3C.4D.5E\n000:1A:2B:3C:4D:5\n', label: 'last separator differs, wrong separator, wrong group size' }],
      hints: ['A valid address is always 17 characters, and separators sit at positions 2, 5, 8, 11 and 14 (`i % 3 == 2`).', 'Take the separator from position 2 and require the same one everywhere else.'] }),
    practice({ id: 'pnet-vlan-id', level: 'medium', title: 'VLAN ID from the TCI', uses: ['bit-operators', 'vlan-packet', 'hexadecimal'],
      task: 'Read a 16-bit Tag Control Information (TCI) value in hexadecimal and print `VLAN ID N` (decimal): the VLAN ID is bits 11–0, `tci & 0x0FFF`. Two values are reserved: add ` (reserved: priority tag only)` after VLAN ID 0 and ` (reserved)` after VLAN ID 4095. If the value is above `0xFFFF`, print `TCI must fit in 16 bits`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t tci;
    if (scanf("%" SCNx32, &tci) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    if (tci > 0xFFFF) {
        printf("TCI must fit in 16 bits\\n");
        return 0;
    }
    uint32_t vid = tci & 0x0FFF;
    printf("VLAN ID %" PRIu32, vid);
    if (vid == 0)
        printf(" (reserved: priority tag only)");
    else if (vid == 4095)
        printf(" (reserved)");
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '0x0064\n' }, { stdin: '0xA000\n', label: 'VID 0, priority only' }, { stdin: '0x2FFF\n', label: 'VID 4095' }, { stdin: '0x10000\n', label: 'too big' }, { stdin: '0x0001\n', label: 'VID 1' }, { stdin: '0x0FFE\n', label: 'VID 4094' }, { stdin: '0xFFFF\n', label: 'largest TCI' }, { stdin: 'tci\n', label: 'not a hex value' }],
      hints: ['The PCP and DEI bits are above bit 11, so masking with `0x0FFF` removes them.'] }),
    practice({ id: 'pnet-pcp-dei', level: 'medium', title: 'PCP and DEI from the TCI', uses: ['bit-operators', 'bit-fields', 'vlan-packet'],
      task: 'Read a 16-bit TCI in hexadecimal and print its three fields on one line as `PCP P DEI D VID V` (decimal). The layout is PCP (priority code point, 3 bits, bits 15–13), then DEI (drop eligible indicator, 1 bit, bit 12), then VID (VLAN ID, 12 bits, bits 11–0). If the value is above `0xFFFF`, print `TCI must fit in 16 bits`; if the input cannot be read, print `invalid input`.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

int main(void)
{
    uint32_t tci;
    if (scanf("%" SCNx32, &tci) != 1) {
        printf("invalid input\\n");
        return 0;
    }
    if (tci > 0xFFFF) {
        printf("TCI must fit in 16 bits\\n");
        return 0;
    }
    uint32_t pcp = (tci >> 13) & 0x7;
    uint32_t dei = (tci >> 12) & 0x1;
    uint32_t vid = tci & 0x0FFF;
    printf("PCP %" PRIu32 " DEI %" PRIu32 " VID %" PRIu32 "\\n", pcp, dei, vid);
    return 0;
}`,
      tests: [{ stdin: '0xA0C8\n' }, { stdin: '0xF001\n', label: 'all priority bits and DEI' }, { stdin: '0x0000\n', label: 'zero' }, { stdin: 'vlan\n', label: 'not a hex value' }, { stdin: '0xFFFF\n', label: 'all bits set' }, { stdin: '0x1000\n', label: 'DEI only' }, { stdin: '0x2000\n', label: 'lowest PCP bit' }, { stdin: '0x10000\n', label: 'too big' }],
      hints: ['Shift each field down to bit 0, then mask with as many ones as the field is wide: `0x7` for 3 bits, `0x1` for 1 bit.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'pnet-mask', level: 'hard', title: 'Subnet mask: prefix length and dotted form', uses: ['bit-operators', 'op:shift', 'input-validation'],
      task: 'Read lines until end of input. A line `/N` (N from 0 to 32, one or two digits) is a prefix length: print `/N = a.b.c.d`, the mask with N ones followed by zeros. Any other line is a dotted mask (IPv4 rules: four parts 0–255, no leading zeros): print `a.b.c.d = /N`, or `a.b.c.d: not a valid mask` if its ones are not contiguous from the top (for example `255.0.255.0`). Print `LINE: prefix out of range` for a prefix that is not 0–32 and `LINE: invalid input` for anything else. Lines are at most 99 characters.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <stdint.h>
#include <inttypes.h>

static int parse_ipv4(const char *s, uint32_t *out)
{
    uint32_t addr = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return 0;
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return 0;
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return 0;
        uint32_t value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return 0;
            value = value * 10 + (uint32_t)(*s - '0');
            s++;
        }
        if (value > 255)
            return 0;
        addr = (addr << 8) | value;
    }
    if (*s != '\\0')
        return 0;
    *out = addr;
    return 1;
}

static void print_ipv4(uint32_t a)
{
    printf("%" PRIu32 ".%" PRIu32 ".%" PRIu32 ".%" PRIu32,
           (a >> 24) & 0xFF, (a >> 16) & 0xFF, (a >> 8) & 0xFF, a & 0xFF);
}

int main(void)
{
    char line[100];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\\n")] = '\\0';
        if (line[0] == '/') {
            const char *d = line + 1;
            size_t len = strlen(d);
            if (len < 1 || len > 2 || !isdigit((unsigned char)d[0]) || (len == 2 && !isdigit((unsigned char)d[1]))) {
                printf("%s: invalid input\\n", line);
                continue;
            }
            int n = (len == 1) ? d[0] - '0' : (d[0] - '0') * 10 + (d[1] - '0');
            if (n > 32) {
                printf("%s: prefix out of range\\n", line);
                continue;
            }
            /* shifting by 32 is undefined, so /0 is a special case */
            uint32_t mask = (n == 0) ? 0 : UINT32_MAX << (32 - n);
            printf("/%d = ", n);
            print_ipv4(mask);
            printf("\\n");
        } else {
            uint32_t mask;
            if (!parse_ipv4(line, &mask)) {
                printf("%s: invalid input\\n", line);
                continue;
            }
            uint32_t inv = ~mask; /* a valid mask inverted is 0...01...1 */
            if ((inv & (inv + 1)) != 0) {
                printf("%s: not a valid mask\\n", line);
                continue;
            }
            int n = 0;
            for (uint32_t m = mask; m != 0; m <<= 1)
                n++;
            printf("%s = /%d\\n", line, n);
        }
    }
    return 0;
}`,
      tests: [{ stdin: '/24\n/0\n/32\n/20\n' }, { stdin: '255.255.255.0\n255.255.240.0\n0.0.0.0\n255.255.255.255\n', label: 'dotted masks' }, { stdin: '255.0.255.0\n255.255.255.1\n/33\n/x\n', label: 'invalid masks' },
        { stdin: '/1\n/31\n/9\n', label: 'edge prefixes' }, { stdin: '128.0.0.0\n255.255.255.254\n0.0.0.1\n127.255.255.255\n', label: 'edge dotted masks' },
        { stdin: '\n/\n/99\n255.255.255\n255.255.255.00\n255.255.0.0 \n', label: 'other invalid lines' }],
      hints: ['For a prefix n from 1 to 32, the mask is `0xFFFFFFFF << (32 - n)`; n = 0 must be handled separately.', 'Invert a valid mask and you get ones only at the bottom, so `inv & (inv + 1)` is 0.'] }),
    practice({ id: 'pnet-network', level: 'hard', title: 'Network address', uses: ['bit-operators', 'text-processing', 'input-validation'],
      task: 'Read one line in CIDR form `a.b.c.d/N` (address by the IPv4 rules, N from 0 to 32 with one or two digits). Print three lines: `address a.b.c.d`, `mask a.b.c.d` (N ones followed by zeros) and `network a.b.c.d`, where the network address is `address & mask`. If the line is not of this form, print `invalid input`.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <stdint.h>
#include <inttypes.h>

static int parse_ipv4(const char *s, uint32_t *out)
{
    uint32_t addr = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return 0;
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return 0;
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return 0;
        uint32_t value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return 0;
            value = value * 10 + (uint32_t)(*s - '0');
            s++;
        }
        if (value > 255)
            return 0;
        addr = (addr << 8) | value;
    }
    if (*s != '\\0')
        return 0;
    *out = addr;
    return 1;
}

/* Parses "a.b.c.d/N"; the slash is replaced by '\\0'. */
static int parse_cidr(char *s, uint32_t *addr, int *prefix)
{
    char *slash = strchr(s, '/');
    if (!slash)
        return 0;
    *slash = '\\0';
    const char *d = slash + 1;
    size_t len = strlen(d);
    if (len < 1 || len > 2 || !isdigit((unsigned char)d[0]) || (len == 2 && !isdigit((unsigned char)d[1])))
        return 0;
    *prefix = (len == 1) ? d[0] - '0' : (d[0] - '0') * 10 + (d[1] - '0');
    return *prefix <= 32 && parse_ipv4(s, addr);
}

static void print_ipv4(const char *label, uint32_t a)
{
    printf("%s %" PRIu32 ".%" PRIu32 ".%" PRIu32 ".%" PRIu32 "\\n", label,
           (a >> 24) & 0xFF, (a >> 16) & 0xFF, (a >> 8) & 0xFF, a & 0xFF);
}

int main(void)
{
    char line[100];
    uint32_t addr;
    int prefix;
    if (!fgets(line, sizeof line, stdin)) {
        printf("invalid input\\n");
        return 0;
    }
    line[strcspn(line, "\\n")] = '\\0';
    if (!parse_cidr(line, &addr, &prefix)) {
        printf("invalid input\\n");
        return 0;
    }
    uint32_t mask = (prefix == 0) ? 0 : UINT32_MAX << (32 - prefix);
    print_ipv4("address", addr);
    print_ipv4("mask", mask);
    print_ipv4("network", addr & mask);
    return 0;
}`,
      tests: [{ stdin: '192.168.10.77/20\n' }, { stdin: '10.1.2.3/8\n' }, { stdin: '172.16.5.4/0\n', label: 'prefix 0' }, { stdin: '192.168.1.1/33\n', label: 'invalid prefix' }, { stdin: '255.255.255.255/32\n', label: 'prefix 32' }, { stdin: '192.168.1.131/31\n', label: 'prefix 31' }, { stdin: '10.0.0.1\n', label: 'no prefix' }, { stdin: '10.0.0.1/\n', label: 'empty prefix' }, { stdin: '10.0.0.01/8\n', label: 'leading zero in the address' }, { stdin: '10.0.0.1/8/8\n', label: 'two slashes' }],
      hints: ['Split the line at the slash, parse the two halves separately, then build the mask from the prefix.', 'AND keeps only the bits where the mask is 1: the network part.'] }),
    practice({ id: 'pnet-broadcast', level: 'hard', title: 'Broadcast address', uses: ['bit-operators', 'text-processing', 'input-validation'],
      task: 'Read one line in CIDR form `a.b.c.d/N` (as in the previous program) and print `broadcast a.b.c.d`, where the broadcast address is `address | ~mask`: the network part kept and every host bit set to 1. For /31 and /32 the formula still gives a value (for /32 it is the address itself), but such networks have no broadcast address in practice. If the line is not of this form, print `invalid input`.',
      solution: `#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <stdint.h>
#include <inttypes.h>

static int parse_ipv4(const char *s, uint32_t *out)
{
    uint32_t addr = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return 0;
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return 0;
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return 0;
        uint32_t value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return 0;
            value = value * 10 + (uint32_t)(*s - '0');
            s++;
        }
        if (value > 255)
            return 0;
        addr = (addr << 8) | value;
    }
    if (*s != '\\0')
        return 0;
    *out = addr;
    return 1;
}

static int parse_cidr(char *s, uint32_t *addr, int *prefix)
{
    char *slash = strchr(s, '/');
    if (!slash)
        return 0;
    *slash = '\\0';
    const char *d = slash + 1;
    size_t len = strlen(d);
    if (len < 1 || len > 2 || !isdigit((unsigned char)d[0]) || (len == 2 && !isdigit((unsigned char)d[1])))
        return 0;
    *prefix = (len == 1) ? d[0] - '0' : (d[0] - '0') * 10 + (d[1] - '0');
    return *prefix <= 32 && parse_ipv4(s, addr);
}

int main(void)
{
    char line[100];
    uint32_t addr;
    int prefix;
    if (!fgets(line, sizeof line, stdin)) {
        printf("invalid input\\n");
        return 0;
    }
    line[strcspn(line, "\\n")] = '\\0';
    if (!parse_cidr(line, &addr, &prefix)) {
        printf("invalid input\\n");
        return 0;
    }
    uint32_t mask = (prefix == 0) ? 0 : UINT32_MAX << (32 - prefix);
    uint32_t b = addr | ~mask;
    printf("broadcast %" PRIu32 ".%" PRIu32 ".%" PRIu32 ".%" PRIu32 "\\n",
           (b >> 24) & 0xFF, (b >> 16) & 0xFF, (b >> 8) & 0xFF, b & 0xFF);
    return 0;
}`,
      tests: [{ stdin: '192.168.10.77/20\n' }, { stdin: '10.1.2.3/8\n' }, { stdin: '10.1.2.3/32\n', label: 'prefix 32' }, { stdin: '10.1.2/24\n', label: 'invalid address' }, { stdin: '0.0.0.0/0\n', label: 'prefix 0' }, { stdin: '192.168.1.0/31\n', label: 'prefix 31' }, { stdin: '256.1.1.1/8\n', label: 'octet out of range' }, { stdin: '10.1.2.3/8x\n', label: 'trailing garbage' }],
      hints: ['`~mask` has a 1 in every host bit; OR sets all of them.'] }),
    practice({ id: 'pnet-ethernet', level: 'hard', title: 'Parse an Ethernet header', uses: ['vlan-packet', 'network-byte-order', 'arrays-functions'],
      task: 'Read up to 64 bytes in hexadecimal, separated by white space, until end of input (bytes after the 64th are ignored). They are an Ethernet frame: 6 bytes destination MAC, 6 bytes source MAC, then a 16-bit big-endian field. If that field is `0x8100`, an 802.1Q tag follows: a 16-bit TCI and then the real EtherType. Print `destination XX:XX:XX:XX:XX:XX` and `source XX:XX:XX:XX:XX:XX` (upper-case hex); for a tagged frame `VLAN PCP P DEI D VID V`; then `EtherType 0xHHHH (NAME)`, where NAME is `IPv4` for `0x0800`, `IPv6` for `0x86DD`, `ARP` for `0x0806` and `other` otherwise; and finally `payload N bytes`, the number of bytes after the header. Print `invalid byte` if a token is not hexadecimal or is above `0xFF`, and `frame too short` if there are fewer than 14 bytes (18 for a tagged frame); in both cases print nothing else.',
      solution: `#include <stdio.h>
#include <stdint.h>
#include <inttypes.h>

static void print_mac(const char *label, const uint8_t *m)
{
    printf("%s %02X:%02X:%02X:%02X:%02X:%02X\\n", label,
           (unsigned)m[0], (unsigned)m[1], (unsigned)m[2], (unsigned)m[3], (unsigned)m[4], (unsigned)m[5]);
}

static uint16_t be16(const uint8_t *p)
{
    return (uint16_t)(((unsigned)p[0] << 8) | p[1]);
}

static const char *ethertype_name(uint16_t t)
{
    switch (t) {
    case 0x0800: return "IPv4";
    case 0x86DD: return "IPv6";
    case 0x0806: return "ARP";
    default:     return "other";
    }
}

int main(void)
{
    uint8_t frame[64];
    int n = 0;
    unsigned b;
    int r = 1;
    while (n < 64 && (r = scanf("%x", &b)) == 1) {
        if (b > 0xFF) {
            printf("invalid byte\\n");
            return 0;
        }
        frame[n++] = (uint8_t)b;
    }
    if (n < 64 && r == 0) { /* scanf stopped at something that is not hex */
        printf("invalid byte\\n");
        return 0;
    }
    if (n < 14) {
        printf("frame too short\\n");
        return 0;
    }
    int pos = 12;
    uint16_t type = be16(frame + pos);
    uint16_t tci = 0;
    int tagged = (type == 0x8100);
    if (tagged) {
        if (n < 18) {
            printf("frame too short\\n");
            return 0;
        }
        tci = be16(frame + 14);
        type = be16(frame + 16);
        pos = 18;
    } else {
        pos = 14;
    }
    print_mac("destination", frame);
    print_mac("source", frame + 6);
    if (tagged)
        printf("VLAN PCP %u DEI %u VID %u\\n", (unsigned)(tci >> 13) & 0x7u, (unsigned)(tci >> 12) & 0x1u, tci & 0x0FFFu);
    printf("EtherType 0x%04" PRIX16 " (%s)\\n", type, ethertype_name(type));
    printf("payload %d bytes\\n", n - pos);
    return 0;
}`,
      tests: [
        { stdin: 'ff ff ff ff ff ff 00 1a 2b 3c 4d 5e 08 06 00 01\n', label: 'untagged ARP' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 81 00 60 64 08 00 45 00 00 14\n', label: 'tagged IPv4, VLAN 100' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 81 00 00 64\n', label: 'tag cut short' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 86 dd 1g\n', label: 'invalid byte' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 86 dd\n', label: 'exactly 14 bytes, IPv6' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 08\n', label: '13 bytes' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 81 00 ef ff 08 06\n', label: 'exactly 18 bytes, PCP 7, DEI 0, VID 4095' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 08 00 100\n', label: 'byte above 0xFF' },
        { stdin: '00 11 22 33 44 55 66 77 88 99 aa bb 08 00' + ' 01'.repeat(56) + '\n', label: '70 bytes: the last 6 are ignored' },
      ],
      hints: ['Read all the bytes into an array first, then interpret it; a helper that turns two bytes into a big-endian 16-bit value keeps the code short.', 'After a `0x8100` tag every later field is four bytes further on.'] }),
  ],
};
