/* Declaration visualiser model: parses one C declaration (a supported subset of C17 6.7) without eval, builds
 * its type, and explains it with the right-left rule.
 *
 * Supported: storage classes (typedef extern static auto register _Thread_local), qualifiers (const volatile
 * restrict), the basic arithmetic types, void, _Bool, struct/union/enum tags, any nesting of *, [N], [] and
 * (parameters), parameter lists with named or abstract parameters, (void) and `...`. Not supported: struct bodies,
 * initialisers, several declarators separated by commas, K&R parameter lists, VLA sizes, _Atomic, attributes.
 * Sizes are those of gcc on x86-64 Linux (LP64). tests/unit/declLab.test.cjs checks types and sizes against gcc. */

export type Type =
  | { k: 'base'; name: string; quals: string[]; size: number | null }
  | { k: 'ptr'; to: Type; quals: string[] }
  | { k: 'array'; of: Type; n: number | null }
  | { k: 'func'; ret: Type; params: { name: string | null; type: Type }[]; variadic: boolean; voidList: boolean; unspecified: boolean };

export type Step = { token: string; dir: 'start' | 'right' | 'left'; text: string };

export type Parsed = {
  name: string | null;
  storage: string | null;
  type: Type;
  /** the declaration rebuilt in canonical spacing */
  canonical: string;
  /** the type name: the declaration with the identifier removed (an abstract declarator), as gcc prints it */
  typeName: string;
  english: string;
  steps: Step[];
  /** problems the compiler must report (constraint violations) */
  errors: string[];
  notes: string[];
  parts: { identifier: string; baseType: string; pointerLevels: number; arrayDims: string[]; params: string[] | null; returnType: string | null; qualifiers: string[] };
  /** sizeof on x86-64 Linux, or a reason why there is none */
  size: number | string;
  /** what kind of thing the identifier names */
  entity: 'object' | 'function' | 'type alias';
};

export class DeclError extends Error {}

const STORAGE = ['typedef', 'extern', 'static', 'auto', 'register', '_Thread_local'];
const QUALS = ['const', 'volatile', 'restrict'];
const SPEC_WORDS = ['void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', '_Bool', 'bool', 'struct', 'union', 'enum'];
const ALL_KW = new Set([...STORAGE, ...QUALS, ...SPEC_WORDS, 'inline', '_Noreturn', '_Atomic', '_Alignas', 'sizeof', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'goto', 'typeof']);

type Tok = { t: 'id' | 'num' | 'p'; v: string };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /\w/.test(src[j])) j++; out.push({ t: 'id', v: src.slice(i, j) }); i = j; continue; }
    if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[0-9A-Za-z]/.test(src[j])) j++; out.push({ t: 'num', v: src.slice(i, j) }); i = j; continue; }
    if (src.startsWith('...', i)) { out.push({ t: 'p', v: '...' }); i += 3; continue; }
    if ('*[]();,'.includes(c)) { out.push({ t: 'p', v: c }); i++; continue; }
    if (c === '=') throw new DeclError('Initialisers are not supported here: remove "= …" and enter only the declaration.');
    if (c === '{') throw new DeclError('Structure bodies are not supported here: declare the tag first (struct node;) and use "struct node".');
    throw new DeclError(`Unexpected character "${c}".`);
  }
  return out;
}

const BASE_SIZE: Record<string, number> = {
  'char': 1, 'signed char': 1, 'unsigned char': 1, 'short': 2, 'unsigned short': 2, 'int': 4, 'unsigned int': 4,
  'long': 8, 'unsigned long': 8, 'long long': 8, 'unsigned long long': 8, 'float': 4, 'double': 8, 'long double': 16, '_Bool': 1,
};

