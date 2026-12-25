// Darkness in holes and pockets, written once into a part's vertex colours: the site's lights lose nothing on their way into a hole, so a
// printed part's screw holes would be drawn paler than the face round them. Each face of a finished mesh (crease() made its normals) is
// asked how much of the open air above it it sees past the rest of the same part, and a corner takes the mean of its faces' answers.
// What sees more than `open` of it keeps its colour, so plain faces and ordinary corners are untouched.
import { add, cross, frame, random, scale, sub, unit } from './mesh.mjs';

// Is anything in the way? A grid of the mesh's triangles, walked cell by cell.
function blocker({ position, index }) {
  const count = index.length / 3, P = Float64Array.from(position), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { low[i % 3] = Math.min(low[i % 3], P[i]); high[i % 3] = Math.max(high[i % 3], P[i]); }
  const size = high.map((v, k) => v - low[k] + 0.02), cell = Math.max(...size) / Math.min(48, Math.max(6, Math.round(Math.cbrt(count) * 1.6))), dims = size.map((v) => Math.max(1, Math.ceil(v / cell))), cells = new Map();
  for (let t = 0; t < count; t++) {
    const c = [0, 1, 2].map((k) => index[3 * t + k]), from = [0, 1, 2].map((a) => Math.floor((Math.min(...c.map((i) => P[3 * i + a])) - low[a]) / cell)), to = [0, 1, 2].map((a) => Math.floor((Math.max(...c.map((i) => P[3 * i + a])) - low[a]) / cell));
    for (let x = from[0]; x <= to[0]; x++) for (let y = from[1]; y <= to[1]; y++) for (let z = from[2]; z <= to[2]; z++) { const id = (z * dims[1] + y) * dims[0] + x; if (!cells.has(id)) cells.set(id, []); cells.get(id).push(t); }
  }
  const hit = (t, o, d, reach) => {
    const a = 3 * index[3 * t], b = 3 * index[3 * t + 1], c = 3 * index[3 * t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) return false;
    const sx = o[0] - P[a], sy = o[1] - P[a + 1], sz = o[2] - P[a + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < -1e-6 || u > 1 + 1e-6) return false;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < -1e-6 || u + v > 1 + 1e-6) return false;
    const w = (vx * qx + vy * qy + vz * qz) / det; return w > 0.004 && w < reach;
  };
  return (o, d, reach) => {
    const at = o.map((v, k) => Math.floor((v - low[k]) / cell)), step = d.map((v) => (v > 0 ? 1 : -1)), far = d.map((v, k) => (Math.abs(v) < 1e-12 ? Infinity : (low[k] + (at[k] + (v > 0 ? 1 : 0)) * cell - o[k]) / v)), wide = d.map((v) => (Math.abs(v) < 1e-12 ? Infinity : cell / Math.abs(v)));
    for (let walked = 0; walked < reach;) {
      if (at.some((v, k) => (v < 0 && step[k] < 0) || (v >= dims[k] && step[k] > 0))) return false;
      if (at.every((v, k) => v >= 0 && v < dims[k])) for (const t of cells.get((at[2] * dims[1] + at[1]) * dims[0] + at[0]) || []) if (hit(t, o, d, reach)) return true;
      const k = far[0] < far[1] ? (far[0] < far[2] ? 0 : 2) : far[1] < far[2] ? 1 : 2; walked = far[k]; far[k] += wide[k]; at[k] += step[k];
    }
    return false;
  };
}
// Directions over a half sphere, more of them near its top (as light falls on a surface).
const spread = (count, seed) => { const r = random(seed), side = Math.sqrt(count); return Array.from({ length: count }, (unused, i) => { const u = (Math.floor(i / side) % side + r()) / side, v = (i % side + r()) / side, s = Math.sqrt(Math.min(0.97, u)), a = 2 * Math.PI * v; return [s * Math.cos(a), s * Math.sin(a), Math.sqrt(1 - s * s)]; }); };

// `reach`: how far away something still shades (mm); `dark`: the share of its colour that the deepest corner keeps; `shut` and `open`: the
// shares of open air at which that and the full colour are reached.
export function hollows(mesh, { reach = 45, dark = 0.1, shut = 0.1, open = 0.42, rays = 36 } = {}) {
  const { position, index } = mesh, blocked = blocker(mesh), ways = spread(rays, 7), n = position.length / 3, corner = (i) => position.slice(3 * i, 3 * i + 3);
  const seen = (p, m) => { const F = frame(m), o = add(p, scale(m, 0.03)); let free = 0; for (const [x, y, z] of ways) if (!blocked(o, add(add(scale(F[0], x), scale(F[1], y)), scale(F[2], z)), reach)) free += 1; return free / rays; };
  const sum = new Float64Array(n), weight = new Float64Array(n);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index[t + k]), [A, B, C] = [a, b, c].map(corner), way = cross(sub(B, A), sub(C, A)), size = Math.hypot(...way); if (size < 1e-9) continue;
    const middle = scale(add(add(A, B), C), 1 / 3), air = seen(middle, unit(way)); for (const i of [a, b, c]) { sum[i] += air * size; weight[i] += size; }
  }
  const color = [];
  for (let i = 0; i < n; i++) { const air = weight[i] ? sum[i] / weight[i] : 1, t = Math.min(1, Math.max(0, (air - shut) / (open - shut))), tone = dark + (1 - dark) * t * t * (3 - 2 * t); color.push(tone, tone, tone); }
  return { ...mesh, color };
}
