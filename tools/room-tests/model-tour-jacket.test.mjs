// jA/Cket's tour (project-model-tour-jacket-20270113.js): the whole product, then its cooling module: its words against the page's own data, by the path each
// one names; exact seeking both ways; the two results of the thermal model always together; the test's fourteen readings; its marks on
// the parts they speak of; its made parts against the drawing's numbers. Node alone, no browser: tools/hero-tests/model-tour-jacket.test.cjs
// is the Chrome side, tools/model-tour/jacket-tour/clearance.mjs the sweep for parts that touch.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { gunzipSync } from 'node:zlib';
import { buildTimeline, cameraAt, channelAt, lineWeight, captionAt, captionWindows, overlayDraw, beatIndexAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { TOUR, RIG, CUT, CLAMPS, JET, MODULE, screwAt, pairOf } from '../../project-model-tour-jacket-20270113.js';
import { WHOLE, WHOLE_NAMES, RESHAPE, curveNow, CLAMP_BACK } from '../../project-model-tour-jacket-air-20270113.js';
import { BATTERY, HEATER, OPENING, SWELL, ports, hoseCurve, swelling } from '../../project-model-tour-jacket-whole-20270113.js';
import { CAPTION_IN, CAPTION_OUT, CAPTION_STAGGER } from '../../project-model-tour-20261221.js';
import { PARTS, BLOCK, DRAWING, U, place, SIGHT, PROGRAM, cutterAt, WATER, RING_AROUND, ringPoint, PELTIER } from '../../project-model-tour-jacket-kit-20261224.js';
import { clampSolids, CLAMP, turned } from '../../project-model-tour-waterjet-20261223.js';
import { WATERJET_ROOM } from '../../project-model-tour-waterjet-machine-20261223.js';
import * as TOOLS from '../../project-model-tour-jacket-tools-20261224.js';
import * as DATA from '../../project-model-tour-jacket-data-20261224.js';
import * as PAGE from '../jacket-page-20261224/data.mjs';
import * as MODEL from '../jacket-model-20261223/parts.mjs';
import { triangulate } from '../../project-model-tour-solids-20261224.js';
import { readBufferView } from '../../studio-motion-runtime.js';

const root = new URL('../../', import.meta.url), read = (name) => readFile(new URL(name, root), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json')), entry = catalog.projects.jacket, own = /jacket: '(assets\/model-tour\/jacket-whole-20270113\/manifest\.[0-9a-f]{16}\.json)'/.exec(await read('project-case-3d.js'))[1], folder = own.replace(/[^/]+$/, '');
const manifest = JSON.parse(await read(own)), module = JSON.parse(await read(`assets/studio-motion/${entry.manifest}`));
const timeline = buildTimeline(TOUR), beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const flowMarks = () => beatOf('floors').overlays.flatMap((o) => o.items || []).filter((item) => item.label && /L\/min|CFM/.test(item.label.text));
const nodes = new Map(manifest.nodes.map((node) => [node.name, { name: node.name, group: node.group, position: node.transform.position, quaternion: node.transform.quaternion }]));
const made = new Map(RIG.procedural.map((spec) => [spec.name, { name: spec.name, group: spec.group || spec.name, position: [0, 0, 0], quaternion: [0, 0, 0, 1] }]));
const all = [...nodes.values(), ...made.values()], state = RIG.prepare ? RIG.prepare(manifest) : {};
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t, assets: new Set() });
const placeAt = (pose, part) => { const at = RIG.transform(state, pose, part); return !at || at.visible === false ? null : at; };
const words = (text) => text.split(/\s+/).filter(Boolean).length;

