// The vine robot's new tour (project-model-tour-vineRobot-20261223.js), whole: its fourteen beats in their order and two chapters, its words against the
// page's own data and the published analysis, its parts against the robot's new package, its reading times, what is on the stage in every
// beat, its hand-overs, the plate that is cut and then fitted, its end against frame 0, and the page that plays it. In Node,
// without a browser. The clearance gate is tools/model-tour/clearance-motion.cjs --vine; the pictures are tools/model-tour/vine-sample/shoot.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { buildTimeline, cameraAt, channelAt, captionAt, cutTime, explodeAt, explodeOffset, beatIndexAt, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { TOUR, ROBOT, EXPLODE, VINE_RIG, PARTS, MM, CHAMBER_WAY, BAMBOO_WAY, PLATE_WAY, plateAt, FEA, FITTED, REST, JOINT, AIR, LAYOUT } from '../../project-model-tour-vineRobot-20261223.js';
import * as LIVE from '../../project-model-tour-vineRobot-20261221.js';
import { barDown, chamberPress } from '../../project-model-tour-vine-bodies-20261223.js';
import { bambooPress } from '../../project-model-tour-vine-bamboo-20261223.js';
import { PLATE_IN_MODEL, PLATE_THICKNESS } from '../../project-model-tour-vine-plate-20261223.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const manifest = JSON.parse(await read(`assets/studio-motion/${JSON.parse(await read('tools/vine-robot-20261223/current.json')).manifest}`));
const timeline = buildTimeline(TOUR), state = VINE_RIG.prepare(manifest);
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const channelsAt = (t) => Object.fromEntries(VINE_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const files = new Set(Object.keys(TOUR.assets?.files || {}));
const source = new Set(manifest.nodes.map((node) => node.name));
const parts = [...manifest.nodes.map((node) => ({ name: node.name, group: node.group, position: [0, 0, 0], quaternion: [0, 0, 0, 1] })), ...VINE_RIG.procedural, ...(TOUR.assets?.parts || [])];
const placed = (time) => {
  const t = cutTime(timeline, time), pose = Object.assign(VINE_RIG.pose(state, { wheel: 0, channels: channelsAt(t), t, channelsAt, assets: files }), { assets: files });
  return new Map(parts.map((part) => [part.name, VINE_RIG.transform(state, pose, part)]));
};
const shown = (at) => at && at.visible !== false && !(at.opacity <= 0) && !(at.fade?.presence <= 0);
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const during = (id, step = 0.05) => { const { start, end } = beatOf(id); return Array.from({ length: Math.floor((end - start - 0.002) / step) }, (unused, k) => start + 0.002 + k * step); };

const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(await read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();

test('The site plays this tour, on its own package: its module, its model, its steps and chapters as the page writes them first', async () => {
  assert.equal(TOUR_MODULES.vineRobot, './project-model-tour-vineRobot-20261223.js');
  const page = await read('case-study.js'), line = /vineRobot: (\{ id: [^\n]*?\}, solid: true \}),/.exec(page), entry = vm.runInNewContext(`(${line[1]})`);
  assert.deepEqual([entry.id, entry.module, entry.steps, entry.subject], [TOUR.id, '20261223', TOUR.beats.length, TOUR.subject]);
  assert.deepEqual(JSON.parse(JSON.stringify(entry.chapters)), timeline.chapters.map(({ label, first }, k) => [label, (timeline.chapters[k + 1]?.first ?? timeline.beats.length) - first]));
  assert.deepEqual({ ...entry.footprint }, { ...TOUR.footprint });
  const named = JSON.parse(await read('tools/vine-robot-20261223/current.json')).manifest;
  assert((await read('project-case-3d.js')).includes(`vineRobot: 'assets/studio-motion/${named}',`), 'the model the tour is made for');
  assert((await read('project-model-tour-20261221.css')).includes(`data-tour-steps="${TOUR.beats.length}"`), 'the taller caption on phones answers to its number of steps');
  assert(!(await read('project-model-tour-vineRobot-20261223.js')).includes('vineRobot-20261221.js\''), 'and it stands without the live one');
});

test('Its beats in the order they are told, in two chapters, about two minutes long; every caption long enough for its words; no two moves at odds', () => {
  assert.deepEqual(timeline.beats.map(({ id }) => id), ['result', 'goal', 'spool', 'gasket', 'air', 'vessel', 'fea', 'converters', 'bodies', 'waterjet', 'assembly', 'three-chamber', 'bamboo', 'status']);
  assert.deepEqual(timeline.chapters.map(({ label, first }) => [label, timeline.beats[first].id]), [['Design', 'result'], ['Fabrication', 'waterjet']]);
  assert(timeline.duration >= 115 && timeline.duration <= 135, `${timeline.duration.toFixed(2)} s`);
  assert.deepEqual(tourConflicts(timeline), []);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    const longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: caption ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its hold shows the caption whole`);
    // (every channel is keyed from the beat's start to its end, so nothing goes on by itself from one beat to the next)
    for (const name of Object.keys(REST)) { const keys = beat.channels[name]; assert(keys?.length && keys[0][0] === beat.start && keys.at(-1)[0] >= beat.end - 0.0011, `${beat.id} keys ${name}`); }
  }
  // Each has a name of its own on the timeline, two short words at the most.
  const names = timeline.beats.map(({ eyebrow }) => eyebrow); assert.equal(new Set(names).size, names.length); for (const name of names) assert(words(name) <= 2 && name.length <= 14, name);
});

test('Every string on stage is the page\'s own words from the field it names, or the published analysis\'s; in English, with no maker\'s name', () => {
  for (const item of stageStrings(TOUR)) {
    assert.doesNotMatch(item.text, /[^\u0000-\u024f\u2000-\u206f\u00d7]/);
    if (item.source.startsWith('fea:')) { assert(Object.values(FEA.strings).includes(item.text) || item.text === '0', item.text); continue; }
    assert.match(item.source, /^(caseStudyData|projectData|caseStudySupplements)\.vineRobot\./);
    assert(fold(field(item.source)).includes(fold(item.text)), `${item.beat}/${item.field}: "${item.text}" is in ${item.source}`);
  }
  // What the page says was not done is said with what was, and no other pressure or stress is on the stage.
  const all = stageStrings(TOUR).map(({ text }) => text).join(' '); assert.match(all, /not pressure-tested at 5 psi/); assert.match(all, /does not establish physical 5 psi containment/); assert.doesNotMatch(all, /6\.524|0\.2339/);
});

test('The analysis is the published one: its field, legends and signs, on the frame alone, at rest, in the page\'s own light', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(FEA)), JSON.parse(JSON.stringify(LIVE.FEA))); assert.equal(TOUR.field, FEA.field);
  const mine = beatOf('fea'), live = buildTimeline(LIVE.TOUR).beats.find((beat) => beat.field), rel = (beat, value) => value.map((v) => +(v - beat.start).toFixed(4));
  assert.equal(mine.title.text, live.title.text); assert(live.line.text.endsWith(mine.line.text.replace(/^P/, 'p'))); assert.deepEqual(mine.camera.dir, live.camera.dir);
  for (const key of ['sweep', 'stress', 'out']) assert.deepEqual(rel(mine, mine.field[key]), rel(live, live.field[key]), key);
  const labels = (beat) => beat.overlays.filter(({ kind }) => kind !== 'edge').map(({ kind, label, ticks = [], draw, out }) => [kind, label.text, ticks.map(({ text }) => text), rel(beat, draw), rel(beat, out)]); assert.deepEqual(labels(mine), labels(live));
  for (let t = mine.field.sweep[0] - 0.5; t <= mine.field.out[1]; t += 0.05) {
    const now = placed(t), on = [...now].filter(([, at]) => shown(at)).map(([name]) => name);
    assert.deepEqual(on.sort(), [...PARTS.plates, ...PARTS.brackets.filter((name) => !name.startsWith('bracket_screws_')), ...PARTS.connectors, ...PARTS.feet].sort(), `${(t - mine.start).toFixed(2)}`);
    for (const name of on) assert.deepEqual([now.get(name).position, now.get(name).quaternion], [[0, 0, 0], [0, 0, 0, 1]], name);
    const { from, to, u } = cameraAt(timeline, t); assert(from === to || u === 0 || u === 1, 'the camera is still');
  }
});

test('Every robot part it names is in the new package once, and every part of the package is posed by it', () => {
  assert.equal(new Set(ROBOT).size, ROBOT.length);
  assert.deepEqual([...source].filter((name) => !ROBOT.includes(name)), []);
  assert.deepEqual(ROBOT.filter((name) => !source.has(name)), []);
  const moved = Object.values(EXPLODE).flatMap(({ members }) => members.flatMap((member) => member.parts));
  assert.equal(new Set(moved).size, moved.length, 'no part leaves with two groups');
  assert.deepEqual(moved.filter((name) => !source.has(name)), []);
  // (the page: the ring stands behind the pail's flange, so it does not leave upward with the lid)
  assert(EXPLODE.top.members.find((member) => member.parts.includes(PARTS.lidMount[0])).distance < 0);
  assert.equal(new Set(parts.map(({ name }) => name)).size, parts.length); assert(parts.length <= 253, `${parts.length} parts (the renderer's part picker holds 253)`);
});

test('It ends as it began: the camera home, the robot whole, the same parts at the same places; seeks are exact both ways', () => {
  for (const t of [0, timeline.duration]) {
    assert.deepEqual(cameraAt(timeline, t), { from: 0, to: 0, u: 0 });
    assert.equal(captionAt(timeline, t).index, -1);
    assert.equal(explodeAt(timeline, t), null);
    for (const [name, at] of placed(t)) { assert.equal(!!shown(at), ROBOT.includes(name), `${name} at ${t}`); if (shown(at)) assert.deepEqual([at.position, at.quaternion], [[0, 0, 0], [0, 0, 0, 1]], name); }
    for (const [name, value] of Object.entries(REST)) assert.equal(channelAt(timeline, t, name), value, `${name} at ${t}`);
  }
  const at = (t) => ({ channels: channelsAt(t), camera: cameraAt(timeline, t), caption: captionAt(timeline, t), apart: explodeAt(timeline, t)?.key || '' });
  const times = Array.from({ length: 300 }, (unused, i) => (i / 299) * timeline.duration), forward = times.map(at);
  assert.deepEqual([...times].reverse().map(at).reverse(), forward);
});

// What a beat may have on the stage. (The robot's own parts are one thing, the frame, the pail with all that is on it, the bodies on the outlet.)
const SHEETS = /^(cut|steel)-/, REEL = /^tour-reel-/, FRAME = [...PARTS.plates, ...PARTS.brackets, ...PARTS.connectors, ...PARTS.feet], PAIL = ROBOT.filter((name) => !FRAME.includes(name)), JOINTS = JOINT.parts.map(({ name }) => name), AIRS = AIR.parts.map(({ name }) => name);
const CHAMBERS = ['tour-chamber', 'tour-chamber-sheets'], BAMBOOS = ['tour-bamboo', 'tour-bamboo-rods', 'tour-bamboo-strips'], SEALERS = ['tour-sealer-base', 'tour-sealer-arm'];
const kindOf = (name) => (FRAME.includes(name) ? 'frame' : PAIL.includes(name) ? 'pail' : REEL.test(name) ? 'body' : SHEETS.test(name) ? 'sheets' : JOINTS.includes(name) ? 'joint' : AIRS.includes(name) ? 'air' : CHAMBERS.includes(name) ? 'chamber' : BAMBOOS.includes(name) ? 'bamboo' : 'sealer');
const kinds = (t) => new Set([...placed(t)].filter(([, at]) => shown(at)).map(([name]) => kindOf(name)));

test('Where the gaskets show, what is bolted to them lifts off as one piece', () => {
  assert.deepEqual([...TOUR.explode.lid.members[0].parts].sort(), [PARTS.lidScrews, PARTS.motor, PARTS.lid].flat().sort());
  assert.deepEqual([TOUR.explode.lid.members[1].parts, TOUR.explode.spout.members[1].parts], [PARTS.lidGasket, PARTS.outletGasket]);
  // The converter goes off its joint with its screws, its coupling and the body on it, all as far (the bodies' module moves them, and the cloth and the strip behind them follow), and
  // the gasket never catches up with it; the cover's short end is not there as well.
  const beat = beatOf('gasket'), out = (t, name) => { const at = placed(t).get(name), by = explodeOffset(explodeAt(timeline, t), name) || [0, 0, 0]; assert(shown(at), name); return -(at.position[0] + by[0]) / MM; };
  let far = 0;
  for (let t = beat.start + 7.2; t < beat.end; t += 0.05) {
    const own = out(t, PARTS.converter[0]), gasket = out(t, PARTS.outletGasket[0]); far = Math.max(far, own);
    for (const name of [...PARTS.converterScrews, ...PARTS.coupler, 'tour-reel-round']) assert(Math.abs(out(t, name) - own) < 0.01, `${name} ${(t - beat.start).toFixed(2)}`);
    assert(own >= gasket - 1e-9, `${(t - beat.start).toFixed(2)}`); for (const name of PARTS.stub) assert(!shown(placed(t).get(name)), name);
  }
  assert(far > 45 && far < 60, `${far.toFixed(1)} mm`);
});

test('What is on the stage, beat by beat: only what the beat is about', () => {
  const may = { result: ['frame', 'pail'], goal: ['frame', 'pail', 'body'], spool: ['frame', 'pail', 'body'], gasket: ['frame', 'pail', 'body', 'joint'], air: ['frame', 'pail', 'body', 'air'], vessel: ['frame', 'pail', 'body', 'air'], fea: ['frame', 'pail', 'body'], converters: ['pail', 'body'], bodies: ['frame', 'pail', 'body'],
    waterjet: ['sheets'], assembly: ['sheets', 'frame', 'pail', 'body'], 'three-chamber': ['frame', 'pail', 'body', 'chamber', 'sealer'], bamboo: ['chamber', 'bamboo', 'sealer'], status: ['bamboo', 'frame', 'pail', 'body'] };
  for (const { id } of timeline.beats) { const seen = new Set(); for (const t of during(id, 0.1)) for (const kind of kinds(t)) seen.add(kind); assert.deepEqual([...seen].sort(), may[id].sort(), id); }
  // The first vessel is the pail without its frame, the round body wound in on it, and nothing of the air line.
  for (const t of during('vessel', 0.1)) if (t > beatOf('vessel').caption[0] + 0.3) assert.deepEqual([...kinds(t)].sort(), ['body', 'pail']);
  // Wherever the whole robot, or its pail, stands with a body's film at its outlet, that body is on its spool: never a bare shaft (but for the cover's own state).
  // (also as the robot goes for the gaskets and the air line and comes back: `gone`, `there`; the cover's short end stands with the body only while the one takes the other's place)
  for (const id of ['spool', 'gasket', 'air', 'vessel', 'fea', 'assembly', 'three-chamber', 'status']) for (const t of during(id, 0.05)) if (t < beatOf('status').start + 5.4 && kinds(t).has('pail')) {
    const c = channelsAt(t), when = `${id} ${(t - beatOf(id).start).toFixed(2)}`;
    assert(kinds(t).has('body') || c.gone === 1 || c.there < 0.02, `${when}: a bare shaft`); assert(c.stub > 0 || !shown(placed(t).get(PARTS.stub[0])), `${when}: two ends on the outlet`);
  }
  for (const id of ['gasket', 'air']) { const { start, clear } = beatOf(id), c = (t) => channelsAt(start + t); assert.deepEqual([c(clear[0].out[1] + 0.05).there, c(clear[0].in[0] - 0.05).there, c(clear[0].in[1] + 0.01).there], [0, 0, 1], id); }
  // It takes the short end's place, and gives it back, bit by bit and not in one picture: the one is all there before the other starts to go.
  for (const [id, at] of [['goal', 0.4], ['status', 5]]) { const { start, clear } = beatOf(id), c = channelsAt(start + at), [{ parts: ends, out, in: back }] = clear; assert.deepEqual(ends, PARTS.stub); assert(c.stub === 1 && c.there > 0.98 && c.vine === 0, id); const [a, b] = back || out; assert(b - a >= 0.35, id); }
  // Two of the three bodies are never on the outlet at once.
  for (const id of ['goal', 'spool', 'converters', 'bodies', 'status']) for (const t of during(id)) { const on = new Set([...placed(t)].filter(([name, at]) => REEL.test(name) && shown(at)).map(([name]) => /round|chamber|bamboo/.exec(name)[0])); assert(on.size <= 1, `${id} ${(t - beatOf(id).start).toFixed(2)}: ${[...on]}`); }
  // The waterjet beat ends on what was cut, the plate and the three brackets: the machine, the sheets and the bed have left.
  assert.deepEqual([...placed(beatOf('waterjet').end - 0.01)].filter(([, at]) => shown(at)).map(([name]) => name).sort(), ['cut-piece', 'steel-piece-1', 'steel-piece-2', 'steel-piece-3']);
});

test('The hand-overs: nothing jumps from one beat to the next, and what comes or goes does so out of the picture', () => {
  for (const [k, beat] of timeline.beats.entries()) {
    if (!k) continue;
    const before = placed(beat.start - 0.004), after = placed(beat.start + 0.004), was = [...before].filter(([, at]) => shown(at)).map(([name]) => name), is = [...after].filter(([, at]) => shown(at)).map(([name]) => name);
    // (the fabrics' beats have a stage of their own: the robot goes over to it with the view, by one and the same way, and the bamboo body back in the last beat)
    const path = timeline.beats.map(({ camera }) => camera.path || []), way = ['three-chamber', 'status'].includes(beat.id) ? path[k][0].aim.map((v, c) => v - path[k - 1].at(-1).aim[c]) : [0, 0, 0];
    for (const name of was.filter((one) => is.includes(one))) { const a = before.get(name), b = after.get(name), far = Math.hypot(...a.position.map((v, c) => b.position[c] - v - way[c])) / MM; assert(far < 1.5, `${beat.id}: ${name} by ${far.toFixed(2)} mm`); }
    const swaps = { goal: [[], REEL], converters: [/./, /./], waterjet: [/./, SHEETS], assembly: [[], []], status: [[], /./] }[beat.id] || [[], []], allowed = (name, rule) => (Array.isArray(rule) ? rule.includes(name) : rule.test(name));
    assert.deepEqual(was.filter((name) => !is.includes(name) && !allowed(name, swaps[0])), [], `${beat.id}: gone at its start`);
    if (!['fea', 'assembly', 'bamboo', 'three-chamber', 'air'].includes(beat.id)) assert.deepEqual(is.filter((name) => !was.includes(name) && !allowed(name, swaps[1])), [], `${beat.id}: there at its start`);
  }
  // Where a whole thing changes, the one before is out of the picture first and the next one is not in it yet: by how much of its way, 1.8 m (an upright window shows less to
  // either side and a very wide one more; that these are enough is seen in the pictures: no part touches the picture's edge in the frames on either side of the change).
  const far = LAYOUT.UPRIGHT ? { frame: 0.4, whole: 0.7, pail: 0.5, back: 0.7 } : LAYOUT.VERY_WIDE ? { frame: 0.99, whole: 0.99, pail: 0.6, back: 0.9 } : { frame: 0.85, whole: 0.99, pail: 0.5, back: 0.9 };
  const c = (id, time) => channelsAt(beatOf(id).start + time), last = (id) => channelsAt(beatOf(id).end - 0.0006);
  assert(last('fea').frame <= -far.frame && last('fea').pail <= -0.99 && Math.abs(last('bodies').whole) >= far.whole); assert(Math.abs(c('converters', 0.01).pail) > far.pail && c('status', 0.01).whole > far.back);
  // (words under the picture: the panel stands where it is and the view goes to it)
  assert(LAYOUT.STACKED ? c('air', 0.01).panel === 0 : c('air', 0.01).panel > 0.7);
});

test('The plate that was cut is the plate that is fitted: it turns up and stands where the model\'s own is, and changes over to that once the pail is before it; the rest of the frame closes in round the pail', () => {
  const turned = ([x, y, z, w], v) => { const c = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]], d = [y * c[2] - z * c[1], z * c[0] - x * c[2], x * c[1] - y * c[0]]; return v.map((value, k) => value + 2 * (w * c[k] + d[k])); };
  const cut = placed(beatOf('waterjet').end - 0.01).get('cut-piece'), first = plateAt(0).piece;
  assert(Math.hypot(...cut.position.map((v, k) => v - first.position[k])) / MM < 0.5, 'it starts where the jet left it');
  for (let fit = 0; fit < PLATE_WAY.to + 0.2; fit += 0.05) {
    const { piece, robot } = plateAt(fit), { origin, x, y, z } = PLATE_IN_MODEL;
    // (a point of the plate in the plate's own axes, and the same point as the model has it, moved as the model's plate is)
    // (it stands with the face the jet saw toward the pail)
    for (const p of [[0, 0, 0], [140, 90, 3], [-140, 60, -3]]) { const own = turned(piece.quaternion, p.map((v) => v * MM)).map((v, k) => v + piece.position[k]), model = origin.map((v, k) => v + (p[0] * x[k] - p[1] * y[k] - (p[2] + PLATE_THICKNESS) * z[k]) * MM), there = robot ? turned(robot.quaternion, model).map((v, k) => v + robot.position[k]) : model; assert(Math.hypot(...own.map((v, k) => v - there[k])) / MM < 0.05, `${fit.toFixed(2)}`); }
  }
  const { start, end } = beatOf('assembly'), fits = (t) => { const now = placed(t); return FRAME.filter((name) => shown(now.get(name))); };
  let count = 0; for (let t = start + 0.01; t < end; t += 0.05) { const now = placed(t), n = fits(t).length; assert(n >= count, 'none leaves again'); count = n; assert(!(shown(now.get('cut-piece')) && shown(now.get('mat_aero_part_6'))), 'one plate'); }
  const done = placed(end - 0.01); assert.deepEqual(ROBOT.filter((name) => !PARTS.stub.includes(name)).filter((name) => !shown(done.get(name)) || Math.hypot(...done.get(name).position) > 1e-9), [], 'all of it home');
  assert.equal(channelsAt(end - 0.01).fit, FITTED);
});

