# Redesign checklist (December 2026)

The brief's 20 sections against what the site has. **Done** means implemented and covered by an automated test.
**Existing** means it was already there and was checked, not rebuilt. **Open** means it is not done.

| § | Requirement | Status | Where / evidence |
|---|---|---|---|
| 1 | Audit | Done for the areas below. Not a line-by-line review of all 52 lessons | this file |
| 2 | Ten-phase learning sequence | Done: lessons grouped into 10 phases, I/O moved before operators | `lib/lessons.ts` `GROUPS`, each lesson's `group`; sidebar and home page number the phases |
| 2 | Deviations from the brief's order | Deliberate | Function pointers and variadic functions stay in Advanced C (they need pointers). Structures come before dynamic memory (its exercises use `struct`) |
| 3 | Three depths per topic | Done for **headers** only | Beginner / Intermediate (optional) / Advanced (optional) sections in `lib/course.ts` |
| 4 | Standard lesson template everywhere | Open | Lessons keep their existing page structure |
| 5 | White background, flat surfaces, no decorative gradients | Done (global overrides) | end of `app/globals.css` ("Clean tutorial look") |
| 5 | Sidebar with phases, search, completion, collapsible mobile menu | Existing, regrouped | `components/Sidebar.tsx` |
| 6 | Interactive syntax explorer | Done: `#include` line, declaration, expression (operators, operands, parentheses shape, result type), `if` condition | `lib/syntaxExplorer.ts`, `components/SyntaxExplorer.tsx`; on headers, variables, operators (×2), decisions (×2) |
| 6 | Clickable tokens with context-specific meaning | Done (e.g. `=` is initialization in a declaration, assignment in `if (a = b)`) | same |
| 6 | Run, reset, step forward/back, compare, explain | Done | Run uses the real gcc, steps use the expression engine (`lib/cexpr.ts`) |
| 7 | All syntax variations | Partly: the explorer covers operator / shape / `=` vs `==` combinations | Lesson text not rewritten |
| 8 | Visual execution of examples | Existing: gdb-recorded traces and playground step mode | `components/CodeTrace.tsx`, `/playground` |
| 9 | Integer representation (dec/bin/hex/oct, size, range, bytes, signed/unsigned, LE/BE) | Done: integer inspector | `lib/intInspect.ts`, `components/IntInspector.tsx`; tested byte for byte against gcc |
| 9 | Bitwise, conditions, loops, functions, pointers, structures | Existing labs | bitwiseLab, flowLab, loopLab, call stack traces, pointer traces, layoutLab |
| 10 | Headers lesson restructured | Done | `lib/lessons/headers.ts`, `lib/assessments/headers.ts`; all old URLs and example ids kept |
| 11 | Compile and link lab | Done: 3 editable files, 8 stages, `gcc -E/-S/-c`, `nm`, `readelf -s/-r`, `objdump -d`, link, run; 7 scenarios incl. 6 mistakes | `/labs/build`, `lib/buildLab.ts`, `lib/runner/local.mjs` (`buildLabLocal`), `app/api/build`, `runner/server.mjs` `/build` |
| 11 | Recorded versus live clearly separated | Done | Without its own runner (Vercel + Compiler Explorer) the page shows `public/buildlab/recorded.json`, labelled "Recorded output … not a live run"; edits are never shown with recorded output |
| 12 | Separate output sections | Done: program output (stdout), runtime diagnostics (stderr), compiler diagnostics, exit status | `components/CodeEditor.tsx` |
| 12 | No fabricated output | Existing rule, kept | Unsupported runner features return an explanation |
| 13 | Experiments count; missing headers do not | Done | `experiments` in `lib/progressModel.ts` (migrates old saves), serious-warning rule in `lib/exerciseCheck.ts`, used by editor and grader |
| 14 | One exercise at a time | Done on every lesson page with several exercises | `ExerciseStepper` in `components/LessonView.tsx` |
| 14 | Header exercises only about headers | Done | 4 new beginner exercises; function-based ones moved to the optional intermediate page; compound interest removed |
| 15 | Central knowledge, no repetition | Existing concept links (`[[id]]`), not audited for repetition | Open |
| 16 | Projects by prerequisites | Existing 12 projects | Missing from the brief's list: temperature converter, number guessing, grade calculator, MAC parser, VLAN tag decoder, Ethernet frame parser, linked-list project |
| 17 | Technical accuracy | Fixed in headers (`<>` does search `-I` folders; ISO C vs gcc search order; implicit declarations gcc 13/14/clang 16; standard headers in any order, C17 7.1.2) | Other lessons not re-reviewed |
| 18 | Automated tests | See the final report | `npm test`, `npm run typecheck`, `npm run build`, `npm run e2e` |
