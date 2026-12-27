// brake-front-20270107 (its first form was brake-front-20261223): the front brake as a package (the disc 4.75 mm thick with its hub, pins, clips, pads and caliper), and the two
// kits a tour loads: the disc's six versions and the surface grinder. tools/brake-front-20261223/check.mjs does the checking on the
// files' own decoded bytes; here with fewer looks along each movement. These tests hold whether or not the site uses the package yet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { FILE, FRAME, PACKAGE, ROTOR_VERSIONS, rotorPlate, rotorVersions, versionsAt } from '../../project-model-tour-brake-rotor-20261223.js';
import { contactAt, DISC, FILE as GRINDER_FILE, MACHINE_SLOTS, PASS, PASSES, surfaceGrinder } from '../../project-model-tour-surface-grinder-20261223.js';
import { check } from '../brake-front-20261223/check.mjs';
import { ROTOR, rotorRings } from '../../project-model-tour-brake-outline-20270107.js';
import { CENTRE, OPEN, share, UNITS_PER_MM } from '../brake-front-20261223/parts.mjs';

const root = new URL('../../', import.meta.url), at = (f) => new URL(f, root), read = (f) => readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const report = check({ fine: 11, open: 6, turn: 12, passes: 1 }), manifest = JSON.parse(read(`assets/studio-motion/${PACKAGE}`));
const MODULES = ['project-model-tour-brake-rotor-20261223.js', 'project-model-tour-surface-grinder-20261223.js'], TOOL = 'tools/brake-front-20261223/';

test('The files are what the generator makes, and every check on their bytes holds', () => {
  execFileSync(process.execPath, [fileURLToPath(at(`${TOOL}build.mjs`)), '--check'], { encoding: 'utf8' });
  assert.deepEqual(report.failures, []);
  for (const f of [`assets/studio-motion/${PACKAGE}`, `assets/model-tour/brake-front-20270107/${FILE}`, `assets/model-tour/brake-front-20270107/${GRINDER_FILE}`]) assert.ok(existsSync(at(f)), f);
  assert.equal(readdirSync(at('assets/model-tour/brake-front-20270107')).length, 2); assert.equal(readdirSync(at('assets/studio-motion/brake-front-20270107')).length, 4);
});

test('29 parts in groups that move on their own, under the weight and the count asked for', () => {
  const groups = {}; for (const n of manifest.nodes) (groups[n.group] ??= []).push(n.name);
  assert.equal(manifest.project, 'brakeSim'); assert.equal(manifest.nodes.length, 29);
  assert.deepEqual(Object.keys(groups).sort(), Object.keys(OPEN).sort());
  assert.deepEqual(groups.rotor, ['rotor_face_outboard', 'rotor_face_inboard', 'rotor_cut_edge', 'rotor_hole_walls']);
  assert.equal(groups.pins.length, 6); assert.equal(groups.clips.length, 6);
  // six pins are one mesh in six places, and so are the clips
  for (const group of ['pins', 'clips']) assert.equal(new Set(manifest.nodes.filter((n) => n.group === group).map((n) => n.geometry.position.byteOffset)).size, 1, group);
  const slot = (name) => manifest.materials[manifest.nodes.find((n) => n.name === name).materialIndices[0]].name;
  assert.equal(new Set(groups.rotor.map(slot)).size, 4); assert.equal(new Set(manifest.nodes.map((n) => slot(n.name))).size, 13);
  const bytes = report.package.bytes + report.kits.versions.bytes + report.kits.grinder.bytes;
  assert.ok(bytes < 700000, `${bytes} bytes`); assert.ok(statSync(at(`assets/studio-motion/${PACKAGE}`)).size < 45000);
});

