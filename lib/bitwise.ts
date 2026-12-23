/**
 * The arithmetic behind the Bitwise lab. `a` and `b` are unsigned char values (0..255). C promotes them to
 * `int` (32 bits on x86-64) before any operator runs, so the C result can differ from the 8 bits that fit
 * back into an `unsigned char`. Both are returned, and undefined shifts are flagged instead of computed.
 */
export type BOp = '&' | '|' | '^' | '~' | '<<' | '>>';

export type BitResult =
  | { ok: true; c: number; byte: number; promoted: boolean; note?: string }
  | { ok: false; ub: string };

const INT_MAX = 2 ** 31 - 1;

export function bitwise(op: BOp, a: number, b: number): BitResult {
  if (op === '<<' || op === '>>') {
    if (b >= 32) return { ok: false, ub: `Shifting a 32-bit \`int\` by ${b} is **undefined behaviour**: the count must be less than 32. (x86-64 happens to use only the low 5 bits of the count, which is why such code can seem to "work".)` };
    if (op === '<<') {
      const exact = a * 2 ** b;                       // a is non-negative, so this is the mathematical result
      if (exact > INT_MAX) return { ok: false, ub: `${a} × 2^${b} = ${exact} does not fit in an \`int\` (max ${INT_MAX}): left-shifting a signed value past its range is **undefined behaviour**. Use an unsigned type, \`(unsigned)a << ${b}\`.` };
      const byte = exact % 256;
      return { ok: true, c: exact, byte, promoted: exact !== byte, note: exact > 255 ? `In C the result is ${exact}; only its low 8 bits, ${byte}, fit back in an \`unsigned char\`.` : undefined };
    }
    const c = a >> b;
    return { ok: true, c, byte: c, promoted: false };
  }
  if (op === '~') {
    const c = ~a;                                        // int: the 24 upper zero bits flip to ones too
    return { ok: true, c, byte: c & 0xff, promoted: true, note: `\`a\` is promoted to \`int\` first, so \`~a\` flips all 32 bits: the C result is ${c} (0x${(c >>> 0).toString(16).toUpperCase()}). Stored back in an \`unsigned char\` it becomes ${c & 0xff}.` };
  }
  const c = op === '&' ? a & b : op === '|' ? a | b : a ^ b;
  return { ok: true, c, byte: c, promoted: false };
}
