/* Initializer model for the initialization lesson (C17 6.7.9).
 *
 * A declaration such as `int a[5] = {1, [3] = 7, 8};` or `struct Rect r = {.br.x = 4, 5};` is parsed (no eval) and
 * applied the way the standard describes it: a "current object" moves through the subobjects in order, a designator
 * moves it, a scalar initializer for an aggregate slides into its first scalar (brace elision), a braced list
 * initializes one whole subobject, and every scalar no initializer reaches is
 *   - implicitly zero when the object has an initializer or static storage duration,
 *   - indeterminate when it is an automatic object with no initializer.
 * Errors are classified the way gcc reports them for `-std=c17 -pedantic-errors` (tests/unit/initLab.test.cjs compares
 * the values with real gcc output). Types: int, char, struct Point, struct Rect, struct Student, union Number. */

export type CType =
  | { k: 'int' } | { k: 'char' }
  | { k: 'array'; elem: CType; n: number | null }
  | { k: 'struct' | 'union'; tag: string; members: { name: string; type: CType }[] };

const INT: CType = { k: 'int' }, CHAR: CType = { k: 'char' };
export const POINT: CType = { k: 'struct', tag: 'Point', members: [{ name: 'x', type: INT }, { name: 'y', type: INT }] };
export const RECT: CType = { k: 'struct', tag: 'Rect', members: [{ name: 'tl', type: POINT }, { name: 'br', type: POINT }] };
export const STUDENT: CType = { k: 'struct', tag: 'Student', members: [{ name: 'id', type: INT }, { name: 'marks', type: { k: 'array', elem: INT, n: 3 } }, { name: 'grade', type: CHAR }] };
export const NUMBER: CType = { k: 'union', tag: 'Number', members: [{ name: 'i', type: INT }, { name: 'c', type: CHAR }] };

/** The shapes the lab offers. `n` is the editable size of the first dimension (null = size from the initializer). */
export type Shape = 'int-array' | 'char-array' | 'int-2d' | 'point' | 'rect' | 'student' | 'points' | 'union';
export const SHAPES: { id: Shape; label: string }[] = [
  { id: 'int-array', label: 'int a[N]' }, { id: 'char-array', label: 'char s[N]' }, { id: 'int-2d', label: 'int m[2][3]' },
  { id: 'point', label: 'struct Point p' }, { id: 'rect', label: 'struct Rect r' }, { id: 'student', label: 'struct Student s' },
  { id: 'points', label: 'struct Point pts[3]' }, { id: 'union', label: 'union Number u' },
];
export const TYPE_DEFS: Record<string, string> = {
  Point: 'struct Point { int x; int y; };',
  Rect: 'struct Rect { struct Point tl; struct Point br; };',
  Student: 'struct Student { int id; int marks[3]; char grade; };',
  Number: 'union Number { int i; char c; };',
};

export function shapeType(s: Shape, n: number | null): { type: CType; name: string; defs: string[] } {
  switch (s) {
    case 'int-array': return { type: { k: 'array', elem: INT, n }, name: 'a', defs: [] };
    case 'char-array': return { type: { k: 'array', elem: CHAR, n }, name: 's', defs: [] };
    case 'int-2d': return { type: { k: 'array', elem: { k: 'array', elem: INT, n: 3 }, n: 2 }, name: 'm', defs: [] };
    case 'point': return { type: POINT, name: 'p', defs: ['Point'] };
    case 'rect': return { type: RECT, name: 'r', defs: ['Point', 'Rect'] };
    case 'student': return { type: STUDENT, name: 's', defs: ['Student'] };
    case 'points': return { type: { k: 'array', elem: POINT, n: 3 }, name: 'pts', defs: ['Point'] };
    case 'union': return { type: NUMBER, name: 'u', defs: ['Number'] };
  }
}

