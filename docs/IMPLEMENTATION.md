# Part 1: Core C, implementation checklist

The living tracker for the "Complete core C programming course" request. Update it after every phase.
**Status values:** Pending · In progress · Implemented (code and content written) · Tested (unit and build pass) · Verified (checked in a browser) · Blocked

## Checkpoint (end-to-end brief, stages 0–9)

- **Last verified stage:** Stage 2, finish ISO C17. Stage 0 (repair and verify) is complete.
- **Working routes:** 1195 sitemap routes of the production build, with 1508 internal links and 314 anchors, are all valid. Checked with `tests/e2e/links.mjs`.
- **Checks run (2026-12-24):**
  - `npm test`: 241/241 pass, and the coverage check passes.
  - `tsc` is clean.
  - The production build has 1201 pages and no warnings.
  - `npm run gen`: 945 examples, 0 failed; 305 exercises; 16 recorded Make/gcc sessions.
  - Browser: every check in `site.mjs` passes except the two that were not run (below). That includes navigation (540 pages each way), axe WCAG 2.2 AA in light and dark, progress, playground, search, and the new regression and format-lab checks.
- **Not run:**
  - The `routes` and `links` checks of `site.mjs`: more than 40 minutes on this machine. `links.mjs` covers the same ground from the built pages.
  - Firefox.
- **Stage 0 fixes:**
  - The playground lost a draft when opened in another mode by link.
  - Editors trapped Tab.
  - The code editor had no focus indicator.
  - A number of contrast failures: ghost buttons, the current trace line, error marks, progress table links, the danger button.
  - Scroll regions could not be reached by keyboard.
  - The page list's accessible names did not include their visible text.
  - A non-tab button sat inside the playground tablist.
  - The phone top bar wrapped.
  - The playground claimed modes before checking the runner.
  - `/learn` was a 404.
  - Search: exact titles were outranked, and the comma operator could not be found.
  - Coverage counted unrelated items as assessment.
  - The stdin model differed from glibc after `%*c`, where glibc returns EOF.
- **Test fixes (the site was right):**
  - The search check pressed Enter on stale results.
  - The navigation check raced client-side navigation and stopped at 400 of 540 pages.
  - The progress check hard-coded 11 pages; there are 12.
  - The gdb check assumed `break main` stops after the prologue; Ubuntu gcc stops at the brace.
  - The variadic check read stale output.
- **Stage 2 added:**
  - The format-string walkthrough lab, checked against glibc `snprintf` on more than 600 cases.
  - 29 grouped reference cards: math, complex, fenv, limits, inttypes, errno, atomics, wide and multibyte text.
  - The "Modular C" lesson: separate compilation, link errors, Make, assertions and fixtures, sanitizers, with 16 recorded sessions and 3 exercises.
  - Project 11, a robust record parser: partial lines, validation, growth, sort and search, simulated allocation failure.
  - A harness that checks all 18 hand-written library functions against glibc.
  - An explicit scope note for `mini_printf`.
  - Library coverage went from 99 identifiers with a card (204 missing) at the last commit to 395 with a card and 1 missing.
- **Known failing (not fixed):** React hydration error #418 on some first visits to `/learn/*` and `/practice/*`. React reports the mismatch at `body > div.shell` in Next's layout router; the content is identical and React recovers. The `routes` check fails when it occurs.
- **Remaining C17 gaps:**
  - Explained but never practised: identifiers and naming, reserved identifiers, trigraphs, type specifiers.
  - Library identifiers that are only mentioned: `int_least8_t` (missing), `tss_*`, `thread_local`, `SIG*` constants, `LC_*` categories, `isblank`/`isgraph`, the `<iso646.h>` names.
- **How to verify:**
  - Build in a scratch copy, never here: a `next dev` in this folder shares `.next`.
  - Run `links.mjs` for routes and links, and `ONLY=` for the interactive checks.
- **Next action:** Stage 3 (DSA: prefix-trie routing project).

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

## Part 1 final completion: interactive labs and production improvements (Phases A–G)

