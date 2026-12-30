// TeachFables: work with a friendly robot. Give it clear directions, teach it with good examples,
// ask good questions, find patterns, and break jobs into steps. Built on FablesCore: this file
// supplies the settings, the boards and the answers; the welcome, level bar, robot and big buttons
// are FablesCore's shared kids kit (fables-core/kids/). Tap only, with read-aloud. Every answer was
// worked out by tools/build-bank.js. Code: MIT, © 2026 Michael A. Heroux.

(function () {
  'use strict';
  const { FablesKids } = window;
  const Pics = window.TeachPictures;
  const Boards = window.TeachBoards;
  const Steps = window.TeachSteps;
  const BANK = window.TEACHFABLES_BANK;
  const GAME_ID = 'teachfables';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // This tab's player's store (kids/players.js): each child keeps their own stars and progress.
  const store = FablesKids.players.store(GAME_ID);
  const kit = FablesKids.kit({
    store,
    intro: (robots) => {
      const names = robots.map((r) => r.name);
      return `Hi! We're ${names.slice(0, -1).join(', ')} and ${names.at(-1)}. We're helpful robots, and we want to learn! Teach us, give us clear directions, and help us find patterns. Tap to answer. You get a star for every puzzle you play.`;
    },
  });
  const { el, svg, named } = kit;
  const QUESTION = '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="17" fill="#a78bfa" stroke="#3a4a6b" stroke-width="2.5"/><path d="M14 15 Q14 8 20 8 Q27 8 27 15 Q27 20 21 22 L21 26" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="21" cy="32" r="2.6" fill="#fff"/></svg>';
  const DIR_LABEL = ['Up', 'Right', 'Down', 'Left'];

  // ------------------------------------------------------------------ the answers, checked
  function check(puzzle, answer) {
    const d = puzzle[answer?.lvl] ?? puzzle.early ?? puzzle.big;
    let correct = false;
    if (d && puzzle.kind === 'path') correct = Array.isArray(answer.v) && Boards.reaches(d, answer.v) && (!d.fewest || answer.v.length === d.best);
    else if (d) correct = same(answer.v, d.answer);
    return { correct, mark: correct ? 'hit' : 'miss' };
  }

  // ------------------------------------------------------------------ read aloud
  function speakText(puzzle, d) {
    const robot = kit.robotOf(puzzle);
    const say = `${named(d.say, robot)} ${named(d.ask, robot)}`;
    if (puzzle.kind === 'teach') return `${say} ${d.sets.map((s, i) => `Set ${i + 1}: ${s.map(Pics.nameOf).join(', ')}.`).join(' ')}`;
    if (puzzle.kind === 'ask') return `${say} ${d.texts.join(' Or: ')}`;
    if (puzzle.kind === 'rule') return `${d.row.map(Boards.tokenName).join(', ')}. ${say}`;
    if (puzzle.kind === 'steps') return `${say} ${d.shown.map((i) => d.labels[i]).join('. ')}.`;
    return say;
  }

  // The robot's name goes into the morals too; the core shows them as they are.
  for (const p of [...BANK.daily.flatMap((day) => [day, ...(day.parts ?? [])]), ...BANK.unlimited]) {
    if (p.moral) p.moral = named(p.moral, kit.robotOf(p));
  }

  // ------------------------------------------------------------------ path: say it clearly
  // After a solved path, the note tells the way the child found, the same one the board shows, not
  // the stored example, which may be a different way (issue #9).
  function whyText(puzzle, d) {
    const won = puzzle.kind === 'path' && (store.loadState(puzzle.id)?.answers ?? []).find((a) => check(puzzle, a).correct)?.v;
    if (!won) return d.why;
    return d.fewest
      ? `You found a shortest way! ${won.length} steps: ${Boards.routeWords(won)}. The rocks are in the way, so {R} has to go around.`
      : `Your way works: ${Boards.routeWords(won)}. {R} goes exactly where you say, one square for each arrow.`;
  }

  const drafts = new Map(); // the arrows the child has tapped so far, per puzzle and level
  let busy = false;
  function pathBoard(puzzle, d, level, play, redraw) {
    const robot = kit.robotOf(puzzle);
    const key = `${puzzle.id}:${level}`;
    const draft = drafts.get(key) ?? [];
    const last = play.answers.at(-1)?.v;
    const shown = play.done ? (play.solved && last ? last : d.solution) : null; // the way on the board at the end
    const max = level === 'early' ? 8 : 12;
    const gridBox = el('div', { class: 'teach-gridbox' });
    const drawGrid = (opts) => { gridBox.innerHTML = Boards.gridSvg(d, { color: robot.head, label: `A grid. ${robot.name} is at one square, and the star is at another. Rocks are in the way.`, ...opts }); };

    if (play.done) {
      const won = play.solved && last;
      const trail = Boards.run(d, shown).trail;
      drawGrid(won ? { at: trail.at(-1), path: trail } : { path: trail });
    } else if (last && !draft.length) {
      const trail = Boards.run(d, last).trail;
      drawGrid({ at: trail.at(-1), path: trail });
    } else drawGrid();

    const strip = el('div', { class: 'teach-program', 'aria-live': 'polite' },
      (shown ?? draft).length ? (shown ?? draft).map((c) => svg(Boards.ARROW_SVG(Number(c)), 'teach-step-arrow'))
        : el('em', {}, play.done ? '' : last ? (Boards.run(d, last).bumped ? 'Bump! I did exactly what you said, and something was in my way. Try again!' : 'I did exactly what you said, and ended up here. Try again!') : named('Tap the arrows to tell {R} where to go.', robot)));

    const go = () => {
      if (busy || !draft.length) return;
      kit.markTapped();
      kit.speech.stop();
      const prog = [...draft];
      drafts.delete(key);
      const { trail } = Boards.run(d, prog);
      if (reduceMotion()) return play.submit({ lvl: level, v: prog });
      busy = true;
      let k = 0;
      const step = () => {
        drawGrid({ at: trail[k], path: trail.slice(0, k + 1) });
        if (++k < trail.length) return setTimeout(step, 360);
        setTimeout(() => { busy = false; play.submit({ lvl: level, v: prog }); }, 400);
      };
      step();
    };
    const tap = (c) => { if (busy) return; kit.markTapped(); if (draft.length < max) drafts.set(key, [...draft, c]); redraw(); };
    const undo = () => { if (busy) return; drafts.set(key, draft.slice(0, -1)); redraw(); };

    const controls = play.done ? null : el('div', { class: 'teach-tiles' },
      [0, 3, 1, 2].map((dir) => el('button', { type: 'button', class: 'kids-answer teach-arrow', 'aria-label': DIR_LABEL[dir], onclick: () => tap(String(dir)) }, svg(Boards.ARROW_SVG(dir)))),
      el('button', { type: 'button', class: 'kids-answer teach-undo', onclick: undo, disabled: !draft.length }, 'Undo'),
      el('button', { type: 'button', class: 'kids-big teach-go', onclick: go, disabled: !draft.length }, 'Go!'));
    return { board: [gridBox, strip], answers: controls };
  }

  // ------------------------------------------------------------------ steps: break it into steps
  const orders = new Map();
  function stepsBoard(puzzle, d, level, play, redraw) {
    const key = `${puzzle.id}:${level}`;
    const picked = orders.get(key) ?? [];
    const card = (i, n, opts = {}) => el(opts.tag ?? 'button', {
      type: opts.tag ? null : 'button', class: `kids-answer teach-card ${opts.extra ?? ''}`.trim(), disabled: opts.disabled,
      'aria-label': n ? `${n}: ${d.labels[i]}` : d.labels[i], onclick: opts.onclick,
    }, n ? el('span', { class: 'teach-badge' }, String(n)) : null, svg(Steps.stepSvg(d.job, i)), el('span', {}, d.labels[i]));

    if (play.done) {
      return { board: [el('p', { class: 'teach-note' }, 'The order that works:'), el('div', { class: 'teach-cards' }, d.answer.map((i, k) => card(i, k + 1, { tag: 'div', extra: 'is-answer' })))], answers: null };
    }
    const choose = (i) => {
      kit.markTapped();
      kit.speech.stop();
      const next = [...picked, i];
      if (next.length === d.shown.length) { orders.delete(key); return play.submit({ lvl: level, v: next }); }
      orders.set(key, next);
      redraw();
    };
    const cards = el('div', { class: 'teach-cards' }, d.shown.map((i) => {
      const n = picked.indexOf(i) + 1;
      return card(i, n || null, { disabled: n > 0, extra: n ? 'is-picked' : '', onclick: () => choose(i) });
    }));
    const again = picked.length ? el('button', { type: 'button', class: 'kids-link', onclick: () => { orders.delete(key); redraw(); } }, 'Start over') : null;
    return { board: null, answers: el('div', {}, cards, again) };
  }

  // ------------------------------------------------------------------ teach: teach the robot
  const pic = (item, extra = '') => el('span', { class: `teach-pic ${extra}`.trim() }, svg(Pics.itemSvg(item, Pics.nameOf(item))));
  function teachBoard(puzzle, d, level, play) {
    const robot = kit.robotOf(puzzle);
    const board = [el('p', { class: 'teach-note' }, named('Then {R} sorts these new pictures:', robot)), el('div', { class: 'teach-row' }, d.test.map((x) => pic(x)))];
    // After an answer: how the robot sorted, for each set tried (and the best set, at the end).
    const shown = [...new Set([...play.answers.map((a) => a.v), ...(play.done ? [d.answer] : [])])];
    for (const s of shown) {
      board.push(el('div', { class: `teach-sorted ${s === d.answer ? 'good' : 'bad'}` },
        el('p', { class: 'teach-note' }, `With set ${s + 1}:`),
        el('div', { class: 'teach-row' }, d.test.map((x, i) => {
          const yes = d.sorts[s][i];
          const ok = yes === d.truth[i];
          return el('span', { class: `teach-pic sorted ${ok ? 'ok' : 'slip'}`, 'aria-label': `${Pics.nameOf(x)}: ${robot.name} said ${yes ? 'yes' : 'no'}${ok ? '' : ', a mistake'}`, role: 'img' },
            svg(Pics.itemSvg(x)), el('span', { class: 'teach-said', 'aria-hidden': 'true' }, yes ? 'Yes' : 'No'));
        })),
        el('p', { class: 'teach-lesson' }, named(d.lessons[s], robot))));
    }
    const choices = d.sets.map((s, i) => ({
      v: i, label: `Set ${i + 1}: ${s.map(Pics.nameOf).join(', ')}`,
      content: [el('b', { class: 'teach-setname' }, `Set ${i + 1}`), el('span', { class: 'teach-row' }, s.map((x) => pic(x)))],
    }));
    return { board, answers: kit.answers(play, level, choices, d.answer, 'list') };
  }

  // ------------------------------------------------------------------ ask and rule
  function askBoard(puzzle, d, level, play) {
    const board = el('div', { class: 'teach-row big' }, d.pictures.map((x) => pic(x)));
    const choices = d.texts.map((t, i) => ({ v: i, label: t, icon: QUESTION }));
    return { board, answers: kit.answers(play, level, choices, d.answer, 'list') };
  }
  function ruleBoard(puzzle, d, level, play) {
    const board = el('div', { class: 'teach-rule', role: 'list' },
      d.row.map((t) => el('span', { class: 'teach-token', role: 'listitem' }, svg(Boards.tokenSvg(t)))),
      el('span', { class: 'teach-token teach-next', role: 'listitem', 'aria-label': 'What comes next?' }, play.done ? svg(Boards.tokenSvg(d.choices[d.answer])) : '?'));
    const choices = d.choices.map((t, i) => ({ v: i, label: Boards.tokenName(t), content: svg(Boards.tokenSvg(t), 'teach-choice') }));
    return { board, answers: kit.answers(play, level, choices, d.answer, 'three') };
  }

  const BOARDS = { path: pathBoard, steps: stepsBoard, teach: teachBoard, ask: askBoard, rule: ruleBoard };

  function render(puzzle, area, play) {
    area.replaceChildren();
    const level = kit.levelOf(puzzle, play.answers);
    if (!level) return kit.welcome(area, () => render(puzzle, area, play));
    const d = puzzle[level];
    const redraw = () => render(puzzle, area, play);
    const { board, answers } = BOARDS[puzzle.kind](puzzle, d, level, play, redraw);
    kit.screen(area, { puzzle, play, level, say: d.say, ask: d.ask, hint: d.hint, speak: speakText(puzzle, d), board, answers, redraw });
  }

  window.Fables.start({
    game: {
      id: GAME_ID,
      name: 'TeachFables',
      tagline: 'Work with the robot',
      icon: 'icons/icon.svg',
      color: '#6a1b9a',
      colorDark: '#c084fc',
      year: 2026,
      maxAttempts: 2,
      effort: true, // a star for every puzzle played, right or wrong; no score, no streak
      weeklyRamp: false,
      newGames: false, // the family's other games are for grown-ups
      url: 'https://collegeville.github.io/TeachFables/',
      feedbackUrl: 'https://github.com/Collegeville/TeachFables/issues/new?title=Puzzle%20{id}%20({serial})',
      version: BANK.version,
      conceptLabels: { path: 'Say it clearly', teach: 'Teach the robot', ask: 'Ask a good question', rule: 'What’s the rule?', steps: 'Break it into steps' },
      levelLabels: { 1: 'Early reader', 2: 'Big kid' },
      messages: { played: [
        'You helped the robot learn. Great teaching!',
        'Clear directions, good examples, good questions. You did it!',
        'The robots learn a lot from you.',
        'Great thinking. See you tomorrow!',
        'You and the robot make a good team.',
      ] },
      help: `
        <h2>How to play</h2>
        <p>The robots want to learn, and you are the teacher. Tap arrows to give a robot directions, then tap <b>Go</b>. Pick the pictures that teach a robot a new word. Pick the question that helps most. Find what comes next. Put the steps of a job in order.</p>
        <p>Tap the speaker to hear the question. You get a star for every puzzle you play, right or wrong. If it's not right, you get one more try.</p>
        <p>Every day there are three puzzles, and on Sunday a mix of five. Want more? Tap <b>Unlimited</b>.</p>
        <p><a href="grown-ups.html">For grown-ups</a>: what each puzzle teaches, the levels, and privacy.</p>`,
    },
    store,
    bank: BANK,
    intro: false, // the game's own welcome, with the level choice, comes first
    render,
    check,
    resultNote: (puzzle) => kit.resultNote(puzzle, (d) => whyText(puzzle, d)),
  });
})();
