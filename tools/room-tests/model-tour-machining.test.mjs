// The steering tour, machining-20261216: a shorter Design chapter (eight beats; goal, requirements, phasing and build
// removed), and the Fabrication chapter's machines, chips and matte steel. Run in Node without a browser: the beat list
// and the chapter start; the machines' parts are their own materials (never the stock's steel) and carry no blue; the
// chips are a pure function of the tour's time (the same in any seek order), come only while a tool is cutting, fall,
// and are never shown at a dwell, a still, the rest pose or frame 0; the matte steel is set outright in both chapters.
// The Chrome side (pixels: the machines' contrast with the bar, no blue, the chips clear of the caption) was checked by
// the candidate's own gate scripts in its release folder (outside the repository); the Chrome tests here
// (tools/hero-tests/model-tour.test.cjs) cover the tour's behaviour. The interference check is
// tools/model-tour/clearance-motion.cjs --made.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { buildTimeline, channelAt, wheelAt } from '../../project-model-tour-20261221.js';
import {
  STEERING_TOUR, STEERING_RIG, MADE_PROCEDURAL, MADE_PARTS, MACHINE_COLOURS, chipsAt, CHIPS, MADE_FRAMES, CENTRE_HOLD, TAILSTOCK,
  TOUR_STEEL, TOUR_STOCK, TOUR_PLATE, STEEL_PARTS, SHAFT_CHUCK, CHUCK_SIZES, turnedSurface, WELDED_SHAFTS, MOUNT_PIECES,
} from '../../project-model-tour-steering-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const timeline = buildTimeline(STEERING_TOUR);
const names = STEERING_RIG.channels;
const channelsAt = (t) => Object.fromEntries(names.map((name) => [name, channelAt(timeline, t, name)]));
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.steering.manifest}`));
const state = STEERING_RIG.prepare(manifest);
const poseAt = (t, still = false) => STEERING_RIG.pose(state, { wheel: wheelAt(timeline, t), channels: channelsAt(t), t, still, channelsAt });
const chips = (t, still = false) => { const out = new Float32Array(16 * CHIPS.max); const count = chipsAt(poseAt(t, still), out); return Array.from(out.subarray(0, 16 * count)); };
const beat = (id) => timeline.beats.find((item) => item.id === id);
const CUTS = ['made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage'];

// (machining-20261216, the owner's third message: the shaft's lathe beat 12.6 s, was 11.2, for the tailstock)
// wow-20261221: the validation beat closes the tour, after the rack mounts' weld.
// wow-20261222: the machining beats' words stand in one piece of 4.3 s and nothing is hurried in or out (12.9, 12.25 and 12.6 s, were
// 12.6, 11 and 11.4); the Design beats and the finale give the time back (Design 50.2 s, was 52.6), the tour 115.9 s.
// steering-process-20261222: the machining beats staged again, each with a look at its machine at the start: 13.5, 12.55 and 14.1 s, the tour 118.3 s.
// steering-goals-20261227: two more Design beats, the free play and the sheared screws (58.2 s, was 50.2), the tour 126.3 s.
// clear-order-20261228 (the owner approved the order): the problem and its two goals, what answered them, the proof, the third goal; the rack beat gone,
// the screws' and the shaft's FEA beats joined, the three fixes new: eight Design beats in 80.96 s, the tour 156.0 s.
// steering-jig-20270115 (the owner: add the upper cage's welding jig): a beat of 9 s in Fabrication; the two proof beats and the rack mount's give 5.05 s: Design 76.81 s, the tour 160.0 s.
test('Design is eight beats (goal, requirements, phasing, build, stress and hardware removed); Fabrication starts at 76.56 s and ends on the validation', () => {
  assert.deepEqual(timeline.beats.map((item) => item.id), ['result', 'freeplay', 'shear', 'fixes', 'fatigue', 'fea', 'bends', 'ripple',
    'made-lathe-shaft', 'made-mill-shaft', 'made-lathe-cage', 'made-weld-cage', 'made-weld-inserts', 'made-weld-mount', 'validation']);
  for (const id of ['goal', 'requirements', 'phasing', 'build', 'stress', 'hardware']) assert(!timeline.beats.some((item) => item.id === id), `${id} removed`);
  assert.deepEqual(timeline.chapters.map((chapter) => [chapter.label, chapter.first, chapter.count]), [['Design', 0, 8], ['Fabrication', 8, 7]]);
  assert.equal(+timeline.beats[8].start.toFixed(6), 76.556);
  // (the opening and the finale are longer; the rack mounts' beat gives its way home to the finale: 8.1 s of its 10; the
  // shaft beats end with their words, the hardware beat first puts the assembly together round the shaft.
  // steering-process-20261222: the three machining beats restaged round the cut, each with a look at its machine first: 0.6, 0.3 and 1.1 s longer; the
  // two weld beats show their pieces apart, pushed together and joined: 8.8 and 9.5 s, were 10.2 and 8.1, together as long as they were)
  assert.deepEqual(timeline.beats.map((item) => +item.duration.toFixed(6)), [10.6, 9.1, 7.7, 14.5, 8.8, 9.05, 7.59, 9.216, 13.5, 12.55, 14.1, 9, 8.8, 8.6, 16.6]);
});

// (machining-20261216, the owner's third message: the long bar's far end supported) The lathe channel's operation k
// runs over v in [1 + k, 2 + k]; its cut is the middle 60 %. Operations: 0 face the top end, 1 centre-drill it, 2 and 3
// the outside passes, 4 bore the top end, 5 turn the bar round, 6 face the pinion end, 7 bore it.
test('The tailstock: the live centre sits in the centre through both outside passes and turns with the bar; it is out and the tailstock back before the bore; none at the pinion end or on the cage', () => {
  const spec = (name) => MADE_PROCEDURAL.find((item) => item.name === name);
  const f = MADE_FRAMES.shaft, along = (p) => p.map((x, k) => x - f.o[k]).reduce((sum, x, k) => sum + x * f.u[k], 0) / 0.006125;
  const centre = spec('made-lathe-centre'), tail = spec('made-lathe-tail'), tail2 = spec('made-lathe-tail-2'), drill = spec('made-lathe-centre-drill');
  assert(centre && tail && tail2 && drill, 'the live centre, the centre drill and both tailstocks are parts');
  // The centre drill cuts the centre (operation 1) on the tailstock's axis.
  assert(drill.place({ lathe: 2.5 }).visible, 'the centre drill at work in operation 1');
  for (const k of [2, 3]) for (const p of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const v = 1 + k + p, at = centre.place({ lathe: v });
    assert(at.visible && at.opacity === 1, `outside pass ${k - 1} at ${p}: the live centre in`);
    assert(Math.abs(along(at.position) - CENTRE_HOLD.tip) < 1e-6, `outside pass ${k - 1} at ${p}: seated (s ${along(at.position).toFixed(4)} mm)`);
    const t = tail.place({ lathe: v });
    assert(t.visible && Math.abs(along(t.position) - TAILSTOCK.front) < 1e-6, `outside pass ${k - 1} at ${p}: the tailstock forward`);
  }
  const q1 = centre.place({ lathe: 3.4 }).quaternion, q2 = centre.place({ lathe: 3.6 }).quaternion;
  assert(q1.some((x, i) => Math.abs(x - q2[i]) > 1e-3), 'the live centre turns with the bar');
  for (const p of [0.2, 0.5, 0.8]) {
    const v = 5 + p;
    assert(!centre.place({ lathe: v }).visible, `bore at ${p}: the live centre out`);
    const t = tail.place({ lathe: v });
    assert(t.visible && Math.abs(along(t.position) - TAILSTOCK.back) < 1e-6, `bore at ${p}: the tailstock slid back`);
  }
  for (const v of [7.5, 8.5]) {
    assert(!centre.place({ lathe: v }).visible && !tail.place({ lathe: v }).visible, `pinion end (v ${v}): no live centre, the first tailstock gone`);
    const t = tail2.place({ lathe: v });
    assert(t.visible && Math.abs(along(t.position) - TAILSTOCK.second) < 1e-6, `pinion end (v ${v}): the second tailstock off that end`);
  }
  assert(!MADE_PROCEDURAL.some((item) => /^made-cage-(tail|centre)/.test(item.name)), 'the cage\'s short bar has no tailstock');
});

test('The machines are their own materials: dark painted castings and dark steel tooling, never the stock\'s steel, no blue', () => {
  const stock = MADE_PROCEDURAL.filter((spec) => MADE_PARTS.stock.includes(spec.name));
  for (const spec of stock) assert.equal(spec.material.like, 'mat_steel_part_11', `${spec.name}: the stock keeps the shaft's steel`);
  const machine = MADE_PROCEDURAL.filter((spec) => [...MADE_PARTS.tools, ...MADE_PARTS.machines].includes(spec.name) && !['made-torch', 'made-mount-torch', 'made-mount-tungsten'].includes(spec.name));
  // (realism-20261217: the mount's torch and tungsten are the welder's, a ceramic cup and a tungsten; not machines)
  assert(machine.length >= 20);
  for (const spec of machine) {
    assert(!spec.material.like, `${spec.name}: not the stock's material`);
    assert.equal(spec.material.machine, true, `${spec.name}: fades about the work`);
    assert.equal(spec.material.vertexColors, true, `${spec.name}: coloured per vertex`);
    const built = spec.build(), colour = built.color;
    assert(colour && colour.length === built.position.length, `${spec.name}: a colour per vertex`);
    let lightest = 0;
    for (let i = 0; i < colour.length; i += 3) {
      assert(colour[i + 2] <= Math.max(colour[i], colour[i + 1]) + 1e-6, `${spec.name}: no blue at vertex ${i / 3}`);
      lightest = Math.max(lightest, colour[i]);
    }
    // (linear values: #85837e, the lightest machine colour, is 0.235) the machines are darker than the bar's bright steel
    assert(lightest < 0.3, `${spec.name}: dark (${lightest.toFixed(3)})`);
  }
  for (const [key, hex] of Object.entries(MACHINE_COLOURS)) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    assert(b <= r && Math.max(r, g, b) - Math.min(r, g, b) <= 12, `${key} ${hex}: a neutral or warm grey`);
  }
  // The insert is darker than its holder, the holder than nothing brighter than ground ways: three tones, not one.
  const lum = (hex) => parseInt(hex.slice(1, 3), 16);
  assert(lum(MACHINE_COLOURS.insert) + 40 < lum(MACHINE_COLOURS.holder));
  assert(lum(MACHINE_COLOURS.socket) < lum(MACHINE_COLOURS.steel) && lum(MACHINE_COLOURS.steel) < lum(MACHINE_COLOURS.jaw));
  const chip = MADE_PROCEDURAL.find((spec) => spec.name === 'made-chips');
  assert.equal(chip.instances, CHIPS.max); assert.equal(chip.shadow, false);
  // round 3: the chips are the matte steel's response, a little lighter than the steel; nothing shiny
  assert(chip.material.metalness >= 0.8 && chip.material.roughness >= 0.4 && chip.material.roughness <= TOUR_STEEL.roughness, 'fresh-cut: matte, a little smoother than the steel');
  // (round 4: each channel, so it holds for a steel colour given as a linear triple; the chips follow the steel's hue)
  const steel = Array.isArray(TOUR_STEEL.color) ? TOUR_STEEL.color : [TOUR_STEEL.color, TOUR_STEEL.color, TOUR_STEEL.color];
  [1, 3, 5].forEach((i, c) => {
    const grey = parseInt(chip.material.color.slice(i, i + 2), 16) / 255, linear = grey <= 0.04045 ? grey / 12.92 : ((grey + 0.055) / 1.055) ** 2.4;
    assert(linear > steel[c] && linear < steel[c] * 1.5, 'fresh-cut: a little lighter than the steel');
  });
});

