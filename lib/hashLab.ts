/**
 * Hash table lab: a deterministic model of the two C programs of the hash tables lesson (separate chaining and
 * open addressing with linear probing, tombstones and doubling). The model computes the same FNV-1a hash, the same
 * bucket or slot for every key, the same compare/probe/move/allocation counts and the same printed text as the C.
 * tests/unit/hashLab.test.cjs compiles CHAIN_C and OPEN_C with gcc and compares their output with programOutput()
 * on many operation lists.
 */

export const CHAIN_C = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct entry {
    char *key;                 /* owned copy of the key */
    int value;
    struct entry *next;        /* next entry in the same bucket */
};

struct table {
    struct entry **buckets;    /* nbuckets chain heads */
    size_t nbuckets;
    size_t count;
};

static unsigned long compares, allocs, frees;   /* work counters */

/* FNV-1a, 32 bits: unsigned arithmetic wraps modulo 2^32 by definition. */
uint32_t hash(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 16777619u;
    }
    return h;
}

int table_init(struct table *t, size_t nbuckets)
{
    t->buckets = calloc(nbuckets, sizeof *t->buckets);
    if (t->buckets == NULL)
        return -1;
    allocs++;
    t->nbuckets = nbuckets;
    t->count = 0;
    return 0;
}

/* The entry holding key, or NULL. */
struct entry *table_get(const struct table *t, const char *key)
{
    size_t i = hash(key) % t->nbuckets;
    for (struct entry *e = t->buckets[i]; e != NULL; e = e->next) {
        compares++;
        if (strcmp(e->key, key) == 0)
            return e;
    }
    return NULL;
}

/* Adds key, or updates its value. 1 = added, 0 = updated, -1 = no memory. */
int table_put(struct table *t, const char *key, int value)
{
    struct entry *e = table_get(t, key);
    if (e != NULL) {
        e->value = value;
        return 0;
    }
    size_t len = strlen(key) + 1;
    e = malloc(sizeof *e);
    if (e == NULL)
        return -1;
    e->key = malloc(len);
    if (e->key == NULL) {
        free(e);
        return -1;
    }
    allocs += 2;
    memcpy(e->key, key, len);
    e->value = value;
    size_t i = hash(key) % t->nbuckets;
    e->next = t->buckets[i];             /* push on the front of the chain */
    t->buckets[i] = e;
    t->count++;
    return 1;
}

/* Removes key. 1 = removed, 0 = it was not there. */
int table_del(struct table *t, const char *key)
{
    struct entry **link = &t->buckets[hash(key) % t->nbuckets];
    for (; *link != NULL; link = &(*link)->next) {
        compares++;
        if (strcmp((*link)->key, key) == 0) {
            struct entry *e = *link;
            *link = e->next;             /* unlink it from the chain */
            free(e->key);
            free(e);
            frees += 2;
            t->count--;
            return 1;
        }
    }
    return 0;
}

void table_free(struct table *t)
{
    for (size_t i = 0; i < t->nbuckets; i++) {
        struct entry *e = t->buckets[i];
        while (e != NULL) {
            struct entry *next = e->next;    /* read it before freeing e */
            free(e->key);
            free(e);
            frees += 2;
            e = next;
        }
    }
    free(t->buckets);
    frees++;
    t->buckets = NULL;
    t->count = t->nbuckets = 0;
}

void table_dump(const struct table *t)
{
    for (size_t i = 0; i < t->nbuckets; i++) {
        printf("  [%zu]", i);
        for (struct entry *e = t->buckets[i]; e != NULL; e = e->next)
            printf(" -> %s=%d", e->key, e->value);
        printf("\\n");
    }
    printf("count %zu, load %zu/%zu, compares %lu, allocs %lu\\n",
           t->count, t->count, t->nbuckets, compares, allocs);
}

