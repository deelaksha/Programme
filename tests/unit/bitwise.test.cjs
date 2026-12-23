// Bitwise lab arithmetic. Expected values match gcc 13 on x86-64 (int is 32 bits).
const test = require('node:test');
const assert = require('node:assert/strict');
const { bitwise } = require(`${process.env.LIB}/bitwise.js`);

test('1 | 2 is 3; & and ^ stay in 8 bits', () => {
  assert.deepEqual(bitwise('|', 1, 2), { ok: true, c: 3, byte: 3, promoted: false });
  assert.equal(bitwise('&', 0x68, 0x08).c, 8);
  assert.equal(bitwise('^', 0xB4, 0x96).c, 0x22);
});

test('~0 is -1 in C, 255 only after storing into unsigned char', () => {
  const r = bitwise('~', 0, 0);
  assert.equal(r.c, -1);
  assert.equal(r.byte, 255);
  assert.ok(r.promoted);
  assert.match(r.note, /promoted to `int`/);
  assert.equal(bitwise('~', 0x68, 0).c, -105);
});

test('shifts: promotion keeps bits that do not fit in a byte; the width of int is the limit', () => {
  const r = bitwise('<<', 200, 1);
  assert.equal(r.c, 400);
  assert.equal(r.byte, 144);
  assert.equal(bitwise('<<', 1, 8).c, 256);
  assert.equal(bitwise('<<', 1, 30).c, 2 ** 30);
  assert.equal(bitwise('<<', 1, 31).ok, false);              // 2^31 > INT_MAX: undefined
  assert.equal(bitwise('<<', 255, 24).ok, false);
  assert.equal(bitwise('<<', 127, 24).c, 127 * 2 ** 24);
  assert.equal(bitwise('<<', 1, 32).ok, false);
  assert.equal(bitwise('>>', 0xA7, 4).c, 10);
  assert.equal(bitwise('>>', 200, 31).c, 0);
  assert.equal(bitwise('>>', 200, 32).ok, false);
});
