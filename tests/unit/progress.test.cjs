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
  assert.equal(c.optional, 14);    // the memory lesson's applied labs, the historical-features reference, and headers' intermediate and advanced pages
  assert.ok(c.examples > 150);     // required pages only
  let p = M.EMPTY;
  for (const part of lessonParts(headers)) p = M.setPageComplete(p, `headers/${part.slug}`, true);
  assert.equal(lessonStats(p, headers).complete, false, 'marking does not complete the practice page');
  for (const b of headers.blocks) if (b.t === 'exercise') p = M.exerciseSolved(p, b.id); else if (b.t === 'quiz') p = M.quizPassed(p, b.id);
  assert.equal(lessonStats(p, headers).complete, true);
  assert.equal(courseStats(p, LESSONS).lessonsDone, 1);
  assert.equal(courseStats(p, LESSONS).complete, false);
});

test('optional lab pages never block course completion', () => {
  const { LESSONS } = require(`${process.env.LIB}/lessons.js`);
  const { lessonParts, courseStats, partKey } = require(`${process.env.LIB}/parts.js`);
  const required = LESSONS.flatMap(l => lessonParts(l).filter(p => !p.advanced).map(p => partKey(l.id, p.slug)));
  // reading and example pages by marking them; practice pages only by solving every exercise and passing every quiz
  const onRequired = LESSONS.flatMap(l => lessonParts(l).filter(p => !p.advanced).flatMap(p => p.blocks.map(x => x.b)));
  const p = { visited: [], completed: required, incomplete: [], examples: [], visuals: [], solved: onRequired.filter(b => b.t === 'exercise').map(b => b.id), quizzes: onRequired.filter(b => b.t === 'quiz').map(b => b.id) };
  const c = courseStats(p, LESSONS);
  assert.ok(c.optional >= 3, 'memory has optional labs');
  assert.equal(c.optionalDone, 0);
  assert.equal(c.pagesDone, c.pages);
  assert.equal(c.complete, true);
});

test('practice pages: marking or running a solution does not complete them; solving every exercise does', () => {
  const { LESSONS } = require(`${process.env.LIB}/lessons.js`);
  const { lessonParts, pageStatus, partKey } = require(`${process.env.LIB}/parts.js`);
  const projects = LESSONS.find(l => l.id === 'projects');
  const page = lessonParts(projects).find(p => p.slug === 'vlan-manager');
  const ex = page.blocks.map(x => x.b).filter(b => b.t === 'exercise');
  assert.equal(page.blocks.filter(x => x.b.t === 'example').length, 0, 'one authoritative solution: no duplicate example');
  let p = { ...M.EMPTY, completed: [partKey('projects', 'vlan-manager')], examples: ['project-vlan-manager-ex:solution'] };
  assert.equal(pageStatus(p, projects, page).done, false, 'marked complete / ran solution must not complete a project');
  p = M.exerciseAttempted(p, ex[0].id);
  assert.equal(pageStatus(p, projects, page).done, false);
  p = M.exerciseSolved(p, ex[0].id);
  const s = pageStatus(p, projects, page);
  assert.equal(s.done, true); assert.equal(s.kind, 'practice'); assert.equal(s.solved, s.exercises);
  // an exercise-only page in a lesson completes from its exercises
  const nums = LESSONS.find(l => l.id === 'practice-numbers'), easy = lessonParts(nums).find(x => x.slug === 'easy');
  let q = M.EMPTY;
  for (const x of easy.blocks) if (x.b.t === 'exercise') q = M.exerciseSolved(q, x.b.id);
  assert.equal(pageStatus(q, nums, easy).done, true);
  // a reading page still completes by marking it
  const intro = lessonParts(nums)[0];
  assert.equal(pageStatus({ ...M.EMPTY, completed: [partKey('practice-numbers', intro.slug)] }, nums, intro).done, true);
});

test('resetting one lesson forgets only that lesson', () => {
  let p = { ...M.EMPTY, visited: ['loops/introduction', 'arrays/introduction'], completed: ['loops/introduction', 'arrays/introduction'],
    examples: ['loops-1', 'arrays-1'], visuals: ['loops:x', 'arrays:y'], attempted: ['loops-ex-a', 'arrays-ex-b'], solved: ['loops-ex-a', 'arrays-ex-b'], quizzes: ['loops-q', 'arrays-q'],
    lastLesson: { href: '/learn/loops/introduction', title: 'x', at: 1 } };
  p = M.forgetLesson(p, 'loops', { examples: ['loops-1'], exercises: ['loops-ex-a'], quizzes: ['loops-q'] });
  assert.deepEqual([p.visited, p.completed, p.examples, p.visuals, p.solved, p.quizzes], [['arrays/introduction'], ['arrays/introduction'], ['arrays-1'], ['arrays:y'], ['arrays-ex-b'], ['arrays-q']]);
  assert.equal(p.lastLesson, undefined);
});

test('solution loading: tracked separately, cleared by reset or restore, and reset with the lesson', () => {
  let p = M.solutionLoaded(M.EMPTY, 'ex1');
  assert.deepEqual(p.loaded, ['ex1']);
  p = M.exerciseAssisted(p, 'ex1');
  assert.deepEqual(p.assisted, ['ex1']);
  assert.deepEqual(p.solved, []);                       // a pass with the solution loaded is not solved
  p = M.solutionUnloaded(p, 'ex1');
  assert.deepEqual(p.loaded, []);
  p = M.exerciseSolved(p, 'ex1');
  assert.deepEqual(p.solved, ['ex1']);
  assert.equal(M.solutionUnloaded(p, 'nope'), p);
});

