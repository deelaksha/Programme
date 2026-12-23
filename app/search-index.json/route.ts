import { buildSearchIndex } from '@/lib/searchIndex';

// Built once at build time and served as a static file; the search dialog downloads it on first use.
export const dynamic = 'force-static';

export function GET() {
  return Response.json(buildSearchIndex());
}
