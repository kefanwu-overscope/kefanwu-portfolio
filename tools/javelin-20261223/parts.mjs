// The Javelin's parts, one file for shape and colour. README.md says where every number comes from.
//
// Millimetres, in the aircraft's own frame: x along the body (nose at -x), y to starboard, z up through the cover, origin on the
// body's axis at the middle of its length. build.mjs scales it to the site's model units and writes the package.
// A part is { name, group, slot, mesh, at, turn, visible }: its mesh is drawn about its own origin, `at` is that origin's place, `turn` its
// turn about the body's axis (degrees, y toward z). Parts with the same `mesh` share one geometry.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { ONBOARD_NOSE, ONBOARD_TAIL, onboard } from './onboard.mjs';
import { ONBOARD_SLOTS } from './onboard-finishes.mjs';
import { add, box, circle, clean, cross, dot, fillet, join, lathe, lay, length, loft, map, mix, move, outward, prism, RAD, rounded, scale, shade, smooth, sub, sweep, through, turnX, unit } from './solids.mjs';

export const UNITS_PER_MM = 2.8 / 543.7;                    // the published model's own scale: 543.7 mm nose to fins is 2.8 units
export const AXIS_Z = 0.7871454358100891;                   // the body's axis in the published frame
export const QUARTERS = ['top_left', 'bottom_left', 'bottom_right', 'top_right']; // the same quarter, turned 90 degrees each time
export const SPAN = [0, -Math.SQRT1_2, Math.SQRT1_2], ACROSS = [0, Math.SQRT1_2, Math.SQRT1_2]; // the top left quarter's: out along the wing, and across it
export const ROTOR = { radius: 129.01, mount: 43.8 };       // the motor's axis from the body's, and the face it is screwed to
export const PROPELLER = { diameter: 127, pitch: 127, hub: 6, angle: 121 };
export const TUBE = { outer: 1.5, bore: 0.75, length: 92.6, from: 34.9, at: [69.303, 77.303], bought: 240 };
export const PACK = { size: [95.6, 34.6, 37.6], at: [[-23.39, 0, 6.95], [84.54, 0, 6.95]] }; // standing on the printed rails (their top is at z -12)
export const STAND = { x: [-38.3, 111.4], radius: 41.85, chord: 27.1, bevel: 37.4, web: 17.2, foot: 81, height: 95.6, floor: -127 };
export const JOINT = 0.12, COVER_GAP = 0.22;
const AIR = [0, 26.6, 13], LEAN = 23.1;                                   // the airspeed sensor's board, its middle
const NOSE = ['nose', 'vent_shades', 'cover', 'cover_screws', 'flight_controller', 'gnss', 'airspeed_sensor', 'camera', 'pitot', 'pack_1', 'pack_2', ...ONBOARD_NOSE], TAIL = ['tail', 'tail_screws', 'transmitter', 'antenna', ...ONBOARD_TAIL];
const chordZ = -Math.sqrt(STAND.radius ** 2 - STAND.chord ** 2);

// ---- colours (sRGB) and surface: read from the photographs beside the site's own light; the pack, boards and jig are schematic ----
const print = { axis: [1, 0, 0], from: -260 * UNITS_PER_MM, to: 280 * UNITS_PER_MM, pitch: 0.3 * UNITS_PER_MM, width: 0.32, line: '#232121' };
const worn = { scale: 1 / UNITS_PER_MM, tone: '#525150', rings: 0.55, along: 1, scratches: 0.8, edges: 0.35, shadow: 0.5 }, bands = { around: 84, reach: 42.6, soft: 24, weight: 0.32 };
const HOLLOWS = { at: [-129.01 * Math.SQRT1_2, 129.01 * Math.SQRT1_2], ring: 9.5, radius: 3.1, from: 50, to: 80 };   // the four round a pod, a motor screw at the front end of each
export const SLOTS = [
  { name: 'Black print, body', srgb: '#141414', metalness: 0, roughness: 0.38, finish: { print, worn: { ...worn, share: 0.47, scratches: 1.1, bands: { ...bands, from: -205, to: 24, pitch: 3.7 } }, specular: 0.95 } },
  { name: 'Black print, wings', srgb: '#161616', metalness: 0, roughness: 0.4, finish: { print: { ...print, line: '#242222' }, worn: { ...worn, hollows: HOLLOWS, tone: '#575554', share: 0.48, rings: 0.12, along: 0.8, scratches: 0.8, edges: 0.5, within: [106, 120] }, specular: 0.85 } },
  { name: 'Black print, tail', srgb: '#151515', metalness: 0, roughness: 0.4, finish: { print: { ...print, line: '#232121' }, worn: { ...worn, tone: '#535251', share: 0.5, rings: 0.4, along: 0.7, scratches: 0.85, edges: 0.3, bands: { ...bands, weight: 0.28, from: 150, to: 206, pitch: 3.4 } }, specular: 0.9 } },
  { name: 'Black print, inside', srgb: '#1a1a1b', metalness: 0, roughness: 0.7, finish: { print, specular: 0.25 } },
  { name: 'Matt black', srgb: '#060607', metalness: 0, roughness: 1, finish: { specular: 0 } },
  { name: 'Black oxide screws', srgb: '#2b2c2f', metalness: 0.8, roughness: 0.3 },
  { name: 'Carbon tube', srgb: '#1b1d21', metalness: 0.1, roughness: 0.3, clearcoat: 0.5 },
  { name: 'Black anodised motor', srgb: '#212324', metalness: 0.75, roughness: 0.42 },
  { name: 'Dark motor face', srgb: '#343b40', metalness: 0.7, roughness: 0.42 },
  { name: 'Motor foot', srgb: '#98a3a2', metalness: 1, roughness: 0.22 },
  { name: 'Bright cut edge', srgb: '#dfe3e6', metalness: 1, roughness: 0.2 },
  { name: 'Copper windings', srgb: '#8a3a1c', metalness: 0.9, roughness: 0.32 },
  { name: 'Coil insulation', srgb: '#262c10', metalness: 0, roughness: 0.5 },
  { name: 'Stator iron', srgb: '#4a4844', metalness: 0.8, roughness: 0.5 },
  { name: 'Polished nut', srgb: '#eceef0', metalness: 1, roughness: 0.08 },
  { name: 'Plain steel', srgb: '#b4b8bb', metalness: 1, roughness: 0.3 },
  { name: 'Black propeller', srgb: '#1b1b1c', metalness: 0, roughness: 0.36, clearcoat: 0.18 },
  { name: 'Black rubber', srgb: '#131315', metalness: 0, roughness: 0.55 },
  { name: 'White antenna', srgb: '#b4b8bb', metalness: 0, roughness: 0.32 },
  { name: 'White stand', srgb: '#bfbdb9', metalness: 0, roughness: 0.62, glow: 0.05, finish: { print: { axis: [1, 0, 0], from: -60 * UNITS_PER_MM, to: 120 * UNITS_PER_MM, pitch: 0.3 * UNITS_PER_MM, width: 0.4, line: '#b9b7b3' } } },
  { name: 'Circuit board', srgb: '#152230', metalness: 0, roughness: 0.42, clearcoat: 0.3 },
  { name: 'Board parts', srgb: '#25272a', metalness: 0, roughness: 0.5 },
  { name: 'Camera bore', srgb: '#0e0e0f', metalness: 0, roughness: 0.5, finish: { specular: 0.4 } },
  { name: 'Glass', srgb: '#0b0d12', metalness: 0, roughness: 0.05, clearcoat: 1 },
  { name: 'Black webbing', srgb: '#242425', metalness: 0, roughness: 0.85, finish: { print: { axis: [0, 0, 1], from: -180 * UNITS_PER_MM, to: 180 * UNITS_PER_MM, pitch: 0.9 * UNITS_PER_MM, width: 0.4, line: '#0f0f10' }, specular: 0.4 } },
  { name: 'Black webbing, across', srgb: '#242425', metalness: 0, roughness: 0.85, finish: { print: { axis: [0, 1, 0], from: -180 * UNITS_PER_MM, to: 180 * UNITS_PER_MM, pitch: 0.9 * UNITS_PER_MM, width: 0.4, line: '#0f0f10' }, specular: 0.4 } },
  { name: 'Webbing nap', srgb: '#1c1c1d', metalness: 0, roughness: 1, finish: { specular: 0.15 } },
  { name: 'Red stitching', srgb: '#8d1a1d', metalness: 0, roughness: 0.8 },
  { name: 'Jig print', srgb: '#6f7478', metalness: 0, roughness: 0.6, finish: { print: { axis: [0, 0, 1], from: -130 * UNITS_PER_MM, to: 130 * UNITS_PER_MM, pitch: 0.4 * UNITS_PER_MM, width: 0.4, line: '#5d6266' } } },
  ...ONBOARD_SLOTS,
];

