// The vine everting robot's model tour (v2, 2026-12-05): its two detail pages tell the project in nine
// shots, on the shared engine (project-model-tour-20261205.js) and renderer
// (project-model-tour-render-20261205.js).
//
// v2 models the experiment's three vine bodies (circular, three-chamber partitioned, stick-reinforced)
// from their recorded data, generated here as plain arrays (no three.js: the room tests and the
// clearance gate run this file in Node), and poses the model with a rig of rigid moves: the robot's
// exploded view, its reinforcement taken off and put back, and converter swaps between the three
// bodies. The published 8 MB eversion motion of the circular film is no longer fetched for the tour
// (TOUR.sourceMotion false): the bodies evert by this file's geometry, a pure function of the tour time.
//
// Evidence and what is schematic: tools/model-tour/README.md ("The vine robot tour, v2") and
// releases/model-tours-all-20261204/vine-v2/candidate-record.json. In short:
//   measured or recorded: unloaded reference heights 105 / 80 / 82 mm (the trial log, on the page);
//     two internal walls form three chambers; bamboo rods on the stick-reinforced body (5.79-6.33 mm
//     rods, the material test page); bodies up to 571 mm circumference (the design goal); the
//     three-partition converter's collar, 6.25 x 3.5 in outside and 5.75 x 3 in inside, R0.39 in
//     corners, 1.5 in long, on the 10 x 5 in flange opening of the circular converter (the owner's
//     Converter_3partition / Converter_circular CAD, read from the part files' own feature table);
//   schematic (proportions chosen, not recorded): the three lobes' spacing (equal pressure and equal
//     wall tension: centres one radius apart, which gives the collar's 160 mm length), the stick body's
//     height (its perimeter at the 571 mm limit, close to the photograph), rod spacing and length, the
//     stick body's converter (no CAD of it was found), every body's everted display length and tip.
//
// Text on stage is verbatim (or capitalised / end-punctuated) from the page's own data; each string
// names its source field (tools/room-tests/model-tour-vineRobot.test.mjs checks every one). The FEA
// beat's field, legend and drafting come from the saved study's asset and its header (FEA below).
// Agent decisions are listed in the candidate record; none is the owner's.
import { smootherstep, clamp01 } from './project-model-tour-20261221.js';

// ---- Units: the package's source units per millimetre ----
// 0.00661: the reinforcement's finite-element surface fitted to the package's plates and brackets (scaled
// ICP, vine-v2/fea: 0.006610); the plates' recorded sizes give 0.00660 to 0.00663 (back 152 x 292 mm is
// 1.0072 x 1.931 units, bottom 206 x 249 mm is 1.3598 x 1.6452). The circular converter's flange (10.94 x
// 5.94 in in its CAD) is 1.8468 x 1.0072 units, within 0.6 %.
export const MM = 0.00661;
const IN = 25.4 * MM;

// ---- Parts, by the source package's node names (its groups are the render pipeline's and do not follow
// the hardware). Identified against the page's CAD figures and the owner's exploded CAD view. ----
const range = (prefix, from, to) => Array.from({ length: to - from + 1 }, (unused, i) => `${prefix}${from + i}`);
export const VINE = 'Functional vine — growing outer wall, rolling tip, inner retu';
export const PARTS = Object.freeze({
  // The translucent polypropylene pail.
  vessel: ['mat_glass_part_0'],
  // The published model's vine stub, clamped in the circular converter (frame 0, the cover).
  stub: [VINE],
  // The circular converter (its funnel plate) and the r52 mm output coupler on its collar.
  converter: ['mat_printed_part_30'],
  coupler: ['mat_aero_part_5'],
  outletGasket: ['mat_rubber_part_4'],
  // The fixed outlet clamp inside the cut wall (yellow).
  fixedOutlet: ['mat_brass_part_0'],
  // The flange-gripping lid mount (welded to the pail flange: it stays with the pail).
  lidMount: ['mat_aero_part_4'],
  // The lid and its seal, and the drive on it.
  lid: ['mat_printed_part_36', 'mat_rubber_part_2'],
  drive: ['mat_dark_part_0', 'mat_rubber_part_3', 'mat_rubber_part_1'],
  // Under the lid at the pail's rim: the top plate, the motor coupling and bearing, the holder fixers.
  rim: ['mat_aero_part_8', 'mat_steel_part_0', 'mat_steel_part_2', 'mat_printed_part_31', 'mat_printed_part_32'],
  // The internal spool with its mount, bearings and the outlet's divider shaft.
  spool: ['mat_printed_part_35'],
  inner: ['mat_aero_part_2', 'mat_aero_part_7', 'mat_steel_part_1', 'mat_steel_part_3', 'mat_steel_part_4', 'mat_rubber_part_0'],
  // The reinforcement: four plates (two sides, back, bottom), three C-shaped brackets, the printed
  // connectors, and the printed feet under the bottom plate.
  plates: ['mat_aero_part_3', 'mat_aero_part_6', 'mat_aero_part_0', 'mat_aero_part_1'],
  brackets: ['mat_printed_part_18', 'mat_printed_part_19', 'mat_printed_part_20'],
  connectors: [...range('mat_printed_part_', 0, 17), ...range('mat_printed_part_', 21, 29)],
  feet: ['mat_printed_part_33', 'mat_printed_part_34', 'mat_printed_part_37'],
});
export const REINFORCEMENT = Object.freeze([...PARTS.plates, ...PARTS.brackets, ...PARTS.connectors]);
const CAGE = [...REINFORCEMENT, ...PARTS.feet];
const LID_STACK = [...PARTS.lidMount, ...PARTS.lid, ...PARTS.drive];

// ---- The outlet axis (source coordinates): the coupler's centre line, pointing out of the pail ----
export const OUTLET = Object.freeze({ y: 0, z: 1.3199, axis: [-1, 0, 0],
  // The circular converter's coupler mouth (where the published film leaves it) and its film radius.
  couplerMouth: -1.2553, stubRadius: 0.29537,
  // A new converter's flange seats on the outlet gasket's outer face (the gasket is mat_rubber_part_4,
  // x -0.8066 to -0.7294): its inner face just clear of it.
  seat: -0.8072 });

