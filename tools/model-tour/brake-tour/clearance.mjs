// Does one part of the brake's tour ever run through another? Every part as the tour poses it, triangle against triangle:
//
//   node tools/model-tour/brake-tour/clearance.mjs [--fps 30] [--phone] [report.json]
//
// The whole tour, at --fps places a second and at every key of its channels: the package's parts and the loaded ones by the rig's own
// transform, with the opened brake's offsets, where they are shown (a part cleared to nothing is not). Allowed: what is seated as the brake
// stands; the clips springing off their own pins; a machine's own joints. Two bodies never both shown (the plate and the disc cut from it)
// are not a pair. Then three controls that must be found: the disc 1 mm along its axle, the grinder's wheel 1 mm lower, the cut disc 3 mm to the side. Exits 1 on a failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), take = (name) => { const at = args.indexOf(name); return at < 0 ? null : args.splice(at, 2)[1]; };
const FPS = Number(take('--fps') || 30), PHONE = args.includes('--phone') && args.splice(args.indexOf('--phone'), 1).length > 0;
if (PHONE) globalThis.matchMedia = () => ({ matches: true, addEventListener() {} }); // (the module reads the screen's shape once)
const { joined, pairsOf, readKit, readPackage, watcher } = await import('../../brake-front-20261223/check.mjs');
const { buildTimeline, channelAt, explodeAt, explodeOffset } = await import('../../../project-model-tour-20261221.js');
const { TOUR, RIG, BRAKE, PARTS, MM, MID } = await import('../../../project-model-tour-brakeSim-20261223.js');
const { CUTTING } = await import('../../../project-model-tour-brake-cut-20261223.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), index = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8'));
const { manifest, parts } = readPackage(path.join(ROOT, 'assets/studio-motion', index.projects.brakeSim.manifest)), timeline = buildTimeline(TOUR), state = RIG.prepare(manifest), LIVE = new Set(Object.keys(TOUR.assets.files));
const kits = Object.fromEntries(Object.entries(TOUR.assets.files).filter(([, spec]) => /\.glb\.gz$/.test(spec.file || spec.url || spec)).map(([id, spec]) => [id, readKit(path.join(ROOT, TOUR.assets.base || '', spec.file || spec.url || spec))]));
const ROTOR = joined('disc', 'rotor', parts.filter(({ group }) => group === 'rotor'));
const bodies = [
  { ...ROTOR, tour: PARTS.rotor[0], of: 'package' }, ...parts.filter(({ name, group }) => group !== 'rotor' && BRAKE.includes(name)).map((part) => ({ ...part, tour: part.name, of: 'package' })),
  // (the tour's own meshes that stand or move whole: the plate, the disc cut from it, its middle, the clamps; slugs and spray are moved by shaders)
  ...RIG.procedural.filter(({ name }) => /-(sheet|piece|core|clamps)$/.test(name)).map((spec) => { const { position, index, attributes } = spec.build(), kerf = (i) => attributes.wjA && [0, 1, 2].every((k) => attributes.wjA.array[4 * index[i + k] + 2] === 1); // (the metal still in the kerf is one strip to the shader's edge: left out)
    return { name: spec.name, tour: spec.name, group: 'cut', of: 'own', position: Float64Array.from(position), index: Uint32Array.from(Array.from({ length: index.length / 3 }, (unused, k) => 3 * k).filter((i) => !kerf(i)).flatMap((i) => [index[i], index[i + 1], index[i + 2]])) }; }),
  ...TOUR.assets.parts.filter((spec) => kits[spec.file]?.[spec.node]).map((spec) => ({ ...kits[spec.file][spec.node], name: spec.name, tour: spec.name, group: spec.name.split('-')[0], of: spec.file })),
];
const ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
const ramp = ([a, b], t) => ease((t - a) / (b - a)); // (as the renderer's clearAt)
const cleared = (beat, t, name) => Math.min(1, ...(beat.clear || []).filter(({ parts: list }) => list?.includes(name)).map(({ out, in: back, floor = 0 }) => Math.max(1 - ramp(out, t - beat.start), floor, back ? ramp(back, t - beat.start) : 0)));
function places(t, extra = {}) {
  const beat = timeline.beats.find(({ end }) => t < end) || timeline.beats.at(-1), channels = Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), pose = RIG.pose(state, { channels, t, assets: LIVE }), open = explodeAt(timeline, t);
  return bodies.map((body) => {
    const own = body.of === 'package', at = RIG.transform(state, pose, { name: body.tour, group: body.group, position: own ? [...MID] : [0, 0, 0], quaternion: [0, 0, 0, 1] });
    if (!at?.visible || (at.opacity ?? 1) < 0.002 || (own && cleared(beat, t, body.tour) < 0.002)) return null;
    const off = own && open ? explodeOffset(open, body.tour, body.group) || [0, 0, 0] : [0, 0, 0], move = extra[body.name] || [0, 0, 0];
    return { p: at.position.map((v, k) => v + off[k] + move[k] * MM), q: at.quaternion, s: (own ? [1, 1, 1] : at.scale || [1, 1, 1]).map((v) => v * (own ? MM : body.of === 'own' ? 1 : TOUR.assets.files[body.of].scale || 1)) };
  });
}
// A machine's own joints and what it holds or cuts: the kits' own checks look at those (their README sections).
const machine = (a) => a.of !== 'package' && a.of !== 'rotor-versions' && a.of !== 'own';
// (the one disc has two copies where it changes hands, on the grinder's table: they are held to one place below, not a pair: how far apart at most, mm.
// The finished disc and the plate the next one is cut from are two bodies like any other: the disc has left before the plate is there)
const ONE = [['cut-piece', 'grinder-disc', 0.1]].map(([a, b, most]) => ({ names: `${a} | ${b}`, two: [a, b].map((name) => bodies.findIndex((body) => body.name === name)), most })).filter(({ two }) => two.every((k) => k >= 0));
const one = (a, b) => ONE.some(({ two }) => two.every((k) => bodies[k] === a || bodies[k] === b));
const pairs = pairsOf(bodies, (a, b) => !(machine(a) && machine(b)) && !one(a, b) && !(/^brake-rotor-/.test(a.name) && /^brake-rotor-/.test(b.name)));
const times = new Set(Array.from({ length: Math.ceil(timeline.duration * FPS) + 1 }, (unused, k) => Math.min(timeline.duration, k / FPS)));
for (const keys of Object.values(timeline.channels)) for (const [t] of keys) times.add(t);
const look = watcher(bodies); for (const t of [...times].sort((a, b) => a - b)) { const beat = timeline.beats.find(({ end }) => t < end) || timeline.beats.at(-1); look.look(places(t), `${beat.id} ${(t - beat.start).toFixed(2)}`, pairs); }
const SEATED = ['hub_body | hub_ends', 'pad_outboard_backing | pad_outboard_lining', 'caliper_outboard | caliper_inboard', 'pad_inboard_backing | pad_inboard_lining', 'cut-sheet | cut-clamps', 'cut-clamps | cut-machine-slats']; // (a clamp's pads lie on the plate, its foot is hung over a slat)
const clip = (pair) => { const [a, b] = pair.split(' | ').sort(); return a.startsWith('brake_pin_') && b === a.replace('brake_pin', 'pin_clip'); };
const failures = Object.entries(look.found).filter(([pair]) => !SEATED.includes(pair) && !clip(pair)).map(([pair, f]) => `${pair}: ${f.first} (${f.places} places)`);
const control = (at, extra) => { const one = watcher(bodies); for (const t of at) one.look(places(t, extra), 'control', pairs); return Object.keys(one.found).filter((pair) => !SEATED.includes(pair)); };
// How far apart the one disc's two copies stand while both are shown, mm.
const middle = (k, at) => { const { position } = bodies[k], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < position.length; i++) { lo[i % 3] = Math.min(lo[i % 3], position[i]); hi[i % 3] = Math.max(hi[i % 3], position[i]); }
  const v = lo.map((x, i) => (x + hi[i]) / 2 * at.s[i]), [x, y, z, w] = at.q, c = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]].map((n, i) => 2 * n + 0 * i); return [v[0] + w * c[0] + y * c[2] - z * c[1], v[1] + w * c[1] + z * c[0] - x * c[2], v[2] + w * c[2] + x * c[1] - y * c[0]].map((n, i) => n + at.p[i]); };
