// FULL THROTTLE's car a second time, from the textbook and by another way of counting, so that the first one can be checked. It shares the figures (CAR, TYRE) with play/20270203/drive-car.js and nothing else.
//   node tools/play-tests/drive-reference.mjs        both cars side by side: bends, brakes, spins, slopes, crests, kerbs, a lap in windows of a second, knocks against sums on paper
// A game: no figure in here is a measurement or a result of the project.
//   Where: ON THE ROAD'S SURFACE, in three dimensions: a unit vector that points where the car points and lies in the surface, the surface's own normal, velocity as an arrow in the surface. Weight falls into its parts by itself,
//          friction lies in the surface by itself, and what a crest, a dip or a leaning bend does to the load is how the normal turns under way (Darboux frame, no small angles).
//   What: Newton and Euler for a body on four springs (heave, pitch, roll against the road), four hubs, four spinning wheels, first-order lag of the slips, one lagged motor torque: 37 numbers.
//   How: classical Runge-Kutta of fourth order, 1/6000 s, dry friction (brakes, differential) as a steep smooth curve. The game: semi-implicit, 1/480 s, dry friction by impulses.
import { pathToFileURL } from 'node:url';
import { CAR as C, WAKE, moveCar, newCar } from '../../play/20270203/drive-car.js';
import { GROUND, TYRE as Y } from '../../play/20270203/drive-tyre.js';
import { TOUCH, fence, touch } from '../../play/20270203/drive-touch.js';
import { groundOf, read, road } from '../../play/20270203/drive-track.js';
import { newMind, pilot } from '../../play/20270203/drive-rivals.js';
import { flat } from './drive-search.mjs';
const g = 9.81, lf = C.front, lr = C.wheelbase - C.front, half = C.track / 2, ms = C.mass - 4 * C.hub, px = [lf, lf, -lr, -lr], py = [half, -half, half, -half];
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), Bs = Math.tan(Math.PI / (2 * Y.shape));
const wide = [C.tyreFront, C.tyreFront, C.tyreRear, C.tyreRear];
// Magic Formula written with its usual names: D peak, C shape, B so that the peak lies at normalised slip 1.
export const peak = (Fz, grip = 1) => grip * Y.grip * Fz * (1 + Y.fade) / (1 + Y.fade * Fz / Y.load);
const mf = (rho) => Math.sin(Y.shape * Math.atan(Bs * rho));
// A road: at(s, n) = { heading, curve (of its middle, seen from above), along, left (how the surface climbs that way, tangent) }; wheel(s, n, i) = { z (bump), grip }.
const still = { z: 0, grip: 1 };
export const plane = (slope = 0, bank = 0) => ({ at: () => ({ heading: 0, curve: 0, along: slope, left: -Math.tan(bank) }), wheel: () => still }), flatRoad = plane();
export const N = 36;
const normal = ({ heading: h, along, left }) => { const c = Math.cos(h), q = Math.sin(h), gx = along * c - left * q, gy = along * q + left * c, l = Math.sqrt(1 + gx * gx + gy * gy); return [-gx / l, -gy / l, 1 / l, gx, gy]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const pointing = (psi, R) => { const n = normal(R), c = Math.cos(psi), q = Math.sin(psi), up = n[3] * c + n[4] * q, l = Math.sqrt(1 + up * up); return [c / l, q / l, up / l]; };
// From what one sees from above (heading, speed along and across it) to the arrows in the surface, and back.
export const enter = (y, psi, along, across, R) => { const n = normal(R), x = pointing(psi, R), l = cross(n, x), c = Math.cos(psi), q = Math.sin(psi), vx = along * c - across * q, vy = along * q + across * c, V = [vx, vy, n[3] * vx + n[4] * vy]; y[33] = x[0]; y[34] = x[1]; y[35] = x[2]; y[3] = dot(V, x); y[4] = dot(V, l); return y; };
export const leave = (y, R) => { const n = normal(R), x = [y[33], y[34], y[35]], l = cross(n, x), vx = y[3] * x[0] + y[4] * l[0], vy = y[3] * x[1] + y[4] * l[1], psi = Math.atan2(x[1], x[0]), c = Math.cos(psi), q = Math.sin(psi); return { psi, u: vx * c + vy * q, v: vy * c - vx * q }; };
// index: 0 s 1 n (2 empty) 3 u 4 v 5 r | 6 h 7 h' 8 th 9 th' (its own, not against the road) 10 ph 11 ph' | 12..15 hub z 16..19 hub z' | 20..23 omega | 24..27 kappa' 28..31 alpha' | 32 torque | 33..35 where it points
export function rate(y, d, inp, way, out) {
  const s = y[0], n = y[1], u = y[3], v = y[4], r = y[5], h = y[6], hd = y[7], th = y[8], thA = y[9], ph = y[10], phA = y[11], R = way.at(s, n), nn = normal(R), q0 = 1 / Math.hypot(y[33], y[34], y[35]), xb = [y[33] * q0, y[34] * q0, y[35] * q0], yb = cross(nn, xb), Vx = u * xb[0] + v * yb[0], Vy = u * xb[1] + v * yb[1], ch = Math.cos(R.heading), sh = Math.sin(R.heading), st = (Vx * ch + Vy * sh) / (1 - n * R.curve), nt = Vy * ch - Vx * sh;
  // how the normal turns under the car on its way: that is the surface's own push (w: weight and that together, over the mass), and how the road nods and leans under it
  const e = 1e-3, na = normal(way.at(s + st * e, n + nt * e)), nb = normal(way.at(s - st * e, n - nt * e)), turnN = [0, 1, 2].map((k) => (na[k] - nb[k]) / 2 / e), az = -(u * dot(xb, turnN) + v * dot(yb, turnN)), gx = -g * xb[2], gy = -g * yb[2], w = g * nn[2] + az, nods = -dot(xb, turnN), leans = dot(yb, turnN), thd = thA - nods, phd = phA - leans, cc = xb[0] * ch + xb[1] * sh, sc = xb[1] * ch - xb[0] * sh, V0 = u * u + v * v, hollow = V0 > 4 ? az / V0 : 0;
  const V2 = u * u + v * v, V = Math.sqrt(V2), drag = C.drag * (1 - WAKE.drag * (inp.tow || 0)), press = u > 0 ? C.down * u * u : 0, pF = press * C.downFront, pR = press * (1 - C.downFront), δ = inp.steer, cd = Math.cos(δ), sd = Math.sin(δ);
  let FX = -drag * V * u, FY = -drag * V * v, MZ = 0, FS = 0, MP = 0, MR = 0, tyreX = 0, tyreY = 0, softX = 0, softY = 0; const Fs = [0, 0, 0, 0], def = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) { const x = px[i], yy = py[i], c = def[i] = y[12 + i] - (h + x * th - yy * ph), cv = y[16 + i] - (hd + x * thd - yy * phd); Fs[i] = C.spring * Math.max(0, c) + C.damper * cv + (c > C.travel[1] ? C.bump * (c - C.travel[1]) : c < C.travel[0] ? C.bump * (c - C.travel[0]) : 0); }
  const af = C.barFront / C.track ** 2 * (def[0] - def[1]), ar = C.barRear / C.track ** 2 * (def[2] - def[3]); Fs[0] += af; Fs[1] -= af; Fs[2] += ar; Fs[3] -= ar;
  const mean = (y[22] + y[23]) / 2, T = y[32], lock = (C.preload + C.lock * Math.abs(T)) * Math.tanh((y[22] - y[23]) / 0.06), brakeF = inp.brake * C.brake * C.bias / 2 * Y.radius, brakeR = inp.brake * C.brake * (1 - C.bias) / 2 * Y.radius; const fxw = [0, 0, 0, 0], drags = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const x = px[i], yy = py[i], patch = way.wheel(s + x * cc - yy * sc, n + x * sc + yy * cc, i), zg = patch.z + hollow * x * x / 2, Fz = Math.max(0, Y.upright * (zg - y[12 + i])), wx = u - r * yy + C.high * thA, wy = v + r * x - C.high * phA, front = i < 2, vl = front ? wx * cd + wy * sd : wx, vt = front ? wy * cd - wx * sd : wy, roll = y[20 + i] * Y.radius, ref = Math.max(Math.hypot(vl, vt), Math.abs(roll), 0.5);
    const kap = (roll - vl) / ref, alp = -vt / ref, broad = 1 + Y.grows * (Fz / Y.load - 1); d[24 + i] = Fz > 0 ? ref * (kap - y[24 + i]) / Y.stretchAlong : -y[24 + i] / 0.001; d[28 + i] = Fz > 0 ? ref * (alp - y[28 + i]) / Y.stretchAcross : -y[28 + i] / 0.001;
    const a = y[24 + i] / Y.along / broad, b = y[28 + i] / Y.across / broad, rho = Math.hypot(a, b) + 1e-12, F = peak(Fz, patch.grip * wide[i]) * mf(rho);
    const fl = F * a / rho, ft = F * b / rho, Fxb = front ? fl * cd - ft * sd : fl, Fyb = front ? fl * sd + ft * cd : ft; tyreX += Fxb; tyreY += Fyb; MZ += x * Fyb - yy * Fxb; if (patch.plough) { const p = Math.hypot(wx, wy), q = patch.plough * Fz / (p + 0.4); softX -= q * wx; softY -= q * wy; MZ += -x * q * wy + yy * q * wx; } fxw[i] = fl; drags[i] = Y.rolling * Fz * Y.radius * Math.tanh(y[20 + i] / 0.5);
    FS += Fs[i]; MP += Fs[i] * x; MR -= Fs[i] * yy; d[12 + i] = y[16 + i]; d[16 + i] = (Fz - Fs[i]) / C.hub - w; if (out) { out.Fz[i] = Fz; out.F[i] = Math.hypot(fl, ft); out.alp[i] = Math.asin(lim(alp, -1, 1)); out.kap[i] = kap; }
  }
  FX += tyreX + softX; FY += tyreY + softY;
  const spin = cross(nn, turnN), om = [0, 1, 2].map((k) => r * nn[k] + spin[k]), dx = cross(om, xb); // it turns with the surface's normal and by r about it
  d[0] = st; d[1] = nt; d[33] = dx[0]; d[34] = dx[1]; d[35] = dx[2]; d[3] = FX / C.mass + gx + v * r; d[4] = FY / C.mass + gy - u * r; d[5] = MZ / C.yaw;
  d[6] = hd; d[7] = (FS - press) / ms - w; d[8] = thd; d[9] = (MP - pF * lf + pR * lr + C.high * tyreX) / C.pitch; d[10] = phd; d[11] = (MR - C.high * tyreY) / C.roll;
  const m0 = C.wheelFront, m2 = C.wheelRear; for (let i = 0; i < 2; i++) d[20 + i] = (-fxw[i] * Y.radius - brakeF * Math.tanh(y[20 + i] / 0.4) - drags[i]) / m0;
  const L = T / 2 - lock - fxw[2] * Y.radius - brakeR * Math.tanh(y[22] / 0.4) - drags[2], Q = T / 2 + lock - fxw[3] * Y.radius - brakeR * Math.tanh(y[23] / 0.4) - drags[3], sum = (L + Q) / (m2 + C.motor / 2), dif = (L - Q) / m2; d[22] = (sum + dif) / 2; d[23] = (sum - dif) / 2;
  const top = C.fastest / Y.radius, give = inp.throttle * lim((top - mean) / 2, 0, 1) * Math.min(C.torque, C.power / Math.max(1, Math.abs(mean))); d[32] = (give - T) / 0.02;
  if (out) { out.ay = FY / C.mass + gy; out.ax = FX / C.mass + gx; out.load = w; out.tyreX = tyreX; out.tyreY = tyreY; } return d;
}
export function start({ s = 0, n = 0, chi = 0, u = 0, v = 0, r = 0, g_ = g, way = flatRoad } = {}) {
  const y = new Float64Array(N); y[0] = s; y[1] = n; y[33] = Math.cos(chi); y[34] = Math.sin(chi); y[3] = u; y[4] = v; y[5] = r; const down = C.down * u * u, wf = (C.mass * g_ * lr / C.wheelbase + down * C.downFront) / 2, wr = (C.mass * g_ * lf / C.wheelbase + down * (1 - C.downFront)) / 2, F = [wf, wf, wr, wr], top = [];
  for (let i = 0; i < 4; i++) { y[12 + i] = -F[i] / Y.upright; top[i] = y[12 + i] - (F[i] - C.hub * g_) / C.spring; y[20 + i] = u / Y.radius; } y[8] = (top[0] - top[2]) / C.wheelbase; y[6] = top[2] + lr * y[8]; enter(y, chi, u, v, way.at(s, n)); return y;
}
const k1 = new Float64Array(N), k2 = new Float64Array(N), k3 = new Float64Array(N), k4 = new Float64Array(N), tmp = new Float64Array(N);
export function rk4(y, inp, way, dt) { rate(y, k1, inp(0), way, null); for (let i = 0; i < N; i++) tmp[i] = y[i] + dt / 2 * k1[i]; rate(tmp, k2, inp(0.5), way, null); for (let i = 0; i < N; i++) tmp[i] = y[i] + dt / 2 * k2[i]; rate(tmp, k3, inp(0.5), way, null); for (let i = 0; i < N; i++) tmp[i] = y[i] + dt * k3[i]; rate(tmp, k4, inp(1), way, null); for (let i = 0; i < N; i++) y[i] += dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); return y; }
// Plays a list of recorded inputs, one for each step of the game: { w0, w1: road wheels' angle at its beginning and end, throttle, brake }. Returns the state after each.
export function replay(y, list, way = flatRoad, { parts = 80, dt = 1 / 120 } = {}) {
  const out = []; for (const one of list) { for (let k = 0; k < parts; k++) rk4(y, (f) => ({ steer: one.w0 + (one.w1 - one.w0) * (k + f) / parts, throttle: one.throttle, brake: one.brake, tow: one.tow }), way, dt / parts); const o = { Fz: [], F: [], alp: [], kap: [] }; rate(y, tmp, { steer: one.w1, throttle: one.throttle, brake: one.brake }, way, o); const seen = leave(y, way.at(y[0], y[1])); out.push({ s: y[0], n: y[1], chi: seen.psi, u: seen.u, v: seen.v, r: y[5], w: [...y.slice(20, 24)], ...o }); } return out;
}

