// Every part of the finished car, and of the few things the tour sets beside it: shape, place, group, material. Lengths are millimetres in the
// car's frame (line-follower-frame-20261227.js). README.md says what is from the CAD, what is read from photographs and what is schematic.
import { MeshoptSimplifier as simplify } from '../lod/vendor/meshopt_simplifier.mjs';
import { CASTER, SENSORS, SWITCH, WIRE, WING } from '../../line-follower-frame-20261227.js';
import { bodiesOf, byLook, stl } from './cad.mjs';
import { add, block, circle, crease, cylinder, extrude, frame, join, lathe, map, move, panScrew, place, ring, roundedRect, scale, sub, through, tidy, tube, unit } from '../scanner-20261223/mesh.mjs';
import { tone } from './slots.mjs';
await simplify.ready;

const car = ([X, Y, Z]) => [X - 78.6, -(Z + 131.85), Y - 0.4]; // the finished car's CAD to the car's frame
const first = ([X, Y, Z]) => [X - 78.6, -(Z - 25.05), Y - 23.75]; // and the first prototype's
const inCar = (mesh, to = car) => map(mesh, to);
// Fewer triangles where nobody can tell: never a corner moved, and the edges of what is cut out of a larger mesh kept.
function thin(mesh, ratio, error = 0.004) {
  const m = crease(tidy(mesh, 1e-4), 33);
  const [kept] = simplify.simplifyWithAttributes(Uint32Array.from(m.index), Float32Array.from(m.position), 3, Float32Array.from(m.normal), 3, [0.02, 0.02, 0.02], null, Math.floor(m.index.length * ratio / 3) * 3, error, ['LockBorder']);
  return { position: m.position, index: Array.from(kept) };
}
const list = [];
let shown = true;
const put = (name, group, slot, mesh, { at = [0, 0, 0], angle = 33, like = null, visible = shown, done = false } = {}) => { list.push({ name, group, slot, at, visible, like, mesh: like ? null : done ? move(mesh, scale(at, -1)) : crease(move(tidy(mesh, 1e-4), scale(at, -1)), angle) }); };

// ---- the running gear: the same on both cars ----
for (const [side, sign] of [['right', -1], ['left', 1]]) {
  const S = side[0].toUpperCase() + side.slice(1), n = side === 'left' ? 1 : 2, at = [sign * 64.5, 0, 0];
  put(`tyre_${side}`, `wheel_${side}`, 'tyre', inCar(stl('gen2', `${S}_Wheel-1`)), { at });
  put(`hub_${side}`, `wheel_${side}`, 'nickel', inCar(stl('gen2', `Coupler-${n}`)), { at });
  put(`wheel_screws_${side}`, `wheel_${side}`, 'steel', join([0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + Math.PI / 2 * k; return place(panScrew({ head: 4.6, high: 1.8, shank: 2.6, long: 5 }), [sign * 71.6, 8 * Math.cos(a), 8 * Math.sin(a)], frame([sign, 0, 0])); })), { at });
  const motor = inCar(stl('gen2', `DC_Motor-${n}`)), cut = { brass: [], can: [], black: [] };
  for (let i = 0; i < motor.index.length; i += 3) { const t = motor.index.slice(i, i + 3), x = t.reduce((s, v) => s + Math.abs(motor.position[3 * v]), 0) / 3; cut[x > 41.8 ? 'can' : x > 32 ? 'brass' : x > 18 ? 'can' : 'black'].push(...t); }
  for (const [slot, index] of Object.entries(cut)) put(`motor_${slot}_${side}`, `motor_${side}`, slot, thin({ position: motor.position, index }, slot === 'brass' ? 0.2 : 0.4));
}
for (const [name, file] of [['clamp_right', 'Motor_Mount-1'], ['clamp_left', 'Motor_Mount-2'], ['clamp_middle', 'Motor_Mount_2-1']]) put(name, 'clamps', 'mount', inCar(stl('gen2', file)));
put('caster_ball', 'caster', 'steel', inCar(stl('gen2', 'Ball Caster-3')), { angle: 50 });
put('caster_spacer', 'caster', 'black', inCar(stl('gen2', 'Ball Caster Spacer-1')));

