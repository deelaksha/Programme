/**
 * The compile-and-link lab: one small project in three files and the mistakes a learner can switch on.
 * Each scenario is built for real (lib/runner/local.mjs buildLabLocal): live when the site has its own runner,
 * otherwise from the recording made by scripts/buildlab-record.mjs (public/buildlab/recorded.json).
 */
export type LabFiles = { 'main.c': string; 'math_utils.c': string; 'math_utils.h': string };
export type Scenario = { id: string; title: string; what: string; look: string; files: LabFiles; linkUtils: boolean };

const HEADER = `#ifndef MATH_UTILS_H
#define MATH_UTILS_H

extern int call_count;          /* declaration: defined in math_utils.c */

int add(int a, int b);          /* declarations (prototypes) */
int square(int x);

#endif
`;

const UTILS = `#include "math_utils.h"

int call_count = 0;             /* the one definition of call_count */

static int clamp(int x)         /* static: visible only in this file */
{
    return x > 1000 ? 1000 : x;
}

int add(int a, int b)           /* definition */
{
    call_count++;
    return clamp(a + b);
}

int square(int x)               /* definition */
{
    call_count++;
    return clamp(x * x);
}
`;

const MAIN = `#include <stdio.h>
#include "math_utils.h"

int main(void)
{
    int s = add(2, 3);
    int q = square(4);
    printf("add(2, 3)  = %d\\n", s);
    printf("square(4)  = %d\\n", q);
    printf("calls made = %d\\n", call_count);
    return 0;
}
`;

const ok: LabFiles = { 'main.c': MAIN, 'math_utils.c': UTILS, 'math_utils.h': HEADER };

export const SCENARIOS: Scenario[] = [
  { id: 'correct', title: 'The working project', files: ok, linkUtils: true,
    what: 'Three files that build and run: `main.c` calls functions declared in `math_utils.h` and defined in `math_utils.c`.',
    look: 'In `nm main.o`, `add`, `square` and `call_count` are `U` (used, not defined here). In `nm math_utils.o` they are `T` and `B`, and `clamp` is a lower-case `t`: a local symbol. The linker matches each `U` with one definition.' },
  { id: 'missing-object', title: 'Forget math_utils.o when linking', files: ok, linkUtils: false,
    what: 'Every file compiles, but the link command leaves out `math_utils.o`.',
    look: 'Compiling succeeds: the header promised that the functions exist. The linker then finds no definition for the `U` symbols of `main.o` and reports `undefined reference`.' },
  { id: 'missing-include', title: 'Remove #include "math_utils.h" from main.c', linkUtils: true,
    files: { ...ok, 'main.c': MAIN.replace('#include "math_utils.h"\n', '') },
    what: '`main.c` uses `add`, `square` and `call_count` without their declarations.',
    look: 'The compile stage fails: `call_count` is an undeclared variable (an error), and the calls get `implicit declaration` warnings. Without the header the compiler cannot check anything.' },
  { id: 'misspelt-call', title: 'Misspell a function name', linkUtils: true,
    files: { ...ok, 'main.c': MAIN.replace('square(4)', 'sqaure(4)') },
    what: '`main.c` calls `sqaure`, which nobody declares or defines.',
    look: 'The compiler only warns (implicit declaration) and records `U sqaure` in `main.o`. The real error appears at link time: `undefined reference to sqaure`.' },
  { id: 'duplicate-definition', title: 'Define square twice', linkUtils: true,
    files: { ...ok, 'main.c': MAIN.replace('int main(void)', 'int square(int x)              /* a second definition */\n{\n    return x * x;\n}\n\nint main(void)') },
    what: '`main.c` defines its own `square` as well.',
    look: 'Each file compiles on its own. `nm` shows `T square` in both object files, so the linker reports `multiple definition of square`: a program may define each external function only once.' },
  { id: 'extern-no-definition', title: 'Declare call_count but never define it', linkUtils: true,
    files: { ...ok, 'math_utils.c': UTILS.replace('int call_count = 0;             /* the one definition of call_count */\n', '') },
    what: 'The header still says `extern int call_count;`, but no file defines it.',
    look: '`extern` only declares: both files compile, using `call_count` as an undefined symbol (`U`). The linker cannot find its storage: `undefined reference to call_count`.' },
  { id: 'static-function', title: 'Call a static function from another file', linkUtils: true,
    files: { ...ok, 'main.c': MAIN.replace('int main(void)', 'int clamp(int x);              /* clamp is static in math_utils.c */\n\nint main(void)').replace('    int q = square(4);\n', '    int q = square(4);\n    printf("clamp(5000) = %d\\n", clamp(5000));\n') },
    what: '`main.c` declares and calls `clamp`, which `math_utils.c` defines as `static`.',
    look: '`static` gives `clamp` internal linkage: it is the lower-case `t` in `nm math_utils.o`, invisible to other files. The linker therefore reports `undefined reference to clamp`.' },
];