// ---- the same hands and feet in both ----
const D = 180 / Math.PI, STEP = 1 / 120, hold = (v) => (car) => Math.max(0, Math.min(1, 0.1 + (v - car.speed) * 0.8)), many = (x) => new Float64Array(1001).fill(x);
const hill = (slope) => ({ ...flat, slope: many(slope), z: many(0).map((_, i) => i * 100 * slope) }), tilt = (b) => ({ ...flat, bank: many(b) });
// Drives the game's car with put(t, car), then the second one with what the first one's hands and feet really did. keep: the road goes with it sideways, so that it never leaves it.
export function both(put, seconds, { speed = 20, way = flat, surface = flatRoad, keep = true, across = 0, from = 5000 } = {}) {
  const car = newCar(from, across, speed, way), list = [], game = []; let X = car.x, y = across; const y0 = car.y; for (let t = 0; t < seconds - 1e-9; t += STEP) { const w0 = car.wheels, ox = car.x; moveCar(car, way, put(t, car)); X += car.x - ox; y += car.y - y0; if (keep) { car.y = y0; car.across = across; } else y = car.across; list.push({ w0, w1: car.wheels, throttle: car.throttle, brake: car.brake }); game.push({ s: X - from, n: y, chi: car.heading, u: car.speed, v: car.side, r: car.turn, Fz: [...car.loads] }); }
  const other = replay(start({ s: from, n: across, u: speed, way: surface }), list, surface); other.forEach((o) => { o.s -= from; }); return { game, other };
}
// name: [hands and feet, seconds, where, and how far apart the two may be in the end: metres along, metres across, m/s, degrees a second]
export const TASKS = {
  'step of the wheel at 72 km/h': [(t, c) => ({ wheels: t > 0.3 ? 0.03 : 0, throttle: hold(20)(c) }), 2.3, { speed: 20 }, [0.1, 0.1, 0.05, 0.5]],
  'slalom at 72 km/h, 0.5 g': [(t, c) => ({ wheels: 0.055 * Math.sin(2 * Math.PI * 0.8 * t), throttle: hold(20)(c) }), 5, { speed: 20 }, [0.1, 0.15, 0.05, 1]],
  'slalom at 61 km/h, close to the most': [(t, c) => ({ wheels: 0.10 * Math.sin(2 * Math.PI * t), throttle: hold(17)(c) }), 4, { speed: 17 }, [0.1, 0.1, 0.05, 1.5]],
  'lane change at 100 km/h': [(t, c) => ({ wheels: t < 0.2 || t > 1 ? 0 : 0.045 * Math.sin(2 * Math.PI * (t - 0.2) / 0.8), throttle: hold(27.8)(c) }), 2.5, { speed: 27.8 }, [0.1, 0.05, 0.05, 0.5]],
  'braking in a corner': [(t, c) => (t < 1.5 ? { wheels: 0.06, throttle: hold(22)(c) } : { wheels: 0.06, brake: 0.35 }), 2.6, { speed: 22 }, [0.15, 0.15, 0.05, 1]],
  'foot off in a corner': [(t, c) => (t < 1.5 ? { wheels: 0.075, throttle: hold(20)(c) } : { wheels: 0.075 }), 3, { speed: 20 }, [0.15, 0.15, 0.05, 0.5]],
  'half throttle in a corner': [(t, c) => (t < 1.5 ? { wheels: 0.09, throttle: hold(16)(c) } : { wheels: 0.09, throttle: 0.5 }), 2.8, { speed: 16 }, [0.15, 0.15, 0.05, 0.5]],
  'full throttle in a corner: it runs wide': [(t, c) => (t < 1.5 ? { wheels: 0.09, throttle: hold(14)(c) } : { wheels: 0.09, throttle: 1 }), 3.2, { speed: 14 }, [0.2, 0.2, 0.1, 2]],
  'four seconds of full throttle': [() => ({ throttle: 1 }), 4, { speed: 1 }, [0.2, 0.01, 0.05, 0.1]],
  'braking hard': [(t) => (t < 0.2 ? {} : { brake: 0.75 }), 1.5, { speed: 27.8 }, [0.1, 0.01, 0.05, 0.1]],
  'braking with standing wheels': [(t) => (t < 0.2 ? {} : { brake: 1 }), 1.5, { speed: 27.8 }, [0.1, 0.01, 0.05, 0.1]],
  'braking down a slope of 10 %': [(t) => (t < 1 ? { throttle: 0.2 } : { brake: 0.6 }), 2.2, { speed: 24, way: hill(-0.1), surface: plane(-0.1) }, [0.15, 0.01, 0.1, 0.1]],
  'braking up a slope of 10 %': [(t) => (t < 1 ? { throttle: 0.6 } : { brake: 0.6 }), 2.2, { speed: 24, way: hill(0.1), surface: plane(0.1) }, [0.15, 0.01, 0.1, 0.1]],
  'two seconds across a lean of 14 degrees': [(t, c) => ({ wheels: -0.01, throttle: hold(18)(c) }), 2, { speed: 18, across: 1.5, way: tilt(14 / D), keep: false, surface: plane(0, 14 / D) }, [0.1, 0.45, 0.1, 1]], // (the game takes a lean as a small angle, and stands 2.4 % too lightly on this one: a part in twelve of the 4.8 m its weight alone would carry it down)
};

