// vine-robot-20261223: the vine robot's package with its own look (a see-through pail, bare aluminium, a layered lid, screws from the
// CAD's hole patterns, a silver gearbox with a black motor, the round outlet's tube held by turns of clear line). tools/vine-robot-20261223/check.mjs does the checking on the package's own
// decoded bytes. These tests hold whether or not the site has been switched to the package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { check } from '../vine-robot-20261223/check.mjs';
import { OUTLET_MM } from '../vine-robot-20261223/outlet.mjs';
import { BASE_SCREWS, BRACKET_SCREWS, CONVERTER_SCREWS, LID_SCREWS, RECOLOURED, SLOTS } from '../vine-robot-20261223/parts.mjs';

const root = new URL('../../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const { report, faults } = check(), manifest = JSON.parse(read(`assets/studio-motion/${report.package}`));
const ADDED = {
  lid_screws: ['lid_and_drive', 'Black oxide screws', 'mat_printed_part_36'], converter_screws: ['outlet', 'Black oxide screws', 'mat_printed_part_30'],
  bracket_screws_1: ['spool_and_inner_frame', 'Black oxide screws', 'mat_printed_part_18'], bracket_screws_2: ['spool_and_inner_frame', 'Black oxide screws', 'mat_printed_part_19'],
  bracket_screws_3: ['spool_and_inner_frame', 'Black oxide screws', 'mat_printed_part_20'], spool_mount_screws: ['base', 'Black oxide screws', 'mat_aero_part_7'],
  motor_can: ['lid_and_drive', 'Black motor can', 'mat_dark_part_0'], lid_mount_lower: ['lid_and_drive', 'Black printed parts', 'mat_aero_part_4'],
  outlet_tube_end: ['outlet', 'Black coated fabric', 'mat_aero_part_5'], outlet_band: ['outlet', 'Wound clear line', 'mat_aero_part_5'],
};

test('The package is what its generator makes, and every check on its bytes holds', () => {
  assert.match(report.package, /^vine-robot-20261223\/manifest\.[0-9a-f]{16}\.json$/);
  assert.equal(JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('tools/vine-robot-20261223/build.mjs', root)), '--check'], { encoding: 'utf8' })).manifest, report.package);
  assert.deepEqual(faults, []);
});

test('Every published node keeps its name, place and motion, and the meshes a stress field is drawn on keep every byte', () => {
  const was = JSON.parse(read('assets/studio-motion/vineRobot/manifest.b9a288a0d3a38c69.json'));
  assert.deepEqual(manifest.nodes.slice(0, was.nodes.length).map((n) => n.name), was.nodes.map((n) => n.name));
  assert.equal(report.unchangedMeshes, 57);
  assert.deepEqual(manifest.source.look.redrawnNodes, ['mat_dark_part_0', 'mat_aero_part_4']);
  // the reinforcement: plates, brackets, connectors, feet
  const field = [0, 1, 3, 6].map((i) => `mat_aero_part_${i}`).concat(was.nodes.map((n) => n.name).filter((name) => /^mat_printed_part_\d+$/.test(name)));
  for (const name of field) assert.deepEqual(manifest.nodes.find((n) => n.name === name).geometry, was.nodes.find((n) => n.name === name).geometry, name);
  assert.deepEqual(manifest.materials.slice(0, 8), was.materials);
});

test('Ten nodes are added, each riding with the part it is fastened to', () => {
  const slot = (n) => manifest.materials[n.materialIndices[0]].name, added = manifest.nodes.slice(61);
  assert.deepEqual(Object.fromEntries(added.map((n) => [n.name, [n.group, slot(n), manifest.source.look.addedNodes[n.name].ridesWith]])), ADDED);
  for (const n of added) assert.equal(manifest.nodes.find((host) => host.name === ADDED[n.name][2]).group, n.group, n.name);
  for (const [name, nodes] of Object.entries(RECOLOURED)) for (const item of nodes) assert.equal(slot(manifest.nodes.find((n) => n.name === item || (item === 'Functional vine' && n.name.startsWith(item)))), name, item);
});

