// The parts the published steering model lacked (2026-12-23): the three shielded ball bearings in the two bearing cages, and
// the lower shaft's two M4 cross screws with their nylon-insert lock nuts. This file is the one geometry source for every
// place that shows the steering model: build.mjs appends these meshes to the live model's package, and the frames, the covers,
// the studio exhibit and the guided tour read that package. No dependency, no file access: numbers in, meshes out.
//
// Coordinates are the published model's own source coordinates (Blender Z up, 0.006124745506 units per millimetre).
// What comes from the CAD, what is schematic and why each small relief exists: README.md in this folder.

export const UNITS_PER_MM = 0.006124745506;

// ---- where each part sits ----
// Bearing centres: the CAD export's three bearings (8-CP01-P08), carried into the model by the fit of the other 55 steering
// parts (residual 1.4e-5 mm) and set on the published shaft axis (they are within 2e-5 mm of it). `lip` is the direction, along
// that axis, of the cage's inner shoulder: the hidden side of the bearing.
const UPPER_AXIS = [-9.358618781303653e-8, 0.9781476272270062, 0.20791156617699053]; // manifest shaftAxes[0], normalised
const LOWER_AXIS = [-2.582039479900702e-7, 0.39073114644842905, 0.9205048458291947]; // manifest shaftAxes[2], normalised
const minus = (v) => v.map((x) => -x);
export const BEARINGS = Object.freeze([
  Object.freeze({ id: 'bearing_1', centre: [0.020632831591196065, 0.7459413455453975, 2.159804564681834], lip: minus(UPPER_AXIS), turnsWith: 'wheel_and_upper_shaft' }),
  Object.freeze({ id: 'bearing_2', centre: [0.020632840872600085, 0.6489336189407121, 2.139184948779041], lip: UPPER_AXIS, turnsWith: 'wheel_and_upper_shaft' }),
  Object.freeze({ id: 'bearing_3', centre: [0.0206328051854351, -0.8505565974393595, 0.6605660496314597], lip: LOWER_AXIS, turnsWith: 'lower_shaft_and_yoke' }),
]);
// Cross screws: the guided tour's own centres and axes (FATIGUE_SCREWS), from each screw's head to its nut, with the same roll
// reference (the shaft's axis), so the model's screws and the tour's stress-coloured screws coincide.
export const CROSS_SCREWS = Object.freeze([
  Object.freeze({ id: 'upper', centre: [0.020525, -0.94623, 0.435289], axis: [-0.993912, -0.101426, 0.043036] }),
  Object.freeze({ id: 'lower', centre: [0.020594, -0.960463, 0.40124], axis: [-0.110179, 0.914905, -0.388342] }),
]);
const SCREW_ROLL = [0, 0.390731, 0.920505];

// ---- sizes, millimetres ----
export const BEARING_MM = Object.freeze({
  // the CAD body: outside 41.275 (1 5/8 in), bore 19.05 (3/4 in), width 11.1125 (7/16 in), both rings 4.23 thick, 0.555 corner
  // chamfers, two solid shields 0.278 below the ring faces
  outerRadius: 20.6375, boreRadius: 9.525, halfWidth: 5.55625, chamfer: 0.555,
  outerRingInner: 16.407, innerRingOuter: 13.755, shieldFace: 5.278, shieldBack: 2.803,
  // not in the CAD: the ground edge break on each ring beside the shield
  edge: 0.2,
  // reliefs, all hidden: they keep the drawn surfaces off the cages', shafts' and shields' (whose facets stand up to 0.047 mm inside
  // and 0.001 mm outside the true circles), so nothing flickers and no turning part touches a still one
  outerRelief: 0.0575, boreRelief: 0.015, lipRelief: 0.05, shieldGap: 0.05, shieldOverlap: 0.043,
  segments: 96,
});
// Positions `t` along the screw's axis from the shaft's own axis; the shaft's two flats are at -10 and +10.
export const SCREW_MM = Object.freeze({
  headRadius: 3.5, headTop: -14.05, headSeat: -10.05, headEdge: 0.3, socketFlats: 3, socketFloor: -12, shankRadius: 1.9, end: 19.95, endChamfer: 0.4,
  nutFlats: 7, nutSeat: 10.05, nutTop: 13.2, collarRadius: 3.45, collarTop: 15, collarEdge: 0.35, collarMouth: 2.9, collarFloor: 14.5, nutBore: 1.93,
  insertTop: 14.9, insertBottom: 14.52, insertOuter: 2.88,
  segments: 36,
});

// ---- small vector help ----
const add = (a, b) => a.map((x, k) => x + b[k]), scale = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => scale(a, 1 / Math.hypot(...a));
// Local axes X, Y, Z for a part whose axis is Z: X square to Z and to the hint, as the tour's basisZ sets it.
function frame(axis, hint) { const z = unit(axis), x = unit(cross(hint, z)); return [x, cross(z, x), z]; }

