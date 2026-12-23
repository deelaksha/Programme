'use client';

import { useId, useMemo, useState } from 'react';
import { SHAPES, TYPE_DEFS, compoundTimeline, initialize, leafText, shapeType, type Leaf, type Shape, type Storage } from '@/lib/initLab';
import { CodeEditor } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import s from './InitLab.module.css';

type Setup = { shape: Shape; n: number | null; init: string | null; storage: Storage };
const P = (label: string, shape: Shape, n: number | null, init: string | null, storage: Storage = 'automatic') => ({ label, s: { shape, n, init, storage } });
const PRESETS: Record<string, { label: string; s: Setup }[]> = {
  array: [P('int a[5] = {1, 2}', 'int-array', 5, '{1, 2}'), P('int a[] = {4, 5, 6}', 'int-array', null, '{4, 5, 6}'), P('int a[5] = {0}', 'int-array', 5, '{0}'),
    P('int a[5];', 'int-array', 5, null), P('static int a[5];', 'int-array', 5, null, 'static'), P('too many', 'int-array', 3, '{1, 2, 3, 4}'),
    P('char s[6] = "hi"', 'char-array', 6, '"hi"'), P('int m[2][3] = {{1}, {4, 5}}', 'int-2d', null, '{{1}, {4, 5}}'), P('int m[2][3] = {1, 2, 3, 4}', 'int-2d', null, '{1, 2, 3, 4}')],
  struct: [P('struct Point p = {10, 20}', 'point', null, '{10, 20}'), P('struct Point p = {10}', 'point', null, '{10}'), P('struct Point p;', 'point', null, null),
    P('struct Rect r = {{1, 2}, {3, 4}}', 'rect', null, '{{1, 2}, {3, 4}}'), P('struct Rect r = {1, 2, 3}', 'rect', null, '{1, 2, 3}'),
    P("struct Student s = {7, {90, 80}, 'A'}", 'student', null, "{7, {90, 80}, 'A'}"), P('union Number u = {65}', 'union', null, '{65}'), P('union Number u = {.c = 65}', 'union', null, '{.c = 65}')],
  designated: [P('int b[10] = {[2] = 100, [7] = 200}', 'int-array', 10, '{[2] = 100, [7] = 200}'), P('struct Point p = {.y = 20, .x = 10}', 'point', null, '{.y = 20, .x = 10}'),
    P('int a[] = {1, [5] = 3, 4}', 'int-array', null, '{1, [5] = 3, 4}'), P('override: {1, 2, 3, [1] = 9}', 'int-array', 5, '{1, 2, 3, [1] = 9}'),
    P('struct Rect r = {.tl.y = 5, 6, 7}', 'rect', null, '{.tl.y = 5, 6, 7}'), P('pts[3] = {[1].y = 5, {8, 9}}', 'points', null, '{[1].y = 5, {8, 9}}'),
    P('.marks[2] = 5', 'student', null, "{.marks[2] = 5, 'C'}"), P('[5] in a[5]', 'int-array', 5, '{[5] = 1}')],
};
PRESETS.zero = [P('static int a[4];', 'int-array', 4, null, 'static'), P('int a[4];', 'int-array', 4, null), P('int a[4] = {0}', 'int-array', 4, '{0}'),
  P('static struct Point p;', 'point', null, null, 'static'), P('struct Point p;', 'point', null, null), P('static int a[3] = {n};', 'int-array', 3, '{n}', 'static'), P('int a[3] = {n};', 'int-array', 3, '{n}')];

function Cell({ l, cls, label, text, cur }: { l: Leaf; cls: string; label: string; text: string; cur: boolean }) {
  return <span role="listitem" className={`${s.cell} ${cls} ${cur ? s.cur : ''}`} aria-current={cur ? 'true' : undefined} aria-label={`${l.path}: ${label}${text ? `, ${text}` : ''}`}>
    <small>{l.path}</small><b>{text}</b><small>{label}</small>
  </span>;
}

