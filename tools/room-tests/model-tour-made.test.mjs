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
import { buildTimeline, channelAt, wheelAt, beatIndexAt, stageStrings, captionWindows, bodyOf, closedBodies } from '../../project-model-tour-20261221.js';
import { playedAt } from '../../project-model-tour-pace-20270111.js';
import {
  STEERING_TOUR, STEERING_RIG, MADE_TEXT, MADE_PROCEDURAL, MADE_PARTS, MADE_FRAMES, INSERT_SEAMS, MOUNT_SEAMS, insertCrown, weldUnitOf, WELD_PACE, MOUNT_PIECES,
  MOUNT_BEAD_S, MOUNT_STEPS, MOUNT_SEAM_MM, MOUNT_POOL_MM, weldLayAt, mountLayAt, INSERT_BEAD_S, INSERT_STEPS, INSERT_SEAM_MM, INSERT_CROWN_AR, insertProfileR, weldAt,
} from '../../project-model-tour-steering-20261221.js';
import { readBufferView } from '../../studio-motion-runtime.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const timeline = buildTimeline(STEERING_TOUR);
const chapter = timeline.chapters[1], FROM = timeline.beats[chapter.first].start;
// (wow-20261221: the chapter ends on the finale, the validation beat, which is no making beat)
const MADE = timeline.beats.slice(chapter.first).filter((beat) => beat.id.startsWith('made-')), FINALE = timeline.beats.at(-1);
// The making channels (2026-12-15: the rig's sixth, 'fatigue', shows the Design chapter's fatigue beat's screws only in
// that beat: tools/room-tests/model-tour-fatigue.test.mjs).
const CHANNELS = STEERING_RIG.channels.filter((name) => !['fatigue', 'play', 'mk7', 'mk7Joint', 'mk7Clear', 'mk7Slip', 'mk7Stage'].includes(name)); // (the Design chapter's own: the cross screws, the wheel's free play, the Mk.7 steering and its joint)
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

