'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Cpu, Keyboard, MemoryStick, Monitor, RotateCcw, Send } from 'lucide-react';
import { Highlighted } from './CodeEditor';
import { Inline } from './Inline';

/* Step-by-step "what happens inside" players for printf, scanf and fgets.
   Each player turns the learner's input into a list of snapshots; the UI just shows one snapshot at a time. */

export type Var = { name: string; type: string; addr: number; bytes: (number | null)[]; value: string; hl?: number[]; chars?: boolean };
export type Reg = { name: string; bits: number; value: bigint; hl?: number[]; note?: string };
export type Alu = { op: '+' | '−'; a: bigint; b: bigint; bits: number; result: bigint; carries: bigint; flags: { CF: number; OF: number; ZF: number; SF: number } };
export type Step = {
  line: number;
  say: string;
  mem: Var[];
  stdin?: { chars: string; pos: number; hl?: [number, number] };
  fmt?: { text: string; at: number; len: number };
  args?: { name: string; type: string; value: string; on?: boolean }[];
  out?: string;
  screen?: string;
  /** the machine instruction(s) this step performs (x86-64, as gcc -O0 would emit) */
  asm?: string[];
  cpu?: { regs: Reg[]; alu?: Alu };
  /** a custom panel for this step (used by visuals that are not about variables) */
  view?: { title: string; body: React.ReactNode };
  wait?: boolean;
};

const BASE = 0x7ffc1a20; // example stack address; real addresses differ every run

/* ───────── helpers ───────── */

const intBytes = (v: number) => { const d = new DataView(new ArrayBuffer(4)); d.setInt32(0, v, true); return [...new Uint8Array(d.buffer)]; };
const dblBytes = (v: number) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v, true); return [...new Uint8Array(d.buffer)]; };
const hex = (b: number) => b.toString(16).padStart(2, '0');
const show = (c: string) => (c === '\n' ? '\\n' : c === '\0' ? '\\0' : c === ' ' ? '␣' : c === '\t' ? '\\t' : c);
const clone = (m: Var[]) => m.map(v => ({ ...v, bytes: [...v.bytes], hl: undefined }));

/** True when the stored double x lies exactly halfway between two p-decimal values.
    Uses exact integer maths: x = M · 2^E, and x is a tie iff 2·x·10^p is an odd integer. */
function exactTie(x: number, p: number) {
  const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x);
  const hi = d.getUint32(0), lo = d.getUint32(4), bexp = (hi >>> 20) & 0x7ff;
  if (bexp === 0x7ff) return false;
  let M = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo), E = bexp - 1075;
  if (bexp === 0) E = -1074; else M |= 1n << 52n;
  let N = M * 2n * 10n ** BigInt(p);
  if (E >= 0) N <<= BigInt(E);
  else { const den = 1n << BigInt(-E); if (N % den !== 0n) return false; N /= den; }
  return N % 2n === 1n;
}

/** printf("%.Nf"): toFixed rounds the exact stored value too, except that glibc sends an exact tie to the even digit. */
function fixed(x: number, p: number) {
  if (exactTie(x, p)) {
    const s = Math.floor(x * 10 ** p), r = s % 2 === 0 ? s : s + 1;  // exact here: x·10^p is k + 0.5
    return (r / 10 ** p).toFixed(p);
  }
  return x.toFixed(p);
}

/* ───────── printf ───────── */

const PRINTF_CODE = `int age = AGE;
double gpa = GPA;
printf("Age %d, GPA %.1f\\n", age, gpa);`;

