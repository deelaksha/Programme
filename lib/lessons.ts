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
import { lesson as operatorsLesson } from './lessons/operators';
import { lesson as ioLesson } from './lessons/io';
import { lesson as decisionsLesson } from './lessons/decisions';
import { lesson as loopsLesson } from './lessons/loops';
import { lesson as functionsLesson } from './lessons/functions';
import { lesson as arraysLesson } from './lessons/arrays';
import { lesson as stringsLesson } from './lessons/strings';
import { lesson as pointersLesson } from './lessons/pointers';
import { lesson as structsLesson } from './lessons/structs';
import { lesson as dynamicMemoryLesson } from './lessons/dynamic-memory';
import { lesson as preprocessorLesson } from './lessons/preprocessor';
import { lesson as filesLesson } from './lessons/files';
import { lesson as debuggingLesson } from './lessons/debugging';
import { lesson as practiceMatricesLesson } from './lessons/practice-matrices';
import { lesson as practicePatternsLesson } from './lessons/practice-patterns';
import { lesson as practiceNumbersLesson } from './lessons/practice-numbers';
import { lesson as practiceArraysLesson } from './lessons/practice-arrays';
import { lesson as practiceStringsLesson } from './lessons/practice-strings';
import { lesson as practiceBitwiseLesson } from './lessons/practice-bitwise';
import { lesson as practiceNetworkingLesson } from './lessons/practice-networking';
import { lesson as projectsLesson } from './lessons/projects';
import { lesson as scopeLinkageLesson } from './lessons/scope-linkage';
import { lesson as declarationsLesson } from './lessons/declarations';
import { lesson as initializationLesson } from './lessons/initialization';
import { lesson as lvaluesLesson } from './lessons/lvalues';
import { lesson as functionPointersLesson } from './lessons/function-pointers';
import { lesson as variadicLesson } from './lessons/variadic';
import { modularC as modularCLesson } from './lessons/modular-c';
import { complexity as complexityLesson } from './lessons/complexity';
import { linearStructures as linearStructuresLesson } from './lessons/linear-structures';
import { hashTables as hashTablesLesson } from './lessons/hash-tables';
import { trees as treesLesson } from './lessons/trees';
import { sorting as sortingLesson } from './lessons/sorting';
import { graphs as graphsLesson } from './lessons/graphs';
import { lesson as advancedStructsLesson } from './lessons/advanced-structs';
import { lesson as advancedMemoryLesson } from './lessons/advanced-memory';
import { lesson as behaviorLesson } from './lessons/behavior';
import { lesson as languageExtrasLesson } from './lessons/language-extras';
import { lesson as buildYourOwnLesson } from './lessons/build-your-own';

export type Block =
  | { t: 'p'; text: string }
  /** In a lesson, every h starts a new page. id marks the page as the one home of a concept, linked from elsewhere as [[id]]. */
  /** slug: the page's permanent URL segment and progress key. Keep it when the heading text changes. */
  | { t: 'h'; slug: string; text: string; id?: string }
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
  /**
   * A coding exercise checked against test cases. The expected output of each test is recorded by scripts/generate.sh
   * from the real run of `solution` (lib/exercises.ts); it is never written by hand.
   * kind: complete = fill in the missing code, fix = correct the program, modify = change a working program, write = from scratch.
   */
  /** A program whose real execution (recorded with gdb by `npm run gen`) can be stepped through line by line. */
  | { t: 'trace'; id: string; title: string; code: string; stdin?: string; args?: string; explain?: string; max?: number; /** record the address of every variable */ addrs?: boolean; /** gdb expressions shown at every step where they can be evaluated, e.g. `*a@n` for a heap block */ watch?: string[] }
  /** Source and the real output of the preprocessor (`gcc -E -P`), recorded by `npm run gen`. */
  | { t: 'expand'; id: string; title: string; code: string; explain?: string; flags?: string }
  /** A program in several files, built together with gcc by `npm run gen`; its real output is recorded. */
  | { t: 'files'; id: string; title: string; files: { name: string; code: string }[]; stdin?: string; explain?: string;
      /** instead of one gcc build and run: shell commands (make, gcc -c, ./prog …) run in the files' folder and recorded,
       *  output and exit status exactly as printed; a command may fail on purpose (a link error, a failing test) */
      commands?: string[] }
  /** A real tool session recorded by `npm run gen`: a gdb transcript, a sanitizer report or compiler warnings. */
  | { t: 'tool'; id: string; title: string; tool: 'gdb' | 'asan' | 'ubsan' | 'warnings'; code: string; stdin?: string; gdb?: string[]; flags?: string; explain?: string }
  | { t: 'exercise'; id: string; kind: 'complete' | 'fix' | 'modify' | 'write'; title: string; task: string; starter: string; solution: string;
      /** fn: run this test against `harness` instead of the learner's own main (lib/exerciseCheck.ts) */
      tests: { stdin?: string; args?: string; label?: string; fn?: boolean }[]; hints?: string[]; explain?: string; level?: 'easy' | 'medium' | 'hard';
      /** a main() that reads a test's stdin and calls the learner's functions with it: proves computation, not printing */ harness?: string;
      /** the learner's program must compile without warnings (-Wall -Wextra) */ noWarnings?: boolean;
      /** what the code must use, for exercises whose output cannot depend on input (lib/exerciseCheck.ts) */ requires?: { pattern: string; flags?: string; min?: number; message: string }[];
      /** input used when the reference solution is run in its own editor */ solutionStdin?: string;
      /** project milestones: each is reached when all of its tests (indices into tests) pass */ milestones?: { title: string; tests: number[] }[] }
  /**
   * Questions with explanations. A question with `code` and `output: true` asks for the program's output: generate.sh
   * compiles it and fails unless options[answer] is exactly what it prints.
   */
  | { t: 'quiz'; id: string; title: string; questions: QuizQuestion[] }
  /** preset picks a scenario for visuals that have several (see components/Visuals.tsx). */
  | { t: 'visual'; name: VisualName; preset?: string };

