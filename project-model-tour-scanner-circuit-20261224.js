// The scanner's circuit for its tour (seven-tours-20261223, parts 2): where every board, terminal and wire is, as plain numbers and pure
// functions, with no three.js and no DOM. Three users: the rig (project-model-tour-scanner-rig-20261223.js) poses the boards and draws the
// wires with it, tools/scanner-20261223/circuit.mjs takes the breadboards' holes from it, and the clearance check walks it in Node.
//
// Two places for the circuit: laid out flat on a plane (`wide` beside the words, `tall` over them on a phone) in the order of the owner's
// wiring drawing, and inside the electronics box (`box`). A point of a layout is [u, v, h]: to the right, towards the viewer, up, mm.
// Which pin goes where is the drawing's; colours, routes and places are schematic (tools/model-tour/scanner-tour/README.md says so).
import { UNITS_PER_MM as S, rideOf, toModel } from './studio-scanner-motion-20261223.js';

const DEG = Math.PI / 180, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { const u = clamp01(v); return u * u * u * (u * (6 * u - 15) + 10); };
const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

// ---- the boards' own sizes (their own axes: X right, Y up, Z towards the viewer, from the middle of the underside) ----
export const PITCH = 2.54;
export const BOARD = Object.freeze({ long: 47, wide: 35, high: 8.5, columns: 17, gap: 3 }); // a mini breadboard: 17 columns, two halves of five rows
export const columnAt = (c) => (c - 9) * PITCH;       // columns 1 to 17, along the board
export const rowAt = (n) => 3.81 + n * PITCH;         // rows 0 (at the gap) to 4 (at the edge), of either half
// The stepper driver sits across the gap of a board whose columns run front to back; logic side left (-1), power side right (1).
const pin = (side, column) => Object.freeze({ side, column });
export const DRIVER = Object.freeze({ wide: 15.24, long: 20.32, thick: 1.57, strip: 2.5, middle: columnAt(8.5), canRadius: 3.15, canHigh: 11, capacitor: Object.freeze([rowAt(4), columnAt(5) - 1.7]),
  pins: Object.freeze({ EN: pin(-1, 5), M0: pin(-1, 6), M1: pin(-1, 7), M2: pin(-1, 8), RST: pin(-1, 9), SLP: pin(-1, 10), STEP: pin(-1, 11), DIR: pin(-1, 12), VMOT: pin(1, 5), GND: pin(1, 6), B2: pin(1, 7), B1: pin(1, 8), A1: pin(1, 9), A2: pin(1, 10), FLT: pin(1, 11), GND2: pin(1, 12) }) });
// The controller sits along its board, one row off the middle, its USB socket on the left and its digital side at the back.
const DIGITAL = ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX', 'TX'], ANALOGUE = ['D13', '3V3', 'B0', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'VBUS', 'B1', 'GND', 'VIN'];
export const CONTROLLER = Object.freeze({ long: 43.18, wide: 17.78, thick: 1.6, strip: 2.5, digital: -rowAt(1), analogue: rowAt(2), usb: Object.freeze([-22.6, 14.2, 1.27]) });
const HOLE = BOARD.high;
const driverHole = (name, row) => { const { side, column } = DRIVER.pins[name]; return [side * rowAt(row), HOLE, columnAt(column)]; };
const controllerHole = (name, row) => { const j = DIGITAL.indexOf(name); return [columnAt(j + 2), HOLE, -rowAt(row)]; };
const analogueHole = (name, row) => [columnAt(ANALOGUE.indexOf(name) + 2), HOLE, rowAt(row)];
// The converter's four screws, left to right with the screws towards the viewer.
const CONVERTER = { IN_PLUS: -16.8, IN_MINUS: -5.6, OUT_MINUS: 5.6, OUT_PLUS: 16.8 }, screwAt = (name) => [CONVERTER[name], 8.3, 22.6];
// The supply's seven screws, on a strip of their own (the package has a plain block there, under the blue end cover): 7 is the one at the
// case's low edge, where the red lead goes in on the machine.
export const TERMINALS = Object.freeze({ pitch: 9.5, first: 8.75, long: 69, deep: 14.6, high: 11.4 });
const FUSE_END = 15.6; // half its length

// ---- the machine's own parts that go to the plane ----
// nodes; the movement they ride on; a middle, mm, of the underside they lie on; the way their axes turn on the plane (images of x, y and z).
const FLAT = [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], FACE_UP = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], AS_IS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const yaw = (degrees) => { const c = Math.cos(degrees * DEG), s = Math.sin(degrees * DEG); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }; // about up
const LEAN = Math.atan2(0.1308, 0.9914), LENS_UP = [[1, 0, 0], [0, -Math.sin(LEAN), -Math.cos(LEAN)], [0, Math.cos(LEAN), -Math.sin(LEAN)]];
const motor = (side, x) => ({ nodes: [`motor_caps_${side}`, `motor_core_${side}`, `motor_shaft_${side}`, `coupling_${side}`, `coupling_grubs_${side}`], ride: 'fixed', middle: [x, 11.8, 146.5], axes: AS_IS, turns: [`motor_shaft_${side}`, `coupling_${side}`, `coupling_grubs_${side}`], by: 'turnY' });
export const LAID = Object.freeze({
  supply: { nodes: ['supply_case', 'supply_board', 'supply_coils', 'supply_capacitors', 'supply_shade', 'supply_label'], ride: 'fixed', middle: [262.6, 55.3, 78], axes: FLAT },
  stop: { nodes: ['stop_box', 'stop_collar', 'stop_box_holes', 'stop_box_shade', 'stop_cap'], ride: 'fixed', middle: [132.4, 6.8, 75.4], axes: AS_IS },
  main_fuse: { nodes: ['fuse_holder'], ride: 'fixed', middle: [160, 6.8, 113.4], axes: yaw(-46.85) },
  motor_left: motor('left', 94.5), motor_right: motor('right', 435.43),
  motor_x: { nodes: ['cross_motor_caps', 'cross_motor_core', 'cross_motor_shaft', 'motor_pulley'], ride: 'gantry', middle: [22.1, 216, 134.5], axes: FACE_UP, turns: ['cross_motor_shaft', 'motor_pulley'], by: 'turnX' },
  sensor: { nodes: ['sensor_body', 'sensor_lenses'], ride: 'pan', middle: [195.8, 131.96, 194.4], axes: LENS_UP },
  switch_height: { nodes: ['height_switch', 'height_switch_foot', 'height_lever'], ride: 'fixed', middle: [26.85, 90.3, 136.8], axes: FLAT },
  switch_across: { nodes: ['across_switch', 'across_switch_foot', 'across_lever'], ride: 'fixed', middle: [119.5, 84.8, 172.75], axes: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]] },
  start_button: { nodes: ['push_button'], ride: 'fixed', middle: [198, 146.8, 24], axes: AS_IS },
});

