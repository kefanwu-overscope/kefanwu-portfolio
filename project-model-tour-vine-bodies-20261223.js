// The vine robot's soft bodies for its model tour (2026-12-23): the round one, which grows out of the outlet by turning
// inside out at its tip, and the three-chamber one, which comes together from a loop and two inner sheets and fills.
//
// The fabric is coated on one side: the coated face is glossy, the other matte cloth, and only coated face to coated face
// seals. So which face is which is part of the shape here, not of the paint: every surface's front (its triangles' own
// side) and back are given one finish each, and a seam is only ever where two coated faces lie on one another. The round
// body has its coated face outside; the three-chamber body's loop has it inside.
//
// Plain functions and typed arrays, no three.js: the room tests run this file in Node. A rig takes the parts from
// roundBodyParts() and chamberBodyParts() into its `procedural` list and says, per pose, how far each one is
// (`progress`, 0 to 1); where it stands is its `frame`, and the rig's own transform moves or hides it by name. Nothing
// here keeps a clock: the same progress is always the same surface, in any order of seeks.
//
// A body is written in its own frame: millimetres, x out along the body from the mouth it hangs on, z across (the way a
// flat end lies), y through its thickness. `frame` takes that to the model's source units.
//
// Every vertex knows its own piece of fabric (tourBead: how far along the body it was cut, s in mm, and where round it, as
// a cosine and sine), and the look is worked out per pixel from that. So a mark is on the fabric, not on the shape: it
// stands still on the grown wall, comes forward through the middle at twice the tip's pace, and rolls over the tip.
//
// What is recorded, what is read from the photographs and what is schematic: tools/model-tour/VINE-BODIES-20261223.md.

const TAU = 2 * Math.PI;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
// A repeatable scatter: 0 to 1 from an integer (no Math.random: the folds are the same on every visit).
const scatter = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- a body's place: its own millimetres to source units ----
// origin: where the mouth's centre is; x, y, z: the source directions (units) of the body's own axes; unit: source units
// in a millimetre.
export function bodyFrame({ origin = [0, 0, 0], x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1], unit = 1 } = {}) {
  return Object.freeze({ origin: Object.freeze([...origin]), x: Object.freeze([...x]), y: Object.freeze([...y]), z: Object.freeze([...z]), unit });
}
function toSource(out, count, frame) {
  const { origin: o, x, y, z, unit: k } = frame;
  for (let i = 0; i < count * 3; i += 3) {
    const a = out[i] * k, b = out[i + 1] * k, c = out[i + 2] * k;
    out[i] = o[0] + a * x[0] + b * y[0] + c * z[0]; out[i + 1] = o[1] + a * x[1] + b * y[1] + c * z[1]; out[i + 2] = o[2] + a * x[2] + b * y[2] + c * z[2];
  }
  return out;
}
// (a frame that mirrors turns every triangle over; the index is built for the hand the frame has)
const handOf = ({ x, y, z }) => Math.sign(x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0])) || 1;

// ---- a section of film, a quarter at a time ----
// Film does not stretch, so a section is described by which way it runs at each point along its own length, not by a
// radius: the angle turn(k) in the middle of step k, from the middle of the top (0 across) to the side. Added up along
// steps of a fixed length it gives a section whose length round is always the same, whatever the shape; any mixture of
// two such angles is again a section of the same film. Ends on the middle plane, y 0.
function quarter(steps, turn, y, z) {
  const n = steps.length;
  let across = 0, down = 0;
  z[0] = 0; y[0] = 0;
  for (let k = 0; k < n; k++) { const a = turn[k]; across += Math.cos(a) * steps[k]; down += Math.sin(a) * steps[k]; z[k + 1] = across; y[k + 1] = -down; }
  for (let k = 0; k <= n; k++) y[k] += down;
  return down;
}
// The quarter's points for a whole section of 4 n columns: column i's place in the quarter, and its signs.
function mirrorOf(n) {
  const at = new Uint16Array(4 * n), sy = new Float32Array(4 * n), sz = new Float32Array(4 * n);
  for (let i = 0; i < 4 * n; i++) { const q = Math.floor(i / n), k = i % n; at[i] = q % 2 ? n - k : k; sy[i] = q === 0 || q === 3 ? 1 : -1; sz[i] = q < 2 ? 1 : -1; }
  return { at, sy, sz };
}
// Rings of `columns` points joined round into a skin; closed at the last ring to one more point (its apex) when asked.
function skinIndex(rings, columns, hand, apex = false) {
  const index = new Uint32Array((rings - 1) * columns * 6 + (apex ? columns * 3 : 0));
  let k = 0;
  const put = (a, b, c) => { index[k++] = a; if (hand > 0) { index[k++] = b; index[k++] = c; } else { index[k++] = c; index[k++] = b; } };
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < columns; i++) {
    const a = j * columns + i, b = j * columns + (i + 1) % columns, c = a + columns, d = b + columns;
    put(a, b, c); put(b, d, c);
  }
  if (apex) for (let i = 0; i < columns; i++) put((rings - 1) * columns + i, (rings - 1) * columns + (i + 1) % columns, rings * columns);
  return index;
}

// ===================================================================================================================
// The round body
// ===================================================================================================================
// 105 mm across, the trial log's unloaded height; it is drawn over the published coupler (52.5 mm outside radius) and
// held there by turns of clear line, as in the photograph. `length` is for the picture only: no length is recorded.
// `end`: how much fabric the closed end takes; `grown`: how far through its progress the wall is all out and the end follows.
export const ROUND = Object.freeze({ radius: 52.5, length: 440, sleeve: 38.6, columns: 184, wallStep: 22, rollRings: 32, tailRings: 9, tail: 66, pleats: 21, hole: 0.2, end: 104, grown: 0.78 });

// The rolled tip. Under pressure the film there is folded lengthwise and carries no load round the body, only along it;
// with the drawn-in tail pulling back through the middle, that fixes the outline of the roll: at radius r it has turned
// to the angle f from the axis with sin f = (r^2 - a^2) / (R^2 - a^2), out of the wall (r R, f 90 degrees), foremost at
// r a, and back along the tail. a^2 is the tail's pull over the pressure; 0 is a plain closed dome.
// Gives equal steps along the film from the wall: x forward of the wall's end, r, and the angle's sine and cosine.
const FINE = 160;
export function rollOutline(R, a, least, stations, film, out, tail = 1) {
  const span = R * R - a * a, low = Math.max(-1, (least * least - a * a) / span), end = Math.asin(low), S = new Float64Array(FINE + 1), X = new Float64Array(FINE + 1), F = new Float64Array(FINE + 1);
  // (steps that crowd where the outline nears the axis, so its length there is found as well)
  for (let k = 0; k <= FINE; k++) { const v = 1 - k / FINE; F[k] = end + (Math.PI / 2 - end) * v * v; }
  F[0] = Math.PI / 2;
  for (let k = 1; k <= FINE; k++) {
    const f = (F[k - 1] + F[k]) / 2, r = Math.sqrt(Math.max(a * a + span * Math.sin(f), least * least * 0.25)), step = span / (2 * r) * (F[k - 1] - F[k]);
    S[k] = S[k - 1] + step; X[k] = X[k - 1] + Math.sin(f) * step;
  }
  const total = S[FINE];
  let k = 0;
  for (let i = 0; i < stations; i++) {
    const s = Math.min(film[i], total);
    while (k < FINE - 1 && S[k + 1] < s) k += 1;
    while (k > 0 && S[k] > s) k -= 1;
    const t = S[k + 1] > S[k] ? clamp01((s - S[k]) / (S[k + 1] - S[k])) : 0, f = mix(F[k], F[k + 1], t);
    // (past the outline's end the film runs straight back along the tail, as far as there is a tail, 1 to 0)
    out.x[i] = mix(X[k], X[k + 1], t) - Math.max(0, film[i] - total) * tail;
    out.r[i] = Math.sqrt(Math.max(a * a + span * Math.sin(f), least * least)); out.sin[i] = Math.sin(f); out.cos[i] = Math.cos(f);
  }
  return total;
}

// The folds the film is gathered into where it is narrower than the wall: a wave round the section, deep enough that its
// length is still the wall's (slope amplitude about pi/2 sqrt((R/r)^2 - 1)). No two alike: wide ones beside narrow ones,
// deep beside shallow, wandering slowly along the film.
function foldTable(columns, pleats) {
  const turn = new Float32Array(columns), depth = new Float32Array(columns);
  for (let i = 0; i < columns; i++) {
    const a = TAU * i / columns;
    turn[i] = pleats * a + 1.7 * Math.sin(2 * a + 0.7) + 1.25 * Math.sin(3 * a + 2.9) + 0.8 * Math.sin(5 * a + 4.4) + 0.45 * Math.sin(8 * a + 1.1);
    depth[i] = 0.8 + 0.26 * Math.sin(3 * a + 1.3) + 0.2 * Math.sin(4 * a + 5.1) + 0.16 * Math.sin(7 * a + 2.2);
  }
  return { turn, depth };
}

// The round body's closed end, as its photographs show it from outside: a soft, uneven taper to a blunt nose about a
// third of the body's height, drawn in more on one side than the other, with creases that run slantwise back from the
// nose and one deep tuck across the side some way behind it. How it was closed is not known, so nothing here says: no
// seam, no slit, no flange. The film is what is left of the round body when these broad facets are taken off it, each
// meeting its neighbours over a rounded ridge (their directions x, y, z; how far off the wall's end they pass, mm; how
// round the ridge toward the ones before is, mm). Where a facet runs out into the round body its ridge ends too.
const FACETS = Object.freeze([
  [0.5, 0.86, 0.1, 49.5, 5.5], [0.36, 0.86, -0.36, 51.5, 6], [0.5, -0.86, -0.06, 50, 9], [0.76, -0.64, 0.12, 56, 7],
  [0.36, 0.12, 0.925, 57.5, 6], [0.5, 0.05, -0.865, 57, 6], [0.66, 0.46, 0.59, 59.5, 7.5], [0.68, -0.46, -0.57, 60, 6], [0.7, -0.36, 0.62, 61, 7], [0.7, 0.42, -0.58, 59, 7.5],
  [0.985, 0.12, 0.13, 67.5, 6], [0.985, -0.14, -0.1, 67, 8]]);
// The folds on it: from one place on the film to another (mm past the wall's last ring, mm round from the top's middle
// toward +z), how deep, how wide; a sharp valley between two soft ridges, running out at both ends.
const TUCKS = Object.freeze([
  [22, 44, 27, 128, 9.6, 5], [31, 56, 34, 104, 4.8, 3.8], [11, 60, 13, 96, 3.2, 4.4], [19, -46, 26, -126, 10.5, 5], [28, -58, 32, -102, 5.4, 3.8], [10, -66, 8, -104, 3.4, 4.6],
  [72, 40, 24, 10, 3.4, 4.6], [76, 74, 36, 44, 3.8, 4.4], [70, -34, 27, -6, 3.2, 4.6], [76, -66, 36, -36, 4, 4.4], [72, 120, 32, 144, 3.4, 4.8], [70, -122, 34, -140, 3.6, 4.8], [64, 92, 40, 84, 2.8, 3.6], [62, -96, 39, -82, 3, 3.6], [52, 8, 33, 24, 2.4, 4], [58, -16, 42, -22, 2.2, 3.4]]);
