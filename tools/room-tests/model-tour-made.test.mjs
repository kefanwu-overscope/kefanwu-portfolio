// The steering tour's second chapter, "Fabrication" (2026-12-15; named "How it was made" until navigator-20261215): the lower shaft turned and milled, the
// upper bearing cage turned, the splined inserts and the rack mount TIG-welded. Run in Node without a browser:
// the chapter's words are the page's own supplement, its channels are zero outside it (so the Design chapter's
// poses are the 2026-12-05 ones), a seek gives the same picture in any order, the beads are laid along their
// seams and never move once laid, the turned bars end as the published meshes, and nothing on stage glows.
// The interference check is tools/model-tour/clearance-motion.cjs --made; the Chrome side is
// tools/hero-tests/model-tour.test.cjs. (tools/room-tests/model-tour.test.mjs keeps the Design chapter.)
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { buildTimeline, channelAt, wheelAt, beatIndexAt, stageStrings } from '../../project-model-tour-20261218.js';
import {
  STEERING_TOUR, STEERING_RIG, MADE_TEXT, MADE_PROCEDURAL, MADE_PARTS, MADE_FRAMES, INSERT_SEAMS, MOUNT_SEAMS, insertCrown,
} from '../../project-model-tour-steering-20261218.js';
import { readBufferView } from '../../studio-motion-runtime.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const timeline = buildTimeline(STEERING_TOUR);
const chapter = timeline.chapters[1], FROM = timeline.beats[chapter.first].start;
const MADE = timeline.beats.slice(chapter.first);
// The making channels (2026-12-15: the rig's sixth, 'fatigue', shows the Design chapter's fatigue beat's screws only in
// that beat: tools/room-tests/model-tour-fatigue.test.mjs).
const CHANNELS = STEERING_RIG.channels.filter((name) => name !== 'fatigue');
const MM = 0.006125;
const channelsAt = (t) => Object.fromEntries(CHANNELS.map((name) => [name, channelAt(timeline, t, name)]));
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
const state = STEERING_RIG.prepare(manifest);

// The page's own data, as the browser reads it.
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(await read(name), data, { filename: name });

// Everything the chapter draws at a time: every generated part's place, and the changing meshes' vertices.
function picture(t) {
  const pose = STEERING_RIG.pose(state, { wheel: wheelAt(timeline, t), channels: channelsAt(t) });
  const places = MADE_PROCEDURAL.map((spec) => STEERING_RIG.transform(state, pose, { spec, group: spec.group || null, name: spec.name }));
  const meshes = MADE_PROCEDURAL.filter((spec) => spec.positions).map((spec) => Array.from(spec.positions(pose, new Float32Array(spec.vertices * 3))).filter((unused, i) => i % 97 === 0));
  return { channels: pose.channels, key: pose.key, places, meshes };
}

