/**
 * Tree lab: a deterministic model of three C programs from the trees lesson (lib/lessons/trees.ts), one step per line
 * that matters: a binary search tree of student ids (insert, find, delete, traversals), a min-heap in a growable array,
 * and a lowercase character trie. Every program reads one command per line from stdin and prints counters.
 * The C below is the exact source of those lesson examples. tests/unit/treeLab.test.cjs compiles it with
 * -fsanitize=address,undefined and checks that the model prints the same text and counters for hundreds of
 * command lists.
 */

export type Kind = 'bst' | 'heap' | 'trie';
export type Part = { name: string; code: string };

/* ───────────────────────── the C programs ───────────────────────── */

const BST_PARTS: Part[] = [
  { name: 'declarations', code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct node {
    int id;                        /* the key: a student id */
    struct node *left, *right;     /* smaller ids left, larger right */
};

static long comparisons, allocated, freed;
` },
  { name: 'cmp', code: `/* Three-way comparison of two ids, counted: -1, 0 or 1. */
static int cmp(int a, int b)
{
    comparisons++;
    return (a > b) - (a < b);
}
` },
  { name: 'new_node', code: `static struct node *new_node(int id)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL) {
        perror("malloc");
        exit(1);
    }
    allocated++;
    n->id = id;
    n->left = n->right = NULL;
    return n;
}
` },
  { name: 'bst_insert', code: `/* Inserts id below t; returns the new root of that subtree.
   A duplicate id is ignored: *added stays 0. */
static struct node *bst_insert(struct node *t, int id, int *added)
{
    if (t == NULL) {
        *added = 1;
        return new_node(id);
    }
    int c = cmp(id, t->id);
    if (c < 0)
        t->left = bst_insert(t->left, id, added);
    else if (c > 0)
        t->right = bst_insert(t->right, id, added);
    return t;
}
` },
  { name: 'bst_find', code: `static struct node *bst_find(struct node *t, int id)
{
    while (t != NULL) {
        int c = cmp(id, t->id);
        if (c == 0)
            return t;
        t = c < 0 ? t->left : t->right;
    }
    return NULL;
}
` },
  { name: 'bst_min', code: `/* The smallest id is at the end of the left links (t != NULL). */
static struct node *bst_min(struct node *t)
{
    while (t->left != NULL)
        t = t->left;
    return t;
}
` },
  { name: 'bst_max', code: `static struct node *bst_max(struct node *t)
{
    while (t->right != NULL)
        t = t->right;
    return t;
}
` },
  { name: 'bst_delete', code: `/* Deletes id below t; returns the new root of that subtree. */
static struct node *bst_delete(struct node *t, int id, int *removed)
{
    if (t == NULL)
        return NULL;                     /* not in the tree */
    int c = cmp(id, t->id);
    if (c < 0) {
        t->left = bst_delete(t->left, id, removed);
    } else if (c > 0) {
        t->right = bst_delete(t->right, id, removed);
    } else if (t->left == NULL || t->right == NULL) {
        /* no child or one child: that child (or NULL) replaces t */
        struct node *child = t->left != NULL ? t->left : t->right;
        free(t);
        freed++;
        *removed = 1;
        return child;
    } else {
        /* two children: copy the in-order successor, delete it */
        struct node *s = bst_min(t->right);
        t->id = s->id;
        t->right = bst_delete(t->right, s->id, removed);
    }
    return t;
}
` },
  { name: 'height', code: `/* Nodes on the longest path from t down to a leaf (empty: 0). */
static int height(const struct node *t)
{
    if (t == NULL)
        return 0;
    int hl = height(t->left), hr = height(t->right);
    return 1 + (hl > hr ? hl : hr);
}
` },
  { name: 'count', code: `static int count(const struct node *t)
{
    return t == NULL ? 0 : 1 + count(t->left) + count(t->right);
}
` },
  { name: 'preorder', code: `static void preorder(const struct node *t)
{
    if (t == NULL)
        return;
    printf(" %d", t->id);                /* node first */
    preorder(t->left);
    preorder(t->right);
}
` },
  { name: 'inorder', code: `static void inorder(const struct node *t)
{
    if (t == NULL)
        return;
    inorder(t->left);
    printf(" %d", t->id);                /* node between */
    inorder(t->right);
}
` },
  { name: 'postorder', code: `static void postorder(const struct node *t)
{
    if (t == NULL)
        return;
    postorder(t->left);
    postorder(t->right);
    printf(" %d", t->id);                /* node last */
}
` },
  { name: 'levelorder', code: `/* Breadth first: a queue of node pointers. Each node is queued
   once, so count(t) slots are enough. */
static void levelorder(struct node *t)
{
    int n = count(t);
    if (n == 0)
        return;
    struct node **queue = malloc((size_t)n * sizeof *queue);
    if (queue == NULL) {
        perror("malloc");
        exit(1);
    }
    int head = 0, tail = 0;
    queue[tail++] = t;
    while (head < tail) {
        struct node *x = queue[head++];
        printf(" %d", x->id);
        if (x->left != NULL)
            queue[tail++] = x->left;
        if (x->right != NULL)
            queue[tail++] = x->right;
    }
    free(queue);
}
` },
  { name: 'free_tree', code: `/* Postorder: both children are freed before their parent. */
