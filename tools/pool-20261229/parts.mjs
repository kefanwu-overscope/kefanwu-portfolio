// Every part of the launcher, and of what the tour sets beside it: shape, place, group, material. Lengths are millimetres in the launcher's frame
// (pool-frame-20261229.js), the pose of the CAD unless `pose` in package.mjs says otherwise. README.md: what is from the CAD, from the films, schematic.
import { MeshoptSimplifier as simplify } from '../lod/vendor/meshopt_simplifier.mjs';
import { BALL, chainPins, CUE, DRIVE, GAPS, IDLER, IDLER_SET, LASER, LINKS, MOTOR, PINION, PITCH, PIVOT, RACK_ACROSS, TEETH, TUBE } from '../../pool-frame-20261229.js';
import { linkPlace } from '../../pool-shapes-20261229.js';
import { add, block, circle, compact, crease, cylinder, extrude, flip, frame, helical, inset, join, lathe, map, move, nut, place, ring, roundedRect, scale, socketScrew, TAU, tidy, tube, unit } from '../scanner-20261223/mesh.mjs';
import { acrylic } from '../scanner-20261223/parts.mjs';
import { shopChuck, shopTurningTool } from '../../project-model-tour-steering-machines-20261221.js';
import { inPlace, printed, single } from './cad.mjs';
await simplify.ready;

export function thin(mesh, ratio, error = 0.004) {
  const m = crease(tidy(mesh, 1e-4), 33);
  const [kept] = simplify.simplifyWithAttributes(Uint32Array.from(m.index), Float32Array.from(m.position), 3, Float32Array.from(m.normal), 3, [0.02, 0.02, 0.02], null, Math.floor(m.index.length * ratio / 3) * 3, error, ['LockBorder']);
  return compact({ position: m.position, index: Array.from(kept) });
}
const list = []; let shown = true;
const put = (name, group, slot, mesh, { at = [0, 0, 0], angle = 33, visible = shown, done = false, span = null, color = null } = {}) => {
  const own = move(mesh, scale(at, -1)), made = done ? { ...own, normal: mesh.normal } : mesh.color ? crease({ ...own, color: mesh.color }, angle) : crease(tidy(own, 1e-4), angle);
  if (span) for (const p of span) { made.position.push(...p); made.normal.push(0, 0, 1); made.color?.push(1, 1, 1); }
  list.push({ name, group, slot, at, visible, mesh: color ? { ...made, color } : made });
};
const ACROSS = [0, 1, 0], along = (mesh, at, to = ACROSS) => place(mesh, at, frame(to)); // a turned shape's own axis z laid along `to`
const drive = (mesh) => move(mesh, [0, DRIVE, 0]);
// a socket screw seen from outside: its head stands on `at`, the shank goes the other way
const screws = (places, out, size = {}) => join(...places.map(([x, z, y]) => place(socketScrew({ head: 7, high: 4, flats: 3, shank: 4, long: 8, ...size }), [x, y, z], frame(out))));

// ---- the housing: the clear wall towards the viewer, the metal wall behind, floor, front, spacers, the bent cover ----
const wall = inPlace('HousingSide-1'), LIFTED = [1000, 1000, 1000], clear = acrylic(move(wall, LIFTED), 1300);
for (const [piece, slot] of [['through', 'acrylicFar'], ['face', 'acrylicFace'], ['edge', 'acrylicEdge'], ['glint', 'acrylicGlint'], ['line', 'acrylicLine']]) {
  const mesh = clear[piece], own = { ...move(mesh, scale(LIFTED, -1)), ...(mesh.color ? { color: mesh.color } : {}) };
  put(`clear_${piece}`, 'clear', slot, own, { angle: piece === 'face' ? 20 : 33, span: clear.span.map((p) => add(p, scale(LIFTED, -1))) });
}
put('side_plate', 'side', 'sheet', inPlace('HousingSide-2'));
put('floor', 'floor', 'cutPlate', inPlace('Floor-1'));
put('front_plate', 'front', 'cutPlate', inPlace('Updated Housing Front-1'));
put('offset_plate', 'front', 'cutPlate', inPlace('Offset Front Plate-1'));
put('front_standoffs', 'front', 'bar', join(...[1, 2, 3, 4].map((n) => inPlace(`1.75 cm Front Plate Standoff-${n}`))));
put('spacers', 'spacers', 'bar', join(...[4, 5, 6].map((n) => inPlace(`Stand_Off-${n}`))));
put('cover', 'cover', 'cover', inPlace('Sheet_Metal_Cover-2'));
const HOLES = { spacer: [[107.2, 92.6], [240.3, 50.1], [236.4, 98.2]], motor: [[221.9, 38.6], [199, 37.9], [184.9, 63.7], [199, 88.8], [221.9, 89.5], [235.7, 63.7]], box: [[173.9, 101.4], [152.2, 26.5], [235.7, 63.7]], switch: [[157.7, 106.3], [108.2, 106.3]] };
const NEAR = -26.6, FAR = 26.6;
put('spacer_screws', 'spacers', 'screw', join(screws(HOLES.spacer.map((p) => [...p, FAR]), [0, 1, 0]), screws(HOLES.spacer.slice(0, 1).map((p) => [...p, NEAR]), [0, -1, 0])));