test('Six making beats, each a line of the page\'s Fabrication supplement, in the order the parts were made', () => {
  assert.deepEqual([chapter.label, chapter.first, chapter.last, chapter.count], ['Fabrication', 8, 14, 7]);
  assert.deepEqual(MADE.map((beat) => [beat.id, beat.eyebrow]), [['made-lathe-shaft', 'Lathe'], ['made-mill-shaft', 'Mill'], ['made-lathe-cage', 'Bearing cage'], ['made-weld-cage', 'Welding jig'], ['made-weld-inserts', 'TIG'], ['made-weld-mount', 'TIG']]);
  assert.deepEqual(MADE.map((beat) => +beat.duration.toFixed(9)), [13.5, 12.55, 14.1, 9, 8.8, 8.6]); // (steering-process-20261222: they were 12.9, 12.25, 12.6, 10.2 and 8.1)
  const section = data.window.caseStudySupplements.steering.sections[4];
  assert.equal(section.id, 'steering-fabrication-sequence');
  assert.equal(section.title, 'Fabrication', 'the page section and the chapter share one name (navigator-20261215; was How it was made)');
  // (the page's objects come from another realm: compared as JSON)
  assert.equal(JSON.stringify(section.items.map(({ label, value }) => ({ label, value }))), JSON.stringify(MADE_TEXT));
  // (cage-20270207: the fifth line, the lower cage's, is in the record only; no beat shows it being printed)
  assert.equal(MADE_TEXT[4].label, 'Lower bearing cage, printed');
  [0, 1, 2, 3, 5, 6].forEach((k, n) => { const beat = MADE[n];
    assert.deepEqual(beat.title, { text: MADE_TEXT[k].label, source: `caseStudySupplements.steering.sections[4].items[${k}].label` });
    assert.deepEqual(beat.line, { text: MADE_TEXT[k].value, source: `caseStudySupplements.steering.sections[4].items[${k}].value` });
  });
  // The words: no material, no "I" or "every", no side, English only.
  const strings = stageStrings(STEERING_TOUR).filter((item) => item.beat.startsWith('made-')).map((item) => item.text);
  // (steering-process-20261222: and four size marks on the lathes' work, each a number of its own beat's line)
  // (order-20270115: and the cage's second line, its fits)
  assert.equal(strings.length, 18); // (steering-jig-20270115: and the jig's two)
  for (const beat of MADE) for (const mark of beat.overlays || []) if (mark.kind === 'size') assert(beat.line.text.includes(mark.label.text), `${beat.id}: ${mark.label.text} is in its line`);
  assert.deepEqual(MADE.map((beat) => (beat.overlays || []).filter((mark) => mark.kind === 'size').map((mark) => mark.label.text)), [['22 mm', '19.05 mm'], [], ['3 in', '1.625 in'], [], [], []]);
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
      // (wow-20261221: the finale takes the mounts over as this beat's last picture has them)
      if (next) assert.equal(next[0][1], beat.id === 'made-weld-mount' ? keys.at(-2)[1] : last[1], `${beat.id}: ${name} carries on into the next beat`);
      else assert.equal(last[1], 0, `${beat.id}: ${name} ends at rest`);
      assert(last[0] <= beat.duration + 1e-9, `${beat.id}: ${name} within the beat`);
    }
    const before = picture(beat.end - 0.05).places.filter((place) => place.visible && place.opacity > 0.02).length;
    if (beat.id !== 'made-weld-mount') assert(before <= 2, `${beat.id}: at most the beads and the arc are left 0.05 s before its end (${before})`);
  }
  // The groups: every generated part is a stock, a tool, a bead, a machine's standing part, the chips, the mill's
  // holding (V-blocks, clamps, screws) or the weld's glow, pool, rod, tint and light (machining-20261216), and has a quiet,
  // non-emissive material: a grey or a warm near-white; the arc, its glow and light, the pool and the rod are warm (never blue).
  const names = MADE_PROCEDURAL.map((spec) => spec.name);
  assert.deepEqual([...MADE_PARTS.stock, ...MADE_PARTS.tools, ...MADE_PARTS.beads, ...MADE_PARTS.machines, ...MADE_PARTS.chips, ...MADE_PARTS.holding, ...MADE_PARTS.weld, ...MADE_PARTS.plates].sort(), [...names].sort()); // (process-20261222: and the rack mount's three plates)
  for (const spec of MADE_PROCEDURAL) {
    const material = spec.material;
    assert(!('emissive' in material) && !('emissiveIntensity' in material), `${spec.name}: no glow`);
    if (material.color) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(material.color.slice(i, i + 2), 16));
      // (realism-20261217: the mount's arc column is the TIG arc's own blue-white, a near-white light, never a saturated blue;
      // its glare is white)
      if (spec.name === 'made-mount-arc') { assert(Math.min(r, g, b) >= 0xc0 && b - Math.min(r, g) <= 0x40, `${spec.name}: a blue-white (${material.color})`); continue; }
      assert(b <= Math.max(r, g) + 12, `${spec.name}: no blue (${material.color})`);
      if (MADE_PARTS.weld.includes(spec.name)) assert(r >= g && g >= b, `${spec.name}: warm (${material.color})`);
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
  // (process-20261222: a weld's seams are laid in WELD_ORDER, by the joint nearer the caption first: seam k in the channel's unit n = weldUnitOf)
  // The rule of the module: seam k is laid over channel 1 + n + 0.15 to 1 + n + 0.9; its 160 stations are fixed along
  // the seam, those past the front waiting at it, so a station once passed keeps its place.
  const STEPS = 160, amountOf = (v, k) => Math.max(0, Math.min(1, (Math.max(0, Math.min(1, v - 1 - k)) - 0.15) / 0.75));
  // (realism-20261217: the mount's bead has its own layout, 240 stations of MOUNT_BEAD_S.length points, then the two
  // end caps; it is laid at the module's steady pace (mountLayAt), and the last MOUNT_POOL_MM behind the front is
  // still the liquid pool, settling to the bead's own shape: only the stretch behind that is set; stage 2: the shaft's
  // beads are drawn the same way, 360 stations of INSERT_BEAD_S.length points round each seam)
  for (const [name, channel, seams] of [['made-insert-beads', 'weld', INSERT_SEAMS.length], ['made-mount-beads', 'mount', MOUNT_SEAMS.length]]) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === name), mount = channel === 'mount';
    const at = (v) => spec.positions({ channels: { [channel]: v } }, new Float32Array(spec.vertices * 3));
    const per = spec.vertices / seams, K = (mount ? MOUNT_BEAD_S : INSERT_BEAD_S).length, steps = mount ? MOUNT_STEPS : INSERT_STEPS;
    assert.equal(per, steps * K + 2 * (K + 1), `${name}: its stations and end caps`);
    assert(Number.isInteger(K), `${name}: ${K} points a section`);
    const length = mount ? MOUNT_SEAM_MM : INSERT_SEAM_MM;
    // (steering-wow-20261221: each seam at its own pace, WELD_PACE: slow while it is watched close to, quicker after)
    const layAt = (v, k) => weldLayAt(channel, v, k);
    const setUpTo = (v, k) => Math.max(0, Math.floor((layAt(v, k) - MOUNT_POOL_MM / length) * (steps - 1)));
    const vs = Array.from({ length: 101 }, (_, i) => 1 + (seams * i) / 100), all = vs.map(at);
    let compared = 0;
    for (let a = 0; a < vs.length; a++) for (const b of [a + 1, a + 7, vs.length - 1]) {
      if (b >= vs.length || b <= a) continue;
      for (let k = 0; k < seams; k++) {
        const passed = setUpTo(vs[a], k);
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
    for (let k = 0; k < seams; k++) { const n = weldUnitOf(channel, k); for (let j = 0; j < seams; j++) if (weldUnitOf(channel, j) > n) assert.equal(layAt(1 + n + 0.5, j), 0); assert.equal(layAt(2 + n, k), 1); }
    for (let k = 0; k < seams; k++) for (let v = 1, last = 0; v <= 1 + seams; v += 0.005) { const now = layAt(v, k); assert(now >= last, `${name}: seam ${k} only ever advances`); last = now; }
    assert(at(1 + seams).every(Number.isFinite));
  }
  // The insert beads sit at the joint: (stage 2) their crown 9.33 mm from the axis, about flush with the shaft's
  // outside (9.52 mm), 1.5 mm out of the end face; was 8.89 mm and 1.37 mm. (Correction round: the bead slopes from the
  // shaft's outside down onto the insert's neck, its middle 1.475 mm out of the end face and 8.87 mm from the axis; the
  // leader's point 0.05 mm under that surface.)
  const crown = insertCrown(0, 0), f = MADE_FRAMES.middle, d = crown.map((v, c) => v - f.o[c]), s = d.reduce((sum, v, c) => sum + v * f.u[c], 0) / MM;
  assert.deepEqual([...INSERT_CROWN_AR], [1.475, 8.82]);
  assert(Math.abs(insertProfileR(INSERT_CROWN_AR[0]) - 0.05 - INSERT_CROWN_AR[1]) < 0.01, `the crown point under the bead's surface (${insertProfileR(INSERT_CROWN_AR[0]).toFixed(3)} mm)`);
  assert(Math.abs(s - (25.72 + INSERT_CROWN_AR[0])) < 1e-6);
  assert(Math.abs(Math.hypot(...d.map((v, c) => v - f.u[c] * s * MM)) / MM - INSERT_CROWN_AR[1]) < 1e-6);
  // (correction round) The bead's profile covers the shaft's edge (a = 0, r 9.53) by at least 0.04 mm and the insert's
  // shoulder (a = 2.75, r 8.31 to 8.34) by at least 0.03 mm (both well over the meshes' facets, about 0.012 mm), in the
  // pool (its lower swell) as well as set, so neither CAD line shows; and the cone between by 0.04 mm.
  for (const hump of [1, 0.6]) {
    assert(insertProfileR(0, hump) - 9.53 >= 0.04, `the shaft's edge under the bead (${hump})`);
    for (const a of [2.5, 2.75]) assert(insertProfileR(a, hump) - 8.34 >= 0.03, `the shoulder under the bead at ${a} (${hump})`);
    for (let a = 1; a <= 2.75; a += 0.05) assert(insertProfileR(a, hump) > 6.74 + (a - 1) / 1.75 * (8.31 - 6.74) + 0.04, `the cone under the bead at ${a.toFixed(2)}`);
  }
});

