// The steering tour's choreography (wow-20261221), in Node: the opening that comes apart and closes, the moving views, the
// travelling highlight, the finale, and the finely tessellated parts. The parts' clearances are checked on the real meshes by
// tools/model-tour/clearance-motion.cjs --beat result|fixes|fatigue|fea|bends|ripple|validation; the pictures by the hero tests.
import assert from 'node:assert/strict';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { buildTimeline, cameraAt, beatIndexAt, channelAt, explodeAt, explodeOffset, lightAt, wheelAt, tourConflicts, cameraMoves } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR as TOUR, STEERING_RIG } from '../../project-model-tour-steering-20261221.js';

const root = new URL('../../', import.meta.url), MM = 0.006125;
const manifest = JSON.parse(await readFile(new URL(`assets/studio-motion/${JSON.parse(await readFile(new URL('assets/studio-motion/index.json', root), 'utf8')).projects.steering.manifest}`, root), 'utf8'));
const groups = new Map(Object.entries(manifest.source.motionReport.groups).flatMap(([group, names]) => names.map((name) => [name, group])));
const names = manifest.nodes.map((node) => node.name), timeline = buildTimeline(TOUR), of = (id) => timeline.beats.find((beat) => beat.id === id);
// A part a beat has wholly taken off (beat.clear, once its `out` is over): not drawn.
const gone = (name, t) => { const beat = timeline.beats[beatIndexAt(timeline, t)]; return (beat.clear || []).some((spec) => !spec.floor && !spec.in && t >= beat.start + spec.out[1] && (spec.parts ? spec.parts.includes(name) : !spec.except.includes(name))); };
const offset = (name, t) => explodeOffset(explodeAt(timeline, t), name, groups.get(name)) || [0, 0, 0], far = (name, t) => Math.hypot(...offset(name, t)) / MM;

test('The opening: apart at once from frame 0, together one part after another from the rack to the wheel, whole before the wheel turns and the words come', () => {
  assert.deepEqual(tourConflicts(timeline), []);
  const beat = of('result');
  assert.equal(explodeAt(timeline, 0), null, 'frame 0 is the cover');
  const open = names.filter((name) => far(name, 1.15) > 5), rack = 'mat_steel_part_22';
  assert(open.length > 40, `${open.length} parts leave their places`);
  // (steering-opening-20270116) moving within the first quarter of a second; the change from the group that opens it to the one that closes it moves nothing
  assert(names.some((name) => far(name, 0.25) > 5)); for (const name of names) assert(Math.abs(far(name, 1.1499) - far(name, 1.1501)) < 0.1, `${name}: no step as it turns round`);
  for (let t = 0; t < 4; t += 0.05) assert.equal(far(rack, t), 0, 'the rack\'s housing stays: the rest goes together on it');
  const home = (name) => { let t = beat.pose[0][0]; while (far(name, t) < 0.5) t -= 0.01; return t; };
  const order = ['mat_steel_part_20', 'mat_steel_part_11', 'mat_steel_part_14', 'mat_steel_part_8', 'mat_steel_part_7', 'mat_steel_part_12', 'mat_steel_part_3', 'mat_steel_part_9', 'mat_steel_part_15', 'mat_steel_part_2', 'mat_printed_part_10'].map(home);
  // (realism-20270118: the welded middle shaft, parts 7 and 12, is one piece here, so its two arrive as one)
  assert.equal(order[4], order[5]); order.splice(5, 1);
  for (let k = 1; k < order.length; k++) assert(order[k] > order[k - 1] + 0.05, `from the rack up: ${order.map((t) => t.toFixed(2))}`);
  for (const name of names) for (const t of [beat.pose[0][0], beat.caption[0], beat.end]) assert.equal(far(name, t), 0, `${name}: whole at ${t}`);
  assert.equal(wheelAt(timeline, 2.15), 0);
  // The free play: Mk.8 alone (Mk.7 is the next step's) rocks through its 1 degree, its rack still, and then goes on with the rack.
  const at = (name, t) => channelAt(timeline, t, name), rocks = (a, b) => Array.from({ length: 101 }, (unused, i) => wheelAt(timeline, beat.start + a + (b - a) * i / 100));
  for (let t = beat.start; t <= beat.end; t += 0.02) assert.equal(at('mk7', t), 0, `no Mk.7 at ${t.toFixed(2)}`);
  const all = rocks(6.95, 8.4); assert(Math.abs(at('play', 7.5) - 0.5) < 1e-9 && Math.abs(Math.max(...all) - 0.5) < 0.02 && Math.abs(Math.min(...all) + 0.5) < 0.02, 'half a degree each way');
  assert(Math.max(...rocks(8.4, 9.5)) > 59.9, 'and on, with the rack');
  assert.equal(wheelAt(timeline, beat.end), 0); assert.equal(at('play', beat.end - 1e-6) < 1e-6, true); assert.equal(at('mk7', beat.end), 0);
  // (the first picture, and the tour's start, wait for no view of this beat: they frame the page's own parts and say so)
  const own = new Set([...names, ...groups.values()]), views = timeline.extraKeys.filter((extra) => extra.beat === beat.index).map((extra) => extra.camera);
  assert(views.length >= 4 && views.every((view) => view.early && view.fit.every((name) => own.has(name))));
});

