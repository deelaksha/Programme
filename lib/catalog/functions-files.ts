import type { CatalogFamily } from './types';

export const FILE_FAMILY: CatalogFamily = {
  title: 'Files',
  blurb: 'Open, read, write, move around in, check, rename and delete files through `FILE *` streams from [[hdr:stdio-h]].',
  items: [
    // ── fopen, fclose ──
    {
      slug: 'fopen-fclose',
      name: 'fopen, fclose',
      summary: '`fopen` opens a file and gives you a `FILE *` stream, or `NULL` with the reason in `errno`; `fclose` flushes the stream and releases it.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`FILE *fopen(const char *name, const char *mode)`'],
        ['Returns', 'a stream, or `NULL` on failure (reason in `errno`)'],
        ['Close', '`int fclose(FILE *f)`: 0, or `EOF` if the final flush failed'],
        ['Since', 'C89; the `x` mode since C11'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'A program cannot read a file by its name alone: the operating system has to find it, check permissions and hand out a connection to it. `fopen` does all that and wraps the connection in a `FILE` object with a buffer, a position and two status flags, the same kind of object as `stdin` and `stdout` ([[standard-streams]], [[streams-buffers]]). Every other function on this page then works with the `FILE *` it returns. The lesson section [[fopen-fclose|Opening and closing files]] shows the basics; this card goes into the details.' },

        { t: 'sub', text: 'The prototype, part by part' },
        { t: 'code', code: 'FILE *fopen(const char *name, const char *mode);\nint fclose(FILE *f);\n\nFILE *f = fopen("data.txt", "r");\nif (f == NULL) { perror("data.txt"); return 1; }\n/* ... use f ... */\nfclose(f);' },
        { t: 'table', head: ['Part', 'Meaning'], rows: [
          ['`const char *name`', 'The file name, relative to the program\'s current directory, or an absolute path such as `/tmp/log.txt`.'],
          ['`const char *mode`', 'A short **string** (double quotes) saying what you want to do: `"r"`, `"w"`, `"a"`, optionally followed by `+`, `b` and `x`. Passing `\'r\'` (a character) is a bug.'],
          ['return `FILE *`', 'A pointer to a stream object that the library allocated. You never look inside it; you pass it to `fgets`, `fprintf`, `fread`, `fclose` and so on.'],
          ['`fclose` return', '0 on success, `EOF` if writing the buffered data failed. After `fclose` the pointer is dead: using it again is undefined behaviour.'],
        ] },

        { t: 'sub', text: 'The modes' },
        { t: 'table', head: ['Mode', 'File must exist?', 'Existing contents', 'Reads / writes go'], rows: [
          ['`"r"`', 'yes', 'kept', 'read only, from the start'],
          ['`"w"`', 'no, created', '**erased** at once', 'write only, from the start'],
          ['`"a"`', 'no, created', 'kept', 'write only, **always at the end**'],
          ['`"r+"`', 'yes', 'kept', 'read and write, from the start'],
          ['`"w+"`', 'no, created', '**erased**', 'read and write'],
          ['`"a+"`', 'no, created', 'kept', 'read anywhere, every write at the end'],
          ['`"wx"`, `"w+x"` (C11)', 'must **not** exist', '—', 'like `w`, but `fopen` fails instead of erasing an existing file'],
          ['add `b`: `"rb"`, `"wb"`, `"ab"`, `"r+b"` = `"rb+"`, `"wbx"` …', 'as without `b`', 'as without `b`', 'binary stream: bytes are passed through unchanged'],
        ] },
        { t: 'list', items: [
          '**Text vs binary.** In a text stream the library may translate line endings: on Windows `\\n` is written as the two bytes `\\r\\n` and read back as `\\n`, and byte 26 (Ctrl+Z) can end the input. On Linux and macOS text and binary streams behave the same. Use `b` for anything that is not text (images, structures written with `fwrite`), so the program is also correct on Windows ([[text-files]], [[binary-files]]).',
          '**`x` (exclusive).** `"wx"` creates the file only if it does not exist yet; the check and the creation happen in one step, so two programs racing to create the same file cannot both succeed. Use it for lock files and to avoid overwriting a user\'s document.',
          '**`"w"` erases immediately**, at `fopen` time, not when you write. Opening the wrong file with `"w"` loses its contents even if you write nothing.',
          '**`"a"` ignores `fseek` for writing**: every write goes to the current end of the file, even if another program appended in between. That makes it the right mode for log files.',
        ] },

        { t: 'sub', text: 'When fopen returns NULL' },
        { t: 'p', text: '`NULL` means no stream was created; calling `fgets` or `fprintf` on it crashes ([[null-pointer]]). The reason is stored in the global `errno` ([[errno-perror]], [[hdr:errno-h]]): `perror("name")` prints `name: ` and the system\'s message on `stderr`, and `strerror(errno)` gives the same message as a string. The C standard does not require `fopen` to set `errno`, but POSIX systems (Linux, macOS) always do.' },
        { t: 'table', head: ['Situation', '`errno` on Linux', 'Message (glibc)'], rows: [
          ['file or a directory on the path does not exist (`"r"`)', '`ENOENT`', '`No such file or directory`'],
          ['no permission to read or create it', '`EACCES`', '`Permission denied`'],
          ['`"wx"` and the file already exists', '`EEXIST`', '`File exists`'],
          ['the name is a directory and the mode writes', '`EISDIR`', '`Is a directory`'],
          ['too many files open in this process', '`EMFILE`', '`Too many open files`'],
          ['invalid mode string such as `"rw"`', '`EINVAL`', '`Invalid argument`'],
        ] },
        { t: 'example', id: 'functions/fopen-fclose-1', title: 'Write a file, read it back, delete it', explain: '`"w"` creates `fruit.txt`, `fprintf` ([[fn:fprintf]]) writes two lines into the stream\'s buffer, and `fclose` pushes them to the file. `"r"` opens it again and [[fn:fgets]] reads it line by line. `remove` deletes the file at the end, so running the program twice gives the same output.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = fopen("fruit.txt", "w");
    if (f == NULL) {
        perror("fruit.txt");
        return 1;
    }
    fprintf(f, "apple %d\\n", 3);
    fprintf(f, "pear %d\\n", 5);
    if (fclose(f) == EOF) {
        perror("closing fruit.txt");
        return 1;
    }

    f = fopen("fruit.txt", "r");
    if (f == NULL) {
        perror("fruit.txt");
        return 1;
    }
    char line[64];
    while (fgets(line, sizeof line, f) != NULL)
        printf("read: %s", line);
    fclose(f);

    remove("fruit.txt");
    return 0;
}
`, tryThis: ['Open the file the second time with `"a"` and write a third line before reading it with `"r"`.', 'Change the second `"r"` to `"w"`: the file is erased and the loop reads nothing.'] },
        { t: 'example', id: 'functions/fopen-fclose-2', title: 'Why fopen failed', explain: 'Each failing call returns `NULL` and leaves a different reason in `errno`; `strerror` turns it into text (the messages are glibc\'s). The missing directory gives `ENOENT`. `"wx"` on a file that already exists refuses with `EEXIST` instead of erasing it. Opening a directory (`.`) for writing gives `EISDIR`. `errno` is set to 0 before each call so that an old value cannot be mistaken for the new one.',
          code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

static void try_open(const char *name, const char *mode)
{
    errno = 0;
    FILE *f = fopen(name, mode);
    if (f == NULL) {
        printf("fopen(\\"%s\\", \\"%s\\") failed: %s\\n", name, mode, strerror(errno));
        return;
    }
    printf("fopen(\\"%s\\", \\"%s\\") succeeded\\n", name, mode);
    fclose(f);
}

int main(void)
{
    try_open("no/such/dir/a.txt", "r");
    try_open("x-demo.txt", "wx");     /* does not exist yet: created */
    try_open("x-demo.txt", "wx");     /* exists now: refused         */
    try_open("x-demo.txt", "w");      /* plain "w" erases it         */
    try_open(".", "w");               /* a directory                 */
    remove("x-demo.txt");
    return 0;
}
`, tryThis: ['Call `try_open("x-demo.txt", "r")` after the `remove` line.', 'Try the invalid mode `"rw"`.'] },
        { t: 'example', id: 'functions/fopen-fclose-3', edge: true, title: 'fclose is where buffered data is written', explain: 'Two streams are open on the same file. After `fputs` the text is only in the writer\'s buffer, so the reader finds an empty file (it sees end of file at once). After `fclose(w)` the data is in the file, and a fresh reader sees it. This is why a program that crashes before closing (or calling [[fn:fflush]]) can lose the last things it wrote. The exact buffering is glibc\'s; the standard only promises that `fclose` and `fflush` write the data.',
          code: `#include <stdio.h>

static void show(const char *when)
{
    FILE *r = fopen("buffered.txt", "r");
    if (r == NULL)
        return;
    char line[32] = "";
    if (fgets(line, sizeof line, r) == NULL)
        printf("%s: file is empty\\n", when);
    else
        printf("%s: file holds %s", when, line);
    fclose(r);
}

int main(void)
{
    FILE *w = fopen("buffered.txt", "w");
    if (w == NULL) {
        perror("buffered.txt");
        return 1;
    }
    fputs("saved\\n", w);
    show("before fclose");
    fclose(w);
    show("after fclose ");
    remove("buffered.txt");
    return 0;
}
`, tryThis: ['Call `fflush(w);` right after `fputs`.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Not checking for `NULL`.** A typo in the name or a missing directory then crashes on the first `fgets`, far from the real problem.',
          '**Using `"w"` to "open" an existing file for changes.** It erases it. Use `"r+"` to change bytes in place, or `"a"` to add at the end.',
          '**Forgetting `fclose`.** The data may stay in the buffer if the program is killed, and a long-running program runs out of file handles (often 1024 per process on Linux).',
          '**Closing twice, or using the stream after `fclose`.** Both are undefined behaviour; set the pointer to `NULL` after closing if it lives on.',
          '**Ignoring the result of `fclose` on a written file.** A full disk is often only noticed at the final flush.',
        ] },
        { t: 'sub', text: 'Related' },
        { t: 'p', text: '`freopen` reconnects an existing stream (often `stdin` or `stdout`) to a file. `fflush` ([[fn:fflush]]) writes the buffer without closing. `tmpfile` opens a temporary file that deletes itself. [[file-errors]] covers checking every file call.' },
        { t: 'uses', items: [
          { icon: 'Settings', title: 'Config files', text: 'Programs open their settings with `"r"` and treat `ENOENT` as "use the defaults".' },
          { icon: 'FileText', title: 'Log files', text: 'Servers open logs with `"a"` so every message lands at the end, even with several writers.' },
          { icon: 'Lock', title: 'Lock files', text: '`"wx"` creates a lock file only if no other copy of the program holds it.' },
        ] },
      ],
    },

    // ── fgetc, fputc ──
    {
      slug: 'fgetc-fputc',
      name: 'fgetc, fputc',
      summary: 'Read or write one byte on any stream. `fgetc` returns an `int`: the byte as 0–255, or `EOF` at end of file or on error.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int fgetc(FILE *f)`, `int fputc(int c, FILE *f)`'],
        ['Returns', 'fgetc: 0–255 or `EOF`; fputc: the byte written or `EOF`'],
        ['Macro versions', '`getc`, `putc` (same behaviour)'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Many file jobs are naturally one byte at a time: copying, counting, converting line endings, looking for a marker byte. `fgetc` and `fputc` are [[fn:getchar]] and [[fn:putchar]] for any stream: `getchar()` is `fgetc(stdin)` and `putchar(c)` is `fputc(c, stdout)`. They are fast because they normally only touch the stream\'s buffer; the system call happens once per buffer refill.' },
        { t: 'sub', text: 'Why fgetc returns int' },
        { t: 'p', text: 'A byte can have any of 256 values, and `fgetc` also needs a 257th answer: "nothing more". So it returns an `int`: the byte converted to `unsigned char` (0 to 255), or `EOF`, a negative constant (-1 with glibc) that can never be a byte ([[eof]]). Keep the result in an `int` until you have compared it with `EOF`.' },
        { t: 'code', code: 'int c;                               /* int, not char */\nwhile ((c = fgetc(f)) != EOF)\n    fputc(c, out);\nif (ferror(f))\n    perror("reading");' },
        { t: 'list', items: [
          'With `char c` and a signed `char` (x86-64), the byte 255 becomes -1 and compares equal to `EOF`: the loop stops early in the middle of a binary file.',
          'With an unsigned `char` (ARM Linux), `c` can never be -1, so the loop never ends ([[char-signedness]]).',
          '`EOF` is returned both at end of file and on a read error; `feof` and `ferror` tell which, afterwards.',
        ] },
        { t: 'sub', text: 'fputc' },
        { t: 'p', text: '`fputc(c, f)` converts `c` to `unsigned char` (keeps the low 8 bits) and writes that byte. It returns the byte written, as an `int` 0–255, or `EOF` if writing failed and the error indicator is set. Like every write, the byte first goes into the stream\'s buffer.' },
        { t: 'example', id: 'functions/fgetc-fputc-1', title: 'Copy a file byte by byte', explain: 'The program writes three short lines with `fputc` (one call per character) into a temporary file, rewinds it, and copies it back to `stdout` with `fgetc`/`fputc`, counting bytes and newlines. `fgetc` returns `EOF` after the 15th byte; `ferror` is then 0, so it was a normal end of file.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL) {
        perror("tmpfile");
        return 1;
    }
    const char *text = "red\\ngreen\\nblue\\n";
    for (const char *p = text; *p != '\\0'; p++)
        fputc(*p, f);
    rewind(f);

    int c, bytes = 0, lines = 0;
    while ((c = fgetc(f)) != EOF) {
        fputc(c, stdout);
        bytes++;
        if (c == '\\n')
            lines++;
    }
    printf("%d bytes, %d lines, ferror = %d\\n", bytes, lines, ferror(f));
    fclose(f);
    return 0;
}
`, tryThis: ['Write `fputc(toupper(c), stdout)` (add `<ctype.h>`) to copy in capitals.', 'Remove the last `\\n` from the text.'] },
        { t: 'example', id: 'functions/fgetc-fputc-2', edge: true, title: 'The byte 255 stored in a char', explain: 'The file holds 4 bytes: 65, 255, 66, 10. Reading into an `int`, all 4 arrive. Reading into a `char` on x86-64 (where `char` is signed), the byte 255 becomes -1, equals `EOF`, and the loop stops after 1 byte. The last line shows that `fputc` keeps only the low 8 bits: 321 is 256 + 65, so it writes `A` and returns 65.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputc(65, f);
    fputc(255, f);
    fputc(66, f);
    fputc('\\n', f);

    rewind(f);
    int count = 0, i;
    while ((i = fgetc(f)) != EOF)
        count++;
    printf("int variable:  %d bytes read\\n", count);

    rewind(f);
    count = 0;
    char ch;
    while ((ch = fgetc(f)) != EOF)    /* bug: 255 becomes -1 */
        count++;
    printf("char variable: %d bytes read\\n", count);

    int r = fputc(321, stdout);
    printf("\\nfputc(321) returned %d\\n", r);
    fclose(f);
    return 0;
}
`, tryThis: ['Change `char ch` to `unsigned char ch` and predict what happens (gcc may now warn that the comparison is always true).'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Storing the result in a `char`** before comparing with `EOF` (see above).',
          '**Calling `fgetc` twice per loop**, once in the condition and once in the body: every other byte is lost.',
          '**Passing a side effect to `getc`/`putc`**: they may be macros that evaluate the stream argument more than once, so `getc(files[i++])` is unsafe. `fgetc`/`fputc` are real functions.',
        ] },
        { t: 'sub', text: 'Related' },
        { t: 'p', text: '`ungetc` pushes a byte back after `fgetc`. For whole lines use [[fn:fgets]] and `fputs`; for blocks of bytes `fread` and `fwrite` are much faster than a loop of single calls.' },
        { t: 'uses', items: [
          { icon: 'FileText', title: 'Filters', text: 'Tools like `tr`, `wc` and line-ending converters are a `fgetc`/`fputc` loop with a small change in the middle.' },
          { icon: 'Search', title: 'Simple lexers', text: 'Tokenizers read source code one character at a time with `fgetc`, often together with `ungetc`.' },
        ] },
      ],
    },

    // ── fputs ──
    {
      slug: 'fputs',
      name: 'fputs',
      summary: 'Writes a string to a stream exactly as it is, **without** adding a newline (unlike `puts`).',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int fputs(const char *s, FILE *f)`'],
        ['Returns', 'a non-negative value, or `EOF` on error'],
        ['Adds newline?', 'no (`puts` does)'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Writing a fixed piece of text does not need a format string. `fputs(s, f)` copies the bytes of `s` up to (not including) its `\\0` into the stream, nothing more. It is the partner of [[fn:fgets]]: a line read with `fgets` still ends in `\\n`, and `fputs` writes it back unchanged, so `while (fgets(...)) fputs(...)` copies a text file exactly.' },
        { t: 'sub', text: 'fputs vs puts vs fprintf' },
        { t: 'table', head: ['Call', 'Stream', 'Adds `\\n`', 'Interprets `%`'], rows: [
          ['`puts(s)`', '`stdout` only', '**yes**', 'no'],
          ['`fputs(s, f)`', 'any', 'no', 'no'],
          ['`fprintf(f, "%s", s)`', 'any', 'no', 'yes (in the format)'],
          ['`fprintf(f, s)`', 'any', 'no', '**yes, in `s`**: a bug if `s` comes from input'],
        ] },
        { t: 'p', text: 'The asymmetry is historical: [[fn:puts]] adds a newline, `fputs` does not, and neither does `fgets` remove one. Note also the argument order: the string comes first and the stream last, the opposite of [[fn:fprintf]].' },
        { t: 'example', id: 'functions/fputs-1', title: 'Building one line from pieces', explain: 'The three `fputs` calls add no newlines, so `alpha`, `, ` and `beta` end up on one line; the explicit `"\\n"` ends it. `puts` writes `gamma` and adds its own newline. `fputs` to `stdout` works like any other stream.',
          code: `#include <stdio.h>

int main(void)
{
    fputs("alpha", stdout);
    fputs(", ", stdout);
    fputs("beta", stdout);
    fputs("\\n", stdout);
    puts("gamma");
    fputs("delta\\n", stdout);
    return 0;
}
`, tryThis: ['Replace every `fputs(x, stdout)` with `puts(x)` and count the lines.'] },
        { t: 'example', id: 'functions/fputs-2', title: 'Copy lines through a file', explain: 'Each line from `stdin` is read with `fgets` (newline kept) and written to a temporary file with `fputs` (nothing added), then copied back to `stdout`. The output equals the input byte for byte, including the last line that has no newline.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    char line[128];
    while (fgets(line, sizeof line, stdin) != NULL)
        if (fputs(line, f) == EOF) {
            perror("writing");
            return 1;
        }
    rewind(f);
    while (fgets(line, sizeof line, f) != NULL)
        fputs(line, stdout);
    fputs("[end]\\n", stdout);
    fclose(f);
    return 0;
}
`, stdin: 'first\nsecond\nno newline', tryThis: ['Replace the second `fputs(line, stdout)` with `puts(line)`: every line gets an extra blank line, except the last.'] },
        { t: 'example', id: 'functions/fputs-3', edge: true, title: 'A percent sign is just a character', explain: 'The text `100% done, 50%d left` contains `%` signs. `fputs` writes them unchanged. Passing the same text as a format to `printf` would treat `%d` as a conversion with no argument, which is undefined behaviour (and gcc warns with `-Wformat-security`), so the safe form is `printf("%s", s)`.',
          code: `#include <stdio.h>

int main(void)
{
    char msg[64];
    if (fgets(msg, sizeof msg, stdin) == NULL)
        return 1;
    fputs(msg, stdout);
    printf("%s", msg);       /* also safe: the text is an argument */
    return 0;
}
`, stdin: '100% done, 50%d left\n' },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Expecting a newline**: replacing `puts(s)` with `fputs(s, f)` joins all lines into one.',
          '**Argument order**: `fputs(f, s)` passes a `FILE *` where a string is expected, and the compiler complains (a warning in gcc 13, an error from gcc 14); the string comes first.',
          '**Testing `== 0` for success**: the standard only promises a non-negative value; glibc returns a positive number. Test `== EOF` for failure.',
        ] },
        { t: 'uses', items: [
          { icon: 'FileText', title: 'Writing reports', text: 'Fixed headers and separators are written with `fputs`, the variable parts with `fprintf`.' },
          { icon: 'Terminal', title: 'Messages on stderr', text: '`fputs("usage: prog FILE\\n", stderr)` prints a fixed message without a format string.' },
        ] },
      ],
    },

    // ── ungetc ──
    {
      slug: 'ungetc',
      name: 'ungetc',
      summary: 'Pushes one character back onto an input stream, so that the next read returns it again; the way to "peek" at input.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int ungetc(int c, FILE *f)`'],
        ['Returns', '`c` (as `unsigned char`), or `EOF` if it cannot be pushed back'],
        ['Guaranteed', '**one** character of pushback'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Often you only know a token has ended after reading one character too many: a number ends at the first non-digit, a word at the first space. That extra character belongs to the next token. `ungetc(c, f)` gives it back, so the next `fgetc`, `fgets` or `fscanf` sees it first. [[fn:scanf]] does exactly this internally: `scanf("%d")` on `42x` reads the `x`, pushes it back and leaves it in the stream.' },
        { t: 'sub', text: 'How it works inside' },
        { t: 'list', items: [
          'The character goes into a small pushback area of the `FILE` object, **not** into the file. The file on disk never changes, and the pushed character does not have to be the one that was read.',
          'The next read returns pushed-back characters first, most recent first, then continues with the stream.',
          'Only **one** pushback is guaranteed. glibc allows more, but a portable program pushes back at most one character between reads.',
          '`ungetc(EOF, f)` does nothing and returns `EOF`, so pushing back the result of a failed `fgetc` is harmless.',
          'A successful `ungetc` clears the end-of-file indicator. On a binary stream it also moves the position (`ftell`) back by one; on a text stream the position is unspecified until the pushed-back character has been read again.',
          '`fseek`, `fsetpos` and `rewind` throw away anything pushed back.',
        ] },
        { t: 'example', id: 'functions/ungetc-1', title: 'Splitting input into numbers and words', explain: 'The loop peeks at one character. If it is a digit, it pushes it back and lets `fscanf("%d")` read the whole number; otherwise it reads a word character by character and pushes back the first character that does not belong to it. `ab12cd 7` is split into `ab`, `12`, `cd` and `7` without any character being lost.',
          code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    int c;
    while ((c = fgetc(stdin)) != EOF) {
        if (isspace(c))
            continue;
        if (isdigit(c)) {
            ungetc(c, stdin);               /* let fscanf see the digit */
            int n;
            if (fscanf(stdin, "%d", &n) == 1)
                printf("number %d\\n", n);
        } else if (isalpha(c)) {
            printf("word   ");
            while (c != EOF && isalpha(c)) {
                putchar(c);
                c = fgetc(stdin);
            }
            putchar('\\n');
            ungetc(c, stdin);               /* belongs to the next token */
        }                                   /* other symbols are skipped */
    }
    return 0;
}
`, stdin: 'ab12cd 7\n', tryThis: ['Remove the `ungetc` in the word branch: the first digit of `12` disappears.'] },
        { t: 'example', id: 'functions/ungetc-2', edge: true, title: 'The pushback lives in the stream, not in the file', explain: 'The file holds `abc`. After reading `a`, the program pushes back a **different** character, `Z`. `ftell` goes from 1 back to 0 (a `tmpfile` is a binary stream). The next read returns `Z`, then the stream continues with `b`. After `rewind` the pushback is gone and the file still starts with `a`: it was never modified. `ungetc(EOF)` returns `EOF` and does nothing.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputs("abc", f);
    rewind(f);

    int c = fgetc(f);
    printf("read %c, position %ld\\n", c, ftell(f));
    ungetc('Z', f);
    printf("pushed back Z, position %ld\\n", ftell(f));
    c = fgetc(f);
    printf("read %c\\n", c);
    c = fgetc(f);
    printf("read %c\\n", c);

    rewind(f);
    printf("after rewind the file starts with %c\\n", fgetc(f));
    printf("ungetc(EOF) returned %d\\n", ungetc(EOF, f));
    fclose(f);
    return 0;
}
`, tryThis: ['Call `ungetc` twice in a row before reading: glibc accepts it, but the standard does not promise it.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Relying on more than one pushback.** It works with glibc but may fail elsewhere; restructure the code to need only one.',
          '**Expecting the file to change.** `ungetc` only affects what this stream reads next.',
          '**Seeking after `ungetc`** and expecting the character to survive: `fseek` and `rewind` discard it.',
        ] },
        { t: 'uses', items: [
          { icon: 'Search', title: 'Lexers and parsers', text: 'Compilers and calculators read one character too far to find the end of a token, then give it back with `ungetc`.' },
          { icon: 'FileText', title: 'Format detection', text: 'A reader peeks at the first byte of a file to decide whether it is JSON (`{`) or something else, then pushes it back.' },
        ] },
      ],
    },

    // ── fread, fwrite ──
    {
      slug: 'fread-fwrite',
      name: 'fread, fwrite',
      summary: 'Copy blocks of raw bytes between memory and a stream; both return how many **complete items** they transferred.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`size_t fread(void *p, size_t size, size_t n, FILE *f)`'],
        ['Write', '`size_t fwrite(const void *p, size_t size, size_t n, FILE *f)`'],
        ['Returns', 'number of complete items, `n` on full success'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Text functions convert: `fprintf("%d")` turns an `int` into digits and `fscanf` turns digits back into an `int`. For images, sound, saved game states or arrays of measurements, that conversion is slow and can lose precision. `fwrite` copies the bytes of an object exactly as they are in memory, and `fread` copies them back ([[binary-files]]).' },
        { t: 'sub', text: 'The prototype, part by part' },
        { t: 'code', code: 'size_t fread(void *p, size_t size, size_t n, FILE *f);\n\nstruct rec recs[10];\nsize_t got = fread(recs, sizeof recs[0], 10, f);   /* up to 10 records */' },
        { t: 'table', head: ['Part', 'Meaning'], rows: [
          ['`void *p`', 'Where the bytes come from (`fwrite`) or go to (`fread`). Any object\'s address works: an array, a struct, a single `int`.'],
          ['`size_t size`', 'The size of **one item** in bytes, usually `sizeof` of the element ([[sizeof]]).'],
          ['`size_t n`', 'How many items. The total is `size * n` bytes.'],
          ['return `size_t`', 'How many **complete** items were transferred. Less than `n` means end of file or an error; check `feof`/`ferror` to find out which.'],
        ] },
        { t: 'sub', text: 'Counting items, and short reads' },
        { t: 'p', text: '`fread` returns items, not bytes. A file of 10 bytes read with `fread(p, 4, 10, f)` gives 2: two complete 4-byte items. The last 2 bytes are consumed too, but they do not count, and the standard leaves the contents of that partial item indeterminate. When you need to know every byte (copying, checksums), read with item size 1: `fread(buf, 1, sizeof buf, f)` returns the byte count.' },
        { t: 'list', items: [
          'If `size` or `n` is 0, both functions return 0 and do nothing.',
          'A short count from `fread` is normal at the end of a file; it is not an error by itself. Loop while the count is greater than 0, then check `ferror`.',
          'A short count from `fwrite` is always an error (disk full, closed pipe).',
          'Open binary files with `b` in the mode (`"rb"`, `"wb"`): on Windows a text stream would turn byte 10 into 13 10 and corrupt the data.',
        ] },
        { t: 'example', id: 'functions/fread-fwrite-1', title: 'Saving and loading an array of records', explain: 'Three `struct point` records are written with a single `fwrite`; on x86-64 each takes 8 bytes (two 4-byte `int`s), so the file has 24 bytes. `fread` asks for up to 10 records and gets 3. Then the program jumps straight to record 1 with `fseek(f, 1 * sizeof(struct point), SEEK_SET)`: with fixed-size records, record k starts at byte k × size.',
          code: `#include <stdio.h>

struct point {
    int x, y;
};

int main(void)
{
    struct point out[3] = { {1, 2}, {30, 40}, {-5, 6} };
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    size_t written = fwrite(out, sizeof out[0], 3, f);
    printf("wrote %zu records, %ld bytes\\n", written, ftell(f));

    rewind(f);
    struct point in[10];
    size_t got = fread(in, sizeof in[0], 10, f);
    printf("read %zu records\\n", got);
    for (size_t i = 0; i < got; i++)
        printf("  (%d, %d)\\n", in[i].x, in[i].y);

    struct point one;
    fseek(f, 1 * (long)sizeof(struct point), SEEK_SET);
    if (fread(&one, sizeof one, 1, f) == 1)
        printf("record 1 alone: (%d, %d)\\n", one.x, one.y);
    fclose(f);
    return 0;
}
`, tryThis: ['Read record 2 instead of record 1.', 'Add a `char name[5]` member and print `sizeof(struct point)`: padding ([[struct-padding]]) makes it larger than the sum.'] },
        { t: 'example', id: 'functions/fread-fwrite-2', edge: true, title: 'A short read counts items, not bytes', explain: 'The file holds 10 bytes. Reading with item size 4 returns **2**, not 2.5: the last 2 bytes form an incomplete item and are not counted, and `feof` is now 1. Reading the same file with item size 1 returns 10, the exact byte count. A third read at the end returns 0.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fwrite("0123456789", 1, 10, f);

    char buf[64];
    rewind(f);
    size_t items = fread(buf, 4, 10, f);
    printf("fread(buf, 4, 10) = %zu, feof = %d\\n", items, feof(f));

    rewind(f);
    size_t bytes = fread(buf, 1, sizeof buf, f);
    printf("fread(buf, 1, 64) = %zu, feof = %d\\n", bytes, feof(f));

    size_t more = fread(buf, 1, sizeof buf, f);
    printf("again at the end  = %zu\\n", more);
    fclose(f);
    return 0;
}
`, tryThis: ['Write 12 bytes instead of 10 and predict the first result.'] },
        { t: 'example', id: 'functions/fread-fwrite-3', title: 'Copying in blocks', explain: 'The standard copy loop: read up to 8 bytes at a time with item size 1, write exactly as many bytes as were read, stop when `fread` returns 0, then check `ferror`. The 26 letters are copied in blocks of 8, 8, 8 and 2. Real programs use a buffer of 4096 bytes or more.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *src = tmpfile(), *dst = tmpfile();
    if (src == NULL || dst == NULL)
        return 1;
    fputs("abcdefghijklmnopqrstuvwxyz", src);
    rewind(src);

    char buf[8];
    size_t n, total = 0;
    while ((n = fread(buf, 1, sizeof buf, src)) > 0) {
        printf("block of %zu\\n", n);
        if (fwrite(buf, 1, n, dst) != n) {
            perror("writing");
            return 1;
        }
        total += n;
    }
    if (ferror(src))
        perror("reading");
    printf("copied %zu bytes\\n", total);

    rewind(dst);
    char check[32] = "";
    fread(check, 1, sizeof check - 1, dst);
    printf("copy: %s\\n", check);
    fclose(src);
    fclose(dst);
    return 0;
}
`, tryThis: ['Change the buffer to 5 bytes.'] },

        { t: 'sub', text: 'Portability of binary files' },
        { t: 'p', text: 'The bytes `fwrite` produces depend on the machine: the size of `int` and `long`, the byte order ([[endianness]]) and the padding between struct members ([[struct-padding]]). A file written by one program on x86-64 Linux reads back correctly in the same program there, but not necessarily on another platform or after a compiler change. Never `fwrite` a struct that contains pointers: the addresses mean nothing in the next run. Exchange formats (PNG, ZIP, WAV) define each field\'s size and byte order and are written field by field.' },
        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Treating the result as bytes** when the item size is not 1.',
          '**Swapping `size` and `n`**: `fread(p, 10, 1, f)` returns 0 or 1, so a 7-byte file reads as "nothing".',
          '**Passing `sizeof p` of a pointer** instead of the size of what it points to: 8 bytes on x86-64, whatever the array size.',
          '**Writing a struct with pointers** or with `char *` strings: only the address is saved, not the text.',
        ] },
        { t: 'uses', items: [
          { icon: 'Database', title: 'Record files', text: 'Simple databases store fixed-size records and use `fseek` to jump to record k.' },
          { icon: 'Image', title: 'Media files', text: 'Image and audio loaders `fread` the header bytes, then the pixel or sample data in large blocks.' },
        ] },
      ],
    },

    // ── fseek, ftell, rewind ──
    {
      slug: 'fseek-ftell-rewind',
      name: 'fseek, ftell, rewind',
      summary: 'Query and move a stream\'s **position**, the byte offset where the next read or write happens.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int fseek(FILE *f, long off, int whence)`'],
        ['Returns', 'fseek: 0 or non-zero; ftell: position or `-1L`'],
        ['whence', '`SEEK_SET`, `SEEK_CUR`, `SEEK_END`'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Reading and writing normally move forward through a file. But you often need to jump: go back to the start to read what you just wrote, skip a header, read record 1000 without reading 999 others, or find the size of a file. Each stream keeps a position that every read and write advances; these three functions query and move it ([[file-position]]).' },
        { t: 'table', head: ['Call', 'Effect'], rows: [
          ['`ftell(f)`', 'current position as a `long`, or `-1L` with `errno` set on failure'],
          ['`fseek(f, off, SEEK_SET)`', 'move to `off` bytes from the start'],
          ['`fseek(f, off, SEEK_CUR)`', 'move `off` bytes from the current position (negative goes back)'],
          ['`fseek(f, off, SEEK_END)`', 'move relative to the end of the file; `fseek(f, 0, SEEK_END)` goes to the end'],
          ['`rewind(f)`', 'same as `fseek(f, 0, SEEK_SET)`, but returns nothing and also clears the error indicator'],
        ] },
        { t: 'p', text: 'A successful `fseek` (and `rewind`) clears the end-of-file indicator and discards any `ungetc` pushback. `fseek` returns 0 on success and a non-zero value when the request is impossible, for example a position before the start of the file (glibc sets `errno` to `EINVAL`). Streams that are not files, such as a pipe or a terminal, cannot seek at all (`ESPIPE`).' },

        { t: 'sub', text: 'Text vs binary streams' },
        { t: 'p', text: 'On a **binary** stream the position is a plain byte count, and any offset works with `SEEK_SET` and `SEEK_CUR`. (The standard even allows a binary stream not to support `SEEK_END` meaningfully; real systems all do.) On a **text** stream the standard is stricter, because a line ending may be stored as two bytes (Windows) while the program sees one:' },
        { t: 'list', items: [
          '`ftell` returns a value that only `fseek(f, value, SEEK_SET)` understands; it is not necessarily a byte count.',
          'The only portable calls are `fseek(f, 0, any)` and `fseek(f, value_from_ftell, SEEK_SET)`.',
          'On Linux and macOS text and binary streams are identical, so every offset works; code that does arithmetic on text positions may still break on Windows.',
        ] },
        { t: 'p', text: 'When a stream is open for update (`"r+"`, `"w+"`, `"a+"`), C requires an `fseek`, `fsetpos`, `rewind` or `fflush` between a write and a following read, and a positioning call between a read and a following write (unless the read hit the end of file).' },
        { t: 'example', id: 'functions/fseek-ftell-rewind-1', title: 'Size of a file, and the last bytes', explain: 'After writing 13 bytes the position is 13. `fseek(f, 0, SEEK_END)` + `ftell` gives the size, 13. `fseek(f, -6, SEEK_END)` moves 6 bytes before the end, so `fgets` reads `world!`. `fseek(f, 2, SEEK_SET)` and then `SEEK_CUR` by 3 lands on position 5, the comma. `rewind` returns to the first byte.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputs("Hello, world!", f);
    printf("after writing: position %ld\\n", ftell(f));

    fseek(f, 0, SEEK_END);
    printf("size: %ld bytes\\n", ftell(f));

    char tail[16];
    fseek(f, -6, SEEK_END);
    if (fgets(tail, sizeof tail, f) != NULL)
        printf("last 6 bytes: %s\\n", tail);

    fseek(f, 2, SEEK_SET);
    fseek(f, 3, SEEK_CUR);
    printf("position %ld holds '%c'\\n", ftell(f), fgetc(f));

    rewind(f);
    printf("after rewind: '%c'\\n", fgetc(f));
    fclose(f);
    return 0;
}
`, tryThis: ['Use `fseek(f, -1, SEEK_CUR)` after a `fgetc` to read the same byte again.'] },
        { t: 'example', id: 'functions/fseek-ftell-rewind-2', title: 'Overwriting a record in place', explain: 'The file holds 4 scores of 4-byte `int`s (16 bytes). To change score 2, the program seeks to byte 2 × 4 = 8 and writes one `int`; the other scores are untouched. A `rewind` is required between that write and the following read, because the stream is used in both directions.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    int scores[4] = { 10, 20, 30, 40 };
    fwrite(scores, sizeof scores[0], 4, f);

    int fixed = 99;
    if (fseek(f, 2 * (long)sizeof(int), SEEK_SET) != 0) {
        perror("fseek");
        return 1;
    }
    fwrite(&fixed, sizeof fixed, 1, f);

    rewind(f);                                   /* switch from writing to reading */
    int back[4];
    size_t n = fread(back, sizeof back[0], 4, f);
    for (size_t i = 0; i < n; i++)
        printf("score %zu: %d\\n", i, back[i]);
    fclose(f);
    return 0;
}
`, tryThis: ['Change score 0 and score 3 as well.'] },
        { t: 'example', id: 'functions/fseek-ftell-rewind-3', edge: true, title: 'Seeking before the start, and past the end', explain: 'Seeking to -1 is impossible: `fseek` returns non-zero (-1 with glibc) and the position stays 3. Seeking **past** the end is allowed: the next write at position 6 leaves a gap, and on POSIX systems the gap reads back as zero bytes, so the file is `a b c 0 0 0 Z` (7 bytes). The C standard itself does not describe what the gap contains.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputs("abc", f);

    int r = fseek(f, -1, SEEK_SET);
    printf("fseek to -1 returned %d, position still %ld\\n", r, ftell(f));

    fseek(f, 6, SEEK_SET);              /* 3 bytes past the end */
    fputc('Z', f);
    fseek(f, 0, SEEK_END);
    printf("size now %ld bytes:", ftell(f));

    rewind(f);
    int c;
    while ((c = fgetc(f)) != EOF)
        printf(" %d", c);
    printf("\\n");
    fclose(f);
    return 0;
}
`, tryThis: ['Seek to 1000 before writing: the file grows to 1001 bytes.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Ignoring the return value of `fseek`.** On a pipe or `stdin` from a terminal it fails, and the program silently reads from the wrong place.',
          '**Using `ftell` as a file size for huge files.** `long` is 32 bits on Windows, so files over 2 GiB overflow; POSIX offers `ftello`/`fseeko` with `off_t`.',
          '**Reading right after writing on an update stream** without a seek or `fflush` in between: undefined behaviour.',
          '**Expecting `rewind` to report errors**: it returns `void`. Use `fseek(f, 0, SEEK_SET)` when you need to check.',
        ] },
        { t: 'uses', items: [
          { icon: 'Database', title: 'Random access', text: 'Record files, indexes and archive formats jump straight to an offset stored in a header.' },
          { icon: 'FileText', title: 'Re-reading a file', text: '`rewind` lets a program make two passes over a file: one to count, one to process.' },
        ] },
      ],
    },

    // ── feof, ferror, clearerr ──
    {
      slug: 'feof-ferror-clearerr',
      name: 'feof, ferror, clearerr',
      summary: 'Read a stream\'s two status flags: end-of-file and error. They explain **why** a read already failed; they do not predict the next one.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int feof(FILE *f)`, `int ferror(FILE *f)`'],
        ['Returns', 'non-zero if the flag is set, else 0'],
        ['Reset', '`void clearerr(FILE *f)` clears both flags'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'When `fgetc` returns `EOF`, `fgets` returns `NULL` or `fread` returns a short count, there are two possible reasons: the file ended normally, or something went wrong (a disk error, a stream that was not opened for reading). The return value is the same in both cases. Each stream therefore keeps two flags, and these functions read them ([[eof]], [[file-errors]]).' },
        { t: 'table', head: ['Flag', 'Set when', 'Cleared by'], rows: [
          ['end-of-file', 'a read **tried** to go past the end', '`clearerr`, `rewind`, a successful `fseek`, `ungetc`'],
          ['error', 'a read or write failed', '`clearerr`, `rewind`'],
        ] },
        { t: 'p', text: 'Both flags are **sticky**: once set, they stay set. While the end-of-file flag is set, input functions return `EOF` at once, even if the file has grown in the meantime (glibc behaves this way since version 2.28, as the standard requires).' },

        { t: 'sub', text: 'Why while (!feof(f)) is wrong' },
        { t: 'p', text: 'Reading the last line of a file does **not** set the end-of-file flag: the read stopped at the newline and did not try to go further. Only the next read fails and sets it. So a loop that tests `feof` first runs the body once more after the last line, with a read that failed and a buffer that still holds the previous line.' },
        { t: 'code', code: '/* wrong */                           /* right */\nwhile (!feof(f)) {                   while (fgets(line, sizeof line, f) != NULL) {\n    fgets(line, sizeof line, f);         use(line);\n    use(line);                       }\n}                                    if (ferror(f)) perror("reading");' },
        { t: 'p', text: 'The rule: loop on the result of the read function, and use `feof`/`ferror` **after** the loop to find out why it stopped. The Files lesson has an exercise on exactly this bug ([[text-files]]).' },
        { t: 'example', id: 'functions/feof-ferror-clearerr-1', title: 'The last line counted twice', explain: 'The file holds 2 lines. The `feof` loop runs 3 times: after `second` the flag is still 0, so the body runs again, `fgets` fails, and the stale buffer `second` is used a second time. The correct loop stops after 2 lines, and `feof` = 1, `ferror` = 0 afterwards say that the file simply ended.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return 1;
    fputs("first\\nsecond\\n", f);
    char line[32];

    rewind(f);
    int n = 0;
    while (!feof(f)) {                          /* wrong */
        fgets(line, sizeof line, f);
        printf("feof loop, pass %d: %s", ++n, line);
    }

    rewind(f);                                  /* also clears the flags */
    n = 0;
    while (fgets(line, sizeof line, f) != NULL) /* right */
        printf("fgets loop, line %d: %s", ++n, line);
    printf("after the loop: feof = %d, ferror = %d\\n", feof(f) != 0, ferror(f) != 0);
    fclose(f);
    return 0;
}
`, tryThis: ['Remove the final `\\n` from the file: now the `feof` loop happens to work. A program must not depend on that.'] },
        { t: 'example', id: 'functions/feof-ferror-clearerr-2', edge: true, title: 'An error, not an end of file', explain: 'The stream is opened with `"w"`, so reading from it is not allowed. `fgetc` returns `EOF`, but this time `ferror` is 1 and `feof` is 0: it is an error. glibc sets `errno` to `EBADF` (`Bad file descriptor`). `clearerr` resets the flag; the stream is still write-only, so the error comes back on the next read.',
          code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

int main(void)
{
    FILE *f = fopen("wonly.txt", "w");
    if (f == NULL) {
        perror("wonly.txt");
        return 1;
    }
    errno = 0;
    int c = fgetc(f);
    printf("fgetc returned %d: feof = %d, ferror = %d\\n", c, feof(f) != 0, ferror(f) != 0);
    printf("errno says: %s\\n", strerror(errno));

    clearerr(f);
    printf("after clearerr: ferror = %d\\n", ferror(f) != 0);
    fgetc(f);
    printf("after another read: ferror = %d\\n", ferror(f) != 0);
    fclose(f);
    remove("wonly.txt");
    return 0;
}
` },
        { t: 'example', id: 'functions/feof-ferror-clearerr-3', edge: true, title: 'clearerr to read data that arrived later', explain: 'A reader and a writer are open on the same file. The reader reads `ab` and hits the end, so its end-of-file flag is set. The writer then appends `cd`. Because the flag is sticky, the next `fgetc` still returns `EOF` (glibc 2.28 and later). After `clearerr` the reader continues with `c` and `d`. This is how `tail -f` style programs follow a growing log file.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *w = fopen("grow.txt", "w");
    FILE *r = fopen("grow.txt", "r");
    if (w == NULL || r == NULL) {
        perror("grow.txt");
        return 1;
    }
    fputs("ab", w);
    fflush(w);

    int c;
    while ((c = fgetc(r)) != EOF)
        printf("read %c\\n", c);
    printf("end of file reached, feof = %d\\n", feof(r) != 0);

    fputs("cd", w);
    fflush(w);
    printf("data appended; fgetc returns %d (flag still set)\\n", fgetc(r));

    clearerr(r);
    while ((c = fgetc(r)) != EOF)
        printf("read %c\\n", c);

    fclose(w);
    fclose(r);
    remove("grow.txt");
    return 0;
}
`, tryThis: ['Remove the `clearerr` line: `c` and `d` are never read.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**`while (!feof(f))` as a loop condition** (see above).',
          '**Never checking `ferror`**: a read error looks exactly like a short file, and the program silently works on half the data.',
          '**Comparing with 1**: the flags are "non-zero", not necessarily 1. Test `if (feof(f))`.',
          '**Assuming a flag clears itself**: it stays set until `clearerr`, `rewind` or (for end-of-file) a successful `fseek`.',
        ] },
        { t: 'uses', items: [
          { icon: 'FileText', title: 'Log followers', text: '`tail -f` reads to the end, waits, calls `clearerr` and tries again.' },
          { icon: 'ShieldCheck', title: 'Reliable tools', text: 'Copy and backup tools check `ferror` after every loop so that a failing disk is reported, not ignored.' },
        ] },
      ],
    },

    // ── remove, rename ──
    {
      slug: 'remove-rename',
      name: 'remove, rename',
      summary: '`remove` deletes a file by name; `rename` gives a file a new name or moves it. Both return 0 on success.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`int remove(const char *name)`'],
        ['Rename', '`int rename(const char *old, const char *new)`'],
        ['Returns', '0 on success, non-zero on failure (reason in `errno` on POSIX)'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why they exist' },
        { t: 'p', text: 'Programs create files they later have to clean up, and save documents in steps: write a new version, then swap it in. Standard C has no directory functions, but these two operate on file names and work on every system. They work on names only; neither needs the file to be open.' },
        { t: 'sub', text: 'What the standard promises, and what POSIX adds' },
        { t: 'table', head: ['Situation', 'C standard', 'Linux / POSIX'], rows: [
          ['`remove` a file that does not exist', 'non-zero', '-1, `errno` = `ENOENT`'],
          ['`remove` a file that is still open', 'implementation-defined', 'the name disappears at once; the open stream keeps working until closed'],
          ['`remove` an empty directory', 'not covered', 'works (like `rmdir`)'],
          ['`rename` onto an existing file', 'implementation-defined', 'the old target is **replaced**, atomically'],
          ['`rename` to another file system or disk', 'may fail', 'fails with `EXDEV`; copy and remove instead'],
        ] },
        { t: 'p', text: 'Because POSIX `rename` replaces the target in one step, it is the standard way to save a file safely: write the new contents to `name.tmp`, close it, check for errors, then `rename("name.tmp", "name")`. At every moment the file `name` is either the complete old version or the complete new one, even if the power fails in the middle.' },
        { t: 'example', id: 'functions/remove-rename-1', title: 'Create, rename, delete', explain: 'The program creates `draft.txt`, renames it to `final.txt`, and checks with `fopen` which name exists: the old one is gone, the new one holds the text. `remove` deletes it, and a second `remove` fails because the file no longer exists (the `errno` message is glibc\'s).',
          code: `#include <stdio.h>
