import type { Block } from '../lessons';

/* Guided project 11: a robust record parser with a growing line buffer, a growing array and a simulated allocation failure. Same layout as vlan-manager.ts. */

const SOLUTION = `#include <ctype.h>
#include <errno.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHUNK 16          /* fgets reads at most 15 characters at a time: small on purpose */
#define NAME_MAX_LEN 31   /* longest accepted name */
#define TOP 10            /* how many records the ranking shows */

struct record {
    int id;
    char name[NAME_MAX_LEN + 1];
    double score;
};

/* ---- allocation with a simulated failure ---- */

static long alloc_count;  /* allocations made so far */
static long fail_at;      /* the allocation that fails (0: none) */

static void *xmalloc(size_t size)
{
    if (++alloc_count == fail_at)
        return NULL;
    return malloc(size);
}

static void *xrealloc(void *p, size_t size)
{
    if (++alloc_count == fail_at)
        return NULL;
    return realloc(p, size);
}

/* Doubles the capacity of the array p (elements of elsize bytes).
   Returns the new block, or NULL with p and *cap unchanged. */
static void *grow(void *p, size_t *cap, size_t elsize)
{
    size_t newcap = *cap == 0 ? 4 : *cap * 2;
    if (newcap > SIZE_MAX / elsize)
        return NULL;
    void *tmp = xrealloc(p, newcap * elsize);
    if (tmp != NULL)
        *cap = newcap;
    return tmp;
}

/* ---- input ---- */

/* Reads one whole line of any length into *buf (grown as needed), without the '\\n'.
   Returns 1 for a line, 0 at the end of input, -1 if memory ran out.
   *newline tells whether the line ended with '\\n' (the last line of a truncated file does not). */
static int read_line(char **buf, size_t *cap, int *newline)
{
    char chunk[CHUNK];
    size_t len = 0;
    while (fgets(chunk, sizeof chunk, stdin) != NULL) {
        size_t n = strlen(chunk);
        if (len + n + 1 > *cap) {
            size_t newcap = *cap == 0 ? CHUNK : *cap;
            while (newcap < len + n + 1)
                newcap *= 2;
            char *tmp = xrealloc(*buf, newcap);
            if (tmp == NULL)
                return -1;          /* *buf is still valid: the caller frees it */
            *buf = tmp;
            *cap = newcap;
        }
        memcpy(*buf + len, chunk, n + 1);
        len += n;
        if (chunk[n - 1] == '\\n') {
            (*buf)[len - 1] = '\\0';
            *newline = 1;
            return 1;
        }
    }
    if (len == 0)
        return 0;
    *newline = 0;
    return 1;
}

/* ---- validation ---- */

/* id: digits only, 1..99999 */
static int parse_id(const char *s, int *id)
{
    if (!isdigit((unsigned char)s[0]))
        return 0;
    char *end;
    errno = 0;
    long v = strtol(s, &end, 10);
    if (*end != '\\0' || errno == ERANGE || v < 1 || v > 99999)
        return 0;
    *id = (int)v;
    return 1;
}

/* score: a decimal number (optionally with an exponent), finite, 0..100 */
static int parse_score(const char *s, double *score)
{
    if (s[0] == '\\0' || strspn(s, "0123456789.eE+-") != strlen(s))
        return 0;                   /* refuses "nan", "inf", hex and spaces */
    char *end;
    errno = 0;
    double v = strtod(s, &end);
    if (end == s || *end != '\\0' || errno == ERANGE || !isfinite(v) || v < 0 || v > 100)
        return 0;
    *score = v;
    return 1;
}

/* Splits "id,name,score" in place and validates every field.
   Returns 1 if valid; otherwise writes the reason into why and returns 0. */
static int parse_record(char *line, struct record *r, char *why, size_t size)
{
    char *field[3];
    int n = 0;
    char *p = line;
    for (;;) {
        char *comma = strchr(p, ',');
        if (n < 3)
            field[n] = p;
        n++;
        if (comma == NULL)
            break;
        *comma = '\\0';
        p = comma + 1;
    }
    if (n != 3) {
        snprintf(why, size, "expected 3 fields, found %d", n);
        return 0;
    }
    if (!parse_id(field[0], &r->id)) {
        snprintf(why, size, "bad id '%.20s' (whole number 1..99999)", field[0]);
        return 0;
    }
    size_t len = strlen(field[1]);
    if (len == 0) {
        snprintf(why, size, "empty name");
        return 0;
    }
    if (len > NAME_MAX_LEN) {
        snprintf(why, size, "name longer than %d characters", NAME_MAX_LEN);
        return 0;
    }
    if (!parse_score(field[2], &r->score)) {
        snprintf(why, size, "bad score '%.20s' (number 0..100)", field[2]);
        return 0;
    }
    memcpy(r->name, field[1], len + 1);
    return 1;
}

static const struct record *find_linear(const struct record *a, size_t n, int id)
{
    for (size_t i = 0; i < n; i++)
        if (a[i].id == id)
            return &a[i];
    return NULL;
}

/* ---- sorting and searching ---- */

/* score descending; equal scores by id ascending */
static int cmp_score(const void *pa, const void *pb)
{
    const struct record *a = pa, *b = pb;
    if (a->score != b->score)
        return a->score < b->score ? 1 : -1;
    return (a->id > b->id) - (a->id < b->id);
}

static int cmp_id(const void *pa, const void *pb)
{
    const struct record *a = pa, *b = pb;
    return (a->id > b->id) - (a->id < b->id);
}

int main(int argc, char *argv[])
{
    if (argc == 2 && strncmp(argv[1], "fail-alloc=", 11) == 0) {
        char *end;
        fail_at = strtol(argv[1] + 11, &end, 10);
        if (*end != '\\0' || fail_at < 1) {
            printf("usage: %s [fail-alloc=N]\\n", argv[0]);
            return 2;
        }
    } else if (argc != 1) {
        printf("usage: %s [fail-alloc=N]\\n", argv[0]);
        return 2;
    }

    char *line = NULL;
    size_t linecap = 0;
    struct record *recs = NULL, *by_id = NULL;
    size_t n = 0, cap = 0;
    int *queries = NULL;
    size_t nq = 0, qcap = 0;
    int lineno = 0, rejected = 0, newline = 1, status = 0, got;
    char why[80];

    while ((got = read_line(&line, &linecap, &newline)) == 1) {
        lineno++;
        size_t len = strlen(line);
        if (len > 0 && line[len - 1] == '\\r')
            line[--len] = '\\0';                   /* accept Windows line ends */
        if (!newline)
            printf("line %d: no newline at end of input (processed anyway)\\n", lineno);
        if (len == 0)
            continue;                             /* blank line */
        if (line[0] == '?') {                     /* "?ID": search for ID after reading */
            int id;
            if (!parse_id(line + 1, &id)) {
                printf("line %d: bad query '%.20s'\\n", lineno, line);
                rejected++;
                continue;
            }
            if (nq == qcap) {
                void *tmp = grow(queries, &qcap, sizeof *queries);
                if (tmp == NULL)
                    goto out_of_memory;
                queries = tmp;
            }
            queries[nq++] = id;
            continue;
        }
        struct record r;
        if (!parse_record(line, &r, why, sizeof why)) {
            printf("line %d: %s\\n", lineno, why);
            rejected++;
            continue;
        }
        if (find_linear(recs, n, r.id) != NULL) {
            printf("line %d: duplicate id %d ignored (first one kept)\\n", lineno, r.id);
            rejected++;
            continue;
        }
        if (n == cap) {
            void *tmp = grow(recs, &cap, sizeof *recs);
            if (tmp == NULL)
                goto out_of_memory;
            recs = tmp;
        }
        recs[n++] = r;
    }
    if (got < 0)
        goto out_of_memory;

    printf("read %d lines: %zu records, %d rejected\\n", lineno, n, rejected);
    if (n == 0) {
        printf("no records\\n");
        goto done;
    }

    by_id = xmalloc(n * sizeof *by_id);
    if (by_id == NULL)
        goto out_of_memory;
    memcpy(by_id, recs, n * sizeof *recs);
    qsort(by_id, n, sizeof *by_id, cmp_id);
    qsort(recs, n, sizeof *recs, cmp_score);

    double sum = 0;
    for (size_t i = 0; i < n; i++)
        sum += recs[i].score;
    printf("summary: mean %.2f, min %.2f, max %.2f\\n", sum / (double)n, recs[n - 1].score, recs[0].score);

    printf("top %d by score:\\n", n < TOP ? (int)n : TOP);
    for (size_t i = 0; i < n && i < TOP; i++)
        printf("%3zu. %5d %-12s %6.2f\\n", i + 1, recs[i].id, recs[i].name, recs[i].score);

    for (size_t i = 0; i < nq; i++) {
        struct record key = { .id = queries[i] };
        const struct record *hit = bsearch(&key, by_id, n, sizeof *by_id, cmp_id);
        if (hit != NULL)
            printf("find %d: %s %.2f\\n", hit->id, hit->name, hit->score);
        else
            printf("find %d: not found\\n", queries[i]);
    }

    printf("saved:\\nid,name,score\\n");
    for (size_t i = 0; i < n; i++)
        printf("%d,%s,%.2f\\n", by_id[i].id, by_id[i].name, by_id[i].score);
    goto done;

out_of_memory:
    printf("out of memory (allocation %ld failed); everything freed, exiting\\n", alloc_count);
    status = 1;
done:
    free(by_id);
    free(queries);
    free(recs);
    free(line);
    return status;
}`;

