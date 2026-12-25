// Checks of the scanner's package and of the separate pieces, on the packages' own decoded bytes:
//
//   node tools/scanner-20261223/check.mjs             the quick checks (what the room test runs): a few seconds
//   node tools/scanner-20261223/check.mjs --sweep     and every moving part through its whole range: about a minute
//   node tools/scanner-20261223/check.mjs --folder <folder>   a trial package made with build.mjs --out
//
// 1. size, names, camera, slots;  2. meshes: closed solids, outward, normals of length 1;  3. the baked card movement is what the motion
// module says;  4. at rest nothing runs into anything but the pairs named below;  5. moving, nothing meets anything new.
// Exits 1 if anything differs from what is expected.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardPose, deform, HOME, placeOf, REST, TRAVEL, UNITS_PER_MM } from '../../studio-scanner-motion-20261223.js';
import { readBufferView } from '../../studio-motion-runtime.js';
import { decode, readPackage } from '../steering-assembly-20261223/check.mjs';
import { bodies, closed, contacts } from './contact.mjs';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/studio-motion'), FOLDER = 'scanner-20261223', PUBLISHED = 'scanner-color-20261024';
export const LIMITS = Object.freeze({ nodes: 220, bytes: 2.5e6 });

// ---- what may touch at rest: [parts, parts, deepest in mm, why] (a name ending in * stands for all that begin so) ----
const SIDES = ['left', 'right'], both = (f) => SIDES.flatMap(f);
export const TOUCHING = [
  // the CAD's own parts, kept as they are
  ['base_edge', 'stop_box', 23, 'CAD: the stop box stands flush on the base, over the edge of one of its openings (they meet in one plane)'],
  ...both((s) => [[`plate_${s}_face`, 'truss_*', 2.8, 'CAD: the top frame is let into the side plates'], [`plate_${s}_*`, `top_clamp_${s}`, 0.25, 'CAD: the side plate is a press fit in the top clamp'], [`bearing_${s}`, `end_block_${s}`, 0.1, 'CAD: bearing in its bore'], [`brass_nut_${s}`, `end_block_${s}`, 0.1, 'CAD: nut in its bore']]),
  ['truss_face', 'truss_*', 0.1, 'the same sheet, drawn in six parts'], ...both((s) => [[`plate_${s}_*`, `lower_clamp_${s}`, 0.1, 'CAD: the side plate lies against the clamp']]), ['cross_flange_*_right', 'end_block_right', 0.2, 'CAD: flange on its face'],
  // screws in their holes and rings on their hubs
  ['across_switch_mount', 'switch_mount_screws', 0.1, 'screw in its hole'], ...both((s) => [['base_*', `side_screws_${s}`, 0.15, 'screw in its hole'], [`coupling_grubs_${s}`, `coupling_${s}`, 3.5, 'grub screw in its thread; the dark in the slits']]),
  ['tilt_servo', 'tilt_servo_screws', 0.1, 'screw on its case'], ['pan_servo', 'pan_servo_screws', 0.1, 'screw on its case'], ['back_fan_ring', 'back_fan_rotor', 0.1, 'line on the hub'], ['front_fan_ring', 'front_fan_rotor', 0.1, 'line on the hub'],
  // dark mouths of holes the CAD does not have, on the part they are in; the belt under its clamps' screws; a screw in the wood
  ...both((s) => ['low', 'top'].map((k) => [`flange_${k}_grubs_${s}`, `flange_${k}_${s}`, 0.1, 'mouth of a hole in the hub'])), ['cross_flange_grubs', 'cross_flange_*', 0.1, 'mouth of a hole in the hub'], ['stop_box', 'stop_box_holes', 0.1, 'mouth of a hole in the front'], ['box_back_plate', 'back_plate_holes', 0.1, 'mouth of a hole in the plate'],
  ...both((s) => ['low', 'top'].map((k) => [`flange_${k}_${s}`, `flange_${k}_screws_${s}`, 0.2, 'screw through the flange'])), ['cross_flange_*', 'cross_flange_screws', 0.2, 'screw through the flange'],
  ['belt', 'belt_clamps', 2.5, 'the screw goes through the belt\'s end'], ['back_plate_screw', 'base_*', 1.2, 'screwed into the wood'],
  // the foil: three sheets that lap over each other, each with its inner face
  ['foil_*', 'foil_*', 0.5, 'sheets lapped on each other; a sheet and its inner face'],
  ['foil_front*', 'vent_ties', 0.6, 'ties laid over the foil and into its openings'],
  // wires: into plugs, boxes and the mouth of the sleeve
  ['height_switch_foot', 'height_wire_*', 0.5, 'wire on its terminal'], ['across_switch_foot', 'across_wire_*', 0.5, 'wire on its terminal'], ['across_wire_*', 'stop_box', 0.8, 'wire into the box'], ['across_wire_*', 'stop_box_holes', 0.8, 'wire into the box'],
  ['tilt_servo', 'tilt_servo_*', 0.4, 'wires leave the case'], ['pan_servo', 'pan_servo_*', 0.4, 'wires leave the case'], ['tilt_servo_*', 'tilt_servo_*', 0.2, 'wires of one flat lead'], ['pan_servo_*', 'pan_servo_*', 0.2, 'wires of one flat lead'], ['tilt_servo_*', 'pan_servo_*', 0.6, 'leads side by side in the sleeve\'s mouth'],
  ['cross_motor_caps', 'sleeve_motor', 1.4, 'the sleeve\'s end stands in the motor\'s back'],
  ['sleeve_sensor', 'tilt_servo_*', 1.6, 'wires in the sleeve\'s mouth'], ['pan_servo_*', 'sleeve_sensor', 1.6, 'wires in the sleeve\'s mouth'],
  ['fuse_wire', 'stop_box', 0.8, 'wire into the box'], ['fuse_holder', 'fuse_wire', 0.8, 'wire into the holder'], ['fuse_wire', 'supply_*', 0.8, 'wire into the terminals'], ['fuse_wire', 'stop_box_holes', 0.8, 'wire into the box'], ['back_fan_lead', 'box_back_plate', 0.8, 'lead through the plate'], ['back_fan_lead', 'back_plate_holes', 0.8, 'lead through the plate'],
].map(([a, b, deepest, why]) => ({ a, b, deepest, why }));
const like = (pattern, name) => (pattern.includes('*') ? new RegExp(`^${pattern.replace('*', '.*')}$`).test(name) : pattern === name);
// What only touches while moving: the lever the across switch is pressed by.
export const PRESSED = [{ a: 'across_lever', b: 'tilt_servo', deepest: 1.5, why: 'the tilt servo presses the across switch\'s lever home' }];
const allowed = (pair, deep, list) => { const [x, y] = pair.split(' + '); return list.some(({ a, b, deepest }) => deep <= deepest && ((like(a, x) && like(b, y)) || (like(a, y) && like(b, x)))); };

