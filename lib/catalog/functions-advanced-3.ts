import type { CatalogFamily, CatalogItem } from './types';

/** Library cards for time, locales and wide characters, and threads and atomics. Wired in lib/catalog/functions.ts. */

// ───── appended to 'Time' ─────
export const ADV_TIME_ITEMS: CatalogItem[] = [
  {
    slug: 'clock-difftime',
    name: 'clock, difftime',
    summary: '`clock` measures the processor time your program has used; `difftime` gives the difference between two calendar times in seconds, as a `double`.',
    facts: [['Header', '[[hdr:time-h]]'], ['Signature', '`clock_t clock(void)`, `double difftime(time_t end, time_t start)`'], ['Units', '`clock`: ticks, `CLOCKS_PER_SEC` per second; `difftime`: seconds'], ['Since', 'C89']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Two different questions: "how much CPU work did this take?" and "how many seconds lie between these two dates?". `clock()` answers the first: it returns the processor time used by the program since an implementation-defined start, in **ticks**; divide by `CLOCKS_PER_SEC` to get seconds. Time spent waiting (for input, or sleeping) does not count. `difftime` answers the second: `time_t` is an arithmetic type whose encoding the standard does not fix, so subtracting two `time_t` values directly is not portable; `difftime(end, start)` returns the difference in seconds.' },
      { t: 'code', code: 'clock_t clock(void);\ndouble  difftime(time_t time1, time_t time0);   /* time1 - time0, in seconds */' },
      { t: 'list', items: [
        '`clock()` returns `(clock_t)-1` if processor time is not available.',
        'Measure by difference: `start = clock(); ... ; seconds = (double)(clock() - start) / CLOCKS_PER_SEC;`. The cast to `double` matters: `clock_t` is often an integer type.',
        '`difftime(time1, time0)` returns `time1 - time0` as a `double`, even when `time_t` is not a count of seconds.',
      ] },
      { t: 'example', id: 'functions/clock-difftime-1', title: 'Seconds between two dates, and CPU time of a loop', explain: '`mktime` turns 1 March 2024 and 1 April 2024 (both at noon local time) into `time_t` values; `difftime` gives 2678400 seconds, which is 31 days, because March has 31 days. The loop result is printed so the compiler cannot remove it. The measured CPU time differs on every run and machine, so the program prints only whether it is non-negative; `CLOCKS_PER_SEC` is 1000000 on POSIX systems such as Linux.',
        code: `#include <stdio.h>
#include <time.h>

static time_t make_date(int y, int m, int d)
{
    struct tm t = {0};
    t.tm_year = y - 1900;
    t.tm_mon = m - 1;
    t.tm_mday = d;
    t.tm_hour = 12;
    t.tm_isdst = -1;              /* let the library decide about daylight saving */
    return mktime(&t);
}

int main(void)
{
    double s = difftime(make_date(2024, 4, 1), make_date(2024, 3, 1));
    printf("difference: %.0f s = %.0f days\\n", s, s / 86400);

    clock_t start = clock();
    volatile unsigned long sum = 0;
    for (unsigned long i = 0; i < 10000000; i++)
        sum += i;
    double cpu = (double)(clock() - start) / CLOCKS_PER_SEC;
    printf("sum = %lu\\n", (unsigned long)sum);
    printf("CPU time measured, non-negative: %s\\n", cpu >= 0 ? "yes" : "no");
    printf("CLOCKS_PER_SEC = %ld\\n", (long)CLOCKS_PER_SEC);
    return 0;
}
`, tryThis: ['Print `cpu` with `%.3f` and run the program a few times.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Using `clock` to measure waiting or wall-clock time: it counts processor time only.',
        'Integer division: `(clock() - start) / CLOCKS_PER_SEC` is 0 for anything under a second when `clock_t` is an integer.',
        'Subtracting `time_t` values directly in portable code instead of calling `difftime`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:time-functions|time, mktime, strftime]]; [[fn:timespec-get|timespec_get]].' },
    ],
  },
  {
    slug: 'localtime-ctime',
    name: 'localtime, asctime, ctime',
    summary: 'Break a `time_t` into local calendar fields (`localtime`), or turn time into a fixed-format text line such as `Thu Jan  1 00:00:00 1970\\n` (`asctime`, `ctime`).',
    facts: [['Header', '[[hdr:time-h]]'], ['Signature', '`struct tm *localtime(const time_t *t)`, `char *ctime(const time_t *t)`'], ['Returns', 'a pointer to a **static** object, overwritten by the next call'], ['Output format', '`Www Mmm dd hh:mm:ss yyyy\\n`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A `time_t` is a single number; people want "Monday 14:05". `localtime` converts it into a `struct tm` with year, month, day, hour and so on, in the **local time zone**; `gmtime` does the same in UTC ([[fn:time-functions]]). `asctime` formats a `struct tm` as one fixed English line, and `ctime(&t)` is shorthand for `asctime(localtime(&t))`.' },
      { t: 'code', code: 'struct tm *localtime(const time_t *timer);\nchar      *asctime(const struct tm *timeptr);\nchar      *ctime(const time_t *timer);' },
      { t: 'list', items: [
        '`localtime` returns `NULL` if the time cannot be represented.',
        'All three return pointers to **static** objects inside the library ([[storage-duration]]): the next call overwrites the same object. Copy the `struct tm` (`struct tm copy = *localtime(&t);`) or the string if you need to keep it.',
        'The text from `asctime`/`ctime` is always 26 characters, ending in `\\n\\0`, and always in English.',
        'For any other layout, or for the user\'s language, use [[fn:time-functions|strftime]].',
      ] },
      { t: 'example', id: 'functions/localtime-ctime-1', title: 'Fixed text from a fixed time', explain: 'The time is fixed (one billion seconds after the 1970 epoch, which is how POSIX systems encode `time_t`), and it is broken down with `gmtime` so the output does not depend on the time zone: `Sun Sep  9 01:46:40 2001`. The line from `asctime` already ends with `\\n`. The last line checks the definition of `ctime` instead of printing local time, which would differ between machines.',
        code: `#include <stdio.h>
#include <string.h>
#include <time.h>

int main(void)
{
    time_t t = 1000000000;
    struct tm utc = *gmtime(&t);             /* copy: the library object is reused */
    printf("asctime: %s", asctime(&utc));
    printf("year %d, month %d, day %d, weekday %d\\n",
           utc.tm_year + 1900, utc.tm_mon + 1, utc.tm_mday, utc.tm_wday);

    char a[32], c[32];
    strcpy(a, asctime(localtime(&t)));
    strcpy(c, ctime(&t));
    printf("ctime == asctime(localtime): %s\\n", strcmp(a, c) == 0 ? "yes" : "no");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Keeping two results of `localtime` in two pointers: both point at the same object, which holds only the latest one.',
        'Printing `asctime(...)` with `"%s\\n"`: an empty line follows, because the string already ends in `\\n`.',
        'Forgetting `+ 1900` for the year and `+ 1` for the month.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:time-functions|time, gmtime, mktime, strftime]]; [[fn:clock-difftime|difftime]].' },
    ],
  },
  {
    slug: 'timespec-get',
    name: 'timespec_get',
    summary: 'Fills a `struct timespec` with the current calendar time in seconds and nanoseconds: finer than `time`.',
    facts: [['Header', '[[hdr:time-h]]'], ['Signature', '`int timespec_get(struct timespec *ts, int base)`'], ['Returns', '`base` on success, 0 on failure'], ['Since', 'C11']],
    body: [
      { t: 'sub', text: 'Why it exists' },
      { t: 'p', text: '[[fn:time-functions|time]] has a resolution of one second. Measuring how long a request or a frame took needs more. `timespec_get` stores the time as two members: `tv_sec` (a `time_t`, whole seconds) and `tv_nsec` (a `long`, nanoseconds, 0 to 999999999). The actual resolution depends on the system. `TIME_UTC` is the only base the standard defines.' },
      { t: 'code', code: 'struct timespec { time_t tv_sec; long tv_nsec; };\nint timespec_get(struct timespec *ts, int base);' },
      { t: 'example', id: 'functions/timespec-get-1', title: 'Elapsed wall-clock time with nanoseconds', explain: 'The call returns `TIME_UTC` (1 on glibc) when it succeeds. `tv_nsec` is always in range. The elapsed time is computed by combining seconds and nanoseconds into one `double`; its value changes on every run, so the program prints only checks that hold every time.',
        code: `#include <stdio.h>
#include <time.h>

static double seconds(struct timespec t)
{
    return (double)t.tv_sec + t.tv_nsec / 1e9;
}

int main(void)
{
    struct timespec a, b;
    if (timespec_get(&a, TIME_UTC) != TIME_UTC)
        return 1;
    volatile double x = 0;
    for (int i = 0; i < 1000000; i++)
        x += i * 0.5;
    timespec_get(&b, TIME_UTC);

    printf("tv_nsec in range: %s\\n", a.tv_nsec >= 0 && a.tv_nsec < 1000000000 ? "yes" : "no");
    printf("elapsed >= 0: %s\\n", seconds(b) - seconds(a) >= 0 ? "yes" : "no");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Subtracting only `tv_nsec`: when the second changes, it wraps around. Combine both members.',
        'Assuming nanosecond precision: the value is in nanoseconds, the clock may tick more coarsely.',
        'It measures calendar time: if the system clock is adjusted, the difference can jump.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:clock-difftime|clock]] measures processor time instead.' },
    ],
  },
];

// ───── new family: locales and wide characters ─────
const LOCALE_ITEMS: CatalogItem[] = [
  {
    slug: 'setlocale-localeconv',
    name: 'setlocale, localeconv',
    summary: 'Select the locale (the cultural conventions for characters, sorting, numbers, money and time) that locale-sensitive library functions use, and read its number-formatting rules.',
    facts: [['Header', '[[hdr:locale-h]]'], ['Signature', '`char *setlocale(int category, const char *locale)`'], ['Returns', 'the name of the locale now in effect, or `NULL` if the request failed'], ['Start-up locale', 'always `"C"`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Many library functions depend on conventions that differ between countries and languages: which bytes form a character ([[fn:multibyte-conversions]]), how `isalpha` classifies a byte, the order used by [[fn:strcoll-strxfrm|strcoll]], the decimal point printed by `printf("%f")`, and month names from `strftime`. Every C program starts in the portable `"C"` locale. `setlocale` switches to another one, usually the user\'s choice from the environment with `setlocale(LC_ALL, "")`.' },
      { t: 'code', code: 'char *setlocale(int category, const char *locale);\nstruct lconv *localeconv(void);' },
      { t: 'table', head: ['Category', 'Affects'], rows: [
        ['`LC_ALL`', 'everything below'],
        ['`LC_COLLATE`', '`strcoll`, `strxfrm`'],
        ['`LC_CTYPE`', 'character classification and multibyte/wide conversions'],
        ['`LC_MONETARY`', 'the money fields of `localeconv`'],
        ['`LC_NUMERIC`', 'the decimal point in `printf`, `scanf`, `strtod` and in `localeconv`'],
        ['`LC_TIME`', '`strftime`'],
      ] },
      { t: 'list', items: [
        '`locale`: `"C"` (the minimal portable locale), `""` (the user\'s locale from the environment), a name such as `"C.UTF-8"` or `"de_DE.UTF-8"` (which names exist is implementation-defined), or `NULL` to only **ask** which locale is in effect.',
        'Return value: a string naming the new locale, or `NULL` if it is not available; then nothing changed.',
        '`localeconv()` returns a pointer to a `struct lconv` describing number and money formatting, e.g. `decimal_point` and `thousands_sep`. Do not modify it; the next call may overwrite it.',
      ] },
      { t: 'example', id: 'functions/setlocale-localeconv-1', title: 'Query, change and inspect the locale', explain: '`setlocale(LC_ALL, NULL)` only asks; at start-up the answer is always `C`. In the `"C"` locale the decimal point is `.` and there is no thousands separator. The program then requests `C.UTF-8` for `LC_CTYPE` only; glibc 2.35 and later include it, so the call succeeds and `MB_CUR_MAX`, the longest multibyte character, grows from 1 to 6 bytes. If the locale were missing, the program says so instead of failing.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <locale.h>

int main(void)
{
    printf("start-up locale: %s\\n", setlocale(LC_ALL, NULL));
    struct lconv *lc = localeconv();
    printf("decimal point: \\"%s\\", thousands separator: \\"%s\\"\\n", lc->decimal_point, lc->thousands_sep);
    printf("MB_CUR_MAX in \\"C\\": %zu\\n", MB_CUR_MAX);

    if (setlocale(LC_CTYPE, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not available here\\n");
        return 0;
    }
    printf("LC_CTYPE is now %s, MB_CUR_MAX = %zu\\n", setlocale(LC_CTYPE, NULL), MB_CUR_MAX);
    return 0;
}
`, tryThis: ['Replace `"C.UTF-8"` with `""` to use the locale of your environment.'] },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Not checking for `NULL`: the requested locale may not exist on another machine.',
        'Switching `LC_NUMERIC` and then writing data files with `printf("%f")`: in a locale with a decimal comma the file contains `3,14`, which other programs may not read. Keep `LC_NUMERIC` as `"C"` for data.',
        'Changing the locale while other threads use locale-sensitive functions.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:multibyte-conversions]], [[fn:wide-strings]], [[fn:strcoll-strxfrm|strcoll]], [[fn:time-functions|strftime]].' },
    ],
  },
  {
    slug: 'multibyte-conversions',
    name: 'mblen, mbtowc, wctomb, mbstowcs, wcstombs',
    summary: 'Convert between multibyte text (a character may take several bytes, as in UTF-8) and wide characters (`wchar_t`, one value per character), using the current locale.',
    facts: [['Header', '[[hdr:stdlib-h]]'], ['Signature', '`int mbtowc(wchar_t *pwc, const char *s, size_t n)`'], ['Depends on', '`LC_CTYPE`'], ['Restartable versions', '`mbrtowc`, `wcrtomb` in [[hdr:wchar-h]]']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'In UTF-8, `é` is two bytes (`0xC3 0xA9`) and `€` is three ([[ascii]] covers only the one-byte characters). So `strlen` counts bytes, not characters, and indexing `s[i]` may land in the middle of a character. C offers two representations: **multibyte** strings (`char`, variable length, what files and terminals contain) and **wide** strings (`wchar_t`, one element per character). These functions convert between them according to the `LC_CTYPE` category of the locale ([[fn:setlocale-localeconv]]).' },
      { t: 'code', code: 'int    mblen(const char *s, size_t n);\nint    mbtowc(wchar_t *restrict pwc, const char *restrict s, size_t n);\nint    wctomb(char *s, wchar_t wc);\nsize_t mbstowcs(wchar_t *restrict dst, const char *restrict src, size_t n);\nsize_t wcstombs(char *restrict dst, const wchar_t *restrict src, size_t n);' },
      { t: 'table', head: ['Function', 'Converts', 'Returns'], rows: [
        ['`mblen(s, n)`', 'nothing; measures', 'bytes in the character at `s` (looking at most `n`), 0 for `\\0`, -1 if invalid'],
        ['`mbtowc(&wc, s, n)`', 'one multibyte character → one `wchar_t`', 'bytes used, 0 for `\\0`, -1 if invalid'],
        ['`wctomb(buf, wc)`', 'one `wchar_t` → bytes in `buf` (room for `MB_CUR_MAX`)', 'bytes written, or -1'],
        ['`mbstowcs(dst, src, n)`', 'a whole string → at most `n` wide characters', 'wide characters written (not counting `\\0`), or `(size_t)-1` if invalid'],
        ['`wcstombs(dst, src, n)`', 'a wide string → at most `n` bytes', 'bytes written, or `(size_t)-1`'],
      ] },
      { t: 'p', text: 'Passing `NULL` as the destination of `mbstowcs` or `wcstombs` only measures the result. These five functions keep a hidden conversion state, so they are not safe to use from several threads at once; the `mbr…`/`wcr…` versions in `<wchar.h>` take the state as an argument.' },
      { t: 'example', id: 'functions/multibyte-conversions-1', title: 'Count characters, not bytes', explain: 'In the C.UTF-8 locale the text `café €5` is 10 bytes: `c a f` (1 byte each), `é` (2), space, `€` (3), `5`. The loop asks `mblen` for the length of each character and prints it: 7 characters. `mbstowcs` converts the whole string to 7 wide characters; `€` becomes code point 8364 (U+20AC). `wctomb` turns `é` back into its 2 bytes, `c3 a9`.',
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_CTYPE, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not available here\\n");
        return 0;
    }
    const char *s = "caf\\xC3\\xA9 \\xE2\\x82\\xAC" "5";   /* "café €5" in UTF-8 */
    printf("bytes: %zu\\n", strlen(s));

    int chars = 0;
    for (const char *p = s; *p != '\\0'; chars++) {
        int len = mblen(p, MB_CUR_MAX);
        if (len < 0) { printf("invalid byte\\n"); return 1; }
        printf("%d ", len);
        p += len;
    }
    printf("-> %d characters\\n", chars);

    wchar_t w[16];
    size_t n = mbstowcs(w, s, 16);
    printf("mbstowcs: %zu wide characters, w[5] = %ld (U+%04lX)\\n", n, (long)w[5], (unsigned long)w[5]);

    char back[8];
    int k = wctomb(back, w[3]);
    printf("wctomb(w[3]) wrote %d bytes:", k);
    for (int i = 0; i < k; i++)
        printf(" %02x", (unsigned char)back[i]);
    printf("\\n");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Calling them in the `"C"` locale and expecting UTF-8: only `setlocale` enables multibyte decoding.',
        'Ignoring -1: invalid byte sequences are common in real input.',
        'Assuming `wchar_t` is 32 bits: on Windows it is 16 bits, and characters above U+FFFF need two units there ([[fn:uchar-conversions]]).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-strings]], [[fn:uchar-conversions]], [[fn:setlocale-localeconv|setlocale]].' },
    ],
  },
  {
    slug: 'wide-strings',
    name: 'wprintf, fgetws, wcslen, wcscpy, wcscmp, wcschr, wcsstr, wcstol, wmemcpy, fwide',
    summary: 'The `<wchar.h>` counterparts of the string and I/O functions, working on `wchar_t` strings written `L"..."`; a stream becomes wide-oriented after its first wide I/O call.',
    facts: [['Header', '[[hdr:wchar-h]]'], ['Signature', '`size_t wcslen(const wchar_t *s)`'], ['Literals', '`L\'x\'`, `L"text"`'], ['printf of wide text', '`%ls` and `%lc`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'Once text is converted to wide characters ([[fn:multibyte-conversions]]), one array element is one character, so lengths, indexing and searching work by characters. Almost every function in [[hdr:string-h]] and [[hdr:stdio-h]] has a wide twin: replace `str` with `wcs`, `mem` with `wmem`, and add a `w` to the I/O names.' },
      { t: 'table', head: ['Narrow', 'Wide', 'Note'], rows: [
        ['`strlen`, `strcpy`, `strcat`, `strcmp`', '`wcslen`, `wcscpy`, `wcscat`, `wcscmp`', 'counts and copies `wchar_t` elements'],
        ['`strchr`, `strstr`, `strtok`', '`wcschr`, `wcsstr`, `wcstok`', '`wcstok` takes an extra state pointer'],
        ['`memcpy`, `memset`', '`wmemcpy`, `wmemset`', 'counts are in `wchar_t` units, not bytes'],
        ['`strtol`, `strtod`', '`wcstol`, `wcstod`', ''],
        ['`printf`, `fgets`, `fputs`, `getchar`', '`wprintf`, `fgetws`, `fputws`, `getwchar`', 'formats are wide strings: `L"%d"`'],
        ['`EOF`, `int`', '`WEOF`, `wint_t`', 'the type that holds any `wchar_t` or `WEOF`'],
      ] },
      { t: 'sub', text: 'Stream orientation' },
      { t: 'p', text: 'A stream starts with no orientation. The first byte I/O function (`printf`, `fputs`) makes it **byte-oriented**; the first wide one (`wprintf`) makes it **wide-oriented**, and it stays that way. Mixing both on the same stream is undefined behaviour. `fwide(stream, 0)` reports the orientation: negative for byte, positive for wide, 0 for none. A wide-oriented stream converts each `wchar_t` to multibyte bytes using the locale, so call `setlocale` first.' },
      { t: 'example', id: 'functions/wide-strings-1', title: 'Counting and searching by characters', explain: 'After `setlocale`, `stdout` has no orientation yet (`fwide` gives 0); the first `wprintf` makes it wide, so `fwide` now returns a positive value (printed as `wide`; a wide string in `wprintf` needs `%ls`), and the program uses only wide output from then on. `wcslen(L"naïve café")` is 10 characters, although the UTF-8 text has 12 bytes. `wcschr` finds `é` at index 9, `wcsstr` finds `café` at index 6, and `wcstol` reads 42 from wide text and stops at `€`.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;
    int before = fwide(stdout, 0);
    wprintf(L"orientation before: %d\\n", before);
    wprintf(L"orientation after : %ls\\n", fwide(stdout, 0) > 0 ? L"wide" : L"byte");

    const wchar_t *s = L"na\\u00efve caf\\u00e9";     /* naïve café */
    wprintf(L"text: %ls, wcslen = %zu\\n", s, wcslen(s));
    wprintf(L"index of \\u00e9: %td\\n", wcschr(s, L'\\u00e9') - s);
    wprintf(L"index of caf\\u00e9: %td\\n", wcsstr(s, L"caf\\u00e9") - s);

    wchar_t copy[20];
    wcscpy(copy, s);
    wprintf(L"wcscmp(copy, s) = %d\\n", wcscmp(copy, s));

    wchar_t *end;
    long v = wcstol(L"42\\u20ac", &end, 10);
    wprintf(L"wcstol: %ld, stopped at %lc\\n", v, (wint_t)*end);
    return 0;
}
` },
      { t: 'sub', text: 'Reading wide lines' },
      { t: 'p', text: '`fgetws(buf, n, stream)` works like [[fn:fgets|fgets]] but stores wide characters and counts `n` in `wchar_t` units. `wmemcpy(dst, src, n)` copies `n` wide characters, that is `n * sizeof(wchar_t)` bytes.' },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Mixing `printf` and `wprintf` on `stdout`.',
        'Passing byte counts to `wmemcpy` or `fgetws`: their counts are in wide characters.',
        'Forgetting the `L` prefix: `wcslen("abc")` does not compile cleanly.',
        'Using `%s` instead of `%ls` for a `wchar_t *` in `printf`.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:wide-classification]], [[fn:multibyte-conversions]], [[hdr:wchar-h]].' },
    ],
  },
  {
    slug: 'wide-classification',
    name: 'iswalpha, iswdigit, iswspace, towupper, towlower, wctype, iswctype',
    summary: 'Classify and convert wide characters (`iswalpha(L\'é\')`) according to the locale: the `<wctype.h>` twins of the `<ctype.h>` functions.',
    facts: [['Header', '[[hdr:wctype-h]]'], ['Signature', '`int iswalpha(wint_t wc)`'], ['Returns', 'non-zero if the class matches'], ['Depends on', '`LC_CTYPE`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '[[fn:ctype-tests|isalpha]] tests one byte, so it cannot classify `é` or `ß`, which are several bytes in UTF-8. Each `<ctype.h>` test has a wide version taking a `wint_t`: `iswalpha`, `iswdigit`, `iswspace`, `iswupper`, `iswlower`, `iswalnum`, `iswpunct`, `iswprint`, `iswgraph`, `iswcntrl`, `iswxdigit`, `iswblank`; and `towupper`/`towlower` convert case. `wctype("alpha")` returns a handle for a class named at run time, tested with `iswctype(wc, handle)`; `wctrans("toupper")` with `towctrans` does the same for conversions.' },
      { t: 'code', code: 'int      iswalpha(wint_t wc);      /* and the other isw... tests */\nwint_t   towupper(wint_t wc);\nwctype_t wctype(const char *name);\nint      iswctype(wint_t wc, wctype_t desc);' },
      { t: 'example', id: 'functions/wide-classification-1', title: 'Letters beyond ASCII', explain: 'With a UTF-8 locale, `é`, `ß` and `ж` are letters, so `iswalpha` is true for them; `5` is a digit, `!` is punctuation. `towupper(L\'é\')` gives `É` and `towupper(L\'ж\')` gives `Ж`. `ß` has no single upper-case character, so `towupper` returns it unchanged. The `wctype("alpha")` handle gives the same answer as `iswalpha`.',
        code: `#include <stdio.h>
#include <wchar.h>
#include <wctype.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL)
        return 0;
    const wchar_t *s = L"\\u00e9\\u00df\\u0436" L"5!";   /* é ß ж 5 ! */
    wctype_t alpha = wctype("alpha");
    for (const wchar_t *p = s; *p; p++)
        wprintf(L"%lc: alpha %d, digit %d, punct %d, upper %lc, wctype %d\\n",
                (wint_t)*p, !!iswalpha(*p), !!iswdigit(*p), !!iswpunct(*p),
                (wint_t)towupper(*p), !!iswctype(*p, alpha));
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Using them in the `"C"` locale: then only ASCII letters are letters.',
        'Assuming case conversion is always one character to one character (German `ß` → `SS`).',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:ctype-tests]], [[fn:toupper-tolower]], [[fn:wide-strings]].' },
    ],
  },
  {
    slug: 'uchar-conversions',
    name: 'mbrtoc16, c16rtomb, mbrtoc32, c32rtomb',
    summary: 'Convert between multibyte text and the fixed-meaning character types `char16_t` (UTF-16 code units) and `char32_t` (code points), written `u"…"` and `U"…"`.',
    facts: [['Header', '[[hdr:uchar-h]]'], ['Signature', '`size_t mbrtoc32(char32_t *pc, const char *s, size_t n, mbstate_t *ps)`'], ['Types', '`char16_t`, `char32_t` (C11)'], ['Literals', '`u"…"`, `U"…"`, `u8"…"`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'The size and encoding of `wchar_t` differ between systems (32 bits on Linux, 16 on Windows). C11 added `char16_t` and `char32_t`, unsigned types of at least 16 and 32 bits; when `__STDC_UTF_16__` and `__STDC_UTF_32__` are defined they hold UTF-16 and UTF-32. These four functions convert between them and multibyte text, one character at a time, with an explicit `mbstate_t` so they can be restarted on partial input.' },
      { t: 'code', code: 'size_t mbrtoc16(char16_t *pc16, const char *s, size_t n, mbstate_t *ps);\nsize_t c16rtomb(char *s, char16_t c16, mbstate_t *ps);\nsize_t mbrtoc32(char32_t *pc32, const char *s, size_t n, mbstate_t *ps);\nsize_t c32rtomb(char *s, char32_t c32, mbstate_t *ps);' },
      { t: 'list', items: [
        '`s`, `n`: the bytes to read (at most `n`). `ps`: the conversion state; start it zeroed with `mbstate_t st = {0};`.',
        '`mbrtoc32` returns the number of bytes used, 0 for `\\0`, `(size_t)-2` if the bytes are an incomplete character (supply more), `(size_t)-1` if invalid.',
        '`mbrtoc16` may also return `(size_t)-3`: a character above U+FFFF needs two UTF-16 units (a surrogate pair); the second unit is delivered by the next call without consuming bytes.',
        '`c32rtomb(buf, c, &st)` writes the bytes for `c` into `buf` (room for `MB_CUR_MAX`) and returns how many.',
      ] },
      { t: 'example', id: 'functions/uchar-conversions-1', title: 'From UTF-8 bytes to code points and back', explain: 'With a UTF-8 locale, `mbrtoc32` reads `A` (1 byte, U+0041), `é` (2 bytes, U+00E9) and `😀` (4 bytes, U+1F600). `c32rtomb` turns U+1F600 back into its 4 bytes `f0 9f 98 80`. The `U"…"` literal has one `char32_t` per character plus the terminator, so `sizeof` is 16 bytes (4 × 4).',
        code: `#include <stdio.h>
#include <string.h>
#include <uchar.h>
#include <locale.h>

int main(void)
{
    if (setlocale(LC_ALL, "C.UTF-8") == NULL) {
        printf("C.UTF-8 is not available here\\n");
        return 0;
    }
    const char *s = "A\\xC3\\xA9\\xF0\\x9F\\x98\\x80";       /* "Aé😀" in UTF-8 */
    mbstate_t st = {0};
    size_t left = strlen(s);
    while (left > 0) {
        char32_t c;
        size_t used = mbrtoc32(&c, s, left, &st);
        if (used == (size_t)-1 || used == (size_t)-2) { printf("bad input\\n"); return 1; }
        printf("%zu byte%s -> U+%04lX\\n", used, used == 1 ? " " : "s", (unsigned long)c);
        s += used;
        left -= used;
    }

    char buf[8];
    mbstate_t out = {0};
    size_t k = c32rtomb(buf, U'\\U0001F600', &out);
    printf("c32rtomb wrote %zu bytes:", k);
    for (size_t i = 0; i < k; i++)
        printf(" %02x", (unsigned char)buf[i]);
    printf("\\nsizeof U\\"A\\\\u00e9\\\\U0001F600\\" = %zu\\n", sizeof U"A\\u00e9\\U0001F600");
    return 0;
}
` },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:multibyte-conversions]], [[universal-character-names]], [[hdr:uchar-h]].' },
    ],
  },
];

export const LOCALE_FAMILY: CatalogFamily = {
  title: 'Locales and wide characters',
  blurb: 'Text beyond ASCII: selecting a locale, converting between multibyte (UTF-8) and wide characters, and the wide versions of the string, I/O and classification functions.',
  items: LOCALE_ITEMS,
};

// ───── new family: threads and atomics (conditional features) ─────
const COND_THREADS = 'Conditional: an implementation that defines `__STDC_NO_THREADS__` does not provide `<threads.h>`. glibc 2.28 and later provide it (gcc on Linux); on older systems link with `-lpthread`.';

const THREAD_ITEMS: CatalogItem[] = [
  {
    slug: 'thread-functions',
    name: 'thrd_create, thrd_join, thrd_detach, thrd_current, thrd_sleep, thrd_yield, thrd_exit, call_once, tss_*',
    summary: 'Start functions running at the same time as `main` (threads), wait for them to finish and collect their result; plus one-time initialisation and per-thread storage.',
    facts: [['Header', '[[hdr:threads-h]] (conditional)'], ['Signature', '`int thrd_create(thrd_t *t, int (*f)(void *), void *arg)`'], ['Returns', '`thrd_success`, `thrd_nomem` or `thrd_error`'], ['Since', 'C11']],
    body: [
      { t: 'note', tone: 'info', title: 'Optional part of C', text: COND_THREADS },
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A **thread** is a separate flow of execution inside the same program: it runs a function of yours while `main` continues, and all threads share the program\'s global and heap objects. Splitting independent work (sum the first half of an array, sum the second half) between threads can use several processors at once. C11 made a small, portable thread library part of the standard.' },
      { t: 'code', code: 'int  thrd_create(thrd_t *thr, thrd_start_t func, void *arg);   /* thrd_start_t: int (*)(void *) */\nint  thrd_join(thrd_t thr, int *res);\nint  thrd_detach(thrd_t thr);\nthrd_t thrd_current(void);\nint  thrd_equal(thrd_t a, thrd_t b);\nint  thrd_sleep(const struct timespec *duration, struct timespec *remaining);\nvoid thrd_yield(void);\n_Noreturn void thrd_exit(int res);\nvoid call_once(once_flag *flag, void (*func)(void));' },
      { t: 'table', head: ['Function', 'What it does'], rows: [
        ['`thrd_create(&t, f, arg)`', 'starts a new thread that runs `f(arg)` ([[function-pointer-basics]]); stores its identifier in `t`'],
        ['`thrd_join(t, &res)`', 'waits until thread `t` has finished and stores the `int` its function returned (or passed to `thrd_exit`) in `res`'],
        ['`thrd_detach(t)`', 'nobody will join `t`; its resources are released when it ends'],
        ['`thrd_current()`, `thrd_equal`', 'the identifier of the calling thread; compare identifiers'],
        ['`thrd_sleep(&d, NULL)`', 'pause the calling thread for at least the duration `d`'],
        ['`thrd_yield()`', 'let other threads run'],
        ['`thrd_exit(res)`', 'end the calling thread with result `res`'],
        ['`call_once(&flag, f)`', 'calls `f` exactly once, however many threads call `call_once` with the same `flag` (initialised with `ONCE_FLAG_INIT`)'],
        ['`tss_create`, `tss_get`, `tss_set`, `tss_delete`', 'thread-specific storage: one value per thread under a shared key (like `_Thread_local`, [[kw:thread-local]])'],
      ] },
      { t: 'sub', text: 'Deterministic results' },
      { t: 'p', text: 'The order in which threads run is not specified. If two threads print, their lines may appear in any order. The example avoids that: each thread writes only its **own** element of an array, and `main` prints after joining all of them, so the output is always the same.' },
      { t: 'example', id: 'functions/thread-functions-1', title: 'Split a sum between four threads', explain: 'Each thread receives a pointer to its own `struct job` (start, end, result) and sums its quarter of 1..1000. No two threads touch the same object, so no locking is needed. `thrd_join` waits for each thread and collects the `int` returned by `sum_part` (its job number). Only after all joins does `main` read the partial sums: 31375 + 93875 + 156375 + 218875 = 500500, the same as 1000 × 1001 / 2. `call_once` runs `init` once even though all four threads call it.',
        code: `#include <stdio.h>
#include <threads.h>

struct job { int id, from, to; long sum; };
static once_flag once = ONCE_FLAG_INIT;
static int init_count = 0;

static void init(void) { init_count++; }

static int sum_part(void *arg)
{
    struct job *j = arg;
    call_once(&once, init);
    j->sum = 0;
    for (int i = j->from; i <= j->to; i++)
        j->sum += i;
    return j->id;
}

int main(void)
{
    thrd_t t[4];
    struct job jobs[4];
    for (int k = 0; k < 4; k++) {
        jobs[k] = (struct job){ k, k * 250 + 1, (k + 1) * 250, 0 };
        if (thrd_create(&t[k], sum_part, &jobs[k]) != thrd_success)
            return 1;
    }
    long total = 0;
    for (int k = 0; k < 4; k++) {
        int res;
        thrd_join(t[k], &res);
        printf("thread %d summed %d..%d = %ld\\n", res, jobs[k].from, jobs[k].to, jobs[k].sum);
        total += jobs[k].sum;
    }
    printf("total = %ld, init ran %d time\\n", total, init_count);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Passing the address of a loop variable that changes before the thread reads it: give each thread its own object, as above.',
        'Two threads writing the same object without a mutex or atomics: a **data race**, which is undefined behaviour ([[fn:mutex-functions]], [[fn:atomic-operations]]).',
        'Neither joining nor detaching a thread: its resources are never released.',
        'Returning from `main` while threads still run: the whole program ends.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:mutex-functions]], [[fn:condition-variables]], [[fn:atomic-operations]], [[hdr:threads-h]].' },
    ],
  },
  {
    slug: 'mutex-functions',
    name: 'mtx_init, mtx_lock, mtx_trylock, mtx_timedlock, mtx_unlock, mtx_destroy',
    summary: 'A mutex lets only one thread at a time run the code between `mtx_lock` and `mtx_unlock`, so shared data is never changed by two threads at once.',
    facts: [['Header', '[[hdr:threads-h]] (conditional)'], ['Signature', '`int mtx_lock(mtx_t *m)`'], ['Types', '`mtx_plain`, `mtx_timed`, `| mtx_recursive`'], ['Returns', '`thrd_success`, `thrd_busy`, `thrd_timedout` or `thrd_error`']],
    body: [
      { t: 'note', tone: 'info', title: 'Optional part of C', text: COND_THREADS },
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: '`counter++` is a read, an addition and a write ([[read-modify-write]]). If two threads do it at the same moment, both can read 5 and both write 6: one increment is lost. Worse, C calls two unsynchronised accesses to the same object, at least one a write, a **data race**: undefined behaviour. A **mutex** (mutual exclusion) is a lock: `mtx_lock` waits until no other thread holds it, and `mtx_unlock` releases it. Code between them, the **critical section**, runs in one thread at a time.' },
      { t: 'code', code: 'int  mtx_init(mtx_t *mtx, int type);\nint  mtx_lock(mtx_t *mtx);\nint  mtx_trylock(mtx_t *mtx);\nint  mtx_timedlock(mtx_t *restrict mtx, const struct timespec *restrict ts);\nint  mtx_unlock(mtx_t *mtx);\nvoid mtx_destroy(mtx_t *mtx);' },
      { t: 'list', items: [
        '`type`: `mtx_plain`; or `mtx_timed` to allow `mtx_timedlock`; either combined with `mtx_recursive` to let the owning thread lock it again (it must then unlock as many times).',
        '`mtx_trylock` returns `thrd_busy` immediately instead of waiting.',
        '`mtx_timedlock` waits until the absolute time `ts` (from `timespec_get`) and returns `thrd_timedout` if the lock was not obtained.',
        'Destroy a mutex only when no thread holds or waits for it.',
      ] },
      { t: 'example', id: 'functions/mutex-functions-1', title: 'Four threads, one shared counter', explain: 'Each thread adds 1 to `counter` 100000 times, always holding the mutex, so increments can never interleave: the result is exactly 4 × 100000 = 400000 on every run. Without the lock the program would have a data race; on real hardware the total then usually comes out smaller and different each time, but the language does not promise even that.',
        code: `#include <stdio.h>
#include <threads.h>

static mtx_t lock;
static long counter = 0;

static int work(void *arg)
{
    (void)arg;
    for (int i = 0; i < 100000; i++) {
        mtx_lock(&lock);
        counter++;                 /* critical section */
        mtx_unlock(&lock);
    }
    return 0;
}

int main(void)
{
    if (mtx_init(&lock, mtx_plain) != thrd_success)
        return 1;
    thrd_t t[4];
    for (int k = 0; k < 4; k++)
        thrd_create(&t[k], work, NULL);
    for (int k = 0; k < 4; k++)
        thrd_join(t[k], NULL);
    printf("counter = %ld (expected 400000)\\n", counter);
    mtx_destroy(&lock);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Forgetting to unlock on an early `return` inside the critical section: every other thread then waits forever.',
        'Two mutexes locked in different orders by different threads: each waits for the other (a deadlock). Always lock them in the same order.',
        'Locking a plain mutex twice in the same thread: undefined behaviour.',
        'Holding a lock during slow work: other threads stall. Keep critical sections short.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:atomic-operations]] for single variables; [[fn:condition-variables]] to wait for a state change.' },
    ],
  },
  {
    slug: 'condition-variables',
    name: 'cnd_init, cnd_wait, cnd_timedwait, cnd_signal, cnd_broadcast, cnd_destroy',
    summary: 'Let a thread sleep until another thread signals that something has changed (for example "the queue is not empty"), always together with a mutex.',
    facts: [['Header', '[[hdr:threads-h]] (conditional)'], ['Signature', '`int cnd_wait(cnd_t *c, mtx_t *m)`'], ['Wakes', '`cnd_signal`: one waiter; `cnd_broadcast`: all'], ['Always', 'recheck the condition in a `while` loop']],
    body: [
      { t: 'note', tone: 'info', title: 'Optional part of C', text: COND_THREADS },
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'A consumer thread must wait until a producer has put data in a shared buffer. Checking in a loop wastes a processor. A **condition variable** lets the consumer sleep and be woken. It is always used with a mutex that protects the shared state: `cnd_wait(&c, &m)` **atomically** unlocks `m` and sleeps; when woken it locks `m` again before returning.' },
      { t: 'code', code: 'int  cnd_init(cnd_t *cond);\nint  cnd_wait(cnd_t *cond, mtx_t *mtx);\nint  cnd_timedwait(cnd_t *restrict cond, mtx_t *restrict mtx, const struct timespec *restrict ts);\nint  cnd_signal(cnd_t *cond);\nint  cnd_broadcast(cnd_t *cond);\nvoid cnd_destroy(cnd_t *cond);' },
      { t: 'table', head: ['Step', 'Consumer', 'Producer'], rows: [
        ['1', 'lock `m`; the slot is empty, so `cnd_wait(&not_empty, &m)`: unlock and sleep', ''],
        ['2', '', 'lock `m`, put a value in the slot, `cnd_signal(&not_empty)`, unlock'],
        ['3', 'wakes, re-locks `m`, checks again: slot full, takes the value, signals `not_full`, unlocks', ''],
      ] },
      { t: 'p', text: 'A wait can end without a signal (a **spurious wakeup**), and another thread may have taken the data first, so the condition is always rechecked in a `while` loop, never an `if`.' },
      { t: 'example', id: 'functions/condition-variables-1', title: 'Producer and consumer with a one-item slot', explain: 'The producer puts the squares 1, 4, 9, 16, 25 into a single shared slot; the consumer takes each one. The `while (full)` / `while (!full)` loops make each side wait for the other, so every value is handed over exactly once and in order. The consumer stores what it received; `main` prints after both threads are joined, so the output is fixed: the received values and their sum 55.',
        code: `#include <stdio.h>
#include <stdbool.h>
#include <threads.h>

static mtx_t m;
static cnd_t not_empty, not_full;
static int slot;
static bool full = false;
static int received[5];

static int producer(void *arg)
{
    (void)arg;
    for (int i = 1; i <= 5; i++) {
        mtx_lock(&m);
        while (full)
            cnd_wait(&not_full, &m);
        slot = i * i;
        full = true;
        cnd_signal(&not_empty);
        mtx_unlock(&m);
    }
    return 0;
}

static int consumer(void *arg)
{
    (void)arg;
    for (int i = 0; i < 5; i++) {
        mtx_lock(&m);
        while (!full)
            cnd_wait(&not_empty, &m);
        received[i] = slot;
        full = false;
        cnd_signal(&not_full);
        mtx_unlock(&m);
    }
    return 0;
}

int main(void)
{
    mtx_init(&m, mtx_plain);
    cnd_init(&not_empty);
    cnd_init(&not_full);
    thrd_t p, c;
    thrd_create(&c, consumer, NULL);
    thrd_create(&p, producer, NULL);
    thrd_join(p, NULL);
    thrd_join(c, NULL);

    int sum = 0;
    printf("received:");
    for (int i = 0; i < 5; i++) {
        printf(" %d", received[i]);
        sum += received[i];
    }
    printf("\\nsum = %d\\n", sum);
    cnd_destroy(&not_empty);
    cnd_destroy(&not_full);
    mtx_destroy(&m);
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        '`if` instead of `while` around `cnd_wait`.',
        'Changing the shared state without holding the mutex: the signal can be lost between the check and the wait.',
        'Calling `cnd_wait` without holding the mutex: undefined behaviour.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[fn:mutex-functions]], [[fn:thread-functions]].' },
    ],
  },
  {
    slug: 'atomic-operations',
    name: 'atomic_load, atomic_store, atomic_fetch_add, atomic_compare_exchange_strong, atomic_flag',
    summary: 'Operations on `_Atomic` objects that are indivisible: a thread can never see half of one, and two increments can never be lost, without a mutex.',
    facts: [['Header', '[[hdr:stdatomic-h]] (conditional: `__STDC_NO_ATOMICS__`)'], ['Signature', '`C atomic_fetch_add(volatile A *obj, M arg)`'], ['Types', '`atomic_int`, `atomic_long`, `atomic_bool`, `atomic_flag`, …'], ['Default ordering', '`memory_order_seq_cst`']],
    body: [
      { t: 'sub', text: 'Why they exist' },
      { t: 'p', text: 'For one counter or one flag, a mutex is heavy. An **atomic** object ([[kw:atomic]]) guarantees that each operation on it happens as one indivisible step, even when several threads use it at once: there is no data race. `atomic_fetch_add(&n, 1)` reads, adds and writes in one step, so the lost-update problem of `counter++` cannot happen. The generic functions work for every atomic type; `A` stands for the atomic type and `C` for its plain type.' },
      { t: 'code', code: 'void atomic_store(volatile A *obj, C desired);\nC    atomic_load(const volatile A *obj);\nC    atomic_fetch_add(volatile A *obj, M arg);      /* also _sub, _or, _xor, _and */\nC    atomic_exchange(volatile A *obj, C desired);\n_Bool atomic_compare_exchange_strong(volatile A *obj, C *expected, C desired);\n_Bool atomic_flag_test_and_set(volatile atomic_flag *f);\nvoid  atomic_flag_clear(volatile atomic_flag *f);' },
      { t: 'table', head: ['Operation', 'Meaning'], rows: [
        ['`atomic_fetch_add(&a, v)`', 'add `v` to `a`; return the **old** value'],
        ['`atomic_compare_exchange_strong(&a, &exp, des)`', 'if `a == exp`, store `des` and return true; otherwise copy the current value of `a` into `exp` and return false'],
        ['`atomic_flag_test_and_set(&f)`', 'set the flag; return whether it was already set. `atomic_flag` is the one type guaranteed lock-free'],
        ['`_explicit` variants', 'take a `memory_order` argument'],
      ] },
      { t: 'sub', text: 'Memory order, at the C level' },
      { t: 'p', text: 'The ordering argument says what an atomic operation guarantees about **other** memory accesses around it. `memory_order_seq_cst` (the default) makes all such operations appear in one single order agreed by every thread: the easiest to reason about. `memory_order_release` on a store and `memory_order_acquire` on the load that reads it guarantee that everything the first thread wrote before the store is visible to the second thread after the load: the classic "publish data, then set a ready flag" pattern. `memory_order_relaxed` guarantees only that the operation itself is atomic, which is enough for a statistics counter. When unsure, use the default.' },
      { t: 'example', id: 'functions/atomic-operations-1', title: 'A counter, a maximum and a spin lock', explain: 'Four threads each add 1 to `hits` 100000 times with `atomic_fetch_add`: the total is exactly 400000, with no mutex. Each thread also offers a candidate to `best`: the compare-exchange loop retries until either `best` already holds something larger, or it replaces the value it saw. Whatever the timing, the result is the largest candidate, 40. The `atomic_flag` acts as a lock around the plain `long` variable `plain`, so it also ends at 400000.',
        code: `#include <stdio.h>
#include <stdatomic.h>
#include <threads.h>

static atomic_int hits = 0;
static atomic_int best = 0;
static atomic_flag busy = ATOMIC_FLAG_INIT;
static long plain = 0;

static void offer(int v)
{
    int cur = atomic_load(&best);
    while (v > cur && !atomic_compare_exchange_strong(&best, &cur, v))
        ;   /* cur now holds the newer value: test again */
}

static int work(void *arg)
{
    int id = *(int *)arg;
    for (int i = 0; i < 100000; i++) {
        atomic_fetch_add(&hits, 1);
        while (atomic_flag_test_and_set(&busy))
            ;                                  /* spin until we own the flag */
        plain++;
        atomic_flag_clear(&busy);
    }
    offer(id * 10);
    return 0;
}

int main(void)
{
    thrd_t t[4];
    int ids[4] = { 1, 2, 3, 4 };
    for (int k = 0; k < 4; k++)
        thrd_create(&t[k], work, &ids[k]);
    for (int k = 0; k < 4; k++)
        thrd_join(t[k], NULL);
    printf("hits  = %d\\n", atomic_load(&hits));
    printf("best  = %d\\n", atomic_load(&best));
    printf("plain = %ld\\n", plain);
    printf("atomic_int lock-free: %s\\n", atomic_is_lock_free(&hits) ? "yes" : "no");
    return 0;
}
` },
      { t: 'sub', text: 'Common mistakes' },
      { t: 'list', items: [
        'Combining two atomic operations and expecting the pair to be atomic: `if (atomic_load(&n) < 10) atomic_fetch_add(&n, 1);` can overshoot. Use a compare-exchange loop.',
        'Making only some accesses atomic: every concurrent access to the object must go through it.',
        'Using `volatile` for thread communication: `volatile` does not make operations atomic or ordered ([[kw:volatile]]).',
        'Spin locks around long work: waiting threads burn processor time.',
      ] },
      { t: 'sub', text: 'Related' },
      { t: 'p', text: '[[kw:atomic]]; [[fn:mutex-functions]]; [[hdr:stdatomic-h]].' },
    ],
  },
];

export const THREADS_FAMILY: CatalogFamily = {
  title: 'Threads and atomics',
  blurb: 'Optional C11 features: running functions concurrently with `<threads.h>`, protecting shared data with mutexes and condition variables, and lock-free updates with `<stdatomic.h>`.',
  items: THREAD_ITEMS,
};
