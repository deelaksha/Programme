import type { Block } from '../lessons';

/* Guided project 1. Layout shared by every project page:
   statement · requirements · prerequisites · input and expected output · steps ·
   exercise (editable source + test cases + solution) · error scenarios · improvements · complete solution. */

const SOLUTION = `#include <stdio.h>
#include <string.h>

/* Applies one operation. Returns 0 on success, or a non-zero error code. */
static int apply(double a, char op, double b, double *result)
{
    switch (op) {
    case '+': *result = a + b; return 0;
    case '-': *result = a - b; return 0;
    case '*': *result = a * b; return 0;
    case '/':
        if (b == 0.0)
            return 2;              /* division by zero */
        *result = a / b;
        return 0;
    default:
        return 1;                  /* unknown operator */
    }
}

int main(void)
{
    char line[128];
    int lineno = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        line[strcspn(line, "\\n")] = '\\0';
        if (strcmp(line, "quit") == 0)
            break;
        if (line[0] == '\\0')
            continue;              /* ignore empty lines */

        double a, b, result;
        char op, extra;
        int n = sscanf(line, "%lf %c %lf %c", &a, &op, &b, &extra);
        if (n != 3) {
            printf("line %d: expected: number operator number\\n", lineno);
            continue;
        }
        int err = apply(a, op, b, &result);
        if (err == 1)
            printf("line %d: unknown operator '%c'\\n", lineno, op);
        else if (err == 2)
            printf("line %d: division by zero\\n", lineno);
        else
            printf("%g %c %g = %g\\n", a, op, b, result);
    }
    printf("bye\\n");
    return 0;
}`;

