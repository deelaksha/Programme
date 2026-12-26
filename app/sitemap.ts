import type { MetadataRoute } from 'next';
import { CATALOGS, catalogHref, flatItems, itemHref } from '@/lib/catalog';
import { LESSONS } from '@/lib/lessons';
import { lessonParts, partHref } from '@/lib/parts';
import { allExercises } from '@/lib/practiceIndex';
import { SITE_URL } from '@/lib/site';

/** Every page: home, lessons and their pages (in reading order), data types, catalogues and their cards. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    ...LESSONS.flatMap(l => [`/learn/${l.id}`, ...lessonParts(l).map(p => partHref(l.id, p.slug))]),
    '/types',
    '/practice',
    ...allExercises().map(e => e.href),
    '/progress',
    '/playground',
    '/labs',
    '/labs/build',
    '/ref',
    '/projects',
    ...CATALOGS.flatMap(c => [catalogHref(c.id), ...flatItems(c).map(it => itemHref(c.id, it.slug))]),
  ];
  return paths.map(p => ({ url: new URL(p, SITE_URL).toString() }));
}
