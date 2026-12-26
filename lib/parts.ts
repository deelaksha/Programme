import type { Block, Lesson } from './lessons';
import { COURSE } from './course';
import { slug } from './slug';

/** What a page asks the learner to do; a page can have several. Derived from its content, so the labels are always accurate. */
export type Activity = 'code' | 'lab' | 'exercise' | 'quiz' | 'reference' | 'reading' | 'summary';

/** One page of a lesson. `idx` is each block's position in the lesson source (a React key only, never a storage key). */
export type Part = {
  slug: string;
  title: string;
  kind: 'intro' | 'section' | 'summary';
  /** The manifest section this page belongs to (lib/course.ts). */
  section: string;
  advanced: boolean;
  activities: Activity[];
  blocks: { b: Block; idx: number }[];
};

function activitiesOf(kind: Part['kind'], blocks: { b: Block }[]): Activity[] {
  if (kind === 'summary') return ['summary'];
  const has = (t: Block['t']) => blocks.some(x => x.b.t === t);
  const a: Activity[] = [];
  if (has('example')) a.push('code');
  if (has('visual') || has('trace') || has('expand') || has('files') || has('tool')) a.push('lab');
  if (has('exercise')) a.push('exercise');
  if (has('quiz')) a.push('quiz');
  if (has('table') || has('typecard')) a.push('reference');
  if (!a.length || blocks.filter(x => x.b.t === 'p').length >= 3) a.push('reading');
  return a;
}

/** The lesson's pages split from its source: blocks before the first heading are the Introduction, each heading starts a page, Key points ends it. */
function splitPages(lesson: Lesson) {
  const pages: Omit<Part, 'section' | 'advanced' | 'activities'>[] = [{ slug: 'introduction', title: 'Introduction', kind: 'intro', blocks: [] }];
  lesson.blocks.forEach((b, idx) => {
    if (b.t === 'h') pages.push({ slug: b.slug, title: b.text, kind: 'section', blocks: [] });
    else pages[pages.length - 1].blocks.push({ b, idx });
  });
  pages.push({ slug: 'key-points', title: 'Key points', kind: 'summary', blocks: [] });
  return pages.filter(p => p.kind !== 'intro' || p.blocks.length > 0);
}

const cache = new WeakMap<Lesson, Part[]>();

/**
 * The pages of a lesson in reading order, as listed in the course manifest (lib/course.ts).
 * Nothing about a page's content changes its position. A page missing from the manifest is appended
 * at the end under "Not yet placed" (and `npm run check` fails), so it is never lost.
 */
export function lessonParts(lesson: Lesson): Part[] {
  const hit = cache.get(lesson);
  if (hit) return hit;
  const pages = splitPages(lesson);
  const bySlug = new Map(pages.map(p => [p.slug, p]));
  const out: Part[] = [];
  for (const sec of COURSE[lesson.id] ?? []) {
    for (const s of sec.pages) {
      const p = bySlug.get(s);
      if (!p) continue;
      bySlug.delete(s);
      out.push({ ...p, section: sec.title, advanced: !!sec.advanced, activities: activitiesOf(p.kind, p.blocks) });
    }
  }
  for (const p of bySlug.values()) out.push({ ...p, section: 'Not yet placed', advanced: false, activities: activitiesOf(p.kind, p.blocks) });
  cache.set(lesson, out);
  return out;
}

/** Contiguous runs of pages that share a section (order unchanged). */
export function sectionsOf(lesson: Lesson) {
  const runs: { title: string; advanced: boolean; note?: string; pages: { p: Part; n: number }[] }[] = [];
  lessonParts(lesson).forEach((p, i) => {
    const last = runs[runs.length - 1];
    if (last && last.title === p.section) last.pages.push({ p, n: i + 1 });
    else runs.push({ title: p.section, advanced: p.advanced, note: COURSE[lesson.id]?.find(s => s.title === p.section)?.note, pages: [{ p, n: i + 1 }] });
  });
  return runs;
}

/** Visible example numbers, consecutive in reading order. Edge cases carry their own label and take no number. */
export function exampleNumbers(lesson: Lesson) {
  const n = new Map<string, number>();
  for (const p of lessonParts(lesson)) for (const { b } of p.blocks) if (b.t === 'example' && !b.edge) n.set(b.id, n.size + 1);
  return n;
}

export const partHref = (lessonId: string, partSlug: string) => `/learn/${lessonId}/${partSlug}`;
export const partKey = (lessonId: string, partSlug: string) => `${lessonId}/${partSlug}`;

