// No part of a tour may be there in one picture and gone in the next, or stand somewhere else (2026-12-28). For every tour this plays the clock at
// 60 pictures a second in Node, with the rig's own pose and the beats' `clear` windows, and compares each part with itself one picture earlier:
//   its presence   more than MOST_FADE of its opacity from one picture to the next
//   its place      more than MOST_WAY of the height of the picture
// Parts that look smaller than SMALL of the picture's height are left out. KEPT below lists what is meant to happen in one picture, and why.
// Only the tours in HELD have to pass; the others are reported (node --test prints it) and can be moved to HELD once they are repaired:
//   TOURS=pool,aura node --test tools/room-tests/one-frame-swaps.test.mjs    these alone, and as if they were in HELD
//   REPORT=1 node --test ...                                                  every finding of the others, not only the count
// What it does not see: words and line drawings on the stage, a part's shape or colour that changes in one picture (the guitar's section
// has a check of its own at the end), chips (parts drawn many times over), a part of a tour's own loaded files, and whether something else hides the part just then.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { TOUR_MODULES, beatIndexAt, buildTimeline, channelAt, clockStep, smoothstep, wheelAt } from '../../project-model-tour-20261221.js';
import { CLOCKS } from '../../project-model-tour-clock-20270112.js';

const HELD = ['telecaster', 'education', 'ftc', 'seat', 'materialTest', 'scanner'], FPS = 60, MOST_FADE = 0.35, MOST_WAY = 0.08, SMALL = 0.03;
// part or group (a pattern) in a step: what takes its place in the same picture, or what covers it
export const KEPT = Object.freeze({
  telecaster: [
    { step: 'router', parts: /^(strip_|layout_|whole_|body$|uncut|offcut|hold|plug)/, why: 'the seventeen strips become the one board: the same wood in the same place, first as strips, then as the body and what the cutter will take' },
    { step: 'router', parts: /^uncut_/, why: 'a pocket\'s skin is used up when the cutter has crossed it' },
    { step: 'router', parts: /^cutter$/, why: 'the machine\'s own quick way, lifted, from one pocket to the next: the cutter is seen going' },
    { step: 'glue', parts: /^glue_/, why: 'a bead grows from nothing and is used up between the strips' },
    { step: 'router', parts: /^glue_/, why: 'scraped away to nothing in the step before' },
    { step: 'predrill', parts: /^whole_/, why: 'the long bit fills the hole when the cap on that face goes' },
    { step: 'template', parts: /^(plug_jack|plug_ways)$/, why: 'the wide bit fills the hole when the cap that stood for the uncut wood goes' },
    { step: 'template', parts: /^plug_strings$/, why: 'its caps have gone one by one, each under the bit; nothing is left of it then' },
    { step: 'template', parts: /^laser_line$/, why: 'it lies on the sheet, which comes in from outside the picture' },
    { step: 'template', parts: /^laser_beam$/, why: 'a laser is on or off' },
    { step: 'finish', parts: /^spray$/, why: 'its colours come up from the page\'s white' },
    { step: 'strung', parts: /^string_/, why: 'a string is drawn out from the bridge, from no length at all' },
  ],
  education: [],
  ftc: [],
  seat: [
    { step: 'belts', parts: /./, why: 'the finished seat, whole, leaves the picture upwards for the sheet it began as' },
    { step: 'cutting', parts: /^(fold-|plasma-raw)/, why: 'the table and the blank come up from the page\'s white' },
    { step: 'cutting', parts: /^tour-(sparks|point)/, why: 'an arc is on or off, and goes quickly from one cut to the next' },
    { step: 'cutting', parts: /^plasma-slot/, why: 'a slot\'s strip is used up when the torch has gone round it' },
  ],
  materialTest: [
    { step: 'cut', parts: /^mt-kerf$/, why: 'the cut grows from no length at all' },
    { step: 'failure', parts: /^mt-(rod|splinter)-/, why: 'the rod breaks: the whole one becomes its two halves in the same place' },
  ],
  scanner: [
    { step: 'circuit', parts: /^wire_/, why: 'a wire is drawn out from one end, from no length at all' },
    { step: 'box', parts: /^(box_shade|wire_.*|sleeve_sensor)$/, why: 'inside the closed box, or grown from nothing' },
  ],
});
// A part's own colours and cuts are not looked at above. The guitar's face was taken away whole between two pictures, by a section parallel to it: so its
// section and its coats are followed at points all over the body, and no more than this share of them may change from one picture to the next.
const MOST_FACE = 0.12;
const only = process.env.TOURS?.split(','), all = Boolean(process.env.REPORT);
const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'), MODELS = { ...Object.fromEntries(Object.entries(JSON.parse(read('assets/studio-motion/index.json')).projects).map(([key, { manifest }]) => [key, `assets/studio-motion/${manifest}`])), ...Object.fromEntries([...read('project-case-3d.js').matchAll(/^\s+(\w+): '(assets\/[^']+\.json)',?/gm)].map(([, key, file]) => [key, file])) };

