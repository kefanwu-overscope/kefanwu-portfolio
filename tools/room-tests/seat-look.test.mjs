// seat-mk7-20261224: the Mk.7 seat as a package, the sheet that folds from its blank, and the two kits a tour loads: the plasma cutter
// and the sheet bender. tools/seat-mk7-20261224/check.mjs does the checking on the files' own decoded bytes; here with fewer looks along
// each movement. These tests hold whether or not the site uses the package yet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { cutPlan, doneOf, FILE as PLASMA_FILE, plasmaCutter, SLOTS as PLASMA_SLOTS, TABLE, torchAt } from '../../project-model-tour-plasma-cutter-20261224.js';
import { foldingSeat, SHEET_OPTIONS, UNIT } from '../../project-model-tour-seat-fold-20261224.js';
import { BENDER, FILE as BENDER_FILE, lineOf, sheetBender, SLOTS as BENDER_SLOTS, strokeAt } from '../../project-model-tour-sheet-bender-20261224.js';
import { BEND_ORDER, foldSheet, panelPlaces, seatSheet, SHEET_BENDS } from '../../seat-sheet-20261224.js';
import { check } from '../seat-mk7-20261224/check.mjs';
import { OPEN, placeAt, share, UNITS_PER_MM } from '../seat-mk7-20261224/parts.mjs';

const root = new URL('../../', import.meta.url), at = (f) => new URL(f, root), read = (f) => readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const STUDIO = 'assets/studio-motion/seat-mk7-20261224/', TOUR = 'assets/model-tour/seat-mk7-20261224/', TOOL = 'tools/seat-mk7-20261224/';
const manifestName = readdirSync(at(STUDIO)).find((f) => f.startsWith('manifest.')), manifest = JSON.parse(read(STUDIO + manifestName));
const MODULES = ['seat-sheet-20261224.js', 'studio-finishes-seat-20261224.js', 'project-model-tour-seat-fold-20261224.js', 'project-model-tour-seat-kits-20261224.js', 'project-model-tour-plasma-cutter-20261224.js', 'project-model-tour-sheet-bender-20261224.js'];
const near = (a, b, by = 1e-9) => assert.ok(a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) <= by), `${a} is not ${b}`);

test('The files are what the generator makes, and every check on their bytes holds', () => {
  execFileSync(process.execPath, [fileURLToPath(at(`${TOOL}build.mjs`)), '--check'], { encoding: 'utf8' });
  assert.deepEqual(check({ folds: 2, opening: 8, torch: 90, stroke: 4 }).failures, []);
  assert.deepEqual(readdirSync(at(TOUR)).sort(), [PLASMA_FILE, BENDER_FILE].sort()); assert.equal(readdirSync(at(STUDIO)).length, 4);
});

test('The parts are in groups that move on their own; pads, harness and side rails wait hidden', () => {
  const groups = {}; for (const n of manifest.nodes) (groups[n.group] ??= []).push(n);
  assert.equal(manifest.project, 'seat'); assert.ok(manifest.nodes.length <= 220);
  assert.deepEqual(groups.seat.map((n) => n.name), ['Seat sheet', 'Seat cut edges']);
  for (const [group, list] of Object.entries(groups)) assert.equal(list[0].visible, !/^(pad-|belt-|buckle|frame-sides)/.test(group), group);
  for (const group of Object.keys(OPEN)) assert.ok(groups[group], group);
  const screws = [...groups['screws-pan'], ...groups['screws-head']], one = (which, count) => { const list = screws.filter((n) => which.test(n.name)); assert.equal(list.length, count); assert.equal(new Set(list.map((n) => n.geometry.position.byteOffset)).size, 1, `${which}: one mesh`); };
  one(/screw \d$/, 6); one(/inside its socket$/, 6); one(/washer/, 2);
  assert.equal(Object.keys(groups).filter((g) => /^pad-/.test(g)).length, 6); assert.equal(Object.keys(groups).filter((g) => /^belt-/.test(g)).length, 6);
  // what closes the hips and the edging over them stays where it is while the seat opens; both bends' pads are there to meet
  for (const group of ['hip-bead', 'edging-belt-opening-left', 'edging-hip-and-arch-lip-over-the-joint-left', 'edging-arch-inside-over-the-joint-right']) { assert.ok(groups[group], group); assert.equal(OPEN[group], undefined, group); }
  const used = new Set(manifest.nodes.map((n) => manifest.materials[n.materialIndices[0]].name)); assert.equal(used.size, manifest.materials.length); assert.ok(used.size >= 14);
});

