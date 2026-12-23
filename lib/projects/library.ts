import type { Block } from '../lessons';

/* Guided project 4: a library catalogue with borrowing and returning. Same layout as calculator.ts. */

const SOLUTION = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_BOOKS 50
#define TITLE_LEN 48                /* 47 characters + '\\0' */
#define AUTHOR_LEN 32               /* 31 characters + '\\0' */

enum status { AVAILABLE, BORROWED };

struct book {
    int id;
    int year;
    char author[AUTHOR_LEN];
    char title[TITLE_LEN];
    enum status status;
};

struct library {
    struct book items[MAX_BOOKS];
    int count;
};

/* Converts text to a whole number from min to max. Returns 1 on success, 0 otherwise. */
static int parse_int(const char *text, int min, int max, int *out)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < min || v > max)
        return 0;
    *out = (int)v;
    return 1;
}

/* Copies src into a buffer of size dst_size if it fits. Returns 1 on success, 0 if it is too long. */
static int copy_text(char *dst, size_t dst_size, const char *src)
{
    size_t len = strlen(src);
    if (len >= dst_size)
        return 0;
    memcpy(dst, src, len + 1);
    return 1;
}

static int find_index(const struct library *lib, int id)
{
    for (int i = 0; i < lib->count; i++)
        if (lib->items[i].id == id)
            return i;
    return -1;
}

static const char *status_name(enum status s)
{
    switch (s) {
    case AVAILABLE: return "available";
    case BORROWED:  return "borrowed";
    }
    return "?";
}

static void print_book(const struct book *b)
{
    printf("%4d  %-30s %-16s %4d  %s\\n", b->id, b->title, b->author, b->year, status_name(b->status));
}

/* add ID YEAR AUTHOR TITLE: the author is one word, the title is the rest of the line */
static void cmd_add(struct library *lib, const char *args)
{
    char idtext[16], yeartext[16], author[64];
    int pos = 0;
    struct book b;
    if (sscanf(args, "%15s %15s %63s %n", idtext, yeartext, author, &pos) != 3
        || pos == 0 || args[pos] == '\\0') {
        printf("error: usage: add ID YEAR AUTHOR TITLE\\n");
        return;
    }
    char title[256];
    copy_text(title, sizeof title, args + pos);      /* fits: args is part of a 256-byte line */
    size_t len = strlen(title);
    while (len > 0 && title[len - 1] == ' ')          /* remove trailing spaces */
        title[--len] = '\\0';

    if (!parse_int(idtext, 1, 9999, &b.id)) {
        printf("error: id must be a whole number from 1 to 9999\\n");
        return;
    }
    if (!parse_int(yeartext, 1, 2100, &b.year)) {
        printf("error: year must be a whole number from 1 to 2100\\n");
        return;
    }
    if (!copy_text(b.author, sizeof b.author, author)) {
        printf("error: author longer than %d characters\\n", AUTHOR_LEN - 1);
        return;
    }
    if (!copy_text(b.title, sizeof b.title, title)) {
        printf("error: title longer than %d characters\\n", TITLE_LEN - 1);
        return;
    }
    if (find_index(lib, b.id) >= 0) {
        printf("error: book %d already exists\\n", b.id);
        return;
    }
    if (lib->count == MAX_BOOKS) {
        printf("error: library is full (%d books)\\n", MAX_BOOKS);
        return;
    }
    b.status = AVAILABLE;
    lib->items[lib->count++] = b;
    printf("added %d: %s\\n", b.id, b.title);
}

static void cmd_list(const struct library *lib)
{
    if (lib->count == 0) {
        printf("no books\\n");
        return;
    }
    for (int i = 0; i < lib->count; i++)
        print_book(&lib->items[i]);
}

