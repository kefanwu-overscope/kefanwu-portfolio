// The steering tour's three machining beats after the review (2026-12-22; tools/model-tour/README.md, "Tours v8"), in Node
// without a browser: each part handed to the next machine is the same picture on both sides of the cut; a turning tool leaves
// its cut straight out, never through the work; the words that leave a close view come back beside the finished part, and
// stay throughout on a phone; a spindle runs at one speed and stops; every kit part has a built part to fall back on.
import assert from 'node:assert/strict';
import test from 'node:test';
import { access, readFile, readdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, captionAt, captionWindows, channelAt, tourConflicts, cutsOf, cutTime } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR, STEERING_RIG, MADE_PROCEDURAL, MADE_FRAMES, HAND_OVERS, SHAFT_TURN, CAGE_TURN, LATHE_SPINDLE } from '../../project-model-tour-steering-20261221.js';

const timeline = buildTimeline(STEERING_TOUR), beatOf = (id) => timeline.beats.find((beat) => beat.id === id), MM = 0.006125;
const beats = ['made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage'].map(beatOf);
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0), norm = (a) => a.map((v) => v / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const axes = ({ dir, up }) => { const z = norm(dir), y = norm(sub(up, z.map((v) => v * dot(up, z)))); return [cross(y, z), y, z]; };

test('The tour has no conflicting settings', () => assert.deepEqual(tourConflicts(timeline), []));

test('A finished part handed to the next machine is the same picture before and after the cut', () => {
  for (const { beat: id, from, to, place } of HAND_OVERS) {
    const beat = beatOf(id), before = axes(from), after = axes(to), path = beat.camera.path;
    // points all over the shaft, and off its axis
    const points = [0, 20, 65, 130].flatMap((s) => [0, 2, 4].map((a) => MADE_FRAMES.shaft.point(s, 11, a))), first = points[0];
    for (const point of points) {
      const was = sub(point, first), now = sub(place.point(point), place.point(first));
      for (let k = 0; k < 3; k++) assert(Math.abs(dot(was, before[k]) - dot(now, after[k])) < 1e-9, `${id}: a point moves in the picture`);
    }
    // the view the beat starts from there is the one the part was placed for, and both are held keys (a cut, no travel)
    const cut = path.find((key) => key.dir === to.dir);
    assert(cut?.stop, `${id}: the cut lands on its view`);
    const left = path[path.indexOf(cut) - 1];
    if (left) { assert.deepEqual(left.dir, from.dir); assert(left.stop && cut.t - left.t < 0.0011); }
    else { const last = timeline.beats[timeline.beats.indexOf(beat) - 1].camera.path.at(-1); assert.deepEqual([...last.dir], [...from.dir], `${id}: from the last beat's view`); assert.deepEqual([...last.up], [...from.up]); }
  }
});

test('A cut is drawn as a cut: no frame shows a camera or a part half way through one', () => {
  const cuts = cutsOf(timeline), own = cuts.filter(([t]) => beats.some((beat) => t >= beat.start - 1e-9 && t < beat.end));
  assert(own.length >= 8, 'the beats have cuts');
  const channels = (t) => STEERING_RIG.channels.map((name) => channelAt(timeline, t, name));
  for (const [t0, t1] of own) {
    // whenever a frame falls, what is drawn is the state after the cut, or the one before it
    for (const x of [0, 0.13, 0.5, 0.87, 0.999]) {
      const t = cutTime(timeline, t0 + x * (t1 - t0));
      assert.equal(t, t1); assert.deepEqual(channels(t), channels(t1));
    }
    assert.equal(cutTime(timeline, t0 - 1e-5), t0 - 1e-5); assert.equal(cutTime(timeline, t1), t1);
    for (const track of Object.values(timeline.cameraTracks)) for (let j = 1; j < track.keys.length; j++) assert(!(t1 > track.keys[j - 1].leave && t1 < track.keys[j].t && track.keys[j].t - track.keys[j - 1].leave < 0.002), 'the camera is on one side of it');
  }
  // the first instant of the cage's beat shows the milled shaft, where the mill's beat left it in the picture
  const c = Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, cutTime(timeline, beats[2].start), name)]));
  assert.equal(c.aside, 2); assert.equal(c.mill, 0);
  // and no other beat is held inside one
  for (const beat of timeline.beats) assert.equal(cutTime(timeline, beat.holdTime), beat.holdTime);
});

