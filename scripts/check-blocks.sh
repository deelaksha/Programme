#!/usr/bin/env bash
# Checks one content file in isolation, without touching generated files:
#   bash scripts/check-blocks.sh lib/lessons/practice-numbers.ts
#   bash scripts/check-blocks.sh lib/projects/student-records.ts
# For every exercise: the solution compiles without warnings (-std=c17 -Wall -Wextra), runs every test
# without crashing, and (fix/modify) the starter fails at least one test. Every example compiles and runs.
# Every [[link]] must exist in lib/conceptIndex.ts (concepts added by the file itself are accepted).
# Prints each solution's output per test so that it can be read and checked against the task text.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
FILE=$1
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
npx tsc "$FILE" --outDir "$OUT" --rootDir "$ROOT" --module commonjs --target es2020 --skipLibCheck >/dev/null
node - "$OUT/${FILE%.ts}.js" "${2:-}" <<'JS'
const [mod, quiet] = process.argv.slice(2);
const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const m = require(mod);
let blocks = [];
// lessons (blocks), block lists, and catalogue families (items with a body)
const collect = (v) => Array.isArray(v) ? v.flatMap(x => x && x.items ? x.items.flatMap(i => i.body || []) : x && x.body ? x.body : [x]) : (v && v.blocks) || (v && v.families ? collect(v.families) : v && v.items ? collect([v]) : []);
for (const v of Object.values(m)) blocks = blocks.concat(collect(v));
const known = new Set([...fs.readFileSync('lib/conceptIndex.ts', 'utf8').matchAll(/^ "([^"]+)": \{/gm)].map(x => x[1]));
for (const b of blocks) if (b.t === 'h' && b.id) known.add(b.id);
const errors = [];
const scan = (v) => {
  if (typeof v === 'string') { for (const x of v.replace(/`[^`]*`/g, '').matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) if (!known.has(x[1])) errors.push(`unknown concept [[${x[1]}]]`); }
  else if (Array.isArray(v)) v.forEach(scan);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['code', 'solution', 'starter'].includes(k)) scan(x);
};
scan(blocks);
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-'));
const FLAGS = ['-std=c17', '-Wall', '-Wextra'];
const build = (code) => { fs.writeFileSync(d + '/p.c', code); return cp.spawnSync('gcc', [...FLAGS, 'p.c', '-o', 'p', '-lm'], { cwd: d, encoding: 'utf8' }); };
const exec = (t) => cp.spawnSync('./p', (t.args || '').split(/\s+/).filter(Boolean), { cwd: d, input: t.stdin || '', encoding: 'utf8', timeout: 5000 });
const ids = new Set();
for (const b of blocks) {
  if (b.id) { if (ids.has(b.id)) errors.push(`duplicate id ${b.id}`); ids.add(b.id); }
  if (b.t === 'exercise') {
    let c = build(b.solution);
    if (c.status) { errors.push(`${b.id}: solution does not compile\n${c.stderr}`); continue; }
    if (c.stderr) errors.push(`${b.id}: solution has warnings\n${c.stderr}`);
    const outs = b.tests.map(t => exec(t));
    outs.forEach((r, i) => {
      if (r.signal || r.error) errors.push(`${b.id}: test ${i + 1} crashed or timed out`);
      if (!quiet) console.log(`--- ${b.id} test ${i + 1}${b.tests[i].label ? ' (' + b.tests[i].label + ')' : ''}, exit ${r.status}\n${r.stdout}`);
    });
    if (!build('int main(void) { return 0; }\n').status && b.tests.every((t, i) => { const r = exec(t); return r.stdout === outs[i].stdout && r.status === outs[i].status; }))
      errors.push(`${b.id}: an empty program passes every test`);
    build(b.solution);
    if (b.kind === 'fix' || b.kind === 'modify') {
      c = build(b.starter);
      if (!c.status && b.tests.every((t, i) => { const r = exec(t); return r.stdout === outs[i].stdout && r.status === outs[i].status; }))
        errors.push(`${b.id}: the starter already passes every test`);
    } else {
      c = build(b.starter);
      if (c.status) errors.push(`${b.id}: the starter does not compile (a write/complete starter should compile)\n${c.stderr}`);
    }
  }
  if (b.t === 'quiz') b.questions.forEach((q, i) => {
    if (typeof q.answer !== 'number' || !q.options[q.answer]) errors.push(`quiz ${b.id} question ${i + 1}: answer is not an option index`);
    if (!q.code) return;
    const c = build(q.code);
    if (c.status) { if (q.output) errors.push(`quiz ${b.id} question ${i + 1}: the code does not compile\n${c.stderr}`); return; }
    if (!q.output) return;
    const r = exec({ stdin: q.stdin });
    if (r.stdout.replace(/\n$/, '') !== q.options[q.answer]) errors.push(`quiz ${b.id} question ${i + 1}: prints ${JSON.stringify(r.stdout)}, not the answer ${JSON.stringify(q.options[q.answer])}`);
    if (new Set(q.options).size !== q.options.length) errors.push(`quiz ${b.id} question ${i + 1}: duplicate options`);
  });
  if (b.t === 'example') {
    const c = build(b.code);
    if (c.status) { errors.push(`${b.id}: example does not compile\n${c.stderr}`); continue; }
    if (c.stderr) console.log(`(warning in example ${b.id}: allowed only if the text explains it)\n${c.stderr}`);
    const r = exec(b);
    if (!quiet) console.log(`--- example ${b.id}, exit ${r.status}\n${r.stdout}`);
  }
}
fs.rmSync(d, { recursive: true });
console.log(errors.length ? `\nFAILED:\n${errors.join('\n')}` : `\nOK: ${blocks.filter(b => b.t === 'exercise').length} exercises, ${blocks.filter(b => b.t === 'example').length} examples, ${blocks.filter(b => b.t === 'quiz').reduce((n, b) => n + b.questions.length, 0)} quiz questions`);
process.exit(errors.length ? 1 : 0);
JS
