// What stands round the cooling module, as parts of the same small modeller: jacket, bag, straps, hoses, clamps, heater, battery.
// The cloth comes from cloth.py (jacket, sack) and cloth-soft.py (hood, lid, front pocket): cloth/*.json.gz, millimetres in the module's CAD axes; the rest is drawn here from numbers.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Part, FRONT, SIDE, add, sub, mul, dot, cross, unit, frame, at, circle, rect, rounded } from '../jacket-model-20261223/solids.mjs';
import { moduleParts } from '../jacket-model-20261223/parts.mjs';
import { BATTERY, HEATER, HOOD, HOSE, OPENING, PIECES, ports, hoseCurve } from '../../project-model-tour-jacket-whole-20270113.js';
import './materials.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), TAU = 2 * Math.PI;
const cloth = (name) => { const dir = process.env.CLOTH; return JSON.parse(dir ? fs.readFileSync(path.join(dir, `${name}.json`)) : gunzipSync(fs.readFileSync(path.join(HERE, 'cloth', `${name}.json.gz`)))); };
const triples = (flat) => Array.from({ length: flat.length / 3 }, (unused, i) => flat.slice(3 * i, 3 * i + 3));
const X = (o) => ({ o, u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }), across = (o, w) => { const u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w)); return frame(o, u, cross(w, u)); };

// A cloth shell: smooth normals.
function shell(part, slot, { position, index }) {
  const P = triples(position), T = triples(index), N = P.map(() => [0, 0, 0]);
  for (const [a, b, c] of T) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v][k] += n[k]; }
  return part.push(slot, P, N.map(unit), T);
}
// Where a line lies on a cloth: each point's nearest corner with its way out; or, seen from the front (or the back, face -1), the cloth's outermost corner near (x, y).
const cornersOf = ({ position, index }) => { const P = triples(position), N = P.map(() => [0, 0, 0]); for (const [a, b, c] of triples(index)) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v][k] += n[k]; } return { P, N: N.map(unit) }; };
const nearest = ({ P, N }, p) => { let best = Infinity, at = 0; P.forEach((q, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) { best = d; at = i; } }); return [P[at], N[at]]; };
const outermost = ({ P, N }, x, y, face = 1, within = 9) => { let best = -1; P.forEach((q, i) => { if (Math.abs(q[0] - x) < within && Math.abs(q[1] - y) < within && (best < 0 || (q[2] - P[best][2]) * face > 0)) best = i; }); if (best < 0) return null; const [, ny, nz] = N[best]; return [[x, y, P[best][2]], unit([N[best][0], ny, Math.abs(nz) * face])]; };
const ringed = (line) => [...line, line[0], line[1]]; // (a closed line for a bar: its end over its beginning)
const softened = (list, times, closed = false) => { let v = list; const n = v.length; for (let i = 0; i < times; i++) v = v.map((p, k) => { if (!closed && (k === 0 || k === n - 1)) return p; const a = v[(k + n - 1) % n], b = v[(k + 1) % n]; return p.map((q, j) => (a[j] + 2 * q + b[j]) / 4); }); return v; };
const spaced = (points, step, closed = false) => { const P = closed ? [...points, points[0]] : points, run = [0]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(...sub(P[i], P[i - 1]))); const L = run.at(-1), n = Math.max(2, Math.round(L / step)); let j = 0; return Array.from({ length: closed ? n : n + 1 }, (unused, i) => { const s = i / n * L; while (j < P.length - 2 && run[j + 1] < s) j++; const t = (s - run[j]) / (run[j + 1] - run[j] || 1); return P[j].map((v, k) => v + (P[j + 1][k] - v) * t); }); };
// A band along a line on cloth: a flat, soft-edged section, `wide` across and `thick` out from the cloth, its underside `off` over it.
function band(part, slot, line, wide, thick, { off = 0, step = 5, smoothing = 6, closed = false, ribs = null } = {}) {
  let P = softened(line.map(([p]) => p), smoothing, closed), N = softened(line.map(([, n]) => n), smoothing * 3, closed).map(unit);
  const both = spaced(P.map((p, i) => [...p, ...N[i]]), step, closed), n = both.length, rows = [], normals = [], K = 3;
  P = both.map((q) => q.slice(0, 3)); N = both.map((q) => unit(q.slice(3)));
  P.forEach((p, i) => {
    const t = unit(sub(P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], P[closed ? (i + n - 1) % n : Math.max(0, i - 1)])), out = unit(sub(N[i], mul(t, dot(N[i], t)))), side = cross(t, out), w = (Array.isArray(wide) ? wide[0] + (wide[1] - wide[0]) * i / (n - 1) : wide) / 2, h = thick / 2, r = Math.min(h, w) * 0.98, c = add(p, mul(out, off + h)), swell = ribs ? ribs * Math.sin(i * Math.PI * 2 / 3) : 0, row = [], turns = [];
    for (const [a, b, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= K; k++) { const g = (from + k / K) * Math.PI / 2, e = add(mul(side, Math.cos(g)), mul(out, Math.sin(g))); row.push(add(add(c, add(mul(side, a * (w - r)), mul(out, b * (h - r)))), mul(e, r + swell))); turns.push(unit(add(e, mul(t, ribs ? -0.6 * Math.cos(i * Math.PI * 2 / 3) : 0)))); }
    rows.push(row); normals.push(turns);
  });
  const m = rows[0].length, T = []; for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, j = (i + 1) % n, c = j * m + k, d = j * m + (k + 1) % m; T.push([a, c, b], [b, c, d]); }
  part.push(slot, rows.flat(), normals.flat(), T);
  if (!closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const t = mul(unit(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])), s), ring = rows[i], mid = mul(ring.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / m); part.push(slot, [mid, ...ring], [t, ...ring.map(() => t)], ring.map((unused, k) => (s < 0 ? [0, k + 1, (k + 1) % m + 1] : [0, (k + 1) % m + 1, k + 1]))); }
  return part;
}
const cord = (part, slot, line, radius, off = 0, smoothing = 4) => part.bar(slot, spaced(softened(line.map(([p, n]) => add(p, mul(n, off))), smoothing), 5), radius, { sides: 8 });
// An elastic casing round an open edge: outwards from its own middle.
const casing = (part, slot, ring, high, thick, up) => { const mid = mul(ring.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / ring.length); return band(part, slot, ring.map((p) => { const d = sub(p, mid); return [add(p, mul(up, high * 0.12)), unit(sub(d, mul(up, dot(d, up))))]; }), high, thick, { off: -thick * 0.45, step: 2.6, smoothing: 6, closed: true, ribs: 0.5 }); };

