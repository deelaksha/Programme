/**
 * The saved learning progress and its migrations. Pure data: no React, no storage (see lib/progress.ts).
 *   visited     pages opened (never counts as completion)
 *   completed   pages the learner marked complete
 *   incomplete  pages the learner marked NOT complete; wins over automatic completion until changed
 *   examples    examples that ran the way they are meant to (kept even if a page is later marked incomplete)
 *   experiments examples the learner changed (code, input or arguments) that then compiled without a serious warning
 *               and ran to a normal end: exploration, whatever the output (also counts the example as practised)
 *   visuals     interactive labs the learner actually used (changed an input or pressed a control)
 *   attempted   exercises the learner checked at least once
 *   solved      exercises whose every test case passed with the learner's own code (stays solved)
 *   loaded      exercises whose editor currently holds the reference solution, loaded with "Load it into my editor"
 *               (cleared by Reset or "Restore my code"); viewing, hinting or running the solution elsewhere never sets it
 *   assisted    exercises that passed every test while the reference solution was loaded (not counted as solved)
 *   milestones  project milestones reached with the learner's own code: exercise id → milestone indices
 *   missed      quiz questions answered wrongly at the first pick and not yet answered right at the first pick since:
 *               quiz id → question indices (the "review these questions" list)
 *   bookmarks   pages the learner bookmarked
 *   recent      the most recently visited lesson pages, newest first (at most RECENT_MAX)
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
  experiments: string[];
  visuals: string[];
  attempted: string[];
  solved: string[];
  quizzes: string[];
  loaded: string[];
  assisted: string[];
  milestones: Record<string, number[]>;
  missed: Record<string, number[]>;
  bookmarks: Spot[];
  recent: Spot[];
  lastLesson?: Spot;
  lastRef?: Spot;
};

export const EMPTY: Progress = { v: 3, visited: [], completed: [], incomplete: [], examples: [], experiments: [], visuals: [], attempted: [], solved: [], quizzes: [], loaded: [], assisted: [], milestones: {}, missed: {}, bookmarks: [], recent: [] };
export const RECENT_MAX = 8;

const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string'))] : []);
const indexMap = (x: unknown): Record<string, number[]> => {
  const out: Record<string, number[]> = {};
  if (x && typeof x === 'object' && !Array.isArray(x)) {
    for (const [k, v] of Object.entries(x)) {
      const ns = Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b) : [];
      if (ns.length) out[k] = ns;
    }
  }
  return out;
};
const spot = (x: unknown): Spot | undefined => {
  const o = x as Spot | undefined;
  return o && typeof o.href === 'string' && typeof o.title === 'string' && typeof o.at === 'number' ? { href: o.href, title: o.title, at: o.at } : undefined;
};
const spots = (x: unknown): Spot[] => {
  const out: Spot[] = [];
  if (Array.isArray(x)) for (const v of x) { const s = spot(v); if (s && !out.some(o => o.href === s.href)) out.push(s); }
  return out;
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
    experiments: strings(o.experiments),
    visuals: strings(o.visuals),
    // added within v3: older v3 saves simply have none yet
    attempted: strings(o.attempted),
    solved: strings(o.solved),
    quizzes: strings(o.quizzes),
    loaded: strings(o.loaded),
    assisted: strings(o.assisted),
    milestones: indexMap(o.milestones),
    missed: indexMap(o.missed),
    bookmarks: spots(o.bookmarks),
    recent: spots(o.recent).slice(0, RECENT_MAX),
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
  ({ ...p, visited: add(p.visited, pageKey), lastLesson: { href, title, at }, recent: [{ href, title, at }, ...p.recent.filter(r => r.href !== href)].slice(0, RECENT_MAX) });
export function toggleBookmark(p: Progress, href: string, title: string, at: number): Progress {
  return p.bookmarks.some(b => b.href === href) ? { ...p, bookmarks: p.bookmarks.filter(b => b.href !== href) } : { ...p, bookmarks: [...p.bookmarks, { href, title, at }] };
}
/**
 * One answer to a quiz question. A wrong first pick puts the question on the review list; it leaves the list when the
 * learner later answers it right at the first pick (a fresh attempt), not by clicking through the options.
 */
