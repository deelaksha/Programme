import type { Block } from '../lessons';

/* Guided project 2: student records in an array of structures, driven by commands. Same layout as calculator.ts. */

const SOLUTION = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_STUDENTS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */

struct student {
    int id;
    char name[NAME_LEN];
    double score;
};

struct roster {
    struct student items[MAX_STUDENTS];
    int count;
};

/* Converts text to an id from 1 to 99999. Returns 1 on success, 0 if the text is not such a number. */
static int parse_id(const char *text, int *id)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < 1 || v > 99999)
        return 0;
    *id = (int)v;
    return 1;
}

/* Converts text to a score from 0 to 100. Returns 1 on success, 0 otherwise. */
static int parse_score(const char *text, double *score)
{
    char *end;
    double v = strtod(text, &end);
    if (end == text || *end != '\\0' || !(v >= 0.0 && v <= 100.0))
        return 0;
    *score = v;
    return 1;
}

/* Returns the index of the student with this id, or -1. */
static int find_index(const struct roster *r, int id)
{
    for (int i = 0; i < r->count; i++)
        if (r->items[i].id == id)
            return i;
    return -1;
}

static void print_student(const struct student *s)
{
    printf("%5d  %-20s %6.1f\\n", s->id, s->name, s->score);
}

static void cmd_add(struct roster *r, const char *args)
{
    char idtext[16], name[64], scoretext[32], extra;
    int id;
    double score;
    if (sscanf(args, "%15s %63s %31s %c", idtext, name, scoretext, &extra) != 3) {
        printf("error: usage: add ID NAME SCORE\\n");
        return;
    }
    if (!parse_id(idtext, &id)) {
        printf("error: id must be a whole number from 1 to 99999\\n");
        return;
    }
    if (strlen(name) >= NAME_LEN) {
        printf("error: name longer than %d characters\\n", NAME_LEN - 1);
        return;
    }
    if (!parse_score(scoretext, &score)) {
        printf("error: score must be a number from 0 to 100\\n");
        return;
    }
    if (find_index(r, id) >= 0) {
        printf("error: id %d already exists\\n", id);
        return;
    }
    if (r->count == MAX_STUDENTS) {
        printf("error: list is full (%d students)\\n", MAX_STUDENTS);
        return;
    }
    struct student *s = &r->items[r->count];
    s->id = id;
    memcpy(s->name, name, strlen(name) + 1);   /* fits, including the '\\0': the length was checked above */
    s->score = score;
    r->count++;
    printf("added %d\\n", id);
}

static void cmd_list(const struct roster *r)
{
    if (r->count == 0) {
        printf("no students\\n");
        return;
    }
    printf("   id  name                  score\\n");
    for (int i = 0; i < r->count; i++)
        print_student(&r->items[i]);
}

/* Reads exactly one id from args. Returns 1 on success; otherwise prints the usage and returns 0. */
static int one_id(const char *args, const char *usage, int *id)
{
    char idtext[16], extra;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_id(idtext, id)) {
        printf("error: usage: %s\\n", usage);
        return 0;
    }
    return 1;
}

static void cmd_find(const struct roster *r, const char *args)
{
    int id;
    if (!one_id(args, "find ID", &id))
        return;
    int i = find_index(r, id);
    if (i < 0)
        printf("error: no student with id %d\\n", id);
    else
        print_student(&r->items[i]);
}

static void cmd_delete(struct roster *r, const char *args)
{
    int id;
    if (!one_id(args, "delete ID", &id))
        return;
    int i = find_index(r, id);
    if (i < 0) {
        printf("error: no student with id %d\\n", id);
        return;
    }
    /* move the later students down one place to close the gap, keeping their order */
    for (int j = i; j < r->count - 1; j++)
        r->items[j] = r->items[j + 1];
    r->count--;
    printf("deleted %d\\n", id);
}

