// The AURA tour's weld (seven-tours-20261223): one TIG seam laid in the corner between a side plate of the wheel housing and its base, along the
// base's ear, with its torch, filler rod, arc, pool, the bead's ripples and heat colours, and what holds the plates meanwhile: a welding table,
// two strap clamps on the base and small tacks.
//
// The seam's drawing is steering's rack-mount weld (project-model-tour-steering-20261221.js, "the two TIG beats"), taken over for one longer seam;
// its reasons and references are written there and in tools/model-tour/README.md. Schematic: how the torch and the rod were held, the
// welding order, the table, the clamps, the tacks and the bead's look (no photograph shows the housing bare); the plates are the module's own.
// Everything stands in the package's frame with the housing the right way up; `by` (weldPose) carries it to where the housing lies.
import { ORIGIN, UNITS_PER_MM as MM } from './project-model-tour-aura-kit-20261223.js';

const at = (u, v, w) => [ORIGIN[0] - u * MM, ORIGIN[1] + v * MM, ORIGIN[2] + w * MM];
function rotateByQuaternion(point, q) {
  const [x, y, z] = point, [qx, qy, qz, qw] = q;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
}
function multiplyQuaternions(left, right) {
  const [x, y, z, w] = left, [a, b, c, d] = right;
  return [x * d + w * a + y * c - z * b, y * d + w * b + z * a - x * c, z * d + w * c + x * b - y * a, w * d - x * a - y * b - z * c];
}

const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vScale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vNorm = (a) => vScale(a, 1 / Math.hypot(a[0], a[1], a[2]));
const vLerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clampM = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const smoothM = (x) => { const k = clampM(x); return k * k * (3 - 2 * k); };
const DEG = Math.PI / 180;
function quatFromBasis(X, Y, Z) {
  const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2];
  const trace = m00 + m11 + m22;
  if (trace > 0) { const s = 0.5 / Math.sqrt(trace + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
  if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
}
const basisZ = (Z, hint) => { const z = vNorm(Z), x = vNorm(vCross(hint, z)); return quatFromBasis(x, vCross(z, x), z); };
function meshBuilder() {
  const position = [], index = [];
  const vertex = (p) => { position.push(p[0] * MM, p[1] * MM, p[2] * MM); return position.length / 3 - 1; };
  return {
    vertex, index,
    tri(a, b, c) { index.push(a, b, c); },
    quad(a, b, c, d) { const i = [a, b, c, d].map(vertex); index.push(i[0], i[1], i[2], i[0], i[2], i[3]); },
    count: () => position.length / 3,
    append(built) { const base = position.length / 3; for (const v of built.position) position.push(v); for (const i of built.index) index.push(base + i); },
    done: () => ({ position: new Float32Array(position), index: new Uint32Array(index) }),
  };
}
function addCylinder(m, radius, z0, z1, { segments = 32, x = 0, y = 0, tipRadius = radius, caps = true } = {}) {
  const ring = (r, z) => Array.from({ length: segments }, (unused, k) => { const a = 2 * Math.PI * k / segments; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; });
  const lower = ring(radius, z0), upper = ring(tipRadius, z1);
  const li = lower.map(m.vertex), ui = upper.map(m.vertex);
  for (let k = 0; k < segments; k++) { const n = (k + 1) % segments; m.tri(li[k], li[n], ui[n]); m.tri(li[k], ui[n], ui[k]); }
  if (!caps) return;
  for (const [points, z, flip] of [[lower, z0, true], [upper, z1, false]]) {
    if (z === z1 && tipRadius === 0) continue;
    const r0 = z === z0 ? radius : tipRadius;
    if (r0 === 0) continue;
    const centre = m.vertex([x, y, z]), ids = points.map(m.vertex);
    for (let k = 0; k < segments; k++) { const n = (k + 1) % segments; if (flip) m.tri(centre, ids[n], ids[k]); else m.tri(centre, ids[k], ids[n]); }
  }
}
function addTurned(m, profile, { segments = 48, x = 0, y = 0 } = {}) {
  for (let i = 0; i + 1 < profile.length; i++) {
    const [[z0, r0], [z1, r1]] = [profile[i], profile[i + 1]];
    if ((r0 === 0 && r1 === 0) || (z0 === z1 && r0 === r1)) continue;
    addCylinder(m, r0, z0, z1, { segments, x, y, tipRadius: r1, caps: false });
  }
}
const mapped = (m, f) => ({ vertex: (point) => m.vertex(f(point)), tri: m.tri, quad: (a, b, c, d) => m.quad(f(a), f(b), f(c), f(d)), count: m.count });
function painter(m, colour) {
  return (hex) => { const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); while (colour.length < m.count() * 3) colour.push(...c); };
}
const MOUNT_TORCH_COLOURS = Object.freeze({ cup: '#c9a69c', cupMid: '#b48f84', lip: '#7e675d', bore: '#2c2522', collet: '#4a3f30', ring: '#e6e2da', head: '#242527', cap: '#1e1f21',
  neck: '#29292b', handle: '#2b2c2e', rib: '#1d1e20', cable: '#303133' });
