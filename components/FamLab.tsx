'use client';

import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { ELEM_TYPES, FAM_TYPES, FIXED_TYPES, HEADER_PRESETS, allocCode, allocation, declaration, famLayout, segments, type FMember, type FType, type FamSeg } from '@/lib/famLab';
import { Inline } from './Inline';
import styles from './FamLab.module.css';

const PER_ROW = 8, MAX_SHOWN = 192, MAX_N = 64, MAX_FIXED = 4;
const isIdent = (s: string) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && s !== 'data';

/** The allocation drawn one cell per byte, 8 per row. Payload cells show the byte written there when the element is a char type. */
function Bytes({ segs, total, payload, famOffset }: { segs: FamSeg[]; total: number; payload: (number | null)[]; famOffset: number }) {
  const shown = Math.min(total, MAX_SHOWN), rows: FamSeg[][] = [];
  for (let r = 0; r * PER_ROW < shown; r++) {
    const lo = r * PER_ROW, hi = Math.min(lo + PER_ROW, shown);
    rows.push(segs.filter(s => s.start < hi && s.end > lo).map(s => ({ ...s, start: Math.max(s.start, lo), end: Math.min(s.end, hi) })));
  }
  const cls = (s: FamSeg) => (s.kind === 'member' ? `c${(s.color ?? 0) % 6}` : s.kind === 'pad' ? 'pad' : s.kind === 'spare' ? 'unused' : styles.elem);
  const desc = segs.map(s => `${s.label} ${s.end - s.start === 1 ? `byte ${s.start}` : `bytes ${s.start} to ${s.end - 1}`}`).join('; ');
  return (
    <div className="ll-map" role="img" aria-label={`${total} bytes: ${desc}`}>
      {rows.map((row, r) => (
        <div key={r} className="ll-row">
          {row.map(s => (
            <div key={s.start} className={`ll-seg ${cls(s)}`} style={{ gridColumn: `span ${s.end - s.start}` }} title={`${s.label}: bytes ${s.start} to ${s.end - 1}`}>
              <span className="ll-name">{s.label}</span>
              <span className="ll-bytes">{Array.from({ length: s.end - s.start }, (_, k) => {
                const b = s.start + k, v = s.kind === 'elem' ? payload[b - famOffset] : undefined;
                return <span key={b} className="ll-byte">{v != null ? (v >= 32 && v < 127 ? `'${String.fromCharCode(v)}'` : v) : b}</span>;
              })}</span>
            </div>
          ))}
        </div>
      ))}
      {total > shown && <p className="small muted">Showing the first {MAX_SHOWN} of {total} bytes.</p>}
    </div>
  );
}

