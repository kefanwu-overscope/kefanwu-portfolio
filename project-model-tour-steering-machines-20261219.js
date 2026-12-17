// realism-20261217 (the machines of steering's Fabrication chapter): the owner said the machines looked fake and not fine
// enough. This module draws them as a machine shop would show them: painted castings, ground ways and jaws, black-oxide
// screws, a carbide insert; each part's own ambient occlusion baked per vertex from its own solids (no texture, no
// download); and a shop look in the shader (the finish per vertex, a soft rim light, and a part's presence shown by an
// ordered dither instead of a whitening fade). The machines stay schematic and unbranded (no make, no marks; sizes read
// off common bench lathes, not recorded; tools/model-tour/README.md). Three-free: plain arrays, so the tests and the
// clearance check build exactly the geometry that is drawn.
const MM = 0.006125; // source units per millimetre (as the steering module's)

// ---- colours and finishes ----
// Finishes (the shader's per-vertex id): 0 painted casting (semi-gloss enamel), 1 ground steel (fine streaks along the
// part's local x), 2 dark steel and black oxide, 3 coated carbide, 4 a thread or rack (dark grooves along local x),
// 5 black plastic and rubber, 6 turned steel (rings round local z).
export const FINISH = Object.freeze({ paint: 0, ground: 1, dark: 2, carbide: 3, thread: 4, black: 5, turned: 6, table: 7 });
// The machines' colours (sRGB; a warm grey enamel, neutral steels; no blue: each colour's blue at most its red, and all
// darker than the bar's bright steel).
export const SHOP_COLOURS = Object.freeze({
  paint: '#6d6b66', paintDark: '#53524e', pan: '#5c5b57', ground: '#8e8c87', turned: '#85837e', jaw: '#908e89', jawTooth: '#77756f',
  oxide: '#3a3938', screw: '#2d2c2b', insert: '#262626', black: '#1d1d1c', gap: '#161615', way: '#8a8883', vface: '#77756f', strap: '#6e6c67', stirrup: '#4b4a47',
});
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

// ---- affine transforms (3 x 4, row-major) ----
const IDENTITY = Object.freeze([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
export const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
// local z laid along x (a turned solid along a machine's axis): (x, y, z) -> (z, y, -x)
export const ALONG_X = Object.freeze([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0]);
// local z laid along y: (x, y, z) -> (x, z, -y)
export const ALONG_Y = Object.freeze([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0]);
function compose(a, b) {
  const m = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) m[4 * r + c] = a[4 * r] * b[c] + a[4 * r + 1] * b[4 + c] + a[4 * r + 2] * b[8 + c];
    m[4 * r + 3] = a[4 * r] * b[3] + a[4 * r + 1] * b[7] + a[4 * r + 2] * b[11] + a[4 * r + 3];
  }
  return m;
}
export const chain = (...ms) => ms.reduce((a, b) => compose(a, b), IDENTITY);
const apply = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
// the inverse of a rotation and translation
const invert = (m) => { const R = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; return [R[0], R[1], R[2], -(R[0] * m[3] + R[1] * m[7] + R[2] * m[11]), R[3], R[4], R[5], -(R[3] * m[3] + R[4] * m[7] + R[5] * m[11]), R[6], R[7], R[8], -(R[6] * m[3] + R[7] * m[7] + R[8] * m[11])]; };