const MOUNT_TORCH = Object.freeze({ mouth: 6.5, handleAngle: 70 * DEG, neckAt: 37 });
function mountTorchGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour);
  addTurned(m, [[12.5, 0.85], [12.5, 4.75]], { segments: 32 }); paint(MOUNT_TORCH_COLOURS.collet);
  addTurned(m, [[12.5, 4.75], [7.1, 4.75]], { segments: 40 }); paint(MOUNT_TORCH_COLOURS.bore);
  addTurned(m, [[7.1, 4.75], [6.6, 5.05], [6.5, 5.55], [6.6, 6.05], [7.0, 6.4], [9, 6.75]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.lip);
  addTurned(m, [[9, 6.75], [13, 7.15]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.cupMid);
  addTurned(m, [[13, 7.15], [18, 7.6], [24, 7.95], [26.4, 8.05]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.cup);
  addTurned(m, [[26.4, 8.05], [26.4, 8.7], [26.7, 8.95], [28.3, 8.95], [28.6, 8.7], [28.6, 8.3]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.ring);
  addTurned(m, [[28.6, 8.3], [28.6, 9.2], [29.6, 9.75], [44, 9.75], [45.2, 9.3], [45.6, 6.6]], { segments: 48 }); paint(MOUNT_TORCH_COLOURS.head);
  addTurned(m, [[45.6, 6.6], [47.5, 6.6], [52, 6.3], [55, 5.6], [56.6, 4.2], [57.4, 2.2], [57.6, 0]], { segments: 40 }); paint(MOUNT_TORCH_COLOURS.cap);
  const a = MOUNT_TORCH.handleAngle, c = Math.cos(a), s = Math.sin(a);
  const side = mapped(m, ([x, y, z]) => [x, y * c + z * s, MOUNT_TORCH.neckAt - y * s + z * c]);
  addTurned(side, [[0, 0], [0, 6.1], [20, 6.1], [27, 6.6], [31, 8.3]], { segments: 32 }); paint(MOUNT_TORCH_COLOURS.neck);
  const ribs = [[31, 8.3]];
  for (let z = 33; z < 118; z += 5) ribs.push([z, 8.7], [z + 2.4, 8.7], [z + 2.8, 8.3], [z + 4.6, 8.3], [z + 5, 8.7]);
  ribs.push([120, 8.5], [124, 7.0]);
  addTurned(side, ribs, { segments: 32 }); paint(MOUNT_TORCH_COLOURS.handle);
  addTurned(side, [[124, 7.0], [130, 6.4], [210, 6.4], [210, 0]], { segments: 28 }); paint(MOUNT_TORCH_COLOURS.cable);
  return { ...m.done(), color: new Float32Array(colour) };
}
function mountTungstenGeometry() {
  const m = meshBuilder();
  addTurned(m, [[0, 0], [0.05, 0.1], [2.2, 0.8], [12.6, 0.8], [12.6, 0]], { segments: 18 });
  return m.done();
}
function mountArcGeometry() {
  const m = meshBuilder();
  m.quad([-3.6, 0, -0.6], [3.6, 0, -0.6], [3.6, 0, 2.5], [-3.6, 0, 2.5]);
  return m.done();
}
function glareGeometry() {
  const m = meshBuilder();
  m.quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]);
  return m.done();
}
const opAt = (v, k) => clampM(v - 1 - k);
const BEAD_STEPS = 160;
const ripple = (x, count) => 1 + 0.06 * Math.cos(2 * Math.PI * count * x);
// The seam that is shown being welded: the corner between the outer side plate's face and the underside of the base, along its ear. In the
// package's frame, the housing the right way up; `gap` runs out along the base from the plate's face, `down` away from the base along it.
const SEAM = Object.freeze({ from: at(39.7, 23.5, 159.63), to: at(39.7, -22.5, 159.63), gap: 1 });
const MOUNT_SEAMS = Object.freeze([SEAM]);
function beadIndex(section, seams, steps = BEAD_STEPS) {
  const index = [], K = section.length, per = steps * K + 2 * (K + 1);
  for (let j = 0; j < seams; j++) {
    const base = j * per;
    for (let i = 0; i < steps - 1; i++) for (let k = 0; k < K; k++) {
      const n = (k + 1) % K, a = base + i * K, b = a + K;
      index.push(a + k, a + n, b + k, a + n, b + n, b + k);
    }
    const capA = base + steps * K, capB = capA + K + 1;
    for (let k = 0; k < K; k++) { const n = (k + 1) % K; index.push(capA, capA + 1 + n, capA + 1 + k); index.push(capB, capB + 1 + k, capB + 1 + n); }
  }
  return new Uint32Array(index);
}
const mountFrame = (seam) => ({ t: vNorm(vSub(seam.to, seam.from)), gap: [-1, 0, 0], down: [0, 0, -1] });
const mountAt = (seam) => { const f = mountFrame(seam), L = Math.hypot(...vSub(seam.to, seam.from)); return (x, [w, d]) => vAdd(vAdd(vAdd(seam.from, vScale(f.t, x * L)), vScale(f.gap, w * MM)), vScale(f.down, d * MM)); };
const easeOf = (x) => x * x * x * (x * (x * 6 - 15) + 10);
function easeInverse(u) {
  if (!(u > 0)) return 0;
  if (u >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (easeOf(m) < u) lo = m; else hi = m; }
  return 0.5 * (lo + hi);
}
const steadyAt = (v, k) => easeInverse(opAt(v, k));
const pace = ({ from = 0.15, to = 0.9, speed = [[0, 1], [1, 1]], step = 0, dabs = null, least = Math.min(...speed.map((key) => key[1])) }) => {
  const sums = [0];
  for (let i = 1; i < speed.length; i++) sums.push(sums[i - 1] + (speed[i][0] - speed[i - 1][0]) * (speed[i][1] + speed[i - 1][1]) / 2);
  const total = sums.at(-1);
  const stepped = (x) => { if (!step) return x; const n = dabs(1) - dabs(0), rest = smoothM(Math.min(x, 1 - x) * n); return x - rest * step * Math.sin(2 * Math.PI * dabs(x)) / (2 * Math.PI * n); };
  const at = (q) => {
    if (q <= 0) return 0;
    if (q >= 1) return 1;
    let i = 1; while (q > speed[i][0]) i++;
    const [q0, a] = speed[i - 1], [q1, b] = speed[i], h = q - q0;
    return stepped((sums[i - 1] + a * h + (b - a) * h * h / (2 * (q1 - q0))) / total);
  };
  const rateAt = (q) => { let i = 1; while (i < speed.length - 1 && q > speed[i][0]) i++; const [q0, a] = speed[i - 1], [q1, b] = speed[i]; return (a + (b - a) * clampM((q - q0) / (q1 - q0))) / least; };
  const of = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (at(m) < x) lo = m; else hi = m; } return x <= 0 ? 0 : x >= 1 ? 1 : (lo + hi) / 2; };
  return Object.freeze({ from, to, x: (p) => at((p - from) / (to - from)), p: (x) => from + (to - from) * of(x), rate: (p) => rateAt((p - from) / (to - from)) });
};
// (a seam of 46 mm: the torch dwells as the pool forms, then moves on in small steps, a dab of the rod to each)
const WELD_PACE = Object.freeze({ mount: Object.freeze([pace({ from: 0.1, to: 0.94, speed: [[0, 0.7], [0.08, 1], [1, 1]], step: 0.4, dabs: (x) => dabCount('mount', 0, x) })]) });
const WELD_ORDER = Object.freeze({ mount: Object.freeze([0]) });
const weldUnitOf = (kind, k) => WELD_ORDER[kind].indexOf(k);
const steadyOn = (kind, v, k) => steadyAt(v, weldUnitOf(kind, k));
const weldLayAt = (kind, v, k) => WELD_PACE[kind][k].x(steadyOn(kind, v, k));
const mountLayAt = (v, k) => weldLayAt('mount', v, k);
const MOUNT_FINE = Object.freeze({ ripples: 36, bow: 0.9, depth: 0.075, swell: 0.1, warp: Object.freeze([0.16, 4, 0.1, 11]) });
const dabCount = (kind, k, x) => MOUNT_FINE.ripples * warpOf(k, x, MOUNT_FINE);
function dabAt(kind, k, x, p, late = 0) {
  const n = dabCount(kind, k, x) - late, away = Math.abs(n - Math.round(n)), steady = smoothM((WELD_PACE[kind][k].rate(p) - 1.8) / 1.4);
  return (away < 0.3 ? (1 - (away / 0.3) ** 2) ** 2 : 0) * (1 - steady) + 0.7 * steady;
}
const mirrored = (seam) => { const f = mountFrame(seam); return vDot(f.t, vCross(f.gap, f.down)) < 0; };
const MOUNT_TIP = Object.freeze([1.55, 1.55]);
// How the torch and the rod are held (schematic): the torch leaning back out of the corner and a little along the seam, its handle and the rod
// one to each side, so that neither stands before the pool in the picture. In the package's frame with the housing upright (it is welded upside down).
const HOLD = Object.freeze({ lean: vNorm([-0.5, 0.45, -0.74]), hand: vNorm([-0.2, 0.9, -0.3]), out: vNorm([-0.4, 0.55, -0.73]), rod: vNorm([-0.78, -0.5, -0.32]) });
const TIG = Object.freeze({
  mount: Object.freeze({ kind: 'mount', seams: MOUNT_SEAMS, corner: MOUNT_TIP, torch: 'mountTorch', at: (seam) => mountAt(seam), lean: () => HOLD.lean, hand: () => HOLD.hand, out: () => HOLD.out, rod: () => HOLD.rod, crosses: false,
    normal: (seam) => vNorm(vAdd(mountFrame(seam).gap, mountFrame(seam).down)) }),
});
const TORCH_FAR = 240, TORCH_ARC = 30, TORCH_STANDOFF = 9;
const cubic = (a, b, c, d, u) => { const w = 1 - u; return [0, 1, 2].map((i) => w * w * w * a[i] + 3 * w * w * u * b[i] + 3 * w * u * u * c[i] + u * u * u * d[i]); };
const torchOut = (u) => (u <= 0 ? 1 : u < 1 ? (1 - u) ** 3 : u < 2 ? (u - 1) ** 1.6 : 1);
const burnAt = (P, p) => (p > P.from && p < P.to ? Math.min(smoothM((p - P.from) / 0.02), smoothM((P.to - p) / 0.012)) : 0);
function mountTorchAt(v, reach, J = TIG.mount) {
  const seams = J.seams, corner = J.corner;
  const n = Math.min(seams.length - 1, Math.max(0, Math.floor(v - 1))), order = WELD_ORDER[J.kind], k = order[n];
  const P = WELD_PACE[J.kind][k], p = steadyAt(v, n), x = P.x(p);
  const arc = burnAt(P, p);
  const far = TORCH_FAR * torchOut(reach);
  const crossing = J.crosses !== false && ((n === 0 && p > P.to && v < 2) || (n === 1 && p < P.from && v >= 2));
  if (crossing) {
    const split = J.split ?? 0.4, s = n === 0 ? split * (p - P.to) / (1 - P.to) : split + (1 - split) * p / P.from, e = smoothM(s);
    const back = J.clear ? J.clear * smoothM(Math.min(1, s / 0.42)) * (1 - smoothM(Math.max(0, s - 0.42) / 0.58)) : 0;
    const first = seams[order[0]], second = seams[order[1]], lean0 = J.lean(first, 1, 0), lean1 = J.lean(second, 0, 0);
    const p0 = vAdd(J.at(first, 0)(1, corner), vScale(lean0, 2 * MM)), p3 = vAdd(J.at(second, 0)(0, corner), vScale(lean1, 2 * MM));
    const up0 = J.over ? J.over(first, 1) : lean0, up1 = J.over ? J.over(second, 0) : lean1, lift = (J.arc || TORCH_ARC) * MM;
    const position = cubic(p0, vAdd(p0, vScale(up0, lift)), vAdd(p3, vScale(up1, lift)), p3, e);
    const direction = vNorm(vAdd(vAdd(vScale(lean0, 1 - e), vScale(lean1, e)), vScale(J.swing || [0, 0, 0], 4 * e * (1 - e))));
    const n0 = J.normal(first, 1, 0), n1 = J.normal(second, 0, 0);
    const normal = vNorm(vAdd(vScale(n0, 1 - e), vScale(n1, e)));
    const out0 = J.out ? J.out(first) : direction, out1 = J.out ? J.out(second) : direction, hand0 = J.hand ? J.hand(first) : null, hand1 = J.hand ? J.hand(second) : null;
    return { position: vAdd(position, vAdd(vScale(direction, back * MM), vScale(vLerp(out0, out1, e), far * MM))), quaternion: basisZ(direction, [0, 0, 1]), opacity: 1, arc: 0, tip: vSub(position, vScale(direction, 2 * MM)),
      direction, normal, ...(hand0 ? { hand: vLerp(hand0, hand1, e) } : {}), k: order[e < 0.5 ? 0 : 1], n, p, x: e < 0.5 ? 1 : 0, far, crossing: true, cross: e, roll: 0 };
  }
  const roll = J.roll ? J.roll(v, k) : 0, tip = J.at(seams[k], roll)(x, corner), direction = J.lean(seams[k], x, roll);
  const lift = p < P.from ? 1 - smoothM(p / P.from) : p > P.to ? smoothM((p - P.to) / (1 - P.to)) : 0;
  const out = J.out ? J.out(seams[k]) : direction;
  const position = vAdd(tip, vAdd(vScale(direction, (2 + TORCH_STANDOFF * lift) * MM), vScale(out, far * MM)));
  return { position, quaternion: basisZ(direction, [0, 0, 1]), opacity: 1, arc, tip, direction, ...(J.hand ? { hand: J.hand(seams[k]) } : {}), k, n, p, x, far, lift: TORCH_STANDOFF * lift, lifted: (TORCH_STANDOFF * lift + far) * MM, roll,
    normal: J.normal(seams[k], x, roll) };
}
const CLOCK_STEP = 1 / 240, CLOCK_BACK = 20, CLOCK_STATIONS = 16, CLOCK_N = CLOCK_STATIONS + 1;
const clockCache = new WeakMap();
let PASS = null;
const passValue = (kind, k, n) => (PASS || (PASS = Object.fromEntries(Object.entries(WELD_PACE).map(([each, seams]) => [each, seams.map((P, j) => Array.from({ length: CLOCK_N }, (unused, i) => 1 + weldUnitOf(each, j) + easeOf(P.p(i / CLOCK_STATIONS))))]))))[kind][k][n];
function passTimes(pose, kind, seams) {
  const at = pose.channelsAt, t = pose.t;
  if (typeof at !== 'function' || !(t > 0)) return null;
  const read = (i) => at(i * CLOCK_STEP)?.[kind] || 0;
  let lo = Math.floor((t - CLOCK_BACK) / CLOCK_STEP), hi = Math.floor(t / CLOCK_STEP);
  if (!(read(hi) > 1) || read(lo) > 1) return null;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (read(mid) > 1) hi = mid; else lo = mid; }
  let laid = clockCache.get(at);
  if (!laid) clockCache.set(at, (laid = new Map()));
  const key = `${kind}:${hi}`;
  let times = laid.get(key);
  if (!times) {
    times = new Float64Array(seams * CLOCK_N).fill(Infinity);
    let previous = read(hi - 1);
    for (let j = hi, end = hi + Math.round(CLOCK_BACK / CLOCK_STEP); j <= end; j++) {
      const v = read(j);
      if (v < previous) break;
      for (let k = 0; k < seams; k++) for (let n = 0; n < CLOCK_N; n++) {
        const target = passValue(kind, k, n);
        if (previous < target && v >= target) times[k * CLOCK_N + n] = v - previous > 0.5 ? -COOLED : (j - 1 + (target - previous) / (v - previous)) * CLOCK_STEP;
      }
      previous = v;
      if (v >= 1 + seams) break;
    }
    laid.set(key, times);
    if (laid.size > 8) laid.delete(laid.keys().next().value);
  }
  return times;
}
const COOLED = 99;
function weldAges(pose, kind, seams) {
  const v = pose.channels?.[kind] || 0, ages = new Float32Array(seams * CLOCK_N).fill(-1);
  if (!(v > 1)) return ages;
  const times = pose.still ? null : passTimes(pose, kind, seams);
  for (let k = 0; k < seams; k++) for (let n = 0; n < CLOCK_N; n++) {
    const i = k * CLOCK_N + n, passed = v >= passValue(kind, k, n) - 1e-9;
    if (times) ages[i] = times[i] <= pose.t ? pose.t - times[i] : -1;
    else ages[i] = passed ? (pose.still ? COOLED : 2 * (steadyOn(kind, v, k) - steadyOn(kind, passValue(kind, k, n), k))) : -1;
  }
  return ages;
}
function ageAt(ages, k, x, front) {
  if (!(x <= front + 1e-9) || !(front > 0 || x <= 0)) return -1;
  const f = Math.min(CLOCK_STATIONS, Math.max(0, x * CLOCK_STATIONS)), n = Math.min(CLOCK_STATIONS - 1, Math.floor(f)), a = ages[k * CLOCK_N + n], b = ages[k * CLOCK_N + n + 1];
  if (a < 0) return front > 0 ? 0 : -1;
  if (b >= 0) return a + (b - a) * (f - n);
  const xn = n / CLOCK_STATIONS;
  return front > xn ? a * Math.max(0, front - x) / (front - xn) : 0;
}
const agesCache = new WeakMap();
function agesOf(pose, kind) {
  let ages = agesCache.get(pose);
  if (!ages) agesCache.set(pose, (ages = {}));
  return ages[kind] || (ages[kind] = weldAges(pose, kind, MOUNT_SEAMS.length));
}
const mountAges = (pose) => agesOf(pose, 'mount');
const WELD_COOL = Object.freeze({ glow: 1.6, oxide: Object.freeze([0.5, 1.7]), tint: Object.freeze([0.3, 1.25, 0.05]), done: 1.95 });
const weldCooling = (ages) => ages.some((age) => age >= 0 && age < WELD_COOL.done);
const glowOf = (age) => (age < 0 || age >= WELD_COOL.glow ? 0 : (0.52 * Math.exp(-age / 0.3) + 0.48 * (1 - age / WELD_COOL.glow)) * (1 - smoothM(age / WELD_COOL.glow)) ** 0.6);
const MOUNT_LEG = 3;
const MOUNT_STEPS = 420;
const BEAD_M = MOUNT_LEG / Math.SQRT2, BEAD_CROWN = 0.42, BEAD_SOFT = 0.45;
const MOUNT_BEAD_S = Object.freeze([-1.5, -1.3, -1.15, -1.04, -0.94, -0.8, -0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62, 0.8, 0.94, 1.04, 1.15, 1.3, 1.5]);
const softMax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k * k));
const warpOf = (k, x, fine) => {
  const w = fine.warp;
  if (!w) return x;
  return x + (w[0] * Math.sin(2 * Math.PI * (w[1] * x + chipRandom(560 + 13 * k, 1))) + w[2] * Math.sin(2 * Math.PI * (w[3] * x + chipRandom(560 + 13 * k, 2)))) / fine.ripples;
};
function rippleAt(k, x, s, fine = MOUNT_FINE, place = fine.ripples * warpOf(k, x, fine)) {
  const p = place + fine.bow * (1 - s * s), i = Math.floor(p), f = p - i;
  const height = (0.015 + 0.035 * chipRandom(510 + 37 * k, i)) * (fine.swell ?? 1), rim = fine.rim || 0.2;
  return { i, f, rise: height * (f < rim ? smoothM(f / rim) : 1 - smoothM((f - rim) / (1 - rim))) };
}
const BEAD_SINK = 0.16;
function beadPoint(s, M, crown, rise) {
  const m = s * M, q = 1 - s * s, a = Math.abs(s);
  const h = softMax(Math.abs(m), M + crown * q + rise * Math.max(0, q) ** 0.7, BEAD_SOFT) - (a > 1 ? BEAD_SINK * smoothM((a - 1) / 0.3) : 0);
  return [(h - m) / Math.SQRT2, (h + m) / Math.SQRT2];
}
const OXIDE = Object.freeze([[0, [0.84, 0.84, 0.84]], [0.22, [0.94, 0.82, 0.62]], [0.42, [0.84, 0.65, 0.49]], [0.6, [0.65, 0.56, 0.69]],
  [0.77, [0.52, 0.66, 0.94]], [1, [0.72, 0.72, 0.73]]].map(([q, k]) => Object.freeze([q, Object.freeze(k)])));
