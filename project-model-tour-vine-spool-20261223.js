// What draws a vine back in and lets it out again (seven-tours-20261223): the black fabric strip on every body's inner end, its way
// through the body's middle and the outlet onto the spool in the pail, the body's own film that winds on after it, and the three
// bodies that change places on the one outlet. Three-free plain arrays, as the bodies' own modules.
//
// ONE NUMBER, `paid` (mm), is how much tape has been let out: the body's film and the strip sewn to its end are one long tape, and a
// point of it that was cut s mm from the mouth is, while it is still inside, s - paid behind the mouth. Everything else is worked out
// from it, so nothing can slip against anything else and out is in played backwards:
//   - what the body has grown: the film turns over at the tip, so the tip goes half as far as the tape;
//   - where the strip's end is, and how much film is still flat inside;
//   - what is on the spool: the rest, less the way from the mouth past the guide shaft to the spool (wayIn);
//   - the turns on the spool, layer on layer, each layer as thick as what is wound there, and so the spool's own angle.
// The same number carries on when the body is all the way in and its converter is drawn off the outlet (`off`, mm): that pulls the flat
// body and then the strip out after it, and the spool pays them out until the strip's end has left. A new body goes on as the
// same function backwards.
//
// What is recorded, what is read from the photographs and what is schematic: tools/model-tour/VINE-SPOOL-20261223.md.
import { bodyFrame, roundBodyParts } from './project-model-tour-vine-bodies-20261223.js';
import { mountedChamber, mountedChamberParts, mouthOf, OUTLET } from './project-model-tour-vine-mounted-20261223.js';
import { bambooBody, bambooBodyParts } from './project-model-tour-vine-bamboo-20261223.js';

const TAU = 2 * Math.PI, HALF = Math.PI / 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
// (a repeatable unevenness along the tape, -1 to 1: no Math.random)
const wave = (x, seed) => 0.55 * Math.sin(x + seed) + 0.3 * Math.sin(1.73 * x + 2.1 * seed) + 0.15 * Math.sin(3.31 * x + 0.7 * seed);

// ===================================================================================================================
// The spool and the way to it, in the robot's own millimetres seen from above: x out of the back, y across (measured on the package)
// ===================================================================================================================
// spool: its axis, its core's radius, its height between the flanges, the flanges' radii (lower, upper); shaft: the white shaft just
// inside the outlet, on its two bearings, that keeps what comes in off the spool's pack; axis: the outlet's height; askew: how far the wound pack
// leans, up on one side of the spool and down on the other (not recorded: see `wander`).
export const REEL = Object.freeze({ spool: Object.freeze({ x: 18.567, y: 0, core: 14, from: 59, to: 349, flanges: Object.freeze([75, 85]) }), shaft: Object.freeze({ x: -103.55, y: 0, radius: 3.95 }), axis: 199.7, inlet: 42, askew: 6 });

// The tape as it lies wound: its middle's radius and how long it is, by how far round it has gone. A layer lies on the one a turn below it, each as
// thick as what is wound there (half(a): half the thickness a mm from the end on the core). askew: how far the pack leans, up on one side of the
// spool and down on the other, mm: the tape climbs and drops by that every turn, and that is counted in its length.
export function windings({ core = REEL.spool.core, half, length, step = Math.PI / 60, askew = 0 }) {
  const turn = Math.round(TAU / step), radius = [], along = [], top = [];
  let a = 0;
  for (let i = 0; ; i++) {
    const under = i < turn ? core : top[i - turn], h = half(Math.min(a, length)), r = under + h;
    if (i > 0) a += Math.sqrt(radius[i - 1] ** 2 + r ** 2 - 2 * radius[i - 1] * r * Math.cos(step) + (askew * (Math.sin(i * step) - Math.sin((i - 1) * step))) ** 2);
    radius.push(r); along.push(a); top.push(under + 2 * h);
    if (a > length + 1) break;
  }
  const R = Float64Array.from(radius), A = Float64Array.from(along), last = A.length - 1;
  const seek = (value) => { let low = 0, high = last; if (value <= 0) return 0; if (value >= A[last]) return last; while (high - low > 1) { const mid = (low + high) >> 1; if (A[mid] <= value) low = mid; else high = mid; } return low + (value - A[low]) / (A[high] - A[low]); };
  // (a: mm of tape from the end on the core; out[0]: radians round, out[1]: the radius there. Between two places of the table the tape is straight, as it is drawn.)
  const at = (value, out = [0, 0]) => { const f = seek(value), i = Math.min(last - 1, Math.floor(f)), t = f - i; out[0] = f * step; out[1] = mix(R[i], R[i + 1], t); return out; };
  return Object.freeze({ step, turn, at, length: A[last], radii: R, lengths: A });
}

// The whole way: from the mouth straight back along the outlet's axis (inlet mm), past the guide shaft on one side of it, across to the
// other side of the spool's pack, and round it. mouth: x of the body's mouth in the robot's millimetres; tape: the film's length
// and the strip's; half: the tape's half thickness a mm from the strip's end; side: which side of the shaft it goes by (1: +y);
// clear: how much further off the shaft than its wound thickness (loose, it is a little thicker).
export function vineReel({ mouth, film, strip, half, side = 1, clear = 0.6, inlet = REEL.inlet, reel = REEL }) {
  const total = film + strip, wound = windings({ core: reel.spool.core, half, length: total, askew: reel.askew }), { x: Gx } = reel.shaft, Px = reel.spool.x, d = Px - Gx, spot = [0, 0];
  // Everything the way is made of, for tape that lies `on` mm on the spool and a converter `off` mm away from its place.
  function wayFor(on, off, out) {
    wound.at(Math.max(0, on), spot);
    const C = spot[1], start = mouth - off + inlet, e = Gx - start, h = half(Math.max(0, Math.min(total, on + d))), rho = reel.shaft.radius + clear + h;
    const beta = Math.asin((C + rho) / d), gamma = Math.asin(Math.min(1, rho / e));
    out.phi = spot[0]; out.radius = C; out.start = start; out.rho = rho; out.beta = beta; out.gamma = gamma;
    out.l1 = e * Math.cos(gamma); out.l2 = rho * (beta + gamma); out.l3 = d * Math.cos(beta);
    out.wayIn = inlet + out.l1 + out.l2 + out.l3; // from the mouth to where it meets the spool
    return out;
  }
  // paid: mm of tape let out of the mouth; off: how far the converter stands off its place.
  function solve(paid, off = 0) {
    const way = { paid, off, side, total }; let on = total - paid - 330;
    // (what is on the spool changes how thick the pack is, and that the way to it, by a hair: a few steps settle it to the last digit)
    for (let k = 0; k < 14; k++) { const next = total - paid - wayFor(on, off, way).wayIn; if (Math.abs(next - on) < 1e-10) { on = next; break; } on = next; }
    wayFor(on, off, way);
    // on: how much lies on the spool; below nothing, the strip's end has come off it and is that far along its way out.
    way.on = on; way.wound = Math.max(0, on); way.free = Math.max(0, -on);
    way.turns = way.wound > 0 ? way.phi / TAU : 0; way.contact = Math.atan2(-side * Math.cos(way.beta), -Math.sin(way.beta));
    way.angle = way.contact + side * way.phi; // the spool's own angle, radians about z: where the strip's end on the core is
    return Object.freeze(way);
  }
  // The place q mm behind the mouth, out: x, y (robot millimetres), then the way the body's y points there (unit, across the tape's face), and the way toward the mouth.
  function at(way, q, out) {
    const { side: s, start, gamma, beta, rho, l1, l2, l3 } = way;
    let x, y, nx, ny;
    if (q <= inlet) { x = start - inlet + q; y = 0; nx = 0; ny = 1; } else if (q <= inlet + l1) {
      const l = q - inlet, c = Math.cos(gamma), k = Math.sin(gamma); x = start + l * c; y = s * l * k; nx = -s * k; ny = c;
    } else if (q <= inlet + l1 + l2) {
      const a = (q - inlet - l1) / rho - gamma, c = Math.cos(a), k = Math.sin(a); x = Gx + rho * k; y = s * rho * c; nx = s * k; ny = c;
    } else if (q <= way.wayIn) {
      const l = q - inlet - l1 - l2, c = Math.cos(beta), k = Math.sin(beta); x = Gx + rho * k + l * c; y = s * (rho * c - l * k); nx = s * k; ny = c;
    } else {
      wound.at(Math.max(0, way.wound - (q - way.wayIn)), spot);
      const a = way.contact + s * (way.phi - spot[0]), c = Math.cos(a), k = Math.sin(a); x = Px + spot[1] * c; y = spot[1] * k; nx = -s * c; ny = -s * k;
    }
    out[0] = x; out[1] = y; out[2] = nx; out[3] = ny; out[4] = -ny; out[5] = nx; return out;
  }
  return Object.freeze({ mouth, film, strip, total, side, inlet, wound, half, solve, at });
}