// ---- the poses of the sweep ----
export function sweepPoses(whole = false) {
  const lifts = whole ? [-88, -84, -81, -70, -60, -45, -30, -15, 15, 30, 45, 60, 70, 78] : [-88, -30, 78], acrosses = whole ? [0, 20, 40, 60, 83, 105, 125, 145, 166] : [0, 83, 166], out = [];
  for (const lift of lifts) for (const a of acrosses) out.push({ lift, across: lift < HOME.below ? Math.max(HOME.across, a) : a });
  const turns = whole ? [-0.26, -0.13, 0, 0.13, 0.26] : [-0.26, 0.26]; for (const tilt of turns) for (const pan of turns) if (tilt || pan) out.push({ tilt, pan }, ...(whole ? [{ tilt, pan, lift: -88, across: 83 }] : []));
  for (const press of whole ? [0.25, 0.5, 0.75, 1] : [1]) out.push({ press });
  if (whole) for (const fans of [0.2, 0.5]) out.push({ fans });
  return out;
}

export function check({ folder = null, sweep = false } = {}) {
  const dir = folder ? path.resolve(folder) : path.join(STUDIO, FOLDER), find = (start) => path.relative(STUDIO, path.join(dir, fs.readdirSync(dir).find((f) => new RegExp(`^${start}[0-9a-f]{16}\\.json$`).test(f)))).replaceAll('\\', '/');
  const scanner = readPackage(find('manifest\\.')), props = readPackage(find('props-manifest\\.')), was = JSON.parse(fs.readFileSync(path.join(STUDIO, PUBLISHED, fs.readdirSync(path.join(STUDIO, PUBLISHED)).find((f) => /^manifest\.[0-9a-f]{16}\.json$/.test(f)))));
  const report = { packages: { scanner: scanner.name, props: props.name } }, faults = [], expect = (ok, text) => { if (!ok) faults.push(text); };

  // 1. size, names, camera, slots
  for (const [key, pack] of Object.entries({ scanner, props })) {
    const { nodes, materials, buffers, source: { look } } = pack.manifest, names = nodes.map((n) => n.name), bytes = Object.values(buffers).reduce((s, b) => s + b.compressedBytes, 0) + fs.statSync(path.join(STUDIO, pack.name)).size;
    report[key] = { nodes: nodes.length, bytes, slots: materials.length, triangles: nodes.reduce((s, n) => s + n.geometry.index.count / 3, 0) };
    expect(nodes.length <= LIMITS.nodes, `${key}: ${nodes.length} nodes`); expect(bytes < LIMITS.bytes, `${key}: ${bytes} bytes`); expect(new Set(names).size === names.length, `${key}: names repeat`);
    expect(nodes.every((n) => look.groups[n.group]), `${key}: a group is not described`); expect(nodes.every((n) => !materials[n.materialIndices[0]].vertexColors || n.geometry.color), `${key}: a part of a slot with vertex colours has none, and would be drawn black`); expect(materials.every((m) => m.doubleSide === false && m.transmission === 0), `${key}: slots are one-sided`);
    expect(materials.every((m, i) => nodes.some((n) => n.materialIndices.includes(i))), `${key}: a slot is not used`);
    expect(names.every((name) => Object.values(look.knownFrom).flat().includes(name)), `${key}: a part does not say how it is known`);
  }
  const { manifest } = scanner; expect(JSON.stringify(manifest.camera) === JSON.stringify(was.camera), 'the camera is the published one');
  for (const key of ['schema', 'project', 'sampleCount', 'duration']) expect(manifest[key] === was[key], `${key} is the published one`);

  // 2. meshes. Sheets that are drawn in several parts are closed together; the foil and the contacts are skins on another part.
  const together = [['base_face', 'base_scorch', 'base_edge'], ...['truss', 'plate_left', 'plate_right'].map((n) => ['face', 'edge', 'blue', 'glint', 'line'].map((p) => `${n}_${p}`)), ...['ring', 'stem', 'target', 'feet'].map((n) => [`${n}_face`, `${n}_edge`])], skins = /^(foil_|.*_through$|belt$)/;
  // (each stream is rounded by itself, to at most 0.007 mm: corners of a sheet's parts are joined when they are within 0.012 mm)
  const solid = (nodes, pack) => {
    const all = { position: [], index: [] }, cell = 0.012 * UNITS_PER_MM, near = new Map();
    for (const node of nodes) {
      const p = decode(pack, node.geometry.position), own = []; for (let i = 0; i < p.length; i += 3) {
        const v = [p[i], p[i + 1], p[i + 2]], c = v.map((x) => Math.floor(x / cell)); let id = -1;
        if (nodes.length > 1) for (let k = 0; k < 27 && id < 0; k++) for (const w of near.get(`${c[0] + (k % 3) - 1},${c[1] + (Math.floor(k / 3) % 3) - 1},${c[2] + Math.floor(k / 9) - 1}`) || []) if (Math.hypot(...v.map((x, q) => x - all.position[3 * w + q])) < cell) { id = w; break; }
        if (id < 0) { id = all.position.length / 3; all.position.push(...v); if (nodes.length > 1) { const key = c.join(); near.has(key) ? near.get(key).push(id) : near.set(key, [id]); } }
        own.push(id);
      }
      for (const i of decode(pack, node.geometry.index)) all.index.push(own[i]);
    }
    return closed(all);
  };
  // A board with flat marks on it (the breadboards' holes, the stripe on the capacitor): every piece of the mesh that is not closed has to be such a mark.
  const marked = /^(driver|controller)_board$/, flatMarks = (node, pack) => {
    const p = decode(pack, node.geometry.position), index = decode(pack, node.geometry.index), ids = new Map(), id = [], up = [], find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < p.length; i += 3) { const key = `${p[i]},${p[i + 1]},${p[i + 2]}`; if (!ids.has(key)) { ids.set(key, up.length); up.push(up.length); } id.push(ids.get(key)); }
    for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) up[find(id[index[t]])] = find(id[index[t + k]]);
    const groups = new Map(); for (let t = 0; t < index.length; t += 3) { const g = find(id[index[t]]); (groups.get(g) || groups.set(g, []).get(g)).push(index[t], index[t + 1], index[t + 2]); }
    let open = 0; for (const list of groups.values()) { if (closed({ position: p, index: list }).openEdges === 0) continue; const size = [0, 1, 2].map((c) => { const v = list.map((i) => p[3 * i + c]); return Math.max(...v) - Math.min(...v); }); if (Math.min(...size) > 0.25 * UNITS_PER_MM) open += 1; }
    return { open, pieces: groups.size };
  };
  let shapes = 0;
  for (const pack of [scanner, props]) {
    const { nodes } = pack.manifest, seen = new Set();
    for (const node of nodes) {
      const key = JSON.stringify(node.geometry); if (seen.has(key)) continue; seen.add(key); shapes += 1;
      const normal = decode(pack, node.geometry.normal), position = decode(pack, node.geometry.position); let worst = 0; for (let i = 0; i < normal.length; i += 3) worst = Math.max(worst, Math.abs(Math.hypot(normal[i], normal[i + 1], normal[i + 2]) - 1));
      expect(worst < 0.01 && position.every(Number.isFinite), `${node.name}: normals`);
      if (skins.test(node.name) || together.some((set) => set.includes(node.name))) continue;
      if (marked.test(node.name)) { const { open, pieces } = flatMarks(node, pack); expect(open === 0 && pieces > 100, `${node.name}: ${open} of ${pieces} pieces open`); continue; }
      const { openEdges, volumeMm3 } = solid([node], pack); expect(openEdges === 0 && volumeMm3 > 0, `${node.name}: ${openEdges} open edges, ${volumeMm3} mm3`);
    }
    for (const set of together) { const found = set.map((name) => nodes.find((n) => n.name === name)); if (!found[0]) continue; const { openEdges, volumeMm3 } = solid(found, pack); expect(openEdges === 0 && volumeMm3 > 0, `${set[0]} and the rest of its sheet: ${openEdges} open edges, ${volumeMm3} mm3`); }
  }
  report.shapes = shapes;
  // each clear sheet: its far edges, its faces, its near edges, those against blue parts, the light and the dark line along their corners, one after the other
  const names = manifest.nodes.map((n) => n.name); for (const sheet of ['truss', 'plate_left', 'plate_right']) { const at = names.indexOf(`${sheet}_through`); expect(['through', 'face', 'edge', 'blue', 'glint', 'line'].every((p, k) => names[at + k] === `${sheet}_${p}`), `${sheet}: drawn in order`); }

  // 3. the baked movement
  const { rides, bends } = manifest.source.look, of = Object.fromEntries(Object.entries(rides).flatMap(([ride, list]) => list.map((name) => [name, ride]))); let off = 0;
  for (const frame of [0, 7, 30, 45, 60, 90, 120]) {
    const pose = cardPose(frame / 120), read = (d) => { const view = readBufferView(scanner.buffer.motion.buffer, d), at = d.frameMap ? readBufferView(scanner.buffer.motion.buffer, d.frameMap)[frame] : frame; return view.slice(at * d.valuesPerFrame, (at + 1) * d.valuesPerFrame); };
    for (const node of manifest.nodes) {
      const want = placeOf(of[node.name], pose, node.transform.position, node.transform.quaternion), p = node.tracks.position ? read(node.tracks.position) : node.transform.position, q = node.tracks.quaternion ? read(node.tracks.quaternion) : node.transform.quaternion;
      const far = Math.max(...want.position.map((v, k) => Math.abs(v - p[k]))) / UNITS_PER_MM, turned = 1 - Math.abs(want.quaternion.reduce((s, v, k) => s + v * q[k], 0)); off = Math.max(off, far); expect(far < 0.01 && turned < 1e-6, `${node.name}: frame ${frame}, ${far.toFixed(3)} mm off`);
      if (bends.includes(node.name) && node.tracks.deformationPosition) { const points = deform(node.name, pose), had = read(node.tracks.deformationPosition); let most = 0; for (let i = 0; i < points.length; i++) most = Math.max(most, Math.abs(points[i] - had[i])); most /= UNITS_PER_MM; off = Math.max(off, most); expect(points.length === had.length && most < 0.03, `${node.name}: bends ${most.toFixed(3)} mm off at frame ${frame}`); }
    }
  }
  report.bakedMovementOffMm = +off.toFixed(4);

  // 4. at rest
  const list = bodies(scanner), rest = contacts(list, REST), pieces = contacts(bodies(props), REST);
  for (const [pair, deep] of rest) expect(allowed(pair, deep, TOUCHING), `at rest: ${pair}, ${deep} mm`);
  report.rest = { bodies: list.length, touching: rest.size };
  for (const [pair, deep] of pieces) expect(/^(driver|controller|converter|terminals)_/.test(pair) && deep < 2.4, `pieces: ${pair}, ${deep} mm`); // (jumpers and the capacitor's leads in their holes, parts let into their boards)

  // 5. moving: pairs that move against each other
  const only = (a, b) => a.ride !== b.ride || a.deforms || b.deforms, poses = sweepPoses(sweep), met = new Map();
  for (const part of poses) for (const [pair, deep] of contacts(list, { ...REST, ...part }, { only })) { if (deep <= Math.max(0.03, (rest.get(pair) || 0) + 0.03) || allowed(pair, deep, [...TOUCHING, ...PRESSED])) continue; if (!(met.get(pair)?.deep > deep)) met.set(pair, { deep, at: part }); }
  for (const [pair, { deep, at }] of met) expect(false, `moving: ${pair}, ${deep} mm at ${JSON.stringify(at)}`);
  report.sweep = { poses: poses.length, travelMm: TRAVEL, newContacts: met.size };
  return { report, faults };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--folder'), { report, faults } = check({ folder: at > 0 ? process.argv[at + 1] : null, sweep: process.argv.includes('--sweep') });
  console.log(JSON.stringify(report, null, 1)); for (const fault of faults) console.log('FAULT', fault);
  process.exitCode = faults.length ? 1 : 0;
}
