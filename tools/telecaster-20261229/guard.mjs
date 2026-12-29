// Is the pickguard the shape it was drawn as? Read from a package's own triangles, not from the numbers it was built from: used by check.mjs and
// tools/room-tests/model-tour-telecaster.test.mjs. The package of 2027-01-18 fails it: the outline was right, but one screw's hole ran over the
// sheet's edge and another lay outside it, so the faces closed over the waist and stood 8 mm out over the body's edge (seen by the owner, 2026-12-28).
import * as F from '../../telecaster-frame-20261229.js';
import { area, circle, inset, loopGap } from '../scanner-20261223/mesh.mjs';
export const PLIES = { guard_white: 0, guard_black: 0.65, guard: 1.05 }; // how far each layer's edge is drawn in (parts.mjs builds from this too)
export const PICKUP_HOLE = F.stadium([154.4, -26], [154.4, 26], 8.4, 8), SCREW_HOLE = 1.6, SCREW_HEAD = 2.7;
export const outline = area(F.GUARD) < 0 ? F.GUARD.slice().reverse() : F.GUARD, holes = [PICKUP_HOLE, ...F.GUARD_SCREWS.map(([x, y]) => circle(x, y, SCREW_HOLE, 10))];
const within = ([x, y], loop) => { let is = false; for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [ax, ay] = loop[i], [bx, by] = loop[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) is = !is; } return is; };
const off = ([x, y], line) => { let d = Infinity; for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], u = line[i][0] - ax, v = line[i][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - ax - t * u, y - ay - t * v)); } return d; };
// The smallest convex line round a part as seen from above: every neighbour here is convex.
export function hull(points) {
  const P = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const out = []; for (const p of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 1e-9) out.pop(); out.push(p); } return out.slice(0, -1); };
  return [...half(P), ...half(P.reverse())];
}
// parts: { name, position (millimetres, x y z x y z ...), index }. Gives what is wrong, in words, and the figures.
export function guardFaults(parts, screws = F.GUARD_SCREWS) {
  const wrong = [], figures = {}, part = (name) => parts.find((p) => p.name === name), at = (p, i) => Array.from(p.position.slice(3 * i, 3 * i + 3));
  const beside = Object.fromEntries(['fingerboard', 'bridge', 'control_plate', 'neck_pickup'].map((name) => { const p = part(name); return [name, hull(Array.from({ length: p.position.length / 3 }, (unused, i) => at(p, i).slice(0, 2)))]; }));
  for (const [name, drawn] of Object.entries(PLIES)) {
    const p = part(name), faces = new Map(); let nearest = Infinity, out = 0; const over = new Set();
    for (let i = 0; i < p.index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(p, p.index[i + k])); if (Math.abs(a[2] - b[2]) > 0.02 || Math.abs(a[2] - c[2]) > 0.02) continue;
      const z = a[2].toFixed(1); faces.set(z, (faces.get(z) || 0) + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2);
      // all over the triangle, its middle and its edges too: the corners alone are the outline's own, whatever is filled between them
      for (let u = 0; u <= 6; u++) for (let v = 0; u + v <= 6; v++) { const q = [0, 1].map((k) => (a[k] * u + b[k] * v + c[k] * (6 - u - v)) / 6), d = off(q, F.EDGE); if (within(q, F.ABOUT)) nearest = Math.min(nearest, d); else out = Math.max(out, d); for (const [own, loop] of Object.entries(beside)) if (within(q, loop) && off(q, [...loop, loop[0]]) > 0.02) over.add(own); }
    }
    const line = inset(outline, drawn), want = Math.abs(area(line)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0), is = [...faces.values()]; figures[name] = { faces: is.map((v) => +v.toFixed(1)), want: +want.toFixed(1), inside: +nearest.toFixed(2), out: +out.toFixed(2) };
    if (is.length !== 2 || is.some((v) => Math.abs(v - want) > 4)) wrong.push(`${name}: its faces cover ${is.map((v) => v.toFixed(0)).join(' and ')} mm2, the drawn outline less its holes ${want.toFixed(0)}`);
    if (out > 0) wrong.push(`${name}: ${out.toFixed(1)} mm out over the body's edge`); else if (nearest < F.ROUND + drawn) wrong.push(`${name}: ${nearest.toFixed(2)} mm from the body's edge, on its round`);
    if (over.size) wrong.push(`${name}: lies over ${[...over].join(', ')}`);
  }
  // beside its neighbours: a gap all round, and every screw's head on the sheet, clear of its edge and of them
  figures.gaps = Object.fromEntries(Object.entries(beside).map(([name, loop]) => [name, +loopGap(loop, name === 'neck_pickup' ? PICKUP_HOLE : outline).toFixed(2)]));
  for (const [name, gap] of Object.entries(figures.gaps)) if (gap < 0.4) wrong.push(`the sheet is ${gap} mm from ${name}`);
  const red = inset(outline, PLIES.guard); figures.screws = screws.map(([x, y]) => +(within([x, y], red) ? off([x, y], [...red, red[0]]) : -off([x, y], [...red, red[0]])).toFixed(2));
  screws.forEach(([x, y], i) => { if (figures.screws[i] < SCREW_HEAD + 0.5) wrong.push(`the screw at ${x}, ${y} is ${figures.screws[i]} mm inside the red's edge`); for (const [name, loop] of Object.entries(beside)) if (within([x, y], loop) || off([x, y], [...loop, loop[0]]) < SCREW_HEAD) wrong.push(`the screw at ${x}, ${y} meets ${name}`); });
  return { wrong, figures };
}
