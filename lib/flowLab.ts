/**
 * The control-flow lab's programs, as data: the C source of each program, the flowchart drawn for it (nodes
 * placed on a grid, edges between them) and which source line every node stands for. `runFlow` walks the
 * flowchart for given inputs; every condition, statement and printf argument is evaluated by the C expression
 * engine (lib/cexpr.ts), so the path taken is the one C takes. The unit test compiles each program with gcc for
 * many inputs and checks that the path prints exactly what the real program prints.
 */
import { evaluate, show } from './cexpr';
import { declsOf, failed, type Var } from './loopLab';

export type FlowNode = {
  id: string;
  kind: 'start' | 'end' | 'decl' | 'stmt' | 'cond' | 'switch' | 'out' | 'jump';
  /** What the flowchart box shows. */
  label: string;
  /** Index into `body`; -1 for start (the input declarations) and end (`return 0;`). */
  line: number;
  /** Text that appears on that line of `body` (checked by the unit test). */
  code?: string;
  /** decl: a declaration; stmt/cond/switch: the C expression. */
  expr?: string;
  /** out: the printf format (C escapes, only %d) and its arguments. */
  fmt?: string;
  args?: string[];
  /** Grid position (columns and rows may be fractional). */
  col: number;
  row: number;
  /** For a condition split into the operands of && / ||: the operand's position, left to right. */
  operand?: number;
  /** Variables whose scope ends before this node runs (the `int i` of a for loop). */
  endScope?: string[];
};
/** `when` picks the edge out of a cond ('true' / 'false') or a switch (case value or 'default'). `via` are grid points the line passes through. */
export type FlowEdge = { from: string; to: string; when?: 'true' | 'false' | number | 'default'; label?: string; via?: [number, number][] };
export type FlowInput = { name: string; label: string; min: number; max: number; value: number };
export type FlowProgram = {
  id: string;
  title: string;
  summary: string;
  inputs: FlowInput[];
  body: string[];
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Inputs the unit test runs (with gcc too). */
  samples: Record<string, number>[];
  /** For the short-circuit programs: the whole condition as written. */
  whole?: string;
};

const N = (id: string, kind: FlowNode['kind'], label: string, col: number, row: number, line = -1, extra: Partial<FlowNode> = {}): FlowNode =>
  ({ id, kind, label, col, row, line, ...extra });
const start = (col: number) => N('start', 'start', 'start', col, 0);
const end = (col: number, row: number) => N('end', 'end', 'end', col, row);
const cond = (id: string, expr: string, col: number, row: number, line: number, extra: Partial<FlowNode> = {}) => N(id, 'cond', expr, col, row, line, { code: expr, expr, ...extra });
const out = (id: string, label: string, fmt: string, args: string[], col: number, row: number, line: number, extra: Partial<FlowNode> = {}) =>
  N(id, 'out', label, col, row, line, { code: `printf("${fmt}"${args.map(a => `, ${a}`).join('')})`, fmt, args, ...extra });
const E = (from: string, to: string, when?: FlowEdge['when'], via?: [number, number][], label?: string): FlowEdge => ({ from, to, when, via, label });
const grid = (a: number[], b: number[]) => a.flatMap(x => b.map(y => [x, y]));

const ifElse: FlowProgram = {
  id: 'if-else', title: 'if / else', summary: 'Exactly one of the two branches runs; then both paths join again.',
  inputs: [{ name: 'n', label: 'n', min: -10, max: 10, value: 7 }],
  body: [
    'if (n % 2 == 0)',
    '    printf("%d is even\\n", n);',
    'else',
    '    printf("%d is odd\\n", n);',
    'printf("done\\n");',
  ],
  nodes: [start(1), cond('c', 'n % 2 == 0', 1, 1, 0), out('even', 'printf: n is even', '%d is even\\n', ['n'], 0, 2, 1),
    out('odd', 'printf: n is odd', '%d is odd\\n', ['n'], 2, 2, 3), out('done', 'printf: done', 'done\\n', [], 1, 3, 4), end(1, 4)],
  edges: [E('start', 'c'), E('c', 'even', 'true'), E('c', 'odd', 'false'), E('even', 'done'), E('odd', 'done'), E('done', 'end')],
  samples: [-3, 0, 4, 7].map(n => ({ n })),
};

