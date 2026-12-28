// How the Javelin's four rear stabilizers came about, for its tour (project-model-tour-javelin-20261223.js): the first prototype, grey-white and
// without them, on a stick out of a car's sunroof in the wind; then the four slide on at the tail.
//
// The prototype is the present outer shape: its wings are the package's own meshes in a plain finish, its body a turned shape through the
// package's own radii, its stabilizers built to the package's own sections, so that it can lie over the present aircraft and give way to it.
// Schematic (tools/model-tour/README.md): how the first shape differed otherwise, the stick's size, the car, the air, and every angle
// and time of the swing. A pure function of the tour's time: no chance in it. Plain numbers, no three.js.
import { QUARTERS, UNITS_PER_MM as MM } from './project-model-tour-javelin-rig-20261223.js';
const AXIS = 0.7871454358100891, at = (x, y, z) => [x * MM, y * MM, AXIS + z * MM];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const about = ([x, y, z], degrees) => { const a = degrees * Math.PI / 360, k = Math.sin(a); return [x * k, y * k, z * k, Math.cos(a)]; };
const times = ([a, b, c, d], [x, y, z, w]) => [a * w + d * x + b * z - c * y, b * w + d * y + c * x - a * z, c * w + d * z + a * y - b * x, d * w - a * x - b * y - c * z];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };

// (a stage held upright shows less of the car: it is white sooner there)
const FAR = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches ? 610 : 720;

// ---- Shapes, in millimetres from the middle of the body's axis (x back, y starboard, z up) ----
const mesh = () => ({ p: [], c: [], t: [] });
const done = ({ p, c, t }) => ({ position: Float32Array.from(p.flatMap((v) => at(...v))), index: Uint32Array.from(t.flat()), ...(c.length ? { color: Float32Array.from(c.flat()) } : {}) });
// rows of points, each row as long as the next; closed: the row's end meets its start
function skin(out, rows, closed = true, tone = null) {
  const first = out.p.length, n = rows[0].length;
  rows.forEach((row, i) => row.forEach((point, j) => { out.p.push(point); if (tone) out.c.push(typeof tone === 'function' ? tone(i, j) : tone); }));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const a = first + i * n + j, b = first + i * n + (j + 1) % n; out.t.push([a, a + n, b + n], [a, b + n, b]); }
  return out;
}
// The body's radius along it, read off the package's nose, cover and tail.
const RADII = [[-220.8, 4.85], [-216, 7.95], [-204, 14.1], [-192, 19.5], [-180, 24], [-168, 28], [-156, 31.2], [-144, 33.7], [-132, 35.7], [-120, 37.2], [-108, 38.3], [-96, 39], [-84, 39.6], [-72, 40.1], [-60, 40.5], [-48, 40.8], [-24, 41.15], [0, 41.25], [36, 41.25], [144, 41], [156, 40.3], [168, 38.9], [180, 36.6], [192, 33.6], [204, 29.9], [216, 25.4], [228, 19.6], [240, 12], [246, 8.7]];
export function radiusAt(x) {
  let i = 0; while (i < RADII.length - 2 && RADII[i + 1][0] < x) i++;
  const [p, a, b, q] = [RADII[Math.max(0, i - 1)], RADII[i], RADII[i + 1], RADII[Math.min(RADII.length - 1, i + 2)]], w = b[0] - a[0], u = clamp((x - a[0]) / w);
  const slope = (l, m, r) => { const d = (m[1] - l[1]) / ((m[0] - l[0]) || 1), e = (r[1] - m[1]) / ((r[0] - m[0]) || 1); return l === m ? e : r === m ? d : d * e <= 0 ? 0 : 2 * d * e / (d + e); };
  const m0 = slope(p, a, b) * w, m1 = slope(a, b, q) * w, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1;
}
const ring = (x, r, n = 72) => Array.from({ length: n }, (unused, k) => { const a = 2 * Math.PI * k / n; return [x, r * Math.sin(a), r * Math.cos(a)]; });
function bodyMesh() {
  // (between nose and tail the four wings bring the body's skin with them)
  const out = mesh(), along = (a, b, n) => Array.from({ length: n + 1 }, (unused, k) => mix(a, b, k / n)), [front, back] = [RADII[0][0], RADII.at(-1)[0]], over = (x) => radiusAt(x) + 0.15;
  for (const xs of [along(front, 43.8, 60), along(139.7, back, 34)]) skin(out, xs.map((x) => ring(x, over(x))));
  skin(out, [ring(front, 0.01), ring(front, over(front))]); skin(out, [ring(back, over(back)), ring(back, 0.01)]);
  return done(out);
}
// One stabilizer, standing up at the tail: the package's own leading and trailing edge, thickness and section.
export const FIN = Object.freeze({ root: 8, tip: 80, front: (r) => 253.7 - 1.013 * (79.8 - r), back: (r) => 259.7 + 0.341 * (r - 44), half: (r) => 2.27 - 0.0124 * (r - 44) });
const SECTION = [[0, 0], [0.02, 0.46], [0.05, 0.73], [0.1, 0.91], [0.2, 1], [0.3, 0.985], [0.45, 0.88], [0.6, 0.71], [0.8, 0.38], [0.95, 0.13], [1, 0.05]];
function finMesh(k) {
  const out = mesh(), section = (r) => [...SECTION, ...SECTION.slice(1).reverse().map(([u, h]) => [u, -h])].map(([u, h]) => [mix(FIN.front(r) - 0.05, FIN.back(r) + 0.05, u), h * FIN.half(r), r]);
  const turn = ([x, y, z]) => [[x, y, z], [x, z, -y], [x, -y, -z], [x, -z, y]][k];
  const rows = [0, 0.3, 0.53, 0.76, 1].map((k) => mix(FIN.root, FIN.tip, k)).map((r) => section(r).map(turn)), flat = (row) => row.map(() => [0, 1, 2].map((c) => row.reduce((s, q) => s + q[c], 0) / row.length));
  skin(out, rows); skin(out, [rows.at(-1), flat(rows.at(-1))]); skin(out, [flat(rows[0]), rows[0]]);
  return done(out);
}

