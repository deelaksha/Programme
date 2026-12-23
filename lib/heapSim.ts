/* Educational heap model for the dynamic-memory lab.
 *
 * This is a MODEL, not glibc. It is small and deterministic so a learner can see every byte:
 *   - the heap is HEAP_SIZE (256) bytes; every block (in use or free) starts with a HEADER (16) byte header;
 *   - a block's payload is the request rounded up to a multiple of 16 (minimum 16), so payloads are 16-byte aligned;
 *   - malloc is first fit from the lowest address; a free block is split when the rest can hold a header + 16 bytes;
 *   - free merges (coalesces) a freed block with free neighbours on both sides;
 *   - realloc grows or shrinks in place when it can (the next block is free and big enough), otherwise it
 *     allocates a new block, copies the old contents and frees the old block; realloc(NULL, n) is malloc(n);
 *     when realloc fails it returns NULL and the old block is left untouched.
 * Memory is shown as int-sized CELLS: `p[i]` is the 4-byte int at byte offset 4*i of the payload
 * (int is 4 bytes on x86-64 Linux). Pointers are tracked with their provenance (which allocation they came from),
 * so a dangling pointer is caught even after its address has been handed out again.
 * Errors are diagnosed and the faulty operation is skipped: the model never "crashes". The error classes are the
 * ones AddressSanitizer reports for the same C program (see tests/unit/heapSim.test.cjs). */

export const HEAP_SIZE = 256;
export const HEADER = 16;
export const ALIGN = 16;
export const INT_SIZE = 4;
export const MAX_REQUEST = HEAP_SIZE - HEADER;

export type Op =
  | { k: 'malloc'; p: string; n: number }
  | { k: 'calloc'; p: string; count: number; size: number }
  | { k: 'realloc'; p: string; src: string; n: number; fail?: boolean }
  | { k: 'free'; p: string }
  | { k: 'write'; p: string; i: number; v: number }
  | { k: 'read'; p: string; i: number }
  | { k: 'assign'; p: string; src: string; off?: number }
  | { k: 'null'; p: string }
  | { k: 'addr'; p: string; of: string };

export type PtrVal =
  | { k: 'null' }
  | { k: 'heap'; alloc: number; off: number }   // off counts ints from the start of the payload
  | { k: 'stack'; name: string };

export type DiagKind =
  | 'double-free' | 'invalid-free' | 'free-middle' | 'use-after-free' | 'overflow' | 'null-deref'
  | 'uninit-read' | 'leak' | 'realloc-leak' | 'leak-at-exit' | 'alloc-failed' | 'free-null';

export type Diag = { kind: DiagKind; severity: 'error' | 'warn' | 'info'; text: string; asan?: string };

/** What AddressSanitizer (with LeakSanitizer) prints for each class of error. Undefined: ASan does not report it. */
export const ASAN_REPORT: Partial<Record<DiagKind, string>> = {
  'double-free': 'attempting double-free',
  'invalid-free': 'attempting free on address which was not malloc()-ed',
  'free-middle': 'attempting free on address which was not malloc()-ed',
  'use-after-free': 'heap-use-after-free',
  'overflow': 'heap-buffer-overflow',
  'null-deref': 'SEGV on unknown address',
  'leak': 'detected memory leaks',
  'realloc-leak': 'detected memory leaks',
  'leak-at-exit': 'detected memory leaks',
};

export type Alloc = {
  id: number; start: number; size: number; req: number; status: 'live' | 'freed';
  cells: (number | null)[];     // payload as ints; null = uninitialised
  how: 'malloc' | 'calloc' | 'realloc';
  freedBy?: string;             // the C line that freed it
};

export type BlockView = {
  start: number; size: number; free: boolean;
  alloc?: { id: number; req: number; cells: (number | null)[]; how: Alloc['how'] };
  pointedBy: string[];
};

export type VarView = { name: string; val: PtrVal; text: string; dangling: boolean };

export type Step = {
  op?: Op; c: string; note: string; diags: Diag[];
  read?: { value: number | null };
  blocks: BlockView[]; vars: VarView[];
  changed: string[];             // variables whose value changed in this step
};

export type RunResult = { steps: Step[]; ptrs: string[]; stackInts: string[] };

