// The game's balls beside what was measured, and beside a second reckoning. The reckoning below is written from the papers alone (Newton and Euler for a solid sphere, Coulomb rubbing at each point it touches), not from
// play/20270203/pool-physics.js, so that a slip in one of the two shows as a difference.
//   node tools/play-tests/pool-measured.mjs          prints the tables; pool-measured.test.mjs keeps the limits
// [A] Mathavan, Jackson, Parkin, Am. J. Phys. 77 (2009) 788: MEASURED on a snooker table with a high-speed camera: drag of a rolling and of a sliding ball, 31 rolling balls square into the cushion, one of them followed to its rolling
// [B] the same, Proc. IMechE C 224 (2010) 1863: a RECKONING of the cushion, fitted to the balls of [A] under 1.5 m/s (0.98, 0.14). Nothing slanting and nothing with side was measured there; its figures 8 to 10 are the reckoning's
// [C] the same, Sports Engineering 17 (2014): MEASURED: how fast and which way both balls go after five rolling cut shots; from full hits a bounce of 0.89 and a rubbing of 0.05
// [D] Alciatore, TP A.14 (after Marlow 1995): rubbing between balls 0.00995 + 0.108 exp(-1.088 v)
import { pathToFileURL } from 'node:url';
import { line, makePhysics, POOL } from '../../play/20270203/pool-physics.js';
import { SNOOKER } from '../../play/20270203/snooker-table-data.js';

export const G = 9.81, RAD = Math.PI / 180;
export const PAPER = Object.freeze({ R: 0.02625, M: 0.1406, slide: 0.212, roll: 0.0128, sin: 0.4, e: 0.98, rub: 0.14 }); // sin: how far over the ball's middle the cushion touches, in radii [B]
export const MEASURED = Object.freeze({
  square: (v) => -0.0877 * v * v + 1.1306 * v - 0.0953, scatter: 0.08, // [A] fig. 9, 0.28 to 3.5 m/s; the points lie within about 0.08 m/s of the curve
  followed: Object.freeze({ in: 0.665, out: 0.595, rolling: 0.41 }), // [A] fig. 8, read off the figure to 0.02 m/s: just before, just after, and when it rolls again
  roll: Object.freeze([0.0127, 0.0129]), slide: Object.freeze([0.178, 0.245]), // [A]
  cuts: Object.freeze([[1.539, 33.83, 0.816, 0.836, 35.96, 33.83], [1.032, 26.36, 0.520, 0.629, 33.20, 26.36], [1.364, 40.52, 0.925, 0.700, 30.50, 40.51], [1.731, 46.50, 1.275, 0.787, 27.97, 46.50], [0.942, 18.05, 0.365, 0.581, 29.86, 18.05]]), // [C] tables 1 and 2: speed in, cut; when both roll again: speed of the cue ball and of the other, angle of the cue ball and of the other
});

