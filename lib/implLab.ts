/* Build-it-yourself lab model: hand-written versions of common library functions, executed one step at a time.
 *
 * Each preset is a small C function (shown to the learner) and a model that records, for every step, the line being
 * executed, the bytes of every buffer, where each pointer or index points, and the local variables.
 * An access outside a buffer is NOT simulated: the model stops before it and explains why (it would be undefined
 * behaviour in C). tests/unit/implLab.test.cjs runs the same inputs through the real standard functions with gcc and
 * requires the same results (return values and final buffer contents). */

/** One byte (or one int, for int arrays); null = indeterminate (never given a value). */
export type Cell = number | null;

export type BufView = {
  id: string;
  /** shown above the cells, e.g. `char dst[8]` */
  label: string;
  kind: 'char' | 'int';
  cells: Cell[];
  /** indices written by this step */
  changed: number[];
  /** indices read (compared) by this step */
  read: number[];
  /** binary search: the part still being searched, [lo, hi) */
  window?: [number, number];
};

/** A pointer or index drawn under a buffer. `at` may equal cells.length (one past the end). */
export type Arrow = { name: string; buf: string; at: number };

export type Step = {
  /** index into the preset's code lines */
  line: number;
  text: string;
  bufs: BufView[];
  arrows: Arrow[];
  vars: [string, string][];
  /** set when the model stopped before an access outside a buffer */
  flag?: string;
  note?: string;
};

export type Outcome = {
  steps: Step[];
  /** the return value as C would print it (a number, `NULL`, `dst`, `s + 3`…) */
  ret?: string;
  /** numeric return value where meaningful (lengths, comparisons, indexes; -1 for NULL / not found) */
  retNum?: number;
  stopped: boolean;
  /** final contents of the main output buffer (dst, buf, s…) */
  out?: Cell[];
};

export type Params = {
  s: string;      // first string (source, haystack, text…)
  t: string;      // second string (second operand, needle, initial dst contents…)
  cap: number;    // size of the destination array
  n: number;      // byte count
  c: string;      // a single character ('\0' allowed as the two characters \0)
  num: number;    // integer (itoa) or key (bsearch)
  arr: string;    // comma or space separated ints (bsearch)
  srcOff: number; // memmove
  dstOff: number; // memmove
  naive: boolean; // memmove: copy forwards like mem_copy would
};

export type Field = 's' | 't' | 'cap' | 'n' | 'c' | 'num' | 'arr' | 'srcOff' | 'dstOff' | 'naive';

export type Preset = {
  key: string;
  label: string;
  /** the standard function it imitates */
  std: string;
  code: string[];
  fields: { f: Field; label: string }[];
  defaults: Partial<Params>;
  run: (p: Params) => Outcome;
};

export const MAX_TEXT = 20;
export const MAX_CAP = 24;

export const DEFAULTS: Params = { s: 'cat', t: '', cap: 8, n: 3, c: 'a', num: 0, arr: '', srcOff: 0, dstOff: 2, naive: false };

/* ───────── helpers ───────── */

export const codes = (s: string) => [...s].map(c => c.charCodeAt(0) & 0xff);
const strCells = (s: string): Cell[] => [...codes(s), 0];

/** A byte as the learner reads it: a character, `\0`, an escape, or `?` when indeterminate. */
export function showByte(b: Cell): string {
  if (b === null) return '?';
  if (b === 0) return '\\0';
  if (b === 32) return '␣';
  if (b === 10) return '\\n';
  if (b === 9) return '\\t';
  if (b < 32 || b > 126) return '\\x' + b.toString(16).padStart(2, '0');
  return String.fromCharCode(b);
}
const q = (b: Cell) => (b === null ? 'an indeterminate byte' : b === 0 ? "`'\\0'` (0)" : `\`'${showByte(b)}'\` (${b})`);
const lit = (b: Cell) => (b === null ? '?' : b === 0 ? "'\\0'" : `'${showByte(b)}'`);

/** The character typed in a one-character field: `\0` means the null byte. */
export function charOf(c: string): number | null {
  if (c === '\\0') return 0;
  if (c.length === 1) return c.charCodeAt(0) & 0xff;
  return null;
}

export function parseInts(s: string): number[] | null {
  const parts = s.split(/[\s,]+/).filter(Boolean);
  if (parts.length > 16) return null;
  const v = parts.map(Number);
  return v.every(x => Number.isInteger(x) && Math.abs(x) <= 1e6) ? v : null;
}

/** Records steps: every snap copies the buffers, so later writes never change an earlier step. */
class Rec {
  steps: Step[] = [];
  constructor(public bufs: BufView[]) {}
  buf(id: string) { return this.bufs.find(b => b.id === id)!; }
  snap(line: number, text: string, arrows: Arrow[], vars: [string, string][], o: { changed?: Record<string, number[]>; read?: Record<string, number[]>; flag?: string; note?: string; window?: [number, number] } = {}) {
    this.steps.push({
      line, text, arrows, vars, flag: o.flag, note: o.note,
      bufs: this.bufs.map(b => ({ ...b, cells: [...b.cells], changed: o.changed?.[b.id] ?? [], read: o.read?.[b.id] ?? [], window: o.window && b.kind === 'int' ? o.window : undefined })),
    });
  }
}

const overflowMsg = (buf: string, i: number, size: number, fn: string) =>
  `The next write would go to \`${buf}[${i}]\`, but \`${buf}\` has only ${size} byte${size === 1 ? '' : 's'} (indices 0 to ${size - 1}). Writing there is a **buffer overflow**: undefined behaviour that can corrupt other variables. \`${fn}\` is never told the size of the destination, so the caller must make sure it is big enough.`;
const readPastMsg = (buf: string, i: number, size: number) =>
  `The next read would be \`${buf}[${i}]\`, but \`${buf}\` has only ${size} byte${size === 1 ? '' : 's'}. Reading past the end of an array is undefined behaviour, so the lab stops here.`;

/* ───────── strlen ───────── */

const STRLEN: Preset = {
  key: 'strlen', label: 'strlen', std: 'strlen',
  code: [
    'size_t my_strlen(const char *s)',
    '{',
    '    const char *p = s;',
    "    while (*p != '\\0')",
    '        p++;',
    '    return (size_t)(p - s);',
    '}',
  ],
  fields: [{ f: 's', label: 's' }],
  defaults: { s: 'cat' },
  run: ({ s }) => {
    const r = new Rec([{ id: 's', label: `char s[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] }]);
    const cells = r.buf('s').cells;
    r.snap(2, '`p` starts at the first byte of `s`: `p == s`, so `p - s` is 0.', [{ name: 'p', buf: 's', at: 0 }], [['p', 's + 0']]);
    let i = 0;
    for (;;) {
      const b = cells[i];
      if (b === 0) {
        r.snap(3, `\`*p\` is ${q(b)}: the terminator is found and the loop ends. Nothing after it is ever looked at.`, [{ name: 'p', buf: 's', at: i }], [['p', `s + ${i}`]], { read: { s: [i] } });
        break;
      }
      r.snap(3, `\`*p\` is ${q(b)}, not \`'\\0'\`: the loop continues.`, [{ name: 'p', buf: 's', at: i }], [['p', `s + ${i}`]], { read: { s: [i] } });
      i++;
      r.snap(4, `\`p++\` moves the pointer one byte (one \`char\`) to the right.`, [{ name: 'p', buf: 's', at: i }], [['p', `s + ${i}`]]);
    }
    r.snap(5, `\`p - s\` is the number of characters between the start and the terminator: **${i}**. The \`'\\0'\` itself is not counted.`, [{ name: 'p', buf: 's', at: i }], [['p', `s + ${i}`], ['return', String(i)]]);
    return { steps: r.steps, ret: String(i), retNum: i, stopped: false, out: [...cells] };
  },
};

