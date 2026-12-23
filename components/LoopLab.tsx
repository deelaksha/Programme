'use client';

import { useMemo, useState } from 'react';
import { show } from '@/lib/cexpr';
import { loopProgram, runLoop, LOOP_CAP, type Eval, type LoopConfig, type LoopKind, type Var } from '@/lib/loopLab';
import { CodeEditor } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

type Preset = LoopConfig & { label: string; note: string };
const P = (label: string, kind: LoopKind, decls: string, cond: string, update: string, body: string, note: string, breakIf = '', continueIf = ''): Preset =>
  ({ label, kind, decls, cond, update, body, note, breakIf, continueIf });

export const LOOP_PRESETS: Record<string, Preset> = {
  count: P('count 0..4', 'for', 'int i = 0;', 'i < 5', 'i++', '', 'The classic counting loop: `i` takes the values 0, 1, 2, 3, 4; the sixth check `5 < 5` is false.'),
  sum: P('sum 1..10', 'for', 'int i = 1, sum = 0;', 'i <= 10', 'i++', 'sum += i', 'An accumulator: `sum` collects every value of `i`; it ends at 55.'),
  step2: P('step by 2', 'for', 'int i = 0;', 'i < 10', 'i += 2', '', 'The update can be any expression: `i += 2` visits only the even numbers.'),
  countdown: P('countdown', 'for', 'int i = 5;', 'i > 0', 'i--', '', 'Counting down: the loop ends when `i` reaches 0.'),
  'off-by-one': P('off by one (<=)', 'for', 'int i = 0, n = 0;', 'i <= 5', 'i++', 'n++', 'With `<=` the body runs 6 times (0 to 5), not 5. Change the condition to `i < 5` and compare the count.'),
  'do-while-once': P('do-while runs once', 'do-while', 'int i = 10;', 'i < 5', 'i++', '', 'The condition is false from the start, but a do-while tests it only after the body: the body runs once. Switch to while and it runs 0 times.'),
  never: P('never ends', 'for', 'int i = 0;', 'i != 5', 'i += 2', '', '`i` goes 0, 2, 4, 6 … and jumps over 5, so `i != 5` is never false. Use `i < 5` instead of `!=`.'),
  break: P('break', 'for', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', '`break` leaves the loop at once: the body and the update do not run again.', 'i == 5'),
  continue: P('continue', 'for', 'int i = 0, sum = 0;', 'i < 10', 'i++', 'sum += i', '`continue` skips the rest of the body; in a for loop the update still runs. Try the same in a while loop: `i++` is skipped too and the loop never ends.', '', 'i % 2 == 0'),
  'unsigned-wrap': P('unsigned countdown', 'for', 'unsigned i = 3;', 'i >= 0', 'i--', '', 'An unsigned value is never negative, so `i >= 0` is always true. After 0, `i--` wraps to 4294967295 and the countdown starts again.'),
};

const fmtVars = (vs: Var[], prev?: Var[]) => vs.map((v, i) => {
  const t = v.v ? show(v.v).text : '?';
  const changed = prev && (prev[i]?.v ? show(prev[i].v!).text : '?') !== t;
  return <span key={v.name} className="ll-var">{changed ? <b>{v.name} = {t}*</b> : <>{v.name} = {t}</>}</span>;
});
const PHASE: Record<Eval['phase'], string> = { cond: 'condition', break: 'break test', continue: 'continue test', body: 'body', update: 'update' };

/** The loop lab: build a for / while / do-while loop, run it, and step through every check and every iteration. */
export function LoopLab({ preset = 'count' }: { preset?: string }) {
  const first = LOOP_PRESETS[preset] ?? LOOP_PRESETS.count;
  const [c, setC] = useState<LoopConfig>(first);
  const [note, setNote] = useState(first.note);
  const [k, setK] = useState(0);
  const [verify, setVerify] = useState(false);
  const r = useMemo(() => runLoop(c), [c]);
  const set = (patch: Partial<LoopConfig>) => { setC(x => ({ ...x, ...patch })); setNote(''); setK(0); };
  const pick = (p: Preset) => { setC(p); setNote(p.note); setK(0); };

  // every evaluated expression is one step
  const steps = useMemo(() => r.passes.flatMap((p, pi) => p.evals.map((e, ei) => ({ pi, ei, e }))), [r]);
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const cur = steps[at];
  const codeLines = r.code.split('\n');
  const lineOf = (e?: Eval) => {
    if (!e) return -1;
    const find = (pred: (l: string) => boolean) => codeLines.findIndex(pred);
    if (e.phase === 'cond' || (e.phase === 'update' && c.kind === 'for')) return find(l => /^(for|while) \(|^\} while/.test(l));
    if (e.phase === 'break' || e.phase === 'continue') return find(l => l.trim() === `if (${e.src})`);
    for (let i = codeLines.length - 1; i >= 0; i--) if (codeLines[i].trim() === `${e.src};`) return i;
    return -1;
  };
  const curLine = lineOf(cur?.e);
  const lastStep = at === steps.length - 1;
  const condChecks = r.passes.reduce((n, p) => n + (p.cond === undefined ? 0 : 1), 0);
  const status = r.stop === 'cond' || r.stop === 'break' ? ['good', r.stop === 'break' ? 'ended by break' : 'ended: condition false']
    : r.stop === 'cap' ? ['warn', `stopped at ${LOOP_CAP} iterations`] : r.stop === 'ub' ? ['bad', 'undefined behaviour'] : ['bad', 'error'];
  const shown = r.passes.slice(0, (cur?.pi ?? -1) + 1);

  return (
    <div className="viz looplab">
      <div className="chips" role="group" aria-label="Example loops">
        {Object.entries(LOOP_PRESETS).map(([id, p]) => (
          <button key={id} className={`chip ${p.kind === c.kind && p.decls === c.decls && p.cond === c.cond && p.update === c.update && p.body === c.body && p.breakIf === c.breakIf && p.continueIf === c.continueIf ? 'on' : ''}`}
            onClick={() => pick(p)}>{p.label}</button>
        ))}
      </div>
      <div className="chips ll-kind" role="group" aria-label="Loop kind">
        {(['for', 'while', 'do-while'] as LoopKind[]).map(kind => (
          <button key={kind} className={`chip ${c.kind === kind ? 'on' : ''}`} aria-pressed={c.kind === kind} onClick={() => set({ kind })}><code>{kind}</code></button>
        ))}
      </div>
      <div className="exprlab-in ll-in">
        <label>Declarations <input value={c.decls} onChange={e => set({ decls: e.target.value })} spellCheck={false} placeholder="int i = 0, sum = 0;" /></label>
        <label>Condition <input value={c.cond} onChange={e => set({ cond: e.target.value })} spellCheck={false} placeholder="i < 5" /></label>
        <label>Update <input value={c.update} onChange={e => set({ update: e.target.value })} spellCheck={false} placeholder="i++" /></label>
        <label>Body (optional) <input value={c.body} onChange={e => set({ body: e.target.value })} spellCheck={false} placeholder="sum += i" /></label>
        <label><span><code>break</code> if (optional)</span> <input value={c.breakIf ?? ''} onChange={e => set({ breakIf: e.target.value })} spellCheck={false} placeholder="i == 5" /></label>
        <label><span><code>continue</code> if (optional)</span> <input value={c.continueIf ?? ''} onChange={e => set({ continueIf: e.target.value })} spellCheck={false} placeholder="i % 2 == 0" /></label>
      </div>
      <p className="small muted">Every condition, test, body and update is evaluated as C by the course&apos;s expression engine (gcc on x86-64 Linux: int 32 bits, plain char signed). The lab stops after {LOOP_CAP} iterations.</p>
      {note && <p className="small"><Inline text={note} /></p>}

      <div aria-live="polite" className="ll-status">
        <p><span className={`badge ${status[0]}`}>{status[1]}</span> <Inline text={r.message} /></p>
        {r.passes.length > 0 && <p className="small">The block ran <b>{r.iterations}</b> time{r.iterations === 1 ? '' : 's'}{c.body.trim() && <>; the body <code>{c.body.trim().replace(/;$/, '')}</code> ran <b>{r.bodyRuns}</b> time{r.bodyRuns === 1 ? '' : 's'}</>}; the condition was checked <b>{condChecks}</b> time{condChecks === 1 ? '' : 's'}.
          {r.vars.length > 0 && <> Final values: <span className="mono">{fmtVars(r.vars)}</span></>}</p>}
        {r.notes.length > 0 && <ul className="small ll-notes">{r.notes.slice(0, 4).map(n => <li key={n}><Inline text={n} /></li>)}</ul>}
      </div>

      <div className="exprlab-row">
        <div>
          <div className="exprlab-h">The C code</div>
          <pre className="ll-code" aria-label="The loop as C code">{codeLines.map((l, i) => (
            <span key={i} className={`ll-line ${i === curLine ? 'on' : ''}`} aria-current={i === curLine ? 'step' : undefined}>
              <span className="ll-mark" aria-hidden="true">{i === curLine ? '▶' : ' '}</span>{l}{'\n'}
            </span>))}</pre>
          {cur && <>
            <div className="exprlab-h">Step by step</div>
            <StepControls step={at} count={steps.length} onStep={setK} label="Step" />
            <p className="ll-now" aria-live="polite">
              {r.passes[cur.pi].n > 0 ? `Iteration ${r.passes[cur.pi].n}` : 'Final check'}, {PHASE[cur.e.phase]}: <code>{cur.e.src}</code> → <b>{show(cur.e.value).text}</b>
              {(cur.e.phase === 'cond' || cur.e.phase === 'break' || cur.e.phase === 'continue') && <> ({cur.e.truth ? 'true' : 'false'})</>}
              {cur.e.stores.length > 0 && <span className="small"> — {cur.e.stores.join('; ')}</span>}
            </p>
            {lastStep && <p className={r.stop === 'cap' || r.stop === 'ub' ? 'bit-warn' : 'small'}><Inline text={r.message} /></p>}
          </>}
        </div>
        <div>
          <div className="exprlab-h">Iterations</div>
          <div className="ll-table">
            <table className="et-vars">
              <thead><tr><th>#</th><th>Before</th><th>Condition</th><th>Body effect</th><th>After</th></tr></thead>
              <tbody>
                {shown.map((p, i) => {
                  const condE = p.evals.find(e => e.phase === 'cond');
                  const effects = p.evals.filter(e => e.phase !== 'cond');
                  const isCur = i === shown.length - 1;
                  return (
                    <tr key={i} className={`${isCur ? 'changed' : ''} ${p.exit === 'cond' ? 'll-end' : ''}`}>
                      <td>{p.n > 0 ? p.n : '—'}</td>
                      <td className="mono">{fmtVars(p.before)}</td>
                      <td className="mono">{condE ? <>{condE.src} → {show(condE.value).text} <b>{condE.truth ? 'true' : 'false: loop ends'}</b></> : c.kind === 'do-while' ? 'not tested yet' : '—'}</td>
                      <td className="mono">{effects.length === 0 ? (p.exit === 'cap' ? `stopped: ${LOOP_CAP} iterations` : '—') : effects.map((e, j) => (
                        <div key={j}>{e.phase === 'break' || e.phase === 'continue'
                          ? <>{e.phase} if ({e.src}): {e.truth ? <b>{e.phase === 'break' ? 'break' : 'continue: rest of the body skipped'}</b> : 'no'}</>
                          : <>{e.src}{e.stores.length ? '' : ` → ${show(e.value).text}`}</>}</div>))}</td>
                      <td className="mono">{fmtVars(p.after, p.before)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="small muted">* marks a value that changed in that row. In a do-while loop the condition is tested after the body, so it appears in the same row as the body.</p>
        </div>
      </div>
      {r.initial.length > 0 && <div className="exprlab-verify">
        <button className="ghost" onClick={() => setVerify(v => !v)} aria-expanded={verify}>{verify ? 'Hide' : 'Check with the real compiler'}: the same loop as a C program</button>
        {verify && <CodeEditor key={JSON.stringify(c)} id="lab-loop" lessonId="lab" initialCode={loopProgram(c, r.initial)} />}
      </div>}
    </div>
  );
}
