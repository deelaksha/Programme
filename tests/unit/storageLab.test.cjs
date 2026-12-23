// Storage class lab model. Every generated program is compiled with gcc: errors must match the model's
// constraint violations, and the output of a well-defined program must match the predicted output exactly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require(`${process.env.LIB}/storageLab.js`);

test('properties of each storage class', () => {
  const p = k => S.props(S.v(k));
  assert.deepEqual([p('auto').duration, p('auto').linkage, p('auto').keeps], ['automatic', 'none', false]);
  assert.deepEqual([p('static-local').duration, p('static-local').linkage, p('static-local').keeps], ['static', 'none', true]);
  assert.equal(p('static-global').linkage, 'internal');
  assert.equal(p('global').linkage, 'external');
  assert.equal(p('extern-local').scope, 'block scope (inside counter)');
  assert.equal(p('thread').duration, 'thread');
});

test('auto restarts, static keeps counting', () => {
  const r = S.run(S.STORAGE_PRESETS['auto-static'].s);
  assert.equal(r.output, 'call 1: a=1 b=1 c=1\ncall 2: a=1 b=2 c=2\ncall 3: a=1 b=3 c=3\n');
});

test('constraint violations and UB are reported, never given an output', () => {
  const reg = S.run(S.STORAGE_PRESETS.register.s);
  assert.equal(reg.output, null);
  assert.match(reg.errors[0].gcc, /address of register variable/);
  const un = S.run(S.STORAGE_PRESETS.uninit.s);
  assert.equal(un.output, null);
  assert.equal(un.ub.length, 1);
  assert.equal(un.values[2][0], null);
  assert.equal(un.values[2][1], 3);
});

test('timeline: automatic objects live only during calls; names are visible only inside their scope', () => {
  const cols = S.timelineColumns(2);
  assert.deepEqual(cols.map(c => c.key), ['start', 'main', 'c1', 'c2', 'end']);
  const auto = cols.map(c => S.timelineCell(S.v('auto'), c));
  assert.deepEqual(auto.map(c => c.exists), [false, false, true, true, false]);
  const st = cols.map(c => S.timelineCell(S.v('static-local'), c));
  assert.deepEqual(st.map(c => c.exists), [true, true, true, true, true]);
  assert.deepEqual(st.map(c => c.visible), [false, false, true, true, false]);
  assert.deepEqual(cols.map(c => S.timelineCell(S.v('global'), c).visible), [false, true, true, true, false]);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

// Deterministic set of setups: every kind in every position, with the flags varied.
const KINDS = S.KINDS.map(k => k.kind);
const SETUPS = [];
let seed = 7;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
for (const k of KINDS) for (let pos = 0; pos < 3; pos++) for (const flags of [{}, { init: null }, { addr: true }, { inMain: true }, { externInit: true }, { init: -4 }]) {
  if (flags.externInit && k !== 'extern-local') continue;
  const vars = [0, 1, 2].map(i => (i === pos ? S.v(k, flags) : S.v(KINDS[rnd(KINDS.length)], { init: rnd(5) })));
  SETUPS.push({ calls: 1 + rnd(5), vars });
}
for (const name of Object.keys(S.STORAGE_PRESETS)) SETUPS.push(S.STORAGE_PRESETS[name].s);

test(`gcc agrees with the model on ${SETUPS.length} programs`, { skip: !gcc && 'gcc not installed' }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-'));
  try {
    let checked = 0;
    for (const s of SETUPS) {
      const r = S.run(s);
      fs.writeFileSync(path.join(d, 'p.c'), r.code);
      const c = spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Wno-uninitialized', '-Wno-maybe-uninitialized', 'p.c', '-o', 'p'], { cwd: d, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
      if (r.errors.length) {
        assert.notEqual(c.status, 0, `should not compile:\n${r.code}`);
        for (const e of r.errors) assert.ok(c.stderr.includes(e.gcc), `gcc should say "${e.gcc}":\n${c.stderr}\n${r.code}`);
        continue;
      }
      assert.equal(c.status, 0, `should compile:\n${c.stderr}\n${r.code}`);
      assert.equal(c.stderr, '', `no warnings expected:\n${c.stderr}\n${r.code}`);
      if (r.output === null) continue;   // undefined behaviour: not run
      const out = spawnSync(path.join(d, 'p'), { encoding: 'utf8' }).stdout;
      assert.equal(out, r.output, r.code);
      checked++;
    }
    assert.ok(checked > 20);
  } finally { fs.rmSync(d, { recursive: true }); }
});
