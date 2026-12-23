import type { CatalogItem } from './types';
export { ADV_CONTROL_ITEMS, ADV_MATH_ITEMS } from './functions-advanced-2';
export { ADV_TIME_ITEMS, LOCALE_FAMILY, THREADS_FAMILY } from './functions-advanced-3';

/**
 * Standard library cards that complete the C17 inventory (docs/STANDARD-LIBRARY-COVERAGE.md).
 * Wired into their families in lib/catalog/functions.ts.
 */

// ───── appended to 'Input and output' ─────
export const ADV_IO_ITEMS: CatalogItem[] = [
  {
    slug: 'vprintf-family',
    name: 'vprintf, vfprintf, vsprintf, vsnprintf',
    summary: 'The `printf` family for functions that already hold their arguments in a `va_list`: the building block of every logging or error-message wrapper.',
    facts: [['Header', '[[hdr:stdio-h]] and [[hdr:stdarg-h]]'], ['Signature', '`int vprintf(const char *fmt, va_list ap)`'], ['Returns', 'characters produced, or negative on error'], ['Use when', 'you write your own variadic function'], ['Since', 'C89 (`vsnprintf`: C99)']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Suppose you write `log_msg("loaded %d files", n)`: a function that adds a prefix and then prints like `printf`. Inside `log_msg` the extra arguments are not separate variables any more; they are reachable only through a `va_list` ([[stdarg-basics]]). You cannot pass a `va_list` to `printf`, because `printf` expects the arguments themselves. The `v` versions accept the `va_list` instead of `...`, so any variadic function can hand its arguments on.' },
      { t: 'sub', text: 'The prototypes' },
      { t: 'code', code: 'int vprintf(const char *fmt, va_list ap);\nint vfprintf(FILE *stream, const char *fmt, va_list ap);\nint vsprintf(char *buf, const char *fmt, va_list ap);\nint vsnprintf(char *buf, size_t size, const char *fmt, va_list ap);' },
      { t: 'table', head: ['Function', 'Same as', 'Writes to'], rows: [
        ['`vprintf`', '[[fn:printf|printf]]', '`stdout`'],
        ['`vfprintf`', '[[fn:fprintf|fprintf]]', 'any stream, e.g. `stderr` or a file'],
        ['`vsprintf`', '`sprintf`', 'a char array, **without** a size limit (avoid)'],
        ['`vsnprintf`', '[[fn:snprintf|snprintf]]', 'a char array of `size` bytes, always terminated when `size > 0`'],
      ] },
      { t: 'list', items: [
        '`fmt`: the format string, exactly as for `printf` ([[format-string]]).',
        '`ap`: a `va_list` that the caller has started with `va_start` (and not yet ended). The function reads arguments from it with `va_arg`, so after the call `ap` is **indeterminate**: end it with `va_end`, and use `va_copy` if you need the arguments twice ([[va-copy]]).',
        'Return value: as for the non-`v` version. For `vsnprintf` it is the length the full text **would** have, so a result `>= size` means the text was truncated.',
      ] },
      { t: 'sub', text: 'How a wrapper passes its arguments on' },
      { t: 'p', text: 'The real work of every printf-like function is one formatting engine that reads a `va_list`. `printf(fmt, ...)` itself behaves like `va_start(ap, fmt); n = vfprintf(stdout, fmt, ap); va_end(ap); return n;`. Your wrapper does the same:' },
      { t: 'table', head: ['Step', 'In `log_msg("info", "x=%d", 5)`'], rows: [
        ['1', '`va_start(ap, fmt)` makes `ap` refer to the first argument after `fmt`, here `5`.'],
        ['2', '`vfprintf(stdout, fmt, ap)` walks the format; at `%d` it calls `va_arg(ap, int)` and gets 5.'],
        ['3', '`va_end(ap)` finishes the traversal. The caller of `log_msg` never sees a `va_list`.'],
      ] },
      { t: 'example', id: 'functions/vprintf-family-1', title: 'A logging function built on vfprintf', explain: '`log_msg` prints a level tag, then hands its own format and `va_list` to `vfprintf`, so it accepts the same conversions as `printf`, including `%.1f` and `%%`. It writes to `stdout` so that the output is visible in the editor; a real logger would use `stderr`. The value returned by `vfprintf` is the number of characters of the message after the tag: `loaded 3 files in 12 ms` plus the newline is 24, and the third call prints that number.',
        code: `#include <stdio.h>
#include <stdarg.h>

static int log_msg(const char *level, const char *fmt, ...)
{
    printf("[%-5s] ", level);
    va_list ap;
    va_start(ap, fmt);
    int n = vfprintf(stdout, fmt, ap);   /* the v-version takes the va_list */
    va_end(ap);
    return n;
}

int main(void)
{
    int n = log_msg("info", "loaded %d files in %d ms\\n", 3, 12);
    log_msg("warn", "disk %s is %.1f%% full\\n", "/data", 91.5);
    log_msg("info", "the first message was %d characters\\n", n);
    return 0;
}
`, tryThis: ['Number each message with a `static int` counter inside `log_msg`.', 'Pass a `double` where the format says `%d`: nothing warns you, because gcc does not know `log_msg` is printf-like (the GCC extension `__attribute__((format(printf, 2, 3)))` tells it).'] },
      { t: 'sub', text: 'vsnprintf: building a string safely' },
      { t: 'p', text: '`vsnprintf` is the one to use when the text goes into memory. Because it returns the length it needed, a common pattern measures first and allocates the exact size. That needs the arguments twice, so it copies the `va_list` with `va_copy`.' },
      { t: 'example', id: 'functions/vprintf-family-2', title: 'Format into a buffer of exactly the right size', explain: 'The first `vsnprintf(NULL, 0, ...)` call writes nothing and only returns the length the text needs: `point (12, -7) named origin-ish` is 31 characters. `malloc(31 + 1)` reserves room for the `\\0`, and the second call, using the copy `ap2`, fills it. Both `va_list`s are ended. With a fixed 16-byte buffer the same text is cut to 15 characters plus `\\0`, and the return value (31) tells you it was truncated.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <stdarg.h>

static char *format_new(const char *fmt, ...)
{
    va_list ap, ap2;
    va_start(ap, fmt);
    va_copy(ap2, ap);                       /* we need the arguments twice */
    int len = vsnprintf(NULL, 0, fmt, ap);  /* measure only */
    va_end(ap);
    char *s = len < 0 ? NULL : malloc((size_t)len + 1);
    if (s != NULL)
        vsnprintf(s, (size_t)len + 1, fmt, ap2);
    va_end(ap2);
    return s;
}

static int format_fixed(char *buf, size_t size, const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    int n = vsnprintf(buf, size, fmt, ap);
    va_end(ap);
    return n;
}

int main(void)
{
    char *s = format_new("point (%d, %d) named %s", 12, -7, "origin-ish");
    if (s == NULL)
        return 1;
    printf("\\"%s\\"\\n", s);

    char small[16];
    int need = format_fixed(small, sizeof small, "point (%d, %d) named %s", 12, -7, "origin-ish");
    printf("\\"%s\\" needed %d, truncated: %s\\n", small, need, need >= (int)sizeof small ? "yes" : "no");
    free(s);
    return 0;
}
` },
      { t: 'sub', text: 'printf versus vprintf' },
      { t: 'table', head: ['', '`printf(fmt, ...)`', '`vprintf(fmt, ap)`'], rows: [
        ['Arguments', 'listed in the call', 'a `va_list` already started by the caller'],
        ['Who calls it', 'ordinary code', 'your own variadic functions'],
        ['After the call', 'nothing to clean up', 'the caller must still `va_end(ap)`'],
        ['Format checking by gcc', 'automatic (`-Wformat`)', 'only for the wrapper, if it is marked with the GCC `format` attribute'],
      ] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Calling `printf(fmt, ap)`**: this passes the `va_list` object as one argument; `%d` then reads garbage. Use `vprintf`.',
        '**Reusing `ap` after the call**: its position is indeterminate. Copy it with `va_copy` first, or call `va_start` again.',
        '**Using `vsprintf`**: like `sprintf` it has no size limit. Prefer `vsnprintf`.',
        '**Forgetting `va_end`** for every `va_start` and every `va_copy`.',
        '**Passing user input as `fmt`**: `log_msg("info", user_text)` lets a `%s` in the text read arguments that do not exist. Write `log_msg("info", "%s", user_text)`.',
      ] },
      { t: 'uses', items: [
        { icon: 'FileText', title: 'Loggers', text: 'Every logging library has a `vfprintf` at its core, after the timestamp and level.' },
        { icon: 'TriangleAlert', title: 'Error helpers', text: '`die("cannot open %s", name)`: print the message with `vfprintf(stderr, ...)`, then `exit(EXIT_FAILURE)`.' },
        { icon: 'Type', title: 'String builders', text: 'Functions that return a newly allocated formatted string, like the example above.' },
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:vscanf-family|vscanf]] is the same idea for input. The mechanics of `va_list` are taught in [[stdarg-basics]]; a simplified `printf` built from them is in [[mini-printf]].' },
    ],
  },
  {
    slug: 'vscanf-family',
    name: 'vscanf, vfscanf, vsscanf',
    summary: 'The `scanf` family taking a `va_list` of pointers: lets you write your own input wrapper that forwards to `scanf`.',
    facts: [['Header', '[[hdr:stdio-h]] and [[hdr:stdarg-h]]'], ['Signature', '`int vscanf(const char *fmt, va_list ap)`'], ['Returns', 'items assigned, or `EOF` on input failure before the first'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'They are to [[fn:scanf|scanf]] what [[fn:vprintf-family|vprintf]] is to `printf`: a wrapper that takes `...` can forward the pointers it received. A typical use is a "prompt and read" helper, or a function that counts and reports failed reads in one place.' },
      { t: 'code', code: 'int vscanf(const char *fmt, va_list ap);\nint vfscanf(FILE *stream, const char *fmt, va_list ap);\nint vsscanf(const char *s, const char *fmt, va_list ap);' },
      { t: 'list', items: [
        '`fmt`: a scanf format; each conversion except `%%` and those with `*` takes the next pointer from `ap`.',
        '`ap`: started with `va_start`; the arguments in it must be **pointers** of the right type (`int *` for `%d`).',
        '`stream` (vfscanf) or `s` (vsscanf): where the text is read from instead of `stdin`.',
        'Return value: the number of items converted and assigned, or `EOF` if input ended before the first conversion.',
      ] },
      { t: 'example', id: 'functions/vscanf-family-1', title: 'A prompt-and-read helper', explain: '`ask` prints the prompt, then forwards its pointers to `vscanf`. The first call reads `42` into `age`: 1 item. The second reads `3 x 4` with the format `%d x %d` into `w` and `h`: 2 items, area 12. The third finds `abc` where a number should be, assigns nothing and returns 0, so the program reports the failure.',
        code: `#include <stdio.h>
#include <stdarg.h>

static int ask(const char *prompt, const char *fmt, ...)
{
    printf("%s", prompt);
    va_list ap;
    va_start(ap, fmt);
    int n = vscanf(fmt, ap);
    va_end(ap);
    printf("(read %d item%s)\\n", n, n == 1 ? "" : "s");
    return n;
}

int main(void)
{
    int age, w, h, z;
    if (ask("age? ", "%d", &age) == 1)
        printf("age = %d\\n", age);
    if (ask("size? ", "%d x %d", &w, &h) == 2)
        printf("area = %d\\n", w * h);
    if (ask("zoom? ", "%d", &z) != 1)
        printf("zoom: not a number\\n");
    return 0;
}
`, stdin: '42\n3 x 4\nabc\n' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Forwarding values instead of pointers: the caller of the wrapper must still write `&x`.',
        'Ignoring the return value: exactly as with `scanf` ([[input-validation]]), it is the only way to know what was read.',
        'Reusing `ap` after the call without `va_copy`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:sscanf|sscanf]] for parsing a string; [[fn:vprintf-family|vprintf]] for the output side; [[stdarg-basics]] for `va_list`.' },
    ],
  },
  {
    slug: 'getc-putc',
    name: 'getc, putc',
    summary: 'The same as `fgetc` and `fputc`, except that they may be implemented as macros: the stream argument may be evaluated more than once.',
    facts: [['Header', '[[hdr:stdio-h]]'], ['Signature', '`int getc(FILE *s)`, `int putc(int c, FILE *s)`'], ['Returns', 'the character as `unsigned char` converted to `int`, or `EOF`'], ['Since', 'C89']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Reading a file one character at a time calls a function per byte. Early C libraries offered `getc` and `putc` as **macros** that read straight from the stream buffer and call a function only when the buffer is empty. The standard keeps that permission: `getc` may be a macro, `fgetc` must be a real function. Otherwise they behave identically ([[fn:fgetc-fputc]]). `getchar()` is `getc(stdin)` and `putchar(c)` is `putc(c, stdout)`.' },
      { t: 'code', code: 'int getc(FILE *stream);\nint putc(int c, FILE *stream);' },
      { t: 'table', head: ['', '`fgetc` / `fputc`', '`getc` / `putc`'], rows: [
        ['Function or macro', 'always a function', 'may be a macro'],
        ['Address can be taken', 'yes (`&fgetc`)', 'only of the function version'],
        ['Stream argument', 'evaluated once', 'may be evaluated **more than once**'],
        ['Result type', '`int`: a byte value 0–255 or `EOF`', 'the same'],
      ] },
      { t: 'example', id: 'functions/getc-putc-1', title: 'Copy input to output, counting lines', explain: 'Each `getc(stdin)` returns the next byte as an `int`, so it can be compared with `EOF`. The loop stores it in an `int c`, never a `char` ([[eof]]). `putc` writes it back unchanged. The input has three newline characters, so `lines = 3`; with the 4 + 8 + 6 bytes of the three lines it is 18 bytes in total.',
        code: `#include <stdio.h>

int main(void)
{
    int c;
    long bytes = 0, lines = 0;
    while ((c = getc(stdin)) != EOF) {
        putc(c, stdout);
        bytes++;
        if (c == '\\n')
            lines++;
    }
    printf("lines = %ld, bytes = %ld\\n", lines, bytes);
    return 0;
}
`, stdin: 'one\ntwo two\nthree\n' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Side effects in the stream argument**: `getc(files[i++])` may increment `i` twice if `getc` is a macro. Use `fgetc` for such arguments.',
        'Storing the result in a `char`: `EOF` and byte 255 can no longer be told apart ([[eof]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fgetc-fputc|fgetc, fputc]], [[fn:getchar]], [[fn:putchar]], [[fn:ungetc]].' },
    ],
  },
];

// ───── appended to 'Files' ─────
export const ADV_FILE_ITEMS: CatalogItem[] = [
  {
    slug: 'setbuf-setvbuf',
    name: 'setbuf, setvbuf',
    summary: 'Choose how a stream is buffered (fully, line by line, or not at all) and optionally supply the buffer. Must be called before the first read or write.',
    facts: [['Header', '[[hdr:stdio-h]]'], ['Signature', '`int setvbuf(FILE *s, char *buf, int mode, size_t size)`'], ['Modes', '`_IOFBF`, `_IOLBF`, `_IONBF`'], ['Returns', 'setvbuf: 0 on success; setbuf: nothing'], ['Call it', 'right after opening, before any I/O']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Every `FILE` collects output in a buffer and hands it to the system in large pieces ([[streams-buffers]]). The library picks a default: `stdout` is usually **line buffered** when it is a terminal and **fully buffered** when it is redirected to a file or pipe, while `stderr` is **unbuffered**. Sometimes you need a different choice: a progress display that must appear immediately, or a log file that should be written in big blocks.' },
      { t: 'code', code: 'int  setvbuf(FILE *stream, char *buf, int mode, size_t size);\nvoid setbuf(FILE *stream, char *buf);' },
      { t: 'table', head: ['Parameter', 'Meaning'], rows: [
        ['`stream`', 'an open stream on which nothing has been read or written yet'],
        ['`buf`', 'an array of at least `size` bytes to use as the buffer, or `NULL` to let the library allocate one'],
        ['`mode`', '`_IOFBF` full buffering: write when the buffer is full; `_IOLBF` line buffering: also write at every `\\n`; `_IONBF` no buffering: write every output call immediately'],
        ['`size`', 'the size of the buffer in bytes'],
        ['return', '0 on success, non-zero if the mode or size is invalid'],
      ] },
      { t: 'p', text: '`setbuf(s, buf)` is the old shorthand: with `buf == NULL` it means `setvbuf(s, NULL, _IONBF, 0)`; otherwise `setvbuf(s, buf, _IOFBF, BUFSIZ)`, so `buf` must hold at least `BUFSIZ` bytes. It returns nothing, so you cannot tell whether it worked.' },
      { t: 'example', id: 'functions/setbuf-setvbuf-1', title: 'Fully buffered with your own buffer', explain: '`setvbuf` is called before any output, with a 64-byte array and `_IOFBF`, and returns 0 (accepted). The three `printf` calls only fill the buffer; they leave it together at `fflush`. The text you see is the same either way: the mode changes **when** bytes are handed on, not which bytes. `buf` is `static`, so it still exists when the stream is flushed at exit ([[storage-duration]]); a local array that ends before the stream is closed would be a bug. `BUFSIZ` is 8192 with glibc.',
        code: `#include <stdio.h>

int main(void)
{
    static char buf[64];
    if (setvbuf(stdout, buf, _IOFBF, sizeof buf) != 0) {
        fprintf(stderr, "setvbuf failed\\n");
        return 1;
    }
    printf("line 1\\n");
    printf("line 2\\n");
    printf("line 3\\n");
    fflush(stdout);          /* the three lines leave the buffer together here */
    printf("BUFSIZ on this system is %d\\n", BUFSIZ);
    return 0;
}
`, tryThis: ['Replace `_IOFBF` with `_IONBF`, add a `fprintf(stderr, ...)` between the lines, and run in a terminal with `./prog 2>&1 | cat` to see the order change.'] },
      { t: 'sub', text: 'setbuf versus setvbuf' },
      { t: 'table', head: ['', '`setbuf`', '`setvbuf`'], rows: [
        ['Modes', 'full (with a buffer) or none (`NULL`)', 'full, line or none'],
        ['Buffer size', 'fixed at `BUFSIZ`', 'any size you choose'],
        ['Reports errors', 'no (returns `void`)', 'yes (non-zero on failure)'],
        ['Use today', 'only `setbuf(s, NULL)` to turn buffering off', 'everything else'],
      ] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '**Calling it after I/O**: the standard allows it only before the first operation on the stream.',
        '**A local array as the buffer** in a function that returns while the stream is still open: the stream then writes into a dead object.',
        '**Expecting unbuffered output to be fast**: `_IONBF` means one system request per output call.',
      ] },
      { t: 'uses', items: [
        { icon: 'Gauge', title: 'Progress output', text: '`setvbuf(stdout, NULL, _IONBF, 0)` so that dots appear one at a time even when output is piped.' },
        { icon: 'FileText', title: 'Big data files', text: 'A larger buffer (64 KiB) reduces the number of writes.' },
        { icon: 'Terminal', title: 'Programs talking through pipes', text: '`_IOLBF`, so each finished line reaches the program reading it.' },
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fflush|fflush]] empties a buffer on demand; [[streams-buffers]] explains the buffers themselves.' },
    ],
  },
  {
    slug: 'freopen',
    name: 'freopen',
    summary: 'Closes the file behind an existing `FILE *` and opens another one in its place: the standard way to redirect `stdin`, `stdout` or `stderr` from inside a program.',
    facts: [['Header', '[[hdr:stdio-h]]'], ['Signature', '`FILE *freopen(const char *path, const char *mode, FILE *s)`'], ['Returns', '`s` on success, `NULL` on failure (and `s` is closed)'], ['Typical use', 'redirect `stdin` or `stdout` to a file']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '`stdin`, `stdout` and `stderr` are expressions, not variables you are allowed to assign to. Yet a program sometimes wants `printf` to write into a file, or `scanf` to read from one, without changing every call. `freopen` keeps the same `FILE` object but connects it to a different file.' },
      { t: 'code', code: 'FILE *freopen(const char *path, const char *mode, FILE *stream);' },
      { t: 'list', items: [
        '`path`: the file to open. `NULL` asks to change only the mode of the current file; which changes are allowed is implementation-defined.',
        '`mode`: as for [[fn:fopen-fclose|fopen]]: `"r"`, `"w"`, `"a"`, with `+` and `b` variants.',
        '`stream`: the stream to reuse. Its old file is flushed and closed first; errors while closing are ignored.',
        'Return value: `stream` on success. On failure it returns `NULL`, and the old file is **already closed**.',
      ] },
      { t: 'table', head: ['Step', '`freopen("out.txt", "w", stdout)`'], rows: [
        ['1', 'flush `stdout`: text still in its buffer goes to the old destination'],
        ['2', 'close the old file and clear the end-of-file and error indicators'],
        ['3', 'open `out.txt` for writing and attach it to the same `FILE` object'],
        ['4', 'return `stdout`; every later `printf` writes to `out.txt`'],
      ] },
      { t: 'example', id: 'functions/freopen-1', title: 'Read a whole file through stdin', explain: 'The program first creates `numbers.txt` with `fopen` and writes three numbers. Then `freopen("numbers.txt", "r", stdin)` makes `stdin` read that file, so the unchanged `scanf("%d")` loop adds 10 + 20 + 30 = 60. The input `1 2 3` given in the editor is never read: the original `stdin` was closed by `freopen`.',
        code: `#include <stdio.h>

int main(void)
{
    FILE *f = fopen("numbers.txt", "w");
    if (f == NULL)
        return 1;
    fprintf(f, "10 20 30\\n");
    fclose(f);

    if (freopen("numbers.txt", "r", stdin) == NULL) {
        perror("freopen");
        return 1;
    }
    int x, sum = 0, count = 0;
    while (scanf("%d", &x) == 1) {
        sum += x;
        count++;
    }
    printf("read %d numbers from the file, sum = %d\\n", count, sum);
    remove("numbers.txt");
    return 0;
}
`, stdin: '1 2 3\n' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Not checking for `NULL`: after a failure the stream is closed and every later read or write on it is undefined.',
        'Expecting to "undo" it: standard C has no portable way to reconnect `stdout` to the terminal afterwards.',
        'Calling `fclose(stdin)` and then `fopen`: the new file is not attached to `stdin`. That is what `freopen` is for.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fopen-fclose|fopen, fclose]]; [[standard-streams]].' },
    ],
  },
  {
    slug: 'fgetpos-fsetpos',
    name: 'fgetpos, fsetpos',
    summary: 'Save the current position of a stream in an `fpos_t` object and return to it later. Works for files too large for `long` and for streams with a conversion state.',
    facts: [['Header', '[[hdr:stdio-h]]'], ['Signature', '`int fgetpos(FILE *s, fpos_t *pos)`'], ['Returns', '0 on success, non-zero (and `errno` set) on failure'], ['Position type', '`fpos_t`: opaque, not a number']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:fseek-ftell-rewind|ftell]] returns the position as a `long`. Where `long` is 32 bits that stops at 2 GiB, and for wide-oriented streams a byte count alone cannot describe where a multibyte conversion stands. `fgetpos` stores **everything** needed to come back to a place in an opaque object of type `fpos_t`; `fsetpos` restores it. You cannot do arithmetic on an `fpos_t`: it is a bookmark, not an offset.' },
      { t: 'code', code: 'int fgetpos(FILE *stream, fpos_t *pos);\nint fsetpos(FILE *stream, const fpos_t *pos);' },
      { t: 'list', items: [
        '`stream`: an open stream.',
        '`pos`: where `fgetpos` stores the position; for `fsetpos`, a value obtained earlier by `fgetpos` **on the same stream**.',
        'Return value: 0 on success; on failure non-zero, with `errno` set to a positive value.',
        '`fsetpos` also clears the end-of-file indicator and undoes any `ungetc`, just like `fseek`.',
      ] },
      { t: 'example', id: 'functions/fgetpos-fsetpos-1', title: 'Bookmark a line and read it twice', explain: 'After the first line is read, `fgetpos` saves the position at the start of `beta`. The program reads `beta` and `gamma`, then `fsetpos` jumps back to the bookmark, so the next `fgets` returns `beta` again. Nothing here assumes what an `fpos_t` contains.',
        code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputs("alpha\\nbeta\\ngamma\\n", f);
    rewind(f);

    char line[32];
    fpos_t mark;
    fgets(line, sizeof line, f);
    printf("read: %s", line);
    if (fgetpos(f, &mark) != 0)
        return 1;                      /* bookmark: start of "beta" */
    fgets(line, sizeof line, f);
    printf("read: %s", line);
    fgets(line, sizeof line, f);
    printf("read: %s", line);

    if (fsetpos(f, &mark) != 0)
        return 1;
    fgets(line, sizeof line, f);
    printf("after fsetpos: %s", line);
    fclose(f);
    return 0;
}
` },
      { t: 'sub', text: 'fseek versus fsetpos' },
      { t: 'table', head: ['', '`fseek` / `ftell`', '`fsetpos` / `fgetpos`'], rows: [
        ['Position held in', '`long` (bytes, for binary streams)', '`fpos_t` (opaque)'],
        ['Arithmetic ("10 bytes further")', 'yes, with `SEEK_CUR` / `SEEK_SET`', 'no: only "go back to a saved place"'],
        ['Jump to the end', 'yes, `SEEK_END`', 'no'],
        ['Very large files', 'limited by `long`', 'no limit from the type'],
        ['Multibyte conversion state', 'not saved', 'saved'],
      ] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Printing or comparing an `fpos_t` as a number: on glibc it is a structure.',
        'Using a position from one stream on another stream.',
        'Ignoring the return value: like `fseek`, it can fail on pipes and terminals.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:fseek-ftell-rewind|fseek, ftell, rewind]]; [[file-position]].' },
    ],
  },
];

