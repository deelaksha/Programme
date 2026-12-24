'use client';

import { useEffect, useMemo, useState } from 'react';
import { CodeEditor, Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import { callTree, countCalls, maxDepth, type CallNode } from '@/lib/callTree';

/** One recorded step: gdb stopped before running `line`. Frames are newest first. */
type TField = { n: string; t: string; off: number; size: number; bits?: number; bit?: number };
type TVar = { n: string; t: string; v: string | null; arg?: boolean; static?: boolean; addr?: string; size?: number; esize?: number; bytes?: number[]; fields?: TField[]; union?: boolean };

/** Splits a gdb aggregate value such as `{1, 2, 3}` or `{{1, 2}, {3, 4}}` into its top-level elements. */
function splitAggregate(v: string): string[] | null {
  const s = v.trim();
  if (!s.startsWith('{') || !s.endsWith('}')) return null;
  const out: string[] = [];
  let depth = 0, cur = '', quote = '';
  for (const ch of s.slice(1, -1)) {
    if (quote) { cur += ch; if (ch === quote && !cur.endsWith('\\' + ch)) quote = ''; continue; }
    if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const charOf = (b: number) => (b === 0 ? '\\0' : b === 10 ? '\\n' : b >= 32 && b < 127 ? String.fromCharCode(b) : '·');
const addHex = (base: string, off: number) => '0x' + (BigInt(base) + BigInt(off)).toString(16);

/** Finds which recorded variable (or array element) an address falls inside, for "points to" labels. */
function pointsTo(value: string, step: TStep): string | null {
  const m = /^(?:\([^)]*\)\s*)?(0x[0-9a-f]+)/i.exec(value.trim());
  if (!m) return null;
  const a = BigInt(m[1]);
  if (a === 0n) return 'NULL';
  const all = [...step.frames.flatMap(f => f.vars.map(v => ({ v, fn: f.fn }))), ...(step.globals ?? []).map(v => ({ v, fn: '' }))];
  for (const { v, fn } of all) {
    if (!v.addr || !v.size) continue;
    const base = BigInt(v.addr), off = a - base;
    if (off < 0n || off >= BigInt(v.size)) continue;
    const where = fn && step.frames.filter(f => f.vars.some(x => x.n === v.n)).length > 1 ? ` (in ${fn})` : '';
    if (v.esize && v.t.includes('[')) {
      const i = Number(off) / v.esize;
      return Number.isInteger(i) ? `${v.n}[${i}]${where}` : `inside ${v.n}${where}`;
    }
    return off === 0n ? `${v.n}${where}` : `inside ${v.n}${where}`;
  }
  return null;
}

/** A structure or union: its members with offsets, and a byte map that shows the padding. */
function StructView({ v, prev }: { v: TVar; prev?: TVar }) {
  const vals = new Map<string, string>(), pvals = new Map<string, string>();
  for (const [m, src] of [[vals, v.v], [pvals, prev?.v]] as const)
    for (const part of splitAggregate(src ?? '') ?? []) { const i = part.indexOf(' = '); if (i > 0) m.set(part.slice(0, i), part.slice(i + 3)); }
  const fields = v.fields!, size = v.size ?? 0;
  const owner = (b: number) => fields.findIndex(f => b >= f.off && b < f.off + f.size);
  const padding = size - new Set(Array.from({ length: size }, (_, b) => b).filter(b => owner(b) >= 0)).size;
  return <div className="ct-struct">
    {!v.union && size <= 64 && <div className="ct-bytes" role="img" aria-label={`${size} bytes: ${fields.map(f => `${f.n} at offset ${f.off}, ${f.size} bytes`).join('; ')}${padding ? `; ${padding} bytes of padding` : ''}`}>
      {Array.from({ length: size }, (_, b) => { const o = owner(b); return <span key={b} className={`ct-byte ${o < 0 ? 'pad' : `c${o % 6}`}`} title={o < 0 ? `byte ${b}: padding` : `byte ${b}: ${fields[o].n}`}>{b % 4 === 0 ? b : ''}</span>; })}
    </div>}
    <table className="ct-vars"><tbody>
      {fields.map((f, i) => <tr key={f.n} className={pvals.size && pvals.get(f.n) !== vals.get(f.n) ? 'changed' : ''}>
        <td><span className={`ic-dot c${i % 6}`} aria-hidden /> <code>.{f.n}</code></td>
        <td className="muted small">{f.t}{f.bits ? ` : ${f.bits}` : ''}</td>
        <td className="muted small">{v.union ? 'offset 0' : `offset ${f.off}`}, {f.bits ? `${f.bits} bits` : `${f.size} B`}</td>
        <td className="ct-val"><code>{vals.get(f.n) ?? '?'}</code></td>
      </tr>)}
    </tbody></table>
    <small className="muted">{v.union ? `union: every member starts at offset 0 and shares the same ${size} bytes` : `sizeof = ${size} bytes${padding ? `, of which ${padding} are padding (hatched)` : ', no padding'}`}</small>
  </div>;
}

/** An array drawn as memory cells: index, value and (when recorded) address of each element. */
function ArrayCells({ v, prev }: { v: TVar; prev?: TVar }) {
  if (v.bytes) {
    const p = prev?.bytes;
    return <div className="ct-cells" role="list" aria-label={`${v.n}: ${v.bytes.length} bytes`}>
      {v.bytes.map((b, i) => <span key={i} role="listitem" className={`ct-cell ${b === 0 ? 'nul' : ''} ${p && p[i] !== b ? 'changed' : ''}`} title={`${v.n}[${i}] = ${b}${v.addr ? ` at ${addHex(v.addr, i)}` : ''}`}>
        <small>[{i}]</small><b>{charOf(b)}</b><small>{b}</small></span>)}
    </div>;
  }
  const items = splitAggregate(v.v ?? '');
  if (!items) return <code>{v.v}</code>;
  const prevItems = prev?.v ? splitAggregate(prev.v) : null;
  const rows = items.map(x => splitAggregate(x));
  if (rows.every(r => r)) {
    const prevRows = prevItems?.map(x => splitAggregate(x));
    return <div className="ct-grid" role="table" aria-label={`${v.n}: ${rows.length} rows`}>
      {rows.map((r, i) => <div key={i} role="row" className="ct-cells"><small className="ct-rowlabel">[{i}]</small>
        {r!.map((c, j) => <span key={j} role="cell" className={`ct-cell ${prevRows?.[i]?.[j] !== undefined && prevRows[i]![j] !== c ? 'changed' : ''}`} title={`${v.n}[${i}][${j}] = ${c}`}><small>[{j}]</small><b>{c}</b></span>)}
      </div>)}
    </div>;
  }
  return <div className="ct-cells" role="list" aria-label={`${v.n}: ${items.length} elements`}>
    {items.map((c, i) => <span key={i} role="listitem" className={`ct-cell ${prevItems && prevItems[i] !== undefined && prevItems[i] !== c ? 'changed' : ''}`} title={`${v.n}[${i}] = ${c}${v.addr && v.esize ? ` at ${addHex(v.addr, i * v.esize)}` : ''}`}>
      <small>[{i}]</small><b>{c}</b>{v.addr && v.esize ? <small className="ct-addr">{addHex(v.addr, i * v.esize).slice(-4)}</small> : null}</span>)}
  </div>;
}
type TFrame = { fn: string; line: number; vars: TVar[] };
type TStep = { line: number; frames: TFrame[]; out: string; globals?: TVar[]; watch?: { e: string; v: string }[] };
export type TraceData = { steps: TStep[]; truncated: boolean; out: string; status: number | null; env?: string };

/** What happened between two steps, in words. */
function event(prev: TStep | undefined, s: TStep) {
  if (!prev) return `The program starts: \`main\` is called and stops before line ${s.line}.`;
  const d = s.frames.length - prev.frames.length;
  if (d > 0) {
    const args = s.frames[0].vars.filter(v => v.arg).map(v => `${v.n} = ${v.v}`).join(', ');
    return `Line ${prev.line} calls \`${s.frames[0].fn}(${args})\`: a new frame is pushed on the call stack.`;
  }
  if (d < 0) return `\`${prev.frames[0].fn}\` returns: its frame is removed and \`${s.frames[0].fn}\` continues at line ${s.line}.`;
  if (s.line < prev.line) return `Execution jumps back from line ${prev.line} to line ${s.line}.`;
  if (s.line > prev.line + 1) return `Line ${prev.line} ran; execution skips to line ${s.line}.`;
  return `Line ${prev.line} ran.`;
}

/** Steps through one gdb trace of `code`: the line about to run, the call stack with its variables, and the output so far. */
export function TraceView({ data, code, note = 'Every state above was recorded by stepping the compiled program (gcc -O0 -g) line by line in gdb; addresses are from that run and differ on yours.' }: { data: TraceData; code: string; note?: string }) {
  const [k, setK] = useState(0);
  useEffect(() => setK(0), [data]);
  const lines = useMemo(() => code.split('\n'), [code]);
  const steps = data.steps;
  const s = steps[Math.min(k, steps.length - 1)];
  const prev = k > 0 ? steps[k - 1] : undefined;
  // How many times execution has stopped on this line so far (loop iterations, repeated calls).
  const visits = useMemo(() => (s ? steps.slice(0, k + 1).filter(x => x.line === s.line && x.frames.length === s.frames.length).length : 0), [steps, k, s]);
  const changed = (fi: number, v: TVar) => {
    const pf = prev && prev.frames.length === s.frames.length ? prev.frames[fi] : undefined;
    const pv = pf?.vars.find(x => x.n === v.n);
    return !!pv && pv.v !== v.v && v.v !== null;
  };
  const tree = useMemo(() => callTree(steps), [steps]);
  const [showTree, setShowTree] = useState(false);
  if (!s) return <p className="muted small">The program ended before reaching a line of main (no steps).</p>;
  return <>
        <StepControls step={k} count={steps.length} onStep={setK} label="Step" />
        <p className="codetrace-event" aria-live="polite"><Inline text={event(prev, s)} />{visits > 1 && <span className="muted"> (stop {visits} on this line)</span>}</p>
        <div className="codetrace-grid">
          <pre className="codetrace-code" aria-label="Source code; the highlighted line runs next" tabIndex={0}>
            {lines.map((l, i) => {
              const n = i + 1, on = n === s.line, inCaller = !on && s.frames.slice(1).some(f => f.line === n);
              return <div key={i} className={`ct-line ${on ? 'on' : ''} ${inCaller ? 'caller' : ''}`} aria-current={on ? 'step' : undefined}>
                <span className="ct-n">{n}</span><span className="ct-arrow" aria-hidden>{on ? '▶' : inCaller ? '↳' : ''}</span><code><Highlighted code={l || ' '} /></code>
              </div>;
            })}
          </pre>
          <div className="codetrace-side">
            <div className="exprlab-h">Call stack (newest on top)</div>
            {s.frames.map((f, fi) => (
              <div key={fi} className={`ct-frame ${fi === 0 ? 'on' : ''}`}>
                <div className="ct-frame-head"><code>{f.fn}</code> <span className="muted small">line {f.line}</span></div>
                {f.vars.length === 0 ? <div className="muted small">no variables</div> : (
                  <table className="ct-vars"><tbody>
                    {f.vars.map(v => (
                      <tr key={v.n} className={changed(fi, v) ? 'changed' : ''}>
                        <td><code>{v.n}</code>{v.arg && <span className="muted small"> param</span>}{v.static && <span className="muted small"> static</span>}</td>
                        <td className="muted small">{v.t}</td>
                        <td className="ct-val">{v.v === null ? <span className="muted" title="the declaration has not run yet">not set yet</span>
                          : v.fields ? <StructView v={v} prev={prev && prev.frames.length === s.frames.length ? prev.frames[fi]?.vars.find(x => x.n === v.n) : undefined} />
                          : v.t.includes('[') ? <ArrayCells v={v} prev={prev && prev.frames.length === s.frames.length ? prev.frames[fi]?.vars.find(x => x.n === v.n) : undefined} />
                          : <code>{v.v}</code>}{v.t.trim().endsWith('*') && v.v && (() => { const to = pointsTo(v.v, s); return to && <span className="ct-ptr" title="where this pointer points, in the recorded run"> → {to}</span>; })()}
                          {v.addr && !v.t.includes('[') && <small className="ct-addr" title="address in this recorded run"> @{v.addr}</small>}
                          {v.addr && v.t.includes('[') && <small className="ct-addr" title="address of element 0 in this recorded run"> starts at {v.addr}</small>}</td>
                      </tr>
                    ))}
                  </tbody></table>
                )}
              </div>
            ))}
            {s.globals && <>
              <div className="exprlab-h">Globals and statics</div>
              <table className="ct-vars"><tbody>{s.globals.map(v => <tr key={v.n}><td><code>{v.n}</code></td><td className="muted small">{v.t}</td><td className="ct-val"><code>{v.v}</code></td></tr>)}</tbody></table>
            </>}
            {s.watch && <>
              <div className="exprlab-h">Watched expressions (evaluated by gdb)</div>
              <table className="ct-vars"><tbody>{s.watch.map(w => {
                const pw = prev?.watch?.find(x => x.e === w.e);
                const items = splitAggregate(w.v);
                return <tr key={w.e} className={pw && pw.v !== w.v ? 'changed' : ''}><td><code>{w.e}</code></td>
                  <td className="ct-val">{items ? <ArrayCells v={{ n: w.e, t: '[]', v: w.v }} prev={pw ? { n: w.e, t: '[]', v: pw.v } : undefined} /> : <code>{w.v}</code>}
                    {/^(?:\([^)]*\)\s*)?0x[0-9a-f]+/i.test(w.v) && (() => { const to = pointsTo(w.v, s); return to && <span className="ct-ptr"> → {to}</span>; })()}</td></tr>;
              })}</tbody></table>
            </>}
            <div className="exprlab-h">Output so far</div>
            <pre className="ct-out">{s.out || <span className="muted">(nothing yet)</span>}</pre>
          </div>
        </div>
        {tree && tree.kids.length > 0 && <>
          <button className="ghost small" onClick={() => setShowTree(v => !v)} aria-expanded={showTree}>{showTree ? 'Hide' : 'Show'} the call tree ({countCalls(tree) - 1} call{countCalls(tree) === 2 ? '' : 's'}, deepest stack {maxDepth(tree)} frames)</button>
          {showTree && <div className="ct-tree" aria-label="Call tree: every function call in this run; the calls active at this step are highlighted">
            <CallTreeNode n={tree} k={k} onStep={setK} />
            <p className="small muted">Each box is one call, with the arguments it received. Calls on the current call stack are highlighted; select a call to jump to the step where it starts.</p>
          </div>}
        </>}
        <p className="small muted">
          {k === steps.length - 1 && (data.truncated ? `The recording stops after ${steps.length} steps (the step limit); the real program continues.` : `The program then returns from main with exit status ${data.status ?? 'unknown'}.`)}{' '}
          {note}
        </p>
  </>;
}

export function CodeTrace({ id, title, code, stdin, args, explain }: { id: string; title: string; code: string; stdin?: string; args?: string; explain?: string }) {
  const [data, setData] = useState<TraceData | null>(null);
  const [failed, setFailed] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`/traces/${encodeURIComponent(id)}.json`).then(r => (r.ok ? r.json() : Promise.reject())).then(d => live && setData(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [id]);

  return (
    <section className="viz codetrace" aria-label={`Trace: ${title}`}>
      <div className="codetrace-title"><b>{title}</b> <span className="badge">recorded with gdb</span></div>
      {explain && <p className="small"><Inline text={explain} /></p>}
      {failed && <p className="bit-warn">The recorded trace could not be loaded. Open the program in the editor to run it.</p>}
      {!data && !failed && <p className="muted small">Loading the recorded trace…</p>}
      {data && <TraceView data={data} code={code} />}
      <button className="ghost" onClick={() => setEdit(e => !e)} aria-expanded={edit}>{edit ? 'Hide the editor' : 'Edit and run this program'}</button>
      {edit && <CodeEditor id={`trace:${id}`} lessonId="lab" initialCode={code} initialStdin={stdin} initialArgs={args} expected={data?.out} />}
    </section>
  );
}

function CallTreeNode({ n, k, onStep }: { n: CallNode; k: number; onStep: (k: number) => void }) {
  const active = k >= n.from && k <= n.to;
  return <div className={`ct-tnode ${active ? 'on' : ''} ${k > n.to ? 'done' : ''}`}>
    <button className="ct-tcall" onClick={() => onStep(n.from)} aria-current={active ? 'true' : undefined} title={`steps ${n.from + 1} to ${n.to + 1}`}>
      <code>{n.fn}({n.args})</code>{k > n.to && <small className="muted"> returned</small>}
    </button>
    {n.kids.length > 0 && <div className="ct-tkids">{n.kids.map((c, i) => <CallTreeNode key={i} n={c} k={k} onStep={onStep} />)}</div>}
  </div>;
}