// ---- the drive ----
{
  const at = [PINION.x, DRIVE, PINION.z], M = [MOTOR.x, DRIVE, MOTOR.z];
  put('pinion', 'pinion', 'blue', thin(drive(inPlace('PinionPart-1')), 0.7), { at });
  put('sprocket_mount', 'pinion', 'blue', drive(inPlace('Sprocket_Mount-1')), { at });
  // (the bought sprocket's plate, turned so that a pin of the chain lies in its gap)
  const plate = drive(inPlace('3310-0014-0028.step-1')); let best = [Infinity, 0]; for (let i = 0; i < plate.position.length; i += 3) { const x = plate.position[i] - at[0], z = plate.position[i + 2] - at[2], r = Math.hypot(x, z); if (r > 31.5 && r < best[0]) best = [r, Math.atan2(z, x)]; }
  const gap = TAU / TEETH.rack, by = (((GAPS.rack - best[1]) % gap) + gap) % gap, spun = map(plate, ([x, y, z]) => { const u = x - at[0], v = z - at[2]; return [at[0] + u * Math.cos(by) - v * Math.sin(by), y, at[2] + u * Math.sin(by) + v * Math.cos(by)]; });
  put('sprocket_rack', 'pinion', 'sprocket', thin(spun, 0.5), { at });
  put('pinion_screws', 'pinion', 'screw', join(...[[-8.5, -7.6], [7.3, 8.4], [8.4, -7.5], [-7.5, 7.4]].map(([x, z]) => along(socketScrew({ head: 7, high: 4, flats: 3, shank: 4, long: 6 }), [at[0] + x, -5.95 + DRIVE, at[2] + z], [0, -1, 0]))), { at });
  put('shaft', 'pinion', 'steel', along(cylinder(3.45, -31.5, 27, 28, 0.4), [at[0], 0, at[2]]), { at });
  put('shaft_collars', 'pinion', 'steel', join(...[[-24.4, -20.4], [18.9, 22.6]].map(([a, b]) => along(ring(3.5, 7, a, b, 28, 0.5), [at[0], 0, at[2]]))), { at });
  put('bearings', 'bearings', 'steel', join(...[-1, 1].map((s) => along(join(ring(3.55, 6.3, -26.7, -23.4, 28, 0.2), ring(3.55, 7.4, -27.9, -26.7, 28, 0.2)), [at[0], 0, at[2]], [0, s, 0]))));
  // (the motor's sprocket: the plate in one plane with the other, its hub towards the motor)
  const gapped = (n, outer) => { const r = PITCH / 2 / Math.sin(Math.PI / n), out = []; for (let k = 0; k < n; k++) { const g = k * TAU / n, c = [r * Math.cos(g), r * Math.sin(g)]; for (let i = 0; i <= 6; i++) { const a = g + Math.PI + (i / 6 - 0.5) * 2.3; out.push([c[0] + 2.62 * Math.cos(a), c[1] + 2.62 * Math.sin(a)]); } for (const s of [-1, 1]) { const a = g + Math.PI / n + s * 0.06; out.push([outer * Math.cos(a), outer * Math.sin(a)]); } } return out; };
  const order = gapped(TEETH.motor, 19.4); // (each gap is walked from its far flank: the outline must go round one way)
  const outline = Array.from({ length: TEETH.motor }, (unused, k) => { const own = order.slice(9 * k, 9 * k + 9); return [...own.slice(0, 7).reverse(), ...own.slice(7)]; }).flat(), flatOutline = outline.reduce((s, p, i) => s + p[0] * outline[(i + 1) % outline.length][1] - p[1] * outline[(i + 1) % outline.length][0], 0) < 0 ? outline.reverse() : outline;
  const turned = (points) => points.map(([x, y]) => [x * Math.cos(GAPS.motor) - y * Math.sin(GAPS.motor), x * Math.sin(GAPS.motor) + y * Math.cos(GAPS.motor)]);
  // (drawn in x and z, given a thickness across)
  const upright = (outlines, y0, y1) => { const m = extrude(outlines[0], outlines.slice(1), y0, y1, 0.15); return flip(map(m, ([x, z, y]) => [M[0] + x, y, M[2] + z])); };
  put('sprocket_motor', 'motor_turns', 'sprocket', upright([turned(flatOutline), circle(0, 0, 3.05, 20)], 10.1 + DRIVE, 12.9 + DRIVE), { at: M });
  put('motor_hub', 'motor_turns', 'steel', along(ring(3.05, 11, 12.9 + DRIVE, 20.4, 32, 0.5), [M[0], 0, M[2]]), { at: M });
  put('motor_shaft', 'motor_turns', 'steel', along(cylinder(3, 8, 32, 24, 0.3), [M[0], 0, M[2]]), { at: M });
  put('motor_gearbox', 'motor', 'steel', along(lathe([[0, 26.9], [6, 26.9], [6, 29.5], [18.2, 29.5], [18.5, 29.8], [18.5, 55], [19.3, 55], [19.6, 55.4], [19.6, 57], [0, 57]], 48), [M[0], 0, M[2]]));
  put('motor_can', 'motor', 'can', along(lathe([[0, 57], [18.6, 57], [18.6, 116.5], [18.2, 117], [0, 117]], 48), [M[0], 0, M[2]]));
  put('motor_cap', 'motor', 'black', along(lathe([[0, 117], [17.6, 117], [17.6, 124], [16.6, 126], [7, 126], [7, 129.6], [0, 129.6]], 40), [M[0], 0, M[2]]));
  put('motor_mount', 'motor', 'blue', join(inPlace('Motor_Mount-3'), inPlace('Motor_Mount-4')));
  put('motor_screws', 'motor', 'screw', screws(HOLES.motor.map((p) => [...p, 23.35]), [0, -1, 0], { head: 6, high: 0.01 + 3 }));
  // (the tensioner: the wheel between its washers on a bolt, which goes up and down in the side plate's slot)
  const I = [IDLER.x, 0, IDLER.cad];
  put('idler_wheel', 'idler', 'can', along(ring(2.1, IDLER.radius, 3.6, 16.2, 40, 0.8), [I[0], 0, I[2]]), { at: I });
  put('idler_spacer', 'idler', 'blue', inPlace('Idle_Pulley_Spacer-1'), { at: I });
  put('idler_bolt', 'idler', 'screw', along(join(cylinder(2, -1.5, 31, 16), place(socketScrew({ head: 7, high: 4, flats: 3, shank: 4, long: 1 }), [0, 0, 3.4], frame([0, 0, -1]))), [I[0], 0, I[2]]), { at: I });
  put('idler_nut', 'idler', 'steel', along(join(ring(2.05, 6, 26.65, 27.6, 24), move(nut(7, 3.2, 2.05), [0, 0, 27.6])), [I[0], 0, I[2]]), { at: I });
}
// The chain: every link the same number of corners, so that the page can lay them (pool-shapes-20261229.js); drawn here where they stand in the CAD's pose.
{
  const eight = (() => { const out = [], n = 9; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + 0.42 + (Math.PI - 0.84) * i / n; out.push([3.45 * Math.cos(a), 3.45 * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 0.42 + (Math.PI - 0.84) * i / n; out.push([PITCH + 3.45 * Math.cos(a), 3.45 * Math.sin(a)]); } return out; })();
  const plate = extrude(eight, [], 0, 0.8, 0.12), roller = lathe([[1.6, -1.5], [2.2, -1.5], [2.2, 1.5], [1.6, 1.5]], 12), pin = cylinder(1.25, -4.1, 4.1, 10, 0.15), slack = 0.02;
  const link = (kind) => { // 0 inner, 1 outer, 2 from an inner to an outer one (for an odd count)
    const w = (x) => { const u = Math.min(1, Math.max(0, (x - 2.6) / (PITCH - 5.2))); return kind === 0 ? 1.62 : kind === 1 ? 2.62 : 1.62 + u; };
    return crease(tidy(join(map(plate, ([x, y, z]) => [x, y, z + w(x) - slack * 0]), map(flip(plate), ([x, y, z]) => [x, y, -z - w(x)]), roller, pin), 1e-5), 33);
  };
  const kinds = [link(0), link(1), link(2)]; if (new Set(kinds.map((k) => k.position.length)).size > 1) throw new Error('The links differ in their corners');
  const pins = chainPins(IDLER.loose, 0), all = { position: [], normal: [], index: [] }; let base = 0;
  for (let k = 0; k < LINKS; k++) { const own = kinds[LINKS % 2 && k === LINKS - 1 ? 2 : k % 2], to = linkPlace(pins, k); for (let i = 0; i < own.position.length; i += 3) { all.position.push(...to.point(own.position[i], own.position[i + 1], own.position[i + 2])); all.normal.push(...to.way(own.normal[i], own.normal[i + 1], own.normal[i + 2])); } all.index.push(...own.index.map((v) => v + base)); base += own.position.length / 3; }
  put('chain', 'chain', 'chain', all, { done: true });
}
// ---- the rack on its drawer slide, the two latches on their pin ----
const rackAcross = (mesh) => move(mesh, [0, RACK_ACROSS, 0]);
put('rack', 'rack', 'blue', rackAcross(inPlace('RackPart-1')));
put('slide_inner', 'rack', 'bar', join(block([9.6, -14, 14.4], [226, 14, 15.6], 0, 0.15), block([9.6, -14, 6.2], [226, -12.9, 14.4], 0, 0.15), block([9.6, 12.9, 6.2], [226, 14, 14.4], 0, 0.15)));
put('slide_outer', 'slide', 'bar', join(block([12, -16.4, 3.6], [246, 16.4, 4.8], 0, 0.15), block([12, -16.4, 4.8], [246, -15.2, 13], 0, 0.15), block([12, 15.2, 4.8], [246, 16.4, 13], 0, 0.15)));
const pivot = [PIVOT[0], 0, PIVOT[1]];
put('latch_near', 'latches', 'latch', drive(inPlace('Latch-1')), { at: pivot }); put('latch_far', 'latches', 'latch', drive(inPlace('LatchR-1')), { at: pivot });
put('latch_pin', 'rack', 'steel', drive(inPlace('LatchPin-1')));
// ---- the trigger: two slotted bars, two printed frames, three spacers ----
for (const n of [1, 2]) { put(`trigger_bar_${n}`, 'trigger', 'bar', inPlace(`TriggerSlide-${n}`)); put(`trigger_frame_${n}`, 'trigger', 'blueUp', inPlace(`Trigger_Structure_${n}-1`)); }
put('trigger_spacers', 'trigger', 'bar', join(...[1, 2, 3].map((n) => inPlace(`Trigger_standoff-${n}`))));
for (const [name, side] of [['near', -1], ['far', 1]]) put(`trigger_screws_${name}`, 'trigger', 'screw', join(...[1, 2, 3].map((n) => { const p = inPlace(`Trigger_standoff-${n}`).position; let x = 0, z = 0; for (let i = 0; i < p.length; i += 3) { x += p[i]; z += p[i + 2]; } x *= 3 / p.length; z *= 3 / p.length; return along(socketScrew({ head: 6, high: 3, flats: 2.5, shank: 3, long: 5 }), [x, side * 35.45, z], [0, side, 0]); })));

// ---- the cue in its base ----
const BORE = [CUE.base, 0, CUE.z];
put('cue', 'cue', 'cue', along(lathe([[0, 3], [5, 3], [5, 149.7], [4.7, 150], [2.42, 150], [2.42, 156.6], [2.2, 156.9], [0, 156.9]], 48), [CUE.tip, 0, CUE.z], [1, 0, 0]));
put('cue_tip', 'cue', 'tip', along(lathe([[0, 0], [4.3, 0], [4.8, 0.5], [4.9, 3], [0, 3]], 40), [CUE.tip, 0, CUE.z], [1, 0, 0]));
const baseMesh = single('Cue_Base', ([X, Y, Z]) => [X + 21.1, Y + 2, Z + 51.7]);
put('cue_base', 'cue', 'base', baseMesh); void BORE;
// The tubing: rings along its way, laid by the page. The straight stock here only gives the rings' order (the first picture is written at once).
for (const n of [0, 1]) { const rings = TUBE_RINGS(), sides = 12, position = [], normal = [], index = []; for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) { const a = TAU * s / sides; position.push(r, 2 * Math.cos(a), 2 * Math.sin(a)); normal.push(0, Math.cos(a), Math.sin(a)); if (r + 1 < rings) { const i = r * sides + s, j = r * sides + (s + 1) % sides; index.push(i, i + sides, j, j, i + sides, j + sides); } } put(`tube_${n}`, 'tubes', 'tubing', { position, normal, index }, { done: true }); }
function TUBE_RINGS() { return 72; }