const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(await read(name), data, { filename: name });
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : data.window[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase(); // (a shorter phrase of a sentence starts with a capital and ends with a stop, as in steering's tour)

test('The tour is listed with its own file, fourteen steps in two chapters, shorter than before its new order (144.7 s); every caption short, and long enough on the stage to read', async () => {
  assert.equal(TOUR_MODULES.jacket, './project-model-tour-jacket-20270113.js');
  assert.deepEqual(timeline.beats.map((beat) => beat.id), ['whole', 'inside', 'target', 'cooling', 'heat-path', 'paths', 'model', 'floors', 'size', 'cover', 'base', 'seal', 'test', 'status']);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', 9], ['Fabrication', 5]]);
  assert(timeline.duration > 130 && timeline.duration <= 144.7, `${timeline.duration} s`);
  const listed = (await read('case-study.js')).match(/jacket: \{ id: '([^']+)', module: '(\d+)', steps: (\d+), chapters: (\[\[.*?\]\]), subject: '([^']+)', footprint: \{ x0: ([\d.]+), x1: ([\d.]+), y0: ([\d.]+), y1: ([\d.]+) \} \}/);
  assert(listed, 'case-study.js lists the tour');
  assert.deepEqual([listed[1], listed[2], Number(listed[3]), listed[5]], [TOUR.id, '20270113', TOUR.beats.length, TOUR.subject]);
  assert.deepEqual(JSON.parse(listed[4].replaceAll("'", '"')), [['Design', 9], ['Fabrication', 5]]);
  assert.deepEqual(listed.slice(6, 10).map(Number), ['x0', 'x1', 'y0', 'y1'].map((key) => TOUR.footprint[key]));
  for (const beat of timeline.beats) for (const narrow of [false, true]) for (const [k, [a, b]] of captionWindows(beat, narrow).entries()) {
    const said = k && beat.again ? beat.again : beat, line = (narrow && said.phoneLine) || said.line, title = (narrow && said.phoneTitle) || said.title, count = words(title.text) + words(line.text) + words(said.evidence?.text || '');
    // (all of a caption at full strength for 1 s and a third of a second a word: the engine's fades and the lag from line to line left out)
    const whole = b - a - CAPTION_IN - CAPTION_OUT - (said.evidence ? 2 : 1) * CAPTION_STAGGER; assert(whole >= 1 + count / 3 - 1e-9, `${beat.id}: ${whole.toFixed(2)} s for ${count} words`);
    assert(count <= (beat.id === 'model' ? (k ? 20 : 17) : 16), `${beat.id}: ${count} words`);
    assert(a >= beat.start && b <= beat.end, `${beat.id}: its words stay in the beat`);
  }
  assert.deepEqual(tourConflicts(timeline), []);
  assert.deepEqual(TOUR.toolkit.conflicts(timeline), []);
});

test('Every word on the stage is the page\'s own, in the field or the figure it names; no figure that rests on an assumption the page does not name', async () => {
  const strings = stageStrings(TOUR), drawings = new Map();
  assert(strings.length > 50);
  for (const { beat, field: where, text, source } of strings) {
    assert(source, `${beat} ${where}: no source`);
    let page; if (source.endsWith('.svg')) { if (!drawings.has(source)) drawings.set(source, await read(source)); page = drawings.get(source); } else page = field(source);
    assert(typeof page === 'string', `${beat} ${where}: ${source} is not text`);
    assert(fold(page).includes(fold(text)), `${beat} ${where}: "${text}" is not in ${source}`);
  }
  const said = strings.map((s) => s.text).join(' \n ');
  for (const never of [/32\.3/, /34\.4/, /83\.4/, /\b300 W\b(?!.*model)/, /batter(y|ies)(?<!12\sV battery)/i, /\b(Ah|lithium|dakota)\b/i, /reservoir/i, /\btap(ped)?\b/i, /glue|epoxy|paste/i, /\u2197/]) for (const { text, field: where } of strings) if (!/note/.test(where)) assert(!never.test(text), `${where}: ${never}`);
  // The temperature that was read is a surface's, and the lines say whose.
  for (const { text } of strings.filter((s) => s.beat === 'test' && /temperature|\u00b0C at the start/i.test(s.text))) assert(!/\bair\b/i.test(text));
  assert.match(said, /Estimated before the build, for an assumed 103 W of heat/); assert.match(said, /the work of teammates/); assert.match(said, /The goal for the air is still open/);
  assert(!strings.some((s) => s.beat === 'inside' && /\d/.test(s.text) && !/^(The cooling module, a heating module, one )?12 V battery\.?$/.test(s.text)), 'no number of the heater\'s');
  assert.equal(beatOf('floors').phoneLine, undefined, 'a phone keeps "estimated" and "assumed"');
  // The figures drawn beside the parts are the line's own.
  const marks = flowMarks().map((item) => item.label.text);
  assert.deepEqual(marks, ['at least 0.74 L/min', 'at least 37.3 CFM']); for (const text of marks) assert(field(beatOf('floors').line.source).includes(text));
});

test('The thermal model: measured first; both of its results drawn, named and said together, on phones too; the numbers are the page\'s', () => {
  assert.deepEqual(DATA.MODEL_RUNS, PAGE.MODEL_RUNS);
  const beat = beatOf('model'), chart = beat.overlays.find((overlay) => overlay.kind === 'runs');
  assert.deepEqual(chart.runs, PAGE.MODEL_RUNS);
  assert.deepEqual([chart.labels.measured.text, chart.labels.untuned.text, chart.labels.tuned.text], ['Measured', 'Raw model', 'Corrected model']); assert(!stageStrings(TOUR).some(({ text }) => /offset/i.test(text)));
  for (const run of chart.runs) assert.equal((run.untuned - run.correction).toFixed(1), run.tuned.toFixed(1), 'the number beside the arrow is the arrow\'s length');
  assert.match(beat.again.line.text, /^1\.5 to 27°C above the measured maximum\.$/); assert.equal(beat.again.title.text, 'The raw model ran too hot'); assert.match(beat.last.line.text, /chosen by hand\. It was then within 3\.2°C\.$/); assert.equal(beat.last.title.text, 'One fixed correction per run');
  assert.equal(beat.again.phoneLine, undefined, 'a phone keeps both halves');
  assert.equal(chart.ticks.length, 4); assert(!chart.ticks.some((tick) => /250|295|300/.test(tick.text)), 'a group is named by its logged power');
  const drawn = (t, still = false) => { const runs = TOOLS.runsAt(chart, t, still); return Object.fromEntries(['measured', 'untuned', 'tuned'].map((key) => [key, runs.map((run) => run[key])])); };
  let measured = false;
  for (let t = 0; t <= beat.duration; t += 0.02) {
    const now = drawn(t), any = (list) => list.some((v) => v > 0);
    if (any(now.measured)) measured = true;
    if (any(now.untuned) || any(now.tuned)) assert(measured && now.measured.every((v) => v >= 1), 'the measured dots stand first');
    if (any(now.tuned)) assert(now.untuned.every((v) => v >= 1), 'the tuned result never stands without the untuned one');
  }
  const last = drawn(beat.duration - 1); assert([...last.measured, ...last.untuned, ...last.tuned].every((v) => v >= 1), 'all twelve at the end');
  assert([...drawn(0).measured, ...drawn(0).untuned].every((v) => !(v > 0)));
  const still = drawn(beat.hold, true); assert([...still.measured, ...still.untuned, ...still.tuned].every((v) => v >= 1), 'a still picture has all of them');
  // The words that speak of both stand while both are drawn or being drawn.
  const [last0] = beat.captionLast; assert(Math.abs(last0 - beat.start - chart.tuned[0]) < 1, 'and the line about the correction with the arrows');
  const [a] = beat.captionAgain; assert(Math.abs(a - beat.start - chart.untuned[0]) < 1, `the line about the two results starts with them (${(a - beat.start).toFixed(1)} and ${chart.untuned[0]} s)`);
});

test('The curve: the fourteen readings, straight lines, a steady pen, zero on the axis; no line for the goal', () => {
  assert.deepEqual(DATA.TEST_READINGS, PAGE.TEST_READINGS);
  const chart = beatOf('test').overlays.find((overlay) => overlay.kind === 'curve');
  assert.deepEqual(chart.points, PAGE.TEST_READINGS); assert.equal(chart.points.length, 14);
  assert.equal(chart.y.from, 0); assert.deepEqual([chart.x.from, chart.x.to], [0, 6.5]);
  const pen = (t) => TOOLS.penAt(chart, t, false), [t0, t1] = chart.pen, seen = [];
  for (let k = 0; k <= 200; k++) { const t = t0 + (t1 - t0) * k / 200, at = pen(t), minutes = 6.5 * k / 200; assert(Math.abs(at.x - minutes) < 1e-6, 'a steady pen'); const i = Math.min(12, Math.floor(minutes / 0.5)), [x0, y0] = chart.points[i], [x1, y1] = chart.points[i + 1]; assert(Math.abs(at.y - (y0 + (y1 - y0) * (minutes - x0) / (x1 - x0))) < 1e-6, 'straight between the readings'); seen.push(at.y); }
  assert(Math.max(...seen) <= 23 && Math.min(...seen) >= 5.2 - 1e-9);
  assert.equal(TOOLS.penAt(chart, beatOf('test').hold, true).x, 6.5, 'a still picture has the whole curve');
  assert.match(beatOf('test').again.title.text, /heatsink/); assert.equal(beatOf('test').again.evidence.text, 'Measured');
  assert(!JSON.stringify(chart).includes('"20°C'), 'the goal is the air\'s, so it is not on this chart');
});

test('Seeking is exact both ways: forward, back and in any order the same stage; made shapes do not remember', () => {
  const times = Array.from({ length: 130 }, (unused, k) => (k + 0.37) * timeline.duration / 130), specs = RIG.procedural.filter((spec) => spec.positions);
  const kept = new Map(), out = new Map(specs.map((spec) => [spec.name, new Float32Array(3 * spec.vertices)]));
  const sum = (a) => { let h = 0; for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + Math.round(a[i] * 1e5)) | 0; return h; };
  const shot = (t) => {
    const pose = poseAt(t), beat = timeline.beats[beatIndexAt(timeline, t)];
    return JSON.stringify({ parts: all.map((part) => { const at = placeAt(pose, part); return at ? [at.position, at.quaternion, at.opacity ?? 1] : 0; }), veil: all.map((part) => lineWeight(timeline, t, part.name, part.group)), camera: cameraAt(timeline, t), caption: captionAt(timeline, t), drawn: (beat.overlays || []).map((o) => overlayDraw(o, t, beat)),
      shapes: specs.filter((spec) => placeAt(pose, made.get(spec.name))).map((spec) => { const a = out.get(spec.name); spec.positions(pose, a, {}); return sum(a); }) });
  };
  for (const t of times) kept.set(t, shot(t));
  for (const t of [...times].reverse()) assert.equal(shot(t), kept.get(t), `back at ${t.toFixed(2)} s`);
  for (let k = 0; k < times.length; k++) { const t = times[(k * 47) % times.length]; assert.equal(shot(t), kept.get(t), `any order at ${t.toFixed(2)} s`); }
});

