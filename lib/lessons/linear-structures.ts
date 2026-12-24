import type { Lesson } from '../lessons';
import { fullSource } from '../listLab';

/*
 * Linear structures built from scratch: vector, singly, doubly and circular lists, stacks, queues, ring buffers and
 * deques. Every structure page has one program that reads commands (`push 3`, `pop`, …) from stdin; the listLab visual
 * (lib/listLab.ts) shows the functions of exactly that program and models it step by step, and
 * tests/unit/listLab.test.cjs checks the model against the real program. Costs are measured with counters printed by
 * the programs, never with timings.
 */

const C_FRONT = `#include <stdio.h>
#include <stdlib.h>

static void fill(int *t, int n)
{
    for (int i = 0; i < n; i++)
        t[i] = 1000 + i;                /* ticket numbers in arrival order */
}

/* Serves n tickets from the front of an array in two ways, counting the
   elements moved. Both serve the same tickets: the sums agree. */
int main(void)
{
    const int sizes[] = { 10, 100, 1000, 10000 };

    printf("tickets  moves: shift left  moves: head index  same order?\\n");
    for (int s = 0; s < 4; s++) {
        int n = sizes[s];
        int *t = malloc((size_t)n * sizeof *t);
        if (t == NULL)
            return 1;

        /* Way 1: serve t[0], then move everyone else one place left. */
        long shifted = 0, sum1 = 0;
        fill(t, n);
        for (int count = n; count > 0; count--) {
            sum1 = sum1 * 31 % 1000003 + t[0];
            for (int i = 1; i < count; i++) {
                t[i - 1] = t[i];
                shifted++;
            }
        }

        /* Way 2: keep the index of the front; serving moves the index. */
        long sum2 = 0;
        fill(t, n);
        for (int head = 0; head < n; head++)
            sum2 = sum2 * 31 % 1000003 + t[head];

        printf("%7d  %17ld  %17d  %s\\n", n, shifted, 0,
               sum1 == sum2 ? "yes" : "no");
        free(t);
    }
    return 0;
}
`;
const C_GROWTH = `#include <stdio.h>
#include <stdlib.h>

/* Pushes n values into a vector whose capacity grows by \`grow\`
   (grow == 0 means: double it). Counts the realloc calls and the
   elements realloc may have to copy: all of them, every time it moves. */
static int fill(int n, int grow, long *reallocs, long *copies)
{
    int *data = NULL;
    size_t size = 0, cap = 0;
    *reallocs = *copies = 0;
    for (int i = 0; i < n; i++) {
        if (size == cap) {
            size_t new_cap = grow ? cap + (size_t)grow : (cap ? 2 * cap : 1);
            int *p = realloc(data, new_cap * sizeof *p);
            if (p == NULL) {
                free(data);
                return -1;
            }
            (*reallocs)++;
            *copies += (long)size;      /* the worst case: a move */
            data = p;
            cap = new_cap;
        }
        data[size++] = i;
    }
    free(data);
    return 0;
}

int main(void)
{
    const int sizes[] = { 10, 1000, 10000 };
    printf("%6s  %-12s %9s %12s %14s\\n", "n", "growth", "reallocs",
           "copies (max)", "copies per push");
    for (int s = 0; s < 3; s++) {
        const int grow[] = { 1, 16, 0 };
        const char *name[] = { "+1", "+16", "doubling" };
        for (int g = 0; g < 3; g++) {
            long r, c;
            if (fill(sizes[s], grow[g], &r, &c) != 0)
                return 1;
            printf("%6d  %-12s %9ld %12ld %14.2f\\n", sizes[s], name[g], r, c,
                   (double)c / sizes[s]);
        }
    }
    return 0;
}
`;
const C_REALLOC_FAIL = `#include <stdio.h>
#include <stdlib.h>

/* A pretend heap that refuses any block larger than 64 bytes, so the
   failure path runs every time (a real realloc rarely fails). */
static void *limited_realloc(void *p, size_t bytes)
{
    if (bytes > 64)
        return NULL;
    return realloc(p, bytes);
}

struct vec {
    int *data;
    size_t size, cap;
};

static int vec_push(struct vec *v, int x)
{
    if (v->size == v->cap) {
        size_t new_cap = v->cap ? 2 * v->cap : 1;
        int *p = limited_realloc(v->data, new_cap * sizeof *p);
        if (p == NULL)
            return -1;      /* v->data still holds every old value */
        v->data = p;
        v->cap = new_cap;
    }
    v->data[v->size++] = x;
    return 0;
}

int main(void)
{
    struct vec v = { NULL, 0, 0 };
    for (int x = 1; x <= 20; x++) {
        if (vec_push(&v, x) != 0) {
            printf("push %d failed: the block of %zu ints is full and "
                   "may not grow\\n", x, v.cap);
            break;
        }
    }
    long sum = 0;
    for (size_t i = 0; i < v.size; i++)
        sum += v.data[i];
    printf("kept %zu values (sum %ld), last %d\\n", v.size, sum,
           v.data[v.size - 1]);
    free(v.data);
    return 0;
}
`;
const C_CIRCLE_STOP = `#include <stdio.h>

struct node {
    int value;
    struct node *next;
};

int main(void)
{
    /* A ring of three nodes; no malloc needed to show the loops. */
    struct node c = { 30, NULL }, b = { 20, &c }, a = { 10, &b };
    c.next = &a;                        /* the last points to the first */
    const struct node *first = &a;
    const struct node *n;

    printf("while, stop at first:   ");
    n = first;
    while (n != first) {                /* false at once: prints nothing */
        printf("%d ", n->value);
        n = n->next;
    }
    printf("\\n");

    printf("do-while:               ");
    n = first;
    do {                                /* the body runs before the test */
        printf("%d ", n->value);
        n = n->next;
    } while (n != first);
    printf("\\n");

    printf("for, counting 7 visits: ");
    n = first;
    for (int i = 0; i < 7; i++, n = n->next)    /* no end: it goes round */
        printf("%d ", n->value);
    printf("\\n");
    return 0;
}
`;
const C_LIST_STACK = `#include <stdio.h>
#include <stdlib.h>

/* A stack made of nodes: push and pop work at the head, so both are
   O(1), and it only fills up when malloc fails. */
struct snode {
    int value;
    struct snode *below;
};

static long mallocs, frees;

static int push(struct snode **top, int x)
{
    struct snode *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;                      /* the only "overflow" left */
    mallocs++;
    n->value = x;
    n->below = *top;
    *top = n;
    return 0;
}

static int pop(struct snode **top, int *out)
{
    struct snode *n = *top;
    if (n == NULL)
        return -1;                      /* underflow */
    *out = n->value;
    *top = n->below;
    free(n);
    frees++;
    return 0;
}

int main(void)
{
    struct snode *top = NULL;
    int x;

    while (scanf("%d", &x) == 1)        /* push everything read */
        if (push(&top, x) != 0)
            return 1;
    printf("popped:");
    while (pop(&top, &x) == 0)          /* pop until underflow */
        printf(" %d", x);
    printf("\\nmallocs %ld, frees %ld\\n", mallocs, frees);
    return 0;
}
`;
const C_BRACKETS = `#include <stdio.h>
#include <string.h>

#define MAX_DEPTH 64

/* Checks (), [] and {} in one line. Every opener is pushed; every closer
   must match the opener on top. Prints "ok" or the first problem. */
static void check(const char *line)
{
    char stack[MAX_DEPTH];
    int col[MAX_DEPTH];                 /* where each opener was */
    int top = 0;

    for (int i = 0; line[i] != '\\0' && line[i] != '\\n'; i++) {
        char c = line[i];
        if (c == '(' || c == '[' || c == '{') {
            if (top == MAX_DEPTH) {
                printf("too deeply nested at column %d\\n", i + 1);
                return;
            }
            stack[top] = c;
            col[top++] = i + 1;
        } else if (c == ')' || c == ']' || c == '}') {
            char want = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (top == 0) {
                printf("column %d: '%c' closes nothing\\n", i + 1, c);
                return;
            }
            if (stack[top - 1] != want) {
                printf("column %d: '%c' does not match '%c' from column "
                       "%d\\n", i + 1, c, stack[top - 1], col[top - 1]);
                return;
            }
            top--;                      /* a matching pair: pop it */
        }
    }
    if (top > 0)
        printf("'%c' from column %d is never closed\\n", stack[top - 1],
               col[top - 1]);
    else
        printf("ok\\n");
}

int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        printf("%-24.*s ", (int)strcspn(line, "\\n"), line);
        check(line);
    }
    return 0;
}
`;
const C_DESK = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* A student service desk: students take a ticket when they arrive and
   are served in arrival order. */
struct student {
    int ticket;
    char name[24];
    struct student *next;
};

struct line {
    struct student *head, *tail;
    int next_ticket;
};

static int arrive(struct line *q, const char *name)
{
    struct student *s = malloc(sizeof *s);
    if (s == NULL)
        return -1;
    s->ticket = q->next_ticket++;
    snprintf(s->name, sizeof s->name, "%s", name);
    s->next = NULL;
    if (q->tail == NULL)
        q->head = s;
    else
        q->tail->next = s;
    q->tail = s;
    printf("%s takes ticket %d\\n", s->name, s->ticket);
    return 0;
}

static void serve(struct line *q)
{
    struct student *s = q->head;
    if (s == NULL) {
        printf("nobody is waiting\\n");
        return;
    }
    printf("now serving ticket %d: %s\\n", s->ticket, s->name);
    q->head = s->next;
    if (q->head == NULL)
        q->tail = NULL;
    free(s);
}

int main(void)
{
    struct line q = { NULL, NULL, 1 };
    char word[32];

    while (scanf("%31s", word) == 1) {
        if (strcmp(word, "serve") == 0)
            serve(&q);
        else if (arrive(&q, word) != 0)
            return 1;
    }
    while (q.head != NULL) {            /* the desk closes */
        printf("closing: ");
        serve(&q);
    }
    return 0;
}
`;
const C_RING_SLOT = `#include <stdio.h>

#define SIZE 8                  /* must be a power of two */
#define MASK (SIZE - 1)         /* i & MASK == i % SIZE for i >= 0 */

