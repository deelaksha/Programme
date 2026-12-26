'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookOpen, Check, ChevronRight, Clock, Code2, FlaskConical, Info, Layers, Lightbulb, ListChecks, MousePointerClick, Play, Table2, Target, TriangleAlert, Trophy, Zap } from 'lucide-react';
import { EXPECTED, EXPECTED_META } from '@/lib/expected';
import { LESSONS, type Block, type Lesson } from '@/lib/lessons';
import { courseStats, exampleNumbers, isPageDone, lessonParts, lessonStats, pageStatus, partHref, partKey, readingMinutes, sectionsOf, type Part } from '@/lib/parts';
import { progress, useProgress } from '@/lib/progress';
import { plainText, slug } from '@/lib/slug';
import { CodeBlock, CodeEditor } from './CodeEditor';
import { ConceptChips } from './ConceptChips';
import { LessonIcon } from './icons';
import { Inline } from './Inline';
import { TypeCard } from './TypeCard';
import { UseCards } from './UseCards';
import { ExerciseBlock, QuizBlock } from './Practice';
import { CodeTrace } from './CodeTrace';
import { ExpandView, FilesView, ToolView } from './BuildViews';
import { Visual } from './Visuals';

const countOf = (blocks: { b: Block }[], t: Block['t']) => blocks.filter(x => x.b.t === t).length;

/* ───────────── lesson overview page: /learn/[id] ───────────── */