test('Fabrication, one workpiece at a time: two only while the finished one leaves and the next comes in behind it; the sealer with its work only', () => {
  const groups = { robot: ROBOT, chamber: CHAMBERS, bamboo: BAMBOOS }, leads = { 'three-chamber': ['robot', 1.4], bamboo: ['chamber', 1.4], status: ['bamboo', 1.25] };
  const at = (id, time) => { const now = placed(beatOf(id).start + time); return { on: Object.keys(groups).filter((key) => groups[key].some((name) => shown(now.get(name)))), sealer: shown(now.get('tour-sealer-base')) }; };
  for (const [id, own] of [['three-chamber', 'chamber'], ['bamboo', 'bamboo'], ['status', 'robot']]) for (let t = 0.0005; t < beatOf(id).end - beatOf(id).start - 0.001; t += 0.05) {
    const { on } = at(id, t), [before, until] = leads[id];
    // (each body is out of the picture for an instant in the middle of its beat, where its second line or edge is done)
    const c = channelsAt(beatOf(id).start + t), out = [[CHAMBER_WAY, c.chamberAt], [BAMBOO_WAY, c.bambooAt]].some(([way, place]) => { const k = Object.keys(way).indexOf('away'); return place >= k && place <= k + 1; });
    if (t > until) assert.deepEqual(on, out ? [] : [own], `${id} ${t.toFixed(2)}`); else assert(on.length && on.every((key) => key === own || key === before), `${id} ${t.toFixed(2)}: ${on}`);
  }
  // The sealer comes when its work is there and lies ready, stays for its presses, and is gone before the next thing comes.
  for (const [id, before, times, after] of [['three-chamber', 2.95, [3.6, 5, 6.2, 7.05, 8.7], 9.15], ['bamboo', 3.1, [3.7, 5, 6.2, 6.9], 7.3]]) { assert(!at(id, before).sealer, `${id} ${before}`); for (const time of times) assert(at(id, time).sealer, `${id} ${time}`); assert(!at(id, after).sealer, `${id} ${after}`); }
});

