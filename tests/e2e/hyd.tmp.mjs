import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage();
p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 3000)); });
await p.goto(process.argv[2], { waitUntil: 'networkidle0', timeout: 120000 });
await b.close();
