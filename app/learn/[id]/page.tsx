import { notFound } from 'next/navigation';
import { LessonHub } from '@/components/LessonView';
import { LESSONS } from '@/lib/lessons';

export function generateStaticParams() {
  return LESSONS.map(l => ({ id: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = LESSONS.find(x => x.id === id);
  if (!l) return { title: 'Page not found · Learn C' };
  return { title: `${l.title} · Learn C`, description: l.tagline, alternates: { canonical: `/learn/${l.id}` }, openGraph: { title: l.title, description: l.tagline, url: `/learn/${l.id}` } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) notFound();
  return <LessonHub lesson={lesson} />;
}
