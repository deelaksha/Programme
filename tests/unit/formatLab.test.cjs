// Format-string walkthrough: every combination the model formats is also formatted by glibc's snprintf; the text
// must match byte for byte, and snprintf's return value and stored prefix must match for several buffer sizes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const F = require(`${process.env.LIB}/formatLab.js`);

const cArg = a => (a.kind === 'string' ? JSON.stringify(a.value) : a.kind === 'char' ? String(a.value)
  : a.kind === 'double' ? (Number.isNaN(a.value) ? 'NAN' : !Number.isFinite(a.value) ? (a.value > 0 ? 'INFINITY' : '-INFINITY') : Object.is(a.value, -0) ? '-0.0' : a.src.replace(/[fF]$/, ''))
  : a.src);
function cases() {
  const out = [];
  const ints = ['0', '7', '42', '-42', '255', '2147483647', '-2147483648', '300', '-1', '65535', '70000'];
  const intFmts = ['%d', '%5d', '%-5d|', '%05d', '%+d', '% d', '%.3d', '%8.3d', '%-+6d|', '%.0d', '%u', '%x', '%X', '%#x', '%#X', '%o', '%#o', '%08x', '%#010x', '%hd', '%hhd', '%hhu', '%hu', '%c'];
  for (const f of intFmts) for (const v of ints) {
    if (f === '%c' && (Number(v) < 32 || Number(v) > 126)) continue;
    out.push({ fmt: `[${f}]`, args: [v] });
  }
  const dbls = ['0.0', '0.5', '1.5', '2.5', '0.125', '0.135', '2.25', '0.1', '1.0', '9.9999995', '123456.789', '1e-5', '0.0001', '100000.0', '1000000.0', '1e300', '-3.75', '5e-324', '0.999999', '99.995'];
  const dFmts = ['%f', '%.0f', '%.1f', '%.2f', '%.3f', '%10.4f', '%-10.2f|', '%+.1f', '%010.3f', '%#.0f', '%e', '%.0e', '%.2e', '%E', '%12.3e', '%g', '%.0g', '%.1g', '%.3g', '%.10g', '%#g', '%G', '% g', '%+g'];
  for (const f of dFmts) for (const v of dbls) out.push({ fmt: `[${f}]`, args: [v] });
  for (const s of ['""', '"a"', '"network"', '"eth0 up"']) for (const f of ['%s', '%.3s', '%8s', '%-8s|', '%.0s', '%10.2s']) out.push({ fmt: `[${f}]`, args: [s] });
  out.push({ fmt: '|%*d|%-*s|%.*f|', args: ['6', '42', '6', '"ab"', '2', '3.14159'] });
  out.push({ fmt: '|%*d|', args: ['-6', '42'] });
  out.push({ fmt: '|%.*f|', args: ['-1', '2.5'] });
  out.push({ fmt: '100%% %d%%', args: ['5'] });
  out.push({ fmt: '%c%c%c', args: ["'C'", "'\\n'", "'!'"] });
  return out;
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fmtlab-'));
test('model text equals glibc snprintf for hundreds of conversions', () => {
  const cs = cases().map(c => ({ ...c, a: c.args.map(s => { const a = F.parseArg(s); if ('error' in a) throw new Error(a.error); return a; }) }));
  const ok = cs.filter(c => { const r = F.run(c.fmt, c.a); return !('error' in r) && !r.problem; });
  assert.ok(ok.length > 600, `only ${ok.length} defined cases`);
  const prog = `#include <stdio.h>
#include <math.h>
static void out(const char *s) { for (; *s; s++) { if (*s == '\\n') fputs("\\\\n", stdout); else putchar(*s); } putchar('\\n'); }
int main(void) { char b[512];
${ok.map(c => `snprintf(b, sizeof b, ${JSON.stringify(c.fmt)}${c.a.map(a => ', ' + cArg(a)).join('')}); out(b);`).join('\n')}
return 0; }`;
  fs.writeFileSync(path.join(dir, 'f.c'), prog);
  execFileSync('gcc', ['-std=c17', '-Wno-format', '-Wno-format-overflow', 'f.c', '-o', 'f', '-lm'], { cwd: dir });
  const real = execFileSync('./f', { cwd: dir, encoding: 'utf8' }).split('\n');
  ok.forEach((c, i) => assert.equal(F.run(c.fmt, c.a).out.replace(/\n/g, '\\n'), real[i], `${c.fmt} ${c.args.join(', ')}`));
});

test('snprintf: stored prefix and return value for every buffer size', () => {
  const full = 'Ethernet12:9100';
  const prog = `#include <stdio.h>
int main(void) { for (int n = 0; n <= 20; n++) { char b[32] = "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"; int r = snprintf(n ? b : NULL, (size_t)n, "%s:%d", "Ethernet12", 9100); printf("%d %d [%s]\\n", n, r, n ? b : ""); } return 0; }`;
  fs.writeFileSync(path.join(dir, 's.c'), prog);
  execFileSync('gcc', ['-std=c17', '-w', 's.c', '-o', 's'], { cwd: dir });
  const real = execFileSync('./s', { cwd: dir, encoding: 'utf8' }).trim().split('\n');
  real.forEach((line, n) => { const m = F.snprintfResult(full, n); assert.equal(`${n} ${m.ret} [${m.stored}]`, line); });
});

test('mismatches are reported, not formatted', () => {
  const r = F.run('%d items, %f each', ['3', '2'].map(F.parseArg));
  assert.match(r.problem, /expects a double/);
  assert.match(F.run('%d %d', [F.parseArg('1')]).problem, /No argument is left/);
  assert.match(F.run('%s', [F.parseArg('5')]).problem, /crash/);
  assert.ok('error' in F.parse('%q'));
  assert.ok('error' in F.parse('%Lf'));
  for (const p of F.PRESETS) { const r = F.run(p.fmt, p.args.map(F.parseArg)); assert.ok(!('error' in r), p.id); }
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