const elseIf: FlowProgram = {
  id: 'else-if', title: 'else-if chain', summary: 'The conditions are tested top to bottom; the first true one wins and the rest are not tested.',
  inputs: [{ name: 'score', label: 'score', min: 0, max: 100, value: 85 }],
  body: [
    'if (score >= 90)',
    '    printf("Grade A\\n");',
    'else if (score >= 80)',
    '    printf("Grade B\\n");',
    'else if (score >= 70)',
    '    printf("Grade C\\n");',
    'else',
    '    printf("Grade F\\n");',
  ],
  nodes: [start(0), cond('c1', 'score >= 90', 0, 1, 0), out('a', 'printf: Grade A', 'Grade A\\n', [], 1, 1, 1),
    cond('c2', 'score >= 80', 0, 2, 2), out('b', 'printf: Grade B', 'Grade B\\n', [], 1, 2, 3),
    cond('c3', 'score >= 70', 0, 3, 4), out('c', 'printf: Grade C', 'Grade C\\n', [], 1, 3, 5),
    out('f', 'printf: Grade F', 'Grade F\\n', [], 0, 4, 7), end(0, 5)],
  edges: [E('start', 'c1'), E('c1', 'a', 'true'), E('c1', 'c2', 'false'), E('c2', 'b', 'true'), E('c2', 'c3', 'false'),
    E('c3', 'c', 'true'), E('c3', 'f', 'false'), E('f', 'end'),
    E('a', 'end', undefined, [[1.55, 1], [1.55, 5]]), E('b', 'end', undefined, [[1.55, 2], [1.55, 5]]), E('c', 'end', undefined, [[1.55, 3], [1.55, 5]])],
  samples: [100, 95, 90, 89, 85, 80, 79, 75, 70, 69, 50, 0].map(score => ({ score })),
};

const nestedIf: FlowProgram = {
  id: 'nested-if', title: 'nested if', summary: 'The inner if is only reached when the outer condition is true.',
  inputs: [{ name: 'age', label: 'age', min: 0, max: 40, value: 20 }, { name: 'ticket', label: 'ticket (0 = no, 1 = yes)', min: 0, max: 1, value: 1 }],
  body: [
    'if (age >= 18) {',
    '    if (ticket)',
    '        printf("come in\\n");',
    '    else',
    '        printf("buy a ticket first\\n");',
    '} else {',
    '    printf("too young\\n");',
    '}',
  ],
  nodes: [start(1), cond('outer', 'age >= 18', 1, 1, 0), cond('inner', 'ticket', 0, 2, 1), out('young', 'printf: too young', 'too young\\n', [], 2, 2, 6),
    out('in', 'printf: come in', 'come in\\n', [], 0, 3, 2), out('buy', 'printf: buy a ticket', 'buy a ticket first\\n', [], 1, 3, 4), end(1, 4)],
  edges: [E('start', 'outer'), E('outer', 'inner', 'true'), E('outer', 'young', 'false'), E('inner', 'in', 'true'), E('inner', 'buy', 'false'),
    E('in', 'end'), E('buy', 'end'), E('young', 'end')],
  samples: grid([10, 17, 18, 30], [0, 1]).map(([age, ticket]) => ({ age, ticket })),
};

function switchProgram(fall: boolean): FlowProgram {
  const body = [
    'switch (choice) {',
    'case 1:',
    '    printf("start\\n");',
    '    break;',
    'case 2:',
    '    printf("stop\\n");',
    fall ? '    /* no break here: falls through */' : '    break;',
    'case 3:',
    '    printf("pause\\n");',
    '    break;',
    'default:',
    '    printf("unknown\\n");',
    '}',
    'printf("done\\n");',
  ];
  const nodes: FlowNode[] = [start(1.5), N('sw', 'switch', 'switch (choice)', 1.5, 1, 0, { code: 'switch (choice)', expr: 'choice' }),
    out('p1', 'printf: start', 'start\\n', [], 0, 2, 2), out('p2', 'printf: stop', 'stop\\n', [], 1, 2, 5),
    out('p3', 'printf: pause', 'pause\\n', [], 2, 2, 8), out('pd', 'printf: unknown', 'unknown\\n', [], 3, 2, 11),
    N('b1', 'jump', 'break;', 0, 3, 3, { code: 'break;' }), N('b3', 'jump', 'break;', 2, 3, 9, { code: 'break;' }),
    out('done', 'printf: done', 'done\\n', [], 1.5, 4, 13), end(1.5, 5)];
  const edges = [E('start', 'sw'), E('sw', 'p1', 1, undefined, 'case 1'), E('sw', 'p2', 2, undefined, 'case 2'), E('sw', 'p3', 3, undefined, 'case 3'),
    E('sw', 'pd', 'default', undefined, 'default'), E('p1', 'b1'), E('p3', 'b3'), E('b1', 'done'), E('b3', 'done'), E('pd', 'done'), E('done', 'end')];
  if (fall) edges.push(E('p2', 'p3', undefined, undefined, 'falls through'));
  else { nodes.push(N('b2', 'jump', 'break;', 1, 3, 6, { code: 'break;' })); edges.push(E('p2', 'b2'), E('b2', 'done')); }
  return {
    id: fall ? 'switch-fallthrough' : 'switch', title: fall ? 'switch with a missing break' : 'switch with break',
    summary: fall ? 'Without a break, execution falls through into the next case: choice 2 prints both "stop" and "pause".'
      : 'switch jumps to the matching case label; break leaves the switch. No match goes to default.',
    inputs: [{ name: 'choice', label: 'choice', min: 0, max: 4, value: 2 }], body, nodes, edges,
    samples: [0, 1, 2, 3, 4].map(choice => ({ choice })),
  };
}

