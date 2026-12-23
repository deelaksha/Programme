import { run, runnerInfo } from '@/lib/runner';
import { parseRequest } from '@/lib/runner/local.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** Seconds Vercel lets this function run. Compiler Explorer can take ~21 s to report a crash. */
export const maxDuration = 60;

/** Which runner executes code, so the editor can tell learners where their code goes. */
export async function GET() {
  return Response.json(await runnerInfo(), { headers: { 'cache-control': 'no-store' } });
}

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ stage: 'error', message: 'Invalid request' }, { status: 400 }); }
  const parsed = parseRequest(body);
  if (!parsed.req) return Response.json({ stage: 'error', message: parsed.error }, { status: parsed.status });
  try {
    return Response.json(await run(parsed.req), { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ stage: 'error', message: 'Something went wrong while running your code. Please try again.' }, { status: 500 });
  }
}
