// The shapes of the race pair's car: a formula-student style open-wheel car of our own, in metres, at rest, drawn by code.
// Nothing here is taken from a real team's car. How it moves: race-car.js. What it is made of: race-material.js (LOOK).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Build, brick, clamp, curve, eased, foil, lerp, matrix, range, sectionPoint, sectionSteps, smooth } from './race-geometry.js';
import { LOOK as L } from './race-material.js';

export const CAR = Object.freeze({ wheelbase: 1.6, front: 0.8, rear: -0.8, trackFront: 1.2, trackRear: 1.17, tyreRadius: 0.2025, tyreWidth: 0.198, length: [-1.27, 1.52], height: 1.17, width: 1.4 });
// The hard points of the left side. low, high: the two places on the body and the ball joint; push: on the lower arm; rocker: its
// pivot, its axis, where the push rod and the damper meet it, and the damper's fixed end; tie: steering (front) or toe (rear) link.
export const POINTS = Object.freeze({
  front: { wheel: [0.6, 0.2025, 0.8], low: [[0.183, 0.115, 0.93], [0.224, 0.115, 0.66], [0.53, 0.125, 0.805]], high: [[0.208, 0.27, 0.92], [0.252, 0.27, 0.66], [0.512, 0.285, 0.79]], push: [0.492, 0.142, 0.8],
    rocker: { pivot: [0.128, 0.545, 0.8], axis: [0.10, 0.97, 0.22], rod: [0.183, 0.545, 0.797], damper: [0.128, 0.559, 0.743], fixed: [0.120, 0.618, 0.490] }, tie: [[0.215, 0.165, 0.70], [0.525, 0.165, 0.705]] },
  rear: { wheel: [0.585, 0.2025, -0.8], low: [[0.232, 0.12, -0.66], [0.186, 0.13, -0.95], [0.515, 0.12, -0.8]], high: [[0.262, 0.30, -0.66], [0.206, 0.30, -0.94], [0.5, 0.29, -0.81]], push: [0.480, 0.137, -0.8],
    rocker: { pivot: [0.112, 0.600, -0.8], axis: [0.10, 0.93, -0.34], rod: [0.167, 0.598, -0.80], damper: [0.112, 0.622, -0.747], fixed: [0.120, 0.735, -0.505] }, tie: [[0.178, 0.16, -1.02], [0.5, 0.16, -0.905]] },
});
export const HAND_WHEEL = Object.freeze({ at: [0, 0.572, 0.075], tilt: 0.33 }); // turned about X so that its face looks up at the driver
export const SHOULDER = [0.178, 0.660, -0.262], HEAD = [0, 0.918, -0.258];

const V3 = (a) => new THREE.Vector3(...a);
// How finely things are drawn: 2 for close views, 1 for the view from behind the car, 0 for the shape that only throws the shadow.
let LOD = 2; const levelOf = (fine) => (LOD = fine === 0 ? 0 : fine ? 2 : 1);
const box = (x, y, z, r, steps = 2) => LOD === 0 || (LOD === 1 && Math.max(x, y, z) < 0.05) ? new THREE.BoxGeometry(x, y, z) : Math.max(x, y, z) < 0.05 || r < 0.002 ? brick(x, y, z, r) : new RoundedBoxGeometry(x, y, z, LOD === 2 ? steps : 1, r);
// The lines of the body, nose to tail: z, then x and y of the shut line, the side's crease, the floor's edge and the top's edge, and the top edge's radius.
const LINES = [
  [1.39, 0.109, 0.232, 0.116, 0.194, 0.090, 0.1395, 0.078, 0.2795, 0.050], [1.29, 0.132, 0.258, 0.141, 0.203, 0.107, 0.120, 0.092, 0.325, 0.050], [1.16, 0.154, 0.286, 0.164, 0.211, 0.127, 0.101, 0.111, 0.376, 0.045],
  [1.00, 0.177, 0.319, 0.190, 0.218, 0.150, 0.083, 0.131, 0.432, 0.046], [0.80, 0.206, 0.362, 0.224, 0.228, 0.177, 0.064, 0.157, 0.498, 0.050], [0.55, 0.239, 0.414, 0.268, 0.244, 0.208, 0.053, 0.186, 0.563, 0.054],
  [0.24, 0.277, 0.471, 0.311, 0.264, 0.238, 0.048, 0.215, 0.630, 0.056], [-0.10, 0.292, 0.497, 0.327, 0.270, 0.250, 0.046, 0.225, 0.66, 0.056], [-0.425, 0.290, 0.516, 0.322, 0.270, 0.250, 0.046, 0.225, 0.68, 0.056],
];
const lines = curve(LINES.map((r) => -r[0]), LINES.map((r) => r.slice(1))), lineAt = (z) => { const [xs, ys, xc, yc, xb, yb, xt, yt, rt] = lines(-z); return { xs, ys, xc, yc, xb, yb, xt, yt, rt }; };
const NOSE = 1.39, ROUND = 0.036, REACH = 0.074;
// The nose's end: the body runs on as it was going while it is drawn in along a quarter of an ellipse; a slightly domed face shuts it.
function nosed(section, zs) {
  const s0 = section(NOSE), sb = section(NOSE - 0.02), out = [], at = (w, k, dz) => { const z = REACH * Math.sin(w), on = lineAt(NOSE), of = lineAt(NOSE - 0.02), go = (c) => on[c] + (on[c] - of[c]) / 0.02 * z, d = ROUND * (1 - Math.cos(w)), hx = go('xc'), hy = (go('yt') - go('yb')) / 2, cy = (go('yt') + go('yb')) / 2, fx = (hx - d) / hx * k, fy = (hy - d) / hy * k; out.push({ z: NOSE + z + dz, s: s0.map((v, c) => { const q = v + (v - sb[c]) / 0.02 * z; return c % 4 === 0 ? q * fx : c % 4 === 1 ? cy + (q - cy) * fy : c % 4 === 2 ? Math.max(0, q * fx) : v * fx; }) }); };
  at(Math.PI / 2, 0.012, 0.005); at(Math.PI / 2, 0.55, 0.0032); for (const a of [82, 66, 50, 34, 18]) at(a * Math.PI / 180, 1, 0); return [...out, ...zs.map((z) => ({ z, s: section(z) }))];
}
const tubSection = (z) => { const l = lineAt(z); return [l.xs - 0.011, l.ys - 0.0015, 0, 0, l.xs, l.ys - 0.0015, 0.0025, 0.004, l.xc, l.yc, 0.010, 0.007, l.xb, l.yb, 0.026, 0.002]; };
const topSection = (z) => { const l = lineAt(z); return [l.xs - 0.013, l.ys + 0.0015, 0, 0, l.xs - 0.0006, l.ys + 0.0015, 0.0025, 0.006, l.xt, l.yt, l.rt, 0.020]; };
const TAIL = [ // z: floor edge, crease, side, top edge, its radius
  [-0.442, 0.236, 0.058, 0.302, 0.262, 0.286, 0.480, 0.205, 0.700, 0.055], [-0.60, 0.224, 0.070, 0.284, 0.256, 0.262, 0.452, 0.178, 0.652, 0.055], [-0.80, 0.200, 0.092, 0.244, 0.252, 0.216, 0.398, 0.142, 0.558, 0.05], [-1.00, 0.172, 0.120, 0.198, 0.250, 0.172, 0.352, 0.112, 0.462, 0.042], [-1.11, 0.155, 0.138, 0.176, 0.248, 0.152, 0.330, 0.100, 0.420, 0.036],
];
const tailLines = curve(TAIL.map((r) => -r[0]), TAIL.map((r) => r.slice(1))), tailSection = (z, d = 0) => { const [xb, yb, xc, yc, xs, ys, xt, yt, rt] = tailLines(-z); return [xb - d, yb + d, 0.02, 0.002, xc - d, yc, 0.012, 0.006, xs - d, ys, 0.05, 0.004, xt - d, yt - d, rt, 0.018]; };
// Where the skin of the body is at a height y beside a place z: the x of its left side.
export function skinX(y, z) { const s = z > -0.43 ? tubSection(z) : tailSection(z), q = [0, 0]; let last = null, x = 0; for (const v of sectionSteps(s.length / 4, false, 6, 6)) { sectionPoint(s, v, false, q); if (last && (last[1] - y) * (q[1] - y) <= 0 && last[1] !== q[1]) x = Math.max(x, lerp(last[0], q[0], (y - last[1]) / (q[1] - last[1]))); last = [...q]; } return x; }
// the tail's last section drawn in by d all round
const tailEnd = (d) => { const s = tailSection(-1.11), t = tailLines(1.11), hx = t[2], top = t[7], low = t[1], cy = (top + low) / 2, hy = (top - low) / 2, fx = (hx - d) / hx, fy = (hy - d) / hy; return s.map((v, c) => c % 4 === 0 ? v * fx : c % 4 === 1 ? cy + (v - cy) * fy : v * fx); };
export const topOf = (z) => (z > 0.24 ? lineAt(z).yt : z < -0.442 ? tailLines(-z)[7] : 0.5) + 0.018;

