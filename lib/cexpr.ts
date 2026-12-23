/**
 * A small C17 expression engine for the interactive labs. It parses and evaluates the arithmetic, relational,
 * logical, bitwise, assignment, increment, conditional, comma, cast and sizeof operators over scalar variables,
 * applying C's own rules:
 * - integer promotions and the usual arithmetic conversions
 * - the type of every literal
 * - wrap-around of unsigned results
 * - truncating division
 * - short-circuit evaluation
 *
 * It is not JavaScript arithmetic: integers are exact BigInts, checked against the width of their C type, and
 * `float` results are rounded to single precision after each operation.
 *
 * Model: gcc on x86-64 Linux (LP64: int 32, long 64 bits; plain char is signed; IEEE 754 floating point).
 * Where C gives no defined result (undefined behaviour), evaluation stops and explains why instead of
 * inventing a value. Implementation-defined results show what gcc does and are flagged as such.
 * Anything outside the supported subset is reported as unsupported, so the learner can run real code instead.
 */
import { formatFloat, intToFloat } from './convert';

/* ───────────── types ───────────── */

export type CT = { name: string; kind: 'int' | 'float' | 'bool'; bits: number; signed: boolean; rank: number };
const T = (name: string, kind: CT['kind'], bits: number, signed: boolean, rank: number): CT => ({ name, kind, bits, signed, rank });
export const TYPES: Record<string, CT> = {
  _Bool: T('_Bool', 'bool', 8, false, 0),
  char: T('char', 'int', 8, true, 1),
  'signed char': T('signed char', 'int', 8, true, 1),
  'unsigned char': T('unsigned char', 'int', 8, false, 1),
  short: T('short', 'int', 16, true, 2),
  'unsigned short': T('unsigned short', 'int', 16, false, 2),
  int: T('int', 'int', 32, true, 3),
  'unsigned int': T('unsigned int', 'int', 32, false, 3),
  long: T('long', 'int', 64, true, 4),
  'unsigned long': T('unsigned long', 'int', 64, false, 4),
  'long long': T('long long', 'int', 64, true, 5),
  'unsigned long long': T('unsigned long long', 'int', 64, false, 5),
  float: T('float', 'float', 32, true, 10),
  double: T('double', 'float', 64, true, 11),
};
const INT = TYPES.int, SIZE_T = TYPES['unsigned long'];
const isInt = (t: CT) => t.kind !== 'float';
const pow2 = (n: number) => 1n << BigInt(n);
const minOf = (t: CT) => (t.kind === 'bool' ? 0n : t.signed ? -pow2(t.bits - 1) : 0n);
const maxOf = (t: CT) => (t.kind === 'bool' ? 1n : t.signed ? pow2(t.bits - 1) - 1n : pow2(t.bits) - 1n);
const unsignedOf = (t: CT) => Object.values(TYPES).find(u => u.kind === 'int' && !u.signed && u.rank === t.rank)!;

/** Type spellings accepted in declarations and casts, mapped to their canonical name. */
const SPELLINGS: Record<string, string> = {
  '_Bool': '_Bool', 'bool': '_Bool', 'char': 'char', 'signed char': 'signed char', 'unsigned char': 'unsigned char',
  'short': 'short', 'short int': 'short', 'signed short': 'short', 'signed short int': 'short', 'unsigned short': 'unsigned short', 'unsigned short int': 'unsigned short',
  'int': 'int', 'signed': 'int', 'signed int': 'int', 'unsigned': 'unsigned int', 'unsigned int': 'unsigned int',
  'long': 'long', 'long int': 'long', 'signed long': 'long', 'signed long int': 'long', 'unsigned long': 'unsigned long', 'unsigned long int': 'unsigned long',
  'long long': 'long long', 'long long int': 'long long', 'signed long long': 'long long', 'signed long long int': 'long long', 'unsigned long long': 'unsigned long long', 'unsigned long long int': 'unsigned long long',
  'float': 'float', 'double': 'double',
  'int8_t': 'signed char', 'uint8_t': 'unsigned char', 'int16_t': 'short', 'uint16_t': 'unsigned short', 'int32_t': 'int', 'uint32_t': 'unsigned int',
  'int64_t': 'long', 'uint64_t': 'unsigned long', 'size_t': 'unsigned long',
};
const TYPE_WORDS = new Set(['_Bool', 'bool', 'char', 'short', 'int', 'long', 'signed', 'unsigned', 'float', 'double', 'int8_t', 'uint8_t', 'int16_t', 'uint16_t', 'int32_t', 'uint32_t', 'int64_t', 'uint64_t', 'size_t']);

/* ───────────── values ───────────── */

export type Val = { t: CT; v: bigint | number };
export const iv = (t: CT, v: bigint): Val => ({ t, v });

/** printf("%.<p>g", x), digit for digit (glibc prints the exact binary value, correctly rounded). */
export function fmtG(x: number, p: number): string {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x < 0 ? '-inf' : 'inf';
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  const e = Number(x.toExponential(p - 1).split('e')[1]);
  const strip = (m: string) => (m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m);
  if (e < -4 || e >= p) {
    const [m, ex] = x.toExponential(p - 1).split('e');
    const n = Number(ex);
    return `${strip(m)}e${n < 0 ? '-' : '+'}${String(Math.abs(n)).padStart(2, '0')}`;
  }
  return strip(x.toFixed(p - 1 - e));
}

/** How a value prints in C (the generated program uses the same formats), plus its bit pattern in hex. */
export function show(x: Val): { text: string; hex: string; bin?: string } {
  if (x.t.kind === 'float') return { text: fmtG(x.v as number, x.t.bits === 32 ? 9 : 17), hex: '' };
  const v = x.v as bigint, bits = x.t.bits;
  const pattern = v < 0n ? v + pow2(bits) : v;
  return { text: String(v), hex: '0x' + pattern.toString(16).toUpperCase().padStart(bits / 4, '0'), bin: bits <= 32 ? pattern.toString(2).padStart(bits, '0') : undefined };
}