// ---- The stick, and the car it is held out of ----
export const STICK = Object.freeze({ x: 20, radius: 6, top: 58, foot: -520 }); // through the prototype's centre of mass: on the body's axis, level with the propellers (from the owner; the propellers' hubs are 16 to 24 mm behind the body's middle)
export const ROOF = -245, GRIP = ROOF - 40; // the roof's height at the stick, and the height the stick is held at
function stickMesh() {
  const out = mesh(), { x, radius: r, top, foot } = STICK, round = (z, q) => Array.from({ length: 28 }, (unused, k) => { const a = 2 * Math.PI * k / 28; return [x + q * Math.cos(a), q * Math.sin(a), z]; });
  skin(out, [round(top, 0.01), round(top, r - 1)]); skin(out, [round(top, r - 1), round(top - 1, r), round(foot, r)]);
  return done(out);
}
const roofAt = (x, y) => ROOF - 40 * (y / 560) ** 2 - 20 * ((x - STICK.x - 120) / 700) ** 2;
// A rounded rectangle round (x, 0): the same number of points for any, so that one runs into the next. Each point: x, y, the way out there, and whether it is on a corner.
const EDGE = [0.004, 0.06, 0.14, 0.23, 0.32, 0.41, 0.5, 0.59, 0.68, 0.77, 0.86, 0.94, 0.996];
function loop(x0, x1, half, r) {
  const out = [], corners = [[x1 - r, half - r, 0], [x0 + r, half - r, 90], [x0 + r, r - half, 180], [x1 - r, r - half, 270]];
  corners.forEach(([cx, cy, from], i) => {
    for (let k = 0; k <= 12; k++) { const a = (from + 90 * k / 12) * Math.PI / 180; out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a), corner: k > 0 && k < 12 }); }
    const [nx, ny] = [corners[(i + 1) % 4], from + 90], a = ny * Math.PI / 180, end = [nx[0] + r * Math.cos(a), nx[1] + r * Math.sin(a)], start = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    for (const u of EDGE) out.push({ x: mix(start[0], end[0], u), y: mix(start[1], end[1], u), nx: Math.cos(a), ny: Math.sin(a), corner: false });
  });
  return out;
}
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const PAINT = linear('#cfd3d6'), GLASS = linear('#4b535c'), SEAL = linear('#2f3337'), LINING = linear('#a9adb0'), DARK = linear('#45494e'), DEEP = linear('#1d1f22');
export const OPENING = Object.freeze({ x0: STICK.x - 190, x1: STICK.x + 190, half: 350, round: 60 });
function carMesh() {
  const out = mesh(), hole = loop(OPENING.x0, OPENING.x1, OPENING.half, OPENING.round), edge = loop(STICK.x - 440, STICK.x + 900, 560, 130);
  const lift = (loops, dz) => loops.map(({ x, y }) => [x, y, roofAt(x, y) + dz]), grown = (loops, by, dz) => loops.map(({ x, y, nx, ny }) => [x + nx * by, y + ny * by, roofAt(x, y) + dz]);
  const across = [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.78, 0.88, 0.95, 1];
  // the roof, from the opening's seal to the car's own edge, where it rolls over
  skin(out, across.map((k) => hole.map((a, j) => { const b = edge[j], x = mix(a.x + a.nx * 9, b.x, k), y = mix(a.y + a.ny * 9, b.y, k); return [x, y, roofAt(x, y) - 14 * Math.max(0, (k - 0.9) / 0.1) ** 2]; })), true, PAINT);
  skin(out, [grown(edge, 0, -14), grown(edge, 9, -22)], true, SEAL);
  // glass down from there, a pillar at each corner
  const down = (k) => edge.map(({ x, y, nx, ny }) => { const by = 9 + k * (nx < 0 ? mix(70, 560, nx * nx) : mix(70, 430, nx * nx)); return [x + nx * by, y + ny * by, roofAt(x, y) - 22 - 300 * k]; });
  skin(out, [0, 0.25, 0.5, 0.75, 1].map(down), true, (i, j) => (edge[j].corner ? PAINT : GLASS));
  // the opening: its seal, the lining's edge, and the dark inside
  skin(out, [grown(hole, 9, 0), grown(hole, 7, 4), grown(hole, 1, 4), grown(hole, 0, 0)], true, SEAL);
  skin(out, [lift(hole, 0), lift(hole, -34)], true, LINING);
  // the glass panel, slid back over the roof
  const panel = loop(OPENING.x1 + 26, OPENING.x1 + 26 + 372, OPENING.half - 6, 54);
  skin(out, [grown(panel, 0, 9), grown(panel, 0, 14), grown(panel, -3, 16)], true, SEAL);
  skin(out, [0, 0.35, 0.7, 1].map((k) => panel.map(({ x, y, nx, ny }) => { const [mx, my] = [OPENING.x1 + 212, 0], q = [mix(x - 3 * nx, mx, k), mix(y - 3 * ny, my, k)]; return [q[0], q[1], roofAt(...q) + 16]; })), true, GLASS);
  return done(out);
}

