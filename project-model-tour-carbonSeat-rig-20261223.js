// How the carbon seat's tour moves its model (seven-tours-20261223): one place for every part from the tour's channels alone, so a seek lands
// on the same picture from either side. Two packages: the seat (the page's own model: the shell in two parts and its twenty layers) and
// the making (project-model-tour-package-20261223.js: the mould's blocks, their filling, cloth, laid layers, laminate, bag, trim line, offcuts,
// brush), which loads after the tour has started. Beside them three plain rests of the tour's own, so that nothing hangs in the air: a cradle
// under the upright mould, a small tube stand under it while the cloth goes on, and a pale board under the bag and the shell on its back.
//
// Lengths are millimetres in the seat's own axes: x across, y towards the back, z up; the floor is z = 0. "The work" is whatever is being
// made: mould, cloth, laminate and shell keep one place on one another and move together: `turn` degrees about x through CENTRE, then `lift` up.
import { fitPatches, layupAt, openedAt, patchNames, patchPlace, wideAt, writePatches } from './project-model-tour-carbon-patches-20261224.js';
export const MM = 0.00460888917225829; // model units to a millimetre
export const CENTRE = Object.freeze([0, 0, 308]);
const RELEASE = [0, Math.cos(20 * Math.PI / 180), -Math.sin(20 * Math.PI / 180)]; // from the mould out through the shell
const clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { const u = clamp01(v); return u * u * u * (u * (6 * u - 15) + 10); };
const soft = (a, b, v) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u, scaled = (p) => p.map((v) => v * MM);

// ---- the work's places: [turn, lift] ----
export const PLACE = Object.freeze({
  upright: [0, 0],          // the page's own pose
  cradle: [0, 50],          // the mould upright in its cradle
  stand: [110, 106.7],      // its back up, on the stand
  bag: [127.74, 9.4],       // its back up, the bag's rim level on the board
  back: [-49.5, -140.8],    // lying on its back on the board, as photographed
});
export const BOARD_TOP = 24;
const turned = ([x, y, z], degrees) => { const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x, c * y - s * z, s * y + c * z]; };
// Where a point of the seat (mm) is, for a place of the work.
export function placed(point, [turn, lift]) {
  const [x, y, z] = turned(point.map((v, k) => v - CENTRE[k]), turn);
  return [x + CENTRE[0], y + CENTRE[1], z + CENTRE[2] + lift];
}
const turnOf = (degrees) => [Math.sin(degrees * Math.PI / 360), 0, 0, Math.cos(degrees * Math.PI / 360)];

// ---- the bag: how far its lower film's rim lies under where it ends, every tenth of a second of the stored fall (measured on the stored
// poses, at the bag's turn). The film stays on the board; the work and the upper film come down on it by this much. ----
const RIM = [104.6, 105, 105.1, 103.1, 98.2, 91.2, 82.7, 72.9, 61.8, 51.3, 40.4, 29.2, 17.9, 6.5, -0.8, -2.8, -3.3, -4.4, -4.6, -4.7, -4.7, -4.6, -4.7, -4.8, -3.2, -2.5, -3, -2.5, -1.7, -1.5, -0.6, 0.9, 1.8, 2, 2.1, 2.1, 1.9, 1.4, 0.9, 0.6, 0.3, 0];
// (rising a little under its end, the film would dip through the board: there it lies still)
export const rimAt = (seconds) => { const at = Math.min(RIM.length - 1, Math.max(0, seconds * 10)), k = Math.min(RIM.length - 2, Math.floor(at)); return Math.max(0, mix(RIM[k], RIM[k + 1], at - k)); };
// (at the stored fall's own start the upper film is one smooth dome, which reads as blown plastic: it comes in as it is BAG_FROM seconds later, with its folds)
export const BAG_FROM = 0.3;
export const FALL = Object.freeze({ sides: 4.2, main: 4.4, bag: 4.13 - BAG_FROM });

