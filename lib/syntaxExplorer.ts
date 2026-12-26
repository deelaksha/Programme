/**
 * The interactive syntax explorer: a syntax template whose parts the learner changes (type, name, value, operator,
 * operand, grouping). Pure functions: from the chosen parts they build
 *   - the statement as clickable tokens, each with an explanation that depends on its context
 *   - the complete C program, which the page compiles and runs with the real gcc
 *   - the declarations and expression handed to the expression engine (lib/cexpr.ts) for step-by-step evaluation
 *   - what gcc is expected to say about it, for the explanation before the learner runs it
 * Values follow the reference platform of lib/cexpr.ts: gcc, x86-64 Linux (int 32 bits, plain char signed).
 */
import { printfFormat, TYPES } from './cexpr';

export type SxTok = { text: string; role: string; explain: string };
export type SxLine = { indent?: number; toks: SxTok[] };
export type Built = {
  /** the statement(s) the template is about, as clickable tokens */
  lines: SxLine[];
  /** the whole program, for gcc */
  program: string;
  /** for the expression engine; absent when the template has nothing to evaluate (an #include line) */
  eval?: { decls: string; expr: string };
  /** what to expect before running: compiler messages and rules that apply to these parts */
  expect: string[];
};

export const SX_TYPES = ['int', 'short', 'long', 'char', 'unsigned int', 'unsigned char', 'float', 'double', '_Bool'] as const;
export const SX_OPS = ['+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>', '==', '!=', '<', '>', '<=', '>=', '&&', '||'] as const;
export const SX_COND_OPS = ['==', '!=', '<', '>', '<=', '>=', '=', '&&', '||', '&'] as const;
export const SX_HEADERS = ['stdio.h', 'limits.h', 'string.h', 'math.h', 'studio.h'] as const;
export const SX_SHAPES = ['a OP b', 'a OP b OP2 c', '(a OP b) OP2 c', 'a OP (b OP2 c)'] as const;

export type IncludeParts = { header: (typeof SX_HEADERS)[number]; quotes: boolean; semicolon: boolean };
export type DeclParts = { type: string; name: string; value: string };
export type ExprParts = { type: string; a: string; b: string; c: string; op: string; op2: string; shape: (typeof SX_SHAPES)[number]; resultType: string };
export type CondParts = { a: string; b: string; op: string; withElse: boolean };
export type Parts = { kind: 'include'; p: IncludeParts } | { kind: 'declaration'; p: DeclParts } | { kind: 'expression'; p: ExprParts } | { kind: 'condition'; p: CondParts };

export const SX_DEFAULTS: Record<Parts['kind'], Parts> = {
  include: { kind: 'include', p: { header: 'stdio.h', quotes: false, semicolon: false } },
  declaration: { kind: 'declaration', p: { type: 'int', name: 'score', value: '10' } },
  expression: { kind: 'expression', p: { type: 'int', a: '10', b: '20', c: '3', op: '+', op2: '*', shape: 'a OP b', resultType: 'int' } },
  condition: { kind: 'condition', p: { a: '7', b: '5', op: '>', withElse: true } },
};

/** Starting points used by lesson pages: a kind, or a kind with different starting parts. */
export const SX_PRESETS: Record<string, Parts> = {
  ...SX_DEFAULTS,
  'condition-assign': { kind: 'condition', p: { a: '0', b: '5', op: '=', withElse: true } },
  'expression-precedence': { kind: 'expression', p: { type: 'int', a: '2', b: '3', c: '4', op: '+', op2: '*', shape: 'a OP b OP2 c', resultType: 'int' } },
};

const KEYWORDS = new Set(['auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if',
  'inline', 'int', 'long', 'register', 'restrict', 'return', 'short', 'signed', 'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'unsigned', 'void',
  'volatile', 'while', '_Alignas', '_Alignof', '_Atomic', '_Bool', '_Complex', '_Generic', '_Imaginary', '_Noreturn', '_Static_assert', '_Thread_local']);