static void free_tree(struct node *t)
{
    if (t == NULL)
        return;
    free_tree(t->left);
    free_tree(t->right);
    free(t);
    freed++;
}
` },
  { name: 'main', code: `int main(void)
{
    struct node *root = NULL;
    char line[64], cmd[16];
    int id;

    /* one command per line: insert 50, find 30, delete 50, min, max,
       height, count, preorder, inorder, postorder, levelorder */
    while (fgets(line, sizeof line, stdin) != NULL) {
        int n = sscanf(line, "%15s %d", cmd, &id);
        if (n < 1)
            continue;                    /* blank line */
        long before = comparisons;
        if (n == 2 && strcmp(cmd, "insert") == 0) {
            int added = 0;
            root = bst_insert(root, id, &added);
            printf("insert %d: %s", id, added ? "added" : "already there");
        } else if (n == 2 && strcmp(cmd, "find") == 0) {
            struct node *t = bst_find(root, id);
            printf("find %d: %s", id, t != NULL ? "found" : "not found");
        } else if (n == 2 && strcmp(cmd, "delete") == 0) {
            int removed = 0;
            root = bst_delete(root, id, &removed);
            printf("delete %d: %s", id, removed ? "removed" : "not found");
        } else if (strcmp(cmd, "min") == 0) {
            if (root == NULL)
                printf("min: empty tree");
            else
                printf("min: %d", bst_min(root)->id);
        } else if (strcmp(cmd, "max") == 0) {
            if (root == NULL)
                printf("max: empty tree");
            else
                printf("max: %d", bst_max(root)->id);
        } else if (strcmp(cmd, "height") == 0) {
            printf("height: %d", height(root));
        } else if (strcmp(cmd, "count") == 0) {
            printf("count: %d", count(root));
        } else if (strcmp(cmd, "preorder") == 0) {
            printf("preorder:");
            preorder(root);
        } else if (strcmp(cmd, "inorder") == 0) {
            printf("inorder:");
            inorder(root);
        } else if (strcmp(cmd, "postorder") == 0) {
            printf("postorder:");
            postorder(root);
        } else if (strcmp(cmd, "levelorder") == 0) {
            printf("levelorder:");
            levelorder(root);
        } else {
            printf("unknown command: %s", cmd);
        }
        if (comparisons > before)
            printf(" (comparisons: %ld)", comparisons - before);
        putchar('\\n');
    }
    free_tree(root);
    printf("comparisons: %ld, allocated: %ld, freed: %ld\\n",
           comparisons, allocated, freed);
    return 0;
}
` },
];

const HEAP_PARTS: Part[] = [
  { name: 'declarations', code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* A min-heap in a growable array: the smallest value is a[0], and
   the children of a[i] are a[2*i + 1] and a[2*i + 2]. */
struct heap {
    int *a;
    int size, cap;
};

static long comparisons, swaps;
` },
  { name: 'less', code: `/* Is a[i] smaller than a[j]? Counted. */
static int less(const struct heap *h, int i, int j)
{
    comparisons++;
    return h->a[i] < h->a[j];
}
` },
  { name: 'swap', code: `static void swap(struct heap *h, int i, int j)
{
    int t = h->a[i];
    h->a[i] = h->a[j];
    h->a[j] = t;
    swaps++;
}
` },
  { name: 'sift_up', code: `/* Moves a[i] up while it is smaller than its parent. */
static void sift_up(struct heap *h, int i)
{
    while (i > 0) {
        int parent = (i - 1) / 2;
        if (!less(h, i, parent))
            break;
        swap(h, i, parent);
        i = parent;
    }
}
` },
  { name: 'sift_down', code: `/* Moves a[i] down while a child is smaller: swaps with the
   smaller child, so the new parent is smaller than both. */
static void sift_down(struct heap *h, int i)
{
    for (;;) {
        int left = 2 * i + 1, right = left + 1, smallest = i;
        if (left < h->size && less(h, left, smallest))
            smallest = left;
        if (right < h->size && less(h, right, smallest))
            smallest = right;
        if (smallest == i)
            break;
        swap(h, i, smallest);
        i = smallest;
    }
}
` },
  { name: 'grow', code: `/* Makes room for one more value: doubles the capacity when full. */
static void grow(struct heap *h)
{
    if (h->size < h->cap)
        return;
    int cap = h->cap > 0 ? 2 * h->cap : 4;
    int *a = realloc(h->a, (size_t)cap * sizeof *a);
    if (a == NULL) {
        perror("realloc");
        exit(1);
    }
    printf("grow: capacity %d -> %d\\n", h->cap, cap);
    h->a = a;
    h->cap = cap;
}
` },
  { name: 'heap_push', code: `static void heap_push(struct heap *h, int value)
{
    grow(h);
    h->a[h->size++] = value;             /* the next free leaf */
    sift_up(h, h->size - 1);
}
` },
  { name: 'heap_pop', code: `/* Removes and returns the smallest value; h->size must be > 0. */
static int heap_pop(struct heap *h)
{
    int top = h->a[0];
    h->a[0] = h->a[--h->size];           /* the last leaf moves up */
    sift_down(h, 0);
    return top;
}
` },
  { name: 'heapify', code: `/* Bottom-up: sift down every node that has a child, last first. */
static void heapify(struct heap *h)
{
    for (int i = h->size / 2 - 1; i >= 0; i--)
        sift_down(h, i);
}
` },
  { name: 'main', code: `int main(void)
{
    struct heap h = { NULL, 0, 0 };
    char line[256], cmd[16];
    int used, value;

    /* one command per line: push 5, pop, peek, print,
       heapify 9 4 7 (append the values, then heapify) */
    while (fgets(line, sizeof line, stdin) != NULL) {
        if (sscanf(line, "%15s%n", cmd, &used) != 1)
            continue;                    /* blank line */
        int has_value = sscanf(line + used, "%d", &value) == 1;
        long c0 = comparisons, s0 = swaps;
        if (has_value && strcmp(cmd, "push") == 0) {
            heap_push(&h, value);
            printf("push %d: size %d", value, h.size);
        } else if (strcmp(cmd, "pop") == 0) {
            if (h.size == 0)
                printf("pop: empty");
            else
                printf("pop: %d", heap_pop(&h));
        } else if (strcmp(cmd, "peek") == 0) {
            if (h.size == 0)
                printf("peek: empty");
            else
                printf("peek: %d", h.a[0]);
        } else if (strcmp(cmd, "print") == 0) {
            printf("array:");
            for (int i = 0; i < h.size; i++)
                printf(" %d", h.a[i]);
        } else if (strcmp(cmd, "heapify") == 0) {
            char *p = line + used, *end;
            int added = 0;
            for (;;) {
                long v = strtol(p, &end, 10);
                if (end == p)
                    break;
                grow(&h);
                h.a[h.size++] = (int)v;
                added++;
                p = end;
            }
            heapify(&h);
            printf("heapify: %d added, size %d", added, h.size);
        } else {
            printf("unknown command: %s", cmd);
        }
        if (comparisons > c0)
            printf(" (comparisons: %ld, swaps: %ld)",
                   comparisons - c0, swaps - s0);
        putchar('\\n');
    }
    free(h.a);
    printf("comparisons: %ld, swaps: %ld\\n", comparisons, swaps);
    return 0;
}
` },
];

