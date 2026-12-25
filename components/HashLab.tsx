'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CHAIN_C, MAX_OPS, MAX_SIZE, OPEN_C, PRESETS, fnv1a, parseOps, parseSize, run, type Mode, type Slot, type Step, type View } from '@/lib/hashLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './HashLab.module.css';

const CODE = { chain: CHAIN_C.split('\n'), open: OPEN_C.split('\n') };
const homeOf = (key: string, cap: number) => fnv1a(key) % cap;

/** What one bucket or slot holds, as text (for the before/after line and the text alternative). */
function cellText(v: View, i: number): string {
  if (v.kind === 'chain') { const b = v.buckets[i]; return b && b.length ? b.map(e => `${e.key}=${e.value}`).join(' -> ') : 'empty'; }
  const s = v.slots[i];
  return !s ? '(not in this table)' : s.state === 'used' ? `${s.key}=${s.value}` : s.state === 'deleted' ? 'tombstone' : 'empty';
}

function describe(v: View): string {
  if (v.kind === 'chain') return `${v.buckets.length} buckets. ` + v.buckets.map((b, i) => (b.length ? `bucket ${i}: ${cellText(v, i)}` : '')).filter(Boolean).join('; ') + '.';
  return `${v.slots.length} slots. ` + v.slots.map((s, i) => (s.state !== 'empty' ? `slot ${i}: ${cellText(v, i)}` : '')).filter(Boolean).join('; ') + '.';
}

/** Hash tables, one operation at a time: the hash, the bucket or probe sequence, and the C line that runs. */
export function HashLab({ preset = 'chain' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [mode, setMode] = useState<Mode>(first.mode);
  const [ops, setOps] = useState(first.ops);
  const [size, setSize] = useState(String(first.size));
  const [k, setK] = useState(0);
  const codeRef = useRef<HTMLPreElement>(null);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setMode(p.mode); setOps(p.ops); setSize(String(p.size)); setK(0); };
  const edit = (f: () => void) => { f(); setK(0); setPid(''); };
  const parsed = useMemo(() => parseOps(ops), [ops]);
  const n = parseSize(size);
  const steps = useMemo<Step[] | null>(() => ('error' in parsed || n === null ? null : run(mode, n, parsed.ops)), [parsed, n, mode]);
  const at = steps ? Math.min(k, steps.length - 1) : 0;
  const s = steps?.[at];
  const prev = steps && at > 0 ? steps[at - 1] : undefined;
  const code = CODE[mode];
  const about = PRESETS.find(p => p.id === pid)?.about;

  useEffect(() => {
    const pre = codeRef.current, line = pre?.querySelector<HTMLElement>('[aria-current="step"]');
    if (pre && line) pre.scrollTop = Math.max(0, line.offsetTop - pre.clientHeight / 2);
  }, [s?.line, mode]);

  const opList = !('error' in parsed) ? parsed.ops : [];
  const focusIdx = s ? (s.focus.bucket ?? s.focus.slot) : undefined;
  const changed = (i: number) => !!prev && prev.view.kind === s!.view.kind && cellText(prev.view, i) !== cellText(s!.view, i);

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Example</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>
      {about && <p className="small">{about}</p>}

      <div className={st.row}>
        <fieldset className={st.mode}>
          <legend>Collisions handled by</legend>
          {(['chain', 'open'] as Mode[]).map(m => (
            <label key={m}><input type="radio" name={`${uid}-mode`} checked={mode === m} onChange={() => edit(() => setMode(m))} /> {m === 'chain' ? 'separate chaining' : 'linear probing'}</label>
          ))}
        </fieldset>
        <label>{mode === 'chain' ? 'buckets' : 'slots'} (1 to {MAX_SIZE})
          <input value={size} size={4} inputMode="numeric" onChange={e => edit(() => setSize(e.target.value))} aria-invalid={n === null} aria-describedby={n === null ? `${uid}-se` : undefined} />
        </label>
      </div>
      <label className={st.ops}>operations: <code>put KEY VALUE</code>, <code>get KEY</code>, <code>del KEY</code>, separated by commas (at most {MAX_OPS})
        <textarea value={ops} rows={3} spellCheck={false} onChange={e => edit(() => setOps(e.target.value))} aria-invalid={'error' in parsed} aria-describedby={'error' in parsed ? `${uid}-oe` : undefined} />
      </label>
      {n === null && <p className="bit-warn" id={`${uid}-se`} role="alert">The table size must be a whole number from 1 to {MAX_SIZE}.</p>}
      {'error' in parsed && <p className="bit-warn" id={`${uid}-oe`} role="alert">{parsed.error}</p>}

      {steps && s && <>
        <ol className={st.opsList} aria-label="Operations; the current one is marked">
          {opList.map((o, i) => <li key={i} className={i === s.op ? st.cur : i < s.op || s.op < 0 ? st.done : ''} aria-current={i === s.op ? 'step' : undefined}>
            <code>{o.op} {o.key}{o.op === 'put' ? ` ${o.value}` : ''}</code></li>)}
          {opList.length === 0 && <li className={st.done}>(no operations)</li>}
        </ol>
        <StepControls step={at} count={steps.length} onStep={setK} />
        <div className="exprlab-row sl-row">
          <div>
            <div className="exprlab-h">The C program ({mode === 'chain' ? 'separate chaining' : 'open addressing'})</div>
            <pre ref={codeRef} className={`codetrace-code ${st.code}`} aria-label="Source code; the highlighted line runs in this step" tabIndex={0}>
              {code.map((line, i) => <div key={i} className={`ct-line ${i === s.line ? 'on' : ''}`} aria-current={i === s.line ? 'step' : undefined}>
                <span className="ct-n">{i + 1}</span><span className="ct-arrow" aria-hidden>{i === s.line ? '▶' : ''}</span><code>{line || ' '}</code>
              </div>)}
            </pre>
          </div>
          <div>
            <div aria-live="polite" aria-atomic="true"><p><Inline text={s.note} /></p></div>
            {s.hash && <dl className={st.hash}>
              <dt>key</dt><dd><code>&quot;{s.hash.key}&quot;</code></dd>
              <dt>hash(key)</dt><dd><code>{s.hash.h}</code> <span className="muted">(0x{s.hash.h.toString(16).padStart(8, '0')})</span></dd>
              <dt>index</dt><dd><code>{s.hash.h} % {s.hash.n} = {s.hash.idx}</code></dd>
            </dl>}
            {focusIdx !== undefined && prev && <p className="small">{s.view.kind === 'chain' ? 'Bucket' : 'Slot'} {focusIdx}: before <code>{cellText(prev.view, focusIdx)}</code>, after <code>{cellText(s.view, focusIdx)}</code></p>}
            <Counters s={s} />
          </div>
        </div>

        <div className="exprlab-h">{s.view.kind === 'chain' ? 'Buckets and chains' : 'Slots'}</div>
        <div className={st.diagram} role="region" aria-label={`Table diagram. ${describe(s.view)}`} tabIndex={0}>
          {s.view.kind === 'chain'
            ? s.view.buckets.map((b, i) => (
              <div key={i} className={`${st.bucket} ${i === s.focus.bucket ? st.focus : ''} ${changed(i) ? st.changed : ''}`}>
                <span className={st.idx}>[{i}]</span>
                {b.length === 0 ? <span className={st.null}>NULL</span> : b.map((e, j) => (
                  <span key={j} className={st.link}><span aria-hidden>→</span><span className={`${st.entry} ${i === s.focus.bucket && j === s.focus.entry ? st.on : ''}`}>{e.key}={e.value}</span></span>
                ))}
              </div>))
            : <>
              {s.view.old && <><p className="small muted">Old array (being rehashed):</p><Slots slots={s.view.old} focus={s.focus.oldSlot} /><p className="small muted">New array:</p></>}
              <Slots slots={s.view.slots} focus={s.focus.slot} probes={s.focus.probes} changed={i => changed(i)} />
            </>}
        </div>
        {s.view.kind === 'open' && <p className="small muted">· empty · <b>✝</b> tombstone · <i>h</i> the key&apos;s home slot · numbered badges: the order of the probes in this search</p>}

        <div className="exprlab-h">Output so far</div>
        <pre className={st.out} tabIndex={0} role="region" aria-label="Program output so far">{s.out || ' '}</pre>
      </>}
      <p className="small muted">A model of the two C programs on this page (FNV-1a hash, % table size). Its hashes, indexes, compares, probes and final table were checked against the real programs built with gcc on more than 100 operation lists.</p>
    </div>
  );
}

