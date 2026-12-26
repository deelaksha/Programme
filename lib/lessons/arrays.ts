import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'arrays',
  group: 'Arrays and strings',
  title: 'Arrays',
  icon: 'Grid3x3',
  color: '#c2255c',
  tagline: 'Many values of one type in a row: declaring, indexing, memory layout, passing to functions, searching, sorting and 2-D arrays.',
  minutes: 80,
  keyPoints: [
    '`T a[N]` reserves N elements of type T, **contiguously** in memory: element `i` is at address `a + i * sizeof(T)`.',
    'Valid indexes are 0 to N − 1. C does not check: reading or writing outside the array is undefined behaviour, not an error message.',
    'An initialiser fills elements in order; missing elements become 0. `int a[] = {…}` takes its size from the initialiser.',
    '`sizeof a / sizeof a[0]` is the number of elements, but only where `a` is the array itself, not inside a function that received it.',
    'Passing an array to a function passes the address of its first element, so the function can change the caller\'s elements and must be told the length.',
    'A 2-D array `int m[R][C]` is R rows of C elements, stored row after row (row-major order).',
  ],
  blocks: [
    { t: 'p', text: 'A variable holds one value. Many programs need dozens or millions of values of the same kind: the marks of a class, the samples of a sound, the bytes of a packet, the pixels of an image. An **array** is a numbered sequence of elements of one type, stored one after another in memory, accessed by position: `marks[0]`, `marks[1]`, …' },
    { t: 'p', text: 'Arrays are the most basic data structure in C, and the one closest to the machine: they are just a block of memory. That makes them fast, and it also makes them unforgiving, because C does not check that an index is valid.' },
    { t: 'note', tone: 'info', title: 'Seeing the memory', text: 'The traces in this lesson draw each array as a row of cells: index above, value in the middle, and the low digits of each element\'s address below. The addresses come from the recorded run; on your computer they will differ, but the spacing between elements will not.' },

    /* ───────────────────────── declaring ───────────────────────── */
    { t: 'h', slug: 'declaring-and-initialising-arrays', text: 'Declaring and initialising arrays', id: 'array-declaration' },
    { t: 'table', head: ['Declaration', 'Contents', 'Notes'], rows: [
      ['`int a[5];`', '5 indeterminate values (local) or 5 zeros (global/static)', 'like any local, garbage until assigned ([[initialization]])'],
      ['`int a[5] = {1, 2, 3, 4, 5};`', '1 2 3 4 5', ''],
      ['`int a[5] = {1, 2};`', '1 2 0 0 0', 'missing elements become 0'],
      ['`int a[5] = {0};`', '0 0 0 0 0', 'the usual way to zero a local array'],
      ['`int a[] = {7, 8, 9};`', '7 8 9', 'size 3, counted from the initialiser'],
      ['`int a[5] = {[2] = 7, [4] = 1};`', '0 0 7 0 1', 'designated initialisers (C99)'],
      ['`char s[] = "hi";`', '`h` `i` `\\0`', 'size 3: strings get a terminating `\\0`'],
      ['`int a[3] = {1, 2, 3, 4};`', '—', 'error-prone: gcc warns "excess elements in array initializer"'],
    ] },
    { t: 'p', text: 'The size must be a positive integer constant for global and static arrays. For a local array C99 also allows a size computed at run time (`int a[n];`, a **variable-length array**); C11 made VLAs optional, they cannot be initialised, and a large `n` can overflow the stack, so many coding standards forbid them. Prefer a fixed maximum size or dynamic memory (covered in the Dynamic memory lesson).' },
    { t: 'trace', id: 'arrays-trace-init', title: 'Initialisers and assignment', addrs: true,
      explain: 'Each element of an `int` array is 4 bytes after the previous one: compare the last digits of the addresses. `b` gets zeros for the elements the initialiser left out.',
      code: `#include <stdio.h>

int main(void)
{
    int a[5] = {10, 20, 30, 40, 50};
    int b[5] = {1, 2};
    double d[3] = {[2] = 2.5};
    a[1] = a[0] + a[4];
    b[4] = 9;
    printf("a[1] = %d, b[4] = %d, d[2] = %g\\n", a[1], b[4], d[2]);
    printf("sizeof a = %zu bytes, %zu elements\\n", sizeof a, sizeof a / sizeof a[0]);
    return 0;
}` },

    { t: 'p', text: 'Designated initializers (`int b[10] = {[2] = 100};`), nested braces for 2-D arrays and what happens to the elements you do not mention are covered in [[aggregate-initialization]] and [[designated-initializers]].' },

    /* ───────────────────────── indexing ───────────────────────── */
    { t: 'h', slug: 'indexing-and-bounds', text: 'Indexing and bounds', id: 'array-indexing' },
    { t: 'p', text: '`a[i]` designates element `i`: an lvalue you can read and assign. The index can be any integer expression. Indexes start at **0**, because the index is the distance from the start: the first element is 0 elements away from the beginning.' },
    { t: 'p', text: 'C does **not** check bounds. `a[5]` on a five-element array computes the address just past the end and reads or writes whatever is there: another variable, the saved return address, or memory the program does not own. That is undefined behaviour ([[signed-overflow]] explains what "undefined" allows). It may crash with SIGSEGV, silently corrupt another variable, or appear to work, until it does not. Many security vulnerabilities are exactly this.' },
    { t: 'example', id: 'arrays-bounds-1', edge: true, title: 'Writing past the end', explain: 'The loop writes `a[0]` to `a[4]`, but `a` has only 4 elements, so the last write lands outside the array, on whatever the compiler placed next to it. The recorded output below shows what happened in this build; another compiler, another optimisation level or another variable order gives a different result. That is what undefined behaviour means: no result is promised.',
      code: `#include <stdio.h>

int main(void)
{
    int guard = 1234;
    int a[4];
    for (int i = 0; i <= 4; i++)    /* bug: should be i < 4 */
        a[i] = i * 100;
    printf("a[3] = %d, guard = %d\\n", a[3], guard);
    return 0;
}` },
    { t: 'note', tone: 'tip', title: 'Finding out-of-bounds accesses', text: 'Compile with `-fsanitize=address -g` while testing: AddressSanitizer stops the program at the first out-of-bounds access and reports the line. The Debugging lesson shows it in use.' },
    { t: 'exercise', id: 'arrays-ex-reverse', kind: 'write', title: 'Print in reverse',
      task: 'Read up to 10 integers (stop at the end of input) into an array, then print them in reverse order separated by spaces, followed by a newline. For `1 2 3` print `3 2 1`.',
      starter: `#include <stdio.h>

int main(void)
{
    int a[10];
    int n = 0;
    /* read into a[0], a[1], ... while n < 10 */
    /* print a[n-1] down to a[0] */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a[10];
    int n = 0;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    for (int i = n - 1; i >= 0; i--)
        printf(i > 0 ? "%d " : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '1 2 3\n' }, { stdin: '5\n' }, { stdin: '1 2 3 4 5 6 7 8 9 10 11 12\n' }, { stdin: '' },
        { stdin: '10 20 30 40 50 60 70 80 90 100\n', label: 'exactly 10 numbers' }, { stdin: '-4 0 -2147483648 2147483647\n' },
        { stdin: '  7\n\n8   9', label: 'extra spaces and newlines, no final newline' }],
      hints: ['`scanf("%d", &a[n])` stores into element n.', 'Check `n < 10` **before** reading, so the 11th number is never stored.'] },

    /* ───────────────────────── memory ───────────────────────── */
    { t: 'visual', name: 'arrayLab', preset: 'out-of-bounds' },
    { t: 'h', slug: 'arrays-in-memory', text: 'Arrays in memory', id: 'array-memory' },
    { t: 'p', text: 'An array is one block of `N × sizeof(T)` bytes. There is no length stored anywhere and no gap between elements, so the address of element `i` is simply the address of element 0 plus `i × sizeof(T)`. This is what makes `a[i]` take the same time for any `i`: one multiplication and one addition (on x86-64 usually folded into a single addressing mode such as `[rbx + rax*4]`).' },
    { t: 'example', id: 'arrays-memory-1', title: 'Addresses of the elements', explain: '`%p` prints an address ([[fmt:p]]); the addresses change from run to run, but the differences do not: 4 bytes for `int`, 8 for `double`, 1 for `char`. The array name `a` used as a value is the address of `a[0]`.',
      code: `#include <stdio.h>

int main(void)
{
    int a[4] = {1, 2, 3, 4};
    double d[3];
    char c[3];
    for (int i = 0; i < 4; i++)
        printf("&a[%d] = %p\\n", i, (void *)&a[i]);
    printf("a     = %p (the same as &a[0])\\n", (void *)a);
    printf("&a[1] - &a[0] = %td element, %td bytes\\n", &a[1] - &a[0], (char *)&a[1] - (char *)&a[0]);
    printf("&d[1] - &d[0] = %td bytes, &c[1] - &c[0] = %td byte\\n",
           (char *)&d[1] - (char *)&d[0], (char *)&c[1] - (char *)&c[0]);
    printf("sizeof a = %zu, sizeof d = %zu, sizeof c = %zu\\n", sizeof a, sizeof d, sizeof c);
    return 0;
}` },
    { t: 'p', text: 'Arrays cannot be assigned or compared as a whole: `b = a;` is a compile error and `a == b` compares addresses, not contents. Copy element by element, or with `memcpy` ([[fn:memcpy-memmove]]); compare with a loop or `memcmp`.' },

    /* ───────────────────────── processing ───────────────────────── */
    { t: 'visual', name: 'arrayLab', preset: '1d' },
    { t: 'h', slug: 'processing-arrays-with-loops', text: 'Processing arrays with loops', id: 'array-loops' },
    { t: 'p', text: 'Almost every array operation is a `for` loop over the indexes 0 to N − 1, using one of the loop patterns ([[loop-patterns]]): sum, count, find the largest, search. Keep the number of elements in a variable or compute it with `sizeof`:' },
    { t: 'code', code: `#define COUNT(a) (sizeof (a) / sizeof (a)[0])   /* only for real arrays, not parameters */` },
    { t: 'trace', id: 'arrays-trace-max', title: 'Finding the largest element',
      explain: 'Watch `best` and `at` change only when a larger element appears. The loop examines every element exactly once.',
      code: `#include <stdio.h>

int main(void)
{
    int t[6] = {18, 23, 21, 27, 19, 27};
    int best = t[0], at = 0;
    for (int i = 1; i < 6; i++) {
        if (t[i] > best) {
            best = t[i];
            at = i;
        }
    }
    printf("max %d at index %d\\n", best, at);
    return 0;
}` },
    { t: 'example', id: 'arrays-loops-1', title: 'Shifting and rotating', explain: 'Rotating left moves every element one place down and puts the old first element at the end. The order of the loop matters: going upwards, each element is read before it is overwritten.',
      code: `#include <stdio.h>

#define N 6

void print(const char *label, const int a[], int n)
{
    printf("%-8s", label);
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\\n");
}

int main(void)
{
    int a[N] = {1, 2, 3, 4, 5, 6};
    print("start", a, N);

    int first = a[0];
    for (int i = 0; i < N - 1; i++)
        a[i] = a[i + 1];
    a[N - 1] = first;
    print("rotated", a, N);

    for (int i = 0, j = N - 1; i < j; i++, j--) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
    print("reversed", a, N);
    return 0;
}` },

    /* ───────────────────────── functions ───────────────────────── */
    { t: 'h', slug: 'arrays-and-functions', text: 'Passing arrays to functions', id: 'arrays-functions' },
    { t: 'p', text: 'When an array is used as a function argument (and in most other expressions), it is converted to a **pointer to its first element**; this is called *decay*. So a function never receives a copy of an array: it receives the address of the caller\'s array. Three consequences:' },
    { t: 'list', items: [
      'The function **can modify the caller\'s elements**, unlike ordinary arguments ([[pass-by-value]]): the address is copied, the array is not.',
      'The parameter `int a[]` is really `int *a`. Inside the function `sizeof a` is the size of a pointer (8 on x86-64), not of the array. gcc warns about `sizeof` on an array parameter.',
      'So the function **must be told the length**, as a separate parameter.',
    ] },
    { t: 'p', text: 'Mark the parameter `const` (`const int a[]`) when the function only reads the array: the compiler then rejects accidental writes, and callers know their data is safe.' },
    { t: 'trace', id: 'arrays-trace-func', title: 'The function changes the caller\'s array',
      explain: 'Inside `scale`, `a` is shown as a pointer (an address), not as an array: that is decay. Writing `a[i]` changes `prices` in `main`\'s frame.',
      code: `#include <stdio.h>

void scale(int a[], int n, int factor)
{
    for (int i = 0; i < n; i++)
        a[i] *= factor;
}

int main(void)
{
    int prices[4] = {3, 5, 8, 2};
    scale(prices, 4, 10);
    printf("%d %d %d %d\\n", prices[0], prices[1], prices[2], prices[3]);
    return 0;
}` },
    { t: 'exercise', id: 'arrays-ex-count', kind: 'complete', title: 'Count the elements above the average',
      task: 'Complete `count_above`, which returns how many of the `n` elements are strictly greater than their average. `main` reads up to 20 numbers. For `2 4 6 8` the average is 5 and the answer is `above average: 2`.',
      starter: `#include <stdio.h>

int count_above(const int a[], int n)
{
    /* compute the average, then count */
    return 0;
}

int main(void)
{
    int a[20], n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    printf("above average: %d\\n", count_above(a, n));
    return 0;
}`,
      solution: `#include <stdio.h>

int count_above(const int a[], int n)
{
    if (n == 0)
        return 0;
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    double avg = (double)sum / n;
    int count = 0;
    for (int i = 0; i < n; i++)
        if (a[i] > avg)
            count++;
    return count;
}

int main(void)
{
    int a[20], n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    printf("above average: %d\\n", count_above(a, n));
    return 0;
}`,
      tests: [{ stdin: '2 4 6 8\n' }, { stdin: '5 5 5\n' }, { stdin: '1 2\n' }, { stdin: '' }, { stdin: '10 0 0 0\n' }],
      hints: ['Two loops: one for the sum, one for the count.', 'Compute the average as a `double`, otherwise `1 2` gives average 1 and the wrong count.'] },

    /* ───────────────────────── search & sort ───────────────────────── */
    { t: 'h', slug: 'searching-and-sorting', text: 'Searching and sorting', id: 'search-sort' },
    { t: 'sub', text: 'Linear and binary search' },
    { t: 'p', text: '**Linear search** checks each element in turn: up to N comparisons, works on any array. **Binary search** works only on a **sorted** array: compare with the middle element and discard the half that cannot contain the key, so it needs about log₂ N comparisons (20 for a million elements).' },
    { t: 'trace', id: 'arrays-trace-binary', title: 'Binary search for 23',
      explain: 'Each comparison halves the range `lo`…`hi`. Three steps find 23 among 8 elements; a linear search would need 6.',
      code: `#include <stdio.h>

int main(void)
{
    int a[8] = {2, 5, 8, 12, 16, 23, 38, 56};
    int key = 23, lo = 0, hi = 7, found = -1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == key) {
            found = mid;
            break;
        } else if (a[mid] < key) {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    printf("found at %d\\n", found);
    return 0;
}` },
    { t: 'p', text: '`lo + (hi - lo) / 2` instead of `(lo + hi) / 2` avoids signed overflow when the indexes are large: a bug that sat in the Java standard library\'s binary search for nine years.' },
    { t: 'sub', text: 'Sorting' },
    { t: 'p', text: '**Insertion sort** takes each element in turn and moves it left past every larger element. It is simple and fast for small or nearly sorted arrays, but needs about N²/4 moves on random data. For real programs use the library\'s `qsort` ([[fn:qsort]]), typically an O(N log N) algorithm.' },
    { t: 'trace', id: 'arrays-trace-insertion', title: 'Insertion sort on five numbers', max: 200,
      explain: 'The highlighted cells show each change. The part of the array left of `i` is always sorted; each outer iteration inserts one more element into it.',
      code: `#include <stdio.h>

int main(void)
{
    int a[5] = {29, 10, 14, 37, 13};
    for (int i = 1; i < 5; i++) {
        int x = a[i], j = i - 1;
        while (j >= 0 && a[j] > x) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = x;
    }
    printf("%d %d %d %d %d\\n", a[0], a[1], a[2], a[3], a[4]);
    return 0;
}` },

    /* ───────────────────────── 2-D ───────────────────────── */
    { t: 'h', slug: 'two-dimensional-arrays', text: 'Two-dimensional arrays', id: 'arrays-2d' },
    { t: 'p', text: '`int m[3][4]` is an array of 3 elements, each an array of 4 `int`s: 3 rows and 4 columns. `m[r][c]` is row `r`, column `c`. In memory the rows are stored one after another (**row-major order**): `m[1][0]` directly follows `m[0][3]`, so the address of `m[r][c]` is the start plus `(r × 4 + c) × sizeof(int)`.' },
    { t: 'code', code: `int m[2][3] = {
    {1, 2, 3},      /* row 0 */
    {4, 5, 6},      /* row 1 */
};` },
    { t: 'p', text: 'To pass a 2-D array to a function, every dimension except the first must be given, because the function needs the row length to compute addresses: `void print(int rows, int m[][4])`. Loop over rows in the outer loop and columns in the inner one: that visits memory in order, which is also the fastest order for the CPU cache.' },
    { t: 'trace', id: 'arrays-trace-2d', title: 'Row and column sums', max: 200,
      explain: 'The grid view shows rows and columns. Each element is added to its row total and its column total.',
      code: `#include <stdio.h>

int main(void)
{
    int m[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int row[3] = {0}, col[3] = {0};
    for (int r = 0; r < 3; r++)
        for (int c = 0; c < 3; c++) {
            row[r] += m[r][c];
            col[c] += m[r][c];
        }
    printf("rows %d %d %d, columns %d %d %d\\n", row[0], row[1], row[2], col[0], col[1], col[2]);
    return 0;
}` },
    { t: 'example', id: 'arrays-2d-1', title: 'Matrix multiplication', explain: 'Each result element `c[i][j]` is the sum of row `i` of `a` times column `j` of `b`: three nested loops.',
      code: `#include <stdio.h>

int main(void)
{
    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int b[3][2] = {{7, 8}, {9, 10}, {11, 12}};
    int c[2][2] = {{0}};
    for (int i = 0; i < 2; i++)
        for (int j = 0; j < 2; j++)
            for (int k = 0; k < 3; k++)
                c[i][j] += a[i][k] * b[k][j];
    for (int i = 0; i < 2; i++)
        printf("%4d %4d\\n", c[i][0], c[i][1]);
    return 0;
}` },
    { t: 'exercise', id: 'arrays-ex-transpose', kind: 'write', title: 'Transpose a matrix',
      task: 'Read a 2 × 3 matrix (6 numbers, row by row) and print its 3 × 2 transpose, one row per line with the numbers separated by a space. For `1 2 3 4 5 6` print `1 4`, `2 5`, `3 6`.',
      starter: `#include <stdio.h>

int main(void)
{
    int m[2][3];
    /* read, then print the transpose */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int m[2][3];
    for (int r = 0; r < 2; r++)
        for (int c = 0; c < 3; c++)
            scanf("%d", &m[r][c]);
    for (int c = 0; c < 3; c++)
        printf("%d %d\\n", m[0][c], m[1][c]);
    return 0;
}`,
      tests: [{ stdin: '1 2 3 4 5 6\n' }, { stdin: '0 0 1\n1 0 0\n' }, { stdin: '-1 -2 -3 -4 -5 -6\n' },
        { stdin: '2147483647 -2147483648 0 9 8 7\n' }, { stdin: '6\n5\n4\n3\n2\n1\n', label: 'one number per line' }],
      hints: ['Row `c` of the transpose is column `c` of the original.'] },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'visual', name: 'arrayLab', preset: '2d' },
    { t: 'h', slug: 'arrays-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'arrays-ex-histogram', kind: 'write', title: 'A histogram of dice rolls',
      task: 'Read dice rolls (numbers 1 to 6) until the input ends; ignore any other number. Then print one line per face, `face: count` followed by that many `*`, for example `3: 2 **`. Use an array of 7 counters indexed by the face.',
      starter: `#include <stdio.h>

int main(void)
{
    int count[7] = {0};
    int x;
    /* read and count */
    /* print faces 1 to 6 */
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int count[7] = {0};
    int x;
    while (scanf("%d", &x) == 1)
        if (x >= 1 && x <= 6)
            count[x]++;
    for (int f = 1; f <= 6; f++) {
        printf("%d: %d ", f, count[f]);
        for (int i = 0; i < count[f]; i++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '3 1 6 3 5 6 6 2\n' }, { stdin: '7 0 -1 4\n' }, { stdin: '' }, { stdin: '1 2 3 4 5 6\n', label: 'every face once' },
        { stdin: '6 6 6 6 6 6 6 6 6 6\n1\n', label: 'repeated sixes' }, { stdin: '100 -6 8\n', label: 'only invalid numbers' }],
      hints: ['`count[x]++` uses the face itself as the index; element 0 is simply unused.', 'Check the range before indexing, or a 7 writes outside the array.'] },
    { t: 'exercise', id: 'arrays-ex-average-fix', kind: 'fix', level: 'medium', title: 'An average that only sees two elements',
      task: 'The program reads up to 10 whole numbers and should print their average as `average = A` with two decimals, or `no numbers` if none were read. For `2 4 6 8` it prints `average = 3.00` instead of `average = 5.00`. Find the error and fix it (the compiler warning is a clue): pass the number of elements to `average`.',
      starter: `#include <stdio.h>

double average(const int a[])
{
    int n = sizeof a / sizeof a[0];
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    return (double)sum / n;
}

int main(void)
{
    int a[10] = {0};
    int n = 0;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    if (n == 0)
        printf("no numbers\\n");
    else
        printf("average = %.2f\\n", average(a));
    return 0;
}`,
      solution: `#include <stdio.h>

double average(const int a[], int n)
{
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += a[i];
    return (double)sum / n;
}

int main(void)
{
    int a[10] = {0};
    int n = 0;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    if (n == 0)
        printf("no numbers\\n");
    else
        printf("average = %.2f\\n", average(a, n));
    return 0;
}`,
      tests: [{ stdin: '2 4 6 8\n', label: 'four numbers' }, { stdin: '5\n', label: 'one number' }, { stdin: '1 2\n', label: 'fractional average' }, { stdin: '-3 -4 10\n', label: 'negative numbers' }, { stdin: '', label: 'empty input' }],
      hints: ['Inside the function, `a` is a pointer, not an array. What is `sizeof a` on x86-64?', 'Only the caller knows how many elements were read: add an `int n` parameter and pass `n`.'],
      explain: 'An array parameter is really a pointer, so `sizeof a` is 8 on x86-64 and `n` was always 2. The caller has the count, so it must pass it in.' },
    { t: 'exercise', id: 'arrays-ex-top3', kind: 'modify', level: 'medium', title: 'Sort descending and keep the top three',
      task: 'The program reads up to 20 whole numbers, sorts them in ascending order with insertion sort and prints them all on one line separated by spaces. Change it to sort in **descending** order and print only the first three (or fewer, if fewer were read). For `5 1 4 2 3` it prints `5 4 3`. With no input it prints an empty line.',
      starter: `#include <stdio.h>

int main(void)
{
    int a[20];
    int n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    for (int i = 1; i < n; i++) {
        int x = a[i], j = i - 1;
        while (j >= 0 && a[j] > x) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = x;
    }
    for (int i = 0; i < n; i++)
        printf(i > 0 ? " %d" : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    int a[20];
    int n = 0;
    while (n < 20 && scanf("%d", &a[n]) == 1)
        n++;
    for (int i = 1; i < n; i++) {
        int x = a[i], j = i - 1;
        while (j >= 0 && a[j] < x) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = x;
    }
    for (int i = 0; i < n && i < 3; i++)
        printf(i > 0 ? " %d" : "%d", a[i]);
    printf("\\n");
    return 0;
}`,
      tests: [{ stdin: '5 1 4 2 3\n', label: 'five numbers' }, { stdin: '7 7 1\n', label: 'duplicates' }, { stdin: '9\n', label: 'one number' }, { stdin: '-1 -5 0 -2\n', label: 'negative numbers' }, { stdin: '', label: 'empty input' }],
      hints: ['Insertion sort moves an element left past every element that should come after it. For descending order, which comparison changes?', 'Stop the printing loop at 3 **and** at `n`: `i < n && i < 3`.'],
      explain: 'Changing `a[j] > x` to `a[j] < x` moves smaller elements to the right, which sorts in descending order. The second condition in the print loop stops after three elements without reading past `n`.' },
    { t: 'quiz', id: 'arrays-assessment', title: 'Arrays: end-of-module assessment', questions: [
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a[5] = {4, 2};
    printf("%d %d %zu\\n", a[1], a[4], sizeof a / sizeof a[0]);
    return 0;
}`, options: ['2 0 5', '2 garbage 5', '4 0 2', '2 0 2'], answer: 0, why: 'Missing initialisers are 0; the array still has 5 elements.' },
      { q: 'What does this print on x86-64?', output: true, code: `#include <stdio.h>
void f(int a[]) { printf("%zu ", sizeof a); }
int main(void)
{
    int a[10];
    f(a);
    printf("%zu\\n", sizeof a);
    return 0;
}`, options: ['8 40', '40 40', '10 10', '4 40'], answer: 0, why: 'Inside `f`, `a` is a pointer (8 bytes); in `main` it is the array, 10 × 4 bytes.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
void zero_first(int a[]) { a[0] = 0; }
int main(void)
{
    int a[3] = {7, 8, 9};
    zero_first(a);
    printf("%d\\n", a[0]);
    return 0;
}`, options: ['0', '7'], answer: 0, why: 'The function receives the address of the caller\'s array, so it changes the original.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int m[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int *p = &m[0][0];
    printf("%d\\n", p[4]);
    return 0;
}`, options: ['5', '4', '2', '6'], answer: 0, why: 'Row-major order: the elements are stored 1 2 3 4 5 6, so the fifth (index 4) is 5.' },
      { q: '`int a[4];` Which access is undefined behaviour?', options: ['`a[4] = 1;`', '`a[0] = 1;`', '`a[3] = 1;`', '`int x = sizeof a[4];`'], answer: 0, why: 'Valid indexes are 0 to 3. (`sizeof a[4]` does not evaluate its operand, so it is fine.)' },
      { q: 'Binary search needs the array to be…', options: ['sorted', 'of even length', 'of type int', 'shorter than 1000 elements'], answer: 0, why: 'Discarding half the range is only valid if the elements are in order.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    int a[5] = {1, 2, 3, 4, 5};
    for (int i = 0; i < 4; i++)
        a[i + 1] += a[i];
    printf("%d %d\\n", a[2], a[4]);
    return 0;
}`, options: ['6 15', '5 9', '3 5', '6 9'], answer: 0, why: 'Each element gets the already-updated element before it added, so the array becomes the running totals 1 3 6 10 15.', wrong: ['', 'That adds the **original** neighbours (2 + 3, 4 + 5), but `a[i]` has already been updated when it is added.', 'Those are the original values; the loop changes `a[1]` to `a[4]`.', '`a[2]` is right, but `a[4]` is 10 + 5, not 4 + 5.'] },
      { q: '`int a[3] = {1, 2, 3}, b[3];` How do you copy `a` into `b`?', options: ['copy element by element in a loop (or with `memcpy`)', '`b = a;`', '`b[] = a[];`', '`b[3] = a[3];`'], answer: 0, why: 'An array is not assignable as a whole in C; its elements must be copied one by one, or as bytes with `memcpy(b, a, sizeof a)`.', wrong: ['', 'An array name is not a modifiable lvalue: `b = a` does not compile.', 'This is not valid C syntax.', 'This assigns the element one past the end of `a` to the element one past the end of `b`: undefined behaviour.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Network', title: 'Packet buffers', text: 'A network driver receives frames into `unsigned char buf[1518]` and parses headers by offset.' },
      { icon: 'Music', title: 'Audio samples', text: 'Sound is an array of samples, 44 100 per second per channel; filters loop over it.' },
      { icon: 'Image', title: 'Images', text: 'A greyscale image is a 2-D array of brightness values; blurring and edge detection are nested loops.' },
      { icon: 'Router', title: 'Routing and lookup tables', text: 'Small fixed tables (port to service, error code to message) are arrays indexed by the key.' },
      { icon: 'Thermometer', title: 'Sensor history', text: 'Firmware keeps the last N readings in a circular array to compute moving averages.' },
      { icon: 'Database', title: 'Sorting and searching', text: 'Sorted arrays with binary search give fast lookups with no extra memory.' },
    ] },
    { t: 'example', id: 'arrays-real-1', title: 'A moving average over a circular buffer', explain: 'The last 3 readings are kept in a 3-element array; `% 3` makes the write position wrap around. Smoothing like this removes sensor noise.',
      code: `#include <stdio.h>

#define W 3

int main(void)
{
    int readings[] = {20, 22, 30, 21, 19, 25, 24};
    int n = sizeof readings / sizeof readings[0];
    int window[W] = {0};
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum -= window[i % W];
        window[i % W] = readings[i];
        sum += readings[i];
        int count = i + 1 < W ? i + 1 : W;
        printf("reading %2d -> average of last %d: %.2f\\n", readings[i], count, (double)sum / count);
    }
    return 0;
}` },
  ],
};
