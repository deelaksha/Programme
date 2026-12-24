/*
 * Sorting lab: a deterministic model of the six sorts of the sorting lesson (lib/lessons/sorting.ts), step by step.
 * The C shown here is the C of the lesson's examples (they are built from these strings). The model mirrors it
 * statement by statement: every call of less() is a comparison, every element copy is a move (a swap is three),
 * and tests/unit/sortLab.test.cjs checks every comparison, every intermediate array and every counter against the
 * real program compiled with gcc.
 */

export type Algo = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'heap';

export const ALGOS: { id: Algo; title: string; fn: string }[] = [
  { id: 'bubble', title: 'Bubble', fn: 'bubble_sort' },
  { id: 'selection', title: 'Selection', fn: 'selection_sort' },
  { id: 'insertion', title: 'Insertion', fn: 'insertion_sort' },
  { id: 'merge', title: 'Merge', fn: 'merge_sort' },
  { id: 'quick', title: 'Quick (Lomuto)', fn: 'quick_sort' },
  { id: 'heap', title: 'Heap', fn: 'heap_sort' },
];

/* ───────────────────────── the C (shared with the lesson) ───────────────────────── */

export const COUNTERS_C = `static long cmps, moves;   /* the cost of a sort, counted */
`;

export const LESS_C = `/* Every comparison of two elements goes through here. */
static int less(int x, int y)
{
    cmps++;
    return x < y;
}
`;

export const SWAP_C = `/* Exchanges a[i] and a[j]: three element copies. */
static void swap(int *a, int i, int j)
{
    int t = a[i];
    a[i] = a[j];
    a[j] = t;
    moves += 3;
}
`;

export const ALGO_C: Record<Algo, string> = {
  bubble: `void bubble_sort(int *a, int n)
{
    for (int pass = 0; pass < n - 1; pass++) {
        int swapped = 0;
        for (int j = 0; j < n - 1 - pass; j++)
            if (less(a[j + 1], a[j])) {
                swap(a, j, j + 1);
                swapped = 1;
            }
        if (!swapped)
            break;              /* a pass without a swap: sorted */
    }
}
`,
  selection: `void selection_sort(int *a, int n)
{
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++)
            if (less(a[j], a[min]))
                min = j;
        if (min != i)
            swap(a, i, min);
    }
}
`,
  insertion: `void insertion_sort(int *a, int n)
{
    for (int i = 1; i < n; i++) {
        int x = a[i];
        moves++;
        int j = i - 1;
        while (j >= 0 && less(x, a[j])) {
            a[j + 1] = a[j];    /* shift a larger value right */
            moves++;
            j--;
        }
        a[j + 1] = x;
        moves++;
    }
}
`,
  merge: `static long allocs, frees;

/* Merges the sorted runs a[lo..mid-1] and a[mid..hi-1]. */
static void merge(int *a, int *buf, int lo, int mid, int hi)
{
    for (int k = lo; k < hi; k++) {
        buf[k] = a[k];
        moves++;
    }
    int i = lo, j = mid;        /* the next of each run */
    for (int k = lo; k < hi; k++) {
        if (i == mid)
            a[k] = buf[j++];    /* left run used up */
        else if (j == hi)
            a[k] = buf[i++];    /* right run used up */
        else if (less(buf[j], buf[i]))
            a[k] = buf[j++];    /* right is smaller */
        else
            a[k] = buf[i++];    /* ties take the left: stable */
        moves++;
    }
}

static void merge_sort_rec(int *a, int *buf, int lo, int hi)
{
    if (hi - lo < 2)
        return;                 /* 0 or 1 element: sorted */
    int mid = lo + (hi - lo) / 2;
    merge_sort_rec(a, buf, lo, mid);
    merge_sort_rec(a, buf, mid, hi);
    merge(a, buf, lo, mid, hi);
}

/* Returns 0, or -1 if the buffer cannot be allocated. */
int merge_sort(int *a, int n)
{
    if (n < 2)
        return 0;
    int *buf = malloc((size_t)n * sizeof *buf);
    if (buf == NULL)
        return -1;
    allocs++;
    merge_sort_rec(a, buf, 0, n);
    free(buf);
    frees++;
    return 0;
}
`,
  quick: `static int depth_max;          /* deepest nesting of quick_rec */

/* Lomuto: partitions a[lo..hi] around the pivot a[hi]. */
static int partition(int *a, int lo, int hi)
{
    int i = lo;                 /* a[lo..i-1] < pivot */
    for (int j = lo; j < hi; j++)
        if (less(a[j], a[hi])) {
            swap(a, i, j);
            i++;
        }
    swap(a, i, hi);             /* the pivot to its place */
    return i;
}

static void quick_rec(int *a, int lo, int hi, int depth)
{
    if (lo >= hi)
        return;
    if (depth > depth_max)
        depth_max = depth;
    int p = partition(a, lo, hi);
    quick_rec(a, lo, p - 1, depth + 1);
    quick_rec(a, p + 1, hi, depth + 1);
}

void quick_sort(int *a, int n)
{
    quick_rec(a, 0, n - 1, 1);
}
`,
  heap: `/* Moves a[root] down the max-heap a[0..n-1] to its place. */
static void sift_down(int *a, int root, int n)
{
    for (;;) {
        int child = 2 * root + 1;           /* left child */
        if (child >= n)
            return;                         /* a leaf */
        if (child + 1 < n && less(a[child], a[child + 1]))
            child++;                        /* the larger child */
        if (!less(a[root], a[child]))
            return;                         /* in order */
        swap(a, root, child);
        root = child;
    }
}

void heap_sort(int *a, int n)
{
    for (int i = n / 2 - 1; i >= 0; i--)    /* build the heap */
        sift_down(a, i, n);
    for (int end = n - 1; end > 0; end--) {
        swap(a, 0, end);                    /* largest to the end */
        sift_down(a, 0, end);
    }
}
`,
};

