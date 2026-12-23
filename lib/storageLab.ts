/* Storage class lab model.
 *
 * Three int variables a, b, c each get a placement and storage class. The model writes the C program
 *
 *     <file-scope declarations>
 *     void counter(int n) { <block-scope declarations>  a++; b++; c++;  printf(...); }
 *     int main(void) { for (int n = 1; n <= CALLS; n++) counter(n); <optional prints from main> }
 *     <definitions of variables that counter declares extern>
 *
 * and predicts what gcc does with it: the compile errors (constraint violations) it reports, or the output.
 * tests/unit/storageLab.test.cjs compiles the generated programs with gcc and requires identical results.
 * A variable with automatic storage and no initialiser is read by `x++` while indeterminate: the model refuses to
 * predict that output (undefined behaviour) instead of inventing one. */

export type Kind = 'auto' | 'register' | 'static-local' | 'extern-local' | 'global' | 'static-global' | 'thread';

export type VarSpec = {
  kind: Kind;
  /** the initial value written in the program, or null for no initialiser */
  init: number | null;
  /** the program takes the variable's address: `int *p_a = &a;` */
  addr: boolean;
  /** main also prints the variable after the loop */
  inMain: boolean;
  /** extern-local only: the initialiser is written on the block-scope extern declaration (not allowed) */
  externInit: boolean;
};

export type Setup = { vars: VarSpec[]; calls: number };

export const NAMES = ['a', 'b', 'c'];

export const KINDS: { kind: Kind; label: string; where: 'block' | 'file' }[] = [
  { kind: 'auto', label: 'int x (local)', where: 'block' },
  { kind: 'register', label: 'register int x', where: 'block' },
  { kind: 'static-local', label: 'static int x (local)', where: 'block' },
  { kind: 'extern-local', label: 'extern int x (local)', where: 'block' },
  { kind: 'global', label: 'int x (global)', where: 'file' },
  { kind: 'static-global', label: 'static int x (global)', where: 'file' },
  { kind: 'thread', label: '_Thread_local int x', where: 'file' },
];

export type Props = {
  scope: 'block scope (inside counter)' | 'file scope';
  duration: 'automatic' | 'static' | 'thread';
  linkage: 'none' | 'internal' | 'external';
  /** when the initial value is stored */
  initWhen: string;
  /** does the value survive from one call to the next? */
  keeps: boolean;
};

export function props(v: VarSpec): Props {
  const block = KINDS.find(k => k.kind === v.kind)!.where === 'block';
  const scope = block ? 'block scope (inside counter)' : 'file scope';
  switch (v.kind) {
    case 'auto': case 'register':
      return { scope, duration: 'automatic', linkage: 'none', initWhen: v.init === null ? 'never: the value is indeterminate' : 'every time the declaration is reached (each call)', keeps: false };
    case 'static-local':
      return { scope, duration: 'static', linkage: 'none', initWhen: 'once, before main starts' + (v.init === null ? ' (to 0)' : ''), keeps: true };
    case 'extern-local':
      return { scope, duration: 'static', linkage: 'external', initWhen: 'once, before main starts, by its definition at file scope' + (v.init === null ? ' (to 0)' : ''), keeps: true };
    case 'global':
      return { scope, duration: 'static', linkage: 'external', initWhen: 'once, before main starts' + (v.init === null ? ' (to 0)' : ''), keeps: true };
    case 'static-global':
      return { scope, duration: 'static', linkage: 'internal', initWhen: 'once, before main starts' + (v.init === null ? ' (to 0)' : ''), keeps: true };
    case 'thread':
      return { scope, duration: 'thread', linkage: 'external', initWhen: 'when each thread starts (here: the one main thread)' + (v.init === null ? ' (to 0)' : ''), keeps: true };
  }
}

export type Diag = { var: string; kind: 'error' | 'ub'; text: string; gcc?: string };

