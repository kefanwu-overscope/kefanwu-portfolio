// scanner-20261223: the LiDAR scanner's package with its new look, and the package of separate pieces for later scenes.
// tools/scanner-20261223/check.mjs does the checking on the packages' own decoded bytes. These tests hold whether or not the site has
// been switched to the package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { check } from '../scanner-20261223/check.mjs';
import { decode, readPackage } from '../steering-assembly-20261223/check.mjs';
import { RING_RADIUS } from '../scanner-20261223/props.mjs';
import { BELT, BENDING, CARD, HOME, LEAD_MM, REST, SLEEVES, TRAVEL, UNITS_PER_MM, beltLine, cardPose, deform, leverAngle, placeOf, pulleyTurn, rideOf, screwTurn, sleeveLine } from '../../studio-scanner-motion-20261223.js';

const root = new URL('../../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const { report, faults } = check(), manifest = JSON.parse(read(`assets/studio-motion/${report.packages.scanner}`)), pieces = JSON.parse(read(`assets/studio-motion/${report.packages.props}`));
const slot = (m, n) => m.materials[n.materialIndices[0]], node = (name) => manifest.nodes.find((n) => n.name === name), far = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
const near = (a, b, by, text) => assert.ok(Math.abs(a - b) <= by, `${text}: ${a}, not ${b}`);

test('Both packages are what their generator makes, and every check on their bytes holds', () => {
  const made = execFileSync(process.execPath, [fileURLToPath(new URL('tools/scanner-20261223/build.mjs', root)), '--check'], { encoding: 'utf8' });
  for (const name of Object.values(report.packages)) { assert.match(name, /^scanner-20261223\/(props-)?manifest\.[0-9a-f]{16}\.json$/); assert.ok(made.includes(name), name); }
  assert.deepEqual(faults, []);
  assert.ok(report.scanner.nodes <= 220 && report.scanner.bytes < 2.5e6);
});

test('Every material the owner named is there, and each clear sheet is drawn in its order', () => {
  for (const name of ['plate_left_face', 'plate_right_face', 'truss_face']) assert.ok(slot(manifest, node(name)).finish.film, name);
  const [r, g, b] = slot(manifest, node('stop_cap')).baseColor; assert.ok(r > 5 * g && r > 5 * b, 'the stop cap is red');
  for (const side of ['front', 'left', 'right']) { assert.equal(slot(manifest, node(`foil_${side}`)).name, 'Copper foil'); assert.equal(slot(manifest, node(`foil_${side}_inner`)).name, 'Copper foil, inner face'); assert.equal(slot(manifest, node(`foil_${side}_top`)).name, 'Copper foil, faces that look up'); for (const piece of ['top', 'inner']) assert.equal(node(`foil_${side}_${piece}`).group, node(`foil_${side}`).group, 'a sheet moves as one'); }
  // the five parts of a clear sheet have one middle, or their order would change as the view turns
  const pack = readPackage(report.packages.scanner), middle = (name) => { const p = decode(pack, node(name).geometry.position), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; p.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); }); return low.map((v, k) => (v + high[k]) / 2); };
  for (const sheet of ['truss', 'plate_left', 'plate_right']) for (const piece of ['face', 'edge', 'glint', 'line']) assert.deepEqual(middle(`${sheet}_${piece}`), middle(`${sheet}_through`), `${sheet}_${piece}`);
  const looks = new Set(manifest.nodes.map((n) => slot(manifest, n).name)); assert.ok(looks.size >= 35, `${looks.size} materials`);
  assert.ok(manifest.materials.every((m) => m.doubleSide === false && m.transmission === 0));
});

test('The groups a scene needs can move on their own', () => {
  const groups = new Set(manifest.nodes.map((n) => n.group));
  for (const name of ['base', 'side_left', 'side_right', 'truss', 'gantry', 'carriage', 'tilt', 'head', 'belt', 'screw_left', 'box', 'box_back', 'foil_front', 'supply', 'supply_fan', 'stop_cap', 'sleeve_sensor']) assert.ok(groups.has(name), name);
  assert.deepEqual([...groups].sort(), Object.keys(manifest.source.look.groups).sort());
  assert.deepEqual([...new Set(pieces.nodes.map((n) => n.group))].sort(), ['controller', 'converter', 'driver', 'driver_links', 'driver_links_fine', 'fuse', 'ring', 'rule', 'target', 'terminals']);
});