/** Normalises a multiset of type specifier words to the canonical type name, or throws. */
function baseName(words: string[], tag: string | null): string {
  if (tag) { if (words.length) throw new DeclError(`"${tag}" cannot be combined with ${words.join(' ')}.`); return tag; }
  const count = (w: string) => words.filter(x => x === w).length;
  const longs = count('long'), set = new Set(words);
  if (!words.length) throw new DeclError('No type: write a type such as int before the declarator. (C99 removed "implicit int".)');
  if (set.size === 1 && words.length === 1 && ['void', 'char', 'float', 'double', '_Bool'].includes(words[0])) return words[0];
  if (words.join(' ') === 'bool') return '_Bool';
  if (count('signed') + count('unsigned') > 1) throw new DeclError('signed and unsigned cannot both be used, or one of them twice.');
  const uns = set.has('unsigned');
  if (set.has('double')) {
    if (words.length === 2 && longs === 1) return 'long double';
    throw new DeclError(`"${words.join(' ')}" is not a type.`);
  }
  if (set.has('char')) {
    if (words.length === 1) return 'char';
    if (words.length === 2 && (uns || set.has('signed'))) return uns ? 'unsigned char' : 'signed char';
    throw new DeclError(`"${words.join(' ')}" is not a type.`);
  }
  for (const w of words) if (!['signed', 'unsigned', 'short', 'long', 'int'].includes(w)) throw new DeclError(`"${words.join(' ')}" is not a type.`);
  if (count('int') > 1 || count('short') > 1 || longs > 2 || (set.has('short') && longs)) throw new DeclError(`"${words.join(' ')}" is not a type.`);
  const core = set.has('short') ? 'short' : longs === 2 ? 'long long' : longs === 1 ? 'long' : 'int';
  return uns ? `unsigned ${core}` : core;
}

class Parser {
  i = 0;
  constructor(public toks: Tok[]) {}
  peek(o = 0) { return this.toks[this.i + o]; }
  is(v: string, o = 0) { const t = this.peek(o); return !!t && t.v === v && (t.t === 'p' || t.t === 'id'); }
  eat(v: string) { if (!this.is(v)) throw new DeclError(`Expected "${v}"${this.peek() ? ` but found "${this.peek()!.v}"` : ' at the end'}.`); this.i++; }

  /** Declaration specifiers: storage class, qualifiers and type specifiers in any order. */
  specifiers(allowStorage: boolean) {
    const words: string[] = [], quals: string[] = [], storage: string[] = [];
    let tag: string | null = null;
    for (;;) {
      const t = this.peek();
      if (!t || t.t !== 'id') break;
      if (STORAGE.includes(t.v)) { if (!allowStorage && t.v !== 'register') throw new DeclError(`"${t.v}" is not allowed in a parameter.`); storage.push(t.v); this.i++; continue; }
      if (QUALS.includes(t.v)) { if (!quals.includes(t.v)) quals.push(t.v); this.i++; continue; }
      if (['struct', 'union', 'enum'].includes(t.v)) {
        const n = this.peek(1);
        if (!n || n.t !== 'id' || ALL_KW.has(n.v)) throw new DeclError(`"${t.v}" must be followed by a tag name, e.g. ${t.v} node.`);
        if (tag) throw new DeclError('Two types in one declaration.');
        tag = `${t.v} ${n.v}`; this.i += 2; continue;
      }
      if (SPEC_WORDS.includes(t.v)) { words.push(t.v); this.i++; continue; }
      if (['_Atomic', 'inline', '_Noreturn', '_Alignas', 'typeof'].includes(t.v)) throw new DeclError(`"${t.v}" is not supported by this visualiser.`);
      break;
    }
    const name = baseName(words, tag);
    const size = tag ? (tag.startsWith('enum') ? 4 : null) : name === 'void' ? null : BASE_SIZE[name];
    return { base: { k: 'base', name, quals, size } as Type, storage };
  }

  /** A declarator: returns the identifier (or null) and a function that wraps the type it is applied to. */
  declarator(abstract: boolean): { name: string | null; wrap: (t: Type) => Type } {
    const ptrQuals: string[][] = [];
    while (this.is('*')) {
      this.i++;
      const q: string[] = [];
      while (this.peek() && this.peek()!.t === 'id' && QUALS.includes(this.peek()!.v)) { if (!q.includes(this.peek()!.v)) q.push(this.peek()!.v); this.i++; }
      ptrQuals.push(q);
    }
    let name: string | null = null;
    let inner: (t: Type) => Type = t => t;
    const t = this.peek();
    // "(" starts a nested declarator unless it starts a parameter list (an abstract function declarator).
    if (this.is('(') && !this.startsParams(1)) {
      this.i++;
      const d = this.declarator(abstract);
      this.eat(')');
      name = d.name; inner = d.wrap;
    } else if (t && t.t === 'id' && !ALL_KW.has(t.v)) {
      name = t.v; this.i++;
    } else if (t && t.t === 'id' && ALL_KW.has(t.v)) {
      throw new DeclError(`"${t.v}" is a keyword and cannot be used as a name.`);
    } else if (!abstract && !(t && (t.v === '[' || t.v === '('))) {
      throw new DeclError(t ? `Expected a name but found "${t.v}".` : 'The declaration has no name.');
    }
    const suffixes: ((t: Type) => Type)[] = [];
    for (;;) {
      if (this.is('[')) {
        this.i++;
        let n: number | null = null;
        if (this.peek() && this.peek()!.t === 'num') {
          const raw = this.peek()!.v;
          if (!/^[0-9]+[uUlL]*$/.test(raw)) throw new DeclError(`"${raw}" is not supported as an array size; use a decimal integer.`);
          n = parseInt(raw, 10); this.i++;
          if (n === 0) throw new DeclError('An array size must be greater than zero (C17 6.7.6.2p1).');
        } else if (this.peek() && this.peek()!.t === 'id') throw new DeclError('Only integer constants are supported as array sizes here (a variable would make a variable length array).');
        this.eat(']');
        suffixes.push(of => ({ k: 'array', of, n }));
      } else if (this.is('(')) {
        this.i++;
        const f = this.params();
        this.eat(')');
        suffixes.push(ret => ({ k: 'func', ret, ...f }));
      } else break;
    }
    const wrap = (base: Type) => {
      let ty = base;
      for (const q of ptrQuals) ty = { k: 'ptr', to: ty, quals: q };
      for (let s = suffixes.length - 1; s >= 0; s--) ty = suffixes[s](ty);
      return inner(ty);
    };
    return { name, wrap };
  }