// ---- a line of points with round corners, as rings along it ----
// ends: what an end of a wire is, from its very end inwards: [as far as this from the end, radius, colour], where null keeps the wire's own.
const METAL = '#c9ccce', DARK = '#1c1d1f';
const ENDS = {
  hole: [[3.4, 0.42, METAL]],                       // a bare solid end in a breadboard's hole
  power: [[4.2, 0.5, METAL], [10.5, 0.95, null]],   // the same on a thick lead: the end between the hole and the thick part is thinner
  usb: [[1.6, 1.15, METAL], [11, 1.25, '#e4e4e0']], // a plug
  screw: [[5, 0.85, METAL]], boot: [[5.5, 1.35, DARK]], plain: [],
};
const FILLET = 5, ARC = 4; // corner radius, mm; steps to a corner
function rounded(points, fillet) {
  const out = [points[0]], away = (a, b) => { const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d); return [d.map((v) => v / (l || 1)), l]; };
  for (let i = 1; i + 1 < points.length; i++) {
    const [back, l0] = away(points[i], points[i - 1]), [on, l1] = away(points[i], points[i + 1]), turn = Math.acos(Math.max(-1, Math.min(1, -back.reduce((s, v, k) => s + v * on[k], 0))));
    if (turn < 0.02) continue;
    const reach = Math.min(fillet * Math.tan(turn / 2), 0.49 * l0, 0.49 * l1), from = points[i].map((v, k) => v + back[k] * reach), to = points[i].map((v, k) => v + on[k] * reach), steps = Math.max(2, Math.round(ARC * turn / (Math.PI / 2)));
    for (let k = 0; k <= steps; k++) { const t = k / steps, w = Math.cos(turn / 2), a = (1 - t) * (1 - t), b = 2 * t * (1 - t) * w, c = t * t, sum = a + b + c; out.push(points[i].map((v, n) => (a * from[n] + b * v + c * to[n]) / sum)); } // (a true arc)
  }
  out.push(points.at(-1));
  return out;
}
// The rings of one run: { s: how far along, p: middle, r, tint: a colour or null, n, b: the ring's own axes }.
function ringsOf({ points, radius, ends: [first, last], fillet = FILLET }) {
  const line = rounded(points, fillet), at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(...line[i].map((v, k) => v - line[i - 1][k])));
  const long = at.at(-1), list = line.map((p, i) => ({ s: at[i], p }));
  const on = (s) => { let i = 1; while (i < line.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return lerp(line[i - 1], line[i], t); };
  const zones = [...ENDS[first].map(([to, r, tint], k) => ({ from: k ? ENDS[first][k - 1][0] : 0, to, r, tint })), ...ENDS[last].map(([to, r, tint], k) => ({ from: long - to, to: long - (k ? ENDS[last][k - 1][0] : 0), r, tint }))];
  const zone = (s) => zones.find(({ from, to }) => s > from && s < to), cuts = [...new Set(zones.flatMap(({ from, to }) => [from, to]))].filter((s) => s > 0.01 && s < long - 0.01);
  const rings = [];
  for (const { s, p } of list) if (!cuts.some((c) => Math.abs(c - s) < 0.05)) rings.push({ s, p, side: s < long / 2 ? 1e-6 : -1e-6 });
  for (const s of cuts) rings.push({ s, p: on(s), side: -1e-3 }, { s, p: on(s), side: 1e-3 });
  rings.sort((a, b) => a.s + a.side - b.s - b.side);
  for (const ring of rings) { const z = zone(ring.s + ring.side); ring.r = z ? (z.r === null ? radius : z.r) * (z.r > 1.2 ? radius / 0.8 : 1) : radius; ring.tint = z ? z.tint : null; }
  // the rings' axes, carried along without a twist
  const way = rings.map((ring, i) => { let a = i, b = i; while (a > 0 && ring.s - rings[a].s < 1e-3) a--; while (b < rings.length - 1 && rings[b].s - ring.s < 1e-3) b++; const d = rings[b].p.map((v, k) => v - rings[a].p[k]), l = Math.hypot(...d) || 1; return d.map((v) => v / l); });
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  let n = unit(cross(way[0], Math.abs(way[0][2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]));
  rings.forEach((ring, i) => { const t = way[i], d = n.reduce((s, v, k) => s + v * t[k], 0); n = unit(n.map((v, k) => v - d * t[k])); ring.n = n; ring.b = cross(t, n); });
  return { rings, long, on, line, at };
}

// ---- the nets ----
// Colours: the wiring drawing's, but for the sensor's two data leads, which a photograph shows green and white.
const RED = '#c8252b', BLACK = '#232427', ORANGE = '#e07a1c', BROWN = '#6b3d22', BLUE = '#1f4ea8', GREEN = '#1d7f4e', WHITE = '#dcdcd7';
export const THICK = 1.4, THIN = 0.8;
// When a net grows, on the circuit's own clock (seconds; the beat maps its time to it): the first parts are there at 1.3.
export const CLOCK = Object.freeze({ parts: 1.3, done: 6.2 });
// name: [colour, radius, its window on the clock, more]. more.cut: its stretch of the line that goes dead behind the stop, 0 to 1 from the stop on;
// more.pulse: which channel moves pulses along it; more.level: its one change of level.
export const NETS = Object.freeze({
  supply_fuse: [RED, THICK, [1.3, 1.5]], fuse_stop: [RED, THICK, [1.55, 1.7]], stop_fuses: [RED, THICK, [1.75, 2.25], { cut: [0, 0.5] }],
  motor_supply_1: [RED, THICK, [2.35, 2.55], { cut: [0.5, 0.6] }], motor_supply_2: [RED, THICK, [2.35, 2.55], { cut: [0.5, 0.6] }], motor_supply_3: [RED, THICK, [2.35, 2.55], { cut: [0.5, 0.6] }],
  motor_ground: [BLACK, THICK, [1.4, 2.7]], converter_supply: [RED, THICK, [2.5, 2.95]], converter_ground: [BLACK, THICK, [2.55, 3.0]],
  sensor_supply: [RED, THIN, [2.95, 3.3]], sensor_ground: [BLACK, THIN, [2.95, 3.3]],
  usb: [WHITE, 1.9, [3.1, 3.5]], logic_supply: [RED, THIN, [3.3, 4.2]], logic_ground: [BLACK, THIN, [3.4, 4.3]],
  start_leads: [GREEN, THIN, [3.7, 4.1]], switch_across_leads: [BLACK, THIN, [3.8, 4.25]], switch_height_leads: [BLACK, THIN, [3.9, 4.4]],
  step_3: [ORANGE, THIN, [4.5, 5.0], { pulse: 'pulseX' }], dir_3: [BROWN, THIN, [4.6, 5.1], { level: true }], step_2: [ORANGE, THIN, [4.7, 5.3], { pulse: 'pulseY' }], dir_2: [BROWN, THIN, [4.8, 5.4], { level: true }], step_1: [ORANGE, THIN, [4.7, 5.3], { pulse: 'pulseY' }], dir_1: [BROWN, THIN, [4.8, 5.4], { level: true }],
  sensor_out: [GREEN, THIN, [5.2, 5.6], { pulse: 'data' }], sensor_in: [WHITE, THIN, [5.25, 5.65]],
  ...Object.fromEntries([1, 2, 3].flatMap((k) => [[`coil_a_${k}`, [BLUE, THIN, [5.6, 6.0], { cut: [0.6, 1] }]], [`coil_b_${k}`, [GREEN, THIN, [5.7, 6.1], { cut: [0.6, 1] }]]])),
});
export const WIRES = Object.freeze(Object.keys(NETS).map((name) => `wire_${name}`));
// Which driver moves which motor, by the pin numbers in the drawing and in the program: 1 the left Y motor, 2 the right one, 3 the X motor.
const PINS = { 1: ['D3', 'D2'], 2: ['D7', 'D6'], 3: ['D5', 'D4'] }, MOTOR = { 1: 'motor_left', 2: 'motor_right', 3: 'motor_x' };

// ---- the layouts ----
// A place: { at: [u, v, h], turn: degrees about up }. A board's own point there.
const turnedBy = ([x, y, z], degrees = 0) => { const c = Math.cos(degrees * DEG), s = Math.sin(degrees * DEG); return [c * x + s * z, y, c * z - s * x]; };
const inPlace = ({ at, turn }, point) => { const [x, y, z] = turnedBy(point, turn); return [at[0] + x, at[1] + z, at[2] + y]; };
const above = ([u, v], h) => [u, v, h]; // a point over another one
// From the left: driver 2, driver 3 and driver 1, so that the controller's step and direction leads reach their boards without crossing.
const ORDER = [2, 3, 1];

// A feed that ends on a rail and the rail's branches, each beginning on it: the outermost one on either side is one wire with the rail.
const treeOf = (add) => (net, feed, ends, more, branches) => {
  const at = feed.at(-1), of = (side) => branches.filter(({ points: [p] }) => side * (p[0] - at[0]) > 0.5).sort((a, b) => side * (b.points[0][0] - a.points[0][0])), out = [of(-1)[0], of(1)[0]];
  if (out[0] && out[1]) { add(net, feed, ends, more); for (const far of out) add(net, [at, ...far.points], ['plain', far.end], { off: 'on', ...far.more }); }
  else { const far = out[0] || out[1]; add(net, [...feed, ...far.points], [ends[0], far.end], { ...more, ...far.more }); }
  for (const branch of branches) if (!out.includes(branch)) add(net, branch.points, ['plain', branch.end], { off: 'on', ...branch.more });
};

function flatLayout(tall) {
  const pitch = tall ? 86 : 124, u0 = tall ? 2 : -12, V = tall ? 0 : 15; // the boards' distance, the middle one's place, their middle's depth
  const places = {}, U = {};
  ORDER.forEach((k, i) => {
    const u = u0 + (i - 1) * pitch; U[k] = u;
    places[`driver_${k}`] = places[`links_${k}`] = { at: [u, V, 0], turn: 0 };
    places[MOTOR[k]] = { at: tall ? [u + 2.5, V + 76, 0] : [u + 56, V + 3, 0], turn: 0 };
    places[`fuse_${k}`] = { at: [u + rowAt(2), V - 46, 0], turn: 0 };
  });
  const front = V + BOARD.long / 2, F = tall ? V + 101 : front + 4.5; // where the lanes between drivers and controller begin
  const LANE = { ground: F, supply: F + 4, back: F + 9, front: F + 13 }, C = [u0 - 22, F + 40.5]; // (the middle driver's leads go straight back from the controller)
  places.controller = { at: [...C, 0], turn: 0 };
  const row = C[1] + 5;
  places.start_button = { at: [C[0] - (tall ? 46 : 52), row, 0], turn: 0 }; places.switch_across = { at: [C[0] - (tall ? 72 : 84), row, 0], turn: 0 }; places.switch_height = { at: [C[0] - (tall ? 98 : 116), row, 0], turn: 0 };
  places.sensor = { at: [tall ? u0 + 84 : u0 + 100, C[1] - 2, 0], turn: 0 };
  // the power row
  const bus = { plus: V - 74.5, minus: V - 68 }, sv = tall ? V - 141 : V - 131, su = tall ? -55 : -98;
  places.supply = { at: [su, sv, 0], turn: 0 };
  const screw = (n) => [su + 82 - 5.2, sv - 48.5 + TERMINALS.first + (7 - n) * TERMINALS.pitch, 8.4];
  places.terminals = { at: [su + 82 - 8.4, sv - 48.5 + TERMINALS.first + 3 * TERMINALS.pitch, 5.3], turn: 0 };
  if (tall) { places.main_fuse = { at: [49.5, screw(7)[1], 0], turn: 180 }; places.stop = { at: [107, sv - 26, 0], turn: 0 }; places.converter = { at: [111, sv + 32, 0], turn: -90 }; }
  else { places.main_fuse = { at: [16, screw(7)[1], 0], turn: 180 }; places.stop = { at: [88, sv - 24, 0], turn: 0 }; places.converter = { at: [169, sv - 1, 0], turn: 0 }; }

  // ---- the wires: every run a line of corners, each net at a height of its own where it passes another ----
  const runs = {}, add = (net, points, ends, more = {}) => { (runs[net] ||= []).push({ points, ends, ...more }); }, D = (k, name, r) => inPlace(places[`driver_${k}`], driverHole(name, r)), dig = (name, r) => inPlace(places.controller, controllerHole(name, r)), ana = (name, r) => inPlace(places.controller, analogueHole(name, r)), conv = (name) => inPlace(places.converter, screwAt(name));
  const down = ([u, v]) => [u, v, HOLE - 2.2]; // into the hole
  const LOW = 3, MINUS = 9.5;
  // a rail along the plane, both ways from where its feed ends
  const tree = treeOf(add);
  // 12 V to the stop and on to the three small fuses
  const toFuses = ORDER.map((k) => { const u = U[k] + rowAt(2), f = places[`fuse_${k}`].at[1]; return { points: [[u, bus.plus, LOW], [u, bus.plus + 5, LOW], [u, f - FUSE_END + 1, 4.8]], end: 'plain' }; });
  if (tall) {
    const [u, v, h] = screw(7), fu = places.main_fuse.at[0], stopLeft = places.stop.at[0] - 29.1, stopV = places.stop.at[1];
    add('supply_fuse', [[u, v, h], [u + 7, v, h], [fu - 18, v, 6]], ['screw', 'plain']);
    add('fuse_stop', [[fu + 18, v, 6], [fu + 22, v, 7], [stopLeft - 4, v, 14], [stopLeft + 2, v, 15]], ['plain', 'plain']);
    const lane = stopLeft - 9;
    tree('stop_fuses', [[stopLeft + 2, stopV + 6, 15], [lane, stopV + 6, 15], [lane, sv + 40, 16], [lane, bus.plus, LOW]], ['plain', 'plain'], {}, toFuses);
  } else {
    const [u, v, h] = screw(7), fu = places.main_fuse.at[0], stopLeft = places.stop.at[0] - 29.1, [cu, cv] = places.stop.at;
    add('supply_fuse', [[u, v, h], [u + 10, v, h], [fu - 19, v, 6]], ['screw', 'plain']);
    add('fuse_stop', [[fu + 19, v, 6], [fu + 25, v, 7], [stopLeft - 6, v, 14], [stopLeft + 2, v, 15]], ['plain', 'plain']);
    tree('stop_fuses', [[cu + 4, cv + 19, 14.7], [cu + 4, cv + 26, 16], [cu + 4, bus.plus - 13, 16], [cu + 4, bus.plus, LOW]], ['plain', 'plain'], {}, toFuses);
  }
  for (const k of ORDER) { const u = U[k] + rowAt(2), f = places[`fuse_${k}`].at[1], hole = D(k, 'VMOT', 2); add(`motor_supply_${k}`, [[u, f + FUSE_END - 1, 4.8], [u, V - 28.4, 4.9], [u, V - 24.2, 12], [u, V - 17, 15.6], [u, hole[1], 15.6], down(hole)], ['plain', 'power'], { fillet: 4.6 }); }
  { // supply minus: the fifth screw feeds the ground pin beside every driver's motor supply, the fourth and sixth screws the converter
    const [u5, v5, h] = screw(5), lane = tall ? su + 82 + 8.5 : -9;
    tree('motor_ground', [[u5, v5, h], [lane, v5, MINUS + 0.3], [lane, bus.minus, MINUS]], ['screw', 'plain'], {}, ORDER.map((k) => { const g = D(k, 'GND', 3), side = U[k] + 24; return { points: [[side, bus.minus, MINUS], [side, g[1], MINUS + 5.5], [g[0] + 1, g[1], MINUS + 5.5], down(g)], end: 'power', more: { fillet: 3.4 } }; }));
    const [u6, v6] = screw(6), [u4, v4] = screw(4), inPlus = conv('IN_PLUS'), inMinus = conv('IN_MINUS');
    if (tall) {
      add('converter_supply', [[u6, v6, h], [u6 + 9, v6, h], [u6 + 16.7, v6, 5], [u6 + 16.7, inPlus[1], 5], [inPlus[0] - 9, inPlus[1], 5], [inPlus[0] - 4, inPlus[1], 7.9], inPlus], ['screw', 'screw']);
      add('converter_ground', [[u4, v4, h], [u4 + 8.4, v4, h], [u4 + 8.4, inMinus[1], LOW], [inMinus[0] - 9, inMinus[1], LOW], [inMinus[0] - 4, inMinus[1], 7.9], inMinus], ['screw', 'screw']);
    } else {
      const a = inPlus[1] + 14, b = inPlus[1] + 8;
      add('converter_supply', [[u6, v6, h], [u6 + 9, v6, h], [6, v6, LOW], [6, b, LOW], [inPlus[0], b, LOW], [inPlus[0], inPlus[1] + 4, 7.9], inPlus], ['screw', 'screw']);
      add('converter_ground', [[u4, v4, h], [u4 + 7, v4, h], [-1.5, v4, LOW], [-1.5, a, LOW], [inMinus[0], a, LOW], [inMinus[0], inMinus[1] + 5, 7.9], inMinus], ['screw', 'screw']);
    }
    // 5 V and ground to the sensor, down the right side
    const plus = conv('OUT_PLUS'), minus = conv('OUT_MINUS'), s = places.sensor.at, right = tall ? [131, 135.5] : [205, 210], end = s[0] + 21, lanes = [s[1] - 3.5, s[1] + 1.5];
    if (tall) {
      const f = bus.plus + 3.3; // (over the rail of the 12 V, beside the one of the ground)
      add('sensor_ground', [minus, [minus[0] - 4, minus[1], 8], [minus[0] - 11, minus[1], 6.5], [minus[0] - 11, f, 6.5], [right[0], f, 6.5], [right[0], lanes[0], 6.5], [end - 1, lanes[0], 7]], ['screw', 'boot']);
      add('sensor_supply', [plus, [plus[0] - 4, plus[1], 8], [plus[0] - 7.5, plus[1], 6.5], [plus[0] - 7.5, f - 3.4, 6.5], [right[1], f - 3.4, 6.5], [right[1], lanes[1], 6.5], [end + 8, lanes[1], 7], [end - 1, lanes[1], 7]], ['screw', 'boot']);
    } else {
      const a = plus[1] + 14, b = plus[1] + 8;
      add('sensor_ground', [minus, [minus[0], minus[1] + 5, 7.9], [minus[0], a, 6], [right[0], a, 6], [right[0], lanes[0], 6], [end + 8, lanes[0], 7], [end - 1, lanes[0], 7]], ['screw', 'boot']);
      add('sensor_supply', [plus, [plus[0], plus[1] + 4, 7.9], [plus[0], b, LOW], [right[1], b, LOW], [right[1], lanes[1], LOW], [end + 8, lanes[1], 7], [end - 1, lanes[1], 7]], ['screw', 'boot']);
    }
  }
  { // logic: ground round the controller's right end, 3.3 V round its left end, then along the drivers; a lead back to every board
    const g = ana('GND', 4), p = ana('3V3', 4), round = C[1] + BOARD.wide / 2 + 5, gu = C[0] + 29, pu = C[0] - 29;
    const grounds = [], supplies = [], seconds = [];
    for (const k of ORDER) {
      const u = U[k], en = D(k, 'M0', 4), low = D(k, 'GND2', 3), rst = D(k, 'RST', 4);
      grounds.push({ points: [[u - 31, LANE.ground, LOW], [u - 31, en[1], LOW], [u - 24.5, en[1], 7], [u - 19.5, en[1], 13], [en[0], en[1], 13], down(en)], end: 'hole', more: { fillet: 3 } });
      if (tall) seconds.push([[u - 31, front + 5, LOW], [low[0], front + 5, LOW], [low[0], front + 2.2, 7], [low[0], front + 1, 13], [low[0], low[1], 13], down(low)]);
      else grounds.push({ points: [[low[0], LANE.ground, LOW], [low[0], front + 2.2, 7], [low[0], front + 1, 13], [low[0], low[1], 13], down(low)], end: 'hole', more: { fillet: 2 } });
      supplies.push({ points: [[u - 27.5, LANE.supply, 6.5], [u - 27.5, rst[1], 6.5], [u - 23, rst[1], 9], [u - 19.5, rst[1], 13], [rst[0], rst[1], 13], down(rst)], end: 'hole', more: { fillet: 3 } });
    }
    tree('logic_ground', [down(g), above(g, 12), [g[0], round, 12], [g[0], round, 1.6], [gu, round, 1.6], [gu, LANE.ground, LOW]], ['hole', 'plain'], { fillet: 3 }, grounds);
    for (const points of seconds) add('logic_ground', points, ['plain', 'hole'], { off: 'on', fillet: 2.4 });
    tree('logic_supply', [down(p), above(p, 12), [p[0], round, 12], [p[0], round, 1.6], [pu, round, 1.6], [pu, LANE.supply + 9, 1.6], [pu, LANE.supply, 6.5]], ['hole', 'plain'], { fillet: 3 }, supplies);
    for (const k of ORDER) {
      const u = U[k];
      // step and direction
      const [stepPin, dirPin] = PINS[k], s = dig(stepPin, 4), d = dig(dirPin, 4), S1 = D(k, 'STEP', 4), D1 = D(k, 'DIR', 4), H = 10, su1 = u - 24, du = u - 20.6;
      const lane = k === 2 ? [LANE.front, LANE.back] : [LANE.back, LANE.front], over = k === 2 ? 13 : H, to = (hole, side) => [[side, hole[1], H], [u - 18.6, hole[1], 13], [hole[0], hole[1], 13], down(hole)];
      if (k === 3) { add('step_3', [down(s), above(s, 13), [s[0], LANE.front + 2, 13], [s[0], LANE.front, H], [su1, LANE.back, H], ...to(S1, su1)], ['hole', 'hole'], { fillet: 3 }); add('dir_3', [down(d), above(d, 13), [d[0], LANE.front + 2, 13], [d[0], LANE.front, H], [du, LANE.back, H], ...to(D1, du)], ['hole', 'hole'], { fillet: 3 }); }
      else { add(`step_${k}`, [down(s), above(s, 13), [s[0], lane[0] + 3.4, 13], [s[0], lane[0], H], [su1, lane[0], H], ...to(S1, su1)], ['hole', 'hole'], { fillet: 3 }); add(`dir_${k}`, [down(d), above(d, 13), ...(k === 2 ? [] : [[d[0], lane[1] + 3.4, 13]]), [d[0], lane[1], over], [du, lane[1], over], ...to(D1, du)], ['hole', 'hole'], { fillet: 3 }); }
      // the two coils of each motor
      const [mu, mv] = places[MOTOR[k]].at;
      ['A1', 'A2'].forEach((name, i) => coil(`coil_a_${k}`, k, name, tall ? 2 + i : 2 + i, mu, mv)); ['B2', 'B1'].forEach((name, i) => coil(`coil_b_${k}`, k, name, i, mu, mv));
    }
    function coil(net, k, name, i, mu, mv) {
      const hole = D(k, name, 4), u = U[k];
      if (tall) { const lane = u + 34.4 - 2.7 * i, v = mv + 1 - 3 * i; add(net, [down(hole), above(hole, 13), [u + 19.5, hole[1], 13], [lane, hole[1], 8], [lane, v, 8], [mu + 20.4, v, 8]], ['hole', 'boot'], { fillet: 3 }); }
      else { const v = mv - 5.6 + 3.2 * i; add(net, [down(hole), above(hole, 13), [u + 19.5, hole[1], 13], [u + 26, hole[1] + (v - hole[1]) * 0.6, 9], [mu - 24, v, 8], [mu - 20.4, v, 8]], ['hole', 'boot'], { fillet: 3 }); }
    }
    // the start button and the two home switches: a lead to its pin, and a red one from the 3.3 V rail, as the published wiring drawing has them
    [['start_leads', 'D11', 'start_button', 2], ['switch_across_leads', 'D10', 'switch_across', 3], ['switch_height_leads', 'D8', 'switch_height', 4]].forEach(([net, name, part, r], i) => {
      const s = dig(name, 4), rail = C[0] - 29, side = C[1] - rowAt(r), [pu, pv] = places[part].at, edge = C[0] - BOARD.long / 2, back = pv - 5, lane = C[1] - 17.5 - 3.1 * i, gap = part === 'start_button' ? 2.6 : 5, up = 14 + 2 * i;
      add(net, [down(s), above(s, up), [s[0], lane, up], [edge - 2, lane, up], [edge - 12, lane, 10], [pu + gap, lane, 10], [pu + gap, back - 4, 9.5], [pu + gap, back - 1.5, 4], [pu + gap, back + 1, 3]], ['hole', 'boot'], { fillet: 2.6 });
      add('logic_supply', [[rail, side, 1.6], [rail - 5, side, 4], [pu - gap, side, 4], [pu - gap, back - 1.5, 3], [pu - gap, back + 1, 3]], ['plain', 'boot'], { off: 'on', fillet: 2 });
    });
    // the sensor's two data leads
    const s = places.sensor.at, rx = dig('RX', 3), tx = dig('TX', 4), end = s[0] - 21, edge = C[0] + BOARD.long / 2;
    add('sensor_out', [[end + 1, s[1] + 1.5, 7], [end - 8, s[1] + 1.5, 7], [edge + 12, rx[1], 10], [edge + 3, rx[1], 14.5], above(rx, 14.5), down(rx)], ['boot', 'hole'], { fillet: 3 });
    add('sensor_in', [down(tx), above(tx, 12.5), [edge + 3, tx[1], 12.5], [edge + 12, tx[1], 10], [end - 8, s[1] - 3.5, 7], [end + 1, s[1] - 3.5, 7]], ['hole', 'boot'], { fillet: 3 });
    // USB
    const usb = [C[0] + CONTROLLER.usb[0], C[1] + CONTROLLER.usb[2], CONTROLLER.usb[1]], way = C[1] + (tall ? 25 : 22);
    add('usb', [[usb[0] + 0.4, usb[1], usb[2]], [usb[0] - 11, usb[1], usb[2]], [usb[0] - 17, usb[1], usb[2] - 1], [usb[0] - 19, usb[1] + 11, 4], [usb[0] - 26, way, 2.2], [tall ? -124 : -178, way, 2.2]], ['usb', 'plain'], { fillet: 9 });
  }
  return { places, runs, frame: PLANE };
}
// ---- inside the electronics box: everything stuck to the inside of its plain front wall and facing the back fan ----
// Seen from the fan: u to the right (the CAD's -x), v down (its -y), h from the wall towards the fan (its -z). The wires' ways are schematic;
// the motors' leads, the two home switches' and the USB lead are not drawn here. A lead that leaves the box ends just inside its side opening.
function boxLayout() {
  const places = { controller: { at: [48, 10, 0], turn: 0 }, converter: { at: [-35, 13, 0], turn: 0 }, fuse_1: { at: [50, 40.9, 0], turn: 90 }, fuse_2: { at: [50, 50.5, 0], turn: 90 }, fuse_3: { at: [50, 60.1, 0], turn: 90 } }, X = { 1: 48, 2: 0, 3: -48 }, V = -42;
  for (const k of [1, 2, 3]) places[`driver_${k}`] = places[`links_${k}`] = { at: [X[k], V, 0], turn: 90 };
  const runs = {}, add = (net, points, ends, more = {}) => { (runs[net] ||= []).push({ points, ends, fillet: 3, ...more }); }, on = { off: 'on' };
  const D = (k, name, r) => inPlace(places[`driver_${k}`], driverHole(name, r)), dig = (name, r) => inPlace(places.controller, controllerHole(name, r)), ana = (name, r) => inPlace(places.controller, analogueHole(name, r)), conv = (name) => inPlace(places.converter, screwAt(name)), down = ([u, v]) => [u, v, HOLE - 2.2];
  const tree = treeOf(add), SIDE = 73.4;
  add('stop_fuses', [[SIDE, 46, 14], [70, 46, 14], [70, 46, 5]], ['plain', 'plain']);
  add('stop_fuses', [[70, 46, 5], [70, 40.9, 5], [64, 40.9, 4.8]], ['plain', 'plain'], on); add('stop_fuses', [[70, 46, 5], [70, 50.5, 5], [70, 60.1, 5], [64, 60.1, 4.8]], ['plain', 'plain'], on); add('stop_fuses', [[70, 50.5, 5], [64, 50.5, 4.8]], ['plain', 'plain'], on);
  // From each small fuse, and from the supply's minus, up the gap between the converter and the controller: driver 3's lead on the left, then the
  // ground, driver 2's and driver 1's, each turning off a little further up than the one to its left, so that none has to cross another.
  const OVER = 25.6;
  [[1, 19.5, -18], [2, 15.8, -22], [3, 8.4, -14.6]].forEach(([k, lane, turnAt]) => { const hole = D(k, 'VMOT', 2), f = places[`fuse_${k}`].at[1], up = X[k] - 18.2; add(`motor_supply_${k}`, [[36, f, 4.8], [lane, f, 4.8], [lane, 29, 4.8], [lane, 3, OVER], [lane, turnAt, OVER], [up, turnAt, OVER], [up, hole[1], OVER], [up + 1, hole[1], 16], [hole[0], hole[1], 15], down(hole)], ['plain', 'power']); });
  tree('motor_ground', [[SIDE, 41, 14], [70, 41, 14], [66, 32.6, 8.3], [12.1, 32.6, 8.3], [12.1, 29, 8.3], [12.1, 3, OVER], [12.1, -18.3, OVER], [-24, -18.3, OVER], [-24, -55, OVER], [-24, -61.1, 20], [-24, -61.1, 9]], ['plain', 'plain'], {},
    [1, 2, 3].map((k) => { const g = D(k, 'GND', 3); return { points: [[g[0], -61.1, 9], [g[0], -61.1, 14.5], [g[0], g[1] - 1, 14.5], down(g)], end: 'power', more: { fillet: 2 } }; }));
  // the converter's four leads, in and out at the box's right opening as one looks at the scanner
  [['converter_supply', 'IN_PLUS', 44], ['converter_ground', 'IN_MINUS', 48], ['sensor_ground', 'OUT_MINUS', 52], ['sensor_supply', 'OUT_PLUS', 56]].forEach(([net, name, lane], i) => { const c = conv(name), line = [[-SIDE, lane, 12], [-66, lane, 5], [c[0], lane, 5], [c[0], c[1] + 4, 7.9], c]; add(net, i < 2 ? line : line.reverse(), i < 2 ? ['plain', 'screw'] : ['screw', 'plain']); });
  // logic: ground round the controller's right end, 3.3 V round its left end, then between the two rows of boards
  const g = ana('GND', 4), p = ana('3V3', 4);
  tree('logic_ground', [down(g), above(g, 13), [71, g[1], 13], [71, -21.6, 13], [66, -21.6, 10.4]], ['hole', 'plain'], {}, [1, 2, 3].flatMap((k) => { const en = D(k, 'M0', 4), low = D(k, 'GND2', 3), beside = X[k] + 13;
    return [{ points: [[en[0], -21.6, 10.4], [en[0], -21.6, 12.6], [en[0], en[1], 12.6], down(en)], end: 'hole', more: { fillet: 1 } }, { points: [[beside, -21.6, 10.4], [beside, low[1], 11], [low[0], low[1], 11.5], down(low)], end: 'hole', more: { fillet: 2 } }]; }));
  tree('logic_supply', [down(p), above(p, 12.4), [22.6, p[1], 12.4], [22.6, -18.9, 12.4]], ['hole', 'plain'], {}, [1, 2, 3].map((k) => { const rst = D(k, 'RST', 4); return { points: [[rst[0], -18.9, 12.4], [rst[0], -18.9, 14.4], [rst[0], rst[1], 14.4], down(rst)], end: 'hole', more: { fillet: 1 } }; }));
  for (const k of [2, 3, 1]) {
    const lane = { 2: [-9.6, -11.8, 19], 3: [-15.2, -17.4, 15.6] }[k]; // (driver 2's pass over driver 3's)
    ['step', 'dir'].forEach((net, i) => { const from = dig(PINS[k][i], 4), to = D(k, net.toUpperCase(), 4); add(`${net}_${k}`, lane ? [down(from), above(from, lane[2]), [from[0], lane[i], lane[2]], [to[0], lane[i], lane[2]], [to[0], to[1], lane[2]], down(to)] : [down(from), above(from, 15), above(to, 15), down(to)], ['hole', 'hole'], { fillet: 2 }); });
  }
  // the sensor's two data leads down the same gap and out with its supply; the start button's up past the first driver
  [['sensor_out', 'RX', 3, 4.6, 63.5, -6.6], ['sensor_in', 'TX', 4, 1.6, 60, -8.8]].forEach(([net, name, r, lane, low, way], i) => { const h = 21.6, c = dig(name, r), line = [down(c), above(c, h), [c[0], way, h], [lane, way, h], [lane, 14, 5], [lane, low, 5], [-66, low, 5], [-SIDE, low, 12]]; add(net, i ? line : line.reverse(), i ? ['hole', 'plain'] : ['plain', 'hole']); });
  const s = dig('D11', 4), v33 = ana('3V3', 3);
  add('start_leads', [down(s), above(s, 25), [s[0], -1, 25], [68.6, -1, 25], [68.6, -40, 25], [68.6, -52, 34], [65.7, -59, 42.4], [65.7, -62.7, 42.4]], ['hole', 'plain']);
  add('start_leads', [down(v33), above(v33, 27.4), [v33[0], 3, 27.4], [71.4, 3, 27.4], [71.4, -40, 27.4], [71.4, -52, 34], [68.3, -59, 42.4], [68.3, -62.7, 42.4]], ['hole', 'plain'], { tint: RED });
  return { places, runs, frame: WALL };
}
const WALL = Object.freeze({ origin: Object.freeze([265, 78, 66.4]), axes: Object.freeze([[-1, 0, 0], [0, -1, 0], [0, 0, -1]]) });
// The plane's origin and axes in the CAD's millimetres: u to the right, v towards the viewer, h up.
const PLANE = Object.freeze({ origin: Object.freeze([265, 0, 190]), axes: Object.freeze([[1, 0, 0], [0, 0, 1], [0, 1, 0]]) });
// A layout's point in the CAD's millimetres.
export const inFrame = ({ origin, axes }, [u, v, h = 0]) => [0, 1, 2].map((k) => origin[k] + u * axes[0][k] + v * axes[1][k] + h * axes[2][k]);
export const onPlane = (point) => inFrame(PLANE, point);

// Every net's rings in a layout, with how far each run is from its source: `off` is where its first point lies on the runs before it.
function wired({ places, runs, frame }) {
  const nets = {};
  for (const [name, [colour, radius, at, more = {}]] of Object.entries(NETS)) {
    const list = [];
    for (const run of runs[name] || []) {
      const made = ringsOf({ radius, ...run }); let after = 0;
      if (run.off !== undefined) { let near = Infinity; for (const other of list) for (let i = 1; i < other.line.length; i++) { const a = other.line[i - 1], b = other.line[i], d = b.map((v, k) => v - a[k]), l2 = d.reduce((s, v) => s + v * v, 0) || 1, t = clamp01(run.points[0].reduce((s, v, k) => s + (v - a[k]) * d[k], 0) / l2), gap = Math.hypot(...run.points[0].map((v, k) => v - a[k] - t * d[k])); if (gap < near - 1e-6) { near = gap; after = other.after + other.at[i - 1] + t * Math.sqrt(l2); } } if (near > 0.6) throw new Error(`Scanner circuit: a branch of ${name} starts ${near.toFixed(1)} mm beside it.`); }
      list.push({ ...made, after, tint: run.tint || null });
    }
    nets[name] = { name, colour, radius, at, ...more, runs: list, long: Math.max(0, ...list.map((r) => r.after + r.long)) };
  }
  return { places, nets, frame };
}
const made = {};
export const layout = (kind) => made[kind] || (made[kind] = wired(kind === 'box' ? boxLayout() : flatLayout(kind === 'tall')));
export const TALL = typeof matchMedia === 'function' && matchMedia('(max-width: 899px), (max-aspect-ratio: 4/5)').matches; // (as the page's own stylesheet divides them; read once)
export const FLAT_KIND = TALL ? 'tall' : 'wide';

// ---- the channels ----
// laid: the machine's own parts on their way from the machine (0) to the plane (1); circuit: the clock on which the boards and the wires
// come (seconds, CLOCK and NETS); plane: how much of the plane's own parts is there, 0 to 1; live: 1, down to 0 while the motor supply
// goes dead behind the stop; pulseX, pulseY, data: how far the pulses have run along the step leads of driver 3, of drivers 1 and 2, and
// along the sensor's lead (mm); level: the one change on the direction leads; turnX, turnY: the motors' turns on the plane.
export const CIRCUIT_REST = Object.freeze({ laid: 0, circuit: 0, plane: 0, live: 1, pulseX: 0, pulseY: 0, data: 0, level: 0, turnX: 0, turnY: 0 });
export const GAP = 32; // from one pulse to the next, mm

// ---- turning and placing, in the CAD's axes: a move is { q, t }: p -> q p + t ----
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const plus = (a, b) => a.map((v, k) => v + b[k]), minus = (a, b) => a.map((v, k) => v - b[k]), back = ([x, y, z, w]) => [-x, -y, -z, w];
const after = (A, B) => ({ q: times(A.q, B.q), t: plus(turned(A.q, B.t), A.t) }), undo = ({ q, t }) => ({ q: back(q), t: turned(back(q), t.map((v) => -v)) });
const asMove = ({ turn, pivot, shift }) => ({ q: turn, t: minus(plus(pivot, shift), turned(turn, pivot)) });
// The turn whose images of x, y and z these are.
function quatOf([[a, d, g], [b, e, h], [c, f, i]]) {
  const q = a + e + i > 0 ? [h - f, c - g, d - b, 1 + a + e + i] : a > e && a > i ? [1 + a - e - i, b + d, c + g, h - f] : e > i ? [b + d, 1 + e - a - i, f + h, c - g] : [c + g, f + h, 1 + i - a - e, d - b], l = Math.hypot(...q);
  return q.map((v) => v / l);
}
const upBy = (degrees = 0) => [0, Math.sin(degrees * DEG / 2), 0, Math.cos(degrees * DEG / 2)];
const between = (a, b, t) => { let d = a.reduce((s, v, k) => s + v * b[k], 0), to = b; if (d < 0) { d = -d; to = b.map((v) => -v); } const w = Math.acos(Math.min(1, d)), s = Math.sin(w), q = w < 1e-4 ? lerp(a, to, t) : a.map((v, k) => (Math.sin((1 - t) * w) * v + Math.sin(t * w) * to[k]) / s), l = Math.hypot(...q); return q.map((v) => v / l); };
const inModel = ([x, y, z, w]) => [x, -z, y, w], way = ([x, y, z]) => [S * x, -S * z, S * y], ORIGIN = toModel([0, 0, 0]), RAW = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]; // (the kits' own axes are the CAD's)

