import type { Lesson } from '../lessons';
import { C_CODE, GROWTH_PROGRAM } from '../searchLab';

/*
 * Cost measured, not assumed: every example counts comparisons, element reads or reallocations with a global
 * counter and prints the count, so the output is deterministic and the generator records it. No timings.
 * The search, two-pointer and window functions come from lib/searchLab.ts, the model behind the search lab, so the
 * lab steps through exactly the C these examples run (tests/unit/searchLab.test.cjs checks the two agree).
 */

const LINEAR = C_CODE.linear;
const LOWER = C_CODE.binary;
const PAIR = C_CODE['two-pointers'];
const WINDOW = C_CODE['sliding-window'];

/* Prints where lower_bound puts a key, and what that means. Shared by the binary search examples. */
const FIND = `void find(const int *a, int n, int key)
{
    comparisons = 0;
    int i = lower_bound(a, n, key);
    if (i < n && a[i] == key)
        printf("%5d: found at %d", key, i);
    else
        printf("%5d: missing, would go at %d", key, i);
    printf(" (%ld comparison%s)\\n", comparisons, comparisons == 1 ? "" : "s");
}
`;

const PUSH = `/* A growable array of scores. */
struct scores { int *data; int len, cap; };

/* Appends v, growing by one slot or by doubling. 0 if out of memory. */
int push(struct scores *s, int v, int doubling)
{
    if (s->len == s->cap) {
        int cap = doubling ? (s->cap ? 2 * s->cap : 1) : s->cap + 1;
        int *p = realloc(s->data, (size_t)cap * sizeof *p);
        if (p == NULL)
            return 0;               /* s is unchanged and still valid */
        reallocs++;
        copied += s->len;           /* what a move to a new block copies */
        s->data = p;
        s->cap = cap;
    }
    s->data[s->len++] = v;
    return 1;
}
`;

const SHORTEST = `/* The length of the shortest run of consecutive values whose sum is
   at least target, or 0 if there is none. Values >= 0, target >= 1. */
int shortest_window(const int *a, int n, long target)
{
    int best = 0, left = 0;
    long sum = 0;
    for (int right = 0; right < n; right++) {
        sum += a[right];            /* grow on the right */
        while (sum >= target) {     /* shrink on the left while it holds */
            int len = right - left + 1;
            if (best == 0 || len < best)
                best = len;
            sum -= a[left++];
        }
    }
    return best;
}
`;

/* Exercise: lower_bound with a closed window that cannot return n. */
const LOWER_CLOSED_BUG = `/* The first index whose element is >= key, or n if there is none. */
int lower_bound(const int *a, int n, int key)
{
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        comparisons++;
        if (a[mid] < key)
            lo = mid + 1;
        else
            hi = mid;
    }
    return lo;
}
`;

const LOWER_BOUND_HARNESS = `#include <stdio.h>
#include <stdlib.h>
extern long comparisons;
int lower_bound(const int *a, int n, int key);

/* Each line of input: n, then n sorted values, then keys up to a line end. */
int main(void)
{
    int n;
    static int a[1000000];
    while (scanf("%d", &n) == 1) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        int key, c;
        while ((c = getchar()) == ' ' && scanf("%d", &key) == 1)
            printf("%d -> %d\\n", key, lower_bound(a, n, key));
        if (c != '\\n' && c != EOF)
            return 1;
    }
    /* a million sorted values: a logarithmic search makes at most 20 */
    for (int i = 0; i < 1000000; i++)
        a[i] = 3 * i;
    long worst = 0;
    int keys[] = { -5, 0, 1, 1500000, 2999997, 2999998, 4000000 };
    for (int k = 0; k < 7; k++) {
        comparisons = 0;
        int r = lower_bound(a, 1000000, keys[k]);
        int want = keys[k] <= 0 ? 0 : keys[k] > 2999997 ? 1000000 : (keys[k] + 2) / 3;
        if (r != want)
            printf("n = 1000000, key %d: got %d, expected %d\\n", keys[k], r, want);
        if (comparisons > worst)
            worst = comparisons;
    }
    printf("a million values: %s\\n", worst <= 20 ? "at most 20 comparisons" : "too many comparisons");
    return 0;
}
`;

