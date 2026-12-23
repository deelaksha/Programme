'use client';

import { useMemo, useState } from 'react';
import { Player, type Alu, type Reg, type Step, type Var } from './Trace';

/* A step-by-step model of what the CPU does for small integer programs.
   Instructions are what gcc -O0 emits on x86-64 (shown in Intel syntax); memory bytes are little-endian. */

type CT = { c: string; bytes: 1 | 2 | 4; signed: boolean };
const TYPES: Record<string, CT> = {
  'char': { c: 'char', bytes: 1, signed: true },
  'signed char': { c: 'signed char', bytes: 1, signed: true },
  'unsigned char': { c: 'unsigned char', bytes: 1, signed: false },
  'short': { c: 'short', bytes: 2, signed: true },
  'unsigned short': { c: 'unsigned short', bytes: 2, signed: false },
  'int': { c: 'int', bytes: 4, signed: true },
  'unsigned int': { c: 'unsigned int', bytes: 4, signed: false },
};
const RBP = 0x7ffc1a40;
const bitsOf = (t: CT) => t.bytes * 8;
const pat = (v: bigint, bits: number) => { const m = 1n << BigInt(bits); return ((v % m) + m) % m; };
const sval = (p: bigint, bits: number) => (p >= 1n << BigInt(bits - 1) ? p - (1n << BigInt(bits)) : p);
const val = (p: bigint, t: CT) => (t.signed ? sval(p, bitsOf(t)) : p);
const minOf = (t: CT) => (t.signed ? -(1n << BigInt(bitsOf(t) - 1)) : 0n);
const maxOf = (t: CT) => (t.signed ? (1n << BigInt(bitsOf(t) - 1)) - 1n : (1n << BigInt(bitsOf(t))) - 1n);
const PTR = { 1: 'BYTE', 2: 'WORD', 4: 'DWORD' } as const;
const REG = { 1: 'al', 2: 'ax', 4: 'eax' } as const;
const hexb = (p: bigint, bytes: number) => '0x' + p.toString(16).padStart(bytes * 2, '0');
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);

function bytesLE(p: bigint, n: number) { return range(0, n).map(i => Number((p >> BigInt(8 * i)) & 0xffn)); }

class Mem {
  vars: Var[] = [];
  reserve(name: string, t: CT, off: number) { this.vars.push({ name, type: t.c, addr: RBP - off, bytes: Array(t.bytes).fill(null), value: '?' }); }
  store(name: string, t: CT, p: bigint) {
    const v = this.vars.find(x => x.name === name)!;
    v.bytes = bytesLE(p, t.bytes); v.value = String(val(p, t)); v.hl = range(0, t.bytes);
  }
  snap(): Var[] { const s = this.vars.map(v => ({ ...v, bytes: [...v.bytes] })); this.vars.forEach(v => (v.hl = undefined)); return s; }
}

function alu(op: '+' | '−', a: bigint, b: bigint, bits: number): Alu {
  const m = (1n << BigInt(bits)) - 1n;
  const bb = op === '+' ? b & m : ~b & m;
  let c = op === '+' ? 0n : 1n, carries = 0n, r = 0n;
  for (let i = 0n; i < BigInt(bits); i++) {
    if (c) carries |= 1n << i;
    const s = ((a >> i) & 1n) + ((bb >> i) & 1n) + c;
    r |= (s & 1n) << i; c = s >> 1n;
  }
  const top = BigInt(bits - 1), sa = (a >> top) & 1n, sb = (b >> top) & 1n, sr = (r >> top) & 1n;
  const OF = op === '+' ? Number(sa === sb && sr !== sa) : Number(sa !== sb && sr !== sa);
  const CF = op === '+' ? Number(c) : Number(1n - c);
  return { op, a: a & m, b: bb, bits, result: r, carries, flags: { CF, OF, ZF: Number(r === 0n), SF: Number(sr) } };
}

/** Loading a small value into a 32-bit register: movsx copies the sign bit up, movzx fills with zeros. */
function load(p: bigint, t: CT): { reg: bigint; ins: string; hl: number[] } {
  const bits = bitsOf(t);
  if (t.bytes === 4) return { reg: p, ins: 'mov', hl: [] };
  return { reg: pat(val(p, t), 32), ins: t.signed ? 'movsx' : 'movzx', hl: range(bits, 32) };
}
const regOf = (name: string, value: bigint, hl?: number[], note?: string): Reg => ({ name, bits: 32, value, hl, note });
const imm = (p: bigint, t: CT) => String(t.bytes < 4 ? sval(p, bitsOf(t)) : sval(p, 32)); // gcc prints immediates as signed
const fits = (v: bigint, t: CT) => v >= minOf(t) && v <= maxOf(t);
const convNote = (v: bigint, p: bigint, t: CT) => fits(v, t) ? '' :
  ` ${v} does not fit in \`${t.c}\` (${minOf(t)} to ${maxOf(t)}), so it is converted first: only the low ${bitsOf(t)} bits are kept, giving **${val(p, t)}** ([[narrowing]]).`;

