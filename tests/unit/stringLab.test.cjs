// String lab model. Every sequence is also run as real C (gcc + glibc): bytes and return values must match,
// and each operation is re-run in an oversized sentinel buffer to measure how far it really writes (or reads),
// so the model must flag an overflow exactly when the bytes needed exceed N.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require(`${process.env.LIB}/stringLab.js`);

const lit = s => S.unescape(s);
const CASES = [
  // [N, init literal (escaped) or null, stdin, ops]
  [8, 'hi', '', [{ k: 'strlen' }]],
  [8, '', '', [{ k: 'strcpy', src: 'cat' }, { k: 'strlen' }]],
  [12, 'snow', '', [{ k: 'strcat', src: 'ball' }, { k: 'strncat', src: '!!!', n: 2 }, { k: 'strlen' }]],
  [8, '', '', [{ k: 'strcpy', src: 'too long!' }]],
  [6, '', '', [{ k: 'strncpy', src: 'abcdefgh', n: 6 }, { k: 'strlen' }]],
  [6, '', '', [{ k: 'strncpy', src: 'abcdefgh', n: 6 }, { k: 'loop', from: 5, to: 6, ch: 0, plusI: false }, { k: 'strlen' }]],
  [8, '', 'hello world\nok\n', [{ k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }, { k: 'fgets', size: 8 }]],
  [8, 'apple', '', [{ k: 'strcmp', s2: 'apply' }, { k: 'strcmp', s2: 'app' }, { k: 'strcmp', s2: 'apple' }, { k: 'strcmp', s2: 'b' }]],
  [3, 'abc', '', [{ k: 'strlen' }]],
  [3, 'abcd', '', [{ k: 'strlen' }]],
  [5, 'ab\\0cd', '', [{ k: 'strlen' }, { k: 'strcat', src: 'X' }]],
  [1, '', '', [{ k: 'strcpy', src: '' }, { k: 'strlen' }, { k: 'strcpy', src: 'a' }]],
  [10, null, '', [{ k: 'strcpy', src: 'hey' }, { k: 'strlen' }]],
  [10, null, '', [{ k: 'strlen' }]],
  [10, null, '', [{ k: 'strcat', src: 'x' }]],
  [10, 'x', '', [{ k: 'snprintf', size: 10, fmt: '%s', arg: 'abcdefghijklmno' }, { k: 'strlen' }]],
  [10, 'x', '', [{ k: 'snprintf', size: 0, fmt: '%s', arg: 'abc' }]],
  [10, 'x', '', [{ k: 'snprintf', size: 4, fmt: '%d', arg: '-12345' }]],
  [10, 'x', '', [{ k: 'snprintf', size: 20, fmt: '%d', arg: '2147483647' }]],
  [10, 'x', '', [{ k: 'snprintf', size: 20, fmt: '%s', arg: 'short' }]],
  [4, 'x', 'abc\n', [{ k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }]],
  [4, 'x', 'ab\n', [{ k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }]],
  [4, 'x', 'abcdef', [{ k: 'fgets', size: 1 }, { k: 'fgets', size: 2 }, { k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }]],
  [4, 'x', 'abcdefgh\n', [{ k: 'fgets', size: 10 }]],
  [4, 'x', 'a\n', [{ k: 'fgets', size: 10 }]],
  [4, 'x', '\n\n', [{ k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }, { k: 'fgets', size: 4 }]],
  [6, 'abc', '', [{ k: 'strncpy', src: 'xy', n: 6 }]],
  [6, 'abcde', '', [{ k: 'strncpy', src: 'xy', n: 2 }, { k: 'strlen' }]],
  [6, 'abc', '', [{ k: 'strncpy', src: 'xy', n: 8 }]],
  [6, 'abc', '', [{ k: 'strncpy', src: 'xy', n: 0 }]],
  [6, 'abc', '', [{ k: 'strncat', src: 'defgh', n: 2 }, { k: 'strncat', src: 'z', n: 5 }]],
  [6, 'abc', '', [{ k: 'strncat', src: 'defgh', n: 3 }]],
  [6, 'abc', '', [{ k: 'strcat', src: 'de' }, { k: 'strcat', src: 'f' }]],
  [6, '', '', [{ k: 'loop', from: 0, to: 6, ch: 97, plusI: true }, { k: 'strlen' }]],
  [6, '', '', [{ k: 'loop', from: 0, to: 9, ch: 120, plusI: false }]],
  [6, '', '', [{ k: 'loop', from: 2, to: 2, ch: 120, plusI: false }, { k: 'loop', from: 0, to: 5, ch: 65, plusI: true }, { k: 'strcmp', s2: 'ABCDE' }]],
  [6, 'Zebra', '', [{ k: 'strcmp', s2: 'apple' }, { k: 'strcmp', s2: 'Zebras' }, { k: 'strcmp', s2: '' }]],
  [4, 'abcd', '', [{ k: 'strcmp', s2: 'abcde' }]],
  [4, 'abcd', '', [{ k: 'strcmp', s2: 'abcX' }]],
  [24, 'tab\\there', '', [{ k: 'strlen' }, { k: 'strcat', src: '\\n' }, { k: 'strlen' }]],
  [24, '', '', [{ k: 'strcpy', src: 'abcdefghijklmnopqrstuvw' }, { k: 'strlen' }, { k: 'strcat', src: 'x' }]],
];

