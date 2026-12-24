#!/usr/bin/env node
// Builds docs/C17-COVERAGE.md and docs/STANDARD-LIBRARY-COVERAGE.md from the course content and fails when the
// evidence behind a concept disappears (a listed page or reference card no longer exists).
//   node scripts/coverage.mjs          write the two documents
//   node scripts/coverage.mjs --check  only check; exit 1 on a broken mapping or a coverage regression
// Statuses are computed from evidence, never typed by hand:
//   Missing                  no page, card or mention anywhere in the course
//   Mentioned only           the words appear somewhere, but no page or card is listed as its home
//   Partially explained      a home is listed, and the concept's note says what is still missing
//   Explained                a page or a reference card explains it
//   Practically demonstrated ... with runnable examples, recorded traces or labs on those pages/cards
//   Assessed                 ... and with exercises or quiz questions on those pages
//   Optional or implementation-dependent / Unsupported by current execution environment: stated in the data
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { AREAS } from '../docs/coverage/c17-concepts.mjs';
import { HEADERS } from '../docs/coverage/stdlib-identifiers.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHECK = process.argv.includes('--check');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'cov-'));
execFileSync('npx', ['tsc', 'lib/lessons.ts', 'lib/catalog/index.ts', 'lib/parts.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { cwd: ROOT, stdio: 'inherit' });
const require = createRequire(import.meta.url);
const { LESSONS } = require(`${OUT}/lessons.js`);
const { CATALOGS } = require(`${OUT}/catalog/index.js`);
const { lessonParts } = require(`${OUT}/parts.js`);
fs.rmSync(OUT, { recursive: true, force: true });

const PREFIX = { headers: 'hdr', 'format-specifiers': 'fmt', keywords: 'kw', 'escapes-literals': 'esc', functions: 'fn', operators: 'op', tools: 'tool' };
const pages = new Map(), cards = new Map();
for (const l of LESSONS) for (const p of lessonParts(l)) pages.set(`${l.id}/${p.slug}`, { lesson: l, part: p, blocks: p.blocks.map(x => x.b) });
for (const c of CATALOGS) for (const f of c.families) for (const it of f.items) cards.set(`${PREFIX[c.id]}:${it.slug}`, { cat: c.id, item: it, blocks: it.body });

const LAB = new Set(['visual', 'trace', 'expand', 'files', 'tool']);
function evidence(blocks) {
  const e = { examples: 0, labs: 0, exercises: 0, questions: 0 };
  for (const b of blocks) {
    if (b.t === 'example') e.examples++;
    else if (LAB.has(b.t)) e.labs++;
    else if (b.t === 'exercise') e.exercises++;
    else if (b.t === 'quiz') e.questions += b.questions.length;
  }
  return e;
}
// Every word of the course (text and code), for "mentioned only".
const rawCorpus = JSON.stringify([LESSONS, CATALOGS]).replace(/\\n/g, '\n');
const corpus = rawCorpus.toLowerCase();

// Every assessment item in the course with its text: an item assesses a concept only if it is about it
// (one of the concept's `assess` or `terms` patterns matches), never merely because it sits on the same page.
const items = [];
for (const l of LESSONS) for (const p of lessonParts(l)) for (const { b } of p.blocks) {
  if (b.t === 'exercise') items.push({ kind: 'exercise', where: `${l.id}/${p.slug}`, text: [b.title, b.task, b.solution, b.explain ?? ''].join('\n') });
  if (b.t === 'quiz') for (const q of b.questions) items.push({ kind: 'question', where: `${l.id}/${p.slug}`, text: [q.q, q.code ?? '', q.why].join('\n') });
}

const errors = [];
const rows = [];
const STATUS_ORDER = ['Missing', 'Mentioned only', 'Partially explained', 'Explained', 'Practically demonstrated', 'Assessed', 'Optional or implementation-dependent', 'Unsupported by current execution environment'];
for (const { area, concepts } of AREAS) for (const c of concepts) {
  const homes = [];
  const ev = { examples: 0, labs: 0, exercises: 0, questions: 0 };
  for (const k of c.pages ?? []) {
    const p = pages.get(k);
    if (!p) { errors.push(`${c.name}: page ${k} does not exist`); continue; }
    homes.push(`[${p.part.title}](/learn/${k})`);
    const x = evidence(p.blocks); for (const n in ev) ev[n] += x[n];
  }
  for (const k of c.refs ?? []) {
    const r = cards.get(k);
    if (!r) { errors.push(`${c.name}: reference card ${k} does not exist`); continue; }
    homes.push(`[${r.item.name}](/ref/${r.cat}/${r.item.slug})`);
    const x = evidence(r.blocks); for (const n in ev) ev[n] += x[n];
  }
  const mentioned = (c.terms ?? []).some(t => new RegExp(t, 'i').test(corpus));
  const pats = (c.assess ?? c.terms ?? []).map(t => new RegExp(t, 'i'));
  const related = items.filter(it => pats.some(re => re.test(it.text)));
  ev.exercises = related.filter(it => it.kind === 'exercise').length;
  ev.questions = related.filter(it => it.kind === 'question').length;
  let status;
  if (c.status) status = c.status;
  else if (!homes.length) status = mentioned ? 'Mentioned only' : 'Missing';
  else if (c.note) status = 'Partially explained';
  else if (ev.exercises + ev.questions > 0 && ev.examples + ev.labs > 0) status = 'Assessed';
  else if (ev.examples + ev.labs > 0) status = 'Practically demonstrated';
  else status = 'Explained';
  rows.push({ area, ...c, homes, ev, mentioned, status });
}

/* ───── standard library ───── */
const fnNames = new Map();   // identifier → card
for (const [k, r] of cards) if (k.startsWith('fn:')) for (const n of r.item.name.split(/[^A-Za-z0-9_]+/).filter(Boolean)) fnNames.set(n, k);
// A type card on a lesson page (size, range, printf/scanf specifiers, literal, header) counts as a card for the type names it shows.
for (const [k, pg] of pages) for (const b of pg.blocks) if (b.t === 'typecard') for (const n of b.name.split(/[^A-Za-z0-9_]+/).filter(Boolean)) if (!fnNames.has(n)) fnNames.set(n, `type:${k}`);
const hdrCards = new Set([...cards.keys()].filter(k => k.startsWith('hdr:')).map(k => k.slice(4)));
const codeCorpus = JSON.stringify(LESSONS.flatMap(l => l.blocks).concat(CATALOGS.flatMap(c => c.families.flatMap(f => f.items.flatMap(i => i.body)))).filter(b => b.code || b.solution).map(b => `${b.code ?? ''}\n${b.solution ?? ''}`));
const libRows = HEADERS.map(h => {
  const ids = h.identifiers.map(id => {
    const card = fnNames.get(id);
    const used = new RegExp(`\\b${id}\\b`).test(codeCorpus);
    // a mention counts only as code in the text (`name` or `name(`), case-sensitive: `and` the word is not `and` the macro
    const named = rawCorpus.includes('`' + id + '`') || rawCorpus.includes('`' + id + '(');
    return { id, card, used, named, state: card ? 'card' : used ? 'used in code' : named ? 'mentioned' : 'missing' };
  });
  return { ...h, hasCard: hdrCards.has(h.header.replace(/[<>]/g, '').replace(/\./g, '-')), ids };
});

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const counts = Object.fromEntries(STATUS_ORDER.map(s => [s, rows.filter(r => r.status === s).length]));
const libTotals = { ids: libRows.reduce((n, h) => n + h.ids.length, 0), card: 0, used: 0, mentioned: 0, missing: 0 };
for (const h of libRows) for (const i of h.ids) { if (i.state === 'card') libTotals.card++; else if (i.state === 'used in code') libTotals.used++; else if (i.state === 'mentioned') libTotals.mentioned++; else libTotals.missing++; }

// A recorded baseline: the check fails if a concept's status gets worse or a card disappears.
const BASE = path.join(ROOT, 'docs/coverage/baseline.json');
const now = { concepts: Object.fromEntries(rows.map(r => [r.name, r.status])), library: Object.fromEntries(libRows.flatMap(h => h.ids.map(i => [`${h.header} ${i.id}`, i.state]))) };
const rank = s => STATUS_ORDER.indexOf(s);
const LIB_RANK = ['missing', 'mentioned', 'used in code', 'card'];
if (fs.existsSync(BASE)) {
  const was = JSON.parse(fs.readFileSync(BASE, 'utf8'));
  const worse = [
    ...Object.entries(was.concepts).filter(([k, s]) => !(k in now.concepts) || (rank(now.concepts[k]) < rank(s) && rank(s) <= rank('Assessed'))).map(([k, s]) => `concept "${k}": ${s} → ${now.concepts[k] ?? 'removed'}`),
    ...Object.entries(was.library).filter(([k, s]) => LIB_RANK.indexOf(now.library[k] ?? 'missing') < LIB_RANK.indexOf(s)).map(([k, s]) => `library ${k}: ${s} → ${now.library[k] ?? 'removed'}`),
  ];
  if (worse.length) { console.error('Coverage regressed:\n  ' + worse.join('\n  ')); process.exit(1); }
}
if (CHECK) { console.log(`coverage ok: ${rows.length} concepts, ${libTotals.ids} library identifiers`); process.exit(0); }
fs.writeFileSync(BASE, JSON.stringify(now, null, 1) + '\n');

const esc = s => String(s).replace(/\|/g, '\\|');
const evText = e => [e.examples && `${e.examples} examples`, e.labs && `${e.labs} labs/traces`, e.exercises && `${e.exercises} related exercises`, e.questions && `${e.questions} related quiz questions`].filter(Boolean).join(', ') || '–';
let md = `# C17 coverage matrix

Generated by \`node scripts/coverage.mjs\` from the course content and \`docs/coverage/c17-concepts.mjs\`. Do not edit by hand.
\`node scripts/coverage.mjs --check\` (run by \`npm test\`) fails when a listed page or reference card disappears or a status gets worse.

**How a status is decided.** From evidence, not by assertion: the listed pages and cards must exist; *Practically demonstrated* needs runnable
examples, recorded traces or labs on them (every example's output is recorded from gcc by \`npm run gen\`); *Assessed* additionally needs exercises
or quiz questions anywhere in the course that are about the concept (they match its \`assess\` or \`terms\` patterns); a quiz on the same page
about something else does not count. *Partially explained* means a home exists but the note names what is still missing. *Mentioned only* means the words
appear somewhere in the course but nothing is listed as the concept's home. Clause numbers follow ISO/IEC 9899:2018 (C17) as numbered in the N2176 draft.

| Status | Concepts |
|---|---|
${STATUS_ORDER.map(s => `| ${s} | ${counts[s]} |`).join('\n')}
| **Total** | **${rows.length}** |

`;
for (const { area } of AREAS) {
  md += `## ${area}\n\n| Concept | Clause | Where it is taught | Evidence on those pages | Status | Remaining work |\n|---|---|---|---|---|---|\n`;
  for (const r of rows.filter(x => x.area === area)) md += `| ${esc(r.name)} | ${esc(r.clause)} | ${r.homes.join('<br>') || (r.mentioned ? 'mentioned in passing' : '–')} | ${evText(r.ev)} | ${r.status} | ${esc(r.note ?? '')} |\n`;
  md += '\n';
}
fs.writeFileSync(path.join(ROOT, 'docs/C17-COVERAGE.md'), md);

let lib = `# Standard library coverage (C17, 29 headers)

Generated by \`node scripts/coverage.mjs\` from the reference catalogue and the course code. Do not edit by hand.
For each identifier: **card** = it has a reference card (header, prototype, behaviour, errors, examples); **used in code** = a course example or
solution uses it but there is no card; **mentioned** = only named in text; **missing** = absent. Identifiers are the functions and the most
used macros and types of each header; it is not every name the standard defines (e.g. every \`PRI\`/\`SCN\` macro or \`*_MIN\`/\`*_MAX\` variant).
Annex K (bounds-checking \`_s\` functions) is optional and not covered. POSIX functions (\`getline\`, \`strdup\` before C23, \`strtok_r\`, \`fileno\`) are
not ISO C17 and are not counted.

| | Identifiers | Card | Used in code | Mentioned | Missing |
|---|---|---|---|---|---|
| **Total** | ${libTotals.ids} | ${libTotals.card} | ${libTotals.used} | ${libTotals.mentioned} | ${libTotals.missing} |

| Header | Header card | Conditional? | Identifiers | Card | Used | Mentioned | Missing |
|---|---|---|---|---|---|---|---|
${libRows.map(h => `| \`${h.header}\` | ${h.hasCard ? 'yes' : 'no'} | ${h.optional ?? ''} | ${h.ids.length} | ${h.ids.filter(i => i.state === 'card').length} | ${h.ids.filter(i => i.state === 'used in code').length} | ${h.ids.filter(i => i.state === 'mentioned').length} | ${h.ids.filter(i => i.state === 'missing').length} |`).join('\n')}

`;
for (const h of libRows) {
  lib += `## \`${h.header}\` (C17 ${h.clause})\n\n${h.optional ? `*${h.optional}.* ` : ''}${h.hasCard ? '' : 'No header card yet. '}\n\n`;
  for (const st of ['card', 'used in code', 'mentioned', 'missing']) {
    const ids = h.ids.filter(i => i.state === st);
    if (ids.length) lib += `- **${st}** (${ids.length}): ${ids.map(i => `\`${i.id}\``).join(', ')}\n`;
  }
  lib += '\n';
}
fs.writeFileSync(path.join(ROOT, 'docs/STANDARD-LIBRARY-COVERAGE.md'), lib);
console.log(`wrote docs/C17-COVERAGE.md (${rows.length} concepts: ${STATUS_ORDER.map(s => `${counts[s]} ${s.toLowerCase()}`).filter(x => !x.startsWith('0 ')).join(', ')})`);
console.log(`wrote docs/STANDARD-LIBRARY-COVERAGE.md (${libTotals.ids} identifiers: ${libTotals.card} with a card, ${libTotals.used} used in code, ${libTotals.mentioned} mentioned, ${libTotals.missing} missing)`);