export const complexity: Lesson = {
  id: 'complexity',
  group: 'Data structures & algorithms',
  title: 'Measuring cost: Big O, searching and recursion',
  icon: 'Ruler',
  color: '#0b7285',
  tagline: 'How many comparisons does it take to find one student among a thousand? Counting operations in real programs, reading Big O from the counts, and the search patterns that change the answer: binary search, recursion, two pointers and sliding windows.',
  minutes: 90,
  keyPoints: [
    '**Measure cost by counting operations** (comparisons, element reads, reallocations) with a counter in the program. Counts are exact and the same on every machine; timings vary from run to run.',
    '**Big O** describes how the worst-case count grows with n, ignoring constant factors: O(1) indexing, O(log n) binary search (10 comparisons for 1,000 values, 20 for a million), O(n) linear search, O(n log n) sorting, O(n²) comparing every pair.',
    'Growing an array **one slot at a time** costs one `realloc` per push (1,000 for 1,000 pushes) and up to n²/2 element copies. **Doubling** the capacity costs about log₂ n reallocations (11 for 1,000) and fewer than 2n copies. Start from 1 when the capacity is 0.',
    '**Linear search** works on any array and finds the first match; a missing key costs n comparisons. **Binary search** needs a sorted array. The lower-bound form keeps a half-open window `lo .. hi`, returns the first index with `a[i] >= key` (or n), and must be checked with `i < n && a[i] == key`.',
    'Test binary search on the boundaries: an empty array, one element, a key below all, above all, between two elements, and duplicates. Compute the middle as `lo + (hi - lo) / 2`: `lo + hi` can overflow.',
    'A recursive function needs a **base case** every call eventually reaches. Its call depth is stack space: recursive binary search goes about log₂ n deep, a recursive sum n deep. Prefer a loop when the depth grows with n.',
    '**Two pointers** on a sorted array (one at each end, or a slow and a fast one) turn O(n²) pair searches into O(n): a pair with a given sum, reversing in place, removing duplicates.',
    'A **sliding window** keeps a running sum: add the element entering, subtract the one leaving. Fixed size: the best k in a row in O(n) instead of O(n·k). Variable size: grow on the right, shrink on the left, for the shortest run with a sum of at least a target.',
  ],
  blocks: [
    { t: 'p', text: 'The school office keeps the ids of 1,000 students in an array. Someone asks for student 21501. **How many comparisons does it take to find one id among 1,000?** And when the school merges with two others and the array holds 3,000, does the answer triple, or barely change? This lesson answers such questions by **measuring**: each program counts the operations it performs and prints the count.' },
    { t: 'p', text: 'Why count instead of timing with a stopwatch? A time depends on the machine, the compiler options, what else is running and the cache; it changes from run to run. A count of comparisons depends only on the algorithm and the input, so it is exact, repeatable and the same on a laptop and on the server that ran the examples on this site.' },
    { t: 'p', text: 'The counter is one global variable, incremented next to the operation being counted and reset before each measurement. Here a linear search checks the ids one by one, from the first:' },
    { t: 'example', id: 'complexity-ids-linear', title: 'How many comparisons to find one id among 1,000?',
      explain: 'Finding the first id costs 1 comparison, the id in the middle 501, the last one 1,000, and a missing id also 1,000: the search cannot stop until every element has been compared. So "how many comparisons?" has no single answer; it depends on where the key is. The useful questions are the **worst case** (1,000 here) and how it grows with n.',
      code: `#include <stdio.h>

long comparisons;

${LINEAR}
int main(void)
{
    static int ids[1000];
    for (int i = 0; i < 1000; i++)
        ids[i] = 20001 + 3 * i;     /* 20001, 20004, ... 22998 */

    const int wanted[] = { 20001, 21501, 22998, 22000 };
    for (int w = 0; w < 4; w++) {
        comparisons = 0;
        int at = linear_search(ids, 1000, wanted[w]);
        printf("id %d: index %4d, comparisons: %4ld\\n",
               wanted[w], at, comparisons);
    }
    return 0;
}
`,
      tryThis: ['Search only the first 100 ids (pass 100 instead of 1000). Which counts change, and which stay the same?', 'Add 20004 to `wanted` (and make the loop run 5 times). Predict its count before running.'] },
    { t: 'p', text: 'The counter is part of the program, so it costs a little time itself; that does not matter, because the count, not the time, is what is being read. When you do want times, run the program on your own machine several times with a large input, and expect them to vary.' },

    { t: 'h', slug: 'big-o-from-measured-counts', text: 'Big O from measured counts', id: 'big-o' },
    { t: 'p', text: 'Counting for one n says little. Counting for n = 10, 100 and 1000 shows how the cost **grows**, and that is what decides whether a program still works when the data gets ten times bigger. The program below measures the worst case of two searches over the same sorted ids: linear search with a missing key, and binary search (`lower_bound`, explained on its own page) with the key that costs it the most.' },
    { t: 'example', id: 'complexity-growth-table', title: 'Worst-case comparisons for n = 10, 100 and 1000',
      explain: 'Linear search grows **in step with n**: ten times the data, ten times the comparisons. Binary search adds about **3.3 comparisons each time n is multiplied by ten**, because each comparison halves what is left: 2¹⁰ = 1024 ≥ 1000. `worst_binary` does not guess the worst key: it tries every key below, equal to and between the elements and keeps the largest count.',
      code: GROWTH_PROGRAM,
      tryThis: ['Add 2000 to `sizes` (and enlarge `a`). Predict both columns first: linear doubles; what does binary do?'] },
    { t: 'p', text: '**Big O** is the name for that growth. A cost is **O(f(n))** if, for large enough n, it is at most a constant times f(n). Constant factors and smaller terms are dropped, because they do not change the shape: 3n + 5 comparisons and n comparisons are both O(n), and they both grow tenfold when n does. Unless stated otherwise, Big O here describes the **worst case**.' },
    { t: 'table', head: ['Growth', 'Example', 'n = 10', 'n = 100', 'n = 1000', 'n multiplied by 10'], rows: [
      ['O(1), constant', '`a[i]`: indexing', '1', '1', '1', 'the same'],
      ['O(log n), logarithmic', 'binary search (measured above)', '4', '7', '10', 'plus about 3.3'],
      ['O(n), linear', 'linear search (measured above)', '10', '100', '1000', 'times 10'],
      ['O(n log n)', 'sort, then one pass (measured below)', '33', '657', '9,791', 'a little more than times 10'],
      ['O(n²), quadratic', 'comparing every pair (measured below)', '45', '4,950', '499,500', 'times 100'],
    ] },
    { t: 'p', text: 'Indexing costs one step at any n: the address of `a[i]` is computed from `i` ([[array-memory]]), nothing is searched. The last two rows come from a real question: **do two students have the same id?** The direct answer compares every pair; the other sorts a copy first with [[fn:qsort]] (sorting is the subject of [[lesson:sorting]]) and then compares neighbours only, because equal ids end up next to each other. A comparison function that counts its calls measures the sort too.' },
    { t: 'example', id: 'complexity-duplicates', title: 'Duplicate ids: every pair against sort-then-scan',
      explain: 'Every pair: n(n - 1)/2 comparisons, 499,500 at n = 1000. Sort first: 9,791, because a good sort costs about n log₂ n comparisons (log₂ 1000 is about 10) and the scan n - 1 more. At n = 10 the two are close (45 and 33): Big O is about large n. The ids are all distinct, the worst case for both (neither can stop early). The sort counts come from the `qsort` of the C library that recorded them (glibc 2.39, in a normal build). Another library or version, or even a build with AddressSanitizer, sorts with a different number of comparisons, of the same order.',
      code: `#include <stdio.h>
#include <stdlib.h>

long comparisons;

/* 1 if two of the n ids are equal: compare every pair. */
int has_duplicate_pairs(const int *a, int n)
{
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {
            comparisons++;
            if (a[i] == a[j])
                return 1;
        }
    return 0;
}

int cmp_int(const void *x, const void *y)
{
    int a = *(const int *)x, b = *(const int *)y;
    comparisons++;
    return (a > b) - (a < b);
}

/* The same answer: sort (this reorders a), then compare neighbours. */
int has_duplicate_sorted(int *a, int n)
{
    qsort(a, (size_t)n, sizeof *a, cmp_int);
    for (int i = 1; i < n; i++) {
        comparisons++;
        if (a[i - 1] == a[i])
            return 1;
    }
    return 0;
}

int main(void)
{
    static int a[1000];
    const int sizes[] = { 10, 100, 1000 };

    printf("%6s %10s %10s\\n", "n", "pairs", "sorted");
    for (int s = 0; s < 3; s++) {
        int n = sizes[s];
        for (int i = 0; i < n; i++)
            a[i] = (i * 7919) % 10007;  /* distinct, in mixed order */
        comparisons = 0;
        has_duplicate_pairs(a, n);
        long pairs = comparisons;
        comparisons = 0;
        has_duplicate_sorted(a, n);
        printf("%6d %10ld %10ld\\n", n, pairs, comparisons);
    }
    return 0;
}
`,
      tryThis: ['Make two ids equal (`a[n - 1] = a[0];` after the fill loop). Which method now stops sooner, and why?'] },
    { t: 'sub', text: 'Best, worst and average case', id: 'best-worst-average' },
    { t: 'p', text: 'One algorithm has several costs, depending on the input. For linear search the **best case** is the key in the first element, the **worst case** a missing key, and the **average** over every key that is present is about n/2. The average is still O(n): halving does not change the growth.' },
    { t: 'example', id: 'complexity-best-worst', title: 'The best case does not grow; the worst and the average do', edge: true,
      explain: 'The best case is 1 at every n, which is why it is rarely quoted: it says nothing about large inputs. The average over all present keys is exactly (n + 1)/2, half the worst case and still linear. Predict the line for n = 10 before running.',
      code: `#include <stdio.h>

long comparisons;

${LINEAR}
int main(void)
{
    static int a[1000];
    const int sizes[] = { 10, 100, 1000 };

    for (int s = 0; s < 3; s++) {
        int n = sizes[s];
        for (int i = 0; i < n; i++)
            a[i] = 10 * i;
        comparisons = 0;
        linear_search(a, n, a[0]);
        long best = comparisons;
        comparisons = 0;
        linear_search(a, n, -1);
        long worst = comparisons;
        comparisons = 0;
        for (int i = 0; i < n; i++)     /* every present key once */
            linear_search(a, n, a[i]);
        printf("n = %4d: best %ld, worst %4ld, average %.1f\\n",
               n, best, worst, (double)comparisons / n);
    }
    return 0;
}
` },
    { t: 'p', text: 'The lab computes the same worst cases for any n you choose, far beyond what fits in an array on this page. Step through the rows and watch the two columns pull apart.' },
    { t: 'visual', name: 'searchLab', preset: 'growth' },

    { t: 'h', slug: 'allocation-counts', text: 'Counting allocations: growing an array', id: 'growth-strategy' },
    { t: 'p', text: 'Comparisons are not the only cost worth counting. A program that reads an unknown number of scores grows its array with [[fn:realloc]] ([[calloc-realloc]]). Each call may have to **move** the block: allocate a bigger one, copy every element, free the old one. How many calls does it take to store 1,000 scores? That depends entirely on how much the array grows each time.' },
    { t: 'example', id: 'complexity-realloc-growth', title: 'One slot more each time, or double: count the reallocs',
      explain: 'Growing by one slot calls `realloc` on **every** push: 1,000 calls for 1,000 scores, and if each call moved the block it would copy 0 + 1 + 2 + … + 999 = 499,500 elements, O(n²). Doubling calls it only when the capacity 1, 2, 4, …, 1024 runs out: 11 calls, and fewer than 1,024 copies in total, so each push costs O(1) on average. `copied` counts what moves **would** copy; `realloc` sometimes extends a block in place and copies nothing, but no program can rely on that.',
      code: `#include <stdio.h>
#include <stdlib.h>

long reallocs, copied;

${PUSH}
int main(void)
{
    const int sizes[] = { 10, 100, 1000 };

    printf("        %20s %20s\\n", "one slot more", "doubling");
    printf("%6s %10s %9s %10s %9s\\n", "pushes", "reallocs", "copied",
           "reallocs", "copied");
    for (int k = 0; k < 3; k++) {
        long r[2], c[2];
        for (int doubling = 0; doubling <= 1; doubling++) {
            struct scores s = { NULL, 0, 0 };
            reallocs = copied = 0;
            for (int i = 0; i < sizes[k]; i++)
                if (!push(&s, 50 + i % 50, doubling)) {
                    free(s.data);
                    return 1;
                }
            r[doubling] = reallocs;
            c[doubling] = copied;
            free(s.data);
        }
        printf("%6d %10ld %9ld %10ld %9ld\\n", sizes[k], r[0], c[0], r[1], c[1]);
    }
    return 0;
}
`,
      tryThis: ['Grow by 1.5 instead: `s->cap + s->cap / 2 + 1`. Count again: more calls than doubling, but still about log n of them.'] },
    { t: 'p', text: 'This is why real growable arrays (C++ `std::vector`, Python lists, Go slices) multiply their capacity instead of adding to it. The full growable array, with insertion, deletion, shrinking and cleanup, is built in [[lesson:linear-structures]]; what to do when `realloc` fails is in [[realloc-failure]].' },
    { t: 'example', id: 'complexity-growth-from-zero', title: 'Growth formulas that never grow', edge: true,
      explain: 'Starting from an empty array (capacity 0), `2 * cap` stays 0 forever, and `cap + cap / 2` stays 1 forever once it reaches 1, because 1 / 2 is 0 in integer division. A push after such a "growth" writes past the end of the block. The formulas with a special case for 0 or a `+ 1` always grow.',
      code: `#include <stdio.h>

int main(void)
{
    int a = 0, b = 0, c = 1, d = 0;

    printf("%-18s %-18s %-18s %s\\n", "2 * cap", "cap ? 2*cap : 1",
           "cap + cap/2 (1)", "cap + cap/2 + 1");
    for (int step = 0; step < 6; step++) {
        a = 2 * a;
        b = b ? 2 * b : 1;
        c = c + c / 2;
        d = d + d / 2 + 1;
        printf("%-18d %-18d %-18d %d\\n", a, b, c, d);
    }
    return 0;
}
` },

    { t: 'h', slug: 'linear-search', text: 'Linear search', id: 'linear-search' },
    { t: 'p', text: 'Linear search compares the key with each element in turn and stops at the first match. It needs nothing from the data: the array may be unsorted, and it may contain the same value twice. That makes it the right choice for small or unsorted arrays and for a search done once. Its cost is the position of the match plus one, or n for a missing key.' },
    { t: 'code', code: LINEAR, caption: 'linear_search: the same function as on the previous pages' },
    { t: 'example', id: 'complexity-linear-scores', title: 'Unsorted scores, a duplicate and a missing key',
      explain: '95 appears twice; the search stops at the **first**, index 1, after 2 comparisons. 100 is missing, so all 7 scores are compared. With n = 0 the loop does not run at all: 0 comparisons and -1, without reading `scores[0]`.',
      code: `#include <stdio.h>

long comparisons;

${LINEAR}
int main(void)
{
    const int scores[] = { 72, 95, 58, 81, 64, 95, 70 };
    const int n = (int)(sizeof scores / sizeof scores[0]);
    const int keys[] = { 95, 70, 100 };

    for (int k = 0; k < 3; k++) {
        comparisons = 0;
        int i = linear_search(scores, n, keys[k]);
        printf("%3d: index %2d, comparisons: %ld\\n", keys[k], i, comparisons);
    }
    comparisons = 0;
    printf("empty: index %d, comparisons: %ld\\n",
           linear_search(scores, 0, 72), comparisons);
    return 0;
}
`,
      tryThis: ['Search for 72, the first score. Then change the loop to search from the end (`for (int i = n - 1; i >= 0; i--)`): which 95 is found now, and at what cost?'] },
    { t: 'p', text: 'Step through the same search below. Edit the scores or the key and predict the comparison count before pressing Play.' },
    { t: 'visual', name: 'searchLab', preset: 'linear' },
    { t: 'exercise', id: 'complexity-ex-last-index', kind: 'write', level: 'easy', title: 'The last occurrence, searching from the end',
      task: 'Write `last_index(a, n, key)`: the index of the **last** element equal to `key`, or -1 if there is none (including when n is 0). Search from the end and stop at the first match, so finding the last element costs 1 comparison. Add 1 to the global `comparisons` for every element you compare with the key. The checker calls your function directly with several arrays and keys and checks both the index and the count.',
      starter: `#include <stdio.h>

long comparisons;

/* The index of the last element equal to key, or -1. */
int last_index(const int *a, int n, int key)
{
    /* TODO */
    return -1;
}

int main(void)
{
    const int scores[] = { 72, 95, 58, 81, 64, 95, 70 };
    comparisons = 0;
    int i = last_index(scores, 7, 95);
    printf("last 95 at %d after %ld comparisons\\n", i, comparisons);
    return 0;
}
`,
      solution: `#include <stdio.h>

long comparisons;

/* The index of the last element equal to key, or -1. */
int last_index(const int *a, int n, int key)
{
    for (int i = n - 1; i >= 0; i--) {
        comparisons++;
        if (a[i] == key)
            return i;
    }
    return -1;
}

int main(void)
{
    const int scores[] = { 72, 95, 58, 81, 64, 95, 70 };
    comparisons = 0;
    int i = last_index(scores, 7, 95);
    printf("last 95 at %d after %ld comparisons\\n", i, comparisons);
    return 0;
}
`,
      harness: `#include <stdio.h>
extern long comparisons;
int last_index(const int *a, int n, int key);

/* Input: n, the n values, then keys up to the end of the line; repeated. */
int main(void)
{
    int n, a[100];
    while (scanf("%d", &n) == 1 && n >= 0 && n <= 100) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        int key, c;
        while ((c = getchar()) == ' ' && scanf("%d", &key) == 1) {
            comparisons = 0;
            int r = last_index(a, n, key);
            printf("n=%d key=%d: %d after %ld comparisons\\n", n, key, r, comparisons);
        }
    }
    return 0;
}
`,
      tests: [
        { stdin: '7 72 95 58 81 64 95 70 95 70 72 100\n', fn: true, label: 'duplicates, the last element, the first, a missing key' },
        { stdin: '1 5 5 6\n0 5\n', fn: true, label: 'one element; an empty array' },
        { stdin: '5 3 3 3 3 3 3 4\n', fn: true, label: 'all equal' },
      ],
      hints: ['Start with `i = n - 1` and go down while `i >= 0`. With n = 0 the loop must not run at all.', 'Count before you test: one `comparisons++` per element compared, including the one that matches.'],
      explain: 'Searching backwards finds the last match first. The cost is n - index for a key that is present and n for a missing key: still O(n), mirrored.' },

    { t: 'h', slug: 'binary-search-and-its-boundaries', text: 'Binary search and its boundaries', id: 'binary-search-bounds' },
    { t: 'p', text: 'If the ids are **sorted**, one comparison with the middle element rules out half of them: if the middle id is smaller than the key, so is everything to its left. Each comparison halves the window, so 1,000 ids need at most 10 comparisons and a million at most 20. [[build-binary-search]] writes the classic version that stops at an equal element; here is the **lower bound** form, which is shorter, never stops early and answers more questions:' },
    { t: 'code', code: LOWER, caption: 'lower_bound: the first index with a[i] >= key' },
    { t: 'list', items: [
      'The window is **half-open**: the answer is one of `lo, lo + 1, …, hi`, where `hi` may be n ("after everything"). It starts as `0 .. n` and every step makes it smaller, so the loop ends.',
      'If `a[mid] < key`, `mid` cannot be the answer: `lo = mid + 1`. Otherwise `a[mid]` might be the first element `>= key`, so it stays in the window: `hi = mid` (not `mid - 1`).',
      'When `lo == hi` the window holds one candidate, the answer. The key is present only if `lo < n && a[lo] == key`; test `lo < n` first, because `a[n]` is past the end.',
      'The same index is where the key would be **inserted** to keep the array sorted, and with duplicates it is the **first** of them. The standard [[fn:bsearch]] returns a pointer to *some* matching element: with duplicates, which one is unspecified (C17 7.22.5.1).',
    ] },
    { t: 'example', id: 'complexity-lower-bound', title: 'Finding student ids with lower_bound',
      explain: 'Every search takes 3 or 4 comparisons for 10 ids, found or not. 1021 occurs twice and the first copy, index 3, is reported. A key below all ids goes at 0; a key above all goes at 10, which is n, so the `i < n` test stops `a[10]` from being read.',
      code: `#include <stdio.h>

long comparisons;

${LOWER}
${FIND}
int main(void)
{
    const int ids[] = { 1002, 1009, 1013, 1021, 1021,
                        1034, 1040, 1057, 1063, 1078 };
    const int n = (int)(sizeof ids / sizeof ids[0]);
    const int keys[] = { 1034, 1021, 1050, 1000, 1090 };

    for (int k = 0; k < 5; k++)
        find(ids, n, keys[k]);
    return 0;
}
`,
      tryThis: ['Add 1078 and 1002 to the keys (and loop 7 times). Both are found; how many comparisons does each take?'] },
    { t: 'visual', name: 'searchLab', preset: 'binary' },
    { t: 'sub', text: 'The boundary cases', id: 'binary-search-edge-cases' },
    { t: 'p', text: 'Almost every binary search bug shows up on one of six inputs. Run them all before trusting one: an empty array, one element (with a key below, equal and above), a missing key smaller than everything, one larger than everything, and duplicates.' },
    { t: 'example', id: 'complexity-bsearch-boundaries', title: 'Empty, one element, all equal', edge: true,
      explain: 'With n = 0 the loop never runs and the answer is 0 = n: missing, with no element read. With one element one comparison decides. With four equal values the answer for 7 is index 0, the first of them, and for 8 it is 4 = n. Predict each line before running.',
      code: `#include <stdio.h>

long comparisons;

${LOWER}
${FIND}
int main(void)
{
    const int one[] = { 50 };
    const int same[] = { 7, 7, 7, 7 };

    find(one, 0, 50);                   /* an empty array */
    find(one, 1, 40);
    find(one, 1, 50);
    find(one, 1, 60);
    find(same, 4, 7);
    find(same, 4, 8);
    find(same, 4, 6);
    return 0;
}
` },
    { t: 'sub', text: 'The midpoint: lo + (hi - lo) / 2', id: 'midpoint-overflow' },
    { t: 'p', text: 'The obvious `(lo + hi) / 2` adds two indexes first. For an `int` index, once the array has more than about a billion elements the sum can exceed `INT_MAX`, and signed overflow is undefined behaviour ([[signed-overflow]]); with `size_t` indexes it silently wraps to a small number. `lo + (hi - lo) / 2` never computes anything larger than `hi`. A widely cited 2006 report found the `(lo + hi) / 2` bug in the binary search of Java\'s standard library, years after it shipped.' },
    { t: 'example', id: 'complexity-midpoint', title: 'Why lo + hi can overflow', edge: true,
      explain: 'The sum is computed in `long long` here so that the program itself does not overflow: 4,100,000,000 does not fit in a 32-bit `int` (`INT_MAX` is 2,147,483,647 on the machine that recorded this). The safe form gives the right middle.',
      code: `#include <limits.h>
#include <stdio.h>

int main(void)
{
    int lo = 2000000000, hi = 2100000000;   /* indexes into a huge array */
    long long sum = (long long)lo + hi;     /* computed without overflow */

    printf("lo + hi = %lld, INT_MAX = %d\\n", sum, INT_MAX);
    printf("lo + hi fits in an int: %s\\n", sum <= INT_MAX ? "yes" : "no");
    printf("lo + (hi - lo) / 2 = %d\\n", lo + (hi - lo) / 2);
    return 0;
}
` },
    { t: 'exercise', id: 'complexity-ex-closed-window', kind: 'fix', level: 'medium', title: 'A lower bound that can never say "after everything"',
      task: 'This `lower_bound` starts with `hi = n - 1`. It answers correctly for most keys, but for a key larger than every element it returns n - 1 instead of n, so the caller thinks the key belongs before the last element. Fix it so it returns the first index with `a[i] >= key`, or n if there is none, for every n including 0. Keep it logarithmic: the checker also searches a million values and allows at most 20 comparisons (keep the `comparisons++` line).',
      starter: `#include <stdio.h>

long comparisons;

${LOWER_CLOSED_BUG}
int main(void)
{
    const int ids[] = { 1002, 1009, 1013, 1021 };
    printf("%d\\n", lower_bound(ids, 4, 1013));     /* 2 */
    printf("%d\\n", lower_bound(ids, 4, 2000));     /* should be 4 */
    return 0;
}
`,
      solution: `#include <stdio.h>

long comparisons;

${LOWER}
int main(void)
{
    const int ids[] = { 1002, 1009, 1013, 1021 };
    printf("%d\\n", lower_bound(ids, 4, 1013));     /* 2 */
    printf("%d\\n", lower_bound(ids, 4, 2000));     /* should be 4 */
    return 0;
}
`,
      harness: LOWER_BOUND_HARNESS,
      tests: [
        { stdin: '4 1002 1009 1013 1021 1013 1000 1021 1022 2000\n', fn: true, label: 'found, below all, the last element, above all' },
        { stdin: '0 5\n1 50 40 50 60\n', fn: true, label: 'an empty array; one element' },
        { stdin: '6 7 7 7 9 9 9 7 8 9 10 6\n', fn: true, label: 'duplicates: the first copy' },
      ],
      hints: ['Which values can the answer take? 0, 1, …, n: n + 1 possibilities. The window `lo .. hi` must be able to hold all of them at the start.', 'The loop is fine for a half-open window. Only the starting value of `hi` is wrong.'],
      explain: 'With `hi = n` the window `0 .. n` contains every possible answer, including n for "after everything", and n = 0 needs no special case. The bug only appeared for keys above the last element, which is exactly the case a test with only present keys never tries.' },

    { t: 'h', slug: 'recursion-and-call-depth', text: 'Recursion and call depth', id: 'recursion-depth' },
    { t: 'p', text: 'Binary search can also be written as a function that calls itself on half of the window ([[recursion]]): the base case is an empty window, and each call makes the window smaller, so the base case is always reached. Every call that has not yet returned holds a frame on the stack ([[call-stack]]), so a recursive function has a second cost besides its operations: its **call depth**, measured here with a counter that goes up on entry and down on return.' },
    { t: 'example', id: 'complexity-recursive-search', title: 'Recursive lower bound: comparisons and depth',
      explain: 'Each call makes one comparison and one more call, until the empty window: the depth is the number of comparisons plus one, 11 at n = 1000. Logarithmic depth is never a risk: a billion elements would need about 31 frames.',
      code: `#include <stdio.h>

long comparisons;
int depth, max_depth;

/* lower_bound written recursively: the answer lies in lo .. hi. */
int lower_bound_rec(const int *a, int lo, int hi, int key)
{
    int r;
    if (++depth > max_depth)
        max_depth = depth;
    if (lo == hi) {
        r = lo;                     /* base case: one candidate left */
    } else {
        int mid = lo + (hi - lo) / 2;
        comparisons++;
        if (a[mid] < key)
            r = lower_bound_rec(a, mid + 1, hi, key);
        else
            r = lower_bound_rec(a, lo, mid, key);
    }
    depth--;
    return r;
}

int main(void)
{
    static int a[1000];
    const int sizes[] = { 10, 100, 1000 };

    for (int i = 0; i < 1000; i++)
        a[i] = 2 * i;
    for (int s = 0; s < 3; s++) {
        comparisons = 0;
        max_depth = 0;
        int r = lower_bound_rec(a, 0, sizes[s], -1);
        printf("n = %4d: index %d, %2ld comparisons, depth %d\\n",
               sizes[s], r, comparisons, max_depth);
    }
    return 0;
}
` },
    { t: 'p', text: 'Not every recursion halves its problem. Adding up n scores as "the last score plus the sum of the others" makes **n + 1** nested calls, and each one waits on the stack for the next to return:' },
    { t: 'example', id: 'complexity-recursive-sum', title: 'A recursive sum goes n deep; the loop does not',
      explain: 'Both give the same sum; the recursive one needs 1,001 frames for 1,000 scores. Linux gives the main thread an 8 MiB stack by default and each frame takes some dozens of bytes, so somewhere between tens of thousands and a few hundred thousand nested calls the stack runs out and the program crashes with a stack overflow (SIGSEGV); the exact limit depends on the frame size, the compiler options and the system. (Built with gcc -O0 on x86-64 Linux, this `sum_rec` survived 150,000 nested calls and crashed at 200,000.) The loop uses one frame for any n.',
      code: `#include <stdio.h>

int depth, max_depth;

/* The sum of a[0] .. a[n - 1], recursively. */
long sum_rec(const int *a, int n)
{
    long r;
    if (++depth > max_depth)
        max_depth = depth;
    if (n == 0)
        r = 0;                      /* base case: no scores */
    else
        r = sum_rec(a, n - 1) + a[n - 1];
    depth--;
    return r;
}

long sum_loop(const int *a, int n)
{
    long r = 0;
    for (int i = 0; i < n; i++)
        r += a[i];
    return r;
}

int main(void)
{
    static int scores[1000];
    const int sizes[] = { 10, 100, 1000 };

    for (int i = 0; i < 1000; i++)
        scores[i] = 50 + (i * 37) % 51;
    for (int s = 0; s < 3; s++) {
        max_depth = 0;
        long a = sum_rec(scores, sizes[s]);
        printf("n = %4d: recursive %6ld (depth %4d), loop %6ld\\n",
               sizes[s], a, max_depth, sum_loop(scores, sizes[s]));
    }
    return 0;
}
`,
      tryThis: ['On your own machine, make `scores` hold 10,000,000 values and call `sum_rec` on all of them. Expect a crash (the exact limit varies); the loop has no problem.'] },
    { t: 'sub', text: 'Base case mistakes', id: 'base-case-mistakes' },
    { t: 'p', text: 'A base case that some inputs skip turns into infinite recursion, which ends in a stack overflow. The classic: a factorial that stops at `n == 1` is called with 0, so it goes to -1, -2, … and never stops. The demonstration below adds a depth limit so that it stops by itself and shows how far it got; a real program has no such guard and simply crashes.' },
    { t: 'example', id: 'complexity-base-case', title: 'fact(0) with the base case n == 1', edge: true,
      explain: '`fact_wrong(5)` works: it reaches n == 1 after 5 calls. `fact_wrong(0)` skips the base case and runs away into negative numbers until the guard stops it at depth 51. The correct base case, `n <= 1`, covers 0 (0! is 1) and any negative argument.',
      code: `#include <stdio.h>

int depth;

/* Wrong: the base case n == 1 is never reached from 0 or below. */
long fact_wrong(int n)
{
    if (++depth > 50) {             /* a guard for this demonstration */
        printf("  gave up at depth %d, n = %d\\n", depth, n);
        return 0;
    }
    if (n == 1)
        return 1;
    return n * fact_wrong(n - 1);
}

long fact(int n)
{
    if (n <= 1)
        return 1;
    return n * fact(n - 1);
}

int main(void)
{
    depth = 0;
    long r = fact_wrong(5);
    printf("fact_wrong(5) = %ld, %d calls\\n", r, depth);
    depth = 0;
    printf("fact_wrong(0):\\n");
    printf("fact_wrong(0) = %ld\\n", fact_wrong(0));
    printf("fact(0) = %ld, fact(5) = %ld\\n", fact(0), fact(5));
    return 0;
}
` },
    { t: 'p', text: 'Note that `depth` is never decremented in `fact_wrong`, so after a successful call it still holds the number of calls made. **Recursion or a loop?** Use recursion when the depth stays small (about log n, as in binary search and balanced trees, see [[lesson:trees]]) and the recursive form is clearer. When the depth grows with n (a sum, a walk along a list) write a loop: it is as clear, and it cannot overflow the stack.' },
    { t: 'exercise', id: 'complexity-ex-recursive-sum', kind: 'fix', level: 'easy', title: 'A recursive sum that crashes on an empty class',
      task: '`sum_scores(a, n)` adds up n scores recursively. It works for n >= 1, but a class with no scores (n = 0) makes it read before the array and recurse until it crashes. Fix the base case so that n = 0 gives 0. Keep the function recursive (it must still call itself).',
      starter: `#include <stdio.h>

/* The sum of a[0] .. a[n - 1]. */
long sum_scores(const int *a, int n)
{
    if (n == 1)
        return a[0];
    return a[n - 1] + sum_scores(a, n - 1);
}

int main(void)
{
    const int scores[] = { 72, 95, 58 };
    printf("%ld\\n", sum_scores(scores, 3));
    return 0;
}
`,
      solution: `#include <stdio.h>

/* The sum of a[0] .. a[n - 1]. */
long sum_scores(const int *a, int n)
{
    if (n == 0)
        return 0;
    return a[n - 1] + sum_scores(a, n - 1);
}

int main(void)
{
    const int scores[] = { 72, 95, 58 };
    printf("%ld\\n", sum_scores(scores, 3));
    return 0;
}
`,
      harness: `#include <stdio.h>
long sum_scores(const int *a, int n);

/* Input: n and n scores, repeated. */
int main(void)
{
    int n, a[100];
    while (scanf("%d", &n) == 1 && n >= 0 && n <= 100) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        printf("n=%d: %ld\\n", n, sum_scores(a, n));
    }
    return 0;
}
`,
      requires: [{ pattern: 'sum_scores\\s*\\(', min: 2, message: 'Keep sum_scores recursive: it should still call itself.' }],
      tests: [
        { stdin: '3 72 95 58\n1 40\n', fn: true, label: 'three scores; one score' },
        { stdin: '0\n', fn: true, label: 'no scores' },
        { stdin: '5 10 20 30 40 50\n0\n2 0 0\n', fn: true, label: 'several, then empty, then zeros' },
      ],
      hints: ['Which is the smallest input the function can receive? Make that the base case.', 'The sum of no numbers is 0, and 0 + a[0] is a[0], so the n == 1 case is no longer needed.'],
      explain: 'The base case must be the smallest legal input. `n == 0` covers the empty array, and n = 1 now takes one more call (a[0] + sum of nothing) instead of being a special case.' },

    { t: 'h', slug: 'two-pointers', text: 'Two pointers', id: 'two-pointers' },
    { t: 'p', text: 'Two students want to enter a pair competition whose combined score must be exactly 131. Which pair of scores adds up? Trying every pair is O(n²). If the scores are sorted, two indexes do it in one pass: `i` at the smallest, `j` at the largest. If `a[i] + a[j]` is too small, `a[i]` cannot be part of any answer (even the largest partner is not enough), so `i` moves right; if it is too big, `a[j]` is out and `j` moves left. Each step removes one element for good, so there are at most n - 1 steps.' },
    { t: 'code', code: PAIR, caption: 'pair_with_sum' },
    { t: 'example', id: 'complexity-pair-sum', title: 'A pair of scores with a given sum',
      explain: 'For 131 the two pointers test 6 pairs and find 60 + 71; for 100, 7 pairs find 48 + 52. For 200 no pair adds up, which takes n - 1 = 7 tests. Trying every pair would take up to 8 × 7 / 2 = 28.',
      code: `#include <stdio.h>

long comparisons;

${PAIR}
int main(void)
{
    const int scores[] = { 35, 48, 52, 60, 67, 71, 84, 90 };
    const int n = (int)(sizeof scores / sizeof scores[0]);
    const int targets[] = { 131, 100, 200 };

    for (int t = 0; t < 3; t++) {
        int i, j;
        comparisons = 0;
        if (pair_with_sum(scores, n, targets[t], &i, &j))
            printf("%d = %d + %d", targets[t], scores[i], scores[j]);
        else
            printf("%d: no pair", targets[t]);
        printf(" (%ld pairs tested)\\n", comparisons);
    }
    return 0;
}
`,
      tryThis: ['Try target 70 (smaller than any two scores) and 180 (larger). How many pairs are tested before giving up?'] },
    { t: 'visual', name: 'searchLab', preset: 'two-pointers' },
    { t: 'p', text: 'The same idea works whenever two positions move through an array in one direction each. **Reversing in place**: one index at each end, swap, move both inward. **Removing duplicates** from a sorted array: a slow index marks the end of the unique part, a fast one reads ahead; the array is never shifted, so it is O(n) instead of O(n²).' },
    { t: 'example', id: 'complexity-reverse-dedup', title: 'Reverse in place and remove duplicates',
      explain: '`reverse` swaps a[0] with a[7], a[1] with a[6], … and stops when the indexes meet: n/2 swaps. `unique` keeps a value only when it differs from the last kept one; 1009 and 1021 lose their copies and 5 ids remain. The elements after the new length are left over and no longer part of the array.',
      code: `#include <stdio.h>

void reverse(int *a, int n)
{
    for (int i = 0, j = n - 1; i < j; i++, j--) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}

/* Removes repeated values from the sorted a; returns the new length. */
int unique(int *a, int n)
{
    if (n == 0)
        return 0;
    int kept = 1;                   /* a[0] .. a[kept - 1] are unique */
    for (int fast = 1; fast < n; fast++)
        if (a[fast] != a[kept - 1])
            a[kept++] = a[fast];
    return kept;
}

void print(const char *label, const int *a, int n)
{
    printf("%-9s", label);
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\\n");
}

int main(void)
{
    int ids[] = { 1002, 1009, 1009, 1013, 1021, 1021, 1021, 1034 };
    int n = (int)(sizeof ids / sizeof ids[0]);

    print("sorted:", ids, n);
    n = unique(ids, n);
    print("unique:", ids, n);
    reverse(ids, n);
    print("reversed:", ids, n);
    return 0;
}
` },
    { t: 'example', id: 'complexity-dedup-edges', title: 'Two pointers on the smallest inputs', edge: true,
      explain: 'An empty array stays empty (the early return avoids reading a[0]); one element is already unique; all-equal values collapse to one; values that are all different are kept. Reversing 0 or 1 element does nothing, because `i < j` is false at once.',
      code: `#include <stdio.h>

void reverse(int *a, int n)
{
    for (int i = 0, j = n - 1; i < j; i++, j--) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}

int unique(int *a, int n)
{
    if (n == 0)
        return 0;
    int kept = 1;
    for (int fast = 1; fast < n; fast++)
        if (a[fast] != a[kept - 1])
            a[kept++] = a[fast];
    return kept;
}

int main(void)
{
    int none[1] = { 0 }, one[] = { 7 };
    int same[] = { 4, 4, 4 }, diff[] = { 1, 2, 3 };

    printf("empty: %d\\n", unique(none, 0));
    printf("one: %d\\n", unique(one, 1));
    printf("all equal: %d (first is %d)\\n", unique(same, 3), same[0]);
    printf("all different: %d\\n", unique(diff, 3));
    reverse(one, 1);
    reverse(none, 0);
    printf("one reversed: %d\\n", one[0]);
    return 0;
}
` },
    { t: 'exercise', id: 'complexity-ex-unique', kind: 'write', level: 'medium', title: 'Remove duplicate ids in one pass',
      task: 'Write `remove_duplicates(a, n)`: `a` holds n ids sorted in ascending order. Rearrange it so that each id appears once, in ascending order, in `a[0]` to `a[k - 1]`, and return k. Do it in a single pass with two indexes (no second array, no shifting the rest of the array for every duplicate). n may be 0. The checker calls your function with several arrays and prints the first k elements.',
      starter: `#include <stdio.h>

/* Keeps one copy of each id in the sorted a; returns how many remain. */
int remove_duplicates(int *a, int n)
{
    /* TODO */
    return n;
}

int main(void)
{
    int ids[] = { 1002, 1009, 1009, 1013, 1021, 1021, 1021, 1034 };
    int k = remove_duplicates(ids, 8);
    for (int i = 0; i < k; i++)
        printf("%d ", ids[i]);
    printf("\\n");
    return 0;
}
`,
      solution: `#include <stdio.h>

/* Keeps one copy of each id in the sorted a; returns how many remain. */
int remove_duplicates(int *a, int n)
{
    if (n == 0)
        return 0;
    int kept = 1;
    for (int fast = 1; fast < n; fast++)
        if (a[fast] != a[kept - 1])
            a[kept++] = a[fast];
    return kept;
}

int main(void)
{
    int ids[] = { 1002, 1009, 1009, 1013, 1021, 1021, 1021, 1034 };
    int k = remove_duplicates(ids, 8);
    for (int i = 0; i < k; i++)
        printf("%d ", ids[i]);
    printf("\\n");
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
int remove_duplicates(int *a, int n);

/* Input: n and n sorted ids, repeated. A last check: 200,000 ids, each twice. */
int main(void)
{
    int n;
    while (scanf("%d", &n) == 1 && n >= 0 && n <= 100) {
        int a[101];
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        int k = remove_duplicates(a, n);
        printf("n=%d -> %d:", n, k);
        for (int i = 0; i < k; i++)
            printf(" %d", a[i]);
        printf("\\n");
    }
    int big = 400000, *b = malloc(sizeof *b * (size_t)big);
    if (!b)
        return 1;
    for (int i = 0; i < big; i++)
        b[i] = i / 2;
    int k = remove_duplicates(b, big);
    int ok = k == big / 2;
    for (int i = 0; ok && i < k; i++)
        ok = b[i] == i;
    printf("400000 ids: %s\\n", ok ? "correct" : "wrong");
    free(b);
    return 0;
}
`,
      tests: [
        { stdin: '8 1002 1009 1009 1013 1021 1021 1021 1034\n', fn: true, label: 'repeats in the middle and at the end' },
        { stdin: '0\n1 7\n', fn: true, label: 'empty; one id' },
        { stdin: '4 5 5 5 5\n3 1 2 3\n4 1 1 2 2\n', fn: true, label: 'all equal; all different; pairs' },
      ],
      hints: ['Keep a count `kept` of unique ids written so far; the last one written is `a[kept - 1]`.', 'Read every element once with a second index; copy it to `a[kept]` only when it differs from `a[kept - 1]`. Handle n == 0 before touching a[0].'],
      explain: 'The slow index only moves when a new value is found and the fast one moves every step, so the work is one pass, O(n). Shifting the rest of the array left at each duplicate would also give the right answer, at O(n²) cost.' },

    { t: 'h', slug: 'sliding-windows', text: 'Sliding windows', id: 'sliding-window' },
    { t: 'p', text: 'A student\'s daily quiz scores are kept for a term. Which 3 days in a row had the highest total? Adding up every block of k days from scratch reads k scores per block: O(n·k). Consecutive blocks share all but one score at each end, so a **sliding window** keeps the sum and updates it: add the score entering, subtract the one leaving. Two reads per step, O(n) in total.' },
    { t: 'code', code: WINDOW, caption: 'max_window_sum' },
    { t: 'example', id: 'complexity-window-fixed', title: 'The best 3 days in a row, and the best 30 of 1,000',
      explain: 'For 8 days and k = 3 the window reads 3 + 2 × 5 = 13 scores; recomputing each of the 6 windows reads 18. The gap widens with k: for 1,000 days and k = 30 it is 1,970 reads against 29,130. The `naive` version is there only to count; both return the same best sum.',
      code: `#include <stdio.h>

long reads;

${WINDOW}
/* The same answer by adding up every window from scratch. */
long max_window_naive(const int *a, int n, int k)
{
    long best = 0;
    for (int start = 0; start + k <= n; start++) {
        long sum = 0;
        for (int i = start; i < start + k; i++) {
            sum += a[i];
            reads++;
        }
        if (start == 0 || sum > best)
            best = sum;
    }
    return best;
}

void compare(const int *a, int n, int k)
{
    reads = 0;
    long w = max_window_sum(a, n, k);
    long rw = reads;
    reads = 0;
    long b = max_window_naive(a, n, k);
    printf("n = %4d, k = %2d: best %ld / %ld, reads %ld / %ld\\n",
           n, k, w, b, rw, reads);
}

int main(void)
{
    const int days[] = { 61, 74, 58, 90, 85, 47, 92, 88 };
    static int term[1000];

    for (int i = 0; i < 1000; i++)
        term[i] = 40 + (i * 37) % 61;
    compare(days, 8, 3);
    compare(term, 1000, 30);
    return 0;
}
`,
      tryThis: ['Use k = 1 and k = 8 for `days`. What do the windows mean then, and how do the read counts compare?'] },
    { t: 'visual', name: 'searchLab', preset: 'sliding-window' },
    { t: 'sub', text: 'Windows that grow and shrink', id: 'variable-window' },
    { t: 'p', text: 'Sometimes the size is the question. A student logs minutes of practice per day: what is the **shortest** run of consecutive days with at least 100 minutes in total? The window grows on the right until its sum reaches the target, then shrinks on the left as long as the sum still reaches it, recording the length each time. Each index enters once and leaves at most once, so the work is O(n) although there are two loops. This needs values that are never negative: otherwise shrinking could increase the sum, and the reasoning breaks.' },
    { t: 'example', id: 'complexity-window-variable', title: 'The shortest run of days with at least 100 minutes',
      explain: 'No two neighbouring days reach 100 minutes, so the answer is 3 (35 + 10 + 60 = 105). One day of 60 meets 60 on its own; 75 needs 45 + 30; 205 is the whole week. Whatever the target, each day is added once and subtracted at most once: at most 2n updates.',
      code: `#include <stdio.h>

${SHORTEST}
int main(void)
{
    const int minutes[] = { 20, 35, 10, 60, 5, 45, 30 };
    const int n = (int)(sizeof minutes / sizeof minutes[0]);
    const long targets[] = { 100, 60, 75, 205 };

    for (int t = 0; t < 4; t++) {
        int days = shortest_window(minutes, n, targets[t]);
        printf("at least %3ld minutes: %d day%s\\n",
               targets[t], days, days == 1 ? "" : "s");
    }
    return 0;
}
` },
    { t: 'example', id: 'complexity-window-none', title: 'When no window is long enough', edge: true,
      explain: 'The whole week sums to 205 minutes, so asking for 206 returns 0: no run qualifies, and the caller must handle that value. One single day of 60 already meets a target of 60, so the answer is 1. An empty array also gives 0.',
      code: `#include <stdio.h>

${SHORTEST}
int main(void)
{
    const int minutes[] = { 20, 35, 10, 60, 5, 45, 30 };

    printf("206 minutes: %d\\n", shortest_window(minutes, 7, 206));
    printf("60 minutes: %d\\n", shortest_window(minutes, 7, 60));
    printf("empty week: %d\\n", shortest_window(minutes, 0, 1));
    return 0;
}
` },
    { t: 'exercise', id: 'complexity-ex-longest-window', kind: 'write', level: 'hard', title: 'The longest stretch within a budget',
      task: 'A student has a budget of `limit` minutes of screen time. Given the minutes used on each of n days (all >= 0), write `longest_within(a, n, limit)`: the length of the **longest** run of consecutive days whose total is at most `limit` (0 if not even one day fits, and 0 for n = 0). Use a sliding window: grow on the right, and while the total is over the limit, shrink on the left. The checker tests several arrays and also 200,000 days, which a check of every start position cannot finish in time.',
      starter: `#include <stdio.h>

/* The longest run of consecutive days with a total of at most limit. */
int longest_within(const int *a, int n, long limit)
{
    /* TODO */
    return 0;
}

int main(void)
{
    const int used[] = { 30, 50, 20, 90, 10, 10, 40 };
    printf("%d\\n", longest_within(used, 7, 100));    /* 3 */
    return 0;
}
`,
      solution: `#include <stdio.h>

/* The longest run of consecutive days with a total of at most limit. */
int longest_within(const int *a, int n, long limit)
{
    int best = 0, left = 0;
    long sum = 0;
    for (int right = 0; right < n; right++) {
        sum += a[right];
        while (sum > limit)
            sum -= a[left++];
        if (right - left + 1 > best)
            best = right - left + 1;
    }
    return best;
}

int main(void)
{
    const int used[] = { 30, 50, 20, 90, 10, 10, 40 };
    printf("%d\\n", longest_within(used, 7, 100));    /* 3 */
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
int longest_within(const int *a, int n, long limit);

/* Input: n, the n values, then limits up to the end of the line; repeated. */
int main(void)
{
    int n, a[100];
    while (scanf("%d", &n) == 1 && n >= 0 && n <= 100) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        long limit;
        int c;
        while ((c = getchar()) == ' ' && scanf("%ld", &limit) == 1)
            printf("n=%d limit=%ld: %d\\n", n, limit, longest_within(a, n, limit));
    }
    /* 200,000 days of 1 minute, except a 1000 every 50,000 days */
    int big = 200000, *b = malloc(sizeof *b * (size_t)big);
    if (!b)
        return 1;
    for (int i = 0; i < big; i++)
        b[i] = i % 50000 == 25000 ? 1000 : 1;
    printf("200000 days, limit 60000: %d\\n", longest_within(b, big, 60000));
    printf("200000 days, limit 999: %d\\n", longest_within(b, big, 999));
    free(b);
    return 0;
}
`,
      tests: [
        { stdin: '7 30 50 20 90 10 10 40 100 60 10 9 500\n', fn: true, label: 'one week, several budgets' },
        { stdin: '0 100\n1 5 4 5\n3 0 0 0 0\n', fn: true, label: 'empty; one day; zeros' },
        { stdin: '4 200 1 1 200 2 199\n', fn: true, label: 'a big day blocks the run' },
      ],
      hints: ['After adding `a[right]`, the window may be over the limit. Remove from the left (`sum -= a[left++]`) until it is not; then `right - left + 1` is the longest window that ends at `right`.', 'A window may become empty (left == right + 1) when one day alone exceeds the limit; its length is then 0, which is fine.'],
      explain: 'The longest window ending at each `right` starts at the smallest `left` whose total fits, and that `left` never moves backwards as `right` grows. So each index is added once and removed at most once: O(n). Trying every start position is O(n²): 200,000 days would need about 20 billion additions.' },

    { t: 'h', slug: 'where-it-is-used', text: 'Where it is used' },
    { t: 'p', text: 'These are not exam tricks; they are the patterns behind tools you use every day.' },
    { t: 'uses', items: [
      { icon: 'GitBranch', title: 'git bisect', text: '`git bisect` finds the commit that introduced a bug by binary search over the history: about 10 test runs for 1,000 commits.' },
      { icon: 'Database', title: 'Sorted indexes', text: 'Databases and search tools keep keys sorted (in arrays or B-trees) so that a lookup halves the candidates at each step instead of scanning every row.' },
      { icon: 'Layers', title: 'Growable arrays', text: 'C++ `std::vector`, Python lists and Go slices grow their capacity by a factor, not by one element, for the reason measured on the allocation page.' },
      { icon: 'Gauge', title: 'Rate limits and moving averages', text: 'A server that allows at most 100 requests per minute, or a dashboard that shows the average of the last 60 samples, keeps a sliding window and updates it per event.' },
      { icon: 'Search', title: 'Library search functions', text: 'C\'s `bsearch`, C++\'s `std::lower_bound` and Python\'s `bisect` are the binary searches on these pages, ready to use on sorted data.' },
      { icon: 'Network', title: 'Merging sorted data', text: 'Merging two sorted lists (log files by time, routing updates by prefix) is a two-pointer walk: one index in each list, always taking the smaller.' },
    ] },
    { t: 'p', text: 'The next lessons build data structures and measure them the same way: [[lesson:linear-structures]] (growable arrays, linked lists, stacks and queues), [[lesson:hash-tables]] (O(1) average lookup), [[lesson:trees]] (sorted data that stays fast to update), [[lesson:sorting]] and [[lesson:graphs]].' },

    { t: 'h', slug: 'complexity-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'complexity-ex-doubling', kind: 'modify', level: 'medium', title: 'From one slot more to doubling',
      task: 'The program reads a number n, appends the scores 1, 2, …, n to a growable array and prints their sum and the number of `realloc` calls. It grows the array by one slot per push, so storing n scores costs n calls. Change the growth so that the capacity doubles (starting from 1 when it is 0): for n = 1000 the program must report 11 reallocs. Keep using `realloc`, keep the output format, and keep freeing the array.',
      starter: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0)
        return 1;
    int *data = NULL, len = 0, cap = 0;
    long reallocs = 0;
    for (int v = 1; v <= n; v++) {
        if (len == cap) {
            int new_cap = cap + 1;
            int *p = realloc(data, (size_t)new_cap * sizeof *p);
            if (p == NULL) {
                free(data);
                return 1;
            }
            reallocs++;
            data = p;
            cap = new_cap;
        }
        data[len++] = v;
    }
    long sum = 0;
    for (int i = 0; i < len; i++)
        sum += data[i];
    printf("sum %ld, %ld reallocs\\n", sum, reallocs);
    free(data);
    return 0;
}
`,
      solution: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0)
        return 1;
    int *data = NULL, len = 0, cap = 0;
    long reallocs = 0;
    for (int v = 1; v <= n; v++) {
        if (len == cap) {
            int new_cap = cap ? 2 * cap : 1;
            int *p = realloc(data, (size_t)new_cap * sizeof *p);
            if (p == NULL) {
                free(data);
                return 1;
            }
            reallocs++;
            data = p;
            cap = new_cap;
        }
        data[len++] = v;
    }
    long sum = 0;
    for (int i = 0; i < len; i++)
        sum += data[i];
    printf("sum %ld, %ld reallocs\\n", sum, reallocs);
    free(data);
    return 0;
}
`,
      requires: [{ pattern: '\\brealloc\\s*\\(', message: 'Grow the array with realloc.' }, { pattern: '\\bfree\\s*\\(', message: 'Free the array before the program ends.' }],
      tests: [{ stdin: '10\n' }, { stdin: '1000\n' }, { stdin: '1\n' }, { stdin: '0\n' }, { stdin: '1025\n' }],
      hints: ['Only the line that computes `new_cap` needs to change.', 'From 0, `2 * cap` stays 0; start the capacity at 1 and double from there.'],
      explain: 'With doubling the capacities are 1, 2, 4, …, 1024, 2048: 11 calls for 1,000 scores and 12 for 1,025. The sum does not change; only the cost does.' },
    { t: 'exercise', id: 'complexity-ex-count-between', kind: 'complete', level: 'medium', title: 'How many scores lie in a range, in O(log n)',
      task: 'Complete `count_between(a, n, low, high)`: the number of elements of the sorted array `a` with `low <= a[i] <= high` (0 if low > high). Use the `lower_bound` provided, twice: the elements in the range start at the first index with `a[i] >= low` and end before the first index with `a[i] >= high + 1`. Do not scan the array. The checker counts the comparisons `lower_bound` makes and also asks 200,000 questions about a million scores, which a scan cannot answer in time.',
      starter: `#include <stdio.h>

long comparisons;

${LOWER}
/* How many of the sorted a[0] .. a[n - 1] lie in low .. high. */
int count_between(const int *a, int n, int low, int high)
{
    /* TODO: two calls to lower_bound */
    return 0;
}

int main(void)
{
    const int scores[] = { 35, 48, 52, 60, 60, 67, 71, 84, 90 };
    printf("%d\\n", count_between(scores, 9, 60, 80));     /* 4 */
    return 0;
}
`,
      solution: `#include <stdio.h>

long comparisons;

${LOWER}
/* How many of the sorted a[0] .. a[n - 1] lie in low .. high. */
int count_between(const int *a, int n, int low, int high)
{
    if (low > high)
        return 0;
    return lower_bound(a, n, high + 1) - lower_bound(a, n, low);
}

int main(void)
{
    const int scores[] = { 35, 48, 52, 60, 60, 67, 71, 84, 90 };
    printf("%d\\n", count_between(scores, 9, 60, 80));     /* 4 */
    return 0;
}
`,
      harness: `#include <stdio.h>
#include <stdlib.h>
extern long comparisons;
int count_between(const int *a, int n, int low, int high);

/* Input: n, n sorted scores, then pairs low high up to the line end; repeated. */
int main(void)
{
    int n, a[100];
    while (scanf("%d", &n) == 1 && n >= 0 && n <= 100) {
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 1;
        int low, high, c;
        while ((c = getchar()) == ' ' && scanf("%d %d", &low, &high) == 2) {
            comparisons = 0;
            int r = count_between(a, n, low, high);
            printf("%d..%d: %d%s\\n", low, high, r,
                   comparisons <= 16 ? "" : " (too many comparisons)");
        }
    }
    /* a million scores 0..99, 10000 of each; 200,000 questions */
    int big = 1000000, *b = malloc(sizeof *b * (size_t)big);
    if (!b)
        return 1;
    for (int i = 0; i < big; i++)
        b[i] = i / 10000;
    long total = 0;
    for (int q = 0; q < 200000; q++) {
        int lo = q % 100, hi = lo + q % 7;
        total += count_between(b, big, lo, hi);
    }
    printf("a million scores: total %ld\\n", total);
    free(b);
    return 0;
}
`,
      tests: [
        { stdin: '9 35 48 52 60 60 67 71 84 90 60 80 0 100 61 66 90 90\n', fn: true, label: 'duplicates at the low end; everything; nothing; the last value' },
        { stdin: '9 35 48 52 60 60 67 71 84 90 0 34 91 200 35 35\n', fn: true, label: 'below all, above all, the first value' },
        { stdin: '0 1 5\n1 50 50 50 0 49\n', fn: true, label: 'empty array; one score' },
      ],
      hints: ['`lower_bound(a, n, low)` is the index of the first element in the range. Where does the range end?', 'The first element past the range is the first one `>= high + 1`. The count is the difference of the two indexes; check `low > high` first.'],
      explain: 'Two binary searches, about 2 log₂ n comparisons, answer the question however many elements lie in the range. Counting with a loop would cost O(n) per question: 200,000 questions about a million scores would take hundreds of billions of steps.' },
    { t: 'quiz', id: 'complexity-quiz', title: 'Measuring cost: assessment', questions: [
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

long comparisons;

int linear_search(const int *a, int n, int key)
{
    for (int i = 0; i < n; i++) {
        comparisons++;
        if (a[i] == key)
            return i;
    }
    return -1;
}

int main(void)
{
    const int a[] = { 4, 8, 15, 16, 23, 42 };
    linear_search(a, 6, 16);
    linear_search(a, 6, 5);
    printf("%ld\\n", comparisons);
    return 0;
}
`,
        options: ['4', '6', '10', '2'], answer: 2,
        why: 'Finding 16 at index 3 costs 4 comparisons; 5 is missing and costs all 6. The counter is not reset between the calls, so it prints 4 + 6 = 10.',
        wrong: ['That is only the first search; the counter keeps counting.', 'That is only the second search.', '', 'Comparisons count elements examined, not calls.'] },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int lower_bound(const int *a, int n, int key)
{
    int lo = 0, hi = n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < key)
            lo = mid + 1;
        else
            hi = mid;
    }
    return lo;
}

int main(void)
{
    const int a[] = { 10, 20, 20, 20, 30 };
    printf("%d %d %d\\n", lower_bound(a, 5, 20), lower_bound(a, 5, 25),
           lower_bound(a, 5, 99));
    return 0;
}
`,
        options: ['1 4 5', '2 4 4', '1 3 5', '3 4 -1'], answer: 0,
        why: 'The lower bound is the first index with a[i] >= key: the first 20 is at 1; the first element >= 25 is 30 at index 4; nothing is >= 99, so the answer is n = 5.',
        wrong: ['', 'With duplicates the lower bound is the first copy, and "after everything" is n, not n - 1.', 'Index 3 holds 20, which is less than 25.', 'lower_bound never returns -1: "not present" is detected by the caller.'] },
      { q: 'A program checks whether any two of n ids are equal by comparing every pair. For n = 1000 it makes 499,500 comparisons. About how many for n = 10,000?',
        options: ['About 5 million', 'About 50 million', 'About 500 million', 'About 5 billion'], answer: 1,
        why: 'n(n - 1)/2 is O(n²): ten times the ids, a hundred times the comparisons. 10,000 × 9,999 / 2 = 49,995,000.' },
      { q: 'A sorted array holds 1,000,000 ids. At most how many comparisons does `lower_bound` make?',
        options: ['10', '20', '1,000', '500,000'], answer: 1,
        why: 'Each comparison halves the window; 2²⁰ = 1,048,576 ≥ 1,000,000, so 20 comparisons always suffice (floor(log₂ n) + 1 = 20).' },
      { q: 'A growable array starts with capacity 0 and doubles (1, 2, 4, …) whenever it is full. How many reallocations does it take to append 1,000 scores?',
        options: ['10', '11', '500', '1,000'], answer: 1,
        why: 'The capacities are 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024: eleven allocations. Growing by one slot each time would take 1,000.' },
      { q: 'Why is `mid = lo + (hi - lo) / 2` preferred to `mid = (lo + hi) / 2`?',
        options: ['It rounds up instead of down', '`lo + hi` can exceed the largest value of the index type when the array is huge', 'It is faster on every processor', 'It makes the search stable with duplicates'], answer: 1,
        why: 'For `int` indexes above about a billion the sum overflows (undefined behaviour); with `size_t` it wraps. `hi - lo` never overflows, and the result is the same middle.' },
      { q: 'The recursive `sum_rec(a, n)` returns `sum_rec(a, n - 1) + a[n - 1]` with base case `n == 0`. How many calls are active at the deepest point of `sum_rec(a, 1000)`?',
        options: ['10', '500', '1000', '1001'], answer: 3,
        why: 'n = 1000, 999, …, 1, 0: 1,001 frames before the base case returns. The depth grows with n, which is why a loop is safer for large n.' },
      { q: 'In `pair_with_sum` on a sorted array, `a[i] + a[j]` is smaller than the target. Why is it safe to move `i` right?',
        options: ['Because `a[i]` is the smallest element and is never part of an answer', 'Because `a[j]` is the largest element left, so no partner of `a[i]` can reach the target', 'Because the array has no duplicates', 'It is not safe: the pair could be found by moving j instead'], answer: 1,
        why: 'Every other partner of `a[i]` still in the window is at most `a[j]`, so all its sums are smaller than the target too; `a[i]` can be discarded.' },
      { q: 'What does this program print?', output: true,
        code: `#include <stdio.h>

int main(void)
{
    const int a[] = { 5, 1, 4, 2, 8, 3 };
    const int n = 6, k = 2;
    long sum = 0, reads = 0;
    for (int i = 0; i < k; i++) {
        sum += a[i];
        reads++;
    }
    long best = sum;
    for (int i = k; i < n; i++) {
        sum += a[i] - a[i - k];
        reads += 2;
        if (sum > best)
            best = sum;
    }
    printf("%ld %ld\\n", best, reads);
    return 0;
}
`,
        options: ['10 10', '11 12', '11 10', '6 10'], answer: 2,
        why: 'The windows of 2 sum to 6, 5, 6, 10 and 11; the best is 8 + 3 = 11. The first window reads 2 elements and each of the 4 slides reads 2 more: 2 + 8 = 10.',
        wrong: ['10 is the fourth window, not the last.', 'Each slide reads 2 elements, and there are n - k = 4 slides, not 5.', '', '6 is the first window; later windows are larger.'] },
    ] },
  ],
};
