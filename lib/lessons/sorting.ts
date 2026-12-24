import type { Lesson } from '../lessons';
import { ALGO_C, COUNTERS_C, LESS_C, SWAP_C } from '../sortLab';

/*
 * Every sort on these pages is the same C as the sorting lab shows (lib/sortLab.ts): one set of counters, one less()
 * that counts each comparison, one swap() that counts three moves. tests/unit/sortLab.test.cjs checks that the lab's
 * model and this C agree on every step. A "move" is one copy of an element value: into the array, into a
 * temporary or into the merge buffer.
 */

const HELPERS = COUNTERS_C + '\n' + LESS_C + '\n' + SWAP_C;
const HELPERS_NO_SWAP = COUNTERS_C + '\n' + LESS_C;

const PRINT_C = `static void print(const char *label, const int *a, int n)
{
    printf("%s", label);
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\\n");
}
`;

const READ_C = `/* Reads up to max ints from standard input; returns how many. */
static int read_ints(int *a, int max)
{
    int n = 0;
    while (n < max && scanf("%d", &a[n]) == 1)
        n++;
    return n;
}
`;

/* A fixed generator instead of rand(): glibc, musl and MSVC give different rand() sequences, these numbers never change. */
const LCG_C = `/* A linear congruential generator written out, instead of rand(),
   so that every C library produces the same "random" numbers. */
static uint32_t seed = 1;

static int next_rand(void)
{
    seed = seed * 1103515245u + 12345u;
    return (int)((seed >> 16) & 0x7fff);
}
`;

const MEDIAN3_C = `/* Puts the median of a[lo], a[mid], a[hi] at a[hi], the pivot slot. */
static void median_to_end(int *a, int lo, int hi)
{
    int mid = lo + (hi - lo) / 2;
    if (less(a[mid], a[lo]))
        swap(a, mid, lo);
    if (less(a[hi], a[lo]))
        swap(a, hi, lo);           /* a[lo] is now the smallest */
    if (less(a[mid], a[hi]))
        swap(a, mid, hi);          /* a[hi] is the smaller of the rest */
}

static void quick_rec_m3(int *a, int lo, int hi, int depth)
{
    if (lo >= hi)
        return;
    if (depth > depth_max)
        depth_max = depth;
    if (hi - lo >= 2)
        median_to_end(a, lo, hi);
    int p = partition(a, lo, hi);
    quick_rec_m3(a, lo, p - 1, depth + 1);
    quick_rec_m3(a, p + 1, hi, depth + 1);
}
`;

/* ───────────────────────── programs ───────────────────────── */

const INTRO_RANK = `#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>

${HELPERS_NO_SWAP}
${ALGO_C.insertion}
${ALGO_C.merge}
${LCG_C}
int main(void)
{
    enum { N = 1000 };
    static int a[N], b[N];
    for (int i = 0; i < N; i++)
        a[i] = b[i] = next_rand() % 101;     /* a score, 0 to 100 */

    insertion_sort(a, N);
    printf("insertion sort: %6ld comparisons, %6ld moves\\n", cmps, moves);

    cmps = moves = 0;
    if (merge_sort(b, N) != 0)
        return 1;
    printf("merge sort:     %6ld comparisons, %6ld moves\\n", cmps, moves);

    printf("top three: %d %d %d\\n", a[N - 1], a[N - 2], a[N - 3]);
    printf("lowest: %d, median: %d\\n", a[0], a[N / 2]);
    return 0;
}
`;

const ELEMENTARY = `#include <stdio.h>
#include <string.h>

${HELPERS}
${ALGO_C.bubble}
${ALGO_C.selection}
${ALGO_C.insertion}
${PRINT_C}
${READ_C}
int main(void)
{
    int start[100];
    int n = read_ints(start, 100);
    const char *names[] = { "bubble", "selection", "insertion" };
    void (*sorts[])(int *, int) = { bubble_sort, selection_sort,
                                    insertion_sort };

    for (int s = 0; s < 3; s++) {
        int a[100];
        memcpy(a, start, (size_t)n * sizeof a[0]);
        cmps = moves = 0;
        sorts[s](a, n);
        printf("%-9s %4ld comparisons %4ld moves\\n", names[s], cmps, moves);
        if (s == 2)
            print("sorted:", a, n);
    }
    return 0;
}
`;

const ELEMENTARY_EDGE = `#include <stdio.h>
#include <string.h>

${HELPERS}
${ALGO_C.bubble}
${ALGO_C.selection}
${ALGO_C.insertion}
int main(void)
{
    enum { N = 8 };
    const int sorted[N] = { 1, 2, 3, 4, 5, 6, 7, 8 };
    const int reversed[N] = { 8, 7, 6, 5, 4, 3, 2, 1 };
    const int *inputs[] = { sorted, reversed };
    const char *input_names[] = { "sorted", "reversed" };
    const char *names[] = { "bubble", "selection", "insertion" };
    void (*sorts[])(int *, int) = { bubble_sort, selection_sort,
                                    insertion_sort };

    for (int in = 0; in < 2; in++)
        for (int s = 0; s < 3; s++) {
            int a[N];
            memcpy(a, inputs[in], sizeof a);
            cmps = moves = 0;
            sorts[s](a, N);
            printf("%-8s %-9s %2ld comparisons %3ld moves\\n",
                   input_names[in], names[s], cmps, moves);
        }
    return 0;
}
`;

const STUDENT_C = `struct student {
    const char *name;
    int score;
};

static const struct student class_list[] = {
    { "Ann", 80 }, { "Bob", 70 }, { "Cid", 80 },
    { "Dee", 70 }, { "Eve", 90 }, { "Fay", 80 },
};
enum { N = sizeof class_list / sizeof class_list[0] };

static void print(const char *label, const struct student *s)
{
    printf("%-10s", label);
    for (int i = 0; i < N; i++)
        printf(" %s %d", s[i].name, s[i].score);
    printf("\\n");
}
`;

const STABILITY = `#include <stdio.h>
#include <string.h>

${STUDENT_C}
/* The two sorts of the previous page, on records, by score only. */
static void selection_by_score(struct student *s, int n)
{
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++)
            if (s[j].score < s[min].score)
                min = j;
        if (min != i) {
            struct student t = s[i];
            s[i] = s[min];
            s[min] = t;
        }
    }
}

static void insertion_by_score(struct student *s, int n)
{
    for (int i = 1; i < n; i++) {
        struct student x = s[i];
        int j = i - 1;
        while (j >= 0 && x.score < s[j].score) {
            s[j + 1] = s[j];
            j--;
        }
        s[j + 1] = x;
    }
}

int main(void)
{
    struct student s[N];
    print("input:", class_list);

    memcpy(s, class_list, sizeof s);
    selection_by_score(s, N);
    print("selection:", s);

    memcpy(s, class_list, sizeof s);
    insertion_by_score(s, N);
    print("insertion:", s);
    return 0;
}
`;

const STABILITY_EDGE = `#include <stdio.h>
#include <string.h>

${STUDENT_C}
/* Insertion sort, but it also shifts past EQUAL scores (<=). */
static void insertion_le(struct student *s, int n, long *moves)
{
    for (int i = 1; i < n; i++) {
        struct student x = s[i];
        int j = i - 1;
        while (j >= 0 && x.score <= s[j].score) {
            s[j + 1] = s[j];
            ++*moves;
            j--;
        }
        s[j + 1] = x;
    }
}

int main(void)
{
    struct student s[N];
    long shifts = 0;
    memcpy(s, class_list, sizeof s);
    insertion_le(s, N, &shifts);
    print("with <=:", s);
    printf("shifts: %ld\\n", shifts);
    return 0;
}
`;

const MERGE_MAIN = `#include <stdio.h>
#include <stdlib.h>

${HELPERS_NO_SWAP}
${ALGO_C.merge}
${PRINT_C}
${READ_C}
int main(void)
{
    int a[1000];
    int n = read_ints(a, 1000);
    if (merge_sort(a, n) != 0) {
        printf("out of memory\\n");
        return 1;
    }
    print("sorted:", a, n);
    printf("%ld comparisons, %ld moves\\n", cmps, moves);
    printf("%ld malloc, %ld free\\n", allocs, frees);
    return 0;
}
`;

