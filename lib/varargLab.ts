/* Variable-argument lab model: a CONCEPTUAL walk over the extra arguments of a variadic call.
 *
 * It does not model any machine calling convention (registers, stack slots). It models what the C standard
 * guarantees: the caller converts each extra argument with the default argument promotions (char, short and
 * _Bool to int; float to double), and the callee fetches them one at a time, in order, with va_arg(ap, T),
 * naming the type T itself. Fetching a type that is not compatible with what was passed, or fetching more
 * arguments than were passed, is undefined behaviour: the model reports it and stops instead of inventing a value.
 * Unused trailing arguments are allowed and simply ignored.
 *
 * Four functions, the ones in lib/lessons/variadic.ts:
 *   int sum(int count, ...)              count ints
 *   int max_of(int count, ...)           count ints, INT_MIN when count is 0
 *   double average(int count, ...)       count doubles, 0.0 when count is 0
 *   int mini_printf(const char *fmt, ...) %d %c %s %x %% (any other %y is printed as it is; a lone % at the end prints nothing)
 * tests/unit/varargLab.test.cjs compiles the same functions with gcc and compares every defined result. */

export type Written = 'int' | 'char' | 'short' | 'unsigned' | 'float' | 'double' | 'string';
export type Passed = 'int' | 'unsigned int' | 'double' | 'char *';
export type Arg = { src: string; written: Written; passed: Passed; value: number | string };
export type Mode = 'sum' | 'max' | 'average' | 'printf';

export const INT_MIN = -2147483648, INT_MAX = 2147483647, UINT_MAX = 4294967295;

const PASSED: Record<Written, Passed> = { int: 'int', char: 'int', short: 'int', unsigned: 'unsigned int', float: 'double', double: 'double', string: 'char *' };