// ---- The three bodies (all single-side TPU-coated fabric, heat-sealed seams) ----
// height: the trial log's unloaded reference height (the page: projectData.vineRobot.details[4]).
// The model stands upright (as in the page's photographs), so a body that lay flat in the experiment
// stands on its edge here: its recorded height is the section's width across (source y).
export const BODIES = Object.freeze({
  circular: Object.freeze({ key: 'circular', heightMm: 105, section: 'circle', radiusMm: 52.5,
    perimeterMm: Math.PI * 105, mouth: OUTLET.couplerMouth, startRadius: OUTLET.stubRadius, tipMm: 52.5, schematic: ['display length', 'tip'] }),
  partitioned: Object.freeze({ key: 'partitioned', heightMm: 80, section: 'lobes', lobeRadiusMm: 40, lobeSpacingMm: 40,
    // Three equal lobes (one pressure, one wall tension): centres one radius apart, seams at 120 degrees.
    widthMm: 160, perimeterMm: (10 / 3) * Math.PI * 40, partitionMm: 2 * Math.sqrt(40 ** 2 - 20 ** 2), tipMm: 40,
    schematic: ['lobe spacing (equal-tension geometry)', 'display length', 'tip'] }),
  stick: Object.freeze({ key: 'stick', heightMm: 82, section: 'stadium', thicknessMm: 82, lengthMm: (571 - Math.PI * 82) / 2 + 82,
    perimeterMm: 571, rodDiameterMm: 6, rodSpacingMm: 25, rodFirstMm: 12.5, tipMm: 41,
    schematic: ['height across (perimeter at the 571 mm limit)', 'rod spacing, length and placement on both faces', 'converter', 'display length', 'tip'] }),
});
// The everted length shown (display only: the specimens' lengths are not recorded).
export const DISPLAY_LENGTH = 2.4;
const N = 144; // points round every section (2.5 degrees)
const TAU = 2 * Math.PI;

// ---- Sections: signed distance functions in the outlet plane (u along source y, v along source z) ----
const sdCircle = (r) => (u, v) => Math.hypot(u, v) - r;
const sdRoundRect = (hu, hv, rc) => (u, v) => {
  const qu = Math.abs(u) - hu + rc, qv = Math.abs(v) - hv + rc;
  return Math.hypot(Math.max(qu, 0), Math.max(qv, 0)) + Math.min(Math.max(qu, qv), 0) - rc;
};
const sdStadium = (a, r) => (u, v) => Math.hypot(u, Math.max(Math.abs(v) - a, 0)) - r;
const sdLobes = (r, d) => (u, v) => Math.min(Math.hypot(u, v) - r, Math.hypot(u, v - d) - r, Math.hypot(u, v + d) - r);
// The section's distance from the outlet axis at each of N angles (it is star-shaped about the axis).
function radial(sd) {
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const a = TAU * i / N, cu = Math.cos(a), cv = Math.sin(a);
    let lo = 0, hi = 4;
    for (let k = 0; k < 56; k++) { const m = (lo + hi) / 2; if (sd(cu * m, cv * m) < 0) lo = m; else hi = m; }
    out[i] = (lo + hi) / 2;
  }
  return out;
}
const mm = (value) => value * MM;
export const SECTIONS = Object.freeze({
  circular: radial(sdCircle(mm(52.5))),
  circularStart: radial(sdCircle(OUTLET.stubRadius)),
  partitioned: radial(sdLobes(mm(40), mm(40))),
  // The three-partition collar's inside (5.75 x 3 in, its R0.39 in corner less the 0.25 in wall).
  partitionedStart: radial(sdRoundRect(1.5 * IN, 2.875 * IN, 0.14 * IN)),
  stick: radial(sdStadium(mm(BODIES.stick.lengthMm / 2 - 41), mm(41))),
});
// The partitioned body's seams: where its lobes meet (30, 150, 210 and 330 degrees; N = 144 puts a point on each).
export const SEAM_COLUMNS = Object.freeze([12, 60, 84, 132]);

