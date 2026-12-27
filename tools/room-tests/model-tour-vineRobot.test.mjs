// The vine everting robot's model tour, v2 (project-model-tour-vineRobot-20261221.js) on the shared engine
// (project-model-tour-20261221.js): its timeline and rig (the exploded view, the reinforcement off and on,
// the converter swaps, the bodies' eversion), its words against the page's own data, its modelled bodies
// against the recorded evidence, its parts against the model, and the engine's wait for a required motion
// (no tour needs one now; the engine keeps it) — in Node without a browser. The Chrome side is
// tools/hero-tests/model-tour-vineRobot.test.cjs; the clearance gate is tools/model-tour/clearance-motion.cjs --rig.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile, stat } from 'node:fs/promises';
import {
  buildTimeline, cameraAt, wheelAt, channelAt, lineWeight, captionAt, overlayDraw, beatIndexAt, stageStrings, homeFit, fieldAt, TOUR_MODULES, MOTION_CAP,
} from '../../project-model-tour-20261221.js';
import {
  TOUR, PARTS, VINE, FEA, REINFORCEMENT, MM, BODIES, SECTIONS, SEAM_COLUMNS, OUTLET, CONVERTER, DISPLAY_LENGTH, ROD_COUNT,
  VINE_RIG, ASSEMBLIES, MOVES, assemblyState, bodyPositions, rodPositions, converterGeometry, BODY_VERTICES, GROWN, bodyColors,
} from '../../project-model-tour-vineRobot-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const catalog = JSON.parse(await read('assets/studio-motion/index.json'));
const manifest = JSON.parse(await read(`assets/studio-motion/${catalog.projects.vineRobot.manifest}`));
const timeline = buildTimeline(TOUR);
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id);
const sourceNames = new Set(manifest.nodes.map((node) => node.name));
const tourNames = new Set(VINE_RIG.procedural.map((spec) => spec.name));
const names = new Set([...sourceNames, ...tourNames]);
const groupOf = new Map([...manifest.nodes.map((node) => [node.name, node.group]), ...[...tourNames].map((name) => [name, name])]);
const allParts = [...names];
const state = VINE_RIG.prepare(manifest);
const channelsAt = (t) => Object.fromEntries(VINE_RIG.channels.map((name) => [name, channelAt(timeline, t, name)]));
const poseAt = (t) => VINE_RIG.pose(state, { wheel: 0, channels: channelsAt(t) });
const placement = (t) => { const pose = poseAt(t); return allParts.map((name) => [name, VINE_RIG.offsetOf(pose, name).map((v) => +v.toFixed(9)), VINE_RIG.visibleOf(pose, name)]); };

const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(await read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
const words = (text) => text.split(/\s+/).filter(Boolean).length;

function snapshot(t) {
  const beat = timeline.beats[beatIndexAt(timeline, t)];
  return { camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t), caption: captionAt(timeline, t),
    weights: allParts.map((name) => lineWeight(timeline, t, name, groupOf.get(name))),
    overlays: (beat.overlays || []).map((overlay) => overlayDraw(overlay, t, beat)), field: fieldAt(timeline, t) };
}

