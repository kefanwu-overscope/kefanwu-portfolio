// The three things of the launcher that change their shape as it works (2026-12-29): the chain's links, the two pieces of tubing, the cover while it is
// bent. Written by the tour's rig and by the package's builder and check alike (tools/pool-20261229/). Millimetres, the launcher's frame.
import { chainPins, CUE, DRIVE, IDLER, IDLER_SET, liftOf, LINKS, REST, slipOf, TUBE, turnOf } from './pool-frame-20261229.js';
const mix = (a, b, u) => a + (b - a) * u, clamp01 = (v) => Math.min(1, Math.max(0, v));
export const CHAIN_Y = 11.5 + DRIVE; // the plane of the chain's middle
// A link's own axes: from its pin to the next one, outwards, across.
export function linkPlace(pins, k) {
  const [x, z] = pins[k], [u, v] = pins[k + 1], l = Math.hypot(u - x, v - z) || 1, c = (u - x) / l, s = (v - z) / l;
  return { point: (a, b, w) => [x + a * c - b * s, CHAIN_Y - w, z + a * s + b * c], way: (a, b, w) => [a * c - b * s, -w, a * s + b * c], x, z, c, s };
}
// The links from where they stand in the file (`from`: the pins there) to where they stand now.
export function writeChain(position, normal, rest, from, idler, turn) {
  const to = chainPins(idler, turn), each = rest.position.length / LINKS;
  for (let k = 0; k < LINKS; k++) { const a = linkPlace(from, k), b = linkPlace(to, k), c = a.c * b.c + a.s * b.s, s = a.c * b.s - a.s * b.c;
    for (let i = k * each; i < (k + 1) * each; i += 3) { const x = rest.position[i] - a.x, z = rest.position[i + 2] - a.z, m = rest.normal[i], n = rest.normal[i + 2]; position[i] = b.x + x * c - z * s; position[i + 1] = rest.position[i + 1]; position[i + 2] = b.z + x * s + z * c; normal[i] = m * c - n * s; normal[i + 1] = rest.normal[i + 1]; normal[i + 2] = m * s + n * c; } }
}
// A piece of tubing: out through the front plate's inner hole on each side, round in front of it and back into the outer one; behind the plate it runs back,
// across through a window of the cue base, and forward again. `cue`: how far the cue is back.
export function tubeWay(level, cue) {
  const [window, hole] = TUBE.levels[level], [inner, outer] = TUBE.holes, [front, back] = TUBE.plate, bend = 4.6, x = TUBE.window + cue, w = TUBE.across, half = [];
  const arc = (c, r, a, b, n, put) => { for (let i = 0; i <= n; i++) { const t = mix(a, b, i / n); half.push(put(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t))); } };
  const at = (px, py) => [px, py, mix(hole, window, clamp01((px - back - 1.5) / Math.max(4, x - bend - back - 3)) ** 1.5)]; void outer;
  half.push([back + 5, outer, hole], [back, outer, hole], [front - 1.5, outer, hole]);
  arc([front - 1.5, (inner + outer) / 2], (outer - inner) / 2, Math.PI / 2, 3 * Math.PI / 2, 8, (a, b) => [a, b, hole]);
  half.push([front, inner, hole], [back, inner, hole], [back + 1.5, inner, hole]);
  for (let i = 1; i <= 8; i++) half.push(at(mix(back + 1.5, x - bend, i / 8), mix(inner, w, i / 8)));
  arc([x - bend, w - bend], bend, Math.PI / 2, 0, 6, (a, b) => [a, b, window]); half.push([x, 0.9, window]);
  return [...half, ...half.map(([a, b, c]) => [a, -b, c]).reverse()];
}
const long = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(...q.map((v, k) => v - p[i - 1][k])) : 0), 0), REST_LONG = [];
export const TUBE_RINGS = 72, TUBE_SIDES = 12;
export function writeTube(position, normal, level, cue) {
  const way = tubeWay(level, cue), n = way.length, all = long(way); REST_LONG[level] ||= long(tubeWay(level, -42.5));
  const thin = Math.max(0.6, Math.sqrt(REST_LONG[level] / all)); let s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(...way[i].map((v, k) => v - way[i - 1][k])));
  // (rings stay close together round the bends: they are given out by the points, not by length)
  let up = [0, 0, 1];
  for (let r = 0; r < TUBE_RINGS; r++) {
    const f = r / (TUBE_RINGS - 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i, p = way[i].map((v, k) => mix(v, way[i + 1][k], u)), a = way[Math.max(0, i - (u < 0.5 ? 1 : 0))], b = way[Math.min(n - 1, i + (u < 0.5 ? 1 : 2))]; let t = b.map((v, k) => v - a[k]); const l = Math.hypot(...t) || 1; t = t.map((v) => v / l);
    const d = up[0] * t[0] + up[1] * t[1] + up[2] * t[2]; let e = up.map((v, k) => v - d * t[k]); const m = Math.hypot(...e) || 1; e = e.map((v) => v / m); up = e; const g = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
    const free = clamp01((p[0] - TUBE.plate[1] - 0.5) / 5), R = TUBE.radius * mix(1, thin, free);
    for (let q = 0; q < TUBE_SIDES; q++) { const c = 2 * Math.PI * q / TUBE_SIDES, k = 3 * (r * TUBE_SIDES + q); for (let j = 0; j < 3; j++) { const v = Math.cos(c) * e[j] + Math.sin(c) * g[j]; normal[k + j] = v; position[k + j] = p[j] + R * v; } }
  }
}
// The cover bent from a flat sheet: its profile's middle line in x and z, walked from its front; `bent` for each of its three corners, 0 flat, 1 as it is. The flat sheet lies as the long lower
// part does, and goes on past it. Each corner turns by its own share.
const RB = 7.7, LINE = [{ to: [-111.1, 61.9] }, { to: [90.1, 61.9] }, { corner: RB, turn: 1 }, { rise: 34.3 }, { corner: RB, turn: -1 }, { run: 137.2 }, { corner: RB, turn: -1 }, { rise: -55.9 }];
const SEGMENTS = (() => { const out = []; let x = -111.1, z = 61.9, a = 0, s = 0; out.push({ s, x, z, a, k: 0, long: 201.2 }); x += 201.2; s += 201.2; const turnTo = (sign, r) => { const l = r * Math.PI / 2; out.push({ s, x, z, a, k: sign / r, long: l }); const n = a + sign * Math.PI / 2; x += sign * r * (Math.sin(n) - Math.sin(a)); z += -sign * r * (Math.cos(n) - Math.cos(a)); a = n; s += l; }, go = (l) => { out.push({ s, x, z, a, k: 0, long: l }); x += l * Math.cos(a); z += l * Math.sin(a); s += l; };
  turnTo(1, RB); go(111.9 - 61.9 - 2 * RB); turnTo(-1, RB); go(249.6 - (90.1 + 2 * RB) - RB); turnTo(-1, RB); go(80); return out; })(); void LINE; void CUE;
