'use client';

import { Fragment, useId, useMemo, useState } from 'react';
import { CONV_INFO, PRESETS, parseArg, run, snprintfResult, type Arg, type Done } from '@/lib/formatLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './FormatLab.module.css';

const vis = (s: string) => s.replace(/\n/g, '\\n').replace(/ /g, '·');

function parts(d: Done) {
  const s = d.spec, out: [string, string][] = [];
  if (s.flags) out.push(['flags', [...s.flags].map(f => (f === ' ' ? 'space' : f)).join(' ')]);
  if (s.width !== undefined) out.push(['width', s.width === '*' ? '* (from an argument)' : String(s.width)]);
  if (s.precision !== undefined) out.push(['precision', s.precision === '*' ? '.* (from an argument)' : String(s.precision)]);
  if (s.length) out.push(['length', s.length]);
  out.push(['conversion', `${s.conv}: ${CONV_INFO[s.conv]}`]);
  return out;
}

/** printf's format string, one conversion specification at a time, with snprintf truncation. */
export function FormatLab({ preset = 'basic' }: { preset?: string }) {
  const uid = useId();
  const first = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  const [pid, setPid] = useState(first.id);
  const [fmt, setFmt] = useState(first.fmt);
  const [texts, setTexts] = useState(first.args);
  const [size, setSize] = useState(String(first.size));
  const [k, setK] = useState(0);

  const pick = (id: string) => { const p = PRESETS.find(x => x.id === id)!; setPid(id); setFmt(p.fmt); setTexts(p.args); setSize(String(p.size)); setK(0); };
  const edit = (f: () => void) => { f(); setK(0); setPid(''); };
  const parsed = texts.map(parseArg);
  const args = parsed.every(a => !('error' in a)) ? (parsed as Arg[]) : null;
  const fmtOk = /^[ -~]*$/.test(fmt) && fmt.length <= 80;
  const n = /^\d{1,3}$/.test(size.trim()) ? Number(size) : null;
  const res = useMemo(() => (args && fmtOk ? run(fmt, args) : null), [fmt, fmtOk, args && texts.join("\u0000")]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = res && !('error' in res) ? res : null;
  const specs = ok ? ok.done.map((d, i) => ({ d, i })).filter((x): x is { d: Done; i: number } => 'spec' in x.d) : [];
  const at = Math.min(k, Math.max(0, specs.length - 1));
  const cur = specs[at];
  const sofar = ok ? ok.done.slice(0, cur ? cur.i + 1 : ok.done.length).map(d => ('spec' in d ? d.out : d.text)).join('') : '';
  const snp = ok && !ok.problem && n !== null ? snprintfResult(ok.out, n) : null;

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-p`}>Example</div>
      <div className="pg-modes" role="group" aria-labelledby={`${uid}-p`}>
        {PRESETS.map(p => <button key={p.id} className={`chip ${pid === p.id ? 'on' : ''}`} aria-pressed={pid === p.id} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>

      <div className={st.row}>
        <label>format string<input value={fmt} size={36} spellCheck={false} onChange={e => edit(() => setFmt(e.target.value))} aria-invalid={!fmtOk} /></label>
        <label>snprintf buffer size<input value={size} size={4} inputMode="numeric" onChange={e => edit(() => setSize(e.target.value))} aria-invalid={n === null} /></label>
      </div>
      <div className={st.row}>
        {texts.map((t, i) => (
          <label key={i} className={st.arg}>argument {i + 1}
            <span><input value={t} size={10} spellCheck={false} onChange={e => edit(() => setTexts(xs => xs.map((x, j) => (j === i ? e.target.value : x))))} aria-invalid={'error' in parsed[i]} />
              <button className={st.x} onClick={() => edit(() => setTexts(xs => xs.filter((_, j) => j !== i)))} aria-label={`Remove argument ${i + 1}`}>×</button></span>
          </label>
        ))}
        <button className="chip" disabled={texts.length >= 8} onClick={() => edit(() => setTexts(xs => [...xs, '1']))}>Add an argument</button>
      </div>
      {parsed.map((a, i) => ('error' in a ? <p key={i} className="bit-warn">Argument {i + 1}: {a.error}</p> : null))}
      {!fmtOk && <p className="bit-warn">Keep the format to plain printable characters (at most 80). Use \n only in real code.</p>}
      {res && 'error' in res && <p className="bit-warn">{res.error}</p>}

      {ok && <>
        <div className={st.fmt} aria-label="The format string split into pieces">
          {ok.pieces.map((p, i) => {
            const si = specs.findIndex(s => s.i === i);
            return p.k === 'text' ? <span key={i} className={st.lit}>{vis(p.text)}</span>
              : <button key={i} className={`${st.spec} ${si === at ? st.on : si < at ? st.past : ''}`} onClick={() => setK(si)} aria-pressed={si === at}>{p.text}</button>;
          })}
        </div>
        <p className="small muted">Plain text is copied as it is (· marks a space). Each % starts a conversion specification that consumes arguments in order.</p>
        {specs.length > 0 && <StepControls step={at} count={specs.length} onStep={setK} label="Conversion" />}
        {cur && <>
          <dl className={st.state} aria-live="polite">
            <dt>Specification</dt><dd><code>{cur.d.spec.text}</code></dd>
            {parts(cur.d).map(([a, b]) => <Fragment key={a}><dt>{a}</dt><dd>{b}</dd></Fragment>)}
            {cur.d.args.length > 0 && <><dt>Argument{cur.d.args.length > 1 ? 's' : ''}</dt><dd><code>{cur.d.args.map(a => a.src).join(', ')}</code></dd></>}
            {!cur.d.problem && <><dt>Produces</dt><dd><code className={st.out}>{vis(cur.d.out)}</code> ({cur.d.out.length} character{cur.d.out.length === 1 ? '' : 's'})</dd></>}
          </dl>
          {cur.d.problem ? <p className="bit-warn"><b>Undefined behaviour:</b> <Inline text={cur.d.problem} /></p> : <p><Inline text={cur.d.note} /></p>}
          <div className="exprlab-h">Output so far</div>
          <pre className={st.so}>{vis(sofar)}</pre>
        </>}
        {!ok.problem && ok.unused.length > 0 && <p className="small">Extra argument{ok.unused.length > 1 ? 's' : ''} {ok.unused.map(a => a.src).join(', ')} {ok.unused.length > 1 ? 'are' : 'is'} evaluated and ignored: not an error, but gcc -Wformat-extra-args warns.</p>}
        {snp && <>
          <div className="exprlab-h">snprintf(buf, {n}, …)</div>
          <dl className={st.state}>
            <dt>Returns</dt><dd><code>{snp.ret}</code>: the length of the full output, whatever the buffer size</dd>
            <dt>buf holds</dt><dd>{n === 0 ? 'nothing: with size 0, buf is not touched (it may even be NULL)' : <><code>&quot;{vis(snp.stored)}&quot;</code> and &apos;\0&apos; ({snp.bytes} byte{snp.bytes === 1 ? '' : 's'})</>}</dd>
          </dl>
          <p className={snp.truncated ? 'bit-warn' : 'small'}>{snp.truncated
            ? `Truncated: the return value ${snp.ret} is not less than the size ${n}. Check with if (r < 0 || (size_t)r >= sizeof buf). A buffer of ${snp.ret + 1} bytes would fit.`
            : `It fits: ${snp.ret} characters plus '\\0' in ${n} bytes.`}</p>
        </>}
      </>}
      <p className="small muted">A model of C17 printf for the conversions shown, compared with glibc&apos;s snprintf on hundreds of cases. Doubles are rounded from their exact binary value, as glibc does.</p>
    </div>
  );
}