/* ---------- the second reckoning ---------- */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], FINE = 2e-4; // m/s: slower than this the rubbing fades evenly to nothing (it sticks)
const against = (u, mu) => { const s = Math.hypot(...u); return u.map((c) => (s ? -mu * c / Math.max(s, FINE) : 0)); };
// A ball (v, w) into a cushion that lies towards +y. The push P at the cushion is the clock; the bed answers with what keeps the ball from sinking into it.
export function cushion({ v, w }, { R, slide, sin, e, rub }, parts = 40000) {
  const n = [0, -Math.sqrt(1 - sin * sin), -sin], at = [0, -n[1] * R, sin * R], foot = [0, 0, -R], k = 2.5 / (R * R); v = v.slice(); w = w.slice(); const h = -dot(v, n) / parts; let took = 0, owed = null; // (all pushes for a ball of 1 kg)
  for (let i = 0; i < 20 * parts; i++) {
    const vn = dot(v, n); if (owed === null && vn >= 0) owed = e * e * took; if (owed !== null && owed <= 0) break;
    let u = add(v, cross(w, at)); u = add(u, n, -dot(u, n)); const f = against(u, rub), push = [h * (n[0] + f[0]), h * (n[1] + f[1]), h * (n[2] + f[2])], bed = Math.max(0, -push[2]), g = add(v, cross(w, foot)), s = against([g[0], g[1], 0], slide), under = [bed * s[0], bed * s[1], bed];
    v = add(add(v, push), under); w = add(add(w, cross(at, push), k), cross(foot, under), k); const work = h * (vn + dot(v, n)) / 2; if (owed === null) took -= work; else owed -= work;
  }
  return { v, w };
}
// Two alike balls: the first one (v, w) comes, the other lies still at n (level) from it.
export function clash({ v, w }, n, { R, e, rub }) {
  const close = dot(v, n), J = (1 + e) / 2 * close, at = n.map((c) => c * R), slip0 = add(add(v, cross(w, at)), n, -close), s = Math.hypot(...slip0), T = Math.min((typeof rub === 'function' ? rub(s) : rub) * J, s / 7), d = slip0.map((c) => (s ? c / s : 0)), k = 2.5 / (R * R), p = [0, 1, 2].map((i) => J * n[i] + T * d[i]); // (the rubbing never more than stops the slip: a seventh)
  return [{ v: add(v, p, -1), w: add(w, cross(at, p), -k) }, { v: p, w: cross(at.map((c) => -c), p).map((c) => c * k) }];
}
// The slide on the cloth: it lasts until the lowest point rests, and the ball keeps five parts of its way and two of its roll.
export function slide({ v, w }, { R, slide: mu }) { const u = [v[0] - R * w[1], v[1] + R * w[0]], s = Math.hypot(...u), t = 2 * s / (7 * mu * G), end = [v[0] - 2 / 7 * u[0], v[1] - 2 / 7 * u[1], 0]; return { t, way: Math.hypot((v[0] + end[0]) / 2 * t, (v[1] + end[1]) / 2 * t), v: end, slip: s }; }
export const rolls = (speed, { roll }) => ({ way: speed * speed / (2 * roll * G), t: speed / (roll * G) });
// speed v at `angle` to the cushion (90: square), spin as shares of the natural roll: top 1 = it rolls, 0 = stunned; side > 0: running side (with the way along the cushion)
export const coming = (v, angle, top, side, R) => { const a = angle * RAD, x = v * Math.cos(a), y = v * Math.sin(a); return { v: [x, y, 0], w: [-top * y / R, top * x / R, side * v / R] }; };
const seen = (v) => ({ speed: Math.hypot(v[0], v[1]), angle: Math.atan2(-v[1], v[0]) / RAD });
export function reckon(v, angle, top, side, set) { const after = cushion(coming(v, angle, top, side, set.R), set), s = slide(after, set), end = seen(s.v); return { out: seen(after.v), end, slid: s.way, time: s.t, way: s.way + rolls(end.speed, set).way }; }

