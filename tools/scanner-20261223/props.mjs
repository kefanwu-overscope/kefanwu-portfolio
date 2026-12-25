// The separate pieces for later scenes: the three-spoke cardboard ring on its stem, a flat cardboard target, a plain rule, and the
// circuit's boards (circuit.mjs). Each is a group about its own origin (PLACES stands them side by side,
// only so that the package can be looked at); lengths are millimetres, X right, Y up, Z towards the viewer. README.md says what is
// measured, what is read from photographs and what is schematic.
import { area, block, circle, crease, extrude, join, move, random, roundedRect, triangulate } from './mesh.mjs';
import { tone } from './slots.mjs';
import { CIRCUIT_GROUPS, CIRCUIT_PLACES, circuitPieces } from './circuit.mjs';

export const PROP_GROUPS = Object.freeze({ ring: 'Three-spoke cardboard ring on its stem, held with black tape', target: 'Flat cardboard target on two feet', rule: 'Plain steel rule', ...CIRCUIT_GROUPS });
export const PLACES = Object.freeze({ ring: Object.freeze([-190, 0, 0]), target: Object.freeze([10, 0, 0]), rule: Object.freeze([-300, 0, 130]), ...CIRCUIT_PLACES });
export const CARD_THICK = 4, RING_RADIUS = 57, RULE = Object.freeze({ long: 600, wide: 30, thick: 1 });

// ---- corrugated cardboard: two faces, and a cut edge with a pale liner on each side and the wave between them ----
const LINER = 0.55, FLUTE = 3.4;
function cardboard(outline, holes = [], thick = CARD_THICK) {
  const loops = [area(outline) > 0 ? outline : outline.slice().reverse(), ...holes.map((h) => (area(h) < 0 ? h : h.slice().reverse()))], faces = { position: [], index: [] }, edge = { position: [], index: [], color: [] };
  for (const [z, up] of [[0, false], [thick, true]]) { const { points, triangles } = triangulate(loops[0], loops.slice(1)), base = faces.position.length / 3; for (const p of points) faces.position.push(p[0], p[1], z); for (let i = 0; i < triangles.length; i += 3) { const t = triangles.slice(i, i + 3); if ((area(t.map((k) => points[k])) > 0) !== up) t.reverse(); faces.index.push(...t.map((k) => k + base)); } }
  const wave = (along, z) => (Math.cos(2 * Math.PI * along / FLUTE) * (z < thick / 2 ? 1 : -1) > 0 ? '#8a6a48' : '#4d3622'), LINERS = '#94765a';
  const put = ([x, y], z, hex) => { edge.position.push(x, y, z); edge.color.push(...tone(hex)); return edge.position.length / 3 - 1; };
  for (const loop of loops) {
    let walked = 0;
    loop.forEach((p, i) => {
      // one straight cut: walked in short steps between the liners, for the wave's colours, and in one step along its two corners, which the faces share
      const q = loop[(i + 1) % loop.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / (FLUTE / 4))), at = (k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], from = walked; walked += l;
      const strip = (z0, z1) => { const row = Array.from({ length: n + 1 }, (unused, k) => [put(at(k), z0, wave(from + l * k / n, z0)), put(at(k), z1, wave(from + l * k / n, z1 - 1e-6))]); for (let k = 0; k < n; k++) edge.index.push(row[k][0], row[k + 1][0], row[k + 1][1], row[k][0], row[k + 1][1], row[k][1]); };
      strip(LINER, thick / 2); strip(thick / 2, thick - LINER);
      for (const [z, inner, low] of [[0, LINER, true], [thick, thick - LINER, false]]) { const a = put(p, z, LINERS), b = put(q, z, LINERS), row = Array.from({ length: n + 1 }, (unused, k) => put(at(k), inner, LINERS)); edge.index.push(...(low ? [a, b, row[n]] : [a, row[n], b])); for (let k = 0; k < n; k++) edge.index.push(...(low ? [a, row[k + 1], row[k]] : [a, row[k], row[k + 1]])); }
    });
  }
  return { faces, edge };
}
// An outline cut by hand: short straight cuts, a little off the line.
// (a curve cut by hand with a blade: it wanders a little and slowly, without a kink at every point)
const wander = (points, off, seed) => { const next = random(seed), waves = [9, 21, 38].map((long, k) => [long, (1 - 0.3 * k) * off / 2, 6.28 * next(), 6.28 * next()]); let s = 0; return points.map((p, i) => { s += i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0; return [0, 1].map((c) => p[c] + waves.reduce((d, [long, high, ...turn]) => d + 0.5 * high * Math.sin(6.28 * s / long + turn[c]), 0)); }); };
const byHand = (points, off, seed) => { const next = random(seed); return points.map(([x, y]) => [x + off * (next() - 0.5), y + off * (next() - 0.5)]); };
// A strip of tape that follows a path (seen from above) round a piece, from y0 to y1, with uneven ends.
function tape(path, y0, y1, seed, thick = 0.16) {
  const n = path.length, side = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), next = random(seed), low = path.map(() => y0 + 3 * (next() - 0.5)), high = path.map(() => y1 + 3 * (next() - 0.5));
  const out = { position: [], index: [] }, id = (i, top, outer) => 4 * i + 2 * top + outer, quad = (a, b, c, d) => out.index.push(a, b, c, a, c, d);
  path.forEach((p, i) => { for (const y of [low[i], high[i]]) for (const w of [0, thick]) out.position.push(p[0] + w * side[i][0], y, p[1] + w * side[i][1]); });
  for (let i = 0; i + 1 < n; i++) { quad(id(i, 0, 1), id(i + 1, 0, 1), id(i + 1, 1, 1), id(i, 1, 1)); quad(id(i, 0, 0), id(i, 1, 0), id(i + 1, 1, 0), id(i + 1, 0, 0)); quad(id(i, 1, 0), id(i, 1, 1), id(i + 1, 1, 1), id(i + 1, 1, 0)); quad(id(i, 0, 0), id(i + 1, 0, 0), id(i + 1, 0, 1), id(i, 0, 1)); }
  quad(id(0, 0, 0), id(0, 0, 1), id(0, 1, 1), id(0, 1, 0)); quad(id(n - 1, 0, 0), id(n - 1, 1, 0), id(n - 1, 1, 1), id(n - 1, 0, 1));
  return out;
}

