// A small modelling kit for the race pair: lofts through rounded sections, swept tubes, aerofoils, plates and turned parts.
// Everything lands in one Build: a vertex list with a position, a normal, a place in metres for the weave (uv), a colour and a
// surface (roughness, metal, clear coat, weave). One material draws them all (race-car.js), so a whole car body is one draw call.
// Units are metres; the car looks along +Z, +Y is up, +X is to the driver's left.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const E = 1e-4;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const range = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (unused, i) => a + (b - a) * i / n);
// Places from 0 to 1, denser at both ends (a rounded end needs more of them than a flat middle).
export const eased = (n, a = 0, b = 1) => range(n).map((t) => a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * t)));

// A smooth curve through rows of numbers: rows[k] at knots[k]; the slope at a knot is the mean of its neighbours, held back where
// it would overshoot, so a body never swells between two sections.
export function curve(knots, rows) {
  const n = knots.length, width = rows[0].length, slopes = rows.map(() => new Float64Array(width));
  for (let c = 0; c < width; c++) {
    const d = []; for (let k = 0; k < n - 1; k++) d.push((rows[k + 1][c] - rows[k][c]) / (knots[k + 1] - knots[k]));
    for (let k = 0; k < n; k++) {
      if (k === 0) slopes[k][c] = d[0]; else if (k === n - 1) slopes[k][c] = d[n - 2];
      else if (d[k - 1] * d[k] <= 0) slopes[k][c] = 0;
      else { const h0 = knots[k] - knots[k - 1], h1 = knots[k + 1] - knots[k], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; slopes[k][c] = (w0 + w1) / (w0 / d[k - 1] + w1 / d[k]); }
    }
  }
  return (u, out = new Array(width)) => {
    let k = 0; while (k < n - 2 && u > knots[k + 1]) k++;
    const h = knots[k + 1] - knots[k], t = clamp((u - knots[k]) / h), t2 = t * t, t3 = t2 * t;
    const a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c1 = -2 * t3 + 3 * t2, d = (t3 - t2) * h;
    for (let c = 0; c < width; c++) out[c] = a * rows[k][c] + b * slopes[k][c] + c1 * rows[k + 1][c] + d * slopes[k + 1][c];
    return out;
  };
}

// A section: corners as a flat list [x, y, radius, bulge]*: bulge is how far the straight after a corner bows outwards.
// v runs through it: 2k to 2k+1 is the arc at corner k, 2k+1 to 2k+2 the straight after it.
export function sectionPoint(s, v, closed, out) {
  const n = s.length / 4, spans = closed ? n : n - 1; v = closed ? ((v % (2 * n)) + 2 * n) % (2 * n) : clamp(v, 0, 2 * spans);
  let k = Math.floor(v / 2), t = v / 2 - k; if (!closed && k >= spans) { k = spans; t = 0; }
  const arc = (i, out2) => { // the arc at corner i: where it starts, ends and its middle
    const a = (i - 1 + n) % n, b = (i + 1) % n, x = s[4 * i], y = s[4 * i + 1];
    if (!closed && (i === 0 || i === n - 1)) { out2.ax = out2.bx = x; out2.ay = out2.by = y; out2.r = 0; return out2; }
    let ux = s[4 * a] - x, uy = s[4 * a + 1] - y, wx = s[4 * b] - x, wy = s[4 * b + 1] - y; const lu = Math.hypot(ux, uy) || 1e-9, lw = Math.hypot(wx, wy) || 1e-9;
    ux /= lu; uy /= lu; wx /= lw; wy /= lw;
    const cos = clamp(ux * wx + uy * wy, -0.99999, 0.99999), half = Math.acos(cos) / 2, tan = Math.tan(half);
    const d = Math.min(s[4 * i + 2] / tan, 0.48 * lu, 0.48 * lw), r = d * tan;
    out2.ax = x + ux * d; out2.ay = y + uy * d; out2.bx = x + wx * d; out2.by = y + wy * d; out2.r = r;
    const mx = ux + wx, my = uy + wy, lm = Math.hypot(mx, my) || 1e-9, far = r / Math.sin(half); out2.cx = x + mx / lm * far; out2.cy = y + my / lm * far;
    return out2;
  };
  if (t < 0.5) {
    const A = arc(k, ARC1), f = t * 2; if (!(A.r > 1e-9)) { out[0] = lerp(A.ax, A.bx, f); out[1] = lerp(A.ay, A.by, f); return out; }
    const a0 = Math.atan2(A.ay - A.cy, A.ax - A.cx); let da = Math.atan2(A.by - A.cy, A.bx - A.cx) - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    out[0] = A.cx + Math.cos(a0 + da * f) * A.r; out[1] = A.cy + Math.sin(a0 + da * f) * A.r; return out;
  }
  const A = arc(k, ARC1), B = arc((k + 1) % n, ARC2), f = t * 2 - 1, dx = B.ax - A.bx, dy = B.ay - A.by, l = Math.hypot(dx, dy) || 1e-9, b = s[4 * k + 3] * 4 * f * (1 - f);
  out[0] = A.bx + dx * f + dy / l * b; out[1] = A.by + dy * f - dx / l * b; return out;
}
const ARC1 = {}, ARC2 = {};
// Where a section is sampled: `arcs` steps on every arc and `flats` on every straight.
export function sectionSteps(corners, closed, arcs, flats) {
  const out = [], n = corners, spans = closed ? n : n - 1;
  for (let k = 0; k < (closed ? n : n); k++) {
    if (closed || (k > 0 && k < n - 1)) for (let i = 0; i < arcs; i++) out.push(2 * k + i / arcs);
    else out.push(2 * k + (k === 0 ? 1 : 0));
    if (k < spans) for (let i = (closed || (k > 0 && k < n - 1)) ? 0 : 1; i < flats; i++) out.push(2 * k + 1 + i / flats);
  }
  if (closed) out.push(2 * n);
  return out;
}

