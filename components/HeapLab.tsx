'use client';

import { useMemo, useState } from 'react';
import { HEADER, HEAP_PRESETS, HEAP_SIZE, INT_SIZE, MAX_REQUEST, addrText, cLine, run, type BlockView, type Diag, type Op } from '@/lib/heapSim';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

const PTRS = ['p', 'q', 'r', 'tmp'];
type Kind = 'malloc' | 'calloc' | 'realloc' | 'free' | 'write' | 'read' | 'assign' | 'offset' | 'null' | 'addr';
const KINDS: { k: Kind; label: string }[] = [
  { k: 'malloc', label: 'p = malloc(n)' }, { k: 'calloc', label: 'p = calloc(count, size)' }, { k: 'realloc', label: 'p = realloc(q, n)' },
  { k: 'free', label: 'free(p)' }, { k: 'write', label: 'p[i] = v' }, { k: 'read', label: 'read p[i]' },
  { k: 'assign', label: 'p = q (alias)' }, { k: 'offset', label: 'p = q + k' }, { k: 'null', label: 'p = NULL' }, { k: 'addr', label: 'p = &x (stack)' },
];
const DIAG_LABEL: Record<Diag['kind'], string> = {
  'double-free': 'double free', 'invalid-free': 'invalid free', 'free-middle': 'invalid free', 'use-after-free': 'use after free', overflow: 'out of bounds',
  'null-deref': 'NULL dereference', 'uninit-read': 'uninitialised read', leak: 'memory leak', 'realloc-leak': 'realloc leak', 'leak-at-exit': 'leaked at exit',
  'alloc-failed': 'allocation failed', 'free-null': 'free(NULL)',
};
const SEV = { error: 'bad', warn: 'warn', info: 'plain' } as const;

function Num({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return <label>{label} <input type="number" value={value} min={min} max={max} onChange={e => set(Math.max(min, Math.min(max, Math.trunc(+e.target.value || 0))))} /></label>;
}
function Ptr({ label, value, set }: { label: string; value: string; set: (s: string) => void }) {
  return <label>{label} <select value={value} onChange={e => set(e.target.value)}>{PTRS.map(p => <option key={p}>{p}</option>)}</select></label>;
}

/** Pick an operation and its operands, then add it to the program. */
function Builder({ onAdd }: { onAdd: (op: Op) => void }) {
  const [kind, setKind] = useState<Kind>('malloc');
  const [p, setP] = useState('p'), [src, setSrc] = useState('p');
  const [n, setN] = useState(16), [count, setCount] = useState(4), [size, setSize] = useState(4);
  const [i, setI] = useState(0), [v, setV] = useState(1), [off, setOff] = useState(1), [fail, setFail] = useState(false);
  const op = (): Op => {
    switch (kind) {
      case 'malloc': return { k: 'malloc', p, n };
      case 'calloc': return { k: 'calloc', p, count, size };
      case 'realloc': return { k: 'realloc', p, src, n, ...(fail ? { fail: true } : {}) };
      case 'free': return { k: 'free', p };
      case 'write': return { k: 'write', p, i, v };
      case 'read': return { k: 'read', p, i };
      case 'assign': return { k: 'assign', p, src };
      case 'offset': return { k: 'assign', p, src, off };
      case 'null': return { k: 'null', p };
      case 'addr': return { k: 'addr', p, of: 'x' };
    }
  };
  return (
    <form className="hl-builder" onSubmit={e => { e.preventDefault(); onAdd(op()); }} aria-label="Add an operation">
      <label>Operation <select value={kind} onChange={e => setKind(e.target.value as Kind)}>{KINDS.map(o => <option key={o.k} value={o.k}>{o.label}</option>)}</select></label>
      <Ptr label={kind === 'free' || kind === 'write' || kind === 'read' ? 'pointer' : 'result into'} value={p} set={setP} />
      {(kind === 'realloc' || kind === 'assign' || kind === 'offset') && <Ptr label="from" value={src} set={setSrc} />}
      {(kind === 'malloc' || kind === 'realloc') && <Num label="n bytes" value={n} set={setN} min={1} max={MAX_REQUEST + 16} />}
      {kind === 'calloc' && <><Num label="count" value={count} set={setCount} min={1} max={64} /><Num label="size" value={size} set={setSize} min={1} max={64} /></>}
      {(kind === 'write' || kind === 'read') && <Num label="index i" value={i} set={setI} min={-4} max={63} />}
      {kind === 'write' && <Num label="value v" value={v} set={setV} min={-999} max={9999} />}
      {kind === 'offset' && <Num label="k ints" value={off} set={setOff} min={1} max={60} />}
      {kind === 'realloc' && <label className="hl-check"><input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} /> force it to fail</label>}
      <button type="submit" className="hl-add">Add <code>{opText(op())}</code></button>
    </form>
  );
}
const opText = (op: Op) => op.k === 'read' ? `${op.p}[${op.i}]` : op.k === 'realloc' && op.fail ? `${op.p} = realloc(${op.src}, ${op.n}) → fails` : cLine(op).replace(/;.*$/, '');