static void cmd_update(struct roster *r, const char *args)
{
    char idtext[16], scoretext[32], extra;
    int id;
    double score;
    if (sscanf(args, "%15s %31s %c", idtext, scoretext, &extra) != 2 || !parse_id(idtext, &id)) {
        printf("error: usage: update ID SCORE\\n");
        return;
    }
    if (!parse_score(scoretext, &score)) {
        printf("error: score must be a number from 0 to 100\\n");
        return;
    }
    int i = find_index(r, id);
    if (i < 0) {
        printf("error: no student with id %d\\n", id);
        return;
    }
    r->items[i].score = score;
    printf("updated %d\\n", id);
}

static void cmd_stats(const struct roster *r)
{
    if (r->count == 0) {
        printf("no students\\n");
        return;
    }
    const struct student *best = &r->items[0], *worst = &r->items[0];
    double sum = 0.0;
    for (int i = 0; i < r->count; i++) {
        const struct student *s = &r->items[i];
        sum += s->score;
        if (s->score > best->score)
            best = s;
        if (s->score < worst->score)
            worst = s;
    }
    printf("students: %d\\n", r->count);
    printf("average:  %.2f\\n", sum / r->count);
    printf("highest:  %.1f (%s)\\n", best->score, best->name);
    printf("lowest:   %.1f (%s)\\n", worst->score, worst->name);
}

/* Comparison functions for qsort: negative, zero or positive, like strcmp. */
static int by_id(const void *a, const void *b)
{
    const struct student *x = a, *y = b;
    return (x->id > y->id) - (x->id < y->id);
}

static int by_name(const void *a, const void *b)
{
    const struct student *x = a, *y = b;
    int c = strcmp(x->name, y->name);
    return c != 0 ? c : by_id(a, b);
}

static int by_score(const void *a, const void *b)   /* highest first */
{
    const struct student *x = a, *y = b;
    if (x->score != y->score)
        return x->score < y->score ? 1 : -1;
    return by_id(a, b);
}

static void cmd_sort(struct roster *r, const char *args)
{
    char key[16], extra;
    if (sscanf(args, "%15s %c", key, &extra) != 1) {
        printf("error: usage: sort id|name|score\\n");
        return;
    }
    if (strcmp(key, "id") == 0)
        qsort(r->items, (size_t)r->count, sizeof r->items[0], by_id);
    else if (strcmp(key, "name") == 0)
        qsort(r->items, (size_t)r->count, sizeof r->items[0], by_name);
    else if (strcmp(key, "score") == 0)
        qsort(r->items, (size_t)r->count, sizeof r->items[0], by_score);
    else {
        printf("error: usage: sort id|name|score\\n");
        return;
    }
    printf("sorted by %s\\n", key);
}