  startsParams(o: number) {
    const t = this.peek(o);
    if (!t) return false;
    if (t.v === ')') return true;
    if (t.v === '...') return true;
    return t.t === 'id' && (SPEC_WORDS.includes(t.v) || QUALS.includes(t.v) || t.v === 'register');
  }

  params() {
    const params: { name: string | null; type: Type }[] = [];
    let variadic = false, voidList = false, unspecified = false;
    if (this.is(')')) { unspecified = true; return { params, variadic, voidList, unspecified }; }
    if (this.is('void') && this.is(')', 1)) { this.i++; voidList = true; return { params, variadic, voidList, unspecified }; }
    for (;;) {
      if (this.is('...')) {
        if (!params.length) throw new DeclError('"..." needs at least one named parameter before it in C17.');
        this.i++; variadic = true; break;
      }
      const { base } = this.specifiers(false);
      const d = this.declarator(true);
      let ty = d.wrap(base);
      // parameter adjustment (C17 6.7.6.3p7-8): array -> pointer to element, function -> pointer to function
      if (ty.k === 'array') ty = { k: 'ptr', to: ty.of, quals: [] };
      else if (ty.k === 'func') ty = { k: 'ptr', to: ty, quals: [] };
      if (ty.k === 'base' && ty.name === 'void') throw new DeclError('A parameter cannot have type void (only "(void)" alone means "no parameters").');
      params.push({ name: d.name, type: ty });
      if (this.is(',')) { this.i++; continue; }
      break;
    }
    return { params, variadic, voidList, unspecified };
  }
}

const q = (quals: string[]) => (quals.length ? quals.join(' ') + ' ' : '');

/** Writes a type around an inner declarator text: the identifier, or '' for a type name. */
export function typeText(t: Type, inner = '', names = true): string {
  switch (t.k) {
    case 'base': return `${q(t.quals)}${t.name}${inner ? ' ' + inner : ''}`;
    case 'ptr': {
      let s = '*' + (t.quals.length ? ' ' + t.quals.join(' ') + (inner ? ' ' : '') : '') + inner;
      if (t.to.k === 'array' || t.to.k === 'func') s = `(${s})`;
      return typeText(t.to, s, names);
    }
    case 'array': return typeText(t.of, `${inner}[${t.n ?? ''}]`, names);
    case 'func': return typeText(t.ret, `${inner}(${paramText(t, names)})`, names);
  }
}

function paramText(t: Extract<Type, { k: 'func' }>, names = true) {
  if (t.voidList) return 'void';
  const ps = t.params.map(p => typeText(p.type, names ? p.name ?? '' : '', names));
  if (t.variadic) ps.push('...');
  return ps.join(', ');
}

/** "pointer to int" -> "pointers to int" after "array of 5". */
const plural = (s: string) => s.replace(/^((?:const |volatile |restrict )*)(pointer|array|function)\b/, '$1$2s');

