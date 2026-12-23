import Link from 'next/link';
import type { CSSProperties } from 'react';
import { BookMarked } from 'lucide-react';
import { LessonIcon } from '@/components/icons';
import { CATALOGS, catalogHref, flatItems } from '@/lib/catalog';
import { typeFamilies } from '@/lib/typeIndex';

export const metadata = { title: 'Reference · Learn C', description: 'Reference cards for C library functions, headers, format specifiers, operators, keywords, escapes and literals, data types, gcc options and gdb commands.', alternates: { canonical: '/ref' } };

/** /ref: every reference card set with its size. */
export default function RefIndex() {
  const types = typeFamilies().reduce((n, f) => n + f.types.length, 0);
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon"><BookMarked size={30} /></span>
        <div>
          <h1>Reference</h1>
          <p>Look things up while you code. Every card links back to the lesson that teaches it; press <kbd>Ctrl</kbd>+<kbd>K</kbd> to search them all.</p>
        </div>
      </header>
      <ul className="ref-hub">
        <li><Link href="/types"><span className="px-icon"><LessonIcon name="Binary" size={18} /></span><b>Data types</b><small className="muted">{types} cards</small></Link></li>
        {CATALOGS.map(c => (
          <li key={c.id} style={{ '--lc': c.color } as CSSProperties}>
            <Link href={catalogHref(c.id)}><span className="px-icon"><LessonIcon name={c.icon} size={18} /></span><b>{c.title}</b><small className="muted">{flatItems(c).length} cards</small></Link>
            <p className="small">{c.blurb}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
