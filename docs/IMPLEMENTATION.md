# Part 1: Core C, implementation checklist

The living tracker for the "Complete core C programming course" request. Update it after every phase.
**Status values:** Pending · In progress · Implemented (code and content written) · Tested (unit and build pass) · Verified (checked in a browser) · Blocked

## How the curriculum maps onto the site

- **Lessons.** Each phase becomes one lesson (`lib/lessons/<id>.ts`). The request's numbered "lessons" (14–147) become **pages** of that lesson. The page order comes from `lib/course.ts` and is checked in `tests/unit/course.test.cjs`.
- **Links, not repeats.** If a concept already has a home, a page gives a short reminder and links to it: `[[concept]]`, `[[fn:x]]`, `[[kw:x]]`. Run `npm run gen -- --no-run` to see every concept id. Existing homes for new topics:
  - integer division, `%` and division by zero: `[[integer-division]]`, `[[division-by-zero]]`
  - promotions: `[[integer-promotion]]`, `[[usual-arithmetic-conversions]]`
  - bitwise operators: `[[bit-operators]]`, plus the Bitwise lab in the memory lesson
  - truthiness and comparisons: `[[truthiness]]`, `[[comparison-results]]`, `[[signed-unsigned-compare]]`, `[[float-comparison]]`
  - `printf` and `scanf` internals: `[[fn:printf]]`, `[[fn:scanf]]`, `[[format-string]]`, `[[varargs]]`, `[[streams-buffers]]`, `[[eof]]`
  - keywords `if`, `switch`, `for`, `while`, `do`, `break`, `continue`, `goto`, `return`, `static`, `extern`, `struct`, `union`, `enum`, `typedef`: the `[[kw:…]]` cards
  - `malloc` and `free`, string functions, `strtol`, `errno.h`, `assert`: their `[[fn:…]]` and `[[hdr:…]]` cards
- **Stable ids:**
  - Every page heading has an explicit `slug`. Renaming a heading never changes the URL or progress.
  - Every example has an `id`.
  - New ids are never derived from position.
- **Out of scope** (reserved for Part 2): callbacks and function pointers beyond an introduction, data structures, system calls, threads, sockets, kernel work.

## Section 12: findings from the latest review

| # | Item | Status | Where |
|---|---|---|---|
| 1 | Optional labs block course completion | Tested | `lib/parts.ts` `lessonStats`/`courseStats` (required vs optional); test in `progress.test.cjs` |
| 2 | Stale "next page" and "previous page" wording | Tested | text replaced with concept links in headers, memory, stdint and char |
| 3 | `010` read as decimal; `08` accepted | Tested | `lib/convert.ts` `parseIntLiteral` (C17 decimal, octal and hex; `0b` labelled a GCC extension) |
| 4 | Search: `printf()`, `fgets()`, `%lf` vs `%Lf` | Tested | `lib/search.ts` (strips `()`, ranks exact-case first); `%lf` alias on the `%f` card |
| 5 | "OS calls main" | Tested | headers walkthrough now names the C runtime startup code |
| 6 | Repeating a typedef is always an error | Tested | headers include-guard text (C11+ allows an identical typedef) |
| 7 | One operator = one instruction or one cycle | Tested | memory, plus the `sqrt` card: labelled as typical x86-64 gcc output, not a C guarantee |
| 8 | Continue skips unfinished required pages for optional labs | Tested | the lesson hub's next page skips advanced pages |
| 9 | Page identity derived from heading text | Tested | explicit `slug` on all 152 headings; test that a rename keeps the slug |
| 10 | Conversion regressions | Tested | `convert.test.cjs` (−1→unsigned, 2⁶³, 1e20, 1e16, bounds) |

## Shared infrastructure

| Item | Status | Notes |
|---|---|---|
| Collapsible sidebar modules (01–20), active one expanded | Implemented | `components/Sidebar.tsx`: only the current module (or the first unfinished one) starts open |
| C expression engine (tokens, tree, types, promotions, values; no JS `eval`) | Tested | `lib/cexpr.ts`; `tests/unit/cexpr.test.cjs` compiles 85 cases with gcc and requires identical output; 14 UB cases refused |
| Expression playground and tree visual | Verified | `components/ExprLab.tsx` (visual `exprLab`, presets per page); "Check with the real compiler" builds the same program |
| Step player (run, pause, previous, next, reset, speed) shared by tracers | Verified | `components/StepControls.tsx` |
| Input-buffer model and lab (scanf / getchar / fgets) | Verified | `lib/stdinSim.ts`; `tests/unit/stdinSim.test.cjs` runs 23 scenarios through gcc and requires identical results; `components/InputLab.tsx` (visual `inputLab`) |
| Recorded execution traces (control flow, loops, call stack, recursion, arrays) | Verified | `trace` block. `npm run gen` steps the real program in gdb (`scripts/gdbtrace.py`), writes `public/traces/<id>.json`, and fails if the traced run differs from a normal run. `components/CodeTrace.tsx` shows the line, the call stack with variables, the output so far, and visit counts. A step limit (`max`) caps long loops |
| Recorded preprocessor output and multi-file builds | Tested | `expand` and `files` blocks; gen runs `gcc -E -P` / builds all `.c` files and writes `public/traces/<id>.json`; `components/BuildViews.tsx` |
| Struct layout, pointer targets, watched heap expressions in traces | Tested | gdb records member offsets and sizes, addresses (`addrs`), `watch` expressions; the player draws padding, "→ x" labels and heap blocks |
| Recorded tool sessions | Tested | `tool` block: gen compiles and runs gdb (`set trace-commands on`, one merged stream), ASan, UBSan or the warning build; `ToolView` shows source and terminal |
| Reference: compiler and debugger catalogue | Tested | `lib/catalog/tools.ts`: 16 gcc options, 14 gdb commands, linked to the lessons; search kind `Tool` |
| Reproducible traces | Tested | gdb runs with a fixed environment, so traces are byte-identical whoever runs gen |
| Exercises: complete / fix / modify / write, several test cases | Verified | `exercise` block, `components/Practice.tsx`; expected output recorded from the reference solution by gen (`lib/exercises.ts`); gen fails if a fix/modify starter already passes |
| Quizzes (end-of-module assessment) | Verified | `quiz` block; "what does it print" answers are checked against gcc by gen |
| Operator reference catalogue | Tested | `lib/catalog/operators.ts`, 19 cards, prefix `op:` |