export function wingElement(b, { chord, angle, lead, x0, x1, thick = 0.13, camber = 0.07, span = 10, around = 26, shape = null }) {
  const f = foil(thick, camber), q = [0, 0], at = (u, v, out) => { const x = lerp(x0, x1, u), k = shape ? shape(x) : null, c = k?.chord ?? chord, a = k?.angle ?? angle, y0 = k?.y ?? lead[0], z0 = k?.z ?? lead[1]; f(v, q); out[0] = x; out[1] = y0 + c * (q[0] * Math.sin(a) + q[1] * Math.cos(a)); out[2] = z0 - c * (q[0] * Math.cos(a) - q[1] * Math.sin(a)); return out; };
  const vs = range(around).map((t) => { const s = 2 * t - 1; return 0.5 + 0.5 * Math.sign(s) * Math.pow(Math.abs(s), 1.35); }); b.grid(at, range(span), vs, { away: [(x0 + x1) / 2, lead[0] + chord * 0.4 * Math.sin(angle) - camber * chord * 0.5, lead[1] - chord * 0.45], ev: 1e-3 });
  const c = [0, 0, 0], tail = (u, v, out) => { at(u, 0, c); const y0 = c[1], z0 = c[2]; at(u, 1, c); out[0] = c[0]; out[1] = lerp(y0, c[1], v); out[2] = lerp(z0, c[2], v); return out; }; b.grid(tail, [0, 1], [0, 1], { away: [(x0 + x1) / 2, lead[0], lead[1]] }); return at;
}
// Four corners of a plate standing along the car: its outline as [z, y, radius] and its middle x.
const upright = (b, outline, x, t, options) => b.plate(outline, t, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(x, 0, 0), options);
const across = (b, outline, z, t, options) => b.plate(outline, t, matrix({ at: [0, 0, z] }), options);
const flatwise = (b, outline, y, t, options) => b.plate(outline, t, new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)).setPosition(0, y, 0), options);
const bolt = (b, at, axis, r = 0.006, look = L.steel) => { if (!LOD) return; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), V3(axis).normalize()), m = new THREE.Matrix4().compose(V3(at), q, new THREE.Vector3(1, 1, 1)), before = b.at; b.use(look).place(before ? before.clone().multiply(m) : m).turned(LOD === 2 && r > 0.004 ? [[-0.001, r * 1.25], [r * 0.28, r * 1.25, true], [r * 0.28, r * 0.92], [r * 0.85, r * 0.92], [r, r * 0.76, true], [r, r * 0.42, true], [r * 0.45, r * 0.38], [r * 0.45, 0.0001]] : [[-0.001, r * 1.1], [r * 0.8, r * 0.95, true], [r * 0.8, 0.0001]], { sides: LOD === 2 ? (r > 0.0055 ? 12 : 8) : 7 }).place(before); };