test('The earlier vine robot tour (20261221; the site plays the one of 20261223): nine beats; every caption on screen long enough for its words', () => {
  assert.equal(TOUR.key, 'vineRobot');
  assert.deepEqual(timeline.beats.map((beat) => beat.id), ['result', 'goal', 'requirements', 'build', 'test', 'fea', 'outlet', 'bodies', 'status']);
  assert.deepEqual(timeline.beats.map((beat) => beat.eyebrow), ['Result', 'Goal', 'Requirements', 'Build', 'Iteration', 'Analysis', 'Decisions', 'Validation', 'Status']);
  // 83.3 s (fix2: the Iteration beat 0.5 s longer, its words after the falling reinforcement has left the stage).
  assert(Math.abs(timeline.duration - 83.3) < 1e-9, `${timeline.duration}`);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption;
    // At least 4.3 s, and at least 0.18 s a word (title and the longer of its wide and phone lines): steering v2's
    // slowest pace is 0.173 s a word (its requirements beat, 24 words in 4.15 s).
    const longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: caption ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its hold shows the caption whole`);
    if (beat.leader) assert(beat.leaderIn >= (beat.travel ? beat.travel[1] : a), `${beat.id}: the leader waits for the camera`);
    if (beat.travel) assert(a >= beat.travel[0] + 0.5 * (beat.travel[1] - beat.travel[0]), `${beat.id}: caption late in the travel`);
  }
  // The tour poses everything itself: the published 8 MB eversion motion is never fetched, and nothing waits for it.
  assert.equal(TOUR.sourceMotion, false);
  assert.equal(TOUR.motion, undefined);
  assert.equal(TOUR.rig, VINE_RIG);
  assert.deepEqual([...VINE_RIG.channels], ['explode', 'cage', 'swap', 'grow']);
  assert.deepEqual(timeline.pose, [], 'no primary (wheel) channel');
});

test('Nothing moves while the camera moves; a body grows only when seated, and never under pressure words', () => {
  const step = 0.002;
  let moves = 0;
  for (let t = 0; t <= timeline.duration; t += step) {
    const a = channelsAt(t), b = channelsAt(t + step);
    for (const name of VINE_RIG.channels) assert(a[name] >= -1e-9 && a[name] <= (name === 'swap' ? 3 : 1) + 1e-9, `${name} ${a[name]} at ${t}`);
    const moving = VINE_RIG.channels.filter((name) => Math.abs(b[name] - a[name]) > 1e-12);
    if (!moving.length) continue;
    moves++;
    for (const at of [t, t + step]) { const c = cameraAt(timeline, at); assert(c.from === c.to || c.u === 0 || c.u === 1, `camera moves while ${moving} moves at ${at.toFixed(3)} s`); }
    // A swap happens with every body retracted; growth only with a converter seated.
    if (moving.includes('swap')) assert.equal(a.grow, 0, `a body is out during a swap at ${t.toFixed(3)}`);
    if (moving.includes('grow')) assert(Number.isInteger(a.swap) && Number.isInteger(b.swap), `growth mid-swap at ${t.toFixed(3)}`);
    if (moving.includes('grow')) {
      const caption = captionAt(timeline, t);
      if (caption.index >= 0) { const beat = timeline.beats[caption.index]; assert(!/psi|kPa|pressure/i.test(`${beat.title.text} ${beat.line.text}`), `${beat.id}: a body grows under pressure words`); }
    }
  }
  assert(moves > 1000);
  const at = (id) => channelsAt(beatOf(id).holdTime);
  assert.deepEqual(at('result'), { explode: 0, cage: 0, swap: 0, grow: 1 });
  assert.deepEqual(at('build'), { explode: 1, cage: 0, swap: 0, grow: 0 });
  assert.deepEqual(at('test'), { explode: 0, cage: 1, swap: 0, grow: 0 });
  assert.deepEqual(at('fea'), { explode: 0, cage: 0, swap: 0, grow: 0 });
  assert.deepEqual(at('outlet'), { explode: 0, cage: 0, swap: 1, grow: 1 });
  assert.deepEqual(at('bodies'), { explode: 0, cage: 0, swap: 2, grow: 1 });
  assert.deepEqual(at('status'), { explode: 0, cage: 0, swap: 3, grow: 0 });
});

test('The end is frame 0: the cover pose, every part placed and shown as at the start, all at full shade; seeks are exact', () => {
  for (const t of [0, timeline.duration]) {
    const s = snapshot(t);
    assert.deepEqual(s.camera, { from: 0, to: 0, u: 0 });
    assert(s.weights.every((weight) => weight === 0));
    assert.equal(s.caption.index, -1);
    assert(s.overlays.every((drawn) => drawn === 0));
  }
  assert.deepEqual(placement(0), placement(timeline.duration), 'swap 3 is the circular converter seated again');
  assert.equal(timeline.keyOf.at(-1), 0);
  // At frame 0 the published stub is shown and none of the tour's own parts is (the cover's pixels).
  for (const [name, offset, shown] of placement(0)) {
    if (shown) assert.deepEqual(offset, [0, 0, 0], name);
    assert.equal(shown, !['tour-converter-partitioned', 'tour-converter-stick', 'tour-vine-circular', 'tour-vine-partitioned', 'tour-vine-stick', 'tour-vine-stick-rods'].includes(name), name);
  }
  const times = Array.from({ length: 400 }, (_, i) => (i / 399) * timeline.duration);
  const forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
  let previous = snapshot(0);
  for (let t = 0.004; t <= timeline.duration; t += 0.004) {
    const now = snapshot(t);
    for (const name of VINE_RIG.channels) assert(Math.abs(now.channels[name] - previous.channels[name]) < 0.02, `${name} jumps at ${t}`);
    now.weights.forEach((weight, i) => assert(Math.abs(weight - previous.weights[i]) < 0.05, `part ${allParts[i]} jumps at ${t}`));
    previous = now;
  }
});

test('Every string on stage is the page\'s own words from the field it names; tags are the check rows\' own; 5 psi is never a test result', () => {
  const strings = stageStrings(TOUR);
  assert(strings.length >= 25);
  for (const item of strings) {
    if (item.source.startsWith('fea:')) continue; // the field's own legend and drafting: checked against its provenance below
    const source = field(item.source);
    assert.equal(typeof source, 'string', `${item.beat}/${item.field}: ${item.source} resolves`);
    // (this earlier tour names the fields of its day; what the 2026-12-27 copy took off the page stands in the record)
    const kept = JSON.stringify([field('caseStudySupplements.vineRobot.sections'), field('projectData.vineRobot.details')]);
    assert(fold(source).includes(fold(item.text)) || fold(kept).includes(fold(item.text)), `${item.beat}/${item.field}: "${item.text}" is in ${item.source}`);
  }
  for (const beat of TOUR.beats) if (beat.evidence) assert.match(beat.evidence.source, /^caseStudyData\.vineRobot\.engineering\.checks\[\d\]\[3\]$/, `${beat.id}: its tag is a check row's own`);
  for (const item of strings) if (!item.source.startsWith('fea:')) assert.match(item.source, /^(caseStudyData|projectData|caseStudySupplements)\.vineRobot\./);
  const all = strings.map((item) => item.text).join(' ') + ' ' + TOUR.beats.map((beat) => beat.eyebrow).join(' ');
  assert(!/[↗↖↘↙]/.test(all), 'no diagonal arrows');
  assert(!/[一-鿿]/.test(all), 'English only');
  for (const item of strings) if (/(^|[^\d.])5 psi/.test(item.text)) assert(/design|not pressure-tested|does not establish physical 5 psi containment/i.test(item.text), `${item.beat}/${item.field}: "${item.text}"`);
  const status = beatOf('status');
  for (const variant of [status.line, status.phoneLine || status.line]) assert(variant.text.includes('not pressure-tested at 5 psi'), 'the status says it in every layout');
  const test = beatOf('test');
  assert.equal(test.line.text, 'First vessel held 1.2 psi with substantial deformation.');
  assert.equal(test.phoneLine, undefined, 'one line in every layout');
  const fea = beatOf('fea');
  assert.equal(fea.title.text, 'Reinforcement FEA');
  // The saved study's numbers (the owner's choice), never the earlier unsaved run's; no material, yield margin or weakest region.
  for (const variant of [fea.line, fea.phoneLine]) {
    assert.match(variant.text, /^FEA at 500 lbf per face predicts 1\.475 mm displacement and 119\.5 MPa peak stress/);
    assert(!/6\.524|0\.2339|6\.5 mm|0\.234 GPa|yield|weakest|A36|6061/.test(variant.text), variant.text);
  }
  assert.match(fea.line.text, /; it does not establish physical 5 psi containment\.$/);
  // The page's own FEA statements carry the same numbers (detailParagraphs excepted, kept byte for byte).
  for (const path of ['projectData.vineRobot.highlights[5]', 'projectData.vineRobot.details[3].points[3]', 'caseStudyData.vineRobot.engineering.checks[0][2]', 'projectData.vineRobot.gallery[7].caption', 'projectData.vineRobot.gallery[8].caption']) {
    assert(!/6\.524|0\.2339|6\.5 mm|0\.234 GPa|yield/.test(field(path)), path);
    assert(/1\.475 mm|119\.5 MPa/.test(field(path)), path);
  }
  assert.equal(roots.projectData.vineRobot.gallery[7].src, 'assets/vine-fea-saved-20261205/vine-fea-displacement.webp');
  assert.equal(roots.projectData.vineRobot.gallery[8].src, 'assets/vine-fea-saved-20261205/vine-fea-von-mises.webp');
  // The exploded view's labels: six parts on wide stages, the four marked phone on narrow ones.
  const labels = beatOf('build').overlays.find((overlay) => overlay.kind === 'parts').items;
  assert.deepEqual(labels.map((item) => item.label.text), ['Lid assembly', 'Internal spool', 'C-shaped A36 brackets', '6061-T6 plates', '19 L polypropylene pail', 'Cross-section converter']);
  assert.equal(labels.filter((item) => item.phone).length, 4);
});

