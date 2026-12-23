/**
 * The arithmetic behind the Conversion Lab: what `T dst = (F)src;` does in C17, for the type sizes of
 * x86-64 Linux (LP64: char 8, short 16, int 32, long long 64 bits; float and double are IEEE 754 binary32/binary64).
 * Integers are BigInt and floating values are JS numbers, so nothing is rounded by accident.
 */

export type CType = { name: string; bits: number; signed: boolean; float?: 'f' | 'd' };

export const CONV_TYPES: CType[] = [
  { name: 'signed char', bits: 8, signed: true }, { name: 'unsigned char', bits: 8, signed: false },
  { name: 'short', bits: 16, signed: true }, { name: 'unsigned short', bits: 16, signed: false },
  { name: 'int', bits: 32, signed: true }, { name: 'unsigned int', bits: 32, signed: false },
  { name: 'long long', bits: 64, signed: true }, { name: 'unsigned long long', bits: 64, signed: false },
  { name: 'float', bits: 32, signed: true, float: 'f' }, { name: 'double', bits: 64, signed: true, float: 'd' },
];

const pow2 = (n: number) => 1n << BigInt(n);
const mod = (v: bigint, bits: number) => ((v % pow2(bits)) + pow2(bits)) % pow2(bits);
const asSigned = (p: bigint, bits: number) => (p >= pow2(bits - 1) ? p - pow2(bits) : p);
export const intMin = (t: CType) => (t.signed ? -pow2(t.bits - 1) : 0n);
export const intMax = (t: CType) => (t.signed ? pow2(t.bits - 1) - 1n : pow2(t.bits) - 1n);
const MANT = { f: 24, d: 53 } as const;

/** The bit pattern of a float or double. */
export function floatBits(x: number, f: 'f' | 'd'): bigint {
  const dv = new DataView(new ArrayBuffer(8));
  if (f === 'f') { dv.setFloat32(0, x); return BigInt(dv.getUint32(0)); }
  dv.setFloat64(0, x);
  return dv.getBigUint64(0);
}

/** Round an integer to the nearest value with `mant` significant bits (ties to even), exactly. */
export function roundToSignificant(v: bigint, mant: number): bigint {
  const neg = v < 0n, a = neg ? -v : v;
  const len = a.toString(2).length;
  if (len <= mant) return v;
  const shift = BigInt(len - mant), q = a >> shift, rem = a - (q << shift), half = 1n << (shift - 1n);
  const up = rem > half || (rem === half && (q & 1n) === 1n);
  const r = (up ? q + 1n : q) << shift;
  return neg ? -r : r;
}

/** Integer → float/double, rounded once (never via double first, which could round twice). */
export function intToFloat(v: bigint, f: 'f' | 'd'): number {
  const r = Number(roundToSignificant(v, MANT[f]));     // exact: r has at most 24/53 significant bits
  return f === 'f' ? Math.fround(r) : r;                // fround only matters for overflow to infinity (not reachable from 64-bit ints)
}

/** Shortest decimal text that reads back as the same float/double, in C printf style for the special values. */
export function formatFloat(x: number, f: 'f' | 'd'): string {
  if (Number.isNaN(x)) return 'nan';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  // Whole numbers print exactly, digit for digit (2^63 is 9223372036854775808, not 9223372036854776000).
  if (Number.isInteger(x) && Math.abs(x) < 1e21) return BigInt(x).toString();
  if (f === 'd') return String(x);                      // JS gives the shortest round-trip digits for a double
  for (let p = 1; p <= 9; p++) {
    const s = x.toPrecision(p);
    if (Math.fround(Number(s)) === x) return String(Number(s));
  }
  return String(x);
}

/** printf("%.9g") / ("%.17g") style: enough digits to see that a stored value differs from what was typed. */
export function manyDigits(x: number, f: 'f' | 'd') {
  const [m, e] = x.toPrecision(f === 'f' ? 9 : 17).split('e');
  const mant = m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m;   // trailing zeros of the fraction only
  return e ? `${mant}e${e}` : mant;
}

/** Parses what the learner typed. Returns null (not 0) for empty, partial or invalid input. */
export function parseInput(text: string, t: CType): { int: bigint } | { float: number } | null {
  const s = text.trim();
  if (t.float) {
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) && !/^[+-]?(inf|infinity|nan)$/i.test(s)) return null;
    const x = /nan/i.test(s) ? NaN : /inf/i.test(s) ? (s.startsWith('-') ? -Infinity : Infinity) : Number(s);
    return { float: x };
  }
  const lit = parseIntLiteral(s);
  return lit ? { int: lit.value } : null;
}

