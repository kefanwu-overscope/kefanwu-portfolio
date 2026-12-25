// The scanner, part by part: what each part is, where it is, what it rides with, which slot it takes and how its shape is known.
// Lengths are millimetres in the CAD assembly's axes (X right, Y up, Z towards the viewer). Printed and sheet parts are the CAD's own
// shapes (cad.mjs); bought-in parts come from kit.mjs; the foil from foil.mjs; the belt and the two sleeves from the motion module.
import { BELT, BELT_PROFILE, DRIVE, PAN, REST, SLEEVES, TILT, beltLine, beltPoints, beltTeeth, deform, LEADS, LEAD_WIRES } from '../../studio-scanner-motion-20261223.js';
import { CAD, sheetOf } from './cad.mjs';
import { BUTTON, VENTS, foil } from './foil.mjs';
import { hollows } from './hollows.mjs';
import * as kit from './kit.mjs';
import { add, area, block, bounds, circle, crease, cross, cylinder, extrude, flip, frame, inset, join, lathe, map, nut, panScrew, place, scale, random, socketScrew, sub, through, triangulate, tube, unit } from './mesh.mjs';
import { SLOTS, tone } from './slots.mjs';

const WORLD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], UP = [0, 1, 0], DOWN = [0, -1, 0], RIGHT = [1, 0, 0], LEFT = [-1, 0, 0], FRONT = [0, 0, 1], BACK = [0, 0, -1];
const MID = 264.965, mirror = (x) => 2 * MID - x; // the frame's two sides are mirrored about this plane (CAD)
const along = (axis, roll = 0) => frame(axis, roll);
export const RODS = Object.freeze({ left: [56.4, 146.5], right: [473.5, 146.5], low: 211.7, high: 254.9, depth: 146.55 });

// ---- fasteners ----
const SCREWS = {
  M4: { head: 7, high: 4, flats: 3, shank: 3.7 }, M3: { head: 5.5, high: 3, flats: 2.5, shank: 2.9 }, low: { head: 7.4, high: 2.2, flats: 2.5, shank: 3.7 },
  wood: { head: 7, high: 4, flats: 3, shank: 3.3 },
};
const socket = (at, axis, kind, long, roll = 0.3) => place(socketScrew({ ...SCREWS[kind], long }), at, along(axis, roll));
const cross4 = (at, axis, long = 3, roll = 0.4, size = {}) => place(panScrew({ head: 5.6, high: 2.2, shank: 2.9, long, segments: 20, ...size }), at, along(axis, roll));
const hexNut = (at, axis, size = 4, roll = 0.2) => place(size === 4 ? nut(7, 3.2, 2.02, 24) : nut(5.5, 2.4, 1.52, 24), at, along(axis, roll));
const washer = (at, axis, outer, inner, thick) => place(lathe([[inner, 0], [outer, 0], [outer, thick], [inner, thick]], 24), at, along(axis));
const onFlange = (at, axis, z = 3) => { const F = along(axis); return kit.FLANGE_HOLES.map(([x, y], k) => cross4(add(at, add(add(scale(F[0], x), scale(F[1], y)), scale(F[2], z))), axis, 2.5, 0.3 + k)); };

// (a flange's grub screws, in the side of its hub: one towards the viewer, one a quarter turn on)
const grubs = (at, axis, z = 7.9) => { const out = unit(axis[1] ? [0.3, 0, 1] : [0, 0.12, 1]); return join([out, cross(axis, out)].map((way) => kit.grubHole(8, 1.6, add(at, scale(axis, z)), axis, way))); };

// ---- sheets cut from flat stock ----
const sized = (loop) => Math.max(...loop.map((p) => p[0])) - Math.min(...loop.map((p) => p[0]));
// (the CAD's small round holes come as many-sided loops: kept as they are; only repeated points are taken out)
const clean = (loop) => loop.filter((p, i) => { const q = loop[(i + loop.length - 1) % loop.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
// (a point in the middle of a long straight cut goes too: the board's faces would leave it out, and its browned edge not)
const straight = (loop) => {
  const all = loop.slice();
  for (let i = 0; i < all.length;) { const n = all.length, p = all[i], a = all[(i + n - 1) % n], b = all[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u); if (l > 6 && Math.abs((p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0]) / l < 0.004) all.splice(i, 1); else i += 1; }
  return all;
};
function wall(sheet, loops, from, to) {
  const out = { position: [], index: [] };
  for (const loop of loops) { const base = out.position.length / 3, n = loop.length; for (const p of loop) out.position.push(...sheet.point(p, -to), ...sheet.point(p, -from)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.index.push(base + 2 * i, base + 2 * j, base + 2 * j + 1, base + 2 * i, base + 2 * j + 1, base + 2 * i + 1); } }
  return out;
}
// The same wall with a tone at every corner, in short steps along each cut: a clear edge takes its light from all round, so along one edge
// it is bright here and dark there (where: schematic, a fixed irregular pattern). `keep(point)` leaves out the pieces that go elsewhere.
const STEP = 5, stepsOf = (p, q) => Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / STEP));
function edging(sheet, loops, from, to, seed, tone, keep = () => true) {
  const out = { position: [], index: [], color: [] };
  loops.forEach((loop, l) => {
    const table = Array.from({ length: 997 }, random(seed + 17 * l)), n = (s) => { const i = Math.floor(s), t = s - i; return table[((i % 997) + 997) % 997] * (1 - t) + table[(((i + 1) % 997) + 997) % 997] * t; }; let walked = 0;
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]), steps = stepsOf(p, q);
      for (let k = 0; k < steps; k++) {
        const at = [k / steps, (k + 1) / steps], P = at.map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]), base = out.position.length / 3; if (!keep(sheet.point([(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], -(from + to) / 2))) continue;
        P.forEach((r, j) => { const v = tone(n, walked + long * at[j]); for (const w of [to, from]) { out.position.push(...sheet.point(r, -w)); out.color.push(v, v, v); } });
        out.index.push(base, base + 2, base + 3, base, base + 3, base + 1);
      }
      walked += long;
    });
  });
  return out;
}
function face(sheet, outline, holes, w, up) {
  const { points, triangles } = triangulate(outline, holes), out = { position: points.flatMap((p) => sheet.point(p, -w)), index: [] };
  for (let i = 0; i < triangles.length; i += 3) { const t = triangles.slice(i, i + 3); if ((area(t.map((k) => points[k])) > 0) !== up) t.reverse(); out.index.push(...t); }
  return out;
}
const loopsOf = (sheet) => [area(sheet.outline) > 0 ? sheet.outline : sheet.outline.slice().reverse(), ...sheet.holes.map((h) => (area(h) < 0 ? h : h.slice().reverse()))].map(clean);

