import Link from 'next/link';
import { ArrowRight, Boxes } from 'lucide-react';
import { typeFamilies } from '@/lib/typeIndex';

export const metadata = { title: 'Data type cards · Learn C', description: 'Size, range, printf and scanf specifiers and a runnable example for each everyday C arithmetic type.', alternates: { canonical: '/types' } };

export default function TypesPage() {
  const families = typeFamilies();
  const total = families.reduce((n, f) => n + f.types.length, 0);
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon"><Boxes size={30} /></span>
        <div>
          <h1>Data type cards</h1>
          <p>{total} selected types and related entries, the arithmetic types you will use every day, each with size, range, how to print it and a runnable example. Sizes are for x86-64 Linux (LP64); C only fixes minimums, and the exact-width types are optional. Pointers, arrays, structs, unions and <code>_Complex</code> types are not cards here.</p>
          <div className="legend">
            <span><i className="sw char" />character</span>
            <span><i className="sw int" />integer</span>
            <span><i className="sw float" />floating point</span>
            <span><i className="sw bool" />boolean</span>
          </div>
        </div>
      </header>

      {families.map(f => (
        <section key={f.title} className="type-family">
          <div className="type-family-head">
            <h2>{f.title}</h2>
            <span>{f.types.length} type{f.types.length === 1 ? '' : 's'}</span>
            <p>{f.blurb}</p>
          </div>
          <div className="type-grid">
            {f.types.map(t => (
              <Link key={t.name} href={t.href} className={`type-tile k-${t.kind}`}>
                <code className="tt-name">{t.name}</code>
                <div className="tt-bytes" aria-label={`${t.bytes} bytes`}>
                  {t.bytes === 0 ? <span className="tt-empty">0 bytes</span> : Array.from({ length: t.bytes }, (_, i) => <i key={i} />)}
                </div>
                <dl>
                  <dt>Size</dt><dd>{t.bytes === 0 ? '–' : `${t.bytes} B · ${t.bytes * 8} bits`}</dd>
                  <dt>Range</dt><dd>{t.range}</dd>
                  <dt>printf</dt><dd><code>{t.printf}</code></dd>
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