test('The first picture and the last are the cover: the whole product closed, every part of it in its own place, nothing else on the stage', () => {
  for (const t of [0, timeline.duration]) {
    const pose = poseAt(t);
    for (const node of nodes.values()) {
      const at = placeAt(pose, node); assert(at, `${node.name} is there at ${t}`);
      assert(Math.hypot(...at.position.map((v, k) => v - node.position[k])) < 1e-9, `${node.name}: in place at ${t}`);
      const dot = Math.abs(at.quaternion.reduce((s, v, k) => s + v * node.quaternion[k], 0)), rotor = /rotor/i.test(node.name);
      if (!rotor) assert(dot > 1 - 1e-9, `${node.name}: turned at ${t}`);
      assert((at.opacity ?? 1) > 0.999); assert.equal(lineWeight(timeline, t, node.name, node.group), 0);
    }
    for (const part of made.values()) assert.equal(placeAt(pose, part), null, `${part.name} at ${t}`);
  }
  const { fan, heatFan } = channelsAt(timeline.duration); for (const turned of [fan, heatFan]) assert(Math.abs(turned - Math.round(turned)) < 1e-6, `the fans stop on whole turns (${turned})`);
  // The cooling module is the published one, part for part, in the same places; round it stands the rest of the product.
  assert.equal(nodes.size, MODULE.length + WHOLE_NAMES.length);
  for (const was of module.nodes) { const now = nodes.get(was.name); assert(now, was.name); assert.deepEqual([now.position, now.quaternion], [was.transform.position, was.transform.quaternion], was.name); }
  // Between its opening and its end the tour is the module's: nothing of the product round it (it fades in the first 0.8 s of the heat path).
  for (const id of ['heat-path', 'paths', 'model', 'floors', 'size', 'cover', 'base', 'seal', 'test']) { const beat = beatOf(id); for (const t of [beat.start + (id === 'heat-path' ? 0.85 : 1e-3), beat.hold + beat.start, beat.end - 1e-3]) { const pose = poseAt(t); for (const name of WHOLE_NAMES) assert.equal(placeAt(pose, nodes.get(name)), null, `${name} in ${id}`); } }
});