test("The screws stand in the published holes: 40 in the lid, 32 in the converter, 27 in the brackets, 8 in the spool's mount", () => {
  assert.deepEqual([LID_SCREWS.length, CONVERTER_SCREWS.length, BRACKET_SCREWS.reduce((n, b) => n + b.at.length, 0), BASE_SCREWS.length], [40, 32, 27, 8]);
  for (const [where, seats] of Object.entries(report.holes)) { assert.equal(seats.screws, seats.holes, where); assert.ok(seats.offMm <= 0.05, where); }
});

test('The round outlet has no blue ring: the tube goes over a white collar and is held there by close turns of line', () => {
  const slot = (name) => manifest.materials[manifest.nodes.find((n) => n.name === name).materialIndices[0]], blue = (m) => m.baseColor[2] > 3 * m.baseColor[0] && m.baseColor[2] > 0.1;
  for (const { name } of manifest.nodes.filter((n) => n.group === 'outlet')) assert.ok(!blue(slot(name)) || name.startsWith('mat_printed_part_'), name);
  assert.equal(slot('mat_aero_part_5').name, 'White printed parts'); assert.ok(blue(slot('mat_printed_part_0')));
  const turns = (OUTLET_MM.band[1] - OUTLET_MM.band[0]) / OUTLET_MM.pitch; assert.ok(turns > 20 && turns < 25);
  assert.ok(report.outlet.collarMm[1] < OUTLET_MM.tube && report.outlet.wrapToConeMm > 0);
  assert.match(manifest.source.look.fromOwner, /no blue ring/);
});

test('The plates are bare metal: each says where its two faces lie, 6.35 mm apart, so that its cut edge is drawn', () => {
  const plates = manifest.materials.filter((m) => m.finish?.sheet); assert.deepEqual(plates.map((m) => m.name), ['Bare aluminium, side plates', 'Bare aluminium, back plate', 'Bare aluminium, bottom plate']);
  for (const { metalness, finish: { sheet } } of plates) { assert.equal(metalness, 1); assert.ok(Math.abs((sheet.faces[1] - sheet.faces[0]) / sheet.unit - 6.35) < 0.01); assert.ok(Math.abs(Math.hypot(...sheet.axis) - 1) < 1e-5 && Math.abs(sheet.axis.reduce((sum, v, k) => sum + v * sheet.grain[k], 0)) < 1e-5); }
});

test('The pail is drawn once, far wall before near wall, and only a slot that asks for a finish gets one', () => {
  const pail = manifest.materials.find((m) => m.finish?.film);
  assert.equal(pail.name, SLOTS[0].name); assert.equal(manifest.materials.filter((m) => m.finish?.film).length, 1);
  assert.ok(manifest.materials.slice(8).every((m) => m.doubleSide === false) && manifest.materials.slice(0, 8).every((m) => !m.finish));
  assert.ok(report.pailOrder.share < 0.05);
  const finishes = read('studio-finishes-20261223.js'), inspector = read('studio-inspector.js'), tour = read('project-model-tour-render-20261221.js');
  assert.match(finishes, /const finish = source\.finish;\n {2}if \(!finish \|\| !material\.isMeshPhysicalMaterial\) return;/);
  assert.match(finishes, /material\.transmission = 0; material\.transparent = true; material\.depthWrite = false;\n {2}material\.side = THREE\.FrontSide;/);
  for (const [name, source] of [['studio-inspector.js', inspector], ['the tour', tour]]) assert.ok(source.includes("from './studio-finishes-20261223.js'"), name);
  // no other published live model asks for one, but those of the tours of the same weeks (their own look tests)
  const { projects } = JSON.parse(read('assets/studio-motion/index.json'));
  for (const [project, entry] of Object.entries(projects)) if (!['steering', 'vineRobot', 'carbonSeat', 'javelin', 'scanner', 'brakeSim'].includes(project)) assert.ok(JSON.parse(read(`assets/studio-motion/${entry.manifest}`)).materials.every((m) => !m.finish), project);
});