/* ───────────── tokens ───────────── */

export type Tok = { k: 'num' | 'char' | 'id' | 'op' | 'type'; s: string; at: number };
const OPS = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '^=', '|=',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '?', ':', ',', '(', ')', ';', '[', ']', '{', '}', '.'];

export class CError extends Error {
  constructor(public stage: 'syntax' | 'type' | 'unsupported', message: string, public at = -1) { super(message); }
}

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
    const num = /^(?:0[xX][0-9a-fA-F]*(?:\.[0-9a-fA-F]*)?(?:[pP][+-]?\d+)?|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)[a-zA-Z_]*/.exec(src.slice(i));
    if (num) { out.push({ k: 'num', s: num[0], at: i }); i += num[0].length; continue; }
    if (c === "'") {
      const m = /^'(?:\\(?:x[0-9a-fA-F]+|[0-7]{1,3}|.)|[^'\\\n])'/.exec(src.slice(i));
      if (!m) throw new CError('syntax', 'unterminated or empty character constant', i);
      out.push({ k: 'char', s: m[0], at: i }); i += m[0].length; continue;
    }
    if (c === '"') throw new CError('unsupported', 'string literals are not supported by this visualiser: run the code in the editor instead', i);
    const id = /^[A-Za-z_]\w*/.exec(src.slice(i));
    if (id) { out.push({ k: TYPE_WORDS.has(id[0]) ? 'type' : 'id', s: id[0], at: i }); i += id[0].length; continue; }
    const op = OPS.find(o => src.startsWith(o, i));
    if (op) { out.push({ k: 'op', s: op, at: i }); i += op.length; continue; }
    throw new CError('syntax', `unexpected character '${c}'`, i);
  }
  return out;
}

/* ───────────── literals ───────────── */

function intLiteral(s: string): Val {
  const m = /^(0[xX][0-9a-fA-F]+|0[0-7]*|[1-9]\d*)([uU]?(?:ll|LL|l|L)?|(?:ll|LL|l|L)[uU])$/.exec(s);
  if (!m) {
    if (/^0[0-7]*[89]/.test(s)) throw new CError('syntax', `invalid digit in octal constant '${s}': a leading 0 means octal, which has only the digits 0-7`);
    if (/^0[bB][01]+/.test(s)) throw new CError('unsupported', 'binary constants (0b…) are a GCC extension in C17, not standard C; use hex instead');
    throw new CError('syntax', `invalid integer constant '${s}'`);
  }
  const [, digits, suf] = m;
  const value = digits.length > 1 && digits[0] === '0' && !/[xX]/.test(digits) ? BigInt('0o' + digits.slice(1)) : BigInt(digits);
  const decimal = /^[1-9]|^0$/.test(digits) && !/[xX]/.test(digits);
  const u = /[uU]/.test(suf), ll = /ll|LL/.test(suf), l = !ll && /[lL]/.test(suf);
  // C17 6.4.4.1: the first type in the list that can represent the value
  const list = u ? (ll ? ['unsigned long long'] : l ? ['unsigned long', 'unsigned long long'] : ['unsigned int', 'unsigned long', 'unsigned long long'])
    : decimal ? (ll ? ['long long'] : l ? ['long', 'long long'] : ['int', 'long', 'long long'])
    : (ll ? ['long long', 'unsigned long long'] : l ? ['long', 'unsigned long', 'long long', 'unsigned long long'] : ['int', 'unsigned int', 'long', 'unsigned long', 'long long', 'unsigned long long']);
  const t = list.map(n => TYPES[n]).find(t => value <= maxOf(t));
  if (!t) throw new CError('type', `integer constant '${s}' is too large for any integer type`);
  return iv(t, value);
}

function floatLiteral(s: string): Val {
  const m = /^(.*?)([fFlL]?)$/.exec(s)!;
  if (/[lL]/.test(m[2])) throw new CError('unsupported', 'long double is not modelled by this visualiser');
  const x = Number(m[1].replace(/^(0[xX].*)$/, h => String(hexFloat(h))));
  if (Number.isNaN(x)) throw new CError('syntax', `invalid floating constant '${s}'`);
  return m[2] ? { t: TYPES.float, v: Math.fround(x) } : { t: TYPES.double, v: x };
}
function hexFloat(h: string) {
  const m = /^0[xX]([0-9a-fA-F]*)\.?([0-9a-fA-F]*)[pP]([+-]?\d+)$/.exec(h);
  if (!m) return NaN;
  const mant = parseInt(m[1] + m[2] || '0', 16) / 16 ** m[2].length;
  return mant * 2 ** Number(m[3]);
}

const ESC: Record<string, number> = { n: 10, t: 9, r: 13, '0': 0, a: 7, b: 8, f: 12, v: 11, '\\': 92, "'": 39, '"': 34, '?': 63 };
function charLiteral(s: string): Val {
  const body = s.slice(1, -1);
  let code: number;
  if (body[0] !== '\\') code = body.codePointAt(0)!;
  else if (body[1] === 'x') code = parseInt(body.slice(2), 16);
  else if (/[0-7]/.test(body[1])) code = parseInt(body.slice(1), 8);
  else if (body[1] in ESC) code = ESC[body[1]];
  else throw new CError('syntax', `unknown escape sequence '${body}'`);
  if (code > 255) throw new CError('unsupported', 'only single-byte characters are supported');
  // A character constant has type int; its value is the char value: on gcc/x86-64 plain char is signed, so '\xFF' is -1.
  return iv(INT, BigInt(code > 127 ? code - 256 : code));
}

/* ───────────── syntax tree ───────────── */