/** Why a name cannot be an identifier, or null when it can. */
export function identifierProblem(name: string): string | null {
  if (!name) return 'a variable needs a name';
  if (/^[0-9]/.test(name)) return `\`${name}\` starts with a digit; an identifier must start with a letter or _`;
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return `\`${name}\` contains a character that is not a letter, digit or _`;
  if (KEYWORDS.has(name)) return `\`${name}\` is a keyword: C has reserved it for itself`;
  return null;
}

const TYPE_TEXT: Record<string, string> = {
  int: '`int`: a whole number. On the reference platform it has 32 bits: -2147483648 to 2147483647. C only guarantees at least 16 bits.',
  short: '`short`: a whole number with at least 16 bits (exactly 16 here: -32768 to 32767).',
  long: '`long`: a whole number with at least 32 bits (64 here on Linux x86-64, but 32 on 64-bit Windows).',
  char: '`char`: one byte, the smallest C type. It holds a character code. Whether plain `char` is signed is implementation-defined: signed on x86-64 Linux (-128 to 127), unsigned on ARM Linux.',
  'unsigned int': '`unsigned int`: a whole number that is never negative (0 to 4294967295 with 32 bits). Results that do not fit wrap around, as the standard requires.',
  'unsigned char': '`unsigned char`: one byte, 0 to 255 (with 8-bit bytes). Values that do not fit wrap around.',
  float: '`float`: a number with a fractional part, about 7 significant decimal digits (IEEE 754 single precision on this platform).',
  double: '`double`: a number with a fractional part, about 15–16 significant decimal digits (IEEE 754 double precision).',
  _Bool: '`_Bool` (`bool` with `<stdbool.h>`): only 0 or 1. Converting any non-zero value to it gives 1.',
};

const OP_TEXT: Record<string, string> = {
  '+': '`+` adds. With integers, a signed result that does not fit is undefined behaviour; an unsigned one wraps around.',
  '-': '`-` subtracts.',
  '*': '`*` multiplies.',
  '/': '`/` divides. Two integers give an integer: the fraction is cut off towards zero (7 / 2 is 3, -7 / 2 is -3). Dividing an integer by 0 is undefined behaviour.',
  '%': '`%` gives the remainder of integer division. Its sign follows the left operand (-7 % 2 is -1). Not allowed with floating types.',
  '&': '`&` (bitwise AND) keeps the bits that are 1 in both operands. Not the same as `&&`.',
  '|': '`|` (bitwise OR) sets every bit that is 1 in either operand.',
  '^': '`^` (bitwise XOR) sets the bits that differ.',
  '<<': '`<<` shifts the bits left: each step doubles the value. Shifting by a negative count, or by the width of the type or more, is undefined behaviour.',
  '>>': '`>>` shifts the bits right. For a negative signed value the result is implementation-defined (gcc copies the sign bit).',
  '==': '`==` compares for equality and gives the `int` 1 (true) or 0 (false).',
  '!=': '`!=` gives 1 when the values differ, 0 when they are equal.',
  '<': '`<` gives 1 when the left value is smaller, else 0.',
  '>': '`>` gives 1 when the left value is larger, else 0.',
  '<=': '`<=` gives 1 when the left value is smaller or equal, else 0.',
  '>=': '`>=` gives 1 when the left value is larger or equal, else 0.',
  '&&': '`&&` (logical AND) gives 1 when both sides are non-zero. If the left side is 0 the right side is not evaluated at all (short-circuit).',
  '||': '`||` (logical OR) gives 1 when either side is non-zero. If the left side is non-zero the right side is not evaluated (short-circuit).',
};

const isFloatType = (t: string) => t === 'float' || t === 'double';
const fmtOf = (t: string) => printfFormat(TYPES[t] ?? TYPES.int);

