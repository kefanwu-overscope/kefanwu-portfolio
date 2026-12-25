// The six-point harness as it lies over the pads: buckle, latch plates, belts with their slides and adjusters, the coarse pads under the lap
// belts, and the two lugs beside the seat. Used by parts.mjs, which gives it the seat's places. Everything here is in the back's coordinates, mm.
// Read from photographs by eye; how the belts lie is schematic (README.md). No lettering, no labels.
import { add, box, circle, creased, cross, dot, empty, hexagon, join, lathe, minus, polar, prism, put, rectangle, rounded, roundOff, scale, solid, spun, tube, unit, vertex } from './solids.mjs';
import { laid, strap } from './soft.mjs';

const WEB = 'Belt, blue webbing', STITCH = 'Belt stitching, light blue', BLACK = 'Adjuster, black steel', X = [1, 0, 0], UP = [0, 0, 1];
const LAYER = 2.45; // how far a belt's middle is from the middle of the bar it goes round
const GATHER = 0.65; // how narrow a belt is drawn together where it goes round a latch plate's bar
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

// ---- a slide's three bars and the belt through them ----
// at: the middle of the middle bar; d: across the bars; n: toward the driver; t: half of how thick the bars are. The belt goes over the middle
// bar and through both openings (`go`); its other end is sewn round the middle bar below it (`back`). `aslant`: how far each goes sideways
// (along x, as a share of its way along d). Its cross lines stay along the bars all the way through (`hold`, see `laid`).
const MID = 2.6, FIRST = 1.15, SECOND = 1.75; // the middle bar's half length; the first layer's and the second's distance from it
export const heightOf = (t) => t + FIRST + SECOND + 0.8; // from the middle of the bars to the outside of two layers
function weave({ at, d, n, t, over = false, aslant = [0, 0], wide = 0.96 }) {
  const k = t + FIRST, x = cross(d, n); let side = aslant[0]; const p = (a, h) => ({ at: add(at, add(add(scale(d, a), scale(x, side * a)), scale(n, h))), x, wide, hold: Math.hypot(1, side) }), go = [...(over ? [p(26, k * 0.5), p(14.6, k + 0.1), p(9.8, k * 0.75), p(6.9, 1.1)] : [p(26, -k * 1.1), p(19, -k * 1.15), p(13, -k * 1.1), p(9.4, -k * 0.85), p(6.9, 0)]), p(4.4, k + 1.05), p(0, k + SECOND), p(-4.4, k + 1.05), p(-6.4, 0), p(-8.8, -k * 0.8), p(-15, -k), p(-24, -k)];
  side = aslant[1];
  return { go, back: [p(-24, -k - SECOND), p(-15, -k - SECOND), p(-8.4, -k - 1.35), p(-3.2, -k), p(0, -k), p(2.7, -k * 0.75), p(3.75, 0), p(2.7, k * 0.75), p(0, k), p(-2.7, k * 0.75), p(-3.75, 0.2)] };
}
const slide = () => solid(prism(rectangle(-35.5, -19, 35.5, 19, 9, 10), [rectangle(-27, -12.2, 27, -MID, 2.4, 22), rectangle(-27, MID, 27, 12.2, 2.4, 22)], -2.1, 2.1, { soften: 1.2 }));
// The adjuster on a shoulder belt: a thinner pressed frame, its two sides turned up and rounded.
const frame = () => join(solid(prism(rectangle(-34.4, -16.6, 34.4, 16.6, 6, 12), [rectangle(-30, -11.4, 30, -MID, 1.6, 30), rectangle(-30, MID, 30, 11.4, 1.6, 30)], -1.3, 1.3, { soften: 0.6 })), ...[1, -1].map((s) => put(solid(prism(rounded([[-19, -2.6, 2.5], [19, -2.6, 2.5], [17, 6.4, 5], [-13, 6.4, 5]], 15), [], -1.5, 1.5, { soften: 0.7 })), { origin: [s * 33, 0, 0], x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] })));

