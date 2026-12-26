'use client';

import { useSyncExternalStore } from 'react';
import * as M from './progressModel';

export type Progress = M.Progress;

/*
 * Learning progress in localStorage, so it survives refreshes and browser restarts.
 * The shape, the completion rules and the migrations live in lib/progressModel.ts (unit-tested).
 */
const KEY = 'clearn:progress:v3';
const OLD_KEYS = ['clearn:progress:v2'];
/** Pre-v2 keys: they marked a whole lesson "done" after one run and cannot be converted honestly. */
const LEGACY = ['clearn:done', 'clearn:visited', 'clearn:parts'];
const MS_PREFIX = 'clearn:milestones:';

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  if (cache) return cache;
  if (typeof window === 'undefined') return M.EMPTY;
  try {
    const now = localStorage.getItem(KEY);
    const old = now === null ? OLD_KEYS.map(k => localStorage.getItem(k)).find(v => v !== null) ?? null : null;
    cache = M.migrate(JSON.parse(now ?? old ?? 'null'));
    if (old !== null) {
      localStorage.setItem(KEY, JSON.stringify(cache));
      OLD_KEYS.forEach(k => localStorage.removeItem(k));
    }
    LEGACY.forEach(k => localStorage.removeItem(k));
    // Milestones used to live in their own keys: fold them into the progress record once.
    const msKeys = Object.keys(localStorage).filter(k => k.startsWith(MS_PREFIX));
    if (msKeys.length) {
      const legacy: Record<string, unknown> = {};
      for (const k of msKeys) { try { legacy[k.slice(MS_PREFIX.length)] = JSON.parse(localStorage.getItem(k) ?? '[]'); } catch { /* unreadable: drop */ } }
      cache = M.absorbMilestones(cache, legacy);
      localStorage.setItem(KEY, JSON.stringify(cache));
      msKeys.forEach(k => localStorage.removeItem(k));
    }
  } catch {
    cache = { ...M.EMPTY };
  }
  return cache;
}

function write(next: Progress) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked: keep it for this visit */ }
  listeners.forEach(l => l());
}

export const progress = {
  get: read,
  visitPage: (pageKey: string, href: string, title: string) => write(M.visitLesson(read(), pageKey, href, title, Date.now())),
  /** Reference cards: remembered separately, so looking something up does not move the course position. */
  visitRef: (href: string, title: string) => write(M.visitRef(read(), href, title, Date.now())),
  setComplete: (pageKey: string, done: boolean) => write(M.setPageComplete(read(), pageKey, done)),
  exampleSucceeded: (id: string) => { const p = read(); const n = M.exampleSucceeded(p, id); if (n !== p) write(n); },
  exampleModified: (id: string) => { const p = read(); const n = M.exampleModified(p, id); if (n !== p) write(n); },
  visualUsed: (id: string) => { const p = read(); const n = M.visualUsed(p, id); if (n !== p) write(n); },
  exerciseAttempted: (id: string) => write(M.exerciseAttempted(read(), id)),
  exerciseSolved: (id: string) => write(M.exerciseSolved(read(), id)),
  quizPassed: (id: string) => write(M.quizPassed(read(), id)),
  solutionLoaded: (id: string) => write(M.solutionLoaded(read(), id)),
  solutionUnloaded: (id: string) => { const p = read(); const n = M.solutionUnloaded(p, id); if (n !== p) write(n); },
  exerciseAssisted: (id: string) => write(M.exerciseAssisted(read(), id)),
  quizAnswered: (quizId: string, q: number, rightFirstTime: boolean) => { const p = read(); const n = M.quizAnswered(p, quizId, q, rightFirstTime); if (n !== p) write(n); },
  toggleBookmark: (href: string, title: string) => write(M.toggleBookmark(read(), href, title, Date.now())),
  /** Deletes the code saved in the editors (exercise drafts and backups, example edits) of the given ids, or all. */
  forgetCode: (ids?: string[]) => {
    // clearn:exercise:<id>, clearn:exercise-backup:<id>, clearn:code:<example id>:<hash of the original code>
    for (const k of Object.keys(localStorage)) {
      const m = /^clearn:(?:exercise|exercise-backup):(.+)$/.exec(k) ?? /^clearn:code:(.+):[^:]+$/.exec(k);
      if (m && (!ids || ids.includes(m[1]))) localStorage.removeItem(k);
    }
  },
  milestonesReached: (id: string, now: number[]) => { const p = read(); const n = M.milestonesReached(p, id, now); if (n !== p) write(n); },
  reset: () => write({ ...M.EMPTY }),
  resetLesson: (lessonId: string, ids: { examples: string[]; exercises: string[]; quizzes: string[] }) => write(M.forgetLesson(read(), lessonId, ids)),
};

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  window.addEventListener('storage', onStorage); // other tabs
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
}

/** Current progress; EMPTY during server rendering and the first client render (no hydration mismatch). */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => M.EMPTY);
}
