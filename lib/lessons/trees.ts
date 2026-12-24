import type { Lesson } from '../lessons';
import { part, program } from '../treeLab';

/*
 * Trees, heaps and tries. The three long programs (a BST of student ids, a min-heap, a trie) are the exact sources
 * the tree lab (lib/treeLab.ts) models; smaller examples are built from the same functions with their own main.
 * Every example frees everything it allocates and was checked with -fsanitize=address,undefined.
 */

const BST = program('bst');
const HEAP = program('heap');
const TRIE = program('trie');

/* A plain node, with no counters, for the hand-built trees of the first pages. */
const NODE = `#include <stdio.h>
#include <stdlib.h>

struct node {
    int id;
    struct node *left, *right;
};

/* A new node with the given children (either may be NULL). */
static struct node *make(int id, struct node *left, struct node *right)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL) {
        perror("malloc");
        exit(1);
    }
    n->id = id;
    n->left = left;
    n->right = right;
    return n;
}

static void free_tree(struct node *t)
{
    if (t == NULL)
        return;
    free_tree(t->left);
    free_tree(t->right);
    free(t);
}
`;

/* The sample tree drawn on the first pages:      50
                                                /    \\
                                              30      70
                                             /  \\       \\
                                           20    40      80      */
const SAMPLE = `    struct node *root =
        make(50,
             make(30, make(20, NULL, NULL), make(40, NULL, NULL)),
             make(70, NULL, make(80, NULL, NULL)));`;

const COUNT_HEIGHT = `/* Every function has the same shape: an answer for the empty tree,
   then the answers for the two subtrees, combined. */
static int count(const struct node *t)
{
    if (t == NULL)
        return 0;
    return 1 + count(t->left) + count(t->right);
}

static int height(const struct node *t)   /* nodes on the longest path */
{
    if (t == NULL)
        return 0;
    int hl = height(t->left), hr = height(t->right);
    return 1 + (hl > hr ? hl : hr);
}

static int leaves(const struct node *t)
{
    if (t == NULL)
        return 0;
    if (t->left == NULL && t->right == NULL)
        return 1;
    return leaves(t->left) + leaves(t->right);
}
`;

const TRAVERSALS = [part('bst', 'preorder'), part('bst', 'inorder'), part('bst', 'postorder')].join('\n');

/* Simple BST functions without counters, for exercises. */
const EX_INSERT = `static struct node *insert(struct node *t, int id)
{
    if (t == NULL) {
        t = malloc(sizeof *t);
        if (t == NULL) {
            perror("malloc");
            exit(1);
        }
        t->id = id;
        t->left = t->right = NULL;
    } else if (id < t->id) {
        t->left = insert(t->left, id);
    } else if (id > t->id) {
        t->right = insert(t->right, id);
    }                                    /* equal: already there */
    return t;
}
`;
const EX_HEAD = `#include <stdio.h>
#include <stdlib.h>

struct node {
    int id;
    struct node *left, *right;
};

${EX_INSERT}
static void free_tree(struct node *t)
{
    if (t == NULL)
        return;
    free_tree(t->left);
    free_tree(t->right);
    free(t);
}
`;
/* Reads one tree per line in a harness: the ids on the line, inserted in order. */
const READ_TREE = `static struct node *h_read_tree(char *p)
{
    struct node *root = NULL;
    int id, used;
    while (sscanf(p, "%d%n", &id, &used) == 1) {
        root = insert(root, id);
        p += used;
    }
    return root;
}
`;

const COUNT_LEAVES_STUB = `/* A leaf is a node with no children. */
static int count_leaves(const struct node *t)
{
    /* TODO: 0 for an empty tree, 1 for a leaf, otherwise the leaves
       of the left subtree plus the leaves of the right subtree */
    (void)t;
    return 0;
}
`;
const COUNT_LEAVES = `/* A leaf is a node with no children. */
static int count_leaves(const struct node *t)
{
    if (t == NULL)
        return 0;
    if (t->left == NULL && t->right == NULL)
        return 1;
    return count_leaves(t->left) + count_leaves(t->right);
}
`;
const LEAVES_MAIN = `
int main(void)
{
    struct node *root = NULL;
    int id;
    while (scanf("%d", &id) == 1)
        root = insert(root, id);
    printf("leaves: %d\\n", count_leaves(root));
    free_tree(root);
    return 0;
}
`;

const RANGE_STUB = `/* How many ids in the tree lie in lo..hi (both ends included)? */
static int count_range(const struct node *t, int lo, int hi)
{
    /* TODO */
    (void)t;
    (void)lo;
    (void)hi;
    return 0;
}
`;
const RANGE = `/* How many ids in the tree lie in lo..hi (both ends included)?
   A subtree that cannot hold such ids is not visited. */
static int count_range(const struct node *t, int lo, int hi)
{
    if (t == NULL)
        return 0;
    if (t->id < lo)                      /* everything on the left is smaller */
        return count_range(t->right, lo, hi);
    if (t->id > hi)                      /* everything on the right is larger */
        return count_range(t->left, lo, hi);
    return 1 + count_range(t->left, lo, hi) + count_range(t->right, lo, hi);
}
`;
const RANGE_MAIN = `
int main(void)
{
    int lo, hi, id;
    if (scanf("%d %d", &lo, &hi) != 2)
        return 1;
    struct node *root = NULL;
    while (scanf("%d", &id) == 1)
        root = insert(root, id);
    printf("ids in %d..%d: %d\\n", lo, hi, count_range(root, lo, hi));
    free_tree(root);
    return 0;
}
`;

const DELETE_OK = `/* Deletes id below t; returns the new root of that subtree. */
static struct node *delete_id(struct node *t, int id)
{
    if (t == NULL)
        return NULL;
    if (id < t->id) {
        t->left = delete_id(t->left, id);
    } else if (id > t->id) {
        t->right = delete_id(t->right, id);
    } else if (t->left == NULL || t->right == NULL) {
        struct node *child = t->left != NULL ? t->left : t->right;
        free(t);
        return child;
    } else {
        struct node *s = t->right;       /* in-order successor */
        while (s->left != NULL)
            s = s->left;
        t->id = s->id;
        t->right = delete_id(t->right, s->id);
    }
    return t;
}
`;
const DELETE_BUG = DELETE_OK.replace('struct node *child = t->left != NULL ? t->left : t->right;', 'struct node *child = t->left;');
const DELETE_MAIN = `
static void print_inorder(const struct node *t)
{
    if (t == NULL)
        return;
    print_inorder(t->left);
    printf(" %d", t->id);
    print_inorder(t->right);
}

/* Line 1: ids to insert. Line 2: ids to delete. */
int main(void)
{
    char line[256];
    struct node *root = NULL;
    int id, used;
    char *p;

    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    for (p = line; sscanf(p, "%d%n", &id, &used) == 1; p += used)
        root = insert(root, id);
    if (fgets(line, sizeof line, stdin) != NULL)
        for (p = line; sscanf(p, "%d%n", &id, &used) == 1; p += used)
            root = delete_id(root, id);
    printf("left:");
    print_inorder(root);
    printf("\\n");
    free_tree(root);
    return 0;
}
`;

/* Top-k: a min-heap of the k best scores so far. */
const TOPK = (dir: '>' | '<') => `#include <stdio.h>

#define K 3

/* A heap of at most K scores. With "<" in better() the root is the
   weakest of the best K so far, so a new score only has to beat it. */
static int heap[K], size;
static long comparisons;

static int better(int a, int b)          /* is a nearer the root? */
{
    comparisons++;
    return a ${dir === '>' ? '<' : '>'} b;
}

static void swap(int i, int j)
{
    int t = heap[i];
    heap[i] = heap[j];
    heap[j] = t;
}

static void sift_up(int i)
{
    while (i > 0 && better(heap[i], heap[(i - 1) / 2])) {
        swap(i, (i - 1) / 2);
        i = (i - 1) / 2;
    }
}

static void sift_down(int i)
{
    for (;;) {
        int l = 2 * i + 1, r = l + 1, m = i;
        if (l < size && better(heap[l], heap[m]))
            m = l;
        if (r < size && better(heap[r], heap[m]))
            m = r;
        if (m == i)
            return;
        swap(i, m);
        i = m;
    }
}

int main(void)
{
    int score, n = 0, out[K];

    while (scanf("%d", &score) == 1) {
        n++;
        if (size < K) {
            heap[size++] = score;
            sift_up(size - 1);
        } else if (better(heap[0], score)) {   /* beats the root */
            heap[0] = score;
            sift_down(0);
        }
    }
    int k = size;
    for (int i = k - 1; i >= 0; i--) {   /* pop: weakest first */
        out[i] = heap[0];
        heap[0] = heap[--size];
        sift_down(0);
    }
    printf("${dir === '>' ? 'top' : 'lowest'} %d of %d:", k, n);
    for (int i = 0; i < k; i++)
        printf(" %d", out[i]);
    printf("\\ncomparisons: %ld\\n", comparisons);
    return 0;
}
`;