/* ───────── scenarios ───────── */

type Scenario = { code: string; steps: Step[] };

export function assign(tn: string, v: bigint): Scenario {
  const t = TYPES[tn], n = t.bytes, ox = 2 * n, oy = n, p = pat(v, bitsOf(t));
  const m = new Mem(), steps: Step[] = [];
  const code = `${t.c} x;\nx = ${v};\n${t.c} y = x;`;
  m.reserve('x', t, ox);
  steps.push({ line: 0, say: `\`${t.c} x;\` asks for **${n} byte${n > 1 ? 's' : ''}**. The compiler picks a spot in main's *stack frame*: \`[rbp-${ox}]\`, ${ox} bytes below the frame's base address. A declaration runs **no instruction**: the bytes keep whatever an earlier function left there (\`??\`). See [[initialization]].`, mem: m.snap() });
  m.store('x', t, p);
  steps.push({ line: 1, say: `The value is built into the instruction itself (an *immediate*), and one \`mov\` writes it as ${n} byte${n > 1 ? 's' : ''}, lowest byte first ([[endianness]]): ${hexb(p, n)} becomes \`${bytesLE(p, n).map(b => b.toString(16).padStart(2, '0')).join(' ')}\`.${convNote(v, p, t)}`, asm: [`mov ${PTR[n]} PTR [rbp-${ox}], ${imm(p, t)}`], mem: m.snap() });
  m.reserve('y', t, oy);
  const ld = n === 4 ? { reg: p, ins: 'mov' } : { reg: p, ins: 'movzx' };
  steps.push({ line: 2, say: `**Reading** \`x\` (a *load*): the CPU copies x's bytes from memory into a **register**, a tiny storage slot inside the CPU. x86 cannot copy memory to memory in one instruction, so every copy goes through a register.${n < 4 ? ` gcc uses \`movzx\` here: only the low ${n * 8} bits will be written back, so the upper bits do not matter.` : ''}`, asm: [`${ld.ins} eax, ${PTR[n]} PTR [rbp-${ox}]`], cpu: { regs: [regOf('eax', ld.reg, n < 4 ? range(n * 8, 32) : [])] }, mem: m.snap() });
  m.store('y', t, p);
  steps.push({ line: 2, say: `**Writing** \`y\` (a *store*): the register's low ${n * 8} bits go into y's ${n} byte${n > 1 ? 's' : ''}. Now \`x\` and \`y\` hold the same bits at **different addresses**: changing one later does not change the other.`, asm: [`mov ${PTR[n]} PTR [rbp-${oy}], ${REG[n]}`], cpu: { regs: [regOf('eax', ld.reg)] }, mem: m.snap() });
  return { code, steps };
}

