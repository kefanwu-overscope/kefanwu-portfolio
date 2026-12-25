// The vine robot's own look (2026-12-23): what the published model lacked or drew in the wrong material. This file is the one
// source for it: build.mjs applies it to the published package and writes the new one. No dependency, no file access: numbers and
// meshes in, meshes out. What comes from the CAD, what a photograph shows and what is schematic: README.md in this folder.
//
// The round outlet's tube and band are in outlet.mjs.
//
// Coordinates are the published model's source coordinates (Blender Z up). Lengths called _MM are millimetres.

import { clearBand, OUTLET_AXIS, OUTLET_MM, TUBE_WIDER, tubeEnd } from './outlet.mjs';

export const UNITS_PER_MM = 0.006609213984; // the CAD exports to the published model, 13 parts, residual 2.1e-5 mm
const MM = UNITS_PER_MM;

// ---- where the screws sit: the CAD assembly's own screws (their centres lie on the published holes within 0.001 mm) ----
const LID_TOP = 2.613565, X_LID = [-0.859051, 1.104515];
const mirrored = (rows) => rows.flatMap(([x, y]) => [[x, y], [x, -y]]);
export const LID_SCREWS = Object.freeze(mirrored([
  ...X_LID.flatMap((x) => [0.092184, 0.260058, 0.427932, 0.595806].map((y) => [x, y])),
  [-0.798595, 0.74839], [-0.661445, 0.830669], [-0.464827, 0.856997], [-0.296953, 0.856997], [-0.129079, 0.856997], [0.038795, 0.856997],
  [0.206669, 0.856997], [0.374543, 0.856997], [0.542417, 0.856997], [0.710291, 0.856997], [0.906909, 0.830669], [1.044059, 0.74839],
]).map(([x, y]) => Object.freeze([x, y, LID_TOP])));
// The converter's flange leans with the pail's draft: its holes' own axis, into the pail.
export const CONVERTER_AXIS = Object.freeze([0.999602936591, 0, 0.028177458348]);
const CONVERTER_SEAT = -117.44 * MM; // the flange's front face along that axis
// Each hole by its place on the flange: across (y), and up the face from the flange's lowest row.
const onFlange = (y, z) => { const x = (CONVERTER_SEAT - z * CONVERTER_AXIS[2]) / CONVERTER_AXIS[0]; return Object.freeze([x, y, z]); };
export const CONVERTER_SCREWS = Object.freeze([
  ...mirrored([[2.1999, 0.0839], [2.1999, 0.2518], [2.1914, 0.411], [0.4379, 0.0839], [0.4379, 0.2518], [0.4464, 0.411]]),
  ...mirrored([2.074, 1.9062, 1.7384, 1.5706, 1.4028, 1.235, 1.0672, 0.8993, 0.7315, 0.5637].map((z) => [z, 0.4617])),
].map(([z, y]) => onFlange(y, z)));
// The three brackets' holes, nine each. The CAD has no screw here; two photographs show a black socket head under every one.
export const BRACKET_SCREWS = Object.freeze([
  ['mat_printed_part_18', 2.006311, 0.8701, 1.1494], ['mat_printed_part_19', 1.469114, 0.8561, 1.1342], ['mat_printed_part_20', 0.831193, 0.8395, 1.1161],
].map(([bracket, z, side, back]) => Object.freeze({ bracket, at: Object.freeze([
  ...[-0.297, 0.1227, 0.5424].flatMap((x) => [[x, side, z], [x, -side, z]]), ...[-0.4197, 0, 0.4197].map((y) => [back, y, z])]) })));