const STARTER = `#include <ctype.h>
#include <errno.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHUNK 16          /* fgets reads at most 15 characters at a time: small on purpose */
#define NAME_MAX_LEN 31   /* longest accepted name */
#define TOP 10            /* how many records the ranking shows */

struct record {
    int id;
    char name[NAME_MAX_LEN + 1];
    double score;
};

/* ---- allocation with a simulated failure ---- */

static long alloc_count;  /* allocations made so far */
static long fail_at;      /* the allocation that fails (0: none) */

static void *xmalloc(size_t size)
{
    if (++alloc_count == fail_at)
        return NULL;
    return malloc(size);
}

static void *xrealloc(void *p, size_t size)
{
    if (++alloc_count == fail_at)
        return NULL;
    return realloc(p, size);
}

/* Doubles the capacity of the array p (elements of elsize bytes).
   Returns the new block, or NULL with p and *cap unchanged. */
static void *grow(void *p, size_t *cap, size_t elsize)
{
    /* TODO: new capacity = 4 if *cap is 0, else twice *cap; refuse a size that overflows
       (newcap > SIZE_MAX / elsize); call xrealloc into a temporary; update *cap only on success */
    (void)p; (void)cap; (void)elsize;
    (void)xrealloc;   /* delete: only silences "unused" until you call it */
    return NULL;
}

/* ---- input ---- */

/* Reads one whole line of any length into *buf (grown as needed), without the '\\n'.
   Returns 1 for a line, 0 at the end of input, -1 if memory ran out.
   *newline tells whether the line ended with '\\n' (the last line of a truncated file does not). */
static int read_line(char **buf, size_t *cap, int *newline)
{
    /* TODO: loop: fgets into a CHUNK-byte array; append the piece to *buf, growing it with
       xrealloc (safe pattern: keep the old pointer until the call succeeds); stop when the piece
       ends with '\\n' (remove it, *newline = 1); at the end of input return 0 if nothing was
       read, else the partial last line with *newline = 0 */
    (void)buf; (void)cap; (void)newline;
    return 0;
}

/* ---- validation ---- */

/* id: digits only, 1..99999 */
static int parse_id(const char *s, int *id)
{
    /* TODO: first character a digit; strtol with endptr (must reach '\\0'); errno ERANGE;
       range 1..99999 */
    (void)s; (void)id;
    return 0;
}

/* score: a decimal number (optionally with an exponent), finite, 0..100 */
static int parse_score(const char *s, double *score)
{
    /* TODO: only "0123456789.eE+-" characters; strtod with endptr; errno ERANGE;
       isfinite; range 0..100 */
    (void)s; (void)score;
    return 0;
}

/* Splits "id,name,score" in place and validates every field.
   Returns 1 if valid; otherwise writes the reason into why and returns 0. */
static int parse_record(char *line, struct record *r, char *why, size_t size)
{
    /* TODO: replace each ',' with '\\0' and count the fields (exactly 3);
       then check id, name (1..NAME_MAX_LEN characters) and score, writing the reasons
       used in the requirements into why */
    (void)line; (void)r;
    (void)parse_score; /* delete: only silences "unused" until you call it */
    snprintf(why, size, "parse_record not written yet");
    return 0;
}

static const struct record *find_linear(const struct record *a, size_t n, int id)
{
    for (size_t i = 0; i < n; i++)
        if (a[i].id == id)
            return &a[i];
    return NULL;
}

/* ---- sorting and searching ---- */

/* score descending; equal scores by id ascending */
static int cmp_score(const void *pa, const void *pb)
{
    /* TODO: higher score first; equal scores by id ascending */
    (void)pa; (void)pb;
    return 0;
}

static int cmp_id(const void *pa, const void *pb)
{
    /* TODO: id ascending, without subtracting (a - b can overflow in general) */
    (void)pa; (void)pb;
    return 0;
}

int main(int argc, char *argv[])
{
    if (argc == 2 && strncmp(argv[1], "fail-alloc=", 11) == 0) {
        char *end;
        fail_at = strtol(argv[1] + 11, &end, 10);
        if (*end != '\\0' || fail_at < 1) {
            printf("usage: %s [fail-alloc=N]\\n", argv[0]);
            return 2;
        }
    } else if (argc != 1) {
        printf("usage: %s [fail-alloc=N]\\n", argv[0]);
        return 2;
    }

    char *line = NULL;
    size_t linecap = 0;
    struct record *recs = NULL, *by_id = NULL;
    size_t n = 0, cap = 0;
    int *queries = NULL;
    size_t nq = 0, qcap = 0;
    int lineno = 0, rejected = 0, newline = 1, status = 0, got;
    char why[80];

    while ((got = read_line(&line, &linecap, &newline)) == 1) {
        lineno++;
        size_t len = strlen(line);
        if (len > 0 && line[len - 1] == '\\r')
            line[--len] = '\\0';                   /* accept Windows line ends */
        if (!newline)
            printf("line %d: no newline at end of input (processed anyway)\\n", lineno);
        if (len == 0)
            continue;                             /* blank line */
        if (line[0] == '?') {                     /* "?ID": search for ID after reading */
            int id;
            if (!parse_id(line + 1, &id)) {
                printf("line %d: bad query '%.20s'\\n", lineno, line);
                rejected++;
                continue;
            }
            if (nq == qcap) {
                void *tmp = grow(queries, &qcap, sizeof *queries);
                if (tmp == NULL)
                    goto out_of_memory;
                queries = tmp;
            }
            queries[nq++] = id;
            continue;
        }
        struct record r;
        if (!parse_record(line, &r, why, sizeof why)) {
            printf("line %d: %s\\n", lineno, why);
            rejected++;
            continue;
        }
        if (find_linear(recs, n, r.id) != NULL) {
            printf("line %d: duplicate id %d ignored (first one kept)\\n", lineno, r.id);
            rejected++;
            continue;
        }
        if (n == cap) {
            void *tmp = grow(recs, &cap, sizeof *recs);
            if (tmp == NULL)
                goto out_of_memory;
            recs = tmp;
        }
        recs[n++] = r;
    }
    if (got < 0)
        goto out_of_memory;

    printf("read %d lines: %zu records, %d rejected\\n", lineno, n, rejected);
    if (n == 0) {
        printf("no records\\n");
        goto done;
    }

    by_id = xmalloc(n * sizeof *by_id);
    if (by_id == NULL)
        goto out_of_memory;
    memcpy(by_id, recs, n * sizeof *recs);
    qsort(by_id, n, sizeof *by_id, cmp_id);
    qsort(recs, n, sizeof *recs, cmp_score);

    double sum = 0;
    for (size_t i = 0; i < n; i++)
        sum += recs[i].score;
    printf("summary: mean %.2f, min %.2f, max %.2f\\n", sum / (double)n, recs[n - 1].score, recs[0].score);

    printf("top %d by score:\\n", n < TOP ? (int)n : TOP);
    for (size_t i = 0; i < n && i < TOP; i++)
        printf("%3zu. %5d %-12s %6.2f\\n", i + 1, recs[i].id, recs[i].name, recs[i].score);

    for (size_t i = 0; i < nq; i++) {
        struct record key = { .id = queries[i] };
        const struct record *hit = bsearch(&key, by_id, n, sizeof *by_id, cmp_id);
        if (hit != NULL)
            printf("find %d: %s %.2f\\n", hit->id, hit->name, hit->score);
        else
            printf("find %d: not found\\n", queries[i]);
    }

    printf("saved:\\nid,name,score\\n");
    for (size_t i = 0; i < n; i++)
        printf("%d,%s,%.2f\\n", by_id[i].id, by_id[i].name, by_id[i].score);
    goto done;

out_of_memory:
    printf("out of memory (allocation %ld failed); everything freed, exiting\\n", alloc_count);
    status = 1;
done:
    free(by_id);
    free(queries);
    free(recs);
    free(line);
    return status;
}`;

