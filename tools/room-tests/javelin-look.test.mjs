// javelin-20261223: the Javelin's package for its tour (rubbed black prints, motors with windings, propellers that come off, the parts
// inside, a jig and a bench stand). tools/javelin-20261223/check.mjs does the checking on the package's own decoded bytes; here with
// every tenth pose of each sweep. These tests hold whether or not the site has been switched to the package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { check, SWEEPS } from '../javelin-20261223/check.mjs';
import { COVER_SCREWS, parts, shellsFile, SLOTS } from '../javelin-20261223/parts.mjs';
import { createJavelinRig, ON_STAND, ONBOARD, openingChannels, QUARTERS, TRAVEL, TURNS, UNITS_PER_MM } from '../../project-model-tour-javelin-rig-20261223.js';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const { report, faults } = check({ quick: true }), manifest = JSON.parse(read(`assets/studio-motion/${report.package}`)), rig = createJavelinRig(manifest.nodes);
const group = (name) => manifest.nodes.filter((n) => n.group === name).map((n) => n.name), mm = (name, channels) => { const at = manifest.nodes.find((n) => n.name === name).transform.position; return rig.pose(name, channels).position.map((v, k) => +((v - at[k]) / UNITS_PER_MM).toFixed(3) + 0); };

test('The package is what its generator makes, and nothing cuts into anything on any way the parts move', () => {
  assert.match(report.package, /^javelin-20261223\/manifest\.[0-9a-f]{16}\.json$/);
  // Built again where the owner's printed parts are at hand (JAVELIN_SHELLS: they are not in the repository); everywhere the files are the ones their names and the manifest say.
  if (shellsFile()) assert.equal(JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('tools/javelin-20261223/build.mjs', root)), '--check'], { encoding: 'utf8' })).manifest, report.package);
  assert.equal(report.meshes.compared, shellsFile() ? 145 : 133); assert.ok(!existsSync(new URL('tools/javelin-20261223/shells.bin.gz', root)), 'the private meshes stay out of the repository');
  const sha = (file) => createHash('sha256').update(readFileSync(new URL(`assets/studio-motion/${file}`, root))).digest('hex'); assert.ok(report.package.includes(sha(report.package).slice(0, 16)));
  for (const { url, sha256 } of Object.values(manifest.buffers)) { assert.equal(sha(`javelin-20261223/${url}`), sha256); assert.ok(url.includes(sha256.slice(0, 16))); }
  assert.deepEqual(faults, []); assert.deepEqual(report.rest, []); assert.ok(report.inside.leastMm > 1.5, `${report.inside.part} lies close under the outside`);
  assert.deepEqual(Object.keys(report.sweeps), Object.keys(SWEEPS)); assert.equal(Object.keys(SWEEPS).length, 19);
});

test('The check finds a part that is out of place', () => {
  const caught = (shift) => check({ quick: true, sweeps: {}, shift }).faults.join('\n');
  assert.match(caught({ esc_board_top_right: [0, -8, 0] }), /at rest: pack_2 cuts esc_board_top_right/); assert.match(caught({ capacitor: [0, 0, 9] }), /at rest: capacitor cuts receiver_antenna/); assert.match(caught({ transmitter: [0, 12, 0] }), /remote_id/);
});

test('Its size, its parts and its framing', () => {
  const { buffers, nodes, materials, bounds, camera } = manifest, published = JSON.parse(read('assets/studio-motion/javelin/manifest.abd6d43cbbda460e.json'));
  assert.ok(Object.values(buffers).reduce((sum, b) => sum + b.compressedBytes, 0) < 2.5e6 && nodes.length <= 240);
  assert.deepEqual([bounds, camera], [published.bounds, published.camera]);
  for (const q of QUARTERS) for (const [kind, n] of Object.entries({ wing: 3, tubes: 2, motor: 5, motor_screws: 1, leads: 3, bell: 4, propeller: 1, nut: 2, esc: 9 })) assert.equal(group(`${kind}_${q}`).length, n, `${kind}_${q}`);
  assert.deepEqual(group('nose'), ['nose', 'nose_inside', 'battery_base', 'battery_retainer']); assert.deepEqual(group('cover'), ['cover', 'cover_inside', 'cover_joint']); assert.deepEqual(group('tail'), ['tail', 'tail_inside', 'tail_deep']); assert.deepEqual(group('vent_shades'), ['vent_shades', 'vent_shades_back']);
  assert.equal(group('cover_screws').length, COVER_SCREWS.length); assert.equal(group('tail_screws').length, 4);
  assert.deepEqual(manifest.nodes.filter((n) => !n.visible).map((n) => n.group).filter((g, i, all) => all.indexOf(g) === i), ['pack_1', 'pack_2', 'stand', 'strap', 'jig', 'jig_tube']); // (the packs' folded leads: at rest they are plugged in)
  // one mesh for the four quarters, one for the eight tubes; two hands of propeller, two of each
  const shared = (names) => new Set(names.map((name) => JSON.stringify(manifest.nodes.find((n) => n.name === name).geometry))).size;
  assert.deepEqual([shared(QUARTERS.map((q) => `wing_${q}`)), shared(QUARTERS.flatMap((q) => group(`tubes_${q}`))), shared(QUARTERS.map((q) => `propeller_${q}`))], [1, 1, 2]);
  assert.ok(materials.length === SLOTS.length && materials.every((m) => m.doubleSide === false && m.name !== 'aero.001'));
});

