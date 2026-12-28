// Does one part of the Javelin's tour ever run through another? Every part as the tour poses it, triangle against triangle:
//
//   node tools/model-tour/javelin-tour/clearance.mjs [--fps 30] [--phone] [report.json]
//
// The whole tour, at --fps places a second and at every key of its channels, by the tour's own rig, where a part is shown (one cleared to
// nothing is not). The aircraft turning as a whole (beats 3 and 4) moves no part against another, so it is left level here; it never turns while
// the stand is there (checked). Left out: parts of one group (one assembly), the wing slice against the wing it is taken from, the stick in the
// prototype it is put through, and the prototype against the aircraft it is laid over while one gives way to the other. Then three
// controls that must be found: a lower propeller turned round on the stand, a pack 6 mm to the side in its bay, the stand 2 mm high.
// Exits 1 on a failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, readPackage } from '../../steering-assembly-20261223/check.mjs';
import { cuts, tree, turn } from '../../javelin-20261223/check.mjs';
const args = process.argv.slice(2), take = (name) => { const at = args.indexOf(name); return at < 0 ? null : args.splice(at, 2)[1]; };
const FPS = Number(take('--fps') || 30), PHONE = args.includes('--phone') && args.splice(args.indexOf('--phone'), 1).length > 0;
if (PHONE) globalThis.matchMedia = () => ({ matches: true, addEventListener() {} }); // (the module reads the screen's shape once)
const { buildTimeline, channelAt } = await import('../../../project-model-tour-20261221.js');
const { TOUR, RIG, MM } = await import('../../../project-model-tour-javelin-20261223.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), index = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8'));
const pack = readPackage(index.projects.javelin.manifest.replace(/^.*studio-motion\//, '')), { manifest } = pack, timeline = buildTimeline(TOUR), state = RIG.prepare(manifest);
const trees = new Map(), treeOf = (node) => { const key = JSON.stringify(node.geometry); if (!trees.has(key)) trees.set(key, tree(decode(pack, node.geometry.position), decode(pack, node.geometry.index))); return trees.get(key); };
const own = RIG.procedural.filter(({ shadow }) => shadow !== false), bodies = [...manifest.nodes.map((node) => ({ name: node.name, group: node.group, mesh: treeOf(node) })), ...own.map((spec) => ({ name: spec.name, group: spec.group, spec, mesh: spec.body ? treeOf(manifest.nodes.find(({ name }) => name === spec.body.of)) : spec.build ? (({ position, index: order }) => tree(position, order))(spec.build()) : null }))];
const ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); }, ramp = ([a, b], t) => ease((t - a) / (b - a)); // (as the renderer's clearAt)
const cleared = (beat, t, name) => Math.min(1, ...(beat.clear || []).filter(({ parts }) => parts.includes(name)).map(({ out, in: back, floor = 0 }) => Math.max(1 - ramp(out, t - beat.start), floor, back ? ramp(back, t - beat.start) : 0)));
const beatAt = (t) => timeline.beats.find(({ end }) => t < end) || timeline.beats.at(-1), channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const failures = [];
function placed(t, channels, extra = {}) {
  const beat = beatAt(t), turning = ['pitch', 'yaw', 'roll'].some((name) => Math.abs(channels[name] || 0) > 1e-9);
  if (turning && channels.stand < 1) failures.push(`${beat.id} ${(t - beat.start).toFixed(2)}: the aircraft turns while the stand is there`);
  const pose = RIG.pose(state, { channels: { ...channels, pitch: 0, yaw: 0, roll: 0 }, t });
  return bodies.flatMap((body) => {
    const at = RIG.transform(state, pose, { name: body.name, group: body.group }); if (!at?.visible || (body.spec && at.opacity !== undefined && at.opacity < 0.002) || (!body.spec && cleared(beat, t, body.name) < 0.002)) return [];
    const mesh = body.mesh || tree(body.spec.positions(pose, new Float32Array(3 * body.spec.vertices)) || (() => { const array = new Float32Array(3 * body.spec.vertices); body.spec.positions(pose, array); return array; })(), body.spec.index());
    const position = at.position.map((v, k) => v + (extra[body.name]?.move?.[k] || 0) * MM), m = turn(at.quaternion), { mid, half } = mesh.nodes[0];
    return [{ ...body, mesh, position, matrix: m, moving: !body.mesh, quaternion: at.quaternion, mid: [0, 1, 2].map((k) => m[3 * k] * mid[0] + m[3 * k + 1] * mid[1] + m[3 * k + 2] * mid[2] + position[k]), half: [0, 1, 2].map((k) => Math.abs(m[3 * k]) * half[0] + Math.abs(m[3 * k + 1]) * half[1] + Math.abs(m[3 * k + 2]) * half[2]) }];
  });
}
const together = (a, b) => (a.group === b.group && !['cover_screws', 'tail_screws'].includes(a.group)) || (a.name === 'wing_slice' && /bottom_left/.test(b.name)) || (b.name === 'wing_slice' && /bottom_left/.test(a.name)) || (/^strap/.test(a.name) && /^strap/.test(b.name))
  || [[a, b], [b, a]].some(([one, other]) => one.group === 'prototype' && (other.group === 'proto_stick' || !other.group.startsWith('proto')));
