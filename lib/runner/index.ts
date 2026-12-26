import { buildLabLocal, GCC_FLAGS, gdbLocal, probeCapabilities, runBatchLocal, runLocal, traceLocal, type BuildLabResult } from './local.mjs';
import type { BatchEvent, GdbResult, RunRequest, RunResult, RunnerInfo, RunnerName, TraceResult } from './types';

/*
 * Which runner executes code:
 *   RUNNER_URL set        → 'remote': your self-hosted Docker runner (runner/), POST {RUNNER_URL}/run
 *   RUNNER=local|godbolt  → force one
 *   otherwise             → 'godbolt' on Vercel (no gcc there), 'local' everywhere else
 * What each can do is checked, not assumed: the local tools are probed once, the remote runner answers
 * GET /capabilities (cached for a minute), and Compiler Explorer runs single-file programs only.
 */
export function selectRunner(): RunnerName {
  if (process.env.RUNNER_URL) return 'remote';
  const forced = process.env.RUNNER;
  if (forced === 'local' || forced === 'godbolt') return forced;
  return process.env.VERCEL ? 'godbolt' : 'local';
}

const NONE = { trace: false, files: false, sanitize: false, gdb: false, workspace: false };
const remoteUrl = (p: string) => process.env.RUNNER_URL!.replace(/\/+$/, '') + p;
const authHeaders = (): Record<string, string> => (process.env.RUNNER_TOKEN ? { authorization: `Bearer ${process.env.RUNNER_TOKEN}` } : {});

type Caps = { gcc: string | null; gdb: string | null; sanitize: boolean; trace: boolean };
let remoteCaps: { at: number; caps: Caps | null } | null = null;
async function remoteCapabilities(): Promise<Caps | null> {
  if (remoteCaps && Date.now() - remoteCaps.at < 60_000) return remoteCaps.caps;
  let caps: Caps | null = null;
  try {
    const res = await fetch(remoteUrl('/capabilities'), { headers: authHeaders(), signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (res.ok) caps = await res.json() as Caps;
  } catch { /* unreachable */ }
  remoteCaps = { at: Date.now(), caps };
  return caps;
}

const fromCaps = (c: Caps | null) => (c?.gcc
  ? { trace: c.trace, files: true, sanitize: c.sanitize, gdb: !!c.gdb, workspace: true }
  : NONE);

export async function runnerInfo(): Promise<RunnerInfo> {
  const r = selectRunner();
  if (r === 'godbolt') return {
    runner: r, label: 'Compiler Explorer (godbolt.org)', thirdParty: true, url: 'https://godbolt.org/', can: NONE, batch: false, reachable: true,
    // Step-by-step (gdb), multi-file builds and sanitizers need the site's own gcc: Compiler Explorer runs one file only.
    note: 'This deployment compiles with Compiler Explorer, which runs one file at a time and has no debugger. Step-by-step recording, memory view, multi-file builds, the file workspace and gdb need the site’s own runner (runner/README.md).',
  };
  if (r === 'remote') {
    const caps = await remoteCapabilities();
    return { runner: r, label: 'this site’s own runner', thirdParty: false, can: fromCaps(caps), batch: !!caps?.gcc, reachable: !!caps,
      ...(caps ? (caps.gdb ? {} : { note: 'The runner has no gdb, so step-by-step and debugging are off.' }) : { note: 'The site’s runner is not answering right now; running code may fail until it is back.' }) };
  }
  const caps = await probeCapabilities();
  return { runner: r, label: 'gcc on this machine', thirdParty: false, can: fromCaps(caps), batch: !!caps.gcc, reachable: !!caps.gcc,
    ...(caps.gcc ? (caps.gdb ? {} : { note: 'gdb is not installed here, so step-by-step and debugging are off.' }) : { note: 'gcc is not installed on this machine.' }) };
}

/** Overall budget for one request, below the platform's function limit (maxDuration in the route). */
const DEADLINE_MS = 50_000;

export async function run(req: RunRequest): Promise<RunResult> {
  const r = selectRunner();
  if (r === 'local') return runLocal(req);
  if (r === 'remote') return runRemote(req);
  if (req.files || req.sanitize || req.dataFiles) return { stage: 'error', message: 'Multi-file programs, sanitizers and the file workspace need the site’s own runner; this deployment compiles with Compiler Explorer, one file at a time.', runner: r, infra: true };
  return runGodbolt(req);
}

/**
 * Exercise checks: compile once, run every input, reporting each result as it finishes.
 * Local and remote runners compile once. Compiler Explorer has no "run again" call, so there each input is a
 * separate compile-and-run, still made by the server in one request (the learner sees the same progress).
 */
export async function runBatch(req: RunRequest & { inputs: { stdin: string; args: string[] }[] }, emit: (e: BatchEvent) => void, signal: AbortSignal): Promise<void> {
  const r = selectRunner();
  if (r === 'local') {
    const res = await runBatchLocal(req, emit, signal);
    emit({ type: 'done', ...(res.stage === 'batch' ? {} : { result: res }) });
    return;
  }
  if (r === 'remote') return batchRemote(req, emit, signal);
  for (const [index, input] of req.inputs.entries()) {
    if (signal.aborted) return emit({ type: 'done', result: { stage: 'error', message: 'Cancelled.', cancelled: true } });
    const res = await runGodbolt({ ...req, stdin: input.stdin, args: input.args });
    if (res.stage === 'compile') return emit({ type: 'done', result: res });
    if (index === 0 && res.stage === 'run') emit({ type: 'compiled', warnings: res.warnings });
    emit({ type: 'result', index, result: res });
    if (res.stage === 'error') return emit({ type: 'done', result: res });
  }
  emit({ type: 'done' });
}

async function batchRemote(req: RunRequest, emit: (e: BatchEvent) => void, signal: AbortSignal) {
  // Stop when the learner cancels or the deadline passes (AbortSignal.any is not in Node 18).
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), DEADLINE_MS);
  signal.addEventListener('abort', () => ctrl.abort(), { once: true });
  try { await batchRemoteWith(req, emit, signal, ctrl.signal); } finally { clearTimeout(timer); }
}

