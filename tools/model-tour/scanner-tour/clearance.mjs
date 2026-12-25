// The scanner's tour, part against part: at every tenth of a second in which something moves, no part may run into another further than the
// finished model has it (tools/scanner-20261223/check.mjs lists those seats: screws in their holes, the top frame let into the plates).
//   node tools/model-tour/scanner-tour/clearance.mjs [--step 0.1] [--beats result,frame] [--control | --control-wire]
//   SCANNER_PHONE=1 node ... --beats circuit      the circuit beat as a phone has it (stage.mjs)
// Allowed besides: parts of one unit against each other as they lie in the model; a screw in the holes it is turned into; what FINE lists.
// Left out: parts that are off the stage just then (a beat's `clear`), and the drawn layers of a clear sheet (its far edges, glints and corner
// lines): its two faces and its cut edge are the sheet.
// The circuit's wires count as two bodies each: their ends, which go into holes, under screws and into plugs (WIRE_ENDS), and all the rest of
// them, which may touch nothing.
// --control: puts one part where it must fail (the truss 12 mm down into the plates) and expects to hear of it. --control-wire: the same with one
// wire, 4 mm to the side, into the lane beside it.
import { at, channelsAt, parts, rig, timeline } from './stage.mjs'; // (first: see there)
import { readPackage, decode } from '../../steering-assembly-20261223/check.mjs';
import { crossing, tree } from '../../scanner-20261223/contact.mjs';
import { TOUCHING, PRESSED } from '../../scanner-20261223/check.mjs';
import { UNITS_PER_MM as S } from '../../../studio-scanner-motion-20261223.js';
import { ASSETS, SCREW_PARTS } from '../../../project-model-tour-scanner-rig-20261223.js';
import { PROPS, taller } from './kits.mjs';

const option = (name, other) => { const k = process.argv.indexOf(`--${name}`); return k > 0 ? process.argv[k + 1] : other; }, control = process.argv.includes('--control'), controlWire = process.argv.includes('--control-wire');
const STEP = Number(option('step', 0.1)), BEATS = option('beats', '')?.split(',').filter(Boolean);
const like = (pattern, name) => new RegExp(`^${pattern.replaceAll('*', '.*')}$`).test(name);
// Touching on purpose, mm: [a, b, deepest, why].
export const FINE = [
  ...SCREW_PARTS.map((name) => [name, '*', 9, 'a screw or nut going into the holes and nuts it belongs in']),
  ['back_plate_screw', '*', 9, 'a screw going into its hole'],
  ['truss_*', 'plate_*', 3, 'the top frame slides into the side plates\' notches'], ['truss_*', 'upper_clamp_*', 0.4, 'the top frame slides along the clamps'],
  ['top_clamp_*', 'plate_*', 0.4, 'the plate is a press fit in the top clamp'], ['foil_*', 'foil_*', 1.5, 'sheets laid over each other'], ['foil_*', 'box_shell', 1.2, 'the foil laid on the box'], ['foil_*', 'push_button', 0.5, 'the foil laid round the button'],
];
// What the ends of the circuit's wires go into, mm: a hole 2.2 deep with the bare end in it, a screw's plate, a plug on a part, a holder's cap.
const DEEP = { driver: 2.4, controller: 2.4 };
export const WIRE_ENDS = [
  ['links_*:driver_links*', 'driver_*:driver_board', 1.2, 'a jumper in its holes'],
  ['wire_*:end', 'driver_*:driver_*', DEEP.driver, 'a bare end in a hole of the breadboard'], ['wire_*:end', 'controller:controller_*', DEEP.controller, 'the same; the USB plug in its socket'],
  ['wire_*:end', 'terminals:*', 1.3, 'a bare end under its screw'], ['wire_*:end', 'converter:*', 1.3, 'a bare end under its screw'], ['wire_*:end', 'fuse_*:fuse', 1.6, 'a lead into the holder'],
  ['wire_*:end', 'fuse_holder', 1.6, 'a lead into the holder'], ['wire_*:end', 'stop_box*', 3, 'a lead into the box'],
  ['wire_coil_*:end', 'motor_*', 1.6, 'a plug on the motor'], ['wire_coil_*:end', 'cross_motor_*', 1.6, 'a plug on the motor'], ['wire_sensor_*:end', 'sensor_body', 1.6, 'a plug on the sensor'],
  ['wire_logic_supply:end', '*_switch_foot', 1.6, 'a plug on the switch'], ['wire_logic_supply:end', '*_switch', 1.6, 'a plug on the switch'], ['wire_logic_supply:end', 'push_button', 1.6, 'a plug on the button'],
  ['wire_switch_*:end', '*_switch_foot', 1.6, 'a plug on the switch'], ['wire_switch_*:end', '*_switch', 1.6, 'a plug on the switch'], ['wire_start_*:end', 'push_button', 1.6, 'a plug on the button'],
];
const SEATS = [...FINE, ...WIRE_ENDS, ...[...TOUCHING, ...PRESSED].map((p) => [p.a, p.b, p.deepest])];
const allowed = (a, b, deep) => SEATS.some(([x, y, d]) => deep <= d && ((like(x, a) && like(y, b)) || (like(x, b) && like(y, a))));

