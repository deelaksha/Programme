import type { Block } from '../lessons';

/* Guided project 5: records saved to and loaded from a text file, with every file error checked. Same layout as calculator.ts. */

const SOLUTION = `#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_RECORDS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */

struct record {
    int id;
    char name[NAME_LEN];
    double score;
};

struct table {
    struct record items[MAX_RECORDS];
    int count;
};

static int parse_id(const char *text, int *id)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < 1 || v > 99999)
        return 0;
    *id = (int)v;
    return 1;
}

static int parse_score(const char *text, double *score)
{
    char *end;
    double v = strtod(text, &end);
    if (end == text || *end != '\\0' || !(v >= 0.0 && v <= 100.0))
        return 0;
    *score = v;
    return 1;
}

/* A name has 1 to 31 characters and no '|' (the field separator in the file) or space. */
static int valid_name(const char *s)
{
    size_t len = strlen(s);
    return len > 0 && len < NAME_LEN && strpbrk(s, "| ") == NULL;
}

static int find_index(const struct table *t, int id)
{
    for (int i = 0; i < t->count; i++)
        if (t->items[i].id == id)
            return i;
    return -1;
}

/* Adds a record after checking it. Returns NULL on success, or the reason it was refused. */
static const char *add_record(struct table *t, int id, const char *name, double score)
{
    if (!valid_name(name))
        return "invalid name";
    if (find_index(t, id) >= 0)
        return "duplicate id";
    if (t->count == MAX_RECORDS)
        return "table is full";
    struct record *r = &t->items[t->count++];
    r->id = id;
    memcpy(r->name, name, strlen(name) + 1);    /* fits: valid_name checked the length */
    r->score = score;
    return NULL;
}

static void cmd_add(struct table *t, const char *args)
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
    if (!parse_score(scoretext, &score)) {
        printf("error: score must be a number from 0 to 100\\n");
        return;
    }
    const char *why = add_record(t, id, name, score);
    if (why != NULL)
        printf("error: %s\\n", why);
    else
        printf("added %d\\n", id);
}

static void cmd_list(const struct table *t)
{
    if (t->count == 0) {
        printf("no records\\n");
        return;
    }
    for (int i = 0; i < t->count; i++)
        printf("%5d  %-20s %6.2f\\n", t->items[i].id, t->items[i].name, t->items[i].score);
}

static void cmd_delete(struct table *t, const char *args)
{
    char idtext[16], extra;
    int id;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_id(idtext, &id)) {
        printf("error: usage: delete ID\\n");
        return;
    }
    int i = find_index(t, id);
    if (i < 0) {
        printf("error: no record with id %d\\n", id);
        return;
    }
    for (int j = i; j < t->count - 1; j++)
        t->items[j] = t->items[j + 1];
    t->count--;
    printf("deleted %d\\n", id);
}

/* Reads the file name: exactly one word, shorter than size. Returns 1 on success. */
static int file_name(const char *args, const char *cmd, char *name, size_t size)
{
    char word[128], extra;
    if (sscanf(args, "%127s %c", word, &extra) != 1 || strlen(word) >= size) {
        printf("error: usage: %s FILE\\n", cmd);
        return 0;
    }
    memcpy(name, word, strlen(word) + 1);
    return 1;
}

/* Writes one record per line: id|name|score */
static void cmd_save(const struct table *t, const char *args)
{
    char path[64];
    if (!file_name(args, "save", path, sizeof path))
        return;
    FILE *f = fopen(path, "w");
    if (f == NULL) {
        printf("error: cannot open %s: %s\\n", path, strerror(errno));
        return;
    }
    int ok = 1;
    for (int i = 0; i < t->count && ok; i++) {
        const struct record *r = &t->items[i];
        if (fprintf(f, "%d|%s|%.2f\\n", r->id, r->name, r->score) < 0) {
            printf("error: cannot write %s: %s\\n", path, strerror(errno));
            ok = 0;
        }
    }
    if (fclose(f) != 0 && ok) {             /* fclose writes what is still buffered */
        printf("error: cannot write %s: %s\\n", path, strerror(errno));
        ok = 0;
    }
    if (ok)
        printf("saved %d record%s to %s\\n", t->count, t->count == 1 ? "" : "s", path);
}

/* Reads the whole file into a new table; the current records are replaced only if every line is valid. */
static void cmd_load(struct table *t, const char *args)
{
    char path[64];
    if (!file_name(args, "load", path, sizeof path))
        return;
    FILE *f = fopen(path, "r");
    if (f == NULL) {
        printf("error: cannot open %s: %s\\n", path, strerror(errno));
        return;
    }
    static struct table loaded;     /* static: kept off the stack, like the main table */
    loaded.count = 0;
    char line[128];
    int lineno = 0, ok = 1;
    while (ok && fgets(line, sizeof line, f) != NULL) {
        lineno++;
        size_t len = strcspn(line, "\\n");
        if (line[len] != '\\n' && !feof(f)) {
            printf("error: %s line %d: line too long\\n", path, lineno);
            ok = 0;
            break;
        }
        line[len] = '\\0';
        if (line[0] == '\\0')
            continue;                       /* skip empty lines */

        char idtext[16], name[64], scoretext[32], extra;
        int id;
        double score;
        if (sscanf(line, "%15[^|]|%63[^|]|%31s %c", idtext, name, scoretext, &extra) != 3
            || !parse_id(idtext, &id) || !parse_score(scoretext, &score)) {
            printf("error: %s line %d: expected id|name|score\\n", path, lineno);
            ok = 0;
            break;
        }
        const char *why = add_record(&loaded, id, name, score);
        if (why != NULL) {
            printf("error: %s line %d: %s\\n", path, lineno, why);
            ok = 0;
        }
    }
    if (ok && ferror(f)) {
        printf("error: cannot read %s: %s\\n", path, strerror(errno));
        ok = 0;
    }
    fclose(f);                              /* opened for reading: nothing can be lost here */
    if (!ok) {
        printf("load cancelled, records unchanged\\n");
        return;
    }
    *t = loaded;
    printf("loaded %d record%s from %s\\n", t->count, t->count == 1 ? "" : "s", path);
}

int main(void)
{
    static struct table table;      /* static: starts empty (count 0) */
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
            cmd_add(&table, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&table);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&table, args);
        else if (strcmp(cmd, "save") == 0)
            cmd_save(&table, args);
        else if (strcmp(cmd, "load") == 0)
            cmd_load(&table, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

const STARTER = `#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_RECORDS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */

struct record {
    int id;
    char name[NAME_LEN];
    double score;
};

struct table {
    struct record items[MAX_RECORDS];
    int count;
};

static int parse_id(const char *text, int *id)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < 1 || v > 99999)
        return 0;
    *id = (int)v;
    return 1;
}

static int parse_score(const char *text, double *score)
{
    char *end;
    double v = strtod(text, &end);
    if (end == text || *end != '\\0' || !(v >= 0.0 && v <= 100.0))
        return 0;
    *score = v;
    return 1;
}

/* A name has 1 to 31 characters and no '|' (the field separator in the file) or space. */
static int valid_name(const char *s)
{
    size_t len = strlen(s);
    return len > 0 && len < NAME_LEN && strpbrk(s, "| ") == NULL;
}

static int find_index(const struct table *t, int id)
{
    for (int i = 0; i < t->count; i++)
        if (t->items[i].id == id)
            return i;
    return -1;
}

/* Adds a record after checking it. Returns NULL on success, or the reason it was refused. */
static const char *add_record(struct table *t, int id, const char *name, double score)
{
    if (!valid_name(name))
        return "invalid name";
    if (find_index(t, id) >= 0)
        return "duplicate id";
    if (t->count == MAX_RECORDS)
        return "table is full";
    struct record *r = &t->items[t->count++];
    r->id = id;
    memcpy(r->name, name, strlen(name) + 1);    /* fits: valid_name checked the length */
    r->score = score;
    return NULL;
}

static void cmd_add(struct table *t, const char *args)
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
    if (!parse_score(scoretext, &score)) {
        printf("error: score must be a number from 0 to 100\\n");
        return;
    }
    const char *why = add_record(t, id, name, score);
    if (why != NULL)
        printf("error: %s\\n", why);
    else
        printf("added %d\\n", id);
}

