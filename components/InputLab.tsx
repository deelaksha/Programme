'use client';

import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { programFor, simulate, type Call } from '@/lib/stdinSim';
import { CodeEditor } from './CodeEditor';
import { StepControls } from './StepControls';

type Preset = { label: string; input: string; calls: Call[] };
const sc = (fmt: string): Call => ({ k: 'scanf', fmt }), fg = (size: number): Call => ({ k: 'fgets', size }), gc: Call = { k: 'getchar' };

export const INPUT_PRESETS: Record<string, Preset[]> = {
  scanf: [
    { label: 'two numbers', input: '12 34\n', calls: [sc('%d %d')] },
    { label: 'letters where a number goes', input: '12 abc\n', calls: [sc('%d %d'), gc] },
    { label: '%c sees the space', input: '5 x\n', calls: [sc('%d'), sc('%c')] },
    { label: '" %c" skips it', input: '5 x\n', calls: [sc('%d'), sc(' %c')] },
    { label: 'date with dashes', input: '2024-12-23\n', calls: [sc('%d-%d-%d')] },
    { label: 'width %3s', input: 'hello\n', calls: [sc('%3s'), sc('%s')] },
    { label: 'scanset', input: 'John Smith\n', calls: [sc('%[^\n]')] },
    { label: 'end of input', input: '', calls: [sc('%d')] },
  ],
  chars: [
    { label: 'one line', input: 'Hi!\n', calls: [gc, gc, gc, gc, gc] },
    { label: 'number then getchar', input: '7\n', calls: [sc('%d'), gc] },
  ],
  fgets: [
    { label: 'fits', input: 'hello world\n', calls: [fg(32)] },
    { label: 'too long', input: 'abcdefghij\n', calls: [fg(5), fg(5), fg(5)] },
    { label: 'end of input', input: 'last line', calls: [fg(32), fg(32)] },
  ],
  mix: [
    { label: 'the leftover newline', input: '42\nAna Silva\n', calls: [sc('%d'), fg(32)] },
    { label: 'fix: "%d " skips it', input: '42\nAna Silva\n', calls: [sc('%d '), fg(32)] },
    { label: 'fix: read the rest of the line', input: '42\nAna Silva\n', calls: [sc('%d'), sc('%*[^\n]'), gc, fg(32)] },
    { label: 'fix: fgets for both', input: '42\nAna Silva\n', calls: [fg(16), fg(32)] },
  ],
};

const cellText = (c: string) => (c === '\n' ? '↵' : c === ' ' ? '␣' : c === '\t' ? '⇥' : c);
const callText = (c: Call) => (c.k === 'scanf' ? `scanf("${c.fmt.replace(/\n/g, '\\n')}", …)` : c.k === 'fgets' ? `fgets(buf, ${c.size}, stdin)` : 'getchar()');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t');

