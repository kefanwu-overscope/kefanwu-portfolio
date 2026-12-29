// steering-assembly-20261223: the live steering model has its three bearings and the lower shaft's two cross screws with their lock
// nuts. The package is the matte-steel one with nodes and slots added; tools/steering-assembly-20261223/check.mjs does the checking
// (here with fewer poses for the contact check than when it is run by hand).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { projectMotionLabels } from '../../project-motion-labels.js';
import { check, CURRENT, readPackage } from '../steering-assembly-20261223/check.mjs';
import { BEARINGS, BEARING_MM, CROSS_SCREWS } from '../steering-assembly-20261223/parts.mjs';

const root = new URL('../../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
// (realism-20270118: this package by name; the live one is made from it, and steering-realism.test.mjs checks that one)
const entry = CURRENT;
const report = check({ samples: 9, turnStep: 0 }), { manifest } = readPackage(entry.manifest);
const ADDED = {
  bearing_1_outer_ring: ['fixed_frame', 'Ground bearing steel'], bearing_1_shields: ['fixed_frame', 'Bearing shield steel'], bearing_1_inner_ring: ['wheel_and_upper_shaft', 'Ground bearing steel'],
  bearing_2_outer_ring: ['fixed_frame', 'Ground bearing steel'], bearing_2_shields: ['fixed_frame', 'Bearing shield steel'], bearing_2_inner_ring: ['wheel_and_upper_shaft', 'Ground bearing steel'],
  bearing_3_outer_ring: ['fixed_frame', 'Ground bearing steel'], bearing_3_shields: ['fixed_frame', 'Bearing shield steel'], bearing_3_inner_ring: ['lower_shaft_and_yoke', 'Ground bearing steel'],
  cross_screw_upper: ['lower_shaft_and_yoke', 'Black oxide steel'], cross_screw_lower: ['lower_shaft_and_yoke', 'Black oxide steel'],
  lock_nut_upper: ['lower_shaft_and_yoke', 'Black oxide steel'], lock_nut_upper_insert: ['lower_shaft_and_yoke', 'White nylon'],
  lock_nut_lower: ['lower_shaft_and_yoke', 'Black oxide steel'], lock_nut_lower_insert: ['lower_shaft_and_yoke', 'White nylon'],
};

test('The live steering package keeps every published node, slot, geometry byte and motion track', () => {
  assert.match(entry.manifest, /^steering-assembly-20261223\/manifest\.[0-9a-f]{16}\.json$/);
  assert.deepEqual(report.package, { superseded: 'steering-steel-20261216/manifest.7c7af81339ed349c.json', current: entry.manifest, publishedNodes: 52, addedNodes: 15, publishedGeometryBytes: 2413116,
    unchanged: { nodes: true, materials: true, geometryBytes: true, motion: true, decoded: true, otherFields: true, source: true } });
  const rule = JSON.parse(read('vercel.json')).headers.find((r) => r.source === '/assets/studio-motion/steering-assembly-20261223/:path*');
  assert.ok(rule.headers.some((h) => h.value === 'public, max-age=31536000, immutable'));
});

test('Three bearings, two cross screws and two lock nuts are added, each a closed solid as parts.mjs makes it', () => {
  assert.deepEqual(Object.fromEntries(report.parts.map((p) => [p.name, [p.group, p.slot]])), ADDED);
  assert.deepEqual([BEARINGS.length, CROSS_SCREWS.length], [3, 2]);
  assert.ok(report.parts.every((p) => p.openEdges === 0 && p.volumeMm3 > 0 && p.packingErrorMm < 0.002));
  assert.deepEqual(report.trianglesPerBearing, [4608, 4608, 4608]);
  // the CAD bearing's own sizes: 3/4 in bore, 1 5/8 in outside, 7/16 in wide
  assert.deepEqual([BEARING_MM.boreRadius, BEARING_MM.outerRadius, BEARING_MM.halfWidth].map((r) => +(2 * r / 25.4).toFixed(6)), [0.75, 1.625, 0.4375]);
  for (const [name, colour] of [['Ground bearing steel', 0.6], ['White nylon', 0.6]]) assert.ok(manifest.materials.find((m) => m.name === name).baseColor.slice(0, 3).every((c) => c > colour), `${name} is bright`);
  assert.ok(manifest.materials.find((m) => m.name === 'Black oxide steel').baseColor.slice(0, 3).every((c) => c < 0.05));
});

test('Every bearing sits on its cage bore and shaft, and the screws cross the lower shaft square, within 0.05 mm', () => {
  for (const s of report.seats) assert.ok(Math.max(s.centreOffShaftAxisMm, s.outerRingToCageBoreMm, s.innerRingToShaftMm) <= 0.05, s.bearing);
  assert.deepEqual(report.seats.map((s) => [s.cage, s.shaft]), [['mat_steel_part_15', 'mat_steel_part_13'], ['mat_steel_part_15', 'mat_steel_part_13'], ['mat_steel_part_14', 'mat_steel_part_11']]);
  for (const s of report.screws) assert.ok(s.axisOffShaftAxisMm <= 0.05 && Math.abs(s.squareToShaftDeg - 90) < 0.05, s.screw);
});

test('Inner rings, screws and nuts turn with their shafts, outer rings and shields stand still, and nothing new touches', () => {
  assert.equal(report.motion.samples, 121);
  assert.deepEqual(report.motion.still, Object.keys(ADDED).filter((name) => ADDED[name][0] === 'fixed_frame'));
  assert.deepEqual(report.contact.unexpected, {});
  // the check does see contact: a head on the shaft's flat, a screw through the pinion's hollow shank inside the shaft
  for (const id of ['upper', 'lower']) assert.ok(report.contact.seated[`cross_screw_${id}|mat_steel_part_11`] && report.contact.seated[`cross_screw_${id}|mat_steel_part_20`]);
  assert.deepEqual(report.failures, []);
});

test('The cover, both line drawings and the callout points are made from this package', () => {
  const model = `assets/studio-motion/${entry.manifest}`, sha = (f) => createHash('sha256').update(readFileSync(new URL(f, root))).digest('hex');
  const rules = JSON.parse(read('vercel.json')).headers.map((r) => r.source);
  // homepage card: the row in card-drawing-20261027.js names steering's own folder and the two files' hashes
  const row = Function(`return ${/^\s+steering: (\[.*\]),$/m.exec(read('card-drawing-20261027.js'))[1]}`)(), folder = row[6];
  // (realism-20270118: once the pages show the drawings of the package made from this one, home-models.test.mjs holds those together)
  if (folder !== 'assets/editorial/lines-20261223/') return; assert.ok(rules.includes(`/${folder}:path*`), folder);
  assert.equal(sha(`${folder}steering-600.webp`).slice(0, 12), row[0]); assert.equal(sha(`${folder}steering.webp`).slice(0, 12), row[1]);
  // project pages: detail-arrival.test.mjs checks the layers themselves
  assert.match(read('project-motion-arrival.js'), /steering: \['ff8132b861', 6, '20261223'\]/); assert.ok(rules.includes('/assets/detail-drawing-20261223/:path*'));
  for (const record of [`${folder}provenance.json`, 'assets/detail-drawing-20261223/provenance.json']) assert.deepEqual(JSON.parse(read(record)).model, { manifest: model, sha256: entry.sha256 }, record);
  // callouts: only steering's points for the "Upper shaft" stage differ from the anchors published before; the shaft's own end is
  // behind bearing 2 now, so the label names the splined end of the same shaft on the wheel side of the cage
  const label = projectMotionLabels.steering[1]; assert.equal(label.title, 'Upper shaft'); assert.equal(label.target.name, 'mat_steel_part_2');
  assert.equal(manifest.nodes.find((n) => n.name === label.target.name).group, manifest.nodes.find((n) => n.name === 'mat_steel_part_13').group);
  const now = JSON.parse(read(/const DRAWN_ANCHORS = '([^']+)';/.exec(read('project-motion-story.js'))[1])), was = JSON.parse(read('assets/detail-callouts-20261028/anchors.36cd6c30cd.json'));
  const moved = now.steering.points.flatMap((p, i) => (p.x === was.steering.points[i].x && p.y === was.steering.points[i].y ? [] : [i]));
  assert.deepEqual(moved, Array.from({ length: 17 }, (u, i) => i + 10));
  // (and a project that joined later has its own points beside them: jacket, 2026-12-24)
  const { jacket, ...others } = now; assert.ok(jacket);
  assert.deepEqual({ ...others, steering: { ...others.steering, points: was.steering.points } }, was);
});