function printfSteps(age: number, gpa: number): Step[] {
  const fmt = 'Age %d, GPA %.1f\n';
  const ageVar: Var = { name: 'age', type: 'int', addr: BASE, bytes: [null, null, null, null], value: '?' };
  const gpaVar: Var = { name: 'gpa', type: 'double', addr: BASE - 8, bytes: Array(8).fill(null), value: '?' };
  const steps: Step[] = [];
  let mem = [ageVar, gpaVar];
  steps.push({ line: 0, say: 'The program reserves **4 bytes** on the stack for `age` and **8 bytes** for `gpa`. Before the values are stored, the bytes hold leftovers (shown as `??`).', mem: clone(mem), screen: '' });

  mem = clone(mem); mem[0] = { ...mem[0], bytes: intBytes(age), value: String(age), hl: [0, 1, 2, 3] };
  steps.push({ line: 0, say: `\`age = ${age}\` stores the number in **binary**, as 4 bytes. x86-64 is *little-endian*: the lowest byte comes first, so ${age} (0x${(age >>> 0).toString(16).padStart(8, '0')}) is stored as \`${intBytes(age).map(hex).join(' ')}\`.`, mem, screen: '' });

  mem = clone(mem); mem[1] = { ...mem[1], bytes: dblBytes(gpa), value: String(gpa), hl: [0, 1, 2, 3, 4, 5, 6, 7] };
  steps.push({ line: 1, say: `\`gpa = ${gpa}\` is stored in **IEEE-754** format: sign, exponent and fraction bits packed into 8 bytes. No decimal digits are stored anywhere.`, mem, screen: '' });

  const args = [{ name: 'age', type: 'int', value: String(age) }, { name: 'gpa', type: 'double', value: String(gpa) }];
  let out = '', screen = '';
  mem = clone(mem);
  steps.push({ line: 2, say: 'C passes arguments **by value**: `printf` receives copies of the two values, plus the *address* of the format string (which lives in read-only memory). `printf` does not know how many arguments it got: the format string tells it.', mem, fmt: { text: fmt, at: 0, len: 0 }, args, out, screen });

  const pieces: [number, number, string][] = [[0, 4, 'lit'], [4, 2, 'd'], [6, 6, 'lit'], [12, 4, 'f'], [16, 1, 'nl']];
  let argI = 0;
  for (const [at, len, kind] of pieces) {
    if (kind === 'lit') {
      out += fmt.slice(at, at + len);
      steps.push({ line: 2, say: `Ordinary characters \`${fmt.slice(at, at + len).replace(/ /g, '␣')}\` are copied unchanged into **stdout's buffer**, a block of memory inside the C library. Nothing is on the screen yet.`, mem: clone(mem), fmt: { text: fmt, at, len }, args, out, screen });
    } else if (kind === 'd') {
      const a = args.map((x, i) => ({ ...x, on: i === argI }));
      const digits: string[] = []; let n = Math.abs(age);
      do { digits.unshift(String(n % 10)); n = Math.floor(n / 10); } while (n > 0);
      const text = (age < 0 ? '-' : '') + digits.join('');
      out += text;
      steps.push({ line: 2, say: `\`%d\` means "take the next argument as an **int**". It turns the binary value into decimal characters by repeatedly dividing by 10. The remainders come out **last digit first** (${[...digits].reverse().join(', ')}), so they are reversed to give ${digits.map(d => `\`'${d}'\``).join(', ')}${age < 0 ? ', with a `\'-\'` in front' : ''}. Each digit becomes its ASCII character (\`'0'\` + digit).`, mem: clone(mem), fmt: { text: fmt, at, len }, args: a, out, screen });
      argI++;
    } else if (kind === 'f') {
      const a = args.map((x, i) => ({ ...x, on: i === argI }));
      const text = fixed(gpa, 1);
      out += text;
      steps.push({ line: 2, say: `\`%.1f\` takes the next argument as a **double** and rounds it to 1 decimal place: ${gpa} becomes \`${text}\`.${Number(gpa.toPrecision(17)) === gpa && gpa.toPrecision(17).replace(/0+$/, '').replace(/\.$/, '') !== String(gpa) ? ` Rounding uses the value *actually stored*, which is ${gpa.toPrecision(17)}, not exactly ${gpa}.` : ''}${exactTie(gpa, 1) ? ' The stored value is *exactly* halfway, so glibc picks the **even** digit.' : ''} The variable \`gpa\` itself is not changed, only the printed text is rounded.`, mem: clone(mem), fmt: { text: fmt, at, len }, args: a, out, screen });
    } else {
      out += '\n';
      steps.push({ line: 2, say: '`\\n` is copied into the buffer too. Because stdout is connected to a terminal, it is **line-buffered**: a newline triggers a *flush*.', mem: clone(mem), fmt: { text: fmt, at, len }, args, out, screen });
      screen += out;
      steps.push({ line: 2, say: `**Flush**: the C library hands the whole buffer to the operating system in one \`write\` system call, and the terminal draws it. The buffer is now empty. \`printf\` returns **${out.length}**, the number of characters it wrote.`, mem: clone(mem), fmt: { text: fmt, at: fmt.length, len: 0 }, args, out: '', screen });
      out = '';
    }
  }
  return steps;
}