export function buildBody(fine = true) {
  const level = levelOf(fine), b = new Build(), arcs = [1, 3, 5][level], flats = [1, 3, 6][level], per = [1, 3, 6][level]; fine = level === 2;
  // --- the tub and the cover over the driver's legs, parted along a real gap
  const zs = [NOSE, 1.29, 1.16, 1.0, 0.8, 0.55, 0.24], tubZ = nosed(tubSection, [...zs, 0.092, 0.068, 0.045, -0.12, -0.425]), topZ = nosed(topSection, zs);
  const caps = Array(7).fill(level || 1), tubPer = [...caps, ...Array(zs.length - 1).fill(per), ...(level === 2 ? [2, 1, 1, 2, 4] : level ? [1, 1, 1, 1, 2] : [1, 1, 1, 1, 1])];
  b.use(L.paint).loft(tubZ, { mirror: true, arcs, flats, per: tubPer, span: [0, 4.5] }); b.loft(tubZ, { mirror: true, arcs, flats, per: tubPer, span: [9.5, 14] });
  b.use(L.carbon).loft(tubZ, { mirror: true, arcs, flats, per: tubPer, span: [4.5, 9.5] });
  b.use(L.paint).loft(topZ, { mirror: true, arcs: [1, 4, 7][level], flats, per: [...caps, ...Array(zs.length - 1).fill(per)] });
  if (level) b.use(L.shut).loft(nosed((z) => { const l = lineAt(z); return [l.xs - 0.0085, l.ys - 0.006, 0, 0, l.xs - 0.0085, l.ys + 0.006, 0, 0]; }, zs).slice(1).map(({ z, s }) => ({ z: z - 0.004, s })), { mirror: true, arcs: 1, flats: 1, per: [...caps.slice(1), ...Array(zs.length - 1).fill(per)], away: [0, 0.1, 0.7] });
  // the inside of the tub, the dash, and the cowl's rounded edge
  if (level) b.use(L.carbonDark).loft([0.236, 0.1, -0.1, -0.425].map((z) => ({ z, s: tubSection(z).slice(4) })), { mirror: true, arcs: 3, flats: 3, per: 2, offset: -0.0085, toward: true });
  const cowl = b.loft([{ z: 0.2405, s: topSection(0.24) }, { z: 0.232, s: topSection(0.24) }], { mirror: true, arcs: 5, flats: 6, per: 1, offset: -0.0015 }).edge(0), dash = cowl.map(([x, y]) => [x * 0.955, y - 0.012 - 0.035 * (y - 0.47), 0.206]);
  if (level) b.use(L.foam).tube(cowl.filter((unused, k) => k > 2 && k < cowl.length - 3 && k % 2 === 0).map(([x, y]) => [x * 0.985, y - 0.006, 0.234]), 0.0085, { sides: 8, along: 30 });
  b.use(L.dark).lid(cowl.map(([x, y]) => [x * 0.996, y - 0.001, 0.229]), [0, 0, -1]); // nothing to be seen past the dash
  b.use(L.carbonMatt).lid(dash, [0, 0, -1]); b.use(L.powder).tube([[0.246, 0.30, 0.18], [0.236, 0.47, 0.18], [0.186, 0.592, 0.18], [-0.186, 0.592, 0.18], [-0.236, 0.47, 0.18], [-0.246, 0.30, 0.18]], 0.0127, { straight: true, bend: 0.07, along: [10, 18, 30][level], sides: [5, 7, 10][level] });
  b.mirrored(() => { const rim = range(16, 0.234, -0.42).map((z) => { const l = lineAt(z); return [l.xs - 0.007, l.ys + 0.003, z]; }); if (level) b.use(L.foam).tube(rim, 0.0095, { sides: fine ? 10 : 6, along: fine ? 26 : 12, flat: [1, 0.85] }); });
  // --- firewall, main hoop with its braces, harness bar, head rest
  b.use(L.carbonMatt); across(b, [[-0.268, 0.06, 0.03], [0.268, 0.06, 0.03], [0.283, 0.50, 0.03], [0.206, 0.705, 0.06], [-0.206, 0.705, 0.06], [-0.283, 0.50, 0.03]], -0.432, 0.006);
  b.use(L.powder).tube([[0.262, 0.07, -0.405], [0.272, 0.50, -0.408], [0.236, 0.90, -0.418], [0.112, 1.137, -0.43], [-0.112, 1.137, -0.43], [-0.236, 0.90, -0.418], [-0.272, 0.50, -0.408], [-0.262, 0.07, -0.405]], 0.0145, { straight: true, bend: 0.12, along: [18, 32, 72][level], sides: [6, 9, 14][level] });
  b.mirrored(() => { b.tube([[0.190, 1.02, -0.43], [0.156, 0.476, -1.0]], 0.0125, { sides: [5, 8, 12][level] }); b.add(box(0.034, 0.03, 0.05, 0.004), matrix({ at: [0.155, 0.468, -1.0], turn: [0.5, 0, 0] })); });
  b.tube([[-0.262, 0.612, -0.412], [0.262, 0.612, -0.412]], 0.0125, { sides: [5, 7, 10][level] });
  b.use(L.foam).add(box(0.215, 0.165, 0.05, 0.022, 4), matrix({ at: [0, 0.918, -0.392], turn: [-0.05, 0, 0] })); b.use(L.carbonMatt).add(box(0.19, 0.14, 0.014, 0.005), matrix({ at: [0, 0.918, -0.422] })); b.use(L.powder); b.mirrored(() => b.tube([[0.07, 0.918, -0.424], [0.13, 0.91, -0.424], [0.233, 0.905, -0.42]], 0.007, { sides: [4, 5, 8][level] }));
  // --- the closed rear cover
  const tz = [-0.4405, -0.442, -0.446, -0.60, -0.80, -1.0, -1.11], tail = tz.map((z, k) => ({ z, s: tailSection(Math.min(z, -0.442), k === 0 ? 0.007 : k === 1 ? 0.0018 : 0) })); for (const [dz, d] of [[0.008, 0.002], [0.0135, 0.007], [0.016, 0.014]]) tail.push({ z: -1.11 - dz, s: tailEnd(d) });
  const tailPer = [1, level || 1, per, per, per, per, level || 1, level || 1, level || 1]; b.use(L.paint).loft(tail, { mirror: true, closed: true, arcs, flats, per: tailPer, span: [3.0, 13.0] }); b.use(L.carbon).loft(tail, { mirror: true, closed: true, arcs, flats, per: tailPer, span: [13.0, 16] }); b.loft(tail, { mirror: true, closed: true, arcs, flats, per: tailPer, span: [0, 3.0] });
  { const s = new Build(); s.use(L.carbon); const e = s.loft([{ z: -1.1235, s: tailEnd(0.0125) }, { z: -1.13, s: tailEnd(0.0125) }], { mirror: true, closed: true, arcs, flats, per: 1 }); b.use(L.carbonMatt).lid(e.edge(0).slice(0, -1), [0, 0, -1]); }
  // --- fasteners along the shut lines
  for (const z of [1.28, 1.04, 0.72, 0.42]) b.mirrored(() => { const l = lineAt(z); bolt(b, [l.xs - 0.0055 + 0.001, l.ys + 0.017, z], [0.93, 0.28, 0], 0.0062, L.titanium); });
  for (const z of [-0.50, -0.72, -0.96]) b.mirrored(() => { const t = tailLines(-z); bolt(b, [t[4] + 0.0035, t[5] - 0.030, z], [0.985, 0.10, 0], 0.0062, L.titanium); });
  // --- side pods: a duct with a rounded lip, a core inside it, an open end behind
  const pod = (z, xi, yb, xo, y1, y2, r = 0.05) => ({ z, c: [[xi, yb, 0.02], [xo - 0.030, yb, 0.035], [xo, lerp(yb, y2, 0.42), 0.09], [xo - 0.028, y2, r], [xi, y1, 0.02]] });
  const podSection = ({ c }, d = 0) => { const m = c.length, out = []; for (let k = 0; k < m; k++) { const [x, y, r] = c[k], a = c[(k + m - 1) % m], e = c[(k + 1) % m], n1 = norm(y - a[1], a[0] - x), n2 = norm(e[1] - y, x - e[0]), den = 1 + n1[0] * n2[0] + n1[1] * n2[1]; out.push(x - d * (n1[0] + n2[0]) / den, y - d * (n1[1] + n2[1]) / den, Math.max(r - d, 0.006), k === 2 || k === 1 ? 0.004 : k === 3 ? 0.006 : 0); } return out; };
  const P = [pod(0.055, 0.312, 0.178, 0.545, 0.462, 0.432, 0.055), pod(-0.05, 0.296, 0.118, 0.592, 0.472, 0.434, 0.06), pod(-0.22, 0.29, 0.078, 0.604, 0.468, 0.414, 0.06), pod(-0.40, 0.284, 0.074, 0.572, 0.450, 0.384, 0.055), pod(-0.56, 0.262, 0.086, 0.462, 0.416, 0.340, 0.05), pod(-0.67, 0.245, 0.100, 0.375, 0.380, 0.305, 0.045)];
  const duct = pod(-0.05, 0.313, 0.118, 0.592, 0.472, 0.434, 0.06); // as P[1], with its inner wall clear of the tub's side
  b.mirrored(() => {
    const lip = 0.0085, front = P[0], back = P.at(-1), st = [{ z: -0.16, s: podSection(duct, 0.018) }, { z: 0.03, s: podSection(front, 0.018) }]; for (const a of [0, 36, 72, 108, 144, 180]) { const w = a * Math.PI / 180; st.push({ z: front.z + lip * Math.sin(w), s: podSection(front, lip + lip * Math.cos(w)) }); }
    for (const p of P.slice(1)) st.push({ z: p.z, s: podSection(p) }); for (const [dz, d] of [[0.004, 0.0025], [0.0035, 0.007], [-0.03, 0.009], [-0.10, 0.012]]) st.push({ z: back.z - dz, s: podSection(back, d) });
    const pp = [level || 1, level || 1, 1, 1, 1, 1, 1, per, per, per, per, per, 1, 1, 1, level || 1], lidOf = (section) => sectionSteps(section.length / 4, true, level + 1, 1).slice(0, -1).map((v) => sectionPoint(section, v, true, [0, 0])), share = (a, z) => ({ closed: true, arcs: arcs + 1, flats: [1, 3, 5][level], per: pp, span: a, away: [0.44, 0.26, -0.3] }); b.use(L.paint).loft(st, share([5.0, 9.0])); b.use(L.carbon).loft(st, share([0, 5.0])); b.use(L.carbonDark).loft(st, share([9.0, 10]));
    // the core: rows of flat tubes and what lies between them
    b.use(L.dark).lid(lidOf(podSection(duct, 0.019)).map(([x, y]) => [x, y, -0.158]), [0, 0, 1]); b.use(L.fins); const rows = [0, 9, 17][level]; const mouth = lidOf(podSection(duct, 0.021)), across2 = (y) => { let lo = Infinity, hi = -Infinity; mouth.forEach((p, k) => { const q = mouth[(k + 1) % mouth.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1])); lo = Math.min(lo, x); hi = Math.max(hi, x); } }); return [lo, hi]; }; for (let k = 0; k < rows; k++) { const y = 0.146 + 0.0165 * k * 16 / (rows - 1), [lo, hi] = across2(y); if (hi > lo) b.add(new THREE.BoxGeometry(hi - lo, 0.0045, 0.022), matrix({ at: [(lo + hi) / 2, y, -0.146] })); }
    b.use(L.dark).lid(lidOf(podSection(back, 0.011)).map(([x, y]) => [x, y, -0.590]), [0, 0, -1]);
  });
  // --- floor, diffuser with its strakes, skid
  b.use(L.carbonMatt); flatwise(b, [[-0.30, 0.52, 0.04], [0.30, 0.52, 0.04], [0.60, 0.10, 0.08], [0.612, -0.50, 0.03], [0.455, -0.575, 0.03], [-0.455, -0.575, 0.03], [-0.612, -0.50, 0.03], [-0.60, 0.10, 0.08]], 0.043, 0.005);
  b.use(L.carbon); const rise = (z) => 0.043 + 0.205 * Math.pow(clamp((-0.56 - z) / 0.62), 1.35), wide = (z) => lerp(0.452, 0.452, clamp((-0.56 - z) / 0.62)); b.sheet((u, v, out) => { const z = lerp(-0.56, -1.18, u); out[0] = wide(z) * v; out[1] = rise(z); out[2] = z; return out; }, range([3, 6, 12][level]), range([1, 3, 6][level], -1, 1), 0.004);
  for (const x of [-0.452, -0.17, 0.17, 0.452]) b.sheet((u, v, out) => { const z = lerp(-0.60, -1.175, u); out[0] = x * (1 + 0.02 * u); out[1] = lerp(0.040, rise(z) + (Math.abs(x) > 0.4 ? 0.012 : 0), v); out[2] = z; return out; }, range([2, 5, 8][level]), [0, 1], 0.0035);
  // --- rear wing: three elements between end plates, two plates to carry it
  const RW = [{ chord: 0.40, angle: 0.13, lead: [0.945, -0.70], thick: 0.115, camber: 0.085 }, { chord: 0.205, angle: 0.60, lead: [0.978, -1.062], thick: 0.11, camber: 0.08 }, { chord: 0.155, angle: 0.98, lead: [1.082, -1.198], thick: 0.11, camber: 0.075 }];
  b.use(L.carbon); for (const e of RW) wingElement(b, { ...e, x0: -0.462, x1: 0.462, span: [1, 2, 8][level], around: [8, 20, 34][level] });
  b.mirrored(() => {
    b.use(L.paint); upright(b, [[-0.662, 0.880, 0.05], [-0.668, 0.972, 0.06], [-1.06, 1.178, 0.16], [-1.262, 1.200, 0.03], [-1.250, 0.930, 0.07], [-1.10, 0.812, 0.14], [-0.80, 0.812, 0.12]], 0.466, 0.006, { steps: [1, 5, 9][level], edge: 0.0012 });
    b.use(L.carbonMatt); upright(b, [[-0.80, 0.548, 0.01], [-0.775, 0.80, 0.10], [-0.80, 0.935, 0.02], [-0.93, 0.928, 0.02], [-0.905, 0.80, 0.10], [-0.99, 0.455, 0.01]], 0.128, 0.006, { holes: [{ x: -0.858, y: 0.72, r: 0.022 }, { x: -0.862, y: 0.65, r: 0.026 }] });
    for (const [z, y] of [[-0.80, 0.905], [-1.12, 1.03], [-1.232, 1.13]]) bolt(b, [0.4695, y, z], [1, 0, 0], 0.0052); for (const [z, y] of [[-0.83, 0.565], [-0.95, 0.500]]) bolt(b, [0.132, y, z], [1, 0, 0], 0.0058);
  });
  // --- front wing: one element right across, two more at each side, end plates with a foot, two plates to carry it
  const main = (x) => { const k = smooth((Math.abs(x) - 0.10) / 0.30); return { chord: lerp(0.250, 0.272, k), angle: 0.065, y: 0.086, z: 1.478 }; };
  b.use(L.carbon); wingElement(b, { chord: 0.26, angle: 0.06, lead: [0.085, 1.475], thick: 0.12, camber: 0.075, x0: -0.655, x1: 0.655, span: [2, 8, 20][level], around: [8, 18, 30][level], shape: main });
  b.mirrored(() => {
    const flap = (c, a, y, z) => (x) => { const k = smooth((x - 0.21) / 0.42); return { chord: c * lerp(0.86, 1, k), angle: a * lerp(0.80, 1, k), y: y - 0.006 * (1 - k), z: z - 0.012 * k }; };
    b.use(L.carbon); wingElement(b, { chord: 0.145, angle: 0.44, lead: [0.128, 1.236], thick: 0.11, camber: 0.075, x0: 0.215, x1: 0.655, span: [1, 3, 8][level], around: [8, 14, 26][level], shape: flap(0.145, 0.44, 0.128, 1.236) }); wingElement(b, { chord: 0.115, angle: 0.80, lead: [0.199, 1.128], thick: 0.11, camber: 0.07, x0: 0.215, x1: 0.655, span: [1, 3, 8][level], around: [8, 14, 26][level], shape: flap(0.115, 0.80, 0.199, 1.128) });
    upright(b, [[1.268, 0.098, 0.03], [1.262, 0.158, 0.03], [1.112, 0.250, 0.05], [1.028, 0.300, 0.02], [1.024, 0.255, 0.02], [1.12, 0.165, 0.04], [1.20, 0.105, 0.02]], 0.214, 0.004);
    b.use(L.paint); upright(b, [[1.486, 0.040, 0.010], [1.484, 0.104, 0.045], [1.33, 0.166, 0.16], [1.10, 0.278, 0.10], [1.022, 0.282, 0.018], [1.006, 0.040, 0.012]], 0.6575, 0.005, { steps: [1, 5, 9][level], edge: 0.0012 }); b.use(L.carbon); flatwise(b, [[0.655, 1.488, 0.01], [0.702, 1.455, 0.03], [0.702, 1.03, 0.03], [0.655, 1.012, 0.01]], 0.0405, 0.004);
    b.use(L.carbonMatt); upright(b, [[1.405, 0.090, 0.01], [1.395, 0.175, 0.03], [1.385, 0.200, 0.01], [1.26, 0.185, 0.01], [1.275, 0.13, 0.03], [1.265, 0.085, 0.01]], 0.062, 0.006); for (const [z, y] of [[1.45, 0.075], [1.30, 0.082], [1.17, 0.178], [1.075, 0.258]]) bolt(b, [0.6605, y, z], [1, 0, 0], 0.0048);
  });
  // --- brackets the arms, dampers and rockers sit on
  b.mirrored(() => { for (const at of ['front', 'rear']) { const p = POINTS[at]; for (const [x, y, z] of [...p.low.slice(0, 2), ...p.high.slice(0, 2), p.tie[0]]) { if (!level) break; const e = 0.004, x0 = skinX(y, z), n = new THREE.Vector3(1, -(skinX(y + e, z) - skinX(y - e, z)) / (2 * e), -(skinX(y, z + e) - skinX(y, z - e)) / (2 * e)).normalize(), t = Math.max(0.014, (x - x0) * n.x), w = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), before = b.at;
      b.place((before || new THREE.Matrix4()).clone().multiply(new THREE.Matrix4().makeBasis(n, new THREE.Vector3().crossVectors(w, n), w).setPosition(x - n.x * t, y - n.y * t, z - n.z * t))); b.use(L.carbonMatt).add(box(0.0035, 0.066, 0.072, 0.0010), matrix({ at: [0.0002, 0, 0] })); b.use(L.machined); for (const q of [-1, 1]) b.add(box(t + 0.014, 0.024, 0.0045, 0.0012), matrix({ at: [(t + 0.008) / 2, 0, 0.0115 * q] })); b.add(box(0.010, 0.042, 0.046, 0.0015), matrix({ at: [0.0002, 0, 0] })); bolt(b, [t, 0, 0.0135], [0, 0, 1], 0.0048); for (const q of [-1, 1]) bolt(b, [0.0052, 0.0145 * q, 0.0175 * q], [1, 0, 0], 0.0030); b.place(before); }
    const r = p.rocker, n = V3(r.axis).normalize(), top = topOf(r.pivot[2]); if (!level) continue; b.use(L.machined); b.tube([[r.pivot[0] + 0.004, top - 0.03, r.pivot[2] - n.z * 0.03], [r.pivot[0] - n.x * 0.012, r.pivot[1] - 0.010, r.pivot[2]]], (t) => lerp(0.0165, 0.0115, t), { sides: fine ? 14 : 8 }); const f = r.fixed; b.tube([[f[0], topOf(f[2]) - 0.03, f[2]], [f[0], f[1] - 0.008, f[2]]], (t) => lerp(0.0135, 0.0095, t), { sides: fine ? 12 : 7 }); bolt(b, [f[0] + 0.012, f[1], f[2]], [1, 0, 0], 0.005); } });
  // --- behind: the bar to lift it by, and the seat of the stop lamp
  b.use(L.steel).tube([[-0.135, 0.165, -1.09], [-0.135, 0.175, -1.205], [0.135, 0.175, -1.205], [0.135, 0.165, -1.09]], 0.0125, { straight: true, bend: 0.03, along: [8, 14, 26][level], sides: [4, 7, 12][level] }); if (!level) { buildDriver(b, 0); return b; } b.use(L.plastic).add(box(0.128, 0.040, 0.016, 0.005), matrix({ at: [0, 0.372, -1.130] }));
  // --- where a drive shaft goes in: a cup and a folded boot
  b.mirrored(() => { if (!level) return; const x = skinX(0.2025, -0.8), sides = fine ? 20 : 12; b.use(L.machined).tube([[x - 0.02, 0.2025, -0.8], [x + 0.012, 0.2025, -0.8]], 0.040, { sides }); b.use(L.rubber).tube([[x + 0.010, 0.2025, -0.8], [x + 0.062, 0.2025, -0.8]], (t) => lerp(0.036, 0.0145, t) + (fine ? 0.0030 : 0) * Math.cos(t * 7 * Math.PI) * (1 - 0.5 * t), { sides: fine ? 16 : 10, along: fine ? 22 : 3 }); });
  // --- a tow loop in front, and hoses to the front calipers
  b.mirrored(() => { const x = skinX(0.30, 0.755); if (level) { b.use(L.machined).tube([[x - 0.004, 0.2995, 0.755], [x + 0.013, 0.3030, 0.755]], 0.0062, { sides: 6 }); b.tube([[x + 0.012, 0.3030, 0.755], [x + 0.022, 0.3052, 0.755]], 0.0046, { sides: fine ? 10 : 6 }); } b.use(L.hose).tube([[x + 0.006, 0.3015, 0.755], [0.30, 0.316, 0.752], [0.40, 0.322, 0.77], [0.50, 0.30, 0.845], [0.538, 0.262, 0.872]], 0.0034, { sides: fine ? 6 : 4, along: fine ? 22 : 10 }); });
  buildDriver(b, fine); return b;
}
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

