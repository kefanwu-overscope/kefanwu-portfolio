// Does one part of the AURA module's tour ever run through another? Every part as the tour poses it, triangle against triangle:
//
//   node tools/model-tour/aura-tour/clearance.mjs [--fps 30] [--chains 5] [--phone] [--beat <id>] [report.json]
//
// The whole tour, at --fps places a second and at every key of its channels: the package's parts and the tour's own solids, by the rig's own transform, where
// they are shown (a part that has faded to nothing is not); the running chains' links at --chains places a second. The faces are drawn in by 0.05 mm
// (tools/aura-20261223/clearance.mjs, which also holds the pairs seated in each other on purpose). Allowed besides: what the tour's own pictures join
// (JOINED, each with its reason). The sheet, its clamps and the waterjet's head: tools/room-tests/model-tour-aura.test.mjs. Then controls that must be found: three parts a few millimetres out of place.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
const args = process.argv.slice(2), take = (name) => { const at = args.indexOf(name); return at < 0 ? null : args.splice(at, 2)[1]; };
const FPS = Number(take('--fps') || 30), CHAINS = Number(take('--chains') || 5), ONLY = take('--beat'), PHONE = args.includes('--phone') && args.splice(args.indexOf('--phone'), 1).length > 0;
if (PHONE) globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });   // (the module reads the screen's shape once)
const { decode, load } = await import('../../aura-20261223/check.mjs');
const { crossing, seated, solid } = await import('../../aura-20261223/clearance.mjs');
const { buildTimeline, channelAt } = await import('../../../project-model-tour-20261221.js');
const { RIG, TOUR } = await import('../../../project-model-tour-aura-20261223.js');
const { isRobot } = await import('../../../project-model-tour-aura-robot-20270113.js');
const { UNITS_PER_MM: MM } = await import('../../../project-model-tour-aura-kit-20261223.js');

