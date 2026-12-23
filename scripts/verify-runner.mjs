#!/usr/bin/env node
// Verifies a deployed C runner (runner/) end to end: health, capabilities, a run, a batch, a trace, a gdb session,
// and the isolation guarantees (no network, no server environment, limits, no harm to the server or other runs).
//   RUNNER_URL=http://127.0.0.1:8080 RUNNER_TOKEN=secret node scripts/verify-runner.mjs
// Exits 1 when any check fails. Prints one line per check.
const URL_ = (process.env.RUNNER_URL ?? 'http://127.0.0.1:8080').replace(/\/+$/, '');
const auth = process.env.RUNNER_TOKEN ? { authorization: `Bearer ${process.env.RUNNER_TOKEN}` } : {};
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); if (!ok) failed++; };
const post = async (p, body) => { const r = await fetch(URL_ + p, { method: 'POST', headers: { 'content-type': 'application/json', ...auth }, body: JSON.stringify(body) }); return { status: r.status, text: await r.text() }; };
const run = async (code, extra = {}) => JSON.parse((await post('/run', { code, stdin: '', args: [], ...extra })).text);
const C = (body, inc = '') => `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n${inc}\nint main(void) {\n${body}\n}\n`;

const h = await fetch(URL_ + '/health').then(r => r.json()).catch(() => null);
check('GET /health', h?.ok === true, JSON.stringify(h));
const caps = await fetch(URL_ + '/capabilities', { headers: auth }).then(r => r.json()).catch(() => null);
check('GET /capabilities: gcc, gdb, sanitizers, trace', !!(caps?.gcc && caps?.gdb && caps?.sanitize && caps?.trace), JSON.stringify(caps));
if (process.env.RUNNER_TOKEN) check('POST without the token is refused', (await fetch(URL_ + '/run', { method: 'POST', body: '{}' })).status === 401);

const hello = await run(C('printf("hello\\n"); return 3;'));
check('run: output and exit status', hello.stdout === 'hello\n' && hello.exitCode === 3, JSON.stringify(hello).slice(0, 120));
const ce = await run('int main(void) { return x; }');
check('run: compile error reported', ce.stage === 'compile' && /x/.test(ce.diagnostics));
const b = await post('/batch', { code: C('int a, b; if (scanf("%d %d", &a, &b) != 2) return 1; printf("%d\\n", a + b); return 0;'), inputs: [{ stdin: '1 2' }, { stdin: 'x' }, { stdin: '-3 3' }] });
const ev = b.text.trim().split('\n').map(l => JSON.parse(l));
check('batch: compiled once, three results, done', ev[0].type === 'compiled' && ev.filter(e => e.type === 'result').length === 3 && ev.at(-1).type === 'done'
  && ev[1].result.stdout === '3\n' && ev[2].result.exitCode === 1 && ev[3].result.stdout === '0\n');
const tr = JSON.parse((await post('/trace', { code: '#include <stdio.h>\nint main(void)\n{\n    int x = 1;\n    x++;\n    printf("%d\\n", x);\n    return 0;\n}\n', stdin: '', args: [] })).text);
check('trace: live gdb recording', tr.stage === 'trace' && tr.trace.steps.length >= 3 && tr.trace.out === '2\n', tr.message ?? '');
const gd = JSON.parse((await post('/gdb', { code: 'int main(void)\n{\n    int x = 41;\n    x++;\n    return x;\n}\n', stdin: '', args: [], commands: ['break 4', 'run', 'print x', 'next', 'print x'] })).text);
check('gdb: session transcript', gd.stage === 'gdb' && /\$1 = 41/.test(gd.transcript) && /\$2 = 42/.test(gd.transcript), (gd.message ?? gd.transcript ?? '').slice(-160));
const gbad = JSON.parse((await post('/gdb', { code: 'int main(void){return 0;}', stdin: '', args: [], commands: ['break main', 'run', 'print system("id")'] })).text);
check('gdb: function calls refused', gbad.stage === 'error');
const asan = await run(C('int *p = malloc(4 * sizeof *p); p[4] = 1; free(p); return 0;'), { sanitize: true });
check('sanitizer: heap overflow detected', /heap-buffer-overflow/.test(asan.stderr ?? ''), (asan.stderr ?? asan.message ?? '').slice(0, 80));

// isolation
const net = await run(C('int s = socket(AF_INET, SOCK_STREAM, 0); printf("%d\\n", s); return 0;', '#include <sys/socket.h>'));
check('isolation: no network sockets', net.stdout === '-1\n', net.stdout);
const env = await run(C('extern char **environ; for (char **e = environ; *e; e++) puts(*e); return 0;'));
check('isolation: server environment not visible', !/TOKEN|RUNNER_/.test(env.stdout ?? ''), (env.stdout ?? '').replace(/\n/g, ' ').slice(0, 120));
const uid = await run(C('printf("%d\\n", (int)getuid()); return 0;', '#include <unistd.h>'));
check('isolation: program does not run as root', uid.stdout && uid.stdout !== '0\n', uid.stdout);
const killer = await run(C('kill(1, SIGKILL); kill(-1, SIGKILL); return 0;', '#include <signal.h>\n#include <sys/types.h>'));
const after = await fetch(URL_ + '/health').then(r => r.ok).catch(() => false);
check('isolation: kill(-1) cannot stop the server', after, killer.stage);
const mem = await run(C('size_t n = (size_t)1 << 30; char *p = malloc(n); printf("%s\\n", p ? "got 1 GiB" : "NULL"); return 0;'));
check('limits: memory capped (1 GiB malloc fails)', mem.stdout === 'NULL\n', mem.stdout);
const loop = await run(C('for (;;) {}'));
check('limits: endless loop stopped', loop.timedOut === true || !!loop.signal, `timedOut=${loop.timedOut} signal=${loop.signal}`);
const fork = await run(C('for (int i = 0; i < 1000; i++) if (fork() == 0) { for (;;) pause(); } puts("parent done"); return 0;', '#include <unistd.h>'));
check('limits: fork bomb contained', fork.stage === 'run', fork.stdout?.trim());
const big = await run(C('FILE *f = fopen("big", "w"); if (!f) return 1; for (int i = 0; i < 4 << 20; i++) fputc(65, f); return fclose(f) ? 2 : 0;'));
check('limits: file size capped (1 MiB)', big.exitCode !== 0, `exit=${big.exitCode} signal=${big.signal}`);
const spam = await run(C('for (;;) puts("xxxxxxxxxxxxxxxx");'));
check('limits: output capped', spam.truncated === true, `truncated=${spam.truncated}`);
const peek = await run(C('FILE *f = fopen("/proc/1/environ", "r"); puts(f ? "readable" : "denied"); return 0;'));
check('isolation: server process environment unreadable', peek.stdout === 'denied\n', peek.stdout);
const again = await run(C('puts("still fine"); return 0;'));
check('runner still answers after the hostile programs', again.stdout === 'still fine\n');
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
