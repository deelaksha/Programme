'use client';

import { useEffect, useMemo, useState } from 'react';
import { CircleCheck, CircleX, Hammer, Info, RotateCcw, SkipForward } from 'lucide-react';
import { fingerprint, SCENARIOS, STAGE_COMMANDS, STAGES, type LabFiles } from '@/lib/buildLab';
import type { BuildLabResult, BuildLabStage } from '@/lib/runner/local.mjs';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';

type Recorded = { env: { gcc: string; binutils: string; platform: string }; scenarios: Record<string, { fp: string; result: Extract<BuildLabResult, { stage: 'build' }> }> };
type Shown = { source: 'live' | 'recorded'; result: Extract<BuildLabResult, { stage: 'build' }> };
const FILE_NAMES: (keyof LabFiles)[] = ['main.c', 'math_utils.c', 'math_utils.h'];

/** nm's one-letter symbol types, as the lab explains them. */
const NM: Record<string, string> = {
  T: 'function defined here (text section)', t: 'function defined here, local to this file (static)',
  D: 'variable defined here, with an initial value', d: 'local (static) variable with an initial value',
  B: 'variable defined here, zero-initialised (bss)', b: 'local (static) zero-initialised variable',
  U: 'used here, defined in another file or library', R: 'read-only data', r: 'local read-only data', W: 'weak symbol', w: 'weak symbol, may stay undefined',
};

function NmOutput({ text }: { text: string }) {
  return (
    <pre className="bl-term" tabIndex={0}>{text.split('\n').filter(Boolean).map((l, i) => {
      const m = /^([0-9a-f ]{16}) ([A-Za-z]) (.+)$/.exec(l);
      if (!m) return <span key={i}>{l}{'\n'}</span>;
      return <span key={i} className={`bl-sym bl-sym-${m[2] === 'U' ? 'u' : /[a-z]/.test(m[2]) ? 'local' : 'def'}`} title={NM[m[2]] ?? ''}>{m[1]} <b>{m[2]}</b> {m[3]}{'  '}<span className="bl-sym-note">{NM[m[2]] ? `← ${NM[m[2]]}` : ''}</span>{'\n'}</span>;
    })}</pre>
  );
}

function RunView({ r }: { r: BuildLabStage['runs'][number] }) {
  const ok = r.exit === 0;
  const text = (r.stdout + r.stderr).trimEnd();
  const isNm = r.command.startsWith('nm ');
  return (
    <div className="bl-run">
      <div className="bl-cmd"><code>$ {r.command.replace(/ -std=c17 -Wall -Wextra -fdiagnostics-color=never/, ' -std=c17 -Wall -Wextra').replace(' -W ', ' ')}</code>
        <span className={`badge ${ok ? 'good' : 'bad'}`}>{ok ? <CircleCheck size={12} /> : <CircleX size={12} />} exit {r.exit ?? '–'}{r.signal ? ` (${r.signal})` : ''}{r.timedOut ? ' (time limit)' : ''}</span></div>
      {text ? (isNm && ok ? <NmOutput text={text} /> : <pre className={`bl-term ${ok ? '' : 'bad'}`} tabIndex={0}>{text}</pre>)
        : <p className="small muted bl-silent">(no output: the tool succeeded silently)</p>}
    </div>
  );
}

