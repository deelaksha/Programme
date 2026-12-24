'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { COMMANDS, PRESETS, PROGRAMS, order, parseOps, simulate, type PresetId, type State, type Step } from '@/lib/listLab';
import { StepControls } from './StepControls';
import st from './ListLab.module.css';

type Arr = Extract<State, { kind: 'array' }>;
type Nodes = Extract<State, { kind: 'nodes' }>;

/** A sentence describing the structure, for screen readers. */
function describe(s: State): string {
  if (s.kind === 'array') {
    const cells = s.cells.map((v, i) => `[${i}] ${v ?? 'free'}`).join(', ');
    return `Array of capacity ${s.cap}${s.cap ? `: ${cells}` : ', nothing allocated'}. ${s.head === undefined ? 'size' : 'count'} ${s.size}${s.head === undefined ? '' : `, head ${s.head}`}.`;
  }
  const vars = Object.entries(s.vars).map(([k, v]) => `${k} points to ${v === null ? 'NULL' : `node #${v}`}`).join(', ');
  const seq = order(s).map(n => `#${n.id} holding ${n.value}`).join(', then ');
  return `${s.doubly ? 'Doubly linked list with sentinel S' : s.circular ? 'Circular list' : 'Linked list'}. ${vars ? vars + '. ' : ''}${seq ? `In order: ${seq}${s.circular ? ', then back to the first' : ''}.` : 'No nodes.'}`;
}

function ArrayView({ s, prev, preset }: { s: Arr; prev?: State; preset: PresetId }) {
  const p = prev?.kind === 'array' ? prev : undefined;
  if (s.cap === 0) return <p className="small muted">data = NULL: no block allocated (capacity 0).</p>;
  const ring = s.head !== undefined;
  const tail = ring ? (s.head! + s.size) % s.cap : s.size;
  return (
    <div className={st.cells}>
      {s.cells.map((v, i) => {
        const changed = !!p && (p.cap !== s.cap || p.cells[i] !== v);
        const marks = [ring && i === s.head && s.size > 0 ? 'head' : '', ring && i === tail && s.size < s.cap ? 'next free' : '',
          !ring && i === s.size ? (preset === 'stack' ? 'top' : 'size') : ''].filter(Boolean);
        return (
          <div key={i} className={st.slot}>
            <small>[{i}]</small>
            <b className={`${st.cell} ${v === null ? st.free : ''} ${changed ? st.changed : ''}`}>{v ?? '·'}</b>
            <span className={st.mark}>{marks.join(', ') || ' '}</span>
          </div>
        );
      })}
      {!ring && s.size === s.cap && <div className={st.slot}><small>&nbsp;</small><b className={st.end}>full</b><span className={st.mark}>{preset === 'stack' ? 'top' : 'size'} = {s.cap}</span></div>}
    </div>
  );
}

function NodeView({ s, prev }: { s: Nodes; prev?: State }) {
  const p = prev?.kind === 'nodes' ? prev : undefined;
  const old = new Map((p?.nodes ?? []).map(n => [n.id, n]));
  const seq = order(s);
  const varsAt = (id: number) => Object.entries(s.vars).filter(([, v]) => v === id).map(([k]) => k);
  const varChanged = (k: string) => !!p && p.vars[k] !== s.vars[k];
  const nullVars = Object.entries(s.vars).filter(([, v]) => v === null).map(([k]) => k);
  const box = (id: number, value: number | null, sentinel = false) => {
    const o = old.get(id), n = s.nodes.find(x => x.id === id)!;
    const isNew = !!p && !o;
    const nextCh = !!o && o.next !== n.next, prevCh = !!o && s.doubly && o.prev !== n.prev;
    return (
      <div className={st.nodewrap} key={id}>
        <span className={st.mark}>{varsAt(id).map(k => <span key={k} className={varChanged(k) ? st.varch : ''}>{k}</span>)}&nbsp;</span>
        <div className={`${st.node} ${sentinel ? st.sentinel : ''} ${isNew ? st.changed : ''}`}>
          <small>{sentinel ? 'S' : `#${id}`}</small>
          <b>{sentinel ? '—' : value}</b>
          <span className={st.ptrs}>
            {s.doubly && <i className={prevCh ? st.ptrch : ''}>prev</i>}
            <i className={nextCh ? st.ptrch : ''}>next</i>
          </span>
        </div>
      </div>
    );
  };
  const arrow = (k: string) => <span key={k} className={st.arrow} aria-hidden="true">{s.doubly ? '⇄' : '→'}</span>;
  return (
    <>
      {nullVars.length > 0 && <p className={st.nulls}>{nullVars.map(k => <code key={k} className={varChanged(k) ? st.varch : ''}>{k} = NULL</code>)}</p>}
      <div className={st.row}>
        {s.doubly && box(0, null, true)}
        {seq.map((n, i) => [i || s.doubly ? arrow(`a${n.id}`) : null, box(n.id, n.value)])}
        {s.doubly ? <>{arrow('end')}<span className={st.end}>S</span></>
          : s.circular ? (seq.length > 0 && <><span className={st.arrow} aria-hidden="true">→</span><span className={st.end}>↩ #{seq[0].id}</span></>)
          : seq.length > 0 && <><span className={st.arrow} aria-hidden="true">→</span><span className={st.end}>NULL</span></>}
      </div>
    </>
  );
}

/** Vectors, linked lists, stacks, queues, ring buffers and deques, one command at a time. */
export function ListLab({ preset = 'vector' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState<PresetId>(first.id);
  const [text, setText] = useState(first.ops);
  const [k, setK] = useState(0);
  const codeRef = useRef<HTMLPreElement>(null);

  const info = PRESETS.find(p => p.id === pid)!;
  const parsed = useMemo(() => parseOps(pid, text), [pid, text]);
  const steps: Step[] = useMemo(() => ('error' in parsed ? [] : simulate(pid, parsed.ops)), [pid, parsed]);
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const cur = steps[at];
  const prev = at > 0 ? steps[at - 1].state : undefined;
  const lines = useMemo(() => PROGRAMS[pid].funcs.replace(/\n+$/, '').split('\n'), [pid]);

  const pick = (id: PresetId) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setText(p.ops); setK(0); };

  useEffect(() => {   // keep the first highlighted line visible inside the code box (never scrolls the page)
    const box = codeRef.current, l = cur?.lines[0];
    if (!box || !l) return;
    const el = box.children[l - 1] as HTMLElement | undefined;
    if (el && (el.offsetTop < box.scrollTop || el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight))
      box.scrollTop = Math.max(0, el.offsetTop - box.clientHeight / 3);
  }, [cur, pid]);

  const sofar = steps.slice(0, at + 1).map(s => s.out).join('');
  const hl = new Set(cur?.lines ?? []);
  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Structure</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>
      <p>{info.blurb}</p>

      <div className={st.input}>
        <label htmlFor={`${uid}-ops`}>Commands, separated by commas</label>
        <textarea id={`${uid}-ops`} value={text} rows={2} spellCheck={false} onChange={e => { setText(e.target.value); setK(0); }}
          aria-invalid={'error' in parsed} aria-describedby={`${uid}-help${'error' in parsed ? ` ${uid}-err` : ''}`} />
        <span id={`${uid}-help`} className="small muted">Commands: {Object.entries(COMMANDS[pid]).map(([c, n]) => c + (n === 2 ? ' a b' : n === 1 ? ' n' : '')).join(', ')}. At most 40.</span>
      </div>
      {'error' in parsed && <p className="bit-warn" id={`${uid}-err`} role="alert">{parsed.error}</p>}

      {cur && <>
        <StepControls step={at} count={steps.length} onStep={setK} label="Step" />
        <p className={st.title}><b>{cur.title}</b> <span aria-live="polite">{cur.note}</span></p>
        <div className={st.grid}>
          <div>
            <div className="exprlab-h">C code{cur.lines.length ? '' : ' (this step runs in main)'}</div>
            <pre ref={codeRef} className={st.code} tabIndex={0} role="region" aria-label={`C code, ${cur.lines.length ? `running line${cur.lines.length > 1 ? 's' : ''} ${cur.lines.join(', ')}` : 'no function line runs in this step'}`}>
              {lines.map((l, i) => <div key={i} className={hl.has(i + 1) ? st.on : ''}><span className={st.ln} aria-hidden="true">{i + 1}</span>{l || ' '}</div>)}
            </pre>
          </div>
          <div>
            <div className="exprlab-h">After this step</div>
            <div className={st.diagram} tabIndex={0} role="region" aria-label={describe(cur.state)}>
              {cur.state.kind === 'array' ? <ArrayView s={cur.state} prev={prev} preset={pid} /> : <NodeView s={cur.state} prev={prev} />}
            </div>
            <div className="exprlab-h">Changed (before → after)</div>
            {cur.changes.length ? <ul className={st.changes}>{cur.changes.map((c, i) => <li key={i}><code>{c}</code></li>)}</ul>
              : <p className="small muted">{at === 0 ? 'The starting state.' : 'Nothing in the structure changed.'}</p>}
            <div className="exprlab-h">Counters</div>
            <dl className={st.counters}>
              {Object.entries(cur.counters).map(([n, v]) => {
                const was = at > 0 ? steps[at - 1].counters[n] : v;
                return <div key={n} className={v !== was ? st.changed : ''}><dt>{n}</dt><dd>{v}{v !== was ? ` (+${v - was})` : ''}</dd></div>;
              })}
            </dl>
          </div>
        </div>
        <div className="exprlab-h">Output so far</div>
        <pre className={st.out} tabIndex={0} role="region" aria-label="Program output so far">{sofar || ' '}</pre>
      </>}
      <p className="small muted">A model of the C programs on this page (the functions are shown above; each program&apos;s main reads these commands from stdin). Its output and counters were checked against the real programs, compiled with gcc and AddressSanitizer, on hundreds of command sequences. Node numbers #1, #2… stand for addresses, in malloc order.</p>
    </div>
  );
}