// ---- roads made for one purpose, and the circuit, as a surface for the second car ----
const bump = (kind, s, i) => { const b = GROUND[kind].bump; return b ? b * (Math.sin(s * 3.1 + i * 1.7) + 0.7 * Math.sin(s * 7.7 + i * 2.9)) / 1.7 + (kind === 'kerb' ? 0.010 : 0) : 0; };
const under = (way) => (s, n, i) => { const kind = groundOf(way, s, n); return { z: bump(kind, s, i), grip: GROUND[kind].grip, plough: GROUND[kind].plough }; };
export function lay({ slope = () => 0, bank = () => 0, kerbs = [] } = {}) { // 600 m straight on, a point every metre
  const n = 600, no = () => new Float64Array(n + 1), sl = no().map((_, i) => slope(i)), bk = no().map((_, i) => bank(i)), z = no(), apart = (l, of) => l.map((_, i) => (of(l[Math.min(n, i + 1)]) - of(l[Math.max(0, i - 1)])) / 2); for (let i = 1; i <= n; i++) z[i] = z[i - 1] + (sl[i - 1] + sl[i]) / 2;
  const way = { n, step: 1, length: n, x: no().map((_, i) => i), y: no(), z, heading: no(), bend: no(), slope: sl, arch: apart(sl, (a) => a), bank: bk, twist: apart(bk, Math.tan), line: no(), lineBend: no(), room: [no().fill(50), no().fill(50)], kerbs, things: [] }, get = (l, s) => { const i = Math.max(0, Math.min(n - 1, Math.floor(s))); return l[i] + (l[i + 1] - l[i]) * (s - i); };
  return { way, surface: { at: (s, y) => ({ heading: 0, curve: 0, along: get(sl, s) - get(way.twist, s) * y, left: -Math.tan(get(bk, s)) }), wheel: under(way) }, keep: false, from: 10 };
}
const crest = (sharp, at, wide) => lay({ slope: (s) => -sharp * wide * (1 + Math.tanh((s - at) / wide)) }), soft = (u) => { const x = lim(u, 0, 1); return x * x * (3 - 2 * x); }, kerb = () => lay({ kerbs: [{ side: -1, from: 0, to: 600 }] });
Object.assign(TASKS, {
  'over a crest that takes half the load': [() => ({ throttle: 0.3 }), 3.4, { speed: 25, ...crest(0.008, 60, 12) }, [0.25, 0.01, 0.25, 0.1]],
  'braking on that crest': [(t) => (t < 1.9 ? { throttle: 0.3 } : { brake: 0.4 }), 3.2, { speed: 25, ...crest(0.008, 60, 12) }, [0.25, 0.01, 0.2, 0.1]],
  'a jump, all four wheels off the ground': [() => ({ throttle: 0.3 }), 3.4, { speed: 27, ...crest(0.02, 60, 5) }, [0.3, 0.01, 0.3, 0.1]],
  'straight over a lean of 7 degrees that comes and goes': [() => ({ throttle: 0.3, wheels: -0.008 }), 3, { speed: 22, across: -1, ...lay({ bank: (s) => 7 / D * soft((s - 30) / 20) * soft((110 - s) / 20) }) }, [0.3, 0.4, 0.35, 4]],
  'right wheels on a kerb, foot down': [() => ({ throttle: 0.6 }), 2, { speed: 20, across: -3.6, ...kerb() }, [0.1, 0.1, 0.15, 1.5]],
  'right wheels on a kerb, hard on the brake': [() => ({ brake: 0.7 }), 1.5, { speed: 26, across: -3.6, ...kerb() }, [0.15, 0.1, 0.15, 1.5]],
  'left wheels on grass, on the brake': [() => ({ brake: 0.3 }), 1.2, { speed: 24, across: 3.9, ...lay() }, [0.15, 0.1, 0.15, 1.5]],
});
export function apart(name) { const [put, seconds, where, most] = TASKS[name], { game, other } = both(put, seconds, where), a = game.at(-1), b = other.at(-1); return { name, game: a, other: b, by: [b.s - a.s, b.n - a.n, b.u - a.u, (b.r - a.r) * D], most }; }