const blockSize = (n: number) => HEADER + Math.max(ALIGN, Math.ceil(n / ALIGN) * ALIGN);
const hex = (n: number) => `0x${n.toString(16).padStart(2, '0')}`;
export const addrText = (payload: number) => `heap+${hex(payload)}`;
const B = (n: number) => `${n} byte${n === 1 ? '' : 's'}`;

/** The C statement for one operation (pointers are `int *`, declared before the first line). */
export function cLine(op: Op, opts: { realFailure?: boolean } = {}): string {
  switch (op.k) {
    case 'malloc': return `${op.p} = malloc(${op.n});`;
    case 'calloc': return `${op.p} = calloc(${op.count}, ${op.size});`;
    case 'realloc':
      if (op.fail && opts.realFailure) return `${op.p} = realloc(${op.src}, SIZE_MAX / 2);  /* too big: fails */`;
      return `${op.p} = realloc(${op.src}, ${op.n});${op.fail ? '  /* suppose this fails */' : ''}`;
    case 'free': return `free(${op.p});`;
    case 'write': return `${op.p}[${op.i}] = ${op.v};`;
    case 'read': return `printf("%d\\n", ${op.p}[${op.i}]);`;
    case 'assign': return op.off ? `${op.p} = ${op.src} + ${op.off};` : `${op.p} = ${op.src};`;
    case 'null': return `${op.p} = NULL;`;
    case 'addr': return `${op.p} = &${op.of};`;
  }
}

function names(ops: Op[]) {
  const ptrs: string[] = [], ints: string[] = [];
  const add = (a: string[], n: string) => { if (!a.includes(n)) a.push(n); };
  for (const op of ops) {
    add(ptrs, op.p);
    if (op.k === 'realloc' || op.k === 'assign') add(ptrs, op.src);
    if (op.k === 'addr') add(ints, op.of);
  }
  return { ptrs, ints };
}

/** The whole operation list as a C program. With realFailure a forced realloc failure asks for SIZE_MAX / 2 bytes. */
export function toC(ops: Op[], opts: { realFailure?: boolean } = {}): string {
  const { ptrs, ints } = names(ops);
  const L = ['#include <stdio.h>', '#include <stdlib.h>'];
  if (opts.realFailure && ops.some(o => o.k === 'realloc' && o.fail)) L.push('#include <stdint.h>');
  L.push('', 'int main(void) {');
  for (const x of ints) L.push(`    int ${x} = 0;`);
  if (ptrs.length) L.push(`    int ${ptrs.map(p => `*${p} = NULL`).join(', ')};`);
  for (const op of ops) L.push(`    ${cLine(op, opts)}`);
  for (const x of ints) L.push(`    (void)${x};`);
  L.push('    return 0;', '}', '');
  return L.join('\n');
}