#include <string.h>
#include <errno.h>

static void check(const char *name)
{
    FILE *f = fopen(name, "r");
    if (f == NULL) {
        printf("%-9s does not exist\\n", name);
        return;
    }
    char line[32] = "";
    fgets(line, sizeof line, f);
    printf("%-9s exists: %s", name, line);
    fclose(f);
}

int main(void)
{
    FILE *f = fopen("draft.txt", "w");
    if (f == NULL) {
        perror("draft.txt");
        return 1;
    }
    fputs("version 1\\n", f);
    fclose(f);

    if (rename("draft.txt", "final.txt") != 0) {
        perror("rename");
        return 1;
    }
    check("draft.txt");
    check("final.txt");

    printf("remove: %d\\n", remove("final.txt"));
    errno = 0;
    int r = remove("final.txt");
    printf("remove again: %d (%s)\\n", r, strerror(errno));
    return 0;
}
`, tryThis: ['Call `check("final.txt")` after the first `remove`.'] },
        { t: 'example', id: 'functions/remove-rename-2', title: 'Saving safely: write a temporary file, then rename', explain: 'The old `settings.txt` says `volume=3`. The new version is written to `settings.tmp` and only after a successful `fclose` is it renamed over `settings.txt`, which replaces the old file in one step (POSIX behaviour; the C standard leaves renaming onto an existing file implementation-defined). If anything fails before the `rename`, the old file is untouched.',
          code: `#include <stdio.h>

