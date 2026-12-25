// The vine robot's air line (seven-tours-20261223): the plywood panel with its two regulators, gauges and lever valves, the semi-stiff tube from it
// to the pail, and on the robot the port it goes in by, the sensor's own port and tube, and the sensor's board with its readout on the lid.
// Everything on the panel is laid out as it is in the lab's photograph of it, in the order the air goes through it, and nothing on it carries a
// name or a figure: the dials have their marks only. Three-free plain arrays; nothing is downloaded. What is recorded and what is schematic:
// tools/model-tour/VINE-GASKET-AIR-20261223.md.
//
// The panel's millimetres: x to the right and y up from its lower left corner, z toward the reader from its face.
import { solids, LOOK, KIND, clamp01, mix, add, sub, scale, unit, frameAt, inFrame, sweep, measured, pointAlong, hexagon, roundedBox } from './project-model-tour-vine-fittings-20261223.js';

export const PANEL = Object.freeze({ size: 610, thick: 6.35, reach: 38 }); // (reach: how far off its face the tubes run)
const Z = PANEL.reach;
// What the two dials go to, psi, and the pressures the robot is run at (the page's own three).
export const DIALS = Object.freeze({ first: 30, outlet: 5 });
export const SETTINGS = Object.freeze([0.5, 1, 1.5]);
// The air's way: along the lower row, up the right side, back along the middle row.
const LOW = 160, ROW = 333, RIGHT = 540, UPPER = 405;
const AT = Object.freeze({
  inlet: [55, LOW], inletValve: [150, LOW], drain: [55, 88], filters: [387, LOW], corner: [RIGHT, LOW], reducer: [RIGHT, 228],
  tee: [RIGHT, ROW], upperTee: [RIGHT, UPPER], firstGauge: [RIGHT, 530], upperElbow: [385, UPPER], upperVent: [385, 500],
  middleValve: [452, ROW], regulator: [296, ROW], gaugeTee: [205, ROW], outletGauge: [205, 505], outletValve: [128, ROW], outletTee: [52, ROW], outletVent: [52, 485],
});

const FINISH = Object.freeze({
  ply: ['#dfc08f', 0.66, 0, KIND.wood], edge: ['#c39f6b', 0.7, 0, 0], blue: ['#152a74', 0.5, 0, KIND.print], blueFace: ['#152a74', 0.5, 0, 0],
  brass: ['#c89f55', 0.34, 0.78, 0], bronze: ['#b98a5a', 0.78, 0.35, 0], tape: ['#ece35c', 0.6, 0, 0], nickel: ['#c9ced1', 0.24, 0.9, 0], steel: ['#b4babd', 0.34, 0.82, 0],
  black: ['#202225', 0.44, 0, 0], collar: ['#2456b8', 0.4, 0, 0], grip: ['#e27d0c', 0.5, 0, 0], lever: ['#aeb4b7', 0.42, 0.7, 0], dark: ['#3a3e3f', 0.5, 0.25, 0],
  cast: ['#838176', 0.55, 0, 0], castLow: ['#6f6d62', 0.58, 0, 0], window: ['#26292a', 0.3, 0, 0], red: ['#cf2f25', 0.46, 0, 0], knob: ['#5f696e', 0.5, 0, 0],
  dial: ['#f6f6f2', 0.7, 0, 0], mark: ['#1d1f21', 0.7, 0, 0], green: ['#0f4d35', 0.46, 0, 0], boardBlue: ['#173a63', 0.42, 0, 0], white: ['#f0f0ec', 0.5, 0, 0], face: ['#060607', 0.6, 0, 0], tubeSoft: ['#d3dadc', 0.3, 0, KIND.tube], glue: ['#e8ecea', 0.3, 0, KIND.tube],
});

