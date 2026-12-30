#!/usr/bin/env node
// Builds TeachFables' puzzle bank, puzzles/bank.js, and the review page, review.html:
//   node tools/build-bank.js
//
// Five kinds of puzzle, each made at both levels (Early reader and Big kid):
//   path   Say it clearly. Tap arrows to walk the robot to the star past the rocks; Big kid: in the
//          fewest steps. Every grid is checked to have a way through, and its shortest length.
//   teach  Teach the robot. Pick the set of example pictures that teaches a word best. A tiny
//          learner keeps what every example shares, then sorts new pictures; exactly one set
//          sorts them all right. The others are too narrow or have a wrong example mixed in.
//   ask    Ask a good question. The robot is thinking of one picture; pick the yes-or-no question
//          that helps most (Big kid: the two questions that always find it).
//   rule   What's the rule? What comes next in a row of shapes, dots or numbers. Used only when
//          every rule in the library that fits the row gives the same next item.
//   steps  Break it into steps (an extra kind: Sundays and Unlimited). Put the cards for an
//          everyday job in order; each step needs the one before, so only one order works.
//
// Every answer is worked out here, then checked again by checkPuzzle() below, independently of how
// it was made. A daily puzzle is a round of three of one kind (Sunday: one of each kind); each part
// carries both levels, and the child plays theirs.
'use strict';
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const Fables = require('../fables-core/fables.js');
const { ROBOTS } = require('../fables-core/kids/robots.js');
const P = require('../art/pictures.js');
const B = require('../art/boards.js');
const Steps = require('../art/steps.js');

const ROOT = join(__dirname, '..');
const SEED = 20261209;
const FIRST_MONDAY = '2026-12-07'; // the Monday of the launch week; rounds are laid out from here
const LAUNCH_DAY = '2026-12-10'; // the first daily round (Mike moved it up from 2026-12-14); never change it once played
const WEEKS = 4;
// Rounds laid out before launch day are held, not dropped: they keep their weekday and are played in
// the week after the launch bank (LAUNCH_WEEKS weeks). Weeks added later go after that week.
const LAUNCH_WEEKS = 4;
// Edition 2: 32 more days, from Thursday 2027-01-07 (the day after the held rounds) through Sunday
// 2027-02-07. It is made after edition 1, with a seed of its own, so edition 1 never changes.
const EDITION_2 = { seed: 20270109, first: '2027-01-07', weeks: [4, 5, 6, 7, 8] };
const UNLIMITED_PER_LEVEL = 50;
const LEVELS = ['early', 'big'];
const LEVEL_NUMBER = { early: 1, big: 2 };
const WORD_LIMIT = { early: 20, big: 35 };
const KINDS = ['path', 'teach', 'ask', 'rule'];
const EXTRA = ['steps']; // Sundays and Unlimited
// Friday and Saturday repeat two kinds, rotating weekly so each kind gets equal time over a month.
const WEEKEND = [['path', 'teach'], ['ask', 'rule'], ['path', 'ask'], ['teach', 'rule']];
const LABEL = { path: 'Say it clearly', teach: 'Teach the robot', ask: 'Ask a good question', rule: 'What’s the rule?', steps: 'Break it into steps' };
const MORAL = {
  path: '{R} does exactly what you say, so say it clearly.',
  teach: 'Robots learn from examples. Different examples teach them better.',
  ask: 'A good question cuts the choices in half.',
  rule: 'Robots find patterns. You can too: look for what repeats or grows.',
  steps: 'A big job is easier in small steps, in the right order.',
};

// ------------------------------------------------------------------ randomness, seeded
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = rng(SEED);
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const pick = (list) => list[Math.floor(R() * list.length)];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sample = (list, n) => shuffle(list).slice(0, n);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const listWords = (xs) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const ORDINAL = ['First', 'Next', 'Then', 'Then', 'Last'];
const fingerprints = new Set(); // no two puzzles in the bank are the same

