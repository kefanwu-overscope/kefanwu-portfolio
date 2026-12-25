// The carbon seat's local patches in the layup and opened wide (project-model-tour-carbon-patches-20261224.js): one clock, every ply and piece once and in order, nothing through
// anything. tools/model-tour/carbon-tour/patches-clearance.mjs sweeps more finely; tools/carbon-seat-20261223/check_patches.py checks the package itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LAID, LAYUP, PATCHES, frontAt, layupAt, openedAt, patchPlace, wideAt } from '../../project-model-tour-carbon-patches-20261224.js';
import { sweep, wide } from '../model-tour/carbon-tour/patches-clearance.mjs';

test('One thing after another: every ply comes down and lies before the next sets out, and one patch lies between two of them', () => {
  assert.deepEqual(LAYUP.plies.map(({ order }) => order), Array.from({ length: 19 }, (unused, k) => k + 2)); assert.deepEqual(LAYUP.patches.map(({ order }) => order), LAID); assert.equal(LAID.length, 1);
  const moving = (t) => { const { plies, patch } = layupAt(t); return [...Array.from({ length: 19 }, (unused, k) => k + 2).filter((order) => { const { shown, landed } = plies(order); return shown > 0 && !landed; }), ...(patch && patch.away > 0 ? ['patch'] : [])]; };
  for (let t = 0; t <= LAYUP.end; t += 1 / 60) assert.ok(moving(t).length <= 1, `${moving(t)} at ${t.toFixed(2)} s`);
  // the piece: on its ply once that one lies and is wet, soaked before the next ply sets out over it
  const [{ order, start, wets, wet, covered }] = LAYUP.patches, { after } = PATCHES[order - 1], own = LAYUP.plies[after - 2], next = LAYUP.plies[after - 1];
  assert.ok(own.start + own.fall < start && wets + wet < next.start && Math.abs(covered - next.start - next.fall) < 1e-9);
  // told at a walk, then the same again, never slower than before and never higher
  const told = LAYUP.plies.filter(({ wets: own }) => own !== null); assert.deepEqual(told.map(({ order }) => order), [2, 3, 4]); for (const { fall } of told) assert.ok(fall >= 0.9);
  LAYUP.plies.slice(1).forEach(({ fall, high }, k) => assert.ok(fall <= LAYUP.plies[k].fall + 1e-9 && high <= LAYUP.plies[k].high + 1e-9 && fall >= 0.19));
  // a ply that is told comes down dry and is wet all over before anything else moves; the others are wet from the start
  for (const { order, start, fall, wets } of LAYUP.plies) { const slot = (order - 1) % 2; if (wets === null) assert.equal(frontAt(start + 0.5 * fall, slot), null); else { assert.ok(frontAt(start + 0.5 * fall, slot) > 1000); const after = Math.min(...[...LAYUP.plies, ...LAYUP.patches].map((other) => other.start).filter((other) => other > start)); assert.equal(frontAt(after, slot), null); } }
  for (const order of Array.from({ length: 20 }, (unused, k) => k + 1)) { assert.equal(layupAt(LAYUP.end).plies(order).landed, true); assert.equal(layupAt(LAYUP.end).plies(order).up, 0); }
  assert.equal(layupAt(LAYUP.end).patch, null); assert.equal(layupAt(LAYUP.end).under, 1); assert.equal(layupAt(0).patch, null);
});

test('A moment is the same whichever way it is reached, and a piece at rest lies in its own place', () => {
  const times = Array.from({ length: 200 }, (unused, k) => k / 199 * LAYUP.end), look = (t) => { const { plies, ...rest } = layupAt(t); return JSON.stringify([rest, Array.from({ length: 20 }, (unused, k) => plies(k + 1))]); };
  assert.deepEqual([...times].reverse().map(look).reverse(), times.map(look));
  PATCHES.forEach(({ after }, k) => { const { offset } = patchPlace({ order: k + 1, away: 0 }); assert.ok(Math.abs(Math.hypot(...offset) - 0.25 * (after - 1)) < 1e-9); assert.equal(openedAt(k + 1), 2 * k + 0.5); });
});

test('Nothing runs into anything: piece and plies in the layup, plies and pieces opened wide; and the sweep hears what is put wrong', () => {
  assert.deepEqual(sweep({ step: 1 / 30 }).found, []); assert.deepEqual(wide({ step: 1 / 20 }), []);
  assert.ok(sweep({ step: 1 / 15, wrong: { away: -1 } }).found.length > 0); assert.ok(sweep({ step: 1 / 30, wrong: { next: -1 } }).found.length > 0); assert.ok(wide({ step: 1 / 10, by: (u) => [0, 0, 235 * u] }).length > 0);
  // opened wide the first two pieces stay near the ply they lie on, far from the one over them
  for (const k of [1, 2]) { const piece = wideAt(k, 1, true)[2], [over, under] = [2 * k - 1, 2 * k].map((order) => wideAt(order, 1)[2]); assert.ok(piece - under > 30 && over - piece > 150, `piece ${k}`); }
  assert.equal(wideAt(3, 1, true), null); assert.deepEqual(wideAt(4, 1).map(Math.abs), [0, 0, 0]);
});
