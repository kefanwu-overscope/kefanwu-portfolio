// The vine robot's bamboo-reinforced body for the model tour (seven-tours-20261223): a flat glossy tube with two painted
// yellow lines, bamboo rods across both faces, two long matte strips a face over the ends of all the rods, their outer edges
// closed by a bar, and the tube filled. Three-free: plain arrays and shader strings, drawn by the tour's renderer as
// procedural parts of a rig. Every pose is a function of one number (progress, 0 to 1), so any seek gives the same
// surface and it runs backwards. The cloth's own shader functions, the body's frame and the bar's clock come from the bodies' module.
//
// Made of the photograph and the published stick body's numbers (rod diameter, spacing, first rod, rod length, overall
// height). What is schematic: tools/model-tour/VINE-BAMBOO-20261223.md.
//
// Body frame (millimetres): x along the body from its mouth (x 0), z across the flat tube, y through its thickness, front
// face +y. `frame` (bodyFrame) carries it to the model's source units.
import { bodyFrame, FILM_LOOKS, BAR_HALF, barSqueeze, barSealed, underBar, besideBar } from './project-model-tour-vine-bodies-20261223.js';

const TAU = 2 * Math.PI;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const within = (v, [from, to]) => clamp01((v - from) / (to - from));
const mix = (a, b, t) => a + (b - a) * t;
const scatter = (n) => { const v = Math.sin(n * 91.7 + 47.3) * 24634.6345; return v - Math.floor(v); }; // (repeatable: no Math.random)
// (smooth noise along a line, -1 to 1)
const wave = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return 2 * mix(scatter(i + seed * 57), scatter(i + 1 + seed * 57), u) - 1; };

// (the same in two directions)
const crumple = (x, y, seed) => { const i = Math.floor(y), f = y - i, u = f * f * (3 - 2 * f); return mix(wave(x, seed + 3 * (i & 63)), wave(x, seed + 3 * ((i + 1) & 63)), u); };

// rods a face, their diameter, spacing and first place: the published stick body's numbers; the count is the photograph's
// front face. rodLength: read off the photograph, where a rod's ridge runs under the strip to the edge of the face. height:
// over the rods of the filled body, the trial log's unloaded reference height. around: the tube's length round. inner, outer:
// where a strip begins and ends, millimetres of film from the middle of its face; seal: the middle of the band that joins it
// to the tube, outside the rods' ends and inside the tube's edge, `sealWide` wide;
// lines: half the distance between the two yellow lines. hover: how far over its place a rod hangs before it is laid, and a strip.
export const BAMBOO = Object.freeze({ rods: 22, diameter: 6, spacing: 25, first: 12.5, rodLength: 185, height: 82, around: 514, inner: 61, outer: 134.5, seal: 110, sealWide: 5, lines: 12.5, tail: 17.5, bulge: 3, flat: 0.5, cloth: 0.35, hover: Object.freeze([58, 124]) });
// The making of it, from one number. The back face is laid from the first: its rods, and its strips loose over them. On the front the
// rods hang over their places and are laid one after another (`rods`), and the two strips are laid over their ends (`strips`). Then the
// bar: each long edge is longer than it and is pressed in two halves (the owner, 2026-12-24), front and back strips in one. `one` is the edge over
// z > 0, `other` the one over z < 0; `Far` the half with the closed end, `Near` the mouth's; each window is the bar's own clock (barDown). The
// cloth between the rods is pressed down with the same tool in the same halves: it goes down on the tube while the bar is held there, and the
// rods stand out as ridges after it. (How the straight bar gets at the cloth between two rods was not said: only the result is drawn.) Which edge
// and half come first is this drawing's choice: one edge whole, then the other. The tour shows the first edge's two presses.
// Then, on the robot, it fills (`fill`).
export const BAMBOO_PRESSES = Object.freeze(['oneFar', 'oneNear', 'otherNear', 'otherFar']);
export const BAMBOO_STAGES = Object.freeze({ rods: Object.freeze([0, 0.3]), strips: Object.freeze([0.3, 0.44]), oneFar: Object.freeze([0.44, 0.53]), oneNear: Object.freeze([0.53, 0.62]), otherNear: Object.freeze([0.62, 0.71]), otherFar: Object.freeze([0.71, 0.8]), fill: Object.freeze([0.8, 1]) });
export function bambooStages(p, stages = BAMBOO_STAGES) {
  const v = clamp01(p), found = { rods: within(v, stages.rods), strips: within(v, stages.strips) };
  for (const name of BAMBOO_PRESSES) found[name] = within(v, stages[name]);
  found.fill = clamp01((within(v, stages.fill) - 0.1) / 0.9); return found;
}
// The bar's clock at p: which press is on, and how far through it is (0 to 1); null between presses.
export function bambooPress(p, stages = BAMBOO_STAGES) {
  for (const name of BAMBOO_PRESSES) { const [from, to] = stages[name]; if (p > from && p < to) return { name, clock: (p - from) / (to - from) }; }
  return null;
}
// Which edge each press closes, which half is in the jaws, and which way it lies there (degrees; `over`: with its back up).
const EDGE_PRESS = Object.freeze({ oneFar: { side: 1, near: false, over: false }, otherNear: { side: -1, near: true, over: false }, oneNear: { side: 1, near: true, over: true }, otherFar: { side: -1, near: false, over: true } });
const SIDE_HALVES = { 1: ['oneFar', 'oneNear'], [-1]: ['otherNear', 'otherFar'] };
// (where a place s mm from the mouth is along the jaw in a press)
const alongJaw = (name, s, L) => BAR_HALF + (EDGE_PRESS[name].near ? s - L / 2 : L / 2 - s);
// What each face of it is at: the back one is laid.
const faceStage = (stage, face) => (face > 0 ? stage : { ...stage, rods: 1, strips: 1 });

// ---- the tube's section ----
// Film does not stretch round the tube: a quarter of it is `quarter` mm of film, flat from the middle of the face to `a0`
// and then turning down to the side through a right angle. Which way it runs along the turned part is always the same
// curve (round a small corner, then a side that bows a little: the rods hold the face flat to their ends), so the section
// is one table scaled by the half height it has to reach.
const CORNER = 0.5, SHARE = 0.9, SOFT = 0.25, TABLE = 96;
const turnAt = (q) => {
  const k = clamp01(q / CORNER), c = (k < SOFT ? (k * k) / (2 * SOFT) : k < 1 - SOFT ? k - SOFT / 2 : 1 - SOFT - ((1 - k) * (1 - k)) / (2 * SOFT)) / (1 - SOFT);
  return (Math.PI / 2) * (SHARE * c + (1 - SHARE) * q);
};
const [ACROSS, DOWN] = (() => {
  const across = new Float64Array(TABLE + 1), down = new Float64Array(TABLE + 1), fine = 16;
  for (let k = 0; k < TABLE; k++) {
    let c = 0, s = 0;
    for (let i = 0; i < fine; i++) { const a = turnAt((k + (i + 0.5) / fine) / TABLE); c += Math.cos(a); s += Math.sin(a); }
    across[k + 1] = across[k] + c / fine / TABLE; down[k + 1] = down[k] + s / fine / TABLE;
  }
  return [across, down];
})();
const DROP = DOWN[TABLE], look1 = (table, q) => { const at = clamp01(q) * TABLE, i = Math.min(TABLE - 1, Math.floor(at)); return mix(table[i], table[i + 1], at - i); };
// The film point `u` mm from the middle of a face, for a half height y0: z, y and the angle it runs at.
export function tubeSection(u, y0, quarter = BAMBOO.around / 4, out = [0, 0, 0]) {
  const turned = Math.min(quarter, y0 / DROP), flat = quarter - turned, q = turned > 1e-9 ? (u - flat) / turned : 0;
  if (q <= 0) { out[0] = u; out[1] = y0; out[2] = 0; } else { out[0] = flat + turned * look1(ACROSS, q); out[1] = turned * (DROP - look1(DOWN, q)); out[2] = turnAt(clamp01(q)); }
  return out;
}