test('A turning tool leaves its cut straight out, and comes back along the bar only when it is clear of it', () => {
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
  const frames = [['made-lathe-shaft', 'made-lathe-tool', 'shaft', SHAFT_TURN, 'lathe', 'turnTop'], ['made-lathe-cage', 'made-cage-tool', 'cage', CAGE_TURN, 'cage', 'turnTop']];
  for (const [id, name, lathe, part, channel, tool] of frames) {
    const beat = beatOf(id), spec = MADE_PROCEDURAL.find((item) => item.name === name), frame = MADE_FRAMES[lathe];
    part.ops.forEach((op, k) => {
      if (op.kind !== 'od' || op.tool !== tool) return;
      const end = op.knots.reduce((best, knot) => (Math.abs(knot[0] - op.to) < Math.abs(best[0] - op.to) ? knot : best)), seen = [];
      for (let t = beat.start; t <= beat.end; t += 0.002) {
        const v = channelAt(timeline, t, channel), p = v - 1 - k;
        if (p < 0.8 || p >= 1) continue;
        const c = channelsAt(t), at = spec.place(c, { channels: c, t, channelsAt });
        if (!at || at.visible === false) continue;
        const off = sub(at.position, frame.point(0, 0, 0)).map((value) => value / MM), s = dot(off, frame.u), r = Math.sqrt(Math.max(0, dot(off, off) - s * s));
        seen.push([s, r]);
        assert(r >= end[1] - 0.01, `${id}, pass ${k + 1}: the corner is ${r.toFixed(2)} mm from the axis, inside the ${end[1]} mm it has cut to`);
        if (Math.abs(s - op.to) > 0.05) assert(r > part.R0 + 4, `${id}, pass ${k + 1}: it runs along the bar only ${(r - part.R0).toFixed(1)} mm clear of it`);
      }
      assert(seen.length > 10, `${id}, pass ${k + 1}: seen leaving`);
    });
  }
});

test('Words: the machining beats give theirs with the whole machine and again beside the finished part, none over the close views; a phone keeps them throughout', () => {
  for (const beat of [beats[0], beats[1], beats[2]]) {
    const wide = captionWindows(beat), phone = captionWindows(beat, true);
    assert.equal(wide.length, 2); assert.equal(phone.length, 1);
    assert(phone[0][0] <= wide[0][0] && phone[0][1] >= wide[1][1] - 0.06, `${beat.id}: a phone's words stand as long as both`);
    for (const [a, b] of wide) { assert(a < b && a >= beat.start && b <= beat.end); assert.equal(captionAt(timeline, (a + b) / 2).index, beat.index); assert.equal(captionAt(timeline, (a + b) / 2).parts[1].opacity, 1); }
    const between = (wide[0][1] + wide[1][0]) / 2;
    assert.equal(captionAt(timeline, between).index, -1, `${beat.id}: none over the close view`);
    assert.equal(captionAt(timeline, between, { narrow: true }).index, beat.index);
  }
  // (the integration round) while they stand the view keeps to the region beside them; between them it has the whole stage, so no edge
  // is ever drawn down the picture: no pane, no clearing
  for (const beat of beats.slice(0, 3)) for (const key of beat.camera.path) {
    const up = captionWindows(beat).some(([a, b]) => beat.start + key.t > a + 0.05 && beat.start + key.t < b - 0.05);
    assert(!(up && key.full), `${beat.id}: the view at ${key.t} s stands beside its words`);
  }
});

// (wow-20261222: the shaft lathe's second set-up is drawn turned end for end, the chuck at the picture's other end, so its spindle turns
// the other way there and the cutter still meets the top of the cut; the times are the longer beats')
test('Spindles: one speed while they cut, the other way round in the mirrored set-up, and a stop that slows to it', () => {
  const speed = (name, beat, t) => (channelAt(timeline, beat.start + t + 0.01, name) - channelAt(timeline, beat.start + t - 0.01, name)) / 0.02;
  const shaft = [1.5, 3, 5, 7, 8.4].map((t) => speed('latheTurns', beats[0], t)), cage = [0.5, 3, 5.4, 8.3, 9.4].map((t) => speed('cageTurns', beats[2], t));
  for (const list of [shaft, cage]) for (const value of list) assert(Math.abs(value - list[0]) < 1e-6, `${value} is ${list[0]}`);
  for (const t of [9.8, 10.5, 11.1]) assert(Math.abs(speed('latheTurns', beats[0], t) + shaft[0]) < 1e-4, `the second set-up turns the other way at ${t}`);
  // from there down to rest, never faster
  for (const [name, beat, a, b, way] of [['latheTurns', beats[0], 11.25, 11.65, -1], ['cageTurns', beats[2], 5.6, 5.92, 1], ['cageTurns', beats[2], 9.55, 10.15, 1]]) {
    let last = Infinity;
    for (let t = a + 0.02; t < b - 0.02; t += 0.02) { const now = way * speed(name, beat, t); assert(now < last && now > 0, `${name} slows`); last = now; }
    assert(last < 0.25 * way * speed(name, beat, a - 0.1), `${name} has all but stopped`);
  }
});