function Block({ b, hi }: { b: BlockView; hi: Set<number> }) {
  const payload = b.size - HEADER;
  if (b.free) return (
    <li className="hl-block free">
      <div className="hl-bhead"><span className="hl-tag">free</span> <span className="mono small">{addrText(b.start + HEADER)}</span> <span className="small muted">{b.size} bytes ({HEADER} header + {payload})</span></div>
    </li>
  );
  const a = b.alloc!;
  const valid = Math.floor(a.req / INT_SIZE);
  return (
    <li className={`hl-block used ${hi.has(a.id) ? 'on' : ''}`}>
      <div className="hl-bhead">
        <span className="hl-tag">block #{a.id}</span> <span className="mono small">{addrText(b.start + HEADER)}</span>{' '}
        <span className="small muted">{a.how}: asked for {a.req} B, block {b.size} B = {HEADER} header + {payload}</span>
        {b.pointedBy.length > 0 ? <span className="ct-ptr small"> ← {b.pointedBy.join(', ')}</span> : <span className="small hl-lost"> no pointer to it</span>}
      </div>
      <div className="ct-cells" role="list" aria-label={`block #${a.id} contents as ints`}>
        <span className="ct-cell hl-hdr" role="listitem" title="allocator header (size, in use)"><small>hdr</small><b>{b.size}</b></span>
        {a.cells.map((c, i) => {
          const pad = i >= valid;
          return <span key={i} role="listitem" className={`ct-cell ${pad ? 'hl-pad' : ''} ${c === null && !pad ? 'nul' : ''}`}
            aria-label={`[${i}] ${pad ? 'padding, not yours' : c === null ? 'uninitialised' : c}`}>
            <small>{pad ? 'pad' : `[${i}]`}</small><b>{pad ? '·' : c === null ? '?' : c}</b>
          </span>;
        })}
      </div>
    </li>
  );
}