// ---- A body's surface at an everted length: rings of N points from its mouth, a short transition from
// the converter's opening to its own section, a rounded tip, and an apex. Vertex count is fixed. ----
const RINGS = 60;
function ringStations(length, tip) {
  // Fixed ring count: 6 over the mouth transition, the rest along the body, 16 over the tip.
  const T = Math.min(tip, length), transition = Math.min(0.1, Math.max(0, length - T) * 0.5);
  const body = Math.max(0, length - T - transition), stations = [];
  // fix2: the mouth's section eases in with the transition's length (it used to switch from the body's
  // section to the collar's in one step when the transition began); at full length as before.
  const settle = smootherstep(transition / 0.1);
  for (let j = 0; j < 6; j++) stations.push({ x: transition * j / 6, mix: 1 - (1 - smootherstep(j / 6)) * settle, scale: 1 });
  const middle = RINGS - 6 - 16;
  for (let j = 0; j < middle; j++) stations.push({ x: transition + body * j / middle, mix: 1, scale: 1 });
  for (let j = 0; j < 16; j++) {
    const f = j / 16, x = length - T + T * f;
    stations.push({ x, mix: transition > 0 || length >= T ? 1 : smootherstep(x / 0.1), scale: Math.sqrt(Math.max(0, 1 - f * f)) });
  }
  return stations;
}
function sectionAt(key) {
  // The stick-reinforced body leaves its collar at its own section.
  return { a: SECTIONS[key === 'stick' ? key : `${key}Start`], b: SECTIONS[key] };
}
// Index buffer of a body (rings joined round, the last ring fanned to the apex).
export function bodyIndex() {
  const index = new Uint32Array((RINGS - 1) * N * 6 + N * 3);
  let k = 0;
  for (let j = 0; j < RINGS - 1; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + (i + 1) % N, c = (j + 1) * N + i, d = (j + 1) * N + (i + 1) % N;
    index[k++] = a; index[k++] = c; index[k++] = b; index[k++] = b; index[k++] = c; index[k++] = d;
  }
  const apex = RINGS * N;
  for (let i = 0; i < N; i++) { index[k++] = (RINGS - 1) * N + i; index[k++] = apex; index[k++] = (RINGS - 1) * N + (i + 1) % N; }
  return index;
}
export const BODY_VERTICES = RINGS * N + 1;
// How a body comes out (fix2 VV-5, 2026-12-05; before, each body appeared and left as a full dark
// section in one frame). The partitioned and stick-reinforced bodies leave their collar's mouth as a
// small dome on the collar's axis: until the everted length reaches the body's own tip (BUBBLE), the
// body is its tip-length shape scaled about the mouth's centre, so it grows from a point to fill the
// mouth, then everts as before. The circular body takes over from the published stub in the stub's own
// shape (STUB: its outer wall, its rolled end and the inner return into the coupler, measured on the
// stub's first pose), and unrolls into its dome as it opens (g 0 to 0.12). The grown shapes are unchanged.
const BUBBLE = Object.freeze({ circular: false, partitioned: true, stick: true });
// The published stub, measured on its first pose (fix2/d/tools/stubgeo.mjs): it leaves the coupler's mouth
// 0.165 units long, its outer wall at the stub's radius; its end rolls over 0.08 units of that length
// into an inner return of radius 0.09, which runs back to the coupler's mouth (its bore shows the outlet).
const STUB = Object.freeze({ length: 0.165, roll: 0.08, inner: 0.09, rollRings: 11, returnTo: -0.05, apex: -0.15 });
// The stub's shape on the circular body's rings: [x from the mouth, radius] per ring, and the apex (inside the coupler).
const STUB_RINGS = (() => {
  const wall = STUB.length - STUB.roll, R = OUTLET.stubRadius, rc = (R + STUB.inner) / 2, rho = (R - STUB.inner) / 2, rings = [];
  for (let j = 0; j < RINGS - 16; j++) rings.push([wall * j / (RINGS - 17), R]);
  for (let k = 0; k < STUB.rollRings; k++) { const angle = Math.PI * k / (STUB.rollRings - 1); rings.push([wall + STUB.roll * Math.sin(angle), rc + rho * Math.cos(angle)]); }
  for (let k = 1; rings.length < RINGS; k++) rings.push([wall + (STUB.returnTo - wall) * k / (16 - STUB.rollRings), STUB.inner]);
  return Object.freeze({ rings: Object.freeze(rings), apex: STUB.apex });
})();
// Positions (source coordinates) of a body everted by growth g (0 to 1). For the circular body the film
// also opens from the published stub's radius to the body's own as it starts (g 0 to 0.12), and its
// length starts at the stub's (the stub is shown at g 0, the body after).
export function bodyPositions(key, g, out = new Float32Array(BODY_VERTICES * 3), offset = [0, 0, 0]) {
  const spec = BODIES[key], { a, b } = sectionAt(key);
  const mouth = key === 'circular' ? spec.mouth : CONVERTER.collarTip;
  const start = key === 'circular' ? STUB.length : 0;
  const length = g > 0 ? start + (DISPLAY_LENGTH - start) * clamp01(g) : 0;
  const open = key === 'circular' ? smootherstep(g / 0.12) : 1;
  const tip = mm(spec.tipMm);
  // A bubble: shorter than its tip, the body is its tip-length shape scaled about the mouth's centre.
  const scale = BUBBLE[key] && length < tip ? length / tip : 1;
  const drawn = BUBBLE[key] ? Math.max(length, length > 0 ? tip : 0) : length;
  const stations = ringStations(drawn, tip);
  // The circular body starts as the stub (rolled end, inner return) and unrolls as it opens; a circle's radius
  // is the same all round, so ring by ring its axial place and radius are eased from the stub's to its own.
  const rolled = key === 'circular' && g > 0 && open < 1 ? 1 - open : 0;
  let k = 0;
  stations.forEach((station, j) => {
    const w = station.mix * open;
    const [sx, sr] = rolled ? STUB_RINGS.rings[j] : [0, 0];
    const x = rolled ? station.x + (sx - station.x) * rolled : station.x;
    for (let i = 0; i < N; i++) {
      let r = (a[i] + (b[i] - a[i]) * w) * station.scale * scale;
      if (rolled) r += (sr - r) * rolled;
      const angle = TAU * i / N;
      out[k++] = mouth - x * scale + offset[0];
      out[k++] = OUTLET.y + Math.cos(angle) * r + offset[1];
      out[k++] = OUTLET.z + Math.sin(angle) * r + offset[2];
    }
  });
  const apex = rolled ? drawn + (STUB_RINGS.apex - drawn) * rolled : drawn;
  out[k++] = mouth - apex * scale + offset[0]; out[k++] = OUTLET.y + offset[1]; out[k++] = OUTLET.z + offset[2];
  return out;
}
// Vertex colours (linear RGB): the fabric, and the partitioned body's heat-sealed seams (white lines in the
// photograph) along the body, stopping where its rounded tip begins (fix2: they used to meet at the apex,
// an X on the tip).
const FABRIC = [0.0122, 0.0144, 0.0194], SEAM = [0.72, 0.74, 0.76];
export function bodyColors(key) {
  const colors = new Float32Array(BODY_VERTICES * 3);
  for (let v = 0; v < BODY_VERTICES; v++) {
    const seam = key === 'partitioned' && v < (RINGS - 16) * N && SEAM_COLUMNS.includes(v % N);
    colors.set(seam ? SEAM : FABRIC, v * 3);
  }
  return colors;
}

// ---- The stick-reinforced body's bamboo rods: one rod across each flat face every 25 mm (schematic
// spacing), each as long as the flat face (157 mm) and 6 mm across; a rod near the tip shrinks with the
// tip's section, so rods come out over the rolling tip. Fixed count, both faces. ----
const ROD_SIDES = 8;
export const ROD_COUNT = Math.floor((DISPLAY_LENGTH - mm(BODIES.stick.rodFirstMm)) / mm(BODIES.stick.rodSpacingMm)) + 1;
export const ROD_VERTICES = ROD_COUNT * 2 * ROD_SIDES * 2;
export function rodIndex() {
  const index = new Uint32Array(ROD_COUNT * 2 * ROD_SIDES * 6);
  let k = 0;
  for (let rod = 0; rod < ROD_COUNT * 2; rod++) for (let s = 0; s < ROD_SIDES; s++) {
    const base = rod * ROD_SIDES * 2, a = base + s, b = base + (s + 1) % ROD_SIDES, c = a + ROD_SIDES, d = b + ROD_SIDES;
    index[k++] = a; index[k++] = b; index[k++] = c; index[k++] = b; index[k++] = d; index[k++] = c;
  }
  return index;
}
function tipScale(x, length, tip) {
  const T = Math.min(tip, length);
  if (x <= length - T) return 1;
  const f = (x - (length - T)) / T;
  return Math.sqrt(Math.max(0, 1 - f * f));
}
export function rodPositions(g, out = new Float32Array(ROD_VERTICES * 3), offset = [0, 0, 0]) {
  const spec = BODIES.stick, grown = g > 0 ? DISPLAY_LENGTH * clamp01(g) : 0, tip = mm(spec.tipMm);
  // fix2 VV-5: while the body is a bubble (shorter than its tip) the rods scale with it about the mouth's centre.
  const bubble = grown > 0 && grown < tip ? grown / tip : 1, length = grown > 0 ? Math.max(grown, tip) : 0;
  const half = mm(spec.lengthMm / 2 - spec.thicknessMm / 2), face = mm(spec.thicknessMm / 2), radius = mm(spec.rodDiameterMm / 2);
  const mouth = CONVERTER.collarTip;
  let k = 0;
  for (let rod = 0; rod < ROD_COUNT; rod++) {
    const along = mm(spec.rodFirstMm + rod * spec.rodSpacingMm);
    // A rod shows where the body is full (it fades out ahead of the rolling tip, so none stands past the tip's curve).
    const scale = along < length ? tipScale(along, length, tip) * smootherstep((length - 0.6 * Math.min(tip, length) - along) / (0.3 * tip)) : 0;
    for (const side of [-1, 1]) for (const end of [-1, 1]) for (let s = 0; s < ROD_SIDES; s++) {
      const angle = TAU * s / ROD_SIDES;
      out[k++] = mouth - (along - Math.cos(angle) * radius * scale) * bubble + offset[0];
      out[k++] = OUTLET.y + (side * (face + radius) * scale + Math.sin(angle) * radius * scale) * bubble + offset[1];
      out[k++] = OUTLET.z + end * half * scale * bubble + offset[2];
    }
  }
  return out;
}

