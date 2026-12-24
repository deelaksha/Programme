import type { Lesson } from '../lessons';
import { CHAIN_C, OPEN_C } from '../hashLab';

/*
 * Hash tables. The two complete programs (CHAIN_C: separate chaining, OPEN_C: linear probing with tombstones and
 * doubling) live in lib/hashLab.ts, so the lab steps through exactly the code the examples run; the lab's unit test
 * (tests/unit/hashLab.test.cjs) checks its model against them. Every other program here is either standalone or
 * derived from those two by swap(), which fails the build if the piece it replaces is missing.
 */

const SCAN_C = `#include <stdio.h>
#include <string.h>

#define N 5000

static char names[N][16];
static unsigned long compares;

/* Linear search: compare with every name until one matches. */
int find(const char *name)
{
    for (int i = 0; i < N; i++) {
        compares++;
        if (strcmp(names[i], name) == 0)
            return i;
    }
    return -1;
}

int main(void)
{
    for (int i = 0; i < N; i++)
        snprintf(names[i], sizeof names[i], "student%04d", i);

    const char *wanted[] = { "student0000", "student2500", "student4999",
                             "nobody" };
    for (int k = 0; k < 4; k++) {
        compares = 0;
        int i = find(wanted[k]);
        printf("%-12s index %5d after %4lu compares\\n", wanted[k], i,
               compares);
    }

    compares = 0;
    for (int i = 0; i < N; i++)
        find(names[i]);
    printf("finding all %d names: %lu compares, %.1f on average\\n", N,
           compares, (double)compares / N);
    return 0;
}
`;

const FNV_C = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

/* FNV-1a, 32 bits: unsigned arithmetic wraps modulo 2^32 by definition. */
uint32_t hash(const char *s)
{
    uint32_t h = 2166136261u;            /* the FNV offset basis */
    for (; *s; s++) {
        h ^= (unsigned char)*s;          /* mix in one byte */
        h *= 16777619u;                  /* the FNV prime */
    }
    return h;
}

int main(void)
{
    const char *keys[] = { "alice", "alicf", "bob", "carol", "dave", "" };
    printf("%-6s %10s %8s %6s %6s\\n", "key", "hash", "hex", "% 8", "& 7");
    for (int i = 0; i < 6; i++) {
        uint32_t h = hash(keys[i]);
        printf("%-6s %10" PRIu32 " %08" PRIx32 " %6" PRIu32 " %6" PRIu32 "\\n",
               keys[i], h, h, h % 8, h & 7);
    }
    return 0;
}
`;

const MASK_C = `#include <stdint.h>
#include <stdio.h>

uint32_t hash(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 16777619u;
    }
    return h;
}

int main(void)
{
    enum { NB = 10, KEYS = 1000 };       /* 10 is not a power of two */
    int by_mod[NB] = { 0 }, by_mask[NB] = { 0 };
    char key[16];

    for (int i = 0; i < KEYS; i++) {
        snprintf(key, sizeof key, "k%d", i);
        uint32_t h = hash(key);
        by_mod[h % NB]++;
        by_mask[h & (NB - 1)]++;         /* wrong unless NB is 2^k */
    }
    printf("bucket  h %% 10  h & 9\\n");
    for (int b = 0; b < NB; b++)
        printf("%6d %7d %6d\\n", b, by_mod[b], by_mask[b]);
    return 0;
}
`;

const SIGNED_C = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

uint32_t hash_ok(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;          /* byte value 0..255 */
        h *= 16777619u;
    }
    return h;
}

uint32_t hash_bad(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= *s;                         /* plain char: may be negative */
        h *= 16777619u;
    }
    return h;
}

int main(void)
{
    const char *keys[] = { "cafe", "caf\\xc3\\xa9" };   /* "café" in UTF-8 */
    for (int i = 0; i < 2; i++)
        printf("%-6s ok %10" PRIu32 "  bad %10" PRIu32 "\\n", keys[i],
               hash_ok(keys[i]), hash_bad(keys[i]));
    printf("last byte as char: %d\\n", "caf\\xc3\\xa9"[4]);
    return 0;
}
`;

const COLLIDE_C = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

uint32_t hash(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 16777619u;
    }
    return h;
}

int main(void)
{
    const char *names[] = { "alice", "bob", "carol", "dave", "erin",
                            "frank", "grace", "heidi", "ivan", "judy" };
    int used[8] = { 0 };

    for (int i = 0; i < 10; i++) {
        uint32_t b = hash(names[i]) % 8;
        printf("%-6s -> bucket %" PRIu32 "%s\\n", names[i], b,
               used[b] ? "  (collision)" : "");
        used[b]++;
    }

    const char *pairs[][2] = { { "costarring", "liquid" },
                               { "declinate", "macallums" } };
    for (int i = 0; i < 2; i++)
        printf("%s %" PRIu32 ", %s %" PRIu32 "\\n", pairs[i][0],
               hash(pairs[i][0]), pairs[i][1], hash(pairs[i][1]));
    return 0;
}
`;

const E1_HARNESS = `int main(void)
{
    struct table t;
    char key[32];
    int n = 0;

    if (table_init(&t, 4) != 0)
        return 1;
    while (scanf("%31s", key) == 1 && strcmp(key, "?") != 0)
        table_put(&t, key, n++);
    while (scanf("%31s", key) == 1) {
        unsigned long before = compares;
        struct entry *e = table_get(&t, key);
        if (e != NULL)
            printf("%s: found %d", key, e->value);
        else
            printf("%s: missing", key);
        printf(", compares %lu\\n", compares - before);
    }
    printf("count %zu\\n", t.count);
    table_free(&t);
    return 0;
}
`;

const E2_HARNESS = `int main(void)
{
    char line[128], op[8], key[32];
    size_t n;
    int value;
    struct table t;

    if (fgets(line, sizeof line, stdin) == NULL
        || sscanf(line, "%zu", &n) != 1 || table_init(&t, n) != 0)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL) {
        int k = sscanf(line, "%7s %31s %d", op, key, &value);
        if (k == 3 && strcmp(op, "put") == 0) {
            table_put(&t, key, value);
        } else if (k == 2 && strcmp(op, "get") == 0) {
            int *v = table_get(&t, key);
            if (v != NULL)
                printf("get %s: %d\\n", key, *v);
            else
                printf("get %s: not found\\n", key);
        } else if (k == 2 && strcmp(op, "del") == 0) {
            printf("del %s: %s\\n", key, table_del(&t, key) ? "deleted" : "absent");
        }
    }
    table_free(&t);
    printf("allocs %lu, frees %lu\\n", allocs, frees);
    return 0;
}
`;

const E3_HARNESS = `int main(void)
{
    char line[128], op[8], key[32];
    size_t n;
    int value;
    struct table t;

    if (fgets(line, sizeof line, stdin) == NULL
        || sscanf(line, "%zu", &n) != 1 || table_init(&t, n) != 0)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL) {
        int k = sscanf(line, "%7s %31s %d", op, key, &value);
        if (k == 3 && strcmp(op, "put") == 0) {
            table_put(&t, key, value);
        } else if (k == 2 && strcmp(op, "get") == 0) {
            struct entry *e = table_get(&t, key);
            if (e != NULL)
                printf("get %s: %d\\n", key, e->value);
            else
                printf("get %s: not found\\n", key);
        } else if (k == 2 && strcmp(op, "del") == 0) {
            table_del(&t, key);
        }
    }
    size_t seen = 0, longest = 0;
    for (size_t i = 0; i < t.nbuckets; i++) {
        size_t len = 0;
        for (struct entry *e = t.buckets[i]; e != NULL; e = e->next) {
            if (hash(e->key) % t.nbuckets != i)
                printf("%s is in bucket %zu, but hash %% %zu says %zu\\n",
                       e->key, i, t.nbuckets, (size_t)(hash(e->key) % t.nbuckets));
            seen++;
            len++;
        }
        if (len > longest)
            longest = len;
    }
    printf("count %zu, entries found %zu, buckets %zu, longest chain %zu\\n",
           t.count, seen, t.nbuckets, longest);
    table_free(&t);
    printf("allocs %lu, frees %lu\\n", allocs, frees);
    return 0;
}
`;

const AMORT_MAIN = `int main(void)
{
    const int sizes[] = { 10, 100, 1000, 10000, 100000 };
    char key[24];

    printf("%7s %6s %7s %13s %7s %15s\\n", "keys", "slots", "moves",
           "moves per key", "allocs", "probes per key");
    for (int k = 0; k < 5; k++) {
        struct table t;
        probes = moves = allocs = frees = 0;
        if (table_init(&t, 8) != 0)
            return 1;
        for (int i = 0; i < sizes[k]; i++) {
            snprintf(key, sizeof key, "key%d", i);
            if (table_put(&t, key, i) != 1)
                return 1;
        }
        printf("%7d %6zu %7lu %13.2f %7lu %15.2f\\n", sizes[k], t.cap, moves,
               (double)moves / sizes[k], allocs, (double)probes / sizes[k]);
        table_free(&t);
    }
    return 0;
}
`;

const MEASURE_MAIN = `/* Puts n keys "id0000", "id0001", ... into 1024 buckets, then looks up each
   one. Returns the compares the lookups needed. */