test('Every part\'s move is continuous, starts and ends softly, and is the same whichever way the time is read', () => {
  // The whole Design chapter in one run, and the finale. A part hidden off the stage may be set down elsewhere (the ripple's
  // rack starts over at that beat's end): its move counts again from where it is next drawn.
  for (const [a, b] of [[0, of('ripple').end], [of('validation').start + 1e-6, timeline.duration]]) for (const name of names) {
    let last = offset(name, a), speed = 0;
    for (let t = a + 0.02; t <= b; t += 0.02) {
      if (gone(name, t)) { last = null; continue; }
      if (!last) { last = offset(name, t); speed = null; continue; }
      const now = offset(name, t), v = Math.hypot(...now.map((c, i) => c - last[i])) / MM / 0.02;
      if (speed !== null) assert(Math.abs(v - speed) < 420, `${name} jerks at ${t.toFixed(2)} s: ${speed.toFixed(0)} to ${v.toFixed(0)} mm/s`); speed = v; last = now;
    }
  }
  const times = Array.from({ length: 60 }, (unused, i) => i * timeline.duration / 59), read = (list) => new Map(list.map((t) => [t, JSON.stringify(names.map((name) => offset(name, t)))]));
  const forward = read(times), back = read([...times].reverse()); for (const t of times) assert.equal(back.get(t), forward.get(t));
});

test('The finale starts from the last weld\'s picture, brings every part home, turns the wheel once through its range and ends on frame 0', () => {
  const beat = of('validation'), before = timeline.beats[beat.index - 1];
  assert.equal(beat.index, timeline.beats.length - 1); assert.equal(before.id, 'made-weld-mount');
  // the mount stays where it was welded; its channel goes on from where that beat left it
  for (let t = beat.start; t < timeline.duration; t += 0.05) assert(far('mat_steel_part_16', t) < 1e-9, 'the mount just made never leaves');
  assert.equal(channelAt(timeline, beat.start + 1e-3, 'mount'), channelAt(timeline, beat.start - 1e-3, 'mount'));
  assert.equal(before.segments, undefined); assert(cameraAt(timeline, before.end - 1e-3).to !== 0, 'no way home before the finale');
  // the parts made come before the bought ones, and all are home before the wheel turns
  const home = (name) => { let t = beat.start + 5.2; while (t > beat.start && far(name, t) < 330) t -= 0.02; return t; };
  assert(home('mat_steel_part_11') < home('mat_steel_part_13') && home('mat_steel_part_11') < home('mat_printed_part_10'));
  const turn = beat.pose[0][0]; for (const name of names) assert.equal(far(name, turn + 0.01), 0, `${name} is home`);
  const wheel = Array.from({ length: 400 }, (unused, i) => wheelAt(timeline, beat.start + i * beat.duration / 399));
  assert.equal(Math.min(...wheel.map(Math.round)), -45); assert.equal(Math.max(...wheel.map(Math.round)), 45); assert.equal(wheel.at(-1), 0);
  assert.equal(explodeAt(timeline, timeline.duration), null); assert.equal(lightAt(timeline, timeline.duration), null); assert.equal(cameraAt(timeline, timeline.duration).to, 0);
  for (const name of STEERING_RIG.channels) assert.equal(channelAt(timeline, timeline.duration, name), 0, name);
});