const TOE_GREY = Object.freeze([0.87, 0.855, 0.84]);
const WELD_OXIDE = Object.freeze({ base: 0.07, across: 0.66, ripple: 1, grey: 0.1, chroma: 1.1, bands: 0.08, wave: Object.freeze([0.06, 7]) }), MOUNT_OXIDE = WELD_OXIDE;
function oxideFinal(k, s, ripple, O = MOUNT_OXIDE) {
  const across = Math.min(1, s * s), crest = Math.cos(2 * Math.PI * ripple.f), band = Math.floor(ripple.i / (O.band ?? 4));
  const wave = O.wave ? O.wave[0] * Math.sin(2 * Math.PI * ripple.i / O.wave[1] + 1.9 * k) : 0;
  return Math.min(0.96, O.base + wave + O.across * across + (O.bands ?? 0.12) * (chipRandom(610 + 41 * k, band) - 0.5) + O.ripple * (0.04 * (chipRandom(640 + 41 * k, ripple.i) - 0.5) + (O.crest ?? 0.03) * crest) + (Math.abs(s) > 1 ? 0.25 : 0));
}
const MOUNT_SEAM_MM = Math.hypot(...vSub(MOUNT_SEAMS[0].to, MOUNT_SEAMS[0].from)) / MM;
const POOL_SHAPE = Object.freeze({
  mount: Object.freeze({ lead: 1.6, round: 2.6, slope: true, full: 1, plan: 0, cool: 0.55, freeze: Object.freeze([1.6, 3.0]), crown: 0.34, swell: 0.3, dish: 0.12, sink: Object.freeze([-0.3, -0.3]) }),
  weld: Object.freeze({ lead: 1.7, round: 2.0, plan: 0.8, tie: 1.6, freeze: Object.freeze([1.5, 2.8]), hump: 1.6, swell: 1.6, dish: 0.1, sink: Object.freeze([0.5, 7.2]) }),
});
const MOUNT_POOL_MM = 3.6;
const MOLTEN_AFTER = 0.6, POOL_SPOT = Object.freeze({ along: 0.9, across: 0.9, half: 1.8 });
const HOT_PEAK = 0.66;
const HOT_TAIL = Object.freeze({ from: 2.4, over: 2.3 });
const tailOf = (mm) => Math.exp(-Math.max(0, mm - HOT_TAIL.from) / HOT_TAIL.over), HOT_REACH = HOT_TAIL.from + 7 * HOT_TAIL.over;
const beadHeatOf = (age, s, mm = 0) => (age < 0 ? 0 : HOT_PEAK * tailOf(mm) * glowOf(age * (1 + 0.8 * Math.min(1, s * s))));
const beadCooledOf = (age) => smoothM(((age < 0 ? 0 : age) - WELD_COOL.oxide[0]) / (WELD_COOL.oxide[1] - WELD_COOL.oxide[0]));
const craterCools = (out, s, d) => 1 - 0.45 * Math.exp(-out / 0.45) + 1.1 * Math.min(1, out / 0.3) * Math.min(2.4, ((d - 0.5) / (d < 0.5 ? 0.95 : 2.2)) ** 2 + 1.2 * s * s);
const poolHeatOf = (age, s, d, liquid, arc, P = null, out = 0) => {
  if (out > 0) { age *= craterCools(out, s, d); arc = Math.max(arc, 0.95 * Math.exp(-out / 0.17)); }
  const solid = beadHeatOf(age, s, d) * (P?.cool && d < 0 ? 1 - P.cool * smoothM(-d / P.lead) : 1);
  if (!(liquid > 0)) return solid;
  const spot = arc * Math.exp(-((d / POOL_SPOT.along) ** 2) - ((s * POOL_SPOT.half) / POOL_SPOT.across) ** 2);
  return Math.max(solid, spot * liquid);
};
function beadColourInto(colour, c, q, s, cooled, grey = 0, chroma = 1) {
  const x = Math.max(0, Math.min(1, q)), S0 = STEEL_RGB[0], S1 = STEEL_RGB[1], S2 = STEEL_RGB[2], across = Math.abs(s);
  let i = 1;
  while (i < OXIDE.length - 1 && x > OXIDE[i][0]) i++;
  const from = OXIDE[i - 1], to = OXIDE[i], A = from[1], Z = to[1], u = smoothM((x - from[0]) / (to[0] - from[0]));
  let r = (A[0] + (Z[0] - A[0]) * u) * S0, g = (A[1] + (Z[1] - A[1]) * u) * S1, b = (A[2] + (Z[2] - A[2]) * u) * S2;
  const skirt = Math.min(1, Math.max(0, (across - 0.9) / 0.25));
  if (chroma !== 1) {
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / (0.2126 * S0 + 0.7152 * S1 + 0.0722 * S2), k = 1 + (chroma - 1) * (1 - smoothM((across - 0.7) / 0.3));
    r = Math.max(0, l * S0 + (r - l * S0) * k); g = Math.max(0, l * S1 + (g - l * S1) * k); b = Math.max(0, l * S2 + (b - l * S2) * k);
  }
  if (grey > 0) {
    const w = grey * cooled, l = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.78;
    r += (l * S0 / S1 - r) * w; g += (l * S1 / S1 - g) * w; b += (l * S2 / S1 - b) * w;
  }
  colour[c] = r + ((1 + (TOE_GREY[0] - 1) * cooled) * S0 - r) * skirt;
  colour[c + 1] = g + ((1 + (TOE_GREY[1] - 1) * cooled) * S1 - g) * skirt;
  colour[c + 2] = b + ((1 + (TOE_GREY[2] - 1) * cooled) * S2 - b) * skirt;
}
const arcOnSeam = (kind, v, k) => {
  const n = weldUnitOf(kind, k);
  if (Math.min(1, Math.max(0, Math.floor(v - 1))) !== n || !(v > 1 + n) || !(v < 2 + n)) return 0;
  return burnAt(WELD_PACE[kind][k], steadyOn(kind, v, k));
};
const BEAD_COORDS = 4;
const START_ROWS = 14, NOSE_ROWS = 34, NOSE_MM = 3.5;
const rowAt = (i, steps) => (i < START_ROWS ? (i * i) / START_ROWS : i) / (steps - 1);
function rowsTo(xf, steps, length) {
  const from = Math.max(0, xf - NOSE_MM / length); let first = 0;
  while (first < steps - 1 && rowAt(first, steps) < from) first++;
  const n = Math.min(NOSE_ROWS, steps - 1 - first);
  return (i) => (i < first ? rowAt(i, steps) : i >= first + n || !(n > 0) ? xf : xf - (xf - from) * (1 - (i - first) / n) ** 2);
}
const beadSurface = (B) => {
  const n = B.order(B.seams[0]).length, per = B.steps * n;
  let memo = null, fresh = null;
  const freshOf = (k) => (fresh ||= B.seams.map((seam) => { const colour = new Float32Array(3 * n); B.order(seam).forEach((s, j) => beadColourInto(colour, 3 * j, 0, s, 0, B.oxide.grey, B.oxide.chroma)); return colour; }))[k];
  const settled = (k, i) => {
    if (!memo) memo = B.seams.map(() => ({ has: new Uint8Array(B.steps), pos: new Float32Array(per * 3), coords: new Float32Array(per * BEAD_COORDS), q: new Float64Array(per), colour: new Float32Array(per * 3) }));
    const m = memo[k];
    if (m.has[i]) return m;
    const seam = B.seams[k], order = B.order(seam), x = rowAt(i, B.steps), sectionAt = beadSection(B, k, seam, 1)(x), along = warpOf(k + B.seed, x, B.fine) * B.length;
    order.forEach((s, j) => {
      const p = sectionAt(s), v = i * n + j, q = oxideFinal(k + B.seed, s, p.ripple, B.oxide);
      m.pos[3 * v] = p.point[0]; m.pos[3 * v + 1] = p.point[1]; m.pos[3 * v + 2] = p.point[2];
      m.coords[4 * v] = along; m.coords[4 * v + 1] = s; m.coords[4 * v + 2] = p.set; m.coords[4 * v + 3] = 0;
      m.q[v] = q; beadColourInto(m.colour, 3 * v, q * 1, s, 1, B.oxide.grey, B.oxide.chroma);
    });
    m.has[i] = 1;
    return m;
  };
  return function surface(pose, out, attributes = null) {
    const v = pose.channels?.[B.kind] || 0, ages = agesOf(pose, B.kind);
    const heat = attributes?.tourHeat?.array || null, colour = attributes?.color?.array || null;
    const coords = attributes?.tourBead?.array || null;
    let o = 0, h = 0, c = 0, b = 0;
    const put = (p) => { out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2]; };
    const mark = (along, s, p) => { if (coords) { coords[b++] = along; coords[b++] = s; coords[b++] = p.set; coords[b++] = p.liquid; } };
    const paint = (age, k, s, p, arc) => {
      if (heat) heat[h++] = poolHeatOf(age, s, p.d, p.liquid, arc, B.pool, arc > 0 || pose.still ? 0 : Math.max(0, frontAge_));
      if (colour) { const cooled = beadCooledOf(age); beadColourInto(colour, c, cooled > 0 ? oxideFinal(k + B.seed, s, p.ripple, B.oxide) * cooled : 0, s, cooled, B.oxide.grey, B.oxide.chroma); c += 3; }
    };
    let frontAge_ = 0;
    B.seams.forEach((seam, k) => {
      const amount = B.lay(v, k), order = B.order(seam);
      const frontAge = ageAt(ages, k, B.ageX(amount), B.ageX(amount)), molten = pose.still || !(amount > 0) ? 0 : 1 - smoothM(Math.max(0, frontAge) / MOLTEN_AFTER);
      frontAge_ = frontAge;
      const arc = pose.still ? 0 : arcOnSeam(B.kind, v, k), sectionOf = beadSection(B, k, seam, amount, molten, arc > 0 ? arc * dabAt(B.kind, k, amount, steadyOn(B.kind, v, k), 0.16) : 0);
      const xf = sectionOf.xf, rowOf = rowsTo(xf, B.steps, B.length);
      if (B.nose) B.nose[k] = xf >= 1 ? B.steps : Math.max(0, Math.floor((xf - 2.9 / B.length) * (B.steps - 1)));
      let front = -1;
      for (let i = 0; i < B.steps; i++) {
        const raw = rowOf(i);
        if (raw >= xf && front >= 0) {
          out.copyWithin(o, 3 * front, 3 * (front + n)); o += 3 * n;
          if (heat) { heat.copyWithin(h, front, front + n); h += n; }
          if (colour) { colour.copyWithin(c, 3 * front, 3 * (front + n)); c += 3 * n; }
          if (coords) { coords.copyWithin(b, BEAD_COORDS * front, BEAD_COORDS * (front + n)); b += BEAD_COORDS * n; }
          continue;
        }
        if (raw >= xf) front = o / 3;
        const x = Math.min(xf, raw), age = x > amount ? (amount > 0 ? Math.max(0, frontAge) : -1) : ageAt(ages, k, B.ageX(x), B.ageX(amount));
        if ((amount - x) * B.length >= MOUNT_POOL_MM) {
          const m = settled(k, i), from = i * n;
          out.set(m.pos.subarray(3 * from, 3 * (from + n)), o); o += 3 * n;
          if (coords) { coords.set(m.coords.subarray(BEAD_COORDS * from, BEAD_COORDS * (from + n)), b); b += BEAD_COORDS * n; }
          const cooled = beadCooledOf(age), mm = (amount - x) * B.length;
          if (heat) {
            if (age >= WELD_COOL.glow || mm > HOT_REACH) heat.fill(0, h, h + n);
            else for (let j = 0, out = arc > 0 || pose.still ? 0 : Math.max(0, frontAge); j < n; j++) heat[h + j] = beadHeatOf(out > 0 ? age * craterCools(out, order[j], mm) : age, order[j], mm);
            h += n;
          }
          if (colour) {
            if (cooled === 1) colour.set(m.colour.subarray(3 * from, 3 * (from + n)), c);
            else if (cooled === 0) colour.set(freshOf(k), c);
            else for (let j = 0; j < n; j++) beadColourInto(colour, c + 3 * j, m.q[from + j] * cooled, order[j], cooled, B.oxide.grey, B.oxide.chroma);
            c += 3 * n;
          }
          continue;
        }
        const at_ = sectionOf(x), along = warpOf(k + B.seed, x, B.fine) * B.length;
        for (const s of order) { const p = at_(s); put(p.point); paint(age, k, s, p, arc); mark(along, s, p); }
      }
      for (const x of [0, Math.min(xf, 1)]) {
        const age = x > amount ? (amount > 0 ? Math.max(0, frontAge) : -1) : ageAt(ages, k, B.ageX(x), B.ageX(amount)), at_ = sectionOf(x), ring = order.map((s) => at_(s)), along = warpOf(k + B.seed, x, B.fine) * B.length;
        const middle = ring[order.indexOf(0)];
        put(ring.reduce((sum, p) => vAdd(sum, vScale(p.point, 1 / order.length)), [0, 0, 0])); paint(age, k, 0, middle, arc); mark(along, 0, middle);
        ring.forEach((p, j) => { put(p.point); paint(age, k, 1, p, arc); mark(along, order[j], p); });
      }
    });
    return out;
  };
};
const startCap = (mm, round) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.max(0, mm) / round)) ** 2));
function beadSection(B, k, seam, amount, molten = 0, swell = 0) {
  const at = B.place(seam), P = B.pool, L = B.length;
  const lead = Math.min(P.lead, amount * L), xf = Math.min(1, amount + lead / L);
  const wave = (x) => 1 + 0.045 * Math.sin(2 * Math.PI * (1.3 * x + chipRandom(700 + k + B.seed, 1))) + 0.025 * Math.sin(2 * Math.PI * (3.7 * x + chipRandom(700 + k + B.seed, 2)));
  const section = (x) => {
    const d = (amount - x) * L, e = (xf - x) * L;
    const round = P.round;
    const noseAt = (s) => { const t = Math.min(1, Math.max(0, e - P.plan * Math.min(1, s * s)) / round), arc = Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)); return P.slope ? 1 - (1 - t) ** 2 + (arc - 1 + (1 - t) ** 2) * P.full : arc; };
    const dish = P.dish * (1 - smoothM(Math.abs(d - 0.3) / 1.5)), w0 = wave(x);
    const shape = B.section(x, w0), place = B.fine.ripples * warpOf(k + B.seed, x, B.fine);
    return (s) => {
      const freeze = P.freeze[0] + (P.freeze[1] - P.freeze[0]) * Math.max(0, 1 - s * s);
      const set = smoothM((d - freeze) / 1.1 + 0.5);
      const ripple = rippleAt(k + B.seed, x, s, B.fine, place);
      let point = shape(s, set, dish * (1 - 0.8 * swell), ripple.rise * set, swell, B.ends ? B.startReach(x, s) * noseAt(s) : 1);
      const drawnIn = (w, to) => { if (w < 1) point = [to[0] + (point[0] - to[0]) * w, to[1] + (point[1] - to[1]) * w]; };
      if (!B.ends) {
        if (B.startReach) {
          const w = B.startReach(x, s), under = 0.4 * (1 - w) * smoothM((Math.abs(s) - 0.62) / 0.38);
          drawnIn(w, P.sink); if (under) point = [point[0] - under, point[1] - under];
        }
        drawnIn(noseAt(s), P.sink);
      }
      const under = B.ends ? B.ends * Math.min(1, amount * L / 2) * (1 - B.startReach(x, s)) ** 2 / L : 0;
      return { point: at(x + under, point), ripple, set, liquid: (1 - set) * molten, d };
    };
  };
  section.xf = xf;
  return section;
}
const mountSection = (x, w0) => {
  const start = 0.72 + 0.28 * smoothM((x * MOUNT_SEAM_MM) / 2.2), M = BEAD_M * w0 * start, P = POOL_SHAPE.mount;
  return (s, set, dish, rise, swell = 0) => beadPoint(s, M, start * (P.crown + P.swell * swell + (BEAD_CROWN - P.crown - P.swell * swell) * set) - dish, rise);
};
const MOUNT_BEAD_SPEC = Object.freeze({ kind: 'mount', seams: MOUNT_SEAMS, place: (seam) => mountAt(seam), lay: (v, k) => mountLayAt(v, k), ageX: (x) => x,
  order: (seam) => (mirrored(seam) ? [...MOUNT_BEAD_S].reverse() : MOUNT_BEAD_S), steps: MOUNT_STEPS, length: MOUNT_SEAM_MM, half: BEAD_M, crown: BEAD_CROWN,
  startReach: (x, s) => startCap(x * MOUNT_SEAM_MM - 0.9 * Math.min(1, s * s), 2.0),
  fine: MOUNT_FINE, seed: 0, section: mountSection, pool: POOL_SHAPE.mount, oxide: MOUNT_OXIDE,
  toeNormal: (seam, x, s) => (s < 0 ? mountFrame(seam).down : mountFrame(seam).gap) });
