import { notFound } from 'next/navigation';
import { PartView } from '@/components/LessonView';
import { LESSONS } from '@/lib/lessons';
import { lessonParts, partHref } from '@/lib/parts';
import { plainText } from '@/lib/slug';

type Params = { params: Promise<{ id: string; part: string }> };

export function generateStaticParams() {
  return LESSONS.flatMap(l => lessonParts(l).map(p => ({ id: l.id, part: p.slug })));
}

export async function generateMetadata({ params }: Params) {
  const { id, part } = await params;
  const l = LESSONS.find(x => x.id === id);
  const p = l && lessonParts(l).find(x => x.slug === part);
  if (!l || !p) return { title: 'Page not found · Learn C' };
  const first = p.blocks.find(x => x.b.t === 'p')?.b;
  const description = first && first.t === 'p' ? plainText(first.text).slice(0, 155) : l.tagline;
  const title = `${p.kind === 'intro' ? 'Introduction' : p.title} · ${l.title} · Learn C`;
  return { title, description, alternates: { canonical: partHref(l.id, p.slug) }, openGraph: { title, description, url: partHref(l.id, p.slug), type: 'article' } };
}

export default async function Page({ params }: Params) {
  const { id, part } = await params;
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson || !lessonParts(lesson).some(p => p.slug === part)) notFound();
  return <PartView lesson={lesson} partSlug={part} />;
}