export function LessonHub({ lesson }: { lesson: Lesson }) {
  const idx = LESSONS.findIndex(l => l.id === lesson.id);
  const parts = lessonParts(lesson);
  const prog = useProgress();
  const stats = lessonStats(prog, lesson);
  const nExamples = lesson.blocks.filter(b => b.t === 'example').length;
  const nVisuals = lesson.blocks.filter(b => b.t === 'visual').length;
  const firstUnseen = parts.find(p => !p.advanced && !isPageDone(prog, lesson, p)) ?? parts[0];
  const started = parts.some(p => prog.visited.includes(partKey(lesson.id, p.slug)));

  return (
    <div className="lesson-wrap single" style={{ '--lc': lesson.color } as CSSProperties}>
      <article className="lesson">
        <header className="lesson-hero">
          <div className="lesson-hero-icon"><LessonIcon name={lesson.icon} size={34} strokeWidth={1.8} /></div>
          <div className="lesson-hero-text">
            <div className="crumb"><BookOpen size={14} /> {lesson.group} <ChevronRight size={13} /> Lesson {idx + 1} of {LESSONS.length}</div>
            <h1>{lesson.title}</h1>
            <p className="tagline">{lesson.tagline}</p>
            <div className="meta-chips">
              <span><Layers size={15} /> {parts.length} short pages</span>
              <span><Clock size={15} /> {readingMinutes(lesson)} min</span>
              <span><Code2 size={15} /> {nExamples} runnable examples</span>
              {nVisuals > 0 && <span><MousePointerClick size={15} /> {nVisuals} interactive</span>}
            </div>
            <Link href={partHref(lesson.id, firstUnseen.slug)} className="hub-start">
              <Play size={15} fill="currentColor" /> {stats.complete ? 'Review the lesson' : started ? `Continue: ${firstUnseen.title}` : 'Start the lesson'}
            </Link>
            <div className="hub-progress" aria-label={`${stats.done} of ${stats.pages} pages complete`}>
              <div className="progress"><span style={{ width: `${(stats.done / stats.pages) * 100}%` }} /></div>
              <small>{stats.done} of {stats.pages} pages complete{stats.examples ? ` · ${stats.examplesRun} of ${stats.examples} examples run successfully` : ''}{stats.exercises ? ` · ${stats.solved} of ${stats.exercises} exercises solved` : ''}{stats.optional ? ` · optional labs: ${stats.optionalDone} of ${stats.optional}` : ''}</small>
            </div>
          </div>
        </header>

        <ol className="hub-list" aria-label="Pages in this lesson">
          {sectionsOf(lesson).map(sec => (
            <li key={sec.title} className={`hub-sec ${sec.advanced ? 'advanced' : ''}`}>
              <h2 className="hub-sec-title">{sec.title}{sec.advanced && <span className="badge-adv">Advanced · optional</span>}</h2>
              {sec.note && <p className="hub-sec-note"><Inline text={sec.note} /></p>}
              <ol>
                {sec.pages.map(({ p, n }) => {
                  const done = isPageDone(prog, lesson, p);
                  const open = !done && prog.visited.includes(partKey(lesson.id, p.slug));
                  const next = p.slug === firstUnseen.slug && !stats.complete;
                  return (
                    <li key={p.slug}>
                      <Link href={partHref(lesson.id, p.slug)} className={`hub-row ${done ? 'done' : ''} ${next ? 'next' : ''}`}>
                        <span className="hub-n" aria-hidden>{done ? <Check size={14} strokeWidth={3} /> : n}</span>
                        <span className="hub-row-text">
                          <span className="sr-only">Page {n}: </span><b>{p.title}</b>{(done || open) && <span className="sr-only">{done ? ', complete' : ', in progress'}</span>}
                          {preview(p, lesson) && <span className="hub-row-sub">{preview(p, lesson)}</span>}
                        </span>
                        <ActivityTags part={p} />
                        {next && <span className="hub-next">{started ? 'Continue' : 'Start'} <ArrowRight size={14} /></span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>

        <LessonPager lesson={lesson} />
      </article>
    </div>
  );
}

const ACTIVITY = {
  code: { icon: Code2, label: 'Code' },
  lab: { icon: MousePointerClick, label: 'Lab' },
  reference: { icon: Table2, label: 'Reference' },
  reading: { icon: BookOpen, label: 'Reading' },
  summary: { icon: ListChecks, label: 'Recap' },
  exercise: { icon: Target, label: 'Exercise' },
  quiz: { icon: Lightbulb, label: 'Quiz' },
} as const;

/** Every activity on a page (a page can have code, a lab and a table at once). */
function ActivityTags({ part }: { part: Part }) {
  const nEx = part.blocks.filter(x => x.b.t === 'example').length;
  return (
    <span className="hub-tags">
      {part.activities.map(a => {
        const { icon: I, label } = ACTIVITY[a];
        return <span key={a} className={`tag-${a}`}><I size={13} aria-hidden /> {a === 'code' && nEx > 1 ? `${nEx} examples` : label}</span>;
      })}
    </span>
  );
}

/** First sentence of a page's first paragraph, as plain text. */
function preview(p: Part, lesson: Lesson) {
  if (p.kind === 'summary') return `${lesson.keyPoints.length} things to remember from this lesson.`;
  const first = p.blocks.find(x => x.b.t === 'p')?.b;
  if (!first || first.t !== 'p') return '';
  const t = plainText(first.text);
  const m = /^.{20,}?[.!?](?=\s|$)/.exec(t);
  const s = m ? m[0] : t;
  return s.length > 130 ? s.slice(0, 127).replace(/\s+\S*$/, '') + '…' : s;
}

function LessonPager({ lesson }: { lesson: Lesson }) {
  const prog = useProgress();
  const idx = LESSONS.findIndex(l => l.id === lesson.id);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  return (
    <nav className="pager">
      {prev ? (
        <Link href={`/learn/${prev.id}`} className="pager-card">
          <ArrowLeft size={18} className="pager-arrow" />
          <span className="pager-icon" style={{ '--lc': prev.color } as CSSProperties}><LessonIcon name={prev.icon} size={18} /></span>
          <span className="pager-text"><small>Previous lesson</small><b>{prev.title}</b></span>
        </Link>
      ) : <span />}
      {next ? (
        <Link href={`/learn/${next.id}`} className="pager-card next">
          <span className="pager-text"><small>Next lesson</small><b>{next.title}</b></span>
          <span className="pager-icon" style={{ '--lc': next.color } as CSSProperties}><LessonIcon name={next.icon} size={18} /></span>
          <ArrowRight size={18} className="pager-arrow" />
        </Link>
      ) : (
        <CourseEnd prog={prog} />
      )}
    </nav>
  );
}

/** The card after the last page of the last lesson: completion only when every page is complete. */
function CourseEnd({ prog }: { prog: ReturnType<typeof useProgress> }) {
  const c = courseStats(prog, LESSONS);
  if (c.complete) return (
    <div className="pager-card done">
      <span className="pager-text"><small>Course complete</small><b>You completed all {c.pages} required pages of all {c.lessons} lessons</b></span>
      <Trophy size={26} />
    </div>
  );
  return (
    <Link href="/#lessons" className="pager-card next end">
      <span className="pager-text"><small>End of the last lesson · {c.pagesDone} of {c.pages} required pages complete</small><b>See what is left to finish</b></span>
      <ArrowRight size={18} className="pager-arrow" />
    </Link>
  );
}

/* ───────────── one sub-topic page: /learn/[id]/[part] ───────────── */

export function PartView({ lesson, partSlug }: { lesson: Lesson; partSlug: string }) {
  const parts = lessonParts(lesson);
  const pi = parts.findIndex(p => p.slug === partSlug);
  const part = parts[pi];
  const prog = useProgress();
  const li = LESSONS.findIndex(l => l.id === lesson.id);
  const nextLesson = LESSONS[li + 1], prevLesson = LESSONS[li - 1];
  const pageTitle = part.kind === 'intro' ? lesson.title : part.title;

  useEffect(() => {
    progress.visitPage(partKey(lesson.id, partSlug), partHref(lesson.id, partSlug), `${lesson.title} · ${pageTitle}`);
  }, [lesson.id, lesson.title, partSlug, pageTitle]);

  const [readPct, setReadPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setReadPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 100);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [partSlug]);

  // Example numbers run through the whole lesson, so "Example 3" means the same thing on every page.
  const exampleNo = exampleNumbers(lesson);
  const firstExampleOnPage = part.blocks.find(x => x.b.t === 'example')?.idx;

  const prev = parts[pi - 1], next = parts[pi + 1];

  return (
    <div className="lesson-wrap" style={{ '--lc': lesson.color } as CSSProperties}>
      <div className="read-progress" aria-hidden><span style={{ width: `${readPct}%` }} /></div>
      <article className="lesson">
        <header className="part-head">
          <div className="crumb">
            <span className="part-icon"><LessonIcon name={lesson.icon} size={14} /></span>
            <Link href={`/learn/${lesson.id}`}>{lesson.title}</Link>
            <ChevronRight size={13} /> {part.section} <ChevronRight size={13} /> Page {pi + 1} of {parts.length}
            <BookmarkButton href={partHref(lesson.id, part.slug)} title={`${part.kind === 'intro' ? lesson.title : part.title} · ${lesson.title}`} />
          </div>
          <h1>{part.kind === 'intro' ? lesson.title : part.title}</h1>
          {part.kind === 'intro' && <p className="tagline">{lesson.tagline}</p>}
          <div className="part-steps" aria-label="pages in this lesson">
            {parts.map((p, i) => (
              <Link key={p.slug} href={partHref(lesson.id, p.slug)} title={p.title}
                className={`${i === pi ? 'on' : ''} ${isPageDone(prog, lesson, p) ? 'seen' : ''}`} aria-label={`Page ${i + 1}: ${p.title}${isPageDone(prog, lesson, p) ? ' (complete)' : ''}`} aria-current={i === pi ? 'page' : undefined} />
            ))}
          </div>
        </header>

        {part.advanced && <AdvancedNote lesson={lesson} parts={parts} pi={pi} />}

        {part.kind === 'summary' ? (
          <section className="keypoints">
            <div className="keypoints-title"><ListChecks size={18} /> Key points to remember</div>
            <ol>{lesson.keyPoints.map((k, i) => <li key={i}><Inline text={k} /></li>)}</ol>
          </section>
        ) : segments(part.blocks).map(seg => seg.length > 1 ? (
          <ExerciseStepper key={`${lesson.id}-ex-${seg[0].idx}`} items={seg} prog={prog}
            render={({ b, idx }) => <BlockView key={`${lesson.id}-${idx}`} b={b} id={`${lesson.id}-${idx}`} lessonId={lesson.id} n={0} showHint={false} />} />
        ) : seg.map(({ b, idx }) => (
          <BlockView key={`${lesson.id}-${idx}`} b={b} id={b.t === 'example' ? b.id : `${lesson.id}-${idx}`} lessonId={lesson.id}
            n={b.t === 'example' ? exampleNo.get(b.id) ?? 0 : 0} showHint={idx === firstExampleOnPage} />
        )))}

        <PageComplete lesson={lesson} part={part} prog={prog} />

        <nav className="pager">
          {prev ? (
            <Link href={partHref(lesson.id, prev.slug)} className="pager-card">
              <ArrowLeft size={18} className="pager-arrow" />
              <span className="pager-text"><small>Previous</small><b>{prev.title}</b></span>
            </Link>
          ) : prevLesson ? (
            <Link href={`/learn/${prevLesson.id}`} className="pager-card">
              <ArrowLeft size={18} className="pager-arrow" />
              <span className="pager-icon" style={{ '--lc': prevLesson.color } as CSSProperties}><LessonIcon name={prevLesson.icon} size={18} /></span>
              <span className="pager-text"><small>Previous lesson</small><b>{prevLesson.title}</b></span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={partHref(lesson.id, next.slug)} className="pager-card next">
              <span className="pager-text"><small>Next · {pi + 2} of {parts.length}</small><b>{next.title}</b></span>
              <ArrowRight size={18} className="pager-arrow" />
            </Link>
          ) : nextLesson ? (
            <Link href={`/learn/${nextLesson.id}`} className="pager-card next">
              <span className="pager-text"><small>Lesson finished · next lesson</small><b>{nextLesson.title}</b></span>
              <span className="pager-icon" style={{ '--lc': nextLesson.color } as CSSProperties}><LessonIcon name={nextLesson.icon} size={18} /></span>
              <ArrowRight size={18} className="pager-arrow" />
            </Link>
          ) : (
            <CourseEnd prog={prog} />
          )}
        </nav>
      </article>

      <nav className="toc" aria-label="Pages in this lesson">
        <div className="toc-title">In this lesson</div>
        {sectionsOf(lesson).map(sec => (
          <div key={sec.title} className="toc-sec">
            <div className="toc-sec-title">{sec.title}{sec.advanced && <span className="badge-adv">Advanced</span>}</div>
            {sec.pages.map(({ p, n }) => (
              <Link key={p.slug} href={partHref(lesson.id, p.slug)} className={n - 1 === pi ? 'on' : ''} aria-current={n - 1 === pi ? 'page' : undefined}>
                <span className="toc-n">{isPageDone(prog, lesson, p) ? <Check size={11} strokeWidth={3} aria-label="complete" /> : n}</span>{p.title}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}

type PageBlock = { b: Block; idx: number };
/** Splits a page into runs: consecutive exercises form one run (shown one at a time); every other block is its own run. */
function segments(blocks: PageBlock[]): PageBlock[][] {
  const out: PageBlock[][] = [];
  for (const x of blocks) {
    const last = out[out.length - 1];
    if (x.b.t === 'exercise' && last?.[0].b.t === 'exercise') last.push(x); else out.push([x]);
  }
  return out;
}

/** Several exercises on one page: one editor at a time, with the list of exercises and which are solved. */
function ExerciseStepper({ items, prog, render }: { items: PageBlock[]; prog: ReturnType<typeof useProgress>; render: (x: PageBlock) => ReactNode }) {
  const ids = items.map(x => (x.b as Extract<Block, { t: 'exercise' }>).id);
  const [i, setI] = useState(0);
  const ex = items[i].b as Extract<Block, { t: 'exercise' }>;
  const go = (n: number) => { setI(n); document.getElementById('exercise-stepper')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  return (
    <section className="ex-stepper" id="exercise-stepper" aria-label="Exercises">
      <div className="ex-stepper-bar" role="tablist" aria-label={`${items.length} exercises`}>
        {items.map((x, k) => {
          const id = ids[k], solved = prog.solved.includes(id), tried = prog.attempted.includes(id);
          const t = x.b as Extract<Block, { t: 'exercise' }>;
          return (
            <button key={id} role="tab" aria-selected={k === i} className={`ex-stepper-tab ${k === i ? 'on' : ''} ${solved ? 'solved' : tried ? 'tried' : ''}`} onClick={() => go(k)}
              title={`${t.title}${solved ? ' (solved)' : tried ? ' (attempted)' : ''}`}>
              {solved ? <Check size={13} strokeWidth={3} aria-label="solved" /> : k + 1}<span className="ex-stepper-lvl">{t.level ?? ''}</span>
            </button>
          );
        })}
        <span className="ex-stepper-count">Exercise {i + 1} of {items.length} · {ids.filter(id => prog.solved.includes(id)).length} solved</span>
      </div>
      <div key={ex.id}>{render(items[i])}</div>
      <div className="ex-stepper-nav">
        <button className="ghost" disabled={i === 0} onClick={() => go(i - 1)}><ArrowLeft size={14} /> Previous exercise</button>
        {i < items.length - 1 && <button className="ghost" onClick={() => go(i + 1)}>Next exercise <ArrowRight size={14} /></button>}
      </div>
    </section>
  );
}

/** Advanced pages: say they are optional, what they build on, and where the main path continues. */
function AdvancedNote({ lesson, parts, pi }: { lesson: Lesson; parts: Part[]; pi: number }) {
  const sec = sectionsOf(lesson).find(s => s.title === parts[pi].section);
  const resume = parts.slice(pi + 1).find(p => !p.advanced);
  return (
    <aside className="note info adv-note">
      <span className="note-icon"><Info size={18} strokeWidth={2.2} /></span>
      <div>
        <div className="note-title">Advanced, optional page</div>
        <p>{sec?.note ? <Inline text={sec.note} /> : 'You can skip this page and return to it later.'}{' '}
          {resume && <>The main path continues at <Link href={partHref(lesson.id, resume.slug)}>{resume.title}</Link>.</>}</p>
      </div>
    </aside>
  );
}

/** Bookmarks this page; the list is on the progress page. */
function BookmarkButton({ href, title }: { href: string; title: string }) {
  const prog = useProgress();
  const on = prog.bookmarks.some(b => b.href === href);
  return (
    <button className={`bookmark-btn ${on ? 'on' : ''}`} onClick={() => progress.toggleBookmark(href, title)} aria-pressed={on} title={on ? 'Remove the bookmark' : 'Bookmark this page'}>
      <Bookmark size={14} fill={on ? 'currentColor' : 'none'} /> <span className="lbl">{on ? 'Bookmarked' : 'Bookmark'}</span>
    </button>
  );
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Completion control at the end of every page. Opening a page never completes it; what does depends on the page's activities. */
function PageComplete({ lesson, part, prog }: { lesson: Lesson; part: Part; prog: ReturnType<typeof useProgress> }) {
  const key = partKey(lesson.id, part.slug);
  const s = pageStatus(prog, lesson, part);
  const counts = [
    s.exercises ? `${s.solved} of ${plural(s.exercises, 'exercise')} solved.` : '',
    s.quizzes ? `${s.passed} of ${plural(s.quizzes, 'assessment')} passed with every answer correct.` : '',
    s.examples ? `${s.ran} of ${plural(s.examples, 'example')} ran as intended${s.kind === 'practice' ? ' (optional here)' : ''}.` : '',
  ].filter(Boolean).join(' ');
  const why = s.optedOut ? 'You marked this page not complete; it stays that way until you change it.'
    : s.done ? (s.met ? (s.kind === 'practice' ? 'Completed: every exercise on it passes its tests.' : 'Completed automatically: you ran every example on it.') : 'You marked this page complete.')
    : s.kind === 'practice' ? 'Solve every exercise (all tests passing) to complete this page. Viewing or running a solution does not count.'
    : s.kind === 'examples' ? 'Running every example completes the page, or mark it complete yourself.' : 'Mark it complete when you have read it.';
  const canToggle = s.kind !== 'practice' || s.optedOut || s.done;
  return (
    <div className={`page-complete ${s.done ? 'done' : ''}`}>
      <span className="pc-icon">{s.done ? <Check size={18} strokeWidth={3} /> : <ListChecks size={18} />}</span>
      <div className="pc-text" aria-live="polite">
        <b>{s.done ? 'Page complete' : s.kind === 'practice' ? 'Practice on this page' : 'Finished this page?'}</b>
        <small>{counts} {why}</small>
      </div>
      {canToggle && <button className={s.done ? 'pc-btn undo' : 'pc-btn'} onClick={() => progress.setComplete(key, !s.done)} aria-pressed={s.done}>
        {s.done ? 'Mark as not complete' : s.optedOut && s.kind === 'practice' ? 'Count it again' : 'Mark as complete'}
      </button>}
    </div>
  );
}

/* ───────────── content blocks ───────────── */

const NOTE_ICON = { info: Info, tip: Lightbulb, warn: TriangleAlert };

export function BlockView({ b, id, lessonId, n, showHint }: { b: Block; id: string; lessonId: string; n: number; showHint: boolean }) {
  switch (b.t) {
    case 'p': return <p className="para"><Inline text={b.text} /></p>;
    case 'h': return <h2 className="sec">{b.text}</h2>;
    case 'sub': return <h3 className="sub" id={slug(b.text)}><a href={`#${slug(b.text)}`}>{b.text}</a></h3>;
    case 'list': return (
      <ul className="points">
        {b.items.map((it, i) => <li key={i}><span className="pt"><ChevronRight size={14} strokeWidth={3} /></span><span><Inline text={it} /></span></li>)}
      </ul>
    );
    case 'note': {
      const I = NOTE_ICON[b.tone];
      return (
        <aside className={`note ${b.tone}`}>
          <span className="note-icon"><I size={18} strokeWidth={2.2} /></span>
          <div>
            <div className="note-title">{b.title}</div>
            <p><Inline text={b.text} /></p>
          </div>
        </aside>
      );
    }
    case 'table': return (
      <div className="table-wrap" tabIndex={0} role="region" aria-label={`Table: ${b.head.map(h => h.replace(/[`*[\]]/g, '')).join(', ')}`.slice(0, 120)}>
        <table>
          <thead><tr>{b.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.head[j]}><span><Inline text={c} /></span></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case 'code': return <CodeBlock code={b.code} caption={b.caption} />;
    case 'visual': {
      // Counts as explored only on real interaction: a changed value, a button press, or arrow keys.
      const key = `${lessonId}:${b.name}${b.preset ? `:${b.preset}` : ''}`;
      const used = () => progress.visualUsed(key);
      return (
        <div className="visual-wrap" onChangeCapture={used} onClickCapture={e => (e.target as HTMLElement).closest('button, [role="button"], input, select') && used()}
          onKeyDownCapture={e => e.key.startsWith('Arrow') && used()}>
          <Visual name={b.name} preset={b.preset} />
        </div>
      );
    }
    case 'uses': return <UseCards items={b.items} />;
    case 'trace': {
      const used = () => progress.visualUsed(`${lessonId}:trace:${b.id}`);
      return (
        <div className="visual-wrap" id={`trace-${slug(b.id)}`} onClickCapture={e => (e.target as HTMLElement).closest('button, input, select') && used()} onKeyDownCapture={e => e.key.startsWith('Arrow') && used()}>
          <CodeTrace id={b.id} title={b.title} code={b.code} stdin={b.stdin} args={b.args} explain={b.explain} />
        </div>
      );
    }
    case 'expand': return <div className="visual-wrap" onClickCapture={() => progress.visualUsed(`${lessonId}:expand:${b.id}`)}><ExpandView id={b.id} title={b.title} code={b.code} explain={b.explain} /></div>;
    case 'tool': return <div className="visual-wrap" onClickCapture={() => progress.visualUsed(`${lessonId}:tool:${b.id}`)}><ToolView id={b.id} title={b.title} code={b.code} explain={b.explain} /></div>;
    case 'files': return <div className="visual-wrap" onClickCapture={() => progress.visualUsed(`${lessonId}:files:${b.id}`)}><FilesView id={b.id} title={b.title} files={b.files} explain={b.explain} /></div>;
    case 'exercise': { const { t: _t, ...ex } = b; return <ExerciseBlock {...ex} />; }
    case 'quiz': return <QuizBlock id={b.id} title={b.title} questions={b.questions} />;
    case 'typecard': { const { t: _t, ...card } = b; return <TypeCard {...card} />; }
    case 'example': return (
      <section className={`example ${b.edge ? 'edge' : ''}`} id={`ex-${slug(b.id)}`}>
        <div className="example-head">
          <span className="example-badge">{b.edge ? <Zap size={18} /> : <FlaskConical size={18} />}</span>
          <div>
            <span className="example-n">{b.edge ? 'Edge case · predict the output, then run' : `Example ${n} · editable`}</span>
            <h3>{b.title}</h3>
            <p><Inline text={b.explain} /></p>
          </div>
        </div>
        <CodeEditor id={id} lessonId={lessonId} initialCode={b.code} initialStdin={b.stdin} initialArgs={b.args} expected={EXPECTED[id]} outcome={EXPECTED_META[id]} showHint={showHint} />
        <ConceptChips code={b.code} />
        {b.tryThis && (
          <div className="try">
            <div className="try-title"><Target size={16} /> Try this yourself</div>
            <ol>{b.tryThis.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ol>
          </div>
        )}
      </section>
    );
  }
}

