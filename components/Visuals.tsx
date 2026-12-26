'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, CaseSensitive, CircleOff, MousePointerClick, Hash, Pi, Ruler, ToggleRight, type LucideIcon } from 'lucide-react';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';
import { BitwiseLab, ConversionLab, FloatEncode, IncludeTrace, MemoryBytes, NumberBases, RangeBuilder, TwosComplement } from './Lab';
import { IntMachine } from './Machine';
import { ExprLab } from './ExprLab';
import { InputLab } from './InputLab';
import { FgetsTrace, PrintfTrace, ScanfTrace } from './Trace';
import dynamic from 'next/dynamic';

// The larger labs load only on the pages that use them.
const loading = () => <p className="muted small">Loading the lab…</p>;
const LayoutLab = dynamic(() => import('./LayoutLab').then(m => m.LayoutLab), { loading });
const HeapLab = dynamic(() => import('./HeapLab').then(m => m.HeapLab), { loading });
const LoopLab = dynamic(() => import('./LoopLab').then(m => m.LoopLab), { loading });
const FlowLab = dynamic(() => import('./FlowLab').then(m => m.FlowLab), { loading });
const ArrayLab = dynamic(() => import('./ArrayLab').then(m => m.ArrayLab), { loading });
const StringLab = dynamic(() => import('./StringLab').then(m => m.StringLab), { loading });
const StorageLab = dynamic(() => import('./StorageLab').then(m => m.StorageLab), { loading });
const DeclLab = dynamic(() => import('./DeclLab').then(m => m.DeclLab), { loading });
const InitLab = dynamic(() => import('./InitLab').then(m => m.InitLab), { loading });
const LvalueLab = dynamic(() => import('./LvalueLab').then(m => m.LvalueLab), { loading });
const FnPtrLab = dynamic(() => import('./FnPtrLab').then(m => m.FnPtrLab), { loading });
const FormatLab = dynamic(() => import('./FormatLab').then(m => m.FormatLab), { loading });
const SearchLab = dynamic(() => import('./SearchLab').then(m => m.SearchLab), { loading });
const ListLab = dynamic(() => import('./ListLab').then(m => m.ListLab), { loading });
const HashLab = dynamic(() => import('./HashLab').then(m => m.HashLab), { loading });
const TreeLab = dynamic(() => import('./TreeLab').then(m => m.TreeLab), { loading });
const SortLab = dynamic(() => import('./SortLab').then(m => m.SortLab), { loading });
const RouteLab = dynamic(() => import('./RouteLab').then(m => m.RouteLab), { loading });
const GraphLab = dynamic(() => import('./GraphLab').then(m => m.GraphLab), { loading });
const VarargLab = dynamic(() => import('./VarargLab').then(m => m.VarargLab), { loading });
const FamLab = dynamic(() => import('./FamLab').then(m => m.FamLab), { loading });
const ImplLab = dynamic(() => import('./ImplLab').then(m => m.ImplLab), { loading });
const IntInspector = dynamic(() => import('./IntInspector').then(m => m.IntInspector), { loading });
const SyntaxExplorer = dynamic(() => import('./SyntaxExplorer').then(m => m.SyntaxExplorer), { loading });