// ------------------------------------------------------------------ path: say it clearly
function makePath(level) {
  const size = level === 'early' ? 4 : 5;
  const [minLen, maxLen] = level === 'early' ? [3, 5] : [6, 8];
  for (let tries = 0; tries < 5000; tries++) {
    const cells = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) cells.push([x, y]);
    const [start, star, ...rest] = shuffle(cells);
    const rocks = rest.slice(0, level === 'early' ? int(1, 3) : int(3, 6));
    const p = { size, start, star, rocks };
    const best = B.shortest(p);
    if (!best || best.length < minLen || best.length > maxLen) continue;
    const straight = Math.abs(start[0] - star[0]) + Math.abs(start[1] - star[1]);
    if (level === 'big' && best.length === straight) continue; // Big kid: the rocks make it go around
    const key = JSON.stringify(['path', p]);
    if (fingerprints.has(key)) continue;
    fingerprints.add(key);
    const route = best.map((c) => B.DIR_WORD[Number(c)]);
    return {
      ...p, fewest: level === 'big', best: best.length, solution: best,
      say: level === 'early' ? 'Help me get to the star! Tap the arrows, then tap Go.' : 'Get me to the star in the fewest steps! Tap the arrows, then tap Go.',
      ask: level === 'early' ? 'Which way should {R} go?' : `What is the shortest way? It takes ${best.length} steps.`,
      why: level === 'early'
        ? `One way that works: ${route.join(', ')}. {R} goes exactly where you say, one square for each arrow.`
        : `The shortest way is ${best.length} steps, for example ${route.join(', ')}. The rocks are in the way, so {R} has to go around.`,
      hint: level === 'early' ? 'Count the squares to the star, and go around the rocks.' : 'Go around the rocks, and count every step. Any extra step is too many.',
    };
  }
  throw new Error(`Could not make a ${level} path`);
}

// ------------------------------------------------------------------ teach: teach the robot
const FEATURES = ['kind', 'group', 'color', 'legs', 'round', 'flies'];
// The learner: keep every feature all the examples share. A new picture is a yes when it has them all.
function learn(examples) {
  const fs = examples.map(P.features);
  const learned = {};
  for (const f of FEATURES) if (fs.every((x) => x[f] === fs[0][f])) learned[f] = fs[0][f];
  return learned;
}
const predicts = (learned, item) => Object.entries(learned).every(([f, v]) => P.features(item)[f] === v);

const CONCEPTS = {
  cat: { level: 'early', learn: 'what a cat is', many: 'cats', test: (f) => f.kind === 'cat' },
  dog: { level: 'early', learn: 'what a dog is', many: 'dogs', test: (f) => f.kind === 'dog' },
  bird: { level: 'early', learn: 'what a bird is', many: 'birds', test: (f) => f.kind === 'bird' },
  fish: { level: 'early', learn: 'what a fish is', many: 'fish', test: (f) => f.kind === 'fish' },
  ball: { level: 'early', learn: 'what a ball is', many: 'balls', test: (f) => f.kind === 'ball' },
  fruit: { level: 'both', learn: 'what a fruit is', many: 'fruits', test: (f) => f.group === 'fruit' },
  red: { level: 'both', learn: 'what red means', many: 'red things', test: (f) => f.color === 'red' },
  yellow: { level: 'early', learn: 'what yellow means', many: 'yellow things', test: (f) => f.color === 'yellow' },
  animal: { level: 'big', learn: 'what an animal is', many: 'animals', test: (f) => f.group === 'animal' },
  toy: { level: 'big', learn: 'what a toy is', many: 'toys', test: (f) => f.group === 'toy' },
  round: { level: 'big', learn: 'what round means', many: 'round things', test: (f) => f.round },
  flies: { level: 'big', learn: 'which things can fly', many: 'things that can fly', test: (f) => f.flies },
  legs4: { level: 'big', learn: 'which things have four legs', many: 'things with four legs', test: (f) => f.legs === 4 },
  blue: { level: 'big', learn: 'what blue means', many: 'blue things', test: (f) => f.color === 'blue' },
};
// What "every picture in this set ..." says about a shared feature.
function shares(f, v) {
  if (f === 'color') return `is ${v}`;
  if (f === 'kind') return `is a ${P.KINDS[v].name}`;
  if (f === 'group') return `is ${P.GROUP_WORD[v]}`;
  if (f === 'legs') return `has ${P.LEGS_WORD[v]}`;
  if (f === 'round') return v ? 'is round' : 'is not round';
  return v ? 'can fly' : 'can’t fly';
}