// ───── appended to 'Strings' ─────
export const ADV_STRING_ITEMS: CatalogItem[] = [
  {
    slug: 'strcoll-strxfrm',
    name: 'strcoll, strxfrm',
    summary: 'Compare strings by the alphabetical rules of the current locale instead of by byte value; `strxfrm` precomputes a key so that plain `strcmp` gives the same order.',
    facts: [['Header', '[[hdr:string-h]]'], ['Signature', '`int strcoll(const char *a, const char *b)`'], ['Depends on', '`LC_COLLATE` of the locale'], ['Returns', '< 0, 0 or > 0, like `strcmp`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:strcmp|strcmp]] compares byte values, so in ASCII every capital letter comes before every small letter: `"Zebra" < "apple"`. People expect dictionary order, and different languages sort differently. `strcoll` compares using the **collation** rules of the current locale ([[fn:setlocale-localeconv]]). In the default `"C"` locale, which every program starts in, `strcoll` gives the same order as `strcmp`.' },
      { t: 'code', code: 'int    strcoll(const char *s1, const char *s2);\nsize_t strxfrm(char *dst, const char *src, size_t n);' },
      { t: 'list', items: [
        '`strcoll(s1, s2)`: the sign of the result gives the order of the two strings in the current locale.',
        '`strxfrm(dst, src, n)`: writes into `dst` (at most `n` bytes, including `\\0`) a transformed string such that `strcmp` on two transformed strings gives the same sign as `strcoll` on the originals. It returns the length the transformed string needs, not counting `\\0`; if that is `>= n`, `dst` is incomplete. `strxfrm(NULL, src, 0)` only measures.',
      ] },
      { t: 'sub', text: 'Why strxfrm' },
      { t: 'p', text: 'Locale comparison is expensive: each `strcoll` call re-applies the rules. Sorting n strings compares about n·log n pairs. Transforming each string **once** with `strxfrm` and then comparing the keys with fast `strcmp` gives the same order with far less work.' },
      { t: 'example', id: 'functions/strcoll-strxfrm-1', title: 'In the "C" locale, strcoll orders like strcmp', explain: 'The program does not call `setlocale`, so it runs in the `"C"` locale, where collation is byte order. Sorting with a `strcoll` comparator therefore puts `Banana` and `Zebra` first, because `B` (66) and `Z` (90) are smaller than `a` (97). In the `"C"` locale the `strxfrm` key of `"Banana"` is the string itself, length 6.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int by_locale(const void *a, const void *b)
{
    return strcoll(*(const char *const *)a, *(const char *const *)b);
}

int main(void)
{
    const char *words[] = { "apple", "Zebra", "banana", "Banana", "cherry" };
    size_t n = sizeof words / sizeof words[0];
    qsort(words, n, sizeof words[0], by_locale);
    for (size_t i = 0; i < n; i++)
        printf("%s\\n", words[i]);

    char key[32];
    size_t need = strxfrm(key, "Banana", sizeof key);
    printf("strxfrm key length: %zu (fits: %s)\\n", need, need < sizeof key ? "yes" : "no");
    return 0;
}
`, tryThis: ['Add `#include <locale.h>` and `setlocale(LC_COLLATE, "en_US.UTF-8");` at the start of main. Where that locale is installed, the order becomes dictionary order: apple, banana, Banana, cherry, Zebra.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Expecting a change without calling `setlocale`: every program starts in the `"C"` locale.',
        'Using a `strxfrm` key that did not fit (`result >= n`): it is incomplete; measure first.',
        'Comparing a transformed key with an untransformed string.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strcmp|strcmp]]; [[fn:setlocale-localeconv|setlocale]]; [[fn:qsort|qsort]].' },
    ],
  },
];

