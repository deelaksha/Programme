// Fast route check: every sitemap URL at two widths, in parallel tabs. Same checks as the first two in site.mjs.
//   BASE=http://localhost:3100 [BROWSER=firefox] [TABS=8] [WIDTHS=1366,375] [THEME=dark] node tests/e2e/crawl.mjs
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const BASE = process.env.BASE ?? 'http://localhost:3100';
const TABS = +(process.env.TABS ?? 8);
const WIDTHS = (process.env.WIDTHS ?? '1366,375').split(',').map(Number);
const browser = await puppeteer.launch(process.env.BROWSER === 'firefox'
  ? { browser: 'firefox', executablePath: ['/snap/firefox/current/usr/lib/firefox/firefox', '/usr/bin/firefox'].find(f => fs.existsSync(f)) }
  : { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const jobs = routes.flatMap(r => WIDTHS.map(w => ({ r, w })));
const problems = [], anchors = new Map(), links = new Map();
let next = 0, done = 0;
async function worker() {
  const p = await browser.newPage();
  if (process.env.THEME) await p.evaluateOnNewDocument(t => localStorage.setItem('clearn:theme', t), process.env.THEME);
  let errors = [];
  p.on('pageerror', e => errors.push(String(e.message).slice(0, 120)));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 120)); });
  while (next < jobs.length) {
    const { r, w } = jobs[next++];
    await p.setViewport({ width: w, height: 900 });
    errors = [];
    try {
      const res = await p.goto(BASE + r, { waitUntil: 'networkidle0', timeout: 60000 });
      if (![200, 304].includes(res.status())) problems.push(`${r} @${w}: HTTP ${res.status()}`);
      const info = await p.evaluate(() => ({
        h1: document.querySelectorAll('h1').length, overflow: document.documentElement.scrollWidth - innerWidth,
        ids: [...document.querySelectorAll('[id]')].map(e => e.id), links: [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')),
        unnamed: [...document.querySelectorAll('button, a[href]')].filter(e => !(e.getAttribute('aria-label') || e.innerText.trim() || e.getAttribute('title'))).length,
      }));
      if (info.h1 !== 1) problems.push(`${r} @${w}: ${info.h1} h1 elements`);
      if (info.overflow > 0) problems.push(`${r} @${w}: ${info.overflow}px wider than the screen`);
      if (info.unnamed) problems.push(`${r} @${w}: ${info.unnamed} unnamed buttons/links`);
      if (errors.length) problems.push(`${r} @${w}: ${errors.join(' | ')}`);
      if (!anchors.has(r)) { anchors.set(r, new Set(info.ids)); for (const h of info.links) if (!links.has(h)) links.set(h, r); }
    } catch (e) { problems.push(`${r} @${w}: ${String(e.message).slice(0, 120)}`); }
    if (++done % 200 === 0) console.error(`${done}/${jobs.length}`);
  }
  await p.close();
}
const t0 = Date.now();
await Promise.all(Array.from({ length: TABS }, worker));
for (const [href, from] of links) {
  const [path, hash] = href.split('#'); const po = path.split('?')[0] || from;
  if (po === '/search-index.json') continue;
  if (!anchors.has(po)) { problems.push(`${from} → ${href}: no such page`); continue; }
  if (hash && !anchors.get(po).has(decodeURIComponent(hash))) problems.push(`${from} → ${href}: no element #${hash}`);
}
await browser.close();
console.log(`${routes.length} routes × ${WIDTHS.join('/')} px, ${links.size} distinct links, ${Math.round((Date.now() - t0) / 1000)} s`);
console.log(problems.length ? `FAIL ${problems.length} problems\n` + problems.slice(0, 60).join('\n') : 'ok   no problems');
process.exit(problems.length ? 1 : 0);