function Compound() {
  const [where, setWhere] = useState<'block' | 'file' | 'loop'>('block');
  const [k, setK] = useState(0);
  const t = compoundTimeline(where);
  const st = t.steps[Math.min(k, t.steps.length - 1)];
  const uid = useId();
  return (
    <div>
      <div className="chips" role="group" aria-labelledby={`${uid}-w`}>
        <span id={`${uid}-w`} className="small muted">Where the compound literal is written:</span>
        {(['block', 'loop', 'file'] as const).map(w => <button key={w} className={`chip ${where === w ? 'on' : ''}`} aria-pressed={where === w} onClick={() => { setWhere(w); setK(0); }}>{w === 'block' ? 'inside a block' : w === 'loop' ? 'in a loop body' : 'at file scope'}</button>)}
      </div>
      <StepControls step={k} count={t.steps.length} onStep={setK} />
      <div className={s.timeline}>
        <pre className={s.code} aria-label="Code">{t.code.split('\n').map((line, i) => <div key={i} className={st.line === i + 1 ? s.on : ''}>{line || ' '}</div>)}</pre>
        <div aria-live="polite">
          <div className="exprlab-h">Memory</div>
          <div className={s.arrow}>p {st.p === 'none' ? '(no target yet)' : st.p === 'object' ? '──▶' : <span className={s.bad}>──▶ ✗ dangling</span>}</div>
          <div className={`${s.box} ${st.alive ? '' : s.dead}`}>(struct Point) unnamed object {st.alive ? `= ${st.values}` : '— lifetime ended'}
            <div className="small muted">{where === 'file' ? 'static storage duration: the whole run' : 'automatic storage duration: until the enclosing block ends'}</div></div>
          <p className="small"><Inline text={st.text} /></p>
        </div>
      </div>
    </div>
  );
}

