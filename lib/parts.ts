import type { Block, Lesson } from './lessons';
import { slug } from './slug';

/** One page of a lesson. `idx` keeps each block's position in the whole lesson (used for saved code and expected output). */
export type Part = {
  slug: string;
  title: string;
  kind: 'intro' | 'section' | 'summary';
  blocks: { b: Block; idx: number }[];
};

/**
 * Splits a lesson into pages: the blocks before the first heading become "Introduction",
 * every heading starts a new page, and the key points get their own final page.
 */
export function lessonParts(lesson: Lesson): Part[] {
  const parts: Part[] = [{ slug: 'introduction', title: 'Introduction', kind: 'intro', blocks: [] }];
  lesson.blocks.forEach((b, idx) => {
    if (b.t === 'h') parts.push({ slug: slug(b.text), title: b.text, kind: 'section', blocks: [] });
    else parts[parts.length - 1].blocks.push({ b, idx });
  });
  parts.push({ slug: 'key-points', title: 'Key points', kind: 'summary', blocks: [] });
  return parts.filter(p => p.kind !== 'intro' || p.blocks.length > 0);
}

export const partHref = (lessonId: string, partSlug: string) => `/learn/${lessonId}/${partSlug}`;
export const partKey = (lessonId: string, partSlug: string) => `${lessonId}/${partSlug}`;
