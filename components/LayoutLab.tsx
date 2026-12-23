'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Plus, X } from 'lucide-react';
import { LTYPE_NAMES, declaration, isIdentifier, layout, parseDims, reorderByAlignment, type Gap, type LKind, type LMember, type LType, type Placed } from '@/lib/layout';
import { Inline } from './Inline';

type Row = { id: number; name: string; type: LType; dims: string };
type Preset = { label: string; kind: LKind; tag: string; members: [string, LType, string?][] };

const PRESETS: Record<string, Preset> = {
  padding: { label: 'char, int, char', kind: 'struct', tag: 'padded', members: [['a', 'char'], ['n', 'int'], ['b', 'char']] },
  reorder: { label: 'char, double, char, int', kind: 'struct', tag: 'record', members: [['flag', 'char'], ['value', 'double'], ['grade', 'char'], ['id', 'int']] },
  union: { label: 'union: int, float, char[4]', kind: 'union', tag: 'word', members: [['i', 'int'], ['f', 'float'], ['bytes', 'char', '4']] },
  network: { label: 'network header', kind: 'struct', tag: 'header', members: [['version', 'uint8_t'], ['flags', 'uint8_t'], ['length', 'uint16_t'], ['seq', 'uint32_t']] },
};
const MAX_MEMBERS = 12, MAX_BYTES = 256, PER_ROW = 8;

let nextId = 1;
const rowsOf = (p: Preset): Row[] => p.members.map(([name, type, dims]) => ({ id: nextId++, name, type, dims: dims ?? '' }));

type Seg = { start: number; end: number; label: string; color: number | 'pad' | 'unused'; elem?: number; base?: number };

/** One cell per byte, 8 per row; a run that crosses a row boundary is drawn as one piece per row. */
function ByteMap({ segs, total, label }: { segs: Seg[]; total: number; label: string }) {
  const shown = Math.min(total, MAX_BYTES), rows: Seg[][] = [];
  for (let r = 0; r * PER_ROW < shown; r++) {
    const lo = r * PER_ROW, hi = Math.min(lo + PER_ROW, shown);
    rows.push(segs.filter(s => s.start < hi && s.end > lo).map(s => ({ ...s, start: Math.max(s.start, lo), end: Math.min(s.end, hi), base: s.start })));
  }
  return (
    <div className="ll-map" role="img" aria-label={label}>
      {rows.map((row, r) => (
        <div key={r} className="ll-row">
          {row.map(s => (
            <div key={s.start} className={`ll-seg ${typeof s.color === 'number' ? `c${s.color % 6}` : s.color}`} style={{ gridColumn: `span ${s.end - s.start}` }} title={`${s.label}: bytes ${s.start} to ${s.end - 1}`}>
              <span className="ll-name">{s.label}</span>
              <span className="ll-bytes">{Array.from({ length: s.end - s.start }, (_, k) => {
                const b = s.start + k, el = s.elem && b > s.base! && (b - s.base!) % s.elem === 0;
                return <span key={b} className={`ll-byte ${el ? 'el' : ''}`}>{b}</span>;
              })}</span>
            </div>
          ))}
        </div>
      ))}
      {total > shown && <p className="small muted">Showing the first {MAX_BYTES} of {total} bytes.</p>}
    </div>
  );
}

