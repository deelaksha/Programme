#!/bin/bash
# Regenerates the two generated files and checks cross-references.
#
#   lib/conceptIndex.ts  every linkable concept (id -> title, href) + patterns to spot concepts in example code
#   lib/expected.ts      the real output of every example (gcc -std=c17), keyed "<lessonId>-<i>" / "<catalogId>/<item>-<i>"
#
# Usage:  npm run gen              (everything)
#         ONLY=exercises npm run gen  (exercises and quizzes only: fast)
#         npm run gen -- --no-run  (skip compiling/running examples; only the index + link check)
# Links are written [[id]] or [[id|label]] in any text (not inside `code`).
# Fails if a [[link]] points to an unknown concept or a concept id is defined twice.
# PLANNED=<file> treats the ids listed in that file (one per line) as existing (for work in progress).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
npx tsc lib/lessons.ts lib/catalog/index.ts lib/parts.ts lib/slug.ts lib/exerciseCheck.ts --outDir "$OUT" --module commonjs --target es2020 --skipLibCheck
node - "$OUT" "${1:-}" <<'JS'
const [out, flag] = process.argv.slice(2);
const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const { LESSONS } = require(out + '/lessons.js');
const { CATALOGS } = require(out + '/catalog/index.js');
const { lessonParts, partHref } = require(out + '/parts.js');
const { slug } = require(out + '/slug.js');
const { checkPlan, unmetRequirements } = require(out + '/exerciseCheck.js');

const PREFIX = { headers: 'hdr', 'format-specifiers': 'fmt', keywords: 'kw', 'escapes-literals': 'esc', functions: 'fn', operators: 'op', tools: 'tool' };
// keywords whose page is worth a chip when they appear in code (types link to their lesson pages instead)
const KW_CHIPS = new Set(['sizeof', 'const', 'static', 'extern', 'typedef', 'enum', 'struct', 'union', 'switch', 'goto', 'volatile',
  'register', 'restrict', 'inline', '_Generic', '_Static_assert', '_Alignof', '_Alignas', '_Atomic', '_Thread_local', '_Noreturn', 'auto', 'do', 'break', 'continue']);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const concepts = {}, match = [], errors = [];
const add = (id, c) => { if (concepts[id]) errors.push(`concept id "${id}" is defined twice (${concepts[id].href} and ${c.href})`); concepts[id] = c; };

for (const l of LESSONS) {
  add(`lesson:${l.id}`, { title: l.title, href: `/learn/${l.id}`, kind: 'lesson' });
  for (const p of lessonParts(l)) {
    const href = partHref(l.id, p.slug);
    const h = l.blocks.find(b => b.t === 'h' && b.slug === p.slug);
    if (h && h.id) add(h.id, { title: h.text, href, kind: 'concept' });
    for (const { b } of p.blocks) {
      if (b.t === 'sub' && b.id) add(b.id, { title: b.text, href: `${href}#${slug(b.text)}`, kind: 'concept' });
      if (b.t === 'typecard') {
        const id = `type:${b.name.startsWith('_') ? '_' : ''}${slug(b.name)}`;   // keep _Bool distinct from bool
        add(id, { title: b.name, href, kind: 'type' });
        for (const name of b.name.split(/\s+and\s+|\s*\/\s*/))   // "int8_t and uint8_t" -> both names
          match.push([`\\b${name.trim().split(/\s+/).map(esc).join('\\s+')}\\b`, id]);
      }
    }
  }
}
for (const c of CATALOGS) for (const f of c.families) for (const it of f.items) {
  const pre = PREFIX[c.id];
  const href = `/ref/${c.id}/${it.slug}`;
  add(`${pre}:${it.slug}`, { title: it.name, href, kind: pre });
  for (const b of it.body) if (b.t === 'sub' && b.id) add(b.id, { title: b.text, href: `${href}#${slug(b.text)}`, kind: 'concept' });
  if (pre === 'fn') for (const fn of it.name.split(/[^A-Za-z0-9_]+/).filter(Boolean)) match.push([`\\b${esc(fn)}\\s*\\(`, `fn:${it.slug}`]);
  if (pre === 'hdr') match.push([`#\\s*include\\s*${esc(it.name)}`, `hdr:${it.slug}`]);
  if (pre === 'kw' && KW_CHIPS.has(it.name)) match.push([`\\b${esc(it.name)}\\b`, `kw:${it.slug}`]);
}
// bare `unsigned` means unsigned int
if (concepts['type:unsigned-int']) match.push(['\\bunsigned\\b(?!\\s+(?:char|short|long|int)\\b)', 'type:unsigned-int']);
match.sort((a, b) => b[0].length - a[0].length);

