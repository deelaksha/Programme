import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT = process.argv[2];
const views = ['/practice', '/projects', '/learn/projects/vlan-manager', '/learn/practice-networking/hard', '/learn/debugging/finding-a-crash', '/learn/preprocessor/splitting-a-program-into-files', '/learn/files/the-file-position', '/learn/dynamic-memory/calloc-and-realloc', '/ref/tools/backtrace', '/'];
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const bad = []; let n = 0;
for (const theme of ['light', 'dark']) for (const w of [320, 768, 1366, 1920]) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: 900 });
  await p.evaluateOnNewDocument(t => localStorage.setItem('clearn:theme', t), theme);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  for (const v of views) {
    await p.goto('http://localhost:3100' + v, { waitUntil: 'networkidle0', timeout: 60000 }); n++;
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 1) bad.push(`${theme} ${w} ${v}: overflow ${over}px ` + await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('pre,.code-scroll,.ct-cells,table,.table-wrap')).slice(0, 3).map(e => e.tagName + '.' + e.className).join(' | ')));
    if (w === 320 || w === 1920) await p.screenshot({ path: `${OUT}/${theme}-${w}-${v.replace(/\W+/g, '_')}.png` });
  }
  if (errs.length) bad.push(`${theme} ${w}: ${errs.slice(0, 3).join(' / ')}`);
  await p.close();
}
await b.close();
console.log(`${n} page views; ${bad.length ? 'PROBLEMS:\n' + bad.join('\n') : 'no overflow, no console errors'}`);