// A part's middle and its largest measure, in the package's units, from its packed points (16-bit numbers between two ends); without them it counts as large.
const boxOf = (node) => { const { offset, scale } = node.geometry?.position?.decode || {}; return offset && scale ? { size: Math.hypot(...scale.map((v) => v * 65535)), middle: offset.map((v, k) => v + scale[k] * 32767.5) } : { size: Infinity, middle: [0, 0, 0] }; };
const turned = ([x, y, z], [a, b, c, w]) => { const u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), n = 2 * (a * y - b * x); return [x + w * u + b * n - c * v, y + w * v + c * u - a * n, z + w * n + a * v - b * u]; };
// The view at a moment, in the package's units, between the beat's timed views beside it: how high the picture is, what it looks at and from where.
// A tour that frames parts by name gives no point to look at: there every part counts as in the picture.
function viewAt(beat, local, whole) {
  const keys = beat.camera.path?.length ? beat.camera.path : [{ t: 0 }], i = Math.max(0, keys.findLastIndex((key) => key.t <= local + 1e-6)), read = (key) => ({ ...beat.camera, ...key }), a = read(keys[i]), b = read(keys[Math.min(i + 1, keys.length - 1)]), u = b.t > a.t ? smoothstep((local - a.t) / (b.t - a.t)) : 0;
  const high = ({ span }) => (Array.isArray(span) ? span[1] : whole), blend = (p, q) => p.map((v, k) => v + (q[k] - v) * u), point = (v) => Array.isArray(v) && v.every(Number.isFinite);
  return { height: high(a) + (high(b) - high(a)) * u, ...(point(a.aim) && point(b.aim) && point(a.dir) && point(b.dir) ? { aim: blend(a.aim, b.aim), dir: blend(a.dir, b.dir) } : {}) };
}
// Could a part stand in the picture? (a wide stage, with the engine's own room above and below)
function inPicture({ height, aim, dir }, at, size) {
  if (!aim || !Number.isFinite(size)) return true;
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l), side = Math.hypot(d[0], d[1]) || 1, x = [-d[1] / side, d[0] / side, 0], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], from = at.map((v, k) => v - aim[k]), on = (axis) => Math.abs(from.reduce((sum, v, k) => sum + v * axis[k], 0));
  return on(x) - size / 2 < 1.1 * height && on(y) - size / 2 < 0.5 * height * 1.25;
}
const near = (spec, name, group) => (spec.parts ? spec.parts.includes(name) : !spec.except.includes(name) && !spec.except.includes(group));

export async function swapsOf(key) {
  const { TOUR: written } = await import(`../../${TOUR_MODULES[key].slice(2)}`), tour = CLOCKS[written.id] && !written.clock ? { ...written, clock: CLOCKS[written.id] } : written;
  const timeline = buildTimeline(tour), manifest = JSON.parse(read(MODELS[key])), rig = tour.rig, state = rig.prepare(manifest), size = manifest.bounds?.initial?.size || [1, 1, 1], whole = Math.hypot(...size) * 0.7;
  const parts = [...manifest.nodes.map((node) => ({ name: node.name, group: node.group, position: node.transform?.position || [0, 0, 0], quaternion: node.transform?.quaternion || [0, 0, 0, 1], shown: node.visible !== false, ...boxOf(node) })),
    ...(rig.procedural || []).map((spec) => ({ name: spec.name, group: spec.group, spec, position: [0, 0, 0], quaternion: [0, 0, 0, 1], shown: true, size: Infinity, middle: [0, 0, 0] })).filter(({ spec }) => !spec.instances)];
  const names = Object.keys(timeline.channels), found = [], open = new Map(); let was = null;
  for (let t = 0, last = false; !last; t = clockStep(timeline, t, 1 / FPS)) {
    if (t >= timeline.duration) { t = timeline.duration; last = true; }
    const beat = timeline.beats[beatIndexAt(timeline, t)], local = t - beat.start, view = viewAt(beat, local, whole), { height } = view, channels = Object.fromEntries(names.map((name) => [name, channelAt(timeline, t, name)]));
    const pose = rig.pose(state, { wheel: wheelAt(timeline, t), channels, t, beat }), ramp = ([a, b]) => smoothstep((local - a) / (b - a)), now = new Map();
    for (const part of parts) {
      const at = rig.transform(state, pose, part) || part; let there = at.visible === false || (at.visible === undefined && !part.shown) ? 0 : at.opacity ?? 1;
      if (at.scale && Math.max(...[at.scale].flat()) < 0.02) there = 0;
      if (there) for (const spec of beat.clear || []) { if (!spec.parts && !spec.except || !near(spec, part.name, part.group)) continue; let left = spec.out ? 1 - ramp(spec.out) : 0; if (spec.floor) left = Math.max(left, spec.floor); if (spec.in) left = Math.max(left, ramp(spec.in)); there = Math.min(there, left); }
      const middle = part.middle.some(Boolean) ? turned(part.middle, at.quaternion || part.quaternion) : part.middle; now.set(part, { there, at: (at.position || part.position).map((v, k) => v + middle[k]) });
      const before = was?.get(part); if (!before || part.size < SMALL * height) continue;
      const faded = Math.abs(there - before.there), way = there > 0.05 && before.there > 0.05 ? Math.hypot(...now.get(part).at.map((v, k) => v - before.at[k])) / height : 0;
      if (faded <= MOST_FADE && way <= MOST_WAY || ![now.get(part), before].some((own) => own.there > 0.05 && inPicture(view, own.at, part.size))) continue;
      const kind = way > MOST_WAY ? 'jumps' : there > before.there ? 'appears' : 'goes', id = `${beat.id}|${kind}`; // (pictures that follow each other are one finding)
      let own = open.get(id); if (!own || t - own.last > 0.09) { open.set(id, own = { step: beat.id, second: +local.toFixed(2), kind, parts: [], most: 0, last: t }); found.push(own); }
      own.last = t; if (!own.parts.includes(part.name)) own.parts.push(part.name); own.most = Math.max(own.most, way > MOST_WAY ? way : faded);
    }
    was = now;
  }
  return found;
}
export const notKept = (key, found) => found.map((own) => ({ ...own, parts: own.parts.filter((name) => !(KEPT[key] || []).some(({ step, parts }) => step === own.step && parts.test(name))) })).filter(({ parts }) => parts.length);
const say = ({ step, second, kind, parts, most }) => `${step} +${second.toFixed(2)} s: ${parts.length} part${parts.length > 1 ? 's' : ''} ${kind} by ${most.toFixed(2)} (${[...new Set(parts)].slice(0, 6).join(', ')}${parts.length > 6 ? ', ...' : ''})`;

