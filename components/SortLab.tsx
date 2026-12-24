'use client';

import { useId, useMemo, useState } from 'react';
import { ALGOS, MAX_VALUES, PRESETS, compareAll, parseList, run, sortCode, type Algo, type Step } from '@/lib/sortLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './SortLab.module.css';

type Mode = Algo | 'compare';

const list = (xs: (number | null)[]) => xs.map(v => (v === null ? '_' : String(v))).join(' ');

function describe(s: Step): string {
  const parts = [`Array: ${list(s.a)}.`];
  if (s.buf) parts.push(`Buffer: ${list(s.buf)}.`);
  if (s.hold) parts.push(`${s.hold.name} = ${s.hold.value}.`);
  if (s.range) parts.push(`Working on indexes ${s.range[0]} to ${s.range[1]}.`);
  if (s.pivot !== undefined) parts.push(`Pivot at index ${s.pivot}.`);
  const fin = s.sorted.flatMap((f, i) => (f ? [i] : []));
  if (fin.length) parts.push(`Sorted region: indexes ${fin.join(', ')}.`);
  return parts.join(' ');
}

/** One row of bars: the array, or the merge buffer. */
function Bars({ values, step, row, lo, hi }: { values: (number | null)[]; step: Step; row: 'a' | 'buf'; lo: number; hi: number }) {
  const span = hi - lo || 1;
  const marks = Object.entries(step.marks);
  return (
    <div className={st.bars} aria-hidden="true">
      {values.map((v, i) => {
        const cmp = step.cmp?.at.some(l => l.in === row && l.i === i);
        const changed = (row === 'a' ? step.changed : step.bufChanged).includes(i);
        const out = row === 'a' && step.range && (i < step.range[0] || i > step.range[1]);
        const cls = [st.bar, row === 'a' && step.sorted[i] ? st.sorted : '', out ? st.out : '', changed ? st.changed : '', cmp ? st.cmp : '', row === 'a' && step.pivot === i ? st.pivot : ''].join(' ');
        return (
          <div key={i} className={st.col}>
            <div className={st.track}>
              {v !== null && <div className={cls} style={{ height: `${14 + Math.round(56 * (v - lo) / span)}px` }} />}
            </div>
            <span className={st.val}>{v === null ? '·' : v}</span>
            <span className={st.idx}>{i}</span>
            <span className={st.mark}>{row === 'a' ? marks.filter(([, at]) => at === i).map(([k]) => k).join(' ') : ''}{row === 'a' && step.pivot === i ? ' pivot' : ''}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Six sorts on an editable list, one comparison or move at a time, with counters and the C line that runs. */
export function SortLab({ preset = 'bubble' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [mode, setMode] = useState<Mode>(first.algo);
  const [text, setText] = useState(first.values.join(' '));
  const [k, setK] = useState(0);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setMode(p.algo); setText(p.values.join(' ')); setK(0); };
  const parsed = parseList(text);
  const values = Array.isArray(parsed) ? parsed : null;
  const key = values ? values.join(',') : '';
  const result = useMemo(() => (values && mode !== 'compare' ? run(mode, values) : null), [key, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const table = useMemo(() => (values && mode === 'compare' ? compareAll(values) : null), [key, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = result ? Math.min(k, result.steps.length - 1) : 0;
  const step = result?.steps[at];
  const prev = result && at > 0 ? result.steps[at - 1] : null;
  const lines = useMemo(() => (mode === 'compare' ? [] : sortCode(mode).trimEnd().split('\n')), [mode]);
  const lo = values && values.length ? Math.min(...values) : 0, hi = values && values.length ? Math.max(...values) : 0;
  const best = table ? { c: Math.min(...table.map(r => r.c.cmps)), m: Math.min(...table.map(r => r.c.moves)) } : null;

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Example</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>

      <div className={st.row}>
        <label>values (up to {MAX_VALUES}, from -999 to 999)
          <input value={text} size={34} spellCheck={false} inputMode="text" aria-invalid={!values} aria-describedby={!values ? `${uid}-err` : undefined}
            onChange={e => { setText(e.target.value); setK(0); setPid(''); }} />
        </label>
      </div>
      <div className="exprlab-h" id={`${uid}-a`}>Algorithm</div>
      <span className="seg" role="group" aria-labelledby={`${uid}-a`}>
        {[...ALGOS.map(a => ({ id: a.id as Mode, title: a.title })), { id: 'compare' as Mode, title: 'Compare all' }].map(a =>
          <button key={a.id} className={mode === a.id ? 'on' : ''} aria-pressed={mode === a.id} onClick={() => { setMode(a.id); setK(0); setPid(''); }}>{a.title}</button>)}
      </span>
      {!Array.isArray(parsed) && <p className="bit-warn" id={`${uid}-err`} role="alert">{parsed.error}</p>}

      {table && values && <>
        <div className="exprlab-h">Every sort on {values.length ? <code>{values.join(' ')}</code> : 'an empty array'}</div>
        <div className={st.scroll} tabIndex={0} role="region" aria-label="Comparison and move counts of all six sorts">
          <table className={st.table}>
            <thead><tr><th scope="col">Sort</th><th scope="col">Comparisons</th><th scope="col">Moves</th><th scope="col">Note</th></tr></thead>
            <tbody>{table.map(r => (
              <tr key={r.algo}>
                <th scope="row">{r.title}</th>
                <td className={r.c.cmps === best!.c ? st.best : ''}>{r.c.cmps}</td>
                <td className={r.c.moves === best!.m ? st.best : ''}>{r.c.moves}</td>
                <td>{r.algo === 'merge' ? `${r.c.allocs} malloc, ${r.c.frees} free` : r.algo === 'quick' ? `depth ${r.c.depth}` : ''}</td>
              </tr>))}</tbody>
          </table>
        </div>
        <p className="small">Bold marks the fewest. Try the same values sorted, reversed, or all equal: the simple sorts and quicksort change the most, merge and heap sort hardly at all.</p>
      </>}

      {result && step && values && <>
        <StepControls step={at} count={result.steps.length} onStep={setK} label="Step" />
        <div className={st.scroll} tabIndex={0} role="region" aria-label="The array as bars">
          <Bars values={step.a} step={step} row="a" lo={lo} hi={hi} />
          {step.buf && <>
            <div className={st.rowlabel}>buf (the merge buffer)</div>
            <Bars values={step.buf} step={step} row="buf" lo={lo} hi={hi} />
          </>}
        </div>
        <p className="sr-only" aria-live="polite">{describe(step)}</p>
        <div className={st.legend} aria-hidden="true">
          <span><i className={`${st.key} ${st.cmp}`} /> compared</span>
          <span><i className={`${st.key} ${st.changed}`} /> just written</span>
          <span><i className={`${st.key} ${st.sorted}`} /> sorted region</span>
          {(mode === 'quick') && <span><i className={`${st.key} ${st.pivot}`} /> pivot</span>}
          {step.hold && <span className={st.hold}>{step.hold.name} = {step.hold.value}</span>}
        </div>

        <p className={st.note}><Inline text={step.note} /></p>
        <dl className={st.state}>
          <dt>Before</dt><dd>{prev ? list(prev.a) : '—'}</dd>
          <dt>After</dt><dd>{list(step.a)}</dd>
          <dt>Comparisons</dt><dd>{step.c.cmps}</dd>
          <dt>Moves</dt><dd>{step.c.moves}</dd>
          {mode === 'merge' && <><dt>malloc / free</dt><dd>{step.c.allocs} / {step.c.frees}</dd></>}
          {mode === 'quick' && <><dt>Deepest recursion</dt><dd>{step.c.depth}</dd></>}
        </dl>

        <div className="exprlab-h">The C code</div>
        <pre className="ll-code" tabIndex={0} aria-label={`The C code of ${ALGOS.find(a => a.id === mode)!.fn}; the current line is marked`}>{lines.map((l, i) => (
          <span key={i} className={`ll-line ${i === step.line ? 'on' : ''}`} aria-current={i === step.line ? 'step' : undefined}>
            <span className="ll-mark" aria-hidden="true">{i === step.line ? '▶' : ' '}</span>{l}{'\n'}
          </span>))}</pre>
      </>}
      <p className="small muted">A deterministic model of the lesson&apos;s C: every comparison, intermediate array and counter was checked against the same functions compiled with gcc (with AddressSanitizer and UBSan) on hundreds of inputs.</p>
    </div>
  );
}
