// TeachFables "Break it into steps": everyday jobs as picture cards. Each step needs the one
// before it, so only one order works; tools/build-bank.js checks that from `needs`.
// Original drawings, made with Claude. Code: MIT. Drawings: CC BY 4.0, © 2026 Michael A. Heroux.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TeachSteps = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const L = '#3a4a6b';
  const S = `stroke="${L}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const BREAD = '#e9c27c';
  const crust = (x, y, w = 40, h = 40) => `<path d="M${x} ${y + 12} Q${x} ${y} ${x + w / 4} ${y} Q${x + w / 2} ${y - 6} ${x + w * 3 / 4} ${y} Q${x + w} ${y} ${x + w} ${y + 12} L${x + w - 4} ${y + h} L${x + 4} ${y + h} Z" fill="${BREAD}" ${S}/>`;
  const hand = (x, y, fill = '#f2c9a0') => `<path d="M${x} ${y + 30} L${x} ${y + 6} Q${x + 4} ${y} ${x + 8} ${y + 6} L${x + 8} ${y - 4} Q${x + 12} ${y - 10} ${x + 16} ${y - 4} L${x + 16} ${y + 2} Q${x + 20} ${y - 4} ${x + 24} ${y + 2} L${x + 24} ${y + 30} Z" fill="${fill}" ${S}/>`;
  const drops = (pts) => pts.map(([x, y]) => `<path d="M${x} ${y} Q${x + 4} ${y + 7} ${x} ${y + 9} Q${x - 4} ${y + 7} ${x} ${y} Z" fill="#4f8cff"/>`).join('');
  const bubbles = (pts) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#9fb0d6" stroke-width="2"/>`).join('');
  const ground = '<rect x="0" y="70" width="100" height="30" fill="#a0704a"/>';
  const snow = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" ${S}/>`;
  const env = (flap) => `<rect x="18" y="34" width="64" height="44" rx="4" fill="#fff6e0" ${S}/>${flap ? `<path d="M18 36 L50 60 L82 36" fill="none" ${S}/>` : ''}`;
  const cookie = (cx, cy, r = 13, fill = '#d9a066') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${S}/><circle cx="${cx - 4}" cy="${cy - 3}" r="2.5" fill="#5b3a29"/><circle cx="${cx + 4}" cy="${cy + 3}" r="2.5" fill="#5b3a29"/>`;
  const giftBox = (paper) => `<rect x="22" y="42" width="56" height="40" fill="${paper}" ${S}/>`;

  // Each job: its steps in the only order that works. needs: the step each one depends on.
  // early: the three steps an Early reader orders (still one order, still each needs the last).
  const JOBS = {
    sandwich: {
      name: 'make a jam sandwich', early: [0, 1, 2],
      steps: [
        { label: 'Get two slices of bread', draw: () => crust(8, 34) + crust(52, 34) },
        { label: 'Spread jam on one slice', draw: () => crust(14, 30, 52, 50) + '<path d="M22 44 Q40 38 58 44 L56 74 L24 74 Z" fill="#e5383b" opacity="0.85"/><path d="M62 30 L90 8" stroke="#9aa3b5" stroke-width="7" stroke-linecap="round"/>' },
        { label: 'Put the slices together', draw: () => crust(20, 40, 60, 42) + '<rect x="22" y="36" width="56" height="6" fill="#e5383b"/>' + crust(20, 18, 60, 22) },
        { label: 'Eat it!', draw: () => crust(20, 40, 60, 42) + '<rect x="22" y="36" width="56" height="6" fill="#e5383b"/>' + crust(20, 18, 60, 22) + '<circle cx="82" cy="40" r="14" fill="#f7f4ec"/>' },
      ],
    },
    plant: {
      name: 'plant a flower', early: [0, 1, 3],
      steps: [
        { label: 'Dig a hole', draw: () => ground + '<ellipse cx="44" cy="74" rx="16" ry="6" fill="#5b3a29"/><path d="M70 20 L60 64" stroke="#a0704a" stroke-width="5" stroke-linecap="round"/><path d="M52 60 L68 66 L62 80 L50 74 Z" fill="#9aa3b5" ' + S + '/>' },
        { label: 'Drop in a seed', draw: () => ground + '<ellipse cx="50" cy="74" rx="16" ry="6" fill="#5b3a29"/><ellipse cx="50" cy="52" rx="5" ry="7" fill="#c98b3c" ' + S + ' stroke-width="2"/><path d="M50 30 L50 42" stroke="' + L + '" stroke-width="2" stroke-dasharray="3 3"/>' },
        { label: 'Cover it with dirt', draw: () => ground + '<path d="M30 72 Q50 58 70 72 Z" fill="#5b3a29" ' + S + '/>' },
        { label: 'Water it', draw: () => ground + '<path d="M30 72 Q50 58 70 72 Z" fill="#5b3a29"/><path d="M54 20 L80 20 L84 40 L50 40 Z" fill="#5ec2c6" ' + S + '/><path d="M50 26 L30 36" stroke="#5ec2c6" stroke-width="6" stroke-linecap="round"/>' + drops([[28, 44], [34, 52], [24, 56]]) },
      ],
    },
    hands: {
      name: 'wash your hands', early: [1, 3, 4],
      steps: [
        { label: 'Wet your hands', draw: () => hand(26, 40) + hand(52, 40) + drops([[36, 14], [50, 20], [64, 12], [44, 30]]) },
        { label: 'Rub on soap', draw: () => hand(26, 40) + hand(52, 40) + '<rect x="38" y="12" width="26" height="16" rx="6" fill="#f9a8d4" ' + S + '/>' },
        { label: 'Scrub until it bubbles', draw: () => hand(26, 40) + hand(52, 40) + bubbles([[30, 34, 6], [44, 28, 8], [62, 32, 6], [74, 40, 5], [38, 44, 5]]) },
        { label: 'Rinse off the bubbles', draw: () => hand(26, 40) + hand(52, 40) + '<path d="M44 0 L44 30 M56 0 L56 30" stroke="#4f8cff" stroke-width="5" opacity="0.7"/>' + drops([[40, 36], [62, 38]]) },
        { label: 'Dry them with a towel', draw: () => hand(26, 40) + '<path d="M44 30 L84 30 L80 82 L48 82 Z" fill="#5ec2c6" ' + S + '/><path d="M48 70 L80 70" stroke="#fff" stroke-width="4"/>' },
      ],
    },
    snowman: {
      name: 'build a snowman', early: [0, 1, 2],
      steps: [
        { label: 'Roll a big snowball', draw: () => snow(50, 68, 24) },
        { label: 'Put a middle ball on top', draw: () => snow(50, 72, 22) + snow(50, 40, 16) },
        { label: 'Put a small head on top', draw: () => snow(50, 76, 18) + snow(50, 50, 13) + snow(50, 28, 10) },
        { label: 'Give it a face', draw: () => snow(50, 76, 18) + snow(50, 50, 13) + snow(50, 28, 10) + '<circle cx="46" cy="26" r="1.8" fill="' + L + '"/><circle cx="54" cy="26" r="1.8" fill="' + L + '"/><path d="M50 29 L60 31 L50 32 Z" fill="#f4a259"/>' },
      ],
    },
    letter: {
      name: 'mail a letter', early: [0, 1, 3],
      steps: [
        { label: 'Write a letter', draw: () => '<rect x="22" y="14" width="52" height="70" rx="4" fill="#fff" ' + S + '/><path d="M30 30 L64 30 M30 42 L66 42 M30 54 L60 54" stroke="#9fb0d6" stroke-width="4" stroke-linecap="round"/><path d="M70 56 L86 32" stroke="#ffc94a" stroke-width="7" stroke-linecap="round"/>' },
        { label: 'Put it in an envelope', draw: () => '<rect x="34" y="12" width="32" height="34" rx="3" fill="#fff" ' + S + '/>' + env(true) },
        { label: 'Stick on a stamp', draw: () => env(true) + '<rect x="64" y="38" width="14" height="16" fill="#e5383b" ' + S + ' stroke-width="2"/>' },
        { label: 'Put it in the mailbox', draw: () => '<path d="M24 40 Q24 20 50 20 Q76 20 76 40 L76 66 L24 66 Z" fill="#4f8cff" ' + S + '/><rect x="46" y="66" width="8" height="26" fill="' + L + '"/><rect x="34" y="34" width="32" height="6" rx="3" fill="' + L + '"/><path d="M78 30 L78 14 L90 18 L78 22" fill="#e5383b" ' + S + ' stroke-width="2"/>' },
      ],
    },
    cookies: {
      name: 'bake cookies with a grown-up', early: [1, 2, 4],
      steps: [
        { label: 'Mix the dough', draw: () => '<path d="M14 46 L86 46 Q82 84 50 84 Q18 84 14 46 Z" fill="#cfe8ff" ' + S + '/><ellipse cx="50" cy="48" rx="30" ry="6" fill="#e9c27c"/><path d="M60 46 L80 10" stroke="#a0704a" stroke-width="6" stroke-linecap="round"/>' },
        { label: 'Shape the cookies', draw: () => '<rect x="10" y="40" width="80" height="44" rx="6" fill="#9aa3b5" ' + S + '/>' + cookie(30, 62, 11, '#e9c27c') + cookie(54, 62, 11, '#e9c27c') + cookie(78, 62, 9, '#e9c27c') },
        { label: 'Bake them in the oven', draw: () => '<rect x="14" y="18" width="72" height="66" rx="6" fill="#f7f4ec" ' + S + '/><rect x="22" y="38" width="56" height="38" rx="4" fill="#ffb347" ' + S + '/><circle cx="30" cy="28" r="4" fill="' + L + '"/><circle cx="44" cy="28" r="4" fill="' + L + '"/>' },
        { label: 'Let them cool', draw: () => '<rect x="10" y="50" width="80" height="34" rx="6" fill="#9aa3b5" ' + S + '/>' + cookie(30, 64) + cookie(54, 64) + cookie(78, 64, 9) + '<path d="M26 40 Q22 32 26 24 M50 40 Q46 32 50 24 M74 40 Q70 32 74 24" fill="none" stroke="#9fb0d6" stroke-width="3" stroke-linecap="round"/>' },
        { label: 'Eat a cookie!', draw: () => cookie(50, 52, 30) + '<circle cx="78" cy="34" r="12" fill="#f7f4ec"/>' },
      ],
    },
    present: {
      name: 'wrap a present', early: [0, 1, 3],
      steps: [
        { label: 'Put the gift in a box', draw: () => giftBox('#d9b38c') + '<circle cx="50" cy="32" r="12" fill="#e5383b" ' + S + '/>' },
        { label: 'Wrap the box in paper', draw: () => giftBox('#a78bfa') + '<circle cx="36" cy="56" r="4" fill="#fff"/><circle cx="60" cy="70" r="4" fill="#fff"/><circle cx="66" cy="50" r="4" fill="#fff"/>' },
        { label: 'Tie on a bow', draw: () => giftBox('#a78bfa') + '<rect x="46" y="42" width="8" height="40" fill="#ffd23f"/><path d="M50 42 Q34 26 32 40 Q34 46 50 42 Q66 26 68 40 Q66 46 50 42 Z" fill="#ffd23f" ' + S + ' stroke-width="2"/>' },
        { label: 'Give it to a friend', draw: () => '<rect x="10" y="48" width="40" height="30" fill="#a78bfa" ' + S + '/><rect x="27" y="48" width="6" height="30" fill="#ffd23f"/>' + hand(56, 46) + '<path d="M70 22 Q76 12 82 22 Q88 12 94 22 Q94 30 82 38 Q70 30 70 22 Z" fill="#f472b6"/>' },
      ],
    },
    teeth: {
      name: 'brush your teeth', early: [0, 1, 2],
      steps: [
        { label: 'Squeeze toothpaste on the brush', draw: () => '<rect x="10" y="56" width="62" height="10" rx="5" fill="#5ec2c6" ' + S + '/><rect x="56" y="46" width="22" height="10" rx="2" fill="#fff" ' + S + ' stroke-width="2"/><path d="M58 46 Q66 40 76 46" fill="#fff" stroke="#9fb0d6" stroke-width="3"/><path d="M70 14 L92 30 L84 38 L64 22 Z" fill="#f7f4ec" ' + S + '/>' },
        { label: 'Brush all your teeth', draw: () => '<path d="M20 40 Q50 24 80 40 Q80 70 50 76 Q20 70 20 40 Z" fill="#ff8f88" ' + S + '/><path d="M28 42 L72 42 L70 52 L30 52 Z" fill="#fff" ' + S + ' stroke-width="2"/><rect x="58" y="56" width="40" height="8" rx="4" fill="#5ec2c6" ' + S + ' stroke-width="2"/>' + bubbles([[30, 62, 4], [40, 66, 3]]) },
        { label: 'Rinse with water', draw: () => '<path d="M30 30 L70 30 L66 84 L34 84 Z" fill="#cfe8ff" ' + S + '/><rect x="33" y="46" width="34" height="34" fill="#4f8cff" opacity="0.5"/>' + drops([[20, 20], [80, 24]]) },
        { label: 'Put the brush away', draw: () => '<path d="M30 40 L70 40 L66 86 L34 86 Z" fill="#ffd23f" ' + S + '/><rect x="46" y="10" width="8" height="54" rx="4" fill="#5ec2c6" ' + S + ' stroke-width="2"/>' },
      ],
    },
  };
  // In every job, each step needs the one before it.
  for (const job of Object.values(JOBS)) job.steps.forEach((s, i) => { s.id = i; s.needs = i ? [i - 1] : []; });

  function stepSvg(jobId, i, label) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="teach-step" viewBox="0 0 100 100" ${a11y}><rect width="100" height="100" rx="12" fill="#fff6e0"/>${JOBS[jobId].steps[i].draw()}</svg>`;
  }

  return { JOBS, stepSvg };
});