export const calculator: Block[] = [
  { t: 'h', slug: 'calculator', text: 'Project 1: A command-line calculator', id: 'project-calculator' },
  { t: 'p', text: '**Problem statement.** Write a calculator that reads one calculation per line from standard input, in the form `number operator number` (for example `12.5 * 4`), and prints the result. It must survive bad input: a malformed line, an unknown operator or a division by zero produces a message naming the line, and the calculator carries on with the next line. The word `quit` or the end of input stops it.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Operators `+`, `-`, `*`, `/` on `double` values; spaces around the operator are optional.',
    'Print each result as `a op b = result`, using `%g` so that `7` prints as `7` and `0.5` as `0.5`.',
    'Ignore empty lines. Stop at `quit` or at the end of input, then print `bye`.',
    'Report errors as `line N: message` and continue: wrong format, unknown operator, division by zero.',
    'Anything after the second number (such as `1 + 2 + 3`) is a format error.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Reading lines with `fgets` and removing the newline: [[line-input]].',
    'Parsing a line with `sscanf` and checking its return value: [[input-validation]].',
    'Choosing between operators with `switch`: [[switch-statement]].',
    'Returning a status code and passing the result through a pointer: [[pointer-params]].',
    'How `double` behaves, and why `%g` is convenient: [[fn:printf]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output line'], rows: [
    ['`2 + 3`', '`2 + 3 = 5`'],
    ['`7/2`', '`7 / 2 = 3.5`'],
    ['`1 / 0`', '`line N: division by zero`'],
    ['`5 % 3`', '`line N: unknown operator \'%\'`'],
    ['`hello`', '`line N: expected: number operator number`'],
    ['`quit`', '`bye`, and the program ends'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Read lines.** Loop with `while (fgets(line, sizeof line, stdin) != NULL)`, count the lines, and strip the newline with `line[strcspn(line, "\\n")] = \'\\0\'`.',
    '**Handle the special lines.** `strcmp(line, "quit") == 0` ends the loop; an empty line is skipped with `continue`.',
    '**Parse.** `sscanf(line, "%lf %c %lf %c", &a, &op, &b, &extra)` must return exactly 3: fewer means a malformed line, 4 means there was something extra after the second number. The space before `%c` skips blanks, so `7/2` and `7 / 2` both work.',
    '**Compute in a function.** `int apply(double a, char op, double b, double *result)` uses a `switch` on `op`, stores the result through the pointer and returns 0, or an error code: 1 for an unknown operator, 2 for division by zero. Keeping the calculation separate from input and output makes it easy to test and extend.',
    '**Report.** Print the result with `%g`, or the message for the error code, then continue with the next line.',
  ] },
  { t: 'exercise', id: 'project-calculator-ex', solutionStdin: '2 + 3\n7/2\n1 / 0\n5 % 3\nhello\nquit\n', kind: 'complete', level: 'medium', title: 'Build the calculator',
    task: 'Complete `apply` and the parsing in `main` so that every test passes. The test inputs include correct calculations, the error cases from the table, and the end of input without `quit`.',
    starter: `#include <stdio.h>
#include <string.h>

/* Applies one operation. Returns 0 on success, 1 for an unknown operator, 2 for division by zero. */
static int apply(double a, char op, double b, double *result)
{
    /* TODO: switch on op */
    (void)a; (void)op; (void)b; (void)result;
    return 1;
}

int main(void)
{
    char line[128];
    int lineno = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        line[strcspn(line, "\\n")] = '\\0';
        if (strcmp(line, "quit") == 0)
            break;
        if (line[0] == '\\0')
            continue;

        /* TODO: parse "number operator number" with sscanf, call apply, print the result or the error */
    }
    printf("bye\\n");
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'valid calculations', stdin: '2 + 3\n7/2\n-1.5 * 4\n10 - 12\nquit\n' },
      { label: 'error lines', stdin: '1 / 0\n5 % 3\nhello\n1 + 2 + 3\n\n8 / 4\n' },
      { label: 'stops at quit', stdin: '1 + 1\nquit\n2 + 2\n' },
      { label: 'empty input', stdin: '' },
      { label: 'ignores empty lines, stops at quit or end of input', stdin: '\n\n1 + 1\n\nquit\n2 + 2\n' },
      { label: 'line numbers count every line, empty ones included', stdin: '\n1 / 0\n\nhello\n\n\n5 % 3\n' },
      { label: 'spaces around the operator are optional', stdin: '7/2\n3*4\n  5   -   1  \n2+ 3\n8 /2\n' },
      { label: 'rejects malformed lines', stdin: 'hello\n5 +\n+ 5\n5\n1 + 2 + 3\n1 + 2 x\nabc + 1\n' },
      { label: 'adds and subtracts', stdin: '2 + 3\n10 - 12\n-1.5 + -2.5\n0.25 - 1\n' },
      { label: 'multiplies and divides', stdin: '6 * 7\n7 / 2\n-8 / 4\n1 / 3\n2.5 * -2\n' },
      { label: 'reports unknown operators', stdin: '5 % 3\n2 x 3\n2 ^ 3\n2 = 2\n' },
      { label: 'reports division by zero', stdin: '1 / 0\n0 / 0\n-3 / 0.0\n1 / 0.5\n0 * 0\n' },
      { label: 'prints results with %g', stdin: '7 + 0\n0.5 * 1\n1000000 * 10\n2.50 * 2\n1 / 8\n' },
    ],
    milestones: [
      { title: 'Reads lines until quit or end of input', tests: [4] },
      { title: 'Numbers every line in error messages', tests: [5] },
      { title: 'Parses with or without spaces', tests: [6] },
      { title: 'Rejects malformed lines', tests: [7] },
      { title: 'Adds and subtracts', tests: [8] },
      { title: 'Multiplies and divides', tests: [9] },
      { title: 'Reports unknown operators', tests: [10] },
      { title: 'Reports division by zero', tests: [11] },
      { title: 'Prints results with %g', tests: [12] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: ['`sscanf` returns how many conversions succeeded: only 3 is a valid line.', 'In `apply`, check `b == 0.0` before dividing.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['a line longer than 127 characters', '`fgets` returns it in pieces; each piece is treated as a line', 'the buffer has a fixed size; a real program would detect the missing `\\n` and skip the rest ([[line-input]])'],
    ['`1e400 * 1`', 'prints `inf * 1 = inf`', '`1e400` is too large for a `double`, so `sscanf` stores infinity; parsing with `strtod` would let the program detect `ERANGE` ([[fn:strtol-strtod]])'],
    ['a line of 200 digits followed by `+ 1`', 'the first 127 characters give a format error, the rest is read as the next line', 'see the first row'],
    ['`0 / 0`', 'reports division by zero', 'checked before dividing, so no NaN is produced'],
    ['input ends without `quit`', 'prints `bye` and exits normally', '`fgets` returns `NULL` at the end of input ([[eof]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Add `%` for integers and `^` for powers (`pow` from `<math.h>`, link with `-lm`).',
    'Keep the last result and accept `ans` as an operand.',
    'Evaluate whole expressions such as `2 + 3 * 4` with precedence: a recursive-descent parser, one function per precedence level.',
    'Detect overlong lines and report them instead of splitting them.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
