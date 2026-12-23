'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock, Code2, FlaskConical, Info, Layers, Lightbulb, ListChecks, MousePointerClick, Play, Target, TriangleAlert, Trophy, Zap } from 'lucide-react';
import { EXPECTED } from '@/lib/expected';
import { LESSONS, type Block, type Lesson } from '@/lib/lessons';
import { courseStats, isPageDone, lessonParts, lessonStats, pageExamples, partHref, partKey, readingMinutes } from '@/lib/parts';
import { progress, useProgress } from '@/lib/progress';
import { plainText, slug } from '@/lib/slug';
import { CodeBlock, CodeEditor } from './CodeEditor';
import { ConceptChips } from './ConceptChips';
import { LessonIcon } from './icons';
import { Inline } from './Inline';
import { TypeCard } from './TypeCard';
import { UseCards } from './UseCards';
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
  const firstUnseen = parts.find(p => !isPageDone(prog, lesson, p)) ?? parts[0];
  const started = parts.some(p => prog.visited.includes(partKey(lesson.id, p.slug)));

  useEffect(() => progress.visitOther(`/learn/${lesson.id}`, lesson.title), [lesson.id, lesson.title]);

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
              <small>{stats.done} of {stats.pages} pages complete · {stats.examplesRun} of {stats.examples} examples run successfully</small>
            </div>
          </div>
        </header>

        {hubGroups(parts).map(g => (
          <section key={g.title} className="type-family hub-group">
            <div className="type-family-head">
              <h2>{g.title}</h2>
              <span>{g.items.length}</span>
              <p>{g.blurb}</p>
            </div>
            <div className="type-grid">
              {g.items.map(({ p, n }) => {
                const done = isPageDone(prog, lesson, p);
                const ex = countOf(p.blocks, 'example'), viz = countOf(p.blocks, 'visual');
                return (
                  <Link key={p.slug} href={partHref(lesson.id, p.slug)} className={`type-tile hub-tile ${done ? 'seen' : ''}`}>
                    <span className="hub-tile-top">
                      <span className="hub-n">{done ? <Check size={14} strokeWidth={3} /> : n}</span>
                      <span className="hub-tags">
                        {ex > 0 && <span><Code2 size={13} /> {ex}</span>}
                        {viz > 0 && <span><MousePointerClick size={13} /> interactive</span>}
                        {p.kind === 'summary' && <span><ListChecks size={13} /> recap</span>}
                      </span>
                    </span>
                    <b className="hub-tile-name">{p.title}</b>
                    {preview(p, lesson) && <span className="cat-summary">{preview(p, lesson)}</span>}
                    <span className="tt-go">{done ? 'Completed · read again' : prog.visited.includes(partKey(lesson.id, p.slug)) ? 'In progress' : 'Open'} <ArrowRight size={14} /></span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        <LessonPager lesson={lesson} />
      </article>
    </div>
  );
}

type Part = ReturnType<typeof lessonParts>[number];

/** The lesson's pages, clubbed by group (lessonParts already puts them in this order). */
function hubGroups(parts: Part[]) {
  const items = parts.map((p, i) => ({ p, n: i + 1 }));
  return [
    { group: 'idea', title: 'Understand it', blurb: 'The ideas, from the basics to what happens inside the machine.' },
    { group: 'practice', title: 'Practise it', blurb: 'Each type and technique with runnable examples you can edit.' },
    { group: 'wrap', title: 'Wrap up', blurb: 'Where this is used in real programs, and a recap.' },
  ].map(g => ({ ...g, items: items.filter(x => x.p.group === g.group) })).filter(g => g.items.length > 0);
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
      <span className="pager-text"><small>Course complete</small><b>You completed all {c.pages} pages of all {c.lessons} lessons</b></span>
      <Trophy size={26} />
    </div>
  );
  return (
    <Link href="/#lessons" className="pager-card next end">
      <span className="pager-text"><small>End of the last lesson · {c.pagesDone} of {c.pages} pages complete</small><b>See what is left to finish</b></span>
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
  const exampleNo = new Map<number, number>();
  lesson.blocks.forEach((b, i) => { if (b.t === 'example') exampleNo.set(i, exampleNo.size + 1); });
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
            <ChevronRight size={13} /> Page {pi + 1} of {parts.length}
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

        {part.kind === 'summary' ? (
          <section className="keypoints">
            <div className="keypoints-title"><ListChecks size={18} /> Key points to remember</div>
            <ol>{lesson.keyPoints.map((k, i) => <li key={i}><Inline text={k} /></li>)}</ol>
          </section>
        ) : part.blocks.map(({ b, idx }) => (
          <BlockView key={`${lesson.id}-${idx}`} b={b} id={`${lesson.id}-${idx}`} lessonId={lesson.id}
            n={exampleNo.get(idx) ?? 0} showHint={idx === firstExampleOnPage} />
        ))}

        <PageComplete lessonId={lesson.id} slug={part.slug} examples={pageExamples(lesson, part)} prog={prog} done={isPageDone(prog, lesson, part)} />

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

      <aside className="toc">
        <div className="toc-title">In this lesson</div>
        {parts.map((p, i) => (
          <Link key={p.slug} href={partHref(lesson.id, p.slug)} className={i === pi ? 'on' : ''} aria-current={i === pi ? 'page' : undefined}>
            <span className="toc-n">{isPageDone(prog, lesson, p) ? <Check size={11} strokeWidth={3} aria-label="complete" /> : i + 1}</span>{p.title}
          </Link>
        ))}
      </aside>
    </div>
  );
}

/** Completion control at the end of every page. Opening a page never completes it. */
function PageComplete({ lessonId, slug: partSlug, examples, prog, done }: { lessonId: string; slug: string; examples: string[]; prog: ReturnType<typeof useProgress>; done: boolean }) {
  const key = partKey(lessonId, partSlug);
  const marked = prog.completed.includes(key);
  const ran = examples.filter(id => prog.examples.includes(id)).length;
  const byExamples = done && !marked;
  return (
    <div className={`page-complete ${done ? 'done' : ''}`}>
      <span className="pc-icon">{done ? <Check size={18} strokeWidth={3} /> : <ListChecks size={18} />}</span>
      <div className="pc-text">
        <b>{done ? 'Page complete' : 'Finished this page?'}</b>
        <small>
          {byExamples ? (examples.length === 1 ? 'You ran the example on this page successfully.' : `You ran all ${examples.length} examples on this page successfully.`)
            : examples.length ? `${ran} of ${examples.length} example${examples.length === 1 ? '' : 's'} on this page run successfully. Running them all completes the page, or mark it yourself.`
            : 'This page has no examples to run: mark it complete when you have read it.'}
        </small>
      </div>
      {!byExamples && (
        <button className={marked ? 'pc-btn undo' : 'pc-btn'} onClick={() => progress.setComplete(key, !marked)} aria-pressed={marked}>
          {marked ? 'Mark as not complete' : 'Mark as complete'}
        </button>
      )}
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
      <div className="table-wrap">
        <table>
          <thead><tr>{b.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.head[j]}><span><Inline text={c} /></span></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case 'code': return <CodeBlock code={b.code} caption={b.caption} />;
    case 'visual': return <Visual name={b.name} preset={b.preset} />;
    case 'uses': return <UseCards items={b.items} />;
    case 'typecard': { const { t: _t, ...card } = b; return <TypeCard {...card} />; }
    case 'example': return (
      <section className={`example ${b.edge ? 'edge' : ''}`}>
        <div className="example-head">
          <span className="example-badge">{b.edge ? <Zap size={18} /> : <FlaskConical size={18} />}</span>
          <div>
            <span className="example-n">{b.edge ? 'Edge case · predict the output, then run' : `Example ${n} · editable`}</span>
            <h3>{b.title}</h3>
            <p><Inline text={b.explain} /></p>
          </div>
        </div>
        <CodeEditor id={id} lessonId={lessonId} initialCode={b.code} initialStdin={b.stdin} initialArgs={b.args} expected={EXPECTED[id]} showHint={showHint} />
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

