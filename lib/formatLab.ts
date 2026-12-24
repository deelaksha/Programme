/**
 * Format-string walkthrough: splits a printf format into conversion specifications (C17 7.21.6.1), matches each with
 * its argument and produces the text exactly as glibc's printf does, including snprintf truncation.
 * Floating conversions round the exact binary value of the double half-to-even (the default rounding mode), which is
 * what glibc does and what Number.prototype.toFixed does not. tests/unit/formatLab.test.cjs compares every result
 * with real snprintf output.
 */

export type Spec = {
  text: string;                 // e.g. "%-8.3f"
  start: number;                // index in the format
  flags: string;                // any of - + space # 0
  width?: number | '*';
  precision?: number | '*';
  length: '' | 'h' | 'hh' | 'l' | 'll' | 'z';
  conv: 'd' | 'i' | 'u' | 'x' | 'X' | 'o' | 'c' | 's' | 'f' | 'e' | 'g' | 'E' | 'G' | '%';
};
export type Piece = { k: 'text'; text: string; start: number } | ({ k: 'spec' } & Spec);
export type Arg = { kind: 'int'; value: bigint; src: string } | { kind: 'double'; value: number; src: string } | { kind: 'string'; value: string; src: string } | { kind: 'char'; value: number; src: string };

export const CONV_INFO: Record<Spec['conv'], string> = {
  d: 'signed decimal integer (int)', i: 'signed decimal integer (int)', u: 'unsigned decimal', x: 'unsigned hexadecimal, lowercase', X: 'unsigned hexadecimal, uppercase',
  o: 'unsigned octal', c: 'one character (an int converted to unsigned char)', s: 'a string: characters up to the \'\\0\'',
  f: 'decimal notation, 6 digits after the point by default', e: 'scientific notation d.ddde±dd', E: 'scientific notation with E',
  g: 'the shorter of %e and %f for the value; trailing zeros removed', G: 'like %g with E', '%': 'a literal %',
};