// ---- the printed parts, from the owner's CAD (shells.py) ----
const VENTS = [[25, 62.5], [117.5, 155], [205, 242.5], [297.5, 335]]; // the four openings in the nose, in degrees round the axis from the cover's side
// Those meshes are close copies of the owner's own part shapes and are not in the repository, only the finished package is: say where they are with
// `--shells <file>` or the environment variable JAVELIN_SHELLS. Without them the package cannot be built; its other parts can still be checked.
export function shellsFile() { const at = process.argv.indexOf('--shells'); return (at > 0 && process.argv[at + 1]) || process.env.JAVELIN_SHELLS || null; }
export function readShells(file = shellsFile()) {
  if (!file) return null;
  const raw = gunzipSync(fs.readFileSync(file)), length = raw.readUInt32LE(4), { parts } = JSON.parse(raw.subarray(8, 8 + length)), out = {};
  for (const [name, { vertices, triangles, at }] of Object.entries(parts)) {
    const from = raw.byteOffset + 8 + length + at, take = (Type, start, count) => new Type(raw.buffer.slice(from + start, from + start + 4 * count));
    out[name] = { position: take(Float32Array, 0, 3 * vertices), normal: take(Float32Array, 12 * vertices, 3 * vertices), index: take(Uint32Array, 24 * vertices, 3 * triangles) };
  }
  // Three fits have no room at all in the CAD (radius 38 on 38): each quarter's tabs in the tail, the lip along its side that laps
  // under the next quarter, and the battery base, whose floor runs through that lip. Tabs and lip are drawn 0.3 mm in, the base's
  // floor 2.4 mm up onto the lip, so that parts come off without cutting into each other.
  const radially = (q, fn) => { for (let i = 0; i < q.length; i += 3) { const r = Math.hypot(q[i + 1], q[i + 2]), to = fn(r, q[i], q[i + 1], q[i + 2]); q[i + 1] *= to / r; q[i + 2] *= to / r; } };
  radially(out.quarter.position, (r, x, y, z) => (Math.abs(r - 38) < 0.06 && (x > 139.6 || y > -0.35 || z < 0.35) ? r - 0.3 : r));
  radially(out.battery_base.position, (r) => (r > 31 ? 31 + (r - 31) * 4.6 / 7 : r));
  const { position: q, index } = out.battery_base, three = (list) => Array.from({ length: list.length / 3 }, (unused, i) => [list[3 * i], list[3 * i + 1], list[3 * i + 2]]);
  out.battery_base = shade({ p: three(q), t: three(index) }, 30);
  // The nose, its cover, the quarters and the tail, each in two: the outside, rubbed satin, and everything behind it (the bay, the walls of
  // vents and holes, the tabs), which nobody has rubbed. The outside is a turned shape: its radius is read off the parts, for the tail
  // between its fins, which stand on the axes.
  const rows = 500, reach = new Float64Array(rows), step = (x) => Math.max(0, Math.min(rows - 1.001, x + 222));
  for (const name of ['nose', 'cover', 'quarter', 'tail']) { const { position } = out[name]; for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3), r = Math.hypot(y, z), k = Math.round(step(x)); if (r > 41.9 || (name === 'tail' && Math.min(Math.abs(y), Math.abs(z)) < 0.4 * r)) continue; reach[k] = Math.max(reach[k], r); } }
  for (let k = 1, last = 0; k < rows; k++) if (reach[k] > (k < 380 ? 0.97 : 0.85) * reach[last]) { for (let i = last + 1; i < k; i++) reach[i] = mix(reach[last], reach[k], (i - last) / (k - last)); last = k; }
  const hull = (x) => { const k = Math.floor(step(x)); return mix(reach[k], reach[k + 1], step(x) - k); };
  const split = new Map();
  for (const name of ['nose', 'cover', 'quarter', 'tail']) {
    const { position: p, normal: n, index: t } = name === 'tail' ? slicedAt(out[name], DEEP) : out[name], halves = [[], [], []], skin = outside(name, p, t, hull);
    for (let i = 0; i < t.length; i += 3) halves[skin[i / 3] === 1 ? 0 : name === 'tail' && !skin[i / 3] && [0, 1, 2].every((k) => p[3 * t[i + k]] > DEEP - 1e-3) ? 2 : 1].push(t[i], t[i + 1], t[i + 2]);
    if (name === 'nose' || name === 'cover') { const inner = new Set(halves[1]), done = new Set(); // an edge the outside shares with a rim that meets it at a slight angle takes the hull's own normal, not one between the two
      for (const v of halves[0]) { if (!inner.has(v) || done.has(v)) continue; done.add(v); const [x, y, z] = p.subarray(3 * v, 3 * v + 3), r = Math.hypot(y, z), own = unit([(hull(x - 3) - hull(x + 3)) / 6, y / r, z / r]);
        if (dot(own, n.subarray(3 * v, 3 * v + 3)) > 0.8) { split.set(`${name}${v}`, own); } } }
    halves.forEach((list, k) => {
      if (!list.length) return;
      const to = new Map(), index = Uint32Array.from(list, (v) => { if (!to.has(v)) to.set(v, to.size); return to.get(v); }), some = (from) => { const all = new Float32Array(3 * to.size); for (const [v, i] of to) all.set((from === n && k === 0 && split.get(`${name}${v}`)) || from.subarray(3 * v, 3 * v + 3), 3 * i); return all; };
      out[[name, `${name}_inside`, `${name}_deep`][k]] = { position: some(p), normal: some(n), index };
    });
  }
  // where the cover meets the nose: the outline of the opening's flat rim, as it shows outside, from one end round the front to the other
  { const { position: p, index: t } = out.nose, count = new Map(), at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]], key = (i) => at(i).map((v) => Math.round(2000 * v)).join();
    for (let i = 0; i < t.length; i++) { const a = t[i], b = t[i % 3 === 2 ? i - 2 : i + 1], k = [key(a), key(b)].sort().join('|'); count.set(k, count.has(k) ? null : [a, b]); }
    const free = [...count.values()].filter(Boolean).map((e) => e.map(at)).filter(([a, b]) => a[2] > 20 && Math.abs(a[2] - b[2]) < (a[0] < -150 ? 0.1 : 0.01)), long = new Map(); for (const [a, b] of free) { const k = a[2].toFixed(2); long.set(k, (long.get(k) || 0) + Math.hypot(...sub(a, b))); }
    const level = Number([...long].sort((a, b) => b[1] - a[1])[0][0]), points = free.filter((e) => e.every((q) => Math.abs(q[2] - level) < (q[0] < -150 ? 0.16 : 0.02))).flat().sort((a, b) => a[0] - b[0]), side = (g) => points.filter((q) => q[1] * g > 0.2 && q[0] < 43.9);
    const line = []; for (const [x, y] of [...side(-1).reverse(), ...side(1)]) { const q = [Math.min(x, 43.8), y]; if (line.length && Math.hypot(q[0] - line.at(-1)[0], q[1] - line.at(-1)[1]) < 1e-3) continue; while (line.length > 1) { const [a, b] = line.slice(-2); if ((b[0] - a[0]) * (q[1] - b[1]) - (b[1] - a[1]) * (q[0] - b[0]) < 0) break; line.pop(); } line.push(q); } // (its outer bound: the front is ragged by tenths)
    out.opening = { level, line }; }
  return out;
}

// Which faces are the outside (1), and which the walls of openings in it (2): from faces that plainly are, over every edge that is no edge to the eye, as far as that goes. It stops at the
// creases, so an opening's rim is one clean line. (The opening of the bay meets the nose's top at so slight an angle in front that its flat
// rim is told by its height.) Specks no wider than a pencil line go with what is round them, and so does whatever stands out of the hull.
const DEEP = 163, RIM_TILT = 14 * RAD;                      // how far back the tail's own dark begins; the least crease
function outside(name, p, t, hull) {
  const n = t.length / 3, at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]], face = Array.from({ length: n }, (unused, i) => { const [a, b, c] = [0, 1, 2].map((k) => at(t[3 * i + k])), w = cross(sub(b, a), sub(c, a)); return { n: unit(w), area: length(w) / 2, at: scale(add(add(a, b), c), 1 / 3), rim: 0 }; });
  const ids = new Map(), id = Array.from({ length: p.length / 3 }, (unused, i) => { const k = at(i).map((v) => Math.round(2000 * v)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); }), edges = new Map(), near = face.map(() => []);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = id[t[3 * i + k]], b = id[t[3 * i + (k + 1) % 3]], key = a < b ? a * 1e6 + b : b * 1e6 + a; if (!edges.has(key)) edges.set(key, []); edges.get(key).push(i); }
  for (const list of edges.values()) for (const a of list) for (const b of list) if (a !== b) near[a].push(b);
  const r = (q) => Math.hypot(q[1], q[2]), out = (f) => (f.n[1] * f.at[1] + f.n[2] * f.at[2]) / r(f.at), level = name === 'nose' ? 1 : name === 'cover' ? -1 : 0;
  for (const f of face) f.rim = level && r(f.at) < 41.5 && (level * f.n[2] > 0.9998 || (name === 'nose' && f.at[0] < -150 && f.n[2] > 0.985 && Math.abs(f.at[2] - 26.65) < 0.2));   // (its front end is not quite flat)
  const skin = new Uint8Array(n), stack = [], limit = Math.cos(RIM_TILT);
  face.forEach((f, i) => { const h = hull(f.at[0]); if (!f.rim && f.area > 0.01 && (name === 'quarter' ? r(f.at) > h - 0.35 && (r(f.at) > h + 0.6 || out(f) > -0.2) : r(f.at) > h - 0.1 && out(f) > 0.8 && (name !== 'tail' || f.at[0] < 180))) { skin[i] = 1; stack.push(i); } });
  while (stack.length && name !== 'quarter') { const i = stack.pop(); for (const j of near[i]) if (!skin[j] && !face[j].rim && (face[j].area < 1e-4 || dot(face[i].n, face[j].n) > limit) && r(face[j].at) > hull(face[j].at[0]) - (name === 'tail' ? 1e3 : 0.35)) { skin[j] = 1; stack.push(j); } }
  // what is left, patch by patch
  const seen = new Uint8Array(n); for (let s = 0; s < n; s++) if (!skin[s] && !seen[s] && name !== 'quarter') {
    const patch = [s]; let area = 0, high = Infinity, beside = 0, all = 0; seen[s] = 1;
    for (let k = 0; k < patch.length; k++) { const f = face[patch[k]]; area += f.area; high = Math.min(high, r(f.at) - hull(f.at[0])); for (const j of near[patch[k]]) { if (skin[j] === 1) { beside += 1; all += 1; } else if (dot(f.n, face[j].n) > limit) { if (!seen[j]) { seen[j] = 1; patch.push(j); } } else all += 1; } }
    if ((name === 'tail' && high > 0.3) || (area < 0.6 && high > -0.3 && beside > 0.5 * all)) for (const j of patch) skin[j] = 1;
    else if (beside && area < 200) for (const j of patch) skin[j] = 2;   // the wall of an opening: it begins at the outside
  }
  return skin;
}
function slicedAt({ position, normal, index }, x) { // the same mesh, its triangles cut where they cross a plane square to the axis
  const p = Array.from(position), n = Array.from(normal), t = [], made = new Map(), cutEdge = (a, b) => { // (every triangle at an edge cuts it at the same place)
    const [lo, hi] = [a, b].sort((i, j) => p[3 * i] - p[3 * j] || p[3 * i + 1] - p[3 * j + 1] || p[3 * i + 2] - p[3 * j + 2]), key = `${lo},${hi}`;
    if (!made.has(key)) { const k = (x - p[3 * lo]) / (p[3 * hi] - p[3 * lo]), mid = [x, ...[1, 2].map((c) => mix(p[3 * lo + c], p[3 * hi + c], k))], way = unit([0, 1, 2].map((c) => mix(n[3 * lo + c], n[3 * hi + c], k))); made.set(key, p.length / 3); p.push(...mid); n.push(...way); }
    return made.get(key);
  };
  for (let i = 0; i < index.length; i += 3) {
    const f = [index[i], index[i + 1], index[i + 2]], side = f.map((v) => (Math.abs(p[3 * v] - x) < 1e-6 ? 0 : Math.sign(p[3 * v] - x)));
    if (!(side.includes(1) && side.includes(-1))) { t.push(...f); continue; }
    const alone = side.includes(0) ? side.indexOf(0) : side.findIndex((s) => side.filter((o) => o === s).length === 1), [a, b, c] = [0, 1, 2].map((k) => f[(alone + k) % 3]);
    if (side.includes(0)) { const m = cutEdge(b, c); t.push(a, b, m, a, m, c); } else { const m = cutEdge(a, b), o = cutEdge(a, c); t.push(a, m, o, m, b, c, m, c, o); }
  }
  return { position: Float32Array.from(p), normal: Float32Array.from(n), index: Uint32Array.from(t) };
}