int main(void)
{
    static struct roster roster;    /* static: starts empty (count 0) */
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';

        char cmd[16];
        int pos = 0;
        if (sscanf(line, "%15s%n", cmd, &pos) != 1)
            continue;                       /* empty or blank line */
        const char *args = line + pos;

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "add") == 0)
            cmd_add(&roster, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&roster);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&roster, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&roster, args);
        else if (strcmp(cmd, "update") == 0)
            cmd_update(&roster, args);
        else if (strcmp(cmd, "stats") == 0)
            cmd_stats(&roster);
        else if (strcmp(cmd, "sort") == 0)
            cmd_sort(&roster, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

/* 50 adds fill the list; the 51st is refused. */
const FULL = Array.from({ length: 51 }, (_, i) => `add ${i + 1} S${i + 1} ${50 + (i % 10)}\n`).join('') + 'stats\n';

export const studentRecords: Block[] = [
  { t: 'h', slug: 'student-records', text: 'Project 2: Student record management', id: 'project-student-records' },
  { t: 'p', text: '**Problem statement.** Write a program that keeps a list of students in memory and is driven by commands read from standard input, one per line: `add 101 Ana 87.5` adds a student, `list` prints them all, `find`, `update` and `delete` work on one student by id, `stats` prints the average, highest and lowest score, and `sort` reorders the list. Every command is checked: a malformed command, a bad value or an unknown id produces a one-line `error:` message, and the program carries on with the next command.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Store each student as a `struct` with an `int` id, a name of up to 31 characters and a `double` score, in an array of fixed capacity 50 inside a second `struct` that also holds the count.',
    'The id is a whole number from 1 to 99999 and must be unique; the score is a number from 0 to 100. The name is one word without spaces (write `Ana_Silva` for a two-part name).',
    'Commands: `add ID NAME SCORE`, `list`, `find ID`, `update ID SCORE`, `delete ID`, `stats`, `sort id|name|score`, `quit`. Words are separated by spaces; extra words after a command are an error.',
    'Successful changes are confirmed (`added 101`, `updated 103`, `deleted 101`, `sorted by name`); every problem is reported on one line starting with `error:`.',
    '`list` prints a header and one row per student, with the score to one decimal place; `list` and `stats` on an empty list print `no students`.',
    '`sort score` puts the highest score first. Equal names or scores are ordered by id, so that the output is always the same.',
    'Empty lines are ignored. `quit` or the end of input stops the program, which then prints `bye`.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Defining a structure and accessing its members: [[struct-basics]], and an array of structures: [[struct-arrays]].',
    'Passing a structure to a function by pointer and using `->`: [[structs-functions]], [[arrow-operator]].',
    'Reading lines with `fgets` and splitting them with `sscanf`: [[line-input]], [[input-validation]].',
    'Converting text to numbers with a full check: [[fn:strtol-strtod]].',
    'Comparing strings: [[string-compare]]; copying them safely: [[string-copy]].',
    'Sorting an array with a comparison function: [[fn:qsort]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`add 101 Ana 87.5`', '`added 101`'],
    ['`add 101 Bob 50`', '`error: id 101 already exists`'],
    ['`add 104 Dev 120`', '`error: score must be a number from 0 to 100`'],
    ['`add 105 Eve`', '`error: usage: add ID NAME SCORE`'],
    ['`find 101`', 'the row `  101  Ana                    87.5`'],
    ['`find 999`', '`error: no student with id 999`'],
    ['`update 101 90`', '`updated 101`'],
    ['`stats`', '`students:`, `average:`, `highest:` and `lowest:` lines'],
    ['`sort age`', '`error: usage: sort id|name|score`'],
    ['`hello`', '`error: unknown command \'hello\'`'],
    ['`quit`', '`bye`, and the program ends'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Define the data.** `struct student { int id; char name[NAME_LEN]; double score; };` and `struct roster { struct student items[MAX_STUDENTS]; int count; };`. Declare the roster `static` in `main`, so that it starts with `count` 0 and does not take 2 KB of stack.',
    '**Read and split commands.** Read each line with `fgets` and remove the newline. `sscanf(line, "%15s%n", cmd, &pos)` reads the command word and stores in `pos` how many characters it used, so `line + pos` is the rest of the line: the arguments. If `sscanf` does not return 1 the line was blank. Call one function per command with `strcmp`.',
    '**Parse the arguments.** In `cmd_add`, `sscanf(args, "%15s %63s %31s %c", idtext, name, scoretext, &extra)` must return exactly 3, as in the calculator project: fewer means something is missing, 4 means there is something extra. Every `%s` has a width, so no word can overflow its buffer.',
    '**Convert and check the numbers.** `strtol` and `strtod` report where they stopped in `end`. The text is a valid number only if `end != text` (at least one digit) and `*end == \'\\0\'` (nothing after it); then check the range. Unlike `%d` in `sscanf`, this also rejects `12abc` and never overflows.',
    '**Check, then store.** Reject a name of 32 characters or more, a duplicate id (a loop in `find_index`) and a full array, in that order, before anything is changed. Only then copy into `r->items[r->count]` and increase the count. The length has been checked, so `memcpy(s->name, name, strlen(name) + 1)` copies the name and its `\'\\0\'` safely.',
    '**Delete by shifting.** To remove element `i`, copy each later element one place down (`items[j] = items[j + 1]`) and decrease the count. Structures can be assigned with `=` as a whole.',
    '**Statistics.** One loop adds up the scores and keeps pointers to the best and worst student so far.',
    '**Sort with `qsort`.** `qsort(array, count, sizeof array[0], compare)` sorts any array. You give it a comparison function that receives two `const void *` pointers to elements, converts them to `const struct student *`, and returns a negative number, 0 or a positive number, like `strcmp`:',
  ] },
  { t: 'code', caption: 'A comparison function for qsort: by name, then by id', code: `static int by_name(const void *a, const void *b)
{
    const struct student *x = a, *y = b;
    int c = strcmp(x->name, y->name);
    return c != 0 ? c : by_id(a, b);
}` },
  { t: 'p', text: '`(x->id > y->id) - (x->id < y->id)` gives -1, 0 or 1 without subtracting the two ids, which could overflow for large values. `qsort` does not keep equal elements in their original order, so each comparison falls back to the id: that makes the result the same on every system.' },
  { t: 'exercise', id: 'project-student-records-ex', solutionStdin: 'add 101 Ana 87.5\nadd 102 Ben 92\nadd 103 Cara 78.5\nadd 103 Dev 60\nlist\nstats\nsort score\nlist\nquit\n', kind: 'complete', level: 'medium', title: 'Build the student records program',
    task: 'Complete the functions marked TODO so that every test passes. Parsing of numbers, `list`, `find`, `update`, the command loop and `sort` by id are already written; use them as models. The tests cover normal use, every error message, an empty list and a full list.',
    starter: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_STUDENTS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */

struct student {
    int id;
    char name[NAME_LEN];
    double score;
};

struct roster {
    struct student items[MAX_STUDENTS];
    int count;
};

/* Converts text to an id from 1 to 99999. Returns 1 on success, 0 if the text is not such a number. */
static int parse_id(const char *text, int *id)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < 1 || v > 99999)
        return 0;
    *id = (int)v;
    return 1;
}

