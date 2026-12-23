# Programme

An interactive C course built with Next.js. Every example can be edited and run in the page.

```bash
npm install
npm run dev        # http://localhost:3000
npm run gen        # rebuild lib/conceptIndex.ts and lib/expected.ts (compiles and runs every example with local gcc)
npm test           # unit tests: course order, ids, progress, conversions, bitwise, search (node:test)
npm run typecheck
npm run build && npx next start -p 3100 &
BASE=http://localhost:3100 npm run e2e                    # browser tests in Chrome (tests/e2e/site.mjs)
BASE=http://localhost:3100 BROWSER=firefox npm run e2e    # the same in Firefox
```

## Course structure

- **Lesson content** is in `lib/lessons/<id>.ts`. Each `{ t: 'h' }` heading starts a page. The blocks before the first heading form the Introduction, and Key points is added at the end.
- **Page order and sections** come only from `lib/course.ts`, the course manifest. Every page must be listed there exactly once, and `npm test` fails otherwise. Moving a page means moving its slug in the manifest. Adding a visual, a table or a concept link to a page never moves it.
- **Example ids.** Every runnable example has a stable `id`. It keys the recorded output (`lib/expected.ts`), saved drafts and progress. Never change an id or derive one from a position. A new example needs a new, unique id.
- **Recorded outcomes.** `npm run gen` records each example's output, its exit status or signal when it is not a plain `exit 0`, and whether the output varies between runs, for example when it prints `argv[0]`. The editor counts a run as practice only when the run ends the way the example intends.

## Running learners' code

`/api/run` compiles and runs C code with gcc using `-std=c17 -Wall -Wextra -O0`. It can use one of three runners. All three return the same JSON. You choose the runner with environment variables only; no code changes are needed.

| Runner | When it is used | Cost | Notes |
|---|---|---|---|
| `godbolt`: [Compiler Explorer](https://godbolt.org) | default on Vercel (`VERCEL` is set) | free | gcc 13.2; programs are stopped after about 20 s; the page tells learners their code is sent there |
| `local`: gcc on the server | default everywhere else (`npm run dev`) | – | needs `gcc` on the PATH; programs are stopped after 10 s |
| `remote`: your own runner container | whenever `RUNNER_URL` is set | your hosting | same limits as `local`, plus memory, CPU, file-size and process limits |

| Variable | Meaning |
|---|---|
| `RUNNER` | `local` or `godbolt`: forces that runner, overriding the defaults above |
| `RUNNER_URL` | base URL of a self-hosted runner, e.g. `https://runner.example.com`; it takes priority over `RUNNER` |
| `RUNNER_TOKEN` | shared secret; set the same value on the site and on the runner, and the site sends it as `Authorization: Bearer …` |
| `GODBOLT_COMPILER` | Compiler Explorer compiler id (default `cg132`, gcc 13.2) |

`GET /api/run` reports which runner is active. The editor uses it to show the third-party notice.

### Self-hosted runner (Docker)

`runner/` contains a small HTTP server (`POST /run`, `GET /health`). It uses the same compile-and-run code as the `local` runner (`lib/runner/local.mjs`).

```bash
docker build -f runner/Dockerfile -t c-course-runner .
docker run -d -p 8080:8080 --read-only --tmpfs /tmp:exec,size=64m \
  --pids-limit 128 --memory 512m -e RUNNER_TOKEN=change-me c-course-runner
```

Then set `RUNNER_URL` (and `RUNNER_TOKEN`) on the site and redeploy. Runner-side settings:

| Variable | Meaning |
|---|---|
| `PORT` | listen port (default 8080) |
| `RUNNER_TOKEN` | if set, requests without the matching bearer token get 401 |
| `RUNNER_PARALLEL` | programs run at once (default 4); extra requests get 429 |
| `RUNNER_SANDBOX` | `1` (set in the image): each program runs under `prlimit`: 256 MB memory, 10 s CPU, 1 MB file writes, 64 processes |

This container is the place to add future system-level exercises (files, `fork`, signals, sockets) that Compiler Explorer cannot run.

## Learning progress

Progress is stored in the browser: `localStorage`, key `clearn:progress:v3`. Storage is in `lib/progress.ts`; the rules and migrations are in `lib/progressModel.ts`, which has unit tests.
- Opening a page never completes it.
- A page is complete when the learner marks it complete, or when every example on it ran the way it is meant to.
- If the learner marks a page "not complete", that choice wins and survives reloads until they change it. Successful runs are kept either way.
- The course position (last lesson page) and the last reference card are stored separately, so looking up `printf` does not move "Continue where you left off".
- Data from v2, the first deployed format, migrates automatically. Running the migration again changes nothing.
- **Reset progress** in the sidebar clears progress after a confirmation. Edited code is kept.
