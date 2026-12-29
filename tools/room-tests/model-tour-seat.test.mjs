// The Mk.7 driver seat's model tour (project-model-tour-seat-20261223.js and its rig) in Node, without a browser: its timeline and chapters, exact
// seeking, hand-overs without a jump, its words against the page's data, what it must not say, one making step after another in the order the
// owner gave, one workpiece at a time, and the sheet lying on or in something while it is worked. The Chrome side:
// tools/hero-tests/model-tour-seat.test.cjs; parts against parts: tools/model-tour/seat-tour/clearance.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beatIndexAt, cameraAt, captionAt, lightAt, overlayDraw, stageStrings, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { ASSETS, MM, RIG, TOUR, channelsAt, manifest, named, parts, placeOf, poseAt, state, timeline } from '../model-tour/seat-tour/stage.mjs';
import { BAR, cutMarks, OPEN, STRAP, STRAP_WAY, strapAt, tools } from '../../project-model-tour-seat-rig-20261223.js';
import { FEA, SHARE } from '../../project-model-tour-seat-20261223.js';
import { BENDER } from '../../project-model-tour-sheet-bender-20261224.js';
import { BACK_PLACE } from '../../project-model-tour-seat-fold-20261224.js';
import { OPEN as WAYS } from '../seat-mk7-20261224/parts.mjs';
import { contacts } from '../model-tour/seat-tour/clearance.mjs';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id), at = (id, t) => beatOf(id).start + t;
const placement = (t) => { const pose = poseAt(t); return parts.map((part) => [part.name, RIG.transform(state, pose, part)]); };
const presence = (place) => (place && place.visible !== false ? Math.min(place.opacity ?? 1, place.fade?.presence ?? 1) : 0);
const onStage = (t, least = 0.02) => placement(t).filter(([, place]) => presence(place) > least).map(([name]) => name);
const data = vm.createContext({ window: {} });
for (const name of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(read(name), data, { filename: name });
const roots = { caseStudyData: data.window.caseStudyData, projectData: data.window.projectData, caseStudySupplements: data.window.caseStudySupplements };
const field = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, key, i) => (i ? value?.[key] : roots[key]), null);
const fold = (value) => String(value).replace(/\s+/g, ' ').trim().replace(/[.]$/, '').toLowerCase();
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const round = (value) => JSON.parse(JSON.stringify(value, (key, v) => (typeof v === 'number' ? +v.toFixed(9) : v)));
const snapshot = (t) => { const beat = timeline.beats[beatIndexAt(timeline, t)];
  return round({ key: poseAt(t).key, camera: cameraAt(timeline, t), channels: channelsAt(t), placement: placement(t), caption: captionAt(timeline, t), light: lightAt(timeline, t), overlays: beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)) }); };
const DESIGN = ['result', 'pads', 'support', 'analysis', 'cornering', 'belts'], FABRICATION = ['cutting', 'bending', 'mounting', 'status'];
const HIDDEN = new Set(manifest.nodes.filter((node) => node.visible === false).map((node) => node.name)), COVER = manifest.nodes.map((node) => node.name).filter((name) => !HIDDEN.has(name));
const ends = (t) => ['Seat sheet', 'fold-faces'].filter((name) => onStage(t, 0.5).includes(name));

