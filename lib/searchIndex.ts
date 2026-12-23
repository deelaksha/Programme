import { CATALOGS, flatItems, itemHref } from './catalog';
import { LESSONS, type Block } from './lessons';
import { lessonParts, partHref } from './parts';
import type { Entry, Kind } from './search';
import { plainText, slug } from './slug';

const KIND: Record<string, Kind> = {
  functions: 'Library function', headers: 'Header', 'format-specifiers': 'Format specifier', keywords: 'Keyword', 'escapes-literals': 'Escape or literal', operators: 'Operator', tools: 'Tool',
};

/** Searchable text of blocks: prose without markup, table cells, and code as written. */
function textOf(blocks: Block[]) {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case 'p': parts.push(plainText(b.text)); break;
      case 'h': case 'sub': parts.push(b.text); break;
      case 'list': parts.push(...b.items.map(plainText)); break;
      case 'note': parts.push(b.title, plainText(b.text)); break;
      case 'table': parts.push(...b.head, ...b.rows.flat().map(plainText)); break;
      case 'code': parts.push(b.caption ?? '', b.code); break;
      case 'example': parts.push(b.title, plainText(b.explain), b.code); break;
      case 'typecard': parts.push(b.name, b.printf, b.scanf ?? '', b.header ?? '', b.range); break;
      case 'uses': parts.push(...b.items.flatMap(i => [i.title, plainText(i.text)])); break;
    }
  }
  return parts.join('\n').toLowerCase();
}

/** Short code symbols a page defines in the first column of its tables (`|`, `<<`, `%zu`…): they rank like names. */
function symbolsOf(blocks: Block[]) {
  const out = new Set<string>();
  for (const b of blocks) if (b.t === 'table') for (const r of b.rows) for (const m of r[0].matchAll(/`([^`\s]{1,4})`/g)) out.add(m[1]);
  return [...out].join(' ');
}

/** Names a card answers to that are not in its title, e.g. `%lf` is explained on the `%f` card. */
const ALIASES: Record<string, string[]> = {
  'format-specifiers/f': ['%lf', '%F'],
};

/** Every searchable destination: lessons, pages, sub-sections, reference cards, data types and examples. */
export function buildSearchIndex(): Entry[] {
  const out: Entry[] = [];
  for (const l of LESSONS) {
    out.push({ k: 'Lesson', t: l.title, s: l.tagline, h: `/learn/${l.id}`, x: '' });
    for (const p of lessonParts(l)) {
      const href = partHref(l.id, p.slug), where = `${l.title} · ${p.section}`;
      const blocks = p.blocks.map(x => x.b);
      out.push({ k: 'Lesson page', t: p.kind === 'intro' ? `${l.title}: introduction` : p.title, s: where, h: href, n: symbolsOf(blocks), x: textOf(blocks) });
      for (const b of blocks) {
        if (b.t === 'sub') out.push({ k: 'Section', t: b.text, s: `${l.title} · ${p.title}`, h: `${href}#${slug(b.text)}`, x: '' });
        if (b.t === 'typecard') out.push({ k: 'Data type', t: b.name, s: `${b.bytes} byte${b.bytes === 1 ? '' : 's'} on x86-64 · printf ${b.printf}`, h: href, n: b.name.split(/\s+and\s+|\s*\/\s*/).map(n => n.replace(/\s+/g, '-')).join(' ') + ' ' + b.name.replace(/\s+/g, ' '), x: '' });
        if (b.t === 'example') out.push({ k: 'Example', t: b.title, s: where, h: `${href}#ex-${slug(b.id)}`, x: '' });   // its code is searched on its page
      }
    }
  }
  for (const c of CATALOGS) {
    for (const it of flatItems(c)) {
      const href = itemHref(c.id, it.slug);
      // names: "%d / %i" → "%d %i"; "<stdio.h>" stays; "printf, fprintf" → both
      const names = [...it.name.split(/\s*[/,]\s*|\s+/).filter(n => n && n !== '/'), ...(ALIASES[`${c.id}/${it.slug}`] ?? [])].join(' ');
      out.push({ k: KIND[c.id], t: it.name, s: plainText(it.summary), h: href, n: names, x: (it.facts.map(f => f.join(' ')).join('\n') + '\n' + textOf(it.body)).toLowerCase() });
      for (const b of it.body) if (b.t === 'example') out.push({ k: 'Example', t: b.title, s: `${it.name} · ${c.title}`, h: `${href}#ex-${slug(b.id)}`, x: '' });
    }
  }
  return out;
}
