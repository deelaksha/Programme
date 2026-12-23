// The heap lab is a MODEL (sizes, headers and placement are its own, not glibc's). What must match reality is the
// class of each error: every scenario is also compiled with gcc -fsanitize=address and the first error the model
// reports must be the one AddressSanitizer / LeakSanitizer prints; scenarios the model calls clean must run clean.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const H = require(`${process.env.LIB}/heapSim.js`);

const malloc = (p, n) => ({ k: 'malloc', p, n }), calloc = (p, count, size) => ({ k: 'calloc', p, count, size });
const realloc = (p, src, n, fail) => ({ k: 'realloc', p, src, n, ...(fail ? { fail: true } : {}) });
const free = p => ({ k: 'free', p }), write = (p, i, v) => ({ k: 'write', p, i, v }), read = (p, i) => ({ k: 'read', p, i });
const assign = (p, src, off) => ({ k: 'assign', p, src, ...(off ? { off } : {}) }), nul = p => ({ k: 'null', p }), addr = (p, of) => ({ k: 'addr', p, of });

const run = ops => H.run(ops).steps;
const last = ops => { const s = run(ops); return s[s.length - 2]; };      // the step of the last operation
const end = ops => { const s = run(ops); return s[s.length - 1]; };
const kinds = st => st.diags.map(d => d.kind);
const layout = st => st.blocks.map(b => `${b.free ? 'free' : '#' + b.alloc.id}@${b.start}+${b.size}`).join(' ');
const v = (st, n) => st.vars.find(x => x.name === n).val;

test('malloc: 16-byte header, payload rounded up to 16, first fit, contents uninitialised', () => {
  const s = last([malloc('p', 10)]);
  assert.equal(layout(s), '#1@0+32 free@32+224');
  assert.deepEqual(s.blocks[0].alloc.cells, [null, null, null, null]);
  assert.deepEqual(v(s, 'p'), { k: 'heap', alloc: 1, off: 0 });
  assert.match(s.vars[0].text, /heap\+0x10/);
  assert.equal(layout(last([malloc('p', 16), malloc('q', 17)])), '#1@0+32 #2@32+48 free@80+176');
  assert.equal(layout(last([malloc('p', 1)])), '#1@0+32 free@32+224', 'minimum payload is 16');
});

test('malloc fails with NULL when no free block is big enough; a tail too small to split stays in the block', () => {
  const s = last([malloc('p', 200), malloc('q', 32)]);
  assert.deepEqual(v(s, 'q'), { k: 'null' });
  assert.deepEqual(kinds(s), ['alloc-failed']);
  assert.equal(layout(last([malloc('p', 224)])), '#1@0+256', 'rest of 16 bytes cannot hold a block');
  assert.equal(layout(last([malloc('p', 241)])), 'free@0+256');
});

test('calloc zeroes; reading malloc memory that was never written is "uninitialised", not a value', () => {
  const c = last([calloc('p', 4, 4), read('p', 2)]);
  assert.deepEqual(c.read, { value: 0 });
  assert.deepEqual(kinds(c), []);
  const m = last([malloc('p', 16), read('p', 2)]);
  assert.deepEqual(m.read, { value: null });
  assert.deepEqual(kinds(m), ['uninit-read']);
  assert.match(m.diags[0].text, /indeterminate/);
  assert.equal(m.diags[0].asan, undefined, 'ASan does not detect uninitialised reads');
  assert.deepEqual(last([malloc('p', 16), write('p', 2, 5), read('p', 2)]).read, { value: 5 });
});

test('free coalesces with free neighbours on both sides; first fit reuses the lowest hole', () => {
  const base = [malloc('a', 16), malloc('b', 16), malloc('c', 16)];
  assert.equal(layout(last([...base, free('a')])), 'free@0+32 #2@32+32 #3@64+32 free@96+160');
  assert.equal(layout(last([...base, free('a'), free('c')])), 'free@0+32 #2@32+32 free@64+192');
  assert.equal(layout(last([...base, free('a'), free('c'), free('b')])), 'free@0+256');
  assert.equal(layout(last([...base, free('a'), free('b')])), 'free@0+64 #3@64+32 free@96+160');
  assert.equal(layout(last([...base, free('b'), malloc('d', 8)])), '#1@0+32 #4@32+32 #3@64+32 free@96+160');
  assert.equal(layout(last([...base, free('b'), malloc('d', 20)])), '#1@0+32 free@32+32 #3@64+32 #4@96+48 free@144+112');
});