/** How a literal written by the learner reads, for its explanation. */
function literalText(v: string, forType: string): string {
  const t = v.trim();
  if (/^'.*'$/.test(t)) return `\`${t}\` is a character constant: the code of that character (an \`int\` in C).`;
  if (/^-?\d+\.\d*([eE][-+]?\d+)?[fF]?$|^-?\d+[eE][-+]?\d+$/.test(t))
    return `\`${t}\` is a floating constant (type \`${/[fF]$/.test(t) ? 'float' : 'double'}\`).${!isFloatType(forType) && forType !== '_Bool' ? ` Stored in a \`${forType}\`, its fraction is cut off.` : ''}`;
  if (/^-?0[xX][0-9a-fA-F]+[uUlL]*$/.test(t)) return `\`${t}\` is an integer constant written in hexadecimal (base 16).`;
  if (/^-?0[0-7]+$/.test(t)) return `\`${t}\` starts with 0, so it is **octal** (base 8): it is not the decimal number you may expect.`;
  if (/^-?\d+[uUlL]*$/.test(t)) return `\`${t}\` is an integer constant (a literal): a value written directly in the code.${t.startsWith('-') ? ' Strictly, `-` is an operator applied to the constant.' : ''}`;
  if (identifierProblem(t) === null) return `\`${t}\` is a name, not a value: it must be a variable declared earlier, or the compiler reports it as undeclared.`;
  return `\`${t}\` is not a constant the compiler understands here; expect an error.`;
}

const semi: SxTok = { text: ';', role: 'punct', explain: '`;` ends the statement. Forgetting it is a syntax error, usually reported on the *next* line.' };

