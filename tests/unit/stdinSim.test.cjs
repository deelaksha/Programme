// The input-buffer model must consume exactly what glibc consumes: every scenario is also run through gcc.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require(`${process.env.LIB}/stdinSim.js`);

const sc = fmt => ({ k: 'scanf', fmt }), fg = size => ({ k: 'fgets', size }), gc = { k: 'getchar' };
const CASES = [
  ['42\n', [sc('%5s'), sc('%*c%c'), fg(10)]],          // glibc returns EOF after a completed %*c (C17 says 0)
  ['-\n5\n', [sc('%d'), gc, sc('%d')]],                // a lone sign is consumed by the failed %d
  ['42\nhello world\n', [sc('%d'), fg(32)]],                 // the leftover newline
  ['42\nhello world\n', [sc('%d '), fg(32)]],
  ['42\nhello world\n', [sc('%d'), gc, fg(32)]],
  ['12 abc\n', [sc('%d %d'), gc]],
  ['  x\n', [sc('%c'), sc(' %c')]],
  ['abcdef\n', [fg(4), fg(4), fg(4), fg(4)]],
  ['3.5 7\n', [sc('%lf %d')]],
  ['2024-12-23\n', [sc('%d-%d-%d')]],
  ['John Smith\n', [sc('%s'), sc('%[^\n]')]],
  ['hello\n', [sc('%3s'), sc('%s')]],
  ['', [sc('%d'), gc, fg(8)]],
  ['0x1F 017 10\n', [sc('%i %i %i')]],
  ['abc\n', [sc('%d')]],
  ['123abc\n', [sc('%d%n')]],
  ['5\n\n', [gc, gc, gc, gc]],
  ['  -17x\n', [sc('%d'), gc]],
  ['name: Ana\n', [sc('name: %s')]],
  ['1,2,3\n', [sc('%d,%d,%d')]],
  ['ff 10\n', [sc('%x %u')]],
  ['hi there\n', [sc('%*s %s')]],
  ['7 8\n', [sc('%d'), sc('%d'), sc('%d')]],
  ['abc123\n', [sc('%[a-z]%d')]],
  ['12345\n', [sc('%2d%3d')]],
];

test('model: the classic leftover newline', () => {
  const r = S.simulate('42\nhello world\n', [sc('%d'), fg(32)]);
  assert.equal(r[0].ret, 1);
  assert.equal(r[0].to, 2, '%d stops before the newline');
  assert.equal(r[1].stored[0].text, '\n', 'fgets gets only the leftover newline');
});

test('model: matching failure leaves the character in the input', () => {
  const r = S.simulate('12 abc\n', [sc('%d %d'), gc]);
  assert.equal(r[0].ret, 1);
  assert.match(r[0].stop, /matching failure/);
  assert.equal(String.fromCharCode(r[1].ret), 'a');
});

test('model: EOF before the first conversion returns -1 (EOF)', () => {
  assert.equal(S.simulate('', [sc('%d')])[0].ret, -1);
  assert.equal(S.simulate('   ', [sc('%d')])[0].ret, -1);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test('gcc agrees with the model on every scenario', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stdin-'));
  const bad = [];
  for (const [input, calls] of CASES) {
    fs.writeFileSync(path.join(dir, 'p.c'), S.programFor(calls));
    execFileSync('gcc', ['-std=c17', '-w', '-o', path.join(dir, 'p'), path.join(dir, 'p.c')]);
    const real = spawnSync(path.join(dir, 'p'), { input, encoding: 'utf8' }).stdout;
    const model = S.predictedOutput(input, calls);
    if (real !== model) bad.push(`${JSON.stringify(input)} ${JSON.stringify(calls)}\n  gcc:   ${JSON.stringify(real)}\n  model: ${JSON.stringify(model)}`);
  }
  fs.rmSync(dir, { recursive: true });
  assert.equal(bad.length, 0, bad.join('\n'));
});
