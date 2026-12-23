'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Check, ChevronRight, Cpu, LayoutGrid, Menu } from 'lucide-react';
import { LESSONS } from '@/lib/lessons';
import { CATALOGS, catalogHref } from '@/lib/catalog';
import { LessonIcon } from './icons';

/** Reference card sets that belong to one lesson: shown under that lesson instead of in the Reference list. */
const LESSON_REF: Record<string, { href: string; label: string }[]> = {
  headers: [{ href: catalogHref('headers'), label: 'All header file cards' }],
  'types-overview': [{ href: '/types', label: 'All data type cards' }, { href: catalogHref('format-specifiers'), label: 'Format specifier cards' }],
  variables: [{ href: catalogHref('escapes-literals'), label: 'Escape & literal cards' }],
};
const NESTED = Object.values(LESSON_REF).flat().map(r => r.href);

export function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = () => {
      setVisited(new Set(JSON.parse(localStorage.getItem('clearn:visited') ?? '[]')));
      // only lessons count towards course progress (reference pages record 'ref:...' ids)
      setDone(new Set((JSON.parse(localStorage.getItem('clearn:done') ?? '[]') as string[]).filter(id => LESSONS.some(l => l.id === id))));
    };
    load();
    window.addEventListener('clearn:visited', load);
    window.addEventListener('clearn:progress', load);
    return () => { window.removeEventListener('clearn:visited', load); window.removeEventListener('clearn:progress', load); };
  }, []);
  useEffect(() => setOpen(false), [path]);

  const groups = [...new Set(LESSONS.map(l => l.group))];
  const current = LESSONS.find(l => path === `/learn/${l.id}` || path.startsWith(`/learn/${l.id}/`));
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
        <div className="side-title tree-label">Lessons</div>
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
                      return (
                        <div key={l.id} className="tree-child">
                          <Link href={`/learn/${l.id}`} className={`side-link ${on ? 'on' : ''}`}>
                            <span className="side-icon" style={{ ['--lc' as string]: l.color }}><LessonIcon name={l.icon} size={15} strokeWidth={2.2} /></span>
                            <span className="side-label"><small>Lesson {i + 1}</small>{l.title}</span>
                            {done.has(l.id) ? <Check size={15} strokeWidth={3} className="side-check" aria-label="done" />
                              : visited.has(l.id) ? <span className="side-dot" title="Opened, not run yet" /> : null}
                          </Link>
                          {LESSON_REF[l.id]?.map(r => (
                            <Link key={r.href} href={r.href} className={`side-sub ${path.startsWith(r.href) ? 'on' : ''}`}>
                              <LayoutGrid size={13} /> {r.label}
                            </Link>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="side-ref">
          <div className="side-title">Reference</div>
          {CATALOGS.filter(c => !NESTED.includes(catalogHref(c.id))).map(c => (
            <Link key={c.id} href={catalogHref(c.id)} className={`side-ref-link ${path.startsWith(catalogHref(c.id)) ? 'on' : ''}`} style={{ ['--lc' as string]: c.color }}>
              <span className="side-ref-icon"><LessonIcon name={c.icon} size={14} /></span>{c.title}
            </Link>
          ))}
        </div>
        <div className="side-foot"><Cpu size={15} /><span>Code is compiled with <b>gcc -std=c17</b></span></div>
      </aside>
    </>
  );
}