/* Prints every book whose title contains the rest of the line. */
static void cmd_find(const struct library *lib, const char *args)
{
    while (*args == ' ')
        args++;
    if (*args == '\\0') {
        printf("error: usage: find TEXT\\n");
        return;
    }
    int found = 0;
    for (int i = 0; i < lib->count; i++) {
        if (strstr(lib->items[i].title, args) != NULL) {
            print_book(&lib->items[i]);
            found++;
        }
    }
    if (found == 0)
        printf("no title contains '%s'\\n", args);
}

/* Reads one id for the command; returns the index of the book, or -1 after printing an error. */
static int book_for(const struct library *lib, const char *args, const char *cmd)
{
    char idtext[16], extra;
    int id;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_int(idtext, 1, 9999, &id)) {
        printf("error: usage: %s ID\\n", cmd);
        return -1;
    }
    int i = find_index(lib, id);
    if (i < 0)
        printf("error: no book with id %d\\n", id);
    return i;
}

static void cmd_borrow(struct library *lib, const char *args)
{
    int i = book_for(lib, args, "borrow");
    if (i < 0)
        return;
    struct book *b = &lib->items[i];
    if (b->status == BORROWED) {
        printf("error: book %d is already borrowed\\n", b->id);
        return;
    }
    b->status = BORROWED;
    printf("borrowed %d: %s\\n", b->id, b->title);
}

static void cmd_return(struct library *lib, const char *args)
{
    int i = book_for(lib, args, "return");
    if (i < 0)
        return;
    struct book *b = &lib->items[i];
    if (b->status == AVAILABLE) {
        printf("error: book %d is not borrowed\\n", b->id);
        return;
    }
    b->status = AVAILABLE;
    printf("returned %d: %s\\n", b->id, b->title);
}

static void cmd_delete(struct library *lib, const char *args)
{
    int i = book_for(lib, args, "delete");
    if (i < 0)
        return;
    int id = lib->items[i].id;
    if (lib->items[i].status == BORROWED) {
        printf("error: book %d is borrowed and cannot be deleted\\n", id);
        return;
    }
    for (int j = i; j < lib->count - 1; j++)
        lib->items[j] = lib->items[j + 1];
    lib->count--;
    printf("deleted %d\\n", id);
}

static void cmd_stats(const struct library *lib)
{
    int borrowed = 0;
    for (int i = 0; i < lib->count; i++)
        if (lib->items[i].status == BORROWED)
            borrowed++;
    printf("books: %d, available: %d, borrowed: %d\\n", lib->count, lib->count - borrowed, borrowed);
}

static int by_id(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    return (x->id > y->id) - (x->id < y->id);
}

static int by_title(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    int c = strcmp(x->title, y->title);
    return c != 0 ? c : by_id(a, b);
}

static int by_year(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    int c = (x->year > y->year) - (x->year < y->year);
    return c != 0 ? c : by_id(a, b);
}

static void cmd_sort(struct library *lib, const char *args)
{
    char key[16], extra;
    int (*compare)(const void *, const void *) = NULL;
    if (sscanf(args, "%15s %c", key, &extra) == 1) {
        if (strcmp(key, "id") == 0)
            compare = by_id;
        else if (strcmp(key, "title") == 0)
            compare = by_title;
        else if (strcmp(key, "year") == 0)
            compare = by_year;
    }
    if (compare == NULL) {
        printf("error: usage: sort id|title|year\\n");
        return;
    }
    qsort(lib->items, (size_t)lib->count, sizeof lib->items[0], compare);
    printf("sorted by %s\\n", key);
}