test('Nothing jumps: no part of the product moves more than 40 mm in a sixtieth of a second (24 is the fastest hand-over)', () => {
  // (a part is followed at the middle of its box: the module's meshes stand in the module's own axes)
  const middle = new Map(manifest.nodes.map(({ name, geometry: { position: { decode } } }) => [name, decode.offset.map((v, k) => v + decode.scale[k] * 65535 / 2)]));
  const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
  // (what a beat has taken off the stage whole is not there: the earlier layout's parts change places while they are gone)
  const gone = (t, name) => { const beat = timeline.beats[beatIndexAt(timeline, t)], s = t - beat.start; return (beat.clear || []).some(({ parts, out, in: back, floor }) => !(floor > 0.01) && parts?.includes(name) && s >= out[1] && s <= (back ? back[0] : Infinity)); };
  const step = 1 / 60, last = new Map(), loose = /^(Chips|Air|Water|sheet-|Vise|Mill|Parallels)|Seal ring|^(End mill|Tool|Spindle)/;
  let worst = 0;
  for (let t = 0; t <= timeline.duration; t += step) {
    const pose = poseAt(t);
    for (const part of all) {
      const at = gone(t, part.name) ? null : placeAt(pose, part), before = last.get(part.name), here = at && turned(at.quaternion || part.quaternion, middle.get(part.name) || [0, 0, 0]).map((v, k) => v + at.position[k]);
      if (at && before && !loose.test(part.name)) { const d = Math.hypot(...here.map((v, k) => v - before[k])) / U; if (d > worst) worst = d; assert(d < 40, `${part.name} moves ${d.toFixed(0)} mm at ${t.toFixed(2)} s`); }
      last.set(part.name, here);
    }
  }
  assert(worst > 1);
});