// The spool mount's eight, up through the bottom plate's clearance holes (CAD: four M4 x 6, four M4 x 8).
export const BASE_SCREWS = Object.freeze([
  ...[[-0.1627, 0.2854], [-0.1627, -0.2854], [0.4081, 0.2854], [0.4081, -0.2854]].map(([x, y]) => ({ at: [x, y, 0.244836], length: 6 })),
  ...[[0.1227, 0.2854], [0.1227, -0.2854], [-0.1627, 0], [0.4081, 0]].map(([x, y]) => ({ at: [x, y, 0.244836], length: 8 })),
]);
// Under every lid screw a flat washer (photographed; the CAD has none): 9 across, 0.8 thick, an M4's usual size.
export const WASHER_MM = Object.freeze({ radius: 4.5, bore: 2.15, height: 0.8 });
// M4 socket head cap screws, the CAD's own head: 7 across, 4 high, a 3 mm hexagon 2 deep.
export const SCREW_MM = Object.freeze({ headRadius: 3.5, headHeight: 4, headEdge: 0.35, socketFlats: 3, socketDepth: 2, socketLead: 0.2, shankRadius: 1.95, endChamfer: 0.5, segments: 24 });
// Shank lengths: the lid's from the page (M4 x 30), the converter's from the CAD (M4 x 16), the brackets' schematic (12: 6.35 through
// the bracket, the rest inside the connector).
export const LENGTH_MM = Object.freeze({ lid: 30, converter: 16, bracket: 12 });

// The gear motor, the CAD's DC_Motor: a 58.2 x 40 x 31 mm gearbox lying on the lid, a 31 mm can 57 mm long, an 8 mm shaft down through the
// lid, four mounting holes. A photograph adds what the CAD leaves plain: a silver collar between gearbox and can, a round raised hub over the
// shaft, a raised pad at each mounting hole and two small ones between. Their places follow the CAD's shaft and holes; the sizes marked
// (photo) are read off that one photograph, to about a millimetre. The label, the leads and the terminals are left out.
const MOTOR = Object.freeze({ box: { x: [-0.005136, 0.379520], y: [-0.13218, 0.13218], z: [2.613565, 2.818450] }, canAxis: [0, 2.732582], canFrom: 0.379520, canTo: 0.756245, canRadius: 15.5,
  shaft: [0.122700, 0], shaftFrom: 2.487992, holes: [[0.055, 0.0925], [0.055, -0.0925], [0.3194, 0.0925], [0.3194, -0.0925]],
  collar: 5.2, hub: { radius: 9.25, height: 3.2 }, pad: { radius: 4, height: 1.5, bore: 1.7, deep: 3 }, small: { radius: 3.4, height: 1.2, at: [[0.234, 0.061], [0.234, -0.013]] } }); // (photo: collar, hub.height, pad, small)
export const CASTING_RADIUS_MM = 1.1;

// ---- small vector help ----
const add = (a, b) => a.map((x, k) => x + b[k]), scale = (a, s) => a.map((x) => x * s), minus = (a) => scale(a, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => scale(a, 1 / Math.hypot(...a));
// Local axes X, Y, Z for a part whose axis is Z, turned about it by `roll`.
function frame(axis, roll = 0) {
  const z = unit(axis), x = unit(cross(Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], z)), y = cross(z, x), c = Math.cos(roll), s = Math.sin(roll);
  return [add(scale(x, c), scale(y, s)), add(scale(y, c), scale(x, -s)), z];
}