const evenLine = (line, step) => { // an open line in even steps
  const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const m = Math.round(far.at(-1) / step); let i = 0; return Array.from({ length: m + 1 }, (unused, k) => { const s = far.at(-1) * k / m; while (i < far.length - 2 && far[i + 1] < s) i++; const q = (s - far[i]) / (far[i + 1] - far[i]); return [mix(line[i][0], line[i + 1][0], q), mix(line[i][1], line[i + 1][1], q)]; });
};

// ---- motor: drawn plain at the CAD's sizes about its own axis (x), its mounting face at x 0, its shaft toward -x ----
const bar = (from, to, w0, w1, x0, x1, bevel) => { // a spoke: from and to in the plane, their widths, its two faces
  const d = unit([0, to[0] - from[0], to[1] - from[1]]), n = [0, -d[2], d[1]], q = (o, w, s) => [o[0] + n[1] * w / 2 * s, o[1] + n[2] * w / 2 * s];
  return prism([q(from, w0, -1), q(to, w1, -1), q(to, w1, 1), q(from, w0, 1)], x0, x1, { bevel });
};
const polar = (r, degrees) => [r * Math.sin(degrees * RAD), r * Math.cos(degrees * RAD)];
const FOUR = [0, 90, 180, 270], TWELVE = Array.from({ length: 12 }, (unused, i) => 30 * i + 15);
// The base: the CAD's neck, bearing tube and the ring that carries the poles, and a black web half way down that closes the slots, which
// look black from both ends (what fills them cannot be made out). The foot against the wing: the CAD's four lobes, up, down and to the
// sides, so that the leads pass between two of them; its depth from a photograph taken from above.
const motorBase = () => join(lathe([[-6.2, 3], [-6.2, 6], [-4.6, 6.75], [-3.5, 7.5], [-3.5, 3]], 56), lathe([[-15.4, 2.7], [-15.4, 4.6], [-5, 4.6], [-5, 2.7]], 40),
  lathe([[-15.8, 4.5], [-15.8, 7.3], [-7, 7.3], [-7, 4.5]], 48), lathe([[-11.8, 6.5], [-11.8, 14.94], [-11, 14.94], [-11, 6.5]], 96));
// the four M3 screws from behind: the wing's own counterbores (3 mm radius, their floor 6 mm behind the face) and holes give their place and size
const MOTOR_SCREWS = { r: 9.5, seat: 6.04 }, motorScrews = () => join(FOUR.map((m) => { const [y, z] = polar(MOTOR_SCREWS.r, m); return map(capScrew(2.75, 3, 1.42, 9.2), ([a, b, c]) => [c + MOTOR_SCREWS.seat, a + y, b + z]); }));
const motorFoot = () => prism(FOUR.flatMap((m) => [...Array.from({ length: 13 }, (unused, i) => { const c = polar(9.45, m), a = (m - 108 + 18 * i) * RAD; return [c[0] + 3.5 * Math.sin(a), c[1] + 3.5 * Math.cos(a)]; }),
  polar(8.25, m + 27), polar(8, m + 32), polar(8, m + 45), polar(8, m + 58), polar(8.25, m + 63)]), -3.7, 0, { bevel: 0.25, holes: [circle(3.4, 28), ...FOUR.map((m) => circle(1.55, 20, polar(MOTOR_SCREWS.r, m)))] });
const stator = () => join(TWELVE.map((m) => join(
  bar(polar(7, m), polar(13.6, m), 1.8, 1.8, -14.7, -7.4), prism([...Array.from({ length: 7 }, (unused, i) => polar(14.72, m - 12.4 + 24.8 * i / 6)), ...Array.from({ length: 7 }, (unused, i) => polar(13.4, m + 12.4 - 24.8 * i / 6))], -12.4, -6.75, { bevel: 0.15 }))));
// wire laid round each tooth, turn beside turn: six turns, as many as show at this size (schematic); between the insulation's two flanges
const COIL = [8.45, 12.6];
function windings() {
  const TURNS = 6, STEPS = 4, coil = (m) => loft(Array.from({ length: TURNS * STEPS + 1 }, (unused, i) => {
    const r = mix(...COIL, i / (TURNS * STEPS)), swell = 0.36 * Math.abs(Math.sin(Math.PI * i / STEPS)), half = mix(1.2, 1.75, (r - COIL[0]) / (COIL[1] - COIL[0])) + swell - 0.25, u = [0, ...polar(1, m)], v = [0, u[2], -u[1]];
    return rounded(2 * (4.2 + swell), 2 * half, Math.min(half, 1.4) * 0.98, 3).map(([a, b]) => add(scale(u, r), add([-11.1 + a, 0, 0], scale(v, b))));
  }));
  return join(TWELVE.map(coil));
}
const insulators = () => join(TWELVE.map((m) => [[7.6, 8.1, 2.9], [12.85, 13.35, 4.4]].map(([from, to, wide]) => bar(polar(from, m), polar(to, m), wide, wide, -15, -6.95, 0.12))));
// The bell. The CAD's face: eight spokes in two storeys, four with their fronts at 19.2 and four at 17.7 before the mounting face, each
// running out over a thin rim, whose own front stands back at 16.2, to the motor's full radius, where its end falls away to the rim's
// edge. (The CAD rounds that end; the photographs show it cut in flat facets.) Fronts, facets and the rim's edge are bright bare metal,
// everything beside and behind them dark.
const RIM = 16.7, bellCan = () => join(lathe([[-14.9, 15], [-14.9, 16.6], [-14.8, RIM], [-6.7, RIM], [-6.35, 16.4], [-6.35, 15]], 112), lathe([[-19.6, 2.6], [-19.6, 5.2], [-15.9, 5.2], [-15.9, 2.6]], 48));
const SPOKES = FOUR.flatMap((q) => [ // the two long edges of each front, from the hub to where the end begins to fall, and that front's place
  [[polar(6.6, q + 21.2), polar(15.2, q + 13.1)], [polar(6.6, q + 47), polar(15.2, q + 19.2)], -19.2],
  [[polar(6.6, q - 52), polar(15.2, q - 3.4)], [polar(6.6, q - 28.5), polar(15.2, q + 2.3)], -17.7]]);
const ENDS = [[0, 0], [0.86, 0], [1, 0], [15.95, 0.62], [16.52, 1.12], [RIM + 0.02, 1.62]]; // along a spoke: share of its length, or the radius, and how far its front has fallen
const along = ([p, q], at) => { // the point of an edge at a share of its length, or (over 1) where it reaches a radius
  if (at <= 1) return [mix(p[0], q[0], at), mix(p[1], q[1], at)];
  const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l], b = q[0] * u[0] + q[1] * u[1], k = -b + Math.sqrt(b * b - q[0] ** 2 - q[1] ** 2 + at * at); return [q[0] + u[0] * k, q[1] + u[1] * k];
};
const spokes = (section) => join(SPOKES.map(([a, b, front]) => loft(ENDS.map(([at, fall]) => { const p = along(a, at), q = along(b, at), wide = Math.hypot(q[0] - p[0], q[1] - p[1]); return section(front + fall, wide).map(([x, w]) => [x, mix(p[0], q[0], w / wide), mix(p[1], q[1], w / wide)]); }))));
const bellFace = () => join(spokes((x, w) => [[-16.1, 0], [x + 0.16, 0], [x, 0.16], [x, w - 0.16], [x + 0.16, w], [-16.1, w]]),
  lathe([[-19.2, 5.1], [-19.2, 7.15], [-18.9, 7.5], [-16.3, 7.5], [-16.1, 7.3], [-16.1, 5.1]], 64),   // the hub, level with the front spokes; the rim, its outer corner cut
  lathe([[-16.2, 15.25], [-16.2, 16.15], [-15.65, RIM], [-14.92, RIM], [-14.92, 15.02], [-15.95, 15.02]], 112));
