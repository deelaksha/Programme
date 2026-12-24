'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bug, Calculator, Cpu, Files, FolderOpen, Footprints, History, Play, Plus, SquareTerminal, Trash2, X } from 'lucide-react';
import { CodeEditor, Highlighted } from './CodeEditor';
import { TraceView, type TraceData } from './CodeTrace';
import { ExprLab } from './ExprLab';
import { Inline } from './Inline';
import { MULTI_FILE, TEMPLATES } from '@/lib/playgroundTemplates';
import type { GdbResult, OutFile, RunResult, RunnerInfo, TraceResult } from '@/lib/runner/types';

type Mode = 'run' | 'step' | 'memory' | 'expr' | 'files' | 'workspace' | 'debug';
const MODES: { id: Mode; label: string; icon: typeof Play; need?: keyof RunnerInfo['can']; about: string }[] = [
  { id: 'run', label: 'Write and run', icon: Play, about: 'Compile with gcc -std=c17 -Wall -Wextra and run, with keyboard input and command-line arguments.' },
  { id: 'step', label: 'Step by step', icon: Footprints, need: 'trace', about: 'Your exact program is compiled with -g -O0 and stepped line by line in gdb: the call stack, every variable and the output at each stop. Loops and branches show as jumps between lines.' },
  { id: 'memory', label: 'Memory', icon: Cpu, need: 'trace', about: 'The same live gdb recording, with the address of every variable: see where locals live, what pointers point to, and how arrays and structures are laid out.' },
  { id: 'expr', label: 'Expressions', icon: Calculator, about: 'Type a C expression and see how it is parsed and evaluated, step by step, with types, conversions and warnings for undefined behaviour.' },
  { id: 'files', label: 'Multi-file', icon: Files, need: 'files', about: 'Several .c and .h files compiled and linked together, like gcc main.c calculator.c -o prog.' },
  { id: 'workspace', label: 'File workspace', icon: FolderOpen, need: 'workspace', about: 'Give the program files to read, run it in a folder of its own, and see every file it created or changed, with its contents.' },
  { id: 'debug', label: 'Debugging', icon: Bug, need: 'sanitize', about: 'Runs are compiled with AddressSanitizer and UndefinedBehaviorSanitizer, so out-of-bounds access, use after free and signed overflow are reported with the line number. Below the editor, drive a real gdb session: breakpoints, stepping, printing, backtraces and watchpoints.' },
];

/** What a learner can use when a live mode is not available: recorded runs or browser models, and the local command. */
const ALTERNATIVES: Partial<Record<Mode, { kind: string; links: { href: string; label: string }[]; local: string }>> = {
  step: { kind: 'recorded gdb traces of real runs, played step by step', local: 'gcc -std=c17 -g -O0 prog.c -o prog && gdb ./prog   (then: break main, run, next, info locals)', links: [
    { href: '/learn/functions/defining-and-calling-a-function', label: 'A call, step by step' },
    { href: '/learn/functions/recursion', label: 'Recursion: the stack grows, then unwinds' },
    { href: '/learn/loops/the-for-loop', label: 'Loop lab: every iteration (interactive model)' },
    { href: '/labs', label: 'All labs and traces' }] },
  memory: { kind: 'recorded traces with real addresses, and interactive memory models', local: 'gcc -std=c17 -g -O0 prog.c -o prog && gdb ./prog   (then: print &x, print *p, x/4xw arr)', links: [
    { href: '/learn/pointers/reading-pointer-declarations', label: 'Pointer lab: two levels of indirection (recorded)' },
    { href: '/learn/arrays/arrays-in-memory', label: 'Array memory lab (interactive model)' },
    { href: '/learn/structs/memory-layout-and-padding', label: 'Struct layout builder (interactive model)' },
    { href: '/learn/dynamic-memory/calloc-and-realloc', label: 'Dynamic memory simulator (interactive model)' }] },
  files: { kind: 'a recorded multi-file build', local: 'gcc -std=c17 -Wall -Wextra main.c calculator.c -o prog && ./prog', links: [
    { href: '/learn/preprocessor/splitting-a-program-into-files', label: 'A program in three files (recorded build)' },
    { href: '/learn/scope-linkage/linkage', label: 'Linkage across files (recorded build)' }] },
  workspace: { kind: 'a recorded file session', local: 'gcc -std=c17 -Wall -Wextra prog.c -o prog && ./prog && ls -l && cat out.txt', links: [
    { href: '/learn/files/the-file-position', label: 'File laboratory: position, size, EOF and error state (recorded)' },
    { href: '/learn/files/reading-and-writing-text', label: 'Reading and writing text files' }] },
  debug: { kind: 'recorded sanitizer reports and gdb sessions', local: 'gcc -std=c17 -g -fsanitize=address,undefined prog.c -o prog && ./prog', links: [
    { href: '/learn/debugging/sanitizers', label: 'AddressSanitizer and UBSan reports (recorded)' },
    { href: '/learn/debugging/stepping-through-with-gdb', label: 'A first gdb session (recorded)' },
    { href: '/learn/debugging/finding-a-crash', label: 'Finding a crash with a backtrace (recorded)' }] },
};