/** `int a[5]`, `struct Point pts[3]`, `int m[2][3]`. */
export function declarator(t: CType, name: string): string {
  let dims = '', b = t;
  while (b.k === 'array') { dims += `[${b.n ?? ''}]`; b = b.elem; }
  return `${typeName(b)} ${name}${dims}`;
}
export function typeName(t: CType): string {
  return t.k === 'int' || t.k === 'char' ? t.k : t.k === 'array' ? `${typeName(t.elem)}[${t.n ?? ''}]` : `${t.k} ${t.tag}`;
}

/* ───────── parsing ───────── */

export type Value = { k: 'num'; v: number; src: string } | { k: 'runtime'; src: string } | { k: 'string'; chars: number[]; src: string };
export type Designator = { k: 'index'; i: number; src: string } | { k: 'field'; name: string };
export type Item = { desig: Designator[]; init: Init; src: string };
export type Init = { k: 'scalar'; value: Value } | { k: 'list'; items: Item[]; src: string };

type Tok = { s: string; k: 'num' | 'char' | 'str' | 'id' | 'p' };
class InitError extends Error { constructor(msg: string, public kind: ErrKind) { super(msg); } }
export type ErrKind = 'syntax' | 'constraint';

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    let m: RegExpMatchArray | null;
    const rest = src.slice(i);
    if ((m = rest.match(/^(0[xX][0-9a-fA-F]+|\d+)[uUlL]*/))) { out.push({ s: m[0], k: 'num' }); i += m[0].length; continue; }
    if ((m = rest.match(/^'(\\.|[^'\\])'/))) { out.push({ s: m[0], k: 'char' }); i += m[0].length; continue; }
    if ((m = rest.match(/^"(\\.|[^"\\])*"/))) { out.push({ s: m[0], k: 'str' }); i += m[0].length; continue; }
    if ((m = rest.match(/^[A-Za-z_]\w*/))) { out.push({ s: m[0], k: 'id' }); i += m[0].length; continue; }
    if ('{}[].,=()+-*/%'.includes(c)) { out.push({ s: c, k: 'p' }); i++; continue; }
    throw new InitError(`unexpected character \`${c}\``, 'syntax');
  }
  return out;
}

const ESC: Record<string, number> = { n: 10, t: 9, '0': 0, '\\': 92, "'": 39, '"': 34, r: 13, a: 7, b: 8, f: 12, v: 11 };
function decodeChars(body: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\') {
      const e = body[++i];
      if (!(e in ESC)) throw new InitError(`unsupported escape \`\\${e}\``, 'syntax');
      out.push(ESC[e]);
    } else out.push(body.charCodeAt(i));
  }
  return out;
}

