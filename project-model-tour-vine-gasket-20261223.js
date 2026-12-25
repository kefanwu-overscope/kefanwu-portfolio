// The vine robot's lid joint, cut open (seven-tours-20261223): the printed lid above, the printed mount below with the pail's flange let into
// it, the orange TPU gasket between them, and two of the lid's screws. One number, the joint's progress, places all of it:
//   0 to 1  the lid, held up under the heads of its loose screws, comes down them onto the gasket;
//   1 to 2  the screws run in until their washers sit on the lid;
//   2 to 3  they pull: the lid goes down on the gasket and the rubber fills the ridges of both prints. How far down is what the ridges take: the
//           rubber keeps its volume, and next to none of it comes out at the edges (the photographs of the bolted joint show them flush);
//   3 to 4  the screws have stopped: the last of the valleys fill and the edges come back a little.
// Three-free plain arrays. It is a slice of the robot's own lid edge, at one of its screws on the outlet's side, and it stays in its place there: the
// robot round it goes while it is looked at, and comes back. Its ridges are drawn larger than a printer leaves them, and its gasket is the 3 mm of the design notes. What is
// recorded and what is schematic: tools/model-tour/VINE-GASKET-AIR-20261223.md.
//
// The block's millimetres: x from the joint's outer edge inward, y up from the tips of the mount's ridges, z toward the reader from the cut.
import { solids, LOOK, KIND, LAYER, smooth, clamp01, mix, frameAt } from './project-model-tour-vine-fittings-20261223.js';

export const GASKET = Object.freeze({ free: 3, wide: 16.5, bulge: 0.1 }); // (bulge: how far its two free edges stand out once it is bolted)
// The two prints' ridges on the faces the gasket lies on: how far apart and how deep (drawn: a usual print's lines are about a fifth as wide, and shallower still).
export const RIDGE = Object.freeze({ pitch: LAYER.line, deep: 0.85 });
export const SCREW = Object.freeze({ at: 6.34, next: -25.4, long: 30, radius: 2, pitch: 0.7, head: 7, headHigh: 4, washer: 9, washerHigh: 0.8 });
const LID = Object.freeze({ wide: 26, high: 21, hole: 2.25 }), MOUNT = Object.freeze({ upper: 7, lower: 12, hole: 2.04 }), DEEP = 43;
const FLANGE = Object.freeze({ from: 11.5, to: 17.95, wall: 16.5, high: 2.2, down: 22 }), GASKET_HOLE = 2.75;
const SWELL = 0.6, LIFT = 1.9, LOOSE = 2.1, FULL = 0.985; // (how far up the lid starts, how far the loose screws stand out of it once it is down: three turns; how full the ridges end)

