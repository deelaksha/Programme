import type { Block } from '../lessons';

/* Guided project 12: an IPv4 routing table over a binary prefix trie. Same layout as record-parser.ts.
   The functions insert, lookup and delete_route are also shown, unchanged, in the route lab (lib/routeLab.ts CODE);
   tests/unit/routeLab.test.cjs checks that they match and that the lab's model prints what this program prints.
   Every address is from a private (RFC 1918) or documentation (RFC 5737) range. */

const SOLUTION = `#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXROUTES 1000
#define MAXHOP 32         /* next-hop names: 31 characters + '\\0' */
#define MAXLINE 256

struct node {
    struct node *child[2];   /* child[0]: next bit is 0, child[1]: it is 1 */
    int has_route;           /* a route ends at this node */
    char hop[MAXHOP];
};

struct route {               /* one entry of the linear oracle */
    uint32_t net;
    int len;
    char hop[MAXHOP];
};

static long nodes;           /* nodes allocated and not yet freed */

static struct node *new_node(void)
{
    struct node *n = calloc(1, sizeof *n);
    if (n != NULL)
        nodes++;
    return n;
}

static void free_node(struct node *n)
{
    free(n);
    nodes--;
}

/* Bit i of a, counting from the left: bit 0 is the top bit of the
   first octet. */
static int bit(uint32_t a, int i)
{
    return (int)((a >> (31 - i)) & 1u);
}

static uint32_t mask_of(int len)
{
    /* for len 0 the shift would be by 32: undefined, so handle it apart */
    return len == 0 ? 0 : UINT32_MAX << (32 - len);
}

static void print_addr(uint32_t a)
{
    printf("%u.%u.%u.%u", (unsigned)(a >> 24), (unsigned)(a >> 16 & 255),
           (unsigned)(a >> 8 & 255), (unsigned)(a & 255));
}

/* Four decimal numbers 0-255 separated by dots, no leading zeros. */
static int parse_addr(const char *s, uint32_t *out)
{
    uint32_t a = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0 && *s++ != '.')
            return 0;
        if (*s < '0' || *s > '9')
            return 0;
        unsigned v = 0;
        int digits = 0;
        for (; *s >= '0' && *s <= '9'; s++, digits++)
            v = v * 10 + (unsigned)(*s - '0');
        if (digits > 3 || v > 255 || (digits > 1 && s[-digits] == '0'))
            return 0;
        a = a << 8 | v;
    }
    if (*s != '\\0')
        return 0;
    *out = a;
    return 1;
}

/* "A.B.C.D/LEN". Returns 0 if valid, 1 bad address, 2 bad length,
   3 host bits set (bits after LEN are not all zero). */
static int parse_prefix(const char *s, uint32_t *net, int *len)
{
    char buf[16];
    const char *slash = strchr(s, '/');
    size_t n = slash ? (size_t)(slash - s) : strlen(s);
    if (n >= sizeof buf)
        return 1;
    memcpy(buf, s, n);
    buf[n] = '\\0';
    if (!parse_addr(buf, net))
        return 1;
    if (slash == NULL)
        return 2;
    const char *p = slash + 1;
    int v = 0, digits = 0;
    for (; *p >= '0' && *p <= '9'; p++, digits++)
        v = v * 10 + (*p - '0');
    if (digits == 0 || digits > 2 || *p != '\\0' || v > 32)
        return 2;
    *len = v;
    if ((*net & ~mask_of(v)) != 0)
        return 3;
    return 0;
}

/* Adds net/len via hop. Returns 0 if added, 1 if an existing route was
   replaced, -1 if out of memory. */
static int insert(struct node *root, uint32_t net, int len, const char *hop)
{
    struct node *n = root;
    for (int i = 0; i < len; i++) {
        int b = bit(net, i);
        if (n->child[b] == NULL) {
            n->child[b] = new_node();
            if (n->child[b] == NULL)
                return -1;
        }
        n = n->child[b];
    }
    int replaced = n->has_route;
    n->has_route = 1;
    snprintf(n->hop, sizeof n->hop, "%s", hop);
    return replaced;
}

/* Longest-prefix match: the deepest node on addr's path holding a route.
   Returns it and its depth in *len, or NULL if no route covers addr. */
static const struct node *lookup(const struct node *root, uint32_t addr,
                                 int *len)
{
    const struct node *n = root, *best = NULL;
    for (int i = 0; n != NULL; i++) {
        if (n->has_route) {
            best = n;
            *len = i;
        }
        if (i == 32)
            break;
        n = n->child[bit(addr, i)];
    }
    return best;
}

/* Removes net/len and frees the nodes left empty. Returns 1 if the route
   existed, 0 if not. The root is never freed. */
static int delete_route(struct node *root, uint32_t net, int len)
{
    struct node *path[33];
    struct node *n = root;
    for (int i = 0; i < len; i++) {
        path[i] = n;
        n = n->child[bit(net, i)];
        if (n == NULL)
            return 0;
    }
    if (!n->has_route)
        return 0;
    n->has_route = 0;
    for (int i = len; i > 0; i--) {     /* prune upwards */
        if (n->has_route || n->child[0] != NULL || n->child[1] != NULL)
            break;
        path[i - 1]->child[bit(net, i - 1)] = NULL;
        free_node(n);
        n = path[i - 1];
    }
    return 1;
}

static void free_all(struct node *n)
{
    if (n == NULL)
        return;
    free_all(n->child[0]);
    free_all(n->child[1]);
    free_node(n);
}

/* Prints every route below n in prefix order: a node before its children,
   child[0] before child[1]. net holds the bits chosen so far. */
static void show(const struct node *n, uint32_t net, int depth)
{
    if (n == NULL)
        return;
    if (n->has_route) {
        printf("  ");
        print_addr(net);
        printf("/%d via %s\\n", depth, n->hop);
    }
    if (depth == 32)
        return;
    show(n->child[0], net, depth + 1);
    show(n->child[1], net | UINT32_C(1) << (31 - depth), depth + 1);
}

/* The oracle: try every route, keep the longest one that matches. */
static int linear_lookup(const struct route *r, int n, uint32_t addr)
{
    int best = -1;
    for (int i = 0; i < n; i++)
        if ((addr & mask_of(r[i].len)) == r[i].net
            && (best < 0 || r[i].len > r[best].len))
            best = i;
    return best;
}

static int find_route(const struct route *r, int n, uint32_t net, int len)
{
    for (int i = 0; i < n; i++)
        if (r[i].net == net && r[i].len == len)
            return i;
    return -1;
}

static void print_match(uint32_t addr, int len, const char *hop)
{
    if (hop == NULL) {
        printf("no route");
        return;
    }
    print_addr(addr & mask_of(len));
    printf("/%d via %s", len, hop);
}

/* Trie and oracle agree when both find nothing, or both find a route of
   the same length with the same next hop. */
static int agree(const struct node *root, const struct route *r, int n,
                 uint32_t addr)
{
    int len = -1;
    const struct node *t = lookup(root, addr, &len);
    int k = linear_lookup(r, n, addr);
    if (t == NULL || k < 0)
        return t == NULL && k < 0;
    return len == r[k].len && strcmp(t->hop, r[k].hop) == 0;
}

static void check_one(const struct node *root, const struct route *r,
                      int n, uint32_t addr)
{
    int len = -1;
    const struct node *t = lookup(root, addr, &len);
    int k = linear_lookup(r, n, addr);
    printf("check ");
    print_addr(addr);
    printf(": trie ");
    print_match(addr, len, t ? t->hop : NULL);
    printf(", linear ");
    print_match(addr, k >= 0 ? r[k].len : 0, k >= 0 ? r[k].hop : NULL);
    printf(": %s\\n", agree(root, r, n, addr) ? "agree" : "DISAGREE");
}

/* Every route's first and last address and the two just outside it,
   then 1000 pseudo-random addresses (xorshift32, fixed seed). */
static void check_all(const struct node *root, const struct route *r, int n)
{
    long total = 0, bad = 0;
    uint32_t first_bad = 0, x = 2463534242u;
    for (int i = 0; i < n + 1000; i++) {
        uint32_t a[4];
        int count = 1;
        if (i < n) {
            uint32_t last = r[i].net | ~mask_of(r[i].len);
            a[0] = r[i].net, a[1] = last, a[2] = r[i].net - 1, a[3] = last + 1;
            count = 4;
        } else {
            x ^= x << 13;
            x ^= x >> 17;
            x ^= x << 5;
            a[0] = x;
        }
        for (int j = 0; j < count; j++, total++)
            if (!agree(root, r, n, a[j]) && bad++ == 0)
                first_bad = a[j];
    }
    if (bad == 0) {
        printf("check: %ld addresses, trie and linear search agree on all\\n",
               total);
        return;
    }
    printf("check: %ld of %ld addresses disagree, first ", bad, total);
    print_addr(first_bad);
    printf("\\n");
}

/* The lookup again, printing each decision. */
static void why(const struct node *root, uint32_t addr)
{
    printf("why ");
    print_addr(addr);
    printf(" = ");
    for (int i = 0; i < 32; i++)
        printf("%s%d", i > 0 && i % 8 == 0 ? "." : "", bit(addr, i));
    printf("\\n");
    const struct node *n = root, *best = NULL;
    int best_len = 0, i = 0;
    for (;; i++) {
        if (n->has_route) {
            best = n;
            best_len = i;
            printf("  /%d holds ", i);
            print_match(addr, i, n->hop);
            printf(": best so far\\n");
        } else if (i == 0) {
            printf("  /0 root holds no route\\n");
        }
        if (i == 32) {
            printf("  all 32 bits used: stop\\n");
            break;
        }
        int b = bit(addr, i);
        printf("  bit %d = %d -> %s", i, b, b ? "right" : "left");
        if (n->child[b] == NULL) {
            printf(": no node, stop\\n");
            break;
        }
        printf("\\n");
        n = n->child[b];
    }
    printf("  result: ");
    print_match(addr, best_len, best ? best->hop : NULL);
    printf(" (%d node%s visited)\\n", i + 1, i == 0 ? "" : "s");
}

int main(void)
{
    static struct route routes[MAXROUTES];
    int nroutes = 0, lineno = 0, status = 0;
    char line[MAXLINE];
    struct node *root = new_node();
    if (root == NULL) {
        printf("out of memory\\n");
        return 1;
    }

    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            int c;
            while ((c = getchar()) != EOF && c != '\\n')
                ;
            printf("line %d: line too long\\n", lineno);
            continue;
        }
        char *w[5];
        int n = 0;
        for (char *t = strtok(line, " \\t\\r\\n"); t != NULL && n < 5;
             t = strtok(NULL, " \\t\\r\\n"))
            w[n++] = t;
        if (n == 0 || w[0][0] == '#')
            continue;

        int is_add = strcmp(w[0], "add") == 0;
        int is_del = strcmp(w[0], "del") == 0;
        int is_lookup = strcmp(w[0], "lookup") == 0;
        int is_why = strcmp(w[0], "why") == 0;
        int is_check = strcmp(w[0], "check") == 0;
        uint32_t net = 0, addr = 0;
        int len = 0;

        if (is_add || is_del) {
            int args = n - 1;
            const char *hop = NULL;
            if (is_add && args == 3 && strcmp(w[2], "via") == 0)
                hop = w[3];
            else if (is_add && args == 2 && strcmp(w[2], "via") != 0)
                hop = w[2];
            if ((is_add && hop == NULL) || (is_del && args != 1)) {
                printf("line %d: usage: %s\\n", lineno, is_add
                       ? "add PREFIX/LEN [via] NEXTHOP" : "del PREFIX/LEN");
                continue;
            }
            int err = parse_prefix(w[1], &net, &len);
            if (err == 1) {
                printf("line %d: bad address in '%s' (four numbers 0-255)\\n",
                       lineno, w[1]);
                continue;
            }
            if (err == 2) {
                printf("line %d: bad prefix '%s' (ADDRESS/LEN, LEN 0 to 32)\\n",
                       lineno, w[1]);
                continue;
            }
            if (err == 3) {
                printf("line %d: %s has host bits set (the network is ",
                       lineno, w[1]);
                print_addr(net & mask_of(len));
                printf("/%d)\\n", len);
                continue;
            }
            if (is_add && strlen(hop) >= MAXHOP) {
                printf("line %d: next hop longer than %d characters\\n",
                       lineno, MAXHOP - 1);
                continue;
            }
            int k = find_route(routes, nroutes, net, len);
            if (is_add) {
                if (k < 0 && nroutes == MAXROUTES) {
                    printf("line %d: table full (%d routes)\\n", lineno,
                           MAXROUTES);
                    continue;
                }
                long before = nodes;
                int r = insert(root, net, len, hop);
                if (r < 0) {
                    printf("out of memory\\n");
                    status = 1;
                    break;
                }
                print_addr(net);
                if (r == 1) {
                    printf("/%d: replaced via %s with via %s\\n", len,
                           routes[k].hop, hop);
                } else {
                    long made = nodes - before;
                    printf("/%d via %s added (%ld new node%s)\\n", len, hop,
                           made, made == 1 ? "" : "s");
                    k = nroutes++;
                    routes[k].net = net;
                    routes[k].len = len;
                }
                snprintf(routes[k].hop, sizeof routes[k].hop, "%s", hop);
            } else {
                long before = nodes;
                int found = delete_route(root, net, len);
                print_addr(net);
                if (!found) {
                    printf("/%d: no such route\\n", len);
                    continue;
                }
                long pruned = before - nodes;
                printf("/%d deleted (%ld node%s pruned)\\n", len, pruned,
                       pruned == 1 ? "" : "s");
                routes[k] = routes[--nroutes];
            }
        } else if (is_lookup || is_why || (is_check && n != 1)) {
            if (n != 2) {
                printf("line %d: usage: %s %s\\n", lineno, w[0],
                       is_check ? "[ADDRESS]" : "ADDRESS");
                continue;
            }
            if (!parse_addr(w[1], &addr)) {
                printf("line %d: bad address '%s' (four numbers 0-255)\\n",
                       lineno, w[1]);
                continue;
            }
            if (is_why) {
                why(root, addr);
            } else if (is_check) {
                check_one(root, routes, nroutes, addr);
            } else {
                int blen = 0;
                const struct node *b = lookup(root, addr, &blen);
                print_addr(addr);
                printf(" -> ");
                print_match(addr, blen, b ? b->hop : NULL);
                printf("\\n");
            }
        } else if (is_check && n == 1) {
            check_all(root, routes, nroutes);
        } else if (strcmp(w[0], "show") == 0 && n == 1) {
            printf("table: %d route%s, %ld node%s\\n", nroutes,
                   nroutes == 1 ? "" : "s", nodes, nodes == 1 ? "" : "s");
            show(root, 0, 0);
        } else {
            printf("line %d: unknown command '%s'\\n", lineno, w[0]);
        }
    }

    long total = nodes;
    free_all(root);
    printf("freed %ld node%s\\n", total, total == 1 ? "" : "s");
    return status;
}`;