/** Parses one argument as it would be written in C. Returns an error message for anything outside the supported forms. */
export function parseArg(text: string): Arg | { error: string } {
  const src = text.trim();
  let m: RegExpMatchArray | null;
  const mk = (written: Written, value: number | string): Arg => ({ src, written, passed: PASSED[written], value });
  if ((m = src.match(/^"([^"\\]*)"$/))) return mk('string', m[1]);
  if ((m = src.match(/^'([ -&(-[\]-~])'$/))) return mk('char', m[1].charCodeAt(0));
  if ((m = src.match(/^\((char|short)\)\s*([+-]?\d+)$/))) {
    const v = Number(m[2]);
    const [lo, hi] = m[1] === 'char' ? [-128, 127] : [-32768, 32767];
    if (v < lo || v > hi) return { error: `${v} does not fit in a ${m[1]} here (${lo} to ${hi}); pick a value in range.` };
    return mk(m[1] as Written, v);
  }
  if ((m = src.match(/^(\d{1,10})[uU]$/))) {
    const v = Number(m[1]);
    return v <= UINT_MAX ? mk('unsigned', v) : { error: `${v} is larger than UINT_MAX.` };
  }
  if ((m = src.match(/^[+-]?\d{1,10}$/))) {
    const v = Number(src);
    return v >= INT_MIN && v <= INT_MAX ? mk('int', v) : { error: `${src} does not fit in an int; this lab keeps to int values.` };
  }
  if ((m = src.match(/^([+-]?(?:\d+\.\d*|\.\d+|\d+(?:\.\d*)?[eE][+-]?\d+|\d+\.\d*[eE][+-]?\d+))([fF]?)$/))) {
    const v = Number(m[1]);
    if (!Number.isFinite(v)) return { error: 'That value is too large.' };
    return m[2] ? mk('float', Math.fround(v)) : mk('double', v);
  }
  return { error: `Write an int (42), an unsigned int (42u), a char ('A' or (char)65), a short ((short)7), a double (2.5), a float (2.5f) or a string ("hi").` };
}

export type Step = {
  /** the source line of the function that runs in this step */
  line: string;
  /** index of the argument fetched in this step (into the args list); -1 when no argument is fetched */
  at: number;
  /** how many arguments have been fetched after this step */
  used: number;
  /** the type named in va_arg, when this step fetches */
  requested?: Passed;
  /** the value fetched, as C would see it */
  got?: string;
  /** running state, e.g. "total = 30" */
  state: string;
  /** mini_printf: the output so far, and the position in the format string */
  out?: string;
  fmtPos?: number;
  text: string;
  ub?: string;
};

export type Result = { steps: Step[]; ret?: string; retNum?: number; output?: string; ub?: string; unused: number };

/** Can va_arg(ap, want) read an argument that was passed as `a`? (C17 7.16.1.1p2) */
function compatible(want: Passed, a: Arg): string | null {
  if (want === a.passed) return null;
  if (want === 'int' && a.passed === 'unsigned int') return (a.value as number) <= INT_MAX ? null : `The argument is the unsigned int ${a.value}, which an int cannot represent.`;
  if (want === 'unsigned int' && a.passed === 'int') return (a.value as number) >= 0 ? null : `The argument is the int ${a.value}; a negative value is not representable as unsigned int, so va_arg(ap, unsigned int) may not read it.`;
  return `va_arg asks for ${want === 'char *' ? 'a char *' : want === 'int' ? 'an int' : want === 'unsigned int' ? 'an unsigned int' : 'a double'}, but the caller passed ${a.src}, which arrives as ${a.passed === 'char *' ? 'a char *' : a.passed === 'int' ? 'an int' : a.passed === 'double' ? 'a double' : 'an unsigned int'}${a.written !== typeOfPassed(a.passed) ? ` (a ${a.written === 'string' ? 'string literal' : a.written} promoted)` : ''}.`;
}
const typeOfPassed = (p: Passed): Written => (p === 'unsigned int' ? 'unsigned' : p === 'char *' ? 'string' : p);

const shown = (a: Arg) => (a.passed === 'char *' ? `"${a.value}"` : a.passed === 'double' ? fmtG(a.value as number) : String(a.value));

/** %g-like display of a double, enough to recognise the value. */
export function fmtG(v: number) { return Number.isInteger(v) && Math.abs(v) < 1e15 ? v.toFixed(1) : String(+v.toPrecision(9)); }

/** printf("%.Nf") with glibc's rounding of exact ties (half to even on the exact binary value). */
export function fmtFixed(v: number, digits: number): string {
  const s = v.toFixed(digits);
  const scaled = v * 10 ** digits;
  if (Math.abs(scaled) < 2 ** 50 && !Number.isInteger(scaled) && Number.isInteger(scaled * 2)) {
    const lower = Math.floor(scaled), even = lower % 2 === 0 ? lower : lower + 1;
    return (even / 10 ** digits).toFixed(digits);
  }
  return s;
}

function fetch(args: Arg[], used: number, want: Passed, line: string, state: string): Step {
  if (used >= args.length)
    return { line, at: -1, used, requested: want, state, text: '', ub: `va_arg is called for argument ${used + 1}, but the caller passed only ${args.length} extra argument${args.length === 1 ? '' : 's'}. There is nothing defined to read: this is undefined behaviour, and a real program may read garbage or crash. The callee cannot detect it; the count or the format string must be right.` };
  const a = args[used];
  const bad = compatible(want, a);
  if (bad) return { line, at: used, used, requested: want, state, text: '', ub: `${bad} The types do not match, so the behaviour is undefined: the bits of one type are not reinterpreted reliably as the other.` };
  return { line, at: used, used: used + 1, requested: want, got: shown(a), state, text: '' };
}

/** Runs one of the counted functions (sum, max, average). */
export function runCounted(mode: 'sum' | 'max' | 'average', count: number, args: Arg[]): Result {
  const steps: Step[] = [];
  const fn = mode === 'sum' ? 'sum' : mode === 'max' ? 'max_of' : 'average';
  const want: Passed = mode === 'average' ? 'double' : 'int';
  let acc = mode === 'max' ? INT_MIN : 0, used = 0;
  const st = () => (mode === 'sum' ? `total = ${acc}` : mode === 'max' ? `best = ${acc === INT_MIN ? 'INT_MIN' : acc}` : `total = ${fmtG(acc)}`);
  steps.push({ line: 'va_start(args, count);', at: -1, used: 0, state: st(), text: `The cursor is placed just after the last named parameter, \`count\` = ${count}. ${count} argument${count === 1 ? '' : 's'} will be read as \`${want}\`.` });
  for (let i = 0; i < count; i++) {
    const line = mode === 'sum' ? 'total += va_arg(args, int);' : mode === 'max' ? 'int v = va_arg(args, int);' : 'total += va_arg(args, double);';
    const s = fetch(args, used, want, line, st());
    if (s.ub) { steps.push(s); return { steps, ub: s.ub, unused: Math.max(0, args.length - used) }; }
    const v = args[used].value as number;
    used = s.used;
    if (mode === 'sum') {
      const nv = acc + v;
      if (nv > INT_MAX || nv < INT_MIN) {
        const ub = `${acc} + ${v} = ${nv} does not fit in an int: signed overflow is undefined behaviour.`;
        steps.push({ ...s, state: st(), ub, text: '' });
        return { steps, ub, unused: args.length - used };
      }
      acc = nv;
      s.text = `Fetch argument ${i + 1} as an \`int\`: ${v}. Add it to the total.`;
    } else if (mode === 'max') {
      const better = v > acc;
      s.text = `Fetch argument ${i + 1} as an \`int\`: ${v}. ${better ? `It is larger than the best so far, so it becomes the new best.` : 'It is not larger than the best so far.'}`;
      if (better) acc = v;
    } else {
      acc += v;
      s.text = `Fetch argument ${i + 1} as a \`double\`: ${fmtG(v)}. Add it to the total.`;
    }
    s.state = st();
    steps.push(s);
  }
  steps.push({ line: 'va_end(args);', at: -1, used, state: st(), text: `The loop ran ${count} time${count === 1 ? '' : 's'}. \`va_end\` finishes the traversal.${args.length > used ? ` ${args.length - used} extra argument${args.length - used === 1 ? ' was' : 's were'} passed but never read: that is allowed and harmless.` : ''}` });
  let ret: string, retNum: number;
  if (mode === 'average') { retNum = count > 0 ? acc / count : 0; ret = fmtFixed(retNum, 2); }
  else { retNum = acc; ret = String(acc); }
  steps.push({ line: mode === 'average' ? 'return count > 0 ? total / count : 0.0;' : mode === 'sum' ? 'return total;' : 'return best;', at: -1, used, state: st(), text: `${fn} returns ${mode === 'average' ? `${ret} (printed with %.2f)` : ret}${mode === 'max' && count === 0 ? ' (INT_MIN, because no value was read)' : ''}.` });
  return { steps, ret, retNum, unused: args.length - used };
}

const visible = (c: number) => {
  const b = ((c % 256) + 256) % 256;
  return b >= 32 && b < 127 ? String.fromCharCode(b) : b === 10 ? '\n' : `\\x${b.toString(16).padStart(2, '0')}`;
};

/** Runs mini_printf(fmt, args...). */
export function runPrintf(fmt: string, args: Arg[]): Result {
  const steps: Step[] = [];
  let out = '', n = 0, used = 0;
  steps.push({ line: 'va_start(ap, fmt);', at: -1, used: 0, state: 'n = 0', out, fmtPos: 0, text: 'The cursor is placed after the last named parameter, `fmt`. Only the format string says how many arguments follow and of which types.' });
  let text = '';
  const flushText = (pos: number) => {
    if (!text) return;
    steps.push({ line: 'putchar(*p); n++;', at: -1, used, state: `n = ${n}`, out, fmtPos: pos, text: `Ordinary characters \`${text.replace(/\n/g, '\\n')}\` are copied to the output; no argument is used.` });
    text = '';
  };
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c !== '%') { out += c; n++; text += c; continue; }
    flushText(i);
    const spec = fmt[i + 1];
    if (spec === undefined) {
      steps.push({ line: "case '\\0': p--; break;", at: -1, used, state: `n = ${n}`, out, fmtPos: i, text: 'A lone `%` at the very end: this implementation prints nothing for it and stops. (For the real printf this is undefined.)' });
      break;
    }
    i++;
    if (spec === '%') { out += '%'; n++; steps.push({ line: "case '%': putchar('%'); n++; break;", at: -1, used, state: `n = ${n}`, out, fmtPos: i, text: '`%%` prints one `%` and uses no argument.' }); continue; }
    const want: Passed | null = spec === 'd' || spec === 'c' ? 'int' : spec === 's' ? 'char *' : spec === 'x' ? 'unsigned int' : null;
    if (!want) {
      out += '%' + spec; n += 2;
      steps.push({ line: "default: putchar('%'); putchar(*p); n += 2;", at: -1, used, state: `n = ${n}`, out, fmtPos: i, text: `\`%${spec}\` is not supported by this small implementation, so it prints the two characters as they are and uses no argument. (The real printf would treat an unknown conversion as undefined behaviour.)` });
      continue;
    }
    const line = spec === 'd' ? "case 'd': print_int(va_arg(ap, int)); break;" : spec === 'c' ? "case 'c': putchar(va_arg(ap, int)); break;" : spec === 's' ? "case 's': print_str(va_arg(ap, char *)); break;" : "case 'x': print_hex(va_arg(ap, unsigned int)); break;";
    const s = fetch(args, used, want, line, `n = ${n}`);
    s.out = out; s.fmtPos = i;
    if (s.ub) { steps.push(s); return { steps, output: out, ub: s.ub, unused: Math.max(0, args.length - used) }; }
    const a = args[used];
    used = s.used;
    let piece: string;
    if (spec === 'd') piece = String(a.value);
    else if (spec === 'c') piece = visible(a.value as number);
    else if (spec === 's') piece = a.value as string;
    else piece = ((a.value as number) >>> 0).toString(16);
    out += piece; n += spec === 'c' ? 1 : piece.length;
    s.state = `n = ${n}`; s.out = out;
    s.text = `\`%${spec}\` asks for ${want === 'char *' ? 'a `char *`' : want === 'int' ? 'an `int`' : 'an `unsigned int`'}: argument ${used} is ${a.src}${a.written !== typeOfPassed(a.passed) ? `, which was promoted to ${a.passed} by the caller` : ''}. It is printed as \`${piece.replace(/\n/g, '\\n')}\`.`;
    steps.push(s);
  }
  flushText(fmt.length);
  steps.push({ line: 'va_end(ap); return n;', at: -1, used, state: `n = ${n}`, out, fmtPos: fmt.length, text: `End of the format string. mini_printf returns ${n}, the number of characters written.${args.length > used ? ` ${args.length - used} argument${args.length - used === 1 ? ' was' : 's were'} never asked for by the format: ignored, which is allowed.` : ''}` });
  return { steps, ret: String(n), retNum: n, output: out, unused: args.length - used };
}