_Static_assert((SIZE & MASK) == 0, "SIZE must be a power of two");

/* No count: one slot always stays empty, so that
   empty is head == tail and full is "tail + 1 would reach head". */
static int buf[SIZE];
static unsigned head, tail;     /* read at head, write at tail */

static int put(int x)
{
    if (((tail + 1) & MASK) == head)
        return -1;              /* full: SIZE - 1 items */
    buf[tail] = x;
    tail = (tail + 1) & MASK;
    return 0;
}

static int get(int *out)
{
    if (head == tail)
        return -1;              /* empty */
    *out = buf[head];
    head = (head + 1) & MASK;
    return 0;
}

int main(void)
{
    int x, stored = 0;
    for (x = 1; put(x) == 0; x++)
        stored++;
    printf("stored %d items in %d slots; put %d failed: full\\n",
           stored, SIZE, x);
    for (int i = 0; i < 5; i++)
        if (get(&x) == 0)
            printf("got %d\\n", x);
    for (x = 100; put(x) == 0; x++)
        ;                       /* refill: tail wraps past slot 7 */
    printf("head %u tail %u:", head, tail);
    while (get(&x) == 0)
        printf(" %d", x);
    printf("\\nhead %u tail %u: empty again\\n", head, tail);
    return 0;
}
`;
const C_FREE_RUNNING = `#include <stdio.h>

#define SIZE 4u                         /* a power of two */

/* in and out only ever grow; they are never reduced modulo SIZE.
   The slot is the counter & (SIZE - 1), the count is in - out.
   unsigned char wraps at 256 so the wrap shows up quickly. */
static int buf[SIZE];
static unsigned char in, out;

static unsigned count(void)
{
    return (unsigned char)(in - out);   /* right even after in wraps */
}

static int put(int x)
{
    if (count() == SIZE)
        return -1;
    buf[in & (SIZE - 1)] = x;
    in++;
    return 0;
}

static int get(int *x)
{
    if (count() == 0)
        return -1;
    *x = buf[out & (SIZE - 1)];
    out++;
    return 0;
}

int main(void)
{
    int x = -1;
    /* Stream 300 items, keeping at most 2 waiting. */
    for (int i = 0; i < 300; i++) {
        put(i);
        if (count() == 3)
            get(&x);
        if (i >= 252 && i <= 258)
            printf("put %d: in %3u out %3u count %u slot %u, got %d\\n",
                   i, (unsigned)in, (unsigned)out, count(),
                   (unsigned char)(in - 1) & (SIZE - 1), x);
    }
    return 0;
}
`;
const C_LOG_RING = `#include <stdio.h>
#include <string.h>

#define KEEP 4                  /* remember only the last 4 lines */

/* Overwrite policy: when full, the newest line replaces the oldest.
   A crash log or dmesg works like this: recent history, fixed memory. */
static char lines[KEEP][64];
static int head, count;
static long total;

static void log_line(const char *text)
{
    int slot = (head + count) % KEEP;
    if (count == KEEP) {
        slot = head;                    /* the oldest slot */
        head = (head + 1) % KEEP;
    } else {
        count++;
    }
    snprintf(lines[slot], sizeof lines[slot], "%s", text);
    total++;
}

int main(void)
{
    char buf[128];
    while (fgets(buf, sizeof buf, stdin) != NULL) {
        buf[strcspn(buf, "\\n")] = '\\0';
        log_line(buf);
    }
    printf("last %d of %ld lines, oldest first:\\n", count, total);
    for (int i = 0; i < count; i++)
        printf("  %s\\n", lines[(head + i) % KEEP]);
    return 0;
}
`;
const C_DEQUE_MINUS = `#include <stdio.h>

/* One step back from head 0 in a ring of cap slots, two ways. */
int main(void)
{
    const size_t caps[] = { 4, 6, 8, 10 };
    size_t head = 0;

    printf("cap  (head - 1) %% cap  (head + cap - 1) %% cap\\n");
    for (int i = 0; i < 4; i++) {
        size_t cap = caps[i];
        printf("%3zu  %16zu  %22zu\\n", cap, (head - 1) % cap,
               (head + cap - 1) % cap);
    }
    return 0;
}
`;
const C_COSTS = `#include <stdio.h>
#include <stdlib.h>

/* The same n insertions and one search done four ways, with counters:
   elements moved, elements or nodes visited, and malloc/realloc calls. */
static long moves, visits, allocs;

struct vec { int *data; size_t size, cap; };
struct node { int value; struct node *next; };

static int vec_insert(struct vec *v, size_t i, int x)
{
    if (v->size == v->cap) {
        size_t new_cap = v->cap ? 2 * v->cap : 1;
        int *p = realloc(v->data, new_cap * sizeof *p);
        if (p == NULL)
            return -1;
        allocs++;
        v->data = p;
        v->cap = new_cap;
    }
    for (size_t k = v->size; k > i; k--, moves++)
        v->data[k] = v->data[k - 1];
    v->data[i] = x;
    v->size++;
    return 0;
}

static int list_insert(struct node **pp, int x, int at_end)
{
    while (at_end && *pp != NULL) {     /* no tail pointer: walk */
        visits++;
        pp = &(*pp)->next;
    }
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    allocs++;
    n->value = x;
    n->next = *pp;
    *pp = n;
    return 0;
}

static void free_list(struct node *n)
{
    while (n != NULL) {
        struct node *next = n->next;
        free(n);
        n = next;
    }
}

static void report(const char *what, int n)
{
    printf("%-22s %6d %9ld %9ld %7ld\\n", what, n, moves, visits, allocs);
    moves = visits = allocs = 0;
}

int main(void)
{
    const int sizes[] = { 100, 1000, 10000 };
    printf("%-22s %6s %9s %9s %7s\\n", "", "n", "moves", "visits", "allocs");
    for (int s = 0; s < 3; s++) {
        int n = sizes[s];
        struct vec front = { NULL, 0, 0 }, back = { NULL, 0, 0 };
        struct node *lf = NULL, *lb = NULL;
        int err = 0;

        for (int i = 0; i < n; i++)
            err |= vec_insert(&front, 0, i);
        report("vector, insert front", n);
        for (int i = 0; i < n; i++)
            err |= vec_insert(&back, back.size, i);
        report("vector, push back", n);
        for (int i = 0; i < n; i++)
            err |= list_insert(&lf, i, 0);
        report("list, push front", n);
        for (int i = 0; i < n; i++)
            err |= list_insert(&lb, i, 1);
        report("list, push back (walk)", n);

        /* Find the value n / 2: element by element in both. */
        for (size_t i = 0; i < back.size; i++) {
            visits++;
            if (back.data[i] == n / 2)
                break;
        }
        report("vector, find n/2", n);
        for (const struct node *p = lb; p != NULL; p = p->next) {
            visits++;
            if (p->value == n / 2)
                break;
        }
        report("list, find n/2", n);

        free(front.data);
        free(back.data);
        free_list(lf);
        free_list(lb);
        if (err != 0)
            return 1;
    }
    return 0;
}
`;

const NAIVE_FREE = `#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

