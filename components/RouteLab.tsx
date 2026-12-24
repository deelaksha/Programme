'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CODE_LINES, PRESETS, bitOf, buildSteps, fmtAddr, match, parseOps, parseRoutes, type Snapshot, type Step } from '@/lib/routeLab';
import { StepControls } from './StepControls';
import st from './RouteLab.module.css';

const DX = 24, DY = 40, PAD = 14;

/** Positions: depth to the right, one row per leaf; a node sits on the row of its first child. */
function layout(nodes: Snapshot) {
  const has = new Set(nodes.map(n => n[0]));
  const row = new Map<string, number>();
  let rows = 0;
  const place = (p: string): number => {
    const kids = ['0', '1'].map(b => p + b).filter(c => has.has(c));
    const r = kids.length ? kids.map(place)[0] : rows++;
    row.set(p, r);
    return r;
  };
  place('');
  const depth = Math.max(0, ...nodes.map(n => n[0].length));
  return { row, rows, depth };
}

function Trie({ s, label }: { s: Step; label: string }) {
  const { row, rows, depth } = layout(s.nodes);
  const hop = new Map(s.nodes);
  const xy = (p: string) => [PAD + p.length * DX, PAD + 14 + row.get(p)! * DY] as const;
  const w = PAD * 2 + depth * DX + 150, h = PAD + 14 + rows * DY;
  const onPath = (p: string) => s.current !== null && s.current.startsWith(p);
  const box = useRef<HTMLDivElement>(null);
  const cx = s.current !== null && row.has(s.current) ? xy(s.current)[0] : null;
  useEffect(() => {   // keep the current node in view inside the scrolling box
    const b = box.current;
    if (b && cx !== null && (cx < b.scrollLeft + 20 || cx > b.scrollLeft + b.clientWidth - 40)) b.scrollLeft = Math.max(0, cx - b.clientWidth / 2);
  }, [cx]);
  return (
    <div ref={box} className={st.trieBox} tabIndex={0} role="region" aria-label={label}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        {s.nodes.filter(([p]) => p !== '').map(([p]) => {
          const [x1, y1] = xy(p.slice(0, -1)), [x2, y2] = xy(p);
          return <g key={'e' + p}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} className={onPath(p) ? st.edgeOn : st.edge} />
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 12} className={st.bitTxt} textAnchor="middle">{p.at(-1)}</text>
          </g>;
        })}
        {s.nodes.map(([p, hp]) => {
          const [x, y] = xy(p);
          const cls = [st.node, hp !== null ? st.route : '', p === s.best ? st.best : '', p === s.current ? st.cur : '', p === s.made ? st.made : ''].join(' ');
          return <g key={'n' + p}>
            <circle cx={x} cy={y} r={p === s.current ? 7 : 5} className={cls} />
            {hp !== null && <text x={x - 4} y={y - 10} className={st.routeTxt}>{`${fmtAddr(netOf(p))}/${p.length} ${hp}`}</text>}
          </g>;
        })}
      </svg>
      {hop.size === 1 && <p className="small muted">Only the root exists: the table is empty.</p>}
    </div>
  );
}
const netOf = (p: string) => [...p].reduce((a, b, i) => (a | (Number(b) << (31 - i))) >>> 0, 0);

function Bits({ s }: { s: Step }) {
  if (s.addr === undefined) return null;
  const used = s.bitsUsed;
  return (
    <div className={st.bits} aria-label={`${fmtAddr(s.addr)} in binary${s.bit >= 0 ? `; bit ${s.bit} is ${bitOf(s.addr, s.bit)}` : ''}`}>
      <span className={st.addr}>{used === undefined ? fmtAddr(s.addr) : `${fmtAddr(s.addr)}/${used}`}</span>
      <span className={st.bitRow} aria-hidden>
        {[0, 8, 16, 24].map(g => <span key={g} className={st.byte}>
          {Array.from({ length: 8 }, (_, j) => g + j).map(i => (
            <span key={i} className={`${st.bit} ${i === s.bit ? st.bitOn : ''} ${used !== undefined && i >= used ? st.host : ''}`}>{bitOf(s.addr!, i)}</span>
          ))}
        </span>)}
      </span>
    </div>
  );
}

