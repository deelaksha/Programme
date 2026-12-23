/* Lvalue and expression model for the lvalues lesson.
 *
 * Fixed variables:   int a = 10;  int i = 1;  const int c = 5;  int arr[3] = {1, 2, 3};  int *p = <&a | &arr[0] | &arr[1]>;
 * An expression over them (identifiers, integer constants, ( ), [ ], postfix ++ --, prefix ++ -- * & - +, binary * / % + -,
 * = += -=, and the comma operator) is parsed (no eval) and checked in three stages:
 *   1. constraints (C17 6.5): every operand has the type and lvalue-ness its operator requires: otherwise the program
 *      must not compile, and no value is produced;
 *   2. evaluation: each node says whether it designates an object (an lvalue) or produces a value, every read (lvalue
 *      conversion) and every write is recorded, pointers are tracked by the object they point into;
 *   3. sequencing (C17 6.5p2): two writes of one scalar object, or a write and a read that is not part of computing the
 *      value written, with no comma (sequence point) between them, is undefined behaviour: no value is shown.
 * Pointer arithmetic outside the array (beyond one past the end), dereferencing such a pointer, division by zero and
 * int overflow are also undefined behaviour. tests/unit/lvalueLab.test.cjs compares the defined cases with gcc. */

export type PTarget = 'a' | 'arr0' | 'arr1';
export const P_TARGETS: { id: PTarget; label: string }[] = [{ id: 'a', label: 'p = &a' }, { id: 'arr0', label: 'p = &arr[0]' }, { id: 'arr1', label: 'p = &arr[1]' }];

export type Ptr = { k: 'ptr'; base: 'a' | 'i' | 'c' | 'arr' | null; idx: number };
export type Val = { k: 'int'; v: number } | Ptr;
export type Mem = { a: number; i: number; c: number; arr: number[]; p: Ptr };
type Ty = 'int' | 'ptr' | 'array';

export const setupCode = (pt: PTarget) =>
  `int a = 10;\nint i = 1;\nconst int c = 5;\nint arr[3] = {1, 2, 3};\nint *p = ${pt === 'a' ? '&a' : pt === 'arr0' ? '&arr[0]' : '&arr[1]'};`;
export function initialMem(pt: PTarget): Mem {
  return { a: 10, i: 1, c: 5, arr: [1, 2, 3], p: { k: 'ptr', base: pt === 'a' ? 'a' : 'arr', idx: pt === 'arr1' ? 1 : 0 } };
}

/* ───────── parsing ───────── */

type N =
  | { k: 'id'; name: string; id: number; src: string }
  | { k: 'num'; v: number; id: number; src: string }
  | { k: 'un'; op: '*' | '&' | '-' | '+' | '++' | '--'; a: N; id: number; src: string }
  | { k: 'post'; op: '++' | '--'; a: N; id: number; src: string }
  | { k: 'idx'; a: N; b: N; id: number; src: string }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '%'; a: N; b: N; id: number; src: string }
  | { k: 'assign'; op: '=' | '+=' | '-='; a: N; b: N; id: number; src: string }
  | { k: 'comma'; a: N; b: N; id: number; src: string };

class Stop extends Error { constructor(public cat: Category, msg: string) { super(msg); } }
export type Category = 'valid' | 'constraint' | 'ub' | 'syntax' | 'unsupported';