// ---- The progress ----
// A ridge's profile across it: 0 on its tip, 1 in the valley beside it.
export const ridge = (x) => { const v = x / RIDGE.pitch, u = Math.abs(v - Math.floor(v) - 0.5) * 2; return (1 - Math.sqrt(1 - 0.94 * u * u)) / (1 - Math.sqrt(0.06)); };
const least = (a, b, k = 0.035) => { const h = clamp01(0.5 + (b - a) / (2 * k)); return mix(b, a, h) - k * h * (1 - h); };
const SHUT = 0.012; // (the rubber is drawn this far inside what it is pressed against)
// The gasket's upper and lower faces at x: against the lid's ridges, and against the mount's (or, further in, the pail's smooth flange).
export const upperAt = (x, joint) => (joint.pressed > 0 ? least(joint.gap + RIDGE.deep * ridge(x), joint.gap + RIDGE.deep * joint.fill) - SHUT : GASKET.free - SHUT);
export const lowerAt = (x, joint) => (x > FLANGE.from ? SHUT : SHUT - (joint.pressed > 0 ? least(RIDGE.deep * ridge(x), RIDGE.deep * joint.fill) : 0));
// What the ridges of both prints take of the gasket's section, mm2, when they are full to `fill` of their depth: a table, read both ways.
const ACROSS = 1009, TAKEN = (() => { const out = [0]; for (let k = 1; k <= 200; k++) { let area = 0; for (let i = 0; i < ACROSS; i++) { const x = GASKET.wide * (i + 0.5) / ACROSS, d = RIDGE.deep * Math.max(0, least(ridge(x), k / 200, 0.035 / RIDGE.deep)); area += d * (x > FLANGE.from ? 1 : 2); } out.push(Math.max(out[k - 1], area * GASKET.wide / ACROSS)); } return out; })();
const takenBy = (fill) => { const v = clamp01(fill) * 200, k = Math.min(199, Math.floor(v)); return mix(TAKEN[k], TAKEN[k + 1], v - k); };
const fillFor = (area) => { let lo = 0, hi = 200; if (!(area > 0)) return 0; if (area >= TAKEN[200]) return 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TAKEN[m] <= area) lo = m; else hi = m; } return (lo + (area - TAKEN[lo]) / ((TAKEN[hi] - TAKEN[lo]) || 1)) / 200; };
// (what stands out at the two free edges, rounded: two thirds of their height)
const atEdges = (gap, bulge) => 2 * (2 / 3) * gap * bulge;
// So the bolted gasket's height is not a choice: it is what is left when the ridges are full and the edges stand out by that much.
export const PRESSED = (GASKET.free * GASKET.wide - takenBy(FULL)) / (GASKET.wide + 2 * (2 / 3) * GASKET.bulge);
export function jointAt(progress) {
  const u = Math.max(0, Math.min(4, Number.isFinite(progress) ? progress : 0)), v = clamp01(u - 2), pressed = v * v * (3 - 2 * v), rest = smooth(u - 3);
  const gap = GASKET.free + LIFT * (1 - smooth(u)) - (GASKET.free - PRESSED) * pressed;
  // (where the screws' heads are: standing still until they are turned, then in by a turn's pitch a turn)
  const seat = Math.min(gap, GASKET.free) + LID.high + LOOSE * (1 - smooth(u - 1));
  // (while it is being pressed its edges run out a little further than they stay, and come back once the screws have stopped, into the last of the valleys)
  const bulge = GASKET.bulge * pressed * pressed * (1 + SWELL * (1 - rest)), fill = pressed > 0 ? fillFor((GASKET.free - gap) * GASKET.wide - atEdges(gap, bulge)) : 0;
  // (a right-hand thread: the screw has turned by exactly what it has gone down)
  return { u, gap, seat, pressed, fill, turn: 2 * Math.PI * (seat - PRESSED - LID.high) / SCREW.pitch, bulge };
}