test('Chips are a pure function of the tour\'s time: the same in forward, reverse and random seek orders', () => {
  const { start } = beat('made-lathe-shaft'), end = beat('made-lathe-cage').end;
  const times = Array.from({ length: 400 }, (_, i) => start + (i / 399) * (end - start));
  const forward = times.map((t) => chips(t));
  assert.deepEqual([...times].reverse().map((t) => chips(t)).reverse(), forward);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 200; k++) { const i = Math.floor(random() * times.length); assert.deepEqual(chips(times[i]), forward[i]); }
  // and there are chips to compare (the test is not vacuous)
  assert(forward.filter((list) => list.length).length > 100);
});

test('Chips come only while a tool cuts (and for a chip\'s life after), fall under gravity, and are never held in the air', () => {
  const live = new Set();
  for (let t = 0; t <= timeline.duration + 0.5; t += 0.02) {
    const list = chips(t), count = list.length / 16;
    assert(count <= CHIPS.max);
    if (count) {
      live.add(timeline.beats.find((item) => t >= item.start && t < item.end).id);
      let cutting = false;
      for (let b = Math.ceil((t - CHIPS.life) * CHIPS.rate); b <= Math.floor(t * CHIPS.rate); b++) if (b > 0 && CHIPS.sources(channelsAt(b / CHIPS.rate)).length) cutting = true;
      assert(cutting, `chips at ${t.toFixed(2)} only from a cut within a chip's life`);
    }
  }
  assert.deepEqual([...live].sort(), [...CUTS].sort(), 'chips only in the three machining beats');
  // Every cut throws chips.
  for (const id of CUTS) {
    const { start, end } = beat(id);
    let most = 0;
    for (let t = start; t < end; t += 0.05) most = Math.max(most, chips(t).length / 16);
    assert(most >= 4, `${id}: chips while cutting (${most})`);
  }
  // None at frame 0, at the end, at any beat's dwell held as a still (a step chosen, reduced motion), or with no time.
  assert.equal(chips(0).length, 0); assert.equal(chips(timeline.duration).length, 0);
  for (const item of timeline.beats) assert.equal(chips(item.holdTime, true).length, 0, `${item.id}: none at its dwell held still`);
  for (let t = beat('made-lathe-shaft').start; t < beat('made-lathe-cage').end; t += 0.37) assert.equal(chips(t, true).length, 0, `none as a still at ${t}`);
  // A chip falls: followed through its life, its height along the machine's up ends below where it began (a chip of
  // the top end's drill; steering-process-20261222: the outside passes throw one long ribbon now, COIL, no short chips).
  const t0 = beat('made-lathe-shaft').start + 7.2, b0 = Math.floor(t0 * CHIPS.rate);
  const sources = CHIPS.sources(channelsAt(b0 / CHIPS.rate));
  assert(sources.length, 'a cut at the sample time');
  const up = sources[0].up, heights = [];
  for (let age = 0.02; age < CHIPS.life * 0.8; age += 0.04) {
    const chip = CHIPS.state(sources[0], b0, 0, age);
    if (chip) heights.push(chip.position[0] * up[0] + chip.position[1] * up[1] + chip.position[2] * up[2]);
  }
  assert(heights.length > 4);
  const peak = heights.indexOf(Math.max(...heights));
  assert(peak < heights.length - 1 && heights.at(-1) < heights[peak], 'rises off the tool, then falls');
  // and shrinks to nothing before its life ends (no chip left hanging when emission stops)
  assert.equal(CHIPS.state(sources[0], b0, 0, CHIPS.life + 0.01), null);
});

