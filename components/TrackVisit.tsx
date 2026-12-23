'use client';

import { useEffect } from 'react';
import { progress } from '@/lib/progress';

/** Remembers a non-lesson page (reference cards) as the learner's last position. */
export function TrackVisit({ href, title }: { href: string; title: string }) {
  useEffect(() => progress.visitOther(href, title), [href, title]);
  return null;
}
