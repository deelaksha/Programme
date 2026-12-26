// Browser tests for the whole site.
//   npm run build && npx next start -p 3100 &
//   BASE=http://localhost:3100 npm run e2e                 (Chrome)
//   BASE=http://localhost:3100 BROWSER=firefox npm run e2e (Firefox)
// Uses the installed browser (CHROME / FIREFOX env vars override the paths). Writes tests/e2e/results.json.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? 'http://localhost:3100';
const BROWSER = process.env.BROWSER ?? 'chrome';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await puppeteer.launch(BROWSER === 'firefox'
  ? { browser: 'firefox', executablePath: process.env.FIREFOX ?? ['/snap/firefox/current/usr/lib/firefox/firefox', '/usr/lib/firefox/firefox', '/usr/bin/firefox'].find(f => fs.existsSync(f)) }
  : { executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const results = [];
let failed = 0;
async function check(name, fn) {
  if (ONLY && !ONLY.some(o => name.startsWith(o))) return;
  const t0 = Date.now();
  try {
    const info = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, info });
    console.log(`ok   ${name}${info ? `  ${typeof info === 'string' ? info : JSON.stringify(info)}` : ''}`);
  } catch (e) {
    failed++;
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e?.stack ?? e) });
    console.log(`FAIL ${name}\n     ${String(e?.message ?? e).split('\n').join('\n     ')}`);
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page({ width = 1366, height = 900, theme, storage } = {}) {
  const p = await browser.newPage();
  await p.setViewport({ width, height });
  const init = { theme, storage };
  await p.evaluateOnNewDocument(({ theme, storage }) => {
    try {
      if (sessionStorage.getItem('e2e-init')) return;          // only before the first load of this tab
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      if (theme) localStorage.setItem('clearn:theme', theme);
      for (const [k, v] of Object.entries(storage ?? {})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    } catch { /* storage blocked */ }
  }, init);
  p.errors = [];
  p.on('pageerror', e => p.errors.push(`pageerror: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) p.errors.push(`console: ${m.text().slice(0, 200)}`); });
  return p;
}
const go = async (p, url) => {
  const r = await p.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 60000 });
  await p.waitForFunction(() => document.readyState === 'complete');
  return r;
};
const text = (p, sel) => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' ').trim());
const progressOf = p => p.evaluate(() => JSON.parse(localStorage.getItem('clearn:progress:v3') ?? 'null'));

/* ───────── every route ───────── */

const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
const ROUTES = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const anchors = new Map();   // path -> ids on the page
const links = new Map();     // href -> first page linking to it

await check(`routes: ${ROUTES.length} pages load at 1366 and 375 px with no errors or overflow`, async () => {
  assert(ROUTES.length > 300, `sitemap has only ${ROUTES.length} URLs`);
  const wide = await page(), narrow = await page({ width: 375, height: 800 });
  const problems = [];
  for (const r of ROUTES) {
    for (const p of [wide, narrow]) {
      p.errors = [];
      const res = await go(p, r);
      const w = p === wide ? 1366 : 375;
      if (res.status() !== 200 && res.status() !== 304) problems.push(`${r} @${w}: HTTP ${res.status()}`);   // 304: served from cache on the second width
      const info = await p.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        overflow: document.documentElement.scrollWidth - innerWidth,
        ids: [...document.querySelectorAll('[id]')].map(e => e.id),
        links: [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')),
        unnamed: [...document.querySelectorAll('button, a[href]')].filter(e => !(e.getAttribute('aria-label') || e.innerText.trim() || e.getAttribute('title'))).length,
      }));
      if (info.h1 !== 1) problems.push(`${r} @${w}: ${info.h1} h1 elements`);
      if (info.overflow > 0) problems.push(`${r} @${w}: page is ${info.overflow}px wider than the screen`);
      if (info.unnamed) problems.push(`${r} @${w}: ${info.unnamed} buttons/links without an accessible name`);
      if (p.errors.length) problems.push(`${r} @${w}: ${p.errors.join(' | ')}`);
      if (p === wide) {
        anchors.set(r, new Set(info.ids));
        for (const h of info.links) if (!links.has(h)) links.set(h, r);
      }
    }
  }
  await wide.close(); await narrow.close();
  assert(!problems.length, problems.slice(0, 30).join('\n') + (problems.length > 30 ? `\n… and ${problems.length - 30} more` : ''));
  return `${ROUTES.length * 2} loads`;
});

await check('links: every internal link and #anchor leads to a real place', async () => {
  const bad = [];
  for (const [href, from] of links) {
    const [p, hash] = href.split('#');
    const pathOnly = p.split('?')[0] || from;
    if (pathOnly === '/search-index.json') continue;
    if (!anchors.has(pathOnly)) { bad.push(`${from} → ${href}: no such page`); continue; }
    if (hash && !anchors.get(pathOnly).has(decodeURIComponent(hash))) bad.push(`${from} → ${href}: no element #${hash}`);
  }
  assert(!bad.length, bad.slice(0, 30).join('\n'));
  return `${links.size} distinct links`;
});

await check('404: an unknown page says so and offers a way back', async () => {
  const p = await page();
  const r = await go(p, '/learn/no-such-lesson');
  assert(r.status() === 404, `status ${r.status()}`);
  assert(/does not exist/.test(await text(p, 'h1')), 'no not-found heading');
  await p.close();
});

/* ───────── reading order ───────── */

await check('navigation: Next from the first page visits every page once, in order; Previous walks it back', async () => {
  const p = await page();
  const lessonPaths = ROUTES.filter(r => /^\/learn\/[^/]+\/[^/]+$/.test(r));
  const seen = [];
  await go(p, lessonPaths[0]);
  // a client-side navigation changes the URL before the new page renders: wait until the pager belongs to the new
  // page (its cards point elsewhere than the link just followed) before reading or clicking it
  const settled = (sel, from) => p.waitForFunction((sel, from) => { const a = document.querySelector(sel); return !a || a.getAttribute('href') !== from; }, { timeout: 30000 }, sel, from);
  const follow = async (sel, href) => { await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.$eval(sel, a => a.click())]); await settled(sel, href); };
  for (let i = 0; i < 2000; i++) {
    seen.push(new URL(p.url()).pathname);
    const next = await p.$('.pager .pager-card.next');
    const href = next && await next.evaluate(a => a.getAttribute('href'));
    if (!href || !href.startsWith('/learn/')) break;   // the course-end card links home
    if (/^\/learn\/[^/]+$/.test(href)) { await go(p, href); await p.click('.hub-row'); await p.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}); continue; }
    await follow('.pager .pager-card.next', href);
  }
  assert(seen.length === lessonPaths.length, `visited ${seen.length} of ${lessonPaths.length} pages`);
  assert(new Set(seen).size === seen.length, 'a page was visited twice');
  assert(JSON.stringify(seen) === JSON.stringify(lessonPaths), 'order differs from the sitemap (manifest) order');
  const back = [];
  for (let i = 0; i < 2000; i++) {
    back.push(new URL(p.url()).pathname);
    const prev = await p.$('.pager .pager-card:not(.next)[href]');
    const href = prev && await prev.evaluate(a => a.getAttribute('href'));
    if (!href) break;
    if (/^\/learn\/[^/]+$/.test(href)) { await go(p, href); const rows = await p.$$('.hub-row'); await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), rows.at(-1).click()]); continue; }
    await follow('.pager .pager-card:not(.next)[href]', href);
  }
  assert(JSON.stringify(back) === JSON.stringify([...lessonPaths].reverse()), `backwards walk differs after ${back.findIndex((x, i) => x !== [...lessonPaths].reverse()[i])} pages`);
  await p.close();
  return `${seen.length} pages each way`;
});