test('One camera over every join: a beat starts on the view the last one ended on, on wide stages and on narrow ones', () => {
  // (a key says nothing of its own on a narrow stage unless it has a phoneSpan or a phoneShift: it takes the beat's, so one left out is a jump there only)
  const frame = ({ camera }, narrow) => ({ dir: camera.dir, lens: camera.lens || 0, panel: camera.panel || null, aim: camera.aim || null, fit: camera.fit || [], margin: camera.aim ? null : camera.margin, span: (camera.aim && ((narrow && camera.phoneSpan) || camera.span)) || null, shift: (narrow && camera.phoneShift) || [0, 0], phone: (narrow && camera.phone) || null });
  const views = timeline.beats.map((beat, k) => timeline.cameraTracks[timeline.keyOf[k]].keys.map(({ key, t }) => ({ t, camera: timeline.extraKeys.find((extra) => extra.key === key).camera })));
  for (let k = 1; k < views.length; k++) {
    const [last, first] = [views[k - 1].at(-1), views[k][0]], id = `${timeline.beats[k - 1].id} to ${timeline.beats[k].id}`;
    assert(last.t > timeline.beats[k].start - 0.01 && first.t < timeline.beats[k].start + 0.01, `${id}: a view on each side of the join`);
    for (const narrow of [false, true]) assert.deepEqual(frame(first, narrow), frame(last, narrow), `${id}, ${narrow ? 'narrow' : 'wide'}`);
  }
});

test('Marks lie on what they speak of: the box round the module, the two flows at the pump and the radiator\'s fans, the sight line\'s ring on the fins\' ends', async () => {
  const bytes = gunzipSync(await readFile(new URL(`${folder}${(manifest.geometry?.uri || manifest.buffers?.geometry?.uri || entry.geometry || '').split('/').pop() || (await import('node:fs')).readdirSync(new URL(folder, root)).find((n) => n.startsWith('geometry'))}`, root))), buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const box = (names) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const node of manifest.nodes.filter((n) => names.test(n.name))) { const p = readBufferView(buffer, node.geometry.position); for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k] + node.transform.position[k]; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); } } return { lo, hi }; };
  const inside = ({ lo, hi }, p, slack = 0) => p.every((v, k) => v > lo[k] - slack && v < hi[k] + slack), flows = flowMarks().map((item) => item.points[0]);
  assert(inside(box(/^Pump/), flows[0], 6 * U), 'the water\'s flow stands at the pump'); assert(inside(box(/^Radiator (fan|frame)/), flows[1], 12 * U), 'the air\'s flow stands at the radiator\'s fans');
  // The box of the plan is 350 by 350 by 200 mm, and the module fits it.
  const whole = box(new RegExp(`^(${MODULE.map((name) => name.replace(/[()]/g, '\\$&')).join('|')})$`)), size = whole.hi.map((v, k) => (v - whole.lo[k]) / U).sort((a, b) => a - b); assert(size[0] < 200 && size[1] < 350 && size[2] < 350, `${size.map((v) => v.toFixed(0))} mm`);
  const edges = beatOf('target').overlays.flatMap((o) => o.items || [o]).flatMap((o) => o.points || []), span = [0, 1, 2].map((k) => (Math.max(...edges.map((p) => p[k])) - Math.min(...edges.map((p) => p[k]))) / U).sort((a, b) => a - b);
  span.forEach((v, k) => assert(Math.abs(v - [200, 350, 350][k]) < 0.6, `the box is ${v.toFixed(1)} mm`));
  // The sight line comes to the ring's middle; seen from the thermometer the ring lies on the ends of the heatsink's fins, or between two
  // of them, and nothing of the module stands before it.
  const ring = beatOf('test').overlays.find((o) => o.tone === 'blue').points, line = beatOf('test').overlays.find((o) => o.points?.length === 2).points;
  const middle = [0, 1, 2].map((k) => ring.slice(0, -1).reduce((s, p) => s + p[k], 0) / (ring.length - 1)); assert(Math.hypot(...line[1].map((v, k) => v - middle[k])) < 0.5 * U);
  const meshes = manifest.nodes.filter((n) => MODULE.includes(n.name)).map((n) => ({ name: n.name, p: readBufferView(buffer, n.geometry.position), i: readBufferView(buffer, n.geometry.index), at: n.transform.position }));
  const first = ([x0, y, z]) => { let best = { x: Infinity }; for (const { name, p, i, at } of meshes) for (let f = 0; f < i.length; f += 3) { const [a, b, c] = [0, 1, 2].map((k) => { const o = 3 * i[f + k]; return [p[o] + at[0], p[o + 1] + at[1], p[o + 2] + at[2]]; }), d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]); if (Math.abs(d) < 1e-12) continue; const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / d, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]); if (x > x0 && x < best.x) best = { x, name }; } return best; };
  let on = 0; for (const p of ring.slice(0, -1).filter((unused, k) => k % 3 === 0)) { const hit = first([line[0][0], p[1], p[2]]); assert(hit.x > p[0] - 0.5 * U, `${hit.name} stands before the ring`); if (Math.abs(hit.x - p[0]) < 0.5 * U) { assert.match(hit.name, /^Cold heatsink/); on += 1; } }
  assert(on >= 5, `${on} of 16 points of the ring lie on fins`); assert(SIGHT.lens < SIGHT.fins);
});

