/* Flexible array member model: `struct T { fixed members...; elem data[]; }` on x86-64 Linux (System V ABI, LP64),
   as gcc lays it out.
   - The fixed members are placed like any struct member: each at the next multiple of its alignment.
   - The flexible member `data` starts at the next multiple of its element's alignment after the last fixed member.
   - The struct's alignment is the largest alignment of all members, the flexible one included.
   - sizeof(struct T) is offsetof(T, data) rounded up to that alignment: the flexible member itself adds nothing,
     but its alignment can add tail padding, and that tail padding overlaps the first payload bytes.
   tests/unit/famLab.test.cjs compiles every combination with gcc and compares sizes and offsets. */

export const FAM_TYPES = {
  'char': { size: 1, align: 1 },
  'unsigned char': { size: 1, align: 1 },
  'uint8_t': { size: 1, align: 1, header: 'stdint.h' },
  'uint16_t': { size: 2, align: 2, header: 'stdint.h' },
  'short': { size: 2, align: 2 },
  'int': { size: 4, align: 4 },
  'unsigned int': { size: 4, align: 4 },
  'uint32_t': { size: 4, align: 4, header: 'stdint.h' },
  'float': { size: 4, align: 4 },
  'long': { size: 8, align: 8 },
  'size_t': { size: 8, align: 8, header: 'stddef.h' },
  'double': { size: 8, align: 8 },
  'char *': { size: 8, align: 8 },
} as const satisfies Record<string, { size: number; align: number; header?: string }>;

export type FType = keyof typeof FAM_TYPES;
export const FIXED_TYPES = Object.keys(FAM_TYPES) as FType[];
/** Element types offered for the flexible member. */
export const ELEM_TYPES: FType[] = ['unsigned char', 'char', 'uint16_t', 'int', 'double'];

export type FMember = { name: string; type: FType };
export type FPlaced = FMember & { offset: number; size: number; align: number };
export type FamLayout = {
  fixed: FPlaced[];
  /** padding bytes between fixed members: [offset, size] */
  gaps: { offset: number; size: number }[];
  famOffset: number;
  /** padding between the last fixed member and data (inside sizeof) */
  famGap: number;
  elem: FType; elemSize: number;
  align: number;
  size: number;          // sizeof(struct T)
  tail: number;          // sizeof - offsetof(data): tail padding the payload overlaps
};

const roundUp = (n: number, a: number) => Math.ceil(n / a) * a;

export function famLayout(fixed: FMember[], elem: FType): FamLayout {
  const placed: FPlaced[] = [], gaps: { offset: number; size: number }[] = [];
  let end = 0, align: number = FAM_TYPES[elem].align;
  for (const m of fixed) {
    const t = FAM_TYPES[m.type];
    const offset = roundUp(end, t.align);
    if (offset > end) gaps.push({ offset: end, size: offset - end });
    placed.push({ ...m, offset, size: t.size, align: t.align });
    end = offset + t.size;
    align = Math.max(align, t.align);
  }
  const famOffset = roundUp(end, FAM_TYPES[elem].align);
  const size = roundUp(famOffset, align);
  return { fixed: placed, gaps, famOffset, famGap: famOffset - end, elem, elemSize: FAM_TYPES[elem].size, align, size, tail: size - famOffset };
}

/** Bytes needed for n elements: the exact minimum, and the common (always safe, sometimes larger) formula. */
export function allocation(l: FamLayout, n: number) {
  const payload = n * l.elemSize;
  return { payload, exact: l.famOffset + payload, common: l.size + payload, wasted: l.size - l.famOffset };
}

/** Byte segments of the allocation in order: fixed members, padding, payload elements, unused tail. */
export type FamSeg = { start: number; end: number; kind: 'member' | 'pad' | 'elem' | 'spare'; label: string; color?: number };
export function segments(l: FamLayout, n: number, formula: 'exact' | 'common'): FamSeg[] {
  const a = allocation(l, n), total = formula === 'exact' ? a.exact : a.common;
  const segs: FamSeg[] = [];
  l.fixed.forEach((m, i) => segs.push({ start: m.offset, end: m.offset + m.size, kind: 'member', label: m.name, color: i }));
  for (const g of l.gaps) segs.push({ start: g.offset, end: g.offset + g.size, kind: 'pad', label: 'padding' });
  const lastEnd = l.fixed.length ? l.fixed[l.fixed.length - 1].offset + l.fixed[l.fixed.length - 1].size : 0;
  if (l.famGap) segs.push({ start: lastEnd, end: l.famOffset, kind: 'pad', label: 'padding' });
  for (let i = 0; i < n; i++) segs.push({ start: l.famOffset + i * l.elemSize, end: l.famOffset + (i + 1) * l.elemSize, kind: 'elem', label: `data[${i}]` });
  if (total > a.exact) segs.push({ start: a.exact, end: total, kind: 'spare', label: 'unused' });
  return segs.sort((x, y) => x.start - y.start);
}

/** The C declaration of the struct. */
export function declaration(tag: string, fixed: FMember[], elem: FType) {
  const headers = [...new Set([...fixed.map(m => m.type), elem].map(t => (FAM_TYPES[t] as { header?: string }).header).filter(Boolean))];
  const inc = headers.map(h => `#include <${h}>\n`).join('');
  const field = (t: FType, name: string) => `    ${t}${t.endsWith('*') ? '' : ' '}${name};`;
  return `${inc}${inc ? '\n' : ''}struct ${tag} {\n${fixed.map(m => field(m.type, m.name)).join('\n')}\n${field(elem, 'data[]')}\n};`;
}

/** The allocation code for n elements, with the overflow check. `countName` is the variable holding n. */
export function allocCode(tag: string, lengthMember: string | null) {
  return [
    `/* n elements: offsetof(struct ${tag}, data) + n * sizeof p->data[0] bytes */`,
    `struct ${tag} *p;`,
    `if (n > (SIZE_MAX - sizeof *p) / sizeof p->data[0])`,
    `    return NULL;                       /* the size would overflow */`,
    `p = malloc(sizeof *p + n * sizeof p->data[0]);`,
    `if (p == NULL)`,
    `    return NULL;`,
    ...(lengthMember ? [`p->${lengthMember} = n;                     /* remember how many */`] : []),
    `/* ... use p->data[0] to p->data[n - 1] ... */`,
    `free(p);                               /* one free releases header and payload */`,
  ].join('\n');
}

/** Header presets: the fixed part of the struct. The first member that counts elements is named in `count`. */
export const HEADER_PRESETS: Record<string, { label: string; tag: string; fixed: FMember[]; elem: FType; count: string | null; text: string }> = {
  packet: { label: 'unsigned int length', tag: 'Packet', fixed: [{ name: 'length', type: 'unsigned int' }], elem: 'unsigned char', count: 'length', text: 'hello' },
  tagged: { label: 'uint16_t id; uint8_t flags', tag: 'Message', fixed: [{ name: 'id', type: 'uint16_t' }, { name: 'flags', type: 'uint8_t' }], elem: 'unsigned char', count: null, text: 'ping' },
  sized: { label: 'size_t len', tag: 'Buffer', fixed: [{ name: 'len', type: 'size_t' }], elem: 'char', count: 'len', text: 'C17' },
  padded: { label: 'char kind; int count; double data[]', tag: 'Samples', fixed: [{ name: 'kind', type: 'char' }, { name: 'count', type: 'int' }], elem: 'double', count: 'count', text: '' },
};