export function build(parts: Parts): Built {
  switch (parts.kind) {
    case 'include': {
      const { header, quotes, semicolon } = parts.p;
      const open = quotes ? '"' : '<', close = quotes ? '"' : '>';
      const toks: SxTok[] = [
        { text: '#', role: 'directive', explain: '`#` at the start of a line marks a **preprocessor directive**. The preprocessor handles it before the compiler sees your code.' },
        { text: 'include', role: 'keyword', explain: '`include` asks the preprocessor to replace this line with the whole text of the named file.' },
        { text: ' ', role: 'space', explain: '' },
        { text: open, role: 'punct', explain: quotes
          ? '`"…"` is meant for your own headers. gcc searches the folder of the current file first, then the same places as `<…>`, so a standard header is still found.'
          : '`<…>` is meant for standard and installed headers. gcc searches folders added with `-I`, then the system folders; not the current file\'s folder.' },
        { text: header, role: 'name', explain: header === 'studio.h'
          ? '`studio.h` is a common misspelling of `stdio.h`. No such file exists, so preprocessing stops with a fatal error.'
          : `\`${header}\`: ${({ 'stdio.h': 'input and output: `printf`, `scanf`, `puts`', 'limits.h': 'the ranges of the integer types: `INT_MAX`, `CHAR_BIT`', 'string.h': 'text and memory functions: `strlen`, `strcpy`', 'math.h': 'maths on `double`: `sqrt`, `pow` (linked from libm)' } as Record<string, string>)[header]}.` },
        { text: close, role: 'punct', explain: 'The closing bracket or quote must match the opening one.' },
      ];
      if (semicolon) toks.push({ text: ';', role: 'error', explain: 'A directive is not a statement and takes no `;`. gcc warns "extra tokens at end of #include directive" and ignores it.' });
      const use: Record<string, string> = {
        'stdio.h': '    printf("Hello, C!\\n");', 'studio.h': '    printf("Hello, C!\\n");',
        'limits.h': '    printf("INT_MAX = %d\\n", INT_MAX);', 'string.h': '    printf("strlen(\\"abc\\") = %zu\\n", strlen("abc"));', 'math.h': '    printf("sqrt(2.0) = %f\\n", sqrt(2.0));',
      };
      const line = `#include ${open}${header}${close}${semicolon ? ';' : ''}`;
      const program = [line, ...(header === 'stdio.h' || header === 'studio.h' ? [] : ['#include <stdio.h>']), '', 'int main(void)', '{', use[header], '    return 0;', '}', ''].join('\n');
      const expect: string[] = [];
      if (header === 'studio.h') expect.push('`fatal error: studio.h: No such file or directory`: the build stops before compiling anything.');
      if (semicolon) expect.push('`warning: extra tokens at end of #include directive`: the program still builds.');
      if (quotes && header !== 'studio.h') expect.push('Builds normally: gcc falls back to the system folders. Still, write standard headers with `<…>`.');
      if (!expect.length) expect.push('Builds without warnings.');
      return { lines: [{ toks }], program, expect };
    }

    case 'declaration': {
      const { type, name, value } = parts.p;
      const bad = identifierProblem(name);
      const toks: SxTok[] = [
        { text: type, role: 'type', explain: TYPE_TEXT[type] ?? `\`${type}\`` },
        { text: ' ', role: 'space', explain: '' },
        { text: name || '?', role: bad ? 'error' : 'name', explain: bad ? `Not a valid identifier: ${bad}.` : `\`${name}\` is an **identifier**: the name you chose for the variable. Letters, digits and _, not starting with a digit; upper and lower case differ.` },
        { text: ' = ', role: 'op', explain: '`=` here is **initialization**: part of the declaration, it gives the variable its first value. (The same sign in a later statement is assignment.)' },
        { text: value, role: 'literal', explain: literalText(value, type) },
        semi,
      ];
      const program = ['#include <stdio.h>', '', 'int main(void)', '{', `    ${type} ${name} = ${value};`, `    printf("${name} = ${fmtOf(type)}\\n", ${name});`, '    return 0;', '}', ''].join('\n');
      const expect = bad ? [`A compile error: ${bad}.`] : [];
      if (!bad && !isFloatType(type) && /\./.test(value)) expect.push('The fraction is cut off when a floating value is stored in an integer type. gcc does not warn about it with -Wall -Wextra (only with -Wconversion).');
      if (!bad && type === 'char' && /^-?\d+$/.test(value.trim()) && (+value > 127 || +value < -128)) expect.push('The value does not fit a signed `char`: the result is implementation-defined (gcc keeps the low 8 bits) and gcc warns about the overflow in conversion.');
      if (!bad && type === 'unsigned char' && /^-?\d+$/.test(value.trim()) && (+value > 255 || +value < 0)) expect.push(`Out of range for \`unsigned char\`: the value wraps around (modulo 256), as the standard requires.${+value > 255 ? ' gcc warns that the conversion changes the value.' : ' gcc says nothing by default (only with -Wsign-conversion).'}`);
      return { lines: [{ toks }], program, eval: bad ? undefined : { decls: `${type} ${name};`, expr: `${name} = ${value}` }, expect };
    }

    case 'expression': {
      const { type, a, b, c, op, op2, shape, resultType } = parts.p;
      const three = shape !== 'a OP b';
      const expr = shape.replace('OP2', op2).replace('OP', op);
      const decl = (n: string, v: string): SxLine => ({ toks: [
        { text: type, role: 'type', explain: TYPE_TEXT[type] ?? type }, { text: ' ', role: 'space', explain: '' },
        { text: n, role: 'name', explain: `\`${n}\` is an operand of the expression, declared with an initial value.` },
        { text: ' = ', role: 'op', explain: '`=` in a declaration is initialization.' },
        { text: v, role: 'literal', explain: literalText(v, type) }, semi] });
      const exprToks: SxTok[] = [];
      for (const piece of expr.split(/(\s+|[()])/).filter(Boolean)) {
        if (/^\s+$/.test(piece)) exprToks.push({ text: piece, role: 'space', explain: '' });
        else if (piece === '(' || piece === ')') exprToks.push({ text: piece, role: 'punct', explain: 'Parentheses group a part of the expression so it is evaluated first, whatever the precedence of the operators.' });
        else if (/^[abc]$/.test(piece)) exprToks.push({ text: piece, role: 'name', explain: `Reading \`${piece}\` loads its current value.` });
        else exprToks.push({ text: piece, role: 'op', explain: OP_TEXT[piece] ?? piece });
      }
      const lines: SxLine[] = [decl('a', a), decl('b', b), ...(three ? [decl('c', c)] : []), { toks: [
        { text: resultType, role: 'type', explain: `The result is stored in a \`${resultType}\`. If the expression has another type, the value is converted on the way in. ${TYPE_TEXT[resultType] ?? ''}` },
        { text: ' ', role: 'space', explain: '' }, { text: 'result', role: 'name', explain: '`result` receives the value of the whole expression.' },
        { text: ' = ', role: 'op', explain: '`=` initializes `result` with the value of the expression on the right, after it has been evaluated completely.' },
        ...exprToks, semi] }];
      const declLines = [`${type} a = ${a};`, `${type} b = ${b};`, ...(three ? [`${type} c = ${c};`] : [])];
      const program = ['#include <stdio.h>', '', 'int main(void)', '{', ...declLines.map(l => '    ' + l), `    ${resultType} result = ${expr};`,
        `    printf("result = ${fmtOf(resultType)}\\n", result);`, '    return 0;', '}', ''].join('\n');
      const expect: string[] = [];
      const ops = three ? [op, op2] : [op];
      if (ops.includes('%') && (isFloatType(type))) expect.push('`%` needs integer operands: with a floating type this is a compile error.');
      if (ops.includes('/') && !isFloatType(type)) expect.push('Integer division cuts off the fraction.');
      if (shape === 'a OP b OP2 c') expect.push('Without parentheses, precedence and associativity decide the grouping: compare with the two bracketed shapes.');
      if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].some(o => ops.includes(o))) expect.push('Comparisons and logical operators give the `int` 1 or 0.');
      return { lines, program, eval: { decls: [...declLines, `${resultType} result;`].join(' '), expr: `result = ${expr}` }, expect };
    }

    case 'condition': {
      const { a, b, op, withElse } = parts.p;
      const assign = op === '=';
      const toks: SxTok[] = [
        { text: 'if', role: 'keyword', explain: '`if` runs the next statement only when the condition in parentheses is **non-zero**. Zero means false; anything else means true.' },
        { text: ' (', role: 'punct', explain: 'The condition must be in parentheses.' },
        { text: 'a', role: 'name', explain: assign ? '`a` is the target of the assignment: it is **changed**.' : 'Reading `a` loads its value.' },
        { text: ` ${op} `, role: assign ? 'error' : 'op', explain: assign
          ? '`=` is **assignment**, not comparison. `if (a = b)` stores b in a, then tests the stored value: true whenever b is non-zero. It is valid C, which is why the mistake is dangerous; gcc -Wall warns "suggest parentheses around assignment used as truth value". To compare, write `==`.'
          : OP_TEXT[op] ?? op },
        { text: 'b', role: 'name', explain: 'Reading `b` loads its value.' },
        { text: ')', role: 'punct', explain: 'End of the condition.' },
      ];
      const lines: SxLine[] = [{ toks: [...toks, { text: ' {', role: 'punct', explain: 'Braces group the statements that run when the condition is true.' }] },
        { indent: 1, toks: [{ text: 'printf("true branch\\n");', role: 'stmt', explain: 'Runs only when the condition is non-zero.' }] },
        { toks: [{ text: '}', role: 'punct', explain: 'End of the true branch.' }, ...(withElse ? [{ text: ' else {', role: 'keyword', explain: '`else` runs its block only when the condition is zero. Exactly one of the two branches runs.' }] : [])] },
        ...(withElse ? [{ indent: 1, toks: [{ text: 'printf("false branch\\n");', role: 'stmt', explain: 'Runs only when the condition is zero.' }] }, { toks: [{ text: '}', role: 'punct', explain: 'End of the false branch.' }] }] : [])];
      const program = ['#include <stdio.h>', '', 'int main(void)', '{', `    int a = ${a};`, `    int b = ${b};`, '', `    if (a ${op} b) {`, '        printf("true branch\\n");',
        ...(withElse ? ['    } else {', '        printf("false branch\\n");'] : []), '    }', '    printf("after the if: a = %d, b = %d\\n", a, b);', '    return 0;', '}', ''].join('\n');
      const expect = assign ? ['gcc -Wall: `warning: suggest parentheses around assignment used as truth value`. The program runs, and `a` is changed.'] : [];
      if (op === '&') expect.push('`&` compares bits, not truth: `6 & 1` is 0 (false) although both are non-zero. Logical AND is `&&`.');
      return { lines, program, eval: { decls: `int a = ${a}; int b = ${b};`, expr: `a ${op} b` }, expect };
    }
  }
}

/** The statement as plain text, for comparisons. */
export const statementText = (b: Built) => b.lines.map(l => '    '.repeat(l.indent ?? 0) + l.toks.map(t => t.text).join('')).join('\n');