/* ───────── scanf ───────── */

const SCANF_CODE = `int n;
char c;
scanf("%d", &n);
scanf("%c", &c);
printf("n=%d c=%d\\n", n, c);`;

function scanfSteps(typed: string): Step[] {
  const nVar: Var = { name: 'n', type: 'int', addr: BASE, bytes: [null, null, null, null], value: '?' };
  const cVar: Var = { name: 'c', type: 'char', addr: BASE - 1, bytes: [null], value: '?' };
  let mem = [nVar, cVar];
  const steps: Step[] = [];
  let screen = '';
  steps.push({ line: 0, say: '`int n;` and `char c;` reserve 4 bytes and 1 byte. They are *not* set to 0: they hold whatever was there before (`??`).', mem: clone(mem), stdin: { chars: '', pos: 0 }, screen });
  steps.push({ line: 2, say: '`scanf` asks the C library for input. **stdin\'s buffer is empty**, so the program stops and waits for the keyboard.', mem: clone(mem), stdin: { chars: '', pos: 0 }, screen, wait: true });

  const buf = typed + '\n';
  screen += typed + '\n';
  steps.push({ line: 2, say: `You type \`${typed.replace(/ /g, '␣') || '(nothing)'}\` and press **Enter**. The terminal sends the whole line, *including* the Enter key as \`'\\n'\`, into stdin's buffer: **${buf.length} characters**.`, mem: clone(mem), stdin: { chars: buf, pos: 0, hl: [0, buf.length] }, screen });

  let pos = 0;
  const ws = /[ \t\n]/;
  if (ws.test(buf[pos]) && pos < typed.length) {
    const start = pos;
    while (pos < typed.length && ws.test(buf[pos])) pos++;
    steps.push({ line: 2, say: `\`%d\` first **skips whitespace**: ${pos - start} space(s) are read and thrown away.`, mem: clone(mem), stdin: { chars: buf, pos, hl: [start, pos] }, screen });
  }
  if (pos >= typed.length) {
    steps.push({ line: 2, say: '`%d` skips **all** whitespace, and that includes the `\'\\n\'` from Enter. You only typed spaces, so `scanf` consumes everything and **keeps waiting** for a number. Pressing Enter on an empty line does not end it.', mem: clone(mem), stdin: { chars: buf, pos: buf.length, hl: [0, buf.length] }, screen, wait: true });
    return steps;
  }
  let value = 0, sign = 1, digits = 0;
  if (buf[pos] === '-' || buf[pos] === '+') {
    sign = buf[pos] === '-' ? -1 : 1;
    steps.push({ line: 2, say: `\`'${buf[pos]}'\` is accepted as the sign.`, mem: clone(mem), stdin: { chars: buf, pos: pos + 1, hl: [pos, pos + 1] }, screen });
    pos++;
  }
  while (pos < buf.length && /[0-9]/.test(buf[pos]) && digits < 9) {
    const d = buf.charCodeAt(pos) - 48;
    const before = value; value = value * 10 + d; digits++;
    steps.push({ line: 2, say: `Reads \`'${buf[pos]}'\` (ASCII ${buf.charCodeAt(pos)}). Digit = ${buf.charCodeAt(pos)} − 48 = ${d}. Running value = ${before} × 10 + ${d} = **${value}**.`, mem: clone(mem), stdin: { chars: buf, pos: pos + 1, hl: [pos, pos + 1] }, screen });
    pos++;
  }

  let ret = 1;
  if (digits === 0) {
    ret = 0;
    steps.push({ line: 2, say: `\`${show(buf[pos])}\` is not a digit, so \`%d\` **fails**. Nothing is stored: \`n\` keeps its garbage, and the bad character stays in the buffer. \`scanf\` returns **0** (items assigned). Always check that return value!`, mem: clone(mem), stdin: { chars: buf, pos, hl: [pos, pos + 1] }, screen });
  } else {
    const v = sign * value;
    steps.push({ line: 2, say: `Next is \`${show(buf[pos])}\`, which is not a digit, so the number ends there. That character is **pushed back**: it stays in the buffer, unread.`, mem: clone(mem), stdin: { chars: buf, pos, hl: [pos, pos + 1] }, screen });
    mem = clone(mem); mem[0] = { ...mem[0], bytes: intBytes(v), value: String(v), hl: [0, 1, 2, 3] };
    steps.push({ line: 2, say: `\`&n\` gave \`scanf\` the **address** of \`n\` (0x${BASE.toString(16)}). \`scanf\` writes ${v} there as 4 binary bytes \`${intBytes(v).map(hex).join(' ')}\`. It returns **1**: one item assigned.`, mem, stdin: { chars: buf, pos }, screen });
  }

  const ch = buf[pos];
  steps.push({ line: 3, say: `The second \`scanf\` needs one character. The buffer is **not empty** (\`${show(ch)}\` is still waiting), so it does **not** wait for you to type!`, mem: clone(mem), stdin: { chars: buf, pos, hl: [pos, pos + 1] }, screen });
  mem = clone(mem); mem[1] = { ...mem[1], bytes: [ch.charCodeAt(0)], value: `'${show(ch)}' (${ch.charCodeAt(0)})`, hl: [0] };
  pos++;
  steps.push({ line: 3, say: ch === '\n'
    ? '`%c` does **not** skip whitespace, so it takes the leftover `\'\\n\'` (code 10) from the first Enter. This is the classic scanf bug. **Fix:** write `" %c"`; the space skips whitespace first.'
    : `\`%c\` takes \`'${ch}'\` (code ${ch.charCodeAt(0)}), the character the failed \`%d\` left behind.`, mem, stdin: { chars: buf, pos }, screen });

  const nShown = ret ? String(sign * value) : '(garbage)';
  screen += `n=${nShown} c=${ch.charCodeAt(0)}\n`;
  steps.push({ line: 4, say: `\`printf\` shows the final values${ret ? '' : '. `n` was never set, so it prints whatever leftover value was in those bytes'}. ${pos < buf.length ? `**${buf.length - pos} character(s)** are still unread in stdin for the next input call.` : 'stdin\'s buffer is now empty.'}`, mem: clone(mem), stdin: { chars: buf, pos }, screen });
  return steps;
}