const MERGE_SMALL = `#include <stdio.h>
#include <stdlib.h>

${HELPERS_NO_SWAP}
${ALGO_C.merge}
int main(void)
{
    int one[] = { 42 };
    int two[] = { 9, 4 };

    printf("n = 0: returns %d", merge_sort(NULL, 0));
    printf(", %ld malloc\\n", allocs);
    printf("n = 1: returns %d", merge_sort(one, 1));
    printf(", %ld malloc\\n", allocs);
    printf("n = 2: returns %d", merge_sort(two, 2));
    printf(", %ld malloc, %ld free: %d %d\\n", allocs, frees,
           two[0], two[1]);
    return 0;
}
`;

const MERGE_HALVES = `#include <stdio.h>
#include <stdlib.h>

${HELPERS_NO_SWAP}
${ALGO_C.merge}
${PRINT_C}
int main(void)
{
    /* two sorted runs side by side: a[0..3] and a[4..6] */
    int a[7] = { 3, 27, 38, 43, 9, 10, 82 };
    int b[7] = { 1, 2, 3, 4, 50, 60, 70 };
    int buf[7];

    merge(a, buf, 0, 4, 7);
    print("interleaved:", a, 7);
    printf("%ld comparisons, %ld moves\\n", cmps, moves);

    cmps = moves = 0;
    merge(b, buf, 0, 4, 7);
    print("left first: ", b, 7);
    printf("%ld comparisons, %ld moves\\n", cmps, moves);
    return 0;
}
`;

const QUICK_MAIN = `#include <stdio.h>

${HELPERS}
${ALGO_C.quick}
${PRINT_C}
${READ_C}
int main(void)
{
    int a[1000];
    int n = read_ints(a, 1000);
    quick_sort(a, n);
    print("sorted:", a, n);
    printf("%ld comparisons, %ld moves, depth %d\\n", cmps, moves,
           depth_max);
    return 0;
}
`;

const QUICK_SORTED = `#include <stdio.h>
#include <stdint.h>

${HELPERS}
${ALGO_C.quick}
${LCG_C}
static void report(const char *label, int *a, int n)
{
    cmps = moves = 0;
    depth_max = 0;
    quick_sort(a, n);
    printf("%-9s %6ld comparisons, depth %3d\\n", label, cmps, depth_max);
}

int main(void)
{
    enum { N = 1000 };
    static int a[N];

    for (int i = 0; i < N; i++)
        a[i] = next_rand() % 1000;
    report("random:", a, N);
    for (int i = 0; i < N; i++)
        a[i] = i;
    report("sorted:", a, N);
    for (int i = 0; i < N; i++)
        a[i] = N - i;
    report("reversed:", a, N);
    return 0;
}
`;

const QUICK_MEDIAN3 = `#include <stdio.h>
#include <stdint.h>

${HELPERS}
${ALGO_C.quick}
${MEDIAN3_C}
${LCG_C}
static void report(const char *label, int *a, int n, int m3)
{
    cmps = moves = 0;
    depth_max = 0;
    if (m3)
        quick_rec_m3(a, 0, n - 1, 1);
    else
        quick_sort(a, n);
    printf("%-14s %6ld comparisons, depth %3d\\n", label, cmps, depth_max);
}

int main(void)
{
    enum { N = 1000 };
    static int a[N];

    for (int i = 0; i < N; i++)
        a[i] = i;
    report("sorted:", a, N, 1);
    for (int i = 0; i < N; i++)
        a[i] = N - i;
    report("reversed:", a, N, 1);
    for (int i = 0; i < N; i++)
        a[i] = next_rand() % 1000;
    report("random:", a, N, 1);
    return 0;
}
`;

const HEAP_MAIN = `#include <stdio.h>

${HELPERS}
${ALGO_C.heap}
${PRINT_C}
${READ_C}
int main(void)
{
    int a[1000];
    int n = read_ints(a, 1000);
    heap_sort(a, n);
    print("sorted:", a, n);
    printf("%ld comparisons, %ld moves\\n", cmps, moves);
    return 0;
}
`;

const ALL_SORTS = `${HELPERS}
${ALGO_C.bubble}
${ALGO_C.selection}
${ALGO_C.insertion}
${ALGO_C.merge}
${ALGO_C.quick}
${ALGO_C.heap}`;

const RUN_C = `static void run(int algo, int *a, int n)
{
    switch (algo) {
    case 0: bubble_sort(a, n); break;
    case 1: selection_sort(a, n); break;
    case 2: insertion_sort(a, n); break;
    case 3: if (merge_sort(a, n) != 0) exit(1); break;
    case 4: quick_sort(a, n); break;
    case 5: heap_sort(a, n); break;
    }
}

static int is_sorted(const int *a, int n)
{
    for (int i = 1; i < n; i++)
        if (a[i] < a[i - 1])
            return 0;
    return 1;
}

static const char *const algo_name[] = {
    "bubble", "selection", "insertion", "merge", "quick", "heap",
};
`;

const COMPARE = `#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>

${ALL_SORTS}
${LCG_C}
${RUN_C}
/* 0 random 0..999, 1 sorted, 2 reversed, 3 many duplicates (0..3) */
static void fill(int *a, int n, int kind)
{
    seed = 1;
    for (int i = 0; i < n; i++)
        a[i] = kind == 0 ? next_rand() % 1000
             : kind == 1 ? i
             : kind == 2 ? n - i
             : next_rand() % 4;
}

int main(void)
{
    enum { MAXN = 1000 };
    static int a[MAXN];
    static long c[6][4], m[6][4];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > MAXN) {
        printf("n must be 1 to %d\\n", MAXN);
        return 1;
    }
    for (int algo = 0; algo < 6; algo++)
        for (int kind = 0; kind < 4; kind++) {
            fill(a, n, kind);
            cmps = moves = 0;
            run(algo, a, n);
            if (!is_sorted(a, n))
                printf("BUG: %s\\n", algo_name[algo]);
            c[algo][kind] = cmps;
            m[algo][kind] = moves;
        }
    for (int t = 0; t < 2; t++) {
        printf("%s, n = %d\\n", t ? "\\nmoves (a swap is 3)" : "comparisons", n);
        printf("%-10s%10s%10s%10s%10s\\n", "", "random", "sorted",
               "reversed", "dups");
        for (int algo = 0; algo < 6; algo++) {
            printf("%-10s", algo_name[algo]);
            for (int kind = 0; kind < 4; kind++)
                printf("%10ld", t ? m[algo][kind] : c[algo][kind]);
            printf("\\n");
        }
    }
    return 0;
}
`;

const COMPARE_EQUAL = `#include <stdio.h>
#include <stdlib.h>

${ALL_SORTS}
${RUN_C}
int main(void)
{
    enum { N = 1000 };
    static int a[N];
    int quick_depth = 0;
    printf("%d equal values\\n", N);
    for (int algo = 0; algo < 6; algo++) {
        for (int i = 0; i < N; i++)
            a[i] = 70;              /* every student scored 70 */
        cmps = moves = 0;
        depth_max = 0;
        run(algo, a, N);
        printf("%-10s %6ld comparisons %7ld moves%s\\n", algo_name[algo],
               cmps, moves, is_sorted(a, N) ? "" : " BUG");
        if (algo == 4)
            quick_depth = depth_max;
    }
    printf("quicksort depth: %d\\n", quick_depth);
    return 0;
}
`;

const QSORT_RECORDS = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct student {
    char name[16];
    int score;
};

/* Highest score first; equal scores in name order. */
static int by_rank(const void *pa, const void *pb)
{
    const struct student *a = pa, *b = pb;
    if (a->score != b->score)
        return (b->score > a->score) - (b->score < a->score);
    return strcmp(a->name, b->name);
}

int main(void)
{
    struct student s[100];
    int n = 0;
    while (n < 100 && scanf("%15s %d", s[n].name, &s[n].score) == 2)
        n++;

    qsort(s, n, sizeof s[0], by_rank);

    for (int i = 0; i < n; i++)
        printf("%d. %-5s %d\\n", i + 1, s[i].name, s[i].score);
    return 0;
}
`;

const QSORT_STABLE = `#include <stdio.h>
#include <stdlib.h>