// ===================================================================================================================
// The strip, and a body's film where it is not a body: flat, drawn together, on its way to the spool and on it
// ===================================================================================================================
// Recorded: nothing about the strip but that every body has one, that it is blacker than the body, and that it is on the spool
// (the owner, 2026-12-24). Its width is what goes through the middle chamber of the three-chamber body, its thickness a fabric's.
export const STRIP = Object.freeze({ wide: 44, half: 0.3, step: 5, columns: 7, turns: 1.3, over: 18 });

// Tape wound by nothing but the spool's pull never lies dead level: the pack sits a little askew on the core, its high side always the same side
// of the spool, and no two layers quite alike. a: mm from the tape's end on the core. It is also what shows, softly through the milky
// wall, that a round spool turns, and which way.
const UNEVEN = 1.8, wanderSpot = [0, 0];
function wander(reel, way, q, a) {
  const on = smooth((q - way.wayIn + 60) / 80); if (on <= 0) return 0;
  return on * (REEL.askew * Math.sin(reel.wound.at(Math.max(0, a), wanderSpot)[0]) + UNEVEN * wave(a / 34, 29));
}
// Where a converter's ribbon hangs free between the outlet and the converter in a hand, it sags a little, and its free end drops.
function sagOf(way, q) {
  if (way.off <= 0) return 0;
  const span = Math.max(1, way.off + 60), t = clamp01(q / span), low = Math.min(16, 0.03 * way.off), end = way.total - way.paid, loose = smooth(way.free / 260) * smooth((q - 0.35 * end) / (0.65 * end));
  return -4 * low * t * (1 - t) - 46 * loose * clamp01((way.off - 240) / 300);
}

// The strip: one sheet, `columns` across, a station every few millimetres of cloth. A station keeps its own place on the cloth, so its creases go with it.
export function stripTape(reel, options = {}) {
  const P = { ...STRIP, ...options }, sewn = P.over > 0 ? 4 : 0, plain = Math.ceil(reel.strip / P.step) + 1, stations = plain + sewn, N = P.columns, vertices = stations * N, spot = [0, 0, 0, 0, 0, 0];
  // (the last few lie on the film's end, where it is sewn on; once that end comes out of the tip they are drawn back to it)
  const place = Float64Array.from({ length: stations }, (unused, j) => (j < plain ? Math.min(reel.strip, j * P.step) : reel.strip + P.over * (j - plain + 1) / sewn));
  return Object.freeze({ ...P, stations, vertices, place,
    index(hand = 1) { const list = new Uint32Array((stations - 1) * (N - 1) * 6); let k = 0; for (let j = 0; j < stations - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, e = c + 1; for (const v of hand > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e]) list[k++] = v; } return list; },
    // out: robot millimetres (x, y, z); tone: how light the cloth is there (its creases, its paler cut edges).
    positions(way, out, tone = null) {
      for (let j = 0, v = 0; j < stations; j++) {
        const shut = P.out ? smooth((P.out - way.paid - 6) / 60) : 1, a = Math.min(place[j], reel.strip + P.over * shut), q = reel.total - a - way.paid, onFilm = clamp01((a - reel.strip + 5) / 5); reel.at(way, q, spot);
        // (a little wavy where it hangs free, flat where it is held: on the shaft and on the spool)
        const free = smooth((way.wayIn - q - 4) / 40) * smooth(Math.abs(q - (way.wayIn - way.l3)) / 30), inBody = smooth(-q / 60), sag = sagOf(way, q) + wander(reel, way, q, a);
        // (sewn to the film's end it is as narrow as that is)
        const near = clamp01(Math.abs(reel.strip - a) / 34), wide = P.wide / 2 * mix(P.neck ?? 1, 1, smooth(near));
        for (let i = 0; i < N; i++, v++) {
          const u = (2 * i) / (N - 1) - 1, edge = Math.abs(u) > 0.99 ? 1 : 0, lift = onFilm * (P.lies ?? 1) * shut + (0.9 * wave(a / 31 + 0.6 * u, 3) + 0.5 * wave(a / 13 - 0.9 * u, 11)) * free * (1 - onFilm) + 1.4 * wave(a / 58 + 0.5 * u, 23) * inBody * (1 - onFilm);
          out[3 * v] = spot[0] + spot[2] * lift; out[3 * v + 1] = spot[1] + spot[3] * lift; out[3 * v + 2] = REEL.axis + u * (wide + 0.35 * wave(a / 9, 31 + 7 * Math.sign(u)) * edge) + sag;
          if (tone) tone[v] = 1 + 0.32 * wave(a / 7.3 + 1.1 * u, 5) + 0.25 * wave(a / 23, 13) + 1.5 * edge;
        }
      }
      return out;
    } });
}

// A body's flat film: a closed skin round its two sides, folded together to `wide` half its width there. start(way): the place (s) from
// which it is this skin and not the body module's; rope: that skin's radius there, 0 if it is flat already.
export function flatFilm(reel, { step = 5, columns = 40, half = 1.5, wide, pleat = 0.8, pleats = 5, rope = 0, morph = 46 }) {
  const M = reel.film, stations = Math.ceil(M / step) + 1, N = columns, vertices = stations * N, spot = [0, 0, 0, 0, 0, 0], place = Float64Array.from({ length: stations }, (unused, j) => Math.min(M, j * step));
  const cos = Float64Array.from({ length: N }, (unused, i) => Math.cos(TAU * i / N)), sin = Float64Array.from({ length: N }, (unused, i) => Math.sin(TAU * i / N));
  // (column 0 the middle of the top, a quarter on the +z edge)
  const zOf = Float64Array.from({ length: N }, (unused, i) => { const t = (4 * i) / N; return t <= 1 ? t : t <= 3 ? 2 - t : t - 4; });
  return Object.freeze({ step, columns: N, stations, vertices, place, half,
    index(hand = 1) { const list = new Uint32Array((stations - 1) * N * 6); let k = 0; for (let j = 0; j < stations - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, e = b + N; for (const v of hand > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e]) list[k++] = v; } return list; },
    // from: the film's place where this skin begins (what is before it has been drawn by the body).
    positions(way, from, out, bead = null) {
      for (let j = 0, v = 0; j < stations; j++) {
        const s = Math.max(from, place[j]), q = s - way.paid; reel.at(way, q, spot);
        const on = rope > 0 ? smooth((s - from) / morph) : 1, w = wide(s, q, way), h = half * Math.min(1, (M - s) / 14 + 0.25), sag = sagOf(way, q) + wander(reel, way, q, reel.total - s), quiet = smooth((q - way.wayIn + 30) / 40);
        for (let i = 0; i < N; i++, v++) {
          const z0 = zOf[i], round = Math.sqrt(Math.max(0, 1 - z0 ** 6)) * Math.sign(cos[i] || 1), front = cos[i] >= 0 ? 1 : -1;
          // (folds that run along the tape, the same ones all the way; laid flat on the spool they are pressed to half)
          const fold = pleat * (1 - 0.45 * quiet) * (Math.sin(pleats * Math.PI * z0 + 1.3 * front + 0.9 * wave(s / 60, 7 + front)) + 0.4 * Math.sin(2.3 * pleats * Math.PI * z0 + 0.4 + wave(s / 37, 19))) * Math.min(1, (1 - Math.abs(z0)) * 6);
          const y = mix(rope * cos[i], h * round + front * Math.max(-0.7 * h, 0.5 * fold) + 0.5 * pleat * wave(s / 44 + z0, 3) * (1 - quiet), on), z = mix(rope * sin[i], w * z0 * (1 + 0.02 * wave(s / 19, 41 + front) * Math.abs(z0)), on);
          out[3 * v] = spot[0] + spot[2] * y; out[3 * v + 1] = spot[1] + spot[3] * y; out[3 * v + 2] = REEL.axis + z + sag;
          if (bead) { bead[4 * v] = s; bead[4 * v + 1] = w * z0; bead[4 * v + 2] = front; bead[4 * v + 3] = M - s; }
        }
      }
      return out;
    } });
}