test('The torch: its arc point is in the bead\'s section, its tungsten above the crown, at every insert and mount seam', () => {
  // (stage 2: one torch and arc for both welds, the mount's; on the shaft the arc's point is on the crown, which is about
  // flush with the shaft's outside, the tungsten above it whichever way the shaft has turned (it turns about its own
  // axis, so the distances from the axis hold))
  const torch = MADE_PROCEDURAL.find((spec) => spec.name === 'made-mount-torch'), arc = MADE_PROCEDURAL.find((spec) => spec.name === 'made-mount-arc');
  for (let k = 0; k < INSERT_SEAMS.length; k++) for (const x of [0.3, 0.5, 0.7]) {
    const seam = INSERT_SEAMS[k], v = 1 + weldUnitOf('weld', k) + WELD_PACE.weld[k].p(x), channels = { weld: v, weldTorch: 1 };
    const radial = (point) => { const d = point.map((value, c) => value - seam.frame.o[c]); const s = d.reduce((sum, value, c) => sum + value * seam.frame.u[c], 0); return [s / MM, Math.hypot(...d.map((value, c) => value - seam.frame.u[c] * s)) / MM]; };
    const [arcS, arcR] = radial(arc.place(channels).position), [tipS, tipR] = radial(MADE_PROCEDURAL.find((spec) => spec.name === 'made-mount-tungsten').place(channels).position);
    // (process-20261222: the torch's body drawn smaller, KIT_BODY, a few mm back along the same axis as its tungsten)
    { const a = torch.place(channels), b = MADE_PROCEDURAL.find((spec) => spec.name === 'made-mount-tungsten').place(channels); assert.deepEqual(a.quaternion, b.quaternion); assert(Math.hypot(...a.position.map((x, c) => x - b.position[c])) < 6 * MM); }
    assert.equal(weldAt(channels).kind, 'weld');
    assert(arc.place(channels).visible && arcR > 7.71 && arcR < 9.6 && Math.abs(arcS - seam.s) < 3, `seam ${k}: the arc in the bead (r ${arcR.toFixed(2)} mm)`);
    // (correction round: the bead is lower, its middle 8.87 mm from the axis; the tungsten at least 1 mm above it)
    assert(tipR > INSERT_CROWN_AR[1] + 1 && Math.abs(tipS - seam.s) < 4, `seam ${k}: the tungsten above the crown (r ${tipR.toFixed(2)} mm)`);
  }
});