const steps = (a, b, n) => Array.from({ length: n + 1 }, (unused, i) => a + (b - a) * i / n);
// ---- Things that are there several times ----
const X = [1, 0, 0], Y = [0, 1, 0], OUT = [0, 0, 1];
// A push-in end on a tube's way: its body and, at its mouth, the ring that is pressed to let the tube go.
// (`wide`: for the thicker tube of the supply's side)
function pushIn(make, at, way, { body = 'nickel', collar = 'black', wide = false, r = wide ? 8.2 : 6.2, long = 15 } = {}) {
  const frame = frameAt(at, way), bore = wide ? 5.2 : 3.6;
  make.turned([[0, 0], [r, 0], [r, long - 1], [r - 0.8, long], [bore, long], [bore, long - 2]], body, { frame, sides: 24 });
  make.turned([[bore - 0.3, long - 0.5], [r - 0.7, long - 0.5], [r - 0.7, long + 1.4], [r - 1.3, long + 1.9], [bore - 0.3, long + 1.9], [bore - 0.3, long - 0.5]], collar, { frame, sides: 24 });
}
// A black fitting: round arms from its middle, each with a blue ring at its mouth.
function fitting(make, at, ways, { arm = 19, wide = false, r = wide ? 9.4 : 7.4 } = {}) {
  const bore = wide ? 5.2 : 3.4, across = wide ? 19 : 15;
  for (const way of ways) {
    const frame = frameAt(at, way);
    make.turned([[0, -2], [r, -2], [r, arm - 1], [r - 0.7, arm], [bore, arm]], 'black', { frame, sides: 24 });
    make.turned([[bore - 0.1, arm - 0.5], [r - 0.9, arm - 0.5], [r - 0.9, arm + 1.8], [r - 1.5, arm + 2.3], [bore - 0.1, arm + 2.3], [bore - 0.1, arm - 0.5]], 'collar', { frame, sides: 24 });
  }
  make.box([across, across, across - 1.4], 'black', { frame: frameAt(at, OUT, X), r: 3, bevel: 1 });
  // (the screw that holds it to the sheet)
  make.turned([[0, 0], [3, 0], [3, 1], [2.2, 1.8], [0, 1.9]], 'steel', { frame: frameAt(add(at, [0, 0, across / 2 - 0.7]), OUT), sides: 18 });
}
const crossScrew = (make, x, y, z) => { const frame = frameAt([x, y, z], OUT); make.turned([[0, 0], [3.4, 0], [3.4, 1], [2.4, 2], [0, 2.1]], 'steel', { frame, sides: 18 }); };
// A lever valve along `way`: brass, yellow tape where its ends are screwed in, a flat steel lever and its orange grip. `lever`: the way the lever points; along the pipe, it is open.
function leverValve(make, [x, y], way, lever, { ends = [1, -1], grip = 58, muffler = 0, wide = false } = {}) {
  const g = wide ? 1.2 : 1, at = [x, y, Z], along = frameAt(at, way, OUT), side = Math.abs(way[0]) > 0.5;
  make.prism(hexagon(18 * g), -10, 10, 'brass', { frame: along, bevel: 0.6, flat: true });
  make.prism(hexagon(15.5 * g), -22, -9.5, 'brass', { frame: along, bevel: 0.5, flat: true }); make.prism(hexagon(15.5 * g), 9.5, 22, 'brass', { frame: along, bevel: 0.5, flat: true });
  for (const end of [1, -1]) {
    const mouth = add(at, scale(way, 21.5 * end)), out = scale(way, end);
    make.turned([[0, 0], [6.6 * g, 0], [6.6 * g, 4.4], [0, 4.4]], 'tape', { frame: frameAt(mouth, out), sides: 22 });
    if (muffler === end) {
      make.prism(hexagon(13 * g), 4.2, 9, 'brass', { frame: frameAt(mouth, out), bevel: 0.4, flat: true });
      make.turned([[0, 9], [5.6 * g, 9], [5.6 * g, 24], [4.8 * g, 25], [0, 25]], 'bronze', { frame: frameAt(mouth, out), sides: 20 });
    } else if (ends.includes(end)) pushIn(make, add(mouth, scale(out, 4.2)), out, { wide });
  }
  // (its printed holder under it, screwed to the sheet by its two ears)
  const w = side ? [40, 34] : [34, 40]; make.box([w[0], w[1], Z - 6], 'blue', { frame: frameAt([x, y, (Z - 6) / 2], OUT, X), r: 3, bevel: 0.8 });
  for (const e of [1, -1]) { const ear = side ? [x + 13 * e, y + 22] : [x + 22, y + 13 * e]; make.box([14, 14, 4], 'blueFace', { frame: frameAt([...ear, 2], OUT, X), r: 5, bevel: 0.6 }); crossScrew(make, ...ear, 4); }
  // (two black ties round the valve and its holder)
  for (const e of [1, -1]) make.box(side ? [3, 23 + 3 * (g > 1), 21 + 3 * (g > 1)] : [23 + 3 * (g > 1), 3, 21 + 3 * (g > 1)], 'black', { frame: frameAt([x + (side ? 6.5 * e : 0), y + (side ? 0 : 6.5 * e), Z], OUT, X), r: 1, bevel: 0.5 });
  // (the stem, its nut, the lever and its grip)
  make.turned([[0, 8], [4.6, 8], [4.6, 15], [0, 15]], 'brass', { frame: frameAt(at, OUT), sides: 20 });
  const arm = frameAt(add(at, [0, 0, 16]), OUT, lever);
  make.prism(roundedBox(40, 13, 5).map(([a, b]) => [a + 12, b]), -1.4, 1.4, 'lever', { frame: arm, bevel: 0.4 });
  make.prism(hexagon(8.5), 1.3, 5, 'steel', { frame: arm, bevel: 0.4, flat: true });
  make.prism(roundedBox(grip, 15.5, 7).map(([a, b]) => [a + 24 + grip / 2, b * (1 - 0.18 * Math.max(0, 1 - Math.abs(a + 6) / 18))]), -4, 4, 'grip', { frame: arm, bevel: 2 });
}
// A dial gauge, its stem down: a steel case in a blue printed ring, a white face with its marks, `major` spaces each of `minor`. Its needle is a part of its own.
const SWEEP = 270;
export const bearing = (share) => -SWEEP / 2 + SWEEP * clamp01(share); // (degrees from straight up, clockwise)
function marks(make, [x, y], z, r, major, minor, wide = 1) {
  for (let k = 0; k <= major * minor; k++) {
    const a = bearing(k / (major * minor)) * Math.PI / 180, big = k % minor === 0, mid = !big && minor % 2 === 0 && k % (minor / 2) === 0, long = big ? 0.2 : mid ? 0.15 : 0.1;
    const dir = [Math.sin(a), Math.cos(a), 0], across = [Math.cos(a), -Math.sin(a), 0], w = (big ? 0.62 : 0.3) * wide, p = (d, s) => add([x, y, z], add(scale(dir, r * d), scale(across, w * s)));
    make.grid([[p(1 - long, -1), p(1 - long, 1)], [p(1, -1), p(1, 1)]], 'mark');
  }
}
export const GAUGE = Object.freeze({ radius: 32, face: 27.4, z: 53, needle: 54.2 });
function gauge(make, at, major, minor) {
  const [x, y] = at, frame = frameAt([x, y, 0], OUT), R = GAUGE.radius;
  make.turned([[0, 0], [44, 0], [44, 7], [40.5, 8.5], [40.5, 37], [39.5, 38], [34.6, 38]], 'blue', { frame, sides: 64 });
  for (const a of [35, 145, 270]) { const p = [x + 47 * Math.cos(a * Math.PI / 180), y + 47 * Math.sin(a * Math.PI / 180)]; if (a !== 270) { make.box([13, 13, 5], 'blueFace', { frame: frameAt([...p, 2.5], OUT, X), r: 5.5, bevel: 0.6 }); crossScrew(make, ...p, 5); } }
  make.turned([[0, 24], [R, 24], [R, 54], [R + 2.2, 54.6], [R + 2.6, 56], [R + 2, 58.2], [R - 0.6, 58.8], [R - 3, 57.2], [GAUGE.face + 0.4, GAUGE.z], [GAUGE.face, GAUGE.z]], 'steel', { frame, sides: 64 });
  const rim = Array.from({ length: 64 }, (unused, i) => [x + (GAUGE.face + 0.6) * Math.cos(2 * Math.PI * i / 64), y + (GAUGE.face + 0.6) * Math.sin(2 * Math.PI * i / 64), GAUGE.z]);
  make.fan(rim, 'dial'); marks(make, at, GAUGE.z + 0.12, 24.5, major, minor);
  // (the stem: a brass hexagon, tape, a nickel nut and the push-in end)
  const stem = frameAt([x, y - R + 3, Z], [0, -1, 0], OUT);
  make.prism(hexagon(14), 0, 13, 'brass', { frame: stem, bevel: 0.5, flat: true }); make.turned([[0, 12.8], [6.4, 12.8], [6.4, 16.5], [0, 16.5]], 'tape', { frame: stem, sides: 22 });
  make.prism(hexagon(13), 16.4, 24, 'nickel', { frame: stem, bevel: 0.5, flat: true }); pushIn(make, inFrame(stem, [0, 0, 23.6]), [0, -1, 0], { long: 12 });
}
export const stemEnd = ([x, y]) => [x, y - GAUGE.radius + 3 - 37.5, Z];