static void cmd_list(const struct table *t)
{
    if (t->count == 0) {
        printf("no records\\n");
        return;
    }
    for (int i = 0; i < t->count; i++)
        printf("%5d  %-20s %6.2f\\n", t->items[i].id, t->items[i].name, t->items[i].score);
}

static void cmd_delete(struct table *t, const char *args)
{
    char idtext[16], extra;
    int id;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_id(idtext, &id)) {
        printf("error: usage: delete ID\\n");
        return;
    }
    int i = find_index(t, id);
    if (i < 0) {
        printf("error: no record with id %d\\n", id);
        return;
    }
    for (int j = i; j < t->count - 1; j++)
        t->items[j] = t->items[j + 1];
    t->count--;
    printf("deleted %d\\n", id);
}

/* Reads the file name: exactly one word, shorter than size. Returns 1 on success. */
static int file_name(const char *args, const char *cmd, char *name, size_t size)
{
    char word[128], extra;
    if (sscanf(args, "%127s %c", word, &extra) != 1 || strlen(word) >= size) {
        printf("error: usage: %s FILE\\n", cmd);
        return 0;
    }
    memcpy(name, word, strlen(word) + 1);
    return 1;
}

/* Writes one record per line: id|name|score */
static void cmd_save(const struct table *t, const char *args)
{
    char path[64];
    if (!file_name(args, "save", path, sizeof path))
        return;
    /* TODO: open the file for writing; if fopen fails, print
       "error: cannot open PATH: REASON" with strerror(errno) and return.
       Write each record as "%d|%s|%.2f\\n" and check every fprintf, then check fclose.
       On success print "saved N records to PATH" ("1 record" for one). */
    (void)t;
}

/* Reads the whole file into a new table; the current records are replaced only if every line is valid. */
static void cmd_load(struct table *t, const char *args)
{
    char path[64];
    if (!file_name(args, "load", path, sizeof path))
        return;
    /* TODO: open the file for reading (same error message as save).
       Read it line by line into a separate static table with add_record; stop at the first
       bad line with "error: PATH line N: ..." and print "load cancelled, records unchanged".
       Only if every line is valid, copy the new table over *t and print
       "loaded N records from PATH". */
    (void)t;
}

