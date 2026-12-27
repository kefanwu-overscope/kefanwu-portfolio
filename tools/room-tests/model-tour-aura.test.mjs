// The AURA front swerve module's model tour (project-model-tour-aura-20261223.js, its kit and its weld) on the shared engine: its timeline, its words against the
// page's own data, how its parts stand and move, what the making scenes hold to, and its place on the two project pages. In Node without a browser; the Chrome side is
// tools/hero-tests/model-tour-aura.test.cjs, the sweep for parts that run into each other tools/model-tour/aura-tour/clearance.mjs.
import assert from 'node:assert/strict';
import { robotAt } from '../../project-model-tour-aura-robot-20270113.js';
import { gunzipSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { beatIndexAt, buildTimeline, cameraAt, CAPTION_IN, CAPTION_OUT, CAPTION_STAGGER, captionAt, channelAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { AXLE, OLD_STEERING, ORIGIN, STEERING, UNITS_PER_MM as MM } from '../../project-model-tour-aura-kit-20261223.js';
import { CLAMPS, CUT, JET_LONG } from '../../project-model-tour-aura-sheet-20261223.js';
import { HOUSING_PLATES } from '../../project-model-tour-aura-plates-20261223.js';
import { clampSolids, insideRing, turned } from '../../project-model-tour-waterjet-20261223.js';
import { WATERJET_ROOM } from '../../project-model-tour-waterjet-machine-20261223.js';
import { PLATES } from '../aura-20261223/outlines.mjs';
import { OPENINGS } from '../aura-20261223/parts.mjs';
import { BENCH_W, GROUPS, RIG, SHEET, stepperShift, TOUR } from '../../project-model-tour-aura-20261223.js';
import { fullyShown, readingTime } from '../../project-model-tour-pace-20270111.js';
import { decode } from '../aura-20261223/check.mjs';
import { poolAt, TACKS } from '../../project-model-tour-aura-weld-20261223.js';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n'), PACKAGE = 'assets/studio-motion/aura-20261223/';
const listing = readdirSync(new URL(PACKAGE, root)).find((f) => f.startsWith('sets-manifest.')), manifest = JSON.parse(read(PACKAGE + listing)), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const start = (id) => timeline.beats.find((beat) => beat.id === id).start, near = (a, b, by, what) => a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) <= by, `${what}: ${a} ${b}`));
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t, channelsAt });
const placed = (pose, name) => { const node = state.parts.get(name); return RIG.transform(state, pose, node ? { name, group: node.group } : (({ group = name, ...spec }) => ({ spec, name, group }))(RIG.procedural.find((s) => s.name === name))); };
const names = [...manifest.nodes.map((n) => n.name), ...RIG.procedural.map((s) => s.name)], shown = (t) => { const pose = poseAt(t); return names.filter((name) => placed(pose, name).visible !== false); };
const snapshot = (t) => { const pose = poseAt(t); return JSON.stringify([cameraAt(timeline, t), captionAt(timeline, t), names.map((name) => { const { visible, position, quaternion, opacity } = placed(pose, name); return visible === false ? 0 : [position, quaternion, opacity]; }), pose.chains.drive.key, pose.chains.steering.key]); };
const every = (step, from = 0, to = timeline.duration) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const data = vm.createContext({ window: {} }); for (const f of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(f), data, { filename: f });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null), words = (s) => s.split(/\s+/).filter(Boolean).length;

