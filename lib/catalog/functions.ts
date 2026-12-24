import { MORE_FAMILIES } from './functions-more';
import { EXTRA_CONVERSION_ITEMS, EXTRA_ERROR_ITEMS, EXTRA_MEMORY_ITEMS, EXTRA_STRING_ITEMS } from './functions-extra';
import { FILE_FAMILY } from './functions-files';
import { ADV_CONTROL_ITEMS, ADV_CONVERSION_ITEMS, ADV_FILE_ITEMS, ADV_IO_ITEMS, ADV_MATH_ITEMS, ADV_STRING_ITEMS, ADV_TIME_ITEMS, LOCALE_FAMILY, THREADS_FAMILY } from './functions-advanced';
import { MATH_GROUP_ITEMS } from './functions-math';
import { NUMERIC_GROUP_ITEMS } from './functions-numeric';
import { WIDE_GROUP_ITEMS } from './functions-wide';
import type { Catalog, CatalogFamily, CatalogItem } from './types';

/** Cards from lib/catalog/functions-advanced*.ts, by the family they join. */
const numeric = (...slugs: string[]) => NUMERIC_GROUP_ITEMS.filter(i => slugs.includes(i.slug));
const ATOMIC_ITEMS = numeric('atomic-exchange-cas', 'atomic-fetch-ops', 'atomic-flags-fences');
const ADVANCED: Record<string, CatalogItem[]> = {
  'Input and output': ADV_IO_ITEMS, Files: ADV_FILE_ITEMS, Strings: ADV_STRING_ITEMS, 'Text to numbers': [...ADV_CONVERSION_ITEMS, ...numeric('inttypes-format-macros', 'intmax-functions')],
  Maths: [...ADV_MATH_ITEMS, ...MATH_GROUP_ITEMS, ...numeric('complex-construction', 'complex-exp-log', 'complex-trig', 'fenv-environment', 'float-limits', 'integer-limits')], 'Program control': [...ADV_CONTROL_ITEMS, ...numeric('errno-macros')], Time: ADV_TIME_ITEMS,
};

/** A closing "see also" sentence on existing cards, pointing to the related cards added later. */
const SEE_ALSO: Record<string, string> = {
  printf: 'To write your own printf-like function, pass its arguments on with [[fn:vprintf-family|vprintf and vfprintf]].',
  qsort: 'Once the array is sorted, [[fn:bsearch|bsearch]] finds an element in about log₂ n comparisons, using a comparator of the same kind.',
  'exit-atexit': 'Two faster ways to end a program skip some of this work: [[fn:quick-exit|quick_exit]] and [[fn:underscore-exit|_Exit]]; the _Exit card compares all of them.',
  'fseek-ftell-rewind': '[[fn:fgetpos-fsetpos|fgetpos and fsetpos]] save and restore a position as an opaque `fpos_t`, without the `long` limit of `ftell`.',
  'abs-llabs': '`labs` is the `long` version; [[fn:div-ldiv-lldiv|div, ldiv, lldiv]] return quotient and remainder together.',
};

const withAdvanced = (f: CatalogFamily): CatalogFamily => ({
  ...f,
  items: [...f.items, ...(ADVANCED[f.title] ?? [])].map(it => (SEE_ALSO[it.slug]
    ? { ...it, body: [...it.body, { t: 'sub', text: 'See also' }, { t: 'p', text: SEE_ALSO[it.slug] }] }
    : it)),
});

