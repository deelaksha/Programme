import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared input convention for this module: `n` (0 to 100) then n integers; any extra input is stated per program.
   Invalid input (n missing, negative or above 100, too few integers, a bad extra value) prints `invalid input`
   and the program returns 1. */

export const lesson: Lesson = {
  id: 'practice-arrays',
  group: 'Practice',
  title: 'Practice: array programs',
  icon: 'Grid3x3',
  color: '#c2255c',
  tagline: 'Thirteen programs on one-dimensional arrays: totals, extremes, reversing, rotating, merging, searching and the three simple sorts.',
  minutes: 120,
  keyPoints: [
    'An array of n elements has valid indices 0 to n - 1; every loop must stay inside that range.',
    'Check the count before storing anything: a fixed-size array cannot hold more than its declared size.',
    'Binary search and merging rely on sorted input; check the order instead of assuming it.',
    'Bubble, selection and insertion sort are all O(n²) but move elements in different ways.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads `n` followed by n integers from standard input (with any extra values stated in the task), and prints arrays on one line with values separated by single spaces; an empty array prints an empty line. `n` must be between 0 and 100. If `n` is missing or out of range, if fewer than n integers follow, or if an extra value is missing or invalid, the program prints `invalid input` and returns 1. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output must match the output of a reference solution exactly. Arrays are explained in [[array-declaration]] and [[array-loops]]; searching and sorting in [[search-sort]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'pa-sum', level: 'easy', title: 'Sum and average', uses: ['array-loops', 'for-loop'],
      task: 'Read `n` and n integers. Print `sum S` on the first line and `average A` on the second, with the average to two decimal places. If n is 0, print `sum 0` and then `no average`. Use a `long long` for the sum so that it cannot overflow.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    long long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    printf("sum %lld\\n", sum);
    if (n == 0)
        printf("no average\\n");
    else
        printf("average %.2f\\n", (double)sum / n);
    return 0;
}`,
      tests: [{ stdin: '5\n1 2 3 4 5\n' }, { stdin: '3\n-4 7 -2\n', label: 'negatives' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '3\n1 2\n', label: 'too few values' }, { stdin: '1\n-5\n', label: 'one element' }, { stdin: '2\n2147483647 2147483647\n', label: 'sum exceeds int' }, { stdin: '101\n', label: 'n too large' }],
      hints: ['Divide as a `double`: `(double)sum / n`, otherwise the division is done in integers.', 'Check n == 0 before dividing.'] }),
    practice({ id: 'pa-minmax', level: 'easy', title: 'Minimum and maximum', uses: ['array-loops', 'array-indexing'],
      task: 'Read `n` and n integers. Print `min X` and `max Y` on two lines. If n is 0, print `empty array`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    if (n == 0) {
        printf("empty array\\n");
        return 0;
    }
    int min = a[0], max = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] < min)
            min = a[i];
        if (a[i] > max)
            max = a[i];
    }
    printf("min %d\\nmax %d\\n", min, max);
    return 0;
}`,
      tests: [{ stdin: '6\n4 -9 12 0 12 3\n' }, { stdin: '1\n-7\n', label: 'one element' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '101\n', label: 'n too large' }, { stdin: '4\n3 8 1 10\n', label: 'maximum last' }, { stdin: '3\n0 -2147483648 2147483647\n', label: 'INT_MIN and INT_MAX' }],
      hints: ['Start both min and max at `a[0]`, not at 0: all values might be negative.'] }),
    practice({ id: 'pa-reverse', level: 'easy', title: 'Reverse an array', uses: ['array-indexing', 'array-loops'],
      task: 'Read `n` and n integers, reverse the array in place (swap the first and last, then the second and second-last, and so on) and print it on one line.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    for (int i = 0, j = n - 1; i < j; i++, j--) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '5\n1 2 3 4 5\n' }, { stdin: '4\n-1 0 0 8\n', label: 'even length' }, { stdin: '1\n42\n', label: 'one element' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '2\n7 -7\n', label: 'two elements' }, { stdin: '3\n1 x 3\n', label: 'not a number' }],
      hints: ['Use two indices, one from each end, and stop when they meet.'] }),
    practice({ id: 'pa-count', level: 'easy', title: 'Count occurrences', uses: ['array-loops', 'nested-loops'],
      task: 'Read `n` and n integers. For each distinct value, in the order in which it first appears, print a line `value count`. If n is 0, print nothing.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    for (int i = 0; i < n; i++) {
        int seen = 0;
        for (int j = 0; j < i; j++) {
            if (a[j] == a[i]) {
                seen = 1;
                break;
            }
        }
        if (seen)
            continue;
        int count = 0;
        for (int j = i; j < n; j++)
            if (a[j] == a[i])
                count++;
        printf("%d %d\\n", a[i], count);
    }
    return 0;
}`,
      tests: [{ stdin: '8\n3 1 3 -2 1 3 7 -2\n' }, { stdin: '4\n5 5 5 5\n', label: 'all equal' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '1\n9\n', label: 'one element' }, { stdin: '4\n1 2 3 4\n', label: 'all distinct' }, { stdin: '3\n1 2\n', label: 'too few values' }],
      hints: ['Before counting `a[i]`, look back at `a[0]`..`a[i-1]`: if the value appeared already, it has been printed.'] }),
    practice({ id: 'pa-linear', level: 'easy', title: 'Linear search', uses: ['array-loops', 'search-sort'],
      task: 'Read `n`, n integers and then a key. Print `found at index i` for the first position holding the key, or `not found`. A missing key is invalid input.',
      solution: `#include <stdio.h>