// the rough centre round the shaft, a knurl of small steps, and the dark inside of the hollow shaft
const roughCentre = () => {
  const n = 56, radii = [2.62, 3.2, 3.78, 4.36, 4.94, 5.52, 6.02], face = -19.72, ring = (x, r) => Array.from({ length: n }, (unused, j) => { const a = 2 * Math.PI * j / n; return [typeof x === 'number' ? x : x(j), r * Math.sin(a), r * Math.cos(a)]; });
  return join(loft([ring(-19, 2.62), ...radii.map((r, i) => ring((j) => face + (i % 2 && j % 2 ? 0 : 0.14), r)), ring(-19.55, 6.2), ring(-19, 6.2)]), lathe([[-29, 0], [-29, 1.27], [-22.5, 1.27], [-22.5, 0]], 20));
};
function threadedShaft() { // 5 mm, 0.8 pitch, open at its end: a tube
  const n = 20, x0 = -29.7, x1 = -19.4, rows = Math.round((x1 - x0) / 0.16), ring = (x, r) => Array.from({ length: n }, (unused, j) => { const a = 2 * Math.PI * j / n; return [x, r * Math.sin(a), r * Math.cos(a)]; });
  return loft([ring(-22, 1.32), ring(x0 - 0.3, 1.32), ring(x0 - 0.42, 1.42), ring(x0 - 0.42, 1.8), ...Array.from({ length: rows + 1 }, (unused, i) => { const x = mix(x0, x1, i / rows); return Array.from({ length: n }, (unused2, j) => { const a = 2 * Math.PI * j / n, k = ((x / 0.8 - j / n) % 1 + 1) % 1, r = 2.48 - 0.42 * Math.abs(1 - 2 * k) * smooth((x1 - x) / 0.6); return [x, r * Math.sin(a), r * Math.cos(a)]; }); }), ring(-6, 2.48)]);
}
export const FRONT = -19.75; // where the propeller's hub sits
const washer = () => { const x = FRONT - PROPELLER.hub - 0.03; return lathe([[x - 0.75, 2.7], [x - 0.75, 4.75], [x - 0.6, 4.9], [x, 4.9], [x, 2.7]], 72); };
export const NUT = { back: FRONT - PROPELLER.hub - 0.8, length: 10.6, hole: 0.7, holeFrom: 3.6 };
function nut() { // a turned cone with a hole across it near the tip
  const L = NUT.length, X = (s) => NUT.back - s, cone = (s) => { const k = (s - 2) / (L - 3.9); return 4.15 - 1.85 * (0.55 * k + 0.45 * k * k); };
  const outline = [[0, 2.7], [0, 4.2], [0.2, 4.4], [0.8, 4.4], [0.95, 4.25], [1.05, 4.1], [1.2, 4.05], [2, 4.15], ...Array.from({ length: 5 }, (unused, i) => { const s = 2 + (i + 1) * 0.64; return [s, cone(s)]; })];
  const N = 64, a = (j) => 2 * Math.PI * j / N, at = (s, r, angle) => [X(s), r * Math.sin(angle), r * Math.cos(angle)];
  const middle = L - NUT.holeFrom, s0 = middle - 1.3, s1 = middle + 1.3, end = [[L - 1.9, null], [L - 1.75, 2.2], [L - 1.3, 2.1], [L - 0.75, 1.9], [L - 0.35, 1.5], [L - 0.1, 0.9], [L, 0]];
  const radius = (s) => (s <= L - 1.9 ? cone(s) : 2.3);
  // rows of points up to the hole's patch, the patch's own rows, then the tip
  const p = [], t = [], rows = [], row = (s, r) => { const ids = r === 0 ? [p.push(at(s, 0, 0)) - 1] : Array.from({ length: N }, (unused, j) => p.push(at(s, r, a(j))) - 1); rows.push(ids); };
  for (const [s, r] of outline) if (s < s0 - 0.2) row(s, r);
  const first = rows.length, count = 8; for (let i = 0; i <= count; i++) { const s = mix(s0, s1, i / count); row(s, radius(s)); }
  for (const [s, r] of end) if (s > s1 + 0.05) row(s, r ?? radius(s));
  // blocks of 8 by 8 faces, one each side, give way to the hole
  const blocks = [N / 4 - 4, 3 * N / 4 - 4], within = (i, j) => i >= first && i < first + count && blocks.some((b) => j >= b && j < b + 8);
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < N; j++) {
    if (within(i, j)) continue;
    const k = (j + 1) % N, u = rows[i], v = rows[i + 1];
    if (v.length === 1) t.push([u[j], v[0], u[k]]); else t.push([u[j], v[k], u[k]], [u[j], v[j], v[k]]);
  }
  const loops = blocks.map((b) => {
    const edge = [], put = (i, j) => edge.push([rows[first + i][(b + j) % N], mix(s0, s1, i / count), a(b + j)]);
    for (let j = 0; j < 8; j++) put(0, j); for (let i = 0; i < 8; i++) put(i, 8); for (let j = 8; j > 0; j--) put(8, j); for (let i = 8; i > 0; i--) put(i, 0);
    const middleAngle = a(b + 4); let last = edge.map(([id]) => id);
    for (const k of [0.45, 0.8, 1]) {
      const next = edge.map(([, s, angle], n) => {
        const turn = 2 * Math.PI * (n + 0.5 - 4.5) / 32 + Math.PI, hs = middle + NUT.hole * -Math.cos(turn - Math.PI), side = NUT.hole * Math.sin(turn - Math.PI);
        const sx = mix(s, hs, k), r = radius(sx), ang = mix(angle, middleAngle + Math.asin(side / radius(hs)), k); return p.push(at(sx, r, ang)) - 1;
      });
      for (let n = 0; n < 32; n++) { const m = (n + 1) % 32; t.push([last[n], next[m], last[m]], [last[n], next[n], next[m]]); }
      last = next;
    }
    return last;
  });
  // the bore between the two loops: straight across (the far loop runs the other way round)
  const far = loops[0].map((id) => loops[1].reduce((best, other) => { const d = Math.hypot(p[other][0] - p[id][0], p[other][2] - p[id][2]); return d < best[0] ? [d, other] : best; }, [Infinity])[1]);
  for (let n = 0; n < 32; n++) { const m = (n + 1) % 32; t.push([loops[0][n], far[m], loops[0][m]], [loops[0][n], far[n], far[m]]); }
  // its back, open for the shaft: a short bore closed at its end (the shaft is drawn into it)
  const back = rows[0], inner = Array.from({ length: N }, (unused, j) => p.push(at(5, 2.7, a(j))) - 1), centre = p.push(at(5, 0, 0)) - 1;
  for (let j = 0; j < N; j++) { const k = (j + 1) % N; t.push([back[j], back[k], inner[k]], [back[j], inner[k], inner[j]], [inner[j], inner[k], centre]); }
  return outward({ p, t });
}

// ---- propeller: 5 in across, two blades, one moulding ----
// Both edges of the blade were measured on two photographs: from in front how far each stands to the side of the blade's own line, from
// above how far ahead of the hub's back. (The pitch that gives is a 5 in helix within two degrees, as the moulded marking says.)
const EDGES = [ // distance out; the leading edge: ahead, aside; the trailing edge: ahead, aside; the thickest point's thickness
  [2.6, 4.2, 2.6, 0.6, -2.6, 4.4], [5, 5.9, 3.6, 0.45, -2.5, 4.2], [7.5, 8, 4.5, 0.4, -2.3, 3.7], [10, 9.6, 5.1, 0.4, -2.2, 3.2], [12.5, 10.1, 5.45, 0.5, -2.25, 2.75], [15, 9.85, 5.6, 0.7, -2.45, 2.35],
  [18, 9.25, 5.6, 1, -2.7, 2], [22, 8.45, 5.5, 1.3, -3, 1.7], [27, 7.45, 5.28, 1.45, -3.35, 1.48], [33, 6.4, 5.08, 1.4, -3.45, 1.3], [39, 5.4, 4.8, 1.3, -3.22, 1.14], [45, 4.5, 4.5, 1.2, -2.8, 1], [51, 3.65, 4.12, 1.1, -2.27, 0.86], [57, 2.8, 3.75, 1.02, -1.6, 0.72], [60, 2.45, 3.55, 1, -1.2, 0.66], [63.5, 2.05, 3.3, 0.95, -0.7, 0.6]];
export function propeller(hand) {
  const R = PROPELLER.diameter / 2, N = 15, stations = [3, 3.4, 4, 4.8, 5.6, 6.4, 7.2, 8, 9, 10, 11.2, 12.5, 14, 15.6, 17.4, 19.5, 22, 25, 28.5, 32.5, 37, 41.5, 46, 50.5, 54.5, 57.5, 59.6, 60.8, 61.6, 62.2, 62.7, 63.1, 63.35, R];
  const at = (r) => { // a smooth curve through the listed stations
    let i = 0; while (i < EDGES.length - 2 && r > EDGES[i + 1][0]) i++;
    const slope = (j, k) => { const p = EDGES[Math.max(0, j - 1)], q = EDGES[Math.min(EDGES.length - 1, j + 1)]; return (q[k] - p[k]) / (q[0] - p[0]); }, a = EDGES[i], b = EDGES[i + 1], w = b[0] - a[0], u = (r - a[0]) / w, v = u * u * (3 - 2 * u);
    return [1, 2, 3, 4, 5].map((k) => a[k] * (1 - v) + b[k] * v + w * u * (1 - u) * ((1 - u) * slope(i, k) - u * slope(i + 1, k)));
  };
  // The root: one moulding with the hub. Where the blade leaves it, its section is the hub's own, as tall as the hub and as wide as the hub
  // is there; it leaves the hub's side at a tangent and turns into the blade's section over the next 9 mm.
  const FROM = 3.6, HUB = 6.17, hubWide = (r) => (r < FROM ? Math.sqrt(HUB * HUB - r * r) : Math.max(3.3, Math.sqrt(HUB * HUB - FROM * FROM) - FROM / Math.sqrt(HUB * HUB - FROM * FROM) * (r - FROM)));
  const root = (r, i, top) => { const a = (45 + (top ? -180 : 180) * i / N) * RAD, soft = (v) => Math.sign(v) * Math.abs(v) ** 0.34; return [PROPELLER.hub / 2 + (PROPELLER.hub / 2 - 0.22) * soft(Math.cos(a)), hubWide(r) * soft(Math.sin(a))]; };
  const blade = (side) => loft(stations.map((r) => {
    const [la, ls, ta, ts, full] = at(r), cut = r > 59.6 ? 1 - 0.84 * (1 - Math.sqrt(Math.max(0, 1 - ((r - 59.6) / (R - 59.6)) ** 2.2))) : 1, thick = full * (r > 62 ? mix(1, 0.45, (r - 62) / (R - 62)) : 1), oval = 1 - smooth((r - 5) / 15), own = smooth((r - FROM) / 9.4);
    const from = [mix(ta, la, cut), mix(ts, ls, cut)], d = [ta - from[0], ts - from[1]], c = Math.hypot(...d), up = [-d[1] / c, d[0] / c], camber = 0.05 * c * smooth((r - 8) / 10), top = [], under = []; // (the tip is cut slanting, its leading corner round)
    for (let i = 0; i <= N; i++) { // from the leading edge back; near the hub the section is a full oval, further out a thin blade
      const u = (1 - Math.cos(Math.PI * i / N)) / 2, thin = 1.29 * Math.sqrt(u) * (1 - u) ** 0.62 + 0.035 * (1 - u) + 0.05, half = thick * mix(thin, Math.sqrt(u * (1 - u)) * 0.98 + 0.02, oval), bow = camber * 4 * u * (1 - u);
      const place = (h) => [from[0] + d[0] * u + up[0] * h, from[1] + d[1] * u + up[1] * h], join2 = (q, h) => [mix(q[0], h[0], own), mix(q[1], h[1], own)];
      top.push(join2(root(r, i, true), place(bow + half * mix(0.62, 0.5, oval)))); under.push(join2(root(r, i, false), place(bow - half * mix(0.38, 0.5, oval))));
    }
    return [...top, ...under.reverse()].map(([ahead, aside]) => [FRONT - ahead, -hand * side * aside, r * side]);
  }));
  const h = PROPELLER.hub, hub = lathe([[FRONT, 2.65], [FRONT, 5.7], [FRONT - 0.5, 6.2], [FRONT - h + 0.9, 6.2], [FRONT - h + 0.25, 5.95], [FRONT - h, 5.4], [FRONT - h, 2.65]], 64);
  return join(hub, blade(1), blade(-1));
}