test('Parts open along their real directions, and at rest everything is where the package puts it', () => {
  for (const node of manifest.nodes) { const at = rig.pose(node.name, {}); assert.deepEqual(at.position, node.transform.position); assert.deepEqual(at.quaternion, node.transform.quaternion); assert.equal(at.visible, node.visible); }
  assert.deepEqual(mm('nose', { nose: 1 }), [-TRAVEL.nose, 0, 0]); assert.deepEqual(mm('tail', { tail: 1 }), [TRAVEL.tail, 0, 0]); assert.deepEqual(mm('cover', { cover: 1 }), [0, 0, TRAVEL.cover]);
  const [x, y, z] = mm('wing_top_left', { quarters: 1 }); assert.ok(x === 0 && Math.abs(y + z) < 0.002 && Math.abs(Math.hypot(y, z) - TRAVEL.quarters) < 0.01);
  assert.deepEqual(mm('wing_top_left', { quarters: { top_right: 1 } }), [0, 0, 0]); assert.deepEqual(mm('camera', { nose: 0.5 }), [-TRAVEL.nose / 2, 0, 0]);
  assert.deepEqual(mm('propeller_top_left', { nuts: 1, propellers: 1 }), [-TRAVEL.propellers, 0, 0]);
  // a motor turns its own bell, propeller and nut; its base stays
  const turned = (name) => rig.pose(name, { spin: { top_left: 90 } }).quaternion[0]; assert.ok(Math.abs(turned('bell_top_left') - Math.SQRT1_2) < 1e-9 && Math.abs(turned('nut_top_left') - Math.SQRT1_2) < 1e-9); assert.equal(turned('motor_base_top_left'), 0); assert.equal(turned('bell_top_right'), 0);
  assert.deepEqual(mm('motor_screws_top_left', { motor_screws: 1 }), [TRAVEL.motor_screws, 0, 0]); assert.deepEqual(mm('vent_shades', { nose: 1 }), [-TRAVEL.nose, 0, 0]);
  assert.deepEqual(Object.keys(ON_STAND.spin).sort(), [...QUARTERS].sort());
  assert.ok(rig.pose('stand', ON_STAND).visible && rig.pose('strap', ON_STAND).visible && !rig.pose('jig', ON_STAND).visible); assert.equal(rig.pose('nothing'), null);
});

test('Each propeller turns its leading edge first, and neighbours turn opposite ways', () => {
  const list = parts();
  for (const q of QUARTERS) {
    const { position: p } = list.find((n) => n.name === `propeller_${q}`).mesh, points = Array.from({ length: p.length / 3 }, (unused, i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]).filter(([, y, z]) => Math.hypot(y, z) > 25 && Math.hypot(y, z) < 40);
    const far = points[0], one = points.filter((v) => v[1] * far[1] + v[2] * far[2] > 0), mean = [0, 1, 2].map((k) => one.reduce((s, v) => s + v[k], 0) / one.length), r = Math.hypot(mean[1], mean[2]), ahead = [-mean[2] / r, mean[1] / r].map((v) => v * TURNS[q]); // the way that blade goes
    assert.ok(one.reduce((s, v) => s + (v[0] - mean[0]) * ((v[1] - mean[1]) * ahead[0] + (v[2] - mean[2]) * ahead[1]), 0) < 0, q); // what goes first lies further forward (x falls toward the nose)
  }
  assert.deepEqual(QUARTERS.map((q) => TURNS[q]), [1, -1, 1, -1]);
});