/** The English phrase for a type, from the outside in. */
export function phrase(t: Type): string {
  switch (t.k) {
    case 'base': return `${q(t.quals)}${t.name}`;
    case 'ptr': return `${q(t.quals)}pointer to ${phrase(t.to)}`;
    case 'array': return `array of ${t.n ?? 'an unspecified number of'} ${plural(phrase(t.of))}`;
    case 'func': return `function ${t.unspecified ? 'with unspecified parameters' : t.voidList ? 'taking no arguments' : `taking (${t.params.map(p => phrase(p.type)).join(', ')}${t.variadic ? ', ...' : ''})`} returning ${phrase(t.ret)}`;
  }
}

export function sizeOf(t: Type): number | string {
  switch (t.k) {
    case 'base': return t.size ?? (t.name === 'void' ? 'void is an incomplete type: it has no size' : `${t.name} is incomplete here: its size is known only after its definition`);
    case 'ptr': return 8;
    case 'array': {
      if (t.n === null) return 'an array of unknown size is an incomplete type: no sizeof until its size is known';
      const e = sizeOf(t.of);
      return typeof e === 'number' ? e * t.n : e;
    }
    case 'func': return 'a function is not an object: sizeof cannot be applied to it';
  }
}

/** Constraint violations in a type (C17 6.7.6). */
function check(t: Type, errors: string[], top: boolean, storage: string | null) {
  switch (t.k) {
    case 'base':
      if (t.quals.includes('restrict')) errors.push('`restrict` may qualify only a pointer to an object (C17 6.7.3p2).');
      return;
    case 'ptr':
      if (t.quals.includes('restrict') && t.to.k === 'func') errors.push('`restrict` cannot qualify a pointer to a function.');
      check(t.to, errors, false, storage); return;
    case 'array':
      if (t.of.k === 'func') errors.push('An array of functions is not allowed: use an array of **pointers** to functions, `int (*a[5])(int)`.');
      else if (t.of.k === 'base' && t.of.name === 'void') errors.push('An array of `void` is not allowed: `void` has no size.');
      else if (t.of.k === 'array' && t.of.n === null) errors.push('Only the first (leftmost) array size may be omitted.');
      else if (t.of.k === 'base' && t.of.size === null) errors.push(`The element type \`${t.of.name}\` is incomplete, so the array cannot be declared until it is defined.`);
      check(t.of, errors, false, storage); return;
    case 'func':
      if (t.ret.k === 'array') errors.push('A function cannot return an array: return a pointer to its first element, or wrap the array in a struct.');
      if (t.ret.k === 'func') errors.push('A function cannot return a function: return a pointer to a function, `int (*f(void))(int)`.');
      for (const p of t.params) check(p.type, errors, false, storage);
      check(t.ret, errors, false, storage);
      void top;
  }
}

/** The right-left reading: start at the name, go right through [] and (), then left through * and the base type. */
function stepsOf(name: string | null, t: Type): Step[] {
  const steps: Step[] = [{ token: name ?? '(no name)', dir: 'start', text: name ? `Start at the identifier: "${name} is …"` : 'Start where the identifier would be.' }];
  let cur = t;
  for (;;) {
    if (cur.k === 'array') { steps.push({ token: `[${cur.n ?? ''}]`, dir: 'right', text: `Look right: [${cur.n ?? ''}] → "array of ${cur.n ?? 'unspecified number of'} …"` }); cur = cur.of; continue; }
    if (cur.k === 'func') { steps.push({ token: `(${paramText(cur)})`, dir: 'right', text: `Look right: (${paramText(cur)}) → "function ${cur.unspecified ? 'with unspecified parameters' : cur.voidList ? 'taking no arguments' : `taking ${cur.params.map(p => phrase(p.type)).join(', ')}${cur.variadic ? ', and more' : ''}`} returning …"` }); cur = cur.ret; continue; }
    if (cur.k === 'ptr') {
      const next = cur.to;
      steps.push({ token: '*' + (cur.quals.length ? ' ' + cur.quals.join(' ') : ''), dir: 'left', text: `Look left: *${cur.quals.length ? ' ' + cur.quals.join(' ') : ''} → "${q(cur.quals)}pointer to …"${next.k === 'array' || next.k === 'func' ? ' (the parentheses end here: continue to the right outside them)' : ''}` });
      cur = next; continue;
    }
    steps.push({ token: typeText(cur), dir: 'left', text: `Finally the base type on the far left: "${phrase(cur)}".` });
    return steps;
  }
}