function makeTeach(level, conceptId) {
  const c = CONCEPTS[conceptId];
  const k = level === 'early' ? 3 : 4;
  const nTest = level === 'early' ? 4 : 6;
  const isIn = (item) => c.test(P.features(item));
  const pos = P.ALL.filter(isIn);
  const neg = P.ALL.filter((x) => !isIn(x));
  for (let tries = 0; tries < 4000; tries++) {
    // Too narrow: every example shares something the word doesn't need.
    // ...something a child can see: a color, a kind of thing, or a group.
    const f = pick(['kind', 'color', 'group'].filter((g) => new Set(pos.map((x) => P.features(x)[g])).size > 1));
    const v = pick(pos.map((x) => P.features(x)[f]));
    const narrowPool = pos.filter((x) => P.features(x)[f] === v);
    // Not enough different pictures share it? Then the same picture, again and again ("all orange cats").
    const narrow = narrowPool.length >= k ? sample(narrowPool, k) : Array(k).fill(pick(narrowPool));
    const others = pos.filter((x) => !narrow.some((y) => same(x, y)));
    const right = sample(others, k);
    // Mixed up: one example isn't the word at all.
    const wrong = pick(neg);
    const mixed = shuffle([...sample(right, k - 1), wrong]); // the good set's pictures, with one that doesn't belong
    if (right.length < k || mixed.length < k) continue;
    const used = [...narrow, ...mixed, ...right];
    const fresh = (x) => !used.some((y) => same(x, y));
    const L = { right: learn(right), narrow: learn(narrow), mixed: learn(mixed) };
    // Test pictures: one the narrow set gets wrong, one the mixed set gets wrong, and the rest mixed.
    const catchNarrow = pos.filter((x) => fresh(x) && !predicts(L.narrow, x));
    const catchMixed = neg.filter((x) => fresh(x) && predicts(L.mixed, x));
    if (!catchNarrow.length || !catchMixed.length) continue;
    const a = pick(catchNarrow);
    const b = pick(catchMixed);
    const restPool = shuffle(P.ALL.filter((x) => fresh(x) && !same(x, a) && !same(x, b)));
    const nPos = Math.ceil(nTest / 2) - 1;
    const restPos = restPool.filter(isIn).slice(0, nPos);
    const rest = [...restPos, ...restPool.filter((x) => !isIn(x)).slice(0, nTest - 2 - restPos.length)];
    const test = shuffle([a, b, ...rest]);
    if (test.length !== nTest) continue;
    const sortsRight = (learned) => test.every((x) => predicts(learned, x) === isIn(x));
    if (!sortsRight(L.right) || sortsRight(L.narrow) || sortsRight(L.mixed)) continue;
    const order = shuffle(['right', 'narrow', 'mixed']);
    const sets = order.map((t) => ({ right, narrow, mixed }[t]));
    const key = JSON.stringify(['teach', conceptId, sets, test]);
    if (fingerprints.has(key)) continue;
    fingerprints.add(key);
    const n = order.indexOf('right') + 1;
    const lessons = order.map((t) => {
      const learned = L[t];
      const slip = test.find((x) => predicts(learned, x) !== isIn(x));
      if (t === 'right') return `These ${c.many} are different from each other, so {R} learned what really matters. Every new picture was sorted right.`;
      const said = predicts(learned, slip) ? `said yes to ${P.aName(slip)}` : `said no to ${P.aName(slip)}`;
      if (t === 'narrow') return `Every picture in this set ${shares(f, v)}, so {R} thought that matters, and ${said}.`;
      return `This set has ${P.aName(wrong)} in it, so {R} got mixed up and ${said}.`;
    });
    return {
      concept: conceptId, sets, test, answer: order.indexOf('right'), kinds: order,
      sorts: sets.map((s) => test.map((x) => predicts(learn(s), x))),
      truth: test.map(isIn), lessons,
      say: `I'm learning ${c.learn}. Which pictures should I learn from?`,
      ask: 'Pick the best set to teach {R}.',
      why: `Set ${n} is best. Its ${c.many} are different in other ways, so {R} learned the one thing that matters.`,
      hint: `Look for ${c.many} that are different from each other, and nothing that doesn't belong.`,
    };
  }
  throw new Error(`Could not make a ${level} teach puzzle for ${conceptId}`);
}

// ------------------------------------------------------------------ ask: ask a good question
const QUESTIONS = [
  ...Object.keys(P.COLORS).map((col) => ({ id: `color-${col}`, text: `Is it ${col}?`, test: (f) => f.color === col })),
  { id: 'animal', text: 'Is it an animal?', test: (f) => f.group === 'animal' },
  { id: 'fruit', text: 'Is it a fruit?', test: (f) => f.group === 'fruit' },
  { id: 'toy', text: 'Is it a toy?', test: (f) => f.group === 'toy' },
  { id: 'legs4', text: 'Does it have four legs?', test: (f) => f.legs === 4 },
  { id: 'legs', text: 'Does it have legs?', test: (f) => f.legs > 0 },
  { id: 'flies', text: 'Can it fly?', test: (f) => f.flies },
  { id: 'round', text: 'Is it round?', test: (f) => f.round },
];
const Q = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
const yesSet = (q, pics) => pics.map((x) => Q[q].test(P.features(x)));
// How many pictures could still be the one after the answers to these questions, at worst.
function worstLeft(qs, pics) {
  const groups = new Map();
  pics.forEach((x, i) => {
    const key = qs.map((q) => yesSet(q, pics)[i]).join();
    groups.set(key, (groups.get(key) ?? 0) + 1);
  });
  return Math.max(...groups.values());
}