// The shell in three pieces with their own places, so that the page draws the farther ones first: a see-through wall hides what was drawn
// before it, and in one mesh a sleeve in front of the body went missing in patches. They meet along the armholes: the cloth is cut there, along
// the seam and, under the arm, where sleeve and side run into one another down to about y = -80, straight down.
function pieces({ position, index, rims, lines }) {
  const P = triples(position), far = (p, q) => Math.hypot(...sub(p, q)); let T = triples(index).map((t) => ({ t, of: 0 }));
  const normals = P.map(() => [0, 0, 0]); for (const { t: [a, b, c] } of T) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const v of [a, b, c]) normals[v] = add(normals[v], n); }
  const N = normals.map(unit);
  for (const s of [-1, 1]) {
    const near = P.map(() => []); T.forEach(({ t }, k) => { for (const v of t) near[v].push(k); });
    const seam = lines[`armhole${s}`].map(([p]) => p), wrist = rims[`cuff${s}`][0], under = ([x, y]) => (y < 40 && y > -100 ? s * x - (214 + (y + 80) * 0.4) : Infinity);
    // how far each point is on the sleeve's side of the cut: near it by its place, elsewhere by whether it hangs together with the cuff
    const side = P.map((p) => { const q = seam.reduce((best, w) => (far(p, w) < far(p, best) ? w : best)), d = far(p, q), u = under(p); return d < 15 ? Math.sign(dot(sub(p, q), [0.93 * s, 0.36, 0])) * d : Math.abs(u) < 9 ? u : null; });
    const from = P.map((p) => far(p, wrist)), stack = [from.indexOf(Math.min(...from))], seen = new Set(stack);
    while (stack.length) for (const k of near[stack.pop()]) for (const v of T[k].t) if (!seen.has(v) && side[v] === null) { seen.add(v); stack.push(v); }
    side.forEach((d, v) => { if (d === null) side[v] = seen.has(v) ? 15 : -15; else if (d === 0) side[v] = 1e-3; });
    const cut = new Map(), mid = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!cut.has(key)) { const u = side[a] / (side[a] - side[b]), at = (A) => add(A[a], mul(sub(A[b], A[a]), u)); cut.set(key, P.length); P.push(at(P)); N.push(unit(at(N))); } return cut.get(key); };
    T = T.flatMap(({ t, of }) => {
      const out = t.map((v) => side[v] > 0), n = out.filter(Boolean).length; if (of || n === 0) return [{ t, of }]; if (n === 3) return [{ t, of: s }];
      const k = out.findIndex((v) => v === (n === 1)), [a, b, c] = [0, 1, 2].map((i) => t[(k + i) % 3]), p = mid(a, b), q = mid(a, c), [one, two] = n === 1 ? [s, 0] : [0, s]; // (a alone on its side)
      return [{ t: [a, p, q], of: one }, { t: [p, b, c], of: two }, { t: [p, c, q], of: two }];
    });
  }
  const share = [-1, 1].map((s) => T.filter(({ of }) => of === s).length / T.length); if (share.some((v) => v < 0.1 || v > 0.3)) throw new Error(`Jacket: a sleeve that runs on into the body (${share}).`);
  return { P, N, pieces: Object.entries(PIECES).map(([name, o]) => ({ name, o, faces: T.filter(({ of }) => of === Math.sign(o[0])).map(({ t }) => t) })) };
}