// What is seen through the opening: plain dark, darker with depth, without a light of its own.
function cabinMesh() {
  const out = mesh(), hole = loop(OPENING.x0, OPENING.x1, OPENING.half, OPENING.round), down = [34, 110, 200, 320, 760];
  skin(out, down.map((by) => hole.map(({ x, y }) => [x, y, roofAt(x, y) - by])), true, (i) => [0, 1, 2].map((c) => mix(DARK[c], DEEP[c], Math.min(1, i / 3))));
  skin(out, [hole.map(({ x, y }) => [x, y, roofAt(x, y) - 760]), hole.map(() => [STICK.x, 0, ROOF - 760])], true, DEEP);
  return done(out);
}

// ---- The air: thin streaks that come from ahead and pass over and under it ----
export const AIR_VIEW = [-0.584, -0.696, 0.418]; // (about the way to the eye in this scene: their flat side is turned to it)
const RUN = 1900, STEPS = 18;
// [y, z, where along its way it is at the start (0 to 1), length, speed]: all of them clear of the farthest the prototype swings, and of the stick
export const LANES = Object.freeze([[-70, 168, 0.05, 360, 1750], [40, 196, 0.42, 420, 1900], [150, 172, 0.7, 340, 1820], [-190, 190, 0.86, 400, 1860], [240, 206, 0.24, 360, 1780], [-20, 236, 0.6, 330, 1950], [-120, -168, 0.33, 380, 1800], [110, -176, 0.92, 360, 1880], [-250, -182, 0.63, 400, 1760], [230, -160, 0.12, 340, 1840],
  [-330, 60, 0.5, 330, 1900], [-340, -70, 0.02, 380, 1800], [340, 20, 0.77, 390, 1850], [330, 110, 0.36, 330, 1790], [90, 262, 0.16, 380, 1830], [-130, 250, 0.34, 350, 1890], [-300, 150, 0.72, 370, 1810], [300, -80, 0.55, 360, 1870], [190, 250, 0.95, 340, 1770], [10, 172, 0.8, 380, 1850]].map(Object.freeze));
