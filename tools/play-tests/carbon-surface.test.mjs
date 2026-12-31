// Beat the Cure: the surface the visitor works on, from the file the game loads, and the texts of the site's carbon finish which the cloth's shader builds on.
//   node --test tools/play-tests/carbon-surface.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CELLS, GRID, SETS_AT } from '../../play/20270203/carbon-core.js';
import { LIES, makeSurface, SHEET } from '../../play/20270203/carbon-surface.js';
import { readBufferView } from '../../studio-motion-runtime.js?v=page-integrated-20260930';

const root = new URL('../../', import.meta.url), text = (path) => readFileSync(new URL(path, root), 'utf8'), folder = 'assets/play/20270119/carbonSeat/';
const about = JSON.parse(text(`${folder}seat.json`)), bytes = gunzipSync(readFileSync(new URL(folder + about.file.split('/').pop(), root))), raw = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const surface = makeSurface({ ...about.net, net: readBufferView(raw, about.net.points) });
const cells = []; for (let j = 0; j < GRID.rows; j += 3) for (let i = 0; i < GRID.columns; i += 3) if (CELLS.scored[CELLS.of[j * GRID.columns + i]]) cells.push([GRID.x0 + (i + 0.5) * GRID.cell, GRID.v0 + (j + 0.5) * GRID.cell]);
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, minus = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0), median = (a) => a.sort((x, y) => x - y)[a.length >> 1];

test('the surface is a seat on a table: its size, its back up, above the steel', () => {
  const { at, count } = surface.grid; assert.equal(count, surface.grid.wide * surface.grid.tall); assert.ok(at.every(Number.isFinite));
  const seat = cells.map(([u, v]) => surface.look(u, v, [0, 0, 0])), span = [0, 1, 2].map((c) => [Math.min(...seat.map((p) => p[c])), Math.max(...seat.map((p) => p[c]))]);
  assert.ok(span[0][1] - span[0][0] > 0.35 && span[0][1] - span[0][0] < 0.62, `width ${span[0]}`); assert.ok(span[2][1] - span[2][0] > 0.5 && span[2][1] - span[2][0] < 0.9, `length ${span[2]}`); assert.ok(span[1][0] > -0.26 && span[1][1] < 0.3, `height ${span[1]}`);
  const out = [0, 0, 0], up = cells.filter(([u]) => Math.abs(u) < 90).map(([u, v]) => { surface.spot(u, v, 0, [0, 0, 0], out); return out[1]; }); assert.ok(median(up) > 0.6, `the back looks up (${median(up)})`);
  assert.ok(surface.look(0, 850, [0, 0, 0])[2] < surface.look(0, 100, [0, 0, 0])[2], 'the shoulders lie away from the visitor');
});

test('the cloth keeps its size on it: about a millimetre for a millimetre, along both ways', () => {
  const a = [0, 0, 0], b = [0, 0, 0], one = [], two = []; for (const [u, v] of cells) { surface.look(u, v, [0, 0, 0], a, b); one.push(Math.hypot(...a)); two.push(Math.hypot(...b)); }
  for (const list of [one, two]) { const m = median(list); assert.ok(m > 0.93 && m < 1.07, `median ${m}`); }
});

test('the drawn net stays within a millimetre and a half of the surface it is drawn from', () => {
  let worst = 0; for (const [u, v] of cells) worst = Math.max(worst, Math.hypot(...minus(surface.look(u, v, [0, 0, 0]), surface.spot(u, v, 0, [0, 0, 0])))); assert.ok(worst < 0.0015, `${(1000 * worst).toFixed(2)} mm`);
});

test('what a finger points at is what it gets: a ray to a place finds the place, from above and from the front', () => {
  for (const eye of [[LIES.x, 1.7, 0.45], [LIES.x + 0.12, 1.25, 1.15]]) {
    let seen = 0, off = 0; for (const [u, v] of cells) {
      const out = [0, 0, 0], place = surface.spot(u, v, 0, [0, 0, 0], out), way = unit(minus(place, eye)); if (-dot(way, out) < 0.25) continue; // (looked at along the surface)
      const found = surface.hit(eye, way); assert.ok(found, `nothing at ${u}, ${v}`); if (found[2] < Math.hypot(...minus(place, eye)) - 0.01) continue; // (behind another part)
      seen++; off = Math.max(off, Math.hypot(found[0] - u, found[1] - v));
    } assert.ok(seen > 0.5 * cells.length, `${seen} of ${cells.length} looked at`); assert.ok(off < 6, `${off.toFixed(1)} mm off`);
  }
});

test('beside the seat the hand goes on over the table, there and back', () => {
  const eye = [LIES.x, 1.5, 0.9]; let last = -Infinity;
  for (let v = 900; v >= -500; v -= 50) { const z = surface.zOf(v); assert.ok(z > last, `z at ${v}`); last = z; assert.ok(Math.abs(surface.vOf(z) - v) < 0.6, `${v} came back as ${surface.vOf(z)}`); }
  for (const [x, v] of [[330, 430], [-420, 200], [300, -150]]) { const p = [0, 0, 0]; assert.equal(surface.hand(x, v, p), false); const back = surface.beside(eye, unit(minus(p, eye))); assert.ok(Math.hypot(back[0] - x, back[1] - v) < 1, `${back}`); }
});

test('the net of the falling cloth covers the seat', () => { for (const [u, v] of cells) assert.ok(Math.abs(u) < SHEET.u && v > SHEET.v0 && v < SHEET.v1, `${u}, ${v}`); });

test('every text the shaders build on is there: in the site\'s carbon finish, in three.js, or written by the game itself', () => {
  const own = ['cloth', 'table'].map((name) => text(`play/20270203/carbon-${name}.js`)).join('\n'), from = [...own.matchAll(/swap\(\w+, '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]); assert.ok(from.length > 12, `${from.length} found`);
  const finish = text('studio-finishes-carbon-20261223.js'), three = ['three.module.js', 'three.core.js'].map((name) => text(`vendor/three/0.185.0/build/${name}`)).join('\n');
  for (const piece of new Set(from)) assert.ok(finish.includes(piece) || three.includes(piece), `gone: ${piece}`);
});

test('nothing on the screen claims what the project does not say', () => {
  const words = ['carbonSeat', 'carbon-core', 'carbon-table', 'carbon-cloth'].map((name) => text(`play/20270203/${name}.js`)).join('\n').replace(/\/\/.*$/gm, '').match(/'[^'\n]{12,}'/g).filter((t) => / /.test(t) && !/[{}<>;=]|gl_|vec\d/.test(t)).join('\n');
  assert.doesNotMatch(words, /epoxy|EL2|EasyComposites|Mk\.? ?\d|FSAE|\d+ (layers|plies|ply)|pot life|°C/i); assert.ok(SETS_AT === 60);
});
