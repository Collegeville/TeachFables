// Writes review.html: every puzzle in the bank, at both levels, with its pictures, its answer and
// its explanation, for Mike to read. Called by tools/build-bank.js. Spoilers, by design.
'use strict';
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { ROBOTS } = require('../fables-core/kids/robots.js');
const P = require('../art/pictures.js');
const B = require('../art/boards.js');
const Steps = require('../art/steps.js');

const LEVEL = { early: 'Early reader', big: 'Big kid' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const named = (s, robot) => String(s).replaceAll('{R}', ROBOTS[robot].name);
const pics = (items) => `<div class="row">${items.map((x) => `<span class="pic" title="${esc(P.nameOf(x))}">${P.itemSvg(x, P.nameOf(x))}</span>`).join('')}</div>`;
const arrows = (prog) => prog.map((c) => B.DIR_WORD[Number(c)]).join(', ');

function board(p, d) {
  if (p.kind === 'path') {
    const trail = B.run(d, d.solution).trail;
    return `<div class="grid">${B.gridSvg(d, { path: trail, label: 'The grid, with the shortest way dotted' })}</div>`;
  }
  if (p.kind === 'teach') {
    return d.sets.map((s, i) => `<div class="set ${i === d.answer ? 'right' : ''}"><b>Set ${i + 1}</b> ${i === d.answer ? '✔' : ''}${pics(s)}<p class="lesson">${esc(named(d.lessons[i], p.robot))}</p></div>`).join('')
      + `<p class="meta">New pictures to sort (✓ = is the word):</p><div class="row">${d.test.map((x, i) => `<span class="pic">${P.itemSvg(x, P.nameOf(x))}<i>${d.truth[i] ? '✓' : '✗'}</i></span>`).join('')}</div>`;
  }
  if (p.kind === 'ask') return `${pics(d.pictures)}<ol>${d.texts.map((t, i) => `<li class="${i === d.answer ? 'yes' : ''}">${esc(t)}${i === d.answer ? ' ✔' : ''}</li>`).join('')}</ol>`;
  if (p.kind === 'rule') {
    return `<div class="row tokens">${d.row.map((t) => `<span class="tok">${B.tokenSvg(t)}</span>`).join('')}<b>?</b></div>
      <p class="meta">Choices:</p><div class="row tokens">${d.choices.map((t, i) => `<span class="tok ${i === d.answer ? 'right' : ''}">${B.tokenSvg(t)}</span>`).join('')}</div>`;
  }
  return `<p class="meta">Shown in this order:</p><div class="row">${d.shown.map((i) => `<span class="card-s">${Steps.stepSvg(d.job, i)}<small>${esc(d.labels[i])}</small></span>`).join('')}</div>`;
}
function answer(p, d) {
  if (p.kind === 'path') return `${d.fewest ? `exactly ${d.best} steps` : `any way that reaches the star without a bump (shortest ${d.best})`}, e.g. ${arrows(d.solution)}`;
  if (p.kind === 'teach') return `Set ${d.answer + 1}`;
  if (p.kind === 'ask') return d.texts[d.answer];
  if (p.kind === 'rule') return B.tokenName(d.choices[d.answer]);
  return d.answer.map((i) => d.labels[i]).join(' → ');
}
function card(p, level, where) {
  const d = p[level];
  if (!d) return '';
  return `<article class="card"><p class="meta">${esc(where)} · ${LEVEL[level]} · ${esc(p.label)} · ${ROBOTS[p.robot].name}</p>
    <p class="say">“${esc(named(d.say, p.robot))}” <b>${esc(named(d.ask, p.robot))}</b></p>${board(p, d)}
    <p><span class="ans">Answer: ${esc(answer(p, d))}</span></p><p>${esc(named(d.why, p.robot))}</p>
    ${d.hint ? `<p class="hint">Hint after a wrong try: ${esc(named(d.hint, p.robot))}</p>` : ''}</article>`;
}

function writeReview(bank, out = join(__dirname, '..', 'review.html')) {
  const days = bank.daily.map((day) => `<section><h2>#${day.serial} · ${day.date} · ${esc(day.title)}</h2>
    ${day.parts.map((p, k) => `<div class="pair">${card(p, 'early', `${day.serial}${'abcde'[k]}`)}${card(p, 'big', `${day.serial}${'abcde'[k]}`)}</div>`).join('')}</section>`).join('');
  const unlimited = bank.unlimited.map((p) => card(p, p.early ? 'early' : 'big', `U-${p.serial}`)).join('');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>TeachFables: every puzzle, for review</title>
<style>
:root{color-scheme:light dark;--ink:light-dark(#22324f,#f3f0e6);--bg:light-dark(#fffdf7,#1b2338);--card:light-dark(#fff,#26314d);--line:light-dark(#d9d3c4,#3a4a6b);--soft:light-dark(#5a6680,#b9c1d6);--yes:light-dark(#1f7a50,#6fd3a0)}
body{margin:0 auto;max-width:1200px;padding:20px;font:15px/1.45 system-ui,sans-serif;color:var(--ink);background:var(--bg)}
h2{margin-top:32px;border-top:2px solid var(--line);padding-top:12px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
@media(max-width:800px){.pair{grid-template-columns:1fr}}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 14px}.meta{color:var(--soft);font-size:13px;margin:4px 0}
.say{font-size:17px}.ans{color:var(--yes);font-weight:700}.hint{color:var(--soft);font-size:13px}
.row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.pic{position:relative;display:inline-block;width:52px;background:#fff6e0;border-radius:8px}.pic svg,.tok svg,.card-s svg{width:100%;height:auto;display:block}
.pic i{position:absolute;right:2px;top:0;font-style:normal;font-weight:700;color:#22324f}
.set{border:3px solid transparent;border-radius:10px;padding:4px;margin:4px 0}.set.right{border-color:var(--yes)}.lesson{margin:2px 0;font-size:13px}
.tok{display:inline-block;width:40px}.tok.right{outline:3px solid var(--yes);border-radius:6px}.tokens b{font-size:24px;padding:0 8px}
.grid{width:220px}.card-s{display:inline-block;width:96px;text-align:center;font-size:12px}li.yes{color:var(--yes);font-weight:700}
</style></head><body>
<h1>TeachFables: every puzzle, for review</h1>
<p>${bank.daily.length} daily rounds from ${bank.daily[0].date}, each with its Early reader and Big kid version side by side, then ${bank.unlimited.length} Unlimited puzzles. Answers are worked out by <code>tools/build-bank.js</code> and checked again; nothing here is typed in by hand. The robot's name is shown in place of {R}.</p>
${days}
<h2>Unlimited</h2><div class="pair">${unlimited}</div>
<footer><p>Made by <code>node tools/build-bank.js</code>. Copyright, 2026, Michael A. Heroux. Content under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p></footer>
</body></html>
`;
  writeFileSync(out, html);
}

module.exports = { writeReview };