const mountBeadSurface = beadSurface(MOUNT_BEAD_SPEC);
const TOE_BLEND = (a) => (a >= 1 ? 1 : 0);
function toeNormals(B) {
  let index = null, data = null, at = null;
  const build = () => {
    const n = B.order(B.seams[0]).length, per = B.steps * n + 2 * (n + 1), rows = [], where = [];
    B.seams.forEach((seam, k) => {
      const order = B.order(seam);
      for (let i = 0; i < B.steps; i++) {
        const x = rowAt(i, B.steps);
        order.forEach((s, j) => {
          const w = TOE_BLEND(Math.abs(s));
          if (!w || (B.ends && x * B.length < 2.9)) return;
          const v = B.toeNormal(seam, x, s), l = Math.hypot(v[0], v[1], v[2]);
          rows.push([k * per + i * n + j, w, v[0] / l, v[1] / l, v[2] / l]); where.push(k, i);
        });
      }
    });
    index = new Uint32Array(rows.map((r) => r[0])); data = new Float32Array(rows.flatMap((r) => r.slice(1))); at = new Uint16Array(where);
  };
  return (normal) => {
    if (!index) build();
    for (let r = 0; r < index.length; r++) {
      if (B.nose && at[2 * r + 1] >= B.nose[at[2 * r]]) continue;
      const o = 3 * index[r], q = 4 * r, w = data[q];
      if (w === 1) { normal[o] = data[q + 1]; normal[o + 1] = data[q + 2]; normal[o + 2] = data[q + 3]; continue; }
      const x = normal[o] + (data[q + 1] - normal[o]) * w, y = normal[o + 1] + (data[q + 2] - normal[o + 1]) * w, z = normal[o + 2] + (data[q + 3] - normal[o + 2]) * w;
      const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      normal[o] = x * scale; normal[o + 1] = y * scale; normal[o + 2] = z * scale;
    }
    return normal;
  };
}
const mountBeadNormals = toeNormals(MOUNT_BEAD_SPEC);
const mountBeadIndex = () => beadIndex(MOUNT_BEAD_S, MOUNT_SEAMS.length, MOUNT_STEPS);
const mountBeadKey = (pose) => {
  const v = Math.min(1 + MOUNT_SEAMS.length, pose.channels?.mount || 0);
  return v > 1 && !pose.still && weldCooling(mountAges(pose)) ? `${v},${pose.t}` : `${v},${pose.still ? 's' : ''}`;
};
const beadShape = (B) => (pose) => { const v = pose.channels?.[B.kind] || 0; return B.seams.map((seam, k) => { const amount = B.lay(v, k), arc = pose.still ? 0 : arcOnSeam(B.kind, v, k);
  return `${amount}:${arc > 0 ? arc * dabAt(B.kind, k, amount, steadyOn(B.kind, v, k), 0.16) : 0}`; }).join(); };
