// jacket-20261223: the jA/Cket cooling module's live package, covers and figures. tools/jacket-model-20261223/check.mjs does the
// checking (here in 13 poses; by hand it looks at 241). The project itself is not registered in the site yet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, earlierLayout, readPackage } from '../jacket-model-20261223/check.mjs';
import { GROUPS } from '../jacket-model-20261223/motion.mjs';
import { modulePaths } from '../jacket-model-20261223/parts.mjs';

const root = new URL('../../', import.meta.url), bytes = (f) => readFileSync(new URL(f, root)), read = (f) => bytes(f).toString('utf8').replace(/\r\n/g, '\n'), sha = (b) => createHash('sha256').update(b).digest('hex');
const { manifest, name } = readPackage(), parts = [...new Set(manifest.nodes.map((n) => n.part))];

test('The package in the tree is what the generator builds', () => {
  const run = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('tools/jacket-model-20261223/build.mjs', root)), '--check'], { encoding: 'utf8' }));
  assert.equal(run.package.manifest, name);
});

test('Its parts are closed, move as one motion that ends where it began, and none passes through another', () => {
  const { ok, failures, report } = check({ poses: 13 });
  assert.deepEqual(failures, []); assert.ok(ok);
  assert.deepEqual([report.parts, report.crossings, report.hidden], [parts.length, 0, 0]);
  assert.ok(report.travelMm.cover > report.travelMm.ring && report.travelMm.ring > report.travelMm.base && report.travelMm.base > report.travelMm.peltier && report.travelMm.peltier > report.travelMm.heatsink && report.travelMm.heatsink > 0, 'the stack opens in its order');
});

test('The earlier layout, drawn only in figure 8, is as sound: every part closed, none through another', () => {
  const { failures, report } = check({ pack: earlierLayout(), poses: 2 });
  assert.deepEqual(failures, []); assert.deepEqual([report.parts, report.crossings, report.hidden], [71, 0, 0]);
});

test('It has every part the page speaks of, and stays light', () => {
  for (const part of ['Waterblock cover', 'O-ring', 'Waterblock base', 'Cold heatsink', 'Printed air duct', 'Round air outlet', 'Cold fan rotor', 'Radiator fan upper rotor', 'Radiator fan lower rotor', 'Radiator fins', 'Pump', 'Divider sheet', 'Backboard']) assert.ok(parts.includes(part), part);
  assert.equal(parts.filter((p) => /^Peltier module \d$/.test(p)).length, 4); assert.equal(parts.filter((p) => /^Hose, /.test(p)).length, 3); assert.equal(modulePaths().water.channels.length, 16);
  assert.deepEqual([...new Set(manifest.nodes.map((n) => n.group))].sort(), [...GROUPS].sort());
  assert.ok(Object.values(manifest.buffers).reduce((s, b) => s + b.compressedBytes, 0) < 300000 && manifest.nodes.reduce((s, n) => s + n.geometry.index.count / 3, 0) < 80000);
});

test('Covers and figures are drawn from this package, and their folders are cached for good', () => {
  const rules = JSON.parse(read('vercel.json')).headers.filter((r) => r.headers.some((h) => h.value === 'public, max-age=31536000, immutable')).map((r) => r.source);
  for (const [folder, names] of [['assets/editorial/jacket-20261223/', [480, 960, 1200, 1800].map((w) => `jacket-wide-${w}.webp`)], ['assets/jacket-20261223/', ['module-on-its-board.webp', 'water-and-air.webp', 'waterblock-apart.webp', 'width-before-after.webp']]]) {
    const record = JSON.parse(read(`${folder}provenance.json`));
    assert.deepEqual(record.model, { manifest: `assets/studio-motion/jacket-20261223/${name}`, sha256: sha(bytes(`assets/studio-motion/jacket-20261223/${name}`)) });
    assert.deepEqual(record.pictures.map((p) => p.name).sort(), [...names].sort()); assert.deepEqual(readdirSync(new URL(folder, root)).sort(), [...names, 'provenance.json'].sort());
    for (const p of record.pictures) assert.equal(sha(bytes(folder + p.name)), p.sha256, p.name);
    assert.ok(rules.includes(`/${folder}:path*`), folder);
  }
  assert.ok(rules.includes('/assets/studio-motion/jacket-20261223/:path*'));
  const width = JSON.parse(read('assets/jacket-20261223/provenance.json')).pictures.find((p) => p.name === 'width-before-after.webp').measuredMm;
  assert.ok(Math.abs(width[0] - 371) < 1 && Math.abs(width[1] - 310) < 1, 'the two drawings have the widths written under them');
});
