// Saved progress: migrations and completion rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = process.env.LIB;
const M = require(`${L}/progressModel.js`);
const { LESSONS } = require(`${L}/lessons.js`);
const { lessonParts, isPageDone, lessonStats, courseStats, pageExamples } = require(`${L}/parts.js`);

// What the deployed v2 store holds for a learner who did a bit of everything.
const V2 = {
  v: 2, visited: ['headers/introduction', 'headers/your-first-program', 'main/anatomy-of-main'],
  completed: ['headers/introduction'], examples: ['headers-16', 'main-20'], visuals: [],
  last: { href: '/ref/functions/printf', title: 'printf · Library functions', at: 1 },
};

test('v2 → v3 keeps everything and splits the last position', () => {
  const p = M.migrate(V2);
  assert.equal(p.v, 3);
  assert.deepEqual(p.visited, V2.visited);
  assert.deepEqual(p.completed, V2.completed);
  assert.deepEqual(p.examples, V2.examples);
  assert.deepEqual(p.incomplete, []);
  assert.equal(p.lastLesson, undefined);              // a reference detour is not a course position
  assert.equal(p.lastRef.href, '/ref/functions/printf');
  const q = M.migrate({ ...V2, last: { href: '/learn/main/anatomy-of-main', title: 'x', at: 2 } });
  assert.equal(q.lastLesson.href, '/learn/main/anatomy-of-main');
  assert.equal(q.lastRef, undefined);
});

test('migrating twice changes nothing', () => {
  const once = M.migrate(V2);
  assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(once))), once);
});

test('garbage or unknown versions start empty instead of crashing', () => {
  for (const raw of [null, 'x', 42, {}, { v: 1, done: ['headers'] }, { v: 3, visited: 'oops', examples: [1, 'a', 'a'] }]) {
    const p = M.migrate(raw);
    assert.equal(p.v, 3);
    assert.ok(Array.isArray(p.visited) && Array.isArray(p.examples));
  }
  assert.deepEqual(M.migrate({ v: 3, examples: [1, 'a', 'a'] }).examples, ['a']);
});

const headers = LESSONS.find(l => l.id === 'headers');
const page = slug => lessonParts(headers).find(p => p.slug === slug);

test('opening a page never completes it', () => {
  const p = M.visitLesson(M.EMPTY, 'headers/introduction', '/learn/headers/introduction', 'Intro', 1);
  assert.equal(isPageDone(p, headers, page('introduction')), false);
});

test('running every example completes a page; "not complete" overrides it and survives until changed', () => {
  const first = page('your-first-program');
  let p = M.EMPTY;
  for (const id of pageExamples(headers, first)) p = M.exampleSucceeded(p, id);
  assert.equal(isPageDone(p, headers, first), true);
  p = M.setPageComplete(p, 'headers/your-first-program', false);
  const saved = M.migrate(JSON.parse(JSON.stringify(p)));            // as after a refresh
  assert.equal(isPageDone(saved, headers, first), false);
  assert.ok(saved.examples.length > 0, 'successful runs are kept');
  p = M.setPageComplete(saved, 'headers/your-first-program', true);
  assert.equal(isPageDone(p, headers, first), true);
});

test('counters agree and a new learner gets no completion', () => {
  const c = courseStats(M.EMPTY, LESSONS);
  assert.equal(c.complete, false);
  assert.equal(c.pagesDone, 0);
  assert.equal(c.pages + c.optional, LESSONS.reduce((n, l) => n + lessonParts(l).length, 0));
  assert.equal(c.optional, 3);     // the memory lesson's applied labs
  assert.ok(c.examples > 150);     // required pages only
  let p = M.EMPTY;
  for (const part of lessonParts(headers)) p = M.setPageComplete(p, `headers/${part.slug}`, true);
  assert.equal(lessonStats(p, headers).complete, true);
  assert.equal(courseStats(p, LESSONS).lessonsDone, 1);
  assert.equal(courseStats(p, LESSONS).complete, false);
});

test('optional lab pages never block course completion', () => {
  const { LESSONS } = require(`${process.env.LIB}/lessons.js`);
  const { lessonParts, courseStats, partKey } = require(`${process.env.LIB}/parts.js`);
  const required = LESSONS.flatMap(l => lessonParts(l).filter(p => !p.advanced).map(p => partKey(l.id, p.slug)));
  const p = { visited: [], completed: required, incomplete: [], examples: [], visuals: [] };
  const c = courseStats(p, LESSONS);
  assert.ok(c.optional >= 3, 'memory has optional labs');
  assert.equal(c.optionalDone, 0);
  assert.equal(c.pagesDone, c.pages);
  assert.equal(c.complete, true);
});
