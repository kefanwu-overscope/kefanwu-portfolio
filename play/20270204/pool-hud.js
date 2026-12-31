// POOL SNIPER's own interface, version B: a skin of the frame. It draws; phases, keys, focus, spoken words, sound and best score are the frame's
// (tools/studio-play-20270119/pool-interface.md: what pool.js tells it and how it is taken over). Look and sizes: pool-hud.css.
//   createSkin({ root, title, name, reduced, sound, music, act }) -> screen, tick, press, free, flash, parts, dispose; the game finds it as ctx.skin
//   parts.show(tell(state, dials)) once a picture; parts.hands = { tip, power, turn, shoot }: what a finger, the mouse or a focused control sets
// Nothing here has a clock of its own: tick(dt) moves everything.
import { drag } from './input.js';
import { CUE, inPlay } from './pool-physics.js';

const SHEET = new URL('./pool-hud.css', import.meta.url).href, FACES = ['800 40px Pool', '700 40px Pool', '600 40px Pool', '500 15px "Pool Text"', '600 15px "Pool Text"']; let sheet = null;
const loadSheet = () => (sheet ||= new Promise((yes) => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = SHEET; link.onload = () => yes(); link.onerror = () => { sheet = null; link.remove(); yes(); }; document.head.append(link); }).then(() => Promise.race([Promise.all(FACES.map((f) => document.fonts.load(f))), new Promise((yes) => { setTimeout(yes, 1500); })]).catch(() => {}))); // (the letters come first, but never hold the game up)

const NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = { out: (t) => 1 - (1 - t) ** 4, inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2), line: (t) => t };
const el = (tag, cls = '', kids = [], attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== false && v !== undefined) e.setAttribute(k, v === true ? '' : v); for (const k of [kids].flat()) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
const sv = (tag, attrs = {}, kids = []) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...[kids].flat()); return e; };
const write = (e, text) => { text = String(text); if (e.textContent === text) return false; e.textContent = text; return true; };
const icon = (d) => sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, [d].flat().map(([path, cls = '']) => sv('path', { d: path, class: cls })));
const ICON = { back: () => icon([['M20 12H4M10 6l-6 6 6 6']]), pause: () => icon([['M9 5v14M15 5v14']]), sound: () => icon([['M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z'], ['M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.4a8 8 0 0 1 0 11.2', 'on'], ['M16 9.5l5 5M21 9.5l-5 5', 'off']]) };
const COLOURS = ['#f4f5f2', '#ffc51d', '#1668e0', '#ef3b2d', '#f27ab0', '#ff8420', '#1fa34f', '#a3202c', '#15181c']; // (9 to 15: the same, striped)
const NOTES = { eight: 'Solids or stripes', nine: 'Lowest ball first', snooker: 'Reds and colours', practice: 'Six set shots' }, GAMES = { eight: '8-Ball', nine: '9-Ball', practice: 'Practice' };
const AGAINST = [['computer', 'The computer'], ['two', 'A friend']], KEYS = [[['←', '→'], 'Aim'], [['↑', '↓'], 'Power'], [['W', 'A', 'S', 'D'], 'Spin'], [['Space'], 'Shoot'], [['V'], 'Stand up'], [['P'], 'Pause']];
const figures = (n) => (typeof n === 'number' ? Math.round(n).toLocaleString('en-US') : String(n));

/* ---------- what stands on the screen, from the game's state: plain data, no DOM ---------- */
const range = (from, to) => Array.from({ length: to - from + 1 }, (unused, i) => from + i), SETS = { solids: [...range(1, 7), 8], stripes: [...range(9, 15), 8] };
// What stands beside the ball's face: the spin that this place gives. Read from the place alone; what comes of the shot is not foretold anywhere.
export function spinOf([x, y]) {
  if (Math.hypot(x, y) > CUE.miscue + 0.004) return 'Too far out'; const side = x > 0.06 ? 'right' : x < -0.06 ? 'left' : '', up = y > 0.06 ? 'Top' : y < -0.06 ? 'Back' : ''; return up && side ? `${up}, ${side}` : up ? `${up} spin` : side ? `${side[0].toUpperCase()}${side.slice(1)} spin` : 'No spin';
}
// now: what only the scene knows: { tip, power, aim (radians), placing (the cue ball is in the hand), live (the visitor may set the dials), fixed (a set shot whose aim stays),
// cover (how the cue ball will stand before the ball it is aimed at: sight in pool-shots.js), skip (what still rolls may be skipped) }
export function tell(s, now = {}) {
  const { tip = s.tip, power = s.power, aim = s.aim, placing = false, live = false, fixed = false, cover = null, skip = false } = now, two = s.rival === 'two', practice = s.mode === 'practice';
  const who = (turn) => (two ? `Player ${turn + 1}` : turn ? 'Computer' : 'You'), down = (n) => { const b = s.balls.find((x) => x.id === n); return !b || !inPlay(b); }, sunk = (list) => list.filter(down);
  const ready = s.phase === 'set' || s.phase === 'aim', mine = practice || two || s.turn === 0, view = { game: GAMES[s.mode], who: '', fields: [], rows: [], marks: null, next: 0, note: '', tip, power, aim, word: spinOf(tip), fixed, slips: Math.hypot(...tip) > CUE.miscue + 0.004, cover, skip, over: null, facts: [['Playing', GAMES[s.mode]]] };
  // low: which controls stand at the lower edge: 'aim' (all), 'place' (put the ball down), 'watch' (the computer's dials), 'none' (the balls roll)
  view.low = s.over ? 'none' : ready ? (mine ? (placing ? 'place' : 'aim') : 'watch') : s.phase === 'pull' || s.phase === 'stroke' ? (mine ? 'aim' : 'watch') : 'none'; view.live = live && ready;
  if (practice) {
    const settled = s.phase === 'next' || s.over, at = s.lesson - (s.first || 0), go = clamp(settled ? s.tries : s.tries + 1, 1, 3);
    view.who = `Shot ${s.lesson + 1}`; view.fields = [['Try', `${go}/3`], ['Score', figures(s.score)]]; view.note = s.over ? '' : s.line; view.marks = Array.from({ length: 6 - (s.first || 0) }, (unused, i) => (i < s.made.length ? (s.made[i] ? 'made' : 'missed') : i === at ? 'now' : '')); view.facts.push(['Shot', `${s.lesson + 1}/6`], ['Score', figures(s.score)]);
    if (s.over) view.over = { word: `${s.over.made} of ${s.over.of}`, line: s.over.made === 1 ? 'Shot made' : 'Shots made', marks: view.marks, facts: [['Score', s.over.score], ['Tries', s.shot]] };
    return view;
  }
  view.who = who(s.turn); const own = s.groups[s.turn], left = own ? SETS[own].filter((n) => n !== 8 && !down(n)).length : 0, seen = { rack: 'The rack', any: s.may.includes(8) ? 'Any ball' : 'Not the 8' };
  if (placing) view.fields = [['Place', s.kitchen ? 'Behind the line' : 'Anywhere']];
  else if (s.mode === 'nine') { view.next = s.may[0] ?? 9; view.fields = [['Hit', s.breaking ? seen.rack : `The ${view.next}`]]; } else view.fields = [['Hit', s.breaking ? seen.rack : !own ? seen.any : left ? `Any ${own.slice(0, -1)}` : 'The 8']];
  if (s.mode === 'nine' && s.fouls[s.turn]) view.fields.push(['Fouls', `${s.fouls[s.turn]}/3`]); if (left && !placing) view.fields.push(['Left', left]);
  if (s.mode === 'nine') { const balls = range(1, 9); view.rows = [{ name: 'Balls', balls, down: sunk(balls) }]; view.facts.push(['Down', `${sunk(balls).length}/9`]); }
  else if (s.groups[0]) { view.rows = [0, 1].map((t) => ({ name: who(t), balls: SETS[s.groups[t]], down: sunk(SETS[s.groups[t]]), now: t === s.turn })); view.facts.push(...view.rows.map((r) => [r.name, `${r.down.length}/8`])); }
  else view.rows = ['Solids', 'Stripes'].map((name) => ({ name, balls: SETS[name.toLowerCase()], down: sunk(SETS[name.toLowerCase()]) }));
  if (s.breaking && !s.over) view.rows = []; // (before the break all of them lie on the table)
  if (s.over) {
    const w = s.over.winner, theirs = s.mode === 'nine' ? null : view.rows[1 - w], won = s.mode === 'nine' ? (s.over.why === 'nine' ? [9] : []) : s.groups[0] ? view.rows[w].down.filter((n) => n !== 8 || s.over.why === 'eight') : [];
    view.over = { word: two || w ? [who(w), 'wins'] : 'You win', line: s.over.line.replace(/\.$/, ''), balls: won, facts: [...(typeof s.over.score === 'number' ? [['Score', s.over.score]] : []), ['Shots', s.over.shots], ...(s.groups[0] && theirs ? [[theirs.name, `${theirs.down.filter((n) => n !== 8).length}/8`]] : [])] };
  }
  return view;
}