const mountBeadShape = beadShape(MOUNT_BEAD_SPEC);
const MOUNT_TINT_STOPS = Object.freeze([[0, [0.9, 0.89, 0.87], 0.5], [0.1, [0.82, 0.74, 0.66], 0.66], [0.18, [0.72, 0.77, 0.98], 0.7],
  [0.25, [0.9, 0.76, 0.92], 0.62], [0.34, [1.1, 0.86, 0.62], 0.76], [0.52, [1.16, 1.04, 0.72], 0.76], [0.72, [1.12, 1.06, 0.86], 0.5], [0.88, [1.04, 1.03, 0.97], 0.2], [1, [1, 1, 1], 0]]
  .map(([f, k, a]) => Object.freeze([f, Object.freeze(k), a])));
let tintLut = null;
const tintLutOf = () => tintLut || (tintLut = (() => {
  const xs = MOUNT_TINT_STOPS.map((stop) => stop[0]);
  const curves = [0, 1, 2].map((c) => monotoneCubic(xs, MOUNT_TINT_STOPS.map((stop) => stop[1][c]))).concat(monotoneCubic(xs, MOUNT_TINT_STOPS.map((stop) => stop[2])));
  return Object.freeze(Array.from({ length: 32 }, (u, i) => curves.map((curve) => Math.max(0, curve(i / 31)))).flat());
})());
const MOUNT_TINT_WIDTH = Object.freeze([10, 10]);
// (the renderer's weld surface has room for two seams; the second is far away and never laid)
const MOUNT_FIELD_SEAMS = Object.freeze([SEAM, { from: [90, 90, 90], to: [90, 91, 90] }].map((seam) => { const f = mountFrame(seam); return Object.freeze({ from: seam.from, to: seam.to, gap: f.gap, down: f.down }); }));
const MOUNT_EDGES = Object.freeze([1.2, 6.35, 0.42]);
function mountWeldField(pose) {
  const v = pose.channels?.mount || 0;
  const on = smoothM(v) * (1 - smoothM(v - (1 + MOUNT_SEAMS.length)));
  if (!(on > 0)) return null;
  return { kind: 'mount', on, seams: pose.mountBy ? MOUNT_FIELD_SEAMS.map((seam) => seamCarried(pose.mountBy, seam)) : MOUNT_FIELD_SEAMS, ages: Float32Array.from({ length: 2 * CLOCK_N }, (unused, i) => mountAges(pose)[i] ?? -1), front: [mountLayAt(v, 0), 0], stations: CLOCK_STATIONS, unit: MM,
    length: MOUNT_SEAM_MM, lut: tintLutOf(), width: MOUNT_TINT_WIDTH, legs: MOUNT_LEG, cool: WELD_COOL, edges: MOUNT_EDGES, seat: pose.mountBy ? carriedPlace(pose.mountBy, SEATED) : SEATED, own: [0, 1, 0] };
}
const ARC_DIM = 0.1;
function arcDim(pose, kind, seams) {
  const times = pose.still ? null : passTimes(pose, kind, seams);
  if (!times) return 0;
  let dim = 0;
  for (let k = 0; k < seams; k++) {
    const t0 = times[k * CLOCK_N], t1 = times[k * CLOCK_N + CLOCK_STATIONS];
    if (!(t0 <= pose.t + 0.05)) continue;
    dim = Math.max(dim, smoothM((pose.t - t0 + 0.06) / 0.35) * (1 - smoothM((pose.t - (Number.isFinite(t1) ? t1 : Infinity)) / 0.4)));
  }
  return ARC_DIM * dim;
}
function weldAt(c = {}) {
  for (const kind of ['mount']) {
    const v = c[kind] || 0;
    if (!(v > 0) && !((c.mountTorch || 0) > 0)) continue;
    const J = TIG[kind], seams = J.seams, along = J.at, corner = J.corner;
    const at = mountTorchAt(v, c[J.torch] ?? 1, J), seam = seams[at.k], place = along(seam, at.roll), e = 1e-3;
    const travel = vNorm(vSub(place(Math.min(1, at.x + e), corner), place(Math.max(0, at.x - e), corner)));
    const normal = at.normal;
    return { ...at, kind, v, seams, seam, travel, normal };
  }
  return null;
}
const arcFlicker = (t = 0) => 1 + 0.035 * Math.sin(2 * Math.PI * 7.3 * t) + 0.025 * Math.sin(2 * Math.PI * 12.7 * t + 1.3);
const ARC_LIGHT = Object.freeze({ color: Object.freeze([1.5, 1.08, 0.7]), weld: Object.freeze({ radius: 4, reach: 30, gain: 5, color: Object.freeze([1.08, 1.12, 1.24]) }),
  mount: Object.freeze({ radius: 4, reach: 30, gain: 5, color: Object.freeze([1.08, 1.12, 1.24]) }) });