// ---- closed solids about an axis ----
// A solid is a closed loop of [r, t] points (millimetres; r from the axis, t along it), swept round the axis. r and t may be
// functions of the angle: that is how a hexagon and its chamfers are made. Each band between two points keeps its own normals, so
// every edge stays crisp; a round band is shaded smooth, a flat of a hexagon flat.
function solid(loop, segments, [X, Y, Z], centre) {
  const at = (v, a) => (typeof v === 'function' ? v(a) : v), angles = Array.from({ length: segments }, (unused, k) => 2 * Math.PI * k / segments);
  // which way round the loop runs decides which side of it is outside
  const area = loop.reduce((sum, p, i) => { const q = loop[(i + 1) % loop.length]; return sum + at(p[0], angles[1]) * at(q[1], angles[1]) - at(q[0], angles[1]) * at(p[1], angles[1]); }, 0);
  const sense = Math.sign(area);
  const position = [], normal = [], index = [], seen = new Map();
  const vertex = (r, t, a, n) => {
    const local = [r * Math.cos(a), r * Math.sin(a), t], key = [...local, ...n].map((x) => Math.round(x * 1e7)).join();
    if (!seen.has(key)) {
      const world = (v) => add(add(scale(X, v[0]), scale(Y, v[1])), scale(Z, v[2]));
      seen.set(key, position.length / 3);
      position.push(...add(centre, scale(world(local), UNITS_PER_MM))); normal.push(...unit(world(n)));
    }
    return seen.get(key);
  };
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i], q = loop[(i + 1) % loop.length], flat = typeof p[0] === 'function' && typeof q[0] === 'function';
    for (let k = 0; k < segments; k++) {
      const a = angles[k], b = angles[k + 1] ?? 2 * Math.PI, mid = (a + b) / 2;
      const P = [at(p[0], a), at(p[1], a)], Q = [at(q[0], a), at(q[1], a)], P2 = [at(p[0], b), at(p[1], b)], Q2 = [at(q[0], b), at(q[1], b)];
      if (P[0] < 1e-9 && Q[0] < 1e-9) continue; // along the axis itself
      let na, nb;
      if (flat) {
        const { phase } = p[0], side = phase + Math.round((mid - phase) / (Math.PI / 3)) * Math.PI / 3, out = sense * Math.sign(Q[1] - P[1]);
        na = nb = [Math.cos(side) * out, Math.sin(side) * out, 0];
      } else {
        // (a chamfer on a hexagon is one cone all round but nearly vanishes at a flat's middle: its slope is taken at the wider end)
        const [dr, dt] = Math.hypot(Q[0] - P[0], Q[1] - P[1]) >= Math.hypot(Q2[0] - P2[0], Q2[1] - P2[1]) ? [Q[0] - P[0], Q[1] - P[1]] : [Q2[0] - P2[0], Q2[1] - P2[1]];
        const l = Math.hypot(dr, dt) * sense, nr = dt / l, nt = -dr / l;
        na = [nr * Math.cos(a), nr * Math.sin(a), nt]; nb = [nr * Math.cos(b), nr * Math.sin(b), nt];
      }
      const v = [vertex(P[0], P[1], a, na), vertex(P2[0], P2[1], b, nb), vertex(Q2[0], Q2[1], b, nb), vertex(Q[0], Q[1], a, na)];
      const triangles = P[0] < 1e-9 ? [[v[0], v[2], v[3]]] : Q[0] < 1e-9 ? [[v[0], v[1], v[2]]] : [[v[0], v[1], v[2]], [v[0], v[2], v[3]]];
      for (const t of triangles) {
        const [A, B, C] = t.map((j) => position.slice(3 * j, 3 * j + 3)), face = cross(add(B, minus(A)), add(C, minus(A)));
        const n = [0, 1, 2].map((c) => t.reduce((sum, j) => sum + normal[3 * j + c], 0));
        index.push(...(dot(face, n) >= 0 ? t : [t[0], t[2], t[1]]));
      }
    }
  }
  return { position: Float64Array.from(position), normal: Float64Array.from(normal), index: Uint32Array.from(index) };
}
// A hexagon's radius as a function of the angle: `flats` across, a flat's middle at `phase`.
function hexagon(flats, phase) {
  const radius = (a) => flats / 2 / Math.cos(((a - phase) % (Math.PI / 3) + Math.PI / 2) % (Math.PI / 3) - Math.PI / 6);
  return Object.assign(radius, { phase });
}
function join(meshes) {
  const position = [], normal = [], index = [];
  for (const mesh of meshes) { const base = position.length / 3; for (const v of mesh.position) position.push(v); for (const v of mesh.normal) normal.push(v); for (const i of mesh.index) index.push(base + i); }
  return { position: Float64Array.from(position), normal: Float64Array.from(normal), index: Uint32Array.from(index) };
}