/** Which helpers a sort calls (insertion and merge sort never swap). */
export const usesSwap = (algo: Algo) => algo !== 'insertion' && algo !== 'merge';

/** The functions of one sort with the helpers it calls, as the lab shows them and the lesson's examples contain them. */
export function sortCode(algo: Algo): string {
  return [COUNTERS_C, LESS_C, ...(usesSwap(algo) ? [SWAP_C] : []), ALGO_C[algo]].join('\n');
}

/* ───────────────────────── the model ───────────────────────── */

export type Counters = { cmps: number; moves: number; allocs: number; frees: number; depth: number };
export type StepKind = 'start' | 'info' | 'cmp' | 'swap' | 'move' | 'alloc' | 'free' | 'done';
export type Step = {
  kind: StepKind;
  /** 0-based line in sortCode(algo) */
  line: number;
  note: string;
  /** the array (and the merge buffer, null where never written) after this step */
  a: number[];
  buf: (number | null)[] | null;
  /** the two values less() received, where they are, and its answer */
  cmp?: { x: number; y: number; result: boolean; at: [Loc, Loc] };
  /** array (and buffer) slots written by this step */
  changed: number[];
  bufChanged: number[];
  /** slots that hold their final value, or the sorted region the algorithm keeps */
  sorted: boolean[];
  /** the range being worked on (inclusive) */
  range?: [number, number];
  pivot?: number;
  /** index variables to label */
  marks: Record<string, number>;
  /** a value held outside the array (insertion sort's x) */
  hold?: { name: string; value: number };
  c: Counters;
};
export type Loc = { in: 'a' | 'buf' | 'hold'; i: number };
export type Result = { steps: Step[]; c: Counters; out: number[] };

type Extra = Partial<Pick<Step, 'cmp' | 'changed' | 'bufChanged' | 'range' | 'pivot' | 'marks' | 'hold'>>;

const lineCache = new Map<Algo, string[]>();
function lineOf(algo: Algo, marker: string): number {
  let lines = lineCache.get(algo);
  if (!lines) { lines = sortCode(algo).split('\n'); lineCache.set(algo, lines); }
  const i = lines.findIndex(l => l.includes(marker));
  if (i < 0) throw new Error(`no line "${marker}" in ${algo}`);
  return i;
}

/**
 * Runs one sort. With record: false only the counters and the result are kept (fast enough for n = 1000);
 * with record: true every comparison, swap and move becomes a step.
 */