/* Converts text to a score from 0 to 100. Returns 1 on success, 0 otherwise. */
static int parse_score(const char *text, double *score)
{
    char *end;
    double v = strtod(text, &end);
    if (end == text || *end != '\\0' || !(v >= 0.0 && v <= 100.0))
        return 0;
    *score = v;
    return 1;
}

/* Returns the index of the student with this id, or -1. */
static int find_index(const struct roster *r, int id)
{
    /* TODO: loop over r->items[0 .. r->count - 1] */
    (void)r; (void)id;
    return -1;
}

static void print_student(const struct student *s)
{
    printf("%5d  %-20s %6.1f\\n", s->id, s->name, s->score);
}

static void cmd_add(struct roster *r, const char *args)
{
    char idtext[16], name[64], scoretext[32], extra;
    if (sscanf(args, "%15s %63s %31s %c", idtext, name, scoretext, &extra) != 3) {
        printf("error: usage: add ID NAME SCORE\\n");
        return;
    }
    /* TODO: check id, name length, score, duplicate id and capacity (in that order, with the
       messages from the tests), then store the student and print "added ID" */
    (void)r;
}

static void cmd_list(const struct roster *r)
{
    if (r->count == 0) {
        printf("no students\\n");
        return;
    }
    printf("   id  name                  score\\n");
    for (int i = 0; i < r->count; i++)
        print_student(&r->items[i]);
}

/* Reads exactly one id from args. Returns 1 on success; otherwise prints the usage and returns 0. */
static int one_id(const char *args, const char *usage, int *id)
{
    char idtext[16], extra;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_id(idtext, id)) {
        printf("error: usage: %s\\n", usage);
        return 0;
    }
    return 1;
}

static void cmd_find(const struct roster *r, const char *args)
{
    int id;
    if (!one_id(args, "find ID", &id))
        return;
    int i = find_index(r, id);
    if (i < 0)
        printf("error: no student with id %d\\n", id);
    else
        print_student(&r->items[i]);
}

static void cmd_delete(struct roster *r, const char *args)
{
    int id;
    if (!one_id(args, "delete ID", &id))
        return;
    /* TODO: move the later students down one place, decrease the count, print "deleted N" */
    (void)r;
}

