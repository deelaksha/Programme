'use client';

import { useMemo, useState } from 'react';
import { Inline } from './Inline';
import { BitRow, Player, type Step } from './Trace';

/* Interactive explorers for number representation: bases, bytes in memory, two's complement, ranges,
   conversions, IEEE-754 encoding, and the #include → compile → link path. */

const big = (s: string) => (/^-?\d{1,25}$/.test(s.trim()) ? BigInt(s.trim()) : null);
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
const pow2 = (n: number) => 1n << BigInt(n);
const pat = (v: bigint, bits: number) => ((v % pow2(bits)) + pow2(bits)) % pow2(bits);
const sval = (p: bigint, bits: number) => (p >= pow2(bits - 1) ? p - pow2(bits) : p);
const fmtBig = (v: bigint) => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/* ───────── number bases ───────── */

export function NumberBases() {
  const [n, setN] = useState(2026);
  const [text, setText] = useState('2026');
  const [base, setBase] = useState<10 | 2 | 16>(10);
  const [shown, setShown] = useState(0);
  const parse = (s: string, b: number) => {
    const clean = s.trim().replace(/^0x/i, '').replace(/^0b/i, '');
    const ok = b === 10 ? /^\d+$/ : b === 2 ? /^[01]+$/ : /^[0-9a-f]+$/i;
    if (!ok.test(clean)) return null;
    const v = parseInt(clean, b);
    return v <= 65535 ? v : null;
  };
  const onText = (s: string) => { setText(s); const v = parse(s, base); if (v !== null) { setN(v); setShown(0); } };
  const onBase = (b: 10 | 2 | 16) => { setBase(b); setText(b === 10 ? String(n) : b === 2 ? n.toString(2) : n.toString(16).toUpperCase()); };
  const dec = String(n), bin = n.toString(2), hex = n.toString(16).toUpperCase();
  const binPad = bin.padStart(Math.ceil(bin.length / 4) * 4, '0');
  const ladder: { q: number; r: number; from: number }[] = [];
  for (let x = n; ; ) { ladder.push({ from: x, q: Math.floor(x / 2), r: x % 2 }); x = Math.floor(x / 2); if (x === 0) break; }
  const valid = parse(text, base) !== null;
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="seg">{([10, 2, 16] as const).map(b => <button key={b} className={base === b ? 'on' : ''} onClick={() => onBase(b)}>{b === 10 ? 'decimal' : b === 2 ? 'binary' : 'hex'}</button>)}</span>
        <label>number <input value={text} onChange={e => onText(e.target.value)} className={valid ? '' : 'bad'} /></label>
        <span className="muted">0 to 65535. Type in any base.</span>
      </div>

      <div className="lab-grid">
        <section className="lab-card">
          <h4>Decimal (base 10): each place is worth 10× the one to its right</h4>
          <div className="places">{dec.split('').map((d, i) => { const p = dec.length - 1 - i; return <span key={i}><b>{d}</b><i>× {10 ** p}</i></span>; })}</div>
          <p className="mono small">{dec.split('').map((d, i) => `${d}×${10 ** (dec.length - 1 - i)}`).join(' + ')} = <b>{n}</b></p>
        </section>
        <section className="lab-card">
          <h4>Binary (base 2): each place is worth 2× the one to its right</h4>
          <div className="places bin">{bin.split('').map((d, i) => { const p = bin.length - 1 - i; return <span key={i} className={d === '1' ? 'one' : ''}><b>{d}</b><i>{2 ** p}</i></span>; })}</div>
          <p className="mono small">{bin.split('').map((d, i) => (d === '1' ? String(2 ** (bin.length - 1 - i)) : null)).filter(Boolean).join(' + ') || '0'} = <b>{n}</b></p>
        </section>
        <section className="lab-card">
          <h4>Hexadecimal (base 16): one hex digit = exactly 4 bits</h4>
          <div className="nibbles">{binPad.match(/.{4}/g)!.map((g, i) => <span key={i}><b className="mono">{g}</b><i>↓</i><b className="hexd">{parseInt(g, 2).toString(16).toUpperCase()}</b><small>= {parseInt(g, 2)}</small></span>)}</div>
          <p className="mono small">0x{hex} = {hex.split('').map((d, i) => `${parseInt(d, 16)}×${16 ** (hex.length - 1 - i)}`).join(' + ')} = <b>{n}</b></p>
        </section>
      </div>

      <section className="lab-card">
        <h4>Decimal → binary by hand: divide by 2, keep the remainders</h4>
        <table className="ladder"><tbody>
          {ladder.slice(0, shown).map((s, i) => <tr key={i}><td className="mono">{s.from} ÷ 2</td><td className="mono">= {s.q}</td><td>remainder <b className="mono">{s.r}</b></td><td className="muted small">bit {i} (worth {2 ** i})</td></tr>)}
        </tbody></table>
        {shown >= ladder.length
          ? <p>Reading the remainders <b>from the bottom up</b> gives <b className="mono">{bin}</b>. The first remainder is the lowest bit.</p>
          : <p className="muted small">{ladder.length - shown} division{ladder.length - shown === 1 ? '' : 's'} to go. Each remainder is the next bit, starting from the right.</p>}
        <div className="trace-nav">
          <button className="ghost-dark" onClick={() => setShown(0)} disabled={shown === 0}>Reset</button>
          <button className="trace-next" onClick={() => setShown(shown + 1)} disabled={shown >= ladder.length}>Next division</button>
          <button className="ghost-dark" onClick={() => setShown(ladder.length)} disabled={shown >= ladder.length}>Show all</button>
        </div>
      </section>
    </div>
  );
}

/* ───────── bytes in memory ───────── */

const MB_TYPES = { char: 1, short: 2, int: 4, 'long long': 8, float: 4, double: 8 } as const;
type MBT = keyof typeof MB_TYPES;

