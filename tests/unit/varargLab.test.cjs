// Variadic argument lab model. The four functions in V.C_FUNCTIONS are compiled with gcc and called with the same
// arguments as the model; every result the model calls defined must match the real program byte for byte.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const V = require(`${process.env.LIB}/varargLab.js`);

const args = list => list.map(s => { const a = V.parseArg(s); if ('error' in a) throw new Error(s + ': ' + a.error); return a; });

test('model: parsing and promotions', () => {
  assert.equal(V.parseArg("'A'").passed, 'int');
  assert.equal(V.parseArg("'A'").value, 65);
  assert.equal(V.parseArg('(short)-3').passed, 'int');
  assert.equal(V.parseArg('2.5f').passed, 'double');
  assert.equal(V.parseArg('0.1f').value, Math.fround(0.1));
  assert.equal(V.parseArg('7u').passed, 'unsigned int');
  assert.equal(V.parseArg('"hi"').passed, 'char *');
  assert.ok('error' in V.parseArg('(char)300'));
  assert.ok('error' in V.parseArg('3000000000'));
  assert.ok('error' in V.parseArg('abc'));
});

test('model: worked examples and undefined cases', () => {
  let r = V.run('sum', 4, '', args(['10', '20', '30', '40']));
  assert.equal(r.ret, '100');
  assert.equal(r.steps.length, 7);
  r = V.run('sum', 5, '', args(['10', '20']));
  assert.match(r.ub, /only 2 extra arguments/);
  r = V.run('sum', 2, '', args(['10', '2.5']));
  assert.match(r.ub, /do not match/);
  r = V.run('average', 2, '', args(['1', '2']));          // ints read as double: the classic bug
  assert.ok(r.ub);
  r = V.run('average', 3, '', args(['1.0', '2.5f', '4.0']));
  assert.equal(r.ret, '2.50');
  r = V.run('sum', 2, '', args(['2147483647', '1']));
  assert.match(r.ub, /overflow/);
  r = V.run('max', 0, '', []);
  assert.equal(r.retNum, V.INT_MIN);
  r = V.run('sum', 1, '', args(['5', '6', '7']));
  assert.equal(r.unused, 2);
  r = V.run('printf', 0, '%s=%d%%', args(['"x"', '42']));
  assert.equal(r.output, 'x=42%');
  assert.equal(r.retNum, 5);
  r = V.run('printf', 0, '%x', args(['-1']));
  assert.ok(r.ub);
  r = V.run('printf', 0, '%d %d', args(['1']));
  assert.ok(r.ub);
  r = V.run('printf', 0, '%s', args(['1']));
  assert.ok(r.ub);
  assert.equal(V.fmtFixed(0.125, 2), '0.12');
  assert.equal(V.fmtFixed(0.375, 2), '0.38');
  assert.equal(V.fmtFixed(2.5, 0), '2');
});

const CASES = [
  ['sum', 4, '', ['10', '20', '30', '40']], ['sum', 0, '', []], ['sum', 3, '', ["'A'", '(short)-3', '(char)7']],
  ['sum', 2, '', ['5', '6', '7', '8']], ['sum', 3, '', ['-2147483648', '2147483647', '1']], ['sum', 1, '', ['100u']],
  ['max', 3, '', ['4', '-9', '12']], ['max', 4, '', ['-5', '-3', '-8', '-3']], ['max', 0, '', ['9']], ['max', 2, '', ["'z'", "'a'"]],
  ['average', 3, '', ['1.0', '2.5f', '4.0']], ['average', 4, '', ['1.5', '2.25', '3.125', '0.1f']], ['average', 0, '', []],
  ['average', 8, '', ['0.0', '0.0', '0.0', '0.0', '0.0', '0.0', '0.0', '1.0']], ['average', 2, '', ['-1e3', '2.0e2']], ['average', 3, '', ['0.1', '0.2', '0.3']],
  ['printf', 0, 'sum=%d', ['42']], ['printf', 0, '%c%c%c', ["'C'", '(char)33', '10']], ['printf', 0, '[%s] [%s]', ['"hello"', '""']],
  ['printf', 0, '%x %x %x', ['255', '0', '4294967295u']], ['printf', 0, '100%% sure', []], ['printf', 0, '%d %d', ['-2147483648', '2147483647']],
  ['printf', 0, 'odd %q and %', ['1']], ['printf', 0, '%d', ['1', '2', '3']], ['printf', 0, 'no conversions', ['"unused"']],
  ['printf', 0, '%s has %d items (0x%x)', ['"cart"', "(short)3", '48879']], ['printf', 0, '', []], ['printf', 0, '%c', ["'%'"]],
];
let seed = 7;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
while (CASES.length < 90) {
  const mode = ['sum', 'max', 'average', 'printf'][rnd(4)];
  if (mode === 'average') { const n = rnd(6); CASES.push([mode, n, '', Array.from({ length: n + rnd(2) }, () => `${rnd(2000) - 1000}.${rnd(100)}${rnd(4) ? '' : 'f'}`)]); continue; }
  if (mode === 'printf') {
    const parts = [], a = [];
    for (let i = rnd(5); i >= 0; i--) {
      const k = rnd(5);
      if (k === 0) { parts.push('%d'); a.push(String(rnd(200001) - 100000)); }
      else if (k === 1) { parts.push('%c'); a.push(`'${String.fromCharCode(97 + rnd(26))}'`); }
      else if (k === 2) { parts.push('%s'); a.push(`"w${rnd(99)}"`); }
      else if (k === 3) { parts.push('%x'); a.push(String(rnd(70000))); }
      else parts.push(['-', ' ', '%%', ':'][rnd(4)]);
    }
    CASES.push([mode, 0, parts.join(''), a]);
    continue;
  }
  const n = rnd(7);
  CASES.push([mode, n, '', Array.from({ length: n + rnd(2) }, () => (rnd(5) ? String(rnd(2001) - 1000) : rnd(2) ? `'${String.fromCharCode(65 + rnd(26))}'` : `(short)${rnd(201) - 100}`))]);
}

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test(`gcc agrees on ${CASES.length} variadic calls`, { skip: !gcc && 'gcc not installed' }, () => {
  const results = CASES.map(([m, n, f, a]) => V.run(m, n, f, args(a)));
  const defined = CASES.map((c, i) => [c, results[i]]).filter(([, r]) => !r.ub);
  assert.ok(defined.length > 70, 'most generated cases are defined');
  const call = ([m, n, f, a]) => {
    const c = V.callText(m, n, f, args(a));
    return m === 'printf' ? `    { int n = ${c}; printf("|%d\\n", n); }` : m === 'average' ? `    printf("%.2f|\\n", ${c});` : `    printf("%d|\\n", ${c});`;
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vararg-'));
  try {
    fs.writeFileSync(path.join(dir, 'v.c'), `${V.C_FUNCTIONS}\nint main(void)\n{\n${defined.map(([c]) => call(c)).join('\n')}\n    return 0;\n}\n`);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Wno-format', 'v.c', '-o', 'v'], { cwd: dir });
    const out = execFileSync(path.join(dir, 'v'), { encoding: 'utf8' });
    const want = defined.map(([[m], r]) => (m === 'printf' ? `${r.output}|${r.ret}\n` : `${r.ret}|\n`)).join('');
    assert.equal(out, want);
  } finally { fs.rmSync(dir, { recursive: true }); }
});