export type Node =
  | { k: 'lit'; id: number; src: string; val: Val }
  | { k: 'var'; id: number; src: string; name: string }
  | { k: 'unary'; id: number; src: string; op: string; a: Node }
  | { k: 'post'; id: number; src: string; op: '++' | '--'; a: Node }
  | { k: 'pre'; id: number; src: string; op: '++' | '--'; a: Node }
  | { k: 'cast'; id: number; src: string; to: CT; a: Node }
  | { k: 'sizeof'; id: number; src: string; a?: Node; of?: CT }
  | { k: 'bin'; id: number; src: string; op: string; a: Node; b: Node }
  | { k: 'assign'; id: number; src: string; op: string; a: Node; b: Node }
  | { k: 'cond'; id: number; src: string; c: Node; a: Node; b: Node }
  | { k: 'comma'; id: number; src: string; a: Node; b: Node };

type NodeBody = Node extends infer N ? (N extends Node ? Omit<N, 'id' | 'src'> : never) : never;

const BIN_PREC: Record<string, number> = { '*': 3, '/': 3, '%': 3, '+': 4, '-': 4, '<<': 5, '>>': 5, '<': 6, '<=': 6, '>': 6, '>=': 6, '==': 7, '!=': 7, '&': 8, '^': 9, '|': 10, '&&': 11, '||': 12 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '^=', '|=']);

class Parser {
  i = 0; n = 0;
  constructor(public src: string, public toks: Tok[]) {}
  peek(o = 0) { return this.toks[this.i + o]; }
  at() { return this.peek()?.at ?? this.src.length; }
  is(s: string) { return this.peek()?.k === 'op' && this.peek().s === s; }
  eat(s: string) { if (!this.is(s)) throw new CError('syntax', `expected '${s}'${this.peek() ? ` before '${this.peek().s}'` : ' at the end'}`, this.at()); this.i++; }
  node(n: NodeBody, from: number): Node {
    const end = this.i > 0 ? this.toks[this.i - 1].at + this.toks[this.i - 1].s.length : 0;
    return { ...n, id: this.n++, src: this.src.slice(from, end).trim() } as Node;
  }
  typeName(): CT | null {
    const words: string[] = [];
    while (this.peek()?.k === 'type') words.push(this.toks[this.i++].s);
    if (!words.length) return null;
    const canon = SPELLINGS[words.join(' ')];
    if (!canon) throw new CError('syntax', `'${words.join(' ')}' is not a type this visualiser knows`, this.at());
    if (this.is('*')) throw new CError('unsupported', 'pointer types are not supported by this visualiser');
    return TYPES[canon];
  }
  expr(): Node {                      // comma: level 15
    const from = this.at();
    let a = this.assign();
    while (this.is(',')) { this.i++; const b = this.assign(); a = this.node({ k: 'comma', a, b }, from); }
    return a;
  }
  assign(): Node {                    // level 14, right to left
    const from = this.at();
    const a = this.cond();
    const t = this.peek();
    if (t?.k === 'op' && ASSIGN.has(t.s)) {
      this.i++;
      if (a.k !== 'var') throw new CError('type', `the left operand of '${t.s}' must be a variable (a modifiable lvalue); '${a.src}' is a value`, t.at);
      const b = this.assign();
      return this.node({ k: 'assign', op: t.s, a, b }, from);
    }
    return a;
  }
  cond(): Node {                      // level 13, right to left
    const from = this.at();
    const c = this.binary(12);
    if (!this.is('?')) return c;
    this.i++;
    const a = this.expr();
    this.eat(':');
    const b = this.cond();
    return this.node({ k: 'cond', c, a, b }, from);
  }
  binary(level: number): Node {       // levels 3..12, left to right
    if (level < 3) return this.unary();
    const from = this.at();
    let a = this.binary(level - 1);
    for (;;) {
      const t = this.peek();
      if (!(t?.k === 'op' && BIN_PREC[t.s] === level)) return a;
      this.i++;
      const b = this.binary(level - 1);
      a = this.node({ k: 'bin', op: t.s, a, b }, from);
    }
  }
  unary(): Node {                     // level 2, right to left
    const from = this.at();
    const t = this.peek();
    if (!t) throw new CError('syntax', 'expected an expression at the end', this.at());
    if (t.k === 'op' && (t.s === '++' || t.s === '--')) { this.i++; const a = this.unary(); this.lvalue(a, t.s); return this.node({ k: 'pre', op: t.s, a }, from); }
    if (t.k === 'op' && ['+', '-', '!', '~'].includes(t.s)) { this.i++; const a = this.unary(); return this.node({ k: 'unary', op: t.s, a }, from); }
    if (t.k === 'op' && (t.s === '&' || t.s === '*')) throw new CError('unsupported', `unary '${t.s}' (pointers) is not supported by this visualiser; the Pointers lesson has its own lab`, t.at);
    if (t.k === 'id' && t.s === 'sizeof') {
      this.i++;
      if (this.is('(') && this.peek(1)?.k === 'type') { this.i++; const of = this.typeName()!; this.eat(')'); return this.node({ k: 'sizeof', of }, from); }
      const a = this.unary();
      return this.node({ k: 'sizeof', a }, from);
    }
    if (t.k === 'op' && t.s === '(' && this.peek(1)?.k === 'type') {
      this.i++; const to = this.typeName()!; this.eat(')');
      const a = this.unary();
      return this.node({ k: 'cast', to, a }, from);
    }
    return this.postfix();
  }
  lvalue(a: Node, op: string) {
    if (a.k !== 'var') throw new CError('type', `lvalue required as ${op === '++' ? 'increment' : 'decrement'} operand: '${a.src}' is a value, not a variable`);
  }
  postfix(): Node {                   // level 1
    const from = this.at();
    let a = this.primary();
    for (;;) {
      if (this.is('++') || this.is('--')) { const op = this.toks[this.i++].s as '++' | '--'; this.lvalue(a, op); a = this.node({ k: 'post', op, a }, from); continue; }
      if (this.is('(') || this.is('[') || this.is('.') || this.is('->'))
        throw new CError('unsupported', `'${this.peek().s}' (${this.is('(') ? 'function calls' : this.is('[') ? 'arrays' : 'structure members'}) is not supported by this visualiser; run it in the editor instead`, this.at());
      return a;
    }
  }
  primary(): Node {
    const from = this.at();
    const t = this.peek();
    if (!t) throw new CError('syntax', 'expected an expression at the end', this.at());
    if (t.k === 'num') {
      this.i++;
      const isFloat = /^0[xX]/.test(t.s) ? /[pP.]/.test(t.s) : /[.eE]/.test(t.s);
      return this.node({ k: 'lit', val: isFloat ? floatLiteral(t.s) : intLiteral(t.s) }, from);
    }
    if (t.k === 'char') { this.i++; return this.node({ k: 'lit', val: charLiteral(t.s) }, from); }
    if (t.k === 'id') { this.i++; return this.node({ k: 'var', name: t.s }, from); }
    if (t.k === 'op' && t.s === '(') { this.i++; const e = this.expr(); this.eat(')'); return e; }
    throw new CError('syntax', `expected an expression before '${t.s}'`, t.at);
  }
}

