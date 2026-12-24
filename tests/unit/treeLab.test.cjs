// Tree lab: the model (lib/treeLab.ts) against the real programs it describes. Each C program (the same source the
// trees lesson runs as examples) is compiled with AddressSanitizer and UBSan and fed hundreds of command lists:
// fixed boundary cases (empty structure, one element, duplicates, deleting what is missing, every delete case, growth
// of the heap's array, shared trie prefixes and pruning) and seeded random lists. The model's printed text, which
// includes every counter, must equal the program's stdout exactly. Mutated programs must fail the same comparison.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const T = require(`${process.env.LIB}/treeLab.js`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'treelab-'));
const built = {};
function build(name, src, sanitize = true) {
  fs.writeFileSync(path.join(dir, `${name}.c`), src);
  execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', ...(sanitize ? ['-fsanitize=address,undefined', '-fno-sanitize-recover=all'] : []), `${name}.c`, '-o', name], { cwd: dir });
  return path.join(dir, name);
}
function runC(exe, ops) {
  const r = spawnSync(exe, [], { input: T.stdinOf(ops), encoding: 'utf8', env: { ...process.env, ASAN_OPTIONS: 'detect_leaks=1' } });
  assert.equal(r.status, 0, `exit ${r.status} for ${ops.join(', ')}\n${r.stderr}`);
  return r.stdout;
}

// seeded random numbers (mulberry32): the same lists on every run
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];

const BOUNDARY = {
  bst: [
    [], ['min', 'max', 'height', 'count', 'preorder', 'inorder', 'postorder', 'levelorder', 'find 5', 'delete 5'],
    ['insert 7', 'find 7', 'delete 7', 'find 7', 'min', 'levelorder'],
    ['insert 5', 'insert 5', 'insert 5', 'count'],
    ['insert 50', 'insert 30', 'insert 70', 'insert 20', 'insert 40', 'insert 60', 'insert 80', 'delete 20', 'delete 70', 'delete 50', 'delete 99', 'inorder', 'preorder'],
    ['insert 1', 'insert 2', 'insert 3', 'insert 4', 'insert 5', 'height', 'find 5', 'delete 1', 'levelorder'],
    ['insert 5', 'insert 4', 'insert 3', 'insert 2', 'insert 1', 'height', 'max', 'delete 5', 'postorder'],
    ['insert -3', 'insert 0', 'insert -999', 'insert 999', 'min', 'max', 'delete 0', 'delete -3', 'inorder'],
    ...T.PRESETS.filter(p => p.kind === 'bst').map(p => T.parseOps('bst', p.ops).ops),
  ],
  heap: [
    [], ['pop', 'peek', 'print'],
    ['push 1', 'pop', 'pop', 'peek'],
    ['push 3', 'push 3', 'push 3', 'pop', 'print'],
    ['push 9', 'push 8', 'push 7', 'push 6', 'push 5', 'push 4', 'push 3', 'push 2', 'push 1', 'print', 'pop', 'pop', 'print'],
    ['heapify 9 8 7 6 5 4 3 2 1', 'print', 'pop', 'print'],
    ['heapify 1', 'heapify 2 0', 'print', 'push -5', 'peek'],
    ...T.PRESETS.filter(p => p.kind === 'heap').map(p => T.parseOps('heap', p.ops).ops),
  ],
  trie: [
    [], ['find a', 'prefix', 'prefix a', 'delete a', 'nodes'],
    ['add a', 'find a', 'delete a', 'nodes', 'find a'],
    ['add car', 'add car', 'add ca', 'find c', 'delete ca', 'find car', 'nodes'],
    ['add care', 'add car', 'delete car', 'find care', 'delete care', 'nodes'],
    ['add abc', 'add abd', 'add ab', 'delete abc', 'delete ab', 'prefix', 'nodes', 'delete zz'],
    ['add zebra', 'add zero', 'add zone', 'prefix z', 'prefix ze', 'prefix x', 'delete zero', 'prefix'],
    ...T.PRESETS.filter(p => p.kind === 'trie').map(p => T.parseOps('trie', p.ops).ops),
  ],
};
function randomOps(kind, r) {
  const n = Math.floor(r() * 30);
  const ops = [];
  const num = () => Math.floor(r() * 40) - 5;
  const word = () => Array.from({ length: 1 + Math.floor(r() * 4) }, () => pick(r, ['a', 'b', 'c', 'r', 't'])).join('');
  for (let i = 0; i < n; i++) {
    if (kind === 'bst') ops.push(pick(r, ['insert', 'insert', 'insert', 'find', 'delete', 'delete']) + ' ' + num(), ...(r() < 0.1 ? [pick(r, T.COMMANDS.bst.alone)] : []));
    else if (kind === 'heap') ops.push(r() < 0.5 ? `push ${num()}` : r() < 0.8 ? 'pop' : r() < 0.9 ? 'print' : `heapify ${Array.from({ length: 1 + Math.floor(r() * 6) }, num).join(' ')}`);
    else ops.push(r() < 0.45 ? `add ${word()}` : r() < 0.6 ? `find ${word()}` : r() < 0.85 ? `delete ${word()}` : r() < 0.95 ? `prefix ${r() < 0.3 ? '' : word()}`.trim() : 'nodes');
  }
  return ops;
}
const cases = kind => {
  const r = rng({ bst: 11, heap: 22, trie: 33 }[kind]);
  return [...BOUNDARY[kind], ...Array.from({ length: 120 }, () => randomOps(kind, r))];
};