const blend = {}; for (const { names, two, most } of ONE) {
  let both = 0, apart = 0; for (const t of times) { const all = places(t), [a, b] = two.map((k) => all[k]); if (a && b) { both += 1; const [p, q] = [middle(two[0], a), middle(two[1], b)]; apart = Math.max(apart, Math.hypot(...p.map((v, i) => v - q[i])) / MM); } }
  blend[names] = `${both} places, ${apart.toFixed(3)} mm apart at most`; if (apart > most) failures.push(`the disc's two copies (${names}) stand ${apart.toFixed(2)} mm apart`);
}
const start = (id) => timeline.beats.find((beat) => beat.id === id).start;
const controls = { 'the disc 1 mm along its axle': control([0], { disc: [1, 0, 0] }), "the grinder's wheel 1 mm lower": control(Array.from({ length: 14 }, (unused, k) => start('grinding') + 3 + k / 10), { 'grinder-wheel': [0, 0, -1] }),
  'the disc 3 mm to the side as it comes out of its plate': control(Array.from({ length: 12 }, (unused, k) => start('waterjet') + CUTTING.rim[1] + 0.12 + k / 12), { 'cut-piece': [3, 0, 0] }) };
for (const [name, found] of Object.entries(controls)) if (!found.length) failures.push(`control not found: ${name}`);
const report = { tour: TOUR.id, narrow: PHONE, places: times.size, bodies: bodies.length, pairs: pairs.length, looks: look.looks(), seated: Object.keys(look.found).filter((pair) => SEATED.includes(pair)), blend, clips: Object.entries(look.found).filter(([pair]) => clip(pair)).map(([pair, f]) => `${pair}: ${f.places}`), controls, failures };
if (args[0]) fs.writeFileSync(args[0], JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1)); process.exitCode = failures.length ? 1 : 0;