// ---- The first stage: two filters and a regulator in one grey body, its small gauge and its knob ----
const FILTER = Object.freeze({ bowls: [316, 384], column: 455, from: 285, to: 489, gauge: [455, 108], gaugeZ: 97 });
function firstStage(make) {
  const y = LOW, { bowls, column, from, to } = FILTER;
  make.box([to - from - 8, 40, 46], 'cast', { frame: frameAt([(from + to) / 2, y, Z], OUT, X), r: 4, bevel: 2 });
  for (const x of bowls) {
    make.box([58, 58, 58], 'cast', { frame: frameAt([x, y - 6, Z + 2], OUT, X), r: 5, bevel: 2.4 });
    make.box([46, 5, 40], 'castLow', { frame: frameAt([x, y + 25, Z + 2], OUT, X), r: 3, bevel: 1 });
    const down = frameAt([x, y - 34, Z + 2], [0, -1, 0], OUT);
    make.turned([[0, 0], [25.5, 0], [25.5, 5], [24, 7], [23.6, 78], [21.5, 84], [14, 88.5], [8, 89], [0, 89]], 'cast', { frame: down, sides: 48 });
    // (the window in the bowl's guard, to both sides of the red latch)
    for (const s of [-1, 1]) make.grid([0, 1].map((v) => Array.from({ length: 9 }, (unused, i) => { const a = s * (0.34 + 0.055 * (s > 0 ? i : 8 - i)); return [x + 24.4 * Math.sin(a), y - 34 - 74 + 60 * v, Z + 2 + 24.4 * Math.cos(a)]; })), 'window');
    make.box([15, 25, 8], 'red', { frame: frameAt([x, y - 49, Z + 26], OUT, X), r: 2.4, bevel: 1.6 });
    make.turned([[0, 88], [6.4, 88], [6.4, 97], [5, 98], [5, 108], [0, 108]], 'nickel', { frame: down, sides: 22 }); make.turned([[0, 107.8], [5.8, 107.8], [5.8, 111], [0, 111]], 'black', { frame: down, sides: 22 });
  }
  // (the joints between the three: a plate and its screw)
  for (const x of [350, 419]) { make.box([25, 36, 12], 'cast', { frame: frameAt([x, y - 2, Z + 27], OUT, X), r: 3, bevel: 1.6 }); make.turned([[0, 0], [5, 0], [5, 1.2], [0, 1.2]], 'castLow', { frame: frameAt([x, y - 2, Z + 33], OUT), sides: 24 }); }
  // (the regulator: a round column with a hexagon cap, a knob below, a small round gauge in front)
  const up = frameAt([column, y - 58, Z + 2], Y, OUT);
  make.turned([[0, 0], [27, 0], [29, 2], [29, 80], [27, 83], [16, 84], [0, 84]], 'cast', { frame: up, sides: 56 });
  make.prism(hexagon(26), 83.5, 89, 'cast', { frame: up, bevel: 1.2, flat: true });
  const knob = Array.from({ length: 72 }, (unused, k) => { const a = 2 * Math.PI * k / 72, r = 21.5 - (k % 6 < 2 ? 0.9 : 0); return [r * Math.cos(a), r * Math.sin(a)]; });
  make.prism(knob, 0, 64, 'knob', { frame: frameAt([column, y - 58, Z + 2], [0, -1, 0], OUT), bevel: 2.6 });
  const [gx, gy] = FILTER.gauge, face = frameAt([gx, gy, 0], OUT), z = FILTER.gaugeZ;
  make.turned([[0, Z + 24], [9, Z + 24], [9, z - 16], [0, z - 16]], 'brass', { frame: face, sides: 24 });
  make.turned([[0, z - 16], [23, z - 16], [23.6, z + 1], [24.4, z + 2.4], [23.4, z + 4], [21.4, z + 3.4], [20.6, z], [20, z]], 'nickel', { frame: face, sides: 56 });
  make.fan(Array.from({ length: 48 }, (unused, i) => [gx + 20.8 * Math.cos(2 * Math.PI * i / 48), gy + 20.8 * Math.sin(2 * Math.PI * i / 48), z]), 'dial'); marks(make, FILTER.gauge, z + 0.12, 18, 5, 4, 0.8);
  // (its two ports)
  for (const [x, way] of [[from + 4, [-1, 0, 0]], [to - 5, X]]) { make.prism(hexagon(19), 0, 9, 'nickel', { frame: frameAt([x, y, Z], way, OUT), bevel: 0.6, flat: true }); make.turned([[0, 8.8], [8, 8.8], [8, 11.6], [0, 11.6]], 'tape', { frame: frameAt([x, y, Z], way), sides: 24 }); pushIn(make, [x + way[0] * 11.4, y, Z], way, { wide: true, long: 12 }); }
}

// ---- The second stage: the precision regulator, its round bonnet to the reader ----
function secondStage(make) {
  const [x, y] = AT.regulator, frame = frameAt([x, y, 0], OUT, X);
  for (const s of [1, -1]) {
    make.box([92, 26, 4], 'blueFace', { frame: frameAt([x, y + 52 * s, 2], OUT, X), r: 2, bevel: 0.6 }); make.box([92, 5, 40], 'blue', { frame: frameAt([x, y + 41 * s, 20], OUT, X), r: 1.5, bevel: 0.6 });
    for (const e of [1, -1]) crossScrew(make, x + 27 * e, y + 55 * s, 4);
  }
  make.box([78, 78, 34], 'dark', { frame: frameAt([x, y, 33], OUT, X), r: 7, bevel: 1.6 });
  make.box([72, 72, 13], 'dark', { frame: frameAt([x, y, 56], OUT, X), r: 14, bevel: 2 });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { make.prism(hexagon(9), 62, 67, 'steel', { frame: frameAt([x + 28 * a, y + 28 * b, 0], OUT, X), bevel: 0.8, flat: true }); }
  make.turned([[0, 62], [32.5, 62], [32.5, 65], [30, 68], [28.4, 92], [24.4, 116], [22, 119], [11, 120], [11, 124], [0, 124]], 'dark', { frame, sides: 64 });
  // (its stem, and the thin nut on it; the printed handle on the stem is a part of its own: it turns)
  make.turned([[0, 123.5], [5.4, 123.5], [5.4, 139], [0, 139]], 'steel', { frame, sides: 24 }); make.prism(hexagon(16), 126, 130, 'steel', { frame, bevel: 0.6, flat: true });
  for (const [s, way] of [[1, X], [-1, [-1, 0, 0]]]) { const port = [x + 38.5 * s, y, Z]; make.prism(hexagon(16), 0, 5, 'brass', { frame: frameAt(port, way, OUT), bevel: 0.5, flat: true }); make.turned([[0, 4.8], [7.4, 4.8], [7.4, 9.5], [0, 9.5]], 'tape', { frame: frameAt(port, way), sides: 24 }); pushIn(make, [port[0] + 9.3 * s, y, Z], way, { long: 9 }); }
}

// The regulator's printed handle, a hub and a long bar, upright as the photograph has it, about its own middle on the stem's axis.
const HANDLE = 144;
export function handleMesh() {
  const make = solids(FINISH);
  make.turned([[5.6, -7], [18, -7], [19, -6], [19, 6], [18, 7], [0, 7]], 'blueFace', { sides: 48 });
  make.box([14, 142, 10], 'blueFace', { frame: frameAt([0, 0, 0.4], OUT, X), r: 1.6, bevel: 0.8 });
  return make;
}
// How far it is turned for a pressure (degrees clockwise; drawn: thirty for each of the page's half psi).
export const TURN = 60;

