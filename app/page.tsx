import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight, Clock, Code2, Eye, FlaskConical, Keyboard, MousePointerClick, Sparkles, SquareTerminal, Zap } from 'lucide-react';
import { Highlighted } from '@/components/CodeEditor';
import { LessonIcon } from '@/components/icons';
import { ViewControls } from '@/components/ViewControls';
import { GROUPS, LESSONS } from '@/lib/lessons';
import { CATALOGS, catalogHref, flatItems } from '@/lib/catalog';
import { typeFamilies } from '@/lib/typeIndex';

const HERO = `#include <stdio.h>

int main(void)
{
    int    age   = 21;
    double gpa   = 3.8;
    char   grade = 'A';

    printf("%d %.1f %c\\n", age, gpa, grade);
    return 0;
}`;

const FEATURES = [
  { Icon: Eye, title: 'See it', text: 'Diagrams you can click: bits, bytes, ASCII codes and float precision.' },
  { Icon: Code2, title: 'Edit it', text: 'Every example is a live editor. Change anything you like.' },
  { Icon: Zap, title: 'Run it', text: 'Real gcc compiles your code in about a second and shows the output.' },
  { Icon: Keyboard, title: 'Feed it input', text: 'Type keyboard input for scanf and watch how the program reacts.' },
];

export default function Home() {
  const groups = [...new Set(LESSONS.map(l => l.group))];
  const nEx = LESSONS.reduce((n, l) => n + l.blocks.filter(b => b.t === 'example').length, 0);
  const nViz = LESSONS.reduce((n, l) => n + l.blocks.filter(b => b.t === 'visual').length, 0);
  return (
    <div className="home">
      <header className="home-top">
        <span className="brand"><span className="logo">C</span>Learn C</span>
        <span className="top-right"><ViewControls inline /><Link href={`/learn/${LESSONS[0].id}`} className="top-link">Start learning <ArrowRight size={15} /></Link></span>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> Interactive C course for beginners</span>
          <h1>Learn C by <em>running</em> it.</h1>
          <p>Start with how a C program is put together, then meet every basic data type. Each lesson explains the idea in plain words, shows it visually, and gives you real code you can edit and run right in the page.</p>
          <div className="hero-cta">
            <Link href={`/learn/${LESSONS[0].id}`} className="btn-primary">Start lesson 1 <ArrowRight size={17} /></Link>
            <Link href="/types" className="btn-secondary">Browse all data types</Link>
          </div>
          <div className="stats">
            <div><b>{LESSONS.length}</b><span>lessons</span></div>
            <div><b>{nEx}</b><span>runnable examples</span></div>
            <div><b>{nViz}</b><span>interactive visuals</span></div>
          </div>
        </div>
        <div className="hero-code">
          <div className="editor-bar"><span className="dots" aria-hidden><i /><i /><i /></span><span className="filename">main.c</span><span className="spacer" /><span className="fake-run"><FlaskConical size={13} /> Run</span></div>
          <pre><Highlighted code={HERO} /></pre>
          <div className="hero-out"><span className="muted"><SquareTerminal size={13} /> output</span>{'\n'}21 3.8 A</div>
        </div>
      </section>

      <section className="features">
        {FEATURES.map(({ Icon, title, text }) => (
          <div key={title} className="feature">
            <span className="feature-icon"><Icon size={20} /></span>
            <b>{title}</b>
            <p>{text}</p>
          </div>
        ))}
      </section>

      <section className="home-group">
        <div className="group-head">
          <span className="group-n">Cards</span>
          <h2>Reference cards</h2>
          <p>Every item as a card that opens its own page. Use these to look something up quickly.</p>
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
              <span className="card-desc">{r.blurb}</span>
              <span className="card-meta"><ArrowRight size={16} className="card-go" /></span>
            </Link>
          ))}
        </div>
      </section>

      {groups.map((g, gi) => (
        <section key={g} className="home-group">
          <div className="group-head">
            <span className="group-n">Part {gi + 1}</span>
            <h2>{g}</h2>
            <p>{GROUPS[g]}</p>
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
                  <span><Clock size={13} /> {l.minutes} min</span>
                  <span><Code2 size={13} /> {l.blocks.filter(b => b.t === 'example').length}</span>
                  {l.blocks.some(b => b.t === 'visual') && <span><MousePointerClick size={13} /> visual</span>}
                  <ArrowRight size={16} className="card-go" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
