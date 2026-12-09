// TeachFables pictures: everyday things the robot learns from and asks about, each an original
// drawing (made with Claude) in a 100x100 box that can be colored, and each with the features the
// puzzles use: what it is, its group, color, legs, whether it is round and whether it can fly.
// Code: MIT. Drawings: CC BY 4.0, © 2026 Michael A. Heroux.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TeachPictures = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LINE = '#3a4a6b';
  const S = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

  const COLORS = {
    red: '#e5383b', orange: '#f4a259', yellow: '#ffd23f', green: '#6cc070', blue: '#4f8cff',
    purple: '#a78bfa', gray: '#9aa3b5', black: '#4a4f5c', white: '#f7f4ec', brown: '#a0704a',
  };

  // kind: { name, group, colors it comes in, legs, round, flies, draw(fill) }
  const KINDS = {
    cat: { name: 'cat', group: 'animal', colors: ['orange', 'gray', 'black', 'white', 'brown'], legs: 4, round: false, flies: false,
      draw: (c) => `<path d="M24 82 L24 58 Q24 46 36 46 L66 46 Q78 46 78 58 L78 82" fill="${c}" ${S}/>
        <path d="M78 60 Q92 56 90 40" fill="none" ${S} stroke-width="5"/>
        <path d="M30 40 L28 20 L40 30 L56 30 L68 20 L66 40 Q66 54 48 54 Q30 54 30 40 Z" fill="${c}" ${S}/>
        <circle cx="41" cy="39" r="3" fill="${LINE}"/><circle cx="55" cy="39" r="3" fill="${LINE}"/><path d="M45 46 L48 48 L51 46" fill="none" ${S} stroke-width="2"/>
        <path d="M30 82 L30 90 M42 82 L42 90 M60 82 L60 90 M72 82 L72 90" ${S} stroke-width="5"/>` },
    dog: { name: 'dog', group: 'animal', colors: ['brown', 'black', 'white', 'gray', 'yellow'], legs: 4, round: false, flies: false,
      draw: (c) => `<rect x="22" y="48" width="56" height="30" rx="14" fill="${c}" ${S}/>
        <path d="M78 54 Q90 46 88 36" fill="none" ${S} stroke-width="5"/>
        <rect x="10" y="26" width="34" height="30" rx="12" fill="${c}" ${S}/>
        <path d="M12 30 Q4 40 10 52 L18 48 Z" fill="${LINE}" opacity="0.6"/>
        <circle cx="26" cy="38" r="3" fill="${LINE}"/><circle cx="11" cy="44" r="4" fill="${LINE}"/>
        <path d="M30 78 L30 90 M42 78 L42 90 M60 78 L60 90 M72 78 L72 90" ${S} stroke-width="5"/>` },
    rabbit: { name: 'rabbit', group: 'animal', colors: ['white', 'gray', 'brown'], legs: 4, round: false, flies: false,
      draw: (c) => `<ellipse cx="56" cy="68" rx="26" ry="18" fill="${c}" ${S}/><circle cx="82" cy="64" r="6" fill="#fff" ${S} stroke-width="2"/>
        <ellipse cx="32" cy="18" rx="6" ry="16" fill="${c}" ${S}/><ellipse cx="44" cy="18" rx="6" ry="16" fill="${c}" ${S}/>
        <circle cx="36" cy="46" r="15" fill="${c}" ${S}/><circle cx="31" cy="44" r="2.5" fill="${LINE}"/><circle cx="25" cy="50" r="2.5" fill="#f472b6"/>
        <path d="M40 84 L40 90 M50 84 L50 90 M66 84 L66 90 M76 84 L76 90" ${S} stroke-width="5"/>` },
    bird: { name: 'bird', group: 'animal', colors: ['blue', 'red', 'yellow', 'green', 'purple', 'orange'], legs: 2, round: false, flies: true,
      draw: (c) => `<ellipse cx="48" cy="54" rx="26" ry="20" fill="${c}" ${S}/>
        <path d="M24 50 L8 40 L12 58 Z" fill="${c}" ${S}/>
        <circle cx="70" cy="36" r="14" fill="${c}" ${S}/><circle cx="74" cy="33" r="3" fill="${LINE}"/>
        <path d="M83 36 L94 40 L83 43 Z" fill="#ffc94a" ${S} stroke-width="2"/>
        <path d="M36 50 Q48 64 60 50" fill="none" ${S}/>
        <path d="M42 74 L40 88 M56 74 L58 88" ${S} stroke-width="4"/>` },
    butterfly: { name: 'butterfly', group: 'animal', colors: ['yellow', 'blue', 'orange', 'purple'], legs: 6, round: false, flies: true,
      draw: (c) => `<path d="M48 48 Q20 14 12 36 Q8 56 46 54 Z" fill="${c}" ${S}/><path d="M52 48 Q80 14 88 36 Q92 56 54 54 Z" fill="${c}" ${S}/>
        <path d="M46 56 Q18 64 24 80 Q34 88 48 62 Z" fill="${c}" ${S}/><path d="M54 56 Q82 64 76 80 Q66 88 52 62 Z" fill="${c}" ${S}/>
        <rect x="46" y="34" width="8" height="44" rx="4" fill="${LINE}"/><path d="M48 34 L42 22 M52 34 L58 22" ${S} stroke-width="2"/>` },
    fish: { name: 'fish', group: 'animal', colors: ['orange', 'blue', 'yellow', 'red', 'green'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M14 50 Q40 22 70 44 L90 30 L90 70 L70 56 Q40 78 14 50 Z" fill="${c}" ${S}/>
        <circle cx="30" cy="46" r="4" fill="${LINE}"/><path d="M48 40 Q54 50 48 60" fill="none" ${S} stroke-width="2"/>` },
    apple: { name: 'apple', group: 'fruit', colors: ['red', 'green', 'yellow'], legs: 0, round: true, flies: false,
      draw: (c) => `<path d="M50 30 Q74 18 82 42 Q88 70 66 84 Q50 80 34 84 Q12 70 18 42 Q26 18 50 30 Z" fill="${c}" ${S}/>
        <path d="M50 30 Q50 18 56 10" fill="none" ${S}/><path d="M54 20 Q66 10 72 18 Q62 26 54 20 Z" fill="#6cc070" ${S} stroke-width="2"/>` },
    orange: { name: 'orange', group: 'fruit', colors: ['orange'], legs: 0, round: true, flies: false,
      draw: (c) => `<circle cx="50" cy="54" r="32" fill="${c}" ${S}/><circle cx="40" cy="44" r="2" fill="${LINE}" opacity="0.4"/><circle cx="60" cy="60" r="2" fill="${LINE}" opacity="0.4"/><circle cx="56" cy="40" r="2" fill="${LINE}" opacity="0.4"/>
        <path d="M50 22 Q60 12 70 18 Q60 26 50 22 Z" fill="#6cc070" ${S} stroke-width="2"/>` },
    banana: { name: 'banana', group: 'fruit', colors: ['yellow'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M20 30 Q24 76 80 76 Q86 72 82 68 Q40 66 32 26 Z" fill="${c}" ${S}/><path d="M18 24 L26 22 L32 26 L24 30 Z" fill="#a0704a" ${S} stroke-width="2"/>` },
    pear: { name: 'pear', group: 'fruit', colors: ['green', 'yellow'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M50 20 Q62 20 62 38 Q80 52 76 72 Q70 90 50 88 Q30 90 24 72 Q20 52 38 38 Q38 20 50 20 Z" fill="${c}" ${S}/><path d="M50 20 Q50 12 54 8" fill="none" ${S}/>` },
    carrot: { name: 'carrot', group: 'vegetable', colors: ['orange'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M36 30 Q50 22 64 30 L52 92 Q50 96 48 92 Z" fill="${c}" ${S}/><path d="M42 44 L48 46 M52 58 L58 60 M44 70 L50 72" ${S} stroke-width="2"/>
        <path d="M50 26 L40 8 M50 26 L50 6 M50 26 L60 8" ${S} stroke="#2e9e6b" stroke-width="4"/>` },
    ball: { name: 'ball', group: 'toy', colors: ['red', 'blue', 'yellow', 'green', 'orange'], legs: 0, round: true, flies: false,
      draw: (c) => `<circle cx="50" cy="52" r="32" fill="${c}" ${S}/><path d="M22 40 Q50 56 78 40 M22 64 Q50 48 78 64" fill="none" stroke="#fff" stroke-width="5" opacity="0.8"/>` },
    car: { name: 'toy car', group: 'toy', colors: ['red', 'blue', 'yellow', 'green'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M10 66 L10 52 Q12 46 22 46 L32 32 Q36 28 44 28 L64 28 Q70 28 74 34 L82 46 Q92 48 92 56 L92 66 Z" fill="${c}" ${S}/>
        <path d="M38 34 L46 34 L46 46 L30 46 Z M52 34 L64 34 L72 46 L52 46 Z" fill="#cfe8ff" ${S} stroke-width="2"/>
        <circle cx="28" cy="68" r="9" fill="${LINE}"/><circle cx="74" cy="68" r="9" fill="${LINE}"/><circle cx="28" cy="68" r="3" fill="#ddd"/><circle cx="74" cy="68" r="3" fill="#ddd"/>` },
    plane: { name: 'toy plane', group: 'toy', colors: ['white', 'blue', 'red'], legs: 0, round: false, flies: true,
      draw: (c) => `<path d="M10 52 Q10 44 22 44 L80 44 Q92 46 92 52 Q92 58 80 58 L22 58 Q10 58 10 52 Z" fill="${c}" ${S}/>
        <path d="M44 44 L58 20 L66 20 L60 44 Z M44 58 L58 82 L66 82 L60 58 Z M14 44 L10 30 L20 30 L26 44 Z" fill="${c}" ${S}/>
        <circle cx="70" cy="51" r="3" fill="#4f8cff"/><circle cx="60" cy="51" r="3" fill="#4f8cff"/><circle cx="50" cy="51" r="3" fill="#4f8cff"/>` },
    hat: { name: 'hat', group: 'clothes', colors: ['red', 'blue', 'black', 'green'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M30 64 L34 26 Q50 18 66 26 L70 64 Z" fill="${c}" ${S}/><rect x="12" y="62" width="76" height="12" rx="6" fill="${c}" ${S}/><rect x="32" y="52" width="36" height="8" fill="#fff" opacity="0.7"/>` },
    box: { name: 'box', group: 'thing', colors: ['brown', 'red', 'blue'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M16 36 L50 24 L84 36 L84 76 L50 88 L16 76 Z" fill="${c}" ${S}/><path d="M16 36 L50 48 L84 36 M50 48 L50 88" fill="none" ${S}/>` },
    cup: { name: 'cup', group: 'thing', colors: ['red', 'blue', 'white', 'yellow'], legs: 0, round: false, flies: false,
      draw: (c) => `<path d="M24 28 L76 28 L70 84 Q50 90 30 84 Z" fill="${c}" ${S}/><path d="M74 40 Q92 40 90 56 Q88 68 71 68" fill="none" ${S} stroke-width="5"/>` },
  };

  const GROUP_WORD = { animal: 'an animal', fruit: 'a fruit', vegetable: 'a vegetable', toy: 'a toy', clothes: 'something to wear', thing: 'a thing' };
  const LEGS_WORD = { 0: 'no legs', 2: 'two legs', 4: 'four legs', 6: 'six legs' };

  // The features the robot can learn and ask about, for one picture { kind, color }.
  function features(item) {
    const k = KINDS[item.kind];
    return { kind: item.kind, group: k.group, color: item.color, legs: k.legs, round: k.round, flies: k.flies };
  }
  const article = (w) => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);
  const nameOf = (item) => (item.color === KINDS[item.kind].name ? item.color : `${item.color} ${KINDS[item.kind].name}`);
  const aName = (item) => article(nameOf(item));

  function itemSvg(item, label) {
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="teach-item" viewBox="0 0 100 100" ${a11y}>${KINDS[item.kind].draw(COLORS[item.color])}</svg>`;
  }

  // Every picture there is: each kind in each of its colors.
  const ALL = Object.entries(KINDS).flatMap(([kind, k]) => k.colors.map((color) => ({ kind, color })));

  return { COLORS, KINDS, ALL, GROUP_WORD, LEGS_WORD, features, itemSvg, nameOf, aName, article };
});
