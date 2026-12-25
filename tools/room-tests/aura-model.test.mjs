// aura-20261223: the AURA front swerve module in its final layout (tools/aura-20261223/). These tests hold whether or not the site has been switched to the package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { table } from '../aura-20261223/build.mjs';
import { check, frameWidth, load } from '../aura-20261223/check.mjs';
import { linkPlaces, pitchRadius } from '../aura-20261223/chains.mjs';
import { steeringRange, SWEEPS } from '../aura-20261223/clearance.mjs';
import { links, place, STAYS_WITH_DECK, times, TURNS_WITH_STEERING, TURNS_WITH_WHEEL } from '../aura-20261223/kit.mjs';
import { PLATES } from '../aura-20261223/outlines.mjs';
import { AXLE, deckParts, DRIVE, DRIVES, flatPoint, GROUPS, LEVEL, OPENING, openingAt, PROVENANCE, SLOTS, STEERING } from '../aura-20261223/parts.mjs';
import { restNodes, SECOND_WITHOUT, SETS, whole } from '../aura-20261223/sets.mjs';

const root = new URL('../../', import.meta.url), at = (f) => fileURLToPath(new URL(f, root)), read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const { report, faults } = check(), { manifest, sets } = load(), rest = restNodes(), TURN = 2 * Math.PI;

test('The package is what its generator makes, and every check on its bytes holds', () => {
  const made = JSON.parse(execFileSync(process.execPath, [at('tools/aura-20261223/build.mjs'), '--check'], { encoding: 'utf8' }));
  assert.equal(made.manifest.file, report.package); assert.equal(made['sets-manifest'].file, report.sets); assert.deepEqual(faults, []);
  assert.ok(report.nodes[0] <= 100 && report.nodes[1] <= 220, `${report.nodes} nodes`); assert.ok(report.download.geometry < 1_000_000);
});

test('Its cover shows the module in the middle, as large as the page is told, and it still says what it takes the place of', () => {
  const was = JSON.parse(read('assets/studio-motion/aura/manifest.04a5825a491acd77.json'));
  assert.equal(manifest.camera.type, 'orthographic'); assert.ok(Math.abs(manifest.camera.orthoScale - frameWidth(manifest)) < 1e-9);
  // (the footprint is worked out from the meshes; check.mjs holds the file's camera to it)
  const told = /aura: \{ id: 'aura-20261223'.*?footprint: \{ x0: ([\d.]+), x1: ([\d.]+), y0: ([\d.]+), y1: ([\d.]+) \}/.exec(read('case-study.js')).slice(1).map(Number), seen = [report.footprint.x0, report.footprint.x1, report.footprint.y0, report.footprint.y1];
  told.forEach((v, i) => assert.ok(Math.abs(v - seen[i]) < 0.002, `${told} ${seen}`)); assert.ok(Math.abs(told[0] + told[1] - 1) < 0.003 && Math.abs(told[2] + told[3] - 1) < 0.003, 'in the middle');
  assert.equal(manifest.source.supersedesSha256, '04a5825a491acd77d00ae0caa78caf677b381ec310eab9881eada95d78203f3d'); assert.deepEqual([manifest.sampleCount, manifest.duration], [was.sampleCount, was.duration]);
});

test('Every part is in a named group and says where its shape comes from, and the README prints exactly that', () => {
  for (const { name, group, from } of rest) { assert.ok(GROUPS[group], `${name}: ${group}`); assert.ok(Object.keys(from).length && Object.keys(from).every((k) => PROVENANCE[k]), name); }
  assert.deepEqual(new Set([...rest.map((p) => p.group), 'deck_screws']), new Set(Object.keys(GROUPS)));   // (the deck's screws come with the deck)
  assert.equal(read('tools/aura-20261223/README.md').split('<!-- table -->\n')[1].split('\n<!-- /table -->')[0], table());
  assert.deepEqual(new Set([...TURNS_WITH_STEERING, ...STAYS_WITH_DECK]), new Set(Object.keys(GROUPS))); assert.ok(TURNS_WITH_WHEEL.every((g) => TURNS_WITH_STEERING.includes(g)));
});

test('No private path and no word for a person stands in the files meant for the site', () => {
  const words = ['parts', 'sets', 'kit', 'build', 'check', 'clearance', 'chains', 'mesh', 'outlines'].map((f) => read(`tools/aura-20261223/${f}.mjs`)).concat(read('tools/aura-20261223/README.md'), JSON.stringify(sets.source), sets.nodes.map((n) => n.name).join(' '));
  for (const text of words) assert.doesNotMatch(text, /[A-Za-z]:[\\/]|\/Users\/|drive\.google|OneDrive|\b(?:his|her|he|she)\b/i);
});

test('Both chains close at every angle: each pin a pitch from the next, pins on a sprocket in its gaps, an even number of links', () => {
  for (const [kind, { pitch, teeth }, wheels] of [['steering', STEERING, 80], ['drive', DRIVE, 16], ['oldSteering', { pitch: 6.35, teeth: [80, 10] }, 80]]) {
    const drive = DRIVES[kind](), r = pitchRadius(teeth[0], pitch), centre = drive.wheels[0]; assert.equal(drive.links % 2, 0);
    for (let i = -40; i <= 40; i++) {
      const turn = i * 0.0937, { pins, turns } = drive.at(turn); assert.equal(pins.length, drive.links);
      pins.forEach((p, k) => { const q = pins[(k + 1) % pins.length]; assert.ok(Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - pitch) < 1e-9, `${kind}, ${turn}: link ${k}`); });
      const seated = pins.filter((p) => Math.abs(Math.hypot(p[0] - centre.x, p[1] - centre.y) - r) < 1e-9); assert.ok(seated.length >= wheels / 3, `${kind}: ${seated.length} pins on the large wheel`);
      for (const p of seated) { const gap = (Math.atan2(p[1] - centre.y, p[0] - centre.x) - drive.gaps[0] - turn) / (TURN / wheels); assert.ok(Math.abs(gap - Math.round(gap)) < 1e-6, `${kind}: a pin stands on a tooth`); }
      assert.ok(Math.abs(turns[1] - turn * teeth[0] / teeth[1]) < 0.35 * Math.PI / 180, `${kind}: the small wheel is ${turns[1]}`);
      assert.equal(linkPlaces(pins).length, drive.links);
    }
  }
});