// ---- The gasket: its section, carried back from the cut; round the first screw it stands away from it ----
const EDGE = 1.25, AROUND = [0, 0.2, 0.45, 0.85, 1.3, 1.75, 2.15, 2.45, 2.65, GASKET_HOLE], BACK = [...AROUND, 3.6, 9, 18, 29, DEEP], HEIGHTS = 9;
const steps = (a, b, n) => Array.from({ length: n + 1 }, (unused, i) => a + (b - a) * i / n);
const COLUMNS = [steps(0, SCREW.at, Math.round(18 * SCREW.at / RIDGE.pitch)), steps(SCREW.at, GASKET.wide, Math.round(18 * (GASKET.wide - SCREW.at) / RIDGE.pitch))];
const holeAt = (z, r) => (z < r ? Math.sqrt(r * r - z * z) : 0);
// (the grids of one half: its face at the cut, upper and lower faces, free edge, and the side of the hole)
const HALVES = COLUMNS.map((columns, side) => ({ side, columns, sheets: [
  { rows: HEIGHTS, across: columns.length, at: (j, i) => [i, j / (HEIGHTS - 1), 0] },
  { rows: BACK.length, across: columns.length, at: (j, i) => [i, 1, BACK[j]] },
  { rows: BACK.length, across: columns.length, at: (j, i) => [i, 0, BACK[BACK.length - 1 - j]] },
  side === 0 ? { rows: HEIGHTS, across: BACK.length, at: (j, i) => [0, j / (HEIGHTS - 1), BACK[BACK.length - 1 - i]] } : { rows: HEIGHTS, across: BACK.length, at: (j, i) => [columns.length - 1, j / (HEIGHTS - 1), BACK[i]] },
  side === 0 ? { rows: HEIGHTS, across: AROUND.length, at: (j, i) => [columns.length - 1, j / (HEIGHTS - 1), AROUND[i]] } : { rows: HEIGHTS, across: AROUND.length, at: (j, i) => [0, j / (HEIGHTS - 1), AROUND[AROUND.length - 1 - i]] },
] }));
const PLACES = HALVES.flatMap(({ side, columns, sheets }) => sheets.flatMap(({ rows, across, at }) => Array.from({ length: rows * across }, (unused, k) => { const [column, v, z] = at(Math.floor(k / across), k % across); return { side, x: columns[column], v, z, edge: side === 0 && column === 0 && z > 0 }; })));
const GASKET_INDEX = (() => { const out = []; let base = 0; for (const { sheets } of HALVES) for (const { rows, across } of sheets) { for (let j = 0; j < rows - 1; j++) for (let i = 0; i < across - 1; i++) { const a = base + j * across + i, b = a + 1, c = a + across, d = c + 1; out.push(a, b, d, a, d, c); } base += rows * across; } return Uint32Array.from(out); })();
export function gasketPoint({ side, x, v, z }, joint) {
  const w = holeAt(z, GASKET_HOLE), at = side === 0 ? Math.min(x, SCREW.at - w) : Math.max(x, SCREW.at + w), lower = lowerAt(at, joint), upper = upperAt(at, joint);
  const swell = 1 - (2 * v - 1) ** 2, near = (d) => Math.exp(-Math.max(0, d) / EDGE);
  // (the outer edge, the pail's side, and a little into the screw's hole)
  let push = -near(at) + near(GASKET.wide - at);
  if (w > 0) push += (side === 0 ? 1 : -1) * 0.55 * near(Math.abs(at - SCREW.at) - w);
  return [at + joint.bulge * swell * push, lower + (upper - lower) * v, -z];
}
// How much of the light comes to the gasket's upper face: open to it at the slice's rims, dark further in under the lid, the darker the narrower the slot.
// (and the three fine lines along its outer edge that the robot's own has)
export const lightOn = ({ side, x, v, z, edge }, joint) => {
  if (v < 1) return edge && v > 0.1 && Math.abs(4 * v - Math.round(4 * v)) < 0.01 ? 0.84 : 1;
  const open = Math.max(0, joint.gap - GASKET.free), inside = clamp01(z / 0.45) * clamp01((side === 0 ? x : 1e3) / 1.6), k = inside * inside * (3 - 2 * inside);
  return 1 - k * mix(0.93, 0.66, clamp01(open / LIFT));
};