/* ───────────── declarations ───────────── */

export type Decl = { name: string; t: CT; init?: Node };

export function parseDecls(src: string): Decl[] {
  const toks = tokenize(src), p = new Parser(src, toks), out: Decl[] = [];
  while (p.peek()) {
    const t = p.typeName();
    if (!t) throw new CError('syntax', `expected a type such as int or unsigned char, found '${p.peek().s}'`, p.at());
    for (;;) {
      const id = p.peek();
      if (id?.k !== 'id') throw new CError('syntax', 'expected a variable name', p.at());
      p.i++;
      if (out.some(d => d.name === id.s)) throw new CError('type', `redefinition of '${id.s}'`, id.at);
      if (p.is('[')) throw new CError('unsupported', 'arrays are not supported by this visualiser');
      let init: Node | undefined;
      if (p.is('=')) { p.i++; init = p.assign(); }
      out.push({ name: id.s, t, init });
      if (p.is(',')) { p.i++; continue; }
      if (p.peek()) p.eat(';');
      break;
    }
  }
  return out;
}

export function parseExpr(src: string): Node {
  const s = src.trim().replace(/;\s*$/, '');
  const toks = tokenize(s);
  if (!toks.length) throw new CError('syntax', 'type an expression');
  const p = new Parser(s, toks);
  const e = p.expr();
  if (p.peek()) throw new CError('syntax', `unexpected '${p.peek().s}'`, p.at());
  return e;
}

/* ───────────── static types ───────────── */

export const promote = (t: CT): CT => (isInt(t) && t.rank < INT.rank ? INT : t);

export function usual(a: CT, b: CT): CT {
  if (a.kind === 'float' && b.kind === 'float') return a.rank >= b.rank ? a : b;
  if (a.kind === 'float') return a;
  if (b.kind === 'float') return b;
  const x = promote(a), y = promote(b);
  if (x === y) return x;
  if (x.signed === y.signed) return x.rank >= y.rank ? x : y;
  const [u, s] = x.signed ? [y, x] : [x, y];
  if (u.rank >= s.rank) return u;
  if (s.bits > u.bits) return s;
  return unsignedOf(s);
}

export function typeOf(n: Node, vars: Map<string, CT>): CT {
  switch (n.k) {
    case 'lit': return n.val.t;
    case 'var': { const t = vars.get(n.name); if (!t) throw new CError('type', `'${n.name}' undeclared: declare it in the variables box`); return t; }
    case 'unary': {
      const t = typeOf(n.a, vars);
      if (n.op === '!') return INT;
      if (n.op === '~' && t.kind === 'float') throw new CError('type', `invalid operand to '~': ${t.name} (bitwise operators need integers)`);
      return promote(t);
    }
    case 'pre': case 'post': return typeOf(n.a, vars);
    case 'cast': typeOf(n.a, vars); return n.to;
    case 'sizeof': if (n.a) typeOf(n.a, vars); return SIZE_T;
    case 'bin': {
      const a = typeOf(n.a, vars), b = typeOf(n.b, vars);
      if (['%', '<<', '>>', '&', '|', '^'].includes(n.op) && (a.kind === 'float' || b.kind === 'float'))
        throw new CError('type', `invalid operands to '${n.op}' (have '${a.name}' and '${b.name}'): it needs integers${n.op === '%' ? '; use fmod() for floating point' : ''}`);
      if (['<', '<=', '>', '>=', '==', '!=', '&&', '||'].includes(n.op)) return INT;
      if (n.op === '<<' || n.op === '>>') return promote(a);
      return usual(a, b);
    }
    case 'assign': {
      const a = typeOf(n.a, vars), b = typeOf(n.b, vars);
      const op = n.op.slice(0, -1);
      if (['%', '<<', '>>', '&', '|', '^'].includes(op) && (a.kind === 'float' || b.kind === 'float'))
        throw new CError('type', `invalid operands to '${n.op}': it needs integers`);
      return a;
    }
    case 'cond': { typeOf(n.c, vars); return usual(typeOf(n.a, vars), typeOf(n.b, vars)); }
    case 'comma': typeOf(n.a, vars); return typeOf(n.b, vars);
  }
}

/* ───────────── evaluation ───────────── */

export type Step = { node: number; src: string; text: string; value?: Val; note?: string; tag?: 'promote' | 'convert' | 'impl' | 'skip' | 'store' | 'seq' };
export class UB extends Error { constructor(message: string, public node: number) { super(message); } }