export function modify(tn: string, x0: bigint, n: bigint): Scenario {
  const t = TYPES[tn], bits = bitsOf(t), sz = t.bytes, off = sz;
  const m = new Mem(), steps: Step[] = [];
  const code = `${t.c} x = ${x0};\nx = x + ${n};\nx++;`;
  let p = pat(x0, bits);
  m.reserve('x', t, off); m.store('x', t, p);
  steps.push({ line: 0, say: `\`x\` gets ${sz} byte${sz > 1 ? 's' : ''} at \`[rbp-${off}]\`, and the initial value is stored straight away.${convNote(x0, p, t)}`, asm: [`mov ${PTR[sz]} PTR [rbp-${off}], ${imm(p, t)}`], mem: m.snap() });
  // x = x + n: gcc emits one read-modify-write instruction on memory
  const a1 = alu('+', p, pat(n, bits), bits);
  steps.push({ line: 1, say: `\`x = x + ${n}\` is a **read-modify-write**. gcc emits a single \`add\` that works on memory, but inside the CPU it is still three stages. **Read:** the ${sz} byte${sz > 1 ? 's' : ''} of \`x\` are loaded into the CPU.${t.bytes < 4 ? ` (C says \`x\` is first promoted to \`int\` and the sum converted back to \`${t.c}\`. Only the low ${bits} bits survive either way, so gcc may do the whole thing as a ${bits}-bit add; see [[integer-promotion]].)` : ''}`, asm: [`add ${PTR[sz]} PTR [rbp-${off}], ${imm(pat(n, bits), t)}`], cpu: { regs: [{ name: 'temp', bits, value: p, note: 'inside the CPU' }] }, mem: m.snap() });
  steps.push({ line: 1, say: `**Modify:** the ALU adds column by column from the right, carrying 1 to the next column whenever a column sums to 2 or 3. ${a1.flags.CF ? `**CF=1**: a carry fell off the top, so the true sum needs more than ${bits} bits. ${t.signed ? '' : `For an unsigned type that is normal wrap-around ([[unsigned-wraparound]]).`}` : ''}${a1.flags.OF && t.signed ? `**OF=1**: the signed result does not fit. For \`int\` this is **undefined behaviour** in C ([[signed-overflow]]); the CPU just wraps.` : ''}`, asm: [`add ${PTR[sz]} PTR [rbp-${off}], ${imm(pat(n, bits), t)}`], cpu: { regs: [{ name: 'temp', bits, value: p }], alu: a1 }, mem: m.snap() });
  p = a1.result; m.store('x', t, p);
  steps.push({ line: 1, say: `**Write:** the result goes back into the same ${sz} byte${sz > 1 ? 's' : ''}. \`x\` is now **${val(p, t)}**.`, asm: [`add ${PTR[sz]} PTR [rbp-${off}], ${imm(pat(n, bits), t)}`], cpu: { regs: [{ name: 'temp', bits, value: p }] }, mem: m.snap() });
  // x++
  if (t.bytes === 4) {
    const a2 = alu('+', p, 1n, 32);
    steps.push({ line: 2, say: `\`x++\` is the same read-modify-write with 1. gcc again uses one \`add\` on memory: read, add 1, write back.${a2.flags.OF ? ' **OF=1**: incrementing INT_MAX is undefined behaviour.' : ''}`, asm: [`add DWORD PTR [rbp-${off}], 1`], cpu: { regs: [{ name: 'temp', bits: 32, value: p }], alu: a2 }, mem: m.snap() });
    p = a2.result; m.store('x', t, p);
    steps.push({ line: 2, say: `The incremented value is written back: \`x\` is now **${val(p, t)}**.`, asm: [`add DWORD PTR [rbp-${off}], 1`], cpu: { regs: [{ name: 'temp', bits: 32, value: p }] }, mem: m.snap() });
  } else {
    const ld = load(p, t);
    steps.push({ line: 2, say: `For \`x++\` on a \`${t.c}\`, gcc loads \`x\` into the 32-bit register \`eax\` first. \`${ld.ins}\` fills the upper bits with ${t.signed ? 'copies of the sign bit' : 'zeros'}: this is [[integer-promotion]] happening in hardware.`, asm: [`${ld.ins} eax, ${PTR[sz]} PTR [rbp-${off}]`], cpu: { regs: [regOf('eax', ld.reg, ld.hl)] }, mem: m.snap() });
    const a2 = alu('+', ld.reg, 1n, 32);
    steps.push({ line: 2, say: `The add happens in 32 bits, so nothing overflows here: the register holds **${sval(a2.result, 32)}**.`, asm: ['add eax, 1'], cpu: { regs: [regOf('eax', ld.reg)], alu: a2 }, mem: m.snap() });
    p = pat(a2.result, bits); m.store('x', t, p);
    steps.push({ line: 2, say: `Storing back writes only the low ${bits} bits (\`${REG[sz]}\`). \`x\` is now **${val(p, t)}**${val(p, t) !== sval(a2.result, 32) ? `: the value ${sval(a2.result, 32)} did not fit in ${t.c}, so it wrapped` : ''}.`, asm: [`mov ${PTR[sz]} PTR [rbp-${off}], ${REG[sz]}`], cpu: { regs: [regOf('eax', a2.result, [], `only ${REG[sz]} is stored`)] }, mem: m.snap() });
  }
  return { code, steps };
}

