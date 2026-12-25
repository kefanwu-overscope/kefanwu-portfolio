// The scanner's electronics (project-model-tour-scanner-circuit-20261224.js) and its circuit beat (…-circuit-beat-20261224.js), in Node:
// every net of the wiring drawing is there and joins what it should, no wire runs through another in any of the three layouts, the wires grow
// and go dead as their channels say, the machine's own parts leave from and come back to exactly where they stand, and the beat fits between
// its neighbours, says nothing the page does not say and keeps the controller going after the stop.
// Against the boards and the machine, triangle by triangle: tools/model-tour/scanner-tour/clearance.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { buildTimeline, cameraAt, channelAt, tourConflicts } from '../../project-model-tour-20261221.js';
import { TOUR } from '../../project-model-tour-scanner-20261223.js';
import { RESTING } from '../../project-model-tour-scanner-rig-20261223.js';
import { CIRCUIT_PARTS, CIRCUIT_PIECES, LAID_NODES, NETS, WIRES, circuitSpecs, layout } from '../../project-model-tour-scanner-circuit-20261224.js';
import { CIRCUIT_BEAT, TIMES } from '../../project-model-tour-scanner-circuit-beat-20261224.js';
import { UNITS_PER_MM } from '../../studio-scanner-motion-20261223.js';
import { pack, parts, rig, state } from '../model-tour/scanner-tour/stage.mjs';

const root = new URL('../../', import.meta.url), read = (name) => readFileSync(new URL(name, root), 'utf8');
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const page = JSON.stringify({ a: roots.caseStudyData.scanner, b: roots.projectData.scanner, c: roots.caseStudySupplements.scanner }).toLowerCase();
const far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), timeline = buildTimeline(TOUR), beat = timeline.beats.find(({ id }) => id === 'circuit');
const channelsAt = (t) => Object.fromEntries(rig.channels.map((name) => [name, channelAt(timeline, beat.start + t, name)])), poseOf = (c) => rig.pose(state, { channels: { ...RESTING, ...c } });
const KINDS = ['wide', 'tall', 'box'];

test('Every net of the drawing is a wire of its own, and those that leave the box are not drawn inside it', () => {
  assert.equal(WIRES.length, 31); assert.equal(new Set(WIRES).size, 31);
  for (const kind of ['wide', 'tall']) for (const [name, net] of Object.entries(layout(kind).nets)) assert(net.runs.length > 0, `${name} in ${kind}`);
  const absent = Object.entries(layout('box').nets).filter(([, { runs }]) => !runs.length).map(([name]) => name).sort();
  assert.deepEqual(absent, [...[1, 2, 3].flatMap((k) => [`coil_a_${k}`, `coil_b_${k}`]), 'fuse_stop', 'supply_fuse', 'switch_across_leads', 'switch_height_leads', 'usb'].sort());
  const names = circuitSpecs().map(({ name }) => name); assert.deepEqual(names, [...WIRES, 'pulses']);
  for (const { name } of CIRCUIT_PARTS) assert(CIRCUIT_PIECES.includes(name), name);
  // the number of parts in one tour has a limit of 253
  const kit = JSON.parse(read('assets/studio-motion/scanner-20261223/' + /props-manifest\.\w+\.json/.exec(read('tools/model-tour/scanner-tour/kits.mjs'))[0])).nodes, of = (group) => kit.filter((n) => n.group === group).length;
  const count = pack.manifest.nodes.length + 2 * of('ring') /* (the live scan has its own) */ + of('target') + of('rule') + CIRCUIT_PARTS.reduce((s, { node }) => s + of(node), 0) + names.length;
  assert(count <= 253, `${count} parts`);
});

