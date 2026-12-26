import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: +process.argv[3] || 375, height: 800 });
const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 1500)); });
await p.goto(process.argv[2], { waitUntil: 'networkidle0', timeout: 120000 });
console.log(await p.evaluate(() => {
  const clipped = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
  return [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !clipped(e)).slice(0, 8).map(e => `${e.tagName}.${String(e.className).split(' ').join('.')} w=${Math.round(e.getBoundingClientRect().width)}`).join('\n');
}));
for (const e of errs) console.log('ERR', e);
await b.close();