test('The modelled bodies match the recorded evidence: heights, perimeters, chambers, rods, collars', () => {
  const mm = (units) => units / MM;
  const across = (section) => mm(section[0] + section[SECTIONS.circular.length / 2]); // section width along source y (0 and 180 degrees)
  const along = (section) => mm(section[section.length / 4] + section[3 * section.length / 4]); // along source z (90 and 270 degrees)
  // Unloaded reference heights (projectData.vineRobot.details[4].points[1]): the width across in the upright model.
  assert(Math.abs(across(SECTIONS.circular) - 105) < 0.2);
  assert(Math.abs(across(SECTIONS.partitioned) - 80) < 0.2);
  assert(Math.abs(across(SECTIONS.stick) - 82) < 0.2);
  assert.match(field('projectData.vineRobot.details[4].points[1]'), /105 mm for the circular body, 80 mm for the three-chamber partitioned body and 82 mm for the stick-reinforced body/);
  // Three chambers (two internal walls): three equal lobes, 160 mm long (the CAD collar is 6.25 in, 158.75 mm, outside).
  assert(Math.abs(along(SECTIONS.partitioned) - 160) < 0.3);
  assert(Math.abs(160 - 6.25 * 25.4) < 1.5);
  // The perimeter of every body within the 571 mm the vessel accepts (projectData.vineRobot.details[0].points[1]).
  const perimeter = (section) => { let total = 0; const n = section.length; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * (i + 1) / n;
    total += Math.hypot(Math.cos(b) * section[(i + 1) % n] - Math.cos(a) * section[i], Math.sin(b) * section[(i + 1) % n] - Math.sin(a) * section[i]); } return mm(total); };
  for (const key of ['circular', 'partitioned', 'stick']) assert(perimeter(SECTIONS[key]) <= 571.5, `${key}: ${perimeter(SECTIONS[key]).toFixed(1)} mm`);
  assert(Math.abs(perimeter(SECTIONS.stick) - 571) < 2, 'the stick-reinforced body at the limit (schematic)');
  assert.match(field('projectData.vineRobot.details[0].points[1]'), /571 mm \(22\.5 in\) body circumference/);
  // The seams sit where two lobes meet.
  for (const column of SEAM_COLUMNS) { const a = 2 * Math.PI * column / SECTIONS.partitioned.length, r = SECTIONS.partitioned[column];
    const u = Math.cos(a) * r / MM, v = Math.sin(a) * r / MM; assert(Math.abs(Math.hypot(u, Math.abs(v) - 40) - 40) < 0.5 && Math.abs(Math.hypot(u, v) - 40) < 0.5, `seam ${column}`); }
  // Bamboo rods 6 mm across (the material test's 5.79-6.33 mm diameters); none past the grown body.
  assert(BODIES.stick.rodDiameterMm >= 5.79 && BODIES.stick.rodDiameterMm <= 6.33);
  const rods = rodPositions(1), tipX = CONVERTER.collarTip - DISPLAY_LENGTH;
  for (let v = 0; v < rods.length / 3; v++) assert(rods[3 * v] >= tipX - 1e-6, 'a rod past the tip');
  assert(ROD_COUNT >= 10);
  // Growth 0: no body (the circular converter shows the published stub instead).
  for (const key of ['circular', 'partitioned', 'stick']) { const p = bodyPositions(key, 0); const xs = new Set(); for (let v = 0; v < BODY_VERTICES; v++) xs.add(p[3 * v].toFixed(6)); assert.equal(xs.size, 1, `${key}: collapsed at 0`); }
  for (const key of ['circular', 'partitioned', 'stick']) assert(GROWN[key].every((point) => point.every(Number.isFinite)));
  // The three-partition collar from the owner's CAD (Converter_3partition: 6.25 x 3.5 in outside, 5.75 x 3 in inside).
  const g = converterGeometry('partitioned');
  let zMin = Infinity, zMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (let v = 0; v < g.position.length / 3; v++) if (g.position[3 * v] <= CONVERTER.collarTip + 1e-9) { zMin = Math.min(zMin, g.position[3 * v + 2]); zMax = Math.max(zMax, g.position[3 * v + 2]); yMin = Math.min(yMin, g.position[3 * v + 1]); yMax = Math.max(yMax, g.position[3 * v + 1]); }
  assert(Math.abs(mm(zMax - zMin) - 6.25 * 25.4) < 0.5 && Math.abs(mm(yMax - yMin) - 3.5 * 25.4) < 0.5, 'collar outside');
  assert(Math.abs(mm(SECTIONS.partitionedStart[0] + SECTIONS.partitionedStart[72]) - 3 * 25.4) < 0.3, 'collar inside 3 in');
  // The scale: the plates' recorded sizes in the package (back 152 x 292 mm, bottom 206 x 249 mm).
  const back = 1.0072 / 152, bottom = 1.3598 / 206;
  assert(Math.abs(MM - back) / MM < 0.01 && Math.abs(MM - bottom) / MM < 0.01);
});