// Every column of film runs from the wall to the nose in its own even steps. Worked out once: x past the wall's end, y, z.
function closedEnd({ R, N, at, end }) {
  const stations = at.length, place = new Float32Array(stations * N * 3), FANS = 72, px = new Float64Array(FANS + 1), pr = new Float64Array(FANS + 1), along = new Float64Array(FANS + 1);
  const least = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  for (let i = 0; i < N; i++) {
    const a = TAU * i / N, cy = Math.cos(a), cz = Math.sin(a);
    for (let k = 0; k <= FANS; k++) {
      const f = Math.PI / 2 * (1 - k / FANS), dx = Math.cos(f), dr = Math.sin(f); let t = dr > 0.02 ? R / dr : 1e6;
      if (k) for (const [nx, ny, nz, d, soft] of FACETS) { const facing = nx * dx + (ny * cy + nz * cz) * dr; if (facing > 1e-3) t = least(t, d / facing, soft); }
      px[k] = t * dx; pr[k] = t * dr; along[k] = k ? along[k - 1] + Math.hypot(px[k] - px[k - 1], pr[k] - pr[k - 1]) : 0;
    }
    let q = 0;
    for (let j = 0; j < stations; j++) {
      const s = Math.min(1, at[j] / end) * along[FANS]; while (q < FANS - 1 && along[q + 1] < s) q += 1;
      const t = clamp01((s - along[q]) / (along[q + 1] - along[q] || 1)), c = 3 * (j * N + i), r = mix(pr[q], pr[q + 1], t);
      place[c] = mix(px[q], px[q + 1], t); place[c + 1] = r * cy; place[c + 2] = r * cz;
    }
  }
  const plain = place.slice(), whole = TAU * R, depth = new Float32Array(stations * N);
  for (let j = 1; j < stations - 1; j++) for (let i = 0; i < N; i++) {
    const u = i * whole / N; let d = 0;
    for (const [s0, u0, s1, u1, deep, wide] of TUCKS) {
      const ds = s1 - s0, du = u1 - u0, long = Math.hypot(ds, du), v = (((u - (u0 + u1) / 2) % whole) + 1.5 * whole) % whole - whole / 2 + du / 2, q = ((at[j] - s0) * ds + v * du) / (long * long); if (q <= 0 || q >= 1) continue;
      // (bowed a little, so that no two run alike)
      const off = Math.abs(((at[j] - s0) * du - v * ds) / long + 0.07 * long * Math.sin(Math.PI * q)) / wide; if (off > 4) continue;
      d -= deep * Math.sin(Math.PI * q) ** 0.8 * (Math.exp(-1.6 * off ** 1.4) - 0.4 * Math.exp(-((off - 1.6) ** 2) * 1.4));
    }
    depth[j * N + i] = d * smooth(at[j] / 8) * smooth((end - 14 - at[j]) / 16);
  }
  // (as soft as the film's own points can carry, so that a fold running slantwise between them has no teeth)
  for (let round = 0; round < 2; round++) {
    const was = depth.slice(); for (let j = 1; j < stations - 1; j++) for (let i = 0; i < N; i++) { let sum = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) sum += was[(j + b) * N + (i + a + N) % N] * (2 - Math.abs(a)) * (2 - Math.abs(b)); depth[j * N + i] = sum / 16; }
  }
  for (let j = 1; j < stations - 1; j++) for (let i = 0; i < N; i++) {
    const d = depth[j * N + i]; if (!d) continue;
    // (in along the surface's own way out, from its neighbours)
    const c = 3 * (j * N + i), n = 3 * (j * N + (i + 1) % N), p = 3 * (j * N + (i + N - 1) % N), f = c + 3 * N, b = c - 3 * N, S = plain;
    const e = [S[n] - S[p], S[n + 1] - S[p + 1], S[n + 2] - S[p + 2]], g = [S[f] - S[b], S[f + 1] - S[b + 1], S[f + 2] - S[b + 2]], o = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = d / (Math.hypot(...o) || 1);
    for (let m = 0; m < 3; m++) place[c + m] += o[m] * l;
  }
  return place;
}

export function roundBody(options = {}) {
  const P = { ...ROUND, ...options }, { radius: R, columns: N, rollRings: K, tailRings: T } = P;
  const L = Math.round(P.length / P.wallStep) * P.wallStep, wallRings = 3 + L / P.wallStep, rings = wallRings + K + T + 1, vertices = rings * N + 1;
  const pull = Math.sqrt((R * R * (1 + P.hole * P.hole)) / 2), least = P.hole * R;
  const cos = new Float32Array(N), sin = new Float32Array(N), folds = foldTable(N, P.pleats);
  // (column 0 is the middle of the top, y; a quarter on is the side, z)
  for (let i = 0; i < N; i++) { cos[i] = Math.cos(TAU * i / N); sin[i] = Math.sin(TAU * i / N); }
  const stations = K + T + 1, film = new Float64Array(stations), ahead = new Float64Array(stations), roll = { x: new Float64Array(stations), r: new Float64Array(stations), sin: new Float64Array(stations), cos: new Float64Array(stations) };
  film.fill(1e6);
  const rolled = rollOutline(R, pull, least, 1, film, roll);
  // How much film the end takes past the wall's last ring: at least what the roll holds.
  const M = L + Math.max(P.end, rolled + 12), wall = new Float64Array(wallRings);
  wall[0] = -P.sleeve; wall[1] = -P.sleeve / 2; for (let j = 2; j < wallRings; j++) wall[j] = (j - 2) * P.wallStep;
  const endAt = new Float64Array(stations);
  for (let k = 0; k < stations; k++) endAt[k] = k <= K ? rolled * k / K : rolled + (M - L - rolled) * (k - K) / T;
  const closed = closedEnd({ R, N, at: endAt, end: M - L });
  // How far the tip stands before the last wall ring while it rolls, and at the end the nose.
  let tipOut = 0, nose = 0; film.set(endAt); rollOutline(R, pull, least, stations, film, roll); for (const x of roll.x) tipOut = Math.max(tipOut, x); for (let c = 0; c < closed.length; c += 3) nose = Math.max(nose, closed[c]);
  const RIM = 8, rounds = new Float32Array(stations * N); for (let k = 0; k < stations * N; k++) rounds[k] = Math.hypot(closed[3 * k + 1], closed[3 * k + 2]);
  // (the film's first stretch lies over the collar it hangs on, held by the line wound round it)
  const over = (s) => 0.7 * (1 - smooth((s + 4) / 8));
  let joinFrom = 0;
  const shapeOf = (g) => {
    g = clamp01(g);
    // The wall's end goes out at one pace (w); then the closed end follows it out (m).
    const w = L * Math.min(1, g / P.grown), m = clamp01((g - P.grown) / (1 - P.grown));
    return { w, m };
  };
  return {
    ...P, length: L, film: M, rings, vertices, wallRings, pull, rolled, shapeOf, coated: 'front',
    index: (hand = 1) => skinIndex(rings, N, hand, true),
    positions(g, out, bead = null, cut = null) {
      const { w, m } = shapeOf(g);
      // The closed end comes out as the rest did, through the middle of the tip. What is already out is where it will stay;
      // the rest is still inside, the same shape turned back from the tip like a glove's finger: every point as far behind
      // the tip as it will be before it. `tip`: where it turns; `wide`: the last pleats of the tail roll out over the rim
      // and are gone before the end itself comes; `opened`: 1 when it is all out.
      const first = tipOut + RIM / 2, tip = first + (nose + RIM + 1 - first) * (1 - (1 - m) ** 1.7), out_ = tip - first, wide = smooth(m / 0.42), opened = smooth(m);
      let v = 0;
      const put = (x, y, z) => { out[v] = x; out[v + 1] = y; out[v + 2] = z; v += 3; };
      const note = (s, i, crease, shade, shut) => { const k = v / 3 - 1; if (bead) { bead[4 * k] = s; bead[4 * k + 1] = cos[i]; bead[4 * k + 2] = sin[i]; bead[4 * k + 3] = crease; } if (cut) { cut[2 * k] = shade; cut[2 * k + 1] = shut; } };
      // The wall: every ring stands where it came out; the ones still to come wait at the wall's end.
      joinFrom = wallRings - 1;
      for (let j = 0; j < wallRings; j++) {
        const s = Math.min(wall[j], w), near = clamp01((w - s) / 70);
        if (wall[j] >= w && j < joinFrom) joinFrom = j;
        for (let i = 0; i < N; i++) {
          const r = R + over(wall[j]);
          put(s, r * cos[i], r * sin[i]); note(s, i, 1 - 0.55 * smooth(near), 1, 1);
        }
      }
      // The roll and the tail behind it; `out_`: how far the tip has gone on past the wall's last ring.
      for (let k = 0; k < stations; k++) { film[k] = k <= K ? rolled * k / K : rolled + Math.min(P.tail, M - w - rolled) * (k - K) / T; ahead[k] = film[k] - out_; }
      if (wide < 1) rollOutline(R, pull, least, stations, ahead, roll);
      for (let k = 0; k < stations; k++) {
        const s = w + film[k], r = roll.r[k], gather = Math.sqrt(Math.max(0, R * R / (r * r) - 1)), depth = Math.min(Math.PI / 2 * gather * r / P.pleats, 0.5 * r) * smooth((R - r) / (0.3 * R) + 0.1) * (1 - wide) ** 1.5, nx = roll.cos[k], nr = roll.sin[k];
        // (how deep in the hole: what light reaches the film there)
        const behind = Math.max(0, roll.x[k] < 0.3 * R && nr < 0 ? (0.3 * R - roll.x[k]) / 30 : 0), shade = 1 / (1 + 3.5 * behind * behind) * mix(1, 0.55, smooth((R * 0.62 - r) / (R * 0.4)));
        const drift = 0.8 * Math.sin(s / 47);
        for (let i = 0; i < N; i++) {
          // (each fold a rounded ridge and a sharper valley)
          const wave = Math.sin(folds.turn[i] + drift * Math.sin(3 * TAU * i / N + s / 60)), d = depth * folds.depth[i] * (wave + 0.22 * wave * wave - 0.11), rr = Math.max(0.6, r + nr * d);
          let x = w + Math.min(film[k], out_) + roll.x[k] + nx * d, y = rr * cos[i], z = rr * sin[i], light = shade;
          if (m > 0) {
            const p = 3 * (k * N + i), over = closed[p] - tip, far = Math.abs(over), inside = smooth((over + RIM) / 22), narrow = 1 - 0.24 * inside, back = L + tip - (far < RIM ? (far * far / RIM + RIM) / 2 : far), depth_ = Math.max(0, over - 4) / 26;
            x = mix(x, back, wide); y = mix(y, closed[p + 1] * narrow, wide); z = mix(z, closed[p + 2] * narrow, wide); light = mix(shade, over > 0 ? 1 / (1 + 2.6 * depth_ * depth_) : 1, wide);
          }
          put(x, y, z); note(s, i, m > 0 ? mix(1, Math.min(1, 0.02 + rounds[k * N + i] / (0.8 * R)), wide) : 1, light, 1 + opened);
        }
      }
      // (what closes the skin)
      { const c = 3 * ((stations - 1) * N), over = closed[c] - tip; put(mix(w + Math.min(film[stations - 1], out_) + roll.x[stations - 1], L + tip - Math.abs(over), wide), 0, 0); note(w + film[stations - 1], 0, 1, mix(0, 1 / (1 + 2.6 * (Math.max(0, over - 4) / 26) ** 2), wide), 1 + opened); }
      return out;
    },
    // The rings waiting at the wall's end lie on one another: they share one normal with the roll's first ring, so no edge
    // runs round the body where the roll begins. The same at the nose, where the columns meet. (Called after the normals of the same surface were worked out.)
    normals(normal) {
      const from = joinFrom, to = wallRings;
      for (let i = 0; i < N; i++) {
        let x = 0, y = 0, z = 0;
        for (let j = from; j <= to; j++) { const k = 3 * (j * N + i); x += normal[k]; y += normal[k + 1]; z += normal[k + 2]; }
        const l = 1 / (Math.hypot(x, y, z) || 1);
        for (let j = from; j <= to; j++) { const k = 3 * (j * N + i); normal[k] = x * l; normal[k + 1] = y * l; normal[k + 2] = z * l; }
      }
      let x = 0, y = 0, z = 0; for (let k = 3 * (rings - 2) * N; k < 3 * (rings - 1) * N; k += 3) { x += normal[k]; y += normal[k + 1]; z += normal[k + 2]; }
      const l = 1 / (Math.hypot(x, y, z) || 1); for (let k = 3 * (rings - 1) * N; k < 3 * vertices; k += 3) { normal[k] = x * l; normal[k + 1] = y * l; normal[k + 2] = z * l; }
    },
  };
}

// ===================================================================================================================
// The bar that seals: its arm's own numbers, for the bodies that are pressed with it and for the tool that is drawn
// ===================================================================================================================
// hinge, up: where the arm turns, millimetres along the jaw from its middle and over its cloth; open: how far it stands up,
// degrees; reach: how far the jaw goes either side of its middle; gap: how thick the work is under it when it is closed. A press is one
// clock, 0 to 1: down, held, up again. A body's shape and its seams follow this clock and nothing else, so that no cloth is joined
// where no bar has been: the tool's arm is drawn from the same numbers.
export const BAR = Object.freeze({ hinge: -264, up: 14, open: 12, reach: 201, gap: 1.7, down: Object.freeze([0, 0.34]), lift: Object.freeze([0.7, 1]), seals: Object.freeze([0.38, 0.62]) });
export const barDown = (u) => smooth((u - BAR.down[0]) / (BAR.down[1] - BAR.down[0])) * (1 - smooth((u - BAR.lift[0]) / (BAR.lift[1] - BAR.lift[0])));
// (how far the jaw stands over its cloth x mm along it: the hinge's end closes first, the knob's end last)
export const barOver = (x, u) => { const a = BAR.open * Math.PI / 180 * (1 - barDown(u)); return BAR.gap + BAR.up * (1 - Math.cos(a)) + (x - BAR.hinge) * Math.sin(a); };
// How far a press has squeezed cloth that lies `loose` thick (half its height) x mm along the jaw, to `flat`: 0 to 1, and it stays.
export const barSqueeze = (x, u, loose, flat) => (u <= 0 ? 0 : clamp01((loose - flat - (barOver(x, Math.min(u, BAR.down[1])) - BAR.gap) / 2) / Math.max(1e-3, loose - flat)));
// The seam itself: joined while the bar is held down, and seen when it lifts.
export const barSealed = (u) => smooth((u - BAR.seals[0]) / (BAR.seals[1] - BAR.seals[0]));
// Work longer than the jaw is pressed in two halves (the owner, 2026-12-24): the tool is open at the end away from its hinge, so with one half
// under the bar the other sticks out there; then the work goes in the other way round, and the second print meets the first. The
// middle of the work lies BAR_HALF along the jaw both times, a little inside the bar's end, so that the two prints run into one another.
export const BAR_LAP = 6, BAR_HALF = BAR.reach - BAR_LAP;
// (whether a place x mm along the jaw is under the bar, and how much of a squeeze there cloth just past the bar's end still feels)
export const underBar = (x) => Math.abs(x) <= BAR.reach + 1e-6;
export const besideBar = (x) => 1 - smooth((Math.abs(x) - BAR.reach) / 18);

