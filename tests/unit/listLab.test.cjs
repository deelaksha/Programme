// Linear structures lab: the model in lib/listLab.ts must print exactly what the eight real C programs print
// (compiled with gcc -std=c17 and AddressSanitizer + UBSan, leak checking on) for the presets, hand-picked boundary
// sequences (empty, one element, full, growth, wraparound, missing values, duplicates) and seeded random sequences.
// A deliberately broken program and a deliberately broken model must both be caught by the same comparison.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const M = require(`${process.env.LIB}/listLab.js`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'listlab-'));
const ENV = { ...process.env, ASAN_OPTIONS: 'detect_leaks=1:abort_on_error=0', UBSAN_OPTIONS: 'halt_on_error=1' };
function build(name, src) {
  fs.writeFileSync(path.join(dir, `${name}.c`), src);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', `${name}.c`, '-o', name], { cwd: dir, stdio: 'pipe' });
  return path.join(dir, name);
}
const run = (bin, stdin) => spawnSync(bin, { input: stdin, encoding: 'utf8', env: ENV, timeout: 10000 });

/** Deterministic pseudo-random numbers (mulberry32). */
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const parse = (p, text) => { const r = M.parseOps(p, text); if ('error' in r) throw new Error(`${p}: ${r.error}`); return r.ops; };

const EDGE = {
  vector: ['', 'shrink', 'remove 0', 'find 1', 'insert 0 5', 'insert 1 5', 'insert -1 5', 'push 1, remove 0, remove 0, shrink, shrink, push 2',
    'push 1, push 2, push 3, push 4, push 5, insert 0 0, insert 6 6, insert 3 9, remove 7, remove 3, remove 0, remove 5, find 6, find 9',
    'push 4, push 4, push 4, find 4, remove 1, shrink, push 4, shrink'],
  slist: ['', 'reverse', 'delete 1', 'find 1', 'insert_after 1 2', 'push_back 1', 'push_front 1, delete 1, delete 1, push_back 2, reverse',
    'push_back 1, push_back 2, push_back 3, delete 3, delete 1, delete 2, reverse', 'push_front 5, push_front 5, push_front 5, delete 5, find 5, insert_after 5 6, reverse, delete 6'],
  dlist: ['', 'pop_front', 'pop_back', 'delete 1', 'push_front 1, pop_back', 'push_back 1, pop_front', 'push_back 1, push_back 1, delete 1, delete 1, delete 1',
    'push_front 3, push_front 2, push_front 1, push_back 4, delete 4, delete 1, pop_back, pop_front, pop_front'],
  circular: ['', 'tick', 'remove 1', 'remove 0', 'add 1, remove 1, tick, add 2', 'add 1, remove 5, add 2, add 3, remove 7, tick, remove 1, remove 1',
    'add 1, add 2, add 3, add 4, add 5, add 6, add 7, remove 3, remove 3, remove 3, remove 3, remove 3, remove 3, remove 3', 'add 1, add 2, tick, tick, tick, remove -2, remove 2'],
  stack: ['', 'pop', 'peek', 'push 1, push 2, push 3, push 4, push 5, push 6, peek, pop, pop, pop, pop, pop, pop, push 7'],
  queue: ['', 'dequeue', 'peek', 'enqueue 1, dequeue, enqueue 2, peek, dequeue, dequeue, enqueue 3', 'enqueue 1, enqueue 1, enqueue 1, dequeue, peek'],
  ring: ['', 'get', 'put_overwrite 1', 'put 1, put 2, put 3, put 4, put 5, get, put 6, get, get, get, get, get',
    'put_overwrite 1, put_overwrite 2, put_overwrite 3, put_overwrite 4, put_overwrite 5, put_overwrite 6, put_overwrite 7, put_overwrite 8, put_overwrite 9, get, get, put 1, put 2, put 3'],
  deque: ['', 'pop_front', 'pop_back', 'push_front 1', 'push_front 1, push_front 2, push_front 3, push_front 4, push_front 5, pop_back, pop_back, pop_back, pop_back, pop_back, pop_back',
    'push_back 1, push_back 2, pop_front, pop_front, push_back 3, push_back 4, push_back 5, push_front 6, push_back 7, push_front 8, pop_back, pop_front'],
};

function randomOps(p, r, n) {
  const cmds = Object.entries(M.COMMANDS[p]);
  const out = [];
  for (let i = 0; i < n; i++) {
    // pushes twice as likely as the rest, so structures grow past their capacity
    const pool = cmds.flatMap(c => (/push|add|enqueue|put|insert/.test(c[0]) ? [c, c] : [c]));
    const [name, argc] = pool[Math.floor(r() * pool.length)];
    const args = Array.from({ length: argc }, () => Math.floor(r() * 9) - (name === 'insert' || name === 'remove' ? 1 : 0));
    out.push([name, ...args].join(' '));
  }
  return out.join(', ');
}

const bins = {};
test('every program compiles warning-free with the sanitizers', () => {
  for (const p of Object.keys(M.PROGRAMS)) bins[p] = build(p, M.fullSource(p));
});

