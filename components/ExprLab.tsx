'use client';

import { useMemo, useState } from 'react';
import { evaluate, parenthesize, show, type Node, type Outcome, type Step } from '@/lib/cexpr';
import { CodeEditor } from './CodeEditor';
import { Inline } from './Inline';
import { StepControls } from './StepControls';

type Preset = { label: string; decls: string; expr: string };

/** Starting points for each lesson page; learners can type anything after that. */
export const EXPR_PRESETS: Record<string, Preset[]> = {
  arithmetic: [
    { label: '5 + 2', decls: '', expr: '5 + 2' }, { label: '5 / 2', decls: '', expr: '5 / 2' }, { label: '5 % 2', decls: '', expr: '5 % 2' },
    { label: '5.0 / 2', decls: '', expr: '5.0 / 2' }, { label: '-5 / 2', decls: '', expr: '-5 / 2' }, { label: '-5 % 2', decls: '', expr: '-5 % 2' },
    { label: '5 / -2', decls: '', expr: '5 / -2' }, { label: "'a' + 1", decls: '', expr: "'a' + 1" },
    { label: 'mixed types', decls: 'int n = 7; double d = 2.0;', expr: 'n / 2 + n / d' },
    { label: 'char + char', decls: 'unsigned char c = 200;', expr: 'c + c' },
    { label: 'divide by zero', decls: 'int x = 10, y = 0;', expr: 'x / y' },
    { label: 'overflow', decls: 'int big = 2147483647;', expr: 'big + 1' },
  ],
  assignment: [
    { label: 'a += 5', decls: 'int a = 10;', expr: 'a += 5' }, { label: 'chained', decls: 'int a, b, c;', expr: 'a = b = c = 10' },
    { label: 'x *= 2 + 3', decls: 'int x = 4;', expr: 'x *= 2 + 3' }, { label: 'narrowing', decls: 'unsigned char u = 0;', expr: 'u = 300' },
    { label: 'int = double', decls: 'int i = 0;', expr: 'i = 3.99' }, { label: 'c += c', decls: 'unsigned char c = 200;', expr: 'c += c' },
    { label: 'x <<= 3', decls: 'int x = 5;', expr: 'x <<= 3' }, { label: 'flags |= 4', decls: 'unsigned flags = 1;', expr: 'flags |= 4' },
  ],
  incdec: [
    { label: 'a = i++', decls: 'int i = 5; int a = 0;', expr: 'a = i++' }, { label: 'b = ++i', decls: 'int i = 5; int b = 0;', expr: 'b = ++i' },
    { label: 'both in order', decls: 'int i = 5; int a = 0, b = 0;', expr: 'a = i++, b = ++i' }, { label: 'i--', decls: 'int i = 5;', expr: 'i--' },
    { label: '++c past 127', decls: 'char c = 127;', expr: '++c' }, { label: 'i = i++', decls: 'int i = 5;', expr: 'i = i++' },
    { label: 'i++ + i++', decls: 'int i = 5;', expr: 'i++ + i++' }, { label: 'i++ + i', decls: 'int i = 5;', expr: 'i++ + i' },
  ],
  relational: [
    { label: '5 > 3', decls: '', expr: '5 > 3' }, { label: 'chain 5 > 3 > 1', decls: '', expr: '5 > 3 > 1' },
    { label: '-1 < 1u', decls: '', expr: '-1 < 1u' }, { label: '0.1 + 0.2 == 0.3', decls: '', expr: '0.1 + 0.2 == 0.3' },
    { label: "'a' < 'b'", decls: '', expr: "'a' < 'b'" }, { label: 'mixed int/double', decls: 'int i = 3; double d = 3.0;', expr: 'i == d' },
    { label: 'range check', decls: 'int x = 15;', expr: '10 <= x && x <= 20' },
  ],
  logical: [
    { label: 'x > 5 && y < 10', decls: 'int x = 7, y = 3;', expr: 'x > 5 && y < 10' }, { label: 'short circuit', decls: 'int n = 0, total = 50;', expr: 'n != 0 && total / n > 3' },
    { label: '|| skips', decls: 'int i = 0;', expr: '1 || ++i' }, { label: '!!42', decls: '', expr: '!!42' },
    { label: '&& vs &', decls: '', expr: '(1 && 2) == (1 & 2)' }, { label: 'a || b && c', decls: 'int a = 0, b = 1, c = 0;', expr: 'a || b && c' },
  ],
  conditional: [
    { label: 'max', decls: 'int a = 7, b = 12, m = 0;', expr: 'm = a > b ? a : b' }, { label: 'nested', decls: 'int t = 25;', expr: 't < 10 ? 1 : t < 25 ? 2 : 3' },
    { label: 'safe divide', decls: 'int n = 0, total = 50;', expr: 'n ? total / n : 0' }, { label: 'common type', decls: 'int x = 1;', expr: 'x ? 1 : 2.5' },
    { label: 'unsigned arm', decls: 'int x = -5;', expr: 'x < 0 ? -1 : 0u' },
  ],
  other: [
    { label: 'sizeof(int)', decls: '', expr: 'sizeof(int)' }, { label: 'sizeof i++', decls: 'int i = 1;', expr: 'sizeof i++' },
    { label: 'comma', decls: 'int x = 0;', expr: 'x = (1, 2)' }, { label: 'cast before /', decls: 'int a = 7, b = 2;', expr: '(double)a / b' },
    { label: 'cast after /', decls: 'int a = 7, b = 2;', expr: '(double)(a / b)' }, { label: '(char)300', decls: '', expr: '(char)300' },
  ],
  precedence: [
    { label: '2 + 3 * 4', decls: '', expr: '2 + 3 * 4' }, { label: '(2 + 3) * 4', decls: '', expr: '(2 + 3) * 4' }, { label: '10 - 5 - 2', decls: '', expr: '10 - 5 - 2' },
    { label: 'a = b = c = 10', decls: 'int a, b, c;', expr: 'a = b = c = 10' }, { label: '1 | 2 & 4', decls: '', expr: '1 | 2 & 4' },
    { label: 'a + b << 2', decls: 'int a = 6, b = 3;', expr: 'a + b << 2' }, { label: 'x > 5 && y < 10', decls: 'int x = 7, y = 3;', expr: 'x > 5 && y < 10' },
    { label: 'a & 2 == 2', decls: 'int a = 6;', expr: 'a & 2 == 2' }, { label: '-x++', decls: 'int x = 4;', expr: '-x++' },
  ],
  playground: [
    { label: '1 | 2', decls: '', expr: '1 | 2' }, { label: '5 & 3', decls: '', expr: '5 & 3' }, { label: '5 ^ 3', decls: '', expr: '5 ^ 3' }, { label: '~5', decls: '', expr: '~5' },
    { label: '1 << 4', decls: '', expr: '1 << 4' }, { label: '16 >> 2', decls: '', expr: '16 >> 2' }, { label: '5 + 3 * 2', decls: '', expr: '5 + 3 * 2' },
    { label: '(5 + 3) * 2', decls: '', expr: '(5 + 3) * 2' }, { label: '5 > 3 && 2 < 4', decls: '', expr: '5 > 3 && 2 < 4' },
    { label: 'a += 5', decls: 'int a = 1;', expr: 'a += 5' }, { label: 'x = a > b ? a : b', decls: 'int a = 4, b = 9, x = 0;', expr: 'x = a > b ? a : b' },
    { label: '(uint8_t)300', decls: '', expr: '(uint8_t)300' }, { label: '0x81 << 8 | 0x00', decls: '', expr: '0x81 << 8 | 0x00' },
    { label: '(double)7 / 2', decls: '', expr: '(double)7 / 2' }, { label: 'sizeof(long) * 2', decls: '', expr: 'sizeof(long) * 2' },
    { label: 'comma: (x = 3, x + 1)', decls: 'int x = 0;', expr: '(x = 3, x + 1)' }, { label: 'short-circuit: a && b++', decls: 'int a = 0, b = 1;', expr: 'a && b++' },
    { label: '-1 < 1u', decls: '', expr: '-1 < 1u' }, { label: 'UB: i++ + i++', decls: 'int i = 0;', expr: 'i++ + i++' }, { label: 'UB: INT_MAX + 1', decls: 'int big = 2147483647;', expr: 'big + 1' },
  ],
};