/* ───────── strcpy ───────── */

const STRCPY: Preset = {
  key: 'strcpy', label: 'strcpy', std: 'strcpy',
  code: [
    'char *str_copy(char *dst, const char *src)',
    '{',
    '    char *d = dst;',
    "    while ((*d++ = *src++) != '\\0')",
    '        ;',
    '    return dst;',
    '}',
  ],
  fields: [{ f: 's', label: 'src' }, { f: 'cap', label: 'dst size' }],
  defaults: { s: 'cat', cap: 8 },
  run: ({ s, cap }) => {
    const r = new Rec([
      { id: 'src', label: `char src[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'dst', label: `char dst[${cap}]  (not initialised)`, kind: 'char', cells: Array(cap).fill(null), changed: [], read: [] },
    ]);
    const src = r.buf('src').cells, dst = r.buf('dst').cells;
    const arrows = (i: number): Arrow[] => [{ name: 'src', buf: 'src', at: i }, { name: 'd', buf: 'dst', at: i }];
    r.snap(2, '`d` starts at `dst[0]`; `src` points at the first character to copy. The bytes of `dst` are still indeterminate (`?`).', arrows(0), [['d', 'dst + 0'], ['src', 'src + 0']]);
    for (let i = 0; ; i++) {
      if (i >= cap) {
        r.snap(3, 'Stopped before an out-of-bounds write.', arrows(i), [['d', `dst + ${i}`], ['src', `src + ${i}`]], { flag: overflowMsg('dst', i, cap, 'strcpy'), read: { src: [i] } });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      dst[i] = src[i];
      const end = src[i] === 0;
      r.snap(3, end
        ? `\`*d = *src\` copies the terminator ${q(src[i])} into \`dst[${i}]\`. The value of the assignment is 0, so the loop ends. Both pointers were still incremented.`
        : `\`*d = *src\` copies ${q(src[i])} into \`dst[${i}]\`; then \`d++\` and \`src++\` move both pointers one byte on.`,
        arrows(i + 1), [['d', `dst + ${i + 1}`], ['src', `src + ${i + 1}`], ['copied', `${i + 1} byte${i ? 's' : ''}`]], { changed: { dst: [i] }, read: { src: [i] } });
      if (end) break;
    }
    r.snap(5, `\`dst\` now holds "${s}": ${s.length} characters plus the terminator, ${s.length + 1} of its ${cap} bytes. The bytes after it are still indeterminate. The function returns \`dst\`, the start of the copy.`, [{ name: 'dst', buf: 'dst', at: 0 }], [['return', 'dst']]);
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...dst] };
  },
};

/* ───────── strncpy ───────── */

const STRNCPY: Preset = {
  key: 'strncpy', label: 'strncpy', std: 'strncpy',
  code: [
    'char *str_ncopy(char *dst, const char *src, size_t n)',
    '{',
    '    size_t i = 0;',
    "    for (; i < n && src[i] != '\\0'; i++)",
    '        dst[i] = src[i];',
    '    for (; i < n; i++)',
    "        dst[i] = '\\0';",
    '    return dst;',
    '}',
  ],
  fields: [{ f: 's', label: 'src' }, { f: 'cap', label: 'dst size' }, { f: 'n', label: 'n' }],
  defaults: { s: 'abcdefgh', cap: 6, n: 6 },
  run: ({ s, cap, n }) => {
    const r = new Rec([
      { id: 'src', label: `char src[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'dst', label: `char dst[${cap}]  (not initialised)`, kind: 'char', cells: Array(cap).fill(null), changed: [], read: [] },
    ]);
    const src = r.buf('src').cells, dst = r.buf('dst').cells;
    const ar = (i: number): Arrow[] => [{ name: 'i', buf: 'src', at: i }, { name: 'i', buf: 'dst', at: i }];
    r.snap(2, `\`n\` is ${n}: exactly ${n} byte${n === 1 ? '' : 's'} of \`dst\` will be written, whatever the length of \`src\`.`, ar(0), [['i', '0'], ['n', String(n)]]);
    let i = 0;
    for (; i < n && src[i] !== 0; i++) {
      if (i >= cap) {
        r.snap(4, 'Stopped before an out-of-bounds write.', ar(i), [['i', String(i)], ['n', String(n)]], { flag: overflowMsg('dst', i, cap, 'strncpy') + ` Here \`n\` (${n}) is larger than the array: \`n\` must never exceed the size of \`dst\`.` });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      dst[i] = src[i];
      r.snap(4, `\`i < n\` and \`src[${i}]\` is ${q(src[i])}: copy it to \`dst[${i}]\`.`, ar(i), [['i', String(i)], ['n', String(n)]], { changed: { dst: [i] }, read: { src: [i] } });
    }
    r.snap(3, i >= n
      ? `\`i == n\` (${n}): the copy loop stops${src[i] !== 0 ? ` before reaching the end of \`src\`. **No terminator was copied.**` : '.'}`
      : `\`src[${i}]\` is the terminator: the copy loop stops with \`i = ${i}\`.`, ar(i), [['i', String(i)], ['n', String(n)]], { read: i < src.length ? { src: [i] } : {} });
    for (; i < n; i++) {
      if (i >= cap) {
        r.snap(6, 'Stopped before an out-of-bounds write.', ar(i), [['i', String(i)], ['n', String(n)]], { flag: overflowMsg('dst', i, cap, 'strncpy') + ` The padding loop always fills up to \`n\` bytes, so \`n\` (${n}) larger than the array overflows even for a short source.` });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      dst[i] = 0;
      r.snap(6, `Padding: \`dst[${i}] = '\\0'\`. strncpy always writes exactly \`n\` bytes.`, ar(i), [['i', String(i)], ['n', String(n)]], { changed: { dst: [i] } });
    }
    const terminated = dst.slice(0, Math.min(n, cap)).includes(0);
    r.snap(7, terminated ? `Done: \`dst\` holds a terminated string.` : `Done, but no \`'\\0'\` was written among the first ${n} bytes: \`dst\` is **not a string**. Passing it to \`printf("%s")\` or \`strlen\` would read past the copied bytes. Write \`dst[n - 1] = '\\0'\` yourself, or use \`snprintf\`.`,
      [{ name: 'dst', buf: 'dst', at: 0 }], [['i', String(i)], ['return', 'dst']], { note: terminated ? undefined : "No `'\\0'` was written." });
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...dst] };
  },
};

/* ───────── strcat ───────── */

const STRCAT: Preset = {
  key: 'strcat', label: 'strcat', std: 'strcat',
  code: [
    'char *str_append(char *dst, const char *src)',
    '{',
    '    char *d = dst;',
    "    while (*d != '\\0')",
    '        d++;',
    "    while ((*d++ = *src++) != '\\0')",
    '        ;',
    '    return dst;',
    '}',
  ],
  fields: [{ f: 't', label: 'dst starts as' }, { f: 's', label: 'src' }, { f: 'cap', label: 'dst size' }],
  defaults: { t: 'snow', s: 'ball', cap: 10 },
  run: ({ s, t, cap }) => {
    const init: Cell[] = [...strCells(t), ...Array(Math.max(0, cap - t.length - 1)).fill(0)].slice(0, cap);
    const r = new Rec([
      { id: 'dst', label: `char dst[${cap}] = "${t}"`, kind: 'char', cells: init, changed: [], read: [] },
      { id: 'src', label: `char src[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
    ]);
    const dst = r.buf('dst').cells, src = r.buf('src').cells;
    if (t.length + 1 > cap) {
      r.snap(0, 'Not allowed.', [], [], { flag: `The initial string "${t}" needs ${t.length + 1} bytes (with its terminator), but \`dst\` has only ${cap}. An array initialiser that does not fit is a compile error (or, when exactly the terminator does not fit, leaves \`dst\` without one).` });
      return { steps: r.steps, stopped: true, out: [...dst] };
    }
    r.snap(2, `\`d\` starts at \`dst[0]\`. An initialised array is zero-filled after the string, so the spare bytes hold \`'\\0'\`.`, [{ name: 'd', buf: 'dst', at: 0 }], [['d', 'dst + 0']]);
    let i = 0;
    for (;;) {
      if (dst[i] === 0) { r.snap(3, `\`*d\` is the terminator at index ${i}: the end of the existing text is found.`, [{ name: 'd', buf: 'dst', at: i }], [['d', `dst + ${i}`]], { read: { dst: [i] } }); break; }
      r.snap(3, `\`*d\` is ${q(dst[i])}: keep scanning (this is the same walk as strlen).`, [{ name: 'd', buf: 'dst', at: i }], [['d', `dst + ${i}`]], { read: { dst: [i] } });
      i++;
    }
    for (let j = 0; ; j++, i++) {
      const ar: Arrow[] = [{ name: 'd', buf: 'dst', at: i }, { name: 'src', buf: 'src', at: j }];
      if (i >= cap) {
        r.snap(5, 'Stopped before an out-of-bounds write.', ar, [['d', `dst + ${i}`], ['src', `src + ${j}`]], { flag: overflowMsg('dst', i, cap, 'strcat') + ` "${t}" + "${s}" needs ${t.length + s.length + 1} bytes.`, read: { src: [j] } });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      dst[i] = src[j];
      r.snap(5, src[j] === 0 ? `The terminator is copied to \`dst[${i}]\`: the loop ends.` : `Copy ${q(src[j])} over \`dst[${i}]\`${j === 0 ? ", overwriting the old terminator" : ''}.`,
        [{ name: 'd', buf: 'dst', at: i + 1 }, { name: 'src', buf: 'src', at: j + 1 }], [['d', `dst + ${i + 1}`], ['src', `src + ${j + 1}`]], { changed: { dst: [i] }, read: { src: [j] } });
      if (src[j] === 0) break;
    }
    r.snap(7, `\`dst\` is now "${t}${s}" (${t.length + s.length} characters, ${t.length + s.length + 1} bytes of ${cap}).`, [{ name: 'dst', buf: 'dst', at: 0 }], [['return', 'dst']]);
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...dst] };
  },
};

