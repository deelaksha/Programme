'use client';

import { useId, useState } from 'react';
import { COMPARATORS, OPS, apply, compare, menuCall, parseInt32, parseList, sortWith, type CallResult, type Comparator, type OpName } from '@/lib/fnPtrLab';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import st from './FnPtrLab.module.css';

type View = 'calculator' | 'menu' | 'qsort';
const VIEWS: { k: View; label: string }[] = [
  { k: 'calculator', label: 'One pointer: operation' },
  { k: 'menu', label: 'Array of pointers: a menu' },
  { k: 'qsort', label: 'Callback: qsort comparator' },
];

function Fns({ on }: { on?: OpName }) {
  return (
    <div className={st.fns} role="list" aria-label="Functions in the program">
      {OPS.map(o => <div key={o.name} role="listitem" className={`${st.fn} ${on === o.name ? st.on : ''}`} aria-current={on === o.name ? 'true' : undefined}>
        <b>int {o.name}(int a, int b)</b><br />{'{ '}{o.body}{' }'}
      </div>)}
    </div>
  );
}

function CallFlow({ op, a, b, r, via }: { op: OpName; a: number; b: number; r: CallResult; via: string }) {
  return (
    <div aria-live="polite">
      <div className="exprlab-h">The call, step by step</div>
      <ol className={st.flow}>
        <li><Inline text={`\`${via}\` is evaluated first: it yields the address stored in the pointer, which is the address of \`${op}\`.`} /></li>
        <li><Inline text={`The arguments are evaluated and **copied** into the parameters of \`${op}\`: \`a = ${a}\`, \`b = ${b}\` ([[pass-by-value]]).`} /></li>
        <li><Inline text={`\`${op}\` runs: \`${OPS.find(o => o.name === op)!.body.replace(/\ba\b/, String(a)).replace(/\bb\b/, String(b))}\``} /></li>
        {r.ok
          ? <li><Inline text={`It returns **${r.value}**, which becomes the value of the whole call expression: \`result = ${r.value}\`.`} /></li>
          : <li className="bit-warn" role="alert"><b>Undefined behaviour:</b> <Inline text={r.ub} /> The lab does not show a value, because C does not define one.</li>}
      </ol>
    </div>
  );
}

const Code = ({ code }: { code: string }) => <pre className="al-code"><code><Highlighted code={code} /></code></pre>;

function useInt(initial: string) {
  const [text, set] = useState(initial);
  return { text, set, v: parseInt32(text) };
}

