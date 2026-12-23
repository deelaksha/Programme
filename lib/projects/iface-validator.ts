import type { Block } from '../lessons';

/* Guided project 8: a network interface configuration validator. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define MAXLINE 126     /* longest accepted line, without the newline */
#define MAXNAME 32      /* interface names: 31 characters + '\\0' */
#define MAXIPS 64       /* addresses remembered for the duplicate check */

struct iface {
    char name[MAXNAME];
    int line;           /* line of the "interface" statement */
    int errors;
    int seen_ip, seen_mtu, seen_mac, seen_vlan, seen_admin;
};

struct used_ip {
    uint32_t addr;
    char owner[MAXNAME];
};

static struct used_ip used[MAXIPS];
static int nused = 0;

/* Reads one line without its newline. Returns 1, 0 at the end of input,
   or -1 if the line was too long (the rest of it is skipped). */
static int read_line(char *buf, int size)
{
    if (fgets(buf, size, stdin) == NULL)
        return 0;
    size_t len = strcspn(buf, "\\n");
    if (buf[len] == '\\n' || feof(stdin)) {
        buf[len] = '\\0';
        return 1;
    }
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;
    return -1;
}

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

/* Parses a decimal number of 1 to 6 digits. Returns 1 on success. */
static int parse_number(const char *s, long *out)
{
    long value = 0;
    int digits = 0;
    for (; *s != '\\0'; s++) {
        if (!isdigit((unsigned char)*s) || ++digits > 6)
            return 0;
        value = value * 10 + (*s - '0');
    }
    *out = value;
    return digits > 0;
}

static int hex_value(char c)
{
    if (c >= '0' && c <= '9') return c - '0';
    c = (char)tolower((unsigned char)c);
    return c - 'a' + 10;              /* only called after isxdigit */
}

/* Checks "ip A.B.C.D/P". Returns NULL if valid, or the problem. */
static const char *check_ip(const char *arg, const struct iface *ifc)
{
    static char msg[96];
    char text[20];
    const char *slash = strchr(arg, '/');
    if (slash == NULL)
        return "missing /prefix";
    size_t len = (size_t)(slash - arg);
    if (len >= sizeof text)
        return "expected four numbers separated by dots";
    memcpy(text, arg, len);
    text[len] = '\\0';

    uint32_t addr;
    const char *err = parse_ipv4(text, &addr);
    if (err != NULL)
        return err;
    long prefix;
    if (!parse_number(slash + 1, &prefix) || prefix > 32)
        return "prefix must be a number from 0 to 32";

    /* A shift by 32 is undefined behaviour, so /0 is handled separately. */
    uint32_t mask = prefix == 0 ? 0 : UINT32_MAX << (32 - prefix);
    if (prefix <= 30) {               /* /31 and /32 have no network or broadcast address */
        if ((addr & ~mask) == 0)
            return "this is the network address of the subnet";
        if ((addr | mask) == UINT32_MAX)
            return "this is the broadcast address of the subnet";
    }
    for (int i = 0; i < nused; i++) {
        if (used[i].addr == addr) {
            snprintf(msg, sizeof msg, "address already used by %s", used[i].owner);
            return msg;
        }
    }
    if (nused < MAXIPS) {
        used[nused].addr = addr;
        strcpy(used[nused].owner, ifc->name);
        nused++;
    }
    return NULL;
}

/* Checks "mac xx:xx:xx:xx:xx:xx". Returns NULL if valid, or the problem. */
static const char *check_mac(const char *arg)
{
    if (strlen(arg) != 17)
        return "expected six pairs of hex digits, such as 00:11:22:33:44:55";
    int all_zero = 1;
    for (int i = 0; i < 17; i++) {
        if (i % 3 == 2) {
            if (arg[i] != ':')
                return "expected six pairs of hex digits, such as 00:11:22:33:44:55";
        } else {
            if (!isxdigit((unsigned char)arg[i]))
                return "expected six pairs of hex digits, such as 00:11:22:33:44:55";
            if (arg[i] != '0')
                all_zero = 0;
        }
    }
    if (all_zero)
        return "the all-zero address is not allowed";
    int first = hex_value(arg[0]) * 16 + hex_value(arg[1]);
    if (first & 1)
        return "multicast address (lowest bit of the first octet is set)";
    return NULL;
}

