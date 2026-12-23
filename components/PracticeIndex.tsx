'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { Check, Hammer } from 'lucide-react';
import { useProgress } from '@/lib/progress';
import type { PracticeTopic, ProjectEntry } from '@/lib/practiceIndex';
import { LessonIcon } from './icons';

const LEVELS = ['easy', 'medium', 'hard'] as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** Practice programs by topic, filterable by difficulty, with the reader's solved state. */
export function PracticeIndex({ topics }: { topics: PracticeTopic[] }) {
  const prog = useProgress();
  const [level, setLevel] = useState<'all' | (typeof LEVELS)[number]>('all');
  const all = topics.flatMap(t => t.items);
  const solved = all.filter(i => prog.solved.includes(i.id)).length;
  return (
    <>
      <div className="px-filter" role="group" aria-label="Difficulty">
        {(['all', ...LEVELS] as const).map(l => (
          <button key={l} className={`chip ${level === l ? 'on' : ''}`} aria-pressed={level === l} onClick={() => setLevel(l)}>
            {l === 'all' ? `All (${all.length})` : `${LABEL[l]} (${all.filter(i => i.level === l).length})`}
          </button>
        ))}
        <span className="muted small" aria-live="polite">{solved} of {all.length} solved</span>
      </div>
      {topics.map(t => {
        const items = t.items.filter(i => level === 'all' || i.level === level);
        return (
          <section key={t.lessonId} className="type-family px-topic" style={{ '--lc': t.color } as CSSProperties}>
            <div className="type-family-head">
              <span className="px-icon"><LessonIcon name={t.icon} size={18} /></span>
              <h2><Link href={`/learn/${t.lessonId}`}>{t.title}</Link></h2>
              <span>{t.items.filter(i => prog.solved.includes(i.id)).length}/{t.items.length} solved</span>
              <p>{t.tagline}</p>
            </div>
            {items.length ? (
              <ul className="px-list">
                {items.map(i => (
                  <li key={i.id}>
                    <Link href={i.href} className="px-item">
                      {prog.solved.includes(i.id) ? <Check size={15} className="px-done" aria-label="solved" /> : <span className="px-dot" aria-hidden />}
                      <span className="px-title">{i.title}</span>
                      <span className={`ex-level ex-level-${i.level}`}>{LABEL[i.level]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="muted small">No {level} programs in this topic.</p>}
          </section>
        );
      })}
    </>
  );
}

/** The guided projects with the reader's solved state. */
export function ProjectIndex({ projects }: { projects: ProjectEntry[] }) {
  const prog = useProgress();
  return (
    <ol className="px-projects">
      {projects.map((p, i) => (
        <li key={p.id}>
          <Link href={p.href} className="card px-project">
            <div className="card-top">
              <span className="card-icon"><Hammer size={20} /></span>
              <span className="card-num">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <b>{p.title}</b>
            <span className="card-desc">{p.summary}</span>
            <span className="card-meta">
              {p.level && <span className={`ex-level ex-level-${p.level}`}>{LABEL[p.level as keyof typeof LABEL] ?? p.level}</span>}
              <span>{p.tests} tests</span>
              {prog.solved.includes(p.id) && <span className="badge good">Solved</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