test('Names: every part a beat clears, veils or frames exists', () => {
  const known = new Set([...all.map((part) => part.name), ...all.map((part) => part.group)]);
  for (const name of MODULE) assert(known.has(name), name);
  for (const beat of timeline.beats) {
    for (const spec of beat.clear || []) for (const name of spec.parts || spec.except || []) assert(known.has(name), `${beat.id} clears ${name}`);
    for (const spec of beat.lines || []) if (typeof spec !== 'string') for (const name of [...(spec.names || []), ...(spec.except || [])]) assert(known.has(name), `${beat.id} veils ${name}`);
    for (const name of Object.keys(beat.channels || {})) assert(RIG.channels.includes(name), `${beat.id}: ${name}`);
  }
});

test('Made parts keep the shop drawing\'s numbers: block, ports, screws, sixteen channels 6 mm deep, the groove and its ring', () => {
  assert.equal(U, MODEL.U ?? U); assert.equal(DRAWING.channels.count, 16); assert.equal(DRAWING.channels.depth, 6); assert.equal(DRAWING.coverHoles.length, 12); assert.equal(DRAWING.ports.length, 2);
  // The mill's program: both headers done, then channels one after the other from the front until they meet those that are done already, sixteen in all, then the groove, one lap.
  const lanes = []; for (const piece of PROGRAM.pieces.filter((p) => p.axis === 1)) if (lanes.at(-1) !== piece.centre) lanes.push(piece.centre);
  assert.equal(lanes.length + PROGRAM.done, 16); lanes.slice(1).forEach((x, k) => assert(Math.abs(lanes[k] - x - DRAWING.channels.pitch) < 1e-9, 'one after the other'));
  assert.equal(PROGRAM.pieces.filter((p) => p.axis === 1 && p.centre === lanes[0]).length, PROGRAM.passes, 'the first in more passes than one'); assert(PROGRAM.passes > 1);
  const sweeps = PROGRAM.pieces.filter((p) => p.axis === 1); assert(sweeps.every((p) => p.t1 - p.t0 > 0.75), 'no sweep across the picture is fast: the spindle goes with it, and quick ones flicker');
  assert(PROGRAM.pieces.every((p, k, a) => !k || p.t0 >= a[k - 1].t1 - 1e-9), 'one cut at a time'); assert(PROGRAM.lap.t0 >= PROGRAM.pieces.at(-1).t1);
  for (let c = 0; c < PROGRAM.end; c += 0.01) { const a = cutterAt(c), b = cutterAt(c + 0.01); assert(Math.hypot(...a.map((v, k) => v - b[k])) < 9, `the cutter does not jump at ${c.toFixed(2)}`); assert(a[2] <= DRAWING.channels.depth + 1e-9); }
  // The ring: 120 mm inside, 2.5 mm thick, stretched a few percent into the groove's square.
  const free = Math.PI * 122.5; assert(RING_AROUND / free > 1.0 && RING_AROUND / free < 1.05, `${(100 * (RING_AROUND / free - 1)).toFixed(1)} percent`);
  for (let s = 0; s < RING_AROUND; s += 5) { const p = ringPoint(s, { channels: { ringIn: 1, ringUp: 0 } }); assert(Math.max(Math.abs(p.x - (BLOCK.x[0] + 60)), Math.abs(p.z - (BLOCK.z[0] + 60))) < BLOCK.grooveSquare / 2 + 1e-6); }
  // Twelve screws, opposite ones together, none before its turn.
  const order = Array.from({ length: 12 }, (unused, k) => pairOf(k)); for (let pair = 0; pair < 6; pair++) { const [a, b] = order.flatMap((p, k) => (p === pair ? [k] : [])); const [p, q] = [DRAWING.coverHoles[a], DRAWING.coverHoles[b]]; assert(Math.hypot(p[0] + q[0] - 120, p[1] + q[1] - 120) < 0.7, `pair ${pair} faces each other`); }
  assert.equal(screwAt(0, -1).there, false); assert.equal(screwAt(0, 6).up, 0);
  assert(WATER.end > 600 && WATER.end < 720);
});