export function parse(fmt: string): Piece[] | { error: string } {
  const out: Piece[] = [];
  let i = 0, text = '', tstart = 0;
  const flush = () => { if (text) out.push({ k: 'text', text, start: tstart }); text = ''; };
  while (i < fmt.length) {
    if (fmt[i] !== '%') { if (!text) tstart = i; text += fmt[i++]; continue; }
    const m = /^%([-+ #0]*)(\*|\d+)?(?:\.(\*|\d*))?(hh|h|ll|l|z)?([diuxXocsfeEgG%])/.exec(fmt.slice(i));
    if (!m) return { error: `"${fmt.slice(i, i + 4)}…" is not a conversion this lab supports (d i u x X o c s f e E g G %, flags - + space # 0, width, precision, h hh l ll z).` };
    flush();
    const conv = m[5] as Spec['conv'];
    if (conv === '%' && m[0] !== '%%') return { error: 'Write %% for a literal percent sign, with nothing between the two characters.' };
    if (m[4] && 'cs'.includes(conv) && m[4] !== '') return { error: `%${m[4]}${conv} (wide characters) is not covered by this lab.` };
    if (m[4] && 'feEgG'.includes(conv)) return { error: `A length modifier on %${conv} is not needed: float arguments are promoted to double. (%Lf is for long double, not covered here.)` };
    out.push({ k: 'spec', text: m[0], start: i, flags: m[1], width: m[2] === '*' ? '*' : m[2] ? Number(m[2]) : undefined,
      precision: m[3] === undefined ? undefined : m[3] === '*' ? '*' : Number(m[3] || '0'), length: (m[4] ?? '') as Spec['length'], conv });
    i += m[0].length;
  }
  flush();
  return out;
}

/** Parses one argument as written in C: 42, -7, 3.5, 1e-3, 'A', "text", 255u. */
export function parseArg(src: string): Arg | { error: string } {
  const s = src.trim();
  if (/^"(?:[^"\\]|\\.)*"$/.test(s)) return { kind: 'string', value: JSON.parse(s.replace(/\\'/g, "'")), src: s };
  if (/^'(?:[^'\\]|\\[nt0\\'])'$/.test(s)) { const c = s.slice(1, -1); const v = c === '\\n' ? 10 : c === '\\t' ? 9 : c === '\\0' ? 0 : c.length === 2 ? c.charCodeAt(1) : c.charCodeAt(0); return { kind: 'char', value: v, src: s }; }
  if (/^[-+]?\d+[uUlL]*$/.test(s)) return { kind: 'int', value: BigInt(s.replace(/[uUlL]+$/, '')), src: s };
  if (/^0[xX][0-9a-fA-F]+[uUlL]*$/.test(s)) return { kind: 'int', value: BigInt(s.replace(/[uUlL]+$/, '')), src: s };
  if (/^[-+]?(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?[fF]?$/.test(s) && /[.eE]/.test(s)) return { kind: 'double', value: Number(s.replace(/[fF]$/, '')), src: s };
  return { error: `${s || '(empty)'}: write an integer (42), a double (3.5), a character ('A') or a string ("text").` };
}

/* ───── exact decimal rounding of a double ───── */
/** The exact value of a finite double as digits × 10^-scale (BigInt), e.g. 0.1 → 1000000000000000055511151231257827…×10^-55. */
function exact(x: number): { neg: boolean; digits: bigint; scale: number } {
  const neg = x < 0 || Object.is(x, -0);
  const buf = new DataView(new ArrayBuffer(8)); buf.setFloat64(0, Math.abs(x));
  const hi = buf.getUint32(0), lo = buf.getUint32(4);
  const expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e: number;
  if (expBits === 0) e = -1074; else { mant |= 1n << 52n; e = expBits - 1075; }
  if (e >= 0) return { neg, digits: mant << BigInt(e), scale: 0 };
  // mant / 2^-e = mant * 5^-e / 10^-e
  return { neg, digits: mant * 5n ** BigInt(-e), scale: -e };
}
/** Rounds digits×10^-scale to `keep` decimal places, half to even. */
function roundTo(digits: bigint, scale: number, keep: number): bigint {
  if (keep >= scale) return digits * 10n ** BigInt(keep - scale);
  const div = 10n ** BigInt(scale - keep), q = digits / div, r = digits % div, half = div / 2n;
  return r > half || (r === half && div % 2n === 0n && q % 2n === 1n) ? q + 1n : q;
}
function fixed(x: number, prec: number): string {
  const { digits, scale } = exact(x);
  const n = roundTo(digits, scale, prec).toString().padStart(prec + 1, '0');
  return prec ? `${n.slice(0, -prec)}.${n.slice(-prec)}` : n;
}
/** Mantissa digits (prec+1 of them) and decimal exponent of |x| rounded for %e. */
function sci(x: number, prec: number): { m: string; exp: number } {
  if (x === 0) return { m: '0'.repeat(prec + 1), exp: 0 };
  const { digits, scale } = exact(x);
  const len = digits.toString().length;
  let exp = len - 1 - scale;                       // value = 0.d… × 10^(len-scale)
  let r = roundTo(digits, scale, prec - exp);
  if (r.toString().length > prec + 1) { exp++; r = roundTo(digits, scale, prec - exp); }
  return { m: r.toString(), exp };
}

function pad(body: string, sign: string, prefix: string, width: number, flags: string, zeroOk: boolean): string {
  const len = sign.length + prefix.length + body.length;
  if (len >= width) return sign + prefix + body;
  if (flags.includes('-')) return sign + prefix + body + ' '.repeat(width - len);
  if (flags.includes('0') && zeroOk) return sign + prefix + '0'.repeat(width - len) + body;
  return ' '.repeat(width - len) + sign + prefix + body;
}
const BITS: Record<Spec['length'], number> = { '': 32, h: 16, hh: 8, l: 64, ll: 64, z: 64 };

export type Done = { spec: Spec; args: Arg[]; out: string; note: string; problem?: string };

/** Formats one specification with its argument(s). Returns a problem (undefined behaviour / mismatch) instead of text when the call would be wrong. */
export function formatOne(spec: Spec, take: () => Arg | undefined): Done {
  const used: Arg[] = [];
  const next = () => { const a = take(); if (a) used.push(a); return a; };
  let width = spec.width, precision = spec.precision, flags = spec.flags;
  if (width === '*') { const a = next(); if (!a || a.kind !== 'int') return { spec, args: used, out: '', note: '', problem: 'The * width needs an int argument before the value.' }; const w = Number(a.value); if (w < 0) { flags += '-'; width = -w; } else width = w; }
  if (precision === '*') { const a = next(); if (!a || a.kind !== 'int') return { spec, args: used, out: '', note: '', problem: 'The .* precision needs an int argument before the value.' }; const p = Number(a.value); precision = p < 0 ? undefined : p; }
  const w = (width as number | undefined) ?? 0;
  if (spec.conv === '%') return { spec, args: used, out: '%', note: 'A literal percent sign; no argument is used.' };
  const a = next();
  if (!a) return { spec, args: used, out: '', note: '', problem: `No argument is left for ${spec.text}: the behaviour is undefined (printf reads whatever is in the next argument slot). gcc -Wformat warns about this.` };
  const c = spec.conv;
  if ('diuxXoc'.includes(c)) {
    if (a.kind !== 'int' && a.kind !== 'char') return { spec, args: used, out: '', note: '', problem: `${spec.text} expects an integer but receives ${a.kind === 'double' ? 'a double' : 'a string'} (${a.src}): undefined behaviour, and the printed value is unrelated to it. gcc -Wformat reports the mismatch.` };
    let v = a.kind === 'char' ? BigInt(a.value) : a.value;
    const bits = c === 'c' ? 8 : BITS[spec.length];
    const signed = c === 'd' || c === 'i';
    const lim = 1n << BigInt(bits);
    if (a.kind === 'int' && spec.length === '' && (v > 4294967295n || v < -2147483648n)) return { spec, args: used, out: '', note: '', problem: `${a.src} is wider than int, so it is passed as a long: ${spec.text} would read the wrong type (use %l${c}).` };
    if (spec.length === '' && a.kind === 'int' && signed && v > 2147483647n) return { spec, args: used, out: '', note: '', problem: `${a.src} has type unsigned or long, not int: use %u or %ld.` };
    if (c === 'c') {
      const ch = String.fromCharCode(Number(((v % 256n) + 256n) % 256n));
      return { spec, args: used, out: pad(ch, '', '', w, flags, false), note: `The int ${v} is converted to unsigned char and printed as the character ${JSON.stringify(ch)}.` };
    }
    // reduce to the target type, as the conversion reinterprets it
    v = ((v % lim) + lim) % lim;
    if (signed && v >= lim / 2n) v -= lim;
    const neg = v < 0n, mag = neg ? -v : v;
    let digits = mag.toString(c === 'x' || c === 'X' ? 16 : c === 'o' ? 8 : 10);
    if (c === 'X') digits = digits.toUpperCase();
    const prec = precision as number | undefined;
    if (prec !== undefined) digits = prec === 0 && mag === 0n ? '' : digits.padStart(prec, '0');
    let prefix = '';
    if (flags.includes('#') && mag !== 0n && (c === 'x' || c === 'X')) prefix = c === 'x' ? '0x' : '0X';
    if (flags.includes('#') && c === 'o' && !digits.startsWith('0')) digits = '0' + digits;
    const sign = signed ? (neg ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') : '';
    const out = pad(digits, sign, prefix, w, flags, prec === undefined);
    const shown = (signed ? v : mag).toString();
    const note = shown !== (a.kind === 'char' ? String(a.value) : a.value.toString()) ? `${a.src} does not fit the ${spec.length || ''}${signed ? 'int' : 'unsigned'} the conversion reads, so it is reduced modulo 2^${bits}: ${shown}.`
      : prec !== undefined && prec > mag.toString().length ? `The precision ${prec} is the minimum number of digits: zeros are added in front.`
      : w > out.trimStart().length || flags.includes('-') && w > 0 ? `Width ${w}: padded to ${w} characters${flags.includes('-') ? ', on the right because of -' : flags.includes('0') && prec === undefined ? ' with zeros after the sign' : ' with spaces on the left'}.` : `${CONV_INFO[c]}.`;
    const strict = !signed && a.kind === 'int' && a.value < 0n && spec.length === ''
      ? ` Strictly, ${spec.text} expects an unsigned int and ${a.src} is a negative int, which C17 7.21.6.1p9 makes undefined; glibc prints the same bits as unsigned. Write ${a.src.replace(/^-/, '')}u-style unsigned values, or cast: (unsigned)${a.src}.` : '';
    return { spec, args: used, out, note: note + strict };
  }
  if ('feEgG'.includes(c)) {
    if (a.kind !== 'double') return { spec, args: used, out: '', note: '', problem: `${spec.text} expects a double but receives ${a.kind === 'string' ? 'a string' : `the int ${a.src}`}: undefined behaviour. An int is not converted to double by printf; write ${a.kind === 'int' ? `${a.src}.0 or (double)${a.src}` : 'a number'}.` };
    const x = a.value;
    const sign = x < 0 || Object.is(x, -0) ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
    if (!Number.isFinite(x)) {
      const body = Number.isNaN(x) ? 'nan' : 'inf';
      return { spec, args: used, out: pad(c === 'E' || c === 'G' ? body.toUpperCase() : body, sign, '', w, flags, false), note: 'Infinity and NaN print as words; 0 padding does not apply.' };
    }
    const P = (precision as number | undefined) ?? 6;
    let body: string;
    let note: string;
    const expStr = (e: number, up: boolean) => `${up ? 'E' : 'e'}${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`;
    if (c === 'f') {
      body = fixed(x, P); if (P === 0 && flags.includes('#')) body += '.';
      note = `Rounded to ${P} digit${P === 1 ? '' : 's'} after the point. ${String(x).length > 12 || x !== Number(body) ? `The double holds ${exactText(x)}, which is what gets rounded.` : ''}`.trim();
    } else if (c === 'e' || c === 'E') {
      const { m, exp } = sci(x, P);
      body = (P ? `${m[0]}.${m.slice(1)}` : m + (flags.includes('#') ? '.' : '')) + expStr(exp, c === 'E');
      note = `One digit before the point, ${P} after, and the power of ten.`;
    } else {
      const Pg = P === 0 ? 1 : P;
      const { exp } = sci(x, Pg - 1);
      if (Pg > exp && exp >= -4) { body = fixed(x, Pg - 1 - exp); note = `The exponent ${exp} is between -4 and the precision ${Pg}, so %g uses %f style with ${Pg - 1 - exp} decimals`; }
      else { const s = sci(x, Pg - 1); body = (Pg > 1 ? `${s.m[0]}.${s.m.slice(1)}` : s.m) + expStr(s.exp, c === 'G'); note = `The exponent ${exp} is ${exp < -4 ? 'below -4' : `at least the precision ${Pg}`}, so %g uses %e style`; }
      if (!flags.includes('#')) {
        const [mant, ex = ''] = body.split(/(?=[eE])/);
        body = (mant.includes('.') ? mant.replace(/0+$/, '').replace(/\.$/, '') : mant) + ex;
        note += '; trailing zeros are removed.';
      } else {
        // # also keeps the decimal point when no digits follow it (123457.)
        const [mant, ex = ''] = body.split(/(?=[eE])/);
        if (!mant.includes('.')) body = mant + '.' + ex;
        note += '; # keeps the trailing zeros and the decimal point.';
      }
    }
    return { spec, args: used, out: pad(body, sign, '', w, flags, true), note };
  }
  // %s
  if (a.kind !== 'string') return { spec, args: used, out: '', note: '', problem: `%s expects a pointer to a string but receives ${a.src}: printf would treat the value as an address and almost certainly crash. gcc -Wformat reports it.` };
  const P = precision as number | undefined;
  const s = P === undefined ? a.value : a.value.slice(0, P);
  return { spec, args: used, out: pad(s, '', '', w, flags, false), note: P !== undefined && P < a.value.length ? `The precision ${P} is the maximum number of characters: the string is cut.` : `${CONV_INFO.s}.` };
}

export function exactText(x: number): string {
  const { neg, digits, scale } = exact(x);
  const s = digits.toString().padStart(scale + 1, '0');
  const t = scale ? `${s.slice(0, -scale)}.${s.slice(-scale)}`.replace(/0+$/, '').replace(/\.$/, '') : s;
  return (neg ? '-' : '') + (t.length > 40 ? t.slice(0, 40) + '…' : t);
}

export type Result = { pieces: Piece[]; done: (Done | { text: string })[]; out: string; problem?: string; unused: Arg[] };
export function run(fmt: string, args: Arg[]): Result | { error: string } {
  const pieces = parse(fmt);
  if ('error' in pieces) return pieces;
  let k = 0;
  const take = () => args[k++];
  const done: Result['done'] = [];
  let out = '';
  for (const p of pieces) {
    if (p.k === 'text') { done.push({ text: p.text }); out += p.text; continue; }
    const d = formatOne(p, take);
    done.push(d);
    if (d.problem) return { pieces, done, out, problem: d.problem, unused: [] };
    out += d.out;
  }
  return { pieces, done, out, unused: args.slice(k) };
}

/** What snprintf(buf, size, …) leaves in buf and returns, for the full output text. */
export function snprintfResult(full: string, size: number) {
  const stored = size === 0 ? '' : full.slice(0, size - 1);
  return { stored, ret: full.length, truncated: full.length >= size, bytes: size === 0 ? 0 : stored.length + 1 };
}

export const PRESETS: { id: string; title: string; fmt: string; args: string[]; size: number }[] = [
  { id: 'basic', title: 'Width, precision and flags', fmt: '[%5d] [%-5d] [%05d] [%+d] [%.3d]', args: ['42', '42', '42', '42', '7'], size: 64 },
  { id: 'float', title: 'Rounding a double', fmt: '%.2f %.2f %.1f %f', args: ['0.125', '0.135', '2.25', '0.1'], size: 64 },
  { id: 'g', title: '%g chooses a style', fmt: '%g %g %g %g %#g', args: ['100000.0', '1000000.0', '0.0001', '0.00001', '1.5'], size: 64 },
  { id: 'hex', title: 'Hexadecimal, octal and #', fmt: '%x %X %#x %o %#o %08X', args: ['255', '255', '255', '8', '8', '48879'], size: 64 },
  { id: 'star', title: 'Width from an argument (*)', fmt: '|%*d|%-*s|%.*f|', args: ['6', '42', '6', '"ab"', '2', '3.14159'], size: 64 },
  { id: 'string', title: 'Strings and precision', fmt: '[%s] [%.3s] [%8s] [%-8s]', args: ['"network"', '"network"', '"eth0"', '"eth0"'], size: 64 },
  { id: 'trunc', title: 'snprintf truncation', fmt: '%s:%d', args: ['"Ethernet12"', '9100'], size: 8 },
  { id: 'mismatch', title: 'A mismatched argument', fmt: '%d items, %f each', args: ['3', '2'], size: 64 },
  { id: 'wrap', title: 'Values that do not fit hh and h', fmt: '%hhd %hhu %hd %u', args: ['300', '-1', '70000', '-1'], size: 64 },
];