// fix2 VV-5: no body appears or leaves as a full section in one frame; the grown bodies are unchanged.
test('Bodies come out continuously: the partitioned and stick-reinforced bodies grow from a point at the mouth; the circular one takes over in the stub\'s rolled shape; seams stop before the tip', () => {
  const reach = (key, g) => { const p = bodyPositions(key, g); let r = 0; const mouth = CONVERTER.collarTip;
    for (let v = 0; v < BODY_VERTICES; v++) r = Math.max(r, Math.hypot(p[3 * v] - mouth, p[3 * v + 1] - OUTLET.y, p[3 * v + 2] - OUTLET.z)); return r; };
  for (const key of ['partitioned', 'stick']) {
    assert(reach(key, 1e-5) < 0.001, `${key}: a point at first (${reach(key, 1e-5)})`);
    // Small steps of growth move the surface by small amounts (no one-step cap): sampled finely over the first 20 %.
    let previous = bodyPositions(key, 0);
    for (let g = 0.0005; g <= 0.2 + 1e-9; g += 0.0005) {
      const now = bodyPositions(key, g);
      let step = 0; for (let i = 0; i < now.length; i++) step = Math.max(step, Math.abs(now[i] - previous[i]));
      assert(step < 0.02, `${key}: the surface jumps ${step.toFixed(4)} units at growth ${g.toFixed(4)}`);
      previous = now;
    }
    // The rods move with the bubble (no rod stands off the body while it is small).
    if (key === 'stick') { const rods = rodPositions(1e-4); for (let v = 0; v < rods.length / 3; v++) assert(Math.hypot(rods[3 * v] - CONVERTER.collarTip, rods[3 * v + 1] - OUTLET.y, rods[3 * v + 2] - OUTLET.z) < 0.01, 'a rod far from a tiny body'); }
  }
  // The circular body: the stub's shape at first (fix2/d/tools/stubgeo.mjs: outer wall at the stub's radius,
  // 0.165 units out of the coupler, a rolled end, an inner return of radius 0.09 into the coupler), then it
  // unrolls into its dome by 12 % of its growth, every step small.
  const start = bodyPositions('circular', 1e-7), ring = (p, j) => ({ x: OUTLET.couplerMouth - p[3 * j * SECTIONS.circular.length], r: Math.hypot(p[3 * j * SECTIONS.circular.length + 1] - OUTLET.y, p[3 * j * SECTIONS.circular.length + 2] - OUTLET.z) });
  let out = -Infinity, inner = Infinity;
  for (let j = 0; j < 60; j++) { const q = ring(start, j); out = Math.max(out, q.x); if (j >= 55) inner = Math.min(inner, q.r); }
  assert(Math.abs(out - 0.165) < 1e-4, `the stub's length (${out})`);
  assert(Math.abs(ring(start, 0).r - OUTLET.stubRadius) < 1e-4 && Math.abs(inner - 0.09) < 1e-4, 'its wall and inner return');
  assert(OUTLET.couplerMouth - start[start.length - 3] < 0, 'its end is open into the coupler (the apex inside it)');
  let previous = bodyPositions('circular', 1e-7);
  for (let g = 0.0005; g <= 0.2 + 1e-9; g += 0.0005) {
    const now = bodyPositions('circular', g);
    let step = 0; for (let i = 0; i < now.length; i++) step = Math.max(step, Math.abs(now[i] - previous[i]));
    assert(step < 0.02, `circular: the surface jumps ${step.toFixed(4)} units at growth ${g.toFixed(4)}`);
    previous = now;
  }
  // The grown bodies and rods are the shapes the cameras and leaders were fitted to: their positions' signatures as
  // the verified candidate's module gave them (fix2/d/out/grown-compare.json: element for element equal, also at 0.25-0.75).
  const signature = (p) => { let s = 0; for (let i = 0; i < p.length; i++) s += p[i] * ((i % 7) + 1); return s; };
  const GROWN_SIGNATURES = { circular: -41344.1179206837, partitioned: -43690.23509808071, stick: -43587.380190687254 };
  for (const key of ['circular', 'partitioned', 'stick']) assert(Math.abs(signature(bodyPositions(key, 1)) - GROWN_SIGNATURES[key]) < 1e-6, `${key}: the grown body changed`);
  assert(Math.abs(signature(rodPositions(1)) - -2311.9204407910584) < 1e-6, 'the grown rods changed');
  // The partitioned body's seams: along the body, none on its rounded tip (they used to meet at the apex as an X).
  const colors = bodyColors('partitioned'), SEAM = 0.72;
  let seams = 0;
  for (let v = 0; v < BODY_VERTICES; v++) if (colors[3 * v] === Math.fround(SEAM)) { seams++; assert(v < (BODY_VERTICES - 1 - 16 * SECTIONS.partitioned.length), `a seam vertex on the tip (${v})`); }
  assert(seams > 0);
  // The reinforcement drops far enough to be off the stage before it is hidden (Chrome: tools/hero-tests/model-tour-vineRobot-picks.test.cjs).
  assert.equal(MOVES.cageAway, 4.2);
});