export const CATALOG: Catalog = {
  id: 'functions',
  title: 'Library functions',
  icon: 'SquareFunction',
  color: '#2f9e44',
  blurb: 'Every standard library function the course uses, and what it does inside.',
  families: ([
    // ───── INPUT AND OUTPUT ─────
    {
      title: 'Input and output',
      blurb: 'Printing text, reading the keyboard and building strings: the `<stdio.h>` functions, from the format string down to the system call.',
      items: [
        // ── printf ──
        {
          slug: 'printf',
          name: 'printf',
          summary: 'Turns values into text by following a format string, and writes that text to standard output (`stdout`).',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int printf(const char *fmt, ...)`'],
            ['Returns', 'characters written, or a negative number on error'],
            ['Writes to', '`stdout`, through its buffer'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: 'Inside the computer, the `int` 42 is four bytes holding the bit pattern `00101010 00000000 00000000 00000000` ([[bits-bytes]]). A terminal cannot show bits. It shows **characters**, so to see 42 on the screen something must turn that pattern into the two character codes for `\'4\'` and `\'2\'` (51 and 50 in [[ascii]]). That is the job of `printf`: convert values to text, lay the text out, and send it to the output.' },
            { t: 'p', text: 'Without it, you would write the conversion yourself for every type: divide by 10 for integers, a much harder algorithm for `double`, plus padding and alignment. `printf` does all of it from one template, the **format string**.' },

            { t: 'sub', text: 'The prototype, part by part' },
            { t: 'code', code: 'int printf(const char *fmt, ...);', caption: 'Declared in <stdio.h>.' },
            { t: 'table', head: ['Part', 'Meaning'], rows: [
              ['`int`', 'The return value: how many characters were written, or a negative number if writing failed.'],
              ['`const char *fmt`', 'The format string. What is passed is the **address** of its first character ([[memory-addresses]]); `printf` reads characters from there until the `\\0` byte that ends every string ([[esc:null-char]]). `const` is a promise that `printf` will not change it.'],
              ['`...`', 'Zero or more extra arguments of any type. The language does not say how many or of which types: only the format string tells `printf` that. See [[varargs]].'],
            ] },

            { t: 'sub', text: 'What happens during one call' },
            { t: 'p', text: 'Take `printf("x=%d\\n", x);` with `x` holding 42. On gcc / x86-64 Linux with glibc, the C library that ships with Linux, the call goes like this:' },
            { t: 'table', head: ['Step', 'What happens'], rows: [
              ['1. Call', 'Your code puts the address of `"x=%d\\n"` in register `rdi` and a copy of `x` (42) in register `rsi`, then jumps into `printf`.'],
              ['2. Read the format', '`printf` walks the format string one character at a time ([[format-string]]). `x` and `=` are copied as they are.'],
              ['3. Convert', 'At `%d` it takes the next argument as an `int` and turns 42 into digits by dividing by 10 again and again: 42 % 10 = 2, 4 % 10 = 4, giving `\'4\'`, `\'2\'`.'],
              ['4. Buffer', 'The characters `x=42\\n` are copied into `stdout`\'s **buffer**, a block of memory inside your program. Nothing has reached the screen yet ([[streams-buffers]]).'],
              ['5. Flush', 'When the buffer is flushed, the library makes one **system call**, `write(1, buffer, 5)`: it asks the kernel to deliver 5 bytes to file descriptor 1, which is `stdout`. The kernel passes them to the terminal, a file or a pipe.'],
              ['6. Return', '`printf` returns 5, the number of characters it produced.'],
            ] },
            { t: 'p', text: 'Step through it yourself below. Change the format string and the values, and watch the format pointer move, the arguments being read, the `stdout` buffer fill and the flush to the terminal.' },
            { t: 'visual', name: 'printfTrace' },

            { t: 'sub', text: 'How the format string is read', id: 'format-string' },
            { t: 'p', text: '`printf` reads the format string with a small **state machine**: a loop that is always in one of a few states and decides what to do from the current character.' },
            { t: 'list', items: [
              '**Copy text.** Any character other than `%` is copied to the output unchanged. `\\n` in the source is already a single newline character (code 10) by the time `printf` sees it ([[esc:newline]]).',
              '**Start a conversion.** At `%`, `printf` starts reading a **conversion specification**. `%%` is the special case that prints one `%` ([[fmt:percent]]).',
              '**Read the parts in a fixed order:** flags, then width, then precision, then length, then the conversion letter. Every part except the letter is optional.',
              '**Convert.** The letter decides how many bytes to take from the next argument and how to turn them into text. Then the machine goes back to copying text.',
              '**Stop** at the `\\0` that ends the format string.',
            ] },
            { t: 'code', code: '%  [flags]  [width]  [.precision]  [length]  conversion\n%      -        8          .3            l          f', caption: 'The parts of one conversion specification, in the only order printf accepts.' },
            { t: 'table', head: ['Part', 'Examples', 'What it controls', 'Details'], rows: [
              ['flags', '`-` `+` `0` space `#`', 'alignment, sign, zero padding', '[[fmt:left-align]], [[fmt:plus-sign]], [[fmt:zero-pad]]'],
              ['width', '`8`, `*`', 'minimum number of characters; padding is added, nothing is ever cut', '[[fmt:width]], [[fmt:star]]'],
              ['precision', '`.3`, `.*`', 'digits after the point for `%f`; maximum characters for `%s`', '[[fmt:precision]]'],
              ['length', '`hh` `h` `l` `ll` `z` `L`', 'the exact type of the argument', '[[fmt:hd-hhd]], [[fmt:ld-lld]], [[fmt:zu]], [[fmt:lf-long-double]]'],
              ['conversion', '`d i u x o c s f e g a p`', 'which kind of value and how to write it', '[[fmt:d-i]], [[fmt:u]], [[fmt:x]], [[fmt:o]], [[fmt:c]], [[fmt:s]], [[fmt:f]], [[fmt:e]], [[fmt:g]], [[fmt:a]], [[fmt:p]]'],
            ] },
            { t: 'p', text: 'Here is the machine reading `"x=%-5d|%.2f\\n"` with the arguments 42 and 3.14159:' },
            { t: 'table', head: ['Characters read', 'State', 'Output so far'], rows: [
              ['`x` `=`', 'copy text', '`x=`'],
              ['`%`', 'start a conversion', '`x=`'],
              ['`-`', 'flag: left-align', '`x=`'],
              ['`5`', 'width 5', '`x=`'],
              ['`d`', 'take the next argument as `int` (42), write `42`, pad on the right to 5 characters', '`x=42   `'],
              ['`|`', 'copy text', '`x=42   |`'],
              ['`%` `.` `2`', 'start a conversion, precision 2', '`x=42   |`'],
              ['`f`', 'take the next argument as `double` (3.14159), round to 2 decimals', '`x=42   |3.14`'],
              ['`\\n` `\\0`', 'copy the newline, then stop', '`x=42   |3.14` + newline'],
            ] },
            { t: 'p', text: 'Each conversion does real work. `%d` is the divide-by-10 loop from above. `%x` divides by 16 instead ([[hexadecimal]]). `%f` is the hardest: the `double` is stored in binary ([[ieee754]]), and glibc converts it to decimal exactly with big-number arithmetic before rounding it to the precision you asked for. `%s` copies characters from an address until it reaches `\\0`.' },
            { t: 'example', id: 'functions/printf-18', title: 'One value, many formats', explain: 'With the input `65 3.14159`, the first line shows the same `int` five ways: plain, right-aligned in 5 columns, left-aligned, zero-padded and with a forced sign. The second line shows the same bits as hexadecimal (41), octal (101) and as a character (65 is `A`). The third line shows the `double` with the default 6 decimals, 2 decimals, 3 decimals in 8 columns, scientific notation and the shortest form `%g`.',
              code: `#include <stdio.h>

int main(void)
{
    int n;
    double d;
    if (scanf("%d %lf", &n, &d) != 2) {
        printf("please type an int and a number\\n");
        return 1;
    }
    printf("[%d] [%5d] [%-5d] [%05d] [%+d]\\n", n, n, n, n, n);
    printf("[%x] [%o] [%c]\\n", (unsigned)n, (unsigned)n, n);
    printf("[%f] [%.2f] [%8.3f] [%e] [%g]\\n", d, d, d, d, d);
    return 0;
}
`, stdin: '65 3.14159\n', tryThis: ['Change the input to `-7 2.5` and look at `%+d` and `%x`.', 'Type a big number such as `123456` and see that `%5d` does not cut it.', 'Try `0.000012345` as the second number and compare `%f`, `%e` and `%g`.'] },

            { t: 'sub', text: 'How printf gets a variable number of arguments', id: 'varargs' },
            { t: 'p', text: 'A normal function has a fixed parameter list, so the compiler knows the type of every argument. `printf` is a **variadic** function: its `...` accepts any number of arguments of any type. The function itself has no way to ask "how many arguments did I get, and of what type?". The caller just places the values where the calling convention says, and `printf` trusts the format string to tell it what to fetch.' },
            { t: 'p', text: 'Inside, `printf` uses the `<stdarg.h>` machinery: it starts a `va_list` (a cursor over the extra arguments) and, for each conversion, calls `va_arg(ap, int)` or `va_arg(ap, double)` to fetch the next value as the type the specifier names. On x86-64 Linux the first integer-like arguments travel in registers `rsi`, `rdx`, `rcx`, `r8`, `r9` (after `fmt` in `rdi`), floating-point arguments in `xmm0` to `xmm7`, and the rest on the stack. `va_arg(ap, int)` reads the next integer register; `va_arg(ap, double)` reads the next `xmm` register.' },
            { t: 'p', text: 'Before a value goes into `...`, C applies the **default argument promotions**:' },
            { t: 'list', items: [
              '`char`, `signed char`, `unsigned char`, `short` and `_Bool` become `int` ([[integer-promotion]]). So `%c` and `%hd` actually receive an `int`; `printf` converts it back down.',
              '`float` becomes `double`. That is why `printf` has no separate specifier for `float`: `%f` prints both `float` and `double`.',
              '`int`, `long`, `double` and pointers are passed as they are.',
            ] },
            { t: 'example', id: 'functions/printf-24', title: 'Promotions in action', explain: 'With the input `A 0.1`, the `char` holding `A` arrives in `printf` as the `int` 65, and the `short` -2 as the `int` -2, so `%d` prints both correctly. The `float` 0.1 is widened to `double`, so `%f` works; with 10 decimals you can see that the `float` really holds 0.1000000015 ([[float-precision]]). Note the asymmetry: `scanf` needs `%f` for a `float` and `%lf` for a `double`, because it receives addresses, and addresses are never promoted.',
              code: `#include <stdio.h>

int main(void)
{
    char c;
    short s = -2;
    float f;
    if (scanf(" %c %f", &c, &f) != 2)
        return 1;

    printf("%d %d %f\\n", c, s, f);        /* char, short -> int; float -> double */
    printf("%c %hd %.10f\\n", c, s, f);    /* converted back for display */
    return 0;
}
`, stdin: 'A 0.1\n', tryThis: ['Type `z 2.5` instead.', 'Change `%.10f` to `%.20f` to see more of the stored float.'] },
            { t: 'p', text: 'Because `printf` trusts the format string, a wrong specifier makes it **read the wrong bytes**. In `printf("%d\\n", 3.5)`, the 3.5 goes into `xmm0`, but `%d` fetches the next integer register, `rsi`, which holds whatever was left there. The C standard calls this **undefined behaviour**: there is no right answer and the result can change from run to run.' },
            { t: 'code', code: 'printf("%d\\n", 3.5);\n/* gcc -Wall:\n   warning: format \'%d\' expects argument of type \'int\',\n            but argument 2 has type \'double\' [-Wformat=]  */', caption: 'A wrong specifier compiles, but gcc warns.' },
            { t: 'p', text: 'The compiler can catch this only because gcc knows `printf`\'s rules: when the format string is a literal, `-Wformat` (part of `-Wall`) parses it at compile time and checks each argument type. When the format is a variable, it cannot check, so always compile with `-Wall` and treat format warnings as errors.' },

            { t: 'sub', text: 'printf and the stdout buffer' },
            { t: 'p', text: '`printf` never writes to the screen directly. It writes into `stdout`\'s buffer, and the buffer is sent out with a `write` system call later ([[streams-buffers]]). What that means for `printf` in practice:' },
            { t: 'list', items: [
              'A prompt without `\\n`, such as `printf("Name? ")`, may not appear before your program waits for input when `stdout` is a pipe or a file. Call [[fn:fflush|fflush(stdout)]] after it.',
              'If the program crashes, text still in the buffer is lost. A debug `printf("got here")` with no newline can be missing even though the line ran.',
              'On a terminal `stdout` is line-buffered: each `\\n` flushes. Redirected to a file or pipe (`./prog > out.txt`), glibc fills a 4096-byte buffer first, so output order relative to `stderr` can change ([[fn:fprintf]]).',
              'Buffering is why `printf` is fast: a loop of 1000 `printf` calls into a file becomes one or two `write` system calls, not 1000.',
            ] },

            { t: 'sub', text: 'The return value' },
            { t: 'p', text: '`printf` returns the number of characters it produced, counting every newline and padding space, but not the `\\0`. It returns a negative number if output failed, for example when `stdout` is a closed pipe. Most programs ignore the value; programs that must not lose output (such as tools writing to a file) check it, or check [[fn:fflush]] at the end.' },
            { t: 'example', id: 'functions/printf-33', title: 'Underline a title using the return value', explain: 'With the input `Results`, `printf` writes `Title: Results` plus a newline, which is 15 characters, and returns 15. The loop ([[kw:for]]) then prints 14 dashes, one per visible character, so the underline is exactly as long as the title.',
              code: `#include <stdio.h>

int main(void)
{
    char word[32];
    if (scanf("%31s", word) != 1)
        return 1;

    int n = printf("Title: %s\\n", word);
    for (int i = 0; i < n - 1; i++)    /* n - 1: do not count the newline */
        putchar('-');
    putchar('\\n');
    printf("printf returned %d\\n", n);
    return 0;
}
`, stdin: 'Results\n', tryThis: ['Type a longer word.', 'Change the format to `"Title: %-12s|\\n"` and see how padding changes the count.'] },

            { t: 'sub', text: 'Common mistakes' },
            { t: 'list', items: [
              '**Wrong specifier for the type**: `%d` for a `long`, `%d` for a `size_t` (use `%zu`, [[fmt:zu]]), `%f` for an `int`. The value is read as the wrong type. Fix every `-Wformat` warning.',
              '**Missing argument**: `printf("%d %d\\n", a)` makes the second `%d` read a register nobody filled.',
              '**Forgetting the newline**: the next output continues on the same line, and the text may stay in the buffer.',
              '**Printing `%` with a single `%`**: write `%%`.',
              '**Passing user text as the format**: see the warning below.',
            ] },
            { t: 'note', tone: 'warn', title: 'Never use user text as the format string', text: '`printf(line)` treats every `%` in `line` as a conversion. A user who types `%x %x %x` makes `printf` print values from registers and the stack that were never passed, leaking memory contents, and `%n` (which *writes* the character count through an address) can even be used to overwrite memory. This is the classic **format string attack**. Write `printf("%s", line)` or `fputs(line, stdout)` instead. gcc warns about it with `-Wformat-security`.' },

            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Command-line tools', text: 'Tools like `ls -l` and `df` print aligned columns with widths such as `%8ld` and `%-20s`.' },
              { icon: 'FileText', title: 'Logs and reports', text: 'Servers write timestamped log lines with `printf`-style formatting; the same format engine is used by `fprintf` and `snprintf`.' },
              { icon: 'Cpu', title: 'Embedded debugging', text: 'Microcontroller firmware often provides a small `printf` that sends characters out of a serial port instead of to a terminal.' },
            ] },

            { t: 'example', id: 'functions/printf-38', edge: true, title: 'Width never cuts, precision does', explain: 'With the input `123456 abcdef`: `%3d` asks for *at least* 3 characters, so the 6-digit number is printed whole. For a string, `.3` is a *maximum*, so `%.3s` prints only `abc`. `%6.2s` combines them: at most 2 characters (`ab`), padded to 6 columns.',
              code: `#include <stdio.h>

int main(void)
{
    int n;
    char s[32];
    if (scanf("%d %31s", &n, s) != 2)
        return 1;

    printf("[%3d]\\n", n);       /* width is a minimum */
    printf("[%.3s]\\n", s);      /* precision is a maximum for %s */
    printf("[%6.2s]\\n", s);
    return 0;
}
`, stdin: '123456 abcdef\n', tryThis: ['Type `7 xy` and see the padding appear.', 'Change `%.3s` to `%.10s` with a short word.'] },
            { t: 'example', id: 'functions/printf-39', edge: true, title: 'Printing a percent sign', explain: 'With the input `0.875`, the value is multiplied by 100 and printed with one decimal in 5 columns. `%%` is not a conversion: it takes no argument and prints a single `%`. The output is `Progress:  87.5%`.',
              code: `#include <stdio.h>

int main(void)
{
    double done;
    if (scanf("%lf", &done) != 1)
        return 1;
    printf("Progress: %5.1f%%\\n", done * 100.0);
    return 0;
}
`, stdin: '0.875\n', tryThis: ['Type `1` and `0.0005`.', 'Remove one `%` from `%%` and read the gcc warning.'] },
          ],
        },

        // ── scanf ──
        {
          slug: 'scanf',
          name: 'scanf',
          summary: 'Reads characters from standard input (`stdin`), converts them by a format string, and stores the values at the addresses you pass.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int scanf(const char *fmt, ...)`'],
            ['Returns', 'number of values stored, or `EOF` if input ended first'],
            ['Reads from', '`stdin`, through its buffer'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: 'When a user types `42` and presses Enter, your program receives three characters: `\'4\'`, `\'2\'` and `\'\\n\'` (codes 52, 50, 10). To calculate with the number, you need the `int` 42 as bits. `scanf` is [[fn:printf]] in reverse: it reads text, converts it according to a format string, and stores the results in your variables.' },

            { t: 'sub', text: 'The prototype, part by part' },
            { t: 'code', code: 'int scanf(const char *fmt, ...);\n\nint age;\nscanf("%d", &age);   /* &age = the address of age */' },
            { t: 'table', head: ['Part', 'Meaning'], rows: [
              ['`int`', 'How many values were converted **and stored**, or `EOF` (negative; -1 with glibc) if input ended before the first conversion.'],
              ['`const char *fmt`', 'The format: conversions like `%d`, plus spaces and literal characters that the input must match.'],
              ['`...`', 'One **address** per conversion: where to store each result.'],
            ] },
            { t: 'p', text: 'Why `&age` and not `age`? C passes arguments by copying their values. `scanf(..., age)` would give `scanf` a copy of whatever `age` holds now, which is useless: `scanf` needs to know **where** `age` lives so it can write into it. `&age` is that location, the [[memory-addresses|address]] of `age`. Forgetting `&` makes `scanf` treat the variable\'s value as an address and write to a random place; gcc warns (`-Wformat`).' },

            { t: 'sub', text: 'What happens during one call' },
            { t: 'p', text: 'Take `scanf("%d", &age)` when the user types `  42abc` and Enter:' },
            { t: 'table', head: ['Step', 'What happens'], rows: [
              ['1. Buffer empty?', '`stdin`\'s buffer is empty, so glibc makes the system call `read(0, buffer, size)`. The program now **blocks**: it sleeps until input exists. On a terminal the kernel holds the typed characters until Enter, then hands over the whole line `"  42abc\\n"` (8 bytes).'],
              ['2. Skip whitespace', '`%d` skips spaces, tabs and newlines first. The two spaces are consumed.'],
              ['3. Read the number', 'It reads an optional `+`/`-`, then digits: `4`, `2`. Value so far: 4, then 4 × 10 + 2 = 42 (the same conversion as [[fn:strtol-strtod|strtol]]).'],
              ['4. Stop and push back', 'At `a`, which cannot be part of a number, it stops and puts `a` back. `"abc\\n"` stays in the buffer for the next read.'],
              ['5. Store', 'It writes 42 into the 4 bytes at the address `&age`.'],
              ['6. Return', 'It returns 1: one value stored.'],
            ] },
            { t: 'p', text: 'Try it below: edit the input and the format, and watch the read cursor move through the `stdin` buffer, what is skipped, what is converted, and what is left behind.' },
            { t: 'visual', name: 'scanfTrace' },

            { t: 'sub', text: 'Whitespace rules' },
            { t: 'table', head: ['In the format', 'What it does with the input'], rows: [
              ['`%d %i %u %x %o %f %lf %e %g %s %p`', 'Skip any amount of whitespace (spaces, tabs, newlines) first, then read.'],
              ['`%c`', 'Does **not** skip whitespace: it takes the very next character, even a space or `\\n`.'],
              ['`%[...]` and `%n`', 'Do not skip whitespace.'],
              ['A space, tab or `\\n` in the format', 'Skips **any amount** of whitespace in the input, including none. `" %c"` therefore reads the next non-blank character.'],
              ['Any other character, e.g. `-` in `"%d-%d"`', 'Must match the next input character exactly. If it does not, `scanf` stops (matching failure).'],
            ] },
            { t: 'note', tone: 'warn', title: 'A trailing space or \\n in the format', text: '`scanf("%d\\n", &x)` does not mean "read a line". The `\\n` means "skip whitespace until something else appears", so on a terminal `scanf` keeps waiting after Enter until you type a non-blank character. Put no whitespace at the end of a `scanf` format.' },

            { t: 'sub', text: 'The return value: success, matching failure, end of input' },
            { t: 'table', head: ['Input', 'Format', 'Returns', 'Why'], rows: [
              ['`42`', '`"%d"`', '1', 'One value stored.'],
              ['`7 9`', '`"%d %d"`', '2', 'Both stored.'],
              ['`7 x`', '`"%d %d"`', '1', 'First stored; `x` is a **matching failure** and stays in the buffer.'],
              ['`abc`', '`"%d"`', '0', 'Matching failure before anything was stored. `a` stays in the buffer.'],
              ['nothing (end of input, Ctrl+D)', '`"%d"`', '`EOF` (-1)', '**Input failure** before the first conversion.'],
            ] },
            { t: 'p', text: 'So the right test is `if (scanf("%d %d", &a, &b) == 2)`: compare with the number of values you asked for. Testing `!= EOF` is not enough, because a matching failure returns 0, and the variable is left unchanged (possibly uninitialised, [[initialization]]).' },
            { t: 'example', id: 'functions/scanf-16', title: 'Watch the return value', explain: 'The loop ([[kw:while]]) reads numbers while `scanf` returns 1. It reads 10, -3 and +7 (whitespace and newlines between them are skipped, the `+` sign is accepted). At `abc`, `%d` has a matching failure and returns 0. The `a` is still in the buffer, which the `getchar` call proves.',
              code: `#include <stdio.h>

int main(void)
{
    int x, r;
    while ((r = scanf("%d", &x)) == 1)
        printf("read %d\\n", x);

    printf("scanf returned %d\\n", r);
    if (r == 0)
        printf("next character in the buffer: '%c'\\n", getchar());
    return 0;
}
`, stdin: '10 -3\n   +7 abc 5\n', tryThis: ['Remove `abc` from the input: the loop ends with `EOF` (-1) instead.', 'Type `12x` and see that `scanf` happily reads 12 and leaves `x`.'] },

            { t: 'sub', text: 'Leftover characters and recovering from bad input' },
            { t: 'p', text: 'After a matching failure the bad character is still at the front of the buffer. Calling `scanf("%d")` again fails on the same character, forever. To recover, read and throw away the rest of the line with [[fn:getchar]], then try again.' },
            { t: 'example', id: 'functions/scanf-19', title: 'Skip a bad line and try again', explain: 'The first line `abc` makes `scanf` return 0. The inner loop reads and echoes characters until it reaches the newline, so the buffer is clean. The next line, `42`, converts. With `EOF` the program gives up, because no more input will ever arrive.',
              code: `#include <stdio.h>

int main(void)
{
    int age;
    for (;;) {
        int r = scanf("%d", &age);
        if (r == 1)
            break;
        if (r == EOF) {
            printf("no more input\\n");
            return 1;
        }
        printf("not a number, skipped: \\"");
        int c;
        while ((c = getchar()) != '\\n' && c != EOF)
            putchar(c);
        printf("\\"\\n");
    }
    printf("age = %d\\n", age);
    return 0;
}
`, stdin: 'abc\nten\n42\n', tryThis: ['Remove the `42` line so the input ends first.', 'Type `4 2` on one line: which number is used?'] },

            { t: 'sub', text: '%s needs a width' },
            { t: 'p', text: '`%s` reads characters until whitespace and stores them, plus a `\\0`, at the address you give. It has no idea how much room is there. `char name[8]` has 8 bytes; typing a 20-letter word makes `scanf("%s", name)` write 21 bytes, overwriting whatever lies after `name` in memory: a **buffer overflow**. Always give a width one less than the size: `%7s` for 8 bytes (7 characters + `\\0`).' },
            { t: 'note', tone: 'warn', title: 'gets is gone', text: 'The old `gets` function read a line with no size limit at all and caused countless security holes (the 1988 Morris worm used one). It was deprecated in C99 and **removed in C11**. Use [[fn:fgets]]. `scanf("%s")` without a width has exactly the same problem.' },
            { t: 'example', id: 'functions/scanf-23', edge: true, title: 'A width splits a long word', explain: 'With the input `Bartholomew`, `%7s` stores only `Barthol` (7 characters + `\\0` fill the 8 bytes). The other characters are not lost: they stay in the buffer, and the second `scanf` reads `omew`.',
              code: `#include <stdio.h>

int main(void)
{
    char part[8];                     /* room for 7 chars + '\\0' */
    if (scanf("%7s", part) == 1)
        printf("first:  %s\\n", part);
    if (scanf("%7s", part) == 1)
        printf("second: %s\\n", part);
    return 0;
}
`, stdin: 'Bartholomew\n', tryThis: ['Type `Al Bo` instead: whitespace also ends `%s`.', 'Change both widths to `%3s`.'] },

            { t: 'sub', text: 'Why scanf("%d") then fgets misbehaves' },
            { t: 'p', text: '`%d` stops right after the last digit, so the Enter key (`\\n`) stays in the buffer. [[fn:fgets]] reads *up to and including* the next `\\n`, so it immediately returns that leftover newline as an empty line. The fix is to consume the rest of the line after `scanf`, or to read every line with `fgets` and convert it with [[fn:sscanf]] or [[fn:strtol-strtod|strtol]].' },
            { t: 'example', id: 'functions/scanf-26', edge: true, title: 'fgets reads the leftover newline', explain: 'The input is `42`, Enter, `Ana Smith`, Enter. `scanf` reads 42 and leaves the `\\n`. The first `fgets` gets only that newline: 1 character. The second `fgets` finally gets the name. ([[fn:strcspn]] is used to cut off the newline before printing.)',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    int age;
    char name[32];
    if (scanf("%d", &age) != 1)
        return 1;

    fgets(name, sizeof name, stdin);
    printf("fgets #1 read %zu char(s)\\n", strlen(name));

    if (fgets(name, sizeof name, stdin) != NULL) {
        name[strcspn(name, "\\n")] = '\\0';
        printf("fgets #2: [%s], age %d\\n", name, age);
    }
    return 0;
}
`, stdin: '42\nAna Smith\n', tryThis: ['Put `42 Ana Smith` on one line: what does fgets #1 read now?', 'Change the first `scanf` format to `"%d "` (trailing space) and see what happens to the leftover newline.'] },
            { t: 'p', text: 'One more limit: if the number typed does not fit the type (`99999999999` for `%d`), the C standard says the behaviour is undefined, and `scanf` gives no way to detect it. Programs that need range checks read a line with `fgets` and convert with [[fn:strtol-strtod|strtol]], which reports overflow.' },
            { t: 'uses', items: [
              { icon: 'GraduationCap', title: 'Contest and exercise programs', text: 'Programming-contest solutions read their test data with `scanf("%d", ...)` because the input format is guaranteed.' },
              { icon: 'Database', title: 'Simple data files', text: '`fscanf`, the file version, reads whitespace-separated numbers from data files, for example a list of coordinates.' },
            ] },
            { t: 'example', id: 'functions/scanf-29', edge: true, title: '%c does not skip whitespace', explain: 'The input is `5`, Enter, `x`. `%d` reads 5 and stops before the newline. `%c` takes the very next character, the newline, code 10. The second `scanf` uses `" %c"`: the space skips the remaining whitespace, so it gets `x` (code 120).',
              code: `#include <stdio.h>

int main(void)
{
    int n;
    char c;
    if (scanf("%d%c", &n, &c) == 2)
        printf("n=%d, then %%c got code %d\\n", n, c);
    if (scanf(" %c", &c) == 1)
        printf("\\" %%c\\" got '%c' (code %d)\\n", c, c);
    return 0;
}
`, stdin: '5\nx\n', tryThis: ['Change the input to `5x`.', 'Remove the space in `" %c"`.'] },
          ],
        },

        // ── fgets ──
        {
          slug: 'fgets',
          name: 'fgets',
          summary: 'Reads one line, up to a size limit, from a stream into a `char` array and keeps the `\\n`; the safe way to read text.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`char *fgets(char *s, int n, FILE *f)`'],
            ['Returns', '`s`, or `NULL` at end of input or on error'],
            ['Reads at most', '`n - 1` characters, then adds `\\0`'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: 'Most input is line by line: a command, a name, a row of a file. `scanf("%s")` stops at the first space and has no size limit unless you give one; the old `gets` had no limit at all and was removed in C11. `fgets` reads a whole line, spaces included, and **never writes more bytes than you allow**.' },

            { t: 'sub', text: 'The prototype, part by part' },
            { t: 'code', code: 'char *fgets(char *s, int n, FILE *f);\n\nchar line[64];                      /* 64 chars in a row */\nfgets(line, sizeof line, stdin);    /* sizeof line is 64 */' },
            { t: 'table', head: ['Part', 'Meaning'], rows: [
              ['`char *s`', 'Where to store the line: the address of the first of a row of `char`s. `char line[64]` reserves 64 bytes in a row, and writing `line` as an argument passes the address of the first one.'],
              ['`int n`', 'The **total** number of bytes available at `s`, including room for the `\\0`. `fgets` reads at most `n - 1` characters. Pass `sizeof line` ([[sizeof]]) so the number always matches the real size.'],
              ['`FILE *f`', 'Which stream to read: `stdin` for the keyboard, or a file opened with `fopen` ([[streams-buffers]]).'],
              ['return `char *`', 'The same address `s` on success; `NULL` if input ended before any character was read, or on a read error.'],
            ] },

            { t: 'sub', text: 'What happens during one call' },
            { t: 'list', items: [
              '**1.** Take the next character from the stream\'s buffer. If the buffer is empty, refill it with the system call `read(0, ...)`, which **blocks** until the user presses Enter (or data arrives in a pipe). If `read` returns 0 bytes, that is end of input.',
              '**2.** Copy the character into `s`.',
              '**3.** Stop if that character was `\\n`, or if `n - 1` characters have been copied, or at end of input. Otherwise go back to step 1.',
              '**4.** Write `\\0` after the last character copied, so `s` is a proper string.',
              '**5.** Return `s`. If end of input came before even one character, return `NULL` instead.',
            ] },
            { t: 'p', text: 'Step through it below. Change the input line and the size `n`, and watch which bytes land in the array, where the `\\0` goes, and what stays in the `stdin` buffer for the next call.' },
            { t: 'visual', name: 'fgetsTrace' },

            { t: 'sub', text: 'How the size changes the result' },
            { t: 'p', text: 'Input line: `hello` and Enter, which is 6 characters: `h e l l o \\n`.' },
            { t: 'table', head: ['`n`', 'Stored in `s`', 'Left in the buffer'], rows: [
              ['64', '`hello\\n\\0` (7 bytes)', 'nothing'],
              ['7', '`hello\\n\\0` (exactly fits)', 'nothing'],
              ['6', '`hello\\0`', '`\\n`: the next `fgets` returns an "empty" line'],
              ['4', '`hel\\0`', '`lo\\n`'],
              ['1', '`\\0` only (no room for any character)', 'everything'],
            ] },

            { t: 'sub', text: 'Removing the newline' },
            { t: 'p', text: '`fgets` keeps the `\\n`, so the string `"yes\\n"` is not equal to `"yes"` ([[fn:strcmp]]). The usual one-line fix is:' },
            { t: 'code', code: 'line[strcspn(line, "\\n")] = \'\\0\';', caption: 'strcspn returns the index of the first \\n, or the string length if there is none.' },
            { t: 'p', text: '[[fn:strcspn]] counts characters until the first `\\n`. Writing `\\0` there ends the string one character earlier. If there was no newline, the index is the position of the existing `\\0`, so nothing changes: the line is safe either way.' },
            { t: 'example', id: 'functions/fgets-15', title: 'Read a line with spaces', explain: 'With the input `Ada Lovelace`, `fgets` stores 13 characters including the newline; `strlen` ([[fn:strlen]]) reports 13. After cutting the newline the length is 12, and the name prints without a line break inside the brackets.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[64];
    if (fgets(name, sizeof name, stdin) == NULL) {
        printf("no input\\n");
        return 1;
    }
    printf("length with newline:    %zu\\n", strlen(name));
    name[strcspn(name, "\\n")] = '\\0';
    printf("length without newline: %zu\\n", strlen(name));
    printf("Hello, [%s]!\\n", name);
    return 0;
}
`, stdin: 'Ada Lovelace\n', tryThis: ['Type an empty line (just Enter): the lengths are 1 and 0.', 'Remove the `strcspn` line and see where the `]` ends up.'] },

            { t: 'sub', text: 'Detecting a line that was too long' },
            { t: 'p', text: 'If the array holds no `\\n` after `fgets`, either the line was longer than `n - 1` characters, or the input ended without a final newline. The rest of a long line is still in the buffer: the next `fgets` continues from there. You can read the line in pieces, or throw the rest away with a [[fn:getchar]] loop.' },
            { t: 'example', id: 'functions/fgets-18', title: 'A long line read in pieces', explain: 'The array has 6 bytes, so each call gets at most 5 characters. `hello world` arrives as `hello`, ` worl` and `d`; only the last piece contains the newline, which marks the end of the line. The short line `ok` fits in one piece.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char piece[6];                       /* at most 5 chars + '\\0' */
    int k = 0;
    while (fgets(piece, sizeof piece, stdin) != NULL) {
        size_t len = strcspn(piece, "\\n");
        int line_ends = piece[len] == '\\n';
        piece[len] = '\\0';
        printf("piece %d: \\"%s\\"%s\\n", ++k, piece, line_ends ? "  <- end of line" : "");
    }
    return 0;
}
`, stdin: 'hello world\nok\n', tryThis: ['Change the size to `12` so `hello world` fits in one piece.', 'Change it to `2`: one character per call.'] },
            { t: 'example', id: 'functions/fgets-19', title: 'Reject lines that are too long', explain: 'A line, its newline and the `\\0` must fit in `line[8]`, so lines of up to 6 characters are accepted. When no `\\n` was read, the program drains the rest of the line with `getchar` so the next `fgets` starts on a fresh line. `ok` and `fine` are accepted; the long line is reported once, not split into pieces.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[8];
    while (fgets(line, sizeof line, stdin) != NULL) {
        size_t len = strcspn(line, "\\n");
        if (line[len] != '\\n' && len == sizeof line - 1) {
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;                        /* throw away the rest */
            printf("too long, skipped\\n");
            continue;
        }
        line[len] = '\\0';
        printf("accepted: %s\\n", line);
    }
    return 0;
}
`, stdin: 'ok\nthis line is too long\nfine\n', tryThis: ['Add the line `1234567` (exactly 7 characters): does it fit?', 'Raise the size to `32`.'] },

            { t: 'sub', text: 'NULL at end of input' },
            { t: 'p', text: '`fgets` returns `NULL` when the input has ended ([[eof]]) and nothing was read, so `while (fgets(...) != NULL)` reads every line of a file or of `stdin`. The contents of the array are unchanged in that case: do not use them. The last line of a file may have no `\\n`; `fgets` still returns it, and the next call returns `NULL`.' },
            { t: 'example', id: 'functions/fgets-22', edge: true, title: 'The last line has no newline', explain: 'The input is `one`, `two` and `three` with no Enter after `three`. `fgets` returns all three lines; only the first two contain a newline. The fourth call returns `NULL`, which ends the loop.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[32];
    int count = 0;
    while (fgets(line, sizeof line, stdin) != NULL) {
        count++;
        int has_newline = strchr(line, '\\n') != NULL;
        line[strcspn(line, "\\n")] = '\\0';
        printf("line %d: %-6s newline: %s\\n", count, line, has_newline ? "yes" : "no");
    }
    printf("fgets returned NULL after %d lines\\n", count);
    return 0;
}
`, stdin: 'one\ntwo\nthree', tryThis: ['Add an Enter after `three`.', 'Add an empty line between `one` and `two`: it is a line too.'] },

            { t: 'sub', text: 'Common mistakes' },
            { t: 'list', items: [
              '**Passing a size bigger than the array**, for example `fgets(line, 100, stdin)` with `char line[64]`: `fgets` trusts the number and can overflow. Use `sizeof line`.',
              '**Comparing without removing the newline**: `strcmp(answer, "yes")` is never 0 for `"yes\\n"`.',
              '**Ignoring `NULL`**: at end of input the array still holds the previous line, which then gets processed twice.',
              '**Mixing with `scanf`**: see [[fn:scanf]]: `scanf("%d")` leaves a `\\n` that the next `fgets` reads as an empty line.',
            ] },
            { t: 'p', text: 'The robust input pattern in C is: read a whole line with `fgets`, then take it apart with [[fn:sscanf]] or convert it with [[fn:strtol-strtod|strtol]]. Bad input can then never get stuck in `stdin`.' },
            { t: 'uses', items: [
              { icon: 'Settings', title: 'Config files', text: 'Programs read settings files line by line with `fgets`, skip lines starting with `#`, and split the rest at `=`.' },
              { icon: 'Terminal', title: 'Interactive prompts', text: 'Shells and REPLs read one command line at a time; `fgets` is the portable basic version of that.' },
              { icon: 'FileText', title: 'Text processing', text: 'Line-based tools such as `grep` or a CSV reader process input one line at a time with a fixed-size buffer.' },
            ] },
          ],
        },

        // ── getchar ──
        {
          slug: 'getchar',
          name: 'getchar',
          summary: 'Reads the next single character from `stdin` and returns its code as an `int`, or `EOF` when input has ended.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int getchar(void)`'],
            ['Returns', 'a character code 0–255, or `EOF` (negative; -1 with glibc)'],
            ['Same as', '`getc(stdin)`'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: '`getchar` is the smallest input operation: one character, nothing converted, nothing skipped. It is the building block for reading input your own way, such as counting, filtering, or throwing away the rest of a line after a [[fn:scanf]] error.' },
            { t: 'sub', text: 'Why it returns int, not char' },
            { t: 'p', text: 'A byte can hold 256 different values, and every one of them is a possible character. `getchar` must also be able to say "there is no more input". That is 257 different answers, which do not fit in a `char`. So it returns an `int`: 0 to 255 for a character (as an `unsigned char` value), and `EOF`, a negative number (-1 with glibc), for end of input ([[eof]]).' },
            { t: 'code', code: 'int c;                         /* int, not char */\nwhile ((c = getchar()) != EOF) {\n    /* use c */\n}' },
            { t: 'p', text: 'Storing the result in a `char` breaks this. If `char` is unsigned (as on ARM Linux), `c` can never equal -1 and the loop never ends. If `char` is signed (as on x86-64), the byte 255 becomes -1 and is mistaken for end of input ([[char-signedness]]).' },
            { t: 'sub', text: 'What happens inside' },
            { t: 'list', items: [
              'If `stdin`\'s buffer still holds characters, `getchar` just returns the next one and moves the read position forward by one. glibc implements this as a few machine instructions, which is why reading a large file with `getchar` is still fast.',
              'If the buffer is empty, it calls `read(0, buffer, size)` to refill it, and the program **blocks** until data arrives.',
              'On a terminal, the kernel collects what you type until Enter (so Backspace works), then delivers the whole line. That is why `getchar` seems to wait for Enter even though it only wants one character: the rest of the line waits in the buffer for the next calls.',
              'If `read` returns 0 bytes, input has ended (Ctrl+D on Linux, Ctrl+Z on Windows, or the end of a redirected file), and `getchar` returns `EOF`.',
            ] },
            { t: 'example', id: 'functions/getchar-7', title: 'Count characters, words and lines', explain: 'This is a small version of the Unix `wc` tool. Every character from `getchar` is counted, including the 3 newlines; each newline also counts a line. A word starts whenever a non-space character follows a space or the start of input. The input has 3 lines, 6 words and 23 characters.',
              code: `#include <stdio.h>

int main(void)
{
    int c;
    int chars = 0, words = 0, lines = 0;
    int in_word = 0;

    while ((c = getchar()) != EOF) {
        chars++;
        if (c == '\\n')
            lines++;
        if (c == ' ' || c == '\\n' || c == '\\t')
            in_word = 0;
        else if (!in_word) {
            in_word = 1;
            words++;
        }
    }
    printf("%d lines, %d words, %d characters\\n", lines, words, chars);
    return 0;
}
`, stdin: 'the cat\nsat on\nthe mat\n', tryThis: ['Add spaces between words: the word count stays the same.', 'Remove the last newline: one line fewer, one character fewer.'] },
            { t: 'example', id: 'functions/getchar-8', edge: true, title: 'Enter is a character too', explain: 'The input is `Hi` and Enter. `getchar` returns 72 (`H`), 105 (`i`), then 10, the newline that Enter produced. The fourth call finds no more input and returns `EOF`, which is -1 on Linux.',
              code: `#include <stdio.h>

int main(void)
{
    for (int i = 1; i <= 4; i++) {
        int c = getchar();
        printf("call %d returned %d\\n", i, c);
    }
    printf("EOF is %d here\\n", EOF);
    return 0;
}
`, stdin: 'Hi\n', tryThis: ['Change the input to a single space.', 'Make the input empty: every call returns -1.'] },
          ],
        },

        // ── putchar ──
        {
          slug: 'putchar',
          name: 'putchar',
          summary: 'Writes one character to `stdout` and returns it, or `EOF` on error.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int putchar(int c)`'],
            ['Returns', 'the character written, or `EOF` on error'],
            ['Same as', '`putc(c, stdout)`'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: '`putchar` is the output partner of [[fn:getchar]]: it writes exactly one character, with no format string to parse. It is the natural choice for drawing with characters or copying input to output one character at a time.' },
            { t: 'p', text: 'It takes an `int` so that it can be fed the result of `getchar` directly. The value is converted to `unsigned char` before writing, which keeps only the low 8 bits ([[narrowing]]). The character goes into `stdout`\'s buffer, like everything [[fn:printf]] writes, and reaches the screen when the buffer is flushed ([[streams-buffers]]). `putchar` adds **no** newline.' },
            { t: 'example', id: 'functions/putchar-2', title: 'A bar chart from numbers', explain: 'For each number read, the inner loop ([[kw:for]]) calls `putchar(\'#\')` that many times, then one `putchar(\'\\n\')` ends the row. The input `3 7 1 5` draws four bars.',
              code: `#include <stdio.h>

int main(void)
{
    int n;
    while (scanf("%d", &n) == 1) {
        printf("%2d ", n);
        for (int i = 0; i < n; i++)
            putchar('#');
        putchar('\\n');
    }
    return 0;
}
`, stdin: '3 7 1 5\n', tryThis: ['Add `0` and `12` to the input.', 'Change `\'#\'` to `\'*\'`.'] },
            { t: 'example', id: 'functions/putchar-3', title: 'Printing a number with putchar alone', stdin: '0\n42\n2026\n', explain: '`putchar` writes one **character code**, not a number. To print 42 it must write the codes of `\'4\'` and `\'2\'`: each digit `d` becomes `\'0\' + d` (48 + d in [[ascii]]), and the recursion prints the higher digits first. The last line shows the difference: `putchar(7 + \'0\')` writes the digit `7`, while `putchar(7)` writes code 7, the invisible bell character. (To change letters to capitals while copying, see [[fn:toupper-tolower]].)',
              code: `#include <stdio.h>

/* Print a non-negative number using only putchar: one character per digit. */
static void print_number(unsigned n)
{
    if (n >= 10)
        print_number(n / 10);          /* the higher digits first */
    putchar('0' + n % 10);             /* digit 7 becomes the character '7' (code 55) */
}

int main(void)
{
    unsigned n;
    while (scanf("%u", &n) == 1) {
        print_number(n);
        putchar('\\n');
    }
    putchar(7 + '0');                  /* the character '7' */
    putchar(7);                        /* code 7: the invisible BEL character, not '7' */
    putchar('\\n');
    return 0;
}
`, tryThis: ['Change `putchar(\'0\' + n % 10)` to `putchar(n % 10)` and look at the output: control codes 0 to 9, not digits.', 'Print the number in hexadecimal: divide by 16 and use `"0123456789ABCDEF"[n % 16]`.'] },
            { t: 'example', id: 'functions/putchar-4', edge: true, title: 'putchar keeps only the low 8 bits', explain: 'With the input `321`: 321 is 1 0100 0001 in binary. Converted to `unsigned char`, only the low 8 bits `0100 0001` remain, which is 65, `A`. `putchar` returns the character it actually wrote, 65.',
              code: `#include <stdio.h>

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;
    int r = putchar(n);
    printf("\\nputchar(%d) wrote code %d\\n", n, r);
    return 0;
}
`, stdin: '321\n', tryThis: ['Try `65`, `97` and `577` (= 65 + 2 × 256).', 'Try `55`, which is `\'0\'` + 7: it prints the digit 7.'] },
          ],
        },

        // ── puts ──
        {
          slug: 'puts',
          name: 'puts',
          summary: 'Writes a string to `stdout`, then a newline. No format string, so `%` is printed as it is.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int puts(const char *s)`'],
            ['Returns', 'a non-negative number, or `EOF` on error'],
            ['Adds', 'one `\\n` at the end'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: 'Printing a fixed line is the most common output job. `puts` does only that: it copies the characters of `s` up to (not including) the `\\0` into `stdout`\'s buffer, then adds `\\n`. Since it has no format string, it does not scan for `%` and cannot be tricked by `%` in user text the way [[fn:printf]] can.' },
            { t: 'p', text: 'gcc knows this too: when it sees `printf("Hello\\n")` with no conversions, it often replaces the call with `puts("Hello")` in the generated code (you can see it with `gcc -S`).' },
            { t: 'table', head: ['Function', 'Adds a newline?', 'Format string?'], rows: [
              ['`puts(s)`', 'yes', 'no'],
              ['`fputs(s, stdout)`', 'no', 'no'],
              ['`printf("%s", s)`', 'no', 'yes, but `s` is only data'],
            ] },
            { t: 'example', id: 'functions/puts-3', title: 'puts after fgets: one newline too many', explain: 'With the input `hello`, [[fn:fgets]] stores `hello\\n`. `puts` adds its own newline, so an empty line appears before `---`. `fputs` writes the string exactly as it is, so the line ends once.',
              code: `#include <stdio.h>

int main(void)
{
    char line[64];
    if (fgets(line, sizeof line, stdin) == NULL)
        return 1;

    puts(line);
    puts("---");
    fputs(line, stdout);
    puts("---");
    return 0;
}
`, stdin: 'hello\n', tryThis: ['Remove the newline with `line[strcspn(line, "\\n")] = \'\\0\';` (needs `<string.h>`) before the first `puts`.'] },
            { t: 'example', id: 'functions/puts-4', edge: true, title: 'Empty strings and percent signs', explain: '`puts("")` writes no characters, then the newline: an empty line. `puts("100% sure")` prints the `%` as it is, because `puts` never interprets it.',
              code: `#include <stdio.h>

int main(void)
{
    puts("first");
    puts("");
    puts("100% sure");
    return 0;
}
`, tryThis: ['Replace `puts("100% sure")` with `printf("100% sure\\n")` and read the warning.'] },
          ],
        },

        // ── snprintf / sprintf ──
        {
          slug: 'snprintf',
          name: 'snprintf, sprintf',
          summary: 'Format text like `printf`, but into a `char` array instead of `stdout`; `snprintf` never writes past the size you give.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int snprintf(char *s, size_t n, const char *fmt, ...)`'],
            ['Returns', 'the length the full text needs (without `\\0`)'],
            ['Unsafe twin', '`sprintf` has no size: avoid'],
            ['Since', 'C99 (`sprintf`: C89)'],
          ],
          body: [
            { t: 'p', text: 'Often you need formatted text as a **string** rather than on the screen: a file name like `report-007.txt`, a message to pass to another function, a line to send over the network. `snprintf` runs the same format engine as [[fn:printf]] ([[format-string]]), but writes the characters into an array in memory. No buffer is flushed and no system call is made.' },
            { t: 'sub', text: 'The prototype, part by part' },
            { t: 'table', head: ['Part', 'Meaning'], rows: [
              ['`char *s`', 'Where to write: the address of the first byte of a `char` array.'],
              ['`size_t n`', 'How many bytes may be written there, **including** the `\\0`. Pass `sizeof buf`. ([[size-t]])'],
              ['`fmt, ...`', 'Exactly as for `printf`.'],
              ['return `int`', 'How many characters the **complete** result has (without `\\0`), even if it did not fit. Negative on an encoding error.'],
            ] },
            { t: 'p', text: 'Inside, `snprintf` formats every conversion in full and counts every character. It copies characters into `s` only while there is room for them plus the `\\0`, so at most `n - 1` characters are stored, and it always writes the `\\0` (when `n` > 0). The return value is the full count, so:' },
            { t: 'code', code: 'int need = snprintf(buf, sizeof buf, "%s-%03d.txt", name, n);\nif (need < 0)                        /* encoding error */\n    ...\nelse if ((size_t)need >= sizeof buf) /* did not fit: buf holds a cut-off copy */\n    ...', caption: 'The standard truncation check.' },
            { t: 'example', id: 'functions/snprintf-5', title: 'Build a file name, detect truncation', explain: 'With the input `report 7`, the full text `report-007.txt` needs 14 characters; the array has 16 bytes, so it fits. Type a longer name and `need` becomes 16 or more: the array then holds only the first 15 characters plus `\\0`, and the program says so instead of using a wrong file name.',
              code: `#include <stdio.h>

int main(void)
{
    char name[32];
    int n;
    if (scanf("%31s %d", name, &n) != 2)
        return 1;

    char file[16];
    int need = snprintf(file, sizeof file, "%s-%03d.txt", name, n);
    printf("needed %d chars, array has %zu bytes\\n", need, sizeof file);
    if (need < 0)
        printf("encoding error\\n");
    else if ((size_t)need >= sizeof file)
        printf("TRUNCATED: \\"%s\\"\\n", file);
    else
        printf("ok: \\"%s\\"\\n", file);
    return 0;
}
`, stdin: 'report 7\n', tryThis: ['Type `summary 12` (exactly 15 characters: still fits).', 'Type `quarterly 2024`.', 'Type `report -5`: the minus sign takes one of the 3 digits of `%03d`.'] },
            { t: 'example', id: 'functions/snprintf-6', edge: true, title: 'Measure first with a size of 0', explain: 'With `n` = 0, `snprintf` writes nothing at all (so `NULL` is allowed as the address) but still returns the length the text would need. For the input `-2147483648`, the smallest `int`, that is 11 characters, so an array of 12 bytes is enough.',
              code: `#include <stdio.h>

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1)
        return 1;
    int len = snprintf(NULL, 0, "%d", x);
    printf("%d needs %d characters, so %d bytes with the '\\\\0'\\n", x, len, len + 1);
    return 0;
}
`, stdin: '-2147483648\n', tryThis: ['Try `0`, `7` and `2147483647`.', 'Change the format to `"%+08d"`.'] },
            { t: 'sub', text: 'sprintf: the version without a size' },
            { t: 'code', code: 'char small[8];\nsprintf(small, "user-%d", id);   /* id = 123456 -> needs 12 bytes: overflow */', caption: 'sprintf writes as many bytes as the text needs, whatever the array size.' },
            { t: 'note', tone: 'warn', title: 'Never sprintf into a small buffer', text: '`sprintf` has no size parameter, so it cannot stop. If the result is longer than the array, it writes past the end, over other variables or the function\'s return address: a **buffer overflow**, undefined behaviour and a classic security hole when the text comes from a user. gcc catches some cases at compile time (`-Wformat-overflow`), but not ones that depend on input. Use `snprintf` always; it costs nothing.' },
            { t: 'p', text: 'A common mistake is to use `snprintf`\'s return value as "the number of characters now in the array". After truncation it is larger than that. Use `strlen(buf)` ([[fn:strlen]]) if you need the stored length.' },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'File names and paths', text: 'Programs build names like `frame-0042.png` with `snprintf(path, sizeof path, "frame-%04d.png", i)`.' },
              { icon: 'Network', title: 'Network protocols', text: 'HTTP and SMTP servers compose header lines such as `Content-Length: 512` into buffers before sending them.' },
              { icon: 'Monitor', title: 'User interfaces', text: 'Games and GUIs format a score or a label into a string, then draw that string with a graphics library.' },
            ] },
          ],
        },

        // ── fprintf ──
        {
          slug: 'fprintf',
          name: 'fprintf',
          summary: 'Like `printf`, but you choose the stream: `stdout`, `stderr` or an open file.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int fprintf(FILE *f, const char *fmt, ...)`'],
            ['Returns', 'characters written, or a negative number on error'],
            ['Note', '`printf(...)` is `fprintf(stdout, ...)`'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: '`fprintf` takes one extra first argument, the stream to write to; everything after it works exactly like [[fn:printf]]. Its most important everyday use is sending error messages to **standard error**, `stderr`, instead of `stdout`.' },
            { t: 'sub', text: 'Why stdout and stderr are separate' },
            { t: 'p', text: 'A program\'s output is often data: `./report > result.txt` saves it to a file, and `./report | sort` feeds it to another program. Error messages must not end up inside that data. `stdout` is file descriptor 1 and `stderr` is file descriptor 2, so the shell can send them to different places: with `> result.txt`, the data goes to the file while errors still appear on the screen.' },
            { t: 'p', text: 'They are also buffered differently ([[streams-buffers]]). `stderr` is **unbuffered**: every `fprintf(stderr, ...)` ends in its own `write(2, ...)` system call, so the message is out even if the program crashes on the next line. `stdout` is line-buffered on a terminal and fully buffered (4096 bytes on glibc) when redirected.' },
            { t: 'example', id: 'functions/fprintf-4', title: 'Data to stdout, errors to stderr', explain: 'Valid numbers are printed to `stdout`, and the total at the end; the line `abc` is reported on `stderr`. The output panel on this site shows `stdout` (12, 30, total 42) and, in a separate block below it, `stderr` (`error: line 2: "abc" is not a number`). In a terminal with `./prog > out.txt`, only the error would stay on the screen.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    int lineno = 0, total = 0, n;

    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        line[strcspn(line, "\\n")] = '\\0';
        if (sscanf(line, "%d", &n) == 1) {
            printf("%d\\n", n);
            total += n;
        } else {
            fprintf(stderr, "error: line %d: \\"%s\\" is not a number\\n", lineno, line);
        }
    }
    printf("total %d\\n", total);
    return 0;
}
`, stdin: '12\nabc\n30\n', tryThis: ['Add more bad lines such as `x1`.', 'Change `stderr` to `stdout` and see the error move into the data.'] },
            { t: 'example', id: 'functions/fprintf-5', edge: true, title: 'Who comes first, stdout or stderr?', explain: 'The program writes A to `stdout`, B to `stderr`, C to `stdout`. In a terminal you would see A, B, C, because each `\\n` flushes `stdout`. When `stdout` is a pipe or file, as on this site, A and C wait in the buffer until the program ends, while B is written at once. So with `./prog 2>&1 | cat` the order becomes B, A, C. Here the panel shows `stdout` (A and C) and `stderr` (B) separately.',
              code: `#include <stdio.h>

