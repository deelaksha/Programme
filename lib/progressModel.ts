/**
 * The saved learning progress and its migrations. Pure data: no React, no storage (see lib/progress.ts).
 *   visited     pages opened (never counts as completion)
 *   completed   pages the learner marked complete
 *   incomplete  pages the learner marked NOT complete; wins over automatic completion until changed
 *   examples    examples that ran the way they are meant to (kept even if a page is later marked incomplete)
 *   visuals     interactive labs the learner actually used (changed an input or pressed a control)
 *   attempted   exercises the learner checked at least once
 *   solved      exercises whose every test case passed (stays solved)
 *   quizzes     quizzes answered fully correctly at least once
 *   lastLesson  the last lesson page, for "Continue where you left off"
 *   lastRef     the last reference card, shown separately so a detour does not replace the course position
 */
export type Spot = { href: string; title: string; at: number };
export type Progress = {
  v: 3;
  visited: string[];
  completed: string[];
  incomplete: string[];
  examples: string[];
  visuals: string[];
  attempted: string[];
  solved: string[];
  quizzes: string[];
  lastLesson?: Spot;
  lastRef?: Spot;
};

export const EMPTY: Progress = { v: 3, visited: [], completed: [], incomplete: [], examples: [], visuals: [], attempted: [], solved: [], quizzes: [] };

const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string'))] : []);
const spot = (x: unknown): Spot | undefined => {
  const o = x as Spot | undefined;
  return o && typeof o.href === 'string' && typeof o.title === 'string' && typeof o.at === 'number' ? { href: o.href, title: o.title, at: o.at } : undefined;
};

/**
 * Brings any saved shape up to v3. Safe to run again on its own output (it returns an equal object).
 * v2 (the first deployed format) had one `last` position for both lessons and reference cards.
 */
export function migrate(raw: unknown): Progress {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (o.v !== 2 && o.v !== 3) return { ...EMPTY };
  const last = spot(o.last);
  return {
    v: 3,
    visited: strings(o.visited),
    completed: strings(o.completed),
    incomplete: o.v === 3 ? strings(o.incomplete) : [],
    examples: strings(o.examples),
    visuals: strings(o.visuals),
    // added within v3: older v3 saves simply have none yet
    attempted: strings(o.attempted),
    solved: strings(o.solved),
    quizzes: strings(o.quizzes),
    lastLesson: spot(o.lastLesson) ?? (last?.href.startsWith('/learn/') ? last : undefined),
    lastRef: spot(o.lastRef) ?? (last?.href.startsWith('/ref/') ? last : undefined),
  };
}

const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);
const drop = (list: string[], key: string) => list.filter(k => k !== key);

/** Mark a page complete or not complete. The choice is remembered until the learner changes it. */
export function setPageComplete(p: Progress, pageKey: string, done: boolean): Progress {
  return done
    ? { ...p, completed: add(p.completed, pageKey), incomplete: drop(p.incomplete, pageKey) }
    : { ...p, completed: drop(p.completed, pageKey), incomplete: add(p.incomplete, pageKey) };
}

export const visitLesson = (p: Progress, pageKey: string, href: string, title: string, at: number): Progress =>
  ({ ...p, visited: add(p.visited, pageKey), lastLesson: { href, title, at } });
export const visitRef = (p: Progress, href: string, title: string, at: number): Progress => ({ ...p, lastRef: { href, title, at } });
export const exampleSucceeded = (p: Progress, id: string): Progress => (p.examples.includes(id) ? p : { ...p, examples: [...p.examples, id] });
export const visualUsed = (p: Progress, id: string): Progress => (p.visuals.includes(id) ? p : { ...p, visuals: [...p.visuals, id] });
export const exerciseAttempted = (p: Progress, id: string): Progress => ({ ...p, attempted: add(p.attempted, id) });
export const exerciseSolved = (p: Progress, id: string): Progress => ({ ...p, attempted: add(p.attempted, id), solved: add(p.solved, id) });
export const quizPassed = (p: Progress, id: string): Progress => ({ ...p, quizzes: add(p.quizzes, id) });

/** Forgets everything recorded for one lesson: its pages, examples, labs, exercises and quizzes. Other lessons are untouched. */
export function forgetLesson(p: Progress, lessonId: string, ids: { examples: string[]; exercises: string[]; quizzes: string[] }): Progress {
  const page = (k: string) => k.startsWith(`${lessonId}/`);
  const drop = (xs: string[], gone: string[]) => xs.filter(x => !gone.includes(x));
  return {
    ...p,
    visited: p.visited.filter(k => !page(k)), completed: p.completed.filter(k => !page(k)), incomplete: p.incomplete.filter(k => !page(k)),
    examples: drop(p.examples, ids.examples), visuals: p.visuals.filter(k => !k.startsWith(`${lessonId}:`)),
    attempted: drop(p.attempted, ids.exercises), solved: drop(p.solved, ids.exercises), quizzes: drop(p.quizzes, ids.quizzes),
    lastLesson: p.lastLesson?.href.startsWith(`/learn/${lessonId}/`) || p.lastLesson?.href === `/learn/${lessonId}` ? undefined : p.lastLesson,
  };
}