export function MemoryBytes() {
  const [t, setT] = useState<MBT>('int');
  const [text, setText] = useState('305419896');
  const [little, setLittle] = useState(true);
  const n = MB_TYPES[t], isF = t === 'float' || t === 'double';
  const res = useMemo(() => {
    const dv = new DataView(new ArrayBuffer(8));
    if (isF) {
      const x = Number(text);
      if (!text.trim() || Number.isNaN(x)) return null;
      t === 'float' ? dv.setFloat32(0, x) : dv.setFloat64(0, x);
      const stored = t === 'float' ? dv.getFloat32(0) : dv.getFloat64(0);
      return { bytesBE: range(0, n).map(i => dv.getUint8(i)), note: stored !== x ? `stored as ${stored.toPrecision(t === 'float' ? 9 : 17)}` : '' };
    }
    const v = big(text); if (v === null) return null;
    const p = pat(v, n * 8);
    const note = sval(p, n * 8) !== v ? `${v} does not fit; it wraps to ${sval(p, n * 8)}` : '';
    return { bytesBE: range(0, n).map(i => Number((p >> BigInt(8 * (n - 1 - i))) & 0xffn)), note };
  }, [t, text, n, isF]);
  const base = 0x7ffc1a40;
  const order = res ? (little ? [...res.bytesBE].reverse() : res.bytesBE) : [];
  // significance of the byte stored at offset i: 0 = least significant
  const sig = (i: number) => (little ? i : n - 1 - i);
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="seg">{(Object.keys(MB_TYPES) as MBT[]).map(k => <button key={k} className={t === k ? 'on' : ''} onClick={() => { setT(k); setText(k === 'float' || k === 'double' ? '3.14' : k === 'char' ? '65' : k === 'short' ? '-2' : '305419896'); }}>{k}</button>)}</span>
        <label>value <input value={text} onChange={e => setText(e.target.value)} /></label>
        <span className="seg">{[true, false].map(l => <button key={String(l)} className={little === l ? 'on' : ''} onClick={() => setLittle(l)}>{l ? 'little-endian (x86, ARM)' : 'big-endian (network order)'}</button>)}</span>
      </div>
      {res ? <>
        <div className="mb-value">
          <span className="muted">{t} x = {text.trim()};</span>
          <span className="mono">as one number: 0x{res.bytesBE.map((b, i) => <b key={i} className={`sig${n - 1 - i}`}>{b.toString(16).padStart(2, '0')}</b>)}</span>
          {res.note && <span className="muted small">{res.note}</span>}
        </div>
        <div className="mb-row">
          {order.map((b, i) => (
            <div key={i} className={`mb-byte sig${sig(i)}`}>
              <small className="mono">0x{(base + i).toString(16)}</small>
              <b className="mono">{b.toString(16).padStart(2, '0')}</b>
              <i className="mono">{b.toString(2).padStart(8, '0')}</i>
              <small>{sig(i) === 0 ? 'lowest byte' : sig(i) === n - 1 ? 'highest byte' : `byte ${sig(i)}`}</small>
            </div>
          ))}
        </div>
        <p className="small"><Inline text={`\`x\` occupies **${n} consecutive byte${n > 1 ? 's' : ''}**, from address 0x${base.toString(16)} (that is \`&x\`) to 0x${(base + n - 1).toString(16)}. ${n === 1 ? 'A single byte has no order to choose.' : little ? 'On x86 the **lowest** byte goes at the lowest address, so the bytes look reversed compared with how we write the number.' : 'Big-endian puts the **highest** byte first, matching how we write numbers. Network protocols use this order.'}${isF ? ' The bytes are the [[ieee754]] encoding, not the decimal digits.' : ''}`} /></p>
      </> : <p className="bit-warn">Type a {isF ? 'number such as 3.14 or -0.5' : 'whole number'}.</p>}
    </div>
  );
}

/* ───────── two's complement ───────── */

