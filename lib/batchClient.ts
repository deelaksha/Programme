'use client';

import type { BatchEvent, RunResult } from './runner/types';

/**
 * Runs one program against several inputs through POST /api/batch (compile once, run each input),
 * calling onEvent as each result streams in. Never throws: network problems end in a `done` event whose result is an
 * infrastructure error, so the caller can tell "the runner failed" from "the code is wrong".
 */
export async function streamBatch(code: string, inputs: { stdin: string; args: string[] }[], onEvent: (e: BatchEvent) => void, signal: AbortSignal): Promise<void> {
  const fail = (message: string, extra: Partial<Extract<RunResult, { stage: 'error' }>> = {}) => onEvent({ type: 'done', result: { stage: 'error', message, infra: true, ...extra } });
  let res: Response;
  try {
    res = await fetch('/api/batch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, inputs }), signal });
  } catch {
    return signal.aborted ? fail('Cancelled.', { cancelled: true, infra: false }) : fail('Could not reach the code runner. Check your connection and try again.');
  }
  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null) as { message?: string } | null;
    return fail(body?.message ? `The code runner refused the request: ${body.message}` : `The code runner answered with HTTP ${res.status}. Please try again.`);
  }
  const reader = res.body.getReader(), dec = new TextDecoder();
  let buf = '', finished = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line) continue;
        const e = JSON.parse(line) as BatchEvent;
        if (e.type === 'done') finished = true;
        onEvent(e);
      }
    }
  } catch {
    if (!finished) return signal.aborted ? fail('Cancelled.', { cancelled: true, infra: false }) : fail('The connection to the code runner was lost before every test finished.');
  }
  if (!finished) fail(signal.aborted ? 'Cancelled.' : 'The code runner stopped answering before every test finished.', signal.aborted ? { cancelled: true, infra: false } : {});
}