for (const kind of ['bst', 'heap', 'trie']) {
  test(`${kind}: the model prints exactly what the real program prints (ASan + UBSan clean)`, () => {
    const exe = build(kind, T.program(kind));
    for (const ops of cases(kind)) {
      const real = runC(exe, ops);
      const m = T.run(kind, ops);
      assert.equal(m.out, real, `ops: ${ops.join(', ')}`);
      // the last step shows the whole output and the final counters
      const last = m.steps[m.steps.length - 1];
      assert.equal(last.out, real);
      assert.deepEqual(last.c, m.c);
    }
  });
}

test('every step is consistent: counters never go down, lines exist, output only grows, nodes are all freed', () => {
  for (const kind of ['bst', 'heap', 'trie']) for (const ops of cases(kind).slice(0, 40)) {
    const m = T.run(kind, ops);
    let prev = null;
    for (const s of m.steps) {
      const code = T.part(kind, s.fn).split('\n');
      assert.ok(s.line >= 0 && s.line < code.length, `${kind} ${s.fn}:${s.line}`);
      if (prev) {
        for (const k of Object.keys(s.c)) assert.ok(s.c[k] >= prev.c[k], `${kind} counter ${k} went down`);
        assert.ok(s.out.startsWith(prev.out), `${kind}: output changed instead of growing`);
        assert.ok(s.op >= prev.op);
      }
      prev = s;
    }
    if (kind !== 'heap') { assert.equal(m.c.allocated, m.c.freed, `${kind} leak in model`); assert.equal(m.steps[m.steps.length - 1].tree, null); }
  }
});

test('the binary layout puts a BST in sorted order from left to right; the text form matches the shape', () => {
  const m = T.run('bst', T.parseOps('bst', 'insert 50, insert 30, insert 70, insert 20, insert 40').ops);
  const tree = m.steps.filter(s => s.op === 4).pop().tree;
  const L = T.layout(tree, true);
  assert.deepEqual([...L.nodes].sort((a, b) => a.x - b.x).map(n => n.label), ['20', '30', '40', '50', '70']);
  assert.equal(L.depth, 2);
  assert.equal(T.treeText(tree, true), '50 (30 (20, 40), 70)');
  const t = T.run('trie', ['add car', 'add cat']);
  const tt = t.steps.filter(s => s.op === 1).pop().tree;
  assert.equal(T.treeText(tt, false), 'root (c (a (r*, t*)))');
  const tl = T.layout(tt, false);
  assert.equal(tl.width, 2);
  assert.equal(tl.nodes.find(n => n.label === 'a').x, 0.5);
  assert.equal(T.treeText(T.heapView([1, 3, 2, 7]), true), '1 (3 (7, -), 2)');
});

test('command lists are validated', () => {
  assert.ok('error' in T.parseOps('bst', 'insert'));
  assert.ok('error' in T.parseOps('bst', 'insert 5000'));
  assert.ok('error' in T.parseOps('bst', 'push 5'));
  assert.ok('error' in T.parseOps('heap', 'heapify'));
  assert.ok('error' in T.parseOps('heap', 'pop 3'));
  assert.ok('error' in T.parseOps('trie', 'add Cat'));
  assert.ok('error' in T.parseOps('trie', 'add c4t'));
  assert.ok('error' in T.parseOps('bst', Array(T.MAX_OPS + 1).fill('min').join(',')));
  assert.deepEqual(T.parseOps('trie', ' add cat ,\nprefix , find  ca ').ops, ['add cat', 'prefix', 'find ca']);
  for (const p of T.PRESETS) assert.ok('ops' in T.parseOps(p.kind, p.ops), p.id);
});

test('mutation check: a wrong program is caught by the same comparison', () => {
  const mutants = [
    ['bst', 'predecessor instead of successor', s => s.replace('struct node *s = bst_min(t->right);\n        t->id = s->id;\n        t->right = bst_delete(t->right, s->id, removed);',
      'struct node *s = bst_max(t->left);\n        t->id = s->id;\n        t->left = bst_delete(t->left, s->id, removed);')],
    ['bst', 'duplicates go right', s => s.replace('else if (c > 0)\n        t->right = bst_insert', 'else\n        t->right = bst_insert')],
    ['heap', 'sift down compares the right child with the left one only', s => s.replace('less(h, right, smallest)', 'less(h, right, left)')],
    ['heap', 'heapify skips the root', s => s.replace('i >= 0; i--)', 'i > 0; i--)')],
    ['trie', 'no pruning', s => s.replace('if (trie_remove(c, w + 1, removed)) {', 'if (trie_remove(c, w + 1, removed) && 0) {')],
  ];
  for (const [kind, what, f] of mutants) {
    const src = f(T.program(kind));
    assert.notEqual(src, T.program(kind), `mutation "${what}" did not apply`);
    const exe = build(`mut-${kind}`, src, false);
    const differs = cases(kind).some(ops => spawnSync(exe, [], { input: T.stdinOf(ops), encoding: 'utf8' }).stdout !== T.run(kind, ops).out);
    assert.ok(differs, `the mutation "${what}" went unnoticed`);
  }
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