/** Parses an initializer: `{ ... }`, a scalar expression or a string literal. */
export function parseInit(src: string): Init {
  const t = lex(src);
  let i = 0;
  const peek = () => t[i]?.s, eat = (s?: string) => {
    const x = t[i];
    if (!x) throw new InitError(s ? `expected \`${s}\` but the initializer ended` : 'the initializer ended too early', 'syntax');
    if (s && x.s !== s) throw new InitError(`expected \`${s}\`, found \`${x.s}\``, 'syntax');
    i++; return x;
  };
  // constant expression: + - * / % on integer and character constants; an identifier makes it a run-time value
  type E = { v: number | null; src: string };
  const primary = (): E => {
    const x = eat();
    if (x.k === 'num') return { v: parseInt(x.s.replace(/[uUlL]+$/, ''), x.s.startsWith('0x') || x.s.startsWith('0X') ? 16 : x.s.length > 1 && x.s.startsWith('0') ? 8 : 10), src: x.s };
    if (x.k === 'char') return { v: decodeChars(x.s.slice(1, -1))[0], src: x.s };
    if (x.k === 'id') return { v: null, src: x.s };
    if (x.s === '(') { const e = add(); eat(')'); return { v: e.v, src: `(${e.src})` }; }
    if (x.s === '-' || x.s === '+') { const e = primary(); return { v: e.v === null ? null : x.s === '-' ? -e.v : e.v, src: x.s + e.src }; }
    throw new InitError(`expected a value, found \`${x.s}\``, 'syntax');
  };
  const mul = (): E => {
    let a = primary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = eat().s, b = primary();
      if (b.v === 0 && op !== '*') throw new InitError('division by zero in a constant expression', 'constraint');
      a = { v: a.v === null || b.v === null ? null : op === '*' ? a.v * b.v : op === '/' ? Math.trunc(a.v / b.v) : a.v % b.v, src: `${a.src} ${op} ${b.src}` };
    }
    return a;
  };
  const add = (): E => {
    let a = mul();
    while (peek() === '+' || peek() === '-') {
      const op = eat().s, b = mul();
      a = { v: a.v === null || b.v === null ? null : op === '+' ? a.v + b.v : a.v - b.v, src: `${a.src} ${op} ${b.src}` };
    }
    return a;
  };
  const scalar = (): Init => {
    if (t[i]?.k === 'str') { const x = eat(); return { k: 'scalar', value: { k: 'string', chars: decodeChars(x.s.slice(1, -1)), src: x.s } }; }
    const e = add();
    return { k: 'scalar', value: e.v === null ? { k: 'runtime', src: e.src } : { k: 'num', v: e.v, src: e.src } };
  };
  const list = (): Init => {
    const start = i;
    eat('{');
    const items: Item[] = [];
    if (peek() === '}') throw new InitError('empty braces `{}` are not allowed in C17 (they are from C23; gcc accepts them as an extension). Write `{0}`.', 'constraint');
    while (true) {
      const from = i;
      const desig: Designator[] = [];
      while (peek() === '[' || peek() === '.') {
        if (eat().s === '[') {
          const e = add();
          eat(']');
          if (e.v === null) throw new InitError(`array designator \`[${e.src}]\` is not an integer constant expression`, 'constraint');
          desig.push({ k: 'index', i: e.v, src: e.src });
        } else {
          const n = eat();
          if (n.k !== 'id') throw new InitError(`expected a member name after \`.\`, found \`${n.s}\``, 'syntax');
          desig.push({ k: 'field', name: n.s });
        }
      }
      if (desig.length) eat('=');
      const init = peek() === '{' ? list() : scalar();
      items.push({ desig, init, src: t.slice(from, i).map(x => x.s).join(' ') });
      if (peek() === ',') { eat(','); if (peek() === '}') break; continue; }
      break;
    }
    eat('}');
    return { k: 'list', items, src: t.slice(start, i).map(x => x.s).join(' ') };
  };
  if (!t.length) throw new InitError('the initializer is empty', 'syntax');
  const r = peek() === '{' ? list() : scalar();
  if (i < t.length) throw new InitError(`unexpected \`${t[i].s}\` after the initializer`, 'syntax');
  return r;
}

/* ───────── applying ───────── */

export type LeafState = 'explicit' | 'zero' | 'indeterminate' | 'inactive';
export type Leaf = { path: string; type: 'int' | 'char'; state: LeafState; value: number | null; runtime?: string; step?: number; overridden?: number };
export type Step = { text: string; leaf?: string; kind: 'move' | 'store' | 'override' | 'note' };
export type Storage = 'automatic' | 'static';
export type Result =
  | { ok: true; leaves: Leaf[]; steps: Step[]; size: number; decl: string; notes: string[]; program: string | null }
  | { ok: false; kind: ErrKind; message: string; steps: Step[]; decl: string };

type Node = { type: CType; path: string; leaf?: Leaf; kids?: Node[]; active?: number };

