'use client';

import { useId, useState } from 'react';
import { escape, formatted, run, showChar, unescape, type Op } from '@/lib/stringLab';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

type Preset = { label: string; n: number; init: string | null; stdin: string; ops: Op[] };

const PRESETS: Record<string, Preset> = {
  literal: { label: 'initialise from a literal', n: 8, init: 'hi', stdin: '', ops: [{ k: 'strlen' }] },
  copy: { label: 'strcpy', n: 8, init: null, stdin: '', ops: [{ k: 'strcpy', src: 'cat' }, { k: 'strlen' }] },
  concat: { label: 'strcat / strncat', n: 12, init: 'snow', stdin: '', ops: [{ k: 'strcat', src: 'ball' }, { k: 'strncat', src: '!!!', n: 2 }, { k: 'strlen' }] },
  overflow: { label: 'overflow', n: 8, init: '', stdin: '', ops: [{ k: 'strcpy', src: 'hello' }, { k: 'strcat', src: ' world' }] },
  'strncpy-no-nul': { label: "strncpy without '\\0'", n: 6, init: '', stdin: '', ops: [{ k: 'strncpy', src: 'abcdefgh', n: 6 }, { k: 'loop', from: 5, to: 6, ch: 0, plusI: false }, { k: 'strlen' }] },
  fgets: { label: 'fgets', n: 8, init: '', stdin: 'hello world\nok\n', ops: [{ k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }] },
  compare: { label: 'strcmp', n: 8, init: 'apple', stdin: '', ops: [{ k: 'strcmp', s2: 'apply' }, { k: 'strcmp', s2: 'app' }, { k: 'strcmp', s2: 'apple' }] },
};

const KINDS: Op['k'][] = ['strcpy', 'strncpy', 'strcat', 'strncat', 'strlen', 'strcmp', 'snprintf', 'fgets', 'loop'];
const KIND_LABEL: Record<Op['k'], string> = { strcpy: 'strcpy', strncpy: 'strncpy', strcat: 'strcat', strncat: 'strncat', strlen: 'strlen', strcmp: 'strcmp', snprintf: 'snprintf', fgets: 'fgets', loop: 'loop: buf[i] = c' };

/** Decodes the escapes the learner typed in an op's strings; null if one is not a valid literal. */
function decode(op: Op): Op | null {
  if ('src' in op) { const src = unescape(op.src); return src === null ? null : { ...op, src }; }
  if (op.k === 'strcmp') { const s2 = unescape(op.s2); return s2 === null ? null : { ...op, s2 }; }
  if (op.k === 'snprintf') {
    if (op.fmt === '%d') return formatted('%d', op.arg) === null ? null : op;
    const arg = unescape(op.arg); return arg === null ? null : { ...op, arg };
  }
  return op;
}