test('Five making beats, each a line of the page\'s Fabrication supplement, in the order the parts were made', () => {
  assert.deepEqual([chapter.label, chapter.first, chapter.last, chapter.count], ['Fabrication', 8, 12, 5]);
  assert.deepEqual(MADE.map((beat) => [beat.id, beat.eyebrow]), [['made-lathe-shaft', 'Lathe'], ['made-mill-shaft', 'Mill'], ['made-lathe-cage', 'Lathe'], ['made-weld-inserts', 'TIG'], ['made-weld-mount', 'TIG']]);
  assert.deepEqual(MADE.map((beat) => +beat.duration.toFixed(9)), [12.6, 11, 11.4, 10.2, 10]);
  const section = data.window.caseStudySupplements.steering.sections[4];
  assert.equal(section.id, 'steering-fabrication-sequence');
  assert.equal(section.title, 'Fabrication', 'the page section and the chapter share one name (navigator-20261215; was How it was made)');
  // (the page's objects come from another realm: compared as JSON)
  assert.equal(JSON.stringify(section.items.map(({ label, value }) => ({ label, value }))), JSON.stringify(MADE_TEXT));
  MADE.forEach((beat, k) => {
    assert.deepEqual(beat.title, { text: MADE_TEXT[k].label, source: `caseStudySupplements.steering.sections[4].items[${k}].label` });
    assert.deepEqual(beat.line, { text: MADE_TEXT[k].value, source: `caseStudySupplements.steering.sections[4].items[${k}].value` });
  });
  // The words: no material, no "I" or "every", no side, English only.
  const strings = stageStrings(STEERING_TOUR).filter((item) => item.beat.startsWith('made-')).map((item) => item.text);
  assert.equal(strings.length, 10);
  for (const words of [...strings, ...section.items.flatMap((item) => [item.label, item.value]), section.title]) {
    assert(!/material|steel|aluminium|aluminum|A36|4130|1018|6061|chromoly|yield/i.test(words), `${words}: no material`);
    assert(!/\bI\b|\bevery\b|\bmy\b/i.test(words), `${words}: no "I", "my" or "every"`);
    assert(!/\b(left|right)\b/i.test(words), words);
    assert(!/[一-鿿]/.test(words), 'English only');
  }
  // The supplement's numbers are the geometry's (22 and 19.05 mm turned, 3 in rod, 1.625 in seats), except the cross
  // holes: the text states the real part's as-built 4.05 mm (the owner, 2026-12-15), while the drawn mesh keeps the
  // CAD's 5.05 mm holes (the mill beat's drill and plugs follow the CAD). The text must not state the CAD's 5.05 mm.
  assert.match(MADE_TEXT[0].value, /22 mm and 19\.05 mm/); assert.match(MADE_TEXT[2].value, /3 in rod.*1\.625 in/);
  assert.match(MADE_TEXT[1].value, /two 4\.05 mm cross holes/); assert.doesNotMatch(MADE_TEXT[1].value, /5\.05/);
});

test('The making channels are zero in the Design chapter and at the end; the chapter\'s parts are shown only in it', () => {
  for (let t = 0; t < FROM; t += 0.01) assert.deepEqual(channelsAt(t), Object.fromEntries(CHANNELS.map((name) => [name, 0])), `at ${t}`);
  for (const t of [0, FROM - 1e-6, timeline.duration, timeline.duration + 1]) {
    const shown = picture(t).places.filter((place) => place.visible && place.opacity > 0);
    assert.equal(shown.length, 0, `nothing generated is shown at ${t}`);
    assert.equal(STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t) }).key, '', `the rest pose at ${t}`);
  }
  // Each beat's channel ends where it began (the next beat starts from rest), and every part a beat shows has left by its end.
  for (const beat of MADE) {
    const spec = STEERING_TOUR.beats[beat.index];
    for (const [name, keys] of Object.entries(spec.channels)) {
      const last = keys.at(-1), next = STEERING_TOUR.beats[beat.index + 1]?.channels?.[name];
      // (the insert beads stay into the mount beat, which fades them: weld 3 to 4, then back to 0)
      if (next) assert.equal(next[0][1], last[1], `${beat.id}: ${name} carries on into the next beat`);
      else assert.equal(last[1], 0, `${beat.id}: ${name} ends at rest`);
      assert(last[0] <= beat.duration + 1e-9, `${beat.id}: ${name} within the beat`);
    }
    const before = picture(beat.end - 0.05).places.filter((place) => place.visible && place.opacity > 0.02).length;
    assert(before <= 2, `${beat.id}: at most the beads and the arc are left 0.05 s before its end (${before})`);
  }
  // The groups: every generated part is a stock, a tool, a bead, a machine's standing part, the chips, the mill's
  // holding (V-blocks, clamps, screws) or the weld's glow, pool, rod, tint and light (machining-20261216), and has a quiet,
  // non-emissive material: a grey or a warm near-white; the arc, its glow and light, the pool and the rod are warm (never blue).
  const names = MADE_PROCEDURAL.map((spec) => spec.name);
  assert.deepEqual([...MADE_PARTS.stock, ...MADE_PARTS.tools, ...MADE_PARTS.beads, ...MADE_PARTS.machines, ...MADE_PARTS.chips, ...MADE_PARTS.holding, ...MADE_PARTS.weld].sort(), [...names].sort());
  for (const spec of MADE_PROCEDURAL) {
    const material = spec.material;
    assert(!('emissive' in material) && !('emissiveIntensity' in material), `${spec.name}: no glow`);
    if (material.color) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(material.color.slice(i, i + 2), 16));
      assert(b <= Math.max(r, g) + 12, `${spec.name}: no blue (${material.color})`);
      if ([...MADE_PARTS.weld, 'made-arc'].includes(spec.name)) assert(r >= g && g >= b, `${spec.name}: warm (${material.color})`);
      else assert(Math.max(r, g, b) - Math.min(r, g, b) <= 24, `${spec.name}: a grey or a warm near-white (${material.color})`);
    }
  }
});