function build(type: CType, path: string, n?: number): Node {
  if (type.k === 'int' || type.k === 'char') return { type, path, leaf: { path, type: type.k, state: 'indeterminate', value: null } };
  if (type.k === 'array') return { type, path, kids: Array.from({ length: n ?? type.n ?? 0 }, (_, i) => build(type.elem, `${path}[${i}]`)) };
  return { type, path, kids: type.members.map(m => build(m.type, `${path}.${m.name}`)), active: type.k === 'union' ? -1 : undefined };
}
const allLeaves = (n: Node): { leaf: Leaf; inactive: boolean }[] => n.leaf ? [{ leaf: n.leaf, inactive: false }]
  : n.kids!.flatMap((k, i) => allLeaves(k).map(x => ({ leaf: x.leaf, inactive: x.inactive || (n.type.k === 'union' && Math.max(0, n.active ?? 0) !== i) })));
const isScalar = (t: CType) => t.k === 'int' || t.k === 'char';
const countOf = (n: Node) => n.type.k === 'union' ? 1 : n.kids!.length;

/** Size in bytes on x86-64 (int 4, char 1, struct alignment to 4). */
export function sizeOf(t: CType, n?: number): number {
  if (t.k === 'int') return 4;
  if (t.k === 'char') return 1;
  if (t.k === 'array') return (n ?? t.n ?? 0) * sizeOf(t.elem);
  const al = alignOf(t);
  if (t.k === 'union') return Math.ceil(Math.max(...t.members.map(m => sizeOf(m.type))) / al) * al;
  let off = 0;
  for (const m of t.members) { const a = alignOf(m.type); off = Math.ceil(off / a) * a + sizeOf(m.type); }
  return Math.ceil(off / al) * al;
}
function alignOf(t: CType): number {
  return t.k === 'int' ? 4 : t.k === 'char' ? 1 : t.k === 'array' ? alignOf(t.elem) : Math.max(...t.members.map(m => alignOf(m.type)));
}

/** Largest index an initializer list for an array of unknown size reaches, plus one (C17 6.7.9p22). */
function unknownSize(type: CType & { k: 'array' }, init: Init): number {
  if (init.k === 'scalar') return init.value.k === 'string' && type.elem.k === 'char' ? init.value.chars.length + 1 : 1;
  // simulate with a huge bound, then measure the highest element touched
  let max = -1;
  const probe = build({ ...type, n: 4096 }, '#');
  apply(probe, init, [], () => { /* ignore */ }, (top) => { max = Math.max(max, top); });
  return max + 1;
}

/**
 * Applies a braced list (or scalar) to node `obj`. `say` records a step; `topIdx` reports which top-level element was
 * touched (used to size `int a[] = {...}`). Throws InitError for constraint violations.
 */