await check('numbering: visible example numbers start at 1 and have no gaps in every lesson', async () => {
  const p = await page();
  const bad = [];
  for (const hub of ROUTES.filter(r => /^\/learn\/[^/]+$/.test(r))) {
    const pages = ROUTES.filter(r => r.startsWith(hub + '/'));
    const nums = [];
    for (const r of pages) { await go(p, r); nums.push(...(await p.$$eval('.example-n', es => es.map(e => e.innerText)))); }
    const n = nums.filter(t => /^Example \d+/i.test(t)).map(t => +t.match(/\d+/)[0]);
    if (n.join() !== n.map((_, i) => i + 1).join()) bad.push(`${hub}: ${n.slice(0, 8).join(',')}`);
  }
  assert(!bad.length, bad.join('\n'));
  await p.close();
});

/* ───────── conversion lab ───────── */

await check('conversion lab: the four production cases and the boundaries', async () => {
  const p = await page();
  await go(p, '/learn/conversions/conversion-lab');
  const run = async (from, val, to) => {
    const [a, b] = await p.$$('.trace-inputs select');
    await a.select(from); await b.select(to);
    const inp = await p.$('.trace-inputs input');
    await inp.click({ clickCount: 3 }); await p.keyboard.press('Backspace'); await inp.type(val);
    await sleep(100);
    return p.$eval('#conv-result', e => e.innerText.replace(/\s+/g, ' '));
  };
  const cases = [
    [['signed char', '-1', 'unsigned int'], /= 4294967295 .*modulo 2\^32.*value changes/, /value is kept/],
    [['double', '9223372036854775808', 'long long'], /undefined behaviour.*no defined result/, /= 9223372036854775808 [A-Za-z]/],
    [['double', '1e20', 'double'], /= 100000000000000000000/, /e\+2\b/],
    [['double', '10000000000000000', 'double'], /= 10000000000000000/, /= 1 /],
    [['int', '16777216', 'float'], /value kept/, null],
    [['int', '16777217', 'float'], /= 16777216 .*rounded/, null],
    [['double', '-0.5', 'unsigned int'], /= 0\b/, null],
    [['double', 'nan', 'int'], /undefined behaviour/, null],
    [['double', '12abc', 'int'], /Type a number/, null],
  ];
  const bad = [];
  for (const [args, want, not] of cases) {
    const out = await run(...args);
    if (!want.test(out) || (not && not.test(out))) bad.push(`${args.join(' ')}: ${out.slice(0, 300)}`);
  }
  assert(!bad.length, bad.join('\n'));
  await p.close();
  return `${cases.length} cases`;
});

/* ───────── progress ───────── */

const V2 = { v: 2, visited: ['headers/introduction', 'headers/your-first-program'], completed: ['headers/introduction'], examples: ['headers-16'], visuals: [],
  last: { href: '/ref/functions/printf', title: 'printf · Library functions', at: 1 } };

await check('progress: saved v2 data migrates, keeps completions, and a reference detour does not become the resume point', async () => {
  const p = await page({ storage: { 'clearn:progress:v2': V2 } });
  await go(p, '/');
  const s = await progressOf(p);
  assert(s && s.v === 3, 'not migrated');
  assert(s.completed.includes('headers/introduction') && s.examples.includes('headers-16'), 'lost data');
  assert(await p.evaluate(() => localStorage.getItem('clearn:progress:v2')) === null, 'old key left behind');
  assert(!(await p.$('.continue')), 'a reference card became the course resume point');
  await go(p, '/learn/headers/watching-the-preprocessor-work');
  await go(p, '/ref/functions/fgets');
  assert(/Back to the lesson: .*Watching the preprocessor work/.test(await text(p, '.back-to-lesson')), 'no way back to the lesson');
  await go(p, '/');
  const c = await text(p, '.continue');
  assert(/Watching the preprocessor work/.test(c) && /Last reference card: fgets/.test(c), c);
  await p.reload({ waitUntil: 'networkidle0' });
  assert(JSON.stringify((await progressOf(p)).completed) === JSON.stringify(['headers/introduction']), 'second migration changed data');
  await p.close();
});

await check('progress: opening is not completing; running every example completes; "not complete" survives a reload; counters agree', async () => {
  const p = await page();
  await go(p, '/learn/headers/introduction');
  assert(!(await p.$eval('.page-complete', e => e.classList.contains('done'))), 'opening a page completed it');
  await go(p, '/learn/headers/your-first-program');
  await p.click('.lesson .editor .run');
  await p.waitForSelector('.lesson .out-head', { timeout: 60000 });
  await p.waitForFunction(() => document.querySelector('.page-complete')?.classList.contains('done'), { timeout: 5000 });
  assert(/Completed automatically/.test(await text(p, '.page-complete')), 'no reason given');
  await p.click('.pc-btn');                                   // mark NOT complete
  await p.reload({ waitUntil: 'networkidle0' });
  assert(!(await p.$eval('.page-complete', e => e.classList.contains('done'))), '"not complete" did not survive a reload');
  assert(/marked this page not complete/.test(await text(p, '.page-complete')), 'state not explained');
  assert((await progressOf(p)).examples.includes('headers-16'), 'successful run forgotten');
  await go(p, '/learn/headers');
  const pageCount = await p.$$eval('.hub-row', r => r.length);
  assert(new RegExp(`0 of ${pageCount} pages complete`).test(await text(p, '.hub-progress')), `${pageCount} pages listed: ${await text(p, '.hub-progress')}`);
  assert(/0 of \d+ required pages complete/.test(await text(p, '.side-progress')), await text(p, '.side-progress'));
  await p.close();
});