// The soft shadow the parts leave on the sheet, worked out once (the page's own shadow map ends short of it): each part as a rounded bar
// [x, y, to x, to y, half its width, how far it stands off], its shadow the further down and to the left the further off, and the softer.
const STANDS = (() => {
  const out = [], tube = (a, b) => out.push([...a, ...b, 3.2, Z]), valve = ([x, y], dx, dy) => { out.push([x - 4, y, x + 4, y, 17, 14], [x - 28 * Math.abs(dx ? 1 : 0), y - 28 * (dx ? 0 : 1), x + 28 * (dx ? 1 : 0), y + 28 * (dx ? 0 : 1), 7, Z]); }, lever = ([x, y], dx) => out.push([x, y, x + 78 * dx, y, 6, Z + 14]);
  for (const at of [AT.firstGauge, AT.outletGauge]) out.push([...at, ...at, 41, 12], [...at, ...at, 32, 48]);
  for (const [at, along] of [[AT.inletValve, 1], [AT.middleValve, 1], [AT.outletValve, 1], [AT.drain, 0], [AT.upperVent, 0], [AT.outletVent, 0]]) valve(at, along, 0);
  lever(AT.inletValve, 1); lever(AT.middleValve, -1); lever(AT.outletValve, -1); lever(AT.drain, -1); lever(AT.upperVent, 1); lever(AT.outletVent, 1);
  for (const at of [AT.inlet, AT.corner, AT.tee, AT.upperTee, AT.upperElbow, AT.gaugeTee, AT.outletTee]) out.push([...at, ...at, 13, Z]);
  const [x, y] = AT.regulator; out.push([x - 14, y - 14, x + 14, y + 14, 34, 22], [x, y, x, y, 30, 80], [x - 40, y + 50, x + 40, y + 50, 13, 6], [x - 40, y - 50, x + 40, y - 50, 13, 6]);
  for (const b of FILTER.bowls) out.push([b, LOW - 2, b, LOW - 10, 28, 30], [b, LOW - 40, b, LOW - 118, 23, Z]); out.push([FILTER.column, LOW + 4, FILTER.column, LOW - 98, 24, Z]);
  tube([0, LOW], [FILTER.from, LOW]); tube([FILTER.to, LOW], [RIGHT, LOW]); tube([RIGHT, LOW], [RIGHT, AT.firstGauge[1] - 40]); tube([0, ROW], [RIGHT, ROW]); tube([AT.upperElbow[0], UPPER], [RIGHT, UPPER]); tube(AT.upperElbow, AT.upperVent); tube(AT.gaugeTee, AT.outletGauge); tube(AT.outletTee, AT.outletVent); tube(AT.inlet, AT.drain); out.push([RIGHT, 200, RIGHT, 256, 8, Z]);
  return out;
})();
export function shadeAt(x, y) {
  let light = 1;
  for (const [x0, y0, x1, y1, r, h] of STANDS) {
    const px = x + 0.3 * h, py = y + 0.52 * h, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = l ? clamp01(((px - x0) * dx + (py - y0) * dy) / l) : 0, soft = 5 + 0.34 * h;
    const d = (Math.hypot(px - x0 - t * dx, py - y0 - t * dy) - r + soft * 0.4) / soft; if (d < 1) { const k = 1 - clamp01(d); light *= 1 - (0.3 - 0.09 * clamp01(h / 90)) * k * k * (3 - 2 * k) * Math.min(1, r / 5); }
  }
  return light;
}
export function panelMesh() {
  const make = solids(FINISH), { size, thick } = PANEL;
  // (the sheet: its face a grid of its own, so its grain is the shader's; its edge a shade darker)
  make.prism(roundedBox(size, size, 2).map(([a, b]) => [a + size / 2, b + size / 2]), -thick, -0.25, 'edge', { bevel: 0.3 });
  const line = steps(0.4, size - 0.4, 144); make.grid(line.map((y) => line.map((x) => [x, y, 0])), 'ply', { shade: ([x, y]) => shadeAt(x, y) });
  const at = (p) => [...p, Z], L = [-1, 0, 0], D = [0, -1, 0];
  fitting(make, at(AT.inlet), [X, L, D], { wide: true });
  leverValve(make, AT.inletValve, X, X, { wide: true }); leverValve(make, AT.drain, Y, L, { ends: [1], muffler: -1, wide: true });
  firstStage(make);
  fitting(make, at(AT.corner), [L, Y], { wide: true });
  // (the brass piece where the line goes from three eighths of an inch to a quarter)
  const limit = frameAt(at(AT.reducer), Y, OUT); make.prism(hexagon(18), -9, 9, 'brass', { frame: limit, bevel: 0.6, flat: true });
  for (const [s, way] of [[1, Y], [-1, D]]) { const p = add(at(AT.reducer), scale(way, 8.8)); make.turned([[0, 0], [7, 0], [7, 4.4], [0, 4.4]], 'tape', { frame: frameAt(p, way), sides: 24 }); make.prism(hexagon(14), 4.2, 12, 'nickel', { frame: frameAt(p, way, OUT), bevel: 0.5, flat: true }); pushIn(make, add(p, scale(way, 11.8)), way, { long: 9, wide: s < 0 }); }
  fitting(make, at(AT.tee), [Y, D, L]); fitting(make, at(AT.upperTee), [Y, D, L]);
  gauge(make, AT.firstGauge, 6, 5); fitting(make, at(AT.upperElbow), [X, Y]); leverValve(make, AT.upperVent, Y, X, { ends: [-1], muffler: 1 });
  leverValve(make, AT.middleValve, X, L); secondStage(make);
  fitting(make, at(AT.gaugeTee), [X, L, Y]); gauge(make, AT.outletGauge, 5, 10);
  leverValve(make, AT.outletValve, X, L, { grip: 50 }); fitting(make, at(AT.outletTee), [X, L, Y]); leverValve(make, AT.outletVent, Y, X, { ends: [-1], muffler: 1, grip: 50 });
  return make;
}

// ---- A dial's needle, pointing straight up from its pivot ----
export function needleMesh(long = 21) {
  const make = solids(FINISH), k = long / 21;
  make.prism([[0.95 * k, 0], [0.22 * k, long], [-0.22 * k, long], [-0.95 * k, 0], [-1.5 * k, -5 * k], [-1.1 * k, -8.6 * k], [1.1 * k, -8.6 * k], [1.5 * k, -5 * k]], 0, 0.7, 'mark', { bevel: 0.15, flat: true });
  make.turned([[0, 0], [2.7 * k, 0], [2.7 * k, 1.6], [2 * k, 2.1], [0, 2.2]], 'mark', { sides: 24 });
  return make;
}

