import { CATALOG as escapes } from './escapes';
import { CATALOG as functions } from './functions';
import { CATALOG as headers } from './headers';
import { CATALOG as keywords } from './keywords';
import { CATALOG as operators } from './operators';
import { CATALOG as specifiers } from './specifiers';
import { CATALOG as tools } from './tools';
import type { Catalog, CatalogItem } from './types';

/** Reference catalogues, in sidebar order (the data-types catalogue lives at /types). */
export const CATALOGS: Catalog[] = [functions, headers, specifiers, operators, keywords, escapes, tools];

export const catalogHref = (c: string) => `/ref/${c}`;
export const itemHref = (c: string, item: string) => `/ref/${c}/${item}`;

export function findCatalog(id: string) {
  return CATALOGS.find(c => c.id === id);
}

/** All items of a catalogue in display order, each with its family title. */
export function flatItems(c: Catalog): (CatalogItem & { family: string })[] {
  return c.families.flatMap(f => f.items.map(it => ({ ...it, family: f.title })));
}