/** A struct with a flexible array member: choose the fixed part, the element type and the payload length. */
export function FamLab({ preset = 'packet' }: { preset?: string }) {
  const start = HEADER_PRESETS[preset] ?? HEADER_PRESETS.packet;
  const uid = useId();
  const [tag, setTag] = useState(start.tag);
  const [fixed, setFixed] = useState<FMember[]>(start.fixed);
  const [elem, setElem] = useState<FType>(start.elem);
  const [count, setCount] = useState<string | null>(start.count);
  const [text, setText] = useState(start.text);
  const [n, setN] = useState(Math.max(start.text.length, 3));
  const [formula, setFormula] = useState<'exact' | 'common'>('common');

  const pick = (k: string) => {
    const p = HEADER_PRESETS[k];
    setTag(p.tag); setFixed(p.fixed); setElem(p.elem); setCount(p.count); setText(p.text); setN(Math.max(p.text.length, 3));
  };
  const edit = (i: number, m: Partial<FMember>) => setFixed(f => f.map((x, k) => (k === i ? { ...x, ...m } : x)));

  const problems: string[] = [];
  if (!isIdent(tag)) problems.push(`\`${tag || '(empty)'}\` is not a valid tag name`);
  const names = new Set<string>();
  fixed.forEach((m, i) => {
    if (!isIdent(m.name)) problems.push(`member ${i + 1}: \`${m.name || '(empty)'}\` is not a valid name (and \`data\` is taken by the flexible member)`);
    else if (names.has(m.name)) problems.push(`member ${i + 1}: \`${m.name}\` is used twice`);
    names.add(m.name);
  });

  const l = famLayout(fixed, elem);
  const a = allocation(l, n);
  const total = formula === 'exact' ? a.exact : a.common;
  const segs = segments(l, n, formula);
  const byteElem = l.elemSize === 1;
  const payload: (number | null)[] = byteElem ? Array.from({ length: n }, (_, i) => (i < text.length ? text.charCodeAt(i) & 0xff : null)) : [];
  const countMember = count && fixed.some(m => m.name === count && !m.type.endsWith('*') && m.type !== 'char' && m.type !== 'double' && m.type !== 'float') ? count : null;
  const T = `struct ${tag || 'T'}`;

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Examples">
        {Object.entries(HEADER_PRESETS).map(([k, p]) => <button key={k} className="chip" onClick={() => pick(k)}><code>{p.label}</code></button>)}
      </div>

      <div className="ll-head">
        <label>tag <input value={tag} onChange={e => setTag(e.target.value)} spellCheck={false} className="mono" /></label>
      </div>

      <div className="exprlab-h">The fixed part (at least one named member is required)</div>
      <ol className="ll-members">
        {fixed.map((m, i) => (
          <li key={i}>
            <span className={`ic-dot c${i % 6}`} aria-hidden />
            <select aria-label={`Type of member ${i + 1}`} value={m.type} onChange={e => edit(i, { type: e.target.value as FType })} className="mono">
              {FIXED_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input aria-label={`Name of member ${i + 1}`} value={m.name} onChange={e => edit(i, { name: e.target.value })} spellCheck={false} className="mono ll-name-in" />
            <span className="ll-btns"><button className="ghost-dark" onClick={() => setFixed(f => f.filter((_, k) => k !== i))} disabled={fixed.length === 1} aria-label={`Remove ${m.name || `member ${i + 1}`}`}><X size={14} /></button></span>
          </li>
        ))}
      </ol>
      <button className="ghost-dark ll-add" disabled={fixed.length >= MAX_FIXED} onClick={() => {
        const name = ['a', 'b', 'c', 'd', 'e'].find(c => !names.has(c)) ?? 'x';
        setFixed(f => [...f, { name, type: 'char' }]);
      }}><Plus size={14} /> Add member</button>

      <div className={styles.row}>
        <div><span className="exprlab-h" id={`${uid}-e`}>Flexible member element type</span>
          <span className="seg" role="group" aria-labelledby={`${uid}-e`}>{ELEM_TYPES.map(t => <button key={t} className={elem === t ? 'on' : ''} aria-pressed={elem === t} onClick={() => setElem(t)}>{t}</button>)}</span>
        </div>
        <label className={styles.field}><span className="exprlab-h">Payload length n = {n}</span>
          <input type="range" min={0} max={MAX_N} value={n} onChange={e => setN(+e.target.value)} aria-valuetext={`${n} elements`} />
        </label>
        {byteElem && <label className={styles.field}><span className="exprlab-h">Payload text (bytes written to data)</span>
          <input value={text} maxLength={MAX_N} onChange={e => { setText(e.target.value); setN(Math.max(e.target.value.length, 0)); }} spellCheck={false} className="mono" />
        </label>}
      </div>
      {problems.length > 0 && <div className="bit-warn" role="status">{problems.map((p, i) => <div key={i}><Inline text={p} /></div>)}</div>}

      <div className="exprlab-h">Declaration</div>
      <pre className="ll-decl"><code>{declaration(tag || 'T', fixed, elem)}</code></pre>

      <div aria-live="polite">
        <div className="table-wrap ll-table">
          <table>
            <thead><tr><th>Quantity</th><th>Value</th><th>Why</th></tr></thead>
            <tbody>
              {l.fixed.map((m, i) => <tr key={i}><td className="mono">offsetof({T}, {m.name})</td><td className="mono">{m.offset}</td><td className="small">{m.type} is {m.size} byte{m.size === 1 ? '' : 's'}, aligned to {m.align}</td></tr>)}
              <tr><td className="mono">offsetof({T}, data)</td><td className="mono"><b>{l.famOffset}</b></td><td className="small">{l.famGap ? `${l.famGap} byte${l.famGap === 1 ? '' : 's'} of padding first, so that data[0] is aligned to ${FAM_TYPES[elem].align}` : 'right after the last fixed member'}</td></tr>
              <tr><td className="mono">sizeof({T})</td><td className="mono"><b>{l.size}</b></td><td className="small">{l.tail ? `offsetof(data) rounded up to the struct alignment ${l.align}: ${l.tail} tail byte${l.tail === 1 ? '' : 's'} that data[] overlaps` : `the flexible member adds nothing; ${l.size} is already a multiple of the alignment ${l.align}`}</td></tr>
              <tr><td className="mono">n * sizeof p-&gt;data[0]</td><td className="mono">{a.payload}</td><td className="small">{n} × {l.elemSize}</td></tr>
              <tr className={formula === 'exact' ? styles.on : ''}><td className="mono">offsetof + payload</td><td className="mono"><b>{a.exact}</b></td><td className="small">the exact minimum</td></tr>
              <tr className={formula === 'common' ? styles.on : ''}><td className="mono">sizeof + payload</td><td className="mono"><b>{a.common}</b></td><td className="small">{a.wasted ? `the usual formula: always enough, ${a.wasted} byte${a.wasted === 1 ? '' : 's'} more than needed` : 'the usual formula: here exactly the minimum'}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="exprlab-h" id={`${uid}-f`}>Byte map of the block malloc returns</div>
        <span className="seg" role="group" aria-labelledby={`${uid}-f`}>
          <button className={formula === 'common' ? 'on' : ''} aria-pressed={formula === 'common'} onClick={() => setFormula('common')}>sizeof + payload</button>
          <button className={formula === 'exact' ? 'on' : ''} aria-pressed={formula === 'exact'} onClick={() => setFormula('exact')}>offsetof + payload</button>
        </span>
        <p className="small muted">{total} bytes, numbered by offset from the start of the block. {byteElem ? 'Payload cells show the byte stored there; empty ones are not yet written (indeterminate).' : 'Each data[i] cell is one element.'}</p>
        <Bytes segs={segs} total={total} payload={payload} famOffset={l.famOffset} />
        {n === 0 && <p className="small"><Inline text={`With n = 0 the block holds only the fixed part. \`p->data\` still names the place where elements would start, but there is no element to read or write.`} /></p>}
      </div>

      <div className="exprlab-h">Allocating and releasing it</div>
      <pre className="ll-decl"><code>{allocCode(tag || 'T', countMember)}</code></pre>
      <p className="small"><Inline text={`The header and the payload are **one** block, so one \`malloc\` creates them and one \`free\` releases them. The check before \`malloc\` refuses an \`n\` for which \`sizeof *p + n * sizeof p->data[0]\` would wrap past \`SIZE_MAX\` ([[allocation-overflow]]).`} /></p>
      <p className="small muted">Offsets and sizes follow the x86-64 System V rules gcc uses; the test suite checks them against gcc.</p>
    </div>
  );
}