/* ───────── strcmp ───────── */

const STRCMP: Preset = {
  key: 'strcmp', label: 'strcmp', std: 'strcmp',
  code: [
    'int str_compare(const char *a, const char *b)',
    '{',
    "    while (*a != '\\0' && *a == *b) {",
    '        a++;',
    '        b++;',
    '    }',
    '    return (unsigned char)*a - (unsigned char)*b;',
    '}',
  ],
  fields: [{ f: 's', label: 'a' }, { f: 't', label: 'b' }],
  defaults: { s: 'apple', t: 'apply' },
  run: ({ s, t }) => {
    const r = new Rec([
      { id: 'a', label: `"${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'b', label: `"${t}"`, kind: 'char', cells: strCells(t), changed: [], read: [] },
    ]);
    const a = r.buf('a').cells, b = r.buf('b').cells;
    let i = 0;
    for (;;) {
      const ar: Arrow[] = [{ name: 'a', buf: 'a', at: i }, { name: 'b', buf: 'b', at: i }];
      const v: [string, string][] = [['*a', lit(a[i])], ['*b', lit(b[i])]];
      if (a[i] !== 0 && a[i] === b[i]) {
        r.snap(2, `${q(a[i])} equals ${q(b[i])}: move both pointers on.`, ar, v, { read: { a: [i], b: [i] } });
        i++;
        continue;
      }
      r.snap(2, a[i] === 0 ? `\`*a\` is the terminator: stop.` : `${q(a[i])} differs from ${q(b[i])}: stop.`, ar, v, { read: { a: [i], b: [i] } });
      const d = (a[i] as number) - (b[i] as number);
      r.snap(6, `Return ${a[i]} - ${b[i]} = **${d}**: ${d < 0 ? 'negative, `a` sorts before `b`' : d > 0 ? 'positive, `a` sorts after `b`' : 'zero, the strings are equal'}. The bytes are compared as \`unsigned char\`. Only the sign is promised by the standard; this version returns the difference.`,
        ar, [...v, ['return', String(d)]]);
      return { steps: r.steps, ret: String(d), retNum: d, stopped: false };
    }
  },
};

/* ───────── strchr ───────── */

const STRCHR: Preset = {
  key: 'strchr', label: 'strchr', std: 'strchr',
  code: [
    'char *str_find_char(const char *s, int c)',
    '{',
    '    for (;; s++) {',
    '        if (*s == (char)c)',
    '            return (char *)s;',
    "        if (*s == '\\0')",
    '            return NULL;',
    '    }',
    '}',
  ],
  fields: [{ f: 's', label: 's' }, { f: 'c', label: 'c' }],
  defaults: { s: 'hello', c: 'l' },
  run: ({ s, c }) => {
    const ch = charOf(c) ?? 0;
    const r = new Rec([{ id: 's', label: `"${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] }]);
    const cells = r.buf('s').cells;
    for (let i = 0; ; i++) {
      const ar: Arrow[] = [{ name: 's', buf: 's', at: i }], v: [string, string][] = [['*s', lit(cells[i])], ['c', lit(ch)]];
      if (cells[i] === ch) {
        r.snap(3, `${q(cells[i])} is the character searched for.`, ar, v, { read: { s: [i] } });
        r.snap(4, `Return a pointer to it: \`s + ${i}\`.${ch === 0 ? ' Searching for `\'\\0\'` finds the terminator: that is how the standard strchr behaves too.' : ''}`, ar, [...v, ['return', `s + ${i}`]]);
        return { steps: r.steps, ret: `s + ${i}`, retNum: i, stopped: false };
      }
      r.snap(3, `${q(cells[i])} is not ${q(ch)}.`, ar, v, { read: { s: [i] } });
      if (cells[i] === 0) {
        r.snap(6, 'The terminator was reached without a match: return `NULL`. A caller must check for `NULL` before using the result.', ar, [...v, ['return', 'NULL']]);
        return { steps: r.steps, ret: 'NULL', retNum: -1, stopped: false };
      }
    }
  },
};

/* ───────── strstr ───────── */

const STRSTR: Preset = {
  key: 'strstr', label: 'strstr', std: 'strstr',
  code: [
    'char *str_find(const char *hay, const char *needle)',
    '{',
    "    if (*needle == '\\0')",
    '        return (char *)hay;',
    "    for (; *hay != '\\0'; hay++) {",
    '        size_t i = 0;',
    "        while (needle[i] != '\\0' && hay[i] == needle[i])",
    '            i++;',
    "        if (needle[i] == '\\0')",
    '            return (char *)hay;',
    '    }',
    '    return NULL;',
    '}',
  ],
  fields: [{ f: 's', label: 'hay' }, { f: 't', label: 'needle' }],
  defaults: { s: 'banana', t: 'nan' },
  run: ({ s, t }) => {
    const r = new Rec([
      { id: 'hay', label: `"${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'needle', label: `"${t}"`, kind: 'char', cells: strCells(t), changed: [], read: [] },
    ]);
    const h = r.buf('hay').cells, nd = r.buf('needle').cells;
    if (t.length === 0) {
      r.snap(3, 'An empty needle is found at the very start: return `hay`.', [{ name: 'hay', buf: 'hay', at: 0 }], [['return', 'hay + 0']]);
      return { steps: r.steps, ret: 'hay + 0', retNum: 0, stopped: false };
    }
    for (let k = 0; h[k] !== 0; k++) {
      let i = 0;
      while (nd[i] !== 0 && h[k + i] === nd[i]) {
        r.snap(6, `\`hay[${i}]\` ${q(h[k + i])} matches \`needle[${i}]\`.`, [{ name: 'hay', buf: 'hay', at: k }, { name: 'hay+i', buf: 'hay', at: k + i }, { name: 'i', buf: 'needle', at: i }], [['start', String(k)], ['i', String(i)]], { read: { hay: [k + i], needle: [i] } });
        i++;
      }
      if (nd[i] === 0) {
        r.snap(9, `The whole needle matched: return \`hay\`, which now points to index ${k}.`, [{ name: 'hay', buf: 'hay', at: k }, { name: 'i', buf: 'needle', at: i }], [['start', String(k)], ['i', String(i)], ['return', `hay + ${k}`]], { read: { needle: [i] } });
        return { steps: r.steps, ret: `hay + ${k}`, retNum: k, stopped: false };
      }
      r.snap(6, `${q(h[k + i])} does not match ${q(nd[i])}${i ? ` after ${i} matching character${i === 1 ? '' : 's'}` : ''}: try the next start position.`, [{ name: 'hay', buf: 'hay', at: k }, { name: 'hay+i', buf: 'hay', at: k + i }, { name: 'i', buf: 'needle', at: i }], [['start', String(k)], ['i', String(i)]], { read: { hay: [k + i], needle: [i] } });
    }
    r.snap(11, 'Every start position was tried: the needle does not occur, return `NULL`.', [{ name: 'hay', buf: 'hay', at: s.length }], [['return', 'NULL']]);
    return { steps: r.steps, ret: 'NULL', retNum: -1, stopped: false };
  },
};

/* ───────── memcpy ───────── */

const MEMCPY: Preset = {
  key: 'memcpy', label: 'memcpy', std: 'memcpy',
  code: [
    'void *mem_copy(void *dst, const void *src, size_t n)',
    '{',
    '    unsigned char *d = dst;',
    '    const unsigned char *s = src;',
    '    while (n-- > 0)',
    '        *d++ = *s++;',
    '    return dst;',
    '}',
  ],
  fields: [{ f: 's', label: 'src bytes' }, { f: 'cap', label: 'dst size' }, { f: 'n', label: 'n' }],
  defaults: { s: 'abcd', cap: 6, n: 5 },
  run: ({ s, cap, n }) => {
    const r = new Rec([
      { id: 'src', label: `char src[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'dst', label: `char dst[${cap}]  (not initialised)`, kind: 'char', cells: Array(cap).fill(null), changed: [], read: [] },
    ]);
    const src = r.buf('src').cells, dst = r.buf('dst').cells;
    r.snap(3, 'Both pointers are converted to `unsigned char *`, so the copy goes one byte at a time, whatever the real type of the data. A `\'\\0\'` byte is copied like any other: memcpy does not care about strings.', [{ name: 's', buf: 'src', at: 0 }, { name: 'd', buf: 'dst', at: 0 }], [['n', String(n)]]);
    for (let i = 0; i < n; i++) {
      const ar: Arrow[] = [{ name: 's', buf: 'src', at: i }, { name: 'd', buf: 'dst', at: i }], v: [string, string][] = [['n', String(n - i - 1)]];
      if (i >= src.length) {
        r.snap(5, 'Stopped before an out-of-bounds read.', ar, v, { flag: readPastMsg('src', i, src.length) + ` \`n\` (${n}) is larger than the source.` });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      if (i >= cap) {
        r.snap(5, 'Stopped before an out-of-bounds write.', ar, v, { flag: overflowMsg('dst', i, cap, 'memcpy'), read: { src: [i] } });
        return { steps: r.steps, stopped: true, out: [...dst] };
      }
      dst[i] = src[i];
      r.snap(5, `Copy byte ${i}: ${q(src[i])}. \`n\` counts down to ${n - i - 1}.`, [{ name: 's', buf: 'src', at: i + 1 }, { name: 'd', buf: 'dst', at: i + 1 }], v, { changed: { dst: [i] }, read: { src: [i] } });
    }
    r.snap(6, `${n} byte${n === 1 ? '' : 's'} copied${n === 0 ? ': with `n == 0` nothing happens at all' : ''}. Return \`dst\`.`, [{ name: 'dst', buf: 'dst', at: 0 }], [['n', '0'], ['return', 'dst']]);
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...dst] };
  },
};

/* ───────── memmove ───────── */

const MEMMOVE_CODE = [
  'void *mem_move(void *dst, const void *src, size_t n)',
  '{',
  '    unsigned char *d = dst;',
  '    const unsigned char *s = src;',
  '    if (d < s) {',
  '        while (n-- > 0)',
  '            *d++ = *s++;',
  '    } else if (d > s) {',
  '        d += n;',
  '        s += n;',
  '        while (n-- > 0)',
  '            *--d = *--s;',
  '    }',
  '    return dst;',
  '}',
];
const MEMMOVE: Preset = {
  key: 'memmove', label: 'memmove', std: 'memmove',
  code: MEMMOVE_CODE,
  fields: [{ f: 's', label: 'buf starts as' }, { f: 'cap', label: 'buf size' }, { f: 'srcOff', label: 'src = buf +' }, { f: 'dstOff', label: 'dst = buf +' }, { f: 'n', label: 'n' }, { f: 'naive', label: 'copy forwards anyway (like mem_copy)' }],
  defaults: { s: 'abcdef', cap: 10, srcOff: 0, dstOff: 2, n: 4, naive: false },
  run: ({ s, cap, srcOff, dstOff, n, naive }) => {
    const init: Cell[] = [...strCells(s), ...Array(Math.max(0, cap - s.length - 1)).fill(0)].slice(0, cap);
    const r = new Rec([{ id: 'buf', label: `char buf[${cap}] = "${s}"`, kind: 'char', cells: [...init], changed: [], read: [] }]);
    const buf = r.buf('buf').cells;
    if (s.length + 1 > cap) {
      r.snap(0, 'Not allowed.', [], [], { flag: `"${s}" needs ${s.length + 1} bytes but \`buf\` has ${cap}. Make the buffer larger.` });
      return { steps: r.steps, stopped: true, out: [...buf] };
    }
    const ar = (sv: number, dv: number): Arrow[] => [{ name: 's', buf: 'buf', at: sv }, { name: 'd', buf: 'buf', at: dv }];
    const overlap = srcOff < dstOff + n && dstOff < srcOff + n && n > 0;
    if (srcOff + n > cap || dstOff + n > cap) {
      const which = srcOff + n > cap ? 'source' : 'destination';
      r.snap(3, 'Stopped.', ar(srcOff, dstOff), [['n', String(n)]], { flag: `The ${which} range \`buf + ${which === 'source' ? srcOff : dstOff}\` to \`buf + ${(which === 'source' ? srcOff : dstOff) + n - 1}\` goes past the end of \`buf\` (${cap} bytes). Accessing it is undefined behaviour.` });
      return { steps: r.steps, stopped: true, out: [...buf] };
    }
    r.snap(3, `\`s\` points to \`buf[${srcOff}]\` and \`d\` to \`buf[${dstOff}]\`: ${overlap ? `the ranges **overlap** (bytes ${Math.max(srcOff, dstOff)} to ${Math.min(srcOff, dstOff) + n - 1} belong to both).` : 'the ranges do not overlap.'}`, ar(srcOff, dstOff), [['n', String(n)]]);
    let note: string | undefined;
    if (dstOff < srcOff || naive) {
      if (naive && dstOff > srcOff) note = 'This is the forward loop of `mem_copy`, used where `mem_move` would copy backwards.';
      for (let i = 0; i < n; i++) {
        const from = srcOff + i, to = dstOff + i;
        buf[to] = buf[from];
        r.snap(6, `Forwards: copy \`buf[${from}]\` ${q(buf[from])} to \`buf[${to}]\`.${naive && overlap && dstOff > srcOff && from >= dstOff ? ' This byte was already **overwritten** by an earlier step: the original value is lost.' : ''}`, ar(from + 1, to + 1), [['n', String(n - i - 1)]], { changed: { buf: [to] }, read: { buf: [from] } });
      }
    } else if (dstOff > srcOff) {
      r.snap(9, `\`d > s\`: copying forwards would overwrite source bytes before they are read, so both pointers jump to the end of their ranges and the copy runs **backwards**.`, ar(srcOff + n, dstOff + n), [['n', String(n)]]);
      for (let i = n - 1; i >= 0; i--) {
        const from = srcOff + i, to = dstOff + i;
        buf[to] = buf[from];
        r.snap(11, `Backwards: \`*--d = *--s\` copies \`buf[${from}]\` ${q(buf[from])} to \`buf[${to}]\`.`, ar(from, to), [['n', String(i)]], { changed: { buf: [to] }, read: { buf: [from] } });
      }
    } else {
      r.snap(4, '`d == s`: the bytes are already where they should be, nothing is copied.', ar(srcOff, dstOff), [['n', String(n)]]);
    }
    const expect = [...init];
    for (let i = 0; i < n; i++) expect[dstOff + i] = init[srcOff + i];
    const wrong = buf.some((b, i) => b !== expect[i]);
    r.snap(13, wrong
      ? 'Finished, but the result is **wrong**: bytes of the source were overwritten before they were copied. That is why the standard `memcpy` must never be given overlapping ranges (it is undefined behaviour), and `memmove` exists.'
      : `Finished: the ${n} bytes that started at \`buf[${srcOff}]\` are now at \`buf[${dstOff}]\`, exactly as if they had been copied through a temporary buffer.`,
      [{ name: 'dst', buf: 'buf', at: dstOff }], [['return', 'dst']], { note: note });
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...buf] };
  },
};

