// A front brake built round the Mk.8 rotor, as a model (2026-12-23; its disc V3 since 2026-12-27): the rotor, a hub with six seats to match it, pins, clips, pads
// and caliper, and the plate the rotor is cut from. This file is the one source for its shapes, places and finishes: build.mjs packs it. No file access: numbers in,
// meshes out. What is from the CAD, what is measured, what a photograph shows and what is schematic: README.md in this folder.
//
// Lengths are millimetres in the brake's own frame: u and v in the disc's plane, w along the axle, outboard (the wheel's side)
// positive, 0 the disc's middle. A mounting seat lies on +u, which is up. frame() takes them to the model's source units.
import { arc, circle, clean, cross, hexagon, inset, inside, join, lathe, mirrored, polar, prism, put, rectangle, rounded, roundOff, scale, shifted, solid, spindle, spun, stack, turned, unit } from './solids.mjs';
import { OUTSIDE, rings, SEATS, THICKNESS } from './outlines.mjs';

// The published rotor's own scale, middle and axis (its bounds: 190.5 mm across is 2.8 units): the disc keeps its place and size
// under the published camera.
export const UNITS_PER_MM = 0.0146981627, CENTRE = Object.freeze([0, 0, 1.425]);
export const frame = (mesh) => put(mesh, { origin: CENTRE, x: [0, 0, 1], y: [0, -1, 0], z: [1, 0, 0], by: UNITS_PER_MM });
export const toSource = ([u, v, w]) => [CENTRE[0] + w * UNITS_PER_MM, CENTRE[1] - v * UNITS_PER_MM, CENTRE[2] + u * UNITS_PER_MM];

// ---- finishes ----
// Colours are the page's (sRGB); every number here is by eye, beside photographs of a cast iron rotor cut the same way.
const grain = (low, high, scale_, mapping, bump, more = {}) => ({ procedural: { type: 'noise', coordinateSpace: 'object', scale: scale_, mappingScale: mapping, detail: 2, roughness: 0.55, lacunarity: 2.2, ramp: [{ position: 0.25, color: low }, { position: 0.75, color: high }], bumpStrength: bump, bumpDistance: 0.01, ...more } });
// (the iron is a neutral grey, cut edge and all: the photographs are taken in warm light, and a warm iron turns beige on the white page.
// tools/room-tests/brake-front-look.test.mjs keeps it so.)
// (the ground faces: a darker mid grey, and not a mirror, with a grinder's fine crossing lines (realism-20270118). Brighter or smoother, the
// softbox of a tour's stage turns half of a face as white as the page. Change this colour, and the share dullFace() takes of it in
// project-model-tour-brake-rotor-20261223.js and METAL in project-model-tour-brake-heat-20261223.js have to follow.)
const X = [1, 0, 0], HALF = 2.3749 * 0.0146981627;
const IRON = { srgb: '#a6a6a6', metalness: 0.9, roughness: 0.42, ...grain('#a1a1a1', '#ababab', 760, [1, 1, 1], 0.0008), finish: { bare: { axis: X, scale: 1.3, tone: 0.07, cut: 1 }, ground: { axis: X, unit: 0.0146981627, turn: 12, cross: 68, lines: 1.35, tilt: 1.3 } } };
const CUT = { bare: { axis: X, scale: 1.3, tone: 0.03, cut: 1 }, streaks: { axis: X, unit: 0.0146981627, faces: [-HALF, HALF], tone: 1.7, lean: 1.4 } };
export const SLOTS = Object.freeze([
  { name: 'Ground cast iron, outboard face', ...IRON },
  { name: 'Ground cast iron, inboard face', ...IRON },
  // (what the waterjet cut: sandy and quite matte, as light as the face or lighter, so it is the gloss that tells the two apart. Darker, it
  // draws a line round every hole; much lighter, the rim goes into the white page.)
  { name: 'Waterjet-cut edge', srgb: '#727272', metalness: 0.1, roughness: 0.92, ...grain('#686868', '#7c7c7c', 470, [1, 1, 1], 0.05), finish: CUT },
  { name: 'Cut hole wall', srgb: '#6b6b6b', metalness: 0.1, roughness: 0.92, ...grain('#616161', '#757575', 470, [1, 1, 1], 0.05), finish: CUT },
  { name: 'Hub, black anodised aluminium', srgb: '#424345', metalness: 0.5, roughness: 0.42 },
  { name: 'Hub, machined aluminium', srgb: '#c9cbcd', metalness: 0.92, roughness: 0.34 },
  // (dark steel, a step lighter than the hub and glossier, so that a pin is seen as a piece of its own at the size of a phone too)
  { name: 'Brake pin steel', srgb: '#74767a', metalness: 0.9, roughness: 0.28 },
  { name: 'Spring steel clip', srgb: '#2b2c2f', metalness: 0.6, roughness: 0.38 },
  // (black, as the GP200 on the car is: the owner, 2026-12-24. Satin, hardly metallic: the light then runs along its softened edges and round its pockets, and
  // it stays neutral; darker or glossier they go under on the white page. Darker than the hub, and the pads' plates are a step lighter.)
  { name: 'Caliper, black anodised aluminium', srgb: '#2c2d2f', metalness: 0.2, roughness: 0.36, ...grain('#2a2b2d', '#2e2f31', 420, [1, 1, 1], 0.004) },
  { name: 'Caliper screws, black oxide', srgb: '#222326', metalness: 0.55, roughness: 0.36 },
  { name: 'Stainless steel', srgb: '#d3d4d5', metalness: 0.95, roughness: 0.2 },
  { name: 'Pad backing plate', srgb: '#4c4c4d', metalness: 0.55, roughness: 0.5 },
  { name: 'Pad lining', srgb: '#454442', metalness: 0.05, roughness: 0.92, ...grain('#3c3b3a', '#53514f', 230, [1, 1, 1], 0.1) },
]);

