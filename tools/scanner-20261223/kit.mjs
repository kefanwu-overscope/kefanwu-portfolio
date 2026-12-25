// The scanner's bought-in parts, each about its own Z axis in millimetres. Overall sizes are the CAD models' (README.md lists them);
// what the CAD leaves out (threads, slits, seals, recesses, blades) is drawn after photographs. No makers' names or marks.
import { TAU, block, circle, cross, cylinder, extrude, helical, join, lathe, map, move, place, ring, roundedRect } from './mesh.mjs';

// A mesh with a tone at each corner (1: its slot's own colour), from where the corner is.
export const toned = (mesh, tone) => ({ ...mesh, color: Array.from({ length: mesh.position.length / 3 }, (unused, i) => { const v = tone(mesh.position.slice(3 * i, 3 * i + 3)); return [v, v, v]; }).flat() });

// ---- shafts and what sits on them ----
// A plain rod with its small chamfers.
export const rod = (radius, long, segments = 40) => cylinder(radius, 0, long, segments, 0.5);
// The same rod standing upright: a round bar throws the same plain grey back all round there, where a photograph shows long bright and dark
// streaks, so its tone changes round it (it does not turn).
export const streakedRod = (radius, long) => toned(cylinder(radius, 0, long, 72, 0.5), ([x, y, z]) => { if (z <= 0.01 || z >= long - 0.01) return 1.25; const a = Math.atan2(y, x), t = Math.sin(3 * a + 0.5) + 0.8 * Math.sin(7 * a + 1.9) + 0.45 * Math.sin(13 * a + 4); return 0.9 + 0.55 * Math.tanh(1.1 * t); });
// A lead screw of 8 mm: four starts, 2 mm from one ridge to the next, right-handed (pitch and lead are schematic), its top end turned
// plain and chamfered.
export function leadScrew(long, { radius = 3.98, root = 3.1, pitch = 2, lead = 8, segments = 20 } = {}) {
  const deep = radius - root, top = long - 2.6, plain = 3.45, profile = [[radius, -0.35], [radius, 0.35], [root, 0.8], [root, 1.2]];
  const at = (z, a) => { let u = (((z - lead * a / TAU + 0.35) % pitch) + pitch) % pitch - 0.35; return u <= 0.35 ? radius : u < 0.8 ? radius - (u - 0.35) / 0.45 * deep : u <= 1.2 ? root : root + (u - 1.2) / 0.45 * deep; };
  return helical((a) => {
    const list = [[0, 0], [at(0, a), 0]];
    for (let n = -6; n <= Math.ceil(long / pitch) + 2; n++) for (const [r, u] of profile) { const z = n * pitch + u + lead * a / TAU; list.push(z <= 0 ? [at(0, a), 0] : z >= top ? [at(top, a), top] : [r, z]); }
    return [...list, [at(top, a), top], [plain, top], [plain, long - 0.6], [plain - 0.6, long], [0, long]];
  }, segments, 16);
}
// A slit shaft coupling, 19 mm across and 25 mm long: a clamp at each end and one helical saw cut between them.
export function coupling({ radius = 9.5, long = 25, low = 2.65, high = 4.1 } = {}) {
  const from = 8.4, to = 17.6, pitch = 1.9, cut = 0.65, deep = 3.4, segments = 40;
  const middle = helical((a) => {
    const list = [[0, from], [radius, from]];
    for (let n = -2; n < 8; n++) { const mid = from + 0.9 + pitch * (n + a / TAU), on = mid > from + 0.5 && mid < to - 0.5, clamp = (z) => Math.min(to, Math.max(from, z)); for (const [r, d] of [[radius, -cut / 2], [radius - deep, -cut / 2], [radius - deep, cut / 2], [radius, cut / 2]]) list.push([on ? r : radius, clamp(mid + d)]); }
    return [...list, [radius, to], [0, to]];
  }, segments, 4);
  const end = (z0, z1, bore, out) => (out < 0 ? lathe([[bore, z0], [radius - 0.5, z0], [radius, z0 + 0.5], [radius, z1], [0, z1], [0, z1 - 1], [bore, z1 - 1]], segments) : lathe([[0, z0], [radius, z0], [radius, z1 - 0.5], [radius - 0.5, z1], [bore, z1], [bore, z0 + 1], [0, z0 + 1]], segments));
  return join(end(0, from, low, -1), middle, end(to, long, high, 1));
}
// The dark in the coupling's slits: a plain dark drum a little way in behind its skin (bare metal in a slit would still throw the light back).
export const slitShade = ({ radius = 9.5 } = {}) => cylinder(radius - 0.9, 8.7, 17.3, 40);
// The mouth of a grub screw's hole in a round hub of radius R: a dark disc that follows the hub's own curve. `at` is the hub's axis at the hole's height, `along` the hub's axis, `out` the way the hole faces.
export function grubHole(R, r, at, along, out) {
  const disc = lathe([[0, -0.25], [r, -0.25], ...[1, 0.75, 0.5, 0.25, 0].map((k) => [r * k, 0.08])], 20), curved = map(disc, ([x, y, z]) => [x, y, z + Math.sqrt(R * R - x * x)]);
  return place(curved, at, [cross(along, out), along, out]);
}
export const couplingScrews = () => join([4, 21].flatMap((z) => [0.35, 0.35 + Math.PI / 2].map((a) => grubHole(9.5, 2, [0, 0, z], [0, 0, 1], [Math.cos(a), Math.sin(a), 0]))));
// A shaft flange: a 32 mm disc of 3 mm and a hub of 16 mm, 13 mm high in all, for an 8 mm rod.
// Its turned faces are not quite flat, and lighter and darker sectors lie across them and up the hub, as on bright turned nickel.
const FACE = Array.from({ length: 15 }, (unused, i) => { const r = 15.4 - 0.5 * i; return [r, 3 - 0.045 * (1 - Math.cos(TAU * (15.4 - r) / 2.4))]; });
export const flange = () => toned(lathe([[4.05, 0], [15.6, 0], [16, 0.4], [16, 2.6], [15.7, 2.98], ...FACE, [8.25, 3], [8, 3.25], [8, 12.5], [7.5, 13], [6.8, 12.97], [6.1, 13], [5.3, 12.97], [4.5, 13], [4.05, 12.6]], 72),
  ([x, y, z]) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return r > 8.1 ? 1 + 0.2 * Math.sin(2 * a + 0.9) + 0.1 * Math.sin(5 * a + 0.12 * r) : 1 + 0.42 * Math.tanh(1.3 * (Math.sin(3 * a + 1) + 0.7 * Math.sin(8 * a + 2.2))); });
