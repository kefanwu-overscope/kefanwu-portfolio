// Pool Sniper, the snooker place: its light, its table, its seats, and what must never stand in it. Run: node --test tools/play-tests/snooker-place.test.mjs
import '../studio-play-20270119/three-in-node.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as shape from '../../play/20270203/snooker-table-data.js';
const HERE = new URL('../../', import.meta.url), at = (name) => new URL(name, HERE);
const { LAMP, hidden, lampOver, shareOf, lampCorners } = await import(at('play/20270203/snooker-light.js')), { BUILD, COLORS, noseLine } = await import(at('play/20270203/snooker-table.js')), { TINTS, tintOf } = await import(at('play/20270203/snooker-balls.js')), arena = await import(at('play/20270203/snooker-arena.js'));
const R = shape.BALL.radius, near = (a, b, most, text) => assert.ok(Math.abs(a - b) <= most, `${text ?? ''} ${a} is not ${b} within ${most}`);

// the lamp cut into small pieces: what one point of a surface sees of it, all of it and what no ball hides
function truth(p, balls, n = [0, 1, 0], N = 90) {
  let all = 0, seen = 0; const M = Math.round(N * LAMP.b / LAMP.a), dA = 4 * LAMP.a * LAMP.b / N / M;
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    const d = [-LAMP.a + (i + 0.5) * 2 * LAMP.a / N - p[0], LAMP.y - p[1], -LAMP.b + (k + 0.5) * 2 * LAMP.b / M - p[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(l2), w = Math.max(0, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l) * d[1] / l / l2 * dA / Math.PI; all += w;
    if (!balls.some((c) => { const e = [c[0] - p[0], c[1] - p[1], c[2] - p[2]], t = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / l; return t > 0 && e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - t * t < R * R; })) seen += w;
  }
  return { all, seen };
}
test('the lamp lights the cloth as a rectangle of its size does', () => {
  for (const p of [[0, 0, 0], [1.7, 0, 0.8], [-1.2, 0, -0.5]]) { near(lampOver(...p), truth(p, []).all, 0.004, `over ${p}`); near(shareOf(lampCorners(), p, [0, 1, 0]), truth(p, []).all, 0.012, `share ${p}`); } // (the second way takes any face, and is a little coarser for it)
  for (const p of [[1.7, 0, 0.8], [-1.7, 0, -0.8]]) assert.ok(lampOver(...p) / lampOver(0, 0, 0) > 0.55 && lampOver(...p) < lampOver(0, 0, 0), 'the corners are darker than the middle, but not dark');
});
test('the balls\' shadows are those of that lamp: dark under the ball, gone two widths away', () => {
  let sum = 0, many = 0, worst = 0;
  for (const [cx, cz] of [[0, 0], [1.4, 0.5], [-1.7, 0.8]]) for (const a of [0, 1.1, 2.4, 4]) for (const s of [0.3, 0.9, 1.4, 2.5, 4]) { const p = [cx + Math.cos(a) * s * R, 0, cz + Math.sin(a) * s * R], t = truth(p, [[cx, R, cz]]), e = Math.abs(1 - hidden(p, [cx, R, cz], R) - t.seen / t.all); sum += e; many++; worst = Math.max(worst, e); }
  assert.ok(sum / many < 0.02, `on average ${sum / many}`); assert.ok(worst < 0.06, `at worst ${worst}`);
});
test('the cushions follow the rules\' own table: nose lines, round jaws, their height', () => {
  const noses = shape.CUSHIONS.filter((c) => c.kind === 'nose'); assert.equal(noses.length, 6); near(BUILD.cushion, 0.0508, 1e-4);
  for (const n of noses) { const line = noseLine(n, shape); assert.ok(line.length > 12); for (const [x, y] of line) { const in_ = Math.max(Math.abs(x) - shape.TABLE.halfLength, Math.abs(y) - shape.TABLE.halfWidth); assert.ok(in_ > -1e-4, `a cushion stands ${(-in_ * 1000).toFixed(1)} mm inside the cloth`); assert.ok(in_ < BUILD.cushion + 0.004); } }
  assert.ok(BUILD.top > shape.TABLE.nose, 'the wood stands higher than the noses');
});
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
test('every ball has its colour, all apart from each other', () => {
  const seen = Array.from({ length: 22 }, (unused, id) => rgb(tintOf(id))); for (let id = 2; id < 16; id++) assert.deepEqual(seen[id], seen[1]);
  const one = [0, 1, 16, 17, 18, 19, 20, 21]; for (const a of one) for (const b of one) if (a < b) assert.ok(Math.hypot(...[0, 1, 2].map((i) => seen[a][i] - seen[b][i])) > 0.25, `${a} and ${b} look alike`); assert.ok(Object.keys(TINTS).length >= 8);
});
test('the seats: a few hundred, steep rows on three sides, aisles free, none on the floor', () => {
  for (const [rows, least, most] of [[undefined, 380, 720], [8, 260, 560], [7, 200, 480]]) {
    const all = arena.seats(rows); assert.ok(all.length >= least && all.length <= most, `${all.length} seats`); const P = arena.PLAN;
    for (const s of all) { assert.ok(s.z * s.z > P.side ** 2 - 1e-6 || s.x > P.end - 1e-6 || Math.hypot(s.x - (P.end - P.corner), Math.abs(s.z) - (P.side - P.corner)) > P.corner, `a seat stands on the floor at ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`); near(Math.hypot(s.fx, s.fz), 1, 1e-6); assert.ok(s.fx * -s.x + s.fz * -s.z > 0, 'everybody looks to the table'); }
    const by = new Map(); for (const s of all) by.set(s.row, s.y); const heights = [...by].sort((a, b) => a[0] - b[0]).map(([, y]) => y); for (let i = 1; i < heights.length; i++) assert.ok(heights[i] - heights[i - 1] > 0.3, 'each row sees over the one in front');
    let close = 9; for (let i = 1; i < all.length; i++) if (all[i].row === all[i - 1].row) close = Math.min(close, Math.hypot(all[i].x - all[i - 1].x, all[i].z - all[i - 1].z)); assert.ok(close > 0.45, `two sit ${close} m apart`);
  }
});
test('light: the first row is seen, the last sinks into the dark, and nothing is quite black', () => {
  const all = arena.seats(), row = (k) => { const l = all.filter((s) => s.row === k).map((s) => arena.houseLight([s.x, s.y + 1.05, s.z], [s.fx * 0.93, 0.36, s.fz * 0.93]).reduce((a, b) => a + b) / 3); return l.reduce((a, b) => a + b) / l.length; }, first = row(0), last = row(9);
  assert.ok(first > 4 * last, `${first} against ${last}`); assert.ok(last > 0.008, `the last row gets ${last}`);
});
test('the score display asks for nothing but plain text, and holds what the longest frame needs', () => {
  const words = [], g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 20 }) : k === 'fillText' ? (s) => words.push(String(s)) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  arena.drawScore(g, { left: { name: 'You', points: 147, frames: 17 }, right: { name: 'Opponent', points: 8, frames: 16 }, frame: 35, of: 35, at: 'left', best: 147 }); for (const w of ['You', 'Opponent', '147', '8', '17', '16']) assert.ok(words.includes(w), `${w} is missing in ${words}`);
});
test('the four views stay inside the house, above the floor and off the seats', () => {
  const eye = (v) => { const far = Math.exp(v[3]), flat = Math.cos(v[5]) * far; return [v[0] - Math.cos(v[4]) * flat, v[1] + Math.sin(v[5]) * far, v[2] + Math.sin(v[4]) * flat]; }, floor = arena.rowAt(0).y - arena.PLAN.step0;
  for (const name of ['wide', 'between', 'opening', 'launcher']) for (const tall of [false, true]) for (let t = 0; t <= 30; t += 0.5) {
    const v = arena.VIEWS[name]({ tall, t, cue: [0.4, -0.3], aim: 0.6 }), p = eye(v); assert.equal(v.length, 9); assert.ok(v.every(Number.isFinite), `${name} ${t}`); assert.ok(p[1] > floor + 0.9 && p[1] < 5.5, `${name} ${t}: ${p[1]} high`); assert.ok(Math.abs(p[2]) < arena.PLAN.side + 4 && p[0] > arena.PLAN.set && p[0] < arena.PLAN.end + 5, `${name} ${t}: ${p}`);
    if (name !== 'wide') assert.ok(Math.abs(p[2]) < arena.PLAN.side && p[0] < arena.PLAN.end, `${name} ${t} stands in the seats: ${p}`);
  }
  const a = arena.VIEWS.opening({ t: 7.99 }), b = arena.VIEWS.opening({ t: 60 }); near(eye(a)[0], eye(b)[0], 0.01, 'the walk ends and stands still');
});