async function batchRemoteWith(req: RunRequest, emit: (e: BatchEvent) => void, signal: AbortSignal, both: AbortSignal) {
  let res: Response;
  try {
    res = await fetch(remoteUrl('/batch'), {
      method: 'POST', headers: { 'content-type': 'application/json', ...authHeaders() },
      body: JSON.stringify(req), signal: both, cache: 'no-store',
    });
  } catch (e) {
    return emit({ type: 'done', result: { stage: 'error', runner: 'remote', infra: !signal.aborted, cancelled: signal.aborted, message: signal.aborted ? 'Cancelled.' : timeoutOr(e, 'The runner did not answer in time. Please try again.', 'The code runner is unreachable right now. Please try again in a moment.') } });
  }
  if (!res.ok || !res.body) return emit({ type: 'done', result: { stage: 'error', runner: 'remote', infra: true, message: res.status === 429 ? 'The runner is busy. Wait a few seconds and check again.' : `The runner answered with HTTP ${res.status}. Please try again.` } });
  // The runner streams the same events, one JSON object per line: pass them through as they arrive.
  let sawDone = false;
  try {
    for await (const ev of ndjson(res.body)) { emit(ev as BatchEvent); if ((ev as BatchEvent).type === 'done') sawDone = true; }
  } catch { /* connection dropped */ }
  if (!sawDone) emit({ type: 'done', result: { stage: 'error', runner: 'remote', infra: !signal.aborted, cancelled: signal.aborted, message: signal.aborted ? 'Cancelled.' : 'The connection to the runner was lost before every test finished.' } });
}

/** Parses a stream of newline-delimited JSON. */
export async function* ndjson(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader(), dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
      if (line) yield JSON.parse(line) as unknown;
    }
  }
  if (buf.trim()) yield JSON.parse(buf) as unknown;
}

/** A gdb session with the learner's commands (local gcc or the self-hosted runner only). */
export async function gdbSession(req: RunRequest & { commands: string[] }): Promise<GdbResult> {
  const r = selectRunner();
  if (r === 'local') return gdbLocal(req);
  if (r === 'godbolt') return { stage: 'error', message: 'A gdb session needs the site’s own runner; this deployment compiles with Compiler Explorer, which has no debugger. The recorded gdb sessions in the Debugging lesson still show real output.' };
  return postRemote<GdbResult>('/gdb', req);
}