const OP_LABEL = (n: Node) => n.k === 'lit' ? n.src : n.k === 'var' ? n.name : n.k === 'unary' ? `unary ${n.op}` : n.k === 'pre' ? `prefix ${n.op}` : n.k === 'post' ? `postfix ${n.op}`
  : n.k === 'cast' ? `(${n.to.name})` : n.k === 'sizeof' ? 'sizeof' : n.k === 'cond' ? '?:' : n.k === 'comma' ? ',' : n.op;
const kids = (n: Node): Node[] => n.k === 'unary' || n.k === 'pre' || n.k === 'post' || n.k === 'cast' ? [n.a] : n.k === 'sizeof' ? (n.a ? [n.a] : [])
  : n.k === 'bin' || n.k === 'assign' || n.k === 'comma' ? [n.a, n.b] : n.k === 'cond' ? [n.c, n.a, n.b] : [];

function Tree({ n, steps, upto, current }: { n: Node; steps: Step[]; upto: number; current: number }) {
  const mine = steps.slice(0, upto + 1).filter(s => s.node === n.id && s.value);
  const last = mine[mine.length - 1];
  const everyStep = steps.some(s => s.node === n.id);
  const cls = `et-node ${current === n.id ? 'on' : ''} ${!everyStep ? 'skipped' : ''} ${last ? 'done' : ''}`;
  const c = kids(n);
  return (
    <li>
      <span className={cls}>
        <code className="et-op">{OP_LABEL(n)}</code>
        {last?.value ? <span className="et-val"> = <b>{show(last.value).text}</b> <small>{last.value.t.name}</small></span>
          : !everyStep ? <small className="et-skip"> not evaluated</small> : null}
      </span>
      {c.length > 0 && <ul>{c.map(k => <Tree key={k.id} n={k} steps={steps} upto={upto} current={current} />)}</ul>}
    </li>
  );
}