export function TwosComplement() {
  const [bits, setBits] = useState<4 | 8>(4);
  const [v, setV] = useState(5n);
  const [a, setA] = useState(5n);
  const [b, setB] = useState(-3n);
  const min = -pow2(bits - 1), max = pow2(bits - 1) - 1n;
  const clamp = (x: bigint) => (x < min ? min : x > max ? max : x);
  const p = pat(v, bits);
  const inv = ~p & (pow2(bits) - 1n), neg = pat(inv + 1n, bits);
  // carries for inv + 1
  const carries = (() => { let c = 1n, out = 0n; for (let i = 0; i < bits; i++) { if (c) out |= 1n << BigInt(i); c = ((inv >> BigInt(i)) & 1n) & c; } return out; })();
  // three encodings of a value
  const enc = (x: bigint, kind: 'sm' | 'oc' | 'tc'): bigint | null => {
    const lim = kind === 'tc' ? [min, max] : [-(pow2(bits - 1) - 1n), pow2(bits - 1) - 1n];
    if (x < lim[0] || x > lim[1]) return null;
    if (x >= 0n) return x;
    if (kind === 'sm') return pow2(bits - 1) | -x;
    if (kind === 'oc') return ~(-x) & (pow2(bits) - 1n);
    return pat(x, bits);
  };
  const dec = (q: bigint, kind: 'sm' | 'oc' | 'tc') => {
    const top = (q >> BigInt(bits - 1)) & 1n;
    if (!top) return q;
    if (kind === 'sm') return -(q & (pow2(bits - 1) - 1n));
    if (kind === 'oc') return -(~q & (pow2(bits) - 1n));
    return sval(q, bits);
  };
  const wheelN = 16;
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="seg">{([4, 8] as const).map(w => <button key={w} className={bits === w ? 'on' : ''} onClick={() => { setBits(w); setV(x => (x < -pow2(w - 1) ? -pow2(w - 1) : x > pow2(w - 1) - 1n ? pow2(w - 1) - 1n : x)); }}>{w} bits</button>)}</span>
        <label>value <input type="number" value={String(v)} min={String(min)} max={String(max)} onChange={e => { const x = big(e.target.value); if (x !== null) setV(clamp(x)); }} /></label>
        <span className="muted">signed range {String(min)} to {String(max)}</span>
      </div>

      <div className="lab-grid">
        <section className="lab-card">
          <h4>The 4-bit number wheel</h4>
          <svg viewBox="-120 -120 240 240" className="wheel" role="img" aria-label="4-bit wheel">
            {range(0, wheelN).map(i => {
              const ang = (i / wheelN) * 2 * Math.PI - Math.PI / 2, x = Math.cos(ang) * 92, y = Math.sin(ang) * 92;
              const s = i >= 8 ? i - 16 : i, on = bits === 4 && BigInt(i) === p;
              return (
                <g key={i} className={`${on ? 'on' : ''} ${i >= 8 ? 'neg' : ''}`}>
                  <circle cx={x} cy={y} r={on ? 17 : 14} />
                  <text x={x} y={y - 2} className="w-s">{s}</text>
                  <text x={x} y={y + 9} className="w-b">{i.toString(2).padStart(4, '0')}</text>
                </g>
              );
            })}
            <text x="0" y="-8" className="w-c">+1 goes</text><text x="0" y="6" className="w-c">clockwise</text>
            <path d="M 20 -98 A 100 100 0 0 1 20 98" className="w-split" />
          </svg>
          <p className="small"><Inline text="Going clockwise adds 1. As **unsigned**, the patterns mean 0 to 15 and 15 + 1 wraps to 0 at the top. As **signed** (two's complement), the left half (top bit 1) means −8 to −1, so the wrap happens between **7 and −8** instead. Same bits, same adder: only the *meaning* differs." /></p>
        </section>

        <section className="lab-card">
          <h4>Negating {String(v)}: invert every bit, then add 1</h4>
          <div className="alu-grid">
            <span className="alu-l">{String(v)}</span><BitRow value={p} bits={bits} />
            <span className="alu-l">invert</span><BitRow value={inv} bits={bits} />
            <span className="alu-l">carry</span><BitRow value={carries} bits={bits} dim={range(0, bits).filter(i => !((carries >> BigInt(i)) & 1n))} />
            <span className="alu-l">+ 1 =</span><BitRow value={neg} bits={bits} />
          </div>
          <p className="small"><Inline text={v === min
            ? `**${v}** has no positive partner: ${-v} needs ${bits + 1} bits. Inverting and adding 1 gives the same pattern back, which is why \`-INT_MIN\` overflows.`
            : `The result **${sval(neg, bits)}** = −(${v}). Why it works: x + ~x is all ones (= −1), so ~x + 1 = −x.`} /></p>
        </section>
      </div>

      <section className="lab-card">
        <h4>Why two's complement won: add with a plain binary adder</h4>
        <div className="trace-inputs">
          <label>a <input type="number" value={String(a)} onChange={e => { const x = big(e.target.value); if (x !== null) setA(clamp(x)); }} /></label>
          <label>b <input type="number" value={String(b)} onChange={e => { const x = big(e.target.value); if (x !== null) setB(clamp(x)); }} /></label>
        </div>
        <table className="cmp3">
          <thead><tr><th>Scheme</th><th>a</th><th>b</th><th>bits of a + b (carry out dropped)</th><th>means</th><th>correct?</th></tr></thead>
          <tbody>
            {([['sm', 'Sign-magnitude (top bit = sign)'], ['oc', "Ones' complement (negative = all bits inverted)"], ['tc', "Two's complement (what every modern CPU uses)"]] as const).map(([k, label]) => {
              const ea = enc(a, k), eb = enc(b, k);
              if (ea === null || eb === null) return <tr key={k}><td>{label}</td><td colSpan={5} className="muted">a or b is out of range for this scheme</td></tr>;
              const s = pat(ea + eb, bits), m = dec(s, k), want = a + b, ok = m === want;
              return (
                <tr key={k}>
                  <td>{label}</td>
                  <td className="mono">{ea.toString(2).padStart(bits, '0')}</td>
                  <td className="mono">{eb.toString(2).padStart(bits, '0')}</td>
                  <td className="mono">{s.toString(2).padStart(bits, '0')}</td>
                  <td className="mono">{String(m)}</td>
                  <td className={ok ? 'ok' : 'bad'}>{ok ? '✓' : `✗ (want ${want}${want < min || want > max ? ', which does not fit' : ''})`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="small"><Inline text={`Sign-magnitude and ones' complement also have **two zeros** (${'0'.repeat(bits)} and ${bits === 4 ? '1000 / 1111' : '10000000 / 11111111'}), and need extra circuits to add. Two's complement has one zero and the *same adder* works for signed and unsigned numbers.`} /></p>
      </section>
    </div>
  );
}

/* ───────── how range follows from size ───────── */

const STD_TYPES: Record<number, { lp64: string[]; llp64: string[]; macros: string }> = {
  8: { lp64: ['char', 'signed char', 'unsigned char'], llp64: ['char', 'signed char', 'unsigned char'], macros: 'SCHAR_MIN, SCHAR_MAX, UCHAR_MAX (CHAR_BIT = 8)' },
  16: { lp64: ['short', 'unsigned short'], llp64: ['short', 'unsigned short'], macros: 'SHRT_MIN, SHRT_MAX, USHRT_MAX' },
  32: { lp64: ['int', 'unsigned int'], llp64: ['int', 'unsigned int', 'long', 'unsigned long'], macros: 'INT_MIN, INT_MAX, UINT_MAX (and LONG_* on Windows)' },
  64: { lp64: ['long', 'unsigned long', 'long long', 'unsigned long long'], llp64: ['long long', 'unsigned long long'], macros: 'LLONG_MIN, LLONG_MAX, ULLONG_MAX (and LONG_* on Linux)' },
};

export function RangeBuilder() {
  const [n, setN] = useState(8);
  const [signed, setSigned] = useState(true);
  const P = pow2(n), half = pow2(n - 1);
  const min = signed ? -half : 0n, max = signed ? half - 1n : P - 1n;
  const std = STD_TYPES[n];
  return (
    <div className="viz">
      <div className="trace-inputs">
        <label>bits <input type="range" min={1} max={64} value={n} onChange={e => setN(+e.target.value)} /> <b className="mono">{n}</b></label>
        <span className="chips">{[8, 16, 32, 64].map(k => <button key={k} className={`chip ${k === n ? 'on' : ''}`} onClick={() => setN(k)}>{k}</button>)}</span>
        <span className="seg">{[true, false].map(s => <button key={String(s)} className={signed === s ? 'on' : ''} onClick={() => setSigned(s)}>{s ? 'signed' : 'unsigned'}</button>)}</span>
      </div>
      <div className="rb-bits">{range(0, n).map(i => <span key={i} className={signed && i === 0 ? 'sign' : ''} />)}</div>
      <ol className="rb-steps">
        <li><Inline text={`Each bit has 2 states, so **${n} bit${n > 1 ? 's' : ''}** give 2^${n} = **${fmtBig(P)}** different patterns.`} /></li>
        {signed ? <>
          <li><Inline text={`Signed ([[twos-complement]]): patterns whose top bit is 1 are negative. That is half of them: **${fmtBig(half)}** negative values, so the minimum is −2^${n - 1} = **${fmtBig(min)}**.`} /></li>
          <li><Inline text={`The other half (top bit 0) holds zero *and* the positives, so there is one fewer positive: the maximum is 2^${n - 1} − 1 = **${fmtBig(max)}**.`} /></li>
        </> : <>
          <li><Inline text={`Unsigned ([[unsigned-representation]]): every pattern is a non-negative value. Zero takes one pattern (all 0s), so the minimum is **0**.`} /></li>
          <li><Inline text={`The maximum is the all-ones pattern: 2^${n} − 1 = **${fmtBig(max)}**.`} /></li>
        </>}
        <li>{std ? <Inline text={`C types with exactly ${n} bits: on **Linux/macOS (LP64)** ${std.lp64.map(t => `\`${t}\``).join(', ')}; on **Windows (LLP64)** ${std.llp64.map(t => `\`${t}\``).join(', ')}. \`<limits.h>\` names these limits: ${std.macros}.`} />
          : <Inline text={`No standard C type has exactly ${n} bits. The C standard only fixes *minimum* sizes (char ≥ 8, short and int ≥ 16, long ≥ 32, long long ≥ 64 bits); each compiler picks the real size for its platform.`} />}</li>
      </ol>
    </div>
  );
}

/* ───────── conversion lab ───────── */

type CTy = { name: string; bits: number; signed: boolean; float?: 'f' | 'd' };
const CL_TYPES: CTy[] = [
  { name: 'signed char', bits: 8, signed: true }, { name: 'unsigned char', bits: 8, signed: false },
  { name: 'short', bits: 16, signed: true }, { name: 'unsigned short', bits: 16, signed: false },
  { name: 'int', bits: 32, signed: true }, { name: 'unsigned int', bits: 32, signed: false },
  { name: 'long long', bits: 64, signed: true }, { name: 'unsigned long long', bits: 64, signed: false },
  { name: 'float', bits: 32, signed: true, float: 'f' }, { name: 'double', bits: 64, signed: true, float: 'd' },
];
const fbits = (x: number, f: 'f' | 'd') => { const dv = new DataView(new ArrayBuffer(8)); if (f === 'f') { dv.setFloat32(0, x); return BigInt(dv.getUint32(0)); } dv.setFloat64(0, x); return dv.getBigUint64(0); };
const toF = (x: number, f: 'f' | 'd') => (f === 'f' ? Math.fround(x) : x);

export function ConversionLab() {
  const [from, setFrom] = useState('int');
  const [to, setTo] = useState('unsigned char');
  const [text, setText] = useState('300');
  const F = CL_TYPES.find(t => t.name === from)!, T = CL_TYPES.find(t => t.name === to)!;
  const r = useMemo(() => {
    // source value
    let srcVal: number | bigint, srcBits: bigint, srcNote = '';
    if (F.float) {
      const x = Number(text); if (!text.trim() || Number.isNaN(x)) return null;
      srcVal = toF(x, F.float); srcBits = fbits(srcVal, F.float);
      if (srcVal !== x) srcNote = `${x} is stored as ${srcVal.toPrecision(F.float === 'f' ? 9 : 17)} ([[float-precision]])`;
    } else {
      const v = big(text); if (v === null) return null;
      srcBits = pat(v, F.bits); srcVal = F.signed ? sval(srcBits, F.bits) : srcBits;
      if (srcVal !== v) srcNote = `${v} does not fit in ${F.name}; it is stored as ${srcVal}`;
    }
    let dstVal: number | bigint, dstBits: bigint, how: string, hl: number[] = [];
    if (!F.float && !T.float) {
      const s = srcVal as bigint;
      dstBits = pat(s, T.bits); dstVal = T.signed ? sval(dstBits, T.bits) : dstBits;
      if (T.bits > F.bits) { how = F.signed ? `**Widening with sign extension**: the ${T.bits - F.bits} new upper bits are copies of the sign bit, so the value is kept ([[widening]]).` : `**Widening with zero extension**: the new upper bits are 0, so the value is kept ([[widening]]).`; hl = range(F.bits, T.bits); }
      else if (T.bits < F.bits) { how = `**Narrowing**: only the low ${T.bits} bits are kept ([[narrowing]]). ${s === dstVal ? 'The value fits, so nothing is lost.' : T.signed ? 'The value does not fit; for a signed target the result is implementation-defined (gcc keeps the low bits).' : `The value does not fit; for an unsigned target C defines the result as the value mod 2^${T.bits}.`}`; hl = range(0, T.bits); }
      else { how = s === dstVal ? 'Same size: the bits are copied unchanged and mean the same value.' : `Same size, different signedness: **the bits are copied unchanged**, but they are now read ${T.signed ? 'as two\'s complement' : 'as unsigned'}, so the value changes from ${s} to ${dstVal}.`; }
    } else if (!F.float && T.float) {
      const s = Number(srcVal as bigint); dstVal = toF(s, T.float); dstBits = fbits(dstVal, T.float);
      how = BigInt(Math.round(dstVal)) === (srcVal as bigint) && Number.isInteger(dstVal) && BigInt(dstVal) === srcVal ? `**Integer → floating point**: the value is exact. ${T.name} represents every integer up to 2^${T.float === 'f' ? 24 : 53} exactly.` : `**Integer → floating point, rounded**: ${srcVal} needs more than ${T.float === 'f' ? 24 : 53} significant bits, so it is rounded to the nearest ${T.name}: **${BigInt(dstVal).toString()}** ([[float-precision]]).`;
    } else if (F.float && !T.float) {
      const x = srcVal as number;
      if (!Number.isFinite(x) || Math.trunc(x) < Number(T.signed ? -pow2(T.bits - 1) : 0n) || Math.trunc(x) > Number(T.signed ? pow2(T.bits - 1) - 1n : pow2(T.bits) - 1n)) {
        return { srcVal, srcBits, srcNote, dstVal: null, dstBits: null, how: `**Floating point → integer, out of range**: ${x} truncated is outside the range of ${T.name}. That is **undefined behaviour** in C: there is no defined result ([[float-to-int]]).`, hl };
      }
      const tr = BigInt(Math.trunc(x)); dstBits = pat(tr, T.bits); dstVal = tr;
      how = `**Floating point → integer**: the fraction is **cut off toward zero** (${x} → ${tr}), not rounded ([[float-to-int]]). The CPU instruction is \`cvttsd2si\` ("convert with truncation").`;
    } else {
      const x = srcVal as number; dstVal = toF(x, T.float!); dstBits = fbits(dstVal, T.float!);
      how = dstVal === x ? 'Floating point → floating point: the value is exact (float → double never loses anything).' : `**double → float**: rounded to the nearest float, **${(dstVal as number).toPrecision(9)}** ([[float-precision]]).`;
    }
    return { srcVal, srcBits, srcNote, dstVal, dstBits, how, hl };
  }, [F, T, text]);
  const show = (v: number | bigint | null, t: CTy) => (v === null ? '—' : t.float ? (v as number).toPrecision(t.float === 'f' ? 9 : 17).replace(/\.?0+$/, '') : String(v));
  return (
    <div className="viz">
      <div className="trace-inputs">
        <label>from <select value={from} onChange={e => setFrom(e.target.value)}>{CL_TYPES.map(t => <option key={t.name}>{t.name}</option>)}</select></label>
        <label>value <input value={text} onChange={e => setText(e.target.value)} /></label>
        <label>to <select value={to} onChange={e => setTo(e.target.value)}>{CL_TYPES.map(t => <option key={t.name}>{t.name}</option>)}</select></label>
      </div>
      {r ? <div className="conv">
        <div><span className="muted mono">{from} src = {text.trim()};</span><BitRow value={r.srcBits} bits={F.bits} /><span className="mono">= {show(r.srcVal, F)}</span>{r.srcNote && <small className="muted"><Inline text={r.srcNote} /></small>}</div>
        <div className="conv-arrow">↓ <span className="mono">{to} dst = src;</span></div>
        <div>{r.dstBits !== null ? <><BitRow value={r.dstBits} bits={T.bits} hl={r.hl} /><span className="mono">= <b>{show(r.dstVal, T)}</b></span></> : <span className="bit-warn">no defined result</span>}</div>
        <p className="small"><Inline text={r.how} /></p>
      </div> : <p className="bit-warn">Type a {F.float ? 'number' : 'whole number'}.</p>}
    </div>
  );
}

/* ───────── IEEE-754 encoding, step by step ───────── */

/** Exact binary expansion of a decimal string: integer bits and the first `fracBits` fraction bits (+ whether more non-zero bits follow). */
function binaryOf(dec: string, fracBits: number) {
  const m = /^(\d*)(?:\.(\d*))?$/.exec(dec)!;
  const ip = BigInt(m[1] || '0'), fd = m[2] || '';
  let num = BigInt(fd || '0'); const den = 10n ** BigInt(fd.length);
  const frac: number[] = [], doublings: string[] = [];
  for (let i = 0; i < fracBits && num !== 0n; i++) {
    const before = num; num *= 2n; const bit = num >= den ? 1 : 0; if (bit) num -= den; frac.push(bit);
    if (i < 6) doublings.push(`0.${(before * 10n ** BigInt(Math.max(fd.length, 1)) / den).toString().padStart(Math.max(fd.length, 1), '0')} × 2 = ${bit}.${(num * 10n ** BigInt(Math.max(fd.length, 1)) / den).toString().padStart(Math.max(fd.length, 1), '0')} → ${bit}`);
  }
  return { ip, intBits: ip.toString(2), frac, more: num !== 0n, doublings };
}

/** "1.5e3" -> "1500", "2e-3" -> "0.002": exact decimal text for scientific notation. */
function expandSci(s: string) {
  const m = /^(\d*)(?:\.(\d*))?e([+-]?\d{1,4})$/i.exec(s);
  if (!m) return s;
  const digits = (m[1] || '') + (m[2] || ''), point = (m[1] || '').length + Number(m[3]);
  if (point <= 0) return '0.' + '0'.repeat(-point) + digits;
  if (point >= digits.length) return digits + '0'.repeat(point - digits.length);
  return digits.slice(0, point) + '.' + digits.slice(point);
}

export function FloatEncode() {
  const [text, setText] = useState('0.1');
  const [kind, setKind] = useState<'f' | 'd'>('f');
  const steps = useMemo((): Step[] | null => {
    const t = text.trim(); const neg = t.startsWith('-'); const abs = expandSci(neg ? t.slice(1) : t);
    if (!/^\d*(\.\d*)?$/.test(abs) || !/\d/.test(abs)) return null;
    const x = Number(t), E = kind === 'f' ? 8 : 11, M = kind === 'f' ? 23 : 52, bias = kind === 'f' ? 127 : 1023, total = 1 + E + M;
    const stored = toF(x, kind), bitsAll = fbits(stored, kind);
    const expField = Number((bitsAll >> BigInt(M)) & ((1n << BigInt(E)) - 1n)), mant = bitsAll & ((1n << BigInt(M)) - 1n);
    const name = kind === 'f' ? 'float' : 'double';
    const code = `${name} x = ${t}${kind === 'f' ? 'f' : ''};`;
    const view = (body: React.ReactNode) => ({ title: 'Working', body });
    const s: Step[] = [];
    s.push({ line: 0, mem: [], say: `A ${name} has **${total} bits**: 1 sign bit, ${E} exponent bits and ${M} fraction (mantissa) bits. It stores a number as ±1.fraction × 2^exponent, like scientific notation in base 2 ([[ieee754]]).`, view: view(<div className="f-fields"><span className="fs">sign 1</span><span className="fe">exponent {E}</span><span className="fm">fraction {M}</span></div>) });
    s.push({ line: 0, mem: [], say: `**Sign:** the number is ${neg ? 'negative, so the sign bit is **1**' : 'not negative, so the sign bit is **0**'}. The rest of the work uses the absolute value ${abs}.` });
    if (x === 0 || !Number.isFinite(stored) || expField === 0) {
      s.push({ line: 0, mem: [], say: x === 0 ? 'Zero is special: exponent and fraction are all 0 bits (and −0.0 just has the sign bit set).' : !Number.isFinite(stored) ? `${abs} is too large for a ${name}: it becomes **infinity** (exponent all 1s, fraction 0) ([[inf-nan]]).` : `${abs} is so small that it is stored as a *subnormal* number (exponent field 0), with less precision.`, view: view(<BitRow value={bitsAll} bits={total} />) });
      return s;
    }
    const bin = binaryOf(abs, M + 64);
    s.push({ line: 0, mem: [], say: `**To binary.** The whole part ${bin.ip} is \`${bin.intBits}\` (divide by 2 repeatedly, see [[binary]]). The fraction is converted by **doubling**: each time, the digit before the point is the next bit.${bin.more ? ' Here the bits **never end**, like 1/3 = 0.333… in decimal, so the number cannot be stored exactly.' : ' Here the bits end, so the number can be exact if it fits.'}`, view: view(<pre className="mono small">{bin.doublings.join('\n') || 'no fraction part'}{bin.doublings.length && bin.frac.length > 6 ? '\n…' : ''}{'\n\n'}{abs} = {bin.intBits}.{bin.frac.slice(0, 30).join('')}{bin.more || bin.frac.length > 30 ? '…' : ''} (binary)</pre>) });
    const e = expField - bias;
    const allBits = bin.intBits.replace(/^0+/, '') + bin.frac.join('');
    const lead = bin.ip > 0n ? 0 : bin.frac.indexOf(1) + 1; // position of first 1 in the fraction
    s.push({ line: 0, mem: [], say: `**Normalise:** move the binary point so exactly one 1 is in front of it: 1.xxxx × 2^${e}. That 1 is always there, so it is **not stored** (the hidden bit), which gives one extra bit of precision for free.`, view: view(<p className="mono small">{abs} = 1.{(bin.ip > 0n ? allBits.slice(1) : bin.frac.slice(lead).join('')).slice(0, 40)}… × 2^{e}</p>) });
    s.push({ line: 0, mem: [], say: `**Exponent:** stored with a **bias** of ${bias} so it is never negative: ${e} + ${bias} = **${expField}** = \`${expField.toString(2).padStart(E, '0')}\`.` });
    const after = bin.ip > 0n ? (allBits.slice(1) + '0'.repeat(M + 2)) : (bin.frac.slice(lead).join('') + '0'.repeat(M + 2));
    const kept = after.slice(0, M), guard = after[M], rest = after.slice(M + 1).includes('1') || bin.more;
    const roundedUp = (mant !== BigInt('0b' + (kept || '0'))) ;
    s.push({ line: 0, mem: [], say: `**Fraction:** keep the first ${M} bits after the point. The next bit is **${guard}**${rest ? ' and more 1 bits follow' : ''}, so the value is ${roundedUp ? '**rounded up**' : '**rounded down** (bits are just cut off)'} to the nearest representable number (ties go to the even pattern).`, view: view(<pre className="mono small">{kept.slice(0, Math.min(M, 52))} | {guard}{after.slice(M + 1, M + 8)}…{'\n'}{'kept'.padEnd(Math.min(M, 52))}   next bits</pre>) });
    const hex = bitsAll.toString(16).padStart(total / 4, '0');
    const bytesLE = range(0, total / 8).map(i => Number((bitsAll >> BigInt(8 * i)) & 0xffn).toString(16).padStart(2, '0')).join(' ');
    s.push({ line: 0, mem: [], say: `**All ${total} bits** together: sign, exponent, fraction. As hex that is 0x${hex}; in memory (little-endian) the bytes are \`${bytesLE}\`.`, view: view(<><BitRow value={bitsAll} bits={total} hl={range(M, M + E)} /><small className="muted">highlighted = exponent; left of it = sign; right of it = fraction</small></>) });
    const exact = stored.toPrecision(kind === 'f' ? 20 : 25).replace(/0+$/, '').replace(/\.$/, '');
    s.push({ line: 0, mem: [], say: stored === x && !bin.more
      ? `**Decoding** the bits gives back exactly ${abs}. This value is exact in a ${name}.`
      : `**Decoding** the bits gives **${exact}**, not ${t}. The error is about ${Math.abs(stored - x).toExponential(2)}. This is why \`0.1 + 0.2 != 0.3\` ([[float-comparison]]).` });
    return s;
  }, [text, kind]);
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="seg">{(['f', 'd'] as const).map(k => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k === 'f' ? 'float (32-bit)' : 'double (64-bit)'}</button>)}</span>
        <label>number <input value={text} onChange={e => setText(e.target.value)} /></label>
        <span className="chips">{['0.1', '0.5', '3.75', '-2.25', '16777217', '1e40'].map(v => <button key={v} className={`chip ${v === text ? 'on' : ''}`} onClick={() => setText(v)}>{v}</button>)}</span>
      </div>
      {steps ? <Player key={text + kind} code={`${kind === 'f' ? 'float' : 'double'} x = ${text.trim()}${kind === 'f' ? 'f' : ''};`} steps={steps} /> : <p className="bit-warn">Type a plain decimal number such as 0.1, -2.5 or 1234.75.</p>}
    </div>
  );
}

