import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const seen = new Map();
for (const theme of ['light', 'dark']) for (const u of ['/', '/learn/headers', '/learn/memory/byte-order-endianness', '/learn/main/the-return-value-exit-status', '/ref/functions', '/ref/functions/printf', '/learn/types-overview/complete-reference-table', '/learn/conversions/conversion-lab', '/types']) {
  const p = await b.newPage();
  await p.setViewport({ width: 1366, height: 900 });
  await p.evaluateOnNewDocument(t => localStorage.setItem('clearn:theme', t), theme);
  await p.goto(process.env.BASE + u, { waitUntil: 'networkidle0' });
  await p.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['color-contrast'] })).violations.flatMap(v => v.nodes.map(n => ({ t: n.target.join(' '), cls: document.querySelector(n.target[0])?.className?.toString?.() ?? '', d: n.any[0]?.data }))));
  for (const n of r) { const k = `${theme} ${n.cls || n.t} fg=${n.d?.fgColor} bg=${n.d?.bgColor} ${n.d?.contrastRatio} size=${n.d?.fontSize}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
  await p.close();
}
for (const [k, v] of [...seen].sort()) console.log(v, k.slice(0, 200));
await b.close();
