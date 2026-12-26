'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, SquareChevronRight, CircleCheck, Eye, EyeOff, Lightbulb, CircleX, Clock, Copy, Download, Eraser, FileCode2, Info, Keyboard, Maximize2, Minimize2, Play, RefreshCw, RotateCcw, Square, SquareTerminal, TriangleAlert } from 'lucide-react';
import { highlightC } from '@/lib/highlight';
import { slug } from '@/lib/slug';
import { EXPECTED_ENV } from '@/lib/expected';
import { progress } from '@/lib/progress';
import { seriousWarnings } from '@/lib/exerciseCheck';
import type { RunnerInfo, RunResult as ApiResult } from '@/lib/runner/types';

type RunResult = Exclude<ApiResult, { stage: 'error' }> | { stage: 'error'; message: string; cancelled?: boolean; retry?: boolean };

/** Client-side limit; the server stops programs much earlier (10 s locally, 20 s on Compiler Explorer). */
const CLIENT_TIMEOUT_MS = 70_000;

/** Who runs the code: fetched once per page load and shared by every editor. */
let runnerInfo: Promise<RunnerInfo | null> | null = null;
function getRunnerInfo() {
  runnerInfo ??= fetch('/api/run', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  return runnerInfo;
}
function useRunnerInfo() {
  const [info, setInfo] = useState<RunnerInfo | null>(null);
  useEffect(() => { let live = true; getRunnerInfo().then(i => live && setInfo(i)); return () => { live = false; }; }, []);
  return info;
}

type Diag = { line: number; col: number; kind: 'error' | 'warning' | 'note'; msg: string };

function parseDiagnostics(text: string): Diag[] {
  const out: Diag[] = [];
  for (const l of text.split('\n')) {
    const m = /^main\.c:(\d+):(\d+): (error|warning|note): (.*)$/.exec(l);
    if (m) out.push({ line: +m[1], col: +m[2], kind: m[3] as Diag['kind'], msg: m[4] });
  }
  return out;
}

export function Highlighted({ code }: { code: string }) {
  const toks = useMemo(() => highlightC(code), [code]);
  return <>{toks.map((t, i) => (t.cls ? <span key={i} className={t.cls}>{t.text}</span> : t.text))}</>;
}

export function CodeBlock({ code, caption }: { code: string; caption?: string }) {
  return (
    <figure className="codeblock">
      {caption && <figcaption>{caption}</figcaption>}
      <pre tabIndex={0} aria-label={caption ?? 'Code'}><Highlighted code={code} /></pre>
    </figure>
  );
}

function hash(text: string) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const COLLAPSE_AT = 18; // editors longer than this start collapsed
const COLLAPSED_LINES = 12;

/** What a run of an example is supposed to end with (from lib/expected.ts EXPECTED_META). */
export type ExpectedOutcome = { status?: number; signal?: string; timeout?: boolean; varies?: boolean };

/** Did this run end the way the example is meant to? Exit 0 normally; some examples exit non-zero or crash on purpose. */
export function endedAsIntended(r: RunResult, want: ExpectedOutcome = {}) {
  if (r.stage !== 'run') return false;
  if (r.timedOut) return !!want.timeout;
  if (want.signal) return r.signal === want.signal;
  return !r.signal && r.exitCode === (want.status ?? 0);
}

export function CodeEditor({ id, lessonId, initialCode, initialStdin, initialArgs, expected, outcome, showHint, track = true, onChange, onResult, sanitize, extra }: {
  /** extra request fields, e.g. the file workspace's data files */
  extra?: Record<string, unknown>;
  /** the playground: follows edits, records runs, and can compile with sanitizers */
  onChange?: (s: { code: string; stdin: string; args: string }) => void;
  onResult?: (r: RunResult, ran: { code: string; stdin: string; args: string }) => void;
  sanitize?: boolean;
  id: string; lessonId: string; initialCode: string; initialStdin?: string; initialArgs?: string; expected?: string; outcome?: ExpectedOutcome; showHint?: boolean;
  /** false: runs are never recorded as progress (a reference solution, the playground). */
  track?: boolean;
}) {
  // Saved edits are tied to the original code, so changing an example's code never loads stale edits into it.
  const storeKey = `clearn:code:${id}:${hash(initialCode)}`;
  const [code, setCode] = useState(initialCode);
  const [stdin, setStdin] = useState(initialStdin ?? '');
  const [showStdin, setShowStdin] = useState(initialStdin !== undefined);
  const [args, setArgs] = useState(initialArgs ?? '');
  const [showArgs, setShowArgs] = useState(initialArgs !== undefined);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showExpected, setShowExpected] = useState(false);
  const [full, setFull] = useState(false);
  // The inputs of the run that produced `result`, to flag output as out of date after an edit.
  const [ranWith, setRanWith] = useState<{ code: string; stdin: string; args: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const tabLeaves = useRef(false);
  const info = useRunnerInfo();

  useEffect(() => () => abortRef.current?.abort('unmount'), []);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('editor-open');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('editor-open'); };
  }, [full]);

  // While a saved draft is being restored, the editor still shows the original code: that must not be taken as
  // "edits undone" and delete the draft (it was, whenever the editor unmounted right after mounting).
  const restoring = useRef(false);
  useEffect(() => {
    const saved = localStorage.getItem(storeKey);
    restoring.current = saved !== null && saved !== initialCode;
    if (restoring.current) setCode(saved!);
  }, [storeKey, initialCode]);

  useEffect(() => {
    if (restoring.current) { if (code === initialCode) return; restoring.current = false; }
    if (code === initialCode) localStorage.removeItem(storeKey);
    else localStorage.setItem(storeKey, code);
  }, [code, initialCode, storeKey]);

  useEffect(() => { onChange?.({ code, stdin, args }); }, [code, stdin, args, onChange]);

  const lines = code.split('\n').length;
  const edited = code !== initialCode;
  // Reset covers everything the learner can change: code, keyboard input and arguments.
  const changed = edited || stdin !== (initialStdin ?? '') || args !== (initialArgs ?? '');
  const stale = !!ranWith && (ranWith.code !== code || ranWith.stdin !== stdin || ranWith.args !== args);
  const collapsed = !expanded && lines > COLLAPSE_AT;

  const diags = useMemo(() => {
    if (!result || result.stage === 'error') return [];
    return parseDiagnostics(result.stage === 'compile' ? result.diagnostics : result.warnings);
  }, [result]);
  const lineMarks = useMemo(() => {
    const m = new Map<number, Diag['kind']>();
    for (const d of diags) if (d.kind !== 'note' && m.get(d.line) !== 'error') m.set(d.line, d.kind);
    return m;
  }, [diags]);

  async function run() {
    if (running) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const snapshot = { code, stdin, args };
    setRunning(true);
    const timer = setTimeout(() => ctrl.abort('timeout'), CLIENT_TIMEOUT_MS);
    let next: RunResult;
    try {
      const res = await fetch('/api/run', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, stdin, args, ...(sanitize ? { sanitize } : {}), ...extra }), signal: ctrl.signal,
      });
      let data: RunResult | null = null;
      try { data = await res.json(); } catch { /* not JSON */ }
      next = data && (data.stage === 'run' || data.stage === 'compile' || data.stage === 'error')
        ? (data.stage === 'error' ? { ...data, retry: true } : data)
        : { stage: 'error', message: `The code runner answered with HTTP ${res.status}. Please try again.`, retry: true };
    } catch {
      const why = ctrl.signal.reason;
      next = why === 'cancel' ? { stage: 'error', message: 'Run cancelled.', cancelled: true }
        : why === 'timeout' ? { stage: 'error', message: `No answer from the code runner after ${CLIENT_TIMEOUT_MS / 1000} seconds.`, retry: true }
        : { stage: 'error', message: 'Could not reach the code runner. Check your internet connection and try again.', retry: true };
    } finally {
      clearTimeout(timer);
    }
    if (abortRef.current !== ctrl || ctrl.signal.reason === 'unmount') return; // superseded or the editor is gone
    abortRef.current = null;
    setResult(next);
    setRanWith(snapshot);
    onResult?.(next, snapshot);
    setRunning(false);
    // Practice counts only when the run ends the way this example is meant to (usually exit 0; some exit
    // non-zero or crash on purpose). Compile errors, unexpected crashes, timeouts and service errors never count.
    // It must also be this example's program: with the original input and arguments, the output has to be the
    // recorded one (unless the output legitimately varies between runs). An unrelated program that just returns 0
    // does not count; edits that keep the behaviour do.
    // A serious warning (a missing header, a wrong printf argument, ...) means the program is wrong even when its
    // output happens to match, so such a run never counts. No example in the course warns this way as written.
    // A changed program (code, input or arguments) that compiles cleanly and ends normally is an experiment: it
    // counts as practising the example, whatever it prints, because changing the example is the point.
    if (!track || next.stage !== 'run' || seriousWarnings(next.warnings).length) return;
    const sameInput = snapshot.stdin === (initialStdin ?? '') && snapshot.args === (initialArgs ?? '');
    const sameCode = snapshot.code === initialCode;
    const sameOutput = expected === undefined || outcome?.varies || next.stdout === expected;
    if (sameCode && sameInput) { if (endedAsIntended(next, outcome) && sameOutput) progress.exampleSucceeded(id); }
    else if (endedAsIntended(next, outcome) || (!next.timedOut && !next.signal && next.exitCode === 0)) progress.exampleModified(id);
  }

  /** Hands the code, input and arguments to /playground, with the way back to this editor. */
  function openInPlayground() {
    const h1 = document.querySelector('h1')?.textContent?.trim();
    sessionStorage.setItem('clearn:playground:import', JSON.stringify({ code, stdin, args, title: h1 || 'the lesson', back: `${window.location.pathname}#ex-${slug(id)}` }));
    window.location.assign('/playground');
  }

  function cancel() {
    abortRef.current?.abort('cancel');
  }

  function download() {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/x-c' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'main.c' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function goToLine(line: number) {
    const ta = taRef.current;
    if (!ta) return;
    setExpanded(true);
    const at = code.split('\n').slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
    ta.focus();
    ta.setSelectionRange(at, at + (code.split('\n')[line - 1]?.length ?? 0));
  }

  function insert(text: string) {
    const ta = taRef.current!;
    // execCommand keeps the browser's undo stack working; fall back to manual splice.
    if (!document.execCommand('insertText', false, text)) {
      const { selectionStart: s, selectionEnd: e } = ta;
      const next = code.slice(0, s) + text + code.slice(e);
      setCode(next);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + text.length; });
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    // Tab indents. Escape first lets the next Tab move focus on, so the keyboard is never trapped in the editor.
    if (e.key === 'Escape') { tabLeaves.current = true; return; }
    if (e.key === 'Tab' && tabLeaves.current) { tabLeaves.current = false; return; }
    tabLeaves.current = false;
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('    '); return; }
    const ta = e.currentTarget;
    const nextChar = code[ta.selectionEnd] ?? '';
    // Brackets: typing an opener inserts its closer; typing a closer that is already there steps over it.
    const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
    if (PAIRS[e.key] && ta.selectionStart === ta.selectionEnd && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      insert(e.key + PAIRS[e.key]);
      const at = ta.selectionStart - 1;
      requestAnimationFrame(() => ta.setSelectionRange(at, at));
      return;
    }
    if ((e.key === ')' || e.key === ']' || e.key === '}') && nextChar === e.key && ta.selectionStart === ta.selectionEnd) {
      e.preventDefault();
      ta.setSelectionRange(ta.selectionStart + 1, ta.selectionStart + 1);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      const ta = e.currentTarget;
      const before = code.slice(0, ta.selectionStart);
      const lineStart = before.lastIndexOf('\n') + 1;
      const indent = /^[ \t]*/.exec(before.slice(lineStart))![0];
      const opens = before.trimEnd().endsWith('{');
      e.preventDefault();
      if (opens && nextChar === '}') {
        // Enter between {} puts the cursor on its own indented line.
        insert('\n' + indent + '    \n' + indent);
        const at = ta.selectionStart - indent.length - 1;
        requestAnimationFrame(() => ta.setSelectionRange(at, at));
      } else insert('\n' + indent + (opens ? '    ' : ''));
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className={`editor ${full ? 'full' : ''}`} role={full ? 'dialog' : undefined} aria-modal={full || undefined} aria-label={full ? 'Code editor, full screen' : undefined}>
      <div className="editor-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="filename"><FileCode2 size={14} /> main.c{edited && <span className="edited" title="You changed this code"> • edited</span>}</span>
        <span className="spacer" />
        <button className="ghost" onClick={() => setShowStdin(v => !v)} aria-pressed={showStdin} title="Provide keyboard input for scanf"><Keyboard size={14} /> <span className="lbl">Input</span></button>
        <button className="ghost" onClick={() => setShowArgs(v => !v)} aria-pressed={showArgs} title="Command-line arguments passed to main(argc, argv)"><SquareChevronRight size={14} /> <span className="lbl">Args</span></button>
        <button className="ghost" onClick={copy} title="Copy code">{copied ? <Check size={14} /> : <Copy size={14} />} <span className="lbl">{copied ? 'Copied' : 'Copy'}</span></button>
        <button className="ghost" onClick={download} title="Download as main.c" aria-label="Download as main.c"><Download size={14} /></button>
        {!onChange && <button className="ghost" onClick={openInPlayground} title="Open this program in the playground (step through it, inspect memory, debug)" aria-label="Open in the playground"><SquareTerminal size={14} /></button>}
        <button className="ghost" onClick={() => {
          if (!window.confirm('Discard your changes and restore the original code, input and arguments?')) return;
          setCode(initialCode); setStdin(initialStdin ?? ''); setArgs(initialArgs ?? ''); setResult(null); setRanWith(null);
        }} disabled={!changed} title="Restore the original example"><RotateCcw size={14} /> <span className="lbl">Reset</span></button>
        <button className="ghost" onClick={() => setFull(f => !f)} aria-pressed={full} title={full ? 'Exit full screen (Esc)' : 'Full screen'} aria-label={full ? 'Exit full screen' : 'Full screen'}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
        {running
          ? <button className="run stop" onClick={cancel} title="Stop waiting for this run"><Square size={12} fill="currentColor" /> Stop</button>
          : <button className="run" onClick={run} title="Run (Ctrl+Enter)"><Play size={14} fill="currentColor" /> Run</button>}
      </div>

      <div className="editor-body">
        <div className="gutter" aria-hidden>
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className={lineMarks.get(i + 1) ?? ''}>{i + 1}</div>
          ))}
        </div>
        <div className={`code-scroll ${collapsed ? 'collapsed' : ''}`} style={collapsed ? { maxHeight: `calc(${COLLAPSED_LINES} * 1.5715em + 14px)` } : undefined}>
          <div className="code-layer">
            <pre aria-hidden><Highlighted code={code} />{'\n'}</pre>
            <textarea
              ref={taRef}
              value={code}
              onChange={e => setCode(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => setExpanded(true)}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              aria-label="C source code editor. Tab indents; press Escape, then Tab, to leave the editor."
            />
          </div>
        </div>
      </div>

      {collapsed && (
        <button className="expand" onClick={() => setExpanded(true)}><ChevronDown size={15} /> Show all {lines} lines</button>
      )}

      {showArgs && (
        <label className="stdin args">
          <span><SquareChevronRight size={13} /> arguments <small>— words typed after the program name: <code>./prog {args || '…'}</code></small></span>
          <input value={args} onChange={e => setArgs(e.target.value)} spellCheck={false} placeholder="e.g. hello 42" />
        </label>
      )}

      {showStdin && (
        <label className="stdin">
          <span><Keyboard size={13} /> stdin <small>— what you would type on the keyboard when scanf asks</small></span>
          <textarea value={stdin} onChange={e => setStdin(e.target.value)} rows={2} spellCheck={false} placeholder="e.g. 42" />
        </label>
      )}

      {expected !== undefined && (
        <div className="predict">
          <Lightbulb size={15} className="predict-icon" />
          <span className="predict-text">{result?.stage === 'run' && !stale ? 'Did it match what you predicted?' : 'Before you run it: predict what it will print.'}</span>
          <button className="ghost" onClick={() => setShowExpected(v => !v)}>
            {showExpected ? <EyeOff size={14} /> : <Eye size={14} />} <span className="lbl">{showExpected ? 'Hide' : 'Show'} expected output</span>
          </button>
        </div>
      )}
      {showExpected && expected !== undefined && (
        <div className="expected-wrap">
          <div className="expected-title">Recorded output <small>— from {EXPECTED_ENV.compiler} on x86-64 Linux, with the default input and arguments</small></div>
          <pre className="terminal expected">{expected || '(no output)'}</pre>
        </div>
      )}

      <Output result={result} running={running} diags={diags} showHint={!!showHint} info={info} outcome={outcome}
        stale={stale}
        onRetry={run} onClear={() => { setResult(null); setRanWith(null); }} onDiag={goToLine}
        track={track} changedRun={!!ranWith && (ranWith.code !== initialCode || ranWith.stdin !== (initialStdin ?? '') || ranWith.args !== (initialArgs ?? ''))}
        match={result?.stage === 'run' && expected !== undefined && !outcome?.varies && !edited && stdin === (initialStdin ?? '') && args === (initialArgs ?? '') ? result.stdout === expected : undefined} />
    </div>
  );
}

