import { runBatch } from '@/lib/runner';
import { parseRequest } from '@/lib/runner/local.mjs';
import type { BatchEvent } from '@/lib/runner/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST { code, inputs: [{ stdin, args }] } → newline-delimited JSON events (lib/runner/types.ts BatchEvent):
 * compiled once, then one result per input as it finishes, then done. Closing the request stops the run.
 */
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ stage: 'error', message: 'Invalid request' }, { status: 400 }); }
  const parsed = parseRequest(body);
  if (!parsed.req) return Response.json({ stage: 'error', message: parsed.error }, { status: parsed.status });
  const { inputs } = parsed.req;
  if (!inputs) return Response.json({ stage: 'error', message: 'Send inputs: [{ stdin, args }]' }, { status: 400 });
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const emit = (e: BatchEvent) => { try { ctrl.enqueue(enc.encode(JSON.stringify(e) + '\n')); } catch { /* client gone */ } };
      try { await runBatch({ ...parsed.req, inputs }, emit, req.signal); }
      catch { emit({ type: 'done', result: { stage: 'error', message: 'Something went wrong while running the tests. Please try again.', infra: true } }); }
      try { ctrl.close(); } catch { /* already closed */ }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
