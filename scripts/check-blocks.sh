#!/usr/bin/env bash
# Checks one content file in isolation, without touching generated files:
#   bash scripts/check-blocks.sh lib/lessons/practice-numbers.ts
#   bash scripts/check-blocks.sh lib/projects/student-records.ts
# For every exercise: the solution compiles without warnings (-std=c17 -Wall -Wextra), runs every test
# without crashing, and (fix/modify) the starter fails at least one test. Every example compiles and runs.
# Every [[link]] must exist in lib/conceptIndex.ts (concepts added by the file itself are accepted, and so are
# the ids listed in the file named by PLANNED, for work in progress across several files).
# Prints each solution's output per test so that it can be read and checked against the task text.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
FILE=$1
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
npx tsc "$FILE" lib/exerciseCheck.ts --outDir "$OUT" --rootDir "$ROOT" --module commonjs --target es2020 --skipLibCheck >/dev/null
node - "$OUT/${FILE%.ts}.js" "${2:-}" "$OUT/lib/exerciseCheck.js" <<'JS'
const [mod, quiet, chk] = process.argv.slice(2);
const { checkPlan, unmetRequirements } = require(chk);
const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const m = require(mod);
let blocks = [];
// lessons (blocks), block lists, and catalogue families (items with a body)
const collect = (v) => Array.isArray(v) ? v.flatMap(x => x && x.items ? x.items.flatMap(i => i.body || []) : x && x.body ? x.body : [x]) : (v && v.blocks) || (v && v.families ? collect(v.families) : v && v.items ? collect([v]) : []);
for (const v of Object.values(m)) blocks = blocks.concat(collect(v));
const known = new Set([...fs.readFileSync('lib/conceptIndex.ts', 'utf8').matchAll(/^ "([^"]+)": \{/gm)].map(x => x[1]));
for (const b of blocks) if ((b.t === 'h' || b.t === 'sub') && b.id) known.add(b.id);
// PLANNED=<file>: ids (one per line or space-separated) that another file in progress will define
if (process.env.PLANNED) for (const id of fs.readFileSync(process.env.PLANNED, 'utf8').split(/\s+/).filter(Boolean)) known.add(id);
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
    // Same builds as the exercise page: the program, plus the function-level harness for `fn` tests.
    const runAll = (code) => {
      const runs = new Array(b.tests.length); let warnings = '';
      for (const g of checkPlan(code, b.tests, b.harness)) {
        const c = build(g.code);
        if (c.status) return { compiled: false, stderr: c.stderr };
        warnings += c.stderr;
        g.indices.forEach(i => { runs[i] = exec(b.tests[i]); });
      }
      return { compiled: true, warnings, runs };
    };
    if (b.tests.some(t => t.fn) && !b.harness) { errors.push(`${b.id}: fn tests without a harness`); continue; }
    const sol = runAll(b.solution);
    if (!sol.compiled) { errors.push(`${b.id}: solution does not compile\n${sol.stderr}`); continue; }
    if (sol.warnings) errors.push(`${b.id}: solution has warnings\n${sol.warnings}`);
    const unmet = unmetRequirements(b.solution, b.requires);
    if (unmet.length) errors.push(`${b.id}: the solution misses its own requirements: ${unmet.join('; ')}`);
    const outs = sol.runs;
    outs.forEach((r, i) => {
      if (r.signal || r.error) errors.push(`${b.id}: test ${i + 1} crashed or timed out`);
      if (!quiet) console.log(`--- ${b.id} test ${i + 1}${b.tests[i].fn ? ' [harness]' : ''}${b.tests[i].label ? ' (' + b.tests[i].label + ')' : ''}, exit ${r.status}\n${r.stdout}`);
    });
    const passes = (code) => { const r = runAll(code); return r.compiled && r.runs.every((x, i) => x.stdout === outs[i].stdout && x.status === outs[i].status) && !(b.noWarnings && r.warnings) && !unmetRequirements(code, b.requires).length; };
    if (passes('int main(void) { return 0; }\n')) errors.push(`${b.id}: an empty program passes every test`);
    if (passes(`#include <stdio.h>\nint main(void) { fputs(${JSON.stringify(outs[0].stdout)}, stdout); return ${outs[0].status}; }\n`))
      errors.push(`${b.id}: a program that only prints the first expected output passes every test`);
    if (new Set(b.tests.map(t => JSON.stringify([t.stdin || '', t.args || '', !!t.fn]))).size !== b.tests.length) errors.push(`${b.id}: two tests have the same input`);
    if (b.kind === 'fix' || b.kind === 'modify') {
      if (passes(b.starter)) errors.push(`${b.id}: the starter already passes every test`);
    } else {
      const c = build(b.starter);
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