const TAG_LABEL: Record<string, string> = { promote: 'promotion', convert: 'conversion', impl: 'implementation-defined', skip: 'not evaluated', store: 'write', seq: 'sequence point' };

/** The expression lab: type C declarations and an expression; see tokens, grouping, the tree, every step and the result. */
export function ExprLab({ preset = 'playground' }: { preset?: string }) {
  const presets = EXPR_PRESETS[preset] ?? EXPR_PRESETS.playground;
  const [decls, setDecls] = useState(presets[0].decls);
  const [expr, setExpr] = useState(presets[0].expr);
  const [k, setK] = useState(0);
  const [verify, setVerify] = useState(false);
  const r: Outcome = useMemo(() => evaluate(decls, expr), [decls, expr]);
  const steps = r.steps ?? [];
  const at = Math.min(k, Math.max(0, steps.length - 1));
  const pick = (p: Preset) => { setDecls(p.decls); setExpr(p.expr); setK(0); };
  const status = r.ok ? (r.impl ? ['warn', 'implementation-defined: gcc result shown'] : ['good', 'defined by C17'])
    : r.stage === 'ub' ? ['bad', 'undefined behaviour: no result'] : r.stage === 'unsupported' ? ['plain', 'not supported here'] : ['bad', r.stage === 'syntax' ? 'syntax error' : 'type error'];

  return (
    <div className="viz exprlab">
      <div className="chips" role="group" aria-label="Examples">
        {presets.map(p => <button key={p.label} className={`chip ${p.decls === decls && p.expr === expr ? 'on' : ''}`} onClick={() => pick(p)}><code>{p.label}</code></button>)}
      </div>
      <div className="exprlab-in">
        <label>Variables <input value={decls} onChange={e => { setDecls(e.target.value); setK(0); }} placeholder="int a = 5, b = 3; unsigned char c = 200;" spellCheck={false} /></label>
        <label>Expression <input value={expr} onChange={e => { setExpr(e.target.value); setK(0); }} placeholder="a + b * 2" spellCheck={false} aria-describedby="exprlab-status" /></label>
      </div>
      <p className="small muted">Model: gcc on x86-64 Linux (int 32 bits, long 64, plain char signed, IEEE 754). Supported: arithmetic, comparison, logical, bitwise, assignment, ++/--, ?:, comma, casts and sizeof on scalar variables.</p>

      <div id="exprlab-status" aria-live="polite">
        <p><span className={`badge ${status[0]}`}>{status[1]}</span>{' '}
          {r.ok ? <span className="mono">{r.type.name} result = <b>{show(r.value).text}</b>{r.value.t.kind !== 'float' && <span className="muted"> ({show(r.value).hex})</span>}</span>
            : <Inline text={r.message} />}
        </p>
        {r.ok && r.initNotes.length > 0 && <p className="small"><b>While initialising:</b> {r.initNotes.join('; ')}</p>}
      </div>

      {r.tree && <>
        <div className="exprlab-row">
          <div>
            <div className="exprlab-h">Tokens</div>
            <div className="et-tokens">{r.tokens!.map((t, i) => <code key={i} className={`et-tok k-${t.k}`} title={t.k}>{t.s}</code>)}</div>
            <div className="exprlab-h">Grouping (precedence and associativity)</div>
            <code className="et-group">{parenthesize(r.tree)}</code>
            <div className="exprlab-h">Expression tree</div>
            <ul className="et-tree" aria-label="Expression tree"><Tree n={r.tree} steps={steps} upto={at} current={steps[at]?.node ?? -1} /></ul>
          </div>
          <div>
            <div className="exprlab-h">Evaluation, step by step</div>
            {steps.length > 0 ? <>
              <StepControls step={at} count={steps.length} onStep={setK} />
              <ol className="et-steps">
                {steps.slice(0, at + 1).map((s, i) => (
                  <li key={i} className={i === at ? 'on' : ''}>
                    {s.tag && <span className={`et-tag t-${s.tag}`}>{TAG_LABEL[s.tag]}</span>} <Inline text={`\`${s.src}\`: ${s.text}`} />
                    {s.value && s.tag !== 'store' && <span className="mono"> → {show(s.value).text}</span>}
                    {s.note && <small className="et-note"><Inline text={s.note} /></small>}
                  </li>
                ))}
              </ol>
              {!r.ok && r.stage === 'ub' && at === steps.length - 1 && <p className="bit-warn">Evaluation stops here: <Inline text={r.message} /></p>}
            </> : <p className="small muted">Nothing to evaluate.</p>}
            {r.vars && r.vars.length > 0 && <>
              <div className="exprlab-h">Variables</div>
              <table className="et-vars"><thead><tr><th>Name</th><th>Type</th><th>Before</th><th>After</th></tr></thead>
                <tbody>{r.vars.map(v => {
                  const b = v.before ? show(v.before) : null, a = v.after ? show(v.after) : null;
                  return <tr key={v.name} className={b?.text !== a?.text ? 'changed' : ''}><td><code>{v.name}</code></td><td>{v.t.name}</td>
                    <td className="mono">{b ? `${b.text}${b.hex ? ` (${b.hex})` : ''}` : 'no value'}</td><td className="mono">{a ? `${a.text}${a.hex ? ` (${a.hex})` : ''}` : 'no value'}</td></tr>;
                })}</tbody></table>
            </>}
          </div>
        </div>
        {r.program && <div className="exprlab-verify">
          <button className="ghost" onClick={() => setVerify(v => !v)} aria-expanded={verify}>{verify ? 'Hide' : 'Check with the real compiler'}: the same expression as a C program</button>
          {verify && <CodeEditor key={r.program} id="lab-expr" lessonId="lab" initialCode={r.program} />}
        </div>}
      </>}
    </div>
  );
}
