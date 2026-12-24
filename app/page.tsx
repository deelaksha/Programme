import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight, Clock, Code2, Dumbbell, FlaskConical, Hammer, MousePointerClick, Sparkles, SquareTerminal } from 'lucide-react';
import { CodeEditor } from '@/components/CodeEditor';
import { ContinueCard } from '@/components/ContinueCard';
import { SearchButton } from '@/components/Search';
import { LessonIcon } from '@/components/icons';
import { ViewControls } from '@/components/ViewControls';
import { GROUPS, LESSONS } from '@/lib/lessons';
import { CATALOGS, catalogHref, flatItems } from '@/lib/catalog';
import { typeFamilies } from '@/lib/typeIndex';
import { courseTotals, readingMinutes } from '@/lib/parts';
import { plainText } from '@/lib/slug';
import { allExercises, practiceTopics, projectEntries } from '@/lib/practiceIndex';
import { labsIndex } from '@/lib/labs';

const HERO = `#include <stdio.h>

int main(void)
{
    int    age   = 21;
    double gpa   = 3.8;
    char   grade = 'A';

    printf("%d %.1f %c\\n", age, gpa, grade);
    return 0;
}`;

export default function Home() {
  const groups = [...new Set(LESSONS.map(l => l.group))];
  // Counted from the content itself: lessons plus every reference page.
  const refBlocks = CATALOGS.flatMap(c => flatItems(c).flatMap(it => it.body));
  const lessonBlocks = LESSONS.flatMap(l => l.blocks);
  const nRefEx = refBlocks.filter(b => b.t === 'example').length;
  const totals = courseTotals(LESSONS);   // the same counting as the progress summary, so the two always agree
  const nPractice = practiceTopics().reduce((n, t) => n + t.items.length, 0), nProjects = projectEntries().length;
  const nExercises = allExercises().length, nLabs = labsIndex().length;
  const nQuiz = lessonBlocks.reduce((n, b) => n + (b.t === 'quiz' ? b.questions.length : 0), 0);
  const nRef = CATALOGS.reduce((n, c) => n + flatItems(c).length, 0) + typeFamilies().reduce((n, f) => n + f.types.length, 0);
  return (
    <div className="home">
      <header className="home-top">
        <span className="brand"><span className="logo">C</span>Learn C</span>
        <nav className="home-nav" aria-label="Main sections"><Link href="/playground">Playground</Link><Link href="/labs">Visual labs</Link><Link href="/practice">Practice</Link><Link href="/projects">Projects</Link><Link href="/ref">Reference</Link><Link href="/progress">Progress</Link></nav>
        <span className="top-right"><SearchButton /><ViewControls inline /><Link href={`/learn/${LESSONS[0].id}`} className="top-link">Start learning <ArrowRight size={15} /></Link></span>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> Interactive C course for beginners</span>
          <h1>Learn C by <em>running</em> it.</h1>
          <p>From your first program to pointers, dynamic memory, files and debugging. Each lesson explains the idea in plain words, shows it visually, and gives you real code you can edit and run right in the page; then practise with programs checked by the real compiler.</p>
          <div className="hero-cta">
            <Link href={`/learn/${LESSONS[0].id}`} className="btn-primary">Start lesson 1 <ArrowRight size={17} /></Link>
            <Link href="#reference" className="btn-secondary">Browse the reference</Link>
          </div>
          <div className="stats">
            <div><b>{LESSONS.length}</b><span>lessons, {totals.pages} pages ({totals.requiredPages} required, {totals.optionalPages} optional)</span></div>
            <div><b>{totals.examples}</b><span>lesson examples ({totals.requiredExamples} on required pages, {totals.optionalExamples} on optional labs)</span></div>
            <div><b>{nRefEx}</b><span>reference examples</span></div>
            <div><b>{nLabs}</b><span>labs and traces</span></div>
            <div><b>{nExercises}</b><span>graded exercises</span></div>
            <div><b>{nQuiz}</b><span>assessment questions</span></div>
            <div><b>{nRef}</b><span>reference cards</span></div>
          </div>
        </div>
        <div className="hero-code live">
          <CodeEditor id="home-hello" lessonId="home" initialCode={HERO} expected={'21 3.8 A\n'} showHint />
        </div>
      </section>

      <ContinueCard />

      <section className="home-section" id="roadmap">
        <div className="group-head">
          <h2>The road through the course</h2>
          <p>Each module builds on the ones before it. Every lesson ends with graded practice; the practice modules and projects then combine everything.</p>
        </div>
        <ol className="roadmap">
          {groups.map(g => {
            const ls = LESSONS.filter(l => l.group === g);
            return <li key={g}><Link href={`/learn/${ls[0].id}`}><b>{g}</b><small>{ls.length} lesson{ls.length === 1 ? '' : 's'}: {ls.map(l => l.title.replace(/^Practice: /, '')).join(', ')}</small></Link></li>;
          })}
        </ol>
      </section>

      <section className="home-section" id="lessons">
        <div className="group-head">
          <h2>Lessons</h2>
          <p>{LESSONS.length} lessons in {groups.length} parts. Take them in order: each one builds on the one before.</p>
        </div>
        {groups.map((g, gi) => (
          <div key={g} className="home-part">
            <div className="home-part-head">
              <span className="group-n">Part {gi + 1}</span>
              <h3>{g}</h3>
              <span className="muted">{GROUPS[g]}</span>
            </div>
            <div className="cards">
              {LESSONS.map((l, i) => l.group !== g ? null : (
                <Link key={l.id} href={`/learn/${l.id}`} className="card" style={{ '--lc': l.color } as CSSProperties}>
                  <div className="card-top">
                    <span className="card-icon"><LessonIcon name={l.icon} size={22} /></span>
                    <span className="card-num">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <b>{l.title}</b>
                  <span className="card-desc">{l.tagline}</span>
                  <span className="card-meta">
                    <span><Clock size={13} /> {readingMinutes(l)} min</span>
                    <span><Code2 size={13} /> {l.blocks.filter(b => b.t === 'example').length}</span>
                    {l.blocks.some(b => b.t === 'visual') && <span><MousePointerClick size={13} /> visual</span>}
                    <ArrowRight size={16} className="card-go" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="home-section" id="practice">
        <div className="group-head">
          <h2>Practice and projects</h2>
          <p>Write programs yourself. Each is compiled with gcc and run on test inputs when you press Check.</p>
        </div>
        <div className="cards">
          <Link href="/practice" className="card" style={{ '--lc': '#2b8a3e' } as CSSProperties}>
            <div className="card-top"><span className="card-icon"><Dumbbell size={22} /></span><span className="card-num">{nPractice} programs</span></div>
            <b>Practice programs</b>
            <span className="card-desc">Numbers, patterns, arrays, strings, matrices, bits and network addresses, by topic and difficulty.</span>
            <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
          </Link>
          <Link href="/playground" className="card" style={{ '--lc': '#1971c2' } as CSSProperties}>
            <div className="card-top"><span className="card-icon"><SquareTerminal size={22} /></span><span className="card-num">14 templates</span></div>
            <b>Playground</b>
            <span className="card-desc">Write any program and run it, step through it line by line, see its memory, build several files together and debug it with gdb and sanitizers.</span>
            <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
          </Link>
          <Link href="/labs" className="card" style={{ '--lc': '#9c36b5' } as CSSProperties}>
            <div className="card-top"><span className="card-icon"><FlaskConical size={22} /></span><span className="card-num">{nLabs} labs</span></div>
            <b>Visual labs</b>
            <span className="card-desc">Every interactive lab, step-through trace and recorded compiler or debugger session, in one place.</span>
            <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
          </Link>
          <Link href="/projects" className="card" style={{ '--lc': '#364fc7' } as CSSProperties}>
            <div className="card-top"><span className="card-icon"><Hammer size={22} /></span><span className="card-num">{nProjects} projects</span></div>
            <b>Guided projects</b>
            <span className="card-desc">Complete programs built step by step: records, files, a configuration parser, a subnet calculator and more.</span>
            <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
          </Link>
        </div>
      </section>

      <section className="home-section">
        <div className="group-head" id="reference">
          <h2>Reference</h2>
          <p>Look something up quickly: every type, function, header, format code, keyword and escape has its own page, and the lessons link to them.</p>
        </div>
        <div className="cards">
          {[{ id: 'types', href: '/types', title: 'Data types', icon: 'Boxes', color: '#0ca678', blurb: 'Every C type: size, range, printf code and an example.', n: typeFamilies().reduce((a, f) => a + f.types.length, 0) },
            ...CATALOGS.map(c => ({ id: c.id, href: catalogHref(c.id), title: c.title, icon: c.icon, color: c.color, blurb: c.blurb, n: flatItems(c).length }))].map(r => (
            <Link key={r.id} href={r.href} className="card" style={{ '--lc': r.color } as CSSProperties}>
              <div className="card-top">
                <span className="card-icon"><LessonIcon name={r.icon} size={22} /></span>
                <span className="card-num">{r.n} cards</span>
              </div>
              <b>{r.title}</b>
              <span className="card-desc">{plainText(r.blurb)}</span>
              <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