test('The engine lists the seat\'s tour; two chapters; every caption stands long enough for its words', () => {
  assert.equal(TOUR_MODULES.seat, './project-model-tour-seat-20261223.js');
  assert.equal(TOUR.key, 'seat'); assert.equal(TOUR.sourceMotion, false);
  assert.deepEqual(timeline.beats.map(({ id }) => id), [...DESIGN, ...FABRICATION]);
  assert.deepEqual(timeline.chapters.map(({ label, count }) => [label, count]), [['Design', DESIGN.length], ['Fabrication', FABRICATION.length]]);
  assert.equal(new Set(timeline.beats.map(({ eyebrow }) => eyebrow)).size, timeline.beats.length, 'each step has a name of its own in the timeline');
  assert(timeline.duration >= 78 && timeline.duration <= 100, `${timeline.duration} s`);
  for (const beat of timeline.beats) {
    const [a, b] = beat.caption, longest = Math.max(...['line', 'phoneLine'].filter((key) => beat[key]).map((key) => words(beat.title.text) + words(beat[key].text)));
    assert(b - a >= Math.max(4.3, 0.18 * longest) - 1e-9, `${beat.id}: ${(b - a).toFixed(2)} s for ${longest} words`);
    assert(beat.holdTime > a + 0.6 && beat.holdTime < b - 0.3, `${beat.id}: its still picture shows the words whole`);
  }
  assert.deepEqual(tourConflicts(timeline), []);
  assert(manifest.nodes.length + ASSETS.parts.length + RIG.procedural.length <= 253, 'room in the lines\' part numbers');
});

test('The page registers the same tour: its id, steps, chapters and footprint; the pinned story, the room and the home page keep the model they were made for', () => {
  const entry = Function(`return ${/\n\s*seat: (\{ id: .*\}),?\r?\n/.exec(read('case-study.js'))[1]}`)();
  assert.equal(entry.id, TOUR.id); assert.equal(entry.steps, TOUR.beats.length); assert.deepEqual(entry.chapters, timeline.chapters.map(({ label, count }) => [label, count]));
  assert.deepEqual(entry.footprint, { ...TOUR.footprint }); assert.equal(`./project-model-tour-seat-${entry.module}.js`, TOUR_MODULES.seat);
  const own = Function(`return ${/const TOUR_MODELS = (\{[\s\S]*?\});/.exec(read('project-case-3d.js'))[1]}`)().seat;
  assert.match(own, /^assets\/studio-motion\/seat-mk7-20270118\/manifest\.[0-9a-f]+\.json$/); assert(existsSync(new URL(`../../${own}`, import.meta.url)));
  assert.match(JSON.parse(read('assets/studio-motion/index.json')).projects.seat.manifest, /^seat\/manifest\.[0-9a-f]+\.json$/);
  const [tag, steps, folder] = Function(`return ${/const TOUR_DRAWINGS = (\{.*?\});/.exec(read('project-motion-arrival.js'))[1]}`)().seat;
  for (let k = 0; k < steps; k++) for (const width of [900, 1800]) assert(existsSync(new URL(`../../assets/detail-drawing-${folder}/seat.${tag}/${k}-${width}.webp`, import.meta.url)), 'the arrival\'s drawing');
  for (const width of [480, 960, 1200, 1800]) assert(existsSync(new URL(`../../assets/editorial/seat-mk7-20261224/seat-wide-${width}.webp`, import.meta.url)), 'the tour\'s cover');
});

test('The last picture is the first one: the seat in the package\'s own pose, pads and belts off, nothing else on the page; seeking is exact both ways', () => {
  for (const t of [0, timeline.duration]) {
    assert.deepEqual(onStage(t).sort(), [...COVER].sort());
    for (const name of COVER) { const own = manifest.nodes.find((node) => node.name === name).transform, now = placeOf(poseAt(t), named(name)); assert.deepEqual(round(now.position), round(own.position), name); assert.deepEqual(round(now.quaternion), round(own.quaternion), name); }
    const now = snapshot(t); assert.deepEqual([now.camera.from, now.camera.to, now.camera.u || 0], [0, 0, 0]); assert.equal(now.caption.index, -1); assert(now.overlays.every((drawn) => drawn === 0));
  }
  assert.equal(poseAt(0).key, poseAt(timeline.duration).key);
  const times = Array.from({ length: 220 }, (unused, i) => i / 219 * timeline.duration), forward = times.map(snapshot);
  assert.deepEqual([...times].reverse().map(snapshot).reverse(), forward);
  assert.equal(poseAt(1).key.split('|')[0].split(',').length, RIG.channels.length, 'the pose\'s name covers every channel');
  assert.equal(RIG.fades, true, 'the model\'s own parts fade: without this they come and go at once');
  // The sheet, the straps, the slot and the sparks are worked out anew for a pose: the same numbers whatever was shown before.
  for (const [name, t] of [['fold-faces', at('bending', 5)], ['fold-faces', at('bending', 10.4)], ['plasma-slot', at('cutting', 3)], ['tour-strap-left', at('belts', 4)], ['tour-sparks', at('cutting', 3.1)]]) {
    const { spec } = named(name), shot = (when) => Array.from(spec.positions(poseAt(when), new Float32Array(3 * spec.vertices))), first = shot(t); shot(t + 0.7); shot(t - 1.3); assert.deepEqual(shot(t), first, name); assert(first.some((v) => v), name);
  }
});

