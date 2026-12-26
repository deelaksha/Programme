/**
 * The integer inspector: one value stored in one integer type, shown every way at once (decimal, binary, octal,
 * hexadecimal, its bytes in little- and big-endian order, and the same bits read as signed and as unsigned).
 * Reference platform: gcc on x86-64 Linux (LP64, 8-bit bytes, two's complement, plain char signed, little-endian).
 */
export type IType = { name: string; bits: number; signed: boolean };
export const ITYPES: IType[] = [
  { name: 'char', bits: 8, signed: true }, { name: 'signed char', bits: 8, signed: true }, { name: 'unsigned char', bits: 8, signed: false },
  { name: 'short', bits: 16, signed: true }, { name: 'unsigned short', bits: 16, signed: false },
  { name: 'int', bits: 32, signed: true }, { name: 'unsigned int', bits: 32, signed: false },
  { name: 'long', bits: 64, signed: true }, { name: 'unsigned long', bits: 64, signed: false },
  { name: 'long long', bits: 64, signed: true }, { name: 'unsigned long long', bits: 64, signed: false },
  { name: 'int8_t', bits: 8, signed: true }, { name: 'uint8_t', bits: 8, signed: false }, { name: 'int16_t', bits: 16, signed: true }, { name: 'uint16_t', bits: 16, signed: false },
  { name: 'int32_t', bits: 32, signed: true }, { name: 'uint32_t', bits: 32, signed: false }, { name: 'int64_t', bits: 64, signed: true }, { name: 'uint64_t', bits: 64, signed: false },
];

/** Reads a C-style integer: decimal, 0x hex, 0b binary, leading-0 octal, with an optional minus sign. */
export function parseInteger(text: string): bigint | null {
  const t = text.trim().replace(/[uUlL]+$/, '');
  const m = /^(-)?(0[xX][0-9a-fA-F]+|0[bB][01]+|0[0-7]*|[1-9][0-9]*)$/.exec(t);
  if (!m) return null;
  const body = m[2];
  const v = /^0[bB]/.test(body) ? BigInt(body) : /^0[0-7]+$/.test(body) ? BigInt('0o' + body.slice(1)) : BigInt(body);
  return m[1] ? -v : v;
}

export type Inspected = {
  type: IType; bytes: number; min: bigint; max: bigint; pattern: bigint;
  value: bigint; signedValue: bigint; unsignedValue: bigint;
  decimal: string; hex: string; octal: string; binary: string;
  little: string[]; big: string[];
  /** what storing the input did, when it did not fit */
  converted?: string;
};

const group = (s: string, n: number) => s.replace(new RegExp(`(.{${n}})(?=.)`, 'g'), '$1 ');

export function inspect(typeName: string, input: bigint): Inspected {
  const type = ITYPES.find(t => t.name === typeName) ?? ITYPES[5];
  const mod = 1n << BigInt(type.bits);
  const min = type.signed ? -(mod / 2n) : 0n, max = type.signed ? mod / 2n - 1n : mod - 1n;
  const pattern = ((input % mod) + mod) % mod;
  const signedValue = pattern >= mod / 2n ? pattern - mod : pattern;
  const value = type.signed ? signedValue : pattern;
  const bytes = type.bits / 8;
  const hexDigits = pattern.toString(16).padStart(bytes * 2, '0');
  const be = hexDigits.match(/../g)!.map(b => b.toUpperCase());
  let converted: string | undefined;
  if (input < min || input > max) converted = type.signed
    ? `${input} does not fit in ${type.name} (${min} to ${max}). Converting it is implementation-defined in C17 (or raises a signal); gcc keeps the low ${type.bits} bits, giving ${value}.`
    : `${input} does not fit in ${type.name} (0 to ${max}). C defines the result: the value modulo 2^${type.bits}, which is ${value}.`;
  return {
    type, bytes, min, max, pattern, value, signedValue, unsignedValue: pattern,
    decimal: value.toString(), hex: '0x' + hexDigits.toUpperCase(), octal: '0' + pattern.toString(8),
    binary: group(pattern.toString(2).padStart(type.bits, '0'), 8),
    little: [...be].reverse(), big: be, converted,
  };
}
