import type { Lesson } from '../lessons';

export const lesson: Lesson = {
  id: 'files',
  group: 'Advanced C',
  title: 'File handling',
  icon: 'FolderOpen',
  color: '#087f5b',
  tagline: 'Opening, reading, writing and closing files; text and binary I/O; the file position; and handling errors properly.',
  minutes: 70,
  keyPoints: [
    '`FILE *f = fopen(name, mode)` opens a file and returns a stream, or `NULL` on failure (check it, and report with `perror`). `fclose(f)` flushes and closes it.',
    'Modes: `"r"` read, `"w"` write (creates or **empties**), `"a"` append; add `+` for both directions and `b` for binary.',
    'The same functions work on files and on the standard streams: `fprintf(f, …)`, `fscanf`, `fgets`, `fputs`, `fgetc`, `fputc`.',
    'Read until the read function reports failure: `while (fgets(line, sizeof line, f))`. `feof` only tells you *why* a read failed afterwards; `while (!feof(f))` processes the last line twice.',
    '`fread` and `fwrite` copy raw bytes: fast and exact, but the file format then depends on the platform\'s sizes, byte order and padding.',
    'Every stream has a **position**: `ftell` reports it, `fseek` and `rewind` move it. Reads and writes start at the position and advance it.',
  ],
  blocks: [
    { t: 'p', text: 'Variables disappear when a program ends. To keep data (settings, documents, logs, measurements) a program writes it to a **file**, and reads it back later. In C, a file is accessed through a **stream** of type `FILE *`, the same kind of object as `stdin`, `stdout` and `stderr` ([[standard-streams]]). Everything you know about `printf`, `scanf` and `fgets` carries over: each has a version that takes a `FILE *` ([[fn:fprintf]]).' },
    { t: 'note', tone: 'info', title: 'Files in this course', text: 'Most examples create the file they read, so they run anywhere. Some use `tmpfile()`, which creates an anonymous temporary file that is deleted automatically when it is closed. The recorded outputs come from running each program locally with gcc on Linux; an online runner may not allow programs to create files in its folder, in which case `fopen` returns `NULL` and the program reports it, as a correct program should.' },

    /* ───────────────────────── open / close ───────────────────────── */
    { t: 'h', slug: 'opening-and-closing-files', text: 'Opening and closing files', id: 'fopen-fclose' },
    { t: 'table', head: ['Mode', 'File must exist?', 'Existing contents', 'Position starts at'], rows: [
      ['`"r"`', 'yes', 'kept; read only', 'start'],
      ['`"w"`', 'no (created)', '**erased**', 'start'],
      ['`"a"`', 'no (created)', 'kept; every write goes to the end', 'end'],
      ['`"r+"`', 'yes', 'kept; read and write', 'start'],
      ['`"w+"`', 'no', 'erased; read and write', 'start'],
      ['`"a+"`', 'no', 'kept; read anywhere, write at the end', 'start (reading), end (writing)'],
      ['`"…x"` (C11)', 'must **not** exist', '—', 'with `w`: fails if the file exists, instead of erasing it'],
      ['`"rb"` `"wb"` `"ab"` `"rb+"` `"wb+"` `"ab+"`', 'as without `b`', 'as without `b`', 'binary versions (`"r+b"` is the same as `"rb+"`): no newline translation, which matters on Windows and changes nothing on Linux'],
    ] },
    { t: 'p', text: '`fopen` returns `NULL` when the file cannot be opened: it does not exist, permission is denied, the directory is missing. The reason is stored in `errno`; `perror("text")` prints `text: ` followed by the system\'s description, on `stderr`. Always check, then report and stop (or recover).' },
    { t: 'p', text: '`fclose` writes any buffered data and releases the stream. A program may have only a limited number of files open at once (often 1024), so long-running programs must close what they open. On normal exit all streams are closed automatically ([[fn:exit-atexit]]), but closing explicitly lets you check for write errors: `fclose` returns `EOF` if the final flush failed (for example, a full disk).' },
    { t: 'example', id: 'files-open-1', title: 'Write, then read back', explain: 'The first `fopen` creates `notes.txt` (or empties it), `fprintf` writes three lines, `fclose` flushes them. The second `fopen` reads the file line by line. The last `fopen` fails on purpose to show `perror`.',
      code: `#include <stdio.h>

int main(void)
{
    FILE *f = fopen("notes.txt", "w");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    for (int i = 1; i <= 3; i++)
        fprintf(f, "line %d: %d squared is %d\\n", i, i, i * i);
    if (fclose(f) == EOF) {
        perror("closing notes.txt");
        return 1;
    }

    f = fopen("notes.txt", "r");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    char line[64];
    while (fgets(line, sizeof line, f) != NULL)
        printf("read: %s", line);
    fclose(f);

    if (fopen("no/such/dir/file.txt", "r") == NULL)
        perror("no/such/dir/file.txt");
    return 0;
}` },

    /* ───────────────────────── text io ───────────────────────── */
    { t: 'h', slug: 'reading-and-writing-text', text: 'Reading and writing text', id: 'text-files' },
    { t: 'table', head: ['Unit', 'Read', 'Write'], rows: [
      ['character', '`fgetc(f)` (returns `int`, `EOF` at the end, [[eof]])', '`fputc(c, f)`'],
      ['line', '`fgets(buf, size, f)` ([[line-input]])', '`fputs(s, f)` (no newline added)'],
      ['formatted', '`fscanf(f, fmt, …)` (returns the count, or `EOF`)', '`fprintf(f, fmt, …)`'],
    ] },
    { t: 'sub', text: 'The right way to loop over a file' },
    { t: 'p', text: 'Loop on the **result of the read**: it fails exactly when there is nothing more to read. `feof(f)` becomes true only **after** a read has failed at the end, so `while (!feof(f)) { fgets(…); use(…); }` runs the body once more after the last line, using stale data. After the loop, `ferror(f)` distinguishes a read error from a normal end of file.' },
    { t: 'example', id: 'files-text-1', title: 'Totals from a data file', explain: 'The program writes a small CSV file, then reads it back with `fgets` + `sscanf`, skipping the header and any malformed line, and finally checks `ferror`.',
      code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL) {
        perror("tmpfile");
        return 1;
    }
    fputs("port,rx_bytes,tx_bytes\\n", f);
    fputs("eth0,120000,98000\\n", f);
    fputs("eth1,5300,4100\\n", f);
    fputs("garbage line\\n", f);
    fputs("eth2,770,12\\n", f);
    rewind(f);                          /* back to the start to read */

    char line[128], name[16];
    long rx, tx, total_rx = 0, total_tx = 0;
    int n = 0, lineno = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        lineno++;
        if (lineno == 1)
            continue;                   /* header */
        if (sscanf(line, "%15[^,],%ld,%ld", name, &rx, &tx) != 3) {
            fprintf(stderr, "line %d skipped\\n", lineno);
            continue;
        }
        printf("%-5s rx %7ld tx %7ld\\n", name, rx, tx);
        total_rx += rx;
        total_tx += tx;
        n++;
    }
    if (ferror(f))
        perror("reading");
    printf("%d ports, total rx %ld, tx %ld\\n", n, total_rx, total_tx);
    fclose(f);
    return 0;
}` },
    { t: 'exercise', id: 'files-ex-feof', kind: 'fix', title: 'The last line counts twice',
      task: 'The program copies standard input into a temporary file, then reads whole numbers back from the file and prints `sum S` and `numbers read: N`. It stops at the end of the file or at the first thing that is not a number. With `while (!feof(f))` the last number is counted twice (and an empty file counts one number). Fix the reading loop so that `10 20 30` gives `sum 60` and `numbers read: 3`.',
      starter: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    int ch;
    while ((ch = getchar()) != EOF)
        fputc(ch, f);
    rewind(f);
    int x = 0, sum = 0, count = 0;
    while (!feof(f)) {
        fscanf(f, "%d", &x);
        sum += x;
        count++;
    }
    printf("sum %d\\nnumbers read: %d\\n", sum, count);
    fclose(f);
    return 0;
}`,
      solution: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    int ch;
    while ((ch = getchar()) != EOF)
        fputc(ch, f);
    rewind(f);
    int x = 0, sum = 0, count = 0;
    while (fscanf(f, "%d", &x) == 1) {
        sum += x;
        count++;
    }
    printf("sum %d\\nnumbers read: %d\\n", sum, count);
    fclose(f);
    return 0;
}`,
      tests: [{ stdin: '10\n20\n30\n' }, { stdin: '', label: 'empty file' }, { stdin: '7', label: 'no newline at the end' }, { stdin: '  4   5\n\n6  \n', label: 'extra whitespace' }, { stdin: '1 2 x 3\n', label: 'stops at a non-number' }, { stdin: '-5 5\n', label: 'negative numbers' }],
      hints: ['After reading the last number, `feof` is still false until a read actually fails: the loop runs once more and `x` keeps its old value.', 'Use the return value of `fscanf` as the loop condition.'] },

    /* ───────────────────────── position ───────────────────────── */
    { t: 'h', slug: 'the-file-position', text: 'The file position: ftell, fseek and rewind', id: 'file-position' },
    { t: 'p', text: 'Each open stream remembers a **position**: the offset in bytes from the start of the file where the next read or write happens. Every read or write advances it by the number of bytes transferred. You can query and move it:' },
    { t: 'table', head: ['Call', 'Effect'], rows: [
      ['`ftell(f)`', 'current position as a `long` (or -1 on error)'],
      ['`fseek(f, off, SEEK_SET)`', 'move to `off` bytes from the start'],
      ['`fseek(f, off, SEEK_CUR)`', 'move `off` bytes from the current position (may be negative)'],
      ['`fseek(f, off, SEEK_END)`', 'move relative to the end: `fseek(f, 0, SEEK_END)` then `ftell` gives the size'],
      ['`rewind(f)`', 'back to the start, and clear the error and end-of-file indicators'],
    ] },
    { t: 'p', text: 'When a stream is open for both reading and writing, C requires an `fseek`, `fflush` or `rewind` between a write and a following read (and between a read and a following write, unless the read hit the end).' },
    { t: 'trace', id: 'files-trace-pos', title: 'A file laboratory: position, size, EOF and error state', watch: ['f ? (long)ftell(f) : -1L', 'f ? feof(f) : 0', 'f ? ferror(f) : 0'],
      explain: 'Recorded with gdb on the real program. The watched expressions are `ftell(f)` (the position), `feof(f)` and `ferror(f)`, evaluated after every line (-1 and 0 while `f` is `NULL`). `n` counts the bytes `fwrite` wrote, `got` the bytes `fread` read. Note that `feof` turns 1 only when a read **tries** to go past the end, and `rewind` clears it again. The output panel shows the file contents read back.',
      code: `#include <stdio.h>