function makeAsk(level) {
  for (let tries = 0; tries < 5000; tries++) {
    const kinds = sample(Object.keys(P.KINDS), 4);
    const pics = kinds.map((k) => ({ kind: k, color: pick(P.KINDS[k].colors) }));
    const count = (q) => yesSet(q, pics).filter(Boolean).length;
    const halves = QUESTIONS.filter((q) => count(q.id) === 2).map((q) => q.id);
    const ones = QUESTIONS.filter((q) => count(q.id) === 1).map((q) => q.id);
    const alls = QUESTIONS.filter((q) => count(q.id) === 4).map((q) => q.id);
    let choices;
    let answer;
    if (level === 'early') {
      if (!halves.length || !ones.length || !alls.length) continue;
      const opts = shuffle([pick(halves), pick(ones), pick(alls)]);
      choices = opts;
      answer = opts.findIndex((q) => count(q) === 2);
    } else {
      // Two questions that split the pictures different ways find any one of the four.
      const pairs = [];
      for (const a of halves) for (const b of halves) if (a < b && worstLeft([a, b], pics) === 1) pairs.push([a, b]);
      if (!pairs.length) continue;
      const good = pick(pairs);
      const same2 = halves.filter((b) => b !== good[0] && worstLeft([good[0], b], pics) === 2);
      if (!same2.length || !ones.length) continue;
      const bad1 = [good[0], pick(same2)];
      const bad2 = [pick(ones), good[1]];
      if (worstLeft(bad2, pics) === 1) continue;
      choices = shuffle([good, bad1, bad2]);
      answer = choices.indexOf(good);
    }
    const key = JSON.stringify(['ask', pics, choices]);
    if (fingerprints.has(key)) continue;
    fingerprints.add(key);
    const text = (c) => (Array.isArray(c) ? `${Q[c[0]].text} Then: ${Q[c[1]].text.toLowerCase()}` : Q[c].text);
    const best = choices[answer];
    let why;
    if (level === 'early') {
      const one = choices.find((q) => count(q) === 1);
      const all = choices.find((q) => count(q) === 4);
      why = `"${Q[best].text}" leaves 2 pictures, yes or no. "${Q[one].text}" fits just one picture, and "${Q[all].text}" fits them all.`;
    } else {
      why = `"${text(best)}" Each picture gives different answers, so two questions always find it. With the others, two pictures can give the same answers.`;
    }
    return {
      pictures: pics, choices, answer, texts: choices.map(text),
      say: level === 'early' ? 'I’m thinking of one of these pictures. Which question helps you find it?' : 'I’m thinking of one of these. You can ask two yes-or-no questions. Which two always find it?',
      ask: level === 'early' ? 'Which question helps most?' : 'Which two questions should you ask?',
      why,
      hint: level === 'early' ? 'The best question gets a yes from half the pictures.' : 'Each question should split the pictures in half, and in a different way.',
    };
  }
  throw new Error(`Could not make a ${level} ask puzzle`);
}

// ------------------------------------------------------------------ rule: what's the rule?
// The rule library. fit(seq) returns the next item if the rule fits the whole row, else undefined.
const asNum = (t) => t.n ?? t.dots;
const RULES = {
  repeat: (seq) => {
    for (let p = 1; p * 2 <= seq.length; p++) if (seq.every((t, i) => i < p || same(t, seq[i - p]))) return seq[seq.length - p];
    return undefined;
  },
  grow: (seq) => {
    if (seq.some((t) => asNum(t) == null)) return undefined;
    const d = asNum(seq[1]) - asNum(seq[0]);
    if (!seq.every((t, i) => i === 0 || asNum(t) - asNum(seq[i - 1]) === d)) return undefined;
    return withNum(seq[0], asNum(seq.at(-1)) + d);
  },
  double: (seq) => {
    if (seq.some((t) => asNum(t) == null) || asNum(seq[0]) === 0) return undefined;
    if (!seq.every((t, i) => i === 0 || asNum(t) === 2 * asNum(seq[i - 1]))) return undefined;
    return withNum(seq[0], asNum(seq.at(-1)) * 2);
  },
  alternate: (seq) => {
    if (seq.length < 5 || seq.some((t) => asNum(t) == null)) return undefined;
    const d = seq.slice(1).map((t, i) => asNum(t) - asNum(seq[i]));
    if (!d.every((x, i) => i < 2 || x === d[i - 2])) return undefined;
    return withNum(seq[0], asNum(seq.at(-1)) + d[d.length - 2]);
  },
  pair: (seq) => {
    if (seq.some((t) => !t.shape)) return undefined;
    const part = (key) => {
      const s = seq.map((t) => t[key]);
      for (let p = 1; p * 2 <= s.length; p++) if (s.every((x, i) => i < p || x === s[i - p])) return s[s.length - p];
      return undefined;
    };
    const color = part('color');
    const shape = part('shape');
    return color && shape ? { shape, color } : undefined;
  },
};
const withNum = (t, n) => (t.dots != null ? { dots: n } : { n });
function nextUnderLibrary(seq) {
  const outs = Object.values(RULES).map((f) => f(seq)).filter((x) => x !== undefined);
  const distinct = [...new Map(outs.map((x) => [JSON.stringify(x), x])).values()];
  return distinct;
}

