import type { Block } from '../lessons';

/* Guided project 9: an IPv4 subnet calculator. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

/* Parses a dotted-quad address such as 10.0.0.1 (the whole string).
   Returns NULL on success, or a description of the problem. */
static const char *parse_ipv4(const char *s, uint32_t *addr)
{
    uint32_t result = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return "expected four numbers separated by dots";
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return "expected four numbers separated by dots";
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return "leading zero in a number";
        unsigned value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return "number greater than 255";
            value = value * 10 + (unsigned)(*s - '0');
            s++;
        }
        if (value > 255)
            return "number greater than 255";
        result = (result << 8) | value;
    }
    if (*s != '\\0')
        return "unexpected characters after the address";
    *addr = result;
    return NULL;
}

/* Parses "A.B.C.D/P". Returns NULL on success, or the problem. */
static const char *parse_cidr(const char *s, uint32_t *addr, int *prefix)
{
    char text[16];                       /* "255.255.255.255" + '\\0' */
    const char *slash = strchr(s, '/');
    if (slash == NULL)
        return "missing /prefix";
    size_t len = (size_t)(slash - s);
    if (len >= sizeof text)
        return "expected four numbers separated by dots";
    memcpy(text, s, len);
    text[len] = '\\0';
    const char *err = parse_ipv4(text, addr);
    if (err != NULL)
        return err;

    int value = 0, digits = 0;
    for (const char *p = slash + 1; *p != '\\0'; p++) {
        if (!isdigit((unsigned char)*p) || ++digits > 2)
            return "prefix must be a number from 0 to 32";
        value = value * 10 + (*p - '0');
    }
    if (digits == 0 || value > 32)
        return "prefix must be a number from 0 to 32";
    *prefix = value;
    return NULL;
}

/* The mask with the top prefix bits set. A shift by 32 is undefined behaviour, so /0 is separate. */
static uint32_t make_mask(int prefix)
{
    return prefix == 0 ? 0 : UINT32_MAX << (32 - prefix);
}

static void print_ip(uint32_t a)
{
    printf("%u.%u.%u.%u", (unsigned)(a >> 24), (unsigned)((a >> 16) & 0xFF),
           (unsigned)((a >> 8) & 0xFF), (unsigned)(a & 0xFF));
}

static void print_binary(uint32_t a)
{
    for (int bit = 31; bit >= 0; bit--) {
        putchar((a >> bit) & 1 ? '1' : '0');
        if (bit % 8 == 0 && bit > 0)
            putchar('.');
    }
}

static void report(uint32_t addr, int prefix)
{
    uint32_t mask = make_mask(prefix);
    uint32_t network = addr & mask;
    uint32_t broadcast = addr | ~mask;

    print_ip(addr); printf("/%d\\n", prefix);
    printf("  address:    "); print_ip(addr); printf("\\n");
    printf("  mask:       "); print_ip(mask); printf("\\n");
    printf("  wildcard:   "); print_ip(~mask); printf("\\n");
    printf("  network:    "); print_ip(network); printf("\\n");
    if (prefix <= 30) {
        printf("  broadcast:  "); print_ip(broadcast); printf("\\n");
        printf("  first host: "); print_ip(network + 1); printf("\\n");
        printf("  last host:  "); print_ip(broadcast - 1); printf("\\n");
        /* 2^(32 - prefix) - 2 does not fit in 32 bits for /0, so count in 64 bits */
        printf("  usable:     %llu\\n", (1ULL << (32 - prefix)) - 2);
    } else if (prefix == 31) {
        printf("  broadcast:  none (point-to-point link, RFC 3021)\\n");
        printf("  first host: "); print_ip(network); printf("\\n");
        printf("  last host:  "); print_ip(broadcast); printf("\\n");
        printf("  usable:     2\\n");
    } else {
        printf("  broadcast:  none (single host)\\n");
        printf("  first host: "); print_ip(addr); printf("\\n");
        printf("  last host:  "); print_ip(addr); printf("\\n");
        printf("  usable:     1\\n");
    }
    printf("  binary address: "); print_binary(addr); printf("\\n");
    printf("  binary mask:    "); print_binary(mask); printf("\\n");
}

