import { notFound } from 'next/navigation';
import { LessonView } from '@/components/LessonView';
import { LESSONS } from '@/lib/lessons';

export function generateStaticParams() {
  return LESSONS.map(l => ({ id: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = LESSONS.find(x => x.id === id);
  return { title: l ? `${l.title} · Learn C` : 'Learn C' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) notFound();
  return <LessonView lesson={lesson} />;
}