// ---- the body ----
export function bambooBody(options = {}) {
  const set = { ...BAMBOO, ...options }, { rods, diameter, spacing, first, around, inner, outer, flat, cloth, bulge, seal } = set;
  const quarter = around / 4, radius = diameter / 2, last = first + (rods - 1) * spacing, length = last + set.tail, under = set.height / 2 - diameter;
  const rodX = Float64Array.from({ length: rods }, (unused, k) => first + k * spacing);
  const EDGE = 7, SHRINK = 1 - ACROSS[TABLE], cap = 1.1 * under + EDGE;

  // How far between two rods (0 at a rod, 1 half way), for the film that swells between them, bare, in the middle of a face.
  const between = (s) => {
    // (flat where it leaves a rod: straight up beside it, it would stand inside the round of the rod)
    if (s <= first) return 0.55 * (1 - (s / first) ** 2) ** 1.5;
    if (s >= last) return 0.5 * Math.sin(Math.PI * clamp01((s - last) / set.tail)) ** 1.5;
    const t = (s - first) / spacing, f = 2 * (t - Math.floor(t)) - 1; return (1 - f * f) ** 1.5;
  };
  // The tube fills from its mouth.
  const fillAt = (s, fill) => smooth(1.3 * fill - 0.3 * clamp01(s / length));
  const halfAt = (s, fill) => flat + fillAt(s, fill) * (under - flat);
  const swell = (s, u, fill) => (u > inner - 2 || s > length ? 0 : bulge * between(s) * fillAt(s, fill) * (1 - smooth((u - inner + 30) / 28)));
  // A place along the film, s: the tube up to `length`, then its end: over a rounded edge and down, to meet the other
  // face's film half way in one unbroken surface. How the real end is closed is not known, and nothing here says it: no
  // line, no lip, no slot. x, the half height there, which way the film runs (0 along the body, a quarter turn down the
  // end), and how far into the end (0 to 1).
  const station = (s, fill, out) => {
    if (s <= length) { out.x = s; out.y = halfAt(s, fill); out.way = 0; out.end = 0; return out; }
    const e = s - length, Y = halfAt(length, fill), r = Math.min(EDGE, 0.6 * Y), e1 = (r * Math.PI) / 2, all = e1 + Y - r;
    out.end = clamp01(e / all) * fillAt(length, fill);
    if (e < e1) { const a = e / r; out.x = length + r * Math.sin(a); out.y = Y - r * (1 - Math.cos(a)); out.way = a; }
    else { out.x = length + r; out.y = Math.max(0, all - e); out.way = Math.PI / 2; }
    return out;
  };
  // (down the end, as wide as the open tube is there)
  const quarterAt = (at, fill) => (at.way > 0.01 ? Math.min(quarter, quarter - (Math.min(quarter, halfAt(length, fill) / DROP) - Math.min(quarter, at.y / DROP)) * SHRINK) : quarter);
  const END = 15;
  const endRing = (k, fill) => { const Y = halfAt(length, fill), r = Math.min(EDGE, 0.6 * Y); return length + ((k + 1) / END) * ((r * Math.PI) / 2 + Y - r); };
  // Past the last rod nothing holds the film: filled, the last centimetre and a half sags in, no two places alike, its
  // corners are pinched and creases run out of them. One bending of space, so the strips' ends go with the film they lie on.
  const FREE = 13, wideAt = quarter - (under / DROP) * SHRINK;
  function slacken(point3, fill) {
    const X = point3[0] - (length - FREE); if (!(X > 0) || !(fill > 0)) return;
    const f = fillAt(length, fill), t = clamp01(X / (FREE + EDGE)), k = f * ease(t), y = point3[1], z = point3[2], side = z < 0 ? -1 : 1, out = Math.abs(z), h = clamp01(Math.abs(y) / under);
    // (from a pinched corner: how far off, and at what angle; creases fan out of it)
    const dz = Math.max(0, wideAt - out), away = Math.hypot(dz, y), fan = Math.atan2(y, dz + 1.5), folds = wave(fan * 2.6 + side * 11, 83) * smooth(away / 9) * Math.exp(-away / 42);
    const face = clamp01((X - FREE * 0.55) / (FREE * 0.6)), big = crumple(z / 34 + 7, y / 19 + 3, 61), small = crumple(z / 13 + 2, y / 10 + 9, 67);
    point3[1] = y * (1 - k * (0.2 + 0.1 * wave(z / 27, y > 0 ? 5 : 9) + 0.1 * smooth((out - 70) / 30)));
    point3[2] = z - side * k * (3 + 2.6 * (1 - h) + 1.4 * wave(y / 13, 15 + side)) * smooth((out - 45) / 50);
    point3[0] -= f * face * (3.2 + 3.4 * big + 1.5 * small + 3.6 * folds - 3.4 * (1 - h * h) * smooth(dz / 40));
  }
  // Lying empty and bare, the film is never flat nor its edges straight: how far it stands off level (a rod flattens it
  // where it comes down), and how far the whole width sways aside (hidden under the strips later, gone when it is filled).
  const lying = (s, z) => 1.5 * wave(s / 88, 5) + smooth((Math.abs(z) - 60) / 60) * (2.6 * wave(s / 41 + (z > 0 ? 9 : 0), 7) + 1 * wave(s / 17 + (z > 0 ? 19 : 0), 11));
  const aslant = (s) => 1.5 * wave(s / 104, 13) + 0.6 * wave(s / 33, 17);

  // ---- the tube's rings and columns ----
  const RING = [0, 1.3, 3.2, 6.6, 12.5, 18.4, 21.8, 23.7].map((v) => (v / 25) * spacing), stations = [0, 0.35 * first, 0.75 * first];
  for (let k = 0; k < rods; k++) for (const v of RING) { const s = rodX[k] + v; if (s < length - 2) stations.push(s); }
  stations.push(length - 1);
  const tubeRings = stations.length, rings = tubeRings + END;
  const COLUMN = [0, 14, 28, 42, 52, 61, 69, 77, 82, 85.5, 88.5, 91, 93.5, 96, 98.5, 101, 104, 108, 113, 118.5, 124, 128.5].map((v) => (v / 128.5) * quarter), n = COLUMN.length - 1, columns = 4 * n;
  const vertices = rings * columns, place = new Float64Array(columns), turnY = new Float64Array(columns), turnZ = new Float64Array(columns);
  for (let i = 0; i < columns; i++) { const q = Math.floor(i / n), k = i % n, u = COLUMN[q % 2 ? n - k : k]; place[i] = q === 0 ? u : q === 1 ? 2 * quarter - u : q === 2 ? 2 * quarter + u : 4 * quarter - u; turnY[i] = q === 0 || q === 3 ? 1 : -1; turnZ[i] = q < 2 ? 1 : -1; }
  const index = (hand = 1) => {
    const list = new Uint32Array((rings - 1) * columns * 6); let k = 0;
    for (let j = 0; j < rings - 1; j++) for (let i = 0; i < columns; i++) {
      const a = j * columns + i, b = j * columns + ((i + 1) % columns), c = a + columns, d = b + columns;
      for (const t of hand > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) list[k++] = t;
    }
    return list;
  };
  // How far each rod is down: one after another from the mouth, each in a bit under a third of the stage.
  const DOWN_FOR = 0.3, laid = (k, stage) => clamp01((stage - (k / Math.max(1, rods - 1)) * (1 - DOWN_FOR)) / DOWN_FOR);
  const rodsNear = (s, stage) => { const k = clamp01((s - first) / (last - first)) * (rods - 1), i = Math.min(rods - 2, Math.floor(k)); return mix(laid(i, stage) ** 6, laid(i + 1, stage) ** 6, ease(k - i)); };
  const at = { x: 0, y: 0, way: 0, end: 0 }, point = [0, 0, 0], spot3 = [0, 0, 0];
  // Positions (mm), and for the shader: the film's place (s, and round it as a cosine and a sine), its creases, its shade
  // and how near its rods are to lying on it.
  function positions(p, out, bead, cut, start = 0, end = rings, rowsAt = null) {
    const stage = bambooStages(p, set.stages);
    for (let j = start, v = start * columns; j < end; j++) {
      const s = j < tubeRings ? stations[j] : endRing(j - tubeRings, stage.fill), ring = station(s, stage.fill, at), wide = quarterAt(ring, stage.fill), near = rodsNear(s, stage.rods), filled = fillAt(s, stage.fill);
      // (`rowsAt`: how each ring lay when `out` was last written. A ring that lies the same keeps its points: laying a rod moves the few beside it)
      if (rowsAt) { if (rowsAt[2 * j] === near && rowsAt[2 * j + 1] === stage.fill) { v += columns; continue; } rowsAt[2 * j] = near; rowsAt[2 * j + 1] = stage.fill; }
      const limp = (1 - near) * (1 - filled), sway = (1 - filled) * aslant(Math.min(s, length)), mouth = (1 - filled) * ease(1 - s / 9);
      for (let i = 0; i < columns; i++, v++) {
        const q = place[i], u = Math.min(q % (2 * quarter), 2 * quarter - (q % (2 * quarter)));
        tubeSection(u * (wide / quarter), ring.y, wide, point);
        let z = turnZ[i] * point[0];
        let y = point[1] + swell(s, u, stage.fill);
        // (under the strips the filling tube keeps nearly a millimetre back from them, inward, and a hair back from its rods)
        const back = filled > 0 ? Math.min(0.8 * ring.y, mix(0.25, 0.9, clamp01((s + 1) / 4) * clamp01((u - inner - 4) / 9))) * clamp01(20 * filled) * clamp01((length + 8 - s) / 4) : 0;
        y -= back * Math.cos(ring.way) * Math.cos(point[2]); z -= turnZ[i] * back * Math.sin(point[2]);
        // (the open mouth: two layers, not one: they stand a little apart, and one was cut a little shorter)
        if (mouth > 0) y += 2.3 * mouth * smooth((58 - u) / 44) * (0.8 + 0.4 * wave(z / 37, 21));
        spot3[0] = ring.x - back * Math.sin(ring.way) + (mouth > 0 ? mouth * (turnY[i] < 0 ? 2.6 : 0) * smooth((quarter - u) / 30) + mouth * 0.7 * wave(z / 19 + 9 * turnY[i], 23) : 0);
        // (its back rods hold the under face level; the upper one rises a little off it here and there until its own rods are down)
        spot3[1] = turnY[i] * y + (limp > 0 && turnY[i] > 0 ? limp * Math.max(0, 1.4 + lying(Math.min(s, length), z)) * ease((quarter - u) / 26) : 0); spot3[2] = z + sway;
        slacken(spot3, stage.fill);
        out[3 * v] = spot3[0]; out[3 * v + 1] = spot3[1]; out[3 * v + 2] = spot3[2];
        if (bead) { const a = (TAU * q) / around; bead[4 * v] = s; bead[4 * v + 1] = Math.cos(a); bead[4 * v + 2] = Math.sin(a); bead[4 * v + 3] = 0.22 + 0.3 * filled + 0.6 * ring.end; }
        if (cut) { cut[2 * v] = 1 - 0.35 * ring.end; cut[2 * v + 1] = turnY[i] > 0 ? near : 1; }
      }
    }
    return out;
  }

  // (the two halves of the closed end meet along a line of their own points: one surface, so one normal)
  function joinNormals(normal) {
    const row = (rings - 1) * columns, pair = (one, two) => {
      const a = 3 * (row + one), b = 3 * (row + two), x = normal[a] + normal[b], y = normal[a + 1] + normal[b + 1], z = normal[a + 2] + normal[b + 2], l = Math.hypot(x, y, z) || 1;
      normal[a] = normal[b] = x / l; normal[a + 1] = normal[b + 1] = y / l; normal[a + 2] = normal[b + 2] = z / l;
    };
    for (let m = 0; m < n; m++) { pair(m, 2 * n - m); if (m > 0) pair(2 * n + m, 4 * n - m); }
  }

  // ---- the rods ----
  // Rod k of a face (front 1, back -1): where its middle is (mm), its share of full size, and how far it is turned about itself.
  const rodSize = (k, face) => 1 + 0.03 * (2 * scatter(k * 3 + (face > 0 ? 5 : 211)) - 1); // (recorded diameters: 5.79 to 6.33 mm)
  const askew = (k, face) => 0.012 * (2 * scatter((k * 2 + (face > 0 ? 0 : 1)) + 1300) - 1); // (how far each lies from square, radians)
  function rod(k, face, p, out = {}) {
    const stage = faceStage(bambooStages(p, set.stages), face), t = laid(k, stage.rods), seed = k * 2 + (face > 0 ? 0 : 1);
    const height = station(rodX[k], stage.fill, at).y, away = 1 - smooth(t);
    out.x = rodX[k]; out.y = face * (height + radius * rodSize(k, face) + (set.hover[0] + 2 * wave(k / 3.1, 41)) * away); out.z = 0.8 * (2 * scatter(seed + 700) - 1);
    out.size = rodSize(k, face); out.shown = 1; out.turn = TAU * scatter(seed + 900); out.tilt = askew(k, face); out.tone = scatter(seed + 1100);
    return out;
  }

  // ---- the strips ----
  // Four: front and back, on each edge. A strip is a grid of stations along the body and columns across its width; its film
  // place is the tube's own (s along, w from the middle of the face), and it lies on the tube with a tent over each rod's end.
  const STRIP = [0, 1.7, 2.9, 3.7, 4.7, 6.6, 9.3, 12.5, 15.7, 18.4, 20.3, 21.3, 22.1, 23.3].map((v) => (v / 25) * spacing), along = [2, 0.4 * first, 0.62 * first, 0.76 * first, 0.88 * first];
  for (let k = 0; k < rods; k++) for (const v of STRIP) { const s = rodX[k] + v; if (s < length - 1.5) along.push(s); }
  along.push(length, length + 2, length + 4.5, length + 8);
  const reach = set.rodLength / 2, END_OF = reach + 1.6, ACROSS_W = [inner, inner + 1, inner + 9, inner + 19, reach - 5, END_OF, END_OF + 1.8, END_OF + 3.8, END_OF + 6, END_OF + 8.5, seal - 3, seal + 5, quarter - 7, quarter - 3.5, quarter - 0.5, outer];
  const wide = ACROSS_W.length, oneStrip = along.length * wide, stripVertices = 4 * oneStrip, SIDES = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const stripIndex = (hand = 1) => {
    const list = new Uint32Array(4 * (along.length - 1) * (wide - 1) * 6); let k = 0;
    SIDES.forEach(([face, side], n4) => {
      const turn = face * side * hand;
      for (let j = 0; j < along.length - 1; j++) for (let i = 0; i < wide - 1; i++) {
        const a = n4 * oneStrip + j * wide + i, b = a + 1, c = a + wide, d = c + 1;
        for (const t of turn > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) list[k++] = t;
      }
    });
    return list;
  };
  const rodAt = (s) => { const k = Math.max(0, Math.min(rods - 1, Math.round((s - first) / spacing))); return [k, s - rodX[k]]; };
  // The strip's height over the film beside a rod, d mm from the rod's middle: laid loose, and pressed down close to it.
  const over = 0.03 * radius + cloth + 0.22, top = diameter + over; // (over the thickest rod, a hair clear of it)
  const loose = (d, more) => { const c = 0.5 + 0.5 * Math.cos(Math.PI * clamp01(d / (spacing / 2))); return cloth + (top - cloth) * (0.24 + more + (0.76 - more) * c ** 1.25); };
  const pressed = (d) => { const r = radius + over; if (d < 0.62 * r) return radius + Math.sqrt(r * r - d * d); const h = radius + r * Math.sqrt(1 - 0.62 * 0.62), t = clamp01((d - 0.62 * r) / (1.02 * r)); return mix(h, cloth, t * t * (2.2 - 1.2 * t) * (1 - t) + t * (1 - (1 - t) ** 2)); };
  // The band that joins a strip to the tube comes under the bar and nowhere else, half by half: how far the strip's edge is down there, how far
  // it is joined, and how far the cloth between the rods is down.
  const downAt = (s, side, stage) => { let open_ = 1; for (const name of SIDE_HALVES[side]) { const x = alongJaw(name, s, length); if (stage[name] > 0) open_ *= 1 - besideBar(x) * barSqueeze(x, stage[name], 3, 0.7); } return 1 - open_; };
  const sealAt = (s, side, stage) => { let most = 0; for (const name of SIDE_HALVES[side]) if (underBar(alongJaw(name, s, length))) most = Math.max(most, barSealed(stage[name])); return most; };
  const pressAt = (s, side, stage) => { let open_ = 1; for (const name of SIDE_HALVES[side]) if (stage[name] > 0) open_ *= 1 - besideBar(alongJaw(name, s, length)) * smooth((stage[name] - 0.28) / 0.34); return 1 - open_; };
  const LEAVE = 0.86, leaveAngle = turnAt(LEAVE), leaveSin = Math.sin(leaveAngle), leaveCos = Math.cos(leaveAngle);
  // Where the strip's own film lies when it has left the tube's side: straight on, then turned out flat, beside the other
  // face's strip. v: how far past the leaving point.
  const border = (v, drop, out) => {
    const r = Math.min(2.6, Math.max(0, drop) * 0.8), straight = Math.max(0, drop - r * (1 - leaveCos)) / leaveSin, bend = r * leaveAngle;
    if (v < straight) { out[0] = v * leaveCos; out[1] = v * leaveSin; out[2] = leaveAngle; return out; }
    const a = r > 0 ? Math.min(leaveAngle, (v - straight) / r) : leaveAngle, turned = leaveAngle - a, on = Math.max(0, v - straight - bend);
    out[0] = straight * leaveCos + r * (leaveSin - Math.sin(turned)) + on; out[1] = straight * leaveSin + r * (Math.cos(turned) - leaveCos); out[2] = turned; return out;
  };
  // (what never changes about a strip: how far its cut edges are from straight, how it bends in the air and along its edge)
  const TRUE = new Float32Array(stripVertices), FLOAT = new Float32Array(4 * along.length), SWAY = Float32Array.from(along, (s) => 0.8 * wave(s / 43, 77) + 0.4 * wave(s / 13, 78)), LOOSE = Float32Array.from(along, (s) => 0.1 * wave(s / 19, 3) + 0.07 * wave(s / 47, 8));
  SIDES.forEach((unused, n4) => {
    const seed = n4 * 7 + 1;
    along.forEach((s, j) => {
      FLOAT[n4 * along.length + j] = 5 * wave(s / 150, seed + 3) + 1.5 * wave(s / 61, seed + 5);
      const cut = 2.1 * wave(s / 37 + 5, seed + 11) + 1.1 * wave(s / 13 + 2, seed + 17) + 0.5 * wave(s / 5.5, seed + 23), inside = 1.1 * wave(s / 60, seed + 31) + 0.5 * wave(s / 21, seed + 37);
      // (its outer corner at the far end is rounded off, so that nothing of it stands out past the end)
      const most = outer + 2 - 14 * clamp01((s - (length - 9)) / 17) ** 2;
      ACROSS_W.forEach((w, i) => { TRUE[n4 * oneStrip + j * wide + i] = Math.min(most, w + cut * clamp01((w - quarter + 8) / (outer - quarter + 8))) + inside * clamp01((inner + 6 - w) / 6); });
    });
  });
  const spot = [0, 0, 0], ring = { x: 0, y: 0, way: 0, end: 0 }, beside = { x: 0, y: 0, way: 0, end: 0 }, here = {};
  // What a strip's whole station shares: the tube there, the rod nearest it, how far it is pressed and filled.
  function stripStation(j, stage, press) {
    const s = along[j]; station(s, stage.fill, ring);
    const [k, off] = rodAt(s), d = Math.abs(off), hangs = s > last + spacing / 2 ? 0 : clamp01(1 - (d - 12.5) / 5);
    here.s = s; here.wide = quarterAt(ring, stage.fill); here.flatTo = here.wide - Math.min(here.wide, ring.y / DROP); here.leave = here.flatTo + (here.wide - here.flatTo) * LEAVE;
    here.press = press; here.filled = fillAt(Math.min(s, length), stage.fill);
    here.shape = (mix(loose(Math.min(d, spacing / 2), LOOSE[j]), pressed(d), here.press) - cloth) * hangs;
    here.rodTop = station(rodX[k], stage.fill, beside).y; // the film under the rod: the rod is straight, and holds this height to its ends
    // (filled: by the rods' ends the tube swells out between two rods as far as the rods stand up, and the strip runs nearly
    // straight from one to the next, so its outer edge is one line and not a row of teeth)
    here.rod = k; here.on = d > spacing / 2 + 0.01 ? 0 : 1 - smooth((d - 4.6) / (spacing / 2 - 4.7)); // (its ridge follows the rod under it, which lies a hair askew)
    here.taut = (top - cloth - 1.7 * (1 - (1 - Math.min(1, d / (spacing / 2))) ** 2)) * hangs;
  }
  // One strip point, in the body's millimetres for the front face's +z edge; the others mirror it.
  function stripPoint(face, w, u, float, sway, stage, late, down, out) {
    const { s, leave, wide: wideHere } = here;
    let z, y, a;
    tubeSection(Math.min(u, leave), ring.y, wideHere, spot); z = spot[0]; y = spot[1]; a = spot[2];
    if (u > leave) { const z0 = z, y0 = y; border(u - leave, y0 - cloth * 0.9, spot); z = z0 + spot[0]; y = y0 - spot[1]; a = spot[2]; }
    // (over a rod the tent stands as high as the rod does, right to the rod's end, also where the film under it has begun to
    // turn down; just past the end it comes down to the film: a ridge a rod wide, as long as the strip is wide on the face)
    const on = Math.max(0, w - END_OF), tent = on <= 0 ? 1 : 1 - smooth(on / mix(8.5, 17, here.filled)), rim = here.filled * smooth((w - reach + 9) / 9), shape = mix(here.shape, here.taut, rim), off = Math.max(0, here.rodTop - y) * clamp01(shape / (diameter * 0.8));
    const lift = cloth + (shape + off) * tent, share = clamp01((leave + 6 - u) / 10), raise = u <= leave ? lift : mix(cloth * 0.4, lift, share);
    // (over the rod it stands straight up, as the rod does; past the rod's end it leans over to stand off the film)
    const lean = a * smooth(on / 7), stood = Math.max(0, raise - cloth);
    let py = y + Math.min(raise, cloth) * Math.cos(a) + stood * Math.cos(lean), pz = z + Math.min(raise, cloth) * Math.sin(a) + stood * Math.sin(lean);
    // (past the tube's edge a front and a back strip lie one on the other: the front one stands up a little until it is pressed)
    const free = clamp01((u - (quarter - 1)) / (outer - quarter + 1));
    if (face > 0) py += 2.2 * free * (1 - down);
    // (the strip's own way in: straight down from where it hangs over its place, its coated face to the tube all the way, a little
    // bowed across; and it settles over the rods' ends)
    const t = clamp01((stage.strips - late) / 0.82);
    if (t < 1) {
      const come = smooth(t / 0.8), settle = smooth((t - 0.55) / 0.45), mid = (inner + outer) / 2, lz = u - mid;
      const fy = top + flat + 3 + (set.hover[1] - 3) * (1 - come) + float * (1 - 0.6 * come) - 0.0016 * lz * lz * (1 - 0.7 * come), fz = mid + lz;
      py = mix(fy, py, settle); pz = mix(fz, pz, settle);
    }
    // (at the end the film runs down it: what stands off the film stands along the body there)
    // (while the tube lies empty its last few millimetres run straight on past the end)
    const c = Math.cos(ring.way), q = Math.sin(ring.way), stands = t < 1 ? 0 : raise * Math.cos(a) * here.filled;
    out[0] = mix(s > length ? length + 0.25 * (s - length) : s, ring.x, s > length ? here.filled : 1) + stands * q; out[1] = py - stands * (1 - c); out[2] = pz;
    out[3] = sway * free * mix(0.08, 1, here.filled); out[4] = here.press; out[5] = t;
    return out;
  }
  const six = [0, 0, 0, 0, 0, 0];
  // (`only`: a set of the four, those a press or the laying moves; the others keep the points they have)
  function stripPositions(p, out, bead, cut, start = 0, end = along.length, only = null) {
    const whole = bambooStages(p, set.stages);
    SIDES.forEach(([face, side], n4) => {
      if (only && !only[n4]) return;
      const stage = faceStage(whole, face), late = face < 0 || side > 0 ? 0 : 0.18;
      for (let j = start, v = n4 * oneStrip + start * wide; j < end; j++) {
        const s = along[j]; stripStation(j, stage, pressAt(s, side, stage));
        const sealed = sealAt(s, side, stage), down = downAt(s, side, stage), ridge = here.on * Math.tan(askew(here.rod, face)), swayed = aslant(Math.min(s, length)) * (1 - here.filled);
        for (let i = 0; i < wide; i++, v++) {
          const w = ACROSS_W[i];
          stripPoint(face, w, TRUE[v], FLOAT[n4 * along.length + j], SWAY[j], stage, late, down, six);
          spot3[0] = six[0]; spot3[1] = face * six[1] + six[3] * down; spot3[2] = side * six[2];
          if (six[5] > 0) spot3[2] += swayed * smooth((six[5] - 0.5) / 0.5);
          if (six[5] >= 1) slacken(spot3, stage.fill);
          if (ridge) spot3[0] += ridge * spot3[2] * smooth((six[5] - 0.5) / 0.4);
          out[3 * v] = spot3[0]; out[3 * v + 1] = spot3[1]; out[3 * v + 2] = spot3[2];
          if (bead) { bead[4 * v] = s; bead[4 * v + 1] = w; bead[4 * v + 2] = 40 * n4; bead[4 * v + 3] = six[4]; }
          if (cut) { cut[2 * v] = smooth((six[5] - 0.7) / 0.3); cut[2 * v + 1] = sealed; }
        }
      }
    });
    return out;
  }
  // What the shape of strip n4 depends on: its own edge's presses, and being laid (the back's are).
  const stripKey = (n4, stage) => { const [face, side] = SIDES[n4], at = faceStage(stage, face); return `${at.strips},${at.fill},${SIDE_HALVES[side].map((name) => at[name]).join()}`; };
  return Object.freeze({ ...set, stripKey, quarter, length, film: length + cap, under, rodX: Object.freeze([...rodX]), vertices, rings, tubeRings, columns, index, positions, joinNormals, rod, rodSize,
    stripVertices, stripStations: along.length, stripColumns: wide, stripIndex, stripPositions, stripPlaces: Object.freeze({ along: Object.freeze([...along]), across: Object.freeze([...ACROSS_W]) }), sides: SIDES,
    stages: (p) => bambooStages(p, set.stages), press: (p) => bambooPress(p, set.stages || BAMBOO_STAGES), halfAt, station: (s, fill) => station(s, fill, {}), section: (u, s, fill) => { const here = station(s, fill, {}), found = tubeSection(u, here.y, quarterAt(here, fill), [0, 0, 0]); found[1] += swell(s, u, fill); return found; } });
}