export const FLANGE_HOLES = Object.freeze([0, 1, 2, 3].map((k) => [11.9 * Math.cos(k * Math.PI / 2), 11.9 * Math.sin(k * Math.PI / 2)]));
// A linear bearing of 15 mm by 24 mm: the steel shell with its two grooves, and its two black seals.
export const bearing = () => lathe([[5.9, 0.4], [7.1, 0], [7.46, 0.4], [7.46, 3.3], [7.15, 3.5], [7.15, 4.4], [7.46, 4.6], [7.46, 19.4], [7.15, 19.6], [7.15, 20.5], [7.46, 20.7], [7.46, 23.6], [7.1, 24], [5.9, 23.6]], 40);
export const bearingSeals = () => join(ring(4.12, 5.87, 0.55, 2.2, 40), ring(4.12, 5.87, 21.8, 23.45, 40));
// The brass nut: a 22 mm flange with four holes (its screws fill them), the long collar above it, a short one below.
export const brassNut = () => lathe([[4.15, -1.5], [5.1, -1.5], [5.1, 0], [10.7, 0], [11, 0.3], [11, 3.2], [10.7, 3.5], [5.35, 3.5], [5.1, 3.75], [5.1, 13], [4.7, 13.5], [4.15, 13.5]], 44);

// ---- the belt drive ----
// The motor's pulley: a hub towards the motor, a toothed track cut to the belt's teeth, and a rim either side. `phase` is the angle of one
// of the belt's teeth on it, so the two mesh.
export function motorPulley(phase = 0, teeth = 26) {
  const track = Array.from({ length: teeth }, (unused, k) => [[-0.74, 7.95], [-0.6, 7.12], [0.6, 7.12], [0.74, 7.95]].map(([d, r]) => { const a = phase + TAU * k / teeth + d / 8.276; return [r * Math.cos(a), r * Math.sin(a)]; })).flat();
  return join(lathe([[2.55, 0], [7.4, 0], [7.9, 0.5], [7.9, 4.3], [9.3, 4.3], [9.5, 4.5], [9.5, 5], [9.3, 5.2], [2.55, 5.2]], 44), extrude(track, [circle(0, 0, 2.55, 20)], 5.2, 14.4), lathe([[2.55, 14.4], [9.3, 14.4], [9.5, 14.6], [9.5, 15.8], [9.3, 16], [2.55, 16]], 44));
}
// The idler, 18 mm across its two rims (CAD). A close photograph shows it as a turned pulley: the belt lies deep between two thin rims (the
// drum under it is out of sight; its size follows from the belt's), a groove in the rims' faces, and in front a hub in two steps with rings
// left by the turning and a small raised centre. Its back rim stands out behind z = 0.
const TURNED = Array.from({ length: 13 }, (unused, i) => [5.45 - 0.28 * i, i % 2 ? 10.02 : 10.1]);
export const idler = () => lathe([[2.55, -1.1], [8.85, -1.1], [9.05, -0.9], [9.05, -0.1], [8.9, 0.02], [8.1, 0.1], [7.95, -0.08], [7.7, -0.08], [7.55, 0.12], [6.36, 0.14], [6.36, 6.4], [8.85, 6.44], [9.05, 6.6], [9.05, 7.25], [8.85, 7.5], [6.6, 7.72], [6.45, 7.5], [6.15, 7.5], [6, 7.75], [6, 9.8], [5.7, 10.1],
  ...TURNED, [1.95, 10.1], [1.8, 10.5], [1.35, 10.55], [1.1, 10.25], [0, 10.2], [0, 5], [2.55, 5]], 72);