// ---- the controller, the drivers, the sensor boards ----
{
  const looks = byLook('ArduinoMega-2', 'ArduinoMega-1', (t, look) => { const x = (t[0] + t[3] + t[6]) / 3, z = (t[2] + t[5] + t[8]) / 3, y = (t[1] + t[4] + t[7]) / 3; return x < 42 && y > 1.9 && look === 'steel' && z > -50 ? 'black' : x < 40.5 && z < -66 && y > 2 && look === 'plastic_black' ? 'steel' : look; });
  put('controller_board', 'controller', 'teal', thin(inCar(looks.pcb_teal), 0.6)); put('controller_black', 'controller', 'black', thin(inCar(join(looks.plastic_black, looks.black || [], looks.printed_black || [])), 0.6));
  put('controller_steel', 'controller', 'steel', inCar(looks.steel)); put('controller_solder', 'controller', 'solder', thin(inCar(looks.solder), 0.5));
  for (const [side, file, twin] of [['right', 'Motor_Driver-4', 'Motor_Driver-2'], ['left', 'Motor_Driver-5', 'Motor_Driver-3']]) { const own = byLook(file, twin); put(`driver_board_${side}`, `driver_${side}`, 'green', thin(inCar(own.pcb_green), 0.4)); put(`driver_parts_${side}`, `driver_${side}`, 'black', thin(inCar(own.plastic_black), 0.6)); }
  for (const [side, file] of [['right', '8mm_pitch_sensor-3'], ['left', '8mm_pitch_sensor-4']]) {
    put(`array_${side}`, `array_${side}`, 'arrayBoard', thin(inCar(stl('gen2', file)), 0.35));
    // (what is printed on its back: a tick over each sensor, no name)
    const x0 = side === 'right' ? -67.5 : 19.5;
    put(`array_marks_${side}`, `array_${side}`, 'white', join(Array.from({ length: 7 }, (unused, i) => [block([x0 + 8 * i - 0.25, -144.6, -10.02], [x0 + 8 * i + 0.25, -141, -9.94]), block([x0 + 8 * i - 1.4, -143, -10.02], [x0 + 8 * i + 1.4, -142.55, -9.94])])));
  }
}

// ---- the printed chassis and the wing ----
put('chassis', 'chassis', 'chassis', inCar(stl('gen2', 'Lower_Chassis-1')));
put('wing_blade', 'wing', 'wing', inCar(stl('gen2', 'Spoiler-2')), { at: WING.middle, angle: 30 });
put('wing_arm_left', 'wing', 'mount', inCar(stl('gen2', 'Rear_Load-1'))); put('wing_arm_right', 'wing', 'mount', inCar(stl('gen2', 'Rear_Load-2')));
{
  // (the two silver screws of the film: through the ends of the arms, into the blade)
  const arm = inCar(stl('gen2', 'Rear_Load-1')); let top = -Infinity, back = -Infinity; for (let i = 0; i < arm.position.length; i += 3) { top = Math.max(top, arm.position[i + 2]); back = Math.max(back, arm.position[i + 1]); }
  put('wing_screws', 'wing', 'steel', join([24, -24].map((x) => place(panScrew({ head: 5.6, high: 2, shank: 3, long: 7 }), [x, back - 5.2, top - 0.05], frame([0, 0.12, 1])))));
}

// ---- the flat battery: a soft silver pack with its leads (rebuilt from the photographs over the CAD's plain box) ----
const pillow = ([x0, y0, z0], [x1, y1, z1], r = 3.4) => extrude(roundedRect(x0, y0, x1, y1, r, 5), [], z0, z1, 1.6);
put('battery_pack', 'battery', 'foil', join(pillow([-36.5, -34.4, -4.9], [36.5, -13.2, 10.8]), extrude(roundedRect(-37.6, -33, -36.2, -14.6, 0.5), [], 0.5, 9.4, 0.3)), { angle: 50 });
put('battery_tape', 'battery', 'black', join(block([-13, -34.7, -4.4], [-7.5, -12.9, 11.1], 0, 0.3), block([15, -34.7, -4.4], [20.5, -12.9, 11.1], 0, 0.3)));