export function parse(src: string): Parsed {
  const text = src.trim().replace(/;\s*$/, '');
  if (!text) throw new DeclError('Enter a declaration, for example int *a[5];');
  const toks = lex(text);
  if (toks.some(t => t.v === ';')) throw new DeclError('Enter one declaration only.');
  const p = new Parser(toks);
  const { base, storage } = p.specifiers(true);
  if (storage.length > 1) throw new DeclError(`At most one storage-class specifier is allowed (found ${storage.join(' and ')}), except _Thread_local with static or extern.`);
  const d = p.declarator(false);
  if (p.peek()) throw new DeclError(p.peek()!.v === ',' ? 'Several declarators separated by commas are not supported: enter one at a time.' : `Unexpected "${p.peek()!.v}".`);
  const type = d.wrap(base);
  const sc = storage[0] ?? null;
  const errors: string[] = [], notes: string[] = [];
  check(type, errors, true, sc);
  if (type.k === 'base' && type.name === 'void' && sc !== 'typedef') errors.push('An object cannot have type `void`. Did you mean `void *` or a function?');
  if (type.k === 'func' && sc && !['extern', 'static', 'typedef'].includes(sc)) errors.push(`A function cannot be declared \`${sc}\`: only \`extern\` or \`static\` (or none).`);
  if (type.k === 'func' && type.unspecified) notes.push('Empty parentheses in a declaration mean "parameters not specified" in C17 (an old-style declaration), not "no parameters". Write (void) to say there are none.');
  const entity: Parsed['entity'] = sc === 'typedef' ? 'type alias' : type.k === 'func' ? 'function' : 'object';
  // parts
  let ptrLevels = 0, cur: Type = type;
  const dims: string[] = [];
  let params: string[] | null = null, ret: string | null = null;
  const quals: string[] = [];
  // Walk down the outermost chain to describe the parts the learner sees directly
  for (;;) {
    if (cur.k === 'array') { dims.push(`[${cur.n ?? ''}]`); cur = cur.of; continue; }
    if (cur.k === 'ptr') { ptrLevels++; for (const x of cur.quals) quals.push(`${x} (on pointer level ${ptrLevels})`); cur = cur.to; continue; }
    if (cur.k === 'func') {
      if (params === null) { params = cur.voidList ? [] : cur.params.map(x => typeText(x.type, x.name ?? '')).concat(cur.variadic ? ['...'] : []); ret = typeText(cur.ret); }
      cur = cur.ret; continue;
    }
    for (const x of cur.quals) quals.push(`${x} (on the base type)`);
    break;
  }
  const baseType = typeText(cur);
  const name = d.name;
  const article = /^[aeiou]/.test(phrase(type)) ? 'an' : 'a';
  const english = sc === 'typedef' ? `${name} is another name for the type "${phrase(type)}"` : `${name ?? 'it'} is ${article} ${phrase(type)}`;
  const size = entity === 'function' ? sizeOf(type) : sizeOf(type);
  if (sc === 'extern') notes.push('`extern` without an initialiser only declares: no storage is created here. The definition must be somewhere (often another file).');
  if (sc === 'static') notes.push(type.k === 'func' ? 'A `static` function has internal linkage: other files cannot call it.' : '`static` gives static storage duration; at file scope it also gives internal linkage.');
  if (sc === 'typedef') notes.push(`\`${name}\` is now another name for the type \`${typeText(type)}\`; no object is created.`);
  const canonical = `${sc ? sc + ' ' : ''}${typeText(type, name ?? '')};`;
  return {
    name, storage: sc, type, canonical, typeName: typeText(type, '', false), english, steps: stepsOf(name, type), errors, notes, entity, size,
    parts: { identifier: name ?? '(none)', baseType, pointerLevels: ptrLevels, arrayDims: dims, params, returnType: ret, qualifiers: quals },
  };
}

/** Safe wrapper for the UI. */
export function tryParse(src: string): { ok: true; p: Parsed } | { ok: false; error: string } {
  try { return { ok: true, p: parse(src) }; } catch (e) { if (e instanceof DeclError) return { ok: false, error: e.message }; throw e; }
}

export const DECL_EXAMPLES: string[] = [
  'int a;', 'extern int a;', 'static int a;', 'int *a;', 'int **a;', 'int *a[5];', 'int (*a)[5];', 'int (*a)(int);', 'int *a(void);', 'int (*a[5])(int);',
  'const int *p;', 'int *const p;', 'const int *const p;', 'char *(*f)(void);', 'int a[3][4];', 'void (*signal_fn(int, void (*)(int)))(int);',
  'typedef int (*binop)(int, int);', 'int printf_like(const char *fmt, ...);', 'double (*m)[3][4];', 'char **argv;',
];
