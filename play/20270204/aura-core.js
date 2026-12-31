// HEAVY DUTY (aura): the rules. A low robot with two steered and driven front wheel modules and two plain rear wheels carries six loads through a works against the clock, each heavier than the one before.
// Rules only: no THREE, no DOM, no clock, no Math.random. The picture is aura.js; the works is aura-course.js; what is chosen and why: tools/studio-play-20270119/aura.md
// Every speed, weight, time and limit is made for play. None of them is a result of the project.
import { BOXES, CONES, GATES, HALLS, ROUND, START, STATIONS, TRUCK, TRUCKS, fieldTo, gateAt, ground, roofed, roomAt, roundOf, slope, truckAt, wayTo, wetAt } from './aura-course.js';
import { feelOf, keyed } from './race-hand.js';

export const STEP = 1 / 120;
// ---------------------------------------------------------------- what is carried
// m: weight against the robot's own; k2: how it is spread (m^2); tips: the push sideways (m/s^2) it bears for good; slow: how it sways (rad/s), low for tall things; slides: it does not tip, it creeps over the deck and stays where it is;
// shape: circles [along the robot, across, radius] that run into things; gift: seconds for the clock when it is there; points; low: where its underside is
export const LOADS = Object.freeze([
  { key: 'crate', name: 'Crate', hint: 'Mind the corners', from: 'a', to: 'b', m: 0.35, k2: 0.12, tips: 15, slow: 4.8, shape: [[0, 0, 0.52]], gift: 17, points: 200, tall: 0.8 },
  { key: 'motor', name: 'Motor', hint: 'Tall. It tips', from: 'c', to: 'd', m: 0.8, k2: 0.1, tips: 9.0, slow: 3.7, shape: [[0, 0, 0.5]], gift: 20, points: 300, tall: 1.25 },
  { key: 'tubes', name: 'Steel tubes', hint: 'Long. They slide', from: 'e', to: 'f', m: 1.1, k2: 0.75, tips: 7, slow: 3, slides: true, shape: [[1.4, 0, 0.26], [0.7, 0, 0.3], [0, 0, 0.42], [-0.7, 0, 0.3], [-1.4, 0, 0.26]], gift: 21, points: 400, tall: 0.45 },
  { key: 'tower', name: 'Tower', hint: 'Easy does it', from: 'g', to: 'h', m: 0.75, k2: 0.12, tips: 6.2, slow: 3.0, shape: [[0, 0, 0.5]], gift: 14, points: 500, tall: 1.75 },
  { key: 'chassis', name: 'Chassis', hint: 'It swings wide', from: 'i', to: 'j', m: 1.5, k2: 0.6, tips: 6.4, slow: 3.2, shape: [[1.05, 0, 0.42], [0.35, 0, 0.5], [-0.4, 0, 0.5], [-1.1, 0, 0.42]], gift: 15, points: 700, tall: 0.9 },
  { key: 'car', name: 'Race car', hint: 'Brake early', from: 'a', to: 'pit', m: 2.6, k2: 0.85, tips: 5.6, slow: 2.7, shape: [[1.05, 0, 0.6], [0.35, 0, 0.72], [-0.45, 0, 0.74], [-1.2, 0, 0.7]], gift: 0, points: 1000, tall: 1.1 },
].map(Object.freeze));
export const CLOCK = 30, LOST = 3, DOWN = 1.7;                                         // s: on the clock at the start; what a lost load costs on top; how long it lies there
export const PAD = 1.0, TAKE = 1.15, GIVE = 0.95, CATCH = 12, SOFT = 5.2;               // m: how near to the middle of a pad; s: a load comes down on the deck, and off; m/s^2: how hard a pad holds an empty robot, and one with a load (too fast, and the load goes over)
export const FUSE = 3.2, MOST_TIMES = 8;                                               // s: how long a chain of tricks waits for the next one
export const POINTS = Object.freeze({ near: 50, slide: 40, caught: 120, air: 60, door: 80, spot: 100, clean: 150, second: 20 }), DARING = Object.freeze({ near: 1, slide: 1, caught: 1, air: 1, door: 1 }); // DARING: s on the clock for each of these, so that a brave run buys itself time
// ---------------------------------------------------------------- the robot
export const A = 0.257, B = 0.235, LONG = A + B, HALF = 0.2465;                         // m: from its middle (the middle of the board) to the front axle and to the rear one; half the way between two wheels
const BODY = [[0.13, 0.17, 0.25], [0.13, -0.17, 0.25], [-0.13, 0.17, 0.25], [-0.13, -0.17, 0.25]], K2 = 0.10, G = 9.8;
const PUSH = 7.4, STOPS = 9.6, TOP = 7.2, BACK = 2.4, GRIP = 1.15, SLIP = 0.78, WET = 0.42, ROLL = 0.55; // times the robot's weight: what the two motors push and hold; m/s; grip of a wheel that rolls, that slides, on a wet floor; how it rolls out
const TURN = 6.4, SWING = 9.5, KICK = 0.5, WIDE = 10, SPIN = 3.4, SQUARE = 88 * Math.PI / 180, UNDER = 56 * Math.PI / 180, FREE = 2.8;       // m/s^2 sideways that a held key asks for; the same on the brakes; s that a tap on the brake with GO held lets the tail go, and how much further the nose may turn then; rad/s on the spot; how far the front wheels turn: standing or braking, and while they pull; rad/s at which it swings its nose off a thing it stands against

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), toward = (from, to, most) => from + clamp(to - from, -most, most);
const noise = (seed, k) => { let h = Math.imul((seed | 0) + 77, 374761393) ^ Math.imul(k + 5, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const topOf = (m) => TOP * (1 - 0.115 * m);
export const legOf = (state) => LOADS[Math.min(state.leg, LOADS.length - 1)];
export const goalOf = (state) => (state.done ? null : state.phase === 'fetch' || state.phase === 'take' ? legOf(state).from : legOf(state).to);
const loaded = (state) => state.phase === 'haul' || state.phase === 'give';

export function create({ seed = 1, options = {} } = {}) {
  const [x, z, h] = START; for (const { from, to } of LOADS) { fieldTo(from); fieldTo(to, true); }
  return {
    seed, feel: options.feel || 'normal', first: options.first || 0, time: 0, clock: options.clock ?? CLOCK, doors: noise(seed, 1) * ROUND, trucks: TRUCKS.map((t, k) => ({ s: noise(seed, 10 + k) * roundOf(k), v: t.speed, ...truckAt(k, t.from) })),
    phase: 'fetch', leg: options.first || 0, wait: 0, x, z, y: 0, h, press: -9, pressed: 0, vx: 0, vz: 0, vy: 0, w: 0, turn: 0, ask: 0, kick: KICK, foot: 0, stop: 0, back: 0, spin: 0, roll: [0, 0, 0, 0], air: 0, flying: false, wet: false, slide: 0, sliding: 0, ax: 0, az: 0, still: 0,
    sway: { x: 0, z: 0, vx: 0, vz: 0, worst: 0, out: 0, far: false, saved: false }, carried: null, spilt: null, cones: CONES.map(() => 0), touched: 0, near: {}, bumps: 0, bumped: 0, lost: 0, made: 0, tricks: 0, legTime: 0, legs: [], chain: { sum: 0, n: 0, left: 0 }, score: 0, exact: 0, done: false, won: false, out: false, events: [],
  };
}

const say = (state, type, more) => state.events.push({ type, ...more });
function trick(state, how) { const c = state.chain, points = POINTS[how]; c.n = Math.min(MOST_TIMES, c.n + 1); c.sum += points; c.left = FUSE; state.tricks++; const gift = DARING[how] || 0; state.clock += gift; say(state, 'link', { how, points, n: c.n, gift }); }
function bank(state) { const c = state.chain; if (!c.n) return; const all = c.sum * c.n; state.exact += all; say(state, 'bank', { points: all }); c.sum = c.n = c.left = 0; }
function broken(state) { const c = state.chain; if (c.n) say(state, 'broken'); c.sum = c.n = c.left = 0; }

function spill(state, side, along) {
  const load = legOf(state); state.phase = 'spill'; state.wait = DOWN; state.clock = Math.max(0, state.clock - LOST); state.lost++; broken(state); state.spilt = { x: state.x, z: state.z, y: state.y, h: state.h, vx: state.vx, vz: state.vz, side, along, time: 0 }; state.carried = null; say(state, 'spill', { load: load.key, side, along, costs: LOST });
}
// a knock against something: the speed it takes, felt by the load too
function knock(state, nx, nz, px, pz, bounce, what) {
  const load = state.carried, M = 1 + (load?.m || 0), I = K2 + (load ? load.m * load.k2 : 0), rx = px - state.x, rz = pz - state.z; // (velocity of the point: v + w x r, with w turning z towards x)
  const vx = state.vx + state.w * rz, vz = state.vz - state.w * rx, into = vx * nx + vz * nz; if (into >= 0) return 0; const arm = rz * nx - rx * nz, j = -(1 + bounce) * into / (1 / M + arm * arm / I);
  state.vx += j * nx / M; state.vz += j * nz / M; state.w += clamp(arm * j / I, -4, 4); const hard = -into;
  if (hard > 0.5) { const fx = Math.sin(state.h), fz = Math.cos(state.h), dvx = j * nx / M, dvz = j * nz / M; if (load) { const gain = 0.385 * load.slow ** 2 / load.tips * 0.55; state.sway.vz -= gain * (dvx * fx + dvz * fz); state.sway.vx -= gain * (dvx * fz - dvz * fx); } }
  if (hard > 0.9 && state.time - state.bumped > 0.35) { state.bumped = state.time; if (hard > 1.3) { state.bumps++; broken(state); } say(state, 'bump', { speed: hard, x: px, z: pz, nx, nz, what }); } else if (hard > 0.3 && state.time - state.bumped > 0.12) say(state, 'brush', { speed: hard, x: px, z: pz });
  return hard;
}

function collide(state) {
  const fx = Math.sin(state.h), fz = Math.cos(state.h), lx = fz, lz = -fx, load = state.carried, y = state.y;
  const against = (along, across, r, low) => {
    let px = state.x + fx * along + lx * across, pz = state.z + fz * along + lz * across; const reach = roomAt(px, pz); const push = (nx, nz, deep, bounce, what) => { state.x += nx * deep; state.z += nz * deep; if (along > -0.6 && nx * fx + nz * fz < -0.3) state.press = state.time; px += nx * deep; pz += nz * deep; knock(state, nx, nz, px - nx * r, pz - nz * r, bounce, what); };
    if (reach < r + 0.7) for (const b of BOXES) {
      if (b.k === 'floor') continue; if (b.h < y + low || b.y > y + low + 0.6) continue; const dx = px - clamp(px, b.x - b.w / 2, b.x + b.w / 2), dz = pz - clamp(pz, b.z - b.d / 2, b.z + b.d / 2), l = Math.hypot(dx, dz); if (l >= r) continue;
      if (l > 1e-6) push(dx / l, dz / l, r - l, 0.18, b.k); else { const gx = b.w / 2 - Math.abs(px - b.x), gz = b.d / 2 - Math.abs(pz - b.z); if (gx < gz) push(Math.sign(px - b.x) || 1, 0, gx + r, 0.1, b.k); else push(0, Math.sign(pz - b.z) || 1, gz + r, 0.1, b.k); }
    }
    // the dock is a wall from below; the ramp has rails
    if (low < 0.3 && y < 0.45) { const s = HALLS.store, x0 = 14, edge = px + r; if (edge > x0 && px < x0 + 1 && pz > s.z[0] && pz < s.z[1] && !(pz > -13.8 && pz < -10.2)) push(-1, 0, edge - x0, 0.18, 'dock'); }
    for (const g of GATES) { const { shut } = gateAt(g, state.time, state.doors), high = g.high * (1 - shut); if (high > y + low + (low > 0.2 ? load.tall : 0.12) + 0.05) continue; const dx = px - clamp(px, g.x - 0.12, g.x + 0.12), dz = pz - clamp(pz, g.z - g.w / 2, g.z + g.w / 2), l = Math.hypot(dx, dz); if (l < r && Math.abs(pz - g.z) < g.w / 2 + 0.2) push(Math.sign(px - g.x) || 1, 0, r - Math.abs(px - g.x) + 0.12, 0.12, 'door'); }
    state.trucks.forEach((t, k) => { const tx = Math.sin(t.h), tz = Math.cos(t.h), rx = px - t.x, rz = pz - t.z, u = rx * tx + rz * tz, v = rx * tz - rz * tx, cu = clamp(u, -TRUCK.long / 2, TRUCK.long / 2), cv = clamp(v, -TRUCK.wide / 2, TRUCK.wide / 2), l = Math.hypot(u - cu, v - cv); if (l >= r) return; const a = (u - cu) / (l || 1), b = (v - cv) / (l || 1), nx = l ? a * tx + b * tz : -tx, nz = l ? a * tz - b * tx : -tz; const was = [state.vx, state.vz]; state.vx -= tx * t.v; state.vz -= tz * t.v; push(nx, nz, r - l, 0.3, 'truck'); state.vx += tx * t.v; state.vz += tz * t.v; t.v = 0; t.held = 1.2; state.near[k] = -9; if (was[0] === state.vx && was[1] === state.vz) state.vx += nx * 0.01; });
  };
  for (const [along, across, r] of BODY) against(along, across, r, 0.05); if (load) for (const [along, across, r] of load.shape) against(along, across, r, 0.24);
  CONES.forEach(([x, z], k) => { if (state.cones[k]) return; const d = Math.hypot(x - state.x, z - state.z); if (d < 0.55 && y < ground(x, z) + 0.3) { state.cones[k] = state.time || 1e-3; say(state, 'cone', { k, vx: state.vx, vz: state.vz }); } });
}

// one step. input: { steer: -1 to 1 (plus: right), keys: true for a key (a hand's pace is given to it), go, stop: 0 to 1 }
export function step(state, input = {}) {
  const dt = STEP, events = state.events; events.length = 0; state.time += dt; if (state.done) return after(state); state.legTime += dt; const still = state.phase === 'take' || state.phase === 'give' || state.phase === 'spill';
  if (!still || state.phase === 'spill') state.clock = Math.max(0, state.clock - dt);
  // ---- the hand and the foot
  const feel = feelOf(state.feel), steer = clamp(+input.steer || 0, -1, 1), go = still ? 0 : clamp(+input.go || 0), stop = still ? (state.phase === 'spill' ? 1 : 0) : clamp(+input.stop || 0);
  state.ask = input.keys ? keyed(state.ask, steer, feel, dt) : toward(state.ask, steer, dt / 0.05); state.foot = toward(state.foot, go, dt * (go > state.foot ? 5.5 : 12)); state.stop = toward(state.stop, stop, dt * (stop > state.stop ? 7 : 14));
  const load = state.carried, m = load?.m || 0, M = 1 + m, I = K2 + m * (load?.k2 || 0), fx = Math.sin(state.h), fz = Math.cos(state.h), lx = fz, lz = -fx, before = [state.vx, state.vz], w0 = state.w; let u = state.vx * fx + state.vz * fz, s = state.vx * lx + state.vz * lz; const pace = Math.hypot(u, s), floor = ground(state.x, state.z);
  // ---- where the front wheels point: as far as the tyres can use at this pace; on the brakes and on the spot much further, so that the nose swings round
  if (state.stop < 0.2) state.kick = KICK; else state.kick = Math.max(0, state.kick - dt); const kick = state.stop > 0.2 && state.kick > 0 && u > 1.6 ? (state.foot > 0.4 ? 1 : 0.25) : 0; // (a tap, not a held key: after half a second it grips again)
  const backing = state.stop > 0.25 && u < 0.3 && state.foot < 0.4, swings = !backing && (state.stop > 0.25 || (state.foot < 0.1 && pace < 1.3)), sideways = ((state.stop > 0.25 ? SWING : TURN) + WIDE * kick) / (1 + 0.10 * m) / Math.max(0.09, pace * pace), most = Math.min(swings ? SQUARE : backing ? 0.62 : UNDER, Math.atan(LONG * sideways)); const want = -state.ask * most, rate = 11 / (1 + 0.35 * m);
  state.turn += clamp((want - state.turn) * 26, -rate, rate) * dt; const c = Math.cos(state.turn), n = Math.sin(state.turn);
  // ---- four wheels on the floor, taken two and two
  state.flying = state.y > floor + 0.012; state.wet = !state.flying && wetAt(state.x, state.z);
  if (!state.flying) {
    const mu = GRIP * (state.wet ? WET : 1), dips = (0.12 * state.stop + 0.45 * kick) * clamp(u / 2.5) * M * G * A / LONG, nf = M * G * B / LONG + dips, nr = M * G * A / LONG - dips, /* (braked, it leans on its front wheels, and the light tail comes round) */ front = u * c + (s + state.w * A) * n, turning = Math.abs(state.ask) > 0.08 && state.foot < 0.1 && state.stop < 0.25 && pace < 1.3, top = topOf(m) * (1 - 0.36 * clamp(Math.abs(state.ask)) ** 1.5); /* (steered far, the motors ease off by themselves: whoever never lets go of GO still gets round a corner) */
    let force = 0; if (state.foot > 0) force += PUSH * state.foot * (front > 0 ? clamp(1.35 * (1 - (front / top) ** 2)) : 1);
    if (state.foot > 0 && front > top) force -= 2.5 * M * clamp(front - top); if (state.stop > 0.02) { if (front > 0.25 || still) force -= STOPS * (state.foot > 0.4 ? 0.3 : 1) * state.stop * clamp(front / 0.12, -1, 1); /* (both feet down: it slides round under power) */ else if (!still && state.foot < 0.4) force -= 0.62 * PUSH * state.stop * clamp(1.2 * (1 + front / BACK)); state.back = front < -0.05 && !still ? state.back + dt : 0; } else state.back = 0;
    if (state.foot < 0.05 && state.stop < 0.05) force -= (front < 0 ? Math.min(5, 0.45 * (load?.tips ?? 99)) : ROLL) * M * clamp(front / 0.2, -1, 1); /* (backwards it stands as soon as the key is up: then left is left again) */
    if (turning) { const to = SPIN / (1 + 0.42 * m) * LONG * Math.abs(state.ask); force += clamp((to - front) * 14 * M, -PUSH, PUSH) * clamp(Math.abs(state.turn) / 0.9); }
    const hold = mu * nf; force = clamp(force, -hold, hold); let slid = 0;
    // the pull along the front wheels
    const add = (jx, jz, arm) => { u += jx / M; s += jz / M; state.w += arm / I; }; add(force * c * dt, force * n * dt, force * n * A * dt);
    // what the tyres do not let go sideways, front and rear, twice over
    let gave = 0, gaveR = 0; const capF = Math.sqrt(Math.max(0.05, hold * hold - (0.72 * force) ** 2)) * dt, capR = mu * nr * dt, invF = 1 / M + (A * c) ** 2 / I, invR = 1 / M + B * B / I;
    for (let k = 0; k < 3; k++) { const vf = -u * n + (s + state.w * A) * c; let j = clamp(gave - vf / invF * 0.8, -capF, capF); let d = j - gave; gave = j; add(-n * d, c * d, c * A * d); const vr = s - state.w * B; j = clamp(gaveR - vr / invR * 0.8, -capR, capR); d = j - gaveR; gaveR = j; add(0, d, -B * d); }
    const vf = Math.abs(-u * n + (s + state.w * A) * c), vr = Math.abs(s - state.w * B); if (vf > 0.25 || vr > 0.25) { slid = Math.max(vf, vr); const lose = (1 - SLIP) * dt * mu * G; if (vr > 0.25) { const back = Math.sign(s - state.w * B) * Math.min(vr, lose); add(0, back * 0.5 * M * 0.5, -B * back * 0.25 * M); } }
    state.slide += (slid - state.slide) * Math.min(1, dt * 14); const hill = slope(state.x, state.z) * G; u -= hill * fx * dt; s -= hill * lx * dt; if (pace < 0.05 && !go && !turning) { u *= 0.9; s *= 0.9; state.w *= 0.9; }
  } else state.slide *= 1 - 4 * dt;
  // against a thing with GO held, the brake too or not: to the side one steers it backs off a little and swings its nose free, as a robot does whose front wheels stand across
  const against = !still && !state.flying && state.foot > 0.3 && state.time - state.press < 0.12 && pace < 0.9; state.pressed = against ? Math.min(1.5, state.pressed + dt) : Math.max(0, state.pressed - 2 * dt);
  if (against && Math.abs(state.ask) > 0.12) { state.w += clamp(-Math.sign(state.ask) * FREE / (1 + 0.42 * m) - state.w, -26 * dt, 26 * dt); u += clamp(-0.7 - u, -14 * dt, 14 * dt); }
  state.vx = u * fx + s * lx; state.vz = u * fz + s * lz;
  if (still) { if (state.phase !== 'spill' && pace > 0.7) { const cut = Math.max(0, 1 - (state.phase === 'take' ? CATCH : SOFT) * dt / pace); state.vx *= cut; state.vz *= cut; } const [gx, gz] = STATIONS[state.phase === 'take' ? legOf(state).from : legOf(state).to]; if (state.phase !== 'spill' && pace < 0.7) { const dx = gx - state.x, dz = gz - state.z, l = Math.hypot(dx, dz), v = Math.min(2.2, 4.5 * l); if (l > 1e-4) { state.x += dx / l * v * dt; state.z += dz / l * v * dt; } } state.w *= 1 - Math.min(1, 9 * dt); }
  // what the deck does to the load: the push of the wheels, before anything is run into
  const pushX = (state.vx - before[0]) / dt, pushZ = (state.vz - before[1]) / dt; state.ax += ((pushX * lx + pushZ * lz) - state.ax) * Math.min(1, dt * 22); state.az += ((pushX * fx + pushZ * fz) - state.az) * Math.min(1, dt * 22);
  state.h = wrap(state.h + state.w * dt); state.x += state.vx * dt; state.z += state.vz * dt; collide(state); state.roll[0] += (u * c + (s + state.w * A) * n) * dt; state.roll[1] = state.roll[0]; state.roll[2] += (u - state.w * HALF) * dt; state.roll[3] += (u + state.w * HALF) * dt;
  // ---- up and down: the ramp, and off the edge of the dock
  const under = ground(state.x, state.z); if (state.y > under + 0.012) { state.vy -= G * dt; state.y += state.vy * dt; state.air += dt; if (state.y <= under) { const hard = -state.vy; state.y = under; state.vy = 0; if (state.air > 0.12) { say(state, 'land', { speed: hard, air: state.air }); if (state.air > 0.2) trick(state, 'air'); if (load) { state.sway.vz += 0.36 * hard * (state.sway.z >= 0 ? 1 : -1); state.sway.vx += 0.30 * hard * (state.sway.x >= 0 ? 1 : -1); } } state.air = 0; } } else { state.y = under; state.vy = 0; state.air = 0; }
  if (load) sway(state, load, dt);
  traffic(state, dt); tricks(state, dt); errands(state, dt);
  if (state.clock <= 0 && !state.done && state.phase !== 'give') { broken(state); state.done = true; state.out = true; say(state, 'out'); }
  state.score = Math.round(state.exact);
}
// after the end it rolls out and stands
function after(state) { const c = Math.exp(-3 * STEP); state.vx *= c; state.vz *= c; state.w *= c; state.x += state.vx * STEP; state.z += state.vz * STEP; state.h = wrap(state.h + state.w * STEP); collide(state); state.events = state.events.filter((e) => e.type === 'land'); state.turn *= c; state.ask *= c; traffic(state, STEP); state.score = Math.round(state.exact); }

// what a hand has to do about a load that leans: steer to its side (-1 left, 1 right), or go (way 1) or ease off (way -1); null while it stands well
export function rescue(state) {
  const s = state.sway, load = state.carried; if (!load || state.phase !== 'haul') return null; const x = s.x + 0.16 * s.vx, z = s.z + 0.16 * s.vz, out = Math.max(s.out, Math.hypot(x, z)); if (out < (load.slides ? 0.8 : 0.62)) return null;
  return Math.abs(x) > 0.7 * Math.abs(z) ? { side: x > 0 ? -1 : 1, way: 0, out: s.out } : { side: 0, way: z > 0 ? 1 : -1, out: s.out };
}
const answers = (state) => { const s = state.sway; return Math.abs(s.x) > 0.7 * Math.abs(s.z) ? state.ask * s.x < -0.12 * Math.abs(s.x) : s.z > 0 ? state.foot > 0.3 && state.stop < 0.2 : state.foot < 0.3; };

// (what pushes it back while it leans far counts for more, so that steering under it saves it)
// the load on the deck. sway.x: to the left, sway.z: to the front; 1 is the point from which it does not come back by itself, 1.45 is over the edge
function sway(state, load, dt) {
  const s = state.sway, w2 = load.slow ** 2, r2 = s.x * s.x + s.z * s.z, hill = slope(state.x, state.z) * G, ax = state.flying ? 0 : state.ax + hill * Math.cos(state.h), az = state.flying ? 0 : state.az + hill * Math.sin(state.h);
  if (load.slides) { // it lies there until it is pushed harder than it holds; then it creeps, and stays where it has crept
    const fx = -ax, fz = -az, l = Math.hypot(fx, fz), hold = load.tips * (state.wet ? 0.8 : 1) * 0.72, moving = Math.hypot(s.vx, s.vz) > 0.02; const gain = 0.62; if (moving || l > hold) { const v = Math.hypot(s.vx, s.vz) || 1e-9; s.vx += (fx * gain - (moving ? s.vx / v : fx / l) * hold * 0.80 * gain) * dt; s.vz += (fz * gain - (moving ? s.vz / v : fz / l) * hold * 0.80 * gain) * dt; if (!moving && l <= hold) s.vx = s.vz = 0; } else s.vx = s.vz = 0;
  } else { const k = w2 * Math.max(-0.22, 1 - r2), /* (past the point it goes over slowly enough for a hand to answer) */ held = 1 + 1.7 * clamp((Math.sqrt(r2) - 0.45) / 0.4), hard = (lean, a) => 0.385 * w2 / load.tips * a * (lean * a > 0 ? held : 1), damp = 0.36 * load.slow; s.vx += (-k * s.x - hard(s.x, ax) - damp * s.vx) * dt; s.vz += (-k * s.z - hard(s.z, 0.82 * az) - damp * s.vz) * dt; }
  s.x += s.vx * dt; s.z += s.vz * dt; const out = Math.hypot(s.x, s.z); s.out = out; s.worst = Math.max(s.worst, out); if (state.phase !== 'haul') s.far = s.saved = false; else if (out > 0.98) s.far = true; if (s.far && answers(state)) s.saved = true; if (s.far && out < 0.55) { if (s.saved) trick(state, 'caught'); s.far = s.saved = false; } /* (only what a hand has saved counts, not what the pad has set right) */
  if (state.phase === 'give' && Math.hypot(state.vx, state.vz) < 0.7) { s.x *= 1 - 5 * dt; s.z *= 1 - 5 * dt; s.vx *= 1 - 8 * dt; s.vz *= 1 - 8 * dt; } else if (out > 1.45) spill(state, s.x / out, s.z / out);
}

function traffic(state, dt) {
  state.trucks.forEach((t, k) => {
    const fx = Math.sin(t.h), fz = Math.cos(t.h), rx = state.x - t.x, rz = state.z - t.z, u = rx * fx + rz * fz, v = Math.abs(rx * fz - rz * fx), wide = 0.75 + (state.carried ? state.carried.shape[0][2] : 0.35), ahead = u > 0 && u < 4.2 && v < wide; t.held = Math.max(0, (t.held || 0) - dt); // (it sees what is in front of it and slows down, as such trucks do)
    const to = t.held ? 0 : ahead ? TRUCKS[k].speed * clamp((u - 1.9) / 2.3) : TRUCKS[k].speed; if (ahead && !t.saw && u < 3.2) say(state, 'horn', { k }); t.saw = ahead; t.v = toward(t.v, to, dt * (to < t.v ? 4.5 : 1.6)); t.s += t.v * dt; Object.assign(t, truckAt(k, t.s));
  });
}

function tricks(state, dt) {
  const c = state.chain, pace = Math.hypot(state.vx, state.vz), wide = state.carried ? Math.max(...state.carried.shape.map((one) => one[2])) : 0.42; if (c.n && state.phase !== 'take' && state.phase !== 'give') { c.left -= dt; if (c.left <= 0) bank(state); }
  // past a truck, close and fast
  state.trucks.forEach((t, k) => { const rx = state.x - t.x, rz = state.z - t.z, u = rx * Math.sin(t.h) + rz * Math.cos(t.h), v = rx * Math.cos(t.h) - rz * Math.sin(t.h), d = Math.hypot(Math.max(0, Math.abs(u) - TRUCK.long / 2), Math.max(0, Math.abs(v) - TRUCK.wide / 2)) - wide, was = state.near[k] ?? 0; if (was < 0) state.near[k] = Math.min(0, was + dt * 6); else if (d < 0.55 && pace > 2.4) state.near[k] = 1; else if (was === 1 && d > 0.9) { state.near[k] = 0; trick(state, 'near'); } });
  // under a door that is coming down
  for (const g of GATES) { const side = Math.sign(state.x - g.x), key = g.name, was = state.near[key] ?? side; if (side !== was && side) { state.near[key] = side; const { shut, soon } = gateAt(g, state.time, state.doors); if (soon && (shut > 0 || pace > 2.2) && Math.abs(state.z - g.z) < g.w / 2) trick(state, 'door'); } }
  // the tail comes round
  const f = state.vx * Math.sin(state.h) + state.vz * Math.cos(state.h), angle = pace > 2.0 ? Math.acos(clamp(f / pace, -1, 1)) : 0; if (angle > 0.42 && angle < 2.4 && !state.flying) state.sliding += dt; else { if (state.sliding > 0.30) trick(state, 'slide'); state.sliding = 0; }
}

function errands(state, dt) {
  const load = legOf(state), pace = Math.hypot(state.vx, state.vz), [gx, gz] = STATIONS[goalOf(state)] || [0, 0], away = Math.hypot(state.x - gx, state.z - gz);
  if (state.phase === 'fetch') { if (away < PAD && !state.flying) { state.phase = 'take'; state.wait = TAKE; say(state, 'take', { load: load.key, name: load.name, hint: load.hint }); } } else if (state.phase === 'take') { if (away < 0.3) state.wait -= dt; if (state.wait <= 0) { state.phase = 'haul'; state.carried = load; Object.assign(state.sway, { x: 0, z: 0, vx: 0, vz: 0, worst: 0, out: 0, far: false, saved: false }); state.legTime = 0; state.touched = state.bumps + state.lost; say(state, 'loaded', { load: load.key }); } } else if (state.phase === 'haul') {
    if (away < PAD && !state.flying) { state.phase = 'give'; state.wait = GIVE; state.came = pace; if (pace < 1.6) trick(state, 'spot'); if (state.bumps + state.lost === state.touched) trick(state, 'clean'); say(state, 'give', { load: load.key }); }
  } else if (state.phase === 'give') { if (away < 0.3) state.wait -= dt; if (state.wait <= 0) {
    state.exact += load.points; state.legs.push({ load: load.key, time: state.legTime }); state.made++; state.carried = null; bank(state); state.clock += load.gift; say(state, 'delivered', { load: load.key, points: load.points, gift: load.gift, last: state.leg === LOADS.length - 1 }); state.leg++; state.legTime = 0; state.phase = 'fetch';
    if (state.leg >= LOADS.length) { state.done = state.won = true; state.phase = 'home'; state.exact += Math.floor(state.clock) * POINTS.second; say(state, 'won', { left: state.clock }); }
  } } else if (state.phase === 'spill') { state.spilt.time += dt; state.wait -= dt; if (state.wait <= 0) { state.phase = 'haul'; state.carried = load; Object.assign(state.sway, { x: 0, z: 0, vx: 0, vz: 0, out: 0, far: false, saved: false }); state.spilt = null; say(state, 'again', { load: load.key }); } }
}

export const result = (state) => (state.done ? { ok: state.won, finished: true, score: Math.round(state.exact), made: state.made, of: LOADS.length, left: state.clock, lost: state.lost, bumps: state.bumps, time: state.time } : null);
// how near the load is to going, 0 to 1 (1: it does not come back by itself)
export const risk = (state) => (state.carried ? clamp(state.sway.out) : 0);
export { bot, person } from './aura-bot.js';
export { wayTo, roofed, ground as floorAt };