type Snapshot = { code: string; stdin: string; args: string };
type HistoryItem = Snapshot & { at: number; summary: string };
type Incoming = Snapshot & { title: string; back: string };

const HISTORY_KEY = 'clearn:playground:history';
const IMPORT_KEY = 'clearn:playground:import';

function summarize(r: RunResult) {
  if (r.stage === 'compile') return 'did not compile';
  if (r.stage === 'error') return 'runner error';
  if (r.timedOut) return 'timed out';
  if (r.signal) return `crashed (${r.signal})`;
  return `exit ${r.exitCode}`;
}

/** /playground: one place to write, run, step through, inspect and debug any C program. */
export function Playground() {
  const [mode, setMode] = useState<Mode>('run');
  // undefined: still checking; null: the check failed (treated as unknown, never as available)
  const [info, setInfo] = useState<RunnerInfo | null | undefined>(undefined);
  // `start` seeds the editor; changing editorKey remounts it with a new start (template, history, imported example).
  const [start, setStart] = useState<Snapshot & { id: string }>({ id: 'hello', code: TEMPLATES[1].code, stdin: '', args: '' });
  const [editorKey, setEditorKey] = useState(0);
  const [current, setCurrent] = useState<Snapshot>({ code: TEMPLATES[1].code, stdin: '', args: '' });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [showSide, setShowSide] = useState(true);
  const [dataFiles, setDataFiles] = useState([{ name: 'data.txt', content: '12 7 30\n5\n' }]);
  const [lastRun, setLastRun] = useState<RunResult | null>(null);

  useEffect(() => {
    fetch('/api/run', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(setInfo, () => setInfo(null));
    try { setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')); } catch { /* ignore */ }
    // An example opened with "Open in playground": its code, input and the way back.
    try {
      const raw = sessionStorage.getItem(IMPORT_KEY);
      if (raw) {
        const x = JSON.parse(raw) as Incoming;
        sessionStorage.removeItem(IMPORT_KEY);   // once: a later visit starts fresh
        setIncoming(x);
        setStart({ id: 'import', code: x.code, stdin: x.stdin, args: x.args });
        setEditorKey(k => k + 1);
      }
    } catch { /* ignore */ }
    const m = new URLSearchParams(window.location.search).get('mode');
    if (m && MODES.some(x => x.id === m)) setMode(m as Mode);
  }, []);

  const load = (s: Snapshot & { id: string }) => {
    if (current.code !== start.code && !window.confirm('Replace the code in the editor? Your current code stays in the history only if you ran it.')) return;
    setStart(s); setEditorKey(k => k + 1);
  };
  const onChange = useCallback((s: Snapshot) => setCurrent(s), []);
  const onResult = useCallback((r: RunResult, ran: Snapshot) => {
    setLastRun(r);
    setHistory(h => {
      const next = [{ ...ran, at: Date.now(), summary: summarize(r) }, ...h.filter(x => x.code !== ran.code || x.stdin !== ran.stdin || x.args !== ran.args)].slice(0, 20);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* full */ }
      return next;
    });
  }, []);

  const m = MODES.find(x => x.id === mode)!;
  // A mode that needs a capability is offered only once the runner has confirmed it.
  const state = (x: (typeof MODES)[number]): 'ok' | 'checking' | 'unknown' | 'off' =>
    !x.need ? 'ok' : info === undefined ? 'checking' : info === null ? 'unknown' : info.can?.[x.need] ? 'ok' : 'off';
  const modeState = state(m);

  return (
    <div className="playground">
      <header className="pg-head">
        <h1><SquareTerminal size={22} /> Playground</h1>
        {incoming && <Link className="pg-back" href={incoming.back}><ArrowLeft size={14} /> Back to {incoming.title}</Link>}
        <span className="muted small" aria-live="polite">{info ? <>Code runs on {info.label}{info.reachable ? '' : ' (not answering right now)'}.</> : info === null ? 'Could not check the code runner.' : 'Checking the code runner…'}</span>
      </header>
      <div className="pg-modes-bar">
      <div className="pg-modes" role="tablist" aria-label="Playground mode">
        {MODES.map(x => (
          <button key={x.id} role="tab" aria-selected={mode === x.id} className={`chip ${mode === x.id ? 'on' : ''}`} onClick={() => setMode(x.id)}>
            <x.icon size={14} /> {x.label}{{ ok: null, checking: <span className="muted"> (checking…)</span>, unknown: <span className="muted"> (unknown)</span>, off: <span className="muted"> (unavailable here)</span> }[state(x)]}
          </button>
        ))}
      </div>
        <button className="ghost small pg-side-toggle" onClick={() => setShowSide(v => !v)} aria-expanded={showSide}>{showSide ? 'Hide' : 'Show'} templates and history</button>
      </div>
      <p className="small muted pg-about">{m.about}{modeState === 'ok' && m.id !== 'expr' ? <> <b>Live:</b> your own code is compiled and run{m.need === 'trace' ? ' and recorded with gdb' : ''} on {info?.label ?? 'the code runner'}.</> : m.id === 'expr' ? <> <b>Model:</b> evaluated in your browser by the course’s C expression model, checked against gcc.</> : null}</p>

      <div className={`pg-body ${showSide && mode !== 'expr' && mode !== 'files' ? 'with-side' : ''}`}>
        <div className="pg-main">
          {modeState === 'checking' ? (
            <p className="muted" role="status">Checking whether this deployment can run {m.label.toLowerCase()}…</p>
          ) : modeState !== 'ok' ? (
            <div className="bit-warn">
              <p><b>{m.label} {modeState === 'off' ? 'is not available on this deployment.' : 'could not be confirmed: the code runner did not answer.'}</b> {modeState === 'off' ? (info?.note ?? `It needs the site’s own runner; this deployment uses ${info?.label}.`) : 'Reload the page to try again.'}</p>
              <p>Your code is kept: switch back to <b>Write and run</b> to continue editing it.</p>
              <p><b>In the browser instead</b> ({ALTERNATIVES[m.id]!.kind}):</p>
              <ul>{ALTERNATIVES[m.id]!.links.map(l => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
              <p><b>On your own machine:</b> <code>{ALTERNATIVES[m.id]!.local}</code></p>
            </div>
          ) : mode === 'expr' ? (
            <ExprLab preset="playground" />
          ) : mode === 'files' ? (
            <MultiFile />
          ) : (
            <>
              <CodeEditor key={`${editorKey}`} id={`playground:${start.id}`} lessonId="playground" initialCode={start.code} initialStdin={start.stdin} initialArgs={start.args}
                track={false} onChange={onChange} onResult={onResult} sanitize={mode === 'debug'} extra={mode === 'workspace' ? { dataFiles } : undefined} />
              {(mode === 'step' || mode === 'memory') && <LiveTrace snap={current} addrs={mode === 'memory'} />}
              {mode === 'debug' && <GdbConsole snap={current} available={!!info?.can?.gdb} />}
              {mode === 'workspace' && <FileWorkspace files={dataFiles} setFiles={setDataFiles} last={lastRun} onExample={() => load({ id: 'files-workspace', code: FILE_EXAMPLE, stdin: '', args: '' })} />}
            </>
          )}
        </div>
        {showSide && mode !== 'expr' && mode !== 'files' && (
          <aside className="pg-side" aria-label="Templates and history">
            <details open>
              <summary><b>Templates</b></summary>
              <ul className="pg-list">
                {TEMPLATES.map(t => <li key={t.id}><button className="linklike" onClick={() => load({ id: t.id, code: t.code, stdin: t.stdin ?? '', args: '' })}>{t.title}</button></li>)}
              </ul>
            </details>
            <details open>
              <summary><b><History size={13} /> History</b> <small className="muted">({history.length})</small></summary>
              {history.length ? <>
                <ul className="pg-list">
                  {history.map(h => (
                    <li key={h.at}><button className="linklike" onClick={() => load({ id: 'history', code: h.code, stdin: h.stdin, args: h.args })} title={h.code.slice(0, 300)}>
                      {new Date(h.at).toLocaleTimeString()} · {h.summary}</button></li>
                  ))}
                </ul>
                <button className="ghost small" onClick={() => { if (window.confirm('Clear the run history?')) { setHistory([]); localStorage.removeItem(HISTORY_KEY); } }}><Trash2 size={13} /> Clear</button>
              </> : <p className="muted small">Every program you run appears here (kept in this browser).</p>}
            </details>
          </aside>
        )}
      </div>
    </div>
  );
}

/** A live gdb recording of the code as it is now. A recording of earlier code is never shown for changed code. */
function LiveTrace({ snap, addrs }: { snap: Snapshot; addrs: boolean }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ for: Snapshot & { addrs: boolean }; r: TraceResult } | null>(null);
  const fresh = res && res.for.code === snap.code && res.for.stdin === snap.stdin && res.for.args === snap.args && res.for.addrs === addrs;
  async function record() {
    setBusy(true);
    const ask = { ...snap, addrs };
    let r: TraceResult;
    try {
      const x = await fetch('/api/trace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ask) });
      r = await x.json();
    } catch { r = { stage: 'error', message: 'Could not reach the code runner.' }; }
    setRes({ for: ask, r }); setBusy(false);
  }
  return (
    <section className="viz codetrace pg-trace" aria-label="Step-by-step recording">
      <div className="codetrace-title"><b>Step through your program</b> <span className="badge">live gdb recording</span></div>
      <button className="run" onClick={record} disabled={busy}><Footprints size={14} /> {busy ? 'Recording with gdb…' : fresh ? 'Record again' : 'Record step by step'}</button>
      {res && !fresh && <p className="ex-stale">Your code, input or mode changed since the last recording. Record again to step through the program as it is now.</p>}
      {res && fresh && (res.r.stage === 'trace'
        ? <TraceView data={res.r.trace as unknown as TraceData} code={res.for.code}
            note={`Recorded just now by compiling your code with gcc -O0 -g and stepping it in gdb${res.r.trace.truncated ? ' (stopped at the step limit)' : ''}. Addresses are from this run.`} />
        : res.r.stage === 'compile' ? <pre className="terminal">{res.r.diagnostics}</pre>
        : <p className="bit-warn">{res.r.message}</p>)}
    </section>
  );
}

/** Experiments: each changes the three original files in one way and says what to expect. */
const BUILD_EXPERIMENTS: { id: string; label: string; expect: string; change: (fs: { name: string; code: string }[]) => { name: string; code: string }[] }[] = [
  { id: 'no-include', label: 'Forget the #include', expect: 'main.c no longer sees the declarations: the compile step of main.c reports an implicit declaration (a warning in C17 with gcc 13, an error from gcc 14). The other file still compiles.',
    change: fs => fs.map(f => (f.name === 'main.c' ? { ...f, code: f.code.replace(/#include "calculator\.h"\n/, '') } : f)) },
  { id: 'no-definition', label: 'Remove a definition', expect: 'Every file compiles (the declaration is still in the header), but the link step fails: undefined reference to `subtract`. Declaring a function is not defining it.',
    change: fs => fs.map(f => (f.name === 'calculator.c' ? { ...f, code: f.code.replace(/int subtract\(int a, int b\)\n\{[\s\S]*?\n\}\n/, '') } : f)) },
  { id: 'duplicate', label: 'Define a function twice', expect: 'Both files compile on their own; the linker finds `add` in main.o and in calculator.o: multiple definition of `add`.',
    change: fs => fs.map(f => (f.name === 'main.c' ? { ...f, code: f.code.replace('int main(void)', 'int add(int a, int b)\n{\n    return a + b;\n}\n\nint main(void)') } : f)) },
  { id: 'no-header', label: 'Delete the header file', expect: 'The preprocessor cannot find "calculator.h": a fatal error while compiling main.c and calculator.c, before any linking.',
    change: fs => fs.filter(f => f.name !== 'calculator.h') },
  { id: 'no-guard', label: 'Include the header twice without a guard', expect: 'Repeating function declarations is allowed, so this still builds. Headers need include guards for definitions such as structure types, which may appear only once per file.',
    change: fs => fs.map(f => (f.name === 'calculator.h' ? { ...f, code: f.code.replace(/#ifndef CALCULATOR_H\n#define CALCULATOR_H\n\n/, '').replace(/\n#endif\n?$/, '\n') } : f.name === 'main.c' ? { ...f, code: f.code.replace('#include "calculator.h"', '#include "calculator.h"\n#include "calculator.h"') } : f)) },
];

/** Several source files: each compiled on its own to an object file, then linked, then run. */
function MultiFile() {
  const [files, setFiles] = useState(MULTI_FILE);
  const [tab, setTab] = useState(0);
  const [stdin, setStdin] = useState('');
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<RunResult | null>(null);
  const [ranWith, setRanWith] = useState('');
  const [experiment, setExperiment] = useState<string | null>(null);
  const sig = useMemo(() => JSON.stringify([files, stdin]), [files, stdin]);
  const f = files[Math.min(tab, files.length - 1)];
  const setCode = (code: string) => setFiles(fs => fs.map((x, i) => (i === tab ? { ...x, code } : x)));
  const validName = (name: string, except?: number) => /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,40}\.[ch]$/.test(name) && !files.some((x, i) => x.name === name && i !== except);
  function addFile() {
    const name = window.prompt('File name (ending in .c or .h):', 'util.c');
    if (!name) return;
    if (!validName(name) || files.length >= 8) { window.alert('Use a new name of letters, digits, _ . - ending in .c or .h (at most 8 files).'); return; }
    setFiles(fs => [...fs, { name, code: name.endsWith('.h') ? '' : '#include <stdio.h>\n' }]); setTab(files.length);
  }
  function renameFile(i: number) {
    const name = window.prompt(`New name for ${files[i].name}:`, files[i].name);
    if (!name || name === files[i].name) return;
    if (!validName(name, i)) { window.alert('Use a new name of letters, digits, _ . - ending in .c or .h.'); return; }
    setFiles(fs => fs.map((x, j) => (j === i ? { ...x, name } : x)));
  }
  function removeFile(i: number) {
    if (files.length === 1 || !window.confirm(`Remove ${files[i].name}?`)) return;
    setFiles(fs => fs.filter((_, j) => j !== i)); setTab(0);
  }
  function tryExperiment(id: string) {
    const x = BUILD_EXPERIMENTS.find(e => e.id === id)!;
    if (JSON.stringify(files) !== JSON.stringify(MULTI_FILE) && !window.confirm('Start the experiment from the original three files? Your changes here are replaced.')) return;
    setFiles(x.change(MULTI_FILE)); setTab(0); setR(null); setExperiment(id);
  }
  async function build() {
    setBusy(true);
    try {
      const x = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: '', files, stdin, args: '' }) });
      setR(await x.json());
    } catch { setR({ stage: 'error', message: 'Could not reach the code runner.' }); }
    setRanWith(sig); setBusy(false);
  }
  const steps = r && (r.stage === 'compile' || r.stage === 'run') ? r.steps : undefined;
  const exp = BUILD_EXPERIMENTS.find(e => e.id === experiment);
  return (
    <div className="pg-files">
      <details className="pg-pipeline">
        <summary><b>What happens when you press Build and run</b></summary>
        <ol>
          <li><b>Preprocessing</b> (per .c file): <code>#include</code> pastes in the header text, macros are replaced, comments removed. A header is never compiled on its own.</li>
          <li><b>Compilation and assembly</b> (per .c file, <code>gcc -c</code>): the expanded file is checked against the declarations it can see and turned into machine code in an <b>object file</b> (<code>.o</code>). Calls to functions defined elsewhere are left as unresolved references.</li>
          <li><b>Linking</b> (once): the linker joins the object files and the C library into one executable, matching every reference to exactly one definition. Missing → <i>undefined reference</i>; two → <i>multiple definition</i>.</li>
          <li><b>Execution</b>: the program runs with your keyboard input.</li>
        </ol>
        <p className="small muted">Each step below is the real gcc command for your files and its real output.</p>
      </details>
      <div className="bv-tabs" role="tablist" aria-label="Files">
        {files.map((x, i) => (
          <span key={x.name} className="pg-tab">
            <button role="tab" aria-selected={i === tab} className={`chip ${i === tab ? 'on' : ''}`} onClick={() => setTab(i)} onDoubleClick={() => renameFile(i)} title="Double-click to rename">{x.name}</button>
            {files.length > 1 && <button className="ghost pg-tab-x" aria-label={`Remove ${x.name}`} title={`Remove ${x.name}`} onClick={() => removeFile(i)}><X size={12} /></button>}
          </span>
        ))}
        <button className="ghost small" onClick={addFile}><Plus size={13} /> File</button>
        <button className="ghost small" onClick={() => renameFile(Math.min(tab, files.length - 1))}>Rename</button>
        <button className="ghost small" onClick={() => { if (window.confirm('Restore the original three files?')) { setFiles(MULTI_FILE); setTab(0); setR(null); setExperiment(null); } }}>Reset</button>
      </div>
      <div className="pg-experiments">
        <span className="small muted">Break the build on purpose:</span>
        {BUILD_EXPERIMENTS.map(x => <button key={x.id} className={`chip ${experiment === x.id ? 'on' : ''}`} onClick={() => tryExperiment(x.id)}>{x.label}</button>)}
      </div>
      {exp && <p className="small pg-expect"><b>What to expect:</b> <Inline text={exp.expect} /></p>}
      <div className="editor pg-file-editor">
        <div className="editor-body">
          <div className="code-scroll"><div className="code-layer">
            <pre aria-hidden><Highlighted code={f.code} />{'\n'}</pre>
            <textarea value={f.code} onChange={e => setCode(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" wrap="off" aria-label={`Contents of ${f.name}`} />
          </div></div>
        </div>
        <label className="stdin"><span>Keyboard input</span> <small>(stdin)</small><textarea rows={2} value={stdin} onChange={e => setStdin(e.target.value)} /></label>
      </div>
      <p><button className="run" onClick={build} disabled={busy}><Play size={14} /> {busy ? 'Building…' : 'Build and run'}</button></p>
      {r && <div className="output-region">
        {ranWith !== sig && <p className="ex-stale">The files changed since this build. Build again.</p>}
        {steps && <ol className="pg-steps">
          {steps.map((st, i) => (
            <li key={i} className={st.ok ? (st.output ? 'warn' : 'ok') : 'fail'}>
              <span>{st.ok ? (st.output ? '⚠' : '✓') : '✗'} {st.stage === 'link' ? 'Link' : <>Compile <b>{st.file}</b></>}</span> <code className="small">$ {st.cmd}</code>
              {st.output && <pre className="terminal">{st.output}</pre>}
            </li>
          ))}
          {r.stage === 'compile' && steps.every(x => x.ok || x.stage === 'compile') && !steps.some(x => x.stage === 'link') && <li className="muted small">Linking was skipped: a file did not compile.</li>}
          {r.stage === 'run' && <li className="ok">✓ Run <code className="small">$ ./prog</code></li>}
        </ol>}
        {r.stage === 'compile' && !steps && <pre className="terminal">{r.diagnostics}</pre>}
        {r.stage === 'error' && <p className="bit-warn">{r.message}</p>}
        {r.stage === 'run' && <>
          <pre className="terminal">{r.stdout || '(no output)'}{r.stderr && `\n${r.stderr}`}</pre>
          <p className="small muted">exit code {r.exitCode}{r.signal ? `, ${r.signal}` : ''}</p>
        </>}
      </div>}
    </div>
  );
}

const FILE_EXAMPLE = `#include <stdio.h>

int main(void)
{
    FILE *in = fopen("data.txt", "r");
    if (in == NULL) {
        perror("data.txt");
        return 1;
    }
    FILE *out = fopen("report.txt", "w");
    if (out == NULL) {
        perror("report.txt");
        fclose(in);
        return 1;
    }
    int x, n = 0;
    long sum = 0;
    while (fscanf(in, "%d", &x) == 1) {
        n++;
        sum += x;
        fprintf(out, "value %d: %d\\n", n, x);
    }
    fprintf(out, "count %d, sum %ld\\n", n, sum);
    fclose(in);
    fclose(out);
    printf("wrote report.txt (%d values)\\n", n);
    return 0;
}
`;

/** Files given to the program before it runs, and the files it left behind. */
function FileWorkspace({ files, setFiles, last, onExample }: { files: { name: string; content: string }[]; setFiles: (f: { name: string; content: string }[]) => void; last: RunResult | null; onExample: () => void }) {
  const out: OutFile[] | undefined = last?.stage === 'run' ? last.outFiles : undefined;
  return (
    <section className="viz pg-workspace" aria-label="File workspace">
      <div className="codetrace-title"><b>The program&apos;s folder</b> <span className="badge">real files, created by running your program</span></div>
      <p className="small muted">Each run starts in an empty folder holding only these files. The program opens them by name, e.g. <code>fopen(&quot;data.txt&quot;, &quot;r&quot;)</code>. <button className="linklike" onClick={onExample}>Load an example program that reads data.txt</button></p>
      {files.map((f, i) => (
        <div key={i} className="pg-datafile">
          <input aria-label="File name" value={f.name} onChange={e => setFiles(files.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <button className="ghost small" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={12} /></button>
          <textarea aria-label={`Contents of ${f.name}`} rows={4} value={f.content} onChange={e => setFiles(files.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)))} spellCheck={false} />
        </div>
      ))}
      {files.length < 8 && <button className="ghost small" onClick={() => setFiles([...files, { name: `file${files.length + 1}.txt`, content: '' }])}><Plus size={13} /> Input file</button>}
      <div className="exprlab-h">After the last run</div>
      {!out ? <p className="muted small">Run the program (the Run button above) to see the folder afterwards.</p> : out.length === 0 ? <p className="muted small">The folder is empty.</p> : (
        <ul className="pg-outfiles">
          {out.map(f => (
            <li key={f.name}>
              <b><code>{f.name}</code></b> <span className={`badge ${f.kind === 'created' || f.kind === 'changed' ? 'good' : ''}`}>{f.kind}</span> <small className="muted">{f.size} bytes</small>
              {f.content !== undefined && <pre className="terminal">{f.content || '(empty)'}{f.truncated ? '\n…' : ''}</pre>}
              {f.hex && <pre className="terminal" aria-label="first bytes in hexadecimal">{f.hex}{f.truncated || f.size > 256 ? ' …' : ''}</pre>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const GDB_PRESETS: { label: string; cmds: string }[] = [
  { label: 'Stop in main and step', cmds: 'break main\nrun\nnext\nnext\ninfo locals' },
  { label: 'Where did it crash?', cmds: 'run\nbacktrace\ninfo locals' },
  { label: 'Watch a variable', cmds: 'break main\nrun\nwatch sum\ncontinue\ncontinue' },
];

/** A real gdb session on the code in the editor, with the learner's commands. */
function GdbConsole({ snap, available }: { snap: Snapshot; available: boolean }) {
  const [cmds, setCmds] = useState(GDB_PRESETS[0].cmds);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ for: string; r: GdbResult } | null>(null);
  const sig = JSON.stringify([snap, cmds]);
  async function go() {
    setBusy(true);
    let r: GdbResult;
    try {
      const x = await fetch('/api/gdb', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...snap, commands: cmds.split('\n').map(c => c.trim()).filter(Boolean) }) });
      r = await x.json();
    } catch { r = { stage: 'error', message: 'Could not reach the code runner.' }; }
    setRes({ for: sig, r }); setBusy(false);
  }
  if (!available) return null;
  return (
    <section className="viz pg-gdb" aria-label="gdb session">
      <div className="codetrace-title"><b>Debug with gdb</b> <span className="badge">real gdb session</span></div>
      <p className="small muted">One command per line. <code>run</code> uses the keyboard input and arguments from the editor. Available: break, run, next, step, continue, finish, print, display, backtrace, frame, up, down, info locals/args, watch, list, x, ptype, delete.</p>
      <div className="pg-modes">{GDB_PRESETS.map(p => <button key={p.label} className={`chip ${cmds === p.cmds ? 'on' : ''}`} onClick={() => setCmds(p.cmds)}>{p.label}</button>)}</div>
      <textarea className="pg-gdb-cmds" aria-label="gdb commands, one per line" rows={6} value={cmds} onChange={e => setCmds(e.target.value)} spellCheck={false} />
      <p><button className="run" onClick={go} disabled={busy}><Bug size={14} /> {busy ? 'Running gdb…' : 'Run gdb'}</button></p>
      {res && res.for !== sig && <p className="ex-stale">The code, input or commands changed since this session. Run gdb again.</p>}
      {res && res.for === sig && (res.r.stage === 'gdb' ? <pre className="terminal bv-term">{res.r.transcript}</pre>
        : res.r.stage === 'compile' ? <pre className="terminal">{res.r.diagnostics}</pre> : <p className="bit-warn">{res.r.message}</p>)}
    </section>
  );
}