// ---- the channels (all 0: the finished shell as the page has it) ----
// turn, lift: the work's place. open: the shell parted evenly into its layers. wide: opened wide into three, with two local patches between
// them. gone: 1 while the finished shell is away.
// close: the mould's blocks, 0 none to 1 all home. filled: how many seams are filled (16). draw: the mould drawn out, 0 in to 1 out.
// sides, main, bag: soft parts' clocks: 0 away, 0 to 1 coming in, then 1 + the seconds of their stored fall. sheet: 1 while the bag's
// lower film is on the board. hold: 1 while the work rides with the bag's lower film. crease follows the bag's clock. brush: its clock
// (BRUSH). lay: the layup's clock in seconds, layers 2 to 20 and the ten patches between them (LAYUP, in the patches' own file). body: 1 from
// when the layers are one laminate. cure: gloss to satin. trim: the light
// line, 0 to 3. off: the offcuts' clock, 0 to 8. cradle, stand, board: the rests, 0 away to 1 there. near: how closely the board is seen (0
// whole, 1 only round the work).
export const CHANNELS = Object.freeze(['turn', 'lift', 'open', 'wide', 'gone', 'close', 'filled', 'draw', 'sides', 'main', 'brush', 'lay', 'body', 'bag', 'sheet', 'hold', 'cure', 'trim', 'off', 'cradle', 'stand', 'board', 'near']);

// ---- the layers, opened (schematic: evenly spaced) ----
export const LAYER_GAP = 25;
const layerOffset = (k, open) => (k - 9.5) * LAYER_GAP * smooth(open);

// ---- the mould's blocks, in the order they are joined ----
const BLOCK_WAY = 150;
export function blockAt(order, close) {
  const start = 0.80 * (order - 1) / 17, u = clamp01((close - start) / 0.20);
  return { shown: soft(0, 0.45, u), away: BLOCK_WAY * (1 - smooth(u)) };
}

// ---- the brush: rows across the back, one brush wide each, the first at the top ----
// Points on the cloth (seat axes, mm) and the way out of it, along each row at -150 to 150 across; rows 48 mm apart along the weave.
const ROWS = [
  [880, [[150, 272.6, 571.5], [100, 280.9, 567.2], [50, 284.7, 564.9], [0, 285.5, 564.5]], [0.968, -0.25]],
  [832, [[150, 267.4, 523.6], [100, 269.2, 520.5], [50, 270.8, 519], [0, 272.1, 518.4]], [0.96, -0.28]],
  [784, [[150, 250.4, 478.5], [100, 253.9, 475.2], [50, 257.4, 473.2], [0, 260.2, 471.9]], [0.951, -0.308]],
  [736, [[150, 230.4, 434.5], [100, 235.8, 430.9], [50, 241, 428.2], [0, 244.3, 426.6]], [0.915, -0.4]],
  [688, [[150, 208.4, 391.6], [100, 218.4, 386.1], [50, 220.5, 384.8], [0, 221.4, 384.3]], [0.895, -0.445]],
];
const ACROSS = 128, ENTER = 0.7, STROKE = 0.62, LEAVE = 0.7, FOLLOW = 1.7, TOP = 1060, FOOT = -140;
export const BRUSH = Object.freeze({ rows: ROWS.length, enter: ENTER, stroke: STROKE, done: ENTER + ROWS.length * STROKE, end: ENTER + ROWS.length * STROKE + FOLLOW, reach: ACROSS });
const onRow = (row, x) => { // a point of the cloth along a row, and the way out of it
  const [, points, [ny, nz]] = ROWS[row], at = Math.min(2.999, Math.abs(x) / 50), k = 3 - Math.floor(at), u = at - Math.floor(at), a = points[k], b = points[k - 1];
  return { point: [x, mix(a[1], b[1], u), mix(a[2], b[2], u)], out: [0, ny, nz] };
};
// The brush at its clock: where its tip is, how its handle leans, how far the wet has come.
export function brushAt(clock) {
  if (clock <= 0) return { shown: 0, front: TOP + 60, stroke: null };
  const working = clamp01((clock - ENTER) / (ROWS.length * STROKE)) * ROWS.length, row = Math.min(ROWS.length - 1, Math.floor(working)), way = row % 2 ? -1 : 1;
  const along = working >= ROWS.length ? 1 : working - row, u = 0.5 - 0.5 * Math.cos(Math.PI * clamp01(along / 0.9)); // (the last tenth of a row steps down to the next)
  const x = way * ACROSS * (2 * u - 1), here = onRow(row, x), over = clock < ENTER + ROWS.length * STROKE && along > 0.9 && row < ROWS.length - 1 ? smooth((along - 0.9) / 0.1) : 0;
  const next = over ? onRow(row + 1, x) : null, point = next ? here.point.map((v, k) => mix(v, next.point[k], over)) : here.point, out = here.out;
  const lift = clock < ENTER ? 190 * (1 - smooth(clock / ENTER)) : clock > BRUSH.done ? 260 * smooth((clock - BRUSH.done) / LEAVE) : 0;
  const shown = clock < ENTER ? soft(0, 0.5 * ENTER, clock) : 1 - soft(0.35, 1, (clock - BRUSH.done) / LEAVE);
  // the front: the whole rows done; the row under way is wet up to the brush; after the brush the rest follows
  const top = ROWS[0][0], front = clock < ENTER ? TOP + 60 : clock < BRUSH.done ? (row === 0 ? mix(TOP + 60, top + 24, smooth(2.4 * along)) : top + 24 - 48 * row) : mix(top + 24 - 48 * ROWS.length, FOOT, smooth((clock - BRUSH.done) / FOLLOW));
  // (at the end of a row the wet runs on round the side to the cloth's hanging edge, before the next row counts the whole of this one as wet)
  const stroke = clock >= ENTER && clock < BRUSH.done ? [x + way * (6 + 320 * soft(0.72, 1, along)), way, row === 0 ? 72 : 48, 0] : null;
  // How far the handle leans back over its way: from one row to the next it passes through upright.
  const side = clock < ENTER || clock > BRUSH.done ? way : way * smooth(Math.min(1, row > 0 ? along / 0.26 : 1, row < ROWS.length - 1 ? (1 - along) / 0.26 : 1));
  return { shown, point: point.map((v, k) => v + out[k] * lift), out, way, side, lean: Math.cos(Math.PI * (clock < ENTER ? 0 : clamp01(along / 0.9))) * 0.12 + 0.62, front, stroke, wet: soft(0.3, 0.9, clock / ENTER) };
}