int main(void)
{
    char line[128];
    int lineno = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            printf("line %d: line too long\\n", lineno);
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;
            continue;
        }
        char *first = strtok(line, " \\t\\n");
        if (first == NULL || first[0] == '#')
            continue;                        /* blank line or comment */
        char *second = strtok(NULL, " \\t\\n");
        char *third = strtok(NULL, " \\t\\n");
        char *fourth = strtok(NULL, " \\t\\n");

        uint32_t a, b;
        int prefix;
        const char *err;
        if (strcmp(first, "same") == 0) {
            if (second == NULL || third == NULL || fourth != NULL) {
                printf("line %d: expected: same A.B.C.D/P E.F.G.H\\n", lineno);
                continue;
            }
            if ((err = parse_cidr(second, &a, &prefix)) != NULL) {
                printf("line %d: %s: %s\\n", lineno, second, err);
                continue;
            }
            if ((err = parse_ipv4(third, &b)) != NULL) {
                printf("line %d: %s: %s\\n", lineno, third, err);
                continue;
            }
            uint32_t mask = make_mask(prefix);
            print_ip(a); printf(" and "); print_ip(b);
            if ((a & mask) == (b & mask)) {
                printf(": same subnet "); print_ip(a & mask); printf("/%d\\n", prefix);
            } else {
                printf(": different subnets ("); print_ip(a & mask);
                printf("/%d and ", prefix); print_ip(b & mask); printf("/%d)\\n", prefix);
            }
        } else if (second != NULL) {
            printf("line %d: expected one address such as 192.168.10.37/26\\n", lineno);
        } else if ((err = parse_cidr(first, &a, &prefix)) != NULL) {
            printf("line %d: %s: %s\\n", lineno, first, err);
        } else {
            report(a, prefix);
        }
    }
    return 0;
}`;

export const subnetCalc: Block[] = [
  { t: 'h', slug: 'subnet-calc', text: 'Project 9: IPv4 and subnet calculator', id: 'project-subnet-calc' },
  { t: 'p', text: '**Problem statement.** An IPv4 address is a 32-bit number, and a prefix such as `/26` says how many of its top bits name the network; the remaining bits number the hosts inside it. Write a calculator that reads addresses like `192.168.10.37/26` from standard input and prints everything a network engineer needs about that subnet: mask, wildcard, network and broadcast addresses, the range of usable hosts and their number, and the address and mask in binary. A second command, `same A.B.C.D/P E.F.G.H`, says whether two addresses are in the same subnet. All the work is done with integer and bit operations on `uint32_t`; no networking library is used.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Each line is either `A.B.C.D/P` or `same A.B.C.D/P E.F.G.H`. Blank lines and lines starting with `#` are ignored.',
    'Accept only four decimal numbers from 0 to 255 without leading zeros, and a prefix of one or two digits from 0 to 32. Report anything else as `line N: input: problem` and continue.',
    'mask = the top P bits set; wildcard = `~mask`; network = `address & mask`; broadcast = `address | ~mask`.',
    'For prefixes up to /30: first host = network + 1, last host = broadcast - 1, usable hosts = 2^(32-P) - 2.',
    'A **/31** is a point-to-point link (RFC 3021): there is no broadcast address and both addresses are usable hosts (2). A **/32** is a single host: first and last host are the address itself (1).',
    'Print the address and the mask in binary, in four groups of 8 bits separated by dots.',
    '`same` prints `A and B: same subnet N/P`, or `A and B: different subnets (N1/P and N2/P)`, using the prefix of the first address for both.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Binary numbers and bits: [[binary]], [[bits-bytes]].',
    'The bit operators `&`, `|`, `~`, `<<` and `>>`: [[bit-operators]], [[op:shift]].',
    'Fixed-width unsigned integers and why unsigned arithmetic wraps instead of overflowing: [[type:int32-t-uint32-t]], [[unsigned-wraparound]].',
    'How addresses are stored and sent: [[network-byte-order]].',
    'Splitting a line into words and checking each one: [[text-processing]], [[input-validation]].',
    'Printing `unsigned long long` with `%llu`: [[fmt:u]], [[type:unsigned-long-long]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input', 'Key results'], rows: [
    ['`192.168.10.37/26`', 'mask `255.255.255.192`, wildcard `0.0.0.63`, network `192.168.10.0`, broadcast `192.168.10.63`, hosts `.1` to `.62`, usable `62`'],
    ['`172.16.5.4/12`', 'mask `255.240.0.0`, network `172.16.0.0`, broadcast `172.31.255.255`, usable `1048574`'],
    ['`10.1.2.3/31`', 'network `10.1.2.2`, broadcast `none (point-to-point link, RFC 3021)`, hosts `10.1.2.2` and `10.1.2.3`, usable `2`'],
    ['`10.1.2.3/32`', 'broadcast `none (single host)`, first and last host `10.1.2.3`, usable `1`'],
    ['`0.0.0.0/0`', 'mask `0.0.0.0`, broadcast `255.255.255.255`, usable `4294967294`'],
    ['`same 192.168.10.37/26 192.168.10.90`', '`different subnets (192.168.10.0/26 and 192.168.10.64/26)`'],
    ['`10.0.0.1/33`', '`line N: 10.0.0.1/33: prefix must be a number from 0 to 32`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Parse the address.** Read four parts separated by dots. Each part starts with a digit, has at most three digits, has no leading zero and is at most 255. Combine them with `result = (result << 8) | value`, so `192.168.10.37` becomes `0xC0A80A25`.',
    '**Parse the prefix.** Split at `/` with `strchr`, copy the address part into a small buffer (refusing anything longer than 15 characters), and read one or two digits after the slash.',
    '**Build the mask.** `UINT32_MAX << (32 - p)` keeps the top `p` bits set. For /0 this would be a shift by 32, which is **undefined behaviour** for a 32-bit type (on x86 it often gives `UINT32_MAX` instead of 0), so `make_mask` returns 0 for /0.',
    '**Compute.** network = `addr & mask`, broadcast = `addr | ~mask`. The number of usable hosts, 2^32 - 2 for /0, does not fit in 32 bits, so compute it as `(1ULL << (32 - p)) - 2` in `unsigned long long`.',
    '**Treat /31 and /32 separately**, as described in the requirements.',
    '**Print an address** by extracting each byte with a shift and `& 0xFF`. Print binary by testing bits 31 down to 0 with `(a >> bit) & 1`.',
    '**Compare two addresses.** They are in the same subnet when `(a & mask) == (b & mask)`.',
  ] },
  { t: 'code', caption: '192.168.10.37/26 in binary', code: `address   11000000.10101000.00001010.00100101   192.168.10.37
mask      11111111.11111111.11111111.11000000   255.255.255.192  (26 ones)
network   11000000.10101000.00001010.00000000   192.168.10.0     address & mask
broadcast 11000000.10101000.00001010.00111111   192.168.10.63    address | ~mask` },
  { t: 'exercise', id: 'project-subnet-calc-ex', solutionStdin: '192.168.10.37/26\n10.1.2.3/31\nsame 192.168.10.37/26 192.168.10.90\n10.0.0.1/33\n', kind: 'complete', level: 'medium', title: 'Build the subnet calculator',
    task: 'Complete `make_mask`, `print_binary`, the rest of `report` and the comparison for `same`. Parsing and line handling are already written. The tests cover ordinary subnets, the special prefixes /0, /31 and /32, the `same` command, and invalid input.',
    starter: `#include <ctype.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

/* Parses a dotted-quad address such as 10.0.0.1 (the whole string).
   Returns NULL on success, or a description of the problem. */
static const char *parse_ipv4(const char *s, uint32_t *addr)
{
    uint32_t result = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0) {
            if (*s != '.')
                return "expected four numbers separated by dots";
            s++;
        }
        if (!isdigit((unsigned char)*s))
            return "expected four numbers separated by dots";
        if (s[0] == '0' && isdigit((unsigned char)s[1]))
            return "leading zero in a number";
        unsigned value = 0;
        int digits = 0;
        while (isdigit((unsigned char)*s)) {
            if (++digits > 3)
                return "number greater than 255";
            value = value * 10 + (unsigned)(*s - '0');
            s++;
        }
        if (value > 255)
            return "number greater than 255";
        result = (result << 8) | value;
    }
    if (*s != '\\0')
        return "unexpected characters after the address";
    *addr = result;
    return NULL;
}

/* Parses "A.B.C.D/P". Returns NULL on success, or the problem. */
static const char *parse_cidr(const char *s, uint32_t *addr, int *prefix)
{
    char text[16];                       /* "255.255.255.255" + '\\0' */
    const char *slash = strchr(s, '/');
    if (slash == NULL)
        return "missing /prefix";
    size_t len = (size_t)(slash - s);
    if (len >= sizeof text)
        return "expected four numbers separated by dots";
    memcpy(text, s, len);
    text[len] = '\\0';
    const char *err = parse_ipv4(text, addr);
    if (err != NULL)
        return err;

    int value = 0, digits = 0;
    for (const char *p = slash + 1; *p != '\\0'; p++) {
        if (!isdigit((unsigned char)*p) || ++digits > 2)
            return "prefix must be a number from 0 to 32";
        value = value * 10 + (*p - '0');
    }
    if (digits == 0 || value > 32)
        return "prefix must be a number from 0 to 32";
    *prefix = value;
    return NULL;
}

/* The mask with the top prefix bits set. */
static uint32_t make_mask(int prefix)
{
    /* TODO: shift UINT32_MAX left; but a shift by 32 is undefined behaviour, so handle /0 separately */
    (void)prefix;
    return 0;
}

static void print_ip(uint32_t a)
{
    printf("%u.%u.%u.%u", (unsigned)(a >> 24), (unsigned)((a >> 16) & 0xFF),
           (unsigned)((a >> 8) & 0xFF), (unsigned)(a & 0xFF));
}

static void print_binary(uint32_t a)
{
    /* TODO: print the 32 bits from bit 31 down to bit 0, with a '.' after every 8 bits */
    (void)a;
}

static void report(uint32_t addr, int prefix)
{
    uint32_t mask = make_mask(prefix);

    print_ip(addr); printf("/%d\\n", prefix);
    printf("  address:    "); print_ip(addr); printf("\\n");
    printf("  mask:       "); print_ip(mask); printf("\\n");
    /* TODO: wildcard, network, broadcast, first host, last host, usable;
       /31 (RFC 3021) and /32 have no broadcast address */
    printf("  binary address: "); print_binary(addr); printf("\\n");
    printf("  binary mask:    "); print_binary(mask); printf("\\n");
}

int main(void)
{
    char line[128];
    int lineno = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            printf("line %d: line too long\\n", lineno);
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;
            continue;
        }
        char *first = strtok(line, " \\t\\n");
        if (first == NULL || first[0] == '#')
            continue;                        /* blank line or comment */
        char *second = strtok(NULL, " \\t\\n");
        char *third = strtok(NULL, " \\t\\n");
        char *fourth = strtok(NULL, " \\t\\n");

        uint32_t a, b;
        int prefix;
        const char *err;
        if (strcmp(first, "same") == 0) {
            if (second == NULL || third == NULL || fourth != NULL) {
                printf("line %d: expected: same A.B.C.D/P E.F.G.H\\n", lineno);
                continue;
            }
            if ((err = parse_cidr(second, &a, &prefix)) != NULL) {
                printf("line %d: %s: %s\\n", lineno, second, err);
                continue;
            }
            if ((err = parse_ipv4(third, &b)) != NULL) {
                printf("line %d: %s: %s\\n", lineno, third, err);
                continue;
            }
            /* TODO: compare the network parts of a and b, and print
               "A and B: same subnet N/P" or "A and B: different subnets (N1/P and N2/P)" */
        } else if (second != NULL) {
            printf("line %d: expected one address such as 192.168.10.37/26\\n", lineno);
        } else if ((err = parse_cidr(first, &a, &prefix)) != NULL) {
            printf("line %d: %s: %s\\n", lineno, first, err);
        } else {
            report(a, prefix);
        }
    }
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'ordinary subnets', stdin: '192.168.10.37/26\n172.16.5.4/12\n10.20.30.40/8\n' },
      { label: '/0, /30, /31 and /32', stdin: '0.0.0.0/0\n203.0.113.200/0\n198.51.100.6/30\n10.1.2.3/31\n10.1.2.3/32\n' },
      { label: 'same subnet?', stdin: 'same 192.168.10.37/26 192.168.10.62\nsame 192.168.10.37/26 192.168.10.90\nsame 10.0.0.1/0 200.1.1.1\nsame 10.1.2.2/31 10.1.2.3\n' },
      { label: 'invalid input', stdin: '# errors\n10.0.0.1/33\n10.0.0.256/24\n010.0.0.1/8\n10.0.0/8\n10.0.0.1\n10.0.0.1/\n10.0.0.1/-1\nsame 1.2.3.4/8\nsame 1.2.3.4/8 1.2.3\nhello world\n\n192.168.1.1/24\n' },
      { label: 'reads and checks the address', stdin: '1.2.3/8\n1..2.3/8\na.b.c.d/8\n1.2.3.4.5/8\n1.2.3.4x/8\n010.0.0.1/8\n256.0.0.1/8\n1111.0.0.1/8\n1234567890123456/8\n0.0.0.0/8\n' },
      { label: 'reads and checks the prefix', stdin: '10.0.0.1\n10.0.0.1/\n10.0.0.1/33\n10.0.0.1/100\n10.0.0.1/-1\n10.0.0.1/8x\n10.0.0.1/05\n' },
      { label: 'builds the mask and wildcard', stdin: '10.9.8.7/1\n10.9.8.7/23\n' },
      { label: 'network, broadcast and host range', stdin: '192.168.1.130/25\n10.255.255.255/16\n198.51.100.6/30\n' },
      { label: 'counts hosts in 64 bits, /0 included', stdin: '0.0.0.0/0\n255.255.255.255/0\n128.0.0.1/1\n' },
      { label: '/31 and /32', stdin: '10.1.2.2/31\n10.1.2.3/31\n255.255.255.255/32\n0.0.0.0/32\n' },
      { label: 'prints address and mask in binary', stdin: '255.0.170.1/20\n1.2.4.8/7\n' },
      { label: 'compares two addresses with same', stdin: 'same 192.168.10.37/26 192.168.10.0\nsame 192.168.10.37/26 192.168.10.63\nsame 192.168.10.37/26 192.168.10.64\nsame 10.1.2.3/32 10.1.2.3\nsame 10.1.2.3/32 10.1.2.4\nsame 10.0.0.1/8 11.0.0.1\n' },
      { label: 'checks the arguments of same', stdin: 'same\nsame 1.2.3.4/8\nsame 1.2.3.4/8 5.6.7.8 9.9.9.9\nsame 1.2.3.4 5.6.7.8\nsame 1.2.3.4/40 5.6.7.8\nsame 1.2.3.4/8 5.6.7.8/8\nsame 1.2.3.4/8 05.6.7.8\n' },
      { label: 'skips comments and blank lines, reports extra words and long lines', stdin: '\n   \n# comment\n  # indented comment\n10.0.0.1/8 extra\nhello\n1111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111\n10.0.0.1/30\n' },
    ],
    milestones: [
      { title: 'Reads and checks the address', tests: [4] },
      { title: 'Reads and checks the prefix', tests: [5] },
      { title: 'Builds the mask and wildcard', tests: [6] },
      { title: 'Network, broadcast and host range', tests: [7] },
      { title: 'Counts hosts in 64 bits, /0 included', tests: [8] },
      { title: 'Point-to-point /31 and single-host /32', tests: [9] },
      { title: 'Prints address and mask in binary', tests: [10] },
      { title: 'Compares two addresses with same', tests: [11] },
      { title: 'Checks the arguments of same', tests: [12] },
      { title: 'Skips comments, blank lines and overlong lines', tests: [13] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: ['`(a >> 24) & 0xFF` is the first number of the dotted address, `a & 0xFF` the last.', 'Use `prefix == 0 ? 0 : UINT32_MAX << (32 - prefix)`.', 'For /31, the two hosts are the network address and `network | 1`.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['`010.0.0.1/8`', 'reports `leading zero in a number`', 'some C functions and tools read a leading zero as octal (`010` is 8), so the input is ambiguous and is refused'],
    ['`10.0.0.256/24` or `1111.0.0.1/8`', 'reports `number greater than 255`', 'each part must fit in one byte; at most three digits are read, so the value cannot overflow'],
    ['`10.0.0.1/33`, `10.0.0.1/` or `10.0.0.1/-1`', 'reports `prefix must be a number from 0 to 32`', 'only one or two digits are accepted, then the range is checked'],
    ['`10.0.0.1/05`', 'accepted as /5', 'the prefix is a decimal number, so a leading zero there is harmless'],
    ['`0.0.0.0/0`', 'mask `0.0.0.0`, usable `4294967294`', '/0 is a special case in `make_mask`, and the host count is computed in 64 bits'],
    ['`same 10.1.2.2/31 10.1.2.3`', 'same subnet `10.1.2.2/31`', 'only the network parts are compared, so this works for every prefix'],
    ['a line longer than 127 characters', 'reports `line too long` and skips the rest of the line', 'no `\\n` in the buffer and the input has not ended ([[line-input]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Accept a mask such as `255.255.255.192` instead of `/26`, and check that its one-bits are contiguous: `~mask + 1` must be a power of two.',
    'Split a network into smaller subnets: `split 10.0.0.0/24 /26` lists the four /26 networks.',
    'Print the address class and whether it is private (10/8, 172.16/12, 192.168/16), loopback (127/8) or link-local (169.254/16).',
    'Find the smallest subnet that contains two given addresses: count the leading bits on which they agree with `a ^ b`.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
