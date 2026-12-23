import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared input convention for this module: "rows cols" then the values row by row. */

export const lesson: Lesson = {
  id: 'practice-matrices',
  group: 'Practice',
  title: 'Practice: matrix programs',
  icon: 'Grid3x3',
  color: '#2b8a3e',
  tagline: 'Seven programs on two-dimensional arrays: addition, subtraction, multiplication, transpose, diagonals, identity and symmetry.',
  minutes: 60,
  keyPoints: [
    'A matrix is stored as a two-dimensional array `int m[R][C]`, row by row; `m[i][j]` is row i, column j.',
    'Element-wise operations (addition, subtraction) need equal sizes and two nested loops.',
    'Multiplying an r×n matrix by an n×c matrix gives r×c, and each element needs a third loop over n.',
    'Square-matrix properties (diagonal, identity, symmetry) compare `m[i][j]` with `m[j][i]` or test `i == j`.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads its matrices from standard input as `rows cols` followed by the values row by row, and prints rows on separate lines with values separated by single spaces. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output must match the output of a reference solution exactly. Two-dimensional arrays are explained in [[arrays-2d]]; nested loops in [[nested-loops]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'pm-add', level: 'easy', title: 'Matrix addition', uses: ['arrays-2d', 'nested-loops'],
      task: 'Read two matrices of the same size (each given as `rows cols` then the values) and print their sum. If the sizes differ, print `sizes differ` instead.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, r2, c2;
    int a[10][10], b[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &a[i][j]);
    if (scanf("%d %d", &r2, &c2) != 2 || r2 < 1 || r2 > 10 || c2 < 1 || c2 > 10)
        return 1;
    for (int i = 0; i < r2; i++)
        for (int j = 0; j < c2; j++)
            scanf("%d", &b[i][j]);
    if (r != r2 || c != c2) {
        printf("sizes differ\\n");
        return 0;
    }
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++)
            printf(j ? " %d" : "%d", a[i][j] + b[i][j]);
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '2 3\n1 2 3\n4 5 6\n2 3\n10 20 30\n40 50 60\n' }, { stdin: '1 1\n-5\n1 1\n5\n' }, { stdin: '2 2\n1 2\n3 4\n2 3\n1 1 1\n1 1 1\n' },
        { stdin: '3 1\n1\n2\n3\n3 1\n-1\n-2\n-3\n', label: 'one column, sums of zero' }, { stdin: '2 3\n1 2 3\n4 5 6\n3 2\n1 2\n3 4\n5 6\n', label: 'same number of values, different shape' }],
      hints: ['Read both sizes before printing anything.', 'Print a space before every value except the first in a row.'] }),
    practice({ id: 'pm-sub', level: 'easy', title: 'Matrix subtraction', uses: ['arrays-2d'],
      task: 'Read two matrices of the same size and print the first minus the second. If the sizes differ, print `sizes differ`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, r2, c2;
    int a[10][10], b[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &a[i][j]);
    if (scanf("%d %d", &r2, &c2) != 2 || r2 < 1 || r2 > 10 || c2 < 1 || c2 > 10)
        return 1;
    for (int i = 0; i < r2; i++)
        for (int j = 0; j < c2; j++)
            scanf("%d", &b[i][j]);
    if (r != r2 || c != c2) {
        printf("sizes differ\\n");
        return 0;
    }
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++)
            printf(j ? " %d" : "%d", a[i][j] - b[i][j]);
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '2 2\n9 8\n7 6\n2 2\n1 2\n3 4\n' }, { stdin: '1 3\n0 0 0\n1 3\n1 -2 3\n' }, { stdin: '1 2\n1 2\n2 1\n1\n2\n' },
        { stdin: '2 3\n5 5 5\n5 5 5\n2 3\n1 2 3\n4 5 6\n' }, { stdin: '2 1\n-5\n0\n2 1\n-10\n0\n', label: 'subtracting negatives' }] }),
    practice({ id: 'pm-transpose', level: 'easy', title: 'Transpose', uses: ['arrays-2d'],
      task: 'Read a matrix and print its transpose: row i of the result is column i of the input, so a `rows × cols` matrix becomes `cols × rows`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, m[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &m[i][j]);
    for (int j = 0; j < c; j++) {
        for (int i = 0; i < r; i++)
            printf(i ? " %d" : "%d", m[i][j]);
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '2 3\n1 2 3\n4 5 6\n' }, { stdin: '1 4\n7 8 9 10\n' }, { stdin: '3 3\n1 2 3\n4 5 6\n7 8 9\n' },
        { stdin: '4 1\n1\n2\n3\n4\n', label: 'a column becomes a row' }, { stdin: '1 1\n-3\n' }],
      hints: ['Swap the roles of the loops: the outer loop runs over columns.'] }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'pm-diagonal', level: 'medium', title: 'Diagonal sums', uses: ['arrays-2d'],
      task: 'Read a square matrix (`n n` then the values) and print `main N` and `anti N`: the sums of the main diagonal (top-left to bottom-right) and of the anti-diagonal (top-right to bottom-left). If the matrix is not square, print `not square`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, m[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &m[i][j]);
    if (r != c) {
        printf("not square\\n");
        return 0;
    }
    long main_sum = 0, anti_sum = 0;
    for (int i = 0; i < r; i++) {
        main_sum += m[i][i];
        anti_sum += m[i][r - 1 - i];
    }
    printf("main %ld\\nanti %ld\\n", main_sum, anti_sum);
    return 0;
}`,
      tests: [{ stdin: '3 3\n1 2 3\n4 5 6\n7 8 9\n' }, { stdin: '1 1\n42\n' }, { stdin: '2 3\n1 2 3\n4 5 6\n' }, { stdin: '2 2\n1 2\n3 4\n' },
        { stdin: '4 4\n1 0 0 2\n0 3 -4 0\n0 5 6 0\n7 0 0 -8\n', label: 'even size, negative values' }, { stdin: '3 2\n1 2\n3 4\n5 6\n', label: 'more rows than columns' }],
      hints: ['On the anti-diagonal, the column is `n - 1 - i`.'] }),
    practice({ id: 'pm-identity', level: 'medium', title: 'Is it an identity matrix?', uses: ['arrays-2d', 'logical-operators'],
      task: 'Read a matrix and print `identity` if it is square with 1 on the main diagonal and 0 everywhere else; otherwise print `not identity`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, m[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &m[i][j]);
    int ok = (r == c);
    for (int i = 0; ok && i < r; i++)
        for (int j = 0; ok && j < c; j++)
            if (m[i][j] != (i == j))
                ok = 0;
    printf(ok ? "identity\\n" : "not identity\\n");
    return 0;
}`,
      tests: [{ stdin: '3 3\n1 0 0\n0 1 0\n0 0 1\n' }, { stdin: '2 2\n1 0\n1 1\n' }, { stdin: '1 2\n1 0\n' }, { stdin: '1 1\n1\n' },
        { stdin: '2 2\n1 0\n0 2\n', label: 'a diagonal value is not 1' }, { stdin: '3 3\n1 0 0\n0 1 0\n0 5 1\n', label: 'a non-zero below the diagonal, in the last row' }],
      hints: ['`(i == j)` is 1 on the diagonal and 0 elsewhere: exactly the value each element must have.'] }),
    practice({ id: 'pm-symmetric', level: 'medium', title: 'Is it symmetric?', uses: ['arrays-2d'],
      task: 'Read a matrix and print `symmetric` if it is square and equal to its transpose (`m[i][j] == m[j][i]` for all i, j); otherwise print `not symmetric`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, c, m[10][10];
    if (scanf("%d %d", &r, &c) != 2 || r < 1 || r > 10 || c < 1 || c > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            scanf("%d", &m[i][j]);
    int ok = (r == c);
    for (int i = 0; ok && i < r; i++)
        for (int j = i + 1; ok && j < c; j++)
            if (m[i][j] != m[j][i])
                ok = 0;
    printf(ok ? "symmetric\\n" : "not symmetric\\n");
    return 0;
}`,
      tests: [{ stdin: '3 3\n1 2 3\n2 5 6\n3 6 9\n' }, { stdin: '2 2\n1 2\n3 1\n' }, { stdin: '2 3\n1 2 3\n2 1 3\n' }, { stdin: '1 1\n7\n' },
        { stdin: '3 3\n1 2 3\n2 5 6\n3 7 9\n', label: 'only the last pair differs' }, { stdin: '4 4\n0 -1 2 3\n-1 0 4 5\n2 4 0 6\n3 5 6 0\n' }],
      hints: ['Only the part above the diagonal needs checking: start j at i + 1.'] }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'pm-multiply', level: 'hard', title: 'Matrix multiplication', uses: ['arrays-2d', 'nested-loops'],
      task: 'Read an r×n matrix A and an n2×c matrix B. If n differs from n2, print `cannot multiply`. Otherwise print the r×c product: element (i, j) is the sum over k of `A[i][k] * B[k][j]`.',
      solution: `#include <stdio.h>

int main(void)
{
    int r, n, n2, c;
    long a[10][10], b[10][10];
    if (scanf("%d %d", &r, &n) != 2 || r < 1 || r > 10 || n < 1 || n > 10)
        return 1;
    for (int i = 0; i < r; i++)
        for (int k = 0; k < n; k++)
            scanf("%ld", &a[i][k]);
    if (scanf("%d %d", &n2, &c) != 2 || n2 < 1 || n2 > 10 || c < 1 || c > 10)
        return 1;
    for (int k = 0; k < n2; k++)
        for (int j = 0; j < c; j++)
            scanf("%ld", &b[k][j]);
    if (n != n2) {
        printf("cannot multiply\\n");
        return 0;
    }
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            long sum = 0;
            for (int k = 0; k < n; k++)
                sum += a[i][k] * b[k][j];
            printf(j ? " %ld" : "%ld", sum);
        }
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '2 3\n1 2 3\n4 5 6\n3 2\n7 8\n9 10\n11 12\n' }, { stdin: '2 2\n1 0\n0 1\n2 2\n5 6\n7 8\n' }, { stdin: '2 2\n1 2\n3 4\n3 1\n1\n2\n3\n' }, { stdin: '1 3\n1 2 3\n3 1\n4\n5\n6\n', label: 'row times column' },
        { stdin: '3 1\n1\n2\n-3\n1 2\n4 5\n', label: 'column times row' }, { stdin: '1 2\n100000 100000\n2 1\n100000\n100000\n', label: 'a result larger than INT_MAX' }],
      hints: ['Three nested loops: i over rows of A, j over columns of B, k over the shared dimension.', 'Reset the sum for every (i, j).'] }),
  ],
};