// ===================================================================================================================
// The bamboo body, turning itself inside out
// ===================================================================================================================
// The finished, filled body is the bodies' own module's; this turns it over at the tip. What is out stands where it came out. The tip is two
// round lips, front and back, each a half circle as high as half the way from the wall to the tape in the middle, and the rods, which
// stay straight, go over them one after another. In the tape the film is the outside and the rods are between its two sides, front ones on back ones, with
// their strips in between, so it is about 15 mm thick, a rod long, and goes on the spool like the staves of a barrel. No photograph
// shows it; this is the plainest way that lets 185 mm rods through everything (tools/model-tour/VINE-SPOOL-20261223.md).
export const BAMBOO_TAPE = Object.freeze({ film: 7.65, between: 4.3, rod: 4.5, edge: 94.5, over: 24, within: 14, neck: Object.freeze([31.4, 100.6]), corner: 15, cloth: 0.7, collar: 20 });
export function bambooGrowth(options = {}) {
  const body = bambooBody(options), T = BAMBOO_TAPE, N0 = body.columns, L = body.length, all = new Float32Array(body.vertices * 3), beads = new Float32Array(body.vertices * 4), cuts = new Float32Array(body.vertices * 2);
  body.positions(1, all, beads, cuts);
  // The rings and columns of the finished film that this needs: a rod's crest and both its feet, and the middle between two rods.
  const near = (s) => { const k = Math.max(0, Math.min(body.rods - 1, Math.round((s - body.first) / body.spacing))); return Math.abs(s - body.rodX[k]); };
  const rings = []; for (let j = 0; j < body.rings; j++) { const s = beads[4 * j * N0], d = near(s); if (j < 3 || s > L - 8 || d < 0.1 || (d > 2.5 && d < 3.6) || (d > 6 && d < 7) || d > 12) rings.push(j); }
  const quarter = [0, 2, 4, 6, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21], half = [...quarter, ...quarter.slice(0, -1).reverse().map((i) => 42 - i)], columns = [...half, ...half.slice(1, -1).reverse().map((i) => 84 - i)], N = columns.length;
  if (N0 !== 84) throw new Error('Bamboo growth: the film has other columns than expected.');
  const R = rings.length, S = Float64Array.from(rings, (j) => beads[4 * j * N0]), M = S[R - 1], film = new Float32Array(R * N * 3), bead = new Float32Array(R * N * 4), shade = new Float32Array(R * N * 2);
  rings.forEach((j, r) => columns.forEach((i, c) => { const from = j * N0 + i, to = r * N + c; film.set(all.subarray(3 * from, 3 * from + 3), 3 * to); bead.set(beads.subarray(4 * from, 4 * from + 4), 4 * to); shade.set(cuts.subarray(2 * from, 2 * from + 2), 2 * to); }));
  // At its mouth the film lies on the converter's collar, which is lower and a hair wider than the filled body.
  const [NECK_Y, NECK_Z] = T.neck, held = (s) => 1 - smooth((s - T.collar + 2) / 30), topAt = new Float64Array(R), dropAt = (s) => { const f = ringOf(s); return mix(topAt[f.j], topAt[f.j + 1], f.t); };
  // (where each column of the film lies on the collar: as far round it as it is round the film)
  const onNeck = Array.from({ length: N }, (unused, c) => {
    const turn = Math.atan2(bead[4 * c + 2], bead[4 * c + 1]), round = Math.abs(turn) / HALF, front = round <= 1, hy = NECK_Y + T.cloth, hz = NECK_Z + T.cloth, q = T.corner + T.cloth, flat = hz - q, bend = HALF * q, u = (front ? round : 2 - round) * (flat + bend + hy - q);
    let y, z; if (u <= flat) { y = hy; z = u; } else if (u <= flat + bend) { const a = (u - flat) / q; z = flat + q * Math.sin(a); y = hy - q + q * Math.cos(a); } else { z = hz; y = hy - q - (u - flat - bend); }
    return [y * (front ? 1 : -1), z * Math.sign(turn || 1)];
  });
  const seekRing = { j: 0, t: 0 }; function ringOf(s) { let low = 0, high = R - 1; while (high - low > 1) { const mid = (low + high) >> 1; if (S[mid] <= s) low = mid; else high = mid; } seekRing.j = low; seekRing.t = clamp01((s - S[low]) / (S[high] - S[low])); return seekRing; }
  const quarterU = [], shiftY = new Float32Array(R * 16), shiftZ = new Float32Array(R * 16); for (let c = 0; c < 16; c++) quarterU.push(Math.atan2(bead[4 * c + 2], bead[4 * c + 1]) / HALF * body.quarter);
  for (let r = 0; r < R; r++) {
    const k = held(S[r]), y0 = film[3 * r * N + 1]; topAt[r] = Math.max(0, y0 - NECK_Y - T.cloth) * k;
    if (k > 0) for (let c = 0; c < N; c++) {
      const v = 3 * (r * N + c), [y, z] = onNeck[c];
      if (c < 16) { shiftY[16 * r + c] = k * (y - film[v + 1]); shiftZ[16 * r + c] = k * (z - film[v + 2]); }
      film[v + 1] = mix(film[v + 1], y, k); film[v + 2] = mix(film[v + 2], z, k);
    }
  }
  // The four strips of cloth over the rods' ends, on fewer stations and columns of their own.
  const { along, across } = body.stripPlaces, W0 = across.length, one0 = along.length * W0, strip0 = new Float32Array(body.stripVertices * 3), stripBead0 = new Float32Array(body.stripVertices * 4), stripCut0 = new Float32Array(body.stripVertices * 2);
  body.stripPositions(1, strip0, stripBead0, stripCut0);
  const rodNear = (s) => { const k = Math.max(0, Math.min(body.rods - 1, Math.round((s - body.first) / body.spacing))); return s - body.rodX[k]; };
  const goes = []; along.forEach((s, j) => { const d = Math.abs(rodNear(s)); if (j === 0 || s > L - 9 || d < 0.1 || (d > 1.6 && d < 1.8) || (d > 2.7 && d < 3.1) || (d > 4.5 && d < 4.9) || (d > 9 && d < 9.6) || d > 12.3) goes.push(j); });
  const reaches = [0, 2, 4, 5, 6, 7, 8, 9, 10, 12, 15], J = goes.length, W = reaches.length, stripVertices = 4 * J * W, strip = new Float32Array(stripVertices * 3), stripBead = new Float32Array(stripVertices * 4), stripCut = new Float32Array(stripVertices * 2), stripAcross = Float64Array.from(reaches, (i) => across[i]);
  const stripS = Float64Array.from(goes, (j) => along[j]), stripIn = new Float32Array(stripVertices * 2);
  for (let n = 0, v = 0; n < 4; n++) for (const j of goes) for (const i of reaches) { const from = n * one0 + j * W0 + i; strip.set(strip0.subarray(3 * from, 3 * from + 3), 3 * v); stripBead.set(stripBead0.subarray(4 * from, 4 * from + 4), 4 * v); stripCut.set(stripCut0.subarray(2 * from, 2 * from + 2), 2 * v); v++; }
  // How high the film stands off the tape's middle: over a rod, and between two of them, where nothing holds it out; at its closed end and its mouth, flat.
  const lift = (s) => { const d = Math.abs(rodNear(s)), last = body.rodX[body.rods - 1], rodThere = 1 - smooth((d - 2.4) / 8.6), low = s > last ? mix(T.between, 0.5, smooth((s - last - 4) / (M - last - 6))) : T.between; return mix(low, T.film, rodThere); };
  for (let n = 0, v = 0; n < 4; n++) for (let j = 0; j < J; j++) {
    const s = stripS[j], under = ringOf(Math.min(s, L - 12)), top = mix(film[3 * under.j * N + 1], film[3 * (under.j + 1) * N + 1], under.t), k = held(s), drop = dropAt(s);
    for (let i = 0; i < W; i++, v++) {
      const y = strip[3 * v + 1], z = strip[3 * v + 2], a = Math.abs(z), w = stripAcross[i];
      // (at the mouth it goes with the film under it)
      if (k > 0) { let c = 0; while (c < 14 && quarterU[c + 1] < w) c += 1; const t = clamp01((w - quarterU[c]) / (quarterU[c + 1] - quarterU[c])), at = 16 * ringOf(s).j + c; strip[3 * v + 1] = y + Math.sign(y) * mix(shiftY[at], shiftY[at + 1], t); strip[3 * v + 2] = Math.sign(z) * (a + mix(shiftZ[at], shiftZ[at + 1], t)); }
      // (in the tape: over its rods still, between them and the other face's; past the rods' ends it lies behind them, folded together)
      const off = Math.max(0.35, Math.abs(strip[3 * v + 1]) - (top - drop)), stood = clamp01(1 - (w - 92) / 8);
      const [front] = body.sides[n];
      stripIn[2 * v] = front * mix(0.4, Math.max(0.55, lift(s) - 0.1 - off), stood); stripIn[2 * v + 1] = Math.sign(z) * Math.min(a, 93.7);
    }
  }
  // Fewer stations cut the corners over a rod, and a rod lies a hair askew: where the cloth comes nearer to one than its own thickness, it is lifted off it.
  // at: the rod's middle; along, off: which way the film runs there and which way the cloth lies off it (in plan); lean: how far the rod's end goes along per mm; n: which strip.
  function liftOff(place, n, k, at, along, off, lean, size, tries) {
    const one = n * J * W, reach = 0.5 * body.diameter * size + 0.45, long = body.rodLength / 2 + 0.6, middle = body.rodX[k], c = [0, 0, 0, 0];
    for (let j = 0; j < J - 1; j++) {
      if (stripS[j + 1] < middle - 6 || stripS[j] > middle + 6) continue;
      for (let i = 0; i < 6; i++) for (let turn = 0; turn < tries; turn++) {
        c[0] = one + j * W + i; c[1] = c[0] + 1; c[2] = c[0] + W; c[3] = c[2] + 1; let short = 0;
        for (let e = 0; e <= 6; e++) for (let f = 0; f <= 6; f++) {
          const u = e / 6, v = f / 6, low = u + v <= 1; let px = 0, py = 0, pz = 0;
          for (let m = 0; m < 4; m++) { const q = low ? [1 - u - v, v, u, 0][m] : [0, 1 - u, 1 - v, u + v - 1][m], p = 3 * c[m]; px += q * place[p]; py += q * place[p + 1]; pz += q * place[p + 2]; }
          const dx = px - at[0], dy = py - at[1], dz = pz - at[2], side = dx * along[0] + dy * along[1] - lean * dz; if (Math.abs(dz) > long || Math.abs(side) >= reach) continue;
          short = Math.max(short, Math.sqrt(reach * reach - side * side) * (Math.abs(side) < 0.75 * reach ? 1 : 0.6) - dx * off[0] - dy * off[1]);
        }
        if (short <= 0.01) break;
        for (const v of c) { place[3 * v] += off[0] * short; place[3 * v + 1] += off[1] * short; }
      }
    }
  }
  { const at = {}; body.sides.forEach(([front], n) => { for (let k = 0; k < body.rods; k++) { body.rod(k, front, 1, at); liftOff(strip, n, k, [at.x, at.y - front * dropAt(at.x), at.z], [-1, 0], [0, front], Math.sin(at.tilt), at.size, 6); } }); }
  // The film's place in the tape, column by column.
  const inY = new Float64Array(N), inZ = new Float64Array(N);
  { const r = ringOf(L / 2).j; for (let c = 0; c < N; c++) { const v = 3 * (r * N + c), y = film[v + 1], z = film[v + 2], a = Math.abs(z), t = clamp01(Math.abs(y) / 33.5); inY[c] = Math.sign(y) * (Math.abs(y) < 0.5 ? 0 : Math.sqrt(1 - (1 - t) ** 2)); inZ[c] = Math.sign(z) * (a <= 90 ? a : 90 + (a - 90) * (T.edge - 90) / 8.6); } }
  const lip = (35 - T.film) / 2, rolled = Math.PI * lip;
  // The seam at the closed end: where it lies when the body is all out (its middle).
  const noseAt = (() => { let x = 0; for (let c = 0; c < N; c++) x += film[3 * ((R - 1) * N + c)] / N; return x; })();
  // How much tape is out when the wall is w long. (Over the last of it the lips open into the closed end.)
  const least = T.collar + 4, opens = (w) => smooth((w - (L - T.over)) / T.over), paidAt = (w) => mix(2 * w + rolled, M + noseAt, opens(w));
  const paid = Object.freeze([paidAt(least), paidAt(L)]);
  const wallAt = (value) => { let low = least, high = L; if (value <= paid[0]) return least; if (value >= paid[1]) return L; for (let k = 0; k < 44; k++) { const mid = (low + high) / 2; if (paidAt(mid) < value) low = mid; else high = mid; } return (low + high) / 2; };
  const edgeY = new Float64Array(N), edgeZ = new Float64Array(N), spot = [0, 0, 0, 0, 0, 0], point = [0, 0, 0], here = [0, 0, 0];
  // (a whole ring lies at one place of the tape: that place is worked out once for it)
  const ring = { way: null, q: NaN, s: NaN, low: 0, at: [0, 0, 0, 0, 0, 0] };
  // One point: s along the film; O its place on the wall's section (y, z), I its place in the tape's, x where it stands when it is out (its finished place).
  function turnOver(s, x, oy, oz, iy, iz, w, open, fy, fz, reel, way, into = here) {
    const film_ = s - w;
    if (film_ <= 0) { point[0] = x; point[1] = fy; point[2] = fz; } else {
      const a = Math.min(Math.PI, film_ / lip), behind = Math.max(0, film_ - rolled), c = Math.cos(a), round = a < Math.PI ? Math.sin(a) : 0, gy = (oy - iy) / 2, gz = (oz - iz) / 2, r = Math.hypot(gy, gz);
      const px = w + r * round - behind, py = (oy + iy) / 2 + c * gy, pz = (oz + iz) / 2 + c * gz;
      point[0] = open > 0 ? mix(px, x, open) : px; point[1] = open > 0 ? mix(py, fy, open) : py; point[2] = open > 0 ? mix(pz, fz, open) : pz;
    }
    // To the robot's millimetres, along the tape's own way once it is behind the inlet.
    const q = -point[0];
    if (q !== ring.q || s !== ring.s || way !== ring.way) { ring.q = q; ring.s = s; ring.way = way; ring.low = sagOf(way, q); if (q > reel.inlet) { reel.at(way, q, ring.at); ring.low += wander(reel, way, q, reel.total - s); } }
    if (q > reel.inlet) { const [px, py, nx, ny] = ring.at; into[0] = px + nx * point[1]; into[1] = py + ny * point[1]; } else { into[0] = reel.mouth - way.off + q; into[1] = point[1]; }
    into[2] = REEL.axis + point[2] + ring.low; return into;
  }
  const turning = {}, kept = { key: '', wall: 0, open: 0, at: new Float32Array(R * N * 3) };
  const put = (out, v, p) => { out[3 * v] = p[0]; out[3 * v + 1] = p[1]; out[3 * v + 2] = p[2]; };
  const index = (hand = 1) => { const list = new Uint32Array((R - 1) * N * 6); let k = 0; for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, e = b + N; for (const v of hand > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e]) list[k++] = v; } return list; };
  const stripIndex = (hand = 1) => { const list = new Uint32Array(4 * (J - 1) * (W - 1) * 6); let k = 0; body.sides.forEach(([face, side], n) => { const turn = face * side * hand; for (let j = 0; j < J - 1; j++) for (let i = 0; i < W - 1; i++) { const a = n * J * W + j * W + i, b = a + 1, c = a + W, e = c + 1; for (const v of turn > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e]) list[k++] = v; } }); return list; };
  return Object.freeze({ body, film: M, length: L, rings: R, columns: N, vertices: R * N, stripVertices, stripStations: J, stripColumns: W, paid, wallAt, paidAt, index, stripIndex, lip, noseAt, least, places: S,
    tipAt: (w) => mix(w + lip, noseAt, opens(w)),
    // Half as thick as it is wound: the film over its rods, thin at its closed end.
    half: (s) => (s >= M ? 0 : mix(T.film + 0.15, 0.6, smooth((s - body.rodX[body.rods - 1] - 6) / (M - body.rodX[body.rods - 1] - 8)))),
    // The whole film once for a state of the tape: every ring where it is (robot millimetres).
    surface(way, reel) {
      const key = `${way.paid}|${way.off}`; if (kept.key === key) return kept.at;
      const w = wallAt(way.paid), open = opens(w), f = ringOf(Math.min(w, L)), r0 = f.j * N, t = f.t, out = kept.at;
      for (let c = 0; c < N; c++) { const a = 3 * (r0 + c), b = a + 3 * N; edgeY[c] = mix(film[a + 1], film[b + 1], t); edgeZ[c] = mix(film[a + 2], film[b + 2], t); }
      for (let r = 0, v = 0; r < R; r++) { const s = S[r], h = lift(s); for (let c = 0; c < N; c++, v++) put(out, v, turnOver(s, film[3 * v], edgeY[c], edgeZ[c], inY[c] * h, inZ[c], w, open, film[3 * v + 1], film[3 * v + 2], reel, way)); }
      kept.key = key; kept.wall = w; kept.open = open; return out;
    },
    // The body's own skin: the wall, the lips, and the tape as far back as the mouth. What is further back waits at its last ring.
    positions(way, reel, out, outBead, outCut) {
      const from = this.surface(way, reel), { wall: w, open } = kept; let last = R - 1; while (last > 1 && S[last - 1] - way.paid > T.within) last -= 1;
      for (let r = 0, v = 0; r < R; r++) {
        const j = Math.min(r, last), s = S[j], out_ = s <= w, turned = clamp01((s - w) / rolled), back = clamp01((s - w - rolled) / 40);
        for (let c = 0; c < N; c++, v++) {
          const k = j * N + c; for (let i = 0; i < 3; i++) out[3 * v + i] = from[3 * k + i];
          if (outBead) { outBead[4 * v] = s; outBead[4 * v + 1] = bead[4 * k + 1]; outBead[4 * v + 2] = bead[4 * k + 2]; outBead[4 * v + 3] = out_ ? bead[4 * k + 3] : mix(bead[4 * k + 3], 0.75, turned * (1 - open)); }
          if (outCut) { outCut[2 * v] = shade[2 * k] * mix(1, 0.12, back * (1 - open)); outCut[2 * v + 1] = shade[2 * k + 1]; }
        }
      }
      return out;
    },
    // The tape from the mouth back to the spool, the same rings: a skin of its own, as it is seen in the open and not in the body.
    tapePositions(way, reel, out, outBead) {
      const from = this.surface(way, reel); let first = R - 1; while (first > 0 && S[first] - way.paid > T.within) first -= 1;
      for (let r = 0, v = 0; r < R; r++) {
        const j = Math.max(r, first);
        for (let c = 0; c < N; c++, v++) { const k = j * N + c; for (let i = 0; i < 3; i++) out[3 * v + i] = from[3 * k + i]; if (outBead) { outBead[4 * v] = S[j]; outBead[4 * v + 1] = inZ[c]; outBead[4 * v + 2] = Math.sign(inY[c]) || 1; outBead[4 * v + 3] = M - S[j]; } }
      }
      return out;
    },
    stripPositions(way, reel, out, outBead, outCut) {
      const w = wallAt(way.paid), open = opens(w);
      for (let n = 0, v = 0; n < 4; n++) for (let j = 0; j < J; j++) {
        const s = stripS[j], back = s > w + rolled ? 0.25 : 1;
        for (let i = 0; i < W; i++, v++) {
          put(out, v, turnOver(s, strip[3 * v], strip[3 * v + 1], strip[3 * v + 2], stripIn[2 * v], stripIn[2 * v + 1], w, open, strip[3 * v + 1], strip[3 * v + 2], reel, way));
          if (outBead) for (let k = 0; k < 4; k++) outBead[4 * v + k] = stripBead[4 * v + k];
          if (outCut) { outCut[2 * v] = stripCut[2 * v] * back; outCut[2 * v + 1] = stripCut[2 * v + 1]; }
        }
      }
      // (and the rods that are just turning over, a stiff rod in cloth that bends)
      for (let k = 0; k < body.rods; k++) if (body.rodX[k] > w - 1 && body.rodX[k] < w + rolled + 12) body.sides.forEach(([face], n) => { const rod = this.rod(k, face, way, reel, turning), [lx, ly] = rod.along; liftOff(out, n, k, rod.at, rod.along, [-face * ly, face * lx], Math.sin(rod.tilt), rod.size, 3); });
      return out;
    },
    // Rod k of a face, out: at, its middle in the robot's millimetres; along, which way the film runs there in plan, towards the mouth (it leans that way, and turns with it).
    rod(k, face, way, reel, out) {
      const w = wallAt(way.paid), at = body.rod(k, face, 1, out), s = at.x, drop = dropAt(s), y = at.y - face * drop, p = turnOver(s, s, y, at.z, face * T.rod, at.z, w, 0, y, at.z, reel, way, [0, 0, 0]), a = clamp01((s - w) / rolled) * Math.PI;
      out.at = p; out.along = a < Math.PI ? [Math.cos(a), face * Math.sin(a)] : [-1, 0];
      if (a >= Math.PI) { const q = s - w - rolled - w; if (q > reel.inlet) { reel.at(way, q, spot); out.along = [-spot[4], -spot[5]]; } }
      return out;
    } });
}