function bearing({ centre, lip }) {
  const b = BEARING_MM, axes = frame(lip, [1, 0, 0]), open = -b.halfWidth, shut = b.halfWidth - b.lipRelief, make = (loop) => solid(loop, b.segments, axes, centre);
  const od = b.outerRadius - b.outerRelief, bore = b.boreRadius + b.boreRelief, inner = b.innerRingOuter, outer = b.outerRingInner, c = b.chamfer, e = b.edge;
  const shield = (z0, z1) => make([[inner + b.shieldGap, z0], [outer + b.shieldOverlap, z0], [outer + b.shieldOverlap, z1], [inner + b.shieldGap, z1]]);
  return {
    outer_ring: make([[outer, open + e], [outer + e, open], [od - c, open], [od, open + c], [od, shut - c], [od - c, shut], [outer + e, shut], [outer, shut - e]]),
    shields: join([shield(-b.shieldFace, -b.shieldBack), shield(b.shieldBack, b.shieldFace)]),
    inner_ring: make([[bore, open + c], [bore + c, open], [inner - e, open], [inner, open + e], [inner, shut - e], [inner - e, shut], [bore + c, shut], [bore, shut - c]]),
  };
}

function crossScrew({ centre, axis }) {
  const s = SCREW_MM, axes = frame(axis, SCREW_ROLL), make = (loop) => solid(loop, s.segments, axes, centre);
  // hexagon phases as the tour draws them: the socket's corners on local X, the nut's flats square to it
  const socket = hexagon(s.socketFlats, Math.PI / 6), nut = hexagon(s.nutFlats, 0), slope = Math.tan(Math.PI / 6), round = s.nutFlats / 2 - 0.05;
  return {
    screw: make([[0, s.socketFloor], [socket, s.socketFloor], [socket, s.headTop], [s.headRadius - s.headEdge, s.headTop], [s.headRadius, s.headTop + s.headEdge], [s.headRadius, s.headSeat],
      [s.shankRadius, s.headSeat], [s.shankRadius, s.end - s.endChamfer], [s.shankRadius - s.endChamfer, s.end], [0, s.end]]),
    // the hexagon's corners are cut by 30 degree cones top and bottom; the collar holds the nylon ring
    nut: make([[s.nutBore, s.nutSeat], [round, s.nutSeat], [nut, (a) => s.nutSeat + (nut(a) - round) * slope], [nut, (a) => s.nutTop - (nut(a) - round) * slope], [round, s.nutTop],
      [s.collarRadius, s.collarTop - s.collarEdge], [s.collarRadius - s.collarEdge, s.collarTop], [s.collarMouth, s.collarTop], [s.collarMouth, s.collarFloor], [s.nutBore, s.collarFloor]]),
    insert: make([[s.nutBore, s.insertBottom], [s.insertOuter, s.insertBottom], [s.insertOuter, s.insertTop], [s.nutBore, s.insertTop]]),
  };
}

// ---- material slots, added after the published four ----
// sRGB colours (an agents' choice by eye on the site's own lights; no photograph shows these parts closely). `like` the published slot
// "Satin machined steel" in every other property. The lock nuts share the screws' dark finish: a light nut disappears against the white
// page, and the end of the screw then looks like a loose speck beside the shaft.
export const SLOTS = Object.freeze([
  Object.freeze({ name: 'Ground bearing steel', srgb: '#d9dee4', metalness: 0.88, roughness: 0.24 }),
  Object.freeze({ name: 'Bearing shield steel', srgb: '#7e858c', metalness: 0.85, roughness: 0.38 }),
  Object.freeze({ name: 'Black oxide steel', srgb: '#34383c', metalness: 0.3, roughness: 0.45 }),
  Object.freeze({ name: 'White nylon', srgb: '#e0dcd2', metalness: 0, roughness: 0.45 }),
]);
const [GROUND, SHIELD, OXIDE, NYLON] = SLOTS.map((slot) => slot.name);

// Every added node, in package order: { name, group, slot, position, normal, index }.
export function assemblyParts() {
  const parts = [];
  for (const spec of BEARINGS) {
    const mesh = bearing(spec);
    parts.push({ name: `${spec.id}_outer_ring`, group: 'fixed_frame', slot: GROUND, ...mesh.outer_ring });
    parts.push({ name: `${spec.id}_shields`, group: 'fixed_frame', slot: SHIELD, ...mesh.shields });
    parts.push({ name: `${spec.id}_inner_ring`, group: spec.turnsWith, slot: GROUND, ...mesh.inner_ring });
  }
  const screws = CROSS_SCREWS.map((spec) => ({ spec, mesh: crossScrew(spec) })), group = 'lower_shaft_and_yoke';
  for (const { spec, mesh } of screws) parts.push({ name: `cross_screw_${spec.id}`, group, slot: OXIDE, ...mesh.screw });
  for (const { spec, mesh } of screws) {
    parts.push({ name: `lock_nut_${spec.id}`, group, slot: OXIDE, ...mesh.nut });
    parts.push({ name: `lock_nut_${spec.id}_insert`, group, slot: NYLON, ...mesh.insert });
  }
  return parts;
}