// ---- signed distances (for the occlusion) ----
function sdPolygon(px, py, v) {
  const n = v.length / 2;
  let d = (px - v[0]) ** 2 + (py - v[1]) ** 2, s = 1;
  for (let i = 0, j = n - 1; i < n; j = i, i++) {
    const ex = v[2 * j] - v[2 * i], ey = v[2 * j + 1] - v[2 * i + 1], wx = px - v[2 * i], wy = py - v[2 * i + 1];
    const k = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
    const bx = wx - ex * k, by = wy - ey * k;
    d = Math.min(d, bx * bx + by * by);
    const c1 = py >= v[2 * i + 1], c2 = py < v[2 * j + 1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
// (no allocation: called a few million times per machine)
function primDistance(prim, x, y, z) {
  const m = prim.inv, qx = m[0] * x + m[1] * y + m[2] * z + m[3], qy = m[4] * x + m[5] * y + m[6] * z + m[7], qz = m[8] * x + m[9] * y + m[10] * z + m[11];
  if (prim.type === 0) {
    const dx = Math.abs(qx - prim.c[0]) - prim.h[0], dy = Math.abs(qy - prim.c[1]) - prim.h[1], dz = Math.abs(qz - prim.c[2]) - prim.h[2];
    const ox = dx > 0 ? dx : 0, oy = dy > 0 ? dy : 0, oz = dz > 0 ? dz : 0, inside = Math.max(dx, dy, dz);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + (inside < 0 ? inside : 0);
  }
  if (prim.type === 1) { const rx = qx - prim.x, ry = qy - prim.y; return sdPolygon(qz, Math.sqrt(rx * rx + ry * ry), prim.poly); }
  // a prism: its polygon in x-y, from z0 to z1
  const d2 = sdPolygon(qx, qy, prim.poly), dz = Math.max(prim.z0 - qz, qz - prim.z1);
  const o2 = d2 > 0 ? d2 : 0, oz = dz > 0 ? dz : 0, inside = Math.max(d2, dz);
  return (inside < 0 ? inside : 0) + Math.sqrt(o2 * o2 + oz * oz);
}

// ---- the shop's mesh builder ----
// Local millimetres; each face subdivided to at most `res` mm (so the occlusion, per vertex, has the vertices to show
// on); a colour and a finish per vertex; every solid added also kept as a signed distance for the occlusion. With
// mirrorZ the whole part is mirrored in its local z (a turning tool on the other side of its axis), its faces turned.
export function shopMesh({ res = 6, mirrorZ = false } = {}) {
  const P = [], I = [], C = [], F = [], prims = [];
  let colour = linear(SHOP_COLOURS.paint), finish = FINISH.paint, xf = IDENTITY;
  const api = {
    paint(hex, fin) { colour = linear(hex); finish = fin; return api; },
    at(m, build) { const prev = xf; xf = compose(prev, m); build(); xf = prev; return api; },
    // (stage 2: apply written out, the same sums in the same order: no array per vertex)
    vertex(p) {
      const m = xf;
      P.push(m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]);
      C.push(colour[0], colour[1], colour[2]); F.push(finish); return P.length / 3 - 1;
    },
    tri(a, b, c) { I.push(a, b, c); },
    // a solid's distance for the occlusion (local to the current transform), with its bounds (local lo to hi) as a
    // box in the part's frame, to look only at the solids near each vertex
    occlude(prim, lo, hi) {
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let k = 0; k < 8; k++) {
        const q = apply(xf, [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]]);
        for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], q[a]); box[a + 3] = Math.max(box[a + 3], q[a]); }
      }
      prims.push({ ...prim, type: { box: 0, rev: 1, prism: 2 }[prim.type], inv: invert(xf), box });
    },
    count: () => P.length / 3,
  };
  // A flat polygon, wound to face away from `inside`; a quad is subdivided to the grid.
  api.face = (points, inside, step = res) => {
    const [a, b, c] = points, n = cross(sub(b, a), sub(c, a)), mid = points.reduce((s, p) => add(s, p), [0, 0, 0]).map((v) => v / points.length);
    const ordered = dot(n, sub(mid, inside)) < 0 ? [...points].reverse() : points;
    if (ordered.length === 4) {
      const [p0, p1, p2, p3] = ordered, nu = Math.max(1, Math.ceil(len(sub(p1, p0)) / step)), nv = Math.max(1, Math.ceil(len(sub(p3, p0)) / step)), ids = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv;
        const w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = u * v, w3 = (1 - u) * v;
        ids.push(api.vertex([w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0], w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1], w0 * p0[2] + w1 * p1[2] + w2 * p2[2] + w3 * p3[2]]));
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = j * (nu + 1) + i;
        api.tri(ids[k], ids[k + 1], ids[k + nu + 2]); api.tri(ids[k], ids[k + nu + 2], ids[k + nu + 1]);
      }
      return;
    }
    const ids = ordered.map((p) => api.vertex(p));
    for (let k = 1; k + 1 < ids.length; k++) api.tri(ids[0], ids[k], ids[k + 1]);
  };
  // A box from lo to hi with every edge bevelled by c (its 6 faces, 12 bevels, 8 corners).
  api.box = (lo, hi, c = 0, { occlude = true, step = res } = {}) => {
    const centre = [0, 1, 2].map((a) => (lo[a] + hi[a]) / 2);
    c = Math.max(0, Math.min(c, ...[0, 1, 2].map((a) => (hi[a] - lo[a]) / 2 - 1e-3)));
    const Pt = (ext, sg) => [0, 1, 2].map((a) => (a === ext ? (sg[a] > 0 ? hi[a] : lo[a]) : (sg[a] > 0 ? hi[a] - c : lo[a] + c)));
    const signs = (a, va, b, vb, d, vd) => { const sg = [0, 0, 0]; sg[a] = va; sg[b] = vb; sg[d] = vd; return sg; };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3, d = (a + 2) % 3;
      for (const sa of [-1, 1]) api.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sb, sd]) => Pt(a, signs(a, sa, b, sb, d, sd))), centre, step);
      if (c > 0) for (const sb of [-1, 1]) for (const sd of [-1, 1]) {
        api.face([Pt(b, signs(a, -1, b, sb, d, sd)), Pt(b, signs(a, 1, b, sb, d, sd)), Pt(d, signs(a, 1, b, sb, d, sd)), Pt(d, signs(a, -1, b, sb, d, sd))], centre, step);
      }
    }
    if (c > 0) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) api.face([0, 1, 2].map((a) => Pt(a, [sx, sy, sz])), centre);
    if (occlude) api.occlude({ type: 'box', c: centre, h: [0, 1, 2].map((a) => (hi[a] - lo[a]) / 2) }, lo, hi);
    return api;
  };
  // A solid of revolution about local z (centred at x, y): a profile of [z, r] points traced with the solid on its
  // right (z to the right, r up: clockwise round a ring, or from the axis at the back round the outside back to it);
  // each step a band of its own (crisp edges), long bands cut into rings no more than res apart.
  api.turned = (profile, { segments = 48, x = 0, y = 0, occlude = true, phase = 0 } = {}) => {
    for (let i = 0; i + 1 < profile.length; i++) {
      const [[z0, r0], [z1, r1]] = [profile[i], profile[i + 1]];
      if ((r0 === 0 && r1 === 0) || (z0 === z1 && r0 === r1)) continue;
      const rings = Math.max(1, Math.ceil(Math.hypot(z1 - z0, r1 - r0) / res)), ids = [];
      for (let j = 0; j <= rings; j++) {
        const f = j / rings, z = z0 + (z1 - z0) * f, r = r0 + (r1 - r0) * f;
        ids.push(Array.from({ length: segments }, (unused, k) => { const a = phase + 2 * Math.PI * k / segments; return api.vertex([x + r * Math.cos(a), y + r * Math.sin(a), z]); }));
      }
      for (let j = 0; j < rings; j++) for (let k = 0; k < segments; k++) {
        const n = (k + 1) % segments;
        api.tri(ids[j][k], ids[j][n], ids[j + 1][n]); api.tri(ids[j][k], ids[j + 1][n], ids[j + 1][k]);
      }
    }
    if (occlude) {
      const rMax = Math.max(...profile.map((p) => p[1])), zs = profile.map((p) => p[0]), z0 = Math.min(...zs), z1 = Math.max(...zs);
      api.occlude({ type: 'rev', x, y, poly: profile.flatMap(([z, r]) => [z, r]) }, [x - rMax, y - rMax, z0], [x + rMax, y + rMax, z1]);
    }
    return api;
  };
  // A convex prism: a polygon in local x-y ([x, y], counter-clockwise), from z0 to z1.
  api.prism = (polygon, z0, z1, { occlude = true } = {}) => {
    const n = polygon.length, cx = polygon.reduce((s, p) => s + p[0], 0) / n, cy = polygon.reduce((s, p) => s + p[1], 0) / n, inside = [cx, cy, (z0 + z1) / 2];
    for (let k = 0; k < n; k++) { const [a, b] = [polygon[k], polygon[(k + 1) % n]]; api.face([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], inside); }
    api.face(polygon.map(([x, y]) => [x, y, z1]), inside); api.face(polygon.map(([x, y]) => [x, y, z0]), inside);
    if (occlude) api.occlude({ type: 'prism', poly: polygon.flat(), z0, z1 }, [Math.min(...polygon.map((q) => q[0])), Math.min(...polygon.map((q) => q[1])), z0], [Math.max(...polygon.map((q) => q[0])), Math.max(...polygon.map((q) => q[1])), z1]);
    return api;
  };
  // A socket head cap screw's head, flush or standing on a face (local z up from the face): its head, a dark hex socket.
  api.capScrew = (r, h, { sunk = 0 } = {}) => {
    const e = Math.min(0.35, 0.4 * (h + sunk));
    api.paint(SHOP_COLOURS.screw, FINISH.dark).turned([[-sunk, 0], [-sunk, r], [h - e, r], [h, r - e], [h, 0]], { segments: 24 });
    api.paint(SHOP_COLOURS.gap, FINISH.black).turned([[h + 0.02, 0.58 * r], [h + 0.02, 0]], { segments: 6, occlude: false, phase: Math.PI / 6 });
    return api;
  };
  // A handwheel about local z (its hub at z 0 to hub, its rim at z rim, radius R), three spokes and a black handle.
  api.handwheel = (R, { hub = 8, rimAt = 4, tube = 2.6, handle = 22, spokes = 3, hubR = 7 } = {}) => {
    api.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, hubR], [hub - 1, hubR], [hub, hubR - 1], [hub, 0]], { segments: 32 });
    const t = tube;
    api.paint(SHOP_COLOURS.paintDark, FINISH.paint).turned([[rimAt - t, R - t * 0.2], [rimAt - t * 0.7, R + t * 0.7], [rimAt + t * 0.7, R + t * 0.7], [rimAt + t, R - t * 0.2], [rimAt + t * 0.6, R - t], [rimAt - t * 0.6, R - t], [rimAt - t, R - t * 0.2]], { segments: 48 });
    for (let k = 0; k < spokes; k++) api.at(Rz(2 * Math.PI * k / spokes + Math.PI / 2), () => api.box([hubR - 1, -t * 0.55, rimAt - t * 0.45], [R - t * 0.6, t * 0.55, rimAt + t * 0.45], 0.4));
    api.at(T(R * 0.78 * Math.cos(-Math.PI / 6), R * 0.78 * Math.sin(-Math.PI / 6), rimAt), () => {
      api.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 1.8], [4, 1.8], [4, 0]], { segments: 16 });
      api.paint(SHOP_COLOURS.black, FINISH.black).turned([[3, 0], [3, 3.4], [4.2, 3.9], [handle - 2, 3.9], [handle, 3.2], [handle, 0]], { segments: 20 });
    });
    return api;
  };
  // The part in source units: positions, indices, colours, and tourShop (finish, occlusion), its occlusion baked. With
  // defer the occlusion is left to the part's bake(ms): it bakes for about that long and says whether it is done (the
  // renderer bakes in slices between frames, and at once if the part is shown first); the occlusion reads 1 till then.
  api.done = ({ occlusion = true, strength = 1, defer = false } = {}) => {
    const n = P.length / 3, position = new Float32Array(3 * n), shop = new Float32Array(2 * n), index = new Uint32Array(I.length);
    for (let v = 0; v < n; v++) {
      position[3 * v] = P[3 * v] * MM; position[3 * v + 1] = P[3 * v + 1] * MM; position[3 * v + 2] = (mirrorZ ? -1 : 1) * P[3 * v + 2] * MM;
      shop[2 * v] = F[v]; shop[2 * v + 1] = 1;
    }
    for (let t = 0; t < I.length; t += 3) { index[t] = I[t]; index[t + 1] = mirrorZ ? I[t + 2] : I[t + 1]; index[t + 2] = mirrorZ ? I[t + 1] : I[t + 2]; }
    const built = { position, index, color: new Float32Array(C), attributes: { tourShop: { array: shop, size: 2 } } };
    if (occlusion && prims.length) {
      const bake = occlusionBaker(P, I, prims, shop, strength);
      if (defer) built.bake = bake; else bake(Infinity);
    }
    return built;
  };
  return api;
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

// The occlusion per vertex (the classic signed-distance estimate): along the vertex's normal at a few heights h, how
// much nearer the part's own solids are than h; nothing on an open flat face, darker in corners, slots and under
// overhangs. Only the solids within reach of each vertex are looked at.
export const OCCLUSION = Object.freeze({ heights: Object.freeze([0.7, 1.8, 3.6, 6.5, 11]), weights: Object.freeze([1, 0.85, 0.7, 0.5, 0.35]), gain: 0.42, floor: 0.22 });
// A part built the same twice (the second setup's tool, tailstock and headstock are the first's) is baked once: the
// finished occlusion kept by a hash of the part's vertices, triangles, solids and strength.
const BAKED = new Map();
function bakeKey(P, I, prims, strength) {
  let h = 2166136261 >>> 0;
  const mix = (x) => { h = Math.imul(h ^ (Math.round(x * 4096) | 0), 16777619) >>> 0; };
  for (let k = 0; k < P.length; k++) mix(P[k]);
  for (let k = 0; k < I.length; k += 7) mix(I[k]);
  for (const prim of prims) for (const x of prim.box) mix(x);
  return `${P.length}:${I.length}:${prims.length}:${strength}:${h}`;
}
// (stage 2: the key and the vertex normals are worked out in the first slice, not when the part is built: the tour's
// first frame builds every part, and these were about a sixth of it; a part built the same as one already baked by
// then takes that one's occlusion)
function occlusionBaker(P, I, prims, shop, strength) {
  const n = P.length / 3;
  let N = null, key = null;
  const start = () => {
    key = bakeKey(P, I, prims, strength);
    const kept = BAKED.get(key);
    if (kept) { for (let k = 0; k < n; k++) shop[2 * k + 1] = kept[k]; v = n; return; }
    N = new Float64Array(3 * n);
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
      const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
      const vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const w of [a, b, c]) { N[3 * w] += nx; N[3 * w + 1] += ny; N[3 * w + 2] += nz; }
    }
  };
  const heights = OCCLUSION.heights, weights = OCCLUSION.weights, reach = heights[heights.length - 1] + 0.5, near = [];
  let v = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  return (ms) => {
    const end = now() + ms;
    if (key === null) start();
    for (; v < n; v++) {
      if ((v & 31) === 0 && v && now() > end) return false; // (every 32 vertices, not 256: a slice keeps near its budget even before the code is optimised)
      const l = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]);
      if (!(l > 0)) continue;
      const nx = N[3 * v] / l, ny = N[3 * v + 1] / l, nz = N[3 * v + 2] / l, px = P[3 * v], py = P[3 * v + 1], pz = P[3 * v + 2];
      near.length = 0;
      for (const prim of prims) {
        const b = prim.box;
        if (px > b[0] - reach && px < b[3] + reach && py > b[1] - reach && py < b[4] + reach && pz > b[2] - reach && pz < b[5] + reach) near.push(prim);
      }
      if (!near.length) continue;
      let occ = 0;
      for (let i = 0; i < heights.length; i++) {
        const h = heights[i], x = px + nx * h, y = py + ny * h, z = pz + nz * h;
        let d = Infinity;
        for (let k = 0; k < near.length && d > 0; k++) { const prim = near[k], b = prim.box; if (x > b[0] - h && x < b[3] + h && y > b[1] - h && y < b[4] + h && z > b[2] - h && z < b[5] + h) d = Math.min(d, primDistance(prim, x, y, z)); }
        if (d < h) occ += weights[i] * Math.min(1, (h - Math.max(d, 0)) / h);
      }
      shop[2 * v + 1] = Math.max(OCCLUSION.floor, 1 - OCCLUSION.gain * strength * occ);
    }
    if (!BAKED.has(key)) { const out = new Float32Array(n); for (let k = 0; k < n; k++) out[k] = shop[2 * k + 1]; BAKED.set(key, out); }
    return true;
  };
}