| Phase | Request | Status | What and where |
|---|---|---|---|
| A | §2 bugs 1–8 | Verified | **1/5** one authoritative solution per project: the duplicate `project-*-run` examples are gone; *Show a solution* reveals and explains it, runs it in a separate editor (`track={false}`, never counts) and loads it into your editor only after confirmation, keeping a backup (*Restore my code*); checking the unchanged reference solution is not counted as solved. **2** `pageStatus` in `lib/parts.ts`: practice pages complete only when every exercise is solved and every assessment passed; example pages by running every example (or marking); reading pages by marking; same rule on hub, sidebar, footer, dashboard, resume. **3** page footer says what is left ("2 of 5 exercises solved"). **4/7** search indexes exercises (→ workspace), quizzes, projects, labs, traces, every data-type card (`void`, `size_t`, `double _Complex`); test: every exercise title finds its exercise. **6** site metadata. **8** an example only counts when its output matches the recorded output with the original input; gen and `check-blocks` fail any exercise an empty program passes; macro/conditional/EOF/off-by-one exercises read input and have 5–6 edge-case tests. |
| B | §17, §19 | Tested | Lessons 1–13 each got a *Practice and assessment* page (`lib/assessments/*.ts`: 5 exercises — complete, fix, modify, write, hard write — and an 8–10 question quiz with predict-the-output questions checked by gcc); lessons 14–26 topped up to ≥ 5 exercises and ≥ 8 questions. 24 new reference cards covering the 37 functions of §19 (`lib/catalog/functions-extra.ts`, `functions-files.ts`, new *Files* family); test: each of the 37 names finds its card. |
| C | §18, §21 | Verified | `/practice/<lesson>/<exercise>` workspace for every exercise (old lesson URLs and `#ex-` anchors unchanged, same draft and progress). Project milestones (`milestones` on exercises; VLAN manager 12 + full scenarios, every project 6–10), reached milestones remembered. `/progress` dashboard: totals, review lists (unsolved attempts, unpassed assessments, pages marked not complete, open pages), per-lesson table, reset one lesson or everything. |
| D | §3, §4 | Verified | `/playground`: modes write-and-run, step by step, memory, expressions, multi-file, file workspace, debugging; 14 templates (compile-checked by a unit test); history; stdin/args/diagnostics/fullscreen/reset from the shared editor; *Open in playground* on every example with a way back. Execution state: **live gdb recordings of your own code** (`/api/trace`, same recorder as the course traces) — a recording is hidden as soon as code, input or mode changes, never replayed for changed code; on the Compiler Explorer deployment these modes say they need the site's own runner (`runner/Dockerfile` now includes gdb). Call tree derived from any trace (`lib/callTree.ts`). |
| E | §5–§13 | Tested | Every lab is placed in the lesson that teaches it and listed on `/labs`; the large ones load lazily. **Expressions** (§6): `ExprLab` presets `(uint8_t)300`, `0x81 << 8 \| 0x00`, `(double)7 / 2`, `sizeof`, comma, short-circuit, `-1 < 1u`, UB cases. **Control flow** (§7): `FlowLab`, 10 programs with a flowchart, the path taken, skipped short-circuit operands; 55 runs compared with gcc output byte for byte (decisions lesson, 5 places). **Loops** (§8): `LoopLab`, 10 presets, every iteration, 200-iteration cap for endless loops, UB detection; 38 configurations checked against gcc (loops lesson, 4 places); `practice-patterns` module: 14 pattern programs (stars up/down, number and alphabet triangles, right-aligned, pyramid, inverted, hollow square, hollow pyramid, Floyd, diamond, hollow diamond, Pascal, a chooser) with 5–6 tests each. **Functions/recursion** (§9): call-tree panel on every trace (`lib/callTree.ts`) and live traces of your own code in the playground. **Arrays/strings** (§10): `ArrayLab` (1-D/2-D/3-D, row-major addresses, decay, out of bounds; 63 shapes checked with gcc `sizeof`/`_Generic`/offsets) and `StringLab` (strcpy … fgets byte by byte, overflow detection; 110 sequences checked against glibc with sentinel buffers). **Pointers** (§11): *Reading pointer declarations* page (`int *p`, `int **p`, `int *p[5]`, `int (*p)[5]`, function pointers, sizes measured with gcc; live-address trace of `int a, b, *p, **q`) and an expanded *const and pointers* page with gcc's real messages. **Structs** (§12): `LayoutLab` (struct/union/packed, byte map, padding reasons, reorder suggestion; 368 layouts checked against gcc). **Dynamic memory** (§13): `HeapLab`, a labelled simulation (first fit, split, coalesce, realloc in place or moving; leaks, double free, use after free, overflow) whose error classes are checked against AddressSanitizer in 33 scenarios. |
| F | §14–§16 | Tested | Editable multi-file compiler (main.c, calculator.c, calculator.h; add/remove files). File workspace: input files in, every created/changed/removed file out with its text or hex. Debugging: sanitizer runs, and a real gdb session (`/api/gdb`) with an allow-list of debugging commands (shell, python, pipe, `$_shell` refused; unit test). *Guided debugging* page in the debugging lesson: three bugs (integer division, NULL from `strchr`, a shadowed variable) with the gdb commands to find each, the steps checked in real gdb. |
| G | §20–§26 | In progress | Primary navigation (Learn, Playground, Visual labs, Practice, Projects, Reference, Progress + search) in the sidebar/mobile menu and the homepage header; `/labs` directory built from the lessons; `/ref` hub; homepage roadmap and new counts. Accuracy audit: 36 statements qualified (stack is an implementation detail, IEEE 754, int/long sizes, EOF value, indeterminate values, SIGSEGV is Linux, performance myths). Bundle: `/progress` 500 kB first load, below a lesson page (641 kB, the course data); new labs are lazy chunks. |