export type Result = {
  code: string;
  errors: Diag[];
  /** set when the program compiles and its behaviour is defined */
  output: string | null;
  /** values[call][var] after the increment, or null when indeterminate */
  values: (number | null)[][];
  /** the value each variable holds when main prints it (only for inMain variables), else null */
  mainValues: (number | null)[];
  ub: Diag[];
};

const init = (v: VarSpec) => (v.init === null ? '' : ` = ${v.init}`);

/** The C program for a setup. */
export function program(s: Setup): string {
  const file: string[] = [], block: string[] = [], tail: string[] = [], addr: string[] = [], mainLines: string[] = [];
  s.vars.forEach((v, i) => {
    const n = NAMES[i];
    switch (v.kind) {
      case 'auto': block.push(`    int ${n}${init(v)};`); break;
      case 'register': block.push(`    register int ${n}${init(v)};`); break;
      case 'static-local': block.push(`    static int ${n}${init(v)};`); break;
      case 'extern-local':
        block.push(`    extern int ${n}${v.externInit ? (v.init === null ? ' = 0' : init(v)) : ''};`);
        if (!v.externInit) tail.push(`int ${n}${init(v)};${tail.length ? '' : '           /* the definition (often in another .c file) */'}`);
        break;
      case 'global': file.push(`int ${n}${init(v)};`); break;
      case 'static-global': file.push(`static int ${n}${init(v)};`); break;
      case 'thread': file.push(`_Thread_local int ${n}${init(v)};`); break;
    }
    if (v.addr) addr.push(`    int *p_${n} = &${n};`, `    (void)p_${n};`);
    if (v.inMain) mainLines.push(`    printf("main: ${n}=%d\\n", ${n});`);
  });
  const lines = ['#include <stdio.h>', ''];
  if (file.length) lines.push(...file, '');
  lines.push('void counter(int n)', '{', ...block, ...addr,
    `    ${NAMES.map(n => `${n}++;`).join(' ')}`,
    `    printf("call %d: a=%d b=%d c=%d\\n", n, a, b, c);`, '}', '',
    'int main(void)', '{', `    for (int n = 1; n <= ${s.calls}; n++)`, '        counter(n);', ...mainLines, '    return 0;', '}');
  if (tail.length) lines.push('', ...tail);
  return lines.join('\n') + '\n';
}

/** Compile errors gcc reports, or the predicted output. */
export function run(s: Setup): Result {
  const code = program(s);
  const errors: Diag[] = [], ub: Diag[] = [];
  s.vars.forEach((v, i) => {
    const n = NAMES[i];
    if (v.kind === 'register' && v.addr)
      errors.push({ var: n, kind: 'error', text: `\`&${n}\`: the address of a \`register\` variable may not be taken. This is a constraint (C17 6.5.3.2), so the compiler must reject it.`, gcc: `address of register variable '${n}' requested` });
    if (v.kind === 'extern-local' && v.externInit)
      errors.push({ var: n, kind: 'error', text: `\`extern int ${n} = …;\` inside a function: a block-scope \`extern\` declaration may not have an initialiser (C17 6.7.9p5). Write the initialiser on the definition at file scope.`, gcc: `'${n}' has both 'extern' and initializer` });
    if (v.inMain && KINDS.find(k => k.kind === v.kind)!.where === 'block')
      errors.push({ var: n, kind: 'error', text: `\`main\` uses \`${n}\`, but \`${n}\` is declared inside \`counter\`: its name has block scope and is not visible in \`main\`${v.kind === 'static-local' ? ', even though the object itself lives for the whole run' : v.kind === 'extern-local' ? ', even though the object has external linkage: scope is about the name, linkage about which object it means' : ''}.`, gcc: `'${n}' undeclared (first use in this function)` });
    if ((v.kind === 'auto' || v.kind === 'register') && v.init === null)
      ub.push({ var: n, kind: 'ub', text: `\`${n}\` is automatic and has no initialiser, so its value is **indeterminate**. \`${n}++\` reads it: undefined behaviour. The program might print anything, and a different value on another run or compiler. The lab does not invent a number.` });
  });
  const values: (number | null)[][] = [];
  for (let k = 1; k <= s.calls; k++) values.push(s.vars.map(v => {
    if (v.kind === 'auto' || v.kind === 'register') return v.init === null ? null : v.init + 1;
    return (v.init ?? 0) + k;
  }));
  const last = values[values.length - 1] ?? s.vars.map(v => v.init ?? 0);
  const mainValues = s.vars.map((v, i) => (v.inMain ? last[i] : null));
  let output: string | null = null;
  if (!errors.length && !ub.length) {
    output = values.map((row, k) => `call ${k + 1}: a=${row[0]} b=${row[1]} c=${row[2]}\n`).join('')
      + s.vars.map((v, i) => (v.inMain ? `main: ${NAMES[i]}=${mainValues[i]}\n` : '')).join('');
  }
  return { code, errors, output, values, mainValues, ub };
}

