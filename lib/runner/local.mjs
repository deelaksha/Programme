// Compiles and runs one C program with the gcc installed on this machine.
// Plain ESM JavaScript so the same code serves the Next.js API route (development)
// and the standalone Docker runner (runner/server.mjs).
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const LIMITS = { maxCode: 64 * 1024, maxOut: 64 * 1024, compileMs: 15000, runMs: 10000, maxArgs: 32 };
export const GCC_FLAGS = ['-std=c17', '-Wall', '-Wextra', '-O0', '-fdiagnostics-color=never'];

const SIGNALS = { SIGFPE: 8, SIGSEGV: 11, SIGABRT: 6, SIGKILL: 9, SIGBUS: 7, SIGILL: 4, SIGTERM: 15, SIGXCPU: 24 };

function exec(cmd, args, { cwd, input = '', timeoutMs, maxOut = LIMITS.maxOut }) {
  return new Promise((resolve) => {
    let stdout = '', stderr = '', timedOut = false, truncated = false, settled = false;
    const done = (r) => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } };
    let child;
    try {
      child = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      return resolve({ stdout: '', stderr: '', code: null, signal: null, timedOut: false, truncated: false, spawnError: String(e) });
    }
    const take = (cur, chunk) => {
      if (cur.length >= maxOut) { truncated = true; child.kill('SIGKILL'); return cur; }
      return cur + chunk.toString('utf8');
    };
    child.stdout.on('data', (c) => { stdout = take(stdout, c); });
    child.stderr.on('data', (c) => { stderr = take(stderr, c); });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeoutMs);
    // A missing binary (e.g. no gcc) emits 'error' instead of 'close': answer instead of hanging.
    child.on('error', (e) => done({ stdout, stderr, code: null, signal: null, timedOut, truncated, spawnError: e.code === 'ENOENT' ? `${cmd} is not installed` : String(e.message) }));
    child.on('close', (code, signal) => done({ stdout: stdout.slice(0, maxOut), stderr: stderr.slice(0, maxOut), code, signal, timedOut, truncated }));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

/** Flags added by the "check with sanitizers" option: AddressSanitizer and UndefinedBehaviorSanitizer, with line numbers. */
export const SANITIZE_FLAGS = ['-g', '-fsanitize=address,undefined', '-fno-omit-frame-pointer'];

/**
 * @param {{ code: string, stdin: string, args: string[], files?: { name: string, code: string }[], sanitize?: boolean }} req
 * With `files`, every .c file is compiled and linked together (`code` is ignored); headers are found next to them.
 */
