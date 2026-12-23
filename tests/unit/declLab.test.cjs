// Declaration visualiser. The parsed type of every sample is checked against gcc: the type name the model writes
// must be the same type as the declared identifier (__builtin_types_compatible_p), and sizeof must agree.
// Declarations the model rejects as constraint violations must not compile.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const D = require(`${process.env.LIB}/declLab.js`);

test('the ten declarations of the lesson read correctly', () => {
  const e = s => D.parse(s).english;
  assert.equal(e('int a;'), 'a is an int');
  assert.equal(e('extern int a;'), 'a is an int');
  assert.equal(e('int *a;'), 'a is a pointer to int');
  assert.equal(e('int **a;'), 'a is a pointer to pointer to int');
  assert.equal(e('int *a[5];'), 'a is an array of 5 pointers to int');
  assert.equal(e('int (*a)[5];'), 'a is a pointer to array of 5 int');
  assert.equal(e('int (*a)(int);'), 'a is a pointer to function taking (int) returning int');
  assert.equal(e('int *a(void);'), 'a is a function taking no arguments returning pointer to int');
  assert.equal(e('int (*a[5])(int);'), 'a is an array of 5 pointers to function taking (int) returning int');
  assert.equal(D.parse('int (*a[5])(int)').typeName, 'int (*[5])(int)');
  assert.equal(D.parse('const int *const p').typeName, 'const int * const');
  assert.equal(D.parse('char *(*f)(void)').typeName, 'char *(*)(void)');
});

test('parts and steps', () => {
  const p = D.parse('int (*a[5])(int);');
  assert.equal(p.parts.identifier, 'a');
  assert.deepEqual(p.parts.arrayDims, ['[5]']);
  assert.equal(p.parts.pointerLevels, 1);
  assert.deepEqual(p.parts.params, ['int']);
  assert.equal(p.parts.returnType, 'int');
  assert.deepEqual(p.steps.map(s => s.dir), ['start', 'right', 'left', 'right', 'left']);
  assert.equal(p.size, 40);
  assert.equal(D.parse('int *a(void)').entity, 'function');
  assert.equal(D.parse('typedef int (*binop)(int, int)').entity, 'type alias');
  assert.deepEqual(D.parse('const int *const p').parts.qualifiers, ['const (on pointer level 1)', 'const (on the base type)']);
});

test('unsupported or malformed input gets a clear message', () => {
  for (const s of ['', 'int a = 3;', 'int a, b;', 'int 3x;', 'struct { int x; } s;', 'long long long x;', 'int int x;', 'x;', 'int a[n];', 'int f(...);'])
    assert.equal(D.tryParse(s).ok, false, s);
});

let gcc = true;
try { execFileSync('gcc', ['--version']); } catch { gcc = false; }

const GOOD = [...D.DECL_EXAMPLES, 'unsigned long long u;', 'long double ld;', 'signed char sc;', 'short s[7];', 'int m[2][3][4];',
  'char *(*(*x)[3])(void);', 'int (*(*fp)(int))[4];', 'volatile int *vp;', 'int *restrict rp;', 'void *vptr;', '_Bool flag;',
  'struct node *next;', 'enum colour c;', 'int (*cmp)(const void *, const void *);', 'double (*ops[4])(double, double);',
  'int sum(int count, ...);', 'void qsort_like(void *base, int n, int (*cmp)(const void *, const void *));', 'int g(int a[10]);',
  'static const int values[5];', 'register int r;', 'int arr[];', 'unsigned u2;', 'long int li;', 'char (*(*pa)[2])[3];'];
const BAD = ['int a[5](int);', 'int f(void)[3];', 'int f(void)(int);', 'void v;', 'restrict int *p;', 'void arr[3];', 'int m[][];', 'struct node n[2];'];

test(`gcc agrees with the model's types and sizes for ${GOOD.length} declarations`, { skip: !gcc && 'gcc not installed' }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'decl-'));
  try {
    const lines = ['#include <stddef.h>', 'struct node; enum colour { RED };'];
    GOOD.forEach((src, i) => {
      const p = D.parse(src);
      assert.deepEqual(p.errors, [], src);
      const name = `v${i}`;
      // rename the identifier; block scope for auto/register, file scope otherwise
      const decl = p.canonical.replace(new RegExp(`\\b${p.name}\\b`), name);
      const isBlock = p.storage === 'auto' || p.storage === 'register';
      const tname = p.entity === 'type alias' ? name : `__typeof__(${name})`;
      const asserts = [`_Static_assert(__builtin_types_compatible_p(${tname}, ${p.typeName}), ${JSON.stringify(src)});`];
      if (typeof p.size === 'number') asserts.push(`_Static_assert(sizeof(${p.entity === 'type alias' ? name : name}) == ${p.size}, ${JSON.stringify(src + ' size')});`);
      if (isBlock) lines.push(`void f${i}(void) { ${decl} ${asserts.join(' ')} (void)${name}; }`);
      else lines.push(decl, ...asserts);
    });
    fs.writeFileSync(path.join(d, 'p.c'), lines.join('\n') + '\n');
    const c = spawnSync('gcc', ['-std=gnu17', '-c', 'p.c', '-o', 'p.o', '-w'], { cwd: d, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
    assert.equal(c.status, 0, c.stderr + '\n' + lines.join('\n'));
  } finally { fs.rmSync(d, { recursive: true }); }
});

test(`declarations the model rejects do not compile (${BAD.length})`, { skip: !gcc && 'gcc not installed' }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'decl-'));
  try {
    for (const src of BAD) {
      const r = D.tryParse(src);
      assert.ok(!r.ok || r.p.errors.length, `model should reject ${src}`);
      fs.writeFileSync(path.join(d, 'p.c'), `struct node;\n${src}\n`);
      const c = spawnSync('gcc', ['-std=c17', '-pedantic-errors', '-c', 'p.c', '-o', 'p.o'], { cwd: d, encoding: 'utf8' });
      assert.notEqual(c.status, 0, `gcc accepted ${src}`);
    }
  } finally { fs.rmSync(d, { recursive: true }); }
});