// A sheet's face again, its boundary divided where edging() divides the cut edge, so the two meet corner to corner.
function divided(sheet, loops, w, up) {
  const { points, triangles } = triangulate(loops[0], loops.slice(1)), all = points.map((p) => p.slice()), between = new Map(), out = { position: [], index: [] }; let base = 0;
  for (const loop of loops) { const n = loop.length; loop.forEach((p, i) => { const q = loop[(i + 1) % n], steps = stepsOf(p, q), a = base + i, b = base + (i + 1) % n, row = Array.from({ length: steps - 1 }, (unused, k) => { const t = (k + 1) / steps; return all.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) - 1; }); if (row.length) { between.set(`${a},${b}`, row); between.set(`${b},${a}`, row.slice().reverse()); } }); base += n; }
  for (let i = 0; i < triangles.length; i += 3) {
    const left = [triangles.slice(i, i + 3)];
    while (left.length) { const t = left.pop(), k = [0, 1, 2].find((e) => between.has(`${t[e]},${t[(e + 1) % 3]}`)); if (k === undefined) { if ((area(t.map((v) => all[v])) > 0) !== up) t.reverse(); out.index.push(...t); continue; } const [a, b, c] = [0, 1, 2].map((e) => t[(k + e) % 3]), row = [a, ...between.get(`${a},${b}`), b]; for (let e = 0; e + 1 < row.length; e++) left.push([row[e], row[e + 1], c]); }
  }
  out.position = all.flatMap((p) => sheet.point(p, -w));
  return out;
}

// Clear acrylic: its far edges as they show through it, its two faces, then its near cut edges: a see-through band, and along each of its
// corners a thin dark line and a thin bright one beside it, as a photograph shows them. Five parts, always drawn in this order: the
// renderer goes by the middles of see-through parts, so each carries the whole sheet's two far corners as spare points (`span`), which
// puts all their middles in one place and leaves the order of the list. Where a cut edge stands against a blue part that never moves, the
// blue shows in it: those stretches are a sixth part (`blue`), drawn after the edge.
const CORNER = 0.45, GLINT = 1;
// (a side plate's cut edge stands exactly in the plane of the motor housing's own side in the CAD, and its foot 0.02 mm under the board's
// top: set back by a few hundredths, so neither pair is drawn in one plane)
const setBack = ([x, y, z]) => [x, y < 6.8 ? 6.84 : y, Math.abs(z - 120.5) < 0.02 ? z - 0.05 : z];
export function acrylic(mesh, seed = 1, near = () => false) {
  const sheet = sheetOf(map(mesh, setBack)), loops = loopsOf(sheet), t = sheet.thickness, faces = join(divided(sheet, loops, 0, true), divided(sheet, loops, t, false)), { low, high } = bounds(faces);
  // (tones: long dark and light stretches in the edge; short glints; the corner's line mostly dark, thinner here and there)
  const wide = (n, s) => 0.15 + 1.5 * Math.min(1, Math.max(0, 2.2 * (0.65 * n(s / 23) + 0.35 * n(s / 8 + 300)) - 0.55)), glints = (n, s) => 0.1 + 1.5 * Math.min(1, Math.max(0, (n(s / 9 + 100) - 0.32) / 0.2)), lines = (n, s) => 0.05 + 1.1 * Math.max(0, 2 * n(s / 14 + 200) - 0.9);
  const cut = (from, to, tone, keep) => edging(sheet, loops, from, to, seed, tone, keep);
  return { through: flip(cut(0, t, wide)), face: faces, edge: cut(GLINT, t - GLINT, wide, (p) => !near(p)), blue: cut(GLINT, t - GLINT, wide, near), glint: join(cut(CORNER, GLINT, glints), cut(t - GLINT, t - CORNER, glints)), line: join(cut(0, CORNER, lines), cut(t - CORNER, t, lines)), sheet, span: [low, high] };
}
// Plywood, laser-cut: the two faces, a browned band along every cut, and the dark cut edge with its layers.
const BROWN = Object.freeze([[0, '#4a2f1a'], [0.45, '#83603a'], [1.3, '#b59a6e'], [2.7, '#c9b48d']]);
export function plywood(mesh) {
  const sheet = sheetOf(mesh), loops = loopsOf(sheet).map(straight), t = sheet.thickness, reach = loops.map((l, k) => (k && sized(l) < 8 ? 0.45 : 1)), inner = loops.map((l, k) => inset(l, reach[k] * BROWN.at(-1)[0]));
  const scorch = { position: [], index: [], color: [] };
  for (const [w, up] of [[0, true], [t, false]]) loops.forEach((loop, k) => {
    const n = loop.length, rows = BROWN.map(([d]) => (d ? inset(loop, reach[k] * d) : loop)), base = scorch.position.length / 3;
    rows.forEach((row, r) => { for (const p of row) { scorch.position.push(...sheet.point(p, -w)); scorch.color.push(...tone(BROWN[r][1])); } });
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = base + r * n + i, b = base + r * n + j, c = b + n, d = a + n; scorch.index.push(...(up ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); }
  });
  return { face: join(face(sheet, inner[0], inner.slice(1), 0, true), face(sheet, inner[0], inner.slice(1), t, false)), scorch, edge: wall(sheet, loops, 0, t), sheet };
}

// ---- the belt and the sleeves, at rest ----
export function beltMesh() {
  const teeth = beltTeeth(), n = BELT_PROFILE.length, points = beltPoints(0), index = [], quad = (a, b, c, d) => index.push(a, b, c, a, c, d), id = (tooth, k, front) => 2 * (tooth * n + k) + front;
  // (walked from tooth to tooth; the inside of the loop, where the teeth are, is on the left; the back is a straight strip)
  const line = (tooth) => [...Array.from({ length: n - 1 }, (unused, k) => [tooth, k + 1]), [tooth + 1, 1]];
  for (let tooth = 0; tooth < teeth; tooth++) {
    const list = line(tooth); if (tooth + 1 === teeth) list[list.length - 1] = [tooth + 1, 0];
    for (let k = 0; k + 1 < list.length; k++) { const [t0, i0] = list[k], [t1, i1] = list[k + 1]; quad(id(t0, i0, 0), id(t0, i0, 1), id(t1, i1, 1), id(t1, i1, 0)); }
    const b0 = id(tooth, 0, 0), b1 = id(tooth, 0, 1), e0 = id(tooth + 1, 0, 0), e1 = id(tooth + 1, 0, 1); if (tooth + 1 < teeth) quad(b0, e0, e1, b1);
    // the two sides: a fan of the back edge and the tooth's outline
    for (const front of [0, 1]) { const ring = [id(tooth, 0, front), ...list.map(([t, i]) => id(t, i, front)), ...(tooth + 1 < teeth ? [id(tooth + 1, 0, front)] : [])]; for (let k = 1; k + 1 < ring.length; k++) index.push(...(front ? [ring[0], ring[k + 1], ring[k]] : [ring[0], ring[k], ring[k + 1]])); }
  }
  return { points, index };
}
// The corners of a sleeve's or a wire's skin: rings of `sides` points, closed at both ends. A sleeve also says where each of its points
// is on its own unrolled skin (round and along, turned by 45 degrees, in millimetres): its crossed weave is drawn there, so it stays on
// the sleeve as that bends. (It runs up one side and back down the other, so it has no seam.)
export function skinMesh(name) {
  const sleeve = name.startsWith('sleeve_'), sides = sleeve ? 16 : 8, rings = deform(name, REST).length / 3 / sides, index = [], coords = sleeve ? [] : null, { radius, length } = sleeve ? SLEEVES[name.slice(7)] : {};
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { if (coords) { const u = 2 * Math.PI * radius * Math.min(j, sides - j) / sides, v = length * i / (rings - 1); coords.push(Math.SQRT1_2 * (u + v), Math.SQRT1_2 * (v - u), 0); } if (i + 1 === rings) continue; const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; index.push(a, b, d, a, d, c); }
  for (const [ring, up] of [[0, false], [rings - 1, true]]) for (let j = 1; j + 1 < sides; j++) { const r = ring * sides; index.push(...(up ? [r, r + j, r + j + 1] : [r, r + j + 1, r + j])); }
  return { index, coords };
}

