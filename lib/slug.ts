/** Turns a heading into a URL anchor id, e.g. "What is inside a header?" -> "what-is-inside-a-header". */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Inline markup as plain text: [[id|label]] becomes label, [[id]] becomes the id name, and code, bold and italic markers are dropped. */
export function plainText(s: string) {
  return s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[(?:[a-z]+:)?([^\]]+)\]\]/g, (_, id: string) => id.replace(/-/g, ' '))
    .replace(/\[([^\]]+)\]\(https:\/\/[^\s)]+\)/g, '$1')
    .replace(/\*\*|`/g, '')
    .replace(/(^|\W)\*(\S[^*]*)\*/g, '$1$2');
}