const STARTER = `#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXROUTES 1000
#define MAXHOP 32         /* next-hop names: 31 characters + '\\0' */
#define MAXLINE 256

struct node {
    struct node *child[2];   /* child[0]: next bit is 0, child[1]: it is 1 */
    int has_route;           /* a route ends at this node */
    char hop[MAXHOP];
};

struct route {               /* one entry of the linear oracle */
    uint32_t net;
    int len;
    char hop[MAXHOP];
};

static long nodes;           /* nodes allocated and not yet freed */

static struct node *new_node(void)
{
    struct node *n = calloc(1, sizeof *n);
    if (n != NULL)
        nodes++;
    return n;
}

static void free_node(struct node *n)
{
    free(n);
    nodes--;
}

/* Bit i of a, counting from the left: bit 0 is the top bit of the
   first octet. */
static int bit(uint32_t a, int i)
{
    return (int)((a >> (31 - i)) & 1u);
}

static uint32_t mask_of(int len)
{
    /* for len 0 the shift would be by 32: undefined, so handle it apart */
    return len == 0 ? 0 : UINT32_MAX << (32 - len);
}

static void print_addr(uint32_t a)
{
    printf("%u.%u.%u.%u", (unsigned)(a >> 24), (unsigned)(a >> 16 & 255),
           (unsigned)(a >> 8 & 255), (unsigned)(a & 255));
}

/* Four decimal numbers 0-255 separated by dots, no leading zeros. */
static int parse_addr(const char *s, uint32_t *out)
{
    uint32_t a = 0;
    for (int part = 0; part < 4; part++) {
        if (part > 0 && *s++ != '.')
            return 0;
        if (*s < '0' || *s > '9')
            return 0;
        unsigned v = 0;
        int digits = 0;
        for (; *s >= '0' && *s <= '9'; s++, digits++)
            v = v * 10 + (unsigned)(*s - '0');
        if (digits > 3 || v > 255 || (digits > 1 && s[-digits] == '0'))
            return 0;
        a = a << 8 | v;
    }
    if (*s != '\\0')
        return 0;
    *out = a;
    return 1;
}

/* "A.B.C.D/LEN". Returns 0 if valid, 1 bad address, 2 bad length,
   3 host bits set (bits after LEN are not all zero). */
static int parse_prefix(const char *s, uint32_t *net, int *len)
{
    /* TODO: split s at '/'. Parse the part before it with parse_addr
       (return 1 if that fails; no '/' at all returns 2). The length is 1 or
       2 digits from 0 to 32 and nothing after them (else return 2). Store
       *net and *len, then return 3 if a bit after the first len bits of
       *net is 1, else 0. */
    (void)s;
    (void)net;
    (void)len;
    return 1;}

/* Adds net/len via hop. Returns 0 if added, 1 if an existing route was
   replaced, -1 if out of memory. */
static int insert(struct node *root, uint32_t net, int len, const char *hop)
{
    /* TODO: walk down from the root, one bit of net per level (bit(net, i)
       for i = 0 .. len-1), creating missing children with new_node().
       Mark the node reached as holding a route and copy hop into it.
       Return 1 if it already held a route, 0 if not, -1 if new_node fails. */
    (void)root;
    (void)net;
    (void)len;
    (void)hop;
    return -1;}

/* Longest-prefix match: the deepest node on addr's path holding a route.
   Returns it and its depth in *len, or NULL if no route covers addr. */
static const struct node *lookup(const struct node *root, uint32_t addr,
                                 int *len)
{
    /* TODO: walk down following the bits of addr until a child is NULL
       (or all 32 bits are used). Remember the deepest node that holds a
       route and its depth (store the depth in *len). Return it, or NULL. */
    (void)root;
    (void)addr;
    (void)len;
    return NULL;}

/* Removes net/len and frees the nodes left empty. Returns 1 if the route
   existed, 0 if not. The root is never freed. */
static int delete_route(struct node *root, uint32_t net, int len)
{
    /* TODO: walk down to net/len, remembering the parent of each level in
       path[]. Return 0 if a child is missing or the node holds no route.
       Otherwise clear the route, then walk back up: while the node holds
       no route and has no children (and is not the root), set its parent's
       pointer to NULL and free it with free_node. Return 1. */
    (void)root;
    (void)net;
    (void)len;
    return 0;}

static void free_all(struct node *n)
{
    if (n == NULL)
        return;
    free_all(n->child[0]);
    free_all(n->child[1]);
    free_node(n);
}

/* Prints every route below n in prefix order: a node before its children,
   child[0] before child[1]. net holds the bits chosen so far. */
static void show(const struct node *n, uint32_t net, int depth)
{
    if (n == NULL)
        return;
    if (n->has_route) {
        printf("  ");
        print_addr(net);
        printf("/%d via %s\\n", depth, n->hop);
    }
    if (depth == 32)
        return;
    show(n->child[0], net, depth + 1);
    show(n->child[1], net | UINT32_C(1) << (31 - depth), depth + 1);
}

/* The oracle: try every route, keep the longest one that matches. */
static int linear_lookup(const struct route *r, int n, uint32_t addr)
{
    int best = -1;
    for (int i = 0; i < n; i++)
        if ((addr & mask_of(r[i].len)) == r[i].net
            && (best < 0 || r[i].len > r[best].len))
            best = i;
    return best;
}

static int find_route(const struct route *r, int n, uint32_t net, int len)
{
    for (int i = 0; i < n; i++)
        if (r[i].net == net && r[i].len == len)
            return i;
    return -1;
}

static void print_match(uint32_t addr, int len, const char *hop)
{
    if (hop == NULL) {
        printf("no route");
        return;
    }
    print_addr(addr & mask_of(len));
    printf("/%d via %s", len, hop);
}

/* Trie and oracle agree when both find nothing, or both find a route of
   the same length with the same next hop. */
static int agree(const struct node *root, const struct route *r, int n,
                 uint32_t addr)
{
    int len = -1;
    const struct node *t = lookup(root, addr, &len);
    int k = linear_lookup(r, n, addr);
    if (t == NULL || k < 0)
        return t == NULL && k < 0;
    return len == r[k].len && strcmp(t->hop, r[k].hop) == 0;
}

static void check_one(const struct node *root, const struct route *r,
                      int n, uint32_t addr)
{
    int len = -1;
    const struct node *t = lookup(root, addr, &len);
    int k = linear_lookup(r, n, addr);
    printf("check ");
    print_addr(addr);
    printf(": trie ");
    print_match(addr, len, t ? t->hop : NULL);
    printf(", linear ");
    print_match(addr, k >= 0 ? r[k].len : 0, k >= 0 ? r[k].hop : NULL);
    printf(": %s\\n", agree(root, r, n, addr) ? "agree" : "DISAGREE");
}

/* Every route's first and last address and the two just outside it,
   then 1000 pseudo-random addresses (xorshift32, fixed seed). */
static void check_all(const struct node *root, const struct route *r, int n)
{
    long total = 0, bad = 0;
    uint32_t first_bad = 0, x = 2463534242u;
    for (int i = 0; i < n + 1000; i++) {
        uint32_t a[4];
        int count = 1;
        if (i < n) {
            uint32_t last = r[i].net | ~mask_of(r[i].len);
            a[0] = r[i].net, a[1] = last, a[2] = r[i].net - 1, a[3] = last + 1;
            count = 4;
        } else {
            x ^= x << 13;
            x ^= x >> 17;
            x ^= x << 5;
            a[0] = x;
        }
        for (int j = 0; j < count; j++, total++)
            if (!agree(root, r, n, a[j]) && bad++ == 0)
                first_bad = a[j];
    }
    if (bad == 0) {
        printf("check: %ld addresses, trie and linear search agree on all\\n",
               total);
        return;
    }
    printf("check: %ld of %ld addresses disagree, first ", bad, total);
    print_addr(first_bad);
    printf("\\n");
}

/* The lookup again, printing each decision. */
static void why(const struct node *root, uint32_t addr)
{
    printf("why ");
    print_addr(addr);
    printf(" = ");
    for (int i = 0; i < 32; i++)
        printf("%s%d", i > 0 && i % 8 == 0 ? "." : "", bit(addr, i));
    printf("\\n");
    const struct node *n = root, *best = NULL;
    int best_len = 0, i = 0;
    for (;; i++) {
        if (n->has_route) {
            best = n;
            best_len = i;
            printf("  /%d holds ", i);
            print_match(addr, i, n->hop);
            printf(": best so far\\n");
        } else if (i == 0) {
            printf("  /0 root holds no route\\n");
        }
        if (i == 32) {
            printf("  all 32 bits used: stop\\n");
            break;
        }
        int b = bit(addr, i);
        printf("  bit %d = %d -> %s", i, b, b ? "right" : "left");
        if (n->child[b] == NULL) {
            printf(": no node, stop\\n");
            break;
        }
        printf("\\n");
        n = n->child[b];
    }
    printf("  result: ");
    print_match(addr, best_len, best ? best->hop : NULL);
    printf(" (%d node%s visited)\\n", i + 1, i == 0 ? "" : "s");
}

int main(void)
{
    static struct route routes[MAXROUTES];
    int nroutes = 0, lineno = 0, status = 0;
    char line[MAXLINE];
    struct node *root = new_node();
    if (root == NULL) {
        printf("out of memory\\n");
        return 1;
    }

    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            int c;
            while ((c = getchar()) != EOF && c != '\\n')
                ;
            printf("line %d: line too long\\n", lineno);
            continue;
        }
        char *w[5];
        int n = 0;
        for (char *t = strtok(line, " \\t\\r\\n"); t != NULL && n < 5;
             t = strtok(NULL, " \\t\\r\\n"))
            w[n++] = t;
        if (n == 0 || w[0][0] == '#')
            continue;

        int is_add = strcmp(w[0], "add") == 0;
        int is_del = strcmp(w[0], "del") == 0;
        int is_lookup = strcmp(w[0], "lookup") == 0;
        int is_why = strcmp(w[0], "why") == 0;
        int is_check = strcmp(w[0], "check") == 0;
        uint32_t net = 0, addr = 0;
        int len = 0;

        if (is_add || is_del) {
            int args = n - 1;
            const char *hop = NULL;
            if (is_add && args == 3 && strcmp(w[2], "via") == 0)
                hop = w[3];
            else if (is_add && args == 2 && strcmp(w[2], "via") != 0)
                hop = w[2];
            if ((is_add && hop == NULL) || (is_del && args != 1)) {
                printf("line %d: usage: %s\\n", lineno, is_add
                       ? "add PREFIX/LEN [via] NEXTHOP" : "del PREFIX/LEN");
                continue;
            }
            int err = parse_prefix(w[1], &net, &len);
            if (err == 1) {
                printf("line %d: bad address in '%s' (four numbers 0-255)\\n",
                       lineno, w[1]);
                continue;
            }
            if (err == 2) {
                printf("line %d: bad prefix '%s' (ADDRESS/LEN, LEN 0 to 32)\\n",
                       lineno, w[1]);
                continue;
            }
            if (err == 3) {
                printf("line %d: %s has host bits set (the network is ",
                       lineno, w[1]);
                print_addr(net & mask_of(len));
                printf("/%d)\\n", len);
                continue;
            }
            if (is_add && strlen(hop) >= MAXHOP) {
                printf("line %d: next hop longer than %d characters\\n",
                       lineno, MAXHOP - 1);
                continue;
            }
            int k = find_route(routes, nroutes, net, len);
            if (is_add) {
                if (k < 0 && nroutes == MAXROUTES) {
                    printf("line %d: table full (%d routes)\\n", lineno,
                           MAXROUTES);
                    continue;
                }
                long before = nodes;
                int r = insert(root, net, len, hop);
                if (r < 0) {
                    printf("out of memory\\n");
                    status = 1;
                    break;
                }
                print_addr(net);
                if (r == 1) {
                    printf("/%d: replaced via %s with via %s\\n", len,
                           routes[k].hop, hop);
                } else {
                    long made = nodes - before;
                    printf("/%d via %s added (%ld new node%s)\\n", len, hop,
                           made, made == 1 ? "" : "s");
                    k = nroutes++;
                    routes[k].net = net;
                    routes[k].len = len;
                }
                snprintf(routes[k].hop, sizeof routes[k].hop, "%s", hop);
            } else {
                long before = nodes;
                int found = delete_route(root, net, len);
                print_addr(net);
                if (!found) {
                    printf("/%d: no such route\\n", len);
                    continue;
                }
                long pruned = before - nodes;
                printf("/%d deleted (%ld node%s pruned)\\n", len, pruned,
                       pruned == 1 ? "" : "s");
                routes[k] = routes[--nroutes];
            }
        } else if (is_lookup || is_why || (is_check && n != 1)) {
            if (n != 2) {
                printf("line %d: usage: %s %s\\n", lineno, w[0],
                       is_check ? "[ADDRESS]" : "ADDRESS");
                continue;
            }
            if (!parse_addr(w[1], &addr)) {
                printf("line %d: bad address '%s' (four numbers 0-255)\\n",
                       lineno, w[1]);
                continue;
            }
            if (is_why) {
                why(root, addr);
            } else if (is_check) {
                check_one(root, routes, nroutes, addr);
            } else {
                int blen = 0;
                const struct node *b = lookup(root, addr, &blen);
                print_addr(addr);
                printf(" -> ");
                print_match(addr, blen, b ? b->hop : NULL);
                printf("\\n");
            }
        } else if (is_check && n == 1) {
            check_all(root, routes, nroutes);
        } else if (strcmp(w[0], "show") == 0 && n == 1) {
            printf("table: %d route%s, %ld node%s\\n", nroutes,
                   nroutes == 1 ? "" : "s", nodes, nodes == 1 ? "" : "s");
            show(root, 0, 0);
        } else {
            printf("line %d: unknown command '%s'\\n", lineno, w[0]);
        }
    }

    long total = nodes;
    free_all(root);
    printf("freed %ld node%s\\n", total, total == 1 ? "" : "s");
    return status;
}`;