test('Thirteen beats in two chapters, 129.7 s; every caption stands long enough for its words, once the camera is there', () => {
  assert.equal(TOUR_MODULES.aura, './project-model-tour-aura-20261223.js'); assert.equal(TOUR.key, 'aura');
  assert.deepEqual(timeline.beats.map((b) => b.id), ['robot', 'turn', 'result', 'drive', 'steering', 'iteration', 'step-setting', 'clearance', 'test-fit', 'waterjet', 'weld', 'paint', 'load-test']);
  assert.deepEqual(timeline.chapters.map((c) => c.label), ['Design', 'Fabrication']); assert.equal(TOUR.chapters[1].from, 9); assert.ok(Math.abs(timeline.duration - 129.7) < 1e-9, `${timeline.duration}`);
  for (const beat of TOUR.beats) {
    // (whole-models-20261228: a title of a few words and one short line, all of it fully there for 1 s and a third of a second a word)
    for (const [caption, line] of [[beat.caption, beat.line]].concat(beat.then ? [[beat.captionAgain, beat.then.line]] : [])) {
      const says = { ...beat, caption, line }, stands = fullyShown(says, { fadeIn: CAPTION_IN, fadeOut: CAPTION_OUT, stagger: CAPTION_STAGGER });
      assert.ok(words(`${beat.title.text} ${line.text}`) <= 14, `${beat.id}: ${beat.title.text} ${line.text}`); assert.ok(stands >= readingTime(says) - 1e-9, `${beat.id}: ${stands} s of ${readingTime(says)}`); assert.ok(caption[1] <= beat.duration, beat.id);
    }
    assert.ok(beat.hold > beat.caption[0] + 0.6 && beat.hold < beat.caption[1] - 0.3, `${beat.id}: its hold shows the caption`);
  }
});

test('Every string on stage is the page\'s own, word for word, from the field it names; the skipping was reduced, never solved', () => {
  const strings = stageStrings(TOUR), flat = (s) => String(s).replace(/\s+/g, ' '); assert.ok(strings.length >= 24);
  for (const { beat, field: at, text, source } of strings) {
    if (/^(mark|figure|chart):/.test(source || '')) continue;
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.aura\./, `${beat}/${at}`); const whole = flat(field(source)), said = flat(text), first = said[0].toLowerCase() + said.slice(1);
    assert.ok(whole.includes(said) || whole.includes(first), `${beat}/${at}: "${text}" is in ${source}`);   // (a part of a sentence takes a capital)
  }
  const all = strings.map((s) => s.text).join(' '); assert.match(all, /reduced skipping/); assert.doesNotMatch(all, /\bsolved|eliminat|fixed the/i); assert.doesNotMatch(all, /\b(?:his|her|he|she|I)\b/);
  // who welded, cut or painted is said by the page's own sentences, and those name nobody
  for (const id of ['waterjet', 'weld', 'paint']) { const beat = TOUR.beats.find((b) => b.id === id); assert.match(beat.line.source, /^caseStudySupplements\.aura\.sections\[4\]\.items\[\d\]\.value$/); assert.doesNotMatch(beat.line.text, /\bby\b(?! hand)/); }
});

test('The first picture is the cover and the last one too: every part of the module where it is stored, nothing else in sight', () => {
  const rest = manifest.nodes.filter((n) => n.visible).map((n) => n.name);
  for (const t of [0, timeline.duration]) {
    assert.deepEqual(shown(t), rest); const pose = poseAt(t); for (const node of manifest.nodes.filter((n) => n.visible)) { const at = placed(pose, node.name); near(at.position, node.transform.position || [0, 0, 0], 1e-9, node.name); near(at.quaternion.map((v) => v * Math.sign(at.quaternion[3])), node.transform.quaternion || [0, 0, 0, 1], 1e-9, node.name); }
    assert.equal(captionAt(timeline, t).index, -1);
  }
  assert.deepEqual(cameraAt(timeline, 0), cameraAt(timeline, timeline.duration)); assert.ok(TOUR.beats.at(-1).returnHome);
});

test('Any moment can be asked for in any order: forward, backward and by jumps the same picture comes', () => {
  const times = every(0.37), forward = times.map(snapshot); assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
  const order = times.map((_, i) => (i * 61) % times.length); order.forEach((i) => assert.equal(snapshot(times[i]), forward[i]));
});

