/* Function pointer lab model. Plain C semantics for 32-bit int (gcc, x86-64 Linux):
 *   - four binary operations reached through a pointer `int (*operation)(int, int)`;
 *   - an array of those pointers indexed by a menu number;
 *   - qsort with one of three comparators.
 * Results that C leaves undefined (signed overflow, division by zero, INT_MIN / -1, an index outside the table)
 * are reported as `ub` and never computed. tests/unit/fnPtrLab.test.cjs runs the same calls as real C. */

export const INT_MIN = -2147483648;
export const INT_MAX = 2147483647;

export type OpName = 'add' | 'subtract' | 'multiply' | 'divide';

export const OPS: { name: OpName; symbol: string; body: string }[] = [
  { name: 'add', symbol: '+', body: 'return a + b;' },
  { name: 'subtract', symbol: '-', body: 'return a - b;' },
  { name: 'multiply', symbol: '*', body: 'return a * b;' },
  { name: 'divide', symbol: '/', body: 'return a / b;' },
];

export type CallResult = { ok: true; value: number } | { ok: false; ub: string };

/** Parses a decimal int as C's `scanf("%d")` would accept it in range; null when it is not an int. */
export function parseInt32(text: string): number | null {
  const t = text.trim();
  if (!/^[+-]?\d{1,10}$/.test(t)) return null;
  const v = Number(t);
  return v >= INT_MIN && v <= INT_MAX ? v : null;
}

const inRange = (v: number) => v >= INT_MIN && v <= INT_MAX;

/** What `operation(a, b)` does when `operation` points at the function `op`. */
export function apply(op: OpName, a: number, b: number): CallResult {
  switch (op) {
    case 'add': {
      const v = a + b;
      return inRange(v) ? { ok: true, value: v } : { ok: false, ub: `${a} + ${b} = ${v} does not fit in an int: signed overflow is undefined behaviour.` };
    }
    case 'subtract': {
      const v = a - b;
      return inRange(v) ? { ok: true, value: v } : { ok: false, ub: `${a} - ${b} = ${v} does not fit in an int: signed overflow is undefined behaviour.` };
    }
    case 'multiply': {
      const big = BigInt(a) * BigInt(b);
      return big >= BigInt(INT_MIN) && big <= BigInt(INT_MAX) ? { ok: true, value: Number(big) }
        : { ok: false, ub: `${a} * ${b} = ${big} does not fit in an int: signed overflow is undefined behaviour.` };
    }
    case 'divide':
      if (b === 0) return { ok: false, ub: 'Division by zero is undefined behaviour (on x86-64 the program is usually killed by SIGFPE, but C promises nothing).' };
      if (a === INT_MIN && b === -1) return { ok: false, ub: 'INT_MIN / -1 would be 2147483648, which does not fit in an int: undefined behaviour.' };
      return { ok: true, value: Math.trunc(a / b) + 0 };   // C truncates toward zero (+ 0 turns -0 into 0)
  }
}

/** The menu table `int (*table[4])(int, int) = { add, subtract, multiply, divide };` indexed by `choice`. */
export function menuCall(choice: number, a: number, b: number): { op?: OpName; result: CallResult } {
  if (!Number.isInteger(choice) || choice < 0 || choice >= OPS.length)
    return { result: { ok: false, ub: `table[${choice}] is outside the array (valid indexes are 0 to ${OPS.length - 1}). Reading it is undefined behaviour, and calling whatever bits are there would jump to an arbitrary address. Check the index first.` } };
  const op = OPS[choice].name;
  return { op, result: apply(op, a, b) };
}

export type Comparator = 'ascending' | 'descending' | 'absolute';

export const COMPARATORS: Record<Comparator, { fn: string; code: string; meaning: string }> = {
  ascending: { fn: 'cmp_ascending', meaning: 'smaller values first',
    code: 'int cmp_ascending(const void *pa, const void *pb)\n{\n    int a = *(const int *)pa, b = *(const int *)pb;\n    return (a > b) - (a < b);\n}' },
  descending: { fn: 'cmp_descending', meaning: 'larger values first',
    code: 'int cmp_descending(const void *pa, const void *pb)\n{\n    int a = *(const int *)pa, b = *(const int *)pb;\n    return (a < b) - (a > b);\n}' },
  absolute: { fn: 'cmp_absolute', meaning: 'by distance from zero; on a tie the negative value first',
    code: 'int cmp_absolute(const void *pa, const void *pb)\n{\n    int a = *(const int *)pa, b = *(const int *)pb;\n    long long ma = llabs((long long)a), mb = llabs((long long)b);\n    if (ma != mb)\n        return (ma > mb) - (ma < mb);\n    return (a > b) - (a < b);   /* tie: -3 before 3 */\n}' },
};

/** The sign the comparator returns for (a, b): -1, 0 or 1. */
export function compare(kind: Comparator, a: number, b: number): number {
  const s = (x: number, y: number) => (x > y ? 1 : 0) - (x < y ? 1 : 0);
  if (kind === 'ascending') return s(a, b);
  if (kind === 'descending') return s(b, a);
  const ma = Math.abs(a), mb = Math.abs(b);
  return ma !== mb ? s(ma, mb) : s(a, b);
}

/** The array after `qsort(v, n, sizeof v[0], cmp)`. Every comparator here is a total order, so the result is unique. */
export function sortWith(kind: Comparator, values: number[]): number[] {
  return [...values].sort((a, b) => compare(kind, a, b));
}

/** Parses "5, -2, 9" into ints; null if any item is not an int. */
export function parseList(text: string, max = 12): number[] | null {
  const items = text.split(/[,\s]+/).filter(Boolean);
  if (!items.length || items.length > max) return null;
  const out: number[] = [];
  for (const it of items) { const v = parseInt32(it); if (v === null) return null; out.push(v); }
  return out;
}