test('The disc is 4.75 mm thick and 190.5 mm across, in the published place under the published camera', () => {
  assert.equal(DISC.thickness, 4.75); assert.equal(report.disc.package.thicknessMm, 4.75);
  const was = JSON.parse(read('assets/studio-motion/brake-dr-20261005/manifest.e56b939e20fccf16.json'));
  assert.deepEqual(manifest.camera, was.camera);
  assert.ok(Math.abs(was.bounds.initial.size[1] / 190.5 - UNITS_PER_MM) < 1e-6);
  assert.deepEqual(FRAME.origin, CENTRE); assert.equal(FRAME.unit, UNITS_PER_MM);
  assert.ok(manifest.materials.every((m) => !m.emissive.some(Boolean) && m.emissiveIntensity === 0), 'no glow');
});

test('Its own movement opens it along the axle, and the first frame is the last', () => {
  assert.equal(share(0), 0); assert.equal(share(1), 0); assert.equal(share(0.5), 1);
  for (let t = 0; t <= 1; t += 0.01) assert.ok(share(t) >= 0 && share(t) <= 1);
  assert.ok(OPEN.clips < OPEN.hub && OPEN.hub < 0 && OPEN.pins > 0 && OPEN.rotor === 0, 'a clip comes off before the hub, the pins the other way');
});

test('One number says which versions stand and where the line is, and nothing is remembered', () => {
  assert.deepEqual(ROTOR_VERSIONS, ['mk7', 'diamond', 'small-holes', 'fallback', 'design-review', 'v3']);
  for (let k = 0; k < 6; k++) assert.deepEqual(versionsAt(k), [{ version: k, presence: 2 }]);
  assert.deepEqual(versionsAt(1.25), [{ version: 1, presence: 2.25 }, { version: 2, presence: 0.25 }]);
  assert.deepEqual(versionsAt(-0.75), [{ version: 5, presence: 2.25 }, { version: 0, presence: 0.25 }], 'the last goes back to the first');
  assert.deepEqual(versionsAt(-3), versionsAt(5)); assert.deepEqual(versionsAt(9), versionsAt(5)); assert.deepEqual(versionsAt(NaN), versionsAt(0));
  const kit = rotorVersions({ shown: (pose) => pose }), seen = (pose) => kit.parts.filter((part) => kit.place(part.name, pose).visible).map((part) => part.node);
  assert.deepEqual(kit.parts.map((p) => p.node), ROTOR_VERSIONS.map((id) => `rotor-${id}`));
  for (let v = -1; v <= 4; v += 1 / 64) assert.equal(seen({ at: v }).length, Number.isInteger(v) ? 1 : 2, `${v}`); // never none
  assert.deepEqual(seen({ at: 2.5, opacity: 0 }), []);
  assert.ok(kit.parts.every((p) => p.cast === false), 'a part cut by the line casts no shadow: its shadow would be whole');
  assert.throws(() => rotorVersions({}), /shown/);
});

test('The plate and its pieces stand where the disc does', () => {
  const kit = rotorPlate({ shown: () => ({ rest: {}, disc: { out: 10 } }) });
  assert.deepEqual(kit.parts.map((p) => p.node), ['plate-raw', 'plate-rest', 'plate-slugs', 'rotor-v3']);
  assert.deepEqual(kit.parts.map((p) => kit.place(p.name, {}).visible), [false, true, false, true]);
  assert.ok(Math.abs(kit.place('brake-plate-disc', {}).position[0] - 10 * UNITS_PER_MM) < 1e-12);
});

