// The steering tour's fatigue beat (2026-12-15; the Design chapter, after the von Mises stress), in Node: its words
// are the page's "Fatigue estimate" section (case-study-supplements.js, steering sections[5]) verbatim; its numbers
// are FATIGUE_RESULT's, the field asset's header's and its public provenance's; its two cross screws (drawn: not in the
// CAD) sit on the field's fitted axes in the shaft's cross holes and touch the published shaft only where they seat;
// the screws appear in this beat and the screws beat before it (steering-goals-20261227), their field in this one only, the legend only with the field; the parts cleared for the FEA
// beats stay off the stage into it and every part is back before it ends; no leader (a line to one screw would rank
// them). The owner's words (2026-12-15): 100 N·m for the fatigue analysis; the class 12.9 screws, through the shaft with
// a nylon lock nut on the far side, from fastener fatigue data; "predicted infinite life" may be written for the shaft;
// about 5 endurance events. The Chrome side is in tools/hero-tests/model-tour.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, beatIndexAt, captionAt, channelAt, fieldAt, overlayDraw, stageStrings, explodeAt, explodeOffset } from '../../project-model-tour-20261221.js';
import {
  STEERING_TOUR, STEERING_RIG, FEA_RESULT, FEA_ANCHORS, HOUSINGS,
  FATIGUE_RESULT, FATIGUE_FIELD_URL, FATIGUE_SCREWS, FATIGUE_PROCEDURAL, FATIGUE_VIEW, MADE_PROCEDURAL,
} from '../../project-model-tour-steering-20261221.js';
import { readBufferView } from '../../studio-motion-runtime.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const readBytes = (name) => readFile(new URL(`../../${name}`, import.meta.url));
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(await read(name), data, { filename: name });
const section = data.window.caseStudySupplements.steering.sections[5];
const timeline = buildTimeline(STEERING_TOUR);
const beat = timeline.beats.find((item) => item.id === 'fatigue');
const MM = 0.006125;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((value, c) => value - b[c]);
const length = (a) => Math.hypot(...a);
const words = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

test('The page section: five items, the beat quotes them verbatim; no material, no failure order, no pass or fail', () => {
  assert.equal(section.id, 'steering-fatigue-estimate');
  assert.equal(section.title, 'Fatigue estimate');
  assert.deepEqual(Array.from(section.items, (item) => item.value), [
    '±100 N·m, fully reversed once per corner: 279 cycles per 22 km endurance event on the Michigan 2024 course (1,260 m lap, 16 corners).',
    'About 5 endurance events for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section.',
    'Screws: on the order of 10³ cycles. Plain shaft section: 127.6 MPa alternating (von Mises).',
    'Each passes through the shaft, with a nylon lock nut on the far side.',
    'An estimate, not a test. It assumes the screws bear snugly in their holes; the tightening torque is not known and was assumed; the 100 N·m case is twice the 50 N·m design load.',
  ]);
  const page = section.items.map((item) => item.value).join(' ');
  assert.doesNotMatch(page, /A36|4130|steel|alloy|yield|tempered|annealed|material/i, 'no material');
  // (the screws "pass through" the shaft: that is the joint, not a verdict)
  assert.doesNotMatch(page, /\b(first|weakest|passe[sd] (the|its|a)|pass(ed)? or|fail(s|ed|ure)?|safe|validated|verified|measured)\b/i, 'no failure order, no pass or fail, nothing measured');
  assert.doesNotMatch(page, /factor of safety/i, 'the published factor of safety 2.1 is not restated');
  assert.match(page, /50 N·m design load/, 'the 100 N·m case is set against the page\'s 50 N·m design load');
  // The tour's words (title, narrow title, line, narrow line, evidence) are the section's own.
  const strings = stageStrings(STEERING_TOUR).filter((item) => item.beat === 'fatigue');
  const byField = Object.fromEntries(strings.map((item) => [item.field, item]));
  assert.deepEqual(Object.keys(byField).sort(), ['evidence', 'line', 'overlay:legend', 'overlay:legend:tick', 'phoneLine', 'phoneTitle', 'title']);
  for (const item of strings.filter((entry) => !entry.field.startsWith('overlay'))) {
    const match = /^caseStudySupplements\.steering\.sections\[5\]\.items\[(\d)\]\.value$/.exec(item.source);
    assert(match, `${item.field}: ${item.source}`);
    // (the steering tour's rule: folded for case, white space and a closing full stop; "Estimate" is item 4's "estimate")
    const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
    assert(fold(section.items[+match[1]].value).includes(fold(item.text)), `${item.field}: "${item.text}" is in item ${match[1]}`);
  }
  assert.equal(byField.title.text, '±100 N·m, fully reversed once per corner');
  assert.equal(byField.phoneTitle.text, '±100 N·m, fully reversed');
  assert.equal(byField.line.text, section.items[1].value);
  assert.equal(byField.phoneLine.text, 'About 5 endurance events for the two M4 class 12.9 cross screws');
  assert.equal(byField.evidence.text, 'Estimate');
  assert.equal(beat.eyebrow, 'Fatigue');
});