const whileLoop: FlowProgram = {
  id: 'while', title: 'while loop', summary: 'The condition is tested before every pass, so the body can run zero times.',
  inputs: [{ name: 'n', label: 'n', min: 0, max: 5, value: 3 }],
  body: [
    'int i = 0;',
    'while (i < n) {',
    '    printf("i = %d\\n", i);',
    '    i++;',
    '}',
    'printf("after the loop i = %d\\n", i);',
  ],
  nodes: [start(0), N('d', 'decl', 'int i = 0;', 0, 1, 0, { code: 'int i = 0', expr: 'int i = 0;' }), cond('c', 'i < n', 0, 2, 1),
    out('p', 'printf: i', 'i = %d\\n', ['i'], 0, 3, 2), N('u', 'stmt', 'i++', 0, 4, 3, { code: 'i++', expr: 'i++' }),
    out('after', 'printf: after the loop', 'after the loop i = %d\\n', ['i'], 1, 5, 5), end(1, 6)],
  edges: [E('start', 'd'), E('d', 'c'), E('c', 'p', 'true'), E('p', 'u'), E('u', 'c', undefined, [[-0.65, 4], [-0.65, 2]]), E('c', 'after', 'false'), E('after', 'end')],
  samples: [0, 1, 3].map(n => ({ n })),
};

const doWhile: FlowProgram = {
  id: 'do-while', title: 'do-while loop', summary: 'The body runs first and the condition is tested after it, so the body always runs at least once.',
  inputs: [{ name: 'n', label: 'n', min: 0, max: 5, value: 0 }],
  body: [
    'int i = 0;',
    'do {',
    '    printf("i = %d\\n", i);',
    '    i++;',
    '} while (i < n);',
    'printf("after the loop i = %d\\n", i);',
  ],
  nodes: [start(0), N('d', 'decl', 'int i = 0;', 0, 1, 0, { code: 'int i = 0', expr: 'int i = 0;' }),
    out('p', 'printf: i', 'i = %d\\n', ['i'], 0, 2, 2), N('u', 'stmt', 'i++', 0, 3, 3, { code: 'i++', expr: 'i++' }), cond('c', 'i < n', 0, 4, 4),
    out('after', 'printf: after the loop', 'after the loop i = %d\\n', ['i'], 0, 5, 5), end(0, 6)],
  edges: [E('start', 'd'), E('d', 'p'), E('p', 'u'), E('u', 'c'), E('c', 'p', 'true', [[-0.65, 4], [-0.65, 2]]), E('c', 'after', 'false'), E('after', 'end')],
  samples: [0, 1, 3].map(n => ({ n })),
};

const forLoop: FlowProgram = {
  id: 'for', title: 'for loop', summary: 'for (init; condition; update): init runs once, the condition before every pass, the update after every pass.',
  inputs: [{ name: 'n', label: 'n', min: 0, max: 5, value: 3 }],
  body: [
    'int sum = 0;',
    'for (int i = 1; i <= n; i++) {',
    '    sum += i;',
    '    printf("i = %d, sum = %d\\n", i, sum);',
    '}',
    'printf("sum = %d\\n", sum);',
  ],
  nodes: [start(0), N('d', 'decl', 'int sum = 0;', 0, 1, 0, { code: 'int sum = 0', expr: 'int sum = 0;' }),
    N('init', 'decl', 'init: int i = 1', 0, 2, 1, { code: 'int i = 1', expr: 'int i = 1;' }), cond('c', 'i <= n', 0, 3, 1),
    N('b', 'stmt', 'sum += i', 0, 4, 2, { code: 'sum += i', expr: 'sum += i' }), out('p', 'printf: i, sum', 'i = %d, sum = %d\\n', ['i', 'sum'], 0, 5, 3),
    N('u', 'stmt', 'update: i++', 0, 6, 1, { code: 'i++', expr: 'i++' }),
    out('after', 'printf: sum', 'sum = %d\\n', ['sum'], 1, 7, 5, { endScope: ['i'] }), end(1, 8)],
  edges: [E('start', 'd'), E('d', 'init'), E('init', 'c'), E('c', 'b', 'true'), E('b', 'p'), E('p', 'u'), E('u', 'c', undefined, [[-0.65, 6], [-0.65, 3]]),
    E('c', 'after', 'false'), E('after', 'end')],
  samples: [0, 1, 4].map(n => ({ n })),
};

