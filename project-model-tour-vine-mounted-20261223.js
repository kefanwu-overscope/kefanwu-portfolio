// The three-chamber body on the robot (seven-tours-20261223): its converter, the clear band that holds it on the converter's
// collar, and the body growing out of it by turning inside out at its tip, until its flat end is out. Three-free plain
// arrays, as the bodies' own module; the same progress is the same surface in any order of seeks.
//
// The converter is the project's own CAD (Converter_3partition: a flange like the round one's, a 5 x 10 in funnel, a collar
// 6.25 x 3.5 in outside, 0.39 in corners). What is read from photographs and what is schematic: tools/model-tour/README.md,
// "The vine robot's new tour".
import { chamberBody, FILM_LOOKS } from './project-model-tour-vine-bodies-20261223.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const IN = 25.4, HALF = Math.PI / 2;

// ---- the outlet it goes on (the package's own, source units) ----
// The flange leans with the pail's wall: its back face stands on the gasket's outer face, x at the height z.
export const OUTLET = Object.freeze({ z: 1.3199, back: Object.freeze({ x: -0.7555, z: 0.397 }), lean: -0.0284 });

// ---- the converter ----
// Its own millimetres: x out from the flange's back face, y across, z up; the flange's screw holes are the round one's.
export const COLLAR = Object.freeze({ half: [3.5 * IN / 2, 6.25 * IN / 2], corner: 0.39 * IN, wall: 0.25 * IN, length: 1.5 * IN, tip: 72.4 });
const FLANGE = Object.freeze({ half: [5.94 * IN / 2, 10.94 * IN / 2], corner: 0.5 * IN, thick: 0.2 * IN });
// A rounded rectangle as points round it with their outward normals, `corner` steps to a quarter turn; every one has the same count, so any two join.
const TURN = 9;
function outline([hy, hz], corner, grow = 0) {
  const out = [], c = Math.max(0.01, corner + grow), y = hy + grow - c, z = hz + grow - c;
  for (const [sy, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= TURN; k++) {
    const a = HALF * (from + k / TURN), ny = Math.cos(a), nz = Math.sin(a);
    out.push([sy * y + c * ny, sz * z + c * nz, ny, nz]);
  }
  return out;
}
export function converterGeometry(MM) {
  const position = [], normal = [], index = [], T = FLANGE.thick, L = COLLAR.length, tip = COLLAR.tip, neck = tip - L, W = 0.2 * IN;
  // (how much of the flange's lean a point takes: all of it on the flange, none on the collar, which looks straight out)
  const lean = (x) => 1 - smooth((x - T) / (neck - T));
  const strip = (a, xa, b, xb, axial = null) => {
    const base = position.length / 3, n = a.length;
    for (const [ring, x] of [[a, xa], [b, xb]]) for (let i = 0; i < n; i++) {
      const [y, z, ny, nz] = ring[i];
      // (its slope along x, from the two rings' own distance at this point)
      const run = (b[i][0] - a[i][0]) * ny + (b[i][1] - a[i][1]) * nz, long = xb - xa, l = Math.hypot(run, long) || 1;
      position.push(x, y, z); if (axial !== null) normal.push(axial, 0, 0); else normal.push(-run / l, ny * long / l, nz * long / l);
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(base + i, base + j, base + n + i, base + j, base + n + j, base + n + i); }
  };
  const at = (half, corner, grow = 0) => outline(half, corner, grow), opening = [2.5 * IN, 5 * IN], round = 0.9;
  const out = at(FLANGE.half, FLANGE.corner), inset = at(FLANGE.half, FLANGE.corner, -round), foot = at(opening, 0.35 * IN), inner = at(opening, 0.35 * IN, -W);
  const collar = at(COLLAR.half, COLLAR.corner), bore = at(COLLAR.half, COLLAR.corner, -COLLAR.wall), lip = at(COLLAR.half, COLLAR.corner, -round);
  // The flange: its back, its rim with a small round at the front, its face up to the funnel's foot.
  strip(inner, 0, out, 0, -1); strip(out, 0, out, T - round); strip(out, T - round, inset, T); strip(inset, T, foot, T, 1);
  // The funnel in a few steps (each its own flat walls), easing onto the collar; the collar and its rounded lip; the bore back again.
  strip(foot, T, collar, neck); strip(collar, neck, collar, tip - round); strip(collar, tip - round, lip, tip); strip(lip, tip, bore, tip, 1);
  strip(bore, tip, bore, neck); strip(bore, neck, inner, 0);
  // To source units: x points out along -x, so a triangle keeps its hand by turning once more (x and the order both).
  const P = new Float32Array(position.length), Nn = new Float32Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]], up = OUTLET.z + z * MM;
    P[i] = OUTLET.back.x + OUTLET.lean * mix(OUTLET.z - OUTLET.back.z, up - OUTLET.back.z, lean(x)) - (x + 0.08) * MM; P[i + 1] = y * MM; P[i + 2] = up;
    Nn[i] = -normal[i]; Nn[i + 1] = normal[i + 1]; Nn[i + 2] = normal[i + 2];
  }
  const I = Uint32Array.from(index);
  // (each triangle faces the way its corners' normals do)
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * (Nn[a] + Nn[b] + Nn[c]) + n[1] * (Nn[a + 1] + Nn[b + 1] + Nn[c + 1]) + n[2] * (Nn[a + 2] + Nn[b + 2] + Nn[c + 2]) < 0) { const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; }
  }
  return { position: P, normal: Nn, index: I };
}
// Where the collar ends, on the outlet's axis: the body's own mouth (x 0 of its frame).
export const mouthOf = (MM) => [OUTLET.back.x + OUTLET.lean * (OUTLET.z - OUTLET.back.z) - (COLLAR.tip + 0.08) * MM, 0, OUTLET.z];