// ===================================================================================================================
// The three-chamber body
// ===================================================================================================================
// Recorded: two inner sheets make three chambers; 80 mm high unloaded; the converter it goes on (6.25 x 3.5 in outside).
// The loop goes round the outside of that collar, 478 mm; the photograph shows the two lines of each face a third of the
// flat width apart. Those, with the same pressure in every chamber, give the whole section: each piece of the loop between
// two lines is an arc about the middle plane, 80 mm high in the middle chamber, 66 mm in the outer two, 182 mm wide.
//
// How it holds together follows from the one-sided coating. The loop has its coated face inside. An inner sheet has both
// long edges folded over the same way, like a C, away from its coated face; the folded edges point into the middle
// chamber and lie under the loop, coated to coated. So its coated face looks at the outer chamber and its cloth face at
// the middle one, and the seals are strips beside each line, on the middle chamber's side of it. Flat, a sheet is folded
// double in the outer chamber, cloth to cloth, clear of the seals.
//
// `fold`: how wide a sheet's folded edge is, and with it the pressed band outside. `sealed`: the flat end, pressed wall to
// wall; the lines stop where it begins and the sheets stop `sheetStop` before the body's end, clear of it. `seals`,
// `sealWide`: the bands a bar presses across it, their middles from the cut edge and their width; `tip`: the painted line along that
// edge. `length`: read off the photograph, about 570 mm from the converter to the cut end (its picture's own field of view, the collar's
// and the flat end's known widths), so longer than the bar. `thick`: how thick a cut edge is drawn at the open mouth. `pressed`, `flat`: half the
// thickness of a pressed line and of a pressed end.
export const CHAMBER = Object.freeze({ around: 478, height: 80, length: 570, columns: 144, gap: 13, pressed: 0.82, flat: 0.45, fold: 10, endRun: 104, sealed: 34, seals: Object.freeze([14, 26]), sealWide: 5, tip: 5.5, sheetStop: 48, lay: 0.7, thick: 0.28 });
export function chamberSection({ around = CHAMBER.around, height = CHAMBER.height } = {}) {
  const third = around / 6, side = around / 4, middle = height / 2, beta = third / 2 / middle, seam = middle * Math.cos(beta), run = side - third / 2;
  // (the outer arc: as long as the film outside the seam, starting at the seam's height: r cos(gamma) = seam)
  let low = 0, high = 1.4;
  for (let k = 0; k < 60; k++) { const g = (low + high) / 2; if (run / (Math.PI / 2 + g) * Math.cos(g) > seam) low = g; else high = g; }
  const gamma = (low + high) / 2, outer = run / (Math.PI / 2 + gamma);
  // (barAt: where the bar goes for a line, how far from the middle: along the middle of the band beside it)
  return { third, side, seamAt: third / 2, barAt: third / 2 - CHAMBER.fold / 2, beta, gamma, wall: 2 * seam, outer, middle, width: 2 * (middle * Math.sin(beta) + outer * Math.sin(gamma) + outer) };
}
// What happens when, over the body's one progress p: the open loop comes down to lie loosely flat (`settle`); then the bar's
// presses, each a window that is the bar's own clock (barDown). Along each of the two lines, which joins one inner sheet's two edges to
// the loop, there are two, one for each half of the body: `Far` the half with the closed end, `Near` the mouth's; then two across the far
// end (`first`, `second`). Between them nothing changes. Then, on the robot, it fills (`fill`). Half and half is how it was done; which line, half or end
// goes first is this drawing's choice.
export const CHAMBER_PRESSES = Object.freeze(['oneFar', 'oneNear', 'otherNear', 'otherFar', 'first', 'second']);
const windowsOf = (names, from, to) => Object.fromEntries(names.map((name, k) => [name, Object.freeze([from + (to - from) * k / names.length, from + (to - from) * (k + 1) / names.length].map((v) => Math.round(v * 1e6) / 1e6))]));
export const CHAMBER_STAGES = Object.freeze({ settle: Object.freeze([0, 0.14]), ...windowsOf(CHAMBER_PRESSES, 0.14, 0.8), fill: Object.freeze([0.8, 1]) });
export function chamberStages(p, stages = CHAMBER_STAGES) {
  const at = ([from, to]) => clamp01((clamp01(p) - from) / (to - from)), found = { settle: smooth(at(stages.settle)) };
  for (const name of CHAMBER_PRESSES) found[name] = at(stages[name]); found.fill = at(stages.fill); return found;
}
// The bar's clock at p: which press is on, and how far through it is (0 to 1); null between presses.
export function chamberPress(p, stages = CHAMBER_STAGES) {
  for (const name of CHAMBER_PRESSES) { const [from, to] = stages[name]; if (p > from && p < to) return { name, clock: (p - from) / (to - from) }; }
  return null;
}
// How the body lies under the bar for each press: where its middle is (mm along the jaw, mm out to the front) and how it is turned (degrees; 0: its
// far end toward the open end of the tool). The body's squeezes and seams go by these places and so does the tour that lays it there.
// `one` is the line over z < 0, `other` the one over z > 0; `near` whether the mouth's half is in the jaws. A body no longer than the
// bar (as on the first sample) would need no halves; this one does.
const LINE_PRESS = Object.freeze({ oneFar: { half: 1, near: false }, oneNear: { half: 1, near: true }, otherNear: { half: 0, near: true }, otherFar: { half: 0, near: false } });
export function chamberUnder(name, { length: L = CHAMBER.length, seals = CHAMBER.seals, around = CHAMBER.around, height = CHAMBER.height } = {}) {
  const line = LINE_PRESS[name];
  if (!line) return { to: [0, L / 2 - seals[name === 'first' ? 0 : 1]], turn: 90 };
  const z = chamberSection({ around, height }).barAt * (line.half ? -1 : 1);
  return line.near ? { to: [BAR_HALF, -z], turn: 0 } : { to: [BAR_HALF, z], turn: 180 };
}
// (where a place s mm from the mouth is along the jaw in a line's press)
const alongJaw = (name, s, L) => BAR_HALF + (LINE_PRESS[name].near ? s - L / 2 : L / 2 - s), LINE_HALVES = Object.freeze([['otherNear', 'otherFar'], ['oneNear', 'oneFar']]);
// Where the body's rings are, mm along it: evenly, near enough together to carry the filled body's folds.
function ringPlaces({ length: L, sealed, endRun }) {
  const places = [0], to = (end, step) => { const from = places[places.length - 1], count = Math.max(1, Math.round((end - from) / step)); for (let k = 1; k <= count; k++) places.push(from + (end - from) * k / count); };
  to(L - endRun, 4.8); to(L - sealed, 5); to(L, 9);
  return Float64Array.from(places);
}
export function chamberBody(options = {}) {
  const P = { ...CHAMBER, ...options }, S = chamberSection(P), N = P.columns, n = N / 4, L = P.length, s = ringPlaces(P), rings = s.length, skin = rings * N, vertices = skin + 2 * N;
  // Steps along the quarter, one of its points on the seam line.
  const inside = Math.round(n * S.seamAt / S.side), steps = new Float64Array(n), at = new Float64Array(n + 1), mid = new Float64Array(n);
  for (let k = 0; k < n; k++) { steps[k] = k < inside ? S.seamAt / inside : (S.side - S.seamAt) / (n - inside); mid[k] = at[k] + steps[k] / 2; at[k + 1] = at[k] + steps[k]; }
  const mirror = mirrorOf(n), cos = new Float32Array(N), sin = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const q = Math.floor(i / n), u = q === 0 ? at[i] : q === 1 ? 2 * S.side - at[mirror.at[i]] : q === 2 ? 2 * S.side + at[mirror.at[i]] : 4 * S.side - at[mirror.at[i]];
    cos[i] = Math.cos(TAU * u / P.around); sin[i] = Math.sin(TAU * u / P.around);
  }
  // (a column by its place in the quarter, which half, z over or under 0, and which face, y)
  const columnOf = (k, sy, sz) => (sy > 0 ? (sz > 0 ? k : (N - k) % N) : sz > 0 ? 2 * n - k : 2 * n + k);
  // The full section's own angles: the middle chamber's arc, the outer one's, and the valley between them eased over the
  // few millimetres beside the line.
  const full = new Float64Array(n), band = 4.6;
  for (let k = 0; k < n; k++) {
    const u = mid[k], inner = S.beta * u / S.seamAt, outer = -S.gamma + (Math.PI / 2 + S.gamma) * (u - S.seamAt) / (S.side - S.seamAt);
    full[k] = mix(inner, outer, smooth((u - S.seamAt + band) / (2 * band)));
  }
  // (how high the line stands in it, for the sheets to reach)
  let lineUp = 0; for (let k = inside; k < n; k++) lineUp += Math.sin(full[k]) * steps[k];
  // (a flat loop `high` thick: straight, then round the side)
  const loop = (high, u) => { const bend = Math.PI * high / 4; return u < S.side - bend ? 0 : Math.PI / 2 * (u - S.side + bend) / bend; };
  // Puckers in the filled body, as on its photograph: most of a lobe is smooth, and where the round chambers have more cloth than the
  // straight lines beside them it folds in, in twos and threes: short deep creases across the body, lens-shaped, a sharp ridge between two of
  // them; a ring of them all round where the body comes off its collar, a few over the outer chambers' sides, where they notch the outline, one across
  // the middle chamber, and long slanting ones toward the flat end. Where each is and how deep: chosen after the photograph by eye, not measured.
  const dents = new Float32Array(skin), folds_ = [], plain = P.puckers === false;
  for (const [q, [sy, sz]] of [[1, 1], [1, -1], [-1, 1], [-1, -1]].entries()) {
    // (beside the lines, on either side: how far along, face, half, which side of the line, how deep, how long, half its width at the line, its lean)
    for (let k = 0; k < 7; k++) { const a = scatter(97 * q + 5 * k), b = scatter(97 * q + 5 * k + 1); folds_.push([84 + 58 * k + 40 * a, sy, sz, a > 0.5 ? -1 : 1, 1 + 1.2 * b, 14 + 14 * a, 5, 0.8 * (b - 0.5)]); }
    folds_.push([L - P.endRun + 40 + 6 * q % 11, sy, sz, -1, 6.6, 58, 8.5, 0.55], [L - P.endRun + 48, sy, sz, 1, 3.6, 30, 8, -0.45]);
  }
  for (const [where, sy, sz, way, deep, long, wide, lean] of folds_) for (let j = 0; j < rings; j++) {
    if (Math.abs(s[j] - where) > 70) continue;
    for (let k = 0; k <= n; k++) {
      // (out from the line; past the side the longest ones are gone)
      const over = way * (S.seamAt - at[k]); if (over <= 0 || over >= long) continue;
      const w = (s[j] - where - lean * over) / (wide * (0.8 + 0.9 * over / long)), q = over / long;
      dents[j * N + columnOf(k, sy, sz)] -= deep * smooth(over / (way > 0 ? P.fold + 4 : 9)) * (1 - q) ** 1.4 * 1.5 * (Math.exp(-w * w) - 0.45 * Math.exp(-((Math.abs(w) - 1.7) ** 2)));
    }
  }
  // (each: how far along; how far round from the top's middle, over the side to the underside's; its lean from square across, degrees; half its length;
  // how deep; half its width. The first list is the half over z 0, the second the other, the third the middle chamber's, + toward z)
  const PUCKERS = [[
    [47, 60, -8, 20, 9, 7], [55, 92, 6, 22, 11, 7.2], [46, 132, -5, 22, 10, 7], [54, 176, 9, 21, 8.5, 7],
    [104, 74, -16, 27, 9.5, 7], [124, 80, 4, 33, 12, 7.6], [144, 74, 20, 22, 7.5, 6.8],
    [222, 124, -16, 26, 10.5, 7.2], [243, 130, 3, 32, 13, 7.8], [263, 122, 18, 22, 8.5, 7],
    [322, 72, 12, 25, 8, 7], [342, 66, -8, 20, 6, 6.8], [386, 142, -14, 23, 9, 7.2], [407, 140, 4, 28, 11, 7.4], [427, 136, 20, 19, 7, 6.8],
    [450, 84, 42, 42, 8.4, 9], [128, 190, 8, 24, 8, 7], [302, 194, -10, 25, 9, 7.2], [322, 188, 8, 20, 6.5, 6.8],
  ], [
    [54, 64, 7, 21, 9.5, 7], [46, 100, -7, 22, 10, 7.2], [55, 140, 5, 22, 10, 7], [47, 184, -8, 20, 8, 7],
    [108, 112, -12, 27, 10, 7.2], [129, 108, 7, 32, 12, 7.6], [208, 78, -18, 25, 8.5, 7], [228, 84, 2, 32, 11.6, 7.6], [248, 78, 19, 21, 7, 6.8],
    [302, 64, -8, 21, 7, 6.8], [358, 100, -15, 24, 9, 7.2], [379, 106, 4, 30, 11.4, 7.6], [399, 100, 19, 20, 7, 6.8],
    [456, 80, -40, 40, 8, 8.8], [236, 192, 9, 24, 8, 7], [348, 186, -9, 25, 8.4, 7], [369, 192, 7, 20, 6, 6.8],
  ]], ACROSS = { 1: [[50, 19, 8, 17, 8.4, 6.8], [46, -18, -9, 17, 9, 6.8], [402, -5, -5, 31, 10, 7.6], [424, 4, 9, 22, 6.4, 6.8], [282, 12, 12, 18, 4.8, 6.6]], [-1]: [[47, 16, -8, 17, 8.4, 6.8], [54, -20, 7, 17, 8.4, 6.8], [262, -4, 6, 29, 9, 7.4], [440, 8, -10, 22, 6.2, 6.8]] };
  const pucker = (v, x, r, [s0, r0, turn, long, deep, wide]) => {
    const c = Math.cos(turn * Math.PI / 180), d = Math.sin(turn * Math.PI / 180), q = ((r - r0) * c - (x - s0) * d) / long; if (Math.abs(q) >= 1) return;
    const lens = 1 - q * q, off = Math.abs(((x - s0) * c + (r - r0) * d) / (wide * (0.5 + 0.5 * Math.sqrt(lens))));
    dents[v] -= deep * lens ** 1.15 * (Math.exp(-1.25 * off ** 1.25) - 0.34 * Math.exp(-((off - 1.7) ** 2) * 1.6));
  };
  for (let j = 0; j < rings; j++) for (let k = 0; k <= n; k++) for (const sy of [1, -1]) {
    if (k === n && sy < 0) continue;
    for (const sz of [1, -1]) {
      if (k === 0 && sz < 0) continue;
      const v = j * N + columnOf(k, sy, sz), round = sy > 0 ? at[k] : 2 * S.side - at[k], hold = smooth((Math.abs(at[k] - S.seamAt) - 1) / 9); // (the lines themselves are held by the sheets)
      if (hold <= 0) continue;
      const before = dents[v];
      if (at[k] > S.seamAt) for (const one of PUCKERS[sz > 0 ? 0 : 1]) pucker(v, s[j], round, one); else for (const one of ACROSS[sy]) pucker(v, s[j], sz * at[k], one);
      dents[v] = before + (dents[v] - before) * hold;
    }
  }
  // Lying loosely flat, half its thickness w mm across from the middle, s along: it holds some air, more over the sheets' folds.
  const slackAt = (w, at_) => 2.5 + 0.9 * Math.sin(at_ / 58 + w / 31 + 0.4) + 0.5 * Math.sin(at_ / 23 - w / 17 + 2) + 0.3 * Math.sin(w / 9 + at_ / 41) + 0.7 * smooth((Math.abs(w) - S.seamAt - 6) / 14);
  // The large creases of its upper wall while it lies: a few long soft ridges, the way cloth lies that was rolled up before (where along
  // and across, which way, how long, how high, how wide; mm and degrees). They are there from the first and go only where a bar comes down.
  const crests = new Float32Array(skin);
  for (const [s0, w0, turn, long, high, wide] of [[84, 74, 24, 160, 3.6, 8], [172, -70, -18, 190, 4, 8.6], [286, 84, -32, 140, 3.4, 7.6], [352, -84, 27, 160, 3.8, 8], [236, 4, 62, 74, 2.6, 7.4], [70, -14, -58, 70, 2.4, 7], [404, 20, -40, 100, 2.8, 7.4], [40, -92, 36, 90, 3, 7.4], [204, 52, 78, 120, 2.2, 7], [438, 78, 22, 150, 3.6, 8], [486, -72, -30, 140, 3.6, 8], [330, 8, 70, 80, 2.4, 7]]) {
    const c = Math.cos(turn * Math.PI / 180), d = Math.sin(turn * Math.PI / 180);
    for (let j = 0; j < rings; j++) for (let k = 0; k < n; k++) for (const sz of [1, -1]) {
      if (k === 0 && sz < 0) continue;
      const x = s[j] - s0, z = sz * at[k] - w0, q = (x * c + z * d) / (long / 2); if (Math.abs(q) >= 1) continue;
      const off = (z * c - x * d + 5 * Math.sin(q * 2.6 + s0)) / wide;
      crests[j * N + columnOf(k, 1, sz)] += high * (1 - q * q) ** 1.5 * (Math.exp(-off * off) - 0.28 * Math.exp(-((Math.abs(off) - 1.9) ** 2)));
    }
  }
  // (the hollows beside a ridge are shallow: the inner sheets lie close under the wall)
  for (let v = 0; v < skin; v++) if (crests[v] < -0.3) crests[v] = -0.3;
  // The solved body for one progress, kept so the loop and the sheets of one frame are worked out once. rise: how far each place stands
  // over the bench it lies on, more than from the body's own middle plane (`lying`).
  const kept = { p: NaN, stage: null, at: new Float32Array(skin * 3), out: new Float32Array(skin * 2), crease: new Float32Array(skin), rise: new Float32Array(skin), held: [new Float64Array(rings), new Float64Array(rings)] };
  const turns = [new Float64Array(n), new Float64Array(n)], half = new Float64Array(n + 1), slack = new Float64Array(n), y = [new Float64Array(n + 1), new Float64Array(n + 1)], z = [new Float64Array(n + 1), new Float64Array(n + 1)], X = new Float64Array(N), last = new Float64Array(2 * N), lift = new Float64Array(N), loose = new Float64Array(N);
  const open = S.wall / 2 + P.gap;
  // How far the bar has squeezed a place: along a line (h: 0 the half over z 0), and across the end (e: mm from the cut edge).
  const near = (d, wide) => Math.exp(-(d * d) / (wide * wide));
  const lineAt = (stage, h, at_, free) => { let open_ = 1; for (const name of LINE_HALVES[h]) { const x = alongJaw(name, at_, L); if (stage[name] > 0) open_ *= 1 - besideBar(x) * barSqueeze(x, stage[name], free, P.pressed); } return 1 - open_; };
  // (how much of a crease `high` over a line's place is left there by the bar, which it cannot stand higher than, now or afterwards)
  const leaves = (stage, h, at_, high, under) => { let left = high; for (const name of LINE_HALVES[h]) if (stage[name] > 0) { const x = alongJaw(name, at_, L), room = Math.max(0, barOver(x, Math.min(stage[name], BAR.down[1])) - BAR.gap + 2 * P.pressed - under); if (left > room) left = mix(left, room, besideBar(x)); } return left; };
  // (the seam of a line there: where a bar has been held down, and nowhere past its end)
  const sealedAt = (stage, h, at_) => { let most = 0; for (const name of LINE_HALVES[h]) if (underBar(alongJaw(name, at_, L))) most = Math.max(most, barSealed(stage[name])); return most; };
  const endAt = (stage, e, w, free) => { let most = 0; P.seals.forEach((seal, k) => { most = 1 - (1 - most) * (1 - barSqueeze(w, k ? stage.second : stage.first, free, P.flat) * near(e - seal, e < seal ? 26 : 9)); }); return most; }; // (the short flap past a seam lies nearly shut)
  function solve(p) {
    p = clamp01(p); if (kept.p === p) return kept;
    const stage = chamberStages(p, P.stages || CHAMBER_STAGES), settle = stage.settle;
    kept.p = p; kept.stage = stage; X.fill(0);
    for (let j = 0; j < rings; j++) {
      const along = s[j] / L, ending = 1 - (L - P.sealed - s[j]) / (P.endRun - P.sealed), e = L - s[j], line = [0, 1].map((h) => lineAt(stage, h, s[j], slackAt(h ? -S.seamAt : S.seamAt, s[j])));
      const end = clamp01(s[j] >= L - P.sealed ? 1 : ending <= 0 ? 0 : ending * ending * (1.35 - 0.35 * ending)), f = smooth((1.15 * stage.fill - 0.25 * along) / 0.9), top = [0, 0];
      // Open: each half by itself, from its side in to the line: how thick its side lies is found from how high its line has to be,
      // clear of the inner sheet.
      for (let h = 0; h < 2; h++) {
        const turn = turns[h];
        if (settle < 1) {
          const hang = 0.15 + 0.06 * Math.sin(s[j] / 61 + 0.6 + h) + 0.05 * Math.sin(s[j] / 27 + 2 * h), limp = 0.06 + 0.07 * Math.exp(-s[j] / 70);
          for (let k = 0; k < n; k++) {
            const u = mid[k], over = (u - S.seamAt) / (S.side - S.seamAt - 14);
            slack[k] = (u < S.seamAt ? -Math.sin(Math.PI * u / S.seamAt) : over < 1 ? 0.8 * Math.sin(Math.PI * over) : 0) * hang + limp * (Math.sin(u / 8.3 + 1.7 * Math.sin(s[j] / 41 + h) + 2.1 * h) + 0.7 * Math.sin(u / 4.6 - s[j] / 33 + 3.4 * h));
          }
          let thick = 2 * open;
          for (let round = 0; round < 6; round++) { let down = 0; for (let k = inside; k < n; k++) down += Math.sin(loop(thick, mid[k]) + slack[k]) * steps[k]; thick = Math.max(4, thick + 2 * (open - down)); }
          for (let k = 0; k < n; k++) turn[k] = loop(thick, mid[k]) + slack[k];
        }
        if (settle > 0) {
          // (lying: its thickness from place to place, squeezed where a bar has been, round at the side; and from that the way it runs)
          for (let k = 0; k <= n; k++) {
            const w = h ? -at[k] : at[k], free = slackAt(w, s[j]), q = S.side - at[k];
            let v = P.pressed + (free - P.pressed) * (1 - line[h] * near(at[k] - S.barAt, 14)); const shut = e < 60 ? endAt(stage, e, w, free) : 0; v = P.flat + (v - P.flat) * (1 - shut);
            half[k] = v * Math.sin(Math.PI / 2 * Math.min(1, q / (1.6 * v))); // (1.6: no steeper than the cloth can run)
          }
          for (let k = 0; k < n; k++) { const a = Math.asin(Math.max(-0.99, Math.min(0.99, (half[k] - half[k + 1]) / steps[k]))); turn[k] = settle < 1 ? mix(turn[k], a, settle) : a; }
        }
        let down = 0; for (let k = 0; k < n; k++) down += Math.sin(turn[k]) * steps[k]; top[h] = down;
      }
      // (and the piece between the two lines leans from one to the other)
      for (let round = 0; round < 2; round++) {
        const lean = (top[1] - top[0]) / (2 * S.seamAt); if (Math.abs(lean) < 1e-7) break;
        for (let h = 0; h < 2; h++) { let down = 0; for (let k = 0; k < n; k++) { if (k < inside) turns[h][k] += h ? -lean : lean; down += Math.sin(turns[h][k]) * steps[k]; } top[h] = down; }
      }
      for (let h = 0; h < 2; h++) {
        if (f > 0) for (let k = 0; k < n; k++) turns[h][k] = mix(turns[h][k], mix(full[k], loop(1.4, mid[k]), end), f);
        quarter(steps, turns[h], y[h], z[h]);
      }
      y[0][0] = y[1][0] = (y[0][0] + y[1][0]) / 2;
      const ds = j ? s[j] - s[j - 1] : 0, puff = f * (1 - end) ** 0.7, thin = 1 - 0.72 * f * end ** 6;
      let mean = 0, high = 0;
      for (let i = 0; i < N; i++) {
        const k = mirror.at[i], h = mirror.sz[i] > 0 ? 0 : 1, up = Math.max(y[h][k] * thin, k === n ? 0 : 0.19), yy = up * mirror.sy[i], zz = z[h][k] * mirror.sz[i];
        if (j) { const dy = yy - last[2 * i], dz = zz - last[2 * i + 1]; X[i] += Math.sqrt(Math.max(ds * ds - dy * dy - dz * dz, 0.09 * ds * ds)); }
        last[2 * i] = yy; last[2 * i + 1] = zz; mean += X[i] / N; if (up > high) high = up;
        // (standing open, the whole of it sags and lifts a little, both walls together)
        loose[i] = (1 - settle) * (1 - f) * (0.9 * Math.sin(zz / 27 + s[j] / 52 + 0.8) + 0.5 * Math.sin(zz / 11.5 - s[j] / 31));
      }
      // (each column of fabric keeps its own length, so a slope draws the end in; neighbours share the difference)
      for (let i = 0; i < N; i++) { let sum = 0; for (let k = -6; k <= 6; k++) sum += X[(i + k + N) % N]; lift[i] = mix(sum / 13, mean, 0.3); }
      // (lying, its sides are not cut with a ruler)
      const stray = settle * (1 - f) * (1.6 * Math.sin(s[j] / 63 + 0.6) + 0.9 * Math.sin(s[j] / 26 + 2));
      for (let i = 0; i < N; i++) {
        const v = j * N + i, k = mirror.at[i], h = mirror.sz[i] > 0 ? 0 : 1, turn = turns[h], a = k === 0 ? (turns[0][0] - turns[1][0]) / 2 * mirror.sz[i] : k === n ? Math.PI / 2 : (turn[k - 1] + turn[k]) / 2, d = plain ? 0 : dents[v] * puff;
        const ny = Math.cos(a) * mirror.sy[i], nz = Math.sin(a) * mirror.sz[i], w = mirror.sz[i] * at[k];
        kept.at[3 * v] = lift[i]; kept.at[3 * v + 1] = last[2 * i] + loose[i] + ny * d; kept.at[3 * v + 2] = last[2 * i + 1] + nz * d + stray * smooth((at[k] - 52) / 50) * (h ? 0.8 : 1); kept.out[2 * v] = ny; kept.out[2 * v + 1] = nz;
        kept.crease[v] = mix(mix(0.12, 0.5, settle), 1, puff);
        if (P.lying) {
          // (on the bench its lower wall lies on it, and what thickness it has stands up from there, with the upper wall's creases)
          const calm = settle * (1 - f), up = Math.abs(last[2 * i]), press = crests[v] ? (e < 60 ? 1 - endAt(stage, e, w, 3) : 1) * smooth((e - 4) / 40 + 0.35) : 0;
          // (a crease under the bar of a line is as high as the bar leaves it, no higher)
          const crease = press && crests[v] > 0 ? mix(crests[v], leaves(stage, h, s[j], crests[v], 2 * up), near(at[k] - S.barAt, 16)) : crests[v];
          kept.rise[v] = (1 - f) * mix(high + 1.4, up, settle) + calm * crease * press;
        }
      }
      for (const h of [0, 1]) kept.held[h][j] = sealedAt(stage, h, s[j]);
    }
    return kept;
  }
  // An inner sheet: a strip as high as the filled body's lines stand apart, with a folded edge above and below. Across
  // it (mm): the upper edge, the fold, down, the fold, the lower edge. Its front is its coated face, on the outer
  // chamber's side; free, it stands like a C; held, its edges lie on the loop's own surface, `lay` under it.
  const tall = 2 * (lineUp - P.lay), sheetRings = [0]; for (let j = 1; s[j] <= L - P.sheetStop; j++) if (s[j] - s[sheetRings[sheetRings.length - 1]] > 8 || s[j + 1] > L - P.sheetStop) sheetRings.push(j);
  const across = [0, P.fold / 3, 0.6 * P.fold, P.fold - 2.4, P.fold - 1, P.fold]; for (const q of [1.1, 2.6, 5, 9, 14]) across.push(P.fold + q); across.push(P.fold + tall / 2);
  for (let k = across.length - 2, whole = 2 * P.fold + tall; k >= 0; k--) across.push(whole - across[k]);
  const A = across.length, sheetVertices = 2 * (sheetRings.length + 2) * A, reach = 2 * P.fold + tall;
  const spot = [0, 0, 0], flat_ = new Float64Array(3 * A), SOFTLY = [[-2, 0.1], [-1, 0.24], [0, 0.32], [1, 0.24], [2, 0.1]];
  // (the loop's place and its outward side `u` mm from the line toward the middle, at ring j)
  const under = (now, j, h, sy, u) => {
    const f = Math.max(0, Math.min(inside - 1e-6, (S.seamAt - u) / steps[0])), a = j * N + columnOf(Math.floor(f), sy, h ? -1 : 1), b = j * N + columnOf(Math.floor(f) + 1, sy, h ? -1 : 1), t = f - Math.floor(f);
    const ny = mix(now.out[2 * a], now.out[2 * b], t), nz = mix(now.out[2 * a + 1], now.out[2 * b + 1], t), l = P.lay / (Math.hypot(ny, nz) || 1);
    spot[0] = mix(now.at[3 * a], now.at[3 * b], t); spot[1] = mix(now.at[3 * a + 1], now.at[3 * b + 1], t) - ny * l; spot[2] = mix(now.at[3 * a + 2], now.at[3 * b + 2], t) - nz * l;
    return spot;
  };
  return {
    ...P, section: S, rings, vertices, places: s, sheetVertices, sheetRings, across, columnSeam: inside, coated: 'back', stages: (p) => chamberStages(p, P.stages || CHAMBER_STAGES), solve,
    // (the skin, and at the mouth the cut edge's own thickness, turned to the mouth)
    index(hand = 1) {
      const body = skinIndex(rings, N, hand), rim = skinIndex(2, N, -hand), index = new Uint32Array(body.length + rim.length);
      index.set(body); for (let k = 0; k < rim.length; k++) index[body.length + k] = rim[k] + skin;
      return index;
    },
    positions(p, out, bead = null, cut = null) {
      const now = solve(p), shut = barSealed(now.stage.first) + barSealed(now.stage.second);
      out.set(now.at); if (P.lying) for (let v = 0; v < skin; v++) out[3 * v + 1] += now.rise[v];
      for (let i = 0; i < N; i++) for (let r = 0; r < 2; r++) { const v = 3 * (skin + r * N + i); out[v] = out[3 * i]; out[v + 1] = out[3 * i + 1] - r * P.thick * now.out[2 * i]; out[v + 2] = out[3 * i + 2] - r * P.thick * now.out[2 * i + 1]; }
      for (let j = 0; j < rings + 2; j++) for (let i = 0; i < N; i++) {
        const v = j * N + i;
        // (a cut edge is marked by a place before the fabric's start)
        if (bead) { bead[4 * v] = j < rings ? s[j] : -9; bead[4 * v + 1] = cos[i]; bead[4 * v + 2] = sin[i]; bead[4 * v + 3] = j < rings ? now.crease[v] : 0; }
        // (a band stands where its line has been pressed; 1 more for each press across the closed end)
        if (cut) { cut[2 * v] = 1; cut[2 * v + 1] = j < rings ? now.held[mirror.sz[i] > 0 ? 0 : 1][j] * 0.999 + shut : 0; }
      }
      return out;
    },
    sheetIndex(hand = 1) {
      const R = sheetRings.length, index = new Uint32Array(2 * R * (A - 1) * 6);
      let k = 0;
      for (let h = 0; h < 2; h++) {
        const from = h * (R + 2) * A, way = h ? -hand : hand;
        for (let j = 0; j < R + 1; j++) {
          if (j === R - 1) continue;
          // (the last two rows are the mouth's cut edge, turned the other way)
          const turn = j < R ? way : -way;
          for (let i = 0; i < A - 1; i++) { const a = from + j * A + i, b = a + 1, c = a + A, d = c + 1; for (const v of turn > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) index[k++] = v; }
        }
      }
      return index;
    },
    sheetPositions(p, out, bead = null, cut = null) {
      const now = solve(p), R = sheetRings.length;
      // (how far the loop's own lying lifts what is under it, u mm from the middle)
      const riseAt = (j, sz, u) => { const f = Math.max(0, Math.min(n - 1e-6, u < S.seamAt ? u / steps[0] : inside + (u - S.seamAt) / steps[n - 1])), a = Math.floor(f), r = (k) => { const v = j * N + columnOf(k, -1, sz); return now.rise[v]; }; return mix(r(a), r(a + 1), f - a); };
      for (let h = 0; h < 2; h++) {
        const sz = h ? -1 : 1, base = h * (R + 2) * A;
        for (let r = 0; r < R; r++) {
          const j = sheetRings[r], row = base + r * A;
          under(now, j, h, 1, 0); const x0 = spot[0], z0 = spot[2], free = Math.max(0, spot[1] - tall / 2), high = Math.min(tall / 2, spot[1]);
          // (how far the loop has come: 0 clear of the edge, 1 on it; and the web's bow, eased in so that it does not snap)
          const on = 1 - smooth(free / 7), droop = 0.36 + 0.2 * Math.sin(s[j] / 43 + 2 * h) + 0.1 * Math.sin(s[j] / 17 + h), spare = Math.sqrt(Math.max(0, tall * tall - 4 * high * high)), bow = 0.46 * spare * smooth(spare / 42);
          // (free, it is only film: it leans, bows and waves along its length, its folds are soft and its edges hang; as the loop
          // comes down on it that goes, and the folds lie flat between the two)
          const lean = (1 - on) * (4.5 * Math.sin(s[j] / 66 + 1.1 + 2.4 * h) + 1.6 * Math.sin(s[j] / 24 + h)), wave = (1 - on) * (4.2 + 3.4 * Math.sin(s[j] / 51 + 0.5 + 1.9 * h) + 1.3 * Math.sin(s[j] / 19 + 2 * h));
          for (let i = 0; i < A; i++) {
            const u = across[i], edge = u <= P.fold ? 1 : u >= P.fold + tall ? -1 : 0, v = 3 * (row + i);
            if (edge) {
              const q = edge > 0 ? P.fold - u : u - P.fold - tall, curl = droop * (0.3 + 0.9 * q / P.fold) + (edge < 0 ? 0.12 * Math.sin(s[j] / 29) : 0);
              under(now, j, h, edge, 0); const y1 = spot[1], z1 = spot[2]; under(now, j, h, edge, q);
              out[v] = spot[0]; out[v + 1] = edge * high + mix(-edge * Math.sin(curl) * q, spot[1] - y1, on); out[v + 2] = z0 + edge * lean + mix(-sz * Math.cos(curl) * q, spot[2] - z1, on);
              if (P.lying) out[v + 1] += riseAt(j, sz, S.seamAt - q);
            } else {
              const q = (u - P.fold) / tall, yy = high * (1 - 2 * q), way = (bow + wave) * Math.sin(Math.PI * q) + (1 - on) * 1.4 * Math.sin(TAU * q + s[j] / 37 + h);
              out[v] = x0; out[v + 1] = yy; out[v + 2] = z0 + (1 - 2 * q) * lean + sz * way;
              // (folded flat, it stays between the loop's two walls)
              if (way > 0.5) { const f = Math.min(n - 1, inside + way / (steps[n - 1])), a = Math.floor(f), t = f - a, c0 = 3 * (j * N + columnOf(a, 1, sz)), c1 = 3 * (j * N + columnOf(a + 1, 1, sz)), most = Math.max(0.15, mix(now.at[c0 + 1], now.at[c1 + 1], t) - P.lay); if (Math.abs(yy) > most) out[v + 1] = Math.sign(yy) * most; }
              if (P.lying) out[v + 1] += riseAt(j, sz, S.seamAt + Math.max(0, way));
            }
          }
        }
        // (the folds, as round as loose film's: each place is the mean of the sheet a few millimetres either side of it)
        for (let r = 0; r < R; r++) {
          const row = 3 * (base + r * A), on = 1 - smooth(Math.max(0, now.at[3 * (sheetRings[r] * N + columnOf(inside, 1, sz)) + 1] - P.lay - tall / 2) / 7), wide = 3.4 * (1 - on); if (wide < 0.05) continue;
          for (let i = 0; i < 3 * A; i++) flat_[i] = out[row + i];
          for (let i = 1; i < A - 1; i++) {
            const reach_ = Math.min(wide, across[i] / 2, (across[A - 1] - across[i]) / 2);
            for (let d = 1; d < 3; d++) { let sum = 0; for (const [step, share] of SOFTLY) { const u = across[i] + step * reach_; let k = i; while (k > 0 && across[k] > u) k -= 1; while (k < A - 2 && across[k + 1] < u) k += 1; sum += share * mix(flat_[3 * k + d], flat_[3 * k + 3 + d], (u - across[k]) / (across[k + 1] - across[k])); } out[row + 3 * i + d] = sum; }
          }
        }
        // (the mouth's cut edge: the first row again, and once more a little toward the cloth face)
        for (let i = 0; i < A; i++) {
          const v = 3 * (base + i), a = 3 * (base + Math.max(0, i - 1)), b = 3 * (base + Math.min(A - 1, i + 1)), dy = out[b + 1] - out[a + 1], dz = out[b + 2] - out[a + 2], l = P.thick / (Math.hypot(dy, dz) || 1);
          for (let r = 0; r < 2; r++) { const w = 3 * (base + (R + r) * A + i); out[w] = out[v]; out[w + 1] = out[v + 1] - r * sz * dz * l; out[w + 2] = out[v + 2] + r * sz * dy * l; }
        }
        for (let r = 0; r < R + 2; r++) for (let i = 0; i < A; i++) {
          const v = base + r * A + i, a = TAU * across[i] / P.around;
          if (bead) { bead[4 * v] = r < R ? s[sheetRings[r]] : -9; bead[4 * v + 1] = Math.cos(a); bead[4 * v + 2] = Math.sin(a); bead[4 * v + 3] = 0.3; }
          if (cut) { cut[2 * v] = 1; cut[2 * v + 1] = 0; }
        }
      }
      return out;
    },
    sheetWide: reach,
  };
}