test('The numbers: FATIGUE_RESULT, the field asset and its provenance agree, and the page section states them', async () => {
  assert.equal(FATIGUE_RESULT.torqueNm, 100);
  assert.equal(FATIGUE_RESULT.cyclesPerEndurance, 17 * FATIGUE_RESULT.corners + 7, '17 full laps of the 1,260 m lap and 7 corners in 22 km');
  assert.equal(Math.floor(FATIGUE_RESULT.enduranceKm * 1000 / FATIGUE_RESULT.lapM), 17);
  const page = section.items.map((item) => item.value).join(' ');
  for (const text of [`±${FATIGUE_RESULT.torqueNm} N·m`, `${FATIGUE_RESULT.cyclesPerEndurance} cycles`, `${FATIGUE_RESULT.enduranceKm} km`, '1,260 m lap', `${FATIGUE_RESULT.corners} corners`,
    `About ${FATIGUE_RESULT.enduranceEvents} endurance events`, `${FATIGUE_RESULT.screwSize} class ${FATIGUE_RESULT.screwClass}`, `${FATIGUE_RESULT.shaftAlternatingMPa} MPa alternating`]) assert(page.includes(text), text);
  const bytes = await readBytes(FATIGUE_FIELD_URL), provenance = JSON.parse(await read('assets/model-tour/steering-fatigue-20261215/provenance.json'));
  assert.equal(provenance.asset.sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(provenance.asset.bytes, bytes.length);
  const buffer = gunzipSync(bytes);
  assert.equal(buffer.subarray(0, 4).toString(), 'FEA1');
  const headerLength = buffer.readUInt32LE(4), header = JSON.parse(buffer.subarray(8, 8 + headerLength).toString());
  assert.equal(header.vertexCount, provenance.asset.vertices); assert.equal(header.triangleCount, provenance.asset.triangles);
  assert.deepEqual(header.fields.map((field) => field.name), ['vonMises']);
  const [field] = header.fields;
  assert.deepEqual([field.units, field.legendMinMPa, field.legendMaxMPa, field.surfaceMaxMPa, field.torqueNm], ['MPa', 0, FATIGUE_RESULT.legendMaxMPa, FATIGUE_RESULT.surfaceMaxMPa, FATIGUE_RESULT.torqueNm]);
  assert.deepEqual([provenance.field.vonMises.legendMaxMPa, provenance.field.vonMises.surfaceMaxMPa], [FATIGUE_RESULT.legendMaxMPa, FATIGUE_RESULT.surfaceMaxMPa]);
  assert(FATIGUE_RESULT.surfaceMaxMPa > FATIGUE_RESULT.legendMaxMPa, 'the legend is clipped below the surface maximum, so its end reads 1,100+');
  assert.equal(provenance.life.shaft.alternatingMPa, FATIGUE_RESULT.shaftAlternatingMPa);
  // √3·16T/(πd³) on the plain Ø19.05 mm section at 100 N·m.
  assert(Math.abs(Math.sqrt(3) * 16 * 100e3 / (Math.PI * 19.05 ** 3) - FATIGUE_RESULT.shaftAlternatingMPa) < 0.05);
  for (const [k, screw] of FATIGUE_SCREWS.entries()) {
    const anchor = header.anchors.screws[k];
    assert.deepEqual([anchor.centre, anchor.axis, anchor.radiusMm, anchor.fromMm, anchor.toMm], [screw.centre, screw.axis, screw.radiusMm, screw.fromMm, screw.toMm]);
  }
  // The body: positions, int8 normals (padded to 4), the stress fraction (0 to 1, clipped), uint16 indices.
  let offset = 8 + headerLength; offset += (4 - offset % 4) % 4;
  const n = header.vertexCount;
  const after = (bytesUsed) => { offset += bytesUsed; offset += (4 - offset % 4) % 4; };
  after(n * 6); after(n * 3);
  const values = new Uint16Array(buffer.buffer.slice(buffer.byteOffset + offset, buffer.byteOffset + offset + n * 2)); after(n * 2);
  const index = new Uint16Array(buffer.buffer.slice(buffer.byteOffset + offset, buffer.byteOffset + offset + header.triangleCount * 6));
  assert.equal(offset + header.triangleCount * 6, buffer.length, 'the layout of the shaft field asset, with one field');
  assert(Math.max(...values) === 65535, 'the clipped top is drawn at the top colour');
  assert(index.every((value) => value < n));
});

test('The provenance is public-safe: derived numbers and assumptions, no material, no local path, name or private link; the asset is immutable', async () => {
  const text = await read('assets/model-tour/steering-fatigue-20261215/provenance.json');
  assert.doesNotMatch(text, /A36|4130|steel|yield/i, 'no material');
  assert.doesNotMatch(text, /[A-Z]:[\\/]|\\\\|Users|Desktop|releases\/|\.codex|https?:|drive\.google|docs\.google|@|Kefan|Wu\b/, 'no local path, name or link');
  assert.doesNotMatch(text, /fails? first|weakest|validated|verified/i, 'no failure order, nothing validated');
  const provenance = JSON.parse(text);
  assert.equal(provenance.screws.inCad, false, 'the screws are drawn, not modelled in the CAD');
  assert.equal(provenance.shownOnPage.notClaimed, 'no test, no measured load, no failure order, no pass or fail');
  assert.match(provenance.shownOnPage.legend, /^Von Mises stress \(MPa\), 0 to 1,100\+/);
  const vercel = JSON.parse(await read('vercel.json'));
  const rule = vercel.headers.find((entry) => entry.source === '/assets/model-tour/steering-fatigue-20261215/:path*');
  assert(rule, 'an immutable rule for the new asset directory');
  assert.deepEqual(rule.headers, [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
  assert.equal(FATIGUE_FIELD_URL, 'assets/model-tour/steering-fatigue-20261215/cross-screws-field.bin.gz');
  assert.equal(STEERING_TOUR.screwField.url, FATIGUE_FIELD_URL);
  assert.deepEqual(STEERING_TOUR.screwField.fields, ['vonMises']);
  assert.equal(STEERING_TOUR.screwField.part, FEA_RESULT.part, 'drawn in the shaft\'s frame');
});

test('The screws sit in the shaft\'s two cross holes, square to the shaft, and touch the published shaft only where they seat', async () => {
  const shaftAxis = FEA_ANCHORS.axisDirection;
  const holes = [FEA_ANCHORS.holeA, FEA_ANCHORS.holeB];
  for (const [k, screw] of FATIGUE_SCREWS.entries()) {
    assert(length(sub(screw.centre, holes[k])) / MM < 0.1, `${screw.name}: centre within 0.1 mm of its cross hole's`);
    assert(Math.abs(length(screw.axis) - 1) < 1e-5);
    assert(Math.abs(dot(screw.axis, shaftAxis)) < Math.sin(Math.PI / 180), `${screw.name}: square to the shaft within 1 degree`);
  }
  assert(Math.abs(dot(FATIGUE_SCREWS[0].axis, FATIGUE_SCREWS[1].axis)) < Math.sin(2 * Math.PI / 180), 'the two screws at right angles to each other');
  // The published shaft (P11): no vertex inside a drawn shank (3.8 mm across); the head's underside (10.05 mm from
  // the centre) and the nut's face (10.0 mm) seat on the flats within 0.05 mm.
  const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
  const manifestName = `assets/studio-motion/${catalog.projects.steering.manifest}`, manifest = JSON.parse(await read(manifestName));
  const dir = manifestName.slice(0, manifestName.lastIndexOf('/') + 1);
  const raw = gunzipSync(await readBytes(`${dir}${manifest.buffers.geometry.url}`)), geometry = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const node = manifest.nodes.find((item) => item.name === FEA_RESULT.part), position = readBufferView(geometry, node.geometry.position);
  for (const screw of FATIGUE_SCREWS) {
    let low = 0, high = 0, wall = Infinity;
    for (let i = 0; i < position.length; i += 3) {
      const d = [position[i] - screw.centre[0], position[i + 1] - screw.centre[1], position[i + 2] - screw.centre[2]];
      const t = dot(d, screw.axis) / MM, r = length(sub(d, screw.axis.map((v) => v * t * MM))) / MM;
      if (r < 4.1) { low = Math.min(low, t); high = Math.max(high, t); }
      if (Math.abs(t) < 10 && r < 3) wall = Math.min(wall, r);
    }
    assert(wall > 1.9 + 0.3, `${screw.name}: the shank clears its hole's wall (${wall.toFixed(2)} mm from the axis)`);
    assert(low >= -10.05 - 0.05 && low <= -9.9, `${screw.name}: the head seats on its flat (${low.toFixed(3)} mm)`);
    assert(high <= 10.0 + 0.05 && high >= 9.9, `${screw.name}: the nut seats on its flat (${high.toFixed(3)} mm)`);
  }
});

test('The screws appear in the screws and fatigue beats only, their field in the fatigue beat; the legend only with the field; no leader', () => {
  const names = FATIGUE_PROCEDURAL.map((part) => part.name);
  // (wow-20261221: each screw and its nut a part of its own, so they come in from their own sides)
  assert.deepEqual([...names].sort(), ['fatigue-nut-lower', 'fatigue-nut-upper', 'fatigue-screw-lower', 'fatigue-screw-upper']);
  assert(STEERING_RIG.procedural.slice(-4).every((part, k) => part === FATIGUE_PROCEDURAL[k]));
  assert(names.every((name) => !MADE_PROCEDURAL.some((part) => part.name === name)));
  for (const part of FATIGUE_PROCEDURAL) {
    // The screws' own colours (before the field covers them): dark and light greys and white nylon, never blue.
    const geometry = part.build();
    for (let i = 0; i < geometry.color.length; i += 3) assert(geometry.color[i + 2] <= Math.max(geometry.color[i], geometry.color[i + 1]) * 1.25 + 0.01, `${part.name}: not blue`);
    assert.deepEqual(part.place({}), { visible: false });
  }
  assert.deepEqual(['stress', 'shear', 'fatigue'].map((id) => timeline.beats.findIndex((item) => item.id === id)), [beat.index - 2, beat.index - 1, beat.index], 'the von Mises stress, the sheared screws, their fatigue');
  const before = timeline.beats[beat.index - 1];
  assert.equal(channelAt(timeline, before.end - 1e-6, 'fatigue'), 1, 'seated as the screws beat ends'); assert.equal(channelAt(timeline, beat.start, 'fatigue'), 1, 'and as this one starts');
  assert.equal(beat.chapter, 0, 'in the Design chapter');
  assert.equal(beat.leader, null);
  for (let t = 0; t <= timeline.duration; t += 0.05) {
    const inside = t >= beat.start && t <= beat.end, value = channelAt(timeline, t, 'fatigue'), screwField = fieldAt(timeline, t, { key: 'screwField' });
    if (!inside) {
      if (t < before.start || t > beat.end) assert.equal(value, 0, `no screws at ${t.toFixed(2)} s`);
      assert.equal(screwField.index, -1, `no screw field at ${t.toFixed(2)} s`);
    }
    if (screwField.index >= 0) assert(value >= 1 - 1e-9, `the field only on whole screws (${t.toFixed(2)} s)`);
    const legend = beat.overlays.find((overlay) => overlay.kind === 'legend');
    if (overlayDraw(legend, t, beat) > 0) assert(screwField.index >= 0 && screwField.sweep > 0.5, `the legend with the field (${t.toFixed(2)} s)`);
    const caption = captionAt(timeline, t);
    if (caption.index === beat.index) assert.equal(caption.leader, 0);
  }
  // Holding: the screws whole and the field fully shown while the caption reads.
  for (let t = beat.screwField.sweep[1]; t <= beat.screwField.out[0]; t += 0.1) {
    assert.equal(channelAt(timeline, t, 'fatigue'), 1);
    const field = fieldAt(timeline, t, { key: 'screwField' });
    assert.deepEqual([field.sweep, field.mix], [1, 1]);
  }
  // A still (reduced motion) at the beat's hold shows the whole field.
  const still = fieldAt(timeline, beat.holdTime, { key: 'screwField', still: true });
  assert.deepEqual([still.sweep, still.mix], [1, 1]);
  assert(beat.holdTime > beat.screwField.sweep[0] && beat.holdTime < beat.screwField.out[0], 'the hold is inside the field');
  // The legend: its label and ends (FATIGUE_RESULT's), drawn after the sweep starts, gone before the field.
  const legend = beat.overlays.find((overlay) => overlay.kind === 'legend');
  assert.deepEqual([legend.label.text, ...legend.ticks.map((tick) => tick.text)], ['Von Mises stress (MPa)', '0', '1,100+']);
  assert(legend.draw[0] > beat.screwField.sweep[0] && legend.out[1] <= beat.screwField.out[0] + 0.1);
  assert.equal(beat.overlays.length, 1, 'no arrows, fixtures or leaders: the legend only');
});

test('Captions read: at least 4.3 s and 0.18 s a word, wide and narrow; the camera settles before the field sweeps', () => {
  const [a, b] = beat.caption, dwell = b - a;
  const wide = words(beat.title.text) + words(beat.line.text) + words(beat.evidence.text);
  const narrow = words(beat.phoneTitle.text) + words(beat.phoneLine.text) + words(beat.evidence.text);
  assert(dwell >= Math.max(4.3, 0.18 * wide) - 1e-9, `wide: ${dwell.toFixed(2)} s for ${wide} words`);
  assert(dwell >= Math.max(4.3, 0.18 * narrow) - 1e-9, `narrow: ${dwell.toFixed(2)} s for ${narrow} words`);
  // (reading-pace-20261227: the words come in as the view sets off, so that they can be read for the time they need)
  assert(a > 0 && beat.travel[1] <= a + 1.2, 'the camera settles soon after the caption comes in');
  assert(beat.screwField.sweep[0] >= beat.travel[1], 'the field sweeps after the camera has settled');
  assert.deepEqual(beat.camera.fit, [], 'framed on its own points: the screws end to end and the shaft round them');
  assert.equal(beat.camera.points, FATIGUE_VIEW.points);
  assert.equal(beat.camera.legendBand, 'bottom', 'on narrow stages the model sits above the legend band at the stage\'s foot (the shaft runs off the top)');
});

// The renderer's clearAt (project-model-tour-render-20261221.js), for the model parts: 1 shown, 0 gone.
const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
async function shownAt() {
  const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
  const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
  const state = STEERING_RIG.prepare(manifest);
  const groupOf = new Map(Object.entries(state.groups).flatMap(([group, names]) => names.map((name) => [name, group])));
  const parts = manifest.nodes.map((node) => ({ name: node.name, group: groupOf.get(node.name) || 'fixed_frame' }));
  return (t, still = false) => {
    const item = timeline.beats[beatIndexAt(timeline, t)], specs = item.clear || (item.field?.clear ? [item.field.clear] : null), shown = new Map(parts.map((part) => [part.name, 1]));
    if (!specs || t < item.start || t > item.end) return shown;
    const local = t - item.start, ramp = ([a, b]) => (still ? (local >= a ? 1 : 0) : ease((local - a) / (b - a)));
    const result = new Map();
    for (const spec of specs) {
      let value = spec.out ? 1 - ramp(spec.out) : 0;
      if (spec.floor) value = Math.max(value, spec.floor);
      if (spec.in) value = Math.max(value, ramp(spec.in));
      const names = spec.parts || parts.filter((part) => !spec.except.includes(part.name) && !spec.except.includes(part.group)).map((part) => part.name);
      for (const name of names) result.set(name, Math.min(result.get(name) ?? 1, value));
    }
    for (const [name, value] of result) shown.set(name, value);
    return shown;
  };
}

// wow-20261221: the other parts leave by sliding off the stage along the shaft (the `bare` explode group), and are hidden
// only once they are out there: tools/hero-tests/tour-fea.test.cjs sees them gone.
test('The stage: the FEA beats\' cleared parts stay off into it; all but the shaft leave, the shaft see-through; all back before it ends (off the stage, where they slide in from)', async () => {
  const shown = await shownAt();
  const stress = timeline.beats[beat.index - 2], shear = timeline.beats[beat.index - 1], build = timeline.beats[beat.index + 1];
  // (machining-20261216: the build beat that followed is gone; the final hardware beat follows)
  assert.equal(build.id, 'hardware');
  assert.equal(build.clear, undefined); assert.equal(build.field, null);
  const startShown = shown(beat.start + 1e-6), endShown = shown(shear.end - 1e-6);
  for (const name of [...endShown.keys()].filter((part) => part !== FEA_RESULT.part)) {
    assert.equal(endShown.get(name), 0, `${name} is off at the screws beat's end`);
    assert.equal(startShown.get(name), 0, `${name} is off as the fatigue beat starts`);
  }
  // Continuous: no part jumps between neighbouring instants, from the stress beat into the build beat.
  let previous = shown(stress.start);
  for (let t = stress.start; t <= build.start + 1; t += 0.01) {
    const now = shown(t);
    const away = (name) => Math.hypot(...(explodeOffset(explodeAt(timeline, t), name, null) || [0])) >= 400 * MM - 1e-9
      // (steering-goals-20261227: the pinion comes to the screws beat from 260 mm down the shaft's axis, below the picture)
      || name === 'mat_steel_part_20' && Math.abs(t - shear.start) <= 0.02;
    for (const [name, value] of now) assert(Math.abs(value - previous.get(name)) < 0.06 || away(name), `${name} jumps at ${t.toFixed(2)} s (${previous.get(name)} to ${value})`);
    previous = now;
  }
  // Held: only the shaft (see-through) and the screws; the housings too leave (the camera looks through them).
  const hold = shown(beat.holdTime);
  for (const [name, value] of hold) assert.equal(value, name === FEA_RESULT.part ? 0.3 : 0, `${name} at the hold`);
  for (const name of HOUSINGS) assert.equal(hold.get(name), 0);
  const end = shown(beat.end - 1e-6);
  assert(end.get(FEA_RESULT.part) > 0.999, 'the shaft is whole again before the beat ends');
  for (const [name, value] of shown(build.start + 1e-6)) assert(value > 0.999, `${name} is drawn again as the hardware beat starts`);
  // The screws are gone before any part but the shaft comes back (drawn, they would pass through the pinion's hollow
  // shank inside the shaft, part 20, whose holes are 3.175 mm; tools/model-tour/clearance-motion.cjs --fatigue).
  for (let t = beat.start; t <= beat.end; t += 0.01) {
    if (!(channelAt(timeline, t, 'fatigue') > 0)) continue;
    for (const [name, value] of shown(t)) if (name !== FEA_RESULT.part) assert.equal(value, 0, `${name} is off while the screws are shown (${(t - beat.start).toFixed(2)} s)`);
  }
  // The still (reduced motion) at the hold is the same picture.
  const still = shown(beat.holdTime, true);
  for (const [name, value] of hold) assert.equal(still.get(name), value);
  // The lines: nothing on the stage is under the veil.
  for (const spec of beat.lines) assert.deepEqual(spec.except.slice(0, 1), [FEA_RESULT.part]);
});

// steering-goals-20261227: in the screws beat the pinion is in the picture too, and the screws go through its shank.
test('The screws beat: a screw reaches the pinion\'s shank only while the pinion is home in the shaft', () => {
  const shear = timeline.beats.find((item) => item.id === 'shear'); let through = 0;
  for (let t = shear.start; t < shear.end; t += 1 / 240) {
    const v = channelAt(timeline, t, 'fatigue'), out = Math.hypot(...(explodeOffset(explodeAt(timeline, t), 'mat_steel_part_20', null) || [0])) / MM;
    for (const [k, part] of FATIGUE_PROCEDURAL.slice(0, 2).entries()) {
      const place = part.place({ fatigue: v }); if (!place.visible) continue;
      const off = Math.hypot(...place.position.map((x, c) => x - FATIGUE_SCREWS[k].centre[c])) / MM;
      // (its shank ends 19.95 mm past the shaft's axis; the pinion's is 7.94 mm in radius)
      if (off < 27.9 && t < shear.start + 4) { through += 1; assert(out < 0.3, `${part.name} at ${(t - shear.start).toFixed(2)} s: ${off.toFixed(1)} mm out, the pinion ${out.toFixed(2)} mm`); }
    }
  }
  assert(through > 200, 'and they are seen through it');
});

test('Seek-exact and reversible: any order of instants gives the same channels, fields and captions', () => {
  const instants = [];
  for (let t = beat.start - 1; t <= beat.end + 1; t += 0.137) instants.push(+t.toFixed(3));
  const snap = (t) => JSON.stringify([channelAt(timeline, t, 'fatigue'), fieldAt(timeline, t, { key: 'screwField' }), captionAt(timeline, t),
    beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)), FATIGUE_PROCEDURAL.map((part) => part.place({ fatigue: channelAt(timeline, t, 'fatigue') }))]);
  const forward = instants.map(snap), backward = [...instants].reverse().map(snap).reverse();
  assert.deepEqual(forward, backward);
  const shuffled = instants.map((t, k) => [((k * 7919) % instants.length), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
  const byT = new Map(shuffled.map((t) => [t, snap(t)]));
  instants.forEach((t, k) => assert.equal(byT.get(t), forward[k]));
});

// steering-mk7-20270110: the two Mk.7 beats. With their files on the stage, one steering and one joint at a time; without, the Mk.8 parts stand in.
test('The Mk.7 steering and its joint: never in the picture with Mk.8, turned with the wheel, sheared by a slip the marks and the Mk.8 screws keep clear of', async () => {
  const near = (a, b, tolerance, message) => assert(Math.abs(a - b) <= tolerance, `${message}: ${a} vs ${b}`);
  const shown = await shownAt(), at = (t) => (name) => channelAt(timeline, t, name), live = { wheel: 0, assets: new Set(['mk7', 'mk7Joint']) };
  const free = timeline.beats.find((item) => item.id === 'freeplay'), shear = timeline.beats.find((item) => item.id === 'shear');
  // Mk.8's presence as the beat's own entries give it (the ones with `once` hold only with the file).
  const eased = (keys, t) => { const [a, b] = keys, x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const free8 = STEERING_TOUR.beats[free.index].clear[0]; assert.equal(free8.once, 'mk7'); assert.deepEqual([...free8.parts].sort(), [...shown(free.start).keys()].sort(), 'every Mk.8 part');
  for (let t = 0; t < free.duration; t += 1 / 60) { const mk8 = 1 - eased(free8.out, t) + eased(free8.in, t), mk7 = at(free.start + t)('mk7'); assert(Math.min(mk8, mk7) < 0.12, `${t.toFixed(2)} s: ${mk8.toFixed(2)} of Mk.8 with ${mk7.toFixed(2)} of Mk.7`); }
  const shaft8 = STEERING_TOUR.beats[shear.index].clear.find((item) => item.once && item.parts[0] === FEA_RESULT.part);
  for (let t = 0; t < shear.duration; t += 1 / 60) {
    const mk8 = 1 - eased(shaft8.out, t) + eased(shaft8.in, t), c = Object.fromEntries(STEERING_RIG.channels.map((name) => [name, channelAt(timeline, shear.start + t, name)]));
    assert(Math.min(mk8, c.mk7Joint) < 0.12, `${t.toFixed(2)} s: ${mk8.toFixed(2)} of Mk.8 with ${c.mk7Joint.toFixed(2)} of Mk.7`);
    for (const part of FATIGUE_PROCEDURAL) { const place = part.place(c, live); assert(!place.visible || Math.min(place.opacity ?? 1, c.mk7Joint) < 0.12, `${part.name} at ${t.toFixed(2)} s with the Mk.7 joint`); }
  }
  // The rack end stands still; the wheel and each shaft turn about their own axes by the wheel's angle.
  const kit = (name) => STEERING_TOUR.assets.parts.find((part) => part.name === name), turn = (q) => 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180 / Math.PI, five = { ...live, wheel: 5 * Math.PI / 180 };
  near(turn(kit('mk7-fixed').place({ mk7: 1 }, five).quaternion), 0, 1e-9, 'the rack and the mounts');
  for (const name of ['mk7-wheel', 'mk7-upper', 'mk7-middle', 'mk7-lower']) near(turn(kit(name).place({ mk7: 1 }, five).quaternion), 5, 1e-6, name);
  // The slip: nothing until the shear planes are gone from the picture's words, then the two parts turn against each other; back at rest for the next beat.
  near(channelAt(timeline, shear.start + 2.5, 'mk7Slip'), 0, 1e-9, 'whole'); near(channelAt(timeline, shear.holdTime, 'mk7Slip'), 1, 1e-9, 'sheared at the hold'); near(channelAt(timeline, shear.end - 1e-6, 'mk7Slip'), 0, 1e-9, 'at rest');
});