// Its converter: the round one's flange, a funnel with four flat slopes, and a mouth a rod's length high and as low as the tape needs, over which
// the cloth is drawn. The photograph shows such a funnel, blue, with the black cloth from its narrow end on; its measures are schematic.
const IN = 25.4, TURN = 7;
export const BAMBOO_CONVERTER = Object.freeze({ flange: [5.94 * IN / 2, 10.94 * IN / 2], thick: 0.2 * IN, foot: [2.5 * IN, 5 * IN], neck: 56, collar: BAMBOO_TAPE.collar, wall: 3.6, outside: BAMBOO_TAPE.neck });
function outlineOf([hy, hz], corner, grow = 0) {
  const out = [], c = Math.max(0.01, corner + grow), y = hy + grow - c, z = hz + grow - c;
  for (const [sy, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= TURN; k++) { const a = HALF * (from + k / TURN), ny = Math.cos(a), nz = Math.sin(a); out.push([sy * y + c * ny, sz * z + c * nz, ny, nz]); }
  return out;
}
export function bambooConverterGeometry(MM) {
  const position = [], normal = [], index = [], C = BAMBOO_CONVERTER, T = C.thick, neck = C.neck, tip = C.neck + C.collar;
  const lean = (x) => 1 - smooth((x - T) / (neck - T));
  const band = (a, xa, b, xb, axial = null) => {
    const base = position.length / 3, n = a.length;
    for (const [ring, x] of [[a, xa], [b, xb]]) for (let i = 0; i < n; i++) {
      const [y, z, ny, nz] = ring[i], run = (b[i][0] - a[i][0]) * ny + (b[i][1] - a[i][1]) * nz, long = xb - xa, l = Math.hypot(run, long) || 1;
      position.push(x, y, z); if (axial !== null) normal.push(axial, 0, 0); else normal.push(-run / l, ny * long / l, nz * long / l);
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(base + i, base + j, base + n + i, base + j, base + n + j, base + n + i); }
  };
  const flange = outlineOf(C.flange, 0.5 * IN), inset = outlineOf(C.flange, 0.5 * IN, -0.9), foot = outlineOf(C.foot, 9), inner = outlineOf(C.foot, 9, -5), mouth = outlineOf(C.outside, BAMBOO_TAPE.corner), bore = outlineOf(C.outside, BAMBOO_TAPE.corner, -C.wall), lip = outlineOf(C.outside, BAMBOO_TAPE.corner, -0.9);
  band(inner, 0, flange, 0, -1); band(flange, 0, flange, T - 0.9); band(flange, T - 0.9, inset, T); band(inset, T, foot, T, 1);
  band(foot, T, mouth, neck); band(mouth, neck, mouth, tip - 0.9); band(mouth, tip - 0.9, lip, tip); band(lip, tip, bore, tip, 1); band(bore, tip, bore, neck); band(bore, neck, inner, 0);
  const P = new Float32Array(position.length), Nn = new Float32Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], up = OUTLET.z + position[i + 2] * MM;
    P[i] = OUTLET.back.x + OUTLET.lean * mix(OUTLET.z - OUTLET.back.z, up - OUTLET.back.z, lean(x)) - (x + 0.08) * MM; P[i + 1] = position[i + 1] * MM; P[i + 2] = up;
    Nn[i] = -normal[i]; Nn[i + 1] = normal[i + 1]; Nn[i + 2] = normal[i + 2];
  }
  const I = Uint32Array.from(index);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * (Nn[a] + Nn[b] + Nn[c]) + n[1] * (Nn[a + 1] + Nn[b + 1] + Nn[c + 1]) + n[2] * (Nn[a + 2] + Nn[b + 2] + Nn[c + 2]) < 0) { const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; }
  }
  return { position: P, normal: Nn, index: I };
}
// The body's own mouth on it: the funnel's narrow end, on the outlet's axis.
export const bambooMouthOf = (MM) => [OUTLET.back.x + OUTLET.lean * (OUTLET.z - OUTLET.back.z) - (BAMBOO_CONVERTER.neck + 0.08) * MM, 0, OUTLET.z];