// ---- the offcuts, one after another ----
export const OFF_WAY = 230;
export function offcutAt(order, off) {
  const u = clamp01((off - 0.72 * (order - 1)) / 1.6);
  return { away: OFF_WAY * u * u * (3 - 2 * u) , left: 1 - soft(0.45, 1, u) };
}

// ---- plain solids for the rests (mm, in the world: they do not ride with the work) ----
function solid() {
  const position = [], index = [], color = [];
  const add = (points, faces, tone) => { const base = position.length / 3; for (const p of points) { position.push(...scaled(p)); color.push(...tone); } for (const f of faces) index.push(...f.map((i) => i + base)); };
  const sub = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  return {
    // a round tube from a to b, its ends rounded off by a small bevel
    tube(a, b, radius, tone, { bevel = 2, sides = 28 } = {}) {
      const d = unit(sub(b, a)), x = unit(cross(Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), y = cross(d, x), length = Math.hypot(...sub(b, a));
      const ring = (at, r) => Array.from({ length: sides }, (_, i) => { const w = 2 * Math.PI * i / sides, c = r * Math.cos(w), s = r * Math.sin(w); return a.map((v, k) => v + d[k] * at + x[k] * c + y[k] * s); });
      const band = (p, q) => { const faces = []; for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; faces.push([i, j, sides + i], [j, sides + j, sides + i]); } add([...p, ...q], faces, tone); };
      band(ring(bevel, radius), ring(length - bevel, radius)); band(ring(0, radius - bevel), ring(bevel, radius)); band(ring(length - bevel, radius), ring(length, radius - bevel));
      for (const [at, flip] of [[0, true], [length, false]]) add([a.map((v, k) => v + d[k] * at), ...ring(at, radius - bevel)], Array.from({ length: sides }, (_, i) => (flip ? [0, 1 + (i + 1) % sides, 1 + i] : [0, 1 + i, 1 + (i + 1) % sides])), tone);
    },
    // a flat plate: an outline (counter-clockwise, seen from +n) pushed along n, its edges broken by a small bevel
    plate(outline, at, way, bevel, tone) {
      const n = outline.length, area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), loop = area > 0 ? outline : [...outline].reverse();
      const inner = loop.map((p, i) => { const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], e = unit([b[0] - a[0], b[1] - a[1], 0]); return [p[0] - e[1] * bevel, p[1] + e[0] * bevel]; });
      const put = (points, h) => points.map((p) => at(p[0], p[1], h)), rings = [[inner, 0], [loop, bevel], [loop, way - bevel], [inner, way]];
      for (let r = 0; r < 3; r++) { const faces = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([i, j, n + i], [j, n + j, n + i]); } add([...put(...rings[r]), ...put(...rings[r + 1])], faces, tone); }
      const caps = earcut(inner); add(put(inner, 0), caps.map(([a, b, c]) => [a, c, b]), tone); add(put(inner, way), caps, tone);
    },
    done: () => ({ position: Float32Array.from(position), index: Uint32Array.from(index), color: Float32Array.from(color) }),
  };
}
// A simple outline (counter-clockwise) in triangles, one ear at a time.
function earcut(loop) {
  const left = loop.map((_, i) => i), out = [], cross = (a, b, c) => (loop[b][0] - loop[a][0]) * (loop[c][1] - loop[a][1]) - (loop[b][1] - loop[a][1]) * (loop[c][0] - loop[a][0]);
  while (left.length > 3) {
    let k = left.findIndex((b, i) => { const a = left[(i + left.length - 1) % left.length], c = left[(i + 1) % left.length]; if (cross(a, b, c) <= 1e-9) return false; return left.every((p) => p === a || p === b || p === c || !(cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0)); });
    if (k < 0) k = 0;
    out.push([left[(k + left.length - 1) % left.length], left[k], left[(k + 1) % left.length]]); left.splice(k, 1);
  }
  return [...out, left];
}
// The cradle: two pale plates cut to the underside of the upright mould (the lowest of it between 60 and 98 mm from its middle), and two dowels.
const UNDER = [[-228, 13.6], [-210, 13.4], [-190, 11.9], [-170, 10.7], [-150, 10.5], [-138, 10.7], [-128, 12.2], [-110, 17.5], [-90, 26.5], [-70, 39.4], [-50, 53.6], [-30, 71.4], [-10, 91.4], [10, 113.3], [30, 136.4], [50, 160.2], [70, 185.6], [88, 207]];
export const CRADLE = Object.freeze({ at: 97, thick: 15, clear: 1 });
function cradle() {
  const s = solid(), tone = [0.56, 0.47, 0.35], profile = UNDER.map(([y, z]) => [y, z + PLACE.cradle[1] - CRADLE.clear]);
  const outline = [[-228, 0], [-168, 0], [-150, 14], [20, 14], [38, 0], [94, 0], [94, profile.at(-1)[1] + 2], ...[...profile].reverse()];
  for (const x of [-CRADLE.at - 0, CRADLE.at - CRADLE.thick]) s.plate(outline, (u, v, h) => [x + h, u, v], CRADLE.thick, 1.2, tone);
  for (const [y, z] of [[-196, 30], [66, 60]]) s.tube([-CRADLE.at + 2, y, z], [CRADLE.at - 2, y, z], 9, [0.46, 0.36, 0.25], { bevel: 1 });
  return s.done();
}
// The stand: a dark tube frame with pale end caps, two short bars under the mould's hollow.
export const STAND = Object.freeze({ radius: 13, bars: [{ y: -270.6, top: 564.5, half: 62 }, { y: 109.4, top: 478.5, half: 62 }], foot: 150, splay: 46 });
function stand() {
  const s = solid(), dark = [0.085, 0.088, 0.095], cap = [0.66, 0.66, 0.65], { radius: r, bars, foot, splay } = STAND, z = (bar) => bar.top - r;
  for (const [i, bar] of bars.entries()) {
    s.tube([-bar.half, bar.y, z(bar)], [bar.half, bar.y, z(bar)], r, dark);
    for (const side of [-1, 1]) {
      const y = bar.y + (i ? splay : -splay), top = [side * (bar.half - r), bar.y, z(bar) - r * 0.6], end = [side * foot, y, 26], d = top.map((v, k) => v - end[k]), l = Math.hypot(...d);
      s.tube(end, top, r * 0.92, dark); s.tube(end.map((v, k) => v - d[k] / l * 24), end.map((v, k) => v + d[k] / l * 5), r + 2.5, cap, { bevel: 3 });
    }
  }
  s.tube([0, bars[0].y, z(bars[0])], [0, bars[1].y, z(bars[1])], r * 0.92, dark);
  // (a low tie on each side keeps the legs apart)
  for (const side of [-1, 1]) { const at = (i) => { const bar = bars[i], u = 0.62; return [side * mix(bar.half - r, foot, u), bar.y + (i ? splay : -splay) * u, mix(z(bar), 26, u)]; }; s.tube(at(0), at(1), r * 0.72, dark); }
  return s.done();
}
export const BOARD = Object.freeze({ x: 520, y: [-625, 655], corner: 38 });
function board() {
  const s = solid(), { x, y: [y0, y1], corner: c } = BOARD, outline = [];
  for (const [cx, cy, from] of [[x - c, y1 - c, 0], [-x + c, y1 - c, 90], [-x + c, y0 + c, 180], [x - c, y0 + c, 270]]) for (let i = 0; i <= 8; i++) { const a = (from + 90 * i / 8) * Math.PI / 180; outline.push([cx + c * Math.cos(a), cy + c * Math.sin(a)]); }
  s.plate(outline, (u, v, h) => [u, v, h], BOARD_TOP, 2, [0.80, 0.785, 0.755]);
  return s.done();
}