function parse(src: string): N {
  const toks = src.replace(/;\s*$/, '').match(/\s*(\+\+|--|\+=|-=|\d+|[A-Za-z_]\w*|[-+*/%&=()[\],]|\S)/g)?.map(s => s.trim()) ?? [];
  let i = 0, id = 0;
  const peek = () => toks[i], eat = (s?: string) => {
    const t = toks[i];
    if (t === undefined) throw new Stop('syntax', s ? `expected \`${s}\` at the end` : 'the expression ends too early');
    if (s && t !== s) throw new Stop('syntax', `expected \`${s}\`, found \`${t}\``);
    i++; return t;
  };
  const mk = <T extends Omit<N, 'id'>>(n: T): N => ({ ...n, id: id++ } as unknown as N);
  const primary = (): N => {
    const t = eat();
    if (t === '(') { const e = comma(); eat(')'); return { ...e, src: `(${e.src})` }; }
    if (/^\d+$/.test(t)) return mk({ k: 'num', v: Number(t), src: t });
    if (/^[A-Za-z_]\w*$/.test(t)) {
      if (!['a', 'i', 'c', 'arr', 'p'].includes(t)) throw new Stop('constraint', `\`${t}\` is not declared here (this lab knows \`a\`, \`i\`, \`c\`, \`arr\` and \`p\`)`);
      return mk({ k: 'id', name: t, src: t });
    }
    throw new Stop('syntax', `unexpected \`${t}\``);
  };
  const postfix = (): N => {
    let e = primary();
    for (;;) {
      if (peek() === '[') { eat(); const b = comma(); eat(']'); e = mk({ k: 'idx', a: e, b, src: `${e.src}[${b.src}]` }); }
      else if (peek() === '++' || peek() === '--') { const op = eat() as '++' | '--'; e = mk({ k: 'post', op, a: e, src: `${e.src}${op}` }); }
      else return e;
    }
  };
  const unary = (): N => {
    const t = peek();
    if (t === '*' || t === '&' || t === '-' || t === '+' || t === '++' || t === '--') { eat(); const a = unary(); return mk({ k: 'un', op: t, a, src: `${t}${a.src}` }); }
    return postfix();
  };
  const mul = (): N => {
    let e = unary();
    while (peek() === '*' || peek() === '/' || peek() === '%') { const op = eat() as '*'; const b = unary(); e = mk({ k: 'bin', op, a: e, b, src: `${e.src} ${op} ${b.src}` }); }
    return e;
  };
  const add = (): N => {
    let e = mul();
    while (peek() === '+' || peek() === '-') { const op = eat() as '+'; const b = mul(); e = mk({ k: 'bin', op, a: e, b, src: `${e.src} ${op} ${b.src}` }); }
    return e;
  };
  const assign = (): N => {
    const e = add();
    if (peek() === '=' || peek() === '+=' || peek() === '-=') { const op = eat() as '='; const b = assign(); return mk({ k: 'assign', op, a: e, b, src: `${e.src} ${op} ${b.src}` }); }
    return e;
  };
  const comma = (): N => {
    let e = assign();
    while (peek() === ',') { eat(); const b = assign(); e = mk({ k: 'comma', a: e, b, src: `${e.src}, ${b.src}` }); }
    return e;
  };
  if (!toks.length) throw new Stop('syntax', 'type an expression');
  const r = comma();
  if (i < toks.length) throw new Stop('syntax', `unexpected \`${toks[i]}\``);
  return r;
}

/* ───────── stage 1: types and constraints ───────── */

type Info = { ty: Ty; lvalue: boolean; isConst?: boolean; nullConst?: boolean };

