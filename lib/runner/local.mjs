// Compiles and runs C programs with the gcc installed on this machine.
// Plain ESM JavaScript so the same code serves the Next.js API route (development)
// and the standalone Docker runner (runner/server.mjs).
//
// Isolation (Docker runner, see runner/README.md):
//   RUNNER_SANDBOX=1        every compile and run gets hard resource limits (prlimit)
//   RUNNER_NONET=<path>     ...and runs under runner/nonet, a seccomp filter that refuses network sockets
//   RUNNER_UID_BASE=<n>     when the server runs as root, each concurrent request compiles and runs
//                           as its own unprivileged uid (n + slot), in a private 0700 directory,
//                           so programs cannot signal the server, each other, or read each other's files;
//                           every process left behind by that uid is killed when the request ends.
// Programs never inherit the server's environment (RUNNER_TOKEN and the like stay private).
import { spawn } from 'node:child_process';
import { chmod, chown, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const LIMITS = { maxCode: 64 * 1024, maxOut: 64 * 1024, compileMs: 15000, runMs: 10000, maxArgs: 32, maxInputs: 24, batchMs: 45000 };
export const GCC_FLAGS = ['-std=c17', '-Wall', '-Wextra', '-O0', '-fdiagnostics-color=never'];

const SIGNALS = { SIGFPE: 8, SIGSEGV: 11, SIGABRT: 6, SIGKILL: 9, SIGBUS: 7, SIGILL: 4, SIGTERM: 15, SIGXCPU: 24, SIGXFSZ: 25, SIGTRAP: 5 };

/** Resource limits for learner programs (and the compiler) in sandbox mode. */
const PRLIMIT_RUN = ['--as=268435456', '--cpu=10', '--fsize=1048576', '--nproc=64', '--nofile=64', '--core=0'];
const PRLIMIT_COMPILE = ['--as=1073741824', '--cpu=20', '--fsize=67108864', '--nproc=64', '--core=0'];
/** gdb maps more than 1 GiB at startup: gdb sessions rely on the container's memory limit (cgroup) instead of --as. */
const PRLIMIT_GDB = ['--cpu=25', '--fsize=1048576', '--nproc=64', '--nofile=128', '--core=0'];
/** ASan reserves terabytes of address space: sanitized programs rely on the container's memory limit instead. */
const PRLIMIT_SANITIZED = PRLIMIT_RUN.filter((l) => !l.startsWith('--as='));
const sandboxed = () => process.env.RUNNER_SANDBOX === '1';
/** RUNNER_NONET: path of runner/nonet (seccomp: no network sockets), put in front of every learner-controlled process. */
const nonet = () => (process.env.RUNNER_NONET ? [process.env.RUNNER_NONET] : []);
const wrap = (limits, cmd, args) => (sandboxed() ? ['prlimit', [...limits, '--', ...nonet(), cmd, ...args]] : [cmd, args]);

/* ───────── per-request working directory and identity ───────── */

const usedSlots = new Set();
/**
 * A private working directory; in the Docker runner (root + RUNNER_UID_BASE) also a private uid.
 * Always call release() (it kills leftovers of that uid and removes the directory).
 */
export async function workspace(prefix = 'clearn-') {
  const dir = await mkdtemp(path.join(tmpdir(), prefix));
  const base = Number(process.env.RUNNER_UID_BASE);
  let id = null;
  if (base > 0 && typeof process.getuid === 'function' && process.getuid() === 0) {
    let slot = 0;
    while (usedSlots.has(slot)) slot++;
    usedSlots.add(slot);
    id = { uid: base + slot, gid: base + slot, slot };
    try {
      await chmod(dir, 0o700);
      await chown(dir, id.uid, id.gid);
    } catch {
      // No CAP_CHOWN (a platform that drops it): run as the server's own user rather than fail.
      usedSlots.delete(slot);
      id = null;
    }
  }
  /** Writes a file the program may read and change. */
  const put = async (name, content) => { const p = path.join(dir, name); await writeFile(p, content); if (id) await chown(p, id.uid, id.gid); };
  const release = async () => {
    if (id) { await killUid(id.uid); usedSlots.delete(id.slot); }
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  };
  return { dir, id, put, release };
}

/** Kills every process owned by uid (a program may leave children behind, even in a new session). Linux /proc only. */
async function killUid(uid) {
  let pids = [];
  try { pids = (await readdir('/proc')).filter((p) => /^\d+$/.test(p)); } catch { return; }
  for (const pid of pids) {
    try {
      const st = await readFile(`/proc/${pid}/status`, 'utf8');
      const m = /^Uid:\s+(\d+)/m.exec(st);
      if (m && Number(m[1]) === uid) process.kill(Number(pid), 'SIGKILL');
    } catch { /* gone already */ }
  }
}

/** The only environment a compiler, program or debugger sees. */
const safeEnv = (dir, extra = {}) => ({ PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C', LC_ALL: 'C', HOME: dir, TMPDIR: dir, ...extra });

/**
 * Runs one process: output capped, wall-clock timeout, killed with its whole process group,
 * optionally as another uid, stopped early when `signal` aborts.
 */
function exec(cmd, args, { cwd, input = '', timeoutMs, maxOut = LIMITS.maxOut, id = null, env, signal }) {
  return new Promise((resolve) => {
    let stdout = '', stderr = '', timedOut = false, truncated = false, settled = false, aborted = false;
    let child;
    const killAll = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch { /* gone */ } } };
    const onAbort = () => { aborted = true; killAll(); };
    const done = (r) => { if (!settled) { settled = true; clearTimeout(timer); signal?.removeEventListener('abort', onAbort); resolve({ ...r, aborted }); } };
    try {
      child = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'], detached: true, env: env ?? safeEnv(cwd), ...(id ? { uid: id.uid, gid: id.gid } : {}) });
    } catch (e) {
      return resolve({ stdout: '', stderr: '', code: null, signal: null, timedOut: false, truncated: false, spawnError: String(e) });
    }
    const take = (cur, chunk) => {
      if (cur.length >= maxOut) { truncated = true; killAll(); return cur; }
      return cur + chunk.toString('utf8');
    };
    child.stdout.on('data', (c) => { stdout = take(stdout, c); });
    child.stderr.on('data', (c) => { stderr = take(stderr, c); });
    const timer = setTimeout(() => { timedOut = true; killAll(); }, timeoutMs);
    if (signal) { if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true }); }
    // A missing binary (e.g. no gcc) emits 'error' instead of 'close': answer instead of hanging.
    child.on('error', (e) => done({ stdout, stderr, code: null, signal: null, timedOut, truncated, spawnError: e.code === 'ENOENT' ? `${cmd} is not installed` : String(e.message) }));
    // Anything the program started in its process group dies with it.
    child.on('close', (code, sig) => { killAll(); done({ stdout: stdout.slice(0, maxOut), stderr: stderr.slice(0, maxOut), code, signal: sig, timedOut, truncated }); });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

/** Flags added by the "check with sanitizers" option: AddressSanitizer and UndefinedBehaviorSanitizer, with line numbers. */
export const SANITIZE_FLAGS = ['-g', '-fsanitize=address,undefined', '-fno-omit-frame-pointer'];

/** Compiles the sources in ws.dir to ./prog. Returns { ok, warnings } or a finished compile/error result. */
async function build(ws, { code, files, sanitize }, signal) {
  const sources = files ?? [{ name: 'main.c', code }];
  for (const f of sources) await ws.put(f.name, f.code);
  const cfiles = sources.map(f => f.name).filter(n => n.endsWith('.c'));
  if (!cfiles.length) return { result: { stage: 'compile', ok: false, diagnostics: 'There is no .c file to compile.', ms: 0, runner: 'local' } };
  const t0 = Date.now();
  if (files) return buildSteps(ws, cfiles, sources, sanitize, signal, t0);
  const [cmd, args] = wrap(PRLIMIT_COMPILE, 'gcc', [...GCC_FLAGS, ...(sanitize ? SANITIZE_FLAGS : []), ...cfiles, '-o', 'prog', '-lm']);
  const c = await exec(cmd, args, { cwd: ws.dir, timeoutMs: LIMITS.compileMs, id: ws.id, signal });
  if (c.spawnError) return { result: { stage: 'error', message: `The compiler is unavailable on this server (${c.spawnError}).`, runner: 'local', infra: true } };
  if (c.aborted) return { result: { stage: 'error', message: 'Cancelled.', runner: 'local', cancelled: true } };
  if (c.code !== 0) return { result: { stage: 'compile', ok: false, diagnostics: c.timedOut ? 'Compilation took too long and was stopped.' : (c.stderr || 'Compilation failed'), ms: Date.now() - t0, runner: 'local' } };
  return { warnings: c.stderr, sources };
}

/**
 * A multi-file build the way a build system does it: each .c file compiled on its own to an object file
 * (gcc -c), then one link step. Every command and its messages are returned as `steps`, so the learner sees which
 * file a diagnostic belongs to and whether a failure is a compile error or a linker error.
 */
async function buildSteps(ws, cfiles, sources, sanitize, signal, t0) {
  const flags = [...GCC_FLAGS, ...(sanitize ? SANITIZE_FLAGS : [])];
  const steps = [];
  for (const f of cfiles) {
    const obj = f.replace(/\.c$/, '.o');
    const c = await exec(...wrap(PRLIMIT_COMPILE, 'gcc', [...flags, '-c', f, '-o', obj]), { cwd: ws.dir, timeoutMs: LIMITS.compileMs, id: ws.id, signal });
    if (c.spawnError) return { result: { stage: 'error', message: `The compiler is unavailable on this server (${c.spawnError}).`, runner: 'local', infra: true } };
    if (c.aborted) return { result: { stage: 'error', message: 'Cancelled.', runner: 'local', cancelled: true } };
    steps.push({ stage: 'compile', file: f, cmd: `gcc ${['-std=c17', '-Wall', '-Wextra', ...(sanitize ? SANITIZE_FLAGS : [])].join(' ')} -c ${f} -o ${obj}`, ok: c.code === 0, output: c.timedOut ? 'Compilation took too long and was stopped.' : c.stderr });
  }
  const objs = cfiles.map((f) => f.replace(/\.c$/, '.o'));
  if (steps.every((x) => x.ok)) {
    const l = await exec(...wrap(PRLIMIT_COMPILE, 'gcc', [...(sanitize ? SANITIZE_FLAGS : []), ...objs, '-o', 'prog', '-lm']), { cwd: ws.dir, timeoutMs: LIMITS.compileMs, id: ws.id, signal });
    if (l.aborted) return { result: { stage: 'error', message: 'Cancelled.', runner: 'local', cancelled: true } };
    // The link step's messages come from the linker (ld): undefined references, multiple definitions.
    steps.push({ stage: 'link', file: '', cmd: `gcc ${objs.join(' ')} -o prog -lm`, ok: l.code === 0, output: l.stderr.replace(/\/usr\/bin\/ld: \/tmp\/[^\s:]+\//g, '/usr/bin/ld: ').replace(ws.dir + '/', '') });
  }
  const failed = steps.find((x) => !x.ok);
  const all = steps.map((x) => x.output).filter(Boolean).join('');
  if (failed) return { result: { stage: 'compile', ok: false, diagnostics: all || 'The build failed.', ms: Date.now() - t0, runner: 'local', steps } };
  return { warnings: all, sources, steps };
}

/** Runs ./prog once with one input. */
async function runProg(ws, { stdin, args }, warnings, signal, sanitize = false) {
  const t1 = Date.now();
  const [cmd, argv] = wrap(sanitize ? PRLIMIT_SANITIZED : PRLIMIT_RUN, './prog', args);
  const r = await exec(cmd, argv, { cwd: ws.dir, input: stdin, timeoutMs: LIMITS.runMs, id: ws.id, signal });
  if (r.aborted) return { stage: 'error', message: 'Cancelled.', runner: 'local', cancelled: true };
  const sig = r.timedOut ? null : r.signal;
  return {
    stage: 'run', ok: true, runner: 'local', warnings,
    stdout: r.stdout, stderr: r.stderr,
    exitCode: sig ? 128 + (SIGNALS[sig] ?? 0) : r.code, signal: sig, timedOut: r.timedOut, truncated: r.truncated,
    ms: Date.now() - t1,
  };
}

/**
 * @param {{ code: string, stdin: string, args: string[], files?: { name: string, code: string }[], sanitize?: boolean }} req
 * With `files`, every .c file is compiled and linked together (`code` is ignored); headers are found next to them.
 */
export async function runLocal(req, signal) {
  const ws = await workspace();
  try {
    const b = await build(ws, req, signal);
    if (b.result) return b.result;
    for (const f of req.dataFiles ?? []) await ws.put(f.name, f.content);
    const r = await runProg(ws, req, b.warnings, signal, !!req.sanitize);
    if (r.stage === 'run' && b.steps) r.steps = b.steps;
    if (r.stage === 'run' && req.dataFiles) r.outFiles = await filesAfter(ws.dir, new Set([...b.sources.map(f => f.name), ...b.sources.map(f => f.name.replace(/\.c$/, '.o')), 'prog']), req.dataFiles);
    return r;
  } finally {
    await ws.release();
  }
}

/**
 * Compiles once, then runs the program once per input (exercise test cases).
 * Calls onEvent({ type: 'compiled', warnings }), then onEvent({ type: 'result', index, result }) after each run.
 * Returns the compile error, if any, as a normal RunResult; otherwise { stage: 'batch', ... }.
 * @param {{ code: string, files?: { name: string, code: string }[], inputs: { stdin: string, args: string[] }[] }} req
 */
export async function runBatchLocal(req, onEvent = () => {}, signal) {
  const ws = await workspace();
  const t0 = Date.now();
  try {
    const b = await build(ws, req, signal);
    if (b.result) return b.result;
    onEvent({ type: 'compiled', warnings: b.warnings });
    const results = [];
    for (const [index, input] of req.inputs.entries()) {
      if (signal?.aborted) return { stage: 'error', message: 'Cancelled.', runner: 'local', cancelled: true };
      if (Date.now() - t0 > LIMITS.batchMs) {
        const r = { stage: 'error', message: 'The test run took too long in total and was stopped.', runner: 'local', infra: true };
        onEvent({ type: 'result', index, result: r }); results.push(r); break;
      }
      const r = await runProg(ws, input, b.warnings, signal);
      if (r.cancelled) return r;
      onEvent({ type: 'result', index, result: r });
      results.push(r);
    }
    return { stage: 'batch', ok: true, runner: 'local', warnings: b.warnings, results };
  } finally {
    await ws.release();
  }
}

/** Validates a request body; returns { req } or { error, status }. Shared by every runner entry point. */
export function parseRequest(body) {
  if (!body || typeof body !== 'object') return { error: 'Invalid request', status: 400 };
  const code = typeof body.code === 'string' ? body.code : '';
  const stdin = typeof body.stdin === 'string' ? body.stdin : '';
  // Command-line arguments: whitespace-separated words, like a simple shell (no quoting).
  const args = Array.isArray(body.args) ? body.args.filter((a) => typeof a === 'string').slice(0, LIMITS.maxArgs)
    : typeof body.args === 'string' ? body.args.split(/\s+/).filter(Boolean).slice(0, LIMITS.maxArgs) : [];
  const sanitize = body.sanitize === true;
  let dataFiles;
  if (Array.isArray(body.dataFiles)) {
    dataFiles = body.dataFiles.filter((f) => f && typeof f.name === 'string' && typeof f.content === 'string').slice(0, 8).map((f) => ({ name: f.name, content: f.content }));
    if (dataFiles.some((f) => !DATA_NAME.test(f.name) || f.name === 'prog' || /\.[ch]$/.test(f.name))) return { error: 'Data file names: letters, digits, _ . - (not .c/.h)', status: 400 };
    if (dataFiles.reduce((n, f) => n + f.content.length, 0) > LIMITS.maxCode) return { error: 'Data files are too large (limit 64 KB)', status: 413 };
  }
  // Batch mode (exercise checks): one program, several inputs.
  let inputs;
  if (Array.isArray(body.inputs)) {
    inputs = body.inputs.slice(0, LIMITS.maxInputs + 1).map((t) => ({
      stdin: t && typeof t.stdin === 'string' ? t.stdin : '',
      args: t && Array.isArray(t.args) ? t.args.filter((a) => typeof a === 'string').slice(0, LIMITS.maxArgs) : t && typeof t.args === 'string' ? t.args.split(/\s+/).filter(Boolean).slice(0, LIMITS.maxArgs) : [],
    }));
    if (!inputs.length || inputs.length > LIMITS.maxInputs) return { error: `Send 1 to ${LIMITS.maxInputs} inputs`, status: 400 };
    if (inputs.reduce((n, t) => n + t.stdin.length, 0) > LIMITS.maxCode) return { error: 'Inputs are too large (limit 64 KB)', status: 413 };
  }
  const commands = Array.isArray(body.commands) ? body.commands.filter((c) => typeof c === 'string').slice(0, 60) : undefined;
  if (Array.isArray(body.files)) {
    const files = body.files.filter((f) => f && typeof f.name === 'string' && typeof f.code === 'string').map((f) => ({ name: f.name, code: f.code }));
    if (!files.length || files.length > 8) return { error: 'Send 1 to 8 files', status: 400 };
    if (files.some((f) => !FILE_NAME.test(f.name))) return { error: 'File names: letters, digits, _ . - ending in .c or .h', status: 400 };
    if (new Set(files.map((f) => f.name)).size !== files.length) return { error: 'Two files have the same name', status: 400 };
    if (files.reduce((n, f) => n + f.code.length, 0) > LIMITS.maxCode) return { error: 'Code is too large (limit 64 KB)', status: 413 };
    if (stdin.length > LIMITS.maxCode) return { error: 'Input is too large (limit 64 KB)', status: 413 };
    return { req: { code: '', stdin, args, files, sanitize, ...(inputs ? { inputs } : {}) } };
  }
  if (!code.trim()) return { error: 'No code to run', status: 400 };
  if (code.length > LIMITS.maxCode) return { error: 'Code is too large (limit 64 KB)', status: 413 };
  if (stdin.length > LIMITS.maxCode) return { error: 'Input is too large (limit 64 KB)', status: 413 };
  return { req: { code, stdin, args, ...(sanitize ? { sanitize } : {}), ...(dataFiles ? { dataFiles } : {}), ...(commands ? { commands } : {}), ...(inputs ? { inputs } : {}) } };
}

const FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,40}\.[ch]$/;
const DATA_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,40}$/;

/** The files in the working directory after the run (not the sources or the program): what the program created or changed. */
async function filesAfter(dir, skip, before) {
  const out = [];
  for (const name of (await readdir(dir)).sort()) {
    if (skip.has(name) || out.length >= 12) continue;
    const st = await stat(path.join(dir, name));
    if (!st.isFile()) { out.push({ name, size: 0, kind: 'directory' }); continue; }
    const buf = await readFile(path.join(dir, name));
    const text = buf.subarray(0, 16384);
    const binary = text.includes(0) || !Buffer.from(text.toString('utf8'), 'utf8').equals(text);
    const was = before.find((f) => f.name === name);
    out.push({ name, size: st.size, kind: !was ? 'created' : was.content === buf.toString('utf8') ? 'unchanged' : 'changed',
      ...(binary ? { hex: [...buf.subarray(0, 256)].map((b) => b.toString(16).padStart(2, '0')).join(' ') } : { content: text.toString('utf8') }), truncated: st.size > 16384 });
  }
  for (const f of before) if (!out.some((o) => o.name === f.name)) out.push({ name: f.name, size: 0, kind: 'removed' });
  return out;
}

/* ───────── a real gdb session on the learner's program ───────── */

// Only debugging commands: nothing that runs shell commands, Python or other files.
const GDB_ALLOWED = /^(break|b|tbreak|run|r|start|next|n|step|s|nexti|ni|stepi|si|continue|c|finish|until|u|print|p|display|undisplay|x|ptype|whatis|backtrace|bt|where|frame|f|up|down|info (locals|args|frame|breakpoints|registers|display|watchpoints)|list|l|watch|rwatch|awatch|delete|d|disable|enable|condition|set var(iable)?|kill)(\s|\/|$)/;
/**
 * True for a debugging command the session may run. `$_shell(...)` (gdb 15) would run a shell command, and any
 * expression that calls a function (`print system("id")`, `condition 1 f()`, `p (*fp)()`) makes gdb execute code
 * inside the program, so both are refused anywhere in the command. `sizeof(x)` and casts like `(int)x` are fine.
 */
export function gdbCommandAllowed(cmd) {
  const c = String(cmd).trim();
  if (!GDB_ALLOWED.test(c) || /\$_(shell|python)/.test(c)) return false;
  const expr = c.replace(/^\S+/, '').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  const calls = [...expr.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)].filter((m) => !['sizeof', '_Alignof', 'alignof'].includes(m[1]));
  return calls.length === 0 && !/\)\s*\(/.test(expr);
}
export const GDB_LIMITS = { maxCommands: 40, ms: 20000 };

/**
 * Compiles with -g -O0 and runs gdb in batch mode with the learner's commands (each echoed as "(gdb) cmd").
 * `run` reads the program's keyboard input from the stdin box.
 * @param {{ code: string, stdin: string, args: string[], commands: string[] }} req
 */
export async function gdbLocal({ code, stdin, args, commands }) {
  const bad = commands.find((c) => !gdbCommandAllowed(c));
  if (bad !== undefined) return { stage: 'error', message: `"${bad.trim()}" is not available here. Use debugging commands such as break, run, next, step, print, backtrace, watch, continue.` };
  if (commands.length > GDB_LIMITS.maxCommands) return { stage: 'error', message: `At most ${GDB_LIMITS.maxCommands} commands.` };
  const ws = await workspace('clearn-gdb-');
  const dir = ws.dir;
  try {
    await ws.put('main.c', code);
    await ws.put('in.txt', stdin);
    const [cc, ccArgs] = wrap(PRLIMIT_COMPILE, 'gcc', [...GCC_FLAGS, '-g', 'main.c', '-o', 'prog', '-lm']);
    const c = await exec(cc, ccArgs, { cwd: dir, timeoutMs: LIMITS.compileMs, id: ws.id });
    if (c.spawnError) return { stage: 'error', message: `The compiler is unavailable on this server (${c.spawnError}).` };
    if (c.code !== 0) return { stage: 'compile', ok: false, diagnostics: c.stderr || 'Compilation failed', ms: 0, runner: 'local' };
    const quoted = args.map((a) => `'${a.replace(/'/g, '')}'`).join(' ');
    const cmds = commands.map((x) => x.trim()).filter(Boolean).map((x) => (/^(run|r|start)(\s|$)/.test(x) ? `${x.split(/\s+/)[0]} ${quoted} < in.txt` : x));
    const gargs = ['-batch', '-nx', '-q', '-ex', 'set pagination off', '-ex', 'set debuginfod enabled off', '-ex', 'set confirm off', '-ex', 'set trace-commands on', ...cmds.flatMap((x) => ['-ex', x]), './prog'];
    const env = safeEnv(dir, { SHELL: '/bin/sh' });
    const [gcmd, gargv] = wrap(PRLIMIT_GDB, 'gdb', gargs);
    const r = await new Promise((resolve) => {
      let out = '';
      const child = spawn(gcmd, gargv, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true, ...(ws.id ? { uid: ws.id.uid, gid: ws.id.gid } : {}) });
      const add = (d) => { if (out.length < LIMITS.maxOut) out += d; };
      child.stdout.on('data', add); child.stderr.on('data', add);
      const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }, GDB_LIMITS.ms);
      child.on('error', (e) => { clearTimeout(timer); resolve({ spawnError: e.code === 'ENOENT' ? 'gdb is not installed' : String(e.message) }); });
      child.on('close', (code, signal) => { clearTimeout(timer); resolve({ out, killed: signal === 'SIGKILL' }); });
    });
    if (r.spawnError) return { stage: 'error', message: `The debugger is unavailable on this server (${r.spawnError}).` };
    const transcript = r.out.split('\n').filter((l) => !/^\+set (trace-commands|confirm)|libthread_db|^warning: \d+\t\.\.\/sysdeps\//.test(l))
      .map((l) => (l.startsWith('+') ? '(gdb) ' + l.slice(1).replace(/ '[^']*'* < in\.txt$| < in\.txt$/, '') : l)).join('\n')
      .split(dir + '/').join('').split(dir).join('.').replace(/process \d+/g, 'process PID');
    return { stage: 'gdb', transcript: transcript + (r.killed ? `\n(stopped after ${GDB_LIMITS.ms / 1000} seconds)` : ''), warnings: c.stderr };
  } finally {
    await ws.release();
  }
}

/* ───────── live step-by-step traces (gdb) ───────── */

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** scripts/gdbtrace.py: next to the project root in the site, copied into /app/scripts in the Docker runner. */
// (In a Next.js build this module is bundled, so the project root, the working directory, is tried first.)
const GDBTRACE = process.env.GDBTRACE_PY ?? [path.resolve('scripts/gdbtrace.py'), path.resolve(HERE, '../../scripts/gdbtrace.py')].find(p => existsSync(p)) ?? 'scripts/gdbtrace.py';
export const TRACE_LIMITS = { maxSteps: 400, ms: 20000 };

/**
 * Compiles the program with -g -O0 and steps it line by line in gdb, recording the call stack, variables and output
 * at every stop: the same recorder the course's recorded traces use. Returns { stage: 'trace', trace } or a compile error.
 * @param {{ code: string, stdin: string, args: string[], addrs?: boolean }} req
 */
export async function traceLocal({ code, stdin, args, addrs }) {
  const ws = await workspace('clearn-trace-');
  const dir = ws.dir;
  try {
    await ws.put('prog.c', code);
    await ws.put('in.txt', stdin);
    // stdout unbuffered, so "output so far" is exact at every step
    await ws.put('unbuf.c', '#include <stdio.h>\n__attribute__((constructor)) static void trace_unbuffered_(void) { setvbuf(stdout, NULL, _IONBF, 0); }\n');
    const u = await exec(...wrap(PRLIMIT_COMPILE, 'gcc', ['-std=c17', '-g', '-O0', '-c', 'unbuf.c', '-o', 'unbuf.o']), { cwd: dir, timeoutMs: LIMITS.compileMs, id: ws.id });
    if (u.spawnError) return { stage: 'error', message: `The compiler is unavailable on this server (${u.spawnError}).` };
    const c = await exec(...wrap(PRLIMIT_COMPILE, 'gcc', [...GCC_FLAGS, '-g', 'prog.c', 'unbuf.o', '-o', 'prog', '-lm']), { cwd: dir, timeoutMs: LIMITS.compileMs, id: ws.id });
    if (c.code !== 0) return { stage: 'compile', ok: false, diagnostics: c.stderr || 'Compilation failed', ms: 0, runner: 'local' };
    const env = { ...safeEnv(dir, { SHELL: '/bin/sh' }), TRACE_SRC: 'prog.c', TRACE_IN: 'in.txt', TRACE_OUT: 'out.txt', TRACE_JSON: 't.json', TRACE_MAX: String(TRACE_LIMITS.maxSteps), ...(addrs ? { TRACE_ADDR: '1' } : {}) };
    const g = await new Promise((resolve) => {
      let err = '';
      const [gcmd, gargv] = wrap(PRLIMIT_GDB, 'gdb', ['-batch', '-nx', '-x', GDBTRACE, '--args', './prog', ...args]);
      const child = spawn(gcmd, gargv, { cwd: dir, env, stdio: ['ignore', 'ignore', 'pipe'], detached: true, ...(ws.id ? { uid: ws.id.uid, gid: ws.id.gid } : {}) });
      const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }, TRACE_LIMITS.ms);
      child.stderr.on('data', (d) => { if (err.length < 4000) err += d; });
      child.on('error', (e) => { clearTimeout(timer); resolve({ spawnError: e.code === 'ENOENT' ? 'gdb is not installed' : String(e.message) }); });
      child.on('close', (code, signal) => { clearTimeout(timer); resolve({ code, signal, err }); });
    });
    if (g.spawnError) return { stage: 'error', message: `Step-by-step needs gdb, which is unavailable on this server (${g.spawnError}).` };
    let trace;
    try { trace = JSON.parse(await readFile(path.join(dir, 't.json'), 'utf8')); }
    catch { return { stage: 'error', message: g.signal === 'SIGKILL' ? `Recording took longer than ${TRACE_LIMITS.ms / 1000} seconds and was stopped. Try a program with fewer steps.` : 'gdb could not record this program.' }; }
    return { stage: 'trace', trace: { ...trace, warnings: c.stderr, env: 'gcc -O0 -g, gdb (live recording of your code)' } };
  } finally {
    await ws.release();
  }
}

