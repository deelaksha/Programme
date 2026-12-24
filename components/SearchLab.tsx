'use client';

import { useId, useMemo, useState } from 'react';
import { C_CODE, COUNTER, GROWTH_PROGRAM, GROWTH_SIZES, MAX_GROWTH_N, PRESETS, growth, invalid, parseList, run, type Kind, type Step } from '@/lib/searchLab';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './SearchLab.module.css';

const GROWTH_LINE = GROWTH_PROGRAM.split('\n').findIndex(l => l.includes('printf("%6d'));
const fmt = (x: number) => x.toLocaleString('en-US');
const ratio = (x: number) => (x < 10 ? x.toFixed(1).replace(/\.0$/, '') : fmt(Math.round(x)));

/** The pointer names shown under element i, and whether the element is still a candidate. */
function marks(kind: Kind, s: Step, i: number): { names: string[]; live: boolean; hot: boolean } {
  const v = s.vars, names: string[] = [];
  switch (kind) {
    case 'linear':
      if (v.i === i) names.push('i');
      return { names, live: v.i === undefined ? s.count === 0 : i >= v.i, hot: v.i === i && s.count > 0 };
    case 'binary':
      if (v.lo === i) names.push('lo');
      if (v.mid === i) names.push('mid');
      if (v.hi === i) names.push('hi');
      return { names, live: i >= v.lo && i < v.hi, hot: v.mid === i };
    case 'two-pointers':
      if (v.i === i) names.push('i');
      if (v.j === i) names.push('j');
      return { names, live: i >= v.i && i <= v.j, hot: v.i === i || v.j === i };
    case 'sliding-window': {
      if (v.i === i) names.push('i');
      const w = s.window, inside = !!w && i >= w[0] && i <= w[1];
      return { names, live: true, hot: inside };
    }
  }
}

function describe(kind: Kind, a: number[], s: Step): string {
  const v = s.vars;
  const where = (n: string) => (v[n] === undefined ? '' : v[n] >= a.length || v[n] < 0 ? ` ${n} = ${v[n]} (outside the array)` : ` ${n} at index ${v[n]} (${a[v[n]]})`);
  const head = `Array of ${a.length} element${a.length === 1 ? '' : 's'}: ${a.join(', ') || 'none'}.`;
  switch (kind) {
    case 'linear': return `${head}${where('i')}.`;
    case 'binary': return `${head} Window lo = ${v.lo} to hi = ${v.hi}.${where('mid')}`;
    case 'two-pointers': return `${head}${where('i')},${where('j')}.`;
    case 'sliding-window': return `${head} ${s.window ? `Window a[${s.window[0]}] to a[${s.window[1]}], sum ${v.sum}.` : 'No window yet.'}`;
  }
}