/* ───────── memset ───────── */

const MEMSET: Preset = {
  key: 'memset', label: 'memset', std: 'memset',
  code: [
    'void *mem_fill(void *dst, int c, size_t n)',
    '{',
    '    unsigned char *d = dst;',
    '    while (n-- > 0)',
    '        *d++ = (unsigned char)c;',
    '    return dst;',
    '}',
  ],
  fields: [{ f: 's', label: 'buf starts as' }, { f: 'cap', label: 'buf size' }, { f: 'c', label: 'c' }, { f: 'n', label: 'n' }],
  defaults: { s: 'hello', cap: 8, c: '*', n: 3 },
  run: ({ s, cap, c, n }) => {
    const ch = charOf(c) ?? 0;
    const init: Cell[] = [...strCells(s), ...Array(Math.max(0, cap - s.length - 1)).fill(0)].slice(0, cap);
    const r = new Rec([{ id: 'buf', label: `char buf[${cap}] = "${s}"`, kind: 'char', cells: init, changed: [], read: [] }]);
    const buf = r.buf('buf').cells;
    if (s.length + 1 > cap) {
      r.snap(0, 'Not allowed.', [], [], { flag: `"${s}" needs ${s.length + 1} bytes but \`buf\` has ${cap}.` });
      return { steps: r.steps, stopped: true, out: [...buf] };
    }
    r.snap(2, `\`c\` is ${q(ch)}; it is converted to \`unsigned char\`, so only its low 8 bits are stored in each byte.`, [{ name: 'd', buf: 'buf', at: 0 }], [['n', String(n)], ['c', String(ch)]]);
    for (let i = 0; i < n; i++) {
      if (i >= cap) {
        r.snap(4, 'Stopped before an out-of-bounds write.', [{ name: 'd', buf: 'buf', at: i }], [['n', String(n - i)]], { flag: overflowMsg('buf', i, cap, 'memset') });
        return { steps: r.steps, stopped: true, out: [...buf] };
      }
      buf[i] = ch;
      r.snap(4, `\`buf[${i}]\` = ${q(ch)}.`, [{ name: 'd', buf: 'buf', at: i + 1 }], [['n', String(n - i - 1)], ['c', String(ch)]], { changed: { buf: [i] } });
    }
    r.snap(5, `${n} byte${n === 1 ? '' : 's'} set. Note that memset works on **bytes**: \`memset(a, 1, sizeof a)\` on an \`int\` array gives 16843009 (0x01010101) in each element, not 1.`, [{ name: 'dst', buf: 'buf', at: 0 }], [['return', 'dst']]);
    return { steps: r.steps, ret: 'dst', stopped: false, out: [...buf] };
  },
};

