import { GCC_FLAGS, gdbLocal, runLocal, traceLocal } from './local.mjs';
import type { GdbResult, RunRequest, RunResult, RunnerInfo, RunnerName, TraceResult } from './types';

/*
 * Which runner executes code:
 *   RUNNER_URL set        → 'remote': your self-hosted Docker runner (runner/), POST {RUNNER_URL}/run
 *   RUNNER=local|godbolt  → force one
 *   otherwise             → 'godbolt' on Vercel (no gcc there), 'local' everywhere else
 */
export function selectRunner(): RunnerName {
  if (process.env.RUNNER_URL) return 'remote';
  const forced = process.env.RUNNER;
  if (forced === 'local' || forced === 'godbolt') return forced;
  return process.env.VERCEL ? 'godbolt' : 'local';
}

export function runnerInfo(): RunnerInfo {
  const r = selectRunner();
  // Step-by-step (gdb), multi-file builds and sanitizers need the site's own gcc: Compiler Explorer runs one file only.
  if (r === 'godbolt') return { runner: r, label: 'Compiler Explorer (godbolt.org)', thirdParty: true, url: 'https://godbolt.org/', can: { trace: false, files: false, sanitize: false, gdb: false, workspace: false } };
  const all = { trace: true, files: true, sanitize: true, gdb: true, workspace: true };
  if (r === 'remote') return { runner: r, label: 'this site’s own runner', thirdParty: false, can: all };
  return { runner: r, label: 'gcc on this machine', thirdParty: false, can: all };
}

/** Overall budget for one request, below the platform's function limit (maxDuration in the route). */
const DEADLINE_MS = 50_000;

export async function run(req: RunRequest): Promise<RunResult> {
  const r = selectRunner();
  if (r === 'local') return runLocal(req);
  if (r === 'remote') return runRemote(req);
  if (req.files || req.sanitize || req.dataFiles) return { stage: 'error', message: 'Multi-file programs and sanitizers need the site’s own runner; this deployment compiles with Compiler Explorer, one file at a time.', runner: r };
  return runGodbolt(req);
}

/** A gdb session with the learner's commands (local gcc or the self-hosted runner only). */
export async function gdbSession(req: RunRequest & { commands: string[] }): Promise<GdbResult> {
  const r = selectRunner();
  if (r === 'local') return gdbLocal(req);
  if (r === 'godbolt') return { stage: 'error', message: 'A gdb session needs the site’s own runner; this deployment compiles with Compiler Explorer, which has no debugger. The recorded gdb sessions in the Debugging lesson still show real output.' };
  try {
    const res = await fetch(process.env.RUNNER_URL!.replace(/\/+$/, '') + '/gdb', {
      method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.RUNNER_TOKEN ? { authorization: `Bearer ${process.env.RUNNER_TOKEN}` } : {}) },
      body: JSON.stringify(req), signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (!res.ok) return { stage: 'error', message: `The runner answered with HTTP ${res.status}.` };
    return await res.json() as GdbResult;
  } catch {
    return { stage: 'error', message: 'The runner did not answer in time. Please try again.' };
  }
}

/** A live gdb recording of the program (local gcc or the self-hosted runner only). */
export async function trace(req: RunRequest & { addrs?: boolean }): Promise<TraceResult> {
  const r = selectRunner();
  if (r === 'local') return traceLocal(req);
  if (r === 'godbolt') return { stage: 'error', message: 'Step-by-step recording needs a debugger, which this deployment does not have (it compiles with Compiler Explorer). Run the site with its own runner (see runner/Dockerfile) to step through your own code; the recorded traces in the lessons still work.' };
  try {
    const res = await fetch(process.env.RUNNER_URL!.replace(/\/+$/, '') + '/trace', {
      method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.RUNNER_TOKEN ? { authorization: `Bearer ${process.env.RUNNER_TOKEN}` } : {}) },
      body: JSON.stringify(req), signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (!res.ok) return { stage: 'error', message: `The runner answered with HTTP ${res.status}.` };
    return await res.json() as TraceResult;
  } catch {
    return { stage: 'error', message: 'The runner did not answer in time. Please try again.' };
  }
}

