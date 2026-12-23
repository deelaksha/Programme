'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, CircleHelp, Eye, Lightbulb, ListChecks, Play, RotateCcw, X } from 'lucide-react';
import type { QuizQuestion } from '@/lib/lessons';
import { EXERCISE_EXPECTED } from '@/lib/exercises';
import { progress, useProgress } from '@/lib/progress';
import type { RunResult } from '@/lib/runner/types';
import { CodeEditor, Highlighted } from './CodeEditor';
import { Inline } from './Inline';

const KIND_LABEL = { complete: 'Fill in the missing code', fix: 'Correct the program', modify: 'Modify the program', write: 'Write the program' } as const;

/** Output comparison: line endings and trailing spaces at line ends do not matter; everything else does. */
const norm = (s: string) => s.replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/[ \t]+$/, '')).join('\n').replace(/\n+$/, '');

type TestResult = { label: string; pass: boolean; why: string; expected: string; actual?: string };

async function runOnce(code: string, stdin: string, args: string, signal: AbortSignal): Promise<RunResult> {
  try {
    const res = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, stdin, args: args.split(/\s+/).filter(Boolean) }), signal });
    const data = await res.json().catch(() => null) as RunResult | null;
    return data && (data.stage === 'run' || data.stage === 'compile' || data.stage === 'error') ? data : { stage: 'error', message: `The code runner answered with HTTP ${res.status}.` };
  } catch {
    return { stage: 'error', message: signal.aborted ? 'Cancelled.' : 'Could not reach the code runner. Check your connection and try again.' };
  }
}