// ---- the buckle: a black body with an arm between two latches, and on it a tall round knob with two scooped grips ----
const LATCHES = { shoulder: 46, lap: 96, sub: 147 }; // each belt's way out of the buckle, degrees from straight up
function body() {
  const arms = [0, 71, 122, 180, 238, 289], outline = Array.from({ length: 120 }, (unused, k) => { const a = 3 * k, off = Math.min(...arms.map((b) => Math.abs(((a - b + 540) % 360) - 180))), r = 26.4 + 3.6 * smooth(1.5 - off / 11); return polar(r, 90 - a); });
  return join(solid(prism(outline, [], -8, 4.5, { soften: [1.4, 1.2] })));
}
function knob() {
  const R = 23, FOOT = 4.52, TOP = 24, EDGE = 2.6, turns = 180, mesh = empty(), grip = { r: R + 1.6, up: TOP + 3.2, a: 12.6, b: 11.4, c: 13.4 };
  const plain = (r) => (r < R - EDGE ? TOP : TOP - EDGE + Math.sqrt(Math.max(0, EDGE * EDGE - (r - R + EDGE) ** 2))), scoop = (x, y) => { const k = 1 - ((Math.abs(y) - grip.r) / grip.a) ** 2 - (x / grip.b) ** 2; return k > 0 ? grip.up - grip.c * Math.sqrt(k) : Infinity; };
  const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)], rows = [];
  for (let k = 0; k < turns; k++) {
    // from the middle out to where a grip begins (or to the rim), over the grip, and down the side
    const a = 2 * Math.PI * k / turns; let edge = R; for (let r = 4; r < R; r += 0.05) if (scoop(...at(r, a)) < plain(r)) { edge = r; break; }
    const row = [[0, 0, TOP]]; for (let i = 1; i <= 14; i++) { const r = edge * (i < 9 ? i / 9 * (1 - EDGE / R) : 1 - EDGE / R * (1 - (i - 8) / 6)); row.push([...at(r, a), i === 14 && edge < R ? plain(edge) : plain(r)]); }
    for (let i = 1; i <= 8; i++) { const r = edge + (R - edge) * i / 8, q = at(r, a); row.push([...q, Math.min(plain(r), scoop(...q))]); }
    const rim = row.at(-1)[2]; for (let i = 1; i <= 5; i++) row.push([...at(R + 0.5 * i / 5, a), rim + (FOOT - rim) * i / 5]); row.push([0, 0, FOOT]); rows.push(row);
  }
  const ids = rows.map((row) => row.map((p) => vertex(mesh, p, UP)));
  ids.forEach((row, k) => { const next = ids[(k + 1) % turns]; for (let i = 0; i + 1 < row.length; i++) for (const t of [[row[i], row[i + 1], next[i + 1]], [row[i], next[i + 1], next[i]]]) if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) mesh.index.push(...t); });
  return join(creased(mesh, 24), lathe([[0, TOP + 0.02], [8.4, TOP + 0.02], [8.4, TOP + 0.35], [8.1, TOP + 0.6], [0, TOP + 0.6]], 48));
}
function latch() { // tongue, shoulders, slot: a short, rounded plate
  const outline = rounded([[-8.5, 27.2], [8.5, 27.2], [8.5, 33.4, 5], [17.4, 39.2, 4], [20.6, 45.6, 6], [20.6, 57.9, 8], [-20.6, 57.9, 8], [-20.6, 45.6, 6], [-17.4, 39.2, 4], [-8.5, 33.4, 5]], 10), plate = solid(prism(outline, [rectangle(-17, 41.9, 17, 51.2, 4, 18)], -1.4, 1.4, { soften: 0.8 })), P = plate.position;
  return { ...plate, uv: Array.from({ length: P.length / 3 }, (unused, i) => [P[3 * i], P[3 * i + 1]]).flat() };
}
const BAR = 52.8; // from the buckle's middle to the middle of the turn a belt makes round its latch plate's bar