test('the model prints exactly what the real programs print', () => {
  let n = 0;
  for (const p of Object.keys(M.PROGRAMS)) {
    const seqs = [...M.PRESETS.filter(x => x.id === p).map(x => x.ops), ...EDGE[p]];
    const r = rng(1000 + p.length);
    for (let k = 0; k < 40; k++) seqs.push(randomOps(p, r, 1 + Math.floor(r() * 30)));
    for (const text of seqs) {
      const ops = parse(p, text);
      const res = run(bins[p], M.toStdin(ops));
      assert.equal(res.status, 0, `${p} [${text}] exit ${res.status}\n${res.stderr}`);
      assert.equal(res.stderr, '', `${p} [${text}] sanitizer report`);
      const steps = M.simulate(p, ops);
      assert.equal(M.output(steps), res.stdout, `${p} [${text}]`);
      assert.equal(steps.length, ops.length + 2, `${p}: one step per command plus start and end`);
      n++;
    }
  }
  assert.ok(n > 350, `only ${n} sequences`);
});

test('every step is consistent: lines exist, lists have no lost nodes, arrays match their counts', () => {
  for (const p of Object.keys(M.PROGRAMS)) {
    const lines = M.PROGRAMS[p].funcs.split('\n').length;
    const r = rng(7 + p.length);
    for (let k = 0; k < 30; k++) {
      for (const s of M.simulate(p, parse(p, randomOps(p, r, 25)))) {
        for (const l of s.lines) assert.ok(l >= 1 && l <= lines, `${p}: line ${l}`);
        assert.ok(s.note.length > 10, `${p}: a note for ${s.title}`);
        if (s.state.kind === 'nodes') {
          const real = s.state.nodes.filter(x => x.id !== 0).length;
          assert.equal(M.order(s.state).length, real, `${p} ${s.title}: every allocated node is reachable`);
        } else {
          assert.equal(s.state.cells.length, s.state.cap);
          assert.equal(s.state.cells.filter(v => v !== null).length, s.state.size, `${p} ${s.title}: occupied cells = size`);
        }
      }
    }
  }
});

test('mutations are caught: a broken program and a broken model both fail the comparison', () => {
  const differs = (p, bin, model) => {
    const r = rng(42);
    const seqs = [...EDGE[p], ...Array.from({ length: 30 }, () => randomOps(p, r, 20))];
    return seqs.some(text => { const ops = parse(p, text); const res = run(bin, M.toStdin(ops)); return res.status !== 0 || res.stderr !== '' || res.stdout !== model(ops); });
  };
  const good = p => ops => M.output(M.simulate(p, ops));
  // the queue forgets to reset tail when it empties: a use after free the comparison must notice
  const q = M.fullSource('queue').replace('        q->tail = NULL;         /* now empty: tail must not dangle */\n', '');
  assert.notEqual(q, M.fullSource('queue'));
  assert.ok(differs('queue', build('queue_bad', q), good('queue')), 'dangling tail not caught');
  // the ring buffer forgets to wrap the head index
  const g = M.fullSource('ring').replace('r->head = (r->head + 1) % RING_CAP;\n    r->count--;', 'r->head = r->head + 1;\n    r->count--;');
  assert.notEqual(g, M.fullSource('ring'));
  assert.ok(differs('ring', build('ring_bad', g), good('ring')), 'missing wraparound not caught');
  // the vector grows by one element instead of doubling
  const v = M.fullSource('vector').replace('2 * v->cap : 1', 'v->cap + 1 : 1');
  assert.ok(differs('vector', build('vector_bad', v), good('vector')), 'grow-by-one not caught');
  // a model that forgets to count the visits of a failed search
  const badModel = ops => good('slist')(ops).replace(/visits (\d+)/, (_, n) => `visits ${Number(n) - 1}`);
  assert.ok(differs('slist', bins.slist, badModel), 'wrong model not caught');
});

test('commands are validated', () => {
  assert.match(M.parseOps('stack', 'push').error, /takes one number/);
  assert.match(M.parseOps('stack', 'push 1 2').error, /takes one number/);
  assert.match(M.parseOps('stack', 'enqueue 1').error, /not a command/);
  assert.match(M.parseOps('vector', 'push x').error, /whole number/);
  assert.match(M.parseOps('vector', 'push 123456').error, /whole number/);
  assert.match(M.parseOps('ring', Array(41).fill('get').join(',')).error, /At most 40/);
  assert.deepEqual(M.parseOps('vector', ' push 1 ;insert  0 -2\n\nshrink ,').ops.map(o => o.text), ['push 1', 'insert 0 -2', 'shrink']);
  assert.deepEqual(M.parseOps('queue', '').ops, []);
  for (const p of M.PRESETS) assert.ok(!('error' in M.parseOps(p.id, p.ops)), p.id);
  assert.equal(new Set(M.PRESETS.map(p => p.id)).size, 8);
});

test('the lab shows the same C as the lesson examples', () => {
  let LESSONS;
  try { ({ LESSONS } = require(`${process.env.LIB}/lessons.js`)); } catch { return; }
  const lesson = LESSONS.find(l => l.id === 'linear-structures');
  if (!lesson) return;   // not wired into the course yet
  const codes = new Set(lesson.blocks.filter(b => b.t === 'example').map(b => b.code));
  for (const p of Object.keys(M.PROGRAMS)) assert.ok(codes.has(M.fullSource(p)), `no example in the lesson runs the ${p} program`);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
