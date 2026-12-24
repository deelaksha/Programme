'use client';

import Link from 'next/link';
import { ArrowRight, BookMarked, History, RotateCcw } from 'lucide-react';
import { LESSONS } from '@/lib/lessons';
import { courseStats } from '@/lib/parts';
import { useProgress } from '@/lib/progress';

/** "Continue where you left off" on the home page; hidden until the learner has opened a lesson page. */
export function ContinueCard() {
  const p = useProgress();
  if (!p.lastLesson) return null;
  const c = courseStats(p, LESSONS);
  return (
    <section className="continue" aria-label="Continue learning">
      <span className="continue-icon"><History size={20} /></span>
      <div className="continue-text">
        <small>Continue where you left off</small>
        <b>{p.lastLesson.title}</b>
        <span>{c.complete ? 'Course complete: ' : ''}{c.pagesDone} of {c.pages} required pages complete · {c.examplesRun} of {c.examples} required examples run · {c.solved} of {c.exercises} exercises solved{c.optional ? ` · optional labs ${c.optionalDone} of ${c.optional}` : ''}</span>
        {p.lastRef && <span className="continue-ref"><BookMarked size={13} /> Last reference card: <Link href={p.lastRef.href}>{p.lastRef.title}</Link></span>}
      </div>
      <Link href={p.lastLesson.href} className="btn-primary">{c.complete ? <><RotateCcw size={16} /> Review</> : <>Continue <ArrowRight size={16} /></>}</Link>
    </section>
  );
}