test('No seam makes itself and no body fills by itself: every press has the whole sealer there and the work still under it, and a body fills only on the robot', () => {
  const presses = [];
  for (const id of ['three-chamber', 'bamboo']) for (let t = beatOf(id).start; t < beatOf(id).end; t += 1 / 60) {
    const c = channelsAt(t), press = id === 'bamboo' ? bambooPress(c.bamboo) : chamberPress(c.chamber), place = id === 'bamboo' ? c.bambooAt : c.chamberAt;
    assert(Math.max(c.chamber || 0, c.bamboo || 0) <= 0.8 + 1e-9, 'on the bench nothing is filled');
    if (!press || barDown(press.clock) === 0) continue;
    if (presses.at(-1) !== `${id} ${press.name}`) presses.push(`${id} ${press.name}`);
    assert.equal(c.sealer, 1, `${id} ${press.name}: the sealer is whole`);
    if (barDown(press.clock) > 0.9) assert(Math.abs(place - Math.round(place)) < 0.02, `${id} ${press.name}: the work lies still under the bar (${place.toFixed(3)})`);
  }
  // (each kind of seam once, a long one in its two halves: the owner, 2026-12-24)
  assert.deepEqual(presses, ['three-chamber oneFar', 'three-chamber oneNear', 'three-chamber first', 'bamboo oneFar', 'bamboo oneNear']);
});