/* ───────── fgets ───────── */

const FGETS_CODE = `char name[SIZE];
fgets(name, sizeof name, stdin);
printf("[%s]", name);`;

function fgetsSteps(typed: string, size: number): Step[] {
  const cells = (b: (number | null)[]) => ({ name: 'name', type: `char[${size}]`, addr: BASE, bytes: b, value: '', chars: true });
  let bytes: (number | null)[] = Array(size).fill(null);
  const steps: Step[] = [];
  let screen = '';
  steps.push({ line: 0, say: `\`char name[${size}]\` reserves **${size} bytes** in a row. They hold leftovers (\`??\`) until something is written.`, mem: [cells(bytes)], stdin: { chars: '', pos: 0 }, screen });
  steps.push({ line: 1, say: `\`fgets\` gets the array's **address** and its **size** (${size}), so it knows it may store at most ${size - 1} characters plus \`'\\0'\`. stdin's buffer is empty, so it **waits** for the keyboard.`, mem: [cells(bytes)], stdin: { chars: '', pos: 0 }, screen, wait: true });

  const buf = typed + '\n';
  screen += typed + '\n';
  steps.push({ line: 1, say: `You type \`${typed.replace(/ /g, '␣') || '(nothing)'}\` and press **Enter**. ${buf.length} characters, including \`'\\n'\`, arrive in stdin's buffer.`, mem: [cells(bytes)], stdin: { chars: buf, pos: 0, hl: [0, buf.length] }, screen });

  let i = 0;
  while (i < size - 1 && i < buf.length) {
    bytes = [...bytes]; bytes[i] = buf.charCodeAt(i);
    const isNl = buf[i] === '\n';
    const v = { ...cells(bytes), hl: [i] };
    steps.push({ line: 1, say: isNl
      ? `Copies \`'\\n'\` into \`name[${i}]\`. **fgets keeps the newline**, then stops because a line has ended.`
      : `Copies \`'${buf[i]}'\` (byte 0x${hex(buf.charCodeAt(i))}) into \`name[${i}]\`. ${i + 1 === size - 1 ? `That is ${size - 1} characters, the most that fit and still leave room for \`'\\0'\`.` : ''}`,
      mem: [v], stdin: { chars: buf, pos: i + 1, hl: [i, i + 1] }, screen });
    i++;
    if (isNl) break;
  }
  bytes = [...bytes]; bytes[i] = 0;
  steps.push({ line: 1, say: `Writes \`'\\0'\` into \`name[${i}]\` to **end the string**. ${i + 1 < size ? `Bytes ${i + 1} to ${size - 1} are untouched; they still hold leftovers, which is fine because \`'\\0'\` comes first.` : 'The array is now completely full.'}`, mem: [{ ...cells(bytes), hl: [i] }], stdin: { chars: buf, pos: i }, screen });

  const str = buf.slice(0, i);
  screen += `[${str}]`;
  const left = buf.length - i;
  steps.push({ line: 2, say: str.endsWith('\n')
    ? `\`printf("[%s]")\` prints characters until \`'\\0'\`. The stored \`'\\n'\` moves the \`]\` onto the next line. To remove it: \`name[strcspn(name, "\\n")] = '\\0';\``
    : `The line was **longer than the array**: only ${i} characters fit. The other **${left} character(s)** (\`${buf.slice(i).replace(/\n/g, '\\n').replace(/ /g, '␣')}\`) are still waiting in stdin. The next \`fgets\` or \`scanf\` reads them without waiting for you.`,
    mem: [cells(bytes)], stdin: { chars: buf, pos: i }, screen });
  return steps;
}

