'use client';

import type { Block } from '@/lib/lessons';
import { BlockView } from './LessonView';

/** Renders a reference item's blocks. Examples use their stable `id` (the key in lib/expected.ts). */
export function RefItemBody({ ownerId, keyPrefix, blocks }: { ownerId: string; keyPrefix: string; blocks: Block[] }) {
  let n = 0;
  return (
    <>
      {blocks.map((b, i) => {
        if (b.t === 'example' && !b.edge) n++;
        return <BlockView key={i} b={b} id={b.t === 'example' ? b.id : `${keyPrefix}-${i}`} lessonId={ownerId} n={n} showHint={b.t === 'example' && n === 1} />;
      })}
    </>
  );
}