// ---- The converters for the partitioned and stick-reinforced bodies (static, source coordinates) ----
// Laid out as the circular converter is (its CAD: a 0.2 in flange round a 10 x 5 in opening, a funnel,
// then a 1.5 in collar; the package's mat_printed_part_30, 0.4788 units deep), seated on the gasket's
// outer face. Partitioned: the owner's Converter_3partition collar (6.25 x 3.5 in outside, 5.75 x 3 in
// inside, R0.39 in). Stick-reinforced: no CAD found; a collar round its section, the same 0.25 in wall.
// Depth: the package's circular converter, flange face to collar tip (mat_printed_part_30, 0.4788 units).
const DEPTH = 0.4788;
export const CONVERTER = Object.freeze({
  flange: 0.2 * IN, funnel: DEPTH - 0.2 * IN - 1.5 * IN, collar: 1.5 * IN, depth: DEPTH,
  get collarTip() { return OUTLET.seat - DEPTH; },
});
const OUTLINES = {
  flangeOuter: radial(sdRoundRect(5.94 / 2 * IN, 10.94 / 2 * IN, 0.5 * IN)),
  flangeInner: radial(sdRoundRect(5 / 2 * IN, 10 / 2 * IN, 0.25 * IN)),
  funnelInner: radial(sdRoundRect(5 / 2 * IN - 0.2 * IN, 10 / 2 * IN - 0.2 * IN, 0.2 * IN)),
  partitionedOuter: radial(sdRoundRect(1.75 * IN, 3.125 * IN, 0.39 * IN)),
  partitionedInner: SECTIONS.partitionedStart,
  stickOuter: radial(sdStadium(mm(BODIES.stick.lengthMm / 2 - 41), mm(41) + 0.25 * IN)),
  stickInner: SECTIONS.stick,
};
// Triangles joining two outlines (each at its own x), as a strip round the axis.
function strip(positions, indices, outlineA, xA, outlineB, xB, flip = false) {
  const base = positions.length / 3;
  for (const [outline, x] of [[outlineA, xA], [outlineB, xB]]) for (let i = 0; i < N; i++) {
    const angle = TAU * i / N;
    positions.push(x, OUTLET.y + Math.cos(angle) * outline[i], OUTLET.z + Math.sin(angle) * outline[i]);
  }
  for (let i = 0; i < N; i++) {
    const a = base + i, b = base + (i + 1) % N, c = base + N + i, d = base + N + (i + 1) % N;
    if (flip) indices.push(a, b, c, b, d, c); else indices.push(a, c, b, b, c, d);
  }
}
export function converterGeometry(key) {
  const positions = [], indices = [];
  const x0 = OUTLET.seat, x1 = x0 - CONVERTER.flange, x2 = x1 - CONVERTER.funnel, x3 = x2 - CONVERTER.collar;
  const outer = OUTLINES[`${key}Outer`], inner = OUTLINES[`${key}Inner`];
  // The flange: back face, rim, front face; its opening's edge is the funnel's start.
  strip(positions, indices, OUTLINES.flangeInner, x0, OUTLINES.flangeOuter, x0, true);
  strip(positions, indices, OUTLINES.flangeOuter, x0, OUTLINES.flangeOuter, x1);
  strip(positions, indices, OUTLINES.flangeOuter, x1, OUTLINES.flangeInner, x1, true);
  // The funnel, outside and inside (0.2 in wall), to the collar.
  strip(positions, indices, OUTLINES.flangeInner, x1, outer, x2);
  strip(positions, indices, OUTLINES.funnelInner, x0, inner, x2, true);
  strip(positions, indices, OUTLINES.flangeInner, x0, OUTLINES.funnelInner, x0);
  // The collar, outside and inside, and its end face.
  strip(positions, indices, outer, x2, outer, x3);
  strip(positions, indices, inner, x2, inner, x3, true);
  strip(positions, indices, outer, x3, inner, x3);
  return { position: Float32Array.from(positions), index: Uint32Array.from(indices) };
}

