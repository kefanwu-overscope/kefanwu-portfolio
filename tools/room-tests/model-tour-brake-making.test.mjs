// The brake tour's three beats of project-model-tour-brake-making-20261223.js, in Node: each version says what became of it, long enough to be read,
// and the last one stays; the waterjet begins with the whole plate, clamped, and the disc comes out of it only when it is cut; one workpiece at a time;
// the grinder stands whole on its floor before the view goes in. The tour as a whole: model-tour-brakeSim.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, channelAt, stageStrings } from '../../project-model-tour-20261221.js';
import { MM, RIG, TOUR } from '../../project-model-tour-brakeSim-20261223.js';
import { CUT, CUTTING, OVER, ROTOR } from '../../project-model-tour-brake-cut-20261223.js';
import { grinderShown, LEAVES, leaving, SHOWN_VERSIONS, STROKES, VERSIONS_SHOWN } from '../../project-model-tour-brake-making-20261223.js';
import { ROTOR_VERSIONS, versionsAt } from '../../project-model-tour-brake-rotor-20261223.js';
import { FILE, MACHINE_SLOTS } from '../../project-model-tour-surface-grinder-20261223.js';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8'), timeline = buildTimeline(TOUR), LIVE = new Set(Object.keys(TOUR.assets.files));
const manifest = JSON.parse(read(`assets/studio-motion/${JSON.parse(read('assets/studio-motion/index.json')).projects.brakeSim.manifest}`)), state = RIG.prepare(manifest), beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t, assets: LIVE });
const placeOf = (t, name, position = [0, 0, 0]) => RIG.transform(state, poseAt(t), { name, group: name, position, quaternion: [0, 0, 0, 1] }), seen = (t, name) => { const { visible, opacity = 1, fade } = placeOf(t, name); return visible ? opacity * Math.min(1, fade?.presence ?? 1) : 0; };

test('Each version says in a few of the page\'s own words what became of it, and stands long enough; the last one stays', () => {
  const beat = beatOf('versions'), [reading] = beat.overlays, local = beat.duration;
  assert.deepEqual(SHOWN_VERSIONS.map((k) => ROTOR_VERSIONS[k]), ['mk7', 'diamond', 'small-holes', 'design-review', 'v3']);
  assert.deepEqual(VERSIONS_SHOWN.map(({ lines }) => lines.map(({ text }) => text).join(' ')), ['Starting point', 'Hard to make', 'Holes were too small', '72 larger round holes', 'Current design Lower stress']);
  for (const { lines, mass } of VERSIONS_SHOWN) for (const line of lines) { assert.equal(line.source, mass.source, 'the reason and the mass come from one entry'); assert(line.text.split(' ').length <= 5); }
  // Every one of them is among the words the tour's own test holds against the page.
  const strings = stageStrings(TOUR).filter(({ beat: id }) => id === 'versions').map(({ text }) => text); for (const { lines } of VERSIONS_SHOWN) for (const { text } of lines) assert(strings.includes(text), text);
  assert.deepEqual(reading.notes.map(([from, names]) => [from, names.map((name) => reading.labels[name].text)]), VERSIONS_SHOWN.map(({ from, lines }) => [from, lines.map(({ text }) => text)]));
  // Long enough for their words, and the last over a second and a half; its disc is still there when the next step begins.
  VERSIONS_SHOWN.forEach(({ from, lines }, k) => { const to = VERSIONS_SHOWN[k + 1]?.from ?? local - 0.35, count = lines.flatMap(({ text }) => text.split(' ')).length; assert(to - from >= 0.17 * count + 0.55, `${lines[0].text}: ${(to - from).toFixed(2)} s`); });
  assert(local - 0.35 - VERSIONS_SHOWN.at(-1).from >= 1.6); assert.equal(channelsAt(beat.end - 0.01).version, 4);
  // The line round the disc goes from one shown version to the next: the one left out is on no picture.
  for (let t = 0; t < local; t += 1 / 60) { const at = channelsAt(beat.start + t).version, now = versionsAt(at, SHOWN_VERSIONS); assert(now.every(({ version }) => version !== 3)); assert.equal(seen(beat.start + t, 'brake-rotor-fallback'), 0); assert(now.length === 1 || Math.abs(now[0].presence - 2 - now[1].presence) < 1e-9); }
  assert.deepEqual(versionsAt(2.25, SHOWN_VERSIONS), [{ version: 2, presence: 2.25 }, { version: 4, presence: 0.25 }]);
});

test('The making begins with the whole plate, clamped: the finished disc has gone, and no hole is there before the jet has cut it', () => {
  const { start } = beatOf('waterjet'), disc = (t) => { const place = placeOf(start + t, 'rotor_face_outboard', manifest.nodes.find(({ name }) => name === 'rotor_face_outboard').transform.position); return place.visible ? place.position[2] / MM : null; }, home = disc(0.001);
  // It leaves upward, faster and faster, over its own height and more, and is gone before the plate has its colours; the plate, its clamps and the machine come together.
  let last = home; for (let t = 0.001; t < 0.49; t += 1 / 60) { const now = disc(t); assert(now >= last - 1e-6); last = now; }
  assert(last - home > 2 * 95.25 + 100); assert.equal(leaving(1), 0); assert.equal(leaving(2), LEAVES); assert.equal(disc(0.5), null);
  for (const name of ['cut-sheet', 'cut-piece', 'cut-clamps']) { assert.equal(seen(start + 0.49, name), 0, `${name} while the disc goes`); assert(seen(start + 1.2, name) > 0.99, name); }
  assert.equal(CUT.at(CUTTING.first[0]).distance, 0); assert.equal(CUT.already, 0); assert(CUT.loops.every(({ opens }) => opens >= CUTTING.first[0]));
  // It is whole and seen whole with its machine for a second and a half before the first cut, then three holes are cut one by one.
  assert(CUTTING.first[0] > 2.6); const [a, b, c] = CUT.loops; for (const loop of [a, b, c]) assert(loop.closes - loop.opens > 0.2, `hole ${loop.index}: ${(loop.closes - loop.opens).toFixed(2)} s`);
  // One disc at a time to the end: from the plate to the grinder there is the piece, then the same disc dull, never the finished one.
  for (let t = 0.5; t < beatOf('waterjet').duration; t += 0.05) assert.equal(disc(t), null, `at ${t.toFixed(2)}`);
});