function buildDriver(b, fine) {
  // the back leans; the loft runs up it: +z of the loft is up the spine, its y is towards the chest
  const lean = 0.40, spine = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, Math.sin(lean), Math.cos(lean)), new THREE.Vector3(0, Math.cos(lean), -Math.sin(lean))).setPosition(0, 0.17, -0.105);
  const body = [[0.0, 0.165, 0.11, -0.10], [0.12, 0.160, 0.12, -0.10], [0.26, 0.172, 0.125, -0.10], [0.40, 0.192, 0.125, -0.095], [0.47, 0.205, 0.105, -0.085], [0.515, 0.196, 0.075, -0.068], [0.548, 0.150, 0.052, -0.060], [0.572, 0.090, 0.046, -0.056], [0.60, 0.064, 0.050, -0.054]].map(([z, x, f, k]) => ({ z, s: [x * 0.55, f, 0.06, 0.008, x, lerp(k, f, 0.45), 0.07, 0, x * 0.72, k, 0.05, 0] }));
  const level = LOD; b.use(L.suit).place(spine).loft(body, { mirror: true, closed: true, arcs: [1, 2, 5][level], flats: [1, 2, 3][level], per: [1, 2, 4][level] }); b.place(); if (!level) return;
  // the ring of foam between the shoulders and the helmet, and the neck inside it
  b.use(L.foam).tube(range(15, 0, 2 * Math.PI).slice(0, -1).map((a) => [0.083 * Math.sin(a), 0.752 - 0.012 * Math.cos(a), -0.277 + 0.088 * Math.cos(a)]), 0.0275, { sides: fine ? 14 : 8, along: fine ? 48 : 20, closed: true }); b.use(L.suit).tube([[0, 0.69, -0.315], [0, 0.86, -0.270]], 0.056, { sides: fine ? 16 : 8, caps: false });
  b.mirrored(() => { b.use(L.suit).tube([[0.095, 0.185, -0.10], [0.125, 0.33, 0.12], [0.120, 0.39, 0.30]], (t) => lerp(0.085, 0.062, t), { sides: fine ? 16 : 8, along: fine ? 12 : 6 });
    // belts: over the shoulders to the buckle, and from the hips
    const strap = (points, w = 0.0245) => b.use(L.belt).tube(points, w, { sides: fine ? 8 : 6, along: fine ? 20 : 10, flat: [1, 0.07], up: [0, 0.4, 1], caps: fine }); strap([[0.062, 0.60, -0.40], [0.074, 0.688, -0.330], [0.082, 0.684, -0.232], [0.070, 0.600, -0.150], [0.044, 0.470, -0.066], [0.016, 0.375, -0.012]]); strap([[0.205, 0.21, -0.15], [0.150, 0.285, -0.045], [0.075, 0.335, 0.000], [0.020, 0.355, -0.002]]);
    b.use(L.steel).add(box(0.056, 0.004, 0.030, 0.0015), matrix({ at: [0.0765, 0.639, -0.176], turn: [0.95, 0, 0.1] })); });
  b.use(L.titanium).add(box(0.066, 0.062, 0.018, 0.008, 3), matrix({ at: [0, 0.366, 0.004], turn: [-0.45, 0, 0] }));
}