unsigned long measure(int n)
{
    struct table t;
    char key[24];
    if (table_init(&t, 1024) != 0)
        exit(1);
    for (int i = 0; i < n; i++) {
        snprintf(key, sizeof key, "id%04d", i);
        if (table_put(&t, key, i) != 1)
            exit(1);
    }
    compares = 0;
    for (int i = 0; i < n; i++) {
        snprintf(key, sizeof key, "id%04d", i);
        if (table_get(&t, key) == NULL)
            exit(1);
    }
    table_free(&t);
    return compares;
}

int main(void)
{
    printf("%6s %16s %16s\\n", "keys", "FNV-1a compares", "strlen compares");
    for (int n = 500; n <= 4000; n *= 2) {
        bad_hash = 0;
        unsigned long good = measure(n);
        bad_hash = 1;
        unsigned long bad = measure(n);
        printf("%6d %16lu %16lu\\n", n, good, bad);
    }
    return 0;
}
`;

const WORDS_MAIN = `/* Sorting: highest count first, ties in alphabetical order. */
int by_count(const void *a, const void *b)
{
    const struct entry *x = *(const struct entry *const *)a;
    const struct entry *y = *(const struct entry *const *)b;
    if (x->value != y->value)
        return y->value - x->value;
    return strcmp(x->key, y->key);
}

int main(void)
{
    struct table t;
    char word[32];
    int c, len = 0;
    unsigned long words = 0;

    if (table_init(&t, 64) != 0)
        return 1;
    do {
        c = getchar();
        if (c != EOF && isalpha(c)) {
            if (len < 31)
                word[len++] = (char)tolower(c);
            continue;
        }
        if (len == 0)
            continue;
        word[len] = '\\0';
        len = 0;
        words++;
        struct entry *e = table_get(&t, word);
        if (e != NULL)
            e->value++;                       /* seen before: count it */
        else if (table_put(&t, word, 1) < 0)
            return 1;
    } while (c != EOF);

    /* Collect pointers to every entry, then sort them for printing. */
    struct entry **all = malloc((t.count ? t.count : 1) * sizeof *all);
    if (all == NULL)
        return 1;
    size_t n = 0;
    for (size_t i = 0; i < t.nbuckets; i++)
        for (struct entry *e = t.buckets[i]; e != NULL; e = e->next)
            all[n++] = e;
    qsort(all, n, sizeof *all, by_count);
    printf("%lu words, %zu different, %lu compares\\n", words, n, compares);
    for (size_t i = 0; i < n && i < 5; i++)
        printf("%-6s %d\\n", all[i]->key, all[i]->value);
    free(all);
    table_free(&t);
    return 0;
}
`;

const STUDENTS_MAIN = `struct student {
    int id;
    char name[32];
    int score;
};

int main(void)
{
    static const struct student roll[] = {
        { 1001, "alice", 90 }, { 1002, "bob", 72 }, { 1003, "carol", 55 },
        { 1004, "dave", 64 },  { 1005, "erin", 70 }, { 1006, "judy", 88 },
    };
    const int n = (int)(sizeof roll / sizeof roll[0]);
    struct table by_name;
    char name[32];

    /* The table maps a name to the student's index in roll[]. */
    if (table_init(&by_name, 16) != 0)
        return 1;
    for (int i = 0; i < n; i++)
        if (table_put(&by_name, roll[i].name, i) != 1)
            return 1;               /* out of memory, or a duplicate name */

    while (scanf("%31s", name) == 1) {
        unsigned long before = compares;
        struct entry *e = table_get(&by_name, name);
        if (e == NULL) {
            printf("%-6s not enrolled", name);
        } else {
            const struct student *s = &roll[e->value];
            printf("%-6s id %d, score %d", s->name, s->id, s->score);
        }
        printf(", compares %lu\\n", compares - before);
    }
    table_free(&by_name);
    return 0;
}
`;

/** Replaces one exact piece of a program; fails the build if the piece is not there (so variants never drift). */
function swap(src: string, from: string, to: string): string {
  if (!src.includes(from)) throw new Error(`hash-tables lesson: "${from.slice(0, 60)}" not found`);
  return src.replace(from, to);
}

/* Everything before main: the table and its functions, reused by the application programs. */
const CHAIN_FNS = CHAIN_C.slice(0, CHAIN_C.indexOf('int main(void)'));
const OPEN_FNS = OPEN_C.slice(0, OPEN_C.indexOf('int main(void)'));

const FNV_FN = CHAIN_C.slice(CHAIN_C.indexOf('/* FNV-1a, 32 bits'), CHAIN_C.indexOf('int table_init'));

const AMORT_C = OPEN_FNS + AMORT_MAIN;

const BADHASH_C = swap(CHAIN_FNS, FNV_FN, `static int bad_hash;     /* 1: use the bad hash below */

/* FNV-1a, or with bad_hash set, the key's length: a terrible hash. */
uint32_t hash(const char *s)
{
    if (bad_hash)
        return (uint32_t)strlen(s);
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 16777619u;
    }
    return h;
}

`) + MEASURE_MAIN;

const WITH_CTYPE = swap(CHAIN_FNS, '#include <inttypes.h>', '#include <ctype.h>\n#include <inttypes.h>');
const WORDS_C = WITH_CTYPE + WORDS_MAIN;
const STUDENTS_C = CHAIN_FNS + STUDENTS_MAIN;

/* table_free that forgets the key copies. */
const LEAK_C = swap(CHAIN_C, `            free(e->key);
            free(e);
            frees += 2;
            e = next;`, `            free(e);                         /* the key copy is forgotten */
            frees++;
            e = next;`);

/* Deletion that empties the slot instead of leaving a tombstone. */
const BROKEN_DEL_C = swap(swap(OPEN_C, `    t->slots[i] = (struct slot){ NULL, 0, DELETED };
    t->used--;
    t->tombs++;`, `    t->slots[i] = (struct slot){ NULL, 0, EMPTY };    /* BUG */
    t->used--;`), '/* Leaves a tombstone: an EMPTY slot here would end later searches early. */', '/* Removes key by marking its slot EMPTY again. */');

/* Exercise: table_get left to write. */
const E1_STARTER = swap(CHAIN_C, `{
    size_t i = hash(key) % t->nbuckets;
    for (struct entry *e = t->buckets[i]; e != NULL; e = e->next) {
        compares++;
        if (strcmp(e->key, key) == 0)
            return e;
    }
    return NULL;
}`, `{
    /* TODO: find the bucket with hash(key) % t->nbuckets, then walk its
       chain. Add 1 to compares before each strcmp. */
    (void)t;
    (void)key;
    return NULL;
}`);

/* Exercise: a find_slot that treats a tombstone like an empty slot. */
const FIND_SLOT = OPEN_C.slice(OPEN_C.indexOf('/* Linear probing from the home slot.'), OPEN_C.indexOf('/* Rehashes every key'));
const E2_STARTER = swap(OPEN_C, FIND_SLOT, `/* Linear probing from the home slot. Sets *found and returns the slot that
   holds key, or else the slot where key would go. */