function check(n: N): Info {
  const needModifiable = (x: N, what: string) => {
    const t = check(x);
    if (!t.lvalue) throw new Stop('constraint', `\`${x.src}\` is not an lvalue: it is a value with no object behind it, so ${what} (gcc: "lvalue required as ${what.includes('incr') || what.includes('decr') ? what.split(' ')[0] + ' operand' : 'left operand of assignment'}")`);
    if (t.ty === 'array') throw new Stop('constraint', `\`${x.src}\` is an array: an array is an lvalue but not a *modifiable* lvalue, so ${what} (gcc: "assignment to expression with array type")`);
    if (t.isConst) throw new Stop('constraint', `\`${x.src}\` is \`const\`: a const object is an lvalue but not a *modifiable* lvalue, so ${what} (gcc: "assignment of read-only variable")`);
    return t;
  };
  const val = (x: N): Info => { const t = check(x); return t.ty === 'array' ? { ty: 'ptr', lvalue: false } : { ty: t.ty, lvalue: false, nullConst: t.nullConst }; };
  switch (n.k) {
    case 'num': return { ty: 'int', lvalue: false, nullConst: n.v === 0 };
    case 'id': return n.name === 'arr' ? { ty: 'array', lvalue: true } : n.name === 'p' ? { ty: 'ptr', lvalue: true } : { ty: 'int', lvalue: true, isConst: n.name === 'c' };
    case 'un':
      if (n.op === '&') {
        const t = check(n.a);
        if (!t.lvalue) throw new Stop('constraint', `\`&\` needs an lvalue, but \`${n.a.src}\` is just a value: it has no address (gcc: "lvalue required as unary '&' operand")`);
        if (t.isConst) throw new Stop('unsupported', '`&c` has type `const int *` (a pointer to const); this lab only models `int *`. See the page on const and pointers.');
        if (t.ty !== 'int') throw new Stop('unsupported', `\`${n.src}\` is a pointer to ${t.ty === 'ptr' ? 'a pointer (`int **`)' : 'the whole array (`int (*)[3]`)'}; this lab only models \`int\` and \`int *\``);
        return { ty: 'ptr', lvalue: false };
      }
      if (n.op === '*') {
        const t = val(n.a);
        if (t.ty !== 'ptr') throw new Stop('constraint', `\`*\` needs a pointer, but \`${n.a.src}\` is an \`int\` (gcc: "invalid type argument of unary '*'")`);
        return { ty: 'int', lvalue: true };
      }
      if (n.op === '++' || n.op === '--') {
        const t = needModifiable(n.a, `${n.op === '++' ? 'increment' : 'decrement'} cannot change it`);
        return { ty: t.ty, lvalue: false };
      }
      { const t = val(n.a); if (t.ty !== 'int') throw new Stop('constraint', `unary \`${n.op}\` needs a number, not a pointer`); return { ty: 'int', lvalue: false }; }
    case 'post': { const t = needModifiable(n.a, `${n.op === '++' ? 'increment' : 'decrement'} cannot change it`); return { ty: t.ty, lvalue: false }; }
    case 'idx': {
      const a = val(n.a), b = val(n.b);
      if (!((a.ty === 'ptr' && b.ty === 'int') || (a.ty === 'int' && b.ty === 'ptr'))) throw new Stop('constraint', `\`${n.src}\`: a subscript needs one pointer (or array) and one integer (gcc: "subscripted value is neither array nor pointer")`);
      return { ty: 'int', lvalue: true };
    }
    case 'bin': {
      const a = val(n.a), b = val(n.b);
      if (a.ty === 'int' && b.ty === 'int') return { ty: 'int', lvalue: false };
      if (n.op === '+' && (a.ty === 'ptr') !== (b.ty === 'ptr')) return { ty: 'ptr', lvalue: false };
      if (n.op === '-' && a.ty === 'ptr' && b.ty === 'int') return { ty: 'ptr', lvalue: false };
      if (n.op === '-' && a.ty === 'ptr' && b.ty === 'ptr') return { ty: 'int', lvalue: false };
      throw new Stop('constraint', `\`${n.src}\`: \`${n.op}\` cannot combine ${a.ty === 'ptr' ? 'a pointer' : 'an int'} and ${b.ty === 'ptr' ? 'a pointer' : 'an int'} (gcc: "invalid operands to binary ${n.op}")`);
    }
    case 'assign': {
      const l = needModifiable(n.a, 'it cannot be assigned to');
      const r = val(n.b);
      if (n.op === '=') {
        if (l.ty === 'int' && r.ty === 'ptr') throw new Stop('constraint', `\`${n.src}\`: assigning a pointer to an \`int\` without a cast is a constraint violation (gcc: "assignment to 'int' from 'int *' makes integer from pointer without a cast")`);
        if (l.ty === 'ptr' && r.ty === 'int' && !r.nullConst) throw new Stop('constraint', `\`${n.src}\`: assigning an \`int\` to a pointer without a cast is a constraint violation; only the constant 0 (a null pointer constant) is allowed (gcc: "makes pointer from integer without a cast")`);
      } else if (r.ty !== 'int') throw new Stop('constraint', `\`${n.op}\` needs an integer on the right`);
      return { ty: l.ty, lvalue: false };
    }
    case 'comma': check(n.a); return val(n.b);
  }
}

/* ───────── stage 2: evaluation ───────── */

export type Step = { src: string; text: string; tag?: 'lvalue' | 'read' | 'write' | 'value' | 'decay' | 'seq' };
type Ev = { obj: string; kind: 'read' | 'write'; node: number; anc: number[]; commas: Map<number, 'L' | 'R'>; src: string; ctx: string };
type Res = { lv: string; ty: Ty } | { v: Val };

export const objName = (p: Ptr): string => p.base === null ? 'NULL' : p.base === 'arr' ? `arr[${p.idx}]` : p.base;
export function ptrText(p: Ptr): string {
  if (p.base === null) return 'NULL';
  const n = p.base === 'arr' ? 3 : 1;
  if (p.idx >= 0 && p.idx < n) return `&${objName(p)}`;
  if (p.idx === n) return p.base === 'arr' ? 'arr + 3 (one past the end)' : `&${p.base} + 1 (one past ${p.base})`;
  return `${p.base} ${p.idx < 0 ? '-' : '+'} ${Math.abs(p.idx)} (outside)`;
}
export const valText = (v: Val) => v.k === 'int' ? String(v.v) : ptrText(v);