test('The grinder: the wheel passes over the whole face, and the parts that must keep together do', () => {
  assert.deepEqual([contactAt(0).x, contactAt(0).y], [-PASS.run, PASS.first]);
  const reach = Math.sqrt(PASS.wheel ** 2 - (PASS.wheel - 1) ** 2);
  assert.ok(PASS.run > DISC.radius + reach, 'at either end of a stroke the wheel is clear of the disc');
  for (let p = 0; p < PASSES; p += 0.01) { const a = contactAt(p), b = contactAt(p + 0.01); assert.ok(Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 2.5, `a jump at ${p}`); if (Math.abs(a.y - b.y) > 1e-9) assert.ok(Math.abs(a.x) > DISC.radius, `a step sideways over the disc at ${p}`); }
  const kit = surfaceGrinder({ shown: (s) => s }), s = { pass: 6.3, lift: 12, spin: 30 }, place = (id) => kit.place(`grinder-${id}`, s);
  assert.equal(kit.parts.length, 13); assert.deepEqual(place('table').position, place('tray').position); assert.deepEqual(place('head').position, place('guard').position);
  assert.ok(Math.abs(place('disc').position[0] - place('table').position[0]) < 1e-12 && Math.abs(place('disc').position[1] - place('table').position[1]) < 1e-12);
  assert.deepEqual(kit.disc(s), place('disc')); assert.equal(place('saddle').position[0], 0);
  assert.equal(kit.place('grinder-guard', { ...s, guard: 0 }).visible, false); assert.equal(kit.place('grinder-base', { ...s, machine: 0 }).visible, false);
  assert.ok(Object.keys(MACHINE_SLOTS).length === 11);
});

test('The kits wear the page’s own finishes, from the very modules the inspector loads', () => {
  const inspector = read('studio-inspector.js'), rotor = read(MODULES[0]);
  for (const name of ['studio-inspector-materials.js', 'studio-finishes-20261223.js']) { const url = inspector.match(new RegExp(`from '(\\./${name.replace(/\./g, '\\.')}[^']*)'`))?.[1]; assert.ok(url, name); assert.ok(rotor.includes(`import('${url}')`), url); }
});

test('Nothing private is written in the files, and the page’s words are not written here', () => {
  const files = [...MODULES, 'tools/room-tests/brake-front-look.test.mjs', `assets/studio-motion/${PACKAGE}`, ...readdirSync(at(TOOL)).map((f) => TOOL + f)];
  for (const f of files) { const text = read(f); assert.doesNotMatch(text, /[A-Z]:[\\/](?!\/)|[\\/]Users[\\/]|@[a-z]+\.(com|edu)/, f); assert.doesNotMatch(text, /[\u3400-\u9fff]/, f); }
});

test('V3 is the design: sixty holes in three sizes, its area, six equal seats, and the wide side of every tooth leads', () => {
  const { outer, inner, openings } = rotorRings(), area = (ring) => ring.reduce((sum, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + (x * q - p * y) / 2; }, 0);
  assert.equal(openings.length, 60); assert.deepEqual(ROTOR.rows.map(({ radius, r, count }) => [radius, r, count]), [[60, 3.6, 6], [60, 3.6, 6], [73.4, 5.08, 24], [85, 6.1, 24]]);
  const metal = Math.abs(area(outer)) - Math.abs(area(inner)) - openings.reduce((sum, ring) => sum + Math.abs(area(ring)), 0);
  assert.ok(Math.abs(metal / 14540.6 - 1) < 0.003, `${metal.toFixed(1)} mm2`); // (the design's own edges: 14,540.6 mm2)
  // A tooth's side at a radius just past its seat: where the bore's ring first crosses that radius on either side of the seat's own line, seen from outboard.
  // The wheel turns clockwise in that view when the car goes forward, so the leading side is the one at the smaller angle: it is the wider.
  const R = 44; for (let k = 0; k < 6; k++) {
    const polar = inner.map(([x, y]) => [Math.hypot(x, y), ((Math.atan2(y, x) * 180 / Math.PI - 60 * k + 540) % 360) - 180]).filter(([, a]) => Math.abs(a) < 30).sort((p, q) => p[1] - q[1]);
    const crossings = polar.slice(1).flatMap(([r, a], i) => ((r - R) * (polar[i][0] - R) < 0 ? [a] : [])), leading = Math.max(...crossings.filter((a) => a < -8)), trailing = Math.min(...crossings.filter((a) => a > 8));
    const wide = (a) => R * Math.sin(Math.abs(a) * Math.PI / 180); assert.ok(wide(leading) > 13 && wide(leading) < 15 && wide(trailing) > 8 && wide(trailing) < 9.5, `tooth ${k}: ${wide(leading).toFixed(2)} and ${wide(trailing).toFixed(2)} mm`);
  }
});