// The separate pieces, as bodies of their own.
// (the tour may use one piece several times: a stepper driver's board three times; the live scan's ring is the ring on a taller stem)
const props = readPackage(PROPS), meshes = props.manifest.nodes.map((node) => ({ name: node.name, group: node.group, position: Float32Array.from(decode(props, node.geometry.position)), index: decode(props, node.geometry.index) }));
const pieces = ASSETS.parts.flatMap(({ name, node }) => meshes.filter(({ group }) => group === (node === 'object' ? 'ring' : node)).map((mesh) => ({ ...mesh, ...(node === 'object' && { name: `object_${mesh.name}`, position: Float32Array.from(taller(mesh.position)) }) })).map((mesh) => ({ ...mesh, name: name === node && !['terminals', 'converter', 'controller'].includes(name) ? mesh.name : `${name}:${mesh.name}`, piece: name })));
const scaled = new Map(), wound = new Map();
// The circuit's wires as they lie at a pose, each as its ends and the rest.
const END = 7;
const wireBodies = (channels) => rig.procedural.filter((spec) => spec.toEnd).flatMap((spec) => {
  const pose = rig.pose(null, { channels }), place = rig.transform({ parts: new Map() }, pose, { name: spec.name });
  if (!place.visible || !(place.opacity > 0.02)) return [];
  const key = spec.shape(pose); let made = wound.get(spec.name);
  if (made?.key !== key) {
    const position = spec.positions(pose, new Float32Array(3 * spec.vertices)), index = spec.index(), end = spec.toEnd(pose), near = [], far = [];
    for (let t = 0; t < index.length; t += 3) { const ring = Math.min(...[0, 1, 2].map((k) => end[Math.floor(index[t + k] / spec.sides)])); (ring < END ? near : far).push(index[t], index[t + 1], index[t + 2]); }
    wound.set(spec.name, made = { key, list: [[near, ':end'], [far, '']].filter(([list]) => list.length).map(([list, tail]) => ({ name: spec.name + tail, position, index: Uint32Array.from(list), tree: tree(position, list) })) });
  }
  return made.list.map((body) => ({ ...body, group: 'circuit_wires', p: place.position, q: place.quaternion, own: spec.name }));
});
const pieceBodies = (channels) => pieces.map((part) => {
  const place = rig.transform({ parts: new Map() }, rig.pose(null, { channels }), { name: part.piece });
  if (!place.visible) return null;
  const k = place.scale?.[0] || 1, key = `${part.name}:${k}`;
  if (!scaled.has(key)) { const position = k === 1 ? part.position : part.position.map((v) => v * k); scaled.set(key, { position, tree: tree(position, part.index) }); }
  return { ...part, ...scaled.get(key), p: place.position, q: place.quaternion, own: part.piece };
}).filter(Boolean);