// ---- battery box, switch, laser ----
put('battery_box', 'battery', 'blueUp', single('Battery_Box', ([x, y, z]) => [x + 15.16, 376.6 - z, y + 0.1]));
put('battery_screws', 'battery', 'screw', screws(HOLES.box.map((p) => [...p, -31.75]), [0, -1, 0], { long: 4 }));
put('switch_mount', 'switch', 'blueUp', inPlace('Switch_Mount-1'));
put('switch_screws', 'switch', 'screw', screws(HOLES.switch.map((p) => [...p, 33.2]), [0, 1, 0], { long: 4 }));
const ROCK = [132.95, 44, 113]; // the middle of the rocker over the mount's open top
put('switch_boot', 'switch', 'rubber', join(extrude(roundedRect(ROCK[0] - 17, ROCK[1] - 12.5, ROCK[0] + 17, ROCK[1] + 12.5, 4, 5), [], 110.45, 112.6, 0.5), extrude(roundedRect(ROCK[0] - 14.6, ROCK[1] - 10.2, ROCK[0] + 14.6, ROCK[1] + 10.2, 3, 5), [roundedRect(ROCK[0] - 11.6, ROCK[1] - 7.2, ROCK[0] + 11.6, ROCK[1] + 7.2, 1.2, 4).reverse()], 112.6, 116.4, 0.4)));
{ // (the rocker: two faces that meet in a shallow valley)
  const half = 7, side = [[-11.2, 0], [11.2, 0], [11.2, 6.2], [0, 4.4], [-11.2, 6.2]], body = flip(map(extrude(side, [], -half, half, 0.3), ([x, z, y]) => [ROCK[0] + x, ROCK[1] + y, ROCK[2] + z])), top = (x) => ROCK[2] + 4.4 + 1.8 * Math.abs(x) / 11.2 + 0.06;
  put('rocker', 'rocker', 'rocker', body, { at: ROCK });
  const flat = (points) => { const position = points.flatMap(([x, y]) => [ROCK[0] + x, ROCK[1] + y, top(x)]), index = []; for (let i = 1; i + 1 < points.length; i++) index.push(0, i, i + 1); return { position, index }; };
  const o = { position: [], index: [] }; for (let i = 0; i < 24; i++) { const a = TAU * i / 24; for (const r of [1.5, 2.3]) o.position.push(ROCK[0] + r * Math.cos(a), ROCK[1] + r * Math.sin(a), top(r * Math.cos(a))); const j = (i + 1) % 24; o.index.push(2 * i, 2 * i + 1, 2 * j + 1, 2 * i, 2 * j + 1, 2 * j); }
  put('rocker_marks', 'rocker', 'white', join(flat([[-8.8, 0], [-5.2, -2.3], [-5.2, 2.3]]), flat([[8.8, 0], [5.2, 2.3], [5.2, -2.3]]), o), { at: ROCK });
}
put('motor_leads', 'motor', 'red', tube(tubePath([[MOTOR.x - 6, 127, 60], [MOTOR.x - 14, 134, 66], [MOTOR.x - 40, 128, 92], [MOTOR.x - 52, 90, 104], [MOTOR.x - 50, 66, 104], [162.05, 55, 100]]), 1.1, 8), { visible: true });
put('motor_leads_black', 'motor', 'rubber', tube(tubePath([[MOTOR.x + 4, 127, 58], [MOTOR.x - 8, 137, 62], [MOTOR.x - 38, 131, 88], [MOTOR.x - 50, 90, 100.6], [MOTOR.x - 49, 66, 100.6], [162.05, 57.5, 96]]), 1.1, 8));
function tubePath(points) { const out = []; for (let i = 0; i + 1 < points.length; i++) { const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const u = k / 6; out.push(b.map((v, n) => 0.5 * (2 * v + (c[n] - a[n]) * u + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * u * u + (3 * v - a[n] - 3 * c[n] + d[n]) * u * u * u))); } } out.push(points.at(-1)); return out; }
// (the mount's hole for its bolt stands over the cover's; its tube looks down past the front)
const LIGHT = ([x, y, z]) => [62.75 + z, 115.5 + (66.7 - x), 77.1 - y];
put('laser_mount', 'laser', 'blackPrint', single('Light Mount Final Version', LIGHT));
{
  const a = LASER.from, b = LASER.to, way = unit(add(a, scale(b, -1)));
  put('laser_body', 'laser', 'black', place(lathe([[0, 0], [5.6, 0], [5.6, 30], [4.4, 30.6], [4.4, 30], [0, 30]], 28), add(a, scale(way, -29.2)), frame(way)));
  put('laser_window', 'laser', 'lens', place(cylinder(4.3, 30, 30.25, 24), add(a, scale(way, -29.2)), frame(way)));
}

