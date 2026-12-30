// TeachFables boards: the path grid with rocks and a star, and the shapes, numbers and dots of
// "What's the rule?". Original drawings, made with Claude.
// Code: MIT. Drawings: CC BY 4.0, © 2026 Michael A. Heroux.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TeachBoards = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const L = '#3a4a6b';
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left
  const DIR_WORD = ['up', 'right', 'down', 'left'];

  // ---------------------------------------------------------------- the path grid
  const STAR = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s / 40})" d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffc94a" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const ROCK = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s / 40})" d="M6 32 Q4 18 14 12 Q22 6 30 12 Q38 20 34 32 Z" fill="#9aa3b5" stroke="${L}" stroke-width="3"/>`;
  const BOT = (x, y, s, dir, color) => `<g transform="translate(${x} ${y}) scale(${s / 40}) rotate(${dir * 90} 20 20)"><rect x="8" y="10" width="24" height="22" rx="6" fill="${color}" stroke="${L}" stroke-width="3"/><circle cx="16" cy="19" r="3" fill="#22324f"/><circle cx="24" cy="19" r="3" fill="#22324f"/><path d="M20 2 L27 10 L13 10 Z" fill="#ff7a59"/></g>`;

  // Simulate the robot doing exactly what it was told. Moving into a rock or off the board is a
  // bump, and the robot stops there. Returns { trail: [[x, y, dir]...], bumped }.
  function run(p, prog) {
    let [x, y] = p.start;
    let dir = 0;
    const trail = [[x, y, dir]];
    for (const cmd of prog) {
      dir = Number(cmd);
      const nx = x + DIRS[dir][0];
      const ny = y + DIRS[dir][1];
      if (nx < 0 || ny < 0 || nx >= p.size || ny >= p.size || p.rocks.some(([rx, ry]) => rx === nx && ry === ny)) {
        trail.push([x, y, dir]);
        return { trail, bumped: true };
      }
      x = nx; y = ny;
      trail.push([x, y, dir]);
    }
    return { trail, bumped: false };
  }
  const reaches = (p, prog) => {
    const { trail, bumped } = run(p, prog);
    const [x, y] = trail.at(-1);
    return !bumped && x === p.star[0] && y === p.star[1];
  };

  // The shortest way to the star, by breadth-first search over the squares.
  function shortest(p) {
    const seen = new Set([p.start.join(',')]);
    let q = [[p.start, []]];
    while (q.length) {
      const next = [];
      for (const [[x, y], prog] of q) for (let d = 0; d < 4; d++) {
        const nx = x + DIRS[d][0];
        const ny = y + DIRS[d][1];
        const k = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= p.size || ny >= p.size || seen.has(k) || p.rocks.some(([rx, ry]) => rx === nx && ry === ny)) continue;
        seen.add(k);
        const np = [...prog, String(d)];
        if (nx === p.star[0] && ny === p.star[1]) return np;
        next.push([[nx, ny], np]);
      }
      q = next;
    }
    return null;
  }

  // The arrows in words: "down, left, left".
  const routeWords = (prog) => prog.map((c) => DIR_WORD[Number(c)]).join(', ');

  // The way walked, as a line with an arrowhead on every step, so the order and direction show even
  // where the way doubles back beside itself (issue #9).
  function routeSvg(trail, C) {
    let s = '';
    for (let i = 1; i < trail.length; i++) {
      const [x0, y0] = trail[i - 1];
      const [x1, y1, dir] = trail[i];
      if (x0 === x1 && y0 === y1) continue; // a bump: no step taken
      const [ax, ay, bx, by] = [x0, y0, x1, y1].map((v) => v * C + C / 2);
      s += `<path class="teach-route" d="M${ax} ${ay} L${bx} ${by}" stroke="#e4572e" stroke-width="4" stroke-linecap="round"/>`;
      s += `<path class="teach-route-head" transform="translate(${(ax + bx) / 2} ${(ay + by) / 2}) rotate(${dir * 90})" d="M0 -7 L6.5 4 L-6.5 4 Z" fill="#e4572e"/>`;
    }
    return s;
  }

  // The board as an SVG. at: [x, y, dir] for the robot; path: the squares walked, in order (a trail or a route).
  function gridSvg(p, { at = [...p.start, 0], path = [], color = '#5ec2c6', label } = {}) {
    const C = 40;
    const n = p.size;
    let s = `<rect width="${n * C}" height="${n * C}" rx="10" fill="#e3f4ee"/>`;
    for (let i = 1; i < n; i++) s += `<path d="M${i * C} 4 V${n * C - 4} M4 ${i * C} H${n * C - 4}" stroke="#bcd9cf" stroke-width="2"/>`;
    s += routeSvg(path, C);
    for (const [x, y] of p.rocks) s += ROCK(x * C + 2, y * C + 2, 36);
    s += STAR(p.star[0] * C + 3, p.star[1] * C + 3, 34);
    s += BOT(at[0] * C + 2, at[1] * C + 2, 36, at[2], color);
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="teach-grid" viewBox="0 0 ${n * C} ${n * C}" ${a11y}>${s}</svg>`;
  }
  const ARROW_SVG = (d) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g transform="rotate(${d * 90} 20 20)"><path d="M20 5 L33 20 L25 20 L25 35 L15 35 L15 20 L7 20 Z" fill="#ffc94a" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`;

  // ---------------------------------------------------------------- the rule tokens
  const SHAPE_COLORS = { red: '#e5383b', blue: '#4f8cff', yellow: '#ffd23f', green: '#6cc070', purple: '#a78bfa', orange: '#f4a259' };
  const SHAPES = {
    circle: (c) => `<circle cx="20" cy="20" r="15" fill="${c}" stroke="${L}" stroke-width="3"/>`,
    square: (c) => `<rect x="6" y="6" width="28" height="28" rx="4" fill="${c}" stroke="${L}" stroke-width="3"/>`,
    triangle: (c) => `<path d="M20 4 L36 34 L4 34 Z" fill="${c}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>`,
    star: (c) => `<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${c}" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
    heart: (c) => `<path d="M20 34 Q4 22 6 13 Q9 4 20 12 Q31 4 34 13 Q36 22 20 34 Z" fill="${c}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>`,
  };
  // A token: { shape, color } | { n } (a number) | { dots } (a group of dots).
  function tokenName(t) {
    if (t.shape) return `${t.color} ${t.shape}`;
    if (t.dots != null) return `${t.dots} ${t.dots === 1 ? 'dot' : 'dots'}`;
    return String(t.n);
  }
  function tokenSvg(t) {
    if (t.shape) return `<svg class="teach-token" viewBox="0 0 40 40" role="img" aria-label="${tokenName(t)}">${SHAPES[t.shape](SHAPE_COLORS[t.color])}</svg>`;
    if (t.dots != null) {
      const per = 3;
      const rows = Math.ceil(t.dots / per);
      let s = '';
      const h = Math.max(40, rows * 12 + 4);
      for (let i = 0; i < t.dots; i++) {
        const row = Math.floor(i / per);
        const inRow = Math.min(per, t.dots - row * per);
        s += `<circle cx="${20 - (inRow - 1) * 6 + (i % per) * 12}" cy="${h / 2 - (rows - 1) * 6 + row * 12}" r="5" fill="#ff7a59" stroke="${L}" stroke-width="1.5"/>`;
      }
      return `<svg class="teach-token" viewBox="0 0 40 ${h}" role="img" aria-label="${tokenName(t)}">${s}</svg>`;
    }
    return `<svg class="teach-token" viewBox="0 0 40 40" role="img" aria-label="${t.n}"><text x="20" y="29" text-anchor="middle" font-family="ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif" font-weight="700" font-size="${String(t.n).length > 2 ? 17 : 24}" fill="currentColor">${t.n}</text></svg>`;
  }

  return { DIRS, DIR_WORD, routeWords, run, reaches, shortest, gridSvg, ARROW_SVG, SHAPES, SHAPE_COLORS, tokenSvg, tokenName };
});
