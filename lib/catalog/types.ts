import type { Block } from '../lessons';

/** One card in a catalogue, and the page it opens. */
export type CatalogItem = {
  /** URL-safe id, unique inside its catalogue, e.g. "stdio-h", "d", "long-long". */
  slug: string;
  /** Shown large in monospace on the card and page, e.g. "<stdio.h>", "%d", "sizeof", "\\n". */
  name: string;
  /** One sentence for the card. Inline markdown allowed: `code`, **bold**, *italic*. */
  summary: string;
  /** Key facts as [label, value] pairs, shown on the card (first 3) and the page (all). Keep values short. */
  facts: [string, string][];
  /** Page content, rendered with the same blocks as the lessons. */
  body: Block[];
};

export type CatalogFamily = { title: string; blurb: string; items: CatalogItem[] };

export type Catalog = {
  id: string;
  title: string;
  /** lucide-react icon name, registered in components/icons.tsx */
  icon: string;
  /** accent colour, hex */
  color: string;
  blurb: string;
  families: CatalogFamily[];
};
