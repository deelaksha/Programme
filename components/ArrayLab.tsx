'use client';

import { useId, useState } from 'react';
import { ELEM_TYPES, address, declaration, levels, parseAddress, pointerTo, unflatten } from '@/lib/arrayLab';
import { Inline } from './Inline';

type State = { elem: number; rank: number; dims: number[]; idx: number[] };

const PRESETS: Record<string, { label: string; s: State }> = {
  '1d': { label: 'int a[5]', s: { elem: 2, rank: 1, dims: [5, 3, 4], idx: [2, 0, 0] } },
  '2d': { label: 'int a[3][4]', s: { elem: 2, rank: 2, dims: [3, 4, 4], idx: [1, 2, 0] } },
  '3d': { label: 'int a[2][3][4]', s: { elem: 2, rank: 3, dims: [2, 3, 4], idx: [1, 2, 3] } },
  decay: { label: 'decay: short a[3][4]', s: { elem: 1, rank: 2, dims: [3, 4, 4], idx: [2, 1, 0] } },
  'out-of-bounds': { label: 'out of bounds: a[0][5]', s: { elem: 2, rank: 2, dims: [3, 4, 4], idx: [0, 5, 0] } },
};
const NAMES = ['i', 'j', 'k'];
const sub = (ix: number[]) => ix.map(x => `[${x}]`).join('');
const hex = (n: number) => '0x' + n.toString(16);
const clampIdx = (v: number, size: number) => Math.max(-1, Math.min(size + 2, v));