const TRIE_PARTS: Part[] = [
  { name: 'declarations', code: `#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define LETTERS 26                       /* 'a' to 'z' (ASCII order) */
#define MAX_WORD 32

struct tnode {
    struct tnode *child[LETTERS];        /* child[c - 'a']: letter c */
    bool end;                            /* a word ends here */
};

static long allocated, freed, steps;
` },
  { name: 'new_tnode', code: `static struct tnode *new_tnode(void)
{
    struct tnode *n = malloc(sizeof *n);
    if (n == NULL) {
        perror("malloc");
        exit(1);
    }
    allocated++;
    for (int i = 0; i < LETTERS; i++)
        n->child[i] = NULL;
    n->end = false;
    return n;
}
` },
  { name: 'valid', code: `/* Only lowercase a-z, at most MAX_WORD - 1 letters. */
static bool valid(const char *w)
{
    if (strlen(w) >= MAX_WORD)
        return false;
    for (; *w != '\\0'; w++)
        if (*w < 'a' || *w > 'z')
            return false;
    return true;
}
` },
  { name: 'trie_add', code: `/* Adds w; returns false if it was already there. */
static bool trie_add(struct tnode *root, const char *w, int *created)
{
    struct tnode *t = root;
    for (; *w != '\\0'; w++) {
        int i = *w - 'a';
        if (t->child[i] == NULL) {
            t->child[i] = new_tnode();
            (*created)++;
        }
        t = t->child[i];
        steps++;
    }
    if (t->end)
        return false;
    t->end = true;
    return true;
}
` },
  { name: 'walk', code: `/* The node reached by following the letters of s, or NULL. */
static struct tnode *walk(struct tnode *t, const char *s)
{
    for (; t != NULL && *s != '\\0'; s++) {
        t = t->child[*s - 'a'];
        steps++;
    }
    return t;
}
` },
  { name: 'list_words', code: `/* Prints every word below t in alphabetical order; buf[0..len)
   holds the letters on the path to t. */
static void list_words(const struct tnode *t, char *buf, int len)
{
    if (t->end) {
        buf[len] = '\\0';
        printf(" %s", buf);
    }
    for (int i = 0; i < LETTERS; i++)
        if (t->child[i] != NULL) {
            buf[len] = (char)('a' + i);
            steps++;
            list_words(t->child[i], buf, len + 1);
        }
}
` },
  { name: 'no_children', code: `static bool no_children(const struct tnode *t)
{
    for (int i = 0; i < LETTERS; i++)
        if (t->child[i] != NULL)
            return false;
    return true;
}
` },
  { name: 'trie_remove', code: `/* Removes w below t. Returns true when t is now useless (no word
   ends here, no children), so the caller frees it: pruning. */
static bool trie_remove(struct tnode *t, const char *w, int *removed)
{
    if (*w == '\\0') {
        if (!t->end)
            return false;                /* w is only a prefix */
        t->end = false;
        *removed = 1;
    } else {
        struct tnode *c = t->child[*w - 'a'];
        if (c == NULL)
            return false;                /* w is not in the trie */
        steps++;
        if (trie_remove(c, w + 1, removed)) {
            free(c);
            freed++;
            t->child[*w - 'a'] = NULL;
        }
    }
    return !t->end && no_children(t);
}
` },
  { name: 'free_trie', code: `static void free_trie(struct tnode *t)
{
    if (t == NULL)
        return;
    for (int i = 0; i < LETTERS; i++)
        free_trie(t->child[i]);
    free(t);
    freed++;
}
` },
  { name: 'main', code: `int main(void)
{
    struct tnode *root = new_tnode();    /* the empty prefix */
    char line[80], cmd[16], word[MAX_WORD], buf[MAX_WORD];

    /* one command per line: add cat, find ca, prefix ca, delete cat,
       nodes; words are lowercase a-z */
    while (fgets(line, sizeof line, stdin) != NULL) {
        int n = sscanf(line, "%15s %31s", cmd, word);
        if (n < 1)
            continue;                    /* blank line */
        if (n == 1)
            word[0] = '\\0';              /* prefix alone: every word */
        long s0 = steps;
        if (!valid(word)) {
            printf("%s: use lowercase letters a-z only", cmd);
        } else if (n == 2 && strcmp(cmd, "add") == 0) {
            int created = 0;
            bool added = trie_add(root, word, &created);
            printf("add %s: %s, %d new node%s", word,
                   added ? "added" : "already there", created,
                   created == 1 ? "" : "s");
        } else if (n == 2 && strcmp(cmd, "find") == 0) {
            struct tnode *t = walk(root, word);
            printf("find %s: %s", word, t == NULL ? "no"
                   : t->end ? "yes" : "no (only a prefix)");
        } else if (strcmp(cmd, "prefix") == 0) {
            struct tnode *t = walk(root, word);
            printf("prefix %s:", word);
            if (t == NULL) {
                printf(" (none)");
            } else {
                strcpy(buf, word);
                list_words(t, buf, (int)strlen(word));
            }
        } else if (n == 2 && strcmp(cmd, "delete") == 0) {
            int removed = 0;
            long f0 = freed;
            trie_remove(root, word, &removed);
            printf("delete %s: %s, %ld node%s freed", word,
                   removed ? "removed" : "not found", freed - f0,
                   freed - f0 == 1 ? "" : "s");
        } else if (strcmp(cmd, "nodes") == 0) {
            printf("nodes: %ld", allocated - freed);
        } else {
            printf("unknown command: %s", cmd);
        }
        if (steps > s0)
            printf(" (steps: %ld)", steps - s0);
        putchar('\\n');
    }
    free_trie(root);
    printf("allocated: %ld, freed: %ld, steps: %ld\\n",
           allocated, freed, steps);
    return 0;
}
` },
];