const HARNESS = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Checks insert, lookup and delete_route against a separate linear search
   on a random route set (fixed seed read from stdin), and checks the node
   count against the number of distinct prefixes of the stored routes. */

/* Private (RFC 1918) and documentation (RFC 5737) ranges: address/len. */
static const uint32_t blocks[6][2] = {
    { 0x0A000000, 8 }, { 0xAC100000, 12 }, { 0xC0A80000, 16 },
    { 0xC0000200, 24 }, { 0xC6336400, 24 }, { 0xCB007100, 24 } };

static uint32_t rng;
static uint32_t next_rand(void)
{
    rng ^= rng << 13;
    rng ^= rng >> 17;
    rng ^= rng << 5;
    return rng;
}

struct h_route { uint32_t net; int len; char hop[8]; };
static struct h_route hr[400];
static int hn;

static int h_find(uint32_t net, int len)
{
    for (int i = 0; i < hn; i++)
        if (hr[i].net == net && hr[i].len == len)
            return i;
    return -1;
}

static uint32_t h_mask(int len)
{
    return len == 0 ? 0 : UINT32_MAX << (32 - len);
}

static int h_cmp(const void *a, const void *b)
{
    unsigned long long x = *(const unsigned long long *)a;
    unsigned long long y = *(const unsigned long long *)b;
    return (x > y) - (x < y);
}

