// POINT CLOUD NINE, the scanner's rules (project scanner): the arcade's lights go out and only what the beam touches can be seen, as points. Nine rounds; in each one a few things are
// asked for, one after the other: scan for it, mark it. The charge is all one has: the beam uses it up, waiting too, a little. Each round adds an idea to the ones before it (ROUNDS).
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: every number in here is chosen for play and none is a figure of the project's scanner; the hall and the floor on
// which something can stand are calculated from the hall's model (scan-hall.js), not measured. Players it was tuned with: tools/studio-play-20270119/scan.md.
import { HALL, THINGS, CELL, FLOOR, ROBOT } from './scan-hall.js';

export { HALL, THINGS, CELL, FLOOR, ROBOT };
export const STEP = 1 / 120; // s

const D = Math.PI / 180, clamp = (value, low = 0, high = 1) => (value < low ? low : value > high ? high : value), mix = (a, b, u) => a + (b - a) * u;
// A number from 0 to 1 for a pair of whole numbers, always the same one. (The same function as in race-core.js.)
export function chance(seed, n) {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((n | 0) + 0x6d2b79f5, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// ---- the nine rounds (PLAY) ----
// finds: things asked for; far: metres to them; beam: seconds of beam in a full charge; last: seconds it would last without; look: light of the free look round at the start; hints: s without a find until a ring shows the place, and its size
// copies: so many of the same shape in a wrong size to each thing, `ratio` times smaller or larger; fade: s in which a point loses two thirds of its light; mirrors: glasses that show a thing where it is not
// rovers: robots that drive at the scanner; pace: metres a second; carried: which of the things ride on one; axis: degrees a second, the head turns by itself and only its tilt is in the hand
export const ROUNDS = Object.freeze([
  { id: 'dark', name: 'Lights out', say: 'Hold and sweep. See it? Click it', finds: 7, far: [6, 9.4], beam: 34, last: 150, look: 0.14, hints: [[0.6, 12], [7, 7]] },
  { id: 'size', name: 'Right size only', say: 'Only one fits the green ring', finds: 7, far: [5.4, 10.5], beam: 44, last: 150, look: 0.08, copies: 2, ratio: 1.6, hints: [[16, 14]] },
  { id: 'rover', name: 'You are not alone', say: 'Hear it? Hold the beam on it', finds: 8, far: [6, 13], beam: 42, last: 150, look: 0.08, rovers: 1, pace: 1.1, hints: [[18, 14]] },
  { id: 'fade', name: 'Points fade', say: 'Remember where it stood', finds: 8, far: [6, 13], beam: 43, last: 150, look: 0.08, copies: 1, ratio: 1.45, fade: 6, hints: [[20, 15]] },
  { id: 'mirror', name: 'Mirrors lie', say: 'What stands in a frame is a reflection', finds: 7, far: [5.5, 13], beam: 31, last: 150, look: 0.06, mirrors: 3, copies: 1, copied: 2, ratio: 1.4, fade: 8 },
  { id: 'carry', name: 'It took one', say: 'Light it for a moment, then click', finds: 8, far: [6, 13], beam: 28, last: 140, look: 0.06, rovers: 1, pace: 1.4, carried: [1, 3, 4], fade: 8 },
  { id: 'axis', name: 'One axis stuck', say: 'It turns by itself. You only tilt', finds: 8, far: [5, 12], beam: 25, last: 140, look: 0.06, axis: 40, copies: 1, ratio: 1.4, fade: 12 },
  { id: 'two', name: 'Two of them', say: 'Listen left and right', finds: 8, far: [6, 13], beam: 25, last: 140, look: 0.05, rovers: 2, pace: 1.45, copies: 1, ratio: 1.35, fade: 8 },
  { id: 'nine', name: 'Point Cloud Nine', say: 'All nine, and everything at once', finds: 9, far: [5, 14], beam: 22, last: 140, look: 0.05, rovers: 1, pace: 1.5, copies: 1, copied: 3, ratio: 1.35, mirrors: 2, fade: 10, carried: [6] },
].map((r) => Object.freeze({ copies: 0, copied: 9, ratio: 1, fade: 0, mirrors: 0, rovers: 0, pace: 0, carried: [], axis: 0, hints: [], ...r })));

// ---- light: how much of the cloud shows in a direction, from 0 (dark) to 1 (every point there is) ----
export const BEAM = Object.freeze({ r: 5.5, power: 5.5 });     // degrees, soft towards the edge; light a second in the middle of it
export const HAND = Object.freeze({ most: 420, follow: 0.045, keys: 92, grow: 0.16, slow: 0.72 }); // the head follows a finger: degrees a second at most, s; keys: degrees a second, s to full speed, share of it while scanning
export const LOOK = 1.7;                                   // s of the free look round
export const RING = Object.freeze({ seconds: 0.8, reach: 8, more: 2.5, light: 0.35 }); // a find sends a ring of light through the hall: degrees, and so many more for each step of the chain
export const CLEAR = Object.freeze({ seconds: 3, dealt: 2 }); // s between two rounds, and when the new things stand (it is dark by then)

// ---- charge, marks, score (PLAY); 1 is a full charge ----
export const CHARGE = 0.05;                                 // for a find
export const WRONG = 0.1;                                   // a wrong mark costs so much
export const NOTHING = 0.03;                                // a mark where nothing shows
export const BUMP = 0.3;                                    // and so much a robot that runs into the scanner; the shake throws most of the cloud away
export const LOW = 0.22;                                    // from here on it beats
export const REACH = Object.freeze({ least: 0.8, most: 2.2, usual: 1.1 }); // degrees beside a thing that still count: more for a finger than for a mouse
const AGAIN = 0.25;                                         // s between two marks
export const DARK = 0.25;                                   // what shows less than this cannot be marked yet: nobody wins by heart
export const CHAIN = Object.freeze({ within: 3, most: 5 }); // a find for which no more than so many seconds of beam were used raises the factor by one; any other, a wrong mark or a bump sets it back
export const POINTS = Object.freeze({ find: 500, few: 500, over: 6, clear: 1000, left: 2000, turned: 150 }); // a find, more for little beam, none of that after `over` seconds of it; a round, the charge that is left; a robot sent away

// ---- the robots: they drive at the scanner; half a second of beam and they turn round ----
export const ROVER = Object.freeze({ long: 1.15, turns: 0.5, hit: 2.75, flee: 2.3, away: 5, wait: [0.8, 2.4], hold: 0.62, high: 0.16 }); // metres long; s of beam; metres from the eye where it touches the stand; metres a second and s of flight; s it waits; metres before its middle and over the floor where it holds a thing

// ---- the floor: where something can stand and drive ----
const bitsOf = (hex, n) => { const g = new Uint8Array(n); for (let i = 0; i < n; i += 1) g[i] = (parseInt(hex.substr(2 * (i >> 3), 2), 16) >> (i & 7)) & 1; return g; };
const [GW, GH] = FLOOR.size, OPEN = bitsOf(FLOOR.floor, GW * GH), AIR = bitsOf(FLOOR.air, GW * GH), EYE = HALL.eye[2];
export const placeOf = (cell) => [FLOOR.x + ((cell % GW) + 0.5) * FLOOR.cell, FLOOR.z + (Math.floor(cell / GW) + 0.5) * FLOOR.cell];
const cellOf = (x, z) => clamp(Math.floor((z - FLOOR.z) / FLOOR.cell), 0, GH - 1) * GW + clamp(Math.floor((x - FLOOR.x) / FLOOR.cell), 0, GW - 1);
const list = (open) => { const all = []; open.forEach((on, cell) => { if (!on) return; const [x, z] = placeOf(cell), yaw = Math.atan2(x, -z) / D; if (Math.abs(yaw) < 45) all.push([x, z, Math.hypot(x, z)]); }); return all; }, STANDS = list(OPEN), HANGS = list(AIR);
export const LOWEST = -28; // degrees: nothing that is asked for lies lower
// yaw, pitch and distance from the eye of a place in the hall (x to the right, y up from the floor, z towards the visitor)
export const seenFrom = (x, y, z) => { const far = Math.hypot(x, z), d = Math.hypot(far, y - EYE); return [Math.atan2(x, -z) / D, Math.asin((y - EYE) / d) / D, d]; };

// A thing at a place, `size` times as large as it usually is: what one sees of it from the eye.
function set(kind, x, z, size, more = {}, hang = 0) {
  const t = THINGS[kind], y = hang ? hang : t.tall * size / 2, [yaw, pitch, d] = seenFrom(x, y, z), far = Math.hypot(x, z), view = far < 6.4 ? 0 : far < 11 ? 1 : 2, b = t.views[view].box, high = t.side * size / d / D, wide = high / Math.cos(pitch * D);
  return { kind, id: t.id, size, x, y, z, yaw, pitch, d, view, wide, high, box: [yaw + (b[0] - 0.5) * wide, pitch + (b[1] - 0.5) * high, yaw + (b[2] - 0.5) * wide, pitch + (b[3] - 0.5) * high], ...more };
}
export const fits = (thing) => Math.max(THINGS[thing.kind].tall, THINGS[thing.kind].wide) * thing.size; // metres: the ring it just fills
export const middle = (thing) => [(thing.box[0] + thing.box[2]) / 2, (thing.box[1] + thing.box[3]) / 2];
const inside = (b, x, y, m = 0) => x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m;
const apart = (a, b, m = 1.2) => a[0] - m > b[2] || b[0] - m > a[2] || a[1] - m > b[3] || b[1] - m > a[3];
// its outline in squares of CELL degrees, row by row from the lower left
const NETS = new Map();
export function netOf(thing) {
  const key = `${thing.kind},${thing.view},${thing.box[0]},${thing.box[1]},${thing.flip ? 1 : 0}`; let net = NETS.get(key); if (net) return net; if (NETS.size > 400) NETS.clear();
  const [x0, y0, x1, y1] = thing.box, w = Math.max(1, Math.round((x1 - x0) / CELL)), h = Math.max(1, Math.round((y1 - y0) / CELL)), on = new Uint8Array(w * h), mask = maskOf(thing.kind, thing.view), b = THINGS[thing.kind].views[thing.view].box; let count = 0;
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const u = b[0] + (b[2] - b[0]) * (thing.flip ? 1 - (i + 0.5) / w : (i + 0.5) / w), v = b[1] + (b[3] - b[1]) * (j + 0.5) / h; if (mask[Math.min(23, Math.floor(24 * v)) * 24 + Math.min(23, Math.floor(24 * u))]) { on[j * w + i] = 1; count += 1; } }
  if (!count) { on.fill(1); count = on.length; } net = { w, h, on, count }; NETS.set(key, net); return net;
}
const MASKS = new Map(), maskOf = (kind, view) => { const key = 3 * kind + view; if (!MASKS.has(key)) MASKS.set(key, bitsOf(THINGS[kind].views[view].bits, 576)); return MASKS.get(key); };

// ---- who stands where in a round: first the things in the order in which they are asked for, then the wrong sizes, then the reflections ----
const AIRCRAFT = THINGS.findIndex((t) => t.id === 'aircraft');
export function deal(seed, n) {
  const round = ROUNDS[n - 1]; let least = null;
  for (let go = 0; go < 900; go += 1) {
    let k = 0; const roll = () => chance(seed + 977 * n, 1000 * go + (k += 1)), pick = (from) => from[Math.floor(from.length * roll())], things = [], mirrors = [], taken = [];
    const kinds = THINGS.map((unused, kind) => [roll(), kind]).sort((a, b) => a[0] - b[0]).map((pair) => pair[1]).filter((kind, i, all) => !(round.finds < 9 && kind === AIRCRAFT && (n === 1 || round.copies || round.mirrors || round.carried.includes(all.indexOf(kind)))));
    if (round.finds === 9 && (kinds.indexOf(AIRCRAFT) === round.carried[0] || kinds.indexOf(AIRCRAFT) < 3)) continue; // (it flies; nothing carries it, no mirror shows it, there is one size of it)
    const free = (t) => t.box[1] > LOWEST && taken.every((b) => apart(b, t.box)), put = (kind, [low, high], size, more, want = 0) => { // want: the distance it should have, about
      const from = kind === AIRCRAFT ? HANGS : STANDS; let best = null, off = 1e9; for (let i = 0; i < (want ? 70 : 24); i += 1) { const [x, z, d] = pick(from); if (!want && (d < low || d > high) || want && Math.abs(d - want) >= off) continue; const t = set(kind, x, z, size, more, kind === AIRCRAFT ? 3.3 : 0); if (!free(t) || t.box[2] - t.box[0] < 1.1) continue; best = t; off = Math.abs(d - want); if (!want) break; }
      if (best) taken.push(best.box); return best; };
    let good = true;
    for (let i = 0; i < round.finds && good; i += 1) { if (round.carried.includes(i)) { things.push({ kind: kinds[i], id: THINGS[kinds[i]].id, size: 1, rider: 0, box: [0, 0, 0, 0], d: 9 }); continue; } const t = put(kinds[i], n === 1 && !i ? [5.5, 6.8] : round.far, 1, {}); if (t && n === 1 && !i && Math.abs(t.yaw) > 20) good = false; if (t) things.push(t); else good = false; }
    if (!good) continue;
    // the same shape, a wrong size: nearer if it is smaller, farther if it is larger, so that all look alike until they are measured
    let copies = 0; for (let i = 0; i < round.finds; i += 1) { const t = things[i]; if (!round.copies || t.kind === AIRCRAFT || t.rider !== undefined || copies >= round.copied) continue; copies += 1; for (let c = 0; c < round.copies; c += 1) { const large = round.copies > 1 ? c > 0 : roll() < 0.5, size = large ? round.ratio : 1 / round.ratio, one = put(t.kind, round.far, size, { of: i }, clamp(t.d * size, 4.4, 15.5)); if (one) things.push(one); else good = false; } }
    // a mirror stands somewhere on the floor and is turned so that one sees a thing in it: there, as far behind the glass as the way of the light is long
    for (let m = 0, i = Math.floor(3 * roll()); m < round.mirrors && good; i += 1) {
      if (i > 40) { good = false; break; } const at = i % round.finds, t = things[at]; if (t.rider !== undefined || t.kind === AIRCRAFT || things.some((o) => o.ghost !== undefined && o.of === at) || copies && things.some((o) => o.of === at)) continue;
      let made = null; for (let go2 = 0; go2 < 60 && !made; go2 += 1) {
        const [x, z, d] = pick(STANDS); if (d < 5 || d > 10.5) continue; const px = t.x - x, pz = t.z - z, p = Math.hypot(px, pz); if (p < 1.6 || p > 6) continue; let nx = -x / d + px / p, nz = -z / d + pz / p; const long = Math.hypot(nx, nz); if (long < 1.1) continue; nx /= long; nz /= long; // (half the angle between the way to the eye and the way to the thing: the law of the mirror)
        const s = 2 * (px * nx + pz * nz), ghost = set(t.kind, t.x - s * nx, t.z - s * nz, 1, { of: at, ghost: m, flip: true }), glass = mirrorAt(x, z, nx, nz); if (glass.box[1] < LOWEST - 3 || glass.box[0] < -50 || glass.box[2] > 50 || !taken.every((b) => apart(b, glass.box, 0.8)) || !inside(glass.box, ghost.box[0], ghost.box[1], -0.7) || !inside(glass.box, ghost.box[2], ghost.box[3], -0.7)) continue; made = [ghost, glass];
      } if (!made) { if (i > 12) good = false; continue; } things.push(made[0]); mirrors.push(made[1]); taken.push(made[1].box); m += 1;
    }
    if (good) { least = { things, mirrors, go }; break; } if (!least && things.length >= round.finds) least = { things: things.filter((t) => t.ghost === undefined), mirrors: [], go: -1 };
  }
  return least;
}
export const GLASS = Object.freeze({ wide: 1.3, low: 0.06, high: 2, frame: 0.09 }); // metres
function mirrorAt(x, z, nx, nz) { // (the frame is straight; its two edges are seen from the eye under these angles)
  const ends = [-1, 1].map((s) => [x - s * nz * GLASS.wide / 2, z + s * nx * GLASS.wide / 2]), all = ends.flatMap(([a, b]) => [seenFrom(a, GLASS.low, b), seenFrom(a, GLASS.high, b)]);
  return { x, z, nx, nz, d: Math.hypot(x, z), box: [Math.min(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[0])), Math.max(...all.map((q) => q[1]))] };
}