test('The rig: one converter seated at a time, the outgoing gone before the next comes; parts exist; leaders and fits name real parts', () => {
  for (let s = 0; s <= 3 + 1e-9; s += 0.01) {
    const st = assemblyState(Math.min(3, s));
    const seated = Object.values(st).filter((u) => u === 0).length, moving = Object.values(st).filter((u) => u > 0 && u < 1).length;
    assert(seated + moving <= 1, `two converters at the outlet at swap ${s.toFixed(2)}`);
  }
  assert.deepEqual(assemblyState(0), assemblyState(3));
  for (const list of Object.values(PARTS)) for (const name of list) assert(sourceNames.has(name), name);
  const listed = Object.values(PARTS).flat();
  assert.equal(new Set(listed).size, listed.length, 'no part in two roles');
  for (const list of Object.values(ASSEMBLIES)) for (const name of list) assert(names.has(name), name);
  for (const beat of timeline.beats) {
    if (beat.leader) { assert(names.has(beat.leader.name), `${beat.id}: leader ${beat.leader.name}`); assert(beat.leader.point.every(Number.isFinite)); }
    for (const spec of beat.lines) for (const name of [...(spec.names || []), ...(spec.except || [])]) assert(names.has(name), `${beat.id}: ${name}`);
    if (Array.isArray(beat.camera.fit)) for (const name of beat.camera.fit) assert(names.has(name), `${beat.id}: fit ${name}`);
    for (const overlay of beat.overlays || []) for (const item of overlay.items || []) assert(sourceNames.has(item.part), `${beat.id}: label part ${item.part}`);
  }
  assert.deepEqual(Object.fromEntries(timeline.beats.map((beat) => [beat.id, beat.leader?.name || null])), {
    result: null, goal: 'mat_aero_part_5', requirements: 'mat_glass_part_0', build: null, test: 'mat_glass_part_0', fea: null,
    outlet: 'tour-converter-partitioned', bodies: 'tour-vine-stick', status: 'mat_aero_part_3' });
  // A swapped part's leader waits for it to arrive (and its body to grow).
  assert(beatOf('outlet').leaderIn >= beatOf('outlet').start + 4.7);
  assert(beatOf('bodies').leaderIn >= beatOf('bodies').start + 7.9);
  // Subjects at the holds: the test beat the pail alone, its reinforcement gone; the analysis the reinforcement.
  const subject = (id) => allParts.filter((name) => VINE_RIG.visibleOf(poseAt(beatOf(id).holdTime), name) && lineWeight(timeline, beatOf(id).holdTime, name, groupOf.get(name)) === 0).sort();
  assert.deepEqual(subject('test'), [...PARTS.vessel].sort());
  for (const name of [...REINFORCEMENT, ...PARTS.feet]) assert.equal(VINE_RIG.visibleOf(poseAt(beatOf('test').holdTime), name), false, `${name} is off for the first vessel`);
  assert.deepEqual(subject('fea'), [...REINFORCEMENT, ...PARTS.feet].sort(), 'the analysed reinforcement (with its feet) at full shade');
  assert.deepEqual(subject('status').filter((name) => sourceNames.has(name)), [...sourceNames].sort(), 'the status beat is the whole model');
  // The published model's own nodes still never move by themselves (the tour moves them rigidly).
  for (const node of manifest.nodes) if (node.name !== VINE) assert.deepEqual(Object.keys(node.tracks || {}), [], node.name);
  assert.equal(MOVES.drop > 3 && MOVES.cageAway > 3, true, 'swapped converters and the reinforcement leave the frame before they are hidden (Chrome test checks the stage)');
});