test('realloc grows in place when the next block is free and big enough', () => {
  const s = last([malloc('p', 16), write('p', 0, 1), write('p', 3, 4), realloc('p', 'p', 40)]);
  assert.equal(layout(s), '#1@0+64 free@64+192');
  assert.deepEqual(v(s, 'p'), { k: 'heap', alloc: 1, off: 0 });
  assert.deepEqual(s.blocks[0].alloc.cells.slice(0, 5), [1, null, null, 4, null]);
  assert.match(s.note, /in place/);
});

test('realloc moves, copies and frees the old block when it cannot grow; aliases become dangling', () => {
  const ops = [malloc('p', 16), write('p', 0, 1), write('p', 3, 4), malloc('q', 16), assign('r', 'p'), realloc('p', 'p', 40)];
  const s = last(ops);
  assert.equal(layout(s), 'free@0+32 #2@32+32 #3@64+64 free@128+128');
  assert.deepEqual(v(s, 'p'), { k: 'heap', alloc: 3, off: 0 });
  assert.deepEqual(s.blocks[2].alloc.cells.slice(0, 5), [1, null, null, 4, null], '16 bytes copied, rest uninitialised');
  assert.ok(s.vars.find(x => x.name === 'r').dangling);
  assert.deepEqual(kinds(s), ['use-after-free']);
  assert.equal(s.diags[0].severity, 'warn');
  assert.deepEqual(kinds(last([...ops, read('r', 0)])), ['use-after-free']);
});

test('realloc shrinks in place and splits the tail off; realloc(NULL, n) is malloc(n)', () => {
  const s = last([malloc('p', 64), write('p', 0, 9), realloc('p', 'p', 8)]);
  assert.equal(layout(s), '#1@0+32 free@32+224');
  assert.equal(s.blocks[0].alloc.cells[0], 9);
  assert.equal(layout(last([malloc('p', 20), realloc('p', 'p', 32)])), '#1@0+48 free@48+208', 'fits in the rounded-up payload');
  const n = last([realloc('p', 'p', 16)]);
  assert.equal(layout(n), '#1@0+32 free@32+224');
  assert.deepEqual(kinds(n), []);
});

test('realloc failure keeps the old block; p = realloc(p, n) then leaks it, tmp = realloc(p, n) does not', () => {
  const bad = last([malloc('p', 16), write('p', 0, 7), realloc('p', 'p', 32, true)]);
  assert.equal(layout(bad), '#1@0+32 free@32+224');
  assert.equal(bad.blocks[0].alloc.cells[0], 7);
  assert.deepEqual(v(bad, 'p'), { k: 'null' });
  assert.deepEqual(kinds(bad), ['realloc-leak']);
  const ok = last([malloc('p', 16), realloc('tmp', 'p', 32, true)]);
  assert.deepEqual(kinds(ok), []);
  assert.deepEqual(v(ok, 'p'), { k: 'heap', alloc: 1, off: 0 });
  const full = last([malloc('p', 16), malloc('q', 16), realloc('p', 'p', 220)]);
  assert.deepEqual(kinds(full), ['realloc-leak'], 'a real out-of-room failure leaks the same way');
});

test('double free, directly and through an alias; free(NULL) is harmless', () => {
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), free('p')])), ['double-free']);
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p'), free('p'), free('q')])), ['double-free']);
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), malloc('q', 16), free('p')])), ['double-free'], 'even after the address is reused');
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), realloc('p', 'p', 32)])), ['double-free']);
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), nul('p'), free('p')])), ['free-null']);
  const s = last([malloc('p', 16), free('p'), malloc('q', 16), free('p')]);
  assert.equal(layout(s), '#2@0+32 free@32+224', 'the faulty free is skipped and does not free q');
});

test('free of a pointer not from malloc, or into the middle of a block', () => {
  assert.deepEqual(kinds(last([addr('p', 'x'), free('p')])), ['invalid-free']);
  assert.deepEqual(kinds(last([addr('p', 'x'), realloc('p', 'p', 16)])), ['invalid-free']);
  const mid = last([malloc('p', 16), assign('q', 'p', 1), free('q')]);
  assert.deepEqual(kinds(mid), ['free-middle']);
  assert.equal(layout(mid), '#1@0+32 free@32+224');
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p', 2), realloc('q', 'q', 32)])), ['free-middle']);
});