const ARC_POOL_LIGHT = Object.freeze({ color: Object.freeze([1, 0.8, 0.56]), gain: 1.7, radius: 2.4, reach: 12 });
function arcOf(c, t = 0) {
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return null;
  const light = ARC_LIGHT[weld.kind];
  return { kind: weld.kind, position: vAdd(weld.tip, vScale(weld.direction, 0.7 * MM)), strength: weld.arc * (light.gain ? light.gain : arcFlicker(t)), unit: MM,
    radius: light.radius, reach: light.reach, color: light.color || ARC_LIGHT.color, level: weld.arc * arcFlicker(t),
    ...{ pool: { position: vAdd(weld.tip, vScale(weld.normal, 0.3 * MM)), strength: weld.arc * ARC_POOL_LIGHT.gain, color: ARC_POOL_LIGHT.color,
      radius: ARC_POOL_LIGHT.radius, reach: ARC_POOL_LIGHT.reach } } };
}
function arcEndsOf(pose) {
  const c = pose.channels || {}, weld = weldAt(c);
  if (!weld || !(weld.far < TORCH_FAR - 1e-6)) return null;
  let hot = weld.arc;
  if (!pose.still && hot < 1 && (weld.p > WELD_PACE[weld.kind][weld.k].to || weld.crossing)) {
    const ages = agesOf(pose, weld.kind), last = ages.filter((age, i) => i % CLOCK_N === CLOCK_STATIONS && age >= 0).reduce((least, age) => Math.min(least, age), Infinity);
    hot = Math.max(hot, Number.isFinite(last) ? Math.exp(-((last / 0.42) ** 1.4)) : 0);
  }
  const rod = kitRodPlace(c), out = rod.visible ? rotateByQuaternion([0, 0, 1], rod.quaternion) : null;
  const J = TIG[weld.kind], firstSeam = WELD_ORDER[weld.kind][0], at = weld.crossing ? J.at(J.seams[firstSeam], J.roll ? J.roll(weld.v, firstSeam) : 0)(1, J.corner) : weld.tip, glow = 0.9 * hot;
  const pool = hot > 0.01 ? { position: vAdd(at, vScale(weld.normal, 0.3 * MM)), strength: Math.max(weld.arc * ARC_POOL_LIGHT.gain, glow), color: vLerp([1, 0.36, 0.1], ARC_POOL_LIGHT.color, weld.arc), radius: ARC_POOL_LIGHT.radius, reach: ARC_POOL_LIGHT.reach } : null;
  return { foot: weld.tip, top: weld.position, hot, pool, unit: MM, rod: rod.visible ? { a: vAdd(rod.position, vScale(out, 0.8 * MM)), b: vAdd(rod.position, vScale(out, 40 * MM)), radius: ROD[weld.kind].radius } : null };
}
const onMount = (c) => (c.mount || 0) > 0 || (c.mountTorch || 0) > 0;
function mountTorchPlace(c) {
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.far < TORCH_FAR - 1e-6)) return { visible: false };
  const handle = weld.hand;
  return { visible: true, position: weld.position, quaternion: basisZ(weld.direction, handle) };
}
function mountArcPlace(c) {
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const w = Math.sqrt(weld.arc);
  return { visible: true, position: weld.tip, quaternion: weld.quaternion, scale: [w, w, 1] };
}
const GLARE_RADIUS = 3.4;
function mountGlarePlace(c) {
  if (!onMount(c)) return { visible: false };
  const weld = weldAt(c);
  if (!weld || !(weld.arc > 0.02)) return { visible: false };
  const r = GLARE_RADIUS * (0.55 + 0.45 * weld.arc);
  return { visible: true, position: vAdd(weld.tip, vScale(weld.direction, 1.1 * MM)), quaternion: [0, 0, 0, 1], scale: [r, r, r] };
}
const ROD = Object.freeze({ weld: Object.freeze({ radius: 0.8, length: [46, 32], rise: 0.1, every: 1 }), mount: Object.freeze({ radius: 0.8, length: [50, 35], rise: -0.1, every: 1, away: 2.6 }),
  angle: 20 * DEG, lead: 1.15, rise: 0.6 });
const rodAxisOf = (weld) => TIG[weld.kind].rod(weld.seam);
function fillerRodAt(c = {}) {
  const weld = weldAt(c);
  if (!weld || !(weld.opacity > 0)) return null;
  if (!(weld.far < TORCH_FAR - 1e-6)) return null;
  const size = ROD[weld.kind];
  const axis = rodAxisOf(weld);
  const dab = weld.crossing ? 0 : weld.arc * dabAt(weld.kind, weld.k, weld.x, weld.p);
  const end = weld.crossing ? 1 - weld.cross : smoothM((weld.x - 0.86) / 0.1), back = 2.6 * (1 - dab) + 8 * (1 - weld.arc) + 4 * end;
  let tip = vAdd(vAdd(vAdd(weld.tip, vScale(weld.travel, ROD.lead * MM)), vScale(weld.normal, ((size.rise ?? ROD.rise) + 1.5 * end) * MM)), vScale(axis, back * MM));
  const off = weld.normal;
  tip = vAdd(tip, vAdd(vScale(off, 0.5 * (weld.lift || 0) * MM), vScale(axis, (size.away ?? 1.3) * (weld.far || 0) * MM)));
  const used = weld.seams.reduce((sum, seam, k) => sum + weldLayAt(weld.kind, weld.v, k), 0) / weld.seams.length;
  return { kind: weld.kind, tip, axis, normal: weld.normal, length: size.length[0] + (size.length[1] - size.length[0]) * used, radius: size.radius,
    heat: weld.arc * (0.45 + 0.5 * dab), opacity: 1, dab, used };
}
const ROD_SEGMENTS = 12, ROD_RINGS = Object.freeze([[0, 0], [0.12, 0.5], [0.32, 0.82], [0.6, 0.97], [0.9, 1], [1.6, 1], [3, 1], [-0.3, 1], [0, 0.85]]);
const ROD_VERTICES = ROD_RINGS.length * ROD_SEGMENTS + 1;
function rodIndex() {
  const index = [], n = ROD_SEGMENTS;
  for (let i = 0; i + 1 < ROD_RINGS.length; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + (k + 1) % n;
    index.push(a, b, b + n, a, b + n, a + n);
  }
  const cap = ROD_RINGS.length * n, last = (ROD_RINGS.length - 1) * n;
  for (let k = 0; k < n; k++) index.push(cap, last + k, last + (k + 1) % n);
  return new Uint32Array(index);
}
function rodPositions(pose, out, attributes = null) {
  const rod = fillerRodAt(pose.channels || {}), heat = attributes?.tourHeat?.array;
  if (!rod) { out.fill(0); if (heat) heat.fill(0); return out; }
  const b1 = vNorm(vCross(rod.axis, rod.normal)), b2 = vCross(rod.axis, b1);
  const ball = 0.2 * rod.heat, warm = 2.5;
  let o = 0, h = 0;
  ROD_RINGS.forEach(([z0, f], i) => {
    const z = i >= ROD_RINGS.length - 2 ? rod.length + z0 : z0, r = rod.radius * f * (1 + (z < 1.2 ? ball * Math.sin(Math.PI * Math.min(1, z / 1.2)) * 1.6 : 0));
    const centre = vAdd(rod.tip, vScale(rod.axis, z * MM));
    for (let k = 0; k < ROD_SEGMENTS; k++) {
      const a = 2 * Math.PI * k / ROD_SEGMENTS, p = vAdd(centre, vAdd(vScale(b1, r * Math.cos(a) * MM), vScale(b2, r * Math.sin(a) * MM)));
      out[o++] = p[0]; out[o++] = p[1]; out[o++] = p[2];
      if (heat) heat[h++] = z < warm ? rod.heat * (1 - z / warm) ** 1.6 : 0;
    }
  });
  const end = vAdd(rod.tip, vScale(rod.axis, rod.length * MM));
  out[o++] = end[0]; out[o++] = end[1]; out[o++] = end[2];
  if (heat) heat[h++] = 0;
  return out;
}
function rodPlace(c) {
  const rod = fillerRodAt(c);
  return rod ? { visible: true } : { visible: false };
}
function monotoneCubic(xs, ys) {
  const n = xs.length, h = [], delta = [], m = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) { h.push(xs[i + 1] - xs[i]); delta.push((ys[i + 1] - ys[i]) / h[i]); }
  m[0] = delta[0]; m[n - 1] = delta[n - 2];
  for (let i = 1; i + 1 < n; i++) m[i] = delta[i - 1] * delta[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / delta[i - 1] + (h[i] + 2 * h[i - 1]) / delta[i]);
  for (let i = 0; i + 1 < n; i++) if (delta[i] === 0) { m[i] = 0; m[i + 1] = 0; }
  return (x) => {
    const i = Math.max(0, Math.min(n - 2, xs.findIndex((value, j) => j + 1 < n && x <= xs[j + 1] + 1e-12)));
    const t = Math.max(0, Math.min(1, (x - xs[i]) / h[i])), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}
