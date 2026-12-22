import { Fragment, type ReactNode } from 'react';

const KIND: [RegExp, string][] = [
  [/^(signed |unsigned )?char$/, 't-char'],
  [/^(_Bool|bool|true|false)$/, 't-bool'],
  [/^(float|double|long double)$/, 't-float'],
  [/^void( \*)?$/, 't-void'],
  [/^((unsigned |signed )?(short|int|long|long long)( int)?|unsigned|u?int(8|16|32|64)_t|size_t)$/, 't-int'],
];

/** Renders a tiny markdown subset: `code`, **bold**, *italic*. */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={k++}>{text.slice(last, m.index)}</Fragment>);
    if (m[1] !== undefined) out.push(<code key={k++} className={`ic ${KIND.find(([re]) => re.test(m![1]))?.[1] ?? ''}`}>{m[1]}</code>);
    else if (m[2] !== undefined) out.push(<strong key={k++}>{m[2]}</strong>);
    else out.push(<em key={k++}>{m[3]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return <>{out}</>;
}