test('No part jumps: from one frame to the next what is seen moves less than 30 mm, but for what has only just come or gone', () => {
  const step = 1 / 60, bytes = gunzipSync(readFileSync(new URL(PACKAGE + manifest.buffers.geometry.url, root))), q = ([x, y, z, w], [a, b, c]) => { const [i, j, k] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * i + y * k - z * j, b + w * j + z * i - x * k, c + w * k + x * j - y * i]; };
  const middle = new Map(manifest.nodes.map((n) => { const p = decode(bytes, n.geometry.position), m = [0, 0, 0]; for (let i = 0; i < p.length; i++) m[i % 3] += p[i] / (p.length / 3); return [n.name, m.map((v, k) => v * (n.transform.scale?.[k] ?? 1))]; })), whereOf = (at, name) => q(at.quaternion, middle.get(name) || [0, 0, 0]).map((v, k) => v + at.position[k]);
  let before = null;
  for (const t of every(step)) {
    const pose = poseAt(t), now = new Map(names.map((name) => [name, placed(pose, name)]));
    if (before) for (const name of names) { const a = before.get(name), b = now.get(name); if (a.visible === false || b.visible === false) continue; const from = whereOf(a, name), d = Math.hypot(...whereOf(b, name).map((v, k) => v - from[k])) / MM; assert.ok(d < 30, `${name} at ${timeline.beats[beatIndexAt(timeline, t)].id} ${t.toFixed(2)}: ${d.toFixed(0)} mm`); }
    before = now;
  }
});

test('The modules steer inside the range the model allows, together one way, the wheel on the inside of the turn further', () => {
  let most = 0; for (const t of every(0.05)) { const { first, second, channels } = poseAt(t), [a, b] = [first.steer, second.steer].map((v) => v * 180 / Math.PI); assert.ok(a <= 38 && a >= -179, `${a} at ${t}`); assert.ok(b >= -24 && b <= 38, `${b} at ${t}`); if (channels.second > 0.99 && a > 5) { assert.ok(a > b && b > 0); most = Math.max(most, a - b); } }
  assert.ok(most > 4, `${most}`);
  // 18 to 80: the small sprocket turns as much further
  const turn = (name, c) => { const { quaternion: q } = placed(RIG.pose(state, { channels: { ...channelsAt(0), ...c } }), name); return 2 * Math.atan2(q[2], q[3]) * 180 / Math.PI; };
  assert.ok(Math.abs(turn('80-tooth steering sprocket', { steer: 9 }) - 9) < 1e-6); assert.ok(Math.abs(turn('18-tooth stepper sprocket', { steer: 9 }) - 40) < 0.5);
});

test('The old layout: the same stepper close to the large sprocket, its 10 teeth jumped by whole teeth; then back to its place, and the smaller steps are the same turn, slower', () => {
  near(stepperShift(0), [0, 0, 0], 0, 'now'); near(stepperShift(1).slice(0, 2), OLD_STEERING.stepper.map((v, k) => v - STEERING.stepper[k]), 1e-9, 'then');
  const t0 = start('iteration'), old = channelsAt(t0 + 5); assert.deepEqual([old.old, old.plate, old.bracket, old.idlers, old.chainOld, old.slips], [1, 1, 0, 0, 1, 3]);
  const now = channelsAt(t0 + 10); assert.deepEqual([now.old, now.plate, now.bracket, now.idlers, now.chainOld, now.laidSteer], [0, 0, 1, 1, 0, 1]); assert.ok(RIG.pose(state, { channels: now }).chains.steering.runs.every((r) => !r.key.startsWith('old')));
  const steer = TOUR.beats.find((b) => b.id === 'step-setting').channels.steer, [, a, b, c, d] = steer; assert.equal(b[1] - a[1], c[1] - d[1]); assert.ok(Math.abs((d[0] - c[0]) / (b[0] - a[0]) - 8) < 0.1, 'eight times slower: 1600 steps for 200');
});