const beadPlace = (kind, seams) => (c) => {
  const v = c[kind] || 0;
  if (!(v > 1)) return { visible: false };
  const fade = 1 - smoothM(v - (1 + seams));
  return fade > 0 ? { visible: true, opacity: fade } : { visible: false };
};
function chipRandom(j, stream) {
  let h = Math.imul(j | 0, 374761393) ^ Math.imul(stream | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// (paler and duller than steering's plate, and neutral: as the page's photograph of the cut plates has them)
const TOUR_STEEL = Object.freeze({ color: Object.freeze([0.338, 0.338, 0.335]), roughness: 0.58, metalness: 0.68, envMapIntensity: 1 });
const STEEL_RGB = Object.freeze(Array.isArray(TOUR_STEEL.color) ? [...TOUR_STEEL.color] : [TOUR_STEEL.color, TOUR_STEEL.color, TOUR_STEEL.color]);
const TOUR_PLATE = Object.freeze({ unit: MM, size: 20, mottle: 0.13, roughness: 0.06, grain: 0.012, fine: true });
const ROD_MATERIAL = Object.freeze({ color: '#b98d5f', roughness: 0.36, metalness: 0.85, heat: true, arcLit: true });
const MOUNT_BEAD_MATERIAL = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.58, metalness: 0.85, heat: true, heatGain: 2.0, arcLit: true, receiveShadow: true,
  bead: Object.freeze({ ripples: MOUNT_FINE.ripples, length: MOUNT_SEAM_MM, bow: MOUNT_FINE.bow, depth: MOUNT_FINE.depth, fill: Object.freeze([0.34, 0.66]), unit: MM }) });