// (release round, 2026-12-22: at 2.4 to 3.1 turns a second the three dark jaws crossed the bright chuck face 7 to 9 times a second in the
// close views and strobed. More than three flashes a second over a large part of the view is a risk for photosensitive viewers. A jaw
// has steps: each pass is two or three changes from dark to bright, so 1.5 jaws a second is the most.)
test('The chuck as drawn never turns faster than its one slow speed, so its jaws do not strobe', async () => {
  assert(LATHE_SPINDLE.turnsPerSecond * LATHE_SPINDLE.jaws <= 1.5, `${LATHE_SPINDLE.turnsPerSecond * LATHE_SPINDLE.jaws} jaws a second`);
  const root = new URL('../../assets/studio-motion/', import.meta.url), catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
  const state = STEERING_RIG.prepare(JSON.parse(await readFile(new URL(catalog.projects.steering.manifest, root), 'utf8')));
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), step = 1 / 60;
  // the loaded chuck, and the plain ones that stand in for it
  const chucks = [STEERING_TOUR.assets.parts.find((item) => item.name === 'kit-chuck'), ...MADE_PROCEDURAL.filter((item) => /^made-(lathe|cage)-chuck/.test(item.name))];
  assert.equal(chucks.length, 5);
  for (const chuck of chucks) for (const beat of [beats[0], beats[2]]) {
    let last = null, seen = 0, fastest = 0;
    for (let t = beat.start + 0.002; t < beat.end; t += step) {
      const pose = STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt });
      const at = chuck.name === 'kit-chuck' ? STEERING_RIG.transform(state, pose, { spec: chuck, name: chuck.name, group: chuck.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }) : chuck.place(pose.channels, pose);
      // (the change of ends is a cut, made out of the picture)
      if (!at?.visible || cutsOf(timeline).some(([a, b]) => t - step < b && t > a)) { last = null; continue; }
      if (last) { const q = at.quaternion, turned = 2 * Math.acos(Math.min(1, Math.abs(q.reduce((sum, v, i) => sum + v * last[i], 0)))) / (2 * Math.PI) / step; fastest = Math.max(fastest, turned); seen++; }
      last = at.quaternion;
    }
    if (seen) assert(Math.abs(fastest - LATHE_SPINDLE.turnsPerSecond) < 0.01, `${chuck.name} in ${beat.id}: ${fastest.toFixed(3)} turns a second at most`);
  }
});

// (wow-20261222) The renderer puts a set's files on the stage all together or not at all (assets.sets); so the sets are the files each
// picture shows, and no picture shows files of two.
test('The sets of files that come on together are the files the pictures show', async () => {
  const { sets, files, parts } = STEERING_TOUR.assets, root = new URL('../../assets/studio-motion/', import.meta.url);
  assert.deepEqual(sets.flat().sort(), Object.keys(files).sort(), 'every file in one set');
  const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8')), state = STEERING_RIG.prepare(JSON.parse(await readFile(new URL(catalog.projects.steering.manifest, root), 'utf8')));
  const channelsAt = (t) => Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), used = new Map(sets.map((set) => [set, new Set()]));
  for (let t = 0; t < timeline.duration; t += 0.05) {
    const pose = STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt });
    const shown = new Set(parts.filter((spec) => STEERING_RIG.transform(state, pose, { spec, name: spec.name, group: spec.group || spec.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] })?.visible).map((spec) => spec.file));
    if (!shown.size) continue;
    const set = sets.filter((item) => item.some((id) => shown.has(id))); assert.equal(set.length, 1, `one set at ${t.toFixed(2)} s: ${[...shown]}`);
    for (const id of shown) used.get(set[0]).add(id);
  }
  for (const [set, seen] of used) assert.deepEqual([...seen].sort(), [...set].sort());
});

