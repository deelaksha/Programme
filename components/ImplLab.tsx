'use client';

import { useId, useMemo, useState } from 'react';
import { DEFAULTS, MAX_CAP, MAX_TEXT, PRESETS, findPreset, invalid, showByte, type BufView, type Field, type Params } from '@/lib/implLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import css from './ImplLab.module.css';

const NUM_FIELDS: Partial<Record<Field, [number, number]>> = { cap: [1, MAX_CAP], n: [0, 30], srcOff: [0, MAX_CAP - 1], dstOff: [0, MAX_CAP - 1], num: [-2147483648, 2147483647] };

/** Hand-written versions of library functions, stepped one line at a time: bytes, pointers and variables. */
export function ImplLab({ preset }: { preset?: string }) {
  const start = findPreset(preset);
  const [key, setKey] = useState(start.key);
  const p = findPreset(key);
  const [vals, setVals] = useState<Params>({ ...DEFAULTS, ...start.defaults });
  const [k, setK] = useState(0);
  const uid = useId();

  const bad = invalid(p, vals);
  const out = useMemo(() => (bad ? null : p.run(vals)), [p, vals, bad]);
  const steps = out?.steps ?? [];
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const s = steps[at];

  const choose = (nk: string) => { const np = findPreset(nk); setKey(nk); setVals({ ...DEFAULTS, ...np.defaults }); setK(0); };
  const set = (f: Field, v: string | number | boolean) => { setVals(o => ({ ...o, [f]: v })); setK(0); };
  const last = at === steps.length - 1;

  return (
    <div className="viz impllab">
      <div className="chips" role="group" aria-label="Function">
        {PRESETS.map(x => <button key={x.key} className={`chip ${x.key === key ? 'on' : ''}`} aria-pressed={x.key === key} onClick={() => choose(x.key)}><code>{x.label}</code></button>)}
      </div>

      <div className="sl-setup" role="group" aria-label="Inputs">
        {p.fields.map(({ f, label }) => {
          const id = `${uid}-${f}`;
          if (f === 'naive') return <label key={f} className="sl-check"><input type="checkbox" checked={vals.naive} onChange={e => set('naive', e.target.checked)} /> {label}</label>;
          const range = NUM_FIELDS[f];
          if (range) return <label key={f} htmlFor={id}>{label} <input id={id} type="number" className={css.num} min={range[0]} max={range[1]} value={vals[f] as number}
            onChange={e => { const v = Math.trunc(+e.target.value); if (Number.isFinite(v)) set(f, Math.max(range[0], Math.min(range[1], v))); }} /></label>;
          return <label key={f} htmlFor={id}>{label} <input id={id} value={vals[f] as string} spellCheck={false} maxLength={f === 'c' ? 2 : f === 'arr' ? 80 : MAX_TEXT}
            className={f === 'c' ? css.ch : undefined} aria-invalid={!!bad} onChange={e => set(f, e.target.value)} /></label>;
        })}
      </div>
      <p className="small muted">Text up to {MAX_TEXT} printable characters; for <code>c</code> type one character or <code>\0</code>. Standard function imitated: <code>{p.std}</code>.</p>
      {bad && <p className="sl-bad small" role="alert">{bad}</p>}

      {s && <div className="exprlab-row sl-row">
        <div>
          <div className="exprlab-h">The implementation</div>
          <pre className="codetrace-code" aria-label="Source code; the highlighted line runs in this step" tabIndex={0}>
            {p.code.map((line, i) => <div key={i} className={`ct-line ${i === s.line ? 'on' : ''}`} aria-current={i === s.line ? 'step' : undefined}>
              <span className="ct-n">{i + 1}</span><span className="ct-arrow" aria-hidden>{i === s.line ? '▶' : ''}</span><code>{line || ' '}</code>
            </div>)}
          </pre>
          <StepControls step={at} count={steps.length} onStep={setK} />
        </div>
        <div>
          {s.bufs.map(b => <Buffer key={b.id} b={b} arrows={s.arrows.filter(a => a.buf === b.id).map(a => ({ name: a.name, at: a.at }))} stopped={!!s.flag} />)}
          <p className="small muted sl-legend"><b>w</b> written in this step · <b>r</b> read · <b>\0</b> terminator · <b>?</b> indeterminate · <b>␣</b> space · ▲ where a pointer or index points</p>

          {s.vars.length > 0 && <>
            <div className="exprlab-h">Variables</div>
            <table className="ct-vars"><tbody>
              {s.vars.map(([n, v]) => {
                const prev = at > 0 ? steps[at - 1].vars.find(x => x[0] === n)?.[1] : undefined;
                return <tr key={n} className={prev !== undefined && prev !== v ? 'changed' : ''}><td><code>{n}</code></td><td className="ct-val"><code>{v}</code></td></tr>;
              })}
            </tbody></table>
          </>}

          <div aria-live="polite" aria-atomic="true">
            {s.flag ? <div className="bit-warn" role="alert">
              <p><b>Undefined behaviour: the lab stops before this access.</b></p>
              <p><Inline text={s.flag} /></p>
            </div> : <p><Inline text={s.text} /></p>}
            {s.note && !s.flag && <p className="sl-note"><Inline text={s.note} /></p>}
            {last && out && !out.stopped && out.ret !== undefined && <p className="mono sl-ret">returns <b>{out.ret}</b></p>}
          </div>
        </div>
      </div>}
      <p className="small muted">A model of the code above (C17, gcc on x86-64 Linux), checked against the real standard functions with gcc. Accesses outside an array are not simulated.</p>
    </div>
  );
}

function Buffer({ b, arrows, stopped }: { b: BufView; arrows: { name: string; at: number }[]; stopped: boolean }) {
  const changed = new Set(b.changed), read = new Set(b.read);
  const width = Math.max(b.cells.length, ...arrows.map(a => a.at + 1));
  const at = (i: number) => arrows.filter(a => a.at === i).map(a => a.name);
  return (
    <div className={css.buf}>
      <div className="exprlab-h"><code>{b.label}</code></div>
      <div className="sl-cells-wrap">
        <div className="ct-cells sl-cells" role="list" aria-label={b.label}>
          {Array.from({ length: width }, (_, i) => {
            const past = i >= b.cells.length, v = past ? undefined : b.cells[i];
            const names = at(i), inWin = b.window ? i >= b.window[0] && i < b.window[1] : true;
            const shown = b.kind === 'int' ? (v === null || v === undefined ? '?' : String(v)) : v === undefined ? '' : showByte(v);
            return <span key={i} role="listitem"
              className={`ct-cell sl-cell ${past ? 'sl-past' : ''} ${v === 0 && b.kind === 'char' ? 'nul' : ''} ${v === null ? 'unk' : ''} ${changed.has(i) ? 'changed' : ''} ${read.has(i) ? 'scan' : ''} ${inWin ? '' : css.out}`}
              aria-label={`${b.id}[${i}]${past ? ': one past the end' : ` = ${shown === '?' ? 'indeterminate' : shown}`}${changed.has(i) ? ', written' : ''}${read.has(i) ? ', read' : ''}${names.length ? `, ${names.join(' and ')} points here` : ''}`}>
              <small>[{i}]</small><b>{past ? (stopped ? '✕' : '') : shown}</b>
              <i className="sl-mark" aria-hidden>{changed.has(i) ? 'w' : read.has(i) ? 'r' : ''}</i>
              <span className={css.ptr} aria-hidden>{names.length ? `▲ ${names.join(', ')}` : ''}</span>
            </span>;
          })}
        </div>
      </div>
    </div>
  );
}