// ---- The tubes ----
const straight = (a, b, steps = 6) => Array.from({ length: steps + 1 }, (unused, i) => a.map((v, k) => mix(v, b[k], i / steps)));
// Between two fittings that face each other, a little longer than the way: it hangs in one long bow, level at both ends.
export const bowed = (a, b, drop, steps = 60) => Array.from({ length: steps + 1 }, (unused, i) => { const t = i / steps, ease = t * t * (3 - 2 * t), hang = drop * (1 - Math.cos(2 * Math.PI * t)) / 2; return [mix(a[0], b[0], t), mix(a[1], b[1], ease) - hang, mix(a[2], b[2], ease)]; });
// Through points, smoothly (a centripetal Catmull-Rom curve).
export function through(points, steps = 12) {
  const P = [sub(scale(points[0], 2), points[1]), ...points, sub(scale(points.at(-1), 2), points.at(-2))], out = [];
  for (let k = 1; k < P.length - 2; k++) {
    const [p0, p1, p2, p3] = [P[k - 1], P[k], P[k + 1], P[k + 2]], d = (a, b) => Math.sqrt(Math.hypot(...sub(a, b))) || 1e-3, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), L = (a, b, u, v, t) => a.map((q, n) => (q * (v - t) + b[n] * (t - u)) / (v - u));
    for (let i = 0; i < steps; i++) { const t = t1 + (t2 - t1) * i / steps, A = L(p0, p1, 0, t1, t), B = L(p1, p2, t1, t2, t), C = L(p2, p3, t2, t3, t); out.push(L(L(A, B, 0, t2, t), L(B, C, t1, t3, t), t1, t2, t)); }
  }
  out.push(points.at(-1)); return out;
}
export const TUBE = Object.freeze({ thin: 3.175, wide: 4.7625 }); // (a quarter of an inch across; three eighths, from the supply to the brass reducer)
const ARM = 21, WIDE = 5; // (how far a fitting's mouth is from its middle; how many of the main lengths are the thicker tube)
// (the supply: out of the inlet to the left, over in one arc and down beside the sheet, as in the photograph; on the floor it goes away behind the sheet's foot)
const supply = through([[150, 5.4, -62], [70, 5.4, -58], [10, 5.6, -36], [-30, 14, 2], [-54, 46, 27], [-62, 92, Z - 2], [-48, 134, Z], [-14, 157, Z], [AT.inlet[0] - ARM + 3, LOW, Z]], 8);
const p3 = ([x, y]) => [x, y, Z], shift = (p, dx, dy = 0) => [p[0] + dx, p[1] + dy, Z];
const VALVE = 40; // (a lever valve's mouth from its middle)

// Where the tubes run on the sheet, and off it to `port` and `sensor` (both in the sheet's millimetres). The first list is the air's own way, in order.
export function tubesOf({ port, drop }) {
  const last = bowed(shift(AT.outletTee, -ARM + 2), port, drop);
  const main = [
    supply, straight(shift(AT.inlet, ARM - 2), shift(AT.inletValve, -VALVE + 2)), straight(shift(AT.inletValve, VALVE - 2), [FILTER.from - 20, LOW, Z]),
    straight([FILTER.to + 17, LOW, Z], shift(AT.corner, -ARM + 2)), straight(shift(AT.corner, 0, ARM - 2), shift(AT.reducer, 0, -29)), straight(shift(AT.reducer, 0, 29), shift(AT.tee, 0, -ARM + 2)),
    straight(shift(AT.tee, -ARM + 2), shift(AT.middleValve, VALVE - 2)), straight(shift(AT.middleValve, -VALVE + 2), shift(AT.regulator, 57)), straight(shift(AT.regulator, -57), shift(AT.gaugeTee, ARM - 2)),
    straight(shift(AT.gaugeTee, -ARM + 2), shift(AT.outletValve, VALVE - 2)), straight(shift(AT.outletValve, -VALVE + 2), shift(AT.outletTee, ARM - 2)), last,
  ];
  const side = [
    straight(shift(AT.inlet, 0, -ARM + 2), shift(AT.drain, 0, VALVE - 2)), straight(shift(AT.tee, 0, ARM - 2), shift(AT.upperTee, 0, -ARM + 2)), straight(shift(AT.upperTee, 0, ARM - 2), stemEnd(AT.firstGauge)),
    bowed(shift(AT.upperTee, -ARM + 2), shift(AT.upperElbow, ARM - 2), 5, 20), straight(shift(AT.upperElbow, 0, ARM - 2), shift(AT.upperVent, 0, -VALVE + 2)),
    straight(shift(AT.gaugeTee, 0, ARM - 2), stemEnd(AT.outletGauge)), straight(shift(AT.outletTee, 0, ARM - 2), shift(AT.outletVent, 0, -VALVE + 2)),
  ];
  return { main, side, last };
}

// ---- What is on the robot: the two ports, the board with its readout, the sensor's tube (all in the sheet's millimetres, by `from`) ----
const LEAN = 20 * Math.PI / 180;
export const BOARD = Object.freeze({ wide: 68.6, high: 53.3, block: [80.5, 28, 9], digit: [11.4, 20.3], pitch: 19, blockAt: 36, blockOut: 14 });
// (the lid's top there, the model's units; the port on the back wall under the rim, the sensor's in the near wall by the outlet)
export const ON_ROBOT = Object.freeze({ board: [-0.19, -0.42, 2.613565], port: [1.0152, -0.6, 2.2], sensor: [-0.58, -0.7576, 2.19] });
const boardFrame = (from) => { const o = from(ON_ROBOT.board), up = [0, Math.cos(LEAN), -Math.sin(LEAN)]; return { o, x: X, y: up, z: [0, Math.sin(LEAN), Math.cos(LEAN)] }; };
export function robotEnd(from) {
  const make = solids(FINISH), port = from(ON_ROBOT.port), sensor = from(ON_ROBOT.sensor), board = boardFrame(from), on = (a, b, c) => inFrame(board, [a, b, c]);
  // (the supply's: a brass body and a black push-in end; glue round its foot)
  make.turned([[0, -1.5], [10, -1.5], [9.4, 0.8], [7.6, 1.6], [0, 1.6]], 'glue', { frame: frameAt(port, X), sides: 32 });
  make.prism(hexagon(14), 1.2, 11, 'brass', { frame: frameAt(port, X, Y), bevel: 0.6, flat: true }); pushIn(make, add(port, [10.8, 0, 0]), X, { body: 'brass', long: 13 });
  make.turned([[0, -1.5], [9, -1.5], [8.4, 0.8], [6.6, 1.6], [0, 1.6]], 'glue', { frame: frameAt(sensor, OUT), sides: 32 });
  make.prism(hexagon(10), 1.2, 7, 'nickel', { frame: frameAt(sensor, OUT, X), bevel: 0.5, flat: true }); pushIn(make, add(sensor, [0, 0, 6.8]), OUT, { collar: 'collar', r: 4.8, long: 10 });
  // (the printed arch, its foot, the two boards and the block of the readout)
  const foot = board.o, arch = [[40, 0], [40, 30], ...Array.from({ length: 19 }, (unused, k) => { const a = Math.PI * (k + 1) / 20; return [40 * Math.cos(a), 30 + 40 * Math.sin(a)]; }), [-40, 30], [-40, 0]];
  make.prism(arch, -38, -25, 'blue', { frame: frameAt(foot, OUT, X), bevel: 0.8 });
  for (const s of [1, -1]) make.box([9, 5, 40], 'blueFace', { frame: frameAt(add(foot, [32 * s, 2.5, -8]), OUT, X), r: 1.5, bevel: 0.6 });
  const plate = (w, h, d, v, n, finish, more = {}) => make.box([w, h, d], finish, { frame: { ...board, o: on(more.u || 0, v, n) }, r: 1.6, bevel: 0.25, ...more });
  plate(BOARD.wide, BOARD.high, 1.6, 8 + BOARD.high / 2, 0, 'green'); plate(BOARD.wide, BOARD.high, 1.6, 9 + BOARD.high / 2, -12, 'boardBlue');
  for (const v of [12, 58]) plate(50, 2.6, 10, v, -6, 'black', { u: 4, r: 0.4 });
  const [w, h, d] = BOARD.block; plate(w, h, d, BOARD.blockAt, BOARD.blockOut - d / 2, 'white', { r: 0.6 }); plate(w - 0.6, h - 0.6, 0.5, BOARD.blockAt, BOARD.blockOut + 0.1, 'face', { r: 0.6, bevel: 0.1 });
  // (what is left bare under the block: the sensor with its nozzle, and two small black parts)
  plate(12, 9, 6, 14.5, 3.8, 'white', { u: 10, r: 0.8 }); make.turned([[0, 0], [2.5, 0], [1.7, 1.4], [1.7, 7], [0, 7]], 'white', { frame: { ...board, o: on(10, 14.5, 6.6) }, sides: 20 });
  make.tube(sensorTube(from), 2, 'tubeSoft', { sides: 12 });
  plate(16, 6, 3.4, 14, 2.4, 'black', { u: -14, r: 0.6 }); plate(6, 5, 2.4, 14, 2, 'black', { u: 26, r: 0.5 });
  return make;
}
export function sensorTube(from) {
  const board = boardFrame(from), at = inFrame(board, [10, 14.5, 8.4]), out = inFrame(board, [10, 14.5, 22]), [sx, sy, sz] = from(ON_ROBOT.sensor);
  const m = (p) => from(p);
  return through([at, out, m([-0.155, -0.72, 2.665]), m([-0.2, -0.905, 2.655]), m([-0.27, -1.0, 2.53]), m([-0.4, -1.055, 2.36]), m([-0.52, -1.03, 2.235]), [sx, sy, sz + 24], [sx, sy, sz + 12]], 10);
}