// Its pin: 5 mm, from inside the end block to inside the idler. The CAD model has a 24 mm cap in front of it and a pin that stands out behind
// the block; the photographs show neither, so both are left out.
export const idlerPin = () => cylinder(2.35, 0, 38.3, 20, 0.3);
// What the pin runs through between the block and the idler: a printed boss in two six-sided steps, blue in the photograph (its size and
// its sides are read from that one photograph). From the block's face, 10.7 mm to the idler.
export const idlerBoss = () => lathe([[2.5, 0], [(a) => sixSided(5.9, a), 0], [(a) => sixSided(5.9, a), 3.2], [(a) => sixSided(5.6, a), 3.5], [(a) => sixSided(4.7, a), 3.5], [(a) => sixSided(4.7, a), 10.3], [(a) => sixSided(4.5, a), 10.5], [2.5, 10.5]], 48);
const sixSided = (r, a) => { const w = TAU / 6, b = ((a - 0.26) % w + w) % w - w / 2; return r * Math.cos(w / 2) / Math.cos(b); };

// ---- motors ----
const chamfered = (half, cut) => [[half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut], [-half + cut, -half], [half - cut, -half]];
// A stepper motor of 42 mm: two black end caps, the stacked plates between them, a round boss and a 5 mm shaft with its flat.
export const motorCaps = (long, cap = 8, boss = 2) => join(cylinder(11, long, long + boss, 40, 0.4), extrude(chamfered(20.95, 4.4), [], 0, cap, 0.6), extrude(chamfered(20.95, 4.4), [], long - cap, long, 0.6));
export const motorCore = (long, cap = 8) => extrude(chamfered(20.7, 5.6), [], cap + 0.02, long - cap - 0.02);
export const motorShaft = (long, shaft, boss = 2) => lathe([[0, long + boss], [2.45, long + boss], [2.45, long + shaft - 0.4], [2.1, long + shaft], [0, long + shaft]], 20);

