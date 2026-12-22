'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ListChecks, ChevronRight, Clock, Code2, FlaskConical, Info, Lightbulb, MousePointerClick, Target, TriangleAlert, Trophy } from 'lucide-react';
import { EXPECTED } from '@/lib/expected';
import { LESSONS, type Block, type Lesson } from '@/lib/lessons';
import { CodeBlock, CodeEditor } from './CodeEditor';
import { LessonIcon } from './icons';
import { Inline } from './Inline';
import { UseCards } from './UseCards';
import { Visual } from './Visuals';

import { slug } from '@/lib/slug';

export function LessonView({ lesson }: { lesson: Lesson }) {
  const idx = LESSONS.findIndex(l => l.id === lesson.id);
  const prev = LESSONS[idx - 1];
  const next = LESSONS[idx + 1];
  const headings = lesson.blocks.filter((b): b is Extract<Block, { t: 'h' }> => b.t === 'h').map(b => b.text);
  const nExamples = lesson.blocks.filter(b => b.t === 'example').length;
  const nVisuals = lesson.blocks.filter(b => b.t === 'visual').length;
  const [activeH, setActiveH] = useState<string | null>(null);

  useEffect(() => {
    const done = new Set(JSON.parse(localStorage.getItem('clearn:visited') ?? '[]') as string[]);
    done.add(lesson.id);
    localStorage.setItem('clearn:visited', JSON.stringify([...done]));
    window.dispatchEvent(new Event('clearn:visited'));
  }, [lesson.id]);

  useEffect(() => {
    const els = headings.map(h => document.getElementById(slug(h))).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActiveH(vis[0].target.id);
    }, { rootMargin: '0px 0px -70% 0px' });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
  }, [lesson.id]);

  let exampleNo = 0, sectionNo = 0;
  const accent = { '--lc': lesson.color } as CSSProperties;

  return (
    <div className="lesson-wrap" style={accent}>
      <div className="read-progress" aria-hidden><span style={{ width: `${readPct}%` }} /></div>
      <article className="lesson">
        <header className="lesson-hero">
          <div className="lesson-hero-icon"><LessonIcon name={lesson.icon} size={34} strokeWidth={1.8} /></div>
          <div className="lesson-hero-text">
            <div className="crumb"><BookOpen size={14} /> {lesson.group} <ChevronRight size={13} /> Lesson {idx + 1} of {LESSONS.length}</div>
            <h1>{lesson.title}</h1>
            <p className="tagline">{lesson.tagline}</p>
            <div className="meta-chips">
              <span><Clock size={15} /> {lesson.minutes} min read</span>
              <span><Code2 size={15} /> {nExamples} runnable example{nExamples === 1 ? '' : 's'}</span>
              {nVisuals > 0 && <span><MousePointerClick size={15} /> {nVisuals} interactive visual{nVisuals === 1 ? '' : 's'}</span>}
            </div>
          </div>
        </header>

        {lesson.blocks.map((b, i) => {
          if (b.t === 'example') exampleNo++;
          if (b.t === 'h') sectionNo++;
          return <BlockView key={`${lesson.id}-${i}`} b={b} id={`${lesson.id}-${i}`} lessonId={lesson.id} n={b.t === 'h' ? sectionNo : exampleNo} />;
        })}

        <section className="keypoints">
          <div className="keypoints-title"><ListChecks size={18} /> Key points to remember</div>
          <ol>{lesson.keyPoints.map((k, i) => <li key={i}><Inline text={k} /></li>)}</ol>
        </section>

        <nav className="pager">
          {prev ? (
            <Link href={`/learn/${prev.id}`} className="pager-card">
              <ArrowLeft size={18} className="pager-arrow" />
              <span className="pager-icon" style={{ '--lc': prev.color } as CSSProperties}><LessonIcon name={prev.icon} size={18} /></span>
              <span className="pager-text"><small>Previous</small><b>{prev.title}</b></span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/learn/${next.id}`} className="pager-card next">
              <span className="pager-text"><small>Up next</small><b>{next.title}</b></span>
              <span className="pager-icon" style={{ '--lc': next.color } as CSSProperties}><LessonIcon name={next.icon} size={18} /></span>
              <ArrowRight size={18} className="pager-arrow" />
            </Link>
          ) : (
            <div className="pager-card done">
              <span className="pager-text"><small>Course complete</small><b>You covered every basic data type</b></span>
              <Trophy size={26} />
            </div>
          )}
        </nav>
      </article>

      {headings.length > 0 && (
        <aside className="toc">
          <div className="toc-title">On this page</div>
          {headings.map((h, i) => (
            <a key={h} href={`#${slug(h)}`} className={activeH === slug(h) ? 'on' : ''}>
              <span className="toc-n">{i + 1}</span>{h}
            </a>
          ))}
        </aside>
      )}
    </div>
  );
}

const NOTE_ICON = { info: Info, tip: Lightbulb, warn: TriangleAlert };

function BlockView({ b, id, lessonId, n }: { b: Block; id: string; lessonId: string; n: number }) {
  switch (b.t) {
    case 'p': return <p className="para"><Inline text={b.text} /></p>;
    case 'h': return (
      <h2 id={slug(b.text)} className="sec">
        <span className="sec-n">{String(n).padStart(2, '0')}</span>{b.text}
      </h2>
    );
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
          <thead><tr>{b.head.map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.head[j]}><span><Inline text={c} /></span></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    case 'code': return <CodeBlock code={b.code} caption={b.caption} />;
    case 'visual': return <Visual name={b.name} />;
    case 'uses': return <UseCards items={b.items} />;
    case 'example': return (
      <section className="example">
        <div className="example-head">
          <span className="example-badge"><FlaskConical size={18} /></span>
          <div>
            <span className="example-n">Example {n} · editable</span>
            <h3>{b.title}</h3>
            <p><Inline text={b.explain} /></p>
          </div>
        </div>
        <CodeEditor id={id} lessonId={lessonId} initialCode={b.code} initialStdin={b.stdin} initialArgs={b.args} expected={EXPECTED[id]} showHint={n === 1} />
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