// ---- a robot's way over the free floor ----
const NEXT = [-1, 1, -GW, GW, -GW - 1, -GW + 1, GW - 1, GW + 1];
function shut(state) { for (const tight of [1, 0.6, 0]) { const no = blocked(state, tight); if (!tight || flood(GATE, no)[1].filter((c) => Math.hypot(...placeOf(c)) >= 8).length > 80) return no; } } // (if things and mirrors wall it in before the scanner, it squeezes past them, and at last does not mind them)
function blocked(state, tight) { const no = new Uint8Array(GW * GH); if (tight) for (const { x, z, size = 1, y = 0, rider, ghost } of [...state.things, ...state.mirrors]) { if (rider !== undefined || ghost !== undefined || y > 2) continue; const r = tight * (0.62 + 0.25 * size), [cx, cz] = [Math.floor((x - FLOOR.x) / FLOOR.cell), Math.floor((z - FLOOR.z) / FLOOR.cell)]; for (let j = -4; j <= 4; j += 1) for (let i = -4; i <= 4; i += 1) if (Math.hypot(i, j) * FLOOR.cell < r && cx + i >= 0 && cx + i < GW && cz + j >= 0 && cz + j < GH) no[(cz + j) * GW + cx + i] = 1; } return no; }
function flood(from, no) { const far = new Int16Array(GW * GH).fill(-1), row = [from]; far[from] = 0; for (let q = 0; q < row.length; q += 1) { const c = row[q], cx = c % GW; for (const go of NEXT) { const to = c + go; if (to < 0 || to >= far.length || Math.abs((to % GW) - cx) > 1 || far[to] >= 0 || !OPEN[to] || no[to]) continue; far[to] = far[c] + 1; row.push(to); } } return [far, row]; }
const GATE = (() => { let best = 0, off = 1e9; STANDS.forEach(([x, z]) => { const q = Math.hypot(x, z + 2.6); if (q < off) { off = q; best = cellOf(x, z); } }); return best; })(); // (where the floor ends before the scanner's stand)
function lead(state, rover, to) { // a list of places from where it is to `to` (null: to the scanner)
  const no = shut(state), goal = to ?? GATE, [far] = flood(goal, no); let c = cellOf(rover.x, rover.z); if (far[c] < 0) { let near = 1e9, best = -1; far.forEach((q, i) => { if (q < 0) return; const [x, z] = placeOf(i), off = Math.hypot(x - rover.x, z - rover.z); if (off < near) { near = off; best = i; } }); c = best; }
  const way = []; let guard = 400; while (far[c] > 0 && guard) { guard -= 1; let next = c; for (const go of NEXT) { const q = c + go; if (q >= 0 && q < far.length && Math.abs((q % GW) - (c % GW)) <= 1 && far[q] >= 0 && far[q] < far[next]) next = q; } if (next === c) break; c = next; if (far[c] % 3 === 0) way.push(placeOf(c).map((v) => Math.round(v * 1000) / 1000)); }
  if (to === null) way.push([0, -1.6]); rover.way = way;
}
const dice = (state) => chance(state.seed + 4242, state.rolls += 1);
function somewhere(state, least, most = 99) { const [, row] = flood(GATE, shut(state)), all = row.filter((c) => { const [x, z] = placeOf(c), d = Math.hypot(x, z); return d >= least && d <= most && Math.abs(Math.atan2(x, -z) / D) < 44; }); return all.length ? all[Math.floor(all.length * dice(state))] : GATE; }
function drive(state) {
  const round = roundOf(state);
  state.rovers.forEach((r, i) => {
    if (r.wait > 0) { r.wait -= STEP; if (r.wait <= 0) { r.mood = 'come'; lead(state, r, null); state.events.push({ type: 'comes', rover: i }); } }
    const pace = r.wait > 0 ? 0 : r.mood === 'flee' ? ROVER.flee : round.pace * (1 + 0.06 * state.roundTime / 10); r.speed += clamp(pace - r.speed, -5 * STEP, 3 * STEP);
    if (r.way.length) { const [x, z] = r.way[0], dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d < 0.35 && r.way.length > 1) r.way.shift(); const to = Math.atan2(dx, -dz); let turn = (to - r.turn) % (2 * Math.PI); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI; r.turn += clamp(turn, -3.4 * STEP, 3.4 * STEP); const go = r.speed * Math.max(0.1, Math.cos(clamp(turn, -1.45, 1.45))) * STEP; r.x += Math.sin(r.turn) * go; r.z -= Math.cos(r.turn) * go; if (d < 0.35 && r.way.length === 1 && r.mood === 'flee') r.way = []; }
    r.d = Math.hypot(r.x, r.z); const [yaw, pitch, d] = seenFrom(r.x, 0.34, r.z); r.yaw = yaw; r.pitch = pitch; r.wide = Math.atan(0.52 * ROVER.long / d) / D;
    // the beam on it
    const on = state.scanning && Math.hypot((state.aim[0] - yaw) * Math.cos(pitch * D), state.aim[1] - pitch) < BEAM.r * 0.7 + 0.6 * r.wide; r.met = on; r.lit = clamp(r.lit + (on ? STEP : -0.7 * STEP), 0, ROVER.turns);
    if (r.lit >= ROVER.turns && r.mood === 'come' && r.d < 14) { r.mood = 'flee'; r.lit = 0; r.left = ROVER.away * (r.load !== null ? 0.45 : 1); state.score += POINTS.turned; state.events.push({ type: 'turned', rover: i }); lead(state, r, somewhere(state, 8)); }
    if (r.mood === 'flee') { r.left -= STEP; if (r.left <= 0 || !r.way.length) { r.mood = 'rest'; r.wait = mix(...ROVER.wait, dice(state)); r.way = []; } }
    if (r.mood === 'come' && r.d < ROVER.hit) { r.mood = 'flee'; r.left = ROVER.away; r.lit = 0; r.speed = 0; state.bumps += 1; state.chain = 1; state.battery -= BUMP; for (const t of state.things) { t.seen *= 0.1; t.light = t.light.map((v) => v * 0.1); } state.events.push({ type: 'bump', rover: i, yaw: r.yaw }); lead(state, r, somewhere(state, 8)); }
  });
  // what rides on one is where the robot is, and shows only while the light is fresh
  for (const t of state.things) { if (t.rider === undefined || t.found) continue; const r = state.rovers[t.rider], n = state.things.indexOf(t), mine = r && r.load === n; if (!mine) { t.box = [99, 99, 99, 99]; t.seen = 0; continue; } Object.assign(t, set(t.kind, r.x + Math.sin(r.turn) * ROVER.hold, r.z - Math.cos(r.turn) * ROVER.hold, t.size, { rider: t.rider }, ROVER.high + THINGS[t.kind].tall * t.size / 2)); t.seen = clamp(t.seen + (r.met ? 3.2 : -0.42) * STEP); }
}