// what must never stand in these files
const FILES = ['play/20270203/snooker-light.js', 'play/20270203/snooker-table.js', 'play/20270203/snooker-balls.js', 'play/20270203/snooker-arena.js', 'play/20270203/snooker-hall-sound.js', 'tools/studio-play-20270119/snooker-bench.js', 'tools/studio-play-20270119/snooker-bench.html', 'tools/studio-play-20270119/snooker-people.py', 'tools/studio-play-20270119/snooker-people-pack.py'];
test('no name of a player, a hall, a sponsor or a broadcaster; no address from outside', () => {
  const never = new Set(['0611e5b49dde', '22b689ab7c6a', '269e27c9292e', '2bc5ec0ae141', '340d6bb972c2', '3a37cfb7b8a3', '4cbde75222a1', '545f5aaa374f', '5c97b89159ff', '647308d90300', '77e6f78af45f', '7b7ee40c1d80', 'a60a52382d70', 'ab8f43da5c51', 'c17b3eb1958e', 'c39b1c7a7d02', 'c58dd0a37600', 'c67b5d1b573c', 'e5c7c23397fb', 'fba6fcd681dc']), sum = (w) => createHash('sha256').update(w).digest('hex').slice(0, 12); // checksums, so that the names do not stand here either
  for (const name of FILES) { const text = fs.readFileSync(at(name), 'utf8').toLowerCase(), words = text.match(/[a-z]+/g); words.forEach((w, i) => { for (const said of [w, `${w} ${words[i + 1]}`]) assert.ok(!never.has(sum(said)), `"${said}" stands in ${name}`); }); assert.ok(!/https?:\/\/(?!127\.0\.0\.1|x')/.test(text), `an address in ${name}`); }
});
test('no violet: neither in a colour of the table, the balls or the display', () => {
  const violet = ([r, g, b]) => { const m = Math.max(r, g, b), n = Math.min(r, g, b); if (m < 0.02 || (m - n) / m < 0.25) return false; const h = (m === r ? ((g - b) / (m - n) + 6) % 6 : m === g ? (b - r) / (m - n) + 2 : (r - g) / (m - n) + 4) * 60; return h > 250 && h < 335; }, srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (const [name, c] of Object.entries(COLORS)) assert.ok(!violet(c.map(srgb)), `${name} is violet`); for (const [name, hex] of Object.entries(TINTS)) assert.ok(name === 'pink' || !violet(rgb(hex)), `${name} is violet`);
  for (const file of FILES.slice(0, 5)) for (const [, hex] of fs.readFileSync(at(file), 'utf8').matchAll(/#([0-9a-f]{6})\b/gi)) assert.ok(!violet([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)), `#${hex} in ${file}`);
});
test('what has to be downloaded: one picture of the audience, at most 260 KB, 120 KB on a phone', () => {
  const size = (n) => fs.statSync(at(`assets/play/20270131/snooker/${n}`)).size; assert.ok(size('people-2048.webp') < 260e3, `${size('people-2048.webp')}`); assert.ok(size('people-1024.webp') < 120e3, `${size('people-1024.webp')}`);
});
