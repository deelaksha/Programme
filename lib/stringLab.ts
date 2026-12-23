/* String lab model: a `char buf[N]` and the <string.h>/<stdio.h> calls that write or read it.
   Results follow C17 and glibc on x86-64 Linux; tests/unit/stringLab.test.cjs runs the same sequences as real C.
   An operation that would write (or read) past the end is NOT simulated: the model stops before it and says why. */

/** A byte of the buffer; null means indeterminate (never given a value). */
export type Byte = number | null;

export type Op =
  | { k: 'strcpy'; src: string }
  | { k: 'strncpy'; src: string; n: number }
  | { k: 'strcat'; src: string }
  | { k: 'strncat'; src: string; n: number }
  | { k: 'strlen' }
  | { k: 'strcmp'; s2: string }
  | { k: 'snprintf'; size: number; fmt: '%s' | '%d'; arg: string } // arg: decoded text for %s, digits for %d
  | { k: 'fgets'; size: number }
  | { k: 'loop'; from: number; to: number; ch: number; plusI: boolean };

/** `init` is the literal's characters (escapes already decoded) or null for `char buf[N];` with no initialiser. */
export type Setup = { n: number; init: string | null; stdin: string };

export type Flag = {
  kind: 'overflow' | 'read-past' | 'indeterminate' | 'too-long';
  /** bytes the operation needs (writes) or the index it would read; compared with N */
  need: number;
  msg: string;
};

export type Step = {
  code: string;
  bytes: Byte[];
  written: number[];
  scanned: number[];
  at?: number;          // strcmp: position where the comparison stopped
  ret?: string;         // what the call returns, as C would print it
  retNum?: number;      // the numeric return value (strlen, strcmp, snprintf)
  text: string;         // explanation, with `code` and **bold**
  note?: string;        // a warning that is not undefined behaviour (no '\0' written, truncation)
  flag?: Flag;          // set when the model stopped: bytes are as before this step (a loop keeps the iterations that were safe)
  stdinPos: number;     // how much of stdin has been consumed after this step
};

export type Run = { steps: Step[]; stopped: boolean };

/* ───────── literals ───────── */

/** Decodes the escapes a learner may type in a string literal: \n \t \\ \" \0. Returns null if the text is not valid. */
export function unescape(s: string): string | null {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      const e = s[++i];
      const m = ({ n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'", '0': '\0' } as Record<string, string>)[e];
      if (m === undefined) return null;
      out += m;
    } else if (c === '"' || c.charCodeAt(0) < 32 && c !== '\n' && c !== '\t' || c.charCodeAt(0) > 126) return null;
    else out += c;
  }
  return out;
}

/** Writes bytes back as a C string literal (without quotes). */
export function escape(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 0) out += /[0-7]/.test(s[i + 1] ?? '') ? '\\000' : '\\0';
    else if (c === 10) out += '\\n';
    else if (c === 9) out += '\\t';
    else if (c === 92) out += '\\\\';
    else if (c === 34) out += '\\"';
    else out += s[i];
  }
  return out;
}

/** How one byte is shown in a cell. */
export const showChar = (b: Byte) => (b === null ? '?' : b === 0 ? '\\0' : b === 10 ? '\\n' : b === 9 ? '\\t' : b >= 32 && b < 127 ? String.fromCharCode(b) : '·');
export const charLit = (c: number) => `'${c === 0 ? '\\0' : c === 10 ? '\\n' : c === 9 ? '\\t' : c === 39 ? "\\'" : c === 92 ? '\\\\' : String.fromCharCode(c)}'`;

const cstrlen = (s: string) => { const z = s.indexOf('\0'); return z < 0 ? s.length : z; };
const q = (s: string) => `"${escape(s)}"`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Text a snprintf call produces (a %s argument is already decoded), or null for a %d argument that is not an int. */
export function formatted(fmt: '%s' | '%d', arg: string): string | null {
  if (fmt === '%s') return arg.slice(0, cstrlen(arg));
  if (!/^-?\d{1,10}$/.test(arg.trim())) return null;
  const v = Number(arg.trim());
  return v >= -2147483648 && v <= 2147483647 ? String(v) : null;
}