static int save(const char *name, int volume)
{
    FILE *f = fopen("settings.tmp", "w");
    if (f == NULL)
        return -1;
    fprintf(f, "volume=%d\\n", volume);
    if (fclose(f) == EOF) {
        remove("settings.tmp");
        return -1;
    }
    return rename("settings.tmp", name);
}

static void show(const char *name)
{
    char line[32] = "";
    FILE *f = fopen(name, "r");
    if (f != NULL) {
        fgets(line, sizeof line, f);
        fclose(f);
    }
    printf("%s: %s", name, line);
}

int main(void)
{
    if (save("settings.txt", 3) != 0)
        return 1;
    show("settings.txt");
    if (save("settings.txt", 7) != 0)
        return 1;
    show("settings.txt");
    FILE *t = fopen("settings.tmp", "r");
    printf("settings.tmp left over: %s\\n", t ? "yes" : "no");
    if (t)
        fclose(t);
    remove("settings.txt");
    return 0;
}
`, tryThis: ['Remove the `rename` and return 0 instead: `settings.txt` never changes after the first save.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Not checking the result.** A failed `remove` or `rename` (permissions, a missing directory) is silent unless you test for non-zero.',
          '**Renaming across file systems**, for example from `/tmp` to the home directory: it fails with `EXDEV` on Linux. Create the temporary file in the same directory as the target.',
          '**Removing a file other code still has open** and expecting that to be portable: on Windows it fails.',
        ] },
        { t: 'uses', items: [
          { icon: 'FileText', title: 'Editors', text: 'Text editors save to a temporary file and `rename` it over the original, so a crash never leaves a half-written document.' },
          { icon: 'HardDrive', title: 'Cleanup', text: 'Programs `remove` their temporary and lock files before exiting.' },
        ] },
      ],
    },

    // ── tmpfile ──
    {
      slug: 'tmpfile',
      name: 'tmpfile',
      summary: 'Creates a temporary file opened for reading and writing in binary mode; it is deleted automatically when closed or when the program ends normally.',
      facts: [
        ['Header', '[[hdr:stdio-h]]'],
        ['Signature', '`FILE *tmpfile(void)`'],
        ['Returns', 'a stream opened with `"wb+"`, or `NULL`'],
        ['Deleted', 'at `fclose` or normal program end'],
        ['Since', 'C89'],
      ],
      body: [
        { t: 'sub', text: 'Why it exists' },
        { t: 'p', text: 'Sometimes a program needs scratch space bigger than it wants to keep in memory, or needs a real `FILE *` to pass to a function: sort data in passes, collect output and read it back, test file-reading code. `tmpfile` gives a fresh, empty, unnamed file, so it never collides with another file, and nothing has to be cleaned up afterwards.' },
        { t: 'sub', text: 'How it works' },
        { t: 'list', items: [
          'The stream is opened as if with `"wb+"`: binary, read and write, initially empty. Write, then `rewind` (or `fseek`) before reading back.',
          'It is removed automatically when closed with `fclose` or when the program ends normally (`return` from `main`, [[fn:exit-atexit|exit]]). Whether it is removed after a crash or `abort` is implementation-defined.',
          'On Linux, glibc creates it in `/tmp` and deletes the name immediately (or uses `O_TMPFILE`), so it has no name at all and the system frees it even after a crash.',
          'It can fail and return `NULL`, for example when the temporary directory is full or not writable. Check it like `fopen`.',
          'There is no way to get its name. If another program must open the file, `tmpfile` is the wrong tool; POSIX `mkstemp` creates a named one safely.',
        ] },
        { t: 'note', tone: 'warn', title: 'Avoid tmpnam', text: '`tmpnam` only invents a name; another program can create a file with that name before you open it. That race has been used in real attacks, and gcc\'s linker warns when you use it. Prefer `tmpfile`, or `mkstemp` on POSIX.' },
        { t: 'example', id: 'functions/tmpfile-1', title: 'Scratch space: collect, then read back', explain: 'The program reads numbers from `stdin`, writes the even ones to a temporary file as text, then rewinds and reads them back. Nothing appears in the directory, and nothing has to be removed: `fclose` deletes the file.',
          code: `#include <stdio.h>