for (const key of Object.keys(TOUR_MODULES)) {
  if (only && !only.includes(key)) continue;
  const held = only || HELD.includes(key);
  test(`${key}: no part comes, goes or jumps within one picture${held ? '' : ' (report only)'}`, async (t) => {
    let left; try { left = notKept(key, await swapsOf(key)); } catch (error) { if (held) throw error; t.diagnostic(`${key}: could not be played in Node: ${error.message}`); return; }
    if (held) assert.deepEqual(left.map(say), []);
    else { t.diagnostic(`${key}: ${left.length} moment${left.length === 1 ? '' : 's'}, ${left.reduce((n, own) => n + own.parts.length, 0)} parts`); if (all) for (const own of left) t.diagnostic(`  ${say(own)}`); }
  });
}
test('telecaster: the section and the coats cross the body\'s face, they do not take it whole', async () => {
  const { TOUR } = await import('../../project-model-tour-telecaster-20270119.js'), { FAR, parted } = await import('../../project-model-tour-tele-rig-20270119.js'), { SPRAY, TOP } = await import('../../telecaster-frame-20261229.js');
  const timeline = buildTimeline({ ...TOUR, clock: CLOCKS[TOUR.id] }), points = Array.from({ length: 20 * 12 }, (unused, i) => [-150 + 400 * (i % 20) / 19, -150 + 300 * Math.floor(i / 20) / 11, TOP - 0.01]);
  const stroke = ([x, y]) => { const k = Math.min(SPRAY.strokes - 1, Math.max(0, Math.round((x - SPRAY.from) / (SPRAY.to - SPRAY.from) * (SPRAY.strokes - 1)))); return k + SPRAY.cross * (0.5 + (k % 2 ? -1 : 1) * y / (2 * SPRAY.half)); }; // when the can is over a point, in strokes
  let was = null, most = { section: 0, brown: 0, primer: 0, white: 0 };
  for (let t = 0; t < timeline.duration; t = clockStep(timeline, t, 1 / FPS)) {
    const c = { cutZ: channelAt(timeline, t, 'cutZ'), peel: channelAt(timeline, t, 'peel') }, [a, b, d, far] = parted(c), step = timeline.beats[beatIndexAt(timeline, t)].id, now = { step, section: points.map((p) => p[0] * a + p[1] * b + p[2] * d > far) };
    for (const name of ['brown', 'primer', 'white']) { const done = channelAt(timeline, t, name); now[name] = points.map((p) => done >= FAR || done > stroke(p)); }
    if (was) for (const name of Object.keys(most)) { if (name !== 'section' && step !== 'finish') continue; most[name] = Math.max(most[name], now[name].filter((v, i) => v !== was[name][i]).length / points.length); }
    was = now;
  }
  for (const [name, share] of Object.entries(most)) assert.ok(share > 0 && share < MOST_FACE, `${name}: ${(100 * share).toFixed(0)} % of the face in one picture`);
});