// ---- the poses ----
const PIECES = Object.freeze({ 'Cloth, right side pieces': ['sides', 'right'], 'Cloth, left side pieces': ['sides', 'left'], 'Cloth, main sheet': ['main', 'main'], 'Bag film, over the back': ['bag', 'film'], 'Bag film, under the mould': ['bag', 'under'] });
const KIND = Object.freeze({ 'mould blocks': 'mould', 'mould seams': 'mould', 'mould putty': 'mould' });
const still = (position, quaternion = [0, 0, 0, 1]) => ({ position, quaternion });
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });

export const RIG = Object.freeze({
  // (the shell's see-through copies and the rests' own finishes are made and linked in the browser's idle time once the tour has started: the shell fades at the start of `mold`)
  precompile: true, deferParts: true,
  channels: CHANNELS,
  prepare(manifest) { return { seat: new Map(manifest.nodes.map((node) => [node.name, { ...node, at: node.transform.position.map((v) => v / MM) }])) }; },
  // (assets: what of the making is live, from the renderer; without a browser there is none and everything is there. Until it is live, late or never, the finished
  // shell stands where the page has it, alone: `alone`. The making's own stand-ins keep the full pose: from it the renderer learns what it is waiting for.)
  pose(state, { channels = {}, assets = null } = {}) {
    const pose = RIG.posed(channels); if (!assets || assets.has(FILE)) return pose;
    return { ...pose, alone: RIG.posed({ open: channels.open, wide: channels.wide }), key: `${pose.key}|alone` };
  },
  posed(c) {
    const layup = c.lay > 0 ? layupAt(c.lay) : null, bagging = BAG_FROM + Math.max(0, (c.bag || 0) - 1), rise = rimAt(bagging) * (c.hold || 0), brush = brushAt(c.brush || 0);
    return { ...c, wide: smooth(c.wide || 0), layup, work: [c.turn || 0, (c.lift || 0) + rise], film: [PLACE.bag[0], PLACE.bag[1] + rimAt(bagging)], bagging, wetting: brush, shell: !c.open && !(c.wide > 0) && (!(c.gone > 0.999) || c.off > 0), laid: Boolean(layup?.plies(2).landed),
      key: CHANNELS.map((name) => (c[name] || 0).toFixed(5)).join() };
  },
  transform(state, whole, part) {
    const { name, group } = part, spec = part.spec || null, own = state.seat.get(name), pose = whole.alone && !part.stub ? whole.alone : whole;
    const ride = (offset = [0, 0, 0], more = {}, work = pose.work, drop = 0) => { const p = placed(offset, work); return { position: scaled([p[0], p[1], p[2] + drop]), quaternion: turnOf(work[0]), ...more }; };
    if (own) {
      if (group === 'layers' || group === 'patches') { // (a patch keeps between its two layers)
        const piece = group === 'patches', order = Number(name.slice(6, 8)), apart = pose.wide > 0 ? wideAt(order, pose.wide, piece) : null, by = layerOffset(piece ? openedAt(order) : order - 1, pose.open || 0);
        if (pose.wide > 0) return apart ? ride(own.at.map((v, i) => v + apart[i]), { visible: true }) : AWAY;
        return ride(own.at.map((v, i) => v + RELEASE[i] * by), { visible: (pose.open || 0) > 0 });
      }
      return ride([0, 0, 0], { visible: Boolean(pose.shell) }, pose.work, pose.gone > 0 && !(pose.off > 0) ? 230 * smooth(pose.gone) : 0);
    }
    if (name === 'tour-cradle' || name === 'tour-stand' || name === 'tour-board') {
      const there = pose[name.slice(5)] || 0;
      if (name === 'tour-board') return { ...still([0, 0, 0]), visible: there > 0, fade: { focus: scaled([0, 20, BOARD_TOP]), near: mix(2000, 240, pose.near || 0) * MM, far: mix(2600, 600, pose.near || 0) * MM, presence: there } };
      return { ...still(scaled([0, 0, -34 * (1 - smooth(there))])), visible: there > 0, opacity: there };
    }
    if (!spec) return null;
    if (KIND[group] === 'mould') {
      if (!(pose.close > 0) || pose.draw >= 1) return AWAY;
      const out = pose.draw > 0 ? 560 * smooth(pose.draw) : 0, way = RELEASE.map((v) => -v * out), opacity = 1 - soft(0.84, 1, pose.draw || 0);
      if (group === 'mould blocks') { const { shown, away } = blockAt(spec.order, pose.close); return ride(way.map((v, i) => v + spec.apart[i] * away), { visible: shown > 0, opacity: Math.min(shown, opacity) }); }
      if (group === 'mould seams') return ride(way, { visible: pose.close >= 1, opacity });
      return ride(way, { visible: (pose.filled || 0) > 0, opacity });
    }
    if (PIECES[name]) {
      const [clock] = PIECES[name], at = pose[clock] || 0, film = clock === 'bag', lower = name === 'Bag film, under the mould';
      // (the lower film lies on the board while the board is there; it comes and goes with `sheet`)
      const shown = lower ? pose.sheet || 0 : soft(0, 0.85, at), drop = at < 1 && !lower ? (film ? 100 * (1 - at * at) : 80 * (1 - smooth(at))) : 0;
      if (!(shown > 0) || (!film && (pose.laid || !(at > 0)))) return AWAY;
      return ride([0, 0, 0], { visible: true, opacity: shown }, film ? pose.film : pose.work, drop);
    }
    if (group === 'laid layers') {
      if (!pose.layup || pose.body > 0) return AWAY;
      const { shown, up } = spec.order === 1 ? { shown: pose.laid ? 1 : 0, up: 0 } : pose.layup.plies(spec.order);
      return shown > 0 ? ride(spec.at, { visible: true, opacity: shown }, pose.work, up) : AWAY;
    }
    if (group === 'laid patches') {
      const patch = pose.layup?.patch; if (patch?.order !== spec.order || !(patch.shown > 0) || pose.body > 0) return AWAY;
      const { offset, quaternion } = patchPlace(patch); return ride(offset, { quaternion: times(turnOf(pose.work[0]), quaternion), visible: true, opacity: patch.shown });
    }
    if (group === 'laminate') return pose.body > 0 && !(pose.off > 0) ? ride([0, 0, 0], { visible: true }) : AWAY;
    if (group === 'offcuts') { if (!(pose.off > 0)) return AWAY; const { away, left } = offcutAt(spec.order, pose.off); return left > 0 ? ride(spec.apart.map((v) => v * away), { visible: true, opacity: left }) : AWAY; }
    if (group === 'trim line') return pose.trim > 0 ? ride([0, 0, 0], { visible: true, opacity: 1 - soft(0.2, 1.4, pose.off - (name === 'Trim line, edge' ? 0 : 3.6)) }) : AWAY;
    if (group === 'brush') {
      const b = pose.layup ? pose.layup.brush : pose.wetting; if (!(b?.shown > 0)) return AWAY;
      // the handle leans back over the way it goes; the flat of the brush faces along the row
      const handle = unit([b.side * Math.sin(b.lean) * -1, b.out[1] * Math.cos(b.lean), b.out[2] * Math.cos(b.lean)]), across = unit(crossed(handle, [b.way, 0, 0])), flat = crossed(across, handle), own = basisTurn(across, handle, flat), whole = times(turnOf(pose.work[0]), own);
      return { position: scaled(placed(b.point.map((v, i) => v + b.out[i] * 3.6), pose.work)), quaternion: whole, visible: true, opacity: b.shown };
    }
    return AWAY;
  },
  carry(state, pose, group, point, name) { const at = RIG.transform(state, pose, { name, group }); if (!at) return point; const p = rotated(at.quaternion, point); return p.map((v, i) => v + at.position[i]); },
  // The brush's tip, for a camera that keeps by it.
  points: { brush: (state, pose) => scaled(placed(pose.wetting.point || onRow(2, 0).point, pose.work)) },
  procedural: Object.freeze([
    Object.freeze({ name: 'tour-cradle', group: 'rest', dissolve: true, unlined: true, material: Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.78 }), build: cradle }),
    Object.freeze({ name: 'tour-stand', group: 'rest', dissolve: true, unlined: true, material: Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.42, metalness: 0.15 }), build: stand }),
    Object.freeze({ name: 'tour-board', group: 'rest', unlined: true, material: Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.86, machine: true }), build: board }),
  ]),
  unframed: Object.freeze(['tour-board']),
});
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, crossed = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const rotated = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
// The turn that takes x, y, z to three directions square to one another.
function basisTurn(X, Y, Z) {
  const [a, d, g] = X, [b, e, h] = Y, [c, f, i] = Z, t = a + e + i;
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); return [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; }
  if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; }
  if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; }
  const s = 2 * Math.sqrt(1 + i - a - e); return [(c + g) / s, (f + h) / s, s / 4, (d - b) / s];
}