function getObj(m: Mem, o: string): Val {
  if (o === 'p') return m.p;
  if (o.startsWith('arr[')) return { k: 'int', v: m.arr[Number(o.slice(4, -1))] };
  return { k: 'int', v: m[o as 'a' | 'i' | 'c'] };
}
function setObj(m: Mem, o: string, v: Val) {
  if (o === 'p') m.p = v as Ptr;
  else if (o.startsWith('arr[')) m.arr[Number(o.slice(4, -1))] = (v as { v: number }).v;
  else m[o as 'a' | 'i'] = (v as { v: number }).v;
}
const INT_MAX = 2147483647, INT_MIN = -2147483648;

export type Outcome = {
  category: Category; message: string; steps: Step[]; before: Mem; after: Mem | null;
  /** for a defined expression: the value it produces (null when its result is an lvalue of array type: shown as decay) */
  value?: Val; type?: string; isLvalue?: boolean; designates?: string; modified?: string[]; read?: string[];
};

export function evaluate(src: string, pt: PTarget): Outcome {
  const before = initialMem(pt);
  const steps: Step[] = [];
  let tree: N;
  try {
    tree = parse(src);
    check(tree);
  } catch (e) {
    if (e instanceof Stop) return { category: e.cat, message: e.message, steps, before, after: null };
    throw e;
  }
  const m: Mem = JSON.parse(JSON.stringify(before));
  const events: Ev[] = [];
  const anc: number[] = [];
  const commas = new Map<number, 'L' | 'R'>();
  const say = (s: Step) => steps.push(s);
  const srcs: string[] = [];
  const rec = (obj: string, kind: 'read' | 'write', node: N) => events.push({ obj, kind, node: node.id, anc: [...anc], commas: new Map(commas), src: node.src, ctx: srcs[srcs.length - 1] ?? node.src });

  const read = (r: Res, node: N): Val => {
    if ('v' in r) return r.v;
    if (r.ty === 'array') {
      say({ src: node.src, tag: 'decay', text: `\`${node.src}\` is an array used as a value: **array-to-pointer conversion** gives \`&arr[0]\` (nothing is read)` });
      return { k: 'ptr', base: 'arr', idx: 0 };
    }
    const v = getObj(m, r.lv);
    rec(r.lv, 'read', node);
    say({ src: node.src, tag: 'read', text: `\`${node.src}\` is used as a value: **lvalue conversion** reads \`${r.lv}\` → ${valText(v)}` });
    return v;
  };
  const deref = (p: Ptr, node: N): string => {
    if (p.base === null) throw new Stop('ub', `\`${node.src}\` dereferences a null pointer: **undefined behaviour** (usually a crash)`);
    const n = p.base === 'arr' ? 3 : 1;
    if (p.idx < 0 || p.idx >= n) throw new Stop('ub', `\`${node.src}\` uses the pointer ${ptrText(p)}, which does not point to an object: **undefined behaviour**. ${p.idx === n ? 'A pointer one past the end may be computed and compared, but never dereferenced.' : ''}`);
    return objName(p);
  };
  const ptrAdd = (p: Ptr, k: number, node: N): Ptr => {
    if (p.base === null) throw new Stop('ub', `\`${node.src}\`: arithmetic on a null pointer is **undefined behaviour**`);
    const n = p.base === 'arr' ? 3 : 1, idx = p.idx + k;
    if (idx < 0 || idx > n) throw new Stop('ub', `\`${node.src}\` would point outside ${p.base === 'arr' ? 'the array `arr`' : `the object \`${p.base}\``} (valid: from its start to one past its end): **undefined behaviour** even without a dereference`);
    return { k: 'ptr', base: p.base, idx };
  };
  const arith = (x: number, node: N) => {
    if (x > INT_MAX || x < INT_MIN) throw new Stop('ub', `\`${node.src}\` overflows \`int\` (${x} does not fit): signed overflow is **undefined behaviour**`);
    return x;
  };
  const write = (o: string, v: Val, node: N) => { rec(o, 'write', node); setObj(m, o, v); };
  const add = (a: Val, b: Val, op: '+' | '-', node: N): Val => {
    if (a.k === 'int' && b.k === 'int') return { k: 'int', v: arith(op === '+' ? a.v + b.v : a.v - b.v, node) };
    if (a.k === 'ptr' && b.k === 'ptr') {
      if (a.base !== b.base || a.base === null) throw new Stop('ub', `\`${node.src}\` subtracts pointers into different objects: **undefined behaviour**`);
      return { k: 'int', v: a.idx - b.idx };
    }
    const p = (a.k === 'ptr' ? a : b) as Ptr, k = (a.k === 'int' ? a : b) as { v: number };
    return ptrAdd(p, op === '+' ? k.v : -k.v, node);
  };

  const ev = (n: N): Res => {
    anc.push(n.id); srcs.push(n.src);
    try {
      switch (n.k) {
        case 'num': return { v: { k: 'int', v: n.v } };
        case 'id': {
          const ty: Ty = n.name === 'arr' ? 'array' : n.name === 'p' ? 'ptr' : 'int';
          say({ src: n.src, tag: 'lvalue', text: `\`${n.name}\` is an **lvalue**: it designates the object \`${n.name}\`${n.name === 'c' ? ' (a `const int`: an lvalue that is not modifiable)' : n.name === 'arr' ? ' (an array: an lvalue that is not modifiable)' : ''}` });
          return { lv: n.name, ty };
        }
        case 'un': {
          if (n.op === '&') {
            const r = ev(n.a) as { lv: string };
            const p: Ptr = r.lv.startsWith('arr[') ? { k: 'ptr', base: 'arr', idx: Number(r.lv.slice(4, -1)) } : { k: 'ptr', base: r.lv as 'a', idx: 0 };
            say({ src: n.src, tag: 'value', text: `\`${n.src}\` takes the address of the object \`${r.lv}\` without reading it: the value ${ptrText(p)} (not an lvalue)` });
            return { v: p };
          }
          if (n.op === '*') {
            const p = read(ev(n.a), n.a) as Ptr;
            const o = deref(p, n);
            say({ src: n.src, tag: 'lvalue', text: `\`${n.src}\`: the pointer holds ${ptrText(p)}, so \`${n.src}\` is an **lvalue** that designates \`${o}\`` });
            return { lv: o, ty: 'int' };
          }
          if (n.op === '++' || n.op === '--') {
            const r = ev(n.a) as { lv: string; ty: Ty };
            const old = read(r, n.a);
            const nv = old.k === 'int' ? { k: 'int' as const, v: arith(old.v + (n.op === '++' ? 1 : -1), n) } : ptrAdd(old, n.op === '++' ? 1 : -1, n);
            write(r.lv, nv, n);
            say({ src: n.src, tag: 'write', text: `\`${n.src}\` (prefix): \`${r.lv}\` becomes ${valText(nv)}; the expression's value is the **new** value ${valText(nv)} (not an lvalue)` });
            return { v: nv };
          }
          const v = read(ev(n.a), n.a) as { v: number };
          return { v: { k: 'int', v: arith(n.op === '-' ? -v.v : v.v, n) } };
        }
        case 'post': {
          const r = ev(n.a) as { lv: string; ty: Ty };
          const old = read(r, n.a);
          const nv = old.k === 'int' ? { k: 'int' as const, v: arith(old.v + (n.op === '++' ? 1 : -1), n) } : ptrAdd(old, n.op === '++' ? 1 : -1, n);
          write(r.lv, nv, n);
          say({ src: n.src, tag: 'write', text: `\`${n.src}\` (postfix): the expression's value is the **old** value ${valText(old)} (not an lvalue); side effect: \`${r.lv}\` becomes ${valText(nv)}` });
          return { v: old };
        }
        case 'idx': {
          const a = read(ev(n.a), n.a), b = read(ev(n.b), n.b);
          const p = add(a, b, '+', n) as Ptr;
          const o = deref(p, n);
          say({ src: n.src, tag: 'lvalue', text: `\`${n.src}\` means \`*(${n.a.src} + ${n.b.src})\`: an **lvalue** that designates \`${o}\`` });
          return { lv: o, ty: 'int' };
        }
        case 'bin': {
          const a = read(ev(n.a), n.a), b = read(ev(n.b), n.b);
          let v: Val;
          if (n.op === '+' || n.op === '-') v = add(a, b, n.op, n);
          else {
            const x = (a as { v: number }).v, y = (b as { v: number }).v;
            if (n.op !== '*' && y === 0) throw new Stop('ub', `\`${n.src}\` divides by zero: **undefined behaviour**`);
            v = { k: 'int', v: arith(n.op === '*' ? x * y : n.op === '/' ? Math.trunc(x / y) : x % y, n) };
          }
          say({ src: n.src, tag: 'value', text: `\`${n.src}\` computes the value ${valText(v)} (not an lvalue: there is no object that holds it)` });
          return { v };
        }
        case 'assign': {
          const r = ev(n.a) as { lv: string; ty: Ty };
          let v = read(ev(n.b), n.b);
          if (n.op !== '=') v = add(read(r, n.a), v, n.op === '+=' ? '+' : '-', n);
          if (r.ty === 'ptr' && v.k === 'int') v = { k: 'ptr', base: null, idx: 0 };   // p = 0
          write(r.lv, v, n);
          say({ src: n.src, tag: 'write', text: `\`${n.src}\` stores ${valText(v)} in \`${r.lv}\`. The assignment expression itself has the value ${valText(v)} and is **not** an lvalue` });
          return { v };
        }
        case 'comma': {
          commas.set(n.id, 'L');
          ev(n.a);   // evaluated as a void expression: its value is discarded, nothing more is read
          say({ src: n.src, tag: 'seq', text: `the comma operator is a **sequence point**: everything in \`${n.a.src}\` is complete before \`${n.b.src}\` starts` });
          commas.set(n.id, 'R');
          const v = read(ev(n.b), n.b);
          commas.delete(n.id);
          return { v };
        }
      }
    } finally { anc.pop(); srcs.pop(); }
  };

  let top: Res;
  try {
    top = ev(tree);
  } catch (e) {
    if (e instanceof Stop) return { category: e.cat, message: e.message, steps, before, after: null };
    throw e;
  }

  // stage 3: unsequenced accesses to one object
  const separated = (x: Ev, y: Ev) => [...x.commas].some(([c, s]) => y.commas.has(c) && y.commas.get(c) !== s);
  const writes = events.filter(e => e.kind === 'write');
  for (const w of writes) for (const o of writes) {
    if (o === w || o.obj !== w.obj || separated(w, o) || events.indexOf(o) > events.indexOf(w)) continue;
    return { category: 'ub', steps, before, after: null,
      message: `\`${w.obj}\` is modified twice, by \`${o.src}\` and by \`${w.src}\`, with no sequence point between them: **undefined behaviour**. C does not say which write happens last, and the compiler may assume this never happens, so the expression has no meaningful value.` };
  }
  for (const w of writes) for (const o of events) {
    if (o.kind !== 'read' || o.obj !== w.obj || separated(w, o) || o.anc.includes(w.node)) continue;
    return { category: 'ub', steps, before, after: null,
      message: `\`${w.src}\` modifies \`${w.obj}\`, and ${o.ctx === o.src ? `another part of the expression` : `\`${o.ctx}\``} reads \`${w.obj}\` for a different purpose, unsequenced with that write: **undefined behaviour**. There is no "correct" output to show.` };
  }

  const isLv = !('v' in top);
  let value: Val, type: string;
  if (isLv) {
    const l = top as { lv: string; ty: Ty };
    value = l.ty === 'array' ? { k: 'ptr', base: 'arr', idx: 0 } : getObj(m, l.lv);
    type = l.ty === 'array' ? 'int [3]' : l.ty === 'ptr' ? 'int *' : l.lv === 'c' ? 'const int' : 'int';
  } else { value = (top as { v: Val }).v; type = value.k === 'ptr' ? 'int *' : 'int'; }
  const modified = [...new Set(events.filter(e => e.kind === 'write').map(e => e.obj))];
  const read2 = [...new Set(events.filter(e => e.kind === 'read').map(e => e.obj))];
  const l = top as { lv: string; ty: Ty };
  const message = isLv
    ? `\`${src.replace(/;\s*$/, '')}\` is an **lvalue** designating \`${l.lv}\`${l.ty === 'array' ? ' (an array: in a value context it becomes `&arr[0]`)' : `; used as a value it gives ${valText(value)}`}.`
    : `\`${src.replace(/;\s*$/, '')}\` produces the value **${valText(value)}** (type \`${type}\`), which is not an lvalue.`;
  return { category: 'valid', message, steps, before, after: m, value, type, isLvalue: isLv, designates: isLv ? l.lv : undefined, modified, read: read2 };
}

