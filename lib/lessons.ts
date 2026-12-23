import { lesson as headersLesson } from './lessons/headers';
import { lesson as mainLesson } from './lessons/main';
import { lesson as memoryLesson } from './lessons/memory';
import { lesson as typesOverviewLesson } from './lessons/types-overview';
import { lesson as variablesLesson } from './lessons/variables';
import { lesson as charLesson } from './lessons/char';
import { lesson as intLesson } from './lessons/int';
import { lesson as unsignedLesson } from './lessons/unsigned';
import { lesson as stdintLesson } from './lessons/stdint';
import { lesson as floatLesson } from './lessons/float';
import { lesson as boolLesson } from './lessons/bool';
import { lesson as voidLesson } from './lessons/void';
import { lesson as conversionsLesson } from './lessons/conversions';

export type Block =
  | { t: 'p'; text: string }
  /** In a lesson, every h starts a new page. id marks the page as the one home of a concept, linked from elsewhere as [[id]]. */
  | { t: 'h'; text: string; id?: string }
  /** A sub-heading inside a page (does not start a new page). id makes it a linkable concept home (href ends in #anchor). */
  | { t: 'sub'; text: string; id?: string }
  | { t: 'list'; items: string[] }
  | { t: 'note'; tone: 'tip' | 'warn' | 'info'; title: string; text: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'code'; code: string; caption?: string }
  /** edge: a lesser-known scenario, shown with an "Edge case" label; learners predict the output before running. */
  | { t: 'example'; /** Stable id: storage key for expected output, drafts and progress. Never derive it from position. */ id: string; title: string; explain: string; code: string; stdin?: string; args?: string; tryThis?: string[]; edge?: boolean }
  | { t: 'typecard'; name: string; kind: 'char' | 'int' | 'float' | 'bool'; bytes: number; range: string; printf: string; scanf?: string; literal: string; header?: string; note?: string }
  | { t: 'uses'; items: { icon: string; title: string; text: string }[] }
  /** preset picks a scenario for visuals that have several (see components/Visuals.tsx). */
  | { t: 'visual'; name: VisualName; preset?: string };

export type VisualName =
  | 'pipeline' | 'mainAnatomy' | 'sizes' | 'bits' | 'float' | 'ascii' | 'family'
  | 'printfTrace' | 'scanfTrace' | 'fgetsTrace'
  | 'numberBases' | 'memoryBytes' | 'twosComplement' | 'rangeBuilder' | 'intMachine' | 'conversionLab' | 'includeTrace' | 'floatEncode' | 'bitwiseLab';

export type Lesson = {
  id: string;
  group: string;
  title: string;
  icon: string;
  color: string;
  tagline: string;
  minutes: number;
  keyPoints: string[];
  blocks: Block[];
};

export const GROUPS: Record<string, string> = {
  'Program structure': 'How a C file is put together and where it starts.',
  'Data type foundations': 'What a type is, and how to name and fix values.',
  'Characters & integers': 'Whole-number types, from 1-byte chars to 64-bit integers.',
  'Real numbers, bool & void': 'Decimals, true/false and the empty type.',
  'Mixing types': 'What happens when different types meet.',
};

/** Lessons in course order. Each lesson lives in lib/lessons/<id>.ts. */
export const LESSONS: Lesson[] = [headersLesson, mainLesson, memoryLesson, typesOverviewLesson, variablesLesson, charLesson, intLesson, unsignedLesson, stdintLesson, floatLesson, boolLesson, voidLesson, conversionsLesson];
