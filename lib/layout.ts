/* Struct and union layout on x86-64 Linux (System V ABI, LP64), as gcc computes it.
   Every scalar's size is a multiple of its alignment, so the rules are:
   - struct: each member starts at the next multiple of its alignment; the struct's alignment is the largest
     member alignment and sizeof rounds up to a multiple of it (tail padding).
   - union: every member at offset 0; size is the largest member rounded up to the largest alignment.
   - __attribute__((packed)) on the struct/union: every member alignment becomes 1 (no padding, alignof 1).
   An array has its element's alignment and size = element size × element count. */

/** size and alignment in bytes; header = what a declaration needs to #include */
export const LAYOUT_TYPES = {
  'char': { size: 1, align: 1 },
  'signed char': { size: 1, align: 1 },
  'unsigned char': { size: 1, align: 1 },
  '_Bool': { size: 1, align: 1 },
  'short': { size: 2, align: 2 },
  'int': { size: 4, align: 4 },
  'long': { size: 8, align: 8 },
  'long long': { size: 8, align: 8 },
  'float': { size: 4, align: 4 },
  'double': { size: 8, align: 8 },
  'long double': { size: 16, align: 16 },
  'void *': { size: 8, align: 8 },
  'char *': { size: 8, align: 8 },
  'int *': { size: 8, align: 8 },
  'uint8_t': { size: 1, align: 1, header: 'stdint.h' },
  'uint16_t': { size: 2, align: 2, header: 'stdint.h' },
  'int32_t': { size: 4, align: 4, header: 'stdint.h' },
  'uint32_t': { size: 4, align: 4, header: 'stdint.h' },
  'int64_t': { size: 8, align: 8, header: 'stdint.h' },
  'uint64_t': { size: 8, align: 8, header: 'stdint.h' },
  'size_t': { size: 8, align: 8, header: 'stddef.h' },
} as const satisfies Record<string, { size: number; align: number; header?: string }>;

export type LType = keyof typeof LAYOUT_TYPES;
export const LTYPE_NAMES = Object.keys(LAYOUT_TYPES) as LType[];
export type LKind = 'struct' | 'union';
/** dims: array lengths, outermost first (`int m[2][3]` → [2, 3]); empty or missing = not an array */
export type LMember = { name: string; type: LType; dims?: number[] };
export type Placed = LMember & { offset: number; size: number; align: number; elemSize: number; count: number };
export type Gap = { offset: number; size: number; where: 'internal' | 'tail'; after: string };
export type Layout = { kind: LKind; packed: boolean; members: Placed[]; gaps: Gap[]; size: number; align: number; padding: number };

const roundUp = (n: number, a: number) => Math.ceil(n / a) * a;

export function layout(kind: LKind, members: LMember[], packed = false): Layout {
  const placed: Placed[] = [];
  const gaps: Gap[] = [];
  let end = 0, maxAlign = 1, maxSize = 0;
  for (const m of members) {
    const t = LAYOUT_TYPES[m.type];
    const count = (m.dims ?? []).reduce((a, b) => a * b, 1);
    const align = packed ? 1 : t.align, size = t.size * count;
    maxAlign = Math.max(maxAlign, align);
    maxSize = Math.max(maxSize, size);
    if (kind === 'union') { placed.push({ ...m, offset: 0, size, align, elemSize: t.size, count }); continue; }
    const offset = roundUp(end, align);
    if (offset > end) gaps.push({ offset: end, size: offset - end, where: 'internal', after: placed[placed.length - 1].name });
    placed.push({ ...m, offset, size, align, elemSize: t.size, count });
    end = offset + size;
  }
  if (kind === 'union') end = maxSize;
  const size = roundUp(end, maxAlign);
  if (size > end && placed.length) {
    const last = kind === 'union' ? placed.reduce((a, b) => (b.size > a.size ? b : a)) : placed[placed.length - 1];
    gaps.push({ offset: end, size: size - end, where: 'tail', after: last.name });
  }
  return { kind, packed, members: placed, gaps, size, align: maxAlign, padding: gaps.reduce((a, g) => a + g.size, 0) };
}

/** The same members sorted by decreasing alignment (stable). For these types this leaves no internal padding,
    so it is the smallest possible size: only tail padding can remain. */
export function reorderByAlignment(members: LMember[]): LMember[] {
  return members.map((m, i) => ({ m, i }))
    .sort((a, b) => LAYOUT_TYPES[b.m.type].align - LAYOUT_TYPES[a.m.type].align || a.i - b.i)
    .map(x => x.m);
}

/** One member as C source, e.g. `int *p[4];` */
export function memberDecl(m: LMember): string {
  const t = m.type, dims = (m.dims ?? []).map(d => `[${d}]`).join('');
  return t.endsWith('*') ? `${t}${m.name}${dims};` : `${t} ${m.name}${dims};`;
}

/** The complete declaration (with the #includes its types need). */
export function declaration(kind: LKind, tag: string, members: LMember[], packed = false): string {
  const headers = [...new Set(members.map(m => (LAYOUT_TYPES[m.type] as { header?: string }).header).filter(Boolean))].sort();
  const inc = headers.map(h => `#include <${h}>\n`).join('');
  return `${inc}${inc ? '\n' : ''}${kind} ${packed ? '__attribute__((packed)) ' : ''}${tag} {\n${members.map(m => `    ${memberDecl(m)}\n`).join('')}};`;
}

const KEYWORDS = new Set('auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Alignas _Alignof _Atomic _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local'.split(' '));
export const isIdentifier = (s: string) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !KEYWORDS.has(s);

/** "4", "[2][3]", "2 3" or "2x3" → [2, 3]; "" → []; null when not 1 to 64 per dimension. */
export function parseDims(s: string): number[] | null {
  const parts = s.match(/\d+/g) ?? [];
  if (/[^\d\s\[\]x×,]/i.test(s)) return null;
  const dims = parts.map(Number);
  return dims.every(d => d >= 1 && d <= 64) ? dims : null;
}
