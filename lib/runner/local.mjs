// Compiles and runs one C program with the gcc installed on this machine.
// Plain ESM JavaScript so the same code serves the Next.js API route (development)
// and the standalone Docker runner (runner/server.mjs).
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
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

/** @param {{ code: string, stdin: string, args: string[] }} req */
export async function runLocal({ code, stdin, args }) {
  const dir = await mkdtemp(path.join(tmpdir(), 'clearn-'));
  try {
    await writeFile(path.join(dir, 'main.c'), code);
    const t0 = Date.now();
    const compile = await exec('gcc', [...GCC_FLAGS, 'main.c', '-o', 'prog', '-lm'], { cwd: dir, timeoutMs: LIMITS.compileMs });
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
  if (!code.trim()) return { error: 'No code to run', status: 400 };
  if (code.length > LIMITS.maxCode) return { error: 'Code is too large (limit 64 KB)', status: 413 };
  if (stdin.length > LIMITS.maxCode) return { error: 'Input is too large (limit 64 KB)', status: 413 };
  return { req: { code, stdin, args } };
}
