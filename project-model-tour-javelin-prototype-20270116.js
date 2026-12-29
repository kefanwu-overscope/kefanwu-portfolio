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
const FAR = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches ? 620 : 760;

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
const TINT = linear('#1b2228'), BLACK = linear('#101214'), SEAL = linear('#1c1e20'), LINING = linear('#a9adb0'), TRACK = linear('#4a4e52'), RIM = linear('#7fb3a4'), DARK = linear('#45494e'), DEEP = linear('#1d1f22');
export const OPENING = Object.freeze({ x0: STICK.x - 190, x1: STICK.x + 190, half: 350, round: 60 });
// The car is any car: a painted roof between two dark roof channels, a windscreen under its front edge, the body's own rail and side glass along each
// side, two roof rails, and the sunroof's glass panel slid back. Plain and schematic (nobody recorded the car); no maker's shape, name or badge.
const SIDE = 500, FRONT = -400, REAR = 900;                       // the roof panel's edges
const bow = (x, y) => x - 46 * (1 - (y / SIDE) ** 2) * smooth((OPENING.x0 - 12 - x) / 215); // (its front edge is bowed forward)
const past = (d) => 0.54 * (d - 46 * (1 - Math.exp(-d / 46)));    // how far the windscreen and its pillars have dropped, d mm ahead of the roof's edge
const ahead = (x) => Math.max(0, FRONT + 8 - x);
const sideAt = (x, across, down) => { const d = ahead(x), y = across + 0.17 * d; return [y, roofAt(Math.max(x, FRONT), SIDE + 12) - past(d) + down]; };
const lined = (a, b, n) => Array.from({ length: n + 1 }, (unused, k) => mix(a, b, k / n));
const ALONG = [...lined(-900, -430, 12), ...lined(-410, -330, 5), ...lined(-280, REAR, 22)];
function paintMesh() {
  const out = mesh(), hole = loop(OPENING.x0, OPENING.x1, OPENING.half, OPENING.round), edge = loop(FRONT, REAR, SIDE, 46);
  // the roof, from the opening's seal out to its own edge, where it folds down
  const across = [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.78, 0.88, 0.95, 0.985, 1];
  skin(out, [...across.map((k) => hole.map((a, j) => { const b = edge[j], y = mix(a.y + a.ny * 9, b.y, k), x = bow(mix(a.x + a.nx * 9, b.x, k), y); return [x, y, roofAt(x, y) - (k === 1 ? 2.5 : k > 0.98 ? 0.6 : 0)]; })), edge.map(({ x, y }) => { const at = bow(x, y); return [at, y, roofAt(at, y) - 10]; })]);
  // the body beside it: over the doors, and on down as the windscreen's pillar
  const section = [[509, -12], [510, -3], [514, 0], [524, -1], [538, -7], [551, -18], [560, -34], [563, -52], [560, -62]];
  for (const s of [1, -1]) skin(out, ALONG.map((x) => section.map(([across, down]) => { const [y, z] = sideAt(x, across, down); return [x, s * y, z]; })), false);
  return done(out);
}
function trimMesh() {
  const out = mesh(), hole = loop(OPENING.x0, OPENING.x1, OPENING.half, OPENING.round);
  const lift = (dz, by = 0) => hole.map(({ x, y, nx, ny }) => [x + nx * by, y + ny * by, roofAt(x, y) + dz]);
  // the roof's two channels, the gap over the windscreen, the seal over the side glass
  for (const s of [1, -1]) {
    skin(out, ALONG.filter((x) => x >= FRONT).map((x) => [SIDE - 1, SIDE + 11].map((y) => [x, s * y, roofAt(x, SIDE) - 8])), false, SEAL);
    skin(out, ALONG.map((x) => [[561, -60], [566, -62], [568, -72], [566, -76]].map(([across, down]) => { const [y, z] = sideAt(x, across, down); return [x, s * y, z]; })), false, SEAL);
  }
  skin(out, lined(-SIDE - 8, SIDE + 8, 30).map((y) => [2, -12].map((d) => { const x = bow(FRONT, clamp(y, -SIDE, SIDE)) + d; return [x, y, roofAt(x, y) - 7]; })), false, SEAL);
  // below the roof's front corners, where it, the windscreen and the pillar meet: nothing is seen through there
  for (const s of [1, -1]) skin(out, lined(-520, -330, 8).map((x) => lined(430, 514, 4).map((y) => { const d = ahead(x); return [x, s * (y + 0.17 * d), roofAt(Math.max(x, FRONT), SIDE) - past(d) - 26]; })), false, SEAL);
  // the opening's seal, a soft black bead, and the lining's edge below it with the panel's two tracks
  skin(out, [lift(-1, 10), lift(3, 8.5), lift(4.6, 5), lift(3.6, 1.2), lift(-2, 0)], true, SEAL);
  skin(out, [lift(-2), lift(-34)], true, LINING);
  for (const s of [1, -1]) for (const [a, b] of [[[334, -12], [334, -22]], [[334, -22], [322, -22]], [[322, -22], [322, -27]]]) skin(out, lined(OPENING.x0 + 40, OPENING.x1 - 4, 8).map((x) => [a, b].map(([y, dz]) => [x, s * y, roofAt(x, y) + dz])), false, TRACK);
  return done(out);
}
function glassMesh() {
  const out = mesh(), wide = SIDE - 4, cols = [-1, -0.97, -0.945, ...lined(-0.9, 0.9, 20), 0.945, 0.97, 1], rows = [0, 14, 30, 44, 52, 70, 100, 150, 220, 300, 390, 500];
  // the windscreen, with its printed black border
  skin(out, rows.map((d) => cols.map((c) => { const y0 = c * wide, x0 = bow(FRONT, y0) - 10, out2 = 0.17 * d * c; return [x0 - d, y0 + out2, roofAt(x0, y0) - 5 - past(d) - 3 * (d < 14 ? 1 - d / 14 : 0)]; })), false, (i, j) => { const k = Math.min(1, Math.max(0, (rows[i] - 40) / 14)) * Math.min(1, Math.max(0, (0.955 - Math.abs(cols[j])) / 0.012)); return [0, 1, 2].map((n) => mix(BLACK[n], TINT[n], k)); });
  // the side glass, from the seal down and out, a black pillar between the doors
  const xs = [...ALONG, 168, 169, 246, 247].sort((a, b) => a - b), floor = ROOF - 430;
  for (const s of [1, -1]) skin(out, xs.map((x) => lined(0, 1, 5).map((k) => { const [y, z] = sideAt(x, 565, -75), down = Math.max(0, z - floor); return [x, s * (y + 0.33 * down * k), z - down * k]; })), false, (i) => (xs[i] > 168 && xs[i] < 247 ? BLACK : TINT));
  return done(out);
}
function panelMesh() {
  // the glass panel, slid back over the roof: its own thickness, green where one looks into the cut edge, a printed black border
  const out = mesh(), x0 = OPENING.x1 + 26, x1 = x0 + 372, panel = loop(x0, x1, OPENING.half - 6, 54), mid = [(x0 + x1) / 2, 0], UPON = 11, THICK = 5;
  const inward = (by, dz) => panel.map(({ x, y, nx, ny }) => { const q = [x - nx * by, y - ny * by]; return [q[0], q[1], roofAt(...q) + dz]; });
  skin(out, [inward(26, UPON - 7), inward(4, UPON - 7), inward(4, UPON)], true, SEAL);
  skin(out, [inward(3, UPON), inward(0, UPON)], true, RIM); skin(out, [inward(0, UPON), inward(0, UPON + THICK - 1.2)], true, RIM);
  skin(out, [inward(0, UPON + THICK - 1.2), inward(1.4, UPON + THICK)], true, RIM);
  const top = [[1.4, 0], [30, 0], [40, 0.12], [46, 1]]; skin(out, top.map(([by]) => inward(by, UPON + THICK)), true, (i) => [0, 1, 2].map((n) => mix(BLACK[n], TINT[n], top[i][1])));
  const last = inward(46, UPON + THICK); skin(out, [0, 0.3, 0.65, 1].map((k) => last.map(([x, y]) => { const q = [mix(x, mid[0], k), mix(y, mid[1] + (y - mid[1]) * 0.35, k)]; return [q[0], q[1], roofAt(...q) + UPON + THICK]; })), true, TINT);
  const spine = last.map(([x, y]) => { const q = [mid[0], y * 0.35]; return [q[0], q[1], roofAt(...q) + UPON + THICK]; }); skin(out, [spine, spine.map(([x]) => [x, 0, roofAt(x, 0) + UPON + THICK])], true, TINT);
  return done(out);
}
function railMesh() {
  // one long bar over each side of the roof, its ends brought down to it, on two feet between
  const out = mesh(), oval = Array.from({ length: 16 }, (unused, k) => { const a = 2 * Math.PI * k / 16; return [10 * Math.cos(a), 8 * Math.sin(a)]; });
  const path = [...lined(-352, -300, 8), ...lined(-270, 760, 16)], high = (x) => -6 + 40 * smooth((x + 352) / 62);
  for (const s of [1, -1]) {
    const y = SIDE + 5; skin(out, path.map((x) => { const lean = Math.atan((high(x + 1) - high(x - 1)) / 2); return oval.map(([a, b]) => [x - Math.sin(lean) * b, s * (y + a), roofAt(x, y) + high(x) + Math.cos(lean) * b]); }));
    skin(out, [path[0]].flatMap((x) => [oval.map(([a, b]) => [x, s * y, roofAt(x, y) - 6]), oval.map(([a, b]) => [x, s * (y + a), roofAt(x, y) - 6 + b])]));
    for (const at of [10, 380]) skin(out, [[-10, 34, 9], [4, 27, 8], [22, 24, 7.5], [32, 30, 8]].map(([dz, l, w]) => Array.from({ length: 16 }, (unused, k) => { const a = 2 * Math.PI * k / 16; return [at + l * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5, s * (y + w * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5), roofAt(at, y) + dz]; })));
  }
  return done(out);
}