const TRIE_EX_HEAD = `#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct tnode {
    struct tnode *child[26];             /* 'a' to 'z' */
    bool end;
};

static struct tnode *new_tnode(void)
{
    struct tnode *n = malloc(sizeof *n);
    if (n == NULL) {
        perror("malloc");
        exit(1);
    }
    for (int i = 0; i < 26; i++)
        n->child[i] = NULL;
    n->end = false;
    return n;
}

static void trie_add(struct tnode *t, const char *w)
{
    for (; *w != '\\0'; w++) {
        int i = *w - 'a';
        if (t->child[i] == NULL)
            t->child[i] = new_tnode();
        t = t->child[i];
    }
    t->end = true;
}

static void free_trie(struct tnode *t)
{
    if (t == NULL)
        return;
    for (int i = 0; i < 26; i++)
        free_trie(t->child[i]);
    free(t);
}
`;
const COUNT_PREFIX_STUB = `/* How many words start with prefix (the prefix itself included,
   if it is a word)? The empty prefix counts every word. */
static int count_prefix(const struct tnode *root, const char *prefix)
{
    /* TODO */
    (void)root;
    (void)prefix;
    return 0;
}
`;
const COUNT_PREFIX = `/* Words in the subtree at t, t included. */
static int count_words(const struct tnode *t)
{
    int n = t->end ? 1 : 0;
    for (int i = 0; i < 26; i++)
        if (t->child[i] != NULL)
            n += count_words(t->child[i]);
    return n;
}

/* How many words start with prefix (the prefix itself included,
   if it is a word)? The empty prefix counts every word. */
static int count_prefix(const struct tnode *root, const char *prefix)
{
    const struct tnode *t = root;
    for (; *prefix != '\\0'; prefix++) {
        t = t->child[*prefix - 'a'];
        if (t == NULL)
            return 0;
    }
    return count_words(t);
}
`;
const COUNT_PREFIX_MAIN = `
/* Commands, one per line: "add word" or "count prefix". */
int main(void)
{
    struct tnode *root = new_tnode();
    char line[80], cmd[16], word[32];
    while (fgets(line, sizeof line, stdin) != NULL) {
        int n = sscanf(line, "%15s %31s", cmd, word);
        if (n < 1)
            continue;
        if (n == 1)
            word[0] = '\\0';
        if (strcmp(cmd, "add") == 0 && n == 2)
            trie_add(root, word);
        else if (strcmp(cmd, "count") == 0)
            printf("count %s: %d\\n", word, count_prefix(root, word));
    }
    free_trie(root);
    return 0;
}
`;

const IS_HEAP_STUB = `/* Is a[0..n) a min-heap: every element at least as large as its
   parent? An empty array and a single element are heaps. */
static int is_min_heap(const int *a, int n)
{
    /* TODO: check each i > 0 against its parent a[(i - 1) / 2] */
    (void)a;
    (void)n;
    return 0;
}
`;
const IS_HEAP = `/* Is a[0..n) a min-heap: every element at least as large as its
   parent? An empty array and a single element are heaps. */
static int is_min_heap(const int *a, int n)
{
    for (int i = 1; i < n; i++)
        if (a[i] < a[(i - 1) / 2])
            return 0;
    return 1;
}
`;
const IS_HEAP_MAIN = `
int main(void)
{
    int a[100], n = 0;
    while (n < 100 && scanf("%d", &a[n]) == 1)
        n++;
    printf("%s\\n", is_min_heap(a, n) ? "a min-heap" : "not a min-heap");
    return 0;
}
`;