/* ───────── #include → compile → link ───────── */

const FNS = {
  printf: { header: 'stdio.h', lines: 812, proto: 'extern int printf (const char *__restrict __format, ...);', call: 'printf("%d\\n", 42);', lib: 'libc.so.6', libm: false },
  sqrt: { header: 'math.h', lines: 1093, proto: 'extern double sqrt (double __x) __attribute__ ((__nothrow__ , __leaf__));', call: 'double r = sqrt(argc + 1.0);', lib: 'libm.so.6', libm: true },
  strlen: { header: 'string.h', lines: 370, proto: 'extern size_t strlen (const char *__s) __attribute__ ((__pure__));', call: 'size_t n = strlen(argv[0]);', lib: 'libc.so.6', libm: false },
} as const;
type Fn = keyof typeof FNS;

export function IncludeTrace() {
  const [fn, setFn] = useState<Fn>('printf');
  const [inc, setInc] = useState(true);
  const [lm, setLm] = useState(false);
  const f = FNS[fn];
  const code = `${inc ? `#include <${f.header}>` : '/* no #include */'}\n\nint main(int argc, char *argv[])\n{\n    ${f.call}\n    return 0;\n}`;
  const steps: Step[] = [];
  steps.push({ line: 0, mem: [], say: inc
    ? `**1. Preprocessor.** \`#include <${f.header}>\` is replaced by the whole text of the file /usr/include/${f.header}: about **${f.lines} lines** after its own includes are expanded. Nothing is compiled yet; this is plain text pasting ([[include-directive]]).`
    : `**1. Preprocessor.** There is no \`#include\`, so nothing is pasted in. The compiler will meet \`${fn}\` without ever having seen a declaration of it.`,
    view: { title: 'What the compiler receives (gcc -E)', body: <pre className="mono small">{inc ? `# 1 "/usr/include/${f.header}" ...\n... ${f.lines} lines of declarations, macros and typedefs ...\n${f.proto}\n...\nint main(int argc, char *argv[])\n{\n    ${f.call}` : `int main(int argc, char *argv[])\n{\n    ${f.call}`}</pre> } });
  steps.push({ line: 4, mem: [], say: inc
    ? `**2. Compiler.** When it reaches the call, it looks up the **declaration** that came from the header: the return type and parameter types. It checks the arguments against them and converts them if needed (for \`sqrt\`, the argument is converted to \`double\`) ([[declaration-vs-definition]]).`
    : `**2. Compiler.** With no declaration, gcc 13 warns *"implicit declaration of function '${fn}'"* and guesses. Old C assumed such a function returns \`int\`; that guess is wrong for \`${fn}\`. Since C99 this is not allowed, and gcc 14 makes it an **error**. Always include the header.`,
    view: inc ? undefined : { title: 'gcc -Wall output', body: <pre className="mono small warn">{`warning: implicit declaration of function '${fn}'\nnote: include '<${f.header}>' or provide a declaration of '${fn}'`}</pre> } });
  steps.push({ line: 4, mem: [], say: `**3. Assembler → object file.** \`main.o\` contains the machine code of \`main\`, and a call to a symbol called \`${fn}\` whose address is **not known yet**. The header only *declared* ${fn}; its code is not in your file.`, view: { title: 'nm main.o (the symbol table)', body: <pre className="mono small">{`0000000000000000 T main     ← defined here (T = code)\n                 U ${fn.padEnd(10)} ← undefined: someone else must supply it`}</pre> } });
  const linkFails = f.libm && !lm;
  steps.push({ line: 4, mem: [], say: linkFails
    ? `**4. Linker.** It searches the C library (libc) automatically, but \`sqrt\` lives in the separate **maths library**, libm, which is only searched if you add **-lm**. The symbol stays unresolved and linking fails. Tick "-lm" to fix it ([[linking]]).`
    : `**4. Linker.** It finds \`${fn}\` in **${f.lib}**${f.libm ? ' (searched because of -lm)' : ', which every C program is linked with automatically'}. Because it is a *shared* library, the executable only records "${fn} comes from ${f.lib}"; the real code is loaded when the program starts.`,
    view: linkFails ? { title: 'gcc main.o -o prog', body: <pre className="mono small warn">{"main.c:(.text+0x33): undefined reference to `sqrt'\ncollect2: error: ld returned 1 exit status"}</pre> } : { title: 'Result', body: <pre className="mono small">{`prog: ELF 64-bit executable\n  needs: ${f.lib}${f.libm ? ', libc.so.6' : ''}`}</pre> } });
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="seg">{(Object.keys(FNS) as Fn[]).map(k => <button key={k} className={fn === k ? 'on' : ''} onClick={() => setFn(k)}>{k}</button>)}</span>
        <label><input type="checkbox" checked={inc} onChange={e => setInc(e.target.checked)} /> #include the header</label>
        {f.libm && <label><input type="checkbox" checked={lm} onChange={e => setLm(e.target.checked)} /> link with -lm</label>}
      </div>
      <Player key={`${fn}${inc}${lm}`} code={code} steps={steps} />
    </div>
  );
}

