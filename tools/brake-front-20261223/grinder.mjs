// A plain manual surface grinder, of no particular make: what the grinding beat shows round the disc. Schematic: its main sizes are
// the published ones of a machine of this class (table 152 x 457 mm, wheel 203 mm, travel 508 x 196 mm); the rest is drawn from how
// such machines look: a cream base and column, a deep blue tray round the table, a black folded cover on the column's front, black handwheels,
// a button box and a lamp on the right. No lettering, no plates.
//
// Millimetres. x to the operator's right, y away from the operator, z up; the origin is the middle of the magnetic table's top with
// the table centred, under the wheel's middle. Each group below is one node of the file, about the file's origin except where its
// `at` says otherwise, so that a tour can move it: the table along x with the saddle along y, the head up and down, the wheel and
// the handwheels about their own axles.
import { arc, box, circle, hexagon, inset, join, lathe, mirrored, prism, put, rectangle, rounded, roundOff, shifted, solid, spindle, stack, inside, torus, tube } from './solids.mjs';

export const GRINDER = Object.freeze({ step: 1 / 24, wheel: 101.5, width: 16, travel: [254, 98], chuck: [457, 152], floor: -1010, slot: [-70, 560], head: [20, 330] });
const C = 'Machine paint, cream', B = 'Machine paint, blue', K = 'Machine black', S = 'Machined steel', G = 'Magnetic table, ground steel', P = 'Magnetic table, brass lines', W = 'Grinding wheel, abrasive', D = 'Machine paint, dark', F = 'Machine cover, black cloth', N = 'Machine button, green', R_ = 'Machine button, red';
export const FINISHES = Object.freeze([C, B, K, S, G, P, W, D, F, N, R_]);

const facing = { x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] }, across = { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }; // a shape drawn in x-z with its depth to the front; one drawn in y-z with its depth to the right
const front = (mesh, at = [0, 0, 0]) => put(mesh, { ...facing, origin: at }), side = (mesh, at = [0, 0, 0]) => put(mesh, { ...across, origin: at });
const slab = (outline, holes, from, to, soften = 1.5) => solid(prism(outline, holes, from, to, { soften }));
const screw = (r = 5, h = 4) => lathe([[0, 0], [r, 0], [r, h - 1], [r - 1, h], [r * 0.62, h], [r * 0.62, h - 2.4], [0, h - 2.4]], 20);

// A three-spoked handwheel about w, its rim at 0, its crank handle towards +w.
function handwheel(R) {
  const rim = R > 120 ? 13 : 11, hub = lathe([[9, -34], [21, -34], [22, -33], [22, 10], [20, 14], [9, 14]], 40), nut = lathe([[0, 14], [hexagon(17), 14], [hexagon(17), 22], [6, 24], [0, 24]], 36);
  const spokes = [90, 210, 330].map((a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), at = (r, w) => [r * c, r * s, w]; return tube([at(17, -14), at(R * 0.35, -11), at(R * 0.7, -4), at(R - rim, 0)], [9, 8.5, 8, 8.5], 14); });
  const a = 35 * Math.PI / 180, handle = shifted(spindle([[5, 4], [5, 14], [9, 16], [11, 34], [10, 58], [7, 64], [3, 66]], 24), [(R - rim) * Math.cos(a), (R - rim) * Math.sin(a), 0]);
  return { black: join(torus(R - rim, rim, 72, 16), hub, ...spokes, handle), steel: nut };
}