test('A seek is exact and reversible over the chapter: forward, reverse and random orders give the same picture', () => {
  const times = Array.from({ length: 360 }, (_, i) => FROM + (i / 359) * (timeline.duration - FROM));
  const forward = times.map(picture);
  const reverse = [...times].reverse().map(picture).reverse();
  assert.deepEqual(reverse, forward);
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 200; k++) { const i = Math.floor(random() * times.length); assert.deepEqual(picture(times[i]), forward[i]); }
});

test('The beads are laid progressively along their real seams, and a laid stretch never moves', () => {
  // Two insert seams, both ends of the shaft between the U-joints (the welds the published photo shows); never the lower
  // shaft's or the upper shaft's (no as-built record shows those joints welded).
  assert.deepEqual(INSERT_SEAMS.map((seam) => [seam.frame === MADE_FRAMES.middle ? 'middle' : seam.frame === MADE_FRAMES.shaft ? 'lower' : 'other', seam.s]),
    [['middle', 25.72], ['middle', -25.72]]);
  assert.equal(MOUNT_SEAMS.length, 2);
  // The rule of the module: seam k is laid over channel 1 + k + 0.15 to 1 + k + 0.9; its 160 stations are fixed along
  // the seam, those past the front waiting at it, so a station once passed keeps its place.
  const STEPS = 160, amountOf = (v, k) => Math.max(0, Math.min(1, (Math.max(0, Math.min(1, v - 1 - k)) - 0.15) / 0.75));
  for (const [name, channel, seams] of [['made-insert-beads', 'weld', INSERT_SEAMS.length], ['made-mount-beads', 'mount', MOUNT_SEAMS.length]]) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === name);
    const at = (v) => spec.positions({ channels: { [channel]: v } }, new Float32Array(spec.vertices * 3));
    const per = spec.vertices / seams, K = (per - 2) / (STEPS + 2);
    assert(Number.isInteger(K), `${name}: ${K} points a section`);
    const vs = Array.from({ length: 101 }, (_, i) => 1 + (seams * i) / 100), all = vs.map(at);
    let compared = 0;
    for (let a = 0; a < vs.length; a++) for (const b of [a + 1, a + 7, vs.length - 1]) {
      if (b >= vs.length || b <= a) continue;
      for (let k = 0; k < seams; k++) {
        const passed = Math.floor(amountOf(vs[a], k) * (STEPS - 1));
        for (let i = 0; i < passed; i++) for (let j = 0; j < 3 * K; j++) {
          const o = 3 * (k * per + i * K) + j;
          assert.equal(all[b][o], all[a][o], `${name}: seam ${k} station ${i} moved between ${vs[a].toFixed(2)} and ${vs[b].toFixed(2)}`);
          compared++;
        }
      }
    }
    assert(compared > 1e5, `${name}: ${compared} values compared`);
    // Seam by seam: the next is not begun while one is laid; each is whole at the end of its unit.
    for (let k = 0; k < seams; k++) { assert.equal(amountOf(1 + k + 0.5, k + 1), 0); assert.equal(amountOf(2 + k, k), 1); }
    assert(at(1 + seams).every(Number.isFinite));
  }
  // The insert beads sit at the joint: their crown 8.89 mm from the axis, 1.37 mm out of the end face.
  const crown = insertCrown(0, 0), f = MADE_FRAMES.middle, d = crown.map((v, c) => v - f.o[c]), s = d.reduce((sum, v, c) => sum + v * f.u[c], 0) / MM;
  assert(Math.abs(s - (25.72 + 1.37)) < 1e-6);
});