test('It keeps the published seat’s camera, size and place', () => {
  const was = JSON.parse(read('assets/studio-motion/seat/manifest.23366eabc26a4356.json'));
  assert.deepEqual(manifest.camera, was.camera); assert.equal(UNIT, UNITS_PER_MM);
  for (const end of ['min', 'max']) near(manifest.bounds.motion[end], was.bounds.motion[end]);
});

test('It opens and closes, and the first frame is the last', () => {
  assert.deepEqual([share(0), share(0.5), share(1)], [0, 1, 0]);
  for (const group of Object.keys(OPEN)) { near(placeAt(group, 0), [0, 0, 0]); assert.ok(Math.hypot(...placeAt(group, 1)) > 12 * UNIT, group); }
  assert.equal(placeAt('seat', 1), null); assert.equal(placeAt('belt-lap-left', 1), null);
});

test('One function folds the blank: any bend, any amount, either way, and nothing is remembered', () => {
  const sheet = seatSheet({ round: 12, step: 30, across: 3 });
  assert.equal(SHEET_BENDS.length, 18); assert.deepEqual([...BEND_ORDER.flat()].sort(), [...new Set(SHEET_BENDS.map((b) => b.kind))].sort());
  const half = foldSheet(sheet, { bends: { ear: 0.3, pan: 0.8 }, rims: 0 }).position.slice(); foldSheet(sheet, { bends: 1 });
  assert.deepEqual(foldSheet(sheet, { bends: { earL: 0.3, earR: 0.3, pan: 0.8 }, rims: 0 }).position, half);
  // a bend leaves the panels before it where they are, and `held` keeps another one in place
  near(panelPlaces({ bends: { pan: 1 } }).get('wingL').flat(), panelPlaces({ bends: 0 }).get('wingL').flat());
  const place = [[0, 1, 0], [-1, 0, 0], [0, 0, 1], [3, 2, 1]]; near(panelPlaces({ bends: 0.4, held: 'pan', place }).get('pan').flat(), place.flat(), 1e-12);
  // the two halves mirror each other
  const P = panelPlaces({ bends: 0.6, place: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]] }); for (const kind of ['wing', 'ear', 'hip', 'arch', 'archLip']) { const l = P.get(`${kind}L`), r = P.get(`${kind}R`); near([-l[3][0], l[3][1], l[3][2]], r[3], 1e-12); }
});

test('The folding sheet of a tour is the package’s own sheet when it is folded', () => {
  const fold = foldingSeat({ shown: (pose) => pose.seat }), [faces, edges] = fold.procedural, own = (name) => manifest.nodes.find((n) => n.name === name).geometry;
  assert.deepEqual([faces.material.like, edges.material.like], ['Seat sheet', 'Seat cut edges']);
  assert.deepEqual([faces.vertices, edges.vertices], ['Seat sheet', 'Seat cut edges'].map((n) => own(n).position.count));
  assert.ok(fold.has('fold-faces') && !fold.has('Seat sheet')); assert.equal(fold.place('fold-faces', { seat: null }).visible, false); assert.equal(fold.place('fold-faces', { seat: {} }).visible, true);
  assert.notEqual(faces.changed({ seat: { bends: 0.2 } }), faces.changed({ seat: { bends: 0.3 } })); assert.equal(faces.changed({ seat: { bends: 0.2 } }), faces.changed({ seat: { bends: 0.2 } }));
  assert.throws(() => foldingSeat({}), /shown/);
});