int main(void)
{
    static struct library lib;      /* static: starts empty (count 0) */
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
            cmd_add(&lib, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&lib);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&lib, args);
        else if (strcmp(cmd, "borrow") == 0)
            cmd_borrow(&lib, args);
        else if (strcmp(cmd, "return") == 0)
            cmd_return(&lib, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&lib, args);
        else if (strcmp(cmd, "stats") == 0)
            cmd_stats(&lib);
        else if (strcmp(cmd, "sort") == 0)
            cmd_sort(&lib, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

const STARTER = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_BOOKS 50
#define TITLE_LEN 48                /* 47 characters + '\\0' */
#define AUTHOR_LEN 32               /* 31 characters + '\\0' */

enum status { AVAILABLE, BORROWED };

struct book {
    int id;
    int year;
    char author[AUTHOR_LEN];
    char title[TITLE_LEN];
    enum status status;
};

struct library {
    struct book items[MAX_BOOKS];
    int count;
};

/* Converts text to a whole number from min to max. Returns 1 on success, 0 otherwise. */
static int parse_int(const char *text, int min, int max, int *out)
{
    char *end;
    long v = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || v < min || v > max)
        return 0;
    *out = (int)v;
    return 1;
}

/* Copies src into a buffer of size dst_size if it fits. Returns 1 on success, 0 if it is too long. */
static int copy_text(char *dst, size_t dst_size, const char *src)
{
    size_t len = strlen(src);
    if (len >= dst_size)
        return 0;
    memcpy(dst, src, len + 1);
    return 1;
}

static int find_index(const struct library *lib, int id)
{
    for (int i = 0; i < lib->count; i++)
        if (lib->items[i].id == id)
            return i;
    return -1;
}

static const char *status_name(enum status s)
{
    switch (s) {
    case AVAILABLE: return "available";
    case BORROWED:  return "borrowed";
    }
    return "?";
}

static void print_book(const struct book *b)
{
    printf("%4d  %-30s %-16s %4d  %s\\n", b->id, b->title, b->author, b->year, status_name(b->status));
}

/* add ID YEAR AUTHOR TITLE: the author is one word, the title is the rest of the line */
static void cmd_add(struct library *lib, const char *args)
{
    char idtext[16], yeartext[16], author[64];
    int pos = 0;
    struct book b;
    if (sscanf(args, "%15s %15s %63s %n", idtext, yeartext, author, &pos) != 3
        || pos == 0 || args[pos] == '\\0') {
        printf("error: usage: add ID YEAR AUTHOR TITLE\\n");
        return;
    }
    char title[256];
    copy_text(title, sizeof title, args + pos);      /* fits: args is part of a 256-byte line */
    size_t len = strlen(title);
    while (len > 0 && title[len - 1] == ' ')          /* remove trailing spaces */
        title[--len] = '\\0';

    if (!parse_int(idtext, 1, 9999, &b.id)) {
        printf("error: id must be a whole number from 1 to 9999\\n");
        return;
    }
    if (!parse_int(yeartext, 1, 2100, &b.year)) {
        printf("error: year must be a whole number from 1 to 2100\\n");
        return;
    }
    if (!copy_text(b.author, sizeof b.author, author)) {
        printf("error: author longer than %d characters\\n", AUTHOR_LEN - 1);
        return;
    }
    if (!copy_text(b.title, sizeof b.title, title)) {
        printf("error: title longer than %d characters\\n", TITLE_LEN - 1);
        return;
    }
    if (find_index(lib, b.id) >= 0) {
        printf("error: book %d already exists\\n", b.id);
        return;
    }
    if (lib->count == MAX_BOOKS) {
        printf("error: library is full (%d books)\\n", MAX_BOOKS);
        return;
    }
    b.status = AVAILABLE;
    lib->items[lib->count++] = b;
    printf("added %d: %s\\n", b.id, b.title);
}

static void cmd_list(const struct library *lib)
{
    if (lib->count == 0) {
        printf("no books\\n");
        return;
    }
    for (int i = 0; i < lib->count; i++)
        print_book(&lib->items[i]);
}

/* Prints every book whose title contains the rest of the line. */
static void cmd_find(const struct library *lib, const char *args)
{
    /* TODO: skip the spaces at the start of args; nothing left is a usage error.
       Print every book whose title contains the text (strstr), or "no title contains 'TEXT'" */
    (void)lib; (void)args;
}