int main(void)
{
    int n, key;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    if (scanf("%d", &key) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (a[i] == key) {
            printf("found at index %d\\n", i);
            return 0;
        }
    }
    printf("not found\\n");
    return 0;
}`,
      tests: [{ stdin: '6\n4 8 -1 8 0 2\n8\n', label: 'duplicates: first index' }, { stdin: '3\n1 2 3\n9\n', label: 'not present' }, { stdin: '0\n5\n', label: 'n = 0' }, { stdin: '2\n1 2\n', label: 'missing key' }, { stdin: '4\n1 2 3 9\n9\n', label: 'key at the last index' }, { stdin: '1\n-5\n-5\n', label: 'one element' }],
      hints: ['Stop at the first match; reaching the end of the loop means the key is absent.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'pa-second', level: 'medium', title: 'Second largest element', uses: ['array-loops'],
      task: 'Read `n` and n integers. Print `second largest X`, where X is the largest value strictly smaller than the maximum. If there are fewer than two distinct values (n is 0 or 1, or all values are equal), print `no second largest`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    int have_first = 0, have_second = 0;
    int first = 0, second = 0;
    for (int i = 0; i < n; i++) {
        if (!have_first || a[i] > first) {
            if (have_first) {
                second = first;
                have_second = 1;
            }
            first = a[i];
            have_first = 1;
        } else if (a[i] < first && (!have_second || a[i] > second)) {
            second = a[i];
            have_second = 1;
        }
    }
    if (have_second)
        printf("second largest %d\\n", second);
    else
        printf("no second largest\\n");
    return 0;
}`,
      tests: [{ stdin: '6\n5 9 2 9 7 -3\n', label: 'maximum repeated' }, { stdin: '3\n-5 -1 -8\n', label: 'negatives' }, { stdin: '4\n6 6 6 6\n', label: 'all equal' }, { stdin: '1\n10\n', label: 'n = 1' }, { stdin: '5\n1 2 3 4 5\n', label: 'ascending' }, { stdin: '3\n5 -2147483648 5\n', label: 'INT_MIN is the second largest' }, { stdin: '0\n', label: 'n = 0' }],
      hints: ['Keep two flags as well as two values: using a sentinel such as INT_MIN breaks when INT_MIN is in the input.', 'A value equal to the maximum must not become the second largest.'] }),
    practice({ id: 'pa-dedup', level: 'medium', title: 'Remove duplicates', uses: ['array-loops', 'nested-loops'],
      task: 'Read `n` and n integers. Remove every repeated value, keeping only its first occurrence and the original order, in the same array. Print the new length as `length k` and then the remaining values on one line.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    int k = 0;
    for (int i = 0; i < n; i++) {
        int seen = 0;
        for (int j = 0; j < k; j++) {
            if (a[j] == a[i]) {
                seen = 1;
                break;
            }
        }
        if (!seen)
            a[k++] = a[i];
    }
    printf("length %d\\n", k);
    for (int i = 0; i < k; i++)
        printf(i ? " %d" : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '9\n3 1 3 -2 1 3 7 -2 0\n' }, { stdin: '5\n4 4 4 4 4\n', label: 'all equal' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '1\n8\n', label: 'one element' }, { stdin: '4\n1 2 3 4\n', label: 'no duplicates' }, { stdin: '3\n1 2\n', label: 'too few values' }],
      hints: ['Keep a write index k: `a[0]`..`a[k-1]` are the values kept so far.', 'Compare each new value only with the kept values.'] }),
    practice({ id: 'pa-binary', level: 'medium', title: 'Binary search', uses: ['search-sort', 'arrays-functions'],
      task: 'Read `n`, n integers in ascending order and then a key. If the values are not in ascending order (equal neighbours are allowed), print `not sorted`. Otherwise use binary search to print `found at index i` for the first occurrence of the key, or `not found`. A missing key is invalid input.',
      solution: `#include <stdio.h>

/* Index of the first element >= key, or n if there is none. */
static int lower_bound(const int a[], int n, int key)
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
    int n, key;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    if (scanf("%d", &key) != 1) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i < n; i++) {
        if (a[i - 1] > a[i]) {
            printf("not sorted\\n");
            return 0;
        }
    }
    int i = lower_bound(a, n, key);
    if (i < n && a[i] == key)
        printf("found at index %d\\n", i);
    else
        printf("not found\\n");
    return 0;
}`,
      tests: [{ stdin: '8\n-5 -2 0 3 3 3 8 11\n3\n', label: 'duplicates: first index' }, { stdin: '4\n1 4 9 16\n10\n', label: 'not present' }, { stdin: '0\n7\n', label: 'n = 0' }, { stdin: '3\n5 1 9\n1\n', label: 'not sorted' }, { stdin: '5\n1 3 5 7 9\n9\n', label: 'key is the last element' }, { stdin: '5\n1 3 5 7 9\n0\n', label: 'key below all values' }, { stdin: '3\n1 2 3\n', label: 'missing key' }],
      hints: ['When `a[mid] < key` the answer is to the right of mid; otherwise mid itself may be the answer, so keep it with `hi = mid`.', 'Write `lo + (hi - lo) / 2` rather than `(lo + hi) / 2`: it cannot overflow.'] }),
    practice({ id: 'pa-bubble', level: 'medium', title: 'Bubble sort', uses: ['search-sort', 'nested-loops'],
      task: 'Read `n` and n integers and sort them in ascending order with bubble sort: repeatedly compare neighbours and swap them when they are out of order, and stop early after a pass with no swaps. Print the sorted array on one line, then `swaps S` with the total number of swaps made.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    int swaps = 0;
    for (int pass = 0; pass < n - 1; pass++) {
        int swapped = 0;
        for (int j = 0; j < n - 1 - pass; j++) {
            if (a[j] > a[j + 1]) {
                int t = a[j];
                a[j] = a[j + 1];
                a[j + 1] = t;
                swaps++;
                swapped = 1;
            }
        }
        if (!swapped)
            break;
    }
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", a[i]);
    printf("\\nswaps %d\\n", swaps);
    return 0;
}`,
      tests: [{ stdin: '6\n5 -1 3 3 0 2\n' }, { stdin: '4\n1 2 3 4\n', label: 'already sorted' }, { stdin: '4\n4 3 2 1\n', label: 'reversed' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '1\n-5\n', label: 'n = 1' }, { stdin: '2\n9 -9\n', label: 'two elements, one swap' }, { stdin: '3\n1 2\n', label: 'too few values' }],
      hints: ['After each pass the largest remaining value is at the end, so the inner loop can stop one place earlier each time.', 'Swap only when `a[j] > a[j + 1]`; swapping equal values would change the count.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'pa-rotate', level: 'hard', title: 'Rotate an array', uses: ['array-indexing', 'arrays-functions'],
      task: 'Read `n`, n integers and then k (k ≥ 0; k may be larger than n). Rotate the array k places to the right, so that the last element moves to the front each step, and print it on one line. A missing or negative k is invalid input.',
      solution: `#include <stdio.h>

static void reverse(int a[], int from, int to)
{
    while (from < to) {
        int t = a[from];
        a[from] = a[to];
        a[to] = t;
        from++;
        to--;
    }
}

int main(void)
{
    int n, k;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    if (scanf("%d", &k) != 1 || k < 0) {
        printf("invalid input\\n");
        return 1;
    }
    if (n > 0) {
        k %= n;
        reverse(a, 0, n - 1);
        reverse(a, 0, k - 1);
        reverse(a, k, n - 1);
    }
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '5\n1 2 3 4 5\n2\n' }, { stdin: '5\n1 2 3 4 5\n12\n', label: 'k larger than n' }, { stdin: '0\n3\n', label: 'n = 0' }, { stdin: '3\n1 2 3\n-1\n', label: 'negative k' }, { stdin: '5\n1 2 3 4 5\n0\n', label: 'k = 0' }, { stdin: '5\n1 2 3 4 5\n5\n', label: 'k = n' }, { stdin: '3\n1 2 3\n', label: 'missing k' }],
      hints: ['Rotating by n changes nothing, so use `k % n` — but only when n > 0, since `% 0` is undefined.', 'Reverse the whole array, then reverse the first k and the remaining n - k elements.'] }),
    practice({ id: 'pa-merge', level: 'hard', title: 'Merge two sorted arrays', uses: ['array-loops', 'search-sort'],
      task: 'Read two arrays, each as `n` then n integers in ascending order (equal neighbours allowed). If either is not in ascending order, print `not sorted`. Otherwise merge them into one ascending array of up to 200 values, in a single pass without sorting again, and print it on one line.',
      solution: `#include <stdio.h>

static int read_array(int a[], int max)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > max)
        return -1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1)
            return -1;
    return n;
}

static int is_sorted(const int a[], int n)
{
    for (int i = 1; i < n; i++)
        if (a[i - 1] > a[i])
            return 0;
    return 1;
}

int main(void)
{
    int a[100], b[100], c[200];
    int n = read_array(a, 100);
    int m = n < 0 ? -1 : read_array(b, 100);
    if (n < 0 || m < 0) {
        printf("invalid input\\n");
        return 1;
    }
    if (!is_sorted(a, n) || !is_sorted(b, m)) {
        printf("not sorted\\n");
        return 0;
    }
    int i = 0, j = 0, k = 0;
    while (i < n && j < m)
        c[k++] = a[i] <= b[j] ? a[i++] : b[j++];
    while (i < n)
        c[k++] = a[i++];
    while (j < m)
        c[k++] = b[j++];
    for (int x = 0; x < k; x++)
        printf(x ? " %d" : "%d", c[x]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '4\n-3 1 4 9\n5\n0 1 2 10 12\n' }, { stdin: '0\n3\n5 5 6\n', label: 'first empty' }, { stdin: '3\n1 3 2\n1\n4\n', label: 'not sorted' }, { stdin: '2\n1 2\n', label: 'second array missing' }, { stdin: '0\n0\n', label: 'both empty' }, { stdin: '3\n1 2 3\n0\n', label: 'second empty' }, { stdin: '2\n5 6\n3\n1 2 3\n', label: 'second all smaller' }, { stdin: '2\n1 2\n3\n3 2 1\n', label: 'second not sorted' }],
      hints: ['Keep one index per input array and always copy the smaller front value.', 'When one array runs out, copy the rest of the other.'] }),
    practice({ id: 'pa-selection', level: 'hard', title: 'Selection sort', uses: ['search-sort', 'nested-loops'],
      task: 'Read `n` and n integers and sort them in ascending order with selection sort: on pass i, find the smallest value in positions i..n-1 and swap it into position i (do not swap if it is already there). Print the array on one line after each of the n - 1 passes, then a last line `sorted: ` followed by the sorted values (just `sorted:` when n is 0).',
      solution: `#include <stdio.h>

static void print_line(const int a[], int n)
{
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", a[i]);
    printf("\\n");
}

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++)
            if (a[j] < a[min])
                min = j;
        if (min != i) {
            int t = a[i];
            a[i] = a[min];
            a[min] = t;
        }
        print_line(a, n);
    }
    printf("sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '5\n29 -4 10 -4 3\n' }, { stdin: '1\n7\n', label: 'n = 1' }, { stdin: '0\n', label: 'n = 0' }, { stdin: 'x\n', label: 'not a number' }, { stdin: '4\n1 2 3 4\n', label: 'already sorted' }, { stdin: '4\n4 3 2 1\n', label: 'reversed' }, { stdin: '3\n1 2\n', label: 'too few values' }],
      hints: ['Remember the index of the minimum, not its value, so that you can swap.', 'Use `<`, not `<=`, so that the first of equal minimums is chosen.'] }),
    practice({ id: 'pa-insertion', level: 'hard', title: 'Insertion sort', uses: ['search-sort', 'nested-loops'],
      task: 'Read `n` and n integers and sort them in ascending order with insertion sort: for i from 1 to n - 1, shift the larger values in positions 0..i-1 one place right and insert `a[i]` into the gap. Print the array on one line after each insertion (n - 1 lines), then `shifts S` with the total number of single-place shifts.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    int a[100];
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("invalid input\\n");
            return 1;
        }
    }
    int shifts = 0;
    for (int i = 1; i < n; i++) {
        int v = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > v) {
            a[j + 1] = a[j];
            j--;
            shifts++;
        }
        a[j + 1] = v;
        for (int x = 0; x < n; x++)
            printf(x ? " %d" : "%d", a[x]);
        printf("\\n");
    }
    printf("shifts %d\\n", shifts);
    return 0;
}`,
      tests: [{ stdin: '5\n4 -2 7 1 4\n' }, { stdin: '4\n1 2 3 4\n', label: 'already sorted' }, { stdin: '1\n-9\n', label: 'n = 1' }, { stdin: '-3\n', label: 'negative n' }, { stdin: '4\n4 3 2 1\n', label: 'reversed' }, { stdin: '0\n', label: 'n = 0' }, { stdin: '2\n1\n', label: 'too few values' }],
      hints: ['Save `a[i]` in a variable first: the shifts overwrite its position.', 'Test `j >= 0` before `a[j]` so that the loop never reads `a[-1]`.'] }),
  ],
};