const { sets, read } = load(), bytes = gunzipSync(read(sets.buffers.geometry.url)), timeline = buildTimeline(TOUR), state = RIG.prepare(sets);
// ---- the bodies, in millimetres ----
const seen = new Map(), mm = (list, scale = [1, 1, 1]) => Float64Array.from(list, (v, i) => v * scale[i % 3] / MM);
const meshOf = ({ geometry: g, transform }) => { const scale = transform.scale || [1, 1, 1], key = `${g.position.byteOffset},${scale}`; if (!seen.has(key)) seen.set(key, solid({ position: mm(decode(bytes, g.position), scale), normal: Float64Array.from(decode(bytes, g.normal), (v, i) => v * scale[i % 3]), index: decode(bytes, g.index) })); return seen.get(key); };
// Not looked at: marks that lie in a face on purpose, and the loose links the chains are made of (they are looked at as they run).
const FLAT = /recesses$|hole floors$|screw shades|^Link: |grain|Deck staves, /;
const bare = (name) => name.replace(/^(Second module|Bare|Printed|Flat|Old layout|Paint): /, '');
const bodies = sets.nodes.filter(({ name, group }) => !FLAT.test(name) && !/_chain$/.test(group) && !group.startsWith('flat:')).map((node) => ({ name: node.name, group: node.group, plain: bare(node.name), solid: meshOf(node) }));
// (the parts of the whole robot come without normals, as the page makes them itself: a face's own, so that parts that lie on each other are drawn in like the rest)
const faced = (p, index) => { const n = new Float32Array(p.length); for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((k) => 3 * k), u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const at of [a, b, c]) f.forEach((x, k) => { n[at + k] += x; }); } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; };
const own = RIG.procedural.filter((spec) => spec.build && !spec.name.startsWith('cut-') && !spec.material.basic && !spec.material.overlay && !/^(Torch|Arc|Filler)/.test(spec.name)).map((spec) => { const { position, index, normal = isRobot(spec.name) ? faced(position, index) : new Float32Array(position.length) } = spec.build(); return { name: spec.name, group: spec.group || spec.name, plain: spec.name, spec, solid: solid({ position: mm(position), normal, index }) }; });
bodies.push(...own);
// (the robot's rear wheels are copies of the module's own)
bodies.push(...RIG.procedural.filter((spec) => spec.body && isRobot(spec.name)).map((spec) => ({ name: spec.name, group: spec.group, plain: spec.name, solid: meshOf(sets.nodes.find(({ name }) => name === spec.body.of)), spec })));
const links = Object.fromEntries(RIG.procedural.filter((spec) => spec.instancesAt && spec.body).map((spec) => [spec.name, { spec, solid: meshOf(sets.nodes.find(({ name }) => name === spec.body.of)) }]));
const buffer = new Float32Array(16 * 400);
// ---- where they are ----
const ease = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); }, ramp = ([a, b], t) => ease((t - a) / (b - a));   // (as the renderer's clearAt)
const cleared = (beat, t, { name, group }) => Math.min(1, ...(beat.clear || []).filter(({ parts: list, except }) => (list ? list.includes(name) : !except.includes(name) && !except.includes(group))).map(({ out, in: back, floor = 0 }) => Math.max(1 - ramp(out, t - beat.start), floor, back ? ramp(back, t - beat.start) : 0)));
const matrix = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const beatAt = (t) => timeline.beats.find(({ end }) => t < end) || timeline.beats.at(-1);
const poseAt = (t) => RIG.pose(state, { channels: Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), t, channelsAt: (at) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, at, name)])) });
function places(t, pose, extra = {}) {
  const beat = beatAt(t);
  return bodies.map((body) => {
    const at = RIG.transform(state, pose, body.spec ? { spec: body.spec, name: body.name, group: body.group } : { name: body.name, group: body.group });
    if (!at || at.visible === false || (at.opacity ?? 1) < 0.002 || cleared(beat, t, body) < 0.002) return null;
    const move = extra[body.name] || [0, 0, 0]; return { r: matrix(at.quaternion), t: at.position.map((v, k) => v / MM + move[k]) };
  });
}
// What the pictures join on purpose, besides the seated pairs: a coat on its plate, a bead or a tack on what it joins, the plates in each other's slots.
const JOINED = [[/^Housing/, /^Housing/, 'tabs in their slots, beads on their plates'], [/^Weld tacks$/, /^Housing/, 'tacks in the corners'], [/^Motor mount|^Slotted motor plate/, /^Motor mount|^Slotted motor plate/, 'welded to each other'], [/^Deck staves$/, / screws$/, 'screws in the deck (the holes are not drawn)'],
  [/^(Idler|Top mount) screws$/, /idler|Idler|Top mount$|Turntable bearing, inner ring/, 'the deck comes down with its screws in it, into their holes under it, out of sight'],
  [/^Race car$/, /^Race car wheels$/, 'its arms end in its wheels']];