// ---- a lap of the circuit: a driver takes `share` of the grip, and at every half second the second car begins where the first one is, with the same hands and feet for `window` seconds ----
export function lapApart(share = 0.6, window = 1) {
  const way = road(), long = way.length, X = px, Yy = py, style = { corner: share, brake: share, errs: 0, ways: [0, 0], blocks: 0 }, mind = newMind(style), car = newCar(-40, 0, 24, way), log = [], headAt = (s) => read(way, way.heading, s) + Math.floor(s / long) * 2 * Math.PI;
  const surface = { at(s, n) { const k = read(way, way.bend, s); return { heading: headAt(s), curve: k, along: (read(way, way.slope, s) - read(way, way.twist, s) * n) / (1 - n * k), left: -Math.tan(read(way, way.bank, s)) }; }, wheel: under(way) };
  while (car.s < long + 60) { const w0 = car.wheels, g0 = [...car.ground]; moveCar(car, way, pilot(car, way, mind, style, [])); const free = !fence(car, way); log.push({ w0, w1: car.wheels, throttle: car.throttle, brake: car.brake, free, rises: car.ground.map((z, i) => (z - g0[i]) / STEP), c: structuredClone(car) }); }
  const begin = ({ c, rises }) => { const y = new Float64Array(N), arch = read(way, way.arch, c.s), top = [], hubs = (t, k) => { const nose = (t[0] + t[1] - t[2] - t[3]) / 2 / C.wheelbase; y[6 + k] = (t[2] + t[3]) / 2 + nose * lr; y[8 + k] = nose; y[10 + k] = -(t[0] + t[2] - t[1] - t[3]) / 2 / C.track; }; y[0] = c.s; y[1] = c.across; enter(y, c.heading, c.speed, c.side, surface.at(c.s, c.across)); y[5] = c.turn;
    for (let i = 0; i < 4; i++) { y[12 + i] = c.hubs[i] - c.ground[i] + c.bumps[i] + arch * X[i] * X[i] / 2; y[16 + i] = c.hubRates[i] - rises[i]; top[i] = y[12 + i] - c.travel[i]; y[20 + i] = c.spinning[i]; y[24 + i] = c.pullX[i] / Y.stretchAlong; y[28 + i] = c.pullY[i] / Y.stretchAcross; }
    hubs(top, 0); hubs(top.map((_, i) => X[i] * c.noseRate - Yy[i] * c.tiltRate), 1); y[7] = top.reduce((sum, _, i) => sum + c.upRate + X[i] * c.noseRate - Yy[i] * c.tiltRate - rises[i], 0) / 4; y[32] = c.torque; return y; };
  const rows = [], many_ = Math.round(window / STEP); for (let i = 120; i + many_ < log.length; i += 60) { if (log.slice(i, i + many_ + 1).some((o) => !o.free)) continue; const y = begin(log[i]); replay(y, log.slice(i + 1, i + 1 + many_), surface); const e = log[i + many_].c, seen = leave(y, surface.at(y[0], y[1])); rows.push({ at: log[i].c.s, along: y[0] - e.s, across: y[1] - e.across, speed: seen.u - e.speed, turn: (y[5] - e.turn) * D }); }
  const rms = (k) => Math.sqrt(rows.reduce((sum, o) => sum + o[k] ** 2, 0) / rows.length), most = (k) => rows.reduce((p, o) => (Math.abs(o[k]) > Math.abs(p[k]) ? o : p)); return { windows: rows.length, ...Object.fromEntries(['along', 'across', 'speed', 'turn'].map((k) => [k, { rms: rms(k), most: most(k)[k], at: most(k).at }])) };
}

