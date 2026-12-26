// Self-hosted code runner: the same compile-and-run code the site uses in development,
// behind a small HTTP API. Point the site at it with RUNNER_URL=https://your-runner.example (see runner/README.md).
//   POST /run           { code, stdin, args, files?, sanitize?, dataFiles? } → same JSON as the site's /api/run
//   POST /batch         { code, inputs: [{ stdin, args }] } → newline-delimited JSON events (compile once, run each input)
//   POST /trace         { code, stdin, args, addrs? } → a live gdb recording (same JSON as the site's /api/trace)
//   POST /gdb           { code, stdin, args, commands } → a gdb session transcript (same JSON as the site's /api/gdb)
//   POST /build         { files: { main.c, math_utils.c, math_utils.h }, linkUtils } → the compile-and-link lab's stages
//   GET  /health        → { ok, active } (liveness: no tools run)
//   GET  /capabilities  → { gcc, gdb, sanitize, trace } as measured by running the tools
// Every POST needs `Authorization: Bearer $RUNNER_TOKEN` when RUNNER_TOKEN is set (it should be, in production).
import http from 'node:http';
import { LIMITS, buildLabLocal, gdbLocal, parseBuildLabRequest, parseRequest, probeCapabilities, runBatchLocal, runLocal, traceLocal } from '../lib/runner/local.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const TOKEN = process.env.RUNNER_TOKEN ?? '';
const MAX_PARALLEL = Number(process.env.RUNNER_PARALLEL ?? 4);
const MAX_BODY = LIMITS.maxCode * 3;
let active = 0;

const send = (res, status, body) => {
  if (res.headersSent) return;
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, active, max: MAX_PARALLEL });
  if (req.method === 'GET' && req.url === '/capabilities') {
    if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { stage: 'error', message: 'Unauthorized' });
    return probeCapabilities().then((c) => send(res, 200, c), () => send(res, 500, { gcc: null, gdb: null, sanitize: false, trace: false }));
  }
  const route = req.url;
  if (req.method !== 'POST' || !['/run', '/batch', '/trace', '/gdb', '/build'].includes(route)) return send(res, 404, { stage: 'error', message: 'Not found' });
  if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { stage: 'error', message: 'Unauthorized' });
  if (active >= MAX_PARALLEL) return send(res, 429, { stage: 'error', message: 'The runner is busy. Please try again.', infra: true });

  let raw = '', tooBig = false;
  req.on('data', (c) => { raw += c; if (raw.length > MAX_BODY && !tooBig) { tooBig = true; send(res, 413, { stage: 'error', message: 'Request too large' }); req.destroy(); } });
  req.on('end', async () => {
    if (tooBig) return;
    let body;
    try { body = JSON.parse(raw); } catch { return send(res, 400, { stage: 'error', message: 'Invalid JSON' }); }
    if (route === '/build') {
      const b = parseBuildLabRequest(body);
      if (!b.req) return send(res, 400, { stage: 'error', message: b.error });
      active++;
      try { return send(res, 200, await buildLabLocal(b.req)); }
      catch { return send(res, 500, { stage: 'error', message: 'Internal runner error', infra: true }); }
      finally { active--; }
    }
    const parsed = parseRequest(body);
    if (!parsed.req) return send(res, parsed.status, { stage: 'error', message: parsed.error });
    // A client that goes away (Stop pressed, request timed out) stops the work.
    const ctrl = new AbortController();
    res.on('close', () => { if (!res.writableFinished) ctrl.abort(); });
    active++;
    try {
      if (route === '/batch') {
        if (!parsed.req.inputs) return send(res, 400, { stage: 'error', message: 'Send inputs: [{ stdin, args }]' });
        res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' });
        const emit = (e) => { if (!res.writableEnded) res.write(JSON.stringify(e) + '\n'); };
        const r = await runBatchLocal(parsed.req, emit, ctrl.signal);
        emit({ type: 'done', ...(r.stage === 'batch' ? {} : { result: { ...r, runner: 'remote' } }) });
        res.end();
      } else if (route === '/trace') send(res, 200, await traceLocal({ ...parsed.req, addrs: body.addrs === true }));
      else if (route === '/gdb') send(res, 200, await gdbLocal({ ...parsed.req, commands: parsed.req.commands ?? [] }));
      else send(res, 200, await runLocal(parsed.req, ctrl.signal));
    } catch {
      if (res.headersSent) res.end(); else send(res, 500, { stage: 'error', message: 'Internal runner error', infra: true });
    } finally { active--; }
  });
});
server.requestTimeout = 70_000;
server.listen(PORT, () => console.log(`C runner listening on :${PORT} (sandbox=${process.env.RUNNER_SANDBOX === '1'}, uid base=${process.env.RUNNER_UID_BASE ?? 'none'})`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => process.exit(0)));