function jacket(put) {
  const C = cloth('jacket'), L = C.lines, trim = new Part();
  { const { P, N, pieces: three } = pieces(C), own = ([x, y, z]) => [x, -z, y]; // (each piece about its own middle, in the package's axes, so that its place there is a plain shift)
    for (const { name, o, faces } of three) {
      const at = new Map(), points = [], normals = [], corner = (v) => { if (!at.has(v)) { at.set(v, points.length); points.push(own(sub(P[v], o))); normals.push(own(N[v])); } return at.get(v); };
      const outer = faces.map((t) => t.map(corner)); // (its inner faces first: what a film finish needs)
      put(name, new Part().push('shell', points, normals, [...outer.map(([a, b, c]) => [a, c, b]), ...outer]), { pivot: { o, u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] } });
    } }
  casing(trim, 'shellTrim', C.rims.hem, 24, 6, [0, 1, 0]);
  for (const s of ['-1', '1']) { const [, elbow, wrist] = C.arms[s]; casing(trim, 'shellTrim', C.rims[`cuff${s}`], 24, 6, unit(sub(elbow, wrist))); }
  for (const s of ['-1', '1']) { cord(trim, 'shellTrim', L[`armhole${s}`], 1.1, 0.4, 8); cord(trim, 'shellTrim', L[`side${s}`], 1.0, 0.4, 6); }
  cord(trim, 'shellTrim', L.yoke, 1.0, 0.4, 6);
  if (L.opening) trim.bar('shellTrim', spaced(softened(L.opening.map(([p]) => p), 3), 5), 1.9, { sides: 8 });
  band(trim, 'shellTrim', L.zip, 17, 1.4, { off: 0.6, smoothing: 10 }); cord(trim, 'shellTrim', L.zip, 2.0, 2.2, 10);
  { const [p, n] = L.zip.at(-1); trim.plate('shellTrim', frame(add(p, mul(n, 4)), [1, 0, 0], cross(n, [1, 0, 0])), rounded(-3.6, -26, 3.6, 2, 2), [], 0, 1.8, { breakTop: 0.4 }); }
  // The hood, down behind the collar: a milky wall of its own, drawn before or after the shell by where it stands.
  { const H = cloth('hood'), { P, N } = cornersOf(H), own = ([x, y, z]) => [x, -z, y], T = triples(H.index);
    put('Jacket hood', new Part().push('hood', P.map((p) => own(sub(p, HOOD))), N.map(own), [...T.map(([a, b, c]) => [a, c, b]), ...T]), { pivot: { o: HOOD, u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] } });
    trim.bar('shellTrim', spaced(softened(H.lines.edge, 3), 4), 1.7, { sides: 7 }); }
  const strips = new Part(); for (const s of ['-1', '1']) band(strips, 'strip', L[`led${s}`].map(([p, n]) => [add(p, mul(n, -5)), n]), 11, 3, { smoothing: 14 }); put('Light strips', strips);
  const straps = new Part();
  for (const side of ['cold', 'hot']) {
    const { at: o, out } = OPENING[side], F = across(o, out), r = OPENING.radius;
    trim.turned('shellTrim', F, [[r - 3.2, -9], [r - 0.9, -9], [r - 0.9, 1], [r + 9, 1], [r + 9, 3], [r - 0.9, 3], [r - 0.9, 27], [r - 3.2, 27]], { sides: 56, ring: true });
  }
  // the bag's straps, over the shoulders and back under the arms: a wide pad with a bound edge and webbing sewn on it, a ladder buckle at its end, thin webbing on, and its loose end hanging
  const front = cornersOf(C);
  for (const s of ['-1', '1']) {
    const k = Number(s), top = [[k * 58, 252, -29], [0, 0.35, -0.94]], low = [[k * 128, -134, -28], [k * 0.7, 0, -0.7]], line = [top, ...L[`strap${s}`].slice(4), low], cut = Math.round(line.length * 0.62); // (sewn to the bag at both ends)
    band(straps, 'webbing', line.slice(0, cut), [66, 54], 10, { off: 2, smoothing: 16 }); band(straps, 'webbing', line.slice(cut - 4), 24, 2.4, { off: 5, smoothing: 8 });
    band(straps, 'webbing', line.slice(8, cut), 25, 1.6, { off: 11.6, smoothing: 16 });
    for (const [i, off] of [[Math.round(cut * 0.72), 12.6], [cut, 4]]) { const [o, n] = line[i], t = unit(sub(line[i + 2][0], line[i - 2][0])), F = frame(add(o, mul(n, off)), t, cross(n, t)); buckle(straps, F, 34, 30); }
    const [[x, y]] = line[cut], tail = Array.from({ length: 16 }, (unused, i) => { const u = i / 15, there = outermost(front, x + k * (4 + 7 * Math.sin(3.4 * u)), y - 6 - 158 * u, -1, 12); return [add(there[0], [0, 0, -(9 + 3 * Math.sin(5 * u))]), [0.12 * k, 0, -1]]; });
    band(straps, 'webbing', tail, 17, 2, { smoothing: 5 }); band(straps, 'webbing', tail.slice(-3), 19, 5, { off: -1.4, smoothing: 1 }); // (its end sewn double)
  }
  put('Jacket trim', trim); put('Backpack straps', straps);
}

