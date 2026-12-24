/**
 * Search lab: linear search, binary search (lower bound), two pointers and a sliding window, stepped one line at a
 * time with the same counters the C programs of the complexity lesson print. The C below is the C of those
 * examples (lib/lessons/complexity.ts imports it). tests/unit/searchLab.test.cjs compiles it with a driver and
 * checks that every result and counter of the model equals the real program's.
 */

export type Kind = 'linear' | 'binary' | 'two-pointers' | 'sliding-window';

/** The functions, exactly as the lesson's examples define them. Each counts in the global `comparisons` or `reads`. */
export const C_CODE: Record<Kind, string> = {
  linear: `/* The index of the first element equal to key, or -1. */
int linear_search(const int *a, int n, int key)
{
    for (int i = 0; i < n; i++) {
        comparisons++;
        if (a[i] == key)
            return i;
    }
    return -1;
}
`,
  binary: `/* The first index whose element is >= key, or n if there is none.
   a[0] .. a[n - 1] must be sorted in ascending order. */
int lower_bound(const int *a, int n, int key)
{
    int lo = 0, hi = n;             /* the answer lies in lo .. hi */
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        comparisons++;
        if (a[mid] < key)
            lo = mid + 1;           /* a[mid] and all before it: too small */
        else
            hi = mid;               /* a[mid] may be the answer */
    }
    return lo;
}
`,
  'two-pointers': `/* Finds i < j with a[i] + a[j] == target in the sorted a. Stores them
   in *pi and *pj and returns 1, or returns 0 if no pair adds up. */
int pair_with_sum(const int *a, int n, int target, int *pi, int *pj)
{
    int i = 0, j = n - 1;
    while (i < j) {
        int sum = a[i] + a[j];
        comparisons++;              /* one pair tested */
        if (sum == target) {
            *pi = i;
            *pj = j;
            return 1;
        }
        if (sum < target)
            i++;                    /* too small: a bigger a[i] is needed */
        else
            j--;                    /* too big: a smaller a[j] is needed */
    }
    return 0;
}
`,
  'sliding-window': `/* The largest sum of k consecutive elements; needs 1 <= k <= n. */
long max_window_sum(const int *a, int n, int k)
{
    long sum = 0;
    for (int i = 0; i < k; i++) {
        sum += a[i];                /* the first window: a[0] .. a[k - 1] */
        reads++;
    }
    long best = sum;
    for (int i = k; i < n; i++) {
        sum += a[i] - a[i - k];     /* slide: add the new, drop the old */
        reads += 2;
        if (sum > best)
            best = sum;
    }
    return best;
}
`,
};

/** The worst-case table program (lesson example complexity-growth-table): linear search and lower_bound side by side. */
export const GROWTH_PROGRAM = `#include <stdio.h>

long comparisons;

${C_CODE.linear}
${C_CODE.binary}
/* The most comparisons lower_bound makes on n sorted values, trying
   every key: below, equal to and between all the elements. */
long worst_binary(int *a, int n)
{
    for (int i = 0; i < n; i++)
        a[i] = 2 * i;               /* 0, 2, 4, ...: odd keys are missing */
    long worst = 0;
    for (int key = -1; key <= 2 * n; key++) {
        comparisons = 0;
        lower_bound(a, n, key);
        if (comparisons > worst)
            worst = comparisons;
    }
    return worst;
}

int main(void)
{
    static int a[1000];
    const int sizes[] = { 10, 100, 1000 };

    printf("%6s %8s %8s\\n", "n", "linear", "binary");
    for (int s = 0; s < 3; s++) {
        int n = sizes[s];
        long binary = worst_binary(a, n);
        comparisons = 0;
        linear_search(a, n, -1);    /* missing: every element is checked */
        printf("%6d %8ld %8ld\\n", n, comparisons, binary);
    }
    return 0;
}
`;

export const COUNTER: Record<Kind, string> = { linear: 'comparisons', binary: 'comparisons', 'two-pointers': 'pairs tested', 'sliding-window': 'element reads' };

/** One step: the line (0-based, in C_CODE[kind]) that just ran, and everything as it is after it ran. */
export type Step = {
  line: number;
  note: string;
  vars: Record<string, number>;     // the C variables in scope that have a value
  count: number;                    // the running counter (comparisons or reads)
  window?: [number, number];        // sliding window: the elements a[first] .. a[last] in the current sum
  output?: string;                  // the function's result, on the last step
};

const lineOf = (kind: Kind, text: string): number => {
  const i = C_CODE[kind].split('\n').findIndex(l => l.includes(text));
  if (i < 0) throw new Error(`no line "${text}" in ${kind}`);
  return i;
};

