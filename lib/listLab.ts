/**
 * Linear structures lab: a deterministic model of the eight C programs in lib/lessons/linear-structures.ts (vector,
 * singly, doubly and circular linked lists, array stack, linked queue, ring buffer, ring-buffer deque).
 * Each program reads commands such as `push 3` from stdin and prints one line per command, then its counters.
 * `simulate` replays the same commands and produces, for every command, the structure after it, the lines of C that
 * did the work, the pointers or cells that changed, the counters and the exact line the C program prints.
 * tests/unit/listLab.test.cjs compiles each program with gcc and the sanitizers and checks the model's output against
 * it, byte for byte, on many command sequences.
 */

export type PresetId = 'vector' | 'slist' | 'dlist' | 'circular' | 'stack' | 'queue' | 'ring' | 'deque';

/** The C program of each preset: what the lab shows (funcs) and the rest of the real, runnable file. */
export const PROGRAMS: Record<PresetId, { includes: string; funcs: string; main: string }> = {
  vector: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `struct vec {
    int *data;
    size_t size;    /* elements in use */
    size_t cap;     /* elements allocated */
};

static long moves, comparisons, reallocs, frees;

/* Resizes the block to new_cap elements. On failure v is unchanged. */
static int vec_reserve(struct vec *v, size_t new_cap)
{
    int *p = realloc(v->data, new_cap * sizeof *p);
    if (p == NULL)
        return -1;              /* v->data is still valid */
    reallocs++;
    v->data = p;
    v->cap = new_cap;
    return 0;
}

/* Inserts x at index i (0..size), moving later elements right. */
static int vec_insert(struct vec *v, size_t i, int x)
{
    if (i > v->size)
        return -1;
    if (v->size == v->cap) {
        size_t new_cap = v->cap ? 2 * v->cap : 1;
        if (vec_reserve(v, new_cap) != 0)
            return -1;
    }
    for (size_t k = v->size; k > i; k--) {
        v->data[k] = v->data[k - 1];
        moves++;
    }
    v->data[i] = x;
    v->size++;
    return 0;
}

static int vec_push(struct vec *v, int x)
{
    return vec_insert(v, v->size, x);
}

/* Removes the element at index i into *out, moving later ones left. */
static int vec_remove(struct vec *v, size_t i, int *out)
{
    if (i >= v->size)
        return -1;
    *out = v->data[i];
    for (size_t k = i; k + 1 < v->size; k++) {
        v->data[k] = v->data[k + 1];
        moves++;
    }
    v->size--;
    return 0;
}

/* The index of the first x, or -1. */
static long vec_find(const struct vec *v, int x)
{
    for (size_t i = 0; i < v->size; i++) {
        comparisons++;
        if (v->data[i] == x)
            return (long)i;
    }
    return -1;
}

static void vec_free(struct vec *v)
{
    if (v->data != NULL)
        frees++;
    free(v->data);
    v->data = NULL;
    v->size = v->cap = 0;
}

/* Gives back the unused capacity. */
static void vec_shrink(struct vec *v)
{
    if (v->size == 0)
        vec_free(v);                /* nothing to keep */
    else if (v->size < v->cap)
        vec_reserve(v, v->size);    /* if it fails, the old block stays */
}

static void show(const struct vec *v)
{
    printf("[");
    for (size_t i = 0; i < v->size; i++)
        printf(i ? " %d" : "%d", v->data[i]);
    printf("] size %zu cap %zu\\n", v->size, v->cap);
}

`,
    main: `int main(void)
{
    struct vec v = { NULL, 0, 0 };
    char cmd[16];
    int i, x;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "push") == 0 && scanf("%d", &x) == 1) {
            printf("push %d: ", x);
            if (vec_push(&v, x) != 0)
                printf("out of memory, ");
            show(&v);
        } else if (strcmp(cmd, "insert") == 0
                   && scanf("%d %d", &i, &x) == 2) {
            printf("insert %d %d: ", i, x);
            if (i < 0 || vec_insert(&v, (size_t)i, x) != 0)
                printf("index out of range\\n");
            else
                show(&v);
        } else if (strcmp(cmd, "remove") == 0 && scanf("%d", &i) == 1) {
            printf("remove %d: ", i);
            if (i < 0 || vec_remove(&v, (size_t)i, &x) != 0) {
                printf("index out of range\\n");
            } else {
                printf("got %d, ", x);
                show(&v);
            }
        } else if (strcmp(cmd, "find") == 0 && scanf("%d", &x) == 1) {
            long at = vec_find(&v, x);
            if (at < 0)
                printf("find %d: not found\\n", x);
            else
                printf("find %d: index %ld\\n", x, at);
        } else if (strcmp(cmd, "shrink") == 0) {
            printf("shrink: ");
            vec_shrink(&v);
            show(&v);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
    }
    vec_free(&v);
    printf("moves %ld, comparisons %ld, reallocs %ld, frees %ld\\n",
           moves, comparisons, reallocs, frees);
    return 0;
}
`,
  },
  slist: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `struct node {
    int value;
    struct node *next;
};

static long visits, mallocs, frees;

static struct node *new_node(int value, struct node *next)
{
    struct node *n = malloc(sizeof *n);
    if (n != NULL) {
        mallocs++;
        n->value = value;
        n->next = next;
    }
    return n;
}

static int push_front(struct node **head, int value)
{
    struct node *n = new_node(value, *head);
    if (n == NULL)
        return -2;
    *head = n;
    return 0;
}

/* Walks to the NULL at the end, then links the new node there. */
static int push_back(struct node **head, int value)
{
    struct node **pp = head;
    while (*pp != NULL) {
        visits++;
        pp = &(*pp)->next;
    }
    *pp = new_node(value, NULL);
    return *pp == NULL ? -2 : 0;
}

static struct node *find(struct node *head, int value)
{
    for (struct node *n = head; n != NULL; n = n->next) {
        visits++;
        if (n->value == value)
            return n;
    }
    return NULL;
}

/* Functions that change the list return 0, -1 if the value is missing
   or -2 if malloc fails. */

/* Links a new node with value y after the first node holding x. */
static int insert_after(struct node *head, int x, int y)
{
    struct node *at = find(head, x);
    if (at == NULL)
        return -1;
    struct node *n = new_node(y, at->next);
    if (n == NULL)
        return -2;
    at->next = n;
    return 0;
}

/* Unlinks and frees the first node holding value. pp points at the
   link to change: head itself, or the next member of the previous node. */
static int delete_value(struct node **head, int value)
{
    for (struct node **pp = head; *pp != NULL; pp = &(*pp)->next) {
        visits++;
        if ((*pp)->value == value) {
            struct node *dead = *pp;
            *pp = dead->next;
            free(dead);
            frees++;
            return 0;
        }
    }
    return -1;
}

static void reverse(struct node **head)
{
    struct node *prev = NULL, *n = *head;
    while (n != NULL) {
        visits++;
        struct node *next = n->next;
        n->next = prev;
        prev = n;
        n = next;
    }
    *head = prev;
}

static void free_all(struct node **head)
{
    while (*head != NULL) {
        struct node *next = (*head)->next;
        free(*head);
        frees++;
        *head = next;
    }
}

static void show(const struct node *head)
{
    for (const struct node *n = head; n != NULL; n = n->next)
        printf("%d -> ", n->value);
    printf("NULL\\n");
}

`,
    main: `int main(void)
{
    struct node *head = NULL;
    char cmd[16];
    int x, y, err;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "push_front") == 0 && scanf("%d", &x) == 1) {
            printf("push_front %d: ", x);
            err = push_front(&head, x);
        } else if (strcmp(cmd, "push_back") == 0 && scanf("%d", &x) == 1) {
            printf("push_back %d: ", x);
            err = push_back(&head, x);
        } else if (strcmp(cmd, "find") == 0 && scanf("%d", &x) == 1) {
            printf("find %d: %s\\n", x, find(head, x) ? "found" : "not found");
            continue;
        } else if (strcmp(cmd, "insert_after") == 0
                   && scanf("%d %d", &x, &y) == 2) {
            printf("insert_after %d %d: ", x, y);
            err = insert_after(head, x, y);
        } else if (strcmp(cmd, "delete") == 0 && scanf("%d", &x) == 1) {
            printf("delete %d: ", x);
            err = delete_value(&head, x);
        } else if (strcmp(cmd, "reverse") == 0) {
            printf("reverse: ");
            reverse(&head);
            err = 0;
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        if (err != 0)
            printf(err == -1 ? "not found, " : "out of memory, ");
        show(head);
    }
    free_all(&head);
    printf("visits %ld, mallocs %ld, frees %ld\\n", visits, mallocs, frees);
    return 0;
}
`,
  },
  dlist: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `struct dnode {
    int value;
    struct dnode *prev, *next;
};

/* The sentinel is a node with no value. An empty list is the sentinel
   linked to itself, so every real node always has two neighbours. */
struct dlist {
    struct dnode head;
};

static long visits, mallocs, frees;

static void dlist_init(struct dlist *l)
{
    l->head.prev = l->head.next = &l->head;
}

/* O(1): links n between two neighbouring nodes a and b. */
static void link_between(struct dnode *n, struct dnode *a, struct dnode *b)
{
    n->prev = a;
    n->next = b;
    a->next = n;
    b->prev = n;
}

/* O(1): unlinks n, whatever its position. No special cases. */
static void unlink_node(struct dnode *n)
{
    n->prev->next = n->next;
    n->next->prev = n->prev;
}

static struct dnode *new_dnode(int value)
{
    struct dnode *n = malloc(sizeof *n);
    if (n != NULL) {
        mallocs++;
        n->value = value;
    }
    return n;
}

static int push_front(struct dlist *l, int value)
{
    struct dnode *n = new_dnode(value);
    if (n == NULL)
        return -1;
    link_between(n, &l->head, l->head.next);
    return 0;
}

static int push_back(struct dlist *l, int value)
{
    struct dnode *n = new_dnode(value);
    if (n == NULL)
        return -1;
    link_between(n, l->head.prev, &l->head);
    return 0;
}

static struct dnode *find(struct dlist *l, int value)
{
    for (struct dnode *n = l->head.next; n != &l->head; n = n->next) {
        visits++;
        if (n->value == value)
            return n;
    }
    return NULL;
}

/* Removes the first or last node into *out. */
static int pop(struct dlist *l, int back, int *out)
{
    struct dnode *n = back ? l->head.prev : l->head.next;
    if (n == &l->head)
        return -1;              /* empty */
    *out = n->value;
    unlink_node(n);
    free(n);
    frees++;
    return 0;
}

static void free_all(struct dlist *l)
{
    struct dnode *n = l->head.next;
    while (n != &l->head) {
        struct dnode *next = n->next;
        free(n);
        frees++;
        n = next;
    }
    dlist_init(l);
}

/* Forwards along next, then backwards along prev. */
static void show(const struct dlist *l)
{
    const struct dnode *n;
    printf("[");
    for (n = l->head.next; n != &l->head; n = n->next)
        printf(n == l->head.next ? "%d" : " %d", n->value);
    printf("] backwards [");
    for (n = l->head.prev; n != &l->head; n = n->prev)
        printf(n == l->head.prev ? "%d" : " %d", n->value);
    printf("]\\n");
}

`,
    main: `int main(void)
{
    struct dlist l;
    char cmd[16];
    int x;

    dlist_init(&l);
    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "push_front") == 0 && scanf("%d", &x) == 1) {
            printf("push_front %d: ", x);
            if (push_front(&l, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "push_back") == 0 && scanf("%d", &x) == 1) {
            printf("push_back %d: ", x);
            if (push_back(&l, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "delete") == 0 && scanf("%d", &x) == 1) {
            struct dnode *n = find(&l, x);
            printf("delete %d: ", x);
            if (n == NULL) {
                printf("not found, ");
            } else {
                unlink_node(n);
                free(n);
                frees++;
            }
        } else if (strcmp(cmd, "pop_front") == 0
                   || strcmp(cmd, "pop_back") == 0) {
            printf("%s: ", cmd);
            if (pop(&l, strcmp(cmd, "pop_back") == 0, &x) != 0)
                printf("empty, ");
            else
                printf("got %d, ", x);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(&l);
    }
    free_all(&l);
    printf("visits %ld, mallocs %ld, frees %ld\\n", visits, mallocs, frees);
    return 0;
}
`,
  },
  circular: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `struct node {
    int value;
    struct node *next;
};

/* Only the last node is kept: last->next is the first one.
   An empty ring is last == NULL. */
static long steps, mallocs, frees;

/* Adds a node at the end of the round: after last, before the first. */
static int add(struct node **last, int value)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    mallocs++;
    n->value = value;
    if (*last == NULL) {
        n->next = n;            /* a ring of one points to itself */
    } else {
        n->next = (*last)->next;
        (*last)->next = n;
    }
    *last = n;
    return 0;
}

/* Round robin: the first node takes its turn and moves to the end. */
static int tick(struct node **last)
{
    if (*last == NULL)
        return -1;
    *last = (*last)->next;      /* the old first is now last */
    steps++;
    return (*last)->value;
}

/* Counts k nodes from the first and removes the k-th (k >= 1).
   The node after it becomes the first: the next count starts there. */
static int remove_kth(struct node **last, int k, int *out)
{
    if (*last == NULL)
        return -1;
    struct node *before = *last;
    for (int i = 1; i < k; i++) {
        before = before->next;
        steps++;
    }
    struct node *dead = before->next;
    *out = dead->value;
    if (dead == before) {
        *last = NULL;           /* it was the only node */
    } else {
        before->next = dead->next;
        *last = before;
    }
    free(dead);
    frees++;
    return 0;
}

/* A ring has no NULL: stop when the walk is back where it started. */
static void show(const struct node *last)
{
    if (last == NULL) {
        printf("(empty)\\n");
        return;
    }
    const struct node *n = last->next;
    do {
        printf("%d -> ", n->value);
        n = n->next;
    } while (n != last->next);
    printf("(back to %d)\\n", n->value);
}

static void free_all(struct node **last)
{
    if (*last == NULL)
        return;
    struct node *n = (*last)->next;
    (*last)->next = NULL;       /* break the ring: now it ends */
    while (n != NULL) {
        struct node *next = n->next;
        free(n);
        frees++;
        n = next;
    }
    *last = NULL;
}

`,
    main: `int main(void)
{
    struct node *last = NULL;
    char cmd[16];
    int x, out;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "add") == 0 && scanf("%d", &x) == 1) {
            printf("add %d: ", x);
            if (add(&last, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "tick") == 0) {
            printf("tick: ");
            if (last == NULL)
                printf("empty, ");
            else
                printf("%d runs, ", tick(&last));
        } else if (strcmp(cmd, "remove") == 0 && scanf("%d", &x) == 1) {
            printf("remove %d: ", x);
            if (x < 1)
                printf("k must be at least 1, ");
            else if (remove_kth(&last, x, &out) != 0)
                printf("empty, ");
            else
                printf("out goes %d, ", out);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(last);
    }
    free_all(&last);
    printf("steps %ld, mallocs %ld, frees %ld\\n", steps, mallocs, frees);
    return 0;
}
`,
  },
  stack: {
    includes: `#include <stdio.h>
#include <string.h>
`,
    funcs: `#define STACK_CAP 4

struct stack {
    int items[STACK_CAP];
    int top;                    /* number of items; next free slot */
};

static long overflows, underflows;

static int push(struct stack *s, int x)
{
    if (s->top == STACK_CAP) {
        overflows++;
        return -1;              /* full: refuse, never write past */
    }
    s->items[s->top++] = x;
    return 0;
}

static int pop(struct stack *s, int *out)
{
    if (s->top == 0) {
        underflows++;
        return -1;              /* empty: nothing to give */
    }
    *out = s->items[--s->top];
    return 0;
}

static int peek(const struct stack *s, int *out)
{
    if (s->top == 0)
        return -1;
    *out = s->items[s->top - 1];
    return 0;
}

static void show(const struct stack *s)
{
    printf("bottom [");
    for (int i = 0; i < s->top; i++)
        printf(i ? " %d" : "%d", s->items[i]);
    printf("] top\\n");
}

`,
    main: `int main(void)
{
    struct stack s = { .top = 0 };
    char cmd[16];
    int x;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "push") == 0 && scanf("%d", &x) == 1) {
            printf("push %d: ", x);
            if (push(&s, x) != 0)
                printf("overflow, ");
        } else if (strcmp(cmd, "pop") == 0) {
            printf("pop: ");
            if (pop(&s, &x) != 0)
                printf("underflow, ");
            else
                printf("got %d, ", x);
        } else if (strcmp(cmd, "peek") == 0) {
            printf("peek: ");
            if (peek(&s, &x) != 0)
                printf("empty, ");
            else
                printf("top is %d, ", x);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(&s);
    }
    printf("overflows %ld, underflows %ld\\n", overflows, underflows);
    return 0;
}
`,
  },
  queue: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `struct qnode {
    int value;
    struct qnode *next;
};

/* Nodes leave at head and join at tail: first in, first out. */
struct queue {
    struct qnode *head, *tail;
    size_t count;
};

static long mallocs, frees;

/* O(1): the tail pointer saves walking the whole list. */
static int enqueue(struct queue *q, int value)
{
    struct qnode *n = malloc(sizeof *n);
    if (n == NULL)
        return -1;
    mallocs++;
    n->value = value;
    n->next = NULL;
    if (q->tail == NULL)
        q->head = n;            /* the queue was empty */
    else
        q->tail->next = n;
    q->tail = n;
    q->count++;
    return 0;
}

static int dequeue(struct queue *q, int *out)
{
    struct qnode *n = q->head;
    if (n == NULL)
        return -1;
    *out = n->value;
    q->head = n->next;
    if (q->head == NULL)
        q->tail = NULL;         /* now empty: tail must not dangle */
    free(n);
    frees++;
    q->count--;
    return 0;
}

static void free_all(struct queue *q)
{
    int ignored;
    while (dequeue(q, &ignored) == 0)
        ;
}

static void show(const struct queue *q)
{
    printf("front [");
    for (const struct qnode *n = q->head; n != NULL; n = n->next)
        printf(n == q->head ? "%d" : " %d", n->value);
    printf("] back, %zu waiting\\n", q->count);
}

`,
    main: `int main(void)
{
    struct queue q = { NULL, NULL, 0 };
    char cmd[16];
    int x;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "enqueue") == 0 && scanf("%d", &x) == 1) {
            printf("enqueue %d: ", x);
            if (enqueue(&q, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "dequeue") == 0) {
            printf("dequeue: ");
            if (dequeue(&q, &x) != 0)
                printf("empty, ");
            else
                printf("serve %d, ", x);
        } else if (strcmp(cmd, "peek") == 0) {
            printf("peek: ");
            if (q.head == NULL)
                printf("empty, ");
            else
                printf("next is %d, ", q.head->value);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(&q);
    }
    free_all(&q);
    printf("mallocs %ld, frees %ld\\n", mallocs, frees);
    return 0;
}
`,
  },
  ring: {
    includes: `#include <stdio.h>
#include <string.h>
`,
    funcs: `#define RING_CAP 4

/* head is the oldest item; the next free slot is (head + count) % CAP.
   count tells full (count == CAP) from empty (count == 0). */
struct ring {
    int data[RING_CAP];
    int head;
    int count;
};

static long dropped, overwritten;

/* Reject policy: a full ring refuses the new item. */
static int put(struct ring *r, int x)
{
    if (r->count == RING_CAP) {
        dropped++;
        return -1;
    }
    r->data[(r->head + r->count) % RING_CAP] = x;
    r->count++;
    return 0;
}

/* Overwrite policy: a full ring loses its oldest item instead. */
static void put_overwrite(struct ring *r, int x)
{
    if (r->count == RING_CAP) {
        r->data[r->head] = x;   /* the oldest slot gets the newest */
        r->head = (r->head + 1) % RING_CAP;
        overwritten++;
        return;
    }
    put(r, x);
}

static int get(struct ring *r, int *out)
{
    if (r->count == 0)
        return -1;
    *out = r->data[r->head];
    r->head = (r->head + 1) % RING_CAP;
    r->count--;
    return 0;
}

/* The items oldest first, then every slot ('.' = free). */
static void show(const struct ring *r)
{
    printf("[");
    for (int i = 0; i < r->count; i++)
        printf(i ? " %d" : "%d", r->data[(r->head + i) % RING_CAP]);
    printf("] slots");
    for (int s = 0; s < RING_CAP; s++) {
        int age = (s - r->head + RING_CAP) % RING_CAP;
        if (age < r->count)
            printf(" %d", r->data[s]);
        else
            printf(" .");
    }
    printf(" head %d count %d\\n", r->head, r->count);
}

`,
    main: `int main(void)
{
    struct ring r = { .head = 0, .count = 0 };
    char cmd[16];
    int x;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "put") == 0 && scanf("%d", &x) == 1) {
            printf("put %d: ", x);
            if (put(&r, x) != 0)
                printf("full, dropped, ");
        } else if (strcmp(cmd, "put_overwrite") == 0
                   && scanf("%d", &x) == 1) {
            printf("put_overwrite %d: ", x);
            put_overwrite(&r, x);
        } else if (strcmp(cmd, "get") == 0) {
            printf("get: ");
            if (get(&r, &x) != 0)
                printf("empty, ");
            else
                printf("got %d, ", x);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(&r);
    }
    printf("dropped %ld, overwritten %ld\\n", dropped, overwritten);
    return 0;
}
`,
  },
  deque: {
    includes: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
`,
    funcs: `/* A ring buffer that grows: items are data[head], data[head + 1], ...
   (indices modulo cap). Both ends are O(1). */
struct deque {
    int *data;
    size_t cap, head, count;
};

static long moves, mallocs, frees;

/* Copies the items, oldest first, into a block twice as big. */
static int grow(struct deque *d)
{
    size_t new_cap = d->cap ? 2 * d->cap : 4;
    int *p = malloc(new_cap * sizeof *p);
    if (p == NULL)
        return -1;              /* d is unchanged */
    mallocs++;
    for (size_t i = 0; i < d->count; i++) {
        p[i] = d->data[(d->head + i) % d->cap];
        moves++;
    }
    free(d->data);
    if (d->data != NULL)
        frees++;
    d->data = p;
    d->cap = new_cap;
    d->head = 0;
    return 0;
}

static int push_back(struct deque *d, int x)
{
    if (d->count == d->cap && grow(d) != 0)
        return -1;
    d->data[(d->head + d->count) % d->cap] = x;
    d->count++;
    return 0;
}

static int push_front(struct deque *d, int x)
{
    if (d->count == d->cap && grow(d) != 0)
        return -1;
    d->head = (d->head + d->cap - 1) % d->cap;  /* one step back */
    d->data[d->head] = x;
    d->count++;
    return 0;
}

static int pop_front(struct deque *d, int *out)
{
    if (d->count == 0)
        return -1;
    *out = d->data[d->head];
    d->head = (d->head + 1) % d->cap;
    d->count--;
    return 0;
}

static int pop_back(struct deque *d, int *out)
{
    if (d->count == 0)
        return -1;
    *out = d->data[(d->head + d->count - 1) % d->cap];
    d->count--;
    return 0;
}

static void show(const struct deque *d)
{
    printf("[");
    for (size_t i = 0; i < d->count; i++)
        printf(i ? " %d" : "%d", d->data[(d->head + i) % d->cap]);
    printf("] head %zu count %zu cap %zu\\n", d->head, d->count, d->cap);
}

`,
    main: `int main(void)
{
    struct deque d = { NULL, 0, 0, 0 };
    char cmd[16];
    int x;

    while (scanf("%15s", cmd) == 1) {
        if (strcmp(cmd, "push_front") == 0 && scanf("%d", &x) == 1) {
            printf("push_front %d: ", x);
            if (push_front(&d, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "push_back") == 0 && scanf("%d", &x) == 1) {
            printf("push_back %d: ", x);
            if (push_back(&d, x) != 0)
                printf("out of memory, ");
        } else if (strcmp(cmd, "pop_front") == 0) {
            printf("pop_front: ");
            if (pop_front(&d, &x) != 0)
                printf("empty, ");
            else
                printf("got %d, ", x);
        } else if (strcmp(cmd, "pop_back") == 0) {
            printf("pop_back: ");
            if (pop_back(&d, &x) != 0)
                printf("empty, ");
            else
                printf("got %d, ", x);
        } else {
            printf("unknown command %s\\n", cmd);
            break;
        }
        show(&d);
    }
    free(d.data);
    if (d.data != NULL)
        frees++;
    printf("moves %ld, mallocs %ld, frees %ld\\n", moves, mallocs, frees);
    return 0;
}
`,
  },
};

/** The whole program, as the lesson's example shows it and gcc compiles it. */
export const fullSource = (p: PresetId) => `${PROGRAMS[p].includes}\n${PROGRAMS[p].funcs}${PROGRAMS[p].main}`;

/** Commands each program understands, with the number of integer arguments. */
export const COMMANDS: Record<PresetId, Record<string, number>> = {
  vector: { push: 1, insert: 2, remove: 1, find: 1, shrink: 0 },
  slist: { push_front: 1, push_back: 1, find: 1, insert_after: 2, delete: 1, reverse: 0 },
  dlist: { push_front: 1, push_back: 1, delete: 1, pop_front: 0, pop_back: 0 },
  circular: { add: 1, tick: 0, remove: 1 },
  stack: { push: 1, pop: 0, peek: 0 },
  queue: { enqueue: 1, dequeue: 0, peek: 0 },
  ring: { put: 1, put_overwrite: 1, get: 0 },
  deque: { push_front: 1, push_back: 1, pop_front: 0, pop_back: 0 },
};

export const PRESETS: { id: PresetId; title: string; ops: string; blurb: string }[] = [
  { id: 'vector', title: 'Vector', ops: 'push 3, push 5, insert 0 9, push 7, push 1, remove 0, find 7, find 4, shrink',
    blurb: 'A growable array: capacity doubles with realloc; inserting or removing in the middle moves the later elements.' },
  { id: 'slist', title: 'Singly linked list', ops: 'push_front 2, push_front 1, push_back 4, insert_after 2 3, find 3, delete 1, delete 9, reverse',
    blurb: 'Nodes linked by next. Deletion walks a pointer to the link that must change, so the head needs no special case.' },
  { id: 'dlist', title: 'Doubly linked list', ops: 'push_back 1, push_back 2, push_front 0, delete 1, pop_back, pop_front, pop_front',
    blurb: 'prev and next on every node, and a sentinel S: insert and unlink are four and two pointer writes, never a special case.' },
  { id: 'circular', title: 'Circular list', ops: 'add 1, add 2, add 3, add 4, add 5, tick, remove 3, remove 3, remove 3, remove 3',
    blurb: 'The last node points back to the first. tick is a round-robin turn; remove 3 is one Josephus elimination.' },
  { id: 'stack', title: 'Stack', ops: 'push 1, push 2, push 3, push 4, push 5, peek, pop, pop, pop, pop, pop',
    blurb: 'An array of 4 with a top index: last in, first out. A full push is an overflow and an empty pop an underflow; both are refused.' },
  { id: 'queue', title: 'Queue', ops: 'enqueue 101, enqueue 102, enqueue 103, dequeue, peek, enqueue 104, dequeue, dequeue, dequeue, dequeue',
    blurb: 'A service line: tickets join at the tail and are served from the head, first in, first out, both in O(1).' },
  { id: 'ring', title: 'Ring buffer', ops: 'put 1, put 2, put 3, get, get, put 4, put 5, put 6, put 7, put_overwrite 8, get',
    blurb: 'A fixed array of 4 used in a circle: indices wrap with %. A count tells full from empty. Full: reject or overwrite the oldest.' },
  { id: 'deque', title: 'Deque', ops: 'push_back 1, push_front 0, push_front -1, push_back 2, push_back 3, pop_front, pop_back',
    blurb: 'A ring buffer that grows: push and pop at both ends in O(1); when full, the items are copied in order into a block twice as big.' },
];

export type Op = { name: string; args: number[]; text: string };

/** Splits `push 3, pop` (commas, semicolons or new lines) into commands, checking names and arguments. */
export function parseOps(preset: PresetId, text: string): { ops: Op[] } | { error: string } {
  const cmds = COMMANDS[preset];
  const parts = text.split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
  if (parts.length > 40) return { error: `At most 40 commands (there are ${parts.length}).` };
  const ops: Op[] = [];
  for (const p of parts) {
    const [name, ...rest] = p.split(/\s+/);
    if (!(name in cmds)) return { error: `"${name}" is not a command here. Use: ${Object.keys(cmds).join(', ')}.` };
    if (rest.length !== cmds[name]) return { error: `${name} takes ${cmds[name] === 0 ? 'no number' : cmds[name] === 1 ? 'one number' : 'two numbers'} (in "${p}").` };
    const args: number[] = [];
    for (const a of rest) {
      if (!/^-?\d{1,4}$/.test(a)) return { error: `"${a}" in "${p}" is not a whole number from -9999 to 9999.` };
      args.push(Number(a));
    }
    ops.push({ name, args, text: [name, ...args].join(' ') });
  }
  return { ops };
}

/** The input the real program reads for these commands. */
export const toStdin = (ops: Op[]) => ops.map(o => o.text + '\n').join('');

export type NodeBox = { id: number; value: number | null; next: number | null; prev?: number | null };
export type State =
  | { kind: 'array'; cells: (number | null)[]; size: number; cap: number; head?: number }
  | { kind: 'nodes'; nodes: NodeBox[]; vars: Record<string, number | null>; doubly?: boolean; circular?: boolean };

export type Step = {
  title: string;              // the command, or "start" / "end of input"
  lines: number[];            // 1-based lines of PROGRAMS[p].funcs that did the work
  note: string;
  state: State;
  changes: string[];          // what differs from the previous step's state
  counters: Record<string, number>;
  out: string;                // the line(s) the program printed for this step
};

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** The 1-based line of `funcs` holding `marker`, searching from the line holding `after` (if given). */
export function lineOf(p: PresetId, marker: string, after?: string): number {
  const ls = PROGRAMS[p].funcs.split('\n');
  const from = after === undefined ? 0 : ls.findIndex(l => l.includes(after));
  const i = ls.findIndex((l, k) => k >= from && l.includes(marker));
  if (from < 0 || i < 0) throw new Error(`listLab: no line "${marker}" in ${p}`);
  return i + 1;
}

/* ───────────────────────── shared formatting (as the C show functions print) ───────────────────────── */

const name = (id: number | null, sentinel = false) => (id === null ? 'NULL' : sentinel && id === 0 ? 'S' : `#${id}`);

/** What differs between two states: pointer variables, nodes created or freed, next/prev links, cells, sizes. */
export function diff(a: State, b: State): string[] {
  const out: string[] = [];
  if (a.kind === 'array' && b.kind === 'array') {
    if (a.cap !== b.cap) out.push(`capacity ${a.cap} → ${b.cap}`);
    for (let i = 0; i < b.cells.length; i++) {
      const x = i < a.cells.length ? a.cells[i] : null, y = b.cells[i];
      if (x !== y) out.push(`[${i}]: ${x ?? 'free'} → ${y ?? 'free'}`);
    }
    if (a.size !== b.size) out.push(`${b.head === undefined ? 'size' : 'count'} ${a.size} → ${b.size}`);
    if (a.head !== b.head && b.head !== undefined) out.push(`head ${a.head} → ${b.head}`);
    return out;
  }
  if (a.kind === 'nodes' && b.kind === 'nodes') {
    const s = !!b.doubly;
    for (const k of Object.keys(b.vars)) if (a.vars[k] !== b.vars[k]) out.push(`${k}: ${name(a.vars[k], s)} → ${name(b.vars[k], s)}`);
    const before = new Map(a.nodes.map(n => [n.id, n]));
    const after = new Map(b.nodes.map(n => [n.id, n]));
    for (const n of b.nodes) {
      const o = before.get(n.id);
      if (!o) { out.push(`${name(n.id)} allocated (value ${n.value})`); continue; }
      if (o.next !== n.next) out.push(`${name(n.id, s)}.next: ${name(o.next, s)} → ${name(n.next, s)}`);
      if (s && o.prev !== n.prev) out.push(`${name(n.id, s)}.prev: ${name(o.prev ?? null, s)} → ${name(n.prev ?? null, s)}`);
    }
    for (const n of a.nodes) if (!after.has(n.id)) out.push(`${name(n.id)} freed (value ${n.value})`);
  }
  return out;
}

/** The nodes in list order, following next from the first (for drawing). */
export function order(s: Extract<State, { kind: 'nodes' }>): NodeBox[] {
  const by = new Map(s.nodes.map(n => [n.id, n]));
  const first = s.doubly ? by.get(0)?.next ?? null : s.circular ? (s.vars.last === null ? null : by.get(s.vars.last)!.next) : s.vars.head;
  const out: NodeBox[] = [];
  for (let id = first; id !== null && out.length < s.nodes.length; id = by.get(id)!.next) {
    if (s.doubly && id === 0) break;
    out.push(by.get(id)!);
    if (s.circular && by.get(id)!.next === first) break;
  }
  return out;
}

const joinSp = (xs: (number | null)[]) => xs.join(' ');

/* ───────────────────────── the simulations ───────────────────────── */

type Ctx = {
  p: PresetId; st: State; c: Record<string, number>; steps: Step[];
};
const push = (x: Ctx, title: string, lines: number[], note: string, out: string) => {
  const prev = x.steps.length ? x.steps[x.steps.length - 1].state : x.st;
  const state = clone(x.st);
  x.steps.push({ title, lines, note, state, changes: x.steps.length ? diff(prev, state) : [], counters: { ...x.c }, out });
};
const countersLine = (c: Record<string, number>) => Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ') + '\n';

function vector(ops: Op[]): Step[] {
  const p: PresetId = 'vector';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Extract<State, { kind: 'array' }> = { kind: 'array', cells: [], size: 0, cap: 0 };
  const x: Ctx = { p, st, c: { moves: 0, comparisons: 0, reallocs: 0, frees: 0 }, steps: [] };
  const show = () => `[${joinSp(st.cells.slice(0, st.size))}] size ${st.size} cap ${st.cap}\n`;
  push(x, 'start', [L('struct vec {'), L('size_t cap;')], 'An empty vector: data is NULL, size and capacity are 0. Nothing is allocated yet.', '');
  const insert = (i: number, v: number) => {
    let grew = false;
    if (st.size === st.cap) {
      const nc = st.cap ? 2 * st.cap : 1;
      st.cells = [...st.cells, ...Array(nc - st.cap).fill(null)];
      st.cap = nc; x.c.reallocs++; grew = true;
    }
    const moved = st.size - i;
    for (let k = st.size; k > i; k--) st.cells[k] = st.cells[k - 1];
    x.c.moves += moved;
    st.cells[i] = v; st.size++;
    return { grew, moved };
  };
  for (const o of ops) {
    const [a, b] = o.args;
    if (o.name === 'push' || o.name === 'insert') {
      const i = o.name === 'push' ? st.size : a, v = o.name === 'push' ? a : b;
      const head = o.name === 'push' ? `push ${a}: ` : `insert ${a} ${b}: `;
      if (o.name === 'insert' && (i < 0 || i > st.size)) {
        push(x, o.text, [L('if (i > v->size)')], `Index ${i} is outside 0..${st.size} (a new element may go at most at the end), so nothing changes.`, `${head}index out of range\n`);
        continue;
      }
      const oldCap = st.cap;
      const r = insert(i, v);
      const lines = [...(r.grew ? [L('size_t new_cap = v->cap'), L('int *p = realloc(v->data')] : []), ...(r.moved ? [L('v->data[k] = v->data[k - 1];')] : []), L('v->data[i] = x;')];
      const why = r.grew ? `The vector was full (size = capacity = ${oldCap}), so realloc grows the block to ${st.cap} elements first; realloc may copy the old ${oldCap} element${oldCap === 1 ? '' : 's'} to a new place. ` : '';
      const mv = r.moved ? `${r.moved} element${r.moved === 1 ? '' : 's'} move${r.moved === 1 ? 's' : ''} one place right to open index ${i}. ` : '';
      push(x, o.text, lines, `${why}${mv}${v} is stored at index ${i}.`, head + show());
    } else if (o.name === 'remove') {
      if (a < 0 || a >= st.size) {
        push(x, o.text, [L('if (i >= v->size)')], `Index ${a} is not in use (size is ${st.size}): nothing is removed.`, `remove ${a}: index out of range\n`);
        continue;
      }
      const got = st.cells[a] as number, moved = st.size - 1 - a;
      for (let k = a; k + 1 < st.size; k++) st.cells[k] = st.cells[k + 1];
      x.c.moves += moved; st.size--; st.cells[st.size] = null;
      push(x, o.text, [L('*out = v->data[i];'), ...(moved ? [L('v->data[k] = v->data[k + 1];')] : []), L('v->size--;')],
        `${got} is copied out; ${moved ? `${moved} later element${moved === 1 ? '' : 's'} move${moved === 1 ? 's' : ''} one place left to close the gap` : 'it was the last element, so nothing moves'}. The capacity stays ${st.cap}.`, `remove ${a}: got ${got}, ${show()}`);
    } else if (o.name === 'find') {
      const at = st.cells.slice(0, st.size).indexOf(a);
      x.c.comparisons += at < 0 ? st.size : at + 1;
      push(x, o.text, [L('if (v->data[i] == x)'), at < 0 ? L('return -1;', 'static long vec_find') : L('return (long)i;')],
        at < 0 ? `Every one of the ${st.size} elements is compared with ${a}: not found.` : `${at + 1} comparison${at ? 's' : ''}: ${a} is at index ${at}.`, at < 0 ? `find ${a}: not found\n` : `find ${a}: index ${at}\n`);
    } else if (o.name === 'shrink') {
      if (st.size === 0) {
        if (st.cap > 0) x.c.frees++;
        st.cells = []; st.cap = 0;
        push(x, o.text, [L('vec_free(v);'), L('if (v->data != NULL)', 'static void vec_free'), L('v->data = NULL;', 'static void vec_free')], 'The vector is empty, so vec_free releases its block and sets data to NULL. (With nothing allocated, free(NULL) does nothing and no free is counted.)', `shrink: ${show()}`);
      } else if (st.size < st.cap) {
        const old = st.cap;
        st.cells = st.cells.slice(0, st.size); st.cap = st.size; x.c.reallocs++;
        push(x, o.text, [L('vec_reserve(v, v->size);')], `realloc shrinks the block from ${old} to ${st.size} elements. If that ever failed, the old, larger block would simply stay.`, `shrink: ${show()}`);
      } else {
        push(x, o.text, [L('else if (v->size < v->cap)')], 'size equals capacity: there is nothing to give back.', `shrink: ${show()}`);
      }
    }
  }
  const had = st.cap > 0;
  if (had) x.c.frees++;
  st.cells = []; st.size = 0; st.cap = 0;
  push(x, 'end of input', [L('free(v->data);', 'static void vec_free')], had ? 'vec_free releases the one block; the counters are printed.' : 'No block is allocated (free(NULL) is allowed and does nothing); the counters are printed.', countersLine(x.c));
  return x.steps;
}

type Nodes = Extract<State, { kind: 'nodes' }>;
const byId = (st: Nodes, id: number) => st.nodes.find(n => n.id === id)!;
const s = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function slist(ops: Op[]): Step[] {
  const p: PresetId = 'slist';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Nodes = { kind: 'nodes', nodes: [], vars: { head: null } };
  const x: Ctx = { p, st, c: { visits: 0, mallocs: 0, frees: 0 }, steps: [] };
  const seq = () => order(st);
  const show = () => seq().map(n => `${n.value} -> `).join('') + 'NULL\n';
  const alloc = (value: number, next: number | null) => { x.c.mallocs++; const id = x.c.mallocs; st.nodes.push({ id, value, next }); return id; };
  push(x, 'start', [L('struct node {'), L('struct node *next;')], 'An empty list is just head == NULL: no node exists yet.', '');
  for (const o of ops) {
    const [a, b] = o.args, list = seq();
    if (o.name === 'push_front') {
      st.vars.head = alloc(a, st.vars.head);
      push(x, o.text, [L('struct node *n = malloc(sizeof *n);'), L('struct node *n = new_node(value, *head);'), L('*head = n;')],
        `malloc gives a new node; its next is the old first node${list.length ? ` (${list[0].value})` : ' (NULL)'}, and head now points to it. No other node is touched: O(1).`, `push_front ${a}: ${show()}`);
    } else if (o.name === 'push_back') {
      x.c.visits += list.length;
      const id = alloc(a, null);
      if (list.length) byId(st, list[list.length - 1].id).next = id; else st.vars.head = id;
      push(x, o.text, [...(list.length ? [L('pp = &(*pp)->next;')] : []), L('*pp = new_node(value, NULL);')],
        list.length ? `pp walks past all ${s(list.length, 'node')} to the NULL in the last node's next, and the new node is linked there. Without a tail pointer this is O(n).` : 'The list is empty, so pp still points at head itself: head becomes the new node.', `push_back ${a}: ${show()}`);
    } else if (o.name === 'find') {
      const at = list.findIndex(n => n.value === a);
      x.c.visits += at < 0 ? list.length : at + 1;
      push(x, o.text, [L('if (n->value == value)'), at < 0 ? L('return NULL;', 'static struct node *find') : L('return n;', 'static struct node *find')],
        at < 0 ? `All ${s(list.length, 'node')} visited, following next until NULL: ${a} is not there.` : `Visited ${s(at + 1, 'node')} from head: ${a} found. A list has no index, so finding is always a walk.`, `find ${a}: ${at < 0 ? 'not found' : 'found'}\n`);
    } else if (o.name === 'insert_after') {
      const at = list.findIndex(n => n.value === a);
      x.c.visits += at < 0 ? list.length : at + 1;
      if (at < 0) {
        push(x, o.text, [L('struct node *at = find(head, x);'), L('return -1;', 'static int insert_after')], `${a} is not in the list, so there is nowhere to insert: nothing is allocated.`, `insert_after ${a} ${b}: not found, ${show()}`);
        continue;
      }
      const node = byId(st, list[at].id);
      node.next = alloc(b, node.next);
      push(x, o.text, [L('struct node *at = find(head, x);'), L('struct node *n = new_node(y, at->next);'), L('at->next = n;')],
        `After finding ${a}, two pointer writes do the insertion: the new node's next takes ${a}'s old next, then ${a}'s next points to the new node. No element moves.`, `insert_after ${a} ${b}: ${show()}`);
    } else if (o.name === 'delete') {
      const at = list.findIndex(n => n.value === a);
      x.c.visits += at < 0 ? list.length : at + 1;
      if (at < 0) {
        push(x, o.text, [L('if ((*pp)->value == value)'), L('return -1;', 'static int delete_value')], `pp reaches the final NULL without finding ${a}: nothing is freed.`, `delete ${a}: not found, ${show()}`);
        continue;
      }
      const dead = list[at];
      if (at === 0) st.vars.head = dead.next; else byId(st, list[at - 1].id).next = dead.next;
      st.nodes = st.nodes.filter(n => n.id !== dead.id); x.c.frees++;
      push(x, o.text, [L('if ((*pp)->value == value)'), L('*pp = dead->next;'), L('free(dead);')],
        `pp points at the link that leads to ${a}: ${at === 0 ? 'here head itself' : `the next member of node ${list[at - 1].value}`}. One write, *pp = dead->next, skips the node; then it is freed. The same code handles the head.`, `delete ${a}: ${show()}`);
    } else if (o.name === 'reverse') {
      x.c.visits += list.length;
      for (let i = 0; i < list.length; i++) byId(st, list[i].id).next = i ? list[i - 1].id : null;
      st.vars.head = list.length ? list[list.length - 1].id : null;
      push(x, o.text, [L('n->next = prev;'), L('*head = prev;')],
        list.length ? `One pass: every node's next is turned to point at the node before it (${s(list.length, 'next pointer')} rewritten), and head takes the old last node. No node is allocated or moved.` : 'An empty list reverses to itself: the loop does not run.', `reverse: ${show()}`);
    }
  }
  const n = seq().length;
  x.c.frees += n; st.nodes = []; st.vars.head = null;
  push(x, 'end of input', [L('struct node *next = (*head)->next;'), L('free(*head);', 'static void free_all')], `free_all saves each next pointer before freeing the node (${s(n, 'free')}), so every malloc has its free.`, countersLine(x.c));
  return x.steps;
}

function dlist(ops: Op[]): Step[] {
  const p: PresetId = 'dlist';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Nodes = { kind: 'nodes', nodes: [{ id: 0, value: null, next: 0, prev: 0 }], vars: {}, doubly: true };
  const x: Ctx = { p, st, c: { visits: 0, mallocs: 0, frees: 0 }, steps: [] };
  const seq = () => order(st);
  const show = () => { const q = seq().map(n => n.value); return `[${joinSp(q)}] backwards [${joinSp([...q].reverse())}]\n`; };
  const between = (id: number, a: number, b: number) => { const n = byId(st, id); n.prev = a; n.next = b; byId(st, a).next = id; byId(st, b).prev = id; };
  const unlink = (id: number) => { const n = byId(st, id); byId(st, n.prev!).next = n.next; byId(st, n.next!).prev = n.prev!; st.nodes = st.nodes.filter(m => m.id !== id); x.c.frees++; };
  push(x, 'start', [L('l->head.prev = l->head.next = &l->head;')], 'dlist_init: the sentinel S points to itself both ways. That is the empty list; S is never freed and holds no value.', '');
  for (const o of ops) {
    const [a] = o.args, list = seq();
    if (o.name === 'push_front' || o.name === 'push_back') {
      x.c.mallocs++; const id = x.c.mallocs; st.nodes.push({ id, value: a, next: null, prev: null });
      const front = o.name === 'push_front';
      if (front) between(id, 0, byId(st, 0).next!); else between(id, byId(st, 0).prev!, 0);
      push(x, o.text, [L(front ? 'link_between(n, &l->head, l->head.next);' : 'link_between(n, l->head.prev, &l->head);'), L('a->next = n;'), L('b->prev = n;')],
        `link_between writes four pointers: the new node's prev and next, and the neighbours' next and prev. ${front ? 'Its neighbours are S and the old first node' : 'Its neighbours are the old last node (S.prev) and S'}${list.length ? '' : ', which here are both S'}.`, `${o.text}: ${show()}`);
    } else if (o.name === 'delete') {
      const at = list.findIndex(n => n.value === a);
      x.c.visits += at < 0 ? list.length : at + 1;
      if (at < 0) { push(x, o.text, [L('if (n->value == value)', 'static struct dnode *find'), L('return NULL;', 'static struct dnode *find')], `find walks forwards until it is back at S: ${a} is not in the list.`, `delete ${a}: not found, ${show()}`); continue; }
      unlink(list[at].id);
      push(x, o.text, [L('if (n->value == value)', 'static struct dnode *find'), L('n->prev->next = n->next;'), L('n->next->prev = n->prev;')],
        `Finding ${a} takes a walk; removing it does not: the node knows both neighbours, so two pointer writes unlink it, wherever it is. Then it is freed.`, `delete ${a}: ${show()}`);
    } else {
      const back = o.name === 'pop_back';
      if (!list.length) { push(x, o.text, [L('if (n == &l->head)')], 'The neighbour of S is S itself: the list is empty.', `${o.name}: empty, ${show()}`); continue; }
      const n = back ? list[list.length - 1] : list[0];
      unlink(n.id);
      push(x, o.text, [L('struct dnode *n = back ? l->head.prev : l->head.next;'), L('unlink_node(n);', 'static int pop'), L('free(n);', 'static int pop')],
        `The ${back ? 'last node is S.prev' : 'first node is S.next'}: no walk is needed at either end. It is unlinked with two writes and freed.`, `${o.name}: got ${n.value}, ${show()}`);
    }
  }
  const n = seq().length;
  x.c.frees += n; st.nodes = [{ id: 0, value: null, next: 0, prev: 0 }];
  push(x, 'end of input', [L('free(n);', 'static void free_all'), L('dlist_init(l);', 'static void free_all')], `free_all walks from S.next back round to S freeing ${s(n, 'node')}, then makes the list empty again. S itself was never allocated.`, countersLine(x.c));
  return x.steps;
}

function circular(ops: Op[]): Step[] {
  const p: PresetId = 'circular';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Nodes = { kind: 'nodes', nodes: [], vars: { last: null }, circular: true };
  const x: Ctx = { p, st, c: { steps: 0, mallocs: 0, frees: 0 }, steps: [] };
  const seq = () => order(st);
  const show = () => { const q = seq(); return q.length ? q.map(n => `${n.value} -> `).join('') + `(back to ${q[0].value})\n` : '(empty)\n'; };
  push(x, 'start', [L('struct node {')], 'An empty ring: last is NULL. Only last is kept, because last->next is the first node.', '');
  for (const o of ops) {
    const [a] = o.args, list = seq();
    if (o.name === 'add') {
      x.c.mallocs++; const id = x.c.mallocs;
      if (!list.length) st.nodes.push({ id, value: a, next: id });
      else { st.nodes.push({ id, value: a, next: list[0].id }); byId(st, list[list.length - 1].id).next = id; }
      st.vars.last = id;
      push(x, o.text, list.length ? [L('n->next = (*last)->next;'), L('(*last)->next = n;'), L('*last = n;')] : [L('n->next = n;'), L('*last = n;', 'static int add')],
        list.length ? `The new node goes between the last node and the first: it points to the first (${list[0].value}), the old last points to it, and it becomes last.` : 'A ring of one: the node\'s next points to itself, and last points to it.', `add ${a}: ${show()}`);
    } else if (o.name === 'tick') {
      if (!list.length) { push(x, o.text, [L('if (*last == NULL)', 'static int tick')], 'Nobody is waiting: the ring is empty.', 'tick: empty, (empty)\n'); continue; }
      st.vars.last = list[0].id; x.c.steps++;
      push(x, o.text, [L('*last = (*last)->next;'), L('return (*last)->value;')],
        `${list[0].value} takes its turn. Moving last one step makes ${list[0].value} the last node, so it waits for everyone else: a round-robin queue with no copying and no NULL to fall off.`, `tick: ${list[0].value} runs, ${show()}`);
    } else {
      if (a < 1) { push(x, o.text, [], 'remove k counts k nodes, so k must be at least 1; main checks this before calling.', `remove ${a}: k must be at least 1, ${show()}`); continue; }
      if (!list.length) { push(x, o.text, [L('if (*last == NULL)', 'static int remove_kth')], 'The ring is empty: nothing to count.', `remove ${a}: empty, (empty)\n`); continue; }
      x.c.steps += a - 1;
      const k = (a - 1) % list.length, dead = list[k], before = list[(k - 1 + list.length) % list.length];
      if (dead.id === before.id) st.vars.last = null;
      else { byId(st, before.id).next = dead.next; st.vars.last = before.id; }
      st.nodes = st.nodes.filter(n => n.id !== dead.id); x.c.frees++;
      const wrap = a > list.length ? ` The count goes round the ring past the start (${a} > ${list.length}): no NULL ends it.` : '';
      push(x, o.text, [L('before = before->next;'), dead.id === before.id ? L('*last = NULL;') : L('before->next = dead->next;'), L('free(dead);', 'static int remove_kth')],
        `Counting ${a} from the first node lands on ${dead.value}; the node before it is relinked past it and becomes last, so the next count starts just after ${dead.value}.${wrap}`, `remove ${a}: out goes ${dead.value}, ${show()}`);
    }
  }
  const n = seq().length;
  x.c.frees += n; st.nodes = []; st.vars.last = null;
  push(x, 'end of input', [L('(*last)->next = NULL;'), L('free(n);', 'static void free_all')], n ? `free_all first breaks the ring (last->next = NULL) so the loop has an end, then frees ${s(n, 'node')}.` : 'The ring is empty: nothing to free.', countersLine(x.c));
  return x.steps;
}

function queue(ops: Op[]): Step[] {
  const p: PresetId = 'queue';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Nodes = { kind: 'nodes', nodes: [], vars: { head: null, tail: null } };
  const x: Ctx = { p, st, c: { mallocs: 0, frees: 0 }, steps: [] };
  const seq = () => order(st);
  const show = () => { const q = seq(); return `front [${joinSp(q.map(n => n.value))}] back, ${q.length} waiting\n`; };
  push(x, 'start', [L('struct qnode *head, *tail;')], 'An empty queue: head and tail are both NULL and count is 0.', '');
  for (const o of ops) {
    const [a] = o.args, list = seq();
    if (o.name === 'enqueue') {
      x.c.mallocs++; const id = x.c.mallocs; st.nodes.push({ id, value: a, next: null });
      if (st.vars.tail === null) st.vars.head = id; else byId(st, st.vars.tail).next = id;
      st.vars.tail = id;
      push(x, o.text, [L('n->next = NULL;'), list.length ? L('q->tail->next = n;') : L('q->head = n;'), L('q->tail = n;')],
        list.length ? `${a} joins behind ${list[list.length - 1].value}: the old tail's next and tail itself change. Thanks to tail, no walk: O(1).` : `The queue was empty, so ${a} is both the head and the tail.`, `enqueue ${a}: ${show()}`);
    } else if (o.name === 'dequeue') {
      if (!list.length) { push(x, o.text, [L('if (n == NULL)', 'static int dequeue')], 'head is NULL: nobody to serve.', `dequeue: empty, ${show()}`); continue; }
      const n = list[0];
      st.vars.head = n.next; if (st.vars.head === null) st.vars.tail = null;
      st.nodes = st.nodes.filter(m => m.id !== n.id); x.c.frees++;
      push(x, o.text, [L('q->head = n->next;'), ...(list.length === 1 ? [L('q->tail = NULL;')] : []), L('free(n);', 'static int dequeue')],
        list.length === 1 ? `${n.value} was the only one waiting: head becomes NULL and tail must be reset too, or it would point at freed memory.` : `${n.value} joined first, so it is served first: head moves to the next node and the old one is freed.`, `dequeue: serve ${n.value}, ${show()}`);
    } else {
      push(x, o.text, [], list.length ? `peek reads q.head->value and changes nothing.` : 'peek on an empty queue: head is NULL, so main does not dereference it.', `peek: ${list.length ? `next is ${list[0].value}` : 'empty'}, ${show()}`);
    }
  }
  const n = seq().length;
  x.c.frees += n; st.nodes = []; st.vars.head = st.vars.tail = null;
  push(x, 'end of input', [L('while (dequeue(q, &ignored) == 0)')], `free_all dequeues until empty (${s(n, 'node')} freed): reusing dequeue keeps the head/tail rules in one place.`, countersLine(x.c));
  return x.steps;
}

function stack(ops: Op[]): Step[] {
  const p: PresetId = 'stack', CAP = 4;
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Extract<State, { kind: 'array' }> = { kind: 'array', cells: Array(CAP).fill(null), size: 0, cap: CAP };
  const x: Ctx = { p, st, c: { overflows: 0, underflows: 0 }, steps: [] };
  const show = () => `bottom [${joinSp(st.cells.slice(0, st.size))}] top\n`;
  push(x, 'start', [L('int items[STACK_CAP];'), L('int top;')], 'An empty stack: top is 0, which is also the index of the next free slot. The array lives inside the struct; nothing is allocated.', '');
  for (const o of ops) {
    const [a] = o.args;
    if (o.name === 'push') {
      if (st.size === CAP) { x.c.overflows++; push(x, o.text, [L('if (s->top == STACK_CAP) {'), L('overflows++;')], `top is ${CAP}, the capacity: writing items[${CAP}] would go past the array, so push refuses.`, `push ${a}: overflow, ${show()}`); continue; }
      st.cells[st.size++] = a;
      push(x, o.text, [L('s->items[s->top++] = x;')], `${a} goes into items[${st.size - 1}], then top becomes ${st.size}.`, `push ${a}: ${show()}`);
    } else if (o.name === 'pop') {
      if (st.size === 0) { x.c.underflows++; push(x, o.text, [L('if (s->top == 0) {', 'static int pop'), L('underflows++;')], 'top is 0: there is nothing to pop. Reading items[-1] would be undefined behaviour, so pop reports an underflow.', `pop: underflow, ${show()}`); continue; }
      const v = st.cells[--st.size] as number; st.cells[st.size] = null;
      push(x, o.text, [L('*out = s->items[--s->top];')], `Last in, first out: top drops to ${st.size} and items[${st.size}] (${v}) is returned. The slot is simply reused by the next push.`, `pop: got ${v}, ${show()}`);
    } else {
      const v = st.size ? st.cells[st.size - 1] : null;
      push(x, o.text, [v === null ? L('if (s->top == 0)', 'static int peek') : L('*out = s->items[s->top - 1];')], v === null ? 'peek on an empty stack: nothing to read.' : `peek reads items[top - 1] = ${v} without changing top.`, `peek: ${v === null ? 'empty' : `top is ${v}`}, ${show()}`);
    }
  }
  push(x, 'end of input', [], 'The array is part of the struct (a local variable in main), so there is nothing to free. The counters are printed.', countersLine(x.c));
  return x.steps;
}

function ring(ops: Op[]): Step[] {
  const p: PresetId = 'ring', CAP = 4;
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Extract<State, { kind: 'array' }> = { kind: 'array', cells: Array(CAP).fill(null), size: 0, cap: CAP, head: 0 };
  const x: Ctx = { p, st, c: { dropped: 0, overwritten: 0 }, steps: [] };
  const h = () => st.head!;
  const show = () => {
    const items = Array.from({ length: st.size }, (_, i) => st.cells[(h() + i) % CAP]);
    return `[${joinSp(items)}] slots ${st.cells.map(v => (v === null ? '.' : v)).join(' ')} head ${h()} count ${st.size}\n`;
  };
  push(x, 'start', [L('int data[RING_CAP];'), L('int head;'), L('int count;')], 'An empty ring buffer of 4 slots: head 0, count 0. The next free slot is (head + count) % 4.', '');
  for (const o of ops) {
    const [a] = o.args;
    if (o.name === 'put' || (o.name === 'put_overwrite' && st.size < CAP)) {
      if (st.size === CAP) { x.c.dropped++; push(x, o.text, [L('if (r->count == RING_CAP) {', 'static int put'), L('dropped++;')], `count is ${CAP}: the ring is full. The reject policy drops the new item ${a} and keeps the old ones.`, `put ${a}: full, dropped, ${show()}`); continue; }
      const slot = (h() + st.size) % CAP, wraps = h() + st.size >= CAP;
      st.cells[slot] = a; st.size++;
      push(x, o.text, [...(o.name === 'put_overwrite' ? [L('put(r, x);')] : []), L('r->data[(r->head + r->count) % RING_CAP] = x;'), L('r->count++;')],
        `The free slot is (${h()} + ${st.size - 1}) % 4 = ${slot}${wraps ? `: past the end of the array, the index wraps round to ${slot}` : ''}. ${a} goes there and count becomes ${st.size}.`, `${o.text}: ${show()}`);
    } else if (o.name === 'put_overwrite') {
      const old = st.cells[h()] as number, at = h();
      st.cells[at] = a; st.head = (at + 1) % CAP; x.c.overwritten++;
      push(x, o.text, [L('r->data[r->head] = x;'), L('r->head = (r->head + 1) % RING_CAP;', 'static void put_overwrite'), L('overwritten++;')],
        `Full, and this policy keeps the newest data: ${a} overwrites the oldest item ${old} in slot ${at}, and head moves on to ${st.head}, the new oldest. count stays ${CAP}.`, `put_overwrite ${a}: ${show()}`);
    } else {
      if (st.size === 0) { push(x, o.text, [L('if (r->count == 0)', 'static int get')], 'count is 0: the ring is empty. (head alone cannot tell empty from full; count can.)', `get: empty, ${show()}`); continue; }
      const v = st.cells[h()] as number, at = h();
      st.cells[at] = null; st.head = (at + 1) % CAP; st.size--;
      push(x, o.text, [L('*out = r->data[r->head];'), L('r->head = (r->head + 1) % RING_CAP;', 'static int get'), L('r->count--;')],
        `The oldest item ${v} is read from slot ${at}; head moves to ${st.head}${at === CAP - 1 ? ' (wrapping from the last slot to 0)' : ''} and count drops to ${st.size}. Nothing is shifted.`, `get: got ${v}, ${show()}`);
    }
  }
  push(x, 'end of input', [], 'A ring buffer has a fixed array and never allocates, which is why drivers and loggers use it. The counters are printed.', countersLine(x.c));
  return x.steps;
}

function deque(ops: Op[]): Step[] {
  const p: PresetId = 'deque';
  const L = (m: string, a?: string) => lineOf(p, m, a);
  const st: Extract<State, { kind: 'array' }> = { kind: 'array', cells: [], size: 0, cap: 0, head: 0 };
  const x: Ctx = { p, st, c: { moves: 0, mallocs: 0, frees: 0 }, steps: [] };
  const h = () => st.head!;
  const show = () => `[${joinSp(Array.from({ length: st.size }, (_, i) => st.cells[(h() + i) % st.cap]))}] head ${h()} count ${st.size} cap ${st.cap}\n`;
  const grow = () => {
    const nc = st.cap ? 2 * st.cap : 4;
    const items = Array.from({ length: st.size }, (_, i) => st.cells[(h() + i) % st.cap]);
    x.c.mallocs++; x.c.moves += st.size; if (st.cap) x.c.frees++;
    st.cells = [...items, ...Array(nc - items.length).fill(null)]; st.cap = nc; st.head = 0;
  };
  push(x, 'start', [L('size_t cap, head, count;')], 'An empty deque: data is NULL and cap is 0. The first push allocates 4 slots.', '');
  for (const o of ops) {
    const [a] = o.args;
    if (o.name === 'push_back' || o.name === 'push_front') {
      const full = st.size === st.cap, old = st.cap, n = st.size;
      if (full) grow();
      const front = o.name === 'push_front';
      let slot: number;
      if (front) { st.head = (h() + st.cap - 1) % st.cap; slot = h(); } else slot = (h() + st.size) % st.cap;
      st.cells[slot] = a; st.size++;
      const g = full ? (old ? `Full (${old} of ${old}): grow mallocs ${st.cap} slots, copies the ${s(n, 'item')} in order to the start (head 0) and frees the old block. ` : 'No block yet: grow mallocs 4 slots. ') : '';
      push(x, o.text, [...(full ? [L('int *p = malloc(new_cap * sizeof *p);'), ...(n ? [L('p[i] = d->data[(d->head + i) % d->cap];')] : [])] : []),
        ...(front ? [L('d->head = (d->head + d->cap - 1) % d->cap;'), L('d->data[d->head] = x;')] : [L('d->data[(d->head + d->count) % d->cap] = x;')])],
        g + (front ? `head steps back one slot, to ${slot}${slot === st.cap - 1 && st.size > 1 ? ' (from 0 it wraps to the last slot: adding cap - 1 instead of subtracting 1 keeps the unsigned value from going below 0)' : ''}, and ${a} goes there.` : `${a} goes into slot (head + count) % cap = ${slot}.`), `${o.text}: ${show()}`);
    } else {
      const back = o.name === 'pop_back';
      if (st.size === 0) { push(x, o.text, [L('if (d->count == 0)', back ? 'static int pop_back' : 'static int pop_front')], 'count is 0: nothing to pop at either end.', `${o.name}: empty, ${show()}`); continue; }
      const slot = back ? (h() + st.size - 1) % st.cap : h();
      const v = st.cells[slot] as number; st.cells[slot] = null; st.size--;
      if (!back) st.head = (h() + 1) % st.cap;
      push(x, o.text, back ? [L('*out = d->data[(d->head + d->count - 1) % d->cap];'), L('d->count--;', 'static int pop_back')] : [L('*out = d->data[d->head];'), L('d->head = (d->head + 1) % d->cap;')],
        back ? `The last item is at (head + count - 1) % cap = ${slot}: ${v}. Only count changes.` : `The first item is at head (${slot}): ${v}. head moves on to ${h()} and count drops.`, `${o.name}: got ${v}, ${show()}`);
    }
  }
  if (st.cap) x.c.frees++;
  const had = st.cap > 0;
  st.cells = []; st.cap = 0; st.size = 0; st.head = 0;
  push(x, 'end of input', [], had ? 'main frees the one block the deque owns; the counters are printed.' : 'Nothing was allocated; the counters are printed.', countersLine(x.c));
  return x.steps;
}

const SIMS: Record<PresetId, (ops: Op[]) => Step[]> = { vector, slist, dlist, circular, stack, queue, ring, deque };

/** Every step of running these commands, from the empty structure to the final frees. */
export function simulate(p: PresetId, ops: Op[]): Step[] {
  return SIMS[p](ops);
}

/** Everything the real program prints for these commands. */
export const output = (steps: Step[]) => steps.map(s => s.out).join('');
