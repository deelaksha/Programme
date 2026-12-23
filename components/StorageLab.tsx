'use client';

import { useId, useMemo, useState } from 'react';
import { KINDS, NAMES, STORAGE_PRESETS, props, run, timelineCell, timelineColumns, type Kind, type Setup, type VarSpec } from '@/lib/storageLab';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import st from './StorageLab.module.css';

const same = (a: Setup, b: Setup) => JSON.stringify(a) === JSON.stringify(b);

/** Storage class lab: choose where and how a, b and c are declared, call counter() N times, see what survives. */
export function StorageLab({ preset = 'auto-static' }: { preset?: string }) {
  const start = STORAGE_PRESETS[preset] ?? STORAGE_PRESETS['auto-static'];
  const [s, setS] = useState<Setup>(start.s);
  const uid = useId();
  const r = useMemo(() => run(s), [s]);
  const cols = timelineColumns(s.calls);
  const chosen = Object.entries(STORAGE_PRESETS).find(([, p]) => same(p.s, s));

  const setVar = (i: number, patch: Partial<VarSpec>) => setS(o => ({ ...o, vars: o.vars.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const setKind = (i: number, kind: Kind) => setVar(i, { kind, externInit: false, addr: kind === 'register' ? false : s.vars[i].addr });

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Scenarios">
        {Object.entries(STORAGE_PRESETS).map(([k, p]) => <button key={k} className={`chip ${chosen?.[0] === k ? 'on' : ''}`} aria-pressed={chosen?.[0] === k} onClick={() => setS(p.s)}>{p.label}</button>)}
      </div>
      {chosen && <p className="small muted"><Inline text={chosen[1].about} /></p>}

      <div className={st.vars}>
        {s.vars.map((v, i) => {
          const n = NAMES[i];
          return (
            <div key={i} className={st.var} role="group" aria-label={`variable ${n}`}>
              <span className={st.vname}>{n}</span>
              <label>declared as
                <select value={v.kind} onChange={e => setKind(i, e.target.value as Kind)} aria-label={`how ${n} is declared`}>
                  {KINDS.map(k => <option key={k.kind} value={k.kind}>{k.label.replace(/\bx\b/, n)}</option>)}
                </select>
              </label>
              <label><input type="checkbox" checked={v.init !== null} onChange={e => setVar(i, { init: e.target.checked ? 0 : null })} /> initialiser</label>
              {v.init !== null && <label>= <input type="number" value={v.init} min={-99} max={99} onChange={e => setVar(i, { init: Math.max(-99, Math.min(99, Math.trunc(+e.target.value || 0))) })} aria-label={`initial value of ${n}`} /></label>}
              <label><input type="checkbox" checked={v.addr} onChange={e => setVar(i, { addr: e.target.checked })} /> take <code>&amp;{n}</code></label>
              <label><input type="checkbox" checked={v.inMain} onChange={e => setVar(i, { inMain: e.target.checked })} /> print it in <code>main</code></label>
              {v.kind === 'extern-local' && <label><input type="checkbox" checked={v.externInit} onChange={e => setVar(i, { externInit: e.target.checked })} /> initialiser on the <code>extern</code></label>}
            </div>
          );
        })}
      </div>
      <label className="small" htmlFor={`${uid}-n`}>Calls to <code>counter</code>: <b>{s.calls}</b></label>{' '}
      <input id={`${uid}-n`} type="range" min={1} max={6} value={s.calls} onChange={e => setS(o => ({ ...o, calls: +e.target.value }))} />

      <div className="exprlab-h">The program</div>
      <pre className={`al-code ${st.code}`}><code><Highlighted code={r.code} /></code></pre>

      <div aria-live="polite">
        {r.errors.length > 0 && <div className={st.err} role="alert">
          <p><b>Does not compile.</b> These are constraint violations, so every C compiler must report them:</p>
          <ul>{r.errors.map((e, k) => <li key={k}><Inline text={e.text} /> <span className="muted small">gcc: <code>error: {e.gcc}</code></span></li>)}</ul>
        </div>}
        {!r.errors.length && r.ub.length > 0 && <div className="bit-warn" role="alert">{r.ub.map((e, k) => <p key={k}><Inline text={e.text} /></p>)}</div>}

        <div className="exprlab-h">Value after <code>x++</code> in each call</div>
        <div className="al-table-wrap">
          <table className="ct-vars">
            <thead><tr><th scope="col">Call</th>{NAMES.map(n => <th key={n} scope="col"><code>{n}</code></th>)}</tr></thead>
            <tbody>
              {r.values.map((row, k) => <tr key={k}><th scope="row">{k + 1}</th>{row.map((x, i) => {
                const keeps = props(s.vars[i]).keeps;
                return <td key={i} className="mono">{x === null ? <span title="indeterminate">?</span> : x}{' '}
                  {k > 0 && <small className={keeps ? st.kept : st.reset}>{keeps ? 'kept' : 'new object'}</small>}</td>;
              })}</tr>)}
            </tbody>
          </table>
        </div>
        {r.output !== null && <><div className="exprlab-h">Output</div><pre className="small"><code>{r.output}</code></pre></>}
      </div>

      <div className="exprlab-h">Scope, storage duration and linkage</div>
      <div className="al-table-wrap">
        <table className="ct-vars">
          <thead><tr><th scope="col">Variable</th><th scope="col">Scope (where the name is visible)</th><th scope="col">Storage duration (how long the object lives)</th><th scope="col">Linkage (can another file name it?)</th><th scope="col">Initialised</th></tr></thead>
          <tbody>{s.vars.map((v, i) => { const p = props(v); return (
            <tr key={i}><td><code>{NAMES[i]}</code></td><td>{p.scope}</td><td>{p.duration}</td><td>{p.linkage}{p.linkage === 'external' ? ': yes' : p.linkage === 'internal' ? ': no, this file only' : ': no'}</td><td>{p.initWhen}</td></tr>); })}</tbody>
        </table>
      </div>

      <div className="exprlab-h">Timeline: when each object exists and where its name can be used</div>
      <div className={st.legend}>
        <span><span className={`${st.sw} ${st.alive}`} />object exists</span>
        <span><span className={`${st.sw} ${st.fresh}`} />a new object for this call</span>
        <span><span className={st.sw} style={{ background: 'var(--chip)' }} />no object</span>
        <span>👁 name visible in the code running then</span>
      </div>
      <div className={st.timeline} style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(64px, 1fr))` }} role="table" aria-label="Lifetime and visibility timeline">
        <div role="row" style={{ display: 'contents' }}>
          <span role="columnheader" />
          {cols.map(c => <span key={c.key} role="columnheader" className={st.tlHead}>{c.label}</span>)}
        </div>
        {s.vars.map((v, i) => (
          <div key={i} role="row" style={{ display: 'contents' }}>
            <span role="rowheader" className={st.tlName}>{NAMES[i]}</span>
            {cols.map(c => {
              const t = timelineCell(v, c);
              const label = `${NAMES[i]}, ${c.label}: ${t.exists ? (t.fresh ? 'a new object' : 'exists') : 'no object'}${t.visible ? ', name visible' : ''}`;
              return <span key={c.key} role="cell" aria-label={label} title={label} className={`${st.tlCell} ${t.exists ? (t.fresh ? st.fresh : st.alive) : ''}`}>{t.visible ? <span aria-hidden>👁</span> : null}</span>;
            })}
          </div>
        ))}
      </div>
      <p className="small muted"><Inline text="Lifetime is a run-time property of the **object**; scope is a compile-time property of the **name**. A `static` local exists for the whole run but can be named only inside its block. The model follows C17; the outputs and compile errors are checked against gcc." /></p>
    </div>
  );
}