test('The torch: its arc point is in the bead\'s section, its tungsten above the crown, at every insert and mount seam', () => {
  const torch = MADE_PROCEDURAL.find((spec) => spec.name === 'made-torch'), arc = MADE_PROCEDURAL.find((spec) => spec.name === 'made-arc');
  for (let k = 0; k < INSERT_SEAMS.length; k++) for (const x of [0.3, 0.5, 0.7]) {
    const seam = INSERT_SEAMS[k], v = 1 + k + 0.15 + 0.75 * x, channels = { weld: v };
    const radial = (point) => { const d = point.map((value, c) => value - seam.frame.o[c]); const s = d.reduce((sum, value, c) => sum + value * seam.frame.u[c], 0); return [s / MM, Math.hypot(...d.map((value, c) => value - seam.frame.u[c] * s)) / MM]; };
    const [, arcR] = radial(arc.place(channels).position), [tipS, tipR] = radial(torch.place(channels).position);
    assert(arc.place(channels).visible && arcR > 7.71 && arcR < 9.3, `seam ${k}: the arc in the bead (r ${arcR.toFixed(2)} mm)`);
    assert(tipR > 9.6 && Math.abs(tipS - seam.s) < 4, `seam ${k}: the tungsten above the crown (r ${tipR.toFixed(2)} mm)`);
  }
});

test('The turned bars end as the published parts: the shaft but for the mill\'s holes, the cage whole', async () => {
  const raw = zlib.gunzipSync(await readFile(new URL(`../../assets/studio-motion/steering/${manifest.buffers.geometry.url}`, import.meta.url)));
  const geometry = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const radial = (f, p) => { const d = p.map((x, k) => x - f.o[k]); const s = d.reduce((sum, x, k) => sum + x * f.u[k], 0); return [s / MM, Math.hypot(...d.map((x, k) => x - f.u[k] * s)) / MM]; };
  const segment = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], ap = [p[0] - a[0], p[1] - a[1]], l = ab[0] ** 2 + ab[1] ** 2, u = l ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / l)) : 0; return Math.hypot(ap[0] - u * ab[0], ap[1] - u * ab[1]); };
  for (const [part, stock, frame, channel, end] of [['mat_steel_part_11', 'made-shaft-stock', 'shaft', 'lathe', 9.5], ['mat_steel_part_15', 'made-cage-stock', 'cage', 'cage', 9.5]]) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === stock), f = MADE_FRAMES[frame];
    const out = spec.positions({ channels: { [channel]: end } }, new Float32Array(spec.vertices * 3)), RING = 72, profile = [];
    for (let o = 0; o + 6 * RING <= out.length; o += 6 * RING) profile.push([radial(f, [...out.slice(o, o + 3)]), radial(f, [...out.slice(o + 3 * RING, o + 3 * RING + 3)])]);
    const node = manifest.nodes.find((item) => item.name === part), positions = readBufferView(geometry, node.geometry.position);
    let worst = 0, milled = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const p = radial(f, [positions[i], positions[i + 1], positions[i + 2]]);
      const distance = Math.min(...profile.map(([a, b]) => segment(p, a, b)));
      // the cross holes' rims on the flats (the mill's work, next beat): s 9.5 to 21.5 mm, inside 10.35 mm
      if (part === 'mat_steel_part_11' && p[0] > 9.5 && p[0] < 21.5 && p[1] < 10.35) { milled++; continue; }
      worst = Math.max(worst, distance);
    }
    assert(worst < 0.002, `${part}: every vertex within 0.002 mm of the turned bar (${worst.toFixed(4)} mm)`);
    if (part === 'mat_steel_part_11') assert(milled > 100 && milled < 1000, `${part}: the holes left to the mill (${milled} vertices)`);
  }
});

test('Each making beat\'s camera lands before its caption; the chapter returns to the cover framing at its end', () => {
  for (const beat of MADE) {
    const [a] = beat.caption;
    assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < beat.caption[1] - 0.3, `${beat.id}: its hold shows the caption whole`);
    assert.equal(beatIndexAt(timeline, beat.holdTime), beat.index);
  }
  assert.equal(timeline.segments.at(-1).to, 0);
  near(timeline.segments.at(-1).t0, MADE.at(-1).start + 8.1); near(timeline.segments.at(-1).t1, MADE.at(-1).start + 9.8);
  near(chapter.end, timeline.duration);
});
function near(a, b, tolerance = 1e-9) { assert(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`); }
