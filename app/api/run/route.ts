import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CODE = 64 * 1024;
const MAX_OUT = 64 * 1024;

type Proc = { stdout: string; stderr: string; code: number | null; signal: string | null; timedOut: boolean; truncated: boolean };

function exec(cmd: string, args: string[], opts: { cwd: string; input?: string; timeoutMs: number }): Promise<Proc> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', timedOut = false, truncated = false;
    const take = (cur: string, chunk: Buffer) => {
      if (cur.length >= MAX_OUT) { truncated = true; child.kill('SIGKILL'); return cur; }
      return cur + chunk.toString('utf8');
    };
    child.stdout.on('data', (c: Buffer) => { stdout = take(stdout, c); });
    child.stderr.on('data', (c: Buffer) => { stderr = take(stderr, c); });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, opts.timeoutMs);
    child.on('close', (code, signal) => { clearTimeout(timer); resolve({ stdout: stdout.slice(0, MAX_OUT), stderr: stderr.slice(0, MAX_OUT), code, signal, timedOut, truncated }); });
    child.stdin.on('error', () => {});
    child.stdin.end(opts.input ?? '');
  });
}

export async function POST(req: Request) {
  let body: { code?: unknown; stdin?: unknown; args?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const code = typeof body.code === 'string' ? body.code : '';
  const stdin = typeof body.stdin === 'string' ? body.stdin : '';
  // Command-line arguments: whitespace-separated words, like a simple shell (no quoting).
  const args = typeof body.args === 'string' ? body.args.split(/\s+/).filter(Boolean).slice(0, 32) : [];
  if (!code.trim()) return Response.json({ error: 'No code to run' }, { status: 400 });
  if (code.length > MAX_CODE) return Response.json({ error: 'Code is too large' }, { status: 413 });

  const dir = await mkdtemp(path.join(tmpdir(), 'clearn-'));
  try {
    await writeFile(path.join(dir, 'main.c'), code);
    const t0 = Date.now();
    const compile = await exec('gcc', ['-std=c17', '-Wall', '-Wextra', '-O0', '-fdiagnostics-color=never', 'main.c', '-o', 'prog', '-lm'], { cwd: dir, timeoutMs: 15000 });
    if (compile.code !== 0) {
      return Response.json({ stage: 'compile', ok: false, diagnostics: compile.stderr || 'Compilation failed', ms: Date.now() - t0 });
    }
    const t1 = Date.now();
    const run = await exec('./prog', args, { cwd: dir, input: stdin, timeoutMs: 5000 });
    return Response.json({
      stage: 'run', ok: true,
      warnings: compile.stderr,
      stdout: run.stdout, stderr: run.stderr,
      exitCode: run.code, signal: run.timedOut ? null : run.signal, timedOut: run.timedOut, truncated: run.truncated,
      ms: Date.now() - t1,
    });
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