export function unsignedWrap(tn: string, a: bigint, b: bigint): Scenario {
  const t = TYPES[tn], bits = bitsOf(t), sz = t.bytes, off = sz;
  const m = new Mem(), steps: Step[] = [];
  const code = `${t.c} u = ${a};\nu = u + ${b};`;
  let p = pat(a, bits); const pb = pat(b, bits);
  m.reserve('u', t, off); m.store('u', t, p);
  steps.push({ line: 0, say: `\`u\` holds ${bits} bits, so it can represent 0 to ${maxOf(t)} (2^${bits} − 1).${convNote(a, p, t)}`, asm: [`mov ${PTR[sz]} PTR [rbp-${off}], ${imm(p, t)}`], mem: m.snap() });
  const r = alu('+', p, pb, bits);
  steps.push({ line: 1, say: `The ALU adds the ${bits}-bit patterns. ${r.flags.CF ? `The top column produces a carry, but there is **no bit ${bits}** to put it in: the carry goes to the CF flag and is thrown away.` : 'No carry comes out of the top column: the sum fits.'}`, asm: [`add ${PTR[sz]} PTR [rbp-${off}], ${imm(pb, t)}`], cpu: { regs: [{ name: 'temp', bits, value: p }], alu: r }, mem: m.snap() });
  const exact = p + pb;
  p = r.result; m.store('u', t, p);
  steps.push({ line: 1, say: `\`u\` is now **${p}**. ${r.flags.CF ? `That is ${exact} − ${1n << BigInt(bits)} = ${exact} mod ${1n << BigInt(bits)}.` : ''} For unsigned types C *defines* this: results are always reduced **modulo 2^${bits}**, like a car odometer rolling over ([[unsigned-wraparound]]).${t.bytes < 4 ? ` (Strictly, C adds in \`int\` and the wrap happens when the sum is stored back into ${t.c}; the result is the same.)` : ''}`, asm: [`add ${PTR[sz]} PTR [rbp-${off}], ${imm(pb, t)}`], mem: m.snap() });
  return { code, steps };
}

export function signedOverflow(op: '+' | '−', a: bigint, b: bigint): Scenario {
  const t = TYPES.int, m = new Mem(), steps: Step[] = [];
  const pa = pat(a, 32), pb = pat(b, 32);
  const code = `int a = ${a};\nint b = ${b};\nint s = a ${op === '+' ? '+' : '-'} b;`;
  m.reserve('a', t, 12); m.store('a', t, pa);
  steps.push({ line: 0, say: `\`a\` is stored as 4 bytes in two's complement ([[twos-complement]]).${convNote(a, pa, t)}`, asm: [`mov DWORD PTR [rbp-12], ${sval(pa, 32)}`], mem: m.snap() });
  m.reserve('b', t, 8); m.store('b', t, pb);
  steps.push({ line: 1, say: `\`b\` gets its own 4 bytes.${convNote(b, pb, t)}`, asm: [`mov DWORD PTR [rbp-8], ${sval(pb, 32)}`], mem: m.snap() });
  m.reserve('s', t, 4);
  steps.push({ line: 2, say: `Both values are loaded into registers. The CPU has **one** adder for signed and unsigned numbers: it only sees bit patterns.`, asm: op === '+' ? ['mov edx, DWORD PTR [rbp-12]', 'mov eax, DWORD PTR [rbp-8]'] : ['mov eax, DWORD PTR [rbp-12]'], cpu: { regs: [regOf(op === '+' ? 'edx (a)' : 'eax (a)', pa), regOf('b', pb)] }, mem: m.snap() });
  const r = alu(op, pa, pb, 32), exact = op === '+' ? a + b : a - b;
  steps.push({ line: 2, say: `${op === '−' ? 'Subtraction is done as **a + (~b + 1)**: invert b and add 1 (that is −b in two\'s complement), so the same adder works. ' : ''}${r.flags.OF ? `**OF=1**: the true answer ${exact} is outside the int range (−2147483648 to 2147483647). The bits wrapped to **${sval(r.result, 32)}**.` : `OF=0: the true answer ${exact} fits in an int.`} The flags are set for every add; C code cannot see them directly.`, asm: [op === '+' ? 'add eax, edx' : 'sub eax, DWORD PTR [rbp-8]'], cpu: { regs: [regOf('eax', pa), regOf('operand', pb)], alu: r }, mem: m.snap() });
  m.store('s', t, r.result);
  steps.push({ line: 2, say: r.flags.OF
    ? `gcc -O0 stores the wrapped bits, so \`s\` = ${sval(r.result, 32)} here. But C says signed overflow is **undefined behaviour**: the compiler may assume it never happens, and with optimisation the program can behave in ways that match no wrapped value at all ([[signed-overflow]]).`
    : `\`s\` = ${sval(r.result, 32)}. No overflow, so this is fully defined.`, asm: ['mov DWORD PTR [rbp-4], eax'], cpu: { regs: [regOf('eax', r.result)] }, mem: m.snap() });
  steps.push({ line: 2, say: `**The safe way** is to check *before* the operation, or let gcc check with the CPU flag: \`if (__builtin_${op === '+' ? 'add' : 'sub'}_overflow(a, b, &s))\` returns ${r.flags.OF} for these values. A portable check: ${op === '+' ? '`(b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)`' : '`(b < 0 && a > INT_MAX + b) || (b > 0 && a < INT_MIN + b)`'}.`, mem: m.snap() });
  return { code, steps };
}