int main(void)
{
    char line[128], op[8], key[32];
    size_t n;
    int value;
    struct table t;

    if (fgets(line, sizeof line, stdin) == NULL
        || sscanf(line, "%zu", &n) != 1 || n == 0 || table_init(&t, n) != 0)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL) {
        int k = sscanf(line, "%7s %31s %d", op, key, &value);
        if (k < 2)
            continue;
        uint32_t h = hash(key);
        unsigned long before = compares;
        printf("%s %s: hash %" PRIu32 " %% %zu = %zu", op, key, h,
               t.nbuckets, (size_t)(h % t.nbuckets));
        if (strcmp(op, "put") == 0 && k == 3) {
            int r = table_put(&t, key, value);
            printf(", %s", r == 1 ? "added" : r == 0 ? "updated" : "no memory");
        } else if (strcmp(op, "get") == 0) {
            struct entry *e = table_get(&t, key);
            if (e != NULL)
                printf(", found %d", e->value);
            else
                printf(", not found");
        } else if (strcmp(op, "del") == 0) {
            printf(", %s", table_del(&t, key) ? "deleted" : "not found");
        } else {
            printf(", unknown operation");
        }
        printf(", compares %lu\\n", compares - before);
    }
    table_dump(&t);
    table_free(&t);
    printf("after table_free: allocs %lu, frees %lu\\n", allocs, frees);
    return 0;
}
`;

export const OPEN_C = `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { EMPTY, USED, DELETED };           /* calloc gives EMPTY (0) */

struct slot {
    char *key;                           /* owned copy, NULL unless USED */
    int value;
    int state;
};

struct table {
    struct slot *slots;
    size_t cap;                          /* number of slots */
    size_t used;                         /* USED slots */
    size_t tombs;                        /* DELETED slots */
};

static unsigned long probes, moves, allocs, frees;   /* work counters */

/* FNV-1a, 32 bits: unsigned arithmetic wraps modulo 2^32 by definition. */
uint32_t hash(const char *s)
{
    uint32_t h = 2166136261u;
    for (; *s; s++) {
        h ^= (unsigned char)*s;
        h *= 16777619u;
    }
    return h;
}

int table_init(struct table *t, size_t cap)
{
    t->slots = calloc(cap, sizeof *t->slots);
    if (t->slots == NULL)
        return -1;
    allocs++;
    t->cap = cap;
    t->used = t->tombs = 0;
    return 0;
}

/* Linear probing from the home slot. Sets *found and returns the slot that
   holds key, or else where key would go: the first tombstone passed, or the
   empty slot that ended the search. Needs at least one EMPTY slot. */
size_t find_slot(const struct table *t, const char *key, int *found)
{
    size_t i = hash(key) % t->cap, tomb = SIZE_MAX;
    for (;;) {
        const struct slot *s = &t->slots[i];
        probes++;
        if (s->state == EMPTY) {
            *found = 0;
            return tomb != SIZE_MAX ? tomb : i;
        }
        if (s->state == DELETED) {
            if (tomb == SIZE_MAX)
                tomb = i;                /* reusable, but keep looking */
        } else if (strcmp(s->key, key) == 0) {
            *found = 1;
            return i;
        }
        i = (i + 1) % t->cap;            /* wrap around at the end */
    }
}

/* Rehashes every key into a table twice as big; tombstones are dropped. */
int table_grow(struct table *t)
{
    size_t ncap = t->cap * 2;
    struct slot *ns = calloc(ncap, sizeof *ns);
    if (ns == NULL)
        return -1;
    allocs++;
    for (size_t i = 0; i < t->cap; i++) {
        if (t->slots[i].state != USED)
            continue;
        size_t j = hash(t->slots[i].key) % ncap;
        while (ns[j].state != EMPTY)
            j = (j + 1) % ncap;
        ns[j] = t->slots[i];             /* moves the key pointer, no copy */
        moves++;
    }
    free(t->slots);
    frees++;
    t->slots = ns;
    t->cap = ncap;
    t->tombs = 0;
    return 0;
}