// ---- for the tour alone ----
shown = false;
put('mark_motor', 'marks', 'mark', along(flip(map(extrude([[10.2, -1.6], [17, -1.6], [17, 1.6], [10.2, 1.6]], [], 0, 0.3), ([x, z, y]) => [x, y, z])), [0, 0, 0], [0, 0, 1]).position ? flip(map(extrude([[11.4, -1.5], [16.4, -1.5], [16.4, 1.5], [11.4, 1.5]], [], 9.6 + DRIVE, 10.05 + DRIVE), ([x, z, y]) => [MOTOR.x + x, y, MOTOR.z + z])) : null, { at: [MOTOR.x, DRIVE, MOTOR.z] });
put('mark_rack', 'marks', 'mark', flip(map(extrude([[26.6, -1.6], [32.4, -1.6], [32.4, 1.6], [26.6, 1.6]], [], 9.6 + DRIVE, 10.05 + DRIVE), ([x, z, y]) => [PINION.x + x, y, PINION.z + z])), { at: [PINION.x, DRIVE, PINION.z] });
put('ball', 'ball', 'ball', lathe(Array.from({ length: 33 }, (unused, i) => { const a = -Math.PI / 2 + Math.PI * i / 32; return [Math.max(0, BALL.radius * Math.cos(a)), BALL.radius * Math.sin(a)]; }), 56), { angle: 60 });
// (the first print set: a box of thick plates, a rack with two lugs, a large fine-toothed wheel; the CAD of the time gives the parts, not their places)
const box = (name, to) => printed(`first/${name}`, to), set1 = (name, mesh) => put(`first_${name}`, 'first_set', 'blueSet', thin(mesh, 0.7));
set1('side', box('HousingSideTOLERANCED', ([x, y, z]) => [x - 110, 34.5 - y, z + 0.3])); set1('front', box('HousingFrontTOLERANCED', ([x, y, z]) => [y - 110, 25 - x + 0 * y, z + 0.3]));
set1('cue', box('Cue', ([x, y, z]) => [y - 212, x - 10, z + 6]));
set1('rack', box('PINIONPARTFINAL', ([x, y, z]) => [x - 40, y - 12.9, z + 14])); set1('wheel', box('RackFINAL', ([x, y, z]) => [y + 65, x - 19, z + 38]));
set1('latch', box('LatchTOLERANCED', ([x, y, z]) => [x - 62, y - 10, z + 14]));
set1('bar', box('TriggerSlideTOLERANCED', ([x, y, z]) => [x - 100, y - 32, z + 14]));
// (the second: the printed cue, rack, wheel and mounts, where the finished ones stand; the trigger's frames)
const two = (name, to) => printed(`second/${name}`, to), set2 = (name, mesh) => put(`second_${name}`, 'second_set', 'blueSet', thin(mesh, 0.8));
set2('cue', two('Cue', ([x, y, z]) => [y - 213, z - 17, x + 6.1])); set2('rack', two('RackPart', ([x, y, z]) => [x - 8, 38 - z - 5.9, y + 15.7]));
set2('wheel', two('PinionPart', ([x, y, z]) => [126.9 + y, x - 5, 36.2 + z])); set2('mount', two('Sprocket_Mount', ([x, y, z]) => [123.7 + x, y + 5, 33 + z]));
set2('motor_mount', two('Motor_Mount', ([x, y, z]) => [180 + x, y + 26, 33.4 + z]));
set2('frame_near', two('Trigger_Structure_1', ([x, y, z]) => [x - 101.6, z - 35.4, 26 + y - 5])); set2('frame_far', two('Trigger_Structure_2', ([x, y, z]) => [98.2 - x, 28.4 + 7 - z, 26 + y - 5]));