const SHAPE_NAMES = Object.keys(B.SHAPES);
const COLOR_NAMES = Object.keys(B.SHAPE_COLORS);
function makeRule(level) {
  const types = level === 'early' ? ['repeat2', 'repeat3', 'aab', 'grow', 'dots'] : ['grow', 'double', 'alternate', 'pair', 'down'];
  for (let tries = 0; tries < 5000; tries++) {
    const type = pick(types);
    let seq;
    let rule;
    if (type === 'repeat2' || type === 'repeat3' || type === 'aab') {
      const unit = type === 'repeat2' ? 2 : 3;
      const toks = sample(SHAPE_NAMES, unit).map((shape, i) => ({ shape, color: COLOR_NAMES[(i * 2 + int(0, 5)) % 6] }));
      const pattern = type === 'aab' ? [toks[0], toks[0], toks[1]] : toks;
      const n = type === 'repeat2' ? 5 : 7;
      seq = Array.from({ length: n }, (_, i) => pattern[i % pattern.length]);
      rule = { name: 'repeat', unit: pattern };
    } else if (type === 'grow' || type === 'down' || type === 'dots') {
      const step = type === 'dots' ? 1 : level === 'early' ? int(1, 2) : int(3, 9);
      const start = type === 'dots' ? int(1, 2) : level === 'early' ? int(1, 6) : int(2, 30);
      const n = type === 'dots' ? 4 : 5;
      const sign = type === 'down' ? -1 : 1;
      const first = type === 'down' ? start + step * (n + 1) : start;
      seq = Array.from({ length: n }, (_, i) => (type === 'dots' ? { dots: first + i * step } : { n: first + sign * i * step }));
      rule = { name: type === 'down' ? 'down' : 'grow', step };
    } else if (type === 'double') {
      const start = int(1, 5);
      seq = Array.from({ length: 4 }, (_, i) => ({ n: start * 2 ** i }));
      rule = { name: 'double' };
    } else if (type === 'alternate') {
      const a = int(1, 4);
      let b = int(2, 6);
      if (b === a) b += 1;
      const start = int(1, 10);
      seq = [{ n: start }];
      for (let i = 1; i < 6; i++) seq.push({ n: seq[i - 1].n + (i % 2 ? a : b) });
      rule = { name: 'alternate', a, b };
    } else {
      const colors = sample(COLOR_NAMES, 2);
      const shapes = sample(SHAPE_NAMES, 3);
      seq = Array.from({ length: 7 }, (_, i) => ({ shape: shapes[i % 3], color: colors[i % 2] }));
      rule = { name: 'pair', colors, shapes };
    }
    const outs = nextUnderLibrary(seq);
    if (outs.length !== 1) continue; // two rules fit and disagree, or none fits
    const next = outs[0];
    if (asNum(next) != null && (asNum(next) < 0 || asNum(next) > (level === 'early' ? 20 : 200))) continue;
    // Two wrong choices that look possible.
    let wrong;
    if (next.shape) {
      const pool = [...new Map([...seq, ...COLOR_NAMES.slice(0, 2).map((color) => ({ shape: next.shape === 'star' ? 'circle' : 'star', color }))]
        .filter((t) => !same(t, next)).map((t) => [JSON.stringify(t), t])).values()];
      wrong = sample(pool, 2);
    } else {
      const v = asNum(next);
      const last = asNum(seq.at(-1));
      const cands = [...new Set([last, v + 1, v - 1, v + 2, last + 1].filter((x) => x !== v && x >= 0))];
      wrong = sample(cands, 2).map((x) => withNum(next, x));
    }
    if (wrong.length < 2) continue;
    const choices = shuffle([next, ...wrong]);
    const key = JSON.stringify(['rule', seq]);
    if (fingerprints.has(key)) continue;
    fingerprints.add(key);
    const name = B.tokenName;
    const why = {
      repeat: () => `The row repeats ${listWords(rule.unit.map(name))}. So next comes ${name(next)}.`,
      grow: () => (seq[0].dots != null ? `Each group has ${rule.step} more ${rule.step === 1 ? 'dot' : 'dots'}. Next comes ${name(next)}.` : `Each number is ${rule.step} more than the one before. ${asNum(seq.at(-1))} + ${rule.step} = ${asNum(next)}.`),
      down: () => `Each number is ${rule.step} less than the one before. ${asNum(seq.at(-1))} − ${rule.step} = ${asNum(next)}.`,
      double: () => `Each number is double the one before. ${asNum(seq.at(-1))} + ${asNum(seq.at(-1))} = ${asNum(next)}.`,
      alternate: () => `It adds ${rule.a}, then ${rule.b}, then ${rule.a}, then ${rule.b}. Next it adds ${rule.b}: ${asNum(next)}.`,
      pair: () => `Two rules at once: the colors go ${rule.colors.join(', ')}, and the shapes go ${rule.shapes.join(', ')}. Next: ${name(next)}.`,
    }[rule.name]();
    return {
      row: seq, choices, answer: choices.findIndex((c) => same(c, next)), rule,
      say: level === 'early' ? 'I made a row with a pattern. What comes next?' : 'I made this row with a secret rule. Can you find my rule?',
      ask: 'What comes next?',
      why,
      hint: seq[0].shape ? 'Say the row out loud. Listen for the part that repeats.' : 'How much does it change each time?',
    };
  }
  throw new Error(`Could not make a ${level} rule puzzle`);
}