// ---- closed solids about an axis (as tools/steering-assembly-20261223/parts.mjs) ----
// A closed loop of [r, t] points (millimetres; r from the axis, t along it), swept round. r may be a function of the angle (a hexagon).
// Each band between two points keeps its own normals, so every edge stays crisp; a round band is shaded smooth, a hexagon's flat.
function solid(loop, segments, [X, Y, Z], centre) {
  const at = (v, a) => (typeof v === 'function' ? v(a) : v), angles = Array.from({ length: segments + 1 }, (unused, k) => 2 * Math.PI * k / segments);
  const area = loop.reduce((sum, p, i) => { const q = loop[(i + 1) % loop.length]; return sum + at(p[0], angles[1]) * q[1] - at(q[0], angles[1]) * p[1]; }, 0), sense = Math.sign(area);
  const position = [], normal = [], index = [], seen = new Map();
  const vertex = (r, t, k, n) => {
    const a = angles[k % segments], local = [r * Math.cos(a), r * Math.sin(a), t], key = [...local, ...n].map((x) => Math.round(x * 1e6)).join();
    if (!seen.has(key)) {
      const world = (v) => add(add(scale(X, v[0]), scale(Y, v[1])), scale(Z, v[2]));
      seen.set(key, position.length / 3);
      position.push(...add(centre, scale(world(local), MM))); normal.push(...unit(world(n)));
    }
    return seen.get(key);
  };
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i], q = loop[(i + 1) % loop.length], flat = typeof p[0] === 'function' && typeof q[0] === 'function';
    for (let k = 0; k < segments; k++) {
      const a = angles[k], b = angles[k + 1], mid = (a + b) / 2, P = [at(p[0], a), p[1]], Q = [at(q[0], a), q[1]], P2 = [at(p[0], b), p[1]], Q2 = [at(q[0], b), q[1]];
      if (P[0] < 1e-9 && Q[0] < 1e-9) continue;
      let na, nb;
      if (flat) {
        const side = p[0].phase + Math.round((mid - p[0].phase) / (Math.PI / 3)) * Math.PI / 3, out = sense * Math.sign(Q[1] - P[1]);
        na = nb = [Math.cos(side) * out, Math.sin(side) * out, 0];
      } else {
        const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]) * sense, nr = (Q[1] - P[1]) / l, nt = -(Q[0] - P[0]) / l;
        na = [nr * Math.cos(a), nr * Math.sin(a), nt]; nb = [nr * Math.cos(b), nr * Math.sin(b), nt];
      }
      const v = [vertex(P[0], P[1], k, na), vertex(P2[0], P2[1], k + 1, nb), vertex(Q2[0], Q2[1], k + 1, nb), vertex(Q[0], Q[1], k, na)];
      const triangles = P[0] < 1e-9 ? [[v[0], v[2], v[3]]] : Q[0] < 1e-9 ? [[v[0], v[1], v[2]]] : [[v[0], v[1], v[2]], [v[0], v[2], v[3]]];
      for (const t of triangles) {
        const [A, B, C] = t.map((j) => position.slice(3 * j, 3 * j + 3)), face = cross(add(B, minus(A)), add(C, minus(A)));
        const n = [0, 1, 2].map((c) => t.reduce((sum, j) => sum + normal[3 * j + c], 0));
        index.push(...(dot(face, n) >= 0 ? t : [t[0], t[2], t[1]]));
      }
    }
  }
  return { position, normal, index };
}
function hexagon(flats, phase) {
  const radius = (a) => flats / 2 / Math.cos(((a - phase) % (Math.PI / 3) + Math.PI / 2) % (Math.PI / 3) - Math.PI / 6);
  return Object.assign(radius, { phase });
}
export function join(meshes) {
  const position = [], normal = [], index = [];
  for (const mesh of meshes) { const base = position.length / 3; for (const v of mesh.position) position.push(v); for (const v of mesh.normal) normal.push(v); for (const i of mesh.index) index.push(base + i); }
  return { position, normal, index };
}

// A screw whose head sits on `seat`, its shank running along `axis`. Each is turned a little differently, as tightened screws are.
function screw(seat, axis, length, k) {
  const s = SCREW_MM, socket = hexagon(s.socketFlats, Math.PI / 6), top = -s.headHeight, floor = top + s.socketDepth, wide = s.socketFlats / Math.sqrt(3) + s.socketLead;
  return solid([[0, floor], [socket, floor], [socket, top + s.socketLead], [wide, top], [s.headRadius - s.headEdge, top], [s.headRadius, top + s.headEdge], [s.headRadius, 0],
    [s.shankRadius, 0], [s.shankRadius, length - s.endChamfer], [s.shankRadius - s.endChamfer, length], [0, length]], s.segments, frame(axis, (k * 2.399963) % (2 * Math.PI)), seat);
}