// A part built by the older builders (plain positions, indices and colours), given the shop look: each vertex's
// finish read off its colour (the nearest of `finishes`, [hex, finish] pairs), and no occlusion of its own.
export function shopWrap(built, finishes) {
  const n = built.position.length / 3, shop = new Float32Array(2 * n), table = finishes.map(([hex, finish]) => [linear(hex), finish]);
  for (let v = 0; v < n; v++) {
    const c = [built.color[3 * v], built.color[3 * v + 1], built.color[3 * v + 2]];
    let best = 0, bestD = Infinity;
    table.forEach(([value], k) => { const d = (value[0] - c[0]) ** 2 + (value[1] - c[1]) ** 2 + (value[2] - c[2]) ** 2; if (d < bestD) { bestD = d; best = k; } });
    shop[2 * v] = table[best][1]; shop[2 * v + 1] = 1;
  }
  return { ...built, attributes: { ...(built.attributes || {}), tourShop: { array: shop, size: 2 } } };
}

// ---- the shop look (a shader patch the renderer applies as given: proceduralMaterial's `shader`) ----
// Per vertex: the finish and the baked occlusion (tourShop). Per fragment: the finish's roughness and metalness, with
// fine grain (orange peel on the enamel, grinding streaks on ground steel, turning rings, thread grooves) faded out
// where it would come finer than a pixel (no shimmer); the occlusion on the room's light and a little on the key's;
// a soft rim light from above and behind (in the shader's own lighting: a scene light would re-link every program);
// and the part's presence (the pose's fade.presence, 0 to 1) as a screen-door dither (interleaved gradient noise: a fine
// grain, not a grid) with the drawn pixels lightened toward the page as it goes, so a machine comes and goes as a whole,
// never as a see-through ghost or a white shape over the work.
const GLSL_NOISE = `
float shopHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float shopNoise(vec3 p) {
	vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(shopHash(i), shopHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(shopHash(i + vec3(0.0, 1.0, 0.0)), shopHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
		mix(mix(shopHash(i + vec3(0.0, 0.0, 1.0)), shopHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(shopHash(i + vec3(0.0, 1.0, 1.0)), shopHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float shopScreen(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`;
export const SHOP_LOOK = Object.freeze({
  rim: Object.freeze({ direction: Object.freeze([-0.28, 0.62, -0.73]), colour: Object.freeze([1.05, 1.03, 1.0]) }),
  occlusion: Object.freeze({ indirect: 1, specular: 0.85, direct: 0.35 }),
  // how far toward the page a dissolving machine's drawn pixels are lightened at presence 0
  fadeLift: 0.6,
});
export const SHOP_SHADER = Object.freeze({
  key: 'tour-shop-2',
  // the fade's uniforms (uTourFocus, uTourRange, uTourPresence), which the renderer sets from the pose's fade
  fade: true,
  uniforms: Object.freeze({ uShopRimDir: SHOP_LOOK.rim.direction, uShopRim: SHOP_LOOK.rim.colour }),
  vertexHead: 'attribute vec2 tourShop;\nvarying vec2 vShop;\nvarying vec3 vShopLocal;',
  vertex: Object.freeze([['#include <begin_vertex>', `#include <begin_vertex>\n\tvShop = tourShop;\n\tvShopLocal = position * ${(1 / MM).toFixed(6)};`]]),
  fragmentHead: `uniform float uTourPresence;\nuniform vec3 uShopRimDir;\nuniform vec3 uShopRim;\nvarying vec2 vShop;\nvarying vec3 vShopLocal;\n${GLSL_NOISE}`,
  fragmentStart: '\n\tif (uTourPresence < 0.999 && shopScreen(gl_FragCoord.xy) >= uTourPresence) discard;',
  fragment: Object.freeze([
    ['#include <color_fragment>', `#include <color_fragment>
	float shopF = floor(vShop.x + 0.5);
	vec3 shopP = vShopLocal;
	float shopPixel = length(fwidth(shopP));
	float shopFine = shopNoise(shopP * 1.4) - 0.5, shopBroad = shopNoise(shopP * 0.05 + 7.1) - 0.5;
	float shopFineK = 1.0 - smoothstep(0.25, 0.6, shopPixel * 1.4);
	float shopRough = 0.5, shopMetal = 0.0;
	if (shopF < 0.5) {
		shopRough = 0.44 + 0.16 * shopFine * shopFineK + 0.10 * shopBroad;
		diffuseColor.rgb *= 1.0 + 0.08 * shopBroad + 0.05 * shopFine * shopFineK;
	} else if (shopF < 1.5) {
		float shopS = shopNoise(vec3(shopP.x * 0.05, shopP.y * 2.4, shopP.z * 2.4)) - 0.5;
		float shopSK = 1.0 - smoothstep(0.3, 0.7, length(fwidth(shopP.yz)) * 2.4);
		shopRough = 0.32 + 0.10 * shopS * shopSK + 0.06 * shopBroad; shopMetal = 0.9;
		diffuseColor.rgb *= 1.0 + 0.07 * shopS * shopSK;
	} else if (shopF < 2.5) {
		shopRough = 0.40 + 0.08 * shopBroad; shopMetal = 0.78;
	} else if (shopF < 3.5) {
		shopRough = 0.34; shopMetal = 0.55;
	} else if (shopF < 4.5) {
		float shopT = 0.5 + 0.5 * cos(6.2831853 * shopP.x / 1.6);
		float shopTK = 1.0 - smoothstep(0.2, 0.45, fwidth(shopP.x) / 1.6);
		shopRough = 0.42; shopMetal = 0.85; diffuseColor.rgb *= 1.0 - 0.5 * shopT * shopTK;
	} else if (shopF < 5.5) {
		shopRough = 0.55 + 0.08 * shopFine * shopFineK;
	} else if (shopF > 6.5) {
		// (round 6) a big ground face seen from above, a mill's table: the grind's lay along it, satin rather than a
		// mirror (a mirror finish there showed the dark sky over the stage)
		float shopS = shopNoise(vec3(shopP.x * 0.03, shopP.y * 1.2, shopP.z * 1.2)) - 0.5;
		float shopSK = 1.0 - smoothstep(0.3, 0.7, length(fwidth(shopP.yz)) * 1.2);
		shopRough = 0.5 + 0.06 * shopS * shopSK + 0.05 * shopBroad; shopMetal = 0.55;
		diffuseColor.rgb *= 1.0 + 0.04 * shopS * shopSK + 0.03 * shopBroad;
	} else {
		float shopRing = shopNoise(vec3((shopP.z + length(shopP.xy)) * 3.1, 0.0, 0.0)) - 0.5;
		float shopRK = 1.0 - smoothstep(0.3, 0.7, shopPixel * 3.1);
		shopRough = 0.36 + 0.06 * shopRing * shopRK + 0.05 * shopBroad; shopMetal = 0.88;
		diffuseColor.rgb *= 1.0 + 0.035 * shopRing * shopRK + 0.03 * shopBroad;
	}`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(shopRough, 0.06, 1.0);'],
    ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = shopMetal;'],
    ['#include <lights_fragment_end>', `#include <lights_fragment_end>
	{
		IncidentLight shopLight;
		shopLight.color = uShopRim; shopLight.direction = normalize(uShopRimDir); shopLight.visible = true;
		RE_Direct_Physical(shopLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
	}`],
    ['#include <aomap_fragment>', `#include <aomap_fragment>
	{
		float shopAO = clamp(vShop.y, 0.0, 1.0);
		reflectedLight.indirectDiffuse *= mix(1.0, shopAO, ${SHOP_LOOK.occlusion.indirect.toFixed(2)});
		reflectedLight.indirectSpecular *= mix(1.0, shopAO, ${SHOP_LOOK.occlusion.specular.toFixed(2)});
		reflectedLight.directDiffuse *= mix(1.0, shopAO, ${SHOP_LOOK.occlusion.direct.toFixed(2)});
		reflectedLight.directSpecular *= mix(1.0, shopAO, ${SHOP_LOOK.occlusion.direct.toFixed(2)});
	}`],
    ['#include <colorspace_fragment>', `#include <colorspace_fragment>
	gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), ${SHOP_LOOK.fadeLift.toFixed(2)} * (1.0 - uTourPresence));`],
  ]),
});
// The machines' material: white times the vertex colours, the finish from the shader; `machine` (it is a machine part)
// and `clear` (it clears the caption's column) as before.
export const SHOP_MATERIAL = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.5, metalness: 0.5, machine: true, shader: SHOP_SHADER });

