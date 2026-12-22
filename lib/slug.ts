/** Turns a heading into a URL anchor id, e.g. "What is inside a header?" -> "what-is-inside-a-header". */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