// ---- the motor's leads, in the top left quarter's own frame (x, out, across from the motor's axis) ----
const around = (points) => { // the outline a taut band takes round some points
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (list) => { const out = []; for (const q of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (q[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (q[0] - out.at(-2)[0]) <= 0) out.pop(); out.push(q); } return out.slice(0, -1); };
  return [...side(sorted), ...side(sorted.reverse())];
};
const evenly = (outline, step) => { // the same outline in even steps: `step` long, or that many of them
  const n = outline.length, far = [0]; for (let i = 0; i < n; i++) far.push(far[i] + Math.hypot(outline[(i + 1) % n][0] - outline[i][0], outline[(i + 1) % n][1] - outline[i][1]));
  const m = step > 20 ? step : Math.round(far[n] / step); let i = 0;
  return Array.from({ length: m }, (unused, k) => { const s = far[n] * k / m; while (far[i + 1] < s) i++; const q = (s - far[i]) / (far[i + 1] - far[i] || 1), a = outline[i], b = outline[(i + 1) % n]; return [mix(a[0], b[0], q), mix(a[1], b[1], q)]; });
};
const wingFrame = ([x, out, across]) => add([x, 0, 0], add(scale(SPAN, out), scale(ACROSS, across)));
const inWing = (line) => line.map(wingFrame);
export const LEAD = 1.12;
const LEADS = [ // up out of the sleeve, over, and sharply down under the tie; low along the pod's back, pressed into its groove and on to one another; into the slot
  [[41.7, 11.4, 0], [43.0, 13.9, 0], [45.2, 17.4, 0], [47.6, 21.0, 0], [49.5, 23.2, 0.1], [51.2, 23.3, 0.1], [52.8, 21.2, 0.1], [54.2, 17.3, 0], [55.6, 13.4, 0], [57.6, 10.9, 0], [60.5, 10.5, 0], [65, 10.5, 0.05], [70, 10.52, 0.15], [75, 10.48, 0.1], [79.2, 9.4, 0], [81.8, 7.9, 0], [82.3, 5, 0], [82.3, 2, 0], [82.3, -1, 0]],
  [[41.7, 11.4, -2.3], [42.9, 13.7, -2.35], [45.0, 17.2, -2.35], [47.3, 20.7, -2.4], [49.2, 23.3, -2.5], [51.3, 24.0, -2.6], [53.5, 21.6, -2.55], [55.2, 17.6, -2.45], [56.7, 14.2, -2.35], [58.4, 12.75, -2.25], [60.8, 12.5, -2.1], [65, 12.45, -2.05], [70, 11.7, -2.15], [75, 10.65, -2.3], [79.8, 9.7, -2.1], [83.3, 8.6, -1.4], [84.8, 7.0, -0.25], [84.9, 5, 0], [84.9, 2, 0], [84.9, -1, 0]],
  [[41.7, 11.4, 2.3], [43.0, 14.1, 2.35], [45.4, 17.8, 2.35], [47.9, 21.5, 2.4], [50.0, 24.3, 2.45], [52.4, 24.9, 2.5], [54.5, 22.2, 2.5], [56.0, 18.0, 2.45], [57.3, 14.4, 2.35], [58.8, 12.85, 2.3], [60.8, 12.5, 2.1], [65, 12.7, 1.75], [70, 12.6, 1.35], [75, 12.4, 1.3], [79.8, 11.1, 1.6], [84.0, 9.0, 1.9], [86.2, 7.3, 1.3], [87.3, 5.7, 0.2], [87.45, 3.6, 0], [87.45, 1, 0], [87.45, -1, 0]],
];
const leads = () => join(LEADS.map((line) => sweep(inWing(through(line, 5)), LEAD, { segments: 14 })));
const sleeve = () => { // the shrunk sleeve that stands up over all three where they leave the motor, the leads showing through it as three soft ridges
  const line = through([[41.9, 11.9, 0], [43.1, 14.0, 0], [45.2, 17.4, 0], [47.5, 20.85, 0], [48.6, 22.3, 0]], 5);
  const section = Array.from({ length: 48 }, (unused, i) => { const a = 2 * Math.PI * i / 48, w = 3.9 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72; return [(2.05 + 0.08 * Math.cos(2 * Math.PI * w / 2.45)) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.62, w]; });
  return sweep(inWing(line), section, { side: () => wingFrame([1, -0.6, 0]), size: (k) => 1.02 + 0.05 * Math.sin(5 * k) - 0.05 * k });
};
// round the pod and over the leads, aslant: in front of the wing below, further back above; its head on the side seen from the nose's port side
const POD = [[50, 12.97], [52, 12.92], [54, 12.8], [56, 12.67], [58, 12.48], [60, 12.25], [62, 11.98], [64, 11.68]];
const podRadius = (x) => { const i = Math.max(1, POD.findIndex(([q]) => q >= x)), [a, r] = POD[i - 1], [b, q] = POD[i]; return mix(r, q, (x - a) / (b - a)); };
const TIES = [[-52, 4.4, 1.3], [128, 4.1, 0.6], [-118, 4.3, 0.9], [57, 4, -1.1]]; // each turned its own way: where its head sits round the pod (degrees from the leads), how it slants
function cableTie([head, lean, twist]) {
  const tieAt = (a) => 56.45 + lean * Math.cos(a) + twist * Math.sin(a);
  const half = 1.2, ring = Array.from({ length: 120 }, (unused, i) => { const a = 2 * Math.PI * i / 120, r = podRadius(tieAt(a) - half) + 0.05; return [r * Math.cos(a), r * Math.sin(a)]; });
  const over = [[10.7, 0], [12.7, -2.25], [12.7, 2.2]].flatMap(([o, c]) => circle(LEAD + 0.06, 32, [o, c])), hull = around([...ring, ...over]), loop = evenly(hull, 110).map(([o, c]) => [tieAt(Math.atan2(c, o)), o, c]);
  const n = loop.length, out = (i) => { const a = loop[(i + 1) % n], b = loop[(i + n - 1) % n]; return unit([0, a[2] - b[2], b[1] - a[1]]); };
  const band = sweep(inWing(loop), [[0.02, -half], [0.75, -half], [0.95, -half + 0.3], [0.95, half - 0.3], [0.75, half], [0.02, half]], { closed: true, side: (i) => wingFrame(out(i)) });
  const a = head * RAD, up = [0, Math.cos(a), Math.sin(a)], along = [0, Math.sin(a), -Math.cos(a)], facing = [[1, 0, 0], along, up].map((d) => wingFrame(d)), place = (h, l) => wingFrame(add([tieAt(a), 0, 0], add(scale(up, podRadius(tieAt(a)) + h), scale(along, l))));
  return join(band, lay(box(4.9, 5.2, 3.1, { bevel: 0.4, round: 0.5 }), facing, place(2.35, 0)), lay(box(2.2, 2.6, 1.1, { bevel: 0.15 }), facing, place(2.5, 3.8)));
}

// ---- screws ----
const buttonHead = (r, h, shank, reach) => { // its axis along +z out of the part, its seat at z 0; a hexagon socket
  const n = 36, arc = Array.from({ length: 7 }, (unused, i) => { const a = 78 * RAD * i / 6; return [h * (Math.sin(a) / Math.sin(78 * RAD)), 0.52 * r + 0.48 * r * (Math.cos(a) - Math.cos(78 * RAD)) / (1 - Math.cos(78 * RAD))]; });
  const profile = [[-reach, 0], [-reach, shank - 0.25], [-reach + 0.3, shank], [0, shank], [0, r - 0.1], [0.12, r], ...arc.slice(1)], hex = Array.from({ length: n }, (unused, j) => { const a = 60 * RAD * (Math.floor(j / 6)), b = a + 60 * RAD, k = (j % 6) / 6; return [mix(Math.sin(a), Math.sin(b), k), mix(Math.cos(a), Math.cos(b), k)]; });
  const rings = profile.map(([x, q]) => Array.from({ length: n }, (unused, j) => { const a = 2 * Math.PI * j / n; return [x, q * Math.sin(a), q * Math.cos(a)]; })), across = 1.18;
  rings.push(hex.map(([y, z]) => [h, across * y, across * z]), hex.map(([y, z]) => [h - 1, across * y, across * z]), hex.map(() => [h - 1, 0, 0]));
  return map(loft(rings, { open: true }), ([x, y, z]) => [y, z, x]);
};
const capScrew = (r, h, shank, reach) => { // a plain round head with a hexagon socket, its axis along +z out of the part, its seat at z 0
  const n = 36, hex = Array.from({ length: n }, (unused, j) => { const a = 60 * RAD * Math.floor(j / 6), b = a + 60 * RAD, k = (j % 6) / 6; return [mix(Math.sin(a), Math.sin(b), k), mix(Math.cos(a), Math.cos(b), k)]; }), round = (x, q) => Array.from({ length: n }, (unused, j) => { const a = 2 * Math.PI * j / n; return [x, q * Math.sin(a), q * Math.cos(a)]; });
  return map(loft([round(-reach, 0), round(-reach, shank - 0.25), round(-reach + 0.3, shank), round(0, shank), round(0, r), round(h - 0.3, r), round(h, r - 0.3), ...[h, h - 1.4].map((x) => hex.map(([y, z]) => [x, 1.44 * y, 1.44 * z])), hex.map(() => [h - 1.4, 0, 0])], { open: true }), ([x, y, z]) => [y, z, x]);
};
export const COVER_SCREWS = [[-146.72, 12.85, 28], [-55.85, 23.05, 28.3], [39.12, 27.27, 28.5]].flatMap(([x, y, z]) => [[x, -y, z + 0.04], [x, y, z + 0.04]]);
export const TAIL_SCREWS = { x: 144.92, r: 41.2 };

// ---- boards and bought parts: plain, at the exported sizes ----
const alongZ = (solid) => map(solid, ([x, y, z]) => [y, z, x]); // a solid turned about x, stood up along z

// a pack's section: four flat cells side by side under the wrap, a shallow valley between each two
function cells(w, h) {
  const right = [], n = 4, r = 3.2, side = (z) => { const k = ((z + h / 2) / (h / n)) % 1, near = Math.min(k, 1 - k) * h / n; return w / 2 - (z < -h / 2 + r || z > h / 2 - r ? 0 : 0.55 * Math.max(0, 1 - near / 1.5) ** 1.5); };
  for (let i = 0; i <= 5; i++) { const a = (-90 + 18 * i) * RAD; right.push([w / 2 - r + r * Math.cos(a), -h / 2 + r + r * Math.sin(a)]); }
  for (let i = 1; i < n; i++) for (const d of [-1.5, -0.9, -0.4, 0, 0.4, 0.9, 1.5]) { const z = -h / 2 + i * h / n + d; right.push([side(z), z]); }
  for (let i = 0; i <= 5; i++) { const a = 18 * i * RAD; right.push([w / 2 - r + r * Math.cos(a), h / 2 - r + r * Math.sin(a)]); }
  return [...right, ...[...right].reverse().map(([y, z]) => [-y, z])];
}

// ---- the bench: the stand, its strap and the tube jig ----
function stand() { // one lengthwise section, cut away under the saddle and between the legs: five solids that meet face to face inside
  const { x: [x0, x1], radius, chord, bevel, web, foot, floor } = STAND, z = (d) => chordZ - d, arc = Array.from({ length: 25 }, (unused, i) => { const a = Math.asin(chord / radius) * (1 - i / 12); return [radius * Math.sin(a), -radius * Math.cos(a)]; });
  const hollow = Array.from({ length: 13 }, (unused, i) => { const k = i / 12, by = (a, b, c) => (1 - k) ** 2 * a + 2 * k * (1 - k) * b + k * k * c; return [by(bevel, web + 2.4, web), z(by(12, 14.6, 26.4))]; });   // from the saddle's edge in to the web: one hollow curve
  const saddle = prism([...arc, ...hollow.map(([y, h]) => [-y, h]), ...hollow.toReversed()], x0, x1);
  const leg = 8.5, slope = (y) => z(71.5) + (Math.abs(y) - web) / (foot - web) * -16.9, side = (g) => fillet([[g * web, z(26.4)], [g * web, slope(web), 6], [g * (web + 8), slope(web + 8)], [g * (web + 8), floor]], 6);
  const column = (from) => prism([...side(1), ...side(-1).reverse()], from, from + leg);
  const beam = prism([[-web, floor], [web, floor], [web, z(74.5)], [web - 4.5, z(70)], [-web + 4.5, z(70)], [-web, z(74.5)]], x0 + leg - 0.01, x1 - leg + 0.01);
  // half the foot, seen from above: its outer corners and its window's corners round, its top sloping down to a 7 mm edge
  const half = (g) => {
    const outline = fillet([[x0, 0], [x0, foot, 5], [x1, foot, 5], [x1, 0]], 6), window = fillet([[x0 + leg, web, 7], [x0 + leg, foot - 13.7, 7], [x1 - leg, foot - 13.7, 7], [x1 - leg, web, 7]], 6);
    return map(prism(outline, 0, 1, { holes: [window] }), ([k, x, y]) => [x, g * y, k > 0.5 ? slope(y) : floor]);
  };
  // the round corners between the saddle's web, the legs and the beam
  const corner = (r, n = 6) => [[-0.01, -0.01], ...Array.from({ length: n + 1 }, (unused, i) => { const a = 90 * RAD * i / n; return [r - r * Math.sin(a), r - r * Math.cos(a)]; })];
  const under = [[x0 + leg, 1], [x1 - leg, -1]].flatMap(([x, g]) => [[z(26.4), -1, 0], [z(70), 1, 4.5]].map(([h, up, by]) => map(prism(corner(8), -web + by, web - by), ([y, a, b]) => [x + g * a, y, h + up * b])));
  return join(saddle, column(x0), column(x1 - leg), beam, half(1), half(-1), under);
}
// ---- the strap, as one photograph shows it: one length of webbing. Sewn round the ring's upper bar on the port side, it goes up over the body
// and all the way round to the lower bar, turns out over that, and goes back the same way on top of itself to a rounded end just above the seam.
const STRAP = { width: 21, thick: 1.3, gap: 0.06, wire: 0.95, opening: 12.4 };
const strapX = (z) => 33.5 - 0.1 * z;                                                                       // it does not sit quite square: further forward on top
export function strapLine() { // where the inner layer lies: pulled taut round the body, the saddle's edges and the saddle's web; [y, z], from the top to starboard
  const edge = [STAND.bevel + 0.25, chordZ - 12.2], web = [STAND.web + 0.2, chordZ - 26.6], points = circle(41.75, 360);
  for (const g of [-1, 1]) for (const [[y, z], [a, b], bend] of [[edge, [0.87, -0.49], 15], [web, [0.3, -0.954], 13]]) points.push(...circle(bend, 240, [g * (y - bend * a), z - bend * b]));
  const line = evenly(around(points), 1.2), top = line.reduce((best, q, i) => (q[1] > line[best][1] ? i : best), 0), turned = [...line.slice(top), ...line.slice(0, top)];
  return turned[5][0] > 0 ? turned : [turned[0], ...turned.slice(1).reverse()];
}
function strapWay() { // the webbing's middle, from its sewn end to its free one: [y, z], and the outward normal of whatever it lies on
  const line = strapLine(), n = line.length, far = [0]; for (let i = 0; i < n; i++) far.push(far[i] + Math.hypot(line[(i + 1) % n][0] - line[i][0], line[(i + 1) % n][1] - line[i][1]));
  const round = far[n], at = (s, h) => { s = ((s % round) + round) % round; let i = 0; while (far[i + 1] < s) i++; const k = (s - far[i]) / (far[i + 1] - far[i]), p = (j) => line[((j % n) + n) % n], a = p(i), b = p(i + 1), t0 = [p(i + 1)[0] - p(i - 1)[0], p(i + 1)[1] - p(i - 1)[1]], t1 = [p(i + 2)[0] - p(i)[0], p(i + 2)[1] - p(i)[1]], t = unit([0, mix(t0[0], t1[0], k), mix(t0[1], t1[1], k)]); return [mix(a[0], b[0], k) - t[2] * h, mix(a[1], b[1], k) + t[1] * h]; };
  const port = far[line.reduce((best, q, i) => (q[0] < 0 && Math.abs(q[1] + 1.3) < Math.abs(line[best][1] + 1.3) ? i : best), Math.round(0.75 * n))]; // the ring's middle
  const { thick, gap, wire, opening } = STRAP, upper = port + opening / 2, lower = port - opening / 2 + round, bar = thick + wire + 0.05, inner = thick / 2 + 0.02, outer = 1.5 * thick + gap, turn = bar - inner, away = 2 * bar - inner;
  const way = [], go = (from, to, each, h) => { const m = Math.max(1, Math.round(Math.abs(to - from) / each)); for (let i = 0; i <= m; i++) { const s = mix(from, to, i / m); way.push([s, h(s)]); } };
  const bow = (d) => (d < 9 ? mix(away, 6.4, Math.sin(Math.PI / 2 * d / 9)) : mix(6.4, outer, smooth((d - 9) / 25)));       // the outer layer stands off below the ring
  go(upper + 9.6, upper + 0.4, 1, (s) => mix(away, outer, smooth((s - upper) / 5)));
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; way.push([upper - turn * Math.sin(a), bar + turn * Math.cos(a)]); }
  const under = way.length - 1; go(upper + 1, lower - 1, 1.6, () => inner);
  const over = way.length - 1; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; way.push([lower + turn * Math.sin(a), bar - turn * Math.cos(a)]); }
  const back = way.length - 1; go(lower - 0.8, upper + 24, 1.6, (s) => bow(lower - s));
  return { at, upper, inner, way: way.map(([s, h]) => at(s, h)), marks: { under, over, back, end: way.length - 1 }, bars: [at(upper, bar), at(lower, bar)] };
}
const strapSides = (way) => way.map((q, i) => { const a = way[Math.min(way.length - 1, i + 1)], b = way[Math.max(0, i - 1)]; return unit([0, b[1] - a[1], a[0] - b[0]]); });
function strap() {
  const { way, marks, bars, at, upper, inner } = strapWay(), side = strapSides(way), far = [0]; for (let i = 1; i < way.length; i++) far.push(far[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = far.at(-1), h = STRAP.thick / 2, half = (i) => { const left = long - far[i], r = 8.5; return left < r ? STRAP.width / 2 - r + Math.sqrt(Math.max(0.01, r * r - (r - left) ** 2)) : STRAP.width / 2; };
  const webbing = loft(way.map(([y, z], i) => { const w = half(i), x = strapX(z); return [[-h, -w + 0.25], [0, -w], [h, -w + 0.25], [h, w - 0.25], [0, w], [-h, w - 0.25]].map(([a, b]) => add([x + b, y, z], scale(side[i], a))); }));
  // between the sewn end and the free one the webbing's own fuzzy side shows: a low, matt strip on it
  const nap = Array.from({ length: 12 }, (unused, i) => { const s = upper + 10.4 + 11.6 * i / 11, low = at(s, inner + h - 0.05), high = at(s, inner + h + 0.42), up = unit([0, high[0] - low[0], high[1] - low[1]]); return { q: [strapX(low[1]), low[0], low[1]], up }; });
  const fuzz = loft(nap.map(({ q, up }, i) => { const e = i === 0 || i === 11 ? 0.12 : 0.47; return [[0, -7.7], [e, -7.4], [e, 7.4], [0, 7.7]].map(([a, b]) => add(add(q, [b, 0, 0]), scale(up, a))); }));
  return { webbing, fuzz, way, side, far, long, half, marks, bars };
}
function stitches({ way, side, far, long, marks, half }) { // thin red dashes along both edges of every face that shows, across the seam and round the free end
  const out = [], h = STRAP.thick / 2 + 0.05, point = (s) => { let i = 0; while (i < far.length - 2 && far[i + 1] < s) i++; const k = (s - far[i]) / (far[i + 1] - far[i]), z = mix(way[i][1], way[i + 1][1], k); return { q: [strapX(z), mix(way[i][0], way[i + 1][0], k), z], up: unit(add(scale(side[i], 1 - k), scale(side[i + 1], k))), w: mix(half(i), half(i + 1), k) }; };
  const dash = (p, q, up, wide = 0.38) => { const d = sub(q, p), l = length(d), u = unit(d); out.push(lay(box(l, wide, 0.2, { bevel: 0.06 }), [u, unit(cross(up, u)), up], scale(add(p, q), 0.5))); };
  const run = (from, to, face) => { for (let s = from; s + 1.9 <= to; s += 2.55) for (const g of [-1, 1]) { const [a, b] = [point(s), point(s + 1.9)], on = (c) => add(add(c.q, scale(c.up, face * h)), [g * (c.w - 2.1), 0, 0]); dash(on(a), on(b), scale(a.up, face)); } };
  // which face of the webbing looks out changes each time it turns round a bar
  const patch = far[marks.under], face = dot(side[2], [0, ...way[2]]) > 0 ? 1 : -1;
  run(1.8, patch - 3.6, face); run(patch + 9, patch + 34, -face); run(far[marks.over] - 34, far[marks.over] - 2, -face); run(far[marks.back] - 3, long - 6, face);
  const seam = (s, wide, thick) => { const c = point(s), n = Math.round(2 * wide / 1.7); for (let i = 0; i < n; i++) { const x = (k) => -wide + 2 * wide * k / n, z = (k) => (k % 2 ? 0.35 : -0.35), on = (k) => { const e = point(s + z(k)); return add(add(e.q, scale(e.up, face * (h + 0.02))), [x(k), 0, 0]); }; dash(on(i), on(i + 1), scale(c.up, face), thick); } };
  seam(2.4, 8.2, 0.62);
  const tip = Array.from({ length: 9 }, (unused, i) => { const a = Math.PI * i / 8, c = point(long - 2.2 - 4.2 * (1 - Math.sin(a))); return { at: add(add(c.q, scale(c.up, face * h)), [-8 * Math.cos(a), 0, 0]), up: c.up }; });
  tip.slice(1).forEach((c, i) => dash(tip[i].at, c.at, scale(c.up, face)));
  return join(out);
}
function strapRing({ bars: [a, b] }) { // the bright wire loop the webbing turns round, above and below
  const q = [strapX((a[1] + b[1]) / 2), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = unit([0, a[0] - b[0], a[1] - b[1]]), up = unit(cross([1, 0, 0], d)), wide = STRAP.width / 2 + 2.4, tall = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, r = 2.15;
  const loop = rounded(2 * wide, 2 * tall, r, 6).flatMap((c, i, all) => { const e = all[(i + 1) % all.length], l = Math.hypot(e[0] - c[0], e[1] - c[1]), m = Math.max(1, Math.round(l / 5)); return Array.from({ length: m }, (unused, k) => [mix(c[0], e[0], k / m), mix(c[1], e[1], k / m)]); });
  return sweep(loop.map(([x, y]) => add(q, add([x, 0, 0], scale(d, y)))), STRAP.wire, { segments: 14, closed: true, side: up });
}
export const JIG = { base: [55, 30, 8], wall: 11, height: 25, hole: [-1, 28.4], at: [-95, -40, -127] };
function jig() { // the wall's length along x, its hole across it
  const wall = map(prism(rounded(JIG.base[0], JIG.height, 0.4, 2, [0, JIG.base[2] + JIG.height / 2]), -JIG.wall / 2, JIG.wall / 2, { holes: [circle(1.7, 28, JIG.hole)] }), ([a, b, c]) => [b, a, c]);
  return join(prism(rounded(30, 8, 0.4, 2, [0, 4]), -27.5, 27.5, { bevel: 0.3 }), wall);
}
const tube = (long) => prism(circle(TUBE.outer, 28), -long / 2, long / 2, { bevel: 0.12, holes: [circle(TUBE.bore, 18)] });

// ---- everything, in the order it is written ----
export function parts(shells = readShells()) {
  const out = [], meshes = new Map(), make = (key, solid, crease = 32) => { if (!meshes.has(key)) meshes.set(key, { key, ...shade(solid(), crease) }); return meshes.get(key); };
  // (without the private meshes: the part, its place and colour, its mesh only named)
  const shell = (key) => { if (!meshes.has(key)) meshes.set(key, shells ? { key, ...shells[key] } : { key, absent: true }); return meshes.get(key); };
  const put = (name, group, slot, mesh, { at = [0, 0, 0], turn = 0, visible = true } = {}) => out.push({ name, group, slot, mesh, at: add(at, open(group)), turn, visible });
  // the joints a hair open, as printed parts meet: the nose forward, the tail back, each quarter out, the cover a little more
  const open = (group) => { const k = QUARTERS.findIndex((q) => group.endsWith(q)); return k >= 0 ? about(90 * k, scale(SPAN, JOINT)) : NOSE.includes(group) ? [-JOINT, 0, group.startsWith('cover') ? COVER_GAP : 0] : TAIL.includes(group) ? [JOINT, 0, 0] : [0, 0, 0]; };
  const about = (degrees, [x, y, z]) => { const c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD); return [x, y * c - z * s, y * s + z * c]; };
  const BODY = 'Black print, body', WING = 'Black print, wings', TAILCONE = 'Black print, tail', INSIDE = 'Black print, inside';
  put('nose', 'nose', BODY, shell('nose'));
  put('cover', 'cover', BODY, shell('cover'));
  put('nose_inside', 'nose', INSIDE, shell('nose_inside'));
  put('cover_inside', 'cover', INSIDE, shell('cover_inside'));
  // The joints stand a hair open, and seen exactly along one the white page would shine through: in each lies a flat dark strip, set in from the
  // outside and a little thinner than the joint (a drawing aid), under the cover's own rim and in front of and behind each quarter.
  put('cover_joint', 'cover', INSIDE, !shells ? shell('cover_joint') : make('cover_joint', () => { const { level, line } = shells.opening, path = evenLine(line, 1.6); return loft(path.map((q, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], on = (d, z) => [q[0] + n[0] * d, q[1] + n[1] * d, z]; const low = q[0] < -160 ? 0.14 : 0.005; return [[0.6, low], [1.6, low], [1.6, 0.27], [0.6, 0.27]].map(([d, up]) => on(d, level - COVER_GAP + up)); })); }));
  put('tail', 'tail', TAILCONE, shell('tail'));
  put('tail_inside', 'tail', INSIDE, shell('tail_inside'));
  put('tail_deep', 'tail', 'Matt black', shell('tail_deep'));
  QUARTERS.forEach((q, k) => put(`wing_${q}`, `wing_${q}`, WING, shell('quarter'), { turn: 90 * k }));
  QUARTERS.forEach((q, k) => put(`wing_inside_${q}`, `wing_${q}`, INSIDE, shell('quarter_inside'), { turn: 90 * k }));
  const ring = (x0, x1, r0, r1) => loft(Array.from({ length: 31 }, (unused, i) => { const a = (-44.9 + 89.8 * i / 30 - 45) * RAD; return [[x0, r0], [x1, r0], [x1, r1], [x0, r1]].map(([x, r]) => [x, r * Math.sin(a), r * Math.cos(a)]); }));
  QUARTERS.forEach((q, k) => put(`wing_joints_${q}`, `wing_${q}`, INSIDE, make('wing_joints', () => join(ring(43.803 - JOINT + 0.005, 43.85, 39.4, 40.4), ring(139.65, 139.8, 38.8, 39.8))), { turn: 90 * k }));
  // Four thin shades 0.25 mm under the wall, behind the vents, matt black toward them and dark print toward the bay: a drawing aid, so that the vents
  // look into the dark as they really do. A group of their own, which rides with the nose: a view into the empty nose hides them.
  const screen = (over) => () => join(VENTS.map(([from, to]) => loft(Array.from({ length: 13 }, (unused, i) => { const a = mix(from - (from < 90 ? 12 : 4), to + (to > 270 ? 12 : 4), i / 12) * RAD, line = [[-186.6, 19.05], [-184, 19.95], [-180, 21.2], [-176, 22.4], [-172, 23.55], [-170.6, 23.95]]; return [...line, ...line.toReversed().map(([x, r]) => [x, r - 0.15])].map(([x, r]) => [x, (r - over) * Math.sin(a), (r - over) * Math.cos(a)]); }))));
  put('vent_shades', 'vent_shades', 'Matt black', make('vent_shades', screen(0)));
  put('vent_shades_back', 'vent_shades', INSIDE, make('vent_shades_back', screen(0.2)));
  put('battery_base', 'nose', INSIDE, shell('battery_base'));
  put('battery_retainer', 'nose', INSIDE, shell('battery_retainer'));
  COVER_SCREWS.forEach((at, i) => put(`cover_screw_${i + 1}`, 'cover_screws', 'Black oxide screws', make(i < 4 ? 'screw' : 'screw_low', () => buttonHead(2.35, i < 4 ? 1.85 : 1.2, 1.45, 8)), { at }));
  QUARTERS.forEach((q, k) => put(`tail_screw_${k + 1}`, 'tail_screws', 'Black oxide screws', make('tail_screw', () => lay(buttonHead(2.75, 1.6, 1.45, 8), [ACROSS, cross(SPAN, ACROSS), SPAN])), { at: about(90 * k, add([TAIL_SCREWS.x, 0, 0], scale(SPAN, TAIL_SCREWS.r))), turn: 90 * k }));
  // two tubes a quarter, each drawn along x and laid along the span
  QUARTERS.forEach((q, k) => TUBE.at.forEach((x, i) => put(`tube_${q}_${i + 1}`, `tubes_${q}`, 'Carbon tube', make('tube', () => lay(tube(TUBE.length), [SPAN, [1, 0, 0], ACROSS])), { at: about(90 * k, add([x, 0, 0], scale(SPAN, TUBE.from + TUBE.length / 2))), turn: 90 * k })));
  QUARTERS.forEach((q, k) => {
    const at = about(90 * k, add([ROTOR.mount, 0, 0], scale(SPAN, ROTOR.radius))), turn = 90 * k, hand = k % 2 ? -1 : 1, place = { at, turn }, spin = { at }, own = (solid) => () => map(solid(), (p) => [p[0] - ROTOR.mount, p[1], p[2]]);
    put(`motor_base_${q}`, `motor_${q}`, 'Black anodised motor', make('motor_base', motorBase), spin);
    put(`motor_foot_${q}`, `motor_${q}`, 'Motor foot', make('motor_foot', motorFoot), spin);
    put(`motor_screws_${q}`, `motor_screws_${q}`, 'Black oxide screws', make('motor_screws', motorScrews), spin);
    put(`stator_${q}`, `motor_${q}`, 'Stator iron', make('stator', stator), spin);
    put(`windings_${q}`, `motor_${q}`, 'Copper windings', make('windings', windings, 60), spin);
    put(`insulators_${q}`, `motor_${q}`, 'Coil insulation', make('insulators', insulators), spin);
    put(`leads_${q}`, `leads_${q}`, 'Black rubber', make('leads', own(leads), 50), place);
    put(`lead_sleeve_${q}`, `leads_${q}`, 'Black rubber', make('lead_sleeve', own(sleeve), 50), place);
    put(`cable_tie_${q}`, `leads_${q}`, 'Black propeller', make(`cable_tie_${k}`, own(() => cableTie(TIES[k]))), place);
    put(`bell_${q}`, `bell_${q}`, 'Black anodised motor', make('bell', bellCan), spin);
    put(`bell_face_${q}`, `bell_${q}`, 'Dark motor face', make('bell_face', bellFace, 20), spin);
    put(`bell_cuts_${q}`, `bell_${q}`, 'Rough motor centre', make('bell_cuts', roughCentre, 12), spin);
    put(`shaft_${q}`, `bell_${q}`, 'Plain steel', make('shaft', threadedShaft, 40), spin);
    put(`propeller_${q}`, `propeller_${q}`, 'Black propeller', make(hand > 0 ? 'propeller' : 'propeller_other_hand', () => turnX(propeller(hand), hand > 0 ? PROPELLER.angle - 90 : 90 - PROPELLER.angle), 38), spin);
    put(`washer_${q}`, `nut_${q}`, 'Plain steel', make('washer', washer), spin);
    put(`nut_${q}`, `nut_${q}`, 'Polished nut', make('nut', nut, 24), spin);
  });
  PACK.at.forEach((at, i) => {
    const [l, w, h] = PACK.size;
    put(`pack_${i + 1}`, `pack_${i + 1}`, 'Black pack wrap', make('pack', () => join(prism(cells(w, h), -l / 2 + 0.6, l / 2 - 0.6, { bevel: 1.5 }), map(prism([[-1.5, h / 2 - 0.4], [7.5, h / 2 - 0.4], [7.5, h / 2 + 0.05], [7.3, h / 2 + 0.16], [-1.5, h / 2 + 0.03]], -l / 2 + 2.1, l / 2 - 2.1), (q) => q)), 40), { at });
    put(`pack_ends_${i + 1}`, `pack_${i + 1}`, 'Black shrink sleeve', make('pack_ends', () => join([-1, 1].map((g) => move(prism(rounded(w - 5.4, h - 5.4, 2.2, 5), -0.75, 0.75, { bevel: 0.5 }), [g * (l / 2 - 0.75), 0, 0])))), { at });
  });
  // the airspeed sensor's board leans 23 degrees, as exported; the whole of it 1.6 mm further in, clear of the nose's wall, which the exported one cuts into
  const lean = LEAN * RAD, air = { at: [0, 0, 0] }, leaning = (solid) => lay(solid, [[1, 0, 0], [0, Math.cos(lean), Math.sin(lean)], [0, -Math.sin(lean), Math.cos(lean)]], AIR);
  put('airspeed_board', 'airspeed_sensor', 'Circuit board', make('air_board', () => leaning(map(prism(rounded(20, 20, 2.2, 4, [-119.2, 0]), -0.8, 0.8, { holes: [[-111.8, 7.2], [-111.8, -7.2]].map((c) => circle(1.2, 16, c)) }), ([a, b, c]) => [b, a, c]))), air);
  put('airspeed_sensor', 'airspeed_sensor', 'Board parts', make('air_sensor', () => leaning(join(box(9, 8, 8.4, { bevel: 0.35, at: [-124.1, -4.9, 0.2] }), box(3, 1, 3, { bevel: 0.15, at: [-115.6, -1.3, 4.6] }),
    [[-6.8, 0.9], [-1.6, -3.6]].map(([y, z]) => move(lathe([[-136.6, 0], [-136.6, 0.8], [-132.8, 1.5], [-132.8, 1.15], [-128.5, 1.15], [-128.5, 0]], 20), [0, y - 0.9, z * 0.62]))))), air);
  put('airspeed_pins', 'airspeed_sensor', 'Plain steel', make('air_pins', () => leaning(join([-1, 1].map((g) => [0, 1, 2, 3].map((i) => join(box(0.55, 0.4, 2.2, { at: [-127.9 + 2.54 * i, -4.2, 0.2 + g * 5.2] }), box(0.55, 3.7, 0.4, { at: [-127.9 + 2.54 * i, -2.55, 0.2 + g * 6.1] }))))))), air);
  const cam = { at: [-204.35, 0, 0] };
  put('camera', 'camera', 'Board parts', make('camera', () => join(prism(rounded(13.9, 12.7, 2.2, 4, [0, 0.55]), -4.1, 0, { bevel: 0.3 }), lathe([[-16.6, 3.5], [-16.95, 3.8], [-16.95, 4.3], [-16.7, 4.5], [-13.4, 4.5], [-10.4, 5.7], [-7.4, 6.3], [-3.6, 6.3], [-3.6, 3.5]], 56))), cam);
  put('camera_bore', 'camera', 'Camera bore', make('camera_bore', () => lathe([[-16.5, 3.52], [-16.1, 3.4], [-16.1, 3.05], [-15.6, 3.0], [-15.6, 2.6], [-15.0, 2.55], [-15.0, 1.9], [-9.2, 1.9], [-9.2, 3.52]], 48), 25), cam);
  put('camera_glass', 'camera', 'Glass', make('camera_glass', () => lathe([[-14.72, 0], [-14.7, 0.7], [-14.64, 1.3], [-14.55, 1.85], [-14.5, 1.98], [-9.6, 1.98], [-9.6, 0]], 48), 40), cam);   // small, nearly flat, set back in its dark bore
  const probe = { at: [0, 0, -9] };
  put('pitot_tube', 'pitot', 'Plain steel', make('pitot_tube', () => join(lathe([[-264.6, 0], [-264.6, 1.95], [-264.4, 2], [-193, 2], [-193, 0]], 40), lathe([[-187.6, 0], [-187.6, 1.25], [-169.8, 1.25], [-169.6, 1.1], [-169.6, 0]], 24), alongZ(move(lathe([[2.6, 0], [2.6, 1.25], [18, 1.25], [18.2, 1.1], [18.2, 0]], 24), [0, -190.6, 0])).p ? map(lathe([[2.6, 0], [2.6, 1.25], [18, 1.25], [18.2, 1.1], [18.2, 0]], 24), ([a, b, c]) => [b - 190.6, c, a]) : [])), probe);
  put('pitot_tip', 'pitot', 'Black propeller', make('pitot_tip', () => join(lathe([[-271.85, 0], [-271.8, 0.35], [-271.2, 0.75], [-268.6, 1.6], [-266.2, 1.98], [-264.6, 2.02], [-264.6, 0]], 40), [0, 1].map((s) => lay(lathe([[1.9, 0], [1.9, 0.42], [2.03, 0.42], [2.03, 0]], 16), s ? [[0, 1, 0], [1, 0, 0], [0, 0, -1]] : [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [-243, 0, 0])))), probe);
  put('pitot_mount', 'pitot', 'Black print, inside', make('pitot_mount', () => join(lathe([[-195.1, 0], [-195.1, 2.6], [-194.6, 3.1], [-187.6, 3.1], [-187.1, 2.6], [-187.1, 0]], 36), box(4.4, 5, 5.4, { bevel: 0.3, at: [-190.6, 0, 3.4] }))), probe);
  put('antenna_stub', 'antenna', 'Black oxide screws', make('antenna_stub', () => join(prism(circle(4.4, 6), 234.45, 238.4, { bevel: 0.25 }), prism(circle(7.7, 48), 238.05, 238.48))));
  put('antenna_head', 'antenna', 'White antenna', make('antenna_head', () => lathe([[238.51, 0], [238.51, 7.9], [239.2, 8.62], [256.1, 8.62], [256.9, 8.3], [257.35, 7.6], [257.51, 6.8], [257.51, 0]], 96)));
  onboard({ put, make, QUARTERS, PACK, AIR, LEAN });
  // the bench, away at rest
  const bench = { visible: false }, webbing = strap();
  put('stand', 'stand', 'White stand', make('stand', stand, 24), bench);
  // its ribs lie across it: drawn along z where it hangs, along y where it lies over and under, so they are cut at 45 degrees and meet there
  const all = make('strap', () => webbing.webbing, 50), half = (key, hangs) => { if (!meshes.has(key)) { const { position: p, normal, index: t } = all, wide = (f, k) => { const v = [0, 1, 2].map((c) => p[3 * t[f + c] + k]); return Math.max(...v) - Math.min(...v); }, index = []; for (let f = 0; f < t.length; f += 3) if ((wide(f, 2) >= wide(f, 1)) === hangs) index.push(t[f], t[f + 1], t[f + 2]); const used = [...new Set(index)], at = new Map(used.map((v, i) => [v, i])), pick = (a) => Float32Array.from(used.flatMap((v) => [a[3 * v], a[3 * v + 1], a[3 * v + 2]])); meshes.set(key, { key, position: pick(p), normal: pick(normal), index: Uint32Array.from(index, (v) => at.get(v)) }); } return meshes.get(key); };
  put('strap', 'strap', 'Black webbing', half('strap_hanging', true), bench); put('strap_across', 'strap', 'Black webbing, across', half('strap_across', false), bench);
  put('strap_nap', 'strap', 'Webbing nap', make('strap_nap', () => webbing.fuzz, 50), bench);
  put('strap_stitches', 'strap', 'Red stitching', make('strap_stitches', () => stitches(webbing)), bench);
  put('strap_ring', 'strap', 'Bright cut edge', make('strap_ring', () => strapRing(webbing), 60), bench);
  put('jig', 'jig', 'Jig print', make('jig', jig), { at: JIG.at, ...bench });
  put('jig_tube', 'jig_tube', 'Carbon tube', make('jig_tube', () => map(tube(TUBE.bought), ([x, y, z]) => [y, x, z])), { at: add(JIG.at, [JIG.hole[0], 0, JIG.hole[1]]), ...bench });
  return out;
}
