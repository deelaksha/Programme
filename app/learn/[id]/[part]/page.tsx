import { notFound } from 'next/navigation';
import { PartView } from '@/components/LessonView';
import { LESSONS } from '@/lib/lessons';
import { lessonParts } from '@/lib/parts';

type Params = { params: Promise<{ id: string; part: string }> };

export function generateStaticParams() {
  return LESSONS.flatMap(l => lessonParts(l).map(p => ({ id: l.id, part: p.slug })));
}

export async function generateMetadata({ params }: Params) {
  const { id, part } = await params;
  const l = LESSONS.find(x => x.id === id);
  const p = l && lessonParts(l).find(x => x.slug === part);
  return { title: l && p ? `${p.title} · ${l.title} · Learn C` : 'Learn C' };
}

export default async function Page({ params }: Params) {
  const { id, part } = await params;
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson || !lessonParts(lesson).some(p => p.slug === part)) notFound();
  return <PartView lesson={lesson} partSlug={part} />;
}
