// The AURA luggage robot's front swerve module in its final layout, as plain numbers and meshes. No file access here: build.mjs writes the
// package, clearance.mjs moves it, kit.mjs says where things stand when it runs, check.mjs and tools/room-tests/aura-model.test.mjs look at the result.
//
// FRAME, millimetres: the steering axis stands on the ground at the origin. u points outboard (along the wheel's axle, away from the robot's middle),
// v toward the robot's front edge, w up. Everything is drawn for the module that was photographed (module 1); the package's rest pose is the other front
// module, the published one, which is its mirror image: package x = -u. The gear motor is a bought, handed part and is not mirrored: see `motor`.
//
// Every part says where its shape comes from (`from`): cad, measured (read off a photograph with the camera worked out from known holes), photo (looks,
// proportions by eye) or schematic. README.md's table is written from these words (build.mjs --table).
import { PLATES } from './outlines.mjs';
import { along, bar, boredWall, circle, cross, empty, hexNut, lofted, merge, moved, plate, rounded, rectangle, slot, socketScrew, threaded, through, tube, turned, unit, wedge } from './mesh.mjs';
import { AXLE, DRIVE, DRIVES, FLAT, LEVEL, linkPlaces, OLD_STEERING, ORIGIN, pitchRadius, SECOND_MODULE_MM, SIDE_A, SIDE_B, STACK, STEERING, UNITS_PER_MM } from '../../project-model-tour-aura-kit-20261223.js';
// (the numbers the page's tour needs too, the chains and the opening live with it)
export { AXLE, DRIVE, DRIVES, fadeAt, flatPoint, LEVEL, OLD_STEERING, OPENING, openingAt, ORIGIN, SECOND_MODULE_MM, SLIDE, STACK, STEERING, UNITS_PER_MM } from '../../project-model-tour-aura-kit-20261223.js';

const RAD = Math.PI / 180;

// ---- finishes ----
const mm = (v) => v * UNITS_PER_MM;
// (chosen on the site's own lights: a face that looks up at the sky has to stay greyer than the white page, a dark chain dark.) `grain`: a fine, faint speckle.
const grain = (axis, tone = 0.035, scale = 150) => ({ bare: { axis, scale, tone, cut: 1 } });
// `rings`: the faint rings a turning tool leaves round a body that was turned about `axis`.
const rings = (axis, pitch, line) => ({ print: { axis, from: -2, to: 2, pitch: mm(pitch), width: 0.4, line } });
export const SLOTS = [
  { name: 'Silver-grey paint', srgb: '#777e82', metalness: 0.08, roughness: 0.56, fill: 0.02, finish: { specular: 0.55, ...grain([0, 0, 1], 0.03) } },
  // (one slot for each way a sheet lies: the finish tells a rolled face from a cut edge by the sheet's own normal)
  ...[['sides', [1, 0, 0]], ['base', [0, 0, 1]], ['bar', [0, 1, 0]]].map(([lies, axis]) => ({ name: `Bare steel, ${lies}`, srgb: '#8c8f91', metalness: 0.5, roughness: 0.6, finish: { bare: { axis, scale: 34, tone: 0.1, cut: 0.94 } } })),
  { name: 'Weld bead', srgb: '#ffffff', metalness: 0.75, roughness: 0.46, vertexColors: true },
  { name: 'Zinc-plated steel', srgb: '#7d868e', metalness: 0.62, roughness: 0.46, fill: 0.02 },
  { name: 'Zinc-plated steel, turned', srgb: '#9fa6ab', metalness: 0.78, roughness: 0.36, finish: rings([1, 0, 0], 0.5, '#959ca1') },
  { name: 'Satin steel', srgb: '#8d8c86', metalness: 0.7, roughness: 0.48 },
  { name: 'Nickel chain', srgb: '#b2aea4', metalness: 0.8, roughness: 0.38 },
  { name: 'Dark chain', srgb: '#3a3028', metalness: 0.25, roughness: 0.62, finish: { specular: 0.4 } },
  { name: 'Bright pin ends', srgb: '#bab7af', metalness: 0.75, roughness: 0.38 },
  { name: 'Black oxide', srgb: '#26272a', metalness: 0.55, roughness: 0.4 },
  { name: 'Bearing steel', srgb: '#8e9091', metalness: 0.78, roughness: 0.4 },
  { name: 'Machined aluminium', srgb: '#bfc3c5', metalness: 0.8, roughness: 0.34 },
  { name: 'Cast aluminium', srgb: '#97979a', metalness: 0.55, roughness: 0.52 },
  { name: 'Gloss black motor can', srgb: '#0d0e10', metalness: 0, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.4, finish: { specular: 0.25 } },
  { name: 'Black seal', srgb: '#131416', metalness: 0, roughness: 0.62 },
  { name: 'Tyre rubber', srgb: '#454648', metalness: 0, roughness: 0.9, finish: { specular: 0.35 } },
  { name: 'Dark silver wheel paint', srgb: '#7d8184', metalness: 0.7, roughness: 0.3 },
  { name: 'Black print', srgb: '#1b1c1e', metalness: 0, roughness: 0.58, finish: { specular: 0.6, print: { axis: [1, 0, 0], from: -2, to: 2, pitch: mm(0.5), width: 0.35, line: '#202124' } } },
  { name: 'Black print, flat', srgb: '#222326', metalness: 0, roughness: 0.68, finish: { specular: 0.6, print: { axis: [0, 0, 1], from: -2, to: 3, pitch: mm(0.5), width: 0.35, line: '#282a2d' }, bare: { axis: [0, 0, 1], scale: 150, tone: 0.08, cut: 1 } } },
  { name: 'Blue print', srgb: '#1b2a80', metalness: 0, roughness: 0.55, finish: { specular: 0.12, print: { axis: [0, 0, 1], from: -2, to: 3, pitch: mm(0.5), width: 0.35, line: '#202f88' } } },
  { name: 'Green print', srgb: '#3f9a3c', metalness: 0, roughness: 0.56, finish: { specular: 0.4 } },
  { name: 'Black laminations', srgb: '#191a1b', metalness: 0, roughness: 0.6, finish: { specular: 0.25, print: { axis: [0, 0, 1], from: -2, to: 3, pitch: mm(1), width: 0.4, line: '#242528' } } },
  { name: 'Black painted metal', srgb: '#1a1b1d', metalness: 0, roughness: 0.52, finish: { specular: 0.3 } },
  { name: 'Yellow zinc', srgb: '#b8924a', metalness: 0.95, roughness: 0.34 },
  { name: 'White nylon', srgb: '#d9d7d0', metalness: 0, roughness: 0.5 },
  { name: 'Deck screws', srgb: '#26272a', metalness: 0.55, roughness: 0.4 },
  { name: 'Maple', srgb: '#ffffff', metalness: 0, roughness: 0.55, vertexColors: true, finish: { specular: 0.6, ...grain([0, 0, 1], 0.05, 9) } },
];

// ---- small helpers ----
const disc = (points, holes, depth, axis, at, options) => through(plate(points, holes, depth, options), along(axis, at));
const ring = ([a, b, r], n) => circle(a, b, r, n);
// A hole with the short slit a cutting jet leaves where it starts: the slit points along `way` (radians).
export function nicked([x, y, r], way, long = 3.6, wide = 0.7) {
  const half = Math.asin(wide / 2 / r), n = 30, out = [];
  for (let i = 0; i <= n; i++) { const t = way + half + (2 * Math.PI - 2 * half) * i / n; out.push([x + r * Math.cos(t), y + r * Math.sin(t)]); }
  const c = Math.cos(way), s = Math.sin(way), far = r + long;
  out.push([x + far * c + wide / 2 * s, y + far * s - wide / 2 * c], [x + far * c - wide / 2 * s, y + far * s + wide / 2 * c]);
  return out;
}
// A chain wheel's outline: the roller seats stand on the pitch circle, `phase` is the angle of one of the gaps.
export function sprocketOutline({ teeth, pitch, roller, phase = 0, tip = 3, seat = 5, over = 0 }) {
  const R = pitchRadius(teeth, pitch), outer = pitch * (0.6 + 1 / Math.tan(Math.PI / teeth)) / 2 + over, r = roller / 2 * 1.03, step = 2 * Math.PI / teeth, out = [];
  for (let k = 0; k < teeth; k++) {
    const a = phase + k * step, c = Math.cos(a), s = Math.sin(a), wide = 62 * RAD;
    for (let i = 0; i < seat; i++) { const t = -wide + 2 * wide * i / (seat - 1), x = R - r * Math.cos(t), y = r * Math.sin(t); out.push([x * c - y * s, x * s + y * c]); }
    const from = Math.atan2(r * Math.sin(wide), R - r * Math.cos(wide)), rest = step - 2 * from;
    for (let i = 0; i < tip; i++) { const f = tip === 1 ? 0.5 : i / (tip - 1), t = a + step / 2 + (f - 0.5) * rest * 0.42, q = outer - (tip > 2 && (i === 0 || i === tip - 1) ? pitch * 0.045 : 0); out.push([q * Math.cos(t), q * Math.sin(t)]); }
  }
  return out;
}

// ---- chains ----
export const CHAIN = {
  steering: { pitch: 6.35, inner: 3.18, sheet: 0.75, high: [5.9, 5.1], roller: 3.3, pin: 2.3, over: 0.62, detail: { ends: 12, round: 20 } },
  drive: { pitch: 12.7, inner: 3.4, sheet: 1, high: [9.4, 8.6], roller: 7.75, pin: 3.6, over: 0.45, detail: { ends: 20, round: 36 } },
};
// One link of a chain, along +x from its first pin, in the chain's plane, centred on it. `outer`: the pair with the pins.
function linkPlate(pitch, high, ends = 6) {
  const r = high / 2, waist = r * 0.74, a = 52 * RAD, out = [];
  for (let i = 0; i <= ends; i++) { const t = a + (2 * Math.PI - 2 * a) * i / ends; out.push([r * Math.cos(t), r * Math.sin(t)]); }
  out.push([pitch / 2, -waist]);
  for (let i = 0; i <= ends; i++) { const t = Math.PI + a + (2 * Math.PI - 2 * a) * i / ends; out.push([pitch + r * Math.cos(t), r * Math.sin(t)]); }
  out.push([pitch / 2, waist]);
  return out;
}
export function linkMeshes({ pitch, inner, sheet, high, roller, pin, over }, { ends = 6, round = 10 } = {}) {
  const gap = 0.06, sheets = (h, from) => [1, -1].map((s) => moved(plate(linkPlate(pitch, h, ends), [], sheet, { bevel: sheet * 0.22, crease: 1 }), [0, 0, s > 0 ? from : -from - sheet]));
  const rollers = [0, pitch].map((x) => moved(turned([[roller / 2, -inner / 2], [roller / 2, inner / 2]], round), [x, 0, 0]));
  const face = inner / 2 + 2 * sheet + gap, ends2 = [0, pitch].flatMap((x) => [1, -1].map((s) => through(turned([[pin / 2, 0], [pin / 2, over * 0.55], [pin / 2 * 0.72, over], [0, over]], round, { crease: 0.9 }), { o: [x, 0, s * face], a: [1, 0, 0], b: [0, s, 0], c: [0, 0, s] })));
  return { inner: merge(sheets(high[0], inner / 2), rollers), outer: merge(sheets(high[1], inner / 2 + sheet + gap)), pins: merge(ends2) };
}
// The whole chain as it stands, baked: plates and pin ends apart (they are different metals on the dark one).
function bakedChain(kind, pins, axis, at) {
  const links = linkMeshes(CHAIN[kind], CHAIN[kind].detail), frame = along(axis, at), body = [], ends = [];
  linkPlaces(pins).forEach(([x, y, t], i) => {
    const set = { o: [x, y, 0], a: [Math.cos(t), Math.sin(t), 0], b: [-Math.sin(t), Math.cos(t), 0], c: [0, 0, 1] }, odd = i % 2;
    body.push(through(odd ? links.outer : links.inner, set)); if (odd) ends.push(through(links.pins, set));
  });
  return { body: through(merge(body), frame), ends: through(merge(ends), frame) };
}