export function run(mode: Mode, count: number, fmt: string, args: Arg[]): Result {
  return mode === 'printf' ? runPrintf(fmt, args) : runCounted(mode, count, args);
}

/** The C call the lab is showing. */
export function callText(mode: Mode, count: number, fmt: string, args: Arg[]): string {
  const rest = args.map(a => a.src).join(', ');
  if (mode === 'printf') return `mini_printf(${JSON.stringify(fmt)}${rest ? ', ' + rest : ''})`;
  return `${mode === 'sum' ? 'sum' : mode === 'max' ? 'max_of' : 'average'}(${count}${rest ? ', ' + rest : ''})`;
}

/** The C source of the four functions, shared with the unit test so the model and the program cannot drift apart. */
export const C_FUNCTIONS = `#include <stdio.h>
#include <stdarg.h>
#include <limits.h>

int sum(int count, ...)
{
    va_list args;
    va_start(args, count);
    int total = 0;
    for (int i = 0; i < count; i++)
        total += va_arg(args, int);
    va_end(args);
    return total;
}

int max_of(int count, ...)
{
    va_list args;
    va_start(args, count);
    int best = INT_MIN;
    for (int i = 0; i < count; i++) {
        int v = va_arg(args, int);
        if (v > best)
            best = v;
    }
    va_end(args);
    return best;
}

double average(int count, ...)
{
    va_list args;
    va_start(args, count);
    double total = 0.0;
    for (int i = 0; i < count; i++)
        total += va_arg(args, double);
    va_end(args);
    return count > 0 ? total / count : 0.0;
}

static int print_int(int v)
{
    char digits[12];
    int len = 0, n = 0;
    unsigned int u = v < 0 ? 0u - (unsigned int)v : (unsigned int)v;
    if (v < 0) { putchar('-'); n++; }
    do { digits[len++] = (char)('0' + u % 10); u /= 10; } while (u != 0);
    while (len > 0) { putchar(digits[--len]); n++; }
    return n;
}

static int print_hex(unsigned int u)
{
    char digits[8];
    int len = 0, n = 0;
    do { digits[len++] = "0123456789abcdef"[u % 16]; u /= 16; } while (u != 0);
    while (len > 0) { putchar(digits[--len]); n++; }
    return n;
}

int mini_printf(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    int n = 0;
    for (const char *p = fmt; *p != '\\0'; p++) {
        if (*p != '%') { putchar(*p); n++; continue; }
        p++;
        switch (*p) {
        case 'd': n += print_int(va_arg(ap, int)); break;
        case 'c': putchar(va_arg(ap, int)); n++; break;
        case 's': for (const char *s = va_arg(ap, char *); *s != '\\0'; s++) { putchar(*s); n++; } break;
        case 'x': n += print_hex(va_arg(ap, unsigned int)); break;
        case '%': putchar('%'); n++; break;
        case '\\0': p--; break;                  /* lone % at the end: stop */
        default: putchar('%'); putchar(*p); n += 2; break;
        }
    }
    va_end(ap);
    return n;
}
`;
