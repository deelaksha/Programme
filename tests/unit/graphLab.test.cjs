// Graph lab: the lesson's real C programs (lib/lessons/graphs.ts) are compiled with AddressSanitizer and UBSan and
// run on hundreds of graphs (a fixed seed, plus boundary cases: one vertex, no edges, parallel edges, unreachable
// vertices, a start with no edges, negative weights for Dijkstra). The model's output must equal the program's exactly:
// visit order, dist[], parent[] (through the printed paths), discovery/finish times and every counter.
// Mutation checks prove the comparison can fail: a C variant with head insertion and one with another tie rule must
// disagree with the model somewhere.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const G = require(`${process.env.LIB}/graphLab.js`);
const { LESSONS } = require(`${process.env.LIB}/lessons.js`);

const lesson = LESSONS.find(l => l.id === 'graphs');
const exampleCode = id => {
  const b = lesson.blocks.find(x => x.t === 'example' && x.id === id);
  assert.ok(b, `example ${id} is missing`);
  return b.code;
};
const PROGRAMS = { list: 'graphs-represent', matrix: 'graphs-represent', bfs: 'graphs-bfs', dfs: 'graphs-dfs', dijkstra: 'graphs-dijkstra' };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'graphlab-'));
const built = new Map();
function compile(name, src) {
  if (built.has(name)) return built.get(name);
  fs.writeFileSync(path.join(dir, `${name}.c`), src);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', `${name}.c`, '-o', name], { cwd: dir });
  const bin = path.join(dir, name);
  built.set(name, bin);
  return bin;
}
function exec(bin, input) {
  const r = spawnSync(bin, { input, encoding: 'utf8', env: { ...process.env, ASAN_OPTIONS: 'detect_leaks=1' } });
  return { out: r.stdout, err: r.stderr, status: r.status };
}

/* mulberry32: a small deterministic PRNG */
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const L = v => String.fromCharCode(65 + v);

/** Edge-list texts as a learner would type them, with directed flag and start. */
function cases(negative) {
  const out = [
    { text: '', directed: false, start: 'A' },                         // one vertex, no edges
    { text: '', directed: true, start: 'C' },                          // three vertices, none joined
    { text: 'A B', directed: false, start: 'A' },
    { text: 'A B', directed: true, start: 'B' },                       // start can reach nothing
    { text: 'A B 4, A B 7, B A 2', directed: true, start: 'A' },       // parallel and opposite edges
    { text: 'A B 4, A B 7', directed: false, start: 'B' },
    { text: 'A B, A C, B D, C D, D E, E F', directed: false, start: 'A' },
    { text: 'A B, C A, B D', directed: true, start: 'A' },             // C and E unreachable (start E widens n)
    { text: 'A B, C A, B D', directed: true, start: 'E' },
    { text: 'A B 4, A C 1, C B 2, B D 5, C D 8, D E 3', directed: false, start: 'A' },
    { text: 'A B 1, A C 1, B D 1, C D 1', directed: true, start: 'A' }, // ties for Dijkstra
    { text: 'H A 3, G B 2, F C 1', directed: false, start: 'D' },       // the start is isolated in the middle
    { text: 'A B, B C, C D, D E, E F, F G, G H, H A', directed: true, start: 'C' },
  ];
  if (negative) out.push({ text: 'A B 2, A C 3, C B -2, B D 1', directed: true, start: 'A' }, { text: 'A B 5, B C -3, A C 1, C D 2', directed: true, start: 'A' });
  const r = rng(negative ? 20261224 : 1234567);
  for (let i = 0; i < 140; i++) {
    const n = 1 + Math.floor(r() * 8), m = Math.floor(r() * 15), edges = [];
    for (let j = 0; j < m && n > 1; j++) {
      const a = Math.floor(r() * n); let b = Math.floor(r() * (n - 1)); if (b >= a) b++;
      const w = negative && r() < 0.15 ? -1 - Math.floor(r() * 5) : 1 + Math.floor(r() * 9);
      edges.push(`${L(a)} ${L(b)}${r() < 0.2 && !negative ? '' : ` ${w}`}`);
    }
    out.push({ text: edges.join(', '), directed: r() < 0.5, start: L(Math.floor(r() * n)) });
  }
  return out;
}