const joined = (a, b) => JOINED.some(([p, q]) => (p.test(a) && q.test(b)) || (p.test(b) && q.test(a)));
// A package's part stands in the same place as its bare, printed or painted twin: only one of them is there at a time, but for the moment they change.
const twin = (a, b) => a.plain === b.plain || (/housing|motor_mount/.test(a.group) && /housing|motor_mount/.test(b.group) && a.group !== b.group);
const pairs = []; for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) if (!seated(bodies[i].plain, bodies[j].plain) && !joined(bodies[i].plain, bodies[j].plain) && !twin(bodies[i], bodies[j])) pairs.push([i, j]);
const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-7);
function watch(found = new Map(), memo = new Map()) {
  let looks = 0;
  return { found, looks: () => looks, look(t, extra, only) {
    const beat = beatAt(t), when = `${beat.id} ${(t - beat.start).toFixed(2)}`, pose = poseAt(t), at = places(t, pose, extra);
    const note = (key, p) => { if (!found.has(key)) found.set(key, { first: when, at: p.map((v) => Math.round(v * 10) / 10), places: 0, last: when }); const f = found.get(key); f.places++; f.last = when; };
    for (const [i, j] of pairs) {
      const a = at[i], b = at[j]; if (!a || !b || (only && !only.has(bodies[i].name) && !only.has(bodies[j].name))) continue;
      // (two parts that keep their place to each other are looked at once)
      const rel = [0, 1, 2].map((k) => a.r[k] * (b.t[0] - a.t[0]) + a.r[3 + k] * (b.t[1] - a.t[1]) + a.r[6 + k] * (b.t[2] - a.t[2])).concat([0, 1, 2].flatMap((k) => [0, 1, 2].map((m) => a.r[k] * b.r[m] + a.r[3 + k] * b.r[3 + m] + a.r[6 + k] * b.r[6 + m])));
      const key = i * 1000 + j, was = memo.get(key); let hit;
      if (was && same(was.rel, rel)) hit = was.hit; else { looks++; hit = crossing(bodies[i].solid, a, bodies[j].solid, b); memo.set(key, { rel, hit }); }
      if (hit) note(`${bodies[i].name} | ${bodies[j].name}`, hit);
    }
    return { pose, at, note };
  }, chains(t) {
    const { pose, at, note } = this.look(t);
    // (the links are placed in their chain's own frame, which turns over with the robot)
    const { over: up } = pose.robot, R = up && matrix(up.q), over = (p) => (up ? { r: [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => R[3 * i] * p.r[j] + R[3 * i + 1] * p.r[3 + j] + R[3 * i + 2] * p.r[6 + j])), t: [0, 1, 2].map((i) => R[3 * i] * p.t[0] + R[3 * i + 1] * p.t[1] + R[3 * i + 2] * p.t[2] + up.p[i] / MM) } : p);
    for (const [name, { spec, solid: link }] of Object.entries(links)) {
      const count = spec.instancesAt(pose, buffer) || 0, kind = spec.group.slice(4); if (!pose.chains[kind].runs.length) continue;
      const teeth = kind === 'drive' ? /tooth (wheel|motor) sprocket/ : /tooth (steering|stepper) sprocket/;
      for (let n = 0; n < count; n++) { const m = buffer.subarray(16 * n, 16 * n + 16), place = over({ r: [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]], t: [m[12] / MM, m[13] / MM, m[14] / MM] });
        // (a chain that climbs over the teeth of its sprocket is the scene itself)
        for (let i = 0; i < bodies.length; i++) { if (!at[i] || (teeth.test(bodies[i].name) && pose.channels.slips % 1 > 0)) continue; looks++; const hit = crossing(link, place, bodies[i].solid, at[i]); if (hit) note(`${name} | ${bodies[i].name}`, hit); } }
    }
  } };
}
const inside = (t) => !ONLY || beatAt(t).id === ONLY, times = new Set(Array.from({ length: Math.ceil(timeline.duration * FPS) + 1 }, (unused, k) => Math.min(timeline.duration, k / FPS)));
for (const keys of Object.values(timeline.channels)) for (const [t] of keys) times.add(Math.min(timeline.duration, t));
const list = [...times].filter(inside).sort((a, b) => a - b), all = watch(); for (const t of list) all.look(t);
if (CHAINS) for (let t = 0; t <= timeline.duration; t += 1 / CHAINS) if (inside(t)) all.chains(t);
const failures = [...all.found].map(([pair, f]) => `${pair}: first ${f.first} at ${f.at}, last ${f.last} (${f.places} places)`);
const start = (id) => timeline.beats.find((beat) => beat.id === id)?.start ?? 0;
const control = (at, extra) => { const one = watch(); for (const t of at) one.look(t, extra, new Set(Object.keys(extra))); return [...one.found.keys()].slice(0, 3); };
const controls = { 'the wheel sprocket 4 mm inboard': control([0], { '16-tooth wheel sprocket': [4, 0, 0] }), 'the motor 12 mm toward the housing': control([0], { 'Gear case': [-12, 0, 0] }), 'the clamps 8 mm lower': control([start('weld') + 5], { 'Welding clamp 1': [0, 0, -8] }) };
for (const [name, found] of Object.entries(controls)) if (!found.length) failures.push(`control not found: ${name}`);
const report = { tour: TOUR.id, narrow: PHONE, places: list.length, bodies: bodies.length, pairs: pairs.length, looks: all.looks(), controls, failures };
if (args[0]) fs.writeFileSync(args[0], JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1)); process.exitCode = failures.length ? 1 : 0;
