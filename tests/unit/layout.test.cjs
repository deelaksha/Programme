// Struct/union layout model. Hundreds of generated definitions are compiled with gcc (x86-64) and every
// offsetof, sizeof and _Alignof must match the model exactly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = require(`${process.env.LIB}/layout.js`);

test('textbook cases', () => {
  const s = L.layout('struct', [{ name: 'a', type: 'char' }, { name: 'b', type: 'int' }, { name: 'c', type: 'char' }]);
  assert.deepEqual(s.members.map(m => m.offset), [0, 4, 8]);
  assert.equal(s.size, 12); assert.equal(s.align, 4); assert.equal(s.padding, 6);
  assert.deepEqual(s.gaps, [{ offset: 1, size: 3, where: 'internal', after: 'a' }, { offset: 9, size: 3, where: 'tail', after: 'c' }]);
  const u = L.layout('union', [{ name: 'i', type: 'int' }, { name: 'f', type: 'float' }, { name: 'b', type: 'char', dims: [5] }]);
  assert.equal(u.size, 8); assert.equal(u.align, 4); assert.ok(u.members.every(m => m.offset === 0));
  const p = L.layout('struct', [{ name: 'a', type: 'char' }, { name: 'b', type: 'double' }], true);
  assert.equal(p.size, 9); assert.equal(p.align, 1); assert.equal(p.members[1].offset, 1);
  assert.equal(L.layout('struct', [{ name: 'x', type: 'long double' }, { name: 'c', type: 'char' }]).size, 32);
  const r = L.reorderByAlignment([{ name: 'a', type: 'char' }, { name: 'b', type: 'double' }, { name: 'c', type: 'char' }, { name: 'd', type: 'int' }]);
  assert.deepEqual(r.map(m => m.name), ['b', 'd', 'a', 'c']);
  assert.equal(L.layout('struct', r).size, 16);
});

test('declarations and input parsing', () => {
  assert.equal(L.declaration('struct', 'hdr', [{ name: 'v', type: 'uint8_t' }, { name: 'p', type: 'int *', dims: [2, 3] }], true),
    '#include <stdint.h>\n\nstruct __attribute__((packed)) hdr {\n    uint8_t v;\n    int *p[2][3];\n};');
  assert.deepEqual(L.parseDims(''), []);
  assert.deepEqual(L.parseDims('[2][3]'), [2, 3]);
  assert.deepEqual(L.parseDims('4'), [4]);
  assert.equal(L.parseDims('0'), null);
  assert.equal(L.parseDims('a'), null);
  assert.equal(L.isIdentifier('int'), false);
  assert.equal(L.isIdentifier('_x1'), true);
});

// Deterministic pseudo-random definitions.
function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; }
function generate() {
  const r = rng(20261223), pick = a => a[Math.floor(r() * a.length)];
  const defs = [];
  for (let i = 0; i < 240; i++) {
    const kind = i % 3 === 2 ? 'union' : 'struct', packed = i % 5 === 4;
    const n = 1 + Math.floor(r() * 8);
    const members = Array.from({ length: n }, (_, j) => {
      const k = r();
      const dims = k < 0.6 ? [] : k < 0.9 ? [1 + Math.floor(r() * 5)] : [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 4)];
      return { name: `m${j}`, type: pick(L.LTYPE_NAMES), dims };
    });
    defs.push({ tag: `s${i}`, kind, packed, members });
    if (kind === 'struct' && !packed) defs.push({ tag: `s${i}r`, kind, packed, members: L.reorderByAlignment(members), reorderOf: `s${i}` });
  }
  return defs;
}

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test('gcc agrees on every offset, sizeof and _Alignof of 240+ generated structs and unions', { skip: !gcc && 'gcc not installed' }, () => {
  const defs = generate();
  assert.ok(defs.length >= 200);
  let src = '#include <stdio.h>\n#include <stddef.h>\n#include <stdint.h>\n\n';
  for (const d of defs) src += L.declaration(d.kind, d.tag, d.members, d.packed).replace(/#include <[^>]+>\n\n?/g, '') + '\n';
  src += 'int main(void) {\n';
  const expect = [];
  for (const d of defs) {
    const t = `${d.kind} ${d.tag}`, lay = L.layout(d.kind, d.members, d.packed);
    src += `  printf("${d.tag} %zu %zu", sizeof(${t}), _Alignof(${t}));\n`;
    let line = `${d.tag} ${lay.size} ${lay.align}`;
    for (const m of lay.members) { src += `  printf(" %zu", offsetof(${t}, ${m.name}));\n`; line += ` ${m.offset}`; }
    src += '  printf("\\n");\n';
    expect.push(line);
    // the reordered version never has internal padding and is never bigger
    if (d.reorderOf) {
      assert.ok(lay.gaps.every(g => g.where === 'tail'), d.tag);
      assert.ok(lay.size <= L.layout('struct', defs.find(x => x.tag === d.reorderOf).members).size, d.tag);
    }
  }
  src += '  return 0;\n}\n';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'layout-'));
  try {
    fs.writeFileSync(path.join(dir, 'l.c'), src);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-Werror', '-o', path.join(dir, 'l'), path.join(dir, 'l.c')]);
    const out = execFileSync(path.join(dir, 'l'), { encoding: 'utf8' }).trim().split('\n');
    assert.equal(out.length, expect.length);
    const bad = out.map((l, i) => (l === expect[i] ? null : `gcc "${l}" vs model "${expect[i]}"`)).filter(Boolean);
    assert.deepEqual(bad, []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
