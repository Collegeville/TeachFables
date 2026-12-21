'use strict';
// Every answer in TeachFables is worked out by code, then worked out again by the checker in
// tools/build-bank.js. These tests rebuild the bank, confirm the committed file matches, and hold
// the promises the game makes to children and their grown-ups.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync, mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const Fables = require('../fables-core/fables.js');
const B = require('../art/boards.js');
const P = require('../art/pictures.js');
const { build, allProblems, checkPuzzle, learn, predicts, CONCEPTS, RULES, nextUnderLibrary, workingOrders, KINDS, WORD_LIMIT } = require('../tools/build-bank.js');
const { buildSite, loadBank } = require('../tools/build-site.js');

const ROOT = join(__dirname, '..');
const unversioned = (list) => list.map(({ puzzleVersion, ...p }) => p);
const committed = loadBank();
const dailyParts = committed.daily.flatMap((d) => d.parts);
const everyLevel = [...dailyParts, ...committed.unlimited].flatMap((p) => ['early', 'big'].filter((l) => p[l]).map((l) => ({ p, l, d: p[l] })));
const ofKind = (k) => everyLevel.filter(({ p }) => p.kind === k);

test('the committed bank is exactly what the builder makes', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(build())));
});

test('the bank passes the core checks, with four weeks of rounds and 40 Unlimited a level', () => {
  assert.deepEqual(Fables.validateBank(committed), { ok: true, errors: [] });
  assert.ok(committed.daily.length >= 28, 'four weeks of daily rounds, the three before launch held to the week after');
  assert.equal(committed.daily[0].date, '2026-12-10', 'daily rounds start on launch day, a Thursday');
  for (const l of [1, 2]) assert.ok(committed.unlimited.filter((p) => p.level === l).length >= 40, `level ${l}`);
});

test('every answer is worked out again by the checker, and none disagrees', () => {
  assert.deepEqual(allProblems(committed), []);
});

test('a round is three puzzles of one kind, and Sunday mixes all five', () => {
  committed.daily.forEach((day) => {
    const i = (Fables.weekday(day.date) + 6) % 7; // Monday 0 to Sunday 6
    const kinds = day.parts.map((p) => p.kind);
    if (i % 7 === 6) assert.deepEqual(kinds, [...KINDS, 'steps'], day.id);
    else {
      assert.equal(kinds.length, 3, day.id);
      assert.equal(new Set(kinds).size, 1, day.id);
      if (i % 7 < 4) assert.equal(kinds[0], KINDS[i % 7], `${day.id}: Monday to Thursday go in order`);
    }
    for (const p of day.parts) assert.ok(p.early && p.big, `${p.id} is built at both levels`);
  });
  assert.ok(committed.unlimited.some((p) => p.kind === 'steps'), 'the extra kind is in Unlimited');
});

test('every path has a way to the star, and its stated shortest length is right', () => {
  for (const { p, d } of ofKind('path')) {
    const best = B.shortest(d);
    assert.ok(best, `${p.id} has no way through`);
    assert.equal(best.length, d.best, p.id);
    assert.ok(B.reaches(d, d.solution), p.id);
  }
  // A bump into a rock or the edge never counts, even if the robot ends on the star.
  const p = { size: 3, start: [0, 0], star: [2, 0], rocks: [[1, 0]] };
  assert.equal(B.reaches(p, ['1', '1']), false);
  assert.equal(B.reaches(p, ['2', '1', '1', '0']), true);
});

test('every Teach puzzle has exactly one set that sorts the new pictures right', () => {
  for (const { p, d } of ofKind('teach')) {
    const isIn = (x) => CONCEPTS[d.concept].test(P.features(x));
    const good = d.sets.map((s) => d.test.every((x) => predicts(learn(s), x) === isIn(x)));
    assert.equal(good.filter(Boolean).length, 1, p.id);
    assert.equal(good.indexOf(true), d.answer, p.id);
  }
  // The learner keeps what every example shares: all orange cats teach "orange".
  assert.equal(learn([{ kind: 'cat', color: 'orange' }, { kind: 'cat', color: 'orange' }]).color, 'orange');
  assert.equal(learn([{ kind: 'cat', color: 'orange' }, { kind: 'cat', color: 'gray' }]).color, undefined);
});