/**
 * A C17 integer constant with an optional sign (the sign is really the unary `-` operator): decimal (`10`),
 * octal with a leading 0 (`010` is 8; `08` is invalid) or hexadecimal (`0x1F`). `0b101` is accepted and flagged:
 * binary constants are a GCC extension, standard only from C23. Suffixes (`u`, `l`) are not accepted here.
 */
export function parseIntLiteral(s: string): { value: bigint; base: 2 | 8 | 10 | 16; note?: string } | null {
  const m = /^([+-]?)(?:(0[xX][0-9a-fA-F]{1,32})|(0[bB][01]{1,128})|(0[0-7]{0,45})|([1-9]\d{0,40}))$/.exec(s.trim());
  if (!m) return null;
  const [, sign, hex, bin, oct, dec] = m;
  const mag = hex ? BigInt(hex) : bin ? BigInt(bin) : oct ? BigInt(oct.length > 1 ? `0o${oct.slice(1)}` : '0') : BigInt(dec);
  const value = sign === '-' ? -mag : mag;
  if (hex) return { value, base: 16 };
  if (bin) return { value, base: 2, note: '`0b` binary constants are a GCC extension in C17 (standard from C23).' };
  if (oct && oct.length > 1) return { value, base: 8, note: `A leading 0 makes this an octal constant: \`${oct}\` is ${mag} in decimal.` };
  return { value, base: 10 };
}

export type Conversion = {
  /** The value actually held by `src` (after storing the typed text in the source type). */
  src: { text: string; bits: bigint; note?: string };
  /** null when C gives no defined result. */
  dst: { text: string; bits: bigint; value: bigint | number } | null;
  /** Which rule applied, in plain words; may contain inline markup and [[concept]] links. */
  how: string;
  /** standard: defined by C17; impl: implementation-defined (the gcc choice is shown); ub: undefined behaviour. */
  status: 'same' | 'kept' | 'changed' | 'impl' | 'rounded' | 'ub';
  /** Destination bit positions to highlight. */
  hl: number[];
};

/** "+ 2^32" or "− 3·2^8": the multiple of 2^bits that takes `from` to `to`. */
function modStep(from: bigint, to: bigint, bits: number) {
  const k = (to - from) / pow2(bits), m = k < 0n ? -k : k;
  return `${k < 0n ? '−' : '+'} ${m === 1n ? '' : `${m}·`}2^${bits}`;
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);

