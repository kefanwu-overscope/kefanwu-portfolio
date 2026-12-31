// Pool Sniper's table: how the balls move. No THREE, no DOM, no clock, no Math.random. The rules of the play are in pool-core.js.
//
// The table's frame, in metres, kilograms, seconds and radians: the middle of the bed is the origin, x runs along the table (the rack stands at +x),
// y across it, z up from the cloth. Right-handed. In three.js (y up) a vector (x, y, z) here is (x, z, -y) there; spins and the vector part of the
// turning (q) go the same way.
//
// How it works: between events every ball's path is known exactly (constant acceleration while it slides, rolls or flies), so `advance` looks for the
// earliest event (two balls or a ball and a cushion touching, a ball over a pocket, a landing, the end of a slide), moves everything exactly there,
// deals with it and goes on. The answer therefore hardly depends on how long a step is, and a fast ball cannot pass through anything.
//
// Two tables use it. `makePhysics(settings)` gives all the functions for one set of balls, cloth, cushions, cue and pockets; what this file exports is the
// pool table's. The snooker table's settings are in snooker-table-data.js.
//
// Where the numbers come from: [T] textbook or rule book, [P] chosen for play. The sources are listed in tools/studio-play-20270119/pool.md.

export const G = 9.81; // m/s2 [T]
const IN = 0.0254, RAD = Math.PI / 180;

// ---- the balls ----
export const BALL = Object.freeze({
  radius: 2.25 * IN / 2, // 57.15 mm across [T: rule book]
  mass: 0.170, // kg, 6 oz [T: rule book, 5.5 to 6 oz]
  bounce: 0.95, // two balls: how much of the closing speed comes back [T: 0.92 to 0.98]
  contact: 0.00025, // s; how long two balls touch when they meet at 5 m/s [T, from memory: 0.2 to 0.3 ms]; it matters in a pack, see `crush`
  soft: 0.02, // m/s; below this the bounce fades to nothing, so that a cluster comes to rest [P]
});
// The friction between two balls falls as their surfaces rub faster (Alciatore's fit to measurements, TP A.14) [T].
export const rub = (speed) => 0.00995 + 0.108 * Math.exp(-1.088 * speed);

// ---- the cloth ----
export const CLOTH = Object.freeze({
  slide: 0.2, // friction under a sliding ball [T: 0.15 to 0.4, typically 0.2]
  roll: 0.0135, // drag on a rolling ball [T: 0.005 to 0.015; P: a slower cloth of that range, so that nobody waits long]
  spin: 10, // rad/s2; how fast side spin dies away [T: 5 to 15]
  bounce: 0.5, // a ball dropped on the bed [T: 0.5 to 0.7]
  still: 0.05, // m/s; a slower landing does not bounce again [P]
});

// ---- the cushions ----
export const CUSHION = Object.freeze({
  height: 0.635 * 2.25 * IN, // the nose stands above the ball's middle and presses it down [T: rule book, 63.5 % of the ball]
  bounce: 0.90, // of the rubber alone, as a share of the work it took up [T: 0.98 fitted by Mathavan et al. 2010 for snooker; P: a pool cushion gives back less]
  rub: 0.2, // friction against the ball [T: 0.14 in the same paper, 0.2 in the open simulator pooltool; P: the larger, so that side spin shows]
  fade: 0, firm: 1, // how much less a very hard hit gets back at the most, and the speed (m/s, square to the rubber) at which half of that is lost [P: nothing on this table]
  parts: 80, // the hit is added up in about this many small pushes [P: more changes nothing that can be seen, see the tests]
});

// ---- the table: 9 ft, 100 x 50 in between the cushions' noses [T: rule book] ----
const HX = 50 * IN, HY = 25 * IN;
export const TABLE = Object.freeze({
  halfLength: HX, halfWidth: HY, nose: CUSHION.height,
  headString: -HX / 2, footSpot: HX / 2, headSpot: -HX / 2, // where the balls are placed [T]
  corner: Object.freeze({ mouth: 5.0 * IN, cut: 142 * RAD, shelf: 1.25 * IN, hole: 2.4 * IN }), // cut angle and shelf [T]; the mouth is an older table's 5 in rather than a match table's 4.5 in [P: kinder]
  side: Object.freeze({ mouth: 5.5 * IN, cut: 104 * RAD, shelf: 0.2 * IN, hole: 2.5 * IN }), // the same [T], mouth 5.5 in instead of 5 [P: kinder]
  depth: 0.15, // m; a ball this far down a pocket is out of sight [P]
  over: 0.03, // m; a hopping ball less than this above the bed still falls in when it is over the hole [P]
});

