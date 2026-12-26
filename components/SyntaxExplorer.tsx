'use client';

import { useMemo, useState } from 'react';
import { GitCompareArrows, Pin, RotateCcw } from 'lucide-react';
import { evaluate, show } from '@/lib/cexpr';
import { build, statementText, SX_COND_OPS, SX_PRESETS, SX_HEADERS, SX_OPS, SX_SHAPES, SX_TYPES, type Parts } from '@/lib/syntaxExplorer';
import { CodeEditor } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

type Kind = Parts['kind'];
type Pinned = { statement: string; result: string };

/**
 * A syntax template the learner takes apart: change any part, click any token for its meaning in this context,
 * step through the evaluation (lib/cexpr.ts, C's own rules), then compile and run the generated program with gcc.
 */
export function SyntaxExplorer({ preset = 'declaration' }: { preset?: string }) {
  const start = SX_PRESETS[preset] ?? SX_PRESETS.declaration;
  const kind: Kind = start.kind;
  const [parts, setParts] = useState<Parts>(start);
  const [sel, setSel] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState<Pinned | null>(null);

  const built = useMemo(() => build(parts), [parts]);
  const out = useMemo(() => (built.eval ? evaluate(built.eval.decls, built.eval.expr) : null), [built]);
  const steps = out && 'steps' in out ? out.steps ?? [] : [];
  const cur = steps[Math.min(step, steps.length - 1)];
  const resultText = !out ? '' : out.ok ? `${show(out.value).text} (type ${out.type.name})` : out.stage === 'ub' ? `undefined behaviour: ${out.message}` : `${out.stage} error: ${out.message}`;
  const branch = parts.kind === 'condition' && out?.ok ? (out.value.v !== 0n && out.value.v !== 0 ? 'true' : 'false') : null;

  // Every change restarts the stepping and closes the token explanation, so nothing stale is shown.
  const set = <K extends Kind>(k: K, patch: Partial<Extract<Parts, { kind: K }>['p']>) => {
    setParts(p => (p.kind === k ? ({ kind: k, p: { ...p.p, ...patch } } as Parts) : p));
    setStep(0); setSel(null);
  };
  const selTok = sel ? built.lines.flatMap((l, li) => l.toks.map((t, ti) => ({ t, key: `${li}:${ti}` }))).find(x => x.key === sel)?.t : undefined;

  const field = (label: string, el: React.ReactNode) => <label className="sx-field"><span>{label}</span>{el}</label>;
  const select = (value: string, options: readonly string[], on: (v: string) => void, label: string) =>
    <select value={value} onChange={e => on(e.target.value)} aria-label={label}>{options.map(o => <option key={o} value={o}>{o}</option>)}</select>;
  const text = (value: string, on: (v: string) => void, label: string, width = 7) =>
    <input value={value} onChange={e => on(e.target.value)} aria-label={label} spellCheck={false} style={{ width: `${width}ch` }} />;

  return (
    <section className="sx" aria-label="Syntax explorer">
      <div className="sx-controls">
        {parts.kind === 'include' && <>
          {field('Header', select(parts.p.header, SX_HEADERS, v => set('include', { header: v as typeof SX_HEADERS[number] }), 'Header file'))}
          {field('Brackets', select(parts.p.quotes ? '"…"' : '<…>', ['<…>', '"…"'], v => set('include', { quotes: v === '"…"' }), 'Brackets or quotes'))}
          <label className="sx-check"><input type="checkbox" checked={parts.p.semicolon} onChange={e => set('include', { semicolon: e.target.checked })} /> add a <code>;</code></label>
        </>}
        {parts.kind === 'declaration' && <>
          {field('Type', select(parts.p.type, SX_TYPES, v => set('declaration', { type: v }), 'Data type'))}
          {field('Name', text(parts.p.name, v => set('declaration', { name: v }), 'Variable name', 10))}
          {field('Initial value', text(parts.p.value, v => set('declaration', { value: v }), 'Initial value', 9))}
        </>}
        {parts.kind === 'expression' && <>
          {field('Type of a, b, c', select(parts.p.type, SX_TYPES, v => set('expression', { type: v }), 'Operand type'))}
          {field('a', text(parts.p.a, v => set('expression', { a: v }), 'Value of a'))}
          {field('Operator', select(parts.p.op, SX_OPS, v => set('expression', { op: v }), 'Operator'))}
          {field('b', text(parts.p.b, v => set('expression', { b: v }), 'Value of b'))}
          {field('Shape', select(parts.p.shape, SX_SHAPES, v => set('expression', { shape: v as typeof SX_SHAPES[number] }), 'Expression structure and parentheses'))}
          {parts.p.shape !== 'a OP b' && <>
            {field('Second operator', select(parts.p.op2, SX_OPS, v => set('expression', { op2: v }), 'Second operator'))}
            {field('c', text(parts.p.c, v => set('expression', { c: v }), 'Value of c'))}
          </>}
          {field('Type of result', select(parts.p.resultType, SX_TYPES, v => set('expression', { resultType: v }), 'Result type'))}
        </>}
        {parts.kind === 'condition' && <>
          {field('a', text(parts.p.a, v => set('condition', { a: v }), 'Value of a'))}
          {field('Operator', select(parts.p.op, SX_COND_OPS, v => set('condition', { op: v }), 'Condition operator'))}
          {field('b', text(parts.p.b, v => set('condition', { b: v }), 'Value of b'))}
          <label className="sx-check"><input type="checkbox" checked={parts.p.withElse} onChange={e => set('condition', { withElse: e.target.checked })} /> with <code>else</code></label>
        </>}
        <button className="ghost" onClick={() => { setParts(start); setStep(0); setSel(null); }} title="Back to the starting template"><RotateCcw size={14} /> Reset</button>
      </div>

      <div className="sx-statement" role="group" aria-label="The statement: click any part for its meaning">
        {built.lines.map((l, li) => (
          <div key={li} className="sx-line" style={{ paddingLeft: `${(l.indent ?? 0) * 4}ch` }}>
            {l.toks.map((t, ti) => t.role === 'space' ? <span key={ti}>{t.text}</span> : (
              <button key={ti} className={`sx-tok sx-${t.role} ${sel === `${li}:${ti}` ? 'on' : ''}`} onClick={() => setSel(s => (s === `${li}:${ti}` ? null : `${li}:${ti}`))}
                aria-pressed={sel === `${li}:${ti}`} title="What does this part mean?">{t.text}</button>
            ))}
          </div>
        ))}
      </div>
      <p className="sx-explain small" aria-live="polite">{selTok ? <Inline text={selTok.explain} /> : <span className="muted">Click any part of the statement to see what it means here.</span>}</p>

      {built.expect.length > 0 && <ul className="sx-expect small">{built.expect.map((e, i) => <li key={i}><Inline text={e} /></li>)}</ul>}

      {out && (
        <div className="sx-eval">
          <div className="exprlab-h">Evaluation, step by step <small className="muted">(the expression engine, using C&apos;s rules for gcc on x86-64 Linux)</small></div>
          {steps.length > 0 && <>
            <StepControls step={Math.min(step, steps.length - 1)} count={steps.length} onStep={setStep} />
            {cur && <p className="sx-step"><code>{cur.src}</code> → <Inline text={cur.text} />{cur.note && <> <span className="muted">({cur.note})</span></>}</p>}
          </>}
          <p className="sx-result">
            <b>Result:</b> {resultText}
            {branch && <> · the <b>{branch}</b> branch runs{parts.kind === 'condition' && !parts.p.withElse && branch === 'false' ? ' (there is none: nothing is printed by the if)' : ''}</>}
          </p>
          {out.ok && out.initNotes.length > 0 && <p className="small muted">{out.initNotes.join(' · ')}</p>}
        </div>
      )}

      <div className="sx-compare">
        <button className="ghost" onClick={() => setPinned({ statement: statementText(built), result: resultText || built.expect.join(' ') })} title="Keep this version to compare with your next change"><Pin size={14} /> Pin to compare</button>
        {pinned && <button className="ghost" onClick={() => setPinned(null)}>Clear comparison</button>}
      </div>
      {pinned && (
        <div className="sx-compare-grid" aria-label="Comparison">
          <div><div className="exprlab-h"><GitCompareArrows size={13} /> Pinned</div><pre className="sx-pre">{pinned.statement}</pre><p className="small">{pinned.result}</p></div>
          <div><div className="exprlab-h">Now</div><pre className="sx-pre">{statementText(built)}</pre><p className="small">{resultText || built.expect.join(' ')}</p></div>
        </div>
      )}

      <div className="exprlab-h">The complete program: compile and run it with gcc</div>
      <CodeEditor key={built.program} id={`syntax-explorer:${kind}`} lessonId="syntax-explorer" initialCode={built.program} track={false} showHint />
    </section>
  );
}