// ---- The rig: rigid moves of named parts from the tour's channels ----
// explode 0 to 1: the owner's exploded view (their CAD, 2026-07-21: the lid, its seal and the motor up;
//   the converter, its gasket and the coupler out along the outlet axis); the reinforcement and the
//   spool stay on the pail (the spool shows through the open top).
// cage 0 to 1: the reinforcement (plates, brackets, connectors, feet) drops straight down off the pail,
//   out of the frame, for the first, unreinforced vessel; hidden while fully away (it rises back the same way).
// swap 0 to 3: the seated converter and its body: 0 circular, 1 partitioned, 2 stick-reinforced, 3 the
//   circular again (the same pose as 0). Between two, the seated assembly pulls out along the axis and
//   drops out of the frame, then the next rises below the axis and pushes in.
// grow 0 to 1: the seated body's eversion (only while seated; the tour never grows a body mid-swap).
export const ASSEMBLIES = Object.freeze({
  circular: Object.freeze([...PARTS.converter, ...PARTS.coupler, ...PARTS.stub, 'tour-vine-circular']),
  partitioned: Object.freeze(['tour-converter-partitioned', 'tour-vine-partitioned']),
  stick: Object.freeze(['tour-converter-stick', 'tour-vine-stick', 'tour-vine-stick-rods']),
});
const ORDER = ['circular', 'partitioned', 'stick'];
export const MOVES = Object.freeze({
  lid: 0.62, seal: 0.36, drive: 1.06,
  converter: 0.42, coupler: 0.78, gasket: 0.14,
  // fix2 VV-4: 4.2 (was 3.6). Measured in Chrome on the taller stage (both pages, 320 to 1440 px), the
  // reinforcement's top edge leaves the stage's bottom edge at a drop of 3.53-3.61 units under the
  // Iteration camera and 3.65-3.78 under the Analysis camera (3.78: 320 px with the analysis beat's legend band);
  // it is hidden or shown at 0.999 of the drop.
  cageAway: 4.2,
  // (navigator-20261215: the swap's drop 4.8, was 4.2. The navigator gives the phone stage back 44 px (390: 462 to
  // 506), and at 4.2 a converter swapped out in the Validation beat was still 15.5-15.9 px inside the 390 stage's
  // bottom edge just before it is hidden (it was 8.5-8.9 px below it on the 462 px stage).)
  pull: 0.5, drop: 4.8,
});
const ASSEMBLY_OF = new Map(Object.entries(ASSEMBLIES).flatMap(([key, names]) => names.map((name) => [name, key])));
const IN_CAGE = new Set(CAGE), IN_LID = new Set(PARTS.lid), IN_DRIVE = new Set(PARTS.drive);
// The swap path of an assembly, u 0 (seated) to 1 (gone): out along the axis, then down.
function swapPath(u) {
  const pull = smootherstep(u / 0.35) * MOVES.pull, drop = smootherstep((u - 0.35) / 0.65) * MOVES.drop;
  return [-pull, 0, -drop];
}
// Each assembly's path parameter at a swap value s (0 to 3).
export function assemblyState(s) {
  const k = Math.min(2, Math.max(0, Math.floor(s))), f = s - k;
  const out = ORDER[k], next = ORDER[(k + 1) % 3];
  const state = { circular: 1, partitioned: 1, stick: 1 };
  if (s >= 3) { state.circular = 0; return state; }
  if (f <= 0) { state[out] = 0; return state; }
  state[out] = clamp01(f / 0.5);
  state[next] = Math.min(state[next], 1 - clamp01((f - 0.5) / 0.5));
  return state;
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const VINE_RIG = Object.freeze({
  // The channels the renderer reads for this rig (besides the primary one, which this tour does not use).
  channels: Object.freeze(['explode', 'cage', 'swap', 'grow']),
  prepare(manifest) {
    if (manifest.project !== 'vineRobot') throw new Error('Vine tour: not the vine robot model.');
    const names = new Set(manifest.nodes.map((node) => node.name));
    for (const name of Object.values(PARTS).flat()) if (!names.has(name)) throw new Error(`Vine tour: part ${name} missing.`);
    return { groups: {} };
  },
  pose(state, { channels = {} } = {}) {
    const explode = clamp01(channels.explode || 0), cage = clamp01(channels.cage || 0);
    const swap = Math.max(0, Math.min(3, channels.swap || 0)), grow = clamp01(channels.grow || 0);
    const paths = assemblyState(swap), seated = ORDER[Math.round(swap) % 3];
    const offsets = {}, visible = {}, growth = {};
    for (const key of ORDER) {
      const u = paths[key];
      offsets[key] = swapPath(u);
      visible[key] = u < 0.999;
      growth[key] = u === 0 && key === seated ? grow : 0;
    }
    return { explode, cage, swap, grow, paths, offsets, visible, growth, wheel: 0,
      key: `${explode},${cage},${swap},${grow}` };
  },
  // Where a part goes: its group's offset; visibility for the swapped assemblies, the hidden cage and
  // the stub (shown only while the circular body is at rest).
  offsetOf(pose, name) {
    const e = pose.explode;
    const assembly = ASSEMBLY_OF.get(name);
    if (assembly) {
      let offset = pose.offsets[assembly];
      if (e > 0) {
        const out = name === 'mat_aero_part_5' || name === VINE || name.startsWith('tour-vine') ? MOVES.coupler : MOVES.converter;
        offset = add(offset, [-out * e, 0, 0]);
      }
      return offset;
    }
    if (IN_CAGE.has(name)) return [0, 0, -MOVES.cageAway * pose.cage];
    if (name === 'mat_rubber_part_4') return [-MOVES.gasket * e, 0, 0];
    if (name === 'mat_rubber_part_2') return [0, 0, MOVES.seal * e];
    if (IN_LID.has(name)) return [0, 0, MOVES.lid * e];
    if (IN_DRIVE.has(name)) return [0, 0, MOVES.drive * e];
    return [0, 0, 0];
  },
  visibleOf(pose, name) {
    const assembly = ASSEMBLY_OF.get(name);
    if (assembly) {
      if (!pose.visible[assembly]) return false;
      if (name === VINE) return pose.growth.circular === 0;
      if (name.startsWith('tour-vine')) return pose.growth[assembly] > 0;
      return true;
    }
    if (IN_CAGE.has(name)) return pose.cage < 0.999;
    return true;
  },
  transform(state, pose, part) {
    const offset = this.offsetOf(pose, part.name);
    return { position: add(part.position, offset), quaternion: part.quaternion, visible: this.visibleOf(pose, part.name) };
  },
  // A part's source point as posed (leaders and labels ride with their part).
  carry(state, pose, group, point, name) { return add(point, this.offsetOf(pose, name || group)); },
  // The tour's own parts (the renderer builds the meshes): two converters, three bodies and the rods.
  procedural: Object.freeze([
    Object.freeze({ name: 'tour-converter-partitioned', material: Object.freeze({ like: 'mat_printed_part_30' }), build: () => converterGeometry('partitioned') }),
    Object.freeze({ name: 'tour-converter-stick', material: Object.freeze({ like: 'mat_printed_part_30' }), build: () => converterGeometry('stick') }),
    ...ORDER.map((key) => Object.freeze({ name: `tour-vine-${key}`, material: Object.freeze({ fabric: true }), vertices: BODY_VERTICES,
      index: bodyIndex, colors: () => bodyColors(key),
      positions: (pose, out) => bodyPositions(key, pose.growth[key], out), changed: (pose) => `${pose.growth[key]}` })),
    Object.freeze({ name: 'tour-vine-stick-rods', material: Object.freeze({ bamboo: true }), vertices: ROD_VERTICES,
      index: rodIndex, positions: (pose, out) => rodPositions(pose.growth.stick, out), changed: (pose) => `${pose.growth.stick}` }),
  ]),
});

// ---- The FEA beat. The owner's saved reinforcement study (Static 1: the plates with their viewing cutouts,
// as built), its results as found (releases/model-tours-all-20261204/vine-v2/fea/record.json): the field,
// registered to the package's plates, brackets, connectors and joints, ships byte for byte in
// assets/model-tour/vineRobot-fea-20261205/ with its provenance, and is drawn on those parts (steering's
// method: swept up from the fixed edges, its own legend, the loads and the fixture). Its legend is the
// field's own: 0 to 1.475 mm, 0 to 119.5 MPa. The owner chose this study's numbers for the page (2026-12-04);
// the page's earlier 6.524 mm / 0.2339 GPa (a solid-plate run that was not saved) are never shown with it. ----
export const FEA = Object.freeze({
  provenanceUrl: 'assets/model-tour/vineRobot-fea-20261205/provenance.json',
  field: Object.freeze({ url: 'assets/model-tour/vineRobot-fea-20261205/reinforcement-field.bin.gz', part: 'mat_aero_part_3', fields: ['displacement', 'vonMises'],
    // The sweep runs up from the study's fixed edges (the bottom plate's long edges, z 0.2447) to the plates' tops.
    axial: Object.freeze({ from: [0.12, 0, 0.2447], to: [0.12, 0, 2.2016], axis: [0, 0, 1] }),
    // fix2/c: the FE surface is drawn 0.6 mm nearer the camera in depth than it sits (source units, 0.00661 per
    // mm; the registration is sub-mm except where the plates and brackets were edited after the run, which
    // the parts' own field-coloured skins cover), so the parts' own facets never cut through it.
    lift: 0.6 * 0.00661 }),
  // The asset header's own legend maxima (fields[].legendMaxMm / legendMaxMPa) and SolidWorks' maxima.
  legend: Object.freeze({ displacementMax: 1.475, stressMax: 119.5 }),
  solidWorks: Object.freeze({ displacementMaxMm: 1.4754107, vonMisesNodalMaxMPa: 119.53051 }),
  strings: Object.freeze({ legend: 'Displacement (mm)', legendMin: '0', legendMax: '1.475', stressLegend: 'Von Mises stress (MPa)', stressLegendMax: '119.5', fixture: 'Fixed' }),
  // The load (500 lbf on each of four plates, acting outward on their inner faces: header.anchors.loadedPlates),
  // drawn as arrows standing off the plates' outer faces; the fixture (two long edges of the bottom plate,
  // header.anchors.fixedSegments), drawn beside the edges' middles. No leader: the field's own peaks are not
  // pointed at (the bottom plate's stress peak sits on the fixed edges, an effect of the restraint).
  loads: Object.freeze([
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_3', at: [0.12, -0.8007, z], dir: [0, -1, 0] })),
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_6', at: [0.12, 0.8006, z], dir: [0, 1, 0] })),
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_0', at: [1.0682, 0, z], dir: [1, 0, 0] })),
    ...[-0.3, 0.12, 0.54].map((x) => Object.freeze({ part: 'mat_aero_part_1', at: [x, 0, 0.2029], dir: [0, 0, -1] })),
  ]),
  fixtures: Object.freeze([
    Object.freeze({ part: 'mat_aero_part_1', at: [0.1229, -0.6799, 0.2447], normal: [0, -1, 0] }),
    Object.freeze({ part: 'mat_aero_part_1', at: [0.1229, 0.6798, 0.2447], normal: [0, 1, 0] }),
  ]),
});
// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => ({ text: value, source });
const allBut = (...names) => [{ group: 'all', except: names.flat() }];
const OUTLET_PARTS = [...PARTS.converter, ...PARTS.coupler, ...PARTS.outletGasket, ...PARTS.stub, 'tour-vine-circular'];
// Points that keep a grown body in frame (its own surface at full length), per body.
export const GROWN = Object.freeze(Object.fromEntries(ORDER.map((key) => {
  const p = bodyPositions(key, 1), points = [];
  for (let v = 0; v < BODY_VERTICES; v += 37) points.push([p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
  return [key, Object.freeze(points)];
})));
// The exploded view's part labels: each the page's own words for the part, its anchor on that part
// (source coordinates at rest; the label rides with the part). phone: shown on narrow stages too.
// fix2 (VV-1, VV-2): the spool's anchor is on its top face where it shows past the lifted lid seal (it was
// behind the seal at 1024-1440 px), and the plate's on the side plate's solid band above its viewing
// cutouts (it was in a cutout: at 320 and 390 px the dot picked a printed foot). Both found in Chrome: the
// renderer's pick at the anchor returns the part within 0.005 units, and 3 px either side too, at every
// width the label shows (both pages; fix2/d/tools/anchors.cjs).
export const PLATE_ANCHOR = Object.freeze([0.36, -0.8007, 2.14]);
const EXPLODED_LABELS = [
  { label: text('Lid assembly', 'projectData.vineRobot.gallery[4].caption'), part: 'mat_printed_part_36', point: [0.62, -0.899, 2.55], phone: true },
  { label: text('Internal spool', 'projectData.vineRobot.details[2].points[2]'), part: 'mat_printed_part_35', point: [-0.0203, -0.348, 2.3394], phone: false },
  { label: text('C-shaped A36 brackets', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'), part: 'mat_printed_part_19', point: [0.95, -0.955, 1.511], phone: true },
  { label: text('6061-T6 plates', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'), part: 'mat_aero_part_3', point: [...PLATE_ANCHOR], phone: true },
  { label: text('19 L polypropylene pail', 'caseStudyData.vineRobot.chapters[0].paragraphs[1]'), part: 'mat_glass_part_0', point: [-0.7184, -0.6464, 1.6414], phone: true, lean: 'right' }, // (over the pail, not across the converter to its left)
  // fix2: on the converter's funnel face (the old point was 0.055 units inside the part, behind the face the dot shows).
  { label: text('Cross-section converter', 'projectData.vineRobot.gallery[5].alt'), part: 'mat_printed_part_30', point: [-0.8494, -0.399, 2.0023], phone: false },
];

// The analysis beat: the reinforcement back on (rising from below), alone at full shade, the field swept up
// from its fixed edges with its displacement legend, then the von Mises stress wiped over it with its own;
// the load arrows and the fixture drafted. The words are the page's, with the saved study's numbers (the
// owner's choice); no material, yield margin or weakest region is claimed.
const fea = (value, key) => ({ text: value, source: `fea:${key}` });
const FEA_BEAT = Object.freeze({
  id: 'fea', eyebrow: 'Analysis',
  title: text('Reinforcement FEA', 'projectData.vineRobot.details[3].points[3]'),
  line: text('FEA at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment.', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'),
  // fix2/c: narrow stages keep the whole sentence, its qualifier included (it fits under the stage at 320 px).
  phoneLine: text('FEA at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment.', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'),
  leader: null,
  duration: 11.0, travel: [0, 1.5], fade: [0, 1.0], caption: [2.0, 10.5], hold: 8.2,
  // legendBand (fix2/c, VV-9): on narrow stages the model is framed below a band at the stage's top that holds the
  // legend and the load label (phoneBand), clear of the model.
  camera: { dir: [0.45, -0.75, 0.5], fit: [...REINFORCEMENT, ...PARTS.feet, ...LID_STACK], margin: 1.1, at: [8.2], legendBand: true },
  pose: [], channels: { cage: [[0, 1], [1.6, 1], [2.9, 0]] }, lines: allBut(REINFORCEMENT, PARTS.feet),
  field: { part: FEA.field.part, sweep: [3.0, 4.2], stress: [6.4, 7.4], out: [10.3, 10.8] },
  overlays: [
    { kind: 'loads', label: text('500 lbf per face', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'), points: FEA.loads, draw: [3.1, 3.9], out: [10.3, 10.8], phoneBand: true },
    { kind: 'support', label: fea(FEA.strings.fixture, 'fixture'), points: FEA.fixtures, draw: [3.2, 4.0], out: [10.3, 10.8] },
    { kind: 'legend', key: 'displacement', label: fea(FEA.strings.legend, 'legend'), ticks: [fea('0', 'legendMin'), fea(FEA.strings.legendMax, 'legendMax')], draw: [4.0, 4.6], out: [6.2, 6.5] },
    { kind: 'legend', key: 'stress', label: fea(FEA.strings.stressLegend, 'stressLegend'), ticks: [fea('0', 'legendMin'), fea(FEA.strings.stressLegendMax, 'stressLegendMax')], draw: [6.6, 7.1], out: [10.3, 10.8] },
  ],
});

const tourOf = (FEA_BEAT, field) => Object.freeze({
  key: 'vineRobot',
  id: 'vineRobot-20261205',
  subject: 'vine robot',
  title: 'Vine everting robot',
  // The tour poses everything itself: the published eversion motion (8 MB) is not fetched.
  sourceMotion: false,
  rig: VINE_RIG,
  // Where the model sits in its 3:2 cover (assets/editorial/white-20261011/vineRobot-wide-1800.webp,
  // pixels darker than 245; the same value as case-study.js TOUR_PROJECTS).
  footprint: Object.freeze({ x0: 0.333, x1: 0.667, y0: 0.194, y1: 0.806 }),
  parts: PARTS,
  field,
  beats: [
    {
      // The whole platform; the circular body everts from its coupler while the camera holds.
      id: 'result', eyebrow: 'Result',
      title: text('45 runs across three body types.', 'caseStudyData.vineRobot.summary[1][1]'),
      line: text('Built an eversion platform for three soft-vine body geometries and frequent specimen changes.', 'projectData.vineRobot.summary'),
      evidence: text('Completed experiment', 'caseStudyData.vineRobot.engineering.checks[3][3]'),
      leader: null,
      duration: 6.6, travel: [0.6, 2.5], caption: [1.8, 6.3], hold: 5.3,
      camera: { dir: 'source', fit: 'all', points: GROWN.circular, margin: 1.08 },
      pose: [], channels: { grow: [[2.7, 0], [4.9, 1]] }, lines: [],
    },
    {
      // Along the body: the coupler it everts from.
      id: 'goal', eyebrow: 'Goal',
      title: text('Evert interchangeable vine bodies', 'caseStudyData.vineRobot.engineering.goal'),
      line: text('Measure how cross-section, pressure, and contact load change their shape.', 'caseStudyData.vineRobot.engineering.goal'),
      leader: { name: 'mat_aero_part_5', point: [-1.13, -0.347, 1.32] },
      duration: 6.0, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 5.6], hold: 3.6,
      camera: { dir: [-0.35, -0.9, 0.25], fit: [...OUTLET_PARTS, 'mat_glass_part_0'], margin: 1.1 },
      pose: [], channels: { grow: [[0, 1]] },
      lines: allBut(PARTS.converter, PARTS.coupler, PARTS.outletGasket, 'tour-vine-circular'),
    },
    {
      // The pressure boundary: the pail, its reinforcement and the lid stack. After the words, the body
      // returns into the converter (never under pressure words).
      id: 'requirements', eyebrow: 'Requirements',
      title: text('34 kPa (5 psi) design pressure', 'caseStudyData.vineRobot.engineering.constraints[0]'),
      line: text('About 3.3× the 1.5 psi (10.3 kPa) maximum working pressure; bodies up to 571 mm circumference; more than 15 daily swaps targeted.', 'caseStudyData.vineRobot.engineering.constraints[0]'),
      phoneLine: text('About 3.3× the 1.5 psi (10.3 kPa) maximum working pressure.', 'caseStudyData.vineRobot.engineering.constraints[0]'),
      leader: { name: 'mat_glass_part_0', point: [0.9149, -0.7075, 2.0336] },
      duration: 7.95, travel: [0, 1.5], fade: [0, 1.0], caption: [1.0, 6.2], hold: 3.8,
      camera: { dir: [0.62, -0.62, 0.48], fit: 'all', points: GROWN.circular, margin: 1.06 },
      pose: [], channels: { grow: [[0, 1], [6.3, 1], [7.8, 0]] },
      lines: allBut(PARTS.vessel, REINFORCEMENT, LID_STACK),
    },
    {
      // How it is built: the owner's exploded view (lid stack up, converter out along the axis), each
      // part named; the reinforcement and the spool in place. Back together after the words.
      id: 'build', eyebrow: 'Build',
      title: text('Reinforced build', 'projectData.vineRobot.gallery[6].caption'),
      line: text('External structure carries the pressure load, and the polypropylene wall only seals.', 'caseStudyData.vineRobot.chapters[2].paragraphs[1]'),
      leader: null,
      duration: 11.0, travel: [0, 1.6], fade: [0, 1.0], caption: [1.2, 9.4], hold: 6.6,
      camera: { dir: [-0.62, -0.7, 0.42], fit: 'all', margin: 1.06, at: [6.6], labels: true },
      pose: [], channels: { explode: [[1.7, 0], [3.4, 1], [9.5, 1], [10.9, 0]] }, lines: [],
      overlays: [{ kind: 'parts', items: EXPLODED_LABELS, draw: [3.5, 4.3], out: [9.0, 9.4] }],
    },
    {
      // The first vessel: the reinforcement slides off, the pail on its own. (The lid and converter on
      // it are the reinforced build's; the first build's differed: the words name the first vessel.)
      id: 'test', eyebrow: 'Iteration',
      title: text('Pressure containment', 'caseStudyData.vineRobot.engineering.checks[0][0]'),
      line: text('First vessel held 1.2 psi with substantial deformation.', 'caseStudyData.vineRobot.engineering.checks[0][2]'),
      evidence: text('Tested, then simulated', 'caseStudyData.vineRobot.engineering.checks[0][3]'),
      leader: { name: 'mat_glass_part_0', point: [-0.7184, -0.6464, 1.6414] },
      // fix2: the words come once the falling reinforcement has left the stage (Chrome, every width: by
      // 2.55 s into the beat), so the caption starts at 2.7 s (was 2.2) and keeps its 5.0 s; the beat is
      // 0.5 s longer (8.1 s; the tour 83.3 s).
      duration: 8.1, travel: [0, 1.5], fade: [0, 1.0], caption: [2.7, 7.7], hold: 5.7,
      camera: { dir: [-0.62, -0.62, 0.48], fit: [...PARTS.vessel, ...LID_STACK, ...OUTLET_PARTS], margin: 1.12, at: [5.7] },
      pose: [], channels: { cage: [[1.6, 0], [2.9, 1]] }, lines: allBut(PARTS.vessel),
    },
    FEA_BEAT,
    {
      // The outlet: the circular converter and its body out, the partitioned converter in, its body everts.
      id: 'outlet', eyebrow: 'Decisions',
      title: text('Fixed outlet with replaceable converters', 'caseStudyData.vineRobot.engineering.checks[1][1]'),
      phoneTitle: text('Replaceable converters', 'caseStudyData.vineRobot.engineering.checks[1][1]'), // (one line; the sentence says the outlet is fixed)
      line: text('A fixed outlet stiffens the cut wall while interchangeable converters change body geometry.', 'caseStudyData.vineRobot.chapters[1].paragraphs[1]'),
      evidence: text('Built + used', 'caseStudyData.vineRobot.engineering.checks[1][3]'),
      leader: { name: 'tour-converter-partitioned', point: [-1.15, -0.2965, 1.62] }, leaderAt: 4.8,
      duration: 10.4, travel: [0, 1.5], fade: [0, 1.0], caption: [1.6, 10.0], hold: 7.6,
      camera: { dir: [-0.86, -0.46, 0.22], fit: ['mat_glass_part_0', 'tour-converter-partitioned', 'tour-vine-partitioned'], margin: 1.08, at: [7.6] },
      pose: [], channels: { swap: [[1.7, 0], [4.7, 1]], grow: [[0, 0], [4.9, 0], [6.7, 1]] },
      lines: allBut('tour-converter-partitioned', 'tour-vine-partitioned', PARTS.outletGasket, PARTS.converter, PARTS.coupler, PARTS.stub, 'tour-vine-circular'),
    },
    {
      // The three bodies: the partitioned body returns, the stick-reinforced converter goes on, its body
      // everts; after the words it returns and the circular converter goes back on (frame 0's pose).
      id: 'bodies', eyebrow: 'Validation',
      title: text('Interchangeable body geometry', 'caseStudyData.vineRobot.engineering.checks[1][0]'),
      line: text('The trial log records unloaded reference heights of 105 mm for the circular body, 80 mm for the three-chamber partitioned body and 82 mm for the stick-reinforced body.', 'projectData.vineRobot.details[4].points[1]'),
      phoneLine: text('Circular, three-partition, and stick-reinforced bodies used in the experiment.', 'caseStudyData.vineRobot.engineering.checks[1][2]'),
      leader: { name: 'tour-vine-stick', point: [-2.12, -0.2735, 1.6] }, leaderAt: 8.0,
      duration: 16.4, travel: [0, 1.4], fade: [0, 1.0], caption: [1.4, 11.6], hold: 9.4,
      camera: { dir: [-0.8, -0.56, 0.2], fit: ['mat_glass_part_0', 'tour-converter-stick', 'tour-vine-stick'], margin: 1.08, at: [9.4] },
      pose: [], channels: { grow: [[1.4, 1], [2.7, 0], [6.0, 0], [7.9, 1], [11.7, 1], [12.9, 0]], swap: [[2.8, 1], [5.8, 2], [13.0, 2], [16.0, 3]] },
      lines: allBut('tour-converter-stick', 'tour-vine-stick', 'tour-vine-stick-rods', 'tour-converter-partitioned', 'tour-vine-partitioned', PARTS.outletGasket, PARTS.converter, PARTS.coupler, PARTS.stub, 'tour-vine-circular'),
    },
    {
      // Home: the cover's view, everything at full shade.
      id: 'status', eyebrow: 'Status',
      title: text('Reinforced vessel designed for 5 psi with FEA', 'caseStudyData.vineRobot.summary[2][1]'),
      line: text('About 3.3× the 1.5 psi max working pressure; not pressure-tested at 5 psi.', 'caseStudyData.vineRobot.summary[2][1]'),
      // fix2 VV-2: on the side plate's solid band (the old point sat in a viewing cutout: the dot's ray hit its wall).
      leader: { name: 'mat_aero_part_3', point: [...PLATE_ANCHOR] },
      duration: 5.85, travel: [0, 1.8], fade: [0, 1.0], caption: [1.15, 5.45], hold: 3.75,
      camera: { home: true },
      pose: [], lines: [],
    },
  ],
});
export const TOUR = tourOf(FEA_BEAT, FEA.field);