const seen = new Map(); let looks = 0;
function touching(now) {
  const out = [];
  for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
    const a = now[i], b = now[j]; if ([0, 1, 2].some((k) => Math.abs(a.mid[k] - b.mid[k]) > a.half[k] + b.half[k]) || together(a, b)) continue;
    const key = a.moving || b.moving ? null : `${a.name}|${b.name}|${b.position.map((v, k) => (v - a.position[k]).toFixed(6))}|${a.quaternion.map((v) => v.toFixed(6))}|${b.quaternion.map((v) => v.toFixed(6))}`;
    let hit = key && seen.get(key); if (hit === undefined || hit === null) { looks += 1; hit = cuts(a.mesh, a, b.mesh, b) > 0; if (key) seen.set(key, hit); }
    if (hit) out.push(`${a.name} | ${b.name}`);
  }
  return out;
}
const times = new Set(Array.from({ length: Math.ceil(timeline.duration * FPS) + 1 }, (unused, k) => Math.min(timeline.duration, k / FPS)));
for (const keys of Object.values(timeline.channels)) for (const [t] of keys) times.add(t);
const found = new Map();
for (const t of [...times].sort((a, b) => a - b)) { const beat = beatAt(t); for (const pair of touching(placed(t, channelsAt(t)))) { const at = `${beat.id} ${(t - beat.start).toFixed(2)}`; if (!found.has(pair)) found.set(pair, { first: at, last: at, places: 0 }); const f = found.get(pair); f.last = at; f.places += 1; } }
for (const [pair, f] of found) failures.push(`${pair}: ${f.first} to ${f.last} (${f.places} places)`);
const start = (id) => timeline.beats.find((beat) => beat.id === id).start, bench = start('bench') + 4, stood = channelsAt(bench);
const controls = {
  'a lower propeller turned round on the stand': [0, 30, 60, 90, 120, 150].flatMap((spin) => touching(placed(bench, { ...stood, props: 1, propellers: 0, nuts: 0, spin }))).filter((pair) => /propeller_bottom/.test(pair) && /stand/.test(pair)),
  'a pack 6 mm to the side in its bay': touching(placed(0, channelsAt(0), { pack_1: { move: [0, 6, 0] } })).filter((pair) => /pack_1/.test(pair)),
  'the stand 2 mm high': touching(placed(bench, stood, { stand: { move: [0, 0, 2] } })).filter((pair) => /stand/.test(pair)),
};
for (const [name, hits] of Object.entries(controls)) if (!hits.length) failures.push(`control not found: ${name}`);
const report = { tour: TOUR.id, narrow: PHONE, places: times.size, bodies: bodies.length, looks, controls: Object.fromEntries(Object.entries(controls).map(([name, hits]) => [name, [...new Set(hits)].slice(0, 4)])), failures: [...new Set(failures)] };
if (args[0]) fs.writeFileSync(args[0], JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1)); process.exitCode = failures.length ? 1 : 0;