size_t find_slot(const struct table *t, const char *key, int *found)
{
    size_t i = hash(key) % t->cap;
    for (;;) {
        const struct slot *s = &t->slots[i];
        probes++;
        if (s->state != USED) {          /* an empty slot or a tombstone */
            *found = 0;
            return i;
        }
        if (strcmp(s->key, key) == 0) {
            *found = 1;
            return i;
        }
        i = (i + 1) % t->cap;            /* wrap around at the end */
    }
}

`);

/* Exercise: a chained table that doubles its buckets when the load factor passes 1. */
const GROW_DOC = `/* Doubles the number of buckets and moves every entry into its new
   bucket. Counts the new array in allocs and the old one in frees.
   0 = done, -1 = no memory (the table is unchanged). */
int table_grow(struct table *t)
{
`;
const GROWING = swap(CHAIN_C, `    t->buckets[i] = e;
    t->count++;
    return 1;`, `    t->buckets[i] = e;
    t->count++;
    if (t->count > t->nbuckets)          /* load factor above 1 */
        table_grow(t);                   /* on failure it just stays small */
    return 1;`);
const E3_STARTER = swap(GROWING, '/* Adds key, or updates its value.', `${GROW_DOC}    /* TODO */
    (void)t;
    return 0;
}

/* Adds key, or updates its value.`);
const E3_SOLUTION = swap(GROWING, '/* Adds key, or updates its value.', `${GROW_DOC}    size_t nb = t->nbuckets * 2;
    struct entry **nbk = calloc(nb, sizeof *nbk);
    if (nbk == NULL)
        return -1;
    allocs++;
    for (size_t i = 0; i < t->nbuckets; i++) {
        struct entry *e = t->buckets[i];
        while (e != NULL) {
            struct entry *next = e->next;    /* e->next is about to change */
            size_t j = hash(e->key) % nb;
            e->next = nbk[j];                /* relink, nothing is copied */
            nbk[j] = e;
            e = next;
        }
    }
    free(t->buckets);
    frees++;
    t->buckets = nbk;
    t->nbuckets = nb;
    return 0;
}

/* Adds key, or updates its value.`);

/* Exercise: word frequencies with the chained table. */
const E4_DOC = `/* Prints the number of words, the number of different words, and the
   most frequent word with its count (ties: the alphabetically first). */
int main(void)
{
    struct table t;
`;
const E4_STARTER = WITH_CTYPE + E4_DOC + `
    if (table_init(&t, 64) != 0)
        return 1;
    /* TODO: read words (runs of letters, in lower case) and count them */

    table_free(&t);
    return 0;
}
`;
const E4_SOLUTION = WITH_CTYPE + E4_DOC + `    char word[32];
    int c, len = 0;
    unsigned long words = 0;

    if (table_init(&t, 64) != 0)
        return 1;
    do {
        c = getchar();
        if (c != EOF && isalpha(c)) {
            if (len < 31)
                word[len++] = (char)tolower(c);
            continue;
        }
        if (len == 0)
            continue;
        word[len] = '\\0';
        len = 0;
        words++;
        struct entry *e = table_get(&t, word);
        if (e != NULL)
            e->value++;
        else if (table_put(&t, word, 1) < 0)
            return 1;
    } while (c != EOF);

    const struct entry *best = NULL;
    for (size_t i = 0; i < t.nbuckets; i++)
        for (const struct entry *e = t.buckets[i]; e != NULL; e = e->next)
            if (best == NULL || e->value > best->value
                || (e->value == best->value && strcmp(e->key, best->key) < 0))
                best = e;
    printf("words: %lu\\n", words);
    printf("different: %zu\\n", t.count);
    if (best != NULL)
        printf("most frequent: %s %d\\n", best->key, best->value);
    else
        printf("most frequent: (none)\\n");
    table_free(&t);
    return 0;
}
`;

const E5_STARTER = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

/* djb2: h starts at 5381; for each byte c of s, h = h * 33 + c. */
uint32_t djb2(const char *s)
{
    /* TODO */
    (void)s;
    return 0;
}

