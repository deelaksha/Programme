'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ChartNoAxesColumn, RotateCcw } from 'lucide-react';
import { LESSONS, type Lesson } from '@/lib/lessons';
import { courseStats, isPageDone, lessonParts, lessonStats, pageQuizzes, partHref, partKey } from '@/lib/parts';
import { exerciseHref } from '@/lib/practiceIndex';
import { progress, useProgress } from '@/lib/progress';
import { plainText } from '@/lib/slug';
import { LessonIcon } from './icons';

/** The ids a lesson's progress is recorded under. */
function idsOf(l: Lesson) {
  return {
    examples: l.blocks.flatMap(b => (b.t === 'example' ? [b.id] : [])),
    exercises: l.blocks.flatMap(b => (b.t === 'exercise' ? [b.id] : [])),
    quizzes: l.blocks.flatMap(b => (b.t === 'quiz' ? [b.id] : [])),
  };
}

const quizHref = (l: Lesson, quiz: string) => {
  const p = lessonParts(l).find(p => p.blocks.some(x => x.b.t === 'quiz' && x.b.id === quiz));
  return `${p ? partHref(l.id, p.slug) : `/learn/${l.id}`}#quiz-${quiz.replace(/[^a-z0-9]+/gi, '-')}`;
};

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** /progress: everything recorded in this browser, what to review, and resets. Nothing leaves the browser. */
export function ProgressDashboard() {
  const prog = useProgress();
  const c = courseStats(prog, LESSONS);
  const quizzes = LESSONS.flatMap(l => idsOf(l).quizzes);

  // Review lists, in course order.
  const unsolved = LESSONS.flatMap(l => l.blocks.flatMap(b => (b.t === 'exercise' && prog.attempted.includes(b.id) && !prog.solved.includes(b.id) ? [{ l, id: b.id, title: b.title }] : [])));
  const missedQs = LESSONS.flatMap(l => l.blocks.flatMap(b => (b.t === 'quiz' && prog.missed[b.id]?.length
    ? prog.missed[b.id].filter(qi => b.questions[qi]).map(qi => ({ l, quiz: b.id, qi, text: b.questions[qi].q })) : [])));
  const projects = LESSONS.flatMap(l => l.blocks.flatMap(b => (b.t === 'exercise' && b.milestones ? [{ l, id: b.id, title: b.title, milestones: b.milestones }] : [])));
  const projectsDone = projects.filter(x => prog.solved.includes(x.id));
  const projectsOpen = projects.filter(x => !prog.solved.includes(x.id) && (prog.milestones[x.id]?.length || prog.attempted.includes(x.id)));
  const quizzesLeft = LESSONS.flatMap(l => lessonParts(l).flatMap(p => (prog.visited.includes(partKey(l.id, p.slug)) ? pageQuizzes(p).filter(q => !prog.quizzes.includes(q)).map(q => ({ l, p, q })) : [])));
  const marked = LESSONS.flatMap(l => lessonParts(l).flatMap(p => (prog.incomplete.includes(partKey(l.id, p.slug)) ? [{ l, p }] : [])));
  const openPages = LESSONS.flatMap(l => lessonParts(l).flatMap(p => (!p.advanced && prog.visited.includes(partKey(l.id, p.slug)) && !isPageDone(prog, l, p) && !prog.incomplete.includes(partKey(l.id, p.slug)) ? [{ l, p }] : [])));

  // Two questions, so keeping the code you wrote is an explicit choice.
  const resetLesson = (l: Lesson) => {
    if (!window.confirm(`Forget all progress in "${l.title}"? Pages, examples, exercises, project milestones and assessments of this lesson go back to not done.`)) return;
    const ids = idsOf(l);
    progress.resetLesson(l.id, ids);
    if (window.confirm(`Also delete the code you wrote in this lesson's editors?\n\nOK: delete it.  Cancel: keep it.`)) progress.forgetCode([...ids.exercises, ...ids.examples]);
  };
  const resetAll = () => {
    if (!window.confirm('Forget all progress in every lesson, including project milestones, bookmarks and the review lists? This cannot be undone.')) return;
    progress.reset();
    if (window.confirm('Also delete all the code you wrote in the editors?\n\nOK: delete it.  Cancel: keep it.')) progress.forgetCode();
  };

  return (
    <div className="types-page progress-page">
      <header className="types-hero">
        <span className="types-hero-icon"><ChartNoAxesColumn size={30} /></span>
        <div>
          <h1>Your progress</h1>
          <p>Recorded in this browser only: nothing is sent anywhere and there is no account. Clearing the browser&apos;s site data also clears it.</p>
        </div>
      </header>

      <section className="pd-continue">
        {prog.lastLesson
          ? <Link className="btn" href={prog.lastLesson.href}>Continue learning: {prog.lastLesson.title}</Link>
          : <Link className="btn" href={`/learn/${LESSONS[0].id}`}>Start learning</Link>}
        <span className="pd-overall"><b>{pct(c.pagesDone, c.pages)}%</b> of the required course complete
          <span className="progress" aria-hidden><span style={{ width: `${pct(c.pagesDone, c.pages)}%` }} /></span></span>
      </section>

      <section className="pd-totals" aria-label="Totals">
        {[
          ['Required pages', c.pagesDone, c.pages],
          ['Exercises solved', c.solved, c.exercises],
          ['Assessments passed', quizzes.filter(q => prog.quizzes.includes(q)).length, quizzes.length],
          ['Projects completed', projectsDone.length, projects.length],
        ].map(([label, a, b]) => (
          <div key={label as string} className="pd-total">
            <b>{a} <small>of {b}</small></b>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <h2>To review</h2>
      <div className="pd-review">
        <ReviewList title="Unfinished exercises" empty="None: every exercise you tried is solved."
          items={unsolved.map(u => ({ key: u.id, href: exerciseHref(u.l.id, u.id), label: u.title, where: u.l.title + (prog.assisted.includes(u.id) ? ' · checked with the solution' : '') }))} />
        <ReviewList title="Quiz questions you answered wrongly" empty="None."
          items={missedQs.map(x => ({ key: `${x.quiz}:${x.qi}`, href: quizHref(x.l, x.quiz), label: `Q${x.qi + 1}: ${plainText(x.text).slice(0, 90)}`, where: x.l.title }))} />
        <ReviewList title="Assessments not yet passed on pages you opened" empty="None."
          items={quizzesLeft.map(x => ({ key: x.q, href: `${partHref(x.l.id, x.p.slug)}#quiz-${x.q.replace(/[^a-z0-9]+/gi, '-')}`, label: x.p.title, where: x.l.title }))} />
        <ReviewList title="Projects in progress: remaining milestones" empty="None started."
          items={projectsOpen.map(x => {
            const got = prog.milestones[x.id] ?? [];
            const left = x.milestones.map((m, i) => (got.includes(i) ? null : m.title)).filter(Boolean);
            return { key: x.id, href: exerciseHref(x.l.id, x.id), label: `${x.title} (${got.length} of ${x.milestones.length})`, where: left.length ? `next: ${left[0]}` : 'all milestones reached; solve the final check' };
          })} />
        <ReviewList title="Completed projects" empty="None yet."
          items={projectsDone.map(x => ({ key: x.id, href: exerciseHref(x.l.id, x.id), label: x.title, where: x.l.title }))} />
        <ReviewList title="Pages you marked as not complete" empty="None."
          items={marked.map(x => ({ key: partKey(x.l.id, x.p.slug), href: partHref(x.l.id, x.p.slug), label: x.p.title, where: x.l.title }))} />
        <ReviewList title="Pages opened but not complete yet" empty="None."
          items={openPages.map(x => ({ key: partKey(x.l.id, x.p.slug), href: partHref(x.l.id, x.p.slug), label: x.p.kind === 'intro' ? 'Introduction' : x.p.title, where: x.l.title }))} />
        <ReviewList title="Bookmarks" empty="None: use Bookmark at the top of any lesson page."
          items={prog.bookmarks.map(b => ({ key: b.href, href: b.href, label: b.title, where: '' }))} />
        <ReviewList title="Recently visited" empty="None yet."
          items={prog.recent.map(r => ({ key: r.href, href: r.href, label: r.title, where: '' }))} />
      </div>

      <h2>By lesson</h2>
      <div className="table-wrap">
        <table className="pd-table">
          <thead><tr><th>Lesson</th><th>Pages</th><th>Exercises</th><th>Examples</th><th><span className="sr-only">Reset</span></th></tr></thead>
          <tbody>
            {LESSONS.map(l => {
              const s = lessonStats(prog, l);
              const any = s.done || s.solved || s.examplesRun || prog.visited.some(k => k.startsWith(`${l.id}/`));
              return (
                <tr key={l.id} className={s.complete ? 'done' : ''} style={{ '--lc': l.color } as CSSProperties}>
                  <td data-label="Lesson"><Link href={`/learn/${l.id}`}><LessonIcon name={l.icon} size={14} /> {l.title}</Link></td>
                  <td data-label="Pages">{s.done}/{s.pages}{s.complete && ' ✓'}</td>
                  <td data-label="Exercises">{s.exercises ? `${s.solved}/${s.exercises}` : '–'}</td>
                  <td data-label="Examples">{s.examples ? `${s.examplesRun}/${s.examples}` : '–'}</td>
                  <td data-label="Reset">{any ? <button className="ghost small" onClick={() => resetLesson(l)} aria-label={`Reset progress in ${l.title}`}><RotateCcw size={13} /> Reset</button> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p><button className="ghost danger" onClick={resetAll}><RotateCcw size={14} /> Reset all progress</button></p>
    </div>
  );
}

function ReviewList({ title, empty, items }: { title: string; empty: string; items: { key: string; href: string; label: string; where: string }[] }) {
  return (
    <section className="pd-list">
      <h3>{title} <small className="muted">({items.length})</small></h3>
      {items.length ? (
        <ul>{items.slice(0, 30).map(i => <li key={i.key}><Link href={i.href}>{i.label}</Link> <small className="muted">{i.where}</small></li>)}</ul>
      ) : <p className="muted small">{empty}</p>}
    </section>
  );
}