const AIR = {
  name: 'proto_air', group: 'proto_air', shadow: false, renderOrder: 4, vertices: LANES.length * (STEPS + 1) * 2, material: { color: '#9db4c8', basic: true, transparent: true, side: 'double', toneMapped: false },
  index: () => Uint32Array.from(LANES.flatMap((lane, i) => Array.from({ length: STEPS }, (unused, k) => { const a = (i * (STEPS + 1) + k) * 2; return [a, a + 1, a + 3, a, a + 3, a + 2]; }).flat())),
  changed: (pose) => pose.channels.gust || 0,
  positions(pose, array) {
    const s = pose.channels.gust || 0;
    LANES.forEach(([y, z, from, length, speed], i) => {
      const head = ((from * RUN + s * speed) % RUN) - 850, far = Math.hypot(y, z);
      const place = (x) => { const by = 1 + 24 / far * Math.exp(-(((x - 30) / 270) ** 2)); return [x, y * by, z * by]; };
      for (let k = 0; k <= STEPS; k++) {
        const u = k / STEPS, x = head - length * (1 - u), p = place(x), q = place(x + 1), d = [1, q[1] - p[1], q[2] - p[2]];
        const side = [d[1] * AIR_VIEW[2] - d[2] * AIR_VIEW[1], d[2] * AIR_VIEW[0] - d[0] * AIR_VIEW[2], d[0] * AIR_VIEW[1] - d[1] * AIR_VIEW[0]], l = Math.hypot(...side) || 1;
        // (pointed at both ends, and to nothing where its way starts and ends)
        const half = 1.1 * Math.sin(Math.PI * u) ** 0.7 * smooth((x + 560) / 280) * smooth((760 - x) / 300) / l;
        for (const e of [-1, 1]) array.set(at(p[0] + side[0] * half * e, p[1] + side[1] * half * e, p[2] + side[2] * half * e), (i * (STEPS + 1) + k) * 6 + (e > 0 ? 3 : 0));
      }
    });
  },
};

