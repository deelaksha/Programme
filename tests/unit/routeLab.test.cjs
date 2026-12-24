// Routing-table lab: the model (lib/routeLab.ts) must print exactly what the project's C program prints, for random
// route sets, lookups, deletions and invalid lines with fixed seeds (including /0 and /32), and the C it shows must be
// the project's own functions. The C is built with AddressSanitizer and UBSan, so a leak or a bad access fails too.
// A deliberately wrong C (first match instead of longest, no pruning) must disagree with the model.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const R = require(`${process.env.LIB}/routeLab.js`);
const { LESSONS } = require(`${process.env.LIB}/lessons.js`);

const gcc = spawnSync('gcc', ['--version']).status === 0;
const ex = LESSONS.find(l => l.id === 'projects').blocks.find(b => b.t === 'exercise' && b.id === 'project-routing-table-ex');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'routelab-'));
const build = (name, src, san = true) => {
  fs.writeFileSync(path.join(dir, name + '.c'), src);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-g', ...(san ? ['-fsanitize=address,undefined', '-fno-sanitize-recover=all'] : []), name + '.c', '-o', name], { cwd: dir });
  return input => execFileSync(path.join(dir, name), { input, encoding: 'utf8', maxBuffer: 1 << 26 });
};

/* mulberry32: a small seeded generator, so every run tests the same scripts */
function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}
const BLOCKS = [[0x0a000000, 8], [0xac100000, 12], [0xc0a80000, 16], [0xc0000200, 24], [0xc6336400, 24], [0xcb007100, 24]];
function randomScript(seed, n) {
  const r = rng(seed), int = k => Math.floor(r() * k), pick = a => a[int(a.length)];
  const added = [], lines = [];
  const prefix = () => {
    if (r() < 0.06) return [0, 0];
    const [base, bl] = pick(BLOCKS), len = r() < 0.15 ? 32 : bl + int(33 - bl);
    return [((base | (Math.floor(r() * 2 ** 32) & ~R.mask(bl))) & R.mask(len)) >>> 0, len];
  };
  const addr = () => {
    if (added.length && r() < 0.6) { const [net, len] = pick(added); const a = (net | (Math.floor(r() * 2 ** 32) & ~R.mask(len))) >>> 0; return r() < 0.2 ? (a ^ (1 << int(32))) >>> 0 : a; }
    if (r() < 0.05) return pick([0, 0xffffffff]);
    const [base, bl] = pick(BLOCKS); return (base | (Math.floor(r() * 2 ** 32) & ~R.mask(bl))) >>> 0;
  };
  const P = ([net, len]) => `${R.fmtAddr(net)}/${len}`;
  for (let i = 0; i < n; i++) {
    const x = r();
    if (x < 0.35) { const p = prefix(); added.push(p); lines.push(`add ${P(p)}${r() < 0.5 ? ' via' : ''} h${int(50)}`); }
    else if (x < 0.42 && added.length) lines.push(`add ${P(pick(added))} r${i}`);
    else if (x < 0.55) lines.push(`del ${P(added.length && r() < 0.7 ? pick(added) : prefix())}`);
    else if (x < 0.8) lines.push(`lookup ${R.fmtAddr(addr())}`);
    else if (x < 0.85) lines.push(`why ${R.fmtAddr(addr())}`);
    else if (x < 0.88) lines.push(`check ${R.fmtAddr(addr())}`);
    else if (x < 0.9) lines.push('check');
    else if (x < 0.93) lines.push('show');
    else lines.push(pick(['add 10.0.0.1/8 X', 'add 10.0.0.0/33 X', 'add 300.1.1.1/8 X', 'del 10.0.0.0', 'lookup 10.0.0', 'lookup 01.2.3.4', 'frob', '# comment', '', 'add 10.0.0.0/8', 'why', 'check 1 2', 'add 192.0.2.0/24 ' + 'x'.repeat(40), 'lookup ' + 'z'.repeat(300), 'del 0.0.0.0/0', 'add 0.0.0.0/0 via D', ' show \r', 'show extra']));
  }
  return lines.join('\n') + (r() < 0.8 ? '\n' : '');
}

test('the lab shows the project solution\'s own insert, lookup and delete_route', () => {
  assert.ok(ex, 'project-routing-table-ex exists');
  assert.ok(ex.solution.includes(R.CODE), 'lib/routeLab.ts CODE must appear verbatim in the solution');
});

test('presets parse and step through every operation', () => {
  for (const p of R.PRESETS) {
    const routes = R.parseRoutes(p.routes), ops = R.parseOps(p.ops);
    assert.ok(!('error' in routes) && !('error' in ops), p.id);
    const steps = R.buildSteps(routes.routes, ops.ops);
    assert.ok(steps.length > ops.ops.length, p.id);
    ops.ops.forEach((_, i) => assert.ok(steps.some(s => s.op === i), `${p.id}: op ${i} has steps`));
    for (const s of steps) assert.ok(s.line >= -1 && s.line < R.CODE_LINES.length);
  }
  assert.ok('error' in R.parseRoutes('10.0.0.1/8 via A'));
  assert.ok('error' in R.parseOps('lookup 10.0.0'));
  assert.ok('error' in R.parseOps(''));
});