// A hobby servo (W across, L along, Z towards its output shaft; the origin is the middle of its horn): three case parts with their
// seams, the two ears, the raised gear cover and the output collar.
const caseBlock = (z0, z1, d, bevel) => extrude(roundedRect(-10 + d, -30 + d, 10 - d, 10.2 - d, 1.4, 3), [], z0, z1, bevel);
export const servo = () => join(caseBlock(-43, -36.6, 0, 0.5), caseBlock(-36.6, -36.2, 0.45, 0), caseBlock(-36.2, -11.6, 0, 0.2), caseBlock(-11.6, -11.2, 0.45, 0), caseBlock(-11.2, -6.4, 0, 0.5),
  // ears, each with two slots
  ...[[10.2, 17.6], [-37.4, -30]].map(([l0, l1]) => extrude(roundedRect(-9.5, l0, 9.5, l1, 0.8, 2), [[-5, 0], [5, 0]].map(([w]) => circle(w, l0 > 0 ? 14.6 : -34.4, 2.1, 16)), -15.9, -13.2, 0.3)),
  extrude([...arc(0, 0, 9, -0.35, Math.PI + 0.35), ...arc(0, -18, 5.4, Math.PI, TAU)], [], -6.4, -4.05, 0.3), cylinder(5.3, -4.05, -3.2, 24));
export const servoPlug = () => join(block([-3.6, 10.1, -40.6], [3.6, 13.4, -36.8], 0.8, 0.3));
export const servoScrews = () => join([[-7.6, -27.6], [7.6, -27.6], [-7.6, 7.8], [7.6, 7.8]].map(([w, l]) => place(lathe([[0, 0.5], [1, 0.5], [1, 0.9], [1.6, 0.9], [1.6, -0.02], [0, -0.02]], 14), [w, l, -43], [[1, 0, 0], [0, -1, 0], [0, 0, -1]])));
export const horn = () => join(lathe([[0, -3.1], [4.6, -3.1], [4.6, -0.2], [0, -0.2]], 32), extrude(circle(0, 0, 10.4, 40), Array.from({ length: 8 }, (unused, k) => circle(7.6 * Math.cos(TAU * (k + 0.5) / 8), 7.6 * Math.sin(TAU * (k + 0.5) / 8), 1, 8)), -0.2, 2.3, 0.3));
function arc(cx, cy, r, from, to, n = 14) { return Array.from({ length: n + 1 }, (unused, k) => { const a = from + (to - from) * k / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }); }