function Counters({ s }: { s: Step }) {
  const v = s.view;
  const load = v.kind === 'chain' ? `${v.count}/${v.buckets.length}` : `${v.used + v.tombs}/${v.slots.length}`;
  const rows: [string, string | number][] = v.kind === 'chain'
    ? [['keys', v.count], ['load', load], ['compares', s.c.compares], ['allocations', s.c.allocs], ['frees', s.c.frees]]
    : [['keys', v.used], ['tombstones', v.tombs], ['load (used + tombstones)', load], ['probes', s.c.probes], ['moves (rehash)', s.c.moves], ['allocations', s.c.allocs], ['frees', s.c.frees]];
  return <table className="ct-vars"><tbody>{rows.map(([a, b]) => <tr key={a}><td>{a}</td><td className="ct-val"><code>{b}</code></td></tr>)}</tbody></table>;
}

function Slots({ slots, focus, probes, changed }: { slots: Slot[]; focus?: number; probes?: number[]; changed?: (i: number) => boolean }) {
  const cap = slots.length;
  return (
    <div className={st.slots}>
      {slots.map((x, i) => {
        const order = probes ? probes.indexOf(i) : -1;
        const home = x.state === 'used' ? homeOf(x.key, cap) : -1;
        return (
          <div key={i} className={`${st.slot} ${st[x.state]} ${i === focus ? st.focus : ''} ${changed?.(i) ? st.changed : ''}`}>
            <span className={st.idx}>[{i}]</span>
            <span className={st.val}>{x.state === 'used' ? `${x.key}=${x.value}` : x.state === 'deleted' ? '✝' : '·'}</span>
            {x.state === 'used' && <span className={st.home}>h {home}</span>}
            {order >= 0 && <span className={st.badge} aria-label={`probe ${order + 1}`}>{order + 1}</span>}
          </div>);
      })}
    </div>
  );
}
