# The C runner

The site runs learner code in one of three ways (`lib/runner/index.ts`):

| Runner | When | Can do |
|---|---|---|
| `local` | `npm run dev` / `next start` on a machine with gcc (default off Vercel) | everything: run, batch checks, step-by-step, memory view, multi-file, file workspace, sanitizers, gdb |
| `remote` | `RUNNER_URL` is set | whatever the runner reports at `GET /capabilities` (normally everything) |
| `godbolt` | on Vercel without `RUNNER_URL` (the current production setup) | single-file compile and run only; the other playground modes say they need this runner |

Capabilities are measured, not assumed: the local runner runs gcc, gdb and a sanitized program once; the site asks a remote
runner `GET /capabilities` (cached for one minute) and shows `GET /api/run` to the editor and the playground.

## Site environment variables

| Variable | Meaning |
|---|---|
| `RUNNER_URL` | Base URL of this runner, e.g. `https://runner.example.org`. Setting it switches the site to `remote`. |
| `RUNNER_TOKEN` | Shared secret, sent as `Authorization: Bearer …`. Set the same value on the runner. |
| `RUNNER` | Force `local` or `godbolt` (ignored when `RUNNER_URL` is set). |
| `GODBOLT_COMPILER` | Compiler Explorer compiler id for the fallback (default `cg132`, gcc 13.2). |

## Runner environment variables (set by the Dockerfile)

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 8080 | listen port |
| `RUNNER_TOKEN` | none | required bearer token for every POST and `/capabilities` (set it) |
| `RUNNER_PARALLEL` | 4 | concurrent requests; more answer HTTP 429 |
| `RUNNER_SANDBOX` | 1 | prlimit on every compile, run and gdb |
| `RUNNER_UID_BASE` | 20000 | each concurrent request uses uid `base + slot` |
| `RUNNER_NONET` | `/usr/local/bin/nonet` | seccomp launcher that refuses network sockets |

## API

`POST /run`, `POST /batch` (NDJSON stream: `compiled`, one `result` per input, `done`), `POST /trace`, `POST /gdb`,
`GET /health` (liveness, no tools run), `GET /capabilities` (`{ gcc, gdb, sanitize, trace }`).

## Isolation model

The container is the outer boundary; inside it, each request is separated from the server and from other requests.

- **Container:** read-only root filesystem, `/tmp` as a size-limited tmpfs, all capabilities dropped except the six the
  server needs to switch uid and clean up (`CHOWN DAC_OVERRIDE FOWNER SETUID SETGID KILL`), `no-new-privileges`,
  pids limit 256, 1 GiB memory, 2 CPUs. `tini` is PID 1 and reaps orphaned processes.
- **Per request:** a private `0700` directory owned by a per-slot uid (20000–20003). gcc, the program and gdb run as
  that uid, never as root. When the request ends, every process of that uid is killed and the directory removed.
- **Per process:** `prlimit` (program: 256 MiB address space, 10 s CPU, 1 MiB files, 64 processes, 64 open files,
  no core dumps; compiler: 1 GiB, 20 s; gdb: no address-space limit because gdb maps more than 1 GiB at
  startup, the container's memory limit applies), a 10 s wall-clock limit, 64 KiB of output, and `nonet`, which
  makes `socket()` fail for every family except `AF_UNIX`.
- **Environment:** programs see only `PATH LANG LC_ALL HOME TMPDIR`; the server's variables (including the token) are not
  passed on.
- **gdb:** an allow-list of debugging commands. Anything that would call a function in the program
  (`print system("id")`, `condition 1 f()`) or run a shell is refused.

Defence in depth worth adding at the host: an egress firewall for the container's network, and a request rate limit at
the HTTPS proxy.

## Deploy and verify

```sh
# on the Docker host, from the project root
export RUNNER_TOKEN=$(openssl rand -hex 32)
docker compose -f runner/docker-compose.yml up -d --build
RUNNER_URL=http://127.0.0.1:8080 RUNNER_TOKEN=$RUNNER_TOKEN node scripts/verify-runner.mjs   # 24 checks, incl. hostile programs
# after putting it behind HTTPS, on Vercel: Settings → Environment Variables
#   RUNNER_URL=https://<runner host>   RUNNER_TOKEN=<same secret>   then redeploy
curl -s https://<site>/api/run        # must show "runner":"remote", "reachable":true and every capability true
```

Fly.io, Render or Railway also work if they run this Dockerfile with the same limits. Platforms that cannot add
capabilities can still run it, but then the per-uid separation is not available (the server falls back to running programs
as its own user); prefer a host where the compose file above works unchanged.
