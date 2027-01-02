// cage-20270207: the live steering model is the package before it (steering-realism-20270118) with the lower bearing cage as it is on the car: printed and
// black, its fork over the square tube, two cross screws with nuts. Nothing else of the model changes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { build, BASE, FRAME, PARTS, SLOT } from '../steering-cage-20270207/build.mjs';
import { decode, mesh, readPackage } from '../steering-assembly-20261223/check.mjs';
import { UNITS_PER_MM } from '../steering-assembly-20261223/parts.mjs';

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), entry = JSON.parse(read('assets/studio-motion/index.json')).projects.steering;
const before = readPackage(BASE), now = readPackage(entry.manifest), A = before.manifest, B = now.manifest, node = (M, name) => M.nodes.find((n) => n.name === name);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
// a node's points in the cage's own frame, in millimetres
const local = (pack, name) => { const p = decode(pack, node(pack.manifest, name).geometry.position), out = []; for (let i = 0; i < p.length; i += 3) { const d = [0, 1, 2].map((k) => (p[i + k] - FRAME.origin[k]) / UNITS_PER_MM); out.push([FRAME.x, FRAME.y, FRAME.z].map((a) => dot(a, d))); } return out; };

test('The live package is what the tool builds, from the package before it', () => {
  const made = build(); assert.deepEqual(made.entry, { manifest: entry.manifest, sha256: entry.sha256 }); assert.equal(now.sha256, entry.sha256); assert(made.grew < 80000, `${made.grew} bytes more`);
});
test('Four nodes have another shape and one of them another slot; every other part, the camera, the bounds and the motion are the ones before', () => {
  assert.deepEqual(B.nodes.map((n) => n.name), A.nodes.map((n) => n.name)); assert.deepEqual(B.materials.slice(0, A.materials.length), A.materials); assert.equal(B.materials.length, A.materials.length + 1);
  A.nodes.forEach((was, i) => { const is = B.nodes[i], { geometry: g0, materialIndices: m0, ...w } = was, { geometry: g1, materialIndices: m1, ...s } = is; assert.deepEqual(s, w, was.name);
    if (!(was.name in PARTS)) { assert.deepEqual(g1, g0, was.name); assert.deepEqual(m1, m0, was.name); } else if (was.name !== 'mat_steel_part_14') assert.deepEqual(m1, m0, `${was.name} keeps its steel`); });
  for (const key of ['motion', 'initialMotion']) assert.equal(B.buffers[key].sha256, A.buffers[key].sha256);
  for (const key of Object.keys(A)) if (!['nodes', 'materials', 'buffers', 'source'].includes(key)) assert.deepEqual(B[key], A[key], key);
});
test('The printed cage: black but not pure black, matt, not a metal, its layers square to the shaft; the tour lays no steel on it and no earlier fine mesh', () => {
  const [slot] = node(B, 'mat_steel_part_14').materialIndices.map((i) => B.materials[i]); assert.equal(slot.name, SLOT.name); assert.equal(slot.metalness, 0); assert(slot.roughness >= 0.7); assert.equal(slot.clearcoat, 0);
  const light = Math.max(...slot.baseColor.slice(0, 3)); assert(light > 0.02 && light < 0.06, `${light}`); assert.deepEqual(slot.finish.print.axis, FRAME.z); assert(Math.abs(slot.finish.print.pitch / UNITS_PER_MM - 0.5) < 1e-9);
  const tour = read('project-model-tour-steering-20261221.js'), steel = /const STEEL_PARTS = Object\.freeze\(\[([\s\S]*?)\]\)/.exec(tour)[1]; assert(!steel.includes("'mat_steel_part_14'"));
  const fine = /names: Object\.freeze\(\[\.\.\.S\(([\d, ]+)\)\]\)/.exec(tour)[1].split(',').map(Number); for (const name of Object.keys(PARTS)) assert(!fine.includes(+name.split('_').at(-1)), name);
});
test('The ring and the bearing seat are where they were; the fork holds the 19.05 mm tube; every new face looks outward', () => {
  const ring = (pack) => { const p = local(pack, 'mat_steel_part_14'), z = p.map((v) => v[2]), round = p.filter((v) => v[1] < 0 && Math.abs(v[2]) < 11).map((v) => Math.hypot(v[0], v[1])); return { top: Math.max(...z), outer: Math.max(...round), seat: p.filter((v) => Math.abs(v[2] - 5.556) < 0.02).map((v) => Math.hypot(v[0], v[1])).sort((a, b) => b - a)[0] }; };
  const a = ring(before), b = ring(now); for (const key of Object.keys(a)) assert(Math.abs(a[key] - b[key]) < 0.05, `${key} ${a[key]} ${b[key]}`);
  const tube = local(now, 'mat_steel_part_19').map((v) => v[0]); assert(Math.abs(Math.max(...tube) - Math.min(...tube) - 19.05) < 0.01);
  for (const name of Object.keys(PARTS)) { const { position: p, normal: n, index } = mesh(now, node(B, name)); let wrong = 0;
    for (let i = 0; i < index.length; i += 3) { const t = [0, 1, 2].map((k) => index[i + k]), e = (q, k) => p[3 * q + k] - p[3 * t[0] + k], [, u, v] = t;
      const face = [e(u, 1) * e(v, 2) - e(u, 2) * e(v, 1), e(u, 2) * e(v, 0) - e(u, 0) * e(v, 2), e(u, 0) * e(v, 1) - e(u, 1) * e(v, 0)], area = Math.hypot(...face); if (area > 1e-7 && t.reduce((s, q) => s + dot(face, [n[3 * q], n[3 * q + 1], n[3 * q + 2]]), 0) <= 0) wrong++; }
    assert(wrong <= index.length / 3 / 200, `${name}: ${wrong} faces look inward`); }
});
test('What is drawn from photographs is said, and no photograph, size of a screw or test is claimed', () => {
  const about = JSON.stringify(B.source.lowerCage) + read('tools/steering-cage-20270207/README.md'); assert.match(about, /photograph/); assert.doesNotMatch(about, /\bM[3-8]\b|load test|4130|[A-Z]:[\\/]/);
  assert.match(read('case-study-supplements.js'), /"label": "Lower bearing cage, printed",\n\s+"value": "Printed in PPA-CF and bolted to a square tube on the chassis\."/);
});