// ---- the shaft's lathe (schematic: a bench lathe's parts, in the proportions of a 106 mm chuck) ----
// Machine frames as the steering module places them: a standing part's local X along the spindle, Y the machine's up,
// Z toward the front (the tools); a chuck along local Z toward the work; a turning tool as turningToolGeometry.

// A three-jaw scroll chuck (local Z toward the work, its face at 0): the spindle's flange and the adaptor plate behind
// it, the body (turned, chamfered, a groove), the bore; three stepped hardened jaws in their guides (the guides' gaps
// dark), serrations across each jaw's gripping step, a cap screw between each pair of jaws on the face, a key socket
// on the rim between each pair. Gripping at grip over gripLength, as chuckGeometry.
export function shopChuck({ R, L, grip, gripLength, jaw }, options = {}) {
  const m = shopMesh({ res: 5 }), c = 1.6, back = -L - 0.34 * R, w = jaw ?? Math.max(4, grip * 0.42), bore = grip + 0.4;
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).turned([[back, 0], [back, 0.72 * R - 1], [back + 1, 0.72 * R], [-L - 12, 0.72 * R], [-L - 12, R - 3], [-L, R - 3], [-L, 0]], { segments: 64 });
  // the camlocks' sockets round the spindle's flange
  for (let k = 0; k < 3; k++) m.at(chain(Rz(2 * Math.PI * k / 3 + Math.PI / 3), T(0.72 * R - 0.3, 0, back + 3.4), Ry(Math.PI / 2)), () => m.paint(SHOP_COLOURS.gap, FINISH.black).turned([[0, 0], [0, 2.2], [0.36, 2.2], [0.36, 0]], { segments: 6, occlude: false }));
  m.paint(SHOP_COLOURS.gap, FINISH.black).turned([[-L - 0.5, R - 2.96], [-L - 0.5, R - 2.94], [-L, R - 2.94], [-L, R - 2.96]], { segments: 64, occlude: false });
  m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[-L, 0], [-L, R - c], [-L + c, R], [-0.6 * L - 1, R], [-0.6 * L - 1, R - 0.8], [-0.6 * L + 1, R - 0.8], [-0.6 * L + 1, R], [-c, R], [0, R - c], [0, bore], [-12, bore], [-12, 0]], { segments: 72 });
  // (realism-20261217, the coordinator: the jaws read as blocks stacked round the rim, their grip hard to see) Each jaw
  // is one stepped solid seated in its radial slot: the slot dark across the face from the bore to the rim and open in
  // the rim; the jaw's three steps one solid (unbevelled boxes sharing their faces, so no seam between the steps), in a
  // brighter ground steel than the body; its gripping step serrated, the teeth's crests on the bar (at `grip`).
  const slot = w / 2 + 1.1, tooth = 0.6;
  for (let k = 0; k < 3; k++) m.at(Rz((90 + 120 * k) * Math.PI / 180), () => {
    m.paint(SHOP_COLOURS.gap, FINISH.black);
    m.box([bore + 0.5, -slot, -0.05], [R - c, slot, 0.06], 0, { occlude: false });
    m.box([R - 1.2, -slot, -0.42 * L], [R + 0.05, slot, -c], 0, { occlude: false });
    const step = (R - 1 - grip) / 3, face = grip + tooth;
    m.paint(SHOP_COLOURS.jaw, FINISH.ground);
    m.box([face, -w / 2, -1.2], [R - 1, w / 2, 0.32 * gripLength], 0);
    m.box([face, -w / 2, 0.32 * gripLength], [grip + 2 * step, w / 2, 0.62 * gripLength], 0);
    m.box([face, -w / 2, 0.62 * gripLength], [grip + step, w / 2, gripLength], 0);
    // the teeth across the gripping face (a prism in the jaw's radius and height, across its width)
    const teeth = Math.max(4, Math.round(gripLength / 1.3)), pitch = (gripLength + 1.2) / teeth;
    m.paint(SHOP_COLOURS.jawTooth, FINISH.ground).at(Rx(Math.PI / 2), () => {
      for (let t = 0; t < teeth; t++) { const h = -1.2 + pitch * (t + 0.5); m.prism([[face, h - pitch / 2], [face, h + pitch / 2], [grip, h]], -w / 2, w / 2); }
    });
  });
  // cap screws on the face between the jaws; key sockets on the rim
  for (let k = 0; k < 3; k++) {
    const a = (30 + 120 * k) * Math.PI / 180;
    m.at(T(0.5 * R * Math.cos(a), 0.5 * R * Math.sin(a), 0), () => m.capScrew(3.6, 0.05, { sunk: 0 }));
    m.at(chain(Rz(a), T(R - 0.3, 0, -0.32 * L), Ry(Math.PI / 2)), () => {
      m.paint(SHOP_COLOURS.gap, FINISH.black).box([-2.8, -2.8, 0], [2.8, 2.8, 0.36], 0.4, { occlude: false });
    });
  }
  return m.done(options);
}

// The turning tool and its slides (local X back from the tip, Y radially out, Z the machine's up when up is +1; the
// insert's top, the rake face, at the axis's height Z 0): an 80 degree rhombic insert with its lock screw in the
// holder's pocket; the square shank in a quick-change holder (two set screws, a knurled height collar); the post (its
// dovetail's gap, its stud, nut and clamping lever); the compound's slide on its swivel base; with `slide` the cross
// slide under it, its feed screw's dial and handwheel at the front. Everything within the old envelope toward the
// chuck: nothing more than 1 mm ahead of the tip (local X -1), so a pass up to the chuck never reaches its jaws.
export function shopTurningTool({ up = 1, slide = false, saddleTop = 36, slideY = [12, 96] }, options = {}) {
  const m = shopMesh({ res: 4, mirrorZ: up < 0 });
  // the insert (carbide), its lock screw, the holder's head under it
  m.paint(SHOP_COLOURS.insert, FINISH.carbide).prism([[0, 0], [9.36, 1.65], [9.36, 11.15], [0, 9.5]], -4.76, 0);
  m.at(T(4.68, 5.58, 0), () => m.capScrew(1.9, 0.7));
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([0.8, 2.4, -12], [13, 16, -4.85], 0.6);
  m.box([1.5, 16, -12], [13, 58, -1.5], 0.6);
  // the quick-change holder round the shank, its set screws and height collar
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([-0.6, 21, -16], [14.4, 53, -12], 0.5).box([-0.6, 21, -1.5], [14.4, 53, 3], 0.5).box([13, 21, -12], [14.4, 53, -1.5], 0);
  m.at(T(7.2, 27.5, 3), () => m.capScrew(2.6, 2.2));
  m.at(T(7.2, 39, 3), () => m.capScrew(2.6, 2.2));
  m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[3, 0], [3, 4.6], [7.4, 4.6], [7.8, 4.2], [7.8, 0]], { segments: 28, x: 7.2, y: 49 });
  // the post: the dovetail's gap, the body, its stud, nut and lever
  m.paint(SHOP_COLOURS.gap, FINISH.black).box([14.4, 23, -15], [14.9, 51, 1.5], 0, { occlude: false });
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([14.9, 24, -16.4], [31, 56, 10], 1.2);
  m.paint(SHOP_COLOURS.ground, FINISH.ground).turned([[10, 0], [10, 5.8], [14.2, 5.8], [15, 5], [15, 2.6], [17.5, 2.6], [17.5, 0]], { segments: 6, x: 23, y: 40, phase: Math.PI / 6 });
  m.at(chain(T(23, 40, 12.6), Rz(0.62)), () => {
    m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([4, -1.8, -1.6], [30, 1.8, 1.6], 0.6);
    m.paint(SHOP_COLOURS.black, FINISH.black).at(chain(T(30, 0, 0), ALONG_X), () => m.turned([[-1, 0], [-1, 3.6], [8, 4.2], [10, 3.4], [10, 0]], { segments: 18 }));
  });
  // the compound: its slide (painted, a ground top), its swivel base, its screw's handwheel at the front
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([-1, 26, -22], [30, 66, -16.4], 1);
  m.paint(SHOP_COLOURS.paint, FINISH.paint).turned([[-26, 0], [-26, 15], [-22.6, 15], [-22, 14.4], [-22, 0]], { segments: 48, x: 15, y: 46 });
  m.paint(SHOP_COLOURS.gap, FINISH.black).turned([[-22.05, 14.2], [-22.05, 14.5], [-21.9, 14.5], [-21.9, 14.2], [-22.05, 14.2]], { segments: 48, x: 15, y: 46, occlude: false });
  m.at(chain(T(14.5, 66, -19.2), ALONG_Y), () => {
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 5.6], [6, 5.6], [6.5, 5.1], [6.5, 0]], { segments: 28 });
    // its crank: an arm across the dial's end, a black knob
    m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([-2, -2.2, 6.5], [14, 2.2, 9], 0.6);
    m.paint(SHOP_COLOURS.black, FINISH.black).at(T(12, 0, 9), () => m.turned([[0, 0], [0, 2.8], [8, 3.4], [10, 2.6], [10, 0]], { segments: 18 }));
  });
  if (slide) {
    const [y0, y1] = slideY;
    // the cross slide (painted), its gib (ground) and its feed screw's dial and handwheel at the front
    m.paint(SHOP_COLOURS.paint, FINISH.paint).box([0, y0, -saddleTop], [32, y1, -26], 1);
    m.paint(SHOP_COLOURS.ground, FINISH.ground).box([-0.4, y0 + 2, -saddleTop + 1.5], [0.2, y1 - 2, -28], 0.1, { occlude: false });
    m.at(chain(T(16, y1, -31), ALONG_Y), () => {
      m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 8.5], [6.5, 8.5], [7, 8], [7, 0]], { segments: 36 });
      m.at(T(0, 0, 7), () => m.handwheel(17, { hub: 6, rimAt: 4, tube: 2.2, handle: 15, hubR: 5 }));
    });
  }
  return m.done(options);
}

