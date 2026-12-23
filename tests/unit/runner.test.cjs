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