const scAnd: FlowProgram = {
  id: 'short-circuit-and', title: 'short-circuit &&', summary: '&& tests its left operand first; if that is false the right operand is never evaluated, so total / n cannot divide by zero.',
  inputs: [{ name: 'n', label: 'n (count)', min: 0, max: 5, value: 0 }, { name: 'total', label: 'total', min: 0, max: 100, value: 50 }],
  body: [
    'if (n != 0 && total / n > 10)',
    '    printf("average %d is above 10\\n", total / n);',
    'else',
    '    printf("no average above 10\\n");',
  ],
  whole: 'n != 0 && total / n > 10',
  nodes: [start(1), cond('l', 'n != 0', 1, 1, 0, { operand: 0 }), cond('r', 'total / n > 10', 1, 2, 0, { operand: 1 }),
    out('yes', 'printf: average', 'average %d is above 10\\n', ['total / n'], 0, 3, 1), out('no', 'printf: no average', 'no average above 10\\n', [], 2, 3, 3), end(1, 4)],
  edges: [E('start', 'l'), E('l', 'r', 'true'), E('l', 'no', 'false'), E('r', 'yes', 'true'), E('r', 'no', 'false'), E('yes', 'end'), E('no', 'end')],
  samples: grid([0, 1, 2, 5], [0, 30, 100]).map(([n, total]) => ({ n, total })),
};

const scOr: FlowProgram = {
  id: 'short-circuit-or', title: 'short-circuit ||', summary: '|| tests its left operand first; if that is true the whole condition is true and the right operand is never evaluated.',
  inputs: [{ name: 'n', label: 'n (count)', min: 0, max: 5, value: 0 }, { name: 'total', label: 'total', min: 0, max: 100, value: 12 }],
  body: [
    'if (n == 0 || total / n < 5)',
    '    printf("warning: low average\\n");',
    'else',
    '    printf("average %d is fine\\n", total / n);',
  ],
  whole: 'n == 0 || total / n < 5',
  nodes: [start(1), cond('l', 'n == 0', 1, 1, 0, { operand: 0 }), cond('r', 'total / n < 5', 1, 2, 0, { operand: 1 }),
    out('warn', 'printf: warning', 'warning: low average\\n', [], 0, 3, 1), out('fine', 'printf: average', 'average %d is fine\\n', ['total / n'], 2, 3, 3), end(1, 4)],
  edges: [E('start', 'l'), E('l', 'warn', 'true'), E('l', 'r', 'false'), E('r', 'warn', 'true'), E('r', 'fine', 'false'), E('warn', 'end'), E('fine', 'end')],
  samples: grid([0, 1, 3, 5], [0, 12, 100]).map(([n, total]) => ({ n, total })),
};

export const FLOW_PROGRAMS: Record<string, FlowProgram> = Object.fromEntries(
  [ifElse, elseIf, nestedIf, switchProgram(false), switchProgram(true), whileLoop, doWhile, forLoop, scAnd, scOr].map(p => [p.id, p]));

export const sampleInputs = (p: FlowProgram) => p.samples;

/** The complete program for these inputs. Body line k is line `bodyStart(p) + k` (0-based). */
export function flowSource(p: FlowProgram, inputs: Record<string, number>): string[] {
  return ['#include <stdio.h>', '', 'int main(void)', '{', ...p.inputs.map(i => `    int ${i.name} = ${inputs[i.name] ?? i.value};`),
    ...p.body.map(l => `    ${l}`), '    return 0;', '}'];
}
export const bodyStart = (p: FlowProgram) => 4 + p.inputs.length;
/** The 0-based source lines a node stands for. */
export function nodeLines(p: FlowProgram, n: FlowNode): number[] {
  if (n.kind === 'start') return p.inputs.map((_, i) => 4 + i);
  if (n.kind === 'end') return [bodyStart(p) + p.body.length];
  return [bodyStart(p) + n.line];
}