// ---- The two prints, the pail's rim and the screws ----
// (the lid's blue and how little of the room it gives back are the robot's own lid's, so that the block goes back into its edge in one colour)
const BLUE = '#0d266c', SHINE = 0.14, FINISH = Object.freeze({
  lid: [BLUE, 0.5, 0, SHINE], lidCut: ['#16388f', 0.62, 0, KIND.cut + SHINE], lidEdge: [BLUE, 0.5, 0, KIND.bands + SHINE], white: ['#eceae5', 0.52, 0, 0], whiteCut: ['#dcdad3', 0.64, 0, KIND.cut],
  black: ['#26272a', 0.54, 0, 0], blackCut: ['#3a3c40', 0.66, 0, KIND.cut], pail: ['#ccd6dc', 0.28, 0, KIND.tube], pailCut: ['#b7c5cd', 0.4, 0, 0],
  steel: ['#26282b', 0.4, 0.45, 0], socket: ['#101113', 0.7, 0.2, 0], washer: ['#303236', 0.42, 0.55, 0],
});
// A block of one print, cut at z = 0, with the screw's hole half open there. `low` and `high`: its faces' heights at x.
// (`dark`: the face the gasket lies on, 'low' or 'high': no light comes to it more than a little way in from the cut)
function block(make, { from, to, low, high, hole, finish, cut, edge = finish, fine = 18, dark = null }) {
  const parts = hole ? [[from, SCREW.at, 0], [SCREW.at, to, 1]] : [[from, to, -1]], back = hole ? [0, 0.15, 0.3, 0.45, 0.9, 1.4, ...[0.85, 1].map((k) => k * hole), 4, 12, 26, DEEP].sort((a, b) => a - b) : [0, DEEP];
  for (const [a, b, side] of parts) {
    const columns = steps(a, b, Math.max(2, Math.round(fine * (b - a) / RIDGE.pitch))), at = (x, z) => { const w = hole ? holeAt(z, hole) : 0; return side === 0 ? Math.min(x, SCREW.at - w) : side === 1 ? Math.max(x, SCREW.at + w) : x; };
    const p = (x, face, z) => { const X = at(x, z); return [X, face(X), -z]; }, under = (which) => (dark === which ? { shade: ([, , z]) => 1 - 0.92 * smooth(-z / 0.45) } : {});
    make.grid([columns.map((x) => p(x, low, 0)), columns.map((x) => p(x, high, 0))], cut);
    make.grid(back.map((z) => columns.map((x) => p(x, high, z))), finish, under('high'));
    make.grid([...back].reverse().map((z) => columns.map((x) => p(x, low, z))), finish, under('low'));
    if (side !== 1) make.grid([low, high].map((face) => [...back].reverse().map((z) => p(a, face, z))), edge);
    if (side !== 0) make.grid([low, high].map((face) => back.map((z) => p(b, face, z))), side === 1 || !hole ? cut : finish);
    make.grid([low, high].map((face) => [...columns].reverse().map((x) => p(x, face, DEEP))), finish);
  }
  // (the hole's own wall, seen from the cut)
  if (hole) { const arc = steps(0, Math.PI, 20); make.grid([low, high].map((face) => arc.map((t) => { const x = SCREW.at - hole * Math.cos(t); return [x, face(x), -hole * Math.sin(t)]; })), finish, { shade: () => 0.62 }); }
}
const flat = (y) => () => y;
function lidBlock() {
  const make = solids(FINISH);
  block(make, { from: 0, to: LID.wide, low: (x) => RIDGE.deep * ridge(x), high: flat(LID.high), hole: LID.hole, finish: 'lid', cut: 'lidCut', edge: 'lidEdge', dark: 'low' });
  return make;
}
function mountBlock() {
  const make = solids(FINISH), top = (x) => -RIDGE.deep * ridge(x);
  block(make, { from: 0, to: FLANGE.from, low: flat(-MOUNT.upper), high: top, hole: MOUNT.hole, finish: 'white', cut: 'whiteCut', dark: 'high' });
  // (its inner edge is let down for the pail's flange)
  block(make, { from: FLANGE.from, to: FLANGE.wall, low: flat(-MOUNT.upper), high: flat(-FLANGE.high), hole: 0, finish: 'white', cut: 'whiteCut' });
  block(make, { from: 0, to: FLANGE.wall, low: flat(-MOUNT.upper - MOUNT.lower), high: flat(-MOUNT.upper - 0.08), hole: 0, finish: 'black', cut: 'blackCut' });
  return make;
}
function pailRim() {
  const make = solids(FINISH), { from, to, wall, high, down } = FLANGE, r = 0.9;
  // (the wall, over the mount's edge and out along it; its corner rounded)
  const turn = steps(0, Math.PI / 2, 5).map((a) => [to - r + r * Math.sin(a), -r + r * Math.cos(a)]);
  const outline = [[from + 0.06, -high + 0.05], [wall, -high + 0.05], [wall, -down], [to, -down], ...[...turn].reverse(), [from + 0.06, 0]];
  const ring = (z) => outline.map(([x, y]) => [x, y, -z]);
  const front = ring(0), back = ring(DEEP), n = outline.length;
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; make.grid([[front[i], back[i]], [front[k], back[k]]], 'pail'); }
  // (its face at the cut: the flange, then the wall)
  make.grid([[[from + 0.06, -high + 0.05, 0], [wall, -high + 0.05, 0]], [[from + 0.06, 0, 0], [wall, 0, 0]]], 'pailCut');
  const side = [[to, -high + 0.05], [to, -r], ...[...turn].reverse().slice(1)]; make.grid([[[wall, -down, 0], [to, -down, 0]], [[wall, -high + 0.05, 0], [to, -high + 0.05, 0]]], 'pailCut'); make.grid(side.map(([x, y]) => [[wall, y, 0], [x, y, 0]]), 'pailCut');
  return make;
}
// The screw, its head's seat at y = 0 and its shank down; a cut thread below the plain part.
function screwMesh() {
  const make = solids(FINISH), { long, radius, pitch, head, headHigh } = SCREW, R = head / 2, socket = 3 / Math.sqrt(3), sides = 30;
  // (z up here: turned about y)
  const frame = { o: [0, 0, 0], x: [0, 0, 1], y: [1, 0, 0], z: [0, 1, 0] };
  make.turned([[0, 0], [R, 0], [R, headHigh - 0.35], [R - 0.35, headHigh], [socket + 0.25, headHigh]], 'steel', { frame, sides: 40 });
  // (the hexagon socket: down its six flats to its floor)
  const hex = (r, y) => Array.from({ length: 6 }, (unused, k) => { const a = Math.PI * k / 3; return [r * Math.sin(a), y, r * Math.cos(a)]; }), rim = Array.from({ length: 36 }, (unused, k) => { const a = Math.PI * k / 18, c = Math.cos((a % (Math.PI / 3)) - Math.PI / 6), r = socket * Math.cos(Math.PI / 6) / c; return [r * Math.sin(a), headHigh, r * Math.cos(a)]; });
  const lip = Array.from({ length: 36 }, (unused, k) => { const a = Math.PI * k / 18; return [(socket + 0.25) * Math.sin(a), headHigh, (socket + 0.25) * Math.cos(a)]; });
  make.grid([lip, rim], 'steel', { closed: true });
  for (let k = 0; k < 6; k++) { const a = hex(socket, headHigh), b = hex(socket, headHigh - 2), i = (k + 1) % 6; make.grid([[a[k], a[i]], [b[k], b[i]]], 'socket'); }
  make.fan(hex(socket, headHigh - 2), 'socket');
  const plain = 10, rows = Math.round((long - plain) / pitch * 9), thread = (y, a) => { const t = (y / pitch - a / (2 * Math.PI)) % 1, v = Math.abs((t < 0 ? t + 1 : t) - 0.5) * 2; return radius - 0.4 * Math.min(1, Math.max(0, v * 1.25 - 0.12)) * clamp01((-plain - y) / 0.9); };
  const at = (r, y, a) => [r * Math.sin(a), y, r * Math.cos(a)], angles = Array.from({ length: sides }, (unused, k) => 2 * Math.PI * k / sides), end = (y) => Math.max(0, 1 - 0.32 * clamp01((-long + 0.9 - y) / 0.9));
  make.grid([-long, -long + 0.45, ...steps(-long + 0.9, -plain, rows), 0].map((y) => angles.map((a) => at(thread(y, a) * end(y), y, a))), 'steel', { closed: true });
  make.fan([...angles].reverse().map((a) => at(radius * 0.68, -long, a)), 'steel');
  return make;
}
function washerMesh() {
  const make = solids(FINISH), R = SCREW.washer / 2, h = SCREW.washerHigh;
  make.turned([[2.15, 0], [R, 0], [R, h - 0.12], [R - 0.12, h], [2.15, h], [2.15, 0]], 'washer', { frame: { o: [0, 0, 0], x: [0, 0, 1], y: [1, 0, 0], z: [0, 1, 0] }, sides: 40 });
  return make;
}