// ---- welds ----
// A bead run by hand along a line: its width, height and ripple wander, it swells where the rod was taken up again and runs out at both ends. `out` is the way it
// stands off the seam; `corner`: it fills the corner between two plates at right angles, its toes on both. `wild`: how much more than that its width and height wander; `stray`: how far
// (millimetres) its toe on the first plate runs out in ragged spots. `ripple`: how much of its height the ripples take. `lumps`: [place along it, half its length, height] of small drops standing on it. Its colours are the bare one's: steel, a little straw on the crown, blue-brown at the feet.
export function bead({ from, to, out, wide = 5.6, high = 1.3, corner = false, seed = 1, wild = 1, stray = 0, ripple = 0.1, lumps = [] }) {
  const way = unit(to.map((v, i) => v - from[i])), o = unit(out), side = cross(way, o), long = Math.hypot(...to.map((v, i) => v - from[i])), m = { ...empty(), color: [] }, n = Math.max(6, Math.round(long / 0.42)), k = 10;
  const hash = (i) => { const v = Math.sin(127.1 * i + 311.7 * seed) * 43758.5453; return v - Math.floor(v); }, noise = (x) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return 2 * (hash(i) + (hash(i + 1) - hash(i)) * t) - 1; };
  const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), straw = lin('#8d8b86'), gold = lin('#8b8272'), blue = lin('#626a78'), brown = lin('#776b5f'), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), at = [];
  const drop = (x, k) => lumps.reduce((t, l) => Math.max(t, (k ? l[k] : 1) * Math.exp(-(((x - l[0]) / l[1]) ** 2))), 0);
  const stops = []; for (let x = 13 + 9 * hash(91); x < long - 9; x += 21 + 13 * hash(stops.length + 57)) stops.push(x);   // where the rod was taken up again
  for (let i = 0, phase = 0; i <= n; i++) {
    const x = long * i / n, end = Math.min(1, Math.min(x, long - x) / (wide * 0.9)), round = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)), again = stops.reduce((t, stop) => Math.max(t, Math.exp(-(((x - stop) / 2.6) ** 2))), 0);
    phase += long / n / (2.1 * (1 + 0.42 * noise(x / 4.3 + 9)));
    const w = wide / 2 * (0.96 + wild * (0.17 * noise(x / 8.5) + 0.1 * noise(x / 2.7 + 3)) + 0.08 * again) * round * (1 + 0.16 * drop(x)), tall = high * Math.max(0.2, 0.92 + wild * (0.34 * noise(x / 6.1 + 20) + 0.2 * noise(x / 2.2 + 40)) + 0.45 * again) * end + drop(x, 2) * end, ran = stray * round * Math.max(0, 0.6 * noise(x / 1.9 + 70) + 0.55 * noise(x / 5.3 + 33) + 0.25), off = 0.35 * noise(x / 7.4 + 60), row = [];
    for (let j = 0; j <= k; j++) {
      const f = 2 * j / k - 1, lag = phase + 0.8 * f * f, t = lag - Math.floor(lag), r = t < 0.72 ? 0.5 - 0.5 * Math.cos(Math.PI * t / 0.72) : 0.5 + 0.5 * Math.cos(Math.PI * (t - 0.72) / 0.28);
      const h = tall * (1 - ripple + ripple * r) * Math.max(0, 1 - f * f) ** 0.62 + (corner ? w * 0.96 : 0) - 0.06;
      const run = f > 0 ? ran * f * f : 0;   // (on a corner the toe slides along its plate: out and down by as much)
      row.push([0, 1, 2].map((c) => from[c] + way[c] * x + side[c] * (f * w + off * round * (corner ? 0 : 1) + run) + o[c] * (h + (corner ? run : 0))));
      const tint = mix(mix(straw, gold, Math.min(1, Math.max(0, 0.35 * (1 - r) + 0.25 + 0.3 * noise(x / 5 + 80)))), mix(brown, blue, Math.min(1, Math.max(0, Math.abs(f) * 1.6 - 0.7) + (1 - end) * 0.4)), Math.min(1, Math.max(0, (Math.abs(f) - 0.55) * 1.7) + (1 - end) * 0.45));
      m.color.push(...tint);
    }
    at.push(row);
  }
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    const p = at[Math.max(0, i - 1)][j], q = at[Math.min(n, i + 1)][j], a = at[i][Math.max(0, j - 1)], b = at[i][Math.min(k, j + 1)];
    let nrm = cross(b.map((v, c) => v - a[c]), q.map((v, c) => v - p[c])); if (Math.hypot(...nrm) < 1e-9) nrm = o; nrm = unit(nrm); if (nrm[0] * o[0] + nrm[1] * o[1] + nrm[2] * o[2] < 0) nrm = nrm.map((v) => -v);
    m.position.push(...at[i][j]); m.normal.push(...nrm);
  }
  const back = cross(side, way), turnedRound = back[0] * o[0] + back[1] * o[1] + back[2] * o[2] > 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + 1, c = a + k + 1, d = c + 1; m.index.push(...(turnedRound ? [a, b, d, a, d, c] : [a, d, b, a, c, d])); }
  return m;
}

// ---- the plates ----
const NICKS = [[0, 90], [2, -30], [1, 75], [3, 100], [4, 80], [5, 95], [6, 85]];
// (the window first, then the holes, as rings of points; project-model-tour-aura-plates-20261223.js has the same)
export const OPENINGS = {
  sideA: () => { const { window, holes } = PLATES.sideA, way = Object.fromEntries(NICKS); return [window, ...holes.map((h, i) => nicked(h, (way[i] ?? 90) * RAD, h[2] > 10 ? 2.2 : 3.2, 0.6))]; },
  sideB: () => [PLATES.sideB.window, ...PLATES.sideB.holes.map((h) => ring(h, 48))],
  base: () => PLATES.base.holes.map((h) => ring(h, 20)),
};
const plates = {
  sideA: () => disc(PLATES.sideA.outline, OPENINGS.sideA(), 6.35, 'u', [SIDE_A[0], 0, 0]),
  sideB: () => disc(PLATES.sideB.outline, OPENINGS.sideB(), 6.35, 'u', [SIDE_B[0], 0, 0]),
  base: () => disc(PLATES.base.outline, OPENINGS.base(), 6.35, 'w', [0, 0, LEVEL.base[0]]),
  crossBar: () => {   // notched over the two arms' tabs; its two prongs stand a little proud of the outer arm (the motor mount lies against the other one)
    const way = unit([0, -0.998, 0.0605]), up = cross(way, [1, 0, 0]), o = [0, -94.4, 39.9];
    const end = (u, s, proud = 0) => [[u - s * proud, 0], [u - s * proud, 5.4], [u + s * 6.35, 5.4], [u + s * 6.35, 11.8], [u - s * proud, 11.8], [u - s * proud, 16.7]];
    return through(plate([...end(SIDE_B[1], -1, 2.5), ...end(SIDE_A[0], 1).reverse()], [], 6.35), { o, a: [1, 0, 0], b: up.map((v) => -v * Math.sign(-up[2])), c: way });
  },
  mountSide: () => disc(PLATES.mountSide.outline, [PLATES.mountSide.window, ...PLATES.mountSide.holes.map((h) => ring(h, 24))], 6.35, 'u', [-57.45, 0, 0]),
  // it stands over the ends of both plates, let out for the tab of each
  mountGusset: () => disc(rounded([[-103.5, 22.7, 4], [-91.8, 22.7], [-91.8, 29.05], [-75.2, 29.05], [-75.2, 22.7], [-51.1, 22.7], [-51.1, 51.4], [-57.45, 51.4], [-57.45, 67.75], [-51.1, 67.75], [-51.1, 110], [-54.5, 110, 2.5], [-103.5, 33, 5]]).map(([u, w]) => [w, u]), [], 6.35, 'v', [0, -33.2, 0]),
};
// The plate the motor hangs from, with its four slots. hand 1: the module photographed close up; -1: the other one (its own shape: the motor is not mirrored).
export const MOTOR_PLATE = {
  1: { outline: [[-51.1, -53.3], [-57.5, -53.3], [-57.5, -33.2], [-75.2, -33.2], [-75.2, -26.85], [-91.8, -26.85], [-91.8, -33.2], [-161.8, -33.2, 8], [-161.8, -61.5, 9], [-121.2, -79.5, 5], [-121.2, -106.8, 5], [-158.2, -119.5, 9], [-158.5, -169, 9], [-76.7, -170, 5], [-76.7, -115.3, 4], [-51.1, -115.3, 3], [-51.1, -103.9], [-57.5, -103.9], [-57.5, -83.8], [-51.1, -83.8]],
    slots: { v: [-50.5, -143.5], long: 26 }, bolts: [-55.89, -150.89] },
  [-1]: { outline: [[-51.1, -53.3], [-57.5, -53.3], [-57.5, -33.2], [-75.2, -33.2], [-75.2, -26.85], [-91.8, -26.85], [-91.8, -33.2], [-153, -33.2, 9], [-153, -234.5, 10], [-76, -234.5, 5], [-76, -115.3, 6], [-51.1, -115.3, 3], [-51.1, -103.9], [-57.5, -103.9], [-57.5, -83.8], [-51.1, -83.8]],
    slots: { v: [-114.5, -205], long: 31 }, bolts: [-110.59, -205.59] },
  columns: [-92.25, -134.25], wide: 5.6, level: [22.7, 29.05],
};
const motorPlate = (hand) => { const { outline, slots } = MOTOR_PLATE[hand], holes = MOTOR_PLATE.columns.flatMap((u) => slots.v.map((v) => slot(u, v, MOTOR_PLATE.wide, slots.long, Math.PI / 2))); return disc(rounded(outline), holes, 6.35, 'w', [0, 0, 22.7]); };