/* ───────── capability check ───────── */

let probed = null;
/**
 * What this machine can actually do: gcc and gdb versions, whether ASan/UBSan link, whether the trace recorder exists.
 * Checked once per process by running the tools, not assumed from configuration.
 */
export function probeCapabilities() {
  probed ??= (async () => {
    const ws = await workspace('clearn-probe-');
    try {
      const v = await exec('gcc', ['-dumpfullversion'], { cwd: ws.dir, timeoutMs: 5000, id: ws.id });
      const gcc = v.spawnError || v.code !== 0 ? null : v.stdout.trim();
      const g = await exec('gdb', ['--version'], { cwd: ws.dir, timeoutMs: 5000, id: ws.id });
      const gdb = g.spawnError || g.code !== 0 ? null : g.stdout.split('\n')[0].trim();
      let sanitize = false;
      if (gcc) {
        await ws.put('s.c', 'int main(void) { return 0; }\n');
        const s = await exec(...wrap(PRLIMIT_COMPILE, 'gcc', [...SANITIZE_FLAGS, 's.c', '-o', 's']), { cwd: ws.dir, timeoutMs: LIMITS.compileMs, id: ws.id });
        if (s.code === 0) {
          const r = await exec(...wrap(PRLIMIT_SANITIZED, './s', []), { cwd: ws.dir, timeoutMs: 5000, id: ws.id });
          sanitize = r.code === 0;
        }
      }
      return { gcc, gdb, sanitize, trace: !!gdb && existsSync(GDBTRACE) };
    } finally {
      await ws.release();
    }
  })();
  return probed;
}