/** Converts to type `to` (C17 6.3). Returns the value and, when something notable happens, a note and tag. */
export function convertVal(x: Val, to: CT, node = -1): { val: Val; note?: string; tag?: Step['tag'] } {
  if (x.t === to) return { val: x };
  if (to.kind === 'bool') {
    const nz = x.t.kind === 'float' ? (x.v as number) !== 0 : (x.v as bigint) !== 0n;
    return { val: iv(to, nz ? 1n : 0n), note: `converted to _Bool: any non-zero value becomes 1` };
  }
  if (to.kind === 'float') {
    const f = to.bits === 32 ? 'f' : 'd';
    const r = x.t.kind === 'float' ? (f === 'f' ? Math.fround(x.v as number) : (x.v as number)) : intToFloat(x.v as bigint, f);
    const exact = x.t.kind === 'float' ? Object.is(r, x.v) || (Number.isNaN(r) && Number.isNaN(x.v as number)) : Number.isFinite(r) && BigInt(r) === x.v;
    if (x.t.kind === 'float' && !Number.isFinite(r) && Number.isFinite(x.v as number))
      return { val: { t: to, v: r }, note: `${show(x).text} is out of the range of float: undefined in core C17; IEEE 754 (Annex F, which gcc follows) gives ${r > 0 ? 'inf' : '-inf'}`, tag: 'impl' };
    return { val: { t: to, v: r }, note: exact ? undefined : `${show(x).text} is not exactly representable as ${to.name}: rounded to ${show({ t: to, v: r }).text}`, tag: exact ? undefined : 'convert' };
  }
  // to integer
  let v: bigint;
  if (x.t.kind === 'float') {
    const n = x.v as number;
    if (!Number.isFinite(n)) throw new UB(`converting ${formatFloat(n, 'd')} to ${to.name} is undefined behaviour: it has no integer value`, node);
    v = BigInt(Math.trunc(n));
    if (v < minOf(to) || v > maxOf(to)) throw new UB(`${show(x).text} truncates to ${v}, which is outside the range of ${to.name} (${minOf(to)} … ${maxOf(to)}): converting it is undefined behaviour`, node);
    return { val: iv(to, v), note: Math.trunc(n) !== n ? `the fraction is discarded (truncated toward zero): ${show(x).text} → ${v}` : undefined, tag: Math.trunc(n) !== n ? 'convert' : undefined };
  }
  v = x.v as bigint;
  if (v >= minOf(to) && v <= maxOf(to)) return { val: iv(to, v) };
  const m = pow2(to.bits), w = ((v % m) + m) % m;
  if (!to.signed) return { val: iv(to, w), note: `${v} does not fit in ${to.name}: it wraps modulo 2^${to.bits} to ${w} (defined by C)`, tag: 'convert' };
  const s = w > maxOf(to) ? w - m : w;
  return { val: iv(to, s), note: `${v} does not fit in ${to.name}: implementation-defined; gcc keeps the low ${to.bits} bits, giving ${s}`, tag: 'impl' };
}

type Access = { name: string; w: boolean; node: number; path: number[] };
export type Env = Map<string, { t: CT; v: Val | null }>;

export class Evaluator {
  steps: Step[] = [];
  accesses: Access[] = [];
  parents = new Map<number, { p: Node; idx: number }>();
  constructor(public env: Env, public vars: Map<string, CT>) {}

  log(n: Node, text: string, value?: Val, note?: string, tag?: Step['tag']) { this.steps.push({ node: n.id, src: n.src, text, value, note, tag }); }

  index(n: Node) {
    const kids = (k: Node): Node[] => k.k === 'unary' || k.k === 'pre' || k.k === 'post' || k.k === 'cast' ? [k.a]
      : k.k === 'sizeof' ? (k.a ? [k.a] : []) : k.k === 'bin' || k.k === 'assign' || k.k === 'comma' ? [k.a, k.b] : k.k === 'cond' ? [k.c, k.a, k.b] : [];
    kids(n).forEach((c, idx) => { this.parents.set(c.id, { p: n, idx }); this.index(c); });
  }
  pathOf(id: number) { const out: number[] = [id]; for (let p = this.parents.get(id); p; p = this.parents.get(p.p.id)) out.unshift(p.p.id); return out; }

  /** C17 6.5p2: two accesses to one object, at least one a write, must be sequenced. */
  access(name: string, w: boolean, n: Node) {
    const path = this.pathOf(n.id);
    for (const a of this.accesses) {
      if (a.name !== name || (!a.w && !w) || a.node === n.id) continue;
      let i = 0;
      while (i < a.path.length && i < path.length && a.path[i] === path[i]) i++;
      const lca = this.findNode(a.path[i - 1]);
      // one access is the operator itself, the other inside its operands: operand values are computed before the store
      if (lca && (lca.id === a.node || lca.id === n.id)) {
        const inner = lca.id === a.node ? { w } : a;
        if (!inner.w) continue;
      }
      const ia = a.path[i], ib = path[i];
      const idxA = ia === undefined ? -1 : this.parents.get(ia)!.idx, idxB = ib === undefined ? -1 : this.parents.get(ib)!.idx;
      if (lca && (lca.k === 'comma' || (lca.k === 'bin' && (lca.op === '&&' || lca.op === '||')) || (lca.k === 'cond' && (idxA === 0 || idxB === 0)))) continue;
      throw new UB(`'${name}' is ${a.w && w ? 'modified twice' : 'modified and also read'} without a sequence point in between (in '${lca?.src}'): undefined behaviour, so different compilers and optimisation levels give different results`, n.id);
    }
    this.accesses.push({ name, w, node: n.id, path });
  }
  root!: Node;
  findNode(id: number): Node | undefined {
    const walk = (k: Node): Node | undefined => {
      if (k.id === id) return k;
      for (const c of k.k === 'unary' || k.k === 'pre' || k.k === 'post' || k.k === 'cast' ? [k.a] : k.k === 'sizeof' ? (k.a ? [k.a] : []) : k.k === 'bin' || k.k === 'assign' || k.k === 'comma' ? [k.a, k.b] : k.k === 'cond' ? [k.c, k.a, k.b] : []) { const r = walk(c); if (r) return r; }
    };
    return walk(this.root);
  }