// A lathe's headstock (local X toward the work, its front at X 0, running back to -length; Y the machine's up; Z to the
// front): the casting on the ways (rounded along its top), the spindle's bearing housing and cap with its screws.
export function shopHeadstock({ k, H, length }, options = {}) {
  const m = shopMesh({ res: 8 });
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([-length, -H, -1.1 * k], [-4, 0.62 * k, 1.08 * k], 6);
  m.box([-length + 4, 0.62 * k - 1, -1.0 * k], [-10, 0.95 * k, 0.98 * k], 9);
  m.paint(SHOP_COLOURS.gap, FINISH.black).box([-length + 3.5, 0.62 * k - 1.6, -1.0 * k + 6], [-9.5, 0.62 * k - 0.6, 0.98 * k - 6], 0, { occlude: false });
  m.at(ALONG_X, () => {
    m.paint(SHOP_COLOURS.paint, FINISH.paint).turned([[-4, 0], [-4, 0.72 * k], [-1.2, 0.72 * k], [0, 0.72 * k - 1.2], [0, 0.4 * k], [-1, 0.4 * k], [-1, 0]], { segments: 64 });
    for (let s = 0; s < 4; s++) { const a = Math.PI / 4 + s * Math.PI / 2; m.at(T(0.58 * k * Math.cos(a), 0.58 * k * Math.sin(a), 0), () => m.capScrew(2.8, 0.05)); }
  });
  return m.done(options);
}

// A lathe's bed (local X along the spindle, the ways' top at -H): the front inverted-V way and the rear flat way, ground,
// on two painted walls; the rack under the front way's overhang, the lead screw and the feed rod along the front; the
// chip tray below, its floor about a chuck's diameter under the ways.
export const BED = Object.freeze({ wall: [20, 46], way: 8, vHalf: 8, rack: [46, 49.5], screw: Object.freeze({ z: 58, y: 34, r: 7 }), rod: Object.freeze({ z: 58, y: 52, r: 5 }), pan: 100, panFront: 108, panBack: -78 });
export function shopBed({ k, H, from, to }, options = {}) {
  const m = shopMesh({ res: 10 }), B = BED, top = -H - B.way, deep = -H - B.pan;
  // the walls (front and rear), the ribs between them
  m.paint(SHOP_COLOURS.paint, FINISH.paint);
  for (const side of [-1, 1]) {
    const [z0, z1] = side > 0 ? B.wall : [-B.wall[1], -B.wall[0]];
    m.box([from, deep, z0], [to, top, z1], 2.5);
    m.box([from, top - 18, side > 0 ? z1 - 2 : z0 - 3], [to, top - 6, side > 0 ? z1 + 3 : z0 + 2], 1.5);
  }
  for (let x = from + 60; x < to - 40; x += 150) m.box([x, deep, -B.wall[0] - 0.5], [x + 14, top - 28, B.wall[0] + 0.5], 1.5);
  // the ways: front V (apex at -H, along x) and rear flat, ground
  const zv = 0.62 * k;
  m.paint(SHOP_COLOURS.way, FINISH.ground);
  m.at(chain(T(from + 2, 0, 0), Ry(Math.PI / 2)), () => {
    // (a prism along local z = machine x: its polygon in local x = -machine z, y = machine y)
    m.prism([[-zv, -H], [-zv - B.vHalf, -H - B.way + 0.5], [-zv - B.vHalf, top], [-zv + B.vHalf, top], [-zv + B.vHalf, -H - B.way + 0.5]], 0, to - from - 4);
  });
  m.box([from + 2, top, -zv - B.vHalf - 1], [to - 2, -H, -zv + B.vHalf + 1], 0.6);
  // the rack (teeth as grooves), the lead screw (a thread), the feed rod; their end bracket
  m.paint(SHOP_COLOURS.ground, FINISH.thread).box([from + 20, top - 17, B.rack[0]], [to - 20, top - 9, B.rack[1]], 0.3);
  m.paint(SHOP_COLOURS.way, FINISH.thread).at(chain(T(0, -H - B.screw.y, B.screw.z), ALONG_X), () => m.turned([[from + 10, 0], [from + 10, B.screw.r], [to - 26, B.screw.r], [to - 26, 0]], { segments: 24 }));
  m.paint(SHOP_COLOURS.way, FINISH.ground).at(chain(T(0, -H - B.rod.y, B.rod.z), ALONG_X), () => m.turned([[from + 10, 0], [from + 10, B.rod.r], [to - 26, B.rod.r], [to - 26, 0]], { segments: 20 }));
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([to - 26, -H - 62, 44], [to - 8, top - 6, 68], 2);
  // the chip tray: its floor and its front lip
  m.paint(SHOP_COLOURS.pan, FINISH.paint).box([from - 10, -H - B.pan - 3, B.panBack], [to + 10, -H - B.pan, B.panFront], 1);
  m.box([from - 10, -H - B.pan - 3, B.panFront], [to + 10, -H - B.pan + 22, B.panFront + 2.5], 1);
  return m.done({ strength: 1.15, ...options });
}

// The shaft lathe's saddle (local X along the bed from the tool's tip, back from the cut: dir +1 or -1; Y up; Z to the
// front): its wings on the ways, the bridge up to the cross slide, its dovetail (ground); the apron hanging in front of
// the bed with the carriage's handwheel and the half-nut lever.
export function shopSaddle({ k, H, dir, top, length, front }, options = {}) {
  const m = shopMesh({ res: 6 }), [x0, x1] = dir > 0 ? [0, length] : [-length, 0], xm = (x0 + x1) / 2;
  m.paint(SHOP_COLOURS.paint, FINISH.paint);
  m.box([x0 - 9, -H, -1.0 * k - 3], [x1 + 9, -H + 14, front], 1.5);
  m.box([x0, -H + 14, -0.98 * k], [x1, -top - 1.5, front - 4], 1.5);
  m.paint(SHOP_COLOURS.way, FINISH.ground).box([x0 + 3, -top - 1.5, -0.9 * k], [x1 - 3, -top, front - 8], 0.3);
  // the apron, in front of the bed's lead screw and feed rod
  const az = BED.screw.z + BED.screw.r + 2;
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([x0 - 14, -H - 72, az], [x1 + 14, -H + 14, az + 13], 2.5);
  m.box([x0 - 4, -H + 1, front - 2], [x1 + 4, -H + 14, az + 1], 1);
  m.at(chain(T(xm - dir * 6, -H - 36, az + 13), Rz(0.3)), () => m.handwheel(21, { hub: 7, rimAt: 5, tube: 2.6, handle: 17, hubR: 7 }));
  m.at(T(xm + dir * 22, -H - 50, az + 13), () => {
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 4], [3, 4], [3, 0]], { segments: 20 });
    m.paint(SHOP_COLOURS.oxide, FINISH.dark).at(Rz(-0.5), () => m.box([-1.4, -1.4, 2], [1.4, 16, 4.6], 0.5));
    m.paint(SHOP_COLOURS.black, FINISH.black).at(chain(Rz(-0.5), T(0, 17, 3.3), ALONG_Y), () => m.turned([[-1, 0], [-1, 3.2], [6, 3.6], [7.5, 0]], { segments: 16 }));
  });
  return m.done(options);
}