export const PARTS: Record<Kind, Part[]> = { bst: BST_PARTS, heap: HEAP_PARTS, trie: TRIE_PARTS };
/** The whole program of one kind, exactly as the lesson's example shows it. */
export const program = (k: Kind, names?: string[]) =>
  PARTS[k].filter(p => !names || names.includes(p.name)).map(p => p.code).join('\n');
/** One function's source, for lessons that show a piece. */
export const part = (k: Kind, name: string) => PARTS[k].find(p => p.name === name)!.code;

/** 0-based line of the first line of part `name` containing `marker`. Throws on a missing marker (the unit test loads every one). */
export function lineOf(k: Kind, name: string, marker: string): number {
  const p = PARTS[k].find(x => x.name === name);
  const i = p ? p.code.split('\n').findIndex(l => l.includes(marker)) : -1;
  if (i < 0) throw new Error(`treeLab: no line "${marker}" in ${k}/${name}`);
  return i;
}

/* ───────────────────────── the model ───────────────────────── */

/** A drawn tree: kids are [left, right] for binary trees (null = empty link) and the present children in letter order for a trie. */
export type VNode = { id: number; label: string; kids: (VNode | null)[]; end?: boolean };
export type Counters = { comparisons: number; swaps: number; allocated: number; freed: number; steps: number };
export type Step = {
  op: number;              // index of the command being run (-1: setup, ops.length: cleanup at the end)
  fn: string;              // the part whose code is shown
  line: number;            // highlighted line in that part
  note: string;
  tree: VNode | null;      // the structure after this step
  arr?: number[];          // heap: the array after this step
  cap?: number;
  focus: number[];         // node ids (heap: array indices) visited or compared at this step
  queue?: number[];        // level order: the ids waiting in the queue
  c: Counters;
  out: string;             // everything printed so far
};
export type Result = { steps: Step[]; out: string; c: Counters };

const zero = (): Counters => ({ comparisons: 0, swaps: 0, allocated: 0, freed: 0, steps: 0 });

type BNode = { id: number; key: number; left: BNode | null; right: BNode | null };
type TNode = { id: number; letter: string; kids: (TNode | null)[]; end: boolean };

/** Parses the lab's command list: commas or new lines between commands. Returns the commands or an error per bad command. */
export const COMMANDS: Record<Kind, { withValue: string[]; alone: string[]; help: string }> = {
  bst: { withValue: ['insert', 'find', 'delete'], alone: ['min', 'max', 'height', 'count', 'preorder', 'inorder', 'postorder', 'levelorder'],
    help: 'insert 50, find 30, delete 50, min, max, height, count, preorder, inorder, postorder, levelorder' },
  heap: { withValue: ['push'], alone: ['pop', 'peek', 'print'], help: 'push 5, pop, peek, print, heapify 9 4 7' },
  trie: { withValue: ['add', 'find', 'delete'], alone: ['nodes'], help: 'add cat, find ca, prefix ca, delete cat, nodes' },
};
export const MAX_OPS = 40;