// ---- the 92 mm fan, a slim one (its front face at z = 14; the depth is read from photographs, about 11 to 15 mm) ----
const FAN = 46.25, FAN_HOLE = 41.25;
export const FAN_HOLES = Object.freeze([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [x * FAN_HOLE, y * FAN_HOLE]));
export const FAN_DEEP = 14, PAD = 0.45;
// Two thin square plates with a duct between them; their corners stand open, so the screws show between the plates.
export function fanFrame() {
  const T = FAN_DEEP, plate = (z0, z1) => extrude(roundedRect(-FAN, -FAN, FAN, FAN, 3, 5), [circle(0, 0, 44.4, 72), ...FAN_HOLES.map(([x, y]) => circle(x, y, 2.25, 14))], z0, z1, 0.3);
  // four struts across the back carry the motor's cup
  const struts = [0.5, 2.0, 3.6, 5.2].map((a) => { const c = Math.cos(a), s = Math.sin(a), t = [-s, c]; const p = (r, side, lean) => [r * c + (side + lean) * t[0], r * s + (side + lean) * t[1]]; return extrude([p(14.6, -1.6, 0), p(44.9, -1.3, 7), p(44.9, 1.3, 7), p(14.6, 1.6, 0)], [], 0.4, 2.6, 0.3); });
  return join(plate(0, 2.6), plate(T - 2.6, T), ring(44.4, 45.9, 2.6, T - 2.6, 72), cylinder(15, 0.3, 3, 40, 0.4), ...struts);
}
// The dark rubber pads in the corners: thin curved triangles on both faces, clear of the screw's head.
export function fanPads() {
  const corner = (sx, sy) => { const from = Math.acos(45.1 / 52); return [...arc(0, 0, 52, from, Math.PI / 2 - from, 10), [45.1, 45.1]].map(([x, y]) => [sx * x, sy * y]); };
  return join([[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy]) => [[-PAD, -0.03], [FAN_DEEP + 0.03, FAN_DEEP + PAD]].map(([z0, z1]) => extrude(corner(sx, sy), [circle(sx * FAN_HOLE, sy * FAN_HOLE, 3.8, 20)], z0, z1, 0))));
}
export const fanRing = () => ring(12.5, 13.1, FAN_DEEP - 1.02, FAN_DEEP - 0.9, 48); // the pale line round the hub
// The rotor: a plain hub and nine swept, twisted blades.
export function fanRotor(count = 9) {
  const hub = lathe([[0, 3.3], [14.6, 3.3], [15, 3.6], [15, 12.2], [14.2, 13], [13.1, 13], [13.1, 12.9], [12.5, 12.9], [12.5, 13], [0, 13]], 48);
  const along = 9, wide = 6, thick = 0.6, blade = (turn) => {
    const at = (i, j, side) => { const u = i / along, v = j / wide, r = 14.5 + (43.1 - 14.5) * u, lean = 0.68 - 0.32 * u, chord = (0.66 - 0.2 * u), a = turn + 0.42 * u * u + chord * (v - 0.5), z = 7.7 + (v - 0.5) * chord * r * lean + 1.1 * Math.sin(Math.PI * v); return [r * Math.cos(a), r * Math.sin(a), z + side * thick * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, v))))]; };
    const out = { position: [], index: [] }, id = (i, j, s) => (s ? (along + 1) * (wide + 1) : 0) + i * (wide + 1) + j;
    for (const s of [-1, 1]) for (let i = 0; i <= along; i++) for (let j = 0; j <= wide; j++) out.position.push(...at(i, j, s));
    const quad = (a, b, c, d) => out.index.push(a, b, c, a, c, d);
    for (let i = 0; i < along; i++) for (let j = 0; j < wide; j++) { quad(id(i, j, 1), id(i + 1, j, 1), id(i + 1, j + 1, 1), id(i, j + 1, 1)); quad(id(i, j, 0), id(i, j + 1, 0), id(i + 1, j + 1, 0), id(i + 1, j, 0)); }
    for (let i = 0; i < along; i++) { quad(id(i, 0, 0), id(i + 1, 0, 0), id(i + 1, 0, 1), id(i, 0, 1)); quad(id(i, wide, 0), id(i, wide, 1), id(i + 1, wide, 1), id(i + 1, wide, 0)); }
    for (let j = 0; j < wide; j++) { quad(id(0, j, 0), id(0, j, 1), id(0, j + 1, 1), id(0, j + 1, 0)); quad(id(along, j, 0), id(along, j + 1, 0), id(along, j + 1, 1), id(along, j, 1)); }
    return out;
  };
  return join(hub, Array.from({ length: count }, (unused, k) => blade(TAU * k / count)));
}

// ---- the emergency stop (z = 0 is the top of its box) ----
export const stopCollar = () => lathe([[0, -8], [10.7, -8], [10.7, 0], [12.7, 0], [12.7, 11], [0, 11]], 48);
export function stopCap() {
  const teeth = 76, rim = (r, d) => (a) => r - d * (Math.cos(teeth * a) > 0 ? 0 : 1), n = teeth * 4;
  const neck = lathe([[12.95, 6.4], [13.9, 6.4], [14.3, 6.8], [14.6, 15.9], [8.4, 15.9], [8.4, 15.3], [12.95, 15.3]], 56);
  const head = lathe([[0, 23.2], [8.4, 23.2], [8.4, 15.9], [17.6, 15.9], [19.4, 16.6], [rim(20, 0.34), 17.3], [rim(20, 0.34), 20.1], [19.5, 21], [18.2, 22.2], [16, 23.1], [12.5, 23.9], [8, 24.4], [0, 24.6]], n);
  return join(neck, head);
}
export const stopStem = () => cylinder(8, 11, 18.4, 24); // (seen only while the cap is off)