// Where the belt's teeth stand on the motor's pulley at rest: the angle of the first one on it.
function pulleyPhase() {
  const { at, total } = beltLine(0);
  for (let k = 0; k < total / BELT.pitch; k++) { const [x, y] = at(k * BELT.pitch + 1), dx = x - BELT.motor[0], dy = y - BELT.motor[1]; if (dx < -4 && Math.abs(Math.hypot(dx, dy) - BELT.motorRadius) < 0.01) return Math.atan2(dy, dx); }
  throw new Error('no tooth on the pulley');
}

// The rubber feet, x and z: four along the front edge and two at the rear corners. The front ones are where their front edges stand in a
// photograph whose camera is known; the rear ones, and the size of all, are read by eye.
export const FEET = Object.freeze([[64, 180.5], [189.5, 180.5], [MID * 2 - 189.5, 180.5], [MID * 2 - 64, 180.5], [197, 12.5], [333, 12.5]]);

export const GROUPS = Object.freeze({
  base: 'The plywood base, its rubber feet', side_left: 'Left clear side plate with its two blue clamps and their screws', side_right: 'Right clear side plate with its clamps and screws', truss: 'Clear top frame and its screws',
  tower_left: 'Left motor housing, motor and rod flange', tower_right: 'Right motor housing, motor and rod flange', screw_left: 'Left lead screw and its slit coupling (turn together)', screw_right: 'Right lead screw and coupling',
  rods: 'The two upright guide rods', top_left: 'Left top clamp and its flange', top_right: 'Right top clamp and its flange', gantry: 'End blocks, cross rods, bearings, brass nuts, flanges, cross motor', pulley: 'The motor\'s belt pulley', idler: 'The belt\'s idler',
  belt: 'The toothed belt', carriage: 'Carriage, its bearings, belt clamps and tilt servo', tilt: 'Bracket and pan servo (swing with the tilt servo)', head: 'Black hood and distance sensor (swing with the pan servo)',
  switch_across: 'The switch the carriage homes on', switch_height: 'The switch the gantry homes on', lever_across: 'Its lever', lever_height: 'Its lever',
  box: 'Blue electronics box and its push button', box_back: 'Blue back plate with its fan', box_shade: 'Dark plates that stand for the unlit inside of the closed box', foil_front: 'Copper foil over the front and the top', foil_left: 'Copper foil over the left side', foil_right: 'Copper foil over the right side',
  supply: 'Power supply and its blue end cover', supply_fan: 'The fan in front of the supply and its blue mount', stop: 'Emergency stop box and collar', stop_cap: 'The red cap (goes down when pressed)', sleeve_motor: 'Braided sleeve to the cross motor', sleeve_sensor: 'Braided sleeve to the sensor', wires: 'Fuse holder, loose wires and the wires of both switches',
});