int main(void)
{
    char word[64];
    while (scanf("%63s", word) == 1)
        printf("%s %" PRIu32 "\\n", word, djb2(word));
    return 0;
}
`;
const E5_SOLUTION = swap(E5_STARTER, `    /* TODO */
    (void)s;
    return 0;`, `    uint32_t h = 5381;
    for (; *s; s++)
        h = h * 33 + (unsigned char)*s;   /* wraps modulo 2^32 */
    return h;`);
const E5_HARNESS = `int main(void)
{
    char word[64];
    while (scanf("%63s", word) == 1)
        printf("%" PRIu32 "\\n", djb2(word));
    return 0;
}
`;

const CHAIN_IN = '8\nput alice 90\nput bob 72\nput dave 64\nput judy 88\nget alice\nput bob 75\ndel dave\nget dave\ndel zed\n';
const OPEN_IN = '8\nput alice 90\nput bob 72\nput dave 64\nput judy 88\nget judy\nget zed\n';
const DELETE_IN = '8\nput alice 90\nput dave 64\nput judy 88\ndel dave\nget judy\nput judy 99\nget judy\n';
const RESIZE_IN = '4\nput alice 90\nput bob 72\nput carol 55\nput dave 64\nput erin 70\nput frank 50\nput grace 61\n';

export const hashTables: Lesson = {
  id: 'hash-tables',
  group: 'Data structures & algorithms',
  title: 'Hash tables',
  icon: 'Hash',
  color: '#c2255c',
  tagline: 'Find a record by its key in a few compares, however many records there are: hash functions, collisions, separate chaining, linear probing with tombstones, load factor and resizing, all measured with counters.',
  minutes: 90,
  keyPoints: [
    'A **hash table** turns a key into an array index with a **hash function**, so a lookup looks at one bucket instead of every record. With the load factor kept bounded, a lookup takes a few compares on average, whatever the number of keys.',
    'Compute hashes in **unsigned** arithmetic (`uint32_t`): it wraps modulo 2^32 by definition, while signed overflow is undefined. Feed the bytes as `unsigned char`, or keys with bytes above 127 hash differently where `char` is signed.',
    'The index is `h % n`. `h & (n - 1)` gives the same index only when `n` is a power of two; with any other `n` some buckets are never used.',
    'Different keys can land in the same bucket (a **collision**), and can even have the same full hash (`costarring` and `liquid` under FNV-1a). So a table stores each key and compares it with `strcmp`.',
    '**Separate chaining**: each bucket is a linked list. Insert pushes on the front after checking the key is not already there (then it only updates the value); delete unlinks through a pointer to the link; cleanup frees every key, every entry and the bucket array.',
    '**Linear probing**: on a collision, try the next slot, wrapping at the end. A search stops at the key or at an **empty** slot, so the table must never be full.',
    'Deleting in a probing table leaves a **tombstone**. Emptying the slot instead cuts the probe sequence: keys stored after it become unreachable and can be inserted a second time.',
    'The **load factor** is keys / buckets (for probing, count tombstones too). Grow the array before it gets too high and **rehash** every key: the index depends on the size, so `realloc` alone is wrong. Doubling keeps the moves per insertion below a small constant (measured: under 2).',
    'A bad hash (the key length, the sum of the bytes) sends many keys to one bucket, and every lookup becomes a linear search: the measured compares grow with the square of the number of keys.',
  ],
  blocks: [
    { t: 'p', text: 'A school keeps 5,000 student records. Given a name, the program must find the record. The obvious way is to compare the name with each record in turn. How many compares does that take, and is there a way to go almost straight to the right record without looking at the others?' },
    { t: 'example', id: 'hash-tables-scan', title: 'Linear search, counted',
      explain: 'Each `find` compares names from the start until one matches. The first name costs 1 compare, the last 5,000, and a name that is not there also costs 5,000: every record must be checked before giving up. Finding every name once costs 12,502,500 compares, **2500.5 on average**: half the table per lookup. Double the records and every lookup costs twice as much ([[lesson:complexity]] measures this kind of growth).',
      code: SCAN_C, tryThis: ['Change `N` to 500, then to 20000 (and the name buffer still fits: `student19999` is 12 characters). How does the average change?'] },
    { t: 'p', text: 'A **hash table** avoids the scan. A **hash function** turns the key (`"alice"`) into a number, and that number modulo the array size picks one **bucket**. The record is stored in that bucket, so a lookup computes the same number and looks only there. Two keys can pick the same bucket (a **collision**), so each bucket can hold several records, and the lookup still compares keys, but only the few in one bucket.' },
    { t: 'table', head: ['', 'Unsorted array', 'Sorted array + binary search', 'Hash table'], rows: [
      ['Find a key', 'compare with up to all n', 'about log₂ n compares ([[fn:bsearch]], [[build-binary-search]])', 'a few compares on average, if the table is kept large enough'],
      ['Insert a key', 'append: no compares', 'shift the later elements to keep the order', 'a few compares; sometimes the whole table is rebuilt (amortised cost, measured later)'],
      ['Visit the keys in order', 'sort first', 'yes, already sorted', 'no: the order looks random'],
      ['Worst case for one lookup', 'n compares', 'about log₂ n', 'n compares, if many keys share a bucket'],
    ] },
    { t: 'p', text: 'This lesson builds two complete hash tables in C, keyed by strings, and measures each with counters the programs print: compares, probes, element moves, allocations and frees. Nothing is timed, so every number is the same on every run. It relies on linked lists ([[lesson:linear-structures]], [[self-referential-structs]]), `malloc` and `free` ([[malloc-free-usage]], [[ownership]]) and unsigned arithmetic ([[unsigned-wraparound]]).' },

    /* ───────────────────────── hash functions ───────────────────────── */
    { t: 'h', slug: 'hash-functions', text: 'Hash functions: from a key to an index', id: 'hash-function' },
    { t: 'p', text: 'A hash function for a table must be **deterministic** (the same key always gives the same number, or a stored key could never be found again), **fast** (it runs on every lookup) and should **spread** keys evenly, so that similar keys such as `alice` and `alicf` land far apart. It does not need to be cryptographic: nobody needs to be unable to reverse it.' },
    { t: 'p', text: 'This lesson uses **FNV-1a** (Fowler, Noll and Vo; the parameters are published in the IETF draft *The FNV Non-Cryptographic Hash Algorithm*, draft-eastlake-fnv). The 32-bit version starts from the *offset basis* 2166136261, and for each byte XORs the byte into the hash, then multiplies by the *FNV prime* 16777619.' },
    { t: 'example', id: 'hash-tables-fnv', title: 'FNV-1a hash values and bucket indexes',
      explain: 'Every key gets a 32-bit number. `alice` and `alicf` differ in one bit of the last byte, yet their hashes have nothing visible in common: the multiply spreads each change over the higher bits. The empty string hashes to the offset basis itself (811c9dc5 in hex). With 8 buckets, `alice` goes to bucket 7 and `alicf` to bucket 2. The last two columns agree because 8 is a power of two (see below).',
      code: FNV_C, tryThis: ['Add your own name to `keys` (and change the loop bound).', 'Print `h % 10` as well. Are the indexes for 10 buckets related to the ones for 8?'] },
    { t: 'sub', text: 'Why unsigned arithmetic', id: 'hash-unsigned' },
    { t: 'p', text: 'The multiply overflows on almost every byte. With `uint32_t` this is defined: unsigned arithmetic is done modulo 2^32 (C17 6.2.5p9), so the result simply keeps the low 32 bits, the same on every machine ([[unsigned-wraparound]], [[exact-width-types]]). With `int` the same overflow would be undefined behaviour ([[signed-overflow]]): the compiler may assume it never happens. `PRIu32` from `<inttypes.h>` is the matching `printf` conversion ([[printf-exact-width]]). The unsigned lesson shows another classic string hash, djb2, built the same way.' },
    { t: 'sub', text: 'From hash to index: % and the power-of-two mask', id: 'hash-index' },
    { t: 'p', text: 'The table has `n` buckets, so the index is `h % n`, a number from 0 to n − 1. When `n` is a power of two, `h & (n - 1)` keeps exactly the low bits that `h % n` keeps, and a mask is cheaper than a division ([[bit-operators]]). Many tables keep their size a power of two for that reason. The programs in this lesson use `%`, which is correct for every `n`.' },
    { t: 'example', id: 'hash-tables-mask-edge', edge: true, title: 'A mask with a size that is not a power of two',
      explain: 'With 10 buckets, `h % 10` spreads 1,000 keys over all ten buckets, about 100 each. `h & 9` can only keep the bits that are set in 9 (binary 1001), so it produces 0, 1, 8 or 9 and never 2 to 7: four buckets do all the work and six stay empty. The mask trick is only valid when the size is 2^k, where n − 1 is all ones in binary.',
      code: MASK_C, tryThis: ['Change `NB` to 16. Do the two columns now agree?'] },
    { t: 'sub', text: 'Bytes, not chars', id: 'hash-unsigned-char' },
    { t: 'example', id: 'hash-tables-signed-char', edge: true, title: 'The same key, two hashes: a missing (unsigned char) cast',
      explain: 'On the x86-64 Linux machine that recorded this output, plain `char` is signed ([[char-signedness]]). The UTF-8 bytes of `é` are 0xC3 0xA9, which read as `char` are negative (the last one is −87). `h ^= *s` converts −87 to `uint32_t` as 4294967209, so all its high bits are set, and the hash changes. Plain ASCII keys hash the same either way, which is why the bug hides until a non-ASCII key arrives. On a machine where `char` is unsigned (ARM Linux, for example) both versions agree, so a table file written on one machine would not be found on the other. Always hash `(unsigned char)*s`.',
      code: SIGNED_C },
    { t: 'exercise', id: 'hash-tables-ex-djb2', kind: 'write', level: 'easy', title: 'Write the djb2 hash',
      task: 'Write `uint32_t djb2(const char *s)`: start with `h = 5381`, and for each byte `c` of the string compute `h = h * 33 + c`, where `c` is the byte\'s value from 0 to 255. Return `h`. The checker calls your function on many words, including long ones (the value must wrap) and words with bytes above 127.',
      starter: E5_STARTER, solution: E5_SOLUTION, harness: E5_HARNESS, solutionStdin: 'apple apples\n',
      tests: [
        { stdin: 'apple apples\n', label: 'two short words' },
        { stdin: 'a\nb\nab\nba\n', fn: true, label: 'one and two letters' },
        { stdin: 'supercalifragilisticexpialidocious\n', fn: true, label: 'long enough to wrap past 2^32' },
        { stdin: 'café naïve\n', fn: true, label: 'bytes above 127 (UTF-8)' },
        { stdin: 'eth0 vlan-10 10.0.0.1\n', fn: true, label: 'digits and punctuation' },
      ],
      hints: ['If only the UTF-8 test fails, a byte above 127 was read as a negative `char`. Convert it with `(unsigned char)` before adding.', 'If the long word fails, check that `h` is `uint32_t` (32 bits, unsigned), not `int` or `unsigned long` (64 bits here).'],
      explain: '`uint32_t` makes the wrap-around modulo 2^32 well defined and the same on every machine, and `(unsigned char)*s` gives each byte its value 0 to 255. With `int h`, the long word would overflow (undefined behaviour); with `unsigned long h` it would keep 64 bits and give a different number.' },

    /* ───────────────────────── collisions ───────────────────────── */
    { t: 'h', slug: 'collisions', text: 'Collisions', id: 'hash-collision' },
    { t: 'p', text: 'There are far more possible keys than buckets, so some keys must share a bucket: put 10 names into 8 buckets and at least two of them land together (the pigeonhole principle). Collisions also come early when there are fewer keys than buckets: with 23 keys spread at random over 365 buckets, the chance that two share one is already above 50% (the birthday problem). A hash table cannot avoid collisions; it has to handle them.' },
    { t: 'example', id: 'hash-tables-collide', title: 'Real keys that collide',
      explain: 'Ten names, eight buckets: `dave` and `judy` land in bucket 7 with `alice`, `grace` joins `frank` in 3, and `ivan` joins `erin` in 1. Only five of the eight buckets are used. The last two lines are stronger collisions: `costarring` and `liquid` have the **same 32-bit FNV-1a hash**, and so do `declinate` and `macallums`. No table size can separate such a pair. That is why a table stores the key itself and compares it with [[fn:strcmp]]: an equal hash, or an equal bucket, never proves an equal key.',
      code: COLLIDE_C, tryThis: ['Use 16 buckets (`used[16]` and `% 16`). How many collisions are left?'] },
    { t: 'p', text: 'There are two classic ways to store keys that collide, and the next pages build both: **separate chaining** keeps a linked list in each bucket; **open addressing** keeps one entry per slot and puts a colliding key in another free slot.' },
    { t: 'table', head: ['', 'Separate chaining', 'Open addressing (linear probing)'], rows: [
      ['A bucket holds', 'a linked list of entries, any length', 'at most one entry'],
      ['A collision goes', 'into the same bucket\'s list', 'into the next free slot'],
      ['Memory', 'one allocation per entry, plus a `next` pointer', 'one array; no per-entry node'],
      ['Can it fill up?', 'no; chains just get longer', 'yes, so it must grow before it is full'],
      ['Deletion', 'unlink from the list', 'needs tombstones (or moving entries back)'],
    ] },

    /* ───────────────────────── separate chaining ───────────────────────── */
    { t: 'h', slug: 'separate-chaining', text: 'Separate chaining', id: 'separate-chaining' },
    { t: 'p', text: 'In a chained table, the bucket array holds `nbuckets` pointers, each the head of a singly linked list of `struct entry` ([[lesson:linear-structures]] builds such lists in detail). `calloc` makes every head a null pointer: every chain starts empty. Each entry owns a `malloc`ed copy of its key, so the caller\'s buffer can be reused after `table_put` returns ([[ownership]]).' },
    { t: 'example', id: 'hash-tables-chain', title: 'A chained hash table, driven by commands',
      explain: 'The first input line is the number of buckets; each other line is a command. `table_get` hashes the key, picks the bucket and walks its chain, counting one compare per `strcmp`. `table_put` calls `table_get` first: an existing key only gets its value updated (`put bob 75`), so a key is never stored twice. A new key gets two allocations (the entry and the key copy) and is pushed on the **front** of its chain, which needs no walk to the end. That is why bucket 7 reads `judy -> alice`. `table_del` walks with a pointer to the link that leads to the current entry (`struct entry **link`, [[double-pointers]]), so removing the first entry and removing a later one is the same assignment. `table_free` reads `next` before freeing each entry, then frees the bucket array: 9 allocations, 9 frees.',
      code: CHAIN_C, stdin: CHAIN_IN, tryThis: ['Change the first input line to 1: every key goes into the one bucket. How many compares does `get alice` need now?', 'Change it to 16. Which keys still share a bucket?'] },
    { t: 'visual', name: 'hashLab', preset: 'chain' },
    { t: 'p', text: 'The cost of a lookup is the position of the key in its chain, and a miss costs the whole chain. With `n` keys in `m` buckets the chains hold `n / m` entries on average: the **load factor**. Keep it around 1 and most lookups take one or two compares, whatever `n` is.' },
    { t: 'example', id: 'hash-tables-chain-repeat', edge: true, title: 'The same key again, and a key that is not there',
      explain: 'Three `put`s of `alice` leave **one** entry with value 3: the second and third find the key and update it, allocating nothing (`allocs` stays 3: the bucket array plus one entry and one key copy). The first `del` removes it; the second finds an empty chain and reports `not found` instead of freeing anything twice. A table that skipped the lookup in `table_put` would hold three `alice` entries, and `del` would remove only one of them.',
      code: CHAIN_C, stdin: '4\nput alice 1\nput alice 2\nput alice 3\nget alice\ndel alice\ndel alice\nget alice\n' },
    { t: 'sub', text: 'Cleanup: every key, every entry, then the array', id: 'hash-table-cleanup' },
    { t: 'tool', id: 'hash-tables-tool-leak', tool: 'asan', title: 'table_free forgets the key copies',
      explain: 'Here `table_free` frees each entry but not the key string it owns. At exit, LeakSanitizer (part of AddressSanitizer) reports 15 bytes in 3 blocks, all allocated by the `malloc(len)` in `table_put`: the copies of the three keys still in the table, `bob`, `judy` and `alice` (4 + 5 + 6 bytes with their `\\0`). The `dave` key was freed by `table_del`, so it is not reported ([[sanitizers]]). Every block a table allocates needs exactly one place that frees it.',
      code: LEAK_C, stdin: CHAIN_IN },
    { t: 'exercise', id: 'hash-tables-ex-get', kind: 'complete', level: 'easy', title: 'Write the chain lookup',
      task: 'Complete `table_get`: compute the bucket with `hash(key) % t->nbuckets`, walk its chain, add 1 to `compares` before each `strcmp`, and return the entry whose key equals `key`, or `NULL`. Everything else in the program already works. The checker also calls your `table_get` directly on tables with several keys in one bucket and checks the number of compares.',
      starter: E1_STARTER, solution: CHAIN_C, harness: E1_HARNESS, solutionStdin: CHAIN_IN,
      tests: [
        { stdin: CHAIN_IN, label: 'the page\'s commands' },
        { stdin: 'alice dave judy bob ? alice dave judy bob zed\n', fn: true, label: 'three keys share bucket 3 of 4' },
        { stdin: 'alice alice alice ? alice\n', fn: true, label: 'a key put three times is stored once' },
        { stdin: '? alice\n', fn: true, label: 'empty table' },
      ],
      hints: ['If `count` is too high, `table_put` added a key that was already there: your `table_get` did not find it.', 'The loop is `for (struct entry *e = t->buckets[i]; e != NULL; e = e->next)`; count the compare before you test `strcmp(e->key, key) == 0`.'],
      explain: 'The lookup touches one bucket only. Its cost is the number of entries walked, which is what `compares` counts: 3 for `alice`, which sits at the end of a three-entry chain.' },

    /* ───────────────────────── open addressing ───────────────────────── */
    { t: 'h', slug: 'open-addressing', text: 'Open addressing and linear probing', id: 'open-addressing' },
    { t: 'p', text: '**Open addressing** stores the entries in the array itself: one slot, one entry, no lists. A key\'s **home slot** is `hash % cap`. If that slot holds another key, **linear probing** tries the next slot, then the next, wrapping from the last slot to slot 0, until it finds the key or an empty slot. Each slot examined is one **probe**. No node is allocated per entry (only the key copy), and the entries lie next to each other in memory.' },
    { t: 'example', id: 'hash-tables-open', title: 'Linear probing, driven by commands',
      explain: '`find_slot` does all the searching. `alice` takes its home slot 7. `dave` also has home 7, finds it taken, wraps to slot 0: 2 probes. `judy` (home 7 as well) probes 7, 0 and lands in 1: 3 probes, and every later lookup of `judy` costs the same 3. `get zed` starts at slot 4 (`bob`), moves to 5, finds it empty and stops: a key that is absent cannot be further on, because insertion would have put it in the first free slot. The dump shows each key with its home, so you can see how far it was pushed. `(struct slot){ copy, value, USED }` is a compound literal that sets the whole slot at once ([[compound-literals]]).',
      code: OPEN_C, stdin: OPEN_IN, tryThis: ['Change the first input line to 16. Do `dave` and `judy` still have to probe?', 'Add `put heidi 77` (home 6 with 8 slots). Where does it go, and why does `get zed` not change?'] },
    { t: 'visual', name: 'hashLab', preset: 'open' },
    { t: 'p', text: 'Keys whose homes are close together build **clusters**: runs of full slots. A new key whose home falls anywhere inside a run must probe to its end, and then makes the run longer, so clusters grow faster than the table fills. That is why probing tables keep a lower load factor than chained ones. The search also needs at least one empty slot to stop at: in a completely full table, looking for an absent key would loop forever. The program never lets used slots plus tombstones pass 3/4 of the table (next pages).' },

    /* ───────────────────────── deletion ───────────────────────── */
    { t: 'h', slug: 'deleting-with-tombstones', text: 'Deleting with tombstones', id: 'hash-tombstone' },
    { t: 'p', text: 'Deleting from a probing table looks easy: free the key and mark the slot empty. But a search stops at the first empty slot. If a key that other keys probed past is deleted, those keys become unreachable. Predict what this program prints for `get judy` after `del dave`.' },
    { t: 'example', id: 'hash-tables-broken-delete', edge: true, title: 'Emptying the slot breaks later lookups',
      explain: '`alice`, `dave` and `judy` all have home 7, so they sit in slots 7, 0 and 1. Deleting `dave` empties slot 0. `get judy` probes 7 (`alice`), then 0: empty, so it stops and reports **not found**, although `judy` is still in slot 1. Worse, `put judy 99` also stops at slot 0 and stores a **second** `judy` there: the dump shows two entries for one key, and which value a lookup returns depends on where it stops.',
      code: BROKEN_DEL_C, stdin: DELETE_IN },
    { t: 'p', text: 'The fix is a third state. A **tombstone** (`DELETED`) means "something was here". A search treats it as an occupied slot and keeps probing, so keys further on stay reachable. An insertion may reuse it: `find_slot` remembers the first tombstone it passes and, if the key turns out to be absent, returns that slot instead of the empty one at the end.' },
    { t: 'example', id: 'hash-tables-open-delete', title: 'The same commands with tombstones',
      explain: 'Now `del dave` leaves a tombstone in slot 0. `get judy` probes 7, 0 (tombstone: continue), 1: found after 3 probes. `put judy 99` finds the existing `judy` and updates it. The dump shows the tombstone, and the status line counts it in the load: `load 3/8` with only 2 keys, because tombstones lengthen searches just like keys do.',
      code: OPEN_C, stdin: DELETE_IN, tryThis: ['Append `put eli 70` (home 7). Which slot does it take, and what happens to the tombstone count?'] },
    { t: 'visual', name: 'hashLab', preset: 'delete' },
    { t: 'p', text: 'Tombstones are only removed when the table is rebuilt: `table_grow` copies USED slots only. A table with many deletions therefore fills with tombstones and must be rebuilt, even if it holds few keys. (Linear probing also allows deletion without tombstones, by moving the later entries of the cluster back into the gap; it is not shown here.)' },

    /* ───────────────────────── load factor and resizing ───────────────────────── */
    { t: 'h', slug: 'load-factor-and-resizing', text: 'Load factor and resizing', id: 'hash-load-factor' },
    { t: 'p', text: 'The **load factor** is the fraction of the table in use: keys / buckets for chaining, (used slots + tombstones) / slots for probing. As it rises, chains get longer and probe sequences much longer. A table that keeps accepting keys must therefore **grow**: allocate a bigger array and **rehash** every key into it. Every key has to be placed again, because its index is `hash % cap` and `cap` has changed: copying the old array into a bigger one with `realloc` would leave keys in slots where lookups no longer search ([[calloc-realloc]]).' },
    { t: 'p', text: 'The open-addressing program grows before an insertion would push (used + tombstones) above 3/4 of the slots. `table_grow` doubles `cap`, places each USED key in the new array by probing from its new home, moves only the `char *` (the string is not copied), frees the old array and drops the tombstones.' },
    { t: 'example', id: 'hash-tables-resize', title: 'Growing from 4 to 8 to 16 slots',
      explain: 'Three keys fit in 4 slots (3/4). The fourth, `dave`, would make 4/4, so the table grows to 8 first: 3 moves, 1 new allocation, 1 free. The seventh, `grace`, would make 7/8, so it grows to 16: 6 moves. The `% 4` and `% 8` in each line are the index before the growth; the dump shows the homes in the final 16-slot table. In total: 7 keys, 9 moves, 10 allocations (3 arrays and 7 key copies), 10 frees.',
      code: OPEN_C, stdin: RESIZE_IN, tryThis: ['Start with 1 slot instead of 4. How many times does the table grow for 7 keys, and how many moves does that cost?'] },
    { t: 'visual', name: 'hashLab', preset: 'resize' },
    { t: 'sub', text: 'Amortised cost, measured', id: 'hash-amortised' },
    { t: 'p', text: 'A growth moves every key, so a single insertion can be expensive. But each doubling happens after the table has gained as many keys as it moved, so the moves add up to a constant per insertion on average. This average over a whole sequence of operations is the **amortised** cost. The program below inserts up to 100,000 keys and counts.' },
    { t: 'example', id: 'hash-tables-amortised', title: 'Moves and probes per insertion, from 10 to 100,000 keys',
      explain: 'It is the same table code with a different `main`. In every row the moves per key stay below 2: just before a doubling the table is 3/4 full, so it moves 3/4 of the old size, and the earlier doublings together moved less than that again. The number fluctuates (0.60, 1.86, 1.53, 1.23, 1.97) depending on how close the last doubling was. The allocations are one per key plus one per array, and the probes per insertion stay between 1 and 4 at any size. Compare with the linear search on the first page, whose cost per lookup grew with n.',
      code: AMORT_C },
    { t: 'p', text: 'Chained tables grow the same way, usually when the load factor passes about 1; since their entries are separate nodes, growing only relinks them into the new bucket array without copying anything (an exercise on the practice page).' },

    /* ───────────────────────── bad hash ───────────────────────── */
    { t: 'h', slug: 'bad-hash-functions', text: 'A bad hash function, measured', id: 'bad-hash-function' },
    { t: 'p', text: 'Everything so far assumed that the hash spreads keys evenly. What happens when it does not? The program below runs the chained table twice on the same keys, `id0000`, `id0001`, ... in 1,024 buckets: once with FNV-1a and once with a plausible-looking hash, the length of the key.' },
    { t: 'example', id: 'hash-tables-bad-hash', title: 'FNV-1a against strlen as a hash',
      explain: 'All the keys are 6 characters long, so the length hash sends every one of them to bucket 6: one chain of n entries, a linked list in disguise. Looking up all n keys then costs 1 + 2 + ... + n = n(n + 1)/2 compares: 125,250 for 500 keys, and four times as many each time n doubles. Each lookup is a linear search again. FNV-1a needs 614 compares for 500 keys. Its count also grows faster than n here, because the table stays at 1,024 buckets while the load factor rises to 4: one more reason to grow the table.',
      code: BADHASH_C, tryThis: ['Change the bad hash to the sum of the bytes (`h += (unsigned char)*s`). It is better than the length, but how much worse than FNV-1a?'] },
    { t: 'list', items: [
      '**Sum of the bytes**: anagrams such as `listen` and `silent` always collide, and short keys only reach small numbers.',
      '**First character only**: at most 256 different values, and real keys share prefixes (`eth0`, `eth1`, ...).',
      '**A mask on a weak hash**: `h & (n - 1)` keeps only the low bits. If those barely change between keys, many keys share buckets even with a power-of-two size.',
      '**A predictable hash on untrusted keys**: an attacker who knows the hash can send thousands of keys that collide and turn every lookup into a scan. Some language runtimes use a keyed hash with a random key for this reason; Python, for example, uses SipHash for strings (PEP 456).',
    ] },

    /* ───────────────────────── applications ───────────────────────── */
    { t: 'h', slug: 'word-counts-and-student-records', text: 'Applications: word counts and a student directory', id: 'hash-table-applications' },
    { t: 'p', text: 'The same chained table, unchanged, solves two everyday problems. In both, the table maps a string key to an `int` value; only `main` differs.' },
    { t: 'example', id: 'hash-tables-words', title: 'Counting words',
      explain: 'Each word (a run of letters, in lower case) is looked up: if it is already there, its count goes up in place through the returned pointer; otherwise it is added with count 1. 18 words need only 9 compares in total. A hash table has no order, so to print the most frequent words the program collects pointers to all entries and sorts them with [[fn:qsort]]: highest count first, ties alphabetical. The text statistics project counts words with a linear search over an array ([[project-text-stats]]); this is the improvement its "suggested improvements" list asks for.',
      code: WORDS_C, stdin: 'The cat sat on the mat. The dog sat on the log!\nA cat, a dog; the end.\n', tryThis: ['Paste a longer text. Does the number of compares grow faster than the number of words?'] },
    { t: 'example', id: 'hash-tables-students', title: 'A student directory: name to record',
      explain: 'The records stay in an ordinary array of structs ([[struct-arrays]]); the table maps each name to the record\'s index, so the data is not copied. A query costs one or two compares instead of a scan of the roll. `mallory` is not enrolled, yet her lookup still costs 1 compare, because her bucket happens to hold `erin`. The loading loop also catches duplicate names: `table_put` returns 0 when it only updated an existing key. The student records project ([[project-student-records]]) keeps its students in an array; a table like this one adds fast lookup by name.',
      code: STUDENTS_C, stdin: 'judy\nbob\nmallory\nalice\n', tryThis: ['Look up `Alice` with a capital A. Why is it not found, and where would you fix that?'] },

    /* ───────────────────────── where used ───────────────────────── */
    { t: 'h', slug: 'where-hash-tables-are-used', text: 'Where hash tables are used' },
    { t: 'uses', items: [
      { icon: 'Code', title: 'Compilers and linkers', text: 'Symbol tables map each identifier to what it names; every use of a name in the source is a lookup.' },
      { icon: 'Database', title: 'Caches and memoisation', text: 'A cache maps a request (a file name, a host name, function arguments) to a result computed earlier.' },
      { icon: 'Network', title: 'The Linux kernel', text: 'The kernel has generic hash-table helpers (`include/linux/hashtable.h`), and its neighbour tables, such as the ARP cache, are hash tables keyed by address.' },
      { icon: 'Router', title: 'Ethernet switching', text: 'A switch\'s MAC address table maps a MAC address and VLAN to a port: an exact-match lookup on every frame. The Linux bridge keeps its forwarding database in a hash table.' },
      { icon: 'BookOpen', title: 'The C library', text: 'POSIX `<search.h>` declares `hcreate`, `hsearch` and `hdestroy`, a simple hash table glibc provides.' },
      { icon: 'Layers', title: 'Sets and deduplication', text: 'A table with no values is a set: "have I seen this key before?" in a few compares, e.g. the visited set of a graph search ([[lesson:graphs]]).' },
    ] },
    { t: 'p', text: 'A hash table answers "is this exact key here?". It cannot list keys in order, find the nearest key, or find the longest matching prefix, which is what an IP routing table needs. Those questions need ordered structures such as search trees and tries ([[lesson:trees]]).' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'hash-tables-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'hash-tables-ex-tombstone-search', kind: 'fix', level: 'medium', title: 'A search that stops at tombstones',
      task: 'In this version of the probing table, `table_del` leaves tombstones correctly, but `find_slot` stops at the first slot that is not USED, tombstone or empty. Run it with the input below: after `del dave`, `judy` is reported missing although it is still stored. Fix `find_slot` so that a search continues past tombstones, and an insertion of an absent key reuses the first tombstone it passed (or else the empty slot that ended the search). The checker runs your functions on several command lists and prints only what `get` and `del` return.',
      starter: E2_STARTER, solution: OPEN_C, harness: E2_HARNESS, solutionStdin: DELETE_IN,
      tests: [
        { stdin: '8\nput alice 90\nput dave 64\nput judy 88\ndel dave\nget judy\nput judy 1\nget judy\ndel judy\nget judy\nget alice\n', fn: true, label: 'delete in the middle of a cluster' },
        { stdin: '8\nput alice 90\nput dave 64\nput judy 88\ndel alice\nget dave\nget judy\nput eli 70\nget eli\nget judy\n', fn: true, label: 'delete at the home slot' },
        { stdin: '4\nput a 1\nput b 2\nput c 3\ndel a\ndel b\nget c\nput c 30\nget c\nput d 4\nput e 5\nget c\nget e\n', fn: true, label: 'deletes, then growth' },
        { stdin: '4\nput a 1\ndel a\nput b 2\ndel b\nput c 3\ndel c\nput d 4\ndel d\nput e 5\ndel e\nget zz\nget e\n', fn: true, label: 'many deletions in a small table' },
        { stdin: '8\nput x 1\nget x\nget y\n', fn: true, label: 'no deletions' },
      ],
      hints: ['A tombstone means "a key used to be here; keys further on may have probed past it". Only an EMPTY slot proves the key is absent.', 'Keep the first tombstone in a variable (`SIZE_MAX` while there is none) and keep probing; when you reach an EMPTY slot, return the tombstone if you saw one.', 'If the test with many deletions times out, your loop never reaches an EMPTY slot: check that tombstones are still counted in `t->tombs`.'],
      explain: 'Stopping at a tombstone cuts every probe sequence that passed through the deleted slot, exactly like emptying it would. Continuing past tombstones keeps `judy` reachable; remembering the first one lets an insertion reuse it, so tombstones do not accumulate in front of live keys. Inserting at the empty slot instead would also be correct, only slower to clean up.' },
    { t: 'exercise', id: 'hash-tables-ex-grow-chain', kind: 'write', level: 'hard', title: 'Grow a chained table',
      task: '`table_put` now calls `table_grow` whenever the number of keys exceeds the number of buckets. Write `table_grow`: allocate twice as many buckets with `calloc` (add 1 to `allocs`), move every entry into its bucket in the new array (its index is `hash(key) % new size`) **without allocating or copying entries or keys**, free the old array (add 1 to `frees`), and update `buckets` and `nbuckets`. Return 0, or −1 if `calloc` fails (leaving the table unchanged). The checker verifies that every entry sits in the bucket its hash selects, that all keys are still found, and that allocations and frees balance.',
      starter: E3_STARTER, solution: E3_SOLUTION, harness: E3_HARNESS, solutionStdin: '2\nput a 1\nput b 2\nput c 3\nget c\n',
      tests: [
        { stdin: '1\nput alice 90\nput bob 72\nput carol 55\nput dave 64\nput erin 70\nput frank 50\nput grace 61\nput heidi 77\nput ivan 81\nget alice\nget ivan\nget zed\nput alice 91\nget alice\n', fn: true, label: 'from 1 bucket to 16' },
        { stdin: '4\nput a 1\nput b 2\nput c 3\nput d 4\nput e 5\ndel c\nget a\nget c\nget e\n', fn: true, label: 'one growth, then a deletion' },
        { stdin: '8\nput a 1\nget a\n', fn: true, label: 'no growth needed' },
        { stdin: '2\nput k1 1\nput k2 2\nput k3 3\nput k4 4\nput k5 5\nput k6 6\nput k7 7\nput k8 8\nput k9 9\nput k10 10\nput k11 11\nput k12 12\nput k13 13\nget k1\nget k13\n', fn: true, label: 'three growths' },
      ],
      hints: ['Walk each old chain with a saved `next` pointer: once you relink an entry, its `next` points into the new array.', 'Push each entry on the front of its new chain: `e->next = nbk[j]; nbk[j] = e;`.', 'If the checker reports an entry in the wrong bucket, compute the index with the **new** number of buckets.'],
      explain: 'Growing a chained table never copies entries: each node is unlinked from its old chain and pushed on its new one, so the only allocation is the new array. Since the table doubles whenever the load factor passes 1, chains stay short however many keys arrive, and the relinking work averages out to a constant per insertion.' },
    { t: 'exercise', id: 'hash-tables-ex-words', kind: 'write', level: 'medium', title: 'The most frequent word',
      task: 'Using the chained table, write `main`: read the input to the end, split it into words (runs of letters; anything else separates words), convert each word to lower case (keep at most 31 letters), and count each word in the table. Print `words: N` (all words), `different: N` (distinct words) and `most frequent: WORD COUNT`. If several words have the highest count, print the one that comes first alphabetically (`strcmp`). With no words at all, print `most frequent: (none)`.',
      starter: E4_STARTER, solution: E4_SOLUTION, solutionStdin: 'The cat sat on the mat.\n',
      tests: [
        { stdin: 'The cat sat on the mat. The dog sat on the log!\n', label: 'sentences' },
        { stdin: 'b a b a\n', label: 'a tie' },
        { stdin: 'zeta alpha zeta alpha beta\n', label: 'a tie, not in input order' },
        { stdin: 'Hello HELLO hello world\n', label: 'case is ignored' },
        { stdin: '', label: 'empty input' },
        { stdin: '...!? 42\n', label: 'no letters' },
      ],
      hints: ['Read with `getchar()` and build each word with `isalpha` and `tolower`; a word ends at the first non-letter or at `EOF`, so handle the last word too.', 'Count with `table_get`: if it returns an entry, increment `e->value`; otherwise `table_put(&t, word, 1)`.', 'For the answer, walk every bucket and every chain, keeping the best entry: a higher count wins, an equal count wins if its key is smaller by `strcmp`.'],
      explain: 'Counting costs a few compares per word, however long the text. Finding the maximum then needs one pass over all entries; sorting is only necessary when several words must be printed in order.' },

    { t: 'quiz', id: 'hash-tables-quiz', title: 'Hash tables: assessment', questions: [
      { q: 'What does this print?', output: true,
        code: `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