// ---- the disc ----
export const SOFTEN = 0; // (sharp: a narrow softened edge draws a dark line round every hole, and the line crawls when the disc turns)
// The faces are flat. Their shading alone is CROWN degrees from flat at the rim (0 at the axle), as if seen from a camera with a
// place: seen from far away along parallel lines a true flat takes one tone all over and reads as a drawing.
export const CROWN = 10;
export function crowned(disc, degrees = CROWN, at = OUTSIDE) {
  const lean = Math.tan(degrees * Math.PI / 180) / at;
  for (const { position, normal } of [disc.top, disc.bottom]) for (let i = 0; i < normal.length; i += 3) [normal[i], normal[i + 1], normal[i + 2]] = unit([position[i] * lean, position[i + 1] * lean, normal[i + 2]]);
  return disc;
}
export function rotor(id = 'v3', options) {
  const { outer, bore, openings } = rings(id, options), t = THICKNESS / 2;
  return crowned(prism(outer, [bore, ...openings], -t, t, { soften: SOFTEN, own: (k) => k > 0 }));
}

// ---- hub, pins, clips ----
// The hub, simplified: a six-armed plate whose half rounds face the disc's, on a plain barrel. Its arms end 0.25 mm short of the
// disc's teeth (in the CAD they end on the same radius), so that the two never share a surface.
export const HUB = Object.freeze({ half: 2.4765, arm: SEATS.radius - 0.25, valley: 25.2, root: 7 });
function hubRing() {
  const { radius, open, count } = SEATS, { arm, valley, root } = HUB, corners = [], at = ([u, v], k) => turned([[u, v]], 360 * k / count)[0];
  const x = (arm * arm + radius * radius - open * open) / (2 * radius), y = Math.sqrt(arm * arm - x * x), seat = arc([radius, 0], [x, -y], [x, y], -1, 5); // (the half round, by way of the axle's side)
  for (let k = 0; k < count; k++) {
    for (const p of seat) corners.push([...at(p, k), 0]);
    corners.push([...at([arm - 0.4, 7.6], k), 1.6], [...at(polar(valley, 30), k), root], [...at([arm - 0.4, -7.6], k + 1), 1.6]);
  }
  return rounded(corners, 8);
}
function hub() {
  const t = HUB.half, plate = solid(crowned(prism(hubRing(), [circle([0, 0], 15.5, 60)], -t, t, { soften: 0.6 }), 9, SEATS.radius)); // (shaded like the disc's faces)
  // [r, w]: a barrel with a shoulder either side of the plate, open right through
  const barrel = lathe([[15, -27.4], [19.4, -27.4], [20, -26.8], [20, -12], [23.4, -12], [24, -11.4], [24, -5.4], [24.7, -3.7], [26.4, -3], [27, -2.4], [27, 2.4], [26.4, 3], [24.7, 3.7], [24, 5.4], [24, 23.4], [23.4, 24], [20.2, 24], [19.6, 23.4], [19.6, 9], [18, 7.4], [15, 7.4]], 120);
  const ends = join(lathe([[14.4, -36], [18.4, -36], [19.2, -35.2], [19.2, -27], [14.4, -27]], 120), lathe([[20.4, 23.6], [23, 23.6], [23, 28.8], [22.4, 29.4], [21, 29.4], [20.4, 28.8]], 120));
  return { body: join(plate, barrel), ends };
}
// A pin: hollow, with a head outboard, held inboard by a snap ring in its groove. w 0 is the disc's middle.
export const PIN = Object.freeze({ body: 5.372, bore: 3.5685, head: 6.985, headFrom: 2.54, headTo: 3.81, groove: 4.85, grooveFrom: -2.54, grooveTo: -3.28, end: -5.118 });
const pin = (p = PIN) => lathe([[p.bore, p.end + 0.55], [p.bore, p.headTo - 0.55], [p.bore + 0.55, p.headTo], ...roundOff(p.head, p.headTo, 0.5, 1, 4), [p.head, p.headFrom + 0.1], [p.head - 0.1, p.headFrom], [p.body, p.headFrom],
  [p.body, p.grooveFrom], [p.groove, p.grooveFrom], [p.groove, p.grooveTo], [p.body, p.grooveTo], [p.body, p.end + 0.8], [4.58, p.end], [p.bore + 0.55, p.end]], 72);