test('The analysis: the saved study\'s field on the reinforcement, its legend and drafting from the asset\'s own header', async () => {
  const { gunzipSync } = await import('node:zlib');
  const fea = beatOf('fea');
  const raw = gunzipSync(await readFile(new URL(`../../${FEA.field.url}`, import.meta.url)));
  assert.equal(raw.subarray(0, 4).toString(), 'FEA1');
  const header = JSON.parse(raw.subarray(8, 8 + raw.readUInt32LE(4)).toString());
  const provenance = JSON.parse(await read(FEA.provenanceUrl));
  // Byte for byte the FEA run's 'saved' asset (its provenance's sha256).
  const { createHash } = await import('node:crypto');
  const sha = createHash('sha256').update(await readFile(new URL(`../../${FEA.field.url}`, import.meta.url))).digest('hex');
  assert.equal(sha, provenance.results.saved.asset.sha256);
  assert.equal(TOUR.field, FEA.field);
  assert.deepEqual(header.part.slice().sort(), [...REINFORCEMENT, ...PARTS.feet].sort(), 'the field covers the reinforcement and the feet, as the subject');
  const legend = Object.fromEntries(header.fields.map((item) => [item.name, item.legendMaxMm ?? item.legendMaxMPa]));
  assert.equal(FEA.legend.displacementMax, legend.displacement);
  assert.equal(FEA.legend.stressMax, legend.vonMises);
  assert.equal(FEA.strings.legendMax, String(legend.displacement));
  assert.equal(FEA.strings.stressLegendMax, String(legend.vonMises));
  for (const item of stageStrings(TOUR).filter((entry) => entry.source.startsWith('fea:'))) assert.equal(item.text, FEA.strings[item.source.slice(4)], item.source);
  // The fixture symbols sit on the study's fixed edges (header.anchors.fixedSegments: their middles).
  header.anchors.fixedSegments.forEach((segment) => {
    const middle = segment[0].map((v, c) => (v + segment[1][c]) / 2);
    assert(FEA.fixtures.some((item) => Math.hypot(...item.at.map((v, c) => v - middle[c])) < 0.002), `a fixture at ${middle}`);
  });
  // The loads on the four loaded plates, outward.
  assert.deepEqual([...new Set(FEA.loads.map((item) => item.part))].sort(), Object.keys(header.anchors.loadedPlates).sort());
  assert.deepEqual(fea.field, { part: FEA.field.part, sweep: fea.field.sweep, stress: fea.field.stress, out: fea.field.out });
  assert(fea.field.sweep[0] >= beatOf('fea').start + 2.9, 'the field sweeps on once the reinforcement is back');
  assert.equal(overlayDraw(fea.overlays[0], fea.end, fea), 0, 'gone before the next beat');
  assert.equal(fea.leader, null, 'no leader on the field (its stress peak on the bottom plate sits on the fixed edges)');
});