export function run(algo: Algo, input: number[], record = true): Result {
  const a = input.slice(), n = a.length;
  const c: Counters = { cmps: 0, moves: 0, allocs: 0, frees: 0, depth: 0 };
  const steps: Step[] = [];
  let buf: (number | null)[] | null = null;
  const sorted = new Array<boolean>(n).fill(false);
  const L = (m: string) => lineOf(algo, m);
  const push = (kind: StepKind, line: string, note: string, x: Extra = {}) => {
    if (!record) return;
    steps.push({ kind, line: L(line), note, a: a.slice(), buf: buf ? buf.slice() : null, changed: [], bufChanged: [], marks: {}, ...x, sorted: sorted.slice(), c: { ...c } });
  };
  const less = (x: number, y: number) => { c.cmps++; return x < y; };
  const swap = (i: number, j: number) => { const t = a[i]; a[i] = a[j]; a[j] = t; c.moves += 3; };
  const cmpNote = (x: number, y: number, r: boolean, what: string) => `less(${x}, ${y}) is ${r ? 'true' : 'false'}: ${what}`;

  push('start', ALGOS.find(x => x.id === algo)!.fn + '(int *a', `Start: ${n} value${n === 1 ? '' : 's'}.`);

  if (algo === 'bubble') {
    let pass = 0;
    for (; pass < n - 1; pass++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - pass; j++) {
        const r = less(a[j + 1], a[j]);
        push('cmp', 'if (less(a[j + 1], a[j]))', cmpNote(a[j + 1], a[j], r, r ? `a[${j + 1}] is smaller, so the neighbours swap.` : 'the neighbours are in order.'),
          { cmp: { x: a[j + 1], y: a[j], result: r, at: [{ in: 'a', i: j + 1 }, { in: 'a', i: j }] }, marks: { j, pass } });
        if (r) {
          swap(j, j + 1); swapped = true;
          push('swap', 'swap(a, j, j + 1);', `Swap a[${j}] and a[${j + 1}]: 3 moves.`, { changed: [j, j + 1], marks: { j, pass } });
        }
      }
      sorted[n - 1 - pass] = true;
      if (!swapped) {
        sorted.fill(true);
        push('info', 'break;', `Pass ${pass} made no swap, so every neighbour pair is in order: stop early.`, { marks: { pass } });
        break;
      }
      push('info', 'for (int pass', `End of pass ${pass}: a[${n - 1 - pass}] = ${a[n - 1 - pass]} has bubbled to its final place.`, { marks: { pass } });
    }
    sorted.fill(true);
  } else if (algo === 'selection') {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        const r = less(a[j], a[min]);
        push('cmp', 'if (less(a[j], a[min]))', cmpNote(a[j], a[min], r, r ? `a[${j}] is the new minimum.` : `a[${min}] stays the minimum.`),
          { cmp: { x: a[j], y: a[min], result: r, at: [{ in: 'a', i: j }, { in: 'a', i: min }] }, marks: { i, j, min: r ? j : min } });
        if (r) min = j;
      }
      sorted[i] = true;
      if (min !== i) {
        swap(i, min);
        push('swap', 'swap(a, i, min);', `Swap the minimum into a[${i}]: 3 moves. a[0..${i}] is final.`, { changed: [i, min], marks: { i, min } });
      } else {
        push('info', 'if (min != i)', `a[${i}] is already the minimum: no swap. a[0..${i}] is final.`, { marks: { i, min } });
      }
    }
    sorted.fill(true);
  } else if (algo === 'insertion') {
    if (n > 0) sorted[0] = true;
    for (let i = 1; i < n; i++) {
      const x = a[i]; c.moves++;
      push('move', 'int x = a[i];', `Copy a[${i}] = ${x} into x (1 move). a[0..${i - 1}] is sorted.`, { hold: { name: 'x', value: x }, marks: { i } });
      let j = i - 1;
      while (j >= 0) {
        const r = less(x, a[j]);
        push('cmp', 'while (j >= 0 && less(x, a[j]))', cmpNote(x, a[j], r, r ? `a[${j}] is larger, so it shifts right.` : `x goes after a[${j}].`),
          { cmp: { x, y: a[j], result: r, at: [{ in: 'hold', i: 0 }, { in: 'a', i: j }] }, hold: { name: 'x', value: x }, marks: { i, j } });
        if (!r) break;
        a[j + 1] = a[j]; c.moves++;
        push('move', 'a[j + 1] = a[j];', `Shift a[${j}] = ${a[j]} to a[${j + 1}] (1 move).`, { changed: [j + 1], hold: { name: 'x', value: x }, marks: { i, j } });
        j--;
      }
      a[j + 1] = x; c.moves++;
      sorted[i] = true;
      push('move', 'a[j + 1] = x;', `${j < 0 ? 'x is the smallest so far: ' : ''}Store x = ${x} in a[${j + 1}] (1 move). a[0..${i}] is sorted.`, { changed: [j + 1], marks: { i, j } });
    }
  } else if (algo === 'merge') {
    if (n >= 2) {
      buf = new Array(n).fill(null);
      c.allocs++;
      push('alloc', 'allocs++;', `malloc one buffer of ${n} ints for the whole sort.`);
      const merge = (lo: number, mid: number, hi: number) => {
        push('info', 'merge(a, buf, lo, mid, hi);', `Merge the sorted runs a[${lo}..${mid - 1}] and a[${mid}..${hi - 1}].`, { range: [lo, hi - 1], marks: { lo, mid, hi } });
        for (let k = lo; k < hi; k++) {
          buf![k] = a[k]; c.moves++;
          push('move', 'buf[k] = a[k];', `Copy a[${k}] = ${a[k]} to buf[${k}] (1 move).`, { bufChanged: [k], range: [lo, hi - 1], marks: { k } });
        }
        let i = lo, j = mid;
        for (let k = lo; k < hi; k++) {
          let from: number, why: string;
          if (i === mid) { from = j++; why = 'left run used up'; }
          else if (j === hi) { from = i++; why = 'right run used up'; }
          else {
            const r = less(buf![j]!, buf![i]!);
            push('cmp', 'else if (less(buf[j], buf[i]))', cmpNote(buf![j]!, buf![i]!, r, r ? 'the right run\'s value is smaller.' : 'take the left run\'s value (on a tie too: stable).'),
              { cmp: { x: buf![j]!, y: buf![i]!, result: r, at: [{ in: 'buf', i: j }, { in: 'buf', i }] }, range: [lo, hi - 1], marks: { i, j, k } });
            if (r) { from = j++; why = 'right is smaller'; } else { from = i++; why = 'ties take the left'; }
          }
          a[k] = buf![from]!; c.moves++;
          push('move', why, `a[${k}] = buf[${from}] = ${a[k]} (1 move).`, { changed: [k], range: [lo, hi - 1], marks: { i, j, k } });
        }
        if (lo === 0 && hi === n) sorted.fill(true);
      };
      const rec = (lo: number, hi: number) => {
        if (hi - lo < 2) return;
        const mid = lo + Math.floor((hi - lo) / 2);
        rec(lo, mid); rec(mid, hi); merge(lo, mid, hi);
      };
      rec(0, n);
      buf = null; c.frees++;
      push('free', 'frees++;', 'free the buffer: one malloc, one free.');
    }
    sorted.fill(true);
  } else if (algo === 'quick') {
    const rec = (lo: number, hi: number, depth: number) => {
      if (lo >= hi) { if (lo === hi) sorted[lo] = true; return; }
      if (depth > c.depth) c.depth = depth;
      push('info', 'int p = partition(a, lo, hi);', `Depth ${depth}: partition a[${lo}..${hi}] around the pivot a[${hi}] = ${a[hi]}.`, { range: [lo, hi], pivot: hi, marks: { lo, hi } });
      let i = lo;
      for (let j = lo; j < hi; j++) {
        const r = less(a[j], a[hi]);
        push('cmp', 'if (less(a[j], a[hi]))', cmpNote(a[j], a[hi], r, r ? `a[${j}] belongs left of the pivot.` : `a[${j}] stays right of the pivot.`),
          { cmp: { x: a[j], y: a[hi], result: r, at: [{ in: 'a', i: j }, { in: 'a', i: hi }] }, range: [lo, hi], pivot: hi, marks: { i, j } });
        if (r) {
          swap(i, j);
          push('swap', 'swap(a, i, j);', i === j ? `Swap a[${i}] with itself: Lomuto still pays 3 moves.` : `Swap a[${i}] and a[${j}] (3 moves); then i becomes ${i + 1}.`, { changed: [i, j], range: [lo, hi], pivot: hi, marks: { i, j } });
          i++;
        }
      }
      swap(i, hi);
      sorted[i] = true;
      push('swap', 'swap(a, i, hi);', `Swap the pivot into a[${i}] (3 moves): it is in its final place.`, { changed: [i, hi], range: [lo, hi], pivot: i, marks: { i } });
      rec(lo, i - 1, depth + 1);
      rec(i + 1, hi, depth + 1);
    };
    rec(0, n - 1, 1);
    sorted.fill(true);
  } else if (algo === 'heap') {
    const sift = (root: number, size: number, why: string) => {
      push('info', 'static void sift_down', `${why}: sift_down(a, ${root}, ${size}).`, { range: [0, size - 1], marks: { root } });
      for (;;) {
        let child = 2 * root + 1;
        if (child >= size) return;
        if (child + 1 < size) {
          const r = less(a[child], a[child + 1]);
          push('cmp', 'if (child + 1 < n && less(a[child], a[child + 1]))', cmpNote(a[child], a[child + 1], r, r ? 'the right child is larger.' : 'the left child is the larger (or equal).'),
            { cmp: { x: a[child], y: a[child + 1], result: r, at: [{ in: 'a', i: child }, { in: 'a', i: child + 1 }] }, range: [0, size - 1], marks: { root, child } });
          if (r) child++;
        }
        const r2 = less(a[root], a[child]);
        push('cmp', 'if (!less(a[root], a[child]))', cmpNote(a[root], a[child], r2, r2 ? 'the parent is smaller than its larger child: swap down.' : 'the parent is not smaller: in order, stop.'),
          { cmp: { x: a[root], y: a[child], result: r2, at: [{ in: 'a', i: root }, { in: 'a', i: child }] }, range: [0, size - 1], marks: { root, child } });
        if (!r2) return;
        swap(root, child);
        push('swap', 'swap(a, root, child);', `Swap a[${root}] and a[${child}] (3 moves) and continue from a[${child}].`, { changed: [root, child], range: [0, size - 1], marks: { root, child } });
        root = child;
      }
    };
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n, 'Build the max-heap');
    for (let end = n - 1; end > 0; end--) {
      swap(0, end);
      sorted[end] = true;
      push('swap', 'swap(a, 0, end);', `The largest, a[0], swaps to a[${end}] (3 moves): final.`, { changed: [0, end], range: [0, end - 1], marks: { end } });
      sift(0, end, 'Restore the heap');
    }
    sorted.fill(true);
  }
  push('done', '}', `Sorted: ${c.cmps} comparison${c.cmps === 1 ? '' : 's'}, ${c.moves} move${c.moves === 1 ? '' : 's'}${algo === 'merge' ? `, ${c.allocs} malloc and ${c.frees} free` : ''}${algo === 'quick' ? `, deepest recursion ${c.depth}` : ''}.`);
  if (record) steps[steps.length - 1].line = sortCode(algo).trimEnd().split('\n').length - 1;
  return { steps, c, out: a };
}

