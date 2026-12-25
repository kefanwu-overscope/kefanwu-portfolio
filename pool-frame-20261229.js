// Pool Sniper's own frame, sizes and motions (2026-12-29), shared by the package's builder and check (tools/pool-20261229/), the tour's rig and
// its live pictures. Lengths are millimetres. The launcher's frame: x along the cue, the tip towards -x; y across, the clear wall on the -y side
// towards the viewer and the motor on the +y side; z up from the cloth. What is from the CAD and what is not: tools/pool-20261229/README.md.
export const UNIT = 1 / 165.5; // model units to a millimetre
export const fromCad = ([X, Y, Z]) => [Y - 215, Z - 51.7, X]; // the CAD's axes: x up, y back along the cue, z across
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;

// ---- where everything stands in the CAD's pose ----
export const DRIVE = 0.9; // the latches, their pin and the drive stand this much further across than in the CAD, so that the two latches pass the cue base's web
export const RACK_ACROSS = -1.0; // and the rack sits between the latches and under the pinion
export const CUE = Object.freeze({ z: 21.1, tip: -213, base: -64, bar: -33, barRadius: 5, radius: 5 }); // its axis's height, tip, the base's front, the round cross bar
export const PIVOT = Object.freeze([1.1, 32.5]); // the latches' pin, x and z
export const PIN = Object.freeze([-38.9, 31]); // the latches' outer pins, in the trigger's slots
export const PINION = Object.freeze({ x: 148.7, z: 58, radius: 20, teeth: 20 }); // on one shaft with the large sprocket
export const MOTOR = Object.freeze({ x: 210.35, z: 63.75 });
export const IDLER = Object.freeze({ x: 184.1, radius: 8, cad: 91.75, loose: 87 });
// ---- how far each goes, from the CAD's pose ----
export const HOOK = 4.6; // the cue is this much further back than the rack when the hooks hold it: their back edge lies on the bar
export const REST = Object.freeze({ cue: -42.5, rack: -47.1 }); // latched, forward: the tubes nearly slack
export const FRONT = -43.4; // the cue base against the front plate
export const FULL = Object.freeze({ rack: 19.5, cue: 24.1 }); // the rack's end just short of the cover
export const STROKE = FULL.cue - REST.cue;

// ---- the hooks ----
// The profile that can meet the bar (from the CAD), about the pivot: the ramp in front, the tip, the back edge, the underside.
const HOOKED = [[-44.1, 35.8], [-43.7, 25.8], [-33.3, 14.2], [-33.45, 26.2], [-7.4, 27.2]].map(([x, z]) => [x - PIVOT[0], z - PIVOT[1]]);
const spin = ([x, z], a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]; // a > 0 lifts what is in front of the pivot
const gap = (angle, bar) => { // how far the bar's face is from the hook: negative when they meet
  let least = Infinity; const p = HOOKED.map((q) => spin(q, angle)), inside = p.reduce((odd, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return (z > bar[1]) !== (v > bar[1]) && bar[0] < (u - x) * (bar[1] - z) / (v - z) + x ? !odd : odd; }, false);
  for (let i = 0; i < p.length; i++) { const [x, z] = p[i], [u, v] = p[(i + 1) % p.length], s = clamp(((bar[0] - x) * (u - x) + (bar[1] - z) * (v - z)) / ((u - x) ** 2 + (v - z) ** 2), 0, 1); least = Math.min(least, Math.hypot(bar[0] - x - s * (u - x), bar[1] - z - s * (v - z))); }
  return (inside ? -least : least) - CUE.barRadius;
};
// The angle that just clears the bar, by how far the cue is behind the rack (cue - rack): 0 where the hooks lie down.
const FROM = -22, STEP = 0.25, CLEAR = Array.from({ length: 121 }, (unused, i) => { const bar = [CUE.bar + FROM + STEP * i - PIVOT[0], CUE.z - PIVOT[1]]; if (gap(0, bar) > -0.12) return 0; let a = 0, b = 0.6; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (gap(m, bar) > 0.05) b = m; else a = m; } return b; });
export const clearing = (behind) => { const k = (behind - FROM) / STEP; if (k < 0 || k >= CLEAR.length - 1) return 0; const i = Math.floor(k); return mix(CLEAR[i], CLEAR[i + 1], k - i); };
export const OPEN = Math.max(...CLEAR) + 0.02; // the hooks clear of the bar
export const liftOf = (angle) => spin([PIN[0] - PIVOT[0], PIN[1] - PIVOT[1]], angle)[1] - (PIN[1] - PIVOT[1]); // how high the trigger stands for it: the pins ride in its slots