/* The trie needs one node per distinct prefix of a stored route. */
static long expected_nodes(void)
{
    static unsigned long long keys[400 * 33];
    long n = 0, distinct = 0;
    for (int i = 0; i < hn; i++)
        for (int d = 0; d <= hr[i].len; d++)
            keys[n++] = (unsigned long long)(hr[i].net & h_mask(d)) << 6
                        | (unsigned)d;
    qsort(keys, (size_t)n, sizeof keys[0], h_cmp);
    for (long i = 0; i < n; i++)
        if (i == 0 || keys[i] != keys[i - 1])
            distinct++;
    return distinct == 0 ? 1 : distinct;
}

/* Returns the number of disagreements over count addresses. */
static int compare(const struct node *root, int count)
{
    int bad = 0;
    for (int k = 0; k < count; k++) {
        const uint32_t *b = blocks[next_rand() % 6];
        uint32_t a = b[0] | (next_rand() & ~h_mask((int)b[1]));
        if (hn > 0 && k % 4 != 0) {            /* near a stored route */
            const struct h_route *r = &hr[next_rand() % (uint32_t)hn];
            a = r->net | (a & ~h_mask(r->len));
            if (k % 4 == 3)
                a ^= UINT32_C(1) << (next_rand() % 32);
        }
        int best = -1;
        for (int i = 0; i < hn; i++)
            if ((a & h_mask(hr[i].len)) == hr[i].net
                && (best < 0 || hr[i].len > hr[best].len))
                best = i;
        int len = -1;
        const struct node *t = lookup(root, a, &len);
        int ok = (t == NULL && best < 0)
                 || (t != NULL && best >= 0 && len == hr[best].len
                     && strcmp(t->hop, hr[best].hop) == 0);
        if (!ok && bad++ == 0) {
            printf("DISAGREE on %u.%u.%u.%u: trie ", (unsigned)(a >> 24),
                   (unsigned)(a >> 16 & 255), (unsigned)(a >> 8 & 255),
                   (unsigned)(a & 255));
            if (t)
                printf("/%d via %s", len, t->hop);
            else
                printf("no route");
            if (best >= 0)
                printf(", linear /%d via %s\\n", hr[best].len, hr[best].hop);
            else
                printf(", linear no route\\n");
        }
    }
    return bad;
}