export const roundOf = (state) => ROUNDS[state.round - 1];
function open(state, n) { // round n is dealt: everything in it stands, nothing of it shows
  state.round = n; const { things, mirrors } = deal(state.seed, n), round = ROUNDS[n - 1]; state.mirrors = mirrors; state.things = things.map((t) => ({ ...t, found: false, seen: 0, light: t.rider === undefined ? new Array(netOf(t).w * netOf(t).h).fill(0) : [] }));
  Object.assign(state, { wanted: 0, spent: 0, since: 0, chain: 1, hints: 0, hint: null, rings: [], battery: 1, roundTime: 0, rovers: [] });
  for (let i = 0; i < round.rovers; i += 1) { const [x, z] = placeOf(somewhere(state, 10)); state.rovers.push({ x, z, turn: Math.atan2(-x, z), speed: 0, mood: 'rest', wait: 3.5 + 5 * i, way: [], lit: 0, met: false, left: 0, d: Math.hypot(x, z), yaw: Math.atan2(x, -z) / D, pitch: -8, wide: 3, load: null }); } load(state);
}
const load = (state) => { const next = state.things.findIndex((t, i) => t.rider !== undefined && !t.found && i >= state.wanted); if (state.rovers[0]) state.rovers[0].load = next === state.wanted ? next : null; }; // (it takes a thing when that is asked for)

