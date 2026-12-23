import { trace } from '@/lib/runner';
import { parseRequest } from '@/lib/runner/local.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** POST { code, stdin, args, addrs? } → a live gdb recording of that exact program, or why there is none. */
export async function POST(req: Request) {
  let body: { addrs?: unknown } & Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ stage: 'error', message: 'Invalid request' }, { status: 400 }); }
  const parsed = parseRequest(body);
  if (!parsed.req || parsed.req.files) return Response.json({ stage: 'error', message: parsed.error ?? 'Step-by-step works on one file' }, { status: parsed.status ?? 400 });
  try {
    return Response.json(await trace({ ...parsed.req, addrs: body.addrs === true }), { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ stage: 'error', message: 'Something went wrong while recording your program.' }, { status: 500 });
  }
}
