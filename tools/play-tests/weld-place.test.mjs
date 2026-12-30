// TIG Master: does the picture's seam stand where the rules' seam is, and does a pointer on it mean the place one sees. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEAM, STATIONS, STATION_STRIDE, create, step, fillStations } from '../../play/20270119/weld-core.js';
import { UNIT, MOUNT, ACROSS, OPEN, PART, TAB, HOLES, alongX, atX, corner, onSeam, partX, partY, partZ } from '../../play/20270119/weld-place.js';

const near = (a, b, by = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not ${b}`);
test('The seam runs from right to left and back again without a loss', () => { for (let x = -4; x <= SEAM + 4; x += 1.7) near(atX(alongX(x)), x); assert.ok(alongX(0) > alongX(SEAM)); });
test('The whole seam lies in the corner of the two pieces, with metal to spare at both ends', () => { const from = partX(PART.from), to = partX(PART.to); assert.ok(alongX(SEAM) > from + 0.02 && alongX(0) < to - 0.02, `${from} ${to}`); });
test('A point below the joint lies on the plate, one above it on the tab, and the middle in the corner', () => {
  const on = corner(20, -2), up = corner(20, 2), mid = corner(20, 0); near(on[1], 0); near(on[2], 2 * ACROSS * UNIT); near(up[2], 0); near(up[1], 2 * ACROSS * UNIT); near(mid[1], 0); near(mid[2], 0); const out = corner(20, 0, 10); near(Math.hypot(out[1], out[2]), 10 * UNIT); });
test('A ray through a place of the seam gives this place, from any side one looks from', () => {
  for (const eye of [[0, 6, 8], [-5, 4, 9], [3, 9, 3]]) for (const x of [0, 13.5, 40, SEAM]) for (const y of [-3, 0, 2]) {
    const [X] = corner(x, 0), to = [X, y * ACROSS * UNIT / 2, -y * ACROSS * UNIT / 2], way = to.map((v, i) => v - eye[i]), at = onSeam(eye, way); near(at.x, x, 1e-6, 'x'); near(at.y, y, 1e-6, 'y'); }
  assert.equal(onSeam([0, 5, 5], [0, 1, 1]), null, 'a ray away from the work'); assert.equal(onSeam([0, 5, 5], [1, 0, 0]), null, 'a ray beside it');
});
test('The tab stands on the plate: its foot is straight and lies on it, open by the gap only', () => {
  const foot = TAB.filter(([, up]) => up === 0); assert.equal(foot.length, 2); near(foot[0][0], PART.from); assert.ok(foot[1][0] >= PART.to); assert.ok(OPEN > 0 && OPEN < 2);
  near(partZ(PART.inner), 0); assert.ok(partZ(PART.outer) < 0 && partZ(0) > 0); near(partY(-PART.thick), -PART.thick * MOUNT * UNIT);
  for (const [along, across, radius] of HOLES) assert.ok(along - radius > PART.from && along + radius < PART.to && Math.abs(across) + radius < PART.inner, 'the holes are in the plate and clear of the tabs');
});
test('What the shader is given is finite from the first step to the last, whatever the hands do', () => {
  for (const [name, hands] of Object.entries({ well: (s) => ({ x: Math.max(0, (s.t - 1.5) * 3), y: 0, current: 0.55, arc: true, rod: s.t % 0.7 < 0.1 && s.t > 1.5 }), burning: () => ({ x: 20, y: 0, current: 1, arc: true, rod: false }), still: () => ({ x: 0, y: 0, current: 0.6, arc: false, rod: false }), wild: (s) => ({ x: 36 + 40 * Math.sin(s.t * 5), y: 6 * Math.cos(s.t * 7), current: Math.abs(Math.sin(s.t)), arc: s.t % 2 < 1.6, rod: s.t % 1 < 0.6 }) })) {
    const s = create({ seed: 3 }), into = new Float32Array(STATIONS * STATION_STRIDE); for (let i = 0; i < 60 * 30; i++) { step(s, hands(s)); if (i % 90 === 0) { fillStations(s, into); assert.ok(into.every(Number.isFinite), `${name} at ${s.t}`); } } }
});