// ---- read from the photographs alone ----
// The white breadboard across the front, with its two rails and its rows of holes.
{
  const B = { x: 42, y0: -168.5, y1: -143.2, z0: -5, z1: 3.6 }, holes = [];
  put('breadboard', 'breadboard', 'white', block([-B.x, B.y0, B.z0], [B.x, B.y1, B.z1], 0.8, 0.5));
  const row = (y, skip = 0) => { for (let i = 0; i < 30; i++) if (!skip || i % 6 !== 5) { const x = -36.83 + 2.54 * i; holes.push(block([x - 0.5, y - 0.5, B.z1 - 0.02], [x + 0.5, y + 0.5, B.z1 + 0.05])); } };
  for (const y of [-165.6, -163.06]) row(y, 1); for (let k = 0; k < 5; k++) row(-157.6 + 2.54 * k);
  put('breadboard_holes', 'breadboard', 'hole', join(holes)); put('breadboard_red', 'breadboard', 'red', block([-39, -167.4, B.z1 - 0.02], [39, -166.9, B.z1 + 0.06])); put('breadboard_blue', 'breadboard', 'blue', block([-39, -161.4, B.z1 - 0.02], [39, -160.9, B.z1 + 0.06]));
}
// The barrel plug in the controller's jack, with its green terminal; the yellow battery connector; the white balance plug; the small switch.
put('plug', 'plug', 'black', join(place(lathe([[0, 0], [4.6, 0], [4.9, 1], [4.9, 11], [5.6, 12], [5.6, 24], [5.2, 25], [0, 25]], 24), [-52.5, -86.9, 7.2], frame([-1, 0, 0]))), {});
put('plug_tip', 'plug', 'steel', place(cylinder(2.7, -6, 0.1, 20), [-52.5, -86.9, 7.2], frame([-1, 0, 0])));
put('plug_terminal', 'plug', 'terminal', block([-87.4, -92.4, 1.6], [-77.4, -81.4, 12.8], 0.4, 0.5));
put('plug_screws', 'plug', 'steel', join([-89.6, -84.2].map((y) => place(panScrew({ head: 3.4, high: 0.7, shank: 2, long: 2 }), [-82.4, y, 12.7]))));
put('battery_plug', 'battery_leads', 'yellow', join(extrude(roundedRect(32, -84.6, 47.5, -76.6, 2), [], 14.2, 22.2, 0.6))); put('battery_pins', 'battery_leads', 'brass', join([-83, -78.4].map((y) => place(cylinder(1.5, 0, 4, 14), [47.4, y, 18.2], frame([1, 0, 0])))));
put('balance_plug', 'battery_leads', 'white', block([50, -27, 4], [58.5, -16.5, 9.6], 0.5, 0.4));
// The toggle switch in the round hole of the arch at the front of the chassis (hole and arch: CAD; the kind of switch: photographs and the owner): red body
// with its steel strap behind the arch, bushing through the hole, nut in front of it, lever forwards. The lever turns up and down about SWITCH.pivot; up is on.
{
  const { hole: [x, y, z], pivot, tilt } = SWITCH, ahead = frame([0, -1, 0]), thread = [[0, 0], [2.8, 0], [2.8, 5.3]]; for (let k = 0; k < 5; k++) thread.push([2.45, 5.65 + 0.75 * k], [2.8, 6.0 + 0.75 * k]); thread.push([2.6, 9.4], [1.7, 9.4], [1.7, 7.4], [0, 7.4]);
  put('switch_body', 'switch', 'switchRed', join(block([x - 3.9, y + 0.8, z - 6.4], [x + 3.9, y + 9, z + 6.4], 0.4, 0.4), block([x - 3.4, y + 9, z - 5.2], [x + 3.4, y + 9.9, z + 5.2])));
  put('switch_metal', 'switch', 'steel', join(block([x - 4, y + 0.05, z - 6.5], [x + 4, y + 0.85, z + 6.9]), block([x - 3.4, y + 0.8, z + 6.38], [x + 3.4, y + 6.4, z + 6.9]), place(lathe(thread, 20), [x, y, z], ahead),
    ...[-4.4, 0, 4.4].map((d) => block([x - 1, y + 9.8, z + d - 0.4], [x + 1, y + 13.2, z + d + 0.4]))));
  put('switch_nut', 'switch', 'steel', place(extrude(Array.from({ length: 6 }, (unused, i) => [4.6 * Math.cos(i * Math.PI / 3), 4.6 * Math.sin(i * Math.PI / 3)]), [circle(0, 0, 3, 20)], 3.1, 5.2, 0.25), [x, y, z], ahead));
  put('switch_lever', 'switch', 'steel', place(lathe([[0, 1], [1.15, 1], [1.2, 4], [1.5, 11.6], [1.35, 12.8], [0.75, 13.5], [0, 13.6]], 18), pivot, frame([0, -Math.cos(tilt), Math.sin(tilt)])), { at: pivot });
}