// A box with every edge rounded (radius in millimetres), `steps` facets to a quarter turn.
function roundedBox({ x, y, z }, radius, steps = 5) {
  const r = radius * MM, low = [x[0], y[0], z[0]], high = [x[1], y[1], z[1]], position = [], normal = [], index = [];
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, base = position.length / 3;
    // the face's own grid: the flat, and the quarter circles beyond it on both sides (each face takes half of every edge)
    const rows = (c) => { const out = []; for (let i = steps; i > 0; i--) out.push([low[c] + r, -Math.PI / 4 * i / steps]); out.push([low[c] + r, 0], [high[c] - r, 0]); for (let i = 1; i <= steps; i++) out.push([high[c] - r, Math.PI / 4 * i / steps]); return out; };
    const U = rows(u), V = rows(v);
    for (const [pu, au] of U) for (const [pv, av] of V) {
      const n = [0, 0, 0]; n[axis] = side; n[u] = Math.tan(au); n[v] = Math.tan(av);
      const d = unit(n), p = [0, 0, 0]; p[axis] = (side > 0 ? high[axis] - r : low[axis] + r) + d[axis] * r; p[u] = pu + d[u] * r; p[v] = pv + d[v] * r;
      position.push(...p); normal.push(...d);
    }
    for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) {
      const a = base + i * V.length + j, b = a + V.length, quad = side > 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1];
      index.push(...quad);
    }
  }
  return { position, normal, index };
}

// A round pad standing on a face, its rim rounded off; `bore` sinks a hole `deep` into it (a pad with a hole is drawn as a cup).
function pad({ radius: r, height: h, bore = 0, deep = 0 }, at, axes, segments) {
  const e = Math.min(0.5, h / 3), rim = [[r, 0], [r, h - e], [r - 0.3 * e, h - 0.3 * e], [r - e, h]];
  return solid(bore ? [[0, h - deep], [bore, h - deep], [bore, h - 0.2], [bore + 0.2, h], ...rim.reverse(), [r, h - deep - 0.5], [0, h - deep - 0.5]] : [[0, 0], ...rim, [0, h]], segments, axes, at);
}
function gearbox() {
  const { box, shaft, shaftFrom, holes, canAxis, canRadius: R, collar } = MOTOR, up = frame([0, 0, 1]), down = frame([0, 0, -1]), low = box.z[0], high = box.z[1], reach = (low - shaftFrom) / MM;
  return join([roundedBox(box, CASTING_RADIUS_MM),
    // under it: the boss round the shaft and the mounting pads stand 1 and 1.9 mm into the lid (CAD)
    solid([[0, 0], [9.25, 0], [9.25, 1], [0, 1]], 40, down, [...shaft, low]),
    solid([[0, 1], [4, 1], [4, reach - 0.4], [3.6, reach], [0, reach]], 32, down, [...shaft, low]),
    ...holes.map((at) => solid([[2, 0], [4, 0], [4, 1.9], [2, 1.9]], 24, down, [...at, low])),
    // on it
    pad(MOTOR.hub, [...shaft, high], up, 56),
    ...holes.map((at) => pad(MOTOR.pad, [...at, high], up, 28)), ...MOTOR.small.at.map((at) => pad(MOTOR.small, [...at, high], up, 28)),
    solid([[0, -1], [R - 1.2, -1], [R - 1.2, 0.8], [R - 0.7, 0.8], [R, 1.5], [R, collar - 0.4], [R - 0.4, collar], [0, collar]], 64, frame([1, 0, 0]), [box.x[1], ...canAxis])]);
}
function can() {
  const { canAxis, canFrom, canTo, canRadius, collar } = MOTOR, long = (canTo - canFrom) / MM - collar, R = canRadius - 0.35;
  return solid([[0, -0.2], [R - 0.5, -0.2], [R - 0.5, 0.4], [R, 0.4], [R, long - 1.6], [R - 0.2, long - 0.9], [R - 0.7, long - 0.3], [R - 1.5, long], [R - 2.6, long], [R - 2.6, long - 0.5], [0, long - 0.5]], 64, frame([1, 0, 0]), [canFrom + collar * MM, ...canAxis]);
}
const washer = (at) => solid([[WASHER_MM.bore, 0], [WASHER_MM.radius, 0], [WASHER_MM.radius, WASHER_MM.height - 0.12], [WASHER_MM.radius - 0.12, WASHER_MM.height], [WASHER_MM.bore, WASHER_MM.height]], 28, frame([0, 0, 1]), at);