// ===================================================================================================================
// The looks that are new here
// ===================================================================================================================
// The flat film: a body's fabric turned inside out, so what is seen of it is its uncoated face, charcoal and soft, in the long loose folds of a sleeve
// laid flat. (tourBead: mm along the film, mm across the tape, which of its two sides, mm to the film's end, where it is pressed shut.)
const NOISE = `float tapeHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tapeNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(tapeHash(i), tapeHash(i + vec2(1.0, 0.0)), u.x), mix(tapeHash(i + vec2(0.0, 1.0)), tapeHash(i + vec2(1.0, 1.0)), u.x), u.y); }`;
// ribs: { first, spacing, rods }: the bamboo inside it, which shows as a row of soft ridges.
const flatLook = (ribs = null) => Object.freeze({ color: '#34383d', roughness: 0.72, metalness: 0, side: 'double', shader: Object.freeze({ key: `tour-vine-flat${ribs ? '-ribs' : ''}`, uniforms: {},
  vertexHead: 'attribute vec4 tourBead;\nvarying vec4 vTape;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvTape = tourBead;']],
  fragmentHead: `varying vec4 vTape;
${NOISE}
// (the folds: long ones along the tape, short slanting creases across them; x: height, yz: how it runs along and across)
float flatHeight(vec2 at) { return 1.5 * tapeNoise(at / vec2(150.0, 13.0)) + 0.55 * tapeNoise(at / vec2(46.0, 7.0) + 40.0) + 0.5 * tapeNoise(vec2(at.x / 15.0 + at.y / 38.0, at.y / 31.0 - at.x / 90.0) + 90.0); }
vec2 flatSlope(vec2 at) { float e = 0.7, h = flatHeight(at); return vec2(flatHeight(at + vec2(e, 0.0)) - h, flatHeight(at + vec2(0.0, e)) - h) / e; }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	vec2 flatAt = vec2(vTape.x, vTape.y + 400.0 * step(0.0, vTape.z)), flatX = vec2(dFdx(vTape.x), dFdx(vTape.y)), flatY = vec2(dFdy(vTape.x), dFdy(vTape.y));
	float flatPx = max(length(flatX), length(flatY)), flatNear = 1.0 - smoothstep(2.5, 7.0, flatPx);
	{
		float broad = tapeNoise(flatAt / vec2(70.0, 26.0) + 7.0), seam = smoothstep(1.4 + flatPx, 0.4, abs(vTape.w - 7.0)) + 0.6 * smoothstep(1.2 + flatPx, 0.4, abs(vTape.w - 13.0));
		diffuseColor.rgb *= 1.0 + 0.34 * (broad - 0.5) - 0.5 * min(1.0, seam) * flatNear;${ribs ? `
		float rib = abs(mod(vTape.x - ${(ribs.first - ribs.spacing / 2).toFixed(2)}, ${ribs.spacing.toFixed(2)}) - ${(ribs.spacing / 2).toFixed(2)}), ribbed = step(${(ribs.first - ribs.spacing / 2).toFixed(2)}, vTape.x) * step(vTape.x, ${(ribs.first + (ribs.rods - 0.5) * ribs.spacing).toFixed(2)});
		diffuseColor.rgb *= mix(1.0, 1.55 - 1.0 * smoothstep(0.8, 8.0 + flatPx, rib), ribbed * (1.0 - smoothstep(3.0, 9.0, flatPx)));` : ''}
	}`], ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		vec2 slope = 1.05 * flatSlope(flatAt) * mix(0.35, 1.0, flatNear) * smoothstep(1.0, 14.0, vTape.w);
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
		float way = dot(px, r1) < 0.0 ? -1.0 : 1.0;
		vec3 ts = normalize((r1 * flatX.x + r2 * flatY.x) * way + 1e-12), tu = normalize((r1 * flatX.y + r2 * flatY.y) * way + 1e-12);
		normal = normalize(normal - (ts * slope.x + tu * slope.y));
	}`]] }) });
// The strip: black woven cloth, blacker than any body, dead matt. Its creases and its paler cut edges are on the cloth, so that they
// show it running. (tourBead: mm along it, mm from its middle, half its width.)
const STRIP_LOOK = Object.freeze({ color: '#0b0b0d', roughness: 0.86, metalness: 0, side: 'double', shader: Object.freeze({ key: 'tour-vine-strip', uniforms: {},
  vertexHead: 'attribute vec4 tourBead;\nvarying vec4 vTape;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvTape = tourBead;']],
  fragmentHead: `varying vec4 vTape;\n${NOISE}`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	{
		float px = max(length(vec2(dFdx(vTape.x), dFdy(vTape.x))), length(vec2(dFdx(vTape.y), dFdy(vTape.y)))), fine = 1.0 - smoothstep(0.25, 0.7, px), far_ = 1.0 - smoothstep(4.0, 9.0, px);
		float twill = sin((vTape.x + vTape.y) * 3.4) * 0.5 + 0.5, crease = tapeNoise(vec2(vTape.x / 9.0 + vTape.y / 34.0, 3.0)), broad = tapeNoise(vec2(vTape.x / 47.0, vTape.y / 30.0 + 9.0));
		diffuseColor.rgb *= 1.0 + 0.5 * (twill - 0.5) * fine + (2.2 * smoothstep(0.7, 0.95, crease) + 0.8 * (broad - 0.5)) * far_;
		diffuseColor.rgb += vec3(0.014, 0.0145, 0.0155) * (smoothstep(vTape.z - 1.6 - px, vTape.z - 1.0, abs(vTape.y)) + 0.7 * smoothstep(1.0 + 0.7 * px, 0.4, abs(abs(vTape.y) - vTape.z + 5.5)) * far_);
	}`]] }) });