/** Arrays in memory: row-major layout, index arithmetic, sizeof of each level, types and decay. */
export function ArrayLab({ preset = '2d' }: { preset?: string }) {
  const start = PRESETS[preset] ?? PRESETS['2d'];
  const [s, setS] = useState<State>(start.s);
  const [baseText, setBaseText] = useState('0x7ffd3a20');
  const uid = useId();
  const elem = ELEM_TYPES[s.elem];
  const dims = s.dims.slice(0, s.rank), idx = s.idx.slice(0, s.rank);
  const parsed = parseAddress(baseText);
  const base = parsed ?? 0x7ffd3a20;
  const lv = levels(elem, dims);
  const ad = address(elem, dims, idx, base);
  const total = dims.reduce((p, n) => p * n, 1);
  const oob = ad.outOfBounds.length > 0;

  const set = (p: Partial<State>) => setS(o => ({ ...o, ...p }));
  const setDim = (d: number, v: number) => setS(o => {
    const dimsN = o.dims.map((x, i) => (i === d ? Math.max(1, Math.min(8, v || 1)) : x));
    return { ...o, dims: dimsN, idx: o.idx.map((x, i) => clampIdx(x, dimsN[i])) };
  });
  const setIdx = (d: number, v: number) => setS(o => ({ ...o, idx: o.idx.map((x, i) => (i === d ? clampIdx(v, o.dims[i]) : x)) }));

  // memory strip: planes (3-D) → rows (2-D and 3-D) → elements
  const rowLen = dims[dims.length - 1], rows = total / rowLen, planeRows = s.rank === 3 ? dims[1] : rows;
  const cell = (f: number) => {
    const ix = unflatten(dims, f), on = !oob && f === ad.flat, ghost = oob && ad.inArray && f === ad.flat;
    return <span key={f} role="listitem" className={`ct-cell al-cell ${on ? 'on' : ''} ${ghost ? 'ghost' : ''}`}
      aria-current={on ? 'true' : undefined} title={`a${sub(ix)}: offset ${f * elem.size}, address ${hex(base + f * elem.size)}`}
      aria-label={`a${sub(ix)}, offset ${f * elem.size}${on ? ', selected' : ghost ? ', the out-of-bounds address lands here' : ''}`}>
      <small>[{ix[ix.length - 1]}]</small>
      <b>{on ? '▲' : ghost ? '?' : ''}</b>
      {total <= 64 && <small className="al-off">+{f * elem.size}</small>}
    </span>;
  };
  const row = (r: number) => (
    <div key={r} className={`al-row ${!oob && Math.floor(ad.flat / rowLen) === r ? 'on' : ''}`}>
      {s.rank > 1 && <code className="al-label">a{sub(unflatten(dims.slice(0, -1), r))}</code>}
      <div className="ct-cells" role="list" aria-label={s.rank > 1 ? `row a${sub(unflatten(dims.slice(0, -1), r))}` : 'elements of a'}>
        {Array.from({ length: rowLen }, (_, c) => cell(r * rowLen + c))}
      </div>
    </div>
  );

  return (
    <div className="viz arraylab">
      <div className="chips" role="group" aria-label="Examples">
        {Object.entries(PRESETS).map(([k, p]) => <button key={k} className={`chip ${JSON.stringify(p.s) === JSON.stringify(s) ? 'on' : ''}`} aria-pressed={JSON.stringify(p.s) === JSON.stringify(s)} onClick={() => setS(p.s)}><code>{p.label}</code></button>)}
      </div>

      <div className="al-controls">
        <div className="al-field"><span className="al-flabel" id={`${uid}-t`}>Element type</span>
          <span className="seg" role="group" aria-labelledby={`${uid}-t`}>{ELEM_TYPES.map((t, i) => <button key={t.name} className={s.elem === i ? 'on' : ''} aria-pressed={s.elem === i} onClick={() => set({ elem: i })}>{t.name}</button>)}</span>
        </div>
        <div className="al-field"><span className="al-flabel" id={`${uid}-r`}>Dimensions</span>
          <span className="seg" role="group" aria-labelledby={`${uid}-r`}>{[1, 2, 3].map(r => <button key={r} className={s.rank === r ? 'on' : ''} aria-pressed={s.rank === r} onClick={() => set({ rank: r })}>{r}-D</button>)}</span>
        </div>
        <div className="al-field"><span className="al-flabel">Sizes (1 to 8)</span>
          <span className="al-dims">{dims.map((d, i) => <label key={i}><span aria-hidden>[</span><input type="number" min={1} max={8} value={d} onChange={e => setDim(i, +e.target.value)} aria-label={`size of dimension ${i + 1}`} /><span aria-hidden>]</span></label>)}</span>
        </div>
        <div className="al-field"><label className="al-flabel" htmlFor={`${uid}-b`}>Base: example address</label>
          <input id={`${uid}-b`} className={`al-base ${parsed === null ? 'bad' : ''}`} value={baseText} onChange={e => setBaseText(e.target.value)} spellCheck={false} aria-invalid={parsed === null} aria-describedby={`${uid}-bn`} />
          <small id={`${uid}-bn`} className="muted">{parsed === null ? 'Type a hex address such as 0x7ffd3a20.' : 'Made up for the example: a real array gets a different address on every run.'}{parsed !== null && parsed % elem.align ? ` Note: a real ${elem.name} array would be aligned to ${elem.align} bytes.` : ''}</small>
        </div>
      </div>

      <div className="al-field al-index"><span className="al-flabel">Index</span>
        {dims.map((d, i) => <label key={i} className="al-slider"><code>{NAMES[i]} = {idx[i]}</code>
          <input type="range" min={-1} max={Math.min(10, d + 2)} value={idx[i]} onChange={e => setIdx(i, +e.target.value)} aria-label={`index ${NAMES[i]} (valid 0 to ${d - 1})`} aria-valuetext={`${idx[i]}${idx[i] < 0 || idx[i] >= d ? ', out of bounds' : ''}`} />
          <small className={idx[i] < 0 || idx[i] >= d ? 'al-bad' : 'muted'}>{idx[i] < 0 || idx[i] >= d ? `outside 0 to ${d - 1}` : `0 to ${d - 1}`}</small>
        </label>)}
      </div>

      <div className="exprlab-h">Declaration</div>
      <pre className="al-code"><code>{elem.def ? elem.def + '\n' : ''}{declaration(elem, dims)}</code></pre>

      <div className="exprlab-h">Row-major layout: every element, in memory order</div>
      <p className="small muted">{total} element{total === 1 ? '' : 's'} of {elem.size} byte{elem.size === 1 ? '' : 's'}, one after another with no gaps. {s.rank > 1 ? 'The last index changes fastest: a whole row is stored before the next row starts.' : ''} ▲ marks the chosen element.</p>
      <div className="al-strip">
        {s.rank === 3
          ? Array.from({ length: dims[0] }, (_, p) => (
            <div key={p} className={`al-plane ${!oob && idx[0] === p ? 'on' : ''}`} role="group" aria-label={`plane a[${p}]`}>
              <code className="al-label">a[{p}]</code>
              {Array.from({ length: planeRows }, (_, r) => row(p * planeRows + r))}
            </div>))
          : Array.from({ length: rows }, (_, r) => row(r))}
      </div>

      <div aria-live="polite">
        <div className="exprlab-h">Index arithmetic</div>
        <p className="mono al-formula">{ad.symbolic}</p>
        <p className="mono al-formula">{ad.numeric}</p>
        {!oob ? <p className="small"><Inline text={`\`a${sub(idx)}\` is element number **${ad.flat}** in memory order (counting from 0), **${ad.offset} bytes** after the start of \`a\`.`} /></p>
          : <div className="bit-warn" role="alert">
            <p><b>Out of bounds:</b> <Inline text={ad.outOfBounds.map(o => `index \`${NAMES[o.dim]} = ${o.index}\` is outside 0 to ${o.size - 1}`).join('; ') + '.'} /></p>
            <p><Inline text={`This is **undefined behaviour**. The formula above would still produce an address (${hex(ad.address)}), ${ad.landsOn ? `which happens to be where \`a${sub(ad.landsOn)}\` lives (marked ?)` : ad.flat < 0 ? 'which is before the start of the array' : 'which is past the end of the whole array'}, but C does not allow the access: each index must stay within its own dimension. The compiler may assume it never happens, and tools such as \`-fsanitize=address\` or \`-fsanitize=bounds\` report it.`} /></p>
          </div>}
      </div>

      <div className="exprlab-h">Types, decay and sizeof</div>
      <div className="al-table-wrap">
        <table className="ct-vars al-table">
          <thead><tr><th scope="col">Expression</th><th scope="col">Type</th><th scope="col">In most expressions it becomes</th><th scope="col">sizeof</th></tr></thead>
          <tbody>
            {lv.map((l, d) => <tr key={l.expr} className={d === lv.length - 1 ? 'al-elem' : ''}>
              <td><code>{l.expr}</code></td>
              <td><code>{l.type}</code></td>
              <td>{l.decaysTo ? <><code>{l.decaysTo}</code> <span className="muted small">pointer to {d === lv.length - 2 ? 'its first element' : `its first sub-array (${lv[d + 1].type})`}</span></> : <span className="muted small">not an array: no decay</span>}</td>
              <td className="mono"><code>{l.sizeofExpr}</code> = {d < lv.length - 1 ? `${l.count} × ${lv[d + 1].size} = ` : ''}<b>{l.size}</b></td>
            </tr>)}
            <tr><td><code>&amp;a</code></td><td><code>{pointerTo(elem.name, dims)}</code></td><td><span className="muted small">already a pointer (to the whole array)</span></td><td className="mono"><code>sizeof &amp;a</code> = <b>8</b> <span className="muted small">(a pointer)</span></td></tr>
          </tbody>
        </table>
      </div>
      <p className="small"><Inline text={`An array is not a pointer, but in almost every expression it is converted ("decays") to a pointer to its first element: \`a + 1\` has type \`${lv[0].decaysTo}\` and points ${lv[1].size} bytes further on. The exceptions are \`sizeof a\` (the whole array, ${lv[0].size} bytes), \`&a\` (a pointer to the whole array, same address, different type) and a string literal used to initialise a \`char\` array. That is also why a function parameter declared \`${elem.name} p${dims.map((x, i) => (i === 0 ? '[]' : `[${x}]`)).join('')}\` is really \`${lv[0].decaysTo?.replace('(*)', '(*p)').replace(/ \*$/, ' *p')}\`, and \`sizeof p\` inside it is 8.`} /></p>
      <p className="small muted">Computed for gcc on x86-64 Linux; the sizes, offsets and types are checked against the real compiler.</p>
    </div>
  );
}
