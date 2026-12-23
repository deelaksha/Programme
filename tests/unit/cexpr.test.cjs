// The lab's C expression engine. Every defined case is also compiled with gcc and the outputs must agree exactly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const E = require(`${process.env.LIB}/cexpr.js`);

// [declarations, expression, expected result as printf shows it]
const DEFINED = [
  ['', '5 + 2', '7'], ['', '5 - 2', '3'], ['', '5 * 2', '10'], ['', '5 / 2', '2'], ['', '5 % 2', '1'],
  ['', '5.0 / 2', '2.5'], ['', '-5 / 2', '-2'], ['', '-5 % 2', '-1'], ['', '5 / -2', '-2'], ['', "'a' + 1", '98'],
  ['', '1 | 2', '3'], ['', '5 & 3', '1'], ['', '5 ^ 3', '6'], ['', '~5', '-6'], ['', '1 << 4', '16'], ['', '16 >> 2', '4'],
  ['', '5 + 3 * 2', '11'], ['', '(5 + 3) * 2', '16'], ['', '5 > 3 && 2 < 4', '1'], ['', '2 + 3 * 4', '14'], ['', '10 - 5 - 2', '3'],
  ['', '1 | 2 & 4', '1'], ['int a = 6, b = 3;', 'a + b << 2', '36'], ['int x = 7, y = 2;', 'x > 5 && y < 10', '1'],
  ['int a = 1;', 'a += 5', '6'], ['int a = 4, b = 9, x = 0;', 'x = a > b ? a : b', '9'], ['int a, b, c;', 'a = b = c = 10', '10'],
  ['int i = 5;', 'i++', '5'], ['int i = 5;', '++i', '6'], ['int i = 5;', 'i--', '5'], ['int i = 5;', '--i', '4'],
  ['', '-1 < 1u', '0'], ['', '-1 + 0u', '4294967295'], ['', '10u - 15u', '4294967291'], ['', '0.1 + 0.2 == 0.3', '0'],
  ['', '0.1 + 0.2', '0.30000000000000004'], ['', '1.0f / 3', '0.333333343'], ['', '1e20', '1e+20'], ['', '7 / 2 * 2.0', '6'],
  ['unsigned char c = 200;', 'c + c', '400'], ['unsigned char c = 200;', 'c += c', '144'], ['unsigned char b = 0;', '~b', '-1'],
  ['char c = 127;', '++c', '-128'], ['unsigned u = 0;', 'u - 1', '4294967295'], ['short s = 32767;', 's + 1', '32768'],
  ['', '(char)300', '44'], ['', '(unsigned char)-1', '255'], ['', '(int)3.99', '3'], ['', '(int)-3.99', '-3'], ['', '(double)7 / 2', '3.5'],
  ['', 'sizeof(int)', '4'], ['', 'sizeof 1.0f', '4'], ['', 'sizeof(long)', '8'], ['int i = 1;', 'sizeof i++', '4'],
  ['', '-16 >> 2', '-4'], ['', '0x10 + 010', '24'], ['', "'\\n'", '10'], ['', "'\\xFF'", '-1'], ['', '2147483647', '2147483647'],
  ['', '2147483648', '2147483648'], ['', '0xFFFFFFFF', '4294967295'], ['', '1 ? 1 : 2.0', '1'], ['int x = 0;', 'x = (1, 2)', '2'],
  ['int i = 0;', 'i++ && i', '0'], ['int i = 1;', 'i++ && i', '1'], ['int i = 0;', 'i || ++i', '1'], ['int n = 0, t = 50;', 'n != 0 && t / n > 3', '0'],
  ['int x = 10;', 'x *= 2 + 3', '50'], ['int x = 17;', 'x %= 5', '2'], ['int x = 3;', 'x <<= 4', '48'], ['int x = 6;', 'x &= 3', '2'],
  ['double d = 2.5; int k = 2;', 'd * k', '5'], ['float f = 16777216;', 'f + 1', '16777216'], ['', '!0', '1'], ['', '!!42', '1'],
  ['long long big = 3000000000;', 'big * 3', '9000000000'], ['unsigned long z = 1;', 'z << 63', '9223372036854775808'],
  ['int a = -7;', 'a % 2 != 0', '1'], ['int t = 25;', 't < 10 ? 1 : t < 25 ? 2 : 3', '3'], ['_Bool b = 5;', 'b', '1'],
  ['int i = 5; int a; int b;', '(a = i++, b = ++i, a + b)', '12'],
];

// [declarations, expression, pattern the explanation must match]
const UNDEFINED = [
  ['', '1 / 0', /division by zero/], ['', '5 % 0', /remainder by zero/], ['', '2147483647 + 1', /signed overflow/],
  ['int i = 5;', 'i = i++', /modified twice/], ['int i = 5;', 'i++ + i', /modified and also read/], ['int i = 5;', 'i++ + i++', /modified/],
  ['int i = 5;', 'i += i++', /modified/], ['', '1 << 32', /shift count/], ['', '1 << 31', /signed overflow/], ['', '-1 << 1', /negative value/],
  ['int x;', 'x + 1', /indeterminate/], ['', '(int)1e10', /outside the range/], ['', '(-2147483647 - 1) / -1', /does not fit/],
  ['int a = 1, b = 2;', '(a = 1) + (a = 2)', /modified twice/],
];