test('The matte steel (round 3): the machined and welded parts and their stock, in both chapters, set outright; no highlight channel; the rack mounts\' plate finish (round 4)', async () => {
  // the splined inserts, the three shafts, the upper bearing cage (the lower one is printed and black, cage-20270207) and the two rack mounts; not the bought U-joint yokes
  // (mat_steel_part_3-6) or the quick-release shaft (2), the rack, the pinion or the fasteners
  assert.deepEqual([...STEEL_PARTS], [7, 8, 9, 10, 11, 12, 13, 15, 16, 17].map((k) => `mat_steel_part_${k}`));
  const looks = STEERING_RIG.looks;
  // (stage 2, the weld agent: a fourth look, last, for the shafts on stage in the shaft's weld, WELDED_SHAFTS: the same
  // steel with the weld surface; was 3 looks)
  // (process-20261222: and then a look for each piece of the two welds, the same steel with its own finish until it is welded:
  // the tube and its two splined ends, taken out of the fourth look, and the rack mount's three plates, checked below)
  assert.equal(looks.length, 10);
  const PIECES = ['mat_steel_part_7', 'mat_steel_part_10', 'mat_steel_part_12'], plateNames = MOUNT_PIECES.map((piece) => piece.name), owned = looks.slice(4);
  assert.deepEqual([...looks[3].parts], [...WELDED_SHAFTS].filter((name) => !PIECES.includes(name)));
  assert.deepEqual(owned.map((look) => look.parts.length), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(new Set(owned.flatMap((look) => look.parts)), new Set([...PIECES, ...plateNames]));
  // believable steel, no colour coding: a grey tone between 0.65 and 1.2 of the steel's, its sawn edges at most 1.3
  for (const look of owned) assert(look.weld && look.own && look.own.tone >= 0.65 && look.own.tone <= 1.2 && (look.own.cut ?? 1) <= 1.3 && look.own.depth <= 0.4 && look.own.unit === 0.006125, `${look.name}: its own finish`);
  assert(looks[3].weld && !looks[3].plate && looks[3].roughness === looks[0].roughness && looks[3].color === looks[0].color);
  // (round 4: the rack mounts, cut from plate, in their own look: the same steel with the plate's finish, TOUR_PLATE)
  const plates = ['mat_steel_part_16', 'mat_steel_part_17'];
  assert.deepEqual([...looks[0].parts], [...STEEL_PARTS.filter((name) => !plates.includes(name) && !WELDED_SHAFTS.includes(name)), 'made-mill-stock']);
  // (steering-wow-20261221: and the lower shaft as it is milled, made-mill-body, in the stock's look with its cut marks)
  assert.deepEqual([...looks[1].parts], ['made-shaft-stock', 'made-cage-stock', 'made-mill-body']);
  assert.deepEqual([...looks[2].parts], plates);
  assert.deepEqual(new Set(looks.flatMap((look) => look.parts)), new Set([...STEEL_PARTS, 'made-mill-stock', 'made-shaft-stock', 'made-cage-stock', 'made-mill-body', ...plateNames]));
  // the plate's finish: soft patches and faint streaks, its mean the steel's; never more than 15 per cent lighter or
  // darker, 0.08 smoother or rougher, the streaks 3 per cent; only on the plate
  assert(TOUR_PLATE.mottle > 0 && TOUR_PLATE.mottle <= 0.15 && TOUR_PLATE.roughness >= 0 && TOUR_PLATE.roughness <= 0.08 && TOUR_PLATE.grain >= 0 && TOUR_PLATE.grain <= 0.03);
  assert(TOUR_PLATE.size >= 10 && TOUR_PLATE.size <= 40 && TOUR_PLATE.unit === 0.006125);
  assert(TOUR_STEEL.roughness - 2 * TOUR_PLATE.roughness * 0.5 >= 0.45, 'the plate\'s smoother patches still matte');
  assert(looks[2].plate === TOUR_PLATE && !looks[0].plate && !looks[1].plate);
  const rendererText = await readFile(new URL('../../project-model-tour-render-20261221.js', import.meta.url), 'utf8');
  // (realism-20261217: with the weld uniforms, for the plate's fine grain while the weld field is on)
  assert.match(rendererText, /if \(look\.plate\) plateFinish\(material, look\.plate(, arcUniforms|, weldSet)?\);/);
  assert.match(rendererText, /float tourGrain = \(tourPlateNoise\(tourStreak\) - 0\.5\) \* \(1\.0 - smoothstep\(0\.25, 0\.5, fwidth\(tourStreak\.y\)\)\);/);
  for (const look of looks) {
    // the site's matte steel, neutral since realism-20270118: linear 0.264 (it was a slight cool bias, linear [0.2462, 0.2664, 0.2918]; as light as before)
    // revision 1, the neutral 0.26225 = #8c8c8c, is withdrawn), darker than the published satin
    // steel (linear 0.42-0.53, bluish); roughness 0.55 (a broad, soft highlight), metalness 0.85, environment 1
    assert.deepEqual([...look.color], [0.264, 0.264, 0.264]); assert.equal(look.metalness, 0.85); assert.equal(look.roughness, 0.55);
    assert.equal(look.envMapIntensity, 1);
    assert.equal(look.color, TOUR_STEEL.color); assert.equal(look.roughness, TOUR_STEEL.roughness);
  }
  // the bar darker and duller, its cut faces lighter, never smoother than roughness 0.5
  // (steering-process-20261222, its second round: lighter by up to 0.3, was 0.08: side by side on one bar the raw and the cut were hard to tell apart)
  // (realism-20270118: both darker, in the same proportion: under the machines' lights the cut faces had gone near white; the marks deeper, 24 %, was 7)
  assert(TOUR_STOCK.bar.tone < 0.5 && TOUR_STOCK.bar.roughness > 0 && TOUR_STOCK.cut.tone > 2 * TOUR_STOCK.bar.tone && TOUR_STOCK.cut.tone < 1);
  assert(TOUR_STEEL.roughness + TOUR_STOCK.cut.roughness >= 0.5, 'nothing shiny');
  assert(TOUR_STOCK.marks.depth > 0 && TOUR_STOCK.marks.depth <= 0.25);
  assert(!STEERING_RIG.channels.includes('gloss') && !('gloss' in STEERING_RIG), 'the earlier highlight is gone');
  assert(!('gloss' in poseAt(70)));
  // each stock vertex: the bar's own outside and its sawn ends are bar; turned, faced and bored faces are cut
  const shaft = { s0: -14, s1: 133, R0: 12.7 };
  assert.deepEqual(turnedSurface(shaft, [-14, 12.7], [133, 12.7]), { fresh: 0, across: 0 });
  assert.deepEqual(turnedSurface(shaft, [-2, 11], [130, 11]), { fresh: 1, across: 0 });
  assert.deepEqual(turnedSurface(shaft, [133, 12.7], [133, 0]), { fresh: 0, across: 1 });
  assert.deepEqual(turnedSurface(shaft, [130.167, 9.525], [130.167, 2.5]), { fresh: 1, across: 1 });
  const stock = MADE_PROCEDURAL.find((spec) => spec.name === 'made-shaft-stock');
  const cut = new Float32Array(stock.vertices * 2);
  stock.positions(poseAt(beat('made-lathe-shaft').start + 6), new Float32Array(stock.vertices * 3), { tourCut: { array: cut } });
  const fresh = Array.from({ length: stock.vertices }, (unused, i) => cut[2 * i]);
  // (steering-process-20261222, its second round: and the diameter the first pass leaves, a little duller than the second's beside it)
  const rough = Math.fround(0.62);
  assert(fresh.includes(0) && fresh.includes(1) && fresh.includes(rough) && fresh.every((v) => v === 0 || v === 1 || v === rough));
  assert.deepEqual(turnedSurface({ ...shaft, rough: 11 }, [44, 11], [0, 11]), { fresh: 0.62, across: 0 });
  assert.deepEqual(turnedSurface({ ...shaft, rough: 11 }, [130, 9.525], [46, 9.525]), { fresh: 1, across: 0 });
});

test('The mill\'s camera frames its tool alone (as before the spindle was added), so the cut keeps its size in the frame', () => {
  // The mill beat's camera fits the shaft and made-mill-cutter; the cutter's mesh now carries the collet, nut and the
  // quill's nose above the tool (the part that turns; the head above is made-mill-head), which would pull the camera
  // back. The renderer frames a built part's first `frame` vertices: the end mill's own (46 mm from its cutting face),
  // as in the published tour.
  const MM = 0.006125;
  for (const name of ['made-mill-cutter', 'made-mill-drill']) {
    const built = MADE_PROCEDURAL.find((spec) => spec.name === name).build(), all = built.position.length / 3;
    assert(Number.isInteger(built.frame) && built.frame > 0 && built.frame < all, `${name}: frames part of its mesh`);
    let top = -Infinity, rest = -Infinity;
    for (let i = 0; i < all; i++) (i < built.frame ? (v) => { top = Math.max(top, v); } : (v) => { rest = Math.max(rest, v); })(built.position[3 * i + 2] / MM);
    assert(top <= 46 + 1e-6, `${name}: the framed vertices are the tool (to ${top.toFixed(2)} mm)`);
    assert(rest > 46, `${name}: the holder and the quill's nose above it are not framed (to ${rest.toFixed(1)} mm)`);
  }
  // (steering-wow-20261221: the beat's camera is a path of stated views now, the whole mill, then close on the cut; it fits
  // no part, so no spindle can pull it back)
  const camera = STEERING_TOUR.beats.find((item) => item.id === 'made-mill-shaft').camera;
  assert.deepEqual(camera.fit, []);
  assert(camera.path.length > 4 && camera.path.every((key) => key.points || (key.aim && key.span)), 'every view stated');
});

test('At rest the model is posed at tour time 0; the looks are copies, and the model\'s own material comes back when the tour lets it go', async () => {
  // Exploring freely during a beat with any channel on, and the end, pose the model at rest (tour time 0). The steel's
  // look is a copy of the model's material, set outright and kept through every beat; the model's own material (the
  // covers, frames, studio and ?story=classic draw it) is never changed, and is put back on dispose.
  const render = await read('project-model-tour-render-20261221.js');
  assert.match(render, /const rest = state\.ended \|\| \(state\.free && \(channelsActive\(state\.t\) \|\| Boolean\(explodeAt\(timeline, state\.t\)\)\)\);/);
  assert.match(render, /applyPose\(renderer, rest \? 0 : wheelAt\(timeline, state\.t\), rest \? 0 : state\.t,/);
  // (merge round: the copy is made by makeLook, from the parts' own material; a deferring rig's welded looks are made
  // again with the weld surface when its deferred parts are built)
  assert.match(render, /const source = named\[0\]\.object\.material, late = /);
  // (wow-20261221: the copying itself is hookedCopy's, which a tour's loaded models share)
  assert.match(render, /const makeLook = \(look, source, weld\) => \{\s+const material = hookedCopy\(source\);/);
  assert.match(render, /function hookedCopy\(source\) \{\s+const material = source\.clone\(\);/);
  assert.match(render, /material\.color\.setRGB\(look\.color, look\.color, look\.color, THREE\.LinearSRGBColorSpace\);/);
  assert.match(render, /material\.roughness = look\.roughness; material\.metalness = look\.metalness;/);
  assert.match(render, /for \(const \[object, material\] of looked\) object\.material = material;/);
  assert.doesNotMatch(render, /gloss/i);
});

test('The shaft\'s lathe: a chuck more than twice the first one (the owner); the cage\'s lathe as it was', () => {
  // 106 mm across (it was 44, 1.75 bar radii; the size is schematic), its jaws still gripping the 25.4 mm bar and its
  // 19.05 mm turned end over 9 mm, and the axis high enough over the ways to clear it
  assert.equal(SHAFT_CHUCK.radius * 2, 106);
  const first = CHUCK_SIZES.shaft('first'), second = CHUCK_SIZES.shaft('second');
  assert(first.R / (12.7 * 1.75) > 2.3 && first.R / (12.7 * 1.75) < 2.5);
  assert.equal(first.grip, 12.7); assert.equal(second.grip, 9.525); assert.equal(first.gripLength, 9); assert.equal(second.gripLength, 9);
  // (steering-process-20261222: the bar has no stub now, the first setup holds it by the collar turned off after the change of ends)
  assert.equal(first.front, 11); assert.equal(second.front, 118.5);
  const cage = CHUCK_SIZES.cage('first');
  assert.equal(cage.R, 38.1 * 1.75); assert.equal(cage.L, 22); assert.equal(cage.grip, 38.1);
  // the saddles are machine parts, on the ways under the shaft's turning tools
  for (const name of ['made-lathe-saddle', 'made-lathe-saddle-2']) assert(MADE_PARTS.machines.includes(name), name);
  // no chip is thrown from behind the jaws of the chuck holding the work
  for (const name of ['made-lathe-shaft', 'made-lathe-cage']) {
    let kept = 0;
    for (let t = beat(name).start; t < beat(name).end; t += 0.1) {
      for (const source of CHIPS.sources(channelsAt(t))) { assert(source.keep, `${name} ${t}: a ${source.kind} source keeps clear of its chuck`); kept++; }
    }
    // (steering-process-20261222: the shaft's outside passes throw their one ribbon, no short chips)
    assert(kept > 6, `${name}: ${kept} sources`);
  }
});