export function create({ seed = 1, options = {} } = {}) {
  const from = clamp(Math.round(options.from ?? 1), 1, ROUNDS.length), state = { seed, from, round: from, time: 0, phase: 'sweep', phaseTime: 0, rolls: 0, aim: [0, -9], speed: 0, way: [0, 0], side: 1, scanning: false, down: false, rest: 0, best: 1, found: 0, wrong: 0, bumps: 0, fooled: 0, cleared: from - 1, used: 0, score: 0, done: false, events: [] };
  open(state, from); state.events.push({ type: 'round', round: from }); return state;
}
export const wantedOf = (state) => state.things[state.wanted] ?? null;
// What share of a thing shows: what a player goes by.
export const shown = (thing) => (thing.rider !== undefined ? thing.seen : thing.seen / netOf(thing).count);

// The light one beat of the scanner leaves in a direction; the same for the rules and for the picture. A shot (an event of type 'shot') is a round spot { x, y, r }, a ring { x, y, from, to }
// (degrees from its middle) or an upright line { line: true, from, to } (yaw), each with its `power`. behind: what stands in the way, [yaw, pitch, half width, half height] each: no light falls there.
const soft = (q) => { const u = clamp((1 - q) / 0.6); return u * u * (3 - 2 * u); };
export function lightOf(shot, x, y) {
  if (shot.line) return x > shot.from && x <= shot.to ? shot.power : 0;
  const d = Math.hypot((x - shot.x) * Math.cos(y * D), y - shot.y); if (shot.to !== undefined) return d > shot.from && d <= shot.to ? shot.power : 0;
  if (d >= shot.r) return 0; if (shot.behind) for (const [a, b, w, h] of shot.behind) if (((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1) return 0; return shot.power * soft(d / shot.r);
}
// How far a shot can reach: [left, low, right, high].
export function reachOf(shot) {
  if (shot.line) return [shot.from, HALL.pitch[0], shot.to, HALL.pitch[1]]; const r = shot.to ?? shot.r, wide = r / Math.cos(clamp(Math.abs(shot.y) + r, 0, 60) * D); return [shot.x - wide, shot.y - r, shot.x + wide, shot.y + r];
}
function shoot(state, shot) {
  shot.type = 'shot'; state.events.push(shot); const [l, low, r, high] = reachOf(shot);
  for (const t of state.things) {
    const b = t.box; if (t.rider !== undefined || t.found || b[2] < l || b[0] > r || b[3] < low || b[1] > high) continue; const { w, h, on } = netOf(t), sx = (b[2] - b[0]) / w, sy = (b[3] - b[1]) / h;
    for (let j = 0, at = 0; j < h; j += 1) for (let i = 0; i < w; i += 1, at += 1) { if (!on[at]) continue; const more = lightOf(shot, b[0] + sx * (i + 0.5), b[1] + sy * (j + 0.5)); if (more > 0) { const was = t.light[at], now = Math.min(1, was + more); t.light[at] = now; t.seen += now - was; } }
  }
}

function mark(state, [x, y], reach) {
  const wide = clamp(reach || REACH.usual, REACH.least, REACH.most), wanted = wantedOf(state); state.rest = AGAIN;
  // what lies under the mark, or next to it
  let hit = null, off = 1e9; for (const t of state.things) { if (t.found || !inside(t.box, x, y, wide)) continue; const [mx, my] = middle(t), beside = Math.hypot(Math.max(0, t.box[0] - x, x - t.box[2]), Math.max(0, t.box[1] - y, y - t.box[3])) * 9 + Math.hypot(mx - x, my - y); if (beside < off) { off = beside; hit = t; } }
  if (hit && shown(hit) < DARK && shown(hit) > 0.06) { state.events.push({ type: 'dark', x, y }); return; } // (too little of it shows: that costs nothing)
  if ((!hit || hit !== wanted) && wanted.id === 'aircraft' && HALL.home.some((b) => inside(b, x, y, wide))) { state.events.push({ type: 'home', x, y }); return; } // (the one that belongs to the hall: right idea, wrong one)
  if (!hit && state.things.some((t) => t.found && inside(t.box, x, y, wide))) return; // (clicked twice)
  if (!hit || shown(hit) < DARK) { state.battery -= NOTHING; state.events.push({ type: 'nothing', x, y }); return; } // (the same answer whether something stands there in the dark or not)
  if (hit !== wanted) { const how = hit.ghost !== undefined && hit.of === state.wanted ? 'mirror' : hit.of === state.wanted ? (hit.size > 1 ? 'large' : 'small') : 'other'; state.wrong += 1; state.chain = 1; state.battery -= WRONG; if (how === 'mirror') state.fooled += 1; state.events.push({ type: 'wrong', x, y, how, id: hit.id }); return; }
  const { spent } = state, few = spent < CHAIN.within; state.chain = state.wanted && few ? Math.min(CHAIN.most, state.chain + 1) : 1; state.best = Math.max(state.best, state.chain);
  const points = Math.round((POINTS.find + POINTS.few * clamp(1 - spent / POINTS.over)) / 10) * 10 * state.chain, last = state.wanted === roundOf(state).finds - 1; hit.found = true; state.found += 1; state.score += points; state.battery = Math.min(1, state.battery + CHARGE);
  const [mx, my] = middle(hit); state.events.push({ type: 'find', thing: state.wanted, id: hit.id, x, y, points, chain: state.chain, spent, last }); state.rings.push({ x: mx, y: my, t: 0, reach: RING.reach + RING.more * state.chain }); state.wanted += 1; state.spent = 0; state.since = 0; state.hints = 0; state.hint = null; load(state);
  if (last) { state.cleared = state.round; const bonus = 10 * Math.round((POINTS.clear + POINTS.left * state.battery) / 10); state.score += bonus; if (state.round === ROUNDS.length) return finish(state, 'all'); state.phase = 'clear'; state.phaseTime = 0; state.events.push({ type: 'clear', round: state.round, bonus }); }
}

// input: aim [yaw, pitch] where a finger or the mouse points, or turn [-1..1, -1..1] from the keys; scan: the beam is on; mark: true (where the beam is) or { x, y, reach }.
export function step(state, input = {}) {
  state.events.length = 0; if (state.done) return state; const round = roundOf(state); state.time += STEP; state.phaseTime += STEP; state.rest = Math.max(0, state.rest - STEP);
  // the head
  const [ax, ay] = state.aim; let nx = ax, ny = ay;
  if (input.turn && (input.turn[0] || input.turn[1])) {
    const full = HAND.keys * (input.scan ? HAND.slow : 1), k = 1 - Math.exp(-STEP / (HAND.grow / 2)); state.way = [0, 1].map((i) => state.way[i] + (clamp(input.turn[i], -1, 1) * full - state.way[i]) * k); nx += state.way[0] * STEP; ny += state.way[1] * STEP;
  } else {
    state.way = [0, 0]; if (input.aim) { const k = 1 - Math.exp(-STEP / HAND.follow), dx = (input.aim[0] - ax) * k, dy = (input.aim[1] - ay) * k, far = Math.hypot(dx, dy), most = HAND.most * STEP, share = far > most ? most / far : 1; nx += dx * share; ny += dy * share; }
  }
  if (round.axis) { nx = ax + state.side * round.axis * STEP; if (Math.abs(nx) > 46) { nx = 46 * Math.sign(nx); state.side = -Math.sign(nx); } } // (one motor goes from end to end by itself)
  nx = clamp(nx, HALL.yaw[0], HALL.yaw[1]); ny = clamp(ny, HALL.pitch[0], HALL.pitch[1]); state.speed = Math.hypot(nx - ax, ny - ay) / STEP; state.aim = [nx, ny];
  // between two rounds
  if (state.phase === 'clear') {
    state.scanning = false; state.down = Boolean(input.mark); if (state.phaseTime >= CLEAR.dealt && state.round === state.cleared) { open(state, state.round + 1); state.events.push({ type: 'round', round: state.round }); }
    if (state.phaseTime >= CLEAR.seconds) { state.phase = 'sweep'; state.phaseTime = 0; } return state;
  }
  // points lose their light
  if (round.fade && Math.round(state.time / STEP) % 6 === 0) { const less = Math.exp(-6 * STEP / round.fade); for (const t of state.things) { if (t.found || !t.seen || t.rider !== undefined) continue; t.seen *= less; for (let i = 0; i < t.light.length; i += 1) t.light[i] *= less; } }
  // the light
  if (state.phase === 'sweep') {
    const u = (t) => clamp(t / LOOK), a = u(state.phaseTime - STEP), b = u(state.phaseTime), [l, r] = HALL.yaw;
    if (b > a) shoot(state, { line: true, from: mix(l, r, a), to: mix(l, r, b), power: round.look });
    if (b >= 1) { state.phase = 'hunt'; state.events.push({ type: 'hunt' }); }
  }
  state.scanning = Boolean(input.scan) && state.battery > 0;
  if (state.scanning) { const shot = { x: nx, y: ny, r: BEAM.r, power: BEAM.power * STEP }; if (state.rovers.length) shot.behind = state.rovers.map((r) => [r.yaw, r.pitch, r.wide * 0.9, r.wide * 0.62]); shoot(state, shot); }
  for (const ring of state.rings) { const wide = (t) => ring.reach * (1 - (1 - clamp(t / RING.seconds)) ** 1.7), from = wide(ring.t), to = wide(ring.t += STEP); if (to > from) shoot(state, { x: ring.x, y: ring.y, from: from || -1, to, power: RING.light * (1 - 0.6 * to / ring.reach) }); }
  if (state.rings.length && state.rings[0].t >= RING.seconds) state.rings.shift();
  if (state.phase === 'sweep') return state;
  // the charge
  const before = state.battery; state.roundTime += STEP; state.since += STEP; const first = state.round === 1 && !state.wanted; state.battery -= STEP * (first ? 0.5 : 1) * (1 / round.last + (state.scanning ? 1 / round.beam : 0)); if (state.scanning) { state.used += STEP; state.spent += STEP; } // (the very first thing: at half the price)
  if (state.rovers.length) drive(state);
  const pressed = Boolean(input.mark); if (pressed && !state.down && !state.rest) mark(state, typeof input.mark === 'object' ? [input.mark.x, input.mark.y] : state.aim, typeof input.mark === 'object' ? input.mark.reach : 0); state.down = pressed;
  if (state.done || state.phase === 'clear') return state;
  if (before >= LOW && state.battery < LOW) state.events.push({ type: 'low' });
  if (state.battery <= 0) { state.battery = 0; return finish(state, 'empty'); }
  const hint = round.hints[state.hints], thing = wantedOf(state);
  if (hint && thing.rider === undefined && state.since >= (state.round === 1 && state.wanted ? Math.max(8, hint[0]) : hint[0])) { const [x, y] = middle(thing), a = 6.283 * chance(state.seed + 5, 10 * state.wanted + state.hints), d = 0.45 * hint[1]; state.hints += 1; state.hint = { x: x + d * Math.cos(a), y: y + d * Math.sin(a), r: hint[1] }; state.events.push({ type: 'hint', ...state.hint }); }
  return state;
}
function finish(state, why) { state.done = true; state.phase = 'over'; state.why = why; state.events.push({ type: 'over', why, thing: state.wanted }); return state; }
export const result = (state) => (state.done ? { ok: state.why === 'all', finished: true, score: state.score, round: state.round, cleared: state.cleared, from: state.from, found: state.found, chain: state.best, wrong: state.wrong, bumps: state.bumps, seconds: state.time, missed: state.why === 'all' ? null : wantedOf(state).id } : null); // (finished: a go counts to its last bit of charge)

// ---- a player who sees what the screen shows: the points on each thing (`shown`), never where an unseen one stands, nor by himself which of two alike is the right one ----
// quick: degrees a second of the hand in a sweep; share: how much of a thing has to show until it can be known; think: s from then until the hand goes there; shake: degrees beside it; remembers: how likely a thing seen on the way
// is known again when it is asked for; muddle: chance of taking a wrong size or a reflection for the right one; lost: sweeps without a plan; react: s until he turns to a robot that is heard; near: metres at which he does
export const player = ({ quick = 95, share = 0.5, think = 0.3, shake = 0.4, remembers = 1, muddle = 0, lost = 0, pause = 0.3, react = 0.4, near = 6.5 } = {}) => (seed = 1) => {
  let count = 0, round = 0, wanted = -1, at = [0, -9], goal = null, wait = pause, done = 0, side = -1, press = 0, where = null, alarm = 0, wise = 1; const seen = new Map(), judged = new Map(), roll = () => chance(seed + 31, count += 1), rows = [-11, -18, -6, -25, 6, -14];
  const next = (state) => { if (roll() < lost) return [mix(-46, 46, roll()), mix(-26, 4, roll())]; const y = state.round === 1 || done % 12 < 10 ? rows[Math.floor(done / 2) % rows.length] : 9, end = 45 * side; done += 1; if (done % 2) return [clamp(-end, -45, 45), y]; side = -side; return [end, y]; };
  const to = (x, y, pace) => { const dx = x - at[0], dy = y - at[1], d = Math.hypot(dx, dy), go = Math.min(d, pace * STEP); at = [at[0] + dx / (d || 1) * go, at[1] + dy / (d || 1) * go]; return d - go; };
  return (state) => {
    if (state.done) return {}; if (press > 0) { press -= 1; return { aim: at, scan: false, mark: press > 6 ? where : false }; }
    if (state.round !== round) { round = state.round; seen.clear(); judged.clear(); wanted = -1; goal = null; done = 0; alarm = 0; } if (state.phase === 'clear') return { aim: at };
    state.things.forEach((t, i) => { if (t.found) { seen.delete(i); return; } if (shown(t) >= share && !seen.has(i) && (t.id === wantedOf(state)?.id || roll() < (remembers * 6 * STEP))) seen.set(i, state.time); });
    if (wanted !== state.wanted) { wanted = state.wanted; wait = pause; goal = null; judged.clear(); }
    // a robot comes: hold the beam on it (unless it carries what is asked for and shows enough of it: then click)
    const rover = state.rovers.reduce((a, r) => (r.mood === 'come' && (!a || r.d < a.d) ? r : a), null), thing = wantedOf(state), ride = thing.rider !== undefined, mine = ride && state.rovers[thing.rider];
    if (ride && shown(thing) >= Math.max(DARK, 0.6 * share)) { wait += STEP; const [x, y] = middle(thing), off = to(x + 1.2 * shake * Math.sin(3 * state.time), y, 2.2 * quick); if (off < 0.4 && wait > 0.6 * think) { wait = 0; press = 12; where = { x: at[0], y: at[1], reach: 1.1 }; } return { aim: at, scan: false }; }
    if (rover && rover.d < (ride && mine === rover ? near + 4 : near)) { alarm += STEP; if (alarm > react) { to(rover.yaw, rover.pitch, 2 * quick); return { aim: at, scan: Math.hypot(at[0] - rover.yaw, at[1] - rover.pitch) < 9 }; } } else alarm = 0;
    if (state.phase === 'hunt' && wait > 0) { wait -= STEP; return { aim: at, scan: false }; }
    // of what he has seen: is it that one?
    let choice = null; for (const [i, since] of seen) { const t = state.things[i]; if (t.id !== thing.id || judged.get(i) === false || state.time - since < think || state.phase !== 'hunt') continue; choice = i; break; }
    if (choice !== null) {
      const t = state.things[choice], [x, y] = middle(t), right = choice === state.wanted, off = to(x, y, 2.4 * quick); if (shown(t) < Math.max(DARK + 0.1, 0.8 * share)) return { aim: at, scan: off < 5 }; if (off > 1) return { aim: at, scan: false };
      if (!judged.has(choice)) { judged.set(choice, null); const alike = state.things.some((o) => o.of === state.wanted); if (alike) wait = 0.5 * think; const wrong = roll() < muddle * (t.ghost !== undefined ? 1.6 * wise : right ? 0.5 : 1); if (alike && (right ? wrong : !wrong)) { judged.set(choice, false); if (right) seen.delete(choice); return { aim: at, scan: false }; } if (t.ghost !== undefined) wise *= 0.5; }
      if (!right) judged.set(choice, false); at = [x + shake * (2 * roll() - 1), y + shake * (2 * roll() - 1)]; press = 12; where = roundOf(state).axis ? { x: at[0], y: at[1], reach: 1.1 } : true; return { aim: at, scan: false };
    }
    if (judged.size && ![...seen.keys()].some((i) => state.things[i].id === thing.id && judged.get(i) !== false) && state.since > 9 && roll() < STEP) judged.clear();
    if (roundOf(state).axis) { if (!goal || state.side !== goal[2]) goal = [0, rows[(done += 1) % 4], state.side]; to(state.aim[0], goal[1], quick); return { aim: at, scan: true }; }
    if (!goal || Math.hypot(goal[0] - at[0], goal[1] - at[1]) < 1) goal = state.hint && roll() < 0.85 ? [state.hint.x + state.hint.r * (1.2 * roll() - 0.6), state.hint.y + state.hint.r * (1.2 * roll() - 0.6)] : next(state);
    to(goal[0], goal[1], quick * (state.since > 6 ? 0.7 : 1)); return { aim: at, scan: true };
  };
};
export const bot = (skill = 1) => player({ quick: mix(40, 110, skill), share: mix(0.9, 0.42, skill), think: mix(2, 0.3, skill), shake: mix(1.6, 0.3, skill), remembers: mix(0.2, 1, skill), muddle: mix(0.5, 0, skill), lost: mix(0.9, 0, skill), pause: mix(0.9, 0.2, skill), react: mix(2, 0.3, skill), near: mix(4, 7, skill) })(11);