// ------------------------------------------------------------------ steps: break it into steps
// The orders that work: every order where each step comes after all it needs (inside this puzzle).
function workingOrders(job, ids) {
  const needs = (i) => {
    const out = new Set();
    const walk = (j) => { for (const k of Steps.JOBS[job].steps[j].needs) { if (ids.includes(k)) out.add(k); else walk(k); } };
    walk(i);
    return out;
  };
  const orders = [];
  const go = (done, left) => {
    if (!left.length) return orders.push(done);
    for (const i of left) if ([...needs(i)].every((k) => done.includes(k))) go([...done, i], left.filter((x) => x !== i));
  };
  go([], ids);
  return orders;
}

function makeSteps(level, job) {
  const J = Steps.JOBS[job];
  const ids = level === 'early' ? J.early : J.steps.map((s) => s.id);
  let shown;
  do shown = shuffle(ids); while (same(shown, ids));
  const order = workingOrders(job, ids)[0];
  const n = ids.length;
  return {
    job, shown, answer: order, labels: Object.fromEntries(ids.map((i) => [i, J.steps[i].label])),
    // "Let's", not "Help me": read aloud, "me" ran into the next word ("me bake", "me make",
    // "me brush"), and some voices blurred it (issue #5).
    say: `Let's ${J.name}! The steps are mixed up.`,
    ask: level === 'early' ? 'Tap them in order: first, next, last.' : 'Tap the cards in the order you would do them.',
    why: order.map((i, k) => `${k === n - 1 ? 'Last' : ORDINAL[Math.min(k, 3)]}: ${J.steps[i].label.toLowerCase().replace(/!$/, '')}.`).join(' '),
    hint: 'What has to happen first, before anything else can?',
  };
}

// ------------------------------------------------------------------ one puzzle of a kind
const conceptTurn = { early: 0, big: 0 };
const jobQueue = shuffle(Object.keys(Steps.JOBS));
function make(kind, level, extra = {}) {
  if (kind === 'path') return makePath(level);
  if (kind === 'teach') {
    const list = Object.keys(CONCEPTS).filter((c) => CONCEPTS[c].level === level || CONCEPTS[c].level === 'both');
    return makeTeach(level, list[conceptTurn[level]++ % list.length]);
  }
  if (kind === 'ask') return makeAsk(level);
  if (kind === 'rule') return makeRule(level);
  return makeSteps(level, extra.job);
}