// A ladder buckle, flat on the plane of F, u along the webbing: a frame and two bars.
function buckle(part, F, long, wide) {
  const a = long / 2, b = wide / 2 + 4; part.plate('webbing', F, rounded(-a, -b, a, b, 4), [-1, 0, 1].map((k) => rounded(k * long * 0.29 - 3.1, -b + 4, k * long * 0.29 + 3.1, b - 4, 1.2, 3)), 0, 4.4, { breakTop: 0.9 });
}
// A side-release buckle: its two halves, the lower one with the two pressed-in sides.
function clip(part, F) {
  part.plate('webbing', F, rounded(-25, -14.5, 3, 14.5, 4), [], 0, 8, { breakTop: 1.6 }); part.plate('webbing', F, rounded(2, -10.5, 11, 10.5, 1.5), [], 0.8, 7, { breakTop: 1 });
  part.plate('webbing', F, rounded(10, -14.5, 25, 14.5, 4), [rounded(17, -9.5, 21, 9.5, 1.2, 3)], 0, 8, { breakTop: 1.6 }); part.plate('webbing', F, rounded(-17, -7, -2, 7, 2.5), [], 7.6, 8.8, { breakTop: 0.5 });
}

// The bag after the photographs of it worn: a dark green sack, over it a loose black lid that falls low in front, a deep black pocket on its front with
// a zip over its top and a flat sleeve on it, a strap with a release buckle from the lid to either side of the pocket, the hip belt's two loose ends.
// Its side pockets and its maker's mark are left out: the first cannot be made out in any photograph.
function bag(put) {
  const C = cloth('bag'), L = C.lines, trim = new Part(), sack = new Part(), lid = cloth('lid'), pocket = cloth('pocket'), onSack = cornersOf(C), onPocket = cornersOf(pocket);
  shell(shell(shell(sack, 'bagSack', C), 'bag', lid), 'bag', pocket); put('Backpack', sack);
  trim.bar('bagTrim', ringed(softened(lid.lines.edge, 3, true)), 2.3, { sides: 7, ends: false }); trim.bar('bagTrim', ringed(softened(pocket.lines.edge, 2, true)), 1.9, { sides: 7, ends: false });
  { const zip = pocket.lines.zip.filter(([, y]) => y > -40), from = zip.findIndex((p, i) => i && Math.hypot(...sub(p, zip[i - 1])) > 40), line = (from < 0 ? zip : [...zip.slice(from), ...zip.slice(0, from)]).map((p) => nearest(onPocket, p));
    band(trim, 'bagTrim', line, 15, 1.8, { off: 0.2, smoothing: 12 }); cord(trim, 'bagTrim', line, 1.7, 2.4, 12); pull(trim, line[Math.round(line.length * 0.9)]); }
  { const at = (x, y) => outermost(onPocket, 6.5 + x, y), top = Array.from({ length: 30 }, (unused, i) => { const x = -88 + 176 * i / 29; return at(x, 56 - 3 * Math.cos(x / 88 * 1.57)); }), side = (k) => Array.from({ length: 24 }, (unused, i) => at(k * 88, 54 - 168 * i / 23));
    band(trim, 'bagTrim', top, 11, 2.4, { off: 0.6, smoothing: 10 }); for (const k of [-1, 1]) cord(trim, 'bagTrim', side(k), 1.3, 0.5, 10); pull(trim, top[11]); }
  for (const k of ['foot']) cord(trim, 'bagTrim', L[k], 2.4, 0.6, 14);
  for (const k of [-1, 1]) {
    const spot = (x, y) => outermost(onSack, 6.5 + k * x, y) || outermost(onSack, 6.5 + k * (x - 8), y), line = Array.from({ length: 12 }, (unused, i) => spot(114 + 0.4 * i, 220 - 8.4 * i)), [o, n] = line[6], t = unit(sub(line[8][0], line[4][0]));
    band(trim, 'webbing', line, 20, 2, { off: 2.6, smoothing: 5 }); clip(trim, frame(add(o, mul(n, 3)), t, cross(n, t)));
    const drop = Array.from({ length: 18 }, (unused, i) => { const u = i / 17; return [[k * (146 + 6 * Math.sin(2.6 * u + 0.6)) + 6.5 * (1 - u), -122 - 196 * u, 6 - 9 * Math.sin(2.2 * u)], [k * 0.75, 0, 0.66]]; }); band(trim, 'webbing', drop, 23, 2.2, { smoothing: 3 }); band(trim, 'webbing', drop.slice(-3), 25, 5, { off: -1.4, smoothing: 1 });
  }
  for (const k of ['outlet', 'warm', 'intake']) trim.bar('bagTrim', ringed(softened([...C.rims[k]].sort((p, q) => { const o = k === 'outlet' ? [63, 72] : [231, 78]; return Math.atan2(p[2] - o[1], p[1] - o[0]) - Math.atan2(q[2] - o[1], q[1] - o[0]); }), 3, true)), 2.6, { sides: 8, ends: false });
  // the open side in front of the module's radiator, behind the bag's own side netting
  { const [y0, y1, z0, z1] = [-114, 150, 16, 128], x = 161; for (let y = y0; y <= y1; y += 8.8) trim.box('bagTrim', [x - 0.7, y - 0.7, z0], [x + 0.7, y + 0.7, z1]); for (let z = z0; z <= z1; z += 8) trim.box('bagTrim', [x - 0.7, y0, z - 0.7], [x + 0.7, y1, z + 0.7]);
    trim.plate('bagTrim', { ...SIDE }, rounded(y0 - 6, z0 - 6, y1 + 6, z1 + 6, 14, 6), [rounded(y0, z0, y1, z1, 9, 6)], x - 2, x + 1.6, { breakTop: 0.5 }); }
  put('Backpack trim', trim);
}