int main(void)
{
    FILE *f = NULL;
    f = tmpfile();
    if (f == NULL)
        return 1;
    size_t n = fwrite("hello world", 1, 11, f);
    fseek(f, 6, SEEK_SET);
    int c = fgetc(f);
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    int past = fgetc(f);
    rewind(f);
    char buf[16] = "";
    size_t got = fread(buf, 1, sizeof buf - 1, f);
    printf("wrote %zu, char at 6: %c, size %ld, past end: %d\\n", n, c, size, past);
    printf("read back %zu bytes: \\"%s\\"\\n", got, buf);
    fclose(f); f = NULL;          /* one line, so the trace never shows a closed stream */
    return 0;
}` },

    /* ───────────────────────── binary ───────────────────────── */
    { t: 'h', slug: 'binary-files', text: 'Binary files: fread and fwrite', id: 'binary-files' },
    { t: 'p', text: '`fwrite(ptr, size, count, f)` copies `count` objects of `size` bytes from memory to the file, exactly as they are in memory; `fread(ptr, size, count, f)` copies them back. Both return the number of **complete objects** transferred, which is less than `count` at the end of the file or on error.' },
    { t: 'p', text: 'Binary I/O is fast and exact (a `double` written and read back is bit-identical, unlike printing it as text), but the bytes depend on the platform: the size of each type, the byte order ([[endianness]]) and structure padding ([[struct-padding]]). A file written on one machine may not read correctly on another. File formats meant to be exchanged (PNG, ZIP, network captures) define every field\'s size and byte order and are read field by field.' },
    { t: 'example', id: 'files-binary-1', title: 'Saving and loading an array of structures', explain: '`fwrite` writes the 3 records as raw bytes; the file size is 3 × `sizeof(struct reading)`, padding included. `fread` returns how many records it could read.',
      code: `#include <stdio.h>