// ---- Where the block stands ----
// Its place is the robot's own lid edge (blockFrame), a hair inside the lid's own faces; it is drawn over them all the same (OVER, a push toward the eye of
// about a millimetre), so that shut it is the lid's edge itself, and shows alone once the robot round it has gone.
export const INSIDE = 0.25;
const OVER = 3000, BLOCK_LOOK = Object.freeze({ ...LOOK, offset: OVER });

// The joint's parts. `frame`: { origin, x, y, z, unit }, where the block's millimetres are in the model's units (x, y, z right-handed);
// `progress(pose)`: the joint's number.
export function gasketJoint({ name = 'joint', frame, progress }) {
  const source = ([a, b, c]) => [0, 1, 2].map((k) => frame.origin[k] + frame.unit * (a * frame.x[k] + b * frame.y[k] + c * frame.z[k])), way = ([a, b, c]) => [0, 1, 2].map((k) => frame.unit * (a * frame.x[k] + b * frame.y[k] + c * frame.z[k]));
  const NAMES = Object.freeze({ lid: `${name}-lid`, mount: `${name}-mount`, rim: `${name}-rim`, gasket: `${name}-gasket`, screws: [`${name}-screw-1`, `${name}-screw-2`], washers: `${name}-washers` });
  // (every rigid part is built about its own zero and placed by the pose)
  const about = (p) => way(p), build = (make) => () => make().done(about), solid = (part, make, more = {}) => ({ name: part, build: build(make), material: BLOCK_LOOK, ...more });
  const parts = [
    solid(NAMES.lid, lidBlock), solid(NAMES.mount, mountBlock), solid(NAMES.rim, pailRim),
    solid(NAMES.screws[0], screwMesh), solid(NAMES.screws[1], screwMesh), solid(`${NAMES.washers}-1`, washerMesh), solid(`${NAMES.washers}-2`, washerMesh),
    { name: NAMES.gasket, vertices: PLACES.length, index: () => GASKET_INDEX, material: { color: '#f16423', vertexColors: true, offset: OVER, roughness: 0.55, metalness: 0, machine: true, shader: { key: 'tour-vine-rubber', uniforms: {}, vertex: [], fragment: [['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.specularColor *= 0.35;']] } },
      colors: () => new Float32Array(3 * PLACES.length).fill(1), colorsMove: true,
      changed: (pose) => jointAt(progress(pose)).u, shape: (pose) => jointAt(progress(pose)).u,
      positions(pose, out, attributes) {
        const joint = jointAt(progress(pose)), light = attributes?.color?.array;
        for (let i = 0; i < PLACES.length; i++) {
          const p = gasketPoint(PLACES[i], joint), q = source(p), shade = light ? lightOn(PLACES[i], joint) : 1;
          for (let k = 0; k < 3; k++) { out[3 * i + k] = q[k]; if (light) light[3 * i + k] = shade; }
        }
        return out;
      } },
  ];
  const names = new Set(parts.map((part) => part.name)), STILL = [0, 0, 0, 1];
  const turned = (angle) => { const s = Math.sin(angle / 2); return [frame.y[0] * s, frame.y[1] * s, frame.y[2] * s, Math.cos(angle / 2)]; };
  return Object.freeze({
    parts, names: NAMES, has: (part) => names.has(part), point: source,
    place(part, at) {
      const joint = jointAt(at), put = source, washer = part.startsWith(NAMES.washers) ? Number(part.at(-1)) - 1 : -1, screw = NAMES.screws.indexOf(part);
      if (part === NAMES.lid) return { position: put([0, joint.gap, 0]), quaternion: STILL, visible: true };
      if (screw >= 0) return { position: put([SCREW.at, joint.seat + SCREW.washerHigh, screw * SCREW.next]), quaternion: turned(joint.turn + screw * 0.9), visible: true };
      if (washer >= 0) return { position: put([SCREW.at, joint.gap + LID.high, washer * SCREW.next]), quaternion: STILL, visible: true };
      return { position: part === NAMES.gasket ? [0, 0, 0] : put([0, 0, 0]), quaternion: STILL, visible: true };
    },
  });
}
export const MESHES = Object.freeze({ lidBlock, mountBlock, pailRim, screwMesh, washerMesh });
export { PLACES as GASKET_PLACES, GASKET_INDEX, LID, MOUNT, FLANGE, DEEP, frameAt };