const SAMPLE = '17,Ada,92.5\n3,Grace,88\n42,Linus,92.5\n5,Ken,70.25\n8,Dennis,99\n?42\n?7\n';

/* 200 records: id i, name n<i>, score (i * 37) % 101, so that several scores tie */
const MANY = Array.from({ length: 200 }, (_, k) => `${k + 1},n${k + 1},${((k + 1) * 37) % 101}`).join('\n') + '\n?150\n?201\n';

export const recordParser: Block[] = [
  { t: 'h', slug: 'record-parser', text: 'Project 11: A robust record parser', id: 'project-record-parser' },
  { t: 'p', text: '**Problem statement.** A program receives a file of records such as `17,Ada,92.5` (id, name, score), produced by some other tool and possibly damaged: a line may be far longer than you expected, a field may say `abc` or `101`, an id may appear twice, the last line may stop in the middle because the file was cut off, and on a busy machine `malloc` may fail. Write a parser that survives all of this: it reads every line whole whatever its length, checks every field, reports each bad line with its line number and carries on, stores the good records in an array that grows as needed, ranks them, answers searches by id, prints the cleaned file, and frees every byte it allocated, including when an allocation fails halfway.' },
  { t: 'p', text: 'Earlier projects such as [[project-record-file|Project 5]] used fixed arrays and a fixed line buffer. This one removes both limits, so it has to deal with the two things fixed sizes hide: memory that can run out, and memory that must be given back.' },
  { t: 'sub', text: 'What you build', id: 'record-parser-what' },
  { t: 'list', items: [
    'Input on stdin, one item per line: a record `ID,NAME,SCORE`, a search `?ID`, or a blank line (ignored). A `\\r` before the line end is removed, so files from Windows work too.',
    '**ID**: digits only, from 1 to 99999. **NAME**: 1 to 31 characters, any except a comma. **SCORE**: a decimal number (an exponent such as `1e2` is allowed) that is finite and from 0 to 100. A record has exactly three fields.',
    'Each bad line prints `line N: reason` and is skipped: `expected 3 fields, found K`, `bad id \'...\' (whole number 1..99999)`, `empty name`, `name longer than 31 characters`, `bad score \'...\' (number 0..100)`, `bad query \'...\'`. A second record with an id already seen prints `line N: duplicate id ID ignored (first one kept)`.',
    'Lines of any length are read whole, 15 characters at a time, into a buffer that grows. A last line without `\\n` (a truncated file) is still processed, after the note `line N: no newline at end of input (processed anyway)`.',
    'After the input: `read N lines: R records, B rejected`, then (if there are records) the mean, minimum and maximum score, the top 10 by score (equal scores by id), one `find` line per search in input order, and the cleaned file: a `id,name,score` header and every record sorted by id with two decimals. With no records it prints `no records`.',
    'The optional argument `fail-alloc=N` makes the Nth allocation fail, to test the error path. When any allocation fails the program prints `out of memory (allocation N failed); everything freed, exiting`, frees everything and exits with status 1. Otherwise the status is 0, even when lines were rejected.',
  ] },
  { t: 'sub', text: 'Concepts you need', id: 'record-parser-concepts' },
  { t: 'list', items: [
    'Reading lines with `fgets` and recognizing a partial line: [[line-input]], [[fn:fgets]].',
    'Growing a block with `realloc` without losing it when the call fails: [[calloc-realloc]], [[realloc-failure]], [[fn:realloc]]; checking that a size does not overflow: [[allocation-overflow]].',
    'Freeing every block on every path out of the program: [[malloc-free-usage]].',
    'Converting text to numbers with an end pointer and `errno`: [[fn:strtol-strtod]], [[errno-perror]].',
    'Sorting and binary search with comparison functions: [[qsort-bsearch-comparators]], [[fn:qsort]], [[fn:bsearch]].',
    'Reading `argv` and returning an exit status: [[command-line-args]], [[exit-status]].',
    'Finding leaks and memory errors with AddressSanitizer: [[sanitizers]].',
    'Keeping each function to one job: [[function-design]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`17,Ada,92.5`', 'accepted; saved as `17,Ada,92.50`'],
    ['`1x,Bob,50`', '`line N: bad id \'1x\' (whole number 1..99999)`'],
    ['`19,Dan,40,extra`', '`line N: expected 3 fields, found 4`'],
    ['`20,Eve,101`', '`line N: bad score \'101\' (number 0..100)`'],
    ['`21,,60`', '`line N: empty name`'],
    ['`17,Impostor,100` after `17,Ada,92.5`', '`line N: duplicate id 17 ignored (first one kept)`'],
    ['`?42` when record 42 is Linus with 92.5', '`find 42: Linus 92.50`'],
    ['any input, started with `fail-alloc=1`', '`out of memory (allocation 1 failed); everything freed, exiting`, status 1'],
  ] },
  { t: 'p', text: 'The exact output for every test below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step', id: 'record-parser-steps' },
  { t: 'list', items: [
    '**Count the allocations.** `xmalloc` and `xrealloc` add one to a counter and return `NULL` when it reaches the number given by `fail-alloc=N`; otherwise they call `malloc` and `realloc`. Every allocation in the program goes through them, so a test can make any one of them fail.',
    '**Read a whole line.** Call `fgets` with a 16-byte array. Append each piece to the line buffer, growing it when it is too small, until a piece ends with `\\n`. If the input ends first, return what you have as a last line without `\\n`; if nothing was read, report the end of input.',
    '**Grow safely.** Write `tmp = xrealloc(p, size)` and assign `p = tmp` only when `tmp` is not `NULL`: `realloc` that fails leaves the old block allocated, and `p = realloc(p, size)` would lose the only pointer to it.',
    '**Split and validate.** Replace each comma with `\\0` and count the fields. Check the id with `strtol` (the end pointer must reach the end of the field, `errno` must not be `ERANGE`), the name length, and the score with `strtod` (end pointer, `ERANGE`, `isfinite`, range). Reject the characters that `strtod` accepts but a score must not contain: spaces, `nan`, `inf`, hexadecimal.',
    '**Reject duplicates.** Before appending, look for the id among the records already stored; keep the first one.',
    '**Store records** in an array that starts empty and doubles its capacity (4, 8, 16, ...) whenever it is full. Searches `?ID` go into a second growing array of `int`.',
    '**Sort and search.** Copy the array, sort the copy by id with `qsort`, and sort the original by score (higher first, then by id). `bsearch` with the id comparator answers each search in the copy, and the copy, already in id order, is the cleaned file.',
    '**One way out.** Every failure jumps to one label that prints the message, and every path reaches the same four `free` calls. `free(NULL)` does nothing, so blocks that were never allocated need no special case.',
  ] },
  { t: 'code', caption: 'The safe realloc pattern used by grow', code: `void *tmp = xrealloc(p, newcap * elsize);
if (tmp == NULL)
    return NULL;        /* p is still valid and still owned by the caller */
*cap = newcap;
return tmp;` },
  { t: 'exercise', id: 'project-record-parser-ex', solutionStdin: SAMPLE, kind: 'complete', level: 'hard', title: 'Build the robust record parser',
    task: 'Complete `grow`, `read_line`, `parse_id`, `parse_score`, `parse_record`, `cmp_score` and `cmp_id`. The allocation wrappers, the duplicate search and `main` (the reading loop, the reports, sorting, searching, printing and the single cleanup path) are already written. The tests cover valid input, every kind of malformed line, lines longer than the 16-byte read chunk, a truncated last line, duplicates, empty input, 200 records, and allocation failures at three different points, chosen with the argument `fail-alloc=N`.',
    starter: STARTER,
    solution: SOLUTION,
    tests: [
      { label: 'a valid file with two searches', stdin: SAMPLE },
      { label: 'malformed lines are reported and skipped', stdin: '17,Ada,92.5\n1x,Bob,50\n18 Carl 40\n19,Dan,40,extra\n20,Eve,101\n21,,60\n22,Fay\n23,Gus,abc\n,Hal,10\n24,Ivy,77\n' },
      { label: 'lines longer than the read chunk', stdin: '100,Bartholomew,64.5\n101,Maximilianus Augustus,88.25\n102,' + 'x'.repeat(250) + ',50\n103,Al,1\n' },
      { label: 'a record cut off at the end of the file', stdin: '17,Ada,92.5\n3,Grace,88\n42,Lin' },
      { label: 'duplicate ids keep the first record', stdin: '17,Ada,92.5\n3,Grace,88\n17,Impostor,100\n3,Grace,88\n0017,Ada2,50\n' },
      { label: 'empty input', stdin: '' },
      { label: 'the first allocation fails', stdin: SAMPLE, args: 'fail-alloc=1' },
      { label: 'growing the record array fails', stdin: SAMPLE, args: 'fail-alloc=3' },
      { label: 'the sorted copy cannot be allocated', stdin: SAMPLE, args: 'fail-alloc=5' },
      { label: '200 records force several reallocs', stdin: MANY },
      { label: 'numeric edge cases', stdin: '99999,Max,100\n100000,Over,50\n0,Zero,50\n99999999999999999999,Huge,1\n-5,Neg,1\n+5,Plus,1\n 6,Space,1\n7,Exp,1e1\n8,Big,1e999\n9,NaN,nan\n10,Inf,inf\n11,Hex,0x10\n12,Below,-0.5\n13,Zero,0\n14,Dot,.5\n15,Trail,5.\n16,Twice,5.5.5\n' },
      { label: 'searches: found, missing and malformed', stdin: '?3\n17,Ada,92.5\n3,Grace,88\n?17\n?99\n?abc\n?0\n?\n' },
      { label: 'blank lines, Windows line ends and the name limit', stdin: '17,Ada,92.5\r\n\n\n3,Grace,88\r\n4,' + 'N'.repeat(31) + ',50\n5,' + 'N'.repeat(32) + ',50\n6,Ann Lee,61\n' },
      { label: 'a complete last line without a newline', stdin: '5,Ken,70\n8,Dennis,99' },
    ],
    milestones: [
      { title: 'Assembles lines longer than the 16-byte chunk', tests: [2] },
      { title: 'Processes a last line without a newline', tests: [3, 13] },
      { title: 'Validates ids and scores with strtol and strtod', tests: [10] },
      { title: 'Reports malformed lines and keeps going', tests: [1, 12] },
      { title: 'Rejects duplicate ids, keeping the first', tests: [4] },
      { title: 'Grows the array to hundreds of records', tests: [9] },
      { title: 'Ranks by score and finds ids with bsearch', tests: [11] },
      { title: 'Frees everything when an allocation fails', tests: [6, 7, 8] },
      { title: 'Everything together: valid and empty input', tests: [0, 5] },
    ],
    hints: [
      'In `read_line`, a piece that does not end with `\\n` means either "the line goes on" or "the input ended without a newline": the next `fgets` call tells you which.',
      'Reset `errno` to 0 before `strtol` and `strtod`: they set it on overflow but never clear it.',
      'A comparator must return a negative, zero or positive `int`. `(a > b) - (a < b)` does that without the overflow that `a - b` risks, and for doubles there is no subtraction that would be correct anyway.',
      'With `fail-alloc=3` and the sample input, the third allocation is the array growing from 4 to 8 records. Count yours: the line buffer, the first record array, its growth, the query array, the sorted copy.',
    ] },
  { t: 'sub', text: 'Error scenarios', id: 'record-parser-errors' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['a 250-character name', 'reads the whole line in pieces of 15 characters, then rejects the name as too long; the next line is read normally', 'the buffer grows until the `\\n` arrives, so a long line is never split into two "lines"'],
    ['the file ends in the middle of a record', 'prints the no-newline note, then reports the partial record (here `expected 3 fields, found 2`)', 'the partial last line is returned like any other line ([[line-input]])'],
    ['`99999999999999999999` as an id', 'rejected as a bad id', '`strtol` returns `LONG_MAX` and sets `errno` to `ERANGE` ([[fn:strtol-strtod]])'],
    ['`1e999`, `nan`, `inf` or `0x10` as a score', 'rejected as a bad score', '`1e999` overflows (`ERANGE`); the others contain characters a score may not have, although `strtod` itself would accept them'],
    ['the same id twice', 'the second is reported and ignored', 'the first record is kept, as the requirements say'],
    ['an allocation fails while reading, while growing, or after reading', 'prints which allocation failed, frees everything and exits with status 1', 'the safe `realloc` pattern keeps every block reachable, and all paths end at the same `free` calls ([[realloc-failure]])'],
  ] },
  { t: 'sub', text: 'Checking for leaks with AddressSanitizer', id: 'record-parser-asan' },
  { t: 'p', text: 'The tests compare output, so they cannot see a leak: a program that forgets `free(queries)` passes all of them. Build your program a second time with `gcc -std=c17 -Wall -Wextra -g -fsanitize=address,undefined parser.c -o parser -lm` and run every test input through it, including `./parser fail-alloc=1`, `fail-alloc=3` and `fail-alloc=5`. On Linux, AddressSanitizer reports any block still allocated at exit (its leak checker) and any read or write outside a block. A clean run prints nothing extra. The reference solution runs cleanly on every test input here. See [[sanitizers]].' },
  { t: 'sub', text: 'Reflection', id: 'record-parser-reflection' },
  { t: 'list', items: [
    'Which allocation numbers can fail for a given input? Count them for the sample input and check that each one produces the out-of-memory message and status 1, never a crash.',
    'Why does the line buffer survive from one line to the next instead of being freed after each line? What would change in the number of allocations?',
    '`strtod` accepts `nan`, `inf`, `0x10` and leading spaces. What other inputs from other programs could your validation accept by accident, and how would you find them?',
    'The duplicate check scans the whole array for every record, so 200 records cost about 20 000 comparisons. How would you make it faster for a million records?',
    'The program keeps going after a bad line but stops at the first failed allocation. When is each choice right?',
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Refuse lines longer than a limit (for example 4096 bytes) instead of growing without bound, so that one huge line cannot use all the memory.',
    'Find duplicates in O(n log n): sort the copy by id first and compare neighbours, keeping the one with the lower line number.',
    'Write the cleaned file with `fopen` to a temporary name and `rename` it, checking `fclose` ([[project-record-file|Project 5]]).',
    'Allocate each name separately with `malloc` so that names have no length limit, and free each one in the cleanup.',
    'Accept quoted names containing commas, as real CSV does.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