test('Nothing jumps: from one picture to the next no part moves far, and a part comes or goes only while it is not to be seen', () => {
  const step = 1 / 120; let before = placement(0);
  for (let t = step; t <= timeline.duration; t += step) {
    const now = placement(t), beat = timeline.beats[beatIndexAt(timeline, t)], where = `${beat.id} ${(t - beat.start).toFixed(3)}`;
    now.forEach(([name, place], i) => {
      const old = before[i][1], a = presence(old), b = presence(place);
      if (/^tour-(sparks|point)/.test(name) || name === 'plasma-slot' || name === 'plasma-slot-dark') return; // (light; the slot has nothing in it when it goes)
      if (Math.min(a, b) < 0.2) { assert(Math.abs(a - b) < 0.25, `${name} ${a ? 'goes' : 'comes'} by ${Math.abs(a - b).toFixed(2)} at ${where}`); return; }
      const move = Math.hypot(...place.position.map((v, k) => v - old.position[k])) / MM;
      assert(move < (name === 'plasma-torch' || name === 'plasma-lead' ? 60 : channelsAt(t).away > 0.6 ? 60 : 16), `${name} moves ${move.toFixed(1)} mm in 1/120 s at ${where}`);
    });
    before = now;
  }
  for (let t = 0, empty = 0; t <= timeline.duration; t += 0.05) { empty = onStage(t).length ? 0 : empty + 0.05; assert(empty <= 0.1, `an empty page at ${t.toFixed(2)} s`); }
});

test('One view gives way to the next: what comes is on its way before what leaves has gone, or within a tenth of a second', () => {
  // (the seat goes up at the end of the first chapter; 0.6 of its way up it is above the picture at every size, and white only after that; sheet and table come in from the cut on)
  const last = onStage(at('cutting', -0.05), 0.1), next = onStage(at('cutting', 0.1), 0.05); assert(last.includes('Seat sheet'), `${last}`); assert(next.includes('fold-faces') && next.includes('plasma-table'), `${next}`);
  // (and what the seat is bolted to is there while the folded sheet goes up; the seat follows it down)
  assert(onStage(at('bending', 13.1), 0.3).includes('Cross tube, under') && onStage(at('bending', 13.1), 0.3).includes('fold-faces')); assert(onStage(at('mounting', 0.5), 0.3).includes('Seat sheet'));
});

