'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, SquareChevronRight, CircleCheck, Eye, EyeOff, Lightbulb, CircleX, Clock, Copy, FileCode2, Keyboard, Play, RotateCcw, SquareTerminal, TriangleAlert } from 'lucide-react';
import { highlightC } from '@/lib/highlight';

type RunResult =
  | { stage: 'compile'; ok: false; diagnostics: string; ms: number }
  | { stage: 'run'; ok: true; warnings: string; stdout: string; stderr: string; exitCode: number | null; signal: string | null; timedOut: boolean; truncated: boolean; ms: number }
  | { stage: 'error'; message: string };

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
      <pre><Highlighted code={code} /></pre>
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

/** Records that the learner successfully ran code in a lesson (used for progress). */
function markDone(lessonId: string) {
  const done = new Set(JSON.parse(localStorage.getItem('clearn:done') ?? '[]') as string[]);
  if (done.has(lessonId)) return;
  done.add(lessonId);
  localStorage.setItem('clearn:done', JSON.stringify([...done]));
  window.dispatchEvent(new Event('clearn:progress'));
}

export function CodeEditor({ id, lessonId, initialCode, initialStdin, initialArgs, expected, showHint }: {
  id: string; lessonId: string; initialCode: string; initialStdin?: string; initialArgs?: string; expected?: string; showHint?: boolean;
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
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(storeKey);
    if (saved !== null && saved !== initialCode) setCode(saved);
  }, [storeKey, initialCode]);

  useEffect(() => {
    if (code === initialCode) localStorage.removeItem(storeKey);
    else localStorage.setItem(storeKey, code);
  }, [code, initialCode, storeKey]);

  const lines = code.split('\n').length;
  const edited = code !== initialCode;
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
    setRunning(true);
    try {
      const res = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, stdin, args }) });
      const data = await res.json();
      setResult(res.ok ? data : { stage: 'error', message: data.error ?? `Server error ${res.status}` });
      if (res.ok && data.stage === 'run') markDone(lessonId);
    } catch {
      setResult({ stage: 'error', message: 'Could not reach the runner. Is the dev server running?' });
    } finally {
      setRunning(false);
    }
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
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('    '); return; }
    if (e.key === 'Enter' && !e.shiftKey) {
      const ta = e.currentTarget;
      const before = code.slice(0, ta.selectionStart);
      const lineStart = before.lastIndexOf('\n') + 1;
      const indent = /^[ \t]*/.exec(before.slice(lineStart))![0];
      const extra = before.trimEnd().endsWith('{') ? '    ' : '';
      e.preventDefault();
      insert('\n' + indent + extra);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="editor">
      <div className="editor-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="filename"><FileCode2 size={14} /> main.c{edited && <span className="edited" title="You changed this code"> • edited</span>}</span>
        <span className="spacer" />
        <button className="ghost" onClick={() => setShowStdin(v => !v)} aria-pressed={showStdin} title="Provide keyboard input for scanf"><Keyboard size={14} /> <span className="lbl">Input</span></button>
        <button className="ghost" onClick={() => setShowArgs(v => !v)} aria-pressed={showArgs} title="Command-line arguments passed to main(argc, argv)"><SquareChevronRight size={14} /> <span className="lbl">Args</span></button>
        <button className="ghost" onClick={copy} title="Copy code">{copied ? <Check size={14} /> : <Copy size={14} />} <span className="lbl">{copied ? 'Copied' : 'Copy'}</span></button>
        <button className="ghost" onClick={() => { setCode(initialCode); setResult(null); }} disabled={!edited} title="Restore the original example"><RotateCcw size={14} /> <span className="lbl">Reset</span></button>
        <button className="run" onClick={run} disabled={running} title="Run (Ctrl+Enter)">
          {running ? <span className="spinner" /> : <Play size={14} fill="currentColor" />}
          {running ? 'Running' : 'Run'}
        </button>
      </div>

      <div className="editor-body">
        <div className="gutter" aria-hidden>
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className={lineMarks.get(i + 1) ?? ''}>{i + 1}</div>
          ))}
        </div>
        <div className={`code-scroll ${collapsed ? 'collapsed' : ''}`} style={collapsed ? { maxHeight: COLLAPSED_LINES * 22 + 14 } : undefined}>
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
              aria-label="C source code editor"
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
          <span className="predict-text">{result ? 'Did it match what you expected?' : 'Before you run it: predict what it will print.'}</span>
          <button className="ghost" onClick={() => setShowExpected(v => !v)}>
            {showExpected ? <EyeOff size={14} /> : <Eye size={14} />} <span className="lbl">{showExpected ? 'Hide' : 'Show'} expected output</span>
          </button>
        </div>
      )}
      {showExpected && expected !== undefined && <pre className="terminal expected">{expected || '(no output)'}</pre>}

      <Output result={result} running={running} diags={diags} showHint={!!showHint}
        match={result?.stage === 'run' && expected !== undefined && !edited && stdin === (initialStdin ?? '') && args === (initialArgs ?? '') ? result.stdout === expected : undefined} />
    </div>
  );
}

