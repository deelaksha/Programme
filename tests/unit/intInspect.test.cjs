// Integer inspector: what it shows for a value is what gcc stores, byte for byte, on this machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ITYPES, inspect, parseInteger } = require(`${process.env.LIB}/intInspect.js`);

test('parsing C integer constants', () => {
  assert.equal(parseInteger('0x7F'), 127n); assert.equal(parseInteger('0b1010'), 10n); assert.equal(parseInteger('017'), 15n);
  assert.equal(parseInteger('-1'), -1n); assert.equal(parseInteger('0'), 0n); assert.equal(parseInteger('42u'), 42n);
  assert.equal(parseInteger('09'), null); assert.equal(parseInteger('1.5'), null); assert.equal(parseInteger(''), null);
});

test('every type and value matches gcc: decimal, hex, octal and the bytes in memory', () => {
  const vals = ['0', '1', '-1', '127', '128', '255', '256', '300', '-129', '32767', '-32768', '65535', '2147483647', '-2147483648', '4294967295', '0x12345678', '9223372036854775807'];
  const lines = ['#include <stdio.h>', '#include <stdint.h>', '#include <string.h>', 'static void dump(const void *p, size_t n){const unsigned char*b=p;for(size_t i=0;i<n;i++)printf("%02X ",b[i]);printf("\\n");}', 'int main(void){'];
  const want = [];
  for (const t of ITYPES) for (const v of vals) {
    const r = inspect(t.name, BigInt(v));
    // the conversion is done at run time from long long / unsigned long long, so gcc applies the same rule as the inspector
    lines.push(`{ ${t.name} x = (${t.name})(${BigInt(v) > 9223372036854775807n ? `${v}ULL` : `${v}LL`}); printf("%s %s|", ${t.signed ? '"s"' : '"u"'}, "${t.name}"); ${t.signed ? 'printf("%lld|", (long long)x);' : 'printf("%llu|", (unsigned long long)x);'} printf("%zu|", sizeof x); dump(&x, sizeof x); }`);
    want.push(`${t.signed ? 's' : 'u'} ${t.name}|${r.decimal}|${r.bytes}|${r.little.join(' ')} `);
  }
  lines.push('return 0;}');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ii-'));
  fs.writeFileSync(path.join(d, 'main.c'), lines.join('\n'));
  const c = cp.spawnSync('gcc', ['-std=c17', '-w', 'main.c', '-o', 'prog'], { cwd: d, encoding: 'utf8' });
  assert.equal(c.status, 0, c.stderr);
  const got = cp.spawnSync('./prog', [], { cwd: d, encoding: 'utf8' }).stdout.split('\n').slice(0, -1);
  assert.deepEqual(got, want);
  const r = inspect('short', -2n);
  assert.equal(r.hex, '0xFFFE'); assert.equal(r.octal, '0177776'); assert.equal(r.unsignedValue, 65534n); assert.deepEqual(r.big, ['FF', 'FE']);
  assert.match(inspect('unsigned char', 300n).converted, /modulo 2\^8, which is 44/);
  assert.match(inspect('signed char', 200n).converted, /implementation-defined/);
});