test('The movement: nothing slips, nothing stretches, and the card movement is the published one', () => {
  for (const lift of [TRAVEL.lift[0], -20, 33, TRAVEL.lift[1]]) near(screwTurn(lift), -2 * Math.PI * lift / LEAD_MM, 1e-12, 'screw');
  const whole = beltLine(0).total; for (const across of [0, 41, 97, TRAVEL.across[1]]) { near(beltLine(across).total, whole, 0.06, 'belt length'); near(-pulleyTurn(across, BELT.motorRadius) * BELT.motorRadius, across, 1e-9, 'belt on its pulley'); }
  near(CARD.lift * UNITS_PER_MM, 0.22, 1e-12, 'card lift'); near(CARD.across * UNITS_PER_MM, 0.68, 1e-12, 'card across');
  assert.deepEqual(cardPose(0), REST);
  const moved = placeOf('carriage', { ...REST, lift: 10, across: 20 }); near(moved.position[0], 20 * UNITS_PER_MM, 1e-12, 'across'); near(moved.position[2], 10 * UNITS_PER_MM, 1e-12, 'up');
});

test('The sleeves keep their length and follow the head, and a small move of the scanner is a small move of the sleeve', () => {
  for (const name of Object.keys(SLEEVES)) for (const lift of [-88, -45, 0, 40, 78]) for (const across of [2.4, 60, 120, 166]) for (const head of [{}, { tilt: 0.2, pan: -0.2 }]) {
    const pose = { ...REST, lift, across, ...head }, line = sleeveLine(name, pose); let long = 0, tight = Infinity;
    for (let i = 1; i < line.length; i++) long += far(line[i], line[i - 1]);
    for (let i = 3; i < line.length - 3; i++) { const u = line[i].map((v, k) => v - line[i - 2][k]), w = line[i + 2].map((v, k) => v - line[i][k]), turn = Math.acos(Math.min(1, u.reduce((s, v, k) => s + v * w[k], 0) / Math.hypot(...u) / Math.hypot(...w))); tight = Math.min(tight, Math.hypot(...u) / Math.max(turn, 1e-4)); }
    near(long, SLEEVES[name].length, 2.5, `${name} at ${lift}, ${across}`); assert.ok(tight > 2 * SLEEVES[name].radius, `${name} bends to ${tight.toFixed(1)} mm at ${lift}, ${across}`);
    const { turn, pivot, shift } = rideOf(SLEEVES[name].rides, pose); if (!head.tilt) near(far(line[0], SLEEVES[name].from.map((v, k) => v + shift[k])), 0, 1e-9, 'its start'); assert.ok(turn && pivot);
    const next = sleeveLine(name, { ...pose, lift: Math.min(78, lift + 0.2) }); assert.ok(Math.max(...line.map((p, i) => far(p, next[i]))) < 2, `${name} jumps at ${lift}, ${across}`);
  }
});

test('The parts that bend are named, and at the published pose they are where the package has them', () => {
  assert.deepEqual(manifest.source.look.bends, [...BENDING]);
  for (const name of BENDING) { assert.ok(node(name), name); assert.ok(deform(name, REST).every(Number.isFinite), name); }
  // (the servos' leads bend only when the head turns)
  for (const name of BENDING.filter((n) => /_servo_/.test(n))) { assert.deepEqual(deform(name, { ...REST, lift: 50, across: 70 }), deform(name, REST)); assert.notDeepEqual(deform(name, { ...REST, pan: 0.2 }), deform(name, REST)); assert.equal(node(name).tracks.deformationPosition, undefined); }
});

test('The switches: open at the published pose, folded back at home, each by its own part', () => {
  const open = leverAngle('height', REST); assert.equal(leverAngle('across', REST), open);
  assert.ok(leverAngle('height', HOME) < open / 2 && leverAngle('across', HOME) < open / 2);
  assert.equal(leverAngle('across', { lift: 0, across: 0 }), open); assert.ok(HOME.across > 0 && HOME.lift < HOME.below);
});

test('The ring has the radius the page gives, and the files say nothing private', () => {
  assert.equal(RING_RADIUS, 57); const ring = pieces.nodes.find((n) => n.name === 'ring_edge').geometry.position.decode, wide = 65535 * ring.scale[0] / UNITS_PER_MM; near(wide, 114, 1, 'ring width');
  const files = ['studio-scanner-motion-20261223.js', ...['README.md', 'build.mjs', 'cad.mjs', 'check.mjs', 'contact.mjs', 'foil.mjs', 'hollows.mjs', 'kit.mjs', 'mesh.mjs', 'parts.mjs', 'props.mjs', 'slots.mjs'].map((f) => `tools/scanner-20261223/${f}`), ...Object.values(report.packages).map((f) => `assets/studio-motion/${f}`)];
  for (const file of files) assert.doesNotMatch(read(file), /[A-Za-z]:[\\/](?!\/)|Users[\\/]|drive\.google|@[a-z]+\.(com|edu)/, file);
});