/** A live gdb recording of the program (local gcc or the self-hosted runner only). */
export async function trace(req: RunRequest & { addrs?: boolean }): Promise<TraceResult> {
  const r = selectRunner();
  if (r === 'local') return traceLocal(req);
  if (r === 'godbolt') return { stage: 'error', message: 'Step-by-step recording needs a debugger, which this deployment does not have (it compiles with Compiler Explorer). Run the site with its own runner (runner/README.md) to step through your own code; the recorded traces in the lessons still work.' };
  return postRemote<TraceResult>('/trace', req);
}

/** The compile-and-link lab: preprocess, compile, assemble, inspect objects, link and run (local gcc or the self-hosted runner only). */
export async function buildLab(req: { files: Record<string, string>; linkUtils: boolean }): Promise<BuildLabResult> {
  const r = selectRunner();
  if (r === 'local') return buildLabLocal(req);
  if (r === 'godbolt') return { stage: 'error', unavailable: true, message: 'This deployment compiles with Compiler Explorer, which cannot run gcc -E, nm, readelf or objdump on your files. The lab shows real recorded output for each scenario instead; your own edits need the site’s own runner (runner/README.md).' };
  return postRemote<BuildLabResult>('/build', req);
}

async function postRemote<T>(p: string, req: unknown): Promise<T> {
  try {
    const res = await fetch(remoteUrl(p), {
      method: 'POST', headers: { 'content-type': 'application/json', ...authHeaders() },
      body: JSON.stringify(req), signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (!res.ok) return { stage: 'error', message: res.status === 429 ? 'The runner is busy. Wait a few seconds and try again.' : `The runner answered with HTTP ${res.status}.` } as T;
    return await res.json() as T;
  } catch (e) {
    return { stage: 'error', message: timeoutOr(e, 'The runner did not answer in time. Please try again.', 'The code runner is unreachable right now. Please try again in a moment.') } as T;
  }
}

async function runRemote(req: RunRequest): Promise<RunResult> {
  try {
    const res = await fetch(remoteUrl('/run'), {
      method: 'POST', headers: { 'content-type': 'application/json', ...authHeaders() },
      body: JSON.stringify(req), signal: AbortSignal.timeout(DEADLINE_MS), cache: 'no-store',
    });
    if (!res.ok) return { stage: 'error', message: res.status === 429 ? 'The runner is busy. Wait a few seconds and press Run again.' : `The runner answered with HTTP ${res.status}. Please try again.`, runner: 'remote', infra: true };
    return { ...(await res.json()), runner: 'remote' } as RunResult;
  } catch (e) {
    return { stage: 'error', message: timeoutOr(e, 'The runner did not answer in time. Please try again.', 'The code runner is unreachable right now. Please try again in a moment.'), runner: 'remote', infra: true };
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
    if (res.status === 429) return { stage: 'error', message: 'The code runner (Compiler Explorer) is busy right now. Wait a few seconds and press Run again.', runner: 'godbolt', infra: true };
    if (!res.ok) return { stage: 'error', message: `The code runner (Compiler Explorer) answered with HTTP ${res.status}. Please try again.`, runner: 'godbolt', infra: true };
    d = await res.json();
  } catch (e) {
    return { stage: 'error', message: timeoutOr(e, 'The code runner (Compiler Explorer) did not answer in time. Please try again.', 'The code runner (Compiler Explorer) is unreachable right now. Please try again in a moment.'), runner: 'godbolt', infra: true };
  }

  const build = d.buildResult;
  if (build && build.code !== 0) {
    return { stage: 'compile', ok: false, diagnostics: build.timedOut ? 'Compilation took too long and was stopped.' : diag(build.stderr) || 'Compilation failed', ms: Date.now() - t0, runner: 'godbolt' };
  }
  if (!d.didExecute) return { stage: 'error', message: 'The program was compiled but could not be run. Please try again.', runner: 'godbolt', infra: true };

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