// ===================================================================================================================
// The looks
// ===================================================================================================================
// The cloth's shader functions (its noise, its creases, what a film mirrors) are the bodies' module's, taken from its own
// look; what the two faces of the fabric look like, the yellow lines and the pressed places are written here.
const shared = ({ size, finish, light, seam }) => {
  const { vertexHead, vertex, fragmentHead } = FILM_LOOKS.round({ radius: size[0] / TAU, film: size[1], band: 0 }).shader;
  return { uniforms: { uFilmSize: size, uFilmFinish: finish, uFilmLight: light, uFilmSeam: seam }, vertexHead, vertex, fragmentHead: fragmentHead.replace('#define FILM_MARKS\n', '') };
};
// The uncoated face: a fine plain weave, matte. Its threads are drawn larger than life (0.9 mm apart) and fade out before
// they are too fine for the screen, so they never shimmer.
const WEAVE = `
vec3 clothWeave(vec2 at, float px) {
	vec2 k = at / 0.9; float seen = 1.0 - smoothstep(0.1, 0.22, px / 0.9);
	vec2 cell = floor(k), f = fract(k) - 0.5; float over = mod(cell.x + cell.y, 2.0) * 2.0 - 1.0;
	float along = cos(3.14159 * f.x), cross_ = cos(3.14159 * f.y), high = over > 0.0 ? along * (0.55 + 0.45 * cross_) : cross_ * (0.55 + 0.45 * along);
	vec2 slope = over > 0.0 ? vec2(-sin(3.14159 * f.x), 0.35 * -sin(3.14159 * f.y)) : vec2(0.35 * -sin(3.14159 * f.x), -sin(3.14159 * f.y));
	return vec3(mix(0.62, high, seen), slope * seen);
}`;
const TILT = (at, slope) => `
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
		float way = dot(px, r1) < 0.0 ? -1.0 : 1.0;
		vec3 ts = normalize((r1 * ${at}X.x + r2 * ${at}Y.x) * way + 1e-12), tu = normalize((r1 * ${at}X.y + r2 * ${at}Y.y) * way + 1e-12);
		normal = normalize(normal - (ts * ${slope}.x + tu * ${slope}.y) * faceDirection);`;