// Random sequences, deterministic seed.
let seed = 4242;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const WORDS = ['', 'a', 'hi', 'cat', 'dog', 'apple', 'apply', 'hello', 'banana', 'network', 'interface', 'Ethernet0', 'abcdefghijkl', 'x y z', 'tab\\tsep'];
const word = () => WORDS[rnd(WORDS.length)];
const INPUTS = ['hello world\nhi\n', 'a\n\nbb\n', 'no newline', '', '0123456789abcdef\nxyz\n'];
while (CASES.length < 110) {
  const N = 1 + rnd(24);
  const init = rnd(8) === 0 ? null : (() => { const w = word(); return lit(w).length <= N ? w : ''; })();
  const ops = Array.from({ length: 1 + rnd(5) }, () => {
    const lim = () => rnd(N + 4);
    switch (rnd(9)) {
      case 0: return { k: 'strcpy', src: word() };
      case 1: return { k: 'strncpy', src: word(), n: lim() };
      case 2: return { k: 'strcat', src: word() };
      case 3: return { k: 'strncat', src: word(), n: lim() };
      case 4: return { k: 'strlen' };
      case 5: return { k: 'strcmp', s2: word() };
      case 6: return rnd(2) ? { k: 'snprintf', size: lim(), fmt: '%s', arg: word() } : { k: 'snprintf', size: lim(), fmt: '%d', arg: String(rnd(2000000) - 1000000) };
      case 7: return { k: 'fgets', size: 1 + lim() };
      default: { const from = rnd(N); return { k: 'loop', from, to: from + rnd(N + 3 - from), ch: rnd(3) ? 97 + rnd(26) : 0, plusI: !!rnd(2) }; }
    }
  });
  CASES.push([N, init, INPUTS[rnd(INPUTS.length)], ops]);
}

const setupOf = ([n, init, stdin]) => ({ n, init: init === null ? null : lit(init), stdin });
const runCase = c => S.run(setupOf(c), runOps(c));