/** Columns of the lifetime / visibility timeline. */
export function timelineColumns(calls: number) {
  const cols: { key: string; label: string; call: number | null }[] = [{ key: 'start', label: 'before main', call: null }, { key: 'main', label: 'in main', call: null }];
  for (let k = 1; k <= calls; k++) cols.push({ key: `c${k}`, label: `call ${k}`, call: k });
  cols.push({ key: 'end', label: 'after main returns', call: null });
  return cols;
}

/** For one variable and one timeline column: does the object exist, and is its name visible in the code running then? */
export function timelineCell(v: VarSpec, col: { key: string; call: number | null }) {
  const p = props(v);
  // Static objects exist for the whole run, from before main until the program ends (exit runs after main returns).
  // The thread object of the main thread exists while that thread runs: the same span in this one-thread program.
  // Automatic objects exist only while counter's block is running: a new one in every call.
  const exists = p.duration === 'automatic' ? col.call !== null : true;
  // The name is visible only where code is running inside its scope: no user code runs before main or after it.
  const visible = col.key === 'start' || col.key === 'end' ? false : p.scope === 'file scope' ? true : col.call !== null;
  return { exists, visible, fresh: p.duration === 'automatic' && col.call !== null };
}

export const DEFAULT_VAR: VarSpec = { kind: 'auto', init: 0, addr: false, inMain: false, externInit: false };
export const v = (kind: Kind, extra: Partial<VarSpec> = {}): VarSpec => ({ ...DEFAULT_VAR, kind, ...extra });

export const STORAGE_PRESETS: Record<string, { label: string; about: string; s: Setup }> = {
  'auto-static': { label: 'local, static local, global', about: 'The classic comparison: `a` is re-created at 0 on every call, `b` and `c` keep counting.', s: { calls: 3, vars: [v('auto'), v('static-local'), v('global')] } },
  linkage: { label: 'global, static global, extern', about: 'All three keep their values: they all have static storage duration. They differ only in linkage: which other files can name them.', s: { calls: 3, vars: [v('global', { init: 10 }), v('static-global', { init: 20 }), v('extern-local', { init: 30 })] } },
  visibility: { label: 'who can see the name?', about: '`main` tries to print `b`, a static local of `counter`. The object exists all the time, but its name is only in scope inside `counter`.', s: { calls: 2, vars: [v('global', { inMain: true }), v('static-local', { inMain: true }), v('auto')] } },
  register: { label: 'register and &', about: '`register` asks for fast access and forbids taking the address. Untick "&x" to make it compile.', s: { calls: 2, vars: [v('register', { addr: true }), v('static-local'), v('auto')] } },
  uninit: { label: 'no initialiser', about: 'Without an initialiser, static and thread objects start at 0; automatic ones hold an indeterminate value.', s: { calls: 3, vars: [v('auto', { init: null }), v('static-local', { init: null }), v('thread', { init: null })] } },
  thread: { label: '_Thread_local', about: 'Thread storage duration: one copy per thread, alive while that thread runs. This program has one thread, so `c` behaves like a global.', s: { calls: 3, vars: [v('auto'), v('global'), v('thread')] } },
};