test('model output equals the real program on random scripts (ASan + UBSan)', { skip: !gcc && 'gcc not installed' }, () => {
  const run = build('rt', ex.solution);
  const fixed = ['', 'show\n', 'add 0.0.0.0/0 D\nadd 0.0.0.0/0 E\nwhy 10.0.0.1\ndel 0.0.0.0/0\ndel 0.0.0.0/0\nshow\n',
    'add 192.0.2.255/32 H\nwhy 192.0.2.255\ncheck\ndel 192.0.2.255/32\nshow\n', ex.tests.filter(t => !t.fn).map(t => t.stdin).join('\n'),
    'add 10.0.0.0/8 A\n' + 'x'.repeat(254) + '\n' + 'y'.repeat(255) + '\nshow', 'add 10.0.0.0/8 A\nlookup 10.1.1.1'];
  let n = 0;
  for (const s of fixed) { assert.equal(R.runProgram(s), run(s), JSON.stringify(s.slice(0, 80))); n++; }
  for (let seed = 1; seed <= 60; seed++) { const s = randomScript(seed, 30 + seed * 4); assert.equal(R.runProgram(s), run(s), `seed ${seed}`); n++; }
  assert.ok(n > 60);
});

test('lab steps end with the program\'s output, and each lookup with its answer', { skip: !gcc && 'gcc not installed' }, () => {
  const run = build('rt2', ex.solution);
  for (let seed = 100; seed < 160; seed++) {
    const r = rng(seed), int = k => Math.floor(r() * k);
    const routes = [];
    for (let i = 0, m = int(10); i < m; i++) {
      const [base, bl] = BLOCKS[int(BLOCKS.length)], len = r() < 0.1 ? 0 : r() < 0.2 ? 32 : bl + int(33 - bl);
      routes.push({ net: ((base | (Math.floor(r() * 2 ** 32) & ~R.mask(bl))) & R.mask(len)) >>> 0, len, hop: 'h' + i });
    }
    const ops = [];
    for (let i = 0, m = 1 + int(6); i < m; i++) {
      const x = r(), rt = routes.length ? routes[int(routes.length)] : { net: 0x0a000000, len: 8, hop: 'z' };
      if (x < 0.5) { const a = (rt.net | (Math.floor(r() * 2 ** 32) & ~R.mask(rt.len))) >>> 0; ops.push({ kind: 'lookup', addr: a, text: '' }); }
      else if (x < 0.75) ops.push({ kind: 'del', net: rt.net, len: rt.len, text: '' });
      else ops.push({ kind: 'add', net: rt.net, len: Math.min(32, rt.len), hop: 'n' + i, text: '' });
    }
    const steps = R.buildSteps(routes, ops);
    const real = run(R.toScript(routes, ops)).split('\n').slice(0, -2);    // drop "freed N nodes" and the final ''
    const expected = real.slice(real.length - ops.length);
    assert.deepEqual(steps.at(-1).output, expected, `seed ${seed}`);
    // every step's node count matches its snapshot, and the counters balance
    for (const s of steps) { assert.equal(s.counters.nodes, s.nodes.length); assert.equal(s.counters.allocs - s.counters.frees, s.nodes.length); }
    // a lookup's last step names the route the program printed
    ops.forEach((o, i) => {
      if (o.kind !== 'lookup') return;
      const last = steps.filter(s => s.op === i).at(-1);
      const hop = last.best === null ? null : last.nodes.find(n => n[0] === last.best)[1];
      assert.equal(`${R.fmtAddr(o.addr)} -> ${R.match(o.addr, last.best?.length ?? 0, hop)}`, expected[i], `seed ${seed} op ${i}`);
      assert.equal(last.oracle, expected[i].split(' -> ')[1]);
    });
  }
});

test('sanity: a wrong C program disagrees with the model', { skip: !gcc && 'gcc not installed' }, () => {
  const first = ex.solution.replace('        if (n->has_route) {\n            best = n;', '        if (n->has_route && best == NULL) {\n            best = n;');
  const noPrune = ex.solution.replace('        if (n->has_route || n->child[0] != NULL || n->child[1] != NULL)\n            break;', '        break;');
  assert.notEqual(first, ex.solution);
  assert.notEqual(noPrune, ex.solution);
  for (const [name, src] of [['m1', first], ['m2', noPrune]]) {
    const run = build(name, src, false);
    let differs = 0;
    for (let seed = 1; seed <= 20; seed++) { const s = randomScript(seed, 80); if (R.runProgram(s) !== run(s)) differs++; }
    assert.ok(differs > 0, `${name} must be caught`);
  }
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