// ---- The swing ----
// Degrees about the stick (nose to either side) and of the stick itself about the hand, s seconds after the air starts. It grows, never settles
// into one beat and leans to one side before the other: a picture of "very unstable", not a measurement.
export function swingAt(s) {
  if (!(s > 0)) return { yaw: 0, lean: 0, side: 0 };
  const grow = smooth(s / 4.4), wave = 2 * Math.PI * (0.52 * s + 0.045 * s * s) + 0.9 * Math.sin(1.31 * s) + 0.35 * Math.sin(2.9 * s + 0.6);
  const yaw = (5 * smooth(s / 0.8) + 37 * grow) * Math.sin(wave) * (0.86 + 0.354 * Math.sin(2.3 * s + 1)) + 13 * grow * Math.sin(1.05 * s + 0.4);
  return { yaw, lean: 2.6 * smooth(s / 1.2) + 1.5 * grow * Math.sin(5.1 * s + 0.8 * Math.sin(1.7 * s)), side: 3.4 * grow * Math.sin(wave - 1.1) };
}
const FINISH = Object.freeze({ color: '#a3a4a1', roughness: 0.82, offset: 2, shader: Object.freeze({
  // the print's own layers, very faint; they even out where they are finer than the picture can show
  key: 'javelin-first-print', uniforms: {}, vertexHead: 'varying float vPrintAt;', vertex: [['#include <begin_vertex>', `#include <begin_vertex>\n\tvPrintAt = position.x / ${(2.4 * MM).toFixed(8)};`]],
  fragmentHead: 'varying float vPrintAt;', fragment: [['#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= 1.0 + 0.05 * sin(6.2831853 * vPrintAt) * (1.0 - smoothstep(0.2, 0.6, fwidth(vPrintAt)));']],
}) });
export const FINS = Object.freeze([0, 1, 2, 3].map((k) => `proto_stabilizer_${k + 1}`)), WINGS = Object.freeze(QUARTERS.map((q) => `proto_wing_${q}`));
export const PROTOTYPE = Object.freeze(['proto_body', ...WINGS, ...FINS]), TEST = Object.freeze(['proto_stick', 'proto_car', 'proto_cabin', 'proto_air']);
export const PARTS = Object.freeze([
  { name: 'proto_body', group: 'prototype', build: bodyMesh, material: FINISH },
  ...QUARTERS.map((q) => ({ name: `proto_wing_${q}`, group: 'prototype', body: { of: `wing_${q}` }, material: FINISH })),
  ...FINS.map((name, k) => ({ name, group: 'prototype', build: () => finMesh(k), material: FINISH })),
  { name: 'proto_stick', group: 'proto_stick', build: stickMesh, material: { color: '#b99b6b', roughness: 0.7 } },
  { name: 'proto_car', group: 'proto_car', cast: false, build: carMesh, material: { color: '#ffffff', vertexColors: true, roughness: 0.68, side: 'double', machine: true } },
  { name: 'proto_cabin', group: 'proto_car', shadow: false, build: cabinMesh, material: { color: '#ffffff', vertexColors: true, basic: true, side: 'double', machine: true } },
  AIR,
]);
export const CHANNELS = Object.freeze(['proto', 'fins', 'finned', 'stick', 'car', 'air', 'gust', 'swing']);
const OUT = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]], SLIDE = 46, HAND = at(STICK.x, 0, GRIP);
// Where each stands. proto: the prototype laid over the aircraft, 0 to 1; finned: its four stabilizers in their places, 0 to 1; or fins: 0 to 4, sliding on
// one after another; stick: 0 below the roof, 1 through the body; car, air: 0 to 1; gust: seconds of air; swing: how much of the swing is let through.
export function partAt(name, c, wings) {
  const move = c.swing > 0 ? swingAt(c.gust || 0) : null, held = move ? times(about([0, 1, 0], move.lean * c.swing), about([1, 0, 0], move.side * c.swing)) : [0, 0, 0, 1];
  const round = (p, q) => turned(q, p.map((v, k) => v - HAND[k])).map((v, k) => v + HAND[k]);
  if (name === 'proto_car' || name === 'proto_cabin') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: c.car > 0, fade: { focus: at(STICK.x + 20, 0, ROOF), near: 330 * MM, far: FAR * MM, presence: c.car || 0 } };
  if (name === 'proto_air') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: c.air > 0, opacity: 0.75 * (c.air || 0) };
  if (name === 'proto_stick') { const k = c.stick || 0; return { position: round([0, 0, -(1 - k) * 400 * MM], held), quaternion: held, visible: k > 0, opacity: smooth(k / 0.16) }; }
  const q = move ? times(held, about([0, 0, 1], move.yaw * c.swing)) : held, fin = FINS.indexOf(name); const own = wings?.[name]; let by = own?.position || [0, 0, 0], shown = c.proto || 0;
  if (fin >= 0) { const k = clamp((c.fins || 0) - fin); by = OUT[fin].map((v) => v * SLIDE * (1 - k) * MM); shown *= Math.max(c.finned || 0, smooth(k / 0.45)); if (c.finned > 0) by = [0, 0, 0]; }
  return { position: move ? round(by, q) : by, quaternion: own ? times(q, own.quaternion) : q, visible: shown > 0, opacity: shown };
}