// What is seen through the opening: plain dark, darker with depth, without a light of its own; only its inner faces, so that nothing of it shows beyond the roof.
function cabinMesh() {
  const out = mesh(), hole = loop(OPENING.x0, OPENING.x1, OPENING.half, OPENING.round).reverse(), down = [34, 90, 150, 220, 290];
  skin(out, down.map((by) => hole.map(({ x, y }) => [x, y, roofAt(x, y) - by])), true, (i) => [0, 1, 2].map((c) => mix(DARK[c], DEEP[c], Math.min(1, i / 3))));
  skin(out, [hole.map(({ x, y }) => [x, y, roofAt(x, y) - 290]), hole.map(() => [STICK.x, 0, ROOF - 290])], true, DEEP);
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
// The car's lacquer and glass out of doors: at a slant they mirror the sky, bright overhead and darker towards the horizon, over their own colour.
// (haze: glass, how far from the opening, mm, it begins to pale and is as pale as the sky: dark glass fading into the page's white looks like smoke)
const lacquer = (mirror, haze = null) => Object.freeze({ key: `javelin-car-sky${haze ? `-glass-${haze.join('-')}` : ''}`, uniforms: { uCarMirror: mirror }, ...(haze ? { vertexHead: 'varying vec3 vCarAt;', vertex: [['#include <begin_vertex>', `#include <begin_vertex>\n\tvCarAt = position;`]] } : {}),
	fragmentHead: `uniform float uCarMirror;${haze ? '\nvarying vec3 vCarAt;' : ''}`, fragment: [['#include <opaque_fragment>', `
	{ vec3 carEye = normalize(vViewPosition), carFace = normalize(normal), carBack = inverseTransformDirection(reflect(-carEye, carFace), viewMatrix);
	float carSlant = 0.045 + 0.955 * pow(1.0 - clamp(dot(carEye, carFace), 0.0, 1.0), 5.0);
	vec3 carSky = mix(vec3(0.13, 0.16, 0.19), vec3(0.93, 0.97, 1.0), smoothstep(0.26, 0.54, carBack.y + 0.05 * sin(5.0 * carBack.x + 1.0))) * (1.0 - 0.35 * smoothstep(0.6, 0.95, carBack.y));
	outgoingLight = mix(outgoingLight, carSky, min(0.85, uCarMirror * carSlant));${haze ? `
	outgoingLight = mix(outgoingLight, vec3(0.70, 0.76, 0.80), smoothstep(${haze[0].toFixed(1)}, ${haze[1].toFixed(1)}, distance(vCarAt, vec3(${at(STICK.x - 80, 0, ROOF).map((v) => v.toFixed(5)).join(', ')})) / ${MM.toFixed(8)}));` : ''} }
	#include <opaque_fragment>`]] });
export const FINS = Object.freeze([0, 1, 2, 3].map((k) => `proto_stabilizer_${k + 1}`)), WINGS = Object.freeze(QUARTERS.map((q) => `proto_wing_${q}`));
export const PROTOTYPE = Object.freeze(['proto_body', ...WINGS, ...FINS]), CAR = Object.freeze(['proto_car', 'proto_car_glass', 'proto_car_panel', 'proto_car_trim', 'proto_car_rail', 'proto_cabin']), TEST = Object.freeze(['proto_stick', ...CAR, 'proto_air']);
export const PARTS = Object.freeze([
  { name: 'proto_body', group: 'prototype', build: bodyMesh, material: FINISH },
  ...QUARTERS.map((q) => ({ name: `proto_wing_${q}`, group: 'prototype', body: { of: `wing_${q}` }, material: FINISH })),
  ...FINS.map((name, k) => ({ name, group: 'prototype', build: () => finMesh(k), material: FINISH })),
  { name: 'proto_stick', group: 'proto_stick', build: stickMesh, material: { color: '#b99b6b', roughness: 0.7 } },
  { name: 'proto_car', group: 'proto_car', cast: false, build: paintMesh, material: { color: '#5d666e', roughness: 0.34, metalness: 0.3, side: 'double', shader: lacquer(4.2), machine: true } },
  { name: 'proto_car_glass', group: 'proto_car', cast: false, build: glassMesh, material: { color: '#ffffff', vertexColors: true, roughness: 0.12, side: 'double', shader: lacquer(1.8, [250, 480]), machine: true } },
  { name: 'proto_car_panel', group: 'proto_car', build: panelMesh, material: { color: '#ffffff', vertexColors: true, roughness: 0.12, side: 'double', shader: lacquer(1.8, [170, 520]), machine: true } },
  { name: 'proto_car_trim', group: 'proto_car', cast: false, build: trimMesh, material: { color: '#ffffff', vertexColors: true, roughness: 0.62, side: 'double', machine: true } },
  { name: 'proto_car_rail', group: 'proto_car', build: railMesh, material: { color: '#b3b8bc', roughness: 0.34, metalness: 0.8, side: 'double', machine: true } },
  { name: 'proto_cabin', group: 'proto_car', shadow: false, build: cabinMesh, material: { color: '#ffffff', vertexColors: true, basic: true, side: 'front', machine: true } },
  AIR,
]);
export const CHANNELS = Object.freeze(['proto', 'fins', 'finned', 'stick', 'car', 'air', 'gust', 'swing']);
const OUT = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]], SLIDE = 46, HAND = at(STICK.x, 0, GRIP);
// (how far from the opening the car goes white: the dark parts sooner than the paint)
const CLEARS = { proto_cabin: { near: 2000 * MM, far: 3000 * MM }, proto_car_glass: { near: 330 * MM, far: 0.8 * FAR * MM } };
// Where each stands. proto: the prototype laid over the aircraft, 0 to 1; finned: its four stabilizers in their places, 0 to 1; or fins: 0 to 4, sliding on
// one after another; stick: 0 below the roof, 1 through the body; car, air: 0 to 1; gust: seconds of air; swing: how much of the swing is let through.
export function partAt(name, c, wings) {
  const move = c.swing > 0 ? swingAt(c.gust || 0) : null, held = move ? times(about([0, 1, 0], move.lean * c.swing), about([1, 0, 0], move.side * c.swing)) : [0, 0, 0, 1];
  const round = (p, q) => turned(q, p.map((v, k) => v - HAND[k])).map((v, k) => v + HAND[k]);
  if (CAR.includes(name)) return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: c.car > 0, fade: { focus: at(STICK.x - 80, 0, ROOF), ...(CLEARS[name] || { near: 380 * MM, far: FAR * MM }), presence: c.car || 0 } };
  if (name === 'proto_air') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: c.air > 0, opacity: 0.75 * (c.air || 0) };
  if (name === 'proto_stick') { const k = c.stick || 0; return { position: round([0, 0, -(1 - k) * 400 * MM], held), quaternion: held, visible: k > 0, opacity: smooth(k / 0.16) }; }
  const q = move ? times(held, about([0, 0, 1], move.yaw * c.swing)) : held, fin = FINS.indexOf(name); const own = wings?.[name]; let by = own?.position || [0, 0, 0], shown = c.proto || 0;
  if (fin >= 0) { const k = clamp((c.fins || 0) - fin); by = OUT[fin].map((v) => v * SLIDE * (1 - k) * MM); shown *= Math.max(c.finned || 0, smooth(k / 0.45)); if (c.finned > 0) by = [0, 0, 0]; }
  return { position: move ? round(by, q) : by, quaternion: own ? times(q, own.quaternion) : q, visible: shown > 0, opacity: shown };
}
