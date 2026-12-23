'use client';

import { useId, useMemo, useState } from 'react';
import { evaluate, show } from '@/lib/cexpr';
import { FLOW_PROGRAMS, flowSource, nodeLines, operands, runFlow, type FlowEdge, type FlowNode, type FlowProgram } from '@/lib/flowLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

/* flowchart geometry, in SVG units */
const CW = 190, RH = 76, NW = 166, NH = 38, DH = 50, SKEW = 10;
const X = (col: number) => col * CW, Y = (row: number) => row * RH;
type Pt = [number, number];
const half = (n: FlowNode) => [NW / 2, (n.kind === 'cond' || n.kind === 'switch' ? DH : NH) / 2];
const side = (n: FlowNode, towardX: number): Pt => [X(n.col) + (towardX < X(n.col) ? -1 : 1) * half(n)[0], Y(n.row)];
const bottom = (n: FlowNode): Pt => [X(n.col), Y(n.row) + half(n)[1]];
const top = (n: FlowNode): Pt => [X(n.col), Y(n.row) - half(n)[1]];

/** The polyline an edge follows, and where its label goes. */
function route(e: FlowEdge, a: FlowNode, b: FlowNode): { pts: Pt[]; lab: Pt; anchor: 'start' | 'middle' | 'end' } {
  let pts: Pt[];
  if (e.via) {
    const v = e.via.map(([c, r]) => [X(c), Y(r)] as Pt);
    const s = v[0][1] === Y(a.row) ? side(a, v[0][0]) : bottom(a);
    const last = v[v.length - 1];
    const t = last[1] === Y(b.row) ? side(b, last[0]) : top(b);
    pts = [s, ...v, t];
  } else if (a.row === b.row) pts = [side(a, X(b.col)), side(b, X(a.col))];
  else if (a.col === b.col) pts = [bottom(a), top(b)];
  else if (a.kind === 'cond') { const s = side(a, X(b.col)); pts = [s, [X(b.col), s[1]], top(b)]; }
  else { const my = top(b)[1] - 20; pts = [bottom(a), [X(a.col), my], [X(b.col), my], top(b)]; }
  const [s, n2] = pts;
  if (a.kind === 'switch') { const t = pts[pts.length - 1]; return { pts, lab: [t[0] + 5, t[1] - 5], anchor: 'start' }; }
  if (a.row === b.row && !e.via) return { pts, lab: [(s[0] + n2[0]) / 2, s[1] + NH / 2 + 13], anchor: 'middle' };
  if (n2[1] === s[1]) return { pts, lab: [s[0] + (n2[0] < s[0] ? -6 : 6), s[1] - 6], anchor: n2[0] < s[0] ? 'end' : 'start' };
  return { pts, lab: [s[0] + 6, s[1] + 14], anchor: 'start' };
}

function Shape({ n }: { n: FlowNode }) {
  const x = X(n.col), y = Y(n.row), [w, h] = half(n);
  if (n.kind === 'cond' || n.kind === 'switch') return <polygon points={`${x},${y - h} ${x + w},${y} ${x},${y + h} ${x - w},${y}`} />;
  if (n.kind === 'out') return <polygon points={`${x - w + SKEW},${y - h} ${x + w},${y - h} ${x + w - SKEW},${y + h} ${x - w},${y + h}`} />;
  return <rect x={x - w} y={y - h} width={2 * w} height={2 * h} rx={n.kind === 'start' || n.kind === 'end' ? h : 5} />;
}