function apply(obj: Node, init: Init, steps: Step[], say: (s: Step) => void, topIdx?: (i: number) => void) {
  const store = (leaf: Leaf, v: Value, via: string) => {
    const prev = leaf.state === 'explicit' ? leaf : null;
    if (v.k === 'string') throw new InitError(`a string literal cannot initialize \`${leaf.path}\`, which is a ${leaf.type}`, 'constraint');
    if (prev) { leaf.overridden = (leaf.overridden ?? 0) + 1; }
    leaf.state = 'explicit';
    leaf.value = v.k === 'num' ? (leaf.type === 'char' ? ((v.v % 256) + 256 + 128) % 256 - 128 : v.v | 0) : null;
    leaf.runtime = v.k === 'runtime' ? v.src : undefined;
    leaf.step = steps.length;
    say({ kind: prev ? 'override' : 'store', leaf: leaf.path, text: `\`${leaf.path} = ${v.src}\`${via}${prev ? ': **overrides** the value given earlier (allowed; gcc warns with `-Woverride-init`, part of `-Wextra`)' : ''}${v.k === 'runtime' ? ' (a value computed at run time)' : ''}${v.k === 'num' && leaf.type === 'char' && leaf.value !== v.v ? ` (does not fit in a char: stored as ${leaf.value})` : ''}` });
  };
  const zeroAll = (n: Node) => {   // a braced list initializes its whole subobject: start it from zero
    for (const l of allLeaves(n)) { l.leaf.state = 'zero'; l.leaf.value = 0; l.leaf.runtime = undefined; }
    if (n.type.k === 'union') n.active = -1;
    n.kids?.forEach(zeroAll);
  };
  const initString = (n: Node, v: Value & { k: 'string' }) => {
    zeroAll(n);
    const kids = n.kids!, max = (n.type as { n: number | null }).n === null && n.path === '#' ? Infinity : kids.length;
    if (v.chars.length > max) throw new InitError(`initializer-string for \`${n.path}\` is too long: ${v.chars.length} characters do not fit in ${kids.length} bytes`, 'constraint');
    v.chars.forEach((c, i) => { const l = kids[i].leaf!; l.state = 'explicit'; l.value = c; l.step = steps.length; });
    const term = v.chars.length < kids.length;
    if (term) { const l = kids[v.chars.length].leaf!; l.state = 'explicit'; l.value = 0; l.step = steps.length; }
    topIdx?.(v.chars.length);
    say({ kind: 'store', text: `the string literal ${v.src} copies ${v.chars.length} character${v.chars.length === 1 ? '' : 's'}${term ? ' and its `\\0`' : ''} into \`${n.path}[0]\` onward${!term ? ': **there is no room for the `\\0`**, so the array is not a string (allowed in C when only the terminator is missing)' : ''}` });
  };

  // Initialize node n (aggregate or scalar) from one initializer.
  const initNode = (n: Node, init: Init, via: string) => {
    if (n.leaf) {
      if (init.k === 'scalar') return store(n.leaf, init.value, via);
      // braces around a scalar: allowed with exactly one value
      if (init.items.length !== 1 || init.items[0].desig.length || init.items[0].init.k !== 'scalar') throw new InitError(`excess elements in the braces for the scalar \`${n.path}\``, 'constraint');
      return store(n.leaf, (init.items[0].init as { value: Value }).value, `${via} (braces around a scalar are allowed)`);
    }
    if (init.k === 'scalar') {
      if (init.value.k === 'string' && n.type.k === 'array' && n.type.elem.k === 'char') return initString(n, init.value);
      throw new InitError(`\`${n.path}\` is an aggregate: it needs a braced list, not \`${init.value.src}\``, 'constraint');
    }
    // a string literal in braces initializes a char array too: char s[4] = {"abc"}
    if (n.type.k === 'array' && n.type.elem.k === 'char' && init.items.length === 1 && !init.items[0].desig.length && init.items[0].init.k === 'scalar' && init.items[0].init.value.k === 'string')
      return initString(n, init.items[0].init.value);
    list(n, init.items);
  };

  // A cursor is a path of child indices below `obj`; its length is the current depth.
  const list = (top: Node, items: Item[]) => {
    let cur: number[] | null = [0];
    if (countOf(top) === 0) cur = null;
    const nodeAt = (path: number[]) => path.reduce<Node>((n, i) => n.kids![i], top);
    const advance = (path: number[]): number[] | null => {
      const p = [...path];
      while (p.length) {
        const parent = nodeAt(p.slice(0, -1));
        if (parent.type.k === 'union') { p.pop(); continue; }
        p[p.length - 1]++;
        if (p[p.length - 1] < parent.kids!.length) return p;
        p.pop();
      }
      return null;
    };
    const markActive = (path: number[]) => {   // naming a union member makes it the one that is initialized
      let n = top;
      for (const i of path) {
        if (n.type.k === 'union' && n.active !== i) {
          if (n.active !== -1 && n.active !== undefined) say({ kind: 'note', text: `\`${n.kids![i].path}\` replaces \`${n.kids![n.active].path}\` as the member of \`${n.path}\` that is initialized` });
          n.active = i;
        }
        n = n.kids![i];
      }
    };
    for (const it of items) {
      if (it.desig.length) {
        const path: number[] = [];
        let n = top;
        for (const d of it.desig) {
          if (n.leaf) throw new InitError(`\`${n.path}\` is a ${n.type.k}: it has no ${d.k === 'index' ? 'elements' : 'members'} to designate`, 'constraint');
          if (d.k === 'index') {
            if (n.type.k !== 'array') throw new InitError(`array index designator \`[${d.src}]\` used for \`${n.path}\`, which is not an array`, 'constraint');
            if (d.i < 0) throw new InitError(`array index \`[${d.src}]\` is negative`, 'constraint');
            if (d.i >= n.kids!.length) throw new InitError(`array index \`[${d.src}]\` is outside \`${n.path}\`, which has ${n.kids!.length} element${n.kids!.length === 1 ? '' : 's'} (0 to ${n.kids!.length - 1})`, 'constraint');
            path.push(d.i);
          } else {
            if (n.type.k !== 'struct' && n.type.k !== 'union') throw new InitError(`member designator \`.${d.name}\` used for \`${n.path}\`, which is not a structure or union`, 'constraint');
            const idx = n.type.members.findIndex(m => m.name === d.name);
            if (idx < 0) throw new InitError(`${n.type.k} ${n.type.tag} has no member named \`${d.name}\``, 'constraint');
            path.push(idx);
          }
          n = n.kids![path[path.length - 1]];
        }
        markActive(path);
        if (path.length) topIdx?.(path[0]);
        say({ kind: 'move', leaf: n.path, text: `designator \`${it.desig.map(d => d.k === 'index' ? `[${d.src}]` : `.${d.name}`).join('')}\` moves the current position to \`${n.path}\`` });
        let p = path;
        if (!n.leaf && it.init.k === 'scalar' && !(it.init.value.k === 'string' && n.type.k === 'array' && n.type.elem.k === 'char')) {
          // brace elision: the value goes to the first scalar inside the designated aggregate
          while (!n.leaf) { p = [...p, 0]; n = n.kids![0]; }
          markActive(p);
        }
        if (it.init.k === 'list' && !n.leaf) zeroAll(n);
        initNode(n, it.init, '');
        cur = advance(p);
      } else {
        if (cur === null) {
          throw new InitError(`too many initializers: \`${it.src}\` has no element or member of \`${top.path}\` left to initialize (gcc: "excess elements in ${top.type.k === 'array' ? 'array' : top.type.k} initializer")`, 'constraint');
        }
        let p: number[] = cur;
        let n = nodeAt(p);
        if (it.init.k === 'scalar' && !n.leaf && !(it.init.value.k === 'string' && n.type.k === 'array' && n.type.elem.k === 'char')) {
          while (!n.leaf) { p = [...p, 0]; n = n.kids![0]; }
          say({ kind: 'note', text: `no braces here: the value goes to the first scalar of \`${nodeAt(cur).path}\`, which is \`${n.path}\` (brace elision)` });
        }
        markActive(p);
        topIdx?.(p[0]);
        if (it.init.k === 'list' && !n.leaf) { zeroAll(n); say({ kind: 'note', text: `\`${it.src}\` is a braced list: it initializes all of \`${n.path}\`` }); }
        initNode(n, it.init, it.init.k === 'scalar' ? ' (next position in order)' : '');
        cur = advance(p);
      }
    }
  };
  if (!obj.leaf) zeroAll(obj);
  initNode(obj, init, '');
}