// ---- the bought and printed parts ----
function tyre() {
  const wall = [[53.1, 15.6], [56, 17.6], [60, 18.6], [62.2, 18.75], [62.7, 19.05], [63.5, 19.05], [63.9, 18.55], [64.7, 18.5], [65.1, 18.95], [65.9, 18.9], [66.3, 18.35], [67.1, 18.2], [67.5, 18.55], [68.3, 18.4], [68.7, 17.75], [69.5, 17.45], [69.9, 17.7], [70.7, 17.3], [71.9, 16.3]];
  // the tread: a crowned face with narrow, round-edged grooves
  const crown = (z) => 76.2 - 2.9 * (Math.abs(z) / 15.4) ** 2.6, tread = [], half = 0.62, deep = 0.95;
  for (const g of [12.6, 7.6, 2.6]) tread.push([crown(g + half + 0.5), g + half + 0.5], [crown(g) - 0.18, g + half], [crown(g) - deep, g + half * 0.45], [crown(g) - deep, g - half * 0.45], [crown(g) - 0.18, g - half], [crown(g - half - 0.5), g - half - 0.5]);
  const side = [...wall, [crown(14.6) - 0.35, 15], ...tread], loop = [...side.map(([r, z]) => [r, -z]), ...side.slice().reverse()];
  return turned(loop, 96, { loop: true, crease: 0.62 });
}
// The pressed dish, both faces alike: a rolled lip, a narrow trough inside it and a full dome up to the bearing, pressed flat again round the four studs.
export const DISH = { knots: [[18.4, 16], [20.5, 16.45], [24, 16.5], [30, 15.6], [36, 13.5], [41, 11], [44.4, 9.3], [46.7, 8.6], [48.5, 9.4], [49.7, 11.9], [50.4, 15], [51.1, 17.4], [52, 18.1]], seat: 8.6, flat: 6.5, blend: 6.8 };
const dishRise = (() => {   // a curve through the knots that never swings past them
  const k = DISH.knots, n = k.length, d = k.slice(1).map(([r, z], i) => (z - k[i][1]) / (r - k[i][0])), m = k.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
  return (r) => { let i = 0; while (i < n - 2 && r > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (r - k[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * k[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * k[i + 1][1] + (b - a) * h * m[i + 1]; };
})();
function wheelHub() {
  const { knots, seat, flat, blend } = DISH, n = 208, r0 = knots[0][0], r1 = knots.at(-1)[0], rings = [];
  for (let r = r0; r < r1 - 0.05; r += r > 47 ? 0.5 : r > 29 ? 0.8 : 1.6) rings.push(r); rings.push(r1);
  const height = (x, y) => { let z = dishRise(Math.hypot(x, y)); for (let k = 0; k < 4; k++) { const [v, w] = wheelBolt(k), t = Math.min(1, Math.max(0, (Math.hypot(x - v, y - w + AXLE) - flat) / blend)), s = t * t * t * (t * (6 * t - 15) + 10); if (Math.hypot(x, y) < 47) z = seat + (z - seat) * s; } return z; };
  const face = empty(); for (const r of rings) for (let k = 0; k < n; k++) { const t = 2 * Math.PI * k / n, x = r * Math.cos(t), y = r * Math.sin(t), e = 0.02, c = (r1 - e - 0.001) / Math.max(r, r1 - e - 0.001), X = x * c, Y = y * c; face.position.push(x, y, height(X, Y)); face.normal.push(...unit([(height(X - e, Y) - height(X + e, Y)) / 2 / e, (height(X, Y - e) - height(X, Y + e)) / 2 / e, 1])); }
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = i * n, b = a + n; face.index.push(a + k, b + k, b + j, a + k, b + j, a + j); }
  const top = knots.at(-1)[1], edge = [[52.6, 17.8], [53, 17], [52.7, 15.4]];
  return merge(face, through(face, { a: [1, 0, 0], b: [0, 1, 0], c: [0, 0, -1] }), turned([[r1, -top], ...edge.map(([r, z]) => [r, -z]), ...edge.slice().reverse(), [r1, top]], n, { crease: 0.9 }), turned([[r0, knots[0][1]], [r0, -knots[0][1]]], n));
}
const wheelCentre = () => [STACK, 0, AXLE];
const R46 = 41.46; function wheelBolt(k) { const t = (28.2 + 90 * k) * RAD; return [R46 * Math.cos(t), AXLE + R46 * Math.sin(t)]; }
const axleKeyed = () => { const n = 40, r = 7.94, half = Math.asin(2.38 / r), out = []; for (let i = 0; i <= n; i++) { const t = half + (2 * Math.PI - 2 * half) * i / n; out.push([r * Math.cos(t), r * Math.sin(t)]); } out.push([r - 2.5, -2.38], [r - 2.5, 2.38]); return through(plate(out, [], 134.5, { bevel: 0.6, crease: 0.35 }), along('u', [-70.5, 0, AXLE], 90 * RAD)); };
// A ball bearing with a flange, from its flange outward along the local axis.
const flangeBearing = () => ({
  race: merge(turned([[13.4, -6.5], [17.1, -6.5], [17.42, -6.2], [17.42, 0], [19.05, 0], [19.05, 1.35], [18.7, 1.7], [18.1, 1.7], [18.1, 2.2], [18.6, 2.4], [18.6, 4.2], [18.2, 4.6], [15.6, 4.6], [15.3, 4.1], [15.3, -5.9], [13.4, -5.9]], 56, { loop: true }), tube(11.2, 7.96, -6.4, 5.2, { chamfer: 0.35, segments: 36 })),
  seal: tube(15.24, 11.26, -5.8, 3.7, { chamfer: 0.3, segments: 48 }),
});
// The motor's foot from the CAD: a 5 mm strip bent up under the can and brazed to it, its two ends wider and flat on the plate, four holes on 42 x 95 mm. (v from the can's axis, w from the plate.)
export const FOOT = { thick: 5, across: 38, u: [-140.7, -85.7], reach: 55, holes: 47.5, hole: 2.75 };
function motorFoot() {
  const { thick, across, u: [u0, u1], reach, holes, hole } = FOOT, mid = (u0 + u1) / 2, up = 86 - MOTOR_PLATE.level[1], arc = (r, x) => Array.from({ length: 17 }, (_, i) => { const t = Math.asin(x / r) * (i / 8 - 1); return [r * Math.sin(t), up - r * Math.cos(t)]; });
  const low = [[23.6, 5.55], [25.9, 4.95], [33, 0], [38, 0]], top = [[23.6, 11], [25.8, 10.55], [33.4, thick], [38, thick]], left = (list) => list.map(([x, z]) => [-x, z]);
  const strip = through(plate([...left(low).reverse(), ...arc(56.2, 21.5), ...low, ...top.slice().reverse(), ...arc(51.25, 21.4).reverse(), ...left(top)], [], across, { bevel: 0.45, crease: 0.35 }), along('u', [mid - across / 2, 0, 0]));
  const end = (s) => disc(rounded([[mid - across / 2, 35], [mid - across / 2, 36.3, 2.5], [u0, 41.6, 3], [u0, reach, 3], [u1, reach, 3], [u1, 41.6, 3], [mid + across / 2, 36.3, 2.5], [mid + across / 2, 35]]).map(([u, v]) => [u, s * v]), MOTOR_PLATE.columns.map((u) => circle(u, s * holes, hole, 24)), thick, 'w', [0, 0, 0], { bevel: 0.45 });
  return merge(strip, end(1), end(-1));
}
const CASE_FACE = -80;   // the shell's face on the can's side: the can's own flange stands 4.6 mm proud of it
function gearMotor(hand) {
  const dv = 27.5 * hand, can = [dv, -26], at = (u, v, w) => [u, v, w];
  // cast wedges on the end cap: widest and highest at the boss, running out toward the rim
  const ribs = Array.from({ length: 12 }, (_, i) => { const t = (15 + 30 * i) * RAD, c = Math.cos(t), s = Math.sin(t); return through(wedge({ x0: 17, x1: 45.5, foot: [2.7, 1.1], crest: [1.2, 0.35], high: [4.2, 0.9], short: 1.5 }), { a: [c, s, 0], b: [-s, c, 0], c: [0, 0, 1], o: [0, 0, -0.85] }); });
  const cap = merge(turned([[0, -13.5], [50.2, -13.5], [53.2, -12.6], [53.2, -7.4], [51.6, -6.6], [51.6, -1.8], [49.8, 0], [47.4, 0.3], [45.6, -0.8], [18, -0.8], [16.6, 0.4], [16.2, 4.6], [14.6, 5.6], [0, 5.6]], 144), ribs);
  // the gear case: a cast shell with round shoulders and bosses for its screws, a lid on the wheel's side and a round stepped flange against the can. On the face that looks along
  // the can, three-cornered ribs run from the flange out to the shell's rim.
  const toCan = Math.atan2(can[1], can[0]), lobes = Array.from({ length: 6 }, (_, k) => { const t = (2 * Math.PI * k - 0.6) / 6; return [41 * Math.cos(t), 41 * Math.sin(t)]; });
  const wall = (t, grow = 0) => { const reach = Math.max(0, Math.cos(t - toCan) - 0.35); let far = 39.6 + grow + 6.5 * reach; for (const [a, b] of lobes) { const along_ = a * Math.cos(t) + b * Math.sin(t), off = Math.abs(a * Math.sin(t) - b * Math.cos(t)), r = 6.4 + grow; if (along_ > 0 && off < r) far = Math.max(far, along_ + Math.sqrt(r * r - off * off)); } return far; };
  const lobed = (grow) => Array.from({ length: 216 }, (_, i) => { const t = 2 * Math.PI * i / 216, far = wall(t, grow); return [far * Math.cos(t), far * Math.sin(t)]; });
  const ribbed = [-50, -26, 0, 26, 50].map((turn) => {   // out from the can's flange to the shell's rim, along the shell's face
    const t = toCan + Math.PI + turn * RAD, c = Math.cos(t), s = Math.sin(t); let to = 50; while (to < 90 && Math.hypot(can[0] + to * c, can[1] + to * s) < wall(Math.atan2(can[1] + to * s, can[0] + to * c)) - 1.6) to += 0.25;
    return to < 55 ? empty() : through(wedge({ x0: 50, x1: to, foot: [3.3, 1.2], crest: [0.8, 0.35], high: [6.4, 0.8], short: 1 }), { o: at(CASE_FACE + 0.3, ...can), a: [0, c, s], b: [0, -s, c].map((v) => -v), c: [-1, 0, 0] }); });
  const shoulder = [[-3.4, 0], [-2.1, 0.35], [-1, 1.05], [-0.3, 2.1], [0, 3.4], [-0.5, 11], [-0.8, 13.6], [-1.4, 14.5], [-2.3, 14.9]];
  const casting = merge(
    through(lofted(shoulder.map(([grow, z]) => [lobed(grow), z])), along('u', at(CASE_FACE, 0, 0))),
    through(plate(lobed(-2.6), [], 2.9, { bevels: [0.05, 0.6], crease: 0.5 }), along('u', at(-65.2, 0, 0))),
    through(turned([[0, 0], [29.5, 0], [29.5, 4.4], [27.4, 6.2], [0, 6.2]], 128), along('u', at(-63.2, 0, 0))),
    through(turned([[0, 0], [19.4, 0], [17.5, 2.2], [17.5, 8.4], [16.3, 9.4], [0, 9.4]], 96), along('u', at(-58.4, 0, 0))),
    through(turned([[0, 0], [51.4, 0], [51.4, 5.4], [50.6, 6], [48.9, 6], [48.9, 8.6], [48.2, 9.2], [0, 9.2]], 144), along('u', at(-84.6, ...can))),
    ribbed, lobes.map(([a, b]) => through(plate(circle(0, 0, 5, 32), [], 3.2, { bevels: [0.1, 0.5] }), along('u', at(-63, a, b)))));
  return {
    can: through(turned([[51.15, 0], [51.15, 73.4]], 144), along('u', at(-157.6, ...can))),
    cap: through(cap, along('-u', at(-164.6, ...can))),
    casting,
    foot: moved(motorFoot(), [0, dv, MOTOR_PLATE.level[1] - DRIVE.shaft[1]]),
    shaft: through(turned([[0, -51], [6, -51], [6, -46], [5, -45.6], [5, -29.4], [4.6, -29], [0, -29]], 24), along('u')),
    screws: merge(lobes.map(([a, b]) => through(socketScrew({ thread: 4.2, head: 7, high: 3.4, shank: 0, segments: 32 }), along('u', at(-59.9, a, b))))),
  };
}
const mountBolts = (hand) => { const out = { screws: [], nuts: [] }; for (const u of MOTOR_PLATE.columns) for (const v of MOTOR_PLATE[hand].bolts) {
  out.screws.push(through(socketScrew({ thread: 5, head: 9.4, high: 6.4, shank: 23.5, washer: 13, thick: 1.1, segments: 40 }), along('-w', [u, v, 22.7]))); out.nuts.push(through(hexNut(8, 4.2, 2.5, { washer: 12, thick: 1 }), along('w', [u, v, MOTOR_PLATE.level[1] + FOOT.thick]))); } return { screws: merge(out.screws), nuts: merge(out.nuts) }; };

// ---- the encoder and what couples it to the axle ----
const ENCODER = -101.7;
const sector = (r0, r1, from, to, n = 26) => { const out = []; for (let i = 0; i <= n; i++) { const t = (from + (to - from) * i / n) * RAD; out.push([r1 * Math.cos(t), r1 * Math.sin(t)]); } for (let i = n; i >= 0; i--) { const t = (from + (to - from) * i / n) * RAD; out.push([r0 * Math.cos(t), r0 * Math.sin(t)]); } return out; };
const CRADLE_SCREWS = [[29.45, -4.2], [8.4, 28.5]];
const CRADLE_FOOT = [[13.93, 21.81], [12.65, 23.14], [12.01, 24.6], [11.84, 25.91], [11.87, 29.71], [11.65, 30.64], [11.27, 31.16], [10.74, 31.53], [8.38, 32.25], [7.42, 32.29], [6.82, 32.07], [6.32, 31.66], [3.78, 27.75], [3.24, 27.18], [2.21, 26.46], [0.42, 25.9], [-2.68, 25.73], [-5.53, 25.27], [-8.3, 24.5], [-10.98, 23.42], [-13.52, 22.06], [-15.89, 20.42], [-18.06, 18.52], [-20, 16.4], [-21.7, 14.1], [-23.1, 11.6], [-24.87, 7.22], [-20.02, 5.89],
  [-19.41, 7.66], [-18.31, 10.01], [-16.95, 12.17], [-15.37, 14.11], [-13.41, 15.99], [-11.4, 17.48], [-9.25, 18.7], [-6.76, 19.74], [-4.3, 20.42], [-1.75, 20.79], [0.83, 20.85], [3.39, 20.59], [5.9, 20.02], [8.32, 19.14], [10.61, 17.97], [12.74, 16.53], [14.68, 14.83], [16.39, 12.91], [17.9, 10.72], [19.05, 8.51], [19.92, 6.2], [20.56, 3.56], [20.84, 1.04], [20.81, -1.53], [20.47, -4.05], [20.02, -5.9], [29.91, -8.81], [30.6, -8.89], [31.28, -8.73], [31.85, -8.34], [32.39, -7.46],
  [33.63, -3.14], [33.59, -2.45], [33.31, -1.81], [32.54, -1.13], [28.63, 0.08], [27.93, 0.43], [26.76, 1.4], [26.3, 2.01], [25.73, 3.25], [25.22, 5.78], [24.42, 8.55], [23.31, 11.21], [21.92, 13.73], [20.26, 16.09], [18.34, 18.24], [16.2, 20.17]];
const ENCODER_HOLES = [[13.85, 0.04], [-7, 12], [-6.9, -12], [13.02, 8.77], [-13.05, 8.7], [0, -15.7]];
const SLEEVE_AT = -55 * RAD;   // where the sleeve's screw stands round the axle
const encoder = {
  body: () => merge(through(turned([[0, -33.4], [17.4, -33.4], [19, -31.8], [19, -3.2]], 96), along('u', [ENCODER, 0, AXLE])), through(turned([[4.6, 0], [4.6, 5.2], [3.6, 6.6], [2.6, 6.6], [2.6, 14], [0, 14]], 20), along('w', [ENCODER - 26, 0, AXLE + 18]))),
  // the flange with its six screw holes: four are the cradle's, the other two complete the two patterns of three
  face: () => through(merge(moved(plate(circle(0, 0, 19.15, 96), ENCODER_HOLES.map(([a, b]) => circle(a, b, 1.5, 24)), 3.2, { bevels: [0.15, 0.45], crease: 0.6 }), [0, 0, -3.2]), turned([[10, -0.2], [10, 4.6], [9.6, 5], [3.4, 5]], 64)), along('u', [ENCODER, 0, AXLE])),
  holes: () => through(merge(ENCODER_HOLES.map(([a, b]) => through(plate(circle(0, 0, 1.7, 16), [], 0.4, { bevel: 0.02 }), { o: [a, b, -2.6] }))), along('u', [ENCODER, 0, AXLE])),
  shaft: () => through(bar(3, 4, 17.6, { segments: 18 }), along('u', [ENCODER, 0, AXLE])),
  coupling: () => merge(through(tube(5, 3, -93.1, -83, { chamfer: 0.4, segments: 28 }), along('u', [0, 0, AXLE])), through(plate(circle(0, 0, 11, 40), [], 2, { bevel: 0.3 }), along('u', [-83.1, 0, AXLE])), through(socketScrew({ thread: 3, head: 5, high: 2.2, shank: 0, segments: 16 }), along('w', [-88.6, 0, AXLE + 4.6]))),
  couplingScrews: () => merge([45, 135, 225, 315].map((t) => through(socketScrew({ thread: 2.8, head: 4.6, high: 1.7, shank: 0, segments: 14 }), along('-u', [-83.05, 8 * Math.cos(t * RAD), AXLE + 8 * Math.sin(t * RAD)])))),
  sleeve: () => through(merge(turned([[0, -81.1], [17.2, -81.1], [18, -80.3], [18, -72.5], [17.2, -71.7], [13.5, -71.7]], 96), boredWall({ r: 13.5, z0: -71.7, z1: -56.9, at: -69.1, bore: 2.05, deep: 5, chamfer: 0.25 }), turned([[13.5, -56.9], [13, -56.3], [8, -56.3], [8, -70.8], [0, -70.8]], 96)), along('u', [0, 0, AXLE], SLEEVE_AT)),
  sleeveScrew: () => { const c = Math.cos(SLEEVE_AT), q = Math.sin(SLEEVE_AT); return through(socketScrew({ thread: 5, head: 8, high: 4.6, shank: 0, washer: 0, segments: 36 }), { o: [-62.2, 13 * c, AXLE + 13 * q], a: [1, 0, 0], b: [0, -q, c], c: [0, c, q] }); },
  // the CAD's printed half tube: open toward the deck in the middle, a ring with the encoder's screw holes, small ears on the housing
  cradle: () => { const T = [-16.2, 163.8], tubeOf = (from, to, u0, u1) => disc(sector(20.85, 25.9, from, to, Math.round((to - from) / 5)), [], u1 - u0, 'u', [u0, 0, AXLE], { bevel: 0.03, crease: 0.4 }); return merge(
    tubeOf(T[0], 40, -96.2, -56), tubeOf(104, T[1], -96.2, -56), tubeOf(40, 104, -96.2, -90), tubeOf(40, 104, -65, -56),
    disc(sector(10.3, 25.9, ...T, 36), ENCODER_HOLES.filter(([a, b]) => b > -5).map(([a, b]) => circle(a, b, 1.5, 24)), 5, 'u', [-101.1, 0, AXLE], { bevel: 0.35, crease: 0.4 }),
    disc(CRADLE_FOOT, CRADLE_SCREWS.map(([a, b]) => circle(a, b, 2.1, 16)), 5, 'u', [-56.1, 0, AXLE], { bevel: 0.35, crease: 0.4 })); },
  cradleScrews: () => merge(CRADLE_SCREWS.map(([v, w]) => through(socketScrew({ thread: 4, head: 7, high: 4, shank: 13, segments: 36 }), along('-u', [-56.1, v, w + AXLE])))),
};

// ---- the steering side ----
const [SU, SV] = STEERING.stepper;
const NEMA = 23.57, CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];   // half the screw square of the motor's face, and its corners in turn
function stepper([u, v]) {
  const corner = (p, q) => [[28.2, 16.6, 0.4], [24.4, 16.6, 0.4], [24.4, 18.8, 0.5], [20.7, 18.8, 0.5], [18.8, 20.7, 0.5], [18.8, 24.4, 0.5], [16.6, 24.4, 0.4], [16.6, 28.2, 0.4]].map(([a, b, r]) => (p * q > 0 ? [p * a, q * b, r] : [p * a, q * b, r])), cut = [...corner(1, 1), ...corner(-1, 1).reverse(), ...corner(-1, -1), ...corner(1, -1).reverse()];
  return {
    stack: disc(rounded(cut).map(([a, b]) => [a + u, b + v]), [], 60, 'w', [0, 0, 87], { bevel: 0.02 }),
    ends: merge(disc(rectangle(u - 28.4, v - 28.4, u + 28.4, v + 28.4, 4.2), CORNERS.map(([a, b]) => circle(u + a * NEMA, v + b * NEMA, 2.55, 24)), 5.5, 'w', [0, 0, 152.5], { bevel: 0.5 }),
      disc(rounded(cut).map(([a, b]) => [a + u, b + v]), [], 5.5, 'w', [0, 0, 147], { bevels: [0.02, 0.05] }), through(bar(19.05, 157.9, 159.6, { segments: 96 }), along('w', [u, v, 0]))),
    // the cover over the far end: its corners cut off, a little larger than the stack, with four bright screws
    cover: disc(rounded(CORNERS.flatMap(([a, b]) => { const near = [[a * 28.5, b * 19.4, 1.6], [a * 19.4, b * 28.5, 1.6]]; return a * b > 0 ? near : near.reverse(); })).map(([a, b]) => [a + u, b + v]), [], 11, 'w', [0, 0, 76], { bevels: [0.9, 0.4] }),
    coverScrews: merge(CORNERS.map(([a, b]) => { const o = [u + a * 21.6, v + b * 21.6, 76]; return through(turned([[0, 0], [2.6, 0], [2.6, 0.7], [2.1, 1.5], [1.2, 1.85], [0, 1.95]], 32, { crease: 0.9 }), along('-w', o)); })),
    coverRecesses: merge(CORNERS.map(([a, b]) => merge([0, 90].map((t) => through(plate(rectangle(-1.25, -0.28, 1.25, 0.28), [], 0.5, { bevel: 0.02 }), along('-w', [u + a * 21.6, v + b * 21.6, 74.5], (t + 30) * RAD)))))),
    screws: merge(CORNERS.map(([a, b]) => through(socketScrew({ thread: 5, head: 8.5, high: 5, shank: 9, segments: 36 }), along('-w', [u + a * NEMA, v + b * NEMA, 152.5])))),
    shaft: through(bar(3.17, 159, 187.5, { chamfer: 0.5, segments: 20 }), along('w', [u, v, 0])),
  };
}
export const BRACKET = { u: [-229, -160.5], v: [12, 77], foot: -190, plate: [158, 168], opening: 24.2, inserts: [[-220.5, 20], [-220.5, 69], [-198, 16.4], [-198, 72.6]] };
function bracket() {
  const { u: [x0, x1], v: [y0, y1], foot, plate: [low, high], opening: r } = BRACKET, arc = []; for (let i = 0; i <= 56; i++) { const t = (-90 - 180 * i / 56) * RAD; arc.push([SU + r * Math.cos(t), SV + r * Math.sin(t)]); }
  const holes = [circle(SU, SV, 19.4, 80), ...CORNERS.map(([a, b]) => circle(SU + a * NEMA, SV + b * NEMA, 2.6, 24))], f = 5.5;
  // One print: the plate, and on its far half the block that is cut out round the sprocket and open toward the wheel. The plate's upper edge is broken only where it is free, so the outside
  // runs through without a line. Two fillets where the block's ends meet the plate.
  const block = [...rounded([[x0 + 20, y0, 0], [foot, y0, 0], [foot, SV - r, 0], [foot, SV + r, 0], [foot, y1, 0], [x0 + 20, y1, 0], [x0, y1, 3.2], [x0, y0, 3.2]])], cut = block.findIndex(([, b]) => Math.abs(b - (SV - r)) < 1e-6);
  const sides = rounded([[x0, y0, 3.2], [foot + f, y0], [foot + f + 1, y0], [x1, y0, 3.2], [x1, y1, 3.2], [foot + f + 1, y1], [foot + f, y1], [x0, y1, 3.2]]), free = (u) => (u > foot + f + 0.5 ? 0.7 : 0);
  const fillet = (from, to) => { const out = [[high - 0.5, foot - 0.5], [high - 0.5, foot + f]]; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI / 2; out.push([high + f - f * Math.cos(t), foot + f - f * Math.sin(t)]); } out.push([high + f, foot - 0.5]); return through(plate(out, [], to - from, { bevel: 0, crease: 0.5 }), along('v', [0, from, 0])); };
  return merge(disc(sides, holes, high - low, 'w', [0, 0, low], { bevels: [0.7, (u, v) => (Math.hypot(u - SU, v - SV) < 22 || Math.abs(v - SV) < 30 && u > x1 - 4 ? 0.7 : free(u))] }),
    disc([...block.slice(0, cut + 1), ...arc, ...block.slice(cut + 1)], BRACKET.inserts.map(([u, v]) => circle(u, v, 2.72, 28)), LEVEL.deck[0] - high, 'w', [0, 0, high], { bevels: [0, 0.7] }), fillet(y0, SV - r), fillet(SV + r, y1));
}
const idler = {
  bobbin: ([u, v]) => through(turned([[6.6, 166.4], [6.6, 165.6], [8.4, 165.6], [9, 166.2], [9, 167.4], [8.4, 168], [STEERING.idler, 168.3], [STEERING.idler, 182.6], [8.4, 182.9], [9, 183.5], [9, 184.6], [8.2, 185.3], [3.6, 185.3], [3.6, 166.4]], 40, { loop: true }), along('w', [u, v, 0])),
  races: ([u, v]) => through(merge(tube(6.55, 5.75, 165.45, 166.35, { chamfer: 0.12, segments: 36 }), tube(5.35, 3, 165.45, 166.35, { chamfer: 0.12, segments: 36 })), along('w', [u, v, 0])),
  seal: ([u, v]) => through(tube(5.7, 5.4, 165.9, 166.35, { chamfer: 0.02, segments: 36 }), along('w', [u, v, 0])),
  screw: ([u, v]) => merge(through(turned([[0, 0], [3.7, 0], [4.05, 0.35], [3.85, 1.3], [3, 2.15], [1.6, 2.65], [0, 2.8]], 24, { crease: 0.9 }), along('-w', [u, v, 165.4])), through(turned([[0, 0], [2.1, 0], [2.1, 17], [0, 21.5]], 16, { crease: 0.9 }), along('w', [u, v, LEVEL.deck[0]]))),
  recess: ([u, v]) => merge([0, 90].map((t) => through(plate(rectangle(-2, -0.42, 2, 0.42), [], 0.6, { bevel: 0.02 }), along('-w', [u, v, 163.25], (t + 20) * RAD)))),
  post: ([u, v]) => through(bar(9.5, 185.4, 200.5, { chamfer: 0.5, segments: 40 }), along('w', [u, v, 0])),
  spacer: ([u, v]) => through(tube(5.2, 2.4, 185.4, 194.5, { chamfer: 0.3, segments: 28 }), along('w', [u, v, 0])),
  foot: ([u, v]) => through(bar(8.2, 194.5, 200.5, { chamfer: 0.8, segments: 32 }), along('w', [u, v, 0])),
};
const smallSprocket = ({ teeth, pitch, roller, phase, thick, hub, bore, long, axis, at }) => merge(
  through(plate(sprocketOutline({ teeth, pitch, roller, phase }), [circle(0, 0, bore, 24)], thick, { bevel: 0.3, crease: 0.7 }), along(axis, at.map((v, i) => v - along(axis).c[i] * thick / 2))),
  through(tube(hub, bore, thick / 2 - 0.1, thick / 2 + long, { chamfer: 0.8, segments: 72 }), along(axis, at)));

// ---- the welds, twice: as the photographs show them under the paint, and as they were laid on the bare steel ----
const run = (seed, from, to, out, more = {}) => bead({ seed, from, to, out, ...more }), W0 = LEVEL.base[0], [UNDER, UP] = MOTOR_PLATE.level;
// Under the paint a seam between plates that lie flush is a low swelling, with a small lump where a tab ends.
const flush = (seed, from, to, out, more = {}) => run(seed, from, to, out, { wide: 3.4, high: 0.2, ...more });
const lump = (seed, at, out, way = [0, 1, 0]) => run(seed, at.map((v, k) => v - 2.4 * way[k]), at.map((v, k) => v + 2.4 * way[k]), out, { wide: 3.6, high: 0.9, wild: 1.5 });
const tabSeams = (seed, u, s, ends) => ends.flatMap(([a, b], k) => [flush(seed + 10 * k, [u, a, W0], [u, b, W0], [s, 0, 0]), ...[a, b].flatMap((v, i) => [flush(seed + 10 * k + i + 1, [u, v, W0 - 0.6], [u, v, LEVEL.base[1] - 0.4], [s, 0, 0], { wide: 2, high: 0.12 }), lump(seed + 10 * k + i + 4, [u, v, LEVEL.base[1] - 1.8], [s, 0, 0])])]);
const EAR_LUMPS = [[3.4, 1.1, 0.5], [8.2, 1.5, 0.75], [14, 1, 0.55], [17.6, 0.9, 0.7], [23.5, 1.4, 0.8], [29.6, 1, 0.5], [33.7, 1.2, 0.75], [39.9, 0.9, 0.55], [44.2, 1.3, 0.7]];   // on the bead along the ear
const BAR_ENDS = [[SIDE_B[0], -1, 5], [SIDE_A[1], 1, 6]], INNER = [[11, [-57.45, -34.5, UP], [-57.45, -102.5, UP], [-1, 0, 1]], [12, [-58.6, -33.2, UP], [-99, -33.2, UP], [0, -1, 1]], [13, [-57.45, -33.2, 30.5], [-57.45, -33.2, 106], [-1, -1, 0]]];
const underSeams = [[14, -101.5, -91.8], [15, -75.2, -51.6]].map(([seed, a, b]) => [seed, [a, -33.2, UNDER], [b, -33.2, UNDER], [0, 0, -1]]).concat([[16, -53.2, -33.6], [17, -103.6, -83.9]].map(([seed, a, b]) => [seed, [-57.5, a, UNDER], [-57.5, b, UNDER], [0, 0, -1]]));
export const paintedBeads = () => ({
  'Housing beads, motor side': merge(tabSeams(1, SIDE_A[0], -1, [[34.95, -7.28], [-27.38, -69.62]])),
  'Housing beads, outer side': merge(run(3, [SIDE_B[1], 24.6, W0], [SIDE_B[1], -24.2, W0], [1, 0, -1], { corner: true, wide: 3.6, high: 0.2, wild: 1.5, stray: 0.9, lumps: EAR_LUMPS }), tabSeams(24, SIDE_B[1], 1, [[-24.5, -69.62]])),
  'Housing beads, cross bar': merge(BAR_ENDS.flatMap(([u, s, seed]) => [run(seed, [u, -94.35, 40.6], [u, -93.4, 56.4], [s, 1, 0], { corner: true, wide: 3, high: 0.4, wild: 1.6 }), run(seed + 2, [u - s * 5, -95.6, 39.95], [u + s * 2, -96.2, 39.95], [0, -0.0605, -0.998], { wide: 4.4, high: 1.1, wild: 1.6 })])),
  'Motor mount beads': merge(INNER.map((line) => run(...line, { corner: true, wide: 2.7, high: 0.22, wild: 1.7, stray: 0.8 })), underSeams.map((line) => flush(...line)),
    flush(18, [-91.8, -26.85, UP], [-75.2, -26.85, UP], [0, 1, 0]), [-91.8, -75.2].map((u, k) => flush(19 + k, [u, -26.85, UNDER + 0.4], [u, -26.85, UP + 0.6], [0, 1, 0], { wide: 2, high: 0.12 })), [-91.8, -75.2, -52.6].map((u, k) => lump(31 + k, [u, -27.6, UNDER], [0, 0.35, -0.94], [1, 0, 0]))),
});
// For the scenes in bare steel: the same seams, each with the bead as it is laid. No photograph shows them bare: schematic.
const laid = (seed, from, to, out, more) => run(seed, from, to, out, { wild: 0.4, ripple: 0.26, ...more });
export const laidBeads = () => ({
  'Housing beads, motor side': merge(laid(1, [SIDE_A[0], 34.6, W0], [SIDE_A[0], -7, W0], [-1, 0, 0], { wide: 4.6, high: 0.9 }), laid(2, [SIDE_A[0], -27.7, W0], [SIDE_A[0], -69.3, W0], [-1, 0, 0], { wide: 4.6, high: 0.9 })),
  // (the one in the corner under the ear on its own: a tour lays it itself)
  'Housing bead along the ear': laid(3, [SIDE_B[1], 23.5, W0], [SIDE_B[1], -22.5, W0], [1, 0, -1], { corner: true, wide: 5.2, high: 0.8 }),
  'Housing beads, outer side': laid(4, [SIDE_B[1], -24.5, W0], [SIDE_B[1], -69.3, W0], [1, 0, 0], { wide: 4.6, high: 0.9 }),
  'Housing beads, cross bar': merge(BAR_ENDS.flatMap(([u, s, seed]) => [laid(seed, [u, -94.35, 40.6], [u, -93.4, 56.4], [s, 1, 0], { corner: true, wide: 4.4, high: 0.7 }), laid(seed + 2, [u - s * 5.5, -95.6, 39.95], [u + s * 3, -96.2, 39.95], [0, -0.0605, -0.998], { wide: 4.8, high: 1.1 })])),
  'Motor mount beads': merge(INNER.map((line) => laid(...line, { corner: true, wide: 4.6, high: 0.7 })), underSeams.map((line) => laid(...line, { wide: 4.4, high: 0.9 })), laid(18, [-91.4, -26.85, UP], [-75.6, -26.85, UP], [0, 1, 0], { wide: 4.4, high: 0.9 })),
});

// ---- everything, in groups that can move on their own ----
// `turns`: what the group turns with, for whoever animates it. Parts are drawn where they stand in the finished module.
export const GROUPS = {
  housing: 'the welded housing: two sides, base, cross bar, welds, and the screws and nuts that stay in it (turns with the steering)',
  steering_sprocket: '80-tooth sprocket, lower spacer and the nuts of the turntable screws (turn with the steering)',
  turntable: 'upper spacer, the turntable bearing\'s outer ring and its four screws (turn with the steering)',
  deck_screws: 'the screws that hold the stepper\'s bracket, the idlers and the top mount to the deck: they stand with the deck, in the hidden sets',
  top_mount: 'the bearing\'s inner ring and the top mount (stay with the deck)',
  axle: 'axle and outer collar (turn with the wheel)',
  drive_sprocket: '16-tooth sprocket, its green spacer, hub disc and bolts (turn with the wheel)',
  wheel: 'tyre and dish hub (turn with the wheel)',
  wheel_studs: 'the four studs through disc and dish (turn with the wheel)',
  wheel_nuts: 'their nuts (turn with the wheel)',
  axle_bearings: 'the two flanged bearings in the housing sides',
  encoder_coupling: 'printed sleeve, its screw and the encoder\'s flange coupling (turn with the wheel)',
  encoder: 'encoder, its cradle and screws (sit on the housing)',
  motor_mount: 'slotted motor plate, side plate, gusset and the three bolts that hold them to the housing',
  drive_motor: 'gear motor and its nuts (slides along v in the slots)',
  motor_sprocket: 'the motor\'s shaft and 9-tooth sprocket (turns with the drive chain, slides with the motor)',
  slot_bolts: 'the four bolts through the slots (slide with the motor)',
  drive_chain: 'drive chain, 34 links',
  steering_chain: 'steering chain, 116 links',
  stepper: 'stepper motor and its blue bracket (stay with the deck)',
  stepper_sprocket: 'the stepper\'s shaft and 18-tooth sprocket (turns with the steering chain)',
  idlers: 'two chain idlers (stay with the deck)',
};
export const PROVENANCE = { cad: 'From the CAD', measured: 'Measured in photographs', photo: 'Read from photographs', schematic: 'Schematic' };

export function parts({ hand = -1 } = {}) {
  const list = [], put = (group, name, slot, mesh, from) => list.push({ group, name, slot, mesh, from });
  const steering = DRIVES.steering().at(0).pins, drive = DRIVES.drive(), driven = drive.at(0).pins;
  const [sv, sw] = DRIVE.shaft, gearbox = gearMotor(hand), atShaft = (m) => moved(m, [0, sv, sw]), bolts = mountBolts(hand);

  put('housing', 'Housing side, motor side', 'Silver-grey paint', plates.sideA(), { cad: 'outline, window, holes, thickness', photo: 'the short slits where the jet started each hole' });
  put('housing', 'Housing side, outer', 'Silver-grey paint', plates.sideB(), { cad: 'outline, window, bearing hole, thickness' });
  put('housing', 'Housing base with its ear', 'Silver-grey paint', plates.base(), { cad: 'outline with tabs, notches, ear and three holes' });
  put('housing', 'Housing cross bar', 'Silver-grey paint', plates.crossBar(), { cad: 'place and size', photo: 'its two prongs stand proud of the outer arm (about 2.5 mm)', schematic: 'notch size' });
  const seams = paintedBeads(), more = { photo: 'the seams almost flush under the paint, with a small lump at each end of a tab', schematic: 'width, height, ripple' };
  put('housing', 'Housing beads, motor side', 'Silver-grey paint', seams['Housing beads, motor side'], more);
  put('housing', 'Housing beads, outer side', 'Silver-grey paint', seams['Housing beads, outer side'], { photo: 'a low, ragged fillet between the outer side and the base along the ear, with small lumps on it; past it the seam is almost flush', schematic: 'where it starts and stops, where the lumps are' });
  put('housing', 'Housing beads, cross bar', 'Silver-grey paint', seams['Housing beads, cross bar'], { photo: 'lumps of weld in the corners where the bar meets the two arms', schematic: 'their size; the one on the motor\'s side is drawn like the one that is seen' });

  const seat80 = 0;
  const big = sprocketOutline({ teeth: 80, pitch: 6.35, roller: 3.3, phase: seat80, tip: 3, seat: 5 });
  put('steering_sprocket', '80-tooth steering sprocket', 'Zinc-plated steel', merge(disc(big, [circle(0, 0, 71, 72)], 2.8, 'w', [0, 0, 176.6], { bevel: 0.25, crease: 0.9 }),
    disc(circle(0, 0, 75.6, 120), [circle(0, 0, 25.99, 48), ...[0, 90, 180, 270].flatMap((t) => [[53.74, 2.5], [41.17, 4.4], [32.39, 2.54], [66.68, 2.54]].map(([r, s]) => circle(r * Math.cos(t * RAD), r * Math.sin(t * RAD), s, 16)))], 4, 'w', [0, 0, LEVEL.sprocket[0]], { bevel: 0.6 })),
    { cad: 'diameter, thickness, height, hole pattern', measured: 'its 80 teeth against the chain', schematic: 'tooth shape (standard for this pitch), rim thinned so the chain\'s inner plates pass' });
  const flat = -45.4, a0 = Math.acos(flat / 74.2), low = []; for (let i = 0; i <= 80; i++) { const t = -a0 + 2 * a0 * i / 80; low.push([74.2 * Math.cos(t), 74.2 * Math.sin(t)]); }
  put('steering_sprocket', 'Lower spacer', 'Black print, flat', disc(low, [[66.67, 0, 2.54], [0, 66.67, 2.54], [0, -66.67, 2.54], [53.74, 0, 7.04], [0, 53.74, 6.4], [0, -53.74, 6.4]].map((h) => ring(h, 24)), 9.98, 'w', [0, 0, LEVEL.lowerSpacer[0]], { bevel: 0.5 }), { cad: 'outline, holes, thickness', photo: 'black, printed' });
  put('housing', 'Base screws', 'Black oxide', merge([66.67, -66.67].map((v) => through(socketScrew({ thread: 4.8, head: 8.5, high: 5, shank: 20, washer: 11, thick: 0.9, segments: 40 }), along('-w', [0, v, LEVEL.base[0]])))), { cad: 'their holes', photo: 'heads and washers' });
  put('turntable', 'Upper spacer', 'Black print, flat', disc(circle(0, 0, 64.06, 96), [circle(0, 0, 47.5, 80), ...[0, 90, 180, 270].map((t) => circle(53.74 * Math.cos(t * RAD), 53.74 * Math.sin(t * RAD), 2.5, 14))], 5, 'w', [0, 0, LEVEL.upperSpacer[0]], { bevel: 0.4 }), { cad: 'rings, holes, thickness', schematic: 'material (not seen in a photograph)' });
  const ringScrews = [0, 90, 180, 270].map((t) => [53.74 * Math.cos(t * RAD), 53.74 * Math.sin(t * RAD)]);
  put('turntable', 'Turntable screws', 'Black oxide', merge(ringScrews.map(([u, v]) => through(socketScrew({ thread: 4, head: 7, high: 4, shank: 25, segments: 36 }), along('w', [u, v, LEVEL.bearing[1]])))), { cad: 'four M4 x 25 screws from the bearing\'s top down through spacer and sprocket', schematic: 'black (not seen in a photograph)' });
  put('steering_sprocket', 'Turntable screw nuts', 'Black oxide', merge(ringScrews.map(([u, v]) => through(hexNut(7, 3.2, 2.05), along('-w', [u, v, LEVEL.sprocket[0]])))), { cad: 'one nut under the sprocket, and a pocket in the lower spacer for each of the others', schematic: 'black (not seen in a photograph)' });
  const turnAt = (r) => [0, 90, 180, 270].map((t) => [r * Math.cos(t * RAD), r * Math.sin(t * RAD)]);
  const turnHoles = (r, from = 0) => [0, 90, 180, 270].map((t) => circle(r * Math.cos((t + from) * RAD), r * Math.sin((t + from) * RAD), 2.5, 14));
  put('turntable', 'Turntable bearing, outer ring', 'Bearing steel', disc(circle(0, 0, 60, 96), [circle(0, 0, 47.62, 80), ...turnHoles(53.74)], 10.5, 'w', [0, 0, LEVEL.bearing[0]], { bevel: 0.7 }), { cad: 'rings, holes, thickness', schematic: 'its bare steel finish (hidden in every photograph)' });
  put('top_mount', 'Turntable bearing, inner ring', 'Bearing steel', disc(circle(0, 0, 47.2, 80), [circle(0, 0, 35, 64), ...turnHoles(41.17)], 10.4, 'w', [0, 0, LEVEL.bearing[0]], { bevel: 0.7 }), { cad: 'rings, holes, thickness' });
  put('top_mount', 'Top mount', 'Black print, flat', disc(circle(0, 0, 47.06, 80), turnHoles(41.17), 5, 'w', [0, 0, LEVEL.topMount[0]], { bevel: 0.5 }), { cad: 'disc, holes, thickness', schematic: 'material (not seen in a photograph)' });
  put('deck_screws', 'Top mount screws', 'Black oxide', merge(turnAt(41.17).map(([u, v]) => through(merge(socketScrew({ thread: 4, head: 7, high: 4, shank: 15.2, segments: 32 }), threaded(2, -34, -15.2, 0.7, 20)), along('-w', [u, v, LEVEL.bearing[0]])))), { cad: 'the four holes, through ring and top mount', schematic: 'the screws, which side their heads are on, and how deep they go: neither the CAD nor a photograph shows them' });

  put('axle', 'Axle', 'Black oxide', axleKeyed(), { cad: 'diameter', photo: 'black, with a keyway; how far its ends stand out' });
  put('axle', 'Axle collar', 'Zinc-plated steel, turned', through(merge(turned([[7.96, 57.9], [7.96, 45.7], [8.46, 45.2], [14.98, 45.2], [15.88, 46.1]], 120), boredWall({ r: 15.88, z0: 46.1, z1: 57.5, at: 51.8, bore: 3.5, deep: 6, segments: 120 }), turned([[15.88, 57.5], [14.98, 58.4], [8.46, 58.4], [7.96, 57.9]], 120)), along('u', [0, 0, AXLE], -Math.PI / 2)), { photo: 'collar and its size against the axle, turned, with the hole for its set screw' });
  put('axle', 'Collar set screw', 'Black oxide', through(socketScrew({ thread: 6, head: 6.8, high: 4, shank: 0, key: 3.4, segments: 36 }), { o: [51.8, 0, AXLE - 10.2], a: [1, 0, 0], b: [0, -1, 0], c: [0, 0, -1] }), { photo: 'one set screw, sunk in its hole, with a hexagon socket' });

  const gap16 = drive.gaps[0], wheelTooth = sprocketOutline({ teeth: 16, pitch: 12.7, roller: 7.75, phase: gap16, seat: 7, tip: 3, over: -0.4 });
  put('drive_sprocket', '16-tooth wheel sprocket', 'Black oxide', disc(wheelTooth, [circle(0, 0, 16.5, 44), ...[34.7, 94.7, 154.7, 214.7, 274.7, 334.7].map((t) => circle(22 * Math.cos(t * RAD), 22 * Math.sin(t * RAD), 2, 14))], 2.9, 'u', [DRIVE.plane - 1.45, 0, AXLE], { bevel: 0.35, crease: 0.7 }), { cad: 'bore, bolt circle, 16 teeth in its name', measured: 'pitch 12.7 mm', photo: 'black, bright where the chain runs', schematic: 'tooth shape' });
  put('drive_sprocket', 'Sprocket spacer', 'Green print', through(tube(27.3, 16.5, DRIVE.plane + 1.45, -31.05, { chamfer: 0.3, segments: 64 }), along('u', [0, 0, AXLE])), { photo: 'a green printed spacer behind the chain', schematic: 'its diameter' });
  put('drive_sprocket', 'Sprocket bolts', 'Black oxide', merge([34.7, 94.7, 154.7, 214.7, 274.7, 334.7].map((t) => through(socketScrew({ thread: 4, head: 7, high: 3.4, shank: 12, segments: 32 }), along('-u', [DRIVE.plane - 1.45, 22 * Math.cos(t * RAD), AXLE + 22 * Math.sin(t * RAD)])))), { cad: 'bolt circle', photo: 'black socket heads', schematic: 'head height' });
  const holes = []; for (let k = 0; k < 4; k++) { const t = (0.8 + 90 * k) * RAD; holes.push(circle(36.96 * Math.cos(t), 36.96 * Math.sin(t), 4.7, 26)); const [v, w] = wheelBolt(k); holes.push(circle(v, w - AXLE, 3.17, 20)); }
  put('drive_sprocket', 'Hub disc', 'Satin steel', merge(disc(circle(0, 0, 50.8, 96), [...holes, circle(0, 0, 7.95, 32)], 5, 'u', [-31.05, 0, AXLE], { bevel: 1.1 }), through(merge(boredWall({ r: 20.17, z0: -26.2, z1: -14.5, at: -20, bore: 3.5, deep: 6, segments: 120 }), turned([[20.17, -14.5], [18.97, -13.3], [9.15, -13.3], [7.95, -14.5], [7.95, -26.2]], 120)), along('u', [0, 0, AXLE], -Math.PI / 2))), { cad: 'disc, boss, two rings of four holes', measured: 'it stands 6 mm further outboard than in the CAD', photo: 'zinc finish' });
  put('drive_sprocket', 'Hub set screw', 'Black oxide', through(socketScrew({ thread: 6, head: 6.8, high: 3.5, shank: 0, key: 3.4, segments: 36 }), { o: [-20, 0, AXLE - 14.8], a: [1, 0, 0], b: [0, -1, 0], c: [0, 0, -1] }), { photo: 'one set screw' });

  put('wheel', 'Tyre', 'Tyre rubber', through(tyre(), along('u', wheelCentre())), { cad: 'diameter and width', photo: 'grooved tread, fine rings at the shoulder', schematic: 'number and size of the grooves' });
  put('wheel', 'Dish hub', 'Dark silver wheel paint', through(wheelHub(), along('u', wheelCentre())), { photo: 'rolled lip, narrow trough, a full dome up to the bearing, pressed flat round each stud', schematic: 'its section, the inner face; the dark sealant round two of the studs is left out' });
  put('wheel', 'Hub bearing shields', 'Zinc-plated steel', merge([1, -1].map((s) => through(turned([[18.3, 12], [18.3, 16.5], [19.7, 16.6], [20, 17.4], [19.4, 18.1], [18.2, 18.3], [17.1, 17.6], [16.3, 16.2], [14.6, 15], [12.6, 14.4], [8.2, 14.4], [8.2, 12]], 72, { loop: true, crease: 0.9 }), along(s > 0 ? 'u' : '-u', wheelCentre())))), { photo: 'the bright ring round the axle on the outer face', schematic: 'the same ring on the inner face' });
  put('wheel_studs', 'Wheel studs', 'Black oxide', merge([0, 1, 2, 3].map((k) => { const [v, w] = wheelBolt(k); return merge(through(threaded(3.1, -26, 28.6, 1.05, 18), along('u', [0, v, w])), through(socketScrew({ thread: 6, head: 9.4, high: 2.6, shank: 4.5, key: 4, segments: 36, round: 1 }), along('-u', [-31.05, v, w]))); })), { cad: 'their holes', photo: 'black threads through the dish', schematic: 'low heads (they must clear the chain)' });
  put('wheel_nuts', 'Wheel nuts', 'Zinc-plated steel', merge([0, 1, 2, 3].map((k) => { const [v, w] = wheelBolt(k); return through(hexNut(10, 5.2, 3.12, { washer: 11.6, thick: 1.1, segments: 48 }), along('u', [STACK + DISH.seat, v, w])); })), { photo: 'nuts on the outer face' });

  for (const [name, axis, u] of [['outer', 'u', 39.7], ['motor side', '-u', -51.1]]) {
    const { race, seal } = flangeBearing(), at = along(axis, [u, 0, AXLE]);
    put('axle_bearings', `Axle bearing, ${name}`, 'Bearing steel', through(race, at), { cad: 'the hole it sits in', photo: 'flange, steel rings', schematic: 'width' });
    put('axle_bearings', `Axle bearing seal, ${name}`, 'Black seal', through(seal, at), { photo: 'black seal' });
  }
  put('encoder_coupling', 'Printed sleeve', 'Black print', encoder.sleeve(), { cad: 'diameters and lengths', photo: 'black, printed; an empty hole beside the screw' });
  put('encoder_coupling', 'Sleeve screw', 'Machined aluminium', encoder.sleeveScrew(), { photo: 'one silver socket screw, beside an empty hole' });
  put('encoder_coupling', 'Flange coupling', 'Machined aluminium', encoder.coupling(), { cad: 'diameters and lengths', photo: 'nickel finish, set screw' });
  put('encoder_coupling', 'Flange coupling screws', 'Machined aluminium', encoder.couplingScrews(), { cad: 'four holes', schematic: 'heads' });
  put('encoder_coupling', 'Encoder shaft', 'Bearing steel', encoder.shaft(), { cad: 'diameter and length' });
  put('encoder', 'Encoder body', 'Black painted metal', encoder.body(), { cad: 'envelope, cable outlet', photo: 'black, round back; its label, lettering and cable are left out' });
  put('encoder', 'Encoder face', 'Machined aluminium', encoder.face(), { cad: 'boss; four of the screw holes, from the cradle\'s', photo: 'bright flange, two holes side by side on its open half', schematic: 'the size of the holes' });
  put('encoder', 'Encoder face, hole floors', 'Black seal', encoder.holes(), { schematic: 'the dark bottom of each hole' });
  put('encoder', 'Encoder cradle', 'Black print', encoder.cradle(), { cad: 'the half tube with its window, end ring, wall, ears and screw holes', photo: 'black, printed; two of its three ears are seen. The third is left out: it would stand in the gusset' });
  put('encoder', 'Cradle screws', 'Black oxide', encoder.cradleScrews(), { cad: 'their holes', photo: 'black socket heads' });

  const own = hand > 0 ? { measured: 'outline and four slots (a few millimetres)', cad: 'thickness, height, the tabs, the bolt pattern' } : { cad: 'thickness, height, the tabs, the bolt pattern', measured: 'outline and four slots, from the bolt pattern in one photograph (about 5 mm)' };
  put('motor_mount', 'Slotted motor plate', 'Silver-grey paint', motorPlate(hand), own);
  put('motor_mount', 'Motor mount side plate', 'Silver-grey paint', plates.mountSide(), { cad: 'outline, window, holes, thickness' });
  put('motor_mount', 'Motor mount gusset', 'Silver-grey paint', plates.mountGusset(), { photo: 'a large plain triangle at the plate\'s near edge', measured: 'its size (about 5 mm)', cad: 'the plane it stands in, thickness, how it is let into the two plates' });
  put('motor_mount', 'Motor mount beads', 'Silver-grey paint', seams['Motor mount beads'], { photo: 'the seams painted over and almost flush, a small lump at the end of a tab', schematic: 'the low fillets in the inner corners (not seen); length, width, height' });
  const mountHoles = [[-53.32, 46.58], [-77.82, 51.86], [-41.88, 128.06]];
  put('motor_mount', 'Mount bolts', 'Black oxide', merge(mountHoles.map(([v, w]) => through(socketScrew({ thread: 8, head: 12.6, high: 8, shank: 25, segments: 44 }), along('-u', [-57.45, v, w])))), { cad: 'three socket screws, heads on the motor\'s side, 25 mm long' });
  put('housing', 'Mount bolt nuts', 'Black oxide', merge(mountHoles.map(([v, w], i) => through(hexNut(12.6, 6.4, 4.05, { washer: i < 2 ? 16.4 : 0, thick: 1.4 }), along('u', [-44.75, v, w], Math.PI / 6)))), { cad: 'on the wheel\'s side, their size', photo: 'black, on flat washers', schematic: 'no washer drawn under the upper one: not seen, and close to the chain' });

  put('drive_motor', 'Motor can', 'Gloss black motor can', atShaft(gearbox.can), { cad: 'diameter, length, offset from the gear shaft', photo: 'gloss black' });
  put('drive_motor', 'Motor end cap', 'Cast aluminium', atShaft(gearbox.cap), { cad: 'length', photo: 'silver casting with raised wedge ribs and a round boss', schematic: 'twelve ribs' });
  put('drive_motor', 'Gear case', 'Cast aluminium', atShaft(gearbox.casting), { cad: 'diameter, length, place', photo: 'silver casting: a stepped flange round the can, a shell with round shoulders and bosses, three-cornered ribs on its face toward the can', schematic: 'how many ribs and bosses there are, and where; how deep the shell is; the lid on the wheel\'s side' });
  put('drive_motor', 'Gear case screws', 'Black oxide', atShaft(gearbox.screws), { schematic: 'six screws' });
  put('drive_motor', 'Motor foot', 'Black painted metal', atShaft(gearbox.foot), { cad: 'its section, 5 mm thick, 55 x 110 mm, four holes on 42 x 95 mm', photo: 'black' });
  put('motor_sprocket', 'Motor shaft', 'Bearing steel', atShaft(gearbox.shaft), { cad: 'length', schematic: 'steps' });
  put('motor_sprocket', '9-tooth motor sprocket', 'Black oxide', smallSprocket({ teeth: 9, pitch: 12.7, roller: 7.75, phase: drive.gaps[1], thick: 2.9, hub: 11.5, bore: 5, long: 6.5, axis: 'u', at: [DRIVE.plane, sv, sw] }), { photo: 'size against the chain', schematic: 'a standard 9-tooth wheel' });
  put('slot_bolts', 'Slot bolts', 'Machined aluminium', bolts.screws, { measured: 'where they stand in the slots', photo: 'bright socket heads on washers' });
  put('drive_motor', 'Slot bolt nuts', 'Machined aluminium', bolts.nuts, { photo: 'nuts and thread behind the plate' });

  const nickel = bakedChain('drive', driven, 'u', [DRIVE.plane, 0, 0]), dark = bakedChain('steering', steering, 'w', [0, 0, STEERING.plane]);
  put('drive_chain', 'Drive chain links', 'Nickel chain', nickel.body, { measured: 'pitch 12.7 mm; 34 links fit the measured motor place', photo: 'bright plates with waists, riveted pins', schematic: 'plate thickness' });
  put('drive_chain', 'Drive chain pin ends', 'Bright pin ends', nickel.ends, { photo: 'riveted pins' });
  put('steering_chain', 'Steering chain links', 'Dark chain', dark.body, { measured: 'pitch 6.35 mm and the line it takes past both idlers', schematic: '116 links, for the 18-tooth wheel' });
  put('steering_chain', 'Steering chain pin ends', 'Bright pin ends', dark.ends, { photo: 'bright pin ends' });

  const step = stepper(STEERING.stepper), steerGaps = DRIVES.steering().gaps;
  put('stepper', 'Stepper laminations', 'Black laminations', step.stack, { cad: 'square and length of the earlier motor', photo: 'finned corners' });
  put('stepper', 'Stepper end plates', 'Black painted metal', step.ends, { cad: 'face size, screw square', photo: 'black' });
  put('stepper', 'Stepper cover', 'Black painted metal', step.cover, { cad: 'length', photo: 'black, its corners cut off, a little larger than the stack; its round label and lettering are left out', schematic: 'how far the corners are cut' });
  put('stepper', 'Stepper cover screws', 'Machined aluminium', step.coverScrews, { photo: 'a small bright screw in each corner' });
  put('stepper', 'Stepper cover screw recesses', 'Black seal', step.coverRecesses, { schematic: 'cross heads' });
  put('stepper', 'Stepper screws', 'Black oxide', step.screws, { cad: 'screw square', photo: 'socket heads' });
  put('stepper_sprocket', 'Stepper shaft', 'Bearing steel', step.shaft, { cad: 'length', schematic: 'diameter' });
  put('stepper_sprocket', '18-tooth stepper sprocket', 'Bearing steel', smallSprocket({ teeth: 18, pitch: 6.35, roller: 3.3, phase: steerGaps[1], thick: 2.8, hub: 13.2, bore: 3.18, long: 7.6, axis: 'w', at: [SU, SV, STEERING.plane] }), { schematic: 'not visible in any photograph: a standard 18-tooth wheel' });
  put('stepper', 'Blue stepper bracket', 'Blue print', bracket(), { measured: 'plate, legs and where it stands (about 4 mm)', photo: 'blue print, a round opening toward the wheel', schematic: 'the side away from the camera' });
  put('stepper', 'Bracket inserts', 'Yellow zinc', merge(BRACKET.inserts.map(([u, v]) => through(tube(2.7, 1.9, 193, LEVEL.deck[0] - 0.25, { chamfer: 0.2, segments: 28 }), along('w', [u, v, 0])))), { photo: 'brass-coloured spots in the same face of a spare bracket', schematic: 'that they are threaded inserts, how many and where' });
  put('deck_screws', 'Bracket screws', 'Deck screws', merge(BRACKET.inserts.map(([u, v]) => through(socketScrew({ thread: 3.6, head: 7, high: 4, shank: 51.5, washer: 10, thick: 1, segments: 36 }), along('w', [u, v, LEVEL.deck[1]])))), { schematic: 'all of it: no photograph shows how the bracket is held' });
  put('idlers', 'Idler rollers', 'Machined aluminium', merge(idler.bobbin(STEERING.near), idler.bobbin(STEERING.far)), { measured: 'place, flanges and core (about 2 mm)', photo: 'turned aluminium' });
  put('idlers', 'Idler bearing races', 'Bearing steel', merge(idler.races(STEERING.near), idler.races(STEERING.far)), { photo: 'a small bearing in each' });
  put('idlers', 'Idler bearing seals', 'Black seal', merge(idler.seal(STEERING.near), idler.seal(STEERING.far)), { photo: 'a small bearing in each' });
  put('deck_screws', 'Idler screws', 'Yellow zinc', merge(idler.screw(STEERING.near), idler.screw(STEERING.far)), { photo: 'yellow cross-head screws', schematic: 'the part that goes into the deck: how deep, and its point' });
  put('deck_screws', 'Idler screw recesses', 'Black seal', merge(idler.recess(STEERING.near), idler.recess(STEERING.far)), { photo: 'cross heads' });
  put('idlers', 'Near idler post', 'Machined aluminium', idler.post(STEERING.near), { photo: 'a turned aluminium post' });
  put('idlers', 'Far idler spacer', 'White nylon', idler.spacer(STEERING.far), { photo: 'white spacer' });
  put('idlers', 'Far idler foot', 'Black seal', idler.foot(STEERING.far), { photo: 'black foot' });
  return list;
}

// ---- what the sets need beside the finished module's own parts ----
// The steering drive before the redesign, from the CAD: 10-tooth sprocket 141 mm from the steering axis, flat plate, the same stepper 3 mm lower.
export function oldSteering() {
  const [u, v] = OLD_STEERING.stepper, drive = DRIVES.oldSteering(), chain = bakedChain('steering', drive.at(0).pins, 'w', [0, 0, OLD_STEERING.plane]);
  return { shift: [u - SU, v - SV, -3], parts: [
    { group: 'stepper_sprocket', name: '10-tooth stepper sprocket', slot: 'Bearing steel', mesh: smallSprocket({ teeth: 10, pitch: 6.35, roller: 3.3, phase: drive.gaps[1], thick: 2.8, hub: 6.3, bore: 3.18, long: 6, axis: 'w', at: [u, v, OLD_STEERING.plane] }), from: { cad: 'ten teeth, where it stands', schematic: 'tooth and hub shape' } },
    { group: 'stepper', name: 'Flat stepper plate', slot: 'Black print, flat', mesh: disc(rectangle(u - 28.5, v - 28.5, u + 28.5, v + 28.5, 0.5), [circle(u, v, 20.27, 44), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => circle(u + a * NEMA, v + b * NEMA, 3.07, 16))], 10, 'w', [0, 0, 155], { bevel: 0.4 }), from: { cad: 'square, thickness, holes, place', schematic: 'material' } },
    { group: 'steering_chain', name: 'Steering chain links', slot: 'Dark chain', mesh: chain.body, from: { schematic: '96 links; how far it hangs' } }, { group: 'steering_chain', name: 'Steering chain pin ends', slot: 'Bright pin ends', mesh: chain.ends, from: { schematic: 'as in the final chain' } },
  ] };
}
// The three housing plates as the jet leaves them, side by base by side, flat on the ground under the module. `of`: the part, `transform`: in the package's own frame.
// flatPoint(name, [across, up]) gives where a point of that plate's outline (outlines.mjs) lies then, in [u, v]: for a cut that runs along it.
export function flatPlates() {
  const h = (v) => v * UNITS_PER_MM, [x0, , z0] = ORIGIN;
  // A side stands across u. A quarter turn about the package's y takes (x, z) to (-way z, way x): it lies down with its tabs toward the base; `foot` is the face it lies on.
  return [...Object.entries(FLAT).map(([of, { way, u, foot }]) => ({ of, transform: { position: [x0 - h(u) + way * (z0 + h(LEVEL.base[1])), 0, z0 - way * (x0 - h(foot))], quaternion: [0, -way * Math.SQRT1_2, 0, Math.SQRT1_2], scale: [1, 1, 1] } })),
    { of: 'Housing base with its ear', transform: { position: [0, 0, -h(LEVEL.base[0])], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] } }];
}
// The deck over both front modules: butcher block staves in three tones, its front edge where the photographs show it. It is a set of its own, and not in the module at
// rest: a solid deck hides the whole steering drive from above.
export const DECK = { u: [-SECOND_MODULE_MM - 121, 121], v: [-228.5, 103], staves: 9 };
// One stave: a broken edge along both glue lines (`ease`: its two long edges, low v and high v), its grain in streaks along it, each vertex with its own colour.
function stave([a, b], [v0, v1], [w0, w1], [low, high], tone, seed) {
  const hash = (i) => { const v = Math.sin(127.1 * i + 311.7 * seed) * 43758.5453; return v - Math.floor(v); }, noise = (x) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return 2 * (hash(i) + (hash(i + 1) - hash(i)) * t) - 1; };
  const long = []; for (let v = v0 + high * 0 + low + 0.6 + 1.4 * hash(3); v < v1 - high - 0.6; v += 0.7 + 2.3 * hash(long.length + 11)) long.push(v);
  const tall = []; for (let w = w0 + 3 + 2 * hash(5); w < w1 - 3; w += 1.6 + 3 * hash(tall.length + 41)) tall.push(w);
  const corner = (v, w, r, from) => [0, 1, 2, 3].map((k) => { const t = from + k * Math.PI / 6; return [v + r * Math.cos(t), w + r * Math.sin(t)]; }), Q = Math.PI / 2;
  const section = [...corner(v0 + low, w0 + low, low, 2 * Q), ...long.map((v) => [v, w0]), ...corner(v1 - high, w0 + high, high, 3 * Q), ...tall.map((w) => [v1, w]), ...corner(v1 - high, w1 - high, high, 0), ...long.map((v) => [v, w1]).reverse(), ...corner(v0 + low, w1 - low, low, Q), ...tall.map((w) => [v0, w]).reverse()];
  const m = through(plate(section, [], b - a, { bevel: 0.3, crease: 0.9 }), along('u', [a, 0, 0])), color = [];
  for (let i = 0; i < m.position.length; i += 3) { const [, v, w] = m.position.slice(i, i + 3), end = Math.abs(m.normal[i]) > 0.7, s = end ? 0 : 0.5 * noise(v / 1.1 + w / 7.3 + 50) + 0.35 * noise(v / 4.7 + w / 11 + 90) + 0.15 * noise(v / 13 + w / 23), k = end ? 0.8 : 1 + 0.2 * s - 0.1 * Math.max(0, noise(v / 2.3 + w / 5 + 7)) ** 2; color.push(...tone.map((c, j) => c * k * (1 + (j - 1) * -0.04 * s))); }
  return { ...m, color };
}
const WIDE = (DECK.v[1] - DECK.v[0]) / DECK.staves, TONES = ['#c4965a', '#b5834a', '#cfa46a', '#bc8c50'].map((hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2));
// `open`: are its two glue faces free (cut) or do they meet the next stave?
const staveAt = (i, run, tone, seed, open = [!i, i === DECK.staves - 1], front = DECK.v[0] + i * WIDE) => stave(run, [front, DECK.v[0] + (i + 1) * WIDE], LEVEL.deck, open.map((free) => (free ? 1.6 : 0.35)), TONES[tone % 4], seed);
export function deckParts() {
  const { u: [u0, u1], staves } = DECK, out = [], long = (u1 - u0) / 3;
  // (each stave glued up from three or four lengths, their joints never side by side)
  for (let i = 0; i < staves; i++) { const from = u0 + long * [0.46, 0.8, 0.3, 0.62, 0.94, 0.4, 0.72, 0.36, 0.88][i], cuts = [u0, from, from + long, from + 2 * long, u1].filter((u, k, all) => !k || (u <= u1 && u - all[k - 1] > 20)); cuts[cuts.length - 1] = u1;
    for (let k = 0; k + 1 < cuts.length; k++) out.push(staveAt(i, [cuts[k], cuts[k + 1]], i * 3 + k * 2 + (i > 2 ? 1 : 0) + (i % 4 === 3 ? 1 : 0), 7 * i + k + 1)); }
  return [{ name: 'Deck staves', slot: 'Maple', mesh: merge(out), from: { measured: 'underside, front edge, thickness (about 5 mm)', photo: 'light staves in several tones, straight grain', schematic: 'staves, tones, grain, how far it goes to the sides and back: those three edges are where it is cut off' } }];
}

