import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, LayoutGrid } from 'lucide-react';
import { Inline } from '@/components/Inline';
import { LessonIcon } from '@/components/icons';
import { RefItemBody } from '@/components/RefItemBody';
import { TrackVisit } from '@/components/TrackVisit';
import { CATALOGS, catalogHref, findCatalog, flatItems, itemHref } from '@/lib/catalog';
import { plainText } from '@/lib/slug';

type Params = { params: Promise<{ catalog: string; item: string }> };

export function generateStaticParams() {
  return CATALOGS.flatMap(c => flatItems(c).map(it => ({ catalog: c.id, item: it.slug })));
}

export async function generateMetadata({ params }: Params) {
  const { catalog, item } = await params;
  const c = findCatalog(catalog);
  const it = c && flatItems(c).find(x => x.slug === item);
  if (!c || !it) return { title: 'Page not found · Learn C' };
  const description = plainText(it.summary);
  return { title: `${it.name} · ${c.title} · Learn C`, description, alternates: { canonical: itemHref(c.id, it.slug) }, openGraph: { title: `${it.name} · ${c.title}`, description, url: itemHref(c.id, it.slug), type: 'article' } };
}

export default async function ItemPage({ params }: Params) {
  const { catalog, item } = await params;
  const c = findCatalog(catalog);
  if (!c) notFound();
  const items = flatItems(c);
  const i = items.findIndex(x => x.slug === item);
  if (i < 0) notFound();
  const it = items[i], prev = items[i - 1], next = items[i + 1];
  const family = c.families.find(f => f.title === it.family)!;

  return (
    <div className="lesson-wrap" style={{ '--lc': c.color } as CSSProperties}>
      <article className="lesson">
        <TrackVisit href={itemHref(c.id, it.slug)} title={`${it.name} · ${c.title}`} />
        <header className="part-head">
          <div className="crumb">
            <span className="part-icon"><LessonIcon name={c.icon} size={14} /></span>
            <Link href={catalogHref(c.id)}>{c.title}</Link>
            <ChevronRight size={13} /> {it.family} <ChevronRight size={13} /> {i + 1} of {items.length}
          </div>
          <h1 className="ref-name">{it.name}</h1>
          <p className="tagline"><Inline text={it.summary} /></p>
        </header>

        <dl className="ref-facts">
          {it.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Inline text={v} /></dd></div>)}
        </dl>

        <RefItemBody ownerId={`ref:${c.id}`} keyPrefix={`${c.id}/${it.slug}`} blocks={it.body} />

        <nav className="pager">
          {prev ? (
            <Link href={itemHref(c.id, prev.slug)} className="pager-card">
              <ArrowLeft size={18} className="pager-arrow" />
              <span className="pager-text"><small>Previous</small><b className="mono">{prev.name}</b></span>
            </Link>
          ) : (
            <Link href={catalogHref(c.id)} className="pager-card">
              <LayoutGrid size={18} className="pager-arrow" />
              <span className="pager-text"><small>Back to</small><b>All {c.title.toLowerCase()}</b></span>
            </Link>
          )}
          {next ? (
            <Link href={itemHref(c.id, next.slug)} className="pager-card next">
              <span className="pager-text"><small>Next</small><b className="mono">{next.name}</b></span>
              <ArrowRight size={18} className="pager-arrow" />
            </Link>
          ) : (
            <Link href={catalogHref(c.id)} className="pager-card next">
              <span className="pager-text"><small>Finished</small><b>All {c.title.toLowerCase()}</b></span>
              <LayoutGrid size={18} className="pager-arrow" />
            </Link>
          )}
        </nav>
      </article>

      <aside className="toc">
        <div className="toc-title">{it.family}</div>
        {family.items.map(x => (
          <Link key={x.slug} href={itemHref(c.id, x.slug)} className={`mono ${x.slug === it.slug ? 'on' : ''}`}>{x.name}</Link>
        ))}
        <Link href={catalogHref(c.id)} className="toc-all"><LayoutGrid size={13} /> All {c.title.toLowerCase()}</Link>
      </aside>
    </div>
  );
}