// ---- The readout: four figures of seven bars and a point after the first, lit by the pressure ----
const BARS = Object.freeze({ a: [0, 1, 1], b: [1, 0.5, 0], c: [1, -0.5, 0], d: [0, -1, 1], e: [-1, -0.5, 0], f: [-1, 0.5, 0], g: [0, 0, 1] }), LIT = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const RED = [1, 0.035, 0.012], DIM = [0.03, 0.026, 0.027];
// The psi the readout shows: three figures after the point, taken every tenth, as an instrument takes its readings one after another.
export const shownPsi = (psi) => Math.round(Math.max(0, psi) * 10 + 1e-6) / 10;
export function digitsMesh(from) {
  const board = boardFrame(from), P = [], I = [], owner = [], [w, h] = BOARD.digit, t = 1.5, slant = 0.13;
  const bar = (points, who) => { const base = P.length / 3; for (const [a, b] of points) { P.push(...inFrame(board, [a, BOARD.blockAt + b, BOARD.blockOut + 0.55])); owner.push(who); } for (let k = 1; k < points.length - 1; k++) I.push(base, base + k, base + k + 1); };
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * BOARD.pitch - 0.8;
    for (const [name, [side, row, flat]] of Object.entries(BARS)) {
      const cx = side * (w / 2 - t), cy = row * (h / 2 - t), half = (flat ? w / 2 - t : (h / 2 - t) / 2) - 0.45;
      const shape = [[half, 0], [half - t, t], [-half + t, t], [-half, 0], [-half + t, -t], [half - t, -t]].map(([a, b]) => (flat ? [cx + a, cy + b] : [cx - b, cy + a])).map(([a, b]) => [x + a + slant * b, b]);
      bar(shape, [k, name]);
    }
    bar(Array.from({ length: 14 }, (unused, i) => [x + w / 2 + 1.7 + 1.35 * Math.cos(2 * Math.PI * i / 14), -h / 2 + 1.35 + 1.35 * Math.sin(2 * Math.PI * i / 14)]), [k, '.']);
  }
  return { position: Float32Array.from(P), index: Uint32Array.from(I), owner };
}
export function figuresOf(psi) { const v = Math.round(shownPsi(psi) * 1000); return [Math.floor(v / 1000) % 10, Math.floor(v / 100) % 10, Math.floor(v / 10) % 10, v % 10]; }