test('every Ask puzzle has exactly one best question', () => {
  for (const { p, l } of ofKind('ask')) assert.deepEqual(checkPuzzle('ask', l, p[l]), [], p.id);
});

test('every What\'s-the-rule? puzzle has exactly one answer under the rule library', () => {
  for (const { p, d } of ofKind('rule')) {
    const outs = nextUnderLibrary(d.row);
    assert.equal(outs.length, 1, p.id);
    assert.deepEqual(outs[0], d.choices[d.answer], p.id);
  }
  // A row two rules fit, with different next numbers, is never used: 1, 2, 4 could double or add 1, 2, 3...
  assert.ok(Object.keys(RULES).length >= 4);
});

test('every steps puzzle has exactly one order that works', () => {
  for (const { p, d } of ofKind('steps')) {
    const orders = workingOrders(d.job, [...d.answer].sort((a, b) => a - b));
    assert.equal(orders.length, 1, p.id);
    assert.deepEqual(orders[0], d.answer, p.id);
  }
});

test('every prompt fits its level: at most 20 words for Early reader, 35 for Big kid', () => {
  assert.deepEqual(WORD_LIMIT, { early: 20, big: 35 });
  for (const { p, l, d } of everyLevel) {
    const n = `${d.say} ${d.ask}`.split(/\s+/).filter(Boolean).length;
    assert.ok(n <= WORD_LIMIT[l], `${p.id} ${l}: ${n} words`);
  }
});

test('stars are for playing: the game turns on effort and never times or scores a child', () => {
  const game = readFileSync(join(ROOT, 'game.js'), 'utf8');
  assert.match(game, /effort:\s*true/);
  assert.match(game, /maxAttempts:\s*2/);
});

test('nothing is sent anywhere: no fonts, trackers or other hosts in the page', () => {
  for (const f of ['index.html', 'grown-ups.html', 'game.js', 'game.css']) {
    const text = readFileSync(join(ROOT, f), 'utf8');
    assert.doesNotMatch(text, /fonts\.googleapis|fonts\.gstatic|google-analytics|googletagmanager/, f);
    assert.doesNotMatch(text, /\bfetch\(|XMLHttpRequest|sendBeacon/, f);
  }
});

test('the published site holds only daily puzzles through today', () => {
  const out = mkdtempSync(join(tmpdir(), 'teachfables-'));
  try {
    const tenth = Fables.addDays(committed.firstDay, 9);
    const r = buildSite(tenth, out);
    assert.equal(r.daily, 10);
    const sandbox = {};
    new Function('window', readFileSync(join(out, 'puzzles', 'bank.js'), 'utf8'))(sandbox);
    assert.equal(sandbox.TEACHFABLES_BANK.daily.at(-1).date, tenth);
    for (const f of ['index.html', 'grown-ups.html', 'fables-core/kids/kit.js', 'art/pictures.js', 'art/steps.js', 'icons/icon.svg'])
      assert.ok(existsSync(join(out, f)), `${f} is published`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('extending the bank never changes a puzzle that already exists', { skip: !existsSync(join(__dirname, 'fixtures', 'bank-v1.json')) && 'not pinned until the first publish' }, () => {
  const v1 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v1.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v1.daily.length)), v1.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v1.unlimited.length)), v1.unlimited);
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(ROOT, 'fables-core', 'VERSION'), 'utf8').trim());
});

test('the board draws the way walked in order, one arrow for each step (issue #9)', () => {
  const Boards = require('../art/boards.js');
  const p = { size: 4, start: [3, 2], star: [0, 3], rocks: [[2, 2]] };
  const heads = (prog) => [...Boards.gridSvg(p, { path: Boards.run(p, prog).trail }).matchAll(/teach-route-head" transform="[^"]*rotate\((\d+)\)/g)].map((m) => Number(m[1]) / 90);
  assert.deepEqual(heads(['2', '3', '3', '3']), [2, 3, 3, 3]);
  assert.deepEqual(heads(['0', '3', '1']), [0, 3, 1], 'doubling back still shows every step');
  assert.deepEqual(heads(['3']), [], 'a bump is not a step');
  assert.equal(Boards.routeWords(['2', '3', '3', '3']), 'down, left, left, left');
});