test('The cutter in the picture: the sheet comes in solid over its slats; what lies on it and under it goes white where it does; the lead is dark as far as there is metal behind it', () => {
  for (let t = 0.02; t < 9.4; t += 0.04) {
    const pose = poseAt(at('cutting', t)), of = (name) => placeOf(pose, named(name)), sheet = of('fold-faces'), lead = of('plasma-lead'), torch = of('plasma-torch'); if (!sheet) continue;
    for (const name of ['fold-faces', 'fold-edges', 'plasma-raw', 'plasma-raw-edges', 'plasma-table', 'plasma-holds']) { assert.equal(of(name).opacity ?? 1, 1, `${name} is seen through at ${t}`); assert.deepEqual(round(of(name).fade), round(sheet.fade), `${name} at ${t}`); }
    assert(Math.abs(torch.fade.presence - sheet.fade.presence) < 1e-9, 'the torch comes with the sheet'); assert.deepEqual(lead.fade, torch.fade); assert(Math.hypot(...lead.position.map((v, k) => v - torch.position[k])) - 400 * MM < 1e-9);
  }
  // In the whole view a line of sight that meets the lead 990 mm up meets the sheet's plane past the table's far edge, from wherever the torch is.
  const whole = placeOf(poseAt(at('cutting', 7.4)), named('plasma-lead')).fade; assert(whole.near >= 985 * MM && whole.far > whole.near);
  const { position } = named('plasma-lead'); let top = 0; for (let i = 2; i < position.length; i += 3) top = Math.max(top, position[i]); assert(top + 400 * MM >= whole.far, 'its end is white');
  // And it leaves upward: never white, or gone, over the sheet.
  for (let t = 9.0; t < 10.6; t += 0.01) { const pose = poseAt(at('cutting', t)), torch = placeOf(pose, named('plasma-torch')); if (channelsAt(at('cutting', t)).clear < 1) assert.equal(torch.fade.presence, 1, `the torch goes white at ${t}`); else assert(!torch || torch.position[2] - torch.fade.focus[2] > whole.far, `it is above the picture at ${t}`); }
  for (const name of ['plasma-torch', 'plasma-lead']) assert.equal(named(name).spec.cast, false, `${name}: no shadow that jumps where the light's reach ends`);
});

test('Seen from below, the pan\'s screws end inside the round plate: the weld nuts under it are not drawn, their kind is not recorded', () => {
  const axis = (name) => { const part = named(name), { quaternion: [x, y, z, w] } = placeOf(poseAt(at('belts', 7)), part); return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; }, way = axis('Pan screw 1');
  const least = (name, t) => { const part = named(name), { position, quaternion: [x, y, z, w] } = placeOf(poseAt(t), part); let least = Infinity; for (let i = 0; i < part.position.length; i += 3) { const [a, b, c] = part.position.subarray(i, i + 3), u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), s = 2 * (x * b - y * a), p = [a + w * u + y * s - z * v, b + w * v + z * u - x * s, c + w * s + x * v - y * u]; least = Math.min(least, p.reduce((sum, q, k) => sum + (q + position[k]) * way[k], 0)); } return least / MM; };
  for (const t of [at('belts', 6), at('belts', 7.4), at('belts', 9.3)]) for (const k of [1, 2, 3, 4]) { const over = least(`Pan screw ${k}`, t) - least('Round plate', t); assert(over > 0.4 && over < 3, `screw ${k}: ${over.toFixed(2)} mm over the plate's lower face`); }
  assert.equal(channelsAt(at('belts', 4.5)).inside, 0); assert.equal(channelsAt(at('mounting', 1)).inside, 0);
});

test('One workpiece at a time: the seat, then the sheet that becomes it, then the seat again', () => {
  for (let t = 0; t <= timeline.duration; t += 0.02) assert(ends(t).length <= 1, `${ends(t)} at ${t.toFixed(2)}`);
  const order = []; for (let t = 0; t <= timeline.duration; t += 0.02) { const [now] = ends(t); if (now && now !== order.at(-1)) order.push(now); } assert.deepEqual(order, ['Seat sheet', 'fold-faces', 'Seat sheet']);
  // Table and bender are never there together, and neither is there outside its own beat.
  for (let t = 0; t <= timeline.duration; t += 0.02) { const { table, machine } = channelsAt(t), { id } = timeline.beats[beatIndexAt(timeline, t)]; assert(!(table > 0.02 && machine > 0.02), `${t}`); if (table > 0) assert.equal(id, 'cutting'); if (machine > 0) assert.equal(id, 'bending'); }
});