test('The cover framing: case-study.js keeps this footprint for the vine robot', async () => {
  const source = await read('case-study.js');
  const table = source.slice(source.indexOf('  const TOUR_PROJECTS = {'), source.indexOf('  const tourKey = '));
  const fit = source.slice(source.indexOf('  function tourHomeFit('), source.indexOf('  function layoutTour()'));
  const context = vm.createContext({});
  vm.runInContext(`${table}\n${fit}\nglobalThis.projects = TOUR_PROJECTS; globalThis.fit = tourHomeFit;`, context);
  const entry = context.projects.vineRobot;
  assert.deepEqual({ ...entry.footprint }, { ...TOUR.footprint });
  for (const [width, height] of [[320, 250], [390, 280], [768, 420], [1425, 511]]) assert.deepEqual({ ...context.fit(width, height, entry.footprint) }, homeFit(width, height, TOUR.footprint));
  const css = await read('project-model-tour-20261221.css');
  // navigator-20261215: the nine numbered marks (one row of nine from 396 px, two rows of five and 88 px under it) became
  // one timeline: on a narrow stage its line, the step's name and prev/next in one 44 px row at every width. Only a tour
  // in chapters adds a row, for its chapter names (steering, 88 px).
  assert.doesNotMatch(css, /tour-marker/, 'no numbered marks');
  assert.doesNotMatch(css, /data-tour-steps="9"\] \.tour-controls/, 'no nine-step control rows of their own');
  assert.match(css, /\.case-tour \.tour-controls \{ position: relative; display: flex; align-items: center; gap: 4px; height: 44px;/);
  assert.match(css, /\.case-tour\[data-tour-chapters\] \.tour-controls \{ flex-wrap: wrap; height: 88px; align-items: stretch; \}/);
  assert.match(css, /\.tour-part-label \{ font: 500 11\.5px/);
});

test('The page never fetches the vine\'s published motion for the tour; steering\'s inspector is unchanged', async () => {
  const inspector = await read('studio-inspector.js'), controller = await read('project-case-3d.js'), render = await read('project-model-tour-render-20261221.js');
  assert.match(inspector, /sourceMotion = true,/);
  assert.match(inspector, /motionCompletion = sourceMotion \? prepareMotion\(entry, ticket, \{ signal, restoreProgress: previous\?\.progress \|\| 0 \}\) : Promise\.resolve\(null\);/);
  assert.match(inspector, /if \(!resource \|\| disposed \|\| !sourceMotion\) return Promise\.resolve\(null\);/);
  assert.match(controller, /sourceMotion: director \? director\.sourceMotion !== false : true,/);
  assert.match(render, /sourceMotion: data\.sourceMotion !== false,/);
});

// The engine's wait for a required source motion (v1 needed it; no tour does now, the engine keeps it): never
// runs without it, gives up for good after a failure or MOTION_CAP, says it is loading while it waits, waits
// again for a new renderer's motion, and keeps the model on the stage until the cover has decoded.
test('A tour that needs its motion waits (and says so), gives up for good, and never leaves a blank stage', async (t) => {
  const { mountTour } = await import('../../project-model-tour-20261221.js');
  const { STEERING_TOUR } = await import('../../project-model-tour-steering-20261221.js');
  const NEEDS = Object.freeze({ ...TOUR, motion: Object.freeze({ channel: 'growth', required: true }) });
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const saved = { window: globalThis.window, document: globalThis.document };
  const element = (tag) => Object.assign(new EventTarget(), { tagName: tag, hidden: false, textContent: '', attrs: {}, children: [], setAttribute(k, v) { this.attrs[k] = v; }, append(n) { this.children.push(n); } });
  const doc = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} }, createElement: element });
  globalThis.document = doc; globalThis.window = new EventTarget();
  const mount = (tour, { coverDecoded = true } = {}) => {
    const host = Object.assign(new EventTarget(), { dataset: { tourMode: 'live' } });
    const cover = Object.assign(new EventTarget(), { complete: coverDecoded, naturalWidth: coverDecoded ? 1800 : 0 });
    const media = { dataset: {}, querySelector: (selector) => (selector === ':scope > img' ? cover : null) };
    const frame = element('div'), instructions = { textContent: '' };
    const section = Object.assign(new EventTarget(), { dataset: {}, classList: { toggle() {} },
      querySelector: (selector) => ({ '.case-animation-host': host, '.card-media': media, '.tour-frame': frame, '#tour-instructions': instructions })[selector] || null });
    const statics = [];
    host.addEventListener('case-tour-static', () => statics.push(Date.now()));
    return { controller: mountTour(section, tour), section, statics, frame, instructions, cover };
  };
  try {
    let { controller, section, statics, frame, instructions } = mount(NEEDS);
    const note = frame.children.find((node) => node.className === 'tour-wait');
    assert(note, 'a status line on the stage');
    assert.equal(note.attrs.role, 'status');
    assert.equal(controller.getState().motion, 'waiting');
    controller.revealed();
    t.mock.timers.tick(1000);
    let s = controller.getState();
    assert.deepEqual([s.ready, s.playing, s.t, section.dataset.tourState], [false, false, 0, 'waiting'], 'no clock before the motion');
    assert.equal(note.hidden, false); assert.equal(note.textContent, 'Loading the animation…');
    assert.match(instructions.textContent, /animation is loading; its nine-step tour starts when it has loaded/);
    controller.play(); controller.seekBeat(2);
    assert.equal(controller.getState().t, 0, 'Play and the step marks wait too');
    controller.motionSettled();
    s = controller.getState();
    assert.deepEqual([s.ready, s.playing, s.motion, section.dataset.tourState], [true, true, 'in', 'playing']);
    assert.equal(note.hidden, true); assert.match(instructions.textContent, /^A self-running tour/);
    // A new renderer (a Retry after a model error builds one; the page disposes the old one first) waits for its own motion again.
    const first = { invalidate() {} }, second = { invalidate() {} };
    controller.connect(first); controller.disconnect(first); controller.connect(second);
    assert.deepEqual([controller.getState().ready, controller.getState().playing, controller.getState().motion], [false, false, 'waiting'], 'no clock between renderers');
    controller.revealed();
    s = controller.getState();
    assert.deepEqual([s.ready, s.motion], [false, 'waiting'], 'the new model\'s motion is not in yet');
    controller.motionSettled();
    assert.equal(controller.getState().ready, true);
    controller.dispose();

    // The cap: 60 s of visible time after the model is on screen; hidden time does not count.
    ({ controller, section, statics } = mount(NEEDS));
    controller.revealed();
    t.mock.timers.tick(30000);
    doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
    t.mock.timers.tick(120000);
    assert.equal(statics.length, 0, 'a hidden page does not spend the cap');
    doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
    t.mock.timers.tick(MOTION_CAP - 30000);
    s = controller.getState();
    assert.deepEqual([s.failed, s.motion, section.dataset.tourState, section.dataset.tourFailure, statics.length], [true, 'failed', 'static', 'motion', 1]);
    controller.motionSettled(); controller.revealed();
    assert.deepEqual([controller.getState().failed, statics.length], [true, 1], 'for good');
    controller.dispose();

    // A failed motion while the cover is still loading: static at once, but the model keeps the stage until the cover has decoded.
    let cover;
    ({ controller, section, statics, cover } = mount(NEEDS, { coverDecoded: false }));
    controller.revealed();
    controller.motionSettled({ error: true });
    assert.deepEqual([controller.getState().failed, section.dataset.tourFailure, section.dataset.tourFailurePending, statics.length], [true, undefined, 'motion', 0]);
    cover.complete = true; cover.naturalWidth = 1800; cover.dispatchEvent(new Event('load'));
    assert.deepEqual([section.dataset.tourFailure, section.dataset.tourFailurePending, statics.length], ['motion', undefined, 1]);
    controller.dispose();

    // Steering and the vine v2 tour need no motion: ready when shown; a motion report changes nothing. No status line on the
    // vine's; steering's (wow-20261222) is for a picture that waits for its loaded machines: empty and hidden until one has
    // waited 0.3 s (stall), and again after.
    for (const tour of [STEERING_TOUR, TOUR]) {
      ({ controller, section, statics, frame } = mount(tour));
      const note = frame.children[0];
      assert.equal(frame.children.length, tour.assets ? 1 : 0, `${tour.key}: a status line only for a tour that may wait`);
      controller.revealed();
      if (note) {
        assert.deepEqual([note.hidden, note.textContent], [true, '']);
        controller.stall(true); t.mock.timers.tick(299); assert.equal(note.hidden, true, 'a short wait says nothing');
        t.mock.timers.tick(1); assert.deepEqual([note.hidden, note.textContent], [false, 'Loading the animation…']);
        controller.stall(false); assert.deepEqual([note.hidden, note.textContent], [true, '']);
        controller.stall(true); t.mock.timers.tick(100); controller.stall(false); t.mock.timers.tick(1000); assert.equal(note.hidden, true);
      }
      controller.motionSettled({ error: true });
      t.mock.timers.tick(MOTION_CAP * 2);
      s = controller.getState();
      assert.deepEqual([s.ready, s.failed, 'motion' in s, statics.length], [true, false, false, 0], tour.key);
      controller.dispose();
    }
  } finally {
    t.mock.timers.reset();
    globalThis.window = saved.window; globalThis.document = saved.document;
  }
});

test('The motion fallback releases the stage as the no-WebGL page has it (not busy, no live WebGL context)', async () => {
  const controller = await read('project-case-3d.js');
  const handler = controller.slice(controller.indexOf("listen(host, 'case-tour-static'"), controller.indexOf('async function loadModel()'));
  assert.match(handler, /loseContext\(\)/);
  assert.match(handler, /viewport\.setAttribute\('aria-busy', 'false'\);/);
  assert.match(handler, /viewport\.dataset\.status = 'static';/);
  assert.match(handler, /setText\(statusText, ''\);/);
});