export function promotion(tn: string, a: bigint, b: bigint): Scenario {
  const t = TYPES[tn], bits = bitsOf(t), sz = t.bytes, m = new Mem(), steps: Step[] = [];
  const pa = pat(a, bits), pb = pat(b, bits);
  const code = `${t.c} a = ${a}, b = ${b};\nint sum = a + b;\n${t.c} c = a + b;`;
  m.reserve('a', t, 3 * sz + 4); m.reserve('b', t, 2 * sz + 4); m.store('a', t, pa); m.store('b', t, pb);
  steps.push({ line: 0, say: `\`a\` and \`b\` take ${sz} byte${sz > 1 ? 's' : ''} each.${convNote(a, pa, t)}${convNote(b, pb, t)}`, asm: [`mov ${PTR[sz]} PTR [rbp-${3 * sz + 4}], ${imm(pa, t)}`, `mov ${PTR[sz]} PTR [rbp-${2 * sz + 4}], ${imm(pb, t)}`], mem: m.snap() });
  m.reserve('sum', TYPES.int, 4);
  const la = load(pa, t), lb = load(pb, t);
  steps.push({ line: 1, say: `C never does arithmetic on types smaller than \`int\`. Each operand is first **promoted** to int ([[integer-promotion]]). In hardware that is \`${la.ins}\`: the value is copied into a 32-bit register and the upper ${32 - bits} bits are filled with ${t.signed ? '**copies of the sign bit** (sign extension), so negative values stay negative' : '**zeros** (zero extension)'}.`, asm: [`${la.ins} edx, ${PTR[sz]} PTR [rbp-${3 * sz + 4}]`, `${lb.ins} eax, ${PTR[sz]} PTR [rbp-${2 * sz + 4}]`], cpu: { regs: [regOf('edx (a)', la.reg, la.hl), regOf('eax (b)', lb.reg, lb.hl)] }, mem: m.snap() });
  const r = alu('+', lb.reg, la.reg, 32);
  steps.push({ line: 1, say: `The add is a full 32-bit add, so ${val(pa, t)} + ${val(pb, t)} = **${sval(r.result, 32)}** with no overflow, even though that may not fit in a ${t.c}.`, asm: ['add eax, edx'], cpu: { regs: [regOf('eax', lb.reg), regOf('edx', la.reg)], alu: r }, mem: m.snap() });
  m.store('sum', TYPES.int, r.result);
  steps.push({ line: 1, say: `\`sum\` is an int, so all 32 bits are stored: **${sval(r.result, 32)}**.`, asm: ['mov DWORD PTR [rbp-4], eax'], cpu: { regs: [regOf('eax', r.result)] }, mem: m.snap() });
  m.reserve('c', t, sz + 4);
  const pc = pat(r.result, bits);
  m.store('c', t, pc);
  steps.push({ line: 2, say: `For \`c\` the same int sum is computed, then **converted back** to ${t.c}: only the low ${bits} bits (\`${REG[sz]}\`) are stored. \`c\` = **${val(pc, t)}**${val(pc, t) !== sval(r.result, 32) ? ` instead of ${sval(r.result, 32)}: the sum did not fit (${t.signed ? 'for signed targets the result is implementation-defined; gcc keeps the low bits' : 'unsigned targets wrap modulo 2^' + bits}, see [[narrowing]])` : ''}.`, asm: [`mov ${PTR[sz]} PTR [rbp-${sz + 4}], ${REG[sz]}`], cpu: { regs: [regOf('eax', r.result, [], `only ${REG[sz]} is stored`)] }, mem: m.snap() });
  return { code, steps };
}