export function coverPlaces(position) { // for each corner of the mesh: how far along the sheet, how far off its middle
  const out = new Float32Array(position.length / 3 * 2);
  for (let i = 0; i < position.length; i += 3) { const x = position[i], z = position[i + 2]; let best = Infinity;
    for (const g of SEGMENTS) { let t, n; if (!g.k) { const dx = x - g.x, dz = z - g.z; t = dx * Math.cos(g.a) + dz * Math.sin(g.a); n = -dx * Math.sin(g.a) + dz * Math.cos(g.a); } else { const r = 1 / g.k, cx = g.x - r * Math.sin(g.a), cz = g.z + r * Math.cos(g.a), q = Math.atan2(z - cz, x - cx), sign = Math.sign(g.k); let from = g.a - sign * Math.PI / 2, d = (q - from) * sign; while (d < -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; t = d * Math.abs(r); n = sign * (Math.abs(r) - Math.hypot(x - cx, z - cz)); }
      const off = Math.max(0, -t, t - g.long), score = off * 10 + Math.abs(n); if (score < best) { best = score; out[i / 3 * 2] = g.s + Math.min(g.long + (g === SEGMENTS.at(-1) ? 99 : 0.01), Math.max(-0.01 - (g === SEGMENTS[0] ? 99 : 0), t)); out[i / 3 * 2 + 1] = n; } } }
  return out;
}
export function writeCover(position, normal, rest, places, bent) {
  const now = []; let x = SEGMENTS[0].x, z = SEGMENTS[0].z, a = 0; let corner = 0; for (const g of SEGMENTS) { const k = g.k ? g.k * bent[corner++] : 0; now.push({ x, z, a, k, s: g.s, long: g.long }); if (Math.abs(k) < 1e-6) { x += g.long * Math.cos(a); z += g.long * Math.sin(a); } else { const n = a + k * g.long; x += (Math.sin(n) - Math.sin(a)) / k; z += (Math.cos(a) - Math.cos(n)) / k; a = n; } }
  for (let i = 0; i < places.length; i += 2) { const s = places[i], n = places[i + 1]; let j = SEGMENTS.length - 1; while (j > 0 && now[j].s > s + 1e-4) j--; const g = now[j], own = SEGMENTS[j], t = s - g.s, h = g.a + g.k * t; let px, pz; if (Math.abs(g.k) < 1e-6) { px = g.x + t * Math.cos(g.a); pz = g.z + t * Math.sin(g.a); } else { px = g.x + (Math.sin(h) - Math.sin(g.a)) / g.k; pz = g.z + (Math.cos(g.a) - Math.cos(h)) / g.k; }
    const v = i / 2 * 3, by = h - (own.a + own.k * t), c = Math.cos(by), q = Math.sin(by), m = rest.normal[v], o = rest.normal[v + 2]; position[v] = px - n * Math.sin(h); position[v + 1] = rest.position[v + 1]; position[v + 2] = pz + n * Math.cos(h); normal[v] = m * c - o * q; normal[v + 1] = rest.normal[v + 1]; normal[v + 2] = m * q + o * c; }
}
// ---- where each group stands for a moment of the mechanism ----
// c: rack, cue (mm back from the CAD's pose), latch (radians, 0 down), idler (the height of its middle), rocker (radians). A shift and a turn about +y at the part's own origin.
export const RESTING = Object.freeze({ rack: REST.rack, cue: REST.cue, latch: 0, idler: IDLER_SET, rocker: 0 });
const STILL = Object.freeze({ shift: [0, 0, 0], turn: 0 });
export function standing(group, c) {
  if (group === 'rack') return { shift: [c.rack, 0, 0], turn: 0 };
  if (group === 'latches') return { shift: [c.rack, 0, 0], turn: c.latch };
  if (group === 'cue' || group === 'epoxy') return { shift: [c.cue, 0, 0], turn: 0 };
  if (group === 'trigger') return { shift: [0, 0, liftOf(c.latch)], turn: 0 };
  if (group === 'pinion') return { shift: [0, 0, 0], turn: turnOf(c.rack) };
  if (group === 'motor_turns') return { shift: [0, 0, 0], turn: 2 * turnOf(c.rack) + slipOf(c.idler) };
  if (group === 'idler') return { shift: [0, 0, c.idler - IDLER.cad], turn: 0 };
  if (group === 'rocker') return { shift: [0, 0, 0], turn: c.rocker };
  return STILL;
}
export const aboutY = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