const MIRROR = (gloss, lanes = '1.0') => `#include <lights_fragment_maps>
	#if defined( RE_IndirectSpecular )
	{
		vec3 mirrored = reflect(-geometryViewDir, normal);
		radiance = mix(radiance, vec3(filmStudio(mirrored, uFilmFinish.x) + uFilmFinish.y * filmStudio(mirrored, 0.02)) * ${lanes}, ${gloss});
	}
	#endif`;
const tubeLook = (body) => {
  const base = shared({ size: [body.around, body.film, 0, 0], finish: [0.12, 1.15, 0.8, 0.55], light: [0.07, 2.2, 0.16, 0.1], seam: [0, 9, 0, 0.012] }), F = (v) => v.toFixed(3);
  return Object.freeze({ color: '#0a0b0c', roughness: 0.3, metalness: 0, side: 'double', shader: Object.freeze({ key: 'tour-vine-bamboo-tube', uniforms: base.uniforms, vertexHead: base.vertexHead, vertex: base.vertex,
    fragmentHead: base.fragmentHead + WEAVE, fragment: [
      ['#include <color_fragment>', `#include <color_fragment>
	float filmU = atan(vFilm.z, vFilm.y) * uFilmSize.x / 6.28318531;
	vec2 filmAt = vec2(vFilm.x, filmU), filmX = vec2(dFdx(vFilm.x), dFdx(filmU)), filmY = vec2(dFdy(vFilm.x), dFdy(filmU));
	filmX.y -= uFilmSize.x * floor(filmX.y / uFilmSize.x + 0.5); filmY.y -= uFilmSize.x * floor(filmY.y / uFilmSize.x + 0.5);
	float filmPs = length(vec2(filmX.x, filmY.x)), filmPu = length(vec2(filmX.y, filmY.y)), filmPx = max(filmPs, filmPu), filmInside = gl_FrontFacing ? 0.0 : 1.0;
	vec3 weave = clothWeave(filmAt, filmPx);
	float faceU = min(abs(filmU), 0.5 * uFilmSize.x - abs(filmU)), rodOff = abs(fract((vFilm.x - ${F(body.first)}) / ${F(body.spacing)} + 0.5) - 0.5) * ${F(body.spacing)};
	float rodHere = vFilmCut.y * step(${F(body.first - body.spacing / 2)}, vFilm.x) * step(vFilm.x, ${F(body.rodX[body.rods - 1] + body.spacing / 2)}) * smoothstep(${F(body.rodLength / 2 + 3)}, ${F(body.rodLength / 2 - 3)}, faceU) * (1.0 - filmInside);
	float rodDark = rodHere * exp(-max(rodOff - ${F(0.45 * body.diameter)}, 0.0) / 1.5), rodWarm = rodHere * smoothstep(${F(0.55 * body.diameter)}, ${F(0.55 * body.diameter + 1.2)}, rodOff) * exp(-max(rodOff - ${F(0.55 * body.diameter + 1.2)}, 0.0) / 2.6);
	float paint = 0.0, endFilm = smoothstep(${F(body.length - 3)}, ${F(body.length + 9)}, vFilm.x); // (past its rounded edge: the slack, crumpled end)
	{
		// (the two yellow lines, painted: clean along the inside, ragged along the outside, worn through in places)
		float line = abs(filmU) - ${F(body.lines)}, side = filmU > 0.0 ? 0.0 : 90.0;
		float rag = filmNoise(vec2(vFilm.x / 2.1 + side, 3.0), 1e4).x + 0.6 * filmNoise(vec2(vFilm.x / 0.8 + side, 9.0), 1e4).x, slow = filmNoise(vec2(vFilm.x / 21.0 + side, 15.0), 1e4).x;
		float wide_ = 0.5 + 0.75 * rag * (0.35 + slow), worn = smoothstep(0.1, 0.24, slow + 0.22 * rag);
		paint = filmLine(line - 0.5 * wide_, 0.5 * wide_, filmPu) * mix(0.35, 1.0, worn) * (1.0 - filmInside) * step(abs(filmU), ${F(0.12 * body.around)}) * smoothstep(0.4, -0.4, vFilm.x - ${F(body.length - 4)} - 2.5 * (rag - 0.5) - 3.0 * step(0.0, filmU)); // (they stop just past the last rod, as on the photograph)
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.41, 0.018) * (0.8 + 0.3 * slow), paint);
	}
	// (inside, the uncoated face)
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.0185, 0.0205) * (0.7 + 0.6 * weave.x), filmInside);
	// (a cut edge catches the light)
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.103, 0.11), filmLine(vFilm.x, 0.7, filmPs));`],
      ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = mix(mix(roughnessFactor, 0.55, paint), 0.95, filmInside);`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		float tight = 1.0 - smoothstep(1.4, 4.5, filmPx);
		// (lying empty, the film is never quite flat: long low ripples along the tube)
		float limp = 1.5 * smoothstep(0.5, 0.24, vFilm.w);
		vec2 slope = mix(filmSlope(filmAt, vFilm.w * tight, 0.0) + endFilm * (9.0 * filmField(filmAt + vec2(13.0, 0.0), 21.0, 30.0).yz + 4.0 * filmField(filmAt + vec2(57.0, 0.0), 9.0, 17.0).yz) + limp * (5.0 * filmField(filmAt + vec2(31.0, 0.0), 170.0, 36.0).yz + 2.0 * filmField(filmAt + vec2(90.0, 0.0), 105.0, 23.0).yz), 0.5 * weave.yz, filmInside);${TILT('film', 'slope')}
	}`],
      // (the room it mirrors has one tall window and not a white wall: between two rods the swelling film shows it as a soft upright streak;
      // lying empty and bare it has the whole studio in it, broken up along its long folds; flat between its rods only a trace of the window, or all of it
      // would go grey at once when the work tips over the sealer)
      ['#include <lights_fragment_maps>', MIRROR('(1.0 - filmInside) * (1.0 - 0.8 * paint)', 'mix(mix(0.16 + 0.84 * (1.0 - 0.93 * vFilmCut.y * smoothstep(0.5, 0.24, vFilm.w)) * exp(-pow((mirrored.x - 0.16) / 0.2, 2.0)), 1.0, (0.9 - 0.875 * vFilmCut.y) * smoothstep(0.5, 0.24, vFilm.w)), 1.0, endFilm) + endFilm * (0.05 + 0.55 * smoothstep(0.1, 0.75, mirrored.x + 0.4 * mirrored.y) * smoothstep(1.05, 0.7, mirrored.x + 0.4 * mirrored.y))')],
      ['#include <aomap_fragment>', `#include <aomap_fragment>
	{
		float shade = vFilmCut.x * (1.0 - 0.75 * rodDark) * mix(1.0, 0.2 + 0.5 * exp(-max(vFilm.x, 0.0) / 60.0), filmInside);
		reflectedLight.indirectSpecular *= shade; reflectedLight.indirectDiffuse *= shade; reflectedLight.directSpecular *= shade * shade * (1.0 - 0.85 * vFilmCut.y * smoothstep(0.5, 0.24, vFilm.w)); reflectedLight.directDiffuse *= shade; // (flat under its rods it does not catch the lamp either)
		// (what a black film mirrors is a bright thing or next to nothing: the dim part is dimmer still, so it never reads as a grey cloth)
		reflectedLight.indirectSpecular *= mix(mix(0.42, 1.0, smoothstep(0.014, 0.06, dot(reflectedLight.indirectSpecular, vec3(0.333)))), 1.0, filmInside);
		// (beside a rod the film mirrors it)
		reflectedLight.indirectSpecular += vec3(0.06, 0.042, 0.023) * rodWarm * mix(0.4, 1.0, smoothstep(0.3, 0.5, vFilm.w));
	}`],
    ] }) });
};
// The strips: outside the uncoated face, matte with its weave; underneath the coated one, glossy.
const stripLook = (body) => {
  const base = shared({ size: [body.around, body.film, 0, 0], finish: [0.12, 1.1, 1, 0.6], light: [0.16, 2.4, 0.25, 0.2], seam: [0, 9, 0, 0.012] }), F = (v) => v.toFixed(3);
  return Object.freeze({ color: '#1a1a1b', roughness: 0.86, metalness: 0, side: 'double', shader: Object.freeze({ key: 'tour-vine-bamboo-strip', uniforms: base.uniforms, vertexHead: base.vertexHead, vertex: base.vertex,
    fragmentHead: base.fragmentHead + WEAVE, fragment: [
      ['#include <color_fragment>', `#include <color_fragment>
	vec2 stripAt = vFilm.xy, stripX = dFdx(stripAt), stripY = dFdy(stripAt);
	float stripPx = max(length(vec2(stripX.x, stripY.x)), length(vec2(stripX.y, stripY.y))), under = gl_FrontFacing ? 0.0 : 1.0;
	vec3 weave = clothWeave(stripAt, stripPx);
	float rodOff = abs(fract((vFilm.x - ${F(body.first)}) / ${F(body.spacing)} + 0.5) - 0.5) * ${F(body.spacing)}, gap = smoothstep(${F(0.5 * body.diameter + 1.6)}, ${F(0.5 * body.diameter + 3)}, rodOff);
	// (pressed: between two rods, and in the band the jaw's bar closes on, outside the rods' ends; there the weave is flattened and a little shinier)
	float band = vFilmCut.y * filmLine(vFilm.y - ${F(body.seal)}, ${F(body.sealWide / 2)}, length(vec2(stripX.y, stripY.y))) * (1.0 - under);
	float held = max(0.6 * vFilm.w * gap * smoothstep(${F(body.outer)}, ${F(body.outer - 3)}, vFilm.y) * smoothstep(${F(body.inner)}, ${F(body.inner + 2.5)}, vFilm.y) * (1.0 - under), band);
	vec3 cloud = filmNoise(vec2(vFilm.x / 7.0 + vFilm.z, vFilm.y / 6.0), 1e4);
	diffuseColor.rgb *= mix(0.72 + 0.5 * weave.x, 1.0 + 0.12 * (cloud.x - 0.5), 0.3 * held);
	// (the band itself: pressed smooth and darker, a thin paler line along each side of it where the bar's edge ran)
	float bandEdge = vFilmCut.y * (1.0 - under) * filmLine(abs(vFilm.y - ${F(body.seal)}) - ${F(body.sealWide / 2 + 0.35)}, 0.4, length(vec2(stripX.y, stripY.y)));
	diffuseColor.rgb *= 1.0 - 0.45 * band + 0.55 * bandEdge;
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0032, 0.0034, 0.0038), under);
	float cutEdge = max(filmLine(vFilm.y - ${F(body.outer)}, 0.6, length(vec2(stripX.y, stripY.y))), filmLine(vFilm.y - ${F(body.inner)}, 0.45, length(vec2(stripX.y, stripY.y))));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.046, 0.05), cutEdge * mix(0.8, 0.22, step(vFilm.y, 90.0)));`],
      ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = mix(mix(mix(roughnessFactor, 0.6, held), 0.34, band), 0.3, under);`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		float tight = 1.0 - smoothstep(1.2, 4.0, stripPx);
		vec3 fold = filmNoise(vec2(vFilm.x / 5.5 + vFilm.z, vFilm.y / 13.0), 1e4), fine = filmNoise(vec2(vFilm.x / 2.3 + vFilm.z, vFilm.y / 3.1 + 40.0), 1e4);
		vec2 crease = (vec2(fold.y, fold.z * 0.42) * 0.3 + vec2(fine.y, fine.z * 0.74) * 0.12) * tight * mix(0.35, 1.0, held) * (1.0 - 0.8 * band);
		// (its glossy side, while it hangs free: limp film, so that a light breaks into streaks on it instead of lying on it as one grey sheet)
		vec2 limp = 5.5 * filmField(stripAt + vec2(31.0, 60.0 * vFilm.z), 150.0, 25.0).yz + 1.6 * filmField(stripAt + vec2(90.0, 40.0 * vFilm.z), 70.0, 14.0).yz;
		vec2 slope = mix(0.26 * (1.0 - 0.35 * held) * weave.yz + crease, filmSlope(stripAt, 0.3 * tight, 0.0) + limp, under) + 0.55 * (1.0 - under) * (1.0 - 0.7 * vFilmCut.y) * limp;${TILT('strip', 'slope')}
	}`],
      // (outside, the cloth's broad soft light, as on the other bodies' cloth)
      ['#include <lights_fragment_maps>', `${MIRROR('max(under, 0.22 * band)')}
	#if defined( RE_IndirectSpecular )
		radiance += vec3(1.5 * filmStudio(reflect(-geometryViewDir, normal), 0.24)) * (1.0 - under) * (1.0 - 0.6 * band);
	#endif`],
      ['#include <aomap_fragment>', `#include <aomap_fragment>
	{
		// (the crease beside each rod's ridge, and the light a dark cloth keeps)
		float nook = vFilm.w * (1.0 - under) * exp(-abs(rodOff - ${F(0.5 * body.diameter + 1.5)}) / 0.9) * smoothstep(${F(body.rodLength / 2 + 10)}, ${F(body.rodLength / 2 + 1)}, vFilm.y), shade = 1.0 - 0.62 * nook, quiet = mix(0.3, mix(mix(0.45, 1.0, vFilmCut.x), 0.12, vFilm.w), under); // (pressed down, its glossy side faces the film a hair away: no light gets in; on its way it stays dark)
		reflectedLight.indirectDiffuse *= shade; reflectedLight.directDiffuse *= shade; reflectedLight.indirectSpecular *= shade * quiet; reflectedLight.directSpecular *= shade * quiet;
		// (as on the tube: a black film mirrors a bright thing or next to nothing)
		reflectedLight.indirectSpecular *= mix(1.0, mix(0.2, 0.8, smoothstep(0.03, 0.2, dot(reflectedLight.indirectSpecular, vec3(0.333)))), under);
	}`],
    ] }) });
};
// Bamboo: pale, its fine grain running along the rod, a node here and there. Its tone is the copy's own colour.
const RODS = Object.freeze({ color: '#ffffff', roughness: 0.58, metalness: 0, shader: Object.freeze({ key: 'tour-vine-bamboo-rod', uniforms: {},
  vertexHead: 'attribute vec4 tourRod;\nvarying vec4 vRod;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvRod = tourRod;\n\t#ifdef USE_INSTANCING\n\t\tvRod.w = float(gl_InstanceID);\n\t#endif']],
  fragmentHead: `varying vec4 vRod;
float rodHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rodNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(rodHash(i), rodHash(i + vec2(1.0, 0.0)), u.x), mix(rodHash(i + vec2(0.0, 1.0)), rodHash(i + vec2(1.0, 1.0)), u.x), u.y); }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	{
		float seed = vRod.w, round_ = atan(vRod.y, vRod.x) * 3.0, px = max(length(vec2(dFdx(vRod.z), dFdy(vRod.z))), 1e-3), near = 1.0 - smoothstep(0.12, 0.45, px);
		float grain = rodNoise(vec2(round_ * 5.5 + seed * 7.0, vRod.z / 38.0 + seed)), fibre = rodNoise(vec2(round_ * 13.0 + seed * 3.0, vRod.z / 24.0 - seed * 2.0)), broad = rodNoise(vec2(round_ * 0.9 + seed * 5.0, vRod.z / 46.0 + seed * 1.7)), streak = rodNoise(vec2(round_ * 2.3 + seed * 11.0, vRod.z / 70.0 + seed * 3.0)), far_ = 1.0 - smoothstep(0.5, 1.3, px);
		// (a node: a few millimetres where the grain crowds and swirls, on about one rod in three)
		float at = (rodHash(vec2(seed, 2.0)) - 0.5) * 100.0, has = step(0.66, rodHash(vec2(seed, 5.0))), knot = has * exp(-pow((vRod.z - at) / 3.4, 2.0)), swirl = rodNoise(vec2(round_ * 4.0 + 2.0 * sin(vRod.z * 0.9), vRod.z * 0.8));
		float dark = 0.36 * (0.5 - grain) * near + 0.6 * smoothstep(0.56, 0.86, fibre) * near + 0.2 * (0.5 - broad) + far_ * (0.34 * smoothstep(0.5, 0.8, streak) - 0.05) + (0.2 + 0.26 * swirl) * knot;
		diffuseColor.rgb *= 1.0 - vec3(0.75, 1.0, 1.45) * dark;
		// (a cut end is paler and shows its fibres as dots)
		diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.02, 0.98, 0.9) * (0.86 + 0.2 * rodNoise(vRod.xy * 4.0)), step(${(BAMBOO.rodLength / 2 - 0.05).toFixed(2)}, abs(vRod.z)));
	}`],
] }) });
export const BAMBOO_LOOKS = Object.freeze({ tube: tubeLook, strip: stripLook, rod: () => RODS });