export const trees: Lesson = {
  id: 'trees',
  group: 'Data structures & algorithms',
  title: 'Trees, heaps and tries',
  icon: 'GitBranch',
  color: '#2f9e44',
  tagline: 'Binary trees and recursion, binary search trees with all three delete cases, a heap in an array for priority queues, and tries for prefixes: built from malloc and pointers, measured by counting comparisons, swaps and nodes.',
  minutes: 110,
  keyPoints: [
    'A **binary tree** node holds a value and two pointers, `left` and `right`; NULL marks a missing child. Almost every tree function is recursive: an answer for the empty tree (NULL), then the answers for the two subtrees combined.',
    '**Preorder** prints a node before its subtrees, **inorder** between them, **postorder** after them. **Level order** visits level by level with a queue. Inorder can also be done without recursion using an explicit stack whose depth is the tree height.',
    'In a **binary search tree** every id in the left subtree is smaller and every id in the right subtree larger, so each comparison discards a whole subtree and inorder visits the ids in sorted order. Decide a duplicates policy: ignore, update, or count.',
    'Deleting from a BST has three cases: a **leaf** is freed and its link set to NULL; a node with **one child** is replaced by that child; a node with **two children** takes the id of its **in-order successor** (the smallest id on its right), which is then deleted from the right subtree.',
    'Free a tree in **postorder**: children before the parent. Freeing the parent first and then reading `t->left` is a use after free.',
    'Search, insert and delete cost one comparison per level, so they depend on the **height**. Random-looking insertion orders keep it near log2 n; sorted input makes a list of height n. Balanced trees (AVL, red-black) rotate nodes to keep the height O(log n).',
    'A **binary heap** is a complete binary tree stored in an array: the parent of index i is (i - 1) / 2 and its children are 2i + 1 and 2i + 2. Push sifts the new leaf up, pop moves the last leaf to the root and sifts it down: O(log n) each. Heapify builds a heap bottom-up in O(n).',
    'A **priority queue** is a heap of records ordered by priority; equal priorities come out in no particular order unless a sequence number breaks the tie.',
    'A **trie** stores words letter by letter: shared prefixes share nodes, lookups cost one step per letter whatever the number of words, and prefix search lists a whole subtree. Delete clears the end mark and prunes nodes that no longer lead to a word. With 26 child pointers per node, the memory cost is high.',
  ],
  blocks: [
    { t: 'p', text: 'Your program keeps 100,000 student records keyed by student id. Ids arrive in any order, records are added and removed all day, and every request asks "who is 48213?" or "list everyone in order". A sorted array finds an id with binary search ([[fn:bsearch]]) in about 17 comparisons, but inserting in the middle moves half the array. A linked list inserts in one step but finds an id only by walking it. Is there a structure that does both quickly, and how would you know without measuring?' },
    { t: 'table', head: ['Structure', 'Find an id', 'Insert or delete', 'In order'], rows: [
      ['Sorted array', 'binary search: about log2 n comparisons', 'move up to n elements', 'already sorted'],
      ['Linked list', 'walk: up to n comparisons', 'relink a pointer, once the place is found', 'only if kept sorted (then insert walks too)'],
      ['Balanced binary search tree', 'about log2 n comparisons', 'about log2 n comparisons, no moves', 'inorder traversal'],
    ] },
    { t: 'p', text: 'A **tree** keeps the pointer flexibility of a list but branches at every node, so a path from the top reaches any of n nodes in about log2 n steps when the tree is bushy. This lesson builds three kinds from scratch: binary search trees (ordered lookup), heaps (always know the smallest) and tries (lookup by prefix). Each program counts its comparisons, swaps or allocations, so the claims about cost are measured, not assumed; the cost notation itself is in [[lesson:complexity]].' },
    { t: 'p', text: 'Every node is a self-referential structure ([[self-referential-structs]]) allocated with [[fn:malloc-free|malloc]], and almost every function is recursive ([[recursion]]). Here is the smallest tree worth the name: three nodes linked by hand.' },
    { t: 'example', id: 'trees-ex-first-tree', title: 'Three nodes and four pointers',
      explain: 'Each node has two child pointers. `root->left->right` follows two links: from 50 to 30, then from 30 to 40. A missing child is a NULL pointer, which is how every function on the next pages knows where the tree ends. The nodes are freed children first, because once a parent is freed its pointers to the children may no longer be read.',
      code: `#include <stdio.h>
#include <stdlib.h>

struct node {
    int id;
    struct node *left, *right;
};

static struct node *new_node(int id)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL) {
        perror("malloc");
        exit(1);
    }
    n->id = id;
    n->left = n->right = NULL;
    return n;
}

int main(void)
{
    struct node *root = new_node(50);    /* the root */
    root->left = new_node(30);           /* 30 < 50: on the left */
    root->right = new_node(70);          /* 70 > 50: on the right */
    root->left->right = new_node(40);    /* 30 < 40 < 50 */

    printf("root %d, left %d, right %d\\n",
           root->id, root->left->id, root->right->id);
    printf("30's right child: %d\\n", root->left->right->id);
    printf("30's left child: %s\\n",
           root->left->left == NULL ? "NULL" : "a node");

    free(root->left->right);             /* children before parents */
    free(root->left);
    free(root->right);
    free(root);
    return 0;
}
`,
      tryThis: ['Add 20 as the left child of 30 and print it through `root->left->left`.', 'Swap the order of two `free` calls so a parent is freed before its child: the program still prints the same, but now it reads freed memory if the child pointer is read after the parent\'s `free`. Which line would that be?'] },

    /* ───────────────────────── binary trees ───────────────────────── */
    { t: 'h', slug: 'binary-trees-and-recursion', text: 'Binary trees and recursion', id: 'binary-tree' },
    { t: 'p', text: 'How many nodes does a tree have, and how tall is it? A loop cannot answer easily, because at every node the path splits in two. Recursion can: a tree is either **empty** (a NULL pointer) or a node with two smaller trees below it. Write the answer for the empty tree, then combine the answers for the left and right subtrees.' },
    { t: 'list', items: [
      'The **root** is the top node; a **leaf** has no children; every other node is **internal**.',
      'The **depth** of a node is the number of links from the root to it. The **height** of a tree, in this lesson, is the number of nodes on its longest root-to-leaf path: 0 for an empty tree, 1 for a single node. (Some books count links instead, giving -1 and 0; both work if used consistently.)',
      'A tree of height h has at most 2^h - 1 nodes, so n nodes need a height of at least about log2 n.',
    ] },
    { t: 'example', id: 'trees-ex-count-height', title: 'Count, height and leaves by recursion',
      explain: 'Each function returns 0 for NULL and otherwise combines its two recursive calls. `count` adds 1 for the node itself; `height` takes the taller side; `leaves` returns 1 when both children are NULL. The tree is the one drawn in the comment: 6 nodes, height 3 (50, 30, 20 is a longest path), leaves 20, 40 and 80.',
      code: `${NODE}
${COUNT_HEIGHT}
int main(void)
{
    /*        50
            /    \\
          30      70
         /  \\       \\
       20    40      80    */
${SAMPLE}

    printf("nodes: %d\\n", count(root));
    printf("height: %d\\n", height(root));
    printf("leaves: %d\\n", leaves(root));
    free_tree(root);
    return 0;
}
`,
      tryThis: ['Give 80 a right child 90: `make(80, NULL, make(90, NULL, NULL))`. Predict all three numbers first.', 'Write `sum` the same way: 0 for NULL, else the id plus the sums of both subtrees. Expect 290.'] },
    { t: 'example', id: 'trees-ex-empty-tree', edge: true, title: 'The empty tree, one node, and a stick',
      explain: 'The base case carries the whole definition. An empty tree (NULL) has count 0 and height 0 without touching memory; a single node has height 1. A "stick" where every node has only a right child is still a binary tree: its height equals its count, the worst shape possible. Forget the `t == NULL` test and the first recursive call on a leaf dereferences NULL.',
      code: `${NODE}
${COUNT_HEIGHT}
static void show(const char *name, const struct node *t)
{
    printf("%-9s count %d, height %d, leaves %d\\n",
           name, count(t), height(t), leaves(t));
}

int main(void)
{
    struct node *one = make(7, NULL, NULL);
    struct node *stick =
        make(1, NULL, make(2, NULL, make(3, NULL, make(4, NULL, NULL))));

    show("empty:", NULL);
    show("one:", one);
    show("stick:", stick);
    free_tree(one);
    free_tree(stick);
    free_tree(NULL);                     /* fine: nothing to do */
    return 0;
}
`,
      tryThis: ['Predict the numbers for a stick of 4 nodes that alternates left and right. Does the shape change the height?'] },

    /* ───────────────────────── traversals ───────────────────────── */
    { t: 'h', slug: 'tree-traversals', text: 'Traversals: preorder, inorder, postorder and level order', id: 'tree-traversal' },
    { t: 'p', text: 'To print every id you must visit every node once, but in which order? The three recursive orders have the same two recursive calls; they differ only in **when the node itself is handled**.' },
    { t: 'table', head: ['Order', 'Node is handled', 'For the sample tree', 'Typical use'], rows: [
      ['preorder', 'before both subtrees', '50 30 20 40 70 80', 'copying a tree, printing it as an outline, saving it to a file'],
      ['inorder', 'between the left and right subtree', '20 30 40 50 70 80', 'a binary search tree in sorted order'],
      ['postorder', 'after both subtrees', '20 40 30 80 70 50', 'freeing a tree; evaluating an expression tree (operands before the operator)'],
      ['level order', 'level by level, left to right', '50 30 70 20 40 80', 'the nodes nearest the root first; printing by levels'],
    ] },
    { t: 'example', id: 'trees-ex-traversals', title: 'The three recursive orders',
      explain: 'The three functions differ only in where the `printf` sits relative to the two recursive calls. Inorder prints 20 30 40 50 70 80, sorted, because this tree is a binary search tree: everything left of a node is smaller, everything right is larger.',
      code: `${NODE}
${TRAVERSALS}
int main(void)
{
${SAMPLE}

    printf("preorder: ");
    preorder(root);
    printf("\\ninorder:  ");
    inorder(root);
    printf("\\npostorder:");
    postorder(root);
    printf("\\n");
    free_tree(root);
    return 0;
}
`,
      tryThis: ['Move the `printf` in `inorder` after the right call and check that it now prints the postorder list.', 'Swap the two recursive calls in `inorder` (right first): what order does it print?'] },
    { t: 'visual', name: 'treeLab', preset: 'traversal' },
    { t: 'sub', text: 'Level order: a queue instead of recursion' },
    { t: 'p', text: 'Level order cannot follow the recursion, which always dives down one side first. It uses a **queue** (first in, first out; built in [[lesson:linear-structures]]): take a node from the front, print it, put its children at the back. Children of earlier nodes are always queued before children of later ones, which is exactly level by level.' },
    { t: 'example', id: 'trees-ex-level-order', title: 'Breadth first with a queue of pointers',
      explain: 'The queue is an array of node pointers with two indices: `head` (next to take) and `tail` (next free slot). Each node is queued exactly once, so `count(t)` slots are always enough and the array never wraps. It is freed before returning; the tree is freed separately.',
      code: `${NODE}
${part('bst', 'count')}
${part('bst', 'levelorder')}
int main(void)
{
${SAMPLE}

    printf("levelorder:");
    levelorder(root);
    printf("\\n");
    free_tree(root);
    return 0;
}
`,
      tryThis: ['Print a `|` each time a new level starts. Hint: before taking nodes, remember `tail`; the current level ends when `head` reaches that value.'] },
    { t: 'sub', text: 'Inorder without recursion: an explicit stack' },
    { t: 'p', text: 'Every recursive call waits on the call stack ([[call-stack]]) for its subtree to finish. You can keep those waiting nodes yourself in an array used as a **stack** (last in, first out; also in [[lesson:linear-structures]]). This matters when a tree can be very deep: a degenerate tree of a million nodes would need a million nested calls.' },
    { t: 'example', id: 'trees-ex-iterative-inorder', title: 'Iterative inorder, with the stack depth measured',
      explain: 'Go left as far as possible, pushing each node; pop one, print it, then do the same for its right subtree. The stack holds exactly the nodes whose left side is being visited, so its largest size equals the height of the tree: 3 here. A fixed array needs a limit, checked before every push.',
      code: `${NODE}
#define MAX_DEPTH 64

static void inorder_iter(struct node *t)
{
    struct node *stack[MAX_DEPTH];
    int top = 0, deepest = 0;

    while (t != NULL || top > 0) {
        while (t != NULL) {              /* go left as far as possible */
            if (top == MAX_DEPTH) {
                fprintf(stderr, "tree deeper than %d\\n", MAX_DEPTH);
                return;
            }
            stack[top++] = t;
            if (top > deepest)
                deepest = top;
            t = t->left;
        }
        t = stack[--top];                /* the leftmost unvisited node */
        printf(" %d", t->id);
        t = t->right;                    /* then its right subtree */
    }
    printf("\\nlargest stack: %d\\n", deepest);
}

int main(void)
{
${SAMPLE}

    printf("inorder:");
    inorder_iter(root);
    free_tree(root);
    return 0;
}
`,
      tryThis: ['Replace the tree with the stick 1, 2, 3, 4 (all left children: `make(4, make(3, make(2, make(1, NULL, NULL), NULL), NULL), NULL)`). How large does the stack get?'] },

    /* ───────────────────────── binary search trees ───────────────────────── */
    { t: 'h', slug: 'binary-search-trees', text: 'Binary search trees: insert, find, min and max', id: 'binary-search-tree' },
    { t: 'p', text: 'How can a tree find an id without visiting every node? Keep one rule at every node: **all ids in the left subtree are smaller, all ids in the right subtree are larger**. Then one comparison at a node tells you which side the id must be on, and the other side, possibly half the tree, is never looked at. That is binary search on a structure that can grow and shrink.' },
    { t: 'list', items: [
      '**find**: start at the root; equal means found; smaller goes left, larger goes right; reaching NULL means it is not there.',
      '**insert**: do the same search; the NULL link where it ends is exactly where the new node belongs.',
      '**min / max**: follow left links (right links) until there are none. No comparisons at all.',
      '**Duplicates**: decide a policy before writing insert. This lesson\'s program keeps a **set** (a second insert of the same id is refused). A **map** updates the record\'s data instead; a multiset could store a count in the node. Sending equal ids consistently to one side also works but makes delete and find ambiguous.',
    ] },
    { t: 'example', id: 'trees-ex-bst-students', title: 'Student records keyed by id',
      explain: 'Each node is a whole record: id, name and two links. `insert` updates the name when the id is already there (a map policy), so 1042 is renamed instead of duplicated. `find` is a loop, not recursion: each step moves one level down. The inorder listing comes out sorted by id without any sorting.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct student {
    int id;
    char name[16];
    struct student *left, *right;
};

/* Inserts or updates; returns the root of the subtree. */
static struct student *insert(struct student *t, int id, const char *name)
{
    if (t == NULL) {
        t = malloc(sizeof *t);
        if (t == NULL) {
            perror("malloc");
            exit(1);
        }
        t->id = id;
        t->left = t->right = NULL;
    } else if (id < t->id) {
        t->left = insert(t->left, id, name);
        return t;
    } else if (id > t->id) {
        t->right = insert(t->right, id, name);
        return t;
    }
    snprintf(t->name, sizeof t->name, "%s", name);  /* new or update */
    return t;
}

static const struct student *find(const struct student *t, int id)
{
    while (t != NULL && t->id != id)
        t = id < t->id ? t->left : t->right;
    return t;
}

static void list(const struct student *t)
{
    if (t == NULL)
        return;
    list(t->left);
    printf("  %d %s\\n", t->id, t->name);
    list(t->right);
}

static void free_all(struct student *t)
{
    if (t == NULL)
        return;
    free_all(t->left);
    free_all(t->right);
    free(t);
}

int main(void)
{
    struct student *root = NULL;
    root = insert(root, 1042, "Asha");
    root = insert(root, 1017, "Ben");
    root = insert(root, 1093, "Chen");
    root = insert(root, 1030, "Dana");
    root = insert(root, 1042, "Asha K.");   /* same id: update */

    const int wanted[] = { 1030, 1050 };
    for (int i = 0; i < 2; i++) {
        const struct student *s = find(root, wanted[i]);
        printf("find %d: %s\\n", wanted[i], s ? s->name : "no such id");
    }
    printf("by id:\\n");
    list(root);
    free_all(root);
    return 0;
}
`,
      tryThis: ['Change the update policy to "refuse": return without copying the name when the id exists. What does the listing show for 1042 now?', 'Add 1001, then 1000: where do they go, and how many comparisons does `find(root, 1000)` make?'] },
    { t: 'p', text: 'The lab runs the course\'s full BST program on your commands. Its `cmp` function counts every key comparison, and each command prints how many it used. Step through and watch a whole subtree drop out of the search at every comparison.' },
    { t: 'visual', name: 'treeLab', preset: 'bst' },
    { t: 'example', id: 'trees-ex-bst-program', title: 'The BST program the lab models',
      explain: 'One command per line on stdin. Insert is recursive and returns the new root of each subtree, so `root = bst_insert(root, …)` also handles the very first node. Each line ends with the comparisons that command made: 40 is found after 3 (50, 30, 40), the missing 65 also costs 3 (50, 70, 60, then a NULL link). The last line proves the cleanup: every allocated node was freed.',
      code: BST, stdin: 'insert 50\ninsert 30\ninsert 70\ninsert 20\ninsert 40\ninsert 60\nfind 40\nfind 65\ninsert 30\nmin\nmax\ninorder\n',
      tryThis: ['Add `insert 65`, then `find 65` again: how many comparisons now?', 'Add `levelorder` and `height` at the end.', 'Feed the same ids in the order 20 30 40 50 60 70 and compare `height`.'] },
    { t: 'example', id: 'trees-ex-bst-duplicates', edge: true, title: 'Duplicates, negative ids and an empty tree',
      explain: 'Commands on an empty tree are safe: `min` and `max` check for NULL first, and `find` and `delete` stop at the NULL root without a single comparison (so no count is printed). A repeated id is compared down to the existing node and refused: `allocated` stays at 3. Negative ids need no special case; only the order matters.',
      code: BST, stdin: 'min\nfind 5\ndelete 5\ninsert 5\ninsert 5\ninsert -3\ninsert 5\ninsert 0\ncount\ninorder\n',
      tryThis: ['Change `bst_insert` so equal ids go right (`else t->right = …` without the `c > 0` test). How many nodes does `count` report now, and what does `find 5` find?'] },

    /* ───────────────────────── deletion ───────────────────────── */
    { t: 'h', slug: 'deleting-from-a-binary-search-tree', text: 'Deleting from a binary search tree', id: 'bst-delete' },
    { t: 'p', text: 'A student leaves: delete their id. Freeing the node is easy; the hard part is that its children must stay in the tree, in order. What happens depends on how many children the node has.' },
    { t: 'table', head: ['Case', 'What to do', 'Why the order survives'], rows: [
      ['leaf (no children)', 'free it; its parent\'s link becomes NULL', 'nothing else moves'],
      ['one child', 'free it; the child takes its place in the parent\'s link', 'the whole child subtree was already on the correct side of the parent'],
      ['two children', 'copy the **in-order successor** (smallest id in the right subtree) into the node, then delete the successor from the right subtree', 'the successor is larger than everything on the left and smaller than everything else on the right; it has no left child, so deleting it is case 1 or 2'],
    ] },
    { t: 'p', text: 'The in-order predecessor (largest id on the left) works equally well; choose one and use it consistently. Because `bst_delete` returns the new root of each subtree, the caller writes the result back into the link that pointed to the node: `t->left = bst_delete(t->left, …)`. That one assignment handles every case, including deleting the root. (Another common style passes a pointer to the link itself, `struct node **`: see [[double-pointers]].)' },
    { t: 'visual', name: 'treeLab', preset: 'bst-delete' },
    { t: 'example', id: 'trees-ex-bst-delete', title: 'All three cases, then a missing id',
      explain: '20 is a leaf, 60 has one child (65) that moves up, and 50 has two children: the smallest id on its right is now 65, which is copied over 50 and then deleted from the right subtree (where it is a leaf). Deleting 99 compares its way down to a NULL link and changes nothing. The inorder listing is still sorted, and `freed` equals `allocated` at the end.',
      code: BST, stdin: 'insert 50\ninsert 30\ninsert 70\ninsert 20\ninsert 40\ninsert 60\ninsert 80\ninsert 65\ndelete 20\ndelete 60\ndelete 50\ndelete 99\npreorder\ninorder\n',
      tryThis: ['Delete 30 next (it now has only the child 40). Predict the preorder list.', 'Delete the root three times in a row and check `inorder` after each.'] },
    { t: 'example', id: 'trees-ex-delete-root', edge: true, title: 'Deleting the root until the tree is empty',
      explain: 'The root is not special: `root = bst_delete(root, …)` stores whatever replaces it. With two children the root keeps its node and takes the successor\'s id; with one child the child becomes the root; deleting the last node makes `root` NULL, and the following commands work on an empty tree. Nodes freed during the deletes are counted, so the final line still shows no leak.',
      code: BST, stdin: 'insert 2\ninsert 1\ninsert 3\ndelete 2\npreorder\ndelete 3\npreorder\ndelete 1\npreorder\ndelete 1\nmin\ncount\n' },
    { t: 'sub', text: 'Freeing a whole tree: postorder' },
    { t: 'p', text: 'A node\'s children can only be reached through the node, so they must be freed first: that is a **postorder** traversal (`free_tree` in the program above). Freeing in preorder frees the node and then reads `t->left` from freed memory, a use after free ([[memory-bugs]]). It often appears to work, which is why a sanitizer ([[sanitizers]]) is the right test.' },
    { t: 'tool', id: 'trees-tool-preorder-free', tool: 'asan', title: 'Freeing in preorder: AddressSanitizer reports the use after free',
      explain: 'The report names the bad read (`free_tree` reading `t->left`), where the memory was freed (the line just before, in the same function) and where it was allocated (`make`). Moving `free(t)` after the two recursive calls fixes it. In a case this simple, gcc 12 and later also warn at compile time (`-Wuse-after-free`, enabled by `-Wall`); through other pointers or other functions only the sanitizer catches it.',
      code: `${NODE.replace(`static void free_tree(struct node *t)
{
    if (t == NULL)
        return;
    free_tree(t->left);
    free_tree(t->right);
    free(t);
}`, `/* WRONG: the parent is freed first */
static void free_tree(struct node *t)
{
    if (t == NULL)
        return;
    free(t);
    free_tree(t->left);                  /* reads freed memory */
    free_tree(t->right);
}`)}
int main(void)
{
    struct node *root = make(2, make(1, NULL, NULL), NULL);
    free_tree(root);
    return 0;
}
` },

    /* ───────────────────────── balance ───────────────────────── */
    { t: 'h', slug: 'degenerate-trees-and-balance', text: 'Degenerate trees: when a BST becomes a list', id: 'bst-balance' },
    { t: 'p', text: 'Every operation walks one path from the root, so its cost is the **height** of the tree, not the number of nodes. What decides the height? Only the order in which ids were inserted. Insert ids that arrive already sorted (new students get increasing ids!) and every new id is larger than all before it: it goes right, right, right… and the "tree" is a linked list.' },
    { t: 'example', id: 'trees-ex-degenerate', title: 'Sorted against shuffled insertion, measured',
      explain: 'The same ids 1..n are inserted in sorted order and in a shuffled order (a fixed pseudo-random shuffle, so the numbers are the same on every run). Sorted input gives height n and n(n-1)/2 comparisons to build: 1999000 for n = 2000. Shuffled input gives height 26 for n = 2000 (a small multiple of log2 2000 ≈ 11) and about 12 comparisons per insert. The last column is the average cost of finding each id once.',
      code: `${program('bst', ['declarations', 'cmp', 'new_node', 'bst_insert', 'bst_find', 'height', 'free_tree'])}
/* Inserts 1..n in sorted or shuffled order and measures the tree. */
static void measure(int n, int sorted)
{
    int *ids = malloc((size_t)n * sizeof *ids);
    if (ids == NULL) {
        perror("malloc");
        exit(1);
    }
    for (int i = 0; i < n; i++)
        ids[i] = i + 1;
    unsigned seed = 2024;                /* the same shuffle every run */
    for (int i = n - 1; !sorted && i > 0; i--) {
        seed = seed * 1103515245u + 12345u;
        int j = (int)((seed >> 8) % (unsigned)(i + 1));
        int t = ids[i];
        ids[i] = ids[j];
        ids[j] = t;
    }

    struct node *root = NULL;
    long c0 = comparisons;
    for (int i = 0; i < n; i++) {
        int added = 0;
        root = bst_insert(root, ids[i], &added);
    }
    long build = comparisons - c0;
    c0 = comparisons;
    for (int id = 1; id <= n; id++)
        bst_find(root, id);
    printf("%5d %-8s %6d %10ld %8.1f\\n", n, sorted ? "sorted" : "shuffled",
           height(root), build, (double)(comparisons - c0) / n);
    free_tree(root);
    free(ids);
}

int main(void)
{
    printf("    n order    height   to build  per find\\n");
    for (int n = 250; n <= 2000; n *= 2) {
        measure(n, 1);
        measure(n, 0);
    }
    printf("allocated %ld, freed %ld\\n", allocated, freed);
    return 0;
}
`,
      tryThis: ['Insert in the order "middle first": the middle id, then the middles of each half (recursively). What height do you get for n = 2000?', 'Doubling n doubles the shuffled numbers (a little more) but multiplies the sorted ones by 4. Check it in the table.'] },
    { t: 'p', text: 'Sorted input is not rare: ids from a counter, timestamps, names read from an already sorted file. **Self-balancing** trees fix it by restructuring after each insert or delete with small local **rotations** that keep the in-order sequence unchanged. An **AVL tree** keeps the heights of the two subtrees of every node within 1 of each other; a **red-black tree** colours nodes and keeps every root-to-leaf path within a factor of 2 of the shortest. Both guarantee O(log n) height whatever the insertion order, at the cost of more code per update; this lesson does not implement them. In practice you use a library: glibc\'s `tsearch` family (POSIX) is a red-black tree, as is the tree library in the Linux kernel (`lib/rbtree.c`). Another option, when all the data is known up front, is a sorted array and [[fn:bsearch]].' },
    { t: 'note', tone: 'info', title: 'Comparisons are the measurement here', text: 'The tables count comparisons, which are the same on every machine. Wall-clock time also depends on the processor, the cache and the compiler options; if you want to see it, time the sorted and shuffled runs with n = 20000 on your own machine (times vary from run to run).' },

    /* ───────────────────────── heaps ───────────────────────── */
    { t: 'h', slug: 'binary-heaps', text: 'Binary heaps: a tree in an array', id: 'binary-heap' },
    { t: 'p', text: 'A print server, a timer list, an emergency room: each needs only "give me the most urgent item" and "add an item", over and over. A sorted array makes adding cost O(n); a BST works but keeps far more order than needed. A **heap** keeps just enough: every parent is smaller than (or equal to) its children, so the smallest is always at the top. That is a **min-heap**; a max-heap uses the opposite comparison.' },
    { t: 'p', text: 'A heap is always a **complete** binary tree: every level full except the last, which fills from the left. Such a tree needs no pointers at all. Number the nodes level by level and store them in an array; the links become arithmetic.' },
    { t: 'table', head: ['For index i', 'Formula', 'Example: i = 4'], rows: [
      ['parent', '(i - 1) / 2 (integer division)', '1'],
      ['left child', '2i + 1', '9'],
      ['right child', '2i + 2', '10'],
      ['is a leaf', '2i + 1 >= size', 'with size 7: yes'],
    ] },
    { t: 'example', id: 'trees-ex-heap-index', title: 'Index arithmetic on a heap array',
      explain: 'The array 10 20 15 40 30 25 50 is a min-heap: each element is at least its parent. Read in index order, the array is the tree level by level: 10; then 20 15; then 40 30 25 50. No node stores a pointer, which also makes the whole heap one allocation that is cache-friendly to scan.',
      code: `#include <stdio.h>

int main(void)
{
    const int a[] = { 10, 20, 15, 40, 30, 25, 50 };
    const int n = (int)(sizeof a / sizeof a[0]);

    for (int i = 0; i < n; i++) {
        printf("a[%d] = %d", i, a[i]);
        if (i > 0)
            printf(", parent a[%d] = %d", (i - 1) / 2, a[(i - 1) / 2]);
        if (2 * i + 1 < n)
            printf(", children %d", a[2 * i + 1]);
        if (2 * i + 2 < n)
            printf(" and %d", a[2 * i + 2]);
        printf("\\n");
    }
    for (int start = 0, len = 1; start < n; start += len, len *= 2) {
        printf("level:");
        for (int i = start; i < start + len && i < n; i++)
            printf(" %d", a[i]);
        printf("\\n");
    }
    return 0;
}
`,
      tryThis: ['Change a[4] from 30 to 5. Which check fails? Which element would sift-up swap it with?'] },
    { t: 'sub', text: 'Push: sift up. Pop: sift down.' },
    { t: 'list', items: [
      '**push**: put the new value in the next free slot (the next leaf), then **sift up**: while it is smaller than its parent, swap them. At most one swap per level: O(log n).',
      '**pop**: the answer is `a[0]`. Move the last leaf into `a[0]`, shrink the size, then **sift down**: while a child is smaller, swap with the **smaller** child (so the new parent is smaller than both). Also O(log n).',
      '**peek**: `a[0]`, no work at all.',
      'The array grows by doubling with [[fn:realloc]], as any dynamic array does ([[calloc-realloc]]).',
    ] },
    { t: 'visual', name: 'treeLab', preset: 'heap' },
    { t: 'example', id: 'trees-ex-heap-program', title: 'The heap program the lab models',
      explain: 'Watch `grow` double the capacity from 0 to 4 to 8. Each push or pop line ends with its comparisons and swaps. After pushing 40 20 50 10 30 the array is 10 20 50 40 30: not sorted, but every parent is smaller than its children. `heapify` appends several values at once and repairs the whole array bottom-up. One `free` releases everything.',
      code: HEAP, stdin: 'push 40\npush 20\npush 50\npush 10\npush 30\nprint\npop\nprint\npop\nheapify 90 5 70\nprint\npop\npop\n',
      tryThis: ['Push 1 2 3 4 5 6 7 (in increasing order): how many swaps? Then push 7 6 5 4 3 2 1 into a fresh heap.', 'Pop until empty and one more time.'] },
    { t: 'sub', text: 'Building a heap: n pushes or heapify' },
    { t: 'p', text: 'To turn n values into a heap you can push them one by one, which costs up to log2 n swaps each. **Heapify** does better: put all values in the array, then sift down every node that has a child, from the last such node (index n/2 - 1) back to the root. Most nodes are near the bottom and can only sink a level or two, so the total work is O(n), not O(n log n).' },
    { t: 'example', id: 'trees-ex-heap-build', edge: true, title: 'n pushes against heapify, on the worst input',
      explain: 'The values n, n-1, …, 1 arrive in decreasing order, the worst case for a min-heap: every push sifts the new smallest value all the way to the root. Pushes need about n log2 n swaps; heapify stays under n swaps and about 2n comparisons. The array is allocated at its final size up front, so `grow` never runs. Heap sort, which pops a heapified array, is in [[lesson:sorting]].',
      code: `${program('heap', ['declarations', 'less', 'swap', 'sift_up', 'sift_down', 'grow', 'heap_push', 'heapify'])}
static void build(int n, int use_heapify)
{
    struct heap h = { malloc((size_t)n * sizeof(int)), 0, n };
    if (h.a == NULL) {
        perror("malloc");
        exit(1);
    }
    comparisons = swaps = 0;
    if (use_heapify) {
        for (int i = 0; i < n; i++)
            h.a[h.size++] = n - i;       /* n, n-1, ..., 1 */
        heapify(&h);
    } else {
        for (int i = 0; i < n; i++)
            heap_push(&h, n - i);
    }
    printf("%6d %-9s %11ld %7ld   smallest %d\\n", n,
           use_heapify ? "heapify" : "n pushes", comparisons, swaps, h.a[0]);
    free(h.a);
}

int main(void)
{
    printf("     n method    comparisons   swaps\\n");
    for (int n = 1000; n <= 64000; n *= 4) {
        build(n, 0);
        build(n, 1);
    }
    return 0;
}
` },

    /* ───────────────────────── priority queues ───────────────────────── */
    { t: 'h', slug: 'priority-queues', text: 'Priority queues: schedulers and top-k', id: 'priority-queue' },
    { t: 'p', text: 'A **priority queue** is the abstract operation set "insert with a priority, remove the most urgent"; a heap is how it is usually built. The elements are records, and the heap compares only their priority. Two classic uses follow: a task scheduler and keeping the best k scores.' },
    { t: 'example', id: 'trees-ex-scheduler', title: 'A task scheduler',
      explain: 'Tasks are `struct task` records in a growable heap ordered by `before`: smaller priority first, and among equal priorities the earlier arrival (smaller `seq`) first. That tie-break makes equal-priority tasks run first come, first served; without it a heap gives no such promise (next example). The heap moves whole structures; for large records, a heap of pointers or indices moves less.',
      code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct task {
    int priority;                        /* smaller runs first */
    long seq;                            /* arrival order: breaks ties */
    char name[16];
};

struct pq {
    struct task *a;
    int size, cap;
};

static int before(const struct task *x, const struct task *y)
{
    if (x->priority != y->priority)
        return x->priority < y->priority;
    return x->seq < y->seq;
}

static void swap(struct pq *q, int i, int j)
{
    struct task t = q->a[i];
    q->a[i] = q->a[j];
    q->a[j] = t;
}

static void pq_push(struct pq *q, struct task t)
{
    if (q->size == q->cap) {
        int cap = q->cap > 0 ? 2 * q->cap : 4;
        struct task *a = realloc(q->a, (size_t)cap * sizeof *a);
        if (a == NULL) {
            perror("realloc");
            exit(1);
        }
        q->a = a;
        q->cap = cap;
    }
    int i = q->size++;
    q->a[i] = t;
    while (i > 0 && before(&q->a[i], &q->a[(i - 1) / 2])) {
        swap(q, i, (i - 1) / 2);
        i = (i - 1) / 2;
    }
}

static struct task pq_pop(struct pq *q)  /* q->size > 0 */
{
    struct task top = q->a[0];
    q->a[0] = q->a[--q->size];
    for (int i = 0;;) {
        int l = 2 * i + 1, r = l + 1, m = i;
        if (l < q->size && before(&q->a[l], &q->a[m]))
            m = l;
        if (r < q->size && before(&q->a[r], &q->a[m]))
            m = r;
        if (m == i)
            break;
        swap(q, i, m);
        i = m;
    }
    return top;
}

/* "add <priority> <name>" queues a task; "run" runs the next one. */
int main(void)
{
    struct pq q = { NULL, 0, 0 };
    char line[64], cmd[8];
    long seq = 0;
    struct task t;

    while (fgets(line, sizeof line, stdin) != NULL) {
        if (sscanf(line, "%7s", cmd) != 1)
            continue;
        if (strcmp(cmd, "add") == 0 &&
            sscanf(line, "%*s %d %15s", &t.priority, t.name) == 2) {
            t.seq = seq++;
            pq_push(&q, t);
        } else if (strcmp(cmd, "run") == 0 && q.size > 0) {
            t = pq_pop(&q);
            printf("run %s (priority %d)\\n", t.name, t.priority);
        }
    }
    while (q.size > 0) {
        t = pq_pop(&q);
        printf("at exit: %s (priority %d)\\n", t.name, t.priority);
    }
    free(q.a);
    return 0;
}
`,
      stdin: 'add 2 backup\nadd 1 alarm\nadd 3 report\nadd 1 email\nrun\nadd 0 fire-drill\nrun\nrun\nadd 1 lunch\n',
      tryThis: ['Add `add 1 coffee` before the first `run`. Where does it run relative to alarm and email?', 'Make larger numbers more urgent by changing two `<` in `before`.'] },
    { t: 'example', id: 'trees-ex-heap-ties', edge: true, title: 'Equal priorities do not keep their order',
      explain: 'Six tasks with the same priority, added in order t1 … t6. Ordered by priority alone, every comparison between them is "not before", so pops return whatever sift-down leaves at the root: here t1 t6 t5 t4 t3 t2, not the arrival order. A heap is not **stable**. Adding the arrival number as a second key restores first come, first served.',
      code: `#include <stdio.h>

struct task {
    int priority;
    int seq;
};

static int use_seq;                      /* break ties by arrival? */

static int before(const struct task *x, const struct task *y)
{
    if (x->priority != y->priority || !use_seq)
        return x->priority < y->priority;
    return x->seq < y->seq;
}

static void run(void)
{
    struct task a[6];
    int size = 0;
    for (int k = 0; k < 6; k++) {        /* push t1 .. t6, priority 1 */
        int i = size++;
        a[i] = (struct task){ 1, k + 1 };
        for (; i > 0 && before(&a[i], &a[(i - 1) / 2]); i = (i - 1) / 2) {
            struct task t = a[i];
            a[i] = a[(i - 1) / 2];
            a[(i - 1) / 2] = t;
        }
    }
    printf("%-14s", use_seq ? "with seq:" : "priority only:");
    while (size > 0) {
        printf(" t%d", a[0].seq);
        a[0] = a[--size];
        for (int i = 0;;) {
            int l = 2 * i + 1, r = l + 1, m = i;
            if (l < size && before(&a[l], &a[m]))
                m = l;
            if (r < size && before(&a[r], &a[m]))
                m = r;
            if (m == i)
                break;
            struct task t = a[i];
            a[i] = a[m];
            a[m] = t;
            i = m;
        }
    }
    printf("\\n");
}

int main(void)
{
    use_seq = 0;
    run();
    use_seq = 1;
    run();
    return 0;
}
` },
    { t: 'sub', text: 'Top-k: the best k of n scores' },
    { t: 'p', text: 'To print the 3 best scores of a million, sorting all of them is wasteful. Keep a **min-heap of size k** holding the best k so far. Its root is the weakest of them, so a new score only needs one comparison with the root to be rejected; if it is better, it replaces the root and sifts down. The cost is O(n log k), and memory is k ints however long the input.' },
    { t: 'example', id: 'trees-ex-top-k', title: 'The top 3 scores from a stream',
      explain: 'The heap holds at most K = 3 scores. Most scores are rejected after a single comparison with the root. At the end the heap is popped weakest first into `out` from the back, so the scores print best first. With fewer than K scores, all of them are printed.',
      code: TOPK('>'), stdin: '72 95 58 81 99 64 88 91 70 77 85 93\n',
      tryThis: ['Give it only 2 scores.', 'Feed 20 scores in increasing order: every one beats the root. How many comparisons now?'] },

    /* ───────────────────────── tries ───────────────────────── */
    { t: 'h', slug: 'tries', text: 'Tries: lookup by prefix', id: 'trie' },
    { t: 'p', text: 'As you type "ca" in a search box, it offers "car", "care", "cat". A BST of words could find "ca", but listing every word that **starts** with it needs more. A **trie** (from re*trie*val) stores the words letter by letter: each node is a prefix, each child link adds one letter, and a flag marks the nodes where a whole word ends. All words starting with "ca" are exactly the subtree below the node for "ca".' },
    { t: 'list', items: [
      '**insert** (`trie_add`): follow the letters, creating missing nodes; mark the last one as a word end. Shared prefixes reuse existing nodes.',
      '**search**: follow the letters; the word exists only if every link exists **and** the last node is marked. A path that exists but is unmarked is just a prefix.',
      '**prefix search**: walk to the prefix\'s node, then list every word below it (a preorder traversal, child `a` first, so alphabetical).',
      '**delete**: clear the end mark, then on the way back up free every node that now ends no word and has no children (**pruning**), stopping at the first node still in use.',
      '**cost**: one step per letter, whether the trie holds ten words or ten million. The price is memory: here every node has 26 pointers.',
    ] },
    { t: 'visual', name: 'treeLab', preset: 'trie' },
    { t: 'example', id: 'trees-ex-trie-program', title: 'The trie program the lab models',
      explain: '"care" adds only one node because c, a, r already exist. `find ca` follows two links that exist, but the node is not marked, so "ca" is only a prefix. Deleting "care" frees its one private node; deleting "dog" frees all three of its nodes and stops at the root. The `steps` count is links followed: it depends on word length, not on how many words there are.',
      code: TRIE, stdin: 'add cat\nadd car\nadd care\nadd dog\nfind ca\nfind car\nprefix ca\nprefix\ndelete care\ndelete dog\nprefix c\nnodes\n',
      tryThis: ['Add `delete car` and then `nodes`: which nodes survive, and why?', 'Try `add Cat`: the program refuses it. What would `*w - \'a\'` be for \'C\'?'] },
    { t: 'example', id: 'trees-ex-trie-memory', edge: true, title: 'What a trie costs in memory',
      explain: 'Seven names with 34 letters in total need only 20 nodes besides the root, because ana, anand, anil and anita share "an" and ravi, ravindra and rahul share "ra". But every node holds 26 pointers: on the x86-64 Linux machine that recorded this output, pointers are 8 bytes, so a node is 216 bytes (26 × 8 plus the `bool`, rounded up to a multiple of 8). The 21 nodes use 4536 bytes for names that fit in 7 × 16 = 112 bytes as fixed-size strings. Real tries shrink nodes: a sorted list or bitmap of present children, or one node per run of letters (a radix tree).',
      code: `${TRIE_EX_HEAD}
static int nodes(const struct tnode *t)
{
    int n = 1;
    for (int i = 0; i < 26; i++)
        if (t->child[i] != NULL)
            n += nodes(t->child[i]);
    return n;
}

int main(void)
{
    const char *names[] = { "ana", "anand", "anil", "anita",
                            "ravi", "ravindra", "rahul" };
    const int count = (int)(sizeof names / sizeof names[0]);
    struct tnode *root = new_tnode();
    size_t letters = 0;

    for (int i = 0; i < count; i++) {
        trie_add(root, names[i]);
        letters += strlen(names[i]);
    }
    int n = nodes(root);
    printf("%d names, %zu letters, %d nodes (root included)\\n",
           count, letters, n);
    printf("sizeof(struct tnode) = %zu bytes\\n", sizeof(struct tnode));
    printf("trie: %zu bytes; as char[16] strings: %zu bytes\\n",
           (size_t)n * sizeof(struct tnode), count * sizeof(char[16]));
    free_trie(root);
    return 0;
}
`,
      tryThis: ['Add "anand" a second time: does the node count change?', 'Add a name with no shared prefix, such as "zoe": how many nodes does it add?'] },
    { t: 'p', text: 'A **binary trie** has just two links per node, for the bits 0 and 1. Routers use one to find the **longest matching prefix** of an IP address: walk the address bit by bit and remember the last node that holds a route. Project 12 builds a routing table on a bit trie. For exact lookups of whole keys, a hash table ([[lesson:hash-tables]]) is usually smaller and faster; a trie wins when prefixes or sorted order matter.' },

    /* ───────────────────────── real world ───────────────────────── */
    { t: 'h', slug: 'where-trees-are-used', text: 'Where trees, heaps and tries are used' },
    { t: 'uses', items: [
      { icon: 'Database', title: 'Databases and file systems', text: 'Disk-based data uses **B-trees**: many keys per node, so a lookup reads only a few disk blocks. SQLite stores every table and index as a B-tree (its file-format documentation describes the page layout); many file systems (XFS, Btrfs, NTFS) index directories and files with similar trees.' },
      { icon: 'Cpu', title: 'Operating system kernels', text: 'The Linux kernel ships a red-black tree library (`lib/rbtree.c`, documented in the kernel\'s core-api/rbtree guide); its CPU scheduler keeps runnable tasks ordered in one, so picking the next task is cheap.' },
      { icon: 'Layers', title: 'The C library', text: 'POSIX `tsearch`, `tfind` and `tdelete` keep a binary search tree for you; glibc implements them as a red-black tree, so sorted input cannot degenerate it (see the glibc manual, "Tree Search Function").' },
      { icon: 'Repeat', title: 'Timers and event loops', text: 'Event libraries such as libevent keep pending timeouts in a min-heap: the next timer to expire is always at the root. Shortest-path algorithms use the same priority queue ([[lesson:graphs]]).' },
      { icon: 'Binary', title: 'Compression', text: 'Huffman coding (used by DEFLATE, in zip and gzip) builds its code tree by repeatedly popping the two least frequent symbols from a priority queue; zlib does this with a heap.' },
      { icon: 'Network', title: 'Routing and autocomplete', text: 'Routers find the longest matching IP prefix in a bit trie (Linux\'s IPv4 routing table is a compressed trie, `fib_trie`). Autocomplete, spell checkers and dictionaries use character tries.' },
    ] },
    { t: 'p', text: 'Compilers are full of trees too: a parser turns `a + b * c` into an expression tree whose postorder traversal is exactly the order of evaluation.' },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'trees-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'The exercises are checked by running your program on several inputs. Some tests call your functions directly with other trees, so a program that only prints the expected text cannot pass.' },
    { t: 'exercise', id: 'trees-ex-count-leaves', kind: 'complete', level: 'easy', title: 'Count the leaves',
      task: 'Complete `count_leaves` so it returns the number of leaves (nodes with no children) of the binary search tree built from the ids on stdin. An empty tree has 0 leaves.',
      starter: `${EX_HEAD}
${COUNT_LEAVES_STUB}${LEAVES_MAIN}`,
      solution: `${EX_HEAD}
${COUNT_LEAVES}${LEAVES_MAIN}`,
      tests: [
        { stdin: '50 30 70 20 40\n', label: 'the sample tree, missing 80' },
        { stdin: '\n7\n1 2 3 4 5\n', fn: true, label: 'empty, one node, a stick' },
        { stdin: '50 30 70 20 40 60 80\n50 30 20\n7 7 7\n', fn: true, label: 'full tree, a left stick, duplicates' },
      ],
      harness: `#include <stdio.h>
#include <string.h>
${READ_TREE}
int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {   /* one tree a line */
        line[strcspn(line, "\\n")] = '\\0';
        struct node *root = h_read_tree(line);
        printf("[%s]: %d leaves\\n", line, count_leaves(root));
        free_tree(root);
    }
    return 0;
}
`,
      hints: ['Three cases, in this order: `t == NULL`, then "both children are NULL", then the sum of the two recursive calls.', 'Returning `count_leaves(t->left) + count_leaves(t->right)` alone is never 1 for a leaf: something must return 1.'],
      explain: 'Like every tree function: an answer for NULL, an answer for a leaf, and the two subtrees combined. A stick has exactly one leaf whatever its length.' },
    { t: 'exercise', id: 'trees-ex-heap-check', kind: 'complete', level: 'easy', title: 'Is this array a min-heap?',
      task: 'Complete `is_min_heap` so it returns 1 when no element of `a[0..n)` is smaller than its parent, and 0 otherwise. Arrays of 0 or 1 elements are heaps; equal values are allowed.',
      starter: `#include <stdio.h>

${IS_HEAP_STUB}${IS_HEAP_MAIN}`,
      solution: `#include <stdio.h>

${IS_HEAP}${IS_HEAP_MAIN}`,
      tests: [
        { stdin: '10 20 15 40 30 25 50\n', label: 'the heap from the lesson' },
        { stdin: '10 20 15 40 5\n', label: 'a deep element smaller than its parent' },
        { stdin: '\n', fn: true, label: 'empty array' },
        { stdin: '3\n1 2\n2 1\n4 4 4 4\n1 3 2 7 4 2 9\n1 3 2 7 4 1\n', fn: true, label: 'one element, two, equal values, a bad last leaf' },
      ],
      harness: `#include <stdio.h>
int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {   /* one array a line */
        int a[64], n = 0, used;
        char *p = line;
        while (n < 64 && sscanf(p, "%d%n", &a[n], &used) == 1) {
            n++;
            p += used;
        }
        printf("n=%d: %d\\n", n, is_min_heap(a, n));
    }
    return 0;
}
`,
      hints: ['Check every i from 1 to n - 1 against its parent `a[(i - 1) / 2]`.', 'Start at i = 1: the root has no parent, and an empty or one-element array has nothing to check.'],
      explain: 'The heap property only relates each element to its parent, so one loop over i >= 1 checks the whole tree. The order between siblings does not matter.' },
    { t: 'exercise', id: 'trees-ex-fix-delete', kind: 'fix', level: 'medium', title: 'The delete that loses a subtree',
      task: 'The program inserts the ids on line 1, deletes the ids on line 2 and prints the remaining ids in order. With some inputs, ids that were never deleted disappear. Find and fix the bug in `delete_id`.',
      starter: `${EX_HEAD}
${DELETE_BUG}${DELETE_MAIN}`,
      solution: `${EX_HEAD}
${DELETE_OK}${DELETE_MAIN}`,
      tests: [
        { stdin: '50 30 70 80\n70\n', label: 'delete a node whose only child is on the right' },
        { stdin: '50 30 70 20\n30\n', label: 'delete a node whose only child is on the left' },
        { stdin: '5 3 8 1 4 7 9 6\n8 3 5 99\n', fn: true, label: 'two children, a missing id, the root' },
        { stdin: '1 2 3 4 5\n1 1 3\n', fn: true, label: 'a right stick: delete the root and inside' },
      ],
      harness: `#include <stdio.h>
static void h_walk(const struct node *t)
{
    if (t == NULL)
        return;
    h_walk(t->left);
    printf(" %d", t->id);
    h_walk(t->right);
}
int main(void)
{
    char line[256];
    struct node *root = NULL;
    int id, used;
    char *p;
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;
    for (p = line; sscanf(p, "%d%n", &id, &used) == 1; p += used)
        root = insert(root, id);
    if (fgets(line, sizeof line, stdin) != NULL)
        for (p = line; sscanf(p, "%d%n", &id, &used) == 1; p += used) {
            root = delete_id(root, id);
            printf("after delete %d:", id);
            h_walk(root);
            printf("\\n");
        }
    free_tree(root);
    return 0;
}
`,
      hints: ['Which ids disappear? Draw the tree for the failing test: what is special about the deleted node\'s children?', 'In the "at most one child" case, the child that replaces the node may be on either side.'],
      explain: 'The one-child case always returned `t->left`. When the only child is on the right, that is NULL, so the whole right subtree is cut off (and leaked). `t->left != NULL ? t->left : t->right` picks whichever exists, and is NULL for a leaf.' },
    { t: 'exercise', id: 'trees-ex-range', kind: 'write', level: 'medium', title: 'Count the ids in a range',
      task: 'Write `count_range`, which returns how many ids in the tree lie between `lo` and `hi`, both included. Use the search-tree order: a subtree that cannot contain such ids should not be visited (the tests check only the answer). The input is `lo hi` followed by the ids.',
      starter: `${EX_HEAD}
${RANGE_STUB}${RANGE_MAIN}`,
      solution: `${EX_HEAD}
${RANGE}${RANGE_MAIN}`,
      tests: [
        { stdin: '30 60 50 30 70 20 40 60 80\n', label: 'both ends present' },
        { stdin: '41 49 50 30 70 20 40 60 80\n', label: 'nothing in range' },
        { stdin: '0 100 50 30 70\n-5 5 -5 0 5 9 -6\n9 1 5\n', fn: true, label: 'everything, negative ids, lo > hi' },
        { stdin: '3 3 1 2 3 4 5\n1 5\n6 9 1 2 3 4 5\n', fn: true, label: 'a single id, an empty tree, above every id' },
      ],
      harness: `#include <stdio.h>
#include <string.h>
${READ_TREE}
int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {   /* lo hi ids... */
        int lo, hi, used;
        if (sscanf(line, "%d %d%n", &lo, &hi, &used) != 2)
            continue;
        line[strcspn(line, "\\n")] = '\\0';
        struct node *root = h_read_tree(line + used);
        printf("%d..%d, ids%s: %d\\n", lo, hi, line + used,
               count_range(root, lo, hi));
        free_tree(root);
    }
    return 0;
}
`,
      hints: ['If `t->id < lo`, nothing in the left subtree can be in range either: only the right subtree can help.', 'When `t->id` is in range, count it and both subtrees. When `lo > hi`, the answer is 0 without any special case.'],
      explain: 'The pruning version visits only the nodes on the two boundary paths plus the nodes actually in range. Counting every node with a full traversal would also pass, but costs O(n) every time.' },
    { t: 'exercise', id: 'trees-ex-lowest-k', kind: 'modify', level: 'medium', title: 'The lowest k scores instead of the top k',
      task: 'The program prints the top 3 scores, best first. Change it to print the **lowest** 3 scores, lowest first, as `lowest K of N: …`. Keep the heap of size K: it must now keep the smallest scores, so its root has to be the largest of them.',
      starter: TOPK('>'), solution: TOPK('<'),
      tests: [
        { stdin: '72 95 58 81 99 64 88 91 70 77 85 93\n', label: 'twelve scores' },
        { stdin: '50 40\n', label: 'fewer than K' },
        { stdin: '5 5 5 1 5\n', label: 'repeated values' },
        { stdin: '-3 10 -8 0 7 -1\n', label: 'negative scores' },
        { stdin: '', label: 'no input' },
      ],
      hints: ['Only `better` decides which element is nearer the root. Which way should it compare so the root is the largest of the kept scores?', 'Check the replacement test in main too: a new score must replace the root when it is smaller than the root. Does it still read correctly after your change?'],
      explain: 'Flipping the one comparison in `better` turns the min-heap into a max-heap, and the same `better(heap[0], score)` test now means "the root is larger than the new score", which is exactly when to replace it. The printf text changes too.' },
    { t: 'exercise', id: 'trees-ex-count-prefix', kind: 'write', level: 'hard', title: 'How many words start with this prefix?',
      task: 'Write `count_prefix`, which returns how many words in the trie start with `prefix`, counting the prefix itself if it is a word. The empty prefix counts every word. The program reads `add word` and `count prefix` commands.',
      starter: `${TRIE_EX_HEAD}
${COUNT_PREFIX_STUB}${COUNT_PREFIX_MAIN}`,
      solution: `${TRIE_EX_HEAD}
${COUNT_PREFIX}${COUNT_PREFIX_MAIN}`,
      tests: [
        { stdin: 'add cat\nadd car\nadd care\nadd dog\ncount ca\ncount car\ncount d\n', label: 'shared prefixes' },
        { stdin: 'add a\nadd ab\nadd abc\ncount\ncount a\ncount abcd\ncount b\n', fn: true, label: 'the empty prefix, a prefix that is a word, too long' },
        { stdin: 'count x\nadd zebra\nadd zebra\ncount zeb\ncount zebra\n', fn: true, label: 'empty trie, the same word twice' },
      ],
      harness: `#include <stdio.h>
#include <string.h>
int main(void)
{
    struct tnode *root = new_tnode();
    char line[80], cmd[16], word[32];
    while (fgets(line, sizeof line, stdin) != NULL) {
        int n = sscanf(line, "%15s %31s", cmd, word);
        if (n < 1)
            continue;
        if (n == 1)
            word[0] = '\\0';
        if (strcmp(cmd, "add") == 0 && n == 2)
            trie_add(root, word);
        else
            printf("\\"%s\\" -> %d\\n", word, count_prefix(root, word));
    }
    free_trie(root);
    return 0;
}
`,
      hints: ['Two steps: walk down the prefix\'s letters (return 0 if a link is missing), then count the words in the subtree below that node.', 'Counting words below a node is a recursion: 1 if this node is marked as an end, plus the counts of all non-NULL children.'],
      explain: 'The walk costs one step per letter of the prefix; the count visits only the subtree of that prefix, never the rest of the trie. Storing a word count in every node (updated by add) would answer in O(length) alone, at the cost of an int per node.' },
    { t: 'quiz', id: 'trees-quiz', title: 'Trees, heaps and tries: assessment', questions: [
      { q: 'What does this program print?', output: true,
        code: `${EX_HEAD}
static void walk(const struct node *t)
{
    if (t == NULL)
        return;
    walk(t->left);
    printf(" %d", t->id);
    walk(t->right);
}

int main(void)
{
    struct node *root = NULL;
    const int ids[] = { 40, 20, 60, 10, 30 };
    for (int i = 0; i < 5; i++)
        root = insert(root, ids[i]);
    printf("ids:");
    walk(root);
    printf("\\n");
    free_tree(root);
    return 0;
}
`,
        options: ['ids: 40 20 60 10 30', 'ids: 10 20 30 40 60', 'ids: 40 20 10 30 60', 'ids: 10 30 20 60 40'], answer: 1,
        why: 'The `printf` is between the two recursive calls: an inorder traversal, which visits a binary search tree in sorted order.',
        wrong: ['That is the insertion order; the traversal does not remember it.', '', 'That is preorder (node first).', 'That is postorder (node last).'] },
      { q: 'Same tree (inserted 40, 20, 60, 10, 30), but the `printf` is moved before both recursive calls. What is printed?', output: true,
        code: `${EX_HEAD}
static void walk(const struct node *t)
{
    if (t == NULL)
        return;
    printf(" %d", t->id);
    walk(t->left);
    walk(t->right);
}

int main(void)
{
    struct node *root = NULL;
    const int ids[] = { 40, 20, 60, 10, 30 };
    for (int i = 0; i < 5; i++)
        root = insert(root, ids[i]);
    printf("ids:");
    walk(root);
    printf("\\n");
    free_tree(root);
    return 0;
}
`,
        options: ['ids: 40 20 10 30 60', 'ids: 40 20 60 10 30', 'ids: 10 20 30 40 60', 'ids: 40 60 20 30 10'], answer: 0,
        why: 'Preorder: the node, then its whole left subtree (20, then 10 and 30), then the right subtree (60).',
        wrong: ['', 'That is level order, which needs a queue.', 'That is inorder.', 'That visits right before left.'] },
      { q: 'In a BST, the node to delete has two children. Which id replaces it, keeping the tree in order?',
        options: ['Its left child\'s id', 'The smallest id in its right subtree (the in-order successor)', 'The largest id in the whole tree', 'Any leaf\'s id'], answer: 1,
        why: 'The successor is larger than everything on the left and smaller than everything else on the right. It has no left child, so removing it from the right subtree is the easy case. (The largest id on the left, the predecessor, also works.)' },
      { q: 'The ids 1, 2, 3, …, 1000 are inserted in that order into a plain (unbalanced) BST. About how many comparisons does finding 1000 take?',
        options: ['About 10', 'About 500', 'About 1000', '1'], answer: 2,
        why: 'Each id is larger than all before it, so every node has only a right child: the tree is a list of height 1000 and the search compares with every node. A balanced tree (AVL, red-black) would need about 10.' },
      { q: 'A binary heap is stored in an array starting at index 0. What are the parent and the children of index 6?',
        options: ['parent 3, children 12 and 13', 'parent 2, children 13 and 14', 'parent 2, children 12 and 13', 'parent 3, children 13 and 14'], answer: 1,
        why: 'Parent (6 - 1) / 2 = 2 (integer division); children 2 × 6 + 1 = 13 and 2 × 6 + 2 = 14.' },
      { q: 'What does this program print? It pushes 5, 3, 8, 1 into the lesson\'s min-heap (sift up after each push) and prints the array.', output: true,
        code: `#include <stdio.h>

int main(void)
{
    int a[8], n = 0;
    const int in[] = { 5, 3, 8, 1 };
    for (int k = 0; k < 4; k++) {
        int i = n++;
        a[i] = in[k];
        while (i > 0 && a[i] < a[(i - 1) / 2]) {   /* sift up */
            int p = (i - 1) / 2, t = a[i];
            a[i] = a[p];
            a[p] = t;
            i = p;
        }
    }
    printf("heap:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\\n");
    return 0;
}
`,
        options: ['heap: 1 3 5 8', 'heap: 1 3 8 5', 'heap: 5 3 8 1', 'heap: 1 5 8 3'], answer: 1,
        why: '5; then 3 swaps with 5: [3 5]; 8 stays: [3 5 8]; 1 goes to index 3, swaps with its parent 5 (index 1), then with 3 (index 0): [1 3 8 5]. A heap is not sorted: only parents are smaller than their children.' },
      { q: 'Why must `free_tree` free a node only after both of its subtrees?',
        options: ['free is faster on leaves', 'After free(t), reading t->left or t->right is a use after free', 'free requires the children to be NULL', 'It does not matter; any order works'], answer: 1,
        why: 'The child pointers live inside the node. Once the node is freed, its memory may be reused, so they must be read (and the children freed) first: postorder.' },
      { q: 'A trie holds "car" and "cat". What does searching for "ca" find, and why?',
        options: ['Found, because the nodes for c and a exist', 'Not found: the node for "ca" exists but is not marked as a word end', 'Not found: there is no node for "ca"', 'Found twice'], answer: 1,
        why: 'Both words pass through the node for "ca", so the path exists. Only nodes marked `end` are words; "ca" is just a prefix.' },
      { q: 'Building a heap of n values: which costs O(n) in the worst case?',
        options: ['n pushes, each with sift-up', 'Heapify: sift down every node with a child, from the last one back to the root', 'Sorting the array first', 'Both pushing and heapify'], answer: 1,
        why: 'Most nodes are near the bottom and can only sink a level or two, so heapify does O(n) work in total. Pushes can each climb log2 n levels: O(n log n), as the measured table shows.' },
    ] },
  ],
};