/* 1 = added, 0 = updated, -1 = no memory. Keeps (used + tombs) / cap
   at most 3/4, so an EMPTY slot always ends a search. */
int table_put(struct table *t, const char *key, int value)
{
    int found;
    size_t i = find_slot(t, key, &found);
    if (found) {
        t->slots[i].value = value;
        return 0;
    }
    if ((t->used + t->tombs + 1) * 4 > t->cap * 3) {
        if (table_grow(t) != 0)
            return -1;
        i = find_slot(t, key, &found);
    }
    size_t len = strlen(key) + 1;
    char *copy = malloc(len);
    if (copy == NULL)
        return -1;
    allocs++;
    memcpy(copy, key, len);
    if (t->slots[i].state == DELETED)
        t->tombs--;                      /* a tombstone is reused */
    t->slots[i] = (struct slot){ copy, value, USED };
    t->used++;
    return 1;
}

int *table_get(const struct table *t, const char *key)
{
    int found;
    size_t i = find_slot(t, key, &found);
    return found ? &t->slots[i].value : NULL;
}

/* Leaves a tombstone: an EMPTY slot here would end later searches early. */
int table_del(struct table *t, const char *key)
{
    int found;
    size_t i = find_slot(t, key, &found);
    if (!found)
        return 0;
    free(t->slots[i].key);
    frees++;
    t->slots[i] = (struct slot){ NULL, 0, DELETED };
    t->used--;
    t->tombs++;
    return 1;
}

void table_free(struct table *t)
{
    for (size_t i = 0; i < t->cap; i++)
        if (t->slots[i].state == USED) {
            free(t->slots[i].key);
            frees++;
        }
    free(t->slots);
    frees++;
    t->slots = NULL;
    t->cap = t->used = t->tombs = 0;
}

void table_dump(const struct table *t)
{
    for (size_t i = 0; i < t->cap; i++) {
        const struct slot *s = &t->slots[i];
        if (s->state == USED)
            printf("  [%zu] %s=%d (home %zu)\\n", i, s->key, s->value,
                   (size_t)(hash(s->key) % t->cap));
        else
            printf("  [%zu] %s\\n", i, s->state == EMPTY ? "-" : "tombstone");
    }
    printf("used %zu, tombstones %zu, load %zu/%zu, probes %lu, moves %lu,"
           " allocs %lu\\n", t->used, t->tombs, t->used + t->tombs, t->cap,
           probes, moves, allocs);
}

