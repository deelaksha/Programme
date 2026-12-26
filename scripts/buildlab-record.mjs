// Records the compile-and-link lab: every scenario of lib/buildLab.ts built for real with the lab's own tool
// sequence (lib/runner/local.mjs buildLabLocal), saved to public/buildlab/recorded.json. Deployments without their
// own runner show this recording, labelled as recorded. Run by `npm run gen`, or alone: node scripts/buildlab-record.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { buildLabLocal } from '../lib/runner/local.mjs';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-'));
execFileSync('npx', ['tsc', 'lib/buildLab.ts', '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
const { SCENARIOS, fingerprint } = createRequire(import.meta.url)(path.join(out, 'buildLab.js'));
const v = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8' }).split('\n')[0].trim(); } catch { return 'unknown'; } };
const rec = { env: { gcc: v('gcc', ['-dumpfullversion']), binutils: v('nm', ['--version']), platform: `${os.platform()} ${os.arch()}` }, scenarios: {} };
for (const s of SCENARIOS) {
  const r = await buildLabLocal({ files: s.files, linkUtils: s.linkUtils });
  if (r.stage !== 'build') throw new Error(`${s.id}: ${r.message}`);
  // temporary folder names would differ on every recording: keep the output reproducible
  rec.scenarios[s.id] = { fp: fingerprint(s.files, s.linkUtils), result: JSON.parse(JSON.stringify(r).replace(/\/tmp\/cc[A-Za-z0-9]+\.o/g, '/tmp/ccXXXXXX.o')) };
  rec.scenarios[s.id].result.ms = 0;
  const failed = r.stages.find(x => x.runs.some(y => y.exit !== 0));
  console.log(`buildlab ${s.id}: ${failed ? `stops at ${failed.stage}` : 'builds and runs'}`);
}
fs.mkdirSync('public/buildlab', { recursive: true });
fs.writeFileSync('public/buildlab/recorded.json', JSON.stringify(rec));
fs.rmSync(out, { recursive: true });