// ---- the machine's parts on their way to the plane ----
const NODES = new Map(Object.entries(LAID).flatMap(([unit, { nodes }]) => nodes.map((name) => [name, unit])));
export const LAID_NODES = Object.freeze([...NODES.keys()]);
// When each one starts, as a share of the way they all take, and how high it passes over the others, mm: found so that none meets another
// (tools/model-tour/scanner-tour/clearance.mjs looks at every step of it).
export const FLIGHT = {
  wide: { supply: [0, 185], stop: [0, 50], main_fuse: [0.2, 10], motor_left: [0.1, 10], motor_right: [0.8, 50], motor_x: [0.1, 10], sensor: [0, 10], switch_height: [0, 10], switch_across: [0, 10], start_button: [0.2, 10] },
  tall: { supply: [0, 185], stop: [0, 50], main_fuse: [0.8, 220], motor_left: [0.35, 10], motor_right: [0.65, 70], motor_x: [0.35, 10], sensor: [0, 10], switch_height: [0, 10], switch_across: [0, 10], start_button: [0, 10] },
};
const TAKES = 0.6; // how much of the whole each one takes: it is picked up, carried and put down
const soft = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); }, hop = (w) => soft(w / 0.42) * (1 - soft((w - 0.58) / 0.42)), carried = (w) => soft((w - 0.09) / 0.82);
const TARGET = new Map();
function targetOf(unit, kind) {
  const key = `${kind}:${unit}`; let made = TARGET.get(key);
  if (!made) { const { axes } = LAID[unit], { at, turn } = layout(kind).places[unit]; TARGET.set(key, made = { q: times(upBy(turn), quatOf(axes)), c: onPlane(at) }); }
  return made;
}
// Where a part of the machine is while `laid` is above 0: as a move of the CAD's points. `ride` is the movement the part itself rides on.
export function laidMove(name, ride, c, machine, kind = FLAT_KIND) {
  const unit = NODES.get(name), { ride: carrier, middle, turns, by } = LAID[unit], [from0, over] = FLIGHT[kind][unit] || [0, 40], w = clamp01((c.laid - from0 * (1 - TAKES)) / TAKES), e = carried(w), to = targetOf(unit, kind);
  const eased = { ...machine, lift: machine.lift * (1 - e), across: machine.across + ((ride === 'lever_across' ? 60 : 0) - machine.across) * e, tilt: machine.tilt * (1 - e), pan: machine.pan * (1 - e) }; // (its levers let go, its screws and pulley at rest)
  const from = asMove(rideOf(carrier, machine)), q = between(from.q, to.q, e), at = lerp(plus(turned(from.q, middle), from.t), to.c, e); at[1] += over * hop(w);
  let own = after(undo(asMove(rideOf(carrier, eased))), asMove(rideOf(ride, eased)));
  if (turns?.includes(name)) { const a = Math.PI * c[by], axis = unit === 'motor_x' ? [0, 0, Math.sin(a), Math.cos(a)] : [0, Math.sin(a), 0, Math.cos(a)]; own = after({ q: axis, t: minus(middle, turned(axis, middle)) }, own); }
  return after({ q, t: minus(at, turned(q, middle)) }, own);
}
export const isLaid = (name, c) => c.laid > 0 && NODES.has(name);
export function laidPart(part, ride, c, machine) {
  const { q, t } = laidMove(part.name, ride, c, machine), turn = inModel(q);
  return { position: plus(plus(turned(turn, minus(part.position, ORIGIN)), way(t)), ORIGIN), quaternion: times(turn, part.quaternion), visible: true };
}
export const laidPoint = (name, ride, c, machine, point) => { const { q, t } = laidMove(name, ride, c, machine); return plus(plus(turned(inModel(q), minus(point, ORIGIN)), way(t)), ORIGIN); };