const VIZ_TITLE: Record<string, string> = {
  pipeline: 'From source code to running program', mainAnatomy: 'Anatomy of main()', sizes: 'Size of each type in memory',
  bits: 'Bit explorer', float: 'Float precision visualiser', ascii: 'ASCII table', family: '',
  printfTrace: 'Inside printf, step by step', scanfTrace: 'Inside scanf, step by step', fgetsTrace: 'Inside fgets, step by step',
  numberBases: 'Number systems explorer', memoryBytes: 'Bytes in memory', twosComplement: "Two's complement explorer", rangeBuilder: 'From bits to range',
  intMachine: 'Inside the CPU, step by step', conversionLab: 'Conversion lab', bitwiseLab: 'Bitwise lab: AND, OR, XOR, NOT and shifts', includeTrace: 'From #include to a running program', floatEncode: 'Encoding a floating-point number, step by step', exprLab: 'Expression lab: types, grouping and every evaluation step', inputLab: 'Input buffer lab: what each read consumes and leaves behind',
  layoutLab: 'Struct and union layout builder', heapLab: 'Dynamic memory simulator', loopLab: 'Loop lab: every iteration, step by step', flowLab: 'Control-flow lab: the path through the program',
  arrayLab: 'Array memory lab: 1D, 2D and 3D in row-major order', stringLab: 'String buffer lab: every byte, including the \\0',
  storageLab: 'Storage class lab: what survives between calls',
  declLab: 'Declaration visualiser: reading a declarator step by step',
  initLab: 'Initializer visualiser: explicit, zero and indeterminate values',
  lvalueLab: 'Lvalue lab: which object changes and what value is produced',
  fnPtrLab: 'Function pointer lab: choosing the function at run time',
  varargLab: 'Variable argument lab: walking the extra arguments',
  formatLab: 'Format-string walkthrough: printf, one conversion at a time',
  searchLab: 'Search lab: pointers, windows and comparison counts',
  listLab: 'Linear structures lab: vectors, lists, stacks, queues and rings, step by step',
  hashLab: 'Hash table lab: hashes, buckets, probes and resizing, step by step',
  treeLab: 'Tree lab: search trees, heaps and tries, step by step',
  sortLab: 'Sorting lab: six sorts step by step, counted',
  routeLab: 'Routing table: longest-prefix match in a binary trie, bit by bit',
  graphLab: 'Graph lab: matrix, lists, BFS, DFS and Dijkstra, step by step',
  famLab: 'Flexible array member lab: size and layout of the allocation',
  implLab: 'Build-it-yourself lab: pointers and bytes, step by step',
  syntaxExplorer: 'Syntax explorer: change any part, click any token, run it',
  intInspector: 'Integer inspector: one value, every representation',
};

export function Visual({ name, preset }: { name: string; preset?: string }) {
  const body = (() => {
    switch (name) {
      case 'pipeline': return <Pipeline />;
      case 'mainAnatomy': return <MainAnatomy />;
      case 'sizes': return <Sizes />;
      case 'bits': return <BitExplorer preset={preset} />;
      case 'float': return <FloatViz />;
      case 'ascii': return <Ascii />;
      case 'family': return <Family />;
      case 'printfTrace': return <PrintfTrace />;
      case 'scanfTrace': return <ScanfTrace />;
      case 'fgetsTrace': return <FgetsTrace />;
      case 'numberBases': return <NumberBases />;
      case 'memoryBytes': return <MemoryBytes />;
      case 'twosComplement': return <TwosComplement />;
      case 'rangeBuilder': return <RangeBuilder />;
      case 'intMachine': return <IntMachine preset={preset} />;
      case 'conversionLab': return <ConversionLab />;
      case 'bitwiseLab': return <BitwiseLab />;
      case 'includeTrace': return <IncludeTrace />;
      case 'floatEncode': return <FloatEncode />;
      case 'exprLab': return <ExprLab preset={preset} />;
      case 'inputLab': return <InputLab preset={preset} />;
      case 'layoutLab': return <LayoutLab preset={preset} />;
      case 'heapLab': return <HeapLab preset={preset} />;
      case 'loopLab': return <LoopLab preset={preset} />;
      case 'flowLab': return <FlowLab preset={preset} />;
      case 'arrayLab': return <ArrayLab preset={preset} />;
      case 'stringLab': return <StringLab preset={preset} />;
      case 'storageLab': return <StorageLab preset={preset} />;
      case 'declLab': return <DeclLab preset={preset} />;
      case 'initLab': return <InitLab preset={preset} />;
      case 'lvalueLab': return <LvalueLab preset={preset} />;
      case 'fnPtrLab': return <FnPtrLab preset={preset} />;
      case 'varargLab': return <VarargLab preset={preset} />;
      case 'formatLab': return <FormatLab preset={preset} />;
      case 'searchLab': return <SearchLab preset={preset} />;
      case 'listLab': return <ListLab preset={preset} />;
      case 'hashLab': return <HashLab preset={preset} />;
      case 'treeLab': return <TreeLab preset={preset} />;
      case 'sortLab': return <SortLab preset={preset} />;
      case 'routeLab': return <RouteLab preset={preset} />;
      case 'graphLab': return <GraphLab preset={preset} />;
      case 'famLab': return <FamLab preset={preset} />;
      case 'implLab': return <ImplLab preset={preset} />;
      case 'syntaxExplorer': return <SyntaxExplorer preset={preset} />;
      case 'intInspector': return <IntInspector preset={preset} />;
      default: return null;
    }
  })();
  if (!VIZ_TITLE[name]) return body;
  return (
    <div className="viz-frame">
      <div className="viz-label"><MousePointerClick size={14} /> Interactive <span>·</span> <b>{VIZ_TITLE[name]}</b></div>
      {body}
    </div>
  );
}