int main(void)
{
    FILE *tmp = tmpfile();
    if (tmp == NULL) {
        perror("tmpfile");
        return 1;
    }
    int n, kept = 0;
    while (scanf("%d", &n) == 1)
        if (n % 2 == 0) {
            fprintf(tmp, "%d\\n", n);
            kept++;
        }
    printf("kept %d even numbers, %ld bytes in the temporary file\\n", kept, ftell(tmp));

    rewind(tmp);
    while (fscanf(tmp, "%d", &n) == 1)
        printf("%d ", n);
    printf("\\n");
    fclose(tmp);                  /* the file is deleted here */
    return 0;
}
`, stdin: '4 7 10 13 22 100\n', tryThis: ['Keep the odd numbers instead.'] },
        { t: 'example', id: 'functions/tmpfile-2', title: 'Testing a function that reads a FILE *', explain: '`count_lines` works on any stream. To test it without creating real files, each test case writes its input into a fresh `tmpfile`, rewinds it and passes it in. The case with no final newline still counts the last line, and the empty file counts 0.',
          code: `#include <stdio.h>
#include <string.h>

static int count_lines(FILE *f)
{
    int c, prev = '\\n', lines = 0;
    while ((c = fgetc(f)) != EOF) {
        if (c == '\\n')
            lines++;
        prev = c;
    }
    if (prev != '\\n')
        lines++;                  /* last line without a newline */
    return lines;
}

