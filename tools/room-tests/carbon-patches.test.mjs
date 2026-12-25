// The carbon seat's local patches in the layup and opened wide (project-model-tour-carbon-patches-20261224.js): one clock, every ply and piece once and in order, nothing through
// anything. tools/model-tour/carbon-tour/patches-clearance.mjs sweeps more finely; tools/carbon-seat-20261223/check_patches.py checks the package itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BRUSHED, LAYUP, PATCHES, layupAt, openedAt, patchPlace, wideAt } from '../../project-model-tour-carbon-patches-20261224.js';
import { sweep, wide } from '../model-tour/carbon-tour/patches-clearance.mjs';

test('One piece after every other ply: laid, wetted, covered by the next ply, before the next piece comes', () => {
  assert.deepEqual(LAYUP.patches.map(({ order }) => order), PATCHES.map((unused, k) => k + 1)); assert.deepEqual(LAYUP.plies.map(({ order }) => order), Array.from({ length: 19 }, (unused, k) => k + 2));
  for (const [k, { start, wets, wet, covered }] of LAYUP.patches.entries()) {
    const { after } = PATCHES[k], own = after > 1 ? LAYUP.plies[after - 2] : null, next = LAYUP.plies[after - 1];
    assert.ok(start < wets && wets + wet <= next.start + 1e-9, `piece ${k + 1} is wet before ply ${after + 1} sets out`); assert.ok(Math.abs(covered - next.start - next.fall) < 1e-9);
    if (k) assert.ok(start >= LAYUP.patches[k - 1].covered - 1e-9); if (own) assert.ok(own.start + own.fall <= start + 0.1);
  }
  for (const order of Array.from({ length: 20 }, (unused, k) => k + 1)) { assert.equal(layupAt(LAYUP.end).plies(order).landed, true); assert.equal(layupAt(LAYUP.end).plies(order).up, 0); }
  assert.equal(layupAt(LAYUP.end).patch, null); assert.equal(layupAt(LAYUP.end).under, 10); assert.equal(layupAt(0).patch, null);
});

test('The first pieces are told slowly, by the brush; then every round is quicker than the one before', () => {
  const rounds = LAYUP.patches.map(({ start }, k) => (LAYUP.patches[k + 1]?.start ?? LAYUP.end) - start);
  rounds.slice(1, -1).forEach((r, k) => assert.ok(r < rounds[k], `round ${k + 2}`)); assert.ok(rounds[0] > 3); assert.ok(rounds.at(-1) < 1); assert.equal(LAYUP.patches.filter(({ brushed }) => brushed).length, BRUSHED);
  // the brush never tears about: under 14 mm from one picture to the next at 120 a second, the tour's own limit
  let last = null; for (let t = 0; t <= LAYUP.end; t += 1 / 120) { const { brush } = layupAt(t); if (brush && last && Math.min(brush.shown, last.shown) > 0.2) assert.ok(Math.hypot(...brush.point.map((v, c) => v - last.point[c])) < 14, `at ${t.toFixed(2)} s`); last = brush; }
});

test('A moment is the same whichever way it is reached, and a piece at rest lies in its own place', () => {
  const times = Array.from({ length: 200 }, (unused, k) => k / 199 * LAYUP.end), look = (t) => { const { plies, ...rest } = layupAt(t); return JSON.stringify([rest, Array.from({ length: 20 }, (unused, k) => plies(k + 1))]); };
  assert.deepEqual([...times].reverse().map(look).reverse(), times.map(look));
  PATCHES.forEach(({ after }, k) => { const { offset, quaternion } = patchPlace({ order: k + 1, away: 0, slide: 0 }); assert.deepEqual(quaternion.map(Math.abs), [0, 0, 0, 1]); assert.ok(Math.abs(Math.hypot(...offset) - 0.25 * (after - 1)) < 1e-9); assert.equal(openedAt(k + 1), 2 * k + 0.5); });
});

test('Nothing runs into anything: pieces, plies and brush in the layup, plies and pieces opened wide; and the sweep hears what is put wrong', () => {
  assert.deepEqual(sweep({ step: 1 / 30 }).found, []); assert.deepEqual(wide({ step: 1 / 20 }), []);
  assert.ok(sweep({ step: 1 / 15, wrong: { away: -1 } }).found.length > 0); assert.ok(sweep({ step: 1 / 30, wrong: { next: -1 } }).found.length > 0); assert.ok(wide({ step: 1 / 10, by: (u) => [0, 0, 235 * u] }).length > 0);
  // opened wide the first two pieces stay near the ply they lie on, far from the one over them
  for (const k of [1, 2]) { const piece = wideAt(k, 1, true)[2], [over, under] = [2 * k - 1, 2 * k].map((order) => wideAt(order, 1)[2]); assert.ok(piece - under > 30 && over - piece > 150, `piece ${k}`); }
  assert.equal(wideAt(3, 1, true), null); assert.deepEqual(wideAt(4, 1).map(Math.abs), [0, 0, 0]);
});
