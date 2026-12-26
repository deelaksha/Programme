import type { Lesson } from '../lessons';
import { headersAssessment, headersIntermediatePractice } from '../assessments/headers';

export const lesson: Lesson = {
    id: 'headers',
    group: 'Introduction',
    title: 'Header files',
    icon: 'FileCode2',
    color: '#7048e8',
    tagline: 'What a header file is, why every program starts with #include <stdio.h>, and what goes wrong without it.',
    minutes: 14,
    keyPoints: [
      "A header file (`.h`) declares ready-made tools, such as `printf` in `<stdio.h>`, so the compiler knows their names and types before you use them.",
      "`#include <stdio.h>`: one directive per line, no semicolon, exact lower-case spelling, at the top of the file.",
      "A missing header gives `implicit declaration of function` (a warning in gcc 13, an error in gcc 14 and clang 16). A misspelt one stops the build with `No such file or directory`.",
      "Standard headers can be included in any order and more than once. Your own headers need an include guard to allow that.",
      "With gcc, `\"name.h\"` searches the including file's folder first, then everything `<name.h>` searches; `<name.h>` searches `-I` folders, then the system folders.",
      "Headers mostly hold declarations, macros and types; the compiled code of `printf` is in the C library, and the linker connects your call to it.",
    ],
    blocks: [
      { t: 'p', text: 'A **header file** is a text file, with a name ending in `.h`, that tells the compiler about ready-made tools so your program can use them. The most used one is `<stdio.h>`, which makes `printf` available for printing text.' },
      { t: 'sub', text: 'Why it is needed' },
      { t: 'p', text: 'C itself has no command for printing, reading the keyboard or computing a square root. Those tools come with every C compiler as the **standard library**. Before your code can call one, the compiler must know its name, what it needs and what it gives back. A header provides exactly that, and one line brings it in.' },
      { t: 'sub', text: 'Syntax' },
      { t: 'visual', name: 'syntaxExplorer', preset: 'include' },
      { t: 'list', items: [
        '`#` marks a **preprocessor directive**: an instruction handled *before* real compilation starts.',
        '`include` means "copy the contents of this file here".',
        '`<stdio.h>` is the file: **st**an**d**ard **i**nput/**o**utput **h**eader. It declares `printf`, `puts`, `scanf`, `getchar` and more.',
      ] },
      { t: 'note', tone: 'info', title: 'Reference platform', text: 'Recorded outputs and compiler messages in this course come from Linux x86-64, gcc 13 and the C17 standard (`-std=c17 -Wall -Wextra`). Where another compiler or system behaves differently, the page says so.' },

      // ───── compilation-pipeline ─────
      { t: 'h', slug: 'from-source-code-to-a-program', text: 'From source code to a program', id: 'compilation-pipeline' },
      { t: 'p', text: 'The CPU cannot read C. It only runs **machine code**: numbered instructions stored as bytes, such as `e8` for "call a function". Something has to translate your text into those bytes. gcc does it in four separate stages, each run by its own program. The command `gcc hello.c -o hello` simply runs all four in a row and deletes the files in between.' },
      { t: 'p', text: 'Click each stage below (or use **Next stage**) to see what goes in and what comes out.' },
      { t: 'visual', name: 'pipeline' },
      { t: 'p', text: 'These four stages are how gcc works. The C standard describes the same job more precisely as eight *translation phases* (when comments disappear, when string literals are joined); see [[translation-phases]].' },
      { t: 'table', head: ['Stage', 'Program gcc runs', 'Produces', 'Stop here with', 'For an 8-line hello.c'], rows: [
        ['1. Preprocess', '`cpp` (built into `cc1`)', '`hello.i`: plain C text with every `#include` pasted in and every macro replaced', '`gcc -E hello.c -o hello.i`', 'about 820 lines'],
        ['2. Compile', '`cc1`', '`hello.s`: assembly language, one line per CPU instruction', '`gcc -S hello.c`', 'about 50 lines'],
        ['3. Assemble', '`as`', '`hello.o`: an **object file**, machine code with holes where outside functions go', '`gcc -c hello.c`', 'about 1.5 KB'],
        ['4. Link', '`ld` (via `collect2`)', '`hello`: the executable, with every hole filled in', '`gcc hello.o -o hello`', 'about 16 KB'],
      ] },
      { t: 'sub', text: 'What each file looks like' },
      { t: 'p', text: 'Here is a real trace for this program, made with gcc 13 on x86-64 Linux. Add `-save-temps` to any gcc command to keep all the in-between files and open them yourself.' },
      { t: 'code', caption: 'hello.c', code: `#include <stdio.h>

int main(void)
{
    int x = 42;
    printf("x = %d\\n", x);
    return 0;
}` },
      { t: 'code', caption: 'hello.s (stage 2): the call to printf, in assembly', code: `    movl    $42, -4(%rbp)        # x = 42: store 42 in memory
    movl    -4(%rbp), %eax       # load x into a register
    movl    %eax, %esi           # 2nd argument: x
    leaq    .LC0(%rip), %rax     # address of "x = %d\\n"
    movq    %rax, %rdi           # 1st argument: the format string
    movl    $0, %eax
    call    printf@PLT           # jump to printf (address not known yet)` },
      { t: 'code', caption: 'hello.o (stage 3): the call instruction is the byte e8 followed by a 4-byte address that is still zero', code: `$ objdump -d hello.o | grep call
  27:   e8 00 00 00 00          call   2c <main+0x2c>
$ nm hello.o
0000000000000000 T main          # T: defined here (in the text section)
                 U printf        # U: used here, but Undefined` },
      { t: 'p', text: 'The `U printf` line is the whole reason stage 4 exists: the object file *uses* `printf` but does not contain it. How the linker fills that hole is on the [[linking]] page.' },

      { t: 'h', slug: 'your-first-program', text: 'Your first program' },
      { t: 'p', text: 'Run the program below first, then read what each line does. Every line gets its own full page later; the links take you there.' },
      { t: 'table', head: ['Line', 'What it does', 'Full explanation'], rows: [
        ['`#include <stdio.h>`', 'Makes `printf` known to the compiler.', 'this lesson'],
        ['`int main(void)`', 'Where your program starts running. Every C program has exactly one `main`.', '[[main-function]]'],
        ['`printf("Hello, C!\\n");`', 'Prints the text. `\\n` ends the line. The code of `printf` comes from the C library.', '[[fn:printf]]'],
        ['`return 0;`', 'Ends `main` and reports *success* to whoever started the program.', '[[exit-status]]'],
      ] },
      { t: 'example', id: 'headers-16', title: 'Your first program', explain: 'Without `#include <stdio.h>` the compiler would not know what `printf` is. Run it, then delete the first line and run again to see the warning.',
        code: `#include <stdio.h>

int main(void)
{
    printf("Hello, C!\\n");
    return 0;
}
`, tryThis: ['Change the message and add a second printf. A changed program that compiles cleanly counts as an experiment.', 'Delete the #include line and press Run. Read the warning: the next page explains it.'] },

      // ───── include-directive ─────
      { t: 'h', slug: 'include-pastes-a-file', text: '#include pastes a file', id: 'include-directive' },
      { t: 'p', text: 'The preprocessor is a **text tool**. It does not understand C at all. When it meets `#include <stdio.h>` it deletes that line and puts the **entire text** of the file `stdio.h` in its place. If that file includes other files, they are pasted too, and so on.' },
      { t: 'p', text: 'For the 8-line `hello.c` above, gcc 13 with glibc 2.39 pastes in about 30 header files, and the result `hello.i` is about **820 lines** long. Your 8 lines are at the very bottom. Only then does the real compiler (stage 2) start reading.' },
      { t: 'code', caption: 'The end of hello.i, from gcc -E hello.c (line markers removed)', code: `extern int printf (const char *__restrict __format, ...);
extern int sprintf (char *__restrict __s,
      const char *__restrict __format, ...) __attribute__ ((__nothrow__));
...about 800 more lines of declarations...

int main(void)
{
    int x = 42;
    printf("x = %d\\n", x);
    return 0;
}` },
      { t: 'p', text: 'Where the preprocessor finds the file, and how `<…>` and `"…"` differ, is on [[custom-headers]]. The system folders gcc searches for `<…>` on this platform:' },
      { t: 'code', caption: 'The system folders on gcc 13, x86-64 Ubuntu (echo | gcc -E -v -)', code: `#include <...> search starts here:
 /usr/lib/gcc/x86_64-linux-gnu/13/include     <- gcc's own headers (stddef.h, stdarg.h, ...)
 /usr/local/include                           <- libraries you installed yourself
 /usr/include/x86_64-linux-gnu                <- glibc headers for this CPU
 /usr/include                                 <- stdio.h, stdlib.h, math.h, ...
End of search list.` },
      { t: 'p', text: 'If no folder has the file, preprocessing stops at once: `fatal error: studio.h: No such file or directory`. Nothing else is compiled.' },
      { t: 'p', text: 'The visual below follows one function call through every stage. Pick `printf`, `sqrt` or `strlen`, switch the `#include` and `-lm` on and off, and step through: see what gets pasted, what the compiler checks, what hole the object file has and where the linker finds the code.' },
      { t: 'visual', name: 'includeTrace' },
      { t: 'note', tone: 'warn', title: 'Common mistakes', text: 'No semicolon after `#include`. Spelling counts: `<stdio.h>` not `<studio.h>`. Each directive goes on its own line.' },

      { t: 'h', slug: 'what-is-inside-stdio-h', text: 'What is inside <stdio.h>?' },
      { t: 'p', text: 'A standard header is mostly *declarations*: the compiled code of `printf` is not in `<stdio.h>` but in the C library (`libc.so.6` with glibc), and the linker connects your call to it. The C standard does not forbid code in headers, though, and real ones contain some: glibc\'s `<stdio.h>` pulls in `<bits/stdio.h>` when you compile with optimisation, which defines `getchar` as an inline function, `{ return getc (stdin); }`. The bulk of a header is three kinds of things, all of which only matter to the compiler. These excerpts are copied from `/usr/include/stdio.h` (glibc 2.39, a glibc detail, not a C rule).' },
      { t: 'code', caption: '1. Declarations: the name and types of each function and variable', code: `extern int printf (const char *__restrict __format, ...);
extern int puts (const char *__s);
extern FILE *stdout;        /* Standard output stream.  */` },
      { t: 'code', caption: '2. Macros: names the preprocessor replaces with text', code: `#define BUFSIZ 8192
#define EOF (-1)
#define SEEK_SET    0   /* Seek from beginning of file.  */` },
      { t: 'code', caption: '3. Typedefs: new names for types (FILE is from bits/types/FILE.h, pasted in by stdio.h)', code: `typedef struct _IO_FILE FILE;
typedef __fpos_t fpos_t;
typedef __ssize_t ssize_t;` },
      { t: 'p', text: 'The parameter names start with `__` (as in `__format`) on purpose. Names starting with two underscores are reserved for the implementation, so your own macros can never clash with them. `extern` means "defined somewhere else"; `...` means `printf` takes a variable number of arguments (see [[varargs]]).' },
      { t: 'p', text: '`stdio.h` starts with `#ifndef _STDIO_H` / `#define _STDIO_H`: an include guard, explained on [[header-include-guards]].' },

      { t: 'h', slug: 'watching-the-preprocessor-work', text: 'Watching the preprocessor work' },
      { t: 'p', text: 'You cannot run `gcc -E` in the editor here, but you can make the program print what the preprocessor did. The `#` operator inside a macro turns its argument into a string, so `XSTR(EOF)` becomes the text that `EOF` was replaced with.' },
      { t: 'example', id: 'headers-40', title: 'What do header macros really say?', explain: 'Each macro was replaced by plain text before compiling: `EOF` became `(-1)`, `BUFSIZ` became `8192`, and `INT_MAX` became `0x7fffffff` (glibc defines it through gcc\'s built-in `__INT_MAX__`). `stdout` stays `stdout`: glibc writes `#define stdout stdout` only because the C standard says it must be a macro. The real value is a variable, printed last.',
        code: `#include <stdio.h>
#include <limits.h>

#define STR(x)  #x          /* #x: turn x into "x"            */
#define XSTR(x) STR(x)      /* expand x first, then stringify */

int main(void)
{
    printf("EOF     -> %s\\n", XSTR(EOF));
    printf("BUFSIZ  -> %s\\n", XSTR(BUFSIZ));
    printf("INT_MAX -> %s\\n", XSTR(INT_MAX));
    printf("stdout  -> %s\\n", XSTR(stdout));
    printf("EOF as a number: %d\\n", EOF);
    return 0;
}
`, tryThis: ['Add `XSTR(SEEK_END)` and `XSTR(CHAR_BIT)`.', 'Use `STR(EOF)` instead of `XSTR(EOF)`: the argument is no longer expanded first, so you get the name itself.'] },
      { t: 'example', id: 'headers-41', title: '__FILE__, __LINE__ and __func__', explain: 'The preprocessor replaces `__FILE__` with the file name (`"main.c"` here) and `__LINE__` with the line number where it appears. `__func__` is filled in by the compiler with the current function name. Because `WHERE()` is a macro, it is pasted where it is used, so each use reports its **own** line and function: 7 in `helper`, then 14 and 15 in `main`. This is how `assert` knows which line failed.',
        code: `#include <stdio.h>

#define WHERE() printf("%s:%d in %s()\\n", __FILE__, __LINE__, __func__)

static void helper(void)
{
    WHERE();
}

int main(void)
{
    printf("C standard version: %ld\\n", __STDC_VERSION__);
    helper();
    WHERE();
    WHERE();
    return 0;
}
`, tryThis: ['Add blank lines above `main` and watch the line numbers change.', 'Write `#line 100` on its own line before the last `WHERE();`.'] },
      { t: 'example', id: 'headers-42', edge: true, title: 'A macro is pasted text, not a function', explain: 'With `n = 1 + 2`, the preprocessor pastes the text literally: `SQUARE(1 + 2)` becomes `1 + 2 * 1 + 2`, which is 1 + 2 + 2 = **5**, not 9. Brackets around each use of `x` and around the whole body fix it: `((1 + 2) * (1 + 2))` is 9. The compiler never sees `SQUARE` at all.',
        code: `#include <stdio.h>

#define SQUARE(x)      x * x
#define SAFE_SQUARE(x) ((x) * (x))

int main(void)
{
    printf("SQUARE(3)          = %d\\n", SQUARE(3));
    printf("SQUARE(1 + 2)      = %d\\n", SQUARE(1 + 2));
    printf("SAFE_SQUARE(1 + 2) = %d\\n", SAFE_SQUARE(1 + 2));
    printf("100 / SQUARE(5)    = %d\\n", 100 / SQUARE(5));
    return 0;
}
`, tryThis: ['Work out by hand why `100 / SQUARE(5)` gives 100, then try `100 / SAFE_SQUARE(5)`.', 'Try `SQUARE(2 - 3)`.'] },

      // ───── declaration-vs-definition ─────
      { t: 'h', slug: 'declarations-telling-the-compiler-the-types', text: 'Declarations: telling the compiler the types', id: 'declaration-vs-definition' },
      { t: 'p', text: 'The compiler reads **one file, top to bottom**, and never opens libc. When it reaches `printf("x = %d\\n", x)` it must already know: how many arguments `printf` takes, what type each one should be, and what type comes back. A **declaration** (for a function, also called a **prototype**) gives exactly that, and nothing more.' },
      { t: 'table', head: ['', 'Declaration', 'Definition'], rows: [
        ['Looks like', '`int square(int x);` (ends with `;`)', '`int square(int x) { return x * x; }`'],
        ['Says', 'This name exists, with these types', 'Here is the actual code'],
        ['Machine code made', 'None', 'Yes: the function\'s instructions'],
        ['How many allowed', 'As many as you like (one per file that uses it)', 'Exactly one in the whole program'],
        ['For printf', 'In `stdio.h`', 'In libc (`libc.so.6`), already compiled'],
      ] },
      { t: 'p', text: 'With the prototype in view, the compiler does three jobs at every call:' },
      { t: 'list', items: [
        '**Checks the call.** `square(1, 2)` is an error ("too many arguments"), and passing a string where an `int` is expected is diagnosed.',
        '**Converts each argument** to the parameter type. `half(7)` with `double half(double x);` turns the `int` 7 into the `double` 7.0 before the call. On x86-64 it then goes in a floating-point register (`xmm0`) instead of an integer one (`edi`), so getting this wrong means the function reads the wrong register.',
        '**Knows the return type**, so it fetches the result from the right place (`eax` for `int`, `xmm0` for `double`) and converts it if needed.',
      ] },
      { t: 'example', id: 'headers-48', title: 'Declaration vs definition', explain: 'This one file plays both roles. The top part is what a header contains (a promise that `square` exists); the bottom part is what a `.c` file or library contains (the real code). Because the prototype comes first, `main` can call `square` before its definition.',
        code: `#include <stdio.h>

/* ---- this part would normally live in mathutils.h ---- */
#define PI 3.14159
int square(int x);              /* declaration: name, parameter, return type */

int main(void)
{
    printf("square(7) = %d\\n", square(7));
    printf("PI = %.5f\\n", PI);
    return 0;
}

/* ---- this part would normally live in mathutils.c ---- */
int square(int x)               /* definition: the actual code */
{
    return x * x;
}
`, tryThis: ['Delete the line int square(int x); and run. gcc now meets square() before it has been declared: read the warning.', 'Call square(7, 8) and read the error.', 'Change PI to 3.0 and run again: the preprocessor replaces every PI before compiling.'] },
      { t: 'example', id: 'headers-49', title: 'The prototype converts the argument', stdin: '7\n', explain: '`n` is the `int` 7. Because the prototype says `half` takes a `double`, the compiler converts 7 to 7.0 at the call, so `half` returns **3.5**. Inside `main`, `n / 2` is integer division and gives 3. Delete the prototype and gcc guesses that `half` takes and returns `int`, then stops with "conflicting types for \'half\'" when it reaches the real definition.',
        code: `#include <stdio.h>

double half(double x);          /* prototype: takes a double */

int main(void)
{
    int n;
    if (scanf("%d", &n) != 1)
        return 1;

    printf("half(%d) = %.1f\\n", n, half(n));   /* int -> double here */
    printf("%d / 2   = %d\\n", n, n / 2);       /* int division        */
    return 0;
}

double half(double x)
{
    return x / 2;
}
`, tryThis: ['Change the input to 9 or -5.', 'Change the prototype and definition to `int half(int x)` and compare.'] },
      { t: 'note', tone: 'info', title: 'Before 1999 a missing declaration was allowed', text: 'C89 let you call an undeclared function; the compiler assumed it returned `int` and did no argument conversion. C99 removed this rule. gcc 13 still accepts it with a warning (`implicit declaration of function`); gcc 14 makes it an error. Always include the header.' },

      // ───── linking ─────
      { t: 'h', slug: 'linking-finding-the-missing-code', text: 'Linking: finding the missing code', id: 'linking' },
      { t: 'p', text: 'After stage 3 every `.o` file is a piece of machine code with holes. `nm hello.o` lists them as `U` (undefined): `U printf`. The `call` instruction for `printf` holds the address `00 00 00 00`, plus a note (a **relocation**) that says "put the address of `printf` here".' },
      { t: 'p', text: 'The **linker** (`ld`) collects all object files and libraries, makes a table of every symbol that is defined somewhere (`T`), and for each `U` looks up the matching definition. Then it writes the real address into each hole. gcc tells the linker to search **libc** (`-lc`) automatically, along with start-up files such as `Scrt1.o` that contain `_start`, the code that calls `main` (see [[main-function]]).' },
      { t: 'p', text: 'Maths functions are the exception. On Linux `sqrt`, `pow` and `sin` live in a separate file, **libm** (`libm.so.6`), a split kept from early Unix, when leaving maths out made every other program smaller. gcc does not search libm unless you ask with `-lm`, placed **after** the files that need it, because the linker searches libraries in command-line order.' },
      { t: 'code', caption: 'Forgetting -lm (gcc 13, glibc 2.39)', code: `$ gcc calc.c -o calc
/usr/bin/ld: /tmp/ccOUOOeM.o: in function 'main':
calc.c:(.text+0x32): undefined reference to 'sqrt'
collect2: error: ld returned 1 exit status
$ gcc calc.c -o calc -lm        # works` },
      { t: 'p', text: '**"undefined reference to `sqrt`"** comes from the linker, not the compiler. It means: some object file uses `sqrt` (the compiler was happy, because the header declared it), but no file or library given to the linker defines it. Compile errors mention a line of your code; linker errors mention `ld` and `.text+0x..` offsets.' },
      { t: 'note', tone: 'info', title: 'Why sqrt(16.0) sometimes links without -lm', text: 'gcc knows what `sqrt` does. With a constant like `sqrt(16.0)` it computes 4.0 while compiling and never calls the library, so no hole is left. With a value read at run time the call stays and `-lm` is needed. The editor on this site always adds `-lm`, so try the error on your own machine.' },
      { t: 'sub', text: 'Static and shared libraries' },
      { t: 'p', text: 'A library comes in two forms. A **static** library (`libc.a`) is an archive of `.o` files: the linker copies the needed pieces into your program, so it runs anywhere but is big (hello is about **785 KB** with `gcc -static`). A **shared** library (`libc.so.6`) stays a separate file: the linker only records "needs libc.so.6", and when the program starts the **dynamic loader** `ld-linux-x86-64.so.2` maps the library into memory and fills in the addresses. That is the default on Linux: hello is about **16 KB**, and one copy of libc in memory serves every running program.' },
      { t: 'code', caption: 'Which shared libraries a program needs (addresses vary per run)', code: `$ ldd ./hello
    linux-vdso.so.1
    libc.so.6 => /lib/x86_64-linux-gnu/libc.so.6
    /lib64/ld-linux-x86-64.so.2` },
      { t: 'table', head: ['Linker message', 'What it means', 'Usual fix'], rows: [
        ['`undefined reference to \'sqrt\'`', 'Used, but defined nowhere the linker looked', 'Add the library (`-lm`) or the missing `.c` file'],
        ['`undefined reference to \'squre\'`', 'A misspelt name: the compiler only warned (implicit declaration)', 'Fix the spelling; include the header'],
        ['`multiple definition of \'square\'`', 'Two files both contain a definition', 'Keep the definition in one `.c` file, the declaration in the header'],
        ['`undefined reference to \'main\'`', '`_start` calls `main`, but there is none', 'Write `main`, or check its spelling'],
      ] },

      // ───── standard-library ─────
      { t: 'h', slug: 'the-c-standard-library', text: 'The C standard library', id: 'standard-library' },
      { t: 'p', text: 'The **C standard library** is the set of headers and functions that the ISO C standard requires every *hosted* C implementation (one that runs on an operating system) to supply. C17 defines **29 headers**. The standard fixes what each function must do, not how; each platform ships its own implementation: **glibc** on most Linux systems, **musl** on Alpine Linux, the **UCRT** on Windows, **libSystem** on macOS.' },
      { t: 'p', text: 'On Linux the two halves live in different places: the headers are text files in `/usr/include`, and the compiled code is in `libc.so.6` (about 2 MB) and `libm.so.6`. A *freestanding* implementation, such as the one used for a microcontroller or an OS kernel, only has to supply the headers with no functions in them, such as `<stddef.h>`, `<stdint.h>`, `<limits.h>` and `<float.h>`.' },
      { t: 'table', head: ['Header', 'Gives you', 'Some functions'], rows: [
        ['[[hdr:stdio-h]]', 'Input and output, files, streams', '[[fn:printf]], [[fn:scanf]], [[fn:fgets]], [[fn:puts]]'],
        ['[[hdr:stdlib-h]]', 'Memory, conversions, sorting, exiting', '[[fn:malloc-free]], [[fn:strtol-strtod]], [[fn:qsort]], [[fn:exit-atexit]]'],
        ['[[hdr:string-h]]', 'Strings and raw memory', '[[fn:strlen]], [[fn:strcmp]], [[fn:memcpy-memmove]]'],
        ['[[hdr:math-h]]', 'Maths on `double` (needs `-lm`)', '[[fn:sqrt]], [[fn:pow]], [[fn:fabs]]'],
        ['[[hdr:ctype-h]]', 'Character tests', '[[fn:ctype-tests]], [[fn:toupper-tolower]]'],
        ['[[hdr:stdbool-h]]', '`bool`, `true`, `false`', 'none'],
        ['[[hdr:stdint-h]] / [[hdr:inttypes-h]]', 'Exact-size integers and their printf formats', 'none / `strtoimax`'],
        ['[[hdr:limits-h]] / [[hdr:float-h]]', 'Ranges of the number types', 'none'],
        ['[[hdr:stddef-h]]', '`size_t`, `NULL`, `offsetof`', 'none'],
        ['[[hdr:time-h]]', 'Clock and dates', '[[fn:time-functions]]'],
        ['[[hdr:assert-h]] / [[hdr:errno-h]]', 'Self-checks / error codes', '[[fn:assert]]'],
        ['[[hdr:complex-h]]', 'Complex numbers', '[[fn:complex-functions]]'],
      ] },
      { t: 'p', text: 'The other headers (`<locale.h>`, `<setjmp.h>`, `<signal.h>`, `<stdarg.h>`, `<threads.h>`, `<wchar.h>`, …) handle languages, jumps, signals, variable arguments, threads and wide characters; this course does not need them yet. Each header above has its own page in the **Header files** catalogue, and each function its own page in the **Functions** catalogue, with how it works inside.' },
      { t: 'example', id: 'headers-67', title: 'Using several headers', explain: 'Each header declares a different set of tools. `sqrt` needs `<math.h>` (and libm at link time), `toupper` needs `<ctype.h>`, `strlen` needs `<string.h>`. Type a word and a number to try them.', stdin: 'hello 144\n',
        code: `#include <stdio.h>
#include <math.h>
#include <ctype.h>
#include <string.h>

int main(void)
{
    char word[32];
    double n;
    if (scanf("%31s %lf", word, &n) != 2)
        return 1;

    printf("sqrt(%g) = %.3f\\n", n, sqrt(n));
    printf("toupper('%c') = %c\\n", word[0], toupper((unsigned char)word[0]));
    printf("strlen(\\"%s\\") = %zu\\n", word, strlen(word));
    return 0;
}
`, tryThis: ['Change the input to `apple 2`.', 'Add pow(n, 3) from <math.h>.', 'Use isdigit on word[0] from <ctype.h> and print the result.'] },

      { t: 'example', id: 'headers-70', title: "Savings calculator", stdin: '10000 7 5\n', explain: "A practical program that only works because `<math.h>` declares `pow` and libm defines it. Input: deposit, yearly interest in percent, number of years.",
        code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double principal, percent;
    int years;
    if (scanf("%lf %lf %d", &principal, &percent, &years) != 3)
        return 1;

    double rate   = percent / 100.0;
    double amount = principal * pow(1 + rate, years);   // compound interest

    printf("Deposit         : %10.2f\\n", principal);
    printf("After %2d years  : %10.2f\\n", years, amount);
    printf("Interest earned : %10.2f\\n", amount - principal);
    return 0;
}
`, tryThis: ["Set years to 30. How much does compounding add?", "Try 0 percent."] },

      // ═════ Beginner: using headers ═════
      { t: 'h', slug: 'when-a-header-is-missing', text: 'When a header is missing' },
      { t: 'p', text: 'Delete `#include <stdio.h>` from a program that calls `printf`, and the compiler meets the name `printf` without knowing what it is. Since C99 the language requires a function to be declared before it is called. What happens next depends on the compiler, so it is worth seeing once.' },
      { t: 'tool', id: 'headers-tool-missing-stdio', tool: 'warnings', title: 'printf without #include <stdio.h> (recorded)', explain: 'gcc 13 still builds the program, for the sake of very old code, but warns twice and even names the missing header. gcc 14 and clang 16 refuse to compile it at all. On this site a run with this warning never counts as practice, because the program is wrong even if the output looks right.',
        code: `int main(void)
{
    printf("Hello, C!\\n");
    return 0;
}
` },
      { t: 'p', text: 'The same happens with any header. `strlen` (it counts the characters of a text) is declared in `<string.h>`. Forget that header and gcc again says exactly what is missing:' },
      { t: 'tool', id: 'headers-tool-missing-string', tool: 'warnings', title: 'strlen without #include <string.h> (recorded)', explain: 'Read the `note:` line: gcc knows where `strlen` is declared and suggests the fix. `%zu` is the printf code for the type `strlen` returns; the printf lesson covers it.',
        code: `#include <stdio.h>

int main(void)
{
    printf("%zu\\n", strlen("header"));
    return 0;
}
` },
      { t: 'p', text: 'A header name that does not exist is worse: the preprocessor stops at once and nothing is compiled.' },
      { t: 'tool', id: 'headers-tool-misspelt', tool: 'warnings', title: 'A misspelt header name (recorded)', explain: '`fatal error` means the build stopped here. There is no file called `studio.h`.',
        code: `#include <studio.h>

int main(void)
{
    printf("Hello\\n");
    return 0;
}
` },
      { t: 'table', head: ['What you see', 'Which tool', 'What it means', 'Fix'], rows: [
        ['`implicit declaration of function ‘printf’`', 'compiler (warning in gcc 13, error in gcc 14 and clang 16)', 'A function is used, but no header declared it', 'Add the header named in the `note:` line'],
        ['`fatal error: studio.h: No such file or directory`', 'preprocessor', 'The header file was not found', 'Fix the spelling, or the folder for your own headers'],
      ] },
      { t: 'note', tone: 'warn', title: 'Never ignore this warning', text: 'A program that compiles with "implicit declaration" may still print the right text, as `printf` does here. It works by luck: the compiler guessed the function\'s types. For a function that takes or returns a `double`, the guess is wrong and the result is garbage.' },

      { t: 'h', slug: 'using-several-headers', text: 'Using several headers' },
      { t: 'p', text: 'Each header declares a different group of tools. A program includes every header it needs, one `#include` per line, usually at the top of the file. `<limits.h>` names the smallest and largest values of each integer type.' },
      { t: 'example', id: 'headers-80', title: 'Two headers, two kinds of tool', explain: '`printf` comes from `<stdio.h>`; `INT_MAX`, `INT_MIN` and `CHAR_BIT` come from `<limits.h>`. `%d` in the text tells `printf` to print a whole number there (the printf lesson explains these codes). The values are from the reference platform, Linux x86-64 with gcc, where an `int` has 32 bits. The C standard only guarantees at least 16 bits for `int` and at least 8 for a byte (`CHAR_BIT`).',
        code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("largest int : %d\\n", INT_MAX);
    printf("smallest int: %d\\n", INT_MIN);
    printf("bits in a byte: %d\\n", CHAR_BIT);
    return 0;
}
`, tryThis: ['Delete `#include <limits.h>` and run. This time it is an error, not a warning: `INT_MAX` is a name the compiler has never heard of.', 'Print `SHRT_MAX` (the largest `short`) as well.'] },
      { t: 'example', id: 'headers-81', title: 'Order and repeats do not matter for standard headers', explain: 'The C standard says the standard headers may be included in any order, and more than once, with the same effect (C17 7.1.2). Each one protects itself against being pasted twice; you will write the same protection, an include guard, for your own headers later.',
        code: `#include <limits.h>
#include <stdio.h>
#include <stdio.h>

int main(void)
{
    printf("largest char: %d\\n", CHAR_MAX);
    return 0;
}
`, tryThis: ['Swap the order of the headers again. Nothing changes.', 'Move `#include <limits.h>` below `main`. Now `CHAR_MAX` is used before it is defined: read the error.'] },
      { t: 'table', head: ['Header', 'A few things it declares', 'Taught in'], rows: [
        ['`<stdio.h>`', '`printf`, `puts`, `scanf`, `getchar`', 'Input and output'],
        ['`<limits.h>`', '`INT_MAX`, `INT_MIN`, `CHAR_BIT`', 'Data types'],
        ['`<string.h>`', '`strlen`, `strcpy`, `strcmp`', 'Strings'],
        ['`<math.h>`', '`sqrt`, `pow`', 'Real numbers'],
        ['`<stdlib.h>`', '`malloc`, `free`, `exit`', 'Memory'],
      ] },

      { t: 'h', slug: 'header-mistakes', text: 'Common mistakes with #include' },
      { t: 'p', text: 'A `#include` line is not a C statement: the preprocessor reads it before the compiler does, so the usual rules (semicolons, several things on one line) do not apply. These are the mistakes beginners make most often, each compiled for real:' },
      { t: 'files', id: 'headers-files-mistakes', title: 'Five broken #include lines (recorded gcc session)', explain: 'Each file has one mistake. A semicolon only causes a warning; the other four stop the build. On Linux file names are case-sensitive, so `Stdio.h` is a different (missing) file; on Windows and macOS the default file systems ignore case, so the same line may work there and fail on Linux.',
        files: [
          { name: 'semicolon.c', code: '#include <stdio.h>;\n\nint main(void)\n{\n    printf("hi\\n");\n    return 0;\n}\n' },
          { name: 'oneline.c', code: '#include <stdio.h> #include <limits.h>\n\nint main(void)\n{\n    printf("%d\\n", INT_MAX);\n    return 0;\n}\n' },
          { name: 'capital.c', code: '#include <Stdio.h>\n\nint main(void)\n{\n    printf("hi\\n");\n    return 0;\n}\n' },
          { name: 'nobrackets.c', code: '#include stdio.h\n\nint main(void)\n{\n    printf("hi\\n");\n    return 0;\n}\n' },
          { name: 'toolate.c', code: 'int main(void)\n{\n    printf("%d\\n", INT_MAX);\n    return 0;\n}\n\n#include <limits.h>\n#include <stdio.h>\n' },
        ],
        commands: [
          'gcc -std=c17 -Wall -Wextra -c semicolon.c',
          'gcc -std=c17 -Wall -Wextra -c oneline.c',
          'gcc -std=c17 -Wall -Wextra -c capital.c',
          'gcc -std=c17 -Wall -Wextra -c nobrackets.c',
          'gcc -std=c17 -Wall -Wextra -c toolate.c',
        ] },
      { t: 'table', head: ['Mistake', 'Write instead'], rows: [
        ['`#include <stdio.h>;`', '`#include <stdio.h>` (no semicolon)'],
        ['two directives on one line', 'one `#include` per line'],
        ['`<Stdio.h>`, `<studio.h>`', '`<stdio.h>`: exact spelling, lower case'],
        ['`#include stdio.h`', '`#include <stdio.h>` (brackets or quotes are required)'],
        ['`#include` after the code that uses it', 'all `#include` lines at the top of the file'],
      ] },

      // ═════ Intermediate: your own headers ═════
      { t: 'h', slug: 'custom-headers-and-search-paths', text: 'Your own headers, <> versus "", and search paths', id: 'custom-headers' },
      { t: 'p', text: 'A program split over several files shares its declarations through a header you write yourself: `greet.h` declares the function, `greet.c` defines it, and every file that calls it includes `greet.h`. Your own headers are usually included with double quotes.' },
      { t: 'files', id: 'headers-files-custom', title: 'A header of your own (recorded gcc session)', explain: 'With quotes, gcc finds `greet.h` in the folder of the file that includes it. With angle brackets it does not look there, so `main_angle.c` fails until `-I.` adds the current folder (`.`) to the search list.',
        files: [
          { name: 'greet.h', code: '#ifndef GREET_H\n#define GREET_H\n\nvoid greet(const char *name);   /* declaration */\n\n#endif\n' },
          { name: 'greet.c', code: '#include <stdio.h>\n#include "greet.h"\n\nvoid greet(const char *name)    /* definition */\n{\n    printf("Hello, %s!\\n", name);\n}\n' },
          { name: 'main.c', code: '#include "greet.h"\n\nint main(void)\n{\n    greet("header");\n    return 0;\n}\n' },
          { name: 'main_angle.c', code: '#include <greet.h>\n\nint main(void)\n{\n    greet("angle brackets");\n    return 0;\n}\n' },
        ],
        commands: [
          'gcc -std=c17 -Wall -Wextra main.c greet.c -o prog && ./prog',
          'gcc -std=c17 -Wall -Wextra main_angle.c greet.c -o prog2',
          'gcc -std=c17 -Wall -Wextra -I. main_angle.c greet.c -o prog2 && ./prog2',
        ] },
      { t: 'sub', text: 'Where the preprocessor looks' },
      { t: 'p', text: 'The C standard leaves the search places to the implementation. It only says that if the search for a `"name"` fails, it is repeated as if you had written `<name>`. The order below is gcc\'s (clang uses the same one):' },
      { t: 'table', head: ['Form', 'gcc searches, in order', 'Used for'], rows: [
        ['`#include "greet.h"`', '1. the folder of the file containing the `#include` 2. folders given with `-iquote` 3. everything `<…>` searches', 'Headers that belong to your project'],
        ['`#include <stdio.h>`', '1. folders given with `-I` 2. the system folders (`-isystem`, then the standard ones)', 'The standard library and installed libraries'],
      ] },
      { t: 'p', text: 'So angle brackets do **not** search only system folders: any folder you add with `-I` is searched first. Large projects often keep their headers in an `include/` folder and build with `-Iinclude`. To see the exact list on your machine, run `echo | gcc -E -v -`.' },

      { t: 'h', slug: 'include-guards-and-conditional-inclusion', text: 'Include guards and conditional inclusion', id: 'header-include-guards' },
      { t: 'p', text: 'A header can reach the same file twice: `main.c` includes `shapes.h` and `colors.h`, and both include `util.h`. Pasting a definition twice in one file is an error. An **include guard** makes the second paste empty: the first time, it defines a marker macro; the next time, the marker exists and the preprocessor skips to `#endif`.' },
      { t: 'files', id: 'headers-files-guard', title: 'The same header pasted twice, without and with a guard (recorded)', explain: '`noguard.h` defines a function, so pasting it twice defines `twice` twice: an error. `guard.h` is identical except for the three guard lines, and builds.',
        files: [
          { name: 'noguard.h', code: 'int twice(int x) { return 2 * x; }\n' },
          { name: 'guard.h', code: '#ifndef GUARD_H\n#define GUARD_H\nint twice(int x) { return 2 * x; }\n#endif\n' },
          { name: 'bad.c', code: '#include <stdio.h>\n#include "noguard.h"\n#include "noguard.h"   /* e.g. pulled in again by another header */\n\nint main(void)\n{\n    printf("%d\\n", twice(21));\n    return 0;\n}\n' },
          { name: 'good.c', code: '#include <stdio.h>\n#include "guard.h"\n#include "guard.h"\n\nint main(void)\n{\n    printf("%d\\n", twice(21));\n    return 0;\n}\n' },
        ],
        commands: ['gcc -std=c17 -Wall -Wextra bad.c -o bad', 'gcc -std=c17 -Wall -Wextra good.c -o good && ./good'] },
      { t: 'p', text: 'Most compilers also accept `#pragma once` as the first line instead. It is not part of ISO C, but gcc, clang and MSVC support it.' },
      { t: 'sub', text: 'Conditional inclusion' },
      { t: 'p', text: 'The same directives that build a guard (`#if`, `#ifdef`, `#ifndef`, `#else`, `#endif`) can choose code by the compiler, the C version or the operating system. Which macros exist is up to each implementation: `__linux__` is predefined by gcc and clang on Linux, `__STDC_VERSION__` by every C99-or-later compiler.' },
      { t: 'example', id: 'headers-82', title: 'Choosing code before compilation', explain: '`__STDC_VERSION__` is `201710L` for C17. `__has_include` is standard only from C23; gcc and clang accept it earlier as an extension, so it is guarded by `#ifdef __has_include`. Lines in a branch that is not taken are removed by the preprocessor: the compiler never sees them.',
        code: `#include <stdio.h>

int main(void)
{
#if __STDC_VERSION__ >= 201710L
    printf("C17 or later: %ld\\n", __STDC_VERSION__);
#else
    printf("older than C17\\n");
#endif

#ifdef __linux__
    printf("compiled for Linux\\n");
#else
    printf("compiled for another system\\n");
#endif

#ifdef __has_include
#  if __has_include(<threads.h>)
    printf("<threads.h> is available\\n");
#  else
    printf("<threads.h> is not available\\n");
#  endif
#endif
    return 0;
}
`, tryThis: ['Change `201710L` to `202311L` (C23) and run.', 'Ask about a header that does not exist, such as `<nothing.h>`.'] },

      ...headersAssessment,
      ...headersIntermediatePractice,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Cpu", "title": "Device drivers & firmware", "text": "Chip makers ship headers such as `stm32f4xx.h` that declare every register and function of a microcontroller."}, {"icon": "Database", "title": "Libraries you can reuse", "text": "SQLite, OpenSSL and zlib are used through one header each (`sqlite3.h`, `zlib.h`) plus `-lsqlite3`, `-lssl` or `-lz` at link time; you never read their source."}, {"icon": "Boxes", "title": "Large projects", "text": "The Linux kernel splits millions of lines into `.c` files that share declarations through thousands of headers, each with an include guard."}] },
    ],
  };
