// The material tests' model, part by part, in millimetres (project-model-tour-materialTest-setup-20261227.js says the axes and what is measured). Shapes are
// drawn after the lab's photographs; no maker's CAD, name or logo is in it. README.md: what is measured, scaled, or plain.
import { FRONT, Part, SIDE, circle, frame, into, rect, rounded, route } from '../../project-model-tour-solids-20261224.js';
import { CALIPER, CELL_FOOT, FIXTURE, GAUGE, JAW, NOSE, SPAN, STRIP } from '../../project-model-tour-materialTest-setup-20261227.js';
import { FILM } from '../../project-model-tour-materialTest-shapes-20261227.js';

const TAU = 2 * Math.PI, UP = { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }; // UP: (a, b, h) = (Z, X, Y)
const up = (x, z) => ({ ...UP, o: [x, 0, z] }), toFront = (x, y) => ({ ...FRONT, o: [x, y, 0] }), toRight = (y, z) => ({ ...SIDE, o: [0, y, z] });
const box = (part, slot, a, b, edge = 0) => part.plate(slot, FRONT, rect(a[0], a[1], b[0], b[1]), [], a[2], b[2], { breakTop: edge, breakBottom: edge });
const rod = (part, slot, F, r, h0, h1, edge = 0.6, sides = 24) => part.turned(slot, F, [[0, h0], [r - edge, h0], [r, h0 + edge], [r, h1 - edge], [r - edge, h1], [0, h1]], { sides });
const both = (make) => [-1, 1].forEach(make);
// An extension spring between two pins (along Z): an open eye round each pin and an even coil of wire between them, as in the lab's photographs.
function spring(part, a, b, { turns = 19, r = 2.55, wire = 0.5, eye = 2.75 } = {}) {
  const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), w = d.map((v) => v / l), v = [-w[1], w[0], 0], path = [], put = (o, along, side, out) => path.push([0, 1, 2].map((c) => o[c] + w[c] * along + v[c] * side + (c === 2 ? out : 0)));
  const eyeAt = (o, sign) => Array.from({ length: 10 }, (unused, i) => { const t = (50 + 29 * i) / 180 * Math.PI; return [o, sign * eye * Math.cos(t), sign * eye * Math.sin(t), 0]; });
  for (const p of eyeAt(a, 1).reverse()) put(...p); // (ends beside the axis, where the coil takes over)
  const from = eye + 2.2, to = l - eye - 2.2, n = turns * 9;
  for (let i = 0; i <= n; i++) { const t = i / n, g = t * turns * TAU, k = r * Math.min(1, 0.25 + 12 * t, 0.25 + 12 * (1 - t)); put(a, from + (to - from) * t, k * Math.cos(g), k * Math.sin(g)); }
  for (const p of eyeAt(b, -1)) put(...p);
  part.bar('spring', path, wire, { sides: 4 });
}
// A diamond knurl: small pyramids in a lattice round a cylinder, between two plain bevelled ends.
function diamond(part, slot, F, r, h0, h1, teeth = 34, rows = 9) {
  const [put, dir] = into(F), n = 2 * teeth, edge = 0.9, P = [], N = [], T = [], at = (i, j) => { const t = i / n * TAU, k = (i + j) % 2 ? r : r - 0.55; return put([k * Math.cos(t), k * Math.sin(t), h0 + edge + (h1 - h0 - 2 * edge) * j / rows]); };
  const face = (...q) => { const [a, b, c] = q, u = b.map((v, k) => v - a[k]), v = c.map((x, k) => x - a[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; T.push([P.length, P.length + 1, P.length + 2]); P.push(...q); for (let k = 0; k < 3; k++) N.push(m.map((x) => x / l)); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if ((i + j) % 2) { face(a, b, d); face(b, c, d); } else { face(a, b, c); face(a, c, d); } }
  part.push(slot, P, N, T); void dir;
  part.turned(slot, F, [[0, h0], [r - 1.2, h0], [r - 0.3, h0 + edge], [r - 0.6, h0 + edge + 0.1], [r - 0.6, h1 - edge - 0.1], [r - 0.3, h1 - edge], [r - 1.2, h1], [0, h1]], { sides: 40 });
}
function knurled(part, slot, F, r, h0, h1, teeth = 30) {
  const outline = Array.from({ length: 2 * teeth }, (unused, i) => { const t = i / (2 * teeth) * TAU, k = i % 2 ? r : r - 0.7; return [k * Math.cos(t), k * Math.sin(t)]; });
  return part.plate(slot, F, outline, [], h0, h1, { breakTop: 0.6, breakBottom: 0.6, crease: 10 });
}

// ---- the frame ----
function base() {
  const p = new Part(), side = [[0, -254], [0, 232], [14, 240], [104, 240], [118, 234], [222, 100], [228, 90], [228, -248], [222, -254]].map(([y, z]) => [y + (y ? 0 : 8), z]);
  p.plate('base', SIDE, side, [], -191, 191, { breakTop: 7, breakBottom: 7, crease: 40 });
  both((x) => both((z) => rod(p, 'rubber', up(150 * x, z > 0 ? 200 : -210), 18, 0, 9, 1, 16)));
  // the slope's own plane: a along X, b up the slope, h out of it
  const s = frame([0, 170, 167], [1, 0, 0], [0, 104, -134]);
  p.plate('panel', s, rounded(56, -62, 172, 40, 7), [], 0.2, 2.2, { breakTop: 0.8 });
  p.plate('yellow', s, rounded(66, -40, 122, 20, 3), [], 2.2, 4.4, { breakTop: 0.6 });
  const b = { ...s, o: into(s)[0]([94, -10, 0]) };
  p.turned('panel', b, [[0, 4.4], [14, 4.4], [14, 16], [0, 16]], { sides: 24 });
  p.turned('red', b, [[0, 14], [20, 14], [21.5, 17], [21.5, 21], [18, 26], [10, 28.5], [0, 29]], { sides: 32, crease: 50 });
  p.plate('rubber', s, rounded(132, -46, 162, 26, 6), [], 2.2, 8, { breakTop: 2 });
  p.turned('green', { ...s, o: into(s)[0]([147, 33, 0]) }, [[0, 2], [2.6, 2], [2.6, 3.6], [0, 3.6]], { sides: 12 });
  return p;
}
// the bed: a black riser, the ground plate and its four screws
function bed() {
  const p = new Part();
  p.plate('panel', UP, rounded(-90, -108, 90, 108, 4), [], 228, 232, { breakTop: 0.8 });
  const holes = [-1, 1].flatMap((x) => [-1, 1].map((z) => circle(56 * z, 70 * x, 6, 16)));
  p.plate({ top: 'steel', side: 'steel', hole: 'shade' }, UP, rounded(-72, -86, 72, 86, 2), holes, 232, 240, { breakTop: 0.8 });
  p.plate('shade', UP, rect(-64, -78, 64, 78), [], 232, 234.5);
  return p;
}
function column() {
  const p = new Part();
  p.plate('white', UP, [[-232, -82], [-90, -82], [-90, -50], [-112, -50], [-112, 50], [-90, 50], [-90, 82], [-232, 82]], [], 226, 1332, { breakTop: 0, crease: 20 });
  p.plate('white', UP, rounded(-236, -86, -86, 86, 6), [], 1332, FRAME_TOP, { breakTop: 5, crease: 40 });
  // the bellows between the rails
  const folds = [[232, -111]]; for (let y = 232, k = 0; y < 1330; y += 7.5, k++) folds.push([y, k % 2 ? -94.5 : -102]); folds.push([1330, -111]);
  p.plate('bellows', SIDE, folds, [], -49.6, 49.6, { crease: 5 });
  // the scale and the travel stops on the right-hand side
  box(p, 'aluminum', [82, 290, -142], [83.2, 1300, -122]); box(p, 'shade', [82, 290, -152], [82.6, 1300, -147]);
  for (let y = 300; y <= 1290; y += 10) { const long = (y / 10) % 5 === 0 ? 14 : 8; p.push('shade', [[83.35, y - 0.5, -122.6], [83.35, y - 0.5, -122.6 - long], [83.35, y + 0.5, -122.6 - long], [83.35, y + 0.5, -122.6]], Array(4).fill([1, 0, 0]), [[0, 1, 2], [0, 2, 3]]); }
  for (const y of [268, 1060]) { box(p, 'yellow', [83, y, -160], [97, y + 34, -112], 1.2); knurled(p, 'rubber', toRight(y + 17, -146), 11, 97, 112, 14); }
  return p;
}
const FRAME_TOP = 1358;

// ---- what the drive carries ----
function crosshead() {
  const p = new Part();
  box(p, 'black', [-47, 706, -93.5], [47, 918, -84], 1.5);
  box(p, 'black', [-92, 700, -86], [92, 716, -74], 1.2);
  both((x) => { box(p, 'black', x < 0 ? [-92, 700, -100] : [84.5, 700, -100], x < 0 ? [-84.5, 716, -86] : [92, 716, -86], 0.8); rod(p, 'steel', toFront(38 * x, 708), 3.2, -74, -71.5, 0.8, 16); });
  // the arm: deep at the carriage, down to the head over the load cell
  p.plate('black', SIDE, [[770, -84], [812, -34], [812, 34], [820, 40], [862, 40], [870, 34], [892, -40], [906, -84]], [], -36, 36, { breakTop: 3, breakBottom: 3, crease: 30 });
  p.bar('cable', route([[-26, CELL_FOOT + 58, 0], [-44, CELL_FOOT + 58, 0], [-86, CELL_FOOT + 40, -10], [-104, CELL_FOOT + 110, -30], [-70, CELL_FOOT + 178, -62], [-37, CELL_FOOT + 150, -70]], 16, 15), 2.6, { sides: 8 });
  knurled(p, 'steel', up(0, 6), 17, 870, 882, 26); rod(p, 'steel', up(0, 6), 8, 882, 896, 1);
  return p;
}
function cell() {
  const p = new Part(), y = CELL_FOOT;
  // (its lower half bare, with the slot's round end; the black cover above)
  p.plate('aluminum', FRONT, [[-24.5, y], [24.5, y], [24.5, y + 34], [9, y + 34], ...Array.from({ length: 9 }, (unused, i) => { const t = -0.2 - i / 8 * (Math.PI - 0.6); return [2 + 8 * Math.cos(t), y + 31 + 8 * Math.sin(t)]; }), [-10, y + 27], [-24.5, y + 27]], [], -19, 19, { breakTop: 1, breakBottom: 1, crease: 30 });
  box(p, 'black', [-26, y + 34, -20.5], [26, 812, 20.5], 1.6);
  return p;
}

// ---- a grip, as the lower one stands; the upper one is it turned about the front-to-back axis through the middle of the gauge ----
const WEDGE = (y) => 15 + (422 - y) * 6 / 37;
function gripBody() {
  const p = new Part(), arc = (from, to, n = 16) => Array.from({ length: n + 1 }, (unused, i) => { const t = (from + (to - from) * i / n) / 180 * Math.PI; return [51 * Math.cos(t), 378 + 51 * Math.sin(t)]; });
  const right = arc(-40.2, 59.6), left = arc(120.4, 220.2);
  p.plate({ top: 'nickel', bottom: 'nickel', side: 'nickelSide' }, FRONT, [[-33, 335], [33, 335], ...right, [15, 422], [21, 385], [25, 380], [25, 364], [20, 358], [-20, 358], [-25, 364], [-25, 380], [-21, 385], [-15, 422], ...left], [], -20, 20, { breakTop: 0.9, breakBottom: 0.9, crease: 24 });
  both((s) => {
    const plate = [[WEDGE(406) + 0.6, 406], [28, 404], [39, 370], [WEDGE(371) + 1, 371]].map(([x, y]) => [s * x, y]);
    p.plate('nickelSide', FRONT, plate, [], 20, 23, { breakTop: 0.6 });
    for (const [x, y] of [[24.5, 399], [32, 375]]) { p.turned('steel', { ...FRONT, o: [s * x, y, 23] }, [[0, 0], [3, 0], [3, 0.6], [2.4, 1.5], [1.6, 1.9], [0, 2]], { sides: 18, crease: 60 }); p.plate('shade', FRONT, circle(s * x, y, 1.15, 6), [], 24.9, 25.06); } // (button heads with a hex socket)
    rod(p, 'steel', toFront(s * 33, 348), 2.4, 20, 26.6, 0.4, 16); rod(p, 'steel', toFront(s * 33, 348), 1.7, 26.6, 29.4, 0, 14); rod(p, 'steel', toFront(s * 33, 348), 2.4, 29.4, 32.4, 0.6, 16); // (a waist for the spring's eye)
  });
  p.plate('plate', FRONT, rounded(-15, 337.5, 15, 355.5, 1.2), [], 20, 20.6, { breakTop: 0.15 });
  for (const [x, y] of [[-13, 339.6], [13, 339.6], [-13, 353.4], [13, 353.4], [0, 346.5]]) p.turned('blackSteel', { ...FRONT, o: [x, y, 20.6] }, [[0, 0], [1.05, 0], [0.8, 0.5], [0, 0.6]], { sides: 10, crease: 60 }); // (its maker's plate, blank)
  rod(p, 'steel', up(0, 0), 5.5, 330, 383.5, 0.5, 18);
  return p;
}
function jaws() {
  const p = new Part(), inside = (y) => WEDGE(y) - 0.35, PITCH = 1.5, TEETH = 30;
  // The gripping faces are cut with cross teeth: from the front the split between the jaws is a toothed line (the photographs show it).
  const teeth = Array.from({ length: TEETH }, (unused, k) => [[0.14, 429.4 - PITCH * k], [0.8, 429.4 - PITCH * (k + 0.5)]]).flat();
  both((s) => {
    p.plate('jaw', FRONT, [[0.7, 430], ...teeth, [0.14, 384], [inside(384), 384], [inside(422), 422], [JAW.half, 430]].map(([x, y]) => [s * x, y]), [], -JAW.deep, JAW.deep, { breakTop: 0.6, breakBottom: 0.6, rim: (a, b) => Math.abs(a[0]) > 1 && Math.abs(b[0]) > 1 });
    rod(p, 'steel', toFront(s * 11.5, 397), 2, 15, 26.6, 0.4, 14); rod(p, 'steel', toFront(s * 11.5, 397), 1.5, 26.6, 29.4, 0, 12); rod(p, 'steel', toFront(s * 11.5, 397), 2.2, 29.4, 31.6, 0.6, 14); spring(p, [s * 11.5, 397, 28], [s * 33, 348, 28]);
  });
  for (const y of [425, 416.5]) p.plate('shade', FRONT, circle(-3.1, y, 0.95, 12), [], 15, 15.05);
  p.plate('shade', FRONT, rect(-0.75, 384.5, 0.75, 429), [], -14.9, -14.6); // (so that no light comes through the split)
  return p;
}
function collar(under) {
  const p = new Part();
  p.turned('nickel', up(0, 0), [[0, 303], [18.5, 303], [20, 304.5], [20, 333], [0, 333]], { sides: 36 });
  both((s) => { const F = { o: [0, 318, 0], u: [0, 1, 0], v: [-0.5 * s, 0, s * 0.866], w: [0.866 * s, 0, 0.5 * s] }; rod(p, 'nickel', F, 4.6, 18, 74, 0.8, 20); const n = [-0.5, 0, 0.866]; p.plate('shade', { o: F.w.map((v, k) => 67 * v + (k === 1 ? 318 : 0)), u: [0.866, 0, 0.5], v: [0, 1, 0], w: n }, circle(0, 0, 1.5, 12), [], 4.2, 4.66); }); // (a cross hole near each end)
  knurled(p, under ? 'blackSteel' : 'steel', up(0, 0), 26, 292, 302.5, 40);
  return p;
}
function adapter(slot, radius, from, to) {
  const p = new Part();
  p.turned(slot, up(0, 0), [[0, from], [radius, from], [radius, to - 3], [radius - 3, to], [0, to]], { sides: 40 });
  both((s) => { const F = toRight(from + 24, 0), h = [radius - 1, radius + 9, radius + 24]; const G = s > 0 ? F : { o: F.o, u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }; rod(p, 'steel', G, 5, h[0], h[1], 0.5, 18); knurled(p, 'steel', G, 5.6, h[1], h[2], 18); });
  p.turned('shade', toFront(0, from + 22), [[0, radius - 0.6], [6, radius - 0.6], [6, radius + 0.05], [0, radius + 0.05]], { sides: 20 });
  return p;
}
// Turned half round about the front-to-back axis through the middle between the jaws.
const over = (part) => new Part().join(part, ([x, y, z]) => [-x, JAW.low + JAW.high - y, z], ([x, y, z]) => [-x, -y, z]);
function upperLink() { const p = over(collar(false)); p.join(over(adapter('blackSteel', 25, 237, 291.5))); rod(p, 'steel', up(0, 0), 9, 722, CELL_FOOT, 0.5, 20); return p; }

const strip = () => { const p = new Part(), t = STRIP.thick / 2, w = STRIP.wide / 2; box(p, 'fabric', [-t, STRIP.from, -w], [t, STRIP.to, w]); return p; };

// The clear film the cover, the card and the exhibit show in the grips (LDPE-1's width), in rows so that a pass can stretch it: one pale face, no outline;
// towards its two sides the same film is a little deeper in tone over the last millimetre and a half, as a cut edge gathers light.
const film = () => {
  const p = new Part(), half = FILM.width / 2, side = 1.5;
  const band = (slot, z0, z1) => { const P = [], F = []; for (let i = 0; i <= COVER_ROWS; i++) for (const z of [z1, z0]) P.push([0, JAW.low + GAUGE * i / COVER_ROWS, z]); for (let i = 0; i < COVER_ROWS; i++) { const a = 2 * i; F.push([a, a + 1, a + 2], [a + 1, a + 3, a + 2]); } p.push(slot, P, P.map(() => [1, 0, 0]), F); };
  band('film', -half + side, half - side); band('filmEdge', half - side, half); band('filmEdge', -half, -half + side);
  return p;
};
const COVER_ROWS = 40;

// ---- the card's own curve (hidden everywhere else): LDPE-1's stress over its strain, standing beside the machine square to the cover's view ----
export const COVER = Object.freeze({ az: 46, el: 13 });
export const GRAPH = Object.freeze({ pieces: 44, at: [335, 0], wide: 400, high: 590 });
export function cardPlane() {
  const a = COVER.az / 180 * Math.PI, e = COVER.el / 180 * Math.PI, u = [Math.cos(a), 0, -Math.sin(a)], w = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  return { o: [0, 700, 0], u, v: [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], w };
}
export function cardGraph(points) { // points: [strain 0 to 1, stress 0 to 1]
  const F = cardPlane(), [put] = into(F), at = ([x, y]) => put([GRAPH.at[0] + GRAPH.wide * x, GRAPH.at[1] + GRAPH.high * (y - 0.5), 60]), line = (slot, path, r) => new Part().bar(slot, path, r, { sides: 10 });
  const run = [0]; points.slice(1).forEach((p, i) => run.push(run[i] + Math.hypot((p[0] - points[i][0]) * GRAPH.wide, (p[1] - points[i][1]) * GRAPH.high)));
  const on = (s) => { let i = 1; while (i < run.length - 1 && run[i] < s) i += 1; const u = (s - run[i - 1]) / (run[i] - run[i - 1]); return [0, 1].map((k) => points[i - 1][k] + (points[i][k] - points[i - 1][k]) * u); };
  const pieces = Array.from({ length: GRAPH.pieces }, (unused, k) => { const from = run.at(-1) * k / GRAPH.pieces, to = run.at(-1) * (k + 1) / GRAPH.pieces; return { reach: on(to)[0], part: line('ink', [0, 0.5, 1].map((u) => at(on(from + (to - from) * u))), 7) }; });
  return { axes: line('axis', [at([0, 1.08]), at([0, 0]), at([1.06, 0])], 2.4), pieces };
}

export function machine() {
  return [
    ['base', 'fixed', base()], ['column', 'fixed', column()], ['bed', 'fixed', bed()], ['lower_adapter', 'fixed', adapter('steel', 21.5, 240, 291.5)],
    ['lower_collar', 'grip_low', collar(true)], ['lower_grip', 'grip_low', gripBody()], ['lower_jaws', 'grip_low', jaws()],
    ['crosshead', 'cross', crosshead()], ['load_cell', 'cross', cell()],
    ['upper_link', 'grip_high', upperLink()], ['upper_grip', 'grip_high', over(gripBody())], ['upper_jaws', 'grip_high', over(jaws())],
    ['strip', 'strip', strip()], ['film', 'film', film()],
  ].map(([name, group, part]) => ({ name, group, part, hidden: name === 'strip' })); // (the fabric strip comes in with the tour)
}

// ---- what comes to the machine later (kits, each about its own origin) ----
// The cutter, "a large rolling paper trimmer", drawn after the picture the owner sent of its kind: a long low blue table with a fine printed grid and a white
// stop at each end, slim grey end castings that rise at the cut and carry two bright rails, a small faceted head. Origin on the table's face, the cut along X
// at Z 0. The back stop and the red cap are on that picture too; no name or lettering.
export const TRIMMER = Object.freeze({ half: 236, end: 20 });
export function trimmer() {
  const table = new Part(), head = new Part(), blade = new Part(), press = new Part(), L = TRIMMER.half, E = TRIMMER.end;
  table.plate({ top: 'blue', side: 'blueSide' }, UP, rect(-226, -L, 44, L), [], -7, 0, { breakTop: 0.6 });
  const line = (slot, z0, x0, z1, x1, h = 0.05) => table.plate(slot, UP, rect(z0, x0, z1, x1), [], 0.02, h);
  for (let x = -190; x <= 190; x += 10) line('grid', -214, x - 0.16, -40, x + 0.16, 0.04);
  for (let z = -210; z <= -50; z += 10) line('grid', z - 0.16, -198, z + 0.16, 198, 0.035);
  for (const z of [-214, -132, -40]) { line('print', z - 0.3, -198, z + 0.3, 198); for (let x = -195; x <= 195; x += 5) line('print', z, x - 0.22, z + (x % 50 === 0 ? 7 : x % 10 === 0 ? 5 : 3), x + 0.22); }
  table.plate('steel', UP, rect(0.3, -L, 5, L), [], -6.5, 0.12);
  both((s) => {
    table.plate('edge', UP, rounded(-218, s * 211 - 5.5, -46, s * 211 + 5.5, 1.5), [], 0.05, 3.4, { breakTop: 0.8 });
    // the end: a thin arm along the table, up at the cut to the rails' ends
    const arm = [[-9, -230], [-9, 46], [2, 52], [24, 40], [47, 27], [54, 20], [56, 11], [56, -11], [52, -20], [40, -27], [24, -33], [9, -46], [4, -60], [4, -230]];
    table.plate('edge', SIDE, arm, [], s < 0 ? -L - E : L, s < 0 ? -L : L + E, { breakTop: 2, breakBottom: 2, crease: 34 });
  });
  // the back stop on the left-hand bar, with its red clamp
  table.plate('edge', UP, rounded(-170, -219, -156, -130, 2), [], 3.6, 8.6, { breakTop: 1.2 }); table.plate('red', UP, rounded(-168.5, -217, -157.5, -204, 2), [], 8.6, 13, { breakTop: 1.4 });
  table.turned('red', { o: [-L - E, 40, 0], u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }, [[0, -0.5], [9.5, -0.5], [9.5, 1.2], [8.6, 2], [0, 2.2]], { sides: 30 });
  for (const z of [-RAIL.z, RAIL.z]) table.bar('rail', [[-L, RAIL.y, z], [L, RAIL.y, z]], RAIL.r, { sides: 30, ends: false });
  // the head: faceted, its corners cut away
  const shell = [[19, -19], [19, 19], [30, 26], [48, 26], [61, 14], [61, -14], [48, -26], [30, -26]];
  head.plate('head', SIDE, shell, [], -23, 23, { breakTop: 7, breakBottom: 7, crease: 12 });
  head.plate('head', UP, rounded(-9, -12, 9, 12, 4), [], 60, 65, { breakTop: 2.2, crease: 40 });
  both((s) => head.plate('blackSteel', SIDE, circle(RAIL.y, 0, 5, 24), [], s < 0 ? -23.15 : 22.9, s < 0 ? -22.9 : 23.15));
  blade.turned('jaw', FRONT, [[0, -0.6], [21, -0.6], [22.4, 0], [21, 0.6], [0, 0.6]], { sides: 48, crease: 10 });
  for (let k = 0; k < 3; k++) { const t = k / 3 * TAU; blade.plate('shade', FRONT, circle(15 * Math.cos(t), 15 * Math.sin(t), 1.6, 10), [], -0.75, 0.75); }
  press.plate('clear', UP, rounded(-30, -L + 4, -3, L - 4, 2), [], 0.75, 2.6, { breakTop: 0.4 });
  press.plate('print', UP, rect(-3.6, -L + 4, -3, L - 4), [], 0.75, 2.65);
  return { table, head, blade, press };
}
const RAIL = { y: 41, z: 13, r: 7.2 };
// The digital caliper: origin at its fixed jaw's measuring face; Y along the beam, the display towards X, the jaws reach to -Z.
export function caliper() {
  const beam = new Part(), slide = new Part(), side = { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };
  const knife = (s) => [[0, -9], [0, 39.95], [s * 22, 39.95], [s * 20, 33], [s * 7.4, 31], [s * 7.4, 20.6], [s * 3, -8]].map(([y, z]) => [y, z]);
  beam.plate('jaw', side, knife(-1), [], 0, 3.4, { breakTop: 0.3 }); beam.plate('jaw', side, rect(-26, 40, 212, 56), [], 0, 3.4, { breakTop: 0.3 });
  for (let y = 4; y <= 206; y += 2) beam.plate('shade', side, rect(y - 0.2, 40.4, y + 0.2, y % 10 === 0 ? 47 : 44), [], 3.4, 3.45);
  slide.plate('jaw', side, knife(1), [], 0, 3.4, { breakTop: 0.3 });
  slide.plate('case', side, rounded(9, 34.5, 84, 64, 4), [], 3.7, 12.5, { breakTop: 1.6, crease: 50 });
  slide.plate('lcd', side, rounded(26, 39, 68, 55, 1.5), [], 12.5, 12.8);
  for (const y of [16, 74]) slide.plate('jaw', side, circle(y, 47, 3.2, 18), [], 12.5, 13.4, { breakTop: 0.4 });
  rod(slide, 'case', { o: [0, 79, 60], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, 4, 3.7, 12, 0.6, 18);
  return { beam, slide };
}
// The lower bending fixture where it stands, and the nose about its own tip, after the lab's photograph of a broken rod: a ground bar with a small groove at
// the middle, two bolted-on blocks with rounded cheeks, a pin's end in each cheek and a locating groove at each foot, the rollers between the cheeks; the
// nose a blade under a turned flange. The paper label on the real bar is left out.
export function bending() {
  const fixture = new Part(), nose = new Part(), high = FIXTURE.bar[1], half = SPAN / 2, y = FIXTURE.pin, CAP = 6.4, CHEEK = 11, DEEP = 19, FOOT = 67;
  const half0 = (x, h, r, from, to, n = 12) => Array.from({ length: n + 1 }, (unused, i) => { const t = (from + (to - from) * i / n) / 180 * Math.PI; return [x + r * Math.cos(t), h + r * Math.sin(t)]; });
  rod(fixture, 'steel', up(0, 0), 15, 291.6, 300.5, 0.5, 32);
  fixture.plate('ground', FRONT, [[-69, 300], [69, 300], [69, high], ...half0(0, high, 3, 0, -180), [-69, high]], [], -DEEP, DEEP, { breakTop: 0.8, breakBottom: 0.8, crease: 30 });
  both((s) => {
    const inner = half - CAP, foot = [FOOT, high + 1.6], d = [foot[0] - half, foot[1] - y], l = Math.hypot(...d), turn = Math.atan2(d[1], d[0]) + Math.acos(CAP / l), cap = half0(half, y, CAP, turn * 180 / Math.PI, 180, 16), lean = (h) => foot[0] + (cap[0][0] - foot[0]) * (h - foot[1]) / (cap[0][1] - foot[1]);
    const notch = half0(inner, 327.5, 3.4, 90, -90), cheek = [[FOOT, high + 0.12], foot, ...cap, ...notch, [inner, high + 0.12]].map(([x, h]) => [s * x, h]);
    for (const [a, b] of [[CHEEK, DEEP - 0.25], [-DEEP + 0.25, -CHEEK]]) fixture.plate('block', FRONT, cheek, [], a, b, { breakTop: 0.45, breakBottom: 0.45, crease: 24 });
    fixture.plate('block', FRONT, [[FOOT - 0.25, high + 0.12], [foot[0] - 0.25, foot[1] - 0.1], [lean(339.5) - 0.25, 339.5], [inner, 339.5], ...notch, [inner, high + 0.12]].map(([x, h]) => [s * x, h]), [], -CHEEK - 0.4, CHEEK + 0.4, { crease: 24 });
    rod(fixture, 'jaw', toFront(s * half, y), FIXTURE.roller, -CHEEK + 0.2, CHEEK - 0.2, 0.4, 36);
    for (const front of [1, -1]) { const F = front > 0 ? { ...FRONT, o: [s * half, y, 0] } : { o: [s * half, y, 0], u: [-1, 0, 0], v: [0, 1, 0], w: [0, 0, -1] }; fixture.plate('shade', F, circle(0, 0, 3.35, 28), [], DEEP - 0.4, DEEP - 0.2); fixture.turned('jaw', F, [[0, DEEP - 0.4], [3, DEEP - 0.4], [3, DEEP - 0.15], [2.7, DEEP], [0, DEEP]], { sides: 28 }); }
    fixture.plate('blackSteel', UP, rect(-DEEP + 1.2, s * (s > 0 ? 3.4 : inner - 0.2), DEEP - 1.2, s * (s > 0 ? inner - 0.2 : 3.4)), [], high, high + 0.25);
  });
  const tip = half0(0, NOSE.tip, NOSE.tip, -180, 0, 16), flare = half0(NOSE.tip + 4.6, 14.6, 4.6, 180, 90, 8);
  nose.plate('nose', FRONT, [...tip, ...flare, ...[...flare].reverse().map(([x, h]) => [-x, h])], [], -15, 15, { breakTop: 0.6, breakBottom: 0.6, crease: 24 });
  nose.turned('ground', up(0, 0), [[0, 19], [19, 19], [20, 20], [20, 26.6], [19.3, 27.2], [20, 27.8], [20, 34], [19, 35], [0, 35]], { sides: 56 });
  const thread = [[0, 34], [6.8, 34], [6.8, 38]]; for (let h = 38; h < 46.8; h += 1.1) thread.push([7.3, h], [8, h + 0.55]); thread.push([7.3, 47], [0, 47]); nose.turned('blackSteel', up(0, 0), thread, { sides: 28, crease: 5 });
  diamond(nose, 'steel', up(0, 0), 12, 47, 60);
  nose.turned('steel', up(0, 0), [[0, 60], [9, 60], [9, NOSE.long], [0, NOSE.long]], { sides: 32 });
  rod(nose, 'steel', toFront(0, 74), 2, 8, 14, 0.5, 12); nose.bar('spring', [[1, 74, 13], [8, 68, 13.5], [12, 64, 11], [15, 62, 8]], 0.7, { sides: 6 });
  return { fixture: new Part().join(fixture, ([x, h, z]) => [x, h - FIXTURE.origin, z]), nose };
}
export { CALIPER };