// A lathe's tailstock (local X toward the chuck, its barrel's front at X 0; Y up from the ways at -H; Z to the front):
// the base on the ways and its clamp, the body, the barrel round the quill (the quill is its tool's), the quill's lock
// lever, the handwheel at the back.
export function shopTailstock({ k, H }, options = {}) {
  const m = shopMesh({ res: 8 });
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([-100, -H, -0.95 * k], [-10, -H + 14, 0.95 * k], 2);
  m.box([-94, -H + 14, -0.6 * k], [-14, 2, 0.6 * k], 5);
  m.at(ALONG_X, () => {
    m.turned([[-98, 0], [-98, 23], [-2.5, 23], [0, 20.5], [0, 16.6], [-2, 16.6], [-2, 0]], { segments: 56 });
    m.paint(SHOP_COLOURS.paintDark, FINISH.paint).turned([[-112, 0], [-112, 9], [-98, 9], [-98, 0]], { segments: 32 });
    m.at(T(0, 0, -108), () => m.at(Ry(Math.PI), () => m.handwheel(0.72 * k, { hub: 0.1, rimAt: 2, tube: 2.8, handle: 22, hubR: 9 })));
  });
  // the quill's lock lever on top of the barrel, the base's clamp nut in front
  m.at(chain(T(-22, 22, 0), ALONG_Y), () => {
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 5.5], [6, 5.5], [6, 0]], { segments: 24 });
    // (in this frame local -y is the machine's front)
    m.paint(SHOP_COLOURS.oxide, FINISH.dark).at(chain(T(0, 0, 4.4), Rz(0.35)), () => m.box([-1.6, -24, -1.4], [1.6, 1.6, 1.4], 0.5));
    m.paint(SHOP_COLOURS.black, FINISH.black).at(chain(Rz(0.35), T(0, -25, 4.4), Rx(Math.PI / 2)), () => m.turned([[-1, 0], [-1, 3.2], [5, 3.6], [6.5, 0]], { segments: 16 }));
  });
  m.at(chain(T(-55, -H + 14, 0.95 * k - 10), ALONG_Y), () => m.paint(SHOP_COLOURS.oxide, FINISH.dark).turned([[0, 0], [0, 6], [7, 6], [7, 0]], { segments: 6 }));
  return m.done(options);
}

// The live centre (local Z back from its point): the 60 degree point and nose (ground), the bearing body that turns
// with the work (turned, its seal's dark line, three flats so it is seen to turn), the taper's collar, the quill.
export function shopLiveCentre({ quillLength }, options = {}) {
  const m = shopMesh({ res: 3 }), nose = 6 / Math.tan(30 * Math.PI / 180);
  m.paint(SHOP_COLOURS.ground, FINISH.ground).turned([[0, 0], [0.1, 0.06], [nose, 6], [15.5, 6], [15.5, 0]], { segments: 48 });
  m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[15.5, 0], [15.5, 7.6], [16.3, 9], [27.4, 9], [28.2, 8.2], [28.2, 0]], { segments: 48 });
  m.paint(SHOP_COLOURS.gap, FINISH.black).turned([[17.2, 9], [17.2, 9.04], [17.9, 9.04], [17.9, 9]], { segments: 48, occlude: false });
  for (const a of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) m.at(Rz(a), () => m.paint(SHOP_COLOURS.screw, FINISH.dark).box([8.85, -1.4, 19], [9.25, 1.4, 25.6], 0, { occlude: false }));
  m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[28.2, 0], [28.2, 7.2], [33, 6.8], [33, 0]], { segments: 40 });
  m.paint(SHOP_COLOURS.ground, FINISH.ground).turned([[33, 0], [33, 15.2], [33.8, 16], [33 + quillLength, 16], [33 + quillLength, 0]], { segments: 48 });
  return m.done(options);
}