export function signExtend(tn: string, v: bigint): Scenario {
  const t = TYPES[tn], bits = bitsOf(t), sz = t.bytes, m = new Mem(), steps: Step[] = [];
  const p = pat(v, bits);
  const code = `${t.c} s = ${v};\nint i = s;`;
  m.reserve('s', t, 8); m.store('s', t, p);
  steps.push({ line: 0, say: `\`s\` is stored in ${bits} bits: ${hexb(p, sz)}.${t.signed ? ` Its top bit (the sign bit) is **${(p >> BigInt(bits - 1)) & 1n}**.` : ''}${convNote(v, p, t)}`, asm: [`mov ${PTR[sz]} PTR [rbp-8], ${imm(p, t)}`], cpu: { regs: [{ name: 's (bits)', bits, value: p }] }, mem: m.snap() });
  m.reserve('i', TYPES.int, 4);
  const ld = load(p, t);
  steps.push({ line: 1, say: t.signed
    ? `Widening a **signed** value uses \`movsx\` (move with **sign extension**): the ${32 - bits} new upper bits are all copies of the sign bit (${(p >> BigInt(bits - 1)) & 1n}). That is exactly what keeps the *value* the same: ${val(p, t)} as ${bits} bits and ${sval(ld.reg, 32)} as 32 bits ([[widening]]).`
    : `Widening an **unsigned** value uses \`movzx\` (move with **zero extension**): the ${32 - bits} new upper bits are 0, so the value ${p} is unchanged ([[widening]]).`, asm: [`${ld.ins} eax, ${PTR[sz]} PTR [rbp-8]`], cpu: { regs: [regOf('eax', ld.reg, ld.hl)] }, mem: m.snap() });
  m.store('i', TYPES.int, ld.reg);
  steps.push({ line: 1, say: `All 4 bytes of \`i\` are written. Widening never loses information: every ${t.c} value has an exact int equivalent.${t.signed && val(p, t) < 0 ? ' Try the same bits as an *unsigned* type to see zero extension give a different int.' : ''}`, asm: ['mov DWORD PTR [rbp-4], eax'], cpu: { regs: [regOf('eax', ld.reg)] }, mem: m.snap() });
  return { code, steps };
}

export function truncate(tn: string, v: bigint): Scenario {
  const t = TYPES[tn], bits = bitsOf(t), sz = t.bytes, m = new Mem(), steps: Step[] = [];
  const pi = pat(v, 32), pt = pat(v, bits);
  const code = `int i = ${v};\n${t.c} t = i;`;
  m.reserve('i', TYPES.int, 8); m.store('i', TYPES.int, pi);
  steps.push({ line: 0, say: `\`i\` holds 32 bits: ${hexb(pi, 4)}.${convNote(v, pi, TYPES.int)}`, asm: [`mov DWORD PTR [rbp-8], ${sval(pi, 32)}`], mem: m.snap() });
  m.reserve('t', t, 2);
  steps.push({ line: 1, say: `\`i\` is loaded into \`eax\`. The target has room for only **${bits} bits**, the ones highlighted.`, asm: ['mov eax, DWORD PTR [rbp-8]'], cpu: { regs: [regOf('eax', pi, range(0, bits), `low ${bits} bits = ${REG[sz]}`)] }, mem: m.snap() });
  m.store('t', t, pt);
  steps.push({ line: 1, say: `Narrowing just **stores the low ${bits} bits** (\`${REG[sz]}\`) and drops the rest. ${t.signed
    ? `Read as ${t.c}, those bits mean **${val(pt, t)}**. For signed targets the C standard calls an out-of-range result *implementation-defined*; gcc defines it as "keep the low bits".`
    : `For unsigned targets C defines the result as the value **modulo 2^${bits}**: ${v} mod ${1n << BigInt(bits)} = **${pt}**.`}${fits(v, t) ? ' The value fits, so nothing is lost.' : ''} See [[narrowing]].`, asm: [`mov ${PTR[sz]} PTR [rbp-2], ${REG[sz]}`], cpu: { regs: [regOf('eax', pi, range(0, bits))] }, mem: m.snap() });
  return { code, steps };
}

export function compare(i: bigint, u: bigint): Scenario {
  const m = new Mem(), steps: Step[] = [];
  const pi = pat(i, 32), pu = pat(u, 32);
  const code = `int i = ${i};\nunsigned u = ${u};\nint r = i < u;`;
  m.reserve('i', TYPES.int, 16); m.store('i', TYPES.int, pi);
  m.reserve('u', TYPES['unsigned int'], 12); m.store('u', TYPES['unsigned int'], pu);
  steps.push({ line: 1, say: `\`i\` and \`u\` are stored. Look at i's bytes: ${hexb(pi, 4)}.`, asm: [`mov DWORD PTR [rbp-16], ${sval(pi, 32)}`, `mov DWORD PTR [rbp-12], ${sval(pu, 32)}`], mem: m.snap() });
  steps.push({ line: 2, say: `\`i < u\` mixes int and unsigned int. The [[usual-arithmetic-conversions]] convert the int to **unsigned int**. No bits change: the same pattern ${hexb(pi, 4)} is simply *read* as unsigned, which means **${pi}**.`, cpu: { regs: [regOf('i as unsigned', pi)] }, mem: m.snap() });
  const r = alu('−', pi, pu, 32);
  steps.push({ line: 2, say: `\`cmp\` subtracts u from i without storing the result, only to set the flags. ${r.flags.CF ? 'CF=1: a borrow was needed, so i is *below* u as an unsigned number.' : 'CF=0: no borrow, so i is *not below* u as an unsigned number.'}`, asm: ['mov eax, DWORD PTR [rbp-16]', 'cmp eax, DWORD PTR [rbp-12]'], cpu: { regs: [regOf('eax', pi), regOf('u', pu)], alu: r }, mem: m.snap() });
  m.reserve('r', TYPES.int, 8); m.store('r', TYPES.int, BigInt(r.flags.CF));
  const signedLess = i < u;
  steps.push({ line: 2, say: `Because the comparison is unsigned, gcc emits \`setb\` ("set if below", which reads CF). \`r\` = **${r.flags.CF}**. ${signedLess !== Boolean(r.flags.CF) ? `Mathematically ${i} < ${u} is true, so the answer is surprising. ` : ''}With \`i < (int)u\` the compiler would use \`setl\` ("set if less", signed, from SF and OF) and give ${Number(signedLess)}. See [[signed-unsigned-compare]].`, asm: ['setb al', 'movzx eax, al', 'mov DWORD PTR [rbp-8], eax'], mem: m.snap() });
  return { code, steps };
}

