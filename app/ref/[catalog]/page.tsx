import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Inline } from '@/components/Inline';
import { LessonIcon } from '@/components/icons';
import { CATALOGS, findCatalog, flatItems, itemHref } from '@/lib/catalog';
import { plainText } from '@/lib/slug';

type Params = { params: Promise<{ catalog: string }> };

export function generateStaticParams() {
  return CATALOGS.map(c => ({ catalog: c.id }));
}

export async function generateMetadata({ params }: Params) {
  const c = findCatalog((await params).catalog);
  if (!c) return { title: 'Page not found · Learn C' };
  const description = c.blurb.replace(/`/g, '');
  return { title: `${c.title} · Learn C`, description, alternates: { canonical: `/ref/${c.id}` }, openGraph: { title: c.title, description, url: `/ref/${c.id}` } };
}

export default async function CatalogPage({ params }: Params) {
  const c = findCatalog((await params).catalog);
  if (!c) notFound();
  return (
    <div className="types-page" style={{ '--cc': c.color } as CSSProperties}>
      <header className="types-hero cat-hero">
        <span className="types-hero-icon"><LessonIcon name={c.icon} size={30} /></span>
        <div>
          <h1>{c.title}</h1>
          <p>{plainText(c.blurb)} Each of the {flatItems(c).length} cards opens its own page with the details and a runnable example.</p>
        </div>
      </header>

      {c.families.map(f => (
        <section key={f.title} className="type-family">
          <div className="type-family-head">
            <h2>{f.title}</h2>
            <span>{f.items.length}</span>
            <p><Inline text={f.blurb} /></p>
          </div>
          <div className="type-grid">
            {f.items.map(it => (
              <Link key={it.slug} href={itemHref(c.id, it.slug)} className="type-tile cat-tile">
                <code className="tt-name">{it.name}</code>
                <span className="cat-summary">{plainText(it.summary)}</span>
                <dl>
                  {it.facts.slice(0, 3).map(([k, v]) => <Fact key={k} k={k} v={v} />)}
                </dl>
                <span className="tt-go">Open <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return <><dt>{k}</dt><dd>{plainCode(v)}</dd></>;
}

/** A fact as plain text, keeping `code` spans styled (no links: the whole card is already a link). */
function plainCode(v: string) {
  return plainText(v.replace(/`/g, '\u0000')).split('\u0000').map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t));
}
