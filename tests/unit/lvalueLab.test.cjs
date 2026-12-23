// Lvalue lab model. Defined expressions are compiled and run with gcc and must print the value and the variables the
// model predicts; constraint violations must be rejected by gcc -std=c17 -pedantic-errors; sequencing UB that gcc can
// see by name must make gcc warn (-Wsequence-point, part of -Wall).
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = require(`${process.env.LIB}/lvalueLab.js`);

const cat = (e, p = 'a') => L.evaluate(e, p).category;

test('the expressions of the lesson are classified', () => {
  assert.equal(cat('a = 20'), 'valid');
  assert.equal(cat('*p = 30'), 'valid');
  assert.equal(cat('10 = a'), 'constraint');
  assert.equal(cat('(a + 1) = 20'), 'constraint');
  for (const e of ['++a', 'a++', '*p++', '(*p)++', '++*p']) assert.equal(cat(e), 'valid', e);
  assert.equal(cat('*++p', 'a'), 'ub');
  assert.equal(cat('*++p', 'arr0'), 'valid');
  for (const e of ['i = i++', 'i++ + i++', 'arr[i] = i++', 'a = a++ + 1', 'a = ++a']) assert.equal(cat(e), 'ub', e);
  assert.equal(cat('*p = a++', 'a'), 'ub');
  assert.equal(cat('*p = a++', 'arr0'), 'valid');
  for (const e of ['i = i + 1', 'i++, i++', 'arr[i] = i + 1', 'a = (i++, i)']) assert.equal(cat(e), 'valid', e);
  assert.equal(cat('a / (i - 1)'), 'ub');
  assert.equal(cat('a = 2147483647 + 1'), 'ub');
  assert.equal(cat('p + 2', 'a'), 'ub');
  assert.equal(cat('&c'), 'unsupported');
  assert.equal(cat('a +'), 'syntax');
});

test('which object changes and what value is produced', () => {
  const r = L.evaluate('*p++', 'arr0');
  assert.equal(r.isLvalue, true);
  assert.equal(r.designates, 'arr[0]');
  assert.deepEqual(r.modified, ['p']);
  assert.equal(L.ptrText(r.after.p), '&arr[1]');
  const q = L.evaluate('(*p)++', 'arr0');
  assert.equal(q.isLvalue, false);
  assert.equal(q.value.v, 1);
  assert.deepEqual(q.modified, ['arr[0]']);
  assert.equal(L.evaluate('a++', 'a').value.v, 10);
  assert.equal(L.evaluate('++a', 'a').value.v, 11);
  assert.equal(L.evaluate('a', 'a').isLvalue, true);
});

const DEFINED = [];
for (const ps of Object.values(L.LV_PRESETS)) for (const p of ps) DEFINED.push([p.expr, p.p ?? 'a']);
for (const p of ['a', 'arr0', 'arr1']) for (const e of ['a = 20', '*p = 30', '++a', 'a++', '*p++', '(*p)++', '++*p', '*++p', 'p[1]', 'p - arr', 'a += *p', 'a -= i * 3',
  'p = &i', 'p = 0', 'arr[2] = a % 7', '-a + i', 'a = (i++, i)', 'i++, i++', 'p = p + 1', 'a = *p + 1', 'arr[i] = i + 1', '*p = *p * 2', 'p = arr + 3', 'a / 3', '0 - a % 3'])
  DEFINED.push([e, p]);

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test(`gcc agrees on the value and every variable (${DEFINED.length} cases)`, { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvlab-'));
  let checked = 0;
  try {
    for (const [e, p] of DEFINED) {
      const r = L.evaluate(e, p);
      if (r.category !== 'valid') continue;
      checked++;
      fs.writeFileSync(path.join(dir, 'p.c'), L.programFor(e, p, r.value));
      const cc = spawnSync('gcc', ['-std=c17', '-pedantic-errors', '-Wno-unused-value', '-Wno-unused-variable', 'p.c', '-o', 'p'], { cwd: dir, encoding: 'utf8' });
      assert.equal(cc.status, 0, `${e}\n${cc.stderr}`);
      const out = execFileSync(path.join(dir, 'p'), { encoding: 'utf8' });
      // A one-past-the-end pointer may compare equal to whatever object follows in memory, so it may print as that object.
      const want = `value = ${L.valText(r.value)}\n${L.memLine(r.after)}\n`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/&a \\\+ 1 \\\(one past a\\\)|arr \\\+ 3 \\\(one past the end\\\)/g, '.+');
      assert.match(out, new RegExp(`^${want}$`), `${e} with ${p}`);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
  assert.ok(checked > 60, `only ${checked} defined cases`);
});

const CONSTRAINT = ['10 = a', '(a + 1) = 20', 'arr = p', 'c = 5', '&a = p', 'a++ = 3', '++a = 3', 'a = p', 'p = 5', '*a', 'p + p', '&(a + 1)', '-p', 'c++', 'arr++', '(a = 1) = 2', 'i[a]'];

test('gcc -pedantic-errors rejects every constraint violation', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvlab-'));
  try {
    for (const e of CONSTRAINT) {
      assert.equal(cat(e), 'constraint', e);
      fs.writeFileSync(path.join(dir, 'e.c'), `int main(void)\n{\n${L.setupCode('arr0')}\n    (void)(${e});\n    return 0;\n}\n`);
      const cc = spawnSync('gcc', ['-std=c17', '-pedantic-errors', '-c', 'e.c', '-o', 'e.o'], { cwd: dir, encoding: 'utf8' });
      assert.notEqual(cc.status, 0, `gcc accepted ${e}`);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('gcc -Wall also warns about the unsequenced cases it can see', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvlab-'));
  try {
    for (const e of ['i = i++', 'i++ + i++', 'arr[i] = i++', 'a = a++ + 1']) {
      assert.equal(cat(e), 'ub', e);
      fs.writeFileSync(path.join(dir, 'w.c'), `int main(void)\n{\n${L.setupCode('arr0')}\n    (void)p; (void)c;\n    return (${e});\n}\n`);
      const cc = spawnSync('gcc', ['-std=c17', '-Wall', '-c', 'w.c', '-o', 'w.o'], { cwd: dir, encoding: 'utf8' });
      assert.match(cc.stderr, /may be undefined/, e);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
});