// Its snap ring, open towards +u, a hole in each of the two ears.
export const CLIP = Object.freeze({ inner: 4.9, outer: 5.85, from: -2.595, to: -3.23, gap: 0.42, ear: 6.86 });
function clip() {
  const { inner, outer, gap, ear, from, to } = CLIP, a = Math.asin(2.35 / outer), b = Math.asin(gap / inner), at = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  const lobe = [[ear, gap], [ear, 1.55], [ear - 0.2, 2.0], [ear - 0.62, 2.2]], ring = [...lobe, ...arc([0, 0], at(outer, a), at(outer, -a), 1, 8), ...lobe.map(([u, v]) => [u, -v]).reverse(), ...arc([0, 0], at(inner, -b), at(inner, b), -1, 8)];
  return solid(prism(ring, [circle([5.95, 1.25], 0.45, 14), circle([5.95, -1.25], 0.45, 14)], to, from, { soften: 0.06, crease: 40 }));
}

// ---- caliper, pads, pistons ----
// Their own frame: x along the rim, y out from the axle, w along it as everywhere; 0, 0 is the pistons' middle, 79.375 mm from the
// axle. The body is redrawn plain: two halves bolted together over the disc's rim, open in the middle.
// angle: how far above level the caliper stands, seen along the axle: the Mk.8 upright's two caliper holes say 5.3 degrees below.
export const CALIPER = Object.freeze({ radius: 79.375, angle: -5.3, slot: 12.14, piston: 15.8, pistonFace: 9.65, bolts: [41.375, 17.9], padPins: [13, 20.3], lugs: [30.226, -12.065], lugHole: 4.064 });
export const PAD = Object.freeze({ face: 3.25, bond: 6.45, back: 9.6 }); // from the disc's middle: 0.875 mm of air on either side
const pair = ([x, y], r, steps) => [circle([x, y], r, steps), circle([-x, y], r, steps)], left = (corners) => corners.map(([x, y, r]) => [-x, y, r]).reverse();
function caliperBody() {
  const side = [[9.6, 30.7, 4.5], [40.6, 26.6, 6], [47.9, 22.8, 5], [47.4, 13.2, 6], [36.4, 5.2, 9], [36.4, -6.3, 4], [22.5, -6.3, 0]], pocket = rounded([[12.2, 27.2, 2.4], [32.8, 24.2, 3], [34.2, 12.6, 3.2], [25.2, 9.4, 3], [18.4, 19.4, 3]], 12);
  // Behind the screws' heads the body has an outline of its own: round each head on the inner side, then straight out over the top and
  // down the side it already has. The rest of that corner is cut down to the seat, so nothing stands beyond a screw. (The CAD leaves a
  // horn under 1 mm wide below each of them.)
  const [bx, by] = CALIPER.bolts, about = (degrees, r = 6) => [bx + r * Math.cos(degrees * Math.PI / 180), by + r * Math.sin(degrees * Math.PI / 180)], low = [36.4, by - Math.sqrt(36 - (bx - 36.4) ** 2)], high = [37.2, by + Math.sqrt(36 - (bx - 37.2) ** 2)], top = side[0][1] + (high[0] - side[0][0]) * (side[1][1] - side[0][1]) / (side[1][0] - side[0][0]);
  const behind = [side[0], [high[0], top, 2.2], [...high, 1.4], ...[145, 155, 165, 175, 185, 195, 205].map((a) => about(a)), [...low, 2.4], ...side.slice(-2)];
  // Between the seats the posts make room for the disc's rim, 4.35 mm clear of it; that hollow's outer end is rounded off too.
  // The posts' flat sides are the ends of the pads' window. Its mouth is rolled over by 3 mm, as in the CAD; at the axle's end the corner
  // is rounded by 5 (sharp in the CAD: from the front its tip showed as a small white triangle beside the barrel).
  const mouth = [24.1, side[0][1] + (24.1 - side[0][0]) * (side[1][1] - side[0][1]) / (side[1][0] - side[0][0]), 3];
  const rim = (x) => Math.sqrt(99.6 ** 2 - x * x) - CALIPER.radius, slope = (side[3][1] - side[4][1]) / (side[3][0] - side[4][0]), runs = (x) => side[4][1] + slope * (x - side[4][0]); let end = 40; for (let k = 0; k < 40; k++) end -= (runs(end) - rim(end)) / (slope + end / (rim(end) + CALIPER.radius));
  const inner = [24.1, 27, 30, 33, 36, 39].map((x) => [x, rim(x)]), overRim = rounded([...inner, [end, rim(end), 3], side[3], side[2], side[1], mouth], 8);
  const innerPost = rounded([[24.1, -6.3, 5], ...side.slice(1, 6).reverse(), mouth], 8);
  // The two lugs with the dome between them, as one outline: the barrel's own points, a bite out of them for each pad pin's head, a
  // straight side to each lug, a hollow under it.
  const [lx, ly] = CALIPER.lugs, dome = (degrees) => polar(20.2, degrees), ear = (degrees) => [lx + 8.1 * Math.cos(degrees * Math.PI / 180), ly + 8.1 * Math.sin(degrees * Math.PI / 180)], range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (unused, k) => a + k * step);
  const onto = ([a, b], [c, d]) => { const e = [c - a, d - b], f = [a - CALIPER.padPins[0], b - CALIPER.padPins[1]], A = e[0] ** 2 + e[1] ** 2, B = f[0] * e[0] + f[1] * e[1], t = (-B - Math.sqrt(B * B - A * (f[0] ** 2 + f[1] ** 2 - 5.2 ** 2))) / A; return [a + t * e[0], b + t * e[1]]; };
  const bite = arc(CALIPER.padPins, onto(dome(45), dome(50)), onto(dome(70), dome(65)), -1, 12), flank = [...range(-127, 45, 172 / 24).map(ear), dome(45), ...bite, ...range(70, 90, 5).map(dome)], hollow = arc([16.93, -29.71], ear(-127), dome(-60), 1, 9).slice(1, -1), under = [...range(-90, -60, 5).map(dome), ...hollow.reverse()], half = [...under, ...flank];
  const ring = { plan: rounded([[0, 23.2, 3.4], ...side, ...left(side)], 8), barrel: circle([0, 0], 20.2, 72), cap: circle([0, 0], 18.2, 72), dish: circle([0, 0], 13.6, 60), bore: circle([0, 0], 15.9, 72), stub: circle([0, 0], 9.7, 48), bar: rectangle(-32.4, -6.2, 32.4, 6.2, 2.2),
    behind: rounded([[0, 23.2, 3.4], ...behind, ...left(behind)], 8), lug: clean([...half, ...mirrored(half)]), shoulders: rectangle(-32.4, -6.2, 32.4, 9.8, 1.2), port: circle([0, 0], 4.6, 36) };
  const many = { over: [overRim, mirrored(overRim)], posts: [innerPost, mirrored(innerPost)], bolts: pair(CALIPER.bolts, 2.6, 24), pins: pair(CALIPER.padPins, 2.54, 24), lugHoles: pair(CALIPER.lugs, CALIPER.lugHole, 32), pockets: [pocket, mirrored(pocket)] };
  const rings_ = [...Object.values(ring), ...Object.values(many).flat()], s = CALIPER.slot, in1 = (name, p) => inside(ring[name], ...p), in2 = (name, p) => many[name].some((r) => inside(r, ...p));
  const plan = (p) => (in1('plan', p) || in1('barrel', p)) && !in2('bolts', p), post = (p) => in1('plan', p) && in2('posts', p) && !in2('bolts', p), over = (p) => in2('over', p) && !in2('bolts', p);
  const lug = (p) => in1('lug', p) && !in2('lugHoles', p), block = (p) => (in1('lug', p) || in1('shoulders', p)) && !in2('lugHoles', p), ends = (p) => in1('barrel', p) || in1('bar', p), layer = (from, to, has) => ({ from, to, has: (u, v) => has([u, v]) });
  const outboard = stack({ rings: rings_, soften: 0.55, layers: [layer(0, 5.6, over), layer(5.6, s, post), layer(s, 15.5, (p) => plan(p) && !in1('bore', p) && !in2('pins', p)), layer(15.5, 18.6, (p) => plan(p) && !in1('bore', p)),
    layer(18.6, 20.4, (p) => plan(p) && !in1('bore', p) && !in2('pockets', p)), layer(20.4, 25.4, (p) => ends(p) && !in1('bore', p)), layer(25.4, 26.6, ends), layer(26.6, 29.4, (p) => in1('barrel', p)), layer(29.4, 31.6, (p) => in1('cap', p) && !in1('dish', p))] });
  const inboard = stack({ rings: rings_, soften: 0.55, layers: [layer(-33.6, -28.9, (p) => in1('stub', p) && !in1('port', p)), layer(-28.9, -27.4, (p) => lug(p) && !in1('port', p)), layer(-27.4, -25.4, block), layer(-25.4, -21.84, (p) => block(p) && !in1('bore', p)),
    layer(-21.84, -s, (p) => (in1('behind', p) || in1('barrel', p)) && !in1('bore', p) && !in2('pins', p)), layer(-s, -5.6, post), layer(-5.6, 0, over)] });
  return { outboard, inboard };
}
// A socket-head screw, its seat at w, the shank towards +w.
function capScrew(w, length, r, headR, headH) {
  const socket = hexagon(headR, Math.PI / 6), top = w - headH, wide = headR / Math.sqrt(3) + 0.2;
  return lathe([[0, top + headH * 0.5], [socket, top + headH * 0.5], [socket, top + 0.2], [wide, top], [headR - 0.35, top], [headR, top + 0.35], [headR, w], [r, w], [r, w + length - 0.5], [r - 0.5, w + length], [0, w + length]], 36);
}
// The bleed screw, out of the shoulder's end that stands highest: a neck, six flats, a nipple. (Its length is ours: short enough not to
// show through a hole of the disc on the cover.)
function bleedScrew() {
  const flats = hexagon(4.5);
  return put(lathe([[0, 0.03], [1.9, 0.03], [1.9, 2.3], [flats, 2.3], [flats, 5.9], [1.5, 5.9], [1.5, 6.8], [2, 7.3], [1.5, 9.2], [0.7, 9.2], [0.7, 7.2], [0, 7.2]], 36), { origin: [-32.4, 4, -24.6], x: [0, 1, 0], y: [0, 0, -1], z: [-1, 0, 0] });
}
const both = (mesh, [x, y]) => join(shifted(mesh, [x, y, 0]), shifted(spun(mesh, [0, 0, 1], 40), [-x, y, 0]));
// The part of a pad that rubs: its long sides follow the disc.
function liningRing() {
  const at = (r, x) => Math.sqrt(r * r - x * x) - CALIPER.radius, high = 93.7, low = 62.5, w = 18.6, xs = Array.from({ length: 13 }, (unused, k) => -13 + 26 * k / 12);
  return rounded([[-w, at(low, 13) - 0.9, 4.5], ...xs.map((x) => [x, at(low, x)]), [w, at(low, 13) - 0.9, 4.5], [w, at(high, 13) - 0.4, 3], ...xs.map((x) => [x, at(high, x)]).reverse(), [-w, at(high, 13) - 0.4, 3]], 9);
}
const pad = () => ({ backing: solid(prism(rectangle(-20.45, -19.77, 20.45, 25.44, 6.3, 10), pair(CALIPER.padPins, 2.6, 28), PAD.bond, PAD.back, { soften: 0.35 })), lining: solid(prism(liningRing(), [], PAD.face, PAD.bond, { soften: [0.5, 0] })) });
const piston = (r = CALIPER.piston, f = CALIPER.pistonFace) => lathe([[0, f + 9], [11.4, f + 9], [12, f + 8.4], [12, f + 0.4], [12.4, f], [r - 0.5, f], [r, f + 0.5], [r, 24.6], [r - 0.5, 25.1], [0, 25.1]], 72);
const opposite = (mesh) => put(mesh, { x: [-1, 0, 0], z: [0, 0, -1] }); // the same part on the disc's other side