/** Build a struct or union member by member and see where gcc puts every byte. */
export function LayoutLab({ preset = 'padding' }: { preset?: string }) {
  const start = PRESETS[preset] ?? PRESETS.padding;
  const [kind, setKind] = useState<LKind>(start.kind);
  const [tag, setTag] = useState(start.tag);
  const [packed, setPacked] = useState(false);
  const [rows, setRows] = useState<Row[]>(() => rowsOf(start));
  const [copied, setCopied] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  const pick = (p: Preset) => { setKind(p.kind); setTag(p.tag); setPacked(false); setRows(rowsOf(p)); };
  const edit = (id: number, patch: Partial<Row>) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) => setRows(rs => { const c = [...rs]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c; });
  const remove = (i: number) => setRows(rs => rs.filter((_, k) => k !== i));
  const add = () => {
    const used = new Set(rows.map(r => r.name));
    const name = 'abcdefghijklmnopqrstuvwxyz'.split('').find(c => !used.has(c)) ?? `m${rows.length}`;
    setRows(rs => [...rs, { id: nextId++, name, type: 'int', dims: '' }]);
    requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>('li:last-child input')?.focus());
  };

  const problems: string[] = [];
  if (!isIdentifier(tag)) problems.push(`\`${tag || '(empty)'}\` is not a valid tag name`);
  const seen = new Set<string>();
  const members: LMember[] = rows.map((r, i) => {
    if (!isIdentifier(r.name)) problems.push(`member ${i + 1}: \`${r.name || '(empty)'}\` is not a valid name`);
    else if (seen.has(r.name)) problems.push(`member ${i + 1}: the name \`${r.name}\` is used twice`);
    seen.add(r.name);
    const dims = parseDims(r.dims);
    if (!dims) problems.push(`member ${i + 1}: array length must be whole numbers from 1 to 64, like \`4\` or \`[2][3]\``);
    return { name: r.name, type: r.type, dims: dims ?? [] };
  });

  const lay = useMemo(() => layout(kind, members, packed), [kind, packed, JSON.stringify(members)]); // eslint-disable-line react-hooks/exhaustive-deps
  const decl = declaration(kind, tag || 'example', members, packed);
  const better = kind === 'struct' && !packed ? reorderByAlignment(members) : null;
  const betterLay = better ? layout('struct', better) : null;
  const sameOrder = better ? better.every((m, i) => m === members[i]) : true;
  const internal = lay.gaps.filter(g => g.where === 'internal').reduce((a, g) => a + g.size, 0);
  const tail = lay.padding - internal;

  // byte-map segments
  const struct = kind === 'struct';
  const structSegs: Seg[] = [
    ...lay.members.map((m, i) => ({ start: m.offset, end: m.offset + m.size, label: m.name, color: i, elem: m.count > 1 ? m.elemSize : undefined })),
    ...lay.gaps.map(g => ({ start: g.offset, end: g.offset + g.size, label: 'padding', color: 'pad' as const })),
  ].sort((a, b) => a.start - b.start);
  const biggest = Math.max(...lay.members.map(m => m.size));
  const describe = (segs: Seg[]) => segs.map(s => `${s.label} ${s.end - s.start === 1 ? `byte ${s.start}` : `bytes ${s.start} to ${s.end - 1}`}`).join('; ');

  const tableRows: { key: string; offset: number; i?: number; m?: Placed; g?: Gap }[] = [
    ...lay.members.map((m, i) => ({ key: `m${i}`, m, i, offset: m.offset })),
    ...lay.gaps.map((g, i) => ({ key: `g${i}`, g, offset: g.offset })),
  ].sort((a, b) => a.offset - b.offset);

  async function copy() {
    try { await navigator.clipboard.writeText(decl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked: the text is still selectable */ }
  }

  return (
    <div className="viz layoutlab">
      <div className="chips" role="group" aria-label="Examples">
        {Object.entries(PRESETS).map(([k, p]) => <button key={k} className="chip" onClick={() => pick(p)}>{p.label}</button>)}
      </div>

      <div className="ll-head">
        <span className="seg" role="group" aria-label="Kind">
          {(['struct', 'union'] as const).map(k => <button key={k} className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}
        </span>
        <label>tag <input value={tag} onChange={e => setTag(e.target.value)} spellCheck={false} className="mono" /></label>
        <label className="ll-check"><input type="checkbox" checked={packed} onChange={e => setPacked(e.target.checked)} /> <code>__attribute__((packed))</code></label>
      </div>

      <div className="exprlab-h">Members, in declaration order</div>
      <ol className="ll-members" ref={list}>
        {rows.map((r, i) => (
          <li key={r.id}>
            <span className={`ic-dot c${i % 6}`} aria-hidden />
            <input aria-label={`Name of member ${i + 1}`} value={r.name} onChange={e => edit(r.id, { name: e.target.value })} spellCheck={false} className="mono ll-name-in" />
            <select aria-label={`Type of member ${i + 1}`} value={r.type} onChange={e => edit(r.id, { type: e.target.value as LType })} className="mono">
              {LTYPE_NAMES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input aria-label={`Array length of member ${i + 1} (empty for a single value, [2][3] for nested arrays)`} placeholder="[n]" value={r.dims} onChange={e => edit(r.id, { dims: e.target.value })} spellCheck={false} className="mono ll-dims-in" />
            <span className="ll-btns">
              <button className="ghost-dark" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${r.name || `member ${i + 1}`} up`}><ArrowUp size={14} /></button>
              <button className="ghost-dark" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${r.name || `member ${i + 1}`} down`}><ArrowDown size={14} /></button>
              <button className="ghost-dark" onClick={() => remove(i)} disabled={rows.length === 1} aria-label={`Remove ${r.name || `member ${i + 1}`}`}><X size={14} /></button>
            </span>
          </li>
        ))}
      </ol>
      <button className="ghost-dark ll-add" onClick={add} disabled={rows.length >= MAX_MEMBERS}><Plus size={14} /> Add member</button>
      {problems.length > 0 && <div className="bit-warn" role="status">{problems.map((p, i) => <div key={i}><Inline text={p} /></div>)}<div>The layout below ignores names; fix these before copying the declaration.</div></div>}

      <div aria-live="polite" className="ll-result">
        <p className="ll-summary">
          <span className="mono"><b>sizeof({kind} {tag || 'example'}) = {lay.size}</b></span>{' '}
          <span className="mono"><b>_Alignof = {lay.align}</b></span>{' '}
          <span>{lay.padding === 0 ? 'no padding' : `${lay.padding} byte${lay.padding === 1 ? '' : 's'} of padding${!struct || !internal ? ' at the end' : !tail ? ' between members' : ` (${internal} between members, ${tail} at the end)`}`}</span>
        </p>
      </div>
      <p className="small muted">Computed with the x86-64 System V ABI rules gcc uses (checked against gcc in the test suite).</p>

      <div className="exprlab-h">Byte map: one cell per byte, numbered by offset</div>
      {struct
        ? <ByteMap segs={structSegs} total={lay.size} label={`${lay.size} bytes: ${describe(structSegs)}`} />
        : <div className="ll-lanes">
            <p className="small">Every member starts at offset 0 and they share the same {lay.size} bytes; each lane shows which bytes one member uses.</p>
            {lay.members.map((m, i) => {
              const segs: Seg[] = [{ start: 0, end: m.size, label: m.name, color: i, elem: m.count > 1 ? m.elemSize : undefined }];
              if (m.size < biggest) segs.push({ start: m.size, end: biggest, label: `not used by ${m.name}`, color: 'unused' });
              if (lay.size > biggest) segs.push({ start: biggest, end: lay.size, label: 'padding', color: 'pad' });
              return <div key={i} className="ll-lane"><code>.{m.name}</code><ByteMap segs={segs} total={lay.size} label={`${m.name}: ${describe(segs)}`} /></div>;
            })}
          </div>}

      <div className="table-wrap ll-table">
        <table>
          <thead><tr><th>Member</th><th>Type</th><th>Offset</th><th>Size</th><th>Alignment</th></tr></thead>
          <tbody>{tableRows.map(t => t.m
            ? <tr key={t.key}><td data-label="Member"><span><span className={`ic-dot c${t.i! % 6}`} aria-hidden /> <code>{t.m.name}</code></span></td><td data-label="Type" className="mono">{t.m.type}{(t.m.dims ?? []).map(d => `[${d}]`).join('')}</td><td data-label="Offset" className="mono">{t.m.offset}</td>
                <td data-label="Size" className="mono">{t.m.size}{t.m.count > 1 ? ` (${t.m.count} × ${t.m.elemSize})` : ''}</td><td data-label="Alignment" className="mono">{t.m.align}</td></tr>
            : <tr key={t.key} className="ll-padrow"><td data-label="Member"><span><span className="ll-swatch" aria-hidden /> padding</span></td><td data-label="Why" className="small">{t.g!.where === 'tail' ? 'tail: rounds sizeof up to a multiple of the alignment' : 'so the next member is aligned'}</td>
                <td data-label="Offset" className="mono">{t.g!.offset}</td><td data-label="Size" className="mono">{t.g!.size}</td><td data-label="Alignment" /></tr>)}
          </tbody>
        </table>
      </div>

      {better && betterLay && <section className="lab-card ll-reorder">
        <h4>Reordered by decreasing alignment</h4>
        {sameOrder ? <p className="small">The members are already in decreasing order of alignment, so there is no padding between them{tail ? `; the ${tail} tail byte${tail === 1 ? '' : 's'} remain because sizeof must be a multiple of ${lay.align}` : ''}.</p>
          : betterLay.size < lay.size
            ? <p className="small"><Inline text={`\`${better.map(m => m.name).join(', ')}\`: sizeof **${betterLay.size}** instead of ${lay.size} (saves ${lay.size - betterLay.size} byte${lay.size - betterLay.size === 1 ? '' : 's'}).`} /></p>
            : <p className="small"><Inline text={`\`${better.map(m => m.name).join(', ')}\`: sizeof is still ${betterLay.size}, so this order is already as small as it gets.`} /></p>}
        {!sameOrder && <pre className="ll-decl"><code>{declaration('struct', tag || 'example', better).replace(/^#include[^\n]*\n\n?/gm, '')}</code></pre>}
        {!sameOrder && betterLay.size < lay.size && <div><button className="ghost-dark" onClick={() => setRows(better.map(m => rows[members.indexOf(m)]))}>Use this order</button></div>}
      </section>}
      {packed && <p className="small"><Inline text={`\`packed\` sets every alignment to 1: no padding at all, but members can sit at misaligned addresses. Accessing them is slower on some CPUs and taking their address gives a pointer gcc warns about (\`-Waddress-of-packed-member\`).`} /></p>}

      <div className="exprlab-h">The C declaration</div>
      <div className="ll-declwrap">
        <button className="ghost-dark ll-copy" onClick={copy} aria-label="Copy the declaration">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}</button>
        <pre className="ll-decl" aria-label="C declaration"><code>{decl}</code></pre>
      </div>
    </div>
  );
}