// Pockets, cushion lines and their corners, all from the numbers above. A cushion line runs from a to b; n points to the side the ball is on. Every edge
// says how high its nose stands and how much it gives back; a corner's tip may be round: `round` is its radius about (x, y).
export const line = (kind, a, b, toward, { height, bounce } = CUSHION) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], length = Math.hypot(dx, dy); let nx = -dy / length, ny = dx / length;
  if ((toward[0] - a[0]) * nx + (toward[1] - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return Object.freeze({ kind, ax: a[0], ay: a[1], bx: b[0], by: b[1], tx: dx / length, ty: dy / length, nx, ny, length, height, bounce });
};
export const { POCKETS, CUSHIONS, TIPS } = (() => {
  const pockets = [], cushions = [], tips = [], c = TABLE.corner, s = TABLE.side, set = c.mouth / Math.SQRT2, back = Math.PI - c.cut, backSide = Math.PI - s.cut, half = s.mouth / 2;
  const jaw = (from, dir, middle) => { tips.push(Object.freeze({ x: from[0], y: from[1], round: 0, height: CUSHION.height, bounce: CUSHION.bounce })); cushions.push(line('jaw', from, [from[0] + dir[0] * 0.075, from[1] + dir[1] * 0.075], middle)); };
  for (const [sx, sy] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { // corners
    const deep = (c.shelf + c.hole) / Math.SQRT2, x = sx * (HX - set / 2 + deep), y = sy * (HY - set / 2 + deep);
    pockets.push(Object.freeze({ kind: 'corner', x, y, hole: c.hole, ox: sx / Math.SQRT2, oy: sy / Math.SQRT2, mouth: Object.freeze([sx * (HX - set / 2), sy * (HY - set / 2)]) }));
    jaw([sx * (HX - set), sy * HY], [sx * Math.cos(back), sy * Math.sin(back)], [x, y]); jaw([sx * HX, sy * (HY - set)], [sx * Math.sin(back), sy * Math.cos(back)], [x, y]);
  }
  for (const sy of [-1, 1]) { // the two in the middle of the long sides
    const y = sy * (HY + s.shelf + s.hole); pockets.push(Object.freeze({ kind: 'side', x: 0, y, hole: s.hole, ox: 0, oy: sy, mouth: Object.freeze([0, sy * HY]) }));
    for (const sx of [-1, 1]) { jaw([sx * half, sy * HY], [-sx * Math.cos(backSide), sy * Math.sin(backSide)], [0, y]); cushions.push(line('nose', [sx * half, sy * HY], [sx * (HX - set), sy * HY], [0, 0])); }
  }
  for (const sx of [-1, 1]) cushions.push(line('nose', [sx * HX, -(HY - set)], [sx * HX, HY - set], [0, 0]));
  return { POCKETS: Object.freeze(pockets), CUSHIONS: Object.freeze(cushions), TIPS: Object.freeze(tips) };
})();

// ---- the cue ----
export const CUE = Object.freeze({
  fastest: 8.5, // m/s; the cue ball at full power, hit in the middle: a good club break, about 19 mph [P: nothing about the real launcher]
  slowest: 0.25, // m/s; and at the least power [P]
  mass: 0.54, // kg, a common 19 oz cue [T, from memory; the launcher's own cue is not published and no number of it is used]
  miscue: 0.5, // in ball radii: further out the tip slips off [T: about half the radius]
  widest: 0.62, // and the visitor's dot goes no further out than this [P]
  end: 30, // the ball's mass over the mass at the tip's end, which decides the squirt: 1.9 degrees at half a radius [T, from memory: common cues give 1.5 to 2.5]
});
// The visitor's power (0 to 1) sets how far the cue is pulled back, finer at the gentle end where most shots are played [P]; the speed then goes straight with
// the pull, like an ideal spring's (the site: "the release position sets the shot").
export const pullOf = (power) => Math.min(1, Math.max(0, power)) ** 1.8;

const TOUCH = 1e-9, APPROACH = 1e-4; // m and m/s; what counts as touching, and as closing. Slower than that a packed cluster is left in peace (it would knock thousands of times without moving)

// ---- a ball ----
// mode: what it is doing. pocket: which one it fell into, else -1. q: how it is turned (for its stripes and numbers).
export const REST = 0, SPIN = 1, ROLL = 2, SLIDE = 3, AIR = 4, DROP = 5, DOWN = 6, OFF = 7;
export const copy = (balls) => balls.map((b) => ({ ...b, q: b.q.slice() }));
export const inPlay = (b) => b.mode < DROP;
export const moving = (b) => b.mode >= ROLL && b.mode <= DROP;
export const still = (balls) => balls.every((b) => !moving(b));
const PACK = Object.freeze({ step: 4e-6, most: 3000, reach: 0.008 }); // s and steps of the sum; m, who belongs to the pack (see `crush`) [P]

// ---- everything that depends on the table ----
// settings: { BALL, CLOTH, CUSHION, TABLE, CUE, POCKETS, CUSHIONS, TIPS }, as above
export function makePhysics(settings) {
  const { BALL, CLOTH, CUSHION, TABLE, CUE, POCKETS, CUSHIONS, TIPS } = settings;
  const R = BALL.radius, M = BALL.mass, I = 0.4 * M * R * R, D = 2 * R; // a solid sphere
  const { halfLength: HX, halfWidth: HY } = TABLE;
  const speedOf = (power) => CUE.slowest + (CUE.fastest - CUE.slowest) * pullOf(power);
  const ball = (id, x, y) => ({ id, mode: REST, pocket: -1, x, y, z: R, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: [0, 0, 0, 1] });
  const energy = (b) => 0.5 * M * (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) + 0.5 * I * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2) + M * G * (b.z - R);

  // ---- single hits ----
  // The cue: level, along `angle`; `side` (to the right, seen from behind) and `up` say where the tip meets the ball, in ball radii.
  // The ball leaves along the cue with v = (1 + e) V / (1 + m/M + 5/2 r2) and the spin that push gives at that place; the tip's end is carried sideways by the
  // turning ball and pushes back, which turns the ball a little to the other side (squirt), and a low hit
  // lifts it the same way (the sideways part is textbook; that the same goes up and down, and so gives the small hop, is our own step [P]). It also takes a few
  // percent of the spin.
  function strike(b, angle, side, up, power) {
    const cos = Math.cos(angle), sin = Math.sin(angle), out = Math.hypot(side, up), slipped = out > CUE.miscue + 1e-9, r = Math.min(out, 0.98), deep = Math.sqrt(1 - r * r);
    const share = (1 + M / CUE.mass) / (1 + M / CUE.mass + 2.5 * r * r), squirt = 2.5 * deep / (1 + CUE.end + 2.5 * deep * deep);
    let along = speedOf(power) * share, across = -side * squirt * along, rise = -up * squirt * along, grip = 1;
    if (slipped) { grip = 0.35; along *= 0.35; across = -side * 0.55 * along; rise = 0; } // a miscue: weak, off to the other side, hardly any spin [P]
    // The push at the place where the tip is: r x P over I, with the place (-deep, -side to the left, up) in the frame (along, left, up).
    const p = [along, -across, rise], at = [-deep, -side, up], k = 2.5 / R * grip;
    const w = [(at[1] * p[2] - at[2] * p[1]) * k, (at[2] * p[0] - at[0] * p[2]) * k, (at[0] * p[1] - at[1] * p[0]) * k];
    b.vx = p[0] * cos - p[1] * sin; b.vy = p[0] * sin + p[1] * cos; b.vz = p[2];
    b.wx = w[0] * cos - w[1] * sin; b.wy = w[0] * sin + w[1] * cos; b.wz = w[2];
    b.mode = SLIDE; return { slipped, speed: Math.hypot(b.vx, b.vy) };
  }

  // Two balls touching. n runs from a to b. The push along n gives back `bounce` of the closing speed; the rubbing push is what friction allows, and never
  // more than what makes the two surfaces stop rubbing (a seventh of the ball's mass times the rubbing speed).
  function collide(a, b) {
    let nx = b.x - a.x, ny = b.y - a.y, nz = b.z - a.z; const far = Math.hypot(nx, ny, nz) || 1; nx /= far; ny /= far; nz /= far;
    const rx = a.vx - b.vx, ry = a.vy - b.vy, rz = a.vz - b.vz, close = rx * nx + ry * ny + rz * nz; if (close <= 0) return 0;
    const push = 0.5 * M * close * (1 + BALL.bounce * Math.min(1, close / BALL.soft));
    const wx = a.wx + b.wx, wy = a.wy + b.wy, wz = a.wz + b.wz; // the surfaces at the touching point move by R (wa + wb) x n
    let sx = rx - close * nx + R * (wy * nz - wz * ny), sy = ry - close * ny + R * (wz * nx - wx * nz), sz = rz - close * nz + R * (wx * ny - wy * nx);
    const slip = Math.hypot(sx, sy, sz); let turn = 0; if (slip > 1e-12) { sx /= slip; sy /= slip; sz /= slip; turn = Math.min(rub(slip) * push, slip * M / 7); } else sx = sy = sz = 0;
    const px = push * nx + turn * sx, py = push * ny + turn * sy, pz = push * nz + turn * sz;
    a.vx -= px / M; a.vy -= py / M; a.vz -= pz / M; b.vx += px / M; b.vy += py / M; b.vz += pz / M;
    const k = -R * turn / I, tx = (ny * sz - nz * sy) * k, ty = (nz * sx - nx * sz) * k, tz = (nx * sy - ny * sx) * k; // both turn the same way
    a.wx += tx; a.wy += ty; a.wz += tz; b.wx += tx; b.wy += ty; b.wz += tz;
    return close;
  }

  // Balls lying together, hit so fast that the next one is reached while the last still touches: the push then goes through several at once, and taking the hits one
  // after another would send two balls off and leave the pack lying (seen in a trial: 4 balls of 15 moved, against 12 or 13 this way). So the pack is treated as
  // what it is, balls that give a little: a spring between each two (Hertz: the force goes with the 3/2 power of how far they are pressed together), damped so
  // that a single hit gives back `bounce` as before, and the same rubbing. It lasts a millisecond or two, which the rest of the table does not wait for.
  const STIFF = M / 2 * 1.25 * (2.94 / BALL.contact) ** 2.5 / Math.sqrt(5), DAMP = 2 * Math.sqrt(5 / 6) * -Math.log(BALL.bounce) / Math.hypot(Math.log(BALL.bounce), Math.PI); // from the contact time and the bounce [T: Hertz; Tsuji, Tanaka and Ishida 1992]
  const packed = (balls, a, b, close) => { const most = D + close * BALL.contact; for (const c of balls) if (c !== a && c !== b && c.mode < DROP && (Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) < most || Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) < most)) return true; return false; };
  function crush(balls, first, second, log, at) {
    const pack = [first, second]; for (let i = 0; i < pack.length; i++) for (const c of balls) if (c.mode < DROP && !pack.includes(c) && Math.hypot(c.x - pack[i].x, c.y - pack[i].y, c.z - pack[i].z) < D + PACK.reach) pack.push(c);
    const pairs = []; for (let i = 0; i < pack.length; i++) for (let j = i + 1; j < pack.length; j++) { const a = pack[i], b = pack[j], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (d < D + 0.03) pairs.push({ a, b, free: Math.min(D, d), met: false }); }
    const h = PACK.step;
    for (let k = 0, busy = true; busy && k < PACK.most; k++) {
      busy = false;
      for (const p of pairs) {
        const { a, b } = p; let nx = b.x - a.x, ny = b.y - a.y, nz = b.z - a.z; const d2 = nx * nx + ny * ny + nz * nz; if (d2 >= p.free * p.free && !(k === 0 && a === first && b === second)) continue;
        const d = Math.sqrt(d2), deep = Math.max(0, p.free - d), rx = a.vx - b.vx, ry = a.vy - b.vy, rz = a.vz - b.vz; nx /= d; ny /= d; nz /= d; const close = rx * nx + ry * ny + rz * nz; busy = true;
        if (!p.met) { p.met = true; if (log) log.push({ type: 'ball', a: a.id, b: b.id, speed: Math.max(0, close), at, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
        const push = Math.max(0, STIFF * deep * Math.sqrt(deep) + DAMP * Math.sqrt(M / 2 * 1.5 * STIFF * Math.sqrt(deep)) * close) * h; if (push === 0) continue;
        const wx = a.wx + b.wx, wy = a.wy + b.wy, wz = a.wz + b.wz; let sx = rx - close * nx + R * (wy * nz - wz * ny), sy = ry - close * ny + R * (wz * nx - wx * nz), sz = rz - close * nz + R * (wx * ny - wy * nx); const slip = Math.hypot(sx, sy, sz);
        let turn = 0; if (slip > 1e-9) { sx /= slip; sy /= slip; sz /= slip; turn = Math.min(rub(slip) * push, slip * M / 7); }
        const px = (push * nx + turn * sx) / M, py = (push * ny + turn * sy) / M, pz = (push * nz + turn * sz) / M, t = -R * turn / I, tx = (ny * sz - nz * sy) * t, ty = (nz * sx - nx * sz) * t, tz = (nx * sy - ny * sx) * t;
        a.vx -= px; a.vy -= py; a.vz -= pz; b.vx += px; b.vy += py; b.vz += pz; a.wx += tx; a.wy += ty; a.wz += tz; b.wx += tx; b.wy += ty; b.wz += tz;
      }
      for (const b of pack) { b.x += b.vx * h; b.y += b.vy * h; }
    }
    for (const b of pack) if (b.mode < SLIDE && (b.vx || b.vy || b.vz || b.wx || b.wy)) b.mode = SLIDE;
  }

  // A ball coming down on the bed: it bounces a little, and the cloth rubs with the weight of that hit.
  function land(b) {
    const down = -b.vz, lift = down > CLOTH.still ? CLOTH.bounce : 0, ux = b.vx - R * b.wy, uy = b.vy + R * b.wx, slip = Math.hypot(ux, uy);
    b.vz = lift * down; if (slip < 1e-12) return;
    const push = Math.min(CLOTH.slide * M * down * (1 + lift), slip * M * 2 / 7); scrub(b, push * ux / slip, push * uy / slip);
  }
  const scrub = (b, px, py) => { b.vx -= px / M; b.vy -= py / M; b.wx -= R * py / I; b.wy += R * px / I; }; // a push (-px, -py) at the ball's lowest point

  // A ball against a cushion (after Mathavan, Jackson and Parkin 2010): the nose stands above the ball's middle and presses it on the bed, and both the cushion
  // and the cloth rub while the hit lasts. It is added up in small pushes until the rubber has given back `bounce` squared of the work it took up.
  function rebound(b, nx, ny, nz, parts = CUSHION.parts, bounce = CUSHION.bounce) {
    const close = -(b.vx * nx + b.vy * ny + b.vz * nz); if (close <= 0) return 0;
    const bed = b.z <= R + 1e-7, part = M * close / parts, share = (bounce - CUSHION.fade * close ** 3 / (close ** 3 + CUSHION.firm ** 3)) * Math.min(1, close / BALL.soft); let took = 0, owed = -1;
    if (bed && b.vz < 0) b.vz = 0;
    for (let i = 0; i < 40 * parts; i++) {
      const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (owed < 0 && vn >= 0) { owed = share * share * took; if (owed <= 0) break; }
      let p = part, last = false; if (owed >= 0 && owed <= p * vn) { p = owed / vn; last = true; }
      let sx = b.vx - vn * nx - R * (b.wy * nz - b.wz * ny), sy = b.vy - vn * ny - R * (b.wz * nx - b.wx * nz), sz = b.vz - vn * nz - R * (b.wx * ny - b.wy * nx); const slip = Math.hypot(sx, sy, sz);
      let t = 0; if (slip > 1e-12) { t = Math.min(CUSHION.rub * p, slip * M * 2 / 7); sx /= slip; sy /= slip; sz /= slip; }
      const qx = p * nx - t * sx, qy = p * ny - t * sy, qz = p * nz - t * sz, k = R * t / I;
      let hx = 0, hy = 0, hz = 0;
      if (bed) { const press = -(qz + M * b.vz); if (press > 0) { hz = press; const ux = b.vx - R * b.wy, uy = b.vy + R * b.wx, u = Math.hypot(ux, uy); if (u > 1e-12) { const s = Math.min(CLOTH.slide * press, u * M * 2 / 7); hx = s * ux / u; hy = s * uy / u; } } }
      b.wx += (ny * sz - nz * sy) * k; b.wy += (nz * sx - nx * sz) * k; b.wz += (nx * sy - ny * sx) * k;
      b.vx += qx / M; b.vy += qy / M; b.vz += (qz + hz) / M; if (hx || hy) scrub(b, hx, hy);
      const after = b.vx * nx + b.vy * ny + b.vz * nz, work = p * (vn + after) / 2; if (owed < 0) took -= work; else { owed -= work; if (last || owed <= 0) break; }
    }
    if (bed && b.vz < 1e-9) b.vz = 0;
    return close;
  }

  // ---- what a ball is doing now, how it speeds up and for how long that holds ----
  const MAX = 32, AX = new Float64Array(MAX), AY = new Float64Array(MAX), AZ = new Float64Array(MAX), HOLD = new Float64Array(MAX), REACH = new Float64Array(MAX); // (scratch, filled anew in every pass)
  function settle(b, i) {
    AX[i] = AY[i] = AZ[i] = 0; HOLD[i] = Infinity; if (b.mode >= DROP) return;
    if (b.z > R + TOUCH || b.vz > 0) { b.mode = AIR; AZ[i] = -G; return; }
    b.z = R; if (b.vz < 0) { land(b); if (b.vz > 0) { b.mode = AIR; AZ[i] = -G; return; } }
    let ux = b.vx - R * b.wy, uy = b.vy + R * b.wx; const slip = Math.hypot(ux, uy);
    if (slip > 1e-5) { b.mode = SLIDE; const a = CLOTH.slide * G; AX[i] = -a * ux / slip; AY[i] = -a * uy / slip; HOLD[i] = 2 * slip / (7 * a); return; }
    if (slip > 0) scrub(b, ux * M * 2 / 7, uy * M * 2 / 7); // (the last trace of the slide, taken off by the same friction)
    const v = Math.hypot(b.vx, b.vy); if (v > 1e-5) { b.mode = ROLL; const a = CLOTH.roll * G; AX[i] = -a * b.vx / v; AY[i] = -a * b.vy / v; HOLD[i] = v / a; return; }
    b.vx = b.vy = b.wx = b.wy = 0; b.mode = b.wz === 0 ? REST : SPIN;
  }
  // Move one ball on by t, no longer than its present way of moving lasts.
  function carry(b, i, t, turned) {
    if (b.mode === REST || b.mode >= DROP) return;
    const ox = b.wx, oy = b.wy, oz = b.wz;
    if (b.mode !== SPIN) {
      b.x += b.vx * t + AX[i] * t * t / 2; b.y += b.vy * t + AY[i] * t * t / 2; b.vx += AX[i] * t; b.vy += AY[i] * t;
      if (b.mode === AIR) { b.z += b.vz * t - G * t * t / 2; b.vz -= G * t; }
      else if (b.mode === SLIDE) { b.wx += 2.5 * AY[i] * t / R; b.wy -= 2.5 * AX[i] * t / R; }
      else { b.wx = -b.vy / R; b.wy = b.vx / R; }
    }
    if (b.mode !== AIR && b.wz !== 0) { const less = CLOTH.spin * t; b.wz = Math.abs(b.wz) <= less ? 0 : b.wz - Math.sign(b.wz) * less; }
    if (turned) roll(b.q, (ox + b.wx) / 2, (oy + b.wy) / 2, (oz + b.wz) / 2, t);
  }
  function roll(q, wx, wy, wz, t) { // turn q by the spin during t
    const w = Math.hypot(wx, wy, wz); if (w * t < 1e-12) return; const s = Math.sin(w * t / 2) / w, c = Math.cos(w * t / 2), [x, y, z, k] = q, a = wx * s, b = wy * s, d = wz * s;
    const nx = c * x + a * k + b * z - d * y, ny = c * y + b * k + d * x - a * z, nz = c * z + d * k + a * y - b * x, nw = c * k - a * x - b * y - d * z, l = Math.hypot(nx, ny, nz, nw); q[0] = nx / l; q[1] = ny / l; q[2] = nz / l; q[3] = nw / l;
  }

  // ---- when things touch ----
  // All of them are a gap that closes: go to where it would close at the present speed, look again, and so on. For a gap that closes ever more slowly (a
  // straight or a slowed path) this comes up to the first touch from below and never jumps over it. Infinity: they do not touch within `most`.
  function meet(a, i, b, j, most) {
    const ax = AX[j] - AX[i], ay = AY[j] - AY[i], az = AZ[j] - AZ[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, vx = b.vx - a.vx, vy = b.vy - a.vy, vz = b.vz - a.vz; let t = 0;
    for (let k = 0; k < 60; k++) {
      const px = x + (vx + ax * t / 2) * t, py = y + (vy + ay * t / 2) * t, pz = z + (vz + az * t / 2) * t, d = Math.hypot(px, py, pz), close = -(px * (vx + ax * t) + py * (vy + ay * t) + pz * (vz + az * t)) / d;
      if (close <= APPROACH) return Infinity; const gap = d - D; if (gap <= TOUCH) return t; t += gap / close; if (t > most) return Infinity;
    }
    return t;
  }
  // The same for a ball and an upright or level edge: s is the distance on the plan (from a cushion line, or from a corner's tip), the nose stands at its height.
  function meetEdge(b, i, edge, isLine, most) {
    let t = 0;
    for (let k = 0; k < 60; k++) {
      const vx = b.vx + AX[i] * t, vy = b.vy + AY[i] * t, vz = b.vz + AZ[i] * t, x = b.x + (b.vx + AX[i] * t / 2) * t, y = b.y + (b.vy + AY[i] * t / 2) * t, z = b.z + (b.vz + AZ[i] * t / 2) * t, c = edge.height - z;
      let s, vs; if (isLine) { s = (x - edge.ax) * edge.nx + (y - edge.ay) * edge.ny; vs = vx * edge.nx + vy * edge.ny; if (s <= 0) return Infinity; } else { const dx = x - edge.x, dy = y - edge.y; s = Math.hypot(dx, dy) || 1e-12; vs = (dx * vx + dy * vy) / s; s -= edge.round; }
      const d = Math.hypot(s, c), close = -(s * vs - c * vz) / d; if (close <= APPROACH) return Infinity;
      const gap = d - R; if (gap <= TOUCH) { if (isLine) { const u = (x - edge.ax) * edge.tx + (y - edge.ay) * edge.ty; if (u < 0 || u > edge.length) return Infinity; } return t; }
      t += gap / close; if (t > most) return Infinity;
    }
    return t;
  }
  function meetHole(b, i, hole, most) {
    let t = 0;
    for (let k = 0; k < 60; k++) {
      const x = b.x - hole.x + (b.vx + AX[i] * t / 2) * t, y = b.y - hole.y + (b.vy + AY[i] * t / 2) * t, d = Math.hypot(x, y), gap = d - hole.hole; if (gap <= TOUCH) return t;
      const close = -(x * (b.vx + AX[i] * t) + y * (b.vy + AY[i] * t)) / d; if (close <= APPROACH) return Infinity; t += gap / close; if (t > most) return Infinity;
    }
    return t;
  }
  const holeAt = (x, y) => { for (let k = 0; k < POCKETS.length; k++) if (Math.hypot(x - POCKETS[k].x, y - POCKETS[k].y) < POCKETS[k].hole + 1e-8) return k; return -1; };

  // A ball in a pocket's hole: it falls, and the pocket's back and rim keep it in. Rough, and only to be looked at: nothing comes back out.
  function fall(b, dt, log, turned) {
    const hole = POCKETS[b.pocket], n = Math.max(1, Math.ceil(dt * 960)), h = dt / n;
    for (let k = 0; k < n; k++) {
      b.vz -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (turned) roll(b.q, b.wx, b.wy, b.wz, h);
      const dx = b.x - hole.x, dy = b.y - hole.y, d = Math.hypot(dx, dy) || 1e-9, behind = dx * hole.ox + dy * hole.oy > 0, z = Math.max(0, Math.min(R, b.z)), most = behind ? Math.max(hole.hole - R, 0) : hole.hole - Math.sqrt(R * R - z * z);
      if (d > most) { const nx = dx / d, ny = dy / d, out = b.vx * nx + b.vy * ny; b.x = hole.x + nx * most; b.y = hole.y + ny * most; if (out > 0) { b.vx = (b.vx - 1.25 * out * nx) * 0.8; b.vy = (b.vy - 1.25 * out * ny) * 0.8; } }
      if (b.z < -TABLE.depth) { b.mode = DOWN; b.z = -TABLE.depth; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; if (log) log.push({ type: 'down', ball: b.id, pocket: b.pocket }); return; }
    }
  }
  const drop = (b, k, log) => { b.mode = DROP; b.pocket = k; if (b.vz > 0) b.vz = 0; if (log) log.push({ type: 'pot', ball: b.id, pocket: k, speed: Math.hypot(b.vx, b.vy) }); };
  const leave = (b, log) => { b.mode = OFF; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; if (log) log.push({ type: 'off', ball: b.id }); };

  // ---- the table goes on by dt ----
  // log, if given, takes what happened: ball (a, b, speed, and where they touch: x, y), cushion (ball, speed), pot, down, off; each with the time within dt. Returns how many events there were.
  const NEAR_X = HX - R - 0.001, NEAR_Y = HY - R - 0.001;
  function advance(balls, dt, log = null, turned = true) {
    const n = balls.length; let left = dt, events = 0;
    for (let pass = 0; left > 1e-13 && pass < 20000; pass++) {
      let t = left, what = 0, one = -1, two = -1, edge = null, isLine = false, hot = false;
      for (let i = 0; i < n; i++) { const b = balls[i]; settle(b, i); if (b.mode === DROP) hot = true; if (b.mode < ROLL || b.mode > AIR) { REACH[i] = 0; continue; } hot = true; if (HOLD[i] < t) { t = HOLD[i]; what = 0; } }
      if (!hot) { for (let i = 0; i < n; i++) if (balls[i].mode === SPIN) carry(balls[i], i, left, turned); return events; }
      for (let i = 0; i < n; i++) { const b = balls[i]; if (b.mode >= ROLL && b.mode <= AIR) REACH[i] = (Math.hypot(b.vx, b.vy, b.vz) + Math.hypot(AX[i], AY[i], AZ[i]) * t) * t; }
      for (let i = 0; i < n; i++) {
        const a = balls[i]; if (a.mode >= DROP) continue; const go = REACH[i];
        for (let j = i + 1; j < n; j++) {
          const b = balls[j], span = go + REACH[j]; if (span === 0 || b.mode >= DROP) continue; const x = b.x - a.x, y = b.y - a.y, near = D + span + 1e-6; if (x > near || x < -near || y > near || y < -near) continue;
          const s = meet(a, i, b, j, t); if (s < t || (s === t && what === 0)) { t = s; what = 1; one = i; two = j; }
        }
        if (go === 0) continue;
        if (Math.abs(a.x) + go > NEAR_X || Math.abs(a.y) + go > NEAR_Y) {
          for (let k = 0; k < CUSHIONS.length; k++) { const c = CUSHIONS[k], s0 = (a.x - c.ax) * c.nx + (a.y - c.ay) * c.ny; if (s0 <= 0 || s0 > R + go + 1e-6) continue; const s = meetEdge(a, i, c, true, t); if (s < t) { t = s; what = 2; one = i; edge = c; isLine = true; } }
          for (let k = 0; k < TIPS.length; k++) { const c = TIPS[k]; const reach = R + c.round + go; if (Math.abs(a.x - c.x) > reach || Math.abs(a.y - c.y) > reach) continue; const s = meetEdge(a, i, c, false, t); if (s < t) { t = s; what = 2; one = i; edge = c; isLine = false; } }
          for (let k = 0; k < POCKETS.length; k++) { const c = POCKETS[k], off = Math.hypot(a.x - c.x, a.y - c.y); if (off > c.hole + go + 1e-6 || (off < c.hole + 1e-6 && a.z >= R + TABLE.over)) continue; /* (over the hole and too high to fall in yet: its landing says more) */ const s = meetHole(a, i, c, t); if (s < t) { t = s; what = 3; one = i; two = k; } }
        }
        if (a.mode === AIR) { const s = (a.vz + Math.sqrt(a.vz * a.vz + 2 * G * Math.max(0, a.z - R))) / G; if (s < t) { t = s; what = 4; one = i; } }
      }
      for (let i = 0; i < n; i++) carry(balls[i], i, t, turned);
      left -= t; const at = dt - left;
      if (what === 1) {
        const a = balls[one], b = balls[two], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), over = (D - d) / 2; if (over > 0) { const x = (b.x - a.x) / d * over, y = (b.y - a.y) / d * over; a.x -= x; a.y -= y; b.x += x; b.y += y; } // (no more than rounding)
        const close = ((a.vx - b.vx) * (b.x - a.x) + (a.vy - b.vy) * (b.y - a.y) + (a.vz - b.vz) * (b.z - a.z)) / D; events++;
        if (close > BALL.soft && packed(balls, a, b, close)) crush(balls, a, b, log, at); else { if (log) log.push({ type: 'ball', a: a.id, b: b.id, speed: close, at, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); collide(a, b); }
      } else if (what === 2) {
        const b = balls[one]; let nx, ny; if (isLine) { nx = edge.nx; ny = edge.ny; } else { const s = Math.hypot(b.x - edge.x, b.y - edge.y) || 1e-12; nx = (b.x - edge.x) / s; ny = (b.y - edge.y) / s; }
        const c = Math.max(-0.999, Math.min(0.999, (edge.height - b.z) / R)), level = Math.sqrt(1 - c * c), s = isLine ? (b.x - edge.ax) * nx + (b.y - edge.ay) * ny : Math.hypot(b.x - edge.x, b.y - edge.y) - edge.round, over = R * level - s; if (over > 0) { b.x += nx * over; b.y += ny * over; }
        const speed = rebound(b, nx * level, ny * level, -c, CUSHION.parts, edge.bounce); events++; if (log) log.push({ type: 'cushion', ball: b.id, speed, at });
      } else if (what === 3) { const b = balls[one]; if (b.z < R + TABLE.over) { events++; drop(b, two, log); } }
      else if (what === 4) { const b = balls[one], k = holeAt(b.x, b.y); b.z = R; events++; if (k >= 0) drop(b, k, log); }
      for (let i = 0; i < n; i++) {
        const b = balls[i]; if (b.mode !== AIR) continue; const k = b.z < R + TABLE.over ? holeAt(b.x, b.y) : -1; if (k >= 0) { drop(b, k, log); continue; }
        if (b.z > CUSHION.height && (Math.abs(b.x) > HX + 0.02 || Math.abs(b.y) > HY + 0.02) && holeAt(b.x, b.y) < 0) leave(b, log); // over the cushion
      }
    }
    for (let i = 0; i < n; i++) { const b = balls[i]; if (b.mode === DROP) fall(b, dt, log, turned); else if (b.mode < DROP && (Math.abs(b.x) > HX + 0.15 || Math.abs(b.y) > HY + 0.15)) leave(b, log); settle(b, i); }
    return events;
  }

  // Play a shot out on a copy: strike the cue ball and go on until everything lies still. Used by the bot and the tests.
  function playOut(balls, shot, { most = 30, slice = 1 / 60, watch = null } = {}) {
    const own = copy(balls), log = []; strike(own.find((b) => b.id === 0), shot.aim, shot.tip[0], shot.tip[1], shot.power); let t = 0;
    while (t < most) { advance(own, slice, log, false); t += slice; if ((watch && watch(own, log, t)) || still(own)) break; }
    return { balls: own, log, time: t };
  }

  return { ...settings, speedOf, ball, energy, strike, collide, rebound, advance, holeAt, playOut };
}

// ---- the pool table ----
export const POOL = makePhysics({ BALL, CLOTH, CUSHION, TABLE, CUE, POCKETS, CUSHIONS, TIPS });
export const { speedOf, ball, energy, strike, collide, rebound, advance, holeAt, playOut } = POOL;