// ===================================================================================================================
// The fabric's look: one finish for each face
// ===================================================================================================================
// The coated face is near-black and glossy, the other is dark matte cloth with a fine weave. A black thing on a white page
// is drawn by what it mirrors, so the fabric carries its own studio: a long soft light above it, the white page behind it
// along its edges, and the dark of the room in front. The gloss is the studio seen sharply, the cloth the same seen very
// softly. Which face a pixel is on is the triangle's own side (uFilmFace.w: 1 when the front is the coated one, -1 when
// the back is), so a face can never show the other's finish. Per pixel from the fabric's own place, no pictures to load.
// Marks, lines and weave are as wide as a screen's pixel sees them, so they do not shimmer when they are small.
const HEAD = `
attribute vec4 tourBead;
attribute vec2 tourCut;
varying vec4 vFilm;
varying vec2 vFilmCut;`;
const FILM = `
varying vec4 vFilm;
varying vec2 vFilmCut;
uniform vec4 uFilmSize;
uniform vec4 uFilmFace;
uniform vec4 uFilmFinish;
uniform vec4 uFilmCloth;
uniform vec4 uFilmLight;
uniform vec4 uFilmSeam;
uniform vec4 uFilmTip;
float filmHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// (noise on the fabric, its second place wrapping round the body every \`wrap\` cells: its value and its two slopes)
vec3 filmNoise(vec2 p, float wrap) {
	vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
	float r0 = mod(i.y, wrap), r1 = mod(i.y + 1.0, wrap), a = filmHash(vec2(i.x, r0)), b = filmHash(vec2(i.x + 1.0, r0)), c = filmHash(vec2(i.x, r1)), d = filmHash(vec2(i.x + 1.0, r1)), k = a - b - c + d;
	return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x));
}
// (the same in cells \`along\` mm by about \`round_\` mm; slopes a millimetre)
vec3 filmField(vec2 at, float along, float round_) { float cells = floor(uFilmSize.x / round_); vec2 k = vec2(1.0 / along, cells / uFilmSize.x); return filmNoise(at * k, cells) * vec3(1.0, k); }
// (how much of a pixel p wide lies within h of a line it is d from)
float filmLine(float d, float h, float p) { p = max(p, 1e-4); return max(0.0, (clamp(d + 0.5 * p, -h, h) - clamp(d - 0.5 * p, -h, h)) / p); }
float filmFrom(float u, float at) { return abs(mod(u - at + 0.5 * uFilmSize.x, uFilmSize.x) - 0.5 * uFilmSize.x); }
// (how far round from the seam line, mm: over 0 on the middle chamber's side of it)
float filmSeamGap(float u) { return uFilmSeam.x - (0.25 * uFilmSize.x - abs(filmFrom(u, 0.0) - 0.25 * uFilmSize.x)); }
// A crease from one noise: a ridge along the middle of its cells with a rounded top, \`soft\` wide; its slopes.
vec2 filmCrease(vec2 at, float along, float round_, float shift, vec3 wander, float bend, float soft, float power) {
	vec3 a = filmField(at + vec2(shift + bend * wander.x, 0.0), along, round_);
	float q = 2.0 * a.x - 1.0, root = sqrt(q * q + soft), ridge = max(1.0 - root, 0.0);
	return -2.0 * q / root * pow(ridge, power) * (a.yz + bend * a.y * wander.yz);
}
// How a film's creases tilt it, all together: the slow unevenness, the ridges across the body, and shorter ones by a seam.
// (Not used here: the bamboo body's module takes this head for its own two faces and draws its creases with it.)
vec2 filmSlope(vec2 at, float crease, float held) {
	float near = exp(-abs(filmSeamGap(at.y)) / max(uFilmSeam.y, 1.0)) * held;
	vec3 wander = filmField(at, 34.0, 40.0), sway = filmField(at + vec2(17.0, 0.0), 58.0, 62.0);
	vec3 a = filmField(at + vec2(7.0 * wander.x, 0.0), 7.5, 30.0), b = filmField(at + vec2(130.0 - 9.0 * wander.x, 0.0), 16.0, 44.0), c = filmField(at + vec2(40.0 + 3.0 * wander.x, 0.0), 5.6, 19.0);
	vec3 q = 2.0 * vec3(a.x, b.x, c.x) - 1.0, root = sqrt(q * q + uFilmSeam.w), ridge = 1.0 - root, fall = -2.0 * q / root * crease;
	fall *= vec3(0.44 * uFilmFinish.w * abs(ridge.x), 1.65 * uFilmFinish.w * (0.45 + 0.55 * near) * ridge.y * ridge.y, 2.0 * uFilmSeam.z * near * abs(ridge.z));
	return uFilmFinish.z * sway.yz + fall.x * (a.yz + 7.0 * a.y * wander.yz) + fall.y * (b.yz - 9.0 * b.y * wander.yz) + fall.z * (c.yz + 3.0 * c.y * wander.yz);
}
// The weave: a fine plain weave, there only when it is seen close enough to be read as one; from further off nothing is
// left of it, neither streaks nor a mesh in the wrinkles. x: how light, 0 even; yz: slopes.
vec3 filmWeave(vec2 at, float ps, float pu) {
	float p = max(ps, pu), pitch = uFilmCloth.w, close = 1.0 - smoothstep(0.07, 0.17, p / pitch);
	vec3 seen = vec3(0.0);
	if (close > 0.0) {
		vec2 q = at / pitch, f = fract(q) - 0.5; float over = mod(floor(q.x) + floor(q.y), 2.0);
		seen += close * vec3((over < 0.5 ? 0.22 - 1.6 * f.y * f.y : 0.05 - 1.6 * f.x * f.x) - 0.35 * dot(f, f), (over < 0.5 ? vec2(-0.35 * f.x, -1.1 * f.y) : vec2(-1.1 * f.x, -0.35 * f.y)) * 0.45);
	}
	return seen;
}
// What the fabric mirrors, by the direction it is seen in (x right, y up, z to the eye), \`soft\` blurred.
float filmStudio(vec3 r, float soft) {
	float edge = 0.05 + soft, above = smoothstep(0.61 - edge, 0.61 + edge, r.y) * (1.0 - smoothstep(0.86 - 0.6 * edge, 0.86 + 0.6 * edge, r.y)) * (1.0 - smoothstep(0.7 - soft, 0.95, abs(r.x + 0.12))) * smoothstep(-0.25 - soft, 0.15 + soft, r.z);
	return uFilmLight.x * (0.65 + 0.35 * r.y) + uFilmLight.y * above + uFilmLight.z * smoothstep(0.3, -0.8, r.z) + uFilmLight.w * smoothstep(-0.35, -0.95, r.y);
}
#ifdef FILM_PAINT
// Paint marks (the photograph's): thin curved strokes and small dabs, one of each to a cell of the film. Not drawn in the tour: the owner,
// 2026-12-24, would have the blue marks left out; a look with FILM_PAINT defined still has them.
vec4 filmMarks(vec2 at, float px) {
	vec4 found = vec4(0.0);
	for (int kind = 0; kind < 2; kind++) {
		bool dab = kind == 1;
		float cells = floor(uFilmSize.x / (dab ? 19.0 : 31.0)), size = uFilmSize.x / cells;
		vec2 cell = floor(at / size - 0.5);
		for (int k = 0; k < 4; k++) {
			vec2 c = cell + vec2(float(k / 2), float(k - 2 * (k / 2))), id = vec2(c.x + (dab ? 211.0 : 57.0), mod(c.y, cells));
			float seed = filmHash(id + 3.1), hue = filmHash(id + 29.0), more = filmHash(id + 7.7);
			if (seed > (dab ? 0.62 : 0.66)) continue;
			vec2 q = at - (c + 0.12 + 0.76 * vec2(filmHash(id + 11.7), filmHash(id + 23.9))) * size;
			float way = 6.2832 * filmHash(id + 41.3), reach = dab ? 0.3 + 1.7 * more * more : 5.0 + 9.0 * more, wide = dab ? 0.9 + 0.7 * hue : 0.62 + 0.4 * filmHash(id + 13.0);
			vec2 along = vec2(cos(way), sin(way)); q = vec2(dot(q, along), dot(q, vec2(-along.y, along.x)));
			q.y += (seed - 0.33) * (dab ? 0.35 : 0.06) * q.x * q.x;
			wide *= dab ? 1.0 : 1.0 - 0.45 * abs(q.x) / reach;
			float d = length(vec2(max(abs(q.x) - reach, 0.0), q.y)), cover = clamp((wide - d) / max(px, 0.05) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * wide / max(px, 0.05));
			vec3 paint = dab ? (hue < 0.66 ? vec3(0.42, 0.055, 0.03) : vec3(0.11, 0.26, 0.38)) : (hue < 0.56 ? vec3(0.03, 0.07, 0.26) : hue < 0.86 ? vec3(0.09, 0.23, 0.35) : vec3(0.02, 0.09, 0.065));
			found = mix(found, vec4(paint, 1.0), cover);
		}
	}
	return found;
}
#endif`;
const COLOUR = `#include <color_fragment>
	float filmU = atan(vFilm.z, vFilm.y) * uFilmSize.x / 6.28318531;
	vec2 filmAt = vec2(vFilm.x, filmU), filmX = vec2(dFdx(vFilm.x), dFdx(filmU)), filmY = vec2(dFdy(vFilm.x), dFdy(filmU));
	filmX.y -= uFilmSize.x * floor(filmX.y / uFilmSize.x + 0.5); filmY.y -= uFilmSize.x * floor(filmY.y / uFilmSize.x + 0.5);
	float filmPs = length(vec2(filmX.x, filmY.x)), filmPu = length(vec2(filmX.y, filmY.y)), filmPx = max(filmPs, filmPu);
	// (which face this is: 1 the coated one, 0 the cloth; and whether it is a cut edge, seen from the mouth)
	float filmBack = gl_FrontFacing ? 0.0 : 1.0, filmCoat = step(0.0, uFilmFace.w * (1.0 - 2.0 * filmBack)), filmEdge = 0.0;
	#ifndef FILM_MARKS
		filmEdge = step(vFilm.x, -8.5);
	#endif
	float filmGloss = 0.0, filmBand = 0.0, filmPrint = 0.0, filmHeld = min(vFilmCut.y, 1.0), filmShut = clamp(vFilmCut.y - 1.0, 0.0, 1.0), filmShut2 = clamp(vFilmCut.y - 2.0, 0.0, 1.0), filmEnd = uFilmSize.y - vFilm.x, filmWound = 0.0, filmTurn = 0.0, filmGap = filmSeamGap(filmU);
	vec3 filmThread = filmCoat > 0.5 || filmEdge > 0.5 ? vec3(0.0) : filmWeave(filmAt, filmPs, filmPu);
	diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + uFilmCloth.z * filmThread.x), uFilmFace.rgb, filmCoat);
	#ifdef FILM_LINES
	if (filmBack < 0.5) {
		// (outside: beside each line, on the middle chamber's side, the band where the bar pressed the sheet's edge to the
		// loop: the cloth's own colour, but for patches that were pressed darker and smoother; and the chalky line along its
		// edge, uneven, with gaps: paint, there from the first, as the bar's guide. Both stop where the flat end begins)
		float along = smoothstep(uFilmSize.z - 1.0, uFilmSize.z + 1.0, filmEnd);
		filmBand = filmHeld * smoothstep(0.3, 0.9, filmGap) * (1.0 - smoothstep(uFilmSeam.w - 0.8, uFilmSeam.w + 0.8, filmGap)) * along;
		float half_ = 5.0 * step(0.0, filmU) + 11.0 * step(0.25 * uFilmSize.x, abs(filmU)), mark = smoothstep(0.5, 0.72, filmNoise(vec2(vFilm.x / 21.0 + 7.0 * half_, 0.45 * filmGap / 2.6 + half_), 1e5).x) * (0.55 + 0.45 * smoothstep(0.35, 0.6, filmNoise(vec2(vFilm.x / 5.0, filmGap / 1.7 + half_), 1e5).x));
		mark = max(0.65 * mark, 0.5 * filmLine(filmGap - 6.6, 1.1, filmPu) * smoothstep(0.42, 0.6, filmNoise(vec2(vFilm.x / 33.0 + half_, 3.0 * half_), 1e5).x)) * filmBand;
		filmBand = mark;
		diffuseColor.rgb = mix(diffuseColor.rgb, uFilmFace.rgb, 0.7 * mark);
		// (the flat end: the bands a bar has pressed across it, wall to wall, dark and smooth, their edges a little paler; none
		// is there before the bar has been down on it)
		float lane = abs(filmEnd - uFilmSeam.y), lane2 = abs(filmEnd - uFilmSize.w);
		filmPrint = max(filmShut * filmLine(lane, uFilmSeam.z, filmPs), filmShut2 * filmLine(lane2, uFilmSeam.z, filmPs));
		// (and the bar's own print along a line, as wide as its wire: seen from where and when it was held down, on the empty body; on the full
		// one it is lost in the gathers)
		float run = uFilmTip.y * filmHeld * along;
		filmPrint = max(filmPrint, 0.75 * run * filmLine(filmGap - uFilmTip.z, uFilmSeam.z, filmPu));
		diffuseColor.rgb *= 1.0 + 1.3 * run * filmLine(abs(filmGap - uFilmTip.z) - uFilmSeam.z - 0.3, 0.3, filmPu);
		diffuseColor.rgb = mix(diffuseColor.rgb, uFilmFace.rgb, 0.8 * filmPrint);
		diffuseColor.rgb *= 1.0 + 1.6 * max(filmShut * filmLine(lane - uFilmSeam.z - 0.3, 0.3, filmPs), filmShut2 * filmLine(lane2 - uFilmSeam.z - 0.3, 0.3, filmPs));
		float worn = filmNoise(vec2(vFilm.x / 7.0 + 3.0 * half_, 5.0 * half_), 1e5).x, gap_ = filmNoise(vec2(vFilm.x / 2.3, 9.0 * half_), 1e5).x, wander = 0.45 * sin(vFilm.x / 19.0 + half_) + 0.25 * sin(vFilm.x / 7.3 + 2.0 * half_);
		float line = filmLine(filmGap + 0.4 + wander, 0.3 + 0.55 * worn, filmPu) * along * (0.45 + 0.55 * smoothstep(0.14, 0.4, worn)) * (0.6 + 0.4 * smoothstep(0.2, 0.5, gap_));
		// (and the same paint along the end's own edge)
		float tipWorn = filmNoise(vec2(filmU / 9.0 + 40.0, 21.0), 1e5).x, tipLine = filmLine(filmEnd - uFilmTip.x - 0.5 * sin(filmU / 23.0) - 0.25 * sin(filmU / 8.1), 0.35 + 0.55 * tipWorn, filmPs) * (0.45 + 0.55 * smoothstep(0.14, 0.4, tipWorn));
		line = max(line, tipLine);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.173, 0.18), line);
		filmBand *= 1.0 - line; filmPrint *= 1.0 - line;
	}
	#endif
	// (a cut edge: the fabric's own thickness, at the open mouth)
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.037, 0.042), filmEdge);
	#ifdef FILM_SHEET
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.052, 0.058), max(filmLine(filmU, 0.35, filmPu), filmLine(filmU - uFilmSeam.x, 0.35, filmPu)));
	#endif
	#ifdef FILM_MARKS
	{
		#ifdef FILM_PAINT
		vec4 mark = filmMarks(filmAt, filmPx); diffuseColor.rgb = mix(diffuseColor.rgb, mark.rgb, mark.a * filmCoat * smoothstep(0.24, 0.4, vFilm.w)); // (none where the film is drawn together at the nose: they would point to it like a star; the wall is never below 0.45)
		#endif
		// (the turns of clear line that hold the film on its collar, s below 0)
		float round_ = atan(vFilm.z, vFilm.y), wound = filmLine(vFilm.x + 18.0 + 0.7 * sin(round_ * 2.0 + 1.0) + 0.4 * sin(round_ * 5.0), 14.5, filmPs), place = (vFilm.x + 0.45 * sin(round_ + 0.8) + 0.2 * sin(round_ * 3.0)) / 2.2;
		float seen = 1.0 - smoothstep(0.14, 0.32, filmPs / 2.2), one = fract(place) * 2.0 - 1.0, thick = mix(0.2, 0.13 + 0.14 * filmHash(vec2(floor(place), 5.0)), seen);
		filmWound = wound * (1.0 - filmBack); filmTurn = one * seen;
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(thick) * mix(0.55, smoothstep(1.0, 0.55, abs(one)), seen), filmWound);
	}
	#endif
	#if defined( FILM_SHEET )
		float filmIn = 1.0;
	#elif defined( FILM_LINES )
		float filmIn = filmBack;
	#else
		float filmIn = 0.0;
	#endif
	filmGloss = max(filmPrint, 0.45 * filmBand);`;
