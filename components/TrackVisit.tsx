'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { CornerUpLeft } from 'lucide-react';
import { progress, useProgress } from '@/lib/progress';

/** Remembers the last reference card (separately from the course position) and offers the way back to the lesson. */
export function TrackVisit({ href, title }: { href: string; title: string }) {
  const p = useProgress();
  useEffect(() => progress.visitRef(href, title), [href, title]);
  if (!p.lastLesson) return null;
  return (
    <Link href={p.lastLesson.href} className="back-to-lesson">
      <CornerUpLeft size={15} aria-hidden /> Back to the lesson: <b>{p.lastLesson.title}</b>
    </Link>
  );
}
