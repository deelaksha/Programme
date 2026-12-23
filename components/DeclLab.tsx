'use client';

import { useId, useMemo, useState } from 'react';
import { DECL_EXAMPLES, tryParse } from '@/lib/declLab';
import { Inline } from './Inline';

const PRESET_SETS: Record<string, string[]> = {
  basics: DECL_EXAMPLES.slice(0, 10),
  qualifiers: ['const int *p;', 'int const *p;', 'int *const p;', 'const int *const p;', 'int *restrict p;', 'volatile int *v;'],
  functions: ['int (*a)(int);', 'int *a(void);', 'int (*a[5])(int);', 'char *(*f)(void);', 'typedef int (*binop)(int, int);', 'void (*signal_fn(int, void (*)(int)))(int);', 'int f();'],
  errors: ['int a[5](int);', 'int f(void)[3];', 'void v;', 'int a[][];'],
};

/** Declaration visualiser: enter a declaration, see its parts and how to read it. */
export function DeclLab({ preset = 'basics' }: { preset?: string }) {
  const list = PRESET_SETS[preset] ?? PRESET_SETS.basics;
  const [src, setSrc] = useState(list[preset === 'basics' || !PRESET_SETS[preset] ? 9 : 0]);
  const [step, setStep] = useState(99);
  const uid = useId();
  const r = useMemo(() => tryParse(src), [src]);
  const pick = (s: string) => { setSrc(s); setStep(99); };

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Declarations">
        {[...new Set([...list, ...PRESET_SETS.basics])].map(d => <button key={d} className={`chip ${d === src ? 'on' : ''}`} aria-pressed={d === src} onClick={() => pick(d)}><code>{d}</code></button>)}
      </div>
      <label className="al-flabel" htmlFor={`${uid}-in`}>Declaration</label>
      <input id={`${uid}-in`} className="al-base" style={{ width: '100%', fontFamily: 'var(--mono)' }} value={src} onChange={e => { setSrc(e.target.value); setStep(99); }} spellCheck={false}
        aria-invalid={!r.ok} aria-describedby={`${uid}-msg`} />

      <div aria-live="polite" id={`${uid}-msg`}>
        {!r.ok ? <div className="bit-warn" role="alert"><p><b>Not supported or not valid:</b> {r.error}</p><p className="small">Supported: one declaration with the basic types, struct/union/enum tags, <code>*</code>, <code>[N]</code>, <code>(parameters)</code>, <code>const</code>, <code>volatile</code>, <code>restrict</code> and a storage class. No initialisers or structure bodies.</p></div> : (() => {
          const p = r.p;
          const shown = p.steps.slice(0, Math.min(step + 1, p.steps.length));
          return <>
            <p className="mono" style={{ fontSize: 17, margin: '10px 0' }}><b>{p.english}</b></p>
            {p.errors.length > 0 && <div className="bit-warn" role="alert"><p><b>Constraint violation: the compiler must reject this declaration.</b></p><ul>{p.errors.map((e, i) => <li key={i}><Inline text={e} /></li>)}</ul></div>}

            <div className="exprlab-h">The parts</div>
            <div className="al-table-wrap"><table className="ct-vars"><tbody>
              <tr><th scope="row">Identifier</th><td><code>{p.parts.identifier}</code> <span className="muted small">names {p.entity === 'type alias' ? 'a type (typedef)' : `a${p.entity === 'object' ? 'n object' : ' function'}`}</span></td></tr>
              <tr><th scope="row">Storage class</th><td>{p.storage ? <code>{p.storage}</code> : <span className="muted">none written</span>}</td></tr>
              <tr><th scope="row">Base type</th><td><code>{p.parts.baseType}</code></td></tr>
              <tr><th scope="row">Pointer levels</th><td>{p.parts.pointerLevels}</td></tr>
              <tr><th scope="row">Array dimensions</th><td>{p.parts.arrayDims.length ? <code>{p.parts.arrayDims.join('')}</code> : <span className="muted">none</span>}</td></tr>
              <tr><th scope="row">Function parameters</th><td>{p.parts.params === null ? <span className="muted">not a function type</span> : p.parts.params.length ? <code>({p.parts.params.join(', ')})</code> : <code>(void)</code>}</td></tr>
              <tr><th scope="row">Return type</th><td>{p.parts.returnType ? <code>{p.parts.returnType}</code> : <span className="muted">none</span>}</td></tr>
              <tr><th scope="row">Qualifiers</th><td>{p.parts.qualifiers.length ? p.parts.qualifiers.join('; ') : <span className="muted">none</span>}</td></tr>
              <tr><th scope="row">Type name</th><td><code>{p.typeName}</code> <span className="muted small">the declaration without the identifier: what you write in a cast or sizeof</span></td></tr>
              <tr><th scope="row">sizeof (x86-64)</th><td>{typeof p.size === 'number' ? <b>{p.size} bytes</b> : <span className="small">{p.size}</span>}</td></tr>
            </tbody></table></div>

            <div className="exprlab-h">Reading it: the right-left rule</div>
            <div className="chips" role="group" aria-label="Step through the reading">
              <button className="chip" onClick={() => setStep(0)} disabled={step === 0}>Start</button>
              <button className="chip" onClick={() => setStep(x => Math.max(0, Math.min(x, p.steps.length - 1) - 1))} disabled={step === 0}>Previous</button>
              <button className="chip" onClick={() => setStep(x => Math.min(p.steps.length - 1, x + 1))} disabled={step >= p.steps.length - 1}>Next</button>
              <button className="chip" onClick={() => setStep(99)}>All steps</button>
            </div>
            <ol className="small">
              {shown.map((s, i) => <li key={i}><code>{s.token}</code> <span className="muted">({s.dir === 'start' ? 'start' : s.dir === 'right' ? '→ right' : '← left'})</span> {s.text}</li>)}
            </ol>
            {p.notes.map((n, i) => <p key={i} className="small"><Inline text={n} /></p>)}
          </>;
        })()}
      </div>
      <p className="small muted">Types and sizes follow gcc on x86-64 Linux and are checked against the real compiler.</p>
    </div>
  );
}