// ---- the published meshes, taken apart (nothing moved) ----
// The lid mount in its two colours: the CAD's one part cut at its own step, 7 mm below the top (z 2.3944). The photographs show a white
// layer over a black one there, about 0.4 of the edge's height; the CAD does not say how it was made, so no joint is drawn.
export const MOUNT_STEP = 2.394371509552002; // (the step's own height in the published mesh)
export function cutAt(mesh, z) {
  const halves = [0, 1].map(() => ({ position: [], normal: [], index: [], seen: new Map() }));
  const put = (half, p, n) => {
    const key = [...p, ...n].map((x) => Math.round(x * 1e6)).join();
    if (!half.seen.has(key)) { half.seen.set(key, half.position.length / 3); half.position.push(...p); half.normal.push(...n); }
    return half.seen.get(key);
  };
  const at = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]];
  for (let f = 0; f < mesh.index.length; f += 3) {
    const corners = [0, 1, 2].map((c) => ({ p: at(mesh.position, mesh.index[f + c]), n: at(mesh.normal, mesh.index[f + c]) }));
    halves.forEach((half, side) => {
      const inside = (c) => (side ? c.p[2] >= z - 5e-5 : c.p[2] <= z + 5e-5), out = [];
      if (corners.every((c) => Math.abs(c.p[2] - z) < 5e-5)) { if ((corners[0].n[2] < 0) !== Boolean(side)) return; } // (a face on the cut: the side its body is on)
      corners.forEach((c, k) => {
        const next = corners[(k + 1) % 3];
        if (inside(c)) out.push(c);
        if (inside(c) !== inside(next)) { const f1 = (z - c.p[2]) / (next.p[2] - c.p[2]); out.push({ p: c.p.map((v, i) => (i === 2 ? z : v + (next.p[i] - v) * f1)), n: unit(c.n.map((v, i) => v + (next.n[i] - v) * f1)) }); }
      });
      const ids = out.map((c) => put(half, c.p, c.n));
      for (let k = 1; k + 1 < ids.length; k++) if (new Set([ids[0], ids[k], ids[k + 1]]).size === 3) half.index.push(ids[0], ids[k], ids[k + 1]);
    });
  }
  return { lower: halves[0], upper: halves[1] };
}
// The pail's triangles in the one order that is right from every side (studio-finishes-20261223.js draws front faces only): the
// inner faces, which from outside are the far wall, then everything that faces outward.
export function innerFirst(mesh, centre) {
  const inner = [], outer = [];
  for (let f = 0; f < mesh.index.length; f += 3) {
    const t = [mesh.index[f], mesh.index[f + 1], mesh.index[f + 2]], P = t.map((i) => [0, 1, 2].map((c) => mesh.position[3 * i + c]));
    let n = cross(add(P[1], minus(P[0])), add(P[2], minus(P[0])));
    const own = [0, 1, 2].map((c) => t.reduce((sum, i) => sum + mesh.normal[3 * i + c], 0));
    if (dot(n, own) < 0) { t.reverse(); n = minus(n); }
    const from = add(scale(add(add(P[0], P[1]), P[2]), 1 / 3), minus(centre));
    (dot(n, from) < 0 ? inner : outer).push(...t);
  }
  return { index: [...inner, ...outer], inner: inner.length / 3, outer: outer.length / 3 };
}
export const PAIL_CENTRE = Object.freeze([0.1227, 0, 1.35]);

