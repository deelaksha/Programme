import { CATALOGS, flatItems, itemHref } from './catalog';
import { LESSONS, type Block } from './lessons';
import { lessonParts, partHref } from './parts';
import type { Entry, Kind } from './search';
import { plainText, slug } from './slug';
import { typeFamilies } from './typeIndex';
import { exerciseHref } from './practiceIndex';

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

/** Readable names of the interactive labs, for search. */
const VISUAL_TITLE: Record<string, string> = {
  pipeline: 'Compilation pipeline', mainAnatomy: 'Anatomy of main', sizes: 'Type sizes', bits: 'Bits and bytes', float: 'Floating-point bits',
  ascii: 'ASCII table', family: 'Type family', printfTrace: 'How printf works, step by step', scanfTrace: 'How scanf reads input, step by step',
  fgetsTrace: 'How fgets reads a line, step by step', numberBases: 'Number base converter', memoryBytes: 'Bytes in memory', twosComplement: "Two's complement lab",
  rangeBuilder: 'Integer range builder', intMachine: 'Integer arithmetic machine', conversionLab: 'Type conversion lab', includeTrace: 'How #include works',
  floatEncode: 'Floating-point encoder', bitwiseLab: 'Bitwise operator lab', exprLab: 'Expression evaluator', inputLab: 'Input buffer lab',
};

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
        if (b.t === 'exercise') out.push({ k: 'Exercise', t: b.title, s: `${where}${b.level ? ` · ${b.level}` : ''}`, h: exerciseHref(l.id, b.id), x: plainText(b.task).toLowerCase() });
        if (b.t === 'quiz') out.push({ k: 'Quiz', t: b.title, s: where, h: `${href}#quiz-${b.id.replace(/[^a-z0-9]+/gi, '-')}`, x: b.questions.map(q => plainText(q.q)).join('\n').toLowerCase() });
        if (b.t === 'trace' || b.t === 'expand' || b.t === 'files' || b.t === 'tool')
          out.push({ k: 'Lab', t: b.title, s: `${where} · ${b.t === 'trace' ? 'step-through trace' : b.t === 'expand' ? 'preprocessor output' : b.t === 'files' ? 'multi-file build' : 'recorded tool session'}`, h: href, x: plainText(b.explain ?? '').toLowerCase() });
        if (b.t === 'visual') out.push({ k: 'Lab', t: VISUAL_TITLE[b.name] ?? b.name, s: `${where} · interactive lab`, h: href, x: '' });
      }
      if (l.id === 'projects' && /^Project \d+: /.test(p.title))
        out.push({ k: 'Project', t: p.title.replace(/^Project \d+: /, ''), s: `Guided projects · ${p.title.match(/^Project \d+/)![0]}`, h: href, x: textOf(blocks.filter(x => x.t === 'p').slice(0, 1)) });
    }
  }
  // Every data-type card, including the ones without a lesson card of their own (void, size_t, double _Complex).
  for (const f of typeFamilies()) for (const t of f.types)
    if (!out.some(e => e.k === 'Data type' && e.t === t.name)) out.push({ k: 'Data type', t: t.name, s: `${t.bytes} byte${t.bytes === 1 ? '' : 's'} on x86-64 · printf ${t.printf}`, h: t.href, n: t.name.replace(/\s+/g, '-') + ' ' + t.name, x: '' });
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
