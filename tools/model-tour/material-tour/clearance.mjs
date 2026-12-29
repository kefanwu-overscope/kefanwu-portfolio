// The material tests' tour, part against part, at every thirtieth of a second in which something moves: what may touch is listed below, nothing else may.
//   node tools/model-tour/material-tour/clearance.mjs [--step 0.0333] [--beats cut,failure] [--control]
// Parts of the machine against each other are held to how they lie at rest. Left out: parts off the stage just then (a beat's `clear`), and markings.
// --control: the caliper 4 mm too near; it expects to hear of it.
import { buildTimeline, channelAt } from '../../../project-model-tour-20261221.js';
import { UNITS_PER_MM } from '../../../studio-scanner-motion-20261223.js';
import { crossing, tree } from '../../scanner-20261223/contact.mjs';
import { glbParts } from '../../material-test-20261227/kits.mjs';
import { machine } from '../../material-test-20261227/parts.mjs';
import { TOUR } from '../../../project-model-tour-materialTest-20261227.js';
import card, { TRAVEL, liftAt } from '../../home-models-20261224/projects/materialTest/card.mjs';
import { ASSETS, RIG, S } from '../../../project-model-tour-materialTest-rig-20261227.js';

const option = (name, other) => { const k = process.argv.indexOf(`--${name}`); return k > 0 ? process.argv[k + 1] : other; }, control = process.argv.includes('--control');
const STEP = Number(option('step', 1 / 30)), ONLY = option('beats', '')?.split(',').filter(Boolean), LEAST = 0.02;
export const timeline = buildTimeline(TOUR);
// [a, b, deepest mm, why]
export const TOUCHING = [
  ['strip', '*_jaws', 0.02, 'held between the jaws'], ['mt-film', '*_jaws', 0.4, 'held between the jaws'],
  ['mt-rod-*', 'mt-fixture', 0.4, 'the rod lies on its two rollers (its bow and its fold are added, not solved together)'], ['mt-rod-*', 'mt-nose', 0.25, 'the nose bears on the rod'],
  ['mt-blade', 'mt-cloth*', 1, 'the cut'], ['mt-blade', 'mt-table', 0.8, 'the blade runs along the steel edge'], ['mt-head', 'mt-table', 99, 'the head rides on its two rails, which run through it'], ['mt-blade', 'mt-head', 6, 'the blade in its head, which houses it'],
  ['mt-rod-left', 'mt-rod-right', 99, 'one rod'], ['mt-splinter-*', 'mt-rod-*', 99, 'the rod\'s own torn fibres'], ['mt-splinter-left', 'mt-splinter-right', 99, 'torn fibres of one rod'], ['mt-splinter-*', 'mt-nose', 0.3, 'the nose bears on the broken place'], ['mt-cloth-strip', 'strip', 99, 'one strip, handed over in the grips'], ['mt-caliper', 'mt-caliper-slide', 0.05, 'the slide on its beam'], ['mt-fixture', 'lower_adapter', 0.05, 'pinned in the adapter'], ['mt-nose', 'load_cell', 0.05, 'screwed to the load cell'],
];
const like = (pattern, name) => new RegExp(`^${pattern.replaceAll('*', '.*')}$`).test(name);
const DRAWN = /^mt-(line|name|mark|turning|kerf|reading|break|vine)/, body = (name, position, index) => ({ name, position, index, tree: tree(position, index) });
const packed = machine().map(({ name, group, part }) => ({ group, ...merge(name, part, ([x, y, z]) => [x, -z, y]) })), kits = glbParts().map(({ kit, node, part }) => ({ kit, node, ...merge(node, part, (p) => p) }));
function merge(name, part, turn) { const P = [], I = []; for (const own of part.slots.values()) { const from = P.length / 3; for (let i = 0; i < own.position.length; i += 3) P.push(...turn([own.position[i], own.position[i + 1], own.position[i + 2]])); I.push(...own.index.map((i) => i + from)); } return body(name, Float32Array.from(P), Uint32Array.from(I)); }
const state = RIG.prepare({ project: 'materialTest', source: { gaugeMm: 100 }, nodes: packed }), still = new Map(), moved = new Map();
const place = ({ position, quaternion }) => ({ p: position.map((v) => v / S), q: quaternion });
const ease = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
function clearness(beat, local, name) { let least = 1; for (const { parts, out, in: back } of beat.clear || []) if (parts.includes(name)) { let v = out ? 1 - ease((local - out[0]) / (out[1] - out[0])) : 0; if (back) v = Math.max(v, ease((local - back[0]) / (back[1] - back[0]))); least = Math.min(least, v); } return least; }
export function bodiesAt(t) {
  const beat = timeline.beats.find(({ end }) => t < end) || timeline.beats.at(-1), channels = Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), pose = RIG.pose(state, { channels }), list = [];
  for (const part of packed) { if (clearness(beat, t - beat.start, part.name) < 0.02) continue; const at = RIG.transform(state, pose, { name: part.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }); if (!at.visible) continue;
    if (!at.scale) { list.push({ ...part, ...place(at), key: at.position.join() }); continue; }
    const key = at.scale.join(); if (still.get(part.name)?.key !== key) still.set(part.name, { key, made: body(part.name, part.position.map((v, i) => v * at.scale[i % 3]), part.index) }); list.push({ ...still.get(part.name).made, ...place(at), key }); }
  for (const { name, file, node } of ASSETS.parts) { const at = RIG.transform(state, pose, { name }); if (at.visible && (at.opacity ?? 1) > 0.02) list.push({ ...kits.find((k) => k.kit === file && k.node === node), name, ...place({ ...at, position: at.position.map((v, i) => v + (control && /caliper/.test(name) && i === 0 ? -4 * S : 0)) }), key: [...at.position, ...at.quaternion].join() }); }
  for (const spec of RIG.procedural) { if (DRAWN.test(spec.name)) continue; const at = RIG.transform(state, pose, { name: spec.name }); if (!at.visible || (at.opacity ?? 1) < 0.02) continue; const own = at.scale || [1, 1, 1], key = (spec.changed ? String(spec.changed(pose)) : 'still') + own.join();
    if (moved.get(spec.name)?.key !== key) { const made = spec.build ? spec.build() : { position: spec.positions(pose, new Float32Array(3 * spec.vertices)), index: spec.index() }; moved.set(spec.name, { key, made: body(spec.name, Float32Array.from(made.position, (v, i) => v / S * own[i % 3]), Uint32Array.from(made.index)) }); }
    list.push({ ...moved.get(spec.name).made, ...place(at), key: key + at.position.join() }); }
  return { beat, list };
}
export function sweep({ step = STEP, only = ONLY } = {}) {
  const rest = new Map(), found = new Map(), seen = new Map(); let pairs = 0, poses = 0;
  const pair = (a, b) => [a.name, b.name].sort().join(' x '), both = (name) => packed.some((p) => p.name === name);
  const zero = packed.map((p) => ({ ...p, p: [0, 0, 0], q: [0, 0, 0, 1] })); for (let i = 0; i < zero.length; i++) for (let j = 0; j < i; j++) rest.set(pair(zero[i], zero[j]), crossing(zero[i], zero[j]) * UNITS_PER_MM);
  for (let k = 0; k <= Math.floor(timeline.duration / step + 1e-9); k++) {
    const { beat, list } = bodiesAt(k * step); if (only?.length && !only.includes(beat.id)) continue; poses += 1;
    for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
      const A = list[i], B = list[j], name = pair(A, B), key = `${A.key}|${B.key}`; if (seen.get(name) === key) continue; seen.set(name, key); pairs += 1;
      const allowed = both(A.name) && both(B.name) ? rest.get(name) + 0.03 : Math.max(0, ...TOUCHING.filter(([a, b]) => (like(a, A.name) && like(b, B.name)) || (like(a, B.name) && like(b, A.name))).map(([, , deep]) => deep)); if (allowed >= 99) continue;
      const deep = crossing(A, B) * UNITS_PER_MM; if (deep > Math.max(LEAST, allowed)) { const was = found.get(name); if (!was || deep > was.deep) found.set(name, { name, deep: +deep.toFixed(3), beat: beat.id, at: +(k * step - beat.start).toFixed(2) }); }
    }
  }
  return { poses, pairs, found: [...found.values()].sort((a, b) => b.deep - a.deep) };
}
// The homepage card's pass, frame by frame: what the crosshead carries against everything that stands still.
export function cardSweep() {
  const riding = packed.filter(({ group }) => CARD.riding.includes(group)), rest = packed.filter(({ group }) => !CARD.riding.includes(group) && !['strip', 'film'].includes(group)), found = [], still4 = [0, 0, 0, 1];
  for (let k = 0; k < card.frames; k++) { const y = TRAVEL * liftAt(k / (card.frames - 1)); for (const a of riding) for (const b of rest) { const deep = crossing({ ...a, p: [0, 0, y], q: still4 }, { ...b, p: [0, 0, 0], q: still4 }) * UNITS_PER_MM, was = k ? rested.get(a.name + b.name) : (rested.set(a.name + b.name, deep), deep); if (deep > was + 0.03) found.push(`${a.name} x ${b.name}: ${deep.toFixed(2)} mm at frame ${k}`); } }
  return found;
}
const CARD = { riding: ['cross', 'grip_high'] }, rested = new Map();
if (process.argv[1]?.endsWith('clearance.mjs')) { const { poses, pairs, found } = sweep(); console.log(`${poses} poses, ${pairs} pairs looked at, ${found.length} that should not touch`); for (const f of found) console.log(`  ${f.name}: ${f.deep} mm, ${f.beat} at ${f.at} s`); const pass = cardSweep(); console.log(`the card's ${card.frames} frames: ${pass.length} that should not touch`); for (const f of pass.slice(0, 5)) console.log(`  ${f}`); process.exitCode = Number(control ? !found.length : found.length + pass.length > 0); }