test('The plates: flat as they were cut, stood into the base\'s slots, clamped and tacked before the arc burns; one seam is laid, the others are there when the housing turns', () => {
  const t0 = start('weld'), flat = manifest.nodes.filter((n) => n.group === 'flat:plates'), pose = poseAt(t0 + 0.01);
  for (const node of flat) { const at = placed(pose, node.name.replace('Flat', 'Bare')); assert.ok(Math.abs(at.position[0] - node.transform.position[0]) < 1e-6, node.name); }
  const beads = names.filter((n) => /^Bare: Housing bead/.test(n)), T = every(1 / 60, t0, t0 + 10.99); let last = 1;
  for (const t of T) {
    const c = channelsAt(t), p = poseAt(t); assert.ok(c.mount >= last - 1e-9, 'the bead only grows'); last = c.mount;
    if (p.arc) { assert.ok(c.stand === 1 && c.clamped === 1 && c.tacks === 1 && c.bar === 1 && c.bench === 1, `the arc burns at ${(t - t0).toFixed(2)} with nothing held`); assert.ok(c.flip === 1 && c.turn === 0, 'and the housing lies still'); }
    if (c.mount < 2) assert.ok(beads.every((name) => placed(p, name).visible === false), 'no other bead before this one is done');
  }
  assert.ok(T.filter((t) => poseAt(t).arc).length > 60 * 2.5); assert.ok(beads.filter((n) => !/along the ear/.test(n)).every((name) => placed(poseAt(t0 + 10), name).visible));
  // the pool runs along the corner where the side meets the base
  const at = (x) => { const c = { ...channelsAt(t0 + 5), mount: 1 + x }, p = RIG.pose(state, { channels: c, t: 0, still: true }); return poolAt(p).map((v, k) => (v - ORIGIN[k]) / MM * [-1, 1, 1][k]); }, a = at(0.2), b = at(0.8);
  assert.ok(Math.abs(a[0] - 39.7) < 3 && Math.abs(a[2] - (BENCH_W + 6.35)) < 3 && Math.abs(a[0] - b[0]) < 0.2 && Math.abs(a[1] - b[1]) > 15, `${a} ${b}`); assert.ok(TACKS.length >= 4);
});

test('The sheet: held at two opposite sides before the jet touches it, by clamps on its margin and on slats; the head meets no clamp and no plate that comes up', () => {
  const jet = TOUR.beats.find((b) => b.id === 'waterjet'); assert.equal(jet.duration, JET_LONG); assert.deepEqual(jet.channels.cut, [[0, 0], [JET_LONG, JET_LONG, 'steady']]);
  assert.deepEqual(CLAMPS.map((c) => c.out[1]).sort(), [-1, -1, 1, 1]);
  const print = ({ side, half, place }) => [[Math.min(...side.map((p) => p[0])), -half], [Math.max(...side.map((p) => p[0])), -half], [Math.max(...side.map((p) => p[0])), half], [Math.min(...side.map((p) => p[0])), half]].map(([o, s]) => place([o, 0], s).slice(0, 2));
  for (const clamp of CLAMPS) {
    const [pad, , , foot] = clampSolids(CUT, clamp), xs = print(foot).map((p) => p[0] - SHEET.machine.middle[0]), middle = (Math.min(...xs) + Math.max(...xs)) / 2;
    for (const p of print(pad)) { assert.ok(p[1] >= CUT.sheet.y[0] - 1e-6 && p[1] <= CUT.sheet.y[1] + 1e-6); for (const { outline } of CUT.pieces) assert.ok(!insideRing(outline.far, p), 'a pad on a plate'); }
    assert.ok(WATERJET_ROOM.slats.some((slat) => Math.abs(slat - middle) < 4), `a foot at ${middle.toFixed(1)} stands on nothing`);
  }
  // (how far the head reaches from the jet's line, by the height over the nozzle's end: as the kit's own test has it)
  const headOut = (h) => (h < 0 ? 0 : h < 30 ? 4.6 : h < 60 ? 10.5 : h < 92 ? 18 : h < 118 ? 19 : 140); let least = Infinity, over = Infinity;
  for (let t = 0; t <= 9.5; t += 0.002) {
    const tip = SHEET.machine.tipAt(t); assert.ok(tip[2] >= 4 - 1e-9, `the nozzle is in the sheet at ${t}`);
    for (const clamp of CLAMPS) for (const solid of clampSolids(CUT, clamp)) { const at = print(solid), h = Math.max(...solid.side.map((p) => p[1])) - tip[2]; if (h < 0) continue; least = Math.min(least, Math.hypot(...[0, 1].map((k) => { const all = at.map((p) => p[k]); return Math.max(Math.min(...all) - tip[k], 0, tip[k] - Math.max(...all)); })) - headOut(h)); }
    CUT.pieces.forEach(({ box, middle }, k) => { const { middle: [x, y, z] } = CUT.pieceAt(t, k); if (z > middle[2] + 1e-6 && tip[0] > box.x[0] + x - middle[0] - 19 && tip[0] < box.x[1] + x - middle[0] + 19 && tip[1] > box.y[0] + y - middle[1] - 19 && tip[1] < box.y[1] + y - middle[1] + 19) over = Math.min(over, tip[2] - z - CUT.thickness / 2); });
  }
  assert.ok(least > 2, `the head comes within ${least.toFixed(1)} mm of a clamp`); assert.ok(over > 10, `the head is ${over.toFixed(1)} mm over a plate that comes up`);
});