const rest = new Map(), restAt = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const deep = crossing(list[i], list[j]); if (deep > 0.02) rest.set(`${list[i].name} + ${list[j].name}`, deep); } };
restAt(at({}, { boxes: true }));
const order = new Map(parts.map((part, k) => [part.name, k]));
const LAYERS = /^(truss|plate_left|plate_right)_(through|line|glint|blue)$/;
const gone = (beat, t) => new Set((beat.clear || []).filter((spec) => (!spec.out || t >= spec.out[1]) && (!spec.in || t <= spec.in[0])).flatMap((spec) => spec.parts));
let poses = 0, last = '', met = new Map(), looked = 0;
// Two parts that have both gone the same way from where the model has them are to each other as they were: only pairs that have not are looked at.
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const turned = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
const home = new Map(parts.map((part) => [part.name, part.own]));
const wayOf = (body, k) => { const o = home.get(body.name); if (!o || (body.wrote !== undefined && body.wrote !== false)) return `own ${k}`; const q = times(body.q, [-o.quaternion[0], -o.quaternion[1], -o.quaternion[2], o.quaternion[3]]), s = q[3] < 0 ? -1 : 1, p = turned(q, o.position); return [...q.map((v) => v * s), ...body.p.map((v, c) => v - p[c])].map((v) => (Math.round(v * 1e6) || 0)).join(); };
for (const beat of timeline.beats) {
  if (BEATS?.length && !BEATS.includes(beat.id)) continue;
  for (let t = beat.start; t < beat.end; t += STEP) {
    const channels = channelsAt(t), key = JSON.stringify(channels);
    if (key === last) continue;
    last = key; poses++;
    const hidden = gone(beat, t - beat.start), list = [...at(channels, { boxes: true }), ...pieceBodies(channels), ...wireBodies(channels)].filter(({ name }) => !LAYERS.test(name) && !hidden.has(name));
    if (control) { const truss = list.filter((b) => b.group === 'truss'); for (const b of truss) b.p = [b.p[0], b.p[1], b.p[2] - 12 * S]; }
    if (controlWire) for (const b of list) if (b.own === 'wire_step_1') b.p = [b.p[0], b.p[1] - 4 * S, b.p[2]];
    const ways = list.map(wayOf);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], B = list[j];
      if (ways[i] === ways[j] || (A.own && A.own === B.own)) continue;
      looked++;
      const deep = crossing(A, B, 12 * S);
      if (deep < 0.05) continue;
      const was = rest.get(order.get(A.name) < order.get(B.name) ? `${A.name} + ${B.name}` : `${B.name} + ${A.name}`) || rest.get(`${A.name} + ${B.name}`) || 0;
      if (deep <= was + 0.05 || (!control && allowed(A.name, B.name, deep))) continue;
      const pair = `${beat.id}: ${A.name} + ${B.name}`, now = met.get(pair);
      if (!now || deep > now.deep) met.set(pair, { deep: +deep.toFixed(2), at: +(t - beat.start).toFixed(2), from: now?.from ?? +(t - beat.start).toFixed(2), to: +(t - beat.start).toFixed(2) });
      else now.to = +(t - beat.start).toFixed(2);
    }
  }
}
for (const [pair, { deep, at: when, from, to }] of [...met].sort((a, b) => b[1].deep - a[1].deep)) console.log(`${pair}  ${deep} mm at ${when} s (${from} to ${to})`);
console.log(JSON.stringify({ poses, pairs: looked, contacts: met.size, control: control || controlWire }));
process.exitCode = control || controlWire ? (met.size ? 0 : 1) : met.size ? 1 : 0;