/* ───────── compile-and-link lab: a fixed sequence of build tools ───────── */

/** The only file names the lab accepts, and the only commands it runs (no shell: every argument is fixed here). */
export const BUILD_LAB_FILES = ['main.c', 'math_utils.c', 'math_utils.h'];
const C17 = ['-std=c17', '-Wall', '-Wextra', '-fdiagnostics-color=never'];
/**
 * One stage = the commands a learner would type, run in order in a fresh folder holding the three files.
 * `needs` names the files a stage reads: when a needed file was not produced, the stage is skipped, not failed.
 */
export function buildLabPlan({ linkUtils = true } = {}) {
  return [
    { stage: 'preprocess', cmds: [['gcc', ...C17, '-E', 'main.c', '-o', 'main.i']], needs: [], produces: ['main.i'] },
    { stage: 'compile', cmds: [['gcc', ...C17, '-S', 'main.i', '-o', 'main.s']], needs: ['main.i'], produces: ['main.s'] },
    { stage: 'assemble', cmds: [['gcc', '-c', 'main.s', '-o', 'main.o']], needs: ['main.s'], produces: ['main.o'] },
    { stage: 'objects', cmds: [['gcc', ...C17, '-c', 'math_utils.c', '-o', 'math_utils.o'], ['nm', 'main.o'], ['nm', 'math_utils.o'], ['readelf', '-s', '-W', 'main.o'], ['readelf', '-r', '-W', 'main.o'], ['objdump', '-d', 'main.o']], needs: ['main.o'], produces: ['math_utils.o'] },
    { stage: 'link', cmds: [['gcc', 'main.o', ...(linkUtils ? ['math_utils.o'] : []), '-o', 'program']], needs: ['main.o', ...(linkUtils ? ['math_utils.o'] : [])], produces: ['program'] },
    { stage: 'executable', cmds: [['nm', 'program']], needs: ['program'], produces: [] },
    { stage: 'run', cmds: [['./program']], needs: ['program'], produces: [] },
  ];
}