/* ---------- the same, played by the game ---------- */
const lone = new Map(); // the game's own functions on a bed without end, with one cushion
function onBed(game) { if (!lone.has(game)) lone.set(game, makePhysics({ BALL: game.BALL, CLOTH: game.CLOTH, CUSHION: game.CUSHION, CUE: game.CUE, POCKETS: [], TIPS: [], TABLE: { ...game.TABLE, halfLength: 400, halfWidth: 100 }, CUSHIONS: [line('nose', [-400, 100], [400, 100], [0, 0], game.CUSHION)] })); return lone.get(game); }
export function play(game, v, angle, top, side) {
  const g = onBed(game), R = game.BALL.radius, c = coming(v, angle, top, side, R), b = g.ball(1, 0, 0), gone = game.CUSHION.height - R; [b.vx, b.vy] = c.v; [b.wx, b.wy, b.wz] = c.w; b.mode = 3; b.y = 100 - Math.sqrt(R * R - gone * gone) - 1e-7;
  const log = []; g.advance([b], 1e-6, log, false); if (log[0]?.type !== 'cushion') throw new Error('it did not touch'); const out = seen([b.vx, b.vy]), at = [b.x, b.y]; let slid = 0, t = 0; while (b.mode === 3 || b.mode === 4) { g.advance([b], 1e-3, null, false); t += 1e-3; }
  slid = Math.hypot(b.x - at[0], b.y - at[1]); const end = seen([b.vx, b.vy]), mid = [b.x, b.y]; while (b.mode === 2) g.advance([b], 0.05, null, false); return { out, end, slid, time: t, way: slid + Math.hypot(b.x - mid[0], b.y - mid[1]) };
}
export function cutPlay(game, v, cut, top = 1) { // a rolling cue ball (top 0: stunned), and what both do when they roll again
  const g = onBed(game), R = game.BALL.radius, a = cut * RAD, o = g.ball(1, 0, 0), c = g.ball(0, -2 * R * Math.cos(a) - 1e-7, 2 * R * Math.sin(a)); c.vx = v; c.wy = top * v / R; c.mode = 3; const log = []; g.advance([c, o], 1e-6, log, false); if (log[0]?.type !== 'ball') throw new Error('it did not touch');
  const line0 = Math.atan2(-c.y, -c.x); const just = Math.atan2(o.vy, o.vx), pair = [c, o]; while (pair.some((b) => b.mode === 3 || b.mode === 4)) g.advance(pair, 1e-4, null, false); return { cue: Math.hypot(c.vx, c.vy), other: Math.hypot(o.vx, o.vy), cueAngle: Math.abs(Math.atan2(c.vy, c.vx) / RAD), otherAngle: Math.abs(Math.atan2(o.vy, o.vx) / RAD), thrown: Math.abs(just - line0) / RAD };
}
export const alciatore = (s) => 0.00995 + 0.108 * Math.exp(-1.088 * s);
export function cutReckon(v, cut, set, top = 1) { const a = cut * RAD, n = [Math.cos(a), -Math.sin(a), 0], [c, o] = clash({ v: [v, 0, 0], w: [0, top * v / set.R, 0] }, n, set), cs = slide(c, set).v, os = slide(o, set).v; return { cue: Math.hypot(...cs), other: Math.hypot(...os), cueAngle: Math.abs(Math.atan2(cs[1], cs[0]) / RAD), otherAngle: Math.abs(Math.atan2(os[1], os[0]) / RAD), thrown: Math.abs(Math.atan2(o.v[1], o.v[0]) + a) / RAD }; }

