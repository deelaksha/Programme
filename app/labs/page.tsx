import Link from 'next/link';
import type { CSSProperties } from 'react';
import { FlaskConical, Hammer, SquareTerminal } from 'lucide-react';
import { LessonIcon } from '@/components/icons';
import { labsIndex, type LabKind } from '@/lib/labs';

const ABOUT: Record<LabKind, string> = {
  'Interactive lab': 'Change the values and see the result at once. Results are computed with the same rules gcc uses on x86-64; anything that is a model rather than the real machine says so.',
  'Step-through trace': 'Real programs stepped line by line in gdb when the course was built: the call stack, every variable and the output at each step.',
  'Preprocessor output': 'The real output of gcc -E for a source file: what the compiler sees after macros and #include.',
  'Multi-file build': 'Several source files compiled and linked by gcc, with the recorded result.',
  'Recorded tool session': 'Real gdb, AddressSanitizer, UndefinedBehaviorSanitizer and warning sessions, recorded when the course was built.',
};
const ORDER: LabKind[] = ['Interactive lab', 'Step-through trace', 'Multi-file build', 'Preprocessor output', 'Recorded tool session'];

/** /labs: every lab in the course, grouped by kind, each linking to the page that uses it. */
export default function LabsPage() {
  const all = labsIndex();
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon"><FlaskConical size={30} /></span>
        <div>
          <h1>Visual labs</h1>
          <p>{all.length} labs, traces and recorded sessions, each shown in the lesson that explains it. To step through, inspect or debug <b>your own</b> code, use the <Link href="/playground"><SquareTerminal size={14} /> playground</Link>. To take a multi-file project through every build stage, open the <Link href="/labs/build"><Hammer size={14} /> compile and link lab</Link>.</p>
        </div>
      </header>
      {ORDER.map(kind => {
        const items = all.filter(x => x.kind === kind);
        if (!items.length) return null;
        // one row per lab title, listing every page that uses it
        const byTitle = new Map<string, typeof items>();
        for (const x of items) byTitle.set(x.title, [...(byTitle.get(x.title) ?? []), x]);
        return (
          <section key={kind} className="type-family" id={kind.toLowerCase().replace(/\W+/g, '-')}>
            <div className="type-family-head"><h2>{kind}s</h2><span>{byTitle.size}</span><p>{ABOUT[kind]}</p></div>
            <ul className="labs-list">
              {[...byTitle.entries()].map(([title, uses]) => (
                <li key={title} style={{ '--lc': uses[0].color } as CSSProperties}>
                  <span className="px-icon"><LessonIcon name={uses[0].icon} size={15} /></span>
                  <span><Link href={uses[0].href}><b>{title}</b></Link>
                    <small className="muted"> · {uses.map((u, i) => <span key={u.href + i}>{i > 0 && ', '}<Link href={u.href}>{u.lessonTitle}: {u.page}</Link></span>)}</small></span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
