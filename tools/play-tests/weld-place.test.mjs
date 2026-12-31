// TIG Master: the picture and the rules speak of the same places. node --test tools/play-tests/weld-place.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEAM, STATIONS, STATION_STRIDE, PIECES, create, step, fillStations, fillPlate, NX, NY, bot } from '../../play/20270204/weld-core.js';
import { UNIT, MM, ROUND, JOINTS, alongX, atX, placeOf } from '../../play/20270204/weld-place.js';

const near = (a, b, off = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= off, `${what} ${a}, not ${b}`), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
test('The seam runs from right to left and back again without a loss', () => { for (let x = -4; x <= SEAM + 4; x += 1.7) near(atX(alongX(x)), x); assert.ok(alongX(0) > alongX(SEAM)); });
test('Of every joint both pieces run away from the seam into their own steel, open to the visitor', () => {
  for (const p of PIECES) { const j = JOINTS[p.joint]; assert.ok(j, p.key); for (const v of [j.a, j.b, j.aIn, j.bIn, j.out]) near(Math.hypot(...v), 1, 1e-9, p.key); near(dot(j.a, j.aIn), 0); near(dot(j.b, j.bIn), 0); assert.ok(dot(j.out, j.aIn) < 0.01 && dot(j.out, j.bIn) < 0.01, `${p.key}: the arc comes from outside the steel`); assert.ok(j.out[0] >= 0 && j.out[1] > 0, `${p.key}: seen from the front and above`); }
});
test('A millimetre of the rules is as long in the picture along the seam, on piece A and on piece B', () => {
  for (const p of PIECES) { const { corner } = placeOf(p), at = [...corner(36, 0)], d = (q) => Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]); near(d([...corner(37, 0)]), MM, 0.002, p.key); near(d([...corner(36, -1)]), MM, 0.002, p.key); near(d([...corner(36, 1)]), MM, 0.002, p.key); near(d([...corner(36, 0, 5)]), 5 * UNIT, 1e-6, p.key); }
});
test('Round the tube the seam lies on a circle, and no more than half of it is asked for', () => { const p = PIECES.find((one) => one.joint === 'tube'), { corner, turnAt, R } = placeOf(p); near(R, ROUND * MM); for (let x = 0; x <= SEAM; x += 6) { const [X, , Z] = corner(x, 0); near(Math.hypot(X, Z + R), R, 1e-9); } assert.ok(turnAt(0) - turnAt(SEAM) < Math.PI); });
test('What the shader is given is finite from the first step to the last, on every piece, whatever the hands do', () => {
  for (const p of PIECES) for (const hands of [bot(0.5), (s) => ({ x: s.t * 3, y: 5 * Math.sin(s.t), current: 1, arc: true, rod: s.tick % 40 < 20 }), (s) => ({ x: s.t * 9, y: 0, current: 0.2, arc: true, rod: true })]) {
    const s = create({ seed: 3, options: { piece: p.key, scrap: false } }), out = new Float32Array(STATIONS * STATION_STRIDE), plate = new Float32Array(NX * NY * 2);
    for (let i = 0; i < 60 * 60 && !s.end; i++) { step(s, hands(s)); if (i % 45 === 0) { fillStations(s, out); fillPlate(s, plate); assert.ok(out.every(Number.isFinite) && plate.every(Number.isFinite), `${p.key} at ${i}`); } }
  }
});
