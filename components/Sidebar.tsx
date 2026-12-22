'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Check, ChevronRight, Cpu, Menu } from 'lucide-react';
import { LESSONS } from '@/lib/lessons';
import { slug } from '@/lib/slug';
import { LessonIcon } from './icons';

export function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = () => {
      setVisited(new Set(JSON.parse(localStorage.getItem('clearn:visited') ?? '[]')));
      setDone(new Set(JSON.parse(localStorage.getItem('clearn:done') ?? '[]')));
    };
    load();
    window.addEventListener('clearn:visited', load);
    window.addEventListener('clearn:progress', load);
    return () => { window.removeEventListener('clearn:visited', load); window.removeEventListener('clearn:progress', load); };
  }, []);
  useEffect(() => setOpen(false), [path]);

  const groups = [...new Set(LESSONS.map(l => l.group))];
  const current = LESSONS.find(l => path === `/learn/${l.id}`);
  // Parent groups: the one holding the current lesson is always open; others toggle.
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const toggle = (g: string) => setClosed(c => { const n = new Set(c); if (n.has(g)) n.delete(g); else n.add(g); return n; });

  return (
    <>
      <div className="topbar">
        <Link href="/" className="brand"><span className="logo">C</span>Learn C</Link>
        <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-expanded={open}><Menu size={16} /> {current ? current.title : 'Lessons'}</button>
      </div>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link href="/" className="brand desk"><span className="logo">C</span>Learn C</Link>
        <div className="side-progress">
          <span><b>{done.size}</b> of {LESSONS.length} lessons done</span>
          <div className="progress"><span style={{ width: `${(done.size / LESSONS.length) * 100}%` }} /></div>
          <small>A lesson counts as done once you run one of its examples.</small>
        </div>
        <nav className="tree">
          {groups.map((g, gi) => {
            const kids = LESSONS.map((l, i) => ({ l, i })).filter(x => x.l.group === g);
            const isOpen = current?.group === g || !closed.has(g);
            const nDone = kids.filter(x => done.has(x.l.id)).length;
            return (
              <div key={g} className={`tree-group ${isOpen ? 'open' : ''}`}>
                <button className="tree-parent" onClick={() => toggle(g)} aria-expanded={isOpen}>
                  <ChevronRight size={15} className="tree-chev" />
                  <span className="tree-part">{gi + 1}</span>
                  <span className="tree-name">{g}</span>
                  <span className="tree-count">{nDone}/{kids.length}</span>
                </button>
                {isOpen && (
                  <div className="tree-children">
                    {kids.map(({ l, i }) => {
                      const on = current?.id === l.id;
                      const sections = l.blocks.flatMap(b => (b.t === 'h' ? [b.text] : []));
                      return (
                        <div key={l.id} className="tree-child">
                          <Link href={`/learn/${l.id}`} className={`side-link ${on ? 'on' : ''}`}>
                            <span className="side-icon" style={{ ['--lc' as string]: l.color }}><LessonIcon name={l.icon} size={15} strokeWidth={2.2} /></span>
                            <span className="side-label"><small>Lesson {i + 1}</small>{l.title}</span>
                            {done.has(l.id) ? <Check size={15} strokeWidth={3} className="side-check" aria-label="done" />
                              : visited.has(l.id) ? <span className="side-dot" title="Opened, not run yet" /> : null}
                          </Link>
                          {on && sections.length > 0 && (
                            <div className="tree-sections" style={{ ['--lc' as string]: l.color }}>
                              {sections.map(h => <a key={h} href={`#${slug(h)}`} onClick={() => setOpen(false)}>{h}</a>)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="side-foot"><Cpu size={15} /><span>Code is compiled with <b>gcc -std=c17</b></span></div>
      </aside>
    </>
  );
}