// ---- the mill and the cage's tools (realism-20261217, round 6; schematic, unbranded) ----
// Built parts joined as one (positions in source units; each with its colours and tourShop; any occlusion already baked).
export function shopJoin(...parts) {
  const n = parts.reduce((s, p) => s + p.position.length / 3, 0), position = new Float32Array(3 * n), color = new Float32Array(3 * n), shop = new Float32Array(2 * n);
  const index = new Uint32Array(parts.reduce((s, p) => s + p.index.length, 0));
  let v = 0, i = 0;
  for (const p of parts) {
    position.set(p.position, 3 * v); color.set(p.color, 3 * v); shop.set(p.attributes.tourShop.array, 2 * v);
    for (let k = 0; k < p.index.length; k++) index[i + k] = p.index[k] + v;
    v += p.position.length / 3; i += p.index.length;
  }
  return { position, index, color, attributes: { tourShop: { array: shop, size: 2 } } };
}
// The mill's frames as the steering module places them: X along the shaft from its pinion end, Y the mill's up (the
// cutter's axis), Z across; the shaft's axis at Y 0. A tool's own frame: local Z up its axis from its cutting end.
// The table (its top at -T): a painted casting under a ground top cut by three T-slots (their openings at MILL_TABLE.slots
// across, dark floors seen through them), a lip along each long edge (its coolant trough's).
export const MILL_TABLE = Object.freeze({ x: Object.freeze([-90, 240]), half: 102, slots: Object.freeze([-60, 0, 60]), slot: 14, depth: 9, body: 30 });
export function shopMillTable({ T }, options = {}) {
  const m = shopMesh({ res: 12 }), K = MILL_TABLE, [x0, x1] = K.x, top = -T, W = K.half;
  m.paint(SHOP_COLOURS.paint, FINISH.paint).box([x0, top - K.body, -W], [x1, top - K.depth, W], 2.5);
  for (const s of [-1, 1]) m.box([x0, top - K.body, s > 0 ? W - 1 : -W - 5], [x1, top + 3, s > 0 ? W + 5 : -W + 1], 1.2);
  const edges = [-W + 1, ...K.slots.flatMap((z) => [z - K.slot / 2, z + K.slot / 2]), W - 1];
  m.paint(SHOP_COLOURS.way, FINISH.table);
  for (let k = 0; k < edges.length; k += 2) m.box([x0, top - K.depth, edges[k]], [x1, top, edges[k + 1]], 0.6);
  m.paint(SHOP_COLOURS.gap, FINISH.black);
  for (const z of K.slots) m.box([x0 + 0.5, top - K.depth - 0.6, z - K.slot / 2 - 0.2], [x1 - 0.5, top - K.depth + 0.4, z + K.slot / 2 + 0.2], 0, { occlude: false });
  return m.done({ strength: 1.1, ...options });
}
// A ground V-block (V: the steering module's V_BLOCK, in mm; X along the shaft from the block's end, Y up, Z across): the
// same solids as before (so its V faces bear on the shaft as they did), ground all over, its V faces a little darker,
// its side slots dark; and, with `straps`, a strap clamp each side holding it to the table (the coordinator: strap clamps
// with studs, nuts and washers): a T-stud up out of the table's slot, the strap from the block's wing over the stud to a
// step block on the table, a washer and a flange nut. (Part of the block's own mesh: they come and go with it.)
export function shopVBlock(V, { straps = null } = {}, options = {}) {
  const m = shopMesh({ res: 4 }), L = V.length, W = V.half, bottom = -V.table, floor = V.apex - V.reliefDepth, [slotLow, slotHigh] = V.slot;
  m.paint(SHOP_COLOURS.ground, FINISH.ground).box([0, bottom, -W], [L, slotLow, W], 0.8);
  m.paint(SHOP_COLOURS.gap, FINISH.black).box([0.6, slotLow, -W + V.slotDepth], [L - 0.6, slotHigh, W - V.slotDepth], 0);
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([0, slotHigh, -V.relief], [L, floor, V.relief], 0);
  for (const side of [-1, 1]) {
    const S = [[slotHigh, V.relief], [V.apex + V.relief, V.relief], [V.top, V.top - V.apex], [V.top, W - 1], [V.top - 1, W], [slotHigh, W]].map(([y, z]) => [y, side * z]);
    const inside = [L / 2, S.reduce((s, p) => s + p[0], 0) / S.length, S.reduce((s, p) => s + p[1], 0) / S.length], at = (x, [y, z]) => [x, y, z];
    m.paint(SHOP_COLOURS.ground, FINISH.ground);
    for (let k = 0; k < S.length; k++) if (k !== 1) m.face([at(0, S[k]), at(0, S[(k + 1) % S.length]), at(L, S[(k + 1) % S.length]), at(L, S[k])], inside);
    m.face(S.map((p) => at(0, p)), inside); m.face(S.map((p) => at(L, p)), inside);
    m.paint(SHOP_COLOURS.vface, FINISH.ground).face([at(0, S[1]), at(0, S[2]), at(L, S[2]), at(L, S[1])], inside);
    // (its occlusion: the wing as a prism along X; ALONG_X takes the prism's x to -Z)
    const poly = S.map(([y, z]) => [-z, y]);
    m.at(ALONG_X, () => m.occlude({ type: 'prism', poly: poly.flat(), z0: 0, z1: L }, [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), 0], [Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1])), L]));
  }
  if (straps) for (const side of [-1, 1]) {
    const [xa, xb] = straps.x, xm = (xa + xb) / 2, zz = (a, b) => (side > 0 ? [a, b] : [-b, -a]), top = V.top, t = straps.thick;
    const [h0, h1] = zz(...straps.heel), [n0, n1] = zz(straps.nose, straps.heel[1] - 2), [s0, s1] = zz(straps.stud - 8, straps.stud + 8);
    // the step block (its top level with the wing's), its steps' edges
    m.paint(SHOP_COLOURS.strap, FINISH.turned).box([xa + 1, bottom, h0], [xb - 1, top, h1], 0.8);
    m.paint(SHOP_COLOURS.gap, FINISH.black);
    for (const y of [top - 9, top - 18, top - 27]) m.box([xa + 0.95, y - 0.35, h0 - 0.05], [xb - 0.95, y + 0.35, h1 + 0.05], 0, { occlude: false });
    // the strap, its slot round the stud
    m.paint(SHOP_COLOURS.strap, FINISH.turned).box([xa, top, n0], [xb, top + t, n1], 0.8);
    m.paint(SHOP_COLOURS.gap, FINISH.black).box([xm - 3.8, top + t, s0], [xm + 3.8, top + t + 0.05, s1], 0, { occlude: false });
    // the stud, the washer, the flange nut (ALONG_Y: a turned solid stood up the mill's up)
    m.at(chain(T(xm, 0, side * straps.stud), ALONG_Y), () => {
      m.paint(SHOP_COLOURS.screw, FINISH.dark).turned([[bottom - 12, 0], [bottom - 12, 3], [top + t + 14, 3], [top + t + 14.6, 2.4], [top + t + 14.6, 0]], { segments: 16 });
      m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[top + t, 0], [top + t, 7], [top + t + 1.4, 7], [top + t + 1.4, 0]], { segments: 28 });
      m.paint(SHOP_COLOURS.oxide, FINISH.dark).turned([[top + t + 1.4, 0], [top + t + 1.4, 7.6], [top + t + 2.6, 7.6], [top + t + 2.6, 0]], { segments: 28 });
      m.turned([[top + t + 2.6, 0], [top + t + 2.6, 6.6], [top + t + 9.4, 6.6], [top + t + 9.4, 0]], { segments: 6, phase: Math.PI / 6 });
    });
  }
  return m.done(options);
}
// A V-block's stirrup clamp and its screw (C: the steering module's CLAMP): the same solids as before, black oxide.
export function shopStirrup(C, V, options = {}) {
  const m = shopMesh({ res: 3 }), [slotLow, slotHigh] = V.slot;
  m.paint(SHOP_COLOURS.stirrup, FINISH.dark);
  for (const side of [-1, 1]) {
    const [a, b] = side > 0 ? C.leg : [-C.leg[1], -C.leg[0]], [la, lb] = side > 0 ? [C.lip, C.leg[0] + 0.1] : [-C.leg[0] - 0.1, -C.lip];
    m.box([C.x0, slotLow + 0.5, a], [C.x1, C.bar[1], b], 0.6);
    m.box([C.x0, slotLow + 0.5, la], [C.x1, slotHigh + 0.003, lb], 0.3);
  }
  m.box([C.x0, C.bar[0], -C.leg[1]], [C.x1, C.bar[1], C.leg[1]], 0.8);
  m.at(chain(T((C.x0 + C.x1) / 2, 0, 0), ALONG_Y), () => m.turned([[C.bar[1], 0], [C.bar[1], 5.2], [C.bar[1] + 2.5, 5.2], [C.bar[1] + 2.5, 0]], { segments: 32 }));
  return m.done(options);
}
export function shopStirrupScrew(C, options = {}) {
  const m = shopMesh({ res: 2 });
  m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, C.pad], [1.6, C.pad], [2.2, C.screw], [2.2, 0]], { segments: 28 });
  m.paint(SHOP_COLOURS.screw, FINISH.dark).turned([[2.2, 0], [2.2, C.screw], [24, C.screw], [24, 5], [31, 5], [31.8, 4.4], [31.8, 0]], { segments: 28 });
  m.paint(SHOP_COLOURS.turned, FINISH.turned).at(chain(T(0, 0, 27.6), ALONG_X), () => m.turned([[-10, 0], [-10, 1.4], [10, 1.4], [10, 0]], { segments: 14 }));
  return m.done(options);
}
// The mill's spindle with its tool (local Z up from the tool's cutting end; it all turns): the tool as built (its flutes'
// lands and gullets), an end mill in its collet (the collet's nose and slits under the nut) and the nut (two spanner
// slots), or a drill in a keyed drill chuck (its key holes and knurled sleeve); the spindle's nose and its drive key.
// The tool's vertices first (`frame`: the camera frames the tool alone).
export function shopSpindle(tool, holderAt, chuck) {
  const m = shopMesh({ res: 3 }), z = holderAt;
  if (!chuck) {
    m.paint(SHOP_COLOURS.ground, FINISH.turned).turned([[z - 4.4, 0], [z - 4.4, 6.5], [z - 3, 8.4], [z - 3, 0]], { segments: 40 });
    m.paint(SHOP_COLOURS.gap, FINISH.black);
    for (let k = 0; k < 6; k++) m.at(chain(Rz(Math.PI * k / 3), T(7.4, 0, z - 3.7)), () => m.box([-0.9, -0.25, -0.6], [0.9, 0.25, 0.6], 0, { occlude: false }));
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[z - 3, 0], [z - 3, 8.5], [z, 12.5], [z, 15], [z + 0.8, 15.6], [z + 9.2, 15.6], [z + 10, 15], [z + 10, 0]], { segments: 48 });
    m.paint(SHOP_COLOURS.gap, FINISH.black);
    for (const a of [0, Math.PI]) m.at(Rz(a), () => m.box([14.3, -1.6, z + 2.2], [15.65, 1.6, z + 7.8], 0, { occlude: false }));
  } else {
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[z, 0], [z, 4.2], [z + 7, 9.2], [z + 9, 10.6], [z + 9, 13], [z + 17, 13], [z + 17, 0]], { segments: 40 });
    m.paint(SHOP_COLOURS.gap, FINISH.black);
    for (let k = 0; k < 3; k++) m.at(Rz(2 * Math.PI * k / 3), () => m.box([12.6, -1.3, z + 11.5], [13.05, 1.3, z + 14.1], 0, { occlude: false }));
    m.paint(SHOP_COLOURS.oxide, FINISH.thread).turned([[z + 17, 0], [z + 17, 13.25], [z + 24, 13.25], [z + 24, 0]], { segments: 40 });
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[z + 24, 0], [z + 24, 13], [z + 26, 13], [z + 26, 0]], { segments: 40 });
  }
  const top = z + (chuck ? 26 : 10);
  m.paint(SHOP_COLOURS.ground, FINISH.turned).turned([[top, 0], [top, 12.5], [top + 14, 12.5], [top + 14, 0]], { segments: 40 });
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([-3, 12.3, top + 2], [3, 12.8, top + 12], 0, { occlude: false });
  return { ...shopJoin(tool, m.done()), frame: tool.position.length / 3 };
}
// The mill's head above the turning spindle (it stands still; local Z as the spindle's, from the tool's end): the quill
// (ground) out of the head's nose, the nose and the head's casting (painted), the quill's lock lever on the nose.
export function shopMillHead({ top }, options = {}) {
  const m = shopMesh({ res: 8 });
  m.paint(SHOP_COLOURS.ground, FINISH.turned).turned([[top + 14, 0], [top + 14, 22], [top + 15, 23], [top + 46, 23], [top + 46, 0]], { segments: 56 });
  m.paint(SHOP_COLOURS.paint, FINISH.paint).turned([[top + 44, 0], [top + 44, 28.5], [top + 46, 30], [top + 72, 30], [top + 72, 0]], { segments: 56 });
  m.box([-40, -40, top + 70], [40, 54, top + 132], 5);
  m.paint(SHOP_COLOURS.gap, FINISH.black).turned([[top + 48, 30], [top + 48, 30.06], [top + 49, 30.06], [top + 49, 30]], { segments: 56, occlude: false });
  m.at(chain(Rz(-0.5), T(29.4, 0, top + 58), Ry(Math.PI / 2)), () => {
    m.paint(SHOP_COLOURS.turned, FINISH.turned).turned([[0, 0], [0, 4.5], [5, 4.5], [5, 0]], { segments: 20 });
    m.paint(SHOP_COLOURS.oxide, FINISH.dark).box([-1.5, -1.5, 3], [1.5, 1.5, 22], 0.5);
    m.paint(SHOP_COLOURS.black, FINISH.black).at(T(0, 0, 22), () => m.turned([[0, 0], [0, 3.2], [7, 3.6], [8.5, 0]], { segments: 16 }));
  });
  return m.done(options);
}
// A boring bar (local Z along the bar from its tip; the insert's cutting corner at the origin on the bore's wall, local
// +Y; the bar's axis 6.6 mm in): the bar (black oxide), a triangular carbide insert in its pocket at the tip with its lock
// screw, the bar's sleeve holder from 32 mm back (its two set screws) running on to `back`.
export function shopBoringBar({ radius = 6, back = 200 } = {}, options = {}) {
  const m = shopMesh({ res: 4 }), y = -radius - 0.6, head = 10.5;
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).turned([[head, 0], [head, radius], [back - 4, radius], [back - 4, 0]], { segments: 36, y });
  // the bar's head, its pocket cut out of the quarter on the insert's side (two convex prisms: the bar's side behind
  // the insert, its wall at x -2; and the bar below the insert, its floor at y + 0.1), the insert (its corner at the
  // origin, its rake face toward +x) and its lock screw
  const arc = (a0, a1, n = 10) => Array.from({ length: n + 1 }, (u, k) => { const a = a0 + (a1 - a0) * k / n; return [radius * Math.cos(a), y + radius * Math.sin(a)]; });
  const wall = Math.acos(-2 / radius), floorAt = Math.asin(0.1 / radius);
  m.prism(arc(wall, 2 * Math.PI - wall), 1.2, head);
  m.prism([[-2, y + 0.1], ...arc(floorAt - 1e-3, -wall + 1e-3).filter(([px]) => px >= -2), [-2, y - Math.sqrt(radius * radius - 4)]], 1.2, head);
  m.paint(SHOP_COLOURS.insert, FINISH.carbide).at(Ry(-Math.PI / 2), () => m.prism([[0.15, -0.02], [9.2, -1.5], [2.6, -6.3]], -2, 2));
  m.at(chain(T(2, -2.6, 3.95), Ry(Math.PI / 2)), () => m.capScrew(1.4, 0.5));
  m.paint(SHOP_COLOURS.oxide, FINISH.dark).turned([[32, 0], [32, radius + 4.5], [33, radius + 5.5], [back, radius + 5.5], [back, 0]], { segments: 40, y });
  for (const z of [42, 58]) m.at(chain(T(0, y + radius + 5.5, z), Rx(-Math.PI / 2)), () => m.capScrew(2.4, 0.3, { sunk: 0.4 }));
  return m.done(options);
}