struct student {
    const char *name;
    int score;
    int pos;        /* where it was in the input */
};

/* By score; equal scores keep their input order: a stable result. */
static int by_score_then_pos(const void *pa, const void *pb)
{
    const struct student *a = pa, *b = pb;
    if (a->score != b->score)
        return (a->score > b->score) - (a->score < b->score);
    return (a->pos > b->pos) - (a->pos < b->pos);
}

int main(void)
{
    struct student s[] = {
        { "Ann", 80, 0 }, { "Bob", 70, 0 }, { "Cid", 80, 0 },
        { "Dee", 70, 0 }, { "Eve", 90, 0 }, { "Fay", 80, 0 },
    };
    int n = (int)(sizeof s / sizeof s[0]);
    for (int i = 0; i < n; i++)
        s[i].pos = i;

    qsort(s, (size_t)n, sizeof s[0], by_score_then_pos);

    for (int i = 0; i < n; i++)
        printf(" %s %d", s[i].name, s[i].score);
    printf("\\n");
    return 0;
}
`;

const CMP_OVERFLOW = `#include <stdio.h>
#include <stdlib.h>

/* WRONG: a - b can overflow int */
static int cmp_sub(const void *pa, const void *pb)
{
    int a = *(const int *)pa, b = *(const int *)pb;
    return a - b;
}

int main(void)
{
    int a[] = { 2000000000, -2000000000, 5 };
    qsort(a, 3, sizeof a[0], cmp_sub);
    printf("%d %d %d\\n", a[0], a[1], a[2]);
    return 0;
}
`;

/* ───────────────────────── exercises ───────────────────────── */

const EX_BUBBLE_STARTER = `#include <stdio.h>

${HELPERS}
/* Add the early exit: stop after a pass that swaps nothing. */
void bubble_sort(int *a, int n)
{
    for (int pass = 0; pass < n - 1; pass++)
        for (int j = 0; j < n - 1 - pass; j++)
            if (less(a[j + 1], a[j]))
                swap(a, j, j + 1);
}

int main(void)
{
    int a[] = { 1, 2, 3, 5, 4 };
    bubble_sort(a, 5);
    for (int i = 0; i < 5; i++)
        printf("%d ", a[i]);
    printf("\\n%ld comparisons\\n", cmps);
    return 0;
}
`;

const EX_BUBBLE_SOLUTION = `#include <stdio.h>

${HELPERS}
${ALGO_C.bubble}
int main(void)
{
    int a[] = { 1, 2, 3, 5, 4 };
    bubble_sort(a, 5);
    for (int i = 0; i < 5; i++)
        printf("%d ", a[i]);
    printf("\\n%ld comparisons\\n", cmps);
    return 0;
}
`;

const INT_HARNESS = (call: string) => `#include <stdio.h>

