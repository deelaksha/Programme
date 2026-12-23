import type { Lesson } from '../lessons';
import { practice } from '../practice';

/* Shared input convention for this module: one number n (the size of the pattern), 1..20 unless the task says otherwise. */

export const lesson: Lesson = {
  id: 'practice-patterns',
  group: 'Practice',
  title: 'Practice: patterns',
  icon: 'Repeat',
  color: '#e8590c',
  tagline: 'Fourteen programs that print star, number and letter patterns: triangles, pyramids, diamonds, Floyd\'s and Pascal\'s triangles.',
  minutes: 75,
  keyPoints: [
    'A pattern is a grid of characters: an outer loop prints one row per pass, inner loops print the characters of that row, and a `\\n` ends the row.',
    'Write down, for row i, how many spaces and how many stars it has (for a pyramid: n − i spaces, then 2i − 1 stars); the inner loops just count those.',
    'Hollow shapes print a `*` only on the border (first or last column, first or last row) and a space everywhere else.',
    'Print nothing after the last visible character of a row: trailing spaces are invisible but make the output differ.',
    'Separate numbers or letters with a space before every item except the first, as in `printf(j ? " %d" : "%d", v)`.',
  ],
  blocks: [
    { t: 'p', text: 'Each program reads one number n from standard input and prints a pattern of n rows (or as many as the task says), each row ending with a newline. Unless the task says otherwise, the rules are the same for all of them: if `scanf` cannot read a number, or n is outside 1..20, the program prints `invalid input` and returns 1. No row ends with a space: the checker compares the output exactly, so trailing spaces count as a difference. The example output in each task is written as a C string, so `\\n` marks the end of a row and every space shown is a real space. Write the program in the editor and press **Check**: it is compiled with gcc and run on every test input, and its output (and exit status) must match those of a reference solution exactly. Nested loops are explained in [[nested-loops]]; input checking in [[input-validation]].' },
    { t: 'note', tone: 'info', title: 'How these are checked', text: 'Every expected output on these pages was produced by compiling and running the reference solution with gcc (`npm run gen`); none is typed by hand. "Show solution" reveals the reference program.' },

    { t: 'h', slug: 'easy', text: 'Easy' },
    practice({ id: 'ppat-stars-up', level: 'easy', title: 'Increasing star triangle', uses: ['nested-loops', 'for-loop'],
      task: 'Read n (1..20) and print n rows: row i (counting from 1) has i stars `*` and nothing else. For n = 3 the output is `"*\\n**\\n***\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= i; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: 'x\n', label: 'not a number' }],
      hints: ['The outer loop runs i from 1 to n, once per row.', 'The inner loop prints i stars; after it, print `\\n` to end the row.'],
      explain: 'The outer loop picks the row; the inner loop runs i times, so row i gets i stars, and a newline closes each row.' }),
    practice({ id: 'ppat-stars-down', level: 'easy', title: 'Decreasing star triangle', uses: ['nested-loops'],
      task: 'Read n (1..20) and print n rows: the first row has n stars, each following row one star fewer, and the last row has one star. For n = 3 the output is `"***\\n**\\n*\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = n; i >= 1; i--) {
        for (int j = 1; j <= i; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '5\n', label: 'n = 5' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '21\n', label: 'n = 21 is out of range' }, { stdin: 'abc\n', label: 'not a number' }],
      hints: ['Let the outer loop count down: i from n to 1.', 'The inner loop is the same as for the increasing triangle: i stars, then a newline.'],
      explain: 'Counting the outer loop down from n to 1 makes the inner loop print n, n − 1, …, 1 stars.' }),
    practice({ id: 'ppat-number-triangle', level: 'easy', title: 'Number triangle (1, 1 2, 1 2 3)', uses: ['nested-loops', 'printf-output'],
      task: 'Read n (1..20) and print n rows: row i has the numbers 1 to i separated by single spaces. For n = 3 the output is `"1\\n1 2\\n1 2 3\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= i; j++)
            printf(j > 1 ? " %d" : "%d", j);
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '-3\n', label: 'negative n' }, { stdin: 'five\n', label: 'not a number' }],
      hints: ['The outer loop is the row number i; the inner loop prints j = 1 … i.', 'Print a space before every number except the first, so no row ends with a space.'],
      explain: 'The inner loop prints the column number j itself, so row i is 1 … i; the space goes before each number after the first, which keeps the row free of trailing spaces.' }),
    practice({ id: 'ppat-alphabet-triangle', level: 'easy', title: 'Alphabet triangle (A, A B, A B C)', uses: ['nested-loops', 'char-is-a-number'],
      task: 'Read n (1..26, one row per letter of the alphabet) and print n rows: row i has the first i capital letters separated by single spaces. If n is not a number or outside 1..26, print `invalid input` and return 1. For n = 3 the output is `"A\\nA B\\nA B C\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 26) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int j = 0; j < i; j++)
            printf(j > 0 ? " %c" : "%c", 'A' + j);
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '5\n', label: 'n = 5' }, { stdin: '26\n', label: 'maximum n = 26' }, { stdin: '27\n', label: 'n = 27 is out of range' }, { stdin: 'A\n', label: 'not a number' }],
      hints: ['Same loops as the number triangle; only the printed value changes.', 'A `char` is a number: `\'A\' + j` is the j-th letter after A, printed with `%c`.'],
      explain: 'The letters A to Z have consecutive codes, so `\'A\' + j` for j = 0 … i − 1 gives the first i letters; a space is printed before each letter but the first.' }),
    practice({ id: 'ppat-hollow-square', level: 'easy', title: 'Hollow square of stars', uses: ['nested-loops', 'logical-operators'],
      task: 'Read n (1..20) and print an n × n square whose border is `*` and whose inside is spaces. There is no space between characters, so each row is exactly n characters long. For n = 4 the output is `"****\\n*  *\\n*  *\\n****\\n"` (the middle rows are a star, two spaces, a star).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++)
            putchar(i == 1 || i == n || j == 1 || j == n ? '*' : ' ');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '2\n', label: 'n = 2 (no inside)' }, { stdin: '5\n', label: 'n = 5' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: '?\n', label: 'not a number' }],
      hints: ['Two nested loops over rows i and columns j, both 1 … n.', 'A position is on the border when it is in the first or last row or the first or last column; print `*` there and a space elsewhere.'],
      explain: 'Every position of the n × n grid is visited; it gets a star when i or j is 1 or n and a space otherwise. The last column is always a star, so no row ends with a space.' }),

    { t: 'h', slug: 'medium', text: 'Medium' },
    practice({ id: 'ppat-right-triangle', level: 'medium', title: 'Right-aligned star triangle', uses: ['nested-loops'],
      task: 'Read n (1..20) and print n rows: row i has n − i spaces followed by i stars, so the stars line up on the right. Nothing follows the stars. For n = 3 the output is `"  *\\n **\\n***\\n"` (two spaces then one star, one space then two stars, three stars).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < n - i; s++)
            putchar(' ');
        for (int j = 0; j < i; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '25\n', label: 'n = 25 is out of range' }, { stdin: 'n\n', label: 'not a number' }],
      hints: ['One outer loop for the rows, and two inner loops one after the other: first the spaces, then the stars.', 'Row i needs n − i spaces and i stars; together that is always n characters.'],
      explain: 'Each row first prints n − i spaces, which push the i stars to the right edge; the row ends at its last star.' }),
    practice({ id: 'ppat-pyramid', level: 'medium', title: 'Full star pyramid', uses: ['nested-loops'],
      task: 'Read n (1..20) and print a centred pyramid of n rows: row i has n − i spaces followed by 2i − 1 stars, and nothing after the stars. For n = 3 the output is `"  *\\n ***\\n*****\\n"` (2 spaces + 1 star, 1 space + 3 stars, 5 stars).',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < n - i; s++)
            putchar(' ');
        for (int j = 0; j < 2 * i - 1; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: '-\n', label: 'not a number' }],
      hints: ['Make a table for n = 3: row 1 has 2 spaces and 1 star, row 2 has 1 and 3, row 3 has 0 and 5. Find the formula for each column.', 'Outer loop over rows; inside it, one loop prints n − i spaces and a second prints 2i − 1 stars.'],
      explain: 'Each row grows by one star on each side (2i − 1 stars) while the left margin shrinks by one (n − i spaces), which keeps the pyramid centred.' }),
    practice({ id: 'ppat-inverted-pyramid', level: 'medium', title: 'Inverted star pyramid', uses: ['nested-loops'],
      task: 'Read n (1..20) and print an upside-down pyramid of n rows: row i (from 1) has i − 1 spaces followed by 2(n − i) + 1 stars, and nothing after the stars. The first row has 2n − 1 stars and the last row one. For n = 3 the output is `"*****\\n ***\\n  *\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < i - 1; s++)
            putchar(' ');
        for (int j = 0; j < 2 * (n - i) + 1; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '21\n', label: 'n = 21 is out of range' }, { stdin: 'top\n', label: 'not a number' }],
      hints: ['It is the full pyramid printed bottom row first.', 'Either count the outer loop down from n to 1 and reuse the pyramid formulas, or keep i going up and use i − 1 spaces and 2(n − i) + 1 stars.'],
      explain: 'The margin grows by one space per row while the star count drops by two, so each row is the pyramid\'s row n − i + 1.' }),
    practice({ id: 'ppat-hollow-pyramid', level: 'medium', title: 'Hollow star pyramid', uses: ['nested-loops', 'logical-operators'],
      task: 'Read n (1..20) and print the outline of the full pyramid: row i has n − i spaces, then 2i − 1 positions in which only the first and the last are `*` and the others are spaces; the last row is all stars. Nothing follows the last star of a row. For n = 4 the output is `"   *\\n  * *\\n *   *\\n*******\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < n - i; s++)
            putchar(' ');
        int width = 2 * i - 1;
        for (int j = 1; j <= width; j++)
            putchar(j == 1 || j == width || i == n ? '*' : ' ');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '2\n', label: 'n = 2' }, { stdin: '5\n', label: 'n = 5' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: 'hi\n', label: 'not a number' }],
      hints: ['Start from the full pyramid: the same spaces, and a row of 2i − 1 positions.', 'Inside the row, print `*` at position 1, at position 2i − 1, and everywhere on the last row; print a space otherwise.'],
      explain: 'The loops are those of the full pyramid, but each position decides between `*` and a space: only the two edges and the bottom row are stars. The last position of every row is a star, so there are no trailing spaces.' }),
    practice({ id: 'ppat-floyd', level: 'medium', title: 'Floyd\'s triangle', uses: ['nested-loops', 'printf-output'],
      task: 'Read n (1..20) and print Floyd\'s triangle: row i has i numbers separated by single spaces, and the numbers count up from 1 continuing from row to row. For n = 4 the output is `"1\\n2 3\\n4 5 6\\n7 8 9 10\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    int k = 1;
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= i; j++) {
            printf(j > 1 ? " %d" : "%d", k);
            k++;
        }
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '5\n', label: 'n = 5' }, { stdin: '20\n', label: 'maximum n = 20 (ends at 210)' }, { stdin: '-1\n', label: 'negative n' }, { stdin: '#\n', label: 'not a number' }],
      hints: ['The row loops are those of the number triangle; only the printed value differs.', 'Keep a counter outside both loops, starting at 1, and increase it after every number you print.'],
      explain: 'A counter declared before the loops is never reset, so it keeps counting across rows; row i prints the next i values of it.' }),
    practice({ id: 'ppat-diamond', level: 'medium', title: 'Star diamond', uses: ['nested-loops'],
      task: 'Read n (1..20), the number of rows in the upper half, and print a diamond of 2n − 1 rows: rows 1 … n are the full pyramid (n − i spaces, then 2i − 1 stars), and below it rows n − 1 … 1 of the pyramid are printed again in reverse order. Nothing follows the stars. For n = 3 the output is `"  *\\n ***\\n*****\\n ***\\n  *\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < n - i; s++)
            putchar(' ');
        for (int j = 0; j < 2 * i - 1; j++)
            putchar('*');
        putchar('\\n');
    }
    for (int i = n - 1; i >= 1; i--) {
        for (int s = 0; s < n - i; s++)
            putchar(' ');
        for (int j = 0; j < 2 * i - 1; j++)
            putchar('*');
        putchar('\\n');
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: 'big\n', label: 'not a number' }],
      hints: ['Two outer loops: the first counts i up from 1 to n, the second counts i down from n − 1 to 1.', 'Both use the same inner loops: n − i spaces, then 2i − 1 stars. The widest row is printed only once.'],
      explain: 'The upper half is the pyramid; the lower half repeats the same row formula with i running back down from n − 1, so the middle row is not printed twice.' }),

    { t: 'h', slug: 'hard', text: 'Hard' },
    practice({ id: 'ppat-pascal', level: 'hard', title: 'Pascal\'s triangle (left-aligned)', uses: ['nested-loops', 'type:long-long'],
      task: 'Read n (1..20) and print the first n rows of Pascal\'s triangle, left-aligned: row r (counting from 0) has the r + 1 binomial coefficients C(r, 0) … C(r, r), separated by single spaces, with no spaces before the first number. Each number is the sum of the two above it. Compute each value from the previous one in the row, C(r, k + 1) = C(r, k) × (r − k) / (k + 1), in a `long long`, without factorials. For n = 5 the output is `"1\\n1 1\\n1 2 1\\n1 3 3 1\\n1 4 6 4 1\\n"`.',
      solution: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int r = 0; r < n; r++) {
        long long c = 1;
        for (int k = 0; k <= r; k++) {
            printf(k > 0 ? " %lld" : "%lld", c);
            c = c * (r - k) / (k + 1);
        }
        printf("\\n");
    }
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '2\n', label: 'n = 2' }, { stdin: '6\n', label: 'n = 6' }, { stdin: '20\n', label: 'maximum n = 20 (largest value 92378)' }, { stdin: '21\n', label: 'n = 21 is out of range' }, { stdin: 'pascal\n', label: 'not a number' }],
      hints: ['The outer loop runs over rows r = 0 … n − 1; the inner loop over positions k = 0 … r.', 'Every row starts with 1. After printing C(r, k), turn it into the next value with `c = c * (r - k) / (k + 1)`: multiply first, then divide, and the division is always exact.', 'Factorials overflow quickly (20! does not fit in an `int`); the step-by-step formula never needs numbers larger than the result times r.'],
      explain: 'Each row starts at C(r, 0) = 1 and each next coefficient is obtained by multiplying by (r − k) and dividing by (k + 1); multiplying first keeps the division exact. The `long long` leaves plenty of room for the largest value at n = 20 (92378).' }),
    practice({ id: 'ppat-hollow-diamond', level: 'hard', title: 'Hollow star diamond', uses: ['nested-loops', 'function-definition'],
      task: 'Read n (1..20), the number of rows in the upper half, and print the outline of the diamond from the medium section: 2n − 1 rows, where a row with i stars in the full diamond (2i − 1 positions after n − i spaces) shows only the first and last of those positions as `*` and spaces between them. Nothing follows the last star of a row. For n = 3 the output is `"  *\\n * *\\n*   *\\n * *\\n  *\\n"` (the middle row is a star, three spaces, a star).',
      solution: `#include <stdio.h>

static void row(int n, int i)
{
    for (int s = 0; s < n - i; s++)
        putchar(' ');
    int width = 2 * i - 1;
    for (int j = 1; j <= width; j++)
        putchar(j == 1 || j == width ? '*' : ' ');
    putchar('\\n');
}

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    for (int i = 1; i <= n; i++)
        row(n, i);
    for (int i = n - 1; i >= 1; i--)
        row(n, i);
    return 0;
}`,
      tests: [{ stdin: '1\n', label: 'n = 1' }, { stdin: '2\n', label: 'n = 2' }, { stdin: '4\n', label: 'n = 4' }, { stdin: '20\n', label: 'maximum n = 20' }, { stdin: '0\n', label: 'n = 0 is out of range' }, { stdin: 'd\n', label: 'not a number' }],
      hints: ['Start from the full diamond: two outer loops (up to n, then back down) with the same row formula.', 'Within a row of 2i − 1 positions, print `*` only at position 1 and position 2i − 1.', 'Both halves print the same kind of row, so a function `row(n, i)` avoids writing the inner loops twice.'],
      explain: 'A helper prints one row of the outline: n − i spaces, then a star at the two ends of the 2i − 1 positions. `main` calls it for i = 1 … n and back down for i = n − 1 … 1.' }),
    practice({ id: 'ppat-chooser', level: 'hard', title: 'Pattern chooser (letter and size)', uses: ['switch-statement', 'function-definition', 'scanf-input'],
      task: 'Read a letter and a number n, for example `P 4`, and print the chosen pattern of size n: `T` the increasing star triangle (row i has i stars), `P` the full pyramid (n − i spaces, 2i − 1 stars), `D` the diamond with n rows in the upper half, `S` the hollow n × n square. If the letter and the number cannot both be read, or n is outside 1..20, print `invalid input` and return 1. If the letter is not one of `T`, `P`, `D`, `S` (capital letters only), print `unknown pattern` and return 1. No row has trailing spaces. For input `P 2` the output is `" *\\n***\\n"`.',
      solution: `#include <stdio.h>

static void repeat(char c, int count)
{
    for (int k = 0; k < count; k++)
        putchar(c);
}

static void pyramid_row(int n, int i)
{
    repeat(' ', n - i);
    repeat('*', 2 * i - 1);
    putchar('\\n');
}

int main(void)
{
    char letter;
    int n;
    if (scanf(" %c %d", &letter, &n) != 2 || n < 1 || n > 20) {
        printf("invalid input\\n");
        return 1;
    }
    switch (letter) {
    case 'T':
        for (int i = 1; i <= n; i++) {
            repeat('*', i);
            putchar('\\n');
        }
        break;
    case 'P':
        for (int i = 1; i <= n; i++)
            pyramid_row(n, i);
        break;
    case 'D':
        for (int i = 1; i <= n; i++)
            pyramid_row(n, i);
        for (int i = n - 1; i >= 1; i--)
            pyramid_row(n, i);
        break;
    case 'S':
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++)
                putchar(i == 1 || i == n || j == 1 || j == n ? '*' : ' ');
            putchar('\\n');
        }
        break;
    default:
        printf("unknown pattern\\n");
        return 1;
    }
    return 0;
}`,
      tests: [{ stdin: 'T 3\n', label: 'triangle, n = 3' }, { stdin: 'P 4\n', label: 'pyramid, n = 4' }, { stdin: 'D 1\n', label: 'diamond, n = 1' }, { stdin: 'S 20\n', label: 'square, maximum n = 20' }, { stdin: 'X 3\n', label: 'unknown letter' }, { stdin: 'P 0\n', label: 'n = 0 is out of range' }, { stdin: 'p 3\n', label: 'lower-case letter' }],
      hints: ['Read both values with `scanf(" %c %d", &letter, &n)` and check that it returns 2; the space before `%c` skips leading whitespace.', 'A `switch` on the letter selects the pattern; `default` handles unknown letters.', 'Small functions (print a character k times, print one pyramid row) keep each case short and let `P` and `D` share code.'],
      explain: 'After validating the input, a `switch` runs the loops of the chosen pattern. Helper functions print a run of repeated characters and one pyramid row, so the pyramid and the diamond reuse the same row code.' }),
  ],
};