await check('progress: an intended non-zero exit counts; an edited program that returns 0 is an experiment, not a run of the example; a missing header counts as neither', async () => {
  const p = await page();
  await go(p, '/learn/main/the-return-value-exit-status');
  const editors = await p.$$('.lesson .editor');
  await editors[0].$eval('.run', b => b.click());
  await p.waitForSelector('.lesson .out-head', { timeout: 60000 });
  const badge = await text(p, '.lesson .out-head');
  assert(/exit code 3 \(as intended\)/.test(badge), badge);
  assert((await progressOf(p)).examples.includes('main-20'), 'intended exit 3 not counted');
  await p.evaluate(() => localStorage.removeItem('clearn:progress:v3')); await p.reload({ waitUntil: 'networkidle0' });
  await p.$eval('.lesson .editor textarea', e => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(e, 'int main(void)\n{\n    return 0;\n}\n'); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.click('.lesson .editor .run');
  await p.waitForFunction(() => /exit code 0/.test(document.querySelector('.lesson .out-head')?.innerText ?? ''), { timeout: 60000 });
  assert(!((await progressOf(p))?.examples ?? []).includes('main-20'), 'an unrelated program counted as the example');
  assert(((await progressOf(p))?.experiments ?? []).includes('main-20'), 'a changed program that compiled cleanly and ran was not recorded as an experiment');
  assert(/Experiment recorded/.test(await text(p, '.lesson .output')), 'no experiment message');
  // The same output without its header: gcc 13 still builds it, with a warning. It must not count.
  await go(p, '/learn/headers/your-first-program');
  await p.evaluate(() => localStorage.removeItem('clearn:progress:v3')); await p.reload({ waitUntil: 'networkidle0' });
  await p.$eval('.lesson .editor textarea', e => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(e, e.value.replace('#include <stdio.h>\n', '')); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.click('.lesson .editor .run');
  await p.waitForSelector('.lesson .out-head', { timeout: 60000 });
  const pr = await progressOf(p);
  assert(!(pr?.examples ?? []).includes('headers-16') && !(pr?.experiments ?? []).includes('headers-16'), 'a program with an implicit declaration counted as practice');
  assert(/Not counted as practice/.test(await text(p, '.lesson .output')), 'no explanation why the run does not count');
  await p.close();
});

await check('syntax explorer: a token explains itself in context; changing a part updates the code, the steps and the result', async () => {
  const p = await page();
  await go(p, '/learn/decisions/the-if-statement');
  await p.waitForSelector('.sx .sx-tok', { timeout: 30000 });
  const toks = await p.$$('.sx .sx-tok');
  await toks[0].click();
  assert(/runs the next statement only when/.test(await text(p, '.sx-explain')), 'the if token does not explain itself');
  assert(/true branch/.test(await text(p, '.sx-result')), 'default 7 > 5 is not true');
  await p.select('.sx select[aria-label="Condition operator"]', '=');
  assert(/suggest parentheses/.test(await text(p, '.sx-expect')), 'assignment in a condition not flagged');
  const tok = await p.$$eval('.sx .sx-tok', bs => bs.map(b => b.textContent));
  assert(tok.some(t => t.trim() === '='), 'the statement did not change to =');
  const code = await p.$eval('.sx .editor textarea', e => e.value);
  assert(/if \(a = b\)/.test(code), 'generated program not updated');
  await p.click('.sx .sx-compare button');
  await p.select('.sx select[aria-label="Condition operator"]', '==');
  assert((await p.$$('.sx-compare-grid > div')).length === 2, 'comparison not shown');
  await go(p, '/learn/operators/arithmetic-operators');
  await p.waitForSelector('.sx input[aria-label="Value of b"]', { timeout: 30000 });
  await p.$eval('.sx input[aria-label="Value of b"]', e => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, '0'); e.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.select('.sx select[aria-label="Operator"]', '/');
  assert(/undefined behaviour/.test(await text(p, '.sx-result')), 'division by zero not reported as undefined behaviour');
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

await check('compile and link lab: each scenario shows its stages; a mistake is reported at the stage that catches it', async () => {
  const p = await page();
  await go(p, '/labs/build');
  await p.waitForFunction(() => /Recorded output|Built just now/.test(document.querySelector('.bl')?.innerText ?? ''), { timeout: 30000 });
  assert((await p.$$('.bl-stage')).length === 8, 'not eight stages');
  await p.select('.bl select[aria-label="Scenario"]', 'missing-object');
  await p.waitForFunction(() => document.querySelector('.bl-stage.on')?.textContent?.includes('Linking'), { timeout: 10000 });
  assert(/undefined reference to `add'/.test(await text(p, '.bl-panel')), 'link error not shown');
  assert(await p.$('.bl-stage.st-bad'), 'failing stage not marked');
  await p.select('.bl select[aria-label="Scenario"]', 'correct');
  await p.evaluate(() => [...document.querySelectorAll('.bl-stage')].find(b => /Object files/.test(b.textContent)).click());
  const panel = await text(p, '.bl-panel');
  assert(/U add/.test(panel) && /t clamp/.test(panel), 'nm output missing');
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

await check('practice page: several exercises are shown one at a time, with a list and next/previous', async () => {
  const p = await page();
  await go(p, '/learn/headers/headers-practice-and-assessment');
  await p.waitForSelector('.ex-stepper', { timeout: 30000 });
  assert((await p.$$('.ex-stepper .editor')).length === 1, 'more than one exercise editor shown at once');
  const first = await text(p, '.ex-stepper');
  await p.evaluate(() => [...document.querySelectorAll('.ex-stepper-nav button')].find(b => /Next exercise/.test(b.textContent)).click());
  assert(/Exercise 2 of 4/.test(await text(p, '.ex-stepper-count')), 'did not move to exercise 2');
  assert((await text(p, '.ex-stepper')) !== first, 'exercise did not change');
  await p.close();
});

await check('progress: a new learner on the last page of the course gets no completion award', async () => {
  const p = await page();
  await go(p, '/learn/projects/key-points');   // the last page of the last lesson
  const end = await text(p, '.pager');
  assert(!/Course complete/i.test(end) && /0 of \d+ required pages complete/i.test(end), end);
  await p.close();
});

/* ───────── playground, workspaces, dashboard ───────── */

const setValue = (p, sel, v) => p.$eval(sel, (e, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);

await check('playground: run, live step-by-step recording, stale after an edit, multi-file build, sanitizer, history', async () => {
  const p = await page();
  p.on('dialog', d => d.accept());
  await go(p, '/playground');
  await p.click('.pg-main .editor .run');
  await p.waitForFunction(() => /Hello, world!/.test(document.querySelector('.pg-main .terminal')?.innerText ?? ''), { timeout: 60000 });
  await p.waitForFunction(() => document.querySelectorAll('.pg-side .pg-list')[1]?.innerText.includes('exit 0'));
  // step mode: a live gdb recording of exactly this code
  await p.evaluate(() => [...document.querySelectorAll('.pg-modes .chip')].find(b => /Step by step/.test(b.textContent)).click());
  await p.click('.pg-trace > .run');
  await p.waitForSelector('.pg-trace .codetrace-code', { timeout: 60000 });
  assert(/live gdb recording/.test(await text(p, '.pg-trace')), 'not labelled as a live recording');
  await setValue(p, '.pg-main .editor textarea', '#include <stdio.h>\nint main(void)\n{\n    int a = 4;\n    a *= 2;\n    printf("%d\\n", a);\n    return 0;\n}\n');
  await p.waitForSelector('.pg-trace .ex-stale');
  assert(!(await p.$('.pg-trace .codetrace-code')), 'an old recording is shown for changed code');
  await p.click('.pg-trace > .run');
  await p.waitForFunction(() => document.querySelector('.pg-trace .codetrace-code')?.innerText.includes('a *= 2'), { timeout: 60000 });
  // multi-file
  await p.evaluate(() => [...document.querySelectorAll('.pg-modes .chip')].find(b => /Multi-file/.test(b.textContent)).click());
  await p.evaluate(() => [...document.querySelectorAll('.pg-files button.run')][0].click());
  await p.waitForFunction(() => /calls so far: 2/.test(document.querySelector('.pg-files .terminal')?.innerText ?? ''), { timeout: 60000 });
  // debugging: sanitizers report an out-of-bounds read with its line
  await p.evaluate(() => [...document.querySelectorAll('.pg-modes .chip')].find(b => /Debugging/.test(b.textContent)).click());
  await setValue(p, '.pg-main .editor textarea', '#include <stdio.h>\nint main(void)\n{\n    int a[3] = {1, 2, 3};\n    int i = 3;\n    printf("%d\\n", a[i]);\n    return 0;\n}\n');
  await p.click('.pg-main .editor .run');
  await p.waitForFunction(() => /out of bounds|stack-buffer-overflow/.test(document.querySelector('.pg-main .output-region, .pg-main .editor')?.innerText ?? ''), { timeout: 60000 });
  // a real gdb session on that code; a shell escape is refused
  // break on the printf line: where `break main` stops depends on the compiler's prologue (Ubuntu's stack protector stops at the brace)
  await setValue(p, '.pg-gdb-cmds', 'break 6\nrun\nprint i');
  await p.click('.pg-gdb .run');
  await p.waitForFunction(() => /\(gdb\) print i\s*\n\$1 = 3/.test(document.querySelector('.pg-gdb .terminal')?.innerText ?? ''), { timeout: 60000 });
  await setValue(p, '.pg-gdb-cmds', 'shell id');
  assert(await p.$('.pg-gdb .ex-stale'), 'the old session is not marked out of date');
  await p.click('.pg-gdb .run');
  await p.waitForFunction(() => /is not available here/.test(document.querySelector('.pg-gdb')?.innerText ?? ''), { timeout: 30000 });
  // file workspace: the example reads data.txt and writes report.txt
  await p.evaluate(() => [...document.querySelectorAll('.pg-modes .chip')].find(b => /File workspace/.test(b.textContent)).click());
  await p.evaluate(() => [...document.querySelectorAll('.pg-workspace button.linklike')][0].click());
  await p.click('.pg-main .editor .run');
  await p.waitForFunction(() => /report\.txt\s*created[\s\S]*count 4, sum 54/.test(document.querySelector('.pg-workspace')?.innerText ?? ''), { timeout: 60000 });
  await p.close();
});

await check('labs and reference directories: every lab and card set is listed and links into the course', async () => {
  const p = await page();
  await go(p, '/labs');
  const labs = await p.$$eval('.labs-list a', as => as.map(a => a.getAttribute('href')));
  assert(labs.length > 60 && labs.every(h => h.startsWith('/learn/')), `labs: ${labs.length}`);
  assert(/Struct and union layout builder/.test(await text(p, '.labs-list')), 'the layout builder is missing');
  await go(p, '/ref');
  assert((await p.$$('.ref-hub li')).length >= 8, 'reference hub');
  for (const label of ['Playground', 'Visual labs', 'Practice', 'Projects', 'Reference', 'Progress'])
    assert(await p.evaluate(l => [...document.querySelectorAll('.side-primary a')].some(a => a.textContent.trim() === l), label), `main navigation: ${label}`);
  await p.close();
});

await check('playground: an example opens in the playground with its code and a way back', async () => {
  const p = await page();
  await go(p, '/learn/main/the-return-value-exit-status');
  const code = await p.$eval('.lesson .editor textarea', e => e.value);
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('.lesson .editor button[aria-label="Open in the playground"]')]);
  assert(p.url().endsWith('/playground'), p.url());
  await p.waitForFunction(c => document.querySelector('.pg-main .editor textarea')?.value === c, {}, code);
  const back = await p.$eval('.pg-back', a => a.getAttribute('href'));
  assert(back.startsWith('/learn/main/the-return-value-exit-status#ex-'), back);
  await p.close();
});

await check('workspace and dashboard: an exercise has its own page; solving it shows on /progress; resetting the lesson clears it', async () => {
  const p = await page();
  p.on('dialog', d => d.accept());
  await go(p, '/practice/headers/asm-headers-ex-cube');
  assert(/See it in the lesson/.test(await text(p, '.part-head')), 'no link to the lesson');
  await p.evaluate(() => {
    const k = 'clearn:progress:v3';
    const v = JSON.parse(localStorage.getItem(k) ?? '{"v":3,"visited":[],"completed":[],"incomplete":[],"examples":[],"visuals":[],"attempted":[],"solved":[],"quizzes":[]}');
    v.attempted.push('asm-headers-ex-missing-prototype'); v.solved.push('asm-headers-ex-cube'); v.visited.push('headers/introduction');
    localStorage.setItem(k, JSON.stringify(v));
  });
  await go(p, '/progress');
  assert(/1 of \d+ Exercises solved/.test(await text(p, '.pd-totals')), await text(p, '.pd-totals'));
  assert((await text(p, '.pd-review')).includes('A function called before the compiler has seen it'), 'the unsolved attempt is not listed for review');
  await p.click('button[aria-label="Reset progress in Header files"]').catch(async () => {
    const b = await p.$$('.pd-table button'); await b[0].click();
  });
  await p.waitForFunction(() => /0 of \d+ Exercises solved/.test(document.querySelector('.pd-totals').innerText.replace(/\s+/g, ' ')));
  await p.close();
});

/* ───────── editor and runner ───────── */

await check('editor: run, stale output, reset needs confirmation, runner failure → retry, cancel', async () => {
  const p = await page();
  await go(p, '/');
  await p.click('.hero-code .run');
  await p.waitForSelector('.hero-code .out-head', { timeout: 60000 });
  assert(/matches expected/.test(await text(p, '.hero-code .output-region')), 'hello did not match');
  assert(/Did it match what you predicted/.test(await text(p, '.hero-code .predict')), 'no follow-up after a real run');
  await p.click('.hero-code textarea'); await p.keyboard.type(' ');
  assert(/changed the code/.test(await text(p, '.hero-code .output-region')), 'stale output not marked');
  assert(/predict what it will print/.test(await text(p, '.hero-code .predict')), 'follow-up shown for stale output');
  p.once('dialog', d => d.dismiss());
  await p.click('.hero-code button[title="Restore the original example"]');
  assert(await p.$('.hero-code .edited'), 'reset happened although the confirmation was dismissed');
  await p.setRequestInterception(true);
  const fail = r => (r.url().endsWith('/api/run') && r.method() === 'POST' ? r.abort('failed') : r.continue());
  p.on('request', fail);
  await p.click('.hero-code .run');
  await p.waitForSelector('.hero-code .retry', { timeout: 20000 });
  assert(/Could not reach the code runner/.test(await text(p, '.hero-code .output-region')), 'no failure message');
  assert(/predict what it will print/.test(await text(p, '.hero-code .predict')), 'follow-up shown after a failure');
  p.off('request', fail); await p.setRequestInterception(false);
  p.errors = p.errors.filter(e => !/net::ERR_FAILED/.test(e));   // the failure this test caused on purpose
  await p.click('.hero-code .retry');
  await p.waitForSelector('.hero-code .out-head', { timeout: 60000 });
  await p.click('.hero-code .run'); await sleep(30);
  const stop = await p.$('.hero-code .run.stop');
  if (stop) { await stop.click(); await p.waitForFunction(() => /cancelled|exit code/.test(document.querySelector('.hero-code .output-region').innerText), { timeout: 20000 }); }
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

/* ───────── search ───────── */

await check('search: Ctrl+K, punctuation queries, keyboard selection, Escape', async () => {
  const p = await page();
  await go(p, '/learn/headers/introduction');
  const QUERIES = { printf: 'printf', fgets: 'fgets', size_t: 'size_t', uint8_t: 'uint8_t', '%zu': '%zu', '%td': '%td', '#include': 'include', '0x8100': '0x8100', '|': '|', '<<': '<<' };   // the operator card, e.g. "& | ^ ~"
  const bad = [];
  for (const [q, want] of Object.entries(QUERIES)) {
    await p.keyboard.down('Control'); await p.keyboard.press('k'); await p.keyboard.up('Control');
    await p.waitForSelector('.search-dialog input');
    await p.$eval('.search-dialog input', i => i.select());
    await p.keyboard.type(q);
    await p.waitForSelector('.search-item', { timeout: 20000 }).catch(() => {});
    const top = await p.$$eval('.search-item .search-title', es => es.slice(0, 3).map(e => e.innerText));
    if (!top.some(t => t.includes(want))) bad.push(`${q}: ${top.join(' | ')}`);
    await p.keyboard.press('Escape');
  }
  assert(!bad.length, bad.join('\n'));
  await p.keyboard.down('Control'); await p.keyboard.press('k'); await p.keyboard.up('Control');
  await p.keyboard.type('fgets');
  // wait for the results of the whole query, not a list left from a partial one
  await p.waitForFunction(() => document.querySelector('.search-item[aria-selected="true"] .search-title')?.textContent === 'fgets', { timeout: 15000 });
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.keyboard.press('Enter')]);
  assert(p.url().endsWith('/ref/functions/fgets'), p.url());
  await p.close();
  return `${Object.keys(QUERIES).length} queries`;
});

/* ───────── accessibility ───────── */

await check('accessibility: axe finds no serious or critical WCAG 2.2 AA issues on the main views, light and dark', async () => {
  const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const views = ['/', '/learn/headers', '/learn/memory/byte-order-endianness', '/learn/main/the-return-value-exit-status', '/ref/functions', '/ref/functions/printf', '/learn/types-overview/complete-reference-table', '/learn/conversions/conversion-lab', '/types',
    '/learn/operators/arithmetic-operators', '/learn/io/mixing-scanf-and-fgets', '/learn/structs/memory-layout-and-padding', '/learn/pointers/pointer-arithmetic', '/learn/preprocessor/splitting-a-program-into-files', '/learn/debugging/finding-a-crash', '/practice', '/projects', '/learn/projects/subnet-calc', '/ref/tools/backtrace', '/playground', '/labs', '/ref', '/progress', '/practice/pointers/pointers-ex-minmax', '/learn/structs/memory-layout-and-padding', '/learn/dynamic-memory/memory-bugs', '/learn/arrays/two-dimensional-arrays', '/learn/strings/copying-and-joining-strings', '/learn/sorting/comparing-sorts', '/learn/projects/routing-table'];
  const bad = [];
  for (const theme of ['light', 'dark']) {
    const p = await page({ theme });
    for (const v of views) {
      await go(p, v);
      await p.addScriptTag({ content: axe });
      const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations
        .filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(' ')}`));
      for (const x of r) bad.push(`${theme} ${v}: ${x}`);
    }
    await p.close();
  }
  assert(!bad.length, bad.join('\n'));
});

await check('keyboard: the mobile menu opens and closes, focus is visible', async () => {
  const p = await page({ width: 375, height: 800 });
  await go(p, '/learn/char/escape-sequences');
  await p.focus('.menu-btn'); await p.keyboard.press('Enter');
  assert(await p.$eval('#course-nav', e => e.classList.contains('open')), 'menu did not open');
  await p.keyboard.press('Escape');
  assert(!(await p.$eval('#course-nav', e => e.classList.contains('open'))), 'Escape did not close the menu');
  await p.keyboard.press('Tab');
  const outline = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert(outline !== 'none', 'focused element has no visible outline');
  await p.close();
});

await check('trace player: next and previous move the highlighted line and change variables; play reaches the end', async () => {
  const p = await page();
  await go(p, '/learn/pointers/pointers-as-function-parameters');
  await p.waitForSelector('.codetrace .ct-line.on');
  const state = () => p.$eval('.codetrace', e => ({ line: e.querySelector('.ct-line.on .ct-n')?.textContent, vars: e.querySelector('.ct-frame.on')?.innerText, count: e.querySelector('.stepbar-count')?.textContent }));
  const s0 = await state();
  await p.click('.codetrace button[aria-label="Next step"]'); await p.click('.codetrace button[aria-label="Next step"]'); await p.click('.codetrace button[aria-label="Next step"]');
  const s1 = await state();
  assert(s1.line !== s0.line || s1.vars !== s0.vars, 'stepping changed nothing');
  await p.click('.codetrace button[aria-label="Previous step"]');
  assert((await state()).count !== s1.count, 'Previous did not move back');
  const last = await p.$eval('.codetrace input[type=range]', e => e.max);
  await p.$eval('.codetrace input[type=range]', (e, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }, last);
  const out = await p.$eval('.codetrace .ct-out', e => e.innerText);
  assert(out.trim().length > 0, 'no program output at the last step');
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
  return `${s0.count} → end, output ${JSON.stringify(out.trim().slice(0, 40))}`;
});

await check('recorded views: preprocessor before/after, multi-file tabs and a gdb session load their real output', async () => {
  const p = await page();
  await go(p, '/learn/preprocessor/function-like-macros');
  await p.waitForFunction(() => [...document.querySelectorAll('.buildview pre')].some(e => /\(\(a \+ 1\) \* \(a \+ 1\)\)/.test(e.innerText)), { timeout: 15000 });
  await go(p, '/learn/preprocessor/splitting-a-program-into-files');
  await p.waitForFunction(() => /distance 5\.0/.test(document.querySelector('.buildview .ct-out')?.innerText ?? ''), { timeout: 15000 });
  const tabs = await p.$$('.bv-tabs [role=tab]');
  assert(tabs.length === 3, `expected 3 file tabs, got ${tabs.length}`);
  await tabs[2].click();
  assert(/points_measured/.test(await text(p, '.buildview [role=tabpanel]')), 'third tab did not show geometry.c');
  await go(p, '/learn/debugging/finding-a-crash');
  await p.waitForFunction(() => /SIGSEGV[\s\S]*\(gdb\) backtrace[\s\S]*name_length \(name=0x0\)/.test(document.querySelector('.bv-term')?.innerText ?? ''), { timeout: 15000 });
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

const typeInto = (p, sel, v) => p.$eval(`${sel} textarea`, (e, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
const checkAndWait = async (p, sel) => {
  await p.click(`${sel} button.run`);
  await p.waitForFunction(s => !document.querySelector(`${s} button.run.stop`) && document.querySelector(`${s} .ex-results`), { timeout: 90000 }, sel);
  return text(p, `${sel} .output-region`);
};
const clickText = (p, sel, re) => p.evaluate((s, src) => { const b = [...document.querySelectorAll(`${s} button`)].find(x => new RegExp(src).test(x.innerText)); b?.click(); return !!b; }, sel, re.source);

await check('exercise: the production bug — the correct declaration, typed by hand, is solved even though it matches the reference', async () => {
  const p = await page();
  await go(p, '/practice/headers/asm-headers-ex-missing-prototype');
  const sel = '#ex-asm-headers-ex-missing-prototype';
  const starter = await p.$eval(`${sel} textarea`, e => e.value);
  let out = await checkAndWait(p, sel);
  assert(/does not compile|0 of/.test(out), `the starter passed: ${out.slice(0, 200)}`);
  await typeInto(p, sel, starter.replace('#include <stdio.h>\n', '#include <stdio.h>\n\ndouble average(double a, double b);\n'));
  out = await checkAndWait(p, sel);
  assert(/5 of 5 tests passed/.test(out) && /Solved/.test(out), out.slice(0, 300));
  assert((await progressOf(p)).solved.includes('asm-headers-ex-missing-prototype'), 'not recorded as solved');
  await go(p, '/practice/headers/asm-headers-ex-missing-prototype');
  assert(/Solved/.test(await text(p, `${sel} .exercise-head`)), 'the Solved badge is gone after a reload');
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

await check('exercise: hints never count; "Load it into my editor" is tracked and keeps your code; a pass with it is not solved; your own code is', async () => {
  const p = await page();
  p.on('dialog', d => d.accept());
  await go(p, '/learn/practice-matrices/easy');
  const sel = '#ex-pm-transpose';
  const n = (await text(p, `${sel} .ex-rule`)).match(/all (\d+) test/)[1];
  await clickText(p, sel, /^Hint/);
  let out = await checkAndWait(p, sel);
  assert(!/Solved/.test(out), 'the starter was solved');
  const mine = '/* my own attempt */\n' + await p.$eval(`${sel} textarea`, e => e.value);
  await typeInto(p, sel, mine);
  await clickText(p, sel, /Show a solution/);
  await clickText(p, sel, /Load it into my editor/);
  assert((await progressOf(p)).loaded.includes('pm-transpose'), 'loading was not recorded');
  out = await checkAndWait(p, sel);
  assert(new RegExp(`${n} of ${n} tests passed`).test(out) && /checked with the solution/.test(out), out.slice(0, 300));
  let prog = await progressOf(p);
  assert(!prog.solved.includes('pm-transpose') && prog.assisted.includes('pm-transpose'), 'a pass with the loaded solution counted as solved');
  await clickText(p, sel, /Restore my code/);
  assert((await p.$eval(`${sel} textarea`, e => e.value)) === mine, 'Restore my code did not bring the learner\'s code back');
  assert(!(await progressOf(p)).loaded.includes('pm-transpose'), 'the loaded flag survived Restore');
  const sol = await p.$eval(`${sel} .exercise-solution pre`, e => e.innerText);
  await typeInto(p, sel, sol);
  out = await checkAndWait(p, sel);
  assert(/Solved/.test(out), out.slice(0, 300));
  assert((await progressOf(p)).solved.includes('pm-transpose'), 'own code not recorded as solved');
  await go(p, '/practice');
  await p.waitForFunction(() => /1 of \d+ solved/.test(document.body.innerText));
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

await check('project: milestones live in the progress record (old keys migrate), survive a reload, and a lesson reset clears them', async () => {
  const p = await page({ storage: { 'clearn:milestones:project-vlan-manager-ex': [0] } });
  p.on('dialog', d => d.accept());
  await go(p, '/practice/projects/project-vlan-manager-ex');
  let prog = await progressOf(p);
  assert(prog?.milestones?.['project-vlan-manager-ex']?.includes(0), `old milestone key not migrated: ${JSON.stringify(prog?.milestones)}`);
  assert(await p.evaluate(() => localStorage.getItem('clearn:milestones:project-vlan-manager-ex') === null), 'old key not removed');
  const sel = '#ex-project-vlan-manager-ex';
  await clickText(p, sel, /Show a solution/);
  const sol = await p.$eval(`${sel} .exercise-solution pre`, e => e.innerText);
  await typeInto(p, sel, sol);
  await checkAndWait(p, sel);
  prog = await progressOf(p);
  const total = await p.$$eval(`${sel} .ex-milestones li`, l => l.length);
  assert(prog.milestones['project-vlan-manager-ex'].length === total, `${prog.milestones['project-vlan-manager-ex'].length} of ${total} milestones`);
  await go(p, '/progress');
  assert(/Completed projects \(1\)/.test(await text(p, '.pd-review')), 'project not listed as completed');
  await p.click('button[aria-label="Reset progress in Guided projects"]');
  await sleep(300);
  prog = await progressOf(p);
  assert(!prog.milestones['project-vlan-manager-ex'] && !prog.solved.includes('project-vlan-manager-ex'), 'reset left milestones or completion behind');
  await p.close();
});

await check('quiz: a wrong first pick is listed for review on /progress', async () => {
  const p = await page();
  await go(p, '/learn/headers/headers-practice-and-assessment');
  const id = await p.$eval('.quiz', e => e.id);
  await p.evaluate(s => { const opts = document.querySelectorAll(`#${s} .quiz-q`)[0].querySelectorAll('.quiz-opt'); for (const o of opts) { o.click(); if (o.classList.contains('wrong') || o.classList.contains('right')) break; } }, id);
  const missed = Object.values((await progressOf(p)).missed ?? {}).flat().length;
  await go(p, '/progress');
  assert(new RegExp(`Quiz questions you answered wrongly \\(${missed}\\)`).test(await text(p, '.pd-review')), 'review list does not match');
  await p.close();
});

const WIDTHS = [320, 360, 375, 390, 414, 768, 1024, 1280, 1366, 1440, 1920];
const LAYOUT_VIEWS = ['/', '/labs/build', '/learn/headers/introduction', '/learn/operators/arithmetic-operators', '/learn/pointers/reading-pointer-declarations', '/practice/headers/asm-headers-ex-missing-prototype', '/playground', '/progress', '/ref/functions/printf', '/learn/structs/memory-layout-and-padding', '/projects'];
await check(`responsive: ${LAYOUT_VIEWS.length} key views at ${WIDTHS.length} widths, light and dark, no page-level horizontal overflow`, async () => {
  const bad = [];
  for (const theme of ['light', 'dark']) for (const w of WIDTHS) {
    const p = await page({ width: w, theme });
    for (const v of LAYOUT_VIEWS) {
      await go(p, v);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 1) bad.push(`${theme} ${w}px ${v}: ${over}px ` + await p.evaluate(() => {
        const clipped = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
        const e = [...document.querySelectorAll('body *')].find(e => e.getBoundingClientRect().right > innerWidth + 1 && !clipped(e));
        return e ? `${e.tagName}.${String(e.className).split(' ')[0]}` : '?';
      }));
    }
    if (p.errors.length) bad.push(`${theme} ${w}px: ${p.errors.slice(0, 2).join(' / ')}`);
    await p.close();
  }
  assert(!bad.length, bad.join('\n'));
  return `${2 * WIDTHS.length * LAYOUT_VIEWS.length} page views`;
});


/* ───────── review of 2026-12-23: regressions ───────── */

await check('variadic: the sum example prints 100, and editing an argument changes the result', async () => {
  const p = await page();
  await go(p, '/learn/variadic/va-list-va-start-va-arg-va-end');
  const sel = await p.evaluate(() => { const ed = [...document.querySelectorAll('.editor')].find(e => e.querySelector('textarea')?.value.includes('sum(4, 10, 20, 30, 40)')); if (!ed) return null; ed.id ||= 'e2e-sum'; return `#${ed.id}`; });
  assert(sel, 'the sum example is not on the page');
  const run = async () => { await p.click(`${sel} button.run`); await p.waitForFunction(s => (t => /exit code|did not compile/.test(t) && !/You changed the code/.test(t))(document.querySelector(s)?.parentElement.querySelector('.output-region')?.innerText ?? ''), { timeout: 90000 }, sel); return p.$eval(sel, e => e.parentElement.querySelector('.output-region').innerText); };
  let out = await run();
  assert(/(^|\n)100(\n|$)/.test(out) && /exit code 0/.test(out), out.slice(0, 200));
  await p.$eval(`${sel} textarea`, e => { const i = e.value.indexOf('40)'); e.focus(); e.setSelectionRange(i, i + 2); });
  await p.keyboard.type('45');
  out = await run();
  assert(/(^|\n)105(\n|$)/.test(out), `after changing 40 to 45: ${out.slice(0, 200)}`);
  await p.close();
});

await check('project: running the reference solution in its separate editor leaves the VLAN project unsolved', async () => {
  const p = await page();
  await go(p, '/learn/projects/vlan-manager');
  const sel = '#ex-project-vlan-manager-ex';
  assert(await clickText(p, sel, /Show a solution/), 'no "Show a solution"');
  assert(await clickText(p, sel, /Run it in a separate editor/), 'no separate editor');
  await p.waitForSelector(`${sel} .exercise-solution button.run`);
  await p.click(`${sel} .exercise-solution button.run`);
  await p.waitForFunction(s => /exit code/.test(document.querySelector(`${s} .exercise-solution`)?.innerText ?? ''), { timeout: 90000 }, sel);
  const prog = await progressOf(p);
  assert(!prog?.solved?.includes('project-vlan-manager-ex') && !prog?.assisted?.includes('project-vlan-manager-ex'), 'the project counts as solved or assisted');
  assert(!(prog?.milestones?.['project-vlan-manager-ex'] ?? []).length, 'milestones were reached by running the reference');
  await p.close();
});

const RUNNER_INFO = '/api/run';
async function playgroundWith(caps, delay = 0, url = '/playground?mode=step') {
  const p = await page();
  await p.setRequestInterception(true);
  p.on('request', async r => {
    if (r.method() === 'GET' && new URL(r.url()).pathname === RUNNER_INFO) {
      if (delay) await sleep(delay);
      if (caps) return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(caps) });
    }
    r.continue();
  });
  await p.goto(BASE + url, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.playground');
  return p;
}
const pgText = p => p.$eval('.playground', e => e.innerText.replace(/\s+/g, ' '));

await check('playground: neutral while the runner is being checked; no mode is offered before it is confirmed', async () => {
  const p = await playgroundWith(null, 3000);
  await sleep(400);
  let t = await pgText(p);
  assert(/Checking the code runner/.test(t), 'no checking state');
  assert(/Step by step \(checking…\)/.test(t) && /Checking whether this deployment can run step by step/.test(t), t.slice(0, 300));
  assert(!(await p.$('.playground .editor textarea')) && !/Live:/.test(t), 'a live editor was offered before detection');
  await p.waitForFunction(() => /Code runs on /.test(document.querySelector('.playground').innerText), { timeout: 15000 });
  t = await pgText(p);
  assert(/Live:/.test(t), 'the execution method is not labelled after detection');
  await p.close();
});

await check('playground: a mode this deployment cannot run offers browser alternatives and the local command, and keeps your code', async () => {
  const caps = { runner: 'godbolt', label: 'Compiler Explorer (godbolt.org)', thirdParty: true, url: 'https://godbolt.org/', can: { trace: false, files: false, sanitize: false, gdb: false, workspace: false }, batch: false, reachable: true };
  const p = await playgroundWith(caps);
  await p.waitForFunction(() => /Code runs on Compiler Explorer/.test(document.body.innerText), { timeout: 15000 });
  const t = await pgText(p);
  assert(/Step by step \(unavailable here\)/.test(t) && /Debugging \(unavailable here\)/.test(t), 'unavailable modes are not marked');
  assert(/In the browser instead/.test(t) && /On your own machine:/.test(t), 'no alternatives');
  const hrefs = await p.$$eval('.playground .bit-warn a', as => as.map(a => a.getAttribute('href')));
  assert(hrefs.length >= 3, `alternatives: ${hrefs}`);
  for (const h of hrefs) assert((await fetch(BASE + h)).status === 200, `alternative ${h} is not a page`);
  await clickText(p, '.pg-modes', /Write and run/);
  await p.waitForSelector('.playground .editor textarea');
  await p.$eval('.playground .editor textarea', e => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await p.keyboard.type('\n// draft 4711\n');
  for (const m of [/Expressions/, /Step by step/, /Write and run/]) { await clickText(p, '.pg-modes', m); await sleep(300); }
  assert((await p.$eval('.playground .editor textarea', e => e.value)).includes('draft 4711'), 'the draft was lost when switching modes');
  await p.close();
});

await check('playground: a draft survives opening the playground straight into another mode by link', async () => {
  const p = await page();
  await go(p, '/playground');
  await p.$eval('.playground .editor textarea', e => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await p.keyboard.type('\n// draft 9001\n');
  await sleep(300);
  for (const m of ['step', 'expr', 'files', 'debug']) await go(p, `/playground?mode=${m}`);
  const kept = await p.evaluate(() => Object.entries(localStorage).some(([k, v]) => k.startsWith('clearn:code:playground') && v.includes('draft 9001')));
  assert(kept, 'the saved draft was deleted');
  await go(p, '/playground');
  await sleep(300);
  assert((await p.$eval('.playground .editor textarea', e => e.value)).includes('draft 9001'), 'the draft is not back in the editor');
  await p.close();
});

await check('keyboard: Tab indents in a code editor, and Escape then Tab leaves it (lesson editor and exercise editor)', async () => {
  const p = await page();
  for (const [url, sel] of [['/learn/variadic/va-list-va-start-va-arg-va-end', '.editor textarea'], ['/practice/headers/asm-headers-ex-missing-prototype', '#ex-asm-headers-ex-missing-prototype textarea']]) {
    await go(p, url);
    await p.$eval(sel, e => { e.focus(); e.setSelectionRange(0, 0); });
    const before = await p.$eval(sel, e => e.value);
    await p.keyboard.press('Tab');
    const after = await p.$eval(sel, e => e.value);
    assert(after === '    ' + before && await p.$eval(sel, e => e === document.activeElement), `${url}: Tab did not indent`);
    await p.keyboard.press('Escape');
    await p.keyboard.press('Tab');
    assert(await p.$eval(sel, e => e !== document.activeElement), `${url}: Escape then Tab stayed in the editor`);
    assert((await p.$eval(sel, e => e.value)) === after, `${url}: leaving changed the code`);
  }
  await p.close();
});

await check('phone: a long lesson title is shortened in the top bar and the brand stays on one line', async () => {
  const p = await page({ width: 320, height: 700 });
  await go(p, '/learn/function-pointers/arrays-of-function-pointers');
  const m = await p.evaluate(() => { const b = document.querySelector('.topbar .brand').getBoundingClientRect(), l = document.querySelector('.menu-label'), r = document.querySelector('.menu-btn').getBoundingClientRect(); return { brandH: b.height, cut: l.scrollWidth > l.clientWidth, right: r.right, vw: innerWidth }; });
  assert(m.brandH <= 40, `the brand wraps (${m.brandH}px)`);
  assert(m.cut && m.right <= m.vw, `the menu label is not shortened inside the screen: ${JSON.stringify(m)}`);
  await p.close();
});

/* ───────── Stage 2: format-string walkthrough ───────── */

await check('format lab: steps through a format, shows snprintf truncation, and reports a mismatched argument', async () => {
  const p = await page({ width: 1280 });
  await go(p, '/learn/io/printf-in-depth');
  await p.waitForFunction(() => [...document.querySelectorAll('.viz-label')].some(e => /Format-string walkthrough/.test(e.textContent)), { timeout: 30000 });
  const lab = () => p.evaluate(() => [...document.querySelectorAll('.viz-frame')].find(f => /Format-string walkthrough/.test(f.textContent)).innerText);
  const pick = t => p.evaluate(t => { const f = [...document.querySelectorAll('.viz-frame')].find(f => /Format-string walkthrough/.test(f.textContent)); [...f.querySelectorAll('button')].find(b => b.textContent.trim() === t).click(); }, t);
  let t = await lab();
  assert(/\[···42\]/.test(t.replace(/\s+/g, '')) || /···42/.test(t), `the first conversion %5d should produce ···42: ${t.slice(0, 300)}`);
  await pick('snprintf truncation');
  await sleep(300);
  t = await lab();
  assert(/Returns\s*15/.test(t) && /Truncated/.test(t) && /"Etherne"/.test(t), `snprintf(buf, 8): ${t.slice(-500)}`);
  await pick('A mismatched argument');
  await sleep(300);
  // the second conversion (%f with the int 2) is undefined behaviour
  await p.evaluate(() => { const f = [...document.querySelectorAll('.viz-frame')].find(f => /Format-string walkthrough/.test(f.textContent)); [...f.querySelectorAll('button')].find(b => b.textContent.trim() === '%f').click(); });
  await sleep(300);
  t = await lab();
  assert(/Undefined behaviour/.test(t) && /expects a double/.test(t), t.slice(-400));
  assert(!p.errors.length, p.errors.join('\n'));
  await p.close();
});

await check('data structure labs: every Stage 3 lab steps, flags bad input, fits 360 px and passes axe, light and dark', async () => {
  const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const PAGES = ['/learn/complexity/binary-search-and-its-boundaries', '/learn/complexity/big-o-from-measured-counts', '/learn/complexity/sliding-windows',
    '/learn/linear-structures/doubly-linked-and-circular-lists', '/learn/linear-structures/ring-buffers', '/learn/hash-tables/deleting-with-tombstones',
    '/learn/hash-tables/load-factor-and-resizing', '/learn/trees/deleting-from-a-binary-search-tree', '/learn/trees/binary-heaps', '/learn/trees/tries',
    '/learn/sorting/quicksort', '/learn/sorting/merge-sort', '/learn/graphs/representing-a-graph', '/learn/graphs/dijkstra-shortest-paths',
    '/learn/projects/routing-table'];
  const bad = [];
  for (const theme of ['light', 'dark']) {
    const p = await page({ theme, width: 1280 }), narrow = await page({ theme, width: 360, height: 800 });
    for (const v of PAGES) {
      await go(p, v);
      await p.waitForFunction(() => document.querySelectorAll('.viz-frame .stepbar').length > 0, { timeout: 30000 }).catch(() => bad.push(`${v}: no step bar`));
      if (theme === 'light') {
        // every lab on the page: Next changes the step and the lab's text; a nonsense input is flagged
        const r = await p.evaluate(async () => {
          const out = [], wait = () => new Promise(r => setTimeout(r, 250));
          for (const f of document.querySelectorAll('.viz-frame')) {
            if (!f.querySelector('.stepbar')) continue;
            const name = f.querySelector('.viz-label')?.textContent ?? '?';
            const next = f.querySelector('button[aria-label="Next step"]');
            const count = () => f.querySelector('.stepbar-count')?.textContent;
            if (next && !next.disabled) {
              const c0 = count(), t0 = f.innerText; next.click(); await wait();
              if (count() === c0 || f.innerText === t0) out.push(`${name}: Next did not move (${c0})`);
            }
            const box = [...f.querySelectorAll('textarea, input[type="text"], input:not([type])')][0];
            if (!box) { out.push(`${name}: no editable input`); continue; }
            const proto = box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, 'value').set.call(box, '@@ ?? !!'); box.dispatchEvent(new Event('input', { bubbles: true })); await wait();
            if (!f.querySelector('[aria-invalid="true"]') && !f.querySelector('.bit-warn')) out.push(`${name}: nonsense input was not flagged`);
          }
          return out;
        });
        for (const x of r) bad.push(`${v}: ${x}`);
      }
      await p.reload({ waitUntil: 'networkidle0' });
      await p.addScriptTag({ content: axe });
      const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations
        .filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(' ')}`));
      for (const x of r) bad.push(`${theme} ${v}: ${x}`);
      await go(narrow, v);
      await narrow.waitForFunction(() => document.querySelectorAll('.viz-frame .stepbar').length > 0, { timeout: 30000 }).catch(() => {});
      const w = await narrow.evaluate(() => document.documentElement.scrollWidth);
      if (w > 360) bad.push(`${theme} ${v}: page is ${w}px wide at 360px`);
    }
    for (const e of [...p.errors, ...narrow.errors]) if (!/Minified React error #418/.test(e)) bad.push(`${theme}: ${e}`);
    await p.close(); await narrow.close();
  }
  assert(!bad.length, bad.join('\n'));
});

fs.mkdirSync(path.dirname(new URL(import.meta.url).pathname), { recursive: true });
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ base: BASE, browser: BROWSER, at: new Date().toISOString(), results }, null, 2));
await browser.close();
console.log(`\n${results.length - failed} passed, ${failed} failed (${BROWSER})`);
process.exit(failed ? 1 : 0);