// Where a turning chip can come to rest on its tool's carriage (the shaft lathe's): boxes' top faces in the tool's own
// frame (X back from the tip, along the bar; Y out, to the front; mm) and their heights (up, from the tip; mm): the
// toolpost's block, the holder, the compound, the cross slide, the saddle's ground top and its wings.
export const CARRIAGE_TOPS = Object.freeze([
  [14.9, 31, 24, 56, 10], [1.5, 13, 16, 58, -1.5], [0.8, 13, 2.4, 16, -4.85], [-1, 30, 26, 66, -16.4],
  [0, 32, 12, 96, -26], [3, 37, -47.7, 56, -36], [-9, 49, -56, 64, -70.8],
].map((box) => Object.freeze(box)).sort((a, b) => b[4] - a[4]));
// ---- chips (realism-20261217) ----
// A broken length of continuous turning chip: a flat ribbon (the cut's width across it, thin) wound as a loose,
// uneven helix: wide where it left the tool, tightening and closing up toward the end where it broke, its lead and
// radius wandering a little. Unit size: the coil's radius about 1, 2.6 turns over 3.2 along local Z, centred on the
// origin (each copy scales it across and along). Both sides drawn (side: 'double').
// (the coordinator, round 5: the chips read as clear glass rings) Each vertex also carries where it is on the ribbon
// (chipF: x along it, 0 at the end that leaves the tool to 1 at the far end; y across it, -1 to 1), so the chip's shader
// (CHIP_SHADER) can draw it as opaque steel ribbon: its outer face (the front faces, which point away from the coil's
// axis) brighter and smoother, its inner face dull, its two edges dark (the ribbon's thickness), its ends torn; each copy
// its own length and tightness of curl (its seed); and a chip growing off the insert drawn only up to how far it has
// come off (its reveal), so it grows from the cut as one continuous curl.
export const CHIP_SHAPE = Object.freeze({ radius: 1, turns: 2.6, length: 3.2, width: 0.7 });
// The ribbon's point at f along it (unit chip, mm), its root (f 0) where it leaves the tool.
export function chipPoint(f, across = 0) {
  const { radius, turns, length, width } = CHIP_SHAPE, a = f * turns * 2 * Math.PI;
  const lead = f + 0.22 * f * (1 - f) - 0.035 * Math.sin(9.4 * f);
  const rho = radius * (1.18 - 0.42 * f + 0.07 * Math.sin(5.3 * f + 0.6)), z = length * (lead - 0.5);
  const taper = Math.min(1, Math.min(f, 1 - f) / 0.07) * 0.7 + 0.3, half = 0.5 * width * taper * across;
  // the ribbon's width runs along the axis, tilted with the lead and twisting a little along it
  const lean = 0.18 + 0.12 * Math.sin(7.1 * f);
  return [(rho + lean * half) * Math.cos(a), (rho + lean * half) * Math.sin(a), z + half];
}
export function shopChip() {
  const segments = 120, position = [], index = [], chipF = [];
  for (let k = 0; k <= segments; k++) {
    const f = k / segments;
    for (const across of [-1, 1]) { const p = chipPoint(f, across); position.push(p[0] * MM, p[1] * MM, p[2] * MM); chipF.push(f, across); }
  }
  for (let k = 0; k < segments; k++) { const a = 2 * k, b = a + 1, c = a + 2, d = a + 3; index.push(a, c, d, a, d, b); }
  return { position: new Float32Array(position), index: new Uint32Array(index), attributes: { chipF: { array: new Float32Array(chipF), size: 2 } } };
}
// The radius (mm) of the sphere about a unit chip's centre that holds it, scaled across and along (round 5: its widest
// point across, the ribbon's lean and the shader's curl, CHIP_TAPER, included).
const CHIP_TAPER = 0.5;
const CHIP_REACH = (() => {
  let across = 0, along = 0;
  for (let k = 0; k <= 400; k++) for (const side of [-1, 1]) { const p = chipPoint(k / 400, side); across = Math.max(across, Math.hypot(p[0], p[1]) * (1 + 0.25 * CHIP_TAPER)); along = Math.max(along, Math.abs(p[2])); }
  return [across, along];
})();
export const chipBounds = (across, along) => Math.hypot(CHIP_REACH[0] * across + 0.2, CHIP_REACH[1] * along);
// Heat tint of a chip (linear multipliers on the chip's steel; agent decisions): a third bright, the rest straw, bronze
// and a temper blue, as chips off a dry cut in steel come (round 5: stronger, the coordinator: straw and blue tint).
export const CHIP_TINTS = Object.freeze([
  Object.freeze({ share: 0.36, colour: Object.freeze([1, 1, 1]) }),
  Object.freeze({ share: 0.3, colour: Object.freeze([1.22, 1.02, 0.6]) }),
  Object.freeze({ share: 0.16, colour: Object.freeze([1.08, 0.74, 0.5]) }),
  // (round 6: the blue a deep steel blue, toward cyan rather than lavender)
  Object.freeze({ share: 0.18, colour: Object.freeze([0.36, 0.55, 0.86]) }),
]);
export function chipTintIndex(x) {
  let sum = 0;
  for (let k = 0; k < CHIP_TINTS.length; k++) { sum += CHIP_TINTS[k].share; if (x < sum) return k; }
  return 0;
}
export const chipTint = (x) => CHIP_TINTS[chipTintIndex(x)].colour;
// A chip's own length (its far end, as f) and curl from its seed (0 to 1): 0.55 to 1 of the ribbon; the coil
// tightening toward its end by up to a quarter more or less. The chip's shader and its bounds use the same numbers.
export const chipLength = (seed) => 0.55 + 0.45 * seed;
// The chip's shader: its per-copy numbers come in the copy's colour (instanceColor: r the tint's index, g the reveal,
// b the seed), so the copy's colour itself is 1; the tint, faces, edges and ends are drawn here.
const tintGlsl = CHIP_TINTS.map((tint, k) => `${k ? 'else ' : ''}if (chipTint < ${k + 0.5}) chipColour = vec3(${tint.colour.map((v) => v.toFixed(3)).join(', ')});`).join('\n\t\t');
export const CHIP_SHADER = Object.freeze({
  key: 'tour-chip-2',
  vertexHead: 'attribute vec2 chipF;\nvarying vec2 vChipF;\nvarying vec3 vChipData;',
  vertex: Object.freeze([
    ['#include <begin_vertex>', `#include <begin_vertex>
	vChipF = chipF;
	#ifdef USE_INSTANCING_COLOR
		vChipData = instanceColor.rgb;
	#else
		vChipData = vec3(0.0, 1.0, 0.5);
	#endif
	// its curl: the coil tightening (or opening) toward its far end, by its seed
	transformed.xy *= 1.0 + ${CHIP_TAPER.toFixed(2)} * (vChipData.b - 0.5) * (chipF.x - 0.5);`],
    ['#include <color_vertex>', `#include <color_vertex>
	#ifdef USE_INSTANCING_COLOR
		vColor = vec4(1.0);
	#endif`],
  ]),
  fragmentHead: `varying vec2 vChipF;\nvarying vec3 vChipData;
float chipHash(float x) { return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
float chipNoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(chipHash(i), chipHash(i + 1.0), f); }`,
  // the torn ends: each end's edge wanders across the ribbon (by the seed); past the reveal or the chip's own length,
  // nothing
  fragmentStart: `
	float chipSeed = vChipData.b;
	float chipEnd = min(vChipData.g, 0.55 + 0.45 * chipSeed);
	float chipRag = 0.045 * chipNoise(vChipF.y * 2.6 + chipSeed * 91.0) + 0.02 * chipNoise(vChipF.y * 7.0 + chipSeed * 37.0);
	if (vChipF.x > chipEnd - chipRag || vChipF.x < 0.6 * chipRag) discard;`,
  fragment: Object.freeze([
    ['#include <color_fragment>', `#include <color_fragment>
	float chipTint = vChipData.r;
	vec3 chipColour = vec3(1.0);
	${tintGlsl}
	// the oxide's colour varies along the chip (hotter where it curled off the cut)
	float chipHeat = 0.65 + 0.35 * chipNoise(vChipF.x * 9.0 + chipSeed * 13.0);
	diffuseColor.rgb *= mix(vec3(1.0), chipColour, chipHeat);
	float chipEdge = smoothstep(0.72, 0.98, abs(vChipF.y));
	diffuseColor.rgb *= (gl_FrontFacing ? 1.1 : 0.5) * (1.0 - 0.5 * chipEdge);`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = gl_FrontFacing ? 0.44 : 0.8;'],
    ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = gl_FrontFacing ? 0.85 : 0.45;'],
  ]),
});