const show = (l: Leaf) => l.type === 'char' && l.value !== null && l.value >= 32 && l.value < 127 ? `'${String.fromCharCode(l.value).replace(/'|\\/g, '\\$&')}' (${l.value})` : String(l.value);
export const leafText = (l: Leaf) => l.state === 'indeterminate' ? '?' : l.state === 'inactive' ? '—' : l.runtime ?? show(l);

/**
 * Applies `init` (null: no initializer) to an object of `shape`. `n` is the size typed for `int a[N]` / `char s[N]`
 * (null for `[]`). Values can be read in C via the generated program when every scalar has a known value.
 */
export function initialize(shape: Shape, n: number | null, init: string | null, storage: Storage): Result {
  const { type, name, defs } = shapeType(shape, n);
  const decl = `${storage === 'static' ? 'static ' : ''}${declarator(type, name)}${init === null ? '' : ` = ${init.trim()}`};`;
  const steps: Step[] = [];
  const say = (s: Step) => steps.push(s);
  try {
    let parsed: Init | null = null;
    if (init !== null) parsed = parseInit(init);
    let size: number | undefined;
    if (type.k === 'array' && type.n === null) {
      if (!parsed) throw new InitError(`\`${name}[]\` has no size and no initializer to count: the array type is incomplete (gcc: "array size missing")`, 'constraint');
      if (parsed.k === 'scalar' && parsed.value.k !== 'string') throw new InitError('an array needs a braced list', 'constraint');
      size = unknownSize(type, parsed);
      say({ kind: 'note', text: `\`${name}[]\` has no size: the initializer reaches element ${size - 1}, so the array gets **${size}** element${size === 1 ? '' : 's'}` });
    } else if (type.k === 'array' && type.n !== null && type.n <= 0) {
      throw new InitError(`an array must have at least one element (\`[${type.n}]\` is a constraint violation)`, 'constraint');
    }
    const root = build(type, name, size);
    if (parsed) {
      apply(root, parsed, steps, say);
    }
    // what the initializer did not reach
    const all = allLeaves(root);
    const rest = all.filter(x => x.leaf.state !== 'explicit' && !x.inactive);
    if (parsed) {
      if (rest.length) say({ kind: 'note', text: `${rest.length} scalar${rest.length === 1 ? '' : 's'} not named by the initializer ${rest.length === 1 ? 'is' : 'are'} **initialized to zero**: an object that has an initializer is never left partly indeterminate` });
    } else if (storage === 'static') {
      for (const x of all) { x.leaf.state = 'zero'; x.leaf.value = 0; }
      if (root.type.k === 'union') root.active = 0;
      say({ kind: 'note', text: 'no initializer, but static storage duration: every scalar is **zero** before `main` starts (for a union: its first member)' });
    } else say({ kind: 'note', text: 'no initializer and automatic storage duration: every scalar is **indeterminate**. Reading one before storing a value is a bug (undefined behaviour in practice)' });
    for (const x of allLeaves(root)) if (x.inactive) x.leaf.state = 'inactive';
    if (root.type.k === 'union' && parsed) {
      const act = Math.max(0, root.active ?? 0);
      say({ kind: 'note', text: `a union holds one member at a time: \`${root.kids![act].path}\` is the member that is initialized; the other members share its bytes and are not given values of their own` });
    }
    if (storage === 'static' && parsed) {
      const rt = allLeaves(root).find(x => x.leaf.runtime);
      if (rt) throw new InitError(`\`${rt.leaf.runtime}\` is not a constant expression: an object with static storage duration is initialized before the program runs, so its initializer may only contain constants (gcc: "initializer element is not constant")`, 'constraint');
    }
    const leaves = allLeaves(root).map(x => x.leaf);
    const notes: string[] = [];
    if (leaves.some(l => l.overridden)) notes.push('A later initializer replaced an earlier one for the same element. C allows it (the last one wins); gcc warns with `-Woverride-init`, which `-Wextra` turns on.');
    const indet = leaves.some(l => l.state === 'indeterminate'), runtime = leaves.some(l => l.runtime);
    const program = indet || runtime ? null : programFor(decl, defs, leaves);
    return { ok: true, leaves, steps, size: sizeOf(type, size), decl, notes, program };
  } catch (e) {
    if (e instanceof InitError) return { ok: false, kind: e.kind, message: e.message, steps, decl };
    throw e;
  }
}