static void cmd_update(struct roster *r, const char *args)
{
    char idtext[16], scoretext[32], extra;
    int id;
    double score;
    if (sscanf(args, "%15s %31s %c", idtext, scoretext, &extra) != 2 || !parse_id(idtext, &id)) {
        printf("error: usage: update ID SCORE\\n");
        return;
    }
    if (!parse_score(scoretext, &score)) {
        printf("error: score must be a number from 0 to 100\\n");
        return;
    }
    int i = find_index(r, id);
    if (i < 0) {
        printf("error: no student with id %d\\n", id);
        return;
    }
    r->items[i].score = score;
    printf("updated %d\\n", id);
}

static void cmd_stats(const struct roster *r)
{
    /* TODO: students, average, highest and lowest (see the expected output) */
    (void)r;
}

/* Comparison function for qsort: negative, zero or positive, like strcmp. */
static int by_id(const void *a, const void *b)
{
    const struct student *x = a, *y = b;
    return (x->id > y->id) - (x->id < y->id);
}

/* TODO: by_name and by_score (highest first); for equal values, fall back to by_id */

static void cmd_sort(struct roster *r, const char *args)
{
    char key[16], extra;
    if (sscanf(args, "%15s %c", key, &extra) != 1) {
        printf("error: usage: sort id|name|score\\n");
        return;
    }
    if (strcmp(key, "id") == 0)
        qsort(r->items, (size_t)r->count, sizeof r->items[0], by_id);
    /* TODO: "name" and "score" */
    else {
        printf("error: usage: sort id|name|score\\n");
        return;
    }
    printf("sorted by %s\\n", key);
}