/** Run the operations. steps[0] is the state before the first line; the last step is the end of main (leak check). */
export function run(ops: Op[]): RunResult {
  const { ptrs, ints } = names(ops);
  const vars = new Map<string, PtrVal>(ptrs.map(p => [p, { k: 'null' }]));
  const allocs: Alloc[] = [];
  // the heap's layout: in-use blocks carry an alloc id, free blocks do not
  let layout: { start: number; size: number; alloc?: number }[] = [{ start: 0, size: HEAP_SIZE }];
  const steps: Step[] = [];

  const A = (id: number) => allocs[id - 1];
  const name = (a: Alloc) => `block #${a.id}`;
  const refs = (id: number) => ptrs.filter(p => { const v = vars.get(p)!; return v.k === 'heap' && v.alloc === id; });
  const reachable = () => new Set(allocs.filter(a => a.status === 'live' && refs(a.id).length > 0).map(a => a.id));

  const describe = (v: PtrVal): { text: string; dangling: boolean } => {
    if (v.k === 'null') return { text: 'NULL', dangling: false };
    if (v.k === 'stack') return { text: `&${v.name} (a stack variable, not heap memory)`, dangling: false };
    const a = A(v.alloc);
    const where = `${addrText(a.start + HEADER + v.off * INT_SIZE)}${v.off ? `, ${v.off} int${v.off === 1 ? '' : 's'} into ${name(a)}` : ''}`;
    if (a.status === 'freed') return { text: `${where}: dangling, ${name(a)} was freed`, dangling: true };
    return { text: v.off ? where : `${where} (${name(a)}, ${B(a.req)})`, dangling: false };
  };

  const merge = () => {
    const out: typeof layout = [];
    for (const b of layout) {
      const last = out[out.length - 1];
      if (last && last.alloc === undefined && b.alloc === undefined) last.size += b.size;
      else out.push({ ...b });
    }
    layout = out;
  };
  const place = (i: number, size: number, id: number) => {   // put alloc id into free block i, splitting it
    const b = layout[i];
    const rest = b.size - size;
    const used = rest >= HEADER + ALIGN ? size : b.size;
    layout.splice(i, 1, { start: b.start, size: used, alloc: id }, ...(rest >= HEADER + ALIGN ? [{ start: b.start + size, size: rest }] : []));
    return { start: b.start, size: used };
  };
  const firstFit = (n: number) => layout.findIndex(b => b.alloc === undefined && b.size >= blockSize(n));
  const newAlloc = (n: number, how: Alloc['how'], zero: boolean): Alloc | null => {
    const i = firstFit(n);
    if (i < 0) return null;
    const id = allocs.length + 1;
    const { start, size } = place(i, blockSize(n), id);
    const a: Alloc = { id, start, size, req: n, status: 'live', how, cells: Array((size - HEADER) / INT_SIZE).fill(zero ? 0 : null) };
    allocs.push(a);
    return a;
  };
  const release = (a: Alloc, by: string) => {
    a.status = 'freed'; a.freedBy = by;
    layout = layout.map(b => (b.alloc === a.id ? { start: b.start, size: b.size } : b));
    merge();
  };

  const snapshot = (step: Omit<Step, 'blocks' | 'vars' | 'changed'>, before: Map<string, PtrVal>) => {
    const blocks: BlockView[] = layout.map(b => {
      if (b.alloc === undefined) return { start: b.start, size: b.size, free: true, pointedBy: [] };
      const a = A(b.alloc);
      return { start: b.start, size: b.size, free: false, alloc: { id: a.id, req: a.req, cells: [...a.cells], how: a.how }, pointedBy: refs(a.id) };
    });
    const vv: VarView[] = ptrs.map(p => ({ name: p, val: vars.get(p)!, ...describe(vars.get(p)!) }));
    const changed = ptrs.filter(p => JSON.stringify(before.get(p)) !== JSON.stringify(vars.get(p)));
    steps.push({ ...step, blocks, vars: vv, changed });
  };

  snapshot({ c: '/* program starts: every pointer is NULL, the heap is one free block */', note: `The heap is one free block of ${B(HEAP_SIZE)} (a ${HEADER}-byte header and ${HEAP_SIZE - HEADER} bytes of space).`, diags: [] }, new Map(vars));

  // Check a pointer before it is used to reach memory. Returns the live alloc, or a diagnostic.
  const deref = (p: string, i: number, write: boolean): { a: Alloc; cell: number } | Diag => {
    const v = vars.get(p)!;
    const acc = write ? 'write to' : 'read';
    if (v.k === 'null') return { kind: 'null-deref', severity: 'error', asan: ASAN_REPORT['null-deref'], text: `\`${p}\` is NULL, so \`${p}[${i}]\` would ${acc} address ${i * INT_SIZE}. That is not your memory: a real program crashes (segmentation fault). Always check what malloc returned.` };
    if (v.k === 'stack') return { a: null as never, cell: -1 }; // handled by caller: stack ints are not modelled as heap
    const a = A(v.alloc);
    const cell = v.off + i;
    if (a.status === 'freed') {
      return { kind: 'use-after-free', severity: 'error', asan: ASAN_REPORT['use-after-free'], text: `Use after free: \`${p}\` still holds the address of ${name(a)}, but that block was freed by \`${a.freedBy}\`. The memory now belongs to the allocator (it may already be reused for something else), so this ${write ? 'write would corrupt it' : 'read gives garbage'}. The model skips it.` };
    }
    const lo = cell * INT_SIZE, hi = lo + INT_SIZE;
    if (cell < 0 || hi > a.req) {
      const valid = Math.floor(a.req / INT_SIZE);
      const where = cell < 0 ? `before the start of ${name(a)}, into its header` : hi <= a.size - HEADER ? `past the ${B(a.req)} you asked for (into the allocator's padding)` : `past the end of ${name(a)}, into the next block's header`;
      return { kind: 'overflow', severity: 'error', asan: ASAN_REPORT['overflow'], text: `Out of bounds: \`${p}[${i}]\` is bytes ${lo}..${hi - 1} of ${name(a)}, ${where}. Only ${valid === 0 ? 'no' : `\`[0]\`..\`[${valid - 1}]\``} ${valid === 1 ? 'is' : 'are'} valid for ${B(a.req)} (${INT_SIZE} bytes per int). It is undefined behaviour even when nothing seems to break; the model skips the ${write ? 'write' : 'read'}.` };
    }
    return { a, cell };
  };

  for (const op of ops) {
    const before = new Map(vars);
    const live0 = reachable();
    const c = cLine(op);
    const diags: Diag[] = [];
    let note = '';
    let read: Step['read'];

    const allocNote = (a: Alloc) => `${op.k === 'calloc' ? 'calloc' : 'malloc'} found the first free block big enough and gave \`${op.p}\` ${name(a)} at ${addrText(a.start + HEADER)}: ${B(a.req)} requested, ${B(a.size - HEADER)} of space after a ${HEADER}-byte header.`;
    const failNote = (n: number) => `There is no free block with room for ${B(n)} (plus a header), so it returns NULL.`;

    switch (op.k) {
      case 'malloc':
      case 'calloc': {
        const n = op.k === 'malloc' ? op.n : op.count * op.size;
        const a = n <= MAX_REQUEST ? newAlloc(n, op.k, op.k === 'calloc') : null;
        if (a) {
          vars.set(op.p, { k: 'heap', alloc: a.id, off: 0 });
          note = allocNote(a) + (op.k === 'calloc' ? ` calloc sets all ${op.count} × ${op.size} = ${B(n)} to zero.` : ' malloc does not clear it: the contents are uninitialised.');
        } else {
          vars.set(op.p, { k: 'null' });
          note = failNote(n);
          diags.push({ kind: 'alloc-failed', severity: 'info', text: `${op.k} returned NULL (out of memory in this ${HEAP_SIZE}-byte heap). Using \`${op.p}\` without checking for NULL would crash.` });
        }
        break;
      }
      case 'realloc': {
        const v = vars.get(op.src)!;
        if (v.k === 'null') {
          const a = op.fail ? null : newAlloc(op.n, 'realloc', false);
          if (a) { vars.set(op.p, { k: 'heap', alloc: a.id, off: 0 }); note = `realloc(NULL, n) behaves like malloc(n). ${allocNote(a)}`; }
          else { vars.set(op.p, { k: 'null' }); note = op.fail ? 'This realloc is forced to fail: it returns NULL.' : failNote(op.n); }
          break;
        }
        if (v.k === 'stack') {
          diags.push({ kind: 'invalid-free', severity: 'error', asan: ASAN_REPORT['invalid-free'], text: `\`${op.src}\` points to the stack variable \`${v.name}\`, not to memory from malloc. realloc may only be given NULL or a pointer that malloc, calloc or realloc returned. Undefined behaviour; the model skips it.` });
          break;
        }
        const a = A(v.alloc);
        if (a.status === 'freed') {
          diags.push({ kind: 'double-free', severity: 'error', asan: ASAN_REPORT['double-free'], text: `${name(a)} was already freed by \`${a.freedBy}\`. realloc would have to free it again (a double free). Undefined behaviour; the model skips it.` });
          break;
        }
        if (v.off !== 0) {
          diags.push({ kind: 'free-middle', severity: 'error', asan: ASAN_REPORT['free-middle'], text: `\`${op.src}\` points ${v.off * INT_SIZE} bytes into ${name(a)}, not to its start. realloc needs exactly the address malloc returned. Undefined behaviour; the model skips it.` });
          break;
        }
        if (op.fail || op.n > MAX_REQUEST) {
          vars.set(op.p, { k: 'null' });
          note = `realloc failed and returned NULL. ${name(a)} was NOT freed and still holds its data.`;
          if (op.p === op.src && live0.has(a.id) && refs(a.id).length === 0) {
            diags.push({ kind: 'realloc-leak', severity: 'error', asan: ASAN_REPORT['realloc-leak'], text: `Leak: \`${op.p} = realloc(${op.p}, …)\` overwrote the only pointer to ${name(a)} with NULL. The block is still allocated but nothing points to it, so it can never be freed. Write \`tmp = realloc(${op.p}, …)\` and only copy \`tmp\` into \`${op.p}\` when it is not NULL.` });
          }
          break;
        }
        const idx = layout.findIndex(b => b.alloc === a.id);
        const need = blockSize(op.n);
        const next = layout[idx + 1];
        const oldReq = a.req;
        if (need <= a.size) {
          // shrink (or same size) in place; give back the tail if it can form a block
          const rest = a.size - need;
          if (rest >= HEADER + ALIGN) {
            layout.splice(idx, 1, { start: a.start, size: need, alloc: a.id }, { start: a.start + need, size: rest });
            merge();
            a.size = need; a.cells = a.cells.slice(0, (need - HEADER) / INT_SIZE);
          }
          a.req = op.n;
          note = `The new size fits in the block ${op.n < oldReq ? 'it already has, so realloc shrinks it in place' : 'it already has (the payload was rounded up), so realloc keeps it in place'}. Same address.`;
        } else if (next && next.alloc === undefined && a.size + next.size >= need) {
          const total = a.size + next.size;
          const rest = total - need;
          const size = rest >= HEADER + ALIGN ? need : total;
          layout.splice(idx, 2, { start: a.start, size, alloc: a.id }, ...(rest >= HEADER + ALIGN ? [{ start: a.start + need, size: rest }] : []));
          a.cells = [...a.cells, ...Array((size - a.size) / INT_SIZE).fill(null)];
          a.size = size; a.req = op.n;
          note = `The block right after ${name(a)} is free and big enough, so realloc grows it in place: same address, the old contents stay where they are, the new part is uninitialised.`;
        } else {
          const b = newAlloc(op.n, 'realloc', false);
          if (!b) {
            vars.set(op.p, { k: 'null' });
            note = `${failNote(op.n)} ${name(a)} was NOT freed and still holds its data.`;
            if (op.p === op.src && refs(a.id).length === 0) {
              diags.push({ kind: 'realloc-leak', severity: 'error', asan: ASAN_REPORT['realloc-leak'], text: `Leak: realloc failed and \`${op.p} = realloc(${op.p}, …)\` overwrote the only pointer to ${name(a)} with NULL. The block can never be freed. Use a temporary pointer for the result.` });
            }
            break;
          }
          const keep = Math.floor(Math.min(oldReq, op.n) / INT_SIZE);
          for (let i = 0; i < keep; i++) b.cells[i] = a.cells[i];
          release(a, c);
          vars.set(op.p, { k: 'heap', alloc: b.id, off: 0 });
          note = `There is no room to grow ${name(a)} in place, so realloc allocated ${name(b)} at ${addrText(b.start + HEADER)}, copied ${B(Math.min(oldReq, op.n))} into it and freed ${name(a)}. The address changed: any other pointer to ${name(a)} is now dangling.`;
          const stale = refs(a.id);
          if (stale.length) diags.push({ kind: 'use-after-free', severity: 'warn', text: `${stale.map(s => `\`${s}\``).join(', ')} still ${stale.length === 1 ? 'holds' : 'hold'} the old address, which realloc just freed. Using ${stale.length === 1 ? 'it' : 'them'} now would be a use after free.` });
          break;
        }
        vars.set(op.p, { k: 'heap', alloc: a.id, off: 0 });
        break;
      }
      case 'free': {
        const v = vars.get(op.p)!;
        if (v.k === 'null') { note = 'free(NULL) does nothing; it is always safe.'; diags.push({ kind: 'free-null', severity: 'info', text: 'free(NULL) is allowed and does nothing.' }); break; }
        if (v.k === 'stack') { diags.push({ kind: 'invalid-free', severity: 'error', asan: ASAN_REPORT['invalid-free'], text: `Invalid free: \`${op.p}\` points to the stack variable \`${v.name}\`, which was never allocated with malloc. Only pass free a pointer that malloc, calloc or realloc returned. Undefined behaviour (glibc usually aborts with "free(): invalid pointer"); the model skips it.` }); break; }
        const a = A(v.alloc);
        if (a.status === 'freed') { diags.push({ kind: 'double-free', severity: 'error', asan: ASAN_REPORT['double-free'], text: `Double free: ${name(a)} was already freed by \`${a.freedBy}\`. Freeing it twice can corrupt the allocator's lists (glibc often aborts with "free(): double free detected"). Undefined behaviour; the model skips it. Setting a pointer to NULL right after free makes a second free harmless.` }); break; }
        if (v.off !== 0) { diags.push({ kind: 'free-middle', severity: 'error', asan: ASAN_REPORT['free-middle'], text: `Invalid free: \`${op.p}\` points ${v.off * INT_SIZE} bytes into ${name(a)}, not to its start. free needs exactly the address malloc returned, because the header sits just before it. Undefined behaviour; the model skips it.` }); break; }
        release(a, c);
        const others = refs(a.id).filter(o => o !== op.p);
        note = `${name(a)} goes back to the allocator and is merged with any free neighbours. \`${op.p}\` still holds the old address (free cannot change it): it is now dangling.`;
        if (others.length) note += ` So ${others.length === 1 ? 'is' : 'are'} ${others.map(o => `\`${o}\``).join(', ')}.`;
        break;
      }
      case 'write':
      case 'read': {
        const v = vars.get(op.p)!;
        if (v.k === 'stack') {
          if (op.i === 0) { note = `\`${op.p}[0]\` is the stack variable \`${v.name}\`; the lab does not track stack values.`; break; }
          diags.push({ kind: 'overflow', severity: 'error', asan: 'stack-buffer-overflow', text: `\`${op.p}\` points to the single int \`${v.name}\`; \`${op.p}[${op.i}]\` is outside it. The model skips it.` });
          break;
        }
        const r = deref(op.p, op.i, op.k === 'write');
        if ('kind' in r) { diags.push(r); if (op.k === 'read') read = { value: null }; break; }
        if (op.k === 'write') {
          r.a.cells[r.cell] = op.v;
          note = `Stores ${op.v} in the int at byte offset ${r.cell * INT_SIZE} of ${name(r.a)}.`;
        } else {
          const x = r.a.cells[r.cell];
          read = { value: x };
          if (x === null) {
            note = `Reads the int at byte offset ${r.cell * INT_SIZE} of ${name(r.a)}: it was never written.`;
            diags.push({ kind: 'uninit-read', severity: 'warn', text: `Uninitialised: ${name(r.a)} came from ${r.a.how === 'calloc' ? 'calloc' : `${r.a.how}, which does not clear memory`}, and \`${op.p}[${op.i}]\` was never written. Its value is indeterminate: whatever bytes happened to be there. AddressSanitizer does not report this (Valgrind and MemorySanitizer do). Use calloc, or write before you read.` });
          } else note = `Reads the int at byte offset ${r.cell * INT_SIZE} of ${name(r.a)}: ${x}${r.a.how === 'calloc' && x === 0 ? ' (calloc set it to zero)' : ''}.`;
        }
        break;
      }
      case 'assign': {
        const v = vars.get(op.src)!;
        const off = op.off ?? 0;
        if (off !== 0 && v.k === 'null') { diags.push({ kind: 'null-deref', severity: 'warn', text: `Arithmetic on a NULL pointer is undefined behaviour; \`${op.p}\` is set to NULL in the model.` }); vars.set(op.p, { k: 'null' }); break; }
        if (off !== 0 && v.k === 'stack') { vars.set(op.p, v); note = 'The lab does not model offsets into stack variables.'; break; }
        vars.set(op.p, v.k === 'heap' ? { ...v, off: v.off + off } : v);
        note = v.k === 'heap'
          ? `\`${op.p}\` now holds ${off ? `an address ${off * INT_SIZE} bytes past` : 'the same address as'} \`${op.src}\`. Copying a pointer does not copy the block: both names lead to ${name(A(v.alloc))} (aliasing).`
          : `\`${op.p}\` is now ${describe(v).text}.`;
        break;
      }
      case 'null': vars.set(op.p, { k: 'null' }); note = `\`${op.p}\` no longer points anywhere. This does not free anything.`; break;
      case 'addr': vars.set(op.p, { k: 'stack', name: op.of }); note = `\`${op.p}\` points to \`${op.of}\`, an int on the stack. It was not allocated with malloc.`; break;
    }

    // Leak check: a live block that was reachable before this step and is reachable no longer.
    if (!diags.some(d => d.kind === 'realloc-leak')) {
      const now = reachable();
      for (const id of live0) {
        const a = A(id);
        if (!now.has(id) && a.status === 'live') {
          diags.push({ kind: 'leak', severity: 'error', asan: ASAN_REPORT.leak, text: `Leak: no variable points to ${name(a)} (${B(a.req)}) any more, so it can never be freed. The pointer was overwritten while the block was still allocated: free it first.` });
        }
      }
    }
    snapshot({ op, c, note, diags, read }, before);
  }

  // End of main: everything still allocated is leaked.
  const left = allocs.filter(a => a.status === 'live');
  const unreachable = left.filter(a => refs(a.id).length === 0);
  const endDiags: Diag[] = left.length
    ? [{ kind: 'leak-at-exit', severity: 'error', asan: ASAN_REPORT['leak-at-exit'], text: `At exit ${left.length} block${left.length === 1 ? ' was' : 's were'} never freed: ${left.map(a => `${name(a)} (${B(a.req)})`).join(', ')}, ${left.reduce((s, a) => s + a.req, 0)} bytes in total.${unreachable.length ? ` ${unreachable.map(name).join(', ')} had already lost every pointer.` : ''} The operating system reclaims it when the process ends, but in a long-running program leaks add up. LeakSanitizer reports these as "detected memory leaks".` }]
    : [];
  snapshot({ c: 'return 0;  /* end of main */', note: left.length ? 'The program ends with memory still allocated.' : 'The program ends. Every block was freed: no leaks.', diags: endDiags }, new Map(vars));

  return { steps, ptrs, stackInts: ints };
}