/* Validates one "keyword value" line inside an interface block. */
static void check_field(struct iface *ifc, const char *kw, const char *arg, int lineno)
{
    const char *err = NULL;
    int *seen = NULL;
    long n;

    if (strcmp(kw, "ip") == 0)          seen = &ifc->seen_ip;
    else if (strcmp(kw, "mtu") == 0)    seen = &ifc->seen_mtu;
    else if (strcmp(kw, "mac") == 0)    seen = &ifc->seen_mac;
    else if (strcmp(kw, "vlan") == 0)   seen = &ifc->seen_vlan;
    else if (strcmp(kw, "admin") == 0)  seen = &ifc->seen_admin;

    if (seen == NULL)
        err = "unknown setting";
    else if (*seen)
        err = "given twice";
    else if (arg == NULL)
        err = "missing value";
    else if (strcmp(kw, "ip") == 0)
        err = check_ip(arg, ifc);
    else if (strcmp(kw, "mtu") == 0) {
        if (!parse_number(arg, &n) || n < 68 || n > 9216)
            err = "must be a number from 68 to 9216";
    } else if (strcmp(kw, "mac") == 0)
        err = check_mac(arg);
    else if (strcmp(kw, "vlan") == 0) {
        if (!parse_number(arg, &n) || n < 1 || n > 4094)
            err = "must be from 1 to 4094 (0 and 4095 are reserved)";
    } else if (strcmp(arg, "up") != 0 && strcmp(arg, "down") != 0)
        err = "must be up or down";

    if (seen != NULL)
        *seen = 1;
    if (err != NULL) {
        if (arg != NULL)
            printf("  line %d: %s %s: %s\\n", lineno, kw, arg, err);
        else
            printf("  line %d: %s: %s\\n", lineno, kw, err);
        ifc->errors++;
    }
}

/* Prints the result of one interface and updates the totals. */
static void finish(const struct iface *ifc, int *valid, int *invalid)
{
    if (ifc->errors == 0) {
        printf("  result: valid\\n");
        (*valid)++;
    } else {
        printf("  result: INVALID (%d error%s)\\n", ifc->errors, ifc->errors == 1 ? "" : "s");
        (*invalid)++;
    }
}

int main(void)
{
    char line[MAXLINE + 2];
    struct iface cur = {0};
    int open = 0;                     /* inside an interface block? */
    int lineno = 0, r, valid = 0, invalid = 0, other = 0;
    char names[64][MAXNAME];          /* interface names seen so far */
    int nnames = 0;

    while ((r = read_line(line, sizeof line)) != 0) {
        lineno++;
        if (r < 0) {
            printf("%sline %d: line longer than %d characters\\n", open ? "  " : "", lineno, MAXLINE);
            if (open) cur.errors++; else other++;
            continue;
        }
        char *kw = strtok(line, " \\t");
        if (kw == NULL || kw[0] == '#')
            continue;                 /* blank line or comment */
        char *arg = strtok(NULL, " \\t");
        char *extra = strtok(NULL, " \\t");

        if (strcmp(kw, "interface") == 0) {
            if (open) {
                printf("  line %d: missing 'end' before the next interface\\n", lineno);
                cur.errors++;
                finish(&cur, &valid, &invalid);
            }
            open = 0;
            if (arg == NULL || extra != NULL || strlen(arg) >= MAXNAME) {
                printf("line %d: expected: interface NAME (at most %d characters)\\n", lineno, MAXNAME - 1);
                other++;
                continue;
            }
            memset(&cur, 0, sizeof cur);
            strcpy(cur.name, arg);
            cur.line = lineno;
            open = 1;
            printf("interface %s (line %d)\\n", cur.name, lineno);
            for (int i = 0; i < nnames; i++) {
                if (strcmp(names[i], arg) == 0) {
                    printf("  line %d: interface %s is defined twice\\n", lineno, arg);
                    cur.errors++;
                    break;
                }
            }
            if (nnames < 64)
                strcpy(names[nnames++], arg);
        } else if (strcmp(kw, "end") == 0) {
            if (!open) {
                printf("line %d: 'end' without an interface\\n", lineno);
                other++;
                continue;
            }
            finish(&cur, &valid, &invalid);
            open = 0;
        } else if (!open) {
            printf("line %d: '%s' outside an interface block\\n", lineno, kw);
            other++;
        } else if (extra != NULL) {
            printf("  line %d: %s: too many values\\n", lineno, kw);
            cur.errors++;
        } else {
            check_field(&cur, kw, arg, lineno);
        }
    }
    if (open) {
        printf("  line %d: missing 'end' at the end of input\\n", lineno);
        cur.errors++;
        finish(&cur, &valid, &invalid);
    }
    printf("summary: %d interface%s, %d valid, %d invalid, %d other error%s\\n",
           valid + invalid, valid + invalid == 1 ? "" : "s", valid, invalid,
           other, other == 1 ? "" : "s");
    return 0;
}`;

export const ifaceValidator: Block[] = [
  { t: 'h', slug: 'iface-validator', text: 'Project 8: Network interface configuration validator', id: 'project-iface-validator' },
  { t: 'p', text: '**Problem statement.** A network switch is configured with blocks of text, one per interface. A typing mistake in such a file (an address with a wrong prefix, an MTU that the hardware does not support, a reserved VLAN number) can take a link down, so it is worth checking the file before it is applied. Write a validator that reads interface blocks from standard input, checks every field, prints a report for each interface and a summary at the end. Everything is plain text processing in C: no networking library is needed, and addresses are parsed by hand into a `uint32_t`.' },
  { t: 'code', caption: 'The input format', code: `interface Ethernet0
  ip 10.0.0.1/24
  mtu 9100
  mac 00:11:22:33:44:55
  vlan 100
  admin up