int main(void)
{
    uint32_t h = 4294967295u;          /* the largest uint32_t */
    h *= 16777619u;
    printf("%" PRIu32 "\\n", h);
    return 0;
}
`,
        options: ['72059324892970605', '4278189677', '16777619', 'Nothing defined: the multiplication overflows'], answer: 1,
        why: 'Unsigned arithmetic is done modulo 2^32, so the result is (2^32 − 1) × 16777619 mod 2^32 = 2^32 − 16777619 = 4278189677. This defined wrap-around is why hash functions use unsigned types.',
        wrong: ['That is the exact product; a `uint32_t` keeps only the low 32 bits.', '', 'That would be the result for h = 1.', 'Overflow is undefined only for signed integers; for unsigned types it wraps by definition.'] },
      { q: 'Keys are inserted with linear probing into 5 slots; a key\'s home slot is `key % 5`. What does this print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int slot[5] = { 0 };                 /* 0 means empty */
    const int key[] = { 13, 18, 4, 23 };

    for (int k = 0; k < 4; k++) {
        int i = key[k] % 5;
        while (slot[i] != 0)
            i = (i + 1) % 5;
        slot[i] = key[k];
    }
    for (int i = 0; i < 5; i++)
        printf("%d%c", slot[i], i < 4 ? ' ' : '\\n');
    return 0;
}
`,
        options: ['4 23 0 13 18', '0 0 0 13 18', '23 4 0 13 18', '4 0 23 13 18'], answer: 0,
        why: '13 takes its home 3. 18 (home 3) moves to 4. 4 (home 4) finds 4 taken and wraps to 0. 23 (home 3) probes 3, 4, 0 and lands in 1.',
        wrong: ['', 'Keys whose home is taken are not dropped: they probe onwards and wrap around.', '4 has home 4, finds it taken by 18 and wraps to 0 before 23 arrives.', '23 probes 3, 4, 0 and takes the first empty slot after those, slot 1.'] },
      { q: 'In a linear-probing table, why can `del` not simply mark the deleted slot empty?',
        options: ['Because `free` cannot be called on a key in an array', 'Because a later search stops at that empty slot and misses keys that had probed past it', 'Because the load factor would become negative', 'Because the hash of the deleted key changes'], answer: 1,
        why: 'A search ends at the first empty slot. Keys inserted after the deleted one with the same probe path sit further on; an empty slot in between hides them, and they can even be inserted a second time. A tombstone keeps the path intact.' },
      { q: 'A table uses `index = h & (n - 1)`. For which table size `n` is this wrong?',
        options: ['8', '16', '12', '1024'], answer: 2,
        why: 'The mask equals `h % n` only when n is a power of two. For 12, `n - 1` is binary 1011, so indexes 4 to 7 (and some others) can never come out, while `h % 12` uses all twelve.' },
      { q: 'A probing table with 16 slots grows when (used + tombstones + 1) × 4 > slots × 3. It is empty and only insertions of new keys follow. Which insertion makes it grow?',
        options: ['The 12th', 'The 13th', 'The 16th', 'The 17th'], answer: 1,
        why: 'Before the 13th insertion, used = 12, and (12 + 1) × 4 = 52 > 48. Up to 12 keys (3/4 of 16) fit without growing.' },
      { q: 'Every key in a chained table landed in the same bucket. How many compares does a lookup of an absent key take with n keys?',
        options: ['1', 'about log₂ n', 'n', 'n²'], answer: 2,
        why: 'The bucket\'s chain holds all n keys and a miss walks the whole chain: a linear search. Looking up all n present keys costs n(n + 1)/2 in total, which is what the strlen-hash measurement showed.' },
      { q: 'Why must growing a hash table rehash every key instead of just `realloc`ing the array to the bigger size?',
        options: ['`realloc` cannot enlarge an array of structs', 'The index of a key is `hash % size`, so after the size changes most keys belong in a different slot', 'The hash of a key depends on the time it was inserted', 'Rehashing is only needed for chained tables'], answer: 1,
        why: 'Lookups search from `hash % new_size`. A key left at its old index would be in the wrong place for every later search.' },
      { q: 'A table doubles when it is 3/4 full. Measured over 100,000 insertions, the number of key moves caused by growing is closest to:',
        options: ['about 2 per insertion at most', 'about 100,000 per insertion', 'zero: doubling avoids moves', 'it grows with the number of keys, like n²'], answer: 0,
        why: 'Each doubling moves the keys present at that moment, and the doublings form a geometric series, so the total stays below about 2 moves per insertion: the amortised cost is constant. The program on the resizing page measured 1.97 at 100,000 keys.' },
      { q: 'Which task is a hash table **not** suited for?',
        options: ['Counting how often each word occurs', 'Finding a student record by exact name', 'Listing all keys in alphabetical order without sorting', 'Checking whether a MAC address has been seen'], answer: 2,
        why: 'The hash scatters keys deliberately, so the table has no order. Sorted output needs a sort afterwards (as the word counter does with `qsort`) or an ordered structure such as a search tree.' },
    ] },
  ],
};