function FileView({ name, f }: { name: string; f: { lines: number; text: string; cut: boolean } }) {
  const [all, setAll] = useState(false);
  const lines = f.text.split('\n');
  const tail = name.endsWith('.i') && !all ? lines.slice(-30).join('\n') : f.text;
  return (
    <div className="bl-file">
      <div className="exprlab-h">{name} <small className="muted">({f.lines} lines{f.cut ? ', the end shown' : ''})</small>
        {name.endsWith('.i') && <button className="ghost" onClick={() => setAll(a => !a)}>{all ? 'Show only the end' : 'Show the whole file'}</button>}</div>
      {name.endsWith('.i') && !all && <p className="small muted">The last 30 lines: everything above them was pasted in by <code>#include &lt;stdio.h&gt;</code> and <code>#include &quot;math_utils.h&quot;</code>.</p>}
      <pre className="bl-term bl-src" tabIndex={0}>{name.endsWith('.s') ? tail : <Highlighted code={tail} />}</pre>
    </div>
  );
}

export function BuildLab() {
  const [scenario, setScenario] = useState(SCENARIOS[0].id);
  const sc = SCENARIOS.find(s => s.id === scenario)!;
  const [files, setFiles] = useState<LabFiles>(sc.files);
  const [linkUtils, setLinkUtils] = useState(sc.linkUtils);
  const [tab, setTab] = useState<keyof LabFiles>('main.c');
  const [stage, setStage] = useState(0);
  const [recorded, setRecorded] = useState<Recorded | null>(null);
  const [live, setLive] = useState<{ fp: string; result: Shown['result'] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => { fetch('/buildlab/recorded.json').then(r => (r.ok ? r.json() : null)).then(setRecorded, () => setRecorded(null)); }, []);

  const fp = fingerprint(files, linkUtils);
  const edited = fp !== fingerprint(sc.files, sc.linkUtils);
  // What to show: a live build of exactly these files, else the recording of this scenario if the files are unchanged.
  const shown: Shown | null = useMemo(() => {
    if (live && live.fp === fp) return { source: 'live', result: live.result };
    const rec = recorded?.scenarios[scenario];
    if (rec && !edited && rec.fp === fp) return { source: 'recorded', result: rec.result };
    return null;
  }, [live, fp, recorded, scenario, edited]);

  function pick(id: string) {
    const s = SCENARIOS.find(x => x.id === id)!;
    setScenario(id); setFiles(s.files); setLinkUtils(s.linkUtils); setNote(null);
    // open the first stage that fails, where the lesson of the scenario is
    const rec = recorded?.scenarios[id]?.result;
    const bad = rec ? STAGES.findIndex(st => rec.stages.find(x => x.stage === st.id)?.runs.some(r => r.exit !== 0)) : -1;
    setStage(bad > 0 ? bad : 0);
  }

  async function buildLive() {
    setBusy(true); setNote(null);
    try {
      const res = await fetch('/api/build', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ files, linkUtils }) });
      const r = (await res.json()) as BuildLabResult;
      if (r.stage === 'build') setLive({ fp, result: r });
      else setNote(r.message);
    } catch { setNote('Could not reach the build service. Check your connection and try again.'); }
    setBusy(false);
  }

  const st = STAGES[stage];
  const stResult = shown?.result.stages.find(x => x.stage === st.id);
  const status = (id: string) => {
    if (!shown) return 'unknown';
    if (id === 'source') return 'ok';
    const x = shown.result.stages.find(s => s.stage === id);
    if (!x || x.skipped) return 'skipped';
    return x.runs.every(r => r.exit === 0) ? (x.runs.some(r => /warning:/.test(r.stderr)) ? 'warn' : 'ok') : 'bad';
  };

  return (
    <section className="bl" aria-label="Compile and link lab">
      <div className="bl-top">
        <label className="sx-field"><span>Scenario</span>
          <select value={scenario} onChange={e => pick(e.target.value)} aria-label="Scenario">{SCENARIOS.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
        </label>
        <label className="sx-check"><input type="checkbox" checked={linkUtils} onChange={e => setLinkUtils(e.target.checked)} /> link <code>math_utils.o</code></label>
        <button className="run" onClick={buildLive} disabled={busy}><Hammer size={14} /> {busy ? 'Building…' : 'Build these files'}</button>
        {edited && <button className="ghost" onClick={() => pick(scenario)}><RotateCcw size={14} /> Undo my edits</button>}
      </div>
      <p className="small"><Inline text={sc.what} /></p>

      <div className="bv-tabs" role="tablist" aria-label="Files">
        {FILE_NAMES.map(n => <button key={n} role="tab" aria-selected={tab === n} className={`chip ${tab === n ? 'on' : ''}`} onClick={() => setTab(n)}>{n}{files[n] !== sc.files[n] && ' •'}</button>)}
      </div>
      <textarea className="bl-edit" value={files[tab]} onChange={e => setFiles(f => ({ ...f, [tab]: e.target.value }))} spellCheck={false} rows={Math.min(22, files[tab].split('\n').length + 1)} aria-label={`Edit ${tab}`} wrap="off" />

      {note && <p className="bl-note" role="alert"><Info size={14} /> {note}</p>}
      {shown ? <p className="small muted">{shown.source === 'live'
        ? <>Built just now from the files above, by the site&apos;s runner.</>
        : <><b>Recorded output</b> of this scenario, made with gcc {recorded?.env.gcc} and {recorded?.env.binutils} on {recorded?.env.platform}. It is not a live run.</>}</p>
        : <p className="small muted">{edited ? 'You changed the files: press "Build these files" to see what the tools say about your version.' : 'Loading the recorded build…'}</p>}

      <ol className="bl-stages" aria-label="Build stages">
        {STAGES.map((s, i) => (
          <li key={s.id}><button className={`bl-stage ${i === stage ? 'on' : ''} st-${status(s.id)}`} onClick={() => setStage(i)} aria-current={i === stage ? 'step' : undefined}>
            <span className="bl-n">{s.n}</span> {s.title}
          </button></li>
        ))}
      </ol>

      <div className="bl-panel">
        <h3>{st.n}. {st.title}</h3>
        {st.output && <p className="small"><b>In:</b> <code>{st.input}</code> → <b>Out:</b> <code>{st.output}</code></p>}
        <p><Inline text={st.text} /></p>
        {STAGE_COMMANDS[st.id].length > 0 && <p className="small muted">Commands: {STAGE_COMMANDS[st.id].map((c, i) => <code key={i} className="bl-inline-cmd">{c}</code>)}</p>}
        {st.id === 'source' && FILE_NAMES.map(n => <div key={n} className="bl-file"><div className="exprlab-h">{n}</div><pre className="bl-term bl-src"><Highlighted code={files[n]} /></pre></div>)}
        {st.id !== 'source' && shown && (stResult?.skipped
          ? <p className="bl-skip"><SkipForward size={14} /> Not run: {stResult.skipped}.</p>
          : <>
            {stResult?.runs.map((r, i) => <RunView key={i} r={r} />)}
            {stResult?.files && Object.entries(stResult.files).map(([n, f]) => <FileView key={n} name={n} f={f} />)}
          </>)}
        {st.id === 'executable' && shown && !stResult?.skipped && <p className="small muted">Only the symbols of your own files matter here: the rest are added by the C startup code.</p>}
        {(status(st.id) === 'bad' || (stage === STAGES.length - 1 && status('run') === 'ok')) && <div className="note info bl-look"><Inline text={sc.look} /></div>}
        <div className="bl-nav">
          <button className="ghost" disabled={stage === 0} onClick={() => setStage(stage - 1)}>← Previous stage</button>
          <button className="ghost" disabled={stage === STAGES.length - 1} onClick={() => setStage(stage + 1)}>Next stage →</button>
        </div>
      </div>
    </section>
  );
}