/** The expressions the lesson discusses, with the pointer target that makes the point. */
export const LV_PRESETS: Record<string, { label: string; expr: string; p?: PTarget }[]> = {
  list: [
    { label: 'a = 20', expr: 'a = 20' }, { label: '*p = 30', expr: '*p = 30' }, { label: '10 = a', expr: '10 = a' }, { label: '(a + 1) = 20', expr: '(a + 1) = 20' },
    { label: '++a', expr: '++a' }, { label: 'a++', expr: 'a++' }, { label: '*p++', expr: '*p++' }, { label: '(*p)++', expr: '(*p)++' },
    { label: '++*p', expr: '++*p' }, { label: '*++p (p = &a)', expr: '*++p', p: 'a' }, { label: '*++p (p = &arr[0])', expr: '*++p', p: 'arr0' },
  ],
  pointer: [
    { label: '*p++', expr: '*p++', p: 'arr0' }, { label: '(*p)++', expr: '(*p)++', p: 'arr0' }, { label: '++*p', expr: '++*p', p: 'arr0' }, { label: '*++p', expr: '*++p', p: 'arr0' },
    { label: 'p[1] = 9', expr: 'p[1] = 9', p: 'arr1' }, { label: '*(p + 2)', expr: '*(p + 2)', p: 'arr0' }, { label: 'p + 3', expr: 'p + 3', p: 'arr0' }, { label: '*(p + 3)', expr: '*(p + 3)', p: 'arr0' },
  ],
  modifiable: [
    { label: 'arr = p', expr: 'arr = p' }, { label: 'c = 5', expr: 'c = 5' }, { label: '&a = p', expr: '&a = p' }, { label: 'a++ = 3', expr: 'a++ = 3' },
    { label: '(a) = 7', expr: '(a) = 7' }, { label: 'arr[2] = a', expr: 'arr[2] = a' }, { label: 'p = arr', expr: 'p = arr' }, { label: 'a = p', expr: 'a = p' },
  ],
  sequencing: [
    { label: 'i = i++', expr: 'i = i++' }, { label: 'i++ + i++', expr: 'i++ + i++' }, { label: 'arr[i] = i++', expr: 'arr[i] = i++' }, { label: 'a = a++ + 1', expr: 'a = a++ + 1' },
    { label: 'i = i + 1', expr: 'i = i + 1' }, { label: 'i++, i++', expr: 'i++, i++' }, { label: 'arr[i] = i + 1', expr: 'arr[i] = i + 1' }, { label: '*p = a++ (p = &a)', expr: '*p = a++', p: 'a' },
  ],
};