// ---- jumpers: every one the same tube of rings, in one part a bundle (WIRE), so that it can be laid from its start to its end ----
const COLOUR = { red: '#b3161c', black: '#161618', blue: '#1b3796', orange: '#d85c12', yellow: '#dda408', white: '#e4e3df', purple: '#562a80', teal: '#0f7478', green: '#1f7038' };
function even(points, n) { const line = through(points, 14), way = [0]; for (let i = 1; i < line.length; i++) way.push(way[i - 1] + Math.hypot(...sub(line[i], line[i - 1]))); return Array.from({ length: n }, (unused, k) => { const s = way.at(-1) * k / (n - 1); let i = way.findIndex((v) => v >= s - 1e-9); if (i < 1) i = 1; const u = (s - way[i - 1]) / (way[i] - way[i - 1] || 1); return add(scale(line[i - 1], 1 - u), scale(line[i], u)); }); }
function loom(wires) {
  const out = { position: [], normal: [], index: [], color: [] };
  for (const { colour, points, r = 0.72 } of wires) {
    const line = even(points, WIRE.rings), mesh = tube(line, r, WIRE.sides), base = out.position.length / 3, tint = tone(COLOUR[colour]), n = WIRE.rings * WIRE.sides;
    if (mesh.position.length / 3 !== WIRE.corners) throw new Error(`a jumper of ${mesh.position.length / 3} corners`);
    for (let i = 0; i < WIRE.corners; i++) { const p = mesh.position.slice(3 * i, 3 * i + 3), k = i < n ? Math.floor(i / WIRE.sides) : i < n + WIRE.sides ? 0 : WIRE.rings - 1, way = i < n ? sub(p, line[k]) : k ? sub(line[k], line[k - 1]) : sub(line[0], line[1]); out.position.push(...p); out.normal.push(...unit(way)); out.color.push(...tint); }
    for (const i of mesh.index) out.index.push(base + i);
  }
  return out;
}
const wires = (name, group, items, more = {}) => put(name, group, 'wire', loom(items), { done: true, ...more });
const RAINBOW = ['purple', 'blue', 'orange', 'yellow', 'white', 'black', 'red'];
for (const [side, sign] of [['right', -1], ['left', 1]]) {
  // (seven signals of a sensor board to the controller's front header, gathered once on the way)
  wires(`signals_${side}`, `signals_${side}`, RAINBOW.map((colour, i) => { const from = sign * (31 + 3.2 * i), to = sign > 0 ? 40 - 2.54 * (6 - i) : -26 + 2.54 * (6 - i), knot = [sign * 47 + 1.5 * Math.cos(2.4 * i), -119 + 0.8 * Math.sin(2.4 * i), 13 + 1.5 * Math.sin(2.4 * i)];
    return { colour, points: [[from, -132.6, -9.4], [from + sign * 0.6, -130, -2], [from * 0.6 + knot[0] * 0.4 + sign * 5, -127, 7 + 0.4 * i], knot, [to * 0.6 + knot[0] * 0.4, -104, 21 - 0.3 * i], [to, -94.6, 18], [to, -92.6, 9]] }; }));
  put(`tie_${side}`, `signals_${side}`, 'black', place(ring(3, 3.9, -1.1, 1.1, 20, 0.2), [sign * 47, -119, 13], frame([-sign * 0.62, 0.55, 0.5])));
  // (power and signal from the breadboard to a driver)
  wires(`power_${side}`, `power_${side}`, [['red', 13], ['black', 16], ['red', 21], ['black', 25], ['blue', 30]].map(([colour, x], i) => { const to = sign * (22 + 4 * i); return { colour, points: [[sign * x, -148 - 2.54 * (i % 3), 2], [sign * x, -147 - 2 * (i % 3), 9 + i], [sign * (x * 0.55 + (22 + 4 * i) * 0.45), -134, 15 + 1.5 * (i % 2)], [to, -124.5, 5], [to, -122, -4.2]] }; }));
  // (a motor's and its encoder's leads to the controller's rear header, over the battery)
  wires(`drive_${side}`, `drive_${side}`, ['teal', 'yellow', 'white', 'black', 'red', 'blue'].map((colour, i) => { const from = sign * (14 + 1.3 * i), to = sign > 0 ? 34 - 2.54 * i : -26 + 2.54 * i; return { colour, points: [[from, -3 + 1.2 * i, 5.2], [from + sign * 2, -6 + i, 11 + 0.8 * i], [sign * (21 + 1.2 * Math.cos(2 * i)), -21, 16 + 1.4 * Math.sin(2 * i)], [to * 0.7 + sign * 6, -34, 19 + 0.5 * i], [to, -43.4, 17], [to, -44.4, 9]] }; }));
  put(`tie_drive_${side}`, `drive_${side}`, 'black', place(ring(2.6, 3.4, -1.1, 1.1, 20, 0.2), [sign * 21, -21, 15.9], frame([0, -1, 0.12])));
}
// (short jumpers on the breadboard itself)
wires('links', 'breadboard', [['blue', -33, -24, -165.6], ['red', -12, 2, -163.06], ['black', -20, -10, -150], ['blue', 8, 21, -165.6], ['red', 27, 36, -163.06]].map(([colour, a, b, y], i) => ({ colour, points: [[a, y, 2.4], [a + 0.4, y, 6], [(a + b) / 2, y + 1.5, 9 + i % 2], [b - 0.4, y, 6], [b, y, 2.4]] })));
wires('battery_wires', 'battery_leads', [['red', -29.4, -83], ['black', -25.6, -78.4]].map(([colour, y, to], i) => ({ colour, r: 1.35, points: [[36, y, 6], [41.5, y, 6.4], [52.5 + i, y - 11, 11], [53.6, -60 + 3 * i, 17.5], [44, -68, 21.5], [34, -74, 21.5], [28 - i, to + 1, 19.4], [33, to, 18.2]] })).concat(['red', 'white', 'yellow', 'black'].map((colour, i) => ({ colour, r: 0.55, points: [[36, -20 + 1.1 * i, 7], [42, -20 + 1.1 * i, 8.4], [46, -23 + 1.3 * i, 8], [50.4, -25 + 2.1 * i, 6.8]] }))));
// (the supply through the switch: from below the controller to its lower contact, from its upper one over its side to the breadboard)
wires('switch_leads', 'switch', [{ colour: 'red', r: 1.25, points: [[34, -88, -2.6], [28, -94, -1.2], [17, -97.5, 0], [7, -98.4, -1], [2, -98.6, -1.8], [-0.5, -98.6, -2.2]] }, { colour: 'red', r: 1.25, points: SWITCH.lead }]);
wires('plug_wires', 'plug', [['red', -89.6], ['black', -84.2]].map(([colour, y], i) => ({ colour, r: 1, points: [[-87, y, 6], [-91, y, 6], [-93 + i, y - 12, 4], [-84 + i, -112 - 2 * i, 3], [-60, -128 - i, 6], [-44 + i, -141 - i, 8], [-38 + 2.5 * i, -150, 3]] })));

