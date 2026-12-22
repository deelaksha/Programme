import { LESSONS, type Block } from './lessons';
import { lessonParts, partHref } from './parts';

export type TypeEntry = {
  name: string;
  kind: 'char' | 'int' | 'float' | 'bool' | 'void';
  bytes: number;
  range: string;
  printf: string;
  href: string;
};

export type TypeFamily = { title: string; blurb: string; types: TypeEntry[] };

type Card = Extract<Block, { t: 'typecard' }>;

const FAMILY: Record<string, [string, string]> = {
  char: ['Characters', 'One byte each: letters, tiny numbers and raw bytes.'],
  int: ['Signed integers', 'Whole numbers that can be negative, in four sizes.'],
  unsigned: ['Unsigned integers', 'Whole numbers from 0 upwards, reaching twice as high.'],
  stdint: ['Exact-width integers', 'Same size on every system, from <stdint.h>.'],
  float: ['Floating point', 'Numbers with a decimal point, in three precisions.'],
  bool: ['Boolean', 'True or false.'],
};

/** Every data type that has its own page, grouped by family, plus a few related types. */
export function typeFamilies(): TypeFamily[] {
  const families: TypeFamily[] = [];
  for (const lesson of LESSONS) {
    if (!FAMILY[lesson.id]) continue;
    const types: TypeEntry[] = [];
    for (const part of lessonParts(lesson)) {
      for (const { b } of part.blocks) {
        if (b.t !== 'typecard') continue;
        const c = b as Card;
        types.push({ name: c.name, kind: c.kind, bytes: c.bytes, range: c.range, printf: c.printf, href: partHref(lesson.id, part.slug) });
      }
    }
    families.push({ title: FAMILY[lesson.id][0], blurb: FAMILY[lesson.id][1], types });
  }
  families.push({
    title: 'Other types', blurb: 'Related types you will meet alongside the basic ones.',
    types: [
      { name: 'void', kind: 'void', bytes: 0, range: 'no values at all', printf: '–', href: partHref('void', 'introduction') },
      { name: 'size_t', kind: 'int', bytes: 8, range: '0 to about 1.84 × 10¹⁹', printf: '%zu', href: partHref('stdint', 'size-t-the-type-of-sizes') },
      { name: 'double _Complex', kind: 'float', bytes: 16, range: 'two doubles: real + imaginary', printf: 'creal / cimag', href: partHref('float', 'complex-numbers') },
    ],
  });
  return families;
}
