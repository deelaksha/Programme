'use client';

import { useId, useMemo, useState } from 'react';
import { LV_PRESETS, P_TARGETS, evaluate, objName, ptrText, programFor, setupCode, valText, type Mem, type PTarget } from '@/lib/lvalueLab';
import { CodeEditor } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import s from './LvalueLab.module.css';

const CAT: Record<string, [string, string]> = {
  valid: ['good', 'valid: defined by C17'], constraint: ['bad', 'constraint violation: does not compile'], ub: ['bad', 'undefined behaviour: no result'],
  syntax: ['plain', 'syntax error'], unsupported: ['plain', 'not modelled here'],
};
const TAG: Record<string, string> = { lvalue: 'lvalue', read: 'read', write: 'write', value: 'value', decay: 'decay', seq: 'sequence point' };

/** One row of memory: the scalar objects, the array, and where p points. */
function Memory({ m, label, changed, target }: { m: Mem; label: string; changed: string[]; target?: string }) {
  const pointed = m.p.base !== null && objName(m.p);
  const obj = (name: string, v: string) => (
    <span key={name} role="listitem" className={`${s.obj} ${changed.includes(name) ? s.changed : ''} ${target === name ? s.target : ''} ${pointed === name ? s.pointed : ''}`}
      aria-label={`${name} = ${v}${changed.includes(name) ? ', changed' : ''}${target === name ? ', designated by the expression' : ''}${pointed === name ? ', p points here' : ''}`}>
      <small>{name}</small><b>{v}</b>{pointed === name ? <small className={s.ptr}>▲ p</small> : <small>&nbsp;</small>}
    </span>
  );
  return (
    <div className={s.row}>
      <b>{label}</b>
      <div className={s.mem} role="list" aria-label={`memory ${label}`}>
        {obj('a', String(m.a))}{obj('i', String(m.i))}{obj('c', String(m.c))}
        <span className={s.group} role="group" aria-label="array arr"><span>arr</span>{m.arr.map((v, k) => obj(`arr[${k}]`, String(v)))}</span>
        {obj('p', ptrText(m.p))}
      </div>
    </div>
  );
}

/** Lvalues: which object an expression designates, what value it produces, what it changes, or why it is invalid. */
export function LvalueLab({ preset = 'list' }: { preset?: string }) {
  const presets = LV_PRESETS[preset] ?? LV_PRESETS.list;
  const [pt, setPt] = useState<PTarget>(presets[0].p ?? (preset === 'list' || preset === 'modifiable' || preset === 'sequencing' ? 'a' : 'arr0'));
  const [expr, setExpr] = useState(presets[0].expr);
  const [k, setK] = useState(1e9);
  const [verify, setVerify] = useState(false);
  const uid = useId();
  const r = useMemo(() => evaluate(expr, pt), [expr, pt]);
  const at = Math.min(k, Math.max(0, r.steps.length - 1));
  const [cls, label] = CAT[r.category];
  const pick = (e: string, p?: PTarget) => { setExpr(e); if (p) setPt(p); setK(1e9); setVerify(false); };

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Expressions">
        {presets.map(p => { const on = p.expr === expr && (!p.p || p.p === pt); return <button key={p.label} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pick(p.expr, p.p)}><code>{p.label}</code></button>; })}
      </div>
      <div className={s.in}>
        <span className="al-field"><span className="al-flabel" id={`${uid}-p`}>Where p starts</span>
          <span className="seg" role="group" aria-labelledby={`${uid}-p`}>
            {P_TARGETS.map(t => <button key={t.id} className={pt === t.id ? 'on' : ''} aria-pressed={pt === t.id} onClick={() => { setPt(t.id); setK(1e9); setVerify(false); }}>{t.label}</button>)}
          </span>
        </span>
        <label>Expression
          <input value={expr} spellCheck={false} onChange={e => { setExpr(e.target.value); setK(1e9); setVerify(false); }} aria-describedby={`${uid}-res`} />
        </label>
      </div>
      <pre className="al-code"><code>{setupCode(pt)}</code></pre>
      <p className="small muted">Supported: the variables above, integer constants, <code>( )</code>, <code>[ ]</code>, <code>++</code> <code>--</code> (prefix and postfix), unary <code>* &amp; - +</code>, <code>* / % + -</code>, <code>= += -=</code> and the comma operator.</p>

      <div id={`${uid}-res`} aria-live="polite">
        <p><span className={`badge ${cls}`}>{label}</span> <Inline text={r.message} /></p>
      </div>

      {r.category === 'valid' && <table className={s.facts}><tbody>
        <tr><th scope="row">Is the result an lvalue?</th><td>{r.isLvalue ? <>yes: it designates <code>{r.designates}</code></> : 'no: it is only a value'}</td></tr>
        <tr><th scope="row">Value produced</th><td className="mono"><b>{valText(r.value!)}</b> <span className="muted">({r.type})</span>{r.isLvalue && r.type !== 'int [3]' ? <span className="small muted"> when used as a value</span> : null}</td></tr>
        <tr><th scope="row">Objects modified</th><td>{r.modified!.length ? r.modified!.map(o => <code key={o}>{o} </code>) : 'none'}</td></tr>
        <tr><th scope="row">Objects read</th><td>{r.read!.length ? r.read!.map(o => <code key={o}>{o} </code>) : 'none'}</td></tr>
      </tbody></table>}

      {r.steps.length > 0 && <>
        <div className="exprlab-h">Evaluation, step by step</div>
        {r.steps.length > 1 && <StepControls step={at} count={r.steps.length} onStep={setK} />}
        <ol className={s.steps}>
          {r.steps.slice(0, at + 1).map((st, i) => <li key={i} className={i === at ? s.on : ''}>{st.tag && <span className={s.tag}>{TAG[st.tag]}</span>}<Inline text={st.text} /></li>)}
        </ol>
        {r.category === 'valid' && <p className="small muted">The order shown is one valid order: C leaves the order of operand evaluation unspecified, but for this expression every order gives the same result.</p>}
      </>}

      <div className="exprlab-h">Memory</div>
      <Memory m={r.before} label="before" changed={[]} target={undefined} />
      {r.after ? <Memory m={r.after} label="after" changed={r.modified ?? []} target={r.designates} />
        : <p className="bit-warn">{r.category === 'constraint' ? 'The program does not compile, so nothing runs and memory never changes.' : r.category === 'ub' ? 'No "after" state is shown: with undefined behaviour C does not define what memory holds afterwards, or whether the program keeps running.' : 'Nothing to evaluate.'}</p>}
      <p className="small muted">Highlighted: objects the expression changed. Outlined: the object an lvalue result designates. ▲ p: the object p points to.</p>

      {r.category === 'valid' && <div className="exprlab-verify">
        <button className="ghost" onClick={() => setVerify(v => !v)} aria-expanded={verify}>{verify ? 'Hide' : 'Check with the real compiler'}: the same expression in a C program</button>
        {verify && <CodeEditor key={expr + pt} id="lab-lvalue" lessonId="lab" initialCode={programFor(expr, pt, r.value!)} track={false} />}
      </div>}
    </div>
  );
}