// ───── appended to 'Text to numbers' ─────
export const ADV_CONVERSION_ITEMS: CatalogItem[] = [
  {
    slug: 'strtold',
    name: 'strtold',
    summary: 'Converts text to a `long double`, with the same rules and error reporting as `strtod`.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`long double strtold(const char *s, char **end)`'], ['Returns', 'the value; `±HUGE_VALL` on overflow with `errno = ERANGE`'], ['Since', 'C99']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: 'Text-to-floating conversion must round to the precision of the **target** type. Converting to `double` with [[fn:strtol-strtod|strtod]] and then to `long double` loses the extra digits that `long double` can hold (on x86-64, a 64-bit mantissa instead of 53 bits). `strtold` converts straight to `long double`. The trio is `strtof` (float), `strtod` (double), `strtold` (long double).' },
      { t: 'code', code: 'long double strtold(const char *restrict nptr, char **restrict endptr);' },
      { t: 'list', items: [
        '`nptr`: the text. Leading white space is skipped; decimal (`1.5e3`), hexadecimal (`0x1.8p1`), `inf` and `nan` are accepted.',
        '`endptr`: if not `NULL`, receives the address of the first character not used. If nothing could be converted it receives `nptr`.',
        'Return value: the converted value. On overflow `±HUGE_VALL` and `errno = ERANGE`.',
      ] },
      { t: 'example', id: 'functions/strtold-1', title: 'More digits survive with strtold', explain: 'The same text is converted twice. Through `strtod` the value is first rounded to a `double`, so the printed value agrees with the text for 16 significant digits and then drifts (`…7931160…` instead of `…7932384…`). `strtold` agrees for 19 significant digits on x86-64, where `long double` is the 80-bit extended format stored in 16 bytes; on platforms where `long double` is the same as `double` both lines are equal. `end` points at ` kg`, the first unused character.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    const char *text = "3.14159265358979323846 kg";
    char *end;
    long double ld = strtold(text, &end);
    long double via_double = (long double)strtod(text, NULL);
    printf("strtold         : %.20Lf\\n", ld);
    printf("strtod -> long  : %.20Lf\\n", via_double);
    printf("rest of the text: \\"%s\\"\\n", end);
    printf("sizeof(long double) = %zu\\n", sizeof(long double));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Printing with `%f` or `%lf`: a `long double` needs `%Lf`.',
        'Not checking `end`: `strtold("abc", &end)` returns 0 and leaves `end == text`.',
        'Assuming `long double` is always larger than `double`: with MSVC they are the same.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strtol-strtod|strtod]], [[fn:strtof|strtof]], [[float-precision]].' },
    ],
  },
  {
    slug: 'atol-atoll',
    name: 'atol, atoll',
    summary: 'Convert the start of a string to `long` or `long long`, like `atoi`: simple, but with no error reporting.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`long atol(const char *s)`'], ['Returns', 'the value; undefined if it does not fit'], ['Prefer', '`strtol`, `strtoll`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'They are [[fn:atoi-atof|atoi]] for wider types: `atol` returns `long`, `atoll` (C99) returns `long long`. Each behaves like `strtol(s, NULL, 10)` (or `strtoll`) **except** for error handling: when the value is out of range the behaviour is undefined, and text with no digits simply gives 0.' },
      { t: 'code', code: 'long      atol(const char *nptr);\nlong long atoll(const char *nptr);' },
      { t: 'example', id: 'functions/atol-atoll-1', title: 'What atol cannot tell you', explain: '`atoll("9000000000")` fits in a `long long` and converts exactly. `atol("42abc")` stops at the first non-digit and returns 42 without complaint. `atol("abc")` and `atol("0")` both return 0: the caller cannot tell an error from a real zero. `strtol` with an end pointer can: for `"abc"` it reports that no digits were used.',
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    printf("atoll(\\"9000000000\\") = %lld\\n", atoll("9000000000"));
    printf("atol(\\"42abc\\")       = %ld\\n", atol("42abc"));
    printf("atol(\\"abc\\")         = %ld\\n", atol("abc"));
    printf("atol(\\"0\\")           = %ld\\n", atol("0"));

    const char *s = "abc";
    char *end;
    long v = strtol(s, &end, 10);
    printf("strtol(\\"abc\\") = %ld, digits used: %s\\n", v, end == s ? "none" : "some");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: ['Using them on user input: out-of-range input is undefined behaviour and bad input looks like 0. Use [[fn:strtol-strtod|strtol]] or [[fn:strtoul-strtoll-strtoull|strtoll]] and check `errno` and the end pointer.'] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:atoi-atof|atoi, atof]]; [[fn:strtol-strtod|strtol]]; [[fn:strtoul-strtoll-strtoull|strtoll]].' },
    ],
  },
];
