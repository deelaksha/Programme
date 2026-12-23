'use client';

import Link from 'next/link';
import { ArrowRight, History, RotateCcw } from 'lucide-react';
import { LESSONS } from '@/lib/lessons';
import { courseStats } from '@/lib/parts';
import { useProgress } from '@/lib/progress';

/** "Continue where you left off" on the home page; hidden until the learner has opened a page. */
export function ContinueCard() {
  const p = useProgress();
  if (!p.last) return null;
  const c = courseStats(p, LESSONS);
  return (
    <section className="continue" aria-label="Continue learning">
      <span className="continue-icon"><History size={20} /></span>
      <div className="continue-text">
        <small>Continue where you left off</small>
        <b>{p.last.title}</b>
        <span>{c.complete ? 'Course complete: ' : ''}{c.pagesDone} of {c.pages} pages complete · {c.examplesRun} of {c.examples} lesson examples run</span>
      </div>
      <Link href={p.last.href} className="btn-primary">{c.complete ? <><RotateCcw size={16} /> Review</> : <>Continue <ArrowRight size={16} /></>}</Link>
    </section>
  );
}
