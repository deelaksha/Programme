'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, CircleHelp, Eye, Lightbulb, ListChecks, Play, RotateCcw, X } from 'lucide-react';
import type { QuizQuestion } from '@/lib/lessons';
import { EXERCISE_EXPECTED } from '@/lib/exercises';
import { progress, useProgress } from '@/lib/progress';
import { checkPlan, countsAsAttempt, judge, summarize, testInput, testLabel, unmetRequirements, type CheckSummary, type ExerciseTest, type Requirement, type TestOutcome } from '@/lib/exerciseCheck';
import { streamBatch } from '@/lib/batchClient';
import { CodeEditor, Highlighted } from './CodeEditor';
import { Inline } from './Inline';

const KIND_LABEL = { complete: 'Fill in the missing code', fix: 'Correct the program', modify: 'Modify the program', write: 'Write the program' } as const;

/** Expected and actual output, with the first differing line marked (and named, so colour is not the only cue). */
function DiffPre({ text, line, label }: { text: string; line: number; label: string }) {
  if (!text) return <pre className="terminal">(nothing)</pre>;
  const lines = text.replace(/\n$/, '').split('\n');
  return (
    <pre className="terminal">{lines.map((l, i) => (
      <span key={i} className={i + 1 === line ? 'diff-line' : undefined}>{l}{i + 1 === line && <span className="sr-only"> ← {label} differs here</span>}{'\n'}</span>
    ))}</pre>
  );
}

type Status = { phase: 'idle' } | { phase: 'running'; done: number } | { phase: 'finished'; summary: CheckSummary };