// ===================================================================================================================
// The three vines on the one robot
// ===================================================================================================================
// The lengths are the bodies' own modules'. `tail`: how far behind its roll a body's module still draws the film, before the flat film here takes over.
export const VINES = Object.freeze(['round', 'chamber', 'bamboo']);
export const ROUND_VINE = Object.freeze({ length: 660, tail: 22, mouth: -189.9 });
// How far a converter goes off its place until the strip's end is out of the robot and out of the picture as well (mm past that point).
export const CLEAR_OFF = 1260;

// A body that is drawn by the bodies' modules, as a function of the tape: read off its own surface, so that the strip begins where its film ends. `end(g)`: [s of its last
// place, x of it]; the pairs between are straight lines, close enough together that none is more than half a millimetre out.
function paidTable(places, end) {
  const g = Float64Array.from(places), paid = g.map((v) => { const [s, x] = end(v); return s + x; });
  for (let k = 1; k < g.length; k++) if (!(paid[k] > paid[k - 1])) paid[k] = paid[k - 1] + 1e-3; // (never back)
  const last = g.length - 1;
  return Object.freeze({ from: paid[0], to: paid[last], at(value) { let k = 0; while (k < last - 1 && value > paid[k + 1]) k += 1; return mix(g[k], g[k + 1], clamp01((value - paid[k]) / (paid[k + 1] - paid[k]))); }, paidAt(v) { let k = 0; while (k < last - 1 && v > g[k + 1]) k += 1; return mix(paid[k], paid[k + 1], clamp01((v - g[k]) / (g[k + 1] - g[k]))); } });
}