export function parseOps(kind: Kind, text: string): { ops: string[] } | { error: string } {
  const ops = text.split(/[,\n]/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (ops.length > MAX_OPS) return { error: `At most ${MAX_OPS} commands, please (you have ${ops.length}).` };
  const C = COMMANDS[kind];
  for (const op of ops) {
    const [cmd, ...rest] = op.split(' ');
    if (kind === 'heap' && cmd === 'heapify') {
      if (!rest.length || rest.length > 16 || !rest.every(v => /^-?\d{1,3}$/.test(v))) return { error: `"${op}": write heapify followed by 1 to 16 numbers between -999 and 999.` };
      continue;
    }
    if (kind === 'trie' && cmd === 'prefix') {
      if (rest.length > 1 || (rest[0] !== undefined && !/^[a-z]{1,12}$/.test(rest[0]))) return { error: `"${op}": write prefix followed by up to 12 lowercase letters (or nothing for every word).` };
      continue;
    }
    if (C.withValue.includes(cmd)) {
      const ok = rest.length === 1 && (kind === 'trie' ? /^[a-z]{1,12}$/.test(rest[0]) : /^-?\d{1,3}$/.test(rest[0]));
      if (!ok) return { error: `"${op}": ${cmd} needs ${kind === 'trie' ? 'one word of 1 to 12 lowercase letters' : 'one whole number between -999 and 999'}.` };
      continue;
    }
    if (C.alone.includes(cmd)) {
      if (rest.length) return { error: `"${op}": ${cmd} takes nothing after it.` };
      continue;
    }
    return { error: `"${op}" is not a command here. Use: ${C.help}.` };
  }
  return { ops };
}

/** The text a learner would type as stdin to run the same commands in the real program. */
export const stdinOf = (ops: string[]) => ops.map(o => o + '\n').join('');

class Rec {
  steps: Step[] = [];
  c = zero();
  out = '';
  op = -1;
  constructor(private kind: Kind, private snap: () => { tree: VNode | null; arr?: number[]; cap?: number }) {}
  step(fn: string, marker: string, note: string, focus: number[] = [], extra: Partial<Step> = {}) {
    this.steps.push({ op: this.op, fn, line: lineOf(this.kind, fn, marker), note, focus, c: { ...this.c }, out: this.out, ...this.snap(), ...extra });
  }
  print(s: string) { this.out += s; }
}

/* ── binary search tree ── */
function bnodeView(t: BNode | null): VNode | null {
  return t ? { id: t.id, label: String(t.key), kids: [bnodeView(t.left), bnodeView(t.right)] } : null;
}

export function runBst(ops: string[]): Result {
  let root: BNode | null = null;
  let nextId = 1;
  const R = new Rec('bst', () => ({ tree: bnodeView(root) }));
  const cmp = (a: number, b: number) => { R.c.comparisons++; return a < b ? -1 : a > b ? 1 : 0; };
  const dir = (c: number) => (c < 0 ? 'smaller: go left' : c > 0 ? 'larger: go right' : 'equal');

  // set(x) stores x in the link that pointed to t (the parent's left/right, or root)
  function insert(t: BNode | null, id: number, set: (x: BNode) => void): boolean {
    if (t === null) {
      R.c.allocated++;
      const n: BNode = { id: nextId++, key: id, left: null, right: null };
      set(n);
      R.step('bst_insert', 'return new_node', `An empty link: malloc a node for ${id} and store it there.`, [n.id]);
      return true;
    }
    const c = cmp(id, t.key);
    R.step('bst_insert', 'int c = cmp', `Compare ${id} with ${t.key}: ${c === 0 ? `equal, ${id} is already there and is not added again` : dir(c)}.`, [t.id]);
    if (c < 0) return insert(t.left, id, x => { t.left = x; });
    if (c > 0) return insert(t.right, id, x => { t.right = x; });
    return false;
  }
  function find(id: number): boolean {
    let t = root;
    while (t !== null) {
      const c = cmp(id, t.key);
      R.step('bst_find', 'int c = cmp', `Compare ${id} with ${t.key}: ${c === 0 ? 'found' : dir(c)}.`, [t.id]);
      if (c === 0) return true;
      t = c < 0 ? t.left : t.right;
    }
    R.step('bst_find', 'return NULL', `Reached an empty link: ${id} is not in the tree.`);
    return false;
  }
  const minOf = (t: BNode) => { while (t.left) t = t.left; return t; };
  function del(t: BNode | null, id: number, set: (x: BNode | null) => void): boolean {
    if (t === null) { R.step('bst_delete', 'return NULL;', `Reached an empty link: ${id} is not in the tree.`); return false; }
    const c = cmp(id, t.key);
    R.step('bst_delete', 'int c = cmp', `Compare ${id} with ${t.key}: ${c === 0 ? 'this is the node to delete' : dir(c)}.`, [t.id]);
    if (c < 0) return del(t.left, id, x => { t.left = x; });
    if (c > 0) return del(t.right, id, x => { t.right = x; });
    if (t.left === null || t.right === null) {
      const child = t.left ?? t.right;
      const kind = child ? `one child (${child.key}), which takes its place` : 'no children: the link becomes NULL';
      set(child);
      R.c.freed++;
      R.step('bst_delete', 'free(t);', `${t.key} has ${kind}. free the node.`, child ? [child.id] : []);
      return true;
    }
    const s = minOf(t.right);
    R.step('bst_delete', 'bst_min(t->right)', `${t.key} has two children. Its in-order successor is the smallest id on its right: ${s.key}.`, [t.id, s.id]);
    const old = t.key;
    t.key = s.key;
    R.step('bst_delete', 't->id = s->id', `Copy ${s.key} over ${old}. The tree is still in order; now delete the old ${s.key} from the right subtree.`, [t.id, s.id]);
    return del(t.right, s.key, x => { t.right = x; });
  }
  function height(t: BNode | null): number { return t ? 1 + Math.max(height(t.left), height(t.right)) : 0; }
  function count(t: BNode | null): number { return t ? 1 + count(t.left) + count(t.right) : 0; }
  function traverse(t: BNode | null, order: 'preorder' | 'inorder' | 'postorder') {
    if (!t) return;
    const visit = () => { R.print(` ${t.key}`); R.step(order, 'printf', `Visit ${t.key}${order === 'preorder' ? ' before its subtrees' : order === 'inorder' ? ' after its left subtree, before its right' : ' after both subtrees'}.`, [t.id]); };
    if (order === 'preorder') visit();
    traverse(t.left, order);
    if (order === 'inorder') visit();
    traverse(t.right, order);
    if (order === 'postorder') visit();
  }
  function levelorder() {
    if (!root) return;
    const q: BNode[] = [root];
    R.step('levelorder', 'queue[tail++] = t', `Queue the root, ${root.key}.`, [root.id], { queue: q.map(x => x.id) });
    let head = 0;
    while (head < q.length) {
      const x = q[head++];
      R.print(` ${x.key}`);
      if (x.left) q.push(x.left);
      if (x.right) q.push(x.right);
      const kids = [x.left, x.right].filter(Boolean).map(k => k!.key);
      R.step('levelorder', 'printf', `Take ${x.key} from the front of the queue and print it${kids.length ? `; queue its children ${kids.join(' and ')} at the back` : '; it has no children'}.`, [x.id], { queue: q.slice(head).map(n => n.id) });
    }
  }

  ops.forEach((op, k) => {
    R.op = k;
    const [cmd, arg] = op.split(' ');
    const id = Number(arg);
    const before = R.c.comparisons;
    if (cmd === 'insert') {
      const added = insert(root, id, x => { root = x; });
      R.print(`insert ${id}: ${added ? 'added' : 'already there'}`);
    } else if (cmd === 'find') {
      R.print(`find ${id}: ${find(id) ? 'found' : 'not found'}`);
    } else if (cmd === 'delete') {
      const removed = del(root, id, x => { root = x; });
      R.print(`delete ${id}: ${removed ? 'removed' : 'not found'}`);
    } else if (cmd === 'min' || cmd === 'max') {
      if (!root) { R.print(`${cmd}: empty tree`); R.step('main', `printf("${cmd}: empty tree")`, `The tree is empty: there is no ${cmd === 'min' ? 'smallest' : 'largest'} id.`); }
      else {
        let t: BNode = root;
        const path = [t.id];
        while (cmd === 'min' ? t.left : t.right) { t = (cmd === 'min' ? t.left : t.right)!; path.push(t.id); }
        R.print(`${cmd}: ${t.key}`);
        R.step(cmd === 'min' ? 'bst_min' : 'bst_max', 'return t', `Follow the ${cmd === 'min' ? 'left' : 'right'} links until there is none: ${t.key} is the ${cmd === 'min' ? 'smallest' : 'largest'} id. No comparisons are needed.`, path);
      }
    } else if (cmd === 'height') {
      const h = height(root);
      R.print(`height: ${h}`);
      R.step('height', 'return 1 +', `height(root) = ${h}: the longest path from the root to a leaf has ${h} node${h === 1 ? '' : 's'}.`);
    } else if (cmd === 'count') {
      const n = count(root);
      R.print(`count: ${n}`);
      R.step('count', 'return t == NULL', `count(root) = ${n}: 1 for each node, added up recursively.`);
    } else if (cmd === 'levelorder') {
      R.print('levelorder:');
      levelorder();
      if (!root) R.step('levelorder', 'if (n == 0)', 'The tree is empty: nothing to print.');
    } else {
      R.print(`${cmd}:`);
      traverse(root, cmd as 'preorder');
      if (!root) R.step(cmd, 'if (t == NULL)', 'The tree is empty: nothing to print.');
    }
    if (R.c.comparisons > before) R.print(` (comparisons: ${R.c.comparisons - before})`);
    R.print('\n');
    const last = R.steps[R.steps.length - 1];
    if (last && last.op === k) last.out = R.out;
  });
  R.op = ops.length;
  // free_tree: postorder, every node after both of its children
  function freeTree(t: BNode | null, set: (x: null) => void) {
    if (!t) return;
    freeTree(t.left, () => { t.left = null; });
    freeTree(t.right, () => { t.right = null; });
    set(null);
    R.c.freed++;
    R.step('free_tree', 'free(t);', `free(${t.key}): both of its subtrees are already freed.`, []);
  }
  freeTree(root, () => { root = null; });
  R.print(`comparisons: ${R.c.comparisons}, allocated: ${R.c.allocated}, freed: ${R.c.freed}\n`);
  R.step('main', 'printf("comparisons: %ld', `Every node is freed: allocated ${R.c.allocated}, freed ${R.c.freed}.`);
  return { steps: R.steps, out: R.out, c: R.c };
}

/* ── min-heap ── */
export function heapView(a: number[], i = 0): VNode | null {
  return i < a.length ? { id: i, label: String(a[i]), kids: [heapView(a, 2 * i + 1), heapView(a, 2 * i + 2)] } : null;
}

export function runHeap(ops: string[]): Result {
  const a: number[] = [];
  let cap = 0;
  const R = new Rec('heap', () => ({ tree: heapView(a), arr: [...a], cap }));
  const less = (i: number, j: number) => { R.c.comparisons++; return a[i] < a[j]; };
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]]; R.c.swaps++; };
  function grow() {
    if (a.length < cap) return;
    const nc = cap > 0 ? 2 * cap : 4;
    R.print(`grow: capacity ${cap} -> ${nc}\n`);
    cap = nc;
    R.step('grow', 'printf("grow', `The array is full: realloc it to ${nc} ints.`);
  }
  function siftUp(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      const l = less(i, p);
      R.step('sift_up', 'if (!less', `Compare a[${i}] = ${a[i]} with its parent a[${p}] = ${a[p]}: ${l ? 'smaller, so swap' : 'not smaller, so stop'}.`, [i, p]);
      if (!l) break;
      swap(i, p);
      R.step('sift_up', 'swap(h, i, parent)', `Swapped: ${a[p]} moves up to index ${p}.`, [p]);
      i = p;
    }
  }
  function siftDown(i: number) {
    for (;;) {
      const left = 2 * i + 1, right = left + 1;
      let smallest = i;
      if (left < a.length) {
        const s = smallest;
        if (less(left, smallest)) smallest = left;
        R.step('sift_down', 'if (left < h->size', `Compare the left child a[${left}] = ${a[left]} with a[${s}] = ${a[s]}: the smaller is at ${smallest}.`, [left, s]);
      }
      if (right < a.length) {
        const s = smallest;
        if (less(right, smallest)) smallest = right;
        R.step('sift_down', 'if (right < h->size', `Compare the right child a[${right}] = ${a[right]} with a[${s}] = ${a[s]}: the smaller is at ${smallest}.`, [right, s]);
      }
      if (smallest === i) {
        R.step('sift_down', 'break;', !a.length ? 'The heap is empty: nothing to sift.' : left < a.length ? `a[${i}] = ${a[i]} is not larger than its children: stop.` : `a[${i}] has no children: stop.`, [i]);
        break;
      }
      swap(i, smallest);
      R.step('sift_down', 'swap(h, i, smallest)', `Swap a[${i}] and a[${smallest}]: ${a[i]} moves up, ${a[smallest]} moves down.`, [smallest]);
      i = smallest;
    }
  }
  ops.forEach((op, k) => {
    R.op = k;
    const [cmd, ...rest] = op.split(' ');
    const c0 = R.c.comparisons, s0 = R.c.swaps;
    if (cmd === 'push') {
      const v = Number(rest[0]);
      grow();
      a.push(v);
      R.step('heap_push', 'h->a[h->size++] = value', `Put ${v} in the next free leaf, a[${a.length - 1}].`, [a.length - 1]);
      siftUp(a.length - 1);
      R.print(`push ${v}: size ${a.length}`);
    } else if (cmd === 'pop' || cmd === 'peek') {
      if (!a.length) { R.print(`${cmd}: empty`); R.step('main', `printf("${cmd}: empty")`, 'The heap is empty.'); }
      else if (cmd === 'peek') { R.print(`peek: ${a[0]}`); R.step('main', 'printf("peek: %d"', `The smallest value is always a[0]: ${a[0]}. No comparisons.`, [0]); }
      else {
        const top = a[0];
        const last = a.pop()!;
        if (a.length) a[0] = last;
        R.step('heap_pop', 'h->a[0] = h->a[--h->size]', a.length ? `Take ${top} from a[0]; the last leaf ${last} moves into a[0].` : `Take ${top}; the heap is now empty.`, a.length ? [0] : []);
        siftDown(0);
        R.print(`pop: ${top}`);
      }
    } else if (cmd === 'print') {
      R.print('array:' + a.map(x => ` ${x}`).join(''));
      R.step('main', 'printf(" %d", h.a[i])', 'The array in index order: level by level, left to right.');
    } else {
      for (const v of rest) { grow(); a.push(Number(v)); }
      R.step('main', 'h.a[h.size++] = (int)v', `Append ${rest.length} value${rest.length === 1 ? '' : 's'} without sifting: the array is not a heap yet.`);
      for (let i = (a.length >> 1) - 1; i >= 0; i--) {
        R.step('heapify', 'sift_down(h, i)', `heapify: sift down a[${i}] = ${a[i]}.`, [i]);
        siftDown(i);
      }
      R.print(`heapify: ${rest.length} added, size ${a.length}`);
    }
    if (R.c.comparisons > c0) R.print(` (comparisons: ${R.c.comparisons - c0}, swaps: ${R.c.swaps - s0})`);
    R.print('\n');
    const last = R.steps[R.steps.length - 1];
    if (last && last.op === k) last.out = R.out;
  });
  R.op = ops.length;
  R.print(`comparisons: ${R.c.comparisons}, swaps: ${R.c.swaps}\n`);
  R.step('main', 'free(h.a)', 'One free releases the whole heap: it is a single array.');
  return { steps: R.steps, out: R.out, c: R.c };
}

