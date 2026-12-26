import puppeteer from 'puppeteer-core';
const [,, base, out, ...paths] = process.argv;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push(String(e)));
for (const spec of paths) {
  const [path, w] = spec.split('@'); const width = +(w || 1366);
  await p.setViewport({ width, height: 900 });
  await p.goto(base + path, { waitUntil: 'networkidle0', timeout: 120000 });
  const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const name = (path.replace(/\W+/g, '_') || 'home') + '_' + width + '.png';
  await p.screenshot({ path: `${out}/${name}` });
  console.log(name, 'overflow', over);
}
console.log('console errors:', errs.length, errs.slice(0, 5).join('\n'));
await b.close();