// every [[id]] or [[id|label]] in any text field must resolve
const planned = new Set(process.env.PLANNED ? fs.readFileSync(process.env.PLANNED, 'utf8').split(/\s+/).filter(Boolean) : []);
const missing = new Map();
function scan(v, where) {
  if (typeof v === 'string') { for (const m of v.replace(/`[^`]*`/g, '').matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) if (!concepts[m[1]] && !planned.has(m[1])) missing.set(m[1], where); }
  else if (Array.isArray(v)) v.forEach(x => scan(x, where));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'code') scan(x, where);
}
for (const l of LESSONS) scan(l, `lesson ${l.id}`);
for (const c of CATALOGS) for (const f of c.families) for (const it of f.items) scan(it, `${c.id}/${it.slug}`);
for (const [id, where] of missing) errors.push(`unknown concept [[${id}]] in ${where}`);

fs.writeFileSync('lib/conceptIndex.ts',
  '// Generated by scripts/generate.sh. Do not edit.\n' +
  "export type Concept = { title: string; href: string; kind: 'lesson' | 'concept' | 'type' | 'fn' | 'hdr' | 'kw' | 'fmt' | 'esc' | 'op' | 'tool' };\n" +
  'export const CONCEPTS: Record<string, Concept> = ' + JSON.stringify(concepts, null, 1) + ';\n' +
  '/** [regex source, concept id], longest first: finds concepts used in example code. */\n' +
  'export const CODE_MATCH: [string, string][] = ' + JSON.stringify(match) + ';\n');
console.log(`concepts: ${Object.keys(concepts).length}, code patterns: ${match.length}`);

function allExamples() {
  return [...LESSONS.flatMap(l => l.blocks), ...CATALOGS.flatMap(c => c.families.flatMap(f => f.items.flatMap(it => it.body)))].filter(b => b.t === 'example');
}
const blocksOf = t => LESSONS.flatMap(l => l.blocks).filter(b => b.t === t);
{ // every example, exercise and quiz has a unique stable id
  const seen = new Set();
  for (const b of [...allExamples(), ...blocksOf('exercise'), ...blocksOf('quiz'), ...blocksOf('trace'), ...blocksOf('expand'), ...blocksOf('files'), ...blocksOf('tool')]) {
    if (!b.id) errors.push(`example without an id: "${b.title}"`);
    else if (seen.has(b.id)) errors.push(`example id used twice: ${b.id}`);
    seen.add(b.id);
  }
}
if (flag !== '--no-run') {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'exp-')), d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'exp2-'));
  const res = {}, meta = {}; let n = 0, bad = 0;
  const FLAGS = ['-std=c17', '-Wall', '-Wextra'];
  const exec = (cwd, prog, b) => cp.spawnSync(prog, (b.args || '').split(/\s+/).filter(Boolean), { cwd, input: b.stdin || '', encoding: 'utf8', timeout: 5000 });
  const run = (key, b) => {
    n++; fs.writeFileSync(d + '/main.c', b.code);
    const c = cp.spawnSync('gcc', [...FLAGS, 'main.c', '-o', 'prog', '-lm'], { cwd: d, encoding: 'utf8' });
    if (c.status) { bad++; errors.push(`example does not compile: ${key} "${b.title}"\n${c.stderr}`); return; }
    if (c.stderr && !/Surprising comparison/.test(b.title)) console.log(`warning in ${key} "${b.title}"`);
    const r1 = exec(d, './prog', b);
    // A second run under another name and folder: output that depends on argv[0], addresses or time differs.
    fs.copyFileSync(d + '/prog', d2 + '/a.out'); fs.chmodSync(d2 + '/a.out', 0o755);
    const r2 = exec(d2, './a.out', b);
    res[key] = r1.stdout;
    const m = {};
    if (r1.error && r1.error.code === 'ETIMEDOUT') m.timeout = true;
    if (r1.signal) m.signal = r1.signal;
    else if (r1.status) m.status = r1.status;
    if (r1.stdout !== r2.stdout) m.varies = true;
    if (Object.keys(m).length) meta[key] = m;
  };
  // ONLY=exercises: check exercises and quizzes only (fast); lib/expected.ts and the traces are left as they are.
  const only = process.env.ONLY;
  if (only !== 'exercises') for (const b of allExamples()) run(b.id, b);
  const gccVersion = cp.spawnSync('gcc', ['-dumpfullversion'], { encoding: 'utf8' }).stdout.trim();
  const env = { compiler: `gcc ${gccVersion}`, flags: [...FLAGS, '-lm'].join(' '), platform: `${os.platform()} ${os.arch()}` };
  if (only !== 'exercises') fs.writeFileSync('lib/expected.ts', '// Generated by scripts/generate.sh: the real output of every example.\n' +
    '// Keys are the examples\' stable `id` fields (frozen from their original positions; never renumbered).\n' +
    'export const EXPECTED: Record<string, string> = ' + JSON.stringify(res, null, 2) + ';\n\n' +
    '/** Examples whose run is not a plain "exit 0 with fixed output": exit status, crash signal, or output that differs between runs. */\n' +
    'export const EXPECTED_META: Record<string, { status?: number; signal?: string; timeout?: boolean; varies?: boolean }> = ' + JSON.stringify(meta, null, 2) + ';\n\n' +
    '/** Where the recorded output came from. */\n' +
    'export const EXPECTED_ENV = ' + JSON.stringify(env, null, 2) + ' as const;\n');
  console.log(`examples: ${n}, failed: ${bad}, non-zero exit: ${Object.values(meta).filter(m => m.status).length}, signals: ${Object.values(meta).filter(m => m.signal).length}, varying output: ${Object.values(meta).filter(m => m.varies).length}`);

  // Exercises: the expected output of each test is the real output of the reference solution.
  const compileRun = (code, tests) => {
    fs.writeFileSync(d + '/ex.c', code);
    const c = cp.spawnSync('gcc', [...FLAGS, 'ex.c', '-o', 'ex', '-lm'], { cwd: d, encoding: 'utf8' });
    if (c.status) return { compiled: false, stderr: c.stderr };
    return { compiled: true, warnings: c.stderr, runs: tests.map(t => { const r = exec(d, './ex', t); return { stdout: r.stdout, status: r.status, signal: r.signal, timeout: r.error?.code === 'ETIMEDOUT' }; }) };
  };
  const exp = {}; let nx = 0, nq = 0;
  // Builds the program the way the exercise page does (lib/exerciseCheck.ts checkPlan: the program itself, plus the
  // function-level harness for `fn` tests) and returns one run per test, or the compile error.
  const checkRun = (code, b) => {
    const runs = new Array(b.tests.length); let warnings = '';
    for (const g of checkPlan(code, b.tests, b.harness)) {
      const r = compileRun(g.code, g.indices.map(i => b.tests[i]));
      if (!r.compiled) return { compiled: false, stderr: r.stderr };
      warnings += r.warnings;
      g.indices.forEach((ti, k) => { runs[ti] = r.runs[k]; });
    }
    return { compiled: true, warnings, runs };
  };
  const passesAll = (r, id, b, code) => r.compiled && r.runs.every((x, i) => x.stdout === exp[id][i].stdout && x.status === exp[id][i].status)
    && !(b.noWarnings && r.warnings) && unmetRequirements(code, b.requires).length === 0;
  const exStats = { harness: 0, noWarnings: 0, requires: 0, fixedOutput: [] };
  for (const b of blocksOf('exercise')) {
    nx++;
    if (!b.tests.length) { errors.push(`exercise ${b.id} has no tests`); continue; }
    if (b.tests.some(t => t.fn) && !b.harness) { errors.push(`exercise ${b.id}: a test has fn: true but there is no harness`); continue; }
    if (b.harness) exStats.harness++;
    if (b.noWarnings) exStats.noWarnings++;
    if (b.requires) exStats.requires++;
    const sol = checkRun(b.solution, b);
    if (!sol.compiled) { errors.push(`exercise ${b.id}: the solution does not compile\n${sol.stderr}`); continue; }
    if (sol.warnings) errors.push(`exercise ${b.id}: the solution compiles with warnings\n${sol.warnings}`);
    const bad = sol.runs.find(r => r.signal || r.timeout);
    if (bad) { errors.push(`exercise ${b.id}: the solution crashed or timed out`); continue; }
    exp[b.id] = sol.runs.map(r => ({ stdout: r.stdout, status: r.status }));
    const unmet = unmetRequirements(b.solution, b.requires);
    if (unmet.length) errors.push(`exercise ${b.id}: the solution does not meet its own requirements: ${unmet.join('; ')}`);
    // A program that does nothing must fail at least one test: otherwise "solved" would mean nothing.
    const emptyProg = 'int main(void) { return 0; }\n';
    if (passesAll(checkRun(emptyProg, b), b.id, b, emptyProg))
      errors.push(`exercise ${b.id}: an empty program passes every test; add a test with real output`);
    // A program that only prints the first expected output must fail too, unless the exercise is about the build
    // itself (noWarnings: the fix is in the code that compiles, and the harness proves the function works).
    const printOnly = `#include <stdio.h>\nint main(void) { fputs(${JSON.stringify(exp[b.id][0].stdout)}, stdout); return ${exp[b.id][0].status}; }\n`;
    if (passesAll(checkRun(printOnly, b), b.id, b, printOnly)) exStats.fixedOutput.push(b.id);
    if (b.kind === 'fix' || b.kind === 'modify') {
      const st = checkRun(b.starter, b);
      if (passesAll(st, b.id, b, b.starter))
        errors.push(`exercise ${b.id}: the starter code already passes every test, so there is nothing to ${b.kind}`);
    }
  }
  if (exStats.fixedOutput.length) {
    const msg = `exercises a hard-coded printf passes (${exStats.fixedOutput.length}): ${exStats.fixedOutput.join(', ')}`;
    if (process.env.ALLOW_FIXED_OUTPUT) console.log('warning: ' + msg); else errors.push(msg + '\n  add tests with different inputs, or a function-level harness (fn tests)');
  }
  console.log(`exercise checks: ${exStats.harness} with a function-level harness, ${exStats.noWarnings} require a warning-free build, ${exStats.requires} with source requirements`);
  // Quizzes: a "what does it print" answer must be exactly what the program prints.
  for (const b of blocksOf('quiz')) for (const [i, q] of b.questions.entries()) {
    nq++;
    if (q.answer < 0 || q.answer >= q.options.length) errors.push(`quiz ${b.id} question ${i + 1}: answer index out of range`);
    if (!q.code) continue;
    const r = compileRun(q.code, [{ stdin: q.stdin }]);
    if (!r.compiled) { if (q.output) errors.push(`quiz ${b.id} question ${i + 1}: the code does not compile\n${r.stderr}`); continue; }
    if (q.output && r.runs[0].stdout.replace(/\n$/, '') !== q.options[q.answer]) errors.push(`quiz ${b.id} question ${i + 1}: the program prints ${JSON.stringify(r.runs[0].stdout)}, not the answer ${JSON.stringify(q.options[q.answer])}`);
    if (q.output && q.options.filter(o => o === q.options[q.answer]).length > 1) errors.push(`quiz ${b.id} question ${i + 1}: duplicate options`);
  }
  // Traces: step the real program with gdb and save every state for the trace player (public/traces/<id>.json).
  const traces = blocksOf('trace');
  if (only !== 'exercises' && (traces.length || blocksOf('expand').length || blocksOf('files').length || blocksOf('tool').length)) {
    // gdb and the program get the same small environment whoever runs gen: stack addresses depend on its size.
    const FIXED_ENV = { PATH: '/usr/bin:/bin', HOME: os.homedir(), SHELL: '/bin/sh', LANG: 'C' };
    const td = fs.mkdtempSync(path.join('/tmp', 'trace-'));
    fs.writeFileSync(td + '/unbuf.c', '#include <stdio.h>\n__attribute__((constructor)) static void trace_unbuffered_(void) { setvbuf(stdout, NULL, _IONBF, 0); }\n');
    cp.spawnSync('gcc', ['-std=c17', '-g', '-O0', '-c', 'unbuf.c', '-o', 'unbuf.o'], { cwd: td });
    fs.mkdirSync('public/traces', { recursive: true });
    const keep = new Set();
    for (const b of traces) {
      keep.add(b.id + '.json');
      fs.writeFileSync(td + '/prog.c', b.code);
      fs.writeFileSync(td + '/in.txt', b.stdin || '');
      const c = cp.spawnSync('gcc', [...FLAGS, '-g', '-O0', 'prog.c', 'unbuf.o', '-o', 'prog', '-lm'], { cwd: td, encoding: 'utf8' });
      if (c.status) { errors.push(`trace ${b.id} does not compile\n${c.stderr}`); continue; }
      if (c.stderr) errors.push(`trace ${b.id} compiles with warnings\n${c.stderr}`);
      const g = cp.spawnSync('gdb', ['-batch', '-nx', '-x', path.resolve('scripts/gdbtrace.py'), '--args', './prog', ...(b.args || '').split(/\s+/).filter(Boolean)],
        { cwd: td, encoding: 'utf8', timeout: 120000, env: { ...FIXED_ENV, TRACE_SRC: 'prog.c', TRACE_IN: 'in.txt', TRACE_OUT: 'out.txt', TRACE_JSON: 't.json', TRACE_MAX: String(b.max || 400), ...(b.addrs ? { TRACE_ADDR: '1' } : {}), ...(b.watch ? { TRACE_WATCH: JSON.stringify(b.watch) } : {}) } });
      if (!fs.existsSync(td + '/t.json')) { errors.push(`trace ${b.id}: gdb produced no trace\n${g.stderr || g.error}`); continue; }
      const t = JSON.parse(fs.readFileSync(td + '/t.json', 'utf8'));
      fs.rmSync(td + '/t.json');
      if (!t.steps.length) { errors.push(`trace ${b.id}: no steps recorded`); continue; }
      // The traced run must behave like a normal run of the same program.
      const plain = t.truncated ? null : compileRun(b.code, [{ stdin: b.stdin, args: b.args }]);
      if (plain && plain.compiled && (plain.runs[0].stdout !== t.out || plain.runs[0].status !== t.status))
        errors.push(`trace ${b.id}: the traced run differs from a normal run`);
      t.env = `gcc ${gccVersion} -O0 -g, gdb, ${os.platform()} ${os.arch()}`;
      fs.writeFileSync(`public/traces/${b.id}.json`, JSON.stringify(t));
    }
    // Preprocessor views: the real output of gcc -E -P for the snippet.
    for (const b of blocksOf('expand')) {
      keep.add(b.id + '.json');
      fs.writeFileSync(td + '/pp.c', b.code);
      const r = cp.spawnSync('gcc', ['-std=c17', '-E', '-P', ...(b.flags || '').split(/\s+/).filter(Boolean), 'pp.c'], { cwd: td, encoding: 'utf8' });
      if (r.status) { errors.push(`expand ${b.id}: gcc -E failed\n${r.stderr}`); continue; }
      fs.writeFileSync(`public/traces/${b.id}.json`, JSON.stringify({ expanded: r.stdout.replace(/\n{3,}/g, '\n\n').trim() + '\n', cmd: `gcc -std=c17 -E -P ${b.flags || ''}`.trim() + ' file.c', env: `gcc ${gccVersion}` }));
    }
    // Multi-file programs: compile every .c file together, run, record.
    for (const b of blocksOf('files')) {
      keep.add(b.id + '.json');
      const md = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-'));
      for (const f of b.files) fs.writeFileSync(path.join(md, f.name), f.code);
      if (b.commands) {
        // A recorded terminal session. Make prints recipes with tabs; output is kept byte for byte, only the
        // temporary folder is shortened. Commands run one after another, like a learner typing them.
        let transcript = '';
        for (const cmd of b.commands) {
          const r = cp.spawnSync('sh', ['-c', `exec 2>&1; ${cmd}`], { cwd: md, input: b.stdin || '', encoding: 'utf8', timeout: 60000, env: FIXED_ENV });
          transcript += `$ ${cmd}\n${r.stdout || ''}${r.status ? `(exit status ${r.status})\n` : ''}`;
        }
        transcript = transcript.split(md + '/').join('').split(md).join('.');
        const mk = cp.spawnSync('make', ['--version'], { encoding: 'utf8' }).stdout.split('\n')[0];
        fs.writeFileSync(`public/traces/${b.id}.json`, JSON.stringify({ transcript, env: `gcc ${gccVersion}, ${mk}` }));
        fs.rmSync(md, { recursive: true });
        continue;
      }
      const srcs = b.files.map(f => f.name).filter(n => n.endsWith('.c'));
      const c = cp.spawnSync('gcc', [...FLAGS, ...srcs, '-o', 'prog', '-lm'], { cwd: md, encoding: 'utf8' });
      if (c.status) { errors.push(`files ${b.id} does not build\n${c.stderr}`); continue; }
      if (c.stderr) errors.push(`files ${b.id} builds with warnings\n${c.stderr}`);
      const r = cp.spawnSync('./prog', [], { cwd: md, input: b.stdin || '', encoding: 'utf8', timeout: 5000 });
      fs.writeFileSync(`public/traces/${b.id}.json`, JSON.stringify({ out: r.stdout, status: r.status, cmd: `gcc ${FLAGS.join(' ')} ${srcs.join(' ')} -o prog -lm`, env: `gcc ${gccVersion}` }));
      fs.rmSync(md, { recursive: true });
    }
    // Tool sessions: gdb transcripts, sanitizer reports and compiler diagnostics, exactly as the tools print them.
    for (const b of blocksOf('tool')) {
      keep.add(b.id + '.json');
      const md = fs.mkdtempSync(path.join('/tmp', 'tool-'));
      fs.writeFileSync(md + '/prog.c', b.code);
      fs.writeFileSync(md + '/input.txt', b.stdin || '');
      const extra = (b.flags || '').split(/\s+/).filter(Boolean);
      const san = b.tool === 'asan' ? ['-fsanitize=address'] : b.tool === 'ubsan' ? ['-fsanitize=undefined'] : [];
      const ccArgs = ['-std=c17', '-Wall', '-Wextra', '-g', ...(b.tool === 'gdb' ? ['-O0'] : []), ...san, ...extra, 'prog.c', '-o', 'prog', '-lm'];
      const c = cp.spawnSync('gcc', ccArgs, { cwd: md, encoding: 'utf8' });
      let transcript = '', cmd = 'gcc ' + ccArgs.join(' ');
      if (b.tool === 'warnings') transcript = `$ ${cmd}\n` + c.stderr;
      else if (c.status) { errors.push(`tool ${b.id} does not compile\n${c.stderr}`); continue; }
      else if (b.tool === 'gdb') {
        const args = ['-batch', '-nx', '-q', '-ex', 'set pagination off', '-ex', 'set debuginfod enabled off', '-ex', 'set trace-commands on', ...(b.gdb || []).flatMap(x => ['-ex', x]), './prog'];
        // one stream (2>&1) so messages appear in the order gdb printed them
        const r = cp.spawnSync('sh', ['-c', 'exec gdb "$@" 2>&1', 'gdb', ...args], { cwd: md, encoding: 'utf8', timeout: 60000, env: FIXED_ENV });
        // trace-commands echoes each command as "+cmd" just before its output: show it as a gdb prompt
        const body = ((r.stdout || '') + (r.stderr || '')).split('\n').filter(l => l !== '+set trace-commands on')
          .map(l => (l.startsWith('+') ? '(gdb) ' + l.slice(1) : l)).join('\n');
        transcript = `$ ${cmd}\n$ gdb -q ./prog\n` + body;
      } else {
        const r = cp.spawnSync('sh', ['-c', 'exec ./prog 2>&1'], { cwd: md, input: b.stdin || '', encoding: 'utf8', timeout: 20000 });
        transcript = `$ ${cmd}\n$ ./prog\n` + (r.stdout || '') + (r.stderr || '') + (r.status ? `(exit status ${r.status})\n` : '');
      }
      transcript = transcript.split(md + '/').join('').split(md).join('.')
        .replace(/==\d+==/g, '==PID==').replace(/process \d+/g, 'process PID').replace(/ \(BuildId: [0-9a-f]+\)/g, '')
        .split('\n').filter(l => !/libthread_db|Thread debugging using|debuginfod/.test(l)).join('\n');
      fs.writeFileSync(`public/traces/${b.id}.json`, JSON.stringify({ transcript, env: `gcc ${gccVersion}${b.tool === 'gdb' ? ', ' + cp.spawnSync('gdb', ['--version'], { encoding: 'utf8' }).stdout.split('\n')[0] : ''}` }));
      fs.rmSync(md, { recursive: true });
    }
    for (const f of fs.readdirSync('public/traces')) if (!keep.has(f)) fs.rmSync('public/traces/' + f);
    console.log(`traces: ${traces.length}`);
  }
  fs.writeFileSync('lib/exercises.ts', '// Generated by scripts/generate.sh: the real output of each exercise\'s reference solution, per test case.\n' +
    'export const EXERCISE_EXPECTED: Record<string, { stdout: string; status: number }[]> = ' + JSON.stringify(exp, null, 2) + ';\n');
  console.log(`exercises: ${nx}, quiz questions: ${nq}`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
JS
# The compile-and-link lab's recorded builds (public/buildlab/recorded.json).
if [ "${1:-}" != "--no-run" ] && [ "${ONLY:-}" != "exercises" ]; then node scripts/buildlab-record.mjs; fi
