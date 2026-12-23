import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: 320, height: 900 });
for (const v of process.argv.slice(2)) {
  await p.goto('http://localhost:3100' + v, { waitUntil: 'networkidle0' });
  console.log(v, await p.evaluate(() => {
    const art = document.querySelector('.lesson-wrap');
    const base = document.documentElement.scrollWidth, hits = [];
    for (const e of art.querySelectorAll('*')) { const d = e.style.display; e.style.display = 'none'; const w = document.documentElement.scrollWidth; e.style.display = d; if (w < base && e.children.length < 40) hits.push(`${e.tagName}.${e.className} → ${w}`); }
    return base + '\n  ' + hits.slice(-4).join('\n  ');
  }));
}
await b.close();
