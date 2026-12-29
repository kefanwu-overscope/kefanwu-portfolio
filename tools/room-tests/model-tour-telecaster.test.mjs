// The guitar's model tour (project-model-tour-telecaster-20270119.js, its rig and its live drawing): the timeline, its words against the page's
// own data, what the owner said about the build, the order of the making, the first and last picture. In Node without a browser; the Chrome side is
// tools/hero-tests/model-tour-telecaster.test.cjs, part against part tools/telecaster-20261229/check.mjs.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildTimeline, channelAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { BORES, HOLD_SCREWS, POCKETS, PREDRILLED, SCALE, STRIP, STRIPS, STRIP_FROM, UNIT, fretAt, wayAt } from '../../telecaster-frame-20261229.js';
import { GROUP } from '../../project-model-tour-tele-data-20261229.js';
import { FAR, JOBS, PRE, RIG, WAY_ROUND, boredAt, cutterAt } from '../../project-model-tour-tele-rig-20270119.js';
import { TOUR } from '../../project-model-tour-telecaster-20270119.js';
import { readPackage } from '../brake-front-20261223/check.mjs';
import { CENTRE, UNITS_PER_MM } from '../brake-front-20261223/parts.mjs';
import { circle, extrude } from '../scanner-20261223/mesh.mjs';
import { guardFaults } from '../telecaster-20261229/guard.mjs';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n'), PACKAGE = 'assets/studio-motion/telecaster-20270120/';
const file = readdirSync(new URL(PACKAGE, root)).find((f) => f.startsWith('manifest.')), manifest = JSON.parse(read(PACKAGE + file)), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const channels = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => RIG.pose(state, { channels: channels(t), t });
const placed = (pose, node) => RIG.transform(state, pose, { name: node.name, group: node.group, position: node.transform.position, quaternion: node.transform.quaternion });
const data = vm.createContext({ window: {} }); for (const f of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(read(f), data, { filename: f });
const roots = data.window, field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key) => value?.[key], roots);
const strings = stageStrings(TOUR).filter(({ text }) => typeof text === 'string'), words = (s) => s.split(/\s+/).length, span = (id) => timeline.beats.find((b) => b.id === id);