function compare(preset, bin, list) {
  let n = 0;
  for (const c of list) {
    const g = G.parseGraph(c.text, c.directed, c.start);
    assert.ok(!('error' in g), `${c.text}: ${g.error}`);
    const model = G.run(preset, g);
    const real = exec(bin, G.toStdin(g));
    assert.equal(real.status, 0, `${preset} ${c.text}: exit ${real.status}\n${real.err}`);
    assert.equal(real.err, '', `${preset} ${c.text}: sanitizer report\n${real.err}`);
    assert.equal(model.output, real.out, `${preset} on "${c.text}" (${c.directed ? 'directed' : 'undirected'}, start ${c.start})`);
    const last = model.steps[model.steps.length - 1];
    assert.equal(last.out, model.output, `${preset}: the last step shows the whole output`);
    const lines = model.code.split('\n').length;
    for (const s of model.steps) assert.ok(s.line >= 0 && s.line < lines && s.state.length === g.n);
    n++;
  }
  return n;
}

test('the lab shows exactly the C code of the lesson examples', () => {
  assert.ok(lesson, 'the graphs lesson is registered');
  assert.ok(exampleCode('graphs-represent').includes(G.C_FILL_MATRIX) && exampleCode('graphs-represent').includes(G.C_READER));
  assert.ok(exampleCode('graphs-bfs').includes(G.C_BFS));
  assert.ok(exampleCode('graphs-dfs').includes(G.C_DFS));
  assert.ok(exampleCode('graphs-dijkstra').includes(G.C_DIJKSTRA));
  for (const p of G.PRESETS) assert.ok(!('error' in G.parseGraph(p.text, p.directed, p.start)), p.id);
});

for (const preset of ['list', 'matrix', 'bfs', 'dfs', 'dijkstra']) {
  test(`${preset}: model output equals the compiled lesson program on ${preset === 'dijkstra' ? 'non-negative and negative' : 'many'} graphs`, () => {
    const bin = compile(PROGRAMS[preset], exampleCode(PROGRAMS[preset]));
    let n = compare(preset, bin, cases(false));
    if (preset === 'dijkstra') n += compare(preset, bin, cases(true));
    assert.ok(n >= 150, `${n} graphs`);
  });
}

test('input validation', () => {
  for (const bad of ['A', 'A B C', 'A I', 'A A', 'A B 0', 'A B 100', '1 2']) assert.ok('error' in G.parseGraph(bad, false, 'A'), bad);
  assert.ok('error' in G.parseGraph(Array(17).fill('A B').join(','), false, 'A'));
  assert.ok('error' in G.parseGraph('A B', false, 'Z'));
  const g = G.parseGraph('a b 4\nb c', true, 'a');
  assert.deepEqual(g, { n: 3, directed: true, start: 0, edges: [{ a: 0, b: 1, w: 4 }, { a: 1, b: 2, w: 1 }] });
  assert.equal(G.toStdin(g), '3 d A\nA B 4\nB C 1\n');
});

test('mutation sanity: a wrong neighbour order or tie rule is caught', () => {
  // 1. head insertion (lists in reverse input order) in the real BFS and DFS programs
  const headInsert = src => src.replace(/    e->next = NULL;\n    if \(g->tail\[from\] != NULL\)\n        g->tail\[from\]->next = e;\n    else\n        g->head\[from\] = e;\n    g->tail\[from\] = e;/,
    '    e->next = g->head[from];\n    g->head[from] = e;\n    g->tail[from] = e;');
  for (const preset of ['bfs', 'dfs']) {
    const src = headInsert(exampleCode(PROGRAMS[preset]));
    assert.notEqual(src, exampleCode(PROGRAMS[preset]), 'the mutation applies');
    const bin = compile(`${preset}-head`, src);
    assert.throws(() => compare(preset, bin, cases(false)), assert.AssertionError, `${preset}: head insertion must disagree with the model`);
  }
  // 2. Dijkstra choosing the later vertex on a tie (<= instead of <)
  const src = exampleCode(PROGRAMS.dijkstra).replace('dist[v] < dist[u]))', 'dist[v] <= dist[u]))');
  assert.notEqual(src, exampleCode(PROGRAMS.dijkstra));
  assert.throws(() => compare('dijkstra', compile('dij-tie', src), cases(false)), assert.AssertionError);
  // 3. a model fed the edges in reverse order disagrees with the real program
  const bin = compile(PROGRAMS.bfs, exampleCode(PROGRAMS.bfs));
  const g = G.parseGraph('A B, A C, B D, C D', false, 'A');
  const rev = { ...g, edges: [...g.edges].reverse() };
  assert.notEqual(G.run('bfs', rev).output, exec(bin, G.toStdin(g)).out);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