int main(void)
{
    struct node *head = NULL;
    for (int i = 0; i < 3; i++) {
        struct node *n = malloc(sizeof *n);
        if (n == NULL)
            return 1;
        n->value = i;
        n->next = head;
        head = n;
    }
    /* Looks tidy, but n->next is read after free(n). */
    for (struct node *n = head; n != NULL; n = n->next)
        free(n);
    return 0;
}
`;

export const linearStructures: Lesson = {
  id: 'linear-structures',
  group: 'Data structures & algorithms',
  title: 'Vectors, lists, stacks and queues',
  icon: 'Link2',
  color: '#1971c2',
  tagline: 'The linear containers C programs build for themselves: a growable vector, singly, doubly and circular linked lists, stacks, queues, ring buffers and deques, each with insertion, search, deletion, resizing and cleanup, and their costs measured with counters.',
  minutes: 120,
  keyPoints: [
    'A **vector** keeps `data`, `size` and `cap`. When `size == cap` it grows with `realloc` into a temporary pointer, so a failure leaves the old block intact. **Doubling** the capacity makes 10,000 pushes cost 15 reallocs and at most 16,383 copied elements; growing by one costs 10,000 reallocs and up to 49,995,000 copies.',
    'Inserting or removing at index `i` of a vector moves every later element: inserting 10,000 values at the front moved 49,995,000 elements. Appending at the end moves none.',
    'A **singly linked list** inserts or deletes next to a node it already holds with one or two pointer writes, but finding a value or reaching the end is a walk. A pointer to the link to change (`struct node **pp`) makes deleting the head the same code as deleting any other node.',
    'Free a list by saving `next` **before** `free(node)`; `for (n = head; n; n = n->next) free(n);` reads freed memory.',
    'A **doubly linked list** with a **sentinel** node never contains NULL: inserting is four pointer writes, unlinking a node you hold is two, at either end or in the middle. A **circular list** has no NULL either, so a traversal must stop when it is back at its starting node (`do … while (n != first)`).',
    'A **stack** (last in, first out) needs push, pop and peek, and must refuse an **overflow** (push when full) and an **underflow** (pop when empty) instead of writing or reading outside the array. Bracket matching, undo and expression evaluation are stack problems.',
    'A **queue** (first in, first out) as a list needs both `head` and `tail` for O(1) enqueue and dequeue, and `tail` must be reset to NULL when the last node leaves.',
    'A **ring buffer** is a fixed array used in a circle: indices wrap with `% CAP` (or `& (CAP - 1)` when CAP is a power of two). `head == tail` alone cannot tell full from empty; keep a count, leave one slot empty, or use free-running unsigned counters. When it is full, either **reject** the new item or **overwrite** the oldest.',
    'A **deque** is a ring buffer with pushes and pops at both ends. Step back with `(head + cap - 1) % cap`: with an unsigned `head` of 0, `(head - 1) % cap` wraps to `SIZE_MAX % cap`, which is wrong unless `cap` is a power of two.',
  ],
  blocks: [
    { t: 'p', text: 'A help desk keeps the tickets of waiting students in an array, oldest first. Serving the next student means taking element 0 and moving everyone else up one place. With 10,000 students waiting, how many element moves does it take to serve them all? Guess a number, then run the program.' },
    { t: 'example', id: 'linear-structures-front', title: 'Serving from the front of an array, two ways', code: C_FRONT,
      explain: 'Moving everyone up costs (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 moves: 49,995,000 for 10,000 tickets. Keeping an index of the front serves exactly the same tickets in the same order (the checksums agree) and moves nothing. The data did not change; only the way it is organised did. That is what a data structure is.',
      tryThis: ['Add 100000 to `sizes` (and make the array 5 long). How many moves now? It still runs, but count the zeros.', 'Serve from the back instead (the newest ticket first). How many moves does the shifting version need then?'] },
    { t: 'p', text: 'Every structure in this lesson answers the same question differently: **which operations should be cheap?** An array makes reading element `i` instant and everything that changes the middle expensive. The structures below trade some of that for cheap insertion, cheap removal at the ends, or a fixed memory budget.' },
    { t: 'table', head: ['Structure', 'Cheap', 'Costly', 'Typical use'], rows: [
      ['Vector (growable array)', 'index, append', 'insert or remove in the middle', 'a list of records that grows'],
      ['Singly linked list', 'insert or delete next to a node you hold', 'finding a value, reaching the end', 'chains in hash tables, free lists'],
      ['Doubly linked list', 'unlinking any node you hold', 'finding a value; 8 more bytes per node', 'LRU caches, the Linux kernel\'s lists'],
      ['Stack', 'push and pop at the top', 'anything below the top', 'undo, call stacks, parsers'],
      ['Queue', 'add at the back, remove at the front', 'anything in the middle', 'print queues, request queues'],
      ['Ring buffer', 'both ends, with no allocation at all', 'growing: the size is fixed', 'drivers, logging, audio'],
      ['Deque', 'push and pop at both ends', 'the middle', 'work stealing, sliding windows'],
    ] },
    { t: 'p', text: 'You already know the pieces: a node that points to the next node, pushing at the front and freeing a list ([[self-referential-structs]]); growing an array with `realloc` ([[calloc-realloc]]) and what happens when it fails ([[realloc-failure]]); pointers to pointers ([[double-pointers]]); leaks and use after free ([[memory-bugs]]); and a stack hidden behind an opaque type ([[opaque-types]]). This lesson builds complete containers from them. The notation for growth rates (O(n), O(1)) is explained in [[lesson:complexity]]; here every cost is **counted** by the program itself.' },
    { t: 'note', tone: 'info', title: 'How the structure pages work', text: 'Each structure has one complete program that reads commands such as `push 3` or `delete 7` from standard input and prints the structure after each one, then its counters. Run it, change the input, and step through the same functions in the lab below the program, which shows which pointers or cells each command changes.' },

    /* ───────────────────────── vector ───────────────────────── */
    { t: 'h', slug: 'dynamic-vector', text: 'A dynamic vector: size, capacity and doubling', id: 'ds-vector' },
    { t: 'p', text: 'You do not know how many records the input holds. A fixed array is either too small or wasteful. A **vector** is an array that grows: it keeps the block (`data`), how many elements are in use (`size`) and how many fit (`cap`). Three rules hold between commands: `size <= cap`; `data[0]` to `data[size - 1]` hold the elements; and `data` is NULL exactly when `cap` is 0.' },
    { t: 'example', id: 'linear-structures-vector', title: 'A vector: push, insert, remove, find, shrink', code: fullSource('vector'), stdin: 'push 3\npush 5\ninsert 0 9\npush 7\npush 1\nremove 0\nfind 7\nfind 4\nshrink\n',
      explain: 'Capacity goes 1, 2, 4, 8 as it fills (four reallocs). `insert 0 9` moved 3 and 5 one place right; `remove 0` moved four elements left; `shrink` gave the unused capacity back with a fifth realloc. `vec_insert` shifts **from the end backwards**: copying forwards would overwrite each element before it is moved. Growth goes through `vec_reserve`, which keeps the new pointer in `p` until it knows `realloc` succeeded.',
      tryThis: ['Add `insert 7 1` at the end of the input: index 7 is past `size`, so it is refused.', 'Push ten values and count the reallocs: how many for 1, 2, 4, 8, 16 elements?', 'Remove every element, then `shrink`: the block is freed and `data` becomes NULL.'] },
    { t: 'visual', name: 'listLab', preset: 'vector' },
    { t: 'p', text: 'Why double? Every growth may copy all current elements to a new block ([[fn:realloc]] may move it). Growing by a fixed amount means a copy every few pushes, and the copies add up to roughly n²/2 elements. Doubling means the copies are 1 + 2 + 4 + … < 2n in total: on average fewer than two copies per push, however many elements there are. The program below counts it, taking the worst case (every realloc moves the block).' },
    { t: 'example', id: 'linear-structures-growth', title: 'Measured: growing by 1, by 16 and by doubling', code: C_GROWTH,
      explain: 'For 10,000 pushes, growing by one calls realloc 10,000 times and may copy 49,995,000 elements; adding 16 at a time is 16 times better but still grows with n² (copies per push go 0.00, 31.25, 312.00); doubling needs 15 reallocs and at most 16,383 copies, under 2 per push for every n. Constant work per push **on average** is called amortised O(1).',
      tryThis: ['Add a growth of `cap / 2` (factor 1.5, used by some libraries). Remember that `cap` starts at 0.', 'Change `sizes` to 100000: the doubling row barely changes per push; the +1 row grows ten times.'] },
    { t: 'p', text: 'A real `realloc` almost never fails on a desktop, so the failure path is easy to get wrong and never notice. The next program replaces `realloc` with a version that refuses blocks over 64 bytes, so the failure happens every time. On the x86-64 Linux machine that recorded the output an `int` is 4 bytes, so 16 elements fit and the 17th push fails.' },
    { t: 'example', id: 'linear-structures-realloc-fail', title: 'A failed growth keeps every old value', code: C_REALLOC_FAIL, edge: true,
      explain: 'The push that needs 32 ints fails, `vec_push` returns -1, and the vector still has its 16 values (their sum, 136, is 1 + 2 + … + 16), which `main` uses and frees. Had it been written `v->data = realloc(v->data, …)`, the failure would have stored NULL in `v->data`: the only pointer to the 16 values gone (a leak) and the next `v->data[i]` a NULL dereference.',
      tryThis: ['Raise the limit to 200 bytes: which push fails now, and why that one?', 'Write the unsafe `v->data = limited_realloc(…)` version and run it: what happens at the 17th push?'] },
    { t: 'exercise', id: 'linear-structures-ex-vec-push', kind: 'complete', level: 'easy', title: 'Write vec_push with safe growth',
      task: 'Complete `vec_push`: when the vector is full (`size == cap`), grow the capacity to 4 the first time and double it after that, using `realloc` safely; then store `x` at the end. Return 0 on success. If `realloc` fails, return -1 and leave `v` unchanged (its old block still valid). `main` pushes every number read and prints the size, capacity and values, so `1 2 3 4 5` prints `size 5, capacity 8: 1 2 3 4 5`. A checker also calls `vec_push` directly and watches every capacity change.',
      starter: `#include <stdio.h>
#include <stdlib.h>

struct vec {
    int *data;
    size_t size, cap;
};

/* Appends x. When the vector is full, the capacity becomes 4 the first
   time and doubles after that. Returns 0, or -1 if realloc fails; then
   v must be unchanged and its old data still valid. */
int vec_push(struct vec *v, int x)
{
    /* TODO: grow when size == cap (safely), then store x */
    (void)v;
    (void)x;
    return -1;
}

void vec_free(struct vec *v)
{
    free(v->data);
    v->data = NULL;
    v->size = v->cap = 0;
}