/** Preset scenarios for the lab. */
export const HEAP_PRESETS: Record<string, { label: string; about: string; ops: Op[] }> = {
  basics: {
    label: 'malloc, write, free', about: 'Allocate room for 4 ints, use it, free it.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 10 }, { k: 'write', p: 'p', i: 1, v: 20 }, { k: 'read', p: 'p', i: 1 }, { k: 'read', p: 'p', i: 2 },
      { k: 'calloc', p: 'q', count: 4, size: 4 }, { k: 'read', p: 'q', i: 2 }, { k: 'free', p: 'p' }, { k: 'free', p: 'q' }],
  },
  realloc: {
    label: 'realloc: in place vs move', about: 'Growing in place needs a free neighbour; otherwise realloc moves the data.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 1 }, { k: 'write', p: 'p', i: 3, v: 4 },
      { k: 'realloc', p: 'p', src: 'p', n: 40 }, { k: 'malloc', p: 'q', n: 16 }, { k: 'assign', p: 'r', src: 'p' },
      { k: 'realloc', p: 'p', src: 'p', n: 80 }, { k: 'read', p: 'p', i: 3 }, { k: 'free', p: 'p' }, { k: 'free', p: 'q' }],
  },
  leak: {
    label: 'memory leak', about: 'Losing the only pointer to a block, including the classic p = realloc(p, n) failure.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'malloc', p: 'p', n: 32 }, { k: 'malloc', p: 'q', n: 16 }, { k: 'write', p: 'q', i: 0, v: 7 },
      { k: 'realloc', p: 'q', src: 'q', n: 64, fail: true }, { k: 'free', p: 'p' }],
  },
  'double-free': {
    label: 'double free', about: 'Freeing the same block twice, directly or through an alias.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'assign', p: 'q', src: 'p' }, { k: 'free', p: 'p' }, { k: 'free', p: 'q' }, { k: 'null', p: 'p' }, { k: 'free', p: 'p' }],
  },
  'use-after-free': {
    label: 'use after free', about: 'A dangling alias still points at memory that was freed and reused.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 42 }, { k: 'assign', p: 'q', src: 'p' }, { k: 'free', p: 'p' },
      { k: 'malloc', p: 'r', n: 16 }, { k: 'write', p: 'q', i: 0, v: 99 }, { k: 'read', p: 'q', i: 0 }, { k: 'free', p: 'r' }],
  },
  overflow: {
    label: 'buffer overflow', about: 'Writing past the size you asked for, even inside the padding.',
    ops: [{ k: 'malloc', p: 'p', n: 12 }, { k: 'write', p: 'p', i: 2, v: 3 }, { k: 'write', p: 'p', i: 3, v: 4 }, { k: 'write', p: 'p', i: 8, v: 9 },
      { k: 'write', p: 'p', i: -1, v: 0 }, { k: 'free', p: 'p' }],
  },
  'grow-in-place': {
    label: 'realloc grows in place', about: 'The block after p is free, so realloc extends p where it is: same address, nothing copied.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 1 }, { k: 'write', p: 'p', i: 3, v: 4 },
      { k: 'realloc', p: 'tmp', src: 'p', n: 48 }, { k: 'assign', p: 'p', src: 'tmp' }, { k: 'write', p: 'p', i: 8, v: 9 }, { k: 'read', p: 'p', i: 3 }, { k: 'free', p: 'p' }],
  },
  'grow-moves': {
    label: 'realloc moves the block', about: 'q sits right after p, so realloc must copy p to a new block and free the old one. Only the returned pointer is valid.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 7 }, { k: 'write', p: 'p', i: 1, v: 8 }, { k: 'malloc', p: 'q', n: 16 },
      { k: 'realloc', p: 'tmp', src: 'p', n: 64 }, { k: 'assign', p: 'p', src: 'tmp' }, { k: 'read', p: 'p', i: 1 }, { k: 'free', p: 'p' }, { k: 'free', p: 'q' }],
  },
  'realloc-fails': {
    label: 'realloc fails: the tmp pattern', about: 'The result goes to tmp. When realloc returns NULL the old block is untouched and p still owns it.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'write', p: 'p', i: 0, v: 5 }, { k: 'realloc', p: 'tmp', src: 'p', n: 64, fail: true },
      { k: 'read', p: 'p', i: 0 }, { k: 'free', p: 'p' }],
  },
  aliases: {
    label: 'two pointers, one block', about: 'q = p copies the address, not the block: both see the same ints, and the block must be freed exactly once.',
    ops: [{ k: 'malloc', p: 'p', n: 16 }, { k: 'assign', p: 'q', src: 'p' }, { k: 'write', p: 'q', i: 0, v: 42 }, { k: 'read', p: 'p', i: 0 },
      { k: 'assign', p: 'r', src: 'p', off: 2 }, { k: 'write', p: 'r', i: 0, v: 3 }, { k: 'read', p: 'p', i: 2 }, { k: 'free', p: 'p' }, { k: 'null', p: 'p' }, { k: 'null', p: 'q' }, { k: 'null', p: 'r' }],
  },
  doubling: {
    label: 'growing array: double the capacity', about: 'Capacity 2, 4, 8 ints: each full array is grown with realloc into tmp, then p = tmp. Another block q is allocated meanwhile, so the last growth has to move.',
    ops: [{ k: 'malloc', p: 'p', n: 8 }, { k: 'write', p: 'p', i: 0, v: 10 }, { k: 'write', p: 'p', i: 1, v: 20 }, { k: 'malloc', p: 'q', n: 16 },
      { k: 'realloc', p: 'tmp', src: 'p', n: 16 }, { k: 'assign', p: 'p', src: 'tmp' }, { k: 'write', p: 'p', i: 2, v: 30 }, { k: 'write', p: 'p', i: 3, v: 40 },
      { k: 'realloc', p: 'tmp', src: 'p', n: 32 }, { k: 'assign', p: 'p', src: 'tmp' }, { k: 'write', p: 'p', i: 4, v: 50 }, { k: 'read', p: 'p', i: 4 }, { k: 'free', p: 'p' }, { k: 'free', p: 'q' }],
  },
};