test('The other holes are a time lapse: one after another as the head passes, without a jump, the same from either side', () => {
  const [from, to] = CUTTING.rest, loops = CUT.loops.slice(3, 60), rows = [85, 73.4, 60];
  assert.equal(loops.length, 57); let end = CUT.loops[2].closes;
  for (const loop of loops) { assert(Math.abs(loop.opens - end) < 1e-6 || loop === loops[0], `hole ${loop.index}`); assert(loop.closes > loop.opens); end = loop.closes; let [a, b] = [loop.opens, loop.closes]; while (b - a > 1e-5) { const m = (a + b) / 2; if (CUT.at(m).distance < (loop.from + loop.to) / 2) a = m; else b = m; } const { nozzle } = CUT.at(a); assert(Math.hypot(nozzle[0] - loop.centre[0], nozzle[1] - loop.centre[1]) < 3, `the head over hole ${loop.index}`); }
  assert.deepEqual([...new Set(loops.map(({ centre: [x, y] }) => Math.round(Math.hypot(x, y) * 10) / 10))], rows);
  // The distance cut only grows, and is what the kit has at both ends; the head never leaves its way by a step.
  let before = CUT.at(from - 1 / 240); for (let t = from; t <= to + 1 / 120; t += 1 / 240) { const now = CUT.at(t); assert(now.distance >= before.distance - 1e-9 && Math.hypot(now.nozzle[0] - before.nozzle[0], now.nozzle[1] - before.nozzle[1]) < 3, `at ${t.toFixed(3)}`); before = now; }
  assert(Math.abs(CUT.at(from + 1e-6).distance - CUT.loops[2].to) < 0.1 && Math.abs(CUT.at(to - 1e-6).distance - loops.at(-1).to) < 0.1);
  const times = Array.from({ length: 200 }, (unused, k) => from + (to - from) * k / 199), forward = times.map((t) => JSON.stringify(CUT.at(t))); assert.deepEqual([...times].reverse().map((t) => JSON.stringify(CUT.at(t))).reverse(), forward);
  assert(OVER.every((index) => index < 60));
});

test('The grinder stands whole on its floor, tray and all, before the view goes in; close to the wheel only what is there is left', () => {
  const { start } = beatOf('grinding'), all = ['base', 'saddle', 'table', 'tray', 'head', 'guard', 'wheel', 'pleats-under', 'pleats-over', 'handwheel-table', 'handwheel-cross', 'handwheel-down', 'floor'].map((id) => `grinder-${id}`);
  for (let t = 1.6; t <= 2.6; t += 0.1) for (const name of all) assert(seen(start + t, name) > 0.99, `${name} at ${t.toFixed(1)}`);
  for (const name of ['grinder-tray', 'grinder-floor']) assert.equal(seen(start + 4.3, name), 0, name); assert(seen(start + 6, 'grinder-wheel') === 1 && seen(start + 6, 'grinder-guard') === 1);
  // The handwheels go with the saddle they stand on.
  for (let t = 2.7; t <= 4; t += 0.1) for (const id of ['table', 'cross']) assert.equal(seen(start + t, `grinder-handwheel-${id}`), seen(start + t, 'grinder-saddle'), `${id} at ${t.toFixed(1)}`);
  // Nothing of it is white with its distance while it is seen whole: its far corners are nearer than where the white begins.
  const shown = grinderShown(false)({ channels: { grinder: 1, near: 0 } }); assert(shown.fade[0] > 1700); assert.equal(shown.tray, 1); assert.equal(STROKES, 8);
  // Its paints are neutral greys and not the page's white (realism-20270118: no blue, no violet); its folded cover takes no light like metal.
  const level = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)), cream = level(MACHINE_SLOTS['Machine paint, cream'].color), blue = level(MACHINE_SLOTS['Machine paint, blue'].color);
  for (const paint of [cream, blue]) assert(Math.max(...paint) < 215 && Math.max(...paint) - Math.min(...paint) < 10); assert(MACHINE_SLOTS['Machine cover, black cloth'].roughness > 0.85);
  // The kit has each of them, and the two folded covers are folded: far more points than a flat slab's.
  const raw = gunzipSync(readFileSync(new URL(`../../assets/model-tour/brake-front-20261223/${FILE}`, import.meta.url))), json = JSON.parse(raw.toString('latin1', 20, 20 + raw.readUInt32LE(12))), names = json.nodes.map(({ name }) => name);
  for (const name of all.filter((id) => id !== 'grinder-floor')) assert(names.includes(name), name);
});