/* ───────── bitwise lab ───────── */

type BOp = '&' | '|' | '^' | '~' | '<<' | '>>';
const BOPS: { op: BOp; name: string; rule: string }[] = [
  { op: '&', name: 'AND', rule: '1 only where **both** bits are 1' },
  { op: '|', name: 'OR', rule: '1 where **either** bit is 1' },
  { op: '^', name: 'XOR', rule: '1 where the bits are **different**' },
  { op: '~', name: 'NOT', rule: 'every bit of a **flipped**' },
  { op: '<<', name: 'shift left', rule: 'bits move left by n; zeros come in on the right (× 2ⁿ)' },
  { op: '>>', name: 'shift right', rule: 'bits move right by n; the low bits fall off (÷ 2ⁿ)' },
];
const BPRESETS: { label: string; a: number; b: number; op: BOp; why: string }[] = [
  { label: 'Is bit 3 on?', a: 0b01101000, b: 0b00001000, op: '&', why: '`status & 0x08` keeps only bit 3. Non-zero means the bit is on: this is how code tests a status flag or a button pin.' },
  { label: 'Turn bit 5 on', a: 0b00000011, b: 0b00100000, op: '|', why: '`PORTB |= 1 << 5` sets bit 5 and leaves the others alone. On an Arduino Uno that switches the LED on pin 13 on.' },
  { label: 'Turn bit 5 off', a: 0b00100011, b: 0b11011111, op: '&', why: '`PORTB &= ~(1 << 5)` ANDs with a mask that has a 0 only at bit 5, so just that bit is cleared.' },
  { label: 'Flip bit 0', a: 0b00000110, b: 0b00000001, op: '^', why: '`x ^= 1` toggles bit 0 each time: blinking an LED, or switching between two states.' },
  { label: 'Odd or even?', a: 77, b: 1, op: '&', why: '`n & 1` is the lowest bit: 1 for odd numbers, 0 for even ones.' },
  { label: 'Low nibble', a: 0xA7, b: 0x0F, op: '&', why: '`byte & 0x0F` keeps the low 4 bits: one hex digit (here 7). Used to unpack two values from one byte.' },
  { label: 'High nibble', a: 0xA7, b: 4, op: '>>', why: '`byte >> 4` moves the high 4 bits down: the other hex digit (here A = 10).' },
  { label: '× 8 by shifting', a: 13, b: 3, op: '<<', why: '`x << 3` is x × 2³ = x × 8, as long as no 1 bits fall off the top.' },
  { label: 'Subnet: network part', a: 200, b: 224, op: '&', why: 'Last byte of 192.168.1.200 AND mask 255.255.255.224: routers AND an address with the mask to find its network (here .192).' },
  { label: "'A' → 'a'", a: 0x41, b: 0x20, op: '|', why: "In ASCII, lowercase letters have bit 5 set: `'A' | 0x20` is `'a'`, and `c & ~0x20` goes back to uppercase." },
  { label: 'Spot the change', a: 0b10110100, b: 0b10010110, op: '^', why: 'XOR shows which bits differ between two readings. Checksums and parity bits use the same idea.' },
];
const parseByte = (s: string) => {
  const t = s.trim().toLowerCase();
  const v = /^0x[0-9a-f]+$/.test(t) ? parseInt(t.slice(2), 16) : /^0b[01]+$/.test(t) ? parseInt(t.slice(2), 2) : /^\d+$/.test(t) ? parseInt(t, 10) : NaN;
  return v >= 0 && v <= 255 ? v : null;
};
const show8 = (v: number) => `${v} = 0x${v.toString(16).toUpperCase().padStart(2, '0')}`;