// ------------------------------------------------------------------ the checker
// Works out each answer again, from the puzzle alone, a different way where it can.
function checkPuzzle(kind, level, d) {
  const problems = [];
  const prompt = `${d.say} ${d.ask}`;
  if (words(prompt) > WORD_LIMIT[level]) problems.push(`prompt has ${words(prompt)} words (limit ${WORD_LIMIT[level]}): ${prompt}`);
  if (!d.why) problems.push('no explanation');
  if (kind === 'path') {
    // Brute force: the solution reaches the star, and no shorter list of arrows does.
    if (!B.reaches(d, d.solution)) problems.push('the solution does not reach the star');
    if (d.solution.length !== d.best) problems.push('the stated shortest length is not the solution length');
    const shorter = (len) => {
      const go = (prog) => (prog.length === len ? B.reaches(d, prog) : ['0', '1', '2', '3'].some((c) => go([...prog, c])));
      return go([]);
    };
    for (let len = 1; len < d.best; len++) if (shorter(len)) { problems.push(`a ${len}-step way reaches the star; the stated shortest is ${d.best}`); break; }
    if (d.rocks.some((r) => same(r, d.start) || same(r, d.star))) problems.push('a rock on the start or the star');
  } else if (kind === 'teach') {
    const c = CONCEPTS[d.concept];
    const isIn = (x) => c.test(P.features(x));
    const good = d.sets.map((s) => d.test.every((x) => predicts(learn(s), x) === isIn(x)));
    if (good.filter(Boolean).length !== 1) problems.push(`${good.filter(Boolean).length} sets sort the test pictures right; there must be exactly one`);
    else if (!good[d.answer]) problems.push('the answer is not the set that sorts right');
    if (!d.sets[d.answer].every(isIn)) problems.push('the right set has a picture that is not the word');
    const shown = new Set(d.sets.flat().map((x) => JSON.stringify(x)));
    if (d.test.some((x) => shown.has(JSON.stringify(x)))) problems.push('a new picture to sort is also an example');
    if (new Set(d.test.map((x) => JSON.stringify(x))).size !== d.test.length) problems.push('a new picture appears twice');
  } else if (kind === 'ask') {
    const scores = d.choices.map((ch) => worstLeft(Array.isArray(ch) ? ch : [ch], d.pictures));
    const bestScore = Math.min(...scores);
    if (scores.filter((s) => s === bestScore).length !== 1) problems.push('more than one choice is best');
    if (scores[d.answer] !== bestScore) problems.push('the answer is not the best question');
    if (level === 'big' && bestScore !== 1) problems.push('the two questions do not always find the picture');
    if (level === 'early' && bestScore !== 2) problems.push('the best question does not split the pictures in half');
  } else if (kind === 'rule') {
    const outs = nextUnderLibrary(d.row);
    if (outs.length !== 1) problems.push(`${outs.length} different next items under the rule library`);
    else if (!same(outs[0], d.choices[d.answer])) problems.push('the answer is not what the rule gives');
    if (d.choices.filter((c) => same(c, d.choices[d.answer])).length !== 1) problems.push('the answer appears twice');
  } else if (kind === 'steps') {
    const orders = workingOrders(d.job, d.answer.slice().sort((a, b) => a - b));
    if (orders.length !== 1) problems.push(`${orders.length} orders work; there must be exactly one`);
    else if (!same(orders[0], d.answer)) problems.push('the answer is not the order that works');
    if (same(d.shown, d.answer)) problems.push('the cards are shown already in order');
  }
  return problems;
}

// ------------------------------------------------------------------ the bank
function part(kind, robot, extra) {
  const levels = Object.fromEntries(LEVELS.map((l) => [l, make(kind, l, extra)]));
  return { label: LABEL[kind], concept: kind, kind, robot, moral: MORAL[kind], ...levels };
}

