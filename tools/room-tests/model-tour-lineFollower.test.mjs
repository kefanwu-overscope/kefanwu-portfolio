// The line follower's model tour (project-model-tour-lineFollower-20261227.js, its rig, its live drawing and its data): the timeline, its words against the page's own
// data, what the owner said about the two cars and the wing, the recorded run, the first and last picture. In Node without a browser; the Chrome side is
// tools/hero-tests/model-tour-lineFollower.test.cjs, part against part tools/line-follower-20261227/check.mjs.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildTimeline, channelAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { SENSORS, TAPE } from '../../line-follower-frame-20261227.js';
import { CORNER_SEEN, LOG } from '../../project-model-tour-line-data-20261227.js';
import { WORDS } from '../../project-model-tour-line-live-20261227.js';
import { LAP, RIG } from '../../project-model-tour-line-rig-20261227.js';
import { TOUR } from '../../project-model-tour-lineFollower-20261227.js';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n'), PACKAGE = 'assets/studio-motion/line-follower-20270118/';
const file = readdirSync(new URL(PACKAGE, root)).find((f) => f.startsWith('manifest.')), manifest = JSON.parse(read(PACKAGE + file)), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const poseAt = (t) => RIG.pose(state, { channels: Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), t });
const placed = (pose, node) => RIG.transform(state, pose, { name: node.name, group: node.group, position: node.transform.position, quaternion: node.transform.quaternion });
const data = vm.createContext({ window: {} }); for (const f of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(read(f), data, { filename: f });
const roots = data.window, field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null), words = (s) => s.split(/\s+/).filter(Boolean).length;
const strings = [...stageStrings(TOUR), ...Object.entries(WORDS).flatMap(([name, w]) => [w].flat().map((one) => ({ beat: 'live', field: name, ...one })))].filter(({ text }) => typeof text === 'string');

test('Fourteen beats in two chapters, 75 to 97 s; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.lineFollower, './project-model-tour-lineFollower-20261227.js');
  assert.deepEqual(timeline.beats.map((b) => b.id), ['result', 'first', 'second', 'slip', 'ballast', 'sensing', 'pitch', 'power', 'signal', 'steering', 'corner', 'analysis', 'assembly', 'lap']);
  assert.deepEqual(timeline.chapters.map((c) => c.label), ['Design', 'Fabrication']); assert.equal(TOUR.chapters[1].from, 12); assert.ok(timeline.duration >= 75 && timeline.duration <= 97, `${timeline.duration}`);
  const row = /lineFollower: \{ id: 'lineFollower-20261227', module: '20261227', steps: (\d+), chapters: (\[\[.*?\]\])/.exec(read('case-study.js')); assert.equal(+row[1], 14); assert.match(row[2], /'Design', 12.*'Fabrication', 2/);
  for (const beat of TOUR.beats) { const n = words(beat.line.text) + words(beat.title.text), [a, b] = beat.caption; assert.ok(b - a >= 0.17 * n, `${beat.id}: ${(b - a).toFixed(1)} s for ${n} words`); assert.ok(b <= beat.duration && beat.hold > a && beat.hold < b, beat.id); }
});

test('Every sentence on stage is the page\'s own, from the field it names', () => {
  let checked = 0; const flat = (s) => String(s).replace(/\s+/g, ' ');
  for (const { beat, field: at, text, source } of strings) { if (!/^(caseStudyData|projectData|caseStudySupplements)\./.test(source || '')) continue; checked++; assert.match(source, /^\w+\.lineFollower\./); const whole = flat(field(source)); assert.ok(whole.toLowerCase().includes(flat(text).toLowerCase().replace(/[.]$/, '')), `${beat}/${at}: "${text}" is in ${source}`); }
  assert.ok(checked >= 28, `${checked}`);
});

test('What the owner said: two generations in two weeks, 284 g only without the wing, the wing solid and ballast only, never a wing that works in air', () => {
  const page = JSON.stringify([roots.caseStudyData.lineFollower, roots.projectData.lineFollower, roots.caseStudySupplements.lineFollower].map((one) => JSON.parse(JSON.stringify(one, (key, value) => (key === 'detailParagraphs' ? undefined : value)))));
  assert.match(page, /We built two generations in two weeks, and the second is much lighter\./); assert.match(page, /The wing is ballast only and has no aerodynamic effect\./); assert.match(page, /about 35 g, printed in PETG at 100% infill/);
  const all = `${strings.map((s) => s.text).join(' ')} ${page}`; assert.doesNotMatch(all, /downforce|airflow|spoiler|\bdrag\b|319|\b(?:his|her|he|she)\b/i);
  // (one note names a photograph by its caption) wherever else the page gives 284 g or 33.6 % it says that it was before the ballast
  const texts = []; JSON.parse(page, (key, value) => { if (typeof value === 'string') texts.push(value); return value; });
  for (const text of texts) if (text !== '33.6%' && !/build captioned 284 g/.test(text) && /284 g|33\.6%/.test(text)) assert.match(text, /before (the|its) tail (wing|ballast)/i, text);
  // the scale: 284 g with the wing away, and the wing on in no moment in which the scale stands
  for (let t = 0; t <= timeline.duration; t += 1 / 30) { const c = (name) => channelAt(timeline, t, name); if (c('scale') > 0.02 && c('reading') > 0.02 && c('first') < 0.5) assert.ok(c('wing') < 0.02, `${t.toFixed(2)} s: the wing on the scale`); }
});

test('Fourteen sensors 8 mm apart in two arrays; the recorded commands stay as logged; the clock runs to 18 s', () => {
  assert.equal(SENSORS.length, 14); assert.equal(TAPE, 20); for (const i of [1, 5, 8, 13]) assert.ok(Math.abs(SENSORS[i - 1][0] - SENSORS[i][0] - 8) < 0.01);
  assert.equal(LAP, 18); assert.ok(LOG.length > 60 && LOG[0][0] === 0); for (const [at, seen, left, right] of LOG) { assert.ok(at >= 0 && at <= 5000 && seen >= 0 && seen < 2 ** 14); assert.ok(Math.abs(left) <= 255 && Math.abs(right) <= 255); }
  assert.deepEqual([...new Set(CORNER_SEEN.map((row) => row[4]))].sort(), [0, 1, 2, 3], 'ordinary law and the three fixed steps');
});

test('The first picture is the cover and the last one too, and everything is found where it is stored', () => {
  for (const t of [0, timeline.duration]) { const pose = poseAt(t); for (const node of manifest.nodes) { const at = placed(pose, node); assert.equal(at.visible !== false, node.visible, node.name); if (node.visible) node.transform.position.forEach((v, k) => assert.ok(Math.abs(at.position[k] - v) < 1e-6, node.name)); } }
  assert.deepEqual(tourConflicts(timeline), []);
  assert.ok(existsSync(new URL('assets/model-tour/line-follower-fea-20261227/side-load-field.bin.gz', root)));
  assert.match(read('project-case-3d.js'), new RegExp(`lineFollower: '${PACKAGE}${file.replaceAll('.', '\\.')}'`));
  const row = /lineFollower: \['(\w+)', (\d), 'home-(\d+)'\]/.exec(read('project-motion-arrival.js')), arrival = JSON.parse(read(`assets/detail-drawing-home-${row[3]}/provenance${row[3] === '20261227' ? '' : '-lineFollower'}.json`)).projects.lineFollower; assert.ok(JSON.stringify(arrival).includes(row[1])); assert.equal(+row[2], 5);
});