  read(n: Node & { k: 'var' }): Val {
    const e = this.env.get(n.name)!;
    this.access(n.name, false, n);
    if (!e.v) throw new UB(`'${n.name}' is read before it was given a value: its value is indeterminate (undefined behaviour). Give it an initial value.`, n.id);
    return e.v;
  }
  write(n: Node & { k: 'var' }, v: Val, by: Node) {
    this.access(n.name, true, by);
    const before = this.env.get(n.name)!.v;
    this.env.get(n.name)!.v = v;
    this.log(by, `store ${show(v).text} into ${n.name}${before ? ` (was ${show(before).text})` : ''}`, v, undefined, 'store');
  }

  conv(x: Val, to: CT, n: Node, why: string): Val {
    if (x.t === to) return x;
    const r = convertVal(x, to, n.id);
    this.log(n, `${why}: ${x.t.name} ${show(x).text} → ${to.name} ${show(r.val).text}`, r.val, r.note, r.tag ?? (why.startsWith('promot') ? 'promote' : 'convert'));
    return r.val;
  }

  /** The arithmetic of one binary operator on two values already converted to type t. */
  arith(op: string, a: Val, b: Val, t: CT, n: Node): Val {
    if (t.kind === 'float') {
      const x = a.v as number, y = b.v as number;
      let r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x / y;
      if (t.bits === 32) r = Math.fround(r);
      return { t, v: r };
    }
    const x = a.v as bigint, y = b.v as bigint;
    let r: bigint;
    if (op === '/' || op === '%') {
      if (y === 0n) throw new UB(`${op === '/' ? 'division' : 'remainder'} by zero: undefined behaviour (on x86-64 Linux the program is usually killed by SIGFPE)`, n.id);
      if (t.signed && x === minOf(t) && y === -1n) throw new UB(`${x} ${op} -1: the quotient ${-x} does not fit in ${t.name}, so this is undefined behaviour`, n.id);
      r = op === '/' ? x / y : x % y;      // BigInt division truncates toward zero, like C
    } else if (op === '&') r = x & y;
    else if (op === '|') r = x | y;
    else if (op === '^') r = x ^ y;
    else r = op === '+' ? x + y : op === '-' ? x - y : x * y;
    return this.fit(r, t, n, `${x} ${op} ${y}`);
  }
  fit(r: bigint, t: CT, n: Node, what: string): Val {
    if (r >= minOf(t) && r <= maxOf(t)) return iv(t, r);
    if (t.signed) throw new UB(`${what} = ${r}, which does not fit in ${t.name} (${minOf(t)} … ${maxOf(t)}): signed overflow is undefined behaviour`, n.id);
    const m = pow2(t.bits), w = ((r % m) + m) % m;
    this.log(n, `${what} = ${r} does not fit in ${t.name}: unsigned arithmetic wraps modulo 2^${t.bits}`, iv(t, w), `result ${w}`, 'convert');
    return iv(t, w);
  }
  shift(op: string, a: Val, b: Val, n: Node): Val {
    const t = a.t, x = a.v as bigint, c = b.v as bigint;
    if (c < 0n || c >= BigInt(t.bits)) throw new UB(`shift count ${c} is ${c < 0n ? 'negative' : `not less than the width of ${t.name} (${t.bits} bits)`}: undefined behaviour`, n.id);
    if (op === '<<') {
      if (t.signed && x < 0n) throw new UB(`left-shifting the negative value ${x} is undefined behaviour in C17`, n.id);
      return t.signed ? this.fit(x << c, t, n, `${x} << ${c}`) : iv(t, (x << c) % pow2(t.bits));
    }
    const r = x >> c;      // BigInt >> is an arithmetic shift, which is what gcc does for negative signed values
    if (x < 0n) this.log(n, `${x} >> ${c}: right-shifting a negative value is implementation-defined; gcc shifts in copies of the sign bit`, iv(t, r), undefined, 'impl');
    return iv(t, r);
  }