test('The three plates that are cut are the model\'s own, and lie where the weld takes them up', () => {
  const keys = { 'Housing side, motor side': 'sideA', 'Housing base with its ear': 'base', 'Housing side, outer': 'sideB' };
  for (const { name, outline, openings } of HOUSING_PLATES) { const rings = OPENINGS[keys[name]](); assert.deepEqual(outline, PLATES[keys[name]].outline); assert.equal(openings.length, rings.length); openings.forEach((ring, k) => { assert.equal(ring.length, rings[k].length); ring.forEach((p, i) => near(p, rings[k][i], 0.006, name)); }); }
  const bytes = gunzipSync(readFileSync(new URL(PACKAGE + manifest.buffers.geometry.url, root))), t = start('waterjet') + 10.45, pose = poseAt(t), now = channelsAt(t), after = poseAt(start('waterjet') + 11.9); assert.ok(now.blanks > 0 && !(now.bed > 0) && !(now.rest > 0));
  const off = (ring, [a, b]) => Math.min(...ring.map((p, i) => { const r = ring[(i + 1) % ring.length], d = [r[0] - p[0], r[1] - p[1]], u = Math.max(0, Math.min(1, ((a - p[0]) * d[0] + (b - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(a - p[0] - u * d[0], b - p[1] - u * d[1]); }));
  const { frame } = SHEET.kit, pieceOf = { 'Housing side, outer': 0, 'Housing base with its ear': 1, 'Housing side, motor side': 2 };
  for (const [plain, k] of Object.entries(pieceOf)) {
    const name = `Bare: ${plain}`, node = manifest.nodes.find((n) => n.name === name), points = decode(bytes, node.geometry.position), scale = node.transform.scale || [1, 1, 1], bare = placed(after, name), blank = SHEET.place(`cut-piece-${k + 1}`, pose);
    assert.equal(placed(pose, name).visible, false); assert.notEqual(bare.visible, false); assert.equal(blank.visible, true); assert.equal(SHEET.place(`cut-piece-${k + 1}`, after)?.visible ?? false, false);
    let high = -Infinity, low = Infinity, far = 0; const rings = CUT.pieces[k].loops.map((loop) => loop.ring);
    for (let i = 0; i < points.length; i += 3) {
      const p = turned(bare.quaternion, [0, 1, 2].map((j) => points[i + j] * scale[j])).map((v, j) => v + bare.position[j] - blank.position[j]), at = [frame.x, frame.y, frame.z].map((axis) => axis.reduce((sum, v, j) => sum + v * p[j], 0) / MM);
      high = Math.max(high, at[2]); low = Math.min(low, at[2]); far = Math.max(far, Math.min(...rings.map((ring) => off(ring, at))));
    }
    assert.ok(Math.abs(high) < 0.05 && Math.abs(low + CUT.thickness) < 0.05, `${name}: ${high} ${low}`); assert.ok(far < 0.55, `${name}: a point ${far.toFixed(2)} mm from the cut plate's edges`);
  }
});

test('What is drawn on the module: a line on each sprocket, the gap where it is, the two loads to one scale and off the module', () => {
  assert.deepEqual(tourConflicts(timeline), []);
  const marks = (id) => TOUR.beats.find((b) => b.id === id).overlays.filter((o) => o.kind === 'mark'), bytes = gunzipSync(readFileSync(new URL(PACKAGE + manifest.buffers.geometry.url, root)));
  const box = (name) => { const node = manifest.nodes.find((n) => n.name === name), points = decode(bytes, node.geometry.position), low = [9e9, 9e9, 9e9], high = [-9e9, -9e9, -9e9]; for (let i = 0; i < points.length; i++) { const k = i % 3, v = points[i] * (node.transform.scale?.[k] ?? 1) + node.transform.position[k]; low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); } return { low, high }; };
  const drive = marks('drive'); assert.deepEqual(drive.map((m) => m.on), ['9-tooth motor sprocket', '16-tooth wheel sprocket']);
  for (const { on, points } of drive) { const { low, high } = box(on), middle = low.map((v, k) => (v + high[k]) / 2), r = (high[2] - low[2]) / 2; for (const p of points) assert.ok(Math.hypot(p[1] - middle[1], p[2] - middle[2]) < r, `${on}: off its sprocket`); assert.ok(Math.hypot(points[0][1] - middle[1], points[0][2] - middle[2]) < 0.35 * r, `${on}: not from its middle`); }
  const [gap] = marks('clearance'), chain = box('Drive chain pin ends'), plate = box('Housing side, motor side'), xs = [gap.from[0], gap.to[0]].sort((a, b) => a - b);
  assert.ok(Math.abs(xs[0] - chain.high[0]) < 0.2 * MM && Math.abs(xs[1] - plate.low[0]) < 0.2 * MM, `the gap is ${xs.map((x) => x / MM)}, the chain ends at ${chain.high[0] / MM}, the plate begins at ${plate.low[0] / MM}`); assert.equal(gap.label, undefined, 'no number for it');
  const loads = marks('load-test'), long = loads.map(({ points: [a, b] }) => Math.hypot(...a.map((v, k) => v - b[k]))); assert.deepEqual(loads.map((m) => m.label.text), ['200 lb target', 'about 400 lb']); assert.ok(Math.abs(long[1] / long[0] - 2) < 1e-9);
  for (const { points } of loads) for (const p of points) assert.ok(Math.abs(p[2] - box('Tyre').low[2]) < 4 * MM && p[0] < robotAt(-800, 0, 0)[0], 'on the ground, beside the robot and the car');
});

test('Paint comes on by itself, from the bare housing to the painted one; then the module goes together round it', () => {
  const t0 = start('paint'); assert.ok(!names.some((n) => /spray|can\b(?!.*Motor)|hand|hook|string|gun/i.test(n) && !/Motor can|Second module|^cut-/.test(n)), 'nobody and nothing that sprays');
  assert.ok(shown(t0 + 0.1).every((n) => /^Bare: Housing|^Weld bead/.test(n)), shown(t0 + 0.1).join()); let last = 0; for (const t of every(0.05, t0, t0 + 6.4)) { const { coat } = channelsAt(t); assert.ok(coat >= last - 1e-9); last = coat; } assert.equal(last, 1);
  assert.ok(shown(t0 + 6).every((n) => /^Housing /.test(n)), shown(t0 + 6).join());
  // (one housing at a time: the painted one takes the bare one's place in one step, once it has come to rest)
  let bare = null; for (const t of every(1 / 60, start('weld') + 0.004, start('load-test'))) { const now = shown(t), [a, b] = ['Bare: Housing side, outer', 'Housing side, outer'].map((n) => now.includes(n)); assert.ok(a !== b, `${a && b ? 'two housings' : 'no housing'} at ${t.toFixed(2)}`);
    if (a) bare = placed(poseAt(t), 'Bare: Housing side, outer'); else if (bare) { const after = placed(poseAt(t), 'Housing side, outer'); near(bare.position, after.position, 1e-3, 'where it stands'); assert.ok(Math.abs(bare.quaternion.reduce((sum, v, k) => sum + v * after.quaternion[k], 0)) > 0.99999, 'turned as it was'); bare = null; } }
  const t1 = start('load-test'), load = TOUR.beats.at(-1); assert.ok(shown(t1 + 0.1).includes('Housing base with its ear')); assert.equal(channelsAt(t1 + 6).open, 0); assert.equal(channelsAt(t1 + 6).slid, 0); assert.equal(channelsAt(t1 + 6.05).laid, 1);
  assert.equal(load.title.text, 'Extreme test'); assert.match(load.line.text, /^Drove with a race car and its driver, about 400\slb$/); assert.doesNotMatch(stageStrings(TOUR).map((s) => s.text).join(' '), /\b300\b|\bm\/s\b|\bmph\b|\bmet(?:er|re)s?\b|\bminutes?\b/); assert.ok(!(load.overlays || []).some((o) => /arrow|force|load/i.test(o.kind)), 'the load was on the whole robot: no arrow on one module');
});

test('The tour\'s own files come after it has started, and are the plain ones already published; no name of a maker, a person or a private folder', () => {
  assert.equal(TOUR.sourceMotion, false); assert.ok(RIG.deferParts && RIG.precompile); assert.ok(names.length + TOUR.assets.parts.length < 253, `${names.length} parts`);
  assert.equal(new Set(names).size, names.length); for (const { file, base } of Object.values(TOUR.assets.files)) assert.ok(existsSync(new URL((base || TOUR.assets.base).replace('./', '') + file, root)), file);
  for (const spec of TOUR.assets.parts) for (const name of spec.replaces || []) assert.ok(names.includes(name), name);
  for (const beat of TOUR.beats) for (const { parts = [], except = [] } of beat.clear || []) for (const name of [...parts, ...except]) assert.ok(names.includes(name) || GROUPS.includes(name) || manifest.nodes.some((n) => n.group === name), `${beat.id}: ${name}`);
  for (const f of ['project-model-tour-aura-20261223.js', 'project-model-tour-aura-kit-20261223.js', 'project-model-tour-aura-weld-20261223.js', 'project-model-tour-aura-robot-20270113.js']) assert.doesNotMatch(read(f), /[A-Za-z]:[\\/]|\/Users\/|drive\.google|OMAX|Miller|\b(?:his|her|he|she)\b/, f);
  assert.ok(AXLE === 76.2);
});

test('Both project pages show the tour as they show the others, with its own cover, drawing and model; ?story=classic keeps the pinned story\'s', () => {
  const source = read('case-study.js'), entry = /aura: (\{ id: 'aura-20261223'.*\}),\n/.exec(source)[1], info = Function(`return ${entry}`)();
  assert.deepEqual([info.id, info.module, info.steps, info.subject], [TOUR.id, '20261223', TOUR.beats.length, TOUR.subject]); assert.deepEqual(info.footprint, { ...TOUR.footprint }); assert.deepEqual(info.chapters, [['Design', 9], ['Fabrication', 4]]);
  const controller = read('project-case-3d.js'); assert.equal(Function(`return ${/const TOUR_MODELS = (\{[\s\S]*?\});/.exec(controller)[1]}`)().aura, `${PACKAGE}${listing}`); assert.match(controller, /const ownModel = tourMode \? TOUR_MODELS\[key\] : undefined;/);
  assert.equal(JSON.parse(read('assets/studio-motion/index.json')).projects.aura.manifest, 'aura/manifest.04a5825a491acd77.json', 'the pinned story and the room keep the model they were made for');
  for (const width of [480, 960, 1200, 1800]) assert.ok(existsSync(new URL(`assets/editorial/aura-20261223/aura-wide-${width}.webp`, root)));
  for (const page of ['case-study.html', 'project-3d.html']) assert.ok(read(page).includes('aura-20261223/'), page);
  const rules = JSON.parse(read('vercel.json')).headers.map((h) => h.source); for (const dir of ['studio-motion/aura-20261223', 'editorial/aura-20261223', 'detail-drawing-20261224-aura']) assert.ok(rules.includes(`/assets/${dir}/:path*`), dir);
});