// ---- a small lever switch (X along its body, the lever above it in +Y, Z across; the origin is the middle of the body) ----
export const switchBody = () => extrude(roundedRect(-6.4, -3.2, 6.4, 3.2, 0.5, 2), [circle(-3.25, -1.7, 0.9, 12), circle(3.25, -1.7, 0.9, 12)], -2.9, 2.9, 0.2);
export const switchFoot = () => join(block([-6.3, -4.5, -2.75], [6.3, -3.22, 2.75], 0.2, 0.1), ...[-5, 0, 5].map((x) => block([x - 0.35, -7.4, -1.5], [x + 0.35, -4.45, 1.5], 0, 0)));
export const switchScrews = () => join([-3.25, 3.25].map((x) => move(lathe([[0, 2.95], [0.99, 2.95], [1.9, 2.95], [1.9, 3.9], [1.5, 4.25], [0.35, 4.25], [0.35, 3.8], [0, 3.8]], 16), [x, -1.7, 0])));
// The lever: a bent strip hinged at the body's right end. `angle` is how far it still stands open (0: pressed on to the body).
export const LEVER = Object.freeze({ hinge: Object.freeze([5.6, 3.55]), long: 17.5, open: 0.36 });
export function switchLever(angle = LEVER.open) {
  const [hx, hy] = LEVER.hinge, half = 0.16, c = Math.cos(angle), s = Math.sin(angle), path = [[0.2, 0], [-13.6, 0], [-15.2, 1.1], [-17.5, 0.2]], side = (d) => path.map(([x, y]) => [x, y + d]);
  return extrude([...side(half), ...side(-half).reverse()].map(([x, y]) => [hx + x * c + y * s, hy - x * s + y * c]), [], -1.9, 1.9, 0);
}