// ---- the boards ----
// Tour part: [its place in a layout, when it comes on the circuit's clock]. Several are the same piece of the file.
// (the plane is clear of the machine's own parts by then)
const PIECE = { terminals: ['terminals', 0.8], converter: ['converter', 0.9], fuse_1: ['fuse_1', 1.1], fuse_2: ['fuse_2', 1.0], fuse_3: ['fuse_3', 1.05], driver_1: ['driver_1', 1.1], driver_2: ['driver_2', 0.95], driver_3: ['driver_3', 1.02], links_1: ['links_1', 1.1], links_2: ['links_2', 0.95], links_3: ['links_3', 1.02], controller: ['controller', 1.15] };
export const CIRCUIT_PIECES = Object.freeze(Object.keys(PIECE));
export const CIRCUIT_PARTS = Object.freeze([['terminals', 'terminals'], ['converter', 'converter'], ...[1, 2, 3].flatMap((k) => [[`driver_${k}`, 'driver'], [`links_${k}`, k === 3 ? 'driver_links_fine' : 'driver_links'], [`fuse_${k}`, 'fuse']]), ['controller', 'controller']].map(([name, node]) => Object.freeze({ name, node })));
// The electronics go into their box in one piece: beside it, then behind it, then in (`into`: how far off that is, mm; null when they are not shown).
const wallTurn = (turn) => times(quatOf([WALL.axes[0], WALL.axes[2], WALL.axes[1]]), upBy(turn));
export function circuitPiece(name, c, into) {
  const [key, at] = PIECE[name] || [];
  if (!key) return null;
  if (c.laid > 0) {
    const { at: place, turn } = layout(FLAT_KIND).places[key], u = clamp01((c.circuit - at) / 0.5);
    return u > 0 && c.plane > 0 ? { position: toModel(onPlane([place[0], place[1], place[2] + 16 * (1 - smooth(u))])), quaternion: times(inModel(upBy(turn)), RAW), visible: true, opacity: smooth(u * 1.6) * Math.min(1, c.plane) } : null;
  }
  const place = into && layout('box').places[key];
  return place ? { position: toModel(plus(inFrame(WALL, place.at), into.off)), quaternion: times(inModel(wallTurn(place.turn)), RAW), visible: true, opacity: into.opacity } : null;
}