export class Build {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.s = []; this.i = []; this.look = null; this.at = null; }
  // look: { color: [r,g,b] linear, rough, metal, coat, weave }
  use(look) { this.look = look; return this; }
  // everything added until the next call is placed by this matrix
  place(matrix = null) { this.at = matrix; this.odd = !!matrix && matrix.determinant() < 0; return this; }
  tri(a, b, c) { if (this.odd) this.i.push(a, c, b); else this.i.push(a, b, c); }
  get count() { return this.p.length / 3; }
  vertex(x, y, z, nx, ny, nz, u, v) {
    if (this.at) { V.set(x, y, z).applyMatrix4(this.at); N.set(nx, ny, nz).transformDirection(this.at); x = V.x; y = V.y; z = V.z; nx = N.x; ny = N.y; nz = N.z; }
    const l = this.look; this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v); this.c.push(l.color[0], l.color[1], l.color[2]); this.s.push(l.rough, l.metal, l.coat || 0, l.weave || 0);
    return this.count - 1;
  }
  // A surface: at(u, v, out) for every u and v. away: a point the outside faces away from (or toward: false for insides).
  grid(at, us, vs, { away = null, toward = false, flip = false, eu = E, ev = 1e-3 } = {}) {
    const a = [0, 0, 0], b = [0, 0, 0], q = [0, 0, 0], start = this.count, nu = us.length, nv = vs.length, u0 = us[0], u1 = us[nu - 1], v0 = vs[0], v1 = vs[nv - 1];
    const P = new Float64Array(nu * nv * 3), M = new Float64Array(nu * nv * 3); let vote = 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const k = 3 * (i * nv + j), u = us[i], v = vs[j]; at(u, v, q); P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2];
      const du = (u1 - u0) * eu, dv = (v1 - v0) * ev * 0.1;
      at(Math.min(u + du, Math.max(u0, u1)), v, a); at(Math.max(u - du, Math.min(u0, u1)), v, b); const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2];
      at(u, v + dv > v1 && !at.loop ? v1 : v + dv, a); at(u, v - dv < v0 && !at.loop ? v0 : v - dv, b); const vx = a[0] - b[0], vy = a[1] - b[1], vz = a[2] - b[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l > 1e-16) { nx /= l; ny /= l; nz /= l; } else nx = ny = nz = 0;
      M[k] = nx; M[k + 1] = ny; M[k + 2] = nz; if (away) vote += nx * (q[0] - away[0]) + ny * (q[1] - away[1]) + nz * (q[2] - away[2]);
    }
    // a place where the surface closes to a point has no normal of its own: it takes its neighbour's
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = 3 * (i * nv + j); if (M[k] || M[k + 1] || M[k + 2]) continue; const m = 3 * ((i === 0 ? 1 : i === nu - 1 ? nu - 2 : i) * nv + j); let x = 0, y = 0, z = 0; for (let jj = 0; jj < nv; jj++) { const kk = 3 * ((i === 0 ? 1 : i === nu - 1 ? nu - 2 : i) * nv + jj); x += M[kk]; y += M[kk + 1]; z += M[kk + 2]; } const l = Math.hypot(x, y, z) || 1; if (l > 0.05 * nv) { M[k] = x / l; M[k + 1] = y / l; M[k + 2] = z / l; } else { M[k] = M[m]; M[k + 1] = M[m + 1]; M[k + 2] = M[m + 2]; } }
    const turn = away ? (vote < 0) !== toward : flip, sign = turn ? -1 : 1, mid = Math.floor(nv / 2); let along = 0;
    const across = new Float64Array(nv);
    for (let i = 0; i < nu; i++) {
      if (i) { const k = 3 * (i * nv + mid), m = k - 3 * nv; along += Math.hypot(P[k] - P[m], P[k + 1] - P[m + 1], P[k + 2] - P[m + 2]); }
      across[mid] = 0; for (let j = mid + 1; j < nv; j++) { const k = 3 * (i * nv + j); across[j] = across[j - 1] + Math.hypot(P[k] - P[k - 3], P[k + 1] - P[k - 2], P[k + 2] - P[k - 1]); }
      for (let j = mid - 1; j >= 0; j--) { const k = 3 * (i * nv + j); across[j] = across[j + 1] - Math.hypot(P[k] - P[k + 3], P[k + 1] - P[k + 4], P[k + 2] - P[k + 5]); }
      for (let j = 0; j < nv; j++) { const k = 3 * (i * nv + j); this.vertex(P[k], P[k + 1], P[k + 2], sign * M[k], sign * M[k + 1], sign * M[k + 2], across[j], along); }
    }
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const a0 = start + i * nv + j, b0 = a0 + nv, c0 = b0 + 1, d0 = a0 + 1;
      if (turn) { this.tri(a0, d0, b0); this.tri(b0, d0, c0); } else { this.tri(a0, b0, d0); this.tri(b0, c0, d0); }
    }
    return this;
  }
  // A loft. stations: [{ z, s: [x, y, r, bulge, ...] }], in order along the body; mirror: the sections are given for x > 0, from the
  // first corner to the last, and are completed on the other side. closed: the section goes all the way round. A positive bulge bows
  // a straight outwards. per: steps between two stations (a number, or one for each gap). span: only this part of the section.
  // offset, groove(u, z, v): how far the skin stands out of the lines, or is let into them.
  loft(stations, { mirror = false, closed = false, arcs = 5, flats = 5, per = 4, span = null, toward = false, away = null, offset = 0, groove = null } = {}) {
    const full = stations.map(({ z, s }) => {
      const n = s.length / 4, out = [...s]; if (mirror) for (let k = n - 1; k >= 0; k--) out.push(-s[4 * k], s[4 * k + 1], s[4 * k + 2], k ? s[4 * k - 1] : 0);
      let area = 0; const m = out.length / 4; for (let k = 0; k < m; k++) { const j = (k + 1) % m; area += out[4 * k] * out[4 * j + 1] - out[4 * j] * out[4 * k + 1]; }
      if (area < 0) for (let k = 0; k < m; k++) out[4 * k + 3] *= -1; return [z, ...out];
    });
    const corners = (full[0].length - 1) / 4, knots = [0];
    for (let k = 1; k < full.length; k++) { let m = 0; for (let c = 0; c < full[0].length; c++) if (c === 0 || (c - 1) % 4 < 2) m = Math.max(m, Math.abs(full[k][c] - full[k - 1][c])); knots.push(knots[k - 1] + Math.max(m, 1e-5)); }
    const total = knots.at(-1), shares = knots.map((k) => k / total), line = curve(shares, full), cache = new Map(), pt = [0, 0];
    const row = (u) => { let r = cache.get(u); if (!r) { if (cache.size > 12) cache.clear(); const w = line(u); r = { z: w[0], s: w.slice(1) }; cache.set(u, r); } return r; };
    const base = (u, v, out) => { const r = row(clamp(u)); sectionPoint(r.s, v, closed, pt); out[0] = pt[0]; out[1] = pt[1]; out[2] = r.z; return out; };
    const at = groove || offset ? displaced(base, (u, v) => offset - (groove ? groove(u, row(clamp(u)).z, v) : 0)) : base; at.loop = closed && !span;
    const us = [0]; for (let k = 0; k < full.length - 1; k++) { const n = Array.isArray(per) ? per[k] : per; for (let i = 1; i <= n; i++) us.push(lerp(shares[k], shares[k + 1], i / n)); }
    const all = sectionSteps(corners, closed, arcs, flats), vs = span ? all.filter((v) => v >= span[0] - 1e-9 && v <= span[1] + 1e-9) : all;
    const mean = away || (() => { let x = 0, y = 0, z = 0, n = 0; const q = [0, 0, 0]; for (const u of [0.2, 0.5, 0.8]) for (const v of all) { base(u, v, q); x += q[0]; y += q[1]; z += q[2]; n++; } return [x / n, y / n, z / n]; })();
    this.grid(at, us, vs, { away: mean, toward }); return { at: base, row, vs, us, shares, edge: (u, out = []) => vs.map((v) => [...base(u, v, [0, 0, 0])]) };
  }
  // A thin sheet along a surface: both faces and its rim.
  sheet(at, us, vs, t) {
    const up = displaced(at, () => t / 2), down = displaced(at, () => -t / 2), q = [0, 0, 0], a = [0, 0, 0]; at((us[0] + us.at(-1)) / 2, (vs[0] + vs.at(-1)) / 2, q); up((us[0] + us.at(-1)) / 2, (vs[0] + vs.at(-1)) / 2, a);
    const k = 1e3, n = [(a[0] - q[0]) * k, (a[1] - q[1]) * k, (a[2] - q[2]) * k]; this.grid(up, us, vs, { away: [q[0] - 50 * n[0], q[1] - 50 * n[1], q[2] - 50 * n[2]] }); this.grid(down, us, vs, { away: [q[0] + 50 * n[0], q[1] + 50 * n[1], q[2] + 50 * n[2]] });
    const rim = (w, s, out) => { const h = Math.floor(w), f = w - h, [u, v] = h === 0 ? [lerp(us[0], us.at(-1), f), vs[0]] : h === 1 ? [us.at(-1), lerp(vs[0], vs.at(-1), f)] : h === 2 ? [lerp(us.at(-1), us[0], f), vs.at(-1)] : [us[0], lerp(vs.at(-1), vs[0], f)]; return displaced(at, () => s * t / 2)(u, v, out); };
    for (let h = 0; h < 4; h++) { const n2 = (h % 2 ? vs.length : us.length) - 1; this.grid((w, s, out) => rim(Math.min(w, h + 0.999999), s, out), range(n2, h, h + 0.999999), [-1, 1], { away: q }); } return this;
  }
  // A flat or bowed lid over a section: fans from its middle.
  lid(points, normal) {
    let x = 0, y = 0, z = 0; for (const p of points) { x += p[0]; y += p[1]; z += p[2]; } const n = points.length; x /= n; y /= n; z /= n;
    const c = this.vertex(x, y, z, ...normal, 0, 0), first = this.count; for (const p of points) this.vertex(p[0], p[1], p[2], ...normal, p[0] - x + (p[2] - z), p[1] - y);
    const a = points[0], b = points[1], cx = (a[1] - y) * (b[2] - z) - (a[2] - z) * (b[1] - y), cy = (a[2] - z) * (b[0] - x) - (a[0] - x) * (b[2] - z), cz = (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x), good = cx * normal[0] + cy * normal[1] + cz * normal[2] > 0;
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; if (good) this.tri(c, first + k, first + m); else this.tri(c, first + m, first + k); } return this;
  }
  // A tube along points (rounded where it bends): radius a number or a function of the share of the way; flat: [across, up] factors.
  tube(points, radius, { sides = 12, along = null, closed = false, bend = 0.3, flat = null, up = [0, 1, 0], caps = true, straight = false } = {}) {
    const P = points.map((p) => new THREE.Vector3(...p)), path = P.length === 2 ? new THREE.LineCurve3(P[0], P[1]) : straight ? rounded(P, bend, closed) : new THREE.CatmullRomCurve3(P, closed, 'centripetal');
    const n = along || (P.length === 2 ? 1 : Math.max(8, P.length * 6)), r = typeof radius === 'function' ? radius : () => radius;
    const T = new THREE.Vector3(), side = new THREE.Vector3(), top = new THREE.Vector3(...up), prev = new THREE.Vector3(), length = path.getLength(), C = new THREE.Vector3(), rings = [];
    const place = (t, scale, shift, nz) => {
      path.getPointAt(t, C); path.getTangentAt(t, T); if (!prev.lengthSq()) { side.crossVectors(top, T); if (side.lengthSq() < 1e-6) side.set(1, 0, 0).cross(T); } else side.copy(prev).addScaledVector(T, -prev.dot(T)); side.normalize(); prev.copy(side); top.crossVectors(T, side);
      const rr = r(t) * scale, fa = flat ? flat[0] : 1, fb = flat ? flat[1] : 1; rings.push(this.count);
      for (let k = 0; k <= sides; k++) { const a = 2 * Math.PI * k / sides, c = Math.cos(a), s = Math.sin(a), x = side.x * c * rr * fa + top.x * s * rr * fb + T.x * shift, y = side.y * c * rr * fa + top.y * s * rr * fb + T.y * shift, z = side.z * c * rr * fa + top.z * s * rr * fb + T.z * shift; let mx = side.x * c / fa + top.x * s / fb, my = side.y * c / fa + top.y * s / fb, mz = side.z * c / fa + top.z * s / fb; const l = Math.hypot(mx, my, mz) || 1, w = Math.sqrt(1 - nz * nz); this.vertex(C.x + x, C.y + y, C.z + z, mx / l * w + T.x * nz, my / l * w + T.y * nz, mz / l * w + T.z * nz, a * r(t), t * length); }
    };
    if (caps && !closed) { const R = r(0); for (const a of [90, 55, 25]) place(0, Math.max(Math.cos(a * Math.PI / 180), 0.001), -Math.sin(a * Math.PI / 180) * R * 0.35, -Math.sin(a * Math.PI / 180)); }
    for (let k = 0; k <= n; k++) place(k / n, 1, 0, 0);
    if (caps && !closed) { const R = r(1); for (const a of [25, 55, 90]) place(1, Math.max(Math.cos(a * Math.PI / 180), 0.001), Math.sin(a * Math.PI / 180) * R * 0.35, Math.sin(a * Math.PI / 180)); }
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < sides; j++) { const a = rings[k] + j, b = rings[k + 1] + j; this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1); }
    return this;
  }
  // A turned part about an axis: profile [[along, radius, sharp?]...]; sharp corners are split so that they stay crisp.
  turned(profile, { sides = 32, axis = 'x', from = 0, to = 2 * Math.PI } = {}) {
    const runs = [[]]; for (const p of profile) { runs.at(-1).push(p); if (p[2]) runs.push([p]); }
    for (const run of runs) {
      if (run.length < 2) continue; const m = run.length, normals = [];
      for (let k = 0; k < m; k++) { const a = run[Math.max(0, k - 1)], b = run[Math.min(m - 1, k + 1)]; let dx = b[0] - a[0], dr = b[1] - a[1]; if (k > 0 && k < m - 1) { const l0 = Math.hypot(run[k][0] - a[0], run[k][1] - a[1]) || 1, l1 = Math.hypot(b[0] - run[k][0], b[1] - run[k][1]) || 1; dx = (run[k][0] - a[0]) / l0 + (b[0] - run[k][0]) / l1; dr = (run[k][1] - a[1]) / l0 + (b[1] - run[k][1]) / l1; } const l = Math.hypot(dx, dr) || 1; normals.push([-dr / l, dx / l]); }
      const start = this.count; let len = 0;
      for (let k = 0; k < m; k++) { if (k) len += Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1]); for (let j = 0; j <= sides; j++) { const a = lerp(from, to, j / sides), c = Math.cos(a), s = Math.sin(a), [along, r] = run[k], [na, nr] = normals[k]; if (axis === 'x') this.vertex(along, r * c, r * s, na, nr * c, nr * s, a * r, len); else if (axis === 'y') this.vertex(r * s, along, r * c, nr * s, na, nr * c, a * r, len); else this.vertex(r * c, r * s, along, nr * c, nr * s, na, a * r, len); } }
      for (let k = 0; k < m - 1; k++) for (let j = 0; j < sides; j++) { const a = start + k * (sides + 1) + j, b = a + sides + 1; this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1); }
    }
    return this;
  }
  // Any three.js geometry, placed.
  add(geometry, matrix = null) {
    const g = geometry, P = g.attributes.position, M = g.attributes.normal, U = g.attributes.uv, start = this.count, before = this.at; if (matrix) this.place(before ? before.clone().multiply(matrix) : matrix);
    for (let k = 0; k < P.count; k++) this.vertex(P.getX(k), P.getY(k), P.getZ(k), M.getX(k), M.getY(k), M.getZ(k), U ? U.getX(k) : 0, U ? U.getY(k) : 0);
    const I = g.index, n = I ? I.count : P.count; for (let k = 0; k < n; k += 3) { const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, c = I ? I.getX(k + 2) : k + 2; this.tri(start + a, start + b, start + c); }
    this.place(before); return this;
  }
  // A plate cut from a sheet: outline [[x, y, radius]...] in its own plane, with holes; `t` thick, edges broken by `edge`.
  plate(outline, t, matrix, { holes = [], edge = 0.0008, steps = 5, bow = null } = {}) {
    const shape = new THREE.Shape(cornered(outline, steps)); for (const h of holes) shape.holes.push(new THREE.Path(Array.isArray(h) ? cornered(h, steps) : ring(h, 16)));
    let g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(t - 2 * edge, 1e-5), bevelEnabled: edge > 0, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 1, curveSegments: steps }); g.translate(0, 0, edge - t / 2);
    if (bow) { const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = bow(P.getX(k), P.getY(k), P.getZ(k)); P.setXYZ(k, q[0], q[1], q[2]); } g.deleteAttribute('normal'); }
    g = toCreasedNormals(g, 0.6); const U = g.attributes.uv, P = g.attributes.position; for (let k = 0; k < P.count; k++) U.setXY(k, P.getX(k), P.getY(k)); this.add(g, matrix); g.dispose(); return this;
  }
  // everything another build holds, after this one's own (used for the plainer shape that only throws the shadow)
  append(other) { const first = this.count; for (const k of ['p', 'n', 'uv', 'c', 's']) for (const v of other[k]) this[k].push(v); for (const v of other.i) this.i.push(first + v); return this; }
  // the same thing on both sides
  mirrored(fn) { const before = this.at; this.place(before); fn(1); this.place((before || new THREE.Matrix4()).clone().multiply(new THREE.Matrix4().makeScale(-1, 1, 1))); fn(-1); this.place(before); return this; }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.count, c = new Uint8Array(n * 3), s = new Uint8Array(n * 4);
    for (let k = 0; k < 3 * n; k++) c[k] = Math.round(255 * clamp(Math.pow(this.c[k], 1 / 2.2))); for (let k = 0; k < 4 * n; k++) s[k] = Math.round(255 * clamp(this.s[k]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); const m = new Int16Array(3 * n); for (let k = 0; k < 3 * n; k++) m[k] = Math.round(32767 * clamp(this.n[k], -1, 1)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aTint', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('aLook', new THREE.BufferAttribute(s, 4, true));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
const V = new THREE.Vector3(), N = new THREE.Vector3();

// Moves a surface along its own normal by d(u, v).
export function displaced(at, d) {
  const a = [0, 0, 0], b = [0, 0, 0];
  return (u, v, out) => {
    const k = d(u, v); at(u, v, out); if (!k) return out;
    at(u + 1e-4, v, a); at(u - 1e-4, v, b); const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2]; at(u, v + 1e-3, a); at(u, v - 1e-3, b); const vx = a[0] - b[0], vy = a[1] - b[1], vz = a[2] - b[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; out[0] += nx / l * k; out[1] += ny / l * k; out[2] += nz / l * k; return out;
  };
}
export function cornered(points, steps = 5) {
  const s = points.flatMap(([x, y, r = 0]) => [x, y, r, 0]), out = [], q = [0, 0], n = points.length;
  for (let k = 0; k < n; k++) { const r = s[4 * k + 2]; if (r > 0) for (let i = 0; i <= steps; i++) { sectionPoint(s, 2 * k + 0.9999 * i / steps, true, q); out.push(new THREE.Vector2(q[0], q[1])); } else out.push(new THREE.Vector2(points[k][0], points[k][1])); }
  return out;
}
export function ring({ x, y, r }, n = 16) { return Array.from({ length: n }, (unused, k) => new THREE.Vector2(x + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n))); }
// A polyline with its corners rounded off by a radius.
export function rounded(P, radius, closed = false) {
  const path = new THREE.CurvePath(), n = P.length, ends = [];
  for (let k = 0; k < n; k++) {
    if (!closed && (k === 0 || k === n - 1)) { ends.push([P[k], P[k], P[k]]); continue; }
    const a = P[(k - 1 + n) % n], b = P[(k + 1) % n], p = P[k], u = a.clone().sub(p), w = b.clone().sub(p), lu = u.length(), lw = w.length(); u.normalize(); w.normalize();
    const half = Math.acos(clamp(u.dot(w), -0.9999, 0.9999)) / 2, d = Math.min(radius / Math.tan(half), 0.48 * lu, 0.48 * lw); ends.push([p.clone().addScaledVector(u, d), p, p.clone().addScaledVector(w, d)]);
  }
  for (let k = 0; k < n; k++) { const e = ends[k]; if (e[0] !== e[1]) path.add(new THREE.CubicBezierCurve3(e[0], e[0].clone().lerp(e[1], 0.62), e[2].clone().lerp(e[1], 0.62), e[2])); if (k < n - 1 || closed) path.add(new THREE.LineCurve3(e[2], ends[(k + 1) % n][0])); }
  return path;
}
// An aerofoil turned upside down (it pushes down): chord 1, thickest `t`, camber `c`; v from the tail over one side and back.
export function foil(t, c, blunt = 0.004) {
  return (v, out) => { // v 0..1: upper tail -> nose -> lower tail
    const s = v < 0.5 ? 1 : -1, w = Math.abs(1 - 2 * v), x = w * w * (3 - 2 * w) * 0.35 + w * w * 0.65, y = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4) + blunt * x;
    const m = 0.42, k = x < m ? c / (m * m) * (2 * m * x - x * x) : c / ((1 - m) ** 2) * (1 - 2 * m + 2 * m * x - x * x); out[0] = x; out[1] = s * y - k; return out;
  };
}
// A block with its edges and corners broken: 44 triangles, all of them flat.
export function brick(x, y, z, c = 0.0015) {
  const h = [x / 2, y / 2, z / 2], P = [], M = [], I = [], poly = (pts, n) => { const k = P.length / 3, l = Math.hypot(...n), [a, b, d] = pts, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), out = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > 0; for (const p of pts) { P.push(...p); M.push(n[0] / l, n[1] / l, n[2] / l); } for (let i = 1; i < pts.length - 1; i++) I.push(k, ...(out ? [k + i, k + i + 1] : [k + i + 1, k + i])); }, put = (a, b, d, va, vb, vd) => { const p = [0, 0, 0]; p[a] = va; p[b] = vb; p[d] = vd; return p; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3; for (const s of [-1, 1]) { poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => put(a, b, d, s * h[a], i * (h[b] - c), j * (h[d] - c))), put(a, b, d, s, 0, 0)); for (const t of [-1, 1]) poly([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, j]) => put(a, b, d, i * (h[a] - c), s * (h[b] - (j ? c : 0)), t * (h[d] - (j ? 0 : c)))), put(a, b, d, 0, s, t)); } }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const w of [-1, 1]) poly([[0, 1, 1], [1, 0, 1], [1, 1, 0]].map(([i, j, k]) => [s * (h[0] - i * c), t * (h[1] - j * c), w * (h[2] - k * c)]), [s, t, w]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}
export const matrix = ({ at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], order = 'XYZ' } = {}) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, order)), new THREE.Vector3(...(typeof scale === 'number' ? [scale, scale, scale] : scale)));