// ---- the grown body ----
// Its wall is the finished body (the bodies' module, full), except where it goes over the collar and widens from it; what
// is out stays where it came out, and only the tip moves. There the wall turns in: each point of the section rolls through a
// half circle to the middle line of the lobe it is on, and goes back inside as the tail. Where the finished body narrows to
// its flat end the roll narrows with it, so the end comes out of the tip last, by itself.
export const MOUNT = Object.freeze({ sleeve: 37, over: 0.9, widen: 62, roll: 22, tail: 6, back: 86, slit: 1.7, pleats: 31, pleat: 2.6, set: 90 });
export function mountedChamber(options = {}) {
  const P = { ...MOUNT, ...options }, body = chamberBody(), smoother = chamberBody({ puckers: false }), N = body.columns, L = body.length, B = body.rings, count = body.vertices;
  const rest = new Float32Array(count * 3), note = new Float32Array(count * 4), marks = new Float32Array(count * 2);
  body.positions(1, rest, note, marks);
  // (and without its puckers: they come in behind the tip, once the cloth there is full)
  const smoothed = new Float32Array(count * 3); smoother.positions(1, smoothed);
  // The collar's outline where each column of the loop lies on it: the same length of cloth from the middle of the face.
  const quarter = body.around / 4, hy = COLLAR.half[0] + P.over, hz = COLLAR.half[1] + P.over, r = COLLAR.corner + P.over, flat = hz - r, bend = HALF * r, whole = flat + bend + hy - r, onCollar = new Float32Array(2 * N);
  for (let i = 0; i < N; i++) {
    const turn = Math.atan2(note[4 * i + 2], note[4 * i + 1]), round = Math.abs(turn) * body.around / (2 * Math.PI), front = round <= quarter, u = (front ? round : 2 * quarter - round) * whole / quarter;
    let y, z; if (u <= flat) { z = u; y = hy; } else if (u <= flat + bend) { const a = (u - flat) / r; z = flat + r * Math.sin(a); y = hy - r + r * Math.cos(a); } else { z = hz; y = hy - r - (u - flat - bend); }
    onCollar[2 * i] = y * (front ? 1 : -1); onCollar[2 * i + 1] = z * Math.sign(turn || 1);
  }
  // The wall's rings: over the collar, then the body's own.
  const own = []; for (let j = 0; j < B; j++) own.push(note[4 * j * N]);
  const wall = [-P.sleeve, -P.sleeve / 2, -4, ...own], rings = wall.length, stations = P.roll + P.tail + 1, vertices = (rings + stations) * N, still = new Float32Array(rings * N * 3), dent = new Float32Array(rings * N * 3), crease = new Float32Array(rings);
  for (let j = 0; j < rings; j++) for (let i = 0; i < N; i++) {
    const s = wall[j], from = 3 * (Math.max(0, j - 3) * N + i), to = 3 * (j * N + i), open = smooth((s + 2) / P.widen) ** 0.7;
    // (where the cloth leaves the collar and swells it gathers: short folds along the body, gone where it is full)
    const gather = smooth((s + 3) / 12) * smooth((58 - s) / 44) * Math.min(1, s / 10), fold = 1.5 * gather * Math.sin(i * 0.93 + 2.2 * Math.sin(i * 0.31)) * Math.cos(Math.PI * Math.max(0, s) / 90);
    const y = mix(onCollar[2 * i], smoothed[from + 1], open), z = mix(onCollar[2 * i + 1], smoothed[from + 2], open), l = Math.hypot(y, z) || 1;
    still[to] = j < 3 ? s : smoothed[from]; still[to + 1] = y + y / l * fold; still[to + 2] = z + z / l * fold;
    for (let c = 1; c < 3; c++) dent[to + c] = (rest[from + c] - smoothed[from + c]) * open;
    crease[j] = j < 3 ? 0.15 : note[4 * (j - 3) * N + 3];
  }
  // How far to either side the wall reaches at x.
  const wide = new Float32Array(rings), long = new Float32Array(rings);
  for (let j = 0; j < rings; j++) { long[j] = still[3 * j * N]; for (let i = 0; i < N; i++) wide[j] = Math.max(wide[j], Math.abs(still[3 * (j * N + i) + 2] + dent[3 * (j * N + i) + 2])); }
  const roomAt = (x) => { let j = 1; while (j < rings - 1 && long[j] < x) j += 1; return mix(wide[j - 1], wide[j], clamp01((x - long[j - 1]) / (long[j] - long[j - 1] || 1))); };
  const edge = new Float32Array(N * 3), way = new Float32Array(N * 3), reach = P.sleeve + L;
  let joinFrom = rings - 1;
  return {
    body, vertices, rings, stations, columns: N, length: L, film: reach,
    // (as the bodies' own skins: rings of N joined round)
    index(hand = 1) {
      const R = rings + stations, index = new Uint32Array((R - 1) * N * 6); let k = 0;
      for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; for (const v of hand > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) index[k++] = v; }
      return index;
    },
    // How far the wall is out at g: a short roll at the collar's lip at 0, the whole body at 1.
    outAt: (g) => clamp01(g) * L,
    positions(g, out, bead = null, cut = null) {
      const w = clamp01(g) * L;
      let v = 0;
      const put = (x, y, z) => { out[v++] = x; out[v++] = y; out[v++] = z; };
      const mark = (s, i, wrinkle, shade) => { const k = v / 3 - 1; if (bead) { bead[4 * k] = s; bead[4 * k + 1] = note[4 * i + 1]; bead[4 * k + 2] = note[4 * i + 2]; bead[4 * k + 3] = wrinkle; } if (cut) { cut[2 * k] = shade; cut[2 * k + 1] = 2.999; } };
      // The wall's end, on the finished surface between two of its rings, and which way it runs there.
      let j1 = 1; while (j1 < rings - 1 && wall[j1] < w) j1 += 1;
      const j0 = j1 - 1, t = clamp01((w - wall[j0]) / (wall[j1] - wall[j0]));
      let width = 0, high = 0;
      for (let i = 0; i < N; i++) {
        const a = 3 * (j0 * N + i), b = 3 * (j1 * N + i), d = [0, 1, 2].map((c) => still[b + c] - still[a + c]), l = Math.hypot(...d) || 1;
        for (let c = 0; c < 3; c++) { edge[3 * i + c] = mix(still[a + c], still[b + c], t); way[3 * i + c] = d[c] / l; }
        width = Math.max(width, Math.abs(edge[3 * i + 2])); high = Math.max(high, Math.abs(edge[3 * i + 1]));
      }
      joinFrom = j1;
      const setting = P.set * Math.min(1, (L - w) / P.set);
      for (let j = 0; j < rings; j++) for (let i = 0, full = setting > 0.5 ? smooth((w - wall[j]) / setting) : 1; i < N; i++) {
        const k = 3 * (j * N + i), on = wall[j] < w;
        if (on) put(still[k], still[k + 1] + dent[k + 1] * full, still[k + 2] + dent[k + 2] * full); else put(edge[3 * i], edge[3 * i + 1], edge[3 * i + 2]);
        mark(on ? wall[j] : w, i, mix(crease[j], 0.6, smooth((wall[j] - w + 60) / 60)), 1);
      }
      // The roll, and the tail behind it. (`left`: how much cloth there still is past the wall's end; `slit`: how far out the middle line of the
      // roll goes, less than the wall by about half its height, so that where the body runs flat the roll does too and its corners do not curl)
      const left = L - w, slit = Math.max(8, width - Math.max(1.5, Math.min(33, 0.4 * width) * Math.min(1, high / 34)));
      for (let k = 0; k < stations; k++) for (let i = 0; i < N; i++) {
        const [x0, y0, z0] = [edge[3 * i], edge[3 * i + 1], edge[3 * i + 2]], aim = Math.max(-slit, Math.min(slit, z0)), dy = -y0, dz = aim - z0, far = Math.hypot(dy, dz) || 1e-6, iy = dy / far, iz = dz / far;
        const depth = Math.max(0.05, far - Math.min(P.slit, 0.4 * far)), lean = Math.max(-0.7, Math.min(0.7, Math.atan2(way[3 * i + 1] * iy + way[3 * i + 2] * iz, way[3 * i]))), radius = depth / (1 + Math.cos(lean)), rolled = radius * (Math.PI - lean);
        // (spaced evenly over the half turn, then along the tail)
        const film = Math.min(left, k <= P.roll ? rolled * k / P.roll : rolled + (P.back - 20) * (k - P.roll) / P.tail), f = Math.min(Math.PI, lean + film / radius), behind = Math.max(0, film - rolled);
        const over = radius * (Math.cos(lean) - Math.cos(f)), nx = Math.sin(f), ni = -Math.cos(f);
        // (narrower than the wall it came from, the cloth folds there: a ridge and a sharper valley each)
        const u = i * 2 * Math.PI / N, wave = Math.sin(P.pleats * u + 1.9 * Math.sin(2 * u + 0.6) + 1.3 * Math.sin(5 * u + 2.2) + 0.8 * Math.sin((w + film) / 41)), deep = P.pleat * Math.min(1, depth / 26) * smooth((f - 0.5) / 1.6) * (0.75 + 0.35 * Math.sin(3 * u + 1.1) + 0.2 * Math.sin(7 * u)), d = deep * (wave + 0.22 * wave * wave - 0.11);
        const x = x0 + radius * (nx - Math.sin(lean)) - behind + nx * d, inward = over + ni * d * (f > 3 ? 0.35 : 1);
        // (the flat end is wider than the full body behind it: the cloth on its way out of there is still folded in to fit)
        let across = z0 + iz * inward; const room = f > 1.6 && Math.abs(across) > 60 ? roomAt(x) - 5 : Infinity;
        if (Math.abs(across) > room) across = Math.sign(across) * mix(Math.abs(across), room, smooth((f - 1.6) / 0.9));
        put(x, y0 + iy * inward, across);
        // (little light reaches into the middle, where the cloth comes from)
        mark(w + film, i, 1, mix(1, 0.05, smooth((f - 1.75) / 1.25)) * (1 - 0.8 * smooth(behind / 30)));
      }
      return out;
    },
    // The rings that wait at the wall's end lie on one another: one normal for them and the roll's first ring.
    normals(normal) {
      for (let i = 0; i < N; i++) {
        let x = 0, y = 0, z = 0;
        for (let j = joinFrom; j <= rings; j++) { const k = 3 * (j * N + i); x += normal[k]; y += normal[k + 1]; z += normal[k + 2]; }
        const l = 1 / (Math.hypot(x, y, z) || 1);
        for (let j = joinFrom; j <= rings; j++) { const k = 3 * (j * N + i); normal[k] = x * l; normal[k + 1] = y * l; normal[k + 2] = z * l; }
      }
    },
  };
}
// The band wound over the body's end on the collar: in the photograph pale, glossy and a little creased, one turn on another.
export function bandGeometry() {
  const position = [], color = [], index = [], R = 40, around = 2.4, ring = outline(COLLAR.half, COLLAR.corner, MOUNT.over), points = [];
  // (the collar's outline again, more finely, so that the creases have something to stand on)
  for (let i = 0; i < ring.length; i++) { const [y0, z0, ny0, nz0] = ring[i], [y1, z1, ny1, nz1] = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(y1 - y0, z1 - z0) / around)); for (let k = 0; k < n; k++) { const t = k / n, ny = mix(ny0, ny1, t), nz = mix(nz0, nz1, t), l = Math.hypot(ny, nz); points.push([mix(y0, y1, t), mix(z0, z1, t), ny / l, nz / l]); } }
  const N = points.length;
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
    const u = j / (R - 1), [y, z, ny, nz] = points[i], a = (2 * Math.PI * i) / N, x = -35.4 + 33 * u;
    // (four turns, each a hair over the last, running round at a slant; creases across them)
    const turn = u * 4 + 0.5 * Math.sin(a + 0.7), step = turn - Math.floor(turn), crease = Math.sin(23 * a + 9 * u + 2.1 * Math.sin(5 * a)) * Math.sin(41 * a - 17 * u + 1.3) * (0.5 + 0.5 * Math.sin(7 * a + 11 * u));
    const grow = 1.35 + 0.45 * smooth(step / 0.12) * (1 - 0.6 * step) + 0.2 * crease, edge = Math.min(1, Math.min(u, 1 - u) / 0.03);
    position.push(x, y + ny * mix(0.7, grow, edge), z + nz * mix(0.7, grow, edge));
    // (clear film over the dark cloth and the collar: greyer where it lies close, paler where a turn or a crease stands off)
    const pale = 0.5 + 0.32 * smooth(step / 0.12) * (1 - step) + 0.3 * crease; color.push(mix(0.05, 0.4, pale), mix(0.06, 0.42, pale), mix(0.085, 0.45, pale));
  }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + (i + 1) % N; index.push(p, q, p + N, q, q + N, p + N); }
  return { position, color, index };
}

