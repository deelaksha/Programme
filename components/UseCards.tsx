import {
  ArrowDownUp, Banknote, Boxes, CalendarX, Clock, Cpu, Database, FileImage, FileText, FlaskConical, Gamepad2, Globe,
  GraduationCap, Image, ListOrdered, Lock, MemoryStick, Monitor, Music, Network, Palette, Server, Settings, ShieldCheck,
  Tags, Terminal, Thermometer, ToggleRight, TrafficCone, TriangleAlert, Tv, Workflow,
  Timer, RotateCw, SlidersHorizontal, Flag, Hash, Keyboard, GitBranch, Repeat, Grid3x3, Link2, Layers, FolderOpen, Bug, Calculator, Router, KeyRound, Search, Users, BookOpen, Contact, Wrench, HardDrive, Gauge, Scissors, Binary, Hammer, TextCursorInput, type LucideIcon,
} from 'lucide-react';
import { Inline } from './Inline';

const ICONS: Record<string, LucideIcon> = {
  ArrowDownUp, Banknote, Boxes, CalendarX, Clock, Cpu, Database, FileImage, FileText, FlaskConical, Gamepad2, Globe,
  GraduationCap, Image, ListOrdered, Lock, MemoryStick, Monitor, Music, Network, Palette, Server, Settings, ShieldCheck,
  Tags, Terminal, Thermometer, ToggleRight, TrafficCone, TriangleAlert, Tv, Workflow,
  Timer, RotateCw, SlidersHorizontal, Flag, Hash, Keyboard, GitBranch, Repeat, Grid3x3, Link2, Layers, FolderOpen, Bug, Calculator, Router, KeyRound, Search, Users, BookOpen, Contact, Wrench, HardDrive, Gauge, Scissors, Binary, Hammer, TextCursorInput,
};

/** "Where this is used in real life" cards. */
export function UseCards({ items }: { items: { icon: string; title: string; text: string }[] }) {
  return (
    <div className="uses">
      {items.map(it => {
        const I = ICONS[it.icon] ?? Cpu;
        return (
          <div key={it.title} className="use">
            <span className="use-icon"><I size={20} /></span>
            <b>{it.title}</b>
            <p><Inline text={it.text} /></p>
          </div>
        );
      })}
    </div>
  );
}