test('Every word on the stage is the page\'s own, from the field it names', () => {
  const strings = stageStrings(TOUR); assert(strings.length >= 16);
  for (const { beat, field: slot, text, source } of strings) {
    if (source.startsWith('fea:')) { assert(['analysis', 'cornering'].includes(beat)); assert.equal(text, FEA.strings[source.slice(4)]); continue; } // (the legend's own words)
    const value = field(source); assert.equal(typeof value, 'string', `${beat}/${slot}: ${source}`);
    assert(fold(value).includes(fold(text)), `${beat}/${slot}: "${text}" is in ${source}`);
    assert.match(source, /^(caseStudyData|projectData|caseStudySupplements)\.seat\./); assert(!/detailParagraphs/.test(source));
  }
  const section = roots.caseStudySupplements.seat.sections[1]; assert.equal(section.title, 'Fabrication'); assert.equal(section.id, 'seat-fabrication-sequence');
  assert.deepEqual([...section.items].map(({ value }) => value), ['Cut out of 5052-H32 aluminum sheet with a plasma cutter.', 'Then bent on a sheet metal bender.']);
  ['cutting', 'bending'].forEach((id, k) => { assert.equal(beatOf(id).line.text, section.items[k].value); assert.equal(beatOf(id).line.source, `caseStudySupplements.seat.sections[1].items[${k}].value`); });
});

