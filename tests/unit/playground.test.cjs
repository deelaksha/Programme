const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { TEMPLATES, MULTI_FILE } = require(`${process.env.LIB}/playgroundTemplates.js`);

test('every playground template compiles without warnings and runs', () => {
  assert.equal(TEMPLATES.length, 14);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-'));
  for (const t of TEMPLATES) {
    fs.writeFileSync(path.join(d, 'main.c'), t.code);
    const c = cp.spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'main.c', '-o', 'prog', '-lm'], { cwd: d, encoding: 'utf8' });
    assert.equal(c.status, 0, `${t.id}: ${c.stderr}`);
    assert.equal(c.stderr, '', `${t.id} warns: ${c.stderr}`);
    const r = cp.spawnSync('./prog', [], { cwd: d, input: t.stdin ?? '', encoding: 'utf8', timeout: 5000 });
    assert.equal(r.status, 0, t.id);
  }
  for (const f of MULTI_FILE) fs.writeFileSync(path.join(d, f.name), f.code);
  const c = cp.spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', 'main.c', 'calculator.c', '-o', 'mf'], { cwd: d, encoding: 'utf8' });
  assert.equal(c.stderr, '');
  assert.equal(cp.spawnSync('./mf', [], { cwd: d, encoding: 'utf8' }).stdout, '2 + 3 = 5\n7 - 10 = -3\ncalls so far: 2\n');
  fs.rmSync(d, { recursive: true });
});