// The least room between two wires of different nets, each without its last stretch at either end, mm.
function room(kind, change = (line) => line) {
  const { nets } = layout(kind), found = [], lines = [];
  for (const net of Object.values(nets)) net.runs.forEach((run, j) => { const n = Math.ceil(run.long / 1.5), pts = Array.from({ length: n + 1 }, (unused, i) => run.on(run.long * i / n)).filter((p, i) => i * run.long / n > 7 && run.long - i * run.long / n > 7); if (pts.length) lines.push({ name: net.name, r: net.radius, p: change(pts, net.name) }); });
  for (let a = 0; a < lines.length; a++) for (let b = a + 1; b < lines.length; b++) {
    const A = lines[a], B = lines[b]; if (A.name === B.name) continue; let least = Infinity;
    for (const p of A.p) for (const q of B.p) { const d = far(p, q); if (d < least) least = d; }
    found.push([least - A.r - B.r, `${A.name} and ${B.name}`]);
  }
  return found.sort((x, y) => x[0] - y[0])[0];
}
test('No wire runs through another, on a wide stage, on a phone and in the box; and one laid in the next one\'s place is found', () => {
  for (const kind of KINDS) { const [least, pair] = room(kind); assert(least > 0.05, `${kind}: ${pair}, ${least.toFixed(2)} mm`); }
  const [least] = room('wide', (line, name) => (name === 'step_1' ? line.map(([u, v, h]) => [u + 3.4, v, h]) : line)); assert(least < 0, `the control was not found (${least.toFixed(2)})`);
});

test('A wire grows along its line from nothing to all of it, goes back the same way, and only the motors\' supply goes dead', () => {
  const specs = circuitSpecs().filter(({ name }) => name !== 'pulses'), flat = { laid: 1, plane: 1 };
  const reach = (spec, c) => { const p = spec.positions(poseOf({ ...flat, ...c }), new Float32Array(3 * spec.vertices)); let sum = 0; for (let i = 3 * spec.sides; i < p.length; i += 3 * spec.sides) sum += Math.hypot(p[i] - p[i - 3 * spec.sides], p[i + 1] - p[i + 1 - 3 * spec.sides], p[i + 2] - p[i + 2 - 3 * spec.sides]); return sum; };
  const hidden = (name, c) => !(rig.transform(state, poseOf({ ...flat, ...c }), { name }).visible);
  for (const spec of specs) {
    const [from, to] = NETS[spec.name.slice(5)][2];
    assert(hidden(spec.name, { circuit: from }), `${spec.name} before its time`); assert(!hidden(spec.name, { circuit: to }), `${spec.name} when it is there`);
    const [a, b, c] = [0.25, 0.6, 1].map((u) => reach(spec, { circuit: from + (to - from) * u })); assert(a < b && b < c, `${spec.name} grows`);
    const first = spec.positions(poseOf({ ...flat, circuit: from + (to - from) * 0.4 }), new Float32Array(3 * spec.vertices)); spec.positions(poseOf({ ...flat, circuit: 6.2 }), new Float32Array(3 * spec.vertices));
    assert.deepEqual(spec.positions(poseOf({ ...flat, circuit: from + (to - from) * 0.4 }), new Float32Array(3 * spec.vertices)), first, `${spec.name}: the same time gives the same wire`);
  }
  const paint = (spec, live) => { const attributes = { color: { array: new Float32Array(3 * spec.vertices) }, normal: { array: new Float32Array(3 * spec.vertices) } }; spec.positions(poseOf({ ...flat, circuit: 6.2, live }), new Float32Array(3 * spec.vertices), attributes); return attributes.color.array; };
  const dead = specs.filter((spec) => { const a = paint(spec, 1), b = paint(spec, 0); return a.some((v, i) => Math.abs(v - b[i]) > 0.02); }).map(({ name }) => name.slice(5)).sort();
  assert.deepEqual(dead, ['stop_fuses', ...[1, 2, 3].flatMap((k) => [`motor_supply_${k}`, `coil_a_${k}`, `coil_b_${k}`])].sort());
});

test('The machine\'s own parts leave from and come back to exactly where they stand', () => {
  for (const machine of [{ lift: -88, across: 2.4 }, { lift: -14, across: 100, press: 1 }]) for (const name of LAID_NODES) {
    const part = parts.find((p) => p.name === name); assert(part, name);
    const at = (laid) => rig.transform(state, poseOf({ ...machine, laid }), part.own), home = at(0), near = at(1e-6), there = at(1);
    assert(far(home.position, near.position) / UNITS_PER_MM < 0.02, `${name} starts beside its place`); assert(Math.abs(Math.abs(home.quaternion.reduce((s, v, k) => s + v * near.quaternion[k], 0)) - 1) < 1e-6, `${name} starts turned`);
    assert(far(home.position, there.position) / UNITS_PER_MM > 10 || Math.abs(home.quaternion.reduce((s, v, k) => s + v * there.quaternion[k], 0)) < 0.999, `${name} stays`);
  }
});

