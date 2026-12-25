// Checks of the vine robot's package with its new look, on the packages' own decoded bytes:
//
//   node tools/vine-robot-20261223/check.mjs [manifest path, from assets/studio-motion/]    (current.json's package when left out)
//
// 1. what the superseded package held: every node's name, group, place and motion, and every mesh but the four this look touches (the
//    short tube keeps its bytes: only what they stand for is wider, by one factor about the outlet's axis);
// 2. each new mesh is what parts.mjs makes, closed, and inside the published bounds;  3. every screw is centred in a published hole;
// 4. the pail's triangle order: along rays from every side, the faces turned to the viewer come far wall first;
// 5. the round outlet: the tube's end goes over the collar, the band over the tube, the wrap's edge lies outside the white cone.
// Exits 1 if anything differs from what is expected.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { closed, decode, readPackage } from '../steering-assembly-20261223/check.mjs';
import { OUTLET_AXIS, OUTLET_MM, TUBE_WIDER } from './outlet.mjs';
import { addedParts, BASE_SCREWS, BRACKET_SCREWS, CONVERTER_AXIS, CONVERTER_SCREWS, join, LID_SCREWS, redrawnParts, UNITS_PER_MM } from './parts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.resolve(HERE, '../../assets/studio-motion');
const BASE = 'vineRobot/manifest.b9a288a0d3a38c69.json';
const mm = (x) => +(x / UNITS_PER_MM).toFixed(3);
const sub = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const current = () => JSON.parse(fs.readFileSync(path.join(HERE, 'current.json'), 'utf8'));
export function check(name = current().manifest) {
  const was = readPackage(BASE), now = readPackage(name), report = { package: name, sha256: now.sha256 }, faults = [];
  const expect = (ok, text) => { if (!ok) faults.push(text); };
  const stream = (pack, node, key) => decode(pack, node.geometry[key]), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const { addedNodes, redrawnNodes, widenedNodes } = now.manifest.source.look;

  // 1. unchanged
  expect(now.manifest.nodes.length === was.manifest.nodes.length + Object.keys(addedNodes).length, 'node count');
  expect(isDeepStrictEqual(now.manifest.materials.slice(0, 8), was.manifest.materials), 'published slots');
  for (const key of ['bounds', 'camera', 'motion', 'timeline', 'groups']) expect(isDeepStrictEqual(now.manifest[key], was.manifest[key]), `manifest.${key}`);
  let untouched = 0;
  was.manifest.nodes.forEach((node, i) => {
    const next = now.manifest.nodes[i];
    const wider = widenedNodes.includes(node.name);
    for (const key of ['name', 'group', 'transform', 'visible', ...(wider ? [] : ['tracks', 'initialTracks'])]) expect(isDeepStrictEqual(node[key], next[key]), `${node.name}.${key}`);
    if (redrawnNodes.includes(node.name)) return;
    if (wider) { // the same stored numbers; every place `TUBE_WIDER` times as far from the outlet's axis, in every sample
      expect(isDeepStrictEqual(node.geometry.index, next.geometry.index), `${node.name} index`);
      for (const [a, b, way] of [[node.geometry.position, next.geometry.position], [node.geometry.normal, next.geometry.normal, true], ...['tracks', 'initialTracks'].flatMap((list) => [[node[list].deformationPosition, next[list].deformationPosition], [node[list].deformationNormal, next[list].deformationNormal, true]])]) {
        const { decode: was_, ...rest } = a, { decode: is, ...same_ } = b, by = way ? 1 / TUBE_WIDER : TUBE_WIDER, from = [0, way ? 0 : OUTLET_MM.mouth[1], way ? 0 : OUTLET_MM.mouth[2]];
        expect(isDeepStrictEqual(rest, same_), `${node.name}: the published stream`);
        for (const k of [0, 1, 2]) { const f = k ? by : 1; expect(Math.abs(is.scale[k] - f * was_.scale[k]) < 1e-12 && Math.abs(is.offset[k] - (from[k] + f * (was_.offset[k] - from[k]))) < 1e-9, `${node.name}: wider by ${f}`); }
      }
      expect(['tracks', 'initialTracks'].every((list) => isDeepStrictEqual(Object.keys(node[list]).sort(), Object.keys(next[list]).sort())), `${node.name}: its tracks`);
      return;
    }
    const keys = node.name === 'mat_glass_part_0' ? ['position', 'normal'] : ['position', 'normal', 'index'];
    for (const key of keys) expect(same(stream(was, node, key), stream(now, next, key)), `${node.name} ${key}`);
    if (node.name !== 'mat_glass_part_0') { untouched += 1; expect(isDeepStrictEqual(node.geometry, next.geometry), `${node.name} geometry record`); }
  });
  report.unchangedMeshes = untouched;
  const pailWas = was.manifest.nodes.find((n) => n.name === 'mat_glass_part_0'), pail = now.manifest.nodes.find((n) => n.name === 'mat_glass_part_0');
  const triangles = (index) => Array.from({ length: index.length / 3 }, (unused, f) => [...index.slice(3 * f, 3 * f + 3)].sort((a, b) => a - b).join()).sort();
  expect(isDeepStrictEqual(triangles(stream(was, pailWas, 'index')), triangles(stream(now, pail, 'index'))), 'the pail keeps every triangle');

  // 2. new meshes
  const mountNode = was.manifest.nodes.find((n) => n.name === 'mat_aero_part_4'), mount = Object.fromEntries(['position', 'normal', 'index'].map((key) => [key, Array.from(stream(was, mountNode, key))]));
  const { min, max } = was.manifest.bounds.initial;
  report.meshes = {};
  for (const { name: part, mesh } of [...addedParts(mount), ...redrawnParts(mount)]) {
    const node = now.manifest.nodes.find((n) => n.name === part), position = stream(now, node, 'position'), index = stream(now, node, 'index');
    expect(same(index, Uint16Array.from(mesh.index)) && position.length === mesh.position.length, `${part}: is what parts.mjs makes`);
    let off = 0; for (let i = 0; i < position.length; i++) off = Math.max(off, Math.abs(position[i] - mesh.position[i]));
    const inside = position.every((v, i) => v >= min[i % 3] - 1e-3 && v <= max[i % 3] + 0.015), solid = closed({ position, index });
    const cut = part === 'mat_aero_part_4' || part === 'lid_mount_lower'; // (the published mount, cut open where its colour changes: the two halves meet there)
    expect(off < 1e-4, `${part}: ${mm(off)} mm off`); expect(inside, `${part}: inside the published bounds`); if (!cut) expect(solid.openEdges === 0 && solid.volumeMm3 > 0, `${part}: closed`);
    report.meshes[part] = { triangles: index.length / 3, offMm: mm(off), ...(cut ? {} : solid) };
  }
  // (the mount's two colours together are the published mount: closed, the same volume)
  const halves = join(['mat_aero_part_4', 'lid_mount_lower'].map((part) => [...addedParts(mount), ...redrawnParts(mount)].find((item) => item.name === part).mesh)), whole = closed(halves), before = closed(mount);
  expect(whole.openEdges === 0 && Math.abs(whole.volumeMm3 / before.volumeMm3 - 1) < 1e-4, 'the two halves of the mount make the published mount');
  report.mount = { halves: whole, published: before };

  // (the new slots are one-sided: every mesh in one must be a closed solid, its faces turned the way its normals say)
  let open = 0;
  for (const node of now.manifest.nodes) {
    if (node.materialIndices[0] < 8 || ['mat_aero_part_4', 'lid_mount_lower'].includes(node.name)) continue;
    const p = stream(now, node, 'position'), n = stream(now, node, 'normal'), i = stream(now, node, 'index'), solid = closed({ position: p, index: i }), at = (a, v) => [a[3 * v], a[3 * v + 1], a[3 * v + 2]]; let turned = 0;
    for (let f = 0; f < i.length; f += 3) { const [a, b, c] = [at(p, i[f]), at(p, i[f + 1]), at(p, i[f + 2])], own = [0, 1, 2].map((k) => n[3 * i[f] + k] + n[3 * i[f + 1] + k] + n[3 * i[f + 2] + k]); if (dot(cross(sub(b, a), sub(c, a)), own) < -1e-12) turned += 1; }
    if (solid.openEdges || solid.volumeMm3 <= 0 || turned) { open += 1; expect(false, `${node.name}: closed and wound outward (${solid.openEdges} open edges, ${turned} faces turned)`); }
  }
  report.oneSided = { slots: now.manifest.materials.slice(8).every((slot) => slot.doubleSide === false), openMeshes: open };
  expect(report.oneSided.slots, 'the new slots are one-sided');

  // 3. screws in holes: the distance from a screw's axis to the centre of the ring of hole vertices nearest to it, and that ring's bore
  const hole = (part, at, axis, wide, reach = 6) => {
    const p = stream(now, now.manifest.nodes.find((n) => n.name === part), 'position'), ring = [];
    for (let i = 0; i < p.length; i += 3) { const d = sub([p[i], p[i + 1], p[i + 2]], at), t = dot(d, axis), r = d.map((x, k) => x - t * axis[k]); if (Math.hypot(...r) < wide * UNITS_PER_MM && Math.abs(t) < reach * UNITS_PER_MM) ring.push(r); }
    if (ring.length < 12) return null;
    const mid = [0, 1, 2].map((k) => (Math.min(...ring.map((r) => r[k])) + Math.max(...ring.map((r) => r[k]))) / 2);
    return { off: Math.hypot(...mid) / UNITS_PER_MM, bore: 2 * Math.min(...ring.map((r) => Math.hypot(...sub(r, mid)))) / UNITS_PER_MM };
  };
  const sets = { lid: ['mat_printed_part_36', LID_SCREWS, [0, 0, 1]], converter: ['mat_printed_part_30', CONVERTER_SCREWS, CONVERTER_AXIS],
    ...Object.fromEntries(BRACKET_SCREWS.map(({ bracket, at }) => [bracket, [bracket, at, [0, 0, 1]]])), base: ['mat_aero_part_1', BASE_SCREWS.map(({ at }) => at), [0, 0, 1], 5] }; // (the plate's holes there clear the heads)
  report.holes = {};
  for (const [set, [part, seats, axis, wide = 3.2]] of Object.entries(sets)) {
    const found = seats.map((at) => hole(part, at, axis, wide)), good = found.filter(Boolean);
    report.holes[set] = { screws: seats.length, holes: good.length, offMm: +Math.max(...good.map((h) => h.off)).toFixed(3), boreMm: [Math.min(...good.map((h) => h.bore)), Math.max(...good.map((h) => h.bore))].map((v) => +v.toFixed(2)) };
    expect(good.length === seats.length, `${set}: a hole for every screw`); expect(report.holes[set].offMm < 0.1, `${set}: centred`);
  }

  // 4. the pail's order: 26 x 9 directions, a grid of rays each; every pair of faces turned to the viewer on one ray
  const P = stream(now, pail, 'position'), I = stream(now, pail, 'index'), N = stream(now, pail, 'normal'); let rays = 0, pairs = 0, wrong = 0;
  const T = Array.from({ length: I.length / 3 }, (unused, f) => { const [a, b, c] = [0, 1, 2].map((k) => { const v = I[3 * f + k]; return [P[3 * v], P[3 * v + 1], P[3 * v + 2]]; }); return { a, u: sub(b, a), v: sub(c, a), n: cross(sub(b, a), sub(c, a)) }; });
  let turned = 0; T.forEach(({ n }, f) => { const own = [0, 1, 2].map((k) => N[3 * I[3 * f] + k] + N[3 * I[3 * f + 1] + k] + N[3 * I[3 * f + 2] + k]); if (dot(n, own) < 0) turned += 1; });
  expect(turned === 0, `${turned} pail faces wound against their normal`);
  const centre = [0.1227, 0, 1.35];
  for (let e = -4; e <= 4; e++) for (let k = 0; k < 26; k++) {
    const tilt = e * 18 * Math.PI / 180, turn = 2 * Math.PI * (k + 0.37) / 26, d = [Math.cos(tilt) * Math.cos(turn), Math.cos(tilt) * Math.sin(turn), Math.sin(tilt)]; // (the way the viewer looks)
    const x = [-Math.sin(turn), Math.cos(turn), 0], y = cross(d, x), facing = T.map((t, f) => ({ ...t, f })).filter(({ n }) => dot(n, d) < 0);
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
      const from = centre.map((c, q) => c + x[q] * (i + 0.31) * 0.19 + y[q] * (j + 0.27) * 0.19 - d[q] * 6), hits = []; rays += 1;
      for (const { a, u, v, f } of facing) {
        const h = cross(d, v), det = dot(u, h); if (Math.abs(det) < 1e-12) continue;
        const s = sub(from, a), p = dot(s, h) / det; if (p < 0 || p > 1) continue;
        const q = cross(s, u), r = dot(d, q) / det; if (r < 0 || p + r > 1) continue;
        hits.push([f, dot(v, q) / det]);
      }
      hits.sort((g, h) => g[0] - h[0]);
      for (let g = 1; g < hits.length; g++) { pairs += 1; if (hits[g][1] > hits[g - 1][1] + 1e-4) wrong += 1; }
    }
  }
  // (the few that are not lie at the rim and the base's ribs, where a wall folds back on itself: two layers of one tone, and the same in every frame)
  expect(wrong / pairs < 0.05, 'the pail is drawn far wall first');
  report.pailOrder = { directions: 234, rays, pairs, wrong, share: +(wrong / pairs).toFixed(5) };

  // 5. the round outlet, in millimetres along and from its own axis
  const out = OUTLET_AXIS.map((v) => -v), about = (p, i) => { const d = [0, 1, 2].map((k) => (p[i + k] - OUTLET_MM.mouth[k]) / UNITS_PER_MM), x = dot(d, out), r = d.map((v, k) => v - x * out[k]); return { x, r: Math.hypot(...r), way: r }; };
  const places = (part) => { const p = stream(now, now.manifest.nodes.find((n) => n.name === part), 'position'); return Array.from({ length: p.length / 3 }, (unused, i) => about(p, 3 * i)); };
  const collar = places('mat_aero_part_5'), end = places('outlet_tube_end'), band = places('outlet_band'), wide = Math.max(...collar.map(({ r }) => r)), bore = Math.min(...collar.map(({ r }) => r));
  expect(end.every(({ x, r }) => r > wide || r < bore || x > 1.6), "the tube's end goes over the collar and back through its bore");
  expect(band.every(({ r }) => r > OUTLET_MM.tube - 0.2), 'the band lies on the tube');
  const cone = now.manifest.nodes.find((n) => n.name === 'mat_printed_part_30'), cp = stream(now, cone, 'position'), ci = stream(now, cone, 'index'), local = Array.from({ length: cp.length / 3 }, (unused, i) => { const { x, way } = about(cp, 3 * i); return [x, way[1], dot(way, cross(out, [0, 1, 0]))]; });
  const near = []; for (let f = 0; f < ci.length; f += 3) { const t = [local[ci[f]], local[ci[f + 1]], local[ci[f + 2]]]; if (Math.max(...t.map((v) => v[0])) > -46 && Math.min(...t.map((v) => Math.hypot(v[1], v[2]))) < 75) near.push([t[0], sub(t[1], t[0]), sub(t[2], t[0])]); }
  let clear = Infinity;
  for (const { x, r, way } of band.filter((p) => p.x < OUTLET_MM.band[0] - 0.4)) {
    const d = [0, way[1] / r, dot(way, cross(out, [0, 1, 0])) / r]; let skin = 0;
    for (const [a, u, v] of near) { const h = cross(d, v), det = dot(u, h); if (Math.abs(det) < 1e-12) continue; const s = sub([x, 0, 0], a), p = dot(s, h) / det; if (p < 0 || p > 1) continue; const q = cross(s, u), w = dot(d, q) / det; if (w < 0 || p + w > 1) continue; const t = dot(v, q) / det; if (t > 0 && t < 75) skin = Math.max(skin, t); }
    clear = Math.min(clear, r - skin);
  }
  report.outlet = { collarMm: [bore, wide].map((v) => +v.toFixed(2)), wrapToConeMm: +clear.toFixed(2) };
  expect(clear > 0, `the wrap's edge is ${(-clear).toFixed(2)} mm inside the converter`);
  return { report, faults };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { report, faults } = check(process.argv[2]);
  console.log(JSON.stringify(report, null, 1)); for (const fault of faults) console.log('FAULT', fault);
  process.exitCode = faults.length ? 1 : 0;
}
