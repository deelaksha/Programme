'use client';

import { useEffect, useState } from 'react';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';

function useRecorded<T>(id: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`/traces/${encodeURIComponent(id)}.json`).then(r => (r.ok ? r.json() : Promise.reject())).then(d => live && setData(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [id]);
  return { data, failed };
}

/** Source code next to what the preprocessor turned it into (recorded with gcc -E -P). */
export function ExpandView({ id, title, code, explain }: { id: string; title: string; code: string; explain?: string }) {
  const { data, failed } = useRecorded<{ expanded: string; cmd: string; env: string }>(id);
  return (
    <section className="viz buildview" aria-label={title}>
      <div className="codetrace-title"><b>{title}</b> <span className="badge">recorded with gcc -E</span></div>
      {explain && <p className="small"><Inline text={explain} /></p>}
      <div className="buildview-grid">
        <div><div className="exprlab-h">What you write</div><pre className="codetrace-code bv-pre" tabIndex={0}><code><Highlighted code={code} /></code></pre></div>
        <div><div className="exprlab-h">What the compiler proper receives</div>
          {data ? <pre className="codetrace-code bv-pre" tabIndex={0}><code><Highlighted code={data.expanded} /></code></pre>
            : <p className="muted small">{failed ? 'The recorded output could not be loaded.' : 'Loading…'}</p>}
        </div>
      </div>
      {data && <p className="small muted">Produced by <code>{data.cmd}</code> ({data.env}); <code>-P</code> omits the line markers.</p>}
    </section>
  );
}

/** A program split over several files, with the command that builds it and its recorded output. */
export function FilesView({ id, title, files, explain }: { id: string; title: string; files: { name: string; code: string }[]; explain?: string }) {
  const { data, failed } = useRecorded<{ out: string; status: number; cmd: string; env: string; transcript?: string }>(id);
  const [tab, setTab] = useState(0);
  return (
    <section className="viz buildview" aria-label={title}>
      <div className="codetrace-title"><b>{title}</b> <span className="badge">built with gcc</span></div>
      {explain && <p className="small"><Inline text={explain} /></p>}
      <div className="bv-tabs" role="tablist" aria-label="Files">
        {files.map((f, i) => <button key={f.name} role="tab" aria-selected={i === tab} className={`chip ${i === tab ? 'on' : ''}`} onClick={() => setTab(i)}>{f.name}</button>)}
      </div>
      <pre className="codetrace-code bv-pre" tabIndex={0} role="tabpanel" aria-label={files[tab].name}><code><Highlighted code={files[tab].code} /></code></pre>
      <div className="exprlab-h">{data?.transcript !== undefined ? 'Terminal' : 'Build and run'}</div>
      {data?.transcript !== undefined ? <>
        <pre className="ct-out bv-term" tabIndex={0} aria-label="Terminal output">{data.transcript.split('\n').map((l, i) => <span key={i} className={l.startsWith('$') ? 'bv-cmd' : ''}>{l}{'\n'}</span>)}</pre>
        <p className="small muted">Recorded with {data.env}, in a folder holding exactly the files above; the temporary path is shortened.</p>
      </> : data ? <>
        <pre className="ct-out">$ {data.cmd}{'\n'}$ ./prog{'\n'}{data.out}{data.status ? `(exit status ${data.status})\n` : ''}</pre>
        <p className="small muted"><Inline text={`Recorded with ${data.env}. Each \`.c\` file is compiled separately into an object file; the linker then joins them ([[linking]]).`} /></p>
      </> : <p className="muted small">{failed ? 'The recorded output could not be loaded.' : 'Loading…'}</p>}
    </section>
  );
}

/** A recorded tool session: the program, then exactly what gdb, a sanitizer or the compiler printed. */
export function ToolView({ id, title, code, explain }: { id: string; title: string; code: string; explain?: string }) {
  const { data, failed } = useRecorded<{ transcript: string; env: string }>(id);
  return (
    <section className="viz buildview" aria-label={title}>
      <div className="codetrace-title"><b>{title}</b> <span className="badge">recorded session</span></div>
      {explain && <p className="small"><Inline text={explain} /></p>}
      <div className="buildview-grid">
        <div><div className="exprlab-h">prog.c</div><pre className="codetrace-code bv-pre" tabIndex={0}><code>{code.split('\n').map((l, i) => <span key={i}><span className="ct-n">{i + 1}</span> <Highlighted code={l} />{'\n'}</span>)}</code></pre></div>
        <div><div className="exprlab-h">Terminal</div>
          {data ? <pre className="ct-out bv-term" tabIndex={0} aria-label="Terminal output">{data.transcript.split('\n').map((l, i) => <span key={i} className={l.startsWith('(gdb)') || l.startsWith('$') ? 'bv-cmd' : ''}>{l}{'\n'}</span>)}</pre>
            : <p className="muted small">{failed ? 'The recorded session could not be loaded.' : 'Loading…'}</p>}
        </div>
      </div>
      {data && <p className="small muted">Recorded with {data.env}; temporary paths and process IDs are shortened.</p>}
    </section>
  );
}