/* ── trie ── */
function tnodeView(t: TNode): VNode {
  return { id: t.id, label: t.letter, end: t.end, kids: t.kids.filter((x): x is TNode => x !== null).map(tnodeView) };
}

export function runTrie(ops: string[]): Result {
  let nextId = 0, gone = false;
  const R = new Rec('trie', () => ({ tree: gone ? null : tnodeView(root) }));
  const node = (letter: string): TNode => { R.c.allocated++; return { id: nextId++, letter, kids: Array(26).fill(null), end: false }; };
  const root = node('');
  const idx = (ch: string) => ch.charCodeAt(0) - 97;
  R.step('main', 'struct tnode *root = new_tnode()', 'The root stands for the empty prefix. Each node has 26 child links, all NULL.', [root.id]);

  function walk(s: string): TNode | null {
    let t: TNode | null = root;
    let path = '';
    for (const ch of s) {
      t = t.kids[idx(ch)];
      R.c.steps++;
      path += ch;
      R.step('walk', 't = t->child', t ? `Follow the '${ch}' link: the node for "${path}".` : `There is no '${ch}' link: "${path}" is not a prefix of any word.`, t ? [t.id] : []);
      if (!t) return null;
    }
    return t;
  }
  function list(t: TNode, buf: string) {
    if (t.end) { R.print(` ${buf}`); R.step('list_words', 'printf(" %s", buf)', `A word ends here: print "${buf}".`, [t.id]); }
    t.kids.forEach((c, i) => {
      if (!c) return;
      R.c.steps++;
      list(c, buf + String.fromCharCode(97 + i));
    });
  }
  function remove(t: TNode, w: string, pos: number, st: { removed: boolean }): boolean {
    if (pos === w.length) {
      if (!t.end) { R.step('trie_remove', '/* w is only', `"${w}" is only a prefix here: nothing to delete.`, [t.id]); return false; }
      t.end = false;
      st.removed = true;
      R.step('trie_remove', 't->end = false', `Clear the end mark: "${w}" is no longer a word.`, [t.id]);
    } else {
      const c = t.kids[idx(w[pos])];
      if (!c) { R.step('trie_remove', '/* w is not', `No '${w[pos]}' link: "${w}" is not in the trie.`, [t.id]); return false; }
      R.c.steps++;
      R.step('trie_remove', 'struct tnode *c = t->child', `Go down the '${w[pos]}' link.`, [c.id]);
      if (remove(c, w, pos + 1, st)) {
        t.kids[idx(w[pos])] = null;
        R.c.freed++;
        R.step('trie_remove', 'free(c);', `The '${w[pos]}' node ends no word and has no children: free it (pruning).`, [t.id]);
      }
    }
    return !t.end && t.kids.every(x => x === null);
  }

  ops.forEach((op, k) => {
    R.op = k;
    const [cmd, w = ''] = op.split(' ');
    const s0 = R.c.steps;
    if (cmd === 'add') {
      let t = root, created = 0;
      for (const ch of w) {
        const i = idx(ch);
        const fresh = !t.kids[i];
        if (fresh) { t.kids[i] = node(ch); created++; }
        t = t.kids[i]!;
        R.c.steps++;
        R.step('trie_add', fresh ? 't->child[i] = new_tnode()' : 't = t->child[i]', fresh ? `No '${ch}' link yet: allocate a node for it.` : `The '${ch}' link exists (a shared prefix): follow it.`, [t.id]);
      }
      const added = !t.end;
      t.end = true;
      R.step('trie_add', added ? 't->end = true' : 'return false', added ? `Mark the end of "${w}".` : `"${w}" is already marked as a word.`, [t.id]);
      R.print(`add ${w}: ${added ? 'added' : 'already there'}, ${created} new node${created === 1 ? '' : 's'}`);
    } else if (cmd === 'find') {
      const t = walk(w);
      const r = t === null ? 'no' : t.end ? 'yes' : 'no (only a prefix)';
      if (t) R.step('walk', 'return t', t.end ? `The node for "${w}" is marked as the end of a word: found.` : `The path exists but no word ends at "${w}".`, [t.id]);
      R.print(`find ${w}: ${r}`);
    } else if (cmd === 'prefix') {
      const t = walk(w);
      R.print(`prefix ${w}:`);
      if (!t) { R.print(' (none)'); R.step('main', 'printf(" (none)")', `No word starts with "${w}".`); }
      else { R.step('list_words', 'if (t->end)', `List every word below the node for "${w}", in alphabetical order (child 'a' first).`, [t.id]); list(t, w); }
    } else if (cmd === 'delete') {
      const st = { removed: false };
      const f0 = R.c.freed;
      remove(root, w, 0, st);
      const f = R.c.freed - f0;
      R.print(`delete ${w}: ${st.removed ? 'removed' : 'not found'}, ${f} node${f === 1 ? '' : 's'} freed`);
    } else {
      R.print(`nodes: ${R.c.allocated - R.c.freed}`);
      R.step('main', 'printf("nodes: %ld"', `${R.c.allocated - R.c.freed} nodes in use, the root included.`);
    }
    if (R.c.steps > s0) R.print(` (steps: ${R.c.steps - s0})`);
    R.print('\n');
    const last = R.steps[R.steps.length - 1];
    if (last && last.op === k) last.out = R.out;
  });
  R.op = ops.length;
  function freeAll(t: TNode, parent: TNode | null) {
    t.kids.forEach(c => { if (c) freeAll(c, t); });
    if (parent) parent.kids[parent.kids.indexOf(t)] = null;
    else gone = true;
    R.c.freed++;
    R.step('free_trie', 'free(t);', parent ? `free the '${t.letter}' node after its children.` : 'Last, free the root.', parent ? [parent.id] : []);
  }
  freeAll(root, null);
  R.print(`allocated: ${R.c.allocated}, freed: ${R.c.freed}, steps: ${R.c.steps}\n`);
  R.step('main', 'printf("allocated: %ld', `Every node is freed: allocated ${R.c.allocated}, freed ${R.c.freed}.`);
  return { steps: R.steps, out: R.out, c: R.c };
}