/* ───────── UI ───────── */

export function Player({ code, steps }: { code: string; steps: Step[] }) {
  const [i, setI] = useState(0);
  const k = Math.min(i, steps.length - 1);
  const s = steps[k];
  const lines = code.split('\n');
  return (
    <div className="trace">
      <div className="trace-top">
        <pre className="trace-code">{lines.map((l, n) => (
          <div key={n} className={n === s.line ? 'on' : ''}><span className="ln">{n + 1}</span><Highlighted code={l} /></div>
        ))}</pre>
        <div className="trace-say">
          <div className="trace-stepno">Step {k + 1} of {steps.length}</div>
          <p><Inline text={s.say} /></p>
          {s.asm && <pre className="trace-asm">{s.asm.join('\n')}</pre>}
          <div className="trace-nav">
            <button className="ghost-dark" onClick={() => setI(0)} disabled={k === 0} aria-label="Restart"><RotateCcw size={14} /></button>
            <button className="ghost-dark" onClick={() => setI(k - 1)} disabled={k === 0}><ChevronLeft size={15} /> Back</button>
            <button className="trace-next" onClick={() => setI(k + 1)} disabled={k === steps.length - 1}>Next step <ChevronRight size={15} /></button>
          </div>
          <input type="range" min={0} max={steps.length - 1} value={k} onChange={e => setI(+e.target.value)} className="trace-range" aria-label="Step" />
        </div>
      </div>

      <div className="trace-panels">
        {s.cpu && (
          <Panel icon={<Cpu size={14} />} title="CPU">
            {s.cpu.regs.map(r => <RegRow key={r.name} r={r} />)}
            {s.cpu.alu && <AluView a={s.cpu.alu} />}
          </Panel>
        )}

        {s.view && <Panel icon={<Cpu size={14} />} title={s.view.title}>{s.view.body}</Panel>}

        {s.mem.length > 0 && (
          <Panel icon={<MemoryStick size={14} />} title="Your variables in memory">
            {s.mem.map(v => <MemRow key={v.name} v={v} />)}
            <small className="muted">Addresses are examples; real ones change every run.</small>
          </Panel>
        )}

        {s.fmt && (
          <Panel icon={<Cpu size={14} />} title="Inside printf">
            <div className="trace-label">Format string, read left to right</div>
            <Chars text={s.fmt.text} from={s.fmt.at} to={s.fmt.at + s.fmt.len} done={s.fmt.at} />
            <div className="trace-label">Arguments received (copies)</div>
            <div className="trace-args">{s.args!.map(a => <span key={a.name} className={a.on ? 'on' : ''}><code>{a.type}</code> {a.value}</span>)}</div>
            <div className="trace-label"><Send size={12} /> stdout buffer (not on screen yet)</div>
            <Chars text={s.out ?? ''} empty="empty" />
          </Panel>
        )}

        {s.stdin && (
          <Panel icon={<Keyboard size={14} />} title="stdin buffer (keyboard input)">
            <Chars text={s.stdin.chars} from={s.stdin.hl?.[0]} to={s.stdin.hl?.[1]} done={s.stdin.pos} cursor={s.stdin.pos} empty={s.wait ? 'empty: the program is waiting for you to type…' : 'empty'} />
            {s.stdin.chars && <small className="muted">Grey = already read. ▲ = where the next read starts.</small>}
          </Panel>
        )}

        {s.screen !== undefined && (
          <Panel icon={<Monitor size={14} />} title="Terminal">
            <pre className="trace-screen">{s.screen}{s.wait && <span className="blink">▌</span>}</pre>
          </Panel>
        )}
      </div>
    </div>
  );
}