const MOUNT_ARC_MATERIAL = Object.freeze({ color: '#c9dcff', basic: true, additive: true, transparent: true, toneMapped: false, side: 'double', beam: 0.55, beamFoot: Object.freeze([-0.5 * MM, 0.35 * MM]), overlay: true });
const MOUNT_GLARE = Object.freeze({ halo: 9, core: 60, haloColour: Object.freeze([0.3, 0.32, 0.37]), coreColour: Object.freeze([0.2, 0.2, 0.21]) });
const MOUNT_GLARE_MATERIAL = Object.freeze({ color: '#ffffff', basic: true, additive: true, transparent: true, toneMapped: false, overlay: true, billboard: MOUNT_GLARE });
const MOUNT_TORCH_MATERIAL = Object.freeze({ color: '#ffffff', roughness: 0.48, metalness: 0, vertexColors: true, arcLit: true });
const TUNGSTEN_MATERIAL = Object.freeze({ color: '#a4a8ad', roughness: 0.32, metalness: 1, arcLit: true });
const ROD_OUT = 240;
function kitRodPlace(c) {
  const rod = fillerRodAt(c), weld = weldAt(c);
  if (!rod) return { visible: false };
  let position = rod.tip, axis = rod.axis;
  if (weld.crossing) {
    const k = weld.k, J = TIG[weld.kind], start = weld.n > 0 && weld.cross >= 0.5, tip = J.at(J.seams[k], 0)(start ? 0 : 1, J.corner), out = ROD_OUT * smoothM(start ? (1 - weld.cross) / 0.14 : weld.cross / 0.2);
    if (out >= ROD_OUT) return { visible: false };
    position = vAdd(tip, vScale(axis, (3 + out) * MM));
  }
  return { visible: true, position, quaternion: basisZ(axis, [0.31, 0.2, 0.93]) };
}
const KIT_BODY = Object.freeze({ scale: 0.72, back: 3 });
const KIT_LOOK = Object.freeze({ key: 'tour-torch-compact', vertex: [['#include <beginnormal_vertex>', `#include <beginnormal_vertex>
	vec3 torchAt = position / 64.0; float torchR = length(torchAt.xy);
	bool torchHandle = torchR > 11.1 && torchAt.z > 55.0 && torchAt.y > 6.0;
	if (torchHandle) objectNormal = vec3(torchAt.xy / torchR, 0.0);`], ['#include <begin_vertex>', `#include <begin_vertex>
	if (torchHandle) { transformed.xy = torchAt.xy / torchR * 11.0 * 64.0; transformed.z = 64.0 * (75.3 + (torchAt.z - 0.36 * (torchAt.y - 11.0) - 75.3) * 11.0 / torchR); }
	if (torchAt.z > 113.0 && !torchHandle) transformed.z = 64.0 * (113.0 + 0.14 * (torchAt.z - 113.0));`]],
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float torchL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.385, 0.36), 0.85 * (1.0 - smoothstep(0.03, 0.2, torchL)));`]] });
function kitTorchPlace(c) {
  const at = mountTorchPlace(c);
  if (!at.visible) return at;
  return { ...at, position: vAdd(at.position, rotateByQuaternion([0, 0, KIT_BODY.back * MM], at.quaternion)), scale: [KIT_BODY.scale, KIT_BODY.scale, KIT_BODY.scale] };
}
const carriedPoint = (by, point) => vAdd(vAdd(by.about, rotateByQuaternion(vSub(point, by.about), by.turn)), by.shift);
const carriedPlace = (by, placed) => ({ ...placed, position: carriedPoint(by, placed.position), quaternion: multiplyQuaternions(by.turn, placed.quaternion) });
const seamCarried = (by, seam) => (by ? { from: carriedPoint(by, seam.from), to: carriedPoint(by, seam.to), gap: rotateByQuaternion(seam.gap, by.turn), down: rotateByQuaternion(seam.down, by.turn) } : seam);
const SEATED = Object.freeze({ position: Object.freeze([0, 0, 0]), quaternion: Object.freeze([0, 0, 0, 1]) });

// ---- what the page's tour uses ----
// Channels: `mount` 1 to 2 the seam is laid, 2 to 3 it goes (the painted part takes its place); `mountTorch` 0 to 1 torch and rod come in, 1 to 2
// they leave; `stand` how far the side plates stand (the tour's own); `tacks` 0 to 1 the tacks, one after another; `bench` 0 to 1 table and clamps.
// The plates, each the same hot-rolled steel with the mill's dark skin on its faces and bright cut edges, so that they read as the separate pieces they are.
const PIECE = (tone, face, run) => Object.freeze({ unit: MM, tone, cut: 1.1, depth: 0.2, run, face });
export const WELD_LOOKS = Object.freeze([
  ['Bare: Housing base with its ear', 0.5, [0, 0, 1], [0, 1, 0]], ['Bare: Housing side, motor side', 0.6, [1, 0, 0], [0, 0, 1]],
  ['Bare: Housing side, outer', 0.6, [1, 0, 0], [0, 0, 1]], ['Bare: Housing cross bar', 0.55, [0, 1, 0], [1, 0, 0]],
].map(([name, tone, face, run]) => Object.freeze({ name: `bare plate, ${name.slice(6)}`, parts: [name], ...TOUR_STEEL, plate: TOUR_PLATE, weld: true, own: PIECE(tone, face, run) })));

const carriedOf = (move) => ({ turn: move.q, about: [0, 0, 0], shift: move.p });
// What the weld adds to a pose: `move` takes the upright housing to where it lies.
export function weldPose(pose, move) {
  const c = pose.channels, by = carriedOf(move);
  pose.mountBy = by; pose.weldMove = by;
  const arc = arcOf(c, pose.still ? 0 : pose.t), ends = pose.still ? null : arcEndsOf(pose), there = (point) => carriedPoint(by, point);
  pose.arc = arc && { ...arc, position: there(arc.position), pool: { ...arc.pool, position: there(arc.pool.position) } };
  pose.arcEnds = ends && { ...ends, foot: there(ends.foot), top: there(ends.top), pool: ends.pool && { ...ends.pool, position: there(ends.pool.position) }, rod: ends.rod && { ...ends.rod, a: there(ends.rod.a), b: there(ends.rod.b) } };
  const shut = smoothM(((c.stand ?? 1) - 0.86) / 0.14), field = mountWeldField({ ...pose, channels: c });
  if (field) { field.own = [1, shut, smoothM((shut - 0.9) / 0.1)]; pose.weldField = field; pose.weldFields = [field]; pose.arcDim = arcDim(pose, 'mount', MOUNT_SEAMS.length); }
  return Boolean(field) && !pose.still && weldCooling(mountAges(pose));
}
// The pool, for a view that follows it.
export const poolAt = (pose) => { const weld = weldAt(pose?.channels || {}); return weld && pose.weldMove ? carriedPoint(pose.weldMove, weld.tip) : null; };

// Small solids for the table and the clamps: a plate of any convex outline with its edges broken, z0 to z1 (mm).
function slab(m, outline, z0, z1, bevel = 0.8) {
  const n = outline.length, inset = (d) => outline.map((p, i) => { const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e), lf = Math.hypot(...f);
    const n0 = [-e[1] / le, e[0] / le], n1 = [-f[1] / lf, f[0] / lf], k = 1 + n0[0] * n1[0] + n0[1] * n1[1]; return [p[0] + d * (n0[0] + n1[0]) / k, p[1] + d * (n0[1] + n1[1]) / k]; });
  const inner = inset(bevel), rings = [[inner, z0], [outline, z0 + bevel], [outline, z1 - bevel], [inner, z1]];
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [A, a] = rings[r], [B, b] = rings[r + 1]; m.quad([...A[i], a], [...A[j], a], [...B[j], b], [...B[i], b]); }
  for (const [ring, z, up] of [[inner, z0, false], [inner, z1, true]]) { const ids = ring.map(([x, y]) => m.vertex([x, y, z])); for (let i = 1; i + 1 < n; i++) if (up) m.tri(ids[0], ids[i], ids[i + 1]); else m.tri(ids[0], ids[i + 1], ids[i]); }
}
const box = (x0, y0, x1, y1, r = 0, steps = 6) => (r ? [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, a]) => Array.from({ length: steps + 1 }, (unused, k) => { const t = (a + 90 * k / steps) * DEG; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }))
  : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const hexagon = (x, y, r) => Array.from({ length: 6 }, (unused, k) => [x + r * Math.cos(k * Math.PI / 3), y + r * Math.sin(k * Math.PI / 3)]);
// The table's top, 12 mm thick, a hand's breadth larger than the plates on it; in [-u, v, w] of the module, its top at `top`.
const TABLE = Object.freeze({ x0: -128, x1: 104, y0: -122, y1: 126, top: 11.9, thick: 12 });
function tableGeometry() {
  const m = meshBuilder(); slab(m, box(TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 9), TABLE.top - TABLE.thick, TABLE.top, 1.2); return m.done();
}
// Two strap clamps: a strap with one end on the base's edge and the other on a block of the same height, a stud and a nut between them. [x, y of the
// base's edge, the way the strap points out]; the housing lies upside down, so its base's front is at -v.
const PLATE_MM = 6.35, CLAMPS = Object.freeze([[5, -76.2, -1], [5, 89.7, 1]]);
function clampGeometry(k) {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), top = 12, level = top + PLATE_MM;
  for (const [x, edge, way] of [CLAMPS[k]]) {
    const y = (d) => edge + way * d, span = (a, b) => [Math.min(y(a), y(b)), Math.max(y(a), y(b))];
    const [b0, b1] = span(20, 31), [s0, s1] = span(-9, 32);
    slab(m, box(x - 9, b0, x + 9, b1, 1.5, 3), top, level, 0.4); paint('#5b6066');
    slab(m, box(x - 9, s0, x + 9, s1, 4, 4), level + 0.02, level + 8, 0.7); paint('#3f4347');
    addCylinder(m, 3.9, top, level + 19, { segments: 28, x, y: y(9) }); paint('#8d9196');
    addCylinder(m, 8.6, level + 8, level + 9.6, { segments: 36, x, y: y(9) }); paint('#8d9196');
    slab(m, hexagon(x, y(9), 7.5), level + 9.6, level + 16, 0.6); paint('#5b6066');
  }
  return { ...m.done(), color: new Float32Array(colour) };
}
// The tacks: a small round of weld in the corner under each side plate's foot, where a tab ends, and at both ends of the seam to come (which runs over
// them). In the upright housing's frame: [u, v, the way out of the corner], w the base's underside.
export const TACKS = Object.freeze([[39.7, 22.2, 1], [-51.1 + 6.35, 18, 1], [39.7 - 6.35, -46, -1], [39.7, -21.2, 1], [-51.1 + 6.35, -58, 1]]);
function tacksGeometry() {
  const m = meshBuilder(), colour = [], paint = painter(m, colour), n = 14;
  for (const [u, v, s] of TACKS) {
    // (a low dome lying in the corner: a ball of 1.75 mm, its middle a little out of it, longer along the plates)
    const o = [-u - s * 0.5, v, 159.63 - 0.5], ring = (k) => Array.from({ length: n }, (unused, i) => { const a = 2 * Math.PI * i / n, b = Math.PI * k / 8 - Math.PI / 2; return [o[0] + 1.75 * Math.cos(b) * Math.cos(a), o[1] + 2.6 * Math.cos(b) * Math.sin(a), o[2] + 1.75 * Math.sin(b)]; });
    const rows = Array.from({ length: 9 }, (unused, k) => ring(k).map(m.vertex));
    for (let k = 0; k < 8; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.tri(rows[k][i], rows[k][j], rows[k + 1][j]); m.tri(rows[k][i], rows[k + 1][j], rows[k + 1][i]); }
    paint('#7f7e7b');
  }
  return { ...m.done(), color: new Float32Array(colour) };
}
const MODULE = Object.freeze({ position: at(0, 0, 0), quaternion: Object.freeze([0, 0, 0, 1]) });
const benchPlace = (c) => { const on = c.bench || 0; return on > 0.001 ? { visible: true, position: vAdd(MODULE.position, [0, 0, -(1 - on) * 160 * MM]), quaternion: MODULE.quaternion, opacity: smoothM(on / 0.6) } : { visible: false }; };
export const WELD_PARTS = Object.freeze([
  Object.freeze({ name: 'Welding table', material: { color: '#a9adb1', roughness: 0.55, metalness: 0.35 }, dissolve: true, build: tableGeometry, place: benchPlace }),
  // (`clamped`: each comes in along the table from its own side, and down onto the base's edge; and goes the same way)
  ...CLAMPS.map(([, , way], k) => Object.freeze({ name: `Welding clamp ${k + 1}`, material: { color: '#ffffff', vertexColors: true, roughness: 0.45, metalness: 0.5 }, dissolve: true, build: () => clampGeometry(k),
    place: (c) => { const at = benchPlace(c), off = 1 - (c.clamped || 0); return at.visible && off < 0.999 ? { ...at, position: vAdd(at.position, [0, way * 30 * smoothM((off - 0.2) / 0.8) * MM, 14 * smoothM(off / 0.3) * MM]), opacity: at.opacity * (1 - smoothM((off - 0.4) / 0.6)) } : { visible: false }; } })),
  Object.freeze({ name: 'Weld tacks', carried: true, material: { color: '#ffffff', vertexColors: true, roughness: 0.42, metalness: 0.7, arcLit: true }, build: tacksGeometry, shadow: false,
    place: (c) => { const on = c.tacks || 0; return on > 0.01 ? { visible: true, ...MODULE, opacity: 1 } : { visible: false }; } }),
  Object.freeze({ name: 'Weld bead being laid', carried: true, unlined: true, shadow: false, material: MOUNT_BEAD_MATERIAL, vertices: (MOUNT_STEPS * MOUNT_BEAD_S.length + 2 * (MOUNT_BEAD_S.length + 1)) * MOUNT_SEAMS.length, index: mountBeadIndex,
    colors: () => new Float32Array((MOUNT_STEPS * MOUNT_BEAD_S.length + 2 * (MOUNT_BEAD_S.length + 1)) * MOUNT_SEAMS.length * 3).fill(STEEL_RGB[1]), colorsMove: true, beadCoords: 4,
    positions: (pose, out, attributes) => mountBeadSurface(pose, out, attributes), normals: mountBeadNormals, changed: mountBeadKey, shape: mountBeadShape, place: beadPlace('mount', MOUNT_SEAMS.length) }),
  Object.freeze({ name: 'Torch', carried: true, material: MOUNT_TORCH_MATERIAL, build: mountTorchGeometry, place: kitTorchPlace }),
  Object.freeze({ name: 'Torch tungsten', carried: true, material: TUNGSTEN_MATERIAL, shadow: false, build: mountTungstenGeometry, place: mountTorchPlace }),
  Object.freeze({ name: 'Arc', carried: true, material: MOUNT_ARC_MATERIAL, shadow: false, renderOrder: 6, build: mountArcGeometry, place: mountArcPlace }),
  Object.freeze({ name: 'Arc glare', carried: true, material: MOUNT_GLARE_MATERIAL, shadow: false, renderOrder: 9, build: glareGeometry, place: mountGlarePlace }),
  Object.freeze({ name: 'Filler rod', carried: true, material: ROD_MATERIAL, shadow: false, vertices: ROD_VERTICES, index: rodIndex, positions: rodPositions, changed: (pose) => `${pose.channels?.mount || 0},${pose.channels?.mountTorch || 0}`, place: rodPlace }),
]);
// The torch, its tungsten and the rod as a loaded file (steering's, a plain one); without it the page's own weld on.
export const WELD_KIT = Object.freeze({
  files: Object.freeze({ weld: Object.freeze({ file: 'weld.glb.gz', scale: MM }) }),
  parts: Object.freeze([
    Object.freeze({ name: 'Loaded torch', carried: true, file: 'weld', node: 'torch', replaces: ['Torch'], place: kitTorchPlace, cast: false, material: { arcLit: true, shader: KIT_LOOK }, fades: false }),
    Object.freeze({ name: 'Loaded torch tungsten', carried: true, file: 'weld', node: 'torch-tungsten', replaces: ['Torch tungsten'], place: mountTorchPlace, cast: false, material: { arcLit: true, arcHeated: { at: 'top', reach: 1.6, gain: 3.4 } }, fades: false }),
    Object.freeze({ name: 'Loaded filler rod', carried: true, file: 'weld', node: 'filler-rod', replaces: ['Filler rod'], place: kitRodPlace, cast: false, material: { arcLit: true, arcHeated: { at: 'foot', reach: 1.9, gain: 2.6 } }, fades: false }),
  ]),
});
// A carried part's place, from its place on the upright housing.
export const carriedTo = (pose, placed) => (pose.weldMove && placed.position ? carriedPlace(pose.weldMove, placed) : pose.weldMove ? { ...placed, position: pose.weldMove.shift, quaternion: pose.weldMove.turn } : placed);