type OutputProps = {
  result: RunResult | null; running: boolean; diags: Diag[]; showHint: boolean; match?: boolean; stale: boolean; outcome?: ExpectedOutcome;
  info: RunnerInfo | null; onRetry: () => void; onClear: () => void; onDiag: (line: number) => void;
  /** progress is recorded for this editor; the shown run used changed code, input or arguments */
  track?: boolean; changedRun?: boolean;
};

function Output(props: OutputProps) {
  return <div className="output-region" aria-live="polite" aria-busy={props.running}><OutputBody {...props} /></div>;
}

function OutputBody({ result, running, diags, showHint, match, stale, info, outcome, onRetry, onClear, onDiag, track, changedRun }: OutputProps) {
  const where = info?.thirdParty ? <> on <a href={info.url} target="_blank" rel="noreferrer">{info.label}</a></> : null;
  if (running && (!result || result.stage === 'error')) return <div className="output"><div className="out-status muted"><span className="spinner dark" /> Compiling and running with gcc{where}…</div></div>;
  if (!result) return (
    <div className="output"><div className="out-status muted"><SquareTerminal size={16} />
      {showHint ? <span>Press <kbd>Run</kbd> or <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to compile and see the output.</span> : <span>Output appears here.</span>}
    </div>
    {info?.thirdParty && <div className="out-note"><Info size={13} /> Code runs with gcc 13 on <a href={info.url} target="_blank" rel="noreferrer">{info.label}</a>, a free third-party service: when you press Run, your code, input and arguments are sent there.</div>}
    </div>
  );

  if (result.stage === 'error') return (
    <div className="output"><div className={`out-status ${result.cancelled ? 'muted' : 'bad'}`} role={result.cancelled ? undefined : 'alert'}>
      {result.cancelled ? <Square size={14} /> : <CircleX size={16} />} <span>{result.message}</span>
      {(result.retry || result.cancelled) && <button className="ghost-dark retry" onClick={onRetry}><RefreshCw size={13} /> {result.cancelled ? 'Run again' : 'Retry'}</button>}
    </div></div>
  );

  const staleNote = stale && <div className="out-stale"><RefreshCw size={13} /> You changed the code or its input since this run. Press <kbd>Run</kbd> to update the output.</div>;
  const clear = <button className="ghost-dark clear" onClick={onClear} title="Clear output" aria-label="Clear output"><Eraser size={13} /></button>;

  if (result.stage === 'compile') {
    const errs = diags.filter(d => d.kind === 'error');
    return (
      <div className={`output ${running || stale ? 'stale' : ''}`}>
        <div className="out-status bad" role="alert"><CircleX size={16} /> <span><b>Compile error</b> — {errs.length || 'some'} problem{errs.length === 1 ? '' : 's'} found. The program did not run.</span><span className="spacer" />{clear}</div>
        {staleNote}
        <DiagList diags={diags} onDiag={onDiag} />
        <details className="raw"><summary>Full gcc message</summary><pre>{result.diagnostics}</pre></details>
      </div>
    );
  }

  const warns = diags.filter(d => d.kind === 'warning');
  const serious = seriousWarnings(result.warnings);
  const intended = endedAsIntended(result, outcome);
  const exitOk = result.exitCode === 0 || intended;
  return (
    <div className={`output ${running || stale ? 'stale' : ''}`}>
      <div className="out-head">
        <SquareTerminal size={14} /><span>Program output <small className="muted">(stdout)</small></span>
        <span className="spacer" />
        {result.timedOut ? <span className="badge bad"><CircleX size={12} /> stopped: time limit reached</span>
          : result.signal ? <span className={`badge ${intended ? 'warn' : 'bad'}`} title={SIGNALS[result.signal] ?? 'The program was killed by the operating system'}><CircleX size={12} /> crashed: {result.signal}{intended && ' (as intended)'}</span>
          : <span className={`badge ${exitOk ? 'good' : 'warn'}`} title={intended && result.exitCode !== 0 ? 'This example returns a non-zero status on purpose' : 'The value main() returned'}>{exitOk ? <CircleCheck size={12} /> : <TriangleAlert size={12} />} exit code {result.exitCode}{intended && result.exitCode !== 0 && ' (as intended)'}</span>}
        {match === true && !stale && <span className="badge good"><Check size={12} /> matches expected</span>}
        {match === false && !stale && exitOk && <span className="badge warn" title="Compared with the output recorded from gcc on x86-64 Linux"><TriangleAlert size={12} /> differs from recorded output</span>}
        {outcome?.varies && !stale && <span className="badge plain" title="This program prints its own name, an address or the time, so the output is different on every system"><Info size={12} /> output varies by system</span>}
        <span className="badge plain"><Clock size={12} /> {result.ms} ms</span>
        {clear}
      </div>
      {staleNote}
      <pre className="terminal">{result.stdout || <span className="muted">(no output)</span>}{result.truncated && <span className="muted">{'\n'}… output cut off</span>}</pre>
      {result.stderr && <><div className="out-sec">Runtime diagnostics <small>(stderr: messages the program or the C library wrote to standard error)</small></div>
        <pre className="terminal err" aria-label="standard error">{result.stderr}</pre></>}
      {result.timedOut && <div className="crash"><TriangleAlert size={14} /> The program ran too long and was stopped. Look for a loop that never ends, or a <code>scanf</code> waiting for input you did not give.</div>}
      {result.signal && <div className="crash"><TriangleAlert size={14} /> The program {intended ? 'stopped, as this example intends, ' : 'crashed '}with <b>{result.signal}</b>: {SIGNALS[result.signal] ?? 'it was killed by the operating system'}.</div>}
      <div className="out-sec">Compiler diagnostics</div>
      {warns.length > 0 ? <DiagList diags={warns} title="Warnings (the program still compiled and ran)" onDiag={onDiag} />
        : <p className="out-clean"><CircleCheck size={13} /> No warnings with <code>-Wall -Wextra</code>.</p>}
      <div className="out-exit">
        <span className="out-sec-inline">Exit status</span>
        {result.timedOut ? 'none: the program was stopped' : result.signal ? `killed by ${result.signal}` : <><code>{result.exitCode}</code> {result.exitCode === 0 ? '(main returned 0: success)' : '(non-zero: the program reports a failure)'}</>}
      </div>
      {track && serious.length > 0 && !stale && <div className="crash" role="note"><TriangleAlert size={14} /> Not counted as practice: {serious.join('; ')}. The output can look right while the program is still wrong.</div>}
      {track && !serious.length && !stale && changedRun && (intended || result.exitCode === 0) && !result.timedOut && !result.signal &&
        <div className="out-note good"><CircleCheck size={13} /> Experiment recorded: your changed program compiled cleanly and ran. It counts as practising this example.</div>}
    </div>
  );
}

const SIGNALS: Record<string, string> = {
  SIGFPE: 'an arithmetic error, such as integer division by zero',
  SIGSEGV: 'an invalid memory access (segmentation fault)',
  SIGABRT: 'the program aborted itself, for example a failed assert()',
  SIGBUS: 'a misaligned or invalid memory access',
};

function DiagList({ diags, title, onDiag }: { diags: Diag[]; title?: string; onDiag: (line: number) => void }) {
  if (!diags.length) return null;
  return (
    <div className="diags">
      {title && <div className="diags-title"><TriangleAlert size={13} /> {title}</div>}
      {diags.filter(d => d.kind !== 'note').map((d, i) => (
        <button key={i} className={`diag ${d.kind}`} onClick={() => onDiag(d.line)} title={`Go to line ${d.line}`}>
          <span className="diag-loc">line {d.line}:{d.col}</span>
          <span>{d.msg}</span>
        </button>
      ))}
    </div>
  );
}
