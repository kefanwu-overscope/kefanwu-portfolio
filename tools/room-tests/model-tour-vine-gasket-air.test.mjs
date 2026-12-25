// The vine robot's gasket and air line (project-model-tour-vine-{fittings,gasket,air}-20261223.js) and their two beats, on the tour's own rig as
// tools/model-tour/vine-gasket-air/sample-tour.js has them: their words against the page's own data, the joint as an exact function of one number, the
// rubber's volume, the screws' turns, the pressures, the tubes' bends, and the meshes. In Node, without a browser. The clearance gate is
// clearance-motion.cjs --vine --tour tools/model-tour/vine-gasket-air/sample-tour.js; the pictures are shoot.cjs beside it.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { buildTimeline, channelAt, stageStrings, tourConflicts } from '../../project-model-tour-20261221.js';
import { TOUR as VINE } from '../../project-model-tour-vineRobot-20261223.js';
import { TOUR, JOINT, AIR, REST } from '../model-tour/vine-gasket-air/sample-tour.js';
import { GASKET, RIDGE, SCREW, PRESSED, EDGE_AT, LID, DEEP, MESHES, GASKET_PLACES, GASKET_INDEX, gasketPoint, jointAt, lightOn, ridge, upperAt, lowerAt } from '../../project-model-tour-vine-gasket-20261223.js';
import { DIALS, SETTINGS, BOARD, TUBE, TURN, bearing, digitsMesh, figuresOf, handleMesh, needleMesh, panelMesh, robotEnd, shownPsi, shadeAt } from '../../project-model-tour-vine-air-20261223.js';
import { tightest } from '../../project-model-tour-vine-fittings-20261223.js';

