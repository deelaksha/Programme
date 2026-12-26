'use client';

import { useState } from 'react';
import { inspect, ITYPES, parseInteger } from '@/lib/intInspect';

/** One value in one integer type, every representation side by side. */
export function IntInspector({ preset }: { preset?: string }) {
  const [type, setType] = useState(preset && ITYPES.some(t => t.name === preset) ? preset : 'int');
  const [text, setText] = useState('-2');
  const v = parseInteger(text);
  const r = v === null ? null : inspect(type, v);
  return (
    <section className="ii" aria-label="Integer inspector">
      <div className="sx-controls">
        <label className="sx-field"><span>Value (decimal, 0x…, 0b… or 0…)</span><input value={text} onChange={e => setText(e.target.value)} spellCheck={false} style={{ width: '22ch' }} aria-label="Value" /></label>
        <label className="sx-field"><span>Type</span><select value={type} onChange={e => setType(e.target.value)} aria-label="Integer type">{ITYPES.map(t => <option key={t.name}>{t.name}</option>)}</select></label>
      </div>
      {!r ? <p className="small bl-note">Type an integer constant, such as <code>300</code>, <code>-1</code>, <code>0x7F</code>, <code>0b1010</code> or <code>017</code> (octal).</p> : <>
        {r.converted && <p className="small bl-note">{r.converted}</p>}
        <table className="ii-table"><tbody>
          <tr><th>Size</th><td>{r.bytes} byte{r.bytes > 1 ? 's' : ''} = {r.type.bits} bits <span className="muted">(sizeof({r.type.name}) on the reference platform)</span></td></tr>
          <tr><th>Range</th><td><code>{r.min.toString()}</code> to <code>{r.max.toString()}</code></td></tr>
          <tr><th>Stored value</th><td><b>{r.decimal}</b></td></tr>
          <tr><th>Binary</th><td><code className="ii-bits">{r.binary}</code></td></tr>
          <tr><th>Hexadecimal</th><td><code>{r.hex}</code></td></tr>
          <tr><th>Octal</th><td><code>{r.octal}</code></td></tr>
          <tr><th>Same bits as signed</th><td><code>{r.signedValue.toString()}</code></td></tr>
          <tr><th>Same bits as unsigned</th><td><code>{r.unsignedValue.toString()}</code></td></tr>
          <tr><th>Bytes, little-endian</th><td><span className="ii-bytes">{r.little.map((b, i) => <span key={i}><small>+{i}</small>{b}</span>)}</span> <span className="muted small">x86-64, most ARM: lowest byte first</span></td></tr>
          <tr><th>Bytes, big-endian</th><td><span className="ii-bytes">{r.big.map((b, i) => <span key={i}><small>+{i}</small>{b}</span>)}</span> <span className="muted small">network byte order: highest byte first</span></td></tr>
        </tbody></table>
        <p className="small muted">Reference platform: gcc, x86-64 Linux. C itself only guarantees minimum sizes (char ≥ 8 bits, short and int ≥ 16, long ≥ 32, long long ≥ 64); the exact-width types always have the width in their name.</p>
      </>}
    </section>
  );
}
