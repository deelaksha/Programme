'use client';

import { useSyncExternalStore } from 'react';

/*
 * Learning progress, kept in localStorage so it survives refreshes and browser restarts.
 *   visited   pages opened                        (never counts as completion)
 *   completed pages the learner finished           (marked complete, or every example on it ran successfully)
 *   examples  examples that compiled and exited 0  (failed runs, crashes and timeouts do not count)
 *   visuals   interactive visuals the learner explored
 *   last      the last page opened, for "Continue where you left off"
 * Page keys are `${lessonId}/${partSlug}`; example keys are the editor ids.
 */
export type Progress = {
  v: 2;
  visited: string[];
  completed: string[];
  examples: string[];
  visuals: string[];
  last?: { href: string; title: string; at: number };
};

const KEY = 'clearn:progress:v2';
const EMPTY: Progress = { v: 2, visited: [], completed: [], examples: [], visuals: [] };
const LEGACY = ['clearn:done', 'clearn:visited', 'clearn:parts'];

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  if (cache) return cache;
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    cache = raw && raw.v === 2 ? { ...EMPTY, ...raw } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  // The old format marked a whole lesson "done" after one run; it cannot be converted honestly.
  for (const k of LEGACY) localStorage.removeItem(k);
  return cache!;
}

function write(next: Progress) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked: keep in memory */ }
  listeners.forEach(l => l());
}

const add = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);

export const progress = {
  get: read,
  visitPage(pageKey: string, href: string, title: string) {
    const p = read();
    write({ ...p, visited: add(p.visited, pageKey), last: { href, title, at: Date.now() } });
  },
  /** Reference pages update "last visited" but are not course pages. */
  visitOther(href: string, title: string) {
    write({ ...read(), last: { href, title, at: Date.now() } });
  },
  setComplete(pageKey: string, done: boolean) {
    const p = read();
    write({ ...p, completed: done ? add(p.completed, pageKey) : p.completed.filter(k => k !== pageKey) });
  },
  exampleSucceeded(exampleKey: string) {
    const p = read();
    if (!p.examples.includes(exampleKey)) write({ ...p, examples: [...p.examples, exampleKey] });
  },
  visualExplored(visualKey: string) {
    const p = read();
    if (!p.visuals.includes(visualKey)) write({ ...p, visuals: [...p.visuals, visualKey] });
  },
  reset() {
    write({ ...EMPTY });
  },
};

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  window.addEventListener('storage', onStorage); // other tabs
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
}

/** Current progress; EMPTY during server rendering and the first client render (no hydration mismatch). */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