// How much is left of the pail's milky wall where the spool behind it is what the picture is about (the wall in the published photograph of the
// first build is about as clear: the spool, its flange and the film on it are seen sharp through it).
export const CLEAR_WALL = 0.36;
// How far the loosened screws stand out of a converter's flange, mm: clear of the outlet, their ends still in the flange's holes, so that they go with it.
export const SCREWS_OUT = 14;

// The kit: every part of the three vines, for a rig's `procedural` list, and where each part of theirs is in a pose.
//   state(pose): { vine: 0 round, 1 three-chamber, 2 bamboo, or -1 none (with home: the package's own parts as they stand); paid: 0 (all the way in) to 1 (all the way out);
//                  off: 0 (on the outlet) to 1 (it and its strip out of the picture); screws: 0 (in) to 1 (out); see: 1 solid, less = the body's film seen through;
//                  clear: 0 the pail's wall as it is, 1 clear enough to watch the spool turn }
//   nodes: the package's own names { spool (all that turns with it), round (what is the round converter's set), stub (its drawn film's end), screws, wall (the pail) }.
export function vineSpoolKit({ MM, name = 'tour-reel', state, nodes, side = 1, options = {} }) {
  const chamberMouth = mouthOf(MM), bambooMouth = bambooMouthOf(MM), up = REEL.axis * MM, frameAt = (x) => bodyFrame({ origin: [x, 0, up], x: [-1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: MM });
  const at = (pose) => stateOf(pose), hand = -1, toSource = (out, count) => { for (let i = 0; i < 3 * count; i++) out[i] *= MM; return out; };
  const skin = (spec) => Object.freeze({ cutMarks: true, beadCoords: 4, cast: true, receive: false, unlined: true, ...spec });

  // ---- the round one ----
  const R0 = { ...ROUND_VINE, ...options.round }, roundParts = roundBodyParts({ name: `${name}-round`, frame: frameAt(R0.mouth * MM), progress: (pose) => grownAt(0, pose), options: { length: R0.length, tail: R0.tail } }), round = roundParts.body;
  const scratch = { out: new Float32Array(3), bead: new Float32Array(4) }, room = (count) => { if (scratch.out.length < 3 * count) { scratch.out = new Float32Array(3 * count); scratch.bead = new Float32Array(4 * count); } return scratch; };
  const roundEnd = (g) => { const { out, bead } = room(round.vertices); round.positions(g, out, bead); const v = round.vertices - 1; return [bead[4 * v], out[3 * v]]; };
  const last = [0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.45, 0.56, 0.68, 0.82, 1].map((v) => round.grown + (1 - round.grown) * v);
  // (once the closed end itself comes out there is no flat film left)
  const roundFrom = (g) => { const { w, m } = round.shapeOf(g); return m > 0 ? round.film : Math.min(round.film, w + round.rolled + Math.min(round.tail, round.film - w - round.rolled) - 3); };

  // ---- the three-chamber one ---- (its module draws the tail 86 mm back; here only as far as the converter's neck)
  const chamberParts = mountedChamberParts({ name: `${name}-chamber`, MM, frame: frameAt(chamberMouth[0]), growth: (pose) => grownAt(1, pose) }), mounted = mountedChamber({ back: 44 });
  const chamberEnd = (g) => { const { out, bead } = room(mounted.vertices), N = mounted.columns, j = (mounted.vertices / N - 1) * N; mounted.positions(g, out, bead); return [bead[4 * j], out[3 * j]]; };
  const chamberPlaces = [0, 0.03, 0.08, 0.2, 0.4, 0.55, 0.64, 0.7, 0.75, 0.79, 0.83, 0.87, 0.9, 0.93, 0.955, 0.975, 0.99, 1];

  // ---- the bamboo one ----
  const grown = bambooGrowth(options.bamboo), bambooParts = bambooBodyParts({ name: `${name}-bamboo`, frame: frameAt(bambooMouth[0]), progress: () => 1, options: options.bamboo });

  // Each: its tape's lengths, its reel, how far it is grown at a length of tape, and what of its film is flat.
  const vines = [
    { film: round.film, mouth: R0.mouth, table: paidTable([0, round.grown, ...last.slice(1)], roundEnd), half: (s) => mix(1.7, 0.5, smooth((s - round.film + 16) / 14)),
      from: roundFrom, neck: 0.5, wide: (s, q) => mix(mix(38, 57, smooth((q - 50) / 38)), 11.5, smooth((s - round.film + 70) / 68)), rope: 10.5, pleats: 5, clear: 1.5 },
    { film: mounted.length, mouth: chamberMouth[0] / MM, table: paidTable(chamberPlaces, chamberEnd), half: (s) => mix(1.9, 0.6, smooth((s - mounted.length + 14) / 12)),
      from: (g, table) => Math.min(mounted.length, table.paidAt(g) + 40), neck: 1, wide: () => 60, rope: 0, pleats: 7, lies: 2.2, clear: 1.5 },
    { film: grown.film, mouth: bambooMouth[0] / MM, table: Object.freeze({ from: grown.paid[0], to: grown.paid[1], at: (value) => (value - grown.paid[0]) / (grown.paid[1] - grown.paid[0]) }), half: grown.half, neck: 1, lies: 2.6, inlet: 26, clear: 3.2 },
  ].map((vine, k) => {
    const S = { ...STRIP, ...options.strip }, bodyHalf = vine.half;
    // The strip is as long as it has to be: from the end of the body that is all the way out, back through it and in, and a turn and a bit round the core.
    const inlet = vine.inlet ?? REEL.inlet, half = (strip) => (a) => (a < strip ? S.half : Math.max(S.half, bodyHalf(vine.film - (a - strip))));
    const first = vineReel({ mouth: vine.mouth, film: vine.film, strip: 1000, half: half(1000), side, inlet, clear: vine.clear });
    const strip = vine.table.to + first.solve(vine.film + 1000 - 330 - S.turns * TAU * REEL.spool.core).wayIn + S.turns * TAU * REEL.spool.core - vine.film;
    const reel = vineReel({ mouth: vine.mouth, film: vine.film, strip, half: half(strip), side, inlet, clear: vine.clear });
    const inside = reel.solve(vine.table.from), offAll = reel.total - vine.table.from - (inside.l3 + inside.l2) + CLEAR_OFF;
    return Object.freeze({ ...vine, key: VINES[k], strip, reel, offAll, tape: stripTape(reel, { ...S, neck: vine.neck, over: vine.neck < 1 ? 0 : S.over, lies: vine.lies, out: vine.table.to }), flat: vine.wide ? flatFilm(reel, { wide: vine.wide, half: vine.key === 'chamber' ? 1.7 : 1.5, rope: vine.rope, pleats: vine.pleats }) : null });
  });

  // ---- one pose ----
  // (the last few states are kept: every part of a frame asks for the same one)
  const memo = new Map();
  function stateOf(pose) {
    const { vine = 0, paid = 1, off = 0, screws = 0, see = 1, clear = 0, home = false } = state(pose), key = `${vine}|${paid}|${off}`;
    let found = memo.get(key);
    if (!found) {
      const v = vines[vine]; found = { key, vine, paid, off };
      if (v) { found.mm = mix(v.table.from, v.table.to, clamp01(paid)); found.offMm = clamp01(off) * v.offAll; found.way = v.reel.solve(found.mm, found.offMm); found.grown = v.table.at(found.mm); }
      if (memo.size > 6) memo.delete(memo.keys().next().value);
      memo.set(key, found);
    }
    return { ...found, screws, see, clear, home };
  }
  const grownAt = (k, pose) => { const now = stateOf(pose); return now.vine === k ? now.grown : 1; };
  const only = (k, make) => (pose) => { const now = at(pose); return now.vine === k ? make(now) : 'off'; };
  const rest = vines[0].reel.solve(vines[0].table.from).angle;
  // The spool's own angle: with a body on the outlet, exactly what the tape on it says. While a converter is drawn off or put on, in a second or two
  // instead of the minutes it takes, the whole strip runs off or on, a turn in every picture at the most: the spool's flange, which has a
  // flat, would flicker. There the spool is drawn turning the same way and to the same place, by one turn and what is over.
  const few = new Map(), slowly = (now) => {
    const v = vines[now.vine], key = `${now.vine}|${now.mm}`; let is = few.get(key);
    if (!is) { const on = v.reel.solve(now.mm).angle, all = v.reel.solve(now.mm, v.offAll).angle - on, over = all % TAU; is = { on, by: Math.abs(all) > 2 * TAU ? (over + Math.sign(all) * TAU) / all : 1 }; if (few.size > 8) few.clear(); few.set(key, is); }
    return is.on + (now.way.angle - is.on) * is.by;
  };
  const angleOf = (pose) => { const now = at(pose); return now.way ? (now.offMm > 0 ? slowly(now) : now.way.angle) - rest : vines[0].reel.solve(vines[0].reel.total + 50).angle - rest; };

  // ---- the parts ----
  const parts = [], owner = new Map(), mine = (part, k, moves, seen = false) => { parts.push(part); owner.set(part.name, { vine: k, moves, seen }); };
  vines.forEach((v, k) => {
    mine(skin({ name: `${name}-strip-${v.key}`, vertices: v.tape.vertices, material: STRIP_LOOK, cutMarks: false, index: () => v.tape.index(hand), changed: only(k, ({ key }) => key),
      positions(pose, out, attributes) {
        const now = at(pose); v.tape.positions(now.way, out);
        const bead = attributes?.tourBead.array; if (bead) for (let j = 0, i = 0; j < v.tape.stations; j++) for (let c = 0; c < v.tape.columns; c++, i++) { bead[4 * i] = v.tape.place[j]; bead[4 * i + 1] = ((2 * c) / (v.tape.columns - 1) - 1) * v.tape.wide / 2; bead[4 * i + 2] = v.tape.wide / 2; }
        return toSource(out, v.tape.vertices);
      } }), k, false);
    if (!v.flat) return;
    mine(skin({ name: `${name}-flat-${v.key}`, vertices: v.flat.vertices, material: flatLook(), cutMarks: false, index: () => v.flat.index(hand), changed: only(k, ({ key }) => key),
      positions(pose, out, attributes) { const now = at(pose); v.flat.positions(now.way, v.from(now.grown, v.table), out, attributes?.tourBead?.array); return toSource(out, v.flat.vertices); } }), k, false);
  });
  mine(roundParts.parts[0], 0, true, true);
  const place = (out) => { const o = chamberMouth[0]; for (let i = 0; i < out.length; i += 3) { out[i] = o - out[i] * MM; out[i + 1] *= MM; out[i + 2] = up + out[i + 2] * MM; } return out; };
  mine(Object.freeze({ ...chamberParts.parts[0], positions(pose, out, attributes) { mounted.positions(grownAt(1, pose), out, attributes?.tourBead.array, attributes?.tourCut.array); return place(out); }, normals: (array) => mounted.normals(array) }), 1, true, true);
  mine(chamberParts.parts[1], 1, true); mine(chamberParts.parts[2], 1, true);
  mine(skin({ name: `${name}-bamboo`, vertices: grown.vertices, material: bambooParts.parts[0].material, index: () => grown.index(hand), changed: only(2, ({ key }) => key),
    positions(pose, out, attributes) { grown.positions(at(pose).way, vines[2].reel, out, attributes?.tourBead.array, attributes?.tourCut.array); return toSource(out, grown.vertices); } }), 2, false, true);
  mine(skin({ name: `${name}-bamboo-tape`, vertices: grown.vertices, material: flatLook(grown.body), cutMarks: false, index: () => grown.index(hand), changed: only(2, ({ key }) => key),
    positions(pose, out, attributes) { grown.tapePositions(at(pose).way, vines[2].reel, out, attributes?.tourBead?.array); return toSource(out, grown.vertices); } }), 2, false);
  mine(skin({ name: `${name}-bamboo-cloth`, vertices: grown.stripVertices, material: bambooParts.parts[2].material, index: () => grown.stripIndex(hand), changed: only(2, ({ key }) => key),
    positions(pose, out, attributes) { grown.stripPositions(at(pose).way, vines[2].reel, out, attributes?.tourBead.array, attributes?.tourCut.array); return toSource(out, grown.stripVertices); } }), 2, false, true);
  const rodPart = bambooParts.parts[1], count = 2 * grown.body.rods, tones = new Float32Array(3 * count), one = {}; rodPart.instancesAt({}, new Float32Array(16 * count), tones);
  mine(Object.freeze({ ...rodPart, name: `${name}-bamboo-rods`, changed: only(2, ({ key }) => key),
    instancesAt(pose, matrices, colours) {
      const { way } = at(pose), reel = vines[2].reel; let n = 0;
      for (let k = 0; k < grown.body.rods; k++) for (const face of [1, -1]) {
        const rod = grown.rod(k, face, way, reel, one), m = 16 * n, c = Math.cos(rod.turn) * rod.size, s = Math.sin(rod.turn) * rod.size, st = Math.sin(rod.tilt), ct = Math.cos(rod.tilt), [ax, ay] = rod.along;
        // (upright: its length is the spool's axis, a hair askew as it lies on the body)
        matrices.set([c * ct * ax - s * ay, c * ct * ay + s * ax, -c * st, 0, -s * ct * ax - c * ay, -s * ct * ay + c * ax, s * st, 0, st * ax, st * ay, ct, 0, rod.at[0] * MM, rod.at[1] * MM, rod.at[2] * MM, 1], m);
        if (colours) for (let i = 0; i < 3; i++) colours[3 * n + i] = tones[3 * n + i];
        n++;
      }
      return n;
    } }), 2, false, true);
  mine(Object.freeze({ name: `${name}-bamboo-converter`, material: Object.freeze({ like: 'mat_printed_part_0' }), cast: false, receive: true, build: () => bambooConverterGeometry(MM) }), 2, true);

  const names = new Set(owner.keys()), spool = new Set(nodes.spool), roundSet = new Set(nodes.round), stub = new Set(nodes.stub || []), screwSet = new Set(nodes.screws || []), wall = new Set(nodes.wall || []), AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
  return Object.freeze({ parts: Object.freeze(parts), names, vines: Object.freeze(vines), growth: grown, round, mounted, stateOf, angleOf,
    has: (part) => names.has(part), hasNode: (part) => spool.has(part) || roundSet.has(part) || stub.has(part) || screwSet.has(part) || wall.has(part),
    // A part of the kit's own, in the robot's own axes (the rig turns the whole robot afterwards).
    place(part, pose) {
      const own = owner.get(part), now = at(pose); if (!own || own.vine !== now.vine) return AWAY;
      return { position: own.moves ? [-now.offMm * MM, 0, 0] : [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true, ...(own.seen && now.see < 1 ? { opacity: now.see } : {}) };
    },
    // One of the package's own nodes: the spool turned about its axis; the round converter's set where the round body is; the screws in, or out in front of whatever converter there is.
    node(part, pose) {
      const now = at(pose), { name: is, position: p, quaternion: q } = part;
      if (spool.has(is)) {
        const a = angleOf(pose) % TAU, c = Math.cos(a), s = Math.sin(a), x = p[0] - REEL.spool.x * MM, y = p[1] - REEL.spool.y * MM, h = Math.sin(a / 2), k = Math.cos(a / 2);
        return { position: [REEL.spool.x * MM + c * x - s * y, REEL.spool.y * MM + s * x + c * y, p[2]], quaternion: [k * q[0] - h * q[1], k * q[1] + h * q[0], k * q[2] + h * q[3], k * q[3] - h * q[2]], visible: true };
      }
      if (wall.has(is)) return { position: p, quaternion: q, visible: true, opacity: 1 - (1 - CLEAR_WALL) * smooth(now.clear) };
      if (now.home) return { position: p, quaternion: q, visible: true };
      if (stub.has(is)) return { position: p, quaternion: q, visible: false };
      if (roundSet.has(is)) return { position: [p[0] - (now.offMm || 0) * MM, p[1], p[2]], quaternion: q, visible: now.vine === 0 };
      if (screwSet.has(is)) { const loose = SCREWS_OUT * smooth(now.screws), out = ((now.offMm || 0) + loose) * MM; return { position: [p[0] - out, p[1], p[2] + OUTLET.lean * loose * MM], quaternion: q, visible: now.vine >= 0 }; }
      return null;
    } });
}