function base() {
  const f = GRINDER.floor, cabinet = box([-325, -240, f + 60], [325, 610, -216], 10), foot = box([-318, -233, f], [318, 603, f + 62], 4);
  const door = front(slab(rectangle(-270, f + 120, 270, -300, 14), [], 0, 5, 1.5), [0, -239, 0]), pull = front(slab(rectangle(222, -640, 240, -540, 8), [], 5, 13, 2), [0, -239, 0]);
  const cupboard = box([325 - 1, -190, -760], [470, 170, -330], 6), lid = side(slab(rectangle(-178, -748, 158, -342, 8), [], 0, 5), [469, 0, 0]), latch = side(lathe([[0, 0], [14, 0], [14, 7], [12, 9], [0, 9]], 28), [474, 120, -545]);
  const ways = [-215, 215].map((x) => box([x - 24, -232, -218], [x + 24, 280, -196], 2));
  // the column: two channels either side of the slot the head slides in, open behind, under one cap
  const channel = rounded([[90, 300], [170, 300, 14], [170, 600, 3], [158, 600], [158, 316, 6], [102, 316], [102, 334], [90, 334]], 15), column = [channel, mirrored(channel)].map((ring) => slab(ring, [], -217, 628, 1));
  const cap = box([-174, 296, 620], [174, 604, 646], 6), sill = box([-92, 301, -217], [92, 332, -66], 2), lintel = box([-92, 301, 556], [92, 332, 622], 2);
  const boss = side(lathe([[0, 0], [34, 0], [34, 24], [30, 28], [0, 28]], 40), [169, 372, 552]);
  // the button box on the cupboard's front, and the lamp on its bent arm at the column's right side
  const box_ = front(slab(rounded([[352, -560, 8], [448, -560, 8], [448, -372, 8], [352, -372, 8]], 10), [], 0, 34, 3), [0, -189, 0]), button = (x, z, r = 17) => front(lathe([[0, 0], [r, 0], [r, 11], [r - 3, 14], [0, 14]], 32), [x, -222, z]);
  const seat = side(lathe([[0, 0], [22, 0], [22, 12], [18, 16], [0, 16]], 32), [169, 520, 180]), arm = tube([[178, 520, 180], [226, 512, 196], [284, 470, 262], [330, 396, 356], [356, 300, 400], [364, 214, 384], [366, 160, 346]], [8, 8, 8, 8, 8, 8, 8], 14);
  const lamp = shifted(lathe([[0, -34], [58, -34], [58, -28], [44, 6], [22, 30], [0, 34]], 40), [366, 146, 322]);
  return [{ material: C, mesh: join(cabinet, door, cupboard, lid, ...column, cap, sill, lintel) }, { material: B, mesh: foot }, { material: D, mesh: join(pull, latch) }, { material: S, mesh: join(...ways, boss) },
    { material: K, mesh: join(box_, seat, arm, lamp) }, { material: N, mesh: button(376, -412) }, { material: R_, mesh: join(button(424, -412), button(400, -496, 22)) }];
}
function saddle() {
  const body = box([-300, -336, -194], [300, 205, -128], 9), lip = box([-316, -378, -194.5], [316, -328, -150], 8), apron = front(slab(rounded([[-300, -186, 10], [-190, -270, 14], [70, -270, 14], [160, -186, 10]], 12), [], 0, 34, 3), [0, -336, 0]);
  const post = (x, z, d) => front(lathe([[0, 0], [17, 0], [17, d - 2], [15, d], [0, d]], 28), [x, -368, z]);
  return [{ material: B, mesh: join(body, lip, apron) }, { material: S, mesh: join(post(-238, -176, 34), post(40, -224, 34), ...[-140, 140].map((y) => box([-292, y - 12, -130], [292, y + 12, -118], 1.5))) }];
}
function table() {
  const [L, H] = GRINDER.chuck, bed = box([-420, -96, -117], [420, 96, -67.2], 3), rest = box([-222, -70, -68], [222, 70, -60], 1), dogs = [-120, 120].map((x) => front(slab(rectangle(x - 13, -104, x + 13, -80, 3), [], 0, 16, 1.5), [0, -95, 0])), slot = front(slab(rectangle(-400, -96, 400, -88), [], 0, 2, 0), [0, -95.5, 0]);
  const end = rounded([[419, -118, 0], [675, -118, 5], [675, -98, 12], [560, -67.4, 30], [419, -67.4, 0]], 12), ends = [end, mirrored(end)].map((ring) => front(slab(ring, [], -92, 92, 4)));
  // the magnetic table: a ground block, its top cut by thin brass lines, two low stops behind and on the left
  const block = box([-L / 2, -H / 2, -61], [L / 2, H / 2, -9], 1.5), strips = [], lines = [], pitch = 12, n = Math.floor((L - 26) / pitch), x0 = -n * pitch / 2;
  const top = (u0, u1) => box([u0, -H / 2 + 1, -9.5], [u1, H / 2 - 1, -0.03], 0.25, 1);
  strips.push(top(-L / 2 + 1, x0 - 1)); for (let k = 0; k <= n; k++) { const x = x0 + k * pitch; lines.push(box([x - 1, -H / 2 + 1.2, -9.5], [x + 1, H / 2 - 1.2, -0.11], 0.1, 1)); strips.push(top(x + 1, k < n ? x + pitch - 1 : L / 2 - 1)); }
  const stops = [side(slab(rectangle(-H / 2 + 8, -40, H / 2 - 8, 2.6, 3), [], -8, 0, 0.8), [-L / 2, 0, 0]), ...[-40, 40].map((y) => side(screw(6, 4), [-L / 2 - 8 - 4, y, -26]))];
  const lever = join(front(lathe([[0, 0], [16, 0], [16, 8], [14, 10], [0, 10]], 28), [170, -H / 2, -36]), front(tube([[0, 0, 12], [0, 0, 18], [6, 6, 24], [30, 30, 28], [46, 46, 28]], [6, 6, 6, 6, 7], 12), [170, -H / 2, -36]));
  return [{ material: S, mesh: join(bed, rest, ...dogs) }, { material: C, mesh: join(...ends) }, { material: G, mesh: join(block, ...strips, ...stops) }, { material: P, mesh: join(...lines) }, { material: K, mesh: join(slot, lever) }];
}
// The splash tray round the table, a node of its own for the same reason as the wheel's guard.
function tray() {
  // the splash tray, after the photographs: its left end a tall panel, stepped down to a low front; its back half high, and low where the head
  // stands over it on every stroke; its right end half high
  const front_ = [[-566, -62, 0], [566, -62, 0], [566, 100, 6], [554, 100, 6], [520, 24, 30], [-392, 24, 30], [-440, 118, 30], [-480, 128, 12], [-566, 128, 4]], back = [[-566, -62, 0], [566, -62, 0], [566, 100, 6], [330, 100, 12], [292, 26, 24], [-292, 26, 24], [-330, 100, 12], [-440, 100, 40], [-470, 262, 12], [-566, 262, 4]];
  const sheets = [slab(rectangle(-566, -186, 566, 172, 3), [rectangle(-224, -72, 224, 72)], -67, -61.2), front(slab(rounded(front_, 10), [], 0, 5, 1), [0, -181, 0]), front(slab(rounded(back, 10), [], 0, 5, 1), [0, 172, 0]),
    side(slab(rounded([[-185, -62, 0], [171, -62, 0], [171, 262, 6], [-92, 262, 6], [-104, 250, 8], [-104, 140, 10], [-116, 128, 8], [-185, 128, 4]], 10), [], 0, 5, 1), [-566, 0, 0]), side(slab(rounded([[-185, -62, 0], [171, -62, 0], [171, 100, 6], [-185, 100, 6]], 10), [], 0, 5, 1), [561, 0, 0])];
  return [{ material: B, mesh: join(...sheets) }];
}
// The head, drawn with the wheel's axle at z = the wheel's own radius over the origin (the wheel just touching the table), and the
// boxy guard round the wheel, which is a node of its own so that a tour can take it away where it hides the work.
function head() {
  const z = GRINDER.wheel, nose = front(lathe([[24, -118], [58, -118], [58, -44.3], [54, -40.3], [24, -40.3]], 60), [0, 0, z]), house = box([-104, 116, 30], [104, 292, 300], 14), collar = box([-60, 290, 46], [60, 420, 284], 4);
  const motor = front(lathe([[0, -700], [70, -700], [78, -690], [78, -610], [92, -604], ...Array.from({ length: 13 }, (unused, k) => [[92, -600 + k * 13], [92, -594 + k * 13], [84, -593 + k * 13], [84, -588 + k * 13]]).flat(), [92, -430], [60, -424], [60, -418], [0, -418]], 48, { crease: 12 }), [0, 0, z + 60]);
  const axle = front(lathe([[0, -60], [15.6, -60], [15.6, -13], [38, -13], [38, -8.2], [0, -8.2]], 48), [0, 0, z]);
  return [{ material: B, mesh: join(house, nose) }, { material: D, mesh: join(collar, motor) }, { material: S, mesh: axle }];
}
function guard() {
  const shape = (d, r) => rounded([[-132 + d, 44, 0], [-132 + d, 236 - d, r], [132 - d, 236 - d, r], [132 - d, 44, 0]].flatMap(([u, v, r_]) => (r_ ? [[u, v - 36, r_], [u + (u < 0 ? 36 : -36), v, r_]].sort((a, b) => (u < 0 ? a[0] - b[0] : a[0] - b[0])) : [[u, v, 0]])), 12);
  const outer = shape(0, 16), room = shape(6, 13).map(([u, v]) => [u, v < 44.5 ? 30 : v]), hole = circle([0, GRINDER.wheel], 34, 48), lid = inset(outer, 12);
  const body = front(stack({ rings: [outer, room, hole], soften: 1, layers: [{ from: -40, to: -36, has: (u, v) => inside(outer, u, v) && !inside(hole, u, v) }, { from: -36, to: 30, has: (u, v) => inside(outer, u, v) && !inside(room, u, v) }, { from: 30, to: 35, has: (u, v) => inside(outer, u, v) }] }));
  const spout = shifted(lathe([[24, 0], [30, 0], [30, 66], [28, 68], [24, 68]], 40), [-86, 0, 232]);
  return [{ material: B, mesh: join(body, front(slab(lid, [], 35, 39, 1.2)), spout) }, { material: S, mesh: front(lathe([[0, 0], [11, 0], [11, 12], [9, 15], [0, 15]], 28), [-100, -39, 70]) }];
}
// The wheel about its own axle (y), its middle at the node's origin.
function wheel() {
  const R = GRINDER.wheel, w = GRINDER.width / 2, body = lathe([[15.8, -w], [R - 0.8, -w], [R, -w + 0.8], [R, w - 0.8], [R - 0.8, w], [15.8, w]], 160), flange = lathe([[0, w], [38, w], [38, w + 5], [34, w + 9], [12, w + 9], [0, w + 9]], 60), nut = lathe([[0, w + 9], [hexagon(30), w + 9], [hexagon(30), w + 19], [9, w + 21], [0, w + 21]], 36), label = lathe([[38, w], [52, w], [52, w + 0.25], [38, w + 0.25]], 72);
  return [{ material: W, mesh: front(body) }, { material: S, mesh: front(join(flange, nut)) }, { material: D, mesh: front(label) }];
}
// The folded cover over the column's slot, 100 mm of it, from 0 up: scaled to the length it has to fill, so that its folds close up and draw out
// as a real one's do. Two of them, under and over the head, each with the folds its own length needs (about 13 mm each); in a cloth that does not shine.
const cover = (folds) => () => [{ material: F, mesh: side(solid(prism([[3, 0], [3, 100], ...Array.from({ length: folds }, (unused, k) => [[-2, 100 - 100 * k / folds], [-10, 100 - 100 * (k + 0.5) / folds]]).flat(), [-2, 0]], [], -89, 89, { soften: 0 })), [0, 0, 0]) }];
const wheelOf = (R, turn) => { const { black, steel } = handwheel(R); return [{ material: K, mesh: turn(black) }, { material: S, mesh: turn(steel) }]; };

// at: where the node's own origin stands on the machine as drawn.
export const NODES = Object.freeze([
  { name: 'grinder-base', at: [0, 0, 0], make: base }, { name: 'grinder-saddle', at: [0, 0, 0], make: saddle }, { name: 'grinder-table', at: [0, 0, 0], make: table }, { name: 'grinder-tray', at: [0, 0, 0], make: tray }, { name: 'grinder-head', at: [0, 0, 0], make: head }, { name: 'grinder-guard', at: [0, 0, 0], make: guard },
  { name: 'grinder-wheel', at: [0, 0, GRINDER.wheel], make: wheel }, { name: 'grinder-pleats-under', at: [0, 314, 0], make: cover(9) }, { name: 'grinder-pleats-over', at: [0, 314, 0], make: cover(20) },
  { name: 'grinder-handwheel-table', at: [-238, -436.3, -176], make: () => wheelOf(140, front) }, { name: 'grinder-handwheel-cross', at: [40, -436.3, -224], make: () => wheelOf(105, front) }, { name: 'grinder-handwheel-down', at: [232, 372, 552], make: () => wheelOf(105, side) },
]);
export const grinderNodes = () => NODES.map(({ name, make }) => ({ name, children: make() }));