const FILES = ['project-model-tour-vine-fittings-20261223.js', 'project-model-tour-vine-gasket-20261223.js', 'project-model-tour-vine-air-20261223.js', 'tools/model-tour/vine-gasket-air/sample-tour.js', 'tools/model-tour/vine-gasket-air/shoot.cjs', 'tools/model-tour/VINE-GASKET-AIR-20261223.md'];
const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8'), words = (text) => text.split(/\s+/).filter(Boolean).length;
const timeline = buildTimeline(TOUR), beatOf = (id) => timeline.beats.find((beat) => beat.id === id), MINE = ['gasket', 'air'].map(beatOf);
const channelsAt = (t) => Object.fromEntries(TOUR.rig.channels.map((name) => [name, channelAt(timeline, t, name)])), poseAt = (t) => ({ t, channels: channelsAt(t) });
const along = ({ start, end }, n = 400) => Array.from({ length: n }, (unused, k) => start + (end - start) * (k + 0.5) / n);
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(await read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().toLowerCase();

test('Every word of the two beats is the page\'s own, in one piece, and is there long enough to read', () => {
  const mine = stageStrings({ ...TOUR, beats: TOUR.beats.filter(({ id }) => id === 'gasket' || id === 'air') });
  assert.equal(mine.length, 2 * 2 + 1 + 2 + 5); // (two titles and two lines, the gasket line under a phone picture, two labels and five)
  for (const item of mine) {
    assert(fold(field(item.source)).includes(fold(item.text)), `"${item.text}" is in ${item.source}`);
    assert.doesNotMatch(item.text, /[^\u0000-\u024f\u2000-\u206f\u00d7]/);
  }
  for (const beat of MINE) {
    const [a, b] = beat.caption, count = words(beat.title.text) + words(beat.line.text);
    assert(b - a >= Math.max(4.3, 0.18 * count), `${beat.id}: ${(b - a).toFixed(2)} s for ${count} words`);
    assert(beat.holdTime > a && beat.holdTime < b);
  }
  assert.deepEqual(tourConflicts(timeline), []);
  // (two sets of labels in one beat are never on the stage together: they share their nodes)
  for (const beat of MINE) { const sets = beat.overlays.filter(({ kind }) => kind === 'parts'); sets.forEach((set, k) => { if (!k) return; assert(set.draw[0] > sets[k - 1].out[1]); for (const one of sets) assert(one.hold > one.draw[1] && one.hold < one.out[0]); }); }
});

test('They fit the vine tour: its own channels are kept, the new ones begin and end at rest, and there is room for the parts', () => {
  assert.deepEqual(TOUR.rig.channels, VINE.rig.channels);
  for (const name of Object.keys(REST)) assert(TOUR.rig.channels.includes(name), name);
  for (const beat of MINE) for (const name of TOUR.rig.channels) assert(beat.channels[name]?.length, `${beat.id} keys ${name}`);
  const names = [...VINE.rig.procedural, ...(VINE.assets?.parts || [])].map(({ name }) => name), mine = [...JOINT.parts, ...AIR.parts].map(({ name }) => name);
  assert.equal(new Set(names).size, names.length, 'no two parts of one name'); for (const name of mine) assert(names.includes(name), name);
  assert.equal(mine.length, 8 + 9); assert(names.length + 71 <= 253);
  const away = TOUR.beats.length && poseAt(beatOf('end').start + 0.5);
  for (const name of mine) assert.equal(TOUR.rig.transform({}, away, { name }).visible, false, `${name} is gone when its beat is over`);
});

test('The joint is one number\'s exact function: the lid comes down, the screws run in by a thread\'s pitch a turn, and it is pressed once', () => {
  let last = jointAt(0);
  assert(last.gap > GASKET.free + 1.5 && last.pressed === 0 && last.bulge === 0);
  for (let k = 1; k <= 800; k++) {
    const joint = jointAt(k / 200);
    assert(joint.gap <= last.gap + 1e-12 && joint.seat <= last.seat + 1e-12 && joint.fill >= last.fill - 1e-12, `at ${k / 200} nothing goes back`);
    assert(Math.abs((last.turn - joint.turn) / (2 * Math.PI) * SCREW.pitch - (last.seat - joint.seat)) < 1e-9, 'a turn is a pitch');
    assert(joint.seat >= joint.gap + LID.high - 1e-9, 'the washers never sink into the lid');
    last = joint;
  }
  assert(Math.abs(last.gap - PRESSED) < 1e-12 && PRESSED > 0.85 * GASKET.free && PRESSED < 0.92 * GASKET.free); assert(Math.abs(last.turn) < 1e-9);
  assert(last.fill > 0.97 && last.fill < 1); assert(jointAt(3).fill > 0.6 && jointAt(3).fill < 0.85, 'the last of the valleys fill after the screws have stopped');
  const most = Math.max(...Array.from({ length: 201 }, (unused, k) => jointAt(2 + k / 100).bulge));
  assert(most > 1.3 * last.bulge && most <= 0.2 && last.bulge <= 0.12, 'the edges stay flush, two tenths of a millimetre at the most, and come back a little once the screws have stopped');
  assert.deepEqual(jointAt(2.4), jointAt(2.4)); assert.deepEqual(jointAt(Number.NaN), jointAt(0)); assert.deepEqual(jointAt(9), jointAt(4));
});

test('The rubber keeps its volume while it is pressed, and lies inside both prints\' ridges', () => {
  // (about a point of its back, which is open)
  const volume = (joint) => { const P = GASKET_PLACES.map((place) => gasketPoint(place, joint)); let v = 0; for (let t = 0; t < GASKET_INDEX.length; t += 3) { const [a, b, c] = [P[GASKET_INDEX[t]], P[GASKET_INDEX[t + 1]], P[GASKET_INDEX[t + 2]]].map(([x, y, z]) => [x - 8, y - 1.5, z + DEEP]); v += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
  const free = volume(jointAt(2)), box = GASKET.free * GASKET.wide * DEEP;
  assert(Math.abs(free) > 0.9 * box && Math.abs(free) < box, `${free} of ${box}`);
  for (const [at, near] of [[2.3, 0.03], [2.6, 0.03], [3, 0.03], [3.5, 0.03], [4, 0.015]]) assert(Math.abs(volume(jointAt(at)) / free - 1) < near, `at ${at}: ${volume(jointAt(at)) / free}`);
  for (const at of [2.2, 3, 4]) { const joint = jointAt(at); for (let x = 0; x <= GASKET.wide; x += 0.01) assert(upperAt(x, joint) - lowerAt(x, joint) > 2 && upperAt(x, joint) <= joint.gap + RIDGE.deep * ridge(x) + 1e-9 && lowerAt(x, joint) >= -RIDGE.deep * ridge(x) - 1e-9); }
  // (at rest it lies flat on the ridges' tips, the valleys open; bolted it is in all of them)
  const flat = jointAt(1.5), shut = jointAt(4); let open = 0, left = 0; for (let x = 0; x <= GASKET.wide; x += 0.01) { open = Math.max(open, flat.gap + RIDGE.deep * ridge(x) - upperAt(x, flat)); left = Math.max(left, shut.gap + RIDGE.deep * ridge(x) - upperAt(x, shut)); }
  assert(open > 0.95 * RIDGE.deep && left < 0.08 * RIDGE.deep, `${open}, ${left}`);
  // (and no light comes to it more than a little way in from the cut, so a valley that is open is dark)
  const deep = { side: 1, x: 12, v: 1, z: 2 }; for (const at of [1, 2, 3, 4]) assert(lightOn(deep, jointAt(at)) < 0.4); assert.equal(lightOn({ ...deep, z: 0 }, jointAt(1)), 1);
});

test('The block is a slice of the robot\'s own lid edge and stays in its place: the robot is away while it is looked at, and back before anything of it is opened', () => {
  const gasket = beatOf('gasket'), at = (t) => channelsAt(gasket.start + t), source = TOUR.beats.find(({ id }) => id === 'gasket');
  // (its screw is one of the lid's: the row on the outlet's side, 25.4 mm apart)
  assert(Math.abs((EDGE_AT.screw + 0.4279) / 0.00661 - SCREW.next) < 0.1);
  const home = JOINT.place(JOINT.names.screws[0], 4).position; assert(Math.abs(home[0] - -0.8591) < 0.003 && Math.abs(home[1] - EDGE_AT.screw) < 1e-9, home.join());
  // (nothing of it moves but the joint itself: shut, every part is where it was)
  for (const name of [JOINT.names.lid, JOINT.names.mount, JOINT.names.rim]) assert(Math.hypot(...JOINT.place(name, 0).position.map((v, k) => v - JOINT.place(name, 4).position[k])) / 0.00661 < 3, name);
  // the robot is back, whole, before the block gives its place to the robot's own edge, shut
  const [{ except, in: back }] = source.clear; assert.deepEqual(except, []); let gone = null, going = null;
  for (let t = 0; t < 9; t += 0.005) { const { block, seal } = at(t); if (block < 1 && going === null) { going = t; assert(t >= back[1] && seal > 3.9999); } if (block === 0 && gone === null) gone = t; }
  for (const keys of Object.values(source.explode)) assert(keys[0][0] >= gone, 'the robot is whole until the block is gone');
  // (the camera stands still from before the screws pull until well after they have stopped)
  const path = source.camera.path, still = path.findIndex((key, k) => k && JSON.stringify([key.aim, key.span, key.dir]) === JSON.stringify([path[k - 1].aim, path[k - 1].span, path[k - 1].dir]));
  const seal = source.channels.seal, when = (value) => seal.find(([, v]) => v === value)[0];
  assert(path[still - 1].t < when(2) && path[still].t > when(4) + 0.75); assert(when(3) - when(2) >= 1.25);
});

test('The pressures are the page\'s: the readout goes to its three settings and no further, and no needle passes 1.5 psi of the outlet dial\'s 5', () => {
  const air = beatOf('air'), page = fold(field('caseStudySupplements.vineRobot.sections[0].items[0].value'));
  for (const psi of SETTINGS) assert(page.includes(String(psi)), `${psi} is in "${page}"`);
  assert.deepEqual(DIALS, { first: 30, outlet: 5 }); assert(bearing(0) === -135 && bearing(1) === 135);
  const seen = new Set(); let before = 0;
  for (const t of along(air, 2000)) {
    const { psi, reads: pail, set, stage, feed, flow } = channelsAt(t); assert(set <= 1.5 + 1e-9 && psi <= set + 1e-9 && pail <= psi + 1e-9, 'the outlet follows the handle, and the pail the outlet'); assert(feed <= stage + 1e-9 && stage >= 0 && stage <= 1 && flow >= 0 && flow <= 1);
    assert(pail >= before - 1e-9); before = pail; seen.add(shownPsi(pail));
    const q = AIR.place(AIR.names.needles[1], poseAt(t)).quaternion, turned = 2 * Math.atan2(-q[1], q[3]) * 180 / Math.PI * -1;
    assert(Math.abs(Math.abs(turned) - Math.abs(bearing(psi / 5))) < 1e-6, `its needle: ${turned} for ${psi} psi`);
    const h = AIR.place(AIR.names.handle, poseAt(t)).quaternion; assert(Math.abs(-2 * Math.atan2(h[1], h[3]) * 180 / Math.PI + -TURN * set) < 1e-6 || Math.abs(2 * Math.atan2(h[1], h[3]) * 180 / Math.PI - TURN * set) < 1e-6, 'its handle');
  }
  for (const psi of SETTINGS) assert(seen.has(psi)); assert.equal(Math.max(...seen), 1.5);
  assert.deepEqual(figuresOf(0), [0, 0, 0, 0]); assert.deepEqual(figuresOf(0.5), [0, 5, 0, 0]); assert.deepEqual(figuresOf(1.5), [1, 5, 0, 0]);
});

test('A dial moves only once the air has come to it, and the mark goes the air\'s way, once', () => {
  const air = beatOf('air'), arrived = (k, share = 0) => AIR.flowAt(k, share); let last = -1;
  assert(AIR.whole > 1500 && AIR.whole < 2300);
  for (const t of along(air, 1500)) {
    const { flow, stage, feed, psi, reads: pail } = channelsAt(t); assert(flow >= last - 1e-12); last = flow;
    // (the first dial hangs on a branch: past its own tee, and as far again as the branch is long)
    if (stage > 0.001) assert(flow >= arrived(2, 1), 'the first stage\'s own gauge'); if (feed > 0.001) assert(flow >= arrived(5, 1) + AIR.branch(AIR.aside) - 1e-3, 'the first dial');
    if (psi > 0.001) assert(flow >= arrived(7, 1) - 1e-6, 'the outlet\'s'); if (pail > 0.001) assert(flow >= arrived(AIR.lines.length - 1, 1) - 1e-3, 'the pail');
  }
  // (the tube to the pail is there before the mark comes to it)
  for (const t of along(air, 600)) if (channelsAt(t).flow > AIR.flowAt(AIR.lines.length - 1)) assert(channelsAt(t).hose > 0.99);
  assert.equal(AIR.markAt(0), null); assert.equal(AIR.markAt(1), null); for (let k = 0; k < AIR.lines.length; k++) assert(AIR.markAt(AIR.flowAt(k, 0.5)), `on length ${k}`);
  // (what the tubes look like is a function of the flow alone)
  const tubes = AIR.parts.find(({ name }) => name === AIR.names.tubes), built = tubes.build(), paint = (flow) => { const color = { array: new Float32Array(built.color.length) }; tubes.paint({ channels: { flow } }, { color }); return color.array; };
  const half = paint(0.5); paint(0.9); assert.deepEqual(paint(0.5), half); assert.deepEqual(paint(0), paint(1)); assert.notDeepEqual(half, paint(0));
});

test('The tubes bend no tighter than a semi-stiff one can, and meet their fittings', () => {
  assert(tightest(AIR.last.path) >= 45, `the outlet's: ${tightest(AIR.last.path)}`);
  assert(tightest(AIR.lines[0].path) >= 38, `the supply's, down beside the sheet: ${tightest(AIR.lines[0].path)}`);
  assert(tightest(AIR.sensorTube().path) >= 9, `the sensor's thin one: ${tightest(AIR.sensorTube().path)}`);
  // (three eighths of an inch across up to the reducer, a quarter after it; and the supply's lies on the floor, not under it)
  assert(Math.abs(TUBE.wide - 25.4 * 3 / 16) < 1e-9 && Math.abs(TUBE.thin - 25.4 / 8) < 1e-9); assert(Math.min(...AIR.lines[0].path.map(([, y]) => y)) >= TUBE.wide);
  for (const { path } of AIR.lines) for (let i = 1; i < path.length; i++) assert(Math.hypot(...path[i].map((v, k) => v - path[i - 1][k])) < 80);
  const end = AIR.last.path.at(-1), [a, b] = [AIR.last.path.at(-2), end]; assert(Math.abs(b[1] - a[1]) < 0.3 * Math.abs(b[0] - a[0]), 'level into the port');
});

test('Every solid is closed and the right way out, and nothing is written on anything', async () => {
  for (const [name, make] of [...Object.entries(MESHES).map(([name, build]) => [name, build()]), ['panel', panelMesh()], ['robot end', robotEnd(AIR.from)], ['needle', needleMesh()], ['handle', handleMesh()]]) for (const [k, volume] of make.volumes.entries()) assert(volume > 0, `${name} ${k}: ${volume}`);
  for (const part of [...JOINT.parts, ...AIR.parts].filter(({ build }) => build)) { const mesh = part.build(); assert(mesh.position.every(Number.isFinite) && mesh.index.every((i) => i < mesh.position.length / 3), part.name); assert.equal(mesh.color ? mesh.color.length / (mesh.colorSize || 3) : mesh.position.length / 3, mesh.position.length / 3); }
  const { owner } = digitsMesh(AIR.from); assert.deepEqual([...new Set(owner.map(([k]) => k))], [0, 1, 2, 3]); assert(4 * BOARD.pitch < BOARD.block[0]);
  for (let x = 0; x <= 610; x += 61) for (let y = 0; y <= 610; y += 61) assert(shadeAt(x, y) > 0.4 && shadeAt(x, y) <= 1);
  for (const name of FILES) {
    const source = await read(name);
    assert.doesNotMatch(source, /[A-Z]:[\\/]|docs\.google|drive\.google|Users[\\/]/, `${name}: a private path`); assert.doesNotMatch(source, /[^\u0000-\u024f\u2000-\u206f\u00d7]/, name);
    if (!name.endsWith('.md')) assert.doesNotMatch(source, /\r/);
  }
  for (const name of FILES.slice(0, 3)) assert.doesNotMatch(await read(name), /TextGeometry|FontLoader|fillText|CanvasTexture/, name);
});