/** Reading time: prose at about 200 words a minute, plus a minute to run and read each example. */
export function readingMinutes(lesson: Lesson) {
  let words = 0;
  const walk = (v: unknown, key = ''): void => {
    if (typeof v === 'string') { if (!['code', 'stdin', 'args', 't', 'name', 'preset', 'id', 'icon'].includes(key)) words += v.split(/\s+/).length; }
    else if (Array.isArray(v)) v.forEach(x => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(lesson.blocks);
  const examples = lesson.blocks.filter(b => b.t === 'example').length;
  return Math.max(5, Math.round(words / 200 + examples));
}

/* ───────── progress rules (pure, shared by every progress display) ───────── */

type ProgressLike = { completed: string[]; incomplete?: string[]; examples: string[]; experiments?: string[]; solved?: string[]; quizzes?: string[] };

/** An example counts as practised when it ran as written, or when the learner changed it and the changed program ran cleanly. */
const practised = (p: ProgressLike, id: string) => p.examples.includes(id) || !!p.experiments?.includes(id);

/** Editor ids of the runnable examples on one page (the same ids CodeEditor records). */
export const pageExamples = (lesson: Lesson, part: Part) =>
  part.blocks.flatMap(x => (x.b.t === 'example' ? [x.b.id] : []));
export const pageExercises = (part: Part) => part.blocks.flatMap(x => (x.b.t === 'exercise' ? [x.b.id] : []));
export const pageQuizzes = (part: Part) => part.blocks.flatMap(x => (x.b.t === 'quiz' ? [x.b.id] : []));

/**
 * What completes a page, by the kind of activity on it:
 *   practice  (exercises or a quiz)  every exercise solved and every quiz answered fully correctly;
 *                                    examples on such a page are optional, and marking it complete by hand does not count
 *   examples  (runnable examples)    every example ran as intended or was changed and ran cleanly, or the learner marked it complete
 *   reading   (nothing to run)       the learner marked it complete
 * "Not complete" chosen by the learner always wins until they change it.
 */
export type PageKind = 'practice' | 'examples' | 'reading';
export function pageStatus(p: ProgressLike, lesson: Lesson, part: Part) {
  const key = partKey(lesson.id, part.slug);
  const examples = pageExamples(lesson, part), exercises = pageExercises(part), quizzes = pageQuizzes(part);
  const ran = examples.filter(id => practised(p, id)).length;
  const solved = exercises.filter(id => (p.solved ?? []).includes(id)).length;
  const passed = quizzes.filter(id => (p.quizzes ?? []).includes(id)).length;
  const kind: PageKind = exercises.length || quizzes.length ? 'practice' : examples.length ? 'examples' : 'reading';
  const optedOut = !!p.incomplete?.includes(key), marked = p.completed.includes(key);
  const met = kind === 'practice' ? solved === exercises.length && passed === quizzes.length
    : kind === 'examples' ? ran === examples.length : false;
  const done = !optedOut && (met || (kind !== 'practice' && marked));
  return { kind, done, met, marked, optedOut, examples: examples.length, ran, exercises: exercises.length, solved, quizzes: quizzes.length, passed };
}

export function isPageDone(p: ProgressLike, lesson: Lesson, part: Part) {
  return pageStatus(p, lesson, part).done;
}

/** Lesson progress. Optional (advanced) pages are counted separately and never block completion. */
export function lessonStats(p: ProgressLike, lesson: Lesson) {
  const parts = lessonParts(lesson);
  const required = parts.filter(part => !part.advanced), optional = parts.filter(part => part.advanced);
  const done = required.filter(part => isPageDone(p, lesson, part)).length;
  const examples = required.flatMap(part => pageExamples(lesson, part));
  const exercises = parts.flatMap(part => pageExercises(part));
  return {
    pages: required.length, done, complete: done === required.length,
    exercises: exercises.length, solved: exercises.filter(id => (p.solved ?? []).includes(id)).length,
    optional: optional.length, optionalDone: optional.filter(part => isPageDone(p, lesson, part)).length,
    examples: examples.length, examplesRun: examples.filter(id => practised(p, id)).length,
  };
}

/**
 * Content totals for the whole course, from the same page split that progress uses. "all" counts optional
 * (advanced) pages too; "required" is what course completion and the progress summary count.
 */
export function courseTotals(lessons: Lesson[]) {
  let pages = 0, requiredPages = 0, examples = 0, requiredExamples = 0;
  for (const l of lessons) for (const part of lessonParts(l)) {
    const n = pageExamples(l, part).length;
    pages++; examples += n;
    if (!part.advanced) { requiredPages++; requiredExamples += n; }
  }
  return { pages, requiredPages, optionalPages: pages - requiredPages, examples, requiredExamples, optionalExamples: examples - requiredExamples };
}

export function courseStats(p: ProgressLike, lessons: Lesson[]) {
  const per = lessons.map(l => lessonStats(p, l));
  const sum = (k: 'pages' | 'done' | 'examples' | 'examplesRun' | 'optional' | 'optionalDone' | 'exercises' | 'solved') => per.reduce((n, s) => n + s[k], 0);
  return {
    lessons: lessons.length, lessonsDone: per.filter(s => s.complete).length, pages: sum('pages'), pagesDone: sum('done'),
    optional: sum('optional'), optionalDone: sum('optionalDone'), examples: sum('examples'), examplesRun: sum('examplesRun'), exercises: sum('exercises'), solved: sum('solved'), complete: per.every(s => s.complete),
  };
}
