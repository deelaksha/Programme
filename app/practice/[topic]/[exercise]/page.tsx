import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { ExerciseBlock } from '@/components/Practice';
import { allExercises } from '@/lib/practiceIndex';
import { plainText } from '@/lib/slug';

type Params = { params: Promise<{ topic: string; exercise: string }> };

export function generateStaticParams() {
  return allExercises().map(e => ({ topic: e.lessonId, exercise: e.slug }));
}

export async function generateMetadata({ params }: Params) {
  const { topic, exercise } = await params;
  const e = allExercises().find(x => x.lessonId === topic && x.slug === exercise);
  if (!e) return { title: 'Page not found · Learn C' };
  const title = `${e.ex.title} · ${e.lessonTitle} · Practice · Learn C`;
  const description = plainText(e.ex.task).slice(0, 155);
  return { title, description, alternates: { canonical: e.href }, openGraph: { title, description, url: e.href, type: 'article' } };
}

/** One exercise on its own page: the same block as in the lesson (same draft and progress), with room to work. */
export default async function ExercisePage({ params }: Params) {
  const { topic, exercise } = await params;
  const inTopic = allExercises().filter(x => x.lessonId === topic);
  const i = inTopic.findIndex(x => x.slug === exercise);
  if (i < 0) notFound();
  const e = inTopic[i], prev = inTopic[i - 1], next = inTopic[i + 1];
  const { t: _t, ...ex } = e.ex;
  return (
    <div className="lesson-wrap single" style={{ '--lc': e.color } as CSSProperties}>
      <article className="lesson ex-workspace">
        <header className="part-head">
          <div className="crumb">
            <Link href="/practice">Practice</Link> <ChevronRight size={13} /> <Link href={`/learn/${e.lessonId}`}>{e.lessonTitle}</Link>
            <ChevronRight size={13} /> Exercise {i + 1} of {inTopic.length}
          </div>
          <h1>{e.ex.title}</h1>
          <p className="muted small"><Link href={e.lessonHref}><BookOpen size={13} /> See it in the lesson: {e.partTitle}</Link></p>
        </header>
        <ExerciseBlock {...ex} />
      <nav className="pager" aria-label="Exercises">
        {prev ? (
          <Link href={prev.href} className="pager-card">
            <ArrowLeft size={18} className="pager-arrow" />
            <span className="pager-text"><small>Previous exercise</small><b>{prev.ex.title}</b></span>
          </Link>
        ) : <span />}
        <Link href={next ? next.href : '/practice'} className="pager-card next">
          <span className="pager-text"><small>{next ? 'Next exercise' : `Last exercise in ${e.lessonTitle}`}</small><b>{next ? next.ex.title : 'All practice'}</b></span>
          <ArrowRight size={18} className="pager-arrow" />
        </Link>
      </nav>
      </article>
    </div>
  );
}
