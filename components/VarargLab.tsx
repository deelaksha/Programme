'use client';

import { useId, useMemo, useState } from 'react';
import { callText, parseArg, run, type Arg, type Mode } from '@/lib/varargLab';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';
import st from './VarargLab.module.css';

const START: Record<Mode, { count: number; fmt: string; args: string[] }> = {
  sum: { count: 4, fmt: '', args: ['10', '20', '30', '40'] },
  max: { count: 3, fmt: '', args: ['4', '-9', '12'] },
  average: { count: 3, fmt: '', args: ['1.0', '2.5f', '4.0'] },
  printf: { count: 0, fmt: '%s scored %d (0x%x) %c%%', args: ['"Ann"', '42', '42', "'A'"] },
};
const MODES: { k: Mode; label: string; sig: string }[] = [
  { k: 'sum', label: 'sum', sig: 'int sum(int count, ...)' },
  { k: 'max', label: 'max_of', sig: 'int max_of(int count, ...)' },
  { k: 'average', label: 'average', sig: 'double average(int count, ...)' },
  { k: 'printf', label: 'mini_printf', sig: 'int mini_printf(const char *fmt, ...)' },
];

/** A conceptual model of va_start / va_arg / va_end walking the extra arguments of one call. */
export function VarargLab({ preset = 'sum' }: { preset?: string }) {
  const uid = useId();
  const first = (MODES.find(m => m.k === preset)?.k) ?? 'sum';
  const [mode, setMode] = useState<Mode>(first);
  const [count, setCount] = useState(String(START[first].count));
  const [fmt, setFmt] = useState(START[first].fmt);
  const [texts, setTexts] = useState<string[]>(START[first].args);
  const [k, setK] = useState(0);

  const pick = (m: Mode) => { setMode(m); setCount(String(START[m].count)); setFmt(START[m].fmt); setTexts(START[m].args); setK(0); };
  const parsed = texts.map(parseArg);
  const args = parsed.every(a => !('error' in a)) ? (parsed as Arg[]) : null;
  const n = /^\d{1,2}$/.test(count.trim()) ? Number(count) : null;
  const countOk = mode === 'printf' || (n !== null && n <= 12);
  const fmtOk = mode !== 'printf' || (/^[ -~]*$/.test(fmt) && fmt.length <= 60);
  const result = useMemo(() => (args && countOk && fmtOk ? run(mode, n ?? 0, fmt, args) : null), [args && JSON.stringify(args), mode, n, fmt, countOk, fmtOk]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = result ? Math.min(k, result.steps.length - 1) : 0;
  const step = result?.steps[at];
  const edit = (f: () => void) => { f(); setK(0); };
  const sig = MODES.find(m => m.k === mode)!.sig;

  return (
    <div className="viz">
      <div className="exprlab-h" id={`${uid}-m`}>Function</div>
      <span className="seg" role="group" aria-labelledby={`${uid}-m`}>
        {MODES.map(m => <button key={m.k} className={mode === m.k ? 'on' : ''} aria-pressed={mode === m.k} onClick={() => pick(m.k)}>{m.label}</button>)}
      </span>
      <pre className="al-code"><code><Highlighted code={sig + ';'} /></code></pre>

      <div className={st.row}>
        {mode === 'printf'
          ? <label>format string<input value={fmt} size={32} onChange={e => edit(() => setFmt(e.target.value))} aria-invalid={!fmtOk} /></label>
          : <label>count (named parameter)<input value={count} size={4} onChange={e => edit(() => setCount(e.target.value))} aria-invalid={!countOk} inputMode="numeric" /></label>}
        <button className="chip" onClick={() => edit(() => setTexts(t => (t.length < 8 ? [...t, mode === 'average' ? '1.5' : mode === 'printf' ? '7' : String(t.length + 1)] : t)))} disabled={texts.length >= 8}>Add an argument</button>
      </div>
      {!countOk && <p className="bit-warn">The count must be a whole number from 0 to 12.</p>}
      {!fmtOk && <p className="bit-warn">Keep the format to plain printable characters (at most 60).</p>}

      <div className="exprlab-h">The call</div>
      <pre className="al-code"><code><Highlighted code={args ? callText(mode, n ?? 0, fmt, args) + ';' : '…'} /></code></pre>

      <div className="exprlab-h">Extra arguments, as the caller passes them (after the default argument promotions)</div>
      <div className={st.args} role="list" aria-label="extra arguments">
        {texts.map((t, i) => {
          const a = parsed[i];
          const cur = step && step.at === i, used = step && i < step.used && !cur, bad = cur && !!step?.ub;
          return <div key={i} role="listitem" className={`${st.arg} ${cur ? st.cur : ''} ${used ? st.used : ''} ${bad ? st.bad : ''}`} aria-current={cur ? 'true' : undefined}>
            <button className={st.x} onClick={() => edit(() => setTexts(ts => ts.filter((_, j) => j !== i)))} aria-label={`Remove argument ${i + 1}`}>remove</button>
            <input value={t} onChange={e => edit(() => setTexts(ts => ts.map((x, j) => (j === i ? e.target.value : x))))} aria-label={`argument ${i + 1}`} aria-invalid={'error' in a} spellCheck={false} />
            {'error' in a ? <small role="alert">{a.error}</small>
              : <small>{a.written === 'string' ? 'string literal' : a.written} → passed as <b>{a.passed}</b>{a.written === 'char' || a.written === 'short' ? ' (promoted)' : a.written === 'float' ? ' (promoted)' : ''}</small>}
            <small>{cur ? '◀ va_arg reads this one' : used ? 'already read' : step && i >= step.used ? 'not read yet' : ''}</small>
          </div>;
        })}
        {!texts.length && <p className="small muted">No extra arguments.</p>}
      </div>

      {result && step && <>
        <StepControls step={at} count={result.steps.length} onStep={setK} />
        <div aria-live="polite">
          <pre className="al-code"><code><Highlighted code={step.line} /></code></pre>
          <dl className={st.state}>
            <dt>Named parameter</dt><dd>{mode === 'printf' ? `fmt = "${fmt}"` : `count = ${n}`}</dd>
            {mode === 'printf' && <><dt>Format position</dt><dd className={st.fmt}>
              <span className={st.done}>{fmt.slice(0, step.fmtPos ?? 0)}</span>
              <span className={st.here}>{fmt.slice(step.fmtPos ?? 0, (step.fmtPos ?? 0) + 1) || ' '}</span>
              {fmt.slice((step.fmtPos ?? 0) + 1)}</dd></>}
            {step.requested && <><dt>va_arg asks for</dt><dd>{step.requested}</dd></>}
            {step.got !== undefined && <><dt>Value fetched</dt><dd>{step.got}</dd></>}
            <dt>State</dt><dd>{step.state}</dd>
            {mode === 'printf' && <><dt>Output so far</dt><dd>{step.out ? step.out : '(nothing)'}</dd></>}
            <dt>Remaining</dt><dd>{Math.max(0, texts.length - step.used)} argument{texts.length - step.used === 1 ? '' : 's'} not read</dd>
          </dl>
          {step.ub ? <p className="bit-warn" role="alert"><b>Undefined behaviour:</b> <Inline text={step.ub} /></p>
            : <p className="small"><Inline text={step.text} /></p>}
          {at === result.steps.length - 1 && !result.ub && <p className="small"><b>Return value:</b> <code>{result.ret}</code>{mode === 'printf' && <> · <b>Printed:</b> <code>{result.output}</code></>}</p>}
        </div>
      </>}
      <p className="small muted"><Inline text="A conceptual model: the extra arguments are shown as an ordered list that `va_arg` walks from left to right. Where they really are (registers, the stack) depends on the platform's calling convention, and C does not let a program see it. The callee never learns how many arguments were passed or their types: it relies on `count` or the format string." /></p>
    </div>
  );
}
