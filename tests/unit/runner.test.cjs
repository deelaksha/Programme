// The local runner's request checks and the gdb command allow-list (no compiler needed).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../../lib/runner/local.mjs')).href);

test('gdb: debugging commands are allowed, anything else is refused', async () => {
  const { gdbCommandAllowed } = await load();
  for (const c of ['break main', 'b 12', 'run', 'next', 'step', 'print x', 'p *p@4', 'bt', 'info locals', 'watch sum', 'continue', 'finish', 'x/4xb &n', 'set var i = 3', 'ptype struct point', 'p/x n', 'display/i $pc'])
    assert.ok(gdbCommandAllowed(c), c);
  for (const c of ['shell ls', '!ls', 'python print(1)', 'pipe bt | sh', '| bt | sh', 'source /etc/passwd', 'file /bin/sh', 'set logging on', 'print $_shell("id")', 'p $_shell("ls")', 'call system("ls")', 'define x', 'info proc', 'dump memory out 0 1'])
    assert.ok(!gdbCommandAllowed(c), c);
});

test('gdb session refuses the whole list when one command is not allowed', async () => {
  const { gdbLocal } = await load();
  const r = await gdbLocal({ code: 'int main(void){return 0;}', stdin: '', args: [], commands: ['break main', 'shell id'] });
  assert.strictEqual(r.stage, 'error');
  assert.match(r.message, /"shell id" is not available/);
});

test('data files: names are checked, sources and the program name refused', async () => {
  const { parseRequest } = await load();
  const ok = parseRequest({ code: 'int main(void){}', dataFiles: [{ name: 'data.txt', content: '1 2\n' }, { name: 'in-2.csv', content: '' }] });
  assert.deepStrictEqual(ok.req.dataFiles.map(f => f.name), ['data.txt', 'in-2.csv']);
  for (const name of ['../x', '/etc/passwd', 'a/b.txt', 'main.c', 'x.h', 'prog', '.hidden', ''])
    assert.strictEqual(parseRequest({ code: 'int main(void){}', dataFiles: [{ name, content: '' }] }).status, 400, name);
  assert.strictEqual(parseRequest({ code: 'int main(void){}', dataFiles: [{ name: 'big.txt', content: 'x'.repeat(70000) }] }).status, 413);
});

test('multi-file requests: 1 to 8 uniquely named .c/.h files', async () => {
  const { parseRequest } = await load();
  assert.ok(parseRequest({ files: [{ name: 'main.c', code: 'int main(void){}' }, { name: 'calc.h', code: '' }] }).req);
  assert.strictEqual(parseRequest({ files: [] }).status, 400);
  assert.strictEqual(parseRequest({ files: [{ name: 'a.c', code: '' }, { name: 'a.c', code: '' }] }).status, 400);
  assert.strictEqual(parseRequest({ files: [{ name: '../a.c', code: '' }] }).status, 400);
  assert.strictEqual(parseRequest({ files: [{ name: 'a.txt', code: '' }] }).status, 400);
});

test('gdb: expressions that would call a function in the program are refused', async () => {
  const { gdbCommandAllowed } = await load();
  for (const c of ['print system("id")', 'p puts("x")', 'call_me', 'condition 1 f(2)', 'p (*fp)()', 'display g()', 'watch h(1)', 'set var x = f()'])
    assert.ok(!gdbCommandAllowed(c), c);
  for (const c of ['p sizeof(int)', 'p (int)x', 'p "a(b"', 'p a[i] + (b - c)', 'p *(p + 1)', 'watch a[2]'])
    assert.ok(gdbCommandAllowed(c), c);
});

test('batch: one compile, one result per input, in order', async () => {
  const { runBatchLocal } = await load();
  const events = [];
  const r = await runBatchLocal({ code: '#include <stdio.h>\nint main(void) { int n; if (scanf("%d", &n) != 1) return 1; printf("%d\\n", n * 2); return 0; }\n',
    inputs: [{ stdin: '2', args: [] }, { stdin: 'x', args: [] }, { stdin: '-21', args: [] }] }, e => events.push(e));
  assert.strictEqual(r.stage, 'batch');
  assert.deepStrictEqual(events.map(e => e.type), ['compiled', 'result', 'result', 'result']);
  assert.deepStrictEqual(r.results.map(x => [x.stdout, x.exitCode]), [['4\n', 0], ['', 1], ['-42\n', 0]]);
  const ce = await runBatchLocal({ code: 'int main(void) { return y; }', inputs: [{ stdin: '', args: [] }] });
  assert.strictEqual(ce.stage, 'compile');
});

test('batch and run: cancellation stops a running program promptly', async () => {
  const { runLocal } = await load();
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 300);
  const t0 = Date.now();
  const r = await runLocal({ code: 'int main(void) { for (;;) {} }', stdin: '', args: [] }, ctrl.signal);
  assert.strictEqual(r.stage, 'error');
  assert.strictEqual(r.cancelled, true);
  assert.ok(Date.now() - t0 < 3000);
});

test('programs do not see the server environment', async () => {
  const { runLocal } = await load();
  process.env.RUNNER_TOKEN_TEST_ONLY = 'secret';
  const r = await runLocal({ code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) { puts(getenv("RUNNER_TOKEN_TEST_ONLY") ? "visible" : "hidden"); return 0; }\n', stdin: '', args: [] });
  delete process.env.RUNNER_TOKEN_TEST_ONLY;
  assert.strictEqual(r.stdout, 'hidden\n');
});

test('batch requests are validated', async () => {
  const { parseRequest, LIMITS } = await load();
  assert.deepStrictEqual(parseRequest({ code: 'x', inputs: [{ stdin: '1', args: 'a b' }] }).req.inputs, [{ stdin: '1', args: ['a', 'b'] }]);
  assert.strictEqual(parseRequest({ code: 'x', inputs: [] }).status, 400);
  assert.strictEqual(parseRequest({ code: 'x', inputs: Array.from({ length: LIMITS.maxInputs + 1 }, () => ({})) }).status, 400);
});
