'use strict';
// How the steering column stands apart, and how it goes together. The axes and the order of the parts are the site's own
// (project-model-tour-steering-20261221.js: AXES, COLUMN_UP, COLUMN_DOWN, OPENING_RISE); the sizes of the gaps are this film's.
const MM = 0.006125, S = (...k) => k.map((n) => `mat_steel_part_${n}`), P = (...k) => k.map((n) => `mat_printed_part_${n}`), B = (k) => [`bearing_${k}_outer_ring`, `bearing_${k}_shields`, `bearing_${k}_inner_ring`];
const norm = (v) => v.map((x) => x / Math.hypot(...v)), world = ([x, y, z]) => [x, z, -y];   // the site's source has z up, the exported model y up
const AXIS = { upper: world([0, 0.97815, 0.20791]), middle: world([0, 0.77162, 0.63608]), lower: world([0, 0.39073, 0.92050]) };
AXIS.jointUpper = norm(AXIS.upper.map((v, i) => v + AXIS.middle[i])); AXIS.jointLower = norm(AXIS.middle.map((v, i) => v + AXIS.lower[i]));
const G = { wheel: [...P(10), 'wheel_grips', 'wheel_grip_screws'], s1: S(1), s0: S(0), s2: S(2), cage1: [...S(15), ...B(1)], bearing2: [...B(2), ...S(13)], s9: S(9), s6: S(6), s3: S(3), middle: [...S(10, 12, 7), 'middle_shaft_welds'], s4: S(4), s5: S(5), s8: S(8),
  shaft: S(11), cage: [...S(14, 19, 30, 35), ...B(3)], screws: ['cross_screw_upper', 'cross_screw_lower', 'lock_nut_upper', 'lock_nut_upper_insert', 'lock_nut_lower', 'lock_nut_lower_insert'],
  s21: S(21), s20: S(20), rack: [...S(16, 17, 22, 23, 24, 25, 26, 27, 31, 32, 33, 34), ...P(0, 1)] };
// Left out of this film: the clamp on the shaft, the sensor and its stop. The photographed car does not carry them.
const OUT = [...S(18, 28, 29, 39, 40), ...P(2), ...S(36, 37, 38), ...P(3, 4, 5, 6, 7, 8, 9)];
// The printed lower cage with its bearing, its square tube and its two screws (tools/steering-cage-20270207, the tube as long as on the car). On the car it stands
// further up the shaft than in the CAD: `up` millimetres along the shaft, `across` along the car's x, read off the photograph. It is not in the drawing and not
// there while the stress shows; it comes in with the steel, `open` millimetres above its place, and slides down the shaft to it.
const CAGE = { up: 38, across: -0.2, open: 20 }, CAGE_PLACE = AXIS.lower.map((v, i) => v * CAGE.up * MM + (i ? 0 : CAGE.across * MM));
module.exports = { MM, AXIS, OUT, G, S, P, B, world, norm, CAGE, CAGE_PLACE };
// From the rack up: what stands above a gap goes with it. [axis, millimetres]; the rack (with the pinion and its ring) never moves.
const ORDER = [['rack', 's20', 's21'], ['shaft'], ['s8', 's5'], ['s4'], ['middle'], ['s3'], ['s6', 's9'], ['bearing2'], ['cage1'], ['s2'], ['s0', 's1'], ['wheel']];
const GAPS = [['lower', 16], ['lower', 15], ['jointLower', 13], ['middle', 13], ['middle', 15], ['jointUpper', 17], ['upper', 24], ['upper', 28], ['upper', 24], ['upper', 30], ['upper', 36]];
// The two screws across the lower shaft and the pinion, the site's CROSS: nut off one side, screw out of the other, each along its own axis.
const turned = (() => { try { return JSON.parse(require('fs').readFileSync(__dirname + '/pkg/steered/steer.json')); } catch { return null; } })();   // (they turn with the shaft, steer.cjs)
const about = (v) => { if (!turned) return v; const [x, y, z] = turned.axes[2].direction, a = turned.turn.lower * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), d = (x * v[0] + y * v[1] + z * v[2]) * (1 - c); return [v[0] * c + (y * v[2] - z * v[1]) * s + x * d, v[1] * c + (z * v[0] - x * v[2]) * s + y * d, v[2] * c + (x * v[1] - y * v[0]) * s + z * d]; };
const SCREW = { upper: about(world([-0.993912, -0.101426, 0.043036])), lower: about(world([-0.110179, 0.914905, -0.388342])) };
const CROSS = [['lock_nut_upper', 'upper', 30], ['cross_screw_upper', 'upper', -44], ['lock_nut_lower', 'lower', 30], ['cross_screw_lower', 'lower', -44]];
// open: how far each gap is open, 0 to 1 (one number, or one for each gap); cross: the same for the four pieces of CROSS; cage: for the cage on its shaft
function offsets(open = 1, cross = 1, gaps = GAPS, cage = 1) {
  const out = {}, sum = [0, 0, 0]; ORDER.forEach((names, k) => { if (k) { const [axis, mm] = gaps[k - 1], o = Array.isArray(open) ? open[k - 1] : open; AXIS[axis].forEach((v, i) => { sum[i] += v * mm * MM * o; }); } for (const g of names) for (const n of G[g]) out[n] = sum.slice(); });
  const shaft = out.mat_steel_part_11; for (const n of G.cage) out[n] = shaft.map((v, i) => v + AXIS.lower[i] * CAGE.open * MM * cage); CROSS.forEach(([name, k, mm], j) => { const o = Array.isArray(cross) ? cross[j] : cross, at = shaft.map((v, i) => v + SCREW[k][i] * mm * MM * o); out[name] = at; if (out[`${name}_insert`] !== undefined || name.startsWith('lock')) out[`${name}_insert`] = at; });
  return out;
}
// The closing, u from 0 to 1 (SECONDS long): the outermost gap first, each next one a little later, so a part never overtakes its neighbour; the shaft is home
// before its screws go in, the lower pair before the upper, screw before nut (the site's order, the other way round).
const SECONDS = 2.9, ease = (x) => { const v = Math.min(1, Math.max(0, x)); return v * v * v * (10 - 15 * v + 6 * v * v); };
const LAST = GAPS.length - 1, START = 0.030, LONG = 0.50;   // of u: between one gap's start and the next one's; each gap's own length
function closing(u) { return offsets(GAPS.map((g, k) => 1 - ease((u - (LAST - k) * START) / LONG)), CROSS.map((c, j) => 1 - ease((u - CROSS_START - [0.06, 0.04, 0.02, 0][j]) / CROSS_LONG)), GAPS, 1 - ease((u - (LAST - 1) * START) / LONG)); }
const CROSS_START = 0.66, CROSS_LONG = 0.28;
// the same pose without the cage: for the drawing and the stress
const bare = (out) => ({ ...out, ...Object.fromEntries(G.cage.map((n) => [n, [0, 500, 0]])) });
Object.assign(module.exports, { bare, SCREW, ORDER, GAPS, CROSS, offsets, closing, SECONDS, ease });
// The stage: the part of the photograph's plane that everything is drawn in, px of the photograph (1600 x 1200). It reaches beyond the photograph's frame.
module.exports.BOX = [290, -70, 1450, 1420];