function Output({ result, running, diags, showHint, match }: { result: RunResult | null; running: boolean; diags: Diag[]; showHint: boolean; match?: boolean }) {
  if (running && !result) return <div className="output"><div className="out-status muted"><span className="spinner dark" /> Compiling with gcc…</div></div>;
  if (!result) return (
    <div className="output"><div className="out-status muted"><SquareTerminal size={16} />
      {showHint ? <span>Press <kbd>Run</kbd> or <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to compile and see the output.</span> : <span>Output appears here.</span>}
    </div></div>
  );

  if (result.stage === 'error') return <div className="output"><div className="out-status bad">{result.message}</div></div>;

  if (result.stage === 'compile') {
    const errs = diags.filter(d => d.kind === 'error');
    return (
      <div className={`output ${running ? 'stale' : ''}`}>
        <div className="out-status bad"><CircleX size={16} /> <b>Compile error</b> — {errs.length || 'some'} problem{errs.length === 1 ? '' : 's'} found. The program did not run.</div>
        <DiagList diags={diags} />
        <details className="raw"><summary>Full gcc message</summary><pre>{result.diagnostics}</pre></details>
      </div>
    );
  }

  const warns = diags.filter(d => d.kind === 'warning');
  const exitOk = result.exitCode === 0;
  return (
    <div className={`output ${running ? 'stale' : ''}`}>
      <div className="out-head">
        <SquareTerminal size={14} /><span>Output</span>
        <span className="spacer" />
        {result.timedOut ? <span className="badge bad"><CircleX size={12} /> Stopped: took over 5 s</span>
          : result.signal ? <span className="badge bad" title={SIGNALS[result.signal] ?? 'The program was killed by the operating system'}><CircleX size={12} /> crashed: {result.signal}</span>
          : <span className={`badge ${exitOk ? 'good' : 'warn'}`} title="The value main() returned">{exitOk ? <CircleCheck size={12} /> : <TriangleAlert size={12} />} exit code {result.exitCode ?? 'signal'}</span>}
        {match === true && <span className="badge good"><Check size={12} /> matches expected</span>}
        <span className="badge plain"><Clock size={12} /> {result.ms} ms</span>
      </div>
      <pre className="terminal">{result.stdout || <span className="muted">(no output)</span>}{result.truncated && <span className="muted">{'\n'}… output cut off</span>}</pre>
      {result.stderr && <pre className="terminal err">{result.stderr}</pre>}
      {result.signal && <div className="crash"><TriangleAlert size={14} /> The program crashed with <b>{result.signal}</b>: {SIGNALS[result.signal] ?? 'it was killed by the operating system'}.</div>}
      {warns.length > 0 && <DiagList diags={warns} title="Compiler warnings (the program still ran)" />}
    </div>
  );
}

const SIGNALS: Record<string, string> = {
  SIGFPE: 'an arithmetic error, such as integer division by zero',
  SIGSEGV: 'an invalid memory access (segmentation fault)',
  SIGABRT: 'the program aborted itself, for example a failed assert()',
  SIGBUS: 'a misaligned or invalid memory access',
};

function DiagList({ diags, title }: { diags: Diag[]; title?: string }) {
  if (!diags.length) return null;
  return (
    <div className="diags">
      {title && <div className="diags-title"><TriangleAlert size={13} /> {title}</div>}
      {diags.filter(d => d.kind !== 'note').map((d, i) => (
        <div key={i} className={`diag ${d.kind}`}>
          <span className="diag-loc">line {d.line}</span>
          <span>{d.msg}</span>
        </div>
      ))}
    </div>
  );
}