end` },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'A block starts with `interface NAME` (at most 31 characters) and ends with `end`. Inside it, each line is `keyword value`; every field is optional but may appear only once. Blank lines and lines starting with `#` are ignored; indentation does not matter.',
    '`ip A.B.C.D/P`: four decimal numbers from 0 to 255 without leading zeros (`010` is rejected, because many tools read it as octal), and a prefix from 0 to 32. For prefixes up to /30, the address must not be the **network address** (all host bits 0) or the **broadcast address** (all host bits 1). A /31 (point-to-point link, RFC 3021) and a /32 (single host) have no such addresses.',
    'No address may be used by two interfaces. Only the address is compared, not the prefix.',
    '`mtu N`: from 68 to 9216. `vlan N`: from 1 to 4094, because 0 and 4095 are reserved by IEEE 802.1Q. `admin up` or `admin down`.',
    '`mac xx:xx:xx:xx:xx:xx`: six pairs of hex digits (either case) separated by colons. Reject `00:00:00:00:00:00` and any **multicast** address, which has the lowest bit of the first octet set (this includes the broadcast address `ff:ff:ff:ff:ff:ff`).',
    'Report each problem with its line number, indented under its interface, for example `line 3: mtu 10000: must be a number from 68 to 9216`. After the block print `result: valid` or `result: INVALID (k errors)`. Problems outside a block (a field outside any interface, a stray `end`) are listed without indentation.',
    'Also report: unknown keywords, a missing value, too many values, an interface defined twice, a missing `end`, and lines longer than 126 characters. Finish with `summary: n interfaces, v valid, i invalid, e other errors`.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Reading lines and detecting overlong ones: [[line-input]]. Validating every field before using it: [[input-validation]].',
    'An IPv4 address is a 32-bit unsigned number: [[type:int32-t-uint32-t]], [[network-byte-order]].',
    'Building and applying masks with `<<`, `&`, `|` and `~`: [[bit-operators]], [[op:shift]].',
    'Reading hex digits: [[hexadecimal]], [[fn:ctype-tests]].',
    'Keeping the state of the current block in a struct: [[struct-basics]], [[structs-functions]].',
    'Small functions that return `NULL` for success or an error message: [[function-design]], [[string-compare]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Field line', 'Report line'], rows: [
    ['`ip 10.0.0.1/24`', 'no message (valid)'],
    ['`ip 10.0.0.0/24`', '`ip 10.0.0.0/24: this is the network address of the subnet`'],
    ['`ip 192.168.1.255/24`', '`ip 192.168.1.255/24: this is the broadcast address of the subnet`'],
    ['`ip 10.0.0.0/31`', 'no message: both addresses of a /31 are usable'],
    ['`ip 010.1.1.1/24`', '`ip 010.1.1.1/24: leading zero in a number`'],
    ['`mtu 10000`', '`mtu 10000: must be a number from 68 to 9216`'],
    ['`mac 01:00:5e:00:00:01`', '`mac 01:00:5e:00:00:01: multicast address (lowest bit of the first octet is set)`'],
    ['`vlan 4095`', '`vlan 4095: must be from 1 to 4094 (0 and 4095 are reserved)`'],
    ['the same `ip` in a second interface', '`ip 10.0.0.1/24: address already used by Ethernet0`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Split each line into words** with `strtok(line, " \\t")`: the keyword, the value and a possible third word (an error). `strtok` handles any amount of indentation, and a long word cannot overflow anything because the words stay in the line buffer.',
    '**Track the open block** in a `struct iface`: name, error count and one `seen_` flag per field. `interface` fills a fresh struct; `end` prints the result and closes it.',
    '**Parse the address by hand.** For each of the four parts: there must be a digit; a `0` followed by another digit is a leading zero; read at most three digits; the value must be at most 255. Shift the result left by 8 and OR in the part. After the fourth part the string must end.',
    '**Build the mask** from the prefix. `UINT32_MAX << (32 - p)` sets the top `p` bits, but for `p == 0` it would shift by 32, which is undefined behaviour for a 32-bit value, so use `0` for /0.',
    '**Check the host part.** `addr & ~mask` keeps only the host bits: if they are all 0, it is the network address. `addr | mask` sets all network bits: if the result is `UINT32_MAX`, the host bits were all 1 and it is the broadcast address. Skip both checks for /31 and /32.',
    '**Check the MAC address** character by character: positions 2, 5, 8, 11 and 14 are colons, all others hex digits. Convert the first two digits to a number and test bit 0.',
    '**Remember valid addresses** with the name of their interface in an array, and search it before accepting a new one.',
  ] },
  { t: 'code', caption: 'Mask, network and broadcast tests for 192.168.1.255/24', code: `uint32_t mask = prefix == 0 ? 0 : UINT32_MAX << (32 - prefix);   /* 0xFFFFFF00 */
/* addr        = 0xC0A801FF  (192.168.1.255)
   addr & ~mask = 0x000000FF  -> not 0, so not the network address
   addr | mask  = 0xFFFFFFFF  -> all ones: the broadcast address */` },
  { t: 'exercise', id: 'project-iface-validator-ex', solutionStdin: 'interface Ethernet0\n  ip 10.0.0.1/24\n  mtu 9100\n  mac 00:11:22:33:44:55\n  vlan 100\n  admin up\nend\ninterface Ethernet4\n  ip 10.0.0.255/24\n  mtu 9217\n  mac 01:80:c2:00:00:0e\n  vlan 4095\nend\ninterface Ethernet8\n  ip 10.0.0.1/24\n  admin up\nend\n', kind: 'complete', level: 'hard', title: 'Build the interface validator',
    task: 'Complete `parse_ipv4`, the network and broadcast checks in `check_ip`, and `check_mac`. Line reading, the block structure and the other fields are already written. The tests cover valid blocks (including /31 and /32), wrong values for every field, address syntax errors, and structural errors such as a missing `end`.',
    starter: `#include <ctype.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define MAXLINE 126     /* longest accepted line, without the newline */
#define MAXNAME 32      /* interface names: 31 characters + '\\0' */
#define MAXIPS 64       /* addresses remembered for the duplicate check */

struct iface {
    char name[MAXNAME];
    int line;           /* line of the "interface" statement */
    int errors;
    int seen_ip, seen_mtu, seen_mac, seen_vlan, seen_admin;
};

struct used_ip {
    uint32_t addr;
    char owner[MAXNAME];
};

static struct used_ip used[MAXIPS];
static int nused = 0;

/* Reads one line without its newline. Returns 1, 0 at the end of input,
   or -1 if the line was too long (the rest of it is skipped). */
static int read_line(char *buf, int size)
{
    if (fgets(buf, size, stdin) == NULL)
        return 0;
    size_t len = strcspn(buf, "\\n");
    if (buf[len] == '\\n' || feof(stdin)) {
        buf[len] = '\\0';
        return 1;
    }
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;
    return -1;
}

/* Parses a dotted-quad address such as 10.0.0.1 (the whole string).
   Returns NULL on success, or a description of the problem. */
static const char *parse_ipv4(const char *s, uint32_t *addr)
{
    /* TODO: read four numbers separated by dots; reject a leading zero (such as 010),
       a number greater than 255 and anything after the fourth number;
       build the address with (result << 8) | value */
    (void)s;
    *addr = 0;
    return "not written yet";
}

/* Parses a decimal number of 1 to 6 digits. Returns 1 on success. */
static int parse_number(const char *s, long *out)
{
    long value = 0;
    int digits = 0;
    for (; *s != '\\0'; s++) {
        if (!isdigit((unsigned char)*s) || ++digits > 6)
            return 0;
        value = value * 10 + (*s - '0');
    }
    *out = value;
    return digits > 0;
}

/* Checks "ip A.B.C.D/P". Returns NULL if valid, or the problem. */
static const char *check_ip(const char *arg, const struct iface *ifc)
{
    static char msg[96];
    char text[20];
    const char *slash = strchr(arg, '/');
    if (slash == NULL)
        return "missing /prefix";
    size_t len = (size_t)(slash - arg);
    if (len >= sizeof text)
        return "expected four numbers separated by dots";
    memcpy(text, arg, len);
    text[len] = '\\0';

    uint32_t addr;
    const char *err = parse_ipv4(text, &addr);
    if (err != NULL)
        return err;
    long prefix;
    if (!parse_number(slash + 1, &prefix) || prefix > 32)
        return "prefix must be a number from 0 to 32";

    /* TODO: build the mask from the prefix (careful: a shift by 32 is undefined behaviour);
       for prefixes up to 30, reject the network address (all host bits 0)
       and the broadcast address (all host bits 1) */
    for (int i = 0; i < nused; i++) {
        if (used[i].addr == addr) {
            snprintf(msg, sizeof msg, "address already used by %s", used[i].owner);
            return msg;
        }
    }
    if (nused < MAXIPS) {
        used[nused].addr = addr;
        strcpy(used[nused].owner, ifc->name);
        nused++;
    }
    return NULL;
}

/* Checks "mac xx:xx:xx:xx:xx:xx". Returns NULL if valid, or the problem. */
static const char *check_mac(const char *arg)
{
    /* TODO: check the length (17), the colons and the hex digits (isxdigit);
       reject the all-zero address and a multicast address
       (lowest bit of the first octet set) */
    (void)arg;
    return NULL;
}

/* Validates one "keyword value" line inside an interface block. */
static void check_field(struct iface *ifc, const char *kw, const char *arg, int lineno)
{
    const char *err = NULL;
    int *seen = NULL;
    long n;

    if (strcmp(kw, "ip") == 0)          seen = &ifc->seen_ip;
    else if (strcmp(kw, "mtu") == 0)    seen = &ifc->seen_mtu;
    else if (strcmp(kw, "mac") == 0)    seen = &ifc->seen_mac;
    else if (strcmp(kw, "vlan") == 0)   seen = &ifc->seen_vlan;
    else if (strcmp(kw, "admin") == 0)  seen = &ifc->seen_admin;

    if (seen == NULL)
        err = "unknown setting";
    else if (*seen)
        err = "given twice";
    else if (arg == NULL)
        err = "missing value";
    else if (strcmp(kw, "ip") == 0)
        err = check_ip(arg, ifc);
    else if (strcmp(kw, "mtu") == 0) {
        if (!parse_number(arg, &n) || n < 68 || n > 9216)
            err = "must be a number from 68 to 9216";
    } else if (strcmp(kw, "mac") == 0)
        err = check_mac(arg);
    else if (strcmp(kw, "vlan") == 0) {
        if (!parse_number(arg, &n) || n < 1 || n > 4094)
            err = "must be from 1 to 4094 (0 and 4095 are reserved)";
    } else if (strcmp(arg, "up") != 0 && strcmp(arg, "down") != 0)
        err = "must be up or down";

    if (seen != NULL)
        *seen = 1;
    if (err != NULL) {
        if (arg != NULL)
            printf("  line %d: %s %s: %s\\n", lineno, kw, arg, err);
        else
            printf("  line %d: %s: %s\\n", lineno, kw, err);
        ifc->errors++;
    }
}

/* Prints the result of one interface and updates the totals. */
static void finish(const struct iface *ifc, int *valid, int *invalid)
{
    if (ifc->errors == 0) {
        printf("  result: valid\\n");
        (*valid)++;
    } else {
        printf("  result: INVALID (%d error%s)\\n", ifc->errors, ifc->errors == 1 ? "" : "s");
        (*invalid)++;
    }
}

int main(void)
{
    char line[MAXLINE + 2];
    struct iface cur = {0};
    int open = 0;                     /* inside an interface block? */
    int lineno = 0, r, valid = 0, invalid = 0, other = 0;
    char names[64][MAXNAME];          /* interface names seen so far */
    int nnames = 0;

    while ((r = read_line(line, sizeof line)) != 0) {
        lineno++;
        if (r < 0) {
            printf("%sline %d: line longer than %d characters\\n", open ? "  " : "", lineno, MAXLINE);
            if (open) cur.errors++; else other++;
            continue;
        }
        char *kw = strtok(line, " \\t");
        if (kw == NULL || kw[0] == '#')
            continue;                 /* blank line or comment */
        char *arg = strtok(NULL, " \\t");
        char *extra = strtok(NULL, " \\t");

        if (strcmp(kw, "interface") == 0) {
            if (open) {
                printf("  line %d: missing 'end' before the next interface\\n", lineno);
                cur.errors++;
                finish(&cur, &valid, &invalid);
            }
            open = 0;
            if (arg == NULL || extra != NULL || strlen(arg) >= MAXNAME) {
                printf("line %d: expected: interface NAME (at most %d characters)\\n", lineno, MAXNAME - 1);
                other++;
                continue;
            }
            memset(&cur, 0, sizeof cur);
            strcpy(cur.name, arg);
            cur.line = lineno;
            open = 1;
            printf("interface %s (line %d)\\n", cur.name, lineno);
            for (int i = 0; i < nnames; i++) {
                if (strcmp(names[i], arg) == 0) {
                    printf("  line %d: interface %s is defined twice\\n", lineno, arg);
                    cur.errors++;
                    break;
                }
            }
            if (nnames < 64)
                strcpy(names[nnames++], arg);
        } else if (strcmp(kw, "end") == 0) {
            if (!open) {
                printf("line %d: 'end' without an interface\\n", lineno);
                other++;
                continue;
            }
            finish(&cur, &valid, &invalid);
            open = 0;
        } else if (!open) {
            printf("line %d: '%s' outside an interface block\\n", lineno, kw);
            other++;
        } else if (extra != NULL) {
            printf("  line %d: %s: too many values\\n", lineno, kw);
            cur.errors++;
        } else {
            check_field(&cur, kw, arg, lineno);
        }
    }
    if (open) {
        printf("  line %d: missing 'end' at the end of input\\n", lineno);
        cur.errors++;
        finish(&cur, &valid, &invalid);
    }
    printf("summary: %d interface%s, %d valid, %d invalid, %d other error%s\\n",
           valid + invalid, valid + invalid == 1 ? "" : "s", valid, invalid,
           other, other == 1 ? "" : "s");
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'valid interfaces, /31 and /32', stdin: '# leaf switch\ninterface Ethernet0\n  ip 10.0.0.1/24\n  mtu 9100\n  mac 00:11:22:33:44:55\n  vlan 100\n  admin up\nend\n\ninterface Ethernet4\n  ip 10.0.1.0/31\n  mac 02:AB:cd:00:00:01\n  mtu 68\n  vlan 4094\n  admin down\nend\ninterface Loopback0\n  ip 10.255.0.1/32\nend\n' },
      { label: 'wrong values', stdin: 'interface Ethernet4\n  ip 10.0.0.0/24\n  mtu 10000\n  mac 01:00:5e:00:00:01\n  vlan 4095\n  admin enabled\nend\ninterface Ethernet8\n  ip 192.168.1.255/24\n  mac 00:00:00:00:00:00\n  vlan 0\n  mtu 67\nend\ninterface Ethernet12\n  mac ff:ff:ff:ff:ff:ff\n  speed 100G\n  mtu\nend\n' },
      { label: 'address syntax', stdin: 'interface A\n  ip 10.0.0.256/24\nend\ninterface B\n  ip 010.1.1.1/24\nend\ninterface C\n  ip 10.0.0/24\nend\ninterface D\n  ip 10.0.0.1\nend\ninterface E\n  ip 10.0.0.1/33\nend\ninterface F\n  ip 10.0.0.1.2/8\nend\ninterface G\n  ip 0.0.0.0/0\nend\ninterface H\n  ip 1.2.3.4/0\nend\n' },
      { label: 'duplicates and structure', stdin: 'mtu 1500\ninterface Ethernet0\n  ip 10.0.0.1/24\n  ip 10.0.0.2/24\nend\ninterface Ethernet4\n  ip 10.0.0.1/24\n  vlan 10 20\ninterface Ethernet0\n  mac 00:11:22:33:44:55\nend\nend\ninterface Ethernet16\n  admin up\n' },
      { label: 'empty input', stdin: '' },
      { label: 'opens and closes interface blocks', stdin: '# comment\n\ninterface Ethernet0\n	admin up\n      # indented comment\n   \nend\ninterface Ethernet4\nend\n' },
      { label: 'reports structure errors', stdin: 'mtu 1500\nend\ninterface\ninterface a b\ninterface abcdefghijklmnopqrstuvwxyz123456\ninterface abcdefghijklmnopqrstuvwxyz12345\n  admin up\ninterface Ethernet0\n  admin up\nend\ninterface Ethernet0\nend\ninterface Ethernet8\n  admin down\n' },
      { label: 'reports lines longer than 126 characters', stdin: '# xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\n# xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\ninterface Ethernet0\n  # yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy\n  admin up\nend\n' },
      { label: 'checks keywords, values and repeated fields', stdin: 'interface Ethernet0\n  speed 100G\n  mtu\n  vlan 10 20\n  mtu 1500\n  mtu 1500\n  admin up\n  admin down\nend\n' },
      { label: 'checks mtu, vlan and admin', stdin: 'interface A\n  mtu 68\n  vlan 1\n  admin down\nend\ninterface B\n  mtu 9216\n  vlan 4094\n  admin up\nend\ninterface C\n  mtu 67\n  vlan 0\n  admin UP\nend\ninterface D\n  mtu 9217\n  vlan 4095\n  admin enabled\nend\ninterface E\n  mtu 1234567\n  vlan -1\nend\ninterface F\n  mtu 15OO\n  vlan 10a\nend\n' },
      { label: 'parses dotted-quad addresses', stdin: 'interface A\n  ip 10.0.0.256/24\nend\ninterface B\n  ip 010.1.1.1/24\nend\ninterface C\n  ip 1..2.3/24\nend\ninterface D\n  ip a.b.c.d/24\nend\ninterface E\n  ip 1.2.3.4x/24\nend\ninterface F\n  ip 1111.1.1.1/8\nend\ninterface G\n  ip 1.2.3/24\nend\ninterface H\n  ip 123456789012345678901/8\nend\ninterface I\n  ip 0.0.0.1/8\nend\ninterface J\n  ip 255.255.255.254/24\nend\n' },
      { label: 'reads the prefix', stdin: 'interface A\n  ip 10.0.0.1\nend\ninterface B\n  ip 10.0.0.2/\nend\ninterface C\n  ip 10.0.0.3/33\nend\ninterface D\n  ip 10.0.0.4/-1\nend\ninterface E\n  ip 10.0.0.5/2x\nend\ninterface F\n  ip 10.0.0.6/024\nend\ninterface G\n  ip 10.0.0.7/0\nend\n' },
      { label: 'rejects network and broadcast addresses', stdin: 'interface A\n  ip 10.0.0.0/24\nend\ninterface B\n  ip 10.0.0.255/24\nend\ninterface C\n  ip 10.0.0.128/25\nend\ninterface D\n  ip 10.0.0.127/25\nend\ninterface E\n  ip 10.0.1.4/30\nend\ninterface F\n  ip 10.0.1.5/30\nend\ninterface G\n  ip 10.0.2.0/31\nend\ninterface H\n  ip 10.0.2.1/31\nend\ninterface I\n  ip 10.0.3.0/32\nend\ninterface J\n  ip 0.0.0.0/0\nend\ninterface K\n  ip 255.255.255.255/0\nend\n' },
      { label: 'checks MAC addresses', stdin: 'interface A\n  mac 02:AB:cd:EF:00:01\nend\ninterface B\n  mac 0a:00:00:00:00:01\nend\ninterface C\n  mac 00:11:22:33:44\nend\ninterface D\n  mac 00-11-22-33-44-55\nend\ninterface E\n  mac 00:11:22:33:44:5g\nend\ninterface F\n  mac 00:11:22:33:44:555\nend\ninterface G\n  mac 00:00:00:00:00:00\nend\ninterface H\n  mac 01:00:5e:00:00:01\nend\ninterface I\n  mac 0B:00:00:00:00:01\nend\ninterface J\n  mac ff:ff:ff:ff:ff:ff\nend\n' },
      { label: 'finds addresses used twice', stdin: 'interface A\n  ip 10.0.0.1/24\nend\ninterface B\n  ip 10.0.0.1/16\nend\ninterface C\n  mtu 1\n  ip 10.0.0.2/24\nend\ninterface D\n  ip 10.0.0.2/24\nend\ninterface E\n  ip 10.0.0.0/24\nend\ninterface F\n  ip 10.0.0.0/31\nend\n' },
    ],
    milestones: [
      { title: 'Opens and closes interface blocks', tests: [5] },
      { title: 'Reports structure errors', tests: [6] },
      { title: 'Reports overlong lines', tests: [7] },
      { title: 'Checks keywords, values and repeated fields', tests: [8] },
      { title: 'Checks mtu, vlan and admin', tests: [9] },
      { title: 'Parses dotted-quad addresses', tests: [10] },
      { title: 'Reads the prefix', tests: [11] },
      { title: 'Rejects network and broadcast addresses', tests: [12] },
      { title: 'Checks MAC addresses', tests: [13] },
      { title: 'Finds addresses used twice', tests: [14] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3, 4] },
    ],
    hints: ['Test `s[0] == \'0\' && isdigit((unsigned char)s[1])` before reading a part: that is exactly a leading zero.', 'Write the mask for /0 as a special case; `UINT32_MAX << 32` is undefined behaviour, not 0.', 'The first octet of the MAC address is `hex_value(arg[0]) * 16 + hex_value(arg[1])`; multicast means `first & 1`.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['a field appears twice in a block', 'reports `given twice`; the second value is not checked', 'the `seen_` flag is set by the first occurrence'],
    ['`interface` before the previous block\'s `end`', 'reports `missing \'end\' before the next interface`, closes the open block (counting the error) and starts the new one', 'one missing line should not hide the rest of the file'],
    ['the input ends inside a block', 'reports `missing \'end\' at the end of input` and still prints that interface\'s result', 'the open block is finished after the loop ([[eof]])'],
    ['`ip 0.0.0.0/0` or `ip 255.255.255.255/0`', 'reported as the network or broadcast address', 'with /0 every bit is a host bit; the mask is 0 without any shift by 32'],
    ['`ip 1.2.3.4/0` or `ip 10.0.0.1/024`', 'accepted', 'any other address is a valid host in /0; the prefix is read as a decimal number, so `024` is 24'],
    ['an invalid interface uses an address', 'a later interface using the same address is still reported as a duplicate', 'every address that is valid by itself is remembered, even if another field of its block is wrong'],
    ['more than 64 addresses', 'addresses after the 64th are not remembered, so duplicates among them are not found', 'the table has a fixed size and is never written past its end'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Detect overlapping subnets on different interfaces, for example `10.0.0.1/24` and `10.0.0.200/25`: compare the networks using the shorter of the two masks.',
    'Accept several addresses per interface (`ip` lines with `secondary`).',
    'Check that the VLAN and `mtu` values agree with a VLAN table from a second file ([[text-files]]).',
    'Print a cleaned-up configuration of the valid interfaces, with normalised MAC addresses in lower case.',
    'Exit with status 1 when any interface is invalid, so that a script can stop before applying the file ([[exit-status]]).',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
