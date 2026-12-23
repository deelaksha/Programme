import type { Block } from './lessons';

type Level = 'easy' | 'medium' | 'hard';

/**
 * One practice program, written compactly. Expands to an `exercise` block.
 * - `solution` is the reference program; `npm run gen` compiles it (no warnings allowed) and records its
 *   output for every test, which becomes the expected output. Nothing is typed in by hand.
 * - `starter` defaults to the solution's #include lines and an empty `main`.
 * - `uses` names concept ids; they are linked under the task ("Uses: …").
 */
export function practice(o: {
  id: string; title: string; level: Level; task: string; solution: string;
  tests: { stdin?: string; args?: string; label?: string; fn?: boolean }[]; harness?: string;
  uses?: string[]; hints?: string[]; starter?: string; kind?: 'complete' | 'fix' | 'modify' | 'write'; explain?: string;
}): Block {
  const includes = o.solution.split('\n').filter(l => l.startsWith('#include')).join('\n');
  const starter = o.starter ?? `${includes}\n\nint main(void)\n{\n    /* your code here */\n    return 0;\n}\n`;
  const uses = o.uses?.length ? `\n\nUses: ${o.uses.map(u => `[[${u}]]`).join(', ')}.` : '';
  return {
    t: 'exercise', id: o.id, kind: o.kind ?? 'write', level: o.level, title: o.title,
    task: o.task + uses, starter, solution: o.solution, tests: o.tests, hints: o.hints, explain: o.explain,
    ...(o.harness ? { harness: o.harness } : {}),
  };
}