int main(void)
{
    struct vec v = { NULL, 0, 0 };
    int x;
    while (scanf("%d", &x) == 1) {
        if (vec_push(&v, x) != 0) {
            printf("out of memory\\n");
            break;
        }
    }
    printf("size %zu, capacity %zu:", v.size, v.cap);
    for (size_t i = 0; i < v.size; i++)
        printf(" %d", v.data[i]);
    printf("\\n");
    vec_free(&v);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

struct vec {
    int *data;
    size_t size, cap;
};

/* Appends x. When the vector is full, the capacity becomes 4 the first
   time and doubles after that. Returns 0, or -1 if realloc fails; then
   v must be unchanged and its old data still valid. */
int vec_push(struct vec *v, int x)
{
    if (v->size == v->cap) {
        size_t new_cap = v->cap ? 2 * v->cap : 4;
        int *p = realloc(v->data, new_cap * sizeof *p);
        if (p == NULL)
            return -1;          /* v->data is untouched */
        v->data = p;
        v->cap = new_cap;
    }
    v->data[v->size++] = x;
    return 0;
}

void vec_free(struct vec *v)
{
    free(v->data);
    v->data = NULL;
    v->size = v->cap = 0;
}

int main(void)
{
    struct vec v = { NULL, 0, 0 };
    int x;
    while (scanf("%d", &x) == 1) {
        if (vec_push(&v, x) != 0) {
            printf("out of memory\\n");
            break;
        }
    }
    printf("size %zu, capacity %zu:", v.size, v.cap);
    for (size_t i = 0; i < v.size; i++)
        printf(" %d", v.data[i]);
    printf("\\n");
    vec_free(&v);
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
/* Pushes 1..n and reports every capacity change, then checks the data. */
int main(void)
{
    int n;
    while (scanf("%d", &n) == 1) {
        struct vec v = { NULL, 0, 0 };
        size_t last = 0;
        printf("n = %d:", n);
        for (int i = 1; i <= n; i++) {
            if (vec_push(&v, i) != 0) {
                printf(" push failed\\n");
                return 1;
            }
            if (v.cap != last)
                printf(" cap %zu at size %zu;", v.cap, v.size);
            last = v.cap;
        }
        int ok = v.size == (size_t)n;
        for (int i = 0; ok && i < n; i++)
            ok = v.data[i] == i + 1;
        printf(" size %zu, values %s\\n", v.size, ok ? "intact" : "WRONG");
        free(v.data);
    }
    return 0;
}
`,
      tests: [
        { stdin: '1 2 3 4 5\n' },
        { stdin: '', label: 'no input: nothing allocated' },
        { stdin: '7 7 7 7\n', label: 'exactly full' },
        { stdin: '0\n1\n4\n5\n', fn: true, label: 'vec_push called for 0, 1, 4 and 5 values' },
        { stdin: '17\n33\n', fn: true, label: 'vec_push called for 17 and 33 values' },
      ],
      hints: ['Before storing, check `v->size == v->cap`. The new capacity is `v->cap ? 2 * v->cap : 4`.', 'Call `realloc` into a new pointer variable. Only when it is not NULL copy it into `v->data` and update `v->cap`.', 'After growing (or if there was room), `v->data[v->size++] = x;`.'],
      explain: 'The capacity sequence is 4, 8, 16, 32, so 33 values need four reallocs. Writing the result of `realloc` into a temporary is what keeps the old block reachable when it fails; the tests cannot force a failure, but the realloc-failure example above shows what it protects.' },

    /* ───────────────────────── singly linked lists ───────────────────────── */
    { t: 'h', slug: 'singly-linked-lists', text: 'Singly linked lists: the pointer-to-pointer technique', id: 'ds-singly-linked-list' },
    { t: 'p', text: 'To delete the node holding 7, one pointer must change so that the list skips it. If 7 is the first node, that pointer is `head`; otherwise it is the `next` member of the node before it. The usual first attempt handles the two cases separately:' },
    { t: 'code', code: `struct node *prev = NULL, *n = head;
while (n != NULL && n->value != value) {
    prev = n;
    n = n->next;
}
if (n != NULL) {
    if (prev == NULL)
        head = n->next;          /* deleting the first node */
    else
        prev->next = n->next;    /* deleting any other node */
    free(n);
}`, caption: 'Two cases: the head, and every other node' },
    { t: 'p', text: 'Both branches do the same thing to a different pointer. Walk instead with **a pointer to the pointer that leads to the current node**: `struct node **pp` starts as `&head` and becomes `&node->next` as it moves on ([[double-pointers]]). Whatever node it reaches, `*pp = dead->next` is the one write that unlinks it. `push_back` uses the same trick: it walks `pp` to the final NULL and stores the new node there, which also works for an empty list.' },
    { t: 'example', id: 'linear-structures-slist', title: 'A singly linked list: push, find, insert after, delete, reverse', code: fullSource('slist'), stdin: 'push_front 2\npush_front 1\npush_back 4\ninsert_after 2 3\nfind 3\ndelete 1\ndelete 9\nreverse\n',
      explain: 'Inserting and deleting never move a value: a node is linked in or out by changing one or two pointers. What costs is **finding** the place: `visits` counts every node a walk passed (14 here). `push_back` walks the whole list each time because it only knows `head`; a queue keeps a `tail` pointer to avoid that. `reverse` turns each `next` round in one pass with three pointers (`prev`, `n`, `next`). Every node was allocated with `malloc` and freed by `free_all`: 4 and 4.',
      tryThis: ['Add `delete 4` before `reverse`: the last node is deleted by the same line, `*pp = dead->next`.', 'Push 100 values with `push_back` and look at `visits`: 0 + 1 + … + 99 = 4950.'] },
    { t: 'visual', name: 'listLab', preset: 'slist' },
    { t: 'example', id: 'linear-structures-slist-edge', title: 'Empty list, only node, duplicates', code: fullSource('slist'), stdin: 'delete 5\nreverse\npush_back 5\ndelete 5\ndelete 5\npush_front 7\npush_front 7\ninsert_after 7 8\ndelete 7\n', edge: true,
      explain: 'Deleting from an empty list and reversing it do nothing and crash nothing: the loops test `*pp != NULL` and `n != NULL` before touching a node. Deleting the only node sets `head` back to NULL. With duplicates, `find`, `insert_after` and `delete` act on the **first** 7 only, so one 7 is left.' },
    { t: 'p', text: 'Freeing a list has one trap. After `free(n)`, the node may not be read, not even its `next` member, yet the obvious loop does exactly that in its increment step. AddressSanitizer reports it:' },
    { t: 'tool', id: 'linear-structures-tool-naive-free', tool: 'asan', title: 'Reading next after free', code: NAIVE_FREE,
      explain: 'The loop frees the first node, then evaluates `n = n->next` on it: a heap use after free, which ASan reports with the line of the read and the line of the `free`. Without the sanitizer it usually "works", because the freed bytes still hold the old pointer, until an allocator reuses them. The fix saves the pointer first: `struct node *next = n->next; free(n); n = next;`, as `free_all` does.' },
    { t: 'exercise', id: 'linear-structures-ex-delete-all', kind: 'fix', level: 'medium', title: 'Delete every copy of a value',
      task: '`delete_all(&head, value)` must remove **every** node holding `value` and return how many it removed. The program reads the value, the number of nodes and the nodes, so `2 6 2 1 2 2 3 2` deletes every 2 from `2 1 2 2 3 2` and prints `removed 4: 1 -> 3 -> NULL`. It crashes on that input, and on other inputs leaves copies behind. Fix `delete_all` (keep the pointer-to-pointer approach). A checker also calls it directly on other lists.',
      starter: `#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

/* Removes every node holding value and returns how many were removed. */
int delete_all(struct node **head, int value)
{
    int removed = 0;
    for (struct node **pp = head; *pp != NULL; pp = &(*pp)->next) {
        if ((*pp)->value == value) {
            struct node *dead = *pp;
            *pp = dead->next;
            free(dead);
            removed++;
        }
    }
    return removed;
}

/* Builds a list in input order: pp always points at the final NULL. */
static int read_list(struct node **head, int n)
{
    struct node **pp = head;
    for (int i = 0; i < n; i++) {
        struct node *nd = malloc(sizeof *nd);
        if (nd == NULL || scanf("%d", &nd->value) != 1) {
            free(nd);
            return -1;
        }
        nd->next = NULL;
        *pp = nd;
        pp = &nd->next;
    }
    return 0;
}

static void free_list(struct node *n)
{
    while (n != NULL) {
        struct node *next = n->next;
        free(n);
        n = next;
    }
}

static void print_and_free(struct node *n)
{
    while (n != NULL) {
        struct node *next = n->next;
        printf("%d -> ", n->value);
        free(n);
        n = next;
    }
    printf("NULL\\n");
}

/* Input: the value to delete, the number of values, then the values. */
int main(void)
{
    int value, n;
    struct node *head = NULL;
    if (scanf("%d %d", &value, &n) != 2 || n < 0
        || read_list(&head, n) != 0) {
        printf("invalid input\\n");
        free_list(head);
        return 1;
    }
    int removed = delete_all(&head, value);
    printf("removed %d: ", removed);
    print_and_free(head);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

/* Removes every node holding value and returns how many were removed. */
int delete_all(struct node **head, int value)
{
    int removed = 0;
    struct node **pp = head;
    while (*pp != NULL) {
        if ((*pp)->value == value) {
            struct node *dead = *pp;
            *pp = dead->next;   /* *pp is now the next node: check it too */
            free(dead);
            removed++;
        } else {
            pp = &(*pp)->next;  /* move on only past a node that stays */
        }
    }
    return removed;
}

/* Builds a list in input order: pp always points at the final NULL. */
static int read_list(struct node **head, int n)
{
    struct node **pp = head;
    for (int i = 0; i < n; i++) {
        struct node *nd = malloc(sizeof *nd);
        if (nd == NULL || scanf("%d", &nd->value) != 1) {
            free(nd);
            return -1;
        }
        nd->next = NULL;
        *pp = nd;
        pp = &nd->next;
    }
    return 0;
}

static void free_list(struct node *n)
{
    while (n != NULL) {
        struct node *next = n->next;
        free(n);
        n = next;
    }
}

static void print_and_free(struct node *n)
{
    while (n != NULL) {
        struct node *next = n->next;
        printf("%d -> ", n->value);
        free(n);
        n = next;
    }
    printf("NULL\\n");
}

/* Input: the value to delete, the number of values, then the values. */
int main(void)
{
    int value, n;
    struct node *head = NULL;
    if (scanf("%d %d", &value, &n) != 2 || n < 0
        || read_list(&head, n) != 0) {
        printf("invalid input\\n");
        free_list(head);
        return 1;
    }
    int removed = delete_all(&head, value);
    printf("removed %d: ", removed);
    print_and_free(head);
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
/* Each line: value n v1 .. vn. Builds the list, calls delete_all and
   prints what is left, walking it forwards. */
int main(void)
{
    int value, n;
    while (scanf("%d %d", &value, &n) == 2 && n >= 0 && n <= 50) {
        struct node *head = NULL, **pp = &head;
        for (int i = 0; i < n; i++) {
            struct node *nd = malloc(sizeof *nd);
            if (nd == NULL || scanf("%d", &nd->value) != 1)
                return 1;
            nd->next = NULL;
            *pp = nd;
            pp = &nd->next;
        }
        int removed = delete_all(&head, value);
        printf("delete_all(%d): removed %d, left:", value, removed);
        while (head != NULL) {
            struct node *next = head->next;
            printf(" %d", head->value);
            free(head);
            head = next;
        }
        printf("\\n");
    }
    return 0;
}
`,
      tests: [
        { stdin: '2 6 2 1 2 2 3 2\n' },
        { stdin: '9 3 1 2 3\n', label: 'value not in the list' },
        { stdin: '3 3 1 2 3\n', label: 'deleting the last node' },
        { stdin: '4 5 4 1 4 4 2\n', fn: true, label: 'adjacent copies' },
        { stdin: '5 2 5 5\n1 0\n7 1 7\n', fn: true, label: 'every node; empty list; only node' },
      ],
      hints: ['After `*pp = dead->next`, what does `*pp` hold? Which node has not been checked yet?', 'The `for` loop always moves `pp` on, even straight after a deletion. When the deleted node was the last one, `*pp` is NULL and `&(*pp)->next` dereferences it.', 'Use a `while (*pp != NULL)` loop and advance `pp` only in the branch where the node stays.'],
      explain: 'After unlinking, `*pp` already refers to the next node, so advancing `pp` as well skips that node without checking it: two copies in a row leave the second behind, and deleting the last node moves `pp` through NULL. Advance only past a node you keep.' },

    /* ───────────────────────── doubly linked and circular ───────────────────────── */
    { t: 'h', slug: 'doubly-linked-and-circular-lists', text: 'Doubly linked and circular lists', id: 'ds-doubly-linked-list' },
    { t: 'p', text: 'You hold a pointer to a node in the middle of a singly linked list and want to remove it. You cannot: the node before it must change, and only a walk from the head finds it. A **doubly linked** node also stores `prev`, so it knows both neighbours, and removing it is two pointer writes wherever it is. The price is one more pointer per node (8 bytes on x86-64) and two links to keep right on every change.' },
    { t: 'p', text: 'NULL at both ends would mean four special cases (first node, last node, only node, empty list). A **sentinel** removes them: a dummy node `S` that is always present, with no value. The list is a circle through `S`: `S.next` is the first node, `S.prev` the last, and an empty list is `S` pointing to itself. Every real node always has two real neighbours, so `link_between` and `unlink_node` have no `if` at all.' },
    { t: 'example', id: 'linear-structures-dlist', title: 'A doubly linked list with a sentinel', code: fullSource('dlist'), stdin: 'push_back 1\npush_back 2\npush_front 0\ndelete 1\npop_back\npop_front\npop_front\n',
      explain: 'Each line prints the list forwards along `next` and backwards along `prev`: if a single link were wrong, the two would disagree. `pop_back` reaches the last node through `S.prev` with no walk; `delete 1` needs a walk only to **find** 1 (`visits` counts 2), then unlinks it in O(1). The last `pop_front` finds `S.next == &S`: empty.',
      tryThis: ['Push 1, 2, 3 at the back and `pop_back` three times: no walk, `visits` stays 0.', 'In `unlink_node`, comment out the second line and run again: which direction goes wrong?'] },
    { t: 'visual', name: 'listLab', preset: 'dlist' },
    { t: 'sub', text: 'Circular lists', id: 'ds-circular-list' },
    { t: 'p', text: 'A scheduler gives each of five processes a turn, then starts again from the first, forever. In a **circular list** the last node points back to the first, so "the next one" always exists. Keeping a pointer to the **last** node gives both ends at once: `last->next` is the first. There is no NULL anywhere, so a traversal has no natural end.' },
    { t: 'example', id: 'linear-structures-circular', title: 'Round robin and the Josephus problem', code: fullSource('circular'), stdin: 'add 1\nadd 2\nadd 3\nadd 4\nadd 5\ntick\nremove 3\nremove 3\nremove 3\nremove 3\n',
      explain: '`tick` gives the first node its turn and moves it to the end by advancing `last` one step: no node is unlinked or copied. `remove 3` counts three from the first node, unlinks that one and makes the node before it `last`, so counting continues just after it. Repeating it is the Josephus problem: with 2 3 4 5 1 in the ring the order out is 4, 2, 1, 3, and 5 survives. `free_all` first breaks the circle, `last->next = NULL`, so its loop ends.',
      tryThis: ['Remove the `tick` and run again: with 1 2 3 4 5, every third person leaves in the order 3, 1, 5, 2 and 4 survives.', 'Try `remove 12` on a ring of 5: the count goes round more than twice.'] },
    { t: 'visual', name: 'listLab', preset: 'circular' },
    { t: 'p', text: 'The stopping condition is the classic circular-list bug. "Stop when back at the start" tested **before** the first visit stops at once:' },
    { t: 'example', id: 'linear-structures-circle-stop', title: 'Three ways to walk a ring', code: C_CIRCLE_STOP, edge: true,
      explain: 'The `while` loop tests `n != first` while `n` is still `first`, so it never runs. `do … while` visits a node before testing, so it prints each node once and stops when it is back at the start. A loop with only a counter goes round as often as it is told: in a ring, nothing else ends it. An empty ring needs its own check before any of these (`show` tests `last == NULL` first).' },

    /* ───────────────────────── stacks ───────────────────────── */
    { t: 'h', slug: 'stacks', text: 'Stacks: last in, first out', id: 'ds-stack' },
    { t: 'p', text: 'You type three changes and press undo: the **last** change is undone first. A **stack** only lets you work at one end, the top: `push` adds there, `pop` removes from there, `peek` reads it. Two failures must be handled, never ignored: **overflow**, a push when a fixed-size stack is full, and **underflow**, a pop or peek when it is empty. Both are refused with an error value instead of writing or reading past the array.' },
    { t: 'example', id: 'linear-structures-stack', title: 'An array stack with overflow and underflow checks', code: fullSource('stack'), stdin: 'push 1\npush 2\npush 3\npush 4\npush 5\npeek\npop\npop\npop\npop\npop\n',
      explain: '`top` is both the number of items and the index of the next free slot, so a push is `items[top++] = x` and a pop is `items[--top]`. The fifth push finds `top == STACK_CAP` and is refused: without the check it would write `items[4]`, outside the array. The last pop finds `top == 0`. Both functions return -1 and `main` reports it; the counters show one overflow and one underflow.',
      tryThis: ['Start with `pop` and `peek` on the empty stack.', 'Change `STACK_CAP` to 2 and run the same input.'] },
    { t: 'visual', name: 'listLab', preset: 'stack' },
    { t: 'p', text: 'A stack can also be a linked list whose head is the top. Push and pop are O(1) at the head, and it only fills up when `malloc` fails, at the cost of one allocation per item:' },
    { t: 'example', id: 'linear-structures-list-stack', title: 'A linked stack reverses its input', code: C_LIST_STACK, stdin: '1 2 3 4 5 6 7\n',
      explain: 'Seven values are pushed and popped until underflow: they come out in reverse. `pop` saves the node, moves `top` down to `below`, then frees the node: seven `malloc` calls, seven `free` calls. The loop `while (pop(&top, &x) == 0)` both empties and frees the stack.',
      tryThis: ['Run it with no input at all: the first pop is an underflow, and nothing was allocated.'] },
    { t: 'p', text: 'Checking brackets is a stack problem: every opener waits until its closer arrives, and the one that must close first is the most recent. A counter can check `(` and `)` alone, but `([)]` has balanced counts and is still wrong; only a stack remembers **which** opener is waiting.' },
    { t: 'example', id: 'linear-structures-brackets', title: 'Balanced brackets with a stack', code: C_BRACKETS, stdin: 'a[i] = f(b[j], {1, 2});\n(]\n([)]\n((x)\nx))\n\n{[()()]}\n',
      explain: 'Each opener is pushed with its column; each closer must match the opener on top, which is then popped. `([)]` fails at column 3 because the top is `[`, not `(`. Unclosed openers are still on the stack at the end of the line; a closer with an empty stack closes nothing (an underflow). The empty line is balanced. More than 64 open brackets would be an overflow, reported rather than written past the array.',
      tryThis: ['Add the line `{(})` and predict the message.', 'Add a line of 70 `(` characters (a deeper nesting than the stack holds).'] },
    { t: 'exercise', id: 'linear-structures-ex-rpn', kind: 'write', level: 'medium', title: 'Evaluate postfix expressions',
      task: 'In postfix (Reverse Polish) notation the operator follows its operands: `3 4 +` is 7 and `5 1 2 + 4 * + 3 -` is 5 + (1 + 2) × 4 − 3 = 14. Write `eval_rpn(s, &out)`: numbers (digits only) and the operators `+`, `-` and `*`, separated by spaces. Push each number; for an operator pop the right operand, then the left, and push the result. Store the result in `*out` and return 0, or return -1 for a malformed expression: an operator with fewer than two values, an unknown token, more than `RPN_MAX` values waiting, or not exactly one value at the end (including an empty line). `main` prints the value or `error` for each line.',
      starter: `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>

#define RPN_MAX 32      /* the deepest stack an expression may need */

/* Evaluates a postfix (RPN) expression such as "3 4 + 2 *": numbers
   (digits only) and the operators + - *, separated by spaces.
   Stores the value in *out and returns 0, or returns -1 if the
   expression is malformed. */
int eval_rpn(const char *s, long *out)
{
    /* TODO: a stack of long values */
    (void)s;
    (void)out;
    return -1;
}

int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        long v;
        if (eval_rpn(line, &v) == 0)
            printf("%ld\\n", v);
        else
            printf("error\\n");
    }
    return 0;
}
`,
      solution: `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>

#define RPN_MAX 32      /* the deepest stack an expression may need */

/* Evaluates a postfix (RPN) expression such as "3 4 + 2 *": numbers
   (digits only) and the operators + - *, separated by spaces.
   Stores the value in *out and returns 0, or returns -1 if the
   expression is malformed. */
int eval_rpn(const char *s, long *out)
{
    long stack[RPN_MAX];
    int top = 0;

    while (*s != '\\0') {
        if (isspace((unsigned char)*s)) {
            s++;
        } else if (isdigit((unsigned char)*s)) {
            char *end;
            long v = strtol(s, &end, 10);
            if (top == RPN_MAX)
                return -1;              /* overflow */
            stack[top++] = v;
            s = end;
        } else if ((*s == '+' || *s == '-' || *s == '*')
                   && (s[1] == '\\0' || isspace((unsigned char)s[1]))) {
            if (top < 2)
                return -1;              /* underflow: too few operands */
            long b = stack[--top];      /* the right operand is on top */
            long a = stack[--top];
            stack[top++] = *s == '+' ? a + b : *s == '-' ? a - b : a * b;
            s++;
        } else {
            return -1;                  /* an unknown token */
        }
    }
    if (top != 1)
        return -1;                      /* nothing, or values left over */
    *out = stack[0];
    return 0;
}

int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        long v;
        if (eval_rpn(line, &v) == 0)
            printf("%ld\\n", v);
        else
            printf("error\\n");
    }
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <string.h>
/* Calls eval_rpn on each input line and prints what it returns. */
int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        long v = -12345;
        line[strcspn(line, "\\n")] = '\\0';
        int r = eval_rpn(line, &v);
        if (r == 0)
            printf("\\"%s\\" -> %ld\\n", line, v);
        else
            printf("\\"%s\\" -> error (%d)\\n", line, r);
    }
    return 0;
}
`,
      tests: [
        { stdin: '3 4 +\n5 1 2 + 4 * + 3 -\n' },
        { stdin: '4 2 -\n7\n', label: 'order of operands; a single number' },
        { stdin: '2 3\n+\n\n', fn: true, label: 'values left over; too few operands; empty' },
        { stdin: '1 2 x\n1 +\n2 3 4 * -\n10 2 - 3 -\n', fn: true, label: 'unknown token; underflow; nested' },
      ],
      hints: ['Keep `long stack[RPN_MAX]` and `int top`, exactly like the array stack: push is `stack[top++] = v`, pop is `stack[--top]`.', 'Read a number with `strtol(s, &end, 10)` and continue from `end`. For `-`, the first value popped is the **right** operand: `4 2 -` is 4 − 2.', 'Before each pop check `top`; at the end the expression is valid only if `top == 1`.'],
      explain: 'Order matters for `-`: the value on top was pushed last, so it is the right operand. The four error cases are the stack\'s own: underflow (an operator without two values), overflow (more values than the array holds), an unknown token, and leftovers when the line ends.' },

    /* ───────────────────────── queues ───────────────────────── */
    { t: 'h', slug: 'queues', text: 'Queues: first in, first out', id: 'ds-queue' },
    { t: 'p', text: 'A print queue prints documents in the order they were sent: **first in, first out**. The introduction showed what an array costs when the front leaves: every element moves up. A linked list with only `head` has the opposite problem: removing the first node is cheap, but adding at the end walks the whole list. Keep **two** pointers, `head` for leaving and `tail` for joining, and both are O(1).' },
    { t: 'example', id: 'linear-structures-queue', title: 'A linked queue with head and tail', code: fullSource('queue'), stdin: 'enqueue 101\nenqueue 102\nenqueue 103\ndequeue\npeek\nenqueue 104\ndequeue\ndequeue\ndequeue\ndequeue\n',
      explain: 'Tickets are served in the order they arrived: 101, 102, 103, 104. `enqueue` links the new node after `tail`; `dequeue` takes `head` and moves it on. When the last node leaves, `head` becomes NULL and `tail` **must** be set to NULL as well: otherwise it still points at the freed node, and the next `enqueue` writes into freed memory through `q->tail->next`. `free_all` reuses `dequeue`, so those rules live in one place.',
      tryThis: ['Delete the line `q->tail = NULL;` and run `enqueue 1`, `dequeue`, `enqueue 2` (try it with `-fsanitize=address` on your machine).', 'Add a `count` check to `enqueue` that refuses a sixth waiting ticket, as a bounded print queue would.'] },
    { t: 'visual', name: 'listLab', preset: 'queue' },
    { t: 'example', id: 'linear-structures-queue-edge', title: 'Emptying the queue and joining again', code: fullSource('queue'), stdin: 'dequeue\nenqueue 1\ndequeue\nenqueue 2\npeek\ndequeue\ndequeue\n', edge: true,
      explain: 'Every transition between empty and non-empty is here: dequeue on an empty queue, the first node becoming both head and tail, the last node leaving (both pointers reset), and joining again afterwards. These are the inputs that catch a dangling `tail`.' },
    { t: 'p', text: 'The values in a queue are usually records, not numbers. A student service desk hands out tickets and serves students in arrival order:' },
    { t: 'example', id: 'linear-structures-desk', title: 'A student service desk', code: C_DESK, stdin: 'Asha Ben serve Chen serve serve serve Dana Eli\n',
      explain: 'Each node is a whole record: ticket number, name and the link. The name is copied into the node with `snprintf` (so it may be at most 23 characters), which means the queue owns its data and the input buffer can be reused. `serve` on an empty desk reports it instead of dereferencing NULL. When the input ends, the remaining students are served, which also frees every node.',
      tryThis: ['Add a word longer than 23 characters: it is cut, never written past the array.'] },

    /* ───────────────────────── ring buffers ───────────────────────── */
    { t: 'h', slug: 'ring-buffers', text: 'Ring buffers: a fixed array used in a circle', id: 'ds-ring-buffer' },
    { t: 'p', text: 'A network card writes received packets into memory while the driver reads them out, and a logger keeps the most recent messages. Neither can call `malloc` per item or move data around. A **ring buffer** (circular buffer) is a queue in a fixed array: `head` is the oldest item, and indices that run off the end **wrap round** to 0 with `% CAP`. Nothing is ever shifted; only indices move.' },
    { t: 'example', id: 'linear-structures-ring', title: 'A ring buffer with a count: reject or overwrite when full', code: fullSource('ring'), stdin: 'put 1\nput 2\nput 3\nget\nget\nput 4\nput 5\nput 6\nput 7\nput_overwrite 8\nget\n',
      explain: 'The `slots` show the array itself. After two gets, `head` is 2; `put 5` goes to slot (2 + 2) % 4 = 0, wrapping round. With 4 items it is full: `put 7` follows the **reject** policy and is dropped, while `put_overwrite 8` follows the **overwrite** policy, replacing the oldest item (3) and moving `head` on. The array lives in the struct; nothing is allocated or freed.',
      tryThis: ['`put_overwrite` six values into the empty ring, then `get` until empty: which four come out?', 'Remove `% RING_CAP` from `put` and run `put 1`, `put 2`, `get`, `get`, `put 3`, `put 4`, `put 5` (a sanitizer build reports the write past the array).'] },
    { t: 'visual', name: 'listLab', preset: 'ring' },
    { t: 'p', text: 'If `tail` is the next free slot, `head == tail` is true both when the ring is empty and when it is completely full. Something else must break the tie:' },
    { t: 'table', head: ['Way', 'Empty', 'Full', 'Cost'], rows: [
      ['Keep a `count` (the program above)', '`count == 0`', '`count == CAP`', 'one more variable; producer and consumer both write it'],
      ['Leave one slot unused', '`head == tail`', '`(tail + 1) % CAP == head`', 'holds `CAP - 1` items'],
      ['Free-running unsigned counters `in`, `out`', '`in == out`', '`in - out == CAP`', 'CAP must divide the counter range: a power of two'],
    ] },
    { t: 'p', text: 'When `CAP` is a power of two, `i % CAP` equals `i & (CAP - 1)` for non-negative `i`, which avoids a division. The Linux kernel\'s `circ_buf.h` helpers use exactly this: a power-of-two size, a mask, and one slot left empty ([kernel documentation: circular buffers](https://www.kernel.org/doc/html/latest/core-api/circular-buffers.html)).' },
    { t: 'example', id: 'linear-structures-ring-slot', title: 'One empty slot and a power-of-two mask', code: C_RING_SLOT,
      explain: 'Eight slots hold seven items: the eighth put would make `tail` equal `head`, which already means empty. `_Static_assert` stops the program compiling if `SIZE` is ever changed to a number that is not a power of two, where the mask would give wrong indices. After the refill `head` (5) is beyond `tail` (4): the items wrap past the end of the array.',
      tryThis: ['Change `SIZE` to 6 and compile.', 'Replace both `& MASK` with `% SIZE`: the output stays the same.'] },
    { t: 'p', text: 'The third way never reduces the counters at all: `in` counts every put ever made and `out` every get. The slot is `in & (CAP - 1)`, and the number of items is `in - out`. Unsigned arithmetic wraps modulo 2^N by definition (C17 6.2.5p9), so when `in` passes its maximum and wraps to 0 the difference is still right, provided `CAP` divides 2^N. The Linux kernel\'s `kfifo` works this way. The program below uses `unsigned char` counters so the wrap happens after 256 items:' },
    { t: 'example', id: 'linear-structures-free-running', title: 'Counters that wrap and stay correct', code: C_FREE_RUNNING, edge: true,
      explain: 'At put 255, `in` wraps from 255 to 0 while `out` is 254. `in - out` is computed in `int` as 0 − 254 = −254, and converting it back to `unsigned char` gives 2: still the right count. The slot keeps cycling 0, 1, 2, 3. With a non-power-of-two size such as 3, 256 is not a multiple of 3 and the slot sequence would jump when the counter wraps.' },
    { t: 'p', text: 'The overwrite policy is what a crash log needs: memory is fixed, and the newest lines matter most. The Linux kernel log read by `dmesg` is such a buffer:' },
    { t: 'example', id: 'linear-structures-log-ring', title: 'Keeping the last 4 log lines', code: C_LOG_RING, stdin: 'boot: starting\neth0: link up\neth0: 1000 Mb/s\nsshd: listening\neth1: link down\neth1: link up\nsshd: login from 10.0.0.7\n',
      explain: 'Seven lines arrive and only four slots exist. From the fifth line on, each new line is written into the oldest slot and `head` moves on, so the buffer always holds the latest four, read oldest first from `head`. Each line is cut to 63 characters by `snprintf`.',
      tryThis: ['Give it only two lines: `count` never reaches `KEEP`, nothing is overwritten.'] },

    /* ───────────────────────── deques ───────────────────────── */
    { t: 'h', slug: 'deques', text: 'Deques: both ends', id: 'ds-deque' },
    { t: 'p', text: 'A **deque** (double-ended queue) allows push and pop at both ends, so it can serve as a stack and a queue at once; work-stealing schedulers and sliding-window algorithms use one. Built on a ring buffer, `push_front` moves `head` one slot back and writes there, `pop_back` reads at `(head + count - 1) % cap`. This one also grows: when full, `grow` copies the items **in order** into a block twice as big, so `head` starts again at 0. A plain `realloc` would not do, because the items may wrap past the end of the old block.' },
    { t: 'example', id: 'linear-structures-deque', title: 'A growable deque on a ring buffer', code: fullSource('deque'), stdin: 'push_back 1\npush_front 0\npush_front -1\npush_back 2\npush_back 3\npop_front\npop_back\n',
      explain: '`push_front 0` steps `head` back from 0 to 3, the last slot: the front of the deque is at the end of the array. When the fifth item arrives, the four items sit in slots 2, 3, 0, 1; `grow` copies them in order to slots 0 to 3 of an 8-slot block (4 moves), frees the old block and continues. Two `malloc`s, two `free`s.',
      tryThis: ['Push five values at the front only and watch `head`.', 'Pop from both ends until empty, then pop once more.'] },
    { t: 'visual', name: 'listLab', preset: 'deque' },
    { t: 'p', text: 'Why `(head + cap - 1) % cap` and not `(head - 1) % cap`? `head` is a `size_t`, an unsigned type. On the x86-64 Linux machine that recorded this, `size_t` is 64 bits, so `0 - 1` is 2^64 − 1, and its remainder depends on `cap`:' },
    { t: 'example', id: 'linear-structures-deque-minus', title: 'Stepping back from slot 0 with unsigned indices', code: C_DEQUE_MINUS, edge: true,
      explain: '2^64 is a multiple of 4 and 8, so `(0 - 1) % cap` happens to give `cap - 1` for them, and a test with capacity 4 or 8 passes. For 6 and 10 it gives 3 and 5 instead of 5 and 9: the deque would overwrite a live item. Adding `cap - 1` keeps the value non-negative and is right for every capacity.' },

    /* ───────────────────────── costs ───────────────────────── */
    { t: 'h', slug: 'measuring-the-costs', text: 'Measuring the costs', id: 'ds-linear-costs' },
    { t: 'p', text: 'Which is better for inserting 10,000 values, a vector or a list? It depends on **where** they go. The program below does the same insertions four ways and counts what each does: elements moved, elements or nodes visited, and calls to `malloc` or `realloc`.' },
    { t: 'example', id: 'linear-structures-costs', title: 'Vector against list, counted', code: C_COSTS,
      explain: 'Inserting at the front of a vector moves every element already there: n(n − 1)/2 moves, multiplied by 100 when n grows 10 times. A list does it with no moves, but one `malloc` per value. Appending flips the picture: the vector moves nothing and reallocates 15 times for 10,000 values, while a list without a `tail` walks n(n − 1)/2 nodes. Finding a value costs the same in both, a visit per element (5,001 for the middle of 10,000), because neither keeps its values in an order it can search faster.',
      tryThis: ['Insert in the **middle** (index `size / 2`) of the vector: about half the moves of the front.', 'Give the list a `tail` pointer: the push-back visits drop to 0.'] },
    { t: 'table', head: ['Operation', 'Vector', 'Singly list (head, tail)', 'Doubly list (sentinel)', 'Ring buffer / deque'], rows: [
      ['access element i', 'O(1)', 'O(i) walk', 'O(i) walk', 'O(1): `(head + i) % cap`'],
      ['insert or remove at the front', 'O(n) moves', 'O(1)', 'O(1)', 'O(1)'],
      ['insert at the back', 'O(1) amortised', 'O(1) with `tail`', 'O(1)', 'O(1), amortised if it grows'],
      ['remove at the back', 'O(1)', 'O(n): the previous node is unknown', 'O(1)', 'O(1)'],
      ['insert or remove next to a node you hold', 'O(n) moves', 'after it: O(1)', 'O(1)', 'O(n) moves'],
      ['find a value', 'O(n)', 'O(n)', 'O(n)', 'O(n)'],
      ['memory per element', 'the element (plus spare capacity)', 'element + 1 pointer + malloc overhead', 'element + 2 pointers + overhead', 'the element; fixed or doubling'],
    ] },
    { t: 'p', text: 'Counts are not times. On real hardware a vector also wins when walking through the elements, because they are contiguous and the CPU loads neighbouring elements into its cache together, while list nodes can be anywhere in the heap. How much that matters depends on the machine: to see it, time the walks on your own computer with large n (times vary from run to run and machine to machine).' },
    { t: 'note', tone: 'tip', title: 'Choosing', text: 'Start with a vector. Use a list when you insert or remove next to elements you already hold pointers to, or when elements must not move (other structures point at them). Use a ring buffer when memory must be fixed, and a deque when both ends are busy. Searching fast needs order or hashing: [[lesson:hash-tables]], [[lesson:trees]] and sorting with binary search ([[lesson:sorting]]).' },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'where-linear-structures-are-used', text: 'Where these structures are used' },
    { t: 'uses', items: [
      { icon: 'Link2', title: 'The Linux kernel\'s lists', text: 'Kernel code uses one doubly linked circular list with a sentinel head, `struct list_head`, embedded inside other structures for processes, devices and timers ([kernel documentation: linked lists](https://www.kernel.org/doc/html/latest/core-api/list.html)).' },
      { icon: 'Network', title: 'Network drivers', text: 'Network cards and their drivers share receive and transmit **rings** of buffer descriptors: the card fills slots at one index, the driver empties them at another, and neither allocates per packet.' },
      { icon: 'FileText', title: 'Logs and traces', text: 'The kernel log behind `dmesg`, flight recorders and tracing tools keep the latest records in a fixed-size ring and overwrite the oldest.' },
      { icon: 'Layers', title: 'Undo and parsers', text: 'Editors keep undo history on a stack; compilers and calculators match brackets and evaluate expressions with stacks.' },
      { icon: 'Users', title: 'Service and print queues', text: 'Print spoolers, help-desk systems and web servers queue requests and serve them first in, first out.' },
      { icon: 'RotateCw', title: 'Round-robin scheduling', text: 'Schedulers give each ready task a time slice in turn, which is a circular list or a queue that a task rejoins after its turn.' },
      { icon: 'MemoryStick', title: 'Growable arrays everywhere', text: 'String builders, dynamic arrays in C libraries and the containers of other languages grow their capacity by a constant factor so that appending is amortised O(1).' },
      { icon: 'Thermometer', title: 'Audio and sensors', text: 'Audio playback and sensor firmware stream samples through fixed ring buffers between an interrupt handler and the main loop.' },
    ] },
    { t: 'p', text: 'The kernel\'s `kfifo` is a ring buffer with free-running counters and a power-of-two size, as on the ring-buffer page; its `circ_buf.h` helpers leave one slot empty instead ([kernel documentation: circular buffers](https://www.kernel.org/doc/html/latest/core-api/circular-buffers.html)).' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'linear-structures-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'linear-structures-ex-tail', kind: 'modify', level: 'hard', title: 'Give the list a tail pointer',
      task: '`struct list` has a `tail` member, but nobody maintains it: `push_back` walks from `head` to the end every time. Change `push_back` so it appends in O(1) using `tail`, with no walk, and change `delete_value` so `tail` stays correct: when the last node is deleted, `tail` must point to the new last node, or be NULL if the list became empty. The program reads `add v` and `del v` commands and prints the list, so `add 1 add 2 add 3 del 3 add 4` prints `1 -> 2 -> 4 -> NULL`. A checker calls your functions directly, checks `tail` after every sequence and counts the nodes `push_back` passes (`visits`).',
      starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct node {
    int value;
    struct node *next;
};

struct list {
    struct node *head;
    struct node *tail;      /* the last node, or NULL when empty */
};

long visits;                /* nodes passed by a walk */

/* Appends value. Returns 0, or -1 if malloc fails. */
int push_back(struct list *l, int value)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    n->value = value;
    n->next = NULL;
    struct node **pp = &l->head;
    while (*pp != NULL) {           /* walk to the end: O(n) */
        visits++;
        pp = &(*pp)->next;
    }
    *pp = n;
    return 0;
}

/* Deletes the first node holding value. Returns 0, or -1 if missing. */
int delete_value(struct list *l, int value)
{
    for (struct node **pp = &l->head; *pp != NULL; pp = &(*pp)->next) {
        visits++;
        if ((*pp)->value == value) {
            struct node *dead = *pp;
            *pp = dead->next;
            free(dead);
            return 0;
        }
    }
    return -1;
}

void free_list(struct list *l)
{
    while (l->head != NULL) {
        struct node *next = l->head->next;
        free(l->head);
        l->head = next;
    }
    l->tail = NULL;
}

/* Commands: "add v" appends v, "del v" deletes the first v. */
int main(void)
{
    struct list l = { NULL, NULL };
    char cmd[8];
    int v;
    while (scanf("%7s %d", cmd, &v) == 2) {
        if (strcmp(cmd, "add") == 0 && push_back(&l, v) != 0)
            break;
        if (strcmp(cmd, "del") == 0 && delete_value(&l, v) != 0)
            printf("%d not found\\n", v);
    }
    for (const struct node *n = l.head; n != NULL; n = n->next)
        printf("%d -> ", n->value);
    printf("NULL\\n");
    free_list(&l);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct node {
    int value;
    struct node *next;
};

struct list {
    struct node *head;
    struct node *tail;      /* the last node, or NULL when empty */
};

long visits;                /* nodes passed by a walk */

/* Appends value. Returns 0, or -1 if malloc fails. */
int push_back(struct list *l, int value)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    n->value = value;
    n->next = NULL;
    if (l->tail == NULL)
        l->head = n;                /* the list was empty */
    else
        l->tail->next = n;
    l->tail = n;                    /* O(1): no walk */
    return 0;
}

/* Deletes the first node holding value. Returns 0, or -1 if missing. */
int delete_value(struct list *l, int value)
{
    struct node *prev = NULL;       /* the node before *pp, if any */
    for (struct node **pp = &l->head; *pp != NULL; pp = &(*pp)->next) {
        visits++;
        if ((*pp)->value == value) {
            struct node *dead = *pp;
            *pp = dead->next;
            if (l->tail == dead)
                l->tail = prev;     /* the last node went: NULL if empty */
            free(dead);
            return 0;
        }
        prev = *pp;
    }
    return -1;
}

void free_list(struct list *l)
{
    while (l->head != NULL) {
        struct node *next = l->head->next;
        free(l->head);
        l->head = next;
    }
    l->tail = NULL;
}

/* Commands: "add v" appends v, "del v" deletes the first v. */
int main(void)
{
    struct list l = { NULL, NULL };
    char cmd[8];
    int v;
    while (scanf("%7s %d", cmd, &v) == 2) {
        if (strcmp(cmd, "add") == 0 && push_back(&l, v) != 0)
            break;
        if (strcmp(cmd, "del") == 0 && delete_value(&l, v) != 0)
            printf("%d not found\\n", v);
    }
    for (const struct node *n = l.head; n != NULL; n = n->next)
        printf("%d -> ", n->value);
    printf("NULL\\n");
    free_list(&l);
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
/* Runs the commands, then checks head, tail and how far push_back walked. */
int main(void)
{
    struct list l = { NULL, NULL };
    char cmd[8];
    int v;
    long walked = 0;
    while (scanf("%7s %d", cmd, &v) == 2) {
        if (strcmp(cmd, "add") == 0) {
            long before = visits;
            if (push_back(&l, v) != 0)
                return 1;
            walked += visits - before;
        } else if (strcmp(cmd, "del") == 0) {
            int r = delete_value(&l, v);
            printf("del %d: %s\\n", v, r == 0 ? "ok" : "missing");
        }
    }
    const struct node *last = NULL;
    printf("list:");
    for (const struct node *n = l.head; n != NULL; n = n->next) {
        printf(" %d", n->value);
        last = n;
    }
    printf("\\ntail %s\\n", l.tail == last ? "correct" : "WRONG");
    printf("nodes passed by push_back: %ld\\n", walked);
    free_list(&l);
    return 0;
}
`,
      tests: [
        { stdin: 'add 1 add 2 add 3 del 3 add 4\n' },
        { stdin: 'add 5 add 6 del 5 del 6 add 7 add 8 del 7\n', label: 'empty in between' },
        { stdin: 'add 1 add 2 add 3 add 4 add 5 add 6 add 7 add 8\n', fn: true, label: 'push_back must not walk' },
        { stdin: 'add 1 add 2 add 3 del 3 add 4\n', fn: true, label: 'deleting the last node' },
        { stdin: 'add 1 del 1 add 2 add 3 del 9\n', fn: true, label: 'deleting the only node; a missing value' },
        { stdin: 'add 4 add 5 add 6 del 5 del 4 add 7\n', fn: true, label: 'deleting the middle and the head' },
      ],
      hints: ['In `push_back`: if `tail` is NULL the list is empty, so the new node is also the head; otherwise link it after `tail`. Either way it becomes the new `tail`.', 'In `delete_value`, remember the node before `*pp` in a variable `prev` (NULL at the start). If the node you delete is `l->tail`, the new tail is `prev`.', 'Test the sequence: delete the last node, then add one. With a stale `tail` the new node is linked to freed memory.'],
      explain: 'A second pointer into a structure is a second thing to keep true. Every operation that can remove the last node must update `tail`; here that is `delete_value` (and `free_list`, which already resets it). Deleting from the middle or the head does not affect it, unless the node was also the last one.' },
    { t: 'exercise', id: 'linear-structures-ex-josephus', kind: 'write', level: 'medium', title: 'Who survives? (Josephus)',
      task: '`n` people stand in a circle, numbered 1 to `n`. Counting starts at person 1; every `k`-th person leaves, and counting continues with the next person. Read `n` and `k` (both at least 1; print `invalid input` and return 1 otherwise) and print the order in which people leave and the survivor, using a circular linked list of `malloc`ed nodes. For `5 3` print `out: 3 1 5 2` and then `survivor: 4`. Free every node.',
      starter: `#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

int main(void)
{
    int n, k;
    if (scanf("%d %d", &n, &k) != 2 || n < 1 || k < 1) {
        printf("invalid input\\n");
        return 1;
    }
    /* TODO: build a circular list 1..n, then remove every k-th person,
       printing the order they leave and the survivor; free every node */
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

int main(void)
{
    int n, k;
    if (scanf("%d %d", &n, &k) != 2 || n < 1 || k < 1) {
        printf("invalid input\\n");
        return 1;
    }

    /* Build the ring 1..n, keeping a pointer to the last node. */
    struct node *last = NULL;
    for (int i = 1; i <= n; i++) {
        struct node *p = malloc(sizeof *p);
        if (p == NULL)
            return 1;               /* (a real program would free first) */
        p->value = i;
        if (last == NULL) {
            p->next = p;
        } else {
            p->next = last->next;
            last->next = p;
        }
        last = p;
    }

    /* last->next is the next person to count from. */
    printf("out:");
    while (last->next != last) {
        for (int i = 1; i < k; i++)
            last = last->next;      /* k - 1 steps */
        struct node *dead = last->next;
        last->next = dead->next;
        printf(" %d", dead->value);
        free(dead);
    }
    printf("\\nsurvivor: %d\\n", last->value);
    free(last);
    return 0;
}
`,
      tests: [
        { stdin: '5 3\n' },
        { stdin: '7 2\n' },
        { stdin: '1 1\n', label: 'one person' },
        { stdin: '6 1\n', label: 'k = 1: in order' },
        { stdin: '4 10\n', label: 'k larger than n' },
        { stdin: '0 3\n', label: 'invalid n' },
        { stdin: '3 0\n', label: 'invalid k' },
      ],
      requires: [{ pattern: 'malloc', message: 'Build the circle from nodes allocated with malloc.' }, { pattern: '->\\s*next', message: 'Link the nodes with a next pointer into a circle.' }],
      hints: ['Keep a pointer to the **last** node, as the circular-list program does: `last->next` is where counting starts.', 'To remove the k-th, move `last` forward k − 1 times; the person to remove is `last->next`. Link around it and free it.', 'Stop when one node is left: `last->next == last`. Print and free that one too.'],
      explain: 'Keeping `last` rather than `first` is what makes removal easy: the node before the one leaving is always at hand. For k larger than n the count simply goes round the circle again, with no special case.' },
    { t: 'quiz', id: 'linear-structures-quiz', title: 'Linear structures: assessment', questions: [
      { q: 'A vector holds 1000 elements and has capacity 1024. How many elements does inserting a new value at index 0 move?',
        options: ['0', '1', '1000', '1024'], answer: 2,
        why: 'Every existing element moves one place right to open index 0. There is spare capacity, so no realloc is needed, but the 1000 moves remain.',
        wrong: ['That is appending at the end.', '', '', 'Only elements in use move, not the spare capacity.'] },
      { q: 'What is wrong with `v->data = realloc(v->data, new_cap * sizeof *v->data);`?',
        options: ['Nothing: realloc copies the data', 'If realloc fails it returns NULL, which overwrites the only pointer to the old block', 'realloc frees the block when it succeeds, so v->data dangles', 'sizeof *v->data is the size of a pointer'], answer: 1,
        why: 'On failure the old block is untouched and still allocated, but the assignment has replaced its address with NULL: a leak, and the next access through `v->data` dereferences NULL. Assign to a temporary and copy it only on success.' },
      { q: 'Why does deleting with `struct node **pp` need no special case for the first node?',
        options: ['Because the first node is never deleted', 'Because pp points at the link to change, and for the first node that link is head itself', 'Because free(head) also updates head', 'Because pp is a copy of head'], answer: 1,
        why: '`pp` starts as `&head`. For the first node, `*pp = dead->next` writes to `head`; for any other node, `pp` points at the previous node\'s `next` member. One assignment covers both.' },
      { q: 'What does this print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int s[8], top = 0;
    s[top++] = 1;
    s[top++] = 2;
    s[top++] = 3;
    int a = s[--top];
    s[top++] = 4;
    int b = s[--top];
    int c = s[--top];
    printf("%d %d %d %d\\n", a, b, c, top);
    return 0;
}
`,
        options: ['3 4 2 1', '1 2 4 1', '3 4 2 2', '3 2 4 1'], answer: 0,
        why: 'Last in, first out: 3 is popped, 4 is pushed and popped straight back, then 2 comes off. Only 1 remains, so `top` is 1.' },
      { q: 'What does this print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int data[4], head = 0, count = 0;
    for (int x = 1; x <= 6; x++) {
        if (count == 4) {               /* full: drop the oldest */
            head = (head + 1) % 4;
            count--;
        }
        data[(head + count) % 4] = x;
        count++;
    }
    for (int i = 0; i < count; i++)
        printf("%d ", data[(head + i) % 4]);
    printf("| head %d\\n", head);
    return 0;
}
`,
        options: ['3 4 5 6 | head 2', '1 2 3 4 | head 0', '5 6 3 4 | head 0', '3 4 5 6 | head 0'], answer: 0,
        why: 'Overwrite policy: 5 and 6 replace the two oldest values in slots 0 and 1, and `head` moves to slot 2, which now holds the oldest value, 3. Reading from `head` gives 3 4 5 6.',
        wrong: ['', 'That is the reject policy.', 'That is the order of the slots in the array, not the order of the items.', 'The items are right, but head moved twice.'] },
      { q: 'On x86-64 Linux, where `size_t` is 64 bits, what does this print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    size_t head = 0, cap = 6;
    printf("%zu %zu\\n", (head - 1) % cap, (head + cap - 1) % cap);
    return 0;
}
`,
        options: ['3 5', '5 5', '-1 5', '0 5'], answer: 0,
        why: '`head - 1` wraps to 2^64 − 1, and (2^64 − 1) % 6 is 3, not 5. Adding `cap - 1` never goes below zero, so it gives the slot before 0 correctly: 5.' },
      { q: 'A ring buffer keeps only `head` (next read) and `tail` (next write) over all CAP slots, with no count. What goes wrong?',
        options: ['Indices cannot wrap round', '`head == tail` holds both when it is empty and when it is full', 'It needs malloc for every item', 'Nothing'], answer: 1,
        why: 'After CAP puts, `tail` has come round to `head` again, which is also the empty state. Keep a count, leave one slot unused, or use free-running counters whose difference is the count.' },
      { q: 'A linked queue\'s `dequeue` sets `q->head = n->next` and frees `n`, but never touches `q->tail`. Which input goes wrong?',
        options: ['enqueue 1, enqueue 2, dequeue', 'enqueue 1, dequeue, enqueue 2', 'dequeue on an empty queue', 'enqueue 1, enqueue 2'], answer: 1,
        why: 'When the last node leaves, `tail` still points at it. The next `enqueue` sees a non-NULL `tail` and writes `q->tail->next` into freed memory, and `head` stays NULL: the new node is lost.' },
      { q: 'With a sentinel node `S` in a doubly linked list, which statement is true?',
        options: ['The empty list is S with prev and next NULL', 'S.next is the first node and S.prev the last; an empty list is S pointing to itself', 'S must be freed and reallocated on every insertion', 'Unlinking the first node needs a special case'], answer: 1,
        why: 'The sentinel turns the list into a circle that is never empty of nodes, so every real node has two neighbours and insert and unlink are the same few pointer writes everywhere.' },
    ] },
  ],
};