export function run(kind: Kind, ops: string[]): Result {
  return kind === 'bst' ? runBst(ops) : kind === 'heap' ? runHeap(ops) : runTrie(ops);
}

/* ───────────────────────── layout and text ───────────────────────── */

export type Placed = { id: number; label: string; x: number; y: number; end?: boolean; parent?: number; side?: 'left' | 'right' };
/** Deterministic positions in grid units: a binary tree uses each node's in-order rank as x (so a BST reads left to right in
 *  sorted order); a trie puts leaves on consecutive columns and centres each parent over its children. y is the depth. */
export function layout(root: VNode | null, binary: boolean): { nodes: Placed[]; width: number; depth: number } {
  const nodes: Placed[] = [];
  let col = 0, depth = 0;
  function bin(t: VNode | null, y: number, parent?: number, side?: 'left' | 'right') {
    if (!t) return;
    bin(t.kids[0], y + 1, t.id, 'left');
    nodes.push({ id: t.id, label: t.label, x: col++, y, parent, side });
    depth = Math.max(depth, y);
    bin(t.kids[1], y + 1, t.id, 'right');
  }
  function gen(t: VNode, y: number, parent?: number): number {
    depth = Math.max(depth, y);
    const kids = t.kids.filter((k): k is VNode => k !== null);
    const me: Placed = { id: t.id, label: t.label, x: 0, y, end: t.end, parent };
    nodes.push(me);
    if (!kids.length) { me.x = col++; return me.x; }
    const xs = kids.map(k => gen(k, y + 1, t.id));
    me.x = (xs[0] + xs[xs.length - 1]) / 2;
    return me.x;
  }
  if (root) { if (binary) bin(root, 0); else gen(root, 0); }
  return { nodes, width: Math.max(col, 1), depth };
}

