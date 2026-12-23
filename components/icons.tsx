import { Eye, ScrollText, ListOrdered, Equal, Workflow, Ellipsis, Package, Cpu, TriangleAlert, Settings2, PencilRuler, Bug, Calculator, Database, Dumbbell, FileCog, FolderOpen, GitBranch, Grid3x3, Hammer, Keyboard, Layers, Link2, Network, Repeat, TextCursorInput, ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, MemoryStick, Pi, Printer, Quote, Rocket, Ruler, SquareFunction, ToggleRight, Variable, Wrench, type LucideIcon, type LucideProps } from 'lucide-react';

const MAP: Record<string, LucideIcon> = { Eye, ScrollText, ListOrdered, Equal, Workflow, Ellipsis, Package, Cpu, TriangleAlert, Settings2, PencilRuler, Bug, Calculator, Database, Dumbbell, FileCog, FolderOpen, GitBranch, Grid3x3, Hammer, Keyboard, Layers, Link2, Network, Repeat, TextCursorInput, ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, MemoryStick, Pi, Printer, Quote, Rocket, Ruler, SquareFunction, ToggleRight, Variable, Wrench };

export function LessonIcon({ name, ...rest }: { name: string } & LucideProps) {
  const I = MAP[name] ?? FileCode2;
  return <I {...rest} />;
}