/* ---------- a ruler of hairline ticks bent round a point: 180 degrees is left, 90 up; from a0 to a1 clockwise ---------- */
function ruler({ c, r, a0, a1, count, len = 10, width = 1.6, tail = 9, grow = 7, needle = [-8, 25] }) {
  const at = (a, q) => [c[0] + q * Math.cos(a * RAD), c[1] - q * Math.sin(a * RAD)], span = a0 - a1, total = r * span * RAD, pitch = total / count, spare = width * 0.5 / total * span, arc = (a, b, q) => { const [x, y] = at(a, q), [u, v] = at(b, q); return `M${x.toFixed(2)} ${y.toFixed(2)}A${q} ${q} 0 ${Math.abs(a - b) > 180 ? 1 : 0} 1 ${u.toFixed(2)} ${v.toFixed(2)}`; };
  // the ticks are the dashes of one thick arc: a dial is five paths, however many ticks it has
  const line = (from, to, l, w, color, opacity = 1) => { const q = r + l / 2, p = pitch * q / r, begin = (a0 - from) * RAD * q; return { d: arc(from + spare, to - spare, q), 'stroke-width': l, 'stroke-dasharray': `${w} ${(p - w).toFixed(4)}`, 'stroke-dashoffset': ((begin - spare * RAD * q + w / 2) % p).toFixed(4), style: `stroke:${color}`, fill: 'none', opacity }; }, put = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); };
  const on = sv('path'), hot = sv('path'), mark = sv('path', { style: 'stroke:var(--accent)', 'stroke-width': 3, fill: 'none' }), g = sv('g', {}, [sv('path', line(a0, a1, len, width + 2, 'rgba(var(--deep), .42)')), sv('path', line(a0, a1, len, width, '#fff', 0.52)), on, hot, mark]); let last = -1;
  return { g, at, set(v) { v = clamp(v); const q = Math.round(v * 2000); if (q === last) return; last = q; const n = Math.floor(v * count + 1e-6), end = mix(a0, a1, n / count), a = mix(a0, a1, v), [x, y] = at(a, r + needle[0]), [u, w] = at(a, r + needle[1]); if (n) { put(on, line(a0, end, len + grow, width + 0.4, '#fff')); put(hot, line(mix(a0, a1, Math.max(0, n - tail) / count), end, len + grow, width + 1.1, 'var(--accent)')); } else { on.setAttribute('opacity', 0); hot.setAttribute('opacity', 0); } mark.setAttribute('d', `M${x.toFixed(2)} ${y.toFixed(2)}L${u.toFixed(2)} ${w.toFixed(2)}`); } };
}
/* ---------- the overlap: the first ball as it is seen along the line, and before it the cue ball's disc as it will stand when they touch ---------- */
// Nothing is worked out here: cover is the answer of sight (pool-shots.js), the same reckoning as the line. The cue ball stays in the middle of the round picture, BIG is its width in it; what lies nearer
// than the first ball and hides part of it is drawn before both. Through the disc one sees the edge of the ball behind it as a dark line (edge), so the part they share stands out as clearly with a black or a white ball as with a red one. No figure, no word: one sees full, half or thin as at a table. paint: a ball's number to its colour; band: it wears a band of it on white.
const BIG = 48;
function overlap(cloth) {
  const id = `sight-${Math.random().toString(36).slice(2)}`, r = BIG / 2, one = () => { const shade = sv('circle', { r, cx: 0, cy: 0 }), stripe = sv('rect', { x: -r, y: -0.58 * r, width: BIG, height: 1.16 * r, 'clip-path': `url(#${id}-ball)` }), rim = sv('circle', { r: r - 0.6, fill: 'none', stroke: '#fff', 'stroke-width': 1.2, 'stroke-opacity': 0.55 }), g = sv('g', {}, [shade, stripe, sv('circle', { r, fill: `url(#${id}-round)` }), rim]); return { g, shade, stripe }; };
  const aimed = one(), near = [one(), one(), one(), one()], edge = sv('circle', { r: r - 0.6, fill: 'none', stroke: '#0b1016', 'stroke-width': 1.7, 'stroke-opacity': 0.8 }), cue = sv('g', { class: 'mine' }, [sv('circle', { r, fill: '#fff', 'fill-opacity': 0.58 }), sv('g', { 'clip-path': `url(#${id}-ball)` }, edge), sv('circle', { r: r - 0.9, fill: 'none', stroke: '#fff', 'stroke-width': 1.8 }), sv('circle', { r: 1.7, fill: '#0b1016' })]);
  const stop = (offset, color, opacity) => sv('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }), svg = sv('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, [sv('defs', {}, [sv('clipPath', { id: `${id}-ball` }, sv('circle', { r })), sv('clipPath', { id: `${id}-all` }, sv('circle', { r: 48.6 })), sv('radialGradient', { id: `${id}-round`, cx: 0.4, cy: 0.3, r: 0.75 }, [stop(0, '#fff', 0.34), stop(0.4, '#fff', 0), stop(0.62, '#000', 0), stop(1, '#000', 0.36)])]), sv('circle', { r: 48.6, fill: cloth }), sv('g', { 'clip-path': `url(#${id}-all)` }, [aimed.g, cue, ...near.map((n) => n.g)]), sv('circle', { r: 48.6, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.72, 'stroke-width': 1.5 })]); let was = '';
  const lay = (o, [n, off], { color, band }) => { o.g.style.display = ''; o.g.setAttribute('transform', `translate(${(off * BIG).toFixed(3)} 0)`); o.shade.setAttribute('fill', band ? '#f4f5f2' : color); o.stripe.setAttribute('fill', band ? color : 'none'); };
  return { svg, set(cover, paint) { if (!cover) return; const key = `${cover.id}|${cover.off.toFixed(4)}|${cover.before.map(([n, off]) => `${n}:${off.toFixed(4)}`)}`; if (key === was) return; was = key; lay(aimed, [cover.id, cover.off], paint(cover.id)); edge.setAttribute('cx', (cover.off * BIG).toFixed(3)); near.forEach((o, i) => { const b = cover.before[cover.before.length - near.length + i] || null; if (b) lay(o, b, paint(b[0])); else o.g.style.display = 'none'; }); } };
}
const DIAL = { desk: { w: 400, h: 360, cx: 218, cy: 200, r: 146, a0: 214, a1: 34, out: 9 }, tall: { w: 226, h: 222, cx: 114, cy: 116, r: 84, a0: 216, a1: 36, out: 14 }, wide: { w: 226, h: 210, cx: 116, cy: 108, r: 80, a0: 216, a1: 36, out: 14 } };