/** A C program that evaluates a defined expression and prints its value and every variable (used to check with gcc). */
export function programFor(expr: string, pt: PTarget, value: Val): string {
  const e = expr.replace(/;\s*$/, '');
  const where = `static const char *where(const int *q, const int *a, const int *i, const int *c, const int *arr)
{
    static char buf[40];
    if (q == 0) return "NULL";
    if (q == a) return "&a";
    if (q == i) return "&i";
    if (q == c) return "&c";
    for (int k = 0; k < 3; k++)
        if (q == arr + k) { snprintf(buf, sizeof buf, "&arr[%d]", k); return buf; }
    /* a pointer one past an object may compare equal to the next object in memory: checked last */
    if (q == a + 1) return "&a + 1 (one past a)";
    if (q == arr + 3) return "arr + 3 (one past the end)";
    return "?";
}
`;
  const show = value.k === 'ptr'
    ? `    int *r = (${e});\n    printf("value = %s\\n", where(r, &a, &i, &c, arr));`
    : `    long long r = (${e});\n    printf("value = %lld\\n", r);`;
  return `#include <stdio.h>\n\n${where}\nint main(void)\n{\n${setupCode(pt).split('\n').map(l => '    ' + l).join('\n')}\n\n${show}\n    printf("a = %d, i = %d, c = %d, arr = {%d, %d, %d}, p = %s\\n", a, i, c, arr[0], arr[1], arr[2], where(p, &a, &i, &c, arr));\n    return 0;\n}\n`;
}

/** The second line programFor prints, from the model's memory. */
export const memLine = (m: Mem) => `a = ${m.a}, i = ${m.i}, c = ${m.c}, arr = {${m.arr.join(', ')}}, p = ${ptrText(m.p)}`;