## Phases

| Phase | Lesson id | Request topics | Status |
|---|---|---|---|
| 1 Operators and expressions | `operators` | 14–22 | Verified: 14 pages, 12 examples + 15 on cards, 7 exercises, 10-question assessment, ExprLab on 8 pages |
| 2 Input and output | `io` | 23–28 | Verified: 11 pages, 11 examples, 7 exercises, 9-question assessment, inputLab on 4 pages |
| 3 Decision making | `decisions` | 29–36 | Verified: 10 pages, 6 recorded traces, 5 examples, 6 exercises, 7-question assessment |
| 4 Loops | `loops` | 37–47 | Tested: 11 pages, 6 recorded traces (one endless loop capped at 30 steps), 5 examples, 5 exercises, 7-question assessment |
| 5 Functions | `functions` | 48–59 | Tested: 10 pages, 5 recorded traces (call stack, pass by value, static locals, factorial, Hanoi), 4 examples, 4 exercises, 7-question assessment |
| 6 Arrays | `arrays` | 60–70 | Tested: 11 pages, 6 recorded traces drawn as memory cells (addresses, 2-D grid, change highlighting), 6 examples, 5 exercises, 6-question assessment |
| 7 Strings | `strings` | 71–84 | Tested: 13 pages, 3 byte-level traces (terminator, strlen/strcpy, strtok), 6 examples, 5 exercises, 7-question assessment |
| 8 Pointers | `pointers` | 85–100 | Tested: 12 pages; pointer lab = 4 traces with recorded addresses and "→ x" / "→ a[2]" labels; 6 examples (incl. NULL crash), 5 exercises, 7-question assessment; "double pointer" page |
| 9 Structures, unions, enums | `structs` | 101–112 | Tested: 12 pages; layout visualiser = 4 traces with member offsets, sizes and hatched padding (recorded from gdb type info); 5 examples, 3 exercises, 7-question assessment |
| 10 Dynamic memory | `dynamic-memory` | 113–120 | Tested: 9 pages; allocation lab = 2 traces with gdb-watched heap blocks (`*p@n`); 3 examples (incl. double-free abort), 3 exercises, 6-question assessment |
| 11 Preprocessor and multiple files | `preprocessor` | 121–129 | Tested: 10 pages; before/after = 3 `expand` blocks recorded with `gcc -E -P`; multi-file view = `files` block built and run with gcc; stage-by-stage build table; variadic, predefined, `#error`, `#line`, include paths; 3 examples, 2 exercises, 6-question assessment |
| 12 File handling | `files` | 130–139 | Tested: 8 pages; all 12 modes; file lab = real gdb trace watching `ftell`, `feof`, `ferror`, bytes written/read, contents read back (real execution with `tmpfile`, no simulation); 4 examples, 2 exercises, 6-question assessment. Live-runner file creation not yet verified |
| 13 Debugging | `debugging` | 140–147 | Tested: 13 pages; kinds of errors; flags incl. `-Wpedantic`, `-Wconversion`; errno/perror/strerror and assert examples; 6 recorded `tool` sessions (gcc warnings; gdb stepping, crash backtrace, watchpoint; ASan heap overflow; UBSan overflow and shift), all real; 1 exercise, 6-question assessment |
| 14 Practice and projects | `/practice`, `/projects` | §7 A–G | Tested: 6 practice modules (numbers 20, arrays 13, strings 13, matrices 7, bitwise 11, networking 13 = 77 programs, easy/medium/hard pages, `lib/practice.ts` helper); 10 guided projects (`lib/projects/*.ts`), each with statement, requirements, prerequisites, I/O table, steps, exercise with 3–5 tests, error table, improvements and a runnable solution; `/practice` (difficulty filter, solved state) and `/projects` index pages; homepage section. All expected outputs from gcc. `scripts/check-blocks.sh` checks one file in isolation |

## Verification log

- 2026-12-23:
  - Earlier the same day:
    - `npm test`: 70 pass.
    - Chrome e2e: 9 of 14 checks passed. The failures were real: contrast, unnamed icon buttons, a stale test, and labels hidden from screen readers. All were fixed and those checks rerun.
  - Later:
    - `npm test`: 82 pass.
    - `tsc`: clean.
    - `gen`: 625 examples with 0 failures; 7 exercises and 10 quiz questions verified against gcc.
    - Browser check of the operators lesson: lab, exercise check and quiz work, with no console errors.
    - Editor reset now restores stdin and arguments (§11).