// The helmet about its own middle, looking along +Z: a shell, a visor with a seal, two pivots, vents.
export function buildHead(fine = true) {
  const level = levelOf(fine), b = new Build(), rad = Math.PI / 180; fine = level === 2;
  const shell = (lon, lat, out, d = 0) => { const cy = Math.sin(lat), cr = Math.cos(lat), x = Math.sin(lon) * cr, z = Math.cos(lon) * cr, chin = Math.exp(-((lat + 0.62) ** 2) / 0.16) * Math.pow(Math.max(0, Math.cos(lon)), 2.2), brow = Math.exp(-((lat - 0.55) ** 2) / 0.05) * Math.pow(Math.max(0, Math.cos(lon)), 4), nape = Math.exp(-((lat + 0.75) ** 2) / 0.12) * Math.max(0, -Math.cos(lon)), r = 1 + 0.235 * chin + 0.022 * brow - 0.03 * nape;
    const y = cy * 0.134 * (cy > 0 ? 1 : 1.02) - 0.02 * chin, m = 1 + d / 0.13; out[0] = x * 0.121 * r * m; out[1] = Math.max(y, -0.128) * m; out[2] = (z * (z > 0 ? 0.139 : 0.150) * r) * m + 0.002; return out; };
  b.use(L.helmet).grid((u, v, out) => shell(v, lerp(90, -62, u) * rad, out), range([6, 14, 26][level]), range([12, 22, 44][level], -Math.PI, Math.PI), { away: [0, 0, 0] }); if (!level) return b;
  b.use(L.foam).grid((u, v, out) => { shell(v, -62 * rad, out); const k = lerp(1, 0.80, u); out[0] *= k; out[2] *= k; out[1] += -0.006 * Math.sin(Math.PI * Math.min(u * 1.6, 1)) + 0.05 * Math.max(0, u - 0.6); return out; }, range(fine ? 5 : 2), range(fine ? 28 : 16, -Math.PI, Math.PI), { away: [0, 0.4, 0] });
  // the visor: a patch of the shell, a little proud of it, thinned to nothing at its edge
  const patch = (s, t, out, d) => { const w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 3.4)), 1 / 3.4), lon = 82 * rad * s, lat = (7 + 1.5 * s * s + (t > 0 ? 21 : 19) * t * lerp(0.42, 1, w)) * rad; return shell(lon, lat, out, d); };
  b.use(L.visor).grid((u, v, out) => { const e = Math.min(1, 9 * (1 - Math.abs(u)), 5 * (1 - Math.abs(v))); return patch(u * 0.985, v, out, lerp(0.0004, 0.0034, Math.sqrt(Math.max(e, 0)))); }, range(fine ? 34 : 16, -1, 1), range(fine ? 12 : 6, -1, 1), { away: [0, 0, -0.05] });
  const edge = []; for (const s of range(22, -1, 1)) edge.push(patch(s, 1, [0, 0, 0], 0.0006)); for (const s of range(22, 1, -1).slice(1, -1)) edge.push(patch(s, -1, [0, 0, 0], 0.0006)); b.use(L.shut).tube(edge, 0.0024, { sides: fine ? 6 : 4, along: fine ? 90 : 34, closed: true });
  b.mirrored(() => { const p = shell(86 * rad, 8 * rad, [0, 0, 0], 0.001); b.use(L.plastic).place((b.at || new THREE.Matrix4()).clone().multiply(matrix({ at: p }))).turned([[-0.004, 0.019], [0.0035, 0.019], [0.005, 0.0172, true], [0.005, 0.007], [0.0065, 0.0055], [0.0065, 0.0001]], { sides: fine ? 24 : 12 }); });
  b.use(L.plastic).add(box(0.058, 0.010, 0.008, 0.003, 3), matrix({ at: [0, -0.078, 0.1715], turn: [0.1, 0, 0] })); return b;
}