// A zip's pull: a short knotted cord, hanging.
function pull(part, [p, n]) { const o = add(p, mul(n, 4)); part.bar('bagTrim', [o, add(o, [1, -12, 2]), add(o, [0, -26, 2.5]), add(o, [-1, -36, 2])], 1.3, { sides: 7 }); part.bar('bagTrim', [add(o, [-1, -34, 2]), add(o, [-1.4, -47, 2])], 2.6, { sides: 8 }); }

function hose(side) {
  // A coated film over one steel wire that winds along the hose (wide turns, as on the photographs): the film stands up over the wire, hangs between its
  // turns and is crumpled. The mesh runs along the wire, so that a turn is one clean line; a plain cuff at either end.
  const curve = hoseCurve(side), p = new Part(), S = 60, { crest: R, valley: r } = HOSE, END = 21, turns = Math.round((curve.length - 2 * END) / HOSE.pitch), pitch = (curve.length - 2 * END) / turns, ACROSS = [0, 0.055, 0.12, 0.24, 0.38, 0.52, 0.66, 0.79, 0.895, 0.95], K = ACROSS.length;
  const dice = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + (side === 'cold' ? 0 : 19.3)) * 43758.5453; return v - Math.floor(v); }, ease3 = (t) => t * t * (3 - 2 * t);
  const noise = (round, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease3(x - i), v = ease3(y - j), q = (a, b) => dice(((a % round) + round) % round + 1000 * round, b); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const fold = (round, x, y) => 1 - Math.abs(2 * noise(round, x, y) - 1); // (a sharp ridge where the noise crosses its middle)
  const film = (g, s, share) => { const a = g / TAU, wire = Math.exp(-((Math.min(share, 1 - share) * pitch / 2.3) ** 2)), sag = Math.sin(Math.PI * share), rough = 3.4 * (fold(13, a * 13 + 0.03 * s, s / 21) - 0.5) + 3.0 * (fold(29, a * 29 - 0.05 * s, s / 9.5) - 0.5) + 1.6 * (noise(48, a * 48, s / 5) - 0.5); return r + 1.9 - 1.5 * sag + rough * (0.25 + 0.75 * sag) * (1 - wire) + (R - r - 1.9) * wire; };
  const place3 = (s, g, radius) => { const q = s / curve.length * curve.n, k = Math.min(curve.n - 1, Math.floor(q)), a = curve.frames[k], b = curve.frames[k + 1], u = q - k, mix = (m) => a[m].map((v, i) => v + (b[m][i] - v) * u), t = unit(mix('t')), e = unit(mix('u')), f = cross(t, e); return add(mix('o'), mul(add(mul(e, Math.cos(g)), mul(f, Math.sin(g))), radius)); };
  const P = [], T = [], N = [], rows = [], row = (make) => { const from = P.length; for (let k = 0; k < S; k++) P.push(make(k / S * TAU, k / S)); rows.push(from); };
  const cuff = (g, s) => r + 1.4 + 0.5 * (noise(29, g / TAU * 29, s / 6) - 0.5);
  row((g) => place3(0, g, r - 0.6)); for (const s of [0, 7, 14, END - 2]) row((g) => place3(s, g, s ? cuff(g, s) : r + 1.4));
  for (let i = -K; i <= turns * K; i++) row((g, a) => { const j = Math.floor(i / K), share = ACROSS[((i % K) + K) % K], s = END + (j + share + a) * pitch, on = Math.min(curve.length - END, Math.max(END, s)), blend = Math.min(1, Math.min(on - END, curve.length - END - on) / 7); return place3(on, g, cuff(g, on) + (film(g, on, share) - cuff(g, on)) * ease3(Math.max(0, blend))); });
  for (const s of [curve.length - END + 2, curve.length - 14, curve.length - 7, curve.length]) row((g) => place3(s, g, s < curve.length ? cuff(g, s) : r + 1.4)); row((g) => place3(curve.length, g, r - 0.6));
  // (round the seam a row of the winding goes on in the row one turn further on)
  const first = 5, last = first + (turns + 1) * K, next = (i) => (i >= first && i <= last ? Math.min(last, i + K) : i);
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < S; k++) { const wrap = k === S - 1, a = rows[i] + k, c = rows[i + 1] + k, b = wrap ? rows[next(i)] : a + 1, d = wrap ? rows[i + 1 > last ? i + 1 : next(i + 1)] : c + 1; T.push([a, b, c], [b, d, c]); }
  for (let i = 0; i < P.length; i++) N.push([0, 0, 0]); const flat = (a, b, c) => { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); return n; }, key = (q) => q.map((v) => Math.round(v * 50)).join(), same = new Map();
  for (const [a, b, c] of T) { const n = flat(a, b, c); for (const v of [a, b, c]) N[v] = add(N[v], n); }
  P.forEach((q, i) => { const k = key(q); same.set(k, add(same.get(k) || [0, 0, 0], N[i])); });
  const solid = T.filter(([a, b, c]) => Math.hypot(...flat(a, b, c)) > 0.02);
  return p.push('hose', P, P.map((q) => unit(same.get(key(q)))), solid);
}
// A worm-drive clamp on a hose's end: about the hose's own line, its screw on top. Drawn about the origin (its place is its pivot), closed.
function clamp() {
  const p = new Part(), F = { ...FRONT }, r = HOSE.valley + 1.5;
  p.turned('band', F, [[r, -6], [r + 1.1, -6], [r + 1.1, 6], [r, 6]], { sides: 56, ring: true });
  p.plate('band', F, rect(r + 0.8, -11, r + 9.5, 9), [], -6.6, 6.6, { breakTop: 0.8, breakBottom: 0.8 });
  p.turned('band', { o: [r + 5.4, 9, 0], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] }, [[0, 0], [4.6, 0], [4.6, 6], [3.9, 6.8], [0, 6.8]], { sides: 6, crease: 20 });
  return p;
}

