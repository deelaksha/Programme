# Programme

An interactive C course built with Next.js. Every example can be edited and run in the page.

```bash
npm install
npm run dev        # http://localhost:3000
npm run gen        # rebuild lib/conceptIndex.ts and lib/expected.ts (compiles and runs every example with local gcc)
```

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

Progress is stored in the browser (`localStorage`, key `clearn:progress:v2`; see `lib/progress.ts`).
- Opening a page never completes it.
- A page is complete when the learner marks it complete, or when every example on it has compiled and exited with status 0.
- A lesson is complete when all of its pages are complete, and the course when every lesson is.
- **Reset progress** in the sidebar clears progress after a confirmation. Edited code is kept.