export function quizAnswered(p: Progress, quizId: string, question: number, rightFirstTime: boolean): Progress {
  const had = p.missed[quizId] ?? [];
  const next = rightFirstTime ? had.filter(q => q !== question) : had.includes(question) ? had : [...had, question].sort((a, b) => a - b);
  if (next.length === had.length && next.every((q, i) => q === had[i])) return p;
  const missed = { ...p.missed };
  if (next.length) missed[quizId] = next; else delete missed[quizId];
  return { ...p, missed };
}
export const visitRef = (p: Progress, href: string, title: string, at: number): Progress => ({ ...p, lastRef: { href, title, at } });
export const exampleSucceeded = (p: Progress, id: string): Progress => (p.examples.includes(id) ? p : { ...p, examples: [...p.examples, id] });
/** A changed example that compiled cleanly and ran to a normal end: an experiment, whatever it printed. */
export const exampleModified = (p: Progress, id: string): Progress => (p.experiments.includes(id) ? p : { ...p, experiments: [...p.experiments, id] });
export const visualUsed = (p: Progress, id: string): Progress => (p.visuals.includes(id) ? p : { ...p, visuals: [...p.visuals, id] });
export const exerciseAttempted = (p: Progress, id: string): Progress => ({ ...p, attempted: add(p.attempted, id) });
export const exerciseSolved = (p: Progress, id: string): Progress => ({ ...p, attempted: add(p.attempted, id), solved: add(p.solved, id) });
export const quizPassed = (p: Progress, id: string): Progress => ({ ...p, quizzes: add(p.quizzes, id) });
/** "Load it into my editor": from now on a pass is assisted, not solved, until the learner's own code is back. */
export const solutionLoaded = (p: Progress, id: string): Progress => ({ ...p, loaded: add(p.loaded, id) });
/** Reset to the starter code or "Restore my code": the editor holds the learner's work again. */
export const solutionUnloaded = (p: Progress, id: string): Progress => (p.loaded.includes(id) ? { ...p, loaded: drop(p.loaded, id) } : p);
export const exerciseAssisted = (p: Progress, id: string): Progress => ({ ...p, attempted: add(p.attempted, id), assisted: add(p.assisted, id) });
/** Milestones once reached stay reached (the best the learner has done, not the last run). */
export function milestonesReached(p: Progress, id: string, now: number[]): Progress {
  const had = p.milestones[id] ?? [];
  const next = [...new Set([...had, ...now])].sort((a, b) => a - b);
  return next.length === had.length ? p : { ...p, milestones: { ...p.milestones, [id]: next } };
}
/**
 * Older builds kept milestones in their own keys (clearn:milestones:<id>) outside the progress record, so resetting
 * progress left them behind. Folds them in; returns the same object when there is nothing to add.
 */
export function absorbMilestones(p: Progress, legacy: Record<string, unknown>): Progress {
  let q = p;
  for (const [id, v] of Object.entries(indexMap(legacy))) q = milestonesReached(q, id, v);
  return q;
}

/** Forgets everything recorded for one lesson: its pages, examples, labs, exercises and quizzes. Other lessons are untouched. */
export function forgetLesson(p: Progress, lessonId: string, ids: { examples: string[]; exercises: string[]; quizzes: string[] }): Progress {
  const page = (k: string) => k.startsWith(`${lessonId}/`);
  const inLesson = (href: string) => href === `/learn/${lessonId}` || href.startsWith(`/learn/${lessonId}/`);
  const drop = (xs: string[], gone: string[]) => xs.filter(x => !gone.includes(x));
  return {
    ...p,
    visited: p.visited.filter(k => !page(k)), completed: p.completed.filter(k => !page(k)), incomplete: p.incomplete.filter(k => !page(k)),
    examples: drop(p.examples, ids.examples), experiments: drop(p.experiments, ids.examples), visuals: p.visuals.filter(k => !k.startsWith(`${lessonId}:`)),
    attempted: drop(p.attempted, ids.exercises), solved: drop(p.solved, ids.exercises), quizzes: drop(p.quizzes, ids.quizzes),
    loaded: drop(p.loaded, ids.exercises), assisted: drop(p.assisted, ids.exercises),
    milestones: Object.fromEntries(Object.entries(p.milestones).filter(([k]) => !ids.exercises.includes(k))),
    missed: Object.fromEntries(Object.entries(p.missed).filter(([k]) => !ids.quizzes.includes(k))),
    recent: p.recent.filter(r => !inLesson(r.href)),
    lastLesson: p.lastLesson?.href.startsWith(`/learn/${lessonId}/`) || p.lastLesson?.href === `/learn/${lessonId}` ? undefined : p.lastLesson,
  };
}
