// The three-chamber body on the robot (project-model-tour-vine-mounted-20261223.js), which the strip and the spool's module draws with: it comes out at
// the tip and what is out stays; out whole it is the finished body; its converter is the project's CAD. In Node, without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MM } from '../../project-model-tour-vineRobot-20261223.js';
import { CHAMBER, chamberBody } from '../../project-model-tour-vine-bodies-20261223.js';
import { COLLAR, MOUNT, bandGeometry, converterGeometry, mountedChamber, mouthOf } from '../../project-model-tour-vine-mounted-20261223.js';

test('The three-chamber body on the robot: it turns out at the tip, what is out stays, and out whole it is the finished body, 80 mm high', () => {
  const body = mountedChamber(), N = body.columns, at = (g, bead = null) => body.positions(g, new Float32Array(body.vertices * 3), bead), whole = at(1), bead = new Float32Array(body.vertices * 4); at(1, bead);
  const made = chamberBody(), rest = made.positions(1, new Float32Array(made.vertices * 3)), first = body.rings - made.rings;
  let far = 0, low = 9e9, high = -9e9;
  for (let j = 0; j < made.rings; j++) for (let i = 0; i < N; i++) {
    const s = bead[4 * ((j + first) * N + i)], a = 3 * ((j + first) * N + i), b = 3 * (j * N + i);
    if (s > MOUNT.widen + 2) far = Math.max(far, Math.hypot(whole[a] - rest[b], whole[a + 1] - rest[b + 1], whole[a + 2] - rest[b + 2]));
    if (s > 150 && s < 210) { low = Math.min(low, whole[a + 1]); high = Math.max(high, whole[a + 1]); }
  }
  assert(far < 0.05, `out whole it is the bodies' own, within ${far.toFixed(3)} mm`);
  assert(Math.abs(high - low - 80) < 2.5, `${(high - low).toFixed(1)} mm high where it is measured`);
  assert.equal(body.length, CHAMBER.length, 'as long as it was on the bench');
  // (what is still inside is inside: nothing of the roll and the tail behind the tip comes out through the wall, where the flat end is wider too)
  for (let g = 0.3; g <= 1; g += 0.05) { const out = at(g), R = body.rings; for (let j = R + Math.round(body.stations / 2); j < R + body.stations; j++) for (let i = 0; i < N; i += 3) { const v = 3 * (j * N + i), x = out[v]; let r = 0; while (r < R - 2 && out[3 * (r + 1) * N] < x) r += 1; if (out[3 * r * N] > x || out[3 * (r + 1) * N] <= x) continue; let wide = 0; for (let k = 0; k < N; k++) wide = Math.max(wide, Math.abs(out[3 * (r * N + k) + 2]), Math.abs(out[3 * ((r + 1) * N + k) + 2])); assert(Math.abs(out[v + 2]) < wide + 0.5, `${g.toFixed(2)}: ${(Math.abs(out[v + 2]) - wide).toFixed(1)} mm out of its side`); } }
  const again = at(0.63); at(0.2); assert.deepEqual(at(0.63), again, 'the same growth is the same surface, whatever came before');
  // What is out keeps its place while the tip goes on.
  // (its puckers set in the length of a hand behind the tip, where the cloth has just become full, and then they too stay)
  const half = at(0.5), more = at(0.8); let slid = 0;
  for (let j = 0; j < body.rings; j++) if (bead[4 * j * N] < 0.5 * body.length - MOUNT.set) for (let k = 3 * j * N; k < 3 * (j + 1) * N; k++) slid = Math.max(slid, Math.abs(half[k] - more[k]));
  assert.equal(slid, 0);
  for (let g = 0; g <= 1; g += 0.02) for (const value of at(g)) assert(Number.isFinite(value));
  // Nothing is ahead of the tip by more than the roll itself.
  for (const g of [0.1, 0.4, 0.7]) { const points = at(g); let tip = 0; for (let i = 0; i < points.length; i += 3) tip = Math.max(tip, points[i]); assert(tip > g * body.length - 1 && tip < g * body.length + 45, `${g}: the tip at ${tip.toFixed(0)} mm`); }
});

test('Its converter is the project\'s CAD: the collar 6.25 by 3.5 in outside, 0.25 in thick, 1.5 in long, its flange on the outlet gasket', () => {
  const IN = 25.4, { position } = converterGeometry(MM), mouth = mouthOf(MM), across = [0, 0], points = [];
  assert.deepEqual([COLLAR.half[1] * 2, COLLAR.half[0] * 2, COLLAR.wall, COLLAR.length].map((v) => +(v / IN).toFixed(4)), [6.25, 3.5, 0.25, 1.5]);
  for (let i = 0; i < position.length; i += 3) { if (Math.abs(position[i] - mouth[0]) < 0.02) { across[0] = Math.max(across[0], Math.abs(position[i + 1])); across[1] = Math.max(across[1], Math.abs(position[i + 2] - mouth[2])); } points.push(position[i]); }
  assert(Math.abs(across[0] - COLLAR.half[0] * MM) < 0.01 && Math.abs(across[1] - COLLAR.half[1] * MM) < 0.01);
  assert(Math.max(...points) < -0.745 && Math.min(...points) > mouth[0] - 0.002);
  // The body goes over the collar, and the band over the body.
  const band = bandGeometry().position;
  assert(Math.max(...band.filter((unused, i) => i % 3 === 1)) > COLLAR.half[0] + MOUNT.over + 1);
});