// ---- the chain: 39 links of 8 mm round 14 and 28 teeth, its upper run held up by the idler ----
export const PITCH = 8, LINKS = 38, TEETH = Object.freeze({ motor: 14, rack: 28 });
const R = { motor: PITCH * TEETH.motor / 2 / Math.PI, rack: PITCH * TEETH.rack / 2 / Math.PI }, PRESS = IDLER.radius + 4.1; // the idler rolls on the plates' backs
const A = [PINION.x, PINION.z], B = [MOTOR.x, MOTOR.z], APART = Math.hypot(B[0] - A[0], B[1] - A[1]), WAY = Math.atan2(B[1] - A[1], B[0] - A[0]);
const polar = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], far = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const LOWER = WAY - Math.acos((R.rack - R.motor) / APART); // where the lower run's straight line touches both
const UPPER = WAY + Math.acos((R.rack - R.motor) / APART); // and the upper's, without the idler
const lengthOf = (p) => p.slice(1).reduce((s, q, i) => s + far(p[i], q), 0);
const arcTo = (c, r, a, b, n) => Array.from({ length: n + 1 }, (unused, i) => polar(c, r, a + (b - a) * i / n));
// The loop as points: from the motor's sprocket along the lower run to the large one, round it from below and behind, along the upper run and round the
// small one. `idler` is the height of the idler's middle.
function loop(idler) {
  const I = [IDLER.x, idler], free = [polar(A, R.rack, UPPER), polar(B, R.motor, UPPER)], under = mix(free[0][1], free[1][1], (I[0] - free[0][0]) / (free[1][0] - free[0][0])), touch = idler + PRESS / Math.abs(Math.sin(UPPER)) > under;
  let from = UPPER, to = UPPER, stretches = [free], arc = [];
  if (touch) { // (the idler stands inside the loop and holds the upper run up)
    const [d0, d1] = [far(A, I), far(I, B)], a = Math.atan2(I[1] - A[1], I[0] - A[0]) + Math.acos((R.rack - PRESS) / d0), b = Math.atan2(B[1] - I[1], B[0] - I[0]) + Math.acos((PRESS - R.motor) / d1); from = a; to = b;
    stretches = [[polar(A, R.rack, a), polar(I, PRESS, a)], [polar(I, PRESS, b), polar(B, R.motor, b)]]; arc = arcTo(I, PRESS, a, b, 10);
  }
  const straight = [polar(B, R.motor, LOWER), polar(A, R.rack, LOWER)]; let one1 = from; while (one1 > LOWER) one1 -= 2 * Math.PI; let two0 = to; while (two0 > LOWER) two0 -= 2 * Math.PI; while (two0 < LOWER) two0 += 2 * Math.PI;
  const one = arcTo(A, R.rack, LOWER, one1, 72), two = arcTo(B, R.motor, two0, LOWER, 48), upper = stretches.map(([p, q]) => Array.from({ length: 25 }, (unused, i) => [mix(p[0], q[0], i / 24), mix(p[1], q[1], i / 24)])), taken = [one, two, arc, ...upper].reduce((sum, part) => sum + lengthOf(part), 0), room = PITCH * LINKS - taken;
  // (what is left of the links hangs in the lower run, away from both wheels)
  const span = far(...straight), hung = (s) => Array.from({ length: 25 }, (unused, i) => { const u = i / 24, d = 4 * s * span * u * (1 - u); return [mix(straight[0][0], straight[1][0], u) + d * Math.cos(LOWER), mix(straight[0][1], straight[1][1], u) + d * Math.sin(LOWER)]; });
  let low = 0; if (span < room) { let high = 0.8; for (let k = 0; k < 40; k++) { const m = (low + high) / 2; if (lengthOf(hung(m)) < room) low = m; else high = m; } }
  const below = hung(low), points = [...below, ...one.slice(1), ...upper[0].slice(1), ...(touch ? [...arc.slice(1), ...upper[1].slice(1)] : []), ...two.slice(1)], run = [0]; for (let i = 1; i < points.length; i++) run.push(run[i - 1] + far(points[i - 1], points[i]));
  return { points, run, start: lengthOf(below), spare: room - span };
}
export const IDLER_SET = (() => { let low = 80, high = 108; for (let k = 0; k < 40; k++) { const m = (low + high) / 2; if (loop(m).spare < 0) high = m; else low = m; } return low - 0.02; })(); // the idler set: as high as the chain lets it
const kept = new Map();
export function chainLoop(idler) { const key = Math.round(idler * 200); if (!kept.has(key)) { if (kept.size > 400) kept.clear(); kept.set(key, loop(key / 200)); } return kept.get(key); }
// The pins' places, one a link and the first once more, for a turn of the large sprocket (radians about +y, as turnOf gives it).
export function chainPins(idler, turn) {
  const l = chainLoop(idler), all = l.run.at(-1), out = [];
  for (let i = 0; i <= LINKS; i++) { let d = l.start + all / LINKS * i + turn * R.rack; d = ((d % all) + all) % all; let a = 0, b = l.run.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (l.run[m] <= d) a = m; else b = m - 1; } const u = (d - l.run[a]) / (l.run[a + 1] - l.run[a] || 1); out.push([mix(l.points[a][0], l.points[a + 1][0], u), mix(l.points[a][1], l.points[a + 1][1], u)]); }
  return out;
}
// The angle (from +x towards +z) of a gap between two teeth of each sprocket in the CAD's pose: a pin lies in it.
const OVER = far(polar(B, R.motor, LOWER), polar(A, R.rack, LOWER)) / PITCH;
export const GAPS = Object.freeze({ rack: LOWER, motor: LOWER - (OVER - Math.round(OVER)) * PITCH / R.motor });
// The motor's sprocket goes with the chain as the idler takes the slack out of the lower run: radians about +y, none with the idler set.
export const slipOf = (idler) => Math.max(0, chainLoop(idler).start - chainLoop(IDLER_SET).start) / R.motor;
// How the drive turns when the rack goes `rack` mm back: about the +y axis, radians. The motor's sprocket turns twice as far, the same way.
export const TOOTH = -0.53; // (the rack's tooth stands this much in front of the pinion's gap in the CAD's pose)
export const turnOf = (rack) => -(rack + TOOTH) / PINION.radius;

// ---- the tubing: two pieces, each through a window of the cue base, both its ends in the front plate's holes ----
export const TUBE = Object.freeze({ radius: 2.3, levels: Object.freeze([[12.6, 9.8], [29.6, 32.3]]), window: -51.9, across: 8.6, holes: Object.freeze([9.1, 16.8]), plate: Object.freeze([-111.1, -107.9]), free: 92 });
// ---- the laser, and the ball in front ----
export const LASER = Object.freeze({ from: [-123.4, 0, 94], to: [-88, 0, 104] });
export const BALL = Object.freeze({ radius: 28.6 });
export const BALL_AT = CUE.tip + FRONT + 0.15 - Math.sqrt(BALL.radius ** 2 - (BALL.radius - CUE.z) ** 2); // it touches the tip when the cue is right forward
