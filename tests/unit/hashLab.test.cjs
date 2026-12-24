// Hash table lab: the model must print exactly what the lesson's two C programs print (hash values, bucket or slot
// indexes, compares and probes per operation, grow events and the final table dump with its counters) for many
// operation lists: fixed-seed random ones plus the boundary cases (no operations, one slot, deleting a missing key,
// repeated keys, keys that share a home slot, growth). The programs are built with AddressSanitizer and UBSan, so
// a leak or bad access fails the test as well. A deliberately broken C deletion and a broken model must disagree.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const H = require(`${process.env.LIB}/hashLab.js`);
const { LESSONS } = require(`${process.env.LIB}/lessons.js`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hashlab-'));
function build(name, code) {
  fs.writeFileSync(path.join(dir, `${name}.c`), code);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', `${name}.c`, '-o', name], { cwd: dir, stdio: 'pipe' });
  return path.join(dir, name);
}
function runC(exe, stdin) {
  const r = spawnSync(exe, { input: stdin, encoding: 'utf8' });
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr.slice(0, 500)}`);
  assert.equal(r.stderr, '', r.stderr.slice(0, 500));
  return r.stdout;
}

/** Deterministic pseudo-random numbers (an LCG), so every run checks the same cases. */
function rng(seed) { let s = seed >>> 0; return n => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s % n; }; }
const KEYS = ['alice', 'bob', 'carol', 'dave', 'judy', 'eli', 'erin', 'frank', 'grace', 'zed', 'costarring', 'liquid', 'k1', 'k2', 'k3', 'k10', 'a', 'Z', 'x.y', 'eth0', 'vlan-10'];
function cases() {
  const out = [
    { size: 1, ops: '' },
    { size: 8, ops: '' },
    { size: 1, ops: 'put a 1' },
    { size: 1, ops: 'get a, del a' },
    { size: 1, ops: 'put a 1, put b 2, put c 3, put d 4, put e 5' },
    { size: 3, ops: 'put alice 1, put alice 2, put alice -3, get alice, del alice, del alice, get alice, put alice 4' },
    { size: 8, ops: 'put costarring 1, put liquid 2, get liquid, del costarring, get liquid, put costarring 3' },
    { size: 2, ops: 'put a 1, put b 2, del a, del b, put c 3, put d 4, put e 5, get c, get d, get e' },
    { size: 64, ops: KEYS.map((k, i) => `put ${k} ${i}`).join(', ') },
    ...H.PRESETS.map(p => ({ size: p.size, ops: p.ops })),
  ];
  const r = rng(2024);
  const sizes = [1, 2, 3, 4, 5, 7, 8, 10, 16, 31, 64];
  for (let n = 0; n < 70; n++) {
    const k = r(H.MAX_OPS + 1), pool = 2 + r(KEYS.length - 1), ops = [];
    for (let i = 0; i < k; i++) {
      const op = ['put', 'put', 'get', 'del'][r(4)], key = KEYS[r(pool)];
      ops.push(op === 'put' ? `put ${key} ${r(2000) - 1000}` : `${op} ${key}`);
    }
    out.push({ size: sizes[r(sizes.length)], ops: ops.join(', ') });
  }
  // deletion-heavy lists in roomy tables: long-lived tombstones that later searches must probe past
  for (let n = 0; n < 30; n++) {
    const pool = 4 + r(8), ops = [];
    for (let i = 0; i < 30; i++) {
      const op = ['put', 'del', 'get'][r(3)], key = KEYS[r(pool)];
      ops.push(op === 'put' ? `put ${key} ${i}` : `${op} ${key}`);
    }
    out.push({ size: [8, 16, 32][r(3)], ops: ops.join(', ') });
  }
  return out;
}

test('the lesson runs the same C as the lab', () => {
  const l = LESSONS.find(x => x.id === 'hash-tables');
  assert.ok(l, 'hash-tables lesson missing');
  const codes = l.blocks.filter(b => b.t === 'example').map(b => b.code);
  assert.ok(codes.includes(H.CHAIN_C), 'no example with CHAIN_C');
  assert.ok(codes.includes(H.OPEN_C), 'no example with OPEN_C');
  const presets = new Set(l.blocks.filter(b => b.t === 'visual' && b.name === 'hashLab').map(b => b.preset));
  for (const p of H.PRESETS) assert.ok(presets.has(p.id), `preset ${p.id} is not used in the lesson`);
});

test('hash values equal the C hash()', () => {
  const words = ['', 'a', 'alice', 'costarring', 'liquid', 'declinate', 'macallums', 'vlan-10', 'x'.repeat(31)];
  const exe = build('h', `#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
${H.CHAIN_C.match(/uint32_t hash\(const char \*s\)\n\{[\s\S]*?\n\}\n/)[0]}
int main(void) { const char *w[] = { ${words.map(w => JSON.stringify(w)).join(', ')} };
for (size_t i = 0; i < sizeof w / sizeof w[0]; i++)
    printf("%" PRIu32 "\\n", hash(w[i]));
return 0; }`);
  assert.deepEqual(runC(exe, '').trim().split('\n').map(Number), words.map(H.fnv1a));
  assert.equal(H.fnv1a('costarring'), H.fnv1a('liquid'));   // the real collision the lesson shows
});

for (const mode of ['chain', 'open']) {
  test(`${mode}: model output equals the real program on ${cases().length} operation lists`, () => {
    const exe = build(mode, mode === 'chain' ? H.CHAIN_C : H.OPEN_C);
    let grew = 0, tomb = 0;
    for (const c of cases()) {
      const p = H.parseOps(c.ops);
      assert.ok(!('error' in p), `${c.ops}: ${p.error}`);
      const stdin = H.stdinFor(c.size, p.ops), model = H.programOutput(mode, c.size, p.ops);
      assert.equal(model, runC(exe, stdin), `size ${c.size}: ${c.ops}`);
      if (/grow/.test(model)) grew++;
      // every step is internally consistent
      const steps = H.run(mode, c.size, p.ops);
      steps.forEach((s, i) => { if (i) assert.ok(s.out.startsWith(steps[i - 1].out)); });
      if (steps.some(s => s.view.kind === 'open' && s.view.tombs > 0 && s.focus.probes && s.focus.probes.length > 1)) tomb++;
    }
    if (mode === 'open') assert.ok(grew > 10 && tomb > 10, `too few growth (${grew}) or probe-past-tombstone (${tomb}) cases`);
  });
}

test('mutations are caught: emptying a slot on delete, a chain walk that stops early', () => {
  const broken = H.OPEN_C.replace('(struct slot){ NULL, 0, DELETED }', '(struct slot){ NULL, 0, EMPTY }').replace('t->tombs++;', '');
  assert.notEqual(broken, H.OPEN_C);
  const exe = build('broken', broken);
  const ops = H.parseOps(H.PRESETS.find(p => p.id === 'delete').ops).ops;
  const real = runC(exe, H.stdinFor(8, ops));
  assert.notEqual(H.programOutput('open', 8, ops), real);
  assert.match(real, /get judy: .*not found/);     // the bug the lesson shows: judy is still stored but not found
  // a chain that walks one entry too few when comparing must disagree too
  const short = H.CHAIN_C.replace('for (struct entry *e = t->buckets[i]; e != NULL; e = e->next) {', 'for (struct entry *e = t->buckets[i]; e != NULL && e->next != NULL; e = e->next) {');
  assert.notEqual(short, H.CHAIN_C);
  const chainOps = H.parseOps(H.PRESETS.find(p => p.id === 'chain').ops).ops;
  assert.notEqual(H.programOutput('chain', 8, chainOps), runC(build('short', short), H.stdinFor(8, chainOps)));
});

test('input validation', () => {
  assert.ok('error' in H.parseOps('push 5'));
  assert.ok('error' in H.parseOps('put alice'));
  assert.ok('error' in H.parseOps('put alice 1.5'));
  assert.ok('error' in H.parseOps('get a b'));
  assert.ok('error' in H.parseOps('put ' + 'x'.repeat(32) + ' 1'));
  assert.ok('error' in H.parseOps(Array(H.MAX_OPS + 1).fill('get a').join(', ')));
  assert.deepEqual(H.parseOps(' put a 1 ,\nget a, ').ops, [{ op: 'put', key: 'a', value: 1 }, { op: 'get', key: 'a', value: 0 }]);
  assert.equal(H.parseSize('0'), null);
  assert.equal(H.parseSize('65'), null);
  assert.equal(H.parseSize(' 8 '), 8);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