/** A C program that prints every scalar, one per line as `path = value`. */
export function programFor(decl: string, defs: string[], leaves: Leaf[]) {
  const lines = leaves.filter(l => l.state !== 'inactive').map(l => `    printf("${l.path} = %d\\n", ${l.path});`);
  const isStatic = decl.startsWith('static ');
  return `#include <stdio.h>\n\n${defs.map(d => TYPE_DEFS[d] + '\n').join('')}${defs.length ? '\n' : ''}${isStatic ? decl.replace(/^static /, '') + '   /* file scope: static storage */\n\n' : ''}int main(void)\n{\n${isStatic ? '' : `    ${decl}\n`}${lines.join('\n')}\n    return 0;\n}\n`;
}

/* ───────── compound literals ───────── */

export type ClStep = { line: number; text: string; alive: boolean; p: 'none' | 'object' | 'dangling'; values: string };
/** The compound-literal timeline shown by the lab, for a literal at file scope or inside a block. */
export function compoundTimeline(where: 'block' | 'file' | 'loop'): { code: string; steps: ClStep[] } {
  if (where === 'file') return {
    code: `struct Point *p = &(struct Point){10, 20};   /* file scope */

int main(void)
{
    p->x = 99;
    printf("%d %d\\n", p->x, p->y);
    return 0;
}`,
    steps: [
      { line: 1, alive: true, p: 'object', values: '{10, 20}', text: 'At file scope the compound literal has **static storage duration**: the unnamed `struct Point` exists before `main` starts, initialized with constants, and `p` holds its address.' },
      { line: 5, alive: true, p: 'object', values: '{99, 20}', text: 'A compound literal is an **lvalue**: writing through `p` changes the unnamed object (it is not `const` unless its type says so).' },
      { line: 6, alive: true, p: 'object', values: '{99, 20}', text: 'Prints `99 20`. The object lives for the whole run, so `p` never dangles.' },
    ],
  };
  if (where === 'loop') return {
    code: `for (int i = 0; i < 3; i++) {
    struct Point *p = &(struct Point){i, i * i};
    printf("%d %d\\n", p->x, p->y);
}`,
    steps: [
      { line: 2, alive: true, p: 'object', values: '{0, 0}', text: 'Each time the loop body runs, evaluating the compound literal **initializes the object again** with the current values (`i` need not be a constant: this literal is automatic).' },
      { line: 3, alive: true, p: 'object', values: '{0, 0}', text: 'Prints `0 0`.' },
      { line: 4, alive: false, p: 'dangling', values: '—', text: 'The body block ends: the object\'s lifetime ends with it, and `p` itself goes out of scope.' },
      { line: 2, alive: true, p: 'object', values: '{1, 1}', text: 'Second iteration: a new lifetime, new values `{1, 1}`.' },
      { line: 3, alive: true, p: 'object', values: '{1, 1}', text: 'Prints `1 1`; the third iteration prints `2 4`.' },
    ],
  };
  return {
    code: `struct Point *p;
{
    p = &(struct Point){10, 20};   /* inside a block */
    printf("%d\\n", p->x);           /* fine */
}
printf("%d\\n", p->x);               /* UB: the object is gone */`,
    steps: [
      { line: 1, alive: false, p: 'none', values: '—', text: '`p` exists, but it does not point anywhere yet.' },
      { line: 3, alive: true, p: 'object', values: '{10, 20}', text: 'Inside a function the compound literal has **automatic storage duration**, like a local variable without a name: it is created and initialized here, and `p` receives its address.' },
      { line: 4, alive: true, p: 'object', values: '{10, 20}', text: 'Inside the block the object is alive: `p->x` reads 10.' },
      { line: 5, alive: false, p: 'dangling', values: '—', text: 'The closing brace ends the **enclosing block**, and with it the lifetime of the unnamed object. `p` still holds the old address: it is now a **dangling pointer**.' },
      { line: 6, alive: false, p: 'dangling', values: '—', text: 'Reading through `p` is **undefined behaviour**. It may print 10, something else, or crash: no particular output is guaranteed. Keep the literal in the block where it is used, or copy it into a variable that lives long enough.' },
    ],
  };
}