export function divide(a: bigint, b: bigint): Scenario {
  const m = new Mem(), steps: Step[] = [], t = TYPES.int;
  const pa = pat(a, 32), pb = pat(b, 32), A = sval(pa, 32), Bv = sval(pb, 32);
  const code = `int a = ${a}, b = ${b};\nint q = a / b;\nint r = a % b;`;
  m.reserve('a', t, 20); m.store('a', t, pa); m.reserve('b', t, 24); m.store('b', t, pb);
  steps.push({ line: 0, say: `\`a\` and \`b\` are stored.${convNote(a, pa, t)}${convNote(b, pb, t)}`, asm: [`mov DWORD PTR [rbp-20], ${A}`, `mov DWORD PTR [rbp-24], ${Bv}`], mem: m.snap() });
  m.reserve('q', t, 8);
  const edx = A < 0 ? 0xffffffffn : 0n;
  steps.push({ line: 1, say: `x86's divide instruction divides a **64-bit** number held in two registers, edx:eax. \`cdq\` fills edx with copies of eax's sign bit, turning the 32-bit \`a\` into a 64-bit value ([[widening]]).`, asm: ['mov eax, DWORD PTR [rbp-20]', 'cdq'], cpu: { regs: [regOf('edx', edx, A < 0 ? range(0, 32) : []), regOf('eax', pa)] }, mem: m.snap() });
  if (Bv === 0n || (A === -(1n << 31n) && Bv === -1n)) {
    steps.push({ line: 1, say: Bv === 0n
      ? '`idiv` by **zero**: the CPU cannot produce a result, so it raises a *divide error* exception. The operating system handles it by sending the program the signal **SIGFPE**, and the program is killed. No later line runs ([[division-by-zero]]).'
      : '`INT_MIN / -1` would be 2147483648, which does not fit in an int. The quotient does not fit in eax, so `idiv` raises the same *divide error* as division by zero, and the program dies with **SIGFPE** ([[division-by-zero]]).', asm: ['idiv DWORD PTR [rbp-24]   ← divide error'], mem: m.snap(), screen: 'Floating point exception (core dumped)\n' });
    return { code, steps };
  }
  const q = A / Bv, r = A - q * Bv; // BigInt division truncates toward zero, like C
  m.store('q', t, pat(q, 32));
  steps.push({ line: 1, say: `\`idiv\` leaves the **quotient in eax** and the **remainder in edx**. C99 requires division to **truncate toward zero**: ${A} / ${Bv} = ${Number(A) / Number(Bv)} → **${q}**${Number(A) / Number(Bv) < 0 && Number(A) % Number(Bv) !== 0 ? ' (rounded up toward zero, not down)' : ''}. See [[integer-division]].`, asm: ['idiv DWORD PTR [rbp-24]', 'mov DWORD PTR [rbp-8], eax'], cpu: { regs: [regOf('eax (quotient)', pat(q, 32)), regOf('edx (remainder)', pat(r, 32))] }, mem: m.snap() });
  m.reserve('r', t, 4); m.store('r', t, pat(r, 32));
  steps.push({ line: 2, say: `gcc -O0 repeats the division for \`%\` and keeps edx this time: \`r\` = **${r}**. The remainder always has the **sign of a** (or is 0), and the rule \`(a / b) * b + a % b == a\` holds: ${q} × ${Bv} + ${r} = ${q * Bv + r}.`, asm: ['mov eax, DWORD PTR [rbp-20]', 'cdq', 'idiv DWORD PTR [rbp-24]', 'mov DWORD PTR [rbp-4], edx'], cpu: { regs: [regOf('eax (quotient)', pat(q, 32)), regOf('edx (remainder)', pat(r, 32))] }, mem: m.snap() });
  return { code, steps };
}

