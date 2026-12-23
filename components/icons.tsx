import { Bug, Calculator, Database, Dumbbell, FileCog, FolderOpen, GitBranch, Grid3x3, Hammer, Keyboard, Layers, Link2, Repeat, TextCursorInput, ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, MemoryStick, Pi, Printer, Quote, Rocket, Ruler, SquareFunction, ToggleRight, Variable, type LucideIcon, type LucideProps } from 'lucide-react';

const MAP: Record<string, LucideIcon> = { Bug, Calculator, Database, Dumbbell, FileCog, FolderOpen, GitBranch, Grid3x3, Hammer, Keyboard, Layers, Link2, Repeat, TextCursorInput, ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, MemoryStick, Pi, Printer, Quote, Rocket, Ruler, SquareFunction, ToggleRight, Variable };

export function LessonIcon({ name, ...rest }: { name: string } & LucideProps) {
  const I = MAP[name] ?? FileCode2;
  return <I {...rest} />;
}