// ---- the making's package: which of its parts the tour uses, and what is written into them before a picture ----
const FILE = 'making';
let making = null; // (the package as read: its slots' controls and its stored poses)
export const LEAVING = ['Shell, lower part', 'Shell, upper part'];
const TWILLS = ['Carbon twill, dry: cloth, right side pieces', 'Carbon twill, dry: cloth, left side pieces', 'Carbon twill, dry: cloth, main sheet'];
let written = '';
function write(channels, pose) {
  if (!making) return null;
  const key = `${pose.key}`; if (key === written) return null; written = key;
  const { wetting, bagging } = pose, crease = soft(2.2, 3.6, bagging), stroke = wetting.stroke || [0, 1, 0, 0];
  for (const slot of TWILLS) { const own = making.controls(slot); own.wet.value.set(0, -1, -wetting.front, 7); own.stroke.value.fromArray(stroke); if (own.lap) own.lap.value = soft(1.4, 2.2, (pose.main || 0) - 1); }
  for (const slot of ['Carbon twill, laminate', 'Carbon twill, loose threads']) making.controls(slot).cure.value = pose.cure || 0;
  making.controls('Putty').run.value = pose.filled || 0; making.controls('Trim line').run.value = pose.trim || 0; making.controls('Bristles').wetTip.value = wetting.wet || 0;
  for (const slot of ['Clear film: over the back', 'Clear film: under the mould']) making.controls(slot).crease.value = crease;
  if (pose.layup) writePatches(making, pose.layup);
  if (!pose.laid) { if (pose.sides > 0) for (const side of ['right', 'left']) making.set(side, pose.sides - 1); if (pose.main > 0) making.set('main', pose.main - 1); }
  if (pose.bag > 0 || pose.sheet > 0) for (const skin of ['film', 'under']) making.set(skin, bagging);
  return null;
}
// The parts by the package's own names, in its own order, each with the way in which it leaves without touching what is still there (the
// manifest's `order` and `apart`; the first block has none there, and four would go through the cradle that way: these are set down from above).
export const BLOCKS = Object.freeze([
  ['front pan', [0, 0, 1]],
  ['rear pan', [0, 0.51, 0.86]],
  ['right hip, front', [0.732, -0.669, 0.126]],
  ['left hip, front', [-0.652, -0.751, 0.106]],
  ['right hip, rear', [0.832, 0.452, -0.323]],
  ['left hip, rear', [-0.833, 0.45, -0.322]],
  ['right waist', [0.01, -0.14, 0.99]],
  ['left waist', [-0.1, 0.54, 0.836]],
  ['left back, lower', [-0.575, 0.261, 0.775]],
  ['right back, lower', [0.21, 0.37, 0.905]],
  ['right back, middle', [-0.555, 0.594, 0.582]],
  ['left back, middle', [-0.157, 0.933, -0.324]],
  ['right back, upper', [0.625, 0.26, 0.736]],
  ['left back, upper', [-0.136, 0.952, -0.273]],
  ['right shoulder, lower', [0.856, 0.035, 0.516]],
  ['left shoulder, lower', [-0.919, 0.009, 0.394]],
  ['right shoulder, upper', [0.962, 0.272, -0.031]],
  ['left shoulder, upper', [-0.961, 0.276, -0.034]],
]);
export const OFFCUTS = Object.freeze([
  ['right side', [0, -0.775, 0.632]],
  ['left side', [0, -0.775, 0.632]],
  ['right hip', [0.312, -0.674, 0.669]],
  ['left hip', [-0.452, -0.652, 0.609]],
  ['top', [-0.003, -0.306, 0.952]],
  ['front', [0.003, -0.832, -0.554]],
  ['right window', [0.97, -0.18, 0.16]],
  ['left window', [-0.97, -0.18, 0.16]],
]);
export const SEAMS = Object.freeze(['pan', 'rear pan', 'waist', 'neck', 'chest', 'centre', 'right hip root', 'right hip', 'right hip, back', 'right wing', 'right shoulder', 'left hip root', 'left hip', 'left hip, back', 'left wing', 'left shoulder']);