struct reading {
    int sensor;
    double value;
};

int main(void)
{
    struct reading out[3] = { {1, 21.5}, {2, 19.25}, {3, -4.0} };
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    size_t written = fwrite(out, sizeof out[0], 3, f);
    long size = ftell(f);
    printf("wrote %zu records, %ld bytes (sizeof struct = %zu)\\n", written, size, sizeof out[0]);

    rewind(f);
    struct reading in[10];
    size_t got = fread(in, sizeof in[0], 10, f);
    printf("read %zu records\\n", got);
    for (size_t i = 0; i < got; i++)
        printf("sensor %d: %.2f\\n", in[i].sensor, in[i].value);
    fclose(f);
    return 0;
}` },

    /* ───────────────────────── errors ───────────────────────── */
    { t: 'h', slug: 'handling-file-errors', text: 'Handling file errors', id: 'file-errors' },
    { t: 'p', text: 'File operations fail for reasons the program cannot control: missing files, permissions, full disks, removed USB sticks. Robust programs check every call that can fail and report the reason:' },
    { t: 'table', head: ['Call', 'Failure looks like', 'Find out why'], rows: [
      ['`fopen`', '`NULL`', '`errno`, `perror`, `strerror(errno)`'],
      ['`fgets`, `fgetc`, `fscanf`', '`NULL` / `EOF`', '`feof(f)` (end) or `ferror(f)` (error)'],
      ['`fprintf`, `fputs`, `fputc`', 'negative / `EOF`', '`ferror(f)`, `errno`'],
      ['`fwrite`, `fread`', 'fewer objects than requested', '`ferror(f)`, `feof(f)`'],
      ['`fclose`', '`EOF`', 'the final write failed; the data may be lost'],
    ] },
    { t: 'example', id: 'files-errors-1', title: 'A copy program that reports every failure', stdin: 'first line\nsecond line\n',
      explain: 'Copies standard input to a file in chunks, then reports the byte count. Each failure produces a message on `stderr` and a non-zero exit status, which scripts can test ([[exit-status]]).',
      code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    const char *name = "copy.txt";
    FILE *out = fopen(name, "w");
    if (out == NULL) {
        fprintf(stderr, "cannot create %s: %s\\n", name, strerror(errno));
        return 1;
    }
    char buf[4096];
    size_t n, total = 0;
    while ((n = fread(buf, 1, sizeof buf, stdin)) > 0) {
        if (fwrite(buf, 1, n, out) != n) {
            perror("writing");
            fclose(out);
            return 1;
        }
        total += n;
    }
    if (ferror(stdin)) {
        perror("reading");
        fclose(out);
        return 1;
    }
    if (fclose(out) == EOF) {
        perror("closing");
        return 1;
    }
    printf("copied %zu bytes to %s\\n", total, name);
    return 0;
}` },

    /* ───────────────────────── practice ───────────────────────── */
    { t: 'h', slug: 'files-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'exercise', id: 'files-ex-grep', kind: 'write', title: 'A tiny grep',
      task: 'The program first copies standard input into a temporary file (this part is written). Complete it: read the temporary file line by line and print every line that contains the word given on the first input line, prefixed by its line number in the file, as `N: text`. The first input line itself is the search word and is not searched. Finish with `M matches`.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[64], line[256];
    if (fgets(word, sizeof word, stdin) == NULL)
        return 1;
    word[strcspn(word, "\\n")] = '\\0';
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL)
        fputs(line, f);
    rewind(f);
    /* TODO: search f, print matches and the count */
    fclose(f);
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[64], line[256];
    if (fgets(word, sizeof word, stdin) == NULL)
        return 1;
    word[strcspn(word, "\\n")] = '\\0';
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    while (fgets(line, sizeof line, stdin) != NULL)
        fputs(line, f);
    rewind(f);
    int n = 0, matches = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        n++;
        if (strstr(line, word) != NULL) {
            printf("%d: %s", n, line);
            matches++;
        }
    }
    printf("%d matches\\n", matches);
    fclose(f);
    return 0;
}`,
      tests: [{ stdin: 'error\nboot ok\nerror: disk\nlink up\nanother error here\n' }, { stdin: 'zzz\nnothing\nhere\n' },
        { stdin: 'ab\nab ab ab\nb a\nab\n', label: 'a line with the word several times is printed once' }, { stdin: 'only\n', label: 'nothing to search' },
        { stdin: 'x\nx\nx\ny\n\nx\n', label: 'consecutive matches and a blank line' }],
      hints: ['`strstr(line, word)` returns non-NULL when the word occurs in the line.', 'Keep a line counter that increases for every line read from `f`.'] },
    { t: 'exercise', id: 'files-ex-numbered', kind: 'modify', level: 'medium', title: 'Number the lines of a saved file and report its size',
      task: 'The program saves standard input into `notes.txt`, then opens it again, prints it unchanged and deletes it. Change the reading part: first find the file size with `fseek(f, 0, SEEK_END)` and `ftell` and print `size B bytes`, then go back to the start and print every line prefixed by its number as `N| text`, and finish with `N lines`. If the last line has no newline, add one when printing it. Lines are shorter than 255 characters.',
      starter: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[256];
    FILE *f = fopen("notes.txt", "w");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    while (fgets(line, sizeof line, stdin) != NULL)
        fputs(line, f);
    fclose(f);

    f = fopen("notes.txt", "r");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    while (fgets(line, sizeof line, f) != NULL)
        fputs(line, stdout);
    fclose(f);
    remove("notes.txt");
    return 0;
}`,
      solution: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[256];
    FILE *f = fopen("notes.txt", "w");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    while (fgets(line, sizeof line, stdin) != NULL)
        fputs(line, f);
    fclose(f);

    f = fopen("notes.txt", "r");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    fseek(f, 0, SEEK_END);
    printf("size %ld bytes\\n", ftell(f));
    rewind(f);
    int n = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        n++;
        printf("%d| %s", n, line);
        if (strchr(line, '\\n') == NULL)
            printf("\\n");
    }
    printf("%d lines\\n", n);
    fclose(f);
    remove("notes.txt");
    return 0;
}`,
      tests: [{ stdin: 'abc\ndefgh\n', label: 'two lines' }, { stdin: '', label: 'empty input' }, { stdin: 'no newline at the end', label: 'last line without newline' }, { stdin: 'first\n\nthird\n', label: 'a blank line' },
        { stdin: '\n\n\n', label: 'only blank lines' }, { stdin: 'tail\nno newline', label: 'two lines, the last without newline' }],
      hints: ['After `fseek(f, 0, SEEK_END)`, `ftell(f)` is the size in bytes; `rewind(f)` goes back to the start.', '`strchr(line, \'\\n\')` tells you whether `fgets` read a newline.'],
      explain: 'Seeking to the end and asking for the position gives the size without reading the file; `rewind` resets the position (and the EOF flag) so the line loop starts at byte 0.' },
    { t: 'exercise', id: 'files-ex-save-load', kind: 'complete', level: 'medium', title: 'Save and load an int array as a binary file',
      task: 'Complete `save_numbers` (write the `n` ints of `a` to `path` with one `fwrite` in mode `"wb"`; return 1 if all were written and `fclose` succeeded, else 0) and `load_numbers` (read at most `max` ints from `path` in mode `"rb"` with one `fread`; return how many were read, 0 if the file cannot be opened). `main` reads up to 10 numbers, saves them to `numbers.bin`, prints `file has B bytes`, loads them into another array, prints `loaded N:` and the values, and deletes the file. For `4 8 15` it prints `file has 12 bytes` and `loaded 3: 4 8 15` (an `int` is 4 bytes on x86-64 Linux).',
      starter: `#include <stdio.h>

static int save_numbers(const char *path, const int *a, size_t n)
{
    (void)path; (void)a; (void)n;
    return 0; /* TODO */
}

static size_t load_numbers(const char *path, int *b, size_t max)
{
    (void)path; (void)b; (void)max;
    return 0; /* TODO */
}

static long file_size(const char *path)
{
    FILE *f = fopen(path, "rb");
    if (f == NULL)
        return -1;
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fclose(f);
    return size;
}

int main(void)
{
    int a[10], b[10];
    size_t n = 0;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    if (!save_numbers("numbers.bin", a, n)) {
        printf("save failed\\n");
        return 1;
    }
    printf("file has %ld bytes\\n", file_size("numbers.bin"));
    size_t k = load_numbers("numbers.bin", b, 10);
    printf("loaded %zu:", k);
    for (size_t i = 0; i < k; i++)
        printf(" %d", b[i]);
    printf("\\n");
    remove("numbers.bin");
    return 0;
}`,
      solution: `#include <stdio.h>

static int save_numbers(const char *path, const int *a, size_t n)
{
    FILE *f = fopen(path, "wb");
    if (f == NULL)
        return 0;
    size_t written = fwrite(a, sizeof a[0], n, f);
    if (fclose(f) != 0)
        return 0;
    return written == n;
}

static size_t load_numbers(const char *path, int *b, size_t max)
{
    FILE *f = fopen(path, "rb");
    if (f == NULL)
        return 0;
    size_t got = fread(b, sizeof b[0], max, f);
    fclose(f);
    return got;
}

static long file_size(const char *path)
{
    FILE *f = fopen(path, "rb");
    if (f == NULL)
        return -1;
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fclose(f);
    return size;
}

int main(void)
{
    int a[10], b[10];
    size_t n = 0;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    if (!save_numbers("numbers.bin", a, n)) {
        printf("save failed\\n");
        return 1;
    }
    printf("file has %ld bytes\\n", file_size("numbers.bin"));
    size_t k = load_numbers("numbers.bin", b, 10);
    printf("loaded %zu:", k);
    for (size_t i = 0; i < k; i++)
        printf(" %d", b[i]);
    printf("\\n");
    remove("numbers.bin");
    return 0;
}`,
      tests: [{ stdin: '4 8 15\n', label: 'three numbers' }, { stdin: '', label: 'no numbers: an empty file' }, { stdin: '1 2 3 4 5 6 7 8 9 10 11 12\n', label: 'only the first 10 are kept' }, { stdin: '-1 2147483647 -2147483648\n', label: 'extreme values' },
        { stdin: '2\n5 6 7 8\n', fn: true, label: 'load_numbers with max 2 from a file of 4 numbers; a missing file; a missing directory' },
        { stdin: '10\n', fn: true, label: 'save_numbers with no numbers, then load_numbers' },
        { stdin: '10\n0 -7 1000000\n', fn: true, label: 'save_numbers and load_numbers called directly' }],
      harness: `#include <stdio.h>
int main(void)
{
    int a[10], b[10] = {0};
    size_t n = 0, max;
    if (scanf("%zu", &max) != 1 || max > 10)
        return 2;
    while (n < 10 && scanf("%d", &a[n]) == 1)
        n++;
    printf("save_numbers(%zu numbers) returned %d\\n", n, save_numbers("check.bin", a, n));
    size_t k = load_numbers("check.bin", b, max);
    printf("load_numbers(max %zu) returned %zu; the whole array:", max, k);
    for (size_t i = 0; i < 10; i++)
        printf(" %d", b[i]);
    printf("\\n");
    remove("check.bin");
    printf("load_numbers of a missing file returned %zu\\n", load_numbers("missing.bin", b, 10));
    printf("save_numbers into a missing directory returned %d\\n", save_numbers("no/such/dir/x.bin", a, n));
    return 0;
}
`,
      hints: ['`fwrite(a, sizeof a[0], n, f)` returns how many elements it wrote; compare it with `n`.', '`fclose` flushes the buffer, so a write error can show up there: check its return value too.', '`fread` returns the number of complete elements read, which may be fewer than `max`.'],
      explain: 'The file holds the raw bytes of the ints, 4 per number, with no separators or text conversion. `fread` copies them straight back into memory, so the values round-trip exactly, including the extremes.' },
    { t: 'exercise', id: 'files-ex-wc', kind: 'write', level: 'hard', title: 'Count lines, words and bytes of a file like wc',
      task: 'Copy standard input into a new file `input.txt` (mode `"w"`), close it, then open it again for reading and go through it with `fgetc`, counting lines (newline characters), words (runs of non-whitespace characters, as `isspace` decides), bytes, and the length of the longest line (not counting the newline; a last line without a newline counts too). Print `lines L, words W, bytes B, longest N`, then delete the file with `remove`. If a file cannot be opened, print `cannot open input.txt` and exit with status 1.',
      starter: `#include <ctype.h>
#include <stdio.h>

int main(void)
{
    /* 1. copy stdin to input.txt  2. reopen and count with fgetc  3. print  4. remove */
    return 0;
}`,
      solution: `#include <ctype.h>
#include <stdio.h>

int main(void)
{
    FILE *f = fopen("input.txt", "w");
    if (f == NULL) {
        printf("cannot open input.txt\\n");
        return 1;
    }
    int c;
    while ((c = getchar()) != EOF)
        fputc(c, f);
    fclose(f);

    f = fopen("input.txt", "r");
    if (f == NULL) {
        printf("cannot open input.txt\\n");
        return 1;
    }
    long lines = 0, words = 0, bytes = 0, len = 0, longest = 0;
    int in_word = 0;
    while ((c = fgetc(f)) != EOF) {
        bytes++;
        if (c == '\\n') {
            lines++;
            len = 0;
        } else {
            len++;
            if (len > longest)
                longest = len;
        }
        if (isspace(c)) {
            in_word = 0;
        } else if (!in_word) {
            in_word = 1;
            words++;
        }
    }
    fclose(f);
    printf("lines %ld, words %ld, bytes %ld, longest %ld\\n", lines, words, bytes, longest);
    remove("input.txt");
    return 0;
}`,
      tests: [{ stdin: 'hello world\nthe quick brown fox\n', label: 'two lines' }, { stdin: '', label: 'empty input' }, { stdin: 'no newline', label: 'last line without newline' }, { stdin: '  spaced\t\tout  words \n\n\nend\n', label: 'tabs, spaces and blank lines' }, { stdin: 'a\nbb\nccc\n', label: 'longest line last' }],
      hints: ['Remember whether you are inside a word: a word starts when a non-space character follows a space (or the start of the file).', 'Reset the current line length at each newline and compare it with the longest so far after every other character.', 'Pass `fgetc`\'s `int` result straight to `isspace`: it is either `EOF` (stopped by the loop) or an `unsigned char` value.'],
      explain: 'One pass with `fgetc` sees every byte exactly once, so all four counts come from a small state machine: the byte counter, the newline counter, the current line length and an in-word flag.' },
    { t: 'quiz', id: 'files-assessment', title: 'File handling: end-of-module assessment', questions: [
      { q: 'Which mode erases an existing file\'s contents?', options: ['`"w"`', '`"a"`', '`"r"`', '`"r+"`'], answer: 0, why: '`"w"` truncates the file to zero length (or creates it).' },
      { q: 'What does `fopen` return if the file cannot be opened?', options: ['`NULL`', '`EOF`', '-1', 'a stream that reports errors later'], answer: 0, why: 'Check for `NULL` and use `perror` to report why.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    FILE *f = tmpfile();
    if (!f) return 1;
    fputs("abcdef", f);
    fseek(f, 2, SEEK_SET);
    int c = fgetc(f);
    printf("%c %ld\\n", c, ftell(f));
    fclose(f);
    return 0;
}`, options: ['c 3', 'c 2', 'b 3', 'f 6'], answer: 0, why: 'Position 2 holds `c`; reading it advances the position to 3.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    FILE *f = tmpfile();
    if (!f) return 1;
    int a[5] = {1, 2, 3, 4, 5}, b[8];
    fwrite(a, sizeof a[0], 5, f);
    rewind(f);
    size_t n = fread(b, sizeof b[0], 8, f);
    printf("%zu %d\\n", n, b[4]);
    fclose(f);
    return 0;
}`, options: ['5 5', '8 5', '0 0', '5 4'], answer: 0, why: '`fread` returns the number of complete objects actually read: only 5 were in the file.' },
      { q: 'Why is `while (!feof(f)) { fgets(line, …, f); process(line); }` wrong?', options: ['feof becomes true only after a read has failed, so the last line is processed twice', 'feof cannot be used on text files', 'fgets does not move the position', 'it never ends'], answer: 0, why: 'Loop on the read itself: `while (fgets(line, sizeof line, f))`.' },
      { q: 'Why might a binary file written on one computer read wrongly on another?', options: ['type sizes, byte order and structure padding can differ', 'binary files expire', 'fread only works on the same day', 'text mode is always used'], answer: 0, why: 'Raw bytes reflect the writer\'s memory layout.' },
      { q: 'What does this print?', output: true, code: `#include <stdio.h>
int main(void)
{
    FILE *f = fopen("q.txt", "w");
    if (!f) return 1;
    fputs("abc", f);
    fclose(f);
    f = fopen("q.txt", "a");
    if (!f) return 1;
    fputs("de", f);
    fclose(f);
    f = fopen("q.txt", "r");
    if (!f) return 1;
    fseek(f, 0, SEEK_END);
    printf("%ld\\n", ftell(f));
    fclose(f);
    remove("q.txt");
    return 0;
}`, options: ['5', '2', '3', '0'], answer: 0, why: '`"a"` keeps the 3 bytes written before and adds 2 at the end; seeking to the end of the 5-byte file gives position 5.', wrong: ['', 'That would be the result if `"a"` truncated the file like `"w"` does.', '`"a"` appends; it does not ignore the write.', 'Opening with `"r"` does not change the size, and `SEEK_END` moves to the end.'] },
      { q: 'A program writes with `fprintf` and exits through `_exit` (or crashes) without calling `fclose`. Why can the file end up empty?', options: ['the data was still in the stream\'s buffer, which only `fflush`, `fclose` or a normal exit writes to the file', '`fprintf` only writes to the screen', 'files opened with `"w"` are always emptied at exit', 'the operating system deletes unclosed files'], answer: 0, why: 'Streams are buffered. `fclose` (and a normal return from `main`, which closes all streams) flushes the buffer; an abnormal end loses it.', wrong: ['', '`fprintf` writes to any stream, including files.', '`"w"` empties the file when it is opened, not at exit.', 'The file exists; only the unflushed bytes are missing.'] },
    ] },

    /* ───────────────────────── real-world ───────────────────────── */
    { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
    { t: 'uses', items: [
      { icon: 'Settings', title: 'Configuration', text: 'Daemons read `/etc/…` configuration files line by line at start-up and on reload.' },
      { icon: 'FileText', title: 'Logs', text: 'Services append to log files with mode `"a"`, flushing after each entry so a crash loses nothing.' },
      { icon: 'Database', title: 'Databases', text: 'SQLite stores a whole database in one file and moves around it with seek, read and write.' },
      { icon: 'Image', title: 'File formats', text: 'Image, audio and archive readers parse binary headers field by field with `fread`.' },
      { icon: 'Network', title: 'Packet captures', text: 'Wireshark\'s pcap files are binary: a global header, then a record header and the raw bytes of each packet.' },
      { icon: 'Cpu', title: 'Everything is a file', text: 'On Linux, devices and kernel data appear as files: `/proc/cpuinfo` and `/sys/class/net/eth0/statistics/rx_bytes` are read with `fopen` and `fgets`.' },
    ] },
  ],
};