function build() {
  const daily = [];
  let robotTurn = 0;
  let jobTurn = 0;
  for (let w = 0; w < WEEKS; w++) {
    const week = [...KINDS, ...WEEKEND[w % WEEKEND.length]];
    for (let d = 0; d < 7; d++) {
      const date = Fables.addDays(FIRST_MONDAY, 7 * (w < LAUNCH_WEEKS ? w : w + 1) + d);
      const sunday = d === 6;
      const kinds = sunday ? [...KINDS, ...EXTRA] : [week[d], week[d], week[d]];
      const parts = kinds.map((k) => part(k, robotTurn++ % ROBOTS.length, k === 'steps' ? { job: jobQueue[jobTurn++] } : {}));
      daily.push({ date, difficulty: 1 + d * 0.5, capstone: sunday, title: sunday ? 'Sunday mix' : LABEL[week[d]], parts });
    }
  }
  // Unlimited: per level, every kind takes turns; each job's steps come once per level.
  const unlimited = [];
  for (const level of LEVELS) {
    const jobsLeft = jobQueue.slice(jobTurn);
    const order = [];
    while (order.length < UNLIMITED_PER_LEVEL) for (const k of [...KINDS, ...EXTRA]) {
      if (order.length >= UNLIMITED_PER_LEVEL) break;
      if (k === 'steps' && order.filter((x) => x === 'steps').length >= jobsLeft.length) continue;
      order.push(k);
    }
    let j = 0;
    for (const kind of order) {
      const d = make(kind, level, kind === 'steps' ? { job: jobsLeft[j++] } : {});
      unlimited.push({ concept: kind, level: LEVEL_NUMBER[level], difficulty: LEVEL_NUMBER[level] * 2, kind, robot: robotTurn++ % ROBOTS.length,
        label: LABEL[kind], moral: MORAL[kind], [level]: d });
    }
  }
  // Rounds before launch day move to the held week, after the launch bank.
  const held = daily.splice(0, daily.findIndex((p) => Fables.dayNumber(p.date) >= Fables.dayNumber(LAUNCH_DAY)));
  daily.push(...held.map((p) => ({ ...p, date: Fables.addDays(p.date, 7 * LAUNCH_WEEKS) })));
  daily.sort((a, b) => Fables.dayNumber(a.date) - Fables.dayNumber(b.date));
  // Edition 2, after everything in edition 1 is made.
  R = rng(EDITION_2.seed);
  // Sunday jobs: the four that daily rounds haven't had yet, then the one from longest ago.
  const jobs2 = [...jobQueue.slice(jobTurn), ...jobQueue.slice(0, jobTurn)];
  let j2 = 0;
  for (const w of EDITION_2.weeks) {
    const week = [...KINDS, ...WEEKEND[w % WEEKEND.length]];
    for (let d = 0; d < 7; d++) {
      const date = Fables.addDays(FIRST_MONDAY, 7 * w + d);
      if (Fables.dayNumber(date) < Fables.dayNumber(EDITION_2.first)) continue;
      const sunday = d === 6;
      const kinds = sunday ? [...KINDS, ...EXTRA] : [week[d], week[d], week[d]];
      const parts = kinds.map((k) => part(k, robotTurn++ % ROBOTS.length, k === 'steps' ? { job: jobs2[j2++] } : {}));
      daily.push({ date, difficulty: 1 + d * 0.5, capstone: sunday, title: sunday ? 'Sunday mix' : LABEL[week[d]], parts });
    }
  }
  const numbered = Fables.assignSerials(daily).map((p) => {
    const id = `teach-d-${String(p.serial).padStart(4, '0')}`;
    return { id, ...p, parts: p.parts.map((q, k) => ({ id: `${id}${'abcde'[k]}`, ...q })) };
  });
  const numberedU = Fables.assignSerials(unlimited).map((p) => ({ id: `teach-u-${String(p.serial).padStart(4, '0')}`, ...p }));
  const bank = { game: 'TeachFables', seed: SEED, generator: 'build-bank.js v1', firstDay: LAUNCH_DAY, daily: numbered, unlimited: numberedU };
  const versioned = Fables.versionPuzzles(bank, committedBank());
  Fables.assertBank(versioned);
  const problems = allProblems(versioned);
  if (problems.length) throw new Error(`Puzzle checks failed:\n${problems.join('\n')}`);
  return versioned;
}

function allProblems(bank) {
  const out = [];
  const each = (p, where) => {
    for (const l of LEVELS) if (p[l]) for (const msg of checkPuzzle(p.kind, l, p[l])) out.push(`${where} ${l}: ${msg}`);
    if (!LEVELS.some((l) => p[l])) out.push(`${where}: no level`);
  };
  for (const day of bank.daily) for (const p of day.parts) {
    each(p, p.id);
    if (!p.early || !p.big) out.push(`${p.id}: a daily puzzle needs both levels`);
  }
  for (const p of bank.unlimited) each(p, p.id);
  return out;
}

function committedBank() {
  try {
    const sandbox = {};
    new Function('window', readFileSync(join(ROOT, 'puzzles', 'bank.js'), 'utf8'))(sandbox);
    return sandbox.TEACHFABLES_BANK ?? null;
  } catch {
    return null;
  }
}

module.exports = { build, checkPuzzle, allProblems, learn, predicts, CONCEPTS, QUESTIONS, RULES, nextUnderLibrary, workingOrders, LEVELS, KINDS, EXTRA, WORD_LIMIT, MORAL, LABEL, FIRST_MONDAY, LAUNCH_DAY };

if (require.main === module) {
  const bank = build();
  writeFileSync(join(ROOT, 'puzzles', 'bank.js'), `// Generated by tools/build-bank.js. Do not edit by hand.\nwindow.TEACHFABLES_BANK = ${JSON.stringify(bank, null, 1)};\n`);
  require('./review.js').writeReview(bank);
  const count = (list) => list.reduce((m, p) => ({ ...m, [p.kind]: (m[p.kind] ?? 0) + 1 }), {});
  const parts = bank.daily.flatMap((d) => d.parts);
  console.log(`Wrote ${bank.daily.length} daily rounds (${parts.length} puzzles at each level: ${JSON.stringify(count(parts))})`);
  for (const l of LEVELS) console.log(`  Unlimited ${l}: ${JSON.stringify(count(bank.unlimited.filter((p) => p[l])))}`);
  console.log('Wrote review.html.');
}
