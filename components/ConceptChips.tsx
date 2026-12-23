'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { Link2 } from 'lucide-react';
import { CODE_MATCH, CONCEPTS } from '@/lib/conceptIndex';
import { conceptLabel } from './Inline';

const ORDER = ['hdr', 'fn', 'type', 'kw', 'fmt'];

/** printf/scanf conversion -> format-specifier page slug */
function specSlugs(spec: string): string[] {
  const m = /^%([-+ #0]*)(\*|\d+)?(?:\.(\*|\d*))?(hh|h|ll|l|L|z|j|t)?([diouxXfFeEgGaAcspn%])$/.exec(spec);
  if (!m) return [];
  const [, flags, width, prec, len = '', conv] = m;
  const out: string[] = [];
  if (conv === '%') return ['percent'];
  if ('di'.includes(conv)) out.push(len === 'l' || len === 'll' ? 'ld-lld' : len.startsWith('h') ? 'hd-hhd' : 'd-i');
  else if (conv === 'u') out.push(len === 'z' ? 'zu' : len === 'l' || len === 'll' ? 'ld-lld' : len.startsWith('h') ? 'hd-hhd' : 'u');
  else if ('xX'.includes(conv)) out.push('x');
  else if (conv === 'o') out.push('o');
  else if ('fF'.includes(conv)) out.push(len === 'L' ? 'lf-long-double' : 'f');
  else if ('eE'.includes(conv)) out.push(len === 'L' ? 'lf-long-double' : 'e');
  else if ('gG'.includes(conv)) out.push(len === 'L' ? 'lf-long-double' : 'g');
  else if ('aA'.includes(conv)) out.push('a');
  else if (conv === 'c') out.push('c');
  else if (conv === 's') out.push('s');
  else if (conv === 'p') out.push('p');
  if (flags.includes('-')) out.push('left-align');
  if (flags.includes('0')) out.push('zero-pad');
  if (flags.includes('+')) out.push('plus-sign');
  if (width === '*' || prec === '*') out.push('star');
  else if (width) out.push('width');
  if (prec !== undefined && prec !== '*') out.push('precision');
  return out;
}

/** Finds the concepts an example's code uses, so each can link to the page that explains it. */
export function findConcepts(code: string): string[] {
  // main's own signature is not interesting
  let rest = code.replace(/\bint\s+main\s*\([^)]*\)/g, ' ').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
  const strings = [...rest.matchAll(/"(?:[^"\\\n]|\\.)*"/g)].map(m => m[0]);
  rest = rest.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, ' ');
  const found = new Set<string>();
  for (const [src, id] of CODE_MATCH) {
    const re = new RegExp(src, 'g');
    if (re.test(rest)) { found.add(id); rest = rest.replace(new RegExp(src, 'g'), ' '); }
  }
  for (const s of strings) for (const m of s.matchAll(/%[-+ #0]*(?:\*|\d+)?(?:\.(?:\*|\d*))?(?:hh|h|ll|l|L|z|j|t)?[diouxXfFeEgGaAcspn%]/g))
    for (const sl of specSlugs(m[0])) if (CONCEPTS[`fmt:${sl}`]) found.add(`fmt:${sl}`);
  return [...found].sort((a, b) => ORDER.indexOf(a.split(':')[0]) - ORDER.indexOf(b.split(':')[0]));
}

export function ConceptChips({ code }: { code: string }) {
  const path = usePathname();
  const ids = useMemo(() => findConcepts(code).filter(id => CONCEPTS[id].href.split('#')[0] !== path), [code, path]);
  if (!ids.length) return null;
  return (
    <div className="chips-used">
      <span className="chips-used-label"><Link2 size={14} /> Explained elsewhere:</span>
      {ids.map(id => (
        <Link key={id} href={CONCEPTS[id].href} className={`chip-used k-${id.split(':')[0]}`} title={`Open the full explanation of ${CONCEPTS[id].title}`}>
          {conceptLabel(CONCEPTS[id])}
        </Link>
      ))}
    </div>
  );
}
