import type { CatalogItem } from './types';

/**
 * Grouped cards that complete multibyte and wide-character text in C17:
 * <wchar.h> (7.29), <wctype.h> (7.30), <uchar.h> (7.28) and the links to the <stdlib.h> multibyte functions (7.22.7, 7.22.8).
 * Existing cards it builds on: fn:wide-strings, fn:wide-classification, fn:uchar-conversions, fn:multibyte-conversions.
 *
 * Platform for every stated result: x86-64 Linux, glibc 2.39, gcc 13, locale "C.UTF-8" (listed as C.utf8 by `locale -a`).
 */
export const WIDE_GROUP_ITEMS: CatalogItem[] = [
  {
    slug: 'wide-char-types',
    name: 'wchar_t, wint_t, WEOF, char16_t, char32_t, btowc, wctob',
    summary: 'The character types behind wide text: `wchar_t` holds one character of the locale, `wint_t` holds any `wchar_t` plus `WEOF`, `char16_t`/`char32_t` have a fixed meaning; `btowc` and `wctob` convert single bytes.',
    facts: [
      ['Header', '[[hdr:wchar-h]] (`wchar_t` also in [[hdr:stddef-h]], `char16_t`/`char32_t` in [[hdr:uchar-h]])'],
      ['Signature', '`wint_t btowc(int c)`, `int wctob(wint_t c)`'],
      ['Returns', '`btowc`: the wide character, or `WEOF` if `c` is not a complete one-byte character; `wctob`: the byte, or `EOF`'],
      ['Size on glibc', '`wchar_t` 4 bytes (UTF-32); Windows: 2 bytes (UTF-16)'],
      ['Since', 'C95 (Amendment 1); `char16_t`/`char32_t` C11'],
      ['C17 clause', '7.19, 7.29.1, 7.29.6.1, 7.28'],
    ],
    body: [
      { t: 'sub', text: 'Why does strlen("é") give 2?' },
      { t: 'p', text: 'A `char` is one byte, and in UTF-8 `é` (U+00E9) is the two bytes `C3 A9`. `strlen` counts bytes, so it says 2, and `s[0]` is half a character. To count, index and compare *characters*, C converts text into an array of a wider type in which one element is one character: `wchar_t`. The wide string `L"é"` has one element, so `wcslen(L"é")` is 1.' },
      { t: 'table', head: ['Type', 'What it holds', 'glibc / Linux', 'Windows'], rows: [
        ['`wchar_t`', 'any character of any supported locale (C17 7.19)', '32 bits, signed, UTF-32 code points', '16 bits, UTF-16 units: characters above U+FFFF take two'],
        ['`wint_t`', 'any `wchar_t` value plus `WEOF`, like `int` for `getchar`', '32 bits, unsigned', '16 bits'],
        ['`WEOF`', 'the "no character" value returned by `fgetwc`, `btowc`, …', '`0xFFFFFFFFu`', '`0xFFFF`'],
        ['`char16_t`', 'unsigned, at least 16 bits; UTF-16 when `__STDC_UTF_16__` is defined', '`uint_least16_t`', 'same'],
        ['`char32_t`', 'unsigned, at least 32 bits; UTF-32 when `__STDC_UTF_32__` is defined', '`uint_least32_t`', 'same'],
      ] },
      { t: 'p', text: 'C17 only says that `wchar_t` is an integer type wide enough for the largest extended character set of the supported locales. Its size and encoding are implementation-defined, which is why C11 added `char16_t` and `char32_t` ([[fn:uchar-conversions]]) for code that needs a known encoding.' },
      { t: 'sub', text: 'btowc and wctob: the one-byte cases' },
      { t: 'code', code: 'wint_t btowc(int c);     /* one byte -> wide character, or WEOF   */\nint    wctob(wint_t c);  /* wide character -> one byte, or EOF    */' },
      { t: 'p', text: '`btowc(c)` answers "is the single byte `c` a complete character in this locale, and which one?". In UTF-8, bytes `0x00` to `0x7F` are, and every byte from `0x80` up is only part of a sequence, so the answer is `WEOF`. `wctob` goes the other way and returns `EOF` when the character needs more than one byte. They are useful for fast paths ("is this plain ASCII?"), not for converting text: use [[fn:restartable-conversions|mbrtowc]] for that.' },
      { t: 'example', id: 'functions/wide-char-types-1', title: 'Bytes, wide characters and the locale', explain: 'On x86-64 Linux with glibc, `wchar_t` and `wint_t` are 4 bytes, `char16_t` is 2 and `char32_t` is 4. `strlen("é")` is 2 bytes, `wcslen(L"é")` is 1. `sizeof u"é"` is 4 (two `char16_t`: `é` and the terminator) and `sizeof U"é"` is 8. In the plain `"C"` locale glibc treats the byte `0xC3` as invalid, so `btowc` returns `WEOF`; in `C.UTF-8` it is still `WEOF` because `0xC3` only starts a two-byte sequence. `btowc(\'A\')` is 65, `wctob(L\'A\')` is 65 and `wctob(L\'é\')` is -1, which is `EOF`. The program uses only byte output (`printf`), so `stdout` stays byte-oriented. Results depend on the installed locale: if `C.UTF-8` is missing, `setlocale` returns `NULL` and the program says so.',
        code: `#include <stdio.h>
#include <string.h>
#include <wchar.h>
#include <uchar.h>
#include <locale.h>

int main(void)
{
    printf("sizeof(wchar_t) = %zu, sizeof(wint_t) = %zu\\n", sizeof(wchar_t), sizeof(wint_t));
    printf("sizeof(char16_t) = %zu, sizeof(char32_t) = %zu\\n", sizeof(char16_t), sizeof(char32_t));
    printf("strlen(\\"\\u00e9\\") = %zu bytes\\n", strlen("\\u00e9"));
    printf("wcslen(L\\"\\u00e9\\") = %zu wide character\\n", wcslen(L"\\u00e9"));
    printf("sizeof u\\"\\u00e9\\" = %zu, sizeof U\\"\\u00e9\\" = %zu\\n", sizeof u"\\u00e9", sizeof U"\\u00e9");

    printf("\\"C\\" locale: btowc(0xC3) == WEOF: %d\\n", btowc(0xC3) == WEOF);
    if (setlocale(LC_ALL, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not installed\\n");
        return 0;
    }
    printf("C.UTF-8: btowc('A') = %ld\\n", (long)btowc('A'));
    printf("C.UTF-8: btowc(0xC3) == WEOF: %d\\n", btowc(0xC3) == WEOF);
    printf("wctob(L'A') = %d, wctob(L'\\u00e9') = %d (EOF is %d)\\n", wctob(L'A'), wctob(L'\\u00e9'), EOF);
    return 0;
}
` },
      { t: 'sub', text: 'Locale matters' },
      { t: 'p', text: 'Every function that turns bytes into wide characters reads the `LC_CTYPE` category of the current locale. A program starts in the `"C"` locale, where glibc accepts only bytes below `0x80` as characters. Call `setlocale(LC_ALL, "C.UTF-8")` (or `setlocale(LC_ALL, "")` to take the user\'s environment) before any conversion ([[fn:setlocale-localeconv|setlocale]]). Which locale names exist depends on the system: `locale -a` lists them (on this machine `C.utf8`, which glibc also accepts as `C.UTF-8`), so always check the result of `setlocale` for `NULL`.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Storing the result of `fgetwc` or `btowc` in a `wchar_t` before comparing with `WEOF`: use `wint_t`, exactly as `getchar` needs an `int`.',
        'Assuming `wchar_t` is 32 bits: on Windows one `wchar_t` is a UTF-16 unit and `😀` needs two of them.',
        'Assuming `char16_t` text is UTF-16 without checking `__STDC_UTF_16__` (defined by gcc on Linux).',
        'Using `btowc` in a loop to convert UTF-8 text: it fails on every non-ASCII byte by design.',
      ] },
      { t: 'note', tone: 'info', title: 'C23', text: 'C23: adds `char8_t` (for `u8"…"` literals) with `mbrtoc8` and `c8rtomb`, and requires `char16_t`/`char32_t` literals to be UTF-16/UTF-32.' },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-strings]], [[fn:restartable-conversions]], [[fn:uchar-conversions]], [[universal-character-names]], [[hdr:wchar-h]].' },
    ],
  },
  {
    slug: 'wide-formatted-io',
    name: 'fwprintf, swprintf, wscanf, fwscanf, swscanf',
    summary: 'Formatted input and output on wide strings and wide-oriented streams: the `printf`/`scanf` family with `L"…"` formats; `swprintf` fails with a negative result instead of truncating silently.',
    facts: [
      ['Header', '[[hdr:wchar-h]]'],
      ['Signature', '`int swprintf(wchar_t *restrict s, size_t n, const wchar_t *restrict format, ...)`'],
      ['Returns', '`*wprintf`: wide characters written, negative on error; `*wscanf`: items assigned, or `EOF` on early input failure'],
      ['Errors', '`swprintf`: negative if `n` wide characters (with `L\'\\0\'`) are not enough; encoding errors set `errno` to `EILSEQ`'],
      ['Since', 'C95 (Amendment 1)'],
      ['C17 clause', '7.29.2.1 to 7.29.2.4, 7.29.2.12'],
    ],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Once a program keeps its text as `wchar_t`, it needs to print numbers into wide strings and parse wide input. `printf` cannot do that: its format and its output are bytes, and it must not be used on a stream that is already wide-oriented ([[fn:wide-strings]]). The wide family mirrors the narrow one exactly; [[fn:wide-strings|wprintf]] already has its card.' },
      { t: 'code', code: 'int fwprintf(FILE *restrict stream, const wchar_t *restrict format, ...);\nint swprintf(wchar_t *restrict s, size_t n, const wchar_t *restrict format, ...);\nint wscanf (const wchar_t *restrict format, ...);\nint fwscanf(FILE *restrict stream, const wchar_t *restrict format, ...);\nint swscanf(const wchar_t *restrict s, const wchar_t *restrict format, ...);' },
      { t: 'table', head: ['Wide', 'Narrow twin', 'Difference'], rows: [
        ['`fwprintf`', '[[fn:fprintf|fprintf]]', 'writes wide characters, converted to bytes by the stream'],
        ['`swprintf`', '[[fn:snprintf|snprintf]]', '`n` counts `wchar_t`; result **negative** when the text does not fit (no "would-be length")'],
        ['`wscanf`, `fwscanf`', '[[fn:scanf|scanf]], `fscanf`', 'read wide characters from `stdin` / a stream'],
        ['`swscanf`', '[[fn:sscanf|sscanf]]', 'reads from a wide string'],
      ] },
      { t: 'p', text: 'Inside a wide format, `%ls` and `%lc` mean `wchar_t *` and `wint_t`, just as in `printf`. Plain `%s` and `%c` still mean `char *`/`int`: the narrow text is converted as if by `mbrtowc`. With `%ls` in `wscanf`, the width (`%15ls`) counts wide characters, and the array needs one more element for `L\'\\0\'`. The `va_list` versions (`vfwprintf`, `vswprintf`, `vwscanf`, …) exist as for [[fn:vprintf-family]].' },
      { t: 'example', id: 'functions/wide-formatted-io-1', title: 'Parse wide input, format into a buffer that is exactly full', explain: 'The input is `Zoë 42`. `wscanf` assigns 2 items; `Zoë` is 3 wide characters (4 bytes in UTF-8). `swprintf` with room for 5 wide characters writes `Zoë!` (4) plus the terminator and returns 4: the buffer is exactly full. With room for 4 it returns -1; unlike `snprintf`, it does not tell you the size it needed, and the buffer contents are not something to print. `swscanf` reads `Zürich` and 21.5 from a wide string. Every output call is wide (`wprintf`, `fwprintf`), so `stdout` stays wide-oriented. Results depend on the installed `C.UTF-8` locale.',
        stdin: 'Zoë 42\n',
        code: `#include <stdio.h>
#include <wchar.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;

    wchar_t name[16];
    int age;
    int got = wscanf(L"%15ls %d", name, &age);
    wprintf(L"wscanf matched %d: name %ls (%zu characters), age %d\\n",
            got, name, wcslen(name), age);

    wchar_t buf[5];
    int n = swprintf(buf, 5, L"%ls!", name);         /* 4 characters + L'\\0': exactly full */
    wprintf(L"swprintf into 5: returned %d, buf = %ls\\n", n, buf);
    n = swprintf(buf, 4, L"%ls!", name);             /* needs 5, only 4 */
    wprintf(L"swprintf into 4: returned %d\\n", n);

    wchar_t city[10];
    double t;
    got = swscanf(L"Z\\u00fcrich 21.5", L"%9ls %lf", city, &t);
    fwprintf(stdout, L"swscanf matched %d: %ls %.1f\\n", got, city, t);
    return 0;
}
` },
      { t: 'sub', text: 'Boundary: measuring the size you need' },
      { t: 'p', text: 'Because a too-small `swprintf` buffer gives only "negative", the usual pattern is to retry with a larger buffer (double it until the result is non-negative). There is no wide `swprintf(NULL, 0, …)` size query as there is for `snprintf`. An invalid multibyte argument for `%s`, or a wide character the stream cannot encode, makes the call fail with `errno == EILSEQ`.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Passing `sizeof buf` as `n`: that is bytes, four times too many on Linux. Pass `sizeof buf / sizeof buf[0]`.',
        'Treating a negative `swprintf` result as "truncated, but terminated": C17 does not promise anything about the buffer then.',
        'Writing `%s` for a `wchar_t *`: in a wide format `%s` still expects a `char *`.',
        'Calling `printf` after `wprintf` on the same stream ([[fn:wide-char-io]]).',
        'On Windows (MSVC), `%s` in `wprintf` historically meant a wide string; portable code uses `%ls`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-strings]], [[fn:wide-char-io]], [[fn:snprintf]], [[fn:sscanf]], [[format-string]].' },
    ],
  },
  {
    slug: 'wide-char-io',
    name: 'fgetwc, getwc, getwchar, fputwc, putwc, putwchar, fputws, ungetwc',
    summary: 'Read and write one wide character (or a wide string) at a time; the stream decodes and encodes bytes using the locale, and `WEOF` signals end of file, a read error or an invalid byte sequence (`EILSEQ`).',
    facts: [
      ['Header', '[[hdr:wchar-h]]'],
      ['Signature', '`wint_t fgetwc(FILE *stream)`, `wint_t fputwc(wchar_t c, FILE *stream)`'],
      ['Returns', 'the character read/written, or `WEOF`; `fputws`: non-negative or `EOF`'],
      ['Errors', 'invalid bytes: `WEOF`, error indicator set, `errno = EILSEQ`'],
      ['Since', 'C95 (Amendment 1)'],
      ['C17 clause', '7.29.3'],
    ],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:fgetc-fputc|fgetc]] returns one byte, so a loop over a UTF-8 file sees `é` as two unrelated values. `fgetwc` reads as many bytes as the next character needs and returns the whole character as a `wint_t`. The stream remembers a partial character between reads in its own `mbstate_t`, so you never see a split character.' },
      { t: 'code', code: 'wint_t fgetwc(FILE *stream);           wint_t fputwc(wchar_t c, FILE *stream);\nwint_t getwc(FILE *stream);            wint_t putwc(wchar_t c, FILE *stream);\nwint_t getwchar(void);                 wint_t putwchar(wchar_t c);\nint    fputws(const wchar_t *restrict s, FILE *restrict stream);\nwint_t ungetwc(wint_t c, FILE *stream);' },
      { t: 'table', head: ['Wide', 'Narrow twin', 'Note'], rows: [
        ['`fgetwc`, `getwc`', '`fgetc`, `getc`', '`getwc` may be a macro that evaluates `stream` more than once'],
        ['`getwchar()`', '`getchar()`', 'same as `getwc(stdin)`'],
        ['`fputwc`, `putwc`, `putwchar`', '`fputc`, `putc`, `putchar`', 'return the character written, or `WEOF`'],
        ['`fputws`', '`fputs`', 'no newline added; `fgetws` is on [[fn:wide-strings]]'],
        ['`ungetwc`', '[[fn:ungetc|ungetc]]', 'one pushed-back wide character is guaranteed; `WEOF` cannot be pushed'],
      ] },
      { t: 'sub', text: 'Stream orientation' },
      { t: 'p', text: 'The first I/O call on a stream fixes its orientation: any function on this card makes it **wide-oriented**, any byte function (`printf`, `fgetc`) makes it **byte-oriented**. After that, using the other kind on the same stream is undefined behaviour. `fwide(stream, 0)` reports the orientation (positive: wide), `fwide(stream, 1)` requests wide before the first call; only `freopen` resets it ([[fn:wide-strings|fwide]]). In the examples below every output call on `stdout` is a wide one.' },
      { t: 'example', id: 'functions/wide-char-io-1', title: 'Count characters, not bytes', explain: 'The input `ça coûte 5€` plus newline is 16 bytes. `getwchar` reads the first character `ç` and `ungetwc` pushes it back, so the loop reads it again. `getwc` delivers 12 characters (including the newline), and `putwc(towupper(c))` echoes them in upper case: `ÇA COÛTE 5€`. The loop stops at `WEOF`; `ferror` is false, so it was the end of the input. Results depend on the installed `C.UTF-8` locale.',
        stdin: 'ça coûte 5€\n',
        code: `#include <stdio.h>
#include <wchar.h>
#include <wctype.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;

    wint_t c = getwchar();                 /* peek at the first character */
    if (c != WEOF)
        ungetwc(c, stdin);                 /* push it back: the loop reads it again */
    fputws(L"first: ", stdout);
    putwchar(c);
    putwchar(L'\\n');

    size_t chars = 0;
    while ((c = getwc(stdin)) != WEOF) {   /* WEOF: end of input or an error */
        chars++;
        putwc(towupper(c), stdout);
    }
    wprintf(L"%zu characters\\n", chars);
    if (ferror(stdin))
        fputws(L"read error\\n", stdout);
    return 0;
}
` },
      { t: 'example', id: 'functions/wide-char-io-2', edge: true, title: 'An invalid byte in the middle of a file', explain: 'The file holds `ok é ` followed by the byte `FF`, which never occurs in UTF-8, and then ` end`. `fgetwc` returns the five valid characters, then `WEOF` at `FF`. `feof` is 0 and `ferror` is 1, and `errno` is `EILSEQ` (glibc text: "Invalid or incomplete multibyte or wide character"), so this `WEOF` is a decoding error, not the end of the file: ` end` is never read. `fwide(f, 0)` is 1: the first `fgetwc` made the stream wide-oriented. The program writes and removes `wide-io-demo.txt` in the current directory.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <errno.h>
#include <string.h>
#include <locale.h>

int main(void)
{
    const char *name = "wide-io-demo.txt";
    FILE *f = fopen(name, "wb");
    if (f == NULL)
        return 1;
    fputs("ok \\xC3\\xA9 \\xFF end", f);        /* é is valid UTF-8, the byte FF never is */
    fclose(f);

    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;
    f = fopen(name, "r");
    if (f == NULL)
        return 1;
    wint_t c;
    errno = 0;
    while ((c = fgetwc(f)) != WEOF)
        fputwc((wchar_t)c, stdout);
    int err = errno;
    fputwc(L'\\n', stdout);
    wprintf(L"feof %d, ferror %d, errno == EILSEQ: %d (%s)\\n",
            feof(f) != 0, ferror(f) != 0, err == EILSEQ, strerror(err));
    wprintf(L"orientation of f: %d (positive = wide)\\n", fwide(f, 0));
    fclose(f);
    remove(name);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Storing the result in `wchar_t c` and testing `c != WEOF`: use `wint_t`, the only type guaranteed to hold every character and `WEOF`.',
        'Treating every `WEOF` as end of file: check `ferror` (and `errno == EILSEQ`) to tell a bad byte from the end.',
        'Mixing `printf` and `putwchar` on `stdout`: the second kind is undefined behaviour once the stream has an orientation.',
        'Forgetting `setlocale`: in the `"C"` locale glibc reports `EILSEQ` on the first byte `0x80` or above.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-strings]], [[fn:wide-formatted-io]], [[fn:fgetc-fputc]], [[fn:restartable-conversions]], [[errno-perror]].' },
    ],
  },
  {
    slug: 'wide-string-memory',
    name: 'wcsncpy, wcscat, wcstok, wmemset',
    summary: 'The remaining wide string and memory functions: bounded copy, concatenation, tokenising with an explicit state pointer, and filling; every count is in `wchar_t` elements, not bytes.',
    facts: [
      ['Header', '[[hdr:wchar-h]]'],
      ['Signature', '`wchar_t *wcstok(wchar_t *restrict s1, const wchar_t *restrict s2, wchar_t **restrict ptr)`'],
      ['Returns', '`wcsncpy`, `wcscat`, `wmemset`: the destination; `wcstok`: next token or `NULL`'],
      ['Errors', 'none reported; overflow and missing terminators are undefined behaviour'],
      ['Since', 'C95 (Amendment 1)'],
      ['C17 clause', '7.29.4.2.2, 7.29.4.3.1, 7.29.4.5.7, 7.29.4.6.2'],
    ],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'They are the wide twins of [[fn:strcpy-strncpy|strncpy]], [[fn:strcat-strncat|strcat]], [[fn:strtok|strtok]] and [[fn:memset|memset]], with the same rules and the same traps. The one real change is the unit: `n` is a number of `wchar_t`, so on Linux `wmemset(buf, c, 8)` writes 32 bytes. Other names in the family (`wcsncat`, `wcsncmp`, `wcsrchr`, `wcsspn`, `wcscspn`, `wcspbrk`, `wmemmove`, `wmemcmp`, `wmemchr`, `wcscoll`, `wcsxfrm`) follow the same pattern; the most used ones are on [[fn:wide-strings]].' },
      { t: 'code', code: 'wchar_t *wcsncpy(wchar_t *restrict s1, const wchar_t *restrict s2, size_t n);\nwchar_t *wcscat (wchar_t *restrict s1, const wchar_t *restrict s2);\nwchar_t *wcstok (wchar_t *restrict s1, const wchar_t *restrict s2, wchar_t **restrict ptr);\nwchar_t *wmemset(wchar_t *s, wchar_t c, size_t n);' },
      { t: 'list', items: [
        '`wcsncpy(d, s, n)` copies at most `n` wide characters and pads with `L\'\\0\'`; if `s` has `n` or more characters, `d` is **not** terminated.',
        '`wcscat(d, s)` appends `s` after the terminator of `d`; `d` must have room for both plus `L\'\\0\'`.',
        '`wcstok(s, delims, &state)` works like `strtok`, but keeps its position in `state` instead of a hidden static, so two tokenisers can run at once. Pass `NULL` as `s` to continue.',
        '`wmemset(d, c, n)` stores the wide character `c` in `n` elements. `memset` cannot do this, because it stores a single byte value.',
      ] },
      { t: 'example', id: 'functions/wide-string-memory-1', title: 'Counts in characters, and the missing terminator', explain: '`wmemset` writes 7 box-drawing characters `─` (U+2500), which no byte value could express; the array of 8 `wchar_t` takes 32 bytes. `wcsncpy` copies `été!` (4 characters) into 4 elements: the destination is exactly full and has no terminator, so `wmemchr` finds no `L\'\\0\'` (printed as 0) and the code prints the elements one by one instead of with `%ls`. `wcscat` builds `crème brûlée`, 12 characters. `wcstok` splits `rouge, vert;bleu` at commas, spaces and semicolons. Results depend on the installed `C.UTF-8` locale (used only for printing).',
        code: `#include <stdio.h>
#include <wchar.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;

    wchar_t line[8];
    wmemset(line, L'\\u2500', 7);           /* 7 wide characters, not 7 bytes */
    line[7] = L'\\0';
    wprintf(L"%ls  (%zu bytes of storage)\\n", line, sizeof line);

    wchar_t word[4];
    wcsncpy(word, L"\\u00e9t\\u00e9!", 4);   /* source has 4 characters: no room for L'\\0' */
    wprintf(L"wcsncpy copied %lc%lc%lc%lc, terminated: %d\\n",
            (wint_t)word[0], (wint_t)word[1], (wint_t)word[2], (wint_t)word[3],
            wmemchr(word, L'\\0', 4) != NULL);

    wchar_t msg[32] = L"cr\\u00e8me";
    wcscat(msg, L" br\\u00fbl\\u00e9e");
    wprintf(L"wcscat: %ls (%zu characters)\\n", msg, wcslen(msg));

    wchar_t list[] = L"rouge, vert;bleu";
    wchar_t *state;
    for (wchar_t *tok = wcstok(list, L", ;", &state); tok != NULL;
         tok = wcstok(NULL, L", ;", &state))
        wprintf(L"token [%ls]\\n", tok);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Passing `sizeof buf` (bytes) where a count of `wchar_t` is expected: on Linux that is four times too many and overflows.',
        'Clearing a wide array with `memset(buf, c, n)`: it writes the byte `c` into every byte, so `memset(buf, \'-\', …)` gives elements with the value `0x2D2D2D2D`, not `L\'-\'`. Only `0` is safe with `memset`.',
        'Assuming `wcsncpy` always terminates.',
        'Porting from Windows: older MSVC `wcstok` takes two arguments; C17 requires the third, state, argument.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-strings]], [[fn:strtok]], [[fn:memset]], [[fn:wide-char-types]].' },
    ],
  },
  {
    slug: 'wide-number-time',
    name: 'wcstod, wcsftime',
    summary: 'Read a floating-point number from wide text with `wcstod`, and format a date into a wide string with `wcsftime`; both behave exactly like `strtod` and `strftime`.',
    facts: [
      ['Header', '[[hdr:wchar-h]]'],
      ['Signature', '`double wcstod(const wchar_t *restrict nptr, wchar_t **restrict endptr)`'],
      ['Returns', '`wcstod`: the value (0 if none, `±HUGE_VAL` on overflow); `wcsftime`: wide characters written without `L\'\\0\'`, or 0 if they do not fit'],
      ['Errors', '`wcstod`: `errno = ERANGE` on overflow or underflow'],
      ['Since', 'C95 (`wcstof`, `wcstold`: C99)'],
      ['C17 clause', '7.29.4.1.1, 7.29.5.1'],
    ],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'If your input is already wide (read with `fgetws` or a wide `scanf`), converting it back to bytes just to call [[fn:strtol-strtod|strtod]] is wasteful. `wcstod` (with `wcstof` and `wcstold`) parses the same syntax directly from a `wchar_t` string; `wcstol` is on [[fn:wide-strings]]. Likewise `wcsftime` is [[fn:time-functions|strftime]] producing wide text, so a date can be placed straight into a wide message.' },
      { t: 'code', code: 'double wcstod(const wchar_t *restrict nptr, wchar_t **restrict endptr);\nsize_t wcsftime(wchar_t *restrict s, size_t maxsize,\n                const wchar_t *restrict format, const struct tm *restrict timeptr);' },
      { t: 'list', items: [
        '`endptr` receives a pointer to the first character not used; if no number was found it equals `nptr`, and the result is 0.',
        'The decimal point comes from `LC_NUMERIC`: many European locales use a comma there. In `C` and `C.UTF-8` it is `.`.',
        '`maxsize` counts wide characters **including** the terminator. If the result does not fit, `wcsftime` returns 0 and the array contents are indeterminate.',
      ] },
      { t: 'example', id: 'functions/wide-number-time-1', title: 'Stop at the euro sign; a date buffer exactly full', explain: '`wcstod(L"3.75€")` returns 3.75 and leaves `end` at `€`. `1e999` is too large for `double`: the result is infinity (`HUGE_VAL`) and `errno` is `ERANGE`. `L"été"` contains no number, so the result is 0 and `end` is the start. `2024-03-05` is 10 wide characters: with `maxsize` 11 `wcsftime` returns 10, with 10 there is no room for `L\'\\0\'` and it returns 0. `mktime` fills in the weekday, so `%A` gives `Tuesday` (the `C.UTF-8` locale has English names). Results depend on the installed locale.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <errno.h>
#include <time.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;

    wchar_t *end;
    double price = wcstod(L"3.75\\u20ac", &end);
    wprintf(L"wcstod: %.2f, stopped at '%lc'\\n", price, (wint_t)*end);

    errno = 0;
    double big = wcstod(L"1e999", &end);
    wprintf(L"1e999: %f, ERANGE: %d\\n", big, errno == ERANGE);

    double none = wcstod(L"\\u00e9t\\u00e9", &end);
    wprintf(L"no number: %.1f, end == start: %d\\n", none, *end == L'\\u00e9');

    struct tm day = { .tm_year = 2024 - 1900, .tm_mon = 2, .tm_mday = 5,
                      .tm_hour = 14, .tm_min = 30 };
    mktime(&day);                            /* fills in tm_wday and tm_yday */
    wchar_t buf[11];
    size_t n = wcsftime(buf, 11, L"%Y-%m-%d", &day);  /* 10 characters + L'\\0' */
    wprintf(L"wcsftime into 11: %zu, %ls\\n", n, buf);
    n = wcsftime(buf, 10, L"%Y-%m-%d", &day);
    wprintf(L"wcsftime into 10: %zu (too small)\\n", n);
    n = wcsftime(buf, 11, L"%A", &day);
    wprintf(L"%%A: %ls\\n", buf);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Not checking `end == nptr`: a result of 0 is also what you get from `L"0"`.',
        'Reading `errno` without setting it to 0 before the call.',
        'Passing `sizeof buf` as `maxsize` of `wcsftime`: it counts `wchar_t`, not bytes.',
        'Printing the buffer after `wcsftime` returned 0: its contents are indeterminate.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:strtol-strtod]], [[fn:time-functions]], [[fn:wide-strings]].' },
    ],
  },
  {
    slug: 'restartable-conversions',
    name: 'mbstate_t, mbsinit, mbrlen, mbrtowc, wcrtomb, mbsrtowcs, wcsrtombs',
    summary: 'Convert between multibyte text and wide characters with the shift/partial-character state kept in a `mbstate_t` you own, so a character split across two reads is decoded correctly and the functions are safe to use from several threads.',
    facts: [
      ['Header', '[[hdr:wchar-h]]'],
      ['Signature', '`size_t mbrtowc(wchar_t *restrict pwc, const char *restrict s, size_t n, mbstate_t *restrict ps)`'],
      ['Returns', 'bytes used; 0 for `\\0`; `(size_t)-2` incomplete (all `n` bytes stored in `*ps`); `(size_t)-1` invalid'],
      ['Errors', '`(size_t)-1` sets `errno = EILSEQ`; `*ps` is then unspecified'],
      ['Since', 'C95 (Amendment 1)'],
      ['C17 clause', '7.29.6.2 to 7.29.6.4'],
    ],
    body: [
      { t: 'sub', text: 'Why restartable versions exist' },
      { t: 'p', text: 'A program that reads a UTF-8 file in 4096-byte blocks, or a network socket in whatever pieces arrive, will sooner or later get a block that ends in the middle of a character: `€` is `E2 82 AC`, and the block boundary may fall after `E2 82`. The older [[fn:multibyte-conversions|mbtowc]] from `<stdlib.h>` can only say -1 there, the same answer as for garbage, and it keeps its shift state in one hidden static object shared by the whole program. That makes it impossible to decode two streams at once, and unsafe in threads (the Linux man pages mark `mblen` and `mbtowc` "MT-Unsafe race"). The `r` ("restartable") functions take a pointer to a `mbstate_t` that you own: an incomplete character is remembered there, and the next call continues it.' },
      { t: 'code', code: 'int    mbsinit(const mbstate_t *ps);\nsize_t mbrlen (const char *restrict s, size_t n, mbstate_t *restrict ps);\nsize_t mbrtowc(wchar_t *restrict pwc, const char *restrict s, size_t n, mbstate_t *restrict ps);\nsize_t wcrtomb(char *restrict s, wchar_t wc, mbstate_t *restrict ps);\nsize_t mbsrtowcs(wchar_t *restrict dst, const char **restrict src, size_t len, mbstate_t *restrict ps);\nsize_t wcsrtombs(char *restrict dst, const wchar_t **restrict src, size_t len, mbstate_t *restrict ps);' },
      { t: 'table', head: ['`mbrtowc` returns', 'Meaning', 'What to do'], rows: [
        ['1 to `n`', 'a character was completed using that many bytes', 'store `*pwc`, advance by the result'],
        ['0', 'the character was `L\'\\0\'`', 'advance by 1 (or stop)'],
        ['`(size_t)-2`', 'the `n` bytes are a valid but incomplete start; they are kept in `*ps`', 'read more input, call again with the new bytes only'],
        ['`(size_t)-1`', 'invalid sequence, `errno == EILSEQ`', 'report or skip; reset `*ps` to zero before reusing it'],
      ] },
      { t: 'list', items: [
        '`mbstate_t st = {0};` is the initial state; `mbsinit(&st)` is non-zero when no partial character or shift is pending (check it at end of input to detect a truncated last character).',
        '`mbrlen(s, n, ps)` is `mbrtowc(NULL, s, n, ps)`: it measures without storing.',
        '`wcrtomb(buf, wc, ps)` writes the bytes of one character into `buf` (room for `MB_CUR_MAX`, at most `MB_LEN_MAX`) and returns how many.',
        '`mbsrtowcs(dst, &src, len, ps)` converts a whole string, at most `len` wide characters. `src` is updated: `NULL` if the terminator was reached, otherwise the next unconverted byte. With `dst == NULL` it only counts (and ignores `len`).',
        '`wcsrtombs` is the same in the other direction; `len` is in bytes.',
        'Passing `NULL` for `ps` makes each function use its own internal static state, with the same problems as `mbtowc`.',
      ] },
      { t: 'example', id: 'functions/restartable-conversions-1', title: 'A UTF-8 character split across two reads', explain: 'The text `a€b` arrives as two reads: `61 E2 82` and `AC 62 FF 63`. In the first read `mbrtowc` decodes `a`, then gets `(size_t)-2` for `E2 82`: both bytes are kept in `st`, and `mbsinit` is 0 because a character is pending. In the second read the first call needs only 1 more byte (`AC`) to complete U+20AC, so it returns 1. `b` follows; `FF` returns `(size_t)-1` with `errno == EILSEQ`, the program resets the state and skips the byte, then decodes `c`. At the end `mbsinit` is 1: nothing is left over. Results depend on the installed `C.UTF-8` locale; in the plain `"C"` locale glibc would report `E2` itself as invalid.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <errno.h>
#include <locale.h>

/* Decode one chunk of bytes; st carries an unfinished character to the next chunk. */
static void feed(const char *chunk, size_t len, mbstate_t *st)
{
    size_t i = 0;
    while (i < len) {
        wchar_t wc;
        errno = 0;
        size_t r = mbrtowc(&wc, chunk + i, len - i, st);
        if (r == (size_t)-2) {               /* incomplete: bytes stored in *st */
            printf("  %zu byte(s) kept in mbstate_t, mbsinit = %d\\n", len - i, mbsinit(st));
            return;
        }
        if (r == (size_t)-1) {               /* invalid: errno is EILSEQ, *st is unspecified */
            printf("  invalid byte 0x%02X, EILSEQ: %d\\n", (unsigned char)chunk[i], errno == EILSEQ);
            *st = (mbstate_t){0};            /* reset before going on */
            i++;                             /* skip it (a real program might stop) */
            continue;
        }
        if (r == 0)
            r = 1;                           /* decoded L'\\0' */
        printf("  U+%04lX from %zu byte(s)\\n", (unsigned long)wc, r);
        i += r;
    }
}

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not installed\\n");
        return 0;
    }
    /* "a€b" is 61 E2 82 AC 62; the read() boundary falls inside the euro sign */
    const char read1[] = { 'a', '\\xE2', '\\x82' };
    const char read2[] = { '\\xAC', 'b', '\\xFF', 'c' };
    mbstate_t st = {0};
    printf("read 1:\\n");
    feed(read1, sizeof read1, &st);
    printf("read 2:\\n");
    feed(read2, sizeof read2, &st);
    printf("mbsinit at the end: %d\\n", mbsinit(&st));
    return 0;
}
` },
      { t: 'example', id: 'functions/restartable-conversions-2', title: 'Whole strings: measure, convert, convert back', explain: '`naïve €` is 10 bytes. `mbrlen` says `ï` takes 2 bytes and `€` takes 3; given only 2 of the euro\'s bytes it returns `(size_t)-2`, so the program resets the state afterwards. `mbsrtowcs(NULL, …)` measures 7 wide characters; converting into room for `need + 1` converts 7 and sets `src` to `NULL` (end reached). With room for only 3 it stops after `n`, `a`, `ï` and leaves `src` at byte offset 4, ready for the next call. `wcrtomb` turns U+20AC back into `E2 82 AC`, and `wcsrtombs(NULL, …)` measures 10 bytes for the whole wide string. Results depend on the installed `C.UTF-8` locale.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include <wchar.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not installed\\n");
        return 0;
    }
    const char *text = "na\\xC3\\xAFve \\xE2\\x82\\xAC";          /* "naïve €": 10 bytes */
    mbstate_t st = {0};
    size_t len_i = mbrlen(text + 2, MB_CUR_MAX, &st);
    size_t len_euro = mbrlen(text + 7, MB_CUR_MAX, &st);
    size_t len_cut = mbrlen(text + 7, 2, &st);          /* only 2 of the 3 bytes */
    printf("%zu bytes; mbrlen: \\u00ef %zu, euro %zu, euro cut to 2 bytes %s\\n",
           strlen(text), len_i, len_euro, len_cut == (size_t)-2 ? "(size_t)-2" : "?");
    st = (mbstate_t){0};                                /* forget the stored partial bytes */

    /* measure first (dst NULL), then convert into an array of exactly that size + 1 */
    const char *src = text;
    size_t need = mbsrtowcs(NULL, &src, 0, &st);
    wchar_t wide[16];
    src = text;
    size_t got = mbsrtowcs(wide, &src, need + 1, &st);
    printf("mbsrtowcs: need %zu, converted %zu, src is now %s\\n",
           need, got, src == NULL ? "NULL (reached the end)" : "inside the string");

    /* a destination that is too small: stops early and leaves src at the next character */
    wchar_t small[3];
    src = text;
    got = mbsrtowcs(small, &src, 3, &st);
    printf("into 3: converted %zu, next byte offset %td\\n", got, src - text);

    /* back to bytes, one character at a time */
    char out[MB_LEN_MAX];
    size_t k = wcrtomb(out, wide[6], &st);
    printf("wcrtomb(U+%04lX) = %zu bytes:", (unsigned long)wide[6], k);
    for (size_t i = 0; i < k; i++)
        printf(" %02X", (unsigned char)out[i]);
    printf("\\n");

    const wchar_t *wsrc = wide;
    size_t bytes = wcsrtombs(NULL, &wsrc, 0, &st);
    printf("wcsrtombs would write %zu bytes\\n", bytes);
    return 0;
}
` },
      { t: 'example', id: 'functions/restartable-conversions-3', edge: true, title: 'Truncated or invalid? Only the restartable version can tell', explain: 'In the plain `"C"` locale glibc rejects the UTF-8 bytes of `é`: `mbrtowc` returns `(size_t)-1` with `EILSEQ`. After switching to `C.UTF-8`, the old `mbtowc` returns -1 both for the truncated `E2 82` and for the invalid `FF`, so a reader cannot know whether to wait for more input. `mbrtowc` returns `(size_t)-2` for the truncated bytes. Results depend on the installed locale.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <wchar.h>
#include <errno.h>
#include <locale.h>

int main(void)
{
    wchar_t wc;
    mbstate_t st = {0};
    errno = 0;
    size_t r = mbrtowc(&wc, "\\xC3\\xA9", 2, &st);
    printf("\\"C\\" locale: mbrtowc on C3 A9 returns %s, EILSEQ %d\\n",
           r == (size_t)-1 ? "(size_t)-1" : "something else", errno == EILSEQ);
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;
    mbtowc(NULL, NULL, 0);                   /* reset mbtowc's hidden state */
    printf("mbtowc on truncated E2 82: %d\\n", mbtowc(&wc, "\\xE2\\x82", 2));
    printf("mbtowc on invalid FF: %d\\n", mbtowc(&wc, "\\xFF", 1));
    st = (mbstate_t){0};
    r = mbrtowc(&wc, "\\xE2\\x82", 2, &st);
    printf("mbrtowc on truncated E2 82: %s\\n", r == (size_t)-2 ? "(size_t)-2" : "other");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Treating `(size_t)-2` as an error and dropping the bytes: they are already stored in the state; feed only the *new* bytes next time.',
        'Comparing the result with `-1` as an `int`, or storing it in an `int`: compare with `(size_t)-1` and `(size_t)-2`.',
        'Reusing a `mbstate_t` after `(size_t)-1` without resetting it to `{0}`.',
        'Sharing one `mbstate_t` between two different strings or threads: each input needs its own.',
        'Forgetting that `mbsrtowcs` changes `src`: reset it before converting the same text again.',
        'Calling these before `setlocale`: the `"C"` locale rejects every byte from `0x80` up on glibc.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:multibyte-conversions]] (the non-restartable `mblen`, `mbtowc`, `wctomb`, `mbstowcs`, `wcstombs`), [[fn:uchar-conversions]] (the same pattern for `char16_t`/`char32_t`), [[fn:wide-char-types]], [[fn:wide-char-io]].' },
    ],
  },
  {
    slug: 'wide-classification-more',
    name: 'iswalnum, iswblank, iswcntrl, iswgraph, iswlower, iswprint, iswpunct, iswupper, iswxdigit, wctype_t, wctrans_t, wctrans, towctrans',
    summary: 'The rest of `<wctype.h>`: the remaining character-class tests, and `wctrans`/`towctrans`, which look up a case mapping by name at run time.',
    facts: [
      ['Header', '[[hdr:wctype-h]]'],
      ['Signature', '`int iswalnum(wint_t wc)`, `wctrans_t wctrans(const char *property)`, `wint_t towctrans(wint_t wc, wctrans_t desc)`'],
      ['Returns', 'tests: non-zero if in the class; `wctrans`: a handle, or 0 for an unknown name'],
      ['Depends on', '`LC_CTYPE` of the current locale'],
      ['Since', 'C95 (`iswblank`: C99)'],
      ['C17 clause', '7.30.2.1, 7.30.3.2'],
    ],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Is `ç` a lower-case letter? Is `§` punctuation? The byte tests of [[fn:ctype-tests|<ctype.h>]] cannot even see these characters in UTF-8. [[fn:wide-classification]] covers `iswalpha`, `iswdigit`, `iswspace`, `towupper`, `towlower`, `wctype` and `iswctype`; this card has the remaining tests and the run-time mapping lookup.' },
      { t: 'table', head: ['Test', 'True for', 'Note'], rows: [
        ['`iswalnum`', '`iswalpha` or `iswdigit`', 'letters of every script count'],
        ['`iswblank`', 'space and tab (and other "blank" characters of the locale)', 'C99'],
        ['`iswcntrl`', 'control characters', ''],
        ['`iswgraph`', 'printing characters except space', ''],
        ['`iswprint`', 'printing characters including space', ''],
        ['`iswpunct`', 'printing, not space, not alnum', ''],
        ['`iswlower`, `iswupper`', 'lower-/upper-case letters', ''],
        ['`iswxdigit`', '`0-9 a-f A-F`', 'never other scripts'],
      ] },
      { t: 'p', text: '`wctype_t` and `wctrans_t` are the handle types. `wctrans("toupper")` or `wctrans("tolower")` returns a `wctrans_t`, and `towctrans(wc, handle)` applies it; a locale may define more names, and an unknown name gives 0. Use them when the class or mapping is chosen by a string at run time (a config file, a regex engine); otherwise call the named function.' },
      { t: 'example', id: 'functions/wide-classification-more-1', title: 'Classes beyond ASCII', explain: 'In glibc\'s `C.UTF-8`: `ç` is alnum and lower, `A` and `f` and `9` are hex digits, space and tab are blank, tab is a control character, `;` and `§` are punctuation, and `中` is alnum (a letter). The Arabic-Indic digit `٣` (U+0663) is alnum, but `iswdigit` is 0 for it: C17 7.30.2.1.5 limits `iswdigit` to `0` to `9`, so `wctype("digit")` gives 0 too. `towctrans` with the `toupper` handle turns `ç` into `Ç`, and `wctrans("rot13")` returns 0. Class membership of non-ASCII characters is decided by the locale, so other systems may differ.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <wctype.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;

    const wchar_t *s = L"A\\u00e7f9 \\t;\\u00a7\\u0663\\u4e2d";   /* A ç f 9 space tab ; § ٣ 中 */
    wprintf(L"char   alnum blank cntrl graph lower print punct upper xdigit\\n");
    for (const wchar_t *p = s; *p; p++) {
        wint_t c = *p;
        wprintf(L"U+%04lX %5d %5d %5d %5d %5d %5d %5d %5d %6d\\n", (unsigned long)c,
                !!iswalnum(c), !!iswblank(c), !!iswcntrl(c), !!iswgraph(c), !!iswlower(c),
                !!iswprint(c), !!iswpunct(c), !!iswupper(c), !!iswxdigit(c));
    }

    wctrans_t up = wctrans("toupper");
    wctrans_t bad = wctrans("rot13");                /* unknown name: returns 0 */
    wctype_t digit = wctype("digit");
    wprintf(L"towctrans(\\u00e7, toupper) = %lc, wctrans(\\"rot13\\") == 0: %d\\n",
            towctrans(L'\\u00e7', up), bad == 0);
    wprintf(L"iswctype(\\u0663, digit) = %d, iswdigit(\\u0663) = %d\\n",
            !!iswctype(L'\\u0663', digit), !!iswdigit(L'\\u0663'));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Testing `== 1`: the tests return "non-zero", not 1. Write `if (iswupper(c))`.',
        'Passing a `wctrans_t` of 0 (unknown name) to `towctrans`: check the handle first.',
        'Using `iswdigit` to accept digits of other scripts: it is only `0` to `9`; `iswalnum` is broader.',
        'Passing a plain `char` holding a UTF-8 byte: convert to a wide character first ([[fn:restartable-conversions]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-classification]], [[fn:ctype-tests]], [[hdr:wctype-h]].' },
    ],
  },
];
