// Every part of the finished guitar: shape, group, material. Lengths are millimetres in the guitar's frame (telecaster-frame-20261229.js).
// Built from numbers read off the photographs and standard sizes; no downloaded model is used. README.md has both lists.
import * as F from '../../telecaster-frame-20261229.js';
import { add, block, circle, crease, cross, cylinder, extrude, frame, inset, join, lathe, map, move, panScrew, place, ring, roundedRect, scale, sub, through, tidy, tube, unit } from '../scanner-20261223/mesh.mjs';
import { body } from './body.mjs';
import { tone } from './slots.mjs';

const { TOP, BACK, SCALE } = F, list = [];
let shown = true;
// done: a mesh with its own normals (and uv); raw: its points stay in the order they were made in (the tour moves them), smooth all over
const inOrder = (mesh) => { const { position, index } = mesh, normal = new Array(position.length).fill(0); for (let i = 0; i < index.length; i += 3) { const [a, b, c] = index.slice(i, i + 3).map((v) => position.slice(3 * v, 3 * v + 3)), n = cross(sub(b, a), sub(c, a)); for (const v of index.slice(i, i + 3)) for (let k = 0; k < 3; k++) normal[3 * v + k] += n[k]; } for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l; } return { position, normal, index }; };
export const put = (name, group, slot, mesh, { angle = 33, done = false, raw = false, at = [0, 0, 0] } = {}) => { list.push({ name, group, slot, at, visible: shown, mesh: raw ? inOrder(mesh) : done ? mesh : crease(tidy(mesh, 1e-4), angle) }); };
export const hide = (fn) => { shown = false; fn(); shown = true; };
const DOWN = [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
// A skin through closed rings of the same number of points, its two ends closed.
export function loft(rings) {
  const out = { position: [], index: [] }, m = rings[0].length;
  for (const r of rings) for (const p of r) out.position.push(...p);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; out.index.push(a, b, d, a, d, c); }
  for (const [end, flip] of [[0, true], [rings.length - 1, false]]) { const c = out.position.length / 3, mid = rings[end].reduce((s, p) => add(s, scale(p, 1 / m)), [0, 0, 0]); out.position.push(...mid); for (let j = 0; j < m; j++) { const a = end * m + j, b = end * m + (j + 1) % m; out.index.push(...(flip ? [c, b, a] : [c, a, b])); } }
  return out;
}

