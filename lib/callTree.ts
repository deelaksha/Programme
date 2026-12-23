/** Builds the tree of function calls from a gdb trace: one node per call, from the step it starts to the step it ends. */
export type TraceStepLike = { frames: { fn: string; line: number; vars: { n: string; v: string | null; arg?: boolean }[] }[] };
export type CallNode = { fn: string; args: string; from: number; to: number; depth: number; kids: CallNode[] };

export function callTree(steps: TraceStepLike[]): CallNode | null {
  if (!steps.length) return null;
  const argsOf = (s: TraceStepLike, i: number) => s.frames[i].vars.filter(v => v.arg).map(v => `${v.n} = ${v.v}`).join(', ');
  const depth0 = steps[0].frames.length;
  const root: CallNode = { fn: steps[0].frames[0].fn, args: argsOf(steps[0], 0), from: 0, to: steps.length - 1, depth: 0, kids: [] };
  const stack: CallNode[] = [root];
  for (let k = 1; k < steps.length; k++) {
    const want = steps[k].frames.length - depth0 + 1;            // how many calls are active at step k
    while (stack.length > want) stack.pop()!.to = k - 1;
    // Frames are newest first: the call at depth d is frames[frames.length - depth0 - d].
    while (stack.length < want) {
      const d = stack.length, fi = steps[k].frames.length - depth0 - d;
      const node: CallNode = { fn: steps[k].frames[fi].fn, args: argsOf(steps[k], fi), from: k, to: steps.length - 1, depth: d, kids: [] };
      stack[stack.length - 1].kids.push(node);
      stack.push(node);
    }
  }
  return root;
}

export const countCalls = (n: CallNode): number => 1 + n.kids.reduce((s, k) => s + countCalls(k), 0);
export const maxDepth = (n: CallNode): number => 1 + Math.max(0, ...n.kids.map(maxDepth));