/* Reads one id for the command; returns the index of the book, or -1 after printing an error. */
static int book_for(const struct library *lib, const char *args, const char *cmd)
{
    char idtext[16], extra;
    int id;
    if (sscanf(args, "%15s %c", idtext, &extra) != 1 || !parse_int(idtext, 1, 9999, &id)) {
        printf("error: usage: %s ID\\n", cmd);
        return -1;
    }
    int i = find_index(lib, id);
    if (i < 0)
        printf("error: no book with id %d\\n", id);
    return i;
}

static void cmd_borrow(struct library *lib, const char *args)
{
    /* TODO: like cmd_delete, use book_for; refuse a book that is already borrowed */
    (void)lib; (void)args;
}

static void cmd_return(struct library *lib, const char *args)
{
    /* TODO: refuse a book that is not borrowed */
    (void)lib; (void)args;
}

static void cmd_delete(struct library *lib, const char *args)
{
    int i = book_for(lib, args, "delete");
    if (i < 0)
        return;
    int id = lib->items[i].id;
    if (lib->items[i].status == BORROWED) {
        printf("error: book %d is borrowed and cannot be deleted\\n", id);
        return;
    }
    for (int j = i; j < lib->count - 1; j++)
        lib->items[j] = lib->items[j + 1];
    lib->count--;
    printf("deleted %d\\n", id);
}

static void cmd_stats(const struct library *lib)
{
    int borrowed = 0;
    for (int i = 0; i < lib->count; i++)
        if (lib->items[i].status == BORROWED)
            borrowed++;
    printf("books: %d, available: %d, borrowed: %d\\n", lib->count, lib->count - borrowed, borrowed);
}

static int by_id(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    return (x->id > y->id) - (x->id < y->id);
}

static int by_title(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    int c = strcmp(x->title, y->title);
    return c != 0 ? c : by_id(a, b);
}

static int by_year(const void *a, const void *b)
{
    const struct book *x = a, *y = b;
    int c = (x->year > y->year) - (x->year < y->year);
    return c != 0 ? c : by_id(a, b);
}

static void cmd_sort(struct library *lib, const char *args)
{
    char key[16], extra;
    int (*compare)(const void *, const void *) = NULL;
    if (sscanf(args, "%15s %c", key, &extra) == 1) {
        if (strcmp(key, "id") == 0)
            compare = by_id;
        else if (strcmp(key, "title") == 0)
            compare = by_title;
        else if (strcmp(key, "year") == 0)
            compare = by_year;
    }
    if (compare == NULL) {
        printf("error: usage: sort id|title|year\\n");
        return;
    }
    qsort(lib->items, (size_t)lib->count, sizeof lib->items[0], compare);
    printf("sorted by %s\\n", key);
}