export type StageInfo = { id: string; n: number; title: string; input: string; output: string; text: string };
/** The eight stages, in order. `id` matches a stage of buildLabPlan (lib/runner/local.mjs) except the first. */
export const STAGES: StageInfo[] = [
  { id: 'source', n: 1, title: 'Original source', input: 'you', output: 'main.c, math_utils.c, math_utils.h', text: 'Plain text in three files. A `.h` file is never compiled on its own: it is pasted into each `.c` file that includes it.' },
  { id: 'preprocess', n: 2, title: 'Preprocessing', input: 'main.c', output: 'main.i', text: 'The preprocessor pastes every `#include`d file, replaces macros and removes comments. `main.i` is still C, now hundreds of lines long, with `stdio.h` pasted in. Your own code is at the end.' },
  { id: 'compile', n: 3, title: 'Compilation', input: 'main.i', output: 'main.s', text: 'The compiler checks types and syntax and translates C into assembly for the CPU (x86-64 here). Declarations are enough at this stage: calling `add` only needs its prototype. Warnings and type errors appear here.' },
  { id: 'assemble', n: 4, title: 'Assembly', input: 'main.s', output: 'main.o', text: 'The assembler turns each assembly line into machine-code bytes. A call to a function defined elsewhere gets a placeholder address and a **relocation**: a note saying "put the address of `add` here".' },
  { id: 'objects', n: 5, title: 'Object files', input: 'math_utils.c', output: 'math_utils.o', text: '`gcc -c` compiles the other file separately. Each object file has a **symbol table**: `T` a function defined here, `D`/`B` a variable defined here (with/without an initial value), `U` a symbol used here but defined elsewhere, lower case a local (`static`) symbol.' },
  { id: 'link', n: 6, title: 'Linking', input: 'main.o, math_utils.o, libc', output: 'program', text: 'The linker joins the object files and the C library. For every `U` it finds exactly one definition (**symbol resolution**), then writes the real addresses into the placeholders (**relocation**). No definition: `undefined reference`. Two: `multiple definition`.' },
  { id: 'executable', n: 7, title: 'Executable', input: 'program', output: '', text: 'The executable has every symbol resolved: your functions now have addresses. `printf` stays `U`: it is in the shared C library (`libc.so.6`), which the dynamic loader connects when the program starts.' },
  { id: 'run', n: 8, title: 'Program execution', input: 'program', output: 'what it prints', text: 'The operating system loads the program, the C startup code calls `main`, and `main`\'s return value becomes the exit status.' },
];

/** The commands of each stage as a learner types them (the lab runs them with the same options as gcc on this site). */
export const STAGE_COMMANDS: Record<string, string[]> = {
  source: [],
  preprocess: ['gcc -E main.c -o main.i'],
  compile: ['gcc -S main.i -o main.s'],
  assemble: ['gcc -c main.s -o main.o'],
  objects: ['gcc -c math_utils.c -o math_utils.o', 'nm main.o', 'nm math_utils.o', 'readelf -s main.o', 'readelf -r main.o', 'objdump -d main.o'],
  link: ['gcc main.o math_utils.o -o program'],
  executable: ['nm program'],
  run: ['./program'],
};

/** A stable fingerprint of a scenario's inputs, so a recording that no longer matches its scenario is detected. */
export function fingerprint(files: LabFiles, linkUtils: boolean): string {
  const text = JSON.stringify([files['main.c'], files['math_utils.c'], files['math_utils.h'], linkUtils]);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