  eval(n: Node): Val {
    switch (n.k) {
      case 'lit': this.log(n, `constant ${n.src} has type ${n.val.t.name}`, n.val); return n.val;
      case 'var': { const v = this.read(n); this.log(n, `read ${n.name}`, v); return v; }
      case 'sizeof': {
        const t = n.of ?? typeOf(n.a!, this.vars);
        const v = iv(SIZE_T, BigInt(t.kind === 'bool' ? 1 : t.bits / 8));
        this.log(n, `sizeof: ${t.name} is ${v.v} byte${v.v === 1n ? '' : 's'}${n.a ? '; the operand is not evaluated' : ''}`, v);
        return v;
      }
      case 'cast': { const a = this.eval(n.a); const r = convertVal(a, n.to, n.id); this.log(n, `cast to ${n.to.name}`, r.val, r.note, r.tag); return r.val; }
      case 'unary': {
        const a = this.eval(n.a);
        if (n.op === '!') {
          const z = a.t.kind === 'float' ? (a.v as number) === 0 : (a.v as bigint) === 0n;
          const v = iv(INT, z ? 1n : 0n); this.log(n, `!: the operand is ${z ? 'zero, so the result is 1' : 'non-zero, so the result is 0'}`, v); return v;
        }
        const t = promote(a.t), x = this.conv(a, t, n.a, 'integer promotion');
        let v: Val;
        if (n.op === '+') v = x;
        else if (n.op === '-') v = t.kind === 'float' ? { t, v: -(x.v as number) } : this.fit(-(x.v as bigint), t, n, `-(${x.v})`);
        else v = t.signed ? iv(t, ~(x.v as bigint)) : iv(t, maxOf(t) - (x.v as bigint));
        this.log(n, `${n.op}${n.a.src}`, v, n.op === '~' && a.t !== t ? `computed on all ${t.bits} bits of the promoted ${t.name}` : undefined);
        return v;
      }
      case 'pre': case 'post': {
        const lv = n.a as Node & { k: 'var' };
        const old = this.read(lv);
        const one = iv(INT, 1n), t = usual(old.t, INT);
        const sum = this.arith(n.op === '++' ? '+' : '-', this.conv(old, t, n, 'usual arithmetic conversions'), this.conv(one, t, n, 'usual arithmetic conversions'), t, n);
        const stored = this.conv(sum, old.t, n, `convert back to ${old.t.name}`);
        this.access(lv.name, true, n);
        this.env.get(lv.name)!.v = stored;
        this.log(n, `${n.k === 'pre' ? 'prefix' : 'postfix'} ${n.op}: ${lv.name} becomes ${show(stored).text}; the expression's value is the ${n.k === 'pre' ? 'new' : 'old'} value ${show(n.k === 'pre' ? stored : old).text}`, n.k === 'pre' ? stored : old, undefined, 'store');
        return n.k === 'pre' ? stored : old;
      }
      case 'bin': {
        if (n.op === '&&' || n.op === '||') {
          const a = this.eval(n.a);
          const ta = a.t.kind === 'float' ? (a.v as number) !== 0 : (a.v as bigint) !== 0n;
          if ((n.op === '&&' && !ta) || (n.op === '||' && ta)) {
            const v = iv(INT, ta ? 1n : 0n);
            this.log(n, `${n.op}: the left side is ${ta ? 'true' : 'false'}, so the right side '${n.b.src}' is not evaluated (short circuit)`, v, undefined, 'skip');
            return v;
          }
          this.log(n, `${n.op}: the left side is ${ta ? 'true' : 'false'}; sequence point, then the right side decides`, undefined, undefined, 'seq');
          const b = this.eval(n.b);
          const tb = b.t.kind === 'float' ? (b.v as number) !== 0 : (b.v as bigint) !== 0n;
          const v = iv(INT, tb ? 1n : 0n); this.log(n, `${n.a.src} ${n.op} ${n.b.src}`, v); return v;
        }
        const a = this.eval(n.a), b = this.eval(n.b);
        if (n.op === '<<' || n.op === '>>') {
          const x = this.conv(a, promote(a.t), n.a, 'integer promotion'), y = this.conv(b, promote(b.t), n.b, 'integer promotion');
          const v = this.shift(n.op, x, y, n); this.log(n, `${n.a.src} ${n.op} ${n.b.src}`, v); return v;
        }
        const t = usual(a.t, b.t);
        const x = this.conv(a, t, n.a, a.t.rank < INT.rank && t === INT ? 'integer promotion' : 'usual arithmetic conversions');
        const y = this.conv(b, t, n.b, b.t.rank < INT.rank && t === INT ? 'integer promotion' : 'usual arithmetic conversions');
        if (['<', '<=', '>', '>=', '==', '!='].includes(n.op)) {
          const p = x.v as number & bigint, q = y.v as number & bigint;
          const r = n.op === '<' ? p < q : n.op === '<=' ? p <= q : n.op === '>' ? p > q : n.op === '>=' ? p >= q : n.op === '==' ? p === q : p !== q;
          const v = iv(INT, r ? 1n : 0n);
          this.log(n, `${n.a.src} ${n.op} ${n.b.src}: compared as ${t.name}`, v, a.t.signed !== b.t.signed && isInt(a.t) && isInt(b.t) && !t.signed && ((a.v as bigint) < 0n || (b.v as bigint) < 0n) ? 'a negative signed value was converted to unsigned before comparing' : undefined);
          return v;
        }
        const v = this.arith(n.op, x, y, t, n);
        this.log(n, `${n.a.src} ${n.op} ${n.b.src}${t.kind !== 'float' && n.op === '/' && (x.v as bigint) % ((y.v as bigint) || 1n) !== 0n ? ' (integer division: the fraction is discarded)' : ''}`, v);
        return v;
      }
      case 'assign': {
        const lv = n.a as Node & { k: 'var' }, lt = this.vars.get(lv.name)!;
        if (n.op === '=') {
          const b = this.eval(n.b);
          const v = this.conv(b, lt, n, `convert to the type of ${lv.name}`);
          this.write(lv, v, n);
          return v;
        }
        const op = n.op.slice(0, -1);
        const old = this.read(lv);
        this.log(n, `${n.op}: read ${lv.name} once`, old);
        const b = this.eval(n.b);
        let r: Val;
        if (op === '<<' || op === '>>') r = this.shift(op, this.conv(old, promote(old.t), n, 'integer promotion'), this.conv(b, promote(b.t), n.b, 'integer promotion'), n);
        else { const t = usual(old.t, b.t); r = this.arith(op, this.conv(old, t, n, 'usual arithmetic conversions'), this.conv(b, t, n.b, 'usual arithmetic conversions'), t, n); }
        const v = this.conv(r, lt, n, `convert back to ${lt.name}`);
        this.access(lv.name, true, n);
        const before = this.env.get(lv.name)!.v;
        this.env.get(lv.name)!.v = v;
        this.log(n, `store ${show(v).text} into ${lv.name}${before ? ` (was ${show(before).text})` : ''}`, v, undefined, 'store');
        return v;
      }
      case 'cond': {
        const c = this.eval(n.c);
        const tc = c.t.kind === 'float' ? (c.v as number) !== 0 : (c.v as bigint) !== 0n;
        const t = typeOf(n, this.vars);
        this.log(n, `?: the condition is ${tc ? 'true' : 'false'}: evaluate only '${(tc ? n.a : n.b).src}'; '${(tc ? n.b : n.a).src}' is skipped`, undefined, undefined, 'skip');
        const r = this.eval(tc ? n.a : n.b);
        const v = this.conv(r, t, n, 'convert to the common type of both arms');
        this.log(n, `?: result`, v);
        return v;
      }
      case 'comma': {
        const a = this.eval(n.a);
        this.log(n, `comma: the value ${show(a).text} of '${n.a.src}' is discarded; sequence point`, undefined, undefined, 'seq');
        const b = this.eval(n.b);
        this.log(n, `comma: the result is the right operand`, b);
        return b;
      }
    }
  }
}