export function opCode(op: Op): string {
  switch (op.k) {
    case 'strcpy': return `strcpy(buf, ${q(op.src)});`;
    case 'strncpy': return `strncpy(buf, ${q(op.src)}, ${op.n});`;
    case 'strcat': return `strcat(buf, ${q(op.src)});`;
    case 'strncat': return `strncat(buf, ${q(op.src)}, ${op.n});`;
    case 'strlen': return 'len = strlen(buf);';
    case 'strcmp': return `r = strcmp(buf, ${q(op.s2)});`;
    case 'snprintf': return `r = snprintf(buf, ${op.size}, "${op.fmt}", ${op.fmt === '%s' ? q(op.arg) : op.arg.trim()});`;
    case 'fgets': return `p = fgets(buf, ${op.size}, stdin);`;
    case 'loop': return `for (int i = ${op.from}; i < ${op.to}; i++) buf[i] = ${charLit(op.ch)}${op.plusI ? ' + i' : ''};`;
  }
}

export const declCode = (s: Setup) => (s.init === null ? `char buf[${s.n}];` : `char buf[${s.n}] = ${q(s.init)};`);

/* ───────── running ───────── */

const OVERFLOW = (n: number, need: number, what: string) =>
  `This needs **${plural(need, 'byte')}** but \`buf\` has only **${n}**. ${what} would write past the end of the array: **undefined behaviour**. ` +
  `C does not say what happens: it may overwrite other variables, crash, or seem to work. The lab stops here instead of pretending to know.`;

/** Finds the terminating '\0' of buf the way strlen does; or the reason it cannot. */
function scan(b: Byte[]): { len: number } | { flag: Flag; scanned: number[] } {
  for (let i = 0; i < b.length; i++) {
    if (b[i] === null) return { scanned: range(0, i + 1), flag: { kind: 'indeterminate', need: i, msg: `\`buf[${i}]\` was never given a value, so its contents are **indeterminate**. The scan would read whatever happens to be in memory; if no \`'\\0'\` turns up before the end it reads past the array (**undefined behaviour**). The result cannot be predicted, so the lab stops.` } };
    if (b[i] === 0) return { len: i };
  }
  return { scanned: range(0, b.length), flag: { kind: 'read-past', need: b.length, msg: `There is no \`'\\0'\` anywhere in \`buf[0]\` to \`buf[${b.length - 1}]\`. The scan would continue into \`buf[${b.length}]\` and beyond, reading memory that is not part of the array: **undefined behaviour**. The lab stops here.` } };
}
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);

export function run(setup: Setup, ops: Op[]): Run {
  const N = setup.n;
  const steps: Step[] = [];
  let b: Byte[];
  // the declaration
  if (setup.init === null) {
    b = Array(N).fill(null);
    steps.push({ code: declCode(setup), bytes: b, written: [], scanned: [], stdinPos: 0, text: `\`buf\` is ${plural(N, 'byte')} with **no initialiser**: a local array starts with indeterminate contents (shown as ?). Write a string into it before reading it.` });
  } else {
    const L = setup.init.length;
    if (L > N) {
      steps.push({ code: declCode(setup), bytes: Array(N).fill(null), written: [], scanned: [], stdinPos: 0, text: '',
        flag: { kind: 'too-long', need: L, msg: `The literal has ${plural(L, 'character')} but \`buf\` holds ${N}. An initialiser may not provide more values than the array holds (a constraint violation): gcc warns *initializer-string for array of 'char' is too long* and drops the extra characters. Make \`N\` at least ${L + 1} or leave the size out: \`char buf[] = ${q(setup.init)};\`.` } });
      return { steps, stopped: true };
    }
    b = range(0, N).map(i => (i < L ? setup.init!.charCodeAt(i) : 0));
    steps.push({ code: declCode(setup), bytes: b, written: range(0, N), scanned: [], stdinPos: 0,
      text: `The ${plural(L, 'character')} of the literal are copied into \`buf\`${L < N ? ` and **every remaining byte (${N - L}) is set to \`'\\0'\`**` : ''}.`,
      note: L === N ? `The literal fills all ${N} bytes, so **no \`'\\0'\` is stored**. This is allowed in C (not in C++), but \`buf\` is not a string: \`strlen(buf)\` would read past the end.` : undefined });
  }
  let pos = 0;
  for (const op of ops) {
    const s = step(op, b, N, setup.stdin, pos);
    steps.push(s);
    if (s.flag) return { steps, stopped: true };
    b = s.bytes; pos = s.stdinPos;
  }
  return { steps, stopped: false };
}