// (process-20261222) The rack mount as separate plates: not drawn for the tour but the published part's own closed bodies.
test('The three plates are the published rack mount: its own bodies, every triangle once, exactly in place when they are welded; apart, still, then one part', async () => {
  const raw = zlib.gunzipSync(await readFile(new URL(`../../assets/studio-motion/steering/${manifest.buffers.geometry.url}`, import.meta.url)));
  const geometry = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), node = manifest.nodes.find((item) => item.name === 'mat_steel_part_16');
  const position = readBufferView(geometry, node.geometry.position), index = readBufferView(geometry, node.geometry.index);
  assert.equal(closedBodies(position, index).length, 3, 'the published bracket is three closed bodies, a base and two uprights');
  const corners = (list, at) => { const out = []; for (let i = 0; i < list.length; i += 3) out.push([0, 1, 2].map((k) => at(list[i + k]).join(',')).join(' ')); return out; };
  const whole = corners(index, (v) => [...position.slice(3 * v, 3 * v + 3)]).sort(), split = [];
  for (const piece of MOUNT_PIECES) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === piece.name), body = bodyOf(position, index, spec.body.near);
    assert.equal(spec.body.of, 'mat_steel_part_16');
    split.push(...corners(body.index, (v) => [...position.slice(3 * body.vertices[v], 3 * body.vertices[v] + 3)]));
  }
  assert.deepEqual(split.sort(), whole, 'the three together are the published mesh, triangle for triangle');
  // where they stand: the same place as the published part from the moment they are shut to the moment it takes over
  const beat = MADE.at(-1), at = (name, t, spec = null) => STEERING_RIG.transform(state, STEERING_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t }), { spec, name, group: spec ? spec.group || null : 'fixed_frame', position: [0, 0, 0], quaternion: [0, 0, 0, 1] });
  const plates = (t) => MOUNT_PIECES.map((piece) => at(piece.name, t, MADE_PROCEDURAL.find((item) => item.name === piece.name)));
  const rest = plates(beat.start + 4)[0];
  for (const dt of [3.4, 4.5, 6, 7.5, 9.2].map((t) => playedAt(beat, t))) for (const place of plates(beat.start + dt)) { assert(place.visible); assert.deepEqual([place.position, place.quaternion], [rest.position, rest.quaternion], `shut at ${dt}`); }
  // apart and still for at least 1.2 s before they close
  const still = plates(beat.start + 1.16), later = plates(beat.start + 2.29);
  still.forEach((place, k) => { assert.deepEqual([place.position, place.quaternion], [later[k].position, later[k].quaternion], `${MOUNT_PIECES[k].name} waits`); if (k) assert(Math.hypot(...place.position.map((x, c) => x - rest.position[c])) > 10 * MM, `${MOUNT_PIECES[k].name} apart`); });
  // the published part takes over in one picture, never both
  for (let dt = 0; dt < beat.duration; dt += 0.05) { const shown = plates(beat.start + dt).filter((place) => place.visible).length; assert(shown === 0 || shown === 3); assert.equal(at('mat_steel_part_16', beat.start + dt)?.visible === false, shown === 3, `${dt.toFixed(2)}: the plates or the part`); }
});