int main(void)
{
    static struct library lib;      /* static: starts empty (count 0) */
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
            cmd_add(&lib, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&lib);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&lib, args);
        else if (strcmp(cmd, "borrow") == 0)
            cmd_borrow(&lib, args);
        else if (strcmp(cmd, "return") == 0)
            cmd_return(&lib, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&lib, args);
        else if (strcmp(cmd, "stats") == 0)
            cmd_stats(&lib);
        else if (strcmp(cmd, "sort") == 0)
            cmd_sort(&lib, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

/* 50 adds fill the library; the 51st is refused. */
const FULL = Array.from({ length: 51 }, (_, i) => `add ${i + 1} ${1950 + i} Author Book number ${i + 1}\n`).join('') + 'stats\n';

export const library: Block[] = [
  { t: 'h', slug: 'library', text: 'Project 4: Library record management', id: 'project-library' },
  { t: 'p', text: '**Problem statement.** Write a program that manages the books of a small library. Each book has an id, a title, an author, a year of publication and a state: available or borrowed. Commands read from standard input add books, list and search them, lend them out and take them back, delete them and sort the catalogue. The program refuses impossible operations, such as borrowing a book that is already out or deleting a borrowed book, with a one-line `error:` message, and carries on.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'A `struct book` holds an `int` id (1 to 9999, unique), an `int` year (1 to 2100), an author (up to 31 characters), a title (up to 47 characters) and the state as an `enum status { AVAILABLE, BORROWED }`. The library holds up to 50 books.',
    '`add ID YEAR AUTHOR TITLE`: the author is one word (write `Le_Guin` for a two-part name); the title is **the rest of the line** and may contain spaces. Trailing spaces are removed from the title.',
    '`borrow ID` and `return ID` change the state; borrowing a borrowed book, returning an available one, or using an unknown id is an error.',
    '`delete ID` removes an available book; a borrowed book cannot be deleted.',
    '`list` prints one row per book (`no books` if there are none); `find TEXT` prints the books whose title contains `TEXT` (the rest of the line); `stats` prints how many books are available and borrowed; `sort id|title|year` reorders the catalogue, with equal values ordered by id.',
    'Empty lines are ignored; `quit` or the end of input stops the program, which then prints `bye`.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Structures and arrays of structures: [[struct-basics]], [[struct-arrays]], [[structs-functions]], [[arrow-operator]].',
    'Naming states with an enumeration, and turning it into text with `switch`: [[enums]], [[switch-statement]].',
    'Reading lines and splitting them, including taking the rest of a line: [[line-input]], [[fn:sscanf]], [[input-validation]].',
    'Converting numbers with `strtol`: [[fn:strtol-strtod]].',
    'Searching in strings with `strstr` and comparing with `strcmp`: [[text-processing]], [[string-compare]].',
    'Sorting with `qsort` and a comparison function: [[fn:qsort]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`add 1 1813 Austen Pride and Prejudice`', '`added 1: Pride and Prejudice`'],
    ['`add 1 1937 Tolkien The Hobbit`', '`error: book 1 already exists`'],
    ['`add 2 1954 Tolkien`', '`error: usage: add ID YEAR AUTHOR TITLE` (no title)'],
    ['`add 2 3000 Tolkien The Hobbit`', '`error: year must be a whole number from 1 to 2100`'],
    ['`borrow 1`', '`borrowed 1: Pride and Prejudice`'],
    ['`borrow 1` again', '`error: book 1 is already borrowed`'],
    ['`delete 1` while borrowed', '`error: book 1 is borrowed and cannot be deleted`'],
    ['`return 1`', '`returned 1: Pride and Prejudice`'],
    ['`return 1` again', '`error: book 1 is not borrowed`'],
    ['`borrow 7` (unknown id)', '`error: no book with id 7`'],
    ['`stats`', '`books: 1, available: 1, borrowed: 0`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Define the data.** `enum status { AVAILABLE, BORROWED };` gives the two states names; a `struct book` has a member `enum status status`. `status_name` turns a state into text with a `switch`; because the `switch` has no `default`, gcc warns (`-Wswitch`) if a new state is added and not handled.',
    '**Take the rest of the line as the title.** `%n` stores how many characters `sscanf` has read so far, without reading anything. In `sscanf(args, "%15s %15s %63s %n", idtext, yeartext, author, &pos)` the space before `%n` also skips the blanks after the author, so `args + pos` is the start of the title. Set `pos` to 0 first: if the line ends before `%n` is reached, it is not stored, and `pos == 0` tells you that the title is missing.',
    '**Trim and check.** Remove trailing spaces from the title; then convert the id and the year with `strtol` (with a range check), and check the lengths of the author and the title before copying them with `copy_text`.',
    '**Find a book for a command.** `book_for(lib, args, "borrow")` reads exactly one id, prints the usage or `no book with id N` if needed, and returns the index or -1. `borrow`, `return` and `delete` all start with it, so the checks are written once.',
    '**Change the state.** `borrow` checks `b->status == BORROWED` first and refuses; otherwise it sets `b->status = BORROWED`. `return` is the mirror image.',
    '**Delete.** Refuse a borrowed book, then move the later books down one place.',
    '**Sort.** Choose the comparison function first and keep it in a pointer to a function, `int (*compare)(const void *, const void *)`, then call `qsort` once:',
  ] },
  { t: 'code', caption: 'Choosing the comparison function', code: `int (*compare)(const void *, const void *) = NULL;
if (strcmp(key, "id") == 0)
    compare = by_id;
else if (strcmp(key, "title") == 0)
    compare = by_title;
else if (strcmp(key, "year") == 0)
    compare = by_year;
if (compare != NULL)
    qsort(lib->items, (size_t)lib->count, sizeof lib->items[0], compare);` },
  { t: 'exercise', id: 'project-library-ex', solutionStdin: 'add 3 1949 Orwell Nineteen Eighty-Four\nadd 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien The Hobbit\nborrow 2\nborrow 2\ndelete 2\nreturn 1\nsort year\nlist\nstats\nquit\n', kind: 'complete', level: 'medium', title: 'Build the library program',
    task: 'Complete `cmd_find`, `cmd_borrow` and `cmd_return` so that every test passes; `cmd_delete` shows how to use `book_for`. The tests cover normal use, every error from the table, titles with extra spaces and a full library.',
    starter: STARTER,
    solution: SOLUTION,
    tests: [
      { label: 'normal use', stdin: 'add 3 1949 Orwell Nineteen Eighty-Four\nadd 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien The Hobbit   \nlist\nborrow 2\nborrow 1\nreturn 1\nstats\nfind and\nsort year\nlist\nsort title\nlist\nquit\n' },
      { label: 'borrowing and returning errors', stdin: 'add 1 1937 Tolkien The Hobbit\nborrow 7\nborrow 1\nborrow 1\ndelete 1\nreturn 1\nreturn 1\nreturn 7\nborrow\nborrow one\nborrow 1 2\ndelete 1\nlist\nstats\n' },
      { label: 'invalid add commands', stdin: 'add 1 1937 Tolkien The Hobbit\nadd 1 1954 Tolkien The Lord of the Rings\nadd 2 1954 Tolkien\nadd 2 1954 Tolkien   \nadd x 1954 Tolkien Title\nadd 2 3000 Tolkien Title\nadd 2 1954 Tolkien The Fellowship of the Ring, The Two Towers, The Return of the King\nfind Dune\nfind\nsort author\nlend 1\nlist\n' },
      { label: 'full library (capacity 50)', stdin: FULL },
      { label: 'reads commands until quit or end of input', stdin: '\n   \nlend 1\nquit\nlist\n' },
      { label: 'adds and lists books, the title is the rest of the line', stdin: 'list\nadd 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien    The   Hobbit   \nadd 9999 2100 Le_Guin A\nlist\n' },
      { label: 'rejects an add without a title', stdin: 'add\nadd 1\nadd 1 1937\nadd 1 1937 Tolkien\nadd 1 1937 Tolkien     \nlist\n' },
      { label: 'checks id, year, author and title', stdin: 'add 0 1937 Tolkien Title\nadd 10000 1937 Tolkien Title\nadd 5x 1937 Tolkien Title\nadd 1 0 Tolkien Title\nadd 1 2101 Tolkien Title\nadd 1 19x7 Tolkien Title\nadd 1 1937 AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA Title\nadd 1 1937 Tolkien TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT\nadd 1 1 AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT\nadd 1 1937 Tolkien Another\nlist\n' },
      { label: 'finds books by title', stdin: 'add 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien The Hobbit\nadd 3 1949 Orwell Animal Farm\nfind and\nfind   The Hob\nfind e\nfind And\nfind Dune\nfind   \n' },
      { label: 'borrows and returns a book', stdin: 'add 1 1937 Tolkien The Hobbit\nadd 2 1949 Orwell Animal Farm\nborrow 2\nlist\nreturn 2\nlist\n' },
      { label: 'refuses impossible loans', stdin: 'add 1 1937 Tolkien The Hobbit\nborrow 7\nreturn 7\nborrow 1\nborrow 1\nreturn 1\nreturn 1\nborrow\nreturn x\nborrow 1 2\nborrow 0\nlist\n' },
      { label: 'deletes an available book only', stdin: 'add 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien The Hobbit\nadd 3 1949 Orwell Animal Farm\nborrow 3\ndelete 3\ndelete 1\ndelete 1\ndelete\ndelete 2 3\nlist\nreturn 3\ndelete 3\ndelete 2\nlist\n' },
      { label: 'counts available and borrowed books', stdin: 'stats\nadd 1 1813 Austen Pride and Prejudice\nadd 2 1937 Tolkien The Hobbit\nadd 3 1949 Orwell Animal Farm\nstats\nborrow 1\nborrow 3\nstats\n' },
      { label: 'sorts by id, title and year', stdin: 'add 4 1949 Orwell Nineteen Eighty-Four\nadd 2 1937 Tolkien The Hobbit\nadd 3 1949 Orwell Animal Farm\nadd 1 1937 Someone The Hobbit\nsort title\nlist\nsort year\nlist\nsort id\nlist\nsort author\nsort\nsort id year\nlist\n' },
    ],
    milestones: [
      { title: 'Reads commands until quit or end of input', tests: [4] },
      { title: 'Adds and lists books, the title is the rest of the line', tests: [5] },
      { title: 'Rejects an add without a title', tests: [6] },
      { title: 'Checks id, year, author and title', tests: [7] },
      { title: 'Finds books by title', tests: [8] },
      { title: 'Borrows and returns a book', tests: [9] },
      { title: 'Refuses impossible loans', tests: [10] },
      { title: 'Deletes an available book only', tests: [11] },
      { title: 'Counts available and borrowed books', tests: [12] },
      { title: 'Sorts by id, title and year', tests: [13] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: [
      '`find` uses the whole rest of the line, so do not use `%s` (it stops at a space): skip the leading spaces with a loop and use the pointer that is left.',
      'Take a pointer to the book, `struct book *b = &lib->items[i];`, and work through it with `->`.',
    ] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['the 51st `add`', '`error: library is full (50 books)`', 'the count is checked before the book is stored ([[struct-arrays]])'],
    ['a title of more than 47 characters', '`error: title longer than 47 characters`; nothing is added', '`copy_text` refuses a string that does not fit ([[string-copy]])'],
    ['`add 2 1954 Tolkien` followed only by spaces', '`error: usage: add ID YEAR AUTHOR TITLE`', 'either `%n` is not reached (`pos` stays 0) or the title that is left is empty; both are checked'],
    ['`borrow 1 2`', '`error: usage: borrow ID`', '`sscanf` with `%15s %c` returns 2: there is an extra word'],
    ['`delete` of a borrowed book', 'refused; the book stays in the list', 'deleting it would lose track of a book that someone still has'],
    ['`find and`', 'finds `Pride and Prejudice` but not a title containing `And`', '`strstr` is case-sensitive ([[text-processing]])'],
    ['`sort author`', '`error: usage: sort id|title|year`; the order is unchanged', 'no comparison function was chosen, so `qsort` is not called'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Record who borrowed a book (`borrow ID MEMBER`) and add `loans MEMBER` to list their books.',
    'Add a due date to each loan and an `overdue DATE` command.',
    'Allow several copies of the same title, with a count of available copies instead of a single state.',
    'Make `find` case-insensitive, and let it search the author as well as the title.',
    'Save the catalogue to a file, as in Project 5.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