export async function createSkin({ root, title = 'Pool Sniper', name = {}, reduced = () => false, sound = () => true, music = () => null, act = {} }) {
  await loadSheet(); const box = el('div', 'pool-hud', [], { 'data-skin': 'b', 'data-sound': sound() ? 'on' : 'off' }), words = name.lines || ['POOL', 'SNIPER'], back = el('div', 'behind'), inn = el('div', 'inn'), off = []; box.append(back, inn); root.append(box);
  let size = 'desk', u = 1, W = 1440, H = 900, safe = { top: 0, right: 0, bottom: 0, left: 0 }, state = '', what = null, view = null, bar = null, dead = false;
  const desk = () => size === 'desk', tall = () => size === 'tall';
  // games: what another game of this machine draws of its own, by its mode (snooker-hud.js): start() what stands under the name, running(my) after the usual parts are there, paint(my, view, whole), free(low, at, size), record: the word before the best
  const games = {}, own = () => games[what?.mode]; let dark = false;

  /* ---------- everything that moves ---------- */
  const tasks = new Set(); let parts = [], still = false; const calm = () => !!reduced();
  const tween = (ms, draw, { curve = ease.out, delay = 0, done = null } = {}) => { if (calm()) { ms = Math.min(ms, 120); delay = 0; curve = ease.line; } if (still) { draw(1); done?.(); return; } draw(curve(0)); tasks.add({ at: -delay / 1000, long: ms / 1000, draw, curve, done }); };
  const shift = (e, x, y, k, after = '') => { e.style.transform = calm() || k >= 1 ? after : `translate(${(x * (1 - k) * u).toFixed(2)}px, ${(y * (1 - k) * u).toFixed(2)}px) ${after}`; e.style.opacity = clamp(k * 1.4); };
  const LEAN = 'skewX(var(--lean))', come = (e, i, x = -46, y = 0, after = '') => tween(520, (k) => shift(e, x, y, k, after), { delay: 60 + 55 * i });
  // a part of the picture while one plays: it slides to its corner when it is not wanted
  function part(cls, kids, dir, attrs) { const e = el('div', `part ${cls}`, kids, attrs), p = { e, dir, k: still ? 1 : 0, goal: 1, wait: still ? 0 : parts.length * 0.055 }; inn.append(e); parts.push(p); put(p); return p; }
  function put(p) { const s = ease.out(p.k), away = calm() ? 0 : (1 - s) * 56 * u; p.e.style.transform = away ? `translate(${(p.dir[0] * away).toFixed(2)}px, ${(p.dir[1] * away).toFixed(2)}px)` : ''; p.e.style.opacity = clamp(s * 1.3); const hidden = p.k <= 0 ? 'hidden' : ''; if (p.e.style.visibility !== hidden) { if (hidden && p.e.contains(document.activeElement)) rest(); p.e.style.visibility = hidden; } p.e.toggleAttribute('data-away', p.goal === 0); }
  const rest = () => root.querySelector('.play-surface')?.focus({ preventScroll: true }); // (the keys are the table's again)
  function tick(dt) {
    if (dead) return; for (const t of [...tasks]) { t.at += dt; const k = clamp(t.at / t.long); if (t.at < 0) continue; t.draw(t.curve(k)); if (k >= 1) { tasks.delete(t); t.done?.(); } }
    for (const p of parts) { if (p.wait > 0 && p.goal) { p.wait -= dt; continue; } if (p.k !== p.goal) { p.k = clamp(p.k + (p.goal ? 1 : -1) * dt / (calm() ? 0.12 : p.goal ? 0.42 : 0.22)); put(p); } }
    if (said && said.left !== Infinity && (said.left -= dt) <= 0) hush();
  }
  const clear = () => { tasks.clear(); night = null; parts = []; play = null; said = null; back.replaceChildren(); inn.replaceChildren(); };

  /* ---------- small things ---------- */
  const key = (t) => el('span', 'key', t, { 'aria-hidden': 'true' }), keys = (list) => (desk() ? el('span', 'keys', list.map(key), { 'aria-hidden': 'true' }) : null);
  const doing = (what, cls, kids, attrs = {}) => el('button', cls, kids, { type: 'button', 'data-do': what, ...attrs }), veil = (cls) => { const e = el('div', `veil ${cls}`); back.append(e); return e; };
  const ball = (n, cls = '') => { const e = el('span', `ball${n > 8 ? ' half' : ''}${cls}`, el('i', '', n), { 'aria-hidden': 'true' }); e.style.setProperty('--ball', COLOURS[n > 8 ? n - 8 : n]); return e; };
  const col = (label, value) => el('div', 'col', [el('b', '', label), el('span', 'fig', figures(value))]), stats = (facts) => el('div', 'stats lean', facts.map(([a, b]) => col(a, b)));
  const marks = (list) => el('span', 'set', list.map((m) => el('span', `mark ${m}`)), { role: 'img', 'aria-label': `${list.filter((m) => m === 'made').length} of ${list.length} shots made` });
  function quiet(which) { // the small buttons: Back, Open project, Sound, Pause
    const small = !desk(), all = { back: () => doing('back', small ? 'home' : '', [ICON.back(), small ? null : el('span', '', 'Back')], { 'aria-label': 'Back to the arcade' }), project: () => doing('project', '', small ? 'Project' : 'Open project', { 'aria-label': 'Open project' }), sound: () => doing('sound', 'sound', ICON.sound(), { 'aria-label': 'Sound', 'aria-pressed': String(sound()) }), pause: () => doing('pause', '', ICON.pause(), { 'aria-label': 'Pause' }) };
    const row = el('div', 'quiet'); for (const one of which) { const b = all[one](); if (small && one === 'back') inn.append(b); else row.append(b); } inn.append(row);
  }
  const fit = (e, room) => { e.style.setProperty('--fit', 1); const wide = e.scrollWidth; if (wide > room) e.style.setProperty('--fit', (room / wide).toFixed(4)); };
  function emblem() { const line = [sv('path', { d: 'M0 24H226M278 24H396', pathLength: 1 }), sv('path', { d: 'M234 24a18 18 0 1 1 36 0a18 18 0 1 1-36 0', pathLength: 1, style: 'stroke:var(--accent)' })]; return { e: sv('svg', { class: 'emblem', viewBox: '0 0 396 48', 'aria-hidden': 'true' }, line), draw(t) { line.forEach((p, k) => p.setAttribute('stroke-dasharray', `${clamp(t * 2 - k).toFixed(4)} 2`)); } }; }
  function heading(under, last) { // the name in two lines, a phone on its side has it in one
    const lines = (size === 'wide' ? [words.join(' ')] : words).map((w) => el('div', 'lean', el('span', 'shout', w))), e = el('div', 'part title', [el('h2', 'name', lines, { 'aria-label': title }), under, last]); inn.append(e); const wide = Math.max(...lines.map((l) => l.firstChild.offsetWidth)), room = (tall() ? W / u - 44 : size === 'wide' ? Math.min(430, W / u * 0.55) : Math.min(620, W / u - 128, (H / u - 450) * 1.73)) * u; if (wide > room) e.style.setProperty('--fit', (room / wide).toFixed(4));
    return { e, enter() { lines.forEach((l, i) => tween(620, (k) => { l.firstChild.style.opacity = clamp(1.5 * k); l.firstChild.style.transform = calm() ? '' : `translateX(${(-170 * (1 - k) * u).toFixed(2)}px)`; }, { delay: 80 * i })); } };
  }

  /* ---------- the standing screens ---------- */
  function loading({ share = 0 }) {
    clear(); veil('load'); const n = 60, w = 396, x = (k) => 3 + (w - 6) * k / n, ticks = range(0, n).map((k) => sv('path', { d: `M${x(k)} ${k % 10 ? 8 : 1}V22`, 'stroke-width': 1.7, stroke: '#fff' })), mark = sv('path', { d: 'M0 -4V27', 'stroke-width': 5, style: 'stroke:var(--accent)' });
    bar = el('div', 'load-bar', sv('svg', { viewBox: `0 0 ${w} 30`, 'aria-hidden': 'true' }, [...ticks, mark]), { role: 'progressbar', 'aria-label': 'Loading', 'aria-valuemin': 0, 'aria-valuemax': 100 }); bar.set = (v) => { ticks.forEach((t, k) => t.setAttribute('opacity', k <= v * n ? 1 : 0.4)); mark.setAttribute('transform', `translate(${x(v * n).toFixed(1)} 0)`); bar.setAttribute('aria-valuenow', Math.round(100 * v)); };
    heading(bar, el('p', '', 'Loading')).enter(); quiet(['back']); bar.set(clamp(share));
  }
  function start({ line = '', best = null, modes = [], mode, setting = null, focus = true }, from) {
    if (from === 'start' && !still) { const at = box.contains(document.activeElement) && document.activeElement.dataset.value; still = true; start({ line, best, modes, mode, setting, focus }, ''); still = false; light(); if (at) box.querySelector(`[data-value="${at}"]`)?.focus({ preventScroll: true }); return; } // (another game was chosen: nothing comes in again)
    clear(); const was = from === 'loading' && veil('load'); veil('start'); if (was) { back.append(was); tween(420, (k) => { was.style.opacity = 1 - k; }, { done: () => was.remove() }); } quiet(['back', 'project', 'sound']);
    const mark = emblem(), place = own()?.start?.(), text = place ? el('div', 'about', [place, el('p', '', line)]) : el('p', '', line), top = heading(mark.e, text), low = [];
    if (modes.length > 1) low.push(el('div', 'modes', modes.map((m) => doing('mode', 'mode', [el('span', 'fig', m.label), el('b', '', NOTES[m.value] || '')], { role: 'radio', 'aria-checked': String(m.value === mode), 'data-value': m.value })), { role: 'radiogroup', 'aria-label': 'Game' }));
    low.push(doing('start', 'go', ['Start', desk() ? key('Enter') : null], { 'data-first': true })); const row = el('div', 'part choose', low); inn.append(row); const rows = [row];
    if (setting) { const [label, list] = AGAINST.some(([v]) => v === setting) || !what?.choice ? ['Against', AGAINST] : [what.choice.label, what.choice.options.map((o) => [o.value, o.label])], e = el('div', 'part pick', [el('span', '', label, { 'aria-hidden': 'true' }), ...list.map(([value, label]) => doing('set', '', label, { role: 'radio', 'aria-checked': String(value === setting), 'data-value': value }))], { role: 'radiogroup', 'aria-label': label }); inn.insertBefore(e, row); rows.push(e); }
    if (desk()) { const e = el('div', 'part hints', KEYS.map(([k, w]) => el('span', '', [...k.map(key), el('em', '', w)]))); inn.append(e); rows.push(e); }
    if (best !== null) { const e = el('div', 'part record', [own()?.record || 'Best ', el('span', 'fig', figures(best))]); inn.append(e); rows.push(e); }
    if (from !== 'loading') top.enter(); mark.draw(0); tween(900, (k) => mark.draw(k), { delay: 260, curve: ease.inOut }); come(text, 5); rows.forEach((e, i) => come(e, 6 + i, 0, 34));
  }
  function attract({ words: said = '' }, from) { clear(); dip(from); veil('start'); quiet(['back', 'project', 'sound']); heading(emblem().e, el('p', '', said)); inn.append(el('div', 'part choose', doing('start', 'go', ['Start', desk() ? key('Enter') : null], { 'data-first': true }))); }
  // a slanted sheet from the left, over the picture as it was
  function side(cls, head, long, info, items) {
    const dim = veil('paused'), plate = el('div', `sheet ${cls}`), list = el('div', items.length > 5 ? 'list many' : 'list', items.map(([act, label, note], i) => doing(act, '', [label, note && (desk() || act === 'music') ? el('small', '', note, { 'aria-hidden': act === 'music' ? null : 'true' }) : null], { 'data-first': i === 0 }))), top = el('div', 'lean', el('h2', `shout${long ? ' long' : ''}`, head)), e = el('div', 'part menu', [top, info, list], { role: 'group', 'aria-label': head }); back.append(plate); inn.append(e);
    tween(380, (k) => { plate.style.transform = `translateX(${calm() ? 0 : (-460 * (1 - k) * u).toFixed(2)}px) ${LEAN}`; plate.style.opacity = calm() ? k : 1; dim.style.opacity = k; }); [top, info, ...list.children].filter(Boolean).forEach((one, i) => tween(360, (k) => { one.style.opacity = k; one.style.marginLeft = calm() ? '' : `${(-30 * (1 - k) * u).toFixed(2)}px`; }, { delay: 80 + 34 * i }));
  }
  function paused() { clear(); side('', 'Paused', false, view ? stats(view.facts) : null, [['resume', 'Resume', 'P'], ['start', 'Start over'], ...(view?.concede ? [['concede', 'Concede']] : []), ...(music() === null ? [] : [['music', 'Music', music() ? 'On' : 'Off']]), ['menu', 'Change game'], ['project', 'Open project'], ['back', 'Back to the arcade', 'Esc']]); quiet(desk() ? ['sound'] : ['back', 'sound']); }
  function failed({ text = 'This one could not be loaded.' }) { clear(); veil('load'); side('', 'Out of order', true, el('p', '', text), [['retry', 'Try again'], ['project', 'Open project'], ['back', 'Back to the arcade', 'Esc']]); quiet(desk() ? [] : ['back']); }
  function done({ words: said = {}, score = null, fresh = false, first = false }) {
    const over = view?.over || { word: 'Done', line: [said].flat().map((w) => w?.text ?? w).filter((w) => typeof w === 'string').join(' '), balls: [], facts: score === null ? [] : [['Score', score]] }; clear(); veil('done'); quiet(desk() ? ['sound'] : ['back', 'sound']);
    const top = el('h2', 'won', [over.word].flat().map((w) => el('span', 'shout', w)), { 'aria-label': [over.word].flat().join(' ') }), lean = el('div', 'lean', top), why = el('div', 'why lean', [el('span', 'fig', over.line), first || fresh ? el('span', 'best', first ? 'First score' : 'New best') : null]);
    const won = over.marks ? el('div', 'rack alone', marks(over.marks)) : over.balls?.length ? el('div', 'rack alone', el('span', 'set', over.balls.map((n) => ball(n)), { role: 'img', 'aria-label': `Down: ${over.balls.join(', ')}` })) : null, info = stats(over.facts), foot = el('div', 'foot', [doing('start', 'go', ['Play again', desk() ? key('Enter') : null], { 'data-first': true }), over.more ? doing('more', 'plain', over.more) : null, doing('menu', 'plain', 'Change game'), doing('project', 'plain', 'Open project'), desk() ? doing('back', 'plain', 'Back') : null]);
    const low = [why, won, info, foot].filter(Boolean), e = el('div', 'part end', [tall() ? null : lean, ...low]); if (tall()) { lean.classList.add('part'); lean.classList.add('head'); inn.append(lean); } inn.append(e); fit(top, (tall() ? W / u - 54 : size === 'wide' ? W / u - 330 : 660) * u);
    tween(560, (k) => shift(lean, -220, 0, k, LEAN)); low.forEach((one, i) => tween(420, (k) => shift(one, -60, 0, k, one.classList.contains('lean') ? LEAN : ''), { delay: 180 + 48 * i }));
    [...info.children].forEach((c, i) => { const goal = over.facts[i][1]; if (typeof goal === 'number' && !calm()) tween(700, (k) => write(c.lastChild, figures(goal * k)), { delay: 420 + 60 * i }); });
  }

  /* ---------- playing ---------- */
  let play = null, said = null; const hands = { tip() {}, power() {}, turn() {}, shoot() {}, concede() {}, more() {} };
  const hand = (e, on) => off.push(drag(e, { down: (p) => on(p, true), move: (p) => on(p, false), up: () => { if (!root.hasAttribute('data-tabbed')) rest(); } })), keyed = (e, on) => e.addEventListener('keydown', (event) => { if (event.ctrlKey || event.altKey || event.metaKey || on(event.code, event.shiftKey) === false) return; event.preventDefault(); event.stopPropagation(); });
  const dip = (from) => { if (still || !['start', 'done', 'attract'].includes(from)) return; const e = veil('dip'); tween(420, (k) => { e.style.opacity = (1 - k) ** 1.7; }, { curve: ease.line, done: () => e.remove() }); }; // (the camera is somewhere else at once: the picture comes up out of the dark there)
  function running(more, was) {
    clear(); dip(was); for (const undo of off.splice(0)) undo(); back.append(el('div', 'shade'), el('div', 'shade low')); const my = {}, o = DIAL[size];
    // upper left: whose turn, what to hit, the balls
    my.turn = el('span', 'fig turn'); my.fields = el('div', 'fields'); my.top = el('div', 'top lean', [my.turn, el('span', 'bar'), my.fields]); my.racks = el('div', 'racks'); my.note = el('p', 'note'); part('tl', [my.top, my.racks, my.note], [-1, 0], { role: 'group', 'aria-label': 'The game' });
    // lower right: the cue ball's face in the ring that is the power
    const dial = ruler({ c: [o.cx, o.cy], r: o.r, a0: o.a0, a1: o.a1, count: Math.round(o.r * 0.42) }), text = (a, t) => { const [x, y] = dial.at(a, o.r + 6), e = sv('text', { x, y: y + 5, 'text-anchor': 'middle', class: 'tick' }); e.textContent = t; return e; }; my.dial = dial;
    my.dot = el('span', 'dot'); my.face = el('div', 'face', [el('span', 'limit'), my.dot], { role: 'slider', tabindex: 0, 'aria-label': 'Where the tip meets the cue ball', 'aria-valuemin': -100, 'aria-valuemax': 100 }); my.ring = el('div', 'ring', '', { role: 'slider', tabindex: 0, 'aria-label': 'Power', 'aria-valuemin': 0, 'aria-valuemax': 100 }); my.face.firstChild.style.inset = `${50 - 50 * CUE.miscue}%`;
    my.cue = part('cue', [el('div', 'lens'), sv('svg', { viewBox: `0 0 ${o.w} ${o.h}`, 'aria-hidden': 'true' }, [dial.g, text(o.a0 + o.out, 'Soft'), text(o.a1 - o.out, 'Hard')]), my.ring, my.face], tall() ? [-0.5, 1] : [0.5, 1]);
    my.word = el('span', 'shout'); my.says = part('word', [el('b', 'lean', 'Cue ball'), el('div', 'lean', el('span', 'fig', my.word))], [0, 0], { 'aria-hidden': 'true' });
    my.shoot = el('button', 'go', [el('span', '', 'Shoot'), desk() ? key('Space') : null], { type: 'button' }); my.shoot.addEventListener('click', () => hands.shoot()); my.go = part('shoot', my.shoot, [desk() ? -0.4 : 0, 1]);
    { const e = el('button', 'plain', [el('span', '', 'Skip'), desk() ? key('Space') : null], { type: 'button' }); e.addEventListener('click', () => (hands.skip || hands.shoot)()); my.skip = part('skip', e, [0, 1]); my.skip.goal = my.skip.k = 0; put(my.skip); } my.sight = overlap(own()?.cloth || '#0b2a5c'); my.lens = part('sight', my.sight.svg, [0, -0.4], { role: 'img', 'aria-label': 'How the cue ball will cover the ball' }); my.lens.goal = my.lens.k = 0; put(my.lens);
    // the fine aim: a ruler that runs under a fixed mark
    const run = sv('g', {}, range(-4, 76).map((k) => sv('path', { d: `M${k * 7} ${k % 5 ? 14 : 4}V34`, stroke: '#fff', 'stroke-width': 1.6, opacity: k % 5 ? 0.7 : 1 }))); my.wheel = el('div', 'wheel', [el('div', 'lean', [el('b', '', 'Fine aim'), keys(['←', '→'])]), el('div', 'tape', [sv('svg', { viewBox: `0 0 ${desk() ? 300 : tall() ? 144 : 190} 34`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, run), el('i')])], { role: 'slider', tabindex: 0, 'aria-label': 'Fine aim', 'aria-valuemin': 0, 'aria-valuemax': 360 }); my.fine = part('fine', my.wheel, [tall() ? 0 : -0.4, 1]); let rolled = 0; my.roll = (px) => { rolled += px / u; run.setAttribute('transform', `translate(${(((rolled % 35) + 35) % 35 - 35).toFixed(1)} 0)`); }; my.roll(0);
    my.move = part('move', [desk() ? keys(['↑', '↓', '←', '→']) : null, el('span', '', desk() ? 'or drag it' : 'Drag the ball')], [-0.4, 1]); my.move.goal = my.move.k = 0; put(my.move);
    my.shout = el('span', 'fig shout'); my.over = part('says', el('div', 'lean c', my.shout), [0, -1], { 'aria-hidden': 'true' }); my.over.goal = my.over.k = 0; my.over.wait = 0; put(my.over); quiet(tall() ? ['back', 'sound', 'pause'] : ['back', 'project', 'sound', 'pause']);

    const tipTo = (x, y) => { const k = Math.min(1, CUE.widest / (Math.hypot(x, y) || 1)); hands.tip([x * k, y * k]); }, live = () => !!view?.live && !my.cue.e.hasAttribute('data-away');
    hand(my.face, (p) => { if (!live()) return false; const b = my.face.getBoundingClientRect(); tipTo((p.x - b.left) / b.width * 2 - 1, 1 - (p.y - b.top) / b.height * 2); }); keyed(my.face, (code) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[code]; if (code === 'Home') { if (live()) tipTo(0, 0); return true; } if (!d) return false; if (live()) tipTo(view.tip[0] + d[0] * 0.05, view.tip[1] + d[1] * 0.05); return true; });
    // a finger anywhere on the ring turns the needle there; over the open part it stays at the end it came from
    let last = 0; hand(my.ring, (p, first) => { if (!live()) return false; const b = my.ring.getBoundingClientRect(); let a = Math.atan2(b.top + b.height / 2 - p.y, p.x - b.left - b.width / 2) / RAD; if (a < (o.a0 + o.a1) / 2 - 180) a += 360; const v = clamp((o.a0 - a) / (o.a0 - o.a1)); if (!first && Math.abs(v - last) > 0.6) return; last = v; hands.power(v); });
    keyed(my.ring, (code) => { const d = { ArrowUp: 0.02, ArrowRight: 0.02, ArrowDown: -0.02, ArrowLeft: -0.02, PageUp: 0.1, PageDown: -0.1, Home: -1, End: 1 }[code]; if (!d) return false; if (live()) hands.power(clamp(view.power + d)); return true; });
    let from = 0; hand(my.wheel, (p, first) => { if (!live() || view.fixed) return false; if (!first) hands.turn(p.x - from); from = p.x; }); keyed(my.wheel, (code, far) => { const d = { ArrowLeft: -3, ArrowRight: 3, PageDown: -40, PageUp: 40 }[code]; if (!d) return false; if (live() && !view.fixed) hands.turn(d * (far ? 5 : 1)); return true; });
    own()?.running?.(my); play = my; if (view) paint(view, true);
  }
  // what has changed since the last picture
  function paint(v, whole = false) {
    const p = play, was = whole ? {} : p.shown || {}, head = `${v.who}|${v.fields.flat()}`, balls = JSON.stringify([v.rows, v.marks, v.next]); p.shown = { head, balls, who: v.who, note: v.note };
    if (head !== was.head) {
      const cols = tall() && !own() ? v.fields.filter(([a]) => a !== 'Left') : v.fields, same = p.fields.children.length === cols.length; /* (upright the row of balls says how many are left) */ if (same) cols.forEach(([a, b], i) => { write(p.fields.children[i].firstChild, a); write(p.fields.children[i].lastChild, figures(b)); }); else p.fields.replaceChildren(...cols.map(([a, b]) => col(a, b)));
      if (write(p.turn, v.who) && was.who) tween(420, (k) => shift(p.turn, 0, 30, k)); p.turn.style.setProperty('--fit', 1); const room = (tall() ? W / u / 2 - 80 : desk() ? Math.min(660, W / u / 2 - 160) : W / u / 2 - 130) * u, over = (tall() ? p.turn.offsetWidth : p.top.scrollWidth) - room; if (over > 0) p.turn.style.setProperty('--fit', clamp(1 - over / p.turn.offsetWidth, 0.42).toFixed(4));
      parts[0].e.setAttribute('aria-label', v.label || `${v.who}. ${v.fields.map(([a, b]) => `${a}: ${b}`).join('. ')}`);
    }
    if (balls !== was.balls) p.racks.replaceChildren(...(v.marks ? [el('div', 'rack alone', marks(v.marks))] : v.rows.map((r) => el('div', `rack${r.now ? ' now' : ''}`, [el('b', '', r.name, { 'aria-hidden': 'true' }), el('span', 'set', r.balls.map((n) => ball(n, `${r.down.includes(n) ? ' down' : ''}${n === v.next ? ' next' : ''}`)), { role: 'img', 'aria-label': `${r.name}: ${r.down.length} of ${r.balls.length} down${r.down.length < r.balls.length ? `, left ${r.balls.filter((n) => !r.down.includes(n)).join(', ')}` : ''}` })]))));
    if (v.note !== was.note) { write(p.note, v.note); p.note.hidden = !v.note; }
    const goal = (one, on) => { on = on ? 1 : 0; if (one.goal !== on) { one.goal = on; one.wait = 0; if (still) one.k = on; put(one); } }; goal(p.cue, v.low === 'aim' || v.low === 'watch'); box.toggleAttribute('data-ask', !!(v.ask || v.offer)); goal(p.says, (v.low === 'aim' || v.low === 'watch') && !((v.ask || v.offer) && !desk()) && !(tall() && said)); /* (on a phone these take its row, and upright what is said while one aims) */ goal(p.go, v.low === 'aim' || v.low === 'place'); goal(p.fine, v.low === 'aim' && !v.fixed); goal(p.move, v.low === 'place'); goal(p.skip, v.skip); goal(p.lens, v.cover && v.low === 'aim'); if (v.cover) p.sight.set(v.cover, own()?.dye || dye);
    if (box.dataset.low !== v.low) box.dataset.low = v.low; write(p.shoot.firstChild, v.low === 'place' ? 'Place' : 'Shoot');
    own()?.paint?.(p, v, whole); p.dial.set(v.power); const x = `${(50 + 50 * v.tip[0]).toFixed(1)}%`, y = `${(50 - 50 * v.tip[1]).toFixed(1)}%`; if (p.dot.style.left !== x) p.dot.style.left = x; if (p.dot.style.top !== y) p.dot.style.top = y;
    p.cue.e.classList.toggle('slips', v.slips); p.says.e.dataset.tone = v.slips ? 'miss' : ''; write(p.word, v.word);
    const set = (e, k, value) => { value = String(value); if (e.getAttribute(k) !== value) e.setAttribute(k, value); }, away = String(!v.live); for (const e of [p.face, p.ring, p.wheel]) set(e, 'aria-disabled', away); set(p.shoot, 'aria-disabled', away); set(p.face, 'aria-valuenow', Math.round(100 * v.tip[0])); set(p.face, 'aria-valuetext', v.word); set(p.ring, 'aria-valuenow', Math.round(100 * v.power)); const angle = ((v.aim / RAD % 360) + 360) % 360; set(p.wheel, 'aria-valuenow', angle.toFixed(1)); set(p.wheel, 'aria-valuetext', `${angle.toFixed(1)} degrees`);
  }

  const dye = (n) => ({ color: COLOURS[n > 8 ? n - 8 : n], band: n > 8 });

  /* ---------- a word over the picture while it matters ---------- */
  // Upright it has a row of its own under the names; elsewhere it stands to the right of the sight, under the buttons: over the house, never over the table's far end.
  function clearOf() {
    const p = play.over.e; p.style.setProperty('--fit', 1); const wide = play.shout.offsetWidth, [mid, room] = tall() ? [W / 2, W - 40 * u] : (() => { const from = W / 2 + (desk() ? 122 : 66) * u, to = W - 34 * u; return [(from + to) / 2, to - from]; })();
    p.style.setProperty('--fit', Math.min(1, room / wide).toFixed(4)); p.style.left = `${(mid - inn.offsetLeft - p.offsetWidth / 2).toFixed(1)}px`;
  }
  function hush() { said = null; if (play) play.over.goal = 0; }
  function flash(text, { kind = '', tone = kind, seconds = 1.6 } = {}) { if (!text) { hush(); return; } said = { text, tone, left: seconds || Infinity }; if (!play) return; write(play.shout, text); play.over.e.dataset.tone = tone === 'good' ? 'good' : tone === 'hit' || tone === 'miss' ? 'miss' : ''; play.over.goal = 1; if (still) { play.over.k = 1; put(play.over); } clearOf(); if (!calm()) tween(300, (k) => { play.shout.style.letterSpacing = `${mix(0.08, -0.035, k).toFixed(4)}em`; }); }

  /* ---------- the frame's calls ---------- */
  const DRAW = { loading, start, attract, countdown: running, running, paused, done, failed, leaving: clear };
  function screen(next, more = {}) {
    const from = state; if (next === 'loading' && from === 'loading') { what = more; bar?.set(clamp(more.share || 0)); return; } if (next === 'running' && from === 'countdown') { state = next; return; }
    state = box.dataset.state = next; what = more; if (next === 'start') view = null; (DRAW[next] || clear)(more, from); if (more.focus !== false) (box.querySelector('[data-first]') || { focus: rest }).focus({ preventScroll: true });
  }
  // another place opens: the tile answers at once and the picture goes dark; it comes up again with the next start screen
  const light = () => { if (!dark) return; dark = false; const e = veil('dip'); tween(1300, (k) => { e.style.opacity = 1 - k; }, { curve: ease.inOut, done: () => e.remove() }); };
  // a cut: the picture is dark at once and comes up again. on: it stays dark until it is called with false
  let night = null; function blink(on = null) { if (on !== false && !night) night = veil('dip'); if (on || !night) return; const e = night; night = null; tween(300, (k) => { e.style.opacity = (1 - k) ** 1.6; }, { curve: ease.line, done: () => e.remove() }); }
  function turning(value, ms = 420) { if (state !== 'start') return Promise.resolve(); for (const b of box.querySelectorAll('.mode')) b.setAttribute('aria-checked', String(b.dataset.value === value)); dark = true; const e = veil('dip'), said = box.querySelector('.title p'); if (ms && said) write(said, 'Loading'); return new Promise((yes) => { tween(ms, (k) => { e.style.opacity = k; }, { curve: ease.inOut, done: yes }); if (!ms) yes(); }); }
  const DO = { concede: () => hands.concede(), more: () => hands.more(), set: (v) => act.setting?.(v), sound: () => { act.sound?.(!sound()); heard(); }, music: () => { act.music?.(!music()); write(box.querySelector('[data-do="music"] small'), music() ? 'On' : 'Off'); } }, heard = () => { box.dataset.sound = sound() ? 'on' : 'off'; box.querySelector('[data-do="sound"]')?.setAttribute('aria-pressed', String(sound())); };
  box.addEventListener('click', (event) => { const b = event.target.closest('[data-do]'); if (!b || root.hasAttribute('data-guarded')) return; const { do: job, value } = b.dataset; (DO[job] || act[job])?.(value); });
  box.addEventListener('keydown', (event) => { const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.code], one = step && event.target.closest('[role="radio"]'); if (!one) return; const all = [...one.parentElement.querySelectorAll('[role="radio"]')], next = all[(all.indexOf(one) + step + all.length) % all.length]; event.preventDefault(); event.stopPropagation(); next.focus(); next.click(); });
  function redraw() { if (!state) return; const kept = said, at = document.activeElement, mine = box.contains(at) && (at.dataset.value || at.dataset.do || at.className); still = true; (DRAW[state] || clear)(what || {}, ''); if (kept && play) flash(kept.text, { tone: kept.tone, seconds: kept.left }); still = false; if (mine) ([...box.querySelectorAll('button, [role="slider"]')].find((e) => [e.dataset.value, e.dataset.do, e.className].includes(mine)) || { focus: rest }).focus({ preventScroll: true }); }
  function layout() {
    const type = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1, was = `${size}|${u}|${W}|${H}`, style = getComputedStyle(root), inset = (k) => parseFloat(style.getPropertyValue(`--safe-${k}`)) || 0; W = box.clientWidth || innerWidth; H = box.clientHeight || innerHeight; safe = { top: inset('t'), right: inset('r'), bottom: inset('b'), left: inset('l') }; size = H < 520 && W > H ? 'wide' : W < 700 && H > W ? 'tall' : 'desk';
    const base = size === 'desk' ? clamp(Math.min(W / 1440, H / 900), 0.8, 1.6) : size === 'tall' ? clamp(W / 390, 0.82, 1.35) : clamp(H / 390, 0.82, 1.3), most = size === 'desk' ? Math.min(W / 940, H / 700) : size === 'tall' ? Math.min(W / 375, H / 620) : Math.min(W / 690, H / 350); u = Math.min(base * type, Math.max(most, 0.78)); // (the reader's own type size, as far as the screen has room for it)
    box.dataset.size = size; box.style.setProperty('--mid', `${W / 2 - safe.left}px`); box.style.setProperty('--u', `${u.toFixed(4)}px`); box.style.setProperty('--svg', `${(Math.max(desk() ? 14 : 13, (desk() ? 15 : 13) * u) / u).toFixed(2)}px`); box.toggleAttribute('data-narrow', desk() && W / u < 1150); box.toggleAttribute('data-tight', desk() && W / u < 1430); if (was !== `${size}|${u}|${W}|${H}`) redraw();
  }
  const watch = new ResizeObserver(layout); layout(); watch.observe(box);

  return {
    screen, tick, flash, sound: heard, size: layout, // (size: for a page that changes the insets or the type by hand)
    press(name = state) { if (root.hasAttribute('data-guarded')) return true; const job = name === 'paused' ? 'resume' : name === 'failed' ? 'retry' : ['start', 'attract', 'done'].includes(name) ? 'start' : ''; if (!job) return false; act[job]?.(); return true; },
    // where the table may stand. While one aims on a computer the whole picture is the table's: the camera stands behind the launcher, and what the corners cover is cloth
    free(name = state) {
      const low = view?.low || 'aim', other = ['running', 'countdown', 'paused'].includes(name) ? own()?.free : null, edge = (v, inset) => (v ? v * u + inset : 0), at = (l, t, r, b) => { const x = edge(l, safe.left), y = edge(t, safe.top); return { x: Math.round(x), y: Math.round(y), width: Math.round(W - x - edge(r, safe.right)), height: Math.round(H - y - edge(b, safe.bottom)) }; };
      { const one = other?.(low, at, size); if (one) return one; }
      if (name === 'attract') return size === 'desk' ? at(Math.min(480, 0.36 * W / u), 90, 30, 30) : size === 'tall' ? at(0, 290, 0, 120) : at(0.4 * W / u, 56, 20, 20); // (what the machine shows stands beside the name)
      if (name !== 'running' && name !== 'countdown' && name !== 'paused') return at(0, 0, 0, 0); if (size === 'desk') return low === 'none' ? at(0, 110, 0, 10) : low === 'watch' ? at(0, 110, Math.min(300, 0.24 * W / u), 60) : at(0, 110, 0, 120); if (size === 'tall') return low === 'none' ? at(0, 176, 0, 24) : low === 'place' ? at(0, 176, 0, 130) : at(0, 176, 0, 276); return low === 'none' ? at(20, 64, 20, 10) : low === 'place' ? at(Math.min(390, 0.46 * W / u), 56, 20, 10) : low === 'watch' ? at(170, 104, 200, 0) : at(Math.min(338, 0.4 * W / u), 0, Math.min(180, 0.22 * W / u), 0); // (beside the balls upper left, and the launcher beside the fine aim)
    },
    parts: { games, turning, blink, kit: { el, sv, key, doing, col, part, put, tween, shift, write, figures, hands, calm, rest, get size() { return size; }, get u() { return u; }, get still() { return still; } }, hands, tell, show(next) { view = next; if (play) paint(next); }, roll(pixels) { play?.roll(pixels); }, get view() { return view; }, corner() { const e = play && inn.querySelector('.tl'); return e && !tall() ? { right: e.offsetLeft + e.offsetWidth, bottom: e.offsetTop + e.offsetHeight } : null; },
      // where the horizon lies while one aims, and from where on down the table may begin (pixels): under the sight
      frame() { const low = safe.top + (desk() ? 204 : tall() ? 124 : 108) * u; return { horizon: Math.max(desk() ? 0.84 * low : 0, H * (desk() ? 0.17 : tall() ? 0.26 : 0.2)), top: low + 10 }; } }, // (corner: how far the names and the balls reach from the upper left, in pixels)
    dispose() { dead = true; watch.disconnect(); clear(); for (const undo of off.splice(0)) undo(); box.remove(); },
  };
}