// ---- the power supply (x along, y up, z towards the viewer; from its lower left back corner) ----
export const SUPPLY = Object.freeze({ long: 164, high: 97, deep: 30, sheet: 1, label: Object.freeze([112, 159]) });
const hexHole = (x, y, r) => Array.from({ length: 6 }, (unused, k) => [x + r * Math.cos(TAU * (k + 0.5) / 6), y + r * Math.sin(TAU * (k + 0.5) / 6)]);
function honeycomb(x0, y0, x1, y1, r = 3.1, pitch = 6.45, skip = () => false) { const out = [], rise = pitch * Math.sqrt(3) / 2, rows = Math.floor((y1 - y0 - 2 * r) / rise) + 1, columns = Math.floor((x1 - x0 - 2 * r) / pitch); for (let j = 0; j < rows; j++) for (let i = 0; i + (j % 2) / 2 <= columns; i++) { const x = x0 + r + (i + (j % 2) / 2) * pitch, y = y0 + r + j * rise; if (!skip(x, y)) out.push(hexHole(x, y, r)); } return out; }
// The case: a perforated front and top, a plain back and bottom, folded edges; its left end is open. Its right end is folded in from
// both sides with a groove between: the wider fold has seven slots (steel shows in them, not the room behind) and a screw, and a foot with an open slot turns out at the bottom.
export function supplyCase() {
  const { long: L, high: H, deep: D, sheet: t } = SUPPLY, X = [0, 0, 1], Y = [0, 1, 0], Z = [-1, 0, 0]; // (the end's own axes: z, up, into the case)
  const front = extrude([[16, t], [L - t, t], [L - t, H - t], [16, H - t]], honeycomb(34, 6, L - 5, H - 6), D - t, D, 0.25);
  const top = place(extrude([[0, 0], [L, 0], [L, D], [0, D]], honeycomb(26, 3, SUPPLY.label[0] - 3, D - 2.6), 0, t, 0.25), [0, H - t, D], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]);
  const slots = Array.from({ length: 7 }, (unused, k) => roundedRect(12.5, 50 + 5.6 * k, 25, 52.2 + 5.6 * k, 1, 2)), wide = place(extrude([[9.5, t], [D - t, t], [D - t, H - t], [9.5, H - t]], [...slots, circle(19, 33, 1.7, 14)], 0, t, 0.25), [L, 0, 0], [X, Y, Z]);
  const narrow = block([L - t, t, t], [L, H - t, 6.6], 0, 0.25), foot = extrude([[L - 0.3, 0], [L + 9, 0], [L + 9, D - 13], [L + 4.5, D - 13], [L + 4.5, D - 9], [L + 9, D - 9], [L + 9, D - 2], [L - 0.3, D - 2]], [], -t, 0, 0.2);
  return join(front, top, wide, narrow, block([0, 0, 0], [L, H - t, t]), block([0, 0, t], [L - 0.3, t, D]), block([L - 1.7, 47, 11.8], [L - 1.4, 89, D - 1.4]), place(foot, [0, 0, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]), place(lathe([[0, -0.2], [2.6, -0.2], [2.6, 0.9], [2.2, 1.3], [0, 1.4]], 20), [L, 33, 19], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]));
}
// Where the case is seen from inside it is dark: the inner sides of its front, top and ends, and the holes' walls towards them.
export const supplyDark = ([x, y, z]) => { const { long: L, high: H, deep: D, sheet: t } = SUPPLY, by = (v) => Math.abs(v) < 0.3; return x > 15.9 && x < L + 0.01 && y < H + 0.01 && z < D + 0.01 && ((by(z - (D - t)) && y < H - 0.5) || (by(y - (H - t)) && z < D - 0.5) || (by(x - (L - t)) && y < H - 0.5 && z < D - 0.5)) ? 0.05 : 1; };
export const supplyLabels = () => join(block([17.4, 5, SUPPLY.deep + 0.02], [31.4, 92, SUPPLY.deep + 0.2], 0.6, 0, 3), place(block([SUPPLY.label[0], 2.6, 0.02], [SUPPLY.label[1], SUPPLY.deep - 2.6, 0.2], 0.8, 0, 3), [0, SUPPLY.high, SUPPLY.deep], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]));
// (the case's own inner walls would be drawn as bright as its outside: dark sheets lie on them)
export const supplyShade = () => join(block([1.4, 1.4, 1.1], [SUPPLY.long - 1.4, SUPPLY.high - 1.4, 1.4]), block([1.4, 1.1, 1.5], [SUPPLY.long - 1.4, 1.4, SUPPLY.deep - 1.4]), block([SUPPLY.long - 1.5, 1.5, 6.9], [SUPPLY.long - 1.2, 46, SUPPLY.deep - 1.4]), block([SUPPLY.long - 1.5, 46, 6.9], [SUPPLY.long - 1.2, SUPPLY.high - 1.4, 11.6]));
// Inside, seen through the holes: a green board and plain shapes in the places the photographs show colour (schematic).
const ringOf = (R, r, n = 26, m = 9) => lathe(circle(R, 0, r, m), n);
export const supplyBoard = () => block([3, 3, 3.6], [SUPPLY.long - 3, SUPPLY.high - 4, 5.2]);
export const supplyCoil = () => join(place(ringOf(9.5, 4.6), [118, 30, 9.84]), place(ringOf(6.5, 3.2), [62, 62, 8.44]));
export const supplyCapacitors = () => join([[88, 28, 6.4], [101, 64, 5], [142, 62, 6.4], [142, 40, 5]].map(([x, y, r]) => move(cylinder(r, 5.23, 24, 24, 0.7), [x, y, 0])));
export const supplyBlocks = () => join(block([38, 14, 5.23], [74, 40, 22], 0.6, 0.4), block([80, 76, 5.23], [136, 80, 26], 0, 0.3), block([44, 78, 5.23], [70, 88, 18], 0, 0.3));