int main(void)
{
    unsigned seed;
    if (scanf("%u", &seed) != 1)
        return 1;
    rng = seed ? seed : 1;
    struct node *root = new_node();
    if (root == NULL)
        return 1;

    int replaced = 0, wrong_ret = 0;
    for (int i = 0; i < 150; i++) {
        const uint32_t *b = blocks[next_rand() % 6];
        int len = i == 0 ? 0 : (int)b[1] + (int)(next_rand() % (33 - b[1]));
        if (i % 25 == 1)
            len = 32;
        uint32_t net = b[0] | (next_rand() & ~h_mask((int)b[1]));
        net &= h_mask(len);
        char hop[8];
        snprintf(hop, sizeof hop, "h%d", i);
        int k = h_find(net, len);
        int r = insert(root, net, len, hop);
        if (r != (k >= 0))
            wrong_ret++;
        if (k >= 0)
            replaced++;
        else
            k = hn++;
        hr[k].net = net;
        hr[k].len = len;
        strcpy(hr[k].hop, hop);
        if (i % 30 == 29) {                    /* replace an existing one */
            int j = (int)(next_rand() % (uint32_t)hn);
            snprintf(hop, sizeof hop, "r%d", i);
            if (insert(root, hr[j].net, hr[j].len, hop) != 1)
                wrong_ret++;
            strcpy(hr[j].hop, hop);
            replaced++;
        }
    }
    printf("seed %u: %d routes, %d replaced, insert return values %s\\n",
           seed, hn, replaced, wrong_ret ? "WRONG" : "right");
    printf("nodes %ld, expected %ld\\n", nodes, expected_nodes());
    printf("3000 lookups: %d disagreements\\n", compare(root, 3000));

    int deleted = 0, missing = 0;
    for (int i = 0; i < 60; i++) {
        const struct h_route *r = &hr[next_rand() % (uint32_t)hn];
        uint32_t net = r->net;
        int len = r->len;
        if (i % 2 == 1) {                     /* often not a route */
            len = (int)(next_rand() % 33);
            net &= h_mask(len);
        }
        int k = h_find(net, len);
        if (delete_route(root, net, len) != (k >= 0))
            wrong_ret++;
        if (k >= 0) {
            hr[k] = hr[--hn];
            deleted++;
        } else {
            missing++;
        }
    }
    printf("deleted %d, %d missing, delete return values %s\\n", deleted,
           missing, wrong_ret ? "WRONG" : "right");
    printf("nodes %ld, expected %ld\\n", nodes, expected_nodes());
    printf("3000 lookups: %d disagreements\\n", compare(root, 3000));

    while (hn > 0) {
        hn--;
        if (delete_route(root, hr[hn].net, hr[hn].len) != 1)
            wrong_ret++;
    }
    printf("all deleted: %ld node%s left (the root)%s\\n", nodes,
           nodes == 1 ? "" : "s", wrong_ret ? ", return values WRONG" : "");
    free_all(root);
    return 0;
}`;

const SAMPLE = `# private (RFC 1918) and documentation (RFC 5737) addresses only
add 10.0.0.0/8 via A
add 10.1.0.0/16 via B
add 10.1.2.0/24 via C
add 0.0.0.0/0 via D
add 192.0.2.1/32 via E
show
lookup 10.1.2.3
lookup 10.1.3.3
lookup 10.2.0.0
lookup 203.0.113.9
lookup 192.0.2.1
lookup 192.0.2.2
why 10.1.2.3
del 10.1.2.0/24
lookup 10.1.2.3
check
`;

const mask = (len: number) => (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0);
const dotted = (a: number) => [24, 16, 8, 0].map(s => (a >>> s) & 255).join('.');

/* 300 routes inside 10.0.0.0/8 and 172.16.0.0/12 from a fixed pseudo-random sequence, lookups, the full check,
   then every third route deleted and the check again. */
const MANY = (() => {
  let x = 12345;
  const next = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) >>> 8;
  const lines: string[] = [], added: string[] = [];
  for (let k = 0; k < 300; k++) {
    const [base, blen] = k % 2 ? [0x0a000000, 8] : [0xac100000, 12];
    const len = blen + (next() % (33 - blen));
    const net = ((base | (next() & ~mask(blen))) & mask(len)) >>> 0;
    const p = `${dotted(net)}/${len}`;
    lines.push(`add ${p} h${k}`);
    added.push(p);
  }
  lines.push('lookup 10.1.2.3', 'lookup 172.16.200.1', 'check', 'check 10.200.0.1');
  added.forEach((p, k) => { if (k % 3 === 0) lines.push(`del ${p}`); });
  lines.push('check', 'show');
  return lines.join('\n') + '\n';
})();

export const routingTable: Block[] = [
  { t: 'h', slug: 'routing-table', text: 'Project 12: A routing table over a prefix trie', id: 'project-routing-table' },
  { t: 'p', text: '**The question.** A router knows two routes: everything in `10.0.0.0/8` goes to neighbour A, and everything in `10.1.0.0/16` goes to neighbour B. A packet for `10.1.2.3` arrives. Both routes cover it. Which way does it go, and how does the router decide quickly when it has thousands of routes?' },
  { t: 'p', text: 'The rule is **longest-prefix match**: the most specific route wins, so the packet goes to B. This project builds that decision as a **binary trie**: a tree in which each level looks at one more bit of the address. You will insert routes, find the longest match, delete routes and give back the memory, and check every answer against a plain linear search over all routes.' },
  { t: 'sub', text: 'IPv4 prefixes in a few sentences', id: 'routing-table-prefixes' },
  { t: 'p', text: 'An IPv4 address is a 32-bit number, written as four bytes in decimal: `10.1.2.3` is `00001010.00000001.00000010.00000011` ([[binary]]). A **prefix** such as `10.1.0.0/16` names the set of all addresses whose first 16 bits are the same as those of `10.1.0.0`; the number after the slash is the **prefix length**. `/8` covers 2^24 addresses, `/24` covers 256, `/32` exactly one (a **host route**), and `/0` covers every address (the **default route**, used when nothing more specific matches). The bits after the prefix length are the **host bits**; in a route they must be 0. [[project-subnet-calc|Project 9]] computes masks and networks, and the networking practice programs in [[lesson:practice-networking]] convert addresses to and from 32-bit integers.' },
  { t: 'note', tone: 'info', title: 'New to networking? The same idea with student ids', text: 'Suppose a school gives every student an 8-bit id and assigns blocks of ids to departments: "ids starting with the bits `0110`" (96 to 111) belong to Physics, but the single id `01100100` (100) is an exchange student handled by the international office. Asking "who handles id 100?" means: of all the rules whose leading bits match, take the one that fixed the most bits. A trie answers it by reading the id one bit at a time from the left and remembering the last rule it passed. Replace "8-bit id" by "32-bit address" and "department" by "next hop" and you have a routing table. If you prefer to start with records, [[project-student-records|Project 2]] stores students in an array; this project stores rules about ids (prefixes) in a tree.' },
  { t: 'p', text: 'All addresses on this page come from ranges reserved for private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, RFC 1918) or for documentation (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, RFC 5737), plus the default route `0.0.0.0/0`.' },
  { t: 'sub', text: 'The trie', id: 'routing-table-trie' },
  { t: 'code', caption: 'One node per bit; a route is stored in the node its last bit reaches', code: `struct node {
    struct node *child[2];   /* child[0]: next bit is 0, child[1]: it is 1 */
    int has_route;           /* a route ends at this node */
    char hop[32];            /* its next hop, when has_route is 1 */
};` },
  { t: 'p', text: 'The root stands for `/0`. Going to `child[0]` or `child[1]` reads bit 0 of the address (the top bit of the first byte), the next level reads bit 1, and so on: the node at depth `d` stands for one `/d` prefix. A route `10.0.0.0/8` lives in the node reached by its first 8 bits, `00001010`; `0.0.0.0/0` lives in the root itself; a `/32` sits 32 levels down. A node exists only when some route needs it, so a table of a few routes is a few thin chains. This is a node that points to nodes of its own type ([[self-referential-structs]]); the general tree lesson ([[lesson:trees]]) covers binary search trees, which order whole keys instead of reading their bits.' },
  { t: 'p', text: '**Lookup** walks down along the bits of the address and remembers the last node that held a route: when the walk can go no further, that remembered route is the longest match. Step through it below: the address is shown in binary with the current bit highlighted, the trie on the right grows to the right one level per bit, and the linear search over all routes gives its answer for comparison.' },
  { t: 'visual', name: 'routeLab', preset: 'basic' },
  { t: 'sub', text: 'What you build', id: 'routing-table-what' },
  { t: 'list', items: [
    'Commands on stdin, one per line; blank lines and lines starting with `#` are ignored, and every error message starts with `line N:`. Lines longer than 254 characters are reported and skipped.',
    '`add PREFIX/LEN [via] NEXTHOP` adds a route and prints how many nodes it created. If the same prefix exists, its next hop is **replaced**: `10.0.0.0/8: replaced via A with via B`, and no node is added. A next hop is 1 to 31 characters.',
    '`del PREFIX/LEN` deletes the route and **prunes**: every node left with no route and no children is freed, and the message says how many. A route that is not in the table prints `no such route`; deleting `10.1.0.0/16` never deletes `10.0.0.0/8`.',
    '`lookup ADDRESS` prints the longest matching route or `no route`. `why ADDRESS` performs the same lookup and prints each bit decision, each route passed ("best so far") and the number of nodes visited.',
    '`show` prints the number of routes and nodes, then every route in prefix order (by address, a shorter prefix before the longer ones inside it).',
    '`check ADDRESS` compares the trie with a linear search over every route for one address; `check` alone does it for each route\'s first and last address and the addresses just outside them, plus 1000 pseudo-random addresses from a fixed seed, and reports any disagreement.',
    '**Validation policy.** An address is four decimal numbers 0 to 255 without leading zeros; a prefix length is 0 to 32. A prefix with host bits set, such as `10.0.0.1/8`, is **rejected** with the network it probably meant (`10.0.0.0/8`), not silently masked: a typo in a routing table should be seen, not guessed at.',
    'At the end the program frees every node, root included, and prints `freed N nodes`.',
  ] },
  { t: 'sub', text: 'Concepts you need', id: 'routing-table-concepts' },
  { t: 'list', items: [
    'Bits of a `uint32_t`: `(a >> (31 - i)) & 1` is bit `i` counted from the left ([[bit-operators]], [[type:int32-t-uint32-t]]). A mask of `len` ones is `UINT32_MAX << (32 - len)`, except for `len` 0, where a shift by 32 would be undefined ([[project-subnet-calc|Project 9]] explains why).',
    'Nodes allocated with `calloc` (all pointers start as `NULL`) and freed once each: [[malloc-free-usage]], [[fn:malloc-free|calloc, free]].',
    'Structures that point to their own type, and the `->` operator: [[self-referential-structs]], [[arrow-operator]].',
    'A recursive walk for `show` and for freeing the whole tree: [[recursion]].',
    'Reading commands line by line and splitting them into words: [[line-input]], [[fn:fgets]], [[fn:strtok]], [[input-validation]].',
    'Finding leaks with AddressSanitizer: [[sanitizers]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`add 10.0.0.0/8 via A` (empty table)', '`10.0.0.0/8 via A added (8 new nodes)`'],
    ['`add 10.1.0.0/16 via B`', '`10.1.0.0/16 via B added (8 new nodes)`: the first 8 bits reuse the nodes of 10.0.0.0/8'],
    ['`lookup 10.1.2.3`', '`10.1.2.3 -> 10.1.0.0/16 via B`'],
    ['`lookup 10.2.0.0`', '`10.2.0.0 -> 10.0.0.0/8 via A`'],
    ['`lookup 172.16.0.1` (no default route)', '`172.16.0.1 -> no route`'],
    ['`add 10.0.0.0/8 C`', '`10.0.0.0/8: replaced via A with via C`'],
    ['`del 10.1.0.0/16`', '`10.1.0.0/16 deleted (8 nodes pruned)`'],
    ['`del 10.9.0.0/16`', '`10.9.0.0/16: no such route`'],
    ['`add 10.0.0.1/8 X`', '`line N: 10.0.0.1/8 has host bits set (the network is 10.0.0.0/8)`'],
    ['`add 10.0.0.0/33 X`', '`line N: bad prefix \'10.0.0.0/33\' (ADDRESS/LEN, LEN 0 to 32)`'],
  ] },
  { t: 'p', text: 'The exact output for every test below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step', id: 'routing-table-steps' },
  { t: 'list', items: [
    '**Parse prefixes.** `parse_addr` (given) reads `A.B.C.D` into a `uint32_t`. Write `parse_prefix`: split at `/`, parse the address, read a length of one or two digits from 0 to 32, and return a different code for each problem, including host bits: `(net & ~mask_of(len)) != 0`.',
    '**Insert.** Start at the root. For each of the first `len` bits of the prefix, go to `child[bit]`, creating it with `new_node()` when it is `NULL`. Mark the node you end on as holding the route and copy the next hop. If it already held one, this was a replacement: return 1. Try it: `add` the same prefix twice and `show` the node count.',
    '**Longest-prefix match.** Walk down along the address. At every node, if it holds a route, remember it and its depth: it is the best so far, and any later one is longer. Stop when the child for the next bit is `NULL` or after bit 31. The /0 route is in the root, so it is seen first and kept only if nothing longer follows.',
    '**Delete with pruning.** Walk down to the prefix, remembering every parent in `path[]` (at most 33 nodes). If a child is missing or the node holds no route, report it and change nothing. Otherwise clear the route and walk back up: while the node has no route and no children, set the parent\'s pointer to `NULL` and free it. The first node that still holds a route or a child stops the pruning; the root is never freed.',
    '**Oracle agreement.** `linear_lookup` (given) tries every stored route and keeps the longest one that matches: slow, but too simple to be wrong. `check` runs both on many addresses. Agreement on the boundaries of each route (first address, last address, one before, one after) and on random addresses is strong evidence the trie is right.',
  ] },
  { t: 'p', text: 'Each lookup visits at most 33 nodes (the root and one per bit), however many routes the table holds: `why` prints the number. `linear_lookup` compares the address with every route, so its work grows with the size of the table.' },
  { t: 'visual', name: 'routeLab', preset: 'overlap' },
  { t: 'exercise', id: 'project-routing-table-ex', solutionStdin: SAMPLE, kind: 'complete', level: 'hard', title: 'Build the routing table',
    task: 'Complete `parse_prefix`, `insert`, `lookup` and `delete_route`. Everything else is written: address parsing and printing, node allocation (`new_node` and `free_node` keep the node count), `show`, `why`, freeing the whole trie, the linear oracle, `check` and the command loop. The tests cover invalid prefixes, insertion and replacement, nested routes, the default route, host routes, missing routes, deletion with pruning, 300 routes checked against the oracle, and two function-level checks that compare your trie with a separate linear search on random route sets and count the nodes after every change.',
    starter: STARTER,
    solution: SOLUTION,
    harness: HARNESS,
    tests: [
      { label: 'the sample session', stdin: SAMPLE },
      { label: 'invalid prefixes and commands', stdin: 'add 10.0.0.1/8 A\nadd 256.1.1.1/8 A\nadd 10.0.0.0/33 A\nadd 10.0.0.0 A\nadd 010.0.0.0/8 A\nadd 10.0.0.0/8\nadd 10.0.0.0/8 via\ndel\nlookup 10.1.2\nlookup 10.1.2.3.4\nwhy\nroute 10.0.0.0/8\nadd 192.168.1.0/24 ' + 'x'.repeat(32) + '\nadd 172.16.5.0/12 B\nadd 172.16.0.0/12 via B\nadd 192.168.1.128/25 C\nadd 192.168.1.64/25 C\nadd 0.0.0.0/0 D\nadd 0.0.0.1/0 D\nadd 10.0.0.0/-1 E\nadd 10.0.0.0/ E\nadd 10.0.0.0/123 E\nshow\n' },
      { label: 'insert, replace and show in prefix order', stdin: 'add 192.168.1.0/24 via R1\nadd 10.0.0.0/8 via R2\nadd 192.168.0.0/16 via R3\nadd 172.16.0.0/12 via R4\nadd 192.168.1.0/24 via R5\nadd 10.0.0.0/9 via R6\nadd 10.128.0.0/9 via R7\nshow\nlookup 192.168.1.0\nlookup 192.168.0.0\nlookup 10.0.0.0\nlookup 10.128.0.0\nlookup 172.16.0.0\n' },
      { label: 'longest-prefix match on nested routes', stdin: 'add 10.0.0.0/8 A\nadd 10.1.0.0/16 B\nadd 10.1.2.0/24 C\nadd 10.1.2.3/32 H\nlookup 10.1.2.3\nlookup 10.1.2.4\nlookup 10.1.2.255\nlookup 10.1.3.0\nlookup 10.1.255.255\nlookup 10.2.0.0\nlookup 10.255.255.255\nlookup 10.0.0.0\nlookup 192.168.0.1\nwhy 10.1.2.200\n' },
      { label: 'the default route and host routes', stdin: 'add 0.0.0.0/0 via ISP\nadd 198.51.100.7/32 via H1\nadd 198.51.100.6/32 via H2\nadd 198.51.100.0/24 via LAN\nlookup 198.51.100.7\nlookup 198.51.100.6\nlookup 198.51.100.5\nlookup 203.0.113.1\nlookup 0.0.0.0\nlookup 255.255.255.255\nwhy 198.51.100.7\nshow\n' },
      { label: 'no route', stdin: 'lookup 10.0.0.1\nwhy 192.0.2.1\nshow\nadd 192.168.0.0/16 LAN\nlookup 192.168.255.255\nlookup 192.169.0.0\nlookup 172.16.0.1\nwhy 172.16.0.1\n' },
      { label: 'delete with pruning and fallback', stdin: 'add 10.0.0.0/8 A\nadd 10.1.0.0/16 B\nadd 10.1.2.0/24 C\nshow\ndel 10.1.2.0/24\nlookup 10.1.2.3\nshow\ndel 10.1.2.0/24\ndel 10.1.0.0/17\ndel 10.0.0.0/8\nlookup 10.1.2.3\nlookup 10.2.0.0\nshow\ndel 10.1.0.0/16\nshow\n' },
      { label: 'delete the default route, host routes and everything', stdin: 'add 0.0.0.0/0 D\nadd 192.0.2.1/32 H\nadd 192.0.2.0/31 P\nadd 203.0.113.0/24 T\ndel 0.0.0.0/0\nlookup 198.51.100.1\ndel 0.0.0.0/0\ndel 192.0.2.0/31\nlookup 192.0.2.0\nlookup 192.0.2.1\ndel 192.0.2.1/32\ndel 203.0.113.0/24\nshow\nadd 10.0.0.0/8 A\nshow\n' },
      { label: '300 routes checked against the linear search', stdin: MANY },
      { label: 'random routes against a separate linear search (seed 7)', stdin: '7\n', fn: true },
      { label: 'random routes against a separate linear search (seed 2024)', stdin: '2024\n', fn: true },
      { label: 'empty input', stdin: '' },
      { label: 'comments, blank lines, Windows line ends and a long line', stdin: '# routes\n\nadd 10.0.0.0/8 A\r\n   \nlookup 10.1.1.1\r\n' + 'add 10.0.0.0/8 ' + 'y'.repeat(300) + '\nlookup 10.9.9.9\n# end' },
    ],
    milestones: [
      { title: 'Parses and validates prefixes', tests: [1] },
      { title: 'Inserts routes, replaces next hops and shows them', tests: [2] },
      { title: 'Finds the longest-prefix match, with default and host routes', tests: [3, 4, 5] },
      { title: 'Deletes routes and prunes empty nodes', tests: [6, 7] },
      { title: 'Agrees with the linear oracle', tests: [8, 9, 10] },
      { title: 'Everything together', tests: [0, 11, 12] },
    ],
    hints: [
      'Bit `i` of an address, counted from the left, is `(a >> (31 - i)) & 1`; the given `bit` function does that. Bit 0 decides the first step below the root.',
      'In `lookup`, check the node for a route **before** moving to its child: the root may hold 0.0.0.0/0, and a /32 route is in the node reached after the last bit, where there is no further bit to read.',
      'If `show` prints more nodes than expected after `del`, the pruning stopped too early or never ran; if a later lookup crashes, a parent still points to a node you freed. Set the parent\'s pointer to `NULL` before (or right after) freeing.',
      'A test with `fn` calls your functions directly and prints the first address where your lookup and its own linear search disagree, and the node count next to the expected one.',
    ] },
  { t: 'sub', text: 'Deleting and pruning, step by step', id: 'routing-table-pruning' },
  { t: 'p', text: 'Deleting `10.1.2.0/24` from a table that also holds `10.1.0.0/16` frees the 8 nodes below the /16, and a lookup for `10.1.2.3` falls back to the /16. Deleting the /8 next frees nothing: its node has no route any more, but it is still on the path to the /16. The other presets of the lab show the default route, a host route, missing routes and a replacement.' },
  { t: 'visual', name: 'routeLab', preset: 'delete' },
  { t: 'sub', text: 'Error scenarios', id: 'routing-table-errors' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['`add 10.0.0.1/8 X`', 'rejects it and names `10.0.0.0/8`', 'the policy: a route with host bits set is almost always a typo, and masking it silently would hide it'],
    ['`add 10.0.0.0/33 X`, `256.1.1.1/8`, `010.0.0.0/8`', 'rejects each with the reason', 'a length is 0 to 32; an octet is 0 to 255 without leading zeros (a leading zero means octal to some other tools)'],
    ['the same prefix added twice', 'replaces the next hop, adds no node', 'a prefix has exactly one node; two routes for it would make the answer depend on order'],
    ['`del` of a prefix that is not a route', '`no such route`, nothing changes', 'the walk finds a missing child, or a node that is only on the way to longer routes'],
    ['`del` of a route that longer routes pass through', 'clears it, frees nothing', 'pruning stops at the first node that still has a child'],
    ['a lookup with no matching route and no default route', '`no route`', 'the walk ends without ever passing a node that holds a route'],
  ] },
  { t: 'sub', text: 'Checking for leaks with AddressSanitizer', id: 'routing-table-asan' },
  { t: 'p', text: 'The tests compare output, and the node counter only proves that `free_node` was called as often as `new_node`. Build your program a second time with `gcc -std=c17 -Wall -Wextra -g -fsanitize=address,undefined routes.c -o routes` and run every test input through it. AddressSanitizer reports a use of a freed node (for example a parent that still points to a pruned child) and, on Linux, any block still allocated at exit. The reference solution runs cleanly on every test input here. See [[sanitizers]].' },
  { t: 'sub', text: 'Where tries are used', id: 'routing-table-uses' },
  { t: 'list', items: [
    'Operating systems keep their forwarding tables in tries. The Linux kernel\'s IPv4 table is a level-compressed trie: chains of single-child nodes are collapsed and a node can read several bits at once (see "fib_trie" in the Linux kernel networking documentation), because a plain binary trie spends up to 32 pointer steps per IPv4 lookup and 128 for IPv6. Hardware routers often use special memory (TCAM) that compares all prefixes at once.',
    'Firewalls and access lists match addresses against prefix rules in the same way: the most specific rule wins.',
    'The same structure over characters instead of bits stores words for autocomplete and spell checking: each level reads one more character.',
  ] },
  { t: 'sub', text: 'Reflection', id: 'routing-table-reflection' },
  { t: 'list', items: [
    'Why does the walk in `lookup` keep going after it finds a route, and why does it look at the node before reading the next bit?',
    'A /32 route creates up to 32 nodes. How many nodes do the routes `10.0.0.0/8` and `10.128.0.0/9` need together, and why not 17?',
    'The `check` command uses the boundaries of every route. Which mistakes in `lookup` would random addresses alone probably miss?',
    'Why is it safe to free a node during the walk back up only after its parent\'s pointer is cleared, and what would AddressSanitizer report if the order were wrong and the pointer were used later?',
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Compress chains of nodes that have one child and no route into a single edge holding several bits (a radix trie). Count the nodes before and after for the 300-route test.',
    'Read 4 bits per level with 16 children per node (a multibit trie): fewer steps per lookup, more memory per node.',
    'Support IPv6: 128-bit addresses stored as 16 bytes, with the same insert, lookup and delete.',
    'Print the trie as indented text with one line per node, to see where the nodes of each route are shared.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