// ---- knocks: the closed sum of a plane impact with friction (Routh). Two unknown pushes: one square to the face, after which the place that touches goes back with `back` of its speed, one along it that ends the rubbing or is all that friction can hold ----
const pair = (a, b, c, d, p, q) => { const k = a * d - b * c; return [(p * d - b * q) / k, (a * q - c * p) / k]; };
export function knocked(bodies, n, back, rub) { // bodies: { v: [vx, vy, turn], arm: [x, y], sign }: the push along n acts on +1 bodies as it is, on -1 bodies the other way round. n points from the second body (or the wall) to the first
  const t = [-n[1], n[0]], turn = (a, u) => a[0] * u[1] - a[1] * u[0], at = ({ v, arm }, u) => (v[0] - v[2] * arm[1]) * u[0] + (v[1] + v[2] * arm[0]) * u[1], sum = (of) => bodies.reduce((all, b) => all + of(b), 0), nn = sum((b) => 1 / C.mass + turn(b.arm, n) ** 2 / C.yaw), tt = sum((b) => 1 / C.mass + turn(b.arm, t) ** 2 / C.yaw), nt = sum((b) => turn(b.arm, n) * turn(b.arm, t) / C.yaw), un = sum((b) => b.sign * at(b, n)), ut = sum((b) => b.sign * at(b, t));
  let [jn, jt] = pair(nn, nt, nt, tt, -(1 + back) * un, -ut); if (Math.abs(jt) > rub * jn) { const s = -Math.sign(ut); jn = -(1 + back) * un / (nn + s * rub * nt); jt = s * rub * jn; } const J = [jn * n[0] + jt * t[0], jn * n[1] + jt * t[1]];
  return bodies.map(({ v, arm, sign }) => [v[0] + sign * J[0] / C.mass, v[1] + sign * J[1] / C.mass, v[2] + sign * turn(arm, J) / C.yaw]);
}
const ROUND = 0.30, middle = C.nose - C.long / 2, corner = (x, y) => [middle + x * (C.long / 2 - ROUND), y * (C.wide / 2 - ROUND)], seen = (c) => { const a = Math.cos(c.heading), b = Math.sin(c.heading); return [c.speed * a - c.side * b, c.speed * b + c.side * a, c.turn]; };
// The car's left nose meets the barrier at 90 km/h under this angle, tyres not counted: { game, sum }, each vx, vy (m/s, along the barrier and towards it), turn (rad/s).
export function atBarrier(degrees) { const a = degrees / D, way = { ...flat, room: [many(10), many(10)] }, car = newCar(5000, 0, 25, way), p = corner(1, 1), arm = [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a) + ROUND]; car.heading = a; car.y = car.across = 10 - arm[1] + 0.001; const sum = knocked([{ v: seen(car), arm, sign: 1 }], [0, -1], TOUCH.wallBack, TOUCH.wallRub)[0]; fence(car, way); return { game: seen(car), sum }; }
// One car runs with its nose into the other one's rear left corner, `more` m/s quicker, both at about 80 km/h.
export function atCorner(more) { const b = newCar(5000, 0, 80 / 3.6, flat), a = newCar(5000, 0, 80 / 3.6 + more, flat); a.x = b.x - C.long + 0.012; a.y = 0.95; const ca = corner(1, -1).map((v, i) => v + [a.x, a.y][i]), cb = corner(-1, 1).map((v, i) => v + [b.x, b.y][i]), far = Math.hypot(ca[0] - cb[0], ca[1] - cb[1]), n = [(ca[0] - cb[0]) / far, (ca[1] - cb[1]) / far], q = [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2]; const sum = knocked([{ v: seen(a), arm: [q[0] - a.x, q[1] - a.y], sign: 1 }, { v: seen(b), arm: [q[0] - b.x, q[1] - b.y], sign: -1 }], n, more * Math.abs(n[0]) > 1 ? TOUCH.carBack : 0, TOUCH.carRub); touch(a, b); return { game: [seen(a), seen(b)], sum }; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const name of Object.keys(TASKS)) { const { game, other, by, most } = apart(name), say = (o) => `${o.s.toFixed(2)} m, ${o.n.toFixed(2)} m, ${(o.u * 3.6).toFixed(1)} km/h, ${(o.r * D).toFixed(1)} deg/s`; console.log(`${name}: ${say(game)} | second car ${say(other)}${by.some((v, i) => Math.abs(v) > most[i]) ? '  APART' : ''}`); }
  for (const share of [0.6, 0.9]) { const o = lapApart(share); console.log(`a lap with ${share * 100} % of the grip, ${o.windows} windows of 1 s, root mean square and most: ${['along', 'across', 'speed', 'turn'].map((k) => `${k} ${o[k].rms.toFixed(3)} (${o[k].most.toFixed(2)} at ${o[k].at.toFixed(0)})`).join(', ')}`); }
  const f = (v) => v.map((x) => x.toFixed(3)).join(' '); for (const d of [20, 60]) { const o = atBarrier(d); console.log(`barrier under ${d} degrees: ${f(o.game)} | on paper ${f(o.sum)}`); } for (const m of [1.67, 5]) { const o = atCorner(m); console.log(`nose into a rear corner, ${m} m/s more: ${o.game.map(f).join(' / ')} | on paper ${o.sum.map(f).join(' / ')}`); }
}