async function runRemote(req: RunRequest): Promise<RunResult> {
  const url = process.env.RUNNER_URL!.replace(/\/+$/, '') + '/run';
  try {
    const res = await fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.RUNNER_TOKEN ? { authorization: `Bearer ${process.env.RUNNER_TOKEN}` } : {}) },
      body: JSON.stringify(req), signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (!res.ok) return { stage: 'error', message: `The runner answered with HTTP ${res.status}. Please try again.`, runner: 'remote' };
    return { ...(await res.json()), runner: 'remote' } as RunResult;
  } catch (e) {
    return { stage: 'error', message: timeoutOr(e, 'The runner did not answer in time. Please try again.', 'The code runner is unreachable right now. Please try again in a moment.'), runner: 'remote' };
  }
}

/* ───────── Compiler Explorer ───────── */

const GODBOLT = 'https://godbolt.org/api/compiler/' + (process.env.GODBOLT_COMPILER ?? 'cg132') + '/compile';
// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;]*[A-Za-z]/g;
const SIG_LINE = /^Program terminated with signal:? (SIG[A-Z]+)/;

type GbLine = { text: string };
type GbResult = {
  code: number; didExecute: boolean; timedOut: boolean; truncated?: boolean; execTime?: number | string;
  stdout: GbLine[]; stderr: GbLine[];
  buildResult?: { code: number; stderr: GbLine[]; stdout: GbLine[]; timedOut?: boolean };
};

const text = (ls: GbLine[] = []) => ls.map(l => l.text.replace(ANSI, '')).join('\n');
const lines = (ls: GbLine[] = []) => (ls.length ? ls.map(l => l.text).join('\n') + '\n' : '');
/** Compiler Explorer names the file <source>; the editor expects main.c (for line markers). */
const diag = (ls?: GbLine[]) => text(ls).replace(/<source>/g, 'main.c');

async function runGodbolt({ code, stdin, args }: RunRequest): Promise<RunResult> {
  const t0 = Date.now();
  let d: GbResult;
  try {
    const res = await fetch(GODBOLT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        source: code, lang: 'c', allowStoreCodeDebug: false,
        options: {
          userArguments: [...GCC_FLAGS, '-lm'].join(' '),
          executeParameters: { args, stdin },
          compilerOptions: { executorRequest: true },
          filters: { execute: true }, tools: [], libraries: [],
        },
      }),
      signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (res.status === 429) return { stage: 'error', message: 'The code runner (Compiler Explorer) is busy right now. Wait a few seconds and press Run again.', runner: 'godbolt' };
    if (!res.ok) return { stage: 'error', message: `The code runner (Compiler Explorer) answered with HTTP ${res.status}. Please try again.`, runner: 'godbolt' };
    d = await res.json();
  } catch (e) {
    return { stage: 'error', message: timeoutOr(e, 'The code runner (Compiler Explorer) did not answer in time. Please try again.', 'The code runner (Compiler Explorer) is unreachable right now. Please try again in a moment.'), runner: 'godbolt' };
  }

  const build = d.buildResult;
  if (build && build.code !== 0) {
    return { stage: 'compile', ok: false, diagnostics: build.timedOut ? 'Compilation took too long and was stopped.' : diag(build.stderr) || 'Compilation failed', ms: Date.now() - t0, runner: 'godbolt' };
  }
  if (!d.didExecute) return { stage: 'error', message: 'The program was compiled but could not be run. Please try again.', runner: 'godbolt' };

  // Compiler Explorer appends its own status lines to stderr; turn them into fields.
  let signal: string | null = null;
  const errLines = (d.stderr ?? []).filter(l => {
    const t = l.text.replace(ANSI, '');
    const m = SIG_LINE.exec(t);
    if (m) { if (!d.timedOut) signal = m[1]; return false; }
    return !(d.timedOut && (/^Killed - execution timed out/.test(t) || t === ''));
  });
  const ms = typeof d.execTime === 'number' ? d.execTime : Number(d.execTime) || Date.now() - t0;
  return {
    stage: 'run', ok: true, runner: 'godbolt',
    warnings: diag(build?.stderr),
    stdout: lines(d.stdout), stderr: lines(errLines),
    exitCode: d.timedOut ? null : d.code, signal, timedOut: !!d.timedOut, truncated: !!d.truncated, ms,
  };
}

function timeoutOr(e: unknown, timeout: string, other: string) {
  return e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError') ? timeout : other;
}
