import { ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, Pi, Printer, Quote, Rocket, Ruler, ToggleRight, Variable, type LucideIcon, type LucideProps } from 'lucide-react';

const MAP: Record<string, LucideIcon> = { ArrowLeftRight, Binary, Boxes, CaseSensitive, CircleOff, FileCode2, Hash, KeyRound, Pi, Printer, Quote, Rocket, Ruler, ToggleRight, Variable };

export function LessonIcon({ name, ...rest }: { name: string } & LucideProps) {
  const I = MAP[name] ?? FileCode2;
  return <I {...rest} />;
}