export function convert(F: CType, T: CType, text: string): Conversion | null {
  const parsed = parseInput(text, F);
  if (!parsed) return null;

  // 1. the source value as stored in F
  let srcInt = 0n, srcFloat = 0, note: string | undefined, srcText: string, srcBits: bigint;
  if (F.float) {
    const typed = 'float' in parsed ? parsed.float : Number((parsed as { int: bigint }).int);
    srcFloat = F.float === 'f' ? Math.fround(typed) : typed;
    srcText = formatFloat(srcFloat, F.float);
    srcBits = floatBits(srcFloat, F.float);
    if (!Object.is(srcFloat, typed) && !(Number.isNaN(srcFloat) && Number.isNaN(typed)))
      note = `${text.trim()} is not exactly representable; the nearest ${F.name} is ${Number.isFinite(srcFloat) ? manyDigits(srcFloat, F.float) : formatFloat(srcFloat, F.float)} ([[float-precision]])`;
  } else {
    const v = (parsed as { int: bigint }).int;
    srcBits = mod(v, F.bits);
    srcInt = F.signed ? asSigned(srcBits, F.bits) : srcBits;
    srcText = String(srcInt);
    const litNote = parseIntLiteral(text)?.note;
    if (srcInt !== v) note = `${v} does not fit in ${F.name} (${intMin(F)} … ${intMax(F)}); it is stored as ${srcInt}`;
    if (litNote) note = note ? `${litNote} ${note}` : litNote;
  }
  const src = { text: srcText, bits: srcBits, note };

  if (F.name === T.name) {
    return { src, dst: { text: srcText, bits: srcBits, value: F.float ? srcFloat : srcInt }, status: 'same', hl: [],
      how: `**Same type**: no conversion happens; the ${F.bits} bits are copied as they are.` };
  }

  // 2. integer → integer (C17 6.3.1.3)
  if (!F.float && !T.float) {
    const bits = mod(srcInt, T.bits), value = T.signed ? asSigned(bits, T.bits) : bits;
    const dst = { text: String(value), bits, value };
    const fits = srcInt >= intMin(T) && srcInt <= intMax(T);
    const hl = T.bits > F.bits ? range(F.bits, T.bits) : [];
    const ext = T.bits > F.bits ? (F.signed ? `The ${T.bits - F.bits} new upper bits are copies of the sign bit (**sign extension**, [[widening]]).` : `The ${T.bits - F.bits} new upper bits are 0 (**zero extension**, [[widening]]).`)
      : T.bits < F.bits ? `Only the low ${T.bits} bits are kept ([[narrowing]]).` : 'Same size: the bits are copied unchanged.';
    if (fits) return { src, dst, hl, status: 'kept', how: `${ext} ${srcInt} fits in ${T.name}, so **the value is kept**.` };
    if (!T.signed) return { src, dst, hl, status: 'changed',
      how: `${ext} ${srcInt} is outside ${T.name} (0 … ${intMax(T)}), so C17 defines the result as the value **modulo 2^${T.bits}**: ${srcInt} ${modStep(srcInt, value, T.bits)} = **${value}**. **The value changes.**` };
    return { src, dst, hl, status: 'impl',
      how: `${ext} ${srcInt} is outside ${T.name} (${intMin(T)} … ${intMax(T)}). For a signed target the result is **implementation-defined**; gcc documents that it keeps the low ${T.bits} bits (modulo 2^${T.bits}), giving **${value}**.` };
  }

  // 3. integer → floating (C17 6.3.1.4p2)
  if (!F.float && T.float) {
    const x = intToFloat(srcInt, T.float);
    const dst = { text: formatFloat(x, T.float), bits: floatBits(x, T.float), value: x };
    const exact = BigInt(x) === srcInt;
    return exact
      ? { src, dst, hl: [], status: 'kept', how: `**Integer → ${T.name}**: exact. ${T.name} holds every integer of magnitude up to 2^${MANT[T.float]} exactly, and larger ones only if they fit in ${MANT[T.float]} significant bits.` }
      : { src, dst, hl: [], status: 'rounded', how: `**Integer → ${T.name}, rounded**: ${srcInt} needs more than ${MANT[T.float]} significant bits, so it becomes the nearest ${T.name}, **${BigInt(x)}** (${BigInt(x) - srcInt > 0n ? '+' : ''}${BigInt(x) - srcInt}). The rounding direction is implementation-defined; gcc rounds to nearest ([[float-precision]]).` };
  }

  // 4. floating → integer (C17 6.3.1.4p1): truncate toward zero; out of range is undefined
  if (F.float && !T.float) {
    if (!Number.isFinite(srcFloat))
      return { src, dst: null, hl: [], status: 'ub', how: `**${F.name} → integer, ${srcText}**: ${srcText} has no integer value, so the conversion is **undefined behaviour**: C gives no result ([[float-to-int]]).` };
    const t = BigInt(Math.trunc(srcFloat));                // exact: a finite double's integer part is an exact integer
    if (t < intMin(T) || t > intMax(T))
      return { src, dst: null, hl: [], status: 'ub', how: `**${F.name} → integer, out of range**: ${srcText} truncated is ${t}, outside ${T.name} (${intMin(T)} … ${intMax(T)}). That is **undefined behaviour**, not wrap-around: C gives no result, and real hardware returns different values ([[float-to-int]]).` };
    const bits = mod(t, T.bits);
    return { src, dst: { text: String(t), bits, value: t }, hl: [], status: Number.isInteger(srcFloat) ? 'kept' : 'changed',
      how: `**${F.name} → integer**: the fraction is **cut off toward zero** (${srcText} → ${t}), not rounded ([[float-to-int]]). On x86-64, for example, gcc emits \`${F.float === 'f' ? 'cvttss2si' : 'cvttsd2si'}\` ("convert with truncation").` };
  }

  // 5. floating → floating (C17 6.3.1.5)
  const x = T.float === 'f' ? Math.fround(srcFloat) : srcFloat;
  const dst = { text: formatFloat(x, T.float!), bits: floatBits(x, T.float!), value: x };
  if (Object.is(x, srcFloat) || (Number.isNaN(x) && Number.isNaN(srcFloat)))
    return { src, dst, hl: [], status: 'kept', how: `**${F.name} → ${T.name}**: exact${T.float === 'd' ? ' (every float is also a double)' : ''}.` };
  if (!Number.isFinite(x))
    return { src, dst, hl: [], status: 'ub', how: `**double → float, out of range**: ${srcText} is beyond FLT_MAX (≈ 3.4e38). The core C17 rules make this **undefined**; gcc on x86-64 follows IEEE 754 (C17 Annex F), where it overflows to **${dst.text}**.` };
  return { src, dst, hl: [], status: 'rounded', how: `**double → float, rounded** to the nearest float, **${dst.text}** ([[float-precision]]).` };
}