const ROUGH = `#include <roughnessmap_fragment>
	roughnessFactor = mix(mix(roughnessFactor, 0.3, filmCoat), 0.24, max(0.8 * filmGloss, filmWound));`;
const NORMAL = `#include <normal_fragment_maps>
	{
		float tight = 1.0 - smoothstep(1.4, 4.5, filmPx), crease = vFilm.w * tight * (1.0 - 0.75 * max(filmBand, filmPrint)) * (1.0 - filmWound) * (1.0 - filmEdge);
		vec3 wander = filmField(filmAt, 34.0, 40.0), sway = filmField(filmAt + vec2(17.0, 0.0), 58.0, 62.0);
		vec2 slope = vec2(0.0);
		#ifdef FILM_MARKS
			// (stretched film: ripples across the body, small and close, sharp in places)
			slope += uFilmFinish.w * crease * (0.42 * filmCrease(filmAt, 9.0, 24.0, 0.0, wander, 7.0, 0.012, 1.2) + 1.3 * filmCrease(filmAt, 15.0, 40.0, 130.0, wander, -9.0, 0.008, 2.0));
		#else
			// (cloth: few, broad and soft; and beside every line, both ways out from it, many fine gathers, close together at
			// the line, some short and some longer, leaning one way and the other)
			float out_ = filmGap > 0.0 ? max(filmGap - 0.7 * uFilmSeam.w, 0.0) : -filmGap, far_ = 7.0 + 26.0 * filmField(filmAt + vec2(211.0, 0.0), 15.0, 90.0).x * filmField(filmAt + vec2(71.0, 0.0), 37.0, 120.0).x * 1.6, beside = filmHeld * smoothstep(0.0, 3.0, out_) * exp(-(out_ * out_) / (far_ * far_));
			vec2 slant = vec2(filmAt.x + 0.45 * out_ * sin(filmAt.x / 23.0 + 2.0 * step(0.0, filmU)), filmAt.y);
			slope += uFilmFinish.w * crease * (0.8 * filmCrease(filmAt, 46.0, 70.0, 130.0, wander, -12.0, 0.02, 2.0) + smoothstep(1.7, 0.7, filmPx) * beside * (3.4 * filmCrease(slant, 6.5, 44.0, 40.0, wander, 3.0, 0.05, 1.2) + 3.0 * filmCrease(slant, 12.0, 60.0, 90.0, wander, 5.0, 0.04, 1.4)));
		#endif
		slope += mix(uFilmCloth.y, uFilmFinish.z, filmCoat) * sway.yz * (1.0 - filmEdge) + filmThread.yz * (1.0 - 0.7 * max(filmBand, filmPrint));
		slope.x -= 0.6 * filmTurn * filmWound;
		// (the fabric's own two directions on the surface, as the eye sees it)
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
		float way = dot(px, r1) < 0.0 ? -1.0 : 1.0;
		vec3 ts = normalize((r1 * filmX.x + r2 * filmY.x) * way + 1e-12), tu = normalize((r1 * filmX.y + r2 * filmY.y) * way + 1e-12);
		normal = normalize(normal - (ts * slope.x + tu * slope.y) * faceDirection);
	}`;
