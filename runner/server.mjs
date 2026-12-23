// Self-hosted code runner: the same compile-and-run code the site uses in development,
// behind a tiny HTTP API. Point the site at it with RUNNER_URL=https://your-runner.example.
//   POST /run     { code, stdin, args, files?, sanitize? } → same JSON as the site's /api/run
//   POST /trace   { code, stdin, args, addrs? } → a live gdb recording (same JSON as the site's /api/trace)
//   POST /gdb     { code, stdin, args, commands } → a gdb session transcript (same JSON as the site's /api/gdb)
//   GET  /health  → { ok: true }
import http from 'node:http';
import { LIMITS, gdbLocal, parseRequest, runLocal, traceLocal } from '../lib/runner/local.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const TOKEN = process.env.RUNNER_TOKEN ?? '';
const MAX_PARALLEL = Number(process.env.RUNNER_PARALLEL ?? 4);
let active = 0;

const send = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, active });
  if (req.method !== 'POST' || (req.url !== '/run' && req.url !== '/trace' && req.url !== '/gdb')) return send(res, 404, { stage: 'error', message: 'Not found' });
  if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { stage: 'error', message: 'Unauthorized' });
  if (active >= MAX_PARALLEL) return send(res, 429, { stage: 'error', message: 'The runner is busy. Please try again.' });

  let raw = '';
  req.on('data', (c) => { raw += c; if (raw.length > LIMITS.maxCode * 3) req.destroy(); });
  req.on('end', async () => {
    let body;
    try { body = JSON.parse(raw); } catch { return send(res, 400, { stage: 'error', message: 'Invalid JSON' }); }
    const parsed = parseRequest(body);
    if (!parsed.req) return send(res, parsed.status, { stage: 'error', message: parsed.error });
    active++;
    try { send(res, 200, req.url === '/trace' ? await traceLocal({ ...parsed.req, addrs: body.addrs === true }) : req.url === '/gdb' ? await gdbLocal({ ...parsed.req, commands: parsed.req.commands ?? [] }) : await runLocal(parsed.req)); }
    catch { send(res, 500, { stage: 'error', message: 'Internal runner error' }); }
    finally { active--; }
  });
}).listen(PORT, () => console.log(`C runner listening on :${PORT}`));