int main(void)
{
    char line[128], op[8], key[32];
    size_t n;
    int value;
    struct table t;

    if (fgets(line, sizeof line, stdin) == NULL
        || sscanf(line, "%zu", &n) != 1 || n == 0 || table_init(&t, n) != 0)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL) {
        int k = sscanf(line, "%7s %31s %d", op, key, &value);
        if (k < 2)
            continue;
        uint32_t h = hash(key);
        unsigned long before = probes;
        printf("%s %s: hash %" PRIu32 " %% %zu = %zu", op, key, h,
               t.cap, (size_t)(h % t.cap));
        if (strcmp(op, "put") == 0 && k == 3) {
            size_t cap = t.cap;
            int r = table_put(&t, key, value);
            if (t.cap != cap)
                printf(", grow %zu -> %zu", cap, t.cap);
            printf(", %s", r == 1 ? "added" : r == 0 ? "updated" : "no memory");
        } else if (strcmp(op, "get") == 0) {
            int *v = table_get(&t, key);
            if (v != NULL)
                printf(", found %d", *v);
            else
                printf(", not found");
        } else if (strcmp(op, "del") == 0) {
            printf(", %s", table_del(&t, key) ? "deleted" : "not found");
        } else {
            printf(", unknown operation");
        }
        printf(", probes %lu\\n", probes - before);
    }
    table_dump(&t);
    table_free(&t);
    printf("after table_free: allocs %lu, frees %lu\\n", allocs, frees);
    return 0;
}
`;

export type Mode = 'chain' | 'open';
export type Op = { op: 'put' | 'get' | 'del'; key: string; value: number };
export type Entry = { key: string; value: number };
export type Slot = { state: 'empty' | 'used' | 'deleted'; key: string; value: number };
export type Counters = { compares: number; probes: number; moves: number; allocs: number; frees: number };
export type View =
  | { kind: 'chain'; buckets: Entry[][]; count: number }
  | { kind: 'open'; slots: Slot[]; used: number; tombs: number; old?: Slot[] };
export type Focus = { bucket?: number; entry?: number; slot?: number; probes?: number[]; oldSlot?: number };
export type Step = {
  line: number;            // 0-based line of the program's code
  note: string;
  op: number;              // index into the operation list; -1 for the end of the program
  view: View;
  c: Counters;
  out: string;             // everything printed so far
  focus: Focus;
  hash?: { key: string; h: number; n: number; idx: number };
};

export const MAX_OPS = 40;
export const MAX_SIZE = 64;

export type Preset = { id: string; title: string; mode: Mode; size: number; ops: string; about: string };
export const PRESETS: Preset[] = [
  { id: 'chain', title: 'Separate chaining', mode: 'chain', size: 8,
    ops: 'put alice 90, put bob 72, put dave 64, put judy 88, get alice, put bob 75, del dave, get dave, del zed',
    about: 'alice, dave and judy all hash to bucket 7, so they share one chain.' },
  { id: 'open', title: 'Linear probing', mode: 'open', size: 8,
    ops: 'put alice 90, put bob 72, put dave 64, put judy 88, get judy, get zed',
    about: 'alice, dave and judy all have home slot 7: each later one probes past the earlier ones, wrapping to slot 0.' },
  { id: 'delete', title: 'Deletion with tombstones', mode: 'open', size: 8,
    ops: 'put alice 90, put dave 64, put judy 88, del dave, get judy, put eli 70, get judy',
    about: 'Deleting dave leaves a tombstone, so the search for judy still walks past slot 0; eli then reuses it.' },
  { id: 'resize', title: 'Load factor and resizing', mode: 'open', size: 4,
    ops: 'put alice 90, put bob 72, put carol 55, put dave 64, put erin 70, put frank 50, put grace 61',
    about: 'The table keeps (used + tombstones) at most 3/4 of the slots: it doubles from 4 to 8, then to 16, rehashing every key.' },
];

/** FNV-1a, 32 bits, over the bytes of an ASCII key: exactly the C hash(). */
export function fnv1a(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const KEY_RE = /^[A-Za-z0-9_.:\-]{1,31}$/;

/** "put alice 90, get alice, del alice" (commas or new lines between operations). */
export function parseOps(text: string): { ops: Op[] } | { error: string } {
  const parts = text.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  if (parts.length > MAX_OPS) return { error: `At most ${MAX_OPS} operations.` };
  const ops: Op[] = [];
  for (const p of parts) {
    const w = p.split(/\s+/);
    const op = w[0];
    if (op !== 'put' && op !== 'get' && op !== 'del') return { error: `"${p}": start each operation with put, get or del.` };
    if (w.length !== (op === 'put' ? 3 : 2)) return { error: op === 'put' ? `"${p}": write put KEY VALUE, e.g. put alice 90.` : `"${p}": write ${op} KEY, e.g. ${op} alice.` };
    if (!KEY_RE.test(w[1])) return { error: `"${w[1]}": a key is 1 to 31 letters, digits or _ . : -` };
    let value = 0;
    if (op === 'put') {
      if (!/^-?\d{1,6}$/.test(w[2])) return { error: `"${w[2]}": the value must be a whole number from -999999 to 999999.` };
      value = Number(w[2]);
    }
    ops.push({ op, key: w[1], value });
  }
  return { ops };
}

export function parseSize(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= MAX_SIZE ? n : null;
}

/** The program's stdin for a size and an operation list. */
export function stdinFor(size: number, ops: Op[]): string {
  return `${size}\n` + ops.map(o => (o.op === 'put' ? `put ${o.key} ${o.value}` : `${o.op} ${o.key}`) + '\n').join('');
}

/** 0-based index of the first line containing `text`, searching from the line containing `from` (if given). */
function lineOf(code: string, text: string, from?: string): number {
  const lines = code.split('\n');
  const start = from ? lines.findIndex(l => l.includes(from)) : 0;
  const i = lines.findIndex((l, k) => k >= start && l.includes(text));
  if (start < 0 || i < 0) throw new Error(`hashLab: no line "${text}"`);
  return i;
}

const L = {
  chain: {
    hashGet: lineOf(CHAIN_C, 'size_t i = hash(key) % t->nbuckets;', 'struct entry *table_get('),
    cmpGet: lineOf(CHAIN_C, 'if (strcmp(e->key, key) == 0)', 'struct entry *table_get('),
    retGet: lineOf(CHAIN_C, 'return e;', 'struct entry *table_get('),
    nullGet: lineOf(CHAIN_C, 'return NULL;', 'struct entry *table_get('),
    update: lineOf(CHAIN_C, 'e->value = value;', 'int table_put('),
    push: lineOf(CHAIN_C, 't->buckets[i] = e;'),
    hashDel: lineOf(CHAIN_C, 'struct entry **link = &t->buckets'),
    cmpDel: lineOf(CHAIN_C, 'if (strcmp((*link)->key, key) == 0)'),
    unlink: lineOf(CHAIN_C, '*link = e->next;'),
    missDel: lineOf(CHAIN_C, 'return 0;', 'int table_del('),
    init: lineOf(CHAIN_C, 'table_init(&t, n)'),
    dump: lineOf(CHAIN_C, 'table_dump(&t);', 'int main('),
    free: lineOf(CHAIN_C, 'table_free(&t);', 'int main('),
  },
  open: {
    home: lineOf(OPEN_C, 'size_t i = hash(key) % t->cap, tomb = SIZE_MAX;'),
    empty: lineOf(OPEN_C, 'if (s->state == EMPTY) {'),
    tomb: lineOf(OPEN_C, 'if (s->state == DELETED) {'),
    cmp: lineOf(OPEN_C, '} else if (strcmp(s->key, key) == 0) {'),
    check: lineOf(OPEN_C, 'if ((t->used + t->tombs + 1) * 4 > t->cap * 3) {'),
    move: lineOf(OPEN_C, 'ns[j] = t->slots[i];'),
    swap: lineOf(OPEN_C, 't->slots = ns;'),
    update: lineOf(OPEN_C, 't->slots[i].value = value;', 'int table_put('),
    store: lineOf(OPEN_C, 't->slots[i] = (struct slot){ copy, value, USED };'),
    getRet: lineOf(OPEN_C, 'return found ? &t->slots[i].value : NULL;'),
    tombstone: lineOf(OPEN_C, 't->slots[i] = (struct slot){ NULL, 0, DELETED };'),
    missDel: lineOf(OPEN_C, 'return 0;', 'int table_del('),
    init: lineOf(OPEN_C, 'table_init(&t, n)'),
    dump: lineOf(OPEN_C, 'table_dump(&t);', 'int main('),
    free: lineOf(OPEN_C, 'table_free(&t);', 'int main('),
  },
};

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** The chaining program, step by step. */
function runChain(size: number, ops: Op[]): Step[] {
  const buckets: Entry[][] = Array.from({ length: size }, () => []);
  let count = 0;
  const c: Counters = { compares: 0, probes: 0, moves: 0, allocs: 1, frees: 0 };
  let out = '';
  const steps: Step[] = [];
  const push = (line: number, note: string, op: number, focus: Focus = {}, hash?: Step['hash']) =>
    steps.push({ line, note, op, view: { kind: 'chain', buckets: buckets.map(b => b.map(e => ({ ...e }))), count }, c: { ...c }, out, focus, hash });

  push(L.chain.init, `\`table_init\` allocates an array of ${size} chain heads with \`calloc\`: every bucket starts as a NULL (empty) chain. 1 allocation so far.`, -1);
  ops.forEach((o, k) => {
    const h = fnv1a(o.key), i = h % size, hinfo = { key: o.key, h, n: size, idx: i };
    const before = c.compares;
    out += `${o.op} ${o.key}: hash ${h} % ${size} = ${i}`;
    const chain = buckets[i];
    const hashNote = `hash("${o.key}") = ${h}, and ${h} % ${size} = ${i}: the key can only be in bucket ${i}` +
      (chain.length ? `, whose chain holds ${plural(chain.length, 'entry')}.` : ', which is empty.');
    const end = (s: string) => { out += `, ${s}, compares ${c.compares - before}\n`; };
    // the search (table_get or the loop of table_del)
    let found = -1;
    push(o.op === 'del' ? L.chain.hashDel : L.chain.hashGet, (o.op === 'put' ? '`table_put` first calls `table_get`. ' : '') + hashNote, k, { bucket: i }, hinfo);
    for (let j = 0; j < chain.length; j++) {
      c.compares++;
      const eq = chain[j].key === o.key;
      push(o.op === 'del' ? L.chain.cmpDel : L.chain.cmpGet, `Compare ${plural(c.compares - before, 'time')}: "${chain[j].key}" ${eq ? 'equals' : 'is not'} "${o.key}"${eq ? '.' : ', so follow `next`.'}`, k, { bucket: i, entry: j });
      if (eq) { found = j; break; }
    }
    if (o.op === 'get') {
      if (found >= 0) { end(`found ${chain[found].value}`); push(L.chain.retGet, `Found: the value is ${chain[found].value}.`, k, { bucket: i, entry: found }); }
      else { end('not found'); push(L.chain.nullGet, `The chain ended (NULL) without a match: "${o.key}" is not in the table.`, k, { bucket: i }); }
    } else if (o.op === 'put') {
      if (found >= 0) {
        const old = chain[found].value;
        chain[found].value = o.value;
        end('updated');
        push(L.chain.update, `"${o.key}" is already there: its value changes from ${old} to ${o.value}. No allocation, no second copy of the key.`, k, { bucket: i, entry: found });
      } else {
        chain.unshift({ key: o.key, value: o.value });
        count++; c.allocs += 2;
        end('added');
        push(L.chain.push, `Not found, so add it: one \`malloc\` for the entry and one for the key copy, then push the entry on the front of bucket ${i} (O(1), no walk to the end).`, k, { bucket: i, entry: 0 });
      }
    } else {
      if (found >= 0) {
        chain.splice(found, 1);
        count--; c.frees += 2;
        end('deleted');
        push(L.chain.unlink, `Unlink it: the pointer that led to "${o.key}" now points to the entry after it. Then free the key and the entry (2 frees).`, k, { bucket: i });
      } else {
        end('not found');
        push(L.chain.missDel, `The chain ended without a match: nothing to delete, nothing freed.`, k, { bucket: i });
      }
    }
  });
  out += buckets.map((b, i) => `  [${i}]` + b.map(e => ` -> ${e.key}=${e.value}`).join('') + '\n').join('');
  out += `count ${count}, load ${count}/${size}, compares ${c.compares}, allocs ${c.allocs}\n`;
  const longest = Math.max(...buckets.map(b => b.length));
  push(L.chain.dump, `\`table_dump\` prints every bucket. ${count} keys in ${size} buckets (load factor ${count}/${size}); the longest chain has ${plural(longest, 'entry')}, the most compares any lookup can need.`, -1);
  c.frees += 2 * count + 1;
  for (const b of buckets) b.length = 0;
  count = 0;
  out += `after table_free: allocs ${c.allocs}, frees ${c.frees}\n`;
  push(L.chain.free, `\`table_free\` walks every chain, frees each key and entry (reading \`next\` first), then the bucket array: ${c.frees} frees for ${c.allocs} allocations, so nothing leaks.`, -1);
  return steps;
}