static void test(const char *text, int expected)
{
    FILE *f = tmpfile();
    if (f == NULL)
        return;
    fwrite(text, 1, strlen(text), f);
    rewind(f);
    int got = count_lines(f);
    printf("%-8s %d lines (expected %d)\\n", got == expected ? "ok" : "FAILED", got, expected);
    fclose(f);
}

int main(void)
{
    test("a\\nb\\nc\\n", 3);
    test("a\\nb\\nc", 3);
    test("", 0);
    test("\\n\\n", 2);
    return 0;
}
`, tryThis: ['Add a test with one long line and no newline.'] },

        { t: 'sub', text: 'Common mistakes' },
        { t: 'list', items: [
          '**Reading right after writing** without `rewind`: the position is at the end, so the first read finds nothing.',
          '**Expecting text mode**: the stream is binary; on Windows no `\\r\\n` translation happens.',
          '**Not checking `NULL`**: on systems with a read-only or full temporary directory `tmpfile` fails.',
        ] },
        { t: 'uses', items: [
          { icon: 'Database', title: 'External sorting', text: 'Sorting more data than fits in memory writes sorted chunks to temporary files and merges them.' },
          { icon: 'ShieldCheck', title: 'Unit tests', text: 'Tests feed known input to file-reading functions through a `tmpfile`.' },
        ] },
      ],
    },
  ],
};