// ==== from here on: only the tour shows these ====
shown = false;
// ---- the first prototype: its own upper deck, battery, standoffs and driver mounts from the CAD, its lower plate rebuilt simply (it is no longer in the CAD) ----
put('first_deck', 'first', 'chassis', inCar(stl('gen1', 'Top_Chassis-1'), first)); put('first_battery', 'first', 'blueWrap', inCar(stl('gen1', '12V Battery-1'), first), { angle: 40 });
put('first_standoffs', 'first', 'can', join([1, 2, 3].map((n) => inCar(stl('gen1', `27mm_Standoff-${n}`), first)))); put('first_mounts', 'first', 'mount', join([1, 2].map((n) => inCar(stl('gen1', `Driver_Mount-${n}`), first))));
{
  const half = [[0, 6], [18, 6], [18, 12], [33, 12], [33, -4], [47, -6], [50, -22], [48, -52], [36, -72], [22, -84], [17, -98], [17, -122], [26, -130], [46, -133], [62, -128], [71, -118], [72.5, -122], [66, -142], [50, -156], [28, -165], [0, -168]];
  const outline = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], slot = (s) => [[s * 30, -140], [s * 50, -138.5], [s * 58, -134.5], [s * 48, -146.5], [s * 34, -151]];
  put('first_plate', 'first', 'chassis', extrude(outline, [slot(1), slot(-1), roundedRect(-12, -70, 12, -30, 5)], -10, -5, 0.4));
  const board = (s) => [block([s > 0 ? 2 : -31, -160, -12], [s > 0 ? 31 : -2, -142, -10.4], 0.6)];
  put('first_array', 'first', 'arrayBoard', join(board(1), board(-1)));
  const knots = [[-30, -96, 48], [26, -88, 50], [30, -50, 49], [-26, -46, 51]];
  wires('first_wires', 'first', Array.from({ length: 22 }, (unused, i) => { const colour = ['yellow', 'teal', 'orange', 'white', 'purple', 'black', 'red', 'green', 'blue'][i % 9], s = i % 2 ? 1 : -1, x = s * (6 + 1.5 * i), k = knots[i % 4], j = [1.8 * Math.cos(2.4 * i), 1.8 * Math.sin(2.4 * i), 1.4 * Math.sin(1.7 * i)];
    return { colour, points: i < 16 ? [[x * 0.95, -148 - 2.54 * (i % 4), 2], [x * 1.02, -142, 14 + i % 5], [k[0] * 0.8 + s * 8, -116, 38 + 1.3 * (i % 6)], add(k, j), [s * (22 + (i % 3) * 2), -52 + 5 * (i % 5), 46], [s * 23.6, -46 + 5 * (i % 5), 34.5]]
      : [[s * 15, -4 + i % 4, 5], [s * 40, -2, 20 + i % 3], [s * 45, -24 - i, 40], add(knots[2 + i % 2], j), [s * 23, -30 - 3 * (i - 16), 44], [s * 23.4, -30 - 3 * (i - 16), 34.5]] }; }));
}
// ---- the scale: a plain kitchen scale without a name, its display towards the viewer. Its own frame: the middle of its plate, on the floor ----
put('scale_body', 'scale', 'scaleBase', extrude(roundedRect(-95, -188, 95, 98, 26, 10), [], 1.5, 15, 1.5)); put('scale_top', 'scale', 'scaleTop', extrude(roundedRect(-97, -190, 97, 100, 27, 10), [], 15, 22, 1.2));
put('scale_feet', 'scale', 'black', join([[-70, -160], [70, -160], [70, 72], [-70, 72]].map(([x, y]) => place(cylinder(8, 0, 1.6, 20), [x, y, 0]))));
put('scale_display', 'scale', 'display', block([-36, -178, 21.9], [36, -138, 22.25], 2, 0.05));
{
  // Three figures of seven bars; the bars stand in the order SEGMENTS gives them.
  const bars = [], W = 16, H = 29, T = 3.4, Z = [22.2, 22.5], bar = (x0, y0, x1, y1) => block([x0, y0, Z[0]], [x1, y1, Z[1]]);
  for (let d = 0; d < 3; d++) { const x = -31 + 23 * d, y = -172.5; bars.push(bar(x + T * 0.6, y + H - T, x + W - T * 0.6, y + H), bar(x + W - T, y + H / 2 + 0.4, x + W, y + H - 0.8), bar(x + W - T, y + 0.8, x + W, y + H / 2 - 0.4), bar(x + T * 0.6, y, x + W - T * 0.6, y + T), bar(x, y + 0.8, x + T, y + H / 2 - 0.4), bar(x, y + H / 2 + 0.4, x + T, y + H - 0.8), bar(x + T * 0.6, y + H / 2 - T / 2, x + W - T * 0.6, y + H / 2 + T / 2)); }
  const flat = join(bars), n = flat.position.length / 3 / 21; if (n !== Math.round(n)) throw new Error('the bars differ');
  put('scale_digits', 'scale', 'digit', { ...flat, normal: flat.position.flatMap((unused, i) => (i % 3 === 2 ? [0, 0, 1] : [])) }, { done: true });
}
// ---- the 4 mm board that was tried first: the same seven sensors on half the width ----
for (const [side, sign] of [['right', -1], ['left', 1]]) {
  const x = (i) => sign * (19.5 + 4 * i), low = Math.min(x(0), x(6)) - 2.6, high = Math.max(x(0), x(6)) + 2.6;
  put(`array4_${side}`, 'array4', 'arrayBoard', join(block([low, -154, -11.6], [high, -134, -10], 0.6), Array.from({ length: 7 }, (unused, i) => block([x(i) - 1.4, -146, -13], [x(i) + 1.4, -141, -11.5]))));
  put(`array4_marks_${side}`, 'array4', 'white', join(Array.from({ length: 7 }, (unused, i) => [block([x(i) - 0.25, -144.6, -10.02], [x(i) + 0.25, -141, -9.94]), block([x(i) - 1.1, -143, -10.02], [x(i) + 1.1, -142.55, -9.94])])));
}
export const parts = () => list;
export { car };
// The chassis' outline as its printer would walk it, and the wing's section (package.mjs hands both to the tour's numbers).
export function outlineAt(mesh, axis, at, digits = 1) {
  const [u, v] = [0, 1, 2].filter((k) => k !== axis), next = new Map(), key = (p) => p.map((x) => x.toFixed(2)).join(), P = (i) => mesh.position.slice(3 * i, 3 * i + 3), pieces = [];
  for (let i = 0; i < mesh.index.length; i += 3) { const t = [0, 1, 2].map((k) => P(mesh.index[i + k])), hits = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if ((a[axis] < at) !== (b[axis] < at)) { const s = (at - a[axis]) / (b[axis] - a[axis]); hits.push([a[axis] < at, [a[u] + s * (b[u] - a[u]), a[v] + s * (b[v] - a[v])]]); } } if (hits.length === 2) { const [from, to] = hits[0][0] ? [hits[0][1], hits[1][1]] : [hits[1][1], hits[0][1]]; if (key(from) !== key(to)) pieces.push([from, to]); } }
  for (const [a, b] of pieces) next.set(key(a), [a, b]);
  const loops = []; while (next.size) { let k = next.keys().next().value; const loop = []; while (next.has(k)) { const [a, b] = next.get(k); next.delete(k); loop.push(a.map((x) => +x.toFixed(digits))); k = key(b); } loops.push(loop); }
  return loops.sort((a, b) => b.length - a.length);
}
export { bodiesOf, CASTER, SENSORS };