// ---- The parts ----
// `frame`: { origin, unit }, where the sheet's lower left corner is in the model (its x to the back of the robot, its face to the near side).
// `read(pose)`: { flow, stage, feed, set, psi, pail, end, hose }: how far the mark has gone along the line (0 to 1), the first stage's pressure at its own small gauge and at the
// first dial further on (0 to 1 of what it is set to), what the second regulator's handle is set to, the outlet's pressure and the pail's, all three in psi, the last following the outlet's and shown by the readout (nothing here goes past 1.5), and how much of what is on the robot, and of the tube to it, is there (1 all of it).
const MILKY = [0.7, 0.74, 0.75], CLEAR = 0.74, MARK = [0.004, 0.07, 0.62], GLOW = 52, LEAD = 1.2 * GLOW, TRAIL = 5 * GLOW;
const TUBES = Object.freeze({ ...LOOK, transparent: true, depthWrite: true }); // (milky: a little of what is behind comes through)
export function airLine({ name = 'air', frame, read, drop = 55 }) {
  const { origin, unit: u } = frame, to = ([x, y, z]) => [origin[0] + u * x, origin[1] - u * z, origin[2] + u * y], from = ([x, y, z]) => [(x - origin[0]) / u, (z - origin[2]) / u, (origin[1] - y) / u];
  const port = add(from(ON_ROBOT.port), [23, 0, 0]), { main, side, last } = tubesOf({ port, drop });
  const lines = main.map(measured), gaps = lines.map((line, k) => (k ? Math.hypot(...sub(line.path[0], lines[k - 1].path.at(-1))) : 0));
  // (how far along the whole line each length begins: through a fitting, a valve or a regulator the air goes straight on)
  const starts = []; lines.reduce((s, line, k) => { starts[k] = s + gaps[k]; return starts[k] + line.length; }, 0);
  const whole = starts.at(-1) + lines.at(-1).length, path = LEAD + whole + TRAIL;
  const NAMES = Object.freeze({ panel: `${name}-panel`, end: `${name}-robot-end`, tubes: `${name}-tubes`, outlet: `${name}-outlet-tube`, handle: `${name}-handle`, digits: `${name}-readout`, needles: [`${name}-needle-first`, `${name}-needle-outlet`, `${name}-needle-small`] });
  const NEEDLES = [{ at: [...AT.firstGauge, GAUGE.needle], long: 21 }, { at: [...AT.outletGauge, GAUGE.needle], long: 21 }, { at: [...FILTER.gauge, FILTER.gaugeZ + 0.8], long: 15 }];
  // (tubes with, at every vertex, how far along the air's way it is; the outlet's is a part of its own, as it comes with the camera's way to the pail)
  function tubes(part, lengths, branches) {
    let along = null;
    const lay = (make, S, path, begins, radius) => { const before = make.vertices, sides = 16, m = measured(path); make.tube(path, radius, 'tubeSoft', { sides }); const added = make.vertices - before; for (let i = 0; i < added; i++) S.push(begins === null ? -1e6 : begins + m.at[Math.min(Math.floor(i / sides), path.length - 1)]); };
    return { name: part, cast: false, receive: false, material: TUBES, changed: (pose) => read(pose).flow,
      build() { const make = solids(FINISH), S = []; for (const k of lengths) lay(make, S, main[k], starts[k], k < WIDE ? TUBE.wide : TUBE.thin); branches.forEach((way, k) => lay(make, S, way, null, k ? TUBE.thin : TUBE.wide)); along = Float32Array.from(S); const built = make.done(to), color = new Float32Array(4 * along.length).fill(1); return { ...built, color, colorSize: 4 }; },
      paint(pose, attributes) {
        const colour = attributes.color.array, { flow } = read(pose), at = flow * path - LEAD, on = flow > 0 && flow < 1;
        for (let i = 0; i < along.length; i++) { const k = on ? clamp01(1.5 * colourAt(along[i], at)) : 0; for (let c = 0; c < 3; c++) colour[4 * i + c] = mix(MILKY[c], MARK[c], 0.98 * k); colour[4 * i + 3] = mix(CLEAR, 1, k); }
      } };
  }
  const colourAt = (s, at) => { const d = (s - at) / GLOW, k = Math.exp(-d * d * (d > 0 ? 3.2 : 0.16)); return k; }; // (a short front and a long tail)
  const parts = [
    { name: NAMES.panel, build: () => panelMesh().done(to), cast: false, receive: false, material: LOOK },
    { name: NAMES.handle, build: () => handleMesh().done(([x, y, z]) => [u * x, -u * z, u * y]), cast: false, receive: false, material: LOOK },
    { name: NAMES.end, build: () => robotEnd(from).done(to), material: LOOK },
    tubes(NAMES.tubes, main.map((unused, k) => k).slice(0, -1), side), tubes(NAMES.outlet, [main.length - 1], []),
    { name: NAMES.digits, build() { const { position, index } = digitsMesh(from), color = new Float32Array(position.length), P = new Float32Array(position.length); for (let i = 0; i < position.length; i += 3) { P.set(to([position[i], position[i + 1], position[i + 2]]), i); color.set(DIM, i); } return { position: P, index, color }; },
      cast: false, receive: false, material: { color: '#ffffff', vertexColors: true, basic: true, toneMapped: false, side: 'double' }, changed: (pose) => shownPsi(read(pose).pail),
      paint(pose, attributes) { const { owner } = DIGITS(), colour = attributes.color.array, figures = figuresOf(read(pose).pail); owner.forEach(([k, bar], i) => { const lit = bar === '.' ? k === 0 : LIT[figures[k]].includes(bar); colour.set(lit ? RED : DIM, 3 * i); }); } },
    ...NEEDLES.map(({ long }, k) => ({ name: NAMES.needles[k], build: () => needleMesh(long).done(([x, y, z]) => [u * x, -u * z, u * y]), cast: false, receive: false, material: LOOK })),
  ];
  let digits = null; const DIGITS = () => (digits ||= digitsMesh(from));
  const names = new Set(parts.map((part) => part.name)), STILL = [0, 0, 0, 1], HERE = { position: [0, 0, 0], quaternion: STILL, visible: true };
  return Object.freeze({
    parts, names: NAMES, has: (part) => names.has(part), point: to, from, lines, whole, last: measured(last), sensorTube: () => measured(sensorTube(from)),
    // (a point on the readout's face, from its middle)
    block: ([a, b]) => to(inFrame(boardFrame(from), [a, BOARD.blockAt + b, BOARD.blockOut])),
    // Where the mark is, the sheet's millimetres (null while it is inside a fitting).
    markAt(flow) { const at = flow * path - LEAD, k = lines.findIndex((line, i) => at >= starts[i] && at <= starts[i] + line.length); return k < 0 ? null : pointAlong(lines[k], at - starts[k]); },
    // (when the mark comes to a place on the line: the flow at which it is there)
    flowAt: (k, share = 0) => (starts[k] + share * lines[k].length + LEAD) / path,
    // (how much further on, in flow, a side branch's end is: the first dial's own, from the tee it hangs on)
    branch: (far) => far / path, aside: [side[1], side[2]].reduce((far, way) => far + measured(way).length, 3 * ARM),
    place(part, pose) {
      const k = NAMES.needles.indexOf(part), { stage = 0, feed = 0, set = 0, psi = 0, end = 1, hose = 1 } = read(pose), about = (degrees) => { const a = -degrees * Math.PI / 180 / 2; return [0, -Math.sin(a), 0, Math.cos(a)]; };
      if (part === NAMES.outlet) return { ...HERE, opacity: hose, visible: hose > 0 };
      if (part === NAMES.end || part === NAMES.digits) return { ...HERE, opacity: end, visible: end > 0 };
      // (these turn about the sheet's own z, the way to the reader)
      if (part === NAMES.handle) return { position: to([...AT.regulator, HANDLE]), quaternion: about(TURN * Math.min(set, SETTINGS.at(-1))), visible: true };
      if (k < 0) return HERE;
      const share = k === 1 ? Math.min(psi, SETTINGS.at(-1)) / DIALS.outlet : k === 0 ? 0.5 * feed : 0.42 * stage;
      return { position: to(NEEDLES[k].at), quaternion: about(bearing(share)), visible: true };
    },
  });
}
export { AT as PLACES, FILTER, sweep, unit };

