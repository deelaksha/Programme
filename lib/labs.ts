import { LESSONS, type Block } from './lessons';
import { lessonParts, partHref } from './parts';
import { plainText } from './slug';

/** Readable names of the interactive labs (visual blocks). */
export const VISUAL_TITLE: Record<string, string> = {
  pipeline: 'Compilation pipeline', mainAnatomy: 'Anatomy of main', sizes: 'Type sizes', bits: 'Bits and bytes', float: 'Floating-point bits',
  ascii: 'ASCII table', family: 'Type family', printfTrace: 'How printf works, step by step', scanfTrace: 'How scanf reads input, step by step',
  fgetsTrace: 'How fgets reads a line, step by step', numberBases: 'Number base converter', memoryBytes: 'Bytes in memory', twosComplement: "Two's complement lab",
  rangeBuilder: 'Integer range builder', intMachine: 'Integer arithmetic machine', conversionLab: 'Type conversion lab', includeTrace: 'How #include works',
  floatEncode: 'Floating-point encoder', bitwiseLab: 'Bitwise operator lab', exprLab: 'Expression evaluator', inputLab: 'Input buffer lab',
  layoutLab: 'Struct and union layout builder', heapLab: 'Dynamic memory simulator', loopLab: 'Loop lab', flowLab: 'Control-flow lab',
  arrayLab: 'Array memory lab (1D, 2D, 3D)', stringLab: 'String buffer lab',
  storageLab: 'Storage class lab',
  declLab: 'Declaration visualiser',
  initLab: 'Initializer visualiser',
  lvalueLab: 'Lvalue and expression lab',
  fnPtrLab: 'Function pointer lab',
  varargLab: 'Variadic argument lab',
  formatLab: 'Format-string walkthrough',
  searchLab: 'Search and complexity lab',
  listLab: 'Linear structures lab',
  hashLab: 'Hash table lab',
  treeLab: 'Tree lab: search trees, heaps and tries',
  sortLab: 'Sorting lab',
  routeLab: 'Routing table lab (prefix trie)',
  graphLab: 'Graph lab: BFS, DFS and Dijkstra',
  famLab: 'Flexible array member lab',
  implLab: 'Build-it-yourself lab',
  syntaxExplorer: 'Syntax explorer',
  intInspector: 'Integer inspector',
};

export type LabKind = 'Interactive lab' | 'Step-through trace' | 'Preprocessor output' | 'Multi-file build' | 'Recorded tool session';
export type LabEntry = { kind: LabKind; title: string; lessonId: string; lessonTitle: string; color: string; icon: string; page: string; href: string; about: string };

const KIND_OF: Record<string, LabKind> = { trace: 'Step-through trace', expand: 'Preprocessor output', files: 'Multi-file build', tool: 'Recorded tool session' };

/** Every lab in the course, where it lives, in course order. An interactive lab used on several pages is listed once per page. */
export function labsIndex(): LabEntry[] {
  const out: LabEntry[] = [];
  for (const l of LESSONS) for (const p of lessonParts(l)) {
    const base = { lessonId: l.id, lessonTitle: l.title, color: l.color, icon: l.icon, page: p.kind === 'intro' ? 'Introduction' : p.title, href: partHref(l.id, p.slug) };
    for (const { b } of p.blocks as { b: Block }[]) {
      if (b.t === 'visual') out.push({ ...base, kind: 'Interactive lab', title: VISUAL_TITLE[b.name] ?? b.name, about: '' });
      else if (b.t in KIND_OF && 'title' in b) out.push({ ...base, kind: KIND_OF[b.t], title: (b as { title: string }).title, about: plainText((b as { explain?: string }).explain ?? '') });
    }
  }
  return out;
}