/** Educational simulation of malloc, calloc, realloc and free on a 256-byte heap, with the errors AddressSanitizer finds. */
export function HeapLab({ preset = 'basics' }: { preset?: string }) {
  const start = HEAP_PRESETS[preset] ? preset : 'basics';
  const [chosen, setChosen] = useState<string | null>(start);
  const [ops, setOps] = useState<Op[]>(HEAP_PRESETS[start].ops);
  const [k, setK] = useState(0);
  const r = useMemo(() => run(ops), [ops]);
  const at = Math.min(k, r.steps.length - 1);
  const s = r.steps[at];
  const opStep = at > 0 && at <= ops.length ? at : -1;     // step i shows the state after ops[i - 1]
  const cur = s.op && s.vars.find(v => v.name === s.op!.p)?.val;
  const touched = new Set<number>(cur && cur.k === 'heap' ? [cur.alloc] : []);

  const pick = (name: string) => { setChosen(name); setOps(HEAP_PRESETS[name].ops); setK(0); };
  const edit = (next: Op[], step: number) => { setChosen(null); setOps(next); setK(step); };

  return (
    <div className="viz heaplab">
      <p className="hl-sim"><span className="badge plain">simulation</span> Educational simulation of a heap. Real allocators such as glibc malloc use different sizes, headers and placement; the errors it detects are the ones AddressSanitizer reports on real programs.</p>
      <div className="chips" role="group" aria-label="Scenarios">
        {Object.entries(HEAP_PRESETS).map(([name, p]) => <button key={name} className={`chip ${chosen === name ? 'on' : ''}`} aria-pressed={chosen === name} onClick={() => pick(name)}>{p.label}</button>)}
      </div>
      {chosen && <p className="small muted">{HEAP_PRESETS[chosen].about}</p>}
      <p className="small muted">Model: {HEAP_SIZE}-byte heap, {HEADER}-byte header before every block, sizes rounded up to 16, first fit, free blocks merged with free neighbours. Pointers are <code>int *</code>; <code>p[i]</code> is the 4-byte int at byte offset 4×i. <code>?</code> = uninitialised, <code>pad</code> = bytes the allocator added that you did not ask for.</p>

      <Builder onAdd={op => edit([...ops, op], ops.length + 1)} />
      <div className="hl-edit">
        <button className="ghost-dark" onClick={() => edit(ops.slice(0, -1), Math.min(at, ops.length))} disabled={!ops.length}>Remove last line</button>
        <button className="ghost-dark" onClick={() => edit([], 0)} disabled={!ops.length}>Clear program</button>
      </div>

      <StepControls step={at} count={r.steps.length} onStep={setK} />
      <div className="exprlab-row hl-row">
        <div>
          <div className="exprlab-h">Program</div>
          <ol className="hl-code" aria-label="The C program; the highlighted line has just run">
            <li className={at === 0 ? 'on' : ''}><button onClick={() => setK(0)} aria-current={at === 0 ? 'step' : undefined}><code>int {r.ptrs.length ? r.ptrs.map(p => `*${p} = NULL`).join(', ') : '*p = NULL'};{r.stackInts.length ? ` int ${r.stackInts.map(x => `${x} = 0`).join(', ')};` : ''}</code></button></li>
            {ops.map((op, i) => {
              const st = r.steps[i + 1];
              const worst = st.diags.find(d => d.severity === 'error') ?? st.diags.find(d => d.severity === 'warn');
              return <li key={i} className={opStep === i + 1 ? 'on' : ''}><button onClick={() => setK(i + 1)} aria-current={opStep === i + 1 ? 'step' : undefined}>
                <code>{st.c}</code>{worst && <span className={`hl-mark ${worst.severity}`}> {worst.severity === 'error' ? '✗' : '!'} {DIAG_LABEL[worst.kind]}</span>}
              </button></li>;
            })}
            <li className={at === r.steps.length - 1 ? 'on' : ''}><button onClick={() => setK(r.steps.length - 1)} aria-current={at === r.steps.length - 1 ? 'step' : undefined}><code>return 0;</code>
              {r.steps[r.steps.length - 1].diags.length > 0 && <span className="hl-mark error"> ✗ leaked at exit</span>}</button></li>
          </ol>

          <div aria-live="polite" className="hl-now">
            <div className="exprlab-h">This step</div>
            <p className="small"><code>{s.c}</code></p>
            {s.note && <p className="small"><Inline text={s.note} /></p>}
            {s.read && <p className="mono">read: {s.read.value === null ? <b>uninitialised / not read</b> : <b>{s.read.value}</b>}</p>}
            {s.diags.map((d, i) => (
              <div key={i} className={d.severity === 'info' ? 'hl-info' : 'bit-warn'}>
                <span className={`badge ${SEV[d.severity]}`}>{d.severity === 'error' ? 'Error' : d.severity === 'warn' ? 'Warning' : 'Note'}: {DIAG_LABEL[d.kind]}</span>{' '}
                <Inline text={d.text} />
                {d.asan && <p className="small">AddressSanitizer on the real program: <code>{d.asan}</code></p>}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="exprlab-h">Pointer variables (stack)</div>
          <table className="ct-vars"><tbody>
            {s.vars.length === 0 && <tr><td className="muted small">none yet</td></tr>}
            {s.vars.map(v => <tr key={v.name} className={s.changed.includes(v.name) ? 'changed' : ''}>
              <td><code>int *{v.name}</code></td>
              <td className="ct-val">{v.val.k === 'null' ? <code>NULL</code> : <span className={v.dangling ? 'hl-dangling' : 'ct-ptr'}>{v.dangling ? '⚠ ' : '→ '}<Inline text={v.text} /></span>}</td>
            </tr>)}
          </tbody></table>

          <div className="exprlab-h">Heap ({HEAP_SIZE} bytes, low addresses first)</div>
          <div className="hl-bar" aria-hidden>
            {s.blocks.map(b => <span key={b.start} className={`hl-seg ${b.free ? 'free' : 'used'}`} style={{ flexGrow: b.size }} title={`${b.free ? 'free' : `block #${b.alloc!.id}`}: ${b.size} bytes`}>
              {b.free ? 'free' : `#${b.alloc!.id}`}</span>)}
          </div>
          <ul className="hl-blocks" aria-label="Heap blocks in address order">
            {s.blocks.map(b => <Block key={b.start} b={b} hi={touched} />)}
          </ul>
        </div>
      </div>
    </div>
  );
}