test('Two chapters, fifteen steps, every caption long enough to read', () => {
  assert.equal(TOUR_MODULES.telecaster, './project-model-tour-telecaster-20270119.js');
  assert.deepEqual(timeline.beats.map((b) => b.id), ['result', 'layout', 'frets', 'pickups', 'joint', 'wiring', 'strips', 'predrill', 'glue', 'router', 'template', 'sanding', 'finish', 'fitting', 'strung']);
  assert.deepEqual(timeline.chapters.map((c) => c.label), ['Design', 'Fabrication']); assert.equal(TOUR.chapters[1].from, 6); assert.ok(timeline.duration >= 90 && timeline.duration <= 116, `${timeline.duration}`);
  const row = /telecaster: \{ id: 'telecaster-20270119', module: '20270119', steps: (\d+), chapters: (\[\[.*?\]\])/.exec(read('case-study.js')); assert.equal(+row[1], 15); assert.match(row[2], /'Design', 6.*'Fabrication', 9/);
  for (const beat of TOUR.beats) { const n = words(beat.line.text) + words(beat.title.text), [a, b] = beat.caption; assert.ok(b - a >= 0.17 * n, `${beat.id}: ${(b - a).toFixed(1)} s for ${n} words`); assert.ok(b <= beat.duration && beat.hold > a && beat.hold < b, beat.id); }
});

test('Every sentence on stage is the page\'s own, from the field it names', () => {
  let checked = 0; const flat = (s) => String(s).replace(/\s+/g, ' ');
  for (const { beat, field: at, text, source } of strings) { assert.doesNotMatch(text, /[^\x20-\x7e]/, text); if (!/^(caseStudyData|projectData|caseStudySupplements)\./.test(source || '')) continue; checked++; assert.match(source, /^\w+\.telecaster\./); const whole = flat(field(source)); assert.ok(whole.toLowerCase().includes(flat(text).toLowerCase().replace(/[.]$/, '')), `${beat}/${at}: "${text}" is in ${source}`); }
  assert.ok(checked >= 28, `${checked}`);
});

test('What the owner said: a bought neck, a sealer under the white, spray cans, their own templates, the inner wire holes before the glue-up and only the jack hole with the template, no figure for the scale', () => {
  const page = JSON.stringify([roots.caseStudyData.telecaster, roots.projectData.telecaster, roots.caseStudySupplements.telecaster].map((one) => JSON.parse(JSON.stringify(one, (key, value) => (key === 'detailParagraphs' ? undefined : value))))), all = `${strings.map((s) => s.text).join(' ')} ${page}`;
  assert.match(page, /The neck was bought finished\./); assert.match(page, /I sprayed a brown sealer on the bare walnut, primed and sanded it, then built up white coats from spray cans\./); assert.match(page, /I laser-cut a template to check the routed pockets and to place the output-jack hole in the side\./);
  assert.match(page, /I drilled the inner wire holes in the strips before the glue-up, because a drill could not reach them afterward\.(?:.{0,8})Then I screwed the board down at its four corners, and a ShopBot CNC router cut the pockets, the front wire slot, and the outline\./);
  assert.doesNotMatch(all, /25\.5|holes drilled by hand|holes drilled from the side|647|(?:made|carved|shaped|built) the neck|\b(?:his|her|he|she)\b/i);
  assert.match(page, /Walnut\./); assert.match(page, /solo build/);
});

test('The making in its order: strips, the inner wire holes in them, glue, pockets before the outline, the holes with the template, sealer, primer, sanding, white, then the hardware', () => {
  assert.equal(STRIPS, 17); assert.equal(HOLD_SCREWS.length, 4); assert.ok(JOBS.every((j) => j.to < WAY_ROUND[0])); assert.deepEqual(JOBS.map((j) => j.name).sort(), ['neck', ...Object.keys(POCKETS)].sort());
  const first = (name, test_, from = span('strips').start + 0.9) => { for (let t = from; t <= timeline.duration; t += 1 / 60) if (test_(channelAt(timeline, t, name))) return t; return NaN; };
  const order = [first('order', (v) => v > 0.99), first('pre', (v) => v >= PRE.middle.to, span('predrill').start + 0.05), first('glue', (v) => v > 0.99), first('grip', (v) => v > 0.99), first('scrape', (v) => v > 0.9), first('cut', (v) => v > JOBS[0].from && v < 50), first('cut', (v) => v > WAY_ROUND[1] && v < 50), first('template', (v) => v > 0.99), first('ways', (v) => v === 1), first('holes', (v) => v === 1), first('round', (v) => v > 0.99), first('brown', (v) => v === FAR), first('primer', (v) => v === FAR), first('white', (v) => v === FAR), first('kit', (v) => v === 1), first('strung', (v) => v > 0.99)];
  order.forEach((t, i) => assert.ok(Number.isFinite(t) && (i === 0 || t > order[i - 1]), `step ${i}: ${order.map((v) => v.toFixed(1))}`));
  for (let t = 1.9; t < WAY_ROUND[1]; t += 0.05) assert.ok(cutterAt(t).at.every(Number.isFinite));
  // the body and the strips are never in the picture together (the finished one leaves while the first strips are still far out at the side), and no bore shows in the wood before it is drilled
  for (let t = 0; t <= timeline.duration; t += 0.1) { const pose = poseAt(t), there = (name) => placed(pose, manifest.nodes.find((n) => n.name === name)).visible; if (there('body')) for (const n of [17, 5, 10, 1]) { const at = placed(pose, manifest.nodes.find((own) => own.name === `strip_${String(n).padStart(2, '0')}`)); assert.ok(at.visible === false || at.position[0] > 300 * UNIT, `${t}`); } if (t > span('router').start + 0.1 && channelAt(timeline, t, 'ways') === 0) assert.ok(there('plug_jack'), `${t}`); }
});

test('The inner ways lie in the strips the drill goes through, open one after the other and stay open; the jack\'s way waits for the template', () => {
  for (const [key, strips] of PREDRILLED) { const { from, to } = BORES[key]; for (const n of strips) { const hi = STRIP_FROM - STRIP * (n - 1), lo = hi - STRIP; assert.ok(from[1] < hi && to[1] > lo, `${key} ${n}`); assert.ok(Number.isFinite(wayAt(BORES[key], lo))); } strips.slice(1).forEach((n, i) => assert.equal(n, strips[i] - 1)); assert.ok(boredAt(key, strips[0], PRE[key].to) && !boredAt(key, strips[0], PRE[key].from)); }
  const shown = (t, name) => placed(poseAt(t), manifest.nodes.find((n) => n.name === name)).visible, before = span('predrill').start + 0.5, caps = manifest.nodes.filter((n) => n.name.startsWith('whole_')).map((n) => n.name); assert.equal(caps.length, 8);
  for (const name of caps) { assert.ok(shown(before, name), name); assert.ok(!shown(span('glue').start + 0.2, name), name); }
  assert.ok(!manifest.nodes.some((n) => n.name === 'plug_ways' && n.visible)); const drill = span('template'); for (const name of ['plug_ways', 'plug_jack']) assert.ok(shown(drill.start + 0.2, name) && !shown(drill.start + drill.duration - 0.2, name), name);
});

test('Frets by the rule: the 12th halves the string, each leaves the same share', () => {
  assert.ok(Math.abs(fretAt(12) - SCALE / 2) < 1e-9); for (let n = 1; n < 22; n++) assert.ok(Math.abs(fretAt(n + 1) / fretAt(n) - 2 ** (-1 / 12)) < 1e-12);
});

test('The switch as on a common Telecaster: toward the neck while the neck pickup is explained, toward the bridge for the bridge pickup and in every other step, the same lean both ways', () => {
  const lever = manifest.nodes.find((n) => n.name === 'lever'), beat = span('pickups'), at = (s) => (s * 0.93) + beat.start, value = (t) => channelAt(timeline, t, 'lever');
  // (the lever's lean in degrees, plus toward the neck: as drawn, and turned about the strings' cross axis)
  const drawn = -Math.atan2(9.5, 26) * 180 / Math.PI, lean = (t) => { const [, y, , w] = placed(poseAt(t), lever).quaternion || [0, 0, 0, 1]; return drawn + 2 * Math.atan2(y, w) * 180 / Math.PI; };
  for (let t = 0; t <= timeline.duration; t += 1 / 30) if (t < beat.start || t > beat.start + beat.duration) assert.ok(Math.abs(lean(t) - drawn) < 1e-6, `${t}`);
  const { draw, out } = beat.overlays.find((own) => own.kind === 'guitar'), first = at(1.2), back = at(5.0), done = at(5.4);
  assert.ok(first <= draw[0] && first < beat.start + beat.duration * 0.15, 'over at the neck before the swing is drawn');
  for (let t = first; t <= back; t += 0.05) assert.ok(Math.abs(lean(t) + drawn) < 0.05, `neck ${t}: ${lean(t)}`);
  for (let t = done; t <= out[1]; t += 0.05) assert.ok(Math.abs(lean(t) - drawn) < 0.05, `bridge ${t}: ${lean(t)}`);
  for (let t = beat.start; t < beat.start + beat.duration; t += 1 / 60) assert.ok(Math.abs(value(t + 1 / 60) - value(t)) < 0.13, `no jump at ${t}`);
  assert.match(read('project-model-tour-tele-live-20270119.js'), /chosen = 1 - smooth\(c\.lever\)/);
  // its foot turns about one place: it stays inside the slot of the control plate
  for (const a of [0, 0.35, 0.7]) { const across = 7.4 * Math.tan(drawn * Math.PI / 180 + a); assert.ok(Math.abs(across) < 7); }
});

test('The first picture is the cover and the last one too, and the pose is the time\'s alone', () => {
  for (const t of [0, timeline.duration]) { const pose = poseAt(t); for (const node of manifest.nodes) { const at = placed(pose, node); assert.equal(at.visible !== false, node.visible, node.name); if (node.visible) node.transform.position.forEach((v, k) => assert.ok(Math.abs(at.position[k] - v) < 1e-6, node.name)); } }
  assert.deepEqual(manifest.nodes.filter((n) => GROUP[n.name] !== n.group), []);
  const keys = []; for (let t = 0; t < timeline.duration; t += 0.37) keys.push([t, poseAt(t).key]); for (const [t, key] of keys.reverse()) assert.equal(poseAt(t).key, key);
  assert.deepEqual(tourConflicts(timeline), []);
  assert.match(read('project-case-3d.js'), new RegExp(`telecaster: '${PACKAGE}${file.replaceAll('.', '\\.')}'`));
});

test('The pickguard follows the body\'s waist: its own triangles lie inside the body\'s edge and cover the drawn sheet, no more; the package of 2027-01-18, whose waist was filled, is caught; and a hole on a sheet\'s edge stops a build', () => {
  const partsOf = (path) => readPackage(fileURLToPath(new URL(path, root))).parts.map((part) => ({ ...part, position: part.position.map((v, i) => (v * UNITS_PER_MM + CENTRE[i % 3]) / UNIT) }));
  assert.ok(read('project-case-3d.js').includes(`telecaster: '${PACKAGE}${file}'`)); assert.equal(readdirSync(new URL(PACKAGE, root)).filter((f) => f.startsWith('manifest.')).length, 1);
  const { wrong, figures } = guardFaults(partsOf(PACKAGE + file)); assert.deepEqual(wrong, []); assert.ok(figures.guard_white.inside > 3.5, `${figures.guard_white.inside}`);
  const before = guardFaults(partsOf('assets/studio-motion/telecaster-20270118/manifest.459e9e074678c6c3.json')).wrong.join('; '); assert.match(before, /guard: 8\.\d mm out over the body's edge/); assert.match(before, /guard: its faces cover 26202 and 26202 mm2/);
  const sheet = [[0, 0], [60, 0], [60, 40], [30, 25], [0, 40]]; assert.ok(extrude(sheet, [circle(10, 10, 2, 12)], 0, 1).index.length);
  for (const [x, y] of [[30, 24], [30, 34], [59.5, 10]]) assert.throws(() => extrude(sheet, [circle(x, y, 2, 12)], 0, 1), /touches its outline or lies outside it/, `${x}, ${y}`);
  assert.throws(() => extrude([[0, 0], [10, 0], [0, 10], [10, 10], [12, 5]], [], 0, 1), /covers/);
});