/** The comparison and move counts of every sort on one input. */
export function compareAll(input: number[]): { algo: Algo; title: string; c: Counters }[] {
  return ALGOS.map(x => ({ algo: x.id, title: x.title, c: run(x.id, input, false).c }));
}

export const MAX_VALUES = 16;

/** Parses "5 3, 8 -1": whole numbers from -999 to 999, at most MAX_VALUES of them. */
export function parseList(text: string): number[] | { error: string } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length > MAX_VALUES) return { error: `At most ${MAX_VALUES} values, so every step fits on screen (you have ${parts.length}).` };
  const out: number[] = [];
  for (const p of parts) {
    if (!/^-?\d{1,3}$/.test(p)) return { error: `"${p}" is not a whole number from -999 to 999.` };
    out.push(Number(p));
  }
  return out;
}

export type Preset = { id: string; title: string; algo: Algo | 'compare'; values: number[] };
export const PRESETS: Preset[] = [
  { id: 'bubble', title: 'Bubble sort', algo: 'bubble', values: [5, 1, 4, 2, 8] },
  { id: 'selection', title: 'Selection sort', algo: 'selection', values: [64, 25, 12, 22, 11] },
  { id: 'insertion', title: 'Insertion sort', algo: 'insertion', values: [29, 10, 14, 37, 13] },
  { id: 'merge', title: 'Merge sort', algo: 'merge', values: [38, 27, 43, 3, 9, 82, 10] },
  { id: 'quick', title: 'Quicksort', algo: 'quick', values: [7, 2, 1, 6, 8, 5, 3, 4] },
  { id: 'heap', title: 'Heap sort', algo: 'heap', values: [4, 10, 3, 5, 1, 8] },
  { id: 'compare', title: 'Compare all', algo: 'compare', values: [5, 2, 9, 1, 5, 6, 3, 8, 7, 4] },
];