export type FlowEvent = { node: string; edge: number; text: string; output: string; vars: Var[] };
export type FlowRun = { ok: boolean; message: string; path: FlowEvent[]; output: string };

const truthOf = (v: { t: { kind: string }; v: bigint | number }) => (v.t.kind === 'float' ? v.v !== 0 : v.v !== 0n);
/** printf with only %d and the escapes \n, \\ and \". */
const unescape = (s: string) => s.replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c));

export function runFlow(p: FlowProgram, inputs: Record<string, number>, maxSteps = 500): FlowRun {
  const r0 = evaluate(p.inputs.map(i => `int ${i.name} = ${inputs[i.name] ?? i.value};`).join(' '), '0');
  if (!r0.ok) return { ok: false, message: failed(r0).message, path: [], output: '' };
  let vars: Var[] = r0.vars.map(v => ({ name: v.name, t: v.t, v: v.after }));
  let output = '';
  const path: FlowEvent[] = [];
  const byId = new Map(p.nodes.map(n => [n.id, n]));
  let cur = byId.get('start')!, via = -1;
  const ev = (src: string) => {
    const r = evaluate(declsOf(vars), src);
    if (!r.ok) throw new Error(`\`${src}\`: ${failed(r).message}`);
    vars = r.vars.map(v => ({ name: v.name, t: v.t, v: v.after }));
    return r.value;
  };
  try {
    for (let k = 0; k < maxSteps; k++) {
      if (cur.endScope) vars = vars.filter(v => !cur.endScope!.includes(v.name));
      let text = '', when: FlowEdge['when'];
      switch (cur.kind) {
        case 'start': text = `start with ${p.inputs.map(i => `${i.name} = ${inputs[i.name] ?? i.value}`).join(', ')}`; break;
        case 'end': text = 'return 0: the program ends'; break;
        case 'jump': text = 'break: leave the switch'; break;
        case 'decl': {
          const r = evaluate(`${declsOf(vars)} ${cur.expr}`, '0');
          if (!r.ok) throw new Error(`\`${cur.expr}\`: ${failed(r).message}`);
          vars = r.vars.map(v => ({ name: v.name, t: v.t, v: v.after }));
          text = `\`${cur.expr}\` creates ${vars[vars.length - 1].name} = ${show(vars[vars.length - 1].v!).text}`;
          break;
        }
        case 'stmt': {
          const prev = vars;
          ev(cur.expr!);
          const changed = vars.filter((v, i) => v.v && (!prev[i].v || show(prev[i].v!).text !== show(v.v).text));
          text = `\`${cur.expr}\`: ${changed.map(v => `${v.name} becomes ${show(v.v!).text}`).join(', ') || 'no change'}`;
          break;
        }
        case 'cond': { const v = ev(cur.expr!); when = truthOf(v) ? 'true' : 'false'; text = `\`${cur.expr}\` is ${show(v).text}: ${when}`; break; }
        case 'switch': {
          const v = ev(cur.expr!);
          const n = Number(v.v);
          when = p.edges.some(e => e.from === cur.id && e.when === n) ? n : 'default';
          text = `\`${cur.expr}\` is ${show(v).text}: jump to ${when === 'default' ? 'default' : `case ${n}`}`;
          break;
        }
        case 'out': {
          const vals = (cur.args ?? []).map(a => show(ev(a)).text);
          let i = 0;
          const s = unescape(cur.fmt!.replace(/%d/g, () => vals[i++]));
          output += s;
          text = `prints "${s.replace(/\n/g, '\\n')}"`;
          break;
        }
      }
      path.push({ node: cur.id, edge: via, text, output, vars });
      if (cur.kind === 'end') return { ok: true, message: '', path, output };
      const from = cur.id;
      via = p.edges.findIndex(e => e.from === from && (when === undefined || e.when === when));
      if (via < 0) throw new Error(`no edge out of ${from}`);
      cur = byId.get(p.edges[via].to)!;
    }
    return { ok: false, message: `stopped after ${maxSteps} steps`, path, output };
  } catch (e) {
    return { ok: false, message: (e as Error).message, path, output };
  }
}

/** For the short-circuit programs: each operand, whether this path evaluated it, and its value. */
export function operands(p: FlowProgram, path: FlowEvent[]) {
  return p.nodes.filter(n => n.operand !== undefined).sort((a, b) => a.operand! - b.operand!).map(n => {
    const e = path.find(x => x.node === n.id);
    return { src: n.expr!, evaluated: !!e, text: e?.text ?? '' };
  });
}
