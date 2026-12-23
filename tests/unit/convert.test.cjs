// Conversion Lab arithmetic. Expected values were checked against gcc 13 on x86-64 Linux.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require(`${process.env.LIB}/convert.js`);
const { convert, CONV_TYPES, formatFloat, parseInput } = C;
const T = n => CONV_TYPES.find(t => t.name === n);
const c = (from, to, text) => convert(T(from), T(to), text);

test('production bug 1: signed char -1 → unsigned int changes the value (mod 2^32), and says so', () => {
  const r = c('signed char', 'unsigned int', '-1');
  assert.equal(r.dst.text, '4294967295');
  assert.equal(r.status, 'changed');
  assert.match(r.how, /modulo 2\^32/);
  assert.match(r.how, /-1 \+ 2\^32 = \*\*4294967295\*\*/);
  assert.doesNotMatch(r.how, /value is kept/);
});

test('production bug 2: double 2^63 → long long is out of range: undefined, no invented bits', () => {
  const r = c('double', 'long long', '9223372036854775808');
  assert.equal(r.status, 'ub');
  assert.equal(r.dst, null);
  assert.match(r.how, /undefined behaviour/);
});

test('production bug 3 and 4: double display keeps exponents and zeros', () => {
  assert.equal(c('double', 'double', '1e20').dst.text, '100000000000000000000');
  assert.equal(c('double', 'double', '10000000000000000').dst.text, '10000000000000000');
  assert.equal(c('double', 'double', '1e20').status, 'same');
  assert.equal(formatFloat(1e300, 'd'), '1e+300');
  assert.equal(formatFloat(2 ** 63, 'd'), '9223372036854775808');
  assert.equal(c('double', 'long long', '9223372036854775808').src.text, '9223372036854775808');
  assert.equal(formatFloat(Math.fround(3e10), 'f'), '30000001024');
  assert.equal(formatFloat(-0, 'd'), '-0');
  assert.equal(formatFloat(0.1, 'd'), '0.1');
  assert.equal(formatFloat(Math.fround(0.1), 'f'), '0.1');
  assert.equal(formatFloat(Math.fround(16777217), 'f'), '16777216');
  assert.equal(formatFloat(NaN, 'd'), 'nan');
  assert.equal(formatFloat(-Infinity, 'f'), '-inf');
});

test('floating → integer bounds use exact integers', () => {
  assert.equal(c('double', 'long long', '-9223372036854775808').dst.text, '-9223372036854775808');   // exactly LLONG_MIN: fine
  assert.equal(c('double', 'long long', '9223372036854774784').dst.text, '9223372036854774784');     // largest double below 2^63
  assert.equal(c('double', 'unsigned long long', '18446744073709549568').dst.text, '18446744073709549568'); // largest double below 2^64
  assert.equal(c('double', 'unsigned long long', '18446744073709551616').status, 'ub');             // 2^64
  assert.equal(c('double', 'unsigned int', '-0.5').dst.text, '0');                                  // integral part 0 is representable
  assert.equal(c('double', 'unsigned int', '-1').status, 'ub');
  assert.equal(c('double', 'int', 'nan').status, 'ub');
  assert.equal(c('double', 'int', 'inf').status, 'ub');
  assert.equal(c('double', 'int', '-2.9').dst.text, '-2');
  assert.equal(c('float', 'int', '2.9').dst.text, '2');
  assert.match(c('double', 'int', '2.9').how, /for example/);
});

test('integer → float: exact up to 2^24, then rounds to nearest even', () => {
  assert.equal(c('int', 'float', '16777216').dst.text, '16777216');
  assert.equal(c('int', 'float', '16777216').status, 'kept');
  assert.equal(c('int', 'float', '16777217').dst.text, '16777216');
  assert.equal(c('int', 'float', '16777217').status, 'rounded');
  assert.equal(c('int', 'float', '16777218').dst.text, '16777218');
  assert.equal(c('int', 'float', '16777218').status, 'kept');
  assert.equal(c('int', 'float', '16777219').dst.text, '16777220');
  assert.equal(c('long long', 'double', String(2n ** 53n + 1n)).dst.text, '9007199254740992');
  // rounding once: going via double would give 2^53
  assert.equal(BigInt(c('long long', 'float', String(2n ** 53n + 2n ** 29n + 1n)).dst.value), 9007200328482816n);
  assert.equal(BigInt(c('long long', 'float', '9223372036854775807').dst.value), 2n ** 63n);
});

test('integer → integer: kept, modulo for unsigned, implementation-defined for signed', () => {
  assert.equal(c('int', 'unsigned char', '300').dst.text, '44');
  assert.match(c('int', 'unsigned char', '300').how, /300 − 2\^8 = \*\*44\*\*/);
  assert.equal(c('int', 'signed char', '300').status, 'impl');
  assert.equal(c('int', 'signed char', '300').dst.text, '44');
  assert.equal(c('int', 'short', '70000').dst.text, '4464');
  assert.equal(c('int', 'unsigned short', '-1').dst.text, '65535');
  assert.equal(c('signed char', 'int', '-1').status, 'kept');
  assert.match(c('signed char', 'int', '-1').how, /sign extension/);
  assert.equal(c('unsigned char', 'int', '255').status, 'kept');
  assert.equal(c('int', 'int', '5').status, 'same');
});

test('invalid or half-typed input gives no result instead of 0', () => {
  for (const s of ['', ' ', '-', '1e', 'abc', '12abc', '0x', '.', '1.2.3']) assert.equal(parseInput(s, T('double')), null, JSON.stringify(s));
  for (const s of ['', '-', '1.5', 'abc', '1e3']) assert.equal(parseInput(s, T('int')), null, JSON.stringify(s));
  assert.equal(c('double', 'int', ''), null);
});

test('source values that do not fit are explained', () => {
  const r = c('signed char', 'int', '200');
  assert.equal(r.src.text, '-56');
  assert.match(r.src.note, /does not fit/);
  assert.match(c('float', 'double', '0.1').src.note, /nearest float is 0\.100000001 /);
  assert.match(c('double', 'float', '1e40').how, /overflows to \*\*inf\*\*/);
  assert.equal(c('float', 'double', '0.1').dst.text, '0.10000000149011612');
});

test('integer input follows C17 integer constants: 010 is octal 8, 08 is invalid', () => {
  const { parseIntLiteral } = C;
  assert.equal(parseIntLiteral('010').value, 8n);
  assert.equal(parseIntLiteral('010').base, 8);
  assert.equal(parseIntLiteral('08'), null);
  assert.equal(parseIntLiteral('0').value, 0n);
  assert.equal(parseIntLiteral('0x1F').value, 31n);
  assert.equal(parseIntLiteral('-0x80').value, -128n);
  assert.match(parseIntLiteral('0b101').note, /GCC extension/);
  assert.equal(parseIntLiteral('12abc'), null);
  const r = C.convert(T('int'), T('int'), '010');
  assert.equal(r.src.text, '8');
  assert.match(r.src.note, /octal/);
  assert.equal(C.convert(T('int'), T('unsigned char'), '08'), null);
});