test('Every kit part stands in for a part the tour builds itself, and its file is there', async () => {
  const built = new Set(MADE_PROCEDURAL.map((part) => part.name)), { base, files, parts } = STEERING_TOUR.assets;
  for (const file of Object.values(files)) await access(new URL(`../../${base.replace('./', '')}${file.file}`, import.meta.url));
  const whole = new Set(['mill-wide', 'millWide']); // (the whole mill: without it the beat keeps the close one)
  for (const part of parts) {
    assert(files[part.file], `${part.name}: in a file`);
    if (whole.has(part.file)) continue;
    for (const name of [part.replaces || []].flat()) assert(built.has(name), `${part.name} stands in for ${name}`);
  }
});

// (the integration round) The renderer tells parts apart by a number of 8 bits: 253 of them, the model's own, the ones the tour
// builds and every mesh of every loaded file, all three kits at once (a page left open has them all).
test('Every kit loaded together fits the part slots; every file in the folder is loaded by something, 3 MB in all at most', async () => {
  const root = new URL('../../', import.meta.url), { base, files, parts } = STEERING_TOUR.assets, folder = new URL(base.replace('./', ''), root);
  const catalog = JSON.parse(await readFile(new URL('assets/studio-motion/index.json', root), 'utf8'));
  const manifest = JSON.parse(await readFile(new URL(`assets/studio-motion/${catalog.projects.steering.manifest}`, root), 'utf8'));
  const slots = new Map();
  for (const [id, { file }] of Object.entries(files)) {
    const raw = await readFile(new URL(file, folder)), glb = raw[0] === 0x1f ? gunzipSync(raw) : raw, json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
    const meshes = (index) => { const node = json.nodes[index]; return (node.mesh === undefined ? 0 : json.meshes[node.mesh].primitives.length) + (node.children || []).reduce((sum, child) => sum + meshes(child), 0); };
    for (const part of parts.filter((item) => item.file === id)) {
      const from = part.node ? [json.nodes.findIndex((node) => node.name === part.node)] : json.scenes[json.scene || 0].nodes;
      assert(from.every((index) => index >= 0), `${part.name}: ${file} has a node ${part.node}`);
      const count = from.reduce((sum, index) => sum + meshes(index), 0); assert(count > 0, `${part.name}: ${file} has a mesh for it`);
      slots.set(part.name, count);
    }
  }
  const built = STEERING_TOUR.rig.procedural.length, loaded = [...slots.values()].reduce((sum, count) => sum + count, 0), total = manifest.nodes.length + built + loaded;
  assert.equal(slots.size, parts.length);
  console.log(`# part slots: ${manifest.nodes.length} of the model + ${built} built + ${loaded} loaded = ${total} of 253`);
  assert(total <= 253, `${manifest.nodes.length} of the model, ${built} built, ${loaded} loaded: ${total} of 253`);
  // the files: each named by the tour or by a loaded module, and what a page takes of them (the phone's lathe stands in for the wide one's)
  const names = await readdir(folder), sources = await Promise.all(['project-model-tour-steering-20261221.js', 'project-model-tour-assets-20261221.js', 'project-model-tour-render-20261221.js', `${base.replace('./', '')}shop-materials.js`].map((name) => readFile(new URL(name, root), 'utf8')));
  let sum = 0;
  for (const name of names) {
    const bare = name.replace(/[.][a-z]+$/, '');
    assert(sources.some((text) => text.includes(name) || text.includes("'" + bare + "'")), `${name}: nothing loads it`);
    sum += (await readFile(new URL(name, folder))).length;
  }
  // (wow-20261222: the folder is served for good, so its finishes are the ones its files name, and no others)
  const finishes = new Set(), listed = [...sources[3].matchAll(/^  '(shop-[a-z-]+)':/gm)].map((row) => row[1]);
  for (const name of names.filter((item) => item.endsWith('.glb.gz'))) {
    const data = gunzipSync(await readFile(new URL(name, folder)));
    for (const material of JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12))).materials || []) if (material.name.startsWith('shop-')) finishes.add(material.name);
  }
  assert.deepEqual(listed.sort(), [...finishes].sort());
  const lathes = await Promise.all(['lathe.glb.gz', 'lathe-light.glb.gz'].map(async (name) => (await readFile(new URL(name, folder))).length));
  for (const other of lathes) assert(sum - other <= 3e6, `${sum - other} bytes`);
});