// ---- the plate the disc is cut from (kits.mjs packs it with the disc's versions) ----
// Its size round the disc is ours; the cut is 1.1 mm wide and all of it falls in the scrap.
export const PLATE = Object.freeze({ half: 112, corner: 1.5, kerf: 1.1 });
export function plate() {
  const t = THICKNESS / 2, k = PLATE.kerf, square = rectangle(-PLATE.half, -PLATE.half, PLATE.half, PLATE.half, PLATE.corner), disc = rings('v3'), sheet = (outer, holes) => crowned(prism(outer, holes, -t, t, { soften: 0.1 }));
  const joined = (list) => Object.fromEntries(['top', 'bottom', 'wall'].map((part) => [part, join(list.map((piece) => piece[part]))]));
  return { raw: sheet(square, []), rest: sheet(square, [inset(disc.outer, -k)]), slugs: joined([sheet(inset(disc.bore, k), []), ...disc.openings.map((h) => sheet(inset(h, k), []))]) };
}

// ---- everything, by name ----
export const seatAt = (k) => polar(SEATS.radius, 360 * k / SEATS.count);
export function parts() {
  const out = [], part = (name, group, slot, mesh, more = {}) => out.push({ name, group, slot, mesh, ...more }), disc = rotor();
  part('rotor_face_outboard', 'rotor', 'Ground cast iron, outboard face', frame(disc.top)); part('rotor_face_inboard', 'rotor', 'Ground cast iron, inboard face', frame(disc.bottom));
  part('rotor_cut_edge', 'rotor', 'Waterjet-cut edge', frame(disc.wall)); part('rotor_hole_walls', 'rotor', 'Cut hole wall', frame(disc.holes));
  const h = hub(); part('hub_body', 'hub', 'Hub, black anodised aluminium', frame(h.body)); part('hub_ends', 'hub', 'Hub, machined aluminium', frame(h.ends));
  // pins and clips: one mesh each, about its own axis, put at its seat; the clips' ears lie as they happened to be pressed in
  const about = (mesh) => put(frame(mesh), { origin: scale(CENTRE, -1) }), pinMesh = about(pin()), clipMesh = about(clip()), ears = [4, -9, 7, -5, 11, -8];
  for (let k = 0; k < SEATS.count; k++) {
    const at = toSource([...seatAt(k), 0]), half = (360 * k / SEATS.count + ears[k]) * Math.PI / 360;
    part(`brake_pin_${k + 1}`, 'pins', 'Brake pin steel', pinMesh, { at }); part(`pin_clip_${k + 1}`, 'clips', 'Spring steel clip', clipMesh, { at, turn: [Math.sin(half), 0, 0, Math.cos(half)] });
  }
  const c = CALIPER.angle * Math.PI / 180, y = [Math.sin(c), -Math.cos(c), 0], seated = (mesh) => frame(put(mesh, { origin: scale(y, CALIPER.radius), x: cross(y, [0, 0, 1]), y })), pads = pad(), body = caliperBody(), cup = piston();
  for (const [name, side] of [['outboard', (m) => m], ['inboard', opposite]]) {
    part(`pad_${name}_backing`, `pad_${name}`, 'Pad backing plate', seated(side(pads.backing))); part(`pad_${name}_lining`, `pad_${name}`, 'Pad lining', seated(side(pads.lining)));
    part(`piston_${name}`, `piston_${name}`, 'Stainless steel', seated(side(cup))); part(`caliper_${name}`, `caliper_${name}`, 'Caliper, black anodised aluminium', seated(body[name]));
  }
  part('caliper_screws', 'caliper_screws', 'Caliper screws, black oxide', seated(both(capScrew(-CALIPER.slot, 32.1, 2.5, 4.4, 5), CALIPER.bolts)));
  part('bleed_screw', 'caliper_inboard', 'Caliper screws, black oxide', seated(bleedScrew()));
  part('pad_pins', 'pad_pins', 'Stainless steel', seated(both(spindle([...roundOff(4.4, -24.9, 1.5, -1, 4), [4.4, -21.87], [2.2, -21.87], [2.2, 14.3], [1.8, 14.7]], 36), CALIPER.padPins)));
  return out;
}
// ---- the model's own movement: opened along the axle and closed again ----
// How far each group goes, mm along the axle (outboard positive), when the brake is open. They all move by the same share, so
// nothing passes through anything: each leaves on the side it goes on from. The one exception is a clip in its first 2 mm: a snap ring
// springs open over the pin's end, and this one is a rigid ring that slides over it.
export const OPEN = Object.freeze({ caliper_outboard: 60, piston_outboard: 45, pad_outboard: 27, pins: 52, rotor: 0, pad_inboard: -27, piston_inboard: -45, caliper_inboard: -60, caliper_screws: -95, pad_pins: -95, hub: -42, clips: -56 });
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * u * (u * (6 * u - 15) + 10); };
// Shut at both ends of the timeline, open in its middle: frame 0 is the cover, and the last frame is frame 0.
export const share = (progress) => ease((progress - 0.06) / 0.36) - ease((progress - 0.6) / 0.34);
export const MOTION = Object.freeze({ samples: 121, places: (group) => (OPEN[group] ? (progress) => [OPEN[group] * share(progress) * UNITS_PER_MM, 0, 0] : null) });
// What the manifest says about its own sources (README.md says it at length).
export const PROVENANCE = Object.freeze({
  pipeline: 'tools/brake-front-20261223/build.mjs',
  look: Object.freeze({
    fromCad: ['the disc: V3: its outline, 60 holes, 24 waves and six open seats (drawn again from their sizes)', 'the pins and their snap rings', "the caliper's pistons, bolts, pad pins, lugs and disc slot, and the pads' outline and thickness, where its hose and its bleed screw go in (the previous car's caliper)", "where the caliper sits: the two holes for it in the Mk.8 upright", "the hub's six seats and arms (the previous car's hub), simplified"],
    fromTheOwner: ['thickness 0.187 in', 'the finish: cast iron cut on a waterjet, then ground, as the design-review rotor was', 'held by brake pins'],
    fromPhotographs: ["colours and gloss, beside photographs of the previous car's rotor, hub, pins and caliper", "the hose's port and the bleed screw: their shape and colour"],
    schematic: ["which side of the wheel the caliper is on", "the hub's barrel", "the caliper body's outside, drawn plain", "the lining's grain, every colour and finish value", "the faces' shading, 10 degrees from flat at the rim, and the hub's, 9", 'the softened edges', "the movement: the brake opened along its axle"],
    leftOut: ["the upright and its two ears that hold the caliper, the hose and its fitting, the wheel flange", 'every mark, name and number on the bought parts'],
  }),
});
// The published model's own view, unchanged.
export const CAMERA = Object.freeze({ type: 'orthographic', position: [11.02041244506836, -3.1486892700195312, 4.966976165771484], target: [0, -4.76837158203125e-7, 1.4250011444091797], up: [-0.2838972806930542, 0.0811135470867157, 0.9554177522659302], orthoScale: 4.944589138031006, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.4988290398126465 });
// The space the model takes as it stands. (The page fits its view to this box. Opened, every part still lies inside the published
// view, as check.mjs measures, so the movement is not added here: it would only make the brake smaller on its cover.)
export function bounds(list) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const { mesh, at = [0, 0, 0], turn = [0, 0, 0, 1] } of list) { const { position } = put(mesh, { origin: at, ...axesOf(turn) }); for (let i = 0; i < position.length; i++) { min[i % 3] = Math.min(min[i % 3], position[i]); max[i % 3] = Math.max(max[i % 3], position[i]); } }
  const box = { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
  return { initial: box, motion: box };
}
export const axesOf = ([x, y, z, w]) => ({ x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] });