// The hand wheel in its own plane (x left, y up along the face, +z away from the driver), with the gloves that hold it.
export function buildHandWheel(fine = true) {
  const level = levelOf(fine), b = new Build(); fine = level === 2; if (!level) { b.use(L.carbon).add(new THREE.BoxGeometry(0.24, 0.14, 0.02)); return b; } b.use(L.carbon).plate([[-0.100, 0.062, 0.03], [-0.045, 0.050, 0.02], [0.045, 0.050, 0.02], [0.100, 0.062, 0.03], [0.112, 0, 0.05], [0.100, -0.062, 0.03], [0.045, -0.078, 0.02], [-0.045, -0.078, 0.02], [-0.100, -0.062, 0.03], [-0.112, 0, 0.05]], 0.006, null, { holes: [[[0.060, 0.030, 0.010], [0.088, 0.036, 0.012], [0.092, 0, 0.03], [0.088, -0.036, 0.012], [0.060, -0.030, 0.010]], [[-0.060, 0.030, 0.010], [-0.088, 0.036, 0.012], [-0.092, 0, 0.03], [-0.088, -0.036, 0.012], [-0.060, -0.030, 0.010]]], steps: fine ? 5 : 2 });
  b.use(L.plastic).add(box(0.086, 0.060, 0.012, 0.004, 3), matrix({ at: [0, 0.006, -0.006] })); b.use(L.visor).add(box(0.062, 0.034, 0.003, 0.001), matrix({ at: [0, 0.013, -0.0115] })); for (const x of [-0.029, 0.029]) { b.use(L.steel).place(matrix({ at: [x, -0.055, -0.004], turn: [0, Math.PI / 2, 0] })).turned([[0, 0.0065], [0.004, 0.0065], [0.0055, 0.005, true], [0.0055, 0.0001]], { sides: 14 }); } b.place();
  b.use(L.machined).place(matrix({ turn: [0, -Math.PI / 2, 0] })).turned([[0.004, 0.030], [0.012, 0.030], [0.014, 0.028, true], [0.014, 0.024], [0.040, 0.024], [0.042, 0.022, true], [0.042, 0.013]], { sides: 24 }); b.use(L.steel).turned([[0.04, 0.0115], [0.30, 0.0115]], { sides: 12 }); b.place();
  b.mirrored(() => {
    b.use(L.suede).tube([[0.092, 0.070, 0], [0.113, 0.050, 0], [0.1195, 0, 0], [0.113, -0.050, 0], [0.092, -0.070, 0]], 0.0138, { sides: fine ? 14 : 7, along: fine ? 18 : 9, flat: [1, 1.12] });
    // a hand: four fingers round the grip, a thumb over it, a back and a cuff
    b.use(L.glove); for (let k = 0; k < 4; k++) { const y = 0.029 - 0.0195 * k, r = 0.0236, x0 = 0.1195 - 0.004 * Math.abs(k - 1.4); b.tube(range(7, 205, -48).map((a) => [x0 + r * Math.cos(a * Math.PI / 180), y + 0.002 * Math.sin(a * 0.02), r * Math.sin(a * Math.PI / 180)]), (t) => lerp(0.0094, 0.0104, t), { sides: fine ? 9 : 5, along: fine ? 14 : 6, caps: fine }); }
    b.tube([[0.138, 0.030, -0.020], [0.126, 0.047, -0.021], [0.105, 0.050, -0.017], [0.090, 0.044, -0.012]], (t) => lerp(0.0125, 0.0100, t), { sides: fine ? 9 : 5, along: fine ? 10 : 5 });
    b.grid((u, v, out) => { const a = lerp(90, -90, u) * Math.PI / 180, c = Math.cos(a), x = 0.017 * c * Math.cos(v), z = 0.034 * c * Math.sin(v); out[0] = 0.144 + x + 0.004 * Math.sin(a); out[1] = 0.001 + 0.045 * Math.sin(a) * (1 - 0.1 * Math.sin(v)); out[2] = -0.016 + z; return out; }, range(fine ? 12 : 6), range(fine ? 16 : 8, 0, 2 * Math.PI), { away: [0.144, 0, -0.016] });
    b.tube([WRIST, [0.1475, 0.000, -0.042], [0.146, 0.004, -0.02]], (t) => lerp(0.0335, 0.026, t), { sides: fine ? 14 : 8, along: 8, flat: [0.86, 1.08] });
  }); return b;
}
export const WRIST = [0.146, -0.010, -0.082];