// ---- material slots, added after the published eight ----
// sRGB colours by eye from the photographs, on the site's own lights. `finish` is read by studio-finishes-20261223.js.
const ALUMINIUM = { srgb: '#939698', metalness: 1, roughness: 0.4 }, SHEET = { unit: UNITS_PER_MM, edge: '#b6b7b4', glow: [0.46, 1.3], cloud: 0.38, relief: 0.08, lines: 0.2 };
export const SLOTS = Object.freeze([
  { name: 'Milky polypropylene pail', srgb: '#ffffff', metalness: 0, roughness: 0.24, opacity: 1, finish: { film: { tint: '#dbe1e4', edge: '#8d9ba4', wall: 0.54, most: 0.92, shade: 0.12, gloss: 2.5, soft: { far: 9, near: 2.5, unit: UNITS_PER_MM, centre: [...PAIL_CENTRE] } } } },
  // the plates (all 6.35 thick): where their faces lie is the published mesh's own
  { name: 'Bare aluminium, side plates', ...ALUMINIUM, finish: { sheet: { ...SHEET, axis: [0, 0.999661, -0.026042], grain: [0, 0.026042, 0.999661], faces: [0.70111, 0.74309], twin: true } } },
  { name: 'Bare aluminium, back plate', ...ALUMINIUM, finish: { sheet: { ...SHEET, axis: [0.999598, 0, -0.028339], grain: [0.028339, 0, 0.999598], faces: [0.96324, 1.00522] } } },
  { name: 'Bare aluminium, bottom plate', ...ALUMINIUM, finish: { sheet: { ...SHEET, axis: [0, 0, 1], grain: [1, 0, 0], faces: [0.20286, 0.24485] } } },
  // the lid's edge in the photographs: solid blue at the top, then eight pale lines down to the gasket; the gasket shows three
  { name: 'Blue printed lid', srgb: '#0d266c', metalness: 0, roughness: 0.5, finish: { specular: 0.14, print: { axis: [0, 0, 1], from: 2.4757, to: 2.5757, pitch: 0.0125, width: 0.42, line: '#a9abc0' } } },
  { name: 'Orange lid gasket', srgb: '#f1641e', metalness: 0, roughness: 0.55, finish: { print: { axis: [0, 0, 1], from: 2.44265, to: 2.4757, pitch: 0.01102, width: 0.4, line: '#f7a675' } } },
  { name: 'Blue printed parts', srgb: '#0d266c', metalness: 0, roughness: 0.5, finish: { specular: 0.14 } },
  { name: 'White printed parts', srgb: '#e9e8e4', metalness: 0, roughness: 0.5 },
  { name: 'Black printed parts', srgb: '#1d1e20', metalness: 0, roughness: 0.52 },
  { name: 'Black oxide screws', srgb: '#1e2022', metalness: 0.35, roughness: 0.42 },
  { name: 'Die-cast gearbox', srgb: '#b1b7ba', metalness: 0.72, roughness: 0.44, finish: { bare: { axis: [0, 0, 1], scale: 26, tone: 0.045, cut: 1 } } },
  { name: 'Black motor can', srgb: '#101113', metalness: 0.1, roughness: 0.2 },
  { name: 'Black coated fabric', srgb: '#17181b', metalness: 0, roughness: 0.27, finish: { creased: { unit: UNITS_PER_MM, size: 34, depth: 0.7 } } },
  // clear line wound over the black tube: silver where it takes the light, black between the turns; below it the clear wrap's own edge
  { name: 'Wound clear line', srgb: '#8f9396', metalness: 0.5, roughness: 0.32, finish: { wound: { centre: [...OUTLET_MM.mouth], axis: OUTLET_AXIS.map((v) => (v ? -v : 0)), unit: UNITS_PER_MM, pitch: OUTLET_MM.pitch, foot: OUTLET_MM.band[0] } } },
].map(Object.freeze));
const [PAIL, SIDE, BACK, BOTTOM, LID, GASKET, BLUE, WHITE, BLACK, OXIDE, CASTING, CAN, FABRIC, WOUND] = SLOTS.map((slot) => slot.name);

// Published nodes that take another slot (their meshes unchanged).
const numbered = (from, to, except = []) => Array.from({ length: to - from + 1 }, (unused, i) => from + i).filter((n) => !except.includes(n)).map((n) => `mat_printed_part_${n}`);
export const RECOLOURED = Object.freeze({
  [PAIL]: ['mat_glass_part_0'], [SIDE]: ['mat_aero_part_3', 'mat_aero_part_6'], [BACK]: ['mat_aero_part_0'], [BOTTOM]: ['mat_aero_part_1'],
  [LID]: ['mat_printed_part_36'], [GASKET]: ['mat_rubber_part_2'],
  // connectors, brackets, feet
  [BLUE]: [...numbered(0, 34, [30, 31, 32]), 'mat_printed_part_37'],
  // the round converter (photographs) and its coupler, the collar the tube goes over: blue in the CAD, but the owner says the outlet has
  // no blue ring, and on every photograph the tube covers it, so its own colour is not seen; white as the part it stands on (a choice).
  // The fixed outlet inside the pail and the spool's hangers (CAD)
  [WHITE]: ['mat_printed_part_30', 'mat_aero_part_5', 'mat_brass_part_0', 'mat_printed_part_31', 'mat_printed_part_32', 'mat_aero_part_2', 'mat_aero_part_7', 'mat_aero_part_8'],
  [BLACK]: ['mat_printed_part_35'], // the spool (CAD, and its dark shape through the pail in the photographs)
  [FABRIC]: ['Functional vine'],
});

