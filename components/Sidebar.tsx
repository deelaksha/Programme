'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BookMarked, ChartNoAxesColumn, Check, ChevronRight, Cpu, Dumbbell, FlaskConical, GraduationCap, Hammer, LayoutGrid, Menu, RotateCcw, SquareTerminal } from 'lucide-react';
import { courseStats, lessonStats } from '@/lib/parts';
import { SearchButton } from './Search';
import { progress, useProgress } from '@/lib/progress';
import { LESSONS } from '@/lib/lessons';
import { CATALOGS, catalogHref } from '@/lib/catalog';
import { LessonIcon } from './icons';

/** Reference card sets that belong to one lesson: shown under that lesson instead of in the Reference list. */
const LESSON_REF: Record<string, { href: string; label: string }[]> = {
  headers: [{ href: catalogHref('headers'), label: 'All header file cards' }],
  'types-overview': [{ href: '/types', label: 'Data type cards' }, { href: catalogHref('format-specifiers'), label: 'Format specifier cards' }],
  variables: [{ href: catalogHref('escapes-literals'), label: 'Escape & literal cards' }],
};
const NESTED = Object.values(LESSON_REF).flat().map(r => r.href);

/** The main sections, also reachable from the mobile menu. */
const PRIMARY = [
  { href: '/#lessons', label: 'Learn', icon: GraduationCap, match: (p: string) => p === '/' || p.startsWith('/learn/') && !p.startsWith('/learn/projects') },
  { href: '/playground', label: 'Playground', icon: SquareTerminal, match: (p: string) => p.startsWith('/playground') },
  { href: '/labs', label: 'Visual labs', icon: FlaskConical, match: (p: string) => p.startsWith('/labs') },
  { href: '/practice', label: 'Practice', icon: Dumbbell, match: (p: string) => p.startsWith('/practice') },
  { href: '/projects', label: 'Projects', icon: Hammer, match: (p: string) => p.startsWith('/projects') || p.startsWith('/learn/projects') },
  { href: '/ref', label: 'Reference', icon: BookMarked, match: (p: string) => p === '/ref' || p === '/types' },
  { href: '/progress', label: 'Progress', icon: ChartNoAxesColumn, match: (p: string) => p.startsWith('/progress') },
];

export function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const prog = useProgress();
  const course = courseStats(prog, LESSONS);
  const stats = new Map(LESSONS.map(l => [l.id, lessonStats(prog, l)]));
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => setOpen(false), [path]);
  // Keep the active lesson visible in a long sidebar.
  useEffect(() => {
    asideRef.current?.querySelector<HTMLElement>('.side-link.on, .side-sub.on')?.scrollIntoView({ block: 'nearest' });
  }, [path]);
  // Escape closes the mobile menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function resetProgress() {
    if (window.confirm('Reset all learning progress? Completed pages, successful example runs and your last position will be cleared. Your edited code is kept.')) progress.reset();
  }

  const groups = [...new Set(LESSONS.map(l => l.group))];
  const current = LESSONS.find(l => path === `/learn/${l.id}` || path.startsWith(`/learn/${l.id}/`));
  // Modules start collapsed except the one you are in (on other pages: the first unfinished one), so the
  // list stays short as the course grows. A click opens or closes any module and is remembered for this visit.
  const [override, setOverride] = useState<Map<string, boolean>>(new Map());
  const firstOpen = LESSONS.find(l => !stats.get(l.id)!.complete)?.group ?? LESSONS[0].group;
  const isGroupOpen = (g: string) => override.get(g) ?? (current ? current.group === g : g === firstOpen);
  const toggle = (g: string) => setOverride(m => new Map(m).set(g, !isGroupOpen(g)));

  return (
    <>
      <div className="topbar">
        <Link href="/" className="brand"><span className="logo">C</span>Learn C</Link>
        <SearchButton compact />
        <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="course-nav" aria-label={`${open ? 'Close' : 'Open'} course menu${current ? `, current lesson: ${current.title}` : ''}`}><Menu size={16} aria-hidden /> <span className="menu-label">{current ? current.title : 'Lessons'}</span></button>
      </div>
      <aside ref={asideRef} id="course-nav" className={`sidebar ${open ? 'open' : ''}`} aria-label="Course navigation">
        <Link href="/" className="brand desk"><span className="logo">C</span>Learn C</Link>
        <div className="side-search"><SearchButton /></div>
        <div className="side-progress">
          <span><b>{course.lessonsDone}</b> of {course.lessons} lessons complete</span>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={course.pages} aria-valuenow={course.pagesDone} aria-label="Pages complete"><span style={{ width: `${(course.pagesDone / course.pages) * 100}%` }} /></div>
          <small>{course.pagesDone} of {course.pages} required pages complete · {course.examplesRun} of {course.examples} required examples run</small>
        </div>
        <nav className="side-primary" aria-label="Main sections">
          {PRIMARY.map(x => (
            <Link key={x.href} href={x.href} className={`side-ref-link ${x.match(path) ? 'on' : ''}`} aria-current={x.match(path) ? 'page' : undefined}>
              <span className="side-ref-icon"><x.icon size={14} /></span>{x.label}
            </Link>
          ))}
        </nav>
        <div className="side-title tree-label">Lessons</div>
        <nav className="tree">
          {groups.map((g, gi) => {
            const kids = LESSONS.map((l, i) => ({ l, i })).filter(x => x.l.group === g);
            const isOpen = isGroupOpen(g);
            const nDone = kids.filter(x => stats.get(x.l.id)!.complete).length;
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
                      const st = stats.get(l.id)!;
                      const started = st.done > 0 || prog.visited.some(k => k.startsWith(`${l.id}/`));
                      return (
                        <div key={l.id} className="tree-child">
                          <Link href={`/learn/${l.id}`} className={`side-link ${on ? 'on' : ''}`} aria-current={on ? 'page' : undefined}>
                            <span className="side-icon" style={{ ['--lc' as string]: l.color }}><LessonIcon name={l.icon} size={15} strokeWidth={2.2} /></span>
                            <span className="side-label"><small>Lesson {i + 1}</small>{l.title}</span>
                            {st.complete ? <Check size={15} strokeWidth={3} className="side-check" aria-label="lesson complete" />
                              : started ? <span className="side-count" title={`${st.done} of ${st.pages} pages complete`}>{st.done}/{st.pages}</span> : null}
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
        <div className="side-foot">
          <span><Cpu size={15} /> Code is compiled with <b>gcc -std=c17</b></span>
          <Link href="/progress" className="side-reset">Progress and resets</Link>
          <button className="side-reset" onClick={resetProgress} disabled={!prog.visited.length && !prog.completed.length && !prog.examples.length}><RotateCcw size={13} /> Reset progress</button>
        </div>
      </aside>
    </>
  );
}