// The trim line lies on the back's skin; the shell is cut lying on its back, seen from the driver's side: the same line again, through the wall.
const WALL = 5, SKIN = 0.6;
function bothSides(geometry) {
  const { position, normal } = geometry.attributes, n = position.count, index = geometry.index.array, more = Uint32Array.from({ length: 2 * index.length }, (_, i) => (i < index.length ? index[i] : n + index[i - index.length + [0, 1, -1][i % 3]]));
  for (const [name, own] of Object.entries(geometry.attributes)) {
    const size = own.itemSize, array = new own.array.constructor(2 * own.array.length); array.set(own.array); array.set(own.array, own.array.length);
    if (name === 'position') for (let i = 0; i < 3 * n; i++) array[3 * n + i] -= normal.array[i] * (WALL + 2 * SKIN) * MM;
    if (name === 'normal') for (let i = 0; i < 3 * n; i++) array[3 * n + i] *= -1;
    geometry.setAttribute(name, new own.constructor(array, size, own.normalized));
  }
  geometry.setIndex(new geometry.index.constructor(more, 1)); geometry.setDrawRange(0, more.length); geometry.boundingSphere = geometry.boundingBox = null;
}

const named = (group, material, more = {}) => (node, rest = {}) => ({ file: FILE, node, name: node, group, nodes: write, material, ...more, ...rest });
const block = named('mould blocks', {}), putty = named('mould putty', {}, { dissolve: true, cast: false }), layer = named('laid layers', {}), cloth = named('cloth', {}), film = named('bag film', {}, { shadow: false }), offcut = named('offcuts', {}), line = named('trim line', {}, { shadow: false });
const LAYER_STEP = 0.25; // a twentieth of the 5 mm wall
export const ASSETS = Object.freeze({
  // (a step chosen before the package is here waits for it that long, once; played on without it, the package goes on the stage with the next step)
  base: '', wait: 7000, between: true,
  files: { [FILE]: { file: 'assets/studio-motion/carbon-seat-20261223/making.bb484d7de523afdc.json', reader: async (options) => { const { readPackage } = await import('./project-model-tour-package-20261223.js'); const read = await readPackage(options); await fitPatches(read); making = read; written = ''; const { scene, steps } = making; steps.push(['the trim line on both sides', () => { for (const { name, children } of scene.children) if (name.startsWith('Trim line')) for (const { geometry } of children) bothSides(geometry); }]); return making; } } },
  sets: [[FILE]],
  parts: [
    ...BLOCKS.map(([node, apart], k) => block(`Block, ${node}`, { order: k + 1, apart })), named('mould seams', {}, { dissolve: true, cast: false })('Open seams'), ...SEAMS.map((node) => putty(`Putty, ${node}`)),
    ...['Cloth, right side pieces', 'Cloth, left side pieces', 'Cloth, main sheet'].map((node) => cloth(node)),
    ...Array.from({ length: 20 }, (_, k) => layer(`Laid layer ${String(k + 1).padStart(2, '0')} of 20`, { order: k + 1, at: RELEASE.map((v) => v * LAYER_STEP * k), fades: k > 0 })),
    ...patchNames(true).map((node, k) => named('laid patches', {})(node, { order: k + 1 })),
    named('laminate', {}, { fades: false })('Laminate, untrimmed'),
    ...OFFCUTS.map(([node, apart], k) => offcut(`Offcut, ${node}`, { order: k + 1, apart })), ...['Trim line, edge', 'Trim line, right window', 'Trim line, left window'].map((node) => line(node)),
    named('brush', {})('Flat brush'),
    // (the lower film first: of two see-through skins in the same place in the order the first made is drawn first)
    film('Bag film, under the mould'), film('Bag film, over the back'),
  ],
});
