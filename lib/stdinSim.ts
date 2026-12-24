/**
 * A model of how scanf, fgets and getchar consume the standard input stream, for the input-buffer visual.
 * Rules follow C17 7.21.6.2 (fscanf), 7.21.7.2 (fgets) and 7.21.7.6 (getc) as glibc implements them, for the
 * supported subset: %d %i %u %x %f %lf %c %s %[...] %n, field widths, * suppression, whitespace and literal
 * characters in the format. tests/unit/stdinSim.test.cjs runs the same calls through gcc and compares.
 */

export type Call = { k: 'scanf'; fmt: string } | { k: 'fgets'; size: number } | { k: 'getchar' };

export type Stored = { conv: string; text: string };
export type CallResult = {
  call: Call;
  /** Input positions [from, to) this call consumed, and the parts that were whitespace it skipped. */
  from: number; to: number; skipped: number[];
  /** scanf: number of assignments, or -1 for EOF; fgets: 1 if it returned the buffer, 0 for NULL; getchar: the value (or -1). */
  ret: number;
  stored: Stored[];
  /** Why scanf stopped early, if it did. */
  stop?: string;
};

const isSpace = (c: string | undefined) => c !== undefined && ' \t\n\v\f\r'.includes(c);
const show = (s: string) => JSON.stringify(s);

type Spec = { suppress: boolean; width: number | null; len: '' | 'l' | 'h' | 'hh'; conv: string; set?: { neg: boolean; chars: string } };