const ERRORS = [
  ['', '5 +', 'syntax'], ['', '08', 'syntax'], ['', '5.0 % 2', 'type'], ['', '5++', 'type'], ['', 'x + 1', 'type'],
  ['', 'f(1)', 'unsupported'], ['', '"hi"', 'unsupported'], ['int a[3];', 'a', 'unsupported'], ['', '1.5 << 1', 'type'],
];

test('defined expressions give the C result', () => {
  for (const [d, e, want] of DEFINED) {
    const r = E.evaluate(d, e);
    assert.ok(r.ok, `${d} ${e}: ${r.message}`);
    assert.equal(E.show(r.value).text, want, `${d} ${e}`);
  }
});

test('undefined behaviour stops with an explanation and no value', () => {
  for (const [d, e, re] of UNDEFINED) {
    const r = E.evaluate(d, e);
    assert.equal(r.ok, false, `${e} should be undefined`);
    assert.equal(r.stage, 'ub', `${e}: ${r.message}`);
    assert.match(r.message, re, e);
  }
});

test('errors name their stage', () => {
  for (const [d, e, stage] of ERRORS) {
    const r = E.evaluate(d, e);
    assert.equal(r.ok, false, e);
    assert.equal(r.stage, stage, `${e}: ${r.message}`);
  }
});

test('types follow C: promotions, usual conversions, literal types', () => {
  const t = (d, e) => E.evaluate(d, e).type.name;
  assert.equal(t('char c = 1;', 'c + c'), 'int');
  assert.equal(t('unsigned char c = 1;', '~c'), 'int');
  assert.equal(t('', '1 + 1u'), 'unsigned int');
  assert.equal(t('', '1 + 1L'), 'long');
  assert.equal(t('', '1u + 1L'), 'long');
  assert.equal(t('', '1 + 1.0f'), 'float');
  assert.equal(t('', '1.0f + 1.0'), 'double');
  assert.equal(t('', '2147483648'), 'long');
  assert.equal(t('', '0x80000000'), 'unsigned int');
  assert.equal(t('', '1 < 2'), 'int');
  assert.equal(t('', 'sizeof(char)'), 'unsigned long');
  assert.equal(t('unsigned short s = 1;', 's << 1'), 'int');
  assert.equal(t('', "'a'"), 'int');
});

test('short circuit and ?: skip the operand they do not need', () => {
  const r = E.evaluate('int n = 0, t = 50;', 'n != 0 && t / n > 3');
  assert.ok(r.steps.some(s => s.tag === 'skip'));
  assert.ok(!r.steps.some(s => /division/.test(s.text)));
  const c = E.evaluate('int i = 1;', 'i ? 10 : i++');
  assert.equal(c.vars[0].after.v, 1n, 'the skipped i++ must not run');
});

test('implementation-defined results are flagged', () => {
  assert.equal(E.evaluate('char c = 127;', '++c').impl, true);
  assert.equal(E.evaluate('', '-16 >> 2').impl, true);
  assert.equal(E.evaluate('', '5 + 2').impl, false);
});

test('precedence: the grouping matches C', () => {
  const g = e => E.parenthesize(E.parseExpr(e));
  assert.equal(g('2 + 3 * 4'), '(2 + (3 * 4))');
  assert.equal(g('10 - 5 - 2'), '((10 - 5) - 2)');
  assert.equal(g('a = b = c = 10'), '(a = (b = (c = 10)))');
  assert.equal(g('1 | 2 & 4'), '(1 | (2 & 4))');
  assert.equal(g('a + b << 2'), '((a + b) << 2)');
  assert.equal(g('x > 5 && y < 10'), '((x > 5) && (y < 10))');
  assert.equal(g('a & b == c'), '(a & (b == c))');
  assert.equal(g('-a++'), '(-(a++))');
  assert.equal(g('a ? b : c ? d : e'), '(a ? b : (c ? d : e))');
  assert.equal(g('!a && b || c'), '(((!a) && b) || c)');
  assert.equal(g('(int)x / 2'), '(((int)x) / 2)');
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

test('gcc agrees with the engine on every defined case', { skip: !gcc && 'gcc not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cexpr-'));
  const src = [], expect = [];
  DEFINED.forEach(([d, e], i) => {
    const r = E.evaluate(d, e);
    // one function per case so the variable names cannot clash
    const body = r.program.split('\n').slice(4, -2).join('\n');
    src.push(`static void case_${i}(void)\n{\n${body}\n}`);
    expect.push(`result = ${E.show(r.value).text}`, ...r.vars.map(v => `${v.name} = ${E.show(v.after).text}`));
  });
  const prog = `#include <stdio.h>\n${src.join('\n')}\nint main(void)\n{\n${DEFINED.map((_, i) => `    case_${i}();`).join('\n')}\n    return 0;\n}\n`;
  fs.writeFileSync(path.join(dir, 'c.c'), prog);
  execFileSync('gcc', ['-std=c17', '-O0', '-w', '-o', path.join(dir, 'c'), path.join(dir, 'c.c')]);
  const out = execFileSync(path.join(dir, 'c')).toString().trimEnd().split('\n');
  fs.rmSync(dir, { recursive: true });
  const bad = out.map((l, i) => (l === expect[i] ? null : `line ${i}: gcc "${l}" vs engine "${expect[i]}"`)).filter(Boolean);
  assert.equal(out.length, expect.length);
  assert.deepEqual(bad, []);
});