function step(op: Op, before: Byte[], N: number, stdin: string, pos: number): Step {
  const code = opCode(op);
  const base = { code, bytes: before, written: [] as number[], scanned: [] as number[], stdinPos: pos };
  const stop = (need: number, what: string, kind: Flag['kind'] = 'overflow', scanned: number[] = []): Step =>
    ({ ...base, scanned, text: '', flag: { kind, need, msg: OVERFLOW(N, need, what) } });
  const write = (at: number, s: string) => { const b = before.slice(); for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); return b; };

  switch (op.k) {
    case 'strcpy': {
      const src = op.src.slice(0, cstrlen(op.src)), need = src.length + 1;
      if (need > N) return stop(need, `\`strcpy\` copies all ${plural(src.length, 'character')} plus the \`'\\0'\`; it does not know how big \`buf\` is and`);
      return { ...base, bytes: write(0, src + '\0'), written: range(0, need), ret: 'buf',
        text: `Copies ${plural(src.length, 'character')} and then the \`'\\0'\` into \`buf[0]\` to \`buf[${need - 1}]\`.${need < N ? ` Bytes after \`buf[${need - 1}]\` are left as they were.` : ''} Returns \`buf\`.` };
    }
    case 'strncpy': {
      const L = cstrlen(op.src), n = op.n;
      if (n > N) return stop(n, `\`strncpy\` always writes exactly ${n} bytes (characters, then \`'\\0'\` padding), so it`);
      const copied = Math.min(L, n), s = op.src.slice(0, copied) + '\0'.repeat(n - copied);
      const noNul = L >= n;
      return { ...base, bytes: write(0, s), written: range(0, n), ret: 'buf',
        text: noNul ? `Copies the first ${plural(n, 'character')} of the source and stops: the limit is reached before the source's \`'\\0'\`.`
          : `Copies ${plural(L, 'character')}, then pads with \`'\\0'\` up to ${n} bytes (${plural(n - L, 'zero byte')}).`,
        note: noNul && n > 0 ? `**No \`'\\0'\` was written.** \`strncpy\` does not terminate when the source has ${n} or more characters, so${before.slice(n).includes(0) ? ` the string now ends wherever the next \`'\\0'\` after \`buf[${n - 1}]\` happens to be` : ' `buf` is not a string: `strlen` or `printf("%s")` would read past the end'}. Fix: \`buf[sizeof buf - 1] = '\\0';\` after the call.` : undefined };
    }
    case 'strcat': case 'strncat': {
      const sc = scan(before);
      if ('flag' in sc) return { ...base, scanned: sc.scanned, text: '', flag: { ...sc.flag, msg: `\`${op.k}\` first looks for the end of the string already in \`buf\`. ${sc.flag.msg}` } };
      const L = cstrlen(op.src), add = op.k === 'strcat' ? L : Math.min(L, op.n), need = sc.len + add + 1;
      if (need > N) return stop(need, `Appending ${plural(add, 'character')} plus \`'\\0'\` after the ${sc.len} already there`, 'overflow', range(0, sc.len + 1));
      return { ...base, bytes: write(sc.len, op.src.slice(0, add) + '\0'), written: range(sc.len, need), scanned: range(0, sc.len + 1), ret: 'buf',
        text: `Finds the \`'\\0'\` at \`buf[${sc.len}]\`, writes ${plural(add, 'character')} from there${op.k === 'strncat' && add < L ? ` (at most ${op.n}, so the rest of the source is left out)` : ''}, then a \`'\\0'\` at \`buf[${need - 1}]\`.${op.k === 'strncat' ? ' Unlike `strncpy`, `strncat` always terminates, and its limit counts the characters added, **not** the size of `buf`.' : ''}` };
    }
    case 'strlen': {
      const sc = scan(before);
      if ('flag' in sc) return { ...base, scanned: sc.scanned, text: '', flag: sc.flag };
      return { ...base, scanned: range(0, sc.len + 1), ret: String(sc.len), retNum: sc.len,
        text: `Counts characters from \`buf[0]\` until it meets \`'\\0'\` at \`buf[${sc.len}]\`: **${sc.len}**. The \`'\\0'\` is not counted, and neither is anything after it (\`sizeof buf\` is ${N}).` };
    }
    case 'strcmp': {
      const s2 = op.s2.slice(0, cstrlen(op.s2)) + '\0';
      for (let i = 0; ; i++) {
        if (i === N) return { ...base, scanned: range(0, N), text: '', flag: { kind: 'read-past', need: N, msg: `\`buf[0]\` to \`buf[${N - 1}]\` all match and none is \`'\\0'\`, so \`strcmp\` would go on to \`buf[${N}]\`, past the end: **undefined behaviour**. The lab stops here.` } };
        const a = before[i];
        if (a === null) return { ...base, scanned: range(0, i + 1), text: '', flag: { kind: 'indeterminate', need: i, msg: `\`buf[${i}]\` was never given a value (indeterminate), so the result cannot be predicted and the scan may run past the end. The lab stops here.` } };
        const c = s2.charCodeAt(i);
        if (a !== c || a === 0) {
          const r = a - c, sign = r < 0 ? 'negative' : r > 0 ? 'positive' : 'zero';
          return { ...base, scanned: range(0, i + 1), at: i, ret: String(r), retNum: r,
            text: r === 0 ? `Every character matches up to and including the \`'\\0'\` at position ${i}: the strings are equal, the result is **0**.`
              : `The first difference is at position ${i}: \`buf[${i}]\` is ${showCode(a)} and the other string has ${showCode(c)}. ${a} ${r < 0 ? '<' : '>'} ${c}, so the result is **${sign}**: \`buf\` sorts ${r < 0 ? 'before' : 'after'} ${q(op.s2.slice(0, cstrlen(op.s2)))}.`,
            note: r !== 0 ? `C only promises the **sign**. glibc on x86-64 returns the difference of the two bytes (as \`unsigned char\`): ${a} − ${c} = ${r}. Compare with \`< 0\`, \`== 0\`, \`> 0\`, never with \`== -1\`.` : undefined };
        }
      }
    }
    case 'snprintf': {
      const out = formatted(op.fmt, op.arg) ?? '', size = op.size;
      const nw = size === 0 ? 0 : Math.min(out.length, size - 1), need = size === 0 ? 0 : nw + 1;
      if (need > N) return stop(need, `The size argument (${size}) is larger than \`buf\`; \`snprintf\` trusts it, and writing ${plural(nw, 'character')} plus \`'\\0'\``);
      const trunc = out.length > nw;
      return { ...base, bytes: size === 0 ? before : write(0, out.slice(0, nw) + '\0'), written: range(0, need), ret: String(out.length), retNum: out.length,
        text: size === 0 ? `With size 0 nothing is written. The return value is still the length of the full output, **${out.length}**: a common way to ask how big a buffer must be.`
          : `The full output is ${q(out)} (${plural(out.length, 'character')}). At most ${size} - 1 = ${size - 1} characters fit, so ${plural(nw, 'character')} and a \`'\\0'\` are written. Returns **${out.length}**, the length it *wanted* to write.`,
        note: size > N ? `The size ${size} is larger than \`buf\` (${N}). It did not overflow this time only because the output was short; pass \`sizeof buf\`.` : trunc && size > 0 ? `**Truncated**: the return value ${out.length} is ≥ the size ${size}. Check with \`if (r >= (int)sizeof buf)\`. Unlike \`strncpy\`, \`snprintf\` always terminates (when size > 0).` : undefined };
    }
    case 'fgets': {
      const size = op.size;
      if (size === 1) return { ...base, bytes: write(0, '\0'), written: [0], ret: 'buf', text: 'With size 1 there is room only for the `\'\\0\'`: glibc stores it, reads nothing and returns `buf`.' };
      const rest = stdin.slice(pos);
      if (rest.length === 0) return { ...base, ret: 'NULL', text: 'No input is left (end of file) and nothing was read: `fgets` returns **NULL** and leaves `buf` unchanged. Always check the return value.' };
      const nl = rest.indexOf('\n');
      const take = Math.min(size - 1, nl < 0 ? rest.length : nl + 1), got = rest.slice(0, take), need = take + 1;
      if (need > N) return stop(need, `The size argument (${size}) is larger than \`buf\`; \`fgets\` trusts it, and storing ${plural(take, 'character')} plus \`'\\0'\``);
      const keptNl = got.endsWith('\n');
      return { ...base, bytes: write(0, got + '\0'), written: range(0, need), stdinPos: pos + take, ret: 'buf',
        text: keptNl ? `Reads ${q(got)}: the whole line **including the \`'\\n'\`**, then adds \`'\\0'\`. Remove the newline with \`buf[strcspn(buf, "\\n")] = '\\0';\`.`
          : take === size - 1 ? `Reads ${plural(take, 'character')} (size − 1 = ${size - 1}) and stops: the line is longer than the buffer. **No \`'\\n'\` in \`buf\`** means the line was cut; the rest (${q(rest.slice(take))}) stays in the input for the next read.`
            : `Reads ${q(got)} and reaches the end of the input without a newline, then adds \`'\\0'\`.`,
        note: size > N ? `The size ${size} is larger than \`buf\` (${N}). It did not overflow this time only because the line was short; pass \`sizeof buf\`.` : !keptNl && take === size - 1 ? `Truncated line: ${q(rest.slice(take, nl < 0 ? undefined : nl + 1))} is still waiting in stdin.` : undefined };
    }
    case 'loop': {
      const b = before.slice(), written: number[] = [];
      const val = (i: number) => (op.ch + (op.plusI ? i : 0)) & 0xff;
      for (let i = op.from; i < op.to; i++) {
        if (i >= N || i < 0) return { ...base, bytes: b, written, text: '',
          flag: { kind: 'overflow', need: op.to, msg: `${written.length ? `Iterations \`i = ${op.from}\` to \`${i - 1}\` ran. ` : ''}The next iteration writes \`buf[${i}]\`, but the valid indexes are 0 to ${N - 1}: writing outside the array is **undefined behaviour**. The lab stops before it. Use \`i < sizeof buf\` (or \`i < ${N}\`) as the loop condition.` } };
        b[i] = val(i); written.push(i);
      }
      return { ...base, bytes: b, written,
        text: written.length ? `Writes ${plural(written.length, 'byte')}: \`buf[${op.from}]\` to \`buf[${op.to - 1}]\`.${written.some(i => b[i] === 0) ? '' : ' A loop writes only what you tell it to: no `\'\\0\'` is added.'}` : 'The condition is false at the start: the loop body never runs.' };
    }
  }
}
const showCode = (c: number) => `${charLit(c)} (${c})`;