test('The open Peltier module: the size and the place of the module\'s own, 127 pairs in one line from the red lead to the black, cold below and hot above', () => {
  const { size, y, places } = MODEL.PELTIER, { cells, tabs, block } = PELTIER, away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.deepEqual([...PELTIER.at], places[PELTIER.number - 1]); assert.equal(2 * PELTIER.half, size); assert(PELTIER.y[0] > y[0] && PELTIER.y.at(-1) < y[1] && PELTIER.y.every((v, k, a) => !k || v > a[k - 1]));
  assert.equal(cells.length, 254); assert.equal(new Set([...cells, ...tabs].map((c) => c.map((v) => v.toFixed(2)).join())).size, 256, 'each block and each free place once');
  const line = [tabs[0], ...cells, tabs[1]]; for (let k = 1; k < line.length; k++) assert(Math.abs(away(line[k], line[k - 1]) - 2.4) < 1e-9, `the line goes on to the next place at ${k}`);
  assert(cells.every((c) => c.every((v) => Math.abs(v) + block / 2 < PELTIER.half)));
  // Heat goes up: from the heatsink under the modules to the waterblock over them.
  const beat = beatOf('heat-path'), height = (name) => { const v = PARTS.find((part) => part.name === name).build().position; let sum = 0; for (let k = 2; k < v.length; k += 3) sum += v[k]; return 3 * sum / v.length; };
  assert(height('Open Peltier module: cold plate') < height('Open Peltier module: hot plate')); assert(MODEL.BLOCK.base[0] >= y[1]);
  for (const mark of beat.overlays.filter((o) => o.type === 'arrow')) for (const { from, to } of mark.items) assert(to[2] > from[2]);
  const named = (label) => beat.overlays.find((o) => o.label?.text === label).points[1][2]; assert(named('cold side') < named('hot side'));
});

test('The sheet is held while it is cut: four clamps on its margin, their feet on slats, clear of the head and of the cover', () => {
  assert.equal(CLAMPS.length, 4);
  // How far out the head reaches from the jet, by the height over its end, mm (the kit's own numbers: tools/room-tests/model-tour-waterjet.test.mjs).
  const headOut = (h) => (h < 0 ? 0 : h < 30 ? 4.6 : h < 60 ? 10.5 : h < 92 ? 18 : 19), { middle } = CUT; let least = Infinity;
  const boxes = CLAMPS.flatMap((clamp) => clampSolids(CUT, clamp).map(({ side, half, place }) => { const across = [Math.min(...side.map((p) => p[0])), Math.max(...side.map((p) => p[0]))].flatMap((o) => [-half, half].map((k) => place([o, 0], k))); return { x: [Math.min(...across.map((p) => p[0])), Math.max(...across.map((p) => p[0]))], y: [Math.min(...across.map((p) => p[1])), Math.max(...across.map((p) => p[1]))], high: Math.max(...side.map((p) => p[1])) }; }));
  for (const { at: [x, y], out } of CLAMPS) { assert(WATERJET_ROOM.slats.some((slat) => Math.abs(slat + JET.middle[0] - x) < 0.1), 'a foot stands on nothing'); assert(Math.abs(y) - CLAMP.pad - 1 > CUT.box.y[1] + 5 && Math.sign(y) === out[1], 'a clamp lies on the cover'); }
  for (let t = 0; t < beatOf('cover').duration; t += 0.002) {
    const tip = JET.tipAt(t);
    for (const { x, y, high } of boxes) if (high > tip[2]) least = Math.min(least, Math.hypot(Math.max(x[0] - tip[0], 0, tip[0] - x[1]), Math.max(y[0] - tip[1], 0, tip[1] - y[1])) - headOut(high - tip[2]));
    // (the cover comes up under the head, which is gone from over it or well above)
    const { middle: to, turn } = CUT.pieceAt(t), top = Math.max(...[-60, 60].flatMap((a) => [-60, 60].map((b) => to[2] + turned(turn, [a, b, CUT.thickness / 2])[2])));
    if (to[2] > middle[2] + 1e-6 && Math.abs(tip[0] - to[0]) < 60 + 19 && Math.abs(tip[1] - to[1]) < 60 + 19) assert(tip[2] > top + 2, `the cover meets the head at ${t.toFixed(2)}`);
  }
  assert(least > 2, `the head comes within ${least.toFixed(1)} mm of a clamp`);
});

test('The cover is cut from its sheet along a 120 mm square, its holes there before; the piece that lifts is the cover', () => {
  const [x, y] = [CUT.box.x, CUT.box.y]; assert(Math.abs(x[1] - x[0] - 120) < 1e-6 && Math.abs(y[1] - y[0] - 120) < 1e-6);
  assert.equal(CUT.loops.filter((loop) => loop.kind !== 'outline').length, 14); assert(CUT.loops.filter((loop) => loop.kind !== 'outline').every((loop) => loop.closes === -Infinity), 'the holes are in the sheet already');
  // The hole centres on the sheet and in the block are the same points.
  for (const [k, [dx, dy]] of DRAWING.coverHoles.entries()) { const at = [BLOCK.x[0] + dy + 60, 71.825 - BLOCK.z[0] - dx], off = CUT.loops.filter((loop) => loop.kind !== 'outline').map(({ ring }) => { const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); return Math.hypot(c[0] - at[0], c[1] - at[1]); }); assert(Math.min(...off) < 1e-3, `hole ${k}: ${Math.min(...off)}`); }
  const start = place([-60, BLOCK.cover[1], 71.825]); assert(start.every(Number.isFinite));
});