int main(void)
{
    printf("A: stdout\\n");
    fprintf(stderr, "B: stderr\\n");
    printf("C: stdout\\n");
    return 0;
}
`, tryThis: ['Add `fflush(stdout);` after the first `printf`: now A is written before B even into a pipe.'] },
            { t: 'p', text: 'With a file opened by `fopen`, `fprintf(f, ...)` writes formatted text into that file\'s buffer in the same way; the bytes reach the disk when the buffer fills, on [[fn:fflush]], or when the file is closed with `fclose`.' },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Error messages', text: 'Unix tools print `usage:` and error messages with `fprintf(stderr, ...)` so they never corrupt piped output.' },
              { icon: 'FileText', title: 'Log and data files', text: 'Programs write CSV rows or log lines to files with `fprintf(f, "%s,%d\\n", name, value)`.' },
            ] },
          ],
        },

        // ── sscanf ──
        {
          slug: 'sscanf',
          name: 'sscanf',
          summary: 'Works like `scanf`, but reads from a string you already have instead of from `stdin`.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int sscanf(const char *s, const char *fmt, ...)`'],
            ['Returns', 'number of values stored, or `EOF` if the string ran out first'],
            ['Reads from', 'a string; no buffer, no system call'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: '`sscanf` has the same format rules as [[fn:scanf]] (whitespace skipping, `&` addresses, return value), but its input is the string `s`. The end of the string (`\\0`) plays the role of end of input. Nothing is read from the keyboard, nothing blocks, and no `read` system call is made.' },
            { t: 'p', text: 'Its big advantage: a string is not consumed. If parsing fails, the bad text is not stuck in `stdin`; you still have the whole line and can report it, or try a different format. That makes [[fn:fgets]] + `sscanf` the safe replacement for calling `scanf` directly.' },
            { t: 'example', id: 'functions/sscanf-2', title: 'Parse dates from lines', explain: 'Each line is read with `fgets`, then `sscanf` tries the format `"%d-%d-%d"`, where each `-` must match literally. `2024-03-15` gives 3 values. `15/03/2024` gives only 1: `%d` reads 15, then `/` does not match `-`. The program reports that line and goes on, and `1999-12-31` parses fine.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        int y, m, d;
        int got = sscanf(line, "%d-%d-%d", &y, &m, &d);
        if (got == 3)
            printf("%-12s -> day %d of month %d in %d\\n", line, d, m, y);
        else
            printf("%-12s -> only %d value(s) matched\\n", line, got);
    }
    return 0;
}
`, stdin: '2024-03-15\n15/03/2024\n1999-12-31\n', tryThis: ['Add a line `2024-3`.', 'Add an empty line: `sscanf` returns `EOF` (-1).'] },
            { t: 'example', id: 'functions/sscanf-3', edge: true, title: 'Detecting trailing junk', explain: '`"%d %c"` asks for a number and then one more non-blank character. If the line is a clean number, only the first conversion succeeds and `sscanf` returns 1. If anything follows, such as `abc`, the `%c` gets it and the return value is 2. ` 7 ` with spaces around it is still clean.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char line[64];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';
        int n;
        char extra;
        int got = sscanf(line, "%d %c", &n, &extra);
        if (got == 1)
            printf("[%s] clean number %d\\n", line, n);
        else if (got == 2)
            printf("[%s] number %d followed by '%c'...\\n", line, n, extra);
        else
            printf("[%s] not a number\\n", line);
    }
    return 0;
}
`, stdin: '42\n42abc\n 7 \nx9\n', tryThis: ['Add `3.5`: `%d` stops at the point.', 'For range checks, compare with [[fn:strtol-strtod|strtol]].'] },
            { t: 'p', text: 'Like `scanf`, `sscanf` cannot report a number that is too large for its type (that is undefined behaviour). When the value must be range-checked, convert with [[fn:strtol-strtod|strtol]] instead.' },
          ],
        },

        // ── fflush ──
        {
          slug: 'fflush',
          name: 'fflush',
          summary: 'Sends the bytes waiting in an output stream\'s buffer to their destination now, instead of later.',
          facts: [
            ['Header', '`<stdio.h>`'],
            ['Signature', '`int fflush(FILE *f)`'],
            ['Returns', '0, or `EOF` on a write error'],
            ['fflush(NULL)', 'flushes every output stream'],
            ['Since', 'C89'],
          ],
          body: [
            { t: 'p', text: 'Output functions like [[fn:printf]] collect characters in a buffer and send them with one `write` system call later ([[streams-buffers]]). That is efficient, but sometimes "later" is too late: a prompt must be visible before the program waits for input, a progress message must appear while work is still running, and log lines must be safe before something risky happens. `fflush` says "send it now".' },
            { t: 'sub', text: 'What happens inside' },
            { t: 'list', items: [
              'If the buffer of `f` holds *k* bytes, glibc calls `write(fd, buffer, k)`, repeating until all *k* bytes are accepted by the kernel.',
              'The buffer is then marked empty and new output starts filling it again.',
              'It returns 0, or `EOF` if `write` failed (disk full, closed pipe). This is the place where delayed output errors finally show up.',
              '`fflush(NULL)` does this for every open output stream.',
              'The bytes are now in the kernel. For a file, that does not yet mean they are on the disk; that needs the POSIX function `fsync`.',
            ] },
            { t: 'p', text: 'You often do not need to call it: returning from `main` or calling `exit` flushes all streams, a full buffer flushes itself, and on a terminal `stdout` flushes at each `\\n`. A crash, `abort()` or `_Exit()` does **not** flush.' },
            { t: 'example', id: 'functions/fflush-4', title: 'A prompt that appears in time', explain: 'The prompt has no `\\n`, so without `fflush` it could stay in the buffer while the program waits for input (always when `stdout` is a pipe, as on this site). With the input `Ada`, the output is `Your name? Hello, Ada!`: the typed name is not part of the output, so both appear on one line.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char name[32];
    printf("Your name? ");
    fflush(stdout);                   /* show the prompt before waiting */

    if (fgets(name, sizeof name, stdin) == NULL)
        return 1;
    name[strcspn(name, "\\n")] = '\\0';
    printf("Hello, %s!\\n", name);
    return 0;
}
`, stdin: 'Ada\n', tryThis: ['Run it in a real terminal with and without the `fflush` line, and with `| cat` after the command.'] },
            { t: 'example', id: 'functions/fflush-5', edge: true, title: 'Output lost without a flush', explain: 'With the input `0`, the program writes a line with `printf` and then ends with `_Exit`, which on glibc leaves without flushing: the text was still in the buffer, so the output is empty. Type `1` and `fflush` sends the line before `_Exit`, so it appears. A crash loses unflushed output in the same way.',
              code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int flush_first;
    if (scanf("%d", &flush_first) != 1)
        return 1;

    printf("this line was written by printf\\n");
    if (flush_first)
        fflush(stdout);
    _Exit(0);                         /* leave at once, no automatic flush */
}
`, stdin: '0\n', tryThis: ['Type `1`.', 'Replace `_Exit(0)` with `exit(0)`: `exit` flushes for you.'] },
            { t: 'sub', text: 'fflush(stdin) is undefined' },
            { t: 'p', text: 'The C standard defines `fflush` only for output streams. `fflush(stdin)` is **undefined behaviour**. Some Windows compilers made it discard typed input, so old tutorials use it after `scanf`; on Linux with glibc it does not clear what the user typed. To throw away the rest of a line, read it: `while ((c = getchar()) != \'\\n\' && c != EOF);` ([[fn:getchar]]).' },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Prompts and progress bars', text: 'Download tools print `\\r 45%` without a newline and call `fflush(stdout)` so the number updates in place.' },
              { icon: 'ShieldCheck', title: 'Safe logs', text: 'Servers flush their log file after each important entry so the record survives if the process is killed.' },
            ] },
          ],
        },
      ],
    },
    // The extra cards join their families; file functions get a family of their own after Input and output.
    ...MORE_FAMILIES.map(f => ({
      ...f,
      items: [...f.items, ...({ Strings: EXTRA_STRING_ITEMS, 'Text to numbers': EXTRA_CONVERSION_ITEMS, 'Program control': [...EXTRA_MEMORY_ITEMS, ...EXTRA_ERROR_ITEMS] } as Record<string, typeof f.items>)[f.title] ?? []],
    })).flatMap((f, i) => (i === 0 ? [FILE_FAMILY, f] : [f])),
  ] as CatalogFamily[]).map(withAdvanced).concat([{ ...LOCALE_FAMILY, items: [...LOCALE_FAMILY.items, ...WIDE_GROUP_ITEMS] }, { ...THREADS_FAMILY, items: [...THREADS_FAMILY.items, ...ATOMIC_ITEMS] }]),
};
