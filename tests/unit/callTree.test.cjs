const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { callTree, countCalls, maxDepth } = require(`${process.env.LIB}/callTree.js`);

test('call tree of the recorded factorial trace: one nested call per level', () => {
  const t = JSON.parse(fs.readFileSync('public/traces/functions-trace-fact.json', 'utf8'));
  const root = callTree(t.steps);
  assert.equal(root.fn, 'main');
  // the deepest stack in the trace equals the tree depth
  assert.equal(maxDepth(root), Math.max(...t.steps.map(s => s.frames.length)) - t.steps[0].frames.length + 1);
  let n = root.kids[0], chain = 0;
  while (n) { assert.equal(n.fn, 'fact'); assert.equal(n.args, `n = ${4 - chain}`); chain++; n = n.kids[0]; }
  assert.equal(chain, 4);   // fact(4) → fact(3) → fact(2) → fact(1)
});

test('call tree of Hanoi: calls counted from frame pushes', () => {
  const t = JSON.parse(fs.readFileSync('public/traces/functions-trace-hanoi.json', 'utf8'));
  const root = callTree(t.steps);
  let pushes = 0;
  for (let k = 1; k < t.steps.length; k++) pushes += Math.max(0, t.steps[k].frames.length - t.steps[k - 1].frames.length);
  assert.equal(countCalls(root) - 1, pushes);
  // every node's range lies inside its parent's
  const walk = (p) => p.kids.forEach(c => { assert.ok(c.from >= p.from && c.to <= p.to); walk(c); });
  walk(root);
});