test('The kit: nothing moves at rest, wheel and motor sprocket turn 9 to 16, stepper and steering sprocket 18 to 80, and the matrices are plain turns', () => {
  const det = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]), about = (m, i, j) => Math.atan2(m[4 * i + j], m[4 * i + i]);
  for (const second of [false, true]) {
    for (const group of Object.keys(GROUPS)) { const m = place(group, {}, { second }); [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1].forEach((v, i) => assert.ok(Math.abs(m[i] - v) < 1e-9, `${group}: ${m}`)); }
    const steer = 0.3, wheel = 0.2, steered = place('housing', { steer }, { second }); assert.ok(Math.abs(about(steered, 0, 1) - steer) < 1e-9, 'counter-clockwise from above, whichever module');
    const rolled = place('wheel', { wheel }, { second }), pinion = place('motor_sprocket', { wheel }, { second }); assert.ok(Math.abs(about(rolled, 1, 2) + wheel) < 1e-9, 'the top of the wheel goes forward'); assert.ok(Math.abs(about(pinion, 1, 2) + wheel * 16 / 9) < 0.007);
    assert.ok(Math.abs(about(place('stepper_sprocket', { steer }, { second }), 0, 1) - (steer * 80 / 18)) < 0.007);
    for (const m of [...links('steering', { steer }, { second }).inner, ...links('drive', { steer, wheel }, { second }).outer]) assert.ok(Math.abs(det(m) - 1) < 1e-9);
    // the hub's own point under the axle, steered and rolled at once: the wheel's move is the roll first, then the steering
    const both = place('wheel', { steer, wheel }, { second }), one = times(steered, rolled); both.forEach((v, i) => assert.ok(Math.abs(v - one[i]) < 1e-9));
  }
  assert.ok(AXLE === 76.2);
});

test('Nothing runs into anything: at rest, wheel, chains, motor in its slots, old layout, opening; and the modules steer as far as the README says', () => {
  for (const [name, sweep] of Object.entries(SWEEPS)) assert.deepEqual(sweep({ step: 4 }), [], name);
  assert.deepEqual([-1, 1].map((hand) => steeringRange(hand, 2)).map(({ least, most }) => [least.degrees, most.degrees >= 170]), [[-38, true], [-24, true]]);
});

test('The opening starts closed, fades the chains before anything moves and leaves the housing where it is', () => {
  for (const group of Object.keys(GROUPS)) assert.deepEqual(openingAt(group, 0), [0, 0, 0]);
  assert.ok(OPENING.moves.every(([group, , from]) => from >= OPENING.fade.to && GROUPS[group])); assert.deepEqual(openingAt('housing', 1), [0, 0, 0]);
  assert.deepEqual(manifest.materials.filter((m) => m.tracks.opacity).map((m) => m.name), SLOTS.map((s) => s.name).filter((n) => OPENING.fade.slots.includes(n)));
});

test('Nothing hangs in the air: bracket, idlers and top mount reach the deck, their screws go into it, and the module at rest carries no screw without it', () => {
  const all = whole(), span = (list, name) => { const w = list.find((p) => p.name === name).mesh.position.filter((_, i) => i % 3 === 2); return [w.reduce((a, b) => Math.min(a, b)), w.reduce((a, b) => Math.max(a, b))]; }, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
  assert.deepEqual(span(deckParts(), 'Deck staves'), LEVEL.deck);
  for (const name of ['Blue stepper bracket', 'Near idler post', 'Far idler foot', 'Top mount']) near(span(all, name)[1], LEVEL.deck[0]);
  for (const name of ['Idler screws', 'Top mount screws', 'Bracket screws']) { assert.ok(span(all, name)[0] < LEVEL.deck[0] && span(all, name)[1] > LEVEL.deck[0] + 15, name); assert.ok(!rest.some((p) => p.name === name), name); }
});

test('The hidden sets are complete: a second module, the old layout, flat, bare and printed plates, the deck and the loose links', () => {
  const hidden = sets.nodes.slice(manifest.nodes.length), kinds = new Set(hidden.map((n) => n.group.split(':')[0])); assert.deepEqual(kinds, new Set(Object.keys(SETS)));
  assert.equal(hidden.filter((n) => n.group.startsWith('second:')).length, manifest.nodes.length - SECOND_WITHOUT.length); assert.ok(SECOND_WITHOUT.every((name) => rest.some((p) => p.name === name))); assert.equal(hidden.filter((n) => n.group === 'flat:plates').length, 3);
  // the flat plates lie side, base, side, with room for the jet between them
  const reach = (name, outline) => { const u = outline.map((p) => flatPoint(name, p)[0]); return [Math.min(...u), Math.max(...u)]; };
  const a = reach('Housing side, motor side', PLATES.sideA.outline), base = reach('Housing base with its ear', PLATES.base.outline), b = reach('Housing side, outer', PLATES.sideB.outline); assert.ok(a[1] + 8 < base[0] && base[1] + 8 < b[0], `${a} ${base} ${b}`);
});