// ---- the parts, for a rig's `procedural` list ----
// frame: the bodies' own (bodyFrame), its origin at mouthOf(MM). growth(pose): 0 to 1.
export function mountedChamberParts({ name = 'tour-vine-mounted', frame, MM, growth }) {
  const mounted = mountedChamber(), { origin: o, x, y, z, unit: k } = frame;
  const hand = Math.sign(x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0])) || 1;
  const place = (out) => { for (let i = 0; i < out.length; i += 3) { const a = out[i] * k, b = out[i + 1] * k, c = out[i + 2] * k; out[i] = o[0] + a * x[0] + b * y[0] + c * z[0]; out[i + 1] = o[1] + a * x[1] + b * y[1] + c * z[1]; out[i + 2] = o[2] + a * x[2] + b * y[2] + c * z[2]; } return out; };
  // (taut and under the robot's own, dimmer light: charcoal with a broad soft sheen, as on the photograph)
  const look = FILM_LOOKS.chamber(mounted.body, { color: '#1f2124', soft: 0.42, room: 1.7, print: 0.3 }), names = Object.freeze([name, `${name}-converter`, `${name}-band`]);
  return Object.freeze({ mounted, names, has: (part) => names.includes(part), parts: Object.freeze([
    Object.freeze({ name: names[0], vertices: mounted.vertices, material: { ...look, side: undefined }, cutMarks: true, beadCoords: 4, cast: true, receive: false, unlined: true, index: () => mounted.index(hand), changed: (pose) => `${growth(pose)}`,
      positions(pose, out, attributes) { mounted.positions(growth(pose) ?? 0, out, attributes?.tourBead.array, attributes?.tourCut.array); return place(out); }, normals: (array) => mounted.normals(array) }),
    Object.freeze({ name: names[1], material: Object.freeze({ like: 'mat_printed_part_0' }), cast: false, receive: true, build: () => converterGeometry(MM) }),
    Object.freeze({ name: names[2], material: Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.22, metalness: 0 }), cast: true, receive: false, build() {
      const { position, color, index } = bandGeometry(), out = place(Float32Array.from(position)), I = Uint32Array.from(index);
      if (hand < 0) for (let t = 0; t < I.length; t += 3) { const b = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = b; }
      return { position: out, color: Float32Array.from(color), index: I };
    } }),
  ]) });
}