/** The tree as text, for screen readers and the before/after rows: 50 (30 (20, -), 70) for a binary tree, root (c (a (r*, t*))) for a trie. */
export function treeText(t: VNode | null, binary: boolean): string {
  if (!t) return binary ? 'empty' : '';
  const name = binary ? t.label : `${t.label || 'root'}${t.end ? '*' : ''}`;
  if (binary) {
    if (!t.kids[0] && !t.kids[1]) return name;
    return `${name} (${t.kids.map(k => (k ? treeText(k, true) : '-')).join(', ')})`;
  }
  const kids = t.kids.filter((k): k is VNode => k !== null);
  return kids.length ? `${name} (${kids.map(k => treeText(k, false)).join(', ')})` : name;
}

/* ───────────────────────── presets ───────────────────────── */

export type Preset = { id: string; title: string; kind: Kind; ops: string; order?: string; note: string };
export const TRAVERSALS = ['preorder', 'inorder', 'postorder', 'levelorder'] as const;
export const PRESETS: Preset[] = [
  { id: 'bst', title: 'Insert and find', kind: 'bst', ops: 'insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, find 40, find 65, insert 30, min, max',
    note: 'Each comparison discards one whole subtree. Finding 40 takes 3 comparisons; 65 is missing and also takes 3. Inserting 30 again is refused: this tree keeps one node per id.' },
  { id: 'bst-delete', title: 'Delete: three cases', kind: 'bst', ops: 'insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, insert 80, insert 65, delete 20, delete 60, delete 50, delete 99, inorder',
    note: 'Deleting 20 removes a leaf, 60 has one child (65) that moves up, and 50 has two children: its in-order successor (the smallest id on its right, 65) is copied up and the old 65 is deleted below. The in-order listing stays sorted.' },
  { id: 'traversal', title: 'Traversals', kind: 'bst', ops: 'insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, insert 80', order: 'preorder',
    note: 'Pick an order. Pre-, in- and postorder differ only in when the node is printed relative to its two recursive calls; level order uses a queue instead of recursion.' },
  { id: 'heap', title: 'Min-heap', kind: 'heap', ops: 'push 40, push 20, push 50, push 10, push 30, print, pop, print, pop, heapify 90 5 70, print',
    note: 'Each push sifts the new value up; each pop moves the last leaf to the root and sifts it down. The array under the tree is the real storage: no pointers at all.' },
  { id: 'trie', title: 'Trie of names', kind: 'trie', ops: 'add cat, add car, add care, add dog, find ca, find car, prefix ca, delete care, delete dog, nodes',
    note: 'car and care share the nodes for c, a, r: only one node is new for care. find ca fails because no word ends there. Deleting dog prunes its three nodes.' },
];