/** The open addressing program, step by step. */
function runOpen(size: number, ops: Op[]): Step[] {
  let slots: Slot[] = Array.from({ length: size }, () => ({ state: 'empty' as const, key: '', value: 0 }));
  let used = 0, tombs = 0;
  let old: Slot[] | undefined;
  const c: Counters = { compares: 0, probes: 0, moves: 0, allocs: 1, frees: 0 };
  let out = '';
  const steps: Step[] = [];
  const copy = (s: Slot[]) => s.map(x => ({ ...x }));
  const push = (line: number, note: string, op: number, focus: Focus = {}, hash?: Step['hash']) =>
    steps.push({ line, note, op, view: { kind: 'open', slots: copy(slots), used, tombs, old: old && copy(old) }, c: { ...c }, out, focus, hash });

  /** find_slot, one step per probe. */
  const find = (key: string, op: number): { i: number; found: boolean } => {
    const cap = slots.length, h = fnv1a(key);
    let i = h % cap, tomb = -1;
    const seq: number[] = [];
    push(L.open.home, `\`find_slot\`: hash("${key}") = ${h}, and ${h} % ${cap} = ${i}. Slot ${i} is the home slot, where the search starts.`, op, { slot: i, probes: [] }, { key, h, n: cap, idx: i });
    for (;;) {
      const s = slots[i];
      c.probes++;
      seq.push(i);
      const nth = `Probe ${seq.length}, slot ${i}`;
      if (s.state === 'empty') {
        const at = tomb >= 0 ? tomb : i;
        push(L.open.empty, `${nth}: empty. "${key}" cannot be further on, so it is not in the table` +
          (tomb >= 0 ? `; it would go in the first tombstone passed, slot ${tomb}.` : `; it would go here.`), op, { slot: i, probes: [...seq] });
        return { i: at, found: false };
      }
      if (s.state === 'deleted') {
        push(L.open.tomb, `${nth}: a tombstone. Something was deleted here, so keys further on may still exist: keep probing` +
          (tomb < 0 ? `, and remember slot ${i} as the place to insert.` : '.'), op, { slot: i, probes: [...seq] });
        if (tomb < 0) tomb = i;
      } else if (s.key === key) {
        push(L.open.cmp, `${nth}: holds "${s.key}", the key we want.`, op, { slot: i, probes: [...seq] });
        return { i, found: true };
      } else {
        push(L.open.cmp, `${nth}: holds "${s.key}", not "${key}": try the next slot${i + 1 === cap ? ', wrapping around to slot 0' : ''}.`, op, { slot: i, probes: [...seq] });
      }
      i = (i + 1) % cap;
    }
  };

  push(L.open.init, `\`table_init\` allocates ${size} slots with \`calloc\`: all zero, so every slot is EMPTY. 1 allocation so far.`, -1);
  ops.forEach((o, k) => {
    const h = fnv1a(o.key);
    const before = c.probes;
    out += `${o.op} ${o.key}: hash ${h} % ${slots.length} = ${h % slots.length}`;
    const end = (s: string) => { out += `, ${s}, probes ${c.probes - before}\n`; };
    let r = find(o.key, k);
    if (o.op === 'get') {
      end(r.found ? `found ${slots[r.i].value}` : 'not found');
      push(L.open.getRet, r.found ? `Found after ${plural(c.probes - before, 'probe')}: the value is ${slots[r.i].value}.` : `Not found, after ${plural(c.probes - before, 'probe')}.`, k, { slot: r.found ? r.i : undefined });
    } else if (o.op === 'del') {
      if (r.found) {
        slots[r.i] = { state: 'deleted', key: '', value: 0 };
        used--; tombs++; c.frees++;
        end('deleted');
        push(L.open.tombstone, `Free the key copy and mark slot ${r.i} as a tombstone, not empty: a search that passes here must keep going.`, k, { slot: r.i });
      } else {
        end('not found');
        push(L.open.missDel, 'Not in the table: nothing to delete.', k);
      }
    } else if (r.found) {
      const was = slots[r.i].value;
      slots[r.i].value = o.value;
      end('updated');
      push(L.open.update, `"${o.key}" is already in slot ${r.i}: its value changes from ${was} to ${o.value}. No allocation.`, k, { slot: r.i });
    } else {
      const cap = slots.length;
      if ((used + tombs + 1) * 4 > cap * 3) {
        push(L.open.check, `Adding a key would make (used + tombstones) = ${used + tombs + 1} of ${cap} slots, more than 3/4. Grow first.`, k);
        out += `, grow ${cap} -> ${cap * 2}`;
        old = slots;
        slots = Array.from({ length: cap * 2 }, () => ({ state: 'empty' as const, key: '', value: 0 }));
        c.allocs++;
        old.forEach((s, oi) => {
          if (s.state !== 'used') return;
          let j = fnv1a(s.key) % slots.length;
          const home = j;
          while (slots[j].state !== 'empty') j = (j + 1) % slots.length;
          slots[j] = { ...s };
          c.moves++;
          push(L.open.move, `Rehash "${s.key}": ${fnv1a(s.key)} % ${slots.length} = ${home}` + (j !== home ? `, taken, so slot ${j}.` : `, so slot ${j}.`) +
            ` Only the key pointer moves; the string is not copied.`, k, { slot: j, oldSlot: oi });
        });
        old = undefined;
        c.frees++;
        tombs = 0;
        push(L.open.swap, `The old array is freed and the new one, ${slots.length} slots, takes its place. ${plural(c.moves, 'move')} so far in total. Tombstones are gone: only USED slots were copied.`, k);
        r = find(o.key, k);
      }
      if (slots[r.i].state === 'deleted') tombs--;
      slots[r.i] = { state: 'used', key: o.key, value: o.value };
      used++; c.allocs++;
      end('added');
      push(L.open.store, `Store "${o.key}" in slot ${r.i} with a \`malloc\`ed copy of the key.` + (r.i !== fnv1a(o.key) % slots.length ? ` It is ${plural((r.i - fnv1a(o.key) % slots.length + slots.length) % slots.length, 'slot')} past its home.` : ''), k, { slot: r.i });
    }
  });
  const cap = slots.length;
  out += slots.map((s, i) => s.state === 'used' ? `  [${i}] ${s.key}=${s.value} (home ${fnv1a(s.key) % cap})\n` : `  [${i}] ${s.state === 'empty' ? '-' : 'tombstone'}\n`).join('');
  out += `used ${used}, tombstones ${tombs}, load ${used + tombs}/${cap}, probes ${c.probes}, moves ${c.moves}, allocs ${c.allocs}\n`;
  push(L.open.dump, `\`table_dump\` prints every slot. ${used} keys and ${plural(tombs, 'tombstone')} in ${cap} slots; ${c.probes} probes in total.`, -1);
  c.frees += used + 1;
  slots = slots.map(() => ({ state: 'empty' as const, key: '', value: 0 }));
  used = tombs = 0;
  out += `after table_free: allocs ${c.allocs}, frees ${c.frees}\n`;
  push(L.open.free, `\`table_free\` frees every stored key, then the slot array: ${c.frees} frees for ${c.allocs} allocations.`, -1);
  return steps;
}

export function run(mode: Mode, size: number, ops: Op[]): Step[] {
  return mode === 'chain' ? runChain(size, ops) : runOpen(size, ops);
}

/** Exactly what the C program prints for this input. */
export function programOutput(mode: Mode, size: number, ops: Op[]): string {
  const s = run(mode, size, ops);
  return s[s.length - 1].out;
}