/** A coding exercise: edit, then check against every test case with the real compiler. */
export function ExerciseBlock({ id, kind, title, task, starter, solution, tests, hints = [], explain, level, solutionStdin, milestones }: {
  /** project milestones: each is reached when all of its tests pass */
  milestones?: { title: string; tests: number[] }[];
  /** input for running the reference solution in its own editor (defaults to the first test's) */
  solutionStdin?: string;
  id: string; kind: keyof typeof KIND_LABEL; title: string; task: string; starter: string; solution: string;
  tests: { stdin?: string; args?: string; label?: string }[]; hints?: string[]; explain?: string; level?: 'easy' | 'medium' | 'hard';
}) {
  const storeKey = `clearn:exercise:${id}`;
  const [code, setCode] = useState(starter);
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [checkedCode, setCheckedCode] = useState<string | null>(null);
  const [shownHints, setShownHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [runSolution, setRunSolution] = useState(false);
  const backupKey = `clearn:exercise-backup:${id}`;
  const [backup, setBackup] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const msKey = `clearn:milestones:${id}`;
  const [reached, setReached] = useState<number[]>([]);
  const abort = useRef<AbortController | null>(null);
  const prog = useProgress();
  const solved = prog.solved.includes(id), attempted = prog.attempted.includes(id);
  const expected = EXERCISE_EXPECTED[id];

  useEffect(() => { const s = localStorage.getItem(storeKey); if (s !== null) setCode(s); }, [storeKey]);
  useEffect(() => { if (code === starter) localStorage.removeItem(storeKey); else localStorage.setItem(storeKey, code); }, [code, starter, storeKey]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { setBackup(localStorage.getItem(backupKey)); }, [backupKey]);
  useEffect(() => { try { setReached(JSON.parse(localStorage.getItem(msKey) ?? '[]')); } catch { setReached([]); } }, [msKey]);
  const same = (a: string, b: string) => a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
  function loadSolution() {
    if (code !== starter && !window.confirm('Replace the code in your editor with the reference solution? Your current code is kept, and "Restore my code" brings it back.')) return;
    if (code !== starter && !same(code, solution)) { localStorage.setItem(backupKey, code); setBackup(code); }
    setCode(solution); setResults(null); setCompileError(null); setCheckedCode(null);
  }
  function restoreDraft() {
    if (backup === null) return;
    if (!window.confirm('Put your own code back in the editor?')) return;
    setCode(backup); localStorage.removeItem(backupKey); setBackup(null); setResults(null); setCompileError(null); setCheckedCode(null);
  }

  async function check() {
    if (checking || !expected) return;
    const ctrl = new AbortController(); abort.current = ctrl;
    setChecking(true); setCompileError(null); setResults(null);
    const out: TestResult[] = [];
    for (const [i, t] of tests.entries()) {
      const label = t.label ?? (t.stdin !== undefined ? `input: ${JSON.stringify(t.stdin.replace(/\n$/, ''))}` : t.args ? `arguments: ${t.args}` : `test ${i + 1}`);
      const r = await runOnce(code, t.stdin ?? '', t.args ?? '', ctrl.signal);
      if (ctrl.signal.aborted) { setChecking(false); return; }
      if (r.stage === 'compile') { setCompileError(r.diagnostics); setChecking(false); setCheckedCode(code); progress.exerciseAttempted(id); return; }
      if (r.stage === 'error') { out.push({ label, pass: false, why: r.message, expected: expected[i].stdout }); break; }
      const want = expected[i];
      const statusOk = r.exitCode === want.status && !r.signal && !r.timedOut;
      const outOk = norm(r.stdout) === norm(want.stdout);
      out.push({
        label, pass: statusOk && outOk, expected: want.stdout, actual: r.stdout,
        why: r.timedOut ? 'the program did not finish in time (an endless loop?)' : r.signal ? `the program crashed (${r.signal})`
          : !outOk ? 'the output differs' : !statusOk ? `the exit status is ${r.exitCode}, expected ${want.status}` : 'passed',
      });
      setResults([...out]);
    }
    setResults(out); setChecking(false); setCheckedCode(code);
    const allPass = out.length === tests.length && out.every(r => r.pass);
    // The reference solution itself passes every test, but checking it is not solving the exercise.
    setCopied(allPass && same(code, solution));
    if (milestones && !same(code, solution)) {
      // A milestone, once reached with your own code, stays reached (the best you have done, not the last run).
      const now = milestones.flatMap((m, mi) => (m.tests.every(t => out[t]?.pass) ? [mi] : []));
      const next = [...new Set([...reached, ...now])].sort((a, b) => a - b);
      if (next.length !== reached.length) { setReached(next); localStorage.setItem(msKey, JSON.stringify(next)); }
    }
    if (allPass && !same(code, solution)) progress.exerciseSolved(id); else progress.exerciseAttempted(id);
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); check(); return; }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const ta = e.currentTarget, a = ta.selectionStart, b = ta.selectionEnd;
      setCode(code.slice(0, a) + '    ' + code.slice(b));
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = a + 4; });
    }
  };
  const passed = results?.filter(r => r.pass).length ?? 0;
  const stale = checkedCode !== null && checkedCode !== code;
  const lines = code.split('\n').length;

  return (
    <section className="exercise" id={`ex-${id.replace(/[^a-z0-9]+/gi, '-')}`} aria-label={`Exercise: ${title}`}>
      <div className="exercise-head">
        <span className="exercise-kind"><ListChecks size={15} /> Exercise · {KIND_LABEL[kind]}</span>
        {level && <span className={`ex-level ex-level-${level}`}>{level === 'easy' ? 'Easy' : level === 'medium' ? 'Medium' : 'Hard'}</span>}
        {solved ? <span className="badge good">Solved</span> : attempted ? <span className="badge warn">Attempted</span> : null}
      </div>
      <h3 className="exercise-title">{title}</h3>
      <div className="para"><Inline text={task} /></div>
      {milestones && <div className="ex-milestones">
        <p><b>Milestones</b> <span className="muted small">{reached.length} of {milestones.length} reached · build the program step by step; each Check updates the list</span></p>
        <ol>{milestones.map((m, mi) => (
          <li key={mi} className={reached.includes(mi) ? 'done' : ''}>{reached.includes(mi) ? <Check size={13} aria-label="reached" /> : <span className="ms-dot" aria-hidden />} {m.title}
            <small className="muted"> · test{m.tests.length === 1 ? '' : 's'} {m.tests.map(t => t + 1).join(', ')}</small></li>
        ))}</ol>
      </div>}
      <div className="editor">
        <div className="editor-bar">
          <span className="filename">main.c{code !== starter && <span className="edited"> • edited</span>}</span>
          <button className="ghost" onClick={() => { if (window.confirm('Discard your code and restore the starting code?')) { setCode(starter); setResults(null); setCompileError(null); setCheckedCode(null); } }} disabled={code === starter} title="Restore the starting code"><RotateCcw size={14} /> <span className="lbl">Reset</span></button>
          {checking
            ? <button className="run stop" onClick={() => abort.current?.abort()}>Stop</button>
            : <button className="run" onClick={check} disabled={!expected} title="Run every test case (Ctrl+Enter)"><Play size={14} fill="currentColor" /> Check</button>}
        </div>
        <div className="editor-body">
          <div className="gutter" aria-hidden>{Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}</div>
          <div className="code-scroll"><div className="code-layer">
            <pre aria-hidden><Highlighted code={code} />{'\n'}</pre>
            <textarea value={code} onChange={e => setCode(e.target.value)} onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" wrap="off" aria-label={`Code for the exercise: ${title}`} />
          </div></div>
        </div>
        <div className="output-region" aria-live="polite" aria-busy={checking}>
          {checking && <div className="out-status muted"><span>Compiling and running {tests.length} test{tests.length === 1 ? '' : 's'} with gcc…</span></div>}
          {compileError && <div className="ex-results"><p className="ex-fail"><X size={14} /> It does not compile yet. Nothing was run.</p><pre className="terminal">{compileError}</pre></div>}
          {results && <div className="ex-results">
            {stale && <p className="ex-stale">These results are for an earlier version of your code. Check again.</p>}
            <p className={passed === tests.length ? 'ex-pass' : 'ex-fail'}>{passed === tests.length ? <Check size={14} /> : <X size={14} />} {passed} of {tests.length} test{tests.length === 1 ? '' : 's'} passed</p>
            {copied && !stale && <p className="ex-stale">This is the reference solution unchanged, so it is not counted as solved. Write or adapt the program yourself to count it.</p>}
            {results.map((r, i) => (
              <details key={i} className={`ex-test ${r.pass ? 'pass' : 'fail'}`} open={!r.pass}>
                <summary>{r.pass ? '✓' : '✗'} {r.label}: {r.why}</summary>
                {!r.pass && <div className="ex-diff">
                  <div><b>Expected output</b><pre className="terminal">{r.expected || '(nothing)'}</pre></div>
                  <div><b>Your output</b><pre className="terminal">{r.actual ?? '(no output)'}</pre></div>
                </div>}
              </details>
            ))}
          </div>}
        </div>
      </div>
      <div className="exercise-help">
        {hints.length > 0 && <button className="ghost" onClick={() => setShownHints(h => Math.min(h + 1, hints.length))} disabled={shownHints === hints.length}><Lightbulb size={14} /> {shownHints === 0 ? 'Hint' : shownHints < hints.length ? 'Another hint' : 'No more hints'}</button>}
        <button className="ghost" onClick={() => setShowSolution(s => !s)} aria-expanded={showSolution}><Eye size={14} /> {showSolution ? 'Hide the solution' : 'Show a solution'}</button>
        {backup !== null && <button className="ghost" onClick={restoreDraft}><RotateCcw size={14} /> Restore my code</button>}
      </div>
      {hints.slice(0, shownHints).map((h, i) => <p key={i} className="exercise-hint"><b>Hint {i + 1}:</b> <Inline text={h} /></p>)}
      {showSolution && <div className="exercise-solution">
        <p className="small muted">The reference solution. Seeing or running it does not solve the exercise: only your own program passing every test does.</p>
        {explain && <p><b>How it works.</b> <Inline text={explain} /></p>}
        <div className="exercise-help">
          <button className="ghost" onClick={() => setRunSolution(r => !r)} aria-expanded={runSolution}><Play size={14} /> {runSolution ? 'Close the solution editor' : 'Run it in a separate editor'}</button>
          <button className="ghost" onClick={loadSolution} disabled={same(code, solution)}>Load it into my editor</button>
        </div>
        {runSolution
          ? <CodeEditor id={`${id}:solution`} lessonId="solution" initialCode={solution} initialStdin={solutionStdin ?? tests[0]?.stdin ?? ''} initialArgs={tests[0]?.args ?? ''} track={false} />
          : <pre className="codeblock-pre"><Highlighted code={solution} /></pre>}
      </div>}
    </section>
  );
}