export function BitwiseLab() {
  const [a, setA] = useState('0b01101000');
  const [b, setB] = useState('0b00001000');
  const [op, setOp] = useState<BOp>('&');
  const [why, setWhy] = useState(BPRESETS[0].why);
  const A = parseByte(a), B = parseByte(b);
  const shift = op === '<<' || op === '>>', unary = op === '~';
  const n = shift && B !== null ? Math.min(B, 8) : 0;
  const r = A === null || (!unary && B === null) ? null
    : op === '&' ? A & B! : op === '|' ? A | B! : op === '^' ? A ^ B! : op === '~' ? ~A & 0xff : op === '<<' ? (A << n) & 0xff : A >> n;
  const info = BOPS.find(o => o.op === op)!;
  const lost = op === '<<' && A !== null && (A << n) > 0xff;
  const expr = unary ? '~a' : `a ${op} ${shift ? n : 'b'}`;
  const pick = (p: typeof BPRESETS[number]) => {
    setA('0b' + p.a.toString(2).padStart(8, '0'));
    setB(p.op === '<<' || p.op === '>>' ? String(p.b) : '0b' + p.b.toString(2).padStart(8, '0'));
    setOp(p.op); setWhy(p.why);
  };
  return (
    <div className="viz">
      <div className="trace-inputs">
        <span className="muted small">Real uses:</span>
        <span className="chips">{BPRESETS.map(p => <button key={p.label} className="chip" onClick={() => pick(p)}>{p.label}</button>)}</span>
      </div>
      <div className="trace-inputs">
        <label>a <input value={a} onChange={e => { setA(e.target.value); setWhy(''); }} className={A === null ? 'bad' : ''} /></label>
        <span className="seg">{BOPS.map(o => <button key={o.op} className={op === o.op ? 'on' : ''} onClick={() => { setOp(o.op); setWhy(''); }}>{o.op} {o.name}</button>)}</span>
        {!unary && <label>{shift ? 'n' : 'b'} <input value={b} onChange={e => { setB(e.target.value); setWhy(''); }} className={B === null ? 'bad' : ''} /></label>}
        <span className="muted small">8-bit values, 0–255: type 200, 0xC8 or 0b11001000</span>
      </div>
      {r !== null && A !== null ? (
        <section className="lab-card">
          <div className="alu-grid bw-grid">
            <span className="alu-l">a</span><BitRow value={BigInt(A)} bits={8} /><span className="mono small">{show8(A)}</span>
            {!unary && !shift && <><span className="alu-l">b</span><BitRow value={BigInt(B!)} bits={8} /><span className="mono small">{show8(B!)}</span></>}
            <span className="alu-l">{expr}</span><BitRow value={BigInt(r)} bits={8} hl={shift || unary ? [] : range(0, 8).filter(i => ((r >> i) & 1) === 1)} /><span className="mono small"><b>{show8(r)}</b></span>
          </div>
          <p className="small"><Inline text={`**${info.name}**: ${info.rule}.${lost ? ' Some 1 bits were pushed past bit 7: in an 8-bit `unsigned char` they are lost.' : ''}`} /></p>
          {why && <p className="small bw-why"><Inline text={why} /></p>}
        </section>
      ) : <p className="bit-warn">Type whole numbers from 0 to 255{shift ? ', and a shift count n from 0 to 8' : ''}.</p>}
    </div>
  );
}