test('The circuit beat fits between its neighbours, moves without a jump and has only the page\'s words', () => {
  assert.deepEqual(tourConflicts(timeline), []);
  const i = timeline.beats.indexOf(beat), eps = 1e-4; assert.equal(timeline.beats[i - 1].id, 'homing'); assert.equal(timeline.beats[i + 1].id, 'calibration');
  // from Homing's last picture and into Calibration's first
  for (const name of rig.channels) { const before = channelAt(timeline, beat.start - eps, name); assert(Math.abs(channelsAt(eps)[name] - before) < 0.05, `${name} at the beginning`); }
  const after = Object.fromEntries(rig.channels.map((name) => [name, channelAt(timeline, timeline.beats[i + 1].start + eps, name)])), last = channelsAt(CIRCUIT_BEAT.duration - eps), [A, B] = [last, after].map((channels) => rig.pose(state, { channels }));
  for (const { own } of parts) { const a = rig.transform(state, A, own), b = rig.transform(state, B, own); assert(far(a.position, b.position) / UNITS_PER_MM < 0.1 && Math.abs(a.quaternion.reduce((s, v, k) => s + v * b.quaternion[k], 0)) > 1 - 1e-6 && (a.visible ?? true) === (b.visible ?? true), `${own.name} as Calibration finds it`); }
  assert(circuitSpecs().every(({ name }) => !rig.transform(state, A, { name }).visible));
  let before = null; const fades = CIRCUIT_BEAT.clear[0], left = (name, t) => (!fades.parts.includes(name) ? 1 : t < fades.out[1] ? 1 - (t - fades.out[0]) / (fades.out[1] - fades.out[0]) : t < fades.in[0] ? 0 : (t - fades.in[0]) / (fades.in[1] - fades.in[0])), names = [...parts.map(({ own }) => own), ...CIRCUIT_PIECES.map((name) => ({ name, group: name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }))];
  for (let t = 0; t < CIRCUIT_BEAT.duration; t += 1 / 60) {
    const pose = rig.pose(state, { channels: channelsAt(t) }), now = names.map((own) => { const { position, visible = true, opacity = 1 } = rig.transform(state, pose, own); return { position, there: visible ? opacity * Math.max(0, left(own.name, t)) : 0 }; });
    if (before) now.forEach(({ position, there }, k) => { const was = before[k]; assert(Math.abs(there - was.there) < 0.3, `${names[k].name} from ${was.there.toFixed(2)} to ${there.toFixed(2)} at ${t.toFixed(2)} s`); if (Math.min(there, was.there) < 0.02) return; const move = far(position, was.position) / UNITS_PER_MM; assert(move < 16, `${names[k].name} moves ${move.toFixed(1)} mm in 1/60 s at ${t.toFixed(2)} s`); });
    before = now;
  }
  for (const { text, source } of [CIRCUIT_BEAT.title, CIRCUIT_BEAT.line]) assert.equal(String(field(source)).toLowerCase().includes(text.toLowerCase().replace(/[.]$/, '')), true, text);
  for (const { label } of CIRCUIT_BEAT.overlays) for (const word of label.text.toLowerCase().split(' ')) assert(page.includes(word), `"${word}" of "${label.text}" is not a word of the page`);
});

test('After the stop the motors stand and the controller goes on; no motor turns faster than half a turn a second', () => {
  const D = 1 / 60; let after = 0;
  for (let t = 0.6; t < TIMES.back; t += D) for (const [turn, pulse] of [['turnX', 'pulseX'], ['turnY', 'pulseY']]) {
    const a = channelsAt(t), b = channelsAt(t + D), speed = (b[turn] - a[turn]) / D; assert(speed <= 0.51 && speed >= -1e-9, `${turn}: ${speed} turns a second`);
    if (t > TIMES.stop + 0.4) { assert.equal(speed, 0, `${turn} after the stop`); assert(b[pulse] > a[pulse], `${pulse} after the stop`); after++; }
    if (b[turn] > a[turn] + 1e-6) assert(a[pulse] > 0, `${turn} without a pulse`);
  }
  assert(after > 100); assert.equal(channelsAt(TIMES.stop + 0.6).live, 0); assert.equal(channelsAt(TIMES.stop - 0.2).live, 1);
  assert(cameraAt(timeline, beat.start + 8));
});