/** Linear search, binary search, two pointers and a sliding window over an editable array, with their counters. */
export function SearchLab({ preset = 'linear' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [arrText, setArrText] = useState(first.arr);
  const [paramText, setParamText] = useState(String(first.param));
  const [k, setK] = useState(0);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(p.id); setArrText(p.arr); setParamText(String(p.param)); setK(0); };
  const edit = (f: () => void) => { f(); setK(0); };
  const isGrowth = pid === 'growth';
  const kind = pid as Kind;

  const param = /^\s*-?\d{1,10}\s*$/.test(paramText) ? Number(paramText) : null;
  const parsed = isGrowth ? [] : parseList(arrText);
  const arr = Array.isArray(parsed) ? parsed : null;
  const problem = isGrowth
    ? (param === null || param < 1 || param > MAX_GROWTH_N ? `Choose n from 1 to ${fmt(MAX_GROWTH_N)}.` : null)
    : !arr ? (parsed as { error: string }).error : param === null ? `Write a whole number for the ${kind === 'sliding-window' ? 'window size k' : 'target'}.` : invalid(kind, arr, param);

  const steps = useMemo(() => (!isGrowth && !problem && arr && param !== null ? run(kind, arr, param) : []), [isGrowth, problem, kind, arrText, param]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = useMemo(() => {
    if (!isGrowth || problem || param === null) return [];
    return [...new Set([...GROWTH_SIZES, param])].sort((x, y) => x - y).map(n => ({ n, ...growth(n) }));
  }, [isGrowth, problem, param]);

  const count = isGrowth ? rows.length : steps.length;
  const at = Math.min(k, Math.max(0, count - 1));
  const s = steps[at], prev = at > 0 ? steps[at - 1] : undefined;
  const code = isGrowth ? GROWTH_PROGRAM : C_CODE[kind];
  const line = isGrowth ? GROWTH_LINE : s?.line ?? -1;
  const arrBad = !isGrowth && (!arr || (!!problem && /sorted/.test(problem)));
  const varNames = s ? [...new Set([...Object.keys(prev?.vars ?? {}), ...Object.keys(s.vars)])] : [];

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Algorithm</div>
      <div className={`pg-modes ${st.chips}`} role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>

      <div className={st.row}>
        {!isGrowth && <label className={st.wide}>{kind === 'binary' || kind === 'two-pointers' ? 'sorted int array' : 'int array'}
          <input value={arrText} spellCheck={false} onChange={e => edit(() => setArrText(e.target.value))} aria-invalid={arrBad} /></label>}
        <label>{isGrowth ? 'your n' : kind === 'sliding-window' ? 'window size k' : 'target'}
          <input value={paramText} size={isGrowth ? 11 : 6} inputMode="numeric" onChange={e => edit(() => setParamText(e.target.value))} aria-invalid={!!problem && !arrBad} /></label>
      </div>
      {problem && <p className="bit-warn" role="alert">{problem}</p>}

      {count > 0 && <StepControls step={at} count={count} onStep={setK} label={isGrowth ? 'Row' : 'Step'} />}

      {s && arr && <>
        <p aria-live="polite"><Inline text={s.note} /></p>
        <div className={st.boxes} role="region" tabIndex={0} aria-label="The array and its pointers" aria-describedby={`${uid}-d`}>
          {arr.map((x, i) => {
            const m = marks(kind, s, i);
            return <div key={i} className={`${st.cell} ${m.live ? '' : st.out} ${m.hot ? st.hot : ''}`}>
              <span className={st.idx}>{i}</span><span className={st.val}>{x}</span><span className={st.ptr}>{m.names.join(' ')}</span>
            </div>;
          })}
          {kind === 'binary' && <div className={`${st.cell} ${st.end}`}>
            <span className={st.idx}>{arr.length}</span><span className={st.val} title="one past the end">end</span><span className={st.ptr}>{marks(kind, s, arr.length).names.join(' ')}</span>
          </div>}
        </div>
        <p id={`${uid}-d`} className={st.sr}>{describe(kind, arr, s)}</p>
        <p className="small muted">{kind === 'binary' ? 'Grey: outside the window lo .. hi, already ruled out. Bold border: a[mid].' : kind === 'two-pointers' ? 'Grey: outside i .. j, ruled out. Bold border: a[i] and a[j].' : kind === 'linear' ? 'Grey: already compared. Bold border: the element compared in this step.' : 'Bold border: the elements in the current sum.'}{kind === 'binary' ? ' "end" marks index n, one past the last element: a pointer may hold it, but a[n] must not be read.' : ''}</p>
      </>}

      {isGrowth && rows.length > 0 && <>
        <p aria-live="polite">n = {fmt(rows[at].n)}: linear search needs {fmt(rows[at].linear)} comparison{rows[at].linear === 1 ? '' : 's'} in the worst case, binary search {rows[at].binary}{rows[at].linear > rows[at].binary ? `: ${ratio(rows[at].linear / rows[at].binary)} times fewer` : ', the same'}.</p>
        <div className={st.tablewrap} role="region" tabIndex={0} aria-label="Worst-case comparisons for several n">
          <table className={st.table}>
            <thead><tr><th scope="col">n</th><th scope="col">linear (worst)</th><th scope="col">binary (worst)</th><th scope="col">bars, log scale</th></tr></thead>
            <tbody>{rows.map((r, i) => {
              const max = Math.log10(rows[rows.length - 1].linear + 1);
              return <tr key={r.n} className={i === at ? st.on : ''} aria-current={i === at ? 'true' : undefined}>
                <td>{fmt(r.n)}{r.n === param ? ' (yours)' : ''}</td><td>{fmt(r.linear)}</td><td>{r.binary}</td>
                <td aria-hidden><span className={st.bar} style={{ width: `${(100 * Math.log10(r.linear + 1)) / max}%` }} /><span className={`${st.bar} ${st.bar2}`} style={{ width: `${(100 * Math.log10(r.binary + 1)) / max}%` }} /></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <p className="small muted">Linear: a missing key, every element compared. Binary: <code>lower_bound</code> with the key that costs the most. The program below prints the rows for 10, 100 and 1000; the model runs the same loop for any n. Upper bar linear, lower bar binary.</p>
      </>}

      {(s || (isGrowth && rows.length > 0)) && <div className={s ? st.grid : undefined}>
        <div>
          <div className="exprlab-h">{isGrowth ? 'The program' : 'The C function'}</div>
          <pre className="codetrace-code" aria-label="Source code; the highlighted line ran in this step" tabIndex={0}>
            {code.replace(/\n$/, '').split('\n').map((l, i) => <div key={i} className={`ct-line ${i === line ? 'on' : ''}`} aria-current={i === line ? 'step' : undefined}>
              <span className="ct-n">{i + 1}</span><span className="ct-arrow" aria-hidden>{i === line ? '▶' : ''}</span><code><Highlighted code={l || ' '} /></code>
            </div>)}
          </pre>
        </div>
        {s && <div>
          <div className="exprlab-h">Variables</div>
          <table className={st.vars}>
            <thead><tr><th scope="col">name</th><th scope="col">before</th><th scope="col">after</th></tr></thead>
            <tbody>{varNames.map(n => {
              const b = prev?.vars[n], a = s.vars[n];
              return <tr key={n} className={b !== a ? st.changed : ''}><th scope="row"><code>{n}</code></th><td>{b ?? '–'}</td><td>{a ?? '–'}</td></tr>;
            })}</tbody>
          </table>
          <div className="exprlab-h">{COUNTER[kind]}</div>
          <p className={st.count}>{s.count}{prev && prev.count !== s.count ? <span className="small muted"> (+{s.count - prev.count})</span> : null}</p>
          {s.output && <><div className="exprlab-h">Result</div><p><code>{s.output}</code></p></>}
        </div>}
      </div>}
      <p className="small muted">A model of the C shown, stepped one line at a time; its results and counts were checked against the same functions compiled with gcc on hundreds of inputs.</p>
    </div>
  );
}
