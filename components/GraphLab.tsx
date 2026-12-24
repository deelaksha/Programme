'use client';

import { useId, useMemo, useState } from 'react';
import { MAX_EDGES, MAX_VERTICES, PRESETS, findPreset, letter, parseGraph, run, type Graph, type PresetId, type Step } from '@/lib/graphLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './GraphLab.module.css';

const SIZE = 280, MID = SIZE / 2, RING = 105, R = 16;
const STATE_WORD = { new: 'not reached', frontier: 'in the frontier', done: 'finished' } as const;

/** Vertex v of n on a circle, A at the top, clockwise. */
function pos(v: number, n: number) {
  const a = -Math.PI / 2 + (2 * Math.PI * v) / Math.max(n, 1);
  return { x: MID + RING * Math.cos(a), y: MID + RING * Math.sin(a) };
}

/** The graph on a circle: every input edge once, the current edge and vertex highlighted. */
function Diagram({ g, s, weights }: { g: Graph; s: Step; weights: boolean }) {
  const uid = useId().replace(/:/g, '');
  // edges joining the same two vertices are bent apart so that each stays visible
  const rank = g.edges.map((e, i) => {
    const same = g.edges.map((f, j) => ({ f, j })).filter(({ f }) => (f.a === e.a && f.b === e.b) || (f.a === e.b && f.b === e.a));
    return { k: same.findIndex(x => x.j === i), m: same.length };
  });
  const desc = `${g.n} vertices, ${g.edges.length} ${g.directed ? 'directed' : 'undirected'} edges. ` +
    Array.from({ length: g.n }, (_, v) => `${letter(v)} ${STATE_WORD[s.state[v]]}`).join(', ') + '.' +
    (s.cur !== null ? ` Current vertex ${letter(s.cur)}.` : '') + (s.arc ? ` Looking at the edge ${letter(s.arc[0])} to ${letter(s.arc[1])}.` : '');
  return (
    <div className={st.svgBox} tabIndex={0} role="region" aria-label="Graph diagram">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} role="img" aria-label={desc}>
        <defs>
          <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className={st.arrow} /></marker>
          <marker id={`${uid}-h`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className={st.arrowOn} /></marker>
        </defs>
        {g.edges.map((e, i) => {
          const p = pos(e.a, g.n), q = pos(e.b, g.n);
          const len = Math.hypot(q.x - p.x, q.y - p.y) || 1, ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
          const bend = (rank[i].k - (rank[i].m - 1) / 2) * 22 * (e.a < e.b ? 1 : -1);
          const cx = (p.x + q.x) / 2 - uy * bend, cy = (p.y + q.y) / 2 + ux * bend;
          // start and end on the circles' rims, towards the control point
          const tip = (from: { x: number; y: number }) => { const l = Math.hypot(cx - from.x, cy - from.y) || 1; return { x: from.x + ((cx - from.x) / l) * R, y: from.y + ((cy - from.y) / l) * R }; };
          const a = tip(p), b = tip(q);
          const on = s.edge === i;
          const lx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x, ly = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
          // the current arc of an undirected edge may run b -> a: draw the arrow that way
          const rev = on && s.arc !== null && s.arc[0] === e.b && s.arc[1] === e.a;
          const arrow = g.directed || on ? `url(#${uid}-${on ? 'h' : 'a'})` : undefined;
          return <g key={i}>
            <path d={rev ? `M${b.x},${b.y} Q${cx},${cy} ${a.x},${a.y}` : `M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`} className={on ? st.edgeOn : st.edge} markerEnd={arrow} fill="none" />
            {weights && <text x={lx} y={ly} className={st.weight} textAnchor="middle" dominantBaseline="central">{e.w}</text>}
          </g>;
        })}
        {Array.from({ length: g.n }, (_, v) => {
          const p = pos(v, g.n);
          return <g key={v}>
            <circle cx={p.x} cy={p.y} r={R} className={`${st.node} ${st[s.state[v]]} ${s.cur === v ? st.cur : ''}`} />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className={st.label}>{letter(v)}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}

/** Lists and matrix side by side (representation presets). */
function Representations({ g, s, prev }: { g: Graph; s: Step; prev?: Step }) {
  return (
    <div className={st.reps}>
      {s.lists && <div>
        <div className="exprlab-h">Adjacency lists</div>
        <ul className={st.lists} aria-label="Adjacency lists">
          {s.lists.map((l, v) => <li key={v}><b>{letter(v)}</b>{l.map((a, i) => {
            const fresh = prev?.lists && i >= prev.lists[v].length;
            return <span key={i} className={`${st.cell} ${fresh ? st.changed : ''}`}>→ {letter(a.to)}:{a.w}</span>;
          })}<span className={st.null}>→ NULL</span></li>)}
        </ul>
      </div>}
      {s.matrix && <div>
        <div className="exprlab-h">Adjacency matrix (row = from)</div>
        <div className={st.scroll} tabIndex={0} role="region" aria-label="Adjacency matrix">
          <table className={st.table}>
            <thead><tr><th scope="col"><span className="sr-only">from \ to</span></th>{Array.from({ length: g.n }, (_, c) => <th key={c} scope="col">{letter(c)}</th>)}</tr></thead>
            <tbody>{s.matrix.map((row, r) => <tr key={r}><th scope="row">{letter(r)}</th>{row.map((x, c) => {
              const old = prev?.matrix?.[r][c];
              const ch = old !== undefined && old !== x;
              return <td key={c} className={`${ch ? st.changed : ''} ${x ? '' : st.zero}`}>{ch ? `${old}→${x}` : x}</td>;
            })}</tr>)}</tbody>
          </table>
        </div>
      </div>}
    </div>
  );
}

/** A graph built from an edge list, stepped through representation, BFS, DFS or Dijkstra. */
export function GraphLab({ preset }: { preset?: string }) {
  const uid = useId();
  const first = findPreset(preset);
  const [pid, setPid] = useState<PresetId>(first.id);
  const [text, setText] = useState(first.text);
  const [directed, setDirected] = useState(first.directed);
  const [start, setStart] = useState(first.start);
  const [k, setK] = useState(0);

  const parsed = useMemo(() => parseGraph(text, directed, start), [text, directed, start]);
  const g = 'error' in parsed ? null : parsed;
  const res = useMemo(() => (g ? run(pid, g) : null), [g, pid]);
  const steps = res?.steps ?? [];
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const s = steps[at], prev = at > 0 ? steps[at - 1] : undefined;
  const rep = pid === 'matrix' || pid === 'list';
  const weights = rep || pid === 'dijkstra' || (!!g && g.edges.some(e => e.w !== 1));

  const pick = (id: PresetId) => { const p = findPreset(id); setPid(id); setText(p.text); setDirected(p.directed); setStart(p.start); setK(0); };
  const edit = (f: () => void) => { f(); setK(0); };

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Show</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>

      <div className={st.row}>
        <label className={st.wide}>edges (from to weight, separated by commas)
          <input value={text} spellCheck={false} onChange={e => edit(() => setText(e.target.value))} aria-invalid={!g} aria-describedby={`${uid}-help`} />
        </label>
        <label className={st.check}><input type="checkbox" checked={directed} onChange={e => edit(() => setDirected(e.target.checked))} /> directed</label>
        <label>start
          <select value={start} onChange={e => edit(() => setStart(e.target.value))}>
            {Array.from({ length: MAX_VERTICES }, (_, v) => <option key={v} value={letter(v)}>{letter(v)}</option>)}
          </select>
        </label>
      </div>
      <p className="small muted" id={`${uid}-help`}>Vertices A to {letter(MAX_VERTICES - 1)}, up to {MAX_EDGES} edges; the weight is optional (1). Neighbours are examined in input order: an undirected edge <code>A B</code> is added to A&apos;s list, then to B&apos;s. Dijkstra breaks ties by the earlier letter.</p>
      {!g && <p className="bit-warn" role="alert">{(parsed as { error: string }).error}</p>}
      {pid === 'dijkstra' && g && g.edges.some(e => e.w < 0) && <p className="bit-warn">A negative weight: Dijkstra assumes every weight is at least 0, so the distances it reports may be wrong. Step through to see where.</p>}

      {g && res && s && <>
        <div className="exprlab-row">
          <div>
            <div className="exprlab-h">The C code</div>
            <pre className="codetrace-code" aria-label="Source code; the highlighted line runs in this step" tabIndex={0}>
              {res.code.replace(/\n$/, '').split('\n').map((line, i) => <div key={i} className={`ct-line ${i === s.line ? 'on' : ''}`} aria-current={i === s.line ? 'step' : undefined}>
                <span className="ct-n">{i + 1}</span><span className="ct-arrow" aria-hidden>{i === s.line ? '▶' : ''}</span><code>{line || ' '}</code>
              </div>)}
            </pre>
            <StepControls step={at} count={steps.length} onStep={setK} />
          </div>
          <div>
            <Diagram g={g} s={s} weights={weights} />
            <p className="small muted">{rep ? 'Highlighted: the edge being stored.' : 'White: not reached · tinted: in the frontier · grey: finished · thick ring: current vertex.'}</p>
            <div aria-live="polite"><p><Inline text={s.note} /></p></div>
            {!rep && <p className={st.front}><b>{res.frontierName}:</b> {s.frontier.length ? s.frontier.map(letter).join(' ') : '(empty)'}</p>}
          </div>
        </div>

        {rep ? <Representations g={g} s={s} prev={prev} /> : <>
          <div className="exprlab-h">Arrays (changed in this step: before → after)</div>
          <div className={st.scroll} tabIndex={0} role="region" aria-label="Arrays per vertex">
            <table className={st.table}>
              <thead><tr><th scope="col"><span className="sr-only">array</span></th>{Array.from({ length: g.n }, (_, v) => <th key={v} scope="col">{letter(v)}</th>)}</tr></thead>
              <tbody>{s.cols.map((c, ci) => <tr key={c.name}><th scope="row"><code>{c.name}</code></th>{c.vals.map((x, v) => {
                const old = prev?.cols[ci]?.vals[v];
                const ch = old !== undefined && old !== x;
                return <td key={v} className={ch ? st.changed : ''}>{ch ? `${old}→${x}` : x}</td>;
              })}</tr>)}</tbody>
            </table>
          </div>
        </>}

        <dl className={st.counters}>
          {s.counters.map(([name, v]) => <div key={name}><dt>{name}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className="exprlab-h">Output so far</div>
        <pre className={st.out}>{s.out || ' '}</pre>
      </>}
      <p className="small muted">A model of the lesson&apos;s C programs (same code, same input format), checked against their real output, compiled with gcc and run on hundreds of graphs. Byte counts assume x86-64 Linux: 4-byte <code>int</code>, 16-byte <code>struct edge</code>.</p>
    </div>
  );
}