int main(void)
{
    static struct table table;      /* static: starts empty (count 0) */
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
            cmd_add(&table, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&table);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&table, args);
        else if (strcmp(cmd, "save") == 0)
            cmd_save(&table, args);
        else if (strcmp(cmd, "load") == 0)
            cmd_load(&table, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

export const recordFile: Block[] = [
  { t: 'h', slug: 'record-file', text: 'Project 5: File-based record storage', id: 'project-record-file' },
  { t: 'p', text: '**Problem statement.** Extend a record program (an id, a name and a score per record, as in Project 2) so that the records outlive the program: `save FILE` writes them to a text file in the working directory, and `load FILE` reads them back. Every file operation can fail (the file does not exist, the directory is not writable, the disk is full, the file contains rubbish), and each failure must produce a clear message instead of a crash or silently lost data. A load that fails part of the way through must leave the records in memory unchanged.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Commands: `add ID NAME SCORE`, `list`, `delete ID`, `save FILE`, `load FILE`, `quit`. Ids are 1 to 99999 and unique, scores 0 to 100, names one word of up to 31 characters without `|`. At most 50 records.',
    'File format: a text file with one record per line, the fields separated by `|`, for example `101|Ana|87.50`. The score is written with two decimal places, so `33.333` is saved, and loaded back, as `33.33`. Empty lines in the file are ignored.',
    '`save FILE` creates or overwrites the file and prints `saved N records to FILE`. The result of `fopen`, of every `fprintf` and of `fclose` is checked.',
    '`load FILE` replaces the records in memory with the records in the file, and prints `loaded N records from FILE`. Each line is checked exactly like an `add` command; at the first bad line it prints the file name, the line number and the reason, then `load cancelled, records unchanged`.',
    'Error messages include the reason given by the system, from `strerror(errno)`, as `perror` would, but they are written to standard output with `printf`, so that they appear in the same stream as the rest of the output.',
    'The file name is a single word of up to 63 characters. Empty lines of input are ignored; `quit` or the end of input stops the program, which then prints `bye`.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Opening and closing files, and the modes `"r"` and `"w"`: [[fopen-fclose]].',
    'Writing with `fprintf` and reading lines with `fgets` from a file: [[text-files]], [[fn:fprintf]].',
    'Detecting and reporting errors: [[file-errors]], [[errno-perror]].',
    'Structures and arrays of structures, passed by pointer: [[struct-arrays]], [[structs-functions]], [[arrow-operator]].',
    'Parsing a line with scan sets such as `%15[^|]`, and checking the result: [[fn:sscanf]], [[input-validation]].',
    'Converting numbers safely: [[fn:strtol-strtod]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`add 101 Ana 87.5`', '`added 101`'],
    ['`save class.txt`', '`saved 3 records to class.txt`, and the file contains `101|Ana|87.50` and so on'],
    ['`delete 101`', '`deleted 101`'],
    ['`load class.txt`', '`loaded 3 records from class.txt`: record 101 is back'],
    ['`load missing.txt`', '`error: cannot open missing.txt: No such file or directory`'],
    ['`save nodir/x.txt`', '`error: cannot open nodir/x.txt: No such file or directory`'],
    ['`save` (no file name)', '`error: usage: save FILE`'],
    ['`load bad.txt` whose line 2 is `102|Ben`', '`error: bad.txt line 2: expected id|name|score`, then `load cancelled, records unchanged`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc. Each test saves a file before loading it, so the output does not depend on files left by an earlier run. If the place where the program runs does not allow creating files, `save` reports `cannot open` with the reason.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Start from Project 2.** The record structure, the table, `parse_id`, `parse_score`, `add`, `list` and `delete` are the same ideas. Put the checks for one record into one function, `add_record`, that returns `NULL` on success or a short reason: both `add` and `load` use it, so a record read from a file is checked exactly like one typed in.',
    '**Save.** Open with `fopen(path, "w")`, which creates the file or empties an existing one. If it returns `NULL`, print the reason with `strerror(errno)` and stop. Write each record with `fprintf(f, "%d|%s|%.2f\\n", ...)`; a negative return value means an error.',
    '**Check `fclose` after writing.** Output to a file is buffered: much of it is written only when the buffer is flushed by `fclose`. On a full disk `fprintf` usually succeeds and `fclose` fails, so ignoring the result of `fclose` can lose data silently.',
    '**Load into a separate table.** Read the file with `fgets` into a second `static struct table`, so that a bad line in the middle leaves the real table untouched. Only when the whole file has been read without errors, copy it over the real table with one structure assignment: `*t = loaded;`.',
    '**Parse each line with scan sets.** `%15[^|]` reads up to 15 characters that are not `|`. `sscanf(line, "%15[^|]|%63[^|]|%31s %c", idtext, name, scoretext, &extra)` must return exactly 3; then convert and check the fields as for `add`.',
    '**Detect lines that are too long.** If the line read by `fgets` has no `\\n` and the end of the file has not been reached, the line did not fit in the buffer: report it instead of reading the rest as a new line.',
    '**Check for read errors.** `fgets` returns `NULL` both at the end of the file and on an error; after the loop, `ferror(f)` tells them apart.',
  ] },
  { t: 'code', caption: 'Saving: every step is checked', code: `FILE *f = fopen(path, "w");
if (f == NULL) {
    printf("error: cannot open %s: %s\\n", path, strerror(errno));
    return;
}
int ok = 1;
for (int i = 0; i < t->count && ok; i++)
    if (fprintf(f, "%d|%s|%.2f\\n", t->items[i].id, t->items[i].name, t->items[i].score) < 0) {
        printf("error: cannot write %s: %s\\n", path, strerror(errno));
        ok = 0;
    }
if (fclose(f) != 0 && ok) {     /* fclose writes what is still buffered */
    printf("error: cannot write %s: %s\\n", path, strerror(errno));
    ok = 0;
}` },
  { t: 'note', tone: 'info', title: 'Why not perror?', text: '`perror("open")` prints `open: No such file or directory` to standard error. That is the right place in a real tool, but here the messages must appear in the same output as everything else, so the program prints the same text, built with `strerror(errno)`, with `printf`. Call `strerror` straight after the failing function, before anything else can change `errno`.' },
  { t: 'exercise', id: 'project-record-file-ex', solutionStdin: 'add 101 Ana 87.5\nadd 102 Ben 92\nsave class.txt\ndelete 101\nlist\nload class.txt\nlist\nload missing.txt\nquit\n', kind: 'complete', level: 'hard', title: 'Save and load the records',
    task: 'Complete `cmd_save` and `cmd_load` so that every test passes. The record functions and the command loop are written. Each test saves a file and then loads it in the same run; one test loads a file that does not exist.',
    starter: STARTER,
    solution: SOLUTION,
    tests: [
      { label: 'save, change, load', stdin: 'add 101 Ana 87.5\nadd 102 Ben 92\nadd 103 Cara 78.25\nsave class.txt\ndelete 101\nadd 104 Dev 60\nlist\nload class.txt\nlist\nquit\n' },
      { label: 'missing file and bad commands', stdin: 'add 1 Ann 50\nload missing.txt\nsave nodir/x.txt\nsave\nsave a b\nload\nlist\n' },
      { label: 'empty table, one record, replacing', stdin: 'save empty.txt\nadd 1 Ann 33.333\nsave one.txt\nadd 2 Bob 40\nadd 3 Cy 45\nload one.txt\nlist\nload empty.txt\nlist\n' },
      { label: 'invalid records are refused', stdin: 'add 0 Ann 50\nadd 1 Ann 101\nadd 1 Ann|Lee 50\nadd 1 Ann 50\nadd 1 Bob 60\ndelete 9\nsave valid.txt\nload valid.txt\nlist\n' },
      { label: 'ignores empty lines and stops at quit', stdin: '\n   \nlist\nquit\nadd 1 Ann 50\nlist\n' },
      { label: 'adds, lists and deletes records', stdin: 'list\nadd 101 Ana 87.5\nadd 102 Ben 92\nadd 103 Cara 0\nlist\ndelete 102\nlist\ndelete 102\ndelete\ndelete abc\n' },
      { label: 'refuses invalid records', stdin: 'add 100000 Ann 50\nadd 1 Ann -1\nadd 1 Ann abc\nadd 1 Ann\nadd 1 Ann 50 extra\nadd 1 abcdefghijklmnopqrstuvwxyz123456 50\nadd 2 abcdefghijklmnopqrstuvwxyz12345 100\nadd 2 Bob 1\nfrobnicate\nlist\n' },
      { label: 'saves the records and reports the count', stdin: 'save none.txt\nadd 1 Ann 50\nsave one.txt\nadd 2 Bob 60\nsave two.txt\nsave two.txt\n' },
      { label: 'checks the file name argument', stdin: 'save\nload\nsave a b\nload a b\nsave ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff\nsave fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff\nload fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff\n' },
      { label: 'reports files that cannot be opened', stdin: 'add 1 Ann 50\nload missing.txt\nsave nodir/x.txt\nload nodir/x.txt\nlist\n' },
      { label: 'loads the records back, replacing those in memory', stdin: 'add 101 Ana 87.5\nadd 102 Ben 92\nsave class.txt\ndelete 101\nadd 104 Dev 60\nadd 105 Eve 70\nlist\nload class.txt\nlist\nadd 104 Dev 61\nload class.txt\nload class.txt\nlist\n' },
      { label: 'writes scores with two decimals', stdin: 'add 1 Ann 33.333\nadd 2 Bob 99.999\nadd 3 Cy 12.5e0\nsave s.txt\nload s.txt\nlist\n' },
      { label: 'a failed load keeps the records', stdin: 'add 1 Ann 50\nsave s.txt\nadd 2 Bob 60\nload .\nlist\nload s.txt\nlist\n' },
      { label: 'holds at most 50 records, also after a load', stdin: 'add 1 n1 1\nadd 2 n2 2\nadd 3 n3 3\nadd 4 n4 4\nadd 5 n5 5\nadd 6 n6 6\nadd 7 n7 7\nadd 8 n8 8\nadd 9 n9 9\nadd 10 n10 10\nadd 11 n11 11\nadd 12 n12 12\nadd 13 n13 13\nadd 14 n14 14\nadd 15 n15 15\nadd 16 n16 16\nadd 17 n17 17\nadd 18 n18 18\nadd 19 n19 19\nadd 20 n20 20\nadd 21 n21 21\nadd 22 n22 22\nadd 23 n23 23\nadd 24 n24 24\nadd 25 n25 25\nadd 26 n26 26\nadd 27 n27 27\nadd 28 n28 28\nadd 29 n29 29\nadd 30 n30 30\nadd 31 n31 31\nadd 32 n32 32\nadd 33 n33 33\nadd 34 n34 34\nadd 35 n35 35\nadd 36 n36 36\nadd 37 n37 37\nadd 38 n38 38\nadd 39 n39 39\nadd 40 n40 40\nadd 41 n41 41\nadd 42 n42 42\nadd 43 n43 43\nadd 44 n44 44\nadd 45 n45 45\nadd 46 n46 46\nadd 47 n47 47\nadd 48 n48 48\nadd 49 n49 49\nadd 50 n50 50\nadd 51 n51 51\nsave full.txt\ndelete 1\nload full.txt\nadd 51 n51 51\n' },
    ],
    milestones: [
      { title: 'Ignores empty lines and stops at quit', tests: [4] },
      { title: 'Adds, lists and deletes records', tests: [5] },
      { title: 'Refuses invalid records', tests: [6] },
      { title: 'Saves the records and reports the count', tests: [7] },
      { title: 'Checks the file name argument', tests: [8] },
      { title: 'Reports files that cannot be opened', tests: [9] },
      { title: 'Loads the records back, replacing those in memory', tests: [10] },
      { title: 'Writes scores with two decimals', tests: [11] },
      { title: 'A failed load keeps the records', tests: [12] },
      { title: 'Holds at most 50 records, also after a load', tests: [13] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: [
      '`strerror` and `errno` need `<string.h>` and `<errno.h>`.',
      'Use the variable `ok` for the save loop, so that after an error the loop stops but `fclose` is still called.',
      'In `cmd_load`, set `loaded.count = 0` before reading: a `static` variable keeps its value from the previous call.',
    ] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['`load missing.txt`', '`error: cannot open missing.txt: No such file or directory`', '`fopen` returns `NULL` and sets `errno` to `ENOENT` ([[file-errors]])'],
    ['`save` to a read-only file', '`error: cannot open class.txt: Permission denied`', '`fopen` with `"w"` needs write permission'],
    ['`save /dev/full` (Linux: a device that is always full)', '`error: cannot write /dev/full: No space left on device`', '`fopen` and `fprintf` succeed into the buffer; `fclose` fails when it writes the buffer out'],
    ['`load` of a file with a line `102|Ben`', '`error: FILE line 2: expected id|name|score`, then `load cancelled, records unchanged`', '`sscanf` returns 2, not 3; the records were read into a separate table, which is thrown away'],
    ['a file with the same id on two lines', '`error: FILE line 2: duplicate id`, load cancelled', '`add_record` applies the same checks as `add`'],
    ['a file line longer than 127 characters', '`error: FILE line N: line too long`, load cancelled', 'the line read by `fgets` has no `\\n` and the end of the file was not reached'],
    ['a file with 51 records', '`error: FILE line 51: table is full`, load cancelled', 'the table holds 50 records'],
    ['`load .` (a directory)', '`error: cannot read .: Is a directory`, load cancelled', 'on Linux `fopen` succeeds, but `fgets` fails; `ferror` reports it'],
    ['the last line of the file has no `\\n`', 'read normally', 'at the end of the file a missing `\\n` is expected ([[text-files]])'],
    ['`add 1 Ann|Lee 50`', '`error: invalid name`', 'a `|` in a name would break the file format, so it is refused'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Save safely: write to `FILE.tmp`, and only if every write and `fclose` succeeded, replace the old file with `rename`. A failure then never destroys the previous copy.',
    'Add a first line with a format version (`records v1`) and check it when loading.',
    'Allow `|` and spaces in names by escaping them, or by switching to a CSV format with quotes.',
    'Load automatically at start-up and save at `quit` if anything has changed.',
    'Store the records in a binary file with `fwrite` and `fread`, and compare the size and the effort.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