// ===================================================================================================================
// The parts, for a rig's `procedural` list: the tube, the rods (copies of one) and the strips.
// ===================================================================================================================
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const TONES = ['#d8b78a', '#cda878', '#dcbf95', '#c49b69', '#d1ae80', '#d9ba8e', '#c9a371'].map(linear);
const handOf = ({ x, y, z }) => Math.sign(x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0])) || 1;
const intoSource = (out, count, { origin: [ox, oy, oz], x: [xx, xy, xz], y: [yx, yy, yz], z: [zx, zy, zz], unit }, first = 0) => {
  for (let i = first * 3; i < count * 3; i += 3) {
    const a = out[i] * unit, b = out[i + 1] * unit, c = out[i + 2] * unit;
    out[i] = ox + a * xx + b * yx + c * zx; out[i + 1] = oy + a * xy + b * yy + c * zy; out[i + 2] = oz + a * xz + b * yz + c * zz;
  }
  return out;
};
// A rod about its own z, its ends cut square with a hair of an edge; source units, and its own millimetres for the grain.
function rodGeometry(body, unit) {
  const N = 20, r = body.diameter / 2, h = body.rodLength / 2, rows = [[0, -h], [r - 0.25, -h], [r - 0.25, -h], [r, -h + 0.25], [r, h - 0.25], [r - 0.25, h], [r - 0.25, h], [0, h]];
  const position = new Float32Array(rows.length * N * 3), rod = new Float32Array(rows.length * N * 4), index = [];
  rows.forEach(([a, z], j) => { for (let i = 0; i < N; i++) { const t = (TAU * i) / N, v = j * N + i; position.set([a * Math.cos(t) * unit, a * Math.sin(t) * unit, z * unit], 3 * v); rod.set([a * Math.cos(t), a * Math.sin(t), z, 0], 4 * v); } });
  for (const j of [0, 2, 3, 4, 6]) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), c = a + N, d = b + N; if (j !== 0) index.push(a, b, d); if (j !== 6) index.push(a, d, c); }
  return { position, index: Uint32Array.from(index), attributes: { tourRod: { array: rod, size: 4 } } };
}
// How it lies on the bench and at the tool: { to: [x, z] of its middle, turn: degrees about the upright, tilt: degrees about its own length (+: the `one`
// edge up; -180: on its face), free: the tilt of its other end, past the tool's open end }, in the frame's own millimetres. The rods keep it stiff
// across, so when an edge is lifted to the bar it comes up as a flat slope with its other edge on the bench, and only the cloth outside
// the rods' ends bends, to lie level. Along its length nothing keeps it stiff: past the tool it eases down onto the bench, rod by rod, each still
// straight; and as the raised edge would be the longer way, that end draws round to its side by as much, so both edges keep their length.
const STIFF = 93, BENT = 14, BORDER = 136, THICK = 7.6, STEP = 6, TWIST = [244, 492];
const levelOf = (b) => { const n = Math.floor(b / 180 + 1e-9), f = b / 180 - n; return 180 * (n + smooth((f * 180 - 40) / 100)); };
function sectionAt(tilt) {
  const b = tilt * Math.PI / 180, flat = levelOf(tilt) * Math.PI / 180, k = (flat - b) / BENT, cb = Math.cos(b), sb = Math.sin(b), cf = Math.cos(flat), sf = Math.sin(flat);
  // Beyond the bend the section is straight. Its tip and direction are
  // shared by every vertex on that part of the strip.
  const tip = b + k * BENT, straight = Math.abs(k) < 1e-6;
  const endZ = straight ? (STIFF + BENT) * cb : STIFF * cb + (Math.sin(tip) - sb) / k;
  const endY = straight ? (STIFF + BENT) * sb : STIFF * sb + (cb - Math.cos(tip)) / k;
  const at = (w, out) => {
    const a = Math.abs(w), side = w < 0 ? -1 : 1; let z = a * cb, y = a * sb, way = b;
    if (a >= STIFF + BENT) {
      const r = a - STIFF - BENT;
      z = endZ + r * cf; y = endY + r * sf; way = tip;
    } else if (a > STIFF) {
      way = b + k * (a - STIFF);
      if (!straight) { z = STIFF * cb + (Math.sin(way) - sb) / k; y = STIFF * sb + (cb - Math.cos(way)) / k; }
    }
    out[0] = side * z; out[1] = side * y; out[2] = way; return out;
  };
  const edge = at(BORDER, [0, 0, 0]);
  // Its three straight stretches, each a start and a slope in w: the rods' flat, and past the bend to either side.
  const past = STIFF + BENT, runs = [[-1, endZ - past * cf, endY - past * sf], [1, endZ - past * cf, endY - past * sf]].map(([side, z, y]) => [side * z, cf, side * y, sf, tip]);
  const run = [runs[0], [0, cb, 0, sb, b], runs[1]];
  return { b, at, run, arc: straight ? null : [cb, sb, k], border: edge[0], rim: edge[1], high: mix(1.2, THICK, smooth((Math.abs(cb) - 0.15) / 0.6)) + Math.max(Math.abs(edge[1]), STIFF * Math.abs(sb)) };
}
export function bambooSlab({ to, turn, tilt = 0, free = tilt, rise = 0 }, floor, length) {
  const way = turn * Math.PI / 180, spot = [0, 0, 0], one = [0, 0, 0], two = [0, 0, 0], pre = [0, 0, 0], post = [0, 0, 0], on = [0, 0, 0], FROM = -12, twisted = Math.abs(free - tilt) > 1e-9, count = twisted ? Math.ceil((length + 24) / STEP) + 1 : 1, row = new Array(count);
  const line = (s, base, x, z, heading) => ({ s, base, x, z, heading, c: Math.cos(heading), d: Math.sin(heading) }), middle = (s, base) => line(s, base, to[0] + Math.cos(way) * (s - length / 2), to[1] - Math.sin(way) * (s - length / 2), way);
  if (!twisted) row[0] = middle(length / 2, sectionAt(tilt));
  else {
    const dir = Math.cos(way) > 0 ? 1 : -1, low = Math.sin(tilt * Math.PI / 180) > 0 ? -1 : 1, first = dir > 0 ? 0 : count - 1, place = (i) => FROM + i * STEP; let started = false, lean = NaN, same = null;
    for (let n = 0; n < count; n++) {
      const i = first + dir * n, s = place(i), t = (to[0] + dir * (s - length / 2) - TWIST[0]) / (TWIST[1] - TWIST[0]), leans = mix(tilt, free, t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), base = leans === lean ? same : sectionAt(leans); lean = leans; same = base;
      if (t <= 0 || !started) { row[i] = middle(s, base); started = true; continue; }
      const last = row[i - dir], lift = base.high - low * base.rim - last.base.high + low * last.base.rim, across = 2 * low * base.border, short = STEP - Math.sqrt(Math.max(0.2 * STEP * STEP, STEP * STEP - lift * lift));
      const heading = last.heading + dir * short * across / (across * across + 30 * 30), c = Math.cos((heading + last.heading) / 2), d = Math.sin((heading + last.heading) / 2);
      // (its lower edge runs straight on along the bench)
      const ex = last.x + last.d * low * last.base.border + dir * STEP * c, ez = last.z + last.c * low * last.base.border - dir * STEP * d;
      row[i] = line(s, base, ex - Math.sin(heading) * low * base.border, ez - Math.cos(heading) * low * base.border, heading);
    }
  }
  const put = (from, s, w, up, out) => { from.base.at(w, out); const z = out[0] - Math.sin(out[2]) * up, on = s - from.s; const y = floor + rise + from.base.high + out[1] + Math.cos(out[2]) * up; out[0] = from.x + from.c * on + from.d * z; out[1] = y; out[2] = from.z - from.d * on + from.c * z; return out; };
  // Interpolating the cloth only needs the point on the centre surface.
  // Keep the section angle in the spare slot instead of evaluating it twice.
  function surface(line, w, out) {
    line.base.at(w, out);
    const z = out[0];
    out[3] = out[2];
    out[0] = line.x + line.d * z;
    out[1] = floor + rise + line.base.high + out[1];
    out[2] = line.z + line.c * z;
  }
  // Many places at once, in place ([s, up, w] a point, as a surface's own millimetres are kept). Along one of the section's straight stretches a
  // place is a start and a slope in w, the same for all the points of one ring: worked out once a ring. On the bend each point has its own angle;
  // lines that lie at the same tilt share it.
  function bend(points, from, to) {
    let s = NaN, zone = -1, t = 0, h = 1, g = 1, sin = 0, cos = 1, l0, l1, l2, l3, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0, dx = 0, dy = 0, dz = 0, wx = 0, wy = 0, wz = 0, Z = 0, Y = 0, W = 0;
    const lift = floor + rise, arc = (base, w) => {
      const a = w < 0 ? -w : w, side = w < 0 ? -1 : 1;
      if (!base.arc) { base.at(w, one); Z = one[0]; Y = one[1]; W = one[2]; return; }
      const [cb, sb, k] = base.arc; W = base.b + k * (a - STIFF); Z = side * (STIFF * cb + (Math.sin(W) - sb) / k); Y = side * (STIFF * sb + (cb - Math.cos(W)) / k);
    };
    for (let v = 3 * from; v < 3 * to; v += 3) {
      const along = points[v], up = points[v + 1], w = points[v + 2], here = w <= -STIFF - BENT ? 0 : w >= STIFF + BENT ? 2 : w >= -STIFF && w <= STIFF ? 1 : 3;
      if (along !== s) {
        s = along; zone = -1;
        const f = Math.max(0, Math.min(count - 1 - 1e-9, (s - FROM) / STEP)), i = Math.floor(f); t = f - i; l0 = row[Math.max(0, i - 1)]; l1 = row[i]; l2 = row[i + 1]; l3 = row[Math.min(count - 1, i + 2)]; h = l2.s - l0.s; g = l3.s - l1.s;
        const way = mix(l1.heading, l2.heading, t); sin = Math.sin(way); cos = Math.cos(way);
      }
      let px, py, pz, ox, oy, oz;
      if (here === 3) {
        arc(l1.base, w); const z1 = Z, y1 = Y, w1 = W; if (l0.base !== l1.base) arc(l0.base, w); const z0 = Z, y0 = Y;
        if (l2.base !== l0.base) arc(l2.base, w); const z2 = Z, y2 = Y, w2 = W; if (l3.base !== l2.base) arc(l3.base, w);
        const x1 = l1.x + l1.d * z1, x2 = l2.x + l2.d * z2, u1 = lift + l1.base.high + y1, u2 = lift + l2.base.high + y2, v1 = l1.z + l1.c * z1, v2 = l2.z + l2.c * z2, b = mix(w1, w2, t), cb = Math.cos(b);
        px = mix(x1, x2, t); py = mix(u1, u2, t); pz = mix(v1, v2, t);
        ox = mix((x2 - l0.x - l0.d * z0) / h, (l3.x + l3.d * Z - x1) / g, t); oy = mix((u2 - lift - l0.base.high - y0) / h, (lift + l3.base.high + Y - u1) / g, t); oz = mix((v2 - l0.z - l0.c * z0) / h, (l3.z + l3.c * Z - v1) / g, t);
        wx = sin * cb; wy = Math.sin(b); wz = cos * cb; zone = 3;
      } else {
        if (here !== zone) {
          zone = here;
          const r0 = l0.base.run[here], r1 = l1.base.run[here], r2 = l2.base.run[here], r3 = l3.base.run[here];
          const x1 = l1.x + l1.d * r1[0], x2 = l2.x + l2.d * r2[0], y1 = lift + l1.base.high + r1[2], y2 = lift + l2.base.high + r2[2], z1 = l1.z + l1.c * r1[0], z2 = l2.z + l2.c * r2[0];
          const X1 = l1.d * r1[1], X2 = l2.d * r2[1], Z1 = l1.c * r1[1], Z2 = l2.c * r2[1];
          ax = mix(x1, x2, t); ay = mix(y1, y2, t); az = mix(z1, z2, t); bx = mix(X1, X2, t); by = mix(r1[3], r2[3], t); bz = mix(Z1, Z2, t);
          cx = mix((x2 - l0.x - l0.d * r0[0]) / h, (l3.x + l3.d * r3[0] - x1) / g, t); cy = mix((y2 - lift - l0.base.high - r0[2]) / h, (lift + l3.base.high + r3[2] - y1) / g, t); cz = mix((z2 - l0.z - l0.c * r0[0]) / h, (l3.z + l3.c * r3[0] - z1) / g, t);
          dx = mix((X2 - l0.d * r0[1]) / h, (l3.d * r3[1] - X1) / g, t); dy = mix((r2[3] - r0[3]) / h, (r3[3] - r1[3]) / g, t); dz = mix((Z2 - l0.c * r0[1]) / h, (l3.c * r3[1] - Z1) / g, t);
          const b = mix(r1[4], r2[4], t), cb = Math.cos(b); wx = sin * cb; wy = Math.sin(b); wz = cos * cb;
        }
        px = ax + w * bx; py = ay + w * by; pz = az + w * bz; ox = cx + w * dx; oy = cy + w * dy; oz = cz + w * dz;
      }
      const nx = wz * oy - wy * oz, ny = wx * oz - wz * ox, nz = wy * ox - wx * oy, l = -up / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      points[v] = px + nx * l; points[v + 1] = py + ny * l; points[v + 2] = pz + nz * l;
    }
  }
  return {
    // (a whole surface; as it lies unbent, point by point)
    all(points, from, to) {
      if (twisted) { bend(points, from, to); return; }
      for (let v = 3 * from; v < 3 * to; v += 3) { const spot = this.at(points[v], points[v + 2], points[v + 1]); points[v] = spot[0]; points[v + 1] = spot[1]; points[v + 2] = spot[2]; }
    },
    // A place of the lying body (s along it, w across it, up off its middle surface): [x, y, z].
    at(s, w, up) {
      if (!twisted) return put(row[0], s, w, up, one);
      // (between two of its lines; `up` stands square to the cloth there, which slopes along the body as well as across it)
      const f = Math.max(0, Math.min(count - 1 - 1e-9, (s - FROM) / STEP)), i = Math.floor(f), t = f - i, before = row[Math.max(0, i - 1)], after = row[Math.min(count - 1, i + 2)];
      surface(row[i], w, one); surface(row[i + 1], w, two);
      surface(before, w, pre); surface(after, w, post);
      const h = (row[i + 1].s - before.s), g = (after.s - row[i].s); let l;
      for (let k = 0; k < 3; k++) { on[k] = mix((two[k] - pre[k]) / h, (post[k] - one[k]) / g, t); spot[k] = mix(one[k], two[k], t); }
      // (the way across, a hair to its side)
      const b = mix(one[3], two[3], t), way = mix(row[i].heading, row[i + 1].heading, t), x = Math.sin(way) * Math.cos(b), y = Math.sin(b), z = Math.cos(way) * Math.cos(b);
      const nx = z * on[1] - y * on[2], ny = x * on[2] - z * on[0], nz = y * on[0] - x * on[1]; l = -up / (Math.hypot(nx, ny, nz) || 1);
      spot[0] += nx * l; spot[1] += ny * l; spot[2] += nz * l; return spot;
    },
    // A stiff rod on it, `half` its half length to either side of its middle: its axes along the body, through it and along the rod, and its
    // middle. It goes straight from where its one end lies to where its other end does, whichever way the cloth between them twists.
    rod({ x, y, z, tilt: lean }, half) {
      const e = Math.sin(lean) * half, g = Math.cos(lean) * half, [ax, ay, az] = this.at(x - e, z - g, y), [bx, by, bz] = this.at(x + e, z + g, y), long = Math.hypot(bx - ax, by - ay, bz - az), L = [(bx - ax) / long, (by - ay) / long, (bz - az) / long];
      const [ux, uy, uz] = this.at(x, z, y + 1), [vx, vy, vz] = this.at(x, z, y), out = [ux - vx, uy - vy, uz - vz], on = out[0] * L[0] + out[1] * L[1] + out[2] * L[2], T = out.map((n, k) => n - on * L[k]), l = Math.hypot(...T); for (let k = 0; k < 3; k++) T[k] /= l;
      return { A: [T[1] * L[2] - T[2] * L[1], T[2] * L[0] - T[0] * L[2], T[0] * L[1] - T[1] * L[0]], T, L, place: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2] };
    },
  };
}
// How steep it stands when one edge's band is `high` over the frame's own level, and how far its middle is then from the bar.
export function bambooAtBar(floor, high = 1, seal = BAMBOO.seal) {
  const at = [0, 0, 0], height = (tilt) => { const base = sectionAt(tilt); base.at(seal, at); return floor + base.high + at[1]; };
  let low = 0, most = 60; for (let k = 0; k < 40; k++) { const tilt = (low + most) / 2; if (height(tilt) < high) low = tilt; else most = tilt; }
  height(low); return { tilt: low, far: at[0] };
}
// How the body lies under the bar for each press (as bambooSlab takes it): the edge up on the tool, the half that is not in the jaws past its open
// end, nearly down on the bench.
export function bambooUnder(name, floor, high = 1) {
  const { side, near, over } = EDGE_PRESS[name], { tilt, far } = bambooAtBar(floor, high), up = over ? -side * tilt : side * tilt, level = over ? -180 : 0;
  return { to: [BAR_HALF, far], turn: near ? 0 : 180, tilt: level + up, free: level + 0.1 * up };
}
export function bambooBodyParts({ name = 'tour-vine-bamboo', frame = bodyFrame(), progress, lay = () => null, floor = 0, options } = {}) {
  const body = bambooBody(options), hand = handOf(frame), at = (pose) => progress(pose) ?? 0, stageKey = (pose, names) => { const stage = body.stages(at(pose)); return names.map((key) => stage[key]).join(); };
  const film = (spec) => Object.freeze({ cutMarks: true, beadCoords: 4, cast: true, receive: false, unlined: true, ...spec });
  const { x, y, z, origin, unit } = frame, one = {}, laid = { key: '', slab: null };
  const keyOf = (on) => (on ? `|${on.to[0]},${on.to[1]},${on.turn},${on.tilt || 0},${on.free ?? on.tilt ?? 0},${on.rise || 0}` : ''), layKey = (pose) => keyOf(lay(pose));
  const slabOf = (pose) => { const on = lay(pose); if (!on) return null; const key = keyOf(on); if (laid.key !== key) { laid.key = key; laid.slab = bambooSlab(on, floor, body.length); } return laid.slab; };
  const laidOn = (out, count, pose, first = 0) => {
    slabOf(pose)?.all(out, first, count);
  };
  // Moving a finished surface to the next press changes its placement, not
  // its weave, seal, creases or local shape. Cache one stage per surface.
  function surfaceAt(count, rows, write, stages) {
    let key, local, bead, cut, row = 0;
    function prepare(pose, limit = rows) {
      const next = stageKey(pose, stages);
      if (next !== key) {
        local ??= new Float32Array(count * 3);
        bead ??= new Float32Array(count * 4);
        cut ??= new Float32Array(count * 2);
        key = next;
        row = 0;
      }
      if (row < rows) {
        const end = Math.min(rows, row + limit);
        write(at(pose), local, bead, cut, row, end);
        row = end;
      }
      return row === rows;
    }
    function positions(pose, out, attributes) {
      prepare(pose);
      out.set(local);
      if (attributes) {
        attributes.tourBead.array.set(bead);
        attributes.tourCut.array.set(cut);
      }
      laidOn(out, count, pose);
      return intoSource(out, count, frame);
    }
    return { prepare, positions };
  }
  const lying = new Float64Array(2 * body.rings).fill(NaN), tube = surfaceAt(body.vertices, body.rings, (p, out, bead, cut, start, end) => body.positions(p, out, bead, cut, start, end, lying), ['rods', 'fill']);
  // The four strips are told apart: a press moves the two on its own edge, the laying the front's two. The others keep their points,
  // and while the body lies still only the moved ones are written again.
  const strips = (() => {
    const each = body.stripVertices / 4, keys = ['', '', '', ''], moved = [true, true, true, true], written = { out: null, lay: '', keys: ['', '', '', ''] };
    let local, bead, cut, row = body.stripStations, building = '';
    function prepare(pose, limit = body.stripStations) {
      const stage = body.stages(at(pose)), wanted = keys.map((unused, n4) => body.stripKey(n4, stage)), all = wanted.join('|');
      if (all !== building) {
        local ??= new Float32Array(body.stripVertices * 3); bead ??= new Float32Array(body.stripVertices * 4); cut ??= new Float32Array(body.stripVertices * 2);
        // (one left half built by an earlier call is not done)
        for (let n4 = 0; n4 < 4; n4++) { moved[n4] = wanted[n4] !== keys[n4] || (row < body.stripStations && moved[n4]); keys[n4] = wanted[n4]; }
        building = all; row = 0;
      }
      if (row < body.stripStations) {
        const end = Math.min(body.stripStations, row + limit);
        body.stripPositions(at(pose), local, bead, cut, row, end, moved); row = end;
      }
      return row === body.stripStations;
    }
    function positions(pose, out, attributes) {
      prepare(pose);
      const lay = layKey(pose), again = out !== written.out || lay !== written.lay;
      for (let n4 = 0; n4 < 4; n4++) {
        if (!again && keys[n4] === written.keys[n4]) continue;
        const from = n4 * each, to = from + each;
        out.set(local.subarray(3 * from, 3 * to), 3 * from);
        laidOn(out, to, pose, from); intoSource(out, to, frame, from);
        written.keys[n4] = keys[n4];
      }
      written.out = out; written.lay = lay;
      if (attributes) { attributes.tourBead.array.set(bead); attributes.tourCut.array.set(cut); }
      return out;
    }
    return { prepare, positions };
  })();
  // The material test closes on a fixed view of the filled body. Build that
  // surface a few rings at a time. A seek can always finish it immediately.
  const prepareStep = (pose) => tube.prepare(pose, 6) && strips.prepare(pose, 6);
  return Object.freeze({ body, prepareStep, parts: Object.freeze([
    film({ name, vertices: body.vertices, material: tubeLook(body), index: () => body.index(hand), changed: (pose) => stageKey(pose, ['rods', 'fill']) + layKey(pose), normals: body.joinNormals,
      positions: tube.positions }),
    Object.freeze({ name: `${name}-rods`, instances: 2 * body.rods, instanceColours: true, cast: true, receive: false, unlined: true, material: RODS, build: () => rodGeometry(body, unit), changed: (pose) => stageKey(pose, ['rods', 'fill']) + layKey(pose),
      instancesAt(pose, matrices, colours) {
        const p = at(pose), slab = slabOf(pose); let count = 0;
        for (let k = 0; k < body.rods; k++) for (const face of [1, -1]) {
          const rod = body.rod(k, face, p, one), c = Math.cos(rod.turn) * rod.size, s = Math.sin(rod.turn) * rod.size, ct = Math.cos(rod.tilt), st = Math.sin(rod.tilt), m = 16 * count;
          // (its own axes in the body: along it and through it, turned about itself, and its length across, a little askew; then as the body lies)
          const { A, T, L, place } = slab ? slab.rod(rod, body.rodLength / 2) : { A: [ct, 0, -st], T: [0, 1, 0], L: [st, 0, ct], place: [rod.x, rod.y, rod.z] };
          for (let i = 0; i < 3; i++) {
            const X = A[0] * x[i] + A[1] * y[i] + A[2] * z[i], Y = T[0] * x[i] + T[1] * y[i] + T[2] * z[i], Z = (L[0] * x[i] + L[1] * y[i] + L[2] * z[i]) * hand;
            matrices[m + i] = X * c + Y * s; matrices[m + 4 + i] = Y * c - X * s; matrices[m + 8 + i] = Z;
            matrices[m + 12 + i] = origin[i] + unit * (place[0] * x[i] + place[1] * y[i] + place[2] * z[i]);
          }
          matrices[m + 3] = matrices[m + 7] = matrices[m + 11] = 0; matrices[m + 15] = 1;
          if (colours) { const t = rod.tone * TONES.length, i = Math.floor(t) % TONES.length, light = 0.7 + 0.18 * (t - Math.floor(t)); for (let n = 0; n < 3; n++) colours[3 * count + n] = TONES[i][n] * light; }
          count++;
        }
        return count;
      } }),
    film({ name: `${name}-strips`, vertices: body.stripVertices, material: stripLook(body), index: () => body.stripIndex(hand), changed: (pose) => stageKey(pose, ['strips', ...BAMBOO_PRESSES, 'fill']) + layKey(pose),
      positions: strips.positions }),
  ]) });
}