function heater(put) {
  const [x, y, z] = HEATER.at, k = -HEATER.fanSide, R = HEATER.tube, F = { o: [x, y, z], u: [0, 1, 0], v: k > 0 ? [0, 0, 1] : [0, 0, -1], w: [k, 0, 0] }; // h runs with the air, from the fan's end
  const tube = new Part(), wall = (r, out) => { const S = 48, P = [], N = [], T = []; for (const h of [-92, 88]) for (let i = 0; i < S; i++) { const g = i / S * TAU; P.push(at(F, r * Math.cos(g), r * Math.sin(g), h)); N.push(add(mul(F.u, Math.cos(g)), mul(F.v, Math.sin(g)))); } for (let i = 0; i < S; i++) { const j = (i + 1) % S; T.push(...(out ? [[i, j, i + S], [j, j + S, i + S]] : [[i, i + S, j], [j, i + S, j + S]])); } return [P, N, T]; };
  { const [P, N, inner] = wall(R, false), [, , outer] = wall(R, true); tube.push('heaterTube', P, N, [...inner, ...outer]); } put('Heater tube', tube);
  const wire = Array.from({ length: 15 * 18 + 1 }, (unused, i) => { const t = i / (15 * 18), g = t * 15 * TAU; return at(F, 20.6 * Math.cos(g), 20.6 * Math.sin(g), -66 + 132 * t); }); put('Heater coil', new Part().bar('coil', wire, 1.5, { sides: 7 }));
  // printed funnels: the fan's at one end, the outlet's at the other, down to the tube
  const funnels = new Part(); funnels.turned('printRed', F, [[R + 0.4, -76], [R + 3, -76], [R + 3, -92], [35.6, -112], [35.6, -118], [33.4, -118], [33.4, -111], [R + 0.4, -93]], { sides: 48, ring: true });
  put('Heater funnels', funnels.turned('printRed', F, [[R + 0.4, 74], [R + 0.4, 90], [46.6, 126], [46.6, 173], [49.6, 173], [49.6, 125], [R + 3.2, 89], [R + 3.2, 74]], { sides: 56, ring: true }));
  const module = moduleParts(), fan = module.find((p) => p.name === 'Cold fan frame'), rotor = module.find((p) => p.name === 'Cold fan rotor'), C = rotor.pivot, FAN = 0.77, h0 = -118 - 24.9 * FAN, G = { ...F, o: at(F, 0, 0, h0) };
  const into = (p) => { const d = sub(p, C.o), a = [dot(d, C.u), dot(d, C.v), dot(d, C.w)].map((v) => v * FAN); return at(G, ...a); }, aim = (n) => { const a = [dot(n, C.u), dot(n, C.v), dot(n, C.w)]; return add(add(mul(G.u, a[0]), mul(G.v, a[1])), mul(G.w, a[2])); };
  put('Heater fan frame', new Part().join(fan.part, into, aim)); put('Heater fan rotor', new Part().join(rotor.part, (p) => p.map((v) => v * FAN)), { pivot: G, rotor: 'heater' });
}
function battery(put) {
  const [x, y, z] = BATTERY.at, [w, h, d] = BATTERY.size, p = new Part(), F = { o: [x, y - h / 2, z], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, a = d / 2, b = w / 2;
  p.plate('batteryBody', F, rounded(-a, -b, a, b, 3, 4), [], 0, h - 20, { breakBottom: 1 }); p.plate('batteryBody', F, rounded(-a + 0.8, -b + 0.8, a - 0.8, b - 0.8, 3, 4), [], h - 20, h - 19);
  p.plate('batteryLid', F, rounded(-a, -b, a, b, 3, 4), [], h - 19, h - 5.5, { breakTop: 1.4 }); for (const s of [-1, 1]) { p.plate('batteryLid', F, rect(s * 20 - 3.2, -b + 12.2, s * 20 + 3.2, -b + 13), [], h - 5.6, h + 2); p.plate('batteryBody', F, rounded(s * 20 - 7, -b + 5, s * 20 + 7, -b + 20, 2, 3), [], h - 5.6, h - 4.4); }
  put('Battery', p);
}

export function wholeParts() {
  const list = [], put = (name, part, more = {}) => list.push({ name, group: 'whole', part, ...more });
  jacket(put); bag(put);
  for (const [side, name] of [['cold', 'cool side'], ['hot', 'warm side']]) {
    put(`Hose, ${name}`, hose(side));
    const { frames, n, length } = hoseCurve(side); for (const [end, k] of [['bag', Math.round(9 / length * n)], ['jacket', n - Math.round(9 / length * n)]]) { const f = frames[k], u = unit(sub([0, 1, 0], mul(f.t, f.t[1]))); put(`Clamp, ${name}, ${end} end`, clamp(), { pivot: { o: f.o, u, v: cross(f.t, u), w: f.t } }); }
  }
  heater(put); battery(put);
  return list;
}
export { ports };