/** A route table as a binary trie: insert, longest-prefix match and delete with pruning, one decision per step. */
export function RouteLab({ preset = 'basic' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [routesText, setRoutes] = useState(first.routes);
  const [opsText, setOps] = useState(first.ops);
  const [k, setK] = useState(0);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setRoutes(p.routes); setOps(p.ops); setK(0); };
  const edit = (f: () => void) => { f(); setK(0); setPid(''); };
  const r = useMemo(() => parseRoutes(routesText), [routesText]);
  const o = useMemo(() => parseOps(opsText), [opsText]);
  const steps = useMemo(() => ('error' in r || 'error' in o ? null : buildSteps(r.routes, o.ops)), [r, o]);
  const at = steps ? Math.min(k, steps.length - 1) : 0;
  const s = steps?.[at];
  const ops = 'error' in o ? [] : o.ops;
  const about = PRESETS.find(p => p.id === pid)?.about;
  const best = s?.best != null && s.addr !== undefined ? match(s.addr, s.best.length, s.nodes.find(n => n[0] === s.best)?.[1] ?? null) : 'none yet';
  const routeList = s ? s.nodes.filter(n => n[1] !== null).map(([p, hp]) => `${fmtAddr(netOf(p))}/${p.length} via ${hp}`).join(', ') : '';
  const pre = useRef<HTMLPreElement>(null);
  const line = s?.line ?? -1;
  useEffect(() => {   // keep the highlighted line in view inside the code box
    const p = pre.current, el = p?.children[line] as HTMLElement | undefined;
    if (p && el && (el.offsetTop < p.scrollTop || el.offsetTop + el.offsetHeight > p.scrollTop + p.clientHeight)) p.scrollTop = el.offsetTop - p.clientHeight / 3;
  }, [line]);
  const trieLabel = s ? `The trie: ${s.nodes.length} nodes, root at the left, one level per bit. Routes: ${routeList || 'none'}.${s.current !== null ? ` Current node: depth ${s.current.length}.` : ''}` : '';

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Example</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>
      {about && <p className="small">{about}</p>}

      <div className={st.inputs}>
        <label>Routes (PREFIX/LEN via NEXTHOP, separated by commas)
          <input value={routesText} spellCheck={false} onChange={e => edit(() => setRoutes(e.target.value))} aria-invalid={'error' in r} />
        </label>
        <label>Operations (lookup ADDRESS, add PREFIX/LEN via NEXTHOP, del PREFIX/LEN)
          <input value={opsText} spellCheck={false} onChange={e => edit(() => setOps(e.target.value))} aria-invalid={'error' in o} />
        </label>
      </div>
      {'error' in r && <p className="bit-warn" role="alert">Routes: {r.error}</p>}
      {'error' in o && <p className="bit-warn" role="alert">Operations: {o.error}</p>}

      {steps && s && <>
        <div className="pg-modes" role="group" aria-label="Jump to an operation">
          {ops.map((op, i) => {
            const start = steps.findIndex(x => x.op === i);
            return <button key={i} className={`chip ${s.op === i ? 'on' : ''}`} aria-pressed={s.op === i} onClick={() => setK(start)}><code>{op.text}</code></button>;
          })}
        </div>
        <StepControls step={at} count={steps.length} onStep={setK} label="Step" />
        <div className={st.cols}>
          <div className={st.code}>
            <div className="exprlab-h">The C code (from the project solution)</div>
            <pre ref={pre} className="codetrace-code" aria-label="insert, lookup and delete_route; the highlighted line runs in this step" tabIndex={0}>
              {CODE_LINES.map((line, i) => <div key={i} className={`ct-line ${i === s.line ? 'on' : ''}`} aria-current={i === s.line ? 'step' : undefined}>
                <span className="ct-n">{i + 1}</span><span className="ct-arrow" aria-hidden>{i === s.line ? '▶' : ''}</span><code>{line || ' '}</code>
              </div>)}
            </pre>
          </div>
          <div className={st.side}>
            <Bits s={s} />
            <p aria-live="polite">{s.note}</p>
            <dl className={st.state}>
              {s.oracle !== undefined && <>
                <dt>Trie: best so far</dt><dd><code>{best}</code></dd>
                <dt>Linear search</dt><dd><code>{s.oracle}</code></dd>
              </>}
              <dt>Nodes</dt><dd>{s.counters.nodes} (allocated {s.counters.allocs}, freed {s.counters.frees})</dd>
              {s.oracle !== undefined && <><dt>Nodes visited</dt><dd>{s.counters.visited}</dd></>}
            </dl>
          </div>
        </div>
        <div className="exprlab-h">The trie after this step</div>
        <Trie s={s} label={trieLabel} />
        <p className="small muted">Root at the left; each edge reads one bit (0 or 1, written under it). Filled: a route ends here. Green: best match so far. Dashed: created in this step. Large: the current node.</p>
        <div className="exprlab-h">Program output for the operations so far</div>
        <pre className={st.out}>{s.output.length ? s.output.join('\n') : ' '}</pre>
      </>}
      <p className="small muted">A deterministic model of the project&apos;s C program, not a live run. Its output, node counts and lookups were checked against that program compiled with gcc on random route sets with fixed seeds, including /0 and /32.</p>
    </div>
  );
}