/** A char buffer and the string functions that fill and read it, one step at a time. */
export function StringLab({ preset = 'literal' }: { preset?: string }) {
  const p0 = PRESETS[preset] ?? PRESETS.literal;
  const [n, setN] = useState(p0.n);
  const [initText, setInitText] = useState(p0.init ?? '');
  const [noInit, setNoInit] = useState(p0.init === null);
  const [stdin, setStdin] = useState(p0.stdin);
  const [ops, setOps] = useState<Op[]>(p0.ops);
  const [k, setK] = useState(p0.ops.length);
  const [kind, setKind] = useState<Op['k']>('strcpy');
  const [f, setF] = useState({ text: 'hello', num: 8, num2: 0, fmt: '%s' as '%s' | '%d', ch: 'x', plusI: false });
  const uid = useId();

  const init = noInit ? null : unescape(initText);
  const result = run({ n, init: noInit ? null : init ?? '', stdin }, ops);
  const steps = result.steps;
  const at = Math.min(k, steps.length - 1);
  const s = steps[at];
  const prev = at > 0 ? steps[at - 1] : null;

  const load = (p: Preset) => { setN(p.n); setInitText(p.init ?? ''); setNoInit(p.init === null); setStdin(p.stdin); setOps(p.ops); setK(p.ops.length); };
  const chCode = (() => { const d = unescape(f.ch); return d !== null && d.length === 1 ? d.charCodeAt(0) : null; })();
  const draft: Op = kind === 'strcpy' || kind === 'strcat' ? { k: kind, src: f.text }
    : kind === 'strncpy' || kind === 'strncat' ? { k: kind, src: f.text, n: f.num }
      : kind === 'strlen' ? { k: 'strlen' } : kind === 'strcmp' ? { k: 'strcmp', s2: f.text }
        : kind === 'snprintf' ? { k: 'snprintf', size: f.num, fmt: f.fmt, arg: f.text }
          : kind === 'fgets' ? { k: 'fgets', size: Math.max(1, f.num) }
            : { k: 'loop', from: f.num2, to: f.num, ch: chCode ?? 0, plusI: f.plusI };
  const ready = kind === 'loop' && chCode === null ? null : decode(draft);
  const draftOk = ready !== null;
  const apply = () => { if (!ready) return; const next = [...ops.slice(0, Math.max(0, at)), ready]; setOps(next); setK(next.length); };
  const undo = () => { const next = ops.slice(0, -1); setOps(next); setK(next.length); };
  const usesText = kind !== 'strlen' && kind !== 'fgets' && kind !== 'loop';
  const usesNum = kind !== 'strlen' && kind !== 'strcpy' && kind !== 'strcat' && kind !== 'strcmp';
  const numLabel = kind === 'loop' ? 'to (i <)' : kind === 'strncpy' || kind === 'strncat' ? 'n' : 'size';

  // the cells to draw: buf[0..N-1], plus ghosts past the end when a step stops there
  const reach = s.flag ? (s.flag.kind === 'overflow' ? s.flag.need : s.flag.kind === 'read-past' ? n + 1 : 0) : 0;
  const ghosts = Math.max(0, Math.min(reach, n + 4) - n);
  const written = new Set(s.written), scanned = new Set(s.scanned);
  const live = s.flag ? 'Stopped: undefined behaviour' : s.ret !== undefined ? `returns ${s.ret}` : '';

  return (
    <div className="viz stringlab">
      <div className="chips" role="group" aria-label="Examples">
        {Object.entries(PRESETS).map(([key, p]) => <button key={key} className="chip" onClick={() => load(p)}><code>{p.label}</code></button>)}
      </div>

      <div className="sl-setup">
        <label className="sl-n">Size N <input type="range" min={1} max={24} value={n} onChange={e => setN(+e.target.value)} aria-label="buffer size N" /> <code>char buf[{n}]</code></label>
        <label>Initial literal <input value={initText} disabled={noInit} onChange={e => setInitText(e.target.value)} spellCheck={false} aria-invalid={!noInit && init === null} aria-describedby={`${uid}-esc`} /></label>
        <label className="sl-check"><input type="checkbox" checked={noInit} onChange={e => setNoInit(e.target.checked)} /> no initialiser</label>
        <label className="sl-stdin">Typed input (stdin, for fgets) <textarea rows={2} value={stdin} onChange={e => setStdin(e.target.value)} spellCheck={false} /></label>
      </div>
      <p id={`${uid}-esc`} className="small muted">String fields accept the escapes <code>\n</code> <code>\t</code> <code>\0</code> <code>\\</code> <code>\&quot;</code>. In the typed input, a line break is the Enter key (<code>\n</code>).{!noInit && init === null && <b className="sl-bad"> The initial literal is not valid.</b>}</p>

      <div className="sl-builder" role="group" aria-label="Add an operation">
        <label>Operation <select value={kind} onChange={e => { const v = e.target.value as Op['k']; setKind(v); setF(o => ({ ...o, num: v === 'loop' ? n : v === 'strncpy' || v === 'strncat' ? 3 : n, num2: 0 })); }}>
          {KINDS.map(x => <option key={x} value={x}>{KIND_LABEL[x]}</option>)}</select></label>
        {kind === 'loop' && <label>from i = <input type="number" min={0} max={30} value={f.num2} onChange={e => setF({ ...f, num2: Math.max(0, Math.min(30, +e.target.value)) })} /></label>}
        {usesNum && <label>{numLabel} <input type="number" min={kind === 'fgets' ? 1 : 0} max={40} value={f.num} onChange={e => setF({ ...f, num: Math.max(0, Math.min(40, +e.target.value)) })} /></label>}
        {kind === 'snprintf' && <label>format <select value={f.fmt} onChange={e => setF({ ...f, fmt: e.target.value as '%s' | '%d', text: e.target.value === '%d' ? '12345' : 'hello' })}><option value="%s">&quot;%s&quot;</option><option value="%d">&quot;%d&quot;</option></select></label>}
        {usesText && <label>{kind === 'strcmp' ? 'compare with' : kind === 'snprintf' ? (f.fmt === '%d' ? 'int value' : 'string') : 'source'} <input value={f.text} onChange={e => setF({ ...f, text: e.target.value })} spellCheck={false} aria-invalid={!draftOk} /></label>}
        {kind === 'loop' && <><label>c = <input className="sl-ch" value={f.ch} onChange={e => setF({ ...f, ch: e.target.value })} spellCheck={false} aria-invalid={chCode === null} maxLength={2} /></label>
          <label className="sl-check"><input type="checkbox" checked={f.plusI} onChange={e => setF({ ...f, plusI: e.target.checked })} /> write c + i</label></>}
        <button className="trace-next" onClick={apply} disabled={!draftOk || result.stopped && at >= steps.length - 1}>Apply</button>
        <button className="ghost-dark" onClick={undo} disabled={ops.length === 0}>Undo last</button>
        <button className="ghost-dark" onClick={() => { setOps([]); setK(0); }} disabled={ops.length === 0}>Clear</button>
      </div>
      {result.stopped && <p className="small muted">The program stopped at undefined behaviour: undo or change that step to continue.</p>}
      {at < steps.length - 1 && <p className="small muted">You are viewing an earlier step: Apply replaces the steps after it.</p>}

      <div className="exprlab-row sl-row">
        <div>
          <div className="exprlab-h">Program</div>
          <ol className="sl-prog" aria-label="Program lines">
            {steps.map((st, i) => <li key={i} className={`${i === at ? 'on' : ''} ${st.flag ? 'stop' : ''}`} aria-current={i === at ? 'step' : undefined}>
              <button className="sl-line" onClick={() => setK(i)}><code>{st.code}</code>{st.flag && <span className="sl-tag"> stops here</span>}</button>
            </li>)}
          </ol>
          <StepControls step={at} count={steps.length} onStep={setK} />
        </div>
        <div>
          <div className="exprlab-h">buf, byte by byte {prev && !s.flag ? <span className="muted">(after this step)</span> : null}</div>
          <div className="sl-cells-wrap">
            <div className="ct-cells sl-cells" role="list" aria-label={`buf: ${n} bytes`}>
              {s.bytes.map((b, i) => {
                const w = written.has(i), sc = scanned.has(i), cmp = s.at === i;
                return <span key={i} role="listitem" className={`ct-cell sl-cell ${b === 0 ? 'nul' : ''} ${b === null ? 'unk' : ''} ${w ? 'changed' : ''} ${sc ? 'scan' : ''} ${cmp ? 'cmp' : ''}`}
                  aria-label={`buf[${i}] = ${b === null ? 'indeterminate' : b === 0 ? "'\\0' (0)" : `${showChar(b)} (${b})`}${w ? ', written' : ''}${sc ? ', read' : ''}${cmp ? ', comparison stops here' : ''}`}>
                  <small>[{i}]</small><b>{showChar(b)}</b><small>{b === null ? '?' : b}</small>
                  <i className="sl-mark" aria-hidden>{cmp ? (s.retNum === 0 ? '=' : '≠') : w ? 'w' : sc ? 'r' : ''}</i>
                </span>;
              })}
              {Array.from({ length: ghosts }, (_, g) => <span key={`g${g}`} role="listitem" className="ct-cell sl-cell sl-past" aria-label={`buf[${n + g}]: past the end, not part of the array`}>
                <small>[{n + g}]</small><b>✕</b><small>past end</small></span>)}
            </div>
          </div>
          <p className="small muted sl-legend"><b>w</b> written this step · <b>r</b> read this step · <b>≠</b>/<b>=</b> where strcmp stopped · <b>\0</b> terminator · <b>?</b> indeterminate (never set) · <b>✕</b> outside the array</p>

          {ops.some(o => o.k === 'fgets') && <p className="small mono">stdin still unread: <b>&quot;{escape(stdin.slice(s.stdinPos))}&quot;</b>{s.stdinPos >= stdin.length ? ' (end of file)' : ''}</p>}
          <div aria-live="polite" aria-atomic="true">
            <span className="sr-only">{live}</span>
            {s.flag ? <div className="bit-warn" role="alert">
              <p><b>{s.flag.kind === 'too-long' ? 'Not allowed: the initialiser is too long.' : 'Undefined behaviour: the lab stops before this step.'}</b></p>
              <p><Inline text={s.flag.msg} /></p>
              {s.flag.kind === 'overflow' && <p className="small"><Inline text={`Needed: ${s.flag.need} bytes. Available: \`sizeof buf\` = ${n}.`} /></p>}
            </div> : <>
              <p><Inline text={s.text} /></p>
              {s.ret !== undefined && <p className="mono sl-ret">returns <b>{s.ret}</b></p>}
              {s.note && <p className="sl-note"><Inline text={s.note} /></p>}
            </>}
          </div>
        </div>
      </div>
      <p className="small muted">Model of C17 with glibc on x86-64 Linux, checked against real gcc runs. Overflows are not simulated: real memory past the array would be corrupted in ways C does not define.</p>
    </div>
  );
}