/** The stdin buffer: which characters each scanf / fgets / getchar call consumes, stores and leaves behind. */
export function InputLab({ preset = 'mix' }: { preset?: string }) {
  const presets = INPUT_PRESETS[preset] ?? INPUT_PRESETS.mix;
  const [input, setInput] = useState(presets[0].input);
  const [calls, setCalls] = useState<Call[]>(presets[0].calls);
  const [k, setK] = useState(0);
  const [verify, setVerify] = useState(false);
  const sim = useMemo(() => { try { return { r: simulate(input, calls) }; } catch (e) { return { error: (e as Error).message }; } }, [input, calls]);
  const pick = (p: Preset) => { setInput(p.input); setCalls(p.calls); setK(0); };
  const edit = (i: number, c: Call) => { setCalls(cs => cs.map((x, j) => (j === i ? c : x))); setK(0); };
  const results = 'r' in sim ? sim.r! : [];
  const at = Math.min(k, Math.max(0, results.length - 1));
  const owner = (pos: number) => results.findIndex((r, i) => i <= at && pos >= r.from && pos < r.to);
  const end = results[at]?.to ?? 0;

  return (
    <div className="viz inputlab">
      <div className="chips" role="group" aria-label="Scenarios">
        {presets.map(p => <button key={p.label} className={`chip ${p.input === input && JSON.stringify(p.calls) === JSON.stringify(calls) ? 'on' : ''}`} onClick={() => pick(p)}>{p.label}</button>)}
      </div>
      <label className="inputlab-stdin">What is typed (stdin); Enter makes a newline
        <textarea value={input} onChange={e => { setInput(e.target.value); setK(0); }} rows={2} spellCheck={false} />
      </label>
      <div className="inputlab-calls">
        <div className="exprlab-h">Calls, in order</div>
        {calls.map((c, i) => (
          <div key={i} className={`inputlab-call ${i === at ? 'on' : ''}`}>
            <span className={`ic-dot c${i % 6}`} aria-hidden />
            <select value={c.k} aria-label={`Call ${i + 1} function`} onChange={e => edit(i, e.target.value === 'scanf' ? sc('%d') : e.target.value === 'fgets' ? fg(16) : gc)}>
              <option value="scanf">scanf</option><option value="fgets">fgets</option><option value="getchar">getchar</option>
            </select>
            {c.k === 'scanf' && <input value={esc(c.fmt)} onChange={e => edit(i, sc(e.target.value.replace(/\\n/g, '\n').replace(/\\t/g, '\t')))} aria-label={`Call ${i + 1} format`} spellCheck={false} />}
            {c.k === 'fgets' && <label className="small">buffer size <input type="number" min={2} max={64} value={c.size} onChange={e => edit(i, fg(Math.max(2, Math.min(64, +e.target.value || 2))))} /></label>}
            <button className="ghost" onClick={() => { setCalls(cs => cs.filter((_, j) => j !== i)); setK(0); }} disabled={calls.length === 1} aria-label={`Remove call ${i + 1}`}><X size={14} /></button>
          </div>
        ))}
        <button className="ghost inputlab-add" onClick={() => setCalls(cs => [...cs, gc])} disabled={calls.length >= 8}><Plus size={14} /> Add a call</button>
      </div>

      {'error' in sim ? <p className="bit-warn">{sim.error}</p> : <>
        <StepControls step={at} count={results.length} onStep={setK} label="Call" />
        <div className="exprlab-h">The input buffer after call {at + 1}</div>
        <div className="ib-cells" role="list" aria-label="Characters in the input">
          {[...input].map((c, i) => {
            const o = owner(i), skippedWs = o >= 0 && results[o].skipped.includes(i);
            return <span key={i} role="listitem" className={`ib-cell ${o >= 0 ? `c${o % 6} used` : 'left'} ${skippedWs ? 'skipped' : ''} ${i === end ? 'next' : ''}`}
              title={`${JSON.stringify(c)} code ${c.charCodeAt(0)}${o >= 0 ? `, consumed by call ${o + 1}${skippedWs ? ' (skipped whitespace)' : ''}` : ', still in the input'}`}>{cellText(c)}</span>;
          })}
          <span className={`ib-cell eof ${end >= input.length ? 'next' : ''}`} title="end of input: the next read gets EOF">EOF</span>
        </div>
        <p className="small muted">Coloured: consumed by that call (pale: whitespace it skipped). Grey: still waiting in the buffer. The outlined cell is where the next read starts.</p>
        <ol className="ib-results">
          {results.slice(0, at + 1).map((r, i) => (
            <li key={i} className={i === at ? 'on' : ''}>
              <span className={`ic-dot c${i % 6}`} aria-hidden /> <code>{callText(r.call)}</code>{' '}
              {r.call.k === 'scanf' && <>returns <b>{r.ret}</b>{r.ret === -1 && ' (EOF)'}{r.stored.length > 0 && <>, stores {r.stored.map((s, j) => <code key={j} className="ib-val">{s.conv} → {JSON.stringify(s.text)}</code>)}</>}</>}
              {r.call.k === 'fgets' && (r.ret ? <>stores <code className="ib-val">{JSON.stringify(r.stored[0].text)}</code> + <code>\0</code></> : <>returns <b>NULL</b></>)}
              {r.call.k === 'getchar' && <>returns <b>{r.ret}</b>{r.ret >= 0 ? <> (<code>{JSON.stringify(String.fromCharCode(r.ret))}</code>)</> : ' (EOF)'}</>}
              {r.stop && <small className="et-note">{r.stop}</small>}
            </li>
          ))}
        </ol>
        <p className="small">Left in the input after call {at + 1}: <code>{JSON.stringify(input.slice(end))}</code>{end >= input.length && ' (nothing: the next read hits end of input)'}</p>
        <div className="exprlab-verify">
          <button className="ghost" onClick={() => setVerify(v => !v)} aria-expanded={verify}>{verify ? 'Hide' : 'Check with the real compiler'}: the same calls as a C program</button>
          {verify && <CodeEditor key={JSON.stringify([input, calls])} id="lab-input" lessonId="lab" initialCode={programFor(calls)} initialStdin={input} />}
        </div>
      </>}
    </div>
  );
}