function parseFormat(fmt: string): ({ lit: string } | { ws: true } | { spec: Spec })[] {
  const out: ({ lit: string } | { ws: true } | { spec: Spec })[] = [];
  for (let i = 0; i < fmt.length;) {
    const c = fmt[i];
    if (isSpace(c)) { while (isSpace(fmt[i])) i++; out.push({ ws: true }); continue; }
    if (c !== '%') { out.push({ lit: c }); i++; continue; }
    if (fmt[i + 1] === '%') { out.push({ lit: '%' }); i += 2; continue; }
    const m = /^%(\*?)(\d*)(hh|h|l|ll)?([diuxXfeEgGcsn[])/.exec(fmt.slice(i));
    if (!m) throw new Error(`unsupported conversion at "${fmt.slice(i, i + 4)}"`);
    i += m[0].length;
    const spec: Spec = { suppress: m[1] === '*', width: m[2] ? Number(m[2]) : null, len: (m[3] ?? '') as Spec['len'], conv: m[4] };
    if (spec.conv === '[') {
      let j = i, neg = false;
      if (fmt[j] === '^') { neg = true; j++; }
      let chars = '';
      if (fmt[j] === ']') { chars += ']'; j++; }
      while (j < fmt.length && fmt[j] !== ']') {
        if (fmt[j + 1] === '-' && fmt[j + 2] && fmt[j + 2] !== ']') { for (let k = fmt.charCodeAt(j); k <= fmt.charCodeAt(j + 2); k++) chars += String.fromCharCode(k); j += 3; }
        else chars += fmt[j++];
      }
      if (fmt[j] !== ']') throw new Error('unterminated %[ scanset');
      spec.set = { neg, chars };
      i = j + 1;
    }
    out.push({ spec });
  }
  return out;
}

/** Simulates `calls` in order on the input text. */
export function simulate(input: string, calls: Call[]): CallResult[] {
  let pos = 0;
  const peek = () => input[pos];
  const results: CallResult[] = [];
  for (const call of calls) {
    const from = pos, skipped: number[] = [], stored: Stored[] = [];
    if (call.k === 'getchar') {
      const ret = pos < input.length ? input.charCodeAt(pos++) : -1;
      results.push({ call, from, to: pos, skipped, ret, stored: ret >= 0 ? [{ conv: 'c', text: input[pos - 1] }] : [] });
      continue;
    }
    if (call.k === 'fgets') {
      if (pos >= input.length) { results.push({ call, from, to: pos, skipped, ret: 0, stored: [], stop: 'end of input before any character: fgets returns NULL and leaves the buffer unchanged' }); continue; }
      let s = '';
      while (s.length < call.size - 1 && pos < input.length) { const c = input[pos++]; s += c; if (c === '\n') break; }
      results.push({ call, from, to: pos, skipped, ret: 1, stored: [{ conv: 's', text: s }], stop: !s.endsWith('\n') && pos < input.length ? `the buffer filled up: ${call.size - 1} characters plus '\\0'; the rest of the line stays in the input` : undefined });
      continue;
    }
    // scanf
    let assigned = 0, inputFailure = false, stop: string | undefined, count = 0;
    const skipWs = () => { while (isSpace(peek())) { skipped.push(pos); pos++; } };
    outer: for (const d of parseFormat(call.fmt)) {
      if ('ws' in d) { skipWs(); continue; }
      if ('lit' in d) {
        if (pos >= input.length) { inputFailure = true; stop = 'end of input'; break; }
        if (peek() !== d.lit) { stop = `the format expects ${show(d.lit)} but the input has ${show(peek())}: matching failure, the character stays in the input`; break; }
        pos++; continue;
      }
      const sp = d.spec;
      if (sp.conv === 'n') { if (!sp.suppress) stored.push({ conv: '%n', text: String(pos - from) }); continue; }
      if (sp.conv !== 'c' && sp.conv !== '[') skipWs();
      if (pos >= input.length) { inputFailure = true; stop = 'end of input before this conversion'; break; }
      const w = sp.width ?? Infinity;
      let text = '';
      const take = (ok: (c: string, sofar: string) => boolean) => { while (text.length < w && pos < input.length && ok(input[pos], text)) text += input[pos++]; };
      switch (sp.conv) {
        case 'c': { const n = sp.width ?? 1; while (text.length < n && pos < input.length) text += input[pos++]; break; }
        case 's': take(c => !isSpace(c)); break;
        case '[': take(c => sp.set!.neg !== sp.set!.chars.includes(c)); break;
        case 'd': case 'u':
          take((c, t) => (t === '' && (c === '+' || c === '-')) || /\d/.test(c)); break;
        case 'i': case 'x': case 'X': {
          const hex = sp.conv !== 'i';
          take((c, t) => (t === '' && (c === '+' || c === '-'))
            || /\d/.test(c) && (hex || !/^[+-]?0[0-7]*$/.test(t) || /[0-7]/.test(c) || t.replace(/^[+-]/, '') === '')
            || (/[xX]/.test(c) && /^[+-]?0$/.test(t))
            || (/[a-fA-F]/.test(c) && (hex || /^[+-]?0[xX]/.test(t))));
          break;
        }
        default: // f e g
          take((c, t) => (/^[+-]?$/.test(t) && (c === '+' || c === '-') && t === '') || /\d/.test(c)
            || (c === '.' && !/[.eE]/.test(t)) || (/[eE]/.test(c) && /\d/.test(t) && !/[eE]/.test(t))
            || ((c === '+' || c === '-') && /[eE]$/.test(t)));
      }
      const numeric = 'diuxXfeEg'.includes(sp.conv);
      const hexDigits = sp.conv === 'x' || sp.conv === 'X' || (sp.conv === 'i' && /^[+-]?0[xX]/.test(text));
      const hasDigit = hexDigits ? /[0-9a-fA-F]/.test(text.replace(/^[+-]?0[xX]/, '')) || /^[+-]?0/.test(text) : /\d/.test(text);
      if (!text || (numeric && !hasDigit)) {
        stop = `no ${sp.conv === 'c' ? 'character' : numeric ? 'number' : 'match'} at ${show(peek() ?? '')}: matching failure; ${text ? `the ${show(text)} already read is lost, ` : ''}the rest stays in the input`;
        break outer;
      }
      if (!sp.suppress) { stored.push({ conv: `%${sp.len}${sp.conv === '[' ? '[…]' : sp.conv}`, text: numeric ? formatNumber(text, sp) : text }); assigned++; }
      count++;
    }
    // C17 7.21.6.2p16 asks for EOF only when the input fails before the first conversion completes; glibc returns EOF
    // whenever nothing was assigned, even after a completed %*c. The model follows glibc and says so.
    const ret = inputFailure && assigned === 0 ? -1 : assigned;
    if (inputFailure && assigned === 0 && count > 0) stop = `${stop ? stop + '. ' : ''}glibc returns EOF because nothing was stored; C17 would return 0 here, since a suppressed conversion completed. Test for != the expected count, which works with both`;
    results.push({ call, from, to: pos, skipped, ret, stored, stop });
  }
  return results;
}

function formatNumber(text: string, sp: Spec) {
  if ('fFeEgG'.includes(sp.conv)) { const x = Number(text); return Number.isInteger(x) ? x.toFixed(1) : String(x); }
  const neg = text.startsWith('-'), t = text.replace(/^[+-]/, '');
  const base = sp.conv === 'x' || sp.conv === 'X' ? 16 : sp.conv === 'i' ? (/^0[xX]/.test(t) ? 16 : /^0/.test(t) && t.length > 1 ? 8 : 10) : 10;
  const digits = base === 16 ? t.replace(/^0[xX]/, '') : t;
  const v = BigInt(base === 16 ? `0x${digits}` : base === 8 ? `0o${digits.slice(1)}` : digits);
  return String(neg ? -v : v);
}

/** The variables and C statements that perform `calls`, then print what each one returned and stored. */
export function programFor(calls: Call[]) {
  const decl: string[] = [], body: string[] = [];
  let v = 0;
  calls.forEach((c, i) => {
    if (c.k === 'getchar') {
      decl.push(`int ch${i};`);
      body.push(`    ch${i} = getchar();`, `    printf("getchar #${i + 1}: %d\\n", ch${i});`);
      return;
    }
    if (c.k === 'fgets') {
      decl.push(`char line${i}[${c.size}] = "";`);
      body.push(`    if (fgets(line${i}, sizeof line${i}, stdin)) { printf("fgets #${i + 1}: ["); for (char *p = line${i}; *p; p++) printf(*p == '\\n' ? "\\\\n" : "%c", *p); printf("]\\n"); }`,
        `    else printf("fgets #${i + 1}: NULL\\n");`);
      return;
    }
    const names: string[] = [], prints: string[] = [];
    let k = 0;
    const guard = (stmt: string) => { prints.push(`if (r > ${k++}) ${stmt}`); };
    for (const d of parseFormat(c.fmt)) {
      if (!('spec' in d) || d.spec.suppress) continue;
      const s = d.spec, n = `v${v++}`;
      if (s.conv === 'c' && (s.width ?? 1) === 1) { decl.push(`char ${n} = '?';`); names.push(`&${n}`); guard(`printf(" [%c]", ${n});`); }
      else if (s.conv === 'c') { decl.push(`char ${n}[64] = "";`); names.push(n); guard(`printf(" [%.${s.width}s]", ${n});`); }
      else if (s.conv === 's' || s.conv === '[') { decl.push(`char ${n}[64] = "";`); names.push(n); guard(`printf(" [%s]", ${n});`); }
      else if ('feEgG'.includes(s.conv)) { const t = s.len === 'l' ? 'double' : 'float'; decl.push(`${t} ${n} = 0;`); names.push(`&${n}`); guard(`printf(" [%g]", ${s.len === 'l' ? n : `(double)${n}`});`); }
      else if (s.conv === 'n') { decl.push(`int ${n} = -1;`); names.push(`&${n}`); prints.push(`if (${n} != -1) printf(" [n=%d]", ${n});`); }
      else { const t = s.conv === 'd' || s.conv === 'i' ? 'int' : 'unsigned'; decl.push(`${t} ${n} = 0;`); names.push(`&${n}`); guard(`printf(" [%${t === 'int' ? 'd' : 'u'}]", ${n});`); }
    }
    body.push(`    {`, `        int r = scanf(${JSON.stringify(c.fmt)}${names.map(n => `, ${n}`).join('')});`, `        printf("scanf #${i + 1} returned %d:", r);`, ...prints.map(p => `        ${p}`), `        printf("\\n");`, `    }`);
  });
  body.push('    printf("left in the input:");', '    for (int c; (c = getchar()) != EOF; )', '        printf(" %d", c);', '    printf("\\n");');
  return ['#include <stdio.h>', '', 'int main(void)', '{', ...decl.map(d => `    ${d}`), ...body, '    return 0;', '}'].join('\n');
}

/** What programFor(calls) prints, as predicted by the model (used by the tests and shown in the lab). */
export function predictedOutput(input: string, calls: Call[]) {
  const r = simulate(input, calls), lines: string[] = [];
  r.forEach((x, i) => {
    if (x.call.k === 'getchar') lines.push(`getchar #${i + 1}: ${x.ret}`);
    else if (x.call.k === 'fgets') lines.push(x.ret ? `fgets #${i + 1}: [${x.stored[0].text.replace(/\n/g, '\\n')}]` : `fgets #${i + 1}: NULL`);
    else lines.push(`scanf #${i + 1} returned ${x.ret}:` + x.stored.map(s => (s.conv === '%n' ? ` [n=${s.text}]` : ` [${s.conv.endsWith('f') || s.conv.endsWith('e') || s.conv.endsWith('g') ? String(Number(s.text)) : s.text}]`)).join(''));
  });
  const end = r.length ? r[r.length - 1].to : 0;
  lines.push('left in the input:' + [...input.slice(end)].map(c => ` ${c.charCodeAt(0)}`).join(''));
  return lines.join('\n') + '\n';
}