function Chart({ p, visits, current, taken, curEdge }: { p: FlowProgram; visits: Map<string, number>; current: string; taken: Set<number>; curEdge: number }) {
  const uid = useId().replace(/\W/g, '');
  const byId = new Map(p.nodes.map(n => [n.id, n]));
  const routes = p.edges.map(e => route(e, byId.get(e.from)!, byId.get(e.to)!));
  const xs = [...p.nodes.flatMap(n => [X(n.col) - NW / 2 - 18, X(n.col) + NW / 2 + 8]), ...routes.flatMap(r => r.pts.map(q => q[0]))];
  const ys = [...p.nodes.flatMap(n => [Y(n.row) - DH / 2, Y(n.row) + DH / 2 + 14])];
  const minX = Math.min(...xs) - 12, maxX = Math.max(...xs) + 12, minY = Math.min(...ys) - 8, maxY = Math.max(...ys) + 8;
  const cur = byId.get(current);
  return (
    <svg className="fl-svg" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} style={{ maxWidth: maxX - minX, minWidth: (maxX - minX) * 0.85 }}
      role="img" aria-label={`Flowchart of the ${p.title} program${cur ? `; now at: ${cur.label}` : ''}`}>
      <defs>
        {['n', 't'].map(k => (
          <marker key={k} id={`${uid}${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className={k === 't' ? 'fl-arrow taken' : 'fl-arrow'} />
          </marker>
        ))}
      </defs>
      {p.edges.map((e, i) => {
        const r = routes[i], on = taken.has(i);
        return (
          <g key={i} className={`fl-edge ${on ? 'taken' : ''} ${i === curEdge ? 'now' : ''}`}>
            <polyline points={r.pts.map(q => q.join(',')).join(' ')} markerEnd={`url(#${uid}${on ? 't' : 'n'})`} />
            {(e.label ?? (typeof e.when === 'string' ? e.when : undefined)) && <text x={r.lab[0]} y={r.lab[1]} textAnchor={r.anchor}>{e.label ?? e.when}</text>}
          </g>
        );
      })}
      {p.nodes.map(n => {
        const v = visits.get(n.id) ?? 0, on = n.id === current, [w, h] = half(n);
        return (
          <g key={n.id} className={`fl-node k-${n.kind} ${on ? 'on' : ''} ${v ? 'done' : ''}`}>
            <Shape n={n} />
            <text x={X(n.col)} y={Y(n.row) + 4} textAnchor="middle">{n.label}</text>
            {on && <text className="fl-here" x={X(n.col) - w - 4} y={Y(n.row) + 5} textAnchor="end">▶</text>}
            {v > 0 && <text className="fl-count" x={X(n.col) + w - 2} y={Y(n.row) - h - 3} textAnchor="end">{v > 1 ? `✓ ×${v}` : '✓'}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** The control-flow lab: pick a program, set its inputs, and step along the path C takes through its flowchart. */
export function FlowLab({ preset = 'if-else' }: { preset?: string }) {
  const [id, setId] = useState(FLOW_PROGRAMS[preset] ? preset : 'if-else');
  const p = FLOW_PROGRAMS[id];
  const [inputs, setInputs] = useState<Record<string, number>>(() => Object.fromEntries(p.inputs.map(i => [i.name, i.value])));
  const [k, setK] = useState(0);
  const pick = (nid: string) => { setId(nid); setInputs(Object.fromEntries(FLOW_PROGRAMS[nid].inputs.map(i => [i.name, i.value]))); setK(0); };
  const r = useMemo(() => runFlow(p, inputs), [p, inputs]);
  const at = Math.min(k, Math.max(0, r.path.length - 1));
  const ev = r.path[at];
  const node = p.nodes.find(n => n.id === ev?.node);
  const src = flowSource(p, inputs);
  const lines = new Set(node ? nodeLines(p, node) : []);
  const visits = new Map<string, number>();
  const taken = new Set<number>();
  r.path.slice(0, at + 1).forEach(e => { visits.set(e.node, (visits.get(e.node) ?? 0) + 1); if (e.edge >= 0) taken.add(e.edge); });
  const ops = p.whole ? operands(p, r.path.slice(0, at + 1)) : [];
  const whole = useMemo(() => p.whole ? evaluate(p.inputs.map(i => `int ${i.name} = ${inputs[i.name]};`).join(' '), p.whole) : null, [p, inputs]);
  // the condition is decided once the path has reached a node that is not one of its operands
  const decided = r.path.slice(0, at + 1).some(e => e.node !== 'start' && p.nodes.find(n => n.id === e.node)?.operand === undefined);

  return (
    <div className="viz flowlab">
      <div className="chips" role="group" aria-label="Programs">
        {Object.values(FLOW_PROGRAMS).map(q => <button key={q.id} className={`chip ${q.id === id ? 'on' : ''}`} aria-pressed={q.id === id} onClick={() => pick(q.id)}>{q.title}</button>)}
      </div>
      <p className="small"><Inline text={p.summary} /></p>
      <div className="fl-inputs">
        {p.inputs.map(i => (
          <div key={i.name} className="fl-input">
            <label htmlFor={`fl-${id}-${i.name}`}><code>{i.label}</code></label>
            <input type="range" min={i.min} max={i.max} value={inputs[i.name]} aria-label={`${i.name} slider`}
              onChange={e => { setInputs(x => ({ ...x, [i.name]: +e.target.value })); setK(0); }} />
            <input id={`fl-${id}-${i.name}`} type="number" min={i.min} max={i.max} value={inputs[i.name]}
              onChange={e => { const v = Math.max(i.min, Math.min(i.max, Math.trunc(+e.target.value || 0))); setInputs(x => ({ ...x, [i.name]: v })); setK(0); }} />
          </div>
        ))}
      </div>
      {r.path.length > 0 && <StepControls step={at} count={r.path.length} onStep={setK} label="Step" />}
      <p className="fl-now" aria-live="polite">{ev ? <Inline text={`Step ${at + 1}: ${ev.text}`} /> : null}</p>
      {!r.ok && <p className="bit-warn"><Inline text={r.message} /></p>}

      <div className="fl-row">
        <div className="fl-chart">
          <Chart p={p} visits={visits} current={ev?.node ?? ''} taken={taken} curEdge={ev?.edge ?? -1} />
          <p className="small muted">▶ = now; ✓ = already visited (×n = how many times); solid arrows = the path taken so far, dashed = not taken.</p>
        </div>
        <div className="fl-side">
          <div className="exprlab-h">C source</div>
          <pre className="ll-code" aria-label="C source">{src.map((l, i) => (
            <span key={i} className={`ll-line ${lines.has(i) ? 'on' : ''}`} aria-current={lines.has(i) ? 'step' : undefined}>
              <span className="ll-mark" aria-hidden="true">{lines.has(i) ? '▶' : ' '}</span>{l}{'\n'}
            </span>))}</pre>
          {ops.length > 0 && <>
            <div className="exprlab-h">Operands of <code>{p.whole}</code></div>
            <ul className="fl-ops">
              {ops.map(o => <li key={o.src}><code>{o.src}</code>: {o.evaluated ? <><b>evaluated</b>, {o.text.replace(/^`[^`]*` /, '')}</> : decided ? <b>skipped: never evaluated (short circuit)</b> : 'not reached yet'}</li>)}
            </ul>
            {whole && <p className="small muted">The whole condition evaluated by the expression engine: {whole.ok ? <>{show(whole.value).text}{whole.steps.filter(s => s.tag === 'skip').map(s => <span key={s.text}>; <Inline text={s.text} /></span>)}</> : <Inline text={whole.message} />}</p>}
          </>}
          <div className="exprlab-h">Output</div>
          <pre className="fl-out" aria-label="Program output">{ev?.output || ' '}</pre>
          <div className="exprlab-h">Variables</div>
          <table className="et-vars"><tbody>{(ev?.vars ?? []).map(v => <tr key={v.name}><td><code>{v.name}</code></td><td className="muted small">{v.t.name}</td><td className="mono">{v.v ? show(v.v).text : 'no value'}</td></tr>)}</tbody></table>
        </div>
      </div>
      <p className="small muted">Every condition, statement and printf argument is evaluated as C by the course&apos;s expression engine; for each program the unit tests compile it with gcc and check that the path prints exactly the same output.</p>
    </div>
  );
}