test('Triangles of a flat face cover it once, over its own points', () => {
  const area = (ring) => ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - u * y) / 2; }, 0), ring = (x, y, r, n) => Array.from({ length: n }, (unused, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]);
  const outline = [[0, 0], [120, 0], [120, 120], [0, 120]], holes = [...DRAWING.coverHoles.map(([a, b]) => ring(a, b, 1.7, 16)), ...DRAWING.ports.map(([a, b]) => ring(a, b, 6.6, 48))], points = [...outline, ...holes.flat()], triangles = triangulate(outline, holes);
  let sum = 0; for (const triangle of triangles) { const one = area(triangle.map((k) => points[k])); assert(one > -1e-9, `a triangle of ${one}`); sum += one; }
  assert(Math.abs(sum - (area(outline) - holes.reduce((s, h) => s + Math.abs(area(h)), 0))) < 1e-6, `${sum} mm2`);
});

test('No name of a maker, a person or a private place in the tour\'s own files', async () => {
  for (const file of ['project-model-tour-jacket-20270113.js', 'project-model-tour-jacket-air-20270113.js', 'project-model-tour-jacket-whole-20270113.js', 'tools/jacket-whole-20270113/parts.mjs', 'tools/jacket-whole-20270113/materials.mjs', 'tools/jacket-whole-20270113/README.md', 'project-model-tour-jacket-kit-20261224.js', 'project-model-tour-jacket-tools-20261224.js', 'project-model-tour-jacket-data-20261224.js', 'project-model-tour-solids-20261224.js', 'tools/model-tour/jacket-tour/shoot.cjs']) {
    const text = await read(file);
    for (const never of [/drive\.google|docs\.google/i, /[\w.]+@[\w.]+\.(com|edu)/, /private\//, /\bhis\b|\bhim\b|\bhers\b/i, /dakota|klein|noctua|arctic|haas|tormach|omax|flow waterjet/i, /[\u4e00-\u9fff]/]) assert(!never.test(text), `${file}: ${never}`);
  }
});

test('Each side is connected before its air runs: hose on both ends, clamps closed, then the fan, the air, the jacket filling; one side at a time', () => {
  for (const [id, side, key, other] of [['cooling', 'cool', 'cold', 'warm'], ['inside', 'warm', 'hot', 'cool']]) {
    const beat = beatOf(id), seen = { on: 0, air: 0, fill: 0 };
    for (let t = beat.start; t < beat.end; t += 1 / 30) {
      const c = channelsAt(t), on = c[`${side}Port`] === 0 && c[`${side}Jacket`] === 0 && c[`${side}Away`] === 0, closed = c[`${side}ClampBag`] === 0 && c[`${side}ClampJacket`] === 0;
      if (on && !seen.on) seen.on = t; if (c[`${side}Air`] > 0 && c[`${side}Run`] > 0) { assert(on && closed, `${id}: air at ${(t - beat.start).toFixed(2)} s`); seen.air ||= t; }
      if (c[`${side}Fill`] > 0) { assert(seen.air); seen.fill ||= t; } assert.equal(c[`${other}Fill`], 0); assert.equal(c[`${other}Run`], 0); assert(!(c.blue > 0 && c.red > 0));
      const curve = curveNow(c, key); if (on) { assert.equal(curve, curveNow(Object.fromEntries(RIG.channels.map((name) => [name, 0])), key)); }
    }
    assert(seen.on && seen.air > seen.on && seen.fill > seen.air, id);
    const end = channelsAt(beat.end - 1e-4); for (const name of ['Air', 'Fill']) assert(end[side + name] < 0.01, `${id}: ${name} is over`);
  }
  const inside = beatOf('inside'), glow = (t) => channelsAt(inside.start + t).glow; assert.equal(glow(5.7), 0); assert(glow(9.2) > 0.5);
});

test('A hose runs from its outlet in the bag to its opening in the jacket; the jacket swells a little, outwards, and not at the back or the openings', () => {
  for (const side of ['cold', 'hot']) {
    const { frames, n } = hoseCurve(side), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
    assert(far(frames[0].o, ports[side].at) < 20); assert(far(frames[n].o, OPENING[side].at) < 20);
  }
  const way = [0, 0, 0]; assert.equal(swelling([-150, 100, -200], 0, 0, way), 0);
  assert.equal(swelling([0, 0, -45], 1, 1, way), 0, 'the back lies on the bag'); assert(swelling(OPENING.cold.at, 1, 1, way) < 1e-9);
  const d = swelling([0, 0, -300], 1, 0, way); assert(d > 5 && d <= SWELL && way[2] < -0.99, 'the front, outwards');
  assert.deepEqual(Object.keys(RESHAPE).sort(), [...WHOLE.shell, ...WHOLE.straps, ...WHOLE.coolHose, ...WHOLE.warmHose].sort()); assert(CLAMP_BACK > 0);
  assert.equal(BATTERY.at.length + HEATER.at.length, 6);
});
