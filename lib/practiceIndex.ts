import { LESSONS, type Block } from './lessons';
import { lessonParts, partHref } from './parts';
import { plainText } from './slug';

export type PracticeItem = { id: string; title: string; level: 'easy' | 'medium' | 'hard'; href: string };
export type ExerciseBlockData = Extract<Block, { t: 'exercise' }>;
/** One exercise with where it lives: its workspace (/practice/<lesson>/<slug>) and its place in the lesson. */
export type ExerciseEntry = { lessonId: string; lessonTitle: string; color: string; partTitle: string; slug: string; href: string; lessonHref: string; ex: ExerciseBlockData };
export type PracticeTopic = { lessonId: string; title: string; tagline: string; icon: string; color: string; items: PracticeItem[] };
export type ProjectEntry = { id: string; title: string; summary: string; level?: string; href: string; tests: number };

const exAnchor = (id: string) => `#ex-${id.replace(/[^a-z0-9]+/gi, '-')}`;
/** URL segment of an exercise's workspace. */
export const exerciseSlug = (id: string) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const exerciseHref = (lessonId: string, id: string) => `/practice/${lessonId}/${exerciseSlug(id)}`;

/** Every exercise of every lesson, in course order. */
export function allExercises(): ExerciseEntry[] {
  return LESSONS.flatMap(l => lessonParts(l).flatMap(p => p.blocks.flatMap(x => {
    const b = x.b as Block;
    return b.t === 'exercise' ? [{ lessonId: l.id, lessonTitle: l.title, color: l.color, partTitle: p.kind === 'intro' ? 'Introduction' : p.title, slug: exerciseSlug(b.id), href: exerciseHref(l.id, b.id), lessonHref: partHref(l.id, p.slug) + exAnchor(b.id), ex: b }] : [];
  })));
}

/** The practice modules (group "Practice", except the projects lesson), with every exercise and where it lives. */
export function practiceTopics(): PracticeTopic[] {
  return LESSONS.filter(l => l.group === 'Practice' && l.id !== 'projects').map(l => ({
    lessonId: l.id, title: l.title.replace(/^Practice: /, ''), tagline: l.tagline, icon: l.icon, color: l.color,
    items: lessonParts(l).flatMap(p => p.blocks.flatMap(x => {
      const b = x.b as Block;
      return b.t === 'exercise' ? [{ id: b.id, title: b.title, level: b.level ?? 'medium', href: exerciseHref(l.id, b.id) }] : [];
    })),
  }));
}

/** The guided projects: one page each in the projects lesson. */
export function projectEntries(): ProjectEntry[] {
  const l = LESSONS.find(x => x.id === 'projects');
  if (!l) return [];
  return lessonParts(l).flatMap(p => {
    const blocks = p.blocks.map(x => x.b as Block);
    const ex = blocks.find(b => b.t === 'exercise');
    const statement = blocks.find(b => b.t === 'p');
    if (!ex || ex.t !== 'exercise' || !statement || statement.t !== 'p') return [];
    const summary = plainText(statement.text.replace(/^\*\*Problem statement\.\*\*\s*/, '')).split(/(?<=\.)\s/)[0];
    return [{ id: ex.id, title: p.title.replace(/^Project \d+: /, ''), summary, level: ex.level, href: partHref(l.id, p.slug), tests: ex.tests.length }];
  });
}