/**
 * Runs the lab's build in a private folder with the runner's limits. Returns, per stage, each command with its exit
 * status and output, plus the text of the intermediate files a learner would open (main.i is long: capped).
 */
export async function buildLabLocal({ files, linkUtils = true }) {
  const ws = await workspace('clearn-build-');
  const t0 = Date.now();
  try {
    for (const name of BUILD_LAB_FILES) await ws.put(name, files[name] ?? '');
    const stages = [];
    const exists = async (f) => stat(path.join(ws.dir, f)).then(() => true, () => false);
    for (const s of buildLabPlan({ linkUtils })) {
      const missing = [];
      for (const f of s.needs) if (!(await exists(f))) missing.push(f);
      if (missing.length) { stages.push({ stage: s.stage, skipped: `${missing.join(' and ')} ${missing.length > 1 ? 'were' : 'was'} not produced by an earlier stage`, runs: [] }); continue; }
      const runs = [];
      for (const [cmd, ...args] of s.cmds) {
        const isProg = cmd === './program';
        const r = await exec(...wrap(isProg ? PRLIMIT_RUN : PRLIMIT_COMPILE, cmd, args), { cwd: ws.dir, timeoutMs: isProg ? LIMITS.runMs : LIMITS.compileMs, id: ws.id });
        if (r.spawnError) return { stage: 'error', message: `A build tool is unavailable on this server (${r.spawnError}).`, infra: true };
        const sig = r.timedOut ? null : r.signal;
        runs.push({ command: [cmd, ...args].join(' '), exit: sig ? 128 + (SIGNALS[sig] ?? 0) : r.code, signal: sig, timedOut: r.timedOut, stdout: r.stdout, stderr: r.stderr });
        if (r.code !== 0 && !isProg) break;   // a failed tool: later commands of this stage would only repeat the failure
      }
      const out = {};
      for (const f of s.produces) if (/\.(i|s)$/.test(f) && (await exists(f))) {
        const text = await readFile(path.join(ws.dir, f), 'utf8');
        out[f] = { lines: text.split('\n').length, text: text.length > 48 * 1024 ? text.slice(-48 * 1024) : text, cut: text.length > 48 * 1024 };
      }
      stages.push({ stage: s.stage, runs, files: out });
    }
    return { stage: 'build', stages, ms: Date.now() - t0 };
  } finally {
    await ws.release();
  }
}

/** Validates a lab request: exactly the three files, each a string of reasonable size. */
export function parseBuildLabRequest(body) {
  const b = body && typeof body === 'object' ? body : {};
  const f = b.files && typeof b.files === 'object' ? b.files : null;
  if (!f) return { error: 'Send files: { "main.c", "math_utils.c", "math_utils.h" }' };
  const files = {};
  for (const name of BUILD_LAB_FILES) {
    if (typeof f[name] !== 'string') return { error: `Missing file ${name}` };
    if (f[name].length > LIMITS.maxCode) return { error: `${name} is too large` };
    files[name] = f[name];
  }
  return { req: { files, linkUtils: b.linkUtils !== false } };
}