int main(void)
{
    static struct roster roster;    /* static: starts empty (count 0) */
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';

        char cmd[16];
        int pos = 0;
        if (sscanf(line, "%15s%n", cmd, &pos) != 1)
            continue;                       /* empty or blank line */
        const char *args = line + pos;

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "add") == 0)
            cmd_add(&roster, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&roster);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&roster, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&roster, args);
        else if (strcmp(cmd, "update") == 0)
            cmd_update(&roster, args);
        else if (strcmp(cmd, "stats") == 0)
            cmd_stats(&roster);
        else if (strcmp(cmd, "sort") == 0)
            cmd_sort(&roster, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'normal use', stdin: 'add 101 Ana 87.5\nadd 102 Ben 92\nadd 103 Cara 78.5\nlist\nfind 102\nupdate 103 81\nstats\nsort name\nlist\nsort score\nlist\ndelete 101\nlist\nquit\n' },
      { label: 'invalid commands and values', stdin: 'add 101 Ana 87.5\nadd 101 Bob 50\nadd 0 Zoe 50\nadd 12abc Zoe 50\nadd 104 Dev 120\nadd 104 Dev -1\nadd 105 Eve\nadd 106 Fay 70 extra\nadd 107 Bartholomew_Montgomery_Wellington 60\nfind 999\nfind\ndelete 999\nupdate 999 50\nupdate 101 abc\nsort age\nhello\n\nlist\n' },
      { label: 'empty list', stdin: 'list\nstats\nsort name\nfind 1\n' },
      { label: 'full list (capacity 50)', stdin: FULL },
      { label: 'reads commands until quit or end of input', stdin: '\n   \nhello\nquit\nlist\n' },
      { label: 'adds and lists students', stdin: 'list\nadd 101 Ana 87.5\nadd 7 Ben 0\nadd 99999 Cara 100\nlist\n' },
      { label: 'rejects malformed add commands', stdin: 'add\nadd 105\nadd 105 Eve\nadd 106 Fay 70 extra\nlist\n' },
      { label: 'checks the id, name and score', stdin: 'add 0 Zoe 50\nadd 100000 Zoe 50\nadd 12abc Zoe 50\nadd -3 Zoe 50\nadd 1 Abcdefghijklmnopqrstuvwxyz123456 50\nadd 2 Abcdefghijklmnopqrstuvwxyz12345 50\nadd 3 Zoe 100.5\nadd 4 Zoe -0.1\nadd 5 Zoe nan\nadd 6 Zoe 7x\nadd 7 Zoe 1e2\nlist\n' },
      { label: 'rejects a duplicate id', stdin: 'add 101 Ana 50\nadd 101 Bob 120\nadd 101 Bob 60\nadd 102 Bob 60\nlist\n' },
      { label: 'finds and updates a student', stdin: 'add 101 Ana 50\nfind 101\nfind 102\nfind\nfind x\nfind 101 102\nupdate 101 75.5\nfind 101\nupdate 102 50\nupdate 101 101\nupdate 101\nupdate abc 50\nfind 101\n' },
      { label: 'deletes a student, keeping the order', stdin: 'add 1 A 10\nadd 2 B 20\nadd 3 C 30\nadd 4 D 40\ndelete 2\nlist\ndelete 2\ndelete\ndelete 4\ndelete 1\nlist\ndelete 3\nlist\n' },
      { label: 'prints statistics', stdin: 'stats\nadd 1 Ana 80\nstats\nadd 2 Ben 90\nadd 3 Cara 90\nadd 4 Dev 60\nadd 5 Eve 60\nstats\n' },
      { label: 'sorts by id, name and score', stdin: 'add 5 Cara 70\nadd 3 Ana 90\nadd 9 Ben 70\nadd 1 Ana 50\nsort name\nlist\nsort score\nlist\nsort id\nlist\nsort age\nsort\nsort id name\n' },
    ],
    milestones: [
      { title: 'Reads commands until quit or end of input', tests: [4] },
      { title: 'Adds and lists students', tests: [5] },
      { title: 'Rejects malformed add commands', tests: [6] },
      { title: 'Checks the id, name and score', tests: [7] },
      { title: 'Rejects a duplicate id', tests: [8] },
      { title: 'Finds and updates a student', tests: [9] },
      { title: 'Deletes a student, keeping the order', tests: [10] },
      { title: 'Prints statistics', tests: [11] },
      { title: 'Sorts by id, name and score', tests: [12] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: [
      'Use `const struct student *s = &r->items[i];` inside loops to keep the lines short.',
      'In `stats`, start `best` and `worst` at the first student and replace them only when a score is strictly higher or lower: ties keep the earlier student.',
      'For `by_score`, return 1 when `x->score < y->score`, so that higher scores come first.',
    ] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['the 51st `add`', '`error: list is full (50 students)`; the list is unchanged', 'the array has a fixed size, so the count is checked before writing ([[struct-arrays]])'],
    ['`add 12abc Zoe 50`', '`error: id must be a whole number from 1 to 99999`', '`strtol` stops at `a`, so `*end` is not `\'\\0\'` ([[fn:strtol-strtod]])'],
    ['`add 9999999999 Zoe 50`', 'the same id error', '`strtol` returns it as a `long` (or `LONG_MAX` if it does not fit) and the range check rejects it; with `%d` in `sscanf`, a value too large for an `int` would be undefined behaviour'],
    ['`add 5 Zoe 1e2`', 'accepted, score 100.0', '`strtod` reads the exponent form; it is a valid number in range'],
    ['`add 5 Zoe nan`', 'the score error', '`!(v >= 0.0 && v <= 100.0)` is true for NaN, because every comparison with NaN is false'],
    ['a name of 32 or more characters', '`error: name longer than 31 characters`', 'checked before copying, so the name buffer cannot overflow ([[string-copy]])'],
    ['`add 106 Fay 70 extra`', '`error: usage: add ID NAME SCORE`', '`sscanf` returns 4 because `%c` found the extra word'],
    ['a line longer than 255 characters', 'it is read in pieces, and each piece is treated as a command', 'the buffer has a fixed size ([[line-input]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Allow names with spaces: put the name last (`add 101 87.5 Ana Silva`) and take the rest of the line, as the library project does.',
    'Add `grade ID` that prints a letter grade, using a function that maps the score to `A` to `F`.',
    'Replace the fixed array with one that grows with `realloc`, so there is no capacity limit.',
    'Save the list to a file and load it again: that is Project 5.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