/** Questions with instant feedback and an explanation for every choice. */
export function QuizBlock({ id, title, questions }: { id: string; title: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const prog = useProgress();
  const done = prog.quizzes.includes(id);
  const right = picked.filter((p, i) => p === questions[i].answer).length;
  const all = picked.every(p => p !== null);
  useEffect(() => { if (all && right === questions.length) progress.quizPassed(id); }, [all, right, questions.length, id]);
  return (
    <section className="quiz" aria-label={`Quiz: ${title}`} id={`quiz-${id.replace(/[^a-z0-9]+/gi, '-')}`}>
      <div className="exercise-head"><span className="exercise-kind"><CircleHelp size={15} /> Check your understanding</span>{done && <span className="badge good">Passed</span>}</div>
      <h3 className="exercise-title">{title}</h3>
      <ol className="quiz-list">
        {questions.map((q, qi) => {
          const p = picked[qi];
          return (
            <li key={qi} className="quiz-q">
              <div className="para"><Inline text={q.q} /></div>
              {q.code && <pre className="codeblock-pre"><Highlighted code={q.code} /></pre>}
              {q.stdin && <p className="small muted">Input: <code>{JSON.stringify(q.stdin)}</code></p>}
              <div className="quiz-options" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                {q.options.map((o, oi) => (
                  <button key={oi} role="radio" aria-checked={p === oi}
                    className={`quiz-opt ${p === oi ? (oi === q.answer ? 'right' : 'wrong') : ''} ${p !== null && oi === q.answer ? 'is-answer' : ''}`}
                    onClick={() => setPicked(ps => ps.map((x, i) => (i === qi ? oi : x)))}>
                    {q.output ? <pre>{o}</pre> : <Inline text={o} />}
                  </button>
                ))}
              </div>
              {p !== null && <div className={`quiz-why ${p === q.answer ? 'right' : 'wrong'}`} aria-live="polite">
                <b>{p === q.answer ? 'Correct.' : 'Not quite.'}</b>{' '}
                {p !== q.answer && q.wrong?.[p] && <><Inline text={q.wrong[p]} />{' '}</>}
                <Inline text={q.why} />
              </div>}
            </li>
          );
        })}
      </ol>
      {all && <p className={right === questions.length ? 'ex-pass' : 'ex-fail'}>{right} of {questions.length} correct{right < questions.length ? ': pick again on the ones marked wrong.' : '.'}</p>}
    </section>
  );
}