/** A coding exercise: edit, then check against every test case with the real compiler. */
export function ExerciseBlock({ id, kind, title, task, starter, solution, tests, hints = [], explain, level, solutionStdin, milestones, harness, noWarnings, requires }: {
  /** what the code must use, for exercises whose output cannot depend on input */
  requires?: Requirement[];
  /** project milestones: each is reached when all of its tests pass */
  milestones?: { title: string; tests: number[] }[];
  /** input for running the reference solution in its own editor (defaults to the first test's) */
  solutionStdin?: string;
  /** a main() that calls the learner's functions with each `fn` test's input (lib/exerciseCheck.ts withHarness) */
  harness?: string;
  /** the program must compile without any warning */
  noWarnings?: boolean;
  id: string; kind: keyof typeof KIND_LABEL; title: string; task: string; starter: string; solution: string;
  tests: ExerciseTest[]; hints?: string[]; explain?: string; level?: 'easy' | 'medium' | 'hard';
}) {
  const storeKey = `clearn:exercise:${id}`;
  const backupKey = `clearn:exercise-backup:${id}`;
  const [code, setCode] = useState(starter);
  const [outcomes, setOutcomes] = useState<(TestOutcome | null)[] | null>(null);
  const [status, setStatus] = useState<Status>({ phase: 'idle' });
  const [compileError, setCompileError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState('');
  const [checkedCode, setCheckedCode] = useState<string | null>(null);
  const [shownHints, setShownHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [runSolution, setRunSolution] = useState(false);
  const [backup, setBackup] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const prog = useProgress();
  const solved = prog.solved.includes(id), attempted = prog.attempted.includes(id);
  const loaded = prog.loaded.includes(id), assisted = prog.assisted.includes(id);
  const reached = prog.milestones[id] ?? [];
  const expected = EXERCISE_EXPECTED[id];
  const checking = status.phase === 'running';

  // Until a saved draft is restored the editor shows the starter: not a reason to delete the draft (see CodeEditor).
  const restoring = useRef(false);
  const tabLeaves = useRef(false);
  useEffect(() => { const s = localStorage.getItem(storeKey); restoring.current = s !== null && s !== starter; if (s !== null) setCode(s); }, [storeKey, starter]);
  useEffect(() => {
    if (restoring.current) { if (code === starter) return; restoring.current = false; }
    if (code === starter) localStorage.removeItem(storeKey); else localStorage.setItem(storeKey, code);
  }, [code, starter, storeKey]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { setBackup(localStorage.getItem(backupKey)); }, [backupKey]);

  const clearResults = () => { setOutcomes(null); setStatus({ phase: 'idle' }); setCompileError(null); setWarnings(''); setCheckedCode(null); };
  function loadSolution() {
    if (!window.confirm('Put the reference solution in your editor? Your own code is saved, and "Restore my code" brings it back. While the solution is loaded, passing the tests is recorded as "checked with the solution", not as solved.')) return;
    if (code !== starter && code !== solution) { localStorage.setItem(backupKey, code); setBackup(code); }
    progress.solutionLoaded(id);
    setCode(solution); clearResults();
  }
  function restoreDraft() {
    if (backup === null) return;
    if (!window.confirm('Put your own code back in the editor?')) return;
    setCode(backup); localStorage.removeItem(backupKey); setBackup(null); progress.solutionUnloaded(id); clearResults();
  }
  function resetToStarter() {
    if (!window.confirm('Discard the code in the editor and restore the starting code?')) return;
    setCode(starter); progress.solutionUnloaded(id); clearResults();
  }

  async function check() {
    if (checking || !expected) return;
    const ctrl = new AbortController(); abort.current = ctrl;
    const out: (TestOutcome | null)[] = tests.map(() => null);
    let compile: string | null = null, warn = '', infra: string | undefined, cancelled = false, done = 0;
    setOutcomes([...out]); setCompileError(null); setWarnings(''); setStatus({ phase: 'running', done: 0 }); setCheckedCode(code);
    // At most two builds (the program, and the function-level harness), each compiled once for all of its tests.
    for (const group of checkPlan(code, tests, harness)) {
      await streamBatch(group.code, group.indices.map(i => testInput(tests[i])), e => {
        if (e.type === 'compiled') { if (e.warnings && !warn.includes(e.warnings)) warn += e.warnings; setWarnings(warn); }
        else if (e.type === 'result') {
          const i = group.indices[e.index];
          out[i] = judge(e.result, expected[i]);
          if (out[i]!.verdict === 'infra') { infra = out[i]!.why; out[i] = null; } else done++;
          setOutcomes([...out]); setStatus({ phase: 'running', done });
        } else if (e.result) {
          if (e.result.stage === 'compile') compile = e.result.diagnostics;
          else if (e.result.stage === 'error') { if (e.result.cancelled) cancelled = true; else infra = e.result.message; }
        }
      }, ctrl.signal);
      if (compile !== null || cancelled || infra !== undefined) break;
    }
    if (compile !== null) setCompileError(compile);
    const summary = summarize(out, { loaded, compileError: compile !== null, warnings: warn, noWarnings, cancelled, infra, unmet: unmetRequirements(code, requires) });
    setStatus({ phase: 'finished', summary });
    // Milestones count only for the learner's own code.
    if (milestones && !loaded && compile === null) {
      const now = milestones.flatMap((m, mi) => (m.tests.every(t => out[t]?.verdict === 'pass') ? [mi] : []));
      if (now.length) progress.milestonesReached(id, now);
    }
    if (summary.kind === 'solved') progress.exerciseSolved(id);
    else if (summary.kind === 'assisted') progress.exerciseAssisted(id);
    else if (countsAsAttempt(summary)) progress.exerciseAttempted(id);
    // 'unavailable' and 'cancelled' record nothing: the code was not judged.
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); check(); return; }
    // Tab indents; Escape first lets the next Tab move focus on (no keyboard trap).
    if (e.key === 'Escape') { tabLeaves.current = true; return; }
    if (e.key === 'Tab' && tabLeaves.current) { tabLeaves.current = false; return; }
    tabLeaves.current = false;
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const ta = e.currentTarget, a = ta.selectionStart, b = ta.selectionEnd;
      setCode(code.slice(0, a) + '    ' + code.slice(b));
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = a + 4; });
    }
  };
  const passed = outcomes?.filter(r => r?.verdict === 'pass').length ?? 0;
  const stale = checkedCode !== null && checkedCode !== code;
  const lines = code.split('\n').length;
  const summary = status.phase === 'finished' ? status.summary : null;

  return (
    <section className="exercise" id={`ex-${id.replace(/[^a-z0-9]+/gi, '-')}`} aria-label={`Exercise: ${title}`}>
      <div className="exercise-head">
        <span className="exercise-kind"><ListChecks size={15} /> Exercise · {KIND_LABEL[kind]}</span>
        {level && <span className={`ex-level ex-level-${level}`}>{level === 'easy' ? 'Easy' : level === 'medium' ? 'Medium' : 'Hard'}</span>}
        {solved ? <span className="badge good">Solved</span> : assisted ? <span className="badge warn">Checked with the solution</span> : attempted ? <span className="badge warn">Attempted</span> : null}
      </div>
      <h3 className="exercise-title">{title}</h3>
      <div className="para"><Inline text={task} /></div>
      <p className="small muted ex-rule">
        Solved when your program passes all {tests.length} test{tests.length === 1 ? '' : 's'}{noWarnings ? ' and compiles without warnings' : ''}.
        {harness ? ' Some tests call your functions directly with other values, so printing the expected text is not enough.' : ''}
        {requires?.length ? ' The output cannot change with input here, so the check also looks for what the task asks you to use.' : ''}
        {' '}Hints never affect this; loading the reference solution into your editor does.
      </p>
      {milestones && <div className="ex-milestones">
        <p><b>Milestones</b> <span className="muted small">{reached.length} of {milestones.length} reached · build the program step by step; each Check updates the list</span></p>
        <ol>{milestones.map((m, mi) => (
          <li key={mi} className={reached.includes(mi) ? 'done' : ''}>{reached.includes(mi) ? <Check size={13} aria-label="reached" /> : <span className="ms-dot" aria-hidden />} {m.title}
            <small className="muted"> · test{m.tests.length === 1 ? '' : 's'} {m.tests.map(t => t + 1).join(', ')}</small></li>
        ))}</ol>
      </div>}
      <div className="editor">
        <div className="editor-bar">
          <span className="filename">main.c{code !== starter && <span className="edited"> • edited</span>}{loaded && <span className="edited"> • reference solution loaded</span>}</span>
          <button className="ghost" onClick={resetToStarter} disabled={code === starter && !loaded} title="Restore the starting code"><RotateCcw size={14} /> <span className="lbl">Reset</span></button>
          {checking
            ? <button className="run stop" onClick={() => abort.current?.abort()}>Stop</button>
            : <button className="run" onClick={check} disabled={!expected} title="Run every test case (Ctrl+Enter)"><Play size={14} fill="currentColor" /> Check</button>}
        </div>
        <div className="editor-body">
          <div className="gutter" aria-hidden>{Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}</div>
          <div className="code-scroll"><div className="code-layer">
            <pre aria-hidden><Highlighted code={code} />{'\n'}</pre>
            <textarea value={code} onChange={e => setCode(e.target.value)} onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" wrap="off" aria-label={`Code for the exercise: ${title}. Tab indents; press Escape, then Tab, to leave the editor.`} />
          </div></div>
        </div>
        <div className="output-region" aria-live="polite" aria-busy={checking}>
          {checking && <div className="out-status muted"><span>{status.done === 0 ? 'Compiling…' : `Running the tests: ${status.done} of ${tests.length} done`}</span>
            <progress max={tests.length} value={status.done} aria-label="Tests completed" /></div>}
          {compileError && <div className="ex-results"><p className="ex-fail"><X size={14} /> It does not compile yet, so no test was run. The first error is usually the one to fix.</p><pre className="terminal">{compileError}</pre></div>}
          {summary?.kind === 'unavailable' && <div className="ex-results"><p className="ex-stale"><CircleHelp size={14} /> The tests could not be finished: {summary.message} This is not counted against you. Results so far are kept below; press Check to try again.</p></div>}
          {summary?.kind === 'cancelled' && <div className="ex-results"><p className="ex-stale">Stopped after {summary.done} of {summary.total} tests. Nothing was recorded.</p></div>}
          {warnings && !compileError && <div className="ex-results"><p className={noWarnings ? 'ex-fail' : 'ex-stale'}>{noWarnings ? <X size={14} /> : null} Compiler warnings{noWarnings ? ': this exercise requires a build without any' : ''}</p><pre className="terminal">{warnings}</pre></div>}
          {outcomes && !compileError && <div className="ex-results">
            {stale && <p className="ex-stale">These results are for an earlier version of your code. Check again.</p>}
            <p className={passed === tests.length ? 'ex-pass' : 'ex-fail'}>{passed === tests.length ? <Check size={14} /> : <X size={14} />} {passed} of {tests.length} test{tests.length === 1 ? '' : 's'} passed</p>
            {summary?.kind === 'solved' && !stale && <p className="ex-pass"><Check size={14} /> Solved: your program passes every test. This exercise now counts as complete.</p>}
            {summary?.kind === 'assisted' && !stale && <p className="ex-stale">Every test passes, but the reference solution is loaded in this editor, so this is recorded as “checked with the solution”, not solved. Press Reset and write it yourself, or “Restore my code” to continue your own version.</p>}
            {summary?.kind === 'warnings' && !stale && (summary.serious?.length
              ? <p className="ex-stale">Every test passes, but gcc reports a problem that makes the program wrong even though the output matches: {summary.serious.join('; ')}. Not solved yet.</p>
              : <p className="ex-stale">Every test passes, but the program compiles with warnings, which this exercise asks you to fix. Not solved yet.</p>)}
            {summary?.kind === 'requirement' && !stale && <div className="ex-stale"><p>The output is right, but the task asks the code itself to do the work. Not solved yet:</p><ul>{summary.unmet.map((m, i) => <li key={i}><Inline text={m} /></li>)}</ul></div>}
            {outcomes.map((r, i) => r === null ? (
              <p key={i} className="ex-test pending muted small">· {testLabel(tests[i], i)}: {checking ? 'waiting' : 'not run'}</p>
            ) : (
              <details key={i} className={`ex-test ${r.verdict === 'pass' ? 'pass' : 'fail'}`} open={r.verdict !== 'pass'}>
                <summary>{r.verdict === 'pass' ? '✓' : '✗'} {testLabel(tests[i], i)}: {r.why}</summary>
                {r.verdict !== 'pass' && <div className="ex-diff">
                  <div><b>Expected output</b><DiffPre text={r.expected} line={r.diff?.line ?? 0} label="expected" /></div>
                  <div><b>Your output</b><DiffPre text={r.actual ?? ''} line={r.diff?.line ?? 0} label="your output" /></div>
                  {r.diff && r.diff.line > 0 && <p className="small ex-diff-at">First difference: line {r.diff.line}, column {r.diff.col}.</p>}
                  {r.stderr && <div><b>Error output (stderr)</b><pre className="terminal">{r.stderr}</pre></div>}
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
        <p className="small muted">The reference solution. Reading it or running it in the separate editor does not change your progress. Loading it into your editor does: while it is there, a pass is recorded as “checked with the solution”.</p>
        {explain && <p><b>How it works.</b> <Inline text={explain} /></p>}
        <div className="exercise-help">
          <button className="ghost" onClick={() => setRunSolution(r => !r)} aria-expanded={runSolution}><Play size={14} /> {runSolution ? 'Close the solution editor' : 'Run it in a separate editor'}</button>
          <button className="ghost" onClick={loadSolution} disabled={loaded && code === solution}>Load it into my editor</button>
        </div>
        {runSolution
          ? <CodeEditor id={`${id}:solution`} lessonId="solution" initialCode={solution} initialStdin={solutionStdin ?? tests[0]?.stdin ?? ''} initialArgs={tests[0]?.args ?? ''} track={false} />
          : <pre className="codeblock-pre"><Highlighted code={solution} /></pre>}
      </div>}
    </section>
  );
}

/**
 * Questions with instant feedback and an explanation for every choice.
 * Passing rule: every question answered correctly. A wrong FIRST pick puts the question on the review list of the
 * progress page; it leaves that list only when answered right at the first pick in a later attempt ("Try again").
 */
export function QuizBlock({ id, title, questions }: { id: string; title: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const first = useRef<(boolean | null)[]>(questions.map(() => null));
  const prog = useProgress();
  const done = prog.quizzes.includes(id);
  const missed = prog.missed[id] ?? [];
  const right = picked.filter((p, i) => p === questions[i].answer).length;
  const all = picked.every(p => p !== null);
  useEffect(() => { if (all && right === questions.length) progress.quizPassed(id); }, [all, right, questions.length, id]);
  const pick = (qi: number, oi: number) => {
    if (first.current[qi] === null) {
      first.current[qi] = oi === questions[qi].answer;
      progress.quizAnswered(id, qi, first.current[qi]!);
    }
    setPicked(ps => ps.map((x, i) => (i === qi ? oi : x)));
  };
  const firstRight = first.current.filter(Boolean).length, answered = first.current.filter(x => x !== null).length;
  const retry = () => { first.current = questions.map(() => null); setPicked(questions.map(() => null)); };
  return (
    <section className="quiz" aria-label={`Quiz: ${title}`} id={`quiz-${id.replace(/[^a-z0-9]+/gi, '-')}`}>
      <div className="exercise-head"><span className="exercise-kind"><CircleHelp size={15} /> Check your understanding</span>{done && <span className="badge good">Passed</span>}</div>
      <h3 className="exercise-title">{title}</h3>
      <p className="small muted">Passed when every question is answered correctly. Questions you get wrong at the first try are kept on your progress page for review{missed.length ? ` (here: ${missed.length})` : ''}.</p>
      <ol className="quiz-list">
        {questions.map((q, qi) => {
          const p = picked[qi];
          return (
            <li key={qi} className="quiz-q">
              {missed.includes(qi) && p === null && <p className="small quiz-review">To review: you missed this one before.</p>}
              <div className="para"><Inline text={q.q} /></div>
              {q.code && <pre className="codeblock-pre"><Highlighted code={q.code} /></pre>}
              {q.stdin && <p className="small muted">Input: <code>{JSON.stringify(q.stdin)}</code></p>}
              <div className="quiz-options" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                {q.options.map((o, oi) => (
                  <button key={oi} role="radio" aria-checked={p === oi}
                    className={`quiz-opt ${p === oi ? (oi === q.answer ? 'right' : 'wrong') : ''} ${p !== null && oi === q.answer ? 'is-answer' : ''}`}
                    onClick={() => pick(qi, oi)}>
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
      {all && <p className={right === questions.length ? 'ex-pass' : 'ex-fail'}>{right} of {questions.length} correct{right < questions.length ? ': pick again on the ones marked wrong.' : '.'} {answered === questions.length && <span className="muted">({firstRight} right at the first try.)</span>}</p>}
      {answered > 0 && <p><button className="ghost" onClick={retry}><RotateCcw size={14} /> Try again from the start</button></p>}
    </section>
  );
}