/** Function pointers: one pointer, a table of pointers, and a qsort callback. */
export function FnPtrLab({ preset = 'calculator' }: { preset?: string }) {
  const uid = useId();
  const [view, setView] = useState<View>((VIEWS.find(v => v.k === preset)?.k) ?? 'calculator');
  const [op, setOp] = useState<OpName>('add');
  const a = useInt('10'), b = useInt('20');
  const choice = useInt('2');
  const [cmp, setCmp] = useState<Comparator>('ascending');
  const [listText, setListText] = useState('5, -2, 9, 0, -7, 3');
  const list = parseList(listText);

  const numbers = (
    <div className={st.inputs}>
      {view === 'menu' && <label>choice (index)<input value={choice.text} onChange={e => choice.set(e.target.value)} aria-invalid={choice.v === null} inputMode="numeric" /></label>}
      <label>first argument<input value={a.text} onChange={e => a.set(e.target.value)} aria-invalid={a.v === null} inputMode="numeric" /></label>
      <label>second argument<input value={b.text} onChange={e => b.set(e.target.value)} aria-invalid={b.v === null} inputMode="numeric" /></label>
    </div>
  );
  const badNums = a.v === null || b.v === null || (view === 'menu' && choice.v === null);

  return (
    <div className="viz">
      <div className="chips" role="group" aria-label="Scenario">
        {VIEWS.map(v => <button key={v.k} className={`chip ${view === v.k ? 'on' : ''}`} aria-pressed={view === v.k} onClick={() => setView(v.k)}>{v.label}</button>)}
      </div>

      {view === 'calculator' && <>
        <div className="exprlab-h" id={`${uid}-op`}>Which function does operation point to?</div>
        <span className="seg" role="group" aria-labelledby={`${uid}-op`}>
          {OPS.map(o => <button key={o.name} className={op === o.name ? 'on' : ''} aria-pressed={op === o.name} onClick={() => setOp(o.name)}>{o.name}</button>)}
        </span>
        {numbers}
        <Code code={`int (*operation)(int, int) = ${op};\nint result = operation(${a.v ?? 'a'}, ${b.v ?? 'b'});`} />
        <div className={st.wire}>
          <div className={st.ptr}><small>int (*)(int, int)</small>operation<br /><b>= &amp;{op}</b></div>
          <div className={st.arrow} aria-hidden>→</div>
          <Fns on={op} />
        </div>
        <p className="small muted"><Inline text={`The pointer holds the address of one function. All four have the same type, \`int (int, int)\`, so any of them can be stored in \`operation\` without a cast. Changing the pointer changes which code the same call line runs.`} /></p>
        {badNums ? <p className="bit-warn">Type two whole numbers between -2147483648 and 2147483647.</p>
          : <CallFlow op={op} a={a.v!} b={b.v!} r={apply(op, a.v!, b.v!)} via="operation" />}
      </>}

      {view === 'menu' && <>
        <Code code={`int (*table[4])(int, int) = { add, subtract, multiply, divide };\nint result = table[${choice.v ?? 'choice'}](${a.v ?? 'a'}, ${b.v ?? 'b'});`} />
        {numbers}
        <div className="exprlab-h">table: an array of 4 function pointers</div>
        <div className={st.table} role="list" aria-label="table">
          {OPS.map((o, i) => <span key={o.name} role="listitem" className={`${st.slot} ${choice.v === i ? st.on : ''}`}>table[{i}] → {o.name}</span>)}
        </div>
        {badNums ? <p className="bit-warn">Type whole numbers in every field.</p> : (() => {
          const r = menuCall(choice.v!, a.v!, b.v!);
          return r.op ? <>
            <Fns on={r.op} />
            <CallFlow op={r.op} a={a.v!} b={b.v!} r={r.result} via={`table[${choice.v}]`} />
          </> : <p className="bit-warn" role="alert"><b>Undefined behaviour:</b> <Inline text={(r.result as { ub: string }).ub} /></p>;
        })()}
        <p className="small muted"><Inline text="A menu number picks the function by **index** instead of by a chain of `if`/`switch`. Adding an operation means adding one function and one table entry." /></p>
      </>}

      {view === 'qsort' && <>
        <div className="exprlab-h" id={`${uid}-c`}>Comparator passed to qsort</div>
        <span className="seg" role="group" aria-labelledby={`${uid}-c`}>
          {(Object.keys(COMPARATORS) as Comparator[]).map(k => <button key={k} className={cmp === k ? 'on' : ''} aria-pressed={cmp === k} onClick={() => setCmp(k)}>{COMPARATORS[k].fn}</button>)}
        </span>
        <div className={st.inputs}><label>int v[] = (up to 12 values)<input className={st.wide} value={listText} onChange={e => setListText(e.target.value)} aria-invalid={list === null} /></label></div>
        <Code code={`${COMPARATORS[cmp].code}\n\nqsort(v, n, sizeof v[0], ${COMPARATORS[cmp].fn});`} />
        {list === null ? <p className="bit-warn">Type 1 to 12 whole numbers separated by commas.</p> : <div aria-live="polite">
          <div className="exprlab-h">What qsort asks, and what the callback answers</div>
          <p className="small"><Inline text={`\`qsort\` knows nothing about \`int\`. Whenever it must decide the order of two elements, it calls back \`${COMPARATORS[cmp].fn}(&v[i], &v[j])\` and looks only at the **sign** of the answer. Some of the questions it may ask:`} /></p>
          <table className="ct-vars"><thead><tr><th scope="col">call</th><th scope="col">returns</th><th scope="col">meaning</th></tr></thead><tbody>
            {list.slice(0, 4).flatMap((x, i) => list.slice(i + 1, i + 2).map(y => {
              const s = compare(cmp, x, y);
              return <tr key={i}><td><code>{COMPARATORS[cmp].fn}(&amp;{x}, &amp;{y})</code></td><td className="mono">{s}</td><td>{s < 0 ? `${x} goes before ${y}` : s > 0 ? `${x} goes after ${y}` : 'equal: either order'}</td></tr>;
            }))}
          </tbody></table>
          <div className="exprlab-h">After qsort ({COMPARATORS[cmp].meaning})</div>
          <div className="ct-cells" role="list">{sortWith(cmp, list).map((v, i) => <span key={i} role="listitem" className="ct-cell"><small>[{i}]</small><b>{v}</b></span>)}</div>
          <p className="small muted"><Inline text="Which pairs `qsort` compares, and how many times, is up to the library; only the final order is defined. When the comparator says two elements are equal, their relative order is **unspecified** (qsort is not stable), which is why `cmp_absolute` breaks ties itself." /></p>
        </div>}
      </>}
    </div>
  );
}