test('milestones live in the progress record: kept at their best, migrated from the old keys, reset with the lesson', () => {
  let p = M.milestonesReached(M.EMPTY, 'proj', [0, 2]);
  p = M.milestonesReached(p, 'proj', [1]);
  assert.deepEqual(p.milestones.proj, [0, 1, 2]);
  assert.equal(M.milestonesReached(p, 'proj', [0]), p);
  // old builds kept clearn:milestones:<id> = "[0,3]" outside the record
  const q = M.absorbMilestones(p, { proj: [3, 0], other: [1, 'x', -1], junk: 'nope' });
  assert.deepEqual(q.milestones, { proj: [0, 1, 2, 3], other: [1] });
  const saved = M.migrate(JSON.parse(JSON.stringify(q)));
  assert.deepEqual(saved.milestones, q.milestones);
  const r = M.forgetLesson(q, 'projects', { examples: [], exercises: ['proj'], quizzes: [] });
  assert.deepEqual(r.milestones, { other: [1] });
});

test('quiz review list: a wrong first pick is kept until answered right at the first pick', () => {
  let p = M.quizAnswered(M.EMPTY, 'q', 2, false);
  p = M.quizAnswered(p, 'q', 0, true);
  assert.deepEqual(p.missed, { q: [2] });
  assert.equal(M.quizAnswered(p, 'q', 2, false), p);
  p = M.quizAnswered(p, 'q', 2, true);
  assert.deepEqual(p.missed, {});
  p = M.quizAnswered(p, 'q', 1, false);
  assert.deepEqual(M.forgetLesson(p, 'x', { examples: [], exercises: [], quizzes: ['q'] }).missed, {});
});

test('bookmarks toggle; recent pages are newest first, unique and capped', () => {
  let p = M.toggleBookmark(M.EMPTY, '/learn/a/b', 'B', 1);
  assert.equal(p.bookmarks.length, 1);
  assert.equal(M.toggleBookmark(p, '/learn/a/b', 'B', 2).bookmarks.length, 0);
  for (let i = 0; i < 12; i++) p = M.visitLesson(p, `l/p${i}`, `/learn/l/p${i}`, `P${i}`, i);
  p = M.visitLesson(p, 'l/p3', '/learn/l/p3', 'P3', 99);
  assert.equal(p.recent.length, M.RECENT_MAX);
  assert.equal(p.recent[0].href, '/learn/l/p3');
  assert.equal(new Set(p.recent.map(r => r.href)).size, p.recent.length);
  assert.equal(M.forgetLesson(p, 'l', { examples: [], exercises: [], quizzes: [] }).recent.length, 0);
});

test('saves from before these fields migrate with empty defaults and keep everything else', () => {
  const old = { v: 3, visited: ['headers/introduction'], completed: [], examples: ['headers-16'], visuals: [], attempted: ['e'], solved: [], quizzes: ['q'] };
  const p = M.migrate(old);
  assert.deepEqual([p.loaded, p.assisted, p.milestones, p.missed, p.bookmarks, p.recent], [[], [], {}, {}, [], []]);
  assert.deepEqual([p.visited, p.examples, p.attempted, p.quizzes], [old.visited, old.examples, old.attempted, old.quizzes]);
  assert.deepEqual(M.migrate({ ...old, missed: { q: [1, 1, 'x'] }, bookmarks: [{ href: '/a', title: 'A', at: 1 }, { href: '/a', title: 'A', at: 2 }, 7] }).missed, { q: [1] });
});

// Homepage totals and the progress summary come from the same split: all = required + optional, and the
// progress summary's denominators are exactly the required totals (review 2026-12-23: 381 vs 375 examples).
test('course totals: all = required + optional, and progress uses the required totals', () => {
  const { courseTotals } = require(`${L}/parts.js`);
  const t = courseTotals(LESSONS), c = courseStats(M.EMPTY, LESSONS);
  assert.equal(t.pages, t.requiredPages + t.optionalPages);
  assert.equal(t.examples, t.requiredExamples + t.optionalExamples);
  assert.equal(t.requiredPages, c.pages);
  assert.equal(t.optionalPages, c.optional);
  assert.equal(t.requiredExamples, c.examples);
  assert.equal(t.pages, LESSONS.reduce((n, l) => n + lessonParts(l).length, 0));
  assert.equal(t.examples, LESSONS.flatMap(l => l.blocks).filter(b => b.t === 'example').length);
});

test('experiments: v2 and older v3 saves migrate with none; recording is idempotent; they count as practising', () => {
  assert.deepEqual(M.migrate(V2).experiments, []);
  const old3 = { ...M.EMPTY }; delete old3.experiments;
  assert.deepEqual(M.migrate(old3).experiments, []);
  const p = M.exampleModified(M.migrate(V2), 'headers-40');
  assert.deepEqual(p.experiments, ['headers-40']);
  assert.equal(M.exampleModified(p, 'headers-40'), p);
  assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(p))), p, 'migration keeps experiments and is stable');
  // A page whose examples were all changed-and-run counts as practised, like running them unchanged.
  const headers = LESSONS.find(l => l.id === 'headers');
  const part = lessonParts(headers).find(x => pageExamples(headers, x).length);
  const ids = pageExamples(headers, part);
  let q = { ...M.EMPTY };
  assert.equal(isPageDone(q, headers, part), false);
  for (const id of ids) q = M.exampleModified(q, id);
  assert.equal(isPageDone(q, headers, part), true);
  // forgetting the lesson forgets its experiments
  assert.deepEqual(M.forgetLesson(q, 'headers', { examples: ids, exercises: [], quizzes: [] }).experiments, []);
});