export function harness({ spot, ways, FACE, LIE, BACK_TOP, PAN_TOP, TUBE, UPPER, CROSS, RAIL, LUG, pipe, cutEnd }) {
  const out = [], pan = (u, v, w) => spot('pan', [u, v, w]), [, panV, panW] = ways('pan'), tilt = 14 * Math.PI / 180;
  // the buckle's own ways: it hangs over the hollow between the two pads, nearer to the back
  const FAN = { x: X, y: [0, Math.cos(tilt), -Math.sin(tilt)], z: [0, Math.sin(tilt), Math.cos(tilt)] }, HUB = [0, -36, 42];
  const local = ([x, y, z]) => add(HUB, add(add(scale(FAN.x, x), scale(FAN.y, y)), scale(FAN.z, z))), inHub = (mesh, degrees = 0) => put(spun(mesh, UP, -degrees), { origin: HUB, x: FAN.x, y: FAN.y, z: FAN.z });
  const sides = [['left', 1], ['right', -1]], part = (name, group, slot, mesh) => out.push({ name, group, slot, mesh });
  part('Buckle', 'buckle', 'Buckle, black', inHub(body())); part('Buckle knob', 'buckle', 'Buckle, black', inHub(knob(), 14));
  const plate = latch(); for (const belt of Object.keys(LATCHES)) for (const [n, s] of sides) part(`Latch plate, ${belt}, ${n}`, `belt-${belt}-${n}`, 'Latch plate, bright steel', inHub(plate, s * LATCHES[belt]));

  // a belt's end at the buckle: sewn back on itself round the latch plate's bar, drawn together there and full width again a little on;
  // `face`: the way its upper face looks by the end of that (the pan comes up to the belts under the driver). It turns there about the car's
  // cross axis, as a flat band does over a straight edge: no pull to either side.
  const start = (kind, s, face = FAN.z) => {
    const a = s * LATCHES[kind] * Math.PI / 180, way = add(scale(FAN.x, Math.sin(a)), scale(FAN.y, Math.cos(a))), side = add(scale(FAN.x, Math.cos(a)), scale(FAN.y, -Math.sin(a))), at = local([BAR * Math.sin(a), BAR * Math.cos(a), 0]);
    const wide = (d) => GATHER + (1 - GATHER) * smooth((d - 5) / 21), about = Math.atan2(face[2], face[1]) - Math.atan2(FAN.z[2], FAN.z[1]), frame = (d) => { const r = about * smooth((d - 4) / 26), c = Math.cos(r), q = Math.sin(r), round = ([x, y, z]) => [x, c * y - q * z, q * y + c * z], n = round(FAN.z), w = round(way); return { n, w, x: cross(w, n) }; };
    const point = (d, h) => { let p = at; if (d <= 4) p = add(at, scale(way, d)); else { p = add(at, scale(way, 4)); const steps = Math.ceil(d - 4); for (let k = 0; k < steps; k++) p = add(p, scale(frame(4 + (k + 0.5) * (d - 4) / steps).w, (d - 4) / steps)); } const { n, x } = frame(d); return { at: add(p, scale(n, h)), x, wide: wide(d) }; };
    return { way, side, point, rows: [point(30, -1.1), point(22, -1.75), point(12, -LAYER), point(4, -LAYER), point(0.5, -LAYER), point(-1.75, -1.75), point(-LAYER, 0), point(-1.75, 1.75), point(0.5, LAYER), point(4, LAYER), point(12, 1.9), point(22, 0.6)] };
  };
  // the seam near the buckle: two zigzags through both layers, lying on the belt's upper face
  const seam = (rows, from, to) => { const lines = []; let long = 0; const at = rows.map((row, k) => (k ? long += Math.hypot(...minus(row.at, rows[k - 1].at)) : 0)), on = (d, x) => { let k = 1; while (k < rows.length - 1 && at[k] < d) k++; const t = (d - at[k - 1]) / (at[k] - at[k - 1]), mix = (a, b) => add(scale(a, 1 - t), scale(b, t)); return add(add(mix(rows[k - 1].at, rows[k].at), scale(mix(rows[k - 1].x, rows[k].x), x * ((rows[k - 1].wide ?? 1) * (1 - t) + (rows[k].wide ?? 1) * t))), scale(mix(rows[k - 1].y, rows[k].y), -0.85)); };
    for (const phase of [0, 1]) lines.push(tube(Array.from({ length: 65 }, (unused, i) => { const k = Math.min(15, Math.floor(i / 4)), t = (i - 4 * k) / 4, [a, b] = (k + phase) % 2 ? [from, to] : [to, from]; return on(a + (b - a) * t, -18.5 + 2.31 * (k + t)); }), 0.32, 5)); return join(...lines); };
  const belt = (name, n, group, points, step = 4.5) => { const rows = laid(points, step); part(`${name}, ${n}`, group, WEB, strap(rows, { folds: points[0].wide ? 3 : 0, out: -1 })); if (points[0].wide) part(`Seam, ${name.toLowerCase()}, ${n}`, group, STITCH, seam(rows, 59, 80)); return rows; };
  const free = (...list) => list.map((at) => ({ at }));

  for (const [n, s] of sides) {
    { // shoulder: up from the buckle to the adjuster; from there the upper belt goes over the back pad, round the upper tube and back to a slide
      const group = `belt-shoulder-${n}`, b = start('shoulder', s), lie = BACK_TOP + 1.9, U = s * 111, lean = 20 * Math.PI / 180, own = Math.atan2(b.way[0] * s, b.way[1]), d = [s * Math.sin(lean), Math.cos(lean), 0], far = 107.5, joint = [b.point(far, 0).at[0], b.point(far, 0).at[1], lie - 0.4 + heightOf(1.3)];
      // (the belt from above goes straight down through it, the one from the buckle comes in from the middle: both aslant over its bars)
      const A = weave({ at: joint, d, n: UP, t: 1.3, over: true, aslant: [-s * Math.tan(lean), s * Math.tan(own - lean)], wide: 0.95 });
      const flat_ = (r, h) => ({ at: [b.point(r, 0).at[0], b.point(r, 0).at[1], h], x: unit(cross(unit([b.way[0], b.way[1], 0]), UP)) }); belt('Shoulder belt, lower', n, group, [...b.rows, flat_(45.5, lie + 2.6), flat_(69.5, lie + 1), ...A.back]);
      part(`Adjuster, ${n}`, group, BLACK, put(frame(), { origin: joint, x: cross(d, UP), y: d, z: UP }));
      const at = [U, 492, lie - 0.8 + heightOf(2.1)], B = weave({ at, d: [0, -1, 0], n: UP, t: 2.1 }), round = (degrees, r = TUBE + 1) => [U, UPPER.v + r * Math.cos(degrees * Math.PI / 180), UPPER.w + r * Math.sin(degrees * Math.PI / 180)], pinned = (...list) => list.map((p) => ({ at: p, x: X }));
      // (its loose end hangs over the lap belt, lies down over the pan and curls up)
      const at_ = joint[0], tail = [pan(at_ + s * 13, -160, PAN_TOP + 65), pan(at_ + s * 12, -180, PAN_TOP + 66), pan(at_ + s * 11, -198, PAN_TOP + 56), pan(at_ + s * 10, -206, PAN_TOP + 39), pan(at_ + s * 9, -200, PAN_TOP + 23), pan(at_ + s * 7, -183, PAN_TOP + 15.5), pan(at_ + s * 5, -160, PAN_TOP + 16.5), pan(at_ + s * 3, -134, PAN_TOP + 25), [at_ + s, -72, 57.5], [at_, -54, 57], [at_, -36, 52.5], [at_, -4, 43], [at_, 26, 32]];
      const line = laid([...tail.map((p, i) => ({ at: p, x: unit([1, 0, [0.1, 0.1, 0.1, 0.1, 0.1, 0.12, 0.16, 0.18, 0.2, 0.13, 0.04, 0, 0][i] * s]) })), ...[...A.go].reverse(), ...pinned([U + (at_ - U) * 0.75, 112, lie + 0.9], [U, 150, lie + 0.2], [U, 250, lie], [U, 345, lie], [U, 430, lie], ...[]), ...B.go, ...pinned([U, 528, lie + 0.4], [U, 538.6, 19.4]), ...pinned(...[50, 20, -15, -50, -85, -120, -155, 170, 148].map((a) => round(a))), ...pinned([U, 541.2, 8.8], [U, 531, 18.6]), ...B.back], 4.5);
      part(`Shoulder belt, ${n}`, group, WEB, strap(line)); part(`Slide, ${n}`, group, BLACK, put(slide(), { origin: at, x: X, y: [0, 1, 0], z: UP }));
      // a flat black patch sewn on the belt, the blue showing along both its sides
      const patch = line.filter((r) => r.at[1] > 118 && r.at[1] < 288 && r.at[2] < lie + 3).map((r) => { const y = dot(r.y, UP) > 0 ? r.y : scale(r.y, -1); return { at: add(r.at, scale(y, 1.24)), x: cross(y, cross(r.x, r.y)), y }; });
      const upright = (rows) => rows.map((r, i) => { const t = unit(minus(rows[Math.min(rows.length - 1, i + 1)].at, rows[Math.max(0, i - 1)].at)), x = unit(cross(r.y, t)); return { at: r.at, x, y: cross(t, x) }; });
      part(`Belt patch, ${n}`, group, 'Belt patch, black', strap(upright(patch), { half: 19.6, thick: 0.95 }));
      if (s > 0) { // on one belt a small loop at the patch's upper end keeps the loose end
        const across = (x, h) => ({ at: [U + x, 271, lie + h], x: [0, 1, 0] }); part(`Belt keeper, ${n}`, group, 'Belt patch, black', strap(laid([across(-7, 2.35), across(-5.6, 3.6), across(-1, 5.6), across(8, 6.1), across(16, 5.6), across(19.6, 3.6), across(20.6, 2.35)], 2.5), { half: 10, thick: 1.2 }));
      }
    }
    { // lap: out through the opening below the hip, over and down to a slide and round the end plate on its lug
      const group = `belt-lap-${n}`, b = start('lap', s), side = [s, 0, 0], way = unit(add(scale(panW, 1), scale(panV, -0.06))), eye = pan(s * LUG.u, LUG.v, LUG.w), flat = cross(side, way), t = 2.1, bar = add(eye, scale(way, 26.8)), at = add(add(eye, scale(way, 51)), scale(side, t + FIRST + SECOND / 2)), A = weave({ at, d: way, n: side, t });
      const turn = [[4, LAYER], [0.5, LAYER], [-1.75, 1.75], [-LAYER, 0], [-1.75, -1.75], [0.5, -LAYER], [4, -LAYER]].map(([a, h]) => ({ at: add(bar, add(scale(way, a), scale(side, h))), x: flat, wide: 0.9 }));
      const rows = belt('Lap belt', n, group, [...b.rows, ...free(b.point(43.5, -1.5).at, pan(s * 128, -92, 51), pan(s * 162, -101, 62), pan(s * 190, -112.5, 83), pan(s * 212, -124, 101), pan(s * 228.5, -133.5, 109.5), pan(s * 238.5, -140, 104)), ...A.go, ...turn, ...A.back]);
      part(`Slide, lap, ${n}`, group, BLACK, put(slide(), { origin: at, x: cross(way, side), y: way, z: side }));
      const shape = rounded([[-13.4, -13.4, 13], [13.4, -13.4, 13], [14.5, 8, 9], [28.4, 16, 6], [28.4, 34, 14], [-28.4, 34, 9], [-28.4, 17, 5], [-14.5, 8, 9]], 12);
      const end = solid(prism(shape, [circle([0, 0], 5.6, 32), rectangle(-23.6, 17, 23.6, 25.9, 3, 22)], -1.4, 1.4, { soften: 0.5 })), P = end.position; part(`Lap end plate, ${n}`, group, 'Zinc-plated steel', put({ ...end, uv: Array.from({ length: P.length / 3 }, (unused, i) => [P[3 * i], P[3 * i + 1]]).flat() }, { origin: eye, x: cross(way, side), y: way, z: side }));
      // the coarse black pad the lap belt lies on, seen along both its sides
      const path = [local([s * 33, 4, -5.1]), local([s * 48, 4, -5.6]), [s * 74, -33, BACK_TOP + 7.5], [s * 104, -33.5, BACK_TOP + 3.4], [s * 138, -34, BACK_TOP + 3], [s * 172, -34, BACK_TOP + 3.2]];
      part(`Belt pad, ${n}`, group, 'Belt pad, black webbing', strap(laid(path.map((p, i) => ({ at: p, ...(i ? (i > 2 ? { x: [0, 1, 0] } : {}) : { x: b.side }) })), 5), { half: 29, thick: 2.2 }));
    }
    { // under the driver: down over the pan pad to a slide at the opening's edge, through it, round the cross tube and back up
      const group = `belt-sub-${n}`, b = start('sub', s, panW), d = unit(add(scale(X, -0.545 * s), scale(panV, 0.839))), at = pan(s * 74, -183, PAN_TOP + 0.9 + heightOf(2.1)), A = weave({ at, d, n: panW, t: 2.1 }), round = (degrees, u, r = TUBE + 1) => ({ at: pan(s * u, CROSS.v + r * Math.cos(degrees * Math.PI / 180), CROSS.w + r * Math.sin(degrees * Math.PI / 180)), x: X });
      belt('Belt under the driver', n, group, [...b.rows, b.point(37.5, 0), ...A.go, ...free(pan(s * 101, -213, 6)), ...[112, 145, 180, 215, 250, 285, 320, 355, 28].map((a) => round(a, 107)), ...free(pan(s * 101, -211, 2)), ...A.back]);
      part(`Slide under the driver, ${n}`, group, BLACK, put(slide(), { origin: at, x: cross(d, panW), y: d, z: panW }));
    }
  }

  // The frame's two side rails at the ends of the tube under the seat, and on each a lug of two ears; the lap belt's end plate between them.
  const paint = 'Frame, black paint', put_ = (mesh) => put(mesh, { origin: spot('pan', [0, 0, 0]), x: X, y: panV, z: panW });
  for (const [n, s] of sides) {
    const eye = [s * LUG.u, LUG.v, LUG.w], a = [s * RAIL, -96, CROSS.w], b = [s * RAIL, -300, CROSS.w], deep = LUG.w - CROSS.w, turned = { origin: eye, x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] };
    const ear = rounded([[-22, -deep], [22, -deep], [15, -2, 5], [15, 14.6, 14.8], [-15, 14.6, 14.8], [-15, -2, 5]], 8), ears = join(...[1, -1].map((k) => solid(prism(ear, [circle([0, 0], 5.6, 32)], k > 0 ? 3.6 : -7.6, k > 0 ? 7.6 : -3.6, { soften: 0.5 }))));
    const bolt = join(lathe([[0, -14.5], [4.7, -14.5], [5.3, -13.9], [5.3, 7.7], [0, 7.7]], 28), lathe([[0, 7.62], [hexagon(17.6), 7.62], [hexagon(17.6), 13.4], [8.2, 14.4], [0, 14.4]], 36, { crease: 14 }), lathe([[0, -12.6], [(t) => hexagon(17.6)(t), -12.6], [(t) => hexagon(17.6)(t), -7.62], [0, -7.62]], 36, { crease: 14 }));
    part(`Side rail, ${n}`, 'frame-sides', paint, put_(join(pipe(a, b), pipe([s * 172, CROSS.v, CROSS.w], [s * (RAIL - 4), CROSS.v, CROSS.w], TUBE, { open: [false, false] })))); part(`Side rail ends, ${n}`, 'frame-sides', 'Frame, cut tube end', put_(join(cutEnd(a, b), cutEnd(b, a))));
    part(`Lap lug, ${n}`, 'frame-sides', paint, put_(put(ears, turned))); part(`Lap bolt, ${n}`, 'frame-sides', 'Bolt, yellow zinc', put_(put(bolt, { origin: eye, x: [0, 1, 0], y: [0, 0, s], z: [s, 0, 0] })));
  }
  return out;
}