// A wheel, its outer face towards +X. The disc and what turns with it are drawn apart.
export function buildTyre(fine = true) {
  const level = levelOf(fine), b = new Build(), side = fine ? 72 : 40; if (!level) { b.use(L.rubber).turned([[-0.0985, 0.0001], [-0.0985, 0.17, true], [-0.0985, 0.17], [-0.0884, 0.193], [-0.0745, 0.1995], [0.0745, 0.1995], [0.0884, 0.193], [0.0985, 0.17], [0.0985, 0.137, true], [0.0985, 0.137], [-0.07, 0.125]], { sides: 22 }); return b; } const wall = [[-0.0885, 0.1365], [-0.0935, 0.1385], [-0.0962, 0.1425], [-0.0975, 0.1445], [-0.0985, 0.1450], [-0.0986, 0.1500], ...(fine ? [[-0.0998, 0.1508], [-0.0998, 0.1518], [-0.0988, 0.1526], [-0.0990, 0.1560], [-0.0999, 0.1566], [-0.0999, 0.1574], [-0.0992, 0.1580], [-0.0996, 0.1660], [-0.0993, 0.1725], [-0.1001, 0.1732], [-0.0997, 0.1742]] : [[-0.0990, 0.1560], [-0.0996, 0.1660]]), [-0.0986, 0.1760], [-0.0964, 0.1835]], shoulder = [[-0.0964, 0.1835], [-0.0932, 0.1893], [-0.0884, 0.1946], [-0.0822, 0.1982], [-0.0745, 0.2002]], tread = [[-0.0745, 0.2002], [-0.05, 0.2016], [-0.02, 0.2024], [0.02, 0.2024], [0.05, 0.2016], [0.0745, 0.2002]], turn = (list) => list.map(([x, r]) => [-x, r]).reverse(), thin = (list) => fine ? list : list.filter((unused, k) => k % 2 === 0 || k === list.length - 1);
  const inside = wall.filter(([, r]) => !fine || r <= 0.1500 || r >= 0.1760); // the ribs only on the side one sees
  b.use(L.tyreSide).turned(thin(inside), { sides: side }); b.turned(turn(thin(wall)), { sides: side }); b.use(L.rubber).turned([...thin(shoulder), ...thin(tread).slice(1), ...turn(thin(shoulder)).slice(1)], { sides: side }); return b;
}
export function buildRim(fine = true, spokes = false) {
  levelOf(fine); const b = new Build(), side = fine ? 60 : 30; // (from the outer lip along the inside, which faces the axle, to the inner lip)
  if (!spokes) {
  b.use(L.lip).turned([[0.0885, 0.1375], [0.0945, 0.1375], [0.0955, 0.1365, true], [0.0955, 0.1365], [0.0955, 0.1332, true], [0.0955, 0.1332], [0.0935, 0.1318], [0.0880, 0.1308], [0.070, 0.1262, true]], { sides: side });
  b.use(L.alloy).turned([[0.070, 0.1262], [0.062, 0.1210], [0.052, 0.1172], [0.040, 0.1160], [-0.060, 0.1160], [-0.078, 0.1175], [-0.089, 0.1235], [-0.0945, 0.1310, true]], { sides: side });
  b.use(L.lip).turned([[-0.0945, 0.1310], [-0.0955, 0.1325, true], [-0.0955, 0.1325], [-0.0955, 0.1365, true], [-0.0955, 0.1365], [-0.0945, 0.1375], [-0.0885, 0.1375]], { sides: side });
  }
  // ten spokes in five pairs, thin in the middle, spread at both ends
  b.use(L.alloy); if (spokes) for (let k = 0; k < 10; k++) { const pair = Math.floor(k / 2), hand = k % 2 ? 1 : -1, mid = pair * 2 * Math.PI / 5; b.grid((u, v, out) => { const r = lerp(0.024, 0.1185, u), a = mid + hand * lerp(0.30, 0.235, smooth(u)), wide = 0.0068 + 0.0060 * Math.pow(1 - u, 2.6) + 0.0090 * Math.pow(u, 7), deep = lerp(0.0125, 0.0085, smooth(u * 1.3)) + 0.006 * Math.pow(u, 8), c = Math.cos(v), s2 = Math.sin(v), p = 0.46, tx = Math.sign(c) * Math.pow(Math.abs(c), p) * wide, ax = Math.sign(s2) * Math.pow(Math.abs(s2), p) * deep, face = lerp(0.048, 0.058, smooth(u)) - 0.006 * Math.sin(Math.PI * u); out[0] = face + ax; out[1] = r * Math.cos(a) - tx * Math.sin(a); out[2] = r * Math.sin(a) + tx * Math.cos(a); return out; }, eased(fine ? 9 : 5), range(fine ? 16 : 8, 0, 2 * Math.PI), { away: [0.052, 0.072 * Math.cos(mid + hand * 0.25), 0.072 * Math.sin(mid + hand * 0.25)] }); }
  if (spokes) return b; b.turned([[0.030, 0.034], [0.056, 0.034], [0.0605, 0.0310], [0.0610, 0.024, true], [0.0610, 0.0225]], { sides: 32 }); b.use(L.gold).turned([[0.058, 0.0225], [0.066, 0.0225], [0.068, 0.0205, true]], { sides: 6 }); b.turned([[0.058, 0.0215], [0.064, 0.0215, true]], { sides: 24 }); b.turned([[0.068, 0.0205], [0.068, 0.014, true], [0.060, 0.013], [0.060, 0.0001]], { sides: 24 }); b.use(L.rubber).place(new THREE.Matrix4().makeRotationX(0.63).multiply(matrix({ at: [0.068, 0.124, 0], turn: [0, 0, -1.1] }))).turned([[0, 0.0035], [0.018, 0.0035], [0.022, 0.0028, true], [0.022, 0.0001]], { sides: 8 }); b.place(); return b;
}
// What the eye makes of the spokes when they turn fast: a grey veil, as dense at every radius as the spokes are wide there.
export function buildSpokeVeil() {
  const R = range(8, 0.030, 0.119), n = 40, P = [], C = [], N = [], I = []; R.forEach((r, i) => { const u = (r - 0.024) / 0.0945, wide = 0.0068 + 0.0060 * Math.pow(1 - u, 2.6) + 0.0090 * Math.pow(u, 7), share = Math.min(0.97, 25 * wide / (2 * Math.PI * r)); for (let k = 0; k <= n; k++) { const a = 2 * Math.PI * k / n; P.push(0.056 + 0.004 * u, r * Math.cos(a), r * Math.sin(a)); N.push(0.96, 0.28 * Math.cos(a), 0.28 * Math.sin(a)); C.push(1, 1, 1, share); if (i && k) { const q = i * (n + 1) + k; I.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}
// What holds a wheel (left side, about the wheel's middle). Front: with the brake's own parts drawn apart; rear: with the drive's joint.
export function buildUpright(front, fine = true, b = new Build()) {
  levelOf(fine); const n = (k) => (fine ? k : Math.ceil(k / 2)), p = POINTS[front ? 'front' : 'rear'], w = p.wheel, rel = (q) => [q[0] - w[0], q[1] - w[1], q[2] - w[2]], lo = rel(p.low[2]), hi = rel(p.high[2]), tie = rel(p.tie[1]);
  const outline = [[hi[2] - 0.016, hi[1] + 0.012, 0.010], [hi[2] + 0.018, hi[1] + 0.012, 0.010], [0.050, 0.014, 0.03], [0.047, -0.022, 0.03], [lo[2] + 0.018, lo[1] - 0.012, 0.010], [lo[2] - 0.018, lo[1] - 0.012, 0.010], [tie[2] - 0.006, tie[1] - 0.013, 0.010], [tie[2] - 0.006, tie[1] + 0.013, 0.010], [-0.049, 0.016, 0.03]];
  const zy = (x) => new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(x, 0, 0); const x = front ? -0.072 : -0.074;
  b.use(L.machined).plate(outline, 0.020, zy(x), { holes: [{ x: 0, y: 0, r: 0.030 }, [[-0.014, 0.046, 0.005], [0.016, 0.046, 0.005], [0.008, 0.070, 0.005], [-0.012, 0.070, 0.005]], [[-0.016, -0.043, 0.005], [0.022, -0.043, 0.005], [0.014, -0.064, 0.005], [-0.004, -0.064, 0.005]]], edge: 0.0015, steps: fine ? 5 : 2 });
  b.turned([[-0.096, 0.030], [-0.096, 0.040, true], [-0.096, 0.040], [-0.056, 0.040, true], [-0.056, 0.040], [-0.056, 0.030, true]], { sides: n(32) }); b.use(L.steel).turned([[-0.099, 0.0001], [-0.099, 0.026, true], [-0.099, 0.026], [-0.09, 0.0265]], { sides: n(24) });
  if (!front) { b.use(L.alloy).turned([[-0.056, 0.036], [0.030, 0.034]], { sides: n(24) }); b.use(L.foam).turned([[-0.150, 0.0125], [-0.150, 0.019], [-0.140, 0.0235], [-0.134, 0.021], [-0.127, 0.027], [-0.121, 0.024], [-0.113, 0.031], [-0.107, 0.029], [-0.099, 0.034], [-0.092, 0.034]], { sides: n(20) }); b.use(L.alloy).turned([[0.018, 0.0001], [0.018, 0.075, true], [0.018, 0.075], [0.026, 0.075, true], [0.026, 0.075], [0.026, 0.034, true]], { sides: n(36) }); }
  return b;
}
// One metre of rod, along +Y from 0 to 1; its thickness is 1 too (both are set by the matrix that places it).
export function buildRod(look = L.satin, sides = 10) { const b = new Build(); b.use(look).turned([[0, 1], [1, 1]], { sides, axis: 'y' }); return b; }
// The end of a rod: a jam nut, the shank and the eye, looking along +Y from the rod to the joint, which lies at 0.
export function buildRodEnd(fine = true) { const b = new Build(), sides = fine ? 12 : 6; if (!fine) { b.use(L.steel).turned([[-0.046, 0.008], [-0.028, 0.0085, true], [-0.028, 0.0045], [-0.010, 0.0045]], { sides, axis: 'y' }); b.use(L.titanium).turned([[-0.0055, 0.0001], [-0.0055, 0.012, true], [-0.0055, 0.012], [0.0055, 0.012, true], [0.0055, 0.012], [0.0055, 0.0001, true]], { sides: 8, axis: 'z' }); return b; } b.use(L.steel).turned([[-0.030, 0.0042], [-0.012, 0.0042]], { sides: 8, axis: 'y' }); b.use(L.machined).turned([[-0.0335, 0.0085], [-0.0275, 0.0085, true], [-0.0275, 0.0085], [-0.0275, 0.004, true]], { sides: 6, axis: 'y' }); b.turned([[-0.046, 0.0080], [-0.036, 0.0092], [-0.0335, 0.0078, true]], { sides, axis: 'y' }); b.use(L.titanium).turned([[-0.0055, 0.0072], [-0.0055, 0.0112, true], [-0.0055, 0.0112], [-0.0035, 0.0128], [0.0035, 0.0128], [0.0055, 0.0112, true], [0.0055, 0.0112], [0.0055, 0.0072, true]], { sides: sides + 4, axis: 'z' }); b.use(L.steel).turned([[-0.0075, 0.0048], [-0.0055, 0.0074], [0, 0.0084], [0.0055, 0.0074], [0.0075, 0.0048]], { sides, axis: 'z' }); return b; }
// The rocker about its pivot, in its own plane: +X to the push rod, +Y to the damper (both 55 mm out), its axis along Z.
export function buildRocker(fine = true) { levelOf(fine); const b = new Build(), o = [[-0.014, -0.014, 0.013], [0.058, -0.012, 0.012], [0.067, 0, 0.011], [0.056, 0.013, 0.012], [0.026, 0.024, 0.02], [0.013, 0.057, 0.012], [0, 0.067, 0.011], [-0.012, 0.058, 0.012]]; for (const z of [-0.0085, 0.0085]) b.use(L.machined).plate(o, 0.0045, matrix({ at: [0, 0, z] }), { holes: [[[0.020, 0.000, 0.004], [0.040, 0.000, 0.004], [0.022, 0.014, 0.004]]], edge: 0.0008, steps: fine ? 5 : 1 }); b.use(L.steel).turned([[-0.014, 0.0001], [-0.014, 0.0065, true], [-0.014, 0.0065], [0.014, 0.0065, true], [0.014, 0.0065], [0.014, 0.0001, true]], { sides: 14, axis: 'z' }); for (const [x, y] of [[0.055, 0], [0, 0.055]]) b.place(matrix({ at: [x, y, 0] })).turned([[-0.0135, 0.0001], [-0.0135, 0.0044, true], [-0.0135, 0.0044], [0.0135, 0.0044, true], [0.0135, 0.0044], [0.0135, 0.0001, true]], { sides: 10, axis: 'z' }); b.place(); return b; }
// The damper along +Y: its body from its fixed end (0), its rod from the moving end (0, looking back along -Y), and its spring (0 to 1).
export function buildDamperBody(fine = true) { const b = new Build(), n = (k) => (fine ? k : Math.ceil(k / 2)); b.use(L.machined).turned([[-0.007, 0.0001], [-0.007, 0.009, true], [-0.007, 0.009], [0.012, 0.0095], [0.016, 0.0155], [0.028, 0.0160, true]], { sides: n(18), axis: 'y' }); b.use(L.alloy).turned([[0.028, 0.0150], [0.115, 0.0150], [0.118, 0.0135, true], [0.118, 0.0135], [0.118, 0.0055, true]], { sides: n(18), axis: 'y' }); b.use(L.gold).turned([[0.052, 0.0150], [0.052, 0.0236, true], [0.052, 0.0236], [0.0575, 0.0236], [0.0575, 0.0215], [0.0615, 0.0215, true], [0.0615, 0.0215], [0.0615, 0.0150, true]], { sides: n(26), axis: 'y' }); return b; }
export function buildDamperRod(fine = true) { const b = new Build(), n = (k) => (fine ? k : Math.ceil(k / 2)); b.use(L.steel).turned([[-0.16, 0.0048], [-0.026, 0.0048]], { sides: n(12), axis: 'y' }); b.use(L.machined).turned([[-0.046, 0.0055], [-0.046, 0.0232, true], [-0.046, 0.0232], [-0.0415, 0.0236], [-0.0395, 0.0225, true], [-0.0395, 0.0225], [-0.032, 0.0100], [-0.010, 0.0088], [0.006, 0.0088, true], [0.006, 0.0088], [0.006, 0.0001, true]], { sides: n(22), axis: 'y' }); return b; }
export function buildSpring(fine = true) { const b = new Build(), turns = 6.5, n = fine ? 78 : 52; b.use(L.spring).tube(range(n).map((t) => { const a = 2 * Math.PI * turns * t, y = 0.012 + 0.976 * (t < 0.06 ? t * 0.5 : t > 0.94 ? 1 - (1 - t) * 0.5 : t); return [0.0198 * Math.cos(a), y * 0.105, 0.0198 * Math.sin(a)]; }), 0.0028, { sides: fine ? 7 : 4, along: fine ? n * 2 : n, caps: fine }); return b; } // drawn 105 mm long