export function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <section className="trace-panel"><h4>{icon} {title}</h4>{children}</section>;
}

function Chars({ text, from, to, done = 0, cursor, empty }: { text: string; from?: number; to?: number; done?: number; cursor?: number; empty?: string }) {
  if (!text) return <div className="trace-empty">{empty}</div>;
  const chars = [...text];
  return (
    <div className="trace-chars">
      {chars.map((c, n) => (
        <span key={n} className={`${from !== undefined && to !== undefined && n >= from && n < to ? 'hl' : n < done ? 'used' : ''} ${n === cursor ? 'cur' : ''}`}>
          <b>{show(c)}</b><i>{c.charCodeAt(0)}</i>
        </span>
      ))}
      {cursor === chars.length && <span className="cur end"><b>&nbsp;</b><i>&nbsp;</i></span>}
    </div>
  );
}

const toSigned = (v: bigint, bits: number) => (v >= 1n << BigInt(bits - 1) ? v - (1n << BigInt(bits)) : v);

/** A row of bits, most significant first, split into bytes. */
export function BitRow({ value, bits, hl = [], dim = [] }: { value: bigint; bits: number; hl?: number[]; dim?: number[] }) {
  return (
    <div className={`bitrow b${bits}`}>
      {Array.from({ length: bits }, (_, i) => {
        const pos = bits - 1 - i, bit = (value >> BigInt(pos)) & 1n;
        return <span key={i} className={`${bit ? 'one' : ''} ${hl.includes(pos) ? 'hl' : ''} ${dim.includes(pos) ? 'dim' : ''} ${pos % 8 === 0 && pos ? 'gap' : ''}`}>{String(bit)}</span>;
      })}
    </div>
  );
}

function RegRow({ r }: { r: Reg }) {
  return (
    <div className="trace-var">
      <div className="trace-var-head"><code>{r.name}</code><span>({r.bits}-bit register)</span>{r.note && <span className="muted">{r.note}</span>}</div>
      <BitRow value={r.value} bits={r.bits} hl={r.hl} />
      <small className="muted mono">hex 0x{r.value.toString(16).padStart(r.bits / 4, '0')} · as unsigned {String(r.value)} · as signed {String(toSigned(r.value, r.bits))}</small>
    </div>
  );
}

