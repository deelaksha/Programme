import type { Block, Lesson } from './lessons';
import { slug } from './slug';

/** One page of a lesson. `idx` keeps each block's position in the whole lesson (used for saved code and expected output). */
export type Part = {
  slug: string;
  title: string;
  kind: 'intro' | 'section' | 'summary';
  /** idea: explains a concept (has a concept id or a visual); practice: examples; wrap: real-world use and the recap. */
  group: 'idea' | 'practice' | 'wrap';
  blocks: { b: Block; idx: number }[];
};

const GROUP_ORDER = { idea: 0, practice: 1, wrap: 2 };

/**
 * Splits a lesson into pages: the blocks before the first heading become "Introduction",
 * every heading starts a new page, and the key points get their own final page.
 * Pages are then ordered by group (ideas, then practice, then wrap-up), keeping the written order within each group.
 */
export function lessonParts(lesson: Lesson): Part[] {
  const parts: Part[] = [{ slug: 'introduction', title: 'Introduction', kind: 'intro', group: 'idea', blocks: [] }];
  const concept = new Set<string>();
  lesson.blocks.forEach((b, idx) => {
    if (b.t === 'h') {
      parts.push({ slug: slug(b.text), title: b.text, kind: 'section', group: 'practice', blocks: [] });
      if (b.id) concept.add(slug(b.text));
    } else parts[parts.length - 1].blocks.push({ b, idx });
  });
  parts.push({ slug: 'key-points', title: 'Key points', kind: 'summary', group: 'wrap', blocks: [] });
  for (const p of parts) {
    if (p.kind !== 'section') continue;
    if (/^real[- ]world/i.test(p.title)) p.group = 'wrap';
    else if (concept.has(p.slug) || p.blocks.some(x => x.b.t === 'visual')) p.group = 'idea';
  }
  return parts
    .filter(p => p.kind !== 'intro' || p.blocks.length > 0)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => GROUP_ORDER[a.p.group] - GROUP_ORDER[b.p.group] || a.i - b.i)
    .map(x => x.p);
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