// The published tube's records of place and direction, widened about the outlet's axis (outlet.mjs): only the range each stored number
// stands for changes, so the bytes, the samples and their order are the published ones. (A direction shrinks where a place grows.)
export function widened({ geometry, tracks, initialTracks, ...node }) {
  const axis = [null, OUTLET_MM.mouth[1], OUTLET_MM.mouth[2]];
  const place = ({ decode, ...record }) => ({ ...record, decode: { offset: decode.offset.map((v, k) => (k ? axis[k] + TUBE_WIDER * (v - axis[k]) : v)), scale: decode.scale.map((v, k) => (k ? TUBE_WIDER * v : v)) } });
  const way = ({ decode, ...record }) => ({ ...record, decode: { offset: decode.offset.map((v, k) => (k ? v / TUBE_WIDER : v)), scale: decode.scale.map((v, k) => (k ? v / TUBE_WIDER : v)) } });
  const both = (list) => ({ ...list, deformationPosition: place(list.deformationPosition), deformationNormal: way(list.deformationNormal) });
  return { ...node, geometry: { ...geometry, position: place(geometry.position), normal: way(geometry.normal) }, tracks: both(tracks), initialTracks: both(initialTracks) };
}

// Every added node, in package order: { name, group, ridesWith, slot, mesh }. `ridesWith` is the published part it is fastened to:
// whatever moves that part (a tour's exploded view) moves this one.
export function addedParts(mount) {
  const { lower } = cutAt(mount, MOUNT_STEP), all = (list) => join(list);
  return [
    { name: 'lid_screws', group: 'lid_and_drive', ridesWith: 'mat_printed_part_36', slot: OXIDE, mesh: all(LID_SCREWS.flatMap((at, k) => [washer(at), screw([at[0], at[1], at[2] + WASHER_MM.height * MM], [0, 0, -1], LENGTH_MM.lid, k)])) },
    { name: 'converter_screws', group: 'outlet', ridesWith: 'mat_printed_part_30', slot: OXIDE, mesh: all(CONVERTER_SCREWS.map((at, k) => screw(at, CONVERTER_AXIS, LENGTH_MM.converter, k + 40))) },
    ...BRACKET_SCREWS.map(({ bracket, at }, n) => ({ name: `bracket_screws_${n + 1}`, group: 'spool_and_inner_frame', ridesWith: bracket, slot: OXIDE, mesh: all(at.map((seat, k) => screw(seat, [0, 0, 1], LENGTH_MM.bracket, k + 72 + 9 * n))) })),
    { name: 'spool_mount_screws', group: 'base', ridesWith: 'mat_aero_part_7', slot: OXIDE, mesh: all(BASE_SCREWS.map(({ at, length }, k) => screw(at, [0, 0, 1], length, k + 100))) },
    { name: 'motor_can', group: 'lid_and_drive', ridesWith: 'mat_dark_part_0', slot: CAN, mesh: can() },
    { name: 'lid_mount_lower', group: 'lid_and_drive', ridesWith: 'mat_aero_part_4', slot: BLACK, mesh: lower },
    { name: 'outlet_tube_end', group: 'outlet', ridesWith: 'mat_aero_part_5', slot: FABRIC, mesh: all(tubeEnd(MM)) },
    { name: 'outlet_band', group: 'outlet', ridesWith: 'mat_aero_part_5', slot: WOUND, mesh: clearBand(MM) },
  ];
}
// Published nodes whose mesh is drawn anew.
export function redrawnParts(mount) {
  return [
    { name: 'mat_dark_part_0', slot: CASTING, mesh: gearbox() },
    { name: 'mat_aero_part_4', slot: WHITE, mesh: cutAt(mount, MOUNT_STEP).upper },
  ];
}