const LIGHT = `#include <lights_fragment_maps>
	#if defined( RE_IndirectSpecular )
	{
		vec3 mirrored = reflect(-geometryViewDir, normal);
		// (inside the body the coated faces mostly mirror one another, dark in dark: what is left is the light from the mouth
		// and a long streak where the film turns past it)
		float deep = exp(-max(vFilm.x, 0.0) / 34.0), streak = smoothstep(0.62, 0.66, mirrored.y) * (1.0 - smoothstep(0.69, 0.76, mirrored.y));
		vec2 facing = normalize(normal.xy + 1e-5);
		streak = max(streak, 0.75 * smoothstep(0.955, 0.985, dot(facing, vec2(0.602, 0.798))) + 0.5 * smoothstep(0.975, 0.99, dot(facing, vec2(-0.743, 0.669)))) * smoothstep(1.0, 7.0, abs(filmGap));
		float coated = mix(filmStudio(mirrored, uFilmFinish.x) + uFilmFinish.y * filmStudio(mirrored, 0.02), 0.05 + 1.15 * streak + 0.16 * deep * smoothstep(0.2, -0.9, mirrored.z), filmIn), cloth = 1.7 * filmStudio(mirrored, uFilmCloth.x) * (1.0 - 0.75 * filmPrint) * (1.0 + 0.6 * uFilmCloth.z * filmThread.x) * (0.9 + 0.2 * filmField(filmAt + vec2(300.0, 0.0), 70.0, 60.0).x) + 0.3 * filmGloss * filmStudio(mirrored, 0.06);
		#ifdef FILM_MARKS
		// (seen along its length the round film would mirror the white room behind it and go grey: there it mirrors the dark, and keeps one long narrow
		// streak of the lights above on its upper left and a weaker one on its right, broken where it is creased)
		float graze = smoothstep(0.18, 0.6, 1.0 - abs(dot(normal, geometryViewDir))), glint = smoothstep(0.93, 0.985, dot(facing, vec2(-0.5, 0.866))) + 0.5 * smoothstep(0.975, 0.995, dot(facing, vec2(0.64, 0.768)));
		coated = mix(coated, 0.012 + 0.6 * glint, graze);
		#endif
		radiance = vec3(mix(cloth, coated, filmCoat)) * (1.0 - 0.8 * filmEdge);
	}
	#endif`;