test('What is on board: every part has a name for the tour, and goes with what it is fixed to', () => {
  const names = manifest.nodes.map((n) => n.name), listed = [...ONBOARD.bay, ...ONBOARD.packs, ...ONBOARD.joined, ...ONBOARD.tail, ...QUARTERS.flatMap((q) => ONBOARD.controller.map((kind) => `${kind}_${q}`))];
  assert.equal(new Set(listed).size, listed.length); assert.deepEqual(listed.filter((name) => !names.includes(name)), []);
  for (const name of ['power_board', 'capacitor', 'receiver_antenna', 'wires_white', 'pack_1', 'pack_joined_plug_2', 'inserts']) assert.deepEqual(mm(name, { nose: 1 }), [-TRAVEL.nose, 0, 0], name);
  for (const name of ['transmitter_lead', 'remote_id', 'tail_wires_red']) assert.deepEqual(mm(name, { tail: 1 }), [TRAVEL.tail, 0, 0], name);
  for (const q of QUARTERS) assert.deepEqual(mm(`esc_board_${q}`, { quarters: 1 }), mm(`wing_${q}`, { quarters: 1 }));
  // plugged in at rest, folded once the packs are out: never both
  for (const packs of [0, 0.2, 1]) { const seen = (name) => rig.pose(name, { packs }).visible; for (const k of [1, 2]) for (const kind of ['red', 'black', 'plug']) { assert.equal(seen(`pack_joined_${kind}_${k}`), packs === 0); assert.equal(seen(kind === 'plug' ? `pack_plug_${k}` : `pack_lead_${kind}_${k}`), packs > 0); } assert.equal(seen('pack_straps'), packs === 0); }
});

test("The package's own motion opens and closes, and turns nothing: the aircraft has not flown", () => {
  assert.ok(Object.values(openingChannels(0)).every((v) => v === 0) && Object.values(openingChannels(1)).every((v) => v === 0)); assert.ok(!('spin' in openingChannels(0.5)));
  for (const node of manifest.nodes) { assert.deepEqual(node.initialTracks, {}); assert.deepEqual(Object.keys(node.tracks).filter((k) => k !== 'position'), []); }
  assert.ok(manifest.nodes.filter((n) => /^(stand|strap|jig)/.test(n.group)).every((n) => !n.tracks.position));
});

test('The rubbed finish is a file of its own: without it a slot is drawn plain, and no published model asks for it', () => {
  const worn = manifest.materials.filter((m) => m.finish?.worn); assert.deepEqual(worn.map((m) => m.name), ['Black print, body', 'Black print, wings', 'Black print, tail']); assert.ok(worn.every((m) => m.finish.print));
  // nobody has rubbed the inside of a shell
  assert.ok(manifest.nodes.filter((n) => /_inside/.test(n.name)).every((n) => manifest.materials[n.materialIndices[0]].name === 'Black print, inside')); assert.ok(['nose_inside', 'cover_inside', 'tail_inside', 'wing_inside_top_left'].every((name) => manifest.nodes.some((n) => n.name === name)));
  assert.match(read('studio-finish-worn-print-20261223.js'), /export function worn\(/);
  const { projects } = JSON.parse(read('assets/studio-motion/index.json'));
  for (const [project, entry] of Object.entries(projects)) if (project !== 'javelin') assert.ok(JSON.parse(read(`assets/studio-motion/${entry.manifest}`)).materials.every((m) => !m.finish?.worn), project);
});

test('No maker, person or private path is named in the new files', () => {
  const files = ['tools/javelin-20261223/README.md', ...['shells.py', 'solids.mjs', 'parts.mjs', 'onboard.mjs', 'onboard-finishes.mjs', 'build.mjs', 'check.mjs'].map((f) => `tools/javelin-20261223/${f}`), 'project-model-tour-javelin-rig-20261223.js', 'studio-finish-worn-print-20261223.js', `assets/studio-motion/${report.package}`];
  for (const file of files) { assert.ok(existsSync(new URL(file, root)), file); assert.doesNotMatch(read(file), /[A-Za-z]:[\\/](?!\/)[A-Za-z]|\/Users\/|t-?motor|hobby|matek|holybro|radiomaster|foxeer|caddx|cnhl|rush ?tank|gemfan|\bkv\b/i, file); }
});