// ---- the lathe's chuck and tool (the steering tour's own machines, at this bar's size); the vise, its parallels and the end mill; the epoxy ----
const machine = (mesh, ratio) => { const k = 1 / 0.006125, m = { position: Array.from(mesh.position, (v) => v * k), index: Array.from(mesh.index) }, colour = mesh.color, normal = crease(m, 33);
  void normal; const flatNormal = Array.from({ length: m.position.length }, () => 0); for (let i = 0; i < m.index.length; i += 3) { const [a, b, c] = m.index.slice(i, i + 3), P = (n) => m.position.slice(3 * n, 3 * n + 3), u = P(b).map((v, j) => v - P(a)[j]), w = P(c).map((v, j) => v - P(a)[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, c]) for (let j = 0; j < 3; j++) flatNormal[3 * v + j] += n[j]; }
  for (let i = 0; i < flatNormal.length; i += 3) { const l = Math.hypot(flatNormal[i], flatNormal[i + 1], flatNormal[i + 2]) || 1; for (let j = 0; j < 3; j++) flatNormal[i + j] /= l; }
  const [kept] = simplify.simplifyWithAttributes(Uint32Array.from(m.index), Float32Array.from(m.position), 3, Float32Array.from([...Array(m.position.length / 3).keys()].flatMap((i) => [...flatNormal.slice(3 * i, 3 * i + 3), ...Array.from(colour.slice(3 * i, 3 * i + 3))])), 6, [0.02, 0.02, 0.02, 0.6, 0.6, 0.6], null, Math.floor(m.index.length * ratio / 3) * 3, 0.01, ['LockBorder']);
  const used = new Map(), out = { position: [], normal: [], color: [], index: [] }; for (const v of kept) { if (!used.has(v)) { used.set(v, out.position.length / 3); for (let j = 0; j < 3; j++) { out.position.push(m.position[3 * v + j]); out.normal.push(flatNormal[3 * v + j]); out.color.push(colour[3 * v + j]); } } out.index.push(used.get(v)); } return out; };