test('No two Design beats are framed alike; the stress keeps the displacement\'s view; a view that reads a legend stands still', () => {
  const dirs = ['result', 'freeplay', 'shear', 'fixes', 'fatigue', 'fea', 'bends', 'ripple', 'validation'].map((id) => { const d = of(id).camera.dir, l = Math.hypot(...d); return [id, d.map((c) => c / l)]; });
  for (let i = 1; i < dirs.length; i++) {
    const angle = Math.acos(dirs[i][1].reduce((s, c, k) => s + c * dirs[i - 1][1][k], 0)) * 180 / Math.PI;
    assert(angle > 15, `${dirs[i][0]} after ${dirs[i - 1][0]}: ${angle.toFixed(0)} degrees apart`);
  }
  // (clear-order-20261228: displacement and stress are one beat, of one view; the screws' beat has a view of the joint first, and stands still from the last
  // one on, before its field)
  for (const id of ['fea', 'fatigue']) assert(!of(id).camera.drift, `${id} stands still`);
  assert(!of('fea').camera.path); assert(of('fatigue').camera.path.at(-1).t <= (of('fatigue').screwField.sweep[0] - of('fatigue').start) + 1e-9);
  assert(Array.isArray(cameraMoves(timeline)));
});

test('The travelling highlight never crosses a coloured field, and is the page\'s own light at rest', () => {
  for (const id of ['fea', 'fatigue']) { const beat = of(id); for (let t = beat.start + 0.01; t < beat.end; t += 0.1) assert.equal(lightAt(timeline, t), null, `${id}: the page's own light`); }
  for (const id of ['result', 'freeplay', 'bends', 'ripple', 'validation']) assert(lightAt(timeline, of(id).holdTime)?.softbox > 0.9, `${id}: the highlight is on at its hold`);
  assert.equal(lightAt(timeline, 0), null);
  // (publish round: where the camera and the shaft turn together in one instant, the light is the same on both sides and rides with them)
  for (const id of ['made-mill-shaft', 'made-lathe-cage']) {
    const before = lightAt(timeline, of(id).start - 0.02), after = lightAt(timeline, of(id).start + 0.02);
    for (const name of Object.keys(before)) assert(Math.abs(before[name] - after[name]) < 0.02, `${id}: ${name} across the cut (${before[name]}, ${after[name]})`);
    assert.deepEqual([after.key, after.fill, after.sky].map((value) => value < 0.01), [true, true, true], `${id}: the page's own lights are down`);
  }
});

test('The fine parts: the published model\'s own names, sound meshes inside its own boxes, drawn only where the tour says, never at rest', async () => {
  const { url, module, at, names: used } = TOUR.fine;
  const source = await readFile(new URL(module, new URL('project-model-tour-render-20261221.js', root)), 'utf8');
  const { readSteeringParts } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  const packed = await readFile(new URL(url, root)); assert(packed.length < 640 * 1024, `${packed.length} bytes`);
  const raw = gunzipSync(packed), parts = new Map(readSteeringParts(new Uint8Array(raw)));
  assert.equal(new Set(used).size, used.length);
  for (const name of used) assert(parts.has(name) && names.includes(name), name);
  for (const name of ['mat_steel_part_16', 'mat_steel_part_17']) assert(!used.includes(name), 'the mounts keep the meshes their beads were made on');
  for (const [name, { position, normal, index }] of parts) {
    if (!used.includes(name)) continue;
    assert.equal(position.length, normal.length); assert.equal(index.length % 3, 0);
    for (const i of index) assert(i < position.length / 3, name);
    for (let i = 0; i < normal.length; i += 3) assert(Math.abs(Math.hypot(normal[i], normal[i + 1], normal[i + 2]) - 1) < 0.02, `${name}: unit normals`);
    assert(position.every(Number.isFinite));
  }
  assert.equal(at(0, timeline), null); assert.equal(at(timeline.duration, timeline), null);
  for (const beat of timeline.beats) if (beat.id.startsWith('made-')) for (let t = beat.start; t < beat.end; t += 0.2) assert.equal(at(t, timeline), null, `${beat.id}: the published meshes`);
  for (const id of ['result', 'fixes', 'fatigue', 'fea', 'bends', 'ripple', 'validation']) assert.equal(at(of(id).holdTime, timeline), 1, id);
  const render = await readFile(new URL('project-model-tour-render-20261221.js', root), 'utf8');
  assert.match(render, /if \(fine\?\.state === 'idle'\) \{ fine\.state = 'asked'; idleCall\(/, 'asked for in idle time, once a frame is drawn');
});