/* ───────────── Build pipeline ───────────── */

const STAGES = [
  { name: 'Source', file: 'hello.c', text: 'The code **you** write. It still contains `#include <stdio.h>`, which the compiler cannot understand yet.',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Hello\\n");\n    return 0;\n}' },
  { name: 'Preprocessor', file: 'hello.i', text: 'Every `#include` line is **replaced by the whole header file**. For `stdio.h` that is about 800 lines, mostly declarations like the one for `printf`. Comments are removed too.',
    code: '/* ...hundreds of lines from stdio.h... */\nextern int printf(const char *format, ...);\n/* ... */\n\nint main(void)\n{\n    printf("Hello\\n");\n    return 0;\n}' },
  { name: 'Compiler', file: 'hello.o', text: 'The compiler checks your code (types, syntax) and **translates it to machine code**. Because the header declared `printf`, it knows the call is valid, but leaves a "fill in later" slot for its address.',
    code: 'main:\n    lea  rdi, .LC0      ; address of "Hello"\n    call puts           ; <- address unknown yet\n    mov  eax, 0         ; return value 0\n    ret' },
  { name: 'Linker', file: 'hello', text: 'The linker joins your object file with the **C standard library** (libc), where the real `printf` code lives, and fills in every missing address. The result is a program you can run.',
    code: '$ gcc hello.c -o hello\n$ ./hello\nHello' },
];

function Pipeline() {
  const [i, setI] = useState(0);
  const s = STAGES[i];
  return (
    <div className="viz">
      <div className="pipe">
        {STAGES.map((st, k) => (
          <div key={st.name} className="pipe-step">
            <button className={`pipe-node ${k === i ? 'on' : ''} ${k < i ? 'done' : ''}`} onClick={() => setI(k)}>
              <span className="pipe-num">{k + 1}</span>
              <span className="pipe-name">{st.name}</span>
              <span className="pipe-file">{st.file}</span>
            </button>
            {k < STAGES.length - 1 && <span className={`pipe-arrow ${k < i ? 'done' : ''}`} aria-hidden>→</span>}
          </div>
        ))}
      </div>
      <div className="pipe-detail">
        <p><Inline text={s.text} /></p>
        <pre className="mini-code"><Highlighted code={s.code} /></pre>
        <div className="viz-nav">
          <button className="ghost-dark" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
          <span className="muted">Stage {i + 1} of {STAGES.length}</span>
          <button className="ghost-dark" disabled={i === STAGES.length - 1} onClick={() => setI(i + 1)}>Next stage →</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── main() anatomy ───────────── */

const PARTS: Record<string, { label: string; text: string }> = {
  ret: { label: 'Return type: int', text: '`main` gives back an **integer** to the operating system when it finishes. That number is the exit status.' },
  name: { label: 'Function name: main', text: 'The special name the system looks for. Every program has **exactly one** `main`, and it is where execution begins.' },
  params: { label: 'Parameter list: (void)', text: '`void` here means "this function takes **no arguments**". The alternative form `(int argc, char *argv[])` receives command-line arguments.' },
  open: { label: 'Opening brace {', text: 'Marks the **start of the function body**. Everything between `{` and `}` is what main does.' },
  stmt: { label: 'A statement', text: 'An instruction: here, call `printf` to print text. Statements run **top to bottom**, one after another.' },
  semi: { label: 'Semicolon ;', text: 'Every statement **ends with a semicolon**. Forgetting it is the most common beginner compile error.' },
  retStmt: { label: 'return 0', text: 'Ends `main` immediately and sends **0** ("success") back to the operating system. Non-zero means failure.' },
  close: { label: 'Closing brace }', text: 'Marks the **end of the function body**. Reaching it in `main` acts like `return 0;`.' },
};

function MainAnatomy() {
  const [active, setActive] = useState('ret');
  const P = ({ id, children }: { id: string; children: React.ReactNode }) => (
    <span className={`part ${active === id ? 'on' : ''}`} onMouseEnter={() => setActive(id)} onClick={() => setActive(id)} onFocus={() => setActive(id)} tabIndex={0}>{children}</span>
  );
  return (
    <div className="viz anatomy">
      <pre className="anatomy-code">
        <P id="ret"><span className="tk-type">int</span></P> <P id="name"><span className="tk-fn">main</span></P><P id="params">(<span className="tk-type">void</span>)</P>{'\n'}
        <P id="open">{'{'}</P>{'\n'}
        {'    '}<P id="stmt"><span className="tk-fn">printf</span>(<span className="tk-str">&quot;Hi</span><span className="tk-esc">\n</span><span className="tk-str">&quot;</span>)</P><P id="semi">;</P>{'\n'}
        {'    '}<P id="retStmt"><span className="tk-kw">return</span> <span className="tk-num">0</span></P><P id="semi">;</P>{'\n'}
        <P id="close">{'}'}</P>
      </pre>
      <div className="anatomy-info">
        <div className="anatomy-label">{PARTS[active].label}</div>
        <p><Inline text={PARTS[active].text} /></p>
        <div className="anatomy-chips">
          {Object.entries(PARTS).map(([k, v]) => (
            <button key={k} className={`chip ${active === k ? 'on' : ''}`} onClick={() => setActive(k)}>{v.label.split(':')[0]}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Type sizes ───────────── */

const SIZES: { type: string; bytes: number; kind: 'char' | 'int' | 'float' | 'bool' }[] = [
  { type: 'char', bytes: 1, kind: 'char' },
  { type: 'bool', bytes: 1, kind: 'bool' },
  { type: 'short', bytes: 2, kind: 'int' },
  { type: 'int', bytes: 4, kind: 'int' },
  { type: 'long', bytes: 8, kind: 'int' },
  { type: 'long long', bytes: 8, kind: 'int' },
  { type: 'float', bytes: 4, kind: 'float' },
  { type: 'double', bytes: 8, kind: 'float' },
  { type: 'long double', bytes: 16, kind: 'float' },
];

function Sizes() {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className="viz">
      <div className="legend">
        <span><i className="sw char" />character</span>
        <span><i className="sw bool" />boolean</span>
        <span><i className="sw int" />integer</span>
        <span><i className="sw float" />floating point</span>
      </div>
      <div className="sizes">
        {SIZES.map(s => (
          <div key={s.type} className={`size-row ${hover && hover !== s.type ? 'dim' : ''}`} onMouseEnter={() => setHover(s.type)} onMouseLeave={() => setHover(null)}>
            <code className="size-type">{s.type}</code>
            <div className="bytes">
              {Array.from({ length: s.bytes }, (_, i) => <span key={i} className={`byte ${s.kind}`} style={{ animationDelay: `${i * 30}ms` }} />)}
            </div>
            <span className="size-num">{s.bytes} B · {s.bytes * 8} bits</span>
          </div>
        ))}
      </div>
      <p className="muted small">Each additional byte multiplies the number of possible values by 256. A 1-byte type has 256 patterns; a 4-byte type has about 4.3 billion.</p>
    </div>
  );
}

/* ───────────── Bit explorer ───────────── */

const BIT_TYPES = [
  { name: 'unsigned char', bits: 8, signed: false },
  { name: 'signed char', bits: 8, signed: true },
  { name: 'unsigned short', bits: 16, signed: false },
  { name: 'short', bits: 16, signed: true },
  { name: 'unsigned int', bits: 32, signed: false },
  { name: 'int', bits: 32, signed: true },
];

/** Each lesson asks a different question with the explorer, so it is never the same exercise twice. */
const BIT_PRESETS: Record<string, { types: string[]; start: string; raw: bigint; ask: string }> = {
  char: { types: ['signed char', 'unsigned char'], start: 'signed char', raw: 255n,
    ask: 'The bits are 1111 1111, read as a signed char. Predict what the same bits mean as an unsigned char, then switch type to check. Then press +1 at 127 (signed) and at 255 (unsigned): where does each wrap?' },
  unsigned: { types: BIT_TYPES.map(t => t.name), start: 'unsigned int', raw: 4294967295n,
    ask: 'This is UINT_MAX, every bit 1. Predict the value after +1, then predict what these same 32 bits mean as an int, and switch type to check.' },
};

function BitExplorer({ preset }: { preset?: string }) {
  const P = preset ? BIT_PRESETS[preset] : undefined;
  const types = P ? BIT_TYPES.filter(t => P.types.includes(t.name)) : BIT_TYPES;
  const start = P ? types.findIndex(t => t.name === P.start) : 1;
  const [ti, setTi] = useState(start);
  const [raw, setRaw] = useState(P?.raw ?? 5n); // unsigned bit pattern
  const [input, setInput] = useState(() => {
    const t0 = types[start], m = 1n << BigInt(t0.bits), r = P?.raw ?? 5n;
    return String(t0.signed && r >= m / 2n ? r - m : r);
  });
  const t = types[ti];
  const n = BigInt(t.bits);
  const mod = 1n << n;
  const pattern = ((raw % mod) + mod) % mod;
  const unsignedVal = pattern;
  const signedVal = pattern >= mod / 2n ? pattern - mod : pattern;
  const shown = t.signed ? signedVal : unsignedVal;
  const min = t.signed ? -(mod / 2n) : 0n;
  const max = t.signed ? mod / 2n - 1n : mod - 1n;

  function set(v: bigint) {
    const p = ((v % mod) + mod) % mod;
    setRaw(p);
    setInput(String(t.signed ? (p >= mod / 2n ? p - mod : p) : p));
  }
  function onType(s: string) {
    setInput(s);
    if (/^-?\d+$/.test(s.trim())) setRaw(BigInt(s.trim()));
  }
  function changeType(k: number) {
    setTi(k);
    const nt = types[k], m = 1n << BigInt(nt.bits);
    const p = ((pattern % m) + m) % m;
    setRaw(p);
    setInput(String(nt.signed ? (p >= m / 2n ? p - m : p) : p));
  }

  const typedOut = /^-?\d+$/.test(input.trim()) && (BigInt(input.trim()) < min || BigInt(input.trim()) > max);
  const bits = Array.from({ length: t.bits }, (_, i) => (pattern >> BigInt(t.bits - 1 - i)) & 1n);

  return (
    <div className="viz">
      {P && <p className="bit-ask"><b>Predict first.</b> {P.ask}</p>}
      <div className="bit-controls">
        <div className="seg">
          {types.map((b, k) => <button key={b.name} className={k === ti ? 'on' : ''} aria-pressed={k === ti} onClick={() => changeType(k)}>{b.name}</button>)}
        </div>
        <div className="bit-input">
          <button className="step" onClick={() => set(pattern - 1n)} aria-label="minus one">−1</button>
          <input value={input} onChange={e => onType(e.target.value)} inputMode="numeric" aria-label="value" />
          <button className="step" onClick={() => set(pattern + 1n)} aria-label="plus one">+1</button>
          <button className="ghost-dark" onClick={() => set(max)}>max</button>
          <button className="ghost-dark" onClick={() => set(min)}>min</button>
        </div>
      </div>
      {typedOut && <div className="bit-warn">{input} does not fit in <code>{t.name}</code> ({String(min)} to {String(max)}). Only the low {t.bits} bits are kept, giving <b>{String(shown)}</b>.</div>}
      <div className={`bits b${t.bits}`}>
        {bits.map((b, i) => {
          const pos = t.bits - 1 - i;
          const isSign = t.signed && pos === t.bits - 1;
          return (
            <button key={i} className={`bit ${b ? 'one' : ''} ${isSign ? 'sign' : ''} ${pos % 8 === 7 && i ? 'byte-start' : ''}`}
              onClick={() => set(pattern ^ (1n << BigInt(pos)))}
              title={`bit ${pos}: worth ${isSign ? '-' : ''}${2n ** BigInt(pos)}`}
              aria-label={`bit ${pos}, worth ${isSign ? 'minus ' : ''}${2n ** BigInt(pos)}, is ${b}; press to flip`}>
              <span className="bit-v">{String(b)}</span>
              {t.bits <= 16 && <span className="bit-w">{isSign ? '−' : ''}{fmtPow(pos)}</span>}
            </button>
          );
        })}
      </div>
      <div className="bit-readout">
        <div><span className="muted">as {t.name}</span><b className="big">{String(shown)}</b></div>
        <div className={t.signed ? '' : 'faded'}><span className="muted">same bits as signed</span><b>{String(signedVal)}</b></div>
        <div className={t.signed ? 'faded' : ''}><span className="muted">same bits as unsigned</span><b>{String(unsignedVal)}</b></div>
        <div><span className="muted">hex</span><b>0x{pattern.toString(16).toUpperCase().padStart(t.bits / 4, '0')}</b></div>
      </div>
      <p className="muted small">Click a bit to flip it. Press +1 at <b>max</b> to watch the value wrap around.{t.signed && ' The red bit is the sign bit: it is worth a large negative amount.'}</p>
    </div>
  );
}

function fmtPow(p: number) { const v = 2 ** p; return v >= 1024 ? `2^${p}` : String(v); }

/* ───────────── Float precision ───────────── */

function FloatViz() {
  const [input, setInput] = useState('0.1');
  const x = Number(input);
  const valid = input.trim() !== '' && Number.isFinite(x);

  const info = useMemo(() => {
    if (!valid) return null;
    const f = Math.fround(x);
    const dv = new DataView(new ArrayBuffer(4));
    dv.setFloat32(0, x);
    const u = dv.getUint32(0);
    const bits = u.toString(2).padStart(32, '0');
    const exp = (u >>> 23) & 0xff;
    return { f, bits, sign: u >>> 31, exp, mant: u & 0x7fffff };
  }, [x, valid]);

  const show = (v: number) => {
    if (!Number.isFinite(v)) return String(v);
    const s = v.toPrecision(21);
    return s.includes('e') ? s : s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  };

  return (
    <div className="viz">
      <div className="float-input">
        <label>Type a number <input value={input} onChange={e => setInput(e.target.value)} inputMode="decimal" /></label>
        <div className="presets">{['0.1', '0.5', '3.14159', '16777217', '1e-7', '1e39'].map(p => <button key={p} className="chip" onClick={() => setInput(p)}>{p}</button>)}</div>
      </div>
      {info ? (
        <>
          <div className="float-rows">
            <div className="float-row"><span className="tag float">float</span><code>{show(info.f)}</code><span className={info.f === x ? 'exact' : 'inexact'}>{info.f === x ? 'exact' : `off by ${Math.abs(info.f - x).toExponential(2)}`}</span></div>
            <div className="float-row"><span className="tag double">double</span><code>{show(x)}</code><span className="muted small">JavaScript numbers are doubles too</span></div>
          </div>
          <div className="fbits">
            <div className="fbits-row">
              <span className="fseg s">{info.bits[0]}</span>
              <span className="fseg e">{info.bits.slice(1, 9)}</span>
              <span className="fseg m">{info.bits.slice(9)}</span>
            </div>
            <div className="fbits-row labels">
              <span className="fseg s">sign</span>
              <span className="fseg e">exponent (8 bits)</span>
              <span className="fseg m">mantissa (23 bits)</span>
            </div>
          </div>
          <p className="formula">
            {info.exp === 255 ? <>Exponent all ones → <b>{Number.isNaN(info.f) ? 'NaN' : 'infinity'}</b> (too big for float)</>
              : info.exp === 0 ? <>Exponent zero → zero or a tiny "subnormal" number</>
              : <>value = (−1)<sup>{info.sign}</sup> × 1.{info.mant.toString(2).padStart(23, '0').replace(/0+$/, '') || '0'}<sub>2</sub> × 2<sup>{info.exp - 127}</sup></>}
          </p>
          <p className="muted small">A float has only 23 mantissa bits, so most decimals (like 0.1) can only be stored approximately. Above 16,777,216 a float cannot even hold every whole number.</p>
        </>
      ) : <p className="muted">Enter a valid number.</p>}
    </div>
  );
}

/* ───────────── ASCII table ───────────── */

const SPECIAL: [number, string, string][] = [[0, '\\0', 'null'], [9, '\\t', 'tab'], [10, '\\n', 'newline'], [13, '\\r', 'return'], [32, "' '", 'space']];

function Ascii() {
  const [code, setCode] = useState(65);
  const special = SPECIAL.find(s => s[0] === code);
  const glyph = special ? special[1] : String.fromCharCode(code);
  return (
    <div className="viz ascii">
      <div className="ascii-grid">
        {SPECIAL.map(([c, g]) => <button key={c} className={`ac sp ${code === c ? 'on' : ''}`} onClick={() => setCode(c)}>{g}</button>)}
        {Array.from({ length: 94 }, (_, i) => i + 33).map(c => {
          const g = String.fromCharCode(c);
          const grp = /[A-Z]/.test(g) ? 'up' : /[a-z]/.test(g) ? 'lo' : /[0-9]/.test(g) ? 'dg' : '';
          return <button key={c} className={`ac ${grp} ${code === c ? 'on' : ''}`} onClick={() => setCode(c)}>{g}</button>;
        })}
      </div>
      <div className="ascii-card">
        <div className="ascii-glyph">{glyph}</div>
        <div className="ascii-name">{special ? special[2] : /[A-Za-z]/.test(glyph) ? 'letter' : /\d/.test(glyph) ? 'digit character' : 'symbol'}</div>
        <dl>
          <dt>decimal</dt><dd>{code}</dd>
          <dt>hex</dt><dd>0x{code.toString(16).toUpperCase().padStart(2, '0')}</dd>
          <dt>binary</dt><dd>{code.toString(2).padStart(8, '0')}</dd>
        </dl>
        <pre className="mini-code"><Highlighted code={`char c = ${special ? (code === 32 ? "' '" : `'${special[1]}'`) : glyph === "'" || glyph === '\\' ? `'\\${glyph}'` : `'${glyph}'`}; // ${code}`} /></pre>
        {/[0-9]/.test(glyph) && <p className="small muted">The character &apos;{glyph}&apos; is {code}, not {glyph}. Use <code className="ic">c - &apos;0&apos;</code> to get the digit value.</p>}
        {/[A-Za-z]/.test(glyph) && <p className="small muted">Upper and lower case differ by exactly 32: &apos;{glyph}&apos; ↔ &apos;{String.fromCharCode(code ^ 32)}&apos;.</p>}
      </div>
    </div>
  );
}

/* ───────────── Type family cards ───────────── */

const FAMILY: { name: string; Icon: LucideIcon; color: string; types: string[]; what: string; ex: string; href: string }[] = [
  { name: 'Character', Icon: CaseSensitive, color: '#f08c00', types: ['char', 'signed char', 'unsigned char'], what: 'One letter, digit or symbol, stored as a small number.', ex: "'A'", href: 'char' },
  { name: 'Integer', Icon: Hash, color: '#3b5bdb', types: ['short', 'int', 'long', 'long long', 'unsigned …'], what: 'Whole numbers, positive or negative, in four sizes.', ex: '42', href: 'int' },
  { name: 'Floating point', Icon: Pi, color: '#0c8599', types: ['float', 'double', 'long double'], what: 'Numbers with a decimal point, stored approximately.', ex: '3.14', href: 'float' },
  { name: 'Boolean', Icon: ToggleRight, color: '#ae3ec9', types: ['_Bool', 'bool'], what: 'Just two values: true (1) or false (0).', ex: 'true', href: 'bool' },
  { name: 'No value', Icon: CircleOff, color: '#495057', types: ['void'], what: 'Means "nothing": no return value or no parameters.', ex: 'void f(void)', href: 'void' },
  { name: 'Exact width', Icon: Ruler, color: '#2f9e44', types: ['int8_t', 'uint32_t', 'int64_t', 'size_t'], what: 'Integers with a guaranteed size, from <stdint.h>.', ex: 'uint8_t', href: 'stdint' },
];

function Family() {
  return (
    <>
    <Link href="/types" className="family-all">See every individual type as a card <ArrowRight size={15} /></Link>
    <div className="family">
      {FAMILY.map(({ name, Icon, color, types, what, ex, href }) => (
        <Link key={name} href={`/learn/${href}`} className="fam" style={{ ['--fc' as string]: color }}>
          <div className="fam-top">
            <span className="fam-icon"><Icon size={20} /></span>
            <b>{name}</b>
            <code className="fam-ex">{ex}</code>
          </div>
          <p>{what}</p>
          <div className="fam-types">{types.map(t => <code key={t}>{t}</code>)}</div>
        </Link>
      ))}
    </div>
    </>
  );
}
