/* Array lab model: sizes, types, decay and row-major addresses of C arrays with 1 to 3 dimensions.
   Every value matches gcc on x86-64 Linux (LP64); tests/unit/arrayLab.test.cjs checks it against real gcc output. */

export type ElemType = { name: string; size: number; align: number; def?: string };

export const ELEM_TYPES: ElemType[] = [
  { name: 'char', size: 1, align: 1 },
  { name: 'short', size: 2, align: 2 },
  { name: 'int', size: 4, align: 4 },
  { name: 'long', size: 8, align: 8 },
  { name: 'double', size: 8, align: 8 },
  { name: 'struct rec', size: 12, align: 4, def: 'struct rec { int a, b, c; };' },
];

const IDX = ['i', 'j', 'k'];
const brackets = (dims: number[]) => dims.map(d => `[${d}]`).join('');

/** The C name of an array type: `int [2][3]`; with no dimensions, the element type itself. */
export const arrayType = (elem: string, dims: number[]) => (dims.length ? `${elem} ${brackets(dims)}` : elem);

/** The C name of a pointer to `arrayType(elem, dims)`: `int (*)[3]`, or `int *` when dims is empty. */
export const pointerTo = (elem: string, dims: number[]) => (dims.length ? `${elem} (*)${brackets(dims)}` : `${elem} *`);

export type Level = {
  expr: string;        // a, a[i], a[i][j], ...
  sizeofExpr: string;  // sizeof a, sizeof a[0], ...
  type: string;        // its type: int [2][3][4]
  decaysTo: string | null; // the pointer type it becomes in most expressions; null for the element itself
  size: number;        // sizeof in bytes
  count: number;       // number of elements of the next level down (or 1 for the element)
};

/** One row per level of subscripting, from the whole array down to one element. */
export function levels(elem: ElemType, dims: number[]): Level[] {
  return dims.map((_, d) => d).concat(dims.length).map(d => {
    const rest = dims.slice(d);
    return {
      expr: 'a' + IDX.slice(0, d).map(x => `[${x}]`).join(''),
      sizeofExpr: 'sizeof a' + '[0]'.repeat(d),
      type: arrayType(elem.name, rest),
      decaysTo: rest.length ? pointerTo(elem.name, rest.slice(1)) : null,
      size: rest.reduce((p, n) => p * n, 1) * elem.size,
      count: rest.length ? rest[0] : 1,
    };
  });
}

export type Address = {
  flat: number;          // position in memory order, counted in elements
  offset: number;        // bytes from the start of the array
  address: number;       // base + offset
  symbolic: string;      // &a[i][j][k] = base + ((i*3 + j)*4 + k) * sizeof(int)
  numeric: string;       // the same with the numbers filled in
  outOfBounds: { dim: number; index: number; size: number }[];
  /** For an out-of-bounds index: where the computed flat position lands, or null if outside the array. */
  landsOn: number[] | null;
  inArray: boolean;
};

const hex = (n: number) => (n < 0 ? '-0x' + (-n).toString(16) : '0x' + n.toString(16));

/** Row-major address arithmetic for a[idx[0]][idx[1]]... */
export function address(elem: ElemType, dims: number[], idx: number[], base: number): Address {
  let sym = IDX[0], num = String(idx[0]), flat = idx[0];
  for (let d = 1; d < dims.length; d++) {
    sym = `${d > 1 ? `(${sym})` : sym}*${dims[d]} + ${IDX[d]}`;
    num = `${d > 1 ? `(${num})` : num}*${dims[d]} + ${idx[d]}`;
    flat = flat * dims[d] + idx[d];
  }
  if (dims.length > 1) { sym = `(${sym})`; num = `(${num})`; }
  const sz = `sizeof(${elem.name})`;
  const offset = flat * elem.size, total = dims.reduce((p, n) => p * n, 1);
  const outOfBounds = dims.map((size, dim) => ({ dim, index: idx[dim], size })).filter(o => o.index < 0 || o.index >= o.size);
  const inArray = flat >= 0 && flat < total;
  return {
    flat, offset, address: base + offset, inArray,
    symbolic: `&a${IDX.slice(0, dims.length).map(x => `[${x}]`).join('')} = base + ${sym} * ${sz}`,
    numeric: `${hex(base)} + ${num} * ${elem.size} = ${hex(base)} + ${flat} * ${elem.size} = ${hex(base)} + ${offset} = ${hex(base + offset)}`,
    outOfBounds,
    landsOn: outOfBounds.length && inArray ? unflatten(dims, flat) : null,
  };
}

/** The subscripts of the element at memory position `flat`. */
export function unflatten(dims: number[], flat: number): number[] {
  const out: number[] = [];
  for (let d = dims.length - 1; d >= 0; d--) { out.unshift(flat % dims[d]); flat = Math.floor(flat / dims[d]); }
  return out;
}

/** The declaration as written in C. */
export const declaration = (elem: ElemType, dims: number[]) => `${elem.name} a${brackets(dims)};`;

/** Parses an example base address typed in hex (0x...) or decimal. */
export function parseAddress(s: string): number | null {
  const t = s.trim();
  const v = /^0x[0-9a-f]{1,12}$/i.test(t) ? parseInt(t.slice(2), 16) : /^\d{1,15}$/.test(t) ? Number(t) : NaN;
  return Number.isSafeInteger(v) ? v : null;
}