export async function runLocal({ code, stdin, args, files, sanitize }) {
  const dir = await mkdtemp(path.join(tmpdir(), 'clearn-'));
  try {
    const sources = files ?? [{ name: 'main.c', code }];
    for (const f of sources) await writeFile(path.join(dir, f.name), f.code);
    const cfiles = sources.map(f => f.name).filter(n => n.endsWith('.c'));
    if (!cfiles.length) return { stage: 'compile', ok: false, diagnostics: 'There is no .c file to compile.', ms: 0, runner: 'local' };
    const t0 = Date.now();
    const compile = await exec('gcc', [...GCC_FLAGS, ...(sanitize ? SANITIZE_FLAGS : []), ...cfiles, '-o', 'prog', '-lm'], { cwd: dir, timeoutMs: LIMITS.compileMs });
    if (compile.spawnError) return { stage: 'error', message: `The compiler is unavailable on this server (${compile.spawnError}).`, runner: 'local' };
    if (compile.code !== 0) {
      return { stage: 'compile', ok: false, diagnostics: compile.timedOut ? 'Compilation took too long and was stopped.' : (compile.stderr || 'Compilation failed'), ms: Date.now() - t0, runner: 'local' };
    }
    const t1 = Date.now();
    // In the Docker runner (RUNNER_SANDBOX=1) the program also gets hard resource limits.
    const sandbox = process.env.RUNNER_SANDBOX === '1'
      ? ['prlimit', ['--as=268435456', '--cpu=10', '--fsize=1048576', '--nproc=64', '--', './prog', ...args]]
      : ['./prog', args];
    const run = await exec(sandbox[0], sandbox[1], { cwd: dir, input: stdin, timeoutMs: LIMITS.runMs });
    const signal = run.timedOut ? null : run.signal;
    return {
      stage: 'run', ok: true, runner: 'local',
      warnings: compile.stderr,
      stdout: run.stdout, stderr: run.stderr,
      exitCode: signal ? 128 + (SIGNALS[signal] ?? 0) : run.code, signal, timedOut: run.timedOut, truncated: run.truncated,
      ms: Date.now() - t1,
    };
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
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
  if (Array.isArray(body.files)) {
    const files = body.files.filter((f) => f && typeof f.name === 'string' && typeof f.code === 'string').map((f) => ({ name: f.name, code: f.code }));
    if (!files.length || files.length > 8) return { error: 'Send 1 to 8 files', status: 400 };
    if (files.some((f) => !FILE_NAME.test(f.name))) return { error: 'File names: letters, digits, _ . - ending in .c or .h', status: 400 };
    if (new Set(files.map((f) => f.name)).size !== files.length) return { error: 'Two files have the same name', status: 400 };
    if (files.reduce((n, f) => n + f.code.length, 0) > LIMITS.maxCode) return { error: 'Code is too large (limit 64 KB)', status: 413 };
    if (stdin.length > LIMITS.maxCode) return { error: 'Input is too large (limit 64 KB)', status: 413 };
    return { req: { code: '', stdin, args, files, sanitize } };
  }
  if (!code.trim()) return { error: 'No code to run', status: 400 };
  if (code.length > LIMITS.maxCode) return { error: 'Code is too large (limit 64 KB)', status: 413 };
  if (stdin.length > LIMITS.maxCode) return { error: 'Input is too large (limit 64 KB)', status: 413 };
  return { req: { code, stdin, args, ...(sanitize ? { sanitize } : {}) } };
}

const FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,40}\.[ch]$/;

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
  const dir = await mkdtemp(path.join(tmpdir(), 'clearn-trace-'));
  try {
    await writeFile(path.join(dir, 'prog.c'), code);
    await writeFile(path.join(dir, 'in.txt'), stdin);
    // stdout unbuffered, so "output so far" is exact at every step
    await writeFile(path.join(dir, 'unbuf.c'), '#include <stdio.h>\n__attribute__((constructor)) static void trace_unbuffered_(void) { setvbuf(stdout, NULL, _IONBF, 0); }\n');
    const u = await exec('gcc', ['-std=c17', '-g', '-O0', '-c', 'unbuf.c', '-o', 'unbuf.o'], { cwd: dir, timeoutMs: LIMITS.compileMs });
    if (u.spawnError) return { stage: 'error', message: `The compiler is unavailable on this server (${u.spawnError}).` };
    const c = await exec('gcc', [...GCC_FLAGS, '-g', 'prog.c', 'unbuf.o', '-o', 'prog', '-lm'], { cwd: dir, timeoutMs: LIMITS.compileMs });
    if (c.code !== 0) return { stage: 'compile', ok: false, diagnostics: c.stderr || 'Compilation failed', ms: 0, runner: 'local' };
    const env = { PATH: '/usr/bin:/bin', HOME: tmpdir(), SHELL: '/bin/sh', LANG: 'C', TRACE_SRC: 'prog.c', TRACE_IN: 'in.txt', TRACE_OUT: 'out.txt', TRACE_JSON: 't.json', TRACE_MAX: String(TRACE_LIMITS.maxSteps), ...(addrs ? { TRACE_ADDR: '1' } : {}) };
    const g = await new Promise((resolve) => {
      let err = '';
      const child = spawn('gdb', ['-batch', '-nx', '-x', GDBTRACE, '--args', './prog', ...args], { cwd: dir, env, stdio: ['ignore', 'ignore', 'pipe'] });
      const timer = setTimeout(() => child.kill('SIGKILL'), TRACE_LIMITS.ms);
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
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