test('model: the worked examples', () => {
  let r = runCase(CASES[0]);
  assert.equal(r.steps[1].retNum, 2);
  r = runCase(CASES[3]);
  assert.equal(r.stopped, true);
  assert.equal(r.steps[1].flag.kind, 'overflow');
  assert.equal(r.steps[1].flag.need, 10);
  r = runCase(CASES[4]);
  assert.match(r.steps[1].note, /No `'\\0'` was written/);
  assert.equal(r.steps[2].flag.kind, 'read-past');
  r = runCase(CASES[6]);
  assert.deepEqual(r.steps.slice(1).map(s => s.ret), ['buf', 'buf', 'buf', 'NULL']);
  r = runCase(CASES[7]);
  assert.deepEqual(r.steps.slice(1).map(s => Math.sign(s.retNum)), [-1, 1, 0, -1]);
  assert.equal(r.steps[1].at, 4);
  r = runCase(CASES[9]);
  assert.equal(r.steps[0].flag.kind, 'too-long');
  r = runCase(CASES[8]);
  assert.match(r.steps[0].note, /no `'\\0'` is stored/);
  assert.equal(r.steps[1].flag.kind, 'read-past');
  r = runCase(CASES[13]);
  assert.equal(r.steps[1].flag.kind, 'indeterminate');
  r = runCase(CASES[34]);
  assert.equal(r.steps[1].flag.need, 9);
  assert.deepEqual(r.steps[1].written, [0, 1, 2, 3, 4, 5]);
  assert.equal(S.escape(lit('a\\0b\\n\\"')), 'a\\0b\\n\\"');
  assert.equal(S.escape('\u00001'), '\\0001');
  assert.equal(S.unescape('bad\\q'), null);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

const BIG = 96, SENT = 0xAA;
const cOp = (op, buf, f) => S.opCode(op).replace(/\bbuf\b/g, buf).replace(/\bstdin\b/, f);
const isRead = op => ['strlen', 'strcmp', 'strcat', 'strncat'].includes(op.k);

test(`gcc/glibc agree on ${CASES.length} operation sequences`, { skip: !gcc && 'gcc not installed' }, t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stringlab-'));
  const fns = [], expect = [];
  let flagged = 0, overflowChecked = 0, readChecked = 0, tooLong = [];
  try {
    CASES.forEach((c, ci) => {
      const r = runCase(c), N = c[0];
      fs.writeFileSync(path.join(dir, `in${ci}.txt`), c[2]);
      if (r.steps[0].flag) { tooLong.push([N, setupOf(c).init, true]); flagged++; return; }
      if (c[1] !== null) tooLong.push([N, setupOf(c).init, false]);
      const body = [
        `    char path[512]; snprintf(path, sizeof path, "%s/in${ci}.txt", dir);`,
        '    FILE *in = fopen(path, "r");',
        `    ${S.declCode(setupOf(c))}`,
        '    size_t len; int r; char *p; (void)len; (void)r; (void)p;',
        `    dump(buf, ${N});`,
      ];
      expect.push({ bytes: r.steps[0].bytes, ci });
      // 1) the real program with buf exactly N bytes, up to (not including) the flagged step
      r.steps.slice(1).forEach((s, t) => {
        if (s.flag) return;
        const op = runOps(c)[t];
        body.push(`    ${cOp(op, 'buf', 'in')}`);
        const pr = op.k === 'strlen' ? 'printf("R %zu\\n", len);' : op.k === 'strcmp' || op.k === 'snprintf' ? 'printf("R %d\\n", r);'
          : op.k === 'fgets' ? 'printf("R %s\\n", p == buf ? "buf" : p ? "other" : "NULL");' : op.k === 'loop' ? 'printf("R -\\n");' : '';
        if (pr) body.push(`    ${pr}`);
        else { body.splice(body.length - 1, 1, `    p = ${cOp(op, 'buf', 'in').replace(/;$/, '')}; printf("R %s\\n", p == buf ? "buf" : "other");`); }
        expect.push({ line: `R ${s.ret ?? '-'}`, ci });
        body.push(`    dump(buf, ${N});`);
        expect.push({ bytes: s.bytes, ci });
      });
      body.push('    fclose(in);');
      // 2) every step again on a copy of the state inside a 96-byte buffer, to measure the real reach
      r.steps.slice(1).forEach((s, t) => {
        const op = runOps(c)[t], pre = r.steps[t].bytes;
        if (s.flag) flagged++;
        if (s.flag?.kind === 'indeterminate' || pre.includes(null) && isRead(op)) return;
        const init = `{ ${pre.map(b => (b === null ? SENT : b)).join(', ')} }`;
        if (isRead(op)) {
          // fill past N with non-zero bytes: does the call need anything beyond buf[N-1]?
          const s2 = op.k === 'strcmp' ? `"${S.escape(op.s2)}"` : null;
          body.push(`    { unsigned char pre[] = ${init}; char big[${BIG}]; memset(big, 'Z', ${BIG - 1}); big[${BIG - 1}] = 0; memcpy(big, pre, ${N});`,
            `      printf("X %d\\n", memchr(big, 0, ${N}) == NULL${s2 ? ` && strncmp(big, ${s2}, ${N}) == 0` : ''}); }`);
          expect.push({ line: `X ${s.flag?.kind === 'read-past' ? 1 : 0}`, ci });
          readChecked++;
        }
        if (op.k === 'strlen' || op.k === 'strcmp' || s.flag?.kind === 'read-past') return;
        body.push(`    { unsigned char pre[] = ${init}; char big[${BIG}]; memset(big, ${SENT}, ${BIG}); memcpy(big, pre, ${N});`,
          `      FILE *in = fopen(path, "r"); fseek(in, ${r.steps[t].stdinPos}, SEEK_SET); size_t len; int r; char *p; (void)len; (void)r; (void)p;`,
          `      ${cOp(op, 'big', 'in')}`,
          `      int hi = -1; for (int i = ${N}; i < ${BIG}; i++) if ((unsigned char)big[i] != ${SENT}) hi = i; printf("W %d\\n", hi + 1); fclose(in); }`);
        expect.push({ line: `W ${s.flag?.kind === 'overflow' ? s.flag.need : 0}`, ci });
        overflowChecked++;
      });
      fns.push(`static void case_${ci}(const char *dir)\n{\n${body.join('\n')}\n}`);
    });
    const used = CASES.map((_, ci) => ci).filter(ci => fns.some(f => f.startsWith(`static void case_${ci}(`)));
    const prog = `#include <stdio.h>\n#include <string.h>\nstatic void dump(const char *b, int n)\n{\n    printf("B");\n    for (int i = 0; i < n; i++) printf(" %d", (unsigned char)b[i]);\n    printf("\\n");\n}\n${fns.join('\n')}\nint main(int argc, char **argv)\n{\n    (void)argc;\n${used.map(ci => `    case_${ci}(argv[1]);`).join('\n')}\n    return 0;\n}\n`;
    fs.writeFileSync(path.join(dir, 's.c'), prog);
    execFileSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-w', '-O0', '-fno-builtin', '-o', path.join(dir, 's'), path.join(dir, 's.c')]);
    const out = execFileSync(path.join(dir, 's'), [dir]).toString().trimEnd().split('\n');
    assert.equal(out.length, expect.length, 'line count');
    const bad = [];
    out.forEach((l, i) => {
      const e = expect[i];
      if (e.line !== undefined) { if (l !== e.line) bad.push(`case ${e.ci}: gcc "${l}" vs model "${e.line}"`); return; }
      const got = l.split(' ').slice(1).map(Number);
      if (got.length !== e.bytes.length || e.bytes.some((b, k) => b !== null && b !== got[k])) bad.push(`case ${e.ci}: gcc bytes ${got} vs model ${e.bytes.map(b => b ?? '?')}`);
    });
    assert.deepEqual(bad, []);

    // 3) too-long initialisers: gcc must warn exactly when the model refuses
    for (const [N, init, refused] of tooLong.filter((x, i, a) => a.findIndex(y => y[0] === x[0] && y[1] === x[1]) === i)) {
      fs.writeFileSync(path.join(dir, 'i.c'), `char buf[${N}] = "${S.escape(init)}";\n`);
      const res = require('node:child_process').spawnSync('gcc', ['-std=c17', '-Wall', '-Wextra', '-c', '-o', path.join(dir, 'i.o'), path.join(dir, 'i.c')]);
      assert.equal(/too long/.test(res.stderr.toString()), refused, `char buf[${N}] = "${init}"`);
    }
  } finally { fs.rmSync(dir, { recursive: true }); }
  t.diagnostic(`${flagged} flagged steps, ${overflowChecked} write-reach checks, ${readChecked} read-reach checks, ${tooLong.length} initialisers`);
  assert.ok(flagged >= 10, `only ${flagged} flagged cases`);
  assert.ok(overflowChecked >= 60 && readChecked >= 30, `${overflowChecked} write checks, ${readChecked} read checks`);
});

function runOps(c) {
  return c[3].map(o => ({ ...o, ...(o.src !== undefined ? { src: lit(o.src) } : {}), ...(o.s2 !== undefined ? { s2: lit(o.s2) } : {}), ...(o.fmt === '%s' ? { arg: lit(o.arg) } : {}) }));
}