/* ───────────── one call for the labs ───────────── */

export type VarState = { name: string; t: CT; before: Val | null; after: Val | null };
export type Outcome =
  | { ok: true; tree: Node; tokens: Tok[]; type: CT; value: Val; steps: Step[]; vars: VarState[]; program: string; impl: boolean; initNotes: string[] }
  | { ok: false; stage: 'syntax' | 'type' | 'unsupported' | 'ub'; message: string; at?: number; tree?: Node; tokens?: Tok[]; steps?: Step[]; vars?: VarState[]; program?: string; where?: 'decls' | 'expr' };

export const printfFormat = (t: CT) => (t.kind === 'float' ? (t.bits === 32 ? '%.9g' : '%.17g')
  : t.rank < INT.rank || t === INT ? '%d' : t === TYPES['unsigned int'] ? '%u' : t === TYPES.long ? '%ld' : t === TYPES['unsigned long'] ? '%lu' : t === TYPES['long long'] ? '%lld' : '%llu');

/** A complete C program that computes the same thing, for checking with the real compiler. */
export function programFor(decls: string, expr: string, t: CT, names: { name: string; t: CT }[]) {
  const lines = ['#include <stdio.h>', '', 'int main(void)', '{'];
  for (const d of decls.split(';').map(s => s.trim()).filter(Boolean)) lines.push(`    ${d};`);
  lines.push(`    ${t.name} result = (${expr.trim().replace(/;\s*$/, '')});`);
  lines.push(`    printf("result = ${printfFormat(t)}\\n", result);`);
  for (const v of names) lines.push(`    printf("${v.name} = ${printfFormat(v.t)}\\n", ${v.name});`);
  lines.push('    return 0;', '}');
  return lines.join('\n');
}

export function evaluate(declSrc: string, exprSrc: string): Outcome {
  let decls: Decl[];
  try { decls = parseDecls(declSrc); }
  catch (e) { if (e instanceof CError) return { ok: false, stage: e.stage, message: e.message, at: e.at, where: 'decls' }; throw e; }
  const vars = new Map(decls.map(d => [d.name, d.t]));
  const env: Env = new Map();
  // initialise in order, each initialiser seeing the variables declared before it
  const seen = new Map<string, CT>();
  const initNotes: string[] = [];
  for (const d of decls) {
    if (d.init) {
      try {
        typeOf(d.init, seen);
        const ev = new Evaluator(env, seen); ev.root = d.init; ev.index(d.init);
        const r = convertVal(ev.eval(d.init), d.t);
        if (r.note) initNotes.push(`${d.name}: ${r.note}`);
        env.set(d.name, { t: d.t, v: r.val });
      } catch (e) {
        if (e instanceof CError) return { ok: false, stage: e.stage, message: `in the initialiser of ${d.name}: ${e.message}`, where: 'decls' };
        if (e instanceof UB) return { ok: false, stage: 'ub', message: `in the initialiser of ${d.name}: ${e.message}`, where: 'decls' };
        throw e;
      }
    } else env.set(d.name, { t: d.t, v: null });
    seen.set(d.name, d.t);
  }
  const before = new Map([...env].map(([k, v]) => [k, v.v]));
  let tree: Node, tokens: Tok[];
  try { tokens = tokenize(exprSrc.trim().replace(/;\s*$/, '')); tree = parseExpr(exprSrc); }
  catch (e) { if (e instanceof CError) return { ok: false, stage: e.stage, message: e.message, at: e.at, where: 'expr' }; throw e; }
  let type: CT;
  try { type = typeOf(tree, vars); }
  catch (e) { if (e instanceof CError) return { ok: false, stage: e.stage, message: e.message, tree, tokens, where: 'expr' }; throw e; }
  const names = decls.map(d => ({ name: d.name, t: d.t }));
  const program = programFor(declSrc, exprSrc, type, names);
  const ev = new Evaluator(env, vars); ev.root = tree; ev.index(tree);
  const state = () => decls.map(d => ({ name: d.name, t: d.t, before: before.get(d.name) ?? null, after: env.get(d.name)!.v }));
  try {
    const value = ev.eval(tree);
    return { ok: true, tree, tokens, type, value, steps: ev.steps, vars: state(), program, impl: ev.steps.some(s => s.tag === 'impl'), initNotes };
  } catch (e) {
    if (e instanceof UB) return { ok: false, stage: 'ub', message: e.message, tree, tokens, steps: ev.steps, vars: state(), program, where: 'expr' };
    if (e instanceof CError) return { ok: false, stage: e.stage, message: e.message, tree, tokens, where: 'expr' };
    throw e;
  }
}

/** The expression with every operator's grouping made explicit by parentheses. */
export function parenthesize(n: Node): string {
  switch (n.k) {
    case 'lit': case 'var': return n.src;
    case 'unary': return `(${n.op}${parenthesize(n.a)})`;
    case 'pre': return `(${n.op}${parenthesize(n.a)})`;
    case 'post': return `(${parenthesize(n.a)}${n.op})`;
    case 'cast': return `((${n.to.name})${parenthesize(n.a)})`;
    case 'sizeof': return n.of ? `sizeof(${n.of.name})` : `(sizeof ${parenthesize(n.a!)})`;
    case 'bin': case 'assign': return `(${parenthesize(n.a)} ${n.op} ${parenthesize(n.b)})`;
    case 'cond': return `(${parenthesize(n.c)} ? ${parenthesize(n.a)} : ${parenthesize(n.b)})`;
    case 'comma': return `(${parenthesize(n.a)}, ${parenthesize(n.b)})`;
  }
}