const baked = (name, group, mesh) => put(name, group, 'machine', { position: mesh.position, index: mesh.index, normal: mesh.normal }, { done: true, color: mesh.color });
baked('chuck', 'chuck', machine(shopChuck({ R: 40, L: 36, grip: 6.35, gripLength: 22, jaw: 20 }), 0.45));
baked('turning_tool', 'turning_tool', machine(shopTurningTool({ up: -1, slide: false }), 0.5));
{ // (the mill's own axes: the block's side view lies flat, x along the cue, y up the launcher; z is the spindle's)
  const TOP = -19.4, REST = -36.5, LOW = -62; // (the block stands on the parallels and out of the jaws, so that the part is cut clear of them)
  put('vise_fixed', 'vise', 'vise', join(block([-50, 25, LOW], [50, 50, TOP], 0, 0.8), block([-50, -66, LOW - 12], [50, 50, LOW], 0, 0.8))); put('vise_jaw', 'vise_jaw', 'vise', block([-50, -48, LOW + 0.3], [50, -23, TOP], 0, 0.8));
  put('vise_plates', 'vise', 'parallel', block([-48, 21, LOW + 6], [48, 25, TOP - 0.6], 0, 0.4)); put('vise_plate_jaw', 'vise_jaw', 'parallel', block([-48, -23, LOW + 6], [48, -19, TOP - 0.6], 0, 0.4));
  put('parallels', 'vise', 'parallel', join(block([-32, 16, LOW], [32, 19.4, REST], 0, 0.3), block([-32, -17.4, LOW], [32, -14, REST], 0, 0.3)));
  put('vise_screw', 'vise_jaw', 'steel', along(cylinder(7, -92, -48, 24, 0.6), [0, 0, -44]));
  const flutes = 4, r = 2.5, across = Array.from({ length: 48 }, (unused, i) => { const a = TAU * i / 48, f = ((a * flutes / TAU) % 1 + 1) % 1; return [a, f < 0.18 ? r : f < 0.62 ? r - 1.05 * Math.sin((f - 0.18) / 0.44 * Math.PI) ** 0.7 : r - 0.12]; }), column = Array.from({ length: 25 }, (unused, i) => i);
  const cutter = { position: [], index: [] }; column.forEach((c) => across.forEach(([a, q]) => { const t = a + c / 24 * 40 / r * 0.55; cutter.position.push(q * Math.cos(t), q * Math.sin(t), c / 24 * 40); })); for (let c = 0; c < 24; c++) for (let i = 0; i < 48; i++) { const j = (i + 1) % 48, a = c * 48 + i, b = c * 48 + j; cutter.index.push(a, b, a + 48, b, b + 48, a + 48); } cutter.position.push(0, 0, 0.3); for (let i = 0; i < 48; i++) cutter.index.push(cutter.position.length / 3 - 1, (i + 1) % 48, i);
  put('end_mill', 'end_mill', 'carbide', cutter, { angle: 40 }); put('end_mill_shank', 'end_mill', 'steel', cylinder(2.5, 40, 50, 28)); put('collet', 'end_mill', 'screw', lathe([[2.55, 48], [8, 48], [9.4, 50], [9.4, 54], [15, 55.5], [15, 69], [14, 70], [0, 70]], 6 * 6)); put('spindle_nose', 'end_mill', 'can', lathe([[0, 70], [19, 70], [20, 71], [20, 106], [0, 106]], 48)); void helical; void inset;
}
put('epoxy', 'epoxy', 'epoxy', along(join(ring(2.44, 2.56, 150.05, 156.7, 28), ring(2.44, 3.6, 149.95, 150.35, 28)), [CUE.tip, 0, CUE.z], [1, 0, 0]));
{ // (the plasma table: slats on edge under the plate, two clamps on its margin)
  put('plate_slats', 'plasma_table', 'vise', join(...Array.from({ length: 6 }, (unused, i) => block([-100 + 40 * i - 1.5, -92, -70], [-100 + 40 * i + 1.5, 92, -3.4], 0, 0.3))));
  const clamp = (x, side) => join(block([x - 9, Math.min(side * 66, side * 100), 5], [x + 9, Math.max(side * 66, side * 100), 15], 0, 1), block([x - 9, Math.min(side * 90, side * 100), -34], [x + 9, Math.max(side * 90, side * 100), 5], 0, 1), block([x - 9, Math.min(side * 72, side * 100), -44], [x + 9, Math.max(side * 72, side * 100), -34], 0, 1), move(cylinder(5, 0, 5, 20, 0.6), [x, side * 71, 0]), move(cylinder(4, 15, 22, 6), [x, side * 71, 0]));
  put('plate_clamps', 'plasma_table', 'screw', join(clamp(-78, 1), clamp(-78, -1), clamp(78, 1), clamp(78, -1)));
}
{ // (a plain torch, and the bolt and tab that do not enter, then do)
  put('torch', 'torch', 'black', lathe([[0, 14], [7, 14], [9, 20], [9, 62], [7.5, 66], [7.5, 120], [0, 120]], 32)); put('torch_nozzle', 'torch', 'parallel', lathe([[0.9, 0], [3.6, 0], [6.4, 9], [6.4, 14], [0.9, 14]], 32));
  put('test_bolt', 'test_bolt', 'screw', join(lathe([[0, -14], [1.6, -14], [2, -13.6], [2, 0], [0, 0]], 24), place(socketScrew({ head: 7, high: 4, flats: 3, shank: 4, long: 1 }), [0, 0, 0], frame([0, 0, 1]))));
}
export const parts = () => list;