const SHADE = `#include <aomap_fragment>
	{
		// (inside the body: light comes in at the mouth)
		float shade = vFilmCut.x * mix(1.0, 0.24 + 0.76 * exp(-max(vFilm.x, 0.0) / 95.0), filmIn);
		reflectedLight.indirectSpecular *= shade; reflectedLight.indirectDiffuse *= shade; reflectedLight.directSpecular *= shade * shade * (1.0 - 0.9 * filmPrint); reflectedLight.directDiffuse *= shade;
	}`;
// The coated face's own colour; the cloth's is the material's.
const COATED = Object.freeze([0.0042, 0.0046, 0.0055]), CLOTH = '#141516';
// face: which side of the triangles is the coated one, 'front' or 'back'. size: the length round, the fabric's end (s),
// how far before it the lines stop, where the second press across the end is (from the cut edge). coat: its softness, the sharp gloss over it, the slow
// unevenness, the creases. cloth: its softness, its unevenness, how much the threads show, their pitch (mm). light: the
// room in front, the long light above, the page behind, the page below. seam: where the line is (mm round from the top's
// middle), where a bar has first pressed across the end (from the cut edge) and half how wide, how wide the band beside it is. tip: the painted line along that edge; how plainly a line's own print shows and how far beside the line it is.
const look = (key, defines, { face, size, coat, cloth, light, seam, tip = [0, 0, 0, 0] }) => Object.freeze({ key: `tour-vine-film2-${key}`, uniforms: { uFilmSize: size, uFilmFace: [...COATED, face === 'front' ? 1 : -1], uFilmFinish: coat, uFilmCloth: cloth, uFilmLight: light, uFilmSeam: seam, uFilmTip: tip },
  vertexHead: HEAD, vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvFilm = tourBead; vFilmCut = tourCut;']],
  fragmentHead: `${defines}${FILM}`, fragment: [['#include <color_fragment>', COLOUR], ['#include <roughnessmap_fragment>', ROUGH], ['#include <normal_fragment_maps>', NORMAL], ['#include <lights_fragment_maps>', LIGHT], ['#include <aomap_fragment>', SHADE]] });
export const FILM_LOOKS = Object.freeze({
  // The round body: coated side out, paint-marked.
  round: (body) => Object.freeze({ color: CLOTH, roughness: 0.86, metalness: 0, shader: look('round', '#define FILM_MARKS\n', { face: 'front', size: [TAU * body.radius, body.film, 0, 0], coat: [0.06, 1.9, 0.9, 1.15], cloth: [0.22, 2.2, 0.4, 1.0], light: [0.16, 2.8, 0.2, 0.13], seam: [1e4, 0, 0, 0] }) }),
  // The three-chamber body's loop: coated side in, cloth outside, with the seams' lines and bands. `soft`: how far its light is spread, `room`: how
  // much of it there is, for a scene lit less than the bench; `print`: how plainly the bar's print shows along the lines.
  chamber: (body, { color = CLOTH, soft = 0.26, room = 1, print = 1 } = {}) => Object.freeze({ color, roughness: 0.86, metalness: 0, side: 'double', shader: look('chamber', '#define FILM_LINES\n', { face: 'back', size: [body.around, body.length, body.sealed + 1.5, body.seals?.[1] ?? 0], coat: [0.14, 1.1, 1.4, 0.6], cloth: [soft, 1.6, 0.3, 0.8], light: [0.075 * room, 2.6, 0.13 * room, 0.1 * room], seam: [body.section.seamAt, body.seals?.[0] ?? 0, body.sealWide / 2, body.fold], tip: [body.tip ?? 0, print, body.section.seamAt - body.section.barAt, 0] }) }),
  // Its two inner sheets: the coated face toward the outer chambers.
  sheet: (body) => Object.freeze({ color: CLOTH, roughness: 0.86, metalness: 0, side: 'double', shader: look('sheet', '#define FILM_SHEET\n', { face: 'front', size: [body.around, 1e4, 0, 0], coat: [0.14, 1.1, 1.4, 0.3], cloth: [0.4, 1.2, 0.3, 0.8], light: [0.16, 2.1, 0.2, 0.24], seam: [body.sheetWide, 0, 0, 0] }) }),
});