int main(void)
{
    int a[100], n = 0;
    while (n < 100 && scanf("%d", &a[n]) == 1)
        n++;
    ${call}
    for (int i = 0; i < n; i++)
        printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`;

const EX_STABLE_BASE = `#include <stdio.h>

struct student {
    char name[16];
    int score;
};

/* Sorts by score, lowest first. Equal scores must keep their order. */
void sort_by_score(struct student *s, int n)
{
    for (int i = 1; i < n; i++) {
        struct student x = s[i];
        int j = i - 1;
        while (j >= 0 && s[j].score >= x.score) {
            s[j + 1] = s[j];
            j--;
        }
        s[j + 1] = x;
    }
}

int main(void)
{
    struct student s[] = { { "Ann", 80 }, { "Bob", 70 }, { "Cid", 80 } };
    sort_by_score(s, 3);
    for (int i = 0; i < 3; i++)
        printf("%s %d\\n", s[i].name, s[i].score);
    return 0;
}
`;

const RECORD_HARNESS = (call: string) => `#include <stdio.h>

int main(void)
{
    struct student s[50];
    int n = 0;
    while (n < 50 && scanf("%15s %d", s[n].name, &s[n].score) == 2)
        n++;
    ${call}
    for (int i = 0; i < n; i++)
        printf("%s %d\\n", s[i].name, s[i].score);
    return 0;
}
`;

const EX_MERGE_STARTER = `#include <stdio.h>
#include <stdlib.h>

/* Merges the sorted runs a[lo..mid-1] and a[mid..hi-1] into a[lo..hi-1].
   buf has room for indexes lo..hi-1. Take from the left run on ties. */
static void merge(int *a, int *buf, int lo, int mid, int hi)
{
    /* your code */
}

static void merge_sort_rec(int *a, int *buf, int lo, int hi)
{
    if (hi - lo < 2)
        return;
    int mid = lo + (hi - lo) / 2;
    merge_sort_rec(a, buf, lo, mid);
    merge_sort_rec(a, buf, mid, hi);
    merge(a, buf, lo, mid, hi);
}

int main(void)
{
    int a[] = { 38, 27, 43, 3, 9, 82, 10 };
    int buf[7];
    merge_sort_rec(a, buf, 0, 7);
    for (int i = 0; i < 7; i++)
        printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`;

const EX_MERGE_SOLUTION = EX_MERGE_STARTER.replace('    /* your code */\n', `    for (int k = lo; k < hi; k++)
        buf[k] = a[k];
    int i = lo, j = mid;
    for (int k = lo; k < hi; k++) {
        if (i == mid)
            a[k] = buf[j++];
        else if (j == hi)
            a[k] = buf[i++];
        else if (buf[j] < buf[i])
            a[k] = buf[j++];
        else
            a[k] = buf[i++];
    }
`);

/* Reads: lo mid hi, then hi values for a[0..hi-1]; merges; prints a. Then the same for a whole sort. */
const MERGE_HARNESS = `#include <stdio.h>

int main(void)
{
    int a[64], buf[64], lo, mid, hi;
    while (scanf("%d %d %d", &lo, &mid, &hi) == 3) {
        if (lo < 0 || lo > mid || mid > hi || hi > 64)
            return 2;
        for (int i = 0; i < hi; i++)
            if (scanf("%d", &a[i]) != 1)
                return 2;
        for (int i = 0; i < 64; i++)
            buf[i] = -12345;
        merge(a, buf, lo, mid, hi);
        for (int i = 0; i < hi; i++)
            printf("%d ", a[i]);
        printf("\\n");
    }
    return 0;
}
`;

const EX_CMP_STARTER = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct player {
    char name[16];
    int points;
};

/* Most points first; equal points in name order (strcmp).
   points can be any int, including very large and negative ones. */
int cmp_player(const void *pa, const void *pb)
{
    /* your code */
    return 0;
}

int main(void)
{
    struct player p[] = { { "kim", 30 }, { "al", 50 }, { "bo", 30 } };
    qsort(p, 3, sizeof p[0], cmp_player);
    for (int i = 0; i < 3; i++)
        printf("%s %d\\n", p[i].name, p[i].points);
    return 0;
}
`;

const EX_CMP_SOLUTION = EX_CMP_STARTER.replace(`    /* your code */
    return 0;
`, `    const struct player *a = pa, *b = pb;
    if (a->points != b->points)
        return (a->points < b->points) - (a->points > b->points);
    return strcmp(a->name, b->name);
`);

const CMP_HARNESS = `#include <stdio.h>

int main(void)
{
    struct player p[50];
    int n = 0;
    while (n < 50 && scanf("%15s %d", p[n].name, &p[n].points) == 2)
        n++;
    qsort(p, (size_t)n, sizeof p[0], cmp_player);
    for (int i = 0; i < n; i++)
        printf("%s %d\\n", p[i].name, p[i].points);
    return 0;
}
`;

const EX_SIFT_STARTER = `#include <stdio.h>

static void swap(int *a, int i, int j)
{
    int t = a[i];
    a[i] = a[j];
    a[j] = t;
}

/* a[0..n-1] is a max-heap except that a[root] may be too small.
   Move it down, always swapping with the LARGER child, until it is
   not smaller than its children. The children of i are 2i+1, 2i+2. */
void sift_down(int *a, int root, int n)
{
    /* your code */
}

void heap_sort(int *a, int n)
{
    for (int i = n / 2 - 1; i >= 0; i--)
        sift_down(a, i, n);
    for (int end = n - 1; end > 0; end--) {
        swap(a, 0, end);
        sift_down(a, 0, end);
    }
}

int main(void)
{
    int a[] = { 4, 10, 3, 5, 1, 8 };
    heap_sort(a, 6);
    for (int i = 0; i < 6; i++)
        printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`;

const EX_SIFT_SOLUTION = EX_SIFT_STARTER.replace('    /* your code */\n', `    for (;;) {
        int child = 2 * root + 1;
        if (child >= n)
            return;
        if (child + 1 < n && a[child + 1] > a[child])
            child++;
        if (a[root] >= a[child])
            return;
        swap(a, root, child);
        root = child;
    }
`);

/* "s r v0 v1 ...": sift_down(a, r, count) on the given values, print; "h v0 v1 ...": heap_sort, print. */
const SIFT_HARNESS = `#include <stdio.h>

int main(void)
{
    char op;
    int root, a[64], n;
    while (scanf(" %c %d", &op, &root) == 2) {
        if (scanf("%d", &n) != 1 || n < 0 || n > 64)
            return 2;
        for (int i = 0; i < n; i++)
            if (scanf("%d", &a[i]) != 1)
                return 2;
        if (op == 's')
            sift_down(a, root, n);
        else
            heap_sort(a, n);
        for (int i = 0; i < n; i++)
            printf("%d ", a[i]);
        printf("\\n");
    }
    return 0;
}
`;

export const sorting: Lesson = {
  id: 'sorting',
  group: 'Data structures & algorithms',
  title: 'Sorting algorithms',
  icon: 'ListOrdered',
  color: '#5f3dc4',
  tagline: 'Bubble, selection, insertion, merge, quick and heap sort written in C and measured: comparisons, moves, allocations and recursion depth on random, sorted, reversed and duplicate-heavy input, then qsort and choosing a sort.',
  minutes: 90,
  keyPoints: [
    'Measure a sort by counting: every comparison goes through one `less()` function, every element copy is a **move** (a swap is three). The counts are exact and the same on every machine; timings are not.',
    'Bubble, selection and insertion sort make about n²/2 comparisons in their bad cases (499,500 for 1,000 values). On sorted input, bubble sort with an early exit and insertion sort need only n - 1; selection sort always needs n(n-1)/2 but at most n - 1 swaps.',
    'A sort is **stable** if equal keys keep their input order. Insertion and merge sort (taking from the left run on ties) are stable; selection sort, heap sort, Lomuto quicksort and `qsort` are not. One `<=` instead of `<` can break stability.',
    'Merge sort splits in half, sorts each half and merges them with a temporary buffer: about n·log₂n comparisons on every input, n extra ints of memory (one `malloc`, one `free`), stable.',
    'Quicksort (Lomuto) partitions around the pivot `a[hi]` in place. On random input it is close to merge sort (10,898 against 8,704 comparisons for 1,000 values); on sorted, reversed or all-equal input the last-element pivot makes it n²/2 with recursion depth n - 1. Median-of-three fixes sorted input, not all-equal input.',
    'Heap sort builds a max-heap with `sift_down`, then swaps the largest to the end n - 1 times: n·log₂n in every case, in place, not stable.',
    '`qsort` takes a comparator returning negative, zero or positive. Write `(a > b) - (a < b)`, never `a - b`, which overflows for large values. Add a tie-break (a name, or the original position) when the order of equal keys matters.',
    'For real programs use `qsort` (or your library\'s sort); write your own when you need stability (merge sort), no extra memory and a guaranteed bound (heap sort), or a tiny or nearly sorted input (insertion sort).',
  ],
  blocks: [
    { t: 'p', text: 'A school has 1,000 exam scores, each from 0 to 100, and wants them ranked: highest first, with the median in the middle. Sorting does that. But which way of sorting, and how much work is it? "Fast" and "slow" are not answers you can check, so on these pages every sort **counts its own work**: how many times it compares two scores, and how many times it copies a score from one place to another.' },
    { t: 'example', id: 'sorting-intro-rank', title: 'Ranking 1,000 scores two ways',
      explain: 'Both sorts get the same 1,000 scores and produce the same order. Insertion sort compares each score with those before it until it finds its place: about a quarter of a million comparisons. Merge sort splits the array in halves, sorts the halves and merges them: under 9,000 comparisons, 28 times fewer. The scores come from a small generator written in the program (not `rand()`), so this output is the same with every C library.',
      code: INTRO_RANK, tryThis: ['Change `N` to 100 and then to 10: how does the gap between the two sorts change?', 'Change `% 101` to `% 2` (only scores 0 and 1): which sort gets cheaper?'] },
    { t: 'p', text: 'The counting is done by three tiny pieces of C shared by every sort in this lesson. Comparisons happen in one place, `less()`, so none can be missed. A **move** is one copy of an element value: into the array, into a temporary variable, or into a buffer. `swap()` copies three values, so it counts three moves.' },
    { t: 'code', code: HELPERS, caption: 'The counters, less() and swap(): every sort below calls these' },
    { t: 'p', text: 'Counts are exact and deterministic: the same input gives the same numbers on any machine, which is why the generator records them as real output. Timings vary from run to run and machine to machine, so this lesson never prints them. How counts grow with n (n², n·log n) is the subject of [[lesson:complexity]]; here you measure it.' },
    { t: 'p', text: 'You have met sorting before: the array lesson traces insertion sort and binary search ([[search-sort]]), [[lesson:practice-arrays]] asks you to write bubble, selection and insertion sort, merge two sorted arrays and search them, and `qsort` with a comparator is covered in [[fn:qsort]] and [[qsort-bsearch-comparators]]. This lesson goes deeper: the cost of each algorithm on different inputs, stability, the three O(n log n) sorts, and how to choose.' },

    /* ───────────────────────── elementary sorts ───────────────────────── */
    { t: 'h', slug: 'elementary-sorts', text: 'Bubble, selection and insertion sort, counted', id: 'sorting-elementary' },
    { t: 'p', text: 'The three simple sorts all grow a sorted region one element at a time, but they pay in different currencies. Predict before you run: which one swaps least? Which one compares least on input that is already in order?' },
    { t: 'table', head: ['Sort', 'One step', 'Sorted region'], rows: [
      ['Bubble', 'compare neighbours `a[j]`, `a[j + 1]`; swap if out of order. A whole pass with no swap means sorted: stop (the **early exit**).', 'the largest value bubbles to the end of each pass: the right end grows'],
      ['Selection', 'find the minimum of the unsorted part, then one swap puts it in place', 'the left end grows, and every element there is final'],
      ['Insertion', 'copy `a[i]` to `x`, shift larger values one place right, store `x` in the gap', 'the left end grows, but later elements may still be inserted into it'],
    ] },
    { t: 'code', code: ALGO_C.bubble + '\n' + ALGO_C.selection + '\n' + ALGO_C.insertion, caption: 'The three sorts, using less() and swap()' },
    { t: 'example', id: 'sorting-elementary-counts', title: 'The same scores, three sorts',
      explain: 'All three sort the same eight scores. Selection sort makes 28 comparisons (8 × 7 / 2, always) and bubble sort 27 (its last pass found nothing to swap and stopped early). But selection sort swaps at most once per position (6 swaps, 18 moves), while bubble sort swaps every out-of-order neighbour pair it meets (15 swaps, 45 moves). Insertion sort needs fewer comparisons (it stops at the first value that is not larger) and copies one value per shift instead of three per swap.',
      code: ELEMENTARY, stdin: '62 95 48 71 95 30 88 57\n',
      tryThis: ['Give it the scores already in order (`30 48 57 62 71 88 95 95`): which counts drop, and which stay the same?', 'Give it one value, then no values at all (empty input): every count is 0, and nothing crashes.'] },
    { t: 'p', text: 'Step through each sort in the lab. The coloured pair is what `less()` is comparing; a changed bar is a move; the shaded bars are the sorted region. The C on the right shows the line that runs.' },
    { t: 'visual', name: 'sortLab', preset: 'bubble' },
    { t: 'visual', name: 'sortLab', preset: 'selection' },
    { t: 'visual', name: 'sortLab', preset: 'insertion' },
    { t: 'example', id: 'sorting-elementary-best-worst', title: 'Sorted and reversed input', edge: true,
      explain: 'On sorted input, bubble sort\'s first pass makes no swap and the early exit stops it after n - 1 = 7 comparisons; insertion sort compares each element once with its left neighbour (7 comparisons) and only copies each value out and back (14 moves). Selection sort cannot tell that the input is sorted: it always scans the whole unsorted part, 28 comparisons, though it swaps nothing. Reversed input is the worst case for bubble and insertion sort: every pair is out of order, 28 swaps (84 moves) for bubble sort. Selection sort still swaps only 4 times: its moves never exceed 3(n - 1).',
      code: ELEMENTARY_EDGE },
    { t: 'note', tone: 'info', title: 'Where the n²/2 comes from', text: 'In its worst case each of these sorts compares every pair once: (n - 1) + (n - 2) + … + 1 = n(n - 1)/2. For 8 values that is 28; for 1,000 values, 499,500. Doubling n multiplies the work by about four.' },

    /* ───────────────────────── stability ───────────────────────── */
    { t: 'h', slug: 'stability', text: 'Stability: equal keys keep their order', id: 'sorting-stability' },
    { t: 'p', text: 'Real data has more than one field. The class list is in name order and you sort it by score. Ann, Cid and Fay all scored 80. Should they stay in name order (Ann, Cid, Fay) within the 80s? A **stable** sort guarantees it: records with equal keys come out in the order they went in. That lets you sort by name first, then by score, and get "by score, then by name" for free.' },
    { t: 'example', id: 'sorting-stability-records', title: 'Selection sort scrambles ties, insertion sort keeps them',
      explain: 'Both results are sorted by score. Insertion sort keeps Bob before Dee and Ann before Cid before Fay, as in the input: it only moves a record past **strictly** larger scores. Selection sort\'s long-distance swap breaks that: on the first pass, Bob (the minimum) swaps with Ann, sending Ann behind Cid. Swapping over a distance is what makes selection, heap and quick sort unstable.',
      code: STABILITY, tryThis: ['Give Eve a score of 80 too and predict both outputs.', 'Sort the list by name first (it already is), then by score with insertion sort: that is "by score, then by name".'] },
    { t: 'example', id: 'sorting-stability-le', title: 'One character breaks stability', edge: true,
      explain: 'This insertion sort shifts past scores that are **less than or equal**, so each record moves in front of earlier records with the same score. The output is still sorted by score, but every group of ties is reversed (Dee before Bob; Fay, Cid, Ann), and the sort also does extra work: 8 shifts instead of 4. A test that only checks "is it sorted?" passes; a test with ties on purpose catches it.',
      code: STABILITY_EDGE },
    { t: 'table', head: ['Sort', 'Stable?', 'Why'], rows: [
      ['Bubble (swap only if `less(a[j + 1], a[j])`)', 'yes', 'only neighbours that are strictly out of order swap'],
      ['Insertion (shift only past larger values)', 'yes', 'a value never jumps over an equal one'],
      ['Merge (take the left run on ties)', 'yes', 'equal values from the left half come out first'],
      ['Selection, heap, quick (Lomuto)', 'no', 'a swap over a distance can jump over equal keys'],
      ['`qsort`', 'not guaranteed', 'C17 7.22.5.2 leaves the order of equal elements unspecified'],
    ] },

    /* ───────────────────────── merge sort ───────────────────────── */
    { t: 'h', slug: 'merge-sort', text: 'Merge sort: split, sort the halves, merge', id: 'sorting-merge-sort' },
    { t: 'p', text: 'The simple sorts compare almost every pair. Merge sort avoids that with one observation: two **already sorted** runs can be merged into one sorted run by looking only at the front of each, one comparison per element written. So: split the array in half, sort each half the same way (recursion, [[recursion]]), and merge. An array of 0 or 1 element is already sorted: the base case.' },
    { t: 'p', text: 'Merging needs somewhere to put values while the array is overwritten. This version allocates **one buffer** of n ints at the start ([[fn:malloc-free]]), copies each range into it before merging it back, and frees it at the end. The counters `allocs` and `frees` prove it: one of each, whatever n is.' },
    { t: 'code', code: ALGO_C.merge, caption: 'Merge sort with one buffer, half-open ranges [lo, hi)' },
    { t: 'example', id: 'sorting-merge-halves', title: 'Merging two sorted runs',
      explain: 'Each `merge` first copies the 7 values into `buf` (7 moves), then writes 7 values back (7 moves): 14 moves always. Comparisons depend on how the runs interleave. In the first array the runs alternate, so a comparison is needed for 6 of the 7 positions (n - 1, the most). In the second, the whole left run (1 2 3 4) is smaller: after 4 comparisons the left run is used up and the rest of the right run is copied with none.',
      code: MERGE_HALVES, tryThis: ['Make the right run smaller than the whole left run (`a[7] = { 50, 60, 70, 80, 1, 2, 3 }`): how many comparisons now?'] },
    { t: 'visual', name: 'sortLab', preset: 'merge' },
    { t: 'example', id: 'sorting-merge-run', title: 'Merge sort with counts',
      explain: 'Seven values: the halves are [0, 3) and [3, 7), split again down to single elements, and merged back in 6 merges. Every level of merging copies each element twice (into the buffer and back), and there are about log₂n levels, so moves are about 2·n·log₂n whatever the input. One `malloc`, one `free`.',
      code: MERGE_MAIN, stdin: '38 27 43 3 9 82 10\n', tryThis: ['Give it the values in order: the comparisons drop (merges stop comparing when one run is used up), the moves do not.', 'Run it on the 1,000-value input of the comparison page and compare with insertion sort.'] },
    { t: 'example', id: 'sorting-merge-small', title: 'n = 0, 1 and 2: no allocation unless needed', edge: true,
      explain: 'With fewer than two elements `merge_sort` returns before calling `malloc`, so `merge_sort(NULL, 0)` is fine and `malloc(0)` (which may return NULL or a unique pointer) never arises. With two elements there is one `malloc` and one `free`. The `buf == NULL` check returns -1 with the array untouched: callers of a sort that allocates must handle that.',
      code: MERGE_SMALL },
    { t: 'note', tone: 'tip', title: 'Run it with the sanitizers', text: 'Compile any example on this page with `gcc -std=c17 -Wall -Wextra -g -fsanitize=address,undefined` ([[lesson:debugging]]). A merge that reads `buf[hi]` or forgets `free(buf)` is reported at once; these versions run clean.' },

    /* ───────────────────────── quicksort ───────────────────────── */
    { t: 'h', slug: 'quicksort', text: 'Quicksort: partition around a pivot', id: 'sorting-quicksort' },
    { t: 'p', text: 'Quicksort also divides and conquers, but does the work **before** recursing and needs no buffer. It picks a **pivot** value and **partitions**: every value smaller than the pivot goes to its left, the rest to its right, and the pivot lands in its final position. Then each side is sorted the same way.' },
    { t: 'p', text: 'There are two classic partition schemes. This lesson uses **Lomuto\'s**, exactly as written below: the pivot is the last element `a[hi]`; `i` marks the end of the "smaller than pivot" region; `j` scans `a[lo..hi-1]`, and each value smaller than the pivot is swapped to position `i`. Finally the pivot swaps into `a[i]`. (Hoare\'s scheme scans from both ends and swaps less, but its pivot does not necessarily end in its final place; it is not shown here.)' },
    { t: 'code', code: ALGO_C.quick, caption: 'Quicksort with the Lomuto partition, tracking the recursion depth' },
    { t: 'visual', name: 'sortLab', preset: 'quick' },
    { t: 'example', id: 'sorting-quick-run', title: 'Quicksort with counts and depth',
      explain: 'The first pivot is 4. Values smaller than 4 (2, 1, 3) are swapped to the front, then 4 swaps into a[3], its final place. Notice the moves: Lomuto swaps a value with itself when `i == j` and still pays three copies. `depth` is how deeply `quick_rec` calls nest: each level is one stack frame ([[recursion]]).',
      code: QUICK_MAIN, stdin: '7 2 1 6 8 5 3 4\n', tryThis: ['Give it 1 2 3 4 5 6 7 8 and predict the depth.', 'Give it eight equal values. Lomuto puts every value that is not smaller than the pivot on the right: what happens to the depth?'] },
    { t: 'example', id: 'sorting-quick-sorted', title: 'The worst case: input that is already sorted', edge: true,
      explain: 'On 1,000 random values quicksort makes 10,898 comparisons with recursion depth 21. The values 0 to 999 in order cost 499,500 comparisons (n(n - 1)/2, as bad as bubble sort) and depth 999: the last element is always the largest, so each partition splits off nothing on the right and one element less on the left. Reversed input is just as bad: again every partition splits off only one element. Each of those 999 nested calls uses stack space; with a million sorted values the recursion could overflow the stack. Sorted and nearly sorted input is common in real data.',
      code: QUICK_SORTED },
    { t: 'sub', text: 'Choosing a better pivot: median of three', id: 'sorting-median-of-three' },
    { t: 'p', text: 'The fix is a better pivot. **Median-of-three** looks at the first, middle and last element and uses the middle value of the three as the pivot (moved to `a[hi]`, so `partition` is unchanged). On sorted input the middle element is the true median, so every partition splits evenly. It costs up to 3 extra comparisons per partition.' },
    { t: 'example', id: 'sorting-quick-median3', title: 'Median-of-three on sorted and random input',
      explain: 'On sorted input median-of-three drops the comparisons from 499,500 to 9,451 and the depth from 999 to 9, close to log₂1000 ≈ 10; reversed input drops to 15,558 comparisons, depth 20. On these random values it costs slightly more than the plain version (11,182 against 10,898: choosing the pivot costs comparisons that a lucky pivot did not need) but the depth drops from 21 to 16. It is not a guarantee: inputs built to defeat median-of-three exist, and all-equal input still gives n²/2 with Lomuto (see the next pages). Library sorts guard against that by switching to heap sort when the depth grows too large (introsort).',
      code: QUICK_MEDIAN3 },

    /* ───────────────────────── heap sort ───────────────────────── */
    { t: 'h', slug: 'heap-sort', text: 'Heap sort: in place, n log n every time', id: 'sorting-heap-sort' },
    { t: 'p', text: 'A **max-heap** is a binary tree stored in an array, where every parent is at least as large as its children; the children of `a[i]` are `a[2i + 1]` and `a[2i + 2]`, so the largest value is always `a[0]`. Heaps, `sift_down` and priority queues are built and explained in [[lesson:trees]]; here is how the same `sift_down` sorts.' },
    { t: 'list', items: [
      '**Build the heap.** Call `sift_down` on every parent, from the last one (`n / 2 - 1`) back to the root. Each moves its value down, swapping with the larger child, until the value is not smaller than its children.',
      '**Take the maximum n - 1 times.** Swap `a[0]` (the largest) with the last element of the heap; it is now final. The heap is one shorter and its root may be too small, so sift it down.',
    ] },
    { t: 'code', code: ALGO_C.heap, caption: 'Heap sort with sift_down' },
    { t: 'visual', name: 'sortLab', preset: 'heap' },
    { t: 'example', id: 'sorting-heap-run', title: 'Heap sort with counts',
      explain: 'Sifting down costs up to two comparisons per level (which child is larger? is the parent smaller?) and the tree has about log₂n levels, so heap sort makes at most about 2·n·log₂n comparisons whatever the input (16,888 for the 1,000 random values on the next page), with no extra memory and no recursion. That bound is its strength. Its weakness: more comparisons than merge sort, and it jumps around the array (`a[0]`, then `a[1]` or `a[2]`, then `a[3..6]`, …), which is slow for the CPU cache on large arrays. It is not stable.',
      code: HEAP_MAIN, stdin: '4 10 3 5 1 8\n', tryThis: ['Give it sorted input and then reversed input: the counts barely change.'] },

    /* ───────────────────────── comparing ───────────────────────── */
    { t: 'h', slug: 'comparing-sorts', text: 'Comparing all six on four kinds of input', id: 'sorting-compare' },
    { t: 'p', text: 'One program runs all six sorts on four inputs of the same size n: random values 0 to 999, already sorted, reversed, and **many duplicates** (only the values 0, 1, 2 and 3). The random values come from the fixed generator, so you and the site get the same table. Run it with n = 10, 100 and 1000 (change the input box) and read how each column grows.' },
    { t: 'example', id: 'sorting-compare-table', title: 'Six sorts, four inputs, counted',
      explain: 'With n = 1000 on random input: bubble and selection sort make about 500,000 comparisons, insertion sort about half that (on average a value is inserted halfway back), merge sort 8,704, quicksort 10,898, heap sort 16,888. On sorted input bubble and insertion sort win outright (999 comparisons) while quicksort collapses to 499,500. Reversed input is the worst for bubble and insertion sort and for Lomuto quicksort. With only four distinct values Lomuto quicksort makes 127,128 comparisons, twelve times its random-input cost: values equal to the pivot all go to one side. Merge and heap sort hardly care what the input looks like. In the moves table, selection sort is the cheapest by far, and merge sort moves exactly the same amount on every input.',
      code: COMPARE, stdin: '1000\n', tryThis: ['Run it with 10 and with 100. At n = 10 the "slow" sorts are competitive: n² and n·log₂n are close for small n.', 'Change the duplicates line to `next_rand() % 2`: which sorts get cheaper, and which more expensive?'] },
    { t: 'visual', name: 'sortLab', preset: 'compare' },
    { t: 'example', id: 'sorting-compare-equal', title: 'Every value equal', edge: true,
      explain: 'All 1,000 students scored 70. The array is already sorted, but Lomuto quicksort does not know it: `less(a[j], a[hi])` is false for every value, so each partition puts all of them on the right side of the pivot, n²/2 comparisons and depth 999. Bubble and insertion sort stop after n - 1 comparisons. A three-way partition (smaller, equal, larger), or Hoare\'s scheme, which splits runs of equal keys evenly, avoids this.',
      code: COMPARE_EQUAL },

    /* ───────────────────────── qsort ───────────────────────── */
    { t: 'h', slug: 'qsort-and-comparators', text: 'qsort and comparators that do not overflow', id: 'sorting-qsort-comparators' },
    { t: 'p', text: 'In real programs you rarely write a sort: `qsort` from `<stdlib.h>` sorts any array given the element size and a comparator returning negative, zero or positive. How to call it, and how to write comparators for numbers, strings and structures, is in [[fn:qsort]] and [[qsort-bsearch-comparators]]. The standard promises neither an algorithm nor stability (C17 7.22.5.2); glibc\'s implementation has changed between versions. Two points matter when you use it to rank records.' },
    { t: 'example', id: 'sorting-qsort-ranking', title: 'Ranking with a tie-break',
      explain: '`by_rank` orders by score, highest first, and only when the scores are equal compares names. Every pair of different students then has one correct order, so the output is the same with any `qsort`, stable or not. The score comparison uses `(b > a) - (b < a)` for descending order: two comparisons that yield -1, 0 or 1 and cannot overflow.',
      code: QSORT_RECORDS, stdin: 'Cid 80\nAnn 80\nEve 90\nBob 70\nFay 80\nDee 70\n', tryThis: ['Remove the `strcmp` tie-break: the three 80s may come out in any order (try it, but do not rely on what you see).'] },
    { t: 'example', id: 'sorting-qsort-stable', title: 'A stable result from an unstable sort', edge: true,
      explain: 'Each record remembers its input position, and the comparator uses it as the last tie-break. No two records compare equal any more, so the result is exactly what a stable sort would produce: Bob before Dee, and Ann, Cid, Fay. It costs one `int` per record.',
      code: QSORT_STABLE },
    { t: 'sub', text: 'The a - b comparator bug', id: 'sorting-cmp-overflow' },
    { t: 'p', text: '`return a - b;` looks like the shortest correct comparator: negative when a < b. It is wrong when the subtraction overflows. `2000000000 - (-2000000000)` is 4,000,000,000, which does not fit in a 32-bit `int`: signed overflow is undefined behaviour ([[lesson:behavior]]). In practice it wraps to a negative number, the comparator says the larger value is smaller, and `qsort` gets an inconsistent order. UBSan reports it:' },
    { t: 'tool', id: 'sorting-tool-cmp-overflow', tool: 'ubsan', title: 'UBSan catches the overflowing comparator',
      explain: 'The program is built with `-fsanitize=undefined`. The overflowing subtraction is reported with its file and line (UBSan reports each source location once), and the "sorted" result is not in order: 2000000000 comes before -2000000000. The fix is `return (a > b) - (a < b);`, which is correct for every pair of ints.',
      code: CMP_OVERFLOW },

    /* ───────────────────────── choosing ───────────────────────── */
    { t: 'h', slug: 'choosing-a-sort', text: 'Choosing a sort, and where sorting is used', id: 'sorting-choosing' },
    { t: 'p', text: 'All the measurements in one table. "n·log n" here means about n·log₂n, 10,000 for n = 1000; "n²" means about n²/2, 500,000.' },
    { t: 'table', head: ['Sort', 'Comparisons: typical / worst', 'Extra memory', 'Stable', 'Best at'], rows: [
      ['Bubble (early exit)', 'n² / n²; n on sorted', 'none', 'yes', 'teaching; detecting "already sorted"'],
      ['Selection', 'n² always', 'none', 'no', 'fewest moves: at most n - 1 swaps'],
      ['Insertion', 'n² / n²; n on sorted', 'none', 'yes', 'small (n ≤ ~16) or nearly sorted arrays'],
      ['Merge', 'n·log n always', 'n elements (one buffer)', 'yes', 'stability; guaranteed bound; linked lists and files'],
      ['Quick (Lomuto, last pivot)', 'n·log n / n² (sorted, equal)', 'recursion depth: log n to n', 'no', 'fast on random data; needs a good pivot'],
      ['Heap', 'n·log n always', 'none', 'no', 'guaranteed bound with no extra memory'],
      ['`qsort`', 'n·log n in practice', 'depends on the library', 'not guaranteed', 'the default choice'],
    ] },
    { t: 'list', items: [
      '**Default: `qsort`** with a correct comparator. It is tested, and good implementations combine the ideas above (introsort: quicksort, heap sort when recursion gets deep, insertion sort for small ranges).',
      '**You need equal keys to keep their order** (sort by name, then by score): merge sort, or `qsort` with the original position as the last tie-break.',
      '**No allocation allowed and a hard time bound** (an embedded system, an interrupt handler, a kernel): heap sort. The Linux kernel\'s `sort()` in `lib/sort.c` is a heap sort for this reason.',
      '**Tiny or nearly sorted data** (a handful of values, or a sorted list with a few new entries appended): insertion sort; library sorts switch to it below about 16 elements.',
      '**Data too large for memory**: merge sort. Sort chunks that fit, write them to files, then merge the files, reading each sequentially.',
    ] },
    { t: 'uses', items: [
      { icon: 'GraduationCap', title: 'Rankings and reports', text: 'Exam results, league tables, the top ten of anything: sort by the key, with a tie-break so equal entries come out in a predictable order.' },
      { icon: 'Search', title: 'Searching and de-duplicating', text: 'Once a list is sorted, `bsearch` finds a key in about log₂n comparisons ([[fn:bsearch]]) and duplicates sit next to each other, so one pass removes them.' },
      { icon: 'Router', title: 'Routing and firewall tables', text: 'Rules are sorted by prefix length or priority so the most specific match is checked first; a sorted table can also be binary-searched.' },
      { icon: 'Database', title: 'Databases', text: '`ORDER BY`, merge joins and index builds sort rows; when the rows do not fit in memory, databases use an external merge sort with temporary files.' },
      { icon: 'Terminal', title: 'Command-line tools', text: '`sort file | uniq -c` counts repeated lines. GNU `sort` uses a merge sort, so it is stable with `-s` and can sort files larger than memory.' },
      { icon: 'Gauge', title: 'Medians and percentiles', text: 'Latency percentiles (p50, p99) and median filters sort a window of samples and read the value at the right position.' },
    ] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'sorting-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise is checked by running your functions on several inputs, including ties, sorted and reversed data and empty arrays. Alternative correct implementations pass: only behaviour is checked.' },
    { t: 'exercise', id: 'sorting-ex-early-exit', kind: 'modify', level: 'easy', title: 'Give bubble sort its early exit',
      task: 'This `bubble_sort` always makes every pass. Change it so that it stops after a pass that swapped nothing. Keep using `less()` for every comparison: the checker reads `cmps`. On already sorted input of n values it must make exactly n - 1 comparisons.',
      starter: EX_BUBBLE_STARTER, solution: EX_BUBBLE_SOLUTION,
      harness: `#include <stdio.h>

int main(void)
{
    int a[100], n = 0;
    while (n < 100 && scanf("%d", &a[n]) == 1)
        n++;
    bubble_sort(a, n);
    for (int i = 0; i < n; i++)
        printf("%d ", a[i]);
    printf("\\n%ld comparisons\\n", cmps);
    return 0;
}
`,
      tests: [
        { stdin: '1 2 3 4 5 6\n', fn: true, label: 'already sorted: 5 comparisons' },
        { stdin: '2 1 3 4 5 6\n', fn: true, label: 'one swap, then a clean pass' },
        { stdin: '6 5 4 3 2 1\n', fn: true, label: 'reversed: every pass is needed' },
        { stdin: '9 4 9 1 4\n', fn: true, label: 'duplicates' },
        { stdin: '\n', fn: true, label: 'empty array' },
      ],
      hints: ['Track whether the inner loop swapped anything: set a flag to 0 before it and to 1 when you swap.', 'After the inner loop, if the flag is still 0, `break` out of the outer loop.'],
      explain: 'A pass that swaps nothing has compared every neighbour pair in the unsorted part and found it in order, so the whole array is sorted. Without the check, sorted input still costs n(n - 1)/2 comparisons.' },

    { t: 'exercise', id: 'sorting-ex-stable', kind: 'fix', level: 'medium', title: 'Keep equal scores in their order',
      task: '`sort_by_score` sorts the records by score, lowest first, but students with the same score come out in reverse order. The sort must be **stable**: equal scores keep their input order. Fix it.',
      starter: EX_STABLE_BASE, solution: EX_STABLE_BASE.replace('s[j].score >= x.score', 's[j].score > x.score'),
      harness: RECORD_HARNESS('sort_by_score(s, n);'),
      tests: [
        { stdin: 'Ann 80\nBob 70\nCid 80\nDee 70\nEve 90\nFay 80\n', fn: true, label: 'two groups of ties' },
        { stdin: 'Zed 50\nYan 50\nXia 50\n', fn: true, label: 'all equal: the order must not change' },
        { stdin: 'Kim 3\nLee 2\nMo 1\n', fn: true, label: 'no ties, reversed' },
        { stdin: 'Al 7\n', fn: true, label: 'one record' },
      ],
      hints: ['Which records move past which? Follow `x` when it is a second 80 and meets the first 80.', 'The loop should shift only records whose score is strictly greater than `x.score`.'],
      explain: 'With `>=` the inner loop also shifts records with an equal score, so `x` is placed in front of them: every group of ties is reversed. With `>` it stops at the first equal score and goes after it, which is what makes insertion sort stable (and it does fewer moves).' },

    { t: 'exercise', id: 'sorting-ex-merge', kind: 'complete', level: 'medium', title: 'Write merge',
      task: 'Complete `merge`: `a[lo..mid-1]` and `a[mid..hi-1]` are each sorted; afterwards `a[lo..hi-1]` must hold all of them in order. Use `buf` (indexes `lo..hi-1` are yours) and take from the left run when two values are equal. Do not touch `a` outside `lo..hi-1`. Either run may be empty.',
      starter: EX_MERGE_STARTER, solution: EX_MERGE_SOLUTION, harness: MERGE_HARNESS,
      tests: [
        { stdin: '0 4 7\n3 27 38 43 9 10 82\n', fn: true, label: 'interleaved runs' },
        { stdin: '0 3 6\n1 2 3 4 5 6\n0 3 6\n4 5 6 1 2 3\n', fn: true, label: 'one run entirely smaller' },
        { stdin: '2 4 6\n99 98 1 5 1 5\n', fn: true, label: 'a range that does not start at 0, with ties' },
        { stdin: '0 0 3\n7 8 9\n0 3 3\n7 8 9\n', fn: true, label: 'an empty left run, then an empty right run' },
        { stdin: '1 2 3\n5 -4 -4\n', fn: true, label: 'one value in each run' },
      ],
      hints: ['First copy `a[lo..hi-1]` into `buf[lo..hi-1]`; then fill `a[k]` for k from lo to hi - 1 from the front of one of the two runs in `buf`.', 'Keep an index into each run. When one run is used up (`i == mid` or `j == hi`), take from the other without comparing.'],
      explain: 'Merging works because the smallest remaining value is always at the front of one of the two runs, so one comparison decides each output position. Checking for an exhausted run before comparing avoids reading past the end of a run.' },

    { t: 'exercise', id: 'sorting-ex-comparator', kind: 'write', level: 'medium', title: 'A comparator that ranks players',
      task: 'Write `cmp_player` for `qsort`: most points first; players with equal points in name order (`strcmp`). Points can be any `int`, including values near `INT_MAX` and `INT_MIN`, so the comparator must not subtract.',
      starter: EX_CMP_STARTER, solution: EX_CMP_SOLUTION, harness: CMP_HARNESS,
      tests: [
        { stdin: 'kim 30\nal 50\nbo 30\n', fn: true, label: 'a tie broken by name' },
        { stdin: 'max 2000000000\nmin -2000000000\nzero 0\n', fn: true, label: 'values whose difference overflows int' },
        { stdin: 'b 2147483647\na -2147483648\nc 1\nd -1\n', fn: true, label: 'INT_MAX and INT_MIN' },
        { stdin: 'eve 7\ndan 7\ncal 7\n', fn: true, label: 'all equal: names decide' },
      ],
      hints: ['`qsort` passes pointers to two elements as `const void *`: convert them to `const struct player *`.', 'For "larger first", return a negative number when the first player has more points: `(b > a) - (b < a)` on the points does that without subtracting them.'],
      explain: 'Subtraction overflows when the points have opposite signs and large magnitudes; the comparison form `(x > y) - (x < y)` yields only -1, 0 or 1. The name tie-break makes the order unique, so the result does not depend on whether `qsort` is stable.' },

    { t: 'exercise', id: 'sorting-ex-sift-down', kind: 'write', level: 'hard', title: 'Write sift_down',
      task: 'Write `sift_down(a, root, n)`. `a[0..n-1]` is a max-heap except that `a[root]` may be smaller than a child. Move it down by swapping it with its **larger** child until it is not smaller than any child (or has none). The children of `i` are `2i + 1` and `2i + 2`; only indexes below `n` are in the heap. `heap_sort` is given and uses your function.',
      starter: EX_SIFT_STARTER, solution: EX_SIFT_SOLUTION, harness: SIFT_HARNESS,
      tests: [
        { stdin: 's 0 7\n1 9 8 5 6 7 4\n', fn: true, label: 'sift the root down two levels' },
        { stdin: 's 1 6\n9 2 8 5 6 7\n', fn: true, label: 'sift from the middle; the heap ends at n' },
        { stdin: 's 0 2\n3 5\ns 0 1\n4\n', fn: true, label: 'one child only; no children' },
        { stdin: 'h 0 9\n5 1 9 3 7 3 8 2 6\n', fn: true, label: 'heap sort with duplicates' },
        { stdin: 'h 0 6\n6 5 4 3 2 1\nh 0 0\n', fn: true, label: 'reversed input; empty array' },
      ],
      hints: ['Loop: compute the left child; if it is not below n, stop. If the right child exists and is larger, use it instead.', 'If `a[root]` is at least as large as that child, stop; otherwise swap them and continue from the child\'s index.'],
      explain: 'Swapping with the larger child keeps the heap property: the child that moves up becomes the parent of the other child, which it is not smaller than. Each step goes down one level, so sift_down is at most log₂n swaps.' },

    { t: 'quiz', id: 'sorting-quiz', title: 'Sorting: assessment', questions: [
      { q: 'This program sorts four values with the lesson\'s insertion sort. What does it print?',
        code: `#include <stdio.h>

${HELPERS_NO_SWAP}
${ALGO_C.insertion}
int main(void)
{
    int a[] = { 1, 2, 3, 4 };
    insertion_sort(a, 4);
    printf("%ld %ld\\n", cmps, moves);
    return 0;
}
`, output: true, options: ['3 6', '6 6', '3 0', '6 9'], answer: 0,
        why: 'Each of the 3 outer iterations compares `x` once with its left neighbour, finds it smaller, and stops: 3 comparisons. Each copies `a[i]` into `x` and back: 2 moves per iteration, 6 in all.' },
      { q: 'Which sort, as written in this lesson, makes the same number of comparisons on every input of size n?',
        options: ['bubble sort with early exit', 'insertion sort', 'selection sort', 'Lomuto quicksort'], answer: 2,
        why: 'Selection sort scans the whole unsorted part on every pass whatever the values: always n(n - 1)/2 comparisons. Bubble and insertion sort stop early on sorted data; quicksort depends on the pivots.' },
      { q: 'You sort a class list (already in name order) by score with each sort below. Which keeps students with equal scores in name order?',
        options: ['selection sort', 'heap sort', 'merge sort that takes from the left run on ties', 'Lomuto quicksort'], answer: 2,
        why: 'Merge sort is stable when ties take the left run: equal records from earlier in the input come out first. The others swap over distances and can jump a record over an equal one.' },
      { q: 'Lomuto quicksort (pivot = last element) is given 1,000 values that are already sorted. Roughly how many comparisons and how deep is the recursion?',
        options: ['about 10,000 comparisons, depth about 10', 'about 500,000 comparisons, depth about 1,000', '999 comparisons, depth 1', 'about 20,000 comparisons, depth about 20'], answer: 1,
        why: 'The pivot is always the largest remaining value, so each partition makes hi - lo comparisons and leaves one fewer element on its left: 999 + 998 + … + 1 = 499,500 comparisons and depth 999.' },
      { q: 'What does this program print?',
        code: `#include <stdio.h>
#include <stdlib.h>

${HELPERS_NO_SWAP}
${ALGO_C.merge}
int main(void)
{
    int a[] = { 5, 1, 4, 2, 3, 0, 7, 6 };
    merge_sort(a, 8);
    printf("%ld %ld\\n", allocs, moves);
    return 0;
}
`, output: true, options: ['1 48', '7 48', '1 24', '3 16'], answer: 0,
        why: 'One buffer is allocated for the whole sort. There are log₂8 = 3 levels of merging, and each level copies all 8 values into the buffer and back: 3 × 16 = 48 moves, whatever the values.' },
      { q: 'A comparator is `return *(const int *)pa - *(const int *)pb;`. When is it wrong?',
        options: ['never: it returns negative, zero or positive', 'when the difference does not fit in an int, e.g. 2000000000 and -2000000000', 'only for negative values', 'only when qsort is not stable'], answer: 1,
        why: 'The subtraction is signed overflow (undefined behaviour) when the true difference is outside int\'s range; in practice it wraps and the sign is wrong. `(a > b) - (a < b)` is always correct.' },
      { q: 'Which choice fits: sort 50,000 log records by time on an embedded controller that forbids `malloc` and must finish within a fixed bound?',
        options: ['merge sort', 'Lomuto quicksort', 'heap sort', 'insertion sort'], answer: 2,
        why: 'Heap sort is in place (no buffer, no recursion) and makes about 2·n·log₂n comparisons on every input. Merge sort needs n extra elements; quicksort can degrade to n²; insertion sort is n² on unsorted data.' },
      { q: 'What does this program print?',
        code: `#include <stdio.h>

${HELPERS}
${ALGO_C.selection}
int main(void)
{
    int a[] = { 3, 3, 3, 3, 3 };
    selection_sort(a, 5);
    printf("%ld %ld\\n", cmps, moves);
    return 0;
}
`, output: true, options: ['10 0', '4 0', '10 12', '0 0'], answer: 0,
        why: 'Selection sort compares every pair in the unsorted part, 4 + 3 + 2 + 1 = 10 comparisons. `less(a[j], a[min])` is never true for equal values, so `min` stays `i` and no swap happens: 0 moves.' },
    ] },
  ],
};