// ---- The beat ("Air line"; seconds from its start) ----
// The sheet, and one mark that goes with the air: along the lower row and up the side, the first dial moving as it comes by, back along the middle row to the
// precision regulator, where it waits. The camera is there by then: the handle is turned a little, the outlet's dial comes up, and the mark goes on down the
// tube to the pail. The camera goes across once, with it, and stays by the readout while that follows the page's three settings; then it draws back to all of it (a
// narrow stage: to the robot, with its tube).
const DEG = Math.PI / 180, text = (value, source) => ({ text: value, source });
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
// Where the sheet stands: beside the robot, its foot on the robot's floor, far enough away that the robot is out of the picture while the regulator fills it.
export const sheetFrame = (u, { gap = 645 } = {}) => Object.freeze({ origin: [1.1465 + gap * u, -0.1, 0.035], unit: u });
// When the mark is where, seconds: into the filters, out of them, at the first dial's tee, at the regulator (it waits there until the handle has been turned), out of it, off the sheet, at the pail.
export const RUN = Object.freeze({ start: 0.3, filters: 1.05, through: 1.2, tee: 1.75, regulator: 2.3, opened: 3.4, off: 4, pail: 5.6, gone: 6.15 });
// (`narrow`: a stage with its words under it, whose close views and end are its own)
export function airBeat(line, u, { narrow = false } = {}) {
  const BACK = narrow ? [8.65, 11.05] : [8.7, 10.8]; // (from the readout back to all of it)
  const mm = (...values) => values.map((n) => n * u), on = (x, y, z = Z) => line.point([x, y, z]), long = 12.4, last = line.lines.length - 1, source = 'projectData.vineRobot.details[4].points[4]';
  // (the first dial: when the air that passed the tee with the mark has come up to it)
  const pace = (line.flowAt(7, 1) - line.flowAt(5, 1)) / (RUN.regulator - RUN.tee), first = RUN.tee + line.branch(line.aside) / pace;
  const [bx, by, bz] = ON_ROBOT.board, block = line.block;
  const close = { ...view(11, 4), aim: on(361, 415), span: mm(640, 330), phoneSpan: mm(258, 318), phone: { ...view(7, 5), aim: on(296, 405) } };
  const read = (dx) => [bx + dx, by, bz + 0.03], across = (share, up = 0) => on(296, 405).map((v, k) => v + share * (read(0.02)[k] - v) + (k === 2 ? up : 0));
  return {
    id: 'air', eyebrow: 'Air line',
    title: text('Fine pressure regulation', 'caseStudySupplements.vineRobot.sections[1].items[1].label'),
    line: text('Two-stage regulation reduces 862 kPa (125 psi) shop air to a 34 kPa outlet gauge.', source),
    leader: null, duration: long, travel: [0, 0.001], caption: [0.5, 11.9], hold: 7.6,
    camera: { ...view(12, 9), lens: 16, fit: [], aim: on(290, 300), span: mm(640, 640), margin: 1,
      path: [
        { t: 0.001, ...view(15, 8), aim: on(282, 292), span: mm(680, 628), phoneSpan: mm(680, 700) },
        { t: 1.3, ...view(13, 8), aim: on(282, 296), span: mm(670, 618), phoneSpan: mm(668, 690) },
        { t: 2.45, ...close },
        { t: 4.25, ...close },
        // (once across: up over the dial and along above the tube, so that the robot comes in under the words)
        { t: 4.7, ...view(10, 6), aim: on(172, 505), span: mm(520, 480), phoneSpan: mm(330, 410), phone: { ...view(7, 7), aim: across(0.14) } },
        { t: 5.2, ...view(9, 8), aim: on(-240, 551), span: mm(600, 520), phoneSpan: mm(420, 520), phone: { ...view(7, 10), aim: across(0.5) } },
        { t: 5.7, ...view(7, 12), aim: on(-655, 520), span: mm(450, 400), phoneSpan: mm(330, 410), phone: { ...view(6, 13), aim: across(0.86) } },
        { t: 6.15, ...view(6, 15), aim: read(0.1), span: mm(208, 198), phoneSpan: mm(214, 258), phone: { ...view(6, 15), aim: read(0.02) } },
        { t: BACK[0], ...view(6, 15), aim: read(0.1), span: mm(203, 193), phoneSpan: mm(208, 251), phone: { ...view(6, 15), aim: read(0.02) } },
        // (slowly: the lid's edges and the frame's go across the whole picture here, and faster than this they flicker, on a phone most of all; there the end of the tube stays in it)
        { t: BACK[1], ...view(13, 10), aim: on(-176, 300), span: mm(1616, 718), phoneSpan: mm(440, 475), phone: { ...view(6, 14), aim: mm(14, 0, 214) } },
        { t: long, ...view(14, 10), aim: on(-176, 300), span: mm(1610, 716), phoneSpan: mm(445, 478), phone: { ...view(4, 14), aim: mm(16, 0, 214) } },
      ] },
    light: { softbox: [[0, 1]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1.05]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] },
    // (the robot's place is under the words while the sheet is seen whole: it comes as the regulator fills the picture, out of it to the left)
    clear: [{ except: [], out: [-1, 0], in: [2.3, 2.6] }],
    pose: [], lines: [],
    // (three sets, each placed for its own moment: at the regulator, at the readout and at the end; and the stage's own white over its top and its foot while the sheet
    // and then the robot run out through them)
    overlays: [{ kind: 'edge', foot: true, draw: [1.9, 2.3], out: narrow ? [10.2, 10.7] : [9.6, 10.1] }, { kind: 'parts', hold: 3.4, items: [
      { label: text('precision regulator', 'caseStudySupplements.vineRobot.sections[1].items[1].value'), part: line.names.panel, point: on(296 + 45, 333 - 53, 5), way: [0, -80], phone: true },
      { label: text('34 kPa outlet gauge', source), part: line.names.panel, point: on(AT.outletGauge[0] + 33, AT.outletGauge[1] + 8, 57), way: [0, 0], phone: true },
    ], draw: [2.25, 2.6], out: [3.95, 4.1] }, { kind: 'parts', hold: 7.6, items: [
      // (a narrow stage has its white above the board, to its left and to its right: one label in each, off the display's own upper corners)
      { label: text('pressure readout', source), part: line.names.end, point: block([BOARD.block[0] / 2 - 2, BOARD.block[1] / 2 - 2]), way: [narrow ? 60 : 40, 60], phone: true },
      { label: text('0.5, 1.0 and 1.5 psi', 'caseStudySupplements.vineRobot.sections[0].items[0].value'), part: line.names.end, point: block([2 - BOARD.block[0] / 2, BOARD.block[1] / 2 - 2]), way: [narrow ? 100 : 140, 100], phone: true },
    ], draw: [6.1, 6.5], out: [8.6, 8.8] }, { kind: 'parts', hold: 11.4, items: [
      // (a narrow stage: on the last of the tube, by the robot, its words up in the white beside the lid)
      { label: text('semi-stiff tubing', source), part: line.names.outlet, point: line.point(line.last.path.at(narrow ? -6 : 32)), way: [narrow ? 92 : -62, 92], ...(narrow ? { least: 100 } : {}), phone: true },
    ], draw: [10.35, 10.75], out: [12.1, 12.3] }],
    channels: { robot: [[0, 1]], air: [[0, 1]], end: [[0, 0], [2.3, 0], [2.6, 1]], hose: [[0, 0], [2.3, 0], [2.6, 1]],
      flow: [[0, 0], [RUN.start, 0], [RUN.filters, line.flowAt(2, 1), 'steady'], [RUN.through, line.flowAt(3), 'steady'], [RUN.tee, line.flowAt(5, 1), 'steady'], [RUN.regulator, line.flowAt(7, 1), 'steady'], [RUN.opened, line.flowAt(7, 1)], [RUN.off, line.flowAt(last), 'steady'], [RUN.pail, line.flowAt(last, 1), 'steady'], [RUN.gone, 1, 'steady']],
      stage: [[0, 0], [RUN.filters + 0.05, 0], [RUN.filters + 0.4, 1]], feed: [[0, 0], [first, 0], [first + 0.4, 1]],
      set: [[0, 0], [2.75, 0], [3.25, 0.5], [6.85, 0.5], [7.25, 1], [7.7, 1], [8.1, 1.5]],
      psi: [[0, 0], [2.9, 0], [3.5, 0.5], [6.95, 0.5], [7.4, 1], [7.8, 1], [8.25, 1.5]],
      pail: [[0, 0], [RUN.pail + 0.35, 0], [RUN.pail + 0.8, 0.5], [7.1, 0.5], [7.5, 1], [7.95, 1], [8.35, 1.5]] },
  };
}