function linear(a: number[], key: number): Step[] {
  const L = (t: string) => lineOf('linear', t);
  const n = a.length, steps: Step[] = [];
  let count = 0;
  steps.push({ line: L('for (int i'), note: n ? 'The loop starts at i = 0.' : 'n is 0: the loop condition i < n is false at once.', vars: { n, key, i: 0 }, count });
  for (let i = 0; i < n; i++) {
    count++;
    const eq = a[i] === key;
    steps.push({ line: L('if (a[i] == key)'), note: `a[${i}] is ${a[i]}: ${eq ? 'equal to' : 'not'} ${key}${eq ? '.' : '. On to the next element.'}`, vars: { n, key, i }, count });
    if (eq) {
      steps.push({ line: L('return i;'), note: `Found after ${count} comparison${count === 1 ? '' : 's'}: the first ${key} is at index ${i}.`, vars: { n, key, i }, count, output: `linear_search returns ${i}` });
      return steps;
    }
  }
  steps.push({ line: L('return -1;'), note: `${key} is not in the array: all ${n} elements were compared, the worst case.`, vars: { n, key }, count, output: 'linear_search returns -1' });
  return steps;
}

function binary(a: number[], key: number): Step[] {
  const L = (t: string) => lineOf('binary', t);
  const n = a.length, steps: Step[] = [];
  let lo = 0, hi = n, count = 0;
  steps.push({ line: L('int lo = 0, hi = n;'), note: `The window is all of a: lo = 0, hi = n = ${n}.${n ? '' : ' It is already empty.'}`, vars: { n, key, lo, hi }, count });
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    steps.push({ line: L('int mid ='), note: `mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}: the middle of the ${hi - lo} element${hi - lo === 1 ? '' : 's'} left.`, vars: { n, key, lo, hi, mid }, count });
    count++;
    const less = a[mid] < key;
    steps.push({ line: L('if (a[mid] < key)'), note: `a[${mid}] is ${a[mid]}: ${less ? `less than ${key}` : `not less than ${key}`}.`, vars: { n, key, lo, hi, mid }, count });
    if (less) {
      lo = mid + 1;
      steps.push({ line: L('lo = mid + 1;'), note: `Everything up to index ${mid} is too small: lo = ${lo}.`, vars: { n, key, lo, hi, mid }, count });
    } else {
      hi = mid;
      steps.push({ line: L('hi = mid;'), note: `a[${mid}] could be the first element >= ${key}: hi = ${hi}.`, vars: { n, key, lo, hi, mid }, count });
    }
  }
  const found = lo < n && a[lo] === key;
  const what = found ? `a[${lo}] is ${key}: found.` : lo === n ? `Every element is less than ${key}: not found (lo == n, so a[lo] must not be read).` : `a[${lo}] is ${a[lo]}, not ${key}: not found; ${lo} is where ${key} would be inserted.`;
  steps.push({ line: L('return lo;'), note: `lo == hi == ${lo} after ${count} comparison${count === 1 ? '' : 's'}. ${what}`, vars: { n, key, lo, hi }, count, output: `lower_bound returns ${lo}` });
  return steps;
}

function pairs(a: number[], target: number): Step[] {
  const L = (t: string) => lineOf('two-pointers', t);
  const n = a.length, steps: Step[] = [];
  let i = 0, j = n - 1, count = 0;
  steps.push({ line: L('int i = 0, j = n - 1;'), note: 'i starts at the smallest element, j at the largest.', vars: { n, target, i, j }, count });
  while (i < j) {
    const sum = a[i] + a[j];
    count++;
    steps.push({ line: L('comparisons++;'), note: `a[${i}] + a[${j}] = ${a[i]} + ${a[j]} = ${sum}.`, vars: { n, target, i, j, sum }, count });
    if (sum === target) {
      steps.push({ line: L('return 1;'), note: `${sum} is the target: found after ${count} pair${count === 1 ? '' : 's'}.`, vars: { n, target, i, j, sum }, count, output: `pair_with_sum returns 1: a[${i}] + a[${j}] = ${a[i]} + ${a[j]}` });
      return steps;
    }
    if (sum < target) {
      i++;
      steps.push({ line: L('i++;'), note: `${sum} < ${target}: a[${i - 1}] cannot pair with anything (a[${j}] is the largest left), so i moves right.`, vars: { n, target, i, j, sum }, count });
    } else {
      j--;
      steps.push({ line: L('j--;'), note: `${sum} > ${target}: a[${j + 1}] cannot pair with anything (a[${i}] is the smallest left), so j moves left.`, vars: { n, target, i, j, sum }, count });
    }
  }
  steps.push({ line: L('return 0;'), note: `i and j met: no pair adds up to ${target}. ${count} pair${count === 1 ? '' : 's'} tested; trying every pair would test ${n * (n - 1) / 2}.`, vars: { n, target, i, j }, count, output: 'pair_with_sum returns 0' });
  return steps;
}