export function props() {
  const list = [], put = (group, name, slot, mesh, from, { degrees = 33 } = {}) => list.push({ name, group, rides: 'fixed', slot, mesh: crease(mesh, degrees), at: PLACES[group], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], like: null, from, bends: false });
  const card = (group, name, { faces, edge }, from) => { put(group, `${name}_face`, 'cardboard', faces, from); put(group, `${name}_edge`, 'cardboardEdge', edge, from, { degrees: 50 }); };

  // ---- the ring: 57 mm in radius (the page's own figure); its three windows are read from a photograph; it stands on its stem ----
  const HIGH = 112.4, at = ([x, y]) => [x, y + HIGH], polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)], D = Math.PI / 180;
  const window = (corners, r, from, to) => [...corners, ...Array.from({ length: 31 }, (unused, k) => polar(r, (from + (to - from) * k / 30) * D))];
  const windows = [window([[8, 7.4]], 47.2, -28.7, 93.2), window([[-10.7, 4.8]], 47.2, 103.4, 221.8), window([[0.8, -10.8]], 46.4, 233, 317.6)];
  card('ring', 'ring', cardboard(wander(circle(0, 0, RING_RADIUS, 88), 0.5, 3).map(at), windows.map((w, k) => wander(w, 0.5, 11 + k).map(at))), 'radius from the page; shape read from photographs; thickness schematic');
  const stem = cardboard(byHand([[-13.9, 0], [14.1, 0.6], [14, 66], [-13.6, 66]], 0.5, 5));
  card('ring', 'stem', { faces: move(stem.faces, [0, 0, -CARD_THICK - 0.05]), edge: move(stem.edge, [0, 0, -CARD_THICK - 0.05]) }, 'read from photographs; how it stood is not known');
  // (walked from right to left behind the ring and over the stem's back, so the outer side is away from the ring)
  const back = -CARD_THICK - 0.09;
  put('ring', 'ring_tape', 'tape', join(tape([[31, -0.04], [23, -0.04], [16.4, -0.3], [14.6, -1.2], [14.42, back + 0.04], [13.6, back], [0, back], [-13.4, back], [-14.34, back + 0.04], [-14.4, -1.2], [-16.2, -0.3], [-24, -0.04], [-32, -0.04]], 50.5, 68.5, 21), tape([[-1.5, 0.02], [6, 0.02], [14.3, 0.02], [14.44, -0.1], [14.42, back + 0.04], [13.6, back - 0.02], [0, back - 0.02], [-13.6, back - 0.02], [-14.34, back + 0.04], [-14.34, -0.5]], 23.5, 38.5, 22)), 'read from photographs', { degrees: 40 });

  // ---- the flat target: a plate that stands in two slotted feet (all of it schematic: only that it was flat is known) ----
  const W = 150, H = 160, slot = CARD_THICK + 0.3, foot = 45;
  card('target', 'target', cardboard([[-W / 2, 0], [-foot - slot / 2, 0], [-foot - slot / 2, 18.2], [-foot + slot / 2, 18.2], [-foot + slot / 2, 0], [foot - slot / 2, 0], [foot - slot / 2, 18.2], [foot + slot / 2, 18.2], [foot + slot / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]]), 'schematic');
  const feet = [-foot, foot].map((x) => { const { faces, edge } = cardboard([[-38, 0], [38, 0], [38, 6], [12, 36], [slot / 2, 36], [slot / 2, 18], [-slot / 2, 18], [-slot / 2, 36], [-12, 36], [-38, 6]]), turnIt = (m) => ({ ...m, position: m.position.flatMap((v, i, all) => (i % 3 ? [] : [x - CARD_THICK / 2 + all[i + 2], all[i + 1], CARD_THICK / 2 - all[i]])) }); return { faces: turnIt(faces), edge: turnIt(edge) }; });
  card('target', 'feet', { faces: join(...feet.map((f) => f.faces)), edge: feet.reduce((sum, { edge }) => { const base = sum.position.length / 3; return { position: [...sum.position, ...edge.position], index: [...sum.index, ...edge.index.map((i) => i + base)], color: [...sum.color, ...edge.color] }; }, { position: [], index: [], color: [] }) }, 'schematic');

  // ---- the rule: 600 mm, a mark every 5 mm, longer at 10 and across at 100; no figures and no name. It lies flat, from X = 0 ----
  const { long, wide, thick } = RULE, flat = ({ position, ...rest }) => ({ ...rest, position: position.flatMap((v, i, all) => (i % 3 ? [] : [all[i], all[i + 2], -all[i + 1]])) });
  put('rule', 'rule', 'steelRule', flat(extrude(roundedRect(-5, -wide / 2, long + 5, wide / 2, 1.5, 4), [circle(long + 0.5, 0, 2.2, 20)], 0, thick, 0.12)), 'schematic');
  put('rule', 'rule_marks', 'ruleMark', flat(join(...Array.from({ length: long / 5 + 1 }, (unused, k) => { const x = 5 * k, far = k % 20 === 0, reach = far ? wide - 0.6 : k % 2 ? 5 : 9, w = far ? 0.35 : k % 2 ? 0.2 : 0.26; if (far && k * 5 === long) return block([x - w, -wide / 2 + 0.3, thick + 0.02], [x + w, -wide / 2 + 9, thick + 0.08]); return block([x - w, -wide / 2 + 0.3, thick + 0.02], [x + w, -wide / 2 + 0.3 + reach, thick + 0.08]); }))), 'schematic');
  return [...list, ...circuitPieces()];
}
