// The plasma cutter's loaded parts, in millimetres: the slat table with its pan and rails, the hold-downs, and a straight machine torch
// with its lead. The machine's axes: x across the sheet, y up the seat's back, z up; z 0 is the slats' tops, the torch's own z 0 its tip.
// All of it is schematic or taken from published drawings of such machines (README.md): it is not the shop's own table.
import { LEAD, TABLE } from '../../project-model-tour-plasma-cutter-20261224.js';
import { FACE, UNIT } from '../../project-model-tour-seat-fold-20261224.js';
import { box, circle, hexagon, join, lathe, polar, prism, put, rounded, shifted, solid, TAU, tube } from './solids.mjs';

const TOP = 2 * FACE / UNIT, [HX, HY] = TABLE.half, RAIL = 60; // the raw sheet's upper face; half its size; the rails' width
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const along = (mesh, way) => (way === 'y' ? put(mesh, { x: [0, 1, 0], y: [-1, 0, 0], z: [0, 0, 1] }) : mesh);

// ---- the table ----
const SLAT = { step: 57, thick: 3, deep: 92, half: 466 };
function slats() { // the tops are burnt into shallow notches where earlier cuts crossed them; here and there they still stand full height
  const all = [], n = 2 * Math.floor((HY + 22) / SLAT.step) + 1;
  for (let k = 0; k < n; k++) {
    const y = (k - (n - 1) / 2) * SLAT.step, top = [];
    for (let x = -SLAT.half, i = 0; x < SLAT.half; i++) { const wide = 9 + 26 * hash(k, i), cut = i % 3 ? 1.2 + 5.5 * hash(i, k + 40) ** 2 : 0, end = Math.min(SLAT.half, x + wide); if (cut) { const m = Math.min(3.2, (end - x) * 0.3); top.push([x + m * 0.4, -cut * 0.45], [x + m, -cut], [end - m, -cut * (0.75 + 0.3 * hash(k + 9, i))], [end - m * 0.35, -cut * 0.4]); } else top.push([x + 0.5, 0], [end - 0.5, 0]); x = end; }
    const outline = [[-SLAT.half, -SLAT.deep], [SLAT.half, -SLAT.deep], [SLAT.half, -0.9], ...top.reverse(), [-SLAT.half, -0.9]].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.05);
    all.push(put(solid(prism(outline, [], -SLAT.thick / 2, SLAT.thick / 2)), { origin: [0, y, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] }));
  }
  return join(...all);
}
const INX = HX + 18, INY = HY + 30, RAIL_TOP = -6, RAIL_DEEP = 84; // the rails' inner sides, their top and height
const rail = (long, way, at) => shifted(along(box([-long / 2, -RAIL / 2, RAIL_TOP - RAIL_DEEP], [long / 2, RAIL / 2, RAIL_TOP], 4), way), at);
function rails() {
  const long = 2 * INY + 2 * RAIL, legs = [1, -1].flatMap((sx) => [1, -1].map((sy) => box([sx * (INX + RAIL / 2) - 29, sy * (INY + RAIL / 2) - 29, -760], [sx * (INX + RAIL / 2) + 29, sy * (INY + RAIL / 2) + 29, RAIL_TOP - RAIL_DEEP - 0.02], 4)));
  // (the slats' ends stand on a ledge along each side)
  const ledges = [1, -1].map((s) => box([Math.min(s * (INX - 26), s * (INX - 0.02)), -INY + 2, -SLAT.deep - 6], [Math.max(s * (INX - 26), s * (INX - 0.02)), INY - 2, -SLAT.deep - 0.02], 0.8));
  return join(...[1, -1].map((s) => rail(long, 'y', [s * (INX + RAIL / 2), 0, 0])), ...[1, -1].map((s) => rail(2 * INX - 0.04, 'x', [0, s * (INY + RAIL / 2), 0])), ...legs, ...ledges);
}
function pan() { // shallow, under the slats, hung from the rails
  const x = INX - 1, y = INY - 1, z0 = -RAIL_DEEP - 66, z1 = RAIL_TOP - RAIL_DEEP + 1, t = 2, wall = (a, b) => box(a, b, 0.4);
  return join(wall([-x, -y, z0], [x, y, z0 + t]), wall([-x, -y, z0 + t], [-x + t, y, z1]), wall([x - t, -y, z0 + t], [x, y, z1]), wall([-x + t, -y, z0 + t], [x - t, -y + t, z1]), wall([-x + t, y - t, z0 + t], [x - t, y, z1]));
}