test('The cut: every opening, then the outline, and the slot is open as far as the torch has been', () => {
  const sheet = seatSheet(SHEET_OPTIONS), plan = cutPlan(sheet), { loops, total } = plan;
  assert.equal(loops.length, sheet.loops.length); assert.deepEqual(loops.map((l) => l.outline).lastIndexOf(true), loops.length - 1); assert.equal(loops.filter((l) => l.outline).length, 1);
  let last = null;
  for (let k = 0; k <= 4000; k++) { const p = torchAt(plan, k / 4000); assert.ok(Number.isFinite(p.x + p.y) && p.height >= TABLE.standoff - 1e-9 && p.height <= TABLE.standoff + TABLE.lift + 1e-9); if (p.cutting && last?.cutting) assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 1.2 * total / 4000 + 1e-6, `a jump at ${k}`); last = p; }
  for (const loop of loops) { assert.ok(doneOf(plan, loop, loop.from / total) < 1e-6); assert.ok(Math.abs(doneOf(plan, loop, loop.to / total) - loop.long.at(-1)) < 1e-6); }
  const kit = plasmaCutter({ sheet, shown: (pose) => pose }), slot = kit.procedural.find((p) => p.name === 'plasma-slot'), length = (cut) => { const P = slot.positions({ cut }, new Float32Array(3 * slot.vertices)); let sum = 0; for (let i = 0; i < P.length; i += 24) sum += Math.hypot(P[i + 9] - P[i], P[i + 10] - P[i + 1]); return sum / UNIT; };
  assert.ok(length(0) > 8000); assert.ok(length(1) < 1e-3); assert.ok(length(0.5) < length(0.4));
  assert.deepEqual(kit.parts.map((p) => p.node), ['plasma-table', 'plasma-holds', 'plasma-torch', 'plasma-lead']);
  for (const id of ['raw', 'slot', 'table', 'torch']) assert.equal(kit.placeOf(`plasma-${id}`, null).visible, false, id);
  assert.equal(kit.placeOf('plasma-slot', { cut: 1 }).visible, false); assert.equal(kit.placeOf('plasma-holds', { cut: 1, waste: 0 }).visible, false);
  assert.ok(Object.keys(PLASMA_SLOTS).length >= 4); assert.throws(() => plasmaCutter({ shown: () => null }), /sheet/);
});

test('One bend in the bender: a little too far, back, and the leaf is down again', () => {
  for (const { name, angle } of SHEET_BENDS) {
    const full = angle * 180 / Math.PI; let top = 0; assert.deepEqual(strokeAt(name, 0), { leaf: 0, amount: 0 });
    for (let k = 0; k <= 200; k++) { const { leaf, amount } = strokeAt(name, k / 200); top = Math.max(top, amount); assert.ok(leaf <= full * (1 + BENDER.spring) + 1e-9 && leaf >= 0); if (k < 120) assert.ok(Math.abs(leaf - full * amount) < 1e-9, 'the sheet lies on the leaf while it swings'); }
    assert.ok(Math.abs(top - 1 - BENDER.spring) < 1e-9); assert.ok(Math.abs(strokeAt(name, 1).amount - 1) < 1e-9 && strokeAt(name, 1).leaf < 1e-9);
  }
  // the panel before the bend lies on the bed, its face at height 0, whichever way it is turned
  const kit = sheetBender({ shown: (pose) => pose }), sheet = seatSheet({ round: 12, step: 30, across: 3 });
  for (const { name, of } of SHEET_BENDS) { const { held, place } = kit.sheetIn(name), P = foldSheet(sheet, { bends: 0, rims: 0, held, place }).position; assert.equal(held, of); let low = Infinity; for (let i = 2; i < P.length; i += 3) low = Math.min(low, P[i]); assert.ok(Math.abs(low) < 1e-6, `${name}: ${low}`); assert.ok(lineOf(name) > 0); }
  const s = { bend: 'pan', bar: 'short', leaf: 30, lift: 20 }; assert.equal(kit.placeOf('bender-bar-long', s).visible, false); assert.equal(kit.placeOf('bender-bar-short', s).visible, true);
  assert.ok(Math.abs(Math.hypot(...kit.placeOf('bender-leaf', s).quaternion) - 1) < 1e-12); assert.equal(kit.placeOf('bender-bed', null).visible, false);
  assert.ok(Object.keys(BENDER_SLOTS).length >= 4); assert.throws(() => kit.sheetIn('nose'), /no bend/);
});

test('Nothing private is written in the files, and what is not known is not said', () => {
  const files = [...MODULES, 'tools/room-tests/seat-look.test.mjs', STUDIO + manifestName, ...readdirSync(at(TOOL)).map((f) => TOOL + f)];
  for (const f of files) {
    assert.ok(existsSync(at(f)), f); const text = read(f);
    assert.doesNotMatch(text, /[A-Z]:[\\/](?!\/)|[\\/]Users[\\/]|@[a-z]+\.(com|edu)/, f); assert.doesNotMatch(text, /[\u3400-\u9fff]/, f);
  }
  // the owner has not given the sheet's thickness; no number may stand beside the word
  for (const f of [`${TOOL}README.md`, STUDIO + manifestName, ...MODULES]) assert.doesNotMatch(read(f), /thick[a-z]*[^.\n]{0,40}\d+(\.\d+)?\s?(mm|in\b)|\bgauge\b/i, f);
});