function windowMax(a: number[], k: number): Step[] {
  const L = (t: string) => lineOf('sliding-window', t);
  const n = a.length, steps: Step[] = [];
  let sum = 0, count = 0;
  steps.push({ line: L('long sum = 0;'), note: `The first window is a[0] .. a[${k - 1}].`, vars: { n, k, sum }, count });
  for (let i = 0; i < k; i++) {
    sum += a[i]; count++;
    steps.push({ line: L('sum += a[i];'), note: `Add a[${i}] = ${a[i]}: sum = ${sum}.`, vars: { n, k, i, sum }, count, window: [0, i] });
  }
  let best = sum;
  steps.push({ line: L('long best = sum;'), note: `The first window sums to ${sum}; it is the best so far.`, vars: { n, k, sum, best }, count, window: [0, k - 1] });
  for (let i = k; i < n; i++) {
    sum += a[i] - a[i - k]; count += 2;
    steps.push({ line: L('sum += a[i] - a[i - k];'), note: `Slide: add a[${i}] = ${a[i]}, drop a[${i - k}] = ${a[i - k]}: sum = ${sum}, with 2 reads instead of ${k}.`, vars: { n, k, i, sum, best }, count, window: [i - k + 1, i] });
    if (sum > best) {
      best = sum;
      steps.push({ line: L('best = sum;'), note: `${sum} beats the best so far: best = ${best}.`, vars: { n, k, i, sum, best }, count, window: [i - k + 1, i] });
    }
  }
  steps.push({ line: L('return best;'), note: `${count} element reads; adding up every window from scratch would take ${(n - k + 1) * k}.`, vars: { n, k, sum, best }, count, output: `max_window_sum returns ${best}` });
  return steps;
}

export const MAX_LEN = 20;
export const MAX_ABS = 9999;

/** Parses "3, 8, 15" (commas or spaces) into at most MAX_LEN ints. */
export function parseList(s: string): number[] | { error: string } {
  const parts = s.split(/[\s,]+/).filter(Boolean);
  if (parts.length > MAX_LEN) return { error: `At most ${MAX_LEN} values fit in the picture.` };
  const out: number[] = [];
  for (const p of parts) {
    if (!/^-?\d{1,4}$/.test(p)) return { error: `"${p}" is not a whole number from -${MAX_ABS} to ${MAX_ABS}.` };
    out.push(Number(p));
  }
  return out;
}

export const isSorted = (a: number[]) => a.every((x, i) => i === 0 || a[i - 1] <= x);

/** What is wrong with the inputs for this kind, or null. */
export function invalid(kind: Kind, a: number[], param: number): string | null {
  if ((kind === 'binary' || kind === 'two-pointers') && !isSorted(a)) return 'This algorithm needs the array sorted in ascending order; on unsorted input its answer means nothing.';
  if (kind === 'sliding-window' && (a.length === 0 || param < 1 || param > a.length)) return `The window size k must be from 1 to n (here n = ${a.length}).`;
  if (Math.abs(param) > 2 * MAX_ABS) return `Keep the ${kind === 'sliding-window' ? 'window size' : 'target'} between -${2 * MAX_ABS} and ${2 * MAX_ABS}.`;
  return null;
}

export function run(kind: Kind, a: number[], param: number): Step[] {
  switch (kind) {
    case 'linear': return linear(a, param);
    case 'binary': return binary(a, param);
    case 'two-pointers': return pairs(a, param);
    case 'sliding-window': return windowMax(a, param);
  }
}

/** Worst-case comparisons for n elements: linear search (a missing key) and lower_bound (over every key). */
export function growth(n: number): { linear: number; binary: number } {
  // A key below every element always takes the left half [lo, mid), which is never smaller than the right half,
  // so it makes the most comparisons. The loop is lower_bound's, with only the window sizes.
  let lo = 0, hi = n, binary = 0;
  while (lo < hi) { const mid = lo + Math.floor((hi - lo) / 2); binary++; hi = mid; }
  return { linear: n, binary };
}

export const GROWTH_SIZES = [10, 100, 1000, 10_000, 100_000, 1_000_000];
export const MAX_GROWTH_N = 1_000_000_000;

export type Preset = { id: Kind | 'growth'; title: string; arr: string; param: number };
export const PRESETS: Preset[] = [
  { id: 'linear', title: 'Linear search', arr: '72, 95, 58, 81, 64, 95, 70', param: 64 },
  { id: 'binary', title: 'Binary search (lower bound)', arr: '1002, 1009, 1013, 1021, 1021, 1034, 1040, 1057, 1063, 1078', param: 1034 },
  { id: 'two-pointers', title: 'Two pointers: pair with a sum', arr: '35, 48, 52, 60, 67, 71, 84, 90', param: 131 },
  { id: 'sliding-window', title: 'Sliding window: best k in a row', arr: '61, 74, 58, 90, 85, 47, 92, 88', param: 3 },
  { id: 'growth', title: 'Growth: linear vs binary', arr: '', param: 5000 },
];
