// Compile-and-link lab: the recording matches the scenarios, each mistake shows up at the stage the page says,
// and the request parser only accepts the three lab files.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const L = process.env.LIB;
const { SCENARIOS, STAGES, STAGE_COMMANDS, fingerprint } = require(`${L}/buildLab.js`);
const ROOT = path.join(__dirname, '..', '..');
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/buildlab/recorded.json'), 'utf8'));

const firstFailure = r => r.stages.find(s => s.runs.some(x => x.exit !== 0));
const WHERE = { correct: null, 'missing-object': ['link', /undefined reference to `add'/], 'missing-include': ['compile', /call_count.* undeclared/],
  'misspelt-call': ['link', /undefined reference to `sqaure'/], 'duplicate-definition': ['link', /multiple definition of `square'/],
  'extern-no-definition': ['link', /undefined reference to `call_count'/], 'static-function': ['link', /undefined reference to `clamp'/] };

test('every scenario has an up-to-date recording that fails where the page says', () => {
  for (const s of SCENARIOS) {
    const r = rec.scenarios[s.id];
    assert.ok(r, `${s.id} is not recorded: run node scripts/buildlab-record.mjs`);
    assert.equal(r.fp, fingerprint(s.files, s.linkUtils), `${s.id}: recording is stale: run node scripts/buildlab-record.mjs`);
    const bad = firstFailure(r.result);
    const want = WHERE[s.id];
    if (!want) {
      assert.equal(bad, undefined);
      assert.equal(r.result.stages.find(x => x.stage === 'run').runs[0].stdout, 'add(2, 3)  = 5\nsquare(4)  = 16\ncalls made = 2\n');
    } else {
      assert.equal(bad.stage, want[0], s.id);
      assert.match(bad.runs.map(x => x.stderr).join(''), want[1], s.id);
      // stages after a failed build step are skipped, never shown as passing
      const after = r.result.stages.slice(r.result.stages.indexOf(bad) + 1).filter(x => x.stage !== 'objects' || want[0] !== 'link');
      for (const x of after) if (['link', 'executable', 'run'].includes(x.stage) || want[0] === 'compile') assert.ok(x.skipped, `${s.id}: ${x.stage} should be skipped`);
    }
  }
});

test('the symbol tables show what the page explains', () => {
  const r = rec.scenarios.correct.result.stages.find(x => x.stage === 'objects').runs;
  const nm = cmd => r.find(x => x.command === cmd).stdout;
  assert.match(nm('nm main.o'), / U add\n/); assert.match(nm('nm main.o'), / U call_count\n/); assert.match(nm('nm main.o'), / T main\n/);
  assert.match(nm('nm math_utils.o'), / T square\n/); assert.match(nm('nm math_utils.o'), / B call_count\n/); assert.match(nm('nm math_utils.o'), / t clamp\n/);
  assert.match(r.find(x => x.command.startsWith('readelf -r')).stdout, /R_X86_64_PLT32\s+0+\s+add/);
});

test('stages and commands line up; the request parser accepts only the three files', async () => {
  const { buildLabPlan, parseBuildLabRequest, buildLabLocal } = await import(path.join(ROOT, 'lib/runner/local.mjs'));
  assert.deepEqual(STAGES.slice(1).map(s => s.id), buildLabPlan().map(s => s.stage));
  for (const s of STAGES) assert.ok(s.id in STAGE_COMMANDS);
  assert.ok(parseBuildLabRequest({}).error);
  assert.ok(parseBuildLabRequest({ files: { 'main.c': '' } }).error);
  const ok = parseBuildLabRequest({ files: { 'main.c': 'a', 'math_utils.c': 'b', 'math_utils.h': 'c', '../etc/passwd': 'x' } });
  assert.deepEqual(Object.keys(ok.req.files).sort(), ['main.c', 'math_utils.c', 'math_utils.h']);
  // a live build agrees with the recording
  const s = SCENARIOS.find(x => x.id === 'duplicate-definition');
  const live = await buildLabLocal({ files: s.files, linkUtils: s.linkUtils });
  assert.equal(firstFailure(live).stage, 'link');
});