/* ───────── UI ───────── */

function Num({ label, value, set, min, max }: { label: string; value: bigint; set: (v: bigint) => void; min: bigint; max: bigint }) {
  const [text, setText] = useState(String(value));
  return (
    <label>{label} <input value={text} inputMode="numeric" onChange={e => {
      setText(e.target.value);
      if (/^-?\d{1,20}$/.test(e.target.value.trim())) { const v = BigInt(e.target.value.trim()); if (v >= min && v <= max) set(v); }
    }} /></label>
  );
}
function Pick({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: string[] }) {
  return <label>{label} <select value={value} onChange={e => set(e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>;
}
const LIM = 1n << 40n;
const INT_MIN = -(1n << 31n), INT_MAX = (1n << 31n) - 1n;

export function IntMachine({ preset = 'assign' }: { preset?: string }) {
  const [tn, setTn] = useState(preset === 'unsignedWrap' ? 'unsigned char' : preset === 'promotion' ? 'signed char' : preset === 'truncate' ? 'unsigned char' : preset === 'signExtend' ? 'signed char' : 'int');
  const D: Record<string, [bigint, bigint]> = { assign: [42n, 0n], modify: [5n, 3n], unsignedWrap: [250n, 10n], signedOverflow: [2147483600n, 100n], promotion: [100n, 100n], signExtend: [-5n, 0n], truncate: [300n, 0n], compare: [-1n, 1n], divide: [-7n, 2n] };
  const [a, setA] = useState(D[preset]?.[0] ?? 42n);
  const [b, setB] = useState(D[preset]?.[1] ?? 0n);
  const [op, setOp] = useState<'+' | '−'>('+');
  const sc = useMemo((): Scenario => {
    switch (preset) {
      case 'modify': return modify(tn, a, b);
      case 'unsignedWrap': return unsignedWrap(tn, a, b);
      case 'signedOverflow': return signedOverflow(op, a, b);
      case 'promotion': return promotion(tn, a, b);
      case 'signExtend': return signExtend(tn, a);
      case 'truncate': return truncate(tn, a);
      case 'compare': return compare(a, b);
      case 'divide': return divide(a, b);
      default: return assign(tn, a);
    }
  }, [preset, tn, a, b, op]);
  const types: Record<string, string[]> = {
    assign: ['char', 'unsigned char', 'short', 'int', 'unsigned int'], modify: ['int', 'unsigned char'],
    unsignedWrap: ['unsigned char', 'unsigned short', 'unsigned int'], promotion: ['signed char', 'unsigned char', 'short'],
    signExtend: ['signed char', 'unsigned char', 'short', 'unsigned short'], truncate: ['char', 'unsigned char', 'short', 'unsigned short'],
  };
  const two = ['modify', 'unsignedWrap', 'signedOverflow', 'promotion', 'compare', 'divide'].includes(preset);
  const names: Record<string, [string, string]> = { modify: ['x starts at', 'add'], unsignedWrap: ['u', 'add'], signedOverflow: ['a', 'b'], promotion: ['a', 'b'], compare: ['i', 'u'], divide: ['a', 'b'] };
  const [n1, n2] = names[preset] ?? ['value', ''];
  const key = `${preset}|${tn}|${a}|${b}|${op}`;
  return (
    <div className="viz">
      <div className="trace-inputs">
        {types[preset] && <Pick label="type" value={tn} set={setTn} options={types[preset]} />}
        <Num key={`a${preset}`} label={n1} value={a} set={setA} min={preset === 'signedOverflow' || preset === 'divide' || preset === 'compare' ? INT_MIN : -LIM} max={preset === 'signedOverflow' || preset === 'divide' ? INT_MAX : LIM} />
        {preset === 'signedOverflow' && <Pick label="op" value={op} set={v => setOp(v as '+' | '−')} options={['+', '−']} />}
        {two && <Num key={`b${preset}`} label={n2} value={b} set={setB} min={preset === 'compare' ? 0n : preset === 'signedOverflow' || preset === 'divide' ? INT_MIN : -LIM} max={preset === 'compare' ? (1n << 32n) - 1n : preset === 'signedOverflow' || preset === 'divide' ? INT_MAX : LIM} />}
        <span className="muted">Change the values: every step is recomputed.</span>
      </div>
      <Player key={key} code={sc.code} steps={sc.steps} />
    </div>
  );
}
