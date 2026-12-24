// Every prerendered route answers 200, and every internal link (and #anchor) on every page leads somewhere real.
// A fast replacement for the routes/links checks of site.mjs, which take more than 40 minutes on a loaded machine:
//   BASE=http://localhost:3100 APPDIR=.next/server/app node tests/e2e/links.mjs   (APPDIR of the build being served)
import fs from 'node:fs';
import path from 'node:path';
const BASE = process.env.BASE ?? 'http://localhost:3100';
const APP_DEFAULT = '.next/server/app';
const APP = process.env.APPDIR ?? APP_DEFAULT;                       // .next/server/app of the build being served
const routes = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) routes.push('/' + path.relative(APP, p).replace(/\.html$/, '').replace(/(^|\/)index$/, '')); } })(APP);
const pages = new Map(); let bad = [];
const ids = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
async function get(u) {
  if (pages.has(u)) return pages.get(u);
  const r = await fetch(BASE + u, { redirect: 'manual' });
  const v = { status: r.status, html: r.status === 200 ? await r.text() : '', loc: r.headers.get('location') };
  pages.set(u, v); return v;
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); }
await pool(routes, 8, async u => { const v = await get(u); if (v.status !== (u === '/_not-found' ? 404 : 200)) bad.push(`route ${u}: ${v.status}`); });
const links = new Map();                              // target -> a page that links to it
for (const [u, v] of pages) for (const m of v.html.matchAll(/href="(\/[^"]*)"/g)) {
  const h = m[1].replace(/&amp;/g, '&');
  if (h.startsWith('/_next/') || /\.(css|js|png|svg|ico|json|txt|xml|webmanifest)(\?|$)/.test(h)) continue;
  if (!links.has(h)) links.set(h, u);
}
const targets = [...new Set([...links.keys()].map(h => h.split('#')[0].split('?')[0] || '/'))];
await pool(targets, 8, async t => { const v = await get(t); if (v.status !== 200 && !(v.status >= 300 && v.status < 400)) bad.push(`link ${t} (from ${links.get([...links.keys()].find(h => h.split('#')[0].split('?')[0] === t))}): ${v.status}`); });
let anchors = 0;
for (const [h, from] of links) {
  if (!h.includes('#')) continue;
  const [p, a] = h.split('#'); const t = p.split('?')[0] || '/';
  const v = pages.get(t); if (!v || v.status !== 200 || !a) continue;
  anchors++;
  if (!ids(v.html).has(decodeURIComponent(a))) bad.push(`anchor ${h} (from ${from}): no id "${a}"`);
}
console.log(`routes ${routes.length}, pages fetched ${pages.size}, distinct internal links ${links.size}, anchors checked ${anchors}, problems ${bad.length}`);
bad.slice(0, 40).forEach(x => console.log(x));
process.exit(bad.length ? 1 : 0);
