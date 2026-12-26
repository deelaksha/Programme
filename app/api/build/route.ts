import { buildLab } from '@/lib/runner';
import { parseBuildLabRequest } from '@/lib/runner/local.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** POST { files: { main.c, math_utils.c, math_utils.h }, linkUtils } → every build stage with the real tool output. */
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ stage: 'error', message: 'Invalid request' }, { status: 400 }); }
  const parsed = parseBuildLabRequest(body);
  if (!parsed.req) return Response.json({ stage: 'error', message: parsed.error }, { status: 400 });
  try {
    return Response.json(await buildLab(parsed.req), { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ stage: 'error', message: 'Something went wrong while building.', infra: true }, { status: 500 });
  }
}
