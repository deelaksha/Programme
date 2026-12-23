import { gdbSession } from '@/lib/runner';
import { parseRequest } from '@/lib/runner/local.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** POST { code, stdin, args, commands } → the transcript of a real gdb session on that program. */
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ stage: 'error', message: 'Invalid request' }, { status: 400 }); }
  const parsed = parseRequest(body);
  if (!parsed.req || parsed.req.files || !parsed.req.commands?.length) return Response.json({ stage: 'error', message: parsed.error ?? 'Send one file and at least one gdb command' }, { status: parsed.status ?? 400 });
  try {
    return Response.json(await gdbSession({ ...parsed.req, commands: parsed.req.commands }), { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ stage: 'error', message: 'Something went wrong while running gdb.' }, { status: 500 });
  }
}