// Every part: { name, group, rides, slot, mesh (about `at`), at, axes (the part's own X, Y, Z in the CAD's), like (an earlier part whose
// geometry it shares), from (how its shape is known), bends }.
export function parts() {
  const list = [], put = (name, group, rides, slot, mesh, from, { at = [0, 0, 0], axes = WORLD, like = null, degrees = 33, raw = false, bends = false, hollow = null, span = null, coords = null } = {}) => {
    if (list.some((p) => p.name === name)) throw new Error(`two parts named ${name}`);
    if (!GROUPS[group]) throw new Error(group);
    let made = mesh && (raw ? mesh : crease(mesh, degrees));
    // (every part of a slot with vertex colours has them; the printed ones and those that ask get their holes and pockets darkened)
    if (made && !made.color && SLOTS[slot].vertexColors) made = hollow || /^blue/.test(slot) ? hollows(made, hollow || {}) : { ...made, color: new Array(made.position.length).fill(1) };
    if (span) made = { ...made, position: [...made.position, ...span.flat()], normal: [...made.normal, ...span.flatMap(() => UP)] };
    list.push({ name, group, rides, slot, mesh: made, at, axes, like, from, bends, coords });
  };
  const again = (name, like, group, rides, at, axes = WORLD) => { const host = list.find((p) => p.name === like); put(name, group, rides, host.slot, null, host.from, { at, axes, like }); };

  // ---- the frame ----
  const base = plywood(CAD.base);
  put('base_face', 'base', 'fixed', 'plyFace', base.face, 'cad'); put('base_scorch', 'base', 'fixed', 'plyScorch', base.scorch, 'cad, photo'); put('base_edge', 'base', 'fixed', 'plyEdge', base.edge, 'cad, photo');
  put('base_feet', 'base', 'fixed', 'rubber', join(FEET.map(([x, z]) => place(lathe([[0, 0], [10, 0], [10, 1], [8.9, 9.2], [8, 10], [2.4, 10], [2.4, 7], [0, 7]], 32), [x, 0.43, z], along(DOWN)))), 'photo');
  for (const side of ['left', 'right']) {
    const S = side === 'left', x = S ? (v) => v : mirror, back = S ? RIGHT : LEFT, name = (n) => `${n}_${side}`, Side = S ? 'Left' : 'Right';
    const group = `side_${side}`, tower = `tower_${side}`, top = `top_${side}`;
    put(name('housing'), tower, 'fixed', 'blueUp', CAD[`motorMount${Side}`], 'cad');
    const [mx, mz] = DRIVE[side], motorAt = [mx, 11.77, mz], up = along(UP);
    if (S) { put('motor_caps_left', tower, 'fixed', 'motorBlack', kit.motorCaps(48), 'cad size, photo', { at: motorAt, axes: up }); put('motor_core_left', tower, 'fixed', 'laminations', kit.motorCore(48), 'cad size, photo', { at: motorAt, axes: up }); put('motor_shaft_left', tower, 'fixed', 'polished', kit.motorShaft(48, 21), 'cad size', { at: motorAt, axes: up }); }
    else for (const part of ['caps', 'core', 'shaft']) again(`motor_${part}_right`, `motor_${part}_left`, tower, 'fixed', motorAt, up);
    put(name('housing_screws'), tower, 'fixed', 'screw', join([79, 110].flatMap((a) => [131, 162].filter((z) => !S || a < 100 || z < 150).map((z) => socket([x(a), 68.81, z], UP, 'M3', 8.8, a)))), 'cad hole, photo');
    put(name('housing_bolts'), tower, 'fixed', 'oxide', join([[48.1, 115], [48.1, 178], [108.7, 119.5], [108.7, 173.5]].map(([a, z]) => socket([x(a), 11.8, z], UP, 'low', 11, a + z))), 'cad hole, photo');
    // the guide rod with a flange at each end, and the lead screw on its coupling
    const [rx, rz] = RODS[side], low = [rx, 88.83, rz], high = [rx, 325.75, rz], first = S;
    if (first) { put('flange_low_left', tower, 'fixed', 'nickel', kit.flange(), 'cad', { at: low, axes: up }); put('rod_left', 'rods', 'fixed', 'polishedUpright', kit.streakedRod(3.99, 250), 'cad', { at: low, axes: up }); put('thread_left', 'screw_left', 'screw_left', 'thread', kit.leadScrew(242.9), 'cad size, photo; pitch schematic', { at: [mx, 92.6, mz], axes: up, degrees: 50 });
      put('coupling_left', 'screw_left', 'screw_left', 'slitAluminium', kit.coupling(), 'cad size, photo', { at: [mx, 73.8, mz], axes: up, hollow: { reach: 12, dark: 0.03, shut: 0.2, open: 0.4 } }); put('coupling_grubs_left', 'screw_left', 'screw_left', 'shade', join(kit.couplingScrews(), kit.slitShade()), 'photo', { at: [mx, 73.8, mz], axes: up });
      put('top_clamp_ends_left', top, 'fixed', 'screw', join(kit.FLANGE_HOLES.map(([a, b]) => place(cylinder(1.5, 0.05, 9.75, 20, 0.35), [a, b, 0]))), 'photo; length schematic', { at: [rx, 325.75, rz], axes: up }); }
    else { again('flange_low_right', 'flange_low_left', tower, 'fixed', low, up); again('rod_right', 'rod_left', 'rods', 'fixed', low, up); again('thread_right', 'thread_left', 'screw_right', 'screw_right', [mx, 92.6, mz], up); again('coupling_right', 'coupling_left', 'screw_right', 'screw_right', [mx, 73.8, mz], up); again('coupling_grubs_right', 'coupling_grubs_left', 'screw_right', 'screw_right', [mx, 73.8, mz], up); again('top_clamp_ends_right', 'top_clamp_ends_left', top, 'fixed', [rx, 325.75, rz], up); }
    again(name('flange_top'), 'flange_low_left', top, 'fixed', high, along(DOWN));
    put(name('flange_low_screws'), tower, 'fixed', 'oxide', join(onFlange(low, UP)), 'cad hole, photo'); put(name('flange_top_screws'), top, 'fixed', 'oxide', join(onFlange(high, DOWN)), 'cad hole, photo');
    put(name('flange_low_grubs'), tower, 'fixed', 'shade', grubs(low, UP), 'photo'); put(name('flange_top_grubs'), top, 'fixed', 'shade', grubs(high, DOWN), 'photo');
    put(name('top_clamp'), top, 'fixed', 'blueUp', CAD[`topClamp${Side}`], 'cad');
    // the clear side plate: two bolts through each clamp, two through the top clamp's fork; two more tie the lower clamp to the housing
    put(name('lower_clamp'), group, 'fixed', 'blueUp', CAD[`lowerClamp${Side}`], 'cad'); put(name('upper_clamp'), group, 'fixed', 'blueUp', CAD[`upperClamp${Side}`], 'cad');
    const bolts = [], nuts = [], bolt = (at, axis, long, grip) => { bolts.push(socket(at, axis, 'M4', long, at[1])); nuts.push(hexNut(add(at, scale(axis, -grip)), scale(axis, -1), 4, at[1])); };
    for (const y of [21.8, 46.8]) { bolt([x(94.47), y, 108], back, 16, 11.36); bolts.push(socket([x(75.6), y, 115.47], BACK, 'M4', 9.4, y)); }
    for (const [y, z] of [[254.8, 100.7], [279.5, 104]]) bolt([x(99.47), y, z], back, 16, 11.38);
    for (const z of [110.7, 124.7]) bolt([x(97.74), 330.8, z], back, 17, 12.68);
    bolts.push(socket([side === 'left' ? 72.5 : 457.4, 11.8, 104.9], UP, 'wood', 11, 1)); // (the right hole is a little smaller in the CAD)
    put(name('side_screws'), group, 'fixed', 'screw', join(bolts), 'cad hole, photo'); put(name('side_nuts'), group, 'fixed', 'screw', join(nuts), 'photo');
  }
  // the clear sheets, last to first as they are drawn: the top frame, then the two sides
  const blues = [CAD.lowerClampLeft, CAD.lowerClampRight, CAD.upperClampLeft, CAD.upperClampRight, CAD.topClampLeft, CAD.topClampRight].map(bounds), near = ([x, y, z]) => blues.some(({ low, high }) => [x, y, z].every((v, k) => v > low[k] - (k ? 5 : 8) && v < high[k] + (k ? 5 : 8)));
  const sheets = [['truss', 'truss', CAD.topFrame], ['plate_left', 'side_left', CAD.sidePlateLeft], ['plate_right', 'side_right', CAD.sidePlateRight]].map(([name, group, mesh], k) => [name, group, acrylic(mesh, 900 + 100 * k, near)]);
  for (const [name, group, a] of sheets) for (const [piece, slot] of [['through', 'acrylicFar'], ['face', 'acrylicFace'], ['edge', 'acrylicEdge'], ['blue', 'acrylicBlue'], ['glint', 'acrylicGlint'], ['line', 'acrylicLine']]) put(`${name}_${piece}`, group, 'fixed', slot, a[piece], piece === 'face' ? 'cad' : 'cad; light along the edge schematic', { degrees: 20, span: a.span });
  const n = [0, -0.1317, 0.9913], trussBolts = [], trussNuts = [];
  for (const x of [106.97, 422.94]) for (const [y, from, to] of [[255.51, -13.11, -1.75], [280.74, -9.79, 1.57]]) { const at = (w) => add([x, y, 95], scale(n, w)); trussBolts.push(socket(at(from - 0.84), scale(n, -1), 'M4', 17, y)); trussBolts.push(washer(at(from - 0.03), scale(n, -1), 4.4, 2.1, 0.8)); trussNuts.push(hexNut(at(to + 0.03), n, 4, y)); }
  put('truss_screws', 'truss', 'fixed', 'screw', join(trussBolts, trussNuts), 'cad hole, photo');

  // ---- the gantry ----
  const { low: LOW, high: HIGH, depth: DEPTH } = RODS;
  put('end_block_left', 'gantry', 'gantry', 'blueUp', CAD.endBlockLeft, 'cad'); put('end_block_right', 'gantry', 'gantry', 'blueUp', CAD.endBlockRight, 'cad');
  put('cross_rod_low', 'gantry', 'gantry', 'polished', kit.rod(3.99, 250), 'cad', { at: [140, LOW, DEPTH], axes: along(RIGHT) }); again('cross_rod_high', 'cross_rod_low', 'gantry', 'gantry', [140, HIGH, DEPTH], along(RIGHT));
  const crossScrews = [];
  for (const [side, x, axis] of [['left', 140.03, RIGHT], ['right', 389.97, LEFT]]) for (const [level, y] of [['low', LOW], ['high', HIGH]]) { again(`cross_flange_${level}_${side}`, 'flange_low_left', 'gantry', 'gantry', [x, y, DEPTH], along(axis)); crossScrews.push(onFlange([x, y, DEPTH], axis)); }
  put('cross_flange_screws', 'gantry', 'gantry', 'oxide', join(crossScrews), 'cad hole, photo');
  put('cross_flange_grubs', 'gantry', 'gantry', 'shade', join([[140.03, RIGHT], [389.97, LEFT]].flatMap(([x, axis]) => [LOW, HIGH].map((y) => grubs([x, y, DEPTH], axis)))), 'photo');
  put('bearing_left', 'gantry', 'gantry', 'polished', kit.bearing(), 'cad size, photo', { at: [56.4, 200, 146.5], axes: along(UP) }); again('bearing_right', 'bearing_left', 'gantry', 'gantry', [473.5, 200, 146.5], along(UP));
  put('bearing_seals_left', 'gantry', 'gantry', 'blackPlastic', kit.bearingSeals(), 'photo', { at: [56.4, 200, 146.5], axes: along(UP) }); again('bearing_seals_right', 'bearing_seals_left', 'gantry', 'gantry', [473.5, 200, 146.5], along(UP));
  put('brass_nut_left', 'gantry', 'gantry', 'brass', kit.brassNut(), 'cad size; collar upward, photo', { at: [94.5, 224, 146.5], axes: along(UP) }); again('brass_nut_right', 'brass_nut_left', 'gantry', 'gantry', [435.43, 224, 146.5], along(UP));
  put('brass_nut_screws', 'gantry', 'gantry', 'oxide', join([94.5, 435.43].flatMap((x) => [0, 1, 2, 3].map((k) => cross4([x + 8 * Math.cos(k * Math.PI / 2), 227.5, 146.5 + 8 * Math.sin(k * Math.PI / 2)], UP, 3, k + 0.5, { head: 5, high: 1.9 })))), 'cad hole, photo');
  const motorAt = [22.1, 216, 134.5];
  put('cross_motor_caps', 'gantry', 'gantry', 'motorBlack', kit.motorCaps(20.5, 6), 'cad size, photo', { at: motorAt }); put('cross_motor_core', 'gantry', 'gantry', 'laminations', kit.motorCore(20.5, 6), 'cad size, photo', { at: motorAt }); put('cross_motor_shaft', 'gantry', 'gantry', 'polished', kit.motorShaft(20.5, 28.9), 'cad size; reaches the pulley\'s face, photo', { at: motorAt });
  put('cross_motor_screws', 'gantry', 'gantry', 'screw', join([6.6, 37.6].flatMap((x) => [200.5, 231.5].map((y) => socket([x, y, 162.03], FRONT, 'M3', 6.9, x + y)))), 'cad hole, photo');
  put('idler_pin', 'gantry', 'gantry', 'aluminium', kit.idlerPin(), 'photo; the CAD\'s is longer', { at: [456.4, 216, 137] });
  put('idler_boss', 'gantry', 'gantry', 'blueUp', kit.idlerBoss(), 'photo; size read by eye', { at: [456.4, 216, 161.95] });
  put('motor_pulley', 'pulley', 'motor_pulley', 'blackPlastic', kit.motorPulley(pulleyPhase()), 'cad size, photo; tooth count schematic', { at: [22.1, 216, 168.4] }); put('idler_pulley', 'idler', 'idler', 'aluminium', kit.idler(), 'cad size, photo', { at: [456.4, 216, 173.7] });
  put('belt', 'belt', 'gantry', 'beltBlack', null, 'photo', { bends: true });

  // ---- the carriage and its head ----
  put('carriage_block', 'carriage', 'carriage', 'blueUp', CAD.carriage, 'cad');
  for (const [level, y] of [['low', LOW], ['high', HIGH]]) { again(`carriage_bearing_${level}`, 'bearing_left', 'carriage', 'carriage', [156.4, y, DEPTH], along(RIGHT)); again(`carriage_seals_${level}`, 'bearing_seals_left', 'carriage', 'carriage', [156.4, y, DEPTH], along(RIGHT)); }
  put('belt_clamps', 'carriage', 'carriage', 'oxide', join([162.3, 201.9].map((x, k) => cross4([x, 245.58, 177.2], UP, 6.6, k, { head: 6, shank: 2.7 }))), 'cad hole, photo'); put('belt_clamp_washers', 'carriage', 'carriage', 'screw', join([162.3, 201.9].map((x) => washer([x, 244.76, 177.2], UP, 4.6, 1.6, 0.8))), 'photo');
  const tiltAxes = [UP, FRONT, RIGHT], P = PAN.pivot, shaft = scale(PAN.axis, -1), panAxes = [RIGHT, cross(shaft, RIGHT), shaft], local = (at, axes) => ([u, v, w]) => add(at, add(add(scale(axes[0], u), scale(axes[1], v)), scale(axes[2], w)));
  put('tilt_servo', 'carriage', 'carriage', 'blackPlastic', join(kit.servo(), kit.servoPlug()), 'cad', { at: TILT.pivot, axes: tiltAxes }); again('pan_servo', 'tilt_servo', 'tilt', 'tilt', P, panAxes);
  put('tilt_horn', 'tilt', 'tilt', 'oxide', kit.horn(), 'cad', { at: TILT.pivot, axes: tiltAxes }); again('pan_horn', 'tilt_horn', 'head', 'pan', P, panAxes);
  const servoBolts = (at, axes, ear, far, [front, rear]) => join([[-5, front], [5, front], [-5, rear], [5, rear]].flatMap(([u, v], k) => { const p = local(at, axes), up = axes[2], heads = far > ear ? -1 : 1; return [socket(p([u, v, ear + 0.84 * heads]), scale(up, heads), 'M4', Math.abs(far - ear) + 5.4, k), washer(p([u, v, ear + 0.03 * heads]), scale(up, heads), 3.9, 2.02, 0.8), hexNut(p([u, v, far - 0.03 * heads]), scale(up, -heads), 4, k)]; }));
  put('tilt_servo_screws', 'carriage', 'carriage', 'screw', join(servoBolts(TILT.pivot, tiltAxes, -15.9, -5.6, [14.5, -34.5]), place(kit.servoScrews(), TILT.pivot, tiltAxes)), 'cad hole, photo');
  put('pan_servo_screws', 'tilt', 'tilt', 'screw', join(servoBolts(P, panAxes, -7.68, -15.9, [14.65, -34.35]), place(kit.servoScrews(), P, panAxes)), 'cad hole, photo');
  put('bracket', 'tilt', 'tilt', 'blueUp', CAD.bracket, 'cad');
  put('hood', 'head', 'pan', 'blackPrint', CAD.hood, 'cad; colour photo');
  const inHood = local(P, panAxes);
  put('sensor_body', 'head', 'pan', 'blackPlastic', map(join(block([-16.9, -0.4, 7.7], [23.9, 13.2, 21.4], 1.2, 0.3), cylinderAt([-2.4, 13.2, 14.4], 4.5, 1.1), cylinderAt([6.9, 13.2, 14.4], 4.5, 1.1)), inHood), 'cad size, photo');
  put('sensor_lenses', 'head', 'pan', 'lens', map(join(lensAt([-2.4, 14.3, 14.4]), lensAt([6.9, 14.3, 14.4])), inHood), 'photo');
  const strapAxes = [panAxes[0], panAxes[2], scale(panAxes[1], -1)]; put('strap', 'tilt', 'tilt', 'strap', strap(), 'photo', { at: P, axes: strapAxes, coords: strapWeave });
  for (const servo of Object.keys(LEADS)) for (const wire of Object.keys(LEAD_WIRES)) put(`${servo}_servo_${wire}`, servo === 'tilt' ? 'carriage' : 'tilt', LEADS[servo].rides, `wire${wire[0].toUpperCase()}${wire.slice(1)}`, null, 'photo; run schematic', { bends: true });

  // ---- the two home switches ----
  for (const [name, mount, place3] of [['height', CAD.heightSwitchMount, SWITCH.height], ['across', CAD.acrossSwitchMount, SWITCH.across]]) {
    const group = `switch_${name}`, first = name === 'height', { at, axes } = place3;
    put(`${name}_switch_mount`, group, 'fixed', 'blueUp', mount, 'cad');
    if (first) { put('height_switch', group, 'fixed', 'blackPlastic', kit.switchBody(), 'cad size, photo', { at, axes }); put('height_switch_foot', group, 'fixed', 'ivory', kit.switchFoot(), 'photo', { at, axes }); put('height_switch_screws', group, 'fixed', 'screw', kit.switchScrews(), 'cad hole, photo', { at, axes });
      put('height_lever', 'lever_height', 'lever_height', 'screw', kit.switchLever(), 'photo; stroke schematic', { at, axes }); }
    else { again('across_switch', 'height_switch', group, 'fixed', at, axes); again('across_switch_foot', 'height_switch_foot', group, 'fixed', at, axes); again('across_switch_screws', 'height_switch_screws', group, 'fixed', at, axes); again('across_lever', 'height_lever', 'lever_across', 'lever_across', at, axes); }
  }
  // each switch's two wires: down from its terminals and away behind the motor housing (their colours from photographs; where they run is
  // schematic: from the right one by the housing's side to the stop box, from the left one along the board's edge to the electronics box)
  const lead = (...points) => tube(through(points, 6), 0.7, 8), LOOSE = ['wires', 'fixed'];
  put('across_wire_red', ...LOOSE, 'wireRed', lead([116.6, 87.7, 167.75], [114.2, 87.5, 167.4], [112.2, 85.8, 164.4], [113, 81.6, 159.4], [117.6, 73, 156], [118.7, 58, 155], [118.9, 34, 151], [120.8, 15, 139], [126.8, 10, 119], [131.6, 12.6, 103], [133, 18.2, 95]), 'photo; run schematic', { degrees: 60 });
  put('across_wire_brown', ...LOOSE, 'wireOlive', lead([116.6, 87.7, 172.75], [113.6, 87.2, 172.4], [110.2, 84.2, 168.4], [110.6, 79, 157.2], [116.8, 69, 153], [118.6, 54, 151.6], [118.8, 30, 147.6], [119.4, 12.6, 135.6], [124.2, 8, 117], [130.4, 14.4, 103.4], [133.1, 24.6, 95]), 'photo; run schematic', { degrees: 60 });
  put('height_wire_teal', ...LOOSE, 'wireTeal', lead([31.85, 86.6, 139.7], [31.9, 83.4, 139.8], [32.4, 74, 139.4], [33.2, 52, 137], [33.3, 26, 131], [33.4, 10.6, 121], [33.7, 7.9, 109], [39, 7.8, 98.6], [58, 7.8, 81], [74, 7.8, 62.6], [84.6, 7.8, 54.2], [98, 7.8, 53.4], [130, 7.8, 53.4], [160, 8, 53], [174.6, 13, 42.6], [180.6, 20.6, 34.6], [187, 22.6, 32.8]), 'photo; run schematic', { degrees: 60 });
  put('height_wire_black', ...LOOSE, 'wireBlack', lead([26.85, 86.6, 139.7], [26.9, 82.6, 140], [29.8, 72, 141], [32, 50, 139.4], [31.6, 30, 135.6], [31.5, 17, 127.4], [31.6, 10.6, 118], [32.2, 8.6, 109], [34.2, 8.6, 103], [38, 8.1, 96.4], [56.6, 7.8, 79.6], [72.6, 7.8, 61.2], [83.4, 7.8, 52.6], [97.4, 7.8, 51.7], [130, 7.8, 51.7], [160, 8, 51.2], [173.6, 12.4, 40], [179.6, 20.4, 31], [187, 22.6, 29.4]), 'photo; run schematic', { degrees: 60 });
  put('switch_mount_screws', 'switch_across', 'fixed', 'oxide', join([87.7, 102.1].map((x) => cross4([x, 72.8, 165.6], UP, 3.8, x))), 'cad hole, photo');

  // ---- the electronics box, its foil, its back plate and fan ----
  put('box_shell', 'box', 'fixed', 'blueUp', CAD.box, 'cad');
  put('push_button', 'box', 'fixed', 'blackPlastic', lathe([[0, 0.05], [4.3, 0.05], [4.3, 1.34], [6.3, 1.34], [6.5, 1.6], [6.1, 2.5], [4.9, 2.7], [4.8, 3.6], [4.2, 4.1], [0, 4.3]], 36), 'photo', { at: [BUTTON.at[0], 146.78, BUTTON.at[1]], axes: along(UP) });
  // (three short black ties, each out of one of the vents and back in at the next)
  put('vent_ties', 'foil_front', 'fixed', 'blackPlastic', join([[236.1, 46.2], [246.1, 46.2], [266.1, 36.2]].map(([x, z], k) => tube(through([[x, 143.8, z + 0.4], [x + 0.2, 147, z + 1.1], [x - 0.3, 148.9, z + 3], [x + 0.5 - 0.4 * k, 149.2, z + 5], [x + 0.3, 148.8, z + 7], [x, 146.8, z + 8.9], [x, 143.8, z + 9.6]], 5), 1, 8, { outline: circle(0, 0, 1, 8).map(([a, b]) => [1.25 * a, 0.8 * b]) }))), 'photo; which vents from two photographs');
  const copper = foil(); for (const name of ['front', 'left', 'right']) { put(`foil_${name}`, `foil_${name}`, 'fixed', 'copper', copper[name], 'photo; sheets and folds schematic', { raw: true }); put(`foil_${name}_top`, `foil_${name}`, 'fixed', 'copperTop', copper[name].top, 'photo; sheets and folds schematic', { raw: true }); }
  for (const name of ['front', 'left', 'right']) put(`foil_${name}_inner`, `foil_${name}`, 'fixed', 'copperInner', copper[name].inner, 'the same sheet from behind', { raw: true });
  put('box_back_plate', 'box_back', 'fixed', 'blueFlat', CAD.boxBack, 'cad');
  put('box_shade', 'box_shade', 'fixed', 'shade', join(block([191.6, 9, 17], [338.3, 141.7, 17.4], 2.2), block([192.6, 9.2, 18], [337.3, 9.6, 46.4]), block([192.6, 9.2, 12], [337.3, 9.6, 16.8]), block([204, 141, 28], [328, 141.5, 64.5]), block([232, 140.4, 17.6], [300, 140.9, 27]), block([232, 140.4, 12.2], [300, 140.9, 16.8]), ...[190.3, 339.4].map((x) => block([x, 12.4, 18.4], [x + 0.3, 96, 46.6])), ...VENTS.map(([x, z]) => place(lathe([[0, 0], [3.05, 0], [3.05, 0.4], [0, 0.4]], 16), [x, 143.2, z], along(UP)))), 'stands for the unlit inside');
  const backFan = [266.25, 89.45, 6.4 - 0.03 - kit.PAD], backAxes = [LEFT, UP, BACK], frontFan = [264.75, 59.95, 117.34 + 0.03 + kit.PAD];
  put('back_fan_frame', 'box_back', 'fixed', 'fanFrame', kit.fanFrame(), 'photo; 92.5 mm from the CAD holes; depth read from photographs', { at: backFan, axes: backAxes }); put('back_fan_pads', 'box_back', 'fixed', 'fanPad', kit.fanPads(), 'photo', { at: backFan, axes: backAxes }); put('back_fan_rotor', 'box_back', 'back_rotor', 'fanBlade', kit.fanRotor(), 'photo', { at: backFan, axes: backAxes });
  put('back_fan_ring', 'box_back', 'back_rotor', 'paleRing', kit.fanRing(), 'photo', { at: backFan, axes: backAxes });
  put('back_fan_screws', 'box_back', 'fixed', 'screw', join(kit.FAN_HOLES.map(([x, y], k) => socket(add(backFan, [-x, y, -kit.FAN_DEEP - 0.03]), BACK, 'M4', kit.FAN_DEEP + 8, k))), 'photo');
  put('back_fan_lead', 'box_back', 'fixed', 'wireBlack', join([-1, 0, 1].map((k) => tube(through([[221.6, 71.5 + 1.7 * k, 1.2], [217.5, 70.6 + 1.7 * k, 0.2], [213.5, 69 + 1.6 * k, 1.4], [211.4, 68 + 1.5 * k, 4.2], [211, 67.7 + 1.4 * k, 6.6]], 5), 0.8, 8))), 'photo');
  put('back_plate_holes', 'box_back', 'fixed', 'shade', lathe([[0, 0], [4.3, 0], [4.3, 0.3], [0, 0.3]], 24, 0.1), 'photo', { at: [211, 67.7, 6.38], axes: along(BACK) });
  put('back_plate_screw', 'box_back', 'fixed', 'oxide', socket([265.2, 11.6, 3.45], UP, 'M3', 6.2, 0.4), 'photo');
  // ---- the supply, its end cover and the fan in front ----
  const supply = [180.6, 6.8, 78];
  put('supply_case', 'supply', 'fixed', 'sheetSteel', kit.toned(kit.supplyCase(), kit.supplyDark), 'cad size, photo', { at: supply }); put('supply_board', 'supply', 'fixed', 'board', kit.supplyBoard(), 'schematic', { at: supply }); put('supply_coils', 'supply', 'fixed', 'coil', kit.supplyCoil(), 'schematic', { at: supply });
  put('supply_capacitors', 'supply', 'fixed', 'capacitor', kit.supplyCapacitors(), 'schematic', { at: supply }); put('supply_blocks', 'supply', 'fixed', 'beltBlack', join(kit.supplyBlocks(), block([1.2, 4, 5.23], [11, 31, 20], 0.5, 0.3)), 'schematic', { at: supply });
  put('supply_shade', 'supply', 'fixed', 'shade', kit.supplyShade(), 'stands for the unlit inside', { at: supply });
  put('supply_label', 'supply', 'fixed', 'label', kit.supplyLabels(), 'photo; left blank', { at: supply });
  put('supply_cover', 'supply', 'fixed', 'blueUp', endCover(), 'photo');
  put('fan_mount', 'supply_fan', 'fixed', 'blueUp', CAD.fanMount, 'cad');
  again('front_fan_frame', 'back_fan_frame', 'supply_fan', 'fixed', frontFan); again('front_fan_pads', 'back_fan_pads', 'supply_fan', 'fixed', frontFan); again('front_fan_rotor', 'back_fan_rotor', 'supply_fan', 'front_rotor', frontFan); again('front_fan_ring', 'back_fan_ring', 'supply_fan', 'front_rotor', frontFan);
  put('front_fan_screws', 'supply_fan', 'fixed', 'screw', join(kit.FAN_HOLES.filter(([, y]) => y < 0).map(([x, y], k) => socket(add(frontFan, [x, y, kit.FAN_DEEP + 0.03]), FRONT, 'M4', kit.FAN_DEEP + 5.2, k))), 'cad hole, photo');

  // ---- the emergency stop ----
  const stop = [132.4, 53.8, 75.4];
  put('stop_box', 'stop', 'fixed', 'blueUp', CAD.stopBox, 'cad'); put('stop_collar', 'stop', 'fixed', 'aluminium', join(kit.stopCollar(), kit.stopStem()), 'cad hole, photo', { at: stop, axes: along(UP) }); put('stop_cap', 'stop_cap', 'stop', 'stopRed', kit.stopCap(), 'photo', { at: stop, axes: along(UP) });
  put('stop_box_holes', 'stop', 'fixed', 'shade', place(HOLE, [136.4, 21.5, 95.46], along(FRONT)), 'photo');
  put('stop_box_shade', 'stop', 'fixed', 'shade', block([107.8, 7.2, 58.9], [156.6, 44.6, 92.7]), 'stands for the unlit inside');

  // ---- cables ----
  for (const name of Object.keys(SLEEVES)) put(`sleeve_${name}`, `sleeve_${name}`, 'fixed', 'braid', null, 'photo; hang schematic', { bends: true });
  put('fuse_holder', 'wires', 'fixed', 'blackPlastic', place(fuseHolder(), FUSE.at, FUSE.axes), 'photo');
  const wire = (radius, ...points) => tube(through(points, 6), radius, 10), boot = (u) => add(add(FUSE.at, scale(FUSE.axes[0], u)), scale(FUSE.axes[2], 6)), RUN = ['wires', 'fixed'];
  // from the stop box's front hole through the fuse to the supply; and two from the stop box and the electronics box into the blue cover
  put('fuse_wire', ...RUN, 'wireRed', join(wire(1.8, boot(-19), boot(-24), [137.6, 13.4, 126], [135.6, 17, 112], [136.2, 20.6, 101], [136.4, 21.5, 95]), wire(1.8, boot(19), boot(22.5), [180.2, 14.6, 100.4], [184.6, 19, 102.6], [186.8, 23.6, 101.2], [187, 24.4, 97.6])), 'photo; run schematic', { degrees: 60 });
  put('stop_wire', ...RUN, 'wireRed', join(wire(1.5, [158, 20, 80], [163, 20.4, 80.4], [169.4, 25, 81.6], [170.6, 38, 84.6], [173, 50.6, 89], [180, 54.4, 91], [196, 54.6, 91])), 'photo; run schematic', { degrees: 60 });
  put('box_wire_red', ...RUN, 'wireRed', wire(1.1, [187, 114, 25.4], [180.6, 113.2, 27.4], [169.8, 99, 45], [163.6, 78, 68], [166.4, 61, 87], [173, 58, 95.6], [182, 58, 96.4], [196, 57, 96.4]), 'photo; run schematic', { degrees: 60 });
  put('box_wire_white', ...RUN, 'wireWhite', wire(1.1, [187, 118, 21], [179.6, 118, 23.6], [167.6, 105, 41], [160.6, 84, 64], [163, 69, 84], [171, 65.6, 93], [182, 65.6, 93.6], [196, 66, 93.6]), 'photo; run schematic', { degrees: 60 });
  put('box_wire_teal', ...RUN, 'wireTeal', join(wire(1.1, [187, 37.9, 30], [179.6, 40.6, 31], [170.6, 53, 56], [168.6, 64, 77], [173.4, 69.4, 88], [182, 70, 89], [196, 72, 89]), wire(0.9, [187, 34, 24.2], [179, 34, 22.6], [174.6, 30.6, 21.4], [179, 27, 22.6], [187, 27.2, 24.2])), 'photo; run schematic', { degrees: 60 });
  put('box_wire_blue', ...RUN, 'wireBlue', wire(0.9, [187, 36.4, 26.4], [178, 37, 22.6], [171.8, 30.6, 19], [178, 24, 22.6], [187, 24.8, 26.4]), 'photo; run schematic', { degrees: 60 });
  put('box_wire_black', ...RUN, 'wireBlack', join([-1, 0, 1].map((k) => wire(0.85, [187, 79, 29 + 1.8 * k], [178.8, 80, 31 + 1.8 * k], [173.4, 88, 33 + 1.7 * k], [173, 99, 31 + 1.7 * k], [178.4, 111, 22.4 + 1.6 * k], [187, 113.8, 18.6 + 1.6 * k]))), 'photo; run schematic', { degrees: 60 });
  return list;
}
const FUSE = { at: [160, 6.86, 113.4], axes: [[0.684, 0, -0.7295], [-0.7295, 0, -0.684], [0, 1, 0]] };
const HOLE = lathe([[0, -0.3], [5.2, -0.3], [5.2, 0], [0, 0]], 28); // the dark mouth of a hole that the CAD's box does not have
// An in-line fuse holder: a base with a lead at each end, a lip, a ribbed cap and the cap's little loop. About its base's middle, the cap
// towards -Y; its size is read from two photographs against the parts beside it.
function fuseHolder() {
  const loop = lathe(circle(3.6, 0, 1.05, 8), 24), cap = extrude([[-11.6, -7.6], [-10.3, -26.4], [-8.9, -28], [8.9, -28], [10.3, -26.4], [11.6, -7.6]], [], 0.5, 11.4, 0.7);
  return join(block([-14, -5.4, 0], [14, 5.4, 12], 1.8, 0.6), block([-13, -8.2, -0.02], [13, -5, 12.7], 1.2, 0.5), cap, ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => block([1.9 * k - 0.45, -24.5, 11], [1.9 * k + 0.45, -10, 11.95], 0.3, 0.25)),
    ...[-1, 1].map((k) => place(lathe([[0, 0], [3.3, 0], [3.3, 2.4], [2.7, 2.9], [2.7, 5.4], [2.2, 5.9], [0, 5.9]], 20), [13.8 * k, 0, 6], along([k, 0, 0]))), place(loop, [15.4, -10, 6], along([0, 0, 1])));
}
export const SWITCH = Object.freeze({ height: { at: [26.85, 93.55, 139.7], axes: WORLD }, across: { at: [122.75, 87.7, 172.75], axes: [FRONT, RIGHT, UP] } });
// The strap round the pan servo and its bracket: a woven band 7 mm wide and 0.9 mm thick that leans forward as it goes up, its rounded
// loose end laid over it on top. In the plane across the servo (its own axes: X, along the shaft, and the band's width towards the back).
const rounded = (loop, r, n = 5) => loop.flatMap((p, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(r, la / 2.2, lb / 2.2), s = [p[0] + (a[0] - p[0]) * d / la, p[1] + (a[1] - p[1]) * d / la], e = [p[0] + (b[0] - p[0]) * d / lb, p[1] + (b[1] - p[1]) * d / lb]; return Array.from({ length: n + 1 }, (unused, k) => { const t = k / n; return [0, 1].map((c) => (1 - t) ** 2 * s[c] + 2 * t * (1 - t) * p[c] + t * t * e[c]); }); });
const STRAP = (() => { const loop = rounded([[11.4, -2.85], [11.4, -45.2], [-22.2, -45.2], [-22.5, -27], [-17.5, -20], [-17.5, -2.85]], 3.2); return area(loop) > 0 ? loop : loop.slice().reverse(); })();
const lean = ([x, y, z]) => [x, y, z + 0.17 * (y + 24)];
function strap() {
  const end = place(extrude([[-16, 7.5], [1.5, 7.5], [4.4, 8.6], [5.6, 10.8], [4.4, 13], [1.5, 14.1], [-16, 14.1]], [], 0, 0.9, 0.25), [0, -45.24, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]);
  return map(join(extrude(STRAP, [inset(STRAP, 0.9)], 7.2, 14.4, 0.12), end), lean);
}
// Where a point of the strap is along it and across it: its weave is drawn there.
function strapWeave([x, y, z]) {
  let best = Infinity, along = 0, walked = 0;
  STRAP.forEach((a, i) => { const b = STRAP[(i + 1) % STRAP.length], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u), t = Math.min(l, Math.max(0, ((x - a[0]) * u[0] + (y - a[1]) * u[1]) / l)), d = Math.hypot(a[0] + u[0] * t / l - x, a[1] + u[1] * t / l - y); if (d < best) { best = d; along = walked + t; } walked += l; });
  return [along, z - 0.17 * (y + 24), 0];
}
// The blue cover over the supply's open end: a printed cap, open below and to the right, its left side a frame round a large window.
function endCover() {
  const across = (loop, holes, a, b, bevel) => place(extrude(loop, holes, a, b, bevel), [0, 0, 0], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]); // (z towards -X of the drawing)
  return join(across([[-110.7, 40], [-108.3, 40], [-108.3, 104.1], [-77.7, 104.1], [-77.7, 40], [-75.2, 40], [-75.2, 106.6], [-110.7, 106.6]], [], 174.6, 196.3, 0.4), across([[-108.4, 40], [-77.6, 40], [-77.6, 104.2], [-108.4, 104.2]], [[[-104.6, 48], [-81.4, 48], [-81.4, 100], [-104.6, 100]]], 174.6, 177.6, 0));
}
function cylinderAt([u, v, w], r, high) { return place(lathe([[0, 0], [r, 0], [r, high - 0.3], [r - 0.3, high], [r - 0.9, high], [r - 0.9, high - 0.35], [0, high - 0.35]], 32), [u, v, w], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]); }
function lensAt([u, v, w]) { return place(lathe([[0, -0.3], [3.5, -0.3], [3.5, 0], [2.6, 0.75], [1.3, 1.1], [0, 1.2]], 32), [u, v, w], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]); }