// ---- the body ----
{ const skin = body(); put('body', 'body', 'body', { position: skin.position, normal: skin.normal, uv: skin.uv, index: skin.index }, { done: true }); }
const RADIUS = 241, crown = (y) => -(y * y) / (2 * RADIUS); // the fingerboard's and frets' round
// ---- the neck ----
{
  const back = (x) => { const t = Math.min(1, Math.max(0, (x - 262) / (610 - 262))); return 23.4 - 2.9 * t; }; // how deep the neck is under the board's top
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const n = 22, ringAt = (x) => { // from the low side under the board, round the back
    const half = F.boardHalf(x), z0 = F.BOARD_TOP - 5 + Math.min(-0.02, crown(half) + 1.6), // (never up into the board it is glued to)
      heel = 1 - ease(244, 272, x), deep = back(x), points = [];
    for (let k = 0; k <= n; k++) { const a = Math.PI * k / n, c = Math.cos(a), s = Math.sin(a), roundY = half * Math.sign(c) * Math.abs(c) ** 0.82, roundZ = F.BOARD_TOP - 5 - (deep - 5) * s ** 0.78;
      // (the heel is square, its corners eased by 1.5 mm: down the side, round the corner, along the floor)
      const j = Math.min(k, n - k), e = 1.5, floor = F.POCKET_FLOOR, t = Math.PI / 2 * (j - 4) / 3, [across, boxZ] = j < 4 ? [half, F.BOARD_TOP - 5 - (F.BOARD_TOP - 5 - floor - e) * j / 4] : j <= 7 ? [half - e * (1 - Math.cos(t)), floor + e * (1 - Math.sin(t))] : [(half - e) * (1 - (j - 7) / 4), floor], boxY = across * (k <= n / 2 ? 1 : -1); points.push([x, roundY + (boxY - roundY) * heel, Math.min(z0, roundZ + (boxZ - roundZ) * heel)]); }
    return points; };
  const xs = [F.POCKET_END + 0.4, 200, 225, 240, 246, 252, 258, 264, 272, 285, 310, 360, 420, 480, 540, 600, 632, SCALE - 2];
  put('neck', 'neck', 'maple', loft(xs.map(ringAt)), { angle: 40 });
  // the head: a flat blade a little under the board, six keys in one line
  const [x0] = [SCALE], at = ([x, y]) => [x0 + x, y], edge = F.smooth([[-3, -21.4], [10, -21.6], [22, -23], [40, -27.4], [60, -32.6], [90, -38.4], [120, -41.6], [138, -43.6], [148, -47.4], [158, -52.2], [170, -53.8], [181, -49.4], [188, -39.5], [188, -27], [181, -15.5], [168, -7.6], [150, -1.2], [120, 7.4], [90, 16], [60, 24.4], [42, 29.4], [29, 31.6], [18, 30.4], [10, 26.4], [3, 22.6], [-3, 21.4]].map(at), 3);
  put('head', 'neck', 'maple', extrude(edge, [], F.HEAD_FACE - F.HEAD_THICK, F.HEAD_FACE, 1.6), { angle: 40 });
  // the round behind the nut, from the blade up to the board
  put('head_scarf', 'neck', 'maple', loft([[SCALE - 4, 0], [SCALE + 6, 0.1], [SCALE + 12, 0.45], [SCALE + 18, 0.85], [SCALE + 25, 1]].map(([x, t]) => { const top = F.BOARD_TOP - 5 + (F.HEAD_FACE - F.BOARD_TOP + 5) * t, half = 21.2 + 1.6 * t, low = F.HEAD_FACE - 13 + 2 * (1 - t); return [[x, half, top], [x, half, low + 6], [x, half * 0.8, low + 1], [x, 0, low - 1.6 * (1 - t)], [x, -half * 0.8, low + 1], [x, -half, low + 6], [x, -half, top]]; })), { angle: 50 });
  const m = 12, slab = (x) => { const h = F.boardHalf(x), topRow = Array.from({ length: m + 1 }, (unused, k) => { const y = h - 2 * h * k / m; return [x, y, F.BOARD_TOP + crown(y)]; }); return [...topRow.reverse(), [x, h, F.BOARD_TOP - 5], [x, -h, F.BOARD_TOP - 5]].reverse(); };
  put('fingerboard', 'neck', 'board', loft([F.BOARD_END, 260, 350, 450, 550, SCALE - 2.6].map(slab)), { angle: 24 });
  const wire = (x) => { const h = F.boardHalf(x) - 0.4, path = Array.from({ length: 9 }, (unused, k) => { const y = -h + 2 * h * k / 8; return [x, y, F.BOARD_TOP + crown(y) - 0.1]; }); return tube(path, 1, 6, { outline: [[1.25, 0], [0.8, 0.85], [0, 1.15], [-0.8, 0.85], [-1.25, 0]].map(([a, b]) => [a, -b]).reverse(), up: [1, 0, 0] }); };
  for (let k = 1; k <= F.FRETS; k++) put(`fret_${String(k).padStart(2, '0')}`, 'neck', 'nickel', wire(F.fretAt(k)), { angle: 50 });
  const dots = [3, 5, 7, 9, 12, 15, 17, 19, 21].flatMap((k) => { const x = (F.fretAt(k) + F.fretAt(k - 1)) / 2; return k === 12 ? [[x, 13], [x, -13]] : [[x, 0]]; });
  put('dots', 'neck', 'dot', join(dots.map(([x, y]) => place(cylinder(3.1, -0.4, 0.06, 20), [x, y, F.BOARD_TOP + crown(y)], [[1, 0, 0], [0, 1, -y / RADIUS], [0, y / RADIUS, 1]])))); // (they follow the board's round)
  put('nut', 'neck', 'bone', block([SCALE - 2.6, -21.3, F.BOARD_TOP - 5], [SCALE + 0.9, 21.3, F.NUT_Z + 0.5], 0, 0.5));
  // keys: post, washer, housing, shaft and button (one mesh on each side of the blade)
  const key = ([x, y], k) => { const out = F.stringY(0, SCALE) + 13.8 - 7.2 * k + 7.5, button = [x, out + 9, F.HEAD_FACE - F.HEAD_THICK - 6.5];
    return { posts: [move(ring(3.05, 5.4, 0, 1.4, 20, 0.4), [x, y, F.HEAD_FACE]), move(lathe([[0, -2], [3, -2], [3, 6], [2.4, 7.2], [2.4, 9], [3, 10.2], [3, 12.4], [2.4, 13], [0, 13]], 18), [x, y, F.HEAD_FACE])],
      back: [move(extrude(roundedRect(-9, -8, 9, 8, 3, 3), [], -11, 0, 1.4), [x, y, F.HEAD_FACE - F.HEAD_THICK]), place(cylinder(2.1, y + 7 - y, button[1] - y, 12), [x, y, button[2]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]), move(map(lathe([[0, -7.4], [3.4, -7], [4.6, -4], [4.6, 4], [3.4, 7], [0, 7.4]], 18), (p) => [p[0], p[2], p[1] * 0.62]), add(button, [0, 0, 0]))] }; };
  const keys = F.posts.map(key);
  put('posts', 'neck', 'chrome', join(keys.map((k) => k.posts))); put('keys', 'neck', 'chrome', join(keys.map((k) => k.back)));
}
const screw = (at, head = 5.4, long = 9, axes = undefined) => place(panScrew({ head, high: 1.7, shank: 2.6, long, segments: 18 }), at, axes);
// ---- the neck's plate and its four screws, from the back ----
put('neck_plate', 'neckScrews', 'mirror', place(extrude(roundedRect(178.5, -25.5, 240, 25.5, 4, 5), F.NECK_SCREWS.map(([x, y]) => circle(x, y, 2.6, 14)), 0, 1.6, 0.4), [0, 0, BACK], [[1, 0, 0], [0, 1, 0], [0, 0, -1]]).index.length ? map(extrude(roundedRect(178.5, -25.5, 240, 25.5, 4, 5), F.NECK_SCREWS.map(([x, y]) => circle(x, y, 2.6, 14)), 0, 1.6, 0.4), (p) => [p[0], p[1], BACK - 1.6 + p[2]]) : null);
F.NECK_SCREWS.forEach(([x, y], k) => put(`neck_screw_${k + 1}`, 'neckScrews', 'steel', place(panScrew({ head: 8, high: 2.6, shank: 4, long: 44, segments: 20 }), [x, y, BACK - 1.6], DOWN)));
// ---- the pickguard: white, black, white and the pearl on top (the sheet's edge is cut at a slant, so its layers show) ----
{
  const edge = F.GUARD, holes = [F.stadium([154.4, -26], [154.4, 26], 8.4, 8), ...F.GUARD_SCREWS.map(([x, y]) => circle(x, y, 1.6, 10))], low = edge.reduce((s, p, i) => { const q = edge[(i + 1) % edge.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? edge.slice().reverse() : edge;
  const layer = (from, to, a, b) => { const outer = inset(low, a), sheet = extrude(outer, holes, from, to); void b; return sheet; };
  put('guard_white', 'guard', 'ply', layer(TOP + 0.02, TOP + 1.1, 0)); put('guard_black', 'guard', 'plyDark', layer(TOP + 1.1, TOP + 1.55, 0.65)); put('guard', 'guard', 'pearl', layer(TOP + 1.55, TOP + 2.3, 1.05), { angle: 20 });
  put('guard_screws', 'guard', 'steel', join(F.GUARD_SCREWS.map(([x, y]) => screw([x, y, TOP + 2.3]))));
}
// ---- the neck pickup: a bright cover on its base, two small screws ----
put('neck_pickup', 'neckPickup', 'mirror', extrude(F.stadium([154.4, -26], [154.4, 26], 7.7, 9), [], TOP - 10, TOP + 6.2, 1.1), { angle: 30 });
put('neck_pickup_base', 'neckPickup', 'bobbin', extrude(F.stadium([154.4, -36], [154.4, 36], 7.4, 8), [], TOP - 12, TOP - 10));
put('neck_pickup_screws', 'neckPickup', 'steel', join([-38.4, 38.4].map((y) => screw([154.4, y, TOP + 2.3], 5.2, 16))));
// ---- the bridge: a plate with three raised sides, three brass barrels on height screws, each drawn back by a screw in a spring ----
const PICKUP = { a: [44.5, 25.2], b: [28.5, -25.6], r: 8.6 };
{
  const H = 10.4, t = 1.5, plate = roundedRect(-29, -37, 62, 37, [0.6, 0.6, 6, 6], 5), holes = [F.stadium(PICKUP.a, PICKUP.b, PICKUP.r + 1, 8), ...F.STRING_HOLES.map(([x, y]) => circle(x, y, 1.5, 12)), ...F.BRIDGE_SCREWS.map(([x, y]) => circle(x, y, 1.6, 10))];
  const loop = (d) => { const R = Math.max(0.5, 6 - d); return [[62, -37 + d], ...roundedRect(-29 + d, -37 + d, 62, 37 - d, [0, 0, R, R], 6).slice(1)].filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-6); };
  // (the raised sides: a strip round three sides, open to the neck)
  const outer = loop(0), inner = loop(t), way = (l) => { const k = l.findIndex((p) => p[0] === 62 && p[1] > 0), out = []; for (let i = 0; i < l.length; i++) out.push(l[(k + i) % l.length]); return out; };
  put('bridge', 'bridge', 'mirror', join(extrude(plate, holes, TOP + 0.02, TOP + t), extrude([...way(outer), ...way(inner).reverse()], [], TOP + 0.02, TOP + H, 0.35)), { angle: 28 });
  const BAR = [17.8, 0, -17.8], axisZ = F.SADDLE_Z - 4.1, along = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
  put('saddles', 'bridge', 'brass', join(BAR.map((y) => place(lathe([[0, -8.6], [3.6, -8.6], [4, -8.2], [4, 8.2], [3.6, 8.6], [0, 8.6]], 28), [0, y, axisZ], along))));
  put('saddle_screws', 'bridge', 'steel', join(BAR.flatMap((y) => [
    ...[-6, 6].map((d) => move(cylinder(1.45, TOP + t, axisZ + 4.4, 10), [0, y + d, 0])), // height
    place(cylinder(1.5, -28.5, 13, 10), [0, y, axisZ], [[0, 1, 0], [0, 0, 1], [1, 0, 0]]), place(panScrew({ head: 5.6, high: 2.2, shank: 3, long: 3, segments: 18 }), [-29, y, axisZ], [[0, 1, 0], [0, 0, -1], [-1, 0, 0]])])));
  const coil = (y) => tube(Array.from({ length: 91 }, (unused, k) => { const a = 2 * Math.PI * k / 10, x = -27.2 + 23 * k / 90; return [x, y + 2.35 * Math.cos(a), axisZ + 2.35 * Math.sin(a)]; }), 0.42, 5, { up: [1, 0, 0] });
  put('saddle_springs', 'bridge', 'steel', join(BAR.map(coil)), { angle: 60 });
  put('bridge_screws', 'bridge', 'steel', join(F.BRIDGE_SCREWS.map(([x, y]) => screw([x, y, TOP + t], 6, 15))));
  put('bridge_pickup', 'bridgePickup', 'bobbin', extrude(F.stadium(PICKUP.a, PICKUP.b, PICKUP.r, 9), [], TOP - 13, TOP + 6.4, 0.9), { angle: 30 });
  put('bridge_poles', 'bridgePickup', 'pole', join(Array.from({ length: 6 }, (unused, k) => { const y = F.stringY(k, 36), f = (y - PICKUP.b[1]) / (PICKUP.a[1] - PICKUP.b[1]); return move(cylinder(2.4, TOP + 5, TOP + 6.9, 18, 0.3), [PICKUP.b[0] + (PICKUP.a[0] - PICKUP.b[0]) * f, y, 0]); })));
  put('bridge_pickup_screws', 'bridgePickup', 'steel', join([[53, -4.6], [30.5, 23.8], [18.6, -15.6]].map(([x, y]) => screw([x, y, TOP + t], 5.4, 16))));
}
// ---- the controls on their plate: a lever switch and two knobs, their bodies under it ----
{
  const c = -92.5, slot = F.stadium([33, c], [47, c], 1.2, 5);
  put('control_plate', 'controls', 'mirror', extrude(F.stadium([58, c], [-72, c], 16, 14), [slot, circle(-2, c, 4, 16), circle(-62, c, 4, 16)], TOP + 0.02, TOP + 1.4, 0.3));
  put('control_screws', 'controls', 'steel', join([[66.5, c], [-81, c]].map(([x, y]) => screw([x, y, TOP + 1.4], 5.2, 12)), [[55, c], [25, c]].map(([x, y]) => screw([x, y, TOP + 1.4], 4.8, 8))));
  const tip = [30.5, c, TOP + 20], root = [40, c, TOP - 6];
  put('lever', 'controls', 'steel', tube([root, add(root, scale(sub(tip, root), 0.86))], 1, 4, { outline: [[1, 1.4], [-1, 1.4], [-1, -1.4], [1, -1.4]].map(([a, b]) => [a * 0.8, b]), up: [0, 1, 0] }));
  put('lever_tip', 'controls', 'bobbin', place(lathe([[0, -9], [3.4, -9], [4, -8.2], [4.4, 2], [4.4, 3.6], [3.6, 4.6], [0, 5]], 22), tip, frame(unit(sub(tip, root)))));
  const knob = [[0, 0], [9, 0], [9.4, 0.4], [9.4, 12.4], [9, 12.8], [8.4, 12.8], [8.4, 14], [7.6, 15.6], [4.6, 17.2], [0, 17.8]], ribs = (r) => (a) => r + 0.22 * Math.cos(a * 36);
  for (const [name, x] of [['volume', -2], ['tone', -62]]) {
    put(`knob_${name}`, 'controls', 'chrome', move(lathe(knob.slice(3), 40), [x, c, TOP + 3.2]), { angle: 40 }); put(`knurl_${name}`, 'controls', 'knurl', move(lathe([[8, 0], [ribs(9), 0], [ribs(9.4), 0.5], [ribs(9.4), 12.3], [8, 12.4]], 144), [x, c, TOP + 3.2]), { angle: 16 });
  }
  put('pots', 'controls', 'phenolic', join([-2, -62].map((x) => move(cylinder(11.6, TOP - 20, TOP - 10, 30, 1), [x, c, 0])), block([20, c - 7, TOP - 24], [58, c + 7, TOP - 20], 1), block([24, c - 1.5, TOP - 20], [54, c + 1.5, TOP - 0.4])));
  put('pot_shafts', 'controls', 'steel', join([-2, -62].map((x) => move(cylinder(3.6, TOP - 10, TOP + 3.4, 16), [x, c, 0]))));
}
// ---- the jack in the edge, the strap buttons, the strings' ferrules at the back ----
{
  const y = -161.6, out = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
  put('jack', 'jack', 'chrome', place(lathe([[4.8, -14], [10.4, -14], [10.4, 0.2], [12.6, 0.2], [12.9, 0.6], [12.3, 1.8], [8, 2.4], [6.8, 1], [4.8, 0.6]], 36), [-55, y, -1], out));
  put('jack_body', 'jack', 'bobbin', place(cylinder(4.8, -26, -0.6, 20), [-55, y, -1], out));
  const button = (at, axis) => place(lathe([[0, 0], [6.6, 0], [6.8, 0.6], [4, 3], [3.6, 6], [6.6, 9.6], [6.9, 10.6], [6, 11.6], [0, 12]], 24), at, frame(axis));
  put('strap_buttons', 'straps', 'chrome', join(button([-152, 0, 0], [-1, 0, 0]), button([253.6, 93.6, 0], [1, 0, 0])), { angle: 40 });
  put('ferrules', 'ferrules', 'steel', join(F.STRING_HOLES.map(([x, y0]) => place(lathe([[1.4, -8], [4.1, -8], [4.1, 0], [5, 0], [5, 0.5], [4.4, 1], [2.2, 1], [1.4, 0]], 20), [x, y0, BACK], DOWN))));
}
// ---- the wires, each a bundle through its own drilled way (which colour goes where is ours) ----
{
  const colours = { cream: tone('#e6dcc0'), dark: tone('#2a2c30'), red: tone('#a92a2c'), blue: tone('#2d4f8f') }, runs = [], ORDER = [];
  const run = (name, colour, points, r = 1.05) => { const smoothRun = through(points, 7), mesh = tube(smoothRun, r, 8); ORDER.push({ name, from: runs.reduce((s, m) => s + m.position.length / 3, 0), rings: smoothRun.length, sides: 8 }); runs.push({ ...mesh, color: Array.from({ length: mesh.position.length / 3 }, () => colours[colour]).flat() }); };
  const c = -92.5;
  for (const [d, colour] of [[-1.6, 'cream'], [1.6, 'dark']]) {
    run('bridge', colour, [[36, 4 + d, TOP - 14], [31 + d, -14, 6.4], [30 + d, -32, 5.2], [30 + d, -56, 5.2], [30 + d, -80, 5.2], [35 + d, c + 4, 3], [40, c + d, 0]]);
    run('neck', colour, [[154, 26 + d, 9.4], [146, 21.3 + d, 9.6], [137, 11.8 + d, 9.6], [127, 1.2 + d, 9.4], [118, -8.2 + d, 8.4], [100, -27.2 + d, 7.6], [88, -39.8 + d, 7.6], [70, -58.8 + d, 7.6], [52, -77.8 + d, 7], [44, c + 4 + d, 3], [38, c + d, 0]]);
    run('jack', colour === 'cream' ? 'red' : 'blue', [[-55 + d, -140, -1], [-55 + d, -124, -1], [-55 + d, -106, -2], [-50 + d, -97, -6], [-36, c + d, -9], [-18, c - 2 * d, -4], [-6 + d, c, 1]]);
  }
  put('wires', 'wires', 'wire', crease(join(runs), 60), { done: true }); void ORDER;
}
// ---- the strings: in at the back, up through the body, over the brass, along to the keys ----
export const STRING_RINGS = 46;
export const stringPath = (k) => { // the string's own line, thinly sampled where it is straight
  const y = (x) => F.stringY(k, x), [px, py] = F.posts[k], up = [[-15, y(-15), BACK + 6], [-15, y(-15), 0], [-15, y(-15), TOP], [-14.4, y(-14), TOP + 4], [-9, y(-9), F.SADDLE_Z - 4], [-3, y(-3), F.SADDLE_Z - 0.6]];
  const speak = Array.from({ length: 29 }, (unused, i) => { const x = SCALE * i / 28; return [x, y(x), F.SADDLE_Z + (F.NUT_Z - F.SADDLE_Z) * i / 28]; }), over = [[SCALE + 6, y(SCALE) + (py - y(SCALE)) * 0.1, F.NUT_Z - 1.6]], a0 = Math.atan2(-3.2, 0), wind = Array.from({ length: 10 }, (unused, i) => { const a = a0 + Math.PI * 2 * i / 7, z = F.HEAD_FACE + 9.4 - 0.4 * i; return [px + 3 * Math.cos(a), py + 3 * Math.sin(a), z]; });
  return [...up, ...speak, ...over, ...wind];
};
for (let k = 0; k < 6; k++) put(`string_${k + 1}`, 'strings', 'string', tube(stringPath(k), F.STRING_R[k], 6, { caps: false }), { raw: true });
const { making } = await import('./making.mjs'); hide(() => making(put));
export const parts = () => list;
