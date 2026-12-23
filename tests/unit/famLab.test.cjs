// Flexible array member model. Generated struct definitions are compiled with gcc (x86-64) and every member offset,
// offsetof(data) and sizeof must match the model exactly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const F = require(`${process.env.LIB}/famLab.js`);

test('textbook cases', () => {
  const p = F.famLayout([{ name: 'length', type: 'unsigned int' }], 'unsigned char');
  assert.equal(p.famOffset, 4); assert.equal(p.size, 4); assert.equal(p.tail, 0);
  assert.deepEqual(F.allocation(p, 5), { payload: 5, exact: 9, common: 9, wasted: 0 });
  const s = F.famLayout([{ name: 'len', type: 'size_t' }, { name: 'tag', type: 'char' }], 'char');
  assert.equal(s.famOffset, 9); assert.equal(s.size, 16); assert.equal(s.tail, 7);
  assert.deepEqual(F.allocation(s, 3), { payload: 3, exact: 12, common: 19, wasted: 7 });
  const d = F.famLayout([{ name: 'kind', type: 'char' }], 'double');
  assert.equal(d.famOffset, 8); assert.equal(d.famGap, 7); assert.equal(d.size, 8); assert.equal(d.align, 8);
  assert.equal(F.famLayout([], 'int').size, 0);
});

test('segments cover the allocation without gaps or overlaps', () => {
  const l = F.famLayout([{ name: 'id', type: 'uint16_t' }, { name: 'n', type: 'int' }], 'double');
  for (const formula of ['exact', 'common']) {
    const segs = F.segments(l, 3, formula);
    let at = 0;
    for (const s of segs) { assert.equal(s.start, at); at = s.end; }
    assert.equal(at, formula === 'exact' ? F.allocation(l, 3).exact : F.allocation(l, 3).common);
  }
});

test('declaration text', () => {
  assert.equal(F.declaration('Packet', [{ name: 'length', type: 'unsigned int' }], 'unsigned char'),
    'struct Packet {\n    unsigned int length;\n    unsigned char data[];\n};');
  assert.match(F.declaration('M', [{ name: 'id', type: 'uint16_t' }, { name: 's', type: 'char *' }], 'int'), /^#include <stdint.h>\n\nstruct M \{\n {4}uint16_t id;\n {4}char \*s;\n {4}int data\[\];\n\};$/);
});

function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; }

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test('gcc agrees on every offset and sizeof of 300 generated structs with a flexible array member', { skip: !gcc && 'gcc not installed' }, () => {
  const r = rng(7), pick = a => a[Math.floor(r() * a.length)];
  const defs = [];
  for (const p of Object.values(F.HEADER_PRESETS)) for (const e of F.ELEM_TYPES) defs.push({ fixed: p.fixed, elem: e });
  while (defs.length < 300) {
    const n = 1 + Math.floor(r() * 5);
    defs.push({ fixed: Array.from({ length: n }, (_, j) => ({ name: `m${j}`, type: pick(F.FIXED_TYPES) })), elem: pick(F.ELEM_TYPES) });
  }
  let src = '#include <stdio.h>\n#include <stddef.h>\n#include <stdint.h>\n';
  defs.forEach((d, i) => { src += F.declaration(`s${i}`, d.fixed, d.elem).replace(/#include[^\n]*\n\n?/g, '') + '\n'; });
  src += 'int main(void)\n{\n';
  defs.forEach((d, i) => {
    const offs = d.fixed.map(m => `offsetof(struct s${i}, ${m.name})`).join(', ');
    src += `    printf("%zu %zu %zu${' %zu'.repeat(d.fixed.length)}\\n", sizeof(struct s${i}), _Alignof(struct s${i}), offsetof(struct s${i}, data)${offs ? ', ' + offs : ''});\n`;
  });
  src += '    return 0;\n}\n';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'famlab-'));
  try {
    fs.writeFileSync(path.join(dir, 'f.c'), src);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'f.c', '-o', 'f'], { cwd: dir });
    const lines = execFileSync(path.join(dir, 'f'), { encoding: 'utf8' }).trim().split('\n');
    defs.forEach((d, i) => {
      const l = F.famLayout(d.fixed, d.elem);
      assert.equal(lines[i], [l.size, l.align, l.famOffset, ...l.fixed.map(m => m.offset)].join(' '), `s${i}: ${F.declaration('s', d.fixed, d.elem)}`);
    });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