// Round a table without pockets: where a rolling ball touches the cushions. The game, and the reckoning in small steps.
export const WAYS = Object.freeze({ snooker: [[-1.05, 0.2, 40, 2.5], [-1.05, -0.3, 62, 3], [1.2, 0.3, 205, 3]], pool: [[-0.635, 0.2, 35, 2.5], [-0.635, -0.3, 62, 3], [0.9, 0.2, 205, 3]] });
export function wayPlay(game, x, y, deg, v) {
  const { halfLength: X, halfWidth: Y } = game.TABLE, walls = [[[-X, Y], [X, Y]], [[-X, -Y], [X, -Y]], [[-X, -Y], [-X, Y]], [[X, -Y], [X, Y]]].map(([a, b]) => line('nose', a, b, [0, 0], game.CUSHION)), g = makePhysics({ ...game, POCKETS: [], TIPS: [], CUSHIONS: walls }), R = game.BALL.radius, b = g.ball(1, x, y), a = deg * RAD; b.vx = v * Math.cos(a); b.vy = v * Math.sin(a); b.wx = -b.vy / R; b.wy = b.vx / R; b.mode = 2;
  const hits = []; let way = 0; for (let t = 0; t < 60 && b.mode >= 2; t += 0.002) { const log = [], p = [b.x, b.y]; g.advance([b], 0.002, log, false); way += Math.hypot(b.x - p[0], b.y - p[1]); if (log.length && hits.length < 3) hits.push([b.x, b.y]); } return { hits, way };
}
export function wayReckon(x, y, deg, v, set, { halfLength: X, halfWidth: Y }) {
  const { R } = set, gap = Math.sqrt(1 - set.sin ** 2) * R, a = deg * RAD, h = 2e-4, hits = []; let b = { v: [v * Math.cos(a), v * Math.sin(a), 0], w: [-v * Math.sin(a) / R, v * Math.cos(a) / R, 0] }, way = 0;
  for (let i = 0; i < 60 / h; i++) {
    const u = [b.v[0] - R * b.w[1], b.v[1] + R * b.w[0]], s = Math.hypot(...u), fast = Math.hypot(b.v[0], b.v[1]); if (fast < 0.002 && s < 0.01) break; let ax, ay;
    if (s > 3.5 * set.slide * G * h) { ax = -set.slide * G * u[0] / s; ay = -set.slide * G * u[1] / s; b.w[0] += 2.5 * ay * h / R; b.w[1] -= 2.5 * ax * h / R; } else { b.v[0] -= 2 / 7 * u[0]; b.v[1] -= 2 / 7 * u[1]; ax = -set.roll * G * b.v[0] / fast; ay = -set.roll * G * b.v[1] / fast; b.w[0] = -(b.v[1] + ay * h) / R; b.w[1] = (b.v[0] + ax * h) / R; }
    b.v[0] += ax * h; b.v[1] += ay * h; x += b.v[0] * h; y += b.v[1] * h; way += Math.hypot(b.v[0], b.v[1]) * h; b.w[2] = Math.sign(b.w[2]) * Math.max(0, Math.abs(b.w[2]) - 10 * h);
    for (const [out, vn, turn] of [[y - (Y - gap), b.v[1], 0], [-y - (Y - gap), -b.v[1], 180], [x - (X - gap), b.v[0], 90], [-x - (X - gap), -b.v[0], -90]]) if (out > 0 && vn > 0) { // (turned so that the cushion lies towards +y, and back)
      const spin = (p, d) => { const c = Math.cos(d * RAD), q = Math.sin(d * RAD); return [p[0] * c - p[1] * q, p[0] * q + p[1] * c, p[2]]; }; const r = cushion({ v: spin(b.v, turn), w: spin(b.w, turn) }, set, 4000); b = { v: spin(r.v, -turn), w: spin(r.w, -turn) }; b.v[2] = 0; if (hits.length < 3) hits.push([x, y]); }
  }
  return { hits, way };
}
const DIAMOND = 12.5 * 0.0254; // pool: straight at the long side with side, and back to the other one: how many diamonds beside
export function kick(side, power) { const b = POOL.ball(0, -0.6, -POOL.TABLE.halfWidth + 0.05); POOL.strike(b, Math.PI / 2, side, 0, power); const turn = Math.atan2(b.vy, b.vx) - Math.PI / 2, c = Math.cos(-turn), s = Math.sin(-turn); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; let n = 0; for (let t = 0; t < 20 && b.mode >= 2; t += 0.002) { const log = []; POOL.advance([b], 0.002, log, false); if (log.length && ++n === 2) return Math.abs(b.x + 0.6) / DIAMOND; } return NaN; } // (aimed so that the squirt is made up for)
export function five(n) { // from the corner through the diamond n before the far end of the other long side; [soft, harder]: where it comes to the first long side
  const { halfLength: X, halfWidth: Y } = POOL.TABLE, RAIL = 0.094; return [0.55, 0.7].map((power) => { const b = POOL.ball(0, -X + 0.16, -Y + 0.08), aim = Math.atan2(Y + RAIL - b.y, X - n * DIAMOND - b.x); POOL.strike(b, aim, -0.3, 0, power); const turn = Math.atan2(b.vy, b.vx) - aim, c = Math.cos(-turn), s = Math.sin(-turn); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; let hits = 0; for (let t = 0; t < 20 && b.mode >= 2 && b.mode < 5; t += 0.002) { const log = []; POOL.advance([b], 0.002, log, false); hits += log.filter((e) => e.type === 'cushion').length; if (hits >= 3) return (X - b.x) / DIAMOND; } return NaN; });
}
// the reckoning with a game's own constants, to tell a slip in the sums from another choice of numbers
export const asSet = (game) => ({ R: game.BALL.radius, slide: game.CLOTH.slide, roll: game.CLOTH.roll, sin: (game.CUSHION.height - game.BALL.radius) / game.BALL.radius, e: game.CUSHION.bounce, rub: game.CUSHION.rub });
export const bounceAt = ({ CUSHION: c }, close) => c.bounce - c.fade * close ** 3 / (close ** 3 + c.firm ** 3);
export const GAMES = Object.freeze({ snooker: SNOOKER, pool: POOL });

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const f = (x, n = 2, w = 6) => x.toFixed(n).padStart(w), say = (...x) => console.log(...x);
  say('The second reckoning against the figures of [B], 1 m/s (figure / reckoned)'); for (const [what, angle, top, side, speed, turn] of [['rolling, square', 90, 1, 0, 0.912, 90], ['rolling, 45', 45, 1, 0, 0.848, 53], ['stunned, square', 90, 0, 0, 0.838, 90], ['stunned, 45', 45, 0, 0, 0.757, 56], ['too much top, square', 90, 2, 0, 1.004, 90], ['running side, square', 90, 1, 1, 0.968, 76], ['running side, 45', 45, 1, 1, 0.94, 43], ['check side, square', 90, 1, -1, 0.968, 104]]) { const r = reckon(1, angle, top, side, PAPER); say(`  ${what.padEnd(22)} ${f(speed, 3)} ${f(r.out.speed, 3)} m/s   ${f(turn, 0, 4)} ${f(r.out.angle, 1)} deg`); }
  say('\nMeasured: rolling, square, snooker [A]: in, out measured / game / [B]; rolling again game / [B]'); for (const v of [0.5, 1, 1.5, 2, 2.5, 3, 3.5]) { const g = play(SNOOKER, v, 90, 1, 0), r = reckon(v, 90, 1, 0, PAPER); say(`  ${f(v)}  ${f(MEASURED.square(v))} ${f(g.out.speed)} ${f(r.out.speed)}   ${f(g.end.speed)} ${f(r.end.speed)}`); }
  { const m = MEASURED.followed, g = play(SNOOKER, m.in, 90, 1, 0), r = reckon(m.in, 90, 1, 0, PAPER); say(`  the one that was followed: ${m.in} in, out ${m.out} / ${f(g.out.speed)} / ${f(r.out.speed)}, rolling again ${m.rolling} / ${f(g.end.speed)} / ${f(r.end.speed)}, after ${f(g.time)} s`); }
  say('\nMeasured: five rolling cuts, snooker [C]: speeds and angles when both roll again, measured / game / reckoned with 0.89 and 0.05'); for (const [v, cut, ...m] of MEASURED.cuts) { const g = cutPlay(SNOOKER, v, cut), r = cutReckon(v, cut, { ...PAPER, e: 0.89, rub: 0.05 }), row = (o) => [o.cue, o.other, o.cueAngle, o.otherAngle]; say(`  ${f(v, 3)} at ${f(cut, 1)}:  cue ball ${[m[0], row(g)[0], row(r)[0]].map((x) => f(x, 3)).join('')}  other ${[m[1], row(g)[1], row(r)[1]].map((x) => f(x, 3)).join('')}  angle ${[m[2], row(g)[2], row(r)[2]].map((x) => f(x, 1)).join('')}  ${[m[3], row(g)[3], row(r)[3]].map((x) => f(x, 1)).join('')}`); }
  for (const [name, game] of Object.entries(GAMES)) {
    const own = asSet(game); let worst = [0, 0], twin = [0, 0], n = 0; say(`\n${name}: game / reckoned from the papers (${name === 'pool' ? 'for a pool ball' : 'a snooker ball'}): speed and angle just after, when it rolls again; way to rest`);
    for (const [what, top] of [['rolling', 1], ['sliding', 0.5], ['stunned', 0]]) for (const angle of [90, 60, 45, 30]) for (const side of [0, 1, -1]) for (const v of [0.5, 1.5, 3]) {
      const g = play(game, v, angle, top, side), set = { ...PAPER, R: own.R, sin: own.sin, slide: own.slide, roll: own.roll }, r = reckon(v, angle, top, side, set), same = reckon(v, angle, top, side, { ...own, e: bounceAt(game, v * Math.sin(angle * RAD) * Math.sqrt(1 - own.sin ** 2)) }); n++;
      worst = [Math.max(worst[0], Math.abs(g.out.speed / r.out.speed - 1)), Math.max(worst[1], Math.abs(g.out.angle - r.out.angle))]; twin = [Math.max(twin[0], Math.abs(g.out.speed / same.out.speed - 1)), Math.max(twin[1], Math.abs(g.out.angle - same.out.angle))];
      if (process.argv.includes('all') || (v === 1.5 && (side === 0 || top === 1))) say(`  ${what} ${side > 0 ? 'running side' : side < 0 ? 'check side  ' : '            '} ${angle} deg ${v} m/s: ${f(g.out.speed)} ${f(r.out.speed)}  ${f(g.out.angle, 1)} ${f(r.out.angle, 1)}   ${f(g.end.speed)} ${f(r.end.speed)}  ${f(g.end.angle, 1)} ${f(r.end.angle, 1)}   ${f(g.way)} ${f(r.way)} m`);
    }
    say(`  ${n} cases: game against the papers at most ${f(100 * worst[0], 1)} % of speed and ${f(worst[1], 1)} deg; against the same sums with the game's own numbers ${f(100 * twin[0], 1)} % and ${f(twin[1], 1)} deg`);
    for (const top of [1, 0]) say(`  throw of a half-ball contact, ${top ? 'rolling' : 'stunned'}, at 0.5, 1.5, 3 m/s, game / reckoned [D]${name === 'snooker' ? ' / with 0.05 [C]' : ''}:`, [0.5, 1.5, 3].map((v) => `${f(cutPlay(game, v, 30, top).thrown, 1)}/${f(cutReckon(v, 30, { ...own, e: 0.95, rub: alciatore }, top).thrown, 1)}${name === 'snooker' ? `/${f(cutReckon(v, 30, { ...own, e: 0.89, rub: 0.05 }, top).thrown, 1)}` : ''}`).join(' '));
    say('  a sliding ball rolls after (m), game / 12 v2 / 49 mu g:', [0.5, 1.5, 3].map((v) => { const g = onBed(game), b = g.ball(1, 0, 0); b.vx = v; b.mode = 3; while (b.mode === 3) g.advance([b], 1e-4, null, false); return `${f(b.x, 3)}/${f(12 * v * v / (49 * own.slide * G), 3)}`; }).join(' '));
    say('  round the table, rolling: where it touches the cushions, game / reckoned from the papers (m), and how far it comes in all');
    for (const [x, y, deg, v] of WAYS[name]) { const g = wayPlay(game, x, y, deg, v), r = wayReckon(x, y, deg, v, { ...PAPER, R: own.R, sin: own.sin, slide: own.slide, roll: own.roll }, game.TABLE); say(`    from ${x}, ${y} at ${deg} deg, ${v} m/s: ${g.hits.map((h, i) => `(${f(h[0], 2, 5)},${f(h[1], 2, 5)})/${r.hits[i] ? `(${f(r.hits[i][0], 2, 5)},${f(r.hits[i][1], 2, 5)})` : 'not reached'}`).join('  ')}   ${f(g.way)} / ${f(r.way)} m`); }
  }
  say('\nPool, rules of practice (not measured): straight across a 9 ft table and back with side, by how many diamonds it comes back beside (a third, two thirds, all of the side: 1, 2, 3)'); for (const power of [0.45, 0.55, 0.65]) say(`  power ${power}: ${[1 / 6, 1 / 3, 1 / 2].map((side) => f(kick(side, power), 1)).join(' ')}`);
  say('  three cushions out of the corner with running side, first cushion 3 diamonds before its end: comes to the long side at 2 ("corner 5"), soft to harder:', [3].map((n) => five(n).map((v) => f(v, 1)).join(' to ')).join('; '));
}
