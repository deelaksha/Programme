import puppeteer from 'puppeteer-core';
const [url, w] = [process.argv[2], +(process.argv[3] ?? 375)];
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: w, height: 900 });
await p.goto('http://localhost:3100' + url, { waitUntil: 'networkidle0' });
console.log(await p.evaluate(() => {
  const clipped = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
  const e = [...document.querySelectorAll('body *')].find(e => e.getBoundingClientRect().right > innerWidth + 1 && !clipped(e));
  if (!e) return 'none (scrollWidth ' + document.documentElement.scrollWidth + ')';
  const path = []; for (let a = e; a && a !== document.body; a = a.parentElement) path.push(`${a.tagName}.${String(a.className).split(' ')[0]}:${Math.round(a.getBoundingClientRect().width)}`);
  return path.join(' < ');
}));
await b.close();