// ---- The beat ("Sealing"; seconds from its start) ----
// The block is a slice of the robot's lid edge, at one of its screws on the outlet's side, with nothing else there. The camera watches the joint close,
// standing still from before the screws pull until the filled ridges have been seen; then it draws back while the robot comes back round the block, and only
// when it stands whole in the picture does its lid lift, with its screws and its motor, off the gasket that has just been seen. `unit`: the model's units a millimetre.
const DEG = Math.PI / 180, text = (value, source) => ({ text: value, source });
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
// (the lid's outer edge there, the screw's own place along it, and the top of the mount the gasket lies on: measured on the robot's model)
export const EDGE_AT = Object.freeze({ x: -0.901, screw: -0.5958, top: 2.4406 });
export function blockFrame(unit, { x, screw, top } = EDGE_AT) {
  return Object.freeze({ origin: [x + INSIDE * unit, screw, top], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0], unit });
}
// What the end of the beat opens: the lid with all that stands on it, as one piece, and the outlet's own joint, each a little.
export const OPENS = Object.freeze({
  lid: { stagger: 0.25, members: [
    { parts: ['lid_screws', 'mat_dark_part_0', 'motor_can', 'mat_rubber_part_3', 'mat_rubber_part_1', 'mat_printed_part_36'], axis: [0, 0, 1], distance: 0.42 },
    { parts: ['mat_rubber_part_2'], axis: [0, 0, 1], distance: 0.17 },
  ] },
  spout: { stagger: 0.25, members: [
    { parts: ['converter_screws', 'mat_aero_part_5', 'outlet_band', 'outlet_tube_end', 'Functional vine \u2014 growing outer wall, rolling tip, inner retu', 'mat_printed_part_30'], axis: [-1, 0, 0], distance: 0.34 },
    { parts: ['mat_rubber_part_4'], axis: [-1, 0, 0], distance: 0.15 },
  ] },
});
export function gasketBeat(joint, unit) {
  const mm = (...values) => values.map((n) => n * unit), on = (x, y, z = 0) => joint.point([x, y, z]);
  const long = 9;
  return {
    id: 'gasket', eyebrow: 'Sealing',
    title: text('Pressure vessel and sealing', 'projectData.vineRobot.details[1].title'),
    line: text('Printed TPU 85A gaskets (0.5-3 mm) for five seal families; the soft durometer conforms to FDM layer lines under bolt preload, making the printed vessel sealable.', 'projectData.vineRobot.highlights[1]'),
    // (under a phone's picture there is room for three lines)
    phoneLine: text('Printed TPU 85A gaskets conform to the FDM surfaces.', 'caseStudyData.vineRobot.chapters[1].detailParagraphs[0]'),
    leader: null, duration: long, travel: [0, 0.001], caption: [0.5, 8.6], hold: 7.1,
    camera: { ...view(-22, 6), lens: 14, fit: [], aim: on(9, 5.6), span: mm(60, 50), margin: 1,
      path: [
        { t: 0.001, ...view(-28, 10), aim: on(10, 6), span: mm(82, 68), phoneSpan: mm(50, 69) },
        // (all of the block stays in the picture, from its screws' heads, which stand proud of the lid at first, to its foot)
        { t: 0.8, ...view(-24, 7.5), aim: on(9.4, 6), span: mm(65, 54), phoneSpan: mm(41, 56) },
        { t: 1.35, ...view(-22, 6), aim: on(9, 5.6), span: mm(60, 50), phoneSpan: mm(38.5, 52) },
        { t: 4.5, ...view(-22, 6), aim: on(9, 5.6), span: mm(60, 50), phoneSpan: mm(38.5, 52) },
        { t: 5.1, ...view(-34, 13), aim: [-0.8, -0.45, 2.42], span: mm(250, 205), phoneSpan: mm(170, 230) },
        { t: 5.7, ...view(-42, 18), aim: [-0.5, -0.3, 2.2], span: mm(360, 320), phoneSpan: mm(300, 400) },
        { t: 6.25, ...view(-46, 20), aim: [-0.08, 0, 1.6], span: mm(560, 560), phoneSpan: mm(504, 640), phone: { aim: [0.09, -0.17, 1.6] } },
        { t: 7.8, ...view(-47, 20), aim: [-0.08, 0, 1.6], span: mm(552, 552), phoneSpan: mm(500, 636), phone: { aim: [0.09, -0.17, 1.6] } },
        { t: long, ...view(-45, 17), aim: [-0.03, 0, 1.5], span: mm(500, 540), phoneSpan: mm(400, 560) },
      ] },
    light: { softbox: [[0, 1]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1.05]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] },
    explode: { lid: [[6.2, 0], [7, 1], [7.75, 1], [8.7, 0]], spout: [[6.3, 0], [7.05, 1], [7.75, 1], [8.7, 0]] },
    pose: [], lines: [],
    // (the robot is away while its slice is looked at)
    clear: [{ except: [], out: [-1, 0], in: [4.7, 5.2] }],
    // (the lid's own, and the one between the outlet and what bolts to it)
    // (the stage's own white over its top and its foot while the robot, coming back, is larger than the picture)
    overlays: [{ kind: 'edge', foot: true, draw: [4.7, 4.85], out: [5.9, 6.15] }, { kind: 'parts', items: [
      { label: text('TPU gasket', 'projectData.vineRobot.gallery[4].alt'), part: 'mat_rubber_part_2', point: [1.06, -0.84, 2.457], way: [0, 90], phone: true },
      { label: text('TPU gasket', 'projectData.vineRobot.details[2].points[1]'), part: 'mat_rubber_part_4', point: [-0.8, -0.42, 0.42], way: [-115, -65], phone: true },
    ], draw: [6.55, 7], out: [8, 8.3] }],
    channels: { robot: [[0, 1]], block: [[0, 1], [5.22, 1], [5.45, 0]], seal: [[0, 0], [0.12, 0], [0.7, 1], [1.55, 2], [3, 3], [3.5, 4]] },
  };
}