export type QuizQuestion = {
  q: string; code?: string; stdin?: string; output?: boolean;
  options: string[]; answer: number;
  /** Why the answer is right; shown after answering. */
  why: string;
  /** Optional: why each wrong option is wrong (same order as options; the answer's entry is ignored). */
  wrong?: string[];
};

export type VisualName =
  | 'pipeline' | 'mainAnatomy' | 'sizes' | 'bits' | 'float' | 'ascii' | 'family'
  | 'printfTrace' | 'scanfTrace' | 'fgetsTrace'
  | 'numberBases' | 'memoryBytes' | 'twosComplement' | 'rangeBuilder' | 'intMachine' | 'conversionLab' | 'includeTrace' | 'floatEncode' | 'bitwiseLab' | 'exprLab' | 'inputLab'
  | 'layoutLab' | 'heapLab' | 'loopLab' | 'flowLab' | 'arrayLab' | 'stringLab'
  | 'storageLab' | 'declLab' | 'initLab' | 'lvalueLab' | 'fnPtrLab' | 'varargLab' | 'famLab' | 'implLab' | 'formatLab'
  | 'searchLab' | 'listLab' | 'hashLab' | 'treeLab' | 'sortLab' | 'graphLab' | 'routeLab';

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
  'Operators & expressions': 'Computing with values: every operator, and the rules that decide what an expression means.',
  'Input & output': 'Talking to the user: printing, reading values, characters and lines, safely.',
  'Control flow': 'Choosing which statements run, and repeating them.',
  'Functions': 'Splitting a program into named, reusable pieces.',
  'Arrays & strings': 'Many values in a row, and text as an array of characters.',
  'Pointers': 'Working with addresses: the key to functions that change data, arrays, strings and memory.',
  'Structures': 'Your own types: grouping related data, and how it is laid out in memory.',
  'Memory management': 'Memory whose size and lifetime you control: the heap.',
  'Building programs': 'The preprocessor, multiple source files, and how they are built.',
  'Files': 'Keeping data after the program ends: reading and writing files.',
  'Debugging': 'Finding and fixing bugs with the compiler, gdb and sanitizers.',
  'C in depth': 'The exact rules behind names, declarations, objects and expressions, and the advanced features real C programs rely on.',
  'Data structures & algorithms': 'Containers and algorithms built from scratch in C, measured rather than assumed.',
  'Practice': 'Programs to write yourself, by topic and difficulty, each checked with the real compiler.',
};

/** Lessons in course order. Each lesson lives in lib/lessons/<id>.ts. */
export const LESSONS: Lesson[] = [headersLesson, mainLesson, memoryLesson, typesOverviewLesson, variablesLesson, charLesson, intLesson, unsignedLesson, stdintLesson, floatLesson, boolLesson, voidLesson, conversionsLesson, operatorsLesson, ioLesson, decisionsLesson, loopsLesson, functionsLesson, arraysLesson, stringsLesson, pointersLesson, structsLesson, dynamicMemoryLesson, preprocessorLesson, filesLesson, debuggingLesson, scopeLinkageLesson, declarationsLesson, initializationLesson, lvaluesLesson, functionPointersLesson, variadicLesson, advancedStructsLesson, advancedMemoryLesson, behaviorLesson, languageExtrasLesson, modularCLesson, complexityLesson, linearStructuresLesson, hashTablesLesson, treesLesson, sortingLesson, graphsLesson, practiceNumbersLesson, practicePatternsLesson, practiceArraysLesson, practiceStringsLesson, practiceMatricesLesson, practiceBitwiseLesson, practiceNetworkingLesson, buildYourOwnLesson, projectsLesson];