test('It says no more than is recorded: no thickness, weld, rim, table or hand, no result; nothing of the Mk.8 shell; no private path', () => {
  const said = stageStrings(TOUR).map(({ text }) => text).join(' | '), made = roots.caseStudySupplements.seat.sections[1].items.map(({ label, value }) => `${label} ${value}`).join(' | ');
  const spoken = stageStrings(TOUR).filter(({ beat }) => !['analysis', 'cornering'].includes(beat)).map(({ text }) => text).join(' | '); // (the analysis: its own test, below)
  for (const text of [spoken, made]) assert(!/\b(thick(ness)?|gauge|inch(es)?|mm|weld(ed|ing)?s?(?! nuts)|dimpl\w*|flared?|rims?|CNC|gantry|by hand|brake|magnetic|kg|lb|MPa|FEA|Mk\.8|carbon)\b/i.test(text), text);
  assert.match(beatOf('status').line.text, /^In use for two years without a failure\.$/);
  // The sheet's thickness is not known: none of the tour's files, nor their names, nor their comments give one.
  const files = readdirSync(new URL('../../', import.meta.url)).filter((name) => /^(project-model-tour-(seat|plasma|sheet)|seat-sheet|studio-finishes-seat)/.test(name)); assert(files.length >= 7);
  for (const name of files) { const source = read(name); assert(!/thick(ness)?\W{1,3}\d|\d\s?(mm|in|")\s(thick|sheet\b)/i.test(source), name); assert(!/[A-Z]:[\\/]|Users[\\/]|drive\.google/.test(source), name); assert(!/[↗↖↘↙一-鿿]/.test(source), name); }
});

test('The analysis: the bare sheet, the simulated displacement of the asset, its load and its marks; two numbers and no other claim', () => {
  const said = stageStrings(TOUR).filter(({ beat }) => beat === 'analysis').map(({ text }) => text).join(' | '), beat = beatOf('analysis');
  assert.equal(beat.line.text, 'Simulated at about 1 g of straight-line acceleration.');
  assert(!/safety|margin|yield|stress|measured|test|driver|lb|kg|thick/i.test(said), said);
  // The asset: every number of it is there, the legend ends at its largest value, and no point of the seat's own frame is outside the sheet.
  const raw = gunzipSync(readFileSync(new URL(`../../${FEA.field.url}`, import.meta.url))); assert.equal(raw.toString('latin1', 0, 4), 'FEA1');
  const size = raw.readUInt32LE(4), header = JSON.parse(raw.toString('utf8', 8, 8 + size)), n = header.vertexCount, m = header.triangleCount, first = 8 + size;
  assert.deepEqual(header.fields.map(({ name }) => name), ['displacement', 'sideDisplacement']); assert.equal(header.fields[1].slot, 'second'); assert.equal(raw.length, first + 6 * n + 3 * n + (4 - 3 * n % 4) % 4 + 4 * n + 12 * m);
  assert.equal(header.fields[0].legendMaxMm.toFixed(1), FEA.strings.legendMax); assert.equal(FEA.legend.displacementMax.toFixed(1), FEA.strings.legendMax);
  const values = first + 9 * n + (4 - 3 * n % 4) % 4; let most = 0, spot = 0; for (let i = 0; i < n; i++) { const v = raw.readUInt16LE(values + 2 * i); if (v > most) { most = v; spot = i; } } assert(most > 65300, `${most}`);
  const point = (i) => [0, 1, 2].map((c) => header.position.offset[c] + raw.readUInt16LE(first + 6 * i + 2 * c) * header.position.scale[c]); assert(Math.hypot(...point(spot).map((v, c) => v - header.peak.point[c])) < 12 * MM, 'its peak, the lower back');
  for (let i = 0; i < 3 * m; i += 997) assert(raw.readUInt32LE(values + 4 * n + 4 * i) < n);
  assert.equal(header.fields[1].legendMaxMm.toFixed(1), FEA.strings.sideMax); assert.equal(FEA.legend.sideMax.toFixed(1), FEA.strings.sideMax);
  let far = 0, place = 0; for (let i = 0; i < n; i++) { const v = raw.readUInt16LE(values + 2 * n + 2 * i); if (v > far) { far = v; place = i; } } assert(far > 65300, `${far}`); assert(Math.hypot(...point(place).map((v, c) => v - header.sidePeak.point[c])) < 12 * MM && point(place)[1] < -0.7, 'its peak, on the loaded side');
  const sheet = named('Seat sheet').position, low = [9, 9, 9], high = [-9, -9, -9]; for (let i = 0; i < sheet.length; i++) { low[i % 3] = Math.min(low[i % 3], sheet[i]); high[i % 3] = Math.max(high[i % 3], sheet[i]); }
  for (let i = 0; i < n; i += 53) point(i).forEach((v, c) => assert(v > low[c] - 1e-4 && v < high[c] + 1e-4));
  // The sheet stands alone from before the load comes until the field has gone; load, marks and legend stand still with the camera.
  assert.deepEqual([...beat.field.clear.parts], ['Hip bead, left', 'Hip bead, right']);
  for (let t = beat.overlays[0].draw[0]; t <= beat.field.out[1]; t += 0.05) assert.deepEqual(onStage(t).filter((name) => !name.startsWith('Hip bead')).sort(), ['Seat cut edges', 'Seat sheet'], `${t}`);
  assert(beat.overlays.every(({ out }) => out[1] <= beat.field.out[1] + 1e-9) && beat.field.sweep[0] >= beat.overlays.find(({ kind }) => kind === 'support').draw[1]);
  assert.equal(FEA.fixtures.length, 6); assert(FEA.loads.every(({ onto, dir }) => onto && Math.abs(Math.hypot(...dir) - 1) < 1e-6 && dir.every((v, k) => Math.abs(v + BACK_PLACE[2][k]) < 1e-9)), 'square to the back, away from the driver');
  // The second load: the bare sheet with its hip beads, the second field alone, the load sideways on the wing it lies on, and its words.
  const side = beatOf('cornering'), told2 = stageStrings(TOUR).filter(({ beat: id }) => id === 'cornering').map(({ text }) => text).join(' | '); assert(!/safety|margin|yield|stress|measured|test|driver|lb|kg|thick/i.test(told2), told2);
  assert.equal(side.line.text, 'Simulated with 934 N, all on one side wing: 9.0 mm at most.'); assert(side.field.stress[1] < side.start, 'never the first load\'s field');
  for (let t = side.overlays[0].draw[0]; t <= side.field.out[1]; t += 0.05) assert.deepEqual(onStage(t).sort(), ['Hip bead, left', 'Hip bead, right', 'Seat cut edges', 'Seat sheet'], `${t}`);
  for (const { at: [x, y, z], dir } of FEA.sideLoads) { assert.deepEqual(dir, [0, -1, 0]); assert(Math.abs((x - 0.849987) * 0.5138 + (y + 0.888525) * -0.7072 + (z - 1.376412) * -0.4857) < 6 * MM, `${[x, y, z]}: on the wing's flat`); }
  // The provenance: a simulation, and neither the sheet's thickness nor whose weight the load is.
  const told = read(FEA.provenanceUrl); assert.match(told, /simulated, not measured/); assert(!/thick|gauge|\blbf?\b|\bkg\b|weigh|[A-Z]:[\\/]|Users/i.test(told));
});

test('The package opens on the ways that were checked for contact, and everything on those ways is a part of the package', () => {
  assert.deepEqual(Object.keys(OPEN).sort(), Object.keys(WAYS).sort());
  for (const [group, [{ by, late, span }, ...more]] of Object.entries(WAYS)) { assert.equal(more.length, 0); [...by, late, span].forEach((v, k) => assert(Math.abs(v - OPEN[group][k]) < 6e-5, `${group} ${k}`)); }
  const groups = new Set(manifest.nodes.map((node) => node.group)); for (const group of Object.keys(OPEN)) assert(groups.has(group), group);
});

test('The cut: one belt opening at an even pace, then the outline; every other opening is there when the scene begins; the light stands in the slot and goes with the torch', () => {
  const marks = cutMarks(); for (const [name, share] of [['start', marks.opening[0]], ['open', marks.opening[1]], ['turn', marks.outline[0]], ['end', marks.outline[1]]]) assert(Math.abs(SHARE[name] - share) < 2e-4, `${name} ${share}`);
  const { cutter } = tools(), { loops } = cutter.plan; assert.equal(loops.length, 48); assert(loops.at(-1).outline && loops.at(-2).wide && loops.at(-3).wide && loops.slice(0, 45).every((loop) => !loop.wide));
  let last = 0; for (let t = at('cutting', 0.02); t < at('bending', 0); t += 0.01) { const { cut } = channelsAt(t); assert(cut >= last - 1e-9, 'never back'); last = cut; } assert.equal(last, 1);
  assert(channelsAt(at('cutting', 0.1)).cut > loops[44].to / cutter.plan.total, 'the first belt opening is open already');
  const speed = (t) => (channelsAt(t + 0.05).cut - channelsAt(t - 0.05).cut) * cutter.plan.total / 0.1, slow = [2, 2.6, 3.2, 3.8, 4.4].map((t) => speed(at('cutting', t))); for (const v of slow) assert(Math.abs(v / slow[0] - 1) < 0.02, `${slow}`);
  // The white point is where the slot ends, never over the sheet by more than half a millimetre, and there only while the torch cuts.
  let lit = 0; for (let t = at('cutting', 0); t < at('bending', 0); t += 0.04) { const pose = poseAt(t), point = placeOf(pose, named('tour-point')), torch = placeOf(pose, named('plasma-torch')); if (!point) continue; lit++; assert(presence(torch) > 0.4); assert(Math.hypot(point.position[0] - torch.position[0], point.position[1] - torch.position[1]) < 1e-6); assert(torch.position[2] - point.position[2] > 0 && torch.position[2] - point.position[2] < 4 * MM); }
  assert(lit > 120, `${lit}`); assert(ASSETS.parts.every(({ name }) => /^(plasma-(table|holds|torch|lead)|bender-)/.test(name)), 'the torch, the table and what holds the sheet; nothing that moves the torch');
});

test('The bend: clamped before the leaf moves, a little past its angle and back, let go before the sheet is lifted; the other bends in the checked order', () => {
  const pan = (t) => poseAt(t).sheet.bends.pan, leaf = (t) => poseAt(t).bender?.leaf ?? 0; let most = 0;
  for (let t = at('bending', 0); t < at('bending', 13); t += 0.02) { const c = channelsAt(t); if (leaf(t) > 0.01) { assert(c.lift < 1e-6 && c.down === 1, `the leaf moves at ${t} with the bar ${c.lift} up`); } if (c.lift > 0 && c.stroke > 0) assert.equal(c.stroke, 1); if (c.down < 1 && c.stroke > 0) assert(c.lift > 0.6); most = Math.max(most, pan(t)); }
  assert(Math.abs(most - 1 - BENDER.spring) < 1e-6); assert.equal(pan(at('bending', 7)), 1);
  const start = (name) => { for (let t = at('bending', 0); t < at('bending', 13.4); t += 0.01) if (channelsAt(t)[name] > 0) return t; return null; }, done = (name) => { for (let t = at('bending', 0); t < at('bending', 13.4); t += 0.01) if (channelsAt(t)[name] >= 1) return t; return null; };
  assert(start('lips') >= done('stroke')); assert(start('arches') >= start('lips')); assert(start('sides') >= start('arches'));
  // The finished fold stands where the package's seat stands.
  const { place } = poseAt(at('bending', 12)).sheet; place.forEach((axis, k) => axis.forEach((v, i) => assert(Math.abs(v - BACK_PLACE[k][i]) < 1e-9)));
});

test('The straps go down through the openings and once round the bar, clear of it', () => {
  let round = 0, before = null; for (let q = 0; q <= STRAP_WAY.total; q += 1) { const { at: [v, w] } = strapAt(q), far = Math.hypot(v - BAR.v, w - BAR.w) - BAR.r - STRAP.deep / 2; assert(far > -0.05, `${q}: ${far}`); if (far < 1) { const a = Math.atan2(w - BAR.w, v - BAR.v); if (before !== null) round += Math.atan2(Math.sin(a - before), Math.cos(a - before)); before = a; } }
  assert(Math.abs(round) > 2.8 && Math.abs(round) < 4, `${round} radians round the bar`);
  assert.equal(onStage(at('belts', 0.5)).filter((name) => name.startsWith('tour-strap')).length, 0); assert.equal(onStage(at('belts', 7)).filter((name) => name.startsWith('tour-strap')).length, 2);
});

test('Mounting: the screws come only when the seat is down and are out before it is lifted; all six are in at the end', () => {
  for (let t = at('mounting', 0.5); t < at('status', 0); t += 0.02) { const { raise, screws } = channelsAt(t); if (raise > 1e-6) assert(screws >= 1 - 1e-6, `raised ${raise} with the screws ${screws} at ${t}`); }
  const end = channelsAt(at('mounting', 10.6)); assert.equal(end.screws, 0); assert.equal(end.raise, 0); assert.equal(manifest.nodes.filter((node) => /^screws-/.test(node.group) && /screw \d$/.test(node.name)).length, 6);
  let lifted = 0; for (let t = at('mounting', 5); t < at('mounting', 10.6); t += 0.02) lifted = Math.max(lifted, channelsAt(t).raise); assert(lifted > 60 && lifted < 160, 'off and on again');
});

test('Nothing runs into anything at the moments looked at longest (the whole sweep is tools/model-tour/seat-tour/clearance.mjs)', () => {
  for (const t of [at('result', 2.2), at('pads', 2), at('belts', 5), at('cutting', 3), at('bending', 1.4), at('bending', 5), at('bending', 10.6), at('mounting', 4.2), at('status', 1.2)]) assert.deepEqual(contacts(t).map(([a, b, deep]) => `${a} / ${b} ${deep.toFixed(2)} mm at ${t.toFixed(1)}`), []);
  const bent = at('bending', 5), lower = contacts(bent, (placed) => { if (placed.part.name === 'bender-bar-long') placed.position = placed.position.map((v, k) => v - (k === 2 ? 6 * MM : 0)); }); assert(lower.length > 0, 'a clamp bar 6 mm too low is noticed');
});
