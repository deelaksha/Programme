/** Search over the index built by lib/searchIndex.ts. Pure: used by the search dialog and the unit tests. */

export type Kind = 'Lesson' | 'Lesson page' | 'Section' | 'Library function' | 'Header' | 'Keyword' | 'Format specifier' | 'Escape or literal' | 'Data type' | 'Example';

export type Entry = {
  k: Kind;
  /** title */
  t: string;
  /** where it is, e.g. "Header files · Start here" */
  s: string;
  h: string;
  /** exact names and symbols that should rank first, e.g. "printf", "%zu", "<<" */
  n?: string;
  /** prose and code, lower-cased */
  x: string;
};

export const GROUP_ORDER: Kind[] = ['Library function', 'Format specifier', 'Keyword', 'Header', 'Escape or literal', 'Data type', 'Lesson', 'Lesson page', 'Section', 'Example'];

const count = (hay: string, needle: string) => {
  let n = 0;
  for (let i = hay.indexOf(needle); i !== -1 && n < 20; i = hay.indexOf(needle, i + needle.length)) n++;
  return n;
};

/**
 * Every whitespace-separated term must appear somewhere. Punctuation is kept as typed, so `%zu`, `|`, `<<`,
 * `#include` and `0x8100` are searched literally. Names and titles rank above body text.
 */
export function search(index: Entry[], query: string, limit = 60) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out: { e: Entry; score: number }[] = [];
  for (const e of index) {
    const title = e.t.toLowerCase(), names = (e.n ?? '').toLowerCase().split(' ').filter(Boolean), sub = e.s.toLowerCase();
    let score = 0, all = true;
    for (const q of terms) {
      let s = 0;
      if (names.includes(q)) s += 120;
      else if (names.some(n => n.startsWith(q))) s += 50;
      if (title === q) s += 100;
      else if (title.startsWith(q)) s += 45;
      else if (title.includes(q)) s += 30;
      if (sub.includes(q)) s += 8;
      const hits = count(e.x, q);
      if (hits) s += 4 + Math.min(hits, 10);
      if (!s) { all = false; break; }
      score += s;
    }
    if (all) out.push({ e, score: score + (e.k === 'Example' ? -5 : 0) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Results grouped by kind, best group first, keeping each group's ranking. */
export function grouped(results: { e: Entry; score: number }[], perGroup = 6) {
  const groups = new Map<Kind, { e: Entry; score: number }[]>();
  for (const r of results) {
    const g = groups.get(r.e.k) ?? [];
    if (g.length < perGroup) g.push(r);
    groups.set(r.e.k, g);
  }
  return [...groups.entries()].sort((a, b) => b[1][0].score - a[1][0].score || GROUP_ORDER.indexOf(a[0]) - GROUP_ORDER.indexOf(b[0]))
    .map(([kind, items]) => ({ kind, items: items.map(r => r.e) }));
}