// ---- the wires, one tour part each: a net's rings in the layout that is shown, drawn as far as it has grown ----
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const DEAD = linear('#b9bcbf'), HIGH = linear('#9a5a34'), SOFT = 14; // (a dead wire is pale grey; a direction lead that has changed its level is lighter; how long the change is, mm)
const growthOf = (net, c) => (c.laid > 0 ? clamp01((c.circuit - net.at[0]) / (net.at[1] - net.at[0])) : 1);
const shownIn = (c) => (c.laid > 0 ? FLAT_KIND : 'box');
export function circuitWire(name, c, into) {
  if (!name.startsWith('wire_') && name !== 'pulses') return null;
  if (name === 'pulses') return c.laid > 0 && c.plane > 0 && c.pulseX + c.pulseY + c.data > 0 ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true } : null;
  const net = layout(shownIn(c)).nets[name.slice(5)];
  if (!net.runs.length) return null;
  if (c.laid > 0) return growthOf(net, c) > 0 && c.plane > 0 ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true, opacity: Math.min(1, c.plane) } : null;
  return into ? { position: way(into.off), quaternion: [0, 0, 0, 1], visible: true, opacity: into.opacity } : null;
}
function wirePart(name) {
  const kinds = [FLAT_KIND, 'box'].map((kind) => layout(kind)), nets = kinds.map((l) => l.nets[name]), sides = NETS[name][1] > 1 ? 8 : 6, slots = [];
  for (const { runs } of nets) runs.forEach(({ rings }, j) => { slots[j] = Math.max(slots[j] || 0, rings.length + 1); });
  const starts = slots.map((unused, j) => slots.slice(0, j).reduce((s, n) => s + n, 0)), total = slots.reduce((s, n) => s + n, 0), circle = Array.from({ length: sides }, (unused, k) => [Math.cos(2 * Math.PI * k / sides), Math.sin(2 * Math.PI * k / sides)]);
  const normals = new Float32Array(3 * sides * total);
  return {
    name: `wire_${name}`, group: 'circuit_wires', vertices: sides * total, colorsMove: true,
    material: { color: '#ffffff', vertexColors: true, roughness: 0.58, metalness: 0.6 }, // (so that the white page is reflected in the wire's own colour: a plain plastic goes pale from above)
    index: () => Uint32Array.from(slots.flatMap((n, j) => Array.from({ length: n - 1 }, (unused, i) => circle.flatMap((v, k) => { const a = (starts[j] + i) * sides + k, b = (starts[j] + i) * sides + (k + 1) % sides; return [a, b, b + sides, a, b + sides, a + sides]; })).flat())),
    colors: () => new Float32Array(3 * sides * total).fill(1),
    changed: ({ channels: c }) => { const net = nets[c.laid > 0 ? 0 : 1]; return `${c.laid > 0 ? 0 : 1},${net.runs.length ? growthOf(net, c) : 0},${net.cut ? c.live : 1},${net.level ? c.level : 0}`; },
    shape: ({ channels: c }) => { const net = nets[c.laid > 0 ? 0 : 1]; return `${c.laid > 0 ? 0 : 1},${net.runs.length ? growthOf(net, c) : 0}`; },
    normals: (array) => { array.set(normals); },
    // (for the clearance check: how far each ring is from the nearer end of its run, mm)
    toEnd: ({ channels: c }) => slots.flatMap((n, j) => { const run = nets[c.laid > 0 ? 0 : 1].runs[j]; return Array.from({ length: n }, (unused, i) => { const s = run ? run.rings[Math.min(i, run.rings.length - 1)].s : 0; return run ? Math.min(s, run.long - s) : 0; }); }), sides,
    positions({ channels: c }, position, attributes) {
      const which = c.laid > 0 ? 0 : 1, net = nets[which], { frame } = kinds[which], front = growthOf(net, c) * net.long, colour = attributes?.color?.array, own = linear(net.colour), turnTo = (v) => way(inFrame({ ...frame, origin: [0, 0, 0] }, v));
      // (how far along the net it has gone dead, and how far the direction lead has changed)
      const dead = net.cut && c.live < 1 ? clamp01((1 - c.live - net.cut[0]) / (net.cut[1] - net.cut[0])) * (net.long + SOFT) : 0, high = net.level ? c.level * (net.long + SOFT) : 0;
      slots.forEach((n, j) => {
        const run = net.runs[j] || net.runs[0], reach = net.runs[j] ? Math.min(run.long, Math.max(0, front - run.after)) : 0, base = run.tint ? linear(run.tint) : own; let past = 0;
        for (let i = 0; i < n; i++) {
          const ring = run.rings[Math.min(i, run.rings.length - 1)], inside = i < run.rings.length && ring.s <= reach + 1e-6 && reach > 0, at = inside ? ring.p : run.on(reach), r = inside ? ring.r : past++ ? 0 : reach > 0 && i < run.rings.length ? ring.r : 0;
          const p = toModel(inFrame(frame, at)), N = turnTo(ring.n), B = turnTo(ring.b), s = run.after + Math.min(ring.s, reach), tint = ring.tint ? linear(ring.tint) : base, change = ring.tint ? 0 : clamp01((dead - s) / SOFT), lift = ring.tint ? 0 : clamp01((high - s) / SOFT);
          for (let k = 0; k < sides; k++) {
            const o = 3 * ((starts[j] + i) * sides + k), [x, y] = circle[k];
            for (let d = 0; d < 3; d++) { const out = x * N[d] + y * B[d]; position[o + d] = p[d] + r * out; normals[o + d] = out / S; if (colour) { const live = tint[d] + (HIGH[d] - tint[d]) * lift; colour[o + d] = live + (DEAD[d] - live) * change; } }
          }
        }
      });
      return position;
    },
  };
}
// Pulses: short pale sleeves that run along the step leads and the sensor's lead, one every GAP millimetres.
const PULSED = Object.entries(NETS).filter(([, [, , , more]]) => more?.pulse).map(([name, [, , , { pulse }]]) => [name, pulse]), PULSE = { long: 6.5, radius: 1.35 };
const pulseNets = () => PULSED.map(([name, by]) => ({ net: layout(FLAT_KIND).nets[name], by }));
function pulsesPart() {
  const most = pulseNets().reduce((s, { net }) => s + Math.ceil(net.long / GAP) + 1, 0), n = 8;
  return {
    name: 'pulses', group: 'circuit_wires', instances: most, instanceColours: true, shadow: false, material: { color: '#ffffff', roughness: 0.4, metalness: 0 },
    build() { // a rod with rounded ends along Z, mm
      const loop = [[0, -0.5], [0.62, -0.5], [1, -0.36], [1, 0.36], [0.62, 0.5], [0, 0.5]], position = new Float32Array(3 * n * loop.length), index = [];
      loop.forEach(([r, z], i) => { for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; position.set([PULSE.radius * r * Math.cos(a), PULSE.radius * r * Math.sin(a), PULSE.long * z], 3 * (i * n + k)); } });
      for (let i = 0; i + 1 < loop.length; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; index.push(a, b, b + n, a, b + n, a + n); }
      return { position, index: Uint32Array.from(index) };
    },
    changed: ({ channels: c }) => `${c.pulseX},${c.pulseY},${c.data},${c.plane}`,
    instancesAt({ channels: c }, matrix, colour) {
      let count = 0; const place = Math.min(1, c.plane) * S;
      for (const { net, by } of pulseNets()) {
        const run = net.runs[0], far = c[by], tint = by === 'data' ? [0.62, 0.95, 0.7] : [1, 0.86, 0.5];
        for (let s = far % GAP + (far > 0 ? 0 : GAP); s < run.long - 2 && s <= far; s += GAP) {
          if (s < 3) continue;
          const p = toModel(onPlane(run.on(s))), a = way(onPlaneWay(minus(run.on(Math.min(run.long, s + 1.5)), run.on(s - 1.5)))), l = Math.hypot(...a), z = a.map((v) => v / l), side = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
          let x = [side[1] * z[2] - side[2] * z[1], side[2] * z[0] - side[0] * z[2], side[0] * z[1] - side[1] * z[0]]; const m = Math.hypot(...x); x = x.map((v) => v / m); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], end = Math.min(1, (s - 3) / 5, (run.long - 2 - s) / 5), k = place * Math.max(0.01, end);
          matrix.set([...x.map((v) => v * k), 0, ...y.map((v) => v * k), 0, ...z.map((v) => v * k), 0, ...p, 1], 16 * count); if (colour) colour.set(tint, 3 * count); count++;
        }
      }
      return count;
    },
  };
}
const onPlaneWay = (v) => minus(onPlane(v), onPlane([0, 0, 0]));
export const circuitSpecs = () => [...Object.keys(NETS).map(wirePart), pulsesPart()];