function AluView({ a }: { a: Alu }) {
  const f = a.flags;
  return (
    <div className="alu">
      <div className="trace-label">ALU: {a.bits}-bit {a.op === '+' ? 'addition' : 'subtraction (done as a + ~b + 1)'}, column by column from the right</div>
      <div className="alu-grid">
        <span className="alu-l">carry</span><BitRow value={a.carries} bits={a.bits} dim={Array.from({ length: a.bits }, (_, i) => i).filter(i => !((a.carries >> BigInt(i)) & 1n))} />
        <span className="alu-l">a</span><BitRow value={a.a} bits={a.bits} />
        <span className="alu-l">{a.op === '+' ? '+ b' : '+ ~b+1'}</span><BitRow value={a.b} bits={a.bits} />
        <span className="alu-l">=</span><BitRow value={a.result} bits={a.bits} />
      </div>
      <div className="flags">
        {([['CF', 'carry out of the top bit: the unsigned result did not fit'], ['OF', 'signed overflow: the signed result did not fit'], ['ZF', 'result is zero'], ['SF', 'top bit of the result (negative if signed)']] as const).map(([k, t]) => (
          <span key={k} className={f[k] ? 'on' : ''} title={t}>{k}={f[k]}</span>
        ))}
      </div>
    </div>
  );
}

function MemRow({ v }: { v: Var }) {
  return (
    <div className="trace-var">
      <div className="trace-var-head"><code>{v.type} {v.name}</code>{!v.chars && <span>= <b>{v.value}</b></span>}</div>
      <div className="trace-bytes">
        {v.bytes.map((b, n) => (
          <span key={n} className={`${v.hl?.includes(n) ? 'hl' : ''} ${b === null ? 'junk' : ''}`}>
            {v.chars && <b>{b === null ? '?' : show(String.fromCharCode(b))}</b>}
            <i>{b === null ? '??' : hex(b)}</i>
            <small>{v.chars ? `[${n}]` : `+${n}`}</small>
          </span>
        ))}
      </div>
      <small className="muted mono">&amp;{v.name} = 0x{v.addr.toString(16)}</small>
    </div>
  );
}

export function PrintfTrace() {
  const [age, setAge] = useState(21);
  const [gpa, setGpa] = useState(3.75);
  const steps = useMemo(() => printfSteps(age, gpa), [age, gpa]);
  const code = PRINTF_CODE.replace('AGE', String(age)).replace('GPA', String(gpa));
  return (
    <div className="viz">
      <div className="trace-inputs">
        <label>age <input type="number" value={age} onChange={e => setAge(Math.max(-99999, Math.min(99999, Math.trunc(+e.target.value) || 0)))} /></label>
        <label>gpa <input type="number" step="0.01" value={gpa} onChange={e => setGpa(+e.target.value || 0)} /></label>
        <span className="muted">Change the values: every step is recomputed.</span>
      </div>
      <Player key={`${age}|${gpa}`} code={code} steps={steps} />
    </div>
  );
}

export function ScanfTrace() {
  const [typed, setTyped] = useState('42');
  const steps = useMemo(() => scanfSteps(typed), [typed]);
  return (
    <div className="viz">
      <div className="trace-inputs">
        <label>You type <input value={typed} maxLength={9} onChange={e => setTyped(e.target.value)} /></label>
        <span className="chips">{['42', '  -7', 'abc', '12xyz'].map(t => <button key={t} className={`chip ${t === typed ? 'on' : ''}`} onClick={() => setTyped(t)}>{t.replace(/ /g, '␣')}</button>)}</span>
      </div>
      <Player key={typed} code={SCANF_CODE} steps={steps} />
    </div>
  );
}

export function FgetsTrace() {
  const [typed, setTyped] = useState('Hi Bob');
  const [size, setSize] = useState(8);
  const steps = useMemo(() => fgetsSteps(typed, size), [typed, size]);
  return (
    <div className="viz">
      <div className="trace-inputs">
        <label>You type <input value={typed} maxLength={16} onChange={e => setTyped(e.target.value)} /></label>
        <label>Array size <select value={size} onChange={e => setSize(+e.target.value)}>{[4, 6, 8, 10, 12].map(n => <option key={n}>{n}</option>)}</select></label>
        <span className="chips">{['Hi Bob', 'Alexander'].map(t => <button key={t} className={`chip ${t === typed ? 'on' : ''}`} onClick={() => setTyped(t)}>{t}</button>)}</span>
      </div>
      <Player key={`${typed}|${size}`} code={FGETS_CODE.replace('SIZE', String(size))} steps={steps} />
    </div>
  );
}
