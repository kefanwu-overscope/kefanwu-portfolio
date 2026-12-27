// V3, the front rotor as it is designed now, as an outline in numbers (rotor-v3-20270107). The model is made from it
// (tools/brake-front-20261223/outlines.mjs), and so is the cut in the tour (project-model-tour-brake-cut-20261223.js).
//
// Millimetres in the disc's own plane as the model shows it: u up through a mounting seat, v to the left as seen from outboard, so an angle grows
// anticlockwise from outboard. In the model's file x is the axle (outboard positive), y = -v and z = u.
//
// The disc has a hand: the wide side of each tooth has to lead when the wheel turns forward. Everything on the site turns the disc clockwise as seen
// from outboard, so the wide side is the clockwise one here. The drawing of the part shows its other face: its (x, y) is this (u, -v).
const DEG = Math.PI / 180, TAU = 2 * Math.PI, polar = (r, degrees) => [r * Math.cos(degrees * DEG), r * Math.sin(degrees * DEG)];
const row = (radius, r, count, phase) => Object.freeze({ radius, r, count, phase });
export const ROTOR = Object.freeze({
  thickness: 4.75, outside: 95.25, seats: 6, seat: 43.4975, half: 5.3975,
  // the rim's waves: a crest and a valley arc and the straight line that touches both; a crest at each seat's own angle
  rim: Object.freeze({ count: 24, valley: 92.26, crestR: 10.6, valleyR: 12.2 }),
  // From a seat's middle anticlockwise in the drawing's own view, the wide side first: [centre radius, centre angle, arc radius, end radius, end angle, way].
  tooth: Object.freeze([[44.9975, 8.7275, 1.5, 43.4975, 8.7275, -1], [0, 0, 43.4975, 43.4975, 16.5605, 1], [45.8775, 16.5605, 2.38, 45.89347, 19.5326, -1], [47.1, 30.7905, 9.2, 56.3, 30.7905, 1], [0, 0, 56.3, 56.3, 36.477, 1],
    [47.1, 36.477, 9.2, 45.89347, 47.7349, 1], [45.8775, 50.707, 2.38, 43.4975, 50.707, -1], [0, 0, 43.4975, 43.4975, 51.2725, 1], [44.9975, 51.2725, 1.5, 44.58488, 53.1174, -1]].map(Object.freeze)),
  rows: Object.freeze([row(60, 3.6, 6, 0), row(60, 3.6, 6, -15), row(73.4, 5.08, 24, 7.5), row(85, 6.1, 24, 0)]),
});
const SEAT_EDGE = [44.58488, 6.8826]; // (where a seat's half round meets the small round of its corner)
function arc(c, r, a, b, way, step) { // from a to b about c, both ends in it
  const from = Math.atan2(a[1] - c[1], a[0] - c[0]); let by = Math.atan2(b[1] - c[1], b[0] - c[0]) - from;
  while (by * way <= 1e-12) by += way * TAU; while (by * way > TAU + 1e-12) by -= way * TAU;
  const n = Math.max(1, Math.ceil(Math.abs(by) / (step * DEG) - 1e-6));
  return Array.from({ length: n + 1 }, (unused, k) => (k === 0 ? a : k === n ? b : [c[0] + r * Math.cos(from + by * k / n), c[1] + r * Math.sin(from + by * k / n)]));
}
const tidy = (ring) => ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-3; });
// { outer, inner, openings }: each a list of [u, v], anticlockwise. Facets, degrees: `wave` the rim's arcs, `seat`, `round` the wide arcs, `corner` the small ones; `hole`: how many to a hole, by its radius.
export function rotorRings({ hole = (r) => (r > 5.5 ? 44 : r > 4 ? 40 : 32), seat = 5, round = 4, corner = 10, root = 6, wave = 5 } = {}) {
  const { outside, seats, half, rim, tooth, rows, seat: R } = ROTOR, h = 180 / rim.count, inner = [], outer = [], mirror = (ring) => tidy(ring.map(([x, y]) => [x, -y]).reverse());
  for (let k = 0; k < seats; k++) {
    const base = 360 * k / seats, at = (r, degrees) => polar(r, base + degrees);
    inner.push(...arc(at(R, 0), half, at(SEAT_EDGE[0], -SEAT_EDGE[1]), at(...SEAT_EDGE), 1, seat));
    let from = at(...SEAT_EDGE);
    for (const [cr, ca, r, er, ea, way] of tooth) { const to = at(er, ea); inner.push(...arc(cr ? at(cr, ca) : [0, 0], r, from, to, way, r > 20 ? round : r > 5 ? root : corner)); from = to; }
  }
  // one wave from its crest to its valley: the inner tangent of the two circles
  const A = [outside - rim.crestR, 0], B = polar(rim.valley + rim.valleyR, h), d = Math.hypot(B[0] - A[0], B[1] - A[1]), slope = Math.atan2(B[1] - A[1], B[0] - A[0]), open = Math.acos((rim.crestR + rim.valleyR) / d);
  const m = [slope + open, slope - open].map((a) => [Math.cos(a), Math.sin(a)]).sort((a, b) => b[0] - a[0])[0], T1 = A.map((v, k) => v + rim.crestR * m[k]), T2 = B.map((v, k) => v - rim.valleyR * m[k]);
  const down = [...arc(A, rim.crestR, [outside, 0], T1, 1, wave), ...arc(B, rim.valleyR, T2, polar(rim.valley, h), -1, wave)], ang = ([x, y]) => [Math.hypot(x, y), Math.atan2(y, x) / DEG];
  const one = [...down.map(ang), ...down.slice(0, -1).reverse().map((p) => { const [r, a] = ang(p); return [r, 2 * h - a]; })];
  for (let k = 0; k < rim.count; k++) outer.push(...one.slice(0, -1).map(([r, a]) => polar(r, a + 2 * h * k)));
  const openings = rows.flatMap(({ radius, r, count, phase }) => Array.from({ length: count }, (unused, k) => { const angle = phase + 360 * k / count, c = polar(radius, angle), n = hole(r); return Array.from({ length: n }, (none, i) => [c[0] + r * Math.cos(angle * DEG + TAU * i / n), c[1] + r * Math.sin(angle * DEG + TAU * i / n)]); }));
  return { outer: mirror(outer), inner: mirror(inner), openings };
}