// ===================================================================================================================
// The parts, for a rig's `procedural` list
// ===================================================================================================================
// progress(pose): 0 to 1. The rig's transform moves and hides the parts by name, as any other part.
const part = (spec) => Object.freeze({ cutMarks: true, beadCoords: 4, cast: true, receive: false, unlined: true, ...spec });
export function roundBodyParts({ name = 'tour-vine-round', frame = bodyFrame(), progress, options } = {}) {
  const body = roundBody(options), hand = handOf(frame), at = (pose) => progress(pose);
  return Object.freeze({ body, parts: Object.freeze([
    part({ name, vertices: body.vertices, material: FILM_LOOKS.round(body), index: () => body.index(hand), changed: (pose) => `${at(pose)}`,
      positions(pose, out, attributes) { body.positions(at(pose) ?? 0, out, attributes?.tourBead.array, attributes?.tourCut.array); return toSource(out, body.vertices, frame); },
      normals: (array) => body.normals(array) }),
  ]) });
}
// Cloth lying over something: `keys` are how steeply it runs (degrees, down is negative) by how far along it is from the middle
// of what it lies over (mm, + to the front), eased from key to key. A place `far` along the cloth and `up` off it is mapped to
// [across, height]: the cloth is bent, never stretched, however it is slid.
export function drapeCurve(keys) {
  const from = Math.floor(keys[0][0]), to = Math.ceil(keys[keys.length - 1][0]), n = to - from + 1, tilt = new Float64Array(n), z = new Float64Array(n), y = new Float64Array(n);
  let k = 0; for (let i = 0; i < n; i++) { const at = from + i; while (k < keys.length - 2 && at > keys[k + 1][0]) k += 1; tilt[i] = mix(keys[k][1], keys[k + 1][1], smooth((at - keys[k][0]) / (keys[k + 1][0] - keys[k][0]))) * Math.PI / 180; }
  for (const way of [1, -1]) for (let i = -from + way; i >= 0 && i < n; i += way) { const a = (tilt[i] + tilt[i - way]) / 2; z[i] = z[i - way] + way * Math.cos(a); y[i] = y[i - way] + way * Math.sin(a); }
  const spot = [0, 0];
  return Object.freeze({ from, to, floor: [y[0], y[n - 1]], tiltAt: (far) => tilt[Math.max(0, Math.min(n - 1, Math.round(far) - from))],
    at(far, up) {
      const f = far - from, i = Math.max(0, Math.min(n - 2, Math.floor(f))), t = f - i, a = t < 0 ? tilt[0] : t > 1 ? tilt[n - 1] : mix(tilt[i], tilt[i + 1], t);
      spot[0] = z[i] + (z[i + 1] - z[i]) * t - Math.sin(a) * up; spot[1] = y[i] + (y[i + 1] - y[i]) * t + Math.cos(a) * up; return spot;
    } });
}
// The same over a thing that ends. `end` says how steeply the cloth over the thing's middle runs down past its end (degrees by mm along the
// cloth, scaled so that it reaches the bench); as the middle comes down, the section across it flattens out by as much, so the cloth's
// sides stay on the bench. Threads along the thing and across it keep their length; between the two the cloth gives on the bias, as
// cloth does. A place (`along`, `far`) of the flat cloth, `up` off it, goes to out: [along, up, across].
export function drapeOver(curve, end) {
  const DA = 3, DF = 2, A0 = end[0][0], rows = Math.ceil((end[end.length - 1][0] - A0) / DA) + 1, F0 = Math.floor(curve.from / DF) * DF, columns = Math.floor((curve.to - F0) / DF) + 1, KS = 64;
  // (how far down each side of the section goes when it is flattened to a share k of its slopes)
  const depth = [1, -1].map((side) => Float64Array.from({ length: KS + 1 }, (unused, i) => { let y = 0; for (let f = 0.5; f < (side > 0 ? curve.to : -curve.from); f++) y += side * Math.sin((i / KS) * (curve.tiltAt(side * (f - 0.5)) + curve.tiltAt(side * (f + 0.5))) / 2); return y; }));
  const share = (side, down) => { const D = depth[side > 0 ? 0 : 1], most = D[KS]; let i = 0; while (i < KS - 1 && D[i + 1] > most * down) i += 1; return clamp01((i + (most * down - D[i]) / (D[i + 1] - D[i] || 1)) / KS); };
  const slopes = Float64Array.from({ length: rows }, (unused, j) => { const a = A0 + j * DA; let k = 0; while (k < end.length - 2 && a > end[k + 1][0]) k += 1; return mix(end[k][1], end[k + 1][1], smooth((a - end[k][0]) / (end[k + 1][0] - end[k][0]))) * Math.PI / 180; });
  const run = (by) => { const y = new Float64Array(rows); for (let j = 1; j < rows; j++) y[j] = y[j - 1] + Math.sin(by * (slopes[j - 1] + slopes[j]) / 2) * DA; return y; }, floor = depth[0][KS];
  let low = 0, high = 1.5; for (let k = 0; k < 40; k++) { const by = (low + high) / 2; if (run(by)[rows - 1] > floor) low = by; else high = by; }
  const ridge = run(low), P = new Float64Array(rows * columns * 3), M = new Float64Array(rows * columns * 3), own = new Float64Array(columns), at0 = -F0 / DF, EVEN = 26;
  for (let j = 0; j < rows; j++) {
    const gone = clamp01(ridge[j] / floor), k = [share(1, 1 - gone), share(-1, 1 - gone)];
    for (const side of [1, -1]) { let z = 0, y = 0, f = 0; for (let i = at0; i >= 0 && i < columns; i += side) { while (f < Math.abs(i - at0) * DF) { const a = k[side > 0 ? 0 : 1] * (curve.tiltAt(side * f) + curve.tiltAt(side * (f + 1))) / 2; z += side * Math.cos(a); y += side * Math.sin(a); f += 1; } const c = 3 * (j * columns + i); P[c + 1] = ridge[j] + y; P[c + 2] = z; } }
    // (a slope draws the cloth in; its neighbours share the difference)
    for (let i = 0; i < columns; i++) { const c = 3 * (j * columns + i), b = c - 3 * columns; own[i] = j ? own[i] + Math.sqrt(Math.max(0.1 * DA * DA, DA * DA - (P[c + 1] - P[b + 1]) ** 2 - (P[c + 2] - P[b + 2]) ** 2)) : A0; }
    let sum = 0; for (let i = -EVEN; i <= EVEN; i++) sum += own[Math.max(0, Math.min(columns - 1, i))]; for (let i = 0; i < columns; i++) { P[3 * (j * columns + i)] = sum / (2 * EVEN + 1); sum += own[Math.min(columns - 1, i + EVEN + 1)] - own[Math.max(0, i - EVEN)]; }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const c = 3 * (j * columns + i), a1 = 3 * (Math.min(rows - 1, j + 1) * columns + i), a0 = 3 * (Math.max(0, j - 1) * columns + i), f1 = 3 * (j * columns + Math.min(columns - 1, i + 1)), f0 = 3 * (j * columns + Math.max(0, i - 1));
    const a = [0, 1, 2].map((d) => P[a1 + d] - P[a0 + d]), f = [0, 1, 2].map((d) => P[f1 + d] - P[f0 + d]), n = j ? [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]] : [0, f[2], -f[1]], l = Math.hypot(...n) || 1; for (let d = 0; d < 3; d++) M[c + d] = n[d] / l;
  }
  return Object.freeze({ ...curve, end: A0, place(along, far, up, out) {
    if (along <= A0) { const put = curve.at(far, up); out[0] = along; out[1] = put[1]; out[2] = put[0]; return out; }
    const j_ = Math.min(rows - 1 - 1e-9, (along - A0) / DA), i_ = Math.max(0, Math.min(columns - 1 - 1e-9, (far - F0) / DF)), j = Math.floor(j_), i = Math.floor(i_), s = j_ - j, t = i_ - i, a = 3 * (j * columns + i), b = a + 3, c = a + 3 * columns, d = c + 3;
    for (let n = 0; n < 3; n++) out[n] = (1 - s) * ((1 - t) * (P[a + n] + up * M[a + n]) + t * (P[b + n] + up * M[b + n])) + s * ((1 - t) * (P[c + n] + up * M[c + n]) + t * (P[d + n] + up * M[d + n]));
    out[0] += Math.max(0, along - A0 - (rows - 1) * DA); out[2] += far - F0 - i_ * DF; return out;
  } });
}
// Work that lies on the bench in front of the thing is straight. Once an edge of it is over the thing, that part takes up its slopes and what is past
// the end does not, so it swings out by as much: 0 (straight) to 1, as the nearest place of a `long` by `wide` piece (halves, mm) comes from
// `far` mm to the thing's foot.
export function reachOver({ to, turn }, [long, wide], over, from = 232, foot = 176) {
  const a = turn * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, k]) => [to[0] + c * i * long + d * k * wide, to[1] - d * i * long + c * k * wide]), edge = over.end + 58;
  let nearest = 1e9;
  corners.forEach(([x, z], k) => { const [x2, z2] = corners[(k + 1) % 4]; if (x <= edge) nearest = Math.min(nearest, z); if ((x - edge) * (x2 - edge) < 0) nearest = Math.min(nearest, z + (z2 - z) * (edge - x) / (x2 - x)); });
  return smooth((from - nearest) / (from - foot));
}
// lay(pose): how a lying body is laid on the bench: { to: [x, z] where its middle is, turn: degrees about the upright, over: the drape
// it lies over, onto: how far it is on it (reachOver) }, all in the frame's own millimetres; without it the body keeps its own axes.
const spot3 = [0, 0, 0];
const layOn = (out, count, middle, { to, turn, over, onto = 1 }) => {
  const a = turn * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), [apart, level] = over.at(over.to, 0);
  if (onto < 1e-6) { for (let v = 0; v < 3 * count; v += 3) { const x = out[v] - middle, z = out[v + 2]; out[v] = to[0] + c * x + d * z; out[v + 1] += 0.2 + level; out[v + 2] = to[1] - d * x + c * z + apart - over.to; } return; }
  if (onto < 1) { for (let v = 0; v < 3 * count; v += 3) { const x = out[v] - middle, z = out[v + 2], along = to[0] + c * x + d * z, far = to[1] - d * x + c * z; over.place(along, far, out[v + 1] + 0.2, spot3); out[v] = mix(along, spot3[0], onto); out[v + 1] = mix(out[v + 1] + 0.2 + level, spot3[1], onto); out[v + 2] = mix(far + apart - over.to, spot3[2], onto); } return; }
  for (let v = 0; v < 3 * count; v += 3) { const x = out[v] - middle, z = out[v + 2]; over.place(to[0] + c * x + d * z, to[1] - d * x + c * z, out[v + 1] + 0.2, spot3); out[v] = spot3[0]; out[v + 1] = spot3[1]; out[v + 2] = spot3[2]; }
};
const layKey = (lay) => (lay ? `${lay.to[0]},${lay.to[1]},${lay.turn},${lay.onto ?? 1}` : '');
export function chamberBodyParts({ name = 'tour-vine-chamber', frame = bodyFrame(), progress, lay = () => null, options } = {}) {
  const body = chamberBody(options), hand = handOf(frame), at = (pose) => progress(pose), key = (pose) => `${at(pose)}|${layKey(lay(pose))}`;
  return Object.freeze({ body, parts: Object.freeze([
    part({ name, vertices: body.vertices, material: FILM_LOOKS.chamber(body), index: () => body.index(hand), changed: key,
      positions(pose, out, attributes) { body.positions(at(pose) ?? 0, out, attributes?.tourBead.array, attributes?.tourCut.array); const on = lay(pose); if (on) layOn(out, body.vertices, body.length / 2, on); return toSource(out, body.vertices, frame); } }),
    part({ name: `${name}-sheets`, vertices: body.sheetVertices, material: FILM_LOOKS.sheet(body), index: () => body.sheetIndex(hand), changed: key,
      positions(pose, out, attributes) { body.sheetPositions(at(pose) ?? 0, out, attributes?.tourBead.array, attributes?.tourCut.array); const on = lay(pose); if (on) layOn(out, body.sheetVertices, body.length / 2, on); return toSource(out, body.sheetVertices, frame); } }),
  ]) });
}
