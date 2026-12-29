// Pool Sniper's model tour (project-model-tour-pool-20261229.js, its rig, its making scenes and its live drawing): the timeline, its words against the page's own
// data, what the owner said about how the launcher was made and works, the mechanism's own order, the first and last picture. In Node without a browser; the Chrome
// side is tools/hero-tests/model-tour-pool.test.cjs, part against part tools/pool-20261229/check.mjs.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildTimeline, channelAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { clearing, FRONT, FULL, HOOK, LINKS, PINION, TEETH, TUBE, turnOf } from '../../pool-frame-20261229.js';
import { LATHE, radiusAt, toolTip } from '../../project-model-tour-pool-making-20261229.js';
import { WORDS } from '../../project-model-tour-pool-live-20261229.js';
import { mechanism, RIG, SCENE } from '../../project-model-tour-pool-rig-20261229.js';
import { TOUR } from '../../project-model-tour-pool-20261229.js';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n'), PACKAGE = 'assets/studio-motion/pool-20270118/';
const file = readdirSync(new URL(PACKAGE, root)).find((f) => f.startsWith('manifest.')), manifest = JSON.parse(read(PACKAGE + file)), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const channelsAt = (t) => Object.fromEntries(RIG.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => RIG.pose(state, { channels: channelsAt(t), t });
const placed = (pose, node) => RIG.transform(state, pose, { name: node.name, group: node.group, position: node.transform.position, quaternion: node.transform.quaternion });
const data = vm.createContext({ window: {} }); for (const f of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js']) vm.runInContext(read(f), data, { filename: f });
const roots = data.window, field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null), words = (s) => s.split(/\s+/).filter(Boolean).length;
const live = Object.values(WORDS).flat().map((one) => ({ beat: 'live', field: 'word', text: one.text ?? one }));
const strings = [...stageStrings(TOUR), ...live].filter(({ text }) => typeof text === 'string');
const scenes = (visit) => { for (let t = 0; t <= timeline.duration; t += 1 / 60) visit(channelsAt(t), t); };

test('Fourteen beats in two chapters, 98 to 112 s; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.pool, './project-model-tour-pool-20261229.js');
  assert.deepEqual(timeline.beats.map((b) => b.id), ['goal', 'package', 'drive', 'tubing', 'hook', 'shots', 'laser', 'plasma', 'waterjet', 'cover', 'cue', 'base', 'assembly', 'shot']);
  assert.deepEqual(timeline.chapters.map((c) => c.label), ['Design', 'Fabrication']); assert.equal(TOUR.chapters[1].from, 7); assert.ok(timeline.duration >= 98 && timeline.duration <= 112, `${timeline.duration}`);
  const row = /pool: \{ id: 'pool-20261229', module: '20261229', steps: (\d+), chapters: (\[\[.*?\]\])/.exec(read('case-study.js')); assert.equal(+row[1], 14); assert.match(row[2], /'Design', 7.*'Fabrication', 7/);
  for (const beat of TOUR.beats) { const n = words(beat.line.text) + words(beat.title.text), [a, b] = beat.caption; assert.ok(b - a >= 0.17 * n, `${beat.id}: ${(b - a).toFixed(1)} s for ${n} words`); assert.ok(b <= beat.duration && beat.hold > a && beat.hold < b, beat.id); }
});

test('Tour quotes match their source fields, including the recorded pre-test Result wording', () => {
  let checked = 0; const flat = (s) => String(s).replace(/\s+/g, ' ');
  const result = JSON.parse(read('tools/readability-tests/approved-edits-20270101-pool.json')).edits.find(e => e.path.join('.') === 'caseStudyData.pool.summary.1.1');
  for (const { beat, field: at, text, source } of strings) {
    if (!/^(caseStudyData|projectData|caseStudySupplements)\./.test(source || '')) continue;
    checked++; assert.match(source, /^\w+\.pool\./);
    if (beat === 'shot' && source === 'caseStudyData.pool.summary[1][1]') {
      // The owner kept the tour verbatim when the summary gained the pool-room observations.
      assert.equal(text, result.from);
      assert.equal(field(source), result.value);
      assert.ok(result.value.startsWith(text.replace('cue-loading and release mechanism', 'launcher')));
    } else assert.ok(flat(field(source)).toLowerCase().includes(flat(text).toLowerCase().replace(/[.]$/, '')), `${beat}/${at}: "${text}" is in ${source}`);
  }
  assert.ok(checked >= 28, `${checked}`);
});

test('What the owner said: no test-fit prototypes; the cue turned from solid bar, its base machined aluminum and held by epoxy alone, steel top, clear acrylic side, aluminum side cut by water', () => {
  const texts = []; for (const one of [roots.caseStudyData.pool, roots.projectData.pool, roots.caseStudySupplements.pool]) JSON.parse(JSON.stringify(one, (key, value) => (key === 'detailParagraphs' ? undefined : value)), (key, value) => { if (typeof value === 'string') texts.push(value); return value; });
  const page = texts.join('\n'), stage = strings.map((s) => s.text).join('\n'), all = `${page}\n${stage}`;
  assert.match(page, /I turned the cue from solid 6061 aluminum on a lathe\. Keeping one diameter from end to end was the challenge\./); assert.match(page, /I machined the aluminum cue base on a conversational mill\./); assert.match(page, /Epoxy alone holds the cue in its base\./);
  assert.match(page, /The steel top was bent from sheet; the clear side is laser-cut acrylic\./); assert.match(page, /Both ends of the surgical tubing are fixed in the front plate\./); assert.match(page, /The rack stays back until the motor runs it forward/);
  assert.doesNotMatch(all, /press[- ]?fit|tailstock|far end|no support|test[- ]fit|two prototypes|sliding trigger selects|trigger position sets|\b(?:his|her|he|she)\b/i); for (const text of texts) { if (/6061/.test(text)) assert.match(text, /cue/i, text); if (/PETG/.test(text)) assert.doesNotMatch(text, /cue base/i, text); }
  assert.doesNotMatch(stage, /\d\s?(?:N\b|lbf?\b|J\b|m\/s|mph)/, 'no force, energy or speed is claimed');
});

test('The mechanism: the hook leaves the bar before the cue is fired, the rack stays back until the cue lies still, and only then comes for it', () => {
  let shots = 0, before = null;
  scenes((c, t) => {
    if (![SCENE.launcher].includes(Math.round(c.scene))) { before = null; return; }
    const m = mechanism(c); assert.ok(m.cue >= FRONT - 1e-6 && m.rack <= FULL.rack + 1e-6, `${t.toFixed(2)}`);
    if (before) { const forward = (before.cue - m.cue) * 60; if (forward > 250) { shots++; assert.ok(Math.abs(m.rack - before.rack) < 0.4, `${t.toFixed(2)} s: the rack stays where it is while the cue goes`); assert.ok(m.latch > clearing(m.rack + HOOK - m.cue) - 0.02, `${t.toFixed(2)} s: the hook is out of the bar's way`); } }
    before = m;
  });
  assert.ok(shots > 6, `${shots} frames of a cue in flight`);
  assert.ok(Math.abs(turnOf(0) - turnOf(2 * Math.PI * PINION.radius) - 2 * Math.PI) < 1e-9, 'the rack rolls on the pinion'); assert.equal(TEETH.rack / TEETH.motor, 2); assert.equal(LINKS % 2, 0);
  assert.equal(TUBE.levels.length, 2);
});

test('The bar in the lathe: a centre holds its far end and turns with it, one cut leaves one diameter, and the tool stands off before the next picture', () => {
  assert.equal(radiusAt(0, 100), LATHE.raw); for (const x of [30, 90, LATHE.long - 1]) assert.equal(radiusAt(1, x), LATHE.last); assert.equal(radiusAt(0.5, LATHE.long - 1), LATHE.last); assert.equal(radiusAt(0.5, 30), LATHE.raw);
  const node = (name) => manifest.nodes.find((n) => n.name === name), cue = timeline.beats.find((b) => b.id === 'cue'); let first = null, turned = 0, cutting = 0;
  for (let t = cue.start + 0.5; t < cue.start + cue.duration - 0.1; t += 0.05) { const pose = poseAt(t), c = channelsAt(t), centre = placed(pose, node('live_centre')), stock = placed(pose, node('tailstock')); if (Math.round(c.scene) !== SCENE.lathe) continue; assert.ok(centre.visible && stock.visible, `${t}`); first ??= centre; centre.position.forEach((v, k) => assert.ok(Math.abs(v - first.position[k]) < 1e-9)); if (Math.abs(centre.quaternion[0] - first.quaternion[0]) > 0.01) turned++; if (c.turn > 0 && c.turn < 1) { cutting++; assert.equal(c.back, 0); } }
  assert.ok(turned > 20 && cutting > 20, `${turned} ${cutting}`); assert.ok(toolTip(0)[0] > toolTip(1)[0]);
});

test('The first picture is the cover and the last one too, and everything is found where it is stored', () => {
  for (const t of [0, timeline.duration]) { const pose = poseAt(t); for (const node of manifest.nodes) { const at = placed(pose, node); assert.equal(at.visible !== false, node.visible !== false, `${t}: ${node.name}`); if (node.visible !== false) node.transform.position.forEach((v, k) => assert.ok(Math.abs(at.position[k] - v) < 1e-6, node.name)); } }
  assert.deepEqual(tourConflicts(timeline), []);
  assert.match(read('project-case-3d.js'), new RegExp(`pool: '${PACKAGE}${file.replaceAll('.', '\\.')}'`));
  const row = /pool: \['(\w+)', (\d), 'home-(\d+)'\]/.exec(read('project-motion-arrival.js')), arrival = JSON.parse(read(`assets/detail-drawing-home-${row[3]}/provenance${row[3] === '20261229' ? '' : '-pool'}.json`)).projects.pool; assert.ok(arrival.dir.includes(row[1])); assert.equal(+row[2], arrival.steps);
  assert.match(arrival.model, row[3] === '20261229' ? /pool-20261229\/manifest\.1219c67db0452c4b\.json/ : /pool-20270118\/manifest\.\w{16}\.json/); // (the first line picture was drawn from the package before this one; what it shows is the same, node by node: tools/pool-20261229/README.md)
});

test('an early seek finishes a partially prepared milling path exactly', async () => {
  const file = '../../project-model-tour-pool-making-20261229.js';
  const direct = await import(file + '?direct'), idle = await import(file + '?idle');
  assert.equal(direct.prepareMill(), false);
  const first = direct.mill();
  let steps = 0;
  while (!idle.prepareMill()) assert.ok(++steps < 10000);
  const other = idle.mill();
  assert.ok(steps > 1);
  assert.equal(direct.prepareMill(), true);
  assert.strictEqual(first, direct.mill());
  assert.deepEqual(first.times, other.times);
  assert.deepEqual(first.order, other.order);
  for (let i = 0; i <= 250; i++) assert.deepEqual(first.tool(i / 250), other.tool(i / 250));
});