// ---- hold-downs: on every side of the sheet, outside the cut: a slotted bar, its toe on the sheet, its heel on a block on the rail ----
function holdDown() { // its own axes: x toward the sheet, 0 at the stud; z 0 the sheet's upper face
  const bar = solid(prism(rounded([[-46, -15, 3], [38, -15, 3], [58, -9, 3], [58, 9, 3], [38, 15, 3], [-46, 15, 3]], 20), [rounded([[-26, -5.6, 5.5], [16, -5.6, 5.5], [16, 5.6, 5.5], [-26, 5.6, 5.5]], 20)], 0.03, 10, { soften: 0.9 }));
  const block = box([-45, -13, RAIL_TOP - TOP + 0.02], [-28, 13, 0], 0.7), washer = solid(prism(circle([0, 0], 11, 32), [circle([0, 0], 5.3, 24)], 10.03, 12.2, { soften: 0.4 }));
  const nut = lathe([[4.2, 12.24], [(t) => hexagon(17)(t) - 0.4, 12.24], [(t) => hexagon(17)(t), 12.7], [(t) => hexagon(17)(t), 20.2], [(t) => Math.min(hexagon(17)(t), 8.6), 20.9], [4.2, 20.9]], 36, { crease: 14 });
  const stud = lathe([[0, RAIL_TOP - TOP + 0.02], [4.95, RAIL_TOP - TOP + 0.02], [4.95, 33], [4.2, 33.8], [0, 33.8]], 24);
  return { 'Hold-down, black oxide': join(bar, block), 'Stud and nut, zinc': join(washer, nut, stud) };
}
export const HOLDS = Object.freeze([...[-360, -40, 330].flatMap((y) => [[1, y], [-1, y]]).map(([s, y]) => ({ at: [s * (INX + 18), y], degrees: s > 0 ? 180 : 0 })), ...[-210, 210].flatMap((x) => [[x, 1], [x, -1]]).map(([x, s]) => ({ at: [x, s * (INY + 14)], degrees: s > 0 ? -90 : 90 }))]);
function holds() {
  const one = holdDown(), out = {};
  for (const [slot, mesh] of Object.entries(one)) out[slot] = join(...HOLDS.map(({ at, degrees }) => { const [c, s] = polar(1, degrees); return put(mesh, { origin: [...at, TOP], x: [c, s, 0], y: [-s, c, 0], z: [0, 0, 1] }); }));
  return out;
}

// ---- the torch: a straight machine torch, 383 long, 35 across, 25 at the nozzle ----
function torch() {
  const tip = lathe([[0.8, 0], [3.9, 0], [4.4, 0.35], [5.4, 2.4], [5.4, 3.6], [0.8, 3.6]], 40, { crease: 25 });
  const shield = lathe([[5.45, 2.2], [7.4, 2.2], [12.1, 9.4], [12.5, 10.4], [12.5, 19], [5.45, 19]], 56, { crease: 25 });
  const lean = Math.atan2(4.7, 7.2), dots = join(...Array.from({ length: 10 }, (unused, k) => { const a = TAU * k / 10, r = 9.9, z = 6.03, out = [Math.cos(a) * Math.cos(lean), Math.sin(a) * Math.cos(lean), -Math.sin(lean)], side = [-Math.sin(a), Math.cos(a), 0], up = [out[1] * side[2] - out[2] * side[1], out[2] * side[0] - out[0] * side[2], out[0] * side[1] - out[1] * side[0]]; return put(solid(prism(circle([0, 0], 1.15, 16), [], -0.6, 0.06)), { origin: [r * Math.cos(a), r * Math.sin(a), z], x: side, y: up, z: out }); }));
  const cup = lathe([[0, 19.03], [12.5, 19.03], [12.5, 24], [12, 24.6], [12, 25.4], [12.5, 26], [12.5, 44], [13.6, 46], [13.6, 50], [0, 50]], 56, { crease: 25 });
  const body = lathe([[0, 50.03], [14.2, 50.03], [17.5, 55], [17.5, 90], [17.5, 372], [15.5, 376], [0, 376]], 64, { crease: 25 });
  const rings = join(...[91, 101].map((z) => lathe([[17.4, z], [17.95, z + 0.2], [17.95, z + 3.4], [17.4, z + 3.6]], 64, { crease: 25 })), lathe([[0, 376.03], [11, 376.03], [11, 384], [9.4, 398], [9.4, 402], [0, 402]], 40));
  const teeth = []; for (let k = 0; k < 40; k++) teeth.push([22.4, 150 + 4 * k + 0.3], [24.6, 150 + 4 * k + 1.3], [24.6, 150 + 4 * k + 2.5], [22.4, 150 + 4 * k + 3.5]);
  const rack = put(solid(prism([[17.1, 146], ...[[22.4, 146]], ...teeth, [22.4, 314], [17.1, 314]], [], -4.5, 4.5, { soften: 0 })), { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] });
  return { 'Torch tip, copper': join(tip, shield), 'Torch cup, black': join(cup, dots, rings), 'Torch body, pale': body, 'Torch rack, steel': rack };
}
// its lead, from where it leaves the torch: straight up and out of the picture, a metre long, with a little bend of its own
function lead() {
  const path = []; for (let k = 0; k <= 44; k++) { const t = k / 44; path.push([26 * Math.sin(2.6 * t) * t, 74 * t ** 2, 1000 * t]); }
  return { 'Torch lead, rubber': tube(path, 8.6, 20) };
}

export const plasmaNodes = () => [
  { name: 'plasma-table', children: Object.entries({ 'Slats, burnt steel': slats(), 'Table, grey paint': rails(), 'Pan, galvanised': pan() }).map(([material, mesh]) => ({ material, mesh })) },
  { name: 'plasma-holds', children: Object.entries(holds()).map(([material, mesh]) => ({ material, mesh })) },
  { name: 'plasma-torch', children: Object.entries(torch()).map(([material, mesh]) => ({ material, mesh })) },
  { name: 'plasma-lead', children: Object.entries(lead()).map(([material, mesh]) => ({ material, mesh })) }, // (its place: LEAD over the tip)
];