test('use after free: read and write through a freed pointer or dangling alias, even after reuse', () => {
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), write('p', 0, 1)])), ['use-after-free']);
  const r = last([malloc('p', 16), write('p', 0, 42), assign('q', 'p'), free('p'), malloc('r', 16), read('q', 0)]);
  assert.deepEqual(kinds(r), ['use-after-free']);
  assert.deepEqual(r.read, { value: null });
  const w = last([malloc('p', 16), assign('q', 'p'), free('p'), malloc('r', 16), write('r', 0, 5), write('q', 0, 99)]);
  assert.equal(w.blocks[0].alloc.cells[0], 5, 'the dangling write is not performed');
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p', 1), free('p'), read('q', 0)])), ['use-after-free']);
});

test('out of bounds: past the requested size (even inside padding), past the block, before the start', () => {
  for (const i of [3, 4, 8, -1]) {
    const s = last([malloc('p', 12), write('p', i, 1)]);
    assert.deepEqual(kinds(s), ['overflow'], `p[${i}]`);
    assert.ok(s.blocks[0].alloc.cells.every(c => c === null), 'the write is not performed');
  }
  assert.match(last([malloc('p', 12), write('p', 3, 1)]).diags[0].text, /padding/);
  assert.match(last([malloc('p', 12), write('p', 8, 1)]).diags[0].text, /next block/);
  assert.match(last([malloc('p', 12), write('p', -1, 1)]).diags[0].text, /header/);
  assert.deepEqual(kinds(last([malloc('p', 12), write('p', 2, 1)])), []);
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p', 3), read('q', 1)])), ['overflow']);
  assert.deepEqual(kinds(last([addr('p', 'x'), write('p', 1, 1)])), ['overflow']);
});

test('NULL dereference is diagnosed, not executed', () => {
  assert.deepEqual(kinds(last([nul('p'), write('p', 0, 1)])), ['null-deref']);
  assert.deepEqual(kinds(last([malloc('p', 300), read('p', 0)])), ['null-deref']);
});

test('leaks: losing the last pointer, and blocks still allocated at the end', () => {
  assert.deepEqual(kinds(last([malloc('p', 16), malloc('p', 32)])), ['leak']);
  assert.deepEqual(kinds(last([malloc('p', 16), nul('p')])), ['leak']);
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p'), nul('p')])), [], 'q still points to it');
  assert.deepEqual(kinds(last([malloc('p', 16), assign('q', 'p'), nul('p'), nul('q')])), ['leak']);
  assert.deepEqual(kinds(last([malloc('p', 16), assign('p', 'p', 1)])), [], 'an interior pointer still reaches it');
  assert.deepEqual(kinds(last([malloc('p', 16), free('p'), nul('p')])), [], 'freed first: no leak');
  const e = end([malloc('p', 16), malloc('q', 20), free('p')]);
  assert.deepEqual(kinds(e), ['leak-at-exit']);
  assert.match(e.diags[0].text, /20 bytes in total/);
  assert.deepEqual(kinds(end([malloc('p', 16), free('p')])), []);
});

test('steps: one before the program, one per operation, one for the end; C lines and the C program', () => {
  const ops = H.HEAP_PRESETS.basics.ops;
  const s = run(ops);
  assert.equal(s.length, ops.length + 2);
  assert.equal(s[1].c, 'p = malloc(16);');
  assert.deepEqual(s[1].changed, ['p']);
  assert.equal(H.cLine(read('p', 2)), 'printf("%d\\n", p[2]);');
  assert.equal(H.cLine(assign('q', 'p', 2)), 'q = p + 2;');
  const c = H.toC([addr('p', 'x'), malloc('q', 4)]);
  assert.match(c, /int x = 0;\n {4}int \*p = NULL, \*q = NULL;\n {4}p = &x;\n {4}q = malloc\(4\);/);
  for (const name of ['basics', 'realloc', 'leak', 'double-free', 'use-after-free', 'overflow']) assert.ok(H.HEAP_PRESETS[name], name);
});

/* ---------- the same scenarios under AddressSanitizer ---------- */