/** Initializers: which elements get explicit values, which are zero, which are indeterminate, and compound literals. */
export function InitLab({ preset = 'array' }: { preset?: string }) {
  const compound = preset === 'compound';
  const presets = PRESETS[preset] ?? PRESETS.array;
  const [setup, setSetup] = useState<Setup>(presets[0].s);
  const [text, setText] = useState(presets[0].s.init ?? '{0}');
  const [nText, setNText] = useState(presets[0].s.n === null ? '' : String(presets[0].s.n));
  const [k, setK] = useState(1e9);
  const [verify, setVerify] = useState(false);
  const uid = useId();
  const sized = setup.shape === 'int-array' || setup.shape === 'char-array';
  const r = useMemo(() => initialize(setup.shape, sized ? setup.n : null, setup.init, setup.storage), [setup, sized]);

  if (compound) return <div className="viz"><Compound /></div>;

  const pick = (p: Setup) => { setSetup(p); setText(p.init ?? '{0}'); setNText(p.n === null ? '' : String(p.n)); setK(1e9); setVerify(false); };
  const upd = (p: Partial<Setup>) => { setSetup(o => ({ ...o, ...p })); setK(1e9); setVerify(false); };
  const steps = r.steps;
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const final = at >= steps.length - 1;
  const cur = steps[at]?.leaf;
  const defs = shapeType(setup.shape, setup.n).defs.map(d => TYPE_DEFS[d]);

  const cellFor = (l: Leaf) => {
    const shownExplicit = l.state === 'explicit' && (final || (l.step !== undefined && l.step <= at));
    if (shownExplicit) return <Cell key={l.path} l={l} cls={s.explicit} label={l.overridden ? 'explicit (overridden)' : 'explicit'} text={leafText(l)} cur={cur === l.path} />;
    if (!final) return <Cell key={l.path} l={l} cls={s.pending} label="not reached yet" text="·" cur={cur === l.path} />;
    if (l.state === 'zero') return <Cell key={l.path} l={l} cls={s.zero} label="zero" text="0" cur={false} />;
    if (l.state === 'indeterminate') return <Cell key={l.path} l={l} cls={s.indet} label="indeterminate" text="?" cur={false} />;
    return <Cell key={l.path} l={l} cls={s.inactive} label="shares bytes" text="—" cur={false} />;
  };

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Examples">
        {presets.map(p => { const on = JSON.stringify(p.s) === JSON.stringify(setup); return <button key={p.label} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pick(p.s)}><code>{p.label}</code></button>; })}
      </div>

      <div className={s.controls}>
        <label>Object
          <select value={setup.shape} onChange={e => upd({ shape: e.target.value as Shape })}>
            {SHAPES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        {sized && <label>N (empty: <code>[]</code>)
          <input type="number" min={0} max={16} value={nText} style={{ width: '5.5em' }} onChange={e => { setNText(e.target.value); const v = e.target.value.trim(); upd({ n: v === '' ? null : Math.max(0, Math.min(16, Math.floor(+v))) }); }} />
        </label>}
        <span className="al-field"><span className="al-flabel" id={`${uid}-st`}>Storage duration</span>
          <span className="seg" role="group" aria-labelledby={`${uid}-st`}>
            {(['automatic', 'static'] as const).map(x => <button key={x} className={setup.storage === x ? 'on' : ''} aria-pressed={setup.storage === x} onClick={() => upd({ storage: x })}>{x === 'automatic' ? 'automatic (local)' : 'static'}</button>)}
          </span>
        </span>
        <label className={s.check}><input type="checkbox" checked={setup.init !== null} onChange={e => upd({ init: e.target.checked ? text : null })} /> has an initializer</label>
        {setup.init !== null && <label className={s.wide}>Initializer
          <input type="text" value={text} spellCheck={false} onChange={e => { setText(e.target.value); upd({ init: e.target.value }); }} aria-describedby={`${uid}-status`} />
        </label>}
      </div>
      <p className="small muted">Supported: integer and character constants, <code>+ - * / %</code> between them, an identifier such as <code>n</code> (a value known only at run time), string literals for <code>char</code> arrays, nested braces, and designators <code>[i] =</code>, <code>.member =</code>, <code>.tl.x =</code>, <code>[1].y =</code>. Sizes are for x86-64 (int 4 bytes).</p>

      <div className="exprlab-h">Declaration</div>
      <pre className="al-code"><code>{defs.join('\n')}{defs.length ? '\n' : ''}{r.decl}</code></pre>

      <div id={`${uid}-status`} aria-live="polite">
        {r.ok
          ? <p><span className="badge good">valid</span> <span className="small">{r.leaves.length} scalar{r.leaves.length === 1 ? '' : 's'}, <code>sizeof</code> = {r.size} bytes{setup.storage === 'static' ? '; initialized once, before main starts' : setup.init !== null ? '; initialized again every time the declaration is reached' : ''}</span></p>
          : <div className="bit-warn" role="alert"><p><b>{r.kind === 'constraint' ? 'Constraint violation: the compiler must diagnose this' : 'Syntax error'}.</b> <Inline text={r.message} /></p><p className="small">No object is created, so nothing is shown.</p></div>}
      </div>

      {r.ok && <>
        <div className="exprlab-h">How the initializer is applied</div>
        {steps.length > 1 && <StepControls step={at} count={steps.length} onStep={setK} />}
        <ol className={s.steps}>
          {steps.map((st, i) => <li key={i} className={i === at ? s.on : i < at ? s.done : ''}><Inline text={st.text} /></li>)}
        </ol>
        <div className="exprlab-h">Every scalar in the object{final ? '' : ` (after step ${at + 1})`}</div>
        <div className={s.legend} aria-hidden>
          <span><i className={s.explicit} /> explicit value</span><span><i /> zero (implicit)</span><span><i className={s.indet} /> indeterminate</span><span><i className={s.inactive} /> other union member</span>
        </div>
        <div className={s.cells} role="list" aria-label="Elements and members">{r.leaves.map(cellFor)}</div>
        {r.notes.map(n => <p key={n} className="small"><Inline text={n} /></p>)}
        {r.leaves.some(l => l.state === 'indeterminate') && <p className="bit-warn"><Inline text="An indeterminate value is not a random number you can rely on: reading it before a value is stored is a bug, and the compiler may assume it never happens. Give the object an initializer (even `= {0}`) or assign before reading." /></p>}
        {r.program && <div className="exprlab-verify">
          <button className="ghost" onClick={() => setVerify(v => !v)} aria-expanded={verify}>{verify ? 'Hide' : 'Check with the real compiler'}: a program that prints every scalar</button>
          {verify && <CodeEditor key={r.program} id="lab-init" lessonId="lab" initialCode={r.program} track={false} />}
        </div>}
      </>}
    </div>
  );
}
