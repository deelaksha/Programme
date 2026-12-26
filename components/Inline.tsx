import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { CONCEPTS, type Concept } from '@/lib/conceptIndex';

const KIND: [RegExp, string][] = [
  [/^(signed |unsigned )?char$/, 't-char'],
  [/^(_Bool|bool|true|false)$/, 't-bool'],
  [/^(float|double|long double)$/, 't-float'],
  [/^void( \*)?$/, 't-void'],
  [/^((unsigned |signed )?(short|int|long|long long)( int)?|unsigned|u?int(8|16|32|64)_t|size_t)$/, 't-int'],
];

/** How a concept's name is shown when a link has no label of its own. */
export function conceptLabel(c: Concept) {
  if (c.kind === 'fn') return `${c.title.split(/,\s*/)[0]}()`;
  return c.title;
}
const isCodeLike = (c: Concept) => c.kind !== 'concept' && c.kind !== 'lesson';

/** A link to the one place a concept is explained. */
export function XRef({ id, label }: { id: string; label?: string }) {
  const c = CONCEPTS[id];
  if (!c) return <span className="xref missing" title={`Unknown concept: ${id}`}>{label ?? id}</span>;
  const text = label ?? conceptLabel(c);
  return (
    <Link href={c.href} className={`xref ${isCodeLike(c) && !label ? 'code' : ''}`} title={`Explained in detail: ${c.title}`}>
      {text}<span className="xref-arrow" aria-hidden>↗</span>
    </Link>
  );
}

/** Renders a tiny markdown subset: `code`, **bold**, *italic*, concept links [[id]] / [[id|label]], source links [text](https://…) and site links [text](/path). */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s)]+|\/[^\s)]*)\)|\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|\*\*([^*]+)\*\*|(?<![\w)\]])\*(?=[^\s*])([^*`]*?[^\s*`])\*(?!\w)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={k++}>{text.slice(last, m.index)}</Fragment>);
    if (m[1] !== undefined) out.push(<code key={k++} className={`ic ${KIND.find(([re]) => re.test(m![1]))?.[1] ?? ''}`}>{m[1]}</code>);
    else if (m[2] !== undefined) out.push(m[3].startsWith('/')
      ? <Link key={k++} href={m[3]} className="xref">{m[2]}</Link>
      : <a key={k++} href={m[3]} className="xref" rel="noreferrer" target="_blank">{m[2]}<span className="xref-arrow" aria-hidden>↗</span></a>);
    else if (m[4] !== undefined) out.push(<XRef key={k++} id={m[4]} label={m[5]} />);
    else if (m[6] !== undefined) out.push(<strong key={k++}>{m[6]}</strong>);
    else out.push(<em key={k++}>{m[7]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return <>{out}</>;
}