const SCENARIOS = {
  ...Object.fromEntries(Object.entries(H.HEAP_PRESETS).map(([k, p]) => [`preset ${k}`, p.ops])),
  'double free': [malloc('p', 16), free('p'), free('p')],
  'double free via realloc': [malloc('p', 16), free('p'), realloc('p', 'p', 32)],
  'free of a stack address': [addr('p', 'x'), free('p')],
  'realloc of a stack address': [addr('p', 'x'), realloc('p', 'p', 32)],
  'free into the middle': [malloc('p', 16), assign('q', 'p', 1), free('q'), free('p')],
  // Offsets 1 and 3 (4 and 12 bytes in). At exactly 8 bytes in (p + 2) gcc 13's ASan labels the same bug
  // "attempting double-free" instead, so that offset is not used to compare classes.
  'realloc from the middle': [malloc('p', 16), assign('q', 'p', 3), realloc('q', 'q', 32), free('p')],
  'read after free': [malloc('p', 16), free('p'), read('p', 0)],
  'write after free through alias': [malloc('p', 16), assign('q', 'p'), free('p'), write('q', 1, 3)],
  'stale pointer after realloc moved': [malloc('p', 16), malloc('q', 16), assign('r', 'p'), realloc('p', 'p', 64), read('r', 0), free('p'), free('q')],
  'overflow into padding': [malloc('p', 10), write('p', 2, 1), free('p')],
  'overflow one past': [malloc('p', 16), write('p', 4, 1), free('p')],
  'underflow': [malloc('p', 16), write('p', -1, 1), free('p')],
  'overflow read': [calloc('p', 3, 4), read('p', 3), free('p')],
  'stack overflow': [addr('p', 'x'), write('p', 1, 1)],
  'null write': [malloc('p', 16), free('p'), nul('p'), write('p', 0, 1)],
  'leak by overwrite': [malloc('p', 16), malloc('p', 32), free('p')],
  'leak by NULL': [malloc('p', 16), nul('p')],
  'leak at exit': [malloc('p', 16), malloc('q', 8), free('q')],
  'realloc failure leak': [malloc('p', 16), write('p', 0, 1), realloc('p', 'p', 32, true)],
  'realloc failure with tmp: clean': [malloc('p', 16), realloc('tmp', 'p', 32, true), free('p')],
  'grow in place: clean': [malloc('p', 16), write('p', 3, 1), realloc('p', 'p', 64), read('p', 3), free('p')],
  'calloc read: clean': [calloc('p', 4, 4), read('p', 3), free('p')],
  'uninitialised read: ASan is silent': [malloc('p', 16), read('p', 1), free('p')],
  'alias then single free: clean': [malloc('p', 16), assign('q', 'p'), write('q', 0, 1), free('p'), nul('p'), nul('q')],
  'free(NULL): clean': [free('p'), malloc('p', 4), free('p')],
};

let asan = false;
try {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'asan-probe-'));
  fs.writeFileSync(path.join(d, 'a.c'), 'int main(void){return 0;}\n');
  execFileSync('gcc', ['-fsanitize=address', 'a.c', '-o', 'a'], { cwd: d, stdio: 'ignore' });
  asan = spawnSync(path.join(d, 'a')).status === 0;
  fs.rmSync(d, { recursive: true, force: true });
} catch { asan = false; }

test('every scenario: the first error the model reports is the class AddressSanitizer reports', { skip: !asan && 'gcc with -fsanitize=address is not available' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heapsim-'));
  try {
    let n = 0;
    for (const [name, ops] of Object.entries(SCENARIOS)) {
      const steps = run(ops);
      const first = steps.flatMap(s => s.diags).find(d => d.asan && d.severity === 'error');
      const src = H.toC(ops, { realFailure: true });
      const file = path.join(dir, `s${n}.c`), exe = path.join(dir, `s${n++}`);
      fs.writeFileSync(file, src);
      const cc = spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-g', '-O0', '-fsanitize=address', file, '-o', exe], { encoding: 'utf8' });
      assert.equal(cc.status, 0, `${name}: compile failed\n${cc.stderr}`);
      const r = spawnSync(exe, [], { encoding: 'utf8', timeout: 20000, env: { ...process.env, ASAN_OPTIONS: 'allocator_may_return_null=1:detect_leaks=1' } });
      const reported = /ERROR: (AddressSanitizer|LeakSanitizer)/.test(r.stderr);
      if (first) {
        assert.ok(r.stderr.includes(first.asan), `${name}: model says "${first.asan}" (${first.kind}), ASan said:\n${r.stderr.split('\n').slice(0, 3).join('\n')}\n${src}`);
        assert.notEqual(r.status, 0, name);
      } else {
        assert.ok(!reported, `${name}: model found no error, ASan said:\n${r.stderr}\n${src}`);
        assert.equal(r.status, 0, name);
      }
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