test('The turned bars end as the published parts: the shaft but for the mill\'s holes, the cage whole', async () => {
  const raw = zlib.gunzipSync(await readFile(new URL(`../../assets/studio-motion/steering/${manifest.buffers.geometry.url}`, import.meta.url)));
  const geometry = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const radial = (f, p) => { const d = p.map((x, k) => x - f.o[k]); const s = d.reduce((sum, x, k) => sum + x * f.u[k], 0); return [s / MM, Math.hypot(...d.map((x, k) => x - f.u[k] * s)) / MM]; };
  const segment = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], ap = [p[0] - a[0], p[1] - a[1]], l = ab[0] ** 2 + ab[1] ** 2, u = l ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / l)) : 0; return Math.hypot(ap[0] - u * ab[0], ap[1] - u * ab[1]); };
  // (steering-wow-20261221: the cage is compared as it stands when its mesh takes over: turned end for end in its second
  // chuck, where its two seats, 0.95 mm different in depth, must be the published part's own)
  const turn = (q, p) => { const [x, y, z, w] = q, c = [y * p[2] - z * p[1] + w * p[0], z * p[0] - x * p[2] + w * p[1], x * p[1] - y * p[0] + w * p[2]]; return [p[0] + 2 * (y * c[2] - z * c[1]), p[1] + 2 * (z * c[0] - x * c[2]), p[2] + 2 * (x * c[1] - y * c[0])]; };
  for (const [part, stock, frame, channel, end] of [['mat_steel_part_11', 'made-shaft-stock', 'shaft', 'lathe', 9.5], ['mat_steel_part_15', 'made-cage-stock', 'cage', 'cage', 10.999]]) {
    const spec = MADE_PROCEDURAL.find((item) => item.name === stock), f = MADE_FRAMES[frame];
    const out = spec.positions({ channels: { [channel]: end } }, new Float32Array(spec.vertices * 3)), RING = 72, profile = [];
    if (channel === 'cage') {
      const at = spec.place({ cage: end, cageSet: 5 });
      assert(at.visible && at.quaternion, 'the cage stands turned round when its mesh takes over');
      for (let i = 0; i < out.length; i += 3) turn(at.quaternion, [out[i], out[i + 1], out[i + 2]]).forEach((x, k) => { out[i + k] = x + (at.position?.[k] || 0); });
    }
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

test('Each making beat\'s camera lands before its caption; the finale after them returns to the cover framing', () => {
  for (const beat of MADE) {
    const [a] = beat.caption;
    assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
    assert(captionWindows(beat).some(([from, to]) => beat.holdTime > from + 0.6 && beat.holdTime < to - 0.3), `${beat.id}: its hold shows the caption whole`);
    assert.equal(beatIndexAt(timeline, beat.holdTime), beat.index);
  }
  assert.equal(timeline.segments.at(-1).to, 0);
  near(timeline.segments.at(-1).t0, FINALE.start + 14.0); near(timeline.segments.at(-1).t1, FINALE.start + 16.4); // (clear-order-20261228: after the close look at the dial)
  near(chapter.end, timeline.duration);
});
function near(a, b, tolerance = 1e-9) { assert(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`); }