/* ───────── memcmp ───────── */

const MEMCMP: Preset = {
  key: 'memcmp', label: 'memcmp', std: 'memcmp',
  code: [
    'int mem_compare(const void *a, const void *b, size_t n)',
    '{',
    '    const unsigned char *p = a, *q = b;',
    '    for (size_t i = 0; i < n; i++)',
    '        if (p[i] != q[i])',
    '            return p[i] - q[i];',
    '    return 0;',
    '}',
  ],
  fields: [{ f: 's', label: 'a' }, { f: 't', label: 'b' }, { f: 'n', label: 'n' }],
  defaults: { s: 'abc', t: 'abd', n: 3 },
  run: ({ s, t, n }) => {
    const r = new Rec([
      { id: 'a', label: `char a[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'b', label: `char b[${t.length + 1}] = "${t}"`, kind: 'char', cells: strCells(t), changed: [], read: [] },
    ]);
    const a = r.buf('a').cells, b = r.buf('b').cells;
    if (n > a.length || n > b.length) {
      const which = n > a.length ? 'a' : 'b', size = which === 'a' ? a.length : b.length;
      r.snap(3, 'Not allowed.', [], [['n', String(n)]], { flag: `\`${which}\` has only ${size} byte${size === 1 ? '' : 's'}, but \`n\` is ${n}. Both objects must be at least \`n\` bytes long: the standard memcmp may read all \`n\` bytes (real implementations compare whole words at a time), so this is undefined behaviour even if a difference appears earlier. Unlike strcmp, memcmp does not stop at \`'\\0'\`.` });
      return { steps: r.steps, stopped: true };
    }
    for (let i = 0; i < n; i++) {
      const ar: Arrow[] = [{ name: 'i', buf: 'a', at: i }, { name: 'i', buf: 'b', at: i }];
      if (a[i] !== b[i]) {
        const d = (a[i] as number) - (b[i] as number);
        r.snap(5, `Byte ${i} differs: ${q(a[i])} vs ${q(b[i])}. Return ${a[i]} - ${b[i]} = **${d}**.`, ar, [['i', String(i)], ['return', String(d)]], { read: { a: [i], b: [i] } });
        return { steps: r.steps, ret: String(d), retNum: d, stopped: false };
      }
      r.snap(4, `Byte ${i}: ${q(a[i])} equals ${q(b[i])}${a[i] === 0 ? ' (memcmp keeps going past a `\'\\0\'`)' : ''}.`, ar, [['i', String(i)]], { read: { a: [i], b: [i] } });
    }
    r.snap(6, `All ${n} bytes are equal: return 0.${n === 0 ? ' With `n == 0` nothing is compared.' : ''}`, [], [['i', String(n)], ['return', '0']]);
    return { steps: r.steps, ret: '0', retNum: 0, stopped: false };
  },
};

/* ───────── atoi ───────── */

const isSpace = (b: Cell) => b === 32 || (b !== null && b >= 9 && b <= 13);
export const INT_MIN = -2147483648, INT_MAX = 2147483647;

const ATOI: Preset = {
  key: 'atoi', label: 'atoi', std: 'atoi',
  code: [
    'int str_to_int(const char *s)',
    '{',
    '    int neg = 0, value = 0;            /* value is built as a negative number */',
    '    while (isspace((unsigned char)*s))',
    '        s++;',
    "    if (*s == '-' || *s == '+')",
    "        neg = (*s++ == '-');",
    "    while (*s >= '0' && *s <= '9') {",
    "        int digit = *s - '0';",
    '        if (value < (INT_MIN + digit) / 10)',
    '            return neg ? INT_MIN : INT_MAX;   /* clamp instead of overflowing */',
    '        value = value * 10 - digit;',
    '        s++;',
    '    }',
    '    if (!neg && value == INT_MIN)',
    '        return INT_MAX;',
    '    return neg ? value : -value;',
    '}',
  ],
  fields: [{ f: 's', label: 's' }],
  defaults: { s: '  -42abc' },
  run: ({ s }) => {
    const r = new Rec([{ id: 's', label: `"${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] }]);
    const c = r.buf('s').cells;
    let i = 0, neg = 0, value = 0;
    const V = (): [string, string][] => [['neg', String(neg)], ['value', String(value)]];
    const P = (): Arrow[] => [{ name: 's', buf: 's', at: i }];
    while (isSpace(c[i])) { r.snap(3, `${q(c[i])} is white space: skip it.`, P(), V(), { read: { s: [i] } }); i++; }
    if (c[i] === 45 || c[i] === 43) {
      neg = c[i] === 45 ? 1 : 0;
      r.snap(6, `A sign ${q(c[i])}: \`neg\` = ${neg}, and \`s\` moves past it.`, [{ name: 's', buf: 's', at: i + 1 }], V(), { read: { s: [i] } });
      i++;
    }
    while (c[i] !== null && (c[i] as number) >= 48 && (c[i] as number) <= 57) {
      const digit = (c[i] as number) - 48;
      if (value < Math.trunc((INT_MIN + digit) / 10)) {
        const ret = neg ? INT_MIN : INT_MAX;
        r.snap(10, `\`value * 10 - ${digit}\` would be below INT_MIN: the number does not fit in an \`int\`. This version clamps (like \`strtol\` does) and returns ${ret}. The standard **atoi has undefined behaviour here**: use [[fn:strtol-strtod|strtol]] when the input may be out of range.`, P(), [...V(), ['digit', String(digit)], ['return', String(ret)]], { read: { s: [i] } });
        return { steps: r.steps, ret: String(ret), retNum: ret, stopped: false };
      }
      const old = value;
      value = value * 10 - digit;
      r.snap(11, `Digit ${q(c[i])} is ${digit}: value = ${old} × 10 − ${digit} = ${value}. Building a negative number lets INT_MIN (−2147483648) be read without overflow.`, [{ name: 's', buf: 's', at: i + 1 }], [...V(), ['digit', String(digit)]], { read: { s: [i] } });
      i++;
    }
    r.snap(7, `${q(c[i])} is not a digit: the conversion stops here. Anything after it is ignored.`, P(), V(), { read: { s: [i] } });
    let ret: number;
    if (!neg && value === INT_MIN) { ret = INT_MAX; r.snap(15, '2147483648 does not fit in an `int`: clamp to INT_MAX.', P(), [...V(), ['return', String(ret)]]); }
    else { ret = neg ? value : 0 - value; r.snap(16, `Return ${neg ? '`value`' : '`-value`'} = **${ret}**.${i === 0 || (codes(s).slice(0, i).every(b => isSpace(b) || b === 43 || b === 45)) ? ' No digits were found, so the result is 0, the same as for the text "0": atoi cannot report the error.' : ''}`, P(), [...V(), ['return', String(ret)]]); }
    return { steps: r.steps, ret: String(ret), retNum: ret, stopped: false };
  },
};

/* ───────── itoa ───────── */

const ITOA: Preset = {
  key: 'itoa', label: 'int to string', std: 'snprintf %d',
  code: [
    'char *int_to_str(int value, char *buf)',
    '{',
    '    char tmp[12];',
    '    int i = 0;',
    '    unsigned int u = value < 0 ? 0u - (unsigned int)value : (unsigned int)value;',
    '    do {',
    "        tmp[i++] = (char)('0' + u % 10);",
    '        u /= 10;',
    '    } while (u > 0);',
    '    if (value < 0)',
    "        tmp[i++] = '-';",
    '    int j = 0;',
    '    while (i > 0)',
    '        buf[j++] = tmp[--i];',
    "    buf[j] = '\\0';",
    '    return buf;',
    '}',
  ],
  fields: [{ f: 'num', label: 'value' }, { f: 'cap', label: 'buf size' }],
  defaults: { num: -407, cap: 8 },
  run: ({ num, cap }) => {
    const value = Math.max(INT_MIN, Math.min(INT_MAX, Math.trunc(num)));
    const r = new Rec([
      { id: 'tmp', label: 'char tmp[12]  (digits, last one first)', kind: 'char', cells: Array(12).fill(null), changed: [], read: [] },
      { id: 'buf', label: `char buf[${cap}]  (not initialised)`, kind: 'char', cells: Array(cap).fill(null), changed: [], read: [] },
    ]);
    const tmp = r.buf('tmp').cells, buf = r.buf('buf').cells;
    let u = value < 0 ? -value : value, i = 0;
    r.snap(4, `\`u\` is the magnitude ${u}, computed in \`unsigned int\`. Writing \`-value\` instead would overflow for INT_MIN (−2147483648), whose positive value does not fit in an \`int\`.`, [], [['value', String(value)], ['u', String(u)], ['i', '0']]);
    do {
      tmp[i] = 48 + (u % 10);
      const d = u % 10;
      u = Math.floor(u / 10);
      i++;
      r.snap(6, `\`u % 10\` is ${d}: store ${q(tmp[i - 1])} in \`tmp[${i - 1}]\`, then \`u /= 10\` leaves ${u}. Digits come out from the right-hand end.`, [{ name: 'i', buf: 'tmp', at: i }], [['u', String(u)], ['i', String(i)]], { changed: { tmp: [i - 1] } });
    } while (u > 0);
    if (value < 0) { tmp[i++] = 45; r.snap(10, "Negative: append `'-'`; it will come out first.", [{ name: 'i', buf: 'tmp', at: i }], [['u', '0'], ['i', String(i)]], { changed: { tmp: [i - 1] } }); }
    let j = 0;
    while (i > 0) {
      if (j >= cap) {
        r.snap(13, 'Stopped before an out-of-bounds write.', [{ name: 'i', buf: 'tmp', at: i }, { name: 'j', buf: 'buf', at: j }], [['i', String(i)], ['j', String(j)]], { flag: overflowMsg('buf', j, cap, 'int_to_str') + ' An `int` can need up to 12 bytes: 10 digits, a sign and the terminator.' });
        return { steps: r.steps, stopped: true, out: [...buf] };
      }
      i--;
      buf[j] = tmp[i];
      r.snap(13, `Copy \`tmp[${i}]\` ${q(tmp[i])} to \`buf[${j}]\`: reading \`tmp\` backwards puts the digits in the right order.`, [{ name: 'i', buf: 'tmp', at: i }, { name: 'j', buf: 'buf', at: j + 1 }], [['i', String(i)], ['j', String(j + 1)]], { changed: { buf: [j] }, read: { tmp: [i] } });
      j++;
    }
    if (j >= cap) {
      r.snap(14, 'Stopped before an out-of-bounds write.', [{ name: 'j', buf: 'buf', at: j }], [['j', String(j)]], { flag: overflowMsg('buf', j, cap, 'int_to_str') + ' There is no room left for the terminator.' });
      return { steps: r.steps, stopped: true, out: [...buf] };
    }
    buf[j] = 0;
    r.snap(14, `Terminate the string: \`buf\` now holds "${value}".`, [{ name: 'j', buf: 'buf', at: j }], [['j', String(j)], ['return', 'buf']], { changed: { buf: [j] } });
    return { steps: r.steps, ret: 'buf', stopped: false, out: [...buf] };
  },
};

/* ───────── reverse ───────── */

const REVERSE: Preset = {
  key: 'reverse', label: 'reverse', std: '(none)',
  code: [
    'void str_reverse(char *s)',
    '{',
    '    size_t i = 0, j = strlen(s);',
    '    if (j == 0)',
    '        return;',
    '    j--;',
    '    while (i < j) {',
    '        char t = s[i];',
    '        s[i] = s[j];',
    '        s[j] = t;',
    '        i++;',
    '        j--;',
    '    }',
    '}',
  ],
  fields: [{ f: 's', label: 's' }],
  defaults: { s: 'stressed' },
  run: ({ s }) => {
    const r = new Rec([{ id: 's', label: `char s[${s.length + 1}] = "${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] }]);
    const c = r.buf('s').cells;
    if (s.length === 0) {
      r.snap(4, 'The empty string: nothing to do. Without this check, `j--` on a `size_t` 0 would wrap around to a huge value.', [], [['i', '0'], ['j', '0']]);
      return { steps: r.steps, stopped: false, out: [...c] };
    }
    let i = 0, j = s.length - 1;
    r.snap(5, `\`i\` starts at the first character and \`j\` at the last one (index ${j}, just before the terminator).`, [{ name: 'i', buf: 's', at: i }, { name: 'j', buf: 's', at: j }], [['i', String(i)], ['j', String(j)]]);
    while (i < j) {
      const t = c[i];
      c[i] = c[j]; c[j] = t;
      r.snap(9, `Swap \`s[${i}]\` and \`s[${j}]\` through \`t\` (${lit(t)}).`, [{ name: 'i', buf: 's', at: i }, { name: 'j', buf: 's', at: j }], [['i', String(i)], ['j', String(j)], ['t', lit(t)]], { changed: { s: [i, j] } });
      i++; j--;
    }
    r.snap(6, `\`i\` (${i}) is no longer less than \`j\` (${j}): the pointers met in the middle${s.length % 2 ? '; the middle character stays where it is' : ''}. The terminator was never moved.`, [{ name: 'i', buf: 's', at: i }, { name: 'j', buf: 's', at: j }], [['i', String(i)], ['j', String(j)]]);
    return { steps: r.steps, stopped: false, out: [...c] };
  },
};

/* ───────── binary search ───────── */

const BSEARCH: Preset = {
  key: 'bsearch', label: 'binary search', std: 'bsearch',
  code: [
    'int find_index(const int *a, size_t n, int key)',
    '{',
    '    size_t lo = 0, hi = n;          /* search a[lo] .. a[hi - 1] */',
    '    while (lo < hi) {',
    '        size_t mid = lo + (hi - lo) / 2;',
    '        if (a[mid] < key)',
    '            lo = mid + 1;',
    '        else if (a[mid] > key)',
    '            hi = mid;',
    '        else',
    '            return (int)mid;',
    '    }',
    '    return -1;',
    '}',
  ],
  fields: [{ f: 'arr', label: 'sorted ints' }, { f: 'num', label: 'key' }],
  defaults: { arr: '2 5 8 12 16 23 38 56 72 91', num: 23 },
  run: ({ arr, num }) => {
    const a = parseInts(arr) ?? [];
    const n = a.length;
    const r = new Rec([{ id: 'a', label: `int a[${n}]`, kind: 'int', cells: [...a], changed: [], read: [] }]);
    const sorted = a.every((x, i) => i === 0 || a[i - 1] <= x);
    const note = sorted ? undefined : 'The array is **not sorted**: binary search may miss a key that is there. It is not undefined behaviour, but the answer means nothing.';
    let lo = 0, hi = n;
    r.snap(2, `Search all ${n} elements: the window is \`a[0]\` to \`a[${n - 1}]\`.`, [{ name: 'lo', buf: 'a', at: lo }, { name: 'hi', buf: 'a', at: hi }], [['lo', '0'], ['hi', String(n)], ['key', String(num)]], { window: [lo, hi], note });
    let probes = 0;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      probes++;
      const ar: Arrow[] = [{ name: 'lo', buf: 'a', at: lo }, { name: 'mid', buf: 'a', at: mid }, { name: 'hi', buf: 'a', at: hi }];
      const v: [string, string][] = [['lo', String(lo)], ['hi', String(hi)], ['mid', String(mid)], ['a[mid]', String(a[mid])]];
      if (a[mid] < num) {
        r.snap(6, `\`a[${mid}]\` = ${a[mid]} < ${num}: the key can only be to the right, so \`lo = ${mid + 1}\`. Half of the window is dropped.`, ar, v, { read: { a: [mid] }, window: [lo, hi], note });
        lo = mid + 1;
      } else if (a[mid] > num) {
        r.snap(8, `\`a[${mid}]\` = ${a[mid]} > ${num}: the key can only be to the left, so \`hi = ${mid}\`.`, ar, v, { read: { a: [mid] }, window: [lo, hi], note });
        hi = mid;
      } else {
        r.snap(10, `\`a[${mid}]\` equals the key: found at index **${mid}** after ${probes} comparison${probes === 1 ? '' : 's'} (a linear search would have needed ${mid + 1}).`, ar, [...v, ['return', String(mid)]], { read: { a: [mid] }, window: [lo, hi], note });
        return { steps: r.steps, ret: String(mid), retNum: mid, stopped: false };
      }
    }
    r.snap(12, `The window is empty (\`lo == hi == ${lo}\`): ${num} is not in the array. Return -1. ${num} would be inserted at index ${lo}.`, [{ name: 'lo', buf: 'a', at: lo }], [['lo', String(lo)], ['hi', String(hi)], ['return', '-1']], { window: [lo, hi], note });
    return { steps: r.steps, ret: '-1', retNum: -1, stopped: false };
  },
};

/* ───────── character classification ───────── */

export const cls = {
  digit: (c: number) => c >= 48 && c <= 57,
  upper: (c: number) => c >= 65 && c <= 90,
  lower: (c: number) => c >= 97 && c <= 122,
  alpha: (c: number) => cls.upper(c) || cls.lower(c),
  space: (c: number) => c === 32 || (c >= 9 && c <= 13),
  toUpper: (c: number) => (cls.lower(c) ? c - 32 : c),
};

const CLASSIFY: Preset = {
  key: 'classify', label: 'classify', std: '<ctype.h>',
  code: [
    "int is_digit_c(int c) { return c >= '0' && c <= '9'; }",
    "int is_upper_c(int c) { return c >= 'A' && c <= 'Z'; }",
    "int is_lower_c(int c) { return c >= 'a' && c <= 'z'; }",
    'int is_alpha_c(int c) { return is_upper_c(c) || is_lower_c(c); }',
    "int is_space_c(int c) { return c == ' ' || (c >= '\\t' && c <= '\\r'); }",
    "int to_upper_c(int c) { return is_lower_c(c) ? c - 'a' + 'A' : c; }",
    '',
    '/* in main: */',
    "for (size_t i = 0; s[i] != '\\0'; i++) {",
    '    unsigned char c = (unsigned char)s[i];',
    '    digits += is_digit_c(c);',
    '    letters += is_alpha_c(c);',
    '    spaces += is_space_c(c);',
    '    out[i] = (char)to_upper_c(c);',
    '}',
  ],
  fields: [{ f: 's', label: 's' }],
  defaults: { s: 'Room 42b' },
  run: ({ s }) => {
    const r = new Rec([
      { id: 's', label: `"${s}"`, kind: 'char', cells: strCells(s), changed: [], read: [] },
      { id: 'out', label: `char out[${s.length + 1}]`, kind: 'char', cells: Array(s.length + 1).fill(null), changed: [], read: [] },
    ]);
    const c = r.buf('s').cells, out = r.buf('out').cells;
    let d = 0, l = 0, sp = 0;
    for (let i = 0; i < s.length; i++) {
      const x = c[i] as number;
      d += +cls.digit(x); l += +cls.alpha(x); sp += +cls.space(x);
      out[i] = cls.toUpper(x);
      const kinds = [cls.digit(x) && 'a digit', cls.upper(x) && 'an upper-case letter', cls.lower(x) && 'a lower-case letter', cls.space(x) && 'white space'].filter(Boolean);
      r.snap(13, `${q(x)}: code ${x}, ${kinds.length ? kinds.join(', ') : 'none of the classes (punctuation or another symbol)'}. Upper-case form: ${lit(out[i])}${cls.lower(x) ? ` (${x} − 97 + 65 = ${out[i]})` : ''}.`,
        [{ name: 'i', buf: 's', at: i }, { name: 'i', buf: 'out', at: i }],
        [['c', `${lit(x)} (${x})`], ['is_digit_c', String(+cls.digit(x))], ['is_alpha_c', String(+cls.alpha(x))], ['is_space_c', String(+cls.space(x))], ['to_upper_c', lit(out[i])], ['digits', String(d)], ['letters', String(l)], ['spaces', String(sp)]],
        { changed: { out: [i] }, read: { s: [i] } });
    }
    out[s.length] = 0;
    r.snap(8, `End of the string. ${d} digit${d === 1 ? '' : 's'}, ${l} letter${l === 1 ? '' : 's'}, ${sp} space${sp === 1 ? '' : 's'}.`, [{ name: 'i', buf: 's', at: s.length }], [['digits', String(d)], ['letters', String(l)], ['spaces', String(sp)]], { changed: { out: [s.length] } });
    return { steps: r.steps, ret: `${d} ${l} ${sp}`, stopped: false, out: [...out] };
  },
};

export const PRESETS: Preset[] = [STRLEN, STRCPY, STRNCPY, STRCAT, STRCMP, STRCHR, STRSTR, MEMCPY, MEMMOVE, MEMSET, MEMCMP, ATOI, ITOA, REVERSE, BSEARCH, CLASSIFY];

export function findPreset(key: string | undefined): Preset {
  return PRESETS.find(p => p.key === key) ?? STRLEN;
}

/** Why the inputs cannot be run, or null when they are fine. */
export function invalid(p: Preset, v: Params): string | null {
  for (const { f } of p.fields) {
    if ((f === 's' || f === 't') && (v[f].length > MAX_TEXT || /[^\x20-\x7e]/.test(v[f]))) return `Text fields take up to ${MAX_TEXT} printable ASCII characters.`;
    if (f === 'c' && charOf(v.c) === null) return 'Type one character for c (or \\0).';
    if (f === 'arr' && (parseInts(v.arr) === null || parseInts(v.arr)!.length === 0)) return 'Type 1 to 16 whole numbers separated by spaces or commas.';
  }
  return null;
}

/** Runs a preset with its defaults overridden by `v`. */
export function runPreset(key: string, v: Partial<Params> = {}): Outcome {
  const p = findPreset(key);
  return p.run({ ...DEFAULTS, ...p.defaults, ...v });
}
