'use client';

import { useId, useMemo, useState } from 'react';
import { PRESETS, TRAVERSALS, COMMANDS, layout, parseOps, part, run, stdinOf, treeText, type Kind, type Step } from '@/lib/treeLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './TreeLab.module.css';

const COL = 46, ROW = 58, R = 16, PAD = 24;
const COUNTERS: Record<Kind, [keyof Step['c'], string][]> = {
  bst: [['comparisons', 'comparisons'], ['allocated', 'nodes allocated'], ['freed', 'nodes freed']],
  heap: [['comparisons', 'comparisons'], ['swaps', 'swaps']],
  trie: [['steps', 'links followed'], ['allocated', 'nodes allocated'], ['freed', 'nodes freed']],
};
const structText = (s: Step | undefined, kind: Kind) => {
  if (!s) return 'nothing yet';
  if (kind === 'heap') return s.arr && s.arr.length ? `[${s.arr.join(', ')}]` : 'empty';
  return s.tree ? treeText(s.tree, kind === 'bst') : kind === 'trie' ? 'all freed' : 'empty';
};

function Diagram({ s, kind, label }: { s: Step; kind: Kind; label: string }) {
  const L = layout(s.tree, kind !== 'trie');
  const pos = new Map(L.nodes.map(n => [n.id, n]));
  const X = (x: number) => PAD + x * COL + COL / 2, Y = (y: number) => PAD + y * ROW;
  const W = 2 * PAD + L.width * COL, H = 2 * PAD + L.depth * ROW;
  const focus = new Set(s.focus);
  const queued = new Set(s.queue ?? []);
  return (
    <div className={st.diagram} tabIndex={0} role="region" aria-label={`${label} (scrolls sideways when wide)`}>
      {L.nodes.length === 0 ? <p className="small muted">{kind === 'trie' ? 'Every node has been freed.' : kind === 'heap' ? 'The heap is empty (size 0).' : 'The tree is empty (root is NULL).'}</p> : (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${structText(s, kind)}${s.focus.length ? `. Highlighted: ${s.focus.map(id => (kind === 'heap' ? `index ${id}` : pos.get(id)?.label || 'root')).join(', ')}` : ''}`}>
          {L.nodes.filter(n => n.parent !== undefined).map(n => {
            const p = pos.get(n.parent!)!;
            return <g key={`e${n.id}`}>
              <line x1={X(p.x)} y1={Y(p.y)} x2={X(n.x)} y2={Y(n.y)} className={st.edge} />
              {kind === 'trie' && <text x={(X(p.x) + X(n.x)) / 2 - 8} y={(Y(p.y) + Y(n.y)) / 2} className={st.edgeLabel}>{n.label}</text>}
            </g>;
          })}
          {L.nodes.map(n => (
            <g key={n.id} className={`${st.node} ${focus.has(n.id) ? st.focus : ''} ${queued.has(n.id) ? st.queued : ''}`}>
              <circle cx={X(n.x)} cy={Y(n.y)} r={R} />
              {n.end && <circle cx={X(n.x)} cy={Y(n.y)} r={R - 4} className={st.endRing} />}
              <text x={X(n.x)} y={Y(n.y) + 4} textAnchor="middle">{kind === 'trie' ? (n.parent === undefined ? '·' : n.label) : n.label}</text>
              {kind === 'heap' && <text x={X(n.x)} y={Y(n.y) - R - 4} textAnchor="middle" className={st.index}>{n.id}</text>}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

/** Trees, heaps and tries: a command list run step by step, with the C line, the structure, the counters and the output. */
export function TreeLab({ preset = 'bst' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [kind, setKind] = useState<Kind>(first.kind);
  const [text, setText] = useState(first.ops);
  const [order, setOrder] = useState(first.order ?? '');
  const [k, setK] = useState(0);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setKind(p.kind); setText(p.ops); setOrder(p.order ?? ''); setK(0); };
  const parsed = useMemo(() => parseOps(kind, text), [kind, text]);
  const ops = 'ops' in parsed ? (kind === 'bst' && order ? [...parsed.ops, order] : parsed.ops) : null;
  const key = ops ? ops.join('\n') : '';
  const res = useMemo(() => (ops ? run(kind, ops) : null), [kind, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = res?.steps ?? [];
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const cur = steps[at], prev = at > 0 ? steps[at - 1] : undefined;
  const code = cur ? part(kind, cur.fn).split('\n') : [];
  if (code.length && code[code.length - 1] === '') code.pop();
  const opStart = (i: number) => steps.findIndex(s => s.op === i);
  const p = PRESETS.find(x => x.id === pid);
  const lines = cur ? cur.out.split('\n') : [];

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Example</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(x => <button key={x.id} className={`chip ${pid === x.id ? 'on' : ''}`} aria-pressed={pid === x.id} onClick={() => pick(x.id)}>{x.title}</button>)}
      </div>
      {p && <p className="small"><Inline text={p.note} /></p>}

      <div className={st.inputs}>
        <label className={st.opsLabel}>Commands, separated by commas
          <textarea rows={3} value={text} spellCheck={false} aria-invalid={'error' in parsed} aria-describedby={`${uid}-help`}
            onChange={e => { setText(e.target.value); setPid(''); setK(0); }} />
        </label>
        {kind === 'bst' && <label className={st.order}>Traversal at the end
          <select value={order} onChange={e => { setOrder(e.target.value); setPid(''); setK(0); }}>
            <option value="">none</option>
            {TRAVERSALS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>}
      </div>
      <p className="small muted" id={`${uid}-help`}>{kind === 'bst' ? 'A binary search tree of student ids.' : kind === 'heap' ? 'A min-heap of ints.' : 'A trie of lowercase words.'} Commands: {COMMANDS[kind].help}.</p>
      {'error' in parsed && <p className="bit-warn" role="alert">{parsed.error}</p>}

      {res && cur && <>
        <div className={st.opchips} role="group" aria-label="Jump to a command">
          {ops!.map((o, i) => <button key={i} className={`${st.op} ${cur.op === i ? st.opOn : ''}`} aria-current={cur.op === i ? 'step' : undefined} onClick={() => setK(opStart(i))}>{o}</button>)}
          <button className={`${st.op} ${cur.op === ops!.length ? st.opOn : ''}`} aria-current={cur.op === ops!.length ? 'step' : undefined} onClick={() => setK(opStart(ops!.length))}>end: free</button>
        </div>
        <StepControls step={at} count={steps.length} onStep={setK} label="Step" />
        <p className={st.note} aria-live="polite"><b>{cur.op < 0 ? 'Setup' : cur.op < ops!.length ? ops![cur.op] : 'End of input'}:</b> <Inline text={cur.note} /></p>

        <div className="exprlab-row">
          <div>
            <div className="exprlab-h">C: {cur.fn === 'main' ? 'main' : `${cur.fn}()`}</div>
            <pre className="ll-code" tabIndex={0} aria-label={`The C code of ${cur.fn}, line ${cur.line + 1} highlighted`}>{code.map((l, i) => (
              <span key={i} className={`ll-line ${i === cur.line ? 'on' : ''}`} aria-current={i === cur.line ? 'step' : undefined}>
                <span className="ll-mark" aria-hidden="true">{i === cur.line ? '▶' : ' '}</span>{l}{'\n'}
              </span>))}</pre>
            <div className="exprlab-h">Counters</div>
            <dl className={st.counters}>
              {COUNTERS[kind].map(([c, name]) => {
                const d = cur.c[c] - (prev?.c[c] ?? 0);
                return <div key={c} className={d ? st.changed : ''}><dt>{name}</dt><dd>{cur.c[c]}{d ? ` (+${d})` : ''}</dd></div>;
              })}
              {kind === 'heap' && <div><dt>size / capacity</dt><dd>{cur.arr?.length ?? 0} / {cur.cap ?? 0}</dd></div>}
            </dl>
          </div>
          <div>
            <div className="exprlab-h">{kind === 'heap' ? 'The heap as a tree' : kind === 'trie' ? 'The trie (double ring: a word ends here)' : 'The tree'}</div>
            <Diagram s={cur} kind={kind} label={kind === 'heap' ? 'The heap drawn as a tree, array index above each node' : kind === 'trie' ? 'The trie' : 'The binary search tree'} />
            {kind === 'heap' && <>
              <div className="exprlab-h">The array that stores it</div>
              <div className={st.diagram} tabIndex={0} role="region" aria-label={`The array: ${structText(cur, 'heap')}, capacity ${cur.cap ?? 0}`}>
                <div className={st.arr}>
                  {Array.from({ length: Math.max(cur.cap ?? 0, cur.arr?.length ?? 0) }, (_, i) => (
                    <div key={i} className={`${st.cell} ${i >= (cur.arr?.length ?? 0) ? st.spare : ''} ${cur.focus.includes(i) ? st.cellOn : ''}`}>
                      <span className={st.idx}>{i}</span><span>{i < (cur.arr?.length ?? 0) ? cur.arr![i] : ''}</span>
                    </div>))}
                </div>
              </div>
              <p className="small muted">Parent of index i: (i - 1) / 2. Children: 2i + 1 and 2i + 2. Empty cells are spare capacity.</p>
            </>}
            {cur.queue && <p className="small">Queue (front first): {cur.queue.length ? cur.queue.map(id => <span key={id} className={st.q}>{L(res.steps, at, id)}</span>) : 'empty'}</p>}
            <dl className={st.ba}>
              <dt>Before</dt><dd><code>{structText(prev, kind)}</code></dd>
              <dt>After</dt><dd><code>{structText(cur, kind)}</code></dd>
            </dl>
          </div>
        </div>

        <div className="exprlab-h">Output so far</div>
        <pre className={st.out} tabIndex={0} role="region" aria-label="Program output so far">{lines.join('\n') || ' '}</pre>
        <details className="small">
          <summary>Run the same commands in the real program</summary>
          <p>The lesson&apos;s example program reads one command per line. Give it this input:</p>
          <pre className={st.out}>{stdinOf(ops!)}</pre>
        </details>
      </>}
      <p className="small muted">A model of the lesson&apos;s three C programs, step by step. Its output and counters were checked against the real programs (gcc -std=c17 with AddressSanitizer and UBSan) on hundreds of command lists.</p>
    </div>
  );
}

/** The label of node `id` in the tree at step `at` (for the level-order queue). */
function L(steps: Step[], at: number, id: number): string {
  const find = (t: Step['tree']): string | null => !t ? null : t.id === id ? t.label : t.kids.reduce<string | null>((a, k) => a ?? find(k), null);
  return find(steps[at].tree) ?? '?';
}
